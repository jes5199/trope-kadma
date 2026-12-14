// verify-plan's reference request: which batch it writes (tt-orvg). Phase 1 (readings Verified in SOME melody) first; once
// phase 1 proposes nothing (every reading Verified), phase 2's (Common Melody coverage) first batch, so the reference keeps
// working. Both empty: no request (null), never an undefined batch.
import { resolveBatch } from './verify-plan-names';

/** a batch's reference-time target, minutes: ~60-90, the same for both phases */
export const BATCH_MIN = 60, BATCH_MAX = 90;

export type Batch<P> = { name: string; picks: P[]; min: number };

/** the greedy order cut into batches of BATCH_MIN..BATCH_MAX reference minutes (a pick never split), named b{first}, b{first+1} … */
export function batchPicks<P>(picks: P[], minOf: (p: P) => number, first: number): Batch<P>[] {
  const out: Batch<P>[] = [];
  for (const p of picks) {
    const b = out[out.length - 1], m = minOf(p);
    if (b && b.min + m <= BATCH_MAX || (b && b.min < BATCH_MIN)) { b.picks.push(p); b.min += m; }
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
