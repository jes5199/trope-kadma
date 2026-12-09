// The mobile UI's validation badges (slice 2, tt-ri6s.6): badgeFor's rule on a hand-made index, and the committed index
// (src/mobile/generated/validation.json, scripts/validation-index.ts) on known readings. Its staleness is checked in
// tests/unit/mobile-validation-index.test.ts.
import { parseSedrot, type SedrotOption } from '../../src/core/catalog/sedrot';
import { encodeReadingId } from '../../src/mobile/profile';
import { badgeDetail, badgeFor, matrixRow, optionRows, rangeBadge, readingBadge, type ValidationIndex } from '../../src/mobile/validation';
import { customCatalog } from '../../src/core/custom/custom';
import committed from '../../src/mobile/generated/validation.json';
import { readData } from '../helpers/data';

const CM = 'ashkenazic-common-melody';
const index = committed as ValidationIndex;
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
/** the catalogue option whose tabs read exactly `raws` (and its reading id), among options of `type` */
const find = (type: string, raws: string): { id: string; option: SedrotOption } => {
  for (const r of sedrot) {
    const i = r.options.findIndex((o) => o.type === type && o.parts.map((p) => p.raw).join(' ') === raws);
    if (i >= 0) return { id: encodeReadingId({ kind: 'catalog', reading: r.name, optionIdx: i }), option: r.options[i] };
  }
  throw new Error(`no ${type} option reading ${raws}`);
};
const badgeOf = (type: string, raws: string, style = CM) => {
  const { id, option } = find(type, raws);
  return { id, ...badgeFor(index, id, optionRows(option), style) };
};

describe('badgeFor: the rule', () => {
  const idx: ValidationIndex = { v: 1, checked: { gen: [CM] }, text: { gen: 'EX', haftarot: 'IN' }, readings: { A: { m: 10, s: { [CM]: 10, other: 4 } } } };
  it('Verified: the style is checked for the book and every verse matched', () => {
    expect(badgeFor(idx, 'A', ['gen'], CM)).toEqual({ level: 'verified', n: 10, m: 10, checked: true, text: 'EX', by: 'capture' });
  });
  it('Partly verified: some verses matched, or all but the style not checked for every book read', () => {
    expect(badgeFor(idx, 'A', ['gen'], 'other').level).toBe('partial');
    expect(badgeFor(idx, 'A', ['gen', 'haftarot'], CM)).toMatchObject({ level: 'partial', checked: false, text: 'IN' });
    expect(badgeDetail(badgeFor(idx, 'A', ['gen'], 'other'), false).chant).toBe('Chant checked for 4 of 10 verses.');
  });
  it('Not verified: no matched verse (an unknown reading or style; a custom range says so)', () => {
    expect(badgeFor(idx, 'B', ['gen'], CM)).toMatchObject({ level: 'none', n: 0 });
    expect(badgeFor(idx, null, [], CM)).toMatchObject({ level: 'none', text: null });
    expect(badgeDetail(badgeFor(idx, null, [], CM), true).chant).toMatch(/Custom ranges are not checked yet/);
  });
  it('matrixRow: the test matrix rows', () => {
    expect([matrixRow('Torah', 'gen', 1), matrixRow('Haftarah', 'zec', 2), matrixRow('Tehillim', 'psa', 42), matrixRow('Ruth-Koheles-ShirHashirim', 'sos', 1), matrixRow('Torah', 'isa', 1)])
      .toEqual(['gen', 'haftarot', 'psa2', 'shir', null]);
  });
});

