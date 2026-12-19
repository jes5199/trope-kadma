// scripts/lib/verify-plan-request.ts: the reference request comes from phase 2 once phase 1 is done (tt-orvg).
import { describe, expect, it } from 'vitest';
import { BATCH_MAX, BATCH_MIN, batchPicks, parseBatchBounds, requestBatch } from '../../scripts/lib/verify-plan-request';

type P = { id: string; min: number };
const picks = (n: number, min: number, tag: string): P[] => Array.from({ length: n }, (_, i) => ({ id: `${tag}${i}`, min }));
const minOf = (p: P) => p.min;

describe('batches of 60-90 door minutes', () => {
  it('cuts the greedy order at BATCH_MAX, never leaves a batch under BATCH_MIN unless it is the last', () => {
    const b = batchPicks(picks(10, 20, 'x'), minOf, 128); // 200 min: 80 + 80 + 40
    expect(b.map((x) => [x.name, x.picks.length, x.min])).toEqual([['b128', 4, 80], ['b129', 4, 80], ['b130', 2, 40]]);
    expect(b.slice(0, -1).every((x) => x.min >= BATCH_MIN && x.min <= BATCH_MAX)).toBe(true);
  });
  it('an empty plan has no batch', () => expect(batchPicks([], minOf, 128)).toEqual([]));
  it('bigger bounds (--batch-min 120 --batch-max 180) make bigger batches', () => {
    const b = batchPicks(picks(10, 20, 'x'), minOf, 128, { min: 120, max: 180 }); // 200 min: 180 + 20
    expect(b.map((x) => [x.name, x.picks.length, x.min])).toEqual([['b128', 9, 180], ['b129', 1, 20]]);
  });
});

describe('--batch-min / --batch-max', () => {
  it('defaults to BATCH_MIN..BATCH_MAX', () => expect(parseBatchBounds(['--first-batch', '7'])).toEqual({ min: BATCH_MIN, max: BATCH_MAX }));
  it('overrides either bound', () => {
    expect(parseBatchBounds(['--batch-min', '120', '--batch-max', '180'])).toEqual({ min: 120, max: 180 });
    expect(parseBatchBounds(['--batch-max', '150'])).toEqual({ min: BATCH_MIN, max: 150 });
    expect(parseBatchBounds(['--batch-min', '75'])).toEqual({ min: 75, max: BATCH_MAX });
  });
  it('red: rejects a non-positive, non-numeric or missing value, and min > max', () => {
    expect(() => parseBatchBounds(['--batch-min', '0'])).toThrow(/--batch-min/);
    expect(() => parseBatchBounds(['--batch-max', '-5'])).toThrow(/--batch-max/);
    expect(() => parseBatchBounds(['--batch-max', 'lots'])).toThrow(/--batch-max/);
    expect(() => parseBatchBounds(['--batch-max'])).toThrow(/--batch-max/);
    expect(() => parseBatchBounds(['--batch-min', '100'])).toThrow(/--batch-min 100 > --batch-max 90/);
    expect(() => parseBatchBounds(['--batch-min', '200', '--batch-max', '150'])).toThrow(/>/);
  });
});

describe('the request batch', () => {
  const p1 = batchPicks(picks(6, 20, 'one'), minOf, 128);
  const p2 = batchPicks(picks(9, 25, 'two'), minOf, 128);
  it('phase 1 while it has a batch (the old behaviour)', () => {
    const r = requestBatch(p1, p2, {}, 128);
    expect(r?.phase).toBe(1);
    expect(r?.batch.picks[0].id).toBe('one0');
    expect(requestBatch(p1, p2, { label: 'b129' }, 128)?.batch.picks[0].id).toBe('one4');
  });
  it('red: phase 1 empty (every reading Verified): the request is phase 2\'s first batch, not undefined', () => {
    const r = requestBatch<P, P>([], p2, {}, 128);
    expect(r).not.toBeNull();
    expect(r!.phase).toBe(2);
    expect(r!.K).toBe(0);
    expect(r!.batch.name).toBe('b128');
    expect(r!.batch.picks.map((p) => p.id)).toEqual(['two0', 'two1', 'two2']); // 75 min (a 4th would be 100)
    expect(requestBatch<P, P>([], p2, { label: 'b129' }, 128)!.batch.picks[0].id).toBe('two3');
  });
  it('both phases empty: no request (null), never an undefined batch', () => {
    expect(requestBatch<P, P>([], [], {}, 128)).toBeNull();
  });
});
