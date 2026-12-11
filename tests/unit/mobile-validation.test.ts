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
const SCHUBERT_QA4 = 'ashkenazic-schubert';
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
  // a floor, not an equality: other fixes raise the counts; main's index before b73 had 529, 258, 2813; before qa1 2857 verses, before qa2 548 (592 after the Psalms shewa rules and b74) and 2971; before qa4 3143 verses (645 and 323 after b75); 3146 before the Psalms counted (tt-kjd9)
  it('the front page count: at least 645 of 1075 readings verified, 323 by a capture of the reading itself, 5676 verses (after qa4 and the Psalms)', () => {
    const st = (committed as { stats: { verified: number; total: number; byCapture: number; verses: number } }).stats;
    expect(st.total).toBe(1075);
    expect(st.verified).toBeGreaterThanOrEqual(645);
    expect(st.byCapture).toBeGreaterThanOrEqual(323);
    expect(st.verses).toBeGreaterThanOrEqual(5676);
  });
});

// reference b74: the first batch of the verify plan, five whole readings, each in its melody (speak-b74); item 2 exact after
// R-TIPCHA-SILLUQ and R-LEGARMEH-HINT
describe('the committed index on the b74 readings', () => {
  const IDELSOHN = 'sephardic-moroccan-idelsohn', SCHUBERT = 'ashkenazic-schubert', KREINCES = 'ashkenazic-kreinces';
  it('Sukkot "Diaspora - Shabbat Day 1" (b74-1, Lev 22:26-23:44, Num 29:12-16): Verified by capture in Moroccan (Idelsohn), 57 of 57', () => {
    expect(badgeOf('Torah', 'LEV22:26-22:33 LEV23:1-23:3 LEV23:4-23:8 LEV23:9-23:14 LEV23:15-23:22 LEV23:23-23:32 LEV23:33-23:44 NUM29:12-29:16', IDELSOHN))
      .toMatchObject({ level: 'verified', n: 57, m: 57, checked: true, by: 'capture' });
  });
  it('Acharei+K\'doshim "Shabbat afternoon (Emor)" (b74-2, Lev 21:1-15): Verified by capture in Schubert, 15 of 15', () => {
    expect(badgeOf('Torah', 'LEV21:1-21:6 LEV21:7-21:12 LEV21:13-21:15', SCHUBERT))
      .toMatchObject({ level: 'verified', n: 15, m: 15, checked: true, by: 'capture' });
  });
  it('B\'har "Shabbat" (b74-3, Lev 25:1-26:2): Verified by capture in Moroccan (Idelsohn), 57 of 57', () => {
    expect(badgeOf('Torah', 'LEV25:1-25:13 LEV25:14-25:18 LEV25:19-25:24 LEV25:25-25:28 LEV25:29-25:38 LEV25:39-25:46 LEV25:47-26:2', IDELSOHN))
      .toMatchObject({ level: 'verified', n: 57, m: 57, checked: true, by: 'capture' });
  });
  it('Acharei "Haftarah: Sephardim" (b74-4, Eze 22:1-16): Verified by capture in Kreinces, 16 of 16', () => {
    expect(badgeOf('Haftarah', 'EZE22:1-22:16', KREINCES)).toMatchObject({ level: 'verified', n: 16, m: 16, checked: true, by: 'capture' });
  });
  it('B\'har+B\'chukotai "Shabbat afternoon (B\'midbar)" (b74-5, Num 1:1-19): Verified by capture in Common Melody, 19 of 19', () => {
    expect(badgeOf('Torah', 'NUM1:1-1:4 NUM1:5-1:16 NUM1:17-1:19'))
      .toMatchObject({ level: 'verified', n: 19, m: 19, checked: true, by: 'capture' });
  });
  // a floor, not an equality: main's index before b74 had 563, 271, 2859
  it('the front page count: at least 592 of 1075 readings verified, 297 by a capture of the reading itself, 2971 verses', () => {
    const st = (committed as { stats: { verified: number; total: number; byCapture: number; verses: number } }).stats;
    expect(st.total).toBe(1075);
    expect(st.verified).toBeGreaterThanOrEqual(592);
    expect(st.byCapture).toBeGreaterThanOrEqual(297);
    expect(st.verses).toBeGreaterThanOrEqual(2971);
  });
});

// reference b75: batch 2 of the verify plan, five whole readings, each in its melody (speak-b75); item 5 exact after
// R-GROUP-BOOK-END
describe('the committed index on the b75 readings', () => {
  const IDELSOHN = 'sephardic-moroccan-idelsohn';
  it('Acharei "Shabbat Triennial year 2" (b75-1, Lev 17:1-18:30): Verified by capture in Moroccan (Idelsohn), 46 of 46', () => {
    expect(badgeOf('Torah', 'LEV17:1-17:7 LEV17:8-17:12 LEV17:13-17:16 LEV18:1-18:5 LEV18:6-18:21 LEV18:22-18:25 LEV18:26-18:30', IDELSOHN))
      .toMatchObject({ level: 'verified', n: 46, m: 46, checked: true, by: 'capture' });
  });
  it('Vayakhel+P\'kudei "Shabbat afternoon (Vayikra)" (b75-2, Lev 1:1-13): Verified by capture in Common Melody, 13 of 13', () => {
    expect(badgeOf('Torah', 'LEV1:1-1:4 LEV1:5-1:9 LEV1:10-1:13'))
      .toMatchObject({ level: 'verified', n: 13, m: 13, checked: true, by: 'capture' });
  });
  it('Tzav "Shabbat afternoon (Sh\'mini)" (b75-3, Lev 9:1-16): Verified by capture in Common Melody, 16 of 16', () => {
    expect(badgeOf('Torah', 'LEV9:1-9:6 LEV9:7-9:10 LEV9:11-9:16'))
      .toMatchObject({ level: 'verified', n: 16, m: 16, checked: true, by: 'capture' });
  });
  it('Ki Tissa "Shabbat afternoon (Vayakhel)" (b75-4, Exo 35:1-20): Verified by capture in Common Melody, 20 of 20', () => {
    expect(badgeOf('Torah', 'EXO35:1-35:3 EXO35:4-35:10 EXO35:11-35:20'))
      .toMatchObject({ level: 'verified', n: 20, m: 20, checked: true, by: 'capture' });
  });
  it('B\'chukotai "Shabbat" (b75-5, Lev 26:3-27:34): Verified by capture in Moroccan (Idelsohn), 78 of 78', () => {
    expect(badgeOf('Torah', 'LEV26:3-26:5 LEV26:6-26:9 LEV26:10-26:46 LEV27:1-27:15 LEV27:16-27:21 LEV27:22-27:28 LEV27:29-27:34', IDELSOHN))
      .toMatchObject({ level: 'verified', n: 78, m: 78, checked: true, by: 'capture' });
  });
  // a floor, not an equality: main's index before b75 had 617, 306, 2973; 3143 verses before the Psalms counted (tt-kjd9)
  it('the front page count: at least 645 of 1075 readings verified, 323 by a capture of the reading itself, 5673 verses', () => {
    const st = (committed as { stats: { verified: number; total: number; byCapture: number; verses: number } }).stats;
    expect(st.total).toBe(1075);
    expect(st.verified).toBeGreaterThanOrEqual(645);
    expect(st.byCapture).toBeGreaterThanOrEqual(323);
    expect(st.verses).toBeGreaterThanOrEqual(5673);
  });
});