describe('the committed index on known readings (Common Melody)', () => {
  it("B'reisheet (Gen 1:1-6:8 and Maftir, captured whole: dectalk-speak-breisheet-rishon-207) is Verified", () => {
    expect(badgeOf('Torah', 'GEN1:1-2:3 GEN2:4-2:19 GEN2:20-3:21 GEN3:22-4:18 GEN4:19-4:22 GEN4:23-5:24 GEN5:25-6:8'))
      .toMatchObject({ id: "B'reisheet", level: 'verified', n: 146, m: 146, checked: true });
  });
  it("Zech 2:14-4:7 (B'ha'alotcha's haftarah, b24-3): Partly verified, 20 of 21 verses (one pinned known difference)", () => {
    expect(badgeOf('Haftarah', 'ZEC2:14-4:7')).toMatchObject({ level: 'partial', n: 20, m: 21, checked: true });
  });
  it('Num 7:1-17 (Chanukah Day 1, weekday): Not verified. No capture is of it; gv2-mikeitz-rc-maftir captures Num 7:42-47, whose '
    + 'text repeats 7:12-17 (another prince), and credits only its own verses (the repeated-text guard)', () => {
    expect(badgeOf('Torah', 'NUM7:1-7:11 NUM7:12-7:14 NUM7:15-7:17')).toMatchObject({ level: 'none', n: 0, checked: true });
  });
  // reference b61: the Hanukkah captures (Num 7:18-41, 7:48-8:4) credit Nasso's Num 7 where its call is the same (was 5: gv2's 7:42-47)
  it("Nasso (Shabbat): Partly verified, 64 verses: Num 7 as captured in Chanukah's readings (gv2, b61), where Nasso's call is the same", () => {
    expect(badgeOf('Torah', 'NUM4:21-4:37 NUM4:38-4:49 NUM5:1-5:10 NUM5:11-6:27 NUM7:1-7:41 NUM7:42-7:71 NUM7:72-7:89'))
      .toMatchObject({ level: 'partial', n: 64, m: 176 });
  });
  it('1 Kgs 7:40-50 (Shabbat Chanukah II haftarah, captured whole: b61-1kgs7-chanukah2): Verified', () => {
    expect(badgeOf('Haftarah', '1KI7:40-7:50')).toMatchObject({ level: 'verified', n: 11, m: 11, checked: true });
  });
  it('a style nobody captured for a book is Not verified there', () => {
    expect(badgeOf('Torah', 'GEN1:1-2:3 GEN2:4-2:19 GEN2:20-3:21 GEN3:22-4:18 GEN4:19-4:22 GEN4:23-5:24 GEN5:25-6:8', 'ashkenazic-kreinces').level).toBe('none');
  });
});

// Custom ranges (owner request: GEN.1.1-1.1 said Not verified although B'reisheet's capture holds Gen 1:1): a range is
// one tab, so each verse is at one position (o only, f first, l last, i inside); a verse counts only when it is matched
// at that position (index.verses, scripts/validation-index.ts step 5).
const range = (code: string, fc: number, fv: number, tc: number, tv: number): SedrotOption =>
  customCatalog([{ name: 'r', type: 'torah', slots: { KOHEN: `${code}${fc}:${fv}-${tc}:${tv}` } }])[0].options[0];

describe('rangeBadge: the rule', () => {
  const idx: ValidationIndex = { v: 1, checked: { gen: [CM] }, text: { gen: 'EX' }, readings: {},
    verses: { [`Torah|${CM}`]: { 'gen 1': 'fi,i,i,il,i' } } };
  it('a range is Verified when every verse is matched at its own position (by: verses)', () => {
    expect(rangeBadge(idx, range('GEN', 1, 1, 1, 4), CM)).toEqual({ level: 'verified', n: 4, m: 4, checked: true, text: 'EX', by: 'verses' });
  });
  it('RED: a range whose only uncovered verse is a tab boundary (its last: END_OF_ALIYAH) stays Partly verified', () => {
    // Gen 1:5 is matched inside a range (i) but never as a range's last verse (l)
    expect(rangeBadge(idx, range('GEN', 1, 1, 1, 5), CM)).toMatchObject({ level: 'partial', n: 4, m: 5 });
    // Gen 1:2 is never a range's first verse
    expect(rangeBadge(idx, range('GEN', 1, 2, 1, 4), CM)).toMatchObject({ level: 'partial', n: 2, m: 3 });
  });
  it('a one-verse range needs the verse matched as a range of its own (o): credit inside a reading is not enough', () => {
    expect(rangeBadge(idx, range('GEN', 1, 2, 1, 2), CM)).toMatchObject({ level: 'none', n: 0, m: 1, by: null });
  });
  it('another style, or no verse data, gives Not verified', () => {
    expect(rangeBadge(idx, range('GEN', 1, 1, 1, 4), 'other').level).toBe('none');
    expect(rangeBadge({ ...idx, verses: undefined }, range('GEN', 1, 1, 1, 4), CM).level).toBe('none');
  });
  it('a range captured whole (index.ranges "all", door b64) is Verified BY CAPTURE, every verse counted', () => {
    const cap: ValidationIndex = { ...idx, ranges: { [`Torah|${CM}`]: { 'GEN1:2-1:2': 'all', 'GEN1:1-1:5': 4 } } };
    // Gen 1:2 alone has no position letter 'o' (none above), yet the range itself was captured
    expect(rangeBadge(cap, range('GEN', 1, 2, 1, 2), CM)).toEqual({ level: 'verified', n: 1, m: 1, checked: true, text: 'EX', by: 'capture' });
    expect(badgeDetail(rangeBadge(cap, range('GEN', 1, 2, 1, 2), CM), true).chant)
      .toBe('Chant checked for its one verse, recorded from TropeTrainer 6 as this very range.');
    // RED: a range captured only in part (a count, not "all") is read verse by verse as before
    expect(rangeBadge(cap, range('GEN', 1, 1, 1, 5), CM)).toMatchObject({ level: 'partial', n: 4, m: 5, by: 'verses' });
    // RED: another style, or a range the capture is not of (one verse longer), gets nothing from it
    expect(rangeBadge(cap, range('GEN', 1, 2, 1, 2), 'other').level).toBe('none');
    expect(rangeBadge(cap, range('GEN', 1, 2, 1, 3), CM)).toMatchObject({ level: 'none', n: 0, m: 2, by: null });
  });
  it('readingBadge dispatches; badgeFor says whether a catalogue verdict is by capture or verse by verse', () => {
    expect(readingBadge(idx, 'GEN.1.1-1.4', range('GEN', 1, 1, 1, 4), CM, true).level).toBe('verified');
    const cat: ValidationIndex = { ...idx, readings: { A: { m: 3, s: { [CM]: 3 } }, B: { m: 3, s: { [CM]: 3 }, v: { [CM]: 1 } } } };
    expect(badgeFor(cat, 'A', ['gen'], CM)).toMatchObject({ level: 'verified', by: 'capture' });
    expect(badgeFor(cat, 'B', ['gen'], CM)).toMatchObject({ level: 'verified', by: 'verses' });
    expect(badgeDetail(badgeFor(cat, 'B', ['gen'], CM), false).chant)
      .toBe('Chant checked for all 3 verses, some verse by verse in other readings that sing them the same.');
    expect(badgeDetail(rangeBadge(idx, range('GEN', 1, 1, 1, 5), CM), true).chant)
      .toBe('Chant checked for 4 of 5 verses, verse by verse, each where it stands in this range.');
  });
});

