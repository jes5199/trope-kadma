// scripts/lib/verify-plan-captured.ts: verify-plan never re-proposes a reading the reference already captured (tt-2lup).
import { describe, expect, it } from 'vitest';
import {
  blockedOn, capturedWhole, consonants, coverageOf, fixQueue, overlay, parseGoldenCalls, proposable, type Coverage,
} from '../../scripts/lib/verify-plan-captured';

const id = (s: string) => s; // the content "hash": the content itself
const HEAD = '[:phon arpa on] [:rate 97]';
const callText = (marks: string[]) => `${HEAD} ${marks.map((b, i) => `[:index mark ${i}][${b}]`).join(' ')}`;

describe('a golden laid over our call', () => {
  // ours: Ps 77:1 marks 0-1, 77:2 marks 2-3, 77:3 marks 4-5. The golden: 77:2's second mark differs; it stops after 77:2.
  const ours = parseGoldenCalls(callText(['a', 'b', 'c', 'd', 'e', 'f']))[0];
  const occ = [{ id: 'PSA 77:1', marks: [0, 1] }, { id: 'PSA 77:2', marks: [2, 3] }, { id: 'PSA 77:3', marks: [4, 5] }];
  it('parses a golden file: comment lines skipped, the header and every mark', () => {
    const g = parseGoldenCalls(`# comment [:index mark 9][x]\n${callText(['a', 'b'])}\n`);
    expect(g).toHaveLength(1);
    expect(g[0].head).toBe(HEAD);
    expect([...g[0].seg]).toEqual([[0, 'a'], [1, 'b']]);
  });
  // the fixture's "text" of a mark: its letter, case ignored ('D' is d sung differently; 'x' is another word)
  const text = (_n: number, b: string) => b.toLowerCase();
  it('covered verses: identical ones are same, a verse with a differing mark is a known diff, an uncovered verse is neither', () => {
    const g = parseGoldenCalls(callText(['a', 'b', 'c', 'D']))[0];
    expect(overlay(g, ours, occ, 2, id, text)).toEqual({ same: ['PSA 77:1\ta\nb'], differs: ['PSA 77:2\tc\nd'] });
  });
  it('out of step: a verse whose text differs at its marks (another arrangement) is not covered, not a known diff', () => {
    const g = parseGoldenCalls(callText(['a', 'b', 'c', 'x', 'e', 'f']))[0];
    expect(overlay(g, ours, occ, 2, id, text)).toEqual({ same: ['PSA 77:1\ta\nb', 'PSA 77:3\te\nf'], differs: [] });
  });
  it('the default text is the marks\' consonants: a pitch or duration diff keeps them, another word does not', () => {
    expect(consonants(3, 'L <0,174>A1<326,174> ')).toBe(consonants(3, 'L <0,180>A1<300,180> '));
    expect(consonants(3, 'L <0,174>A1<326,174> ')).not.toBe(consonants(3, 'D <0,174>A1<326,174> '));
  });
  it('another header, or fewer than minRun identical marks: nothing (the index credits nothing either)', () => {
    const g = parseGoldenCalls(callText(['a', 'b', 'c', 'D']))[0];
    expect(overlay({ ...g, head: 'other' }, ours, occ, 2, id, text)).toEqual({ same: [], differs: [] });
    expect(overlay(g, ours, occ, 4, id, text)).toEqual({ same: [], differs: [] });
  });
  it('a pair the same in one golden and different in another is not a known diff', () => {
    const cov = coverageOf([{ sk: 'S', same: ['v\th'], differs: [] }, { sk: 'S', same: [], differs: ['v\th', 'w\th'] }]);
    expect([...cov.knownDiff.get('S')!]).toEqual(['w\th']);
    expect([...cov.covered.get('S')!].sort()).toEqual(['v\th', 'w\th']);
  });
});

describe('the planner does not re-propose a captured reading (tt-2lup)', () => {
  // Tehillim 77 in Syrian: captured whole; 77:2 differs (ours to fix). Tehillim 78: never captured.
  const P77 = ['PSA 77:1\ta', 'PSA 77:2\tb'], P78 = ['PSA 78:1\tc', 'PSA 78:2\td'];
  const S = 'Tehillim|Sephardic - Syrian';
  const cands = [
    { key: 'ps77', sk: S, pairs: new Set(P77), min: 5 }, // the shorter capture: the top candidate when coverage is ignored
    { key: 'ps78', sk: S, pairs: new Set(P78), min: 10 },
  ];
  const missing = new Map([['ch77', { sk: S, pairs: ['PSA 77:2\tb'] }], ['ch78', { sk: S, pairs: P78 }]]);
  const cov = coverageOf([{ sk: S, same: ['PSA 77:1\ta'], differs: ['PSA 77:2\tb'] }]);
  const none: Coverage = coverageOf([]);

  it('the fixture: without coverage the captured-with-known-diff reading is the top candidate (the old planner)', () => {
    expect(proposable(cands, missing, none)[0].cand.key).toBe('ps77');
  });
  it('RED before the fix: a captured-with-known-diff reading is not proposed, and its reading counts for nothing', () => {
    expect(capturedWhole(cov, S, P77)).toBe(true);
    expect(blockedOn(cov, S, ['PSA 77:2\tb'])).toEqual(['PSA 77:2\tb']);
    const got = proposable(cands, missing, cov);
    expect(got.map((g) => g.cand.key)).toEqual(['ps78']);
    expect(got.flatMap((g) => g.gain)).not.toContain('ch77');
  });
  it('GREEN: an uncaptured reading is still proposed', () => {
    expect(capturedWhole(cov, S, P78)).toBe(false);
    expect(proposable(cands, missing, cov)[0]).toEqual({ cand: cands[1], gain: ['ch78'] });
  });
  it('coverage is per style: the same pairs in another style are not captured', () => {
    expect(capturedWhole(cov, 'Tehillim|Other', P77)).toBe(false);
    expect(blockedOn(cov, 'Tehillim|Other', ['PSA 77:2\tb'])).toEqual([]);
  });
  it('a capture only partly covered (a golden of one aliyah, the candidate the whole reading) is still proposed', () => {
    expect(capturedWhole(cov, S, [...P77, 'PSA 77:3\te'])).toBe(false);
    expect(capturedWhole(cov, S, [])).toBe(false);
  });
});

describe('the fix queue', () => {
  it('ranks known-diff verses by readings unlocked; a reading with other gaps only "needs" it', () => {
    const q = fixQueue([
      { reading: 'ch77', sk: 'S', kdVerses: ['PSA 77:2'], otherMissing: 0, rowsMissing: 0 },
      { reading: 'book3', sk: 'S', kdVerses: ['PSA 77:2', 'PSA 78:9'], otherMissing: 0, rowsMissing: 0 },
      { reading: 'ch78', sk: 'S', kdVerses: ['PSA 78:9'], otherMissing: 3, rowsMissing: 0 },
    ]);
    expect(q.map((f) => [f.verse, f.unlocks.length, f.sole.length, f.needs.length])).toEqual([
      ['PSA 77:2', 2, 1, 2], ['PSA 78:9', 1, 0, 2],
    ]);
  });
});
