// verify-plan's reference request: which batch it writes (tt-orvg). Phase 1 (readings Verified in SOME melody) first; once
// phase 1 proposes nothing (every reading Verified), phase 2's (Common Melody coverage) first batch, so the reference keeps
// working. Both empty: no request (null), never an undefined batch.
import { resolveBatch } from './verify-plan-names';

/** a batch's reference-time target, minutes: ~60-90, the same for both phases */
export const BATCH_MIN = 60, BATCH_MAX = 90;

export type Batch<P> = { name: string; picks: P[]; min: number };
export type BatchBounds = { min: number; max: number };

/** --batch-min N / --batch-max N (reference minutes) override BATCH_MIN / BATCH_MAX, for bigger reference batches. Both positive,
 *  min <= max; else it throws (the script exits non-zero with the message). */
export function parseBatchBounds(argv: string[]): BatchBounds {
  const flag = (name: string, dflt: number) => {
    const i = argv.indexOf(name);
    if (i < 0) return dflt;
    const raw = argv[i + 1], v = Number(raw);
    if (raw === undefined || raw.trim() === '' || !Number.isFinite(v) || v <= 0) throw new Error(`${name}: a positive number of door minutes, not ${raw ?? '(missing)'}`);
    return v;
  };
  const min = flag('--batch-min', BATCH_MIN), max = flag('--batch-max', BATCH_MAX);
  if (min > max) throw new Error(`--batch-min ${min} > --batch-max ${max}: the minimum must not exceed the maximum`);
  return { min, max };
}

/** the greedy order cut into batches of bounds.min..bounds.max reference minutes (default BATCH_MIN..BATCH_MAX; a pick never
 *  split), named b{first}, b{first+1} … */
export function batchPicks<P>(picks: P[], minOf: (p: P) => number, first: number, bounds: BatchBounds = { min: BATCH_MIN, max: BATCH_MAX }): Batch<P>[] {
  const out: Batch<P>[] = [];
  for (const p of picks) {
    const b = out[out.length - 1], m = minOf(p);
    if (b && b.min + m <= bounds.max || (b && b.min < bounds.min)) { b.picks.push(p); b.min += m; }
    else out.push({ name: `b${first + out.length}`, picks: [p], min: m });
  }
  return out;
}

export type RequestChoice<A, B> = { phase: 1; K: number; batch: Batch<A> } | { phase: 2; K: number; batch: Batch<B> } | null;

/** the batch --request writes: a phase-1 batch while phase 1 has any (--request bNN / --request-batch K pick among them);
 *  else phase 2's (the same selectors, its batches labelled from `first` too); else null */
export function requestBatch<A, B>(phase1: Batch<A>[], phase2: Batch<B>[], sel: { label?: string; index?: string }, first: number): RequestChoice<A, B> {
  if (phase1.length) { const K = resolveBatch(sel, first, phase1.length); return { phase: 1, K, batch: phase1[K] }; }
  if (phase2.length) { const K = resolveBatch(sel, first, phase2.length); return { phase: 2, K, batch: phase2[K] }; }
  return null;
}