// reference b76: batch 3 of the verify plan, six whole readings, each in its melody (speak-b76), all byte for byte; reference qa5:
// Tehillim by Chapter 25 played whole (speak-qa5, tt-wbom)
describe('the committed index on the b76 and qa5 readings', () => {
  const IDELSOHN = 'sephardic-moroccan-idelsohn', GASTER = 'sephardic-moses-gaster-spanish-portuguese', LANDAU = 'ashkenazic-landau';
  it('Pesach "Haftarah: Pesach Shabbat Chol HaMoed (Some - EZE37:1-37:17)" (b76-1): Verified by capture in Moses Gaster, 17 of 17', () => {
    expect(badgeOf('Haftarah', 'EZE37:1-37:17', GASTER)).toMatchObject({ level: 'verified', n: 17, m: 17, checked: true, by: 'capture' });
  });
  it('Pinchas "Shabbat afternoon (Mattot)" (b76-2, Num 30:2-17): Verified by capture in Common Melody, 16 of 16', () => {
    expect(badgeOf('Torah', 'NUM30:2-30:9 NUM30:10-30:13 NUM30:14-30:17')).toMatchObject({ level: 'verified', n: 16, m: 16, checked: true, by: 'capture' });
  });
  it('M\'tzora "Shabbat Triennial year 1" (b76-3, Lev 14:1-32): Verified by capture in Moroccan (Idelsohn), 32 of 32', () => {
    expect(badgeOf('Torah', 'LEV14:1-14:5 LEV14:6-14:9 LEV14:10-14:12 LEV14:13-14:15 LEV14:16-14:20 LEV14:21-14:25 LEV14:26-14:32', IDELSOHN))
      .toMatchObject({ level: 'verified', n: 32, m: 32, checked: true, by: 'capture' });
  });
  it('Mattot "Shabbat afternoon (Masei)" (b76-4, Num 33:1-10): Verified by capture in Landau, 10 of 10', () => {
    expect(badgeOf('Torah', 'NUM33:1-33:3 NUM33:4-33:6 NUM33:7-33:10', LANDAU)).toMatchObject({ level: 'verified', n: 10, m: 10, checked: true, by: 'capture' });
  });
  it('Tazria+M\'tzora "Haftarah" (b76-5, 2Ki 7:3-20): Verified by capture in Common Melody, 18 of 18', () => {
    expect(badgeOf('Haftarah', '2KI7:3-7:20')).toMatchObject({ level: 'verified', n: 18, m: 18, checked: true, by: 'capture' });
  });
  it('Vayeilech "Haftarah: Most Ashkenazim:Between Rosh Hashanah and Yom Kippur" (b76-6): Verified by capture in Moses Gaster, 29 of 29', () => {
    expect(badgeOf('Haftarah', 'HOS14:2-14:10 JOE2:11-2:27 MIC7:18-7:20', GASTER)).toMatchObject({ level: 'verified', n: 29, m: 29, checked: true, by: 'capture' });
  });
  it('Tehillim by Chapter 25 (qa5): Verified by capture in Syrian, 22 of 22 (was 21 of 22 by verses: 25:1 opens the call)', () => {
    expect(badgeOf('Tehillim', 'PSA25:1-25:22', 'sephardic-syrian')).toMatchObject({ level: 'verified', n: 22, m: 22, checked: true, by: 'capture' });
  });
  // a floor, not an equality: main's index before b76 had 645, 323, 5676
  it('the front page count: at least 670 of 1075 readings verified, 342 by a capture of the reading itself, 5774 verses (after b76 and qa5)', () => {
    const st = (committed as { stats: { verified: number; total: number; byCapture: number; verses: number } }).stats;
    expect(st.total).toBe(1075);
    expect(st.verified).toBeGreaterThanOrEqual(670);
    expect(st.byCapture).toBeGreaterThanOrEqual(342);
    expect(st.verses).toBeGreaterThanOrEqual(5774);
  });
});

// reference b77: batch 2 of the verify plan, five whole readings, each in its melody (speak-b77); 2 and 4 byte for byte after
// R-BARE-ALEF-SHUREQ (Jos 1:12) and R-SHUREQ-SHEWA-CONJ (Jer 1:19)
describe('the committed index on the b77 readings', () => {
  const IDELSOHN = 'sephardic-moroccan-idelsohn', GASTER = 'sephardic-moses-gaster-spanish-portuguese', ROSOWSKY = 'ashkenazic-rosowsky';
  it('T\'rumah "Shabbat: Shlishi at Exodus 25:31" (b77-1, Exo 25:1-27:19): Verified by capture in Moroccan (Idelsohn), 96 of 96', () => {
    expect(badgeOf('Torah', 'EXO25:1-25:16 EXO25:17-25:30 EXO25:31-26:14 EXO26:15-26:30 EXO26:31-26:37 EXO27:1-27:8 EXO27:9-27:19', IDELSOHN))
      .toMatchObject({ level: 'verified', n: 96, m: 96, checked: true, by: 'capture' });
  });
  it('Sh\'mini Atzeret "Haftarat Simchat Torah-Israel: Ashkenazim and Chabad" (b77-2, Jos 1:1-18): Verified by capture in Moses Gaster, 18 of 18', () => {
    expect(badgeOf('Haftarah', 'JOS1:1-1:18', GASTER)).toMatchObject({ level: 'verified', n: 18, m: 18, checked: true, by: 'capture' });
  });
  it('Sh\'mot "Shabbat afternoon (Va\'eira)" (b77-3, Exo 6:2-13): Verified by capture in Moses Gaster, 12 of 12', () => {
    expect(badgeOf('Torah', 'EXO6:2-6:5 EXO6:6-6:9 EXO6:10-6:13', GASTER)).toMatchObject({ level: 'verified', n: 12, m: 12, checked: true, by: 'capture' });
  });
  it('Sh\'mot "Haftarah: Sephardim" (b77-4, Jer 1:1-2:3): Verified by capture in Rosowsky, 22 of 22', () => {
    expect(badgeOf('Haftarah', 'JER1:1-2:3', ROSOWSKY)).toMatchObject({ level: 'verified', n: 22, m: 22, checked: true, by: 'capture' });
  });
  it('Noach "Haftarah: Sephardim and Chabad" (b77-5, Isa 54:1-10): Verified by capture in Common Melody, 10 of 10', () => {
    expect(badgeOf('Haftarah', 'ISA54:1-54:10')).toMatchObject({ level: 'verified', n: 10, m: 10, checked: true, by: 'capture' });
  });
  // a floor, not an equality: main's index before b77 had 670, 342, 5774
  it('the front page count: at least 693 of 1075 readings verified, 358 by a capture of the reading itself, 5921 verses (after b77)', () => {
    const st = (committed as { stats: { verified: number; total: number; byCapture: number; verses: number } }).stats;
    expect(st.total).toBe(1075);
    expect(st.verified).toBeGreaterThanOrEqual(693);
    expect(st.byCapture).toBeGreaterThanOrEqual(358);
    expect(st.verses).toBeGreaterThanOrEqual(5921);
  });
});

