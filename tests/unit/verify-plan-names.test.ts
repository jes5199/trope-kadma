// scripts/lib/verify-plan-names.ts: verify-plan's divine-name credit and the request's batch label (tt-iwxm).
import { describe, expect, it } from 'vitest';
import {
  NAME_WEIGHT_DEFAULT, cellKey, cellsGained, nameIndex, ncCells, planScore, resolveBatch,
} from '../../scripts/lib/verify-plan-names';
import type { L2Row, Occurrence } from '../../scripts/lib/divine-names';

const occ = (book: string, ch: number, v: number, type: string, tropes: string[]): Occurrence =>
  ({ book, chapter: ch, verse: v, word: 0, raw: '', form: 'YHWH', type, tropes });
const OCC = [occ('gen', 2, 4, 'Torah', ['TIPCHA']), occ('gen', 2, 5, 'Torah', ['ETNACHTA', 'MUNACH']), occ('isa', 1, 2, 'Haftarah', ['TIPCHA'])];
const L2: L2Row[] = [
  { type: 'Torah', trope: 'TIPCHA', n: 1, verses: 1, cells: [{ melody: 'A', slug: 'a', exact: true }, { melody: 'B', slug: 'b', exact: false }] },
  { type: 'Torah', trope: 'ETNACHTA', n: 1, verses: 1, cells: [{ melody: 'A', slug: 'a', exact: false }, { melody: 'B', slug: 'b', exact: false }] },
  { type: 'Haftarah', trope: 'TIPCHA', n: 1, verses: 1, cells: [{ melody: 'A', slug: 'a', exact: false }] },
];

describe('name cells a capture gains', () => {
  const idx = nameIndex(OCC), nc = ncCells(L2);
  it('the NC cells of the grid', () => {
    expect([...nc].sort()).toEqual(['Haftarah|TIPCHA|a', 'Torah|ETNACHTA|a', 'Torah|ETNACHTA|b', 'Torah|TIPCHA|b']);
  });
  it('green: a Torah capture in melody b of Gen 2:4-5 turns its NC cells EX (MUNACH has no row: not NC, no credit)', () => {
    expect(cellsGained(['gen 2:4', 'gen 2:5'], 'Torah', 'b', idx, nc).sort()).toEqual(['Torah|ETNACHTA|b', 'Torah|TIPCHA|b']);
  });
  it('red: the same verses in melody a gain only the cell that is NC there; another type gains nothing', () => {
    expect(cellsGained(['gen 2:4', 'gen 2:5'], 'Torah', 'a', idx, nc)).toEqual(['Torah|ETNACHTA|a']);
    expect(cellsGained(['gen 2:4', 'gen 2:5'], 'HiHoliday', 'b', idx, nc)).toEqual([]);
    expect(cellsGained(['gen 1:1'], 'Torah', 'b', idx, nc)).toEqual([]);
  });
  it('a cell once gained is no longer NC: a second capture gains nothing for it', () => {
    const s = new Set(nc);
    for (const k of cellsGained(['gen 2:4'], 'Torah', 'b', idx, s)) s.delete(k);
    expect(cellsGained(['gen 2:4'], 'Torah', 'b', idx, s)).toEqual([]);
    expect(s.has(cellKey('Torah', 'TIPCHA', 'b'))).toBe(false);
  });
});

describe('the score', () => {
  it('a name cell counts the weight of a reading; off (0) it counts nothing', () => {
    expect(planScore({ n: 2, cap: 0, names: 4 }, 10, 1, NAME_WEIGHT_DEFAULT)).toBeCloseTo(0.24);
    expect(NAME_WEIGHT_DEFAULT).toBe(0.1);
    expect(planScore({ n: 2, cap: 0, names: 4 }, 10, 1, 0)).toBeCloseTo(0.2);
  });
  it('red/green: at the default weight 8 name cells do not outrank one more reading at the same cost, but break a tie', () => {
    const w = NAME_WEIGHT_DEFAULT;
    expect(planScore({ n: 3, cap: 0, names: 0 }, 10, 1, w)).toBeGreaterThan(planScore({ n: 0, cap: 0, names: 8 }, 10, 1, w));
    expect(planScore({ n: 3, cap: 0, names: 1 }, 10, 1, w)).toBeGreaterThan(planScore({ n: 3, cap: 0, names: 0 }, 10, 1, w));
  });
});

describe('the request batch (tt-iwxm)', () => {
  it('a label names its batch: --first-batch 71 --request b71 is the first, b72 the second', () => {
    expect(resolveBatch({ label: 'b71' }, 71, 5)).toBe(0);
    expect(resolveBatch({ label: 'b72' }, 71, 5)).toBe(1);
    expect(resolveBatch({}, 71, 5)).toBe(0);
  });
  it('the old 0-based --request-batch still works, and agrees with a matching label', () => {
    expect(resolveBatch({ index: '1' }, 71, 5)).toBe(1);
    expect(resolveBatch({ label: 'b72', index: '1' }, 71, 5)).toBe(1);
  });
  it('red: the trap (b71 wanted, --request-batch 1 given) is refused; so are labels outside the plan', () => {
    expect(() => resolveBatch({ label: 'b71', index: '1' }, 71, 5)).toThrow(/disagree/);
    expect(() => resolveBatch({ label: 'b70' }, 71, 5)).toThrow(/b71\.\.b75/);
    expect(() => resolveBatch({ label: 'b76' }, 71, 5)).toThrow();
    expect(() => resolveBatch({ label: '71' }, 71, 5)).toThrow(/bNN/);
  });
});
