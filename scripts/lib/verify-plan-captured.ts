// verify-plan's "already captured" rule (tt-2lup). A reference capture whose diff is on OUR side (a known diff: pinned in
// m5-gates-known-diffs.json, an it.fails byte gate, a manifest entry with status 'known-diff') leaves its reading
// unverified, and the greedy used to pick it again every batch (b71, b72, b73: Tehillim 77, 141, 106, 125, 137 in
// Syrian). A new capture of such a reading gains nothing: the original's output for those verses is already on file,
// and it differs from ours. The reading becomes Verified when WE fix the diff.
//
// The source of truth is the validation index's own overlay (scripts/validation-index.ts steps 1-3: a golden declared
// for a style is laid over our call for a reading by mark number, header equal, >= MIN_RUN identical marks; its
// `credited` list names each overlay). Laid over the same call again here, a verse occurrence whose every mark number is
// in the golden is COVERED: the original's marks for exactly our content (`verse\thash`, the planner's pair) are known.
// Covered and identical: recorded (the index's rec). Covered and different, with the same text (the verse's consonants
// over those marks equal: the same words sung differently): a KNOWN-DIFF pair. A verse whose text differs at its mark
// numbers is not covered at all: the two calls have drifted apart (another arrangement past some point, e.g. the plain
// Tazria laid over our Rosh Chodesh form), so the golden says nothing about it. Pure, apart from parseGroup.
import { parseGroup } from '../../src/core/speak/parse';

/** a speak() string: the header before the first mark, and each mark's phoneme group by number (validation-index's) */
export type SpeakCall = { head: string; seg: Map<number, string> };

/** The calls of a golden file (lines with index marks, not comments), parsed as validation-index.ts parses them. */
export function parseGoldenCalls(text: string): SpeakCall[] {
  return text.split('\n').filter((l) => !l.startsWith('#') && l.includes('[:index mark')).map((l) => {
    const seg = new Map<number, string>();
    let head: string | null = null;
    for (const m of l.matchAll(/\[:index mark (\d+)\]\s*\[([^\]]*)\]/g)) {
      head ??= l.slice(0, m.index).trim();
      seg.set(Number(m[1]), m[2]);
    }
    return { head: head ?? '', seg };
  });
}

/** A mark's consonants (its phonemes less the sung vowels): the same whatever the melody (validation-index's rule). */
export function consonants(n: number, body: string): string {
  try {
    const g = parseGroup(n, body);
    if (g.kind === 'rest') return '';
    return g.phons.filter((p) => p.ph && !(p.ms > 0 && p.hz !== null)).map((p) => p.ph).join(' ');
  } catch { return body; }
}

/**
 * One golden call laid over our call (validation-index step 3: same header, at least minRun identical marks at their
 * own numbers, or nothing). Each verse occurrence whose every mark number is in the golden is covered: `same` when every
 * mark is identical; `differs` when not, but its text (consonants over its marks, joined) is the same; neither when the
 * text differs (out of step). Pairs are `verse\thash(our marks' content)`, the planner's pairs.
 */
export function overlay(g: SpeakCall, ours: SpeakCall, occ: readonly { id: string; marks: readonly number[] }[], minRun: number,
  hash: (s: string) => string, skeleton: (n: number, body: string) => string = consonants): { same: string[]; differs: string[] } {
  const out = { same: [] as string[], differs: [] as string[] };
  if (g.head !== ours.head) return out;
  let n = 0;
  for (const [k, body] of g.seg) if (ours.seg.get(k) === body) n++;
  if (n < minRun) return out;
  for (const oc of occ) {
    if (!oc.marks.length || !oc.marks.every((k) => g.seg.has(k))) continue;
    const pair = `${oc.id}\t${hash(oc.marks.map((k) => ours.seg.get(k)).join('\n'))}`;
    if (oc.marks.every((k) => g.seg.get(k) === ours.seg.get(k))) { out.same.push(pair); continue; }
    const text = (seg: Map<number, string>) => oc.marks.map((k) => skeleton(k, seg.get(k)!)).filter(Boolean).join(' ');
    if (text(g.seg) === text(ours.seg)) out.differs.push(pair);
  }
  return out;
}

