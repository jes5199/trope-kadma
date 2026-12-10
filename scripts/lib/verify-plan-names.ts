// verify-plan's second credit (jes, 2026-12-09): divine-name Layer 2 cells. A Layer 2 cell is (reading type, trope sung on
// a divine name) × melody (scripts/lib/divine-names.ts l2Grid); it is EX when some occurrence of that (type, trope) sits in
// a verse matched in that melody. A simulated capture records every verse of its call as matched, so it turns EX each NC
// cell of its own melody whose (type, trope) occurs in one of its verses. Pure, apart from what the caller passes in.
import type { Occurrence, L2Row } from './divine-names';

/**
 * The default weight of one name cell, in readings: 0.1 (ten NC name cells = one newly Verified reading; jes chose
 * this lighter weight over 0.25: to 1075/1075 it costs ~83 reference-hours, 241 captures and leaves 735 NC name cells, against
 * 0.25's ~104 h, 326 captures, 610 left, and off's 77 h, 212 captures, 1,055 left).
 * Why: the greedy's readings objective runs at ~20-60 readings per reference hour in its steep part (docs/verify-plan.md,
 * b71-b82: 18-31 readings a ~80-minute batch), and there are ~1,100 NC name cells against ~600 unverified readings. At
 * 0.1 a capture that turns 8 name cells EX is worth 0.8 of a reading: enough to break ties and to lift a melody no
 * reading credit reaches (a rarely-checked Torah style), not enough to outrank a capture that verifies a reading. At 1.0
 * the name cells (cheap: one short custom range can turn several EX) would rival the readings themselves.
 */
export const NAME_WEIGHT_DEFAULT = 0.1;

/** verse id (`book ch:v`, the planner's pair prefix) → the (type, trope) keys sung on a divine name in it */
export function nameIndex(occ: readonly Occurrence[]): Map<string, Set<string>> {
  const m = new Map<string, Set<string>>();
  for (const o of occ) for (const t of o.tropes) {
    const k = `${o.book} ${o.chapter}:${o.verse}`;
    const s = m.get(k) ?? new Set<string>();
    s.add(`${o.type}|${t}`);
    m.set(k, s);
  }
  return m;
}

/** a cell's key: `type|trope|melody slug` */
export const cellKey = (type: string, trope: string, slug: string) => `${type}|${trope}|${slug}`;

/** The NC cells of an l2Grid. */
export function ncCells(l2: readonly L2Row[]): Set<string> {
  const s = new Set<string>();
  for (const r of l2) for (const c of r.cells) if (!c.exact) s.add(cellKey(r.type, r.trope, c.slug));
  return s;
}

/**
 * The cells a capture in style type `type`, melody `slug`, would turn EX: its verses' (type, trope) keys of the same
 * type (a HiHoliday capture of a Torah verse records it under HiHoliday, not Torah, so it credits no Torah cell) that are
 * still NC.
 */
export function cellsGained(verses: Iterable<string>, type: string, slug: string, idx: ReadonlyMap<string, ReadonlySet<string>>,
  nc: ReadonlySet<string>): string[] {
  const out = new Set<string>();
  for (const v of verses) for (const tk of idx.get(v) ?? []) {
    if (!tk.startsWith(`${type}|`)) continue;
    const k = `${tk}|${slug}`;
    if (nc.has(k)) out.add(k);
  }
  return [...out];
}

/** The greedy's score: (readings + weight × name cells + 1e-3 × by-capture) per reference minute, × the default-melody bonus. */
export function planScore(g: { n: number; cap: number; names: number }, min: number, prefer: number, weight: number): number {
  return ((g.n + weight * g.names + 1e-3 * g.cap) / min) * prefer;
}

/**
 * Which batch the reference request is for, as an index into the plan's batches (labelled b<first>, b<first+1> …).
 * `label`: `bNN` (--request bNN). `index`: the old 0-based --request-batch K. Both: they must agree. Neither: the first.
 * Throws on a label outside the plan, or a mismatch (tt-iwxm: --first-batch 71 --request-batch 1 wrote b72 when b71 was meant).
 */
export function resolveBatch(o: { label?: string; index?: string }, first: number, n: number): number {
  let fromLabel: number | undefined, fromIndex: number | undefined;
  if (o.label !== undefined) {
    const m = /^b(\d+)$/.exec(o.label);
    if (!m) throw new Error(`--request ${o.label}: not a batch label (bNN)`);
    fromLabel = Number(m[1]) - first;
    if (fromLabel < 0 || fromLabel >= n) throw new Error(`--request ${o.label}: the plan's batches are b${first}..b${first + n - 1}`);
  }
  if (o.index !== undefined) {
    fromIndex = Number(o.index);
    if (!Number.isInteger(fromIndex) || fromIndex < 0 || fromIndex >= n) throw new Error(`--request-batch: no batch ${o.index} (0..${n - 1}, 0-based: b${first}..b${first + n - 1})`);
  }
  if (fromLabel !== undefined && fromIndex !== undefined && fromLabel !== fromIndex)
    throw new Error(`--request ${o.label} and --request-batch ${o.index} (0-based: b${first + fromIndex}) disagree`);
  return fromLabel ?? fromIndex ?? 0;
}