// reference b78: batch 2 of the verify plan, eight whole readings, each in its melody (speak-b78), all byte for byte
describe('the committed index on the b78 readings', () => {
  const GASTER = 'sephardic-moses-gaster-spanish-portuguese', IDELSOHN = 'sephardic-moroccan-idelsohn';
  it('Acharei+K\'doshim "Haftarah: Sephardim and Italian" (b78-1, Eze 20:2-20): Verified by capture in Schubert, 19 of 19', () => {
    expect(badgeOf('Haftarah', 'EZE20:2-20:20', 'ashkenazic-schubert')).toMatchObject({ level: 'verified', n: 19, m: 19, checked: true, by: 'capture' });
  });
  it('Vayeitzei "Haftarah: Sephardim (HOS11:7-12:12)" (b78-2, Hos 11:7-12:14): Verified by capture in Moses Gaster, 19 of 19', () => {
    expect(badgeOf('Haftarah', 'HOS11:7-12:14', GASTER)).toMatchObject({ level: 'verified', n: 19, m: 19, checked: true, by: 'capture' });
  });
  it('Vayeitzei "Shabbat afternoon (Vayishlach)" (b78-3, Gen 32:4-13): Verified by capture in Common Melody, 10 of 10', () => {
    expect(badgeOf('Torah', 'GEN32:4-32:6 GEN32:7-32:9 GEN32:10-32:13')).toMatchObject({ level: 'verified', n: 10, m: 10, checked: true, by: 'capture' });
  });
  it('Pesach "Diaspora - Day 1 (Weekday)" (b78-4, Exo 12:21-51, Num 28:16-25): Verified by capture in Moroccan (Idelsohn), 41 of 41', () => {
    expect(badgeOf('Torah', 'EXO12:21-12:24 EXO12:25-12:28 EXO12:29-12:36 EXO12:37-12:42 EXO12:43-12:51 NUM28:16-28:25', IDELSOHN))
      .toMatchObject({ level: 'verified', n: 41, m: 41, checked: true, by: 'capture' });
  });
  it('P\'kudei "Haftarah: Ashkenazim" (b78-5, 1Ki 7:51-8:21): Verified by capture in Propis, 22 of 22', () => {
    expect(badgeOf('Haftarah', '1KI7:51-8:21', 'ashkenazic-propis')).toMatchObject({ level: 'verified', n: 22, m: 22, checked: true, by: 'capture' });
  });
  it('Sh\'lach "Shabbat afternoon (Korach)" (b78-6, Num 16:1-13): Verified by capture in Hungarian, 13 of 13', () => {
    expect(badgeOf('Torah', 'NUM16:1-16:3 NUM16:4-16:7 NUM16:8-16:13', 'ashkenazic-hungarian')).toMatchObject({ level: 'verified', n: 13, m: 13, checked: true, by: 'capture' });
  });
  it('Tzav "Haftarah: Chabad" (b78-7, Jer 7:21-28, 9:22-23): Verified by capture in Common Melody, 10 of 10', () => {
    expect(badgeOf('Haftarah', 'JER7:21-7:28 JER9:22-9:23')).toMatchObject({ level: 'verified', n: 10, m: 10, checked: true, by: 'capture' });
  });
  it('Vayikra "Shabbat afternoon (Tzav)" (b78-8, Lev 6:1-11): Verified by capture in Common Melody, 11 of 11', () => {
    expect(badgeOf('Torah', 'LEV6:1-6:3 LEV6:4-6:6 LEV6:7-6:11')).toMatchObject({ level: 'verified', n: 11, m: 11, checked: true, by: 'capture' });
  });
  // a floor, not an equality: main's index before b78 had 693, 358, 5921
  it('the front page count: at least 715 of 1075 readings verified, 377 by a capture of the reading itself, 6057 verses (after b78)', () => {
    const st = (committed as { stats: { verified: number; total: number; byCapture: number; verses: number } }).stats;
    expect(st.total).toBe(1075);
    expect(st.verified).toBeGreaterThanOrEqual(715);
    expect(st.byCapture).toBeGreaterThanOrEqual(377);
    expect(st.verses).toBeGreaterThanOrEqual(6057);
  });
});

// reference b79: batch 2 of the verify plan, nine whole readings, each in its melody (speak-b79), all byte for byte
describe('the committed index on the b79 readings', () => {
  it('B\'shalach "Shabbat afternoon (Yitro)" (b79-1, Exo 18:1-12): Verified by capture in Propis, 12 of 12', () => {
    expect(badgeOf('Torah', 'EXO18:1-18:4 EXO18:5-18:8 EXO18:9-18:12', 'ashkenazic-propis')).toMatchObject({ level: 'verified', n: 12, m: 12, checked: true, by: 'capture' });
  });
  it('Nasso "Shabbat afternoon (B\'ha\'alotcha)" (b79-2, Num 8:1-14): Verified by capture in Binder Mod 2, 14 of 14', () => {
    expect(badgeOf('Torah', 'NUM8:1-8:4 NUM8:5-8:9 NUM8:10-8:14', 'ashkenazic-binder-mod-2')).toMatchObject({ level: 'verified', n: 14, m: 14, checked: true, by: 'capture' });
  });
  it('Bo "Shabbat afternoon (B\'shalach)" (b79-3, Exo 13:17-14:8): Verified by capture in Kreinces, 14 of 14', () => {
    expect(badgeOf('Torah', 'EXO13:17-13:22 EXO14:1-14:4 EXO14:5-14:8', 'ashkenazic-kreinces')).toMatchObject({ level: 'verified', n: 14, m: 14, checked: true, by: 'capture' });
  });
  it('T\'tzaveh "Shabbat afternoon (Ki Tissa)" (b79-4, Exo 30:11-21): Verified by capture in Rosowsky, 11 of 11', () => {
    expect(badgeOf('Torah', 'EXO30:11-30:13 EXO30:14-30:16 EXO30:17-30:21', 'ashkenazic-rosowsky')).toMatchObject({ level: 'verified', n: 11, m: 11, checked: true, by: 'capture' });
  });
  it('Chukkat+Balak "Haftarah" (b79-5, Mic 5:6-6:8): Verified by capture in Eliot Vogel, 17 of 17', () => {
    expect(badgeOf('Haftarah', 'MIC5:6-6:8', 'ashkenazic-eliot-vogel')).toMatchObject({ level: 'verified', n: 17, m: 17, checked: true, by: 'capture' });
  });
  it('Noach "Shabbat afternoon (Lech L\'Cha)" (b79-6, Gen 12:1-13): Verified by capture in Common Melody, 13 of 13', () => {
    expect(badgeOf('Torah', 'GEN12:1-12:3 GEN12:4-12:9 GEN12:10-12:13')).toMatchObject({ level: 'verified', n: 13, m: 13, checked: true, by: 'capture' });
  });
  it('B\'har+B\'chukotai "Haftarah" (b79-7, Jer 16:19-17:14): Verified by capture in Chabad, 17 of 17', () => {
    expect(badgeOf('Haftarah', 'JER16:19-17:14', 'ashkenazic-chabad')).toMatchObject({ level: 'verified', n: 17, m: 17, checked: true, by: 'capture' });
  });
  it('Shoftim "Shabbat afternoon (Ki Teitzei)" (b79-8, Deu 21:10-21): Verified by capture in Common Melody, 12 of 12', () => {
    expect(badgeOf('Torah', 'DEU21:10-21:14 DEU21:15-21:17 DEU21:18-21:21')).toMatchObject({ level: 'verified', n: 12, m: 12, checked: true, by: 'capture' });
  });
  it('Lech L\'cha "Shabbat afternoon (Vayeira)" (b79-9, Gen 18:1-14): Verified by capture in Common Melody, 14 of 14', () => {
    expect(badgeOf('Torah', 'GEN18:1-18:5 GEN18:6-18:8 GEN18:9-18:14')).toMatchObject({ level: 'verified', n: 14, m: 14, checked: true, by: 'capture' });
  });
  // a floor, not an equality: main's index before b79 had 715, 377, 6057
  it('the front page count: at least 733 of 1075 readings verified, 395 by a capture of the reading itself, 6166 verses (after b79)', () => {
    const st = (committed as { stats: { verified: number; total: number; byCapture: number; verses: number } }).stats;
    expect(st.total).toBe(1075);
    expect(st.verified).toBeGreaterThanOrEqual(733);
    expect(st.byCapture).toBeGreaterThanOrEqual(395);
    expect(st.verses).toBeGreaterThanOrEqual(6166);
  });
});