/** Per style key: the pairs some golden covers (same or differs), and the known-diff pairs (covered, never the same). */
export type Coverage = { covered: Map<string, Set<string>>; knownDiff: Map<string, Set<string>> };
export function coverageOf(overlays: Iterable<{ sk: string; same: readonly string[]; differs: readonly string[] }>): Coverage {
  const covered = new Map<string, Set<string>>(), same = new Map<string, Set<string>>(), differs = new Map<string, Set<string>>();
  const add = (m: Map<string, Set<string>>, sk: string, p: string) => { const s = m.get(sk) ?? new Set<string>(); s.add(p); m.set(sk, s); };
  for (const o of overlays) {
    for (const p of o.same) { add(covered, o.sk, p); add(same, o.sk, p); }
    for (const p of o.differs) { add(covered, o.sk, p); add(differs, o.sk, p); }
  }
  const knownDiff = new Map<string, Set<string>>();
  for (const [sk, ps] of differs) for (const p of ps) if (!same.get(sk)?.has(p)) add(knownDiff, sk, p);
  return { covered, knownDiff };
}

/** A capture in style sk whose every pair is already covered by a golden: the reference has played it; a new one gains nothing. */
export const capturedWhole = (cov: Coverage, sk: string, pairs: Iterable<string>): boolean => {
  const c = cov.covered.get(sk);
  let any = false;
  for (const p of pairs) { if (!c?.has(p)) return false; any = true; }
  return any;
};

/** The known-diff pairs among a reading's missing pairs in sk: no capture can supply them, only our fix. */
export const blockedOn = (cov: Coverage, sk: string, missing: Iterable<string>): string[] => {
  const kd = cov.knownDiff.get(sk);
  return kd ? [...missing].filter((p) => kd.has(p)) : [];
};

/** A (reading, style) left unverified by known diffs: the known-diff verses, and what else it still misses. */
export type Blocked = { reading: string; sk: string; kdVerses: string[]; otherMissing: number; rowsMissing: number };
/** One row of the fix queue: a known-diff verse in a style, and the readings its fix would unlock. */
export type FixRow = { sk: string; verse: string; unlocks: string[]; sole: string[]; needs: string[] };

/**
 * The fix queue: per (style, known-diff verse), `needs` = the blocked (reading, style) pairs that need it; `unlocks` =
 * of those, the ones nothing else blocks (no other missing pair, every row checked), so fixing every known-diff verse
 * they list makes them Verified; `sole` = of those, the ones this verse alone blocks. Ranked by unlocks, then sole.
 */
export function fixQueue(blocked: readonly Blocked[]): FixRow[] {
  const rows = new Map<string, FixRow>();
  for (const b of blocked) {
    const free = b.otherMissing === 0 && b.rowsMissing === 0;
    for (const v of b.kdVerses) {
      const k = `${b.sk}\u0001${v}`;
      const r = rows.get(k) ?? { sk: b.sk, verse: v, unlocks: [], sole: [], needs: [] };
      r.needs.push(b.reading);
      if (free) r.unlocks.push(b.reading);
      if (free && b.kdVerses.length === 1) r.sole.push(b.reading);
      rows.set(k, r);
    }
  }
  return [...rows.values()].sort((a, b) => b.unlocks.length - a.unlocks.length || b.sole.length - a.sole.length
    || b.needs.length - a.needs.length || (a.sk + a.verse < b.sk + b.verse ? -1 : 1));
}

/**
 * The planner's choice in miniature (the RED/GREEN tests' fixture): the candidates that may be proposed, best first by
 * readings newly verified per minute. A candidate captured whole is never proposed; a reading blocked on a known diff
 * counts for no candidate. `missing`: reading → its missing pairs in the candidate's style.
 */
export function proposable<C extends { key: string; sk: string; pairs: ReadonlySet<string>; min: number }>(cands: readonly C[],
  missing: ReadonlyMap<string, { sk: string; pairs: readonly string[] }>, cov: Coverage): { cand: C; gain: string[] }[] {
  const out: { cand: C; gain: string[] }[] = [];
  for (const c of cands) {
    if (capturedWhole(cov, c.sk, c.pairs)) continue;
    const gain = [...missing].filter(([, m]) => m.sk === c.sk && m.pairs.length && !blockedOn(cov, m.sk, m.pairs).length
      && m.pairs.every((p) => c.pairs.has(p))).map(([id]) => id);
    if (gain.length) out.push({ cand: c, gain });
  }
  return out.sort((a, b) => b.gain.length / b.cand.min - a.gain.length / a.cand.min);
}
