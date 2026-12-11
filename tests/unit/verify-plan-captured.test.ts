// scripts/lib/verify-plan-captured.ts: verify-plan never re-proposes a reading the reference already captured (tt-2lup).
import { describe, expect, it } from 'vitest';
import {
  blockedOn, capturedWhole, consonants, coverageOf, creditPending, fixQueue, goldenPrefix, NOT_OFFERED, notPending, offeredCands, offeredPaths, overlay,
  parseGoldenCalls, pendingItems, proposable, reachableCands, type Coverage,
} from '../../scripts/lib/verify-plan-captured';
import { parseSedrot, type SedrotOption } from '../../src/core/catalog/sedrot';
import { absFromIso } from '../../src/core/calendar/hebrew';
import { encodeReadingId } from '../../src/mobile/profile';
import { readData } from '../helpers/data';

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

describe('the Demo readings are never proposed (door b80 item 4: no list of the activated original offers them)', () => {
  const cands = [{ key: 'demo-haf', cat: 'Demo' }, { key: 'haazinu-haf', cat: 'Haftarot' }, { key: 'noach-pm', cat: 'Weekday/Minchah' }];
  it('RED: a Demo candidate is dropped', () => {
    expect(NOT_OFFERED.has('Demo')).toBe(true);
    expect(offeredCands(cands).map((c) => c.key)).not.toContain('demo-haf');
  });
  it('GREEN: every other category is kept, in order', () => {
    expect(offeredCands(cands).map((c) => c.key)).toEqual(['haazinu-haf', 'noach-pm']);
  });
});