// tt-kjd9: the front page's verse count ({{V}}) counted only the `verses` map, which has no Tehillim entry (no custom
// range opens a Psalms verse), so no Psalms capture moved it while its total (verseTotal) includes the Psalms
describe('the committed front page verse count includes the Psalms (tt-kjd9)', () => {
  const st = (committed as { stats: { verses: number } }).stats;
  const ranged = new Set<string>();
  for (const chs of Object.values(index.verses ?? {}))
    for (const [bc, list] of Object.entries(chs)) list.split(',').forEach((k, i) => { if (k) ranged.add(`${bc}:${i + 1}`); });
  // each Tehillim by Chapter option reads one chapter: its best style's count is that many distinct Psalms verses
  const psalms = Object.entries(index.readings).filter(([id]) => /^Tehillim by Chapter(~\d+)?$/.test(id))
    .reduce((n, [, e]) => n + Math.max(0, ...Object.values(e.s)), 0);
  it('the positive control: the readings credit Psalms verses, and the `verses` map has no Psalms', () => {
    expect(psalms).toBeGreaterThan(2000);
    expect([...ranged].some((v) => v.startsWith('psa '))).toBe(false);
  });
  it('stats.verses counts the matched Psalms verses on top of the `verses` map', () => {
    expect(st.verses).toBeGreaterThanOrEqual(ranged.size + psalms);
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
  it('the five b64 ranges, the three b67 ranges, the fifteen b68 ranges, the b69 one, the two qa1 ones, the qa2 one, the qa3 one and the three qa4 ones and the b83 and b84 ones are Verified by a capture of the range itself', () => {
    expect(index.ranges?.[`Torah|${CM}`]).toEqual({ 'DEU34:10-34:12': 'all', 'GEN1:1-1:1': 'all', 'GEN1:1-1:5': 'all', 'GEN1:29-2:3': 'all', 'GEN1:5-1:5': 'all',
      'GEN43:29-43:29': 'all', 'NUM8:4-8:4': 'all',
      'GEN41:24-41:24': 'all', 'GEN41:43-41:43': 'all', 'GEN41:57-41:57': 'all', 'GEN42:5-42:5': 'all', 'GEN42:28-42:28': 'all', 'GEN42:38-42:38': 'all',
      'GEN43:7-43:7': 'all', 'GEN43:18-43:18': 'all', 'GEN43:25-43:25': 'all', 'GEN43:34-43:34': 'all', 'GEN44:6-44:6': 'all', 'GEN44:10-44:10': 'all', 'GEN45:14-45:14': 'all',
      'NUM15:21-15:21': 'all', 'NUM7:26-7:26': 'all', 'NUM7:38-7:38': 'all', 'EXO23:25-23:26': 'all', 'EXO23:24-23:26': 'all' });
    // reference b83 6: custom Torah, Rishon EXO23:25-23:26 (speak-b83)
    expect(rangeBadge(index, customCatalog([{ name: 'r', type: 'torah', slots: { KOHEN: 'EXO23:25-23:26' } }])[0].options[0], CM)).toMatchObject({ level: 'verified', n: 2, m: 2, checked: true, by: 'capture' });
    expect(index.ranges?.[`Haftarah|${CM}`]).toEqual({ '1KI8:50-8:50': 'all', '1SA11:1-11:1': 'all', 'ISA29:18-29:18': 'all', 'ISA42:5-42:5': 'all', 'ISA55:1-55:13': 'all', 'ZEC4:7-4:7': 'all', 'ZEC4:7-4:8': 'all' });
    expect(index.ranges?.[`Torah|${SCHUBERT_QA4}`]).toEqual({ 'GEN28:9-28:9': 'all' });
    // reference qa1: the two one-verse settling captures (speak-qa1); reference qa2: the maqaf boundary (speak-qa2)
    // reference qa4: the paseq hints and the tipcha before its silluq (speak-qa4)
    expect(rangeBadge(index, customCatalog([{ name: 'r', type: 'torah', slots: { KOHEN: 'GEN28:9-28:9' } }])[0].options[0], SCHUBERT_QA4)).toMatchObject({ level: 'verified', n: 1, m: 1, checked: true, by: 'capture' });
    expect(rangeBadge(index, customCatalog([{ name: 'r', type: 'torah', slots: { KOHEN: 'NUM15:21-15:21' } }])[0].options[0], CM)).toMatchObject({ level: 'verified', n: 1, m: 1, checked: true, by: 'capture' });
    for (const r of ['ISA29:18-29:18', '1SA11:1-11:1', '1KI8:50-8:50', 'ISA42:5-42:5'])
      expect(rangeBadge(index, customCatalog([{ name: 'r', type: 'haftarah', slots: { R1: r } }])[0].options[0], CM)).toMatchObject({ level: 'verified', n: 1, m: 1, checked: true, by: 'capture' });
    // reference qa3: the one-verse Torah settling capture for R-SHEWA-OPEN's alef (speak-qa3)
    expect(rangeBadge(index, customCatalog([{ name: 'r', type: 'torah', slots: { KOHEN: 'GEN45:14-45:14' } }])[0].options[0], CM)).toMatchObject({ level: 'verified', n: 1, m: 1, checked: true, by: 'capture' });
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
  it('Tehillim Chapters 25-38 (ps-book1, after 26:1) now credited: Ps 30 Verified 13 of 13, Ps 26 at least 11 of 12 (were Not verified; b85-4 captured Ps 26 whole: 12 of 12)', () => {
    expect(badgeOf('Tehillim', 'PSA30:1-30:13', SYRIAN)).toMatchObject({ level: 'verified', n: 13, m: 13, checked: true });
    // a floor: b85-4 captured the chapter whole, Verified 12 of 12 (the b85 block pins it)
    const b26 = badgeOf('Tehillim', 'PSA26:1-26:12', SYRIAN);
    expect([b26.m, b26.n >= 11]).toEqual([12, true]);
  });
});


// the shewa rules from the Syrian Tehillim captures (syllables-shewa-psalms): 34:10 R-SHEWA-OPEN, 39:5 R-SHEWA-MUGRASH and
// 59:1 R-SHEWA-ARTICLE. 59:1 was one mark short, so every later verse of ps-book2 was numbered off; 39:5 one mark long.
describe('the committed index after the Psalms shewa rules', () => {
  const SYRIAN = 'sephardic-syrian';
  // a floor, not an equality: later fixes raise it (b74: 592)
  it('front page: at least 563 of 1075 readings verified in some melody (was 548)', () => {
    const st = (committed as { stats: { verified: number; total: number } }).stats;
    expect(st.total).toBe(1075);
    expect(st.verified).toBeGreaterThanOrEqual(563);
  });
  it('Tehillim Chapters 39 and 59: Verified in Syrian, every verse (were Partly verified / Not verified)', () => {
    expect(badgeOf('Tehillim', 'PSA39:1-39:14', SYRIAN)).toMatchObject({ level: 'verified', n: 14, m: 14, checked: true });
    expect(badgeOf('Tehillim', 'PSA59:1-59:18', SYRIAN)).toMatchObject({ level: 'verified', n: 18, m: 18, checked: true });
  });
  it('Tehillim Chapter 60 (after 59:1 in ps-book2, numbered off before): Verified, 14 of 14', () => {
    expect(badgeOf('Tehillim', 'PSA60:1-60:14', SYRIAN)).toMatchObject({ level: 'verified', n: 14, m: 14, checked: true });
  });
});

// the last sung known diffs of the Syrian Psalms (tt-ev7j: R-A6-OLEH-SHALSHELET, R-A6-SILLUQ-WORD, R-A6-POSTCHATEF,
// R-GROUP-PAST-YORED, R-TARCHA-NEAR, R-MUNACH-DECHI-LEGARMEH, R-DECHI-SHEWA-OWN): Psalms 42, 50, 69, 106, 118, 125 and 137
// sing every verse as ps-book2, m506-book4 and ps-book5 do, so Books 2, 4 and 5 are byte for byte
describe('the committed index after the last Psalms melody fixes', () => {
  const SYRIAN = 'sephardic-syrian';
  // a floor, not an equality: main's index before this had 592 and 297
  it('the front page count: at least 617 of 1075 readings verified, 306 by a capture of the reading itself', () => {
    const st = (committed as { stats: { verified: number; total: number; byCapture: number } }).stats;
    expect(st.total).toBe(1075);
    expect(st.verified).toBeGreaterThanOrEqual(617);
    expect(st.byCapture).toBeGreaterThanOrEqual(306);
  });
  it.each([
    ['PSA42:1-42:12', 12], ['PSA50:1-50:23', 23], ['PSA69:1-69:37', 37], ['PSA106:1-106:48', 48],
    ['PSA118:1-118:29', 29], ['PSA125:1-125:5', 5], ['PSA137:1-137:9', 9],
  ])('Tehillim %s: Verified in Syrian, every verse (one verse was sung differently)', (raw, n) => {
    expect(badgeOf('Tehillim', raw, SYRIAN)).toMatchObject({ level: 'verified', n, m: n, checked: true });
  });
});

// reference b80: batch 2 of the verify plan, eight whole readings, each in its melody (speak-b80); item 8 after
// R-KETIV-GAP-A6-ALL-BOOKS, item 4 a custom range standing in for the Demo haftarah
describe('the committed index on the b80 readings', () => {
  it('B\'ha\'alotcha "Shabbat afternoon (Sh\'lach)" (b80-1, Num 13:1-20): Verified by capture in Common Melody, 20 of 20', () => {
    expect(badgeOf('Torah', 'NUM13:1-13:3 NUM13:4-13:16 NUM13:17-13:20')).toMatchObject({ level: 'verified', n: 20, m: 20, checked: true, by: 'capture' });
  });
  it('Vaychi "Shabbat afternoon (Sh\'mot)" (b80-2, Exo 1:1-17): Verified by capture in Common Melody, 17 of 17', () => {
    expect(badgeOf('Torah', 'EXO1:1-1:7 EXO1:8-1:12 EXO1:13-1:17')).toMatchObject({ level: 'verified', n: 17, m: 17, checked: true, by: 'capture' });
  });
  it('B\'reisheet "Shabbat afternoon (Noach)" (b80-3, Gen 6:9-22): Verified by capture in Common Melody, 14 of 14', () => {
    expect(badgeOf('Torah', 'GEN6:9-6:16 GEN6:17-6:19 GEN6:20-6:22')).toMatchObject({ level: 'verified', n: 14, m: 14, checked: true, by: 'capture' });
  });
  it('"Demo - B\'reisheet Haftarah" (b80-4, the custom range ISA42:5-42:7): Verified in Spiro, 3 of 3', () => {
    expect(badgeOf('Haftarah', 'ISA42:5-42:7', 'ashkenazic-spiro')).toMatchObject({ level: 'verified', n: 3, m: 3, checked: true });
  });
  it('K\'doshim "Shabbat Triennial year 3" (b80-5, Lev 19:23-20:27): Verified by capture in Moroccan (Idelsohn), 42 of 42', () => {
    expect(badgeOf('Torah', 'LEV19:23-19:25 LEV19:26-19:28 LEV19:29-19:32 LEV19:33-19:37 LEV20:1-20:7 LEV20:8-20:22 LEV20:23-20:27', 'sephardic-moroccan-idelsohn'))
      .toMatchObject({ level: 'verified', n: 42, m: 42, checked: true, by: 'capture' });
  });
  it('Tol\'dot "Shabbat afternoon (Vayeitzei)" (b80-6, Gen 28:10-22): Verified by capture in Landau, 13 of 13', () => {
    expect(badgeOf('Torah', 'GEN28:10-28:12 GEN28:13-28:17 GEN28:18-28:22', 'ashkenazic-landau')).toMatchObject({ level: 'verified', n: 13, m: 13, checked: true, by: 'capture' });
  });
  it('Va\'eira "Shabbat afternoon (Bo)" (b80-7, Exo 10:1-11): Verified by capture in Common Melody, 11 of 11', () => {
    expect(badgeOf('Torah', 'EXO10:1-10:3 EXO10:4-10:6 EXO10:7-10:11')).toMatchObject({ level: 'verified', n: 11, m: 11, checked: true, by: 'capture' });
  });
  it('Ha\'azinu "Haftarah" (b80-8, 2Sa 22:1-51): Verified by capture in Common Melody, 51 of 51', () => {
    expect(badgeOf('Haftarah', '2SA22:1-22:51')).toMatchObject({ level: 'verified', n: 51, m: 51, checked: true, by: 'capture' });
  });
  // a floor, not an equality: main's index before b80 had 733, 395, 6166
  it('the front page count: at least 752 of 1075 readings verified, 410 by a capture of the reading itself, 6291 verses (after b80)', () => {
    const st = (committed as { stats: { verified: number; total: number; byCapture: number; verses: number } }).stats;
    expect(st.total).toBe(1075);
    expect(st.verified).toBeGreaterThanOrEqual(752);
    expect(st.byCapture).toBeGreaterThanOrEqual(410);
    expect(st.verses).toBeGreaterThanOrEqual(6291);
  });
});

// reference b81: batch 2 of the verify plan, three whole readings, each in its melody (speak-b81); item 3 after R-QAMATS-BATIM,
// and Shabbat HaChodesh in place of plain V+P "Shabbat", which no picker row offers
describe('the committed index on the b81 readings', () => {
  const IDELSOHN = 'sephardic-moroccan-idelsohn';
  it('Vayigash "Shabbat afternoon (Vaychi)" (b81-1, Gen 47:28-48:9): Verified by capture in Common Melody, 13 of 13', () => {
    expect(badgeOf('Torah', 'GEN47:28-47:31 GEN48:1-48:3 GEN48:4-48:9')).toMatchObject({ level: 'verified', n: 13, m: 13, checked: true, by: 'capture' });
  });
  it('Vayeira "Shabbat afternoon (Chayei Sarah)" (b81-2, Gen 23:1-16): Verified by capture in Common Melody, 16 of 16', () => {
    expect(badgeOf('Torah', 'GEN23:1-23:7 GEN23:8-23:12 GEN23:13-23:16')).toMatchObject({ level: 'verified', n: 16, m: 16, checked: true, by: 'capture' });
  });
  it('Vayakhel+P\'kudei "Shabbat HaChodesh" (b81-3, Exo 35:1-40:38 + Maftir 12:1-20): Verified by capture in Moroccan (Idelsohn), 234 of 234', () => {
    expect(badgeFor(index, "Vayakhel+P'kudei~0~m17", ['exo'], IDELSOHN)).toMatchObject({ level: 'verified', n: 234, m: 234, checked: true, by: 'capture' });
  });
  it('plain Vayakhel+P\'kudei "Shabbat" (the plan\'s call; its Maftir Exo 40:34-38 is inside Sh\'vi\'i): Verified in Moroccan (Idelsohn), 214 of 214', () => {
    expect(badgeOf('Torah', 'EXO35:1-35:29 EXO35:30-37:16 EXO37:17-37:29 EXO38:1-39:1 EXO39:2-39:21 EXO39:22-39:43 EXO40:1-40:38', IDELSOHN))
      .toMatchObject({ id: "Vayakhel+P'kudei", level: 'verified', n: 214, m: 214, checked: true });
  });
  // a floor, not an equality: main's index before b81 had 752, 410, 6291
  it('the front page count: at least 775 of 1075 readings verified, 422 by a capture of the reading itself, 6483 verses (after b81)', () => {
    const st = (committed as { stats: { verified: number; total: number; byCapture: number; verses: number } }).stats;
    expect(st.total).toBe(1075);
    expect(st.verified).toBeGreaterThanOrEqual(775);
    expect(st.byCapture).toBeGreaterThanOrEqual(422);
    expect(st.verses).toBeGreaterThanOrEqual(6483);
  });
});

// reference b82: batch 2 of the verify plan, five whole readings, each in its melody (speak-b82), all byte for byte
describe('the committed index on the b82 readings', () => {
  const IDELSOHN = 'sephardic-moroccan-idelsohn', SYRIAN = 'sephardic-syrian';
  it('Mishpatim "Shabbat Triennial year 1" (b82-1, Exo 21:1-22:3): Verified by capture in Moroccan (Idelsohn), 40 of 40', () => {
    expect(badgeOf('Torah', 'EXO21:1-21:6 EXO21:7-21:11 EXO21:12-21:19 EXO21:20-21:27 EXO21:28-21:32 EXO21:33-21:36 EXO21:37-22:3', IDELSOHN))
      .toMatchObject({ level: 'verified', n: 40, m: 40, checked: true, by: 'capture' });
  });
  it('T\'rumah "Shabbat afternoon (T\'tazaveh)" (b82-2, Exo 27:20-28:12): Verified by capture in Common Melody, 14 of 14', () => {
    expect(badgeOf('Torah', 'EXO27:20-28:5 EXO28:6-28:9 EXO28:10-28:12')).toMatchObject({ level: 'verified', n: 14, m: 14, checked: true, by: 'capture' });
  });
  it('Ha\'azinu (b82-3, Deu 32:1-52 in seven): Verified by capture in Common Melody, 52 of 52', () => {
    expect(badgeOf('Torah', 'DEU32:1-32:6 DEU32:7-32:12 DEU32:13-32:18 DEU32:19-32:28 DEU32:29-32:39 DEU32:40-32:43 DEU32:44-32:52'))
      .toMatchObject({ level: 'verified', n: 52, m: 52, checked: true, by: 'capture' });
  });
  it('Sh\'mini Atzeret "Weekday - Diaspora - Most communities (RA opt 2)" (b82-4, Deu 14:22-16:17 + Maftir Num 29:35-30:1): Verified by capture in Moroccan (Idelsohn), 54 of 54', () => {
    expect(badgeOf('Torah', 'DEU14:22-15:23 DEU16:1-16:3 DEU16:4-16:8 DEU16:9-16:12 DEU16:13-16:17', IDELSOHN))
      .toMatchObject({ level: 'verified', n: 54, m: 54, checked: true, by: 'capture' });
  });
  it('Tehillim by Chapter 35 (b82-5): Verified by capture in Syrian, 28 of 28 (was 27 of 28: 35:1 opens the call)', () => {
    expect(badgeOf('Tehillim', 'PSA35:1-35:28', SYRIAN)).toMatchObject({ level: 'verified', n: 28, m: 28, checked: true, by: 'capture' });
  });
  // a floor, not an equality: main's index before b82 had 775, 422, 6483
  it('the front page count: at least 793 of 1075 readings verified, 435 by a capture of the reading itself, 6579 verses (after b82)', () => {
    const st = (committed as { stats: { verified: number; total: number; byCapture: number; verses: number } }).stats;
    expect(st.total).toBe(1075);
    expect(st.verified).toBeGreaterThanOrEqual(793);
    expect(st.byCapture).toBeGreaterThanOrEqual(435);
    expect(st.verses).toBeGreaterThanOrEqual(6579);
  });
});

// reference b83: batch 3 of the verify plan, seven whole readings, each in its melody (speak-b83), all byte for byte (item 3
// after R-G2-SHUREQ-ONSET)
describe('the committed index on the b83 readings', () => {
  const verifiedByCapture = (type: string, raws: string, style: string) => {
    const b = badgeOf(type, raws, style);
    expect(b).toMatchObject({ level: 'verified', checked: true, by: 'capture' });
    expect(b.n).toBe(b.m);
    return b.m;
  };
  it('D\'varim "Shabbat afternoon (Va\'etchanan)" (b83-1, Deu 3:23-4:8): Verified by capture in Kreinces, 15 of 15', () => {
    expect(verifiedByCapture('Torah', 'DEU3:23-3:25 DEU3:26-4:4 DEU4:5-4:8', 'ashkenazic-kreinces')).toBe(15);
  });
  it('Ki Teitzei "Shabbat afternoon (Ki Tavo)" (b83-2, Deu 26:1-15): Verified by capture in N.Schwartz, 15 of 15', () => {
    expect(verifiedByCapture('Torah', 'DEU26:1-26:3 DEU26:4-26:11 DEU26:12-26:15', 'ashkenazic-n-schwartz')).toBe(15);
  });
  it('Shavuot "Day 1" (b83-3, Exo 19:1-20:23 + Maftir Num 28:26-31): Verified by capture in Moroccan (Idelsohn)', () => {
    verifiedByCapture('Torah', 'EXO19:1-19:6 EXO19:7-19:13 EXO19:14-19:19 EXO19:20-20:14 EXO20:15-20:23 NUM28:26-28:31', 'sephardic-moroccan-idelsohn');
  });
  it('Nitzavim "Haftarah" (b83-4, Isa 61:10-63:9): Verified by capture in Binder', () => {
    verifiedByCapture('Haftarah', 'ISA61:10-63:9', 'ashkenazic-binder');
  });
  it('R\'eh "Shabbat afternoon (Shoftim)" (b83-5, Deu 16:18-17:13): Verified by capture in Rosowsky, 18 of 18', () => {
    expect(verifiedByCapture('Torah', 'DEU16:18-16:20 DEU16:21-17:10 DEU17:11-17:13', 'ashkenazic-rosowsky')).toBe(18);
  });
  it('Eikev "Shabbat afternoon (R\'eh)" (b83-7, Deu 11:26-12:10): Verified by capture in Moses Gaster, 17 of 17', () => {
    expect(verifiedByCapture('Torah', 'DEU11:26-11:31 DEU11:32-12:5 DEU12:6-12:10', 'sephardic-moses-gaster-spanish-portuguese')).toBe(17);
  });
  // a floor, not an equality: main's index before b83 had 793, 435, 6579
  it('the front page count: at least 809 of 1075 readings verified, 448 by a capture of the reading itself, 6721 verses (after b83)', () => {
    const st = (committed as { stats: { verified: number; total: number; byCapture: number; verses: number } }).stats;
    expect(st.total).toBe(1075);
    expect(st.verified).toBeGreaterThanOrEqual(809);
    expect(st.byCapture).toBeGreaterThanOrEqual(448);
    expect(st.verses).toBeGreaterThanOrEqual(6721);
  });
});

// reference b84: batch 4 of the verify plan, seven whole readings, each in its melody (speak-b84), all byte for byte
describe('the committed index on the b84 readings', () => {
  const verifiedByCapture = (type: string, raws: string, style: string) => {
    const b = badgeOf(type, raws, style);
    expect(b).toMatchObject({ level: 'verified', checked: true, by: 'capture' });
    expect(b.n).toBe(b.m);
    return b;
  };
  const IDELSOHN = 'sephardic-moroccan-idelsohn';
  it('Tazria+M\'tzora "Shabbat Triennial year 3" (b84-1, Lev 14:33-15:33): Verified by capture in Moroccan (Idelsohn)', () => {
    verifiedByCapture('Torah', 'LEV14:33-14:38 LEV14:39-14:47 LEV14:48-14:53 LEV14:54-15:7 LEV15:8-15:15 LEV15:16-15:28 LEV15:29-15:33', IDELSOHN);
  });
  it('Chayei Sarah "Shabbat afternoon (Tol\'dot)" (b84-2, Gen 25:19-26:5): Verified by capture in Common Melody, 21 of 21', () => {
    expect(verifiedByCapture('Torah', 'GEN25:19-25:22 GEN25:23-25:26 GEN25:27-26:5', CM).m).toBe(21);
  });
  it('Pesach "Diaspora - Intermed. Day 4" (b84-3, Num 9:1-14, 28:19-25): Verified by capture in Common Melody, 21 of 21', () => {
    expect(verifiedByCapture('Torah', 'NUM9:1-9:5 NUM9:6-9:8 NUM9:9-9:14 NUM28:19-28:25', CM).m).toBe(21);
  });
  it('Rosh Hashanah "Day 2-Standard Melody" (b84-4, Gen 22 + Maftir Num 29:1-6): Verified by capture in Moroccan (Idelsohn), 30 of 30', () => {
    expect(verifiedByCapture('Torah', 'GEN22:1-22:3 GEN22:4-22:8 GEN22:9-22:14 GEN22:15-22:19 GEN22:20-22:24', IDELSOHN).m).toBe(30);
  });
  it('Yom Kippur "Haftarah: Shacharit" (b84-5, Isa 57:14-58:14): Verified by capture in Syrian - Halab (Aleppo), 22 of 22', () => {
    expect(verifiedByCapture('Haftarah', 'ISA57:14-58:14', 'sephardic-syrian-halab-aleppo').m).toBe(22);
  });
  it('Tehillim by Chapter 138 (b84-6, "Tehillim by Chapter~137"): Verified by capture in Syrian, 8 of 8 (138:1 opens the call)', () => {
    const b = verifiedByCapture('Tehillim', 'PSA138:1-138:8', 'sephardic-syrian');
    expect([b.id, b.m]).toEqual(['Tehillim by Chapter~137', 8]);
  });
  it('the custom range EXO23:24-23:26 (b84-7): Verified by capture in Common Melody, 3 of 3', () => {
    expect(index.ranges?.[`Torah|${CM}`]?.['EXO23:24-23:26']).toBe('all');
    expect(rangeBadge(index, customCatalog([{ name: 'r', type: 'torah', slots: { KOHEN: 'EXO23:24-23:26' } }])[0].options[0], CM)).toMatchObject({ level: 'verified', n: 3, m: 3, checked: true, by: 'capture' });
  });
  // a floor, not an equality: main's index before b84 had 809, 448, 6721
  it('the front page count: at least 824 of 1075 readings verified, 459 by a capture of the reading itself, 6866 verses (after b84)', () => {
    const st = (committed as { stats: { verified: number; total: number; byCapture: number; verses: number } }).stats;
    expect(st.total).toBe(1075);
    expect(st.verified).toBeGreaterThanOrEqual(824);
    expect(st.byCapture).toBeGreaterThanOrEqual(459);
    expect(st.verses).toBeGreaterThanOrEqual(6866);
  });
});

// reference b85: batch 5 of the verify plan, four whole readings, each in its melody (speak-b85), item 2 after R-BEFORE-LEGARMEH-BASE
describe('the committed index on the b85 readings', () => {
  const verifiedByCapture = (type: string, raws: string, style: string) => {
    const b = badgeOf(type, raws, style);
    expect(b).toMatchObject({ level: 'verified', checked: true, by: 'capture' });
    expect(b.n).toBe(b.m);
    return b;
  };
  it('Tehillim by Chapter 98 (b85-1, "Tehillim by Chapter~97"): Verified by capture in Syrian, 9 of 9 (98:1 opens the call)', () => {
    const b = verifiedByCapture('Tehillim', 'PSA98:1-98:9', 'sephardic-syrian');
    expect([b.id, b.m]).toEqual(['Tehillim by Chapter~97', 9]);
  });
  it('Sh\'mini Atzeret "Haftarah: … Sephardim and Chabad" (b85-2, 1Ki 8:54-66, R-BEFORE-LEGARMEH-BASE at 8:65): Verified by capture in N.Schwartz, 13 of 13', () => {
    expect(verifiedByCapture('Haftarah', '1KI8:54-8:66', 'ashkenazic-n-schwartz').m).toBe(13);
  });
  it('B\'shalach "Shabbat" (b85-3, Exo 13:17-17:16): Verified by capture in Moroccan (Idelsohn)', () => {
    verifiedByCapture('Torah', 'EXO13:17-14:8 EXO14:9-14:14 EXO14:15-14:25 EXO14:26-15:26 EXO15:27-16:10 EXO16:11-16:36 EXO17:1-17:16', 'sephardic-moroccan-idelsohn');
  });
  it('Tehillim by Chapter 26 (b85-4, "Tehillim by Chapter~25"): Verified by capture in Syrian, 12 of 12 (26:1 opens the call)', () => {
    const b = verifiedByCapture('Tehillim', 'PSA26:1-26:12', 'sephardic-syrian');
    expect([b.id, b.m]).toEqual(['Tehillim by Chapter~25', 12]);
  });
  // a floor, not an equality: main's index before b85 had 824, 459, 6866
  it('the front page count: at least 836 of 1075 readings verified, 464 by a capture of the reading itself, 6950 verses (after b85)', () => {
    const st = (committed as { stats: { verified: number; total: number; byCapture: number; verses: number } }).stats;
    expect(st.total).toBe(1075);
    expect(st.verified).toBeGreaterThanOrEqual(836);
    expect(st.byCapture).toBeGreaterThanOrEqual(464);
    expect(st.verses).toBeGreaterThanOrEqual(6950);
  });
});

// reference b86: batch 6 of the verify plan, five whole readings, each in its melody (speak-b86), all byte for byte
describe('the committed index on the b86 readings', () => {
  const verifiedByCapture = (type: string, raws: string, style: string) => {
    const b = badgeOf(type, raws, style);
    expect(b).toMatchObject({ level: 'verified', checked: true, by: 'capture' });
    expect(b.n).toBe(b.m);
    return b;
  };
  it('Rosh Hashanah "Day 1-Standard Melody" (b86-1, Gen 21:1-34 + Maftir Num 29:1-6; its Holiday line reads the same): Verified by capture in Moroccan (Idelsohn), 40 of 40', () => {
    expect(verifiedByCapture('Torah', 'GEN21:1-21:4 GEN21:5-21:12 GEN21:13-21:21 GEN21:22-21:27 GEN21:28-21:34', 'sephardic-moroccan-idelsohn').m).toBe(40);
  });
  it('Va\'etchanan "Shabbat afternoon (Eikev)" (b86-2, Deu 7:12-8:10): Verified by capture in Landau, 25 of 25 (the first deu x Landau speech cell)', () => {
    expect(verifiedByCapture('Torah', 'DEU7:12-7:21 DEU7:22-8:3 DEU8:4-8:10', 'ashkenazic-landau').m).toBe(25);
    expect(index.checked.deu).toContain('ashkenazic-landau');
  });
  it('Tehillim by Chapter 28 (b86-3, "Tehillim by Chapter~27"): Verified by capture in Syrian, 9 of 9 (was 8: 28:1 opens the call)', () => {
    const b = verifiedByCapture('Tehillim', 'PSA28:1-28:9', 'sephardic-syrian');
    expect([b.id, b.m]).toEqual(['Tehillim by Chapter~27', 9]);
  });
  it('"Haftarah Rosh Hashanah Day 1 (Alt: Nehemiah 7:72)" (b86-4, Neh 7:72-8:3, 8:9-10): Verified by capture in Weisberg, 6 of 6', () => {
    expect(verifiedByCapture('Haftarah', 'NEH7:72-8:3 NEH8:9-8:10', 'ashkenazic-weisberg').m).toBe(6);
  });
  it('Vayikra "Shabbat" (b86-5, Lev 1:1-5:26): Verified by capture in Moroccan (Idelsohn), 111 of 111', () => {
    expect(verifiedByCapture('Torah', 'LEV1:1-1:13 LEV1:14-2:6 LEV2:7-2:16 LEV3:1-3:17 LEV4:1-4:26 LEV4:27-5:10 LEV5:11-5:26', 'sephardic-moroccan-idelsohn').m).toBe(111);
  });
  // a floor, not an equality: main's index before b86 had 836, 464, 6950
  it('the front page count: at least 851 of 1075 readings verified, 472 by a capture of the reading itself, 7109 verses (after b86)', () => {
    const st = (committed as { stats: { verified: number; total: number; byCapture: number; verses: number } }).stats;
    expect(st.total).toBe(1075);
    expect(st.verified).toBeGreaterThanOrEqual(851);
    expect(st.byCapture).toBeGreaterThanOrEqual(472);
    expect(st.verses).toBeGreaterThanOrEqual(7109);
  });
});

// reference b87: batch 7 of the verify plan, Mattot+Masei "Shabbat" whole in Moroccan (Idelsohn) (speak-b87), byte for byte
describe('the committed index on the b87 readings', () => {
  const MOR = 'sephardic-moroccan-idelsohn';
  const MM = 'NUM30:2-31:12 NUM31:13-31:54 NUM32:1-32:19 NUM32:20-33:49 NUM33:50-34:15 NUM34:16-35:8 NUM35:9-36:13';
  it('Mattot+Masei "Shabbat" (b87-1, Num 30:2-36:13): Verified by capture in Moroccan (Idelsohn), 244 of 244', () => {
    const b = badgeOf('Torah', MM, MOR);
    expect(b).toMatchObject({ level: 'verified', checked: true, by: 'capture' });
    expect([b.n, b.m]).toEqual([244, 244]);
  });
  it('the same verses read apart: Mattot "Shabbat" and Masei "Shabbat" are Verified in Moroccan (Idelsohn) too', () => {
    for (const id of ['Mattot~1', 'Masei']) {
      const r = index.readings[id];
      expect(r.s[MOR], id).toBe(r.m);
    }
  });
  it('red: the capture credits Moroccan only, not Common Melody (Mattot+Masei "Shabbat" stays partly verified there)', () => {
    expect(badgeOf('Torah', MM, CM).level).not.toBe('verified');
  });
  // a floor, not an equality: main's index before b87 had 851, 472, 7109
  it('the front page count: at least 864 of 1075 readings verified, 477 by a capture of the reading itself, 7264 verses (after b87)', () => {
    const st = (committed as { stats: { verified: number; total: number; byCapture: number; verses: number } }).stats;
    expect(st.total).toBe(1075);
    expect(st.verified).toBeGreaterThanOrEqual(864);
    expect(st.byCapture).toBeGreaterThanOrEqual(477);
    expect(st.verses).toBeGreaterThanOrEqual(7264);
  });
});