describe('the committed index on custom ranges (Common Melody)', () => {
  // reference b64: the five ranges the original was recorded playing as custom readings (was: GEN.1.1-1.1 Not verified, 0/1,
  // since Gen 1:1 alone closes with END_OF_ALIYAH and no capture sang it so; the other four Verified verse by verse)
  it('the five b64 ranges are Verified by a capture of the range itself', () => {
    expect(index.ranges?.[`Torah|${CM}`]).toEqual({ 'DEU34:10-34:12': 'all', 'GEN1:1-1:1': 'all', 'GEN1:1-1:5': 'all', 'GEN1:29-2:3': 'all', 'GEN1:5-1:5': 'all' });
    expect(rangeBadge(index, range('GEN', 1, 1, 1, 1), CM)).toMatchObject({ level: 'verified', n: 1, m: 1, checked: true, by: 'capture' });
    expect(rangeBadge(index, range('GEN', 1, 1, 1, 5), CM)).toMatchObject({ level: 'verified', n: 5, m: 5, checked: true, by: 'capture' });
    expect(rangeBadge(index, range('GEN', 1, 29, 2, 3), CM)).toMatchObject({ level: 'verified', n: 6, m: 6, by: 'capture' });
    expect(rangeBadge(index, range('DEU', 34, 10, 34, 12), CM)).toMatchObject({ level: 'verified', n: 3, m: 3, by: 'capture' });
    expect(rangeBadge(index, range('GEN', 1, 5, 1, 5), CM)).toMatchObject({ level: 'verified', n: 1, m: 1, by: 'capture' });
  });
  it('Gen 1:1 as a range\'s only verse (o) is now recorded, from b64-1: GEN.1.1-1.2 still lacks 1:2 as a last verse', () => {
    expect(index.verses?.[`Torah|${CM}`]['gen 1'].split(',')[0]).toBe('of');
    expect(rangeBadge(index, range('GEN', 1, 1, 1, 2), CM)).toMatchObject({ level: 'partial', n: 1, m: 2, by: 'verses' });
  });
  it('GEN.1.2-1.4: Partly verified. 1:4 was never captured closing a tab', () => {
    expect(rangeBadge(index, range('GEN', 1, 2, 1, 4), CM)).toMatchObject({ level: 'partial', n: 2, m: 3 });
  });
  it("B'reisheet stays Verified by a capture of itself (the sheet's wording is unchanged)", () => {
    expect(badgeOf('Torah', 'GEN1:1-2:3 GEN2:4-2:19 GEN2:20-3:21 GEN3:22-4:18 GEN4:19-4:22 GEN4:23-5:24 GEN5:25-6:8')).toMatchObject({ level: 'verified', by: 'capture' });
  });
});