describe('a reading no picker row offers is never proposed (door b81 item 3: plain V+P "Shabbat"; tt-7zw8: the Rosh Chodesh Tazria)', () => {
  const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
  const id = (rd: string, pred: (o: SedrotOption) => boolean, maftir?: (o: SedrotOption) => boolean) => {
    const r = sedrot.find((x) => x.name === rd)!, m = maftir ? r.options.findIndex(maftir) : -1;
    return encodeReadingId({ kind: 'catalog', reading: rd, optionIdx: r.options.findIndex(pred), ...(m >= 0 && { maftirIdx: m }) });
  };
  const plain = (o: SedrotOption) => o.name === 'Shabbat' && o.cycle === '0' && o.type === 'Torah';
  const VP = id("Vayakhel+P'kudei", plain);
  const VP_HACHODESH = id("Vayakhel+P'kudei", plain, (o) => o.type === 'Maftir' && o.attrs.MAFTIR === 'EXO12:1-12:20');
  const TAZRIA_RC = id('Tazria', (o) => plain(o) && o.attr('SPECIAL') === 'ThreeTorahs');
  const TAZRIA = id('Tazria', (o) => plain(o) && !o.attr('SPECIAL'));
  const NOACH = id('Noach', plain);
  const VAYIGASH_PM = id('Vayigash', (o) => o.name === 'Shabbat afternoon (Vaychi)');
  const offered = offeredPaths(sedrot, absFromIso('2026-12-09'));
  const cands = [
    { key: 'vp', kind: 'reading', reading: { id: VP } }, { key: 'tazria-rc', kind: 'reading', reading: { id: TAZRIA_RC } },
    { key: 'vp-hachodesh', kind: 'reading', reading: { id: VP_HACHODESH } }, { key: 'tazria', kind: 'reading', reading: { id: TAZRIA } },
    { key: 'noach', kind: 'reading', reading: { id: NOACH } }, { key: 'vayigash-pm', kind: 'reading', reading: { id: VAYIGASH_PM } },
    { key: 'custom', kind: 'range' },
  ];
  it('positive control: the span is searched (hundreds of readings offered, Noach, plain Tazria and Vayigash pm among them)', () => {
    expect(offered.size).toBeGreaterThan(300);
    for (const x of [NOACH, TAZRIA, VAYIGASH_PM]) expect(offered.has(x), x).toBe(true);
  });
  it('a line with a date-specific Maftir is offered as its own reading: V+P "Shabbat HaChodesh" from the 14-Mar-2026 row (b81-3-picker.png)', () => {
    expect(VP_HACHODESH).toMatch(/^Vayakhel\+P'kudei~0~m\d+$/);
    expect(offered.get(VP_HACHODESH)).toMatchObject({ locale: 'diaspora', off: 0, filter: 'all', cycle: 0, row: "Vayakhel+P'kudei",
      dates: '14-Mar-2026', list: "Torah readings (Vayakhel+P'kudei)", line: 'Shabbat HaChodesh' });
  });
  it('RED: plain V+P "Shabbat" and the ThreeTorahs (Rosh Chodesh) Tazria are offered by no row in the span, and are dropped', () => {
    expect([offered.has(VP), offered.has(TAZRIA_RC)]).toEqual([false, false]);
    const kept = reachableCands(cands, offered).map((c) => c.key);
    expect(kept).not.toContain('vp');
    expect(kept).not.toContain('tazria-rc');
  });
  it('GREEN: every offered reading and every custom range is kept, in order', () => {
    expect(reachableCands(cands, offered).map((c) => c.key)).toEqual(['vp-hachodesh', 'tazria', 'noach', 'vayigash-pm', 'custom']);
    expect(reachableCands(cands, new Set([VP, TAZRIA_RC, VP_HACHODESH, TAZRIA, NOACH, VAYIGASH_PM])).length).toBe(cands.length);
  });
});

describe('a reading already requested from the door, not yet gated, is never proposed again (tt-qj5p)', () => {
  // The request file as the reference has it: b81 gated (its goldens are in), then the planner's b83 relabelled by hand as
  // "# Batch 82" (in flight), and a qa batch of picker observations (no planner items).
  const REQ = [
    '# Batch 81 (2026-12-10), verification captures: readings unlocked per door-hour', '',
    '1. Vayigash / Shabbat afternoon (Vaychi), melody "Ashkenazic - Common Melody" (~10 min). Select reading ...', '',
    '# Batch 82 (2026-12-10), verification captures: readings unlocked per door-hour', '',
    'HIGH priority. Batch 2 of the greedy plan ...', '',
    '1. Mishpatim / Shabbat Triennial year 1, melody "Sephardic - Moroccan - (Idelsohn)" (~17 min). Select reading ...',
    '2. T\'rumah / Shabbat afternoon (T\'tazaveh), melody "Ashkenazic - Common Melody" (~10 min). Select reading ...',
    '3. Custom GEN1:1-1:5, melody "Ashkenazic - Common Melody" (~6 min). Custom reading, TYPE TORAH ...', '',
    'Matrix: speech cells gained ...', '',
    '# Batch qa11 (2026-12-10), picker observations only, no audio (after b82; ~10 min)', '',
    '1. Diaspora: press "-year" three times from a fresh launch ...',
  ].join('\n');
  const gatedSet = new Set(['b81']);
  const gated = (label: string) => gatedSet.has(goldenPrefix(label));
  const T = 'Torah|', CM = 'Ashkenazic - Common Melody', MOR = 'Sephardic - Moroccan - (Idelsohn)';
  const cands = [
    // the in-flight Mishpatim capture is the best per minute: the plan's first pick when pending requests are ignored
    { key: 'mishpatim-tri1', label: 'Mishpatim / Shabbat Triennial year 1', sk: T + MOR, pairs: new Set(['EXO 21:1\ta']), min: 5 },
    { key: 'trumah-pm', label: "T'rumah / Shabbat afternoon (T'tazaveh)", sk: T + CM, pairs: new Set(['EXO 27:20\tb']), min: 6 },
    { key: 'gen1-range', label: 'Custom GEN1:1-1:5', sk: T + CM, pairs: new Set(['GEN 1:1\tc']), min: 7 },
    // the same reading in another melody was not requested: still proposed
    { key: 'mishpatim-tri1-cm', label: 'Mishpatim / Shabbat Triennial year 1', sk: T + CM, pairs: new Set(['EXO 21:1\td']), min: 8 },
    // a gated batch's reading: dropped (if at all) by the coverage rule, not by this one
    { key: 'vayigash-pm', label: 'Vayigash / Shabbat afternoon (Vaychi)', sk: T + CM, pairs: new Set(['GEN 47:28\te']), min: 9 },
  ];
  const missing = new Map(cands.map((c) => [`r-${c.key}`, { sk: c.sk, pairs: [...c.pairs] }]));
  const none = coverageOf([]);

  it('parses the in-flight batch by its items, whatever its header number; gated and qa observation batches add nothing', () => {
    expect(goldenPrefix('82')).toBe('b82');
    expect(goldenPrefix('qa11')).toBe('qa11');
    expect(pendingItems(REQ, gated)).toEqual([
      { batch: '82', label: 'Mishpatim / Shabbat Triennial year 1', melody: MOR },
      { batch: '82', label: "T'rumah / Shabbat afternoon (T'tazaveh)", melody: CM },
      { batch: '82', label: 'Custom GEN1:1-1:5', melody: CM },
    ]);
  });
  it('the fixture: ignoring pending requests, the in-flight Mishpatim capture is the top pick (the old planner)', () => {
    expect(proposable(cands, missing, none)[0].cand.key).toBe('mishpatim-tri1');
  });
  it('RED before the fix: no pending item (reading or custom range) is proposed', () => {
    const got = proposable(notPending(cands, pendingItems(REQ, gated)), missing, none).map((g) => g.cand.key);
    for (const k of ['mishpatim-tri1', 'trumah-pm', 'gen1-range']) expect(got).not.toContain(k);
  });
  it('GREEN: the same reading in another melody, and a gated batch\'s reading, are still proposed, in order', () => {
    expect(proposable(notPending(cands, pendingItems(REQ, gated)), missing, none).map((g) => g.cand.key)).toEqual(['mishpatim-tri1-cm', 'vayigash-pm']);
  });
  it('RED before the fix: a neighbour singing the in-flight verses (T\'tzaveh / Weekday after T\'rumah pm) gains nothing', () => {
    // b82 item 2 (T'rumah / Shabbat afternoon (T'tazaveh)) records EXO 27:20, which is all T'tzaveh / Weekday misses
    const ttz = { key: 'ttzaveh-wk', label: "T'tzaveh / Weekday", sk: T + CM, pairs: new Set(['EXO 27:20\tb']), min: 4 };
    const all = [...cands, ttz], miss = new Map([...missing, ['r-ttzaveh-wk', { sk: ttz.sk, pairs: [...ttz.pairs] }]]);
    const pend = pendingItems(REQ, gated), kept = notPending(all, pend), made = all.filter((c) => !kept.includes(c));
    const got = proposable(kept, creditPending(miss, made), none);
    expect(got.map((g) => g.cand.key)).not.toContain('ttzaveh-wk');
    expect(got.flatMap((g) => g.gain)).not.toContain('r-ttzaveh-wk');
    // GREEN: what the in-flight batch does not record is still missing, and still proposed
    expect(got.map((g) => g.cand.key)).toEqual(['mishpatim-tri1-cm', 'vayigash-pm']);
    expect([...creditPending(miss, made).keys()].sort()).toEqual(['r-mishpatim-tri1-cm', 'r-vayigash-pm']);
  });
  it('once its batch is gated, nothing is pending: every candidate is kept', () => {
    gatedSet.add('b82');
    try {
      expect(pendingItems(REQ, gated)).toEqual([]);
      expect(notPending(cands, pendingItems(REQ, gated))).toEqual(cands);
    } finally { gatedSet.delete('b82'); }
  });
});
