// scripts/lib/verify-plan-captured.ts: verify-plan never re-proposes a reading the reference already captured (tt-2lup).
import { describe, expect, it } from 'vitest';
import {
  anchorTabs, blockedOn, capturedWhole, consonants, coverageOf, creditPending, fixQueue, goldenPrefix, madeIn, NOT_OFFERED, notPending, offeredCands, offeredPaths, overlay,
  isRangeLabel, itemKey, listedIn, parseGoldenCalls, parseRangeLabel, pendingCredit, pendingItems, PENDING_RANGES, proposable, rangeLabel, reachableCands, STEP_RULE, type Coverage,
} from '../../scripts/lib/verify-plan-captured';
import fs from 'node:fs';
import path from 'node:path';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { absFromIso } from '../../src/core/calendar/hebrew';
import { pickerRange } from '../../src/core/calendar/picker';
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
  // tt-7n9n: the golden one mark ahead (a vowel-only note 'u' opens 77:2): 77:2's consonants agree, its sof pasuq doesn't
  // ('w' a vowel-only note, 'r' a rest: no consonants, as in the calls)
  const shifted = parseGoldenCalls(callText(['a', 'b', 'u', 'c', 'w.', 'e']))[0];
  const ours2 = parseGoldenCalls(callText(['a', 'b', 'c', 'w.', 'r', 'e']))[0];
  const occ2 = [{ id: 'PSA 77:1', marks: [0, 1] }, { id: 'PSA 77:2', marks: [2, 3, 4] }];
  const vowelless = (_n: number, b: string) => (['u', 'w.', 'r'].includes(b) ? '' : b);
  it('RED (step rule off): a verse shifted by a vowel-only mark reads as a known diff', () => {
    STEP_RULE.on = false;
    try { expect(overlay(shifted, ours2, occ2, 2, id, vowelless).differs).toEqual(['PSA 77:2\tc\nw.\nr']); } finally { STEP_RULE.on = true; }
  });
  it('GREEN (tt-7n9n): a verse whose sof pasuq is on another mark in the golden is out of step: not covered', () => {
    expect(overlay(shifted, ours2, occ2, 2, id, vowelless)).toEqual({ same: ['PSA 77:1\ta\nb'], differs: [] });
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
  // tt-titt: the Ki Tissa Shabbat golden sings 30:13 mid-aliyah, exactly our call of Ki Tissa Shabbat; laid over Ki
  // Tissa Weekday, where 30:13 ends the Kohen aliyah (END_OF_ALIYAH), our call sings it otherwise. The golden says
  // nothing about that position: neither covered nor a known diff. A verse the golden sings like none of our calls stays one.
  const posOvs = [
    { sk: 'T', golden: 'kt-shabbat.txt', same: ['exo 30:13\tmid'], differs: ['exo 30:20\tx'] }, // over Ki Tissa Shabbat
    { sk: 'T', golden: 'kt-shabbat.txt', same: [], differs: ['exo 30:13\tend', 'exo 30:20\tx'] }, // over Ki Tissa Weekday
  ];
  it('RED (position rule off): a verse sung otherwise at another reading\'s aliyah end counts as a known diff', () => {
    expect([...coverageOf(posOvs, { position: false }).knownDiff.get('T')!].sort()).toEqual(['exo 30:13\tend', 'exo 30:20\tx']);
  });
  it('GREEN (tt-titt): a golden that sings the verse as our call of another reading says nothing about this position', () => {
    const cov = coverageOf(posOvs);
    expect([...cov.knownDiff.get('T')!]).toEqual(['exo 30:20\tx']);
    expect(cov.covered.get('T')!.has('exo 30:13\tend')).toBe(false);
    expect(cov.covered.get('T')!.has('exo 30:13\tmid')).toBe(true);
  });
  it('control (tt-titt): the rule is per golden: another golden\'s same verse does not excuse this golden\'s diff', () => {
    const cov = coverageOf([{ sk: 'T', golden: 'a.txt', same: ['v\tp'], differs: [] }, { sk: 'T', golden: 'b.txt', same: [], differs: ['v\tq'] }]);
    expect([...cov.knownDiff.get('T')!]).toEqual(['v\tq']);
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

describe('a reading offered only years away is reached by pressing ±year on (tt-last3: the front page\'s last three)', () => {
  // Tzav "Haftarah", Pinchas "Before 17th of Tammuz" and Vayakhel "Sephardim and Chabad" are plain haftarot that fall on
  // a plain Shabbat in no range within two years of 13-Dec-2026, so the planner never proposed them. The original's ±year
  // buttons step on (M7: +9 observed): -4 holds Tzav 19-Mar-2022 and, in Israel, Pinchas 16-Jul-2022; +8 Vayakhel 2035.
  const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
  const today = absFromIso('2026-12-13');
  const near = offeredPaths(sedrot, today, { far: false });
  const wide = offeredPaths(sedrot, today);
  const LAST3 = ['Tzav~10', 'Pinchas~11', 'Vayakhel~24'];
  it('the three are the haftarot named (positive control on the ids)', () => {
    const opt = (k: string) => { const [rd, i] = k.split('~'); return sedrot.find((x) => x.name === rd)!.options[+i]; };
    expect(LAST3.map((k) => `${opt(k).type} ${opt(k).name} ${opt(k).parts.map((p) => p.raw).join(' ')}`)).toEqual([
      'Haftarah Haftarah JER7:21-8:3 JER9:22-9:23', 'Haftarah Before 17th of Tammuz 1KI18:46-19:21', 'Haftarah Sephardim and Chabad 1KI7:13-7:26']);
  });
  it('RED: the near span alone (0, ±1, ±2) offers none of them', () => {
    expect(near.size).toBeGreaterThan(300);
    expect(LAST3.filter((k) => near.has(k))).toEqual([]);
  });
  it('GREEN: the far span offers each, from the nearest row', () => {
    expect(wide.get('Tzav~10')).toMatchObject({ locale: 'diaspora', off: -4, filter: 'all', row: 'Tzav', dates: '19-Mar-2022', list: 'Haftarah readings (Tzav)', line: 'Haftarah' });
    expect(wide.get('Pinchas~11')).toMatchObject({ locale: 'israel', off: -4, row: 'Pinchas', dates: '16-Jul-2022', line: 'Haftarah: Before 17th of Tammuz' });
    expect(wide.get('Vayakhel~24')).toMatchObject({ locale: 'diaspora', off: 8, row: 'Vayakhel', dates: '3-Mar-2035', line: 'Haftarah: Sephardim and Chabad' });
  });
  it('the far walk lands where pickerRange does (the row lies in pickerRange(today, -4) and (today, +8))', () => {
    const inside = (iso: string, off: number, l: 'diaspora' | 'israel') => { const r = pickerRange(today, off, l), a = absFromIso(iso); return a >= r.from && a <= r.to; };
    expect([inside('2022-03-19', -4, 'diaspora'), inside('2022-07-16', -4, 'israel'), inside('2035-03-03', 8, 'diaspora')]).toEqual([true, true, true]);
    expect([inside('2022-03-19', -2, 'diaspora'), inside('2035-03-03', 2, 'diaspora')]).toEqual([false, false]);
  });
  it('every reading the near span offers keeps its path; plain V+P "Shabbat" and the Rosh Chodesh Tazria stay unoffered', () => {
    const moved = [...near].filter(([k, p]) => JSON.stringify(wide.get(k)) !== JSON.stringify(p)).map(([k]) => k);
    expect(moved).toEqual([]);
    expect(wide.size).toBeGreaterThan(near.size);
    const r = sedrot.find((x) => x.name === "Vayakhel+P'kudei")!, t = sedrot.find((x) => x.name === 'Tazria')!;
    const vp = encodeReadingId({ kind: 'catalog', reading: r.name, optionIdx: r.options.findIndex((o) => o.name === 'Shabbat' && o.cycle === '0') });
    const trc = encodeReadingId({ kind: 'catalog', reading: t.name, optionIdx: t.options.findIndex((o) => o.name === 'Shabbat' && o.cycle === '0' && o.type === 'Torah' && o.attr('SPECIAL') === 'ThreeTorahs') });
    expect([wide.has(vp), wide.has(trc)]).toEqual([false, false]);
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

describe('a capture the door has made is never proposed again, whatever its verdict (tt-h9u2)', () => {
  // Current main data: the reference's request file, the golden files and the test-matrix manifest, read as verify-plan.ts
  // reads them. b106 item 3 (Tazria haftarah, Common Melody) was gated with a known diff and re-proposed as b112 item 1;
  // b111 item 1 (YK 2028 Reform-Holiday, Binder Hi Holiday (Mod)) is gated on tabs 1-3, the original's whole Play, and
  // was re-proposed in b116, b117 and b118: the coverage rule cannot see either (verses not covered, or another text).
  const ROOT = path.resolve(__dirname, '../..');
  const REQ_FILE = process.env.TT_PENDING_REQUESTS ?? '$TT_HANDOFF/requests/js-verification-batch-6.md';
  const text = fs.readFileSync(REQ_FILE, 'utf8');
  const goldens = fs.readdirSync(path.join(ROOT, 'tests/fixtures/golden'));
  const manifest = fs.readFileSync(path.join(ROOT, 'scripts/lib/test-matrix-manifest.ts'), 'utf8');
  // verify-plan.ts's `gated` and the made test, inline (as the planner writes them)
  const gated = (label: string) => { const p = goldenPrefix(label); return goldens.some((f) => f.startsWith(`${p}-`)) && manifest.includes(`'${p}-`); };
  const made = (label: string, n: number) => { const p = `${goldenPrefix(label)}-${n}-`; return goldens.some((f) => f.startsWith(p)) && manifest.includes(`'${p}`); };
  // every catalogue reading in three melodies, labelled as the planner labels it (nameOf)
  const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
  const CM = 'Ashkenazic - Common Melody', BHH = 'Ashkenazic - Binder Hi Holiday (Mod)', SPIRO = 'Ashkenazic - Spiro';
  const BINDER = 'Ashkenazic - Binder';
  // with its id and its tab list, as verify-plan.ts's candidates carry them (tabsOf: the request item's "(8 tabs: ...)")
  const cands = sedrot.flatMap((rd) => rd.options.flatMap((op, optionIdx) => [CM, BHH, SPIRO, BINDER].map((m) => {
    const label = `${rd.name} / ${op.name}${op.type === 'Haftarah' ? ' (haftarah)' : ''}`;
    return { key: `${label}|${m}`, label, sk: `T|${m}`, id: encodeReadingId({ kind: 'catalog', reading: rd.name, optionIdx }),
      tabs: tabParts(op).map((t) => t.raw).join(', ') };
  })));
  const TAZRIA = 'Tazria / Haftarah (haftarah)|' + CM, YK = 'Yom Kippur / Shabbat Shacharit Reform-Holiday Melody|' + BHH;

  it('positive control: both repeats are candidates, and their goldens are in and gated', () => {
    const keys = cands.map((c) => c.key);
    expect(keys).toContain(TAZRIA);
    expect(keys).toContain(YK);
    expect([gated('106'), gated('111'), made('106', 3), made('111', 1)]).toEqual([true, true, true, true]);
    expect(madeIn(goldens, manifest)('111', 1)).toBe(true);
  });
  it('RED before the fix: neither repeat is proposed (b106 item 3, b111 item 1)', () => {
    const kept = notPending(cands, pendingItems(text, gated, made)).map((c) => c.key);
    expect(kept).not.toContain(TAZRIA);
    expect(kept).not.toContain(YK);
  });
  it('GREEN: the same readings in another melody, and readings never requested, are still proposed', () => {
    const kept = notPending(cands, pendingItems(text, gated, made)).map((c) => c.key);
    expect(kept).toContain('Tazria / Haftarah (haftarah)|' + BHH);
    expect(kept).toContain('Yom Kippur / Shabbat Shacharit Reform-Holiday Melody|' + CM);
    expect(kept.length).toBeGreaterThan(cands.length * 0.8);
  });
  // tt-vuv1: Chukkat has three "Shabbat Triennial year 2" options (cycles 2SSS NUM20:1-21:10, 2TST NUM21:11-22:1, 2SST
  // NUM20:22-22:1) and several year 3 ones. b202 item 6 made the 2SST one in Binder (byte for byte), b198 item 2 the 3TTS
  // year 3 (NUM19:1-20:21); by label alone they also dropped Chukkat~18, ~20 and ~22 as made, and the b204 plan left
  // those three "made ... stays partial" in Binder (841 of 846). The item's tab list names the one reading it made.
  // b206 item 1 then made the 2TST one (Chukkat~20, NUM21:11-22:1) in Binder. Chukkat~18 (2SSS, made in Common Melody only, by
  // b205 item 1) and ~22 (year 3: b206 1's very eight tabs, but another label, so no item names it; the coverage rule credits it)
  // were not named by a made Binder item, and only the tab list tells them from the made options of their label. b212 item 1 then
  // made Chukkat~18 in Binder too (In Israel, 20-Jun-2026): ~22 stays the one other
  const binder = (id: string) => cands.find((c) => c.id === id && c.sk === `T|${BINDER}`)!;
  const MADE = ['Chukkat~8', 'Chukkat~26', 'Chukkat~20', 'Chukkat~18'], OTHER = ['Chukkat~22'];
  it('tt-vuv1 positive control: b198 2, b202 6, b206 1 and b212 1 are made, with tab lists; the same-label Chukkat option ~22 has other tabs', () => {
    const items = pendingItems(text, gated, made).filter((p) => p.made && p.melody === BINDER && p.label.startsWith('Chukkat / Shabbat Triennial'));
    expect(items.map((p) => [p.batch, p.label, p.tabs])).toEqual(expect.arrayContaining([
      ['198', 'Chukkat / Shabbat Triennial year 3', binder('Chukkat~8').tabs],
      ['202', 'Chukkat / Shabbat Triennial year 2', binder('Chukkat~26').tabs],
      ['206', 'Chukkat / Shabbat Triennial year 2', binder('Chukkat~20').tabs],
      ['212', 'Chukkat / Shabbat Triennial year 2', binder('Chukkat~18').tabs]]));
    // Chukkat~22 (year 3) opens b206 1's eight tabs, under another label
    expect([binder('Chukkat~22').label, binder('Chukkat~22').tabs]).toEqual(['Chukkat / Shabbat Triennial year 3', binder('Chukkat~20').tabs]);
    for (const id of OTHER) {
      expect(binder(id).label).toMatch(/^Chukkat \/ Shabbat Triennial year [23]$/);
      // the label is a made item's label (what the old match dropped), the (label, tab list) none of theirs
      expect(items.map((p) => p.label), id).toContain(binder(id).label);
      expect(items.map((p) => `${p.label}|${p.tabs}`), id).not.toContain(`${binder(id).label}|${binder(id).tabs}`);
    }
    // b205 1 made Chukkat~18 in Common Melody (b212 1 in Binder)
    expect(pendingItems(text, gated, made).filter((p) => p.made && p.batch === '205').map((p) => [p.label, p.melody, p.tabs]))
      .toEqual([['Chukkat / Shabbat Triennial year 2', 'Ashkenazic - Common Melody', binder('Chukkat~18').tabs]]);
  });
  it('tt-vuv1 RED before the fix: a made item drops only the reading with its tabs, not another option of the same label', () => {
    const items = pendingItems(text, gated, made), kept = notPending(cands, items);
    // an option a later batch has requested in Binder (pending, not made) is rightly not proposed; the check holds for the rest,
    // and at least one of the two stays checked
    const asked = new Set(items.filter((p) => !p.made).map(itemKey));
    const free = OTHER.filter((id) => !listedIn(asked, binder(id)));
    expect(free.length).toBeGreaterThanOrEqual(1);
    for (const id of free) expect(kept, id).toContain(binder(id));
    for (const id of OTHER.filter((id) => !free.includes(id))) expect(kept, id).not.toContain(binder(id));
    for (const id of MADE) expect(kept, id).not.toContain(binder(id));
    // red: matched by label and melody alone (the tab lists dropped), the same-label options are dropped as made too
    const byLabel = notPending(cands, items.map(({ tabs: _t, ...p }) => p));
    for (const id of [...MADE, ...OTHER]) expect(byLabel, id).not.toContain(binder(id));
  });
  it('tt-vuv1: an item whose tab list no option of its label has now (the catalogue changed) falls back to its label', () => {
    const tabsOfLabel = (l: string) => cands.filter((c) => c.label === l && c.sk === `T|${CM}`).map((c) => c.tabs);
    const { items, stale } = anchorTabs(pendingItems(text, gated, made), tabsOfLabel);
    // b152 1: written with 5 tabs; the option has 6 now (the NUM29:1-6 Maftir)
    const RH = 'Rosh Hashanah / Rosh Hashanah-Standard Melody (Reform Svc 2-B\'reisheet)';
    expect(stale.map((p) => [p.batch, p.label])).toContainEqual(['152', RH]);
    const kept = notPending(cands, items);
    expect(kept.find((c) => c.label === RH && c.sk === `T|${CM}`)).toBeUndefined();
    // RED without the fallback: the stale item names nothing, and the made reading would be proposed again
    expect(notPending(cands, pendingItems(text, gated, made)).find((c) => c.label === RH && c.sk === `T|${CM}`)).toBeDefined();
    // the Chukkat items keep their tabs (they still name one option each)
    expect(items.filter((p) => p.made && p.label.startsWith('Chukkat / Shabbat Triennial') && p.melody === BINDER).every((p) => !!p.tabs)).toBe(true);
    expect(stale.length).toBeLessThan(items.filter((p) => p.tabs).length / 10);
  });
  it('tt-vuv1: an item without a tab list (a hand-written or older item) still matches by label and melody', () => {
    const REQ = ['# Batch 81 (2026-12-10)', '1. A / Shabbat, melody "M" (~5 min). Start from the first tab "Rishon" (2 tabs: GEN1:1-1:5, GEN1:6-1:8), every tab ticked.',
      '2. B / Shabbat, melody "M" (~5 min).'].join('\n');
    const items = pendingItems(REQ, () => false);
    expect(items).toEqual([{ batch: '81', label: 'A / Shabbat', melody: 'M', tabs: 'GEN1:1-1:5, GEN1:6-1:8' }, { batch: '81', label: 'B / Shabbat', melody: 'M' }]);
    const c = (label: string, tabs: string) => ({ label, sk: 'T|M', tabs });
    const all = [c('A / Shabbat', 'GEN1:1-1:5, GEN1:6-1:8'), c('A / Shabbat', 'GEN1:1-1:8'), c('B / Shabbat', 'X'), c('B / Shabbat', 'Y')];
    expect(notPending(all, items)).toEqual([all[1]]);
  });
  it('made items come flagged (never credited); an item of a gated batch with no golden of its own is not listed', () => {
    const REQ = ['# Batch 81 (2026-12-10)', '1. A / Shabbat, melody "M" (~5 min).', '2. B / Shabbat, melody "M" (~5 min).', '# Batch 82 (2026-12-10)', '1. C / Shabbat, melody "M" (~5 min).'].join('\n');
    const fake = madeIn(['b81-1-a.txt'], "captures: ['b81-1-a.txt']");
    expect(pendingItems(REQ, (l) => l === '81', fake)).toEqual([
      { batch: '81', label: 'A / Shabbat', melody: 'M', made: true },
      { batch: '82', label: 'C / Shabbat', melody: 'M' },
    ]);
    // a golden the manifest does not name is not made (not gated yet)
    expect(madeIn(['b81-1-a.txt'], '')('81', 1)).toBe(false);
  });
});

describe('a pending custom range is credited as made too (tt-fy5f: b129 "from 339" after b128\'s 352; NUM29:25-26 -> 24-26)', () => {
  // b130 in flight: a catalogue reading and the custom range NUM29:25-26, both Common Melody. Sukkot Day 3 (two readings)
  // misses only NUM 29:25-26; Mattot+Masei pm misses only what its own capture records.
  const REQ = [
    '# Batch 130 (2026-12-13), verification captures: readings Verified in Common Melody per door-hour (plan phase 2)', '',
    '1. Custom NUM29:25-29:26, melody "Ashkenazic - Common Melody" (~6 min). Custom reading, TYPE TORAH, Reading 1 exactly NUM29:25-29:26 (as b64); speak capture.',
    '2. Mattot+Masei / Shabbat afternoon (D\'varim), melody "Ashkenazic - Common Melody" (~9 min). Select reading ...',
    '8. Custom Haftarah EZE ch. 46, melody "Ashkenazic - Common Melody" (~16 min). Custom reading, TYPE HAFTARAH, book EZE ...',
  ].join('\n');
  const CM = 'Ashkenazic - Common Melody', T = 'Torah|' + CM, H = 'Haftarah|' + CM;
  const lastVerse = (code: string, ch: number) => (code === 'EZE' && ch === 46 ? 24 : code === 'NUM' && ch === 29 ? 39 : undefined);
  type C = { key: string; label: string; sk: string; pairs: Set<string>; min: number };
  // the range builder (verify-plan's rangeCand in miniature): every verse of the range, content "cm"
  const range = (label: string): C | null => {
    const rg = parseRangeLabel(label, lastVerse);
    if (!rg) return null;
    const pairs = new Set<string>();
    for (let ch = rg.from.ch; ch <= rg.to.ch; ch++)
      for (let v = ch === rg.from.ch ? rg.from.v : 1; v <= (ch === rg.to.ch ? rg.to.v : lastVerse(rg.code, ch)!); v++) pairs.add(`${rg.code.toLowerCase()} ${ch}:${v}\tcm`);
    return { key: label, label: rangeLabel(rg), sk: rg.type === 'haftarah' ? H : T, pairs, min: 5 + pairs.size / 10 };
  };
  const mattot: C = { key: 'mattot-pm', label: "Mattot+Masei / Shabbat afternoon (D'varim)", sk: T, pairs: new Set(['deu 1:1\tcm']), min: 9 };
  const cands: C[] = [mattot];
  const missing = new Map([
    ['sukkot-d3-wk', { sk: T, pairs: ['num 29:25\tcm', 'num 29:26\tcm'] }],
    ['sukkot-d3-sh', { sk: T, pairs: ['num 29:25\tcm', 'num 29:26\tcm'] }],
    ['mattot-pm', { sk: T, pairs: ['deu 1:1\tcm'] }],
    ['hachodesh-ash', { sk: H, pairs: ['eze 46:1\tcm', 'eze 46:2\tcm'] }],
  ]);
  const pend = pendingItems(REQ, () => false);
  // b130's own plan said: these three captures verify all four readings (its "to Y")
  const Y = 4;
  // the windows the next plan's range search builds around the still-missing NUM 29:25-26 (rangeCandsFor's four places)
  const windows = ['Custom NUM29:25-29:25', 'Custom NUM29:26-29:26', 'Custom NUM29:25-29:26', 'Custom NUM29:24-29:26', 'Custom NUM29:25-29:27', 'Custom NUM29:24-29:25']
    .map((l) => range(l)!);
  const next = (credit: C[]) => {
    const left = creditPending(missing, credit);
    return { X: missing.size - left.size, proposed: proposable(notPending(windows, pend), left, coverageOf([])).map((g) => g.cand.label) };
  };

  it('the labels round-trip: Torah chapter:verse, Haftarah whole chapters', () => {
    expect(parseRangeLabel('Custom NUM29:25-29:26', lastVerse)).toEqual({ code: 'NUM', from: { ch: 29, v: 25 }, to: { ch: 29, v: 26 }, type: 'torah' });
    expect(parseRangeLabel('Custom Haftarah EZE ch. 46', lastVerse)).toEqual({ code: 'EZE', from: { ch: 46, v: 1 }, to: { ch: 46, v: 24 }, type: 'haftarah' });
    expect(parseRangeLabel('Custom 1KI18:46-19:21', lastVerse)?.code).toBe('1KI');
    for (const l of ['Custom NUM29:24-29:26', 'Custom Haftarah EZE ch. 46', 'Custom EXO33:19-33:19']) expect(rangeLabel(parseRangeLabel(l, lastVerse)!)).toBe(l);
    expect(parseRangeLabel("Mattot+Masei / Shabbat afternoon (D'varim)", lastVerse)).toBeNull();
  });
  it('RED (pending ranges off, the old planner): the ranges are not credited, X falls short of Y, and the next window creeps one verse wider', () => {
    PENDING_RANGES.on = false;
    try {
      const { credit, unbuilt } = pendingCredit(cands, pend, range);
      expect(credit.map((c) => c.key)).toEqual(['mattot-pm']);
      expect(unbuilt).toEqual([]);
      const { X, proposed } = next(credit);
      expect(X).toBe(1);
      expect(X).toBeLessThan(Y);
      expect(proposed).toContain('Custom NUM29:24-29:26'); // b131 item 1
      expect(proposed).not.toContain('Custom NUM29:25-29:26'); // its own window: dropped as pending
    } finally { PENDING_RANGES.on = true; }
  });
  it('GREEN: both pending ranges are credited, X = Y, and no window around NUM 29:25-26 is proposed again', () => {
    const { credit, unbuilt } = pendingCredit(cands, pend, range);
    expect(credit.map((c) => c.label)).toEqual(["Mattot+Masei / Shabbat afternoon (D'varim)", 'Custom NUM29:25-29:26', 'Custom Haftarah EZE ch. 46']);
    expect(unbuilt).toEqual([]);
    expect(next(credit)).toEqual({ X: Y, proposed: [] });
  });
  it('GREEN: a verse the pending range does not hold is still missing, and its window (only) is proposed', () => {
    const miss24 = new Map([...missing, ['sukkot-d4', { sk: T, pairs: ['num 29:24\tcm', 'num 29:25\tcm'] }]]);
    const left = creditPending(miss24, pendingCredit(cands, pend, range).credit);
    expect(left.get('sukkot-d4')?.pairs).toEqual(['num 29:24\tcm']);
    expect(proposable(notPending(windows, pend), left, coverageOf([]))[0].cand.label).toBe('Custom NUM29:24-29:25');
  });
  it('a custom item that builds no candidate is reported (the planner fails on it), never silently skipped', () => {
    const { unbuilt } = pendingCredit(cands, pend, (l) => (l.includes('Haftarah') ? null : range(l)));
    expect(unbuilt.map((p) => p.label)).toEqual(['Custom Haftarah EZE ch. 46']);
  });
  it('control: the real request file\'s planner-shaped custom items parse; hand-written ones are not taken for ranges', () => {
    const real = '$TT_HANDOFF/requests/js-verification-batch-6.md';
    if (!fs.existsSync(real)) return;
    const items = pendingItems(fs.readFileSync(real, 'utf8'), () => false).filter((p) => p.label.startsWith('Custom '));
    const shaped = items.filter((p) => isRangeLabel(p.label));
    expect(shaped.length).toBeGreaterThan(5);
    expect(shaped.filter((p) => !parseRangeLabel(p.label, () => 30)).map((p) => p.label)).toEqual([]);
    expect(isRangeLabel('Custom range Gen 43:29 (one verse)')).toBe(false);
    expect(isRangeLabel('Custom 2KI5:17-5:18 (two verses)')).toBe(false);
    expect(pendingCredit([], [{ batch: '54b', label: 'Custom range Gen 43:29 (one verse)', melody: CM }], () => null)).toEqual({ credit: [], unbuilt: [] });
  });
});
