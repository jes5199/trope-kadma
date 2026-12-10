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
  // reference b67 3: Zec 4:7, the one verse b24-3 never recorded, captured alone (a one-verse range closes as the haftarah does)
  it("Zech 2:14-4:7 (B'ha'alotcha's haftarah, b24-3; 4:7 from b67-3): Verified, 21 of 21 verses, verse by verse", () => {
    expect(badgeOf('Haftarah', 'ZEC2:14-4:7')).toMatchObject({ level: 'verified', n: 21, m: 21, checked: true, by: 'verses' });
  });
  // reference b68 5: Chanukah "Day 1 Weekday" captured whole (was Not verified: gv2-mikeitz-rc-maftir's Num 7:42-47, whose text
  // repeats 7:12-17, credits only its own verses, the repeated-text guard)
  it('Num 7:1-17 (Chanukah Day 1, weekday, captured whole: b68-chan-d1-wk): Verified by capture, 17 of 17', () => {
    expect(badgeOf('Torah', 'NUM7:1-7:11 NUM7:12-7:14 NUM7:15-7:17')).toMatchObject({ level: 'verified', n: 17, m: 17, checked: true, by: 'capture' });
  });
  it('Vayeishev "Shabbat: Chanukah Day 2" (Gen 37:1-40:23, captured whole: b68-vay-0-d2): Verified by capture, 112 of 112', () => {
    expect(badgeOf('Torah', 'GEN37:1-37:11 GEN37:12-37:22 GEN37:23-37:36 GEN38:1-38:30 GEN39:1-39:6 GEN39:7-39:23 GEN40:1-40:23'))
      .toMatchObject({ id: 'Vayeishev', level: 'verified', n: 112, m: 112, checked: true, by: 'capture' });
  });
  // reference b61: the Hanukkah captures (Num 7:18-41, 7:48-8:4) credit Nasso's Num 7 where its call is the same (was 5: gv2's 7:42-47)
  // reference b65 1: + Num 4:21 (WA/Y:DAB."R … L."/)MOR, the same verse as Ki Tissa's captured Exo 30:11/17/22, 31:1)
  // reference b68: + Num 7:1-17 (Chanukah Day 1, b68-chan-d1-wk / vay-tri2-d1's Maftir)
  it("Nasso (Shabbat): Partly verified, 82 verses: Num 7 as captured in Chanukah's readings (gv2, b61, b68), where Nasso's call is the same; Num 4:21", () => {
    expect(badgeOf('Torah', 'NUM4:21-4:37 NUM4:38-4:49 NUM5:1-5:10 NUM5:11-6:27 NUM7:1-7:41 NUM7:42-7:71 NUM7:72-7:89'))
      .toMatchObject({ level: 'partial', n: 82, m: 176 });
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

// reference b69: the second verify-plan batch, other melodies
describe('the committed index on the b69 readings', () => {
  const IDELSOHN = 'sephardic-moroccan-idelsohn', SYRIAN = 'sephardic-syrian';
  it("Ha'azinu's Shabbat afternoon reading (Deu 32:1-18, captured whole: b69-2, R-NAME-AL-CLOSED): Verified by capture in Moroccan (Idelsohn)", () => {
    expect(badgeOf('Torah', 'DEU32:1-32:6 DEU32:7-32:12 DEU32:13-32:18', IDELSOHN)).toMatchObject({ level: 'verified', n: 18, m: 18, checked: true, by: 'capture' });
  });
  it('Tehillim Chapter 77 (b69-6; 77:1 exact since R-KETIV-GAP-A6, tt-wm2x): Verified by capture in Syrian, 21 of 21', () => {
    expect(badgeOf('Tehillim', 'PSA77:1-77:21', SYRIAN)).toMatchObject({ level: 'verified', n: 21, m: 21, checked: true, by: 'capture' });
  });
});

// reference b70: batch 2 of the verify plan, six whole readings (speak-b70)
describe('the committed index on the b70 readings', () => {
  const IDELSOHN = 'sephardic-moroccan-idelsohn';
  it('Yom Kippur "Shacharit-Standard Melody" (b70-5): Verified by capture in Moroccan (Idelsohn), 39 of 39', () => {
    expect(badgeOf('Torah', 'LEV16:1-16:6 LEV16:7-16:11 LEV16:12-16:17 LEV16:18-16:24 LEV16:25-16:30 LEV16:31-16:34 NUM29:7-29:11', IDELSOHN))
      .toMatchObject({ level: 'verified', n: 39, m: 39, checked: true, by: 'capture' });
  });
  it('K\'doshim "Shabbat Triennial year 2" (b70-4, Lev 19:1-37, the Maftir 19:35-37 its STDMAFTIR): Verified by capture in Moroccan (Idelsohn)', () => {
    expect(badgeOf('Torah', 'LEV19:1-19:4 LEV19:5-19:10 LEV19:11-19:14 LEV19:15-19:18 LEV19:19-19:22 LEV19:23-19:32 LEV19:33-19:37', IDELSOHN))
      .toMatchObject({ id: "K'doshim~2", level: 'verified', n: 37, m: 37, checked: true, by: 'capture' });
  });
  it('Acharei\'s "Shabbat afternoon (K\'doshim)" (Lev 19:1-14, the start of b70-4): Verified by capture in Moroccan (Idelsohn), 14 of 14', () => {
    expect(badgeOf('Torah', 'LEV19:1-19:4 LEV19:5-19:10 LEV19:11-19:14', IDELSOHN)).toMatchObject({ id: 'Acharei~12', level: 'verified', n: 14, m: 14, checked: true, by: 'capture' });
  });
  it('the Public Fast Day Minchah haftarah (Isa 55:6-56:8, b70-6): Verified by capture in Common Melody, 16 of 16', () => {
    expect(badgeOf('Haftarah', 'ISA55:6-56:8')).toMatchObject({ level: 'verified', n: 16, m: 16, checked: true, by: 'capture' });
  });
});

// reference b71: batch 3 of the verify plan, three whole readings (speak-b71)
describe('the committed index on the b71 readings', () => {
  const IDELSOHN = 'sephardic-moroccan-idelsohn', SYRIAN = 'sephardic-syrian';
  it('Fast of Gedalia "Public Fast Day" (b71-2, Exo 32:11-14, 34:1-10): Verified by capture in Common Melody, 14 of 14', () => {
    expect(badgeOf('Torah', 'EXO32:11-32:14 EXO34:1-34:3 EXO34:4-34:10')).toMatchObject({ level: 'verified', n: 14, m: 14, checked: true, by: 'capture' });
  });
  it('Nitzavim+Vayeilech "Shabbat" (b71-3, Deu 29:9-31:30, R-BB-ZARKA-TWICE at 31:14): Verified by capture in Moroccan (Idelsohn), 70 of 70', () => {
    expect(badgeOf('Torah', 'DEU29:9-29:28 DEU30:1-30:6 DEU30:7-30:14 DEU30:15-31:6 DEU31:7-31:13 DEU31:14-31:19 DEU31:20-31:30', IDELSOHN))
      .toMatchObject({ level: 'verified', n: 70, m: 70, checked: true, by: 'capture' });
  });
  it('Tehillim Chapter 141 (b71-1; 141:6 by R-QAMATS-SHEWA-U, was tt-wj2j): Verified by capture in Syrian, 10 of 10', () => {
    expect(badgeOf('Tehillim', 'PSA141:1-141:10', SYRIAN)).toMatchObject({ level: 'verified', n: 10, m: 10, checked: true, by: 'capture' });
  });
});

// the qamats rules from the Syrian Tehillim captures (syllables-qamats-psalms): Ps 51 and 55 now match ps-book2 whole;
// Ps 16 keeps its pinned 16:5 (tt-6xne)
describe('the committed index on the Psalms the qamats rules fixed', () => {
  const SYRIAN = 'sephardic-syrian';
  it('Tehillim Chapters 51 (R-QAMATS-ALEF-MAQAF) and 55 (R-QAMATS-CHATEF-MAQAF): every verse counts in Syrian, 21 of 21 and 24 of 24', () => {
    expect(badgeOf('Tehillim', 'PSA51:1-51:21', SYRIAN)).toMatchObject({ n: 21, m: 21 });
    expect(badgeOf('Tehillim', 'PSA55:1-55:24', SYRIAN)).toMatchObject({ n: 24, m: 24 });
  });
  it('Tehillim Chapter 16 (16:5 pinned, tt-6xne): 10 of 11', () => {
    expect(badgeOf('Tehillim', 'PSA16:1-16:11', SYRIAN)).toMatchObject({ level: 'partial', n: 10, m: 11 });
  });
});

// reference b72: the first batch of the verify plan, two whole readings in Moroccan (Idelsohn) (speak-b72)
describe('the committed index on the b72 readings', () => {
  const IDELSOHN = 'sephardic-moroccan-idelsohn';
  it('Tazria "Shabbat" (b72-1, Lev 12:1-13:59): Verified by capture in Moroccan (Idelsohn), 67 of 67', () => {
    expect(badgeOf('Torah', 'LEV12:1-13:5 LEV13:6-13:17 LEV13:18-13:23 LEV13:24-13:28 LEV13:29-13:39 LEV13:40-13:54 LEV13:55-13:59', IDELSOHN))
      .toMatchObject({ level: 'verified', n: 67, m: 67, checked: true, by: 'capture' });
  });
  it('Chukkat+Balak "Shabbat" (b72-2, Num 19:1-25:9): Verified by capture in Moroccan (Idelsohn), 191 of 191', () => {
    expect(badgeOf('Torah', 'NUM19:1-20:6 NUM20:7-20:21 NUM20:22-21:20 NUM21:21-22:12 NUM22:13-22:38 NUM22:39-23:26 NUM23:27-25:9', IDELSOHN))
      .toMatchObject({ level: 'verified', n: 191, m: 191, checked: true, by: 'capture' });
  });
});

// reference b73: the second batch of the verify plan, four whole readings, each in its melody (speak-b73)
describe('the committed index on the b73 readings', () => {
  const IDELSOHN = 'sephardic-moroccan-idelsohn', BINDER2 = 'ashkenazic-binder-mod-2';
  it('Rosh Chodesh (b73-1, Num 28:1-15): Verified by capture in Moroccan (Idelsohn), 15 of 15', () => {
    expect(badgeOf('Torah', 'NUM28:1-28:3 NUM28:3-28:5 NUM28:6-28:10 NUM28:11-28:15', IDELSOHN))
      .toMatchObject({ level: 'verified', n: 15, m: 15, checked: true, by: 'capture' });
  });
  it('P\'kudei "Shabbat Triennial year 1" (b73-2, Exo 38:21-39:21): Verified by capture in Common Melody, 32 of 32', () => {
    expect(badgeOf('Torah', 'EXO38:21-38:23 EXO38:24-38:27 EXO38:28-39:1 EXO39:2-39:7 EXO39:8-39:14 EXO39:15-39:18 EXO39:19-39:21'))
      .toMatchObject({ level: 'verified', n: 32, m: 32, checked: true, by: 'capture' });
  });
  it('Mattot+Masei "Shabbat afternoon (D\'varim)" (b73-3, Deu 1:1-11): Verified by capture in Binder Mod 2, 11 of 11', () => {
    expect(badgeOf('Torah', 'DEU1:1-1:3 DEU1:4-1:7 DEU1:8-1:11', BINDER2))
      .toMatchObject({ level: 'verified', n: 11, m: 11, checked: true, by: 'capture' });
  });
  it('Chukkat+Balak "Shabbat afternoon (Pinchas)" (b73-4, Num 25:10-26:4): Verified by capture in Common Melody, 13 of 13', () => {
    expect(badgeOf('Torah', 'NUM25:10-25:12 NUM25:13-25:15 NUM25:16-26:4'))
      .toMatchObject({ level: 'verified', n: 13, m: 13, checked: true, by: 'capture' });
  });
  // a floor, not an equality: other fixes raise the counts; main's index before b73 had 529, 258, 2813; before qa1 2857 verses
  it('the front page count: at least 548 of 1075 readings verified, 271 by a capture of the reading itself, 2859 verses', () => {
    const st = (committed as { stats: { verified: number; total: number; byCapture: number; verses: number } }).stats;
    expect(st.total).toBe(1075);
    expect(st.verified).toBeGreaterThanOrEqual(548);
    expect(st.byCapture).toBeGreaterThanOrEqual(271);
    expect(st.verses).toBeGreaterThanOrEqual(2859);
  });
});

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
  it('the five b64 ranges, the three b67 ranges, the fifteen b68 ranges, the b69 one and the two qa1 ones are Verified by a capture of the range itself', () => {
    expect(index.ranges?.[`Torah|${CM}`]).toEqual({ 'DEU34:10-34:12': 'all', 'GEN1:1-1:1': 'all', 'GEN1:1-1:5': 'all', 'GEN1:29-2:3': 'all', 'GEN1:5-1:5': 'all',
      'GEN43:29-43:29': 'all', 'NUM8:4-8:4': 'all',
      'GEN41:24-41:24': 'all', 'GEN41:43-41:43': 'all', 'GEN41:57-41:57': 'all', 'GEN42:5-42:5': 'all', 'GEN42:28-42:28': 'all', 'GEN42:38-42:38': 'all',
      'GEN43:7-43:7': 'all', 'GEN43:18-43:18': 'all', 'GEN43:25-43:25': 'all', 'GEN43:34-43:34': 'all', 'GEN44:6-44:6': 'all', 'GEN44:10-44:10': 'all',
      'NUM7:26-7:26': 'all', 'NUM7:38-7:38': 'all' });
    expect(index.ranges?.[`Haftarah|${CM}`]).toEqual({ '1SA11:1-11:1': 'all', 'ISA29:18-29:18': 'all', 'ISA55:1-55:13': 'all', 'ZEC4:7-4:7': 'all', 'ZEC4:7-4:8': 'all' });
    // reference qa1: the two one-verse settling captures (speak-qa1)
    for (const r of ['ISA29:18-29:18', '1SA11:1-11:1'])
      expect(rangeBadge(index, customCatalog([{ name: 'r', type: 'haftarah', slots: { R1: r } }])[0].options[0], CM)).toMatchObject({ level: 'verified', n: 1, m: 1, checked: true, by: 'capture' });
    expect(rangeBadge(index, customCatalog([{ name: 'r', type: 'haftarah', slots: { R1: 'ISA55:1-55:13' } }])[0].options[0], CM)).toMatchObject({ level: 'verified', n: 13, m: 13, checked: true, by: 'capture' });
    expect(rangeBadge(index, customCatalog([{ name: 'r', type: 'haftarah', slots: { R1: 'ZEC4:7-4:8' } }])[0].options[0], CM)).toMatchObject({ level: 'verified', n: 2, m: 2, checked: true, by: 'capture' });
    expect(rangeBadge(index, customCatalog([{ name: 'r', type: 'torah', slots: { KOHEN: 'GEN44:10-44:10' } }])[0].options[0], CM)).toMatchObject({ level: 'verified', n: 1, m: 1, checked: true, by: 'capture' });
    expect(rangeBadge(index, customCatalog([{ name: 'r', type: 'haftarah', slots: { R1: 'ZEC4:7-4:7' } }])[0].options[0], CM)).toMatchObject({ level: 'verified', n: 1, m: 1, checked: true, by: 'capture' });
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

// the divine name's double prefixes (R-NAME-ELOHIM-PREFIX Ps 68:21, R-NAME-SHUREQ-PREFIX Ps 26:1; tt-6rq1): Ps 68 whole
// (b36-3) and Book 1 from 26:1 on (ps-book1, whose marks after 26:1 now carry the golden's numbers) are credited
describe('the committed index after the divine-name double prefixes', () => {
  const SYRIAN = 'sephardic-syrian';
  it('Tehillim Chapter 68 (b36-3): Verified by capture in Syrian, 36 of 36 (was 20: 68:21 sung differently, the rest numbered one low)', () => {
    expect(badgeOf('Tehillim', 'PSA68:1-68:36', SYRIAN)).toMatchObject({ level: 'verified', n: 36, m: 36, checked: true, by: 'capture' });
  });
  it('Tehillim Chapters 25-38 (ps-book1, after 26:1) now credited: Ps 30 Verified 13 of 13, Ps 26 Partly verified 11 of 12 (were Not verified)', () => {
    expect(badgeOf('Tehillim', 'PSA30:1-30:13', SYRIAN)).toMatchObject({ level: 'verified', n: 13, m: 13, checked: true });
    expect(badgeOf('Tehillim', 'PSA26:1-26:12', SYRIAN)).toMatchObject({ level: 'partial', n: 11, m: 12 });
  });
});


// the shewa rules from the Syrian Tehillim captures (syllables-shewa-psalms): 34:10 R-SHEWA-OPEN, 39:5 R-SHEWA-MUGRASH and
// 59:1 R-SHEWA-ARTICLE. 59:1 was one mark short, so every later verse of ps-book2 was numbered off; 39:5 one mark long.
describe('the committed index after the Psalms shewa rules', () => {
  const SYRIAN = 'sephardic-syrian';
  it('front page: 563 of 1075 readings verified in some melody (was 548)', () => {
    expect((committed as { stats: { verified: number; total: number } }).stats).toMatchObject({ verified: 563, total: 1075 });
  });
  it('Tehillim Chapters 39 and 59: Verified in Syrian, every verse (were Partly verified / Not verified)', () => {
    expect(badgeOf('Tehillim', 'PSA39:1-39:14', SYRIAN)).toMatchObject({ level: 'verified', n: 14, m: 14, checked: true });
    expect(badgeOf('Tehillim', 'PSA59:1-59:18', SYRIAN)).toMatchObject({ level: 'verified', n: 18, m: 18, checked: true });
  });
  it('Tehillim Chapter 60 (after 59:1 in ps-book2, numbered off before): Verified, 14 of 14', () => {
    expect(badgeOf('Tehillim', 'PSA60:1-60:14', SYRIAN)).toMatchObject({ level: 'verified', n: 14, m: 14, checked: true });
  });
});
