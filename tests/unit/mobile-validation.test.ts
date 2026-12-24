// The mobile UI's validation badges (slice 2, tt-ri6s.6): badgeFor's rule on a hand-made index, and the committed index
// (src/mobile/generated/validation.json, scripts/validation-index.ts) on known readings. Its staleness is checked in
// tests/unit/mobile-validation-index.test.ts.
import { parseSedrot, type SedrotOption } from '../../src/core/catalog/sedrot';
import { optionKey, UNOFFERED, UNOFFERED_KEYS } from '../../src/core/catalog/unoffered';
import { encodeReadingId } from '../../src/mobile/profile';
import { badgeDetail, badgeFor, matrixRow, optionRows, rangeBadge, readingBadge, type ValidationIndex } from '../../src/mobile/validation';
import { customCatalog } from '../../src/core/custom/custom';
import committed from '../../src/mobile/generated/validation.json';
import { readData } from '../helpers/data';

const CM = 'ashkenazic-common-melody';
const SCHUBERT_QA4 = 'ashkenazic-schubert';
const index = committed as ValidationIndex;
/** The front page's count until tt-sfbi was over every catalogue reading (1075): the floors below that say "of 1075"
 *  read that count, kept as stats.catalogue (with stats' verses). The page's count now is the readings the original
 *  offers (stats.total: the catalogue less src/core/catalog/unoffered.ts, the last describe). */
const catalogueStats = () => {
  const s = index.stats!;
  return { ...s.catalogue!, verses: s.verses! };
};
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
  // reference b130 6: + 9 verses of Num 4:22-33 (B'midbar's afternoon line, Num 4:21-33 whole), those whose content in Nasso's
  // call is the one b130-6 sang (the other three differ in context inside Nasso's Rishon)
  // reference b132 1: + 5 more of Num 4:22-37 (B'midbar's afternoon line, Num 4:21-37 whole), where Nasso's call is the same
  // reference b161 3: + 21 more of Num 4:21-5:10 (Nasso's Triennial year 1 line whole), where Nasso's call is the same
  // reference b183 2: + 5 more of Num 7 (Nasso's Triennial year 3 line, Num 7:1-89, whole in Common Melody), where Nasso's call is the same
  // reference b195 2: Nasso "Shabbat" captured whole in Common Melody (speak-b195): 164 -> 176 of 176, by capture
  it("Nasso (Shabbat): 164 verses before b195: Num 7 as captured in Chanukah's readings (gv2, b61, b68), where Nasso's call is the same; Num 4:21, 9 of 4:22-33 (b130), 5 more of 4:22-37 (b132), 21 more of 4:21-5:10 (b161), 42 of 5:11-6:27 (b174) and 5 more of Num 7 (b183); Verified by capture, 176 of 176, since b195", () => {
    expect(badgeOf('Torah', 'NUM4:21-4:37 NUM4:38-4:49 NUM5:1-5:10 NUM5:11-6:27 NUM7:1-7:41 NUM7:42-7:71 NUM7:72-7:89'))
      .toMatchObject({ level: 'verified', n: 176, m: 176, by: 'capture' });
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
// Ps 16 since R-QAMATS-NUN-MAQAF read 16:5 (tt-6xne, was pinned)
describe('the committed index on the Psalms the qamats rules fixed', () => {
  const SYRIAN = 'sephardic-syrian';
  it('Tehillim Chapters 51 (R-QAMATS-ALEF-MAQAF) and 55 (R-QAMATS-CHATEF-MAQAF): every verse counts in Syrian, 21 of 21 and 24 of 24', () => {
    expect(badgeOf('Tehillim', 'PSA51:1-51:21', SYRIAN)).toMatchObject({ n: 21, m: 21 });
    expect(badgeOf('Tehillim', 'PSA55:1-55:24', SYRIAN)).toMatchObject({ n: 24, m: 24 });
  });
  it('Tehillim Chapter 16 (16:5 by R-QAMATS-NUN-MAQAF, tt-6xne): Verified by capture in Syrian, 11 of 11', () => {
    expect(badgeOf('Tehillim', 'PSA16:1-16:11', SYRIAN)).toMatchObject({ level: 'verified', n: 11, m: 11 });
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
    const st = catalogueStats();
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
    const st = catalogueStats();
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
    const st = catalogueStats();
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
    const st = catalogueStats();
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
    const st = catalogueStats();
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
    const st = catalogueStats();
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
    const st = catalogueStats();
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
  it('the five b64 ranges, the three b67 ranges, the fifteen b68 ranges, the b69 one, the two qa1 ones, the qa2 one, the qa3 one and the three qa4 ones and the b83, b84, b88, b106b, b108a, b111a, b118a, b128, b129, b130, b131, b135, b136, b137, b140, b141, b142, b143, b148, b149, b150, b154, b155, b156, b166, b167, b171, b177, b186, b189 and b218 ones are Verified by a capture of the range itself', () => {
    expect(index.ranges?.[`Torah|${CM}`]).toEqual({ 'DEU34:10-34:12': 'all', 'GEN1:1-1:1': 'all', 'GEN1:1-1:5': 'all', 'GEN1:29-2:3': 'all', 'GEN1:5-1:5': 'all',
      'GEN43:29-43:29': 'all', 'NUM8:4-8:4': 'all',
      'GEN41:24-41:24': 'all', 'GEN41:43-41:43': 'all', 'GEN41:57-41:57': 'all', 'GEN42:5-42:5': 'all', 'GEN42:28-42:28': 'all', 'GEN42:38-42:38': 'all',
      'GEN43:7-43:7': 'all', 'GEN43:18-43:18': 'all', 'GEN43:25-43:25': 'all', 'GEN43:34-43:34': 'all', 'GEN44:6-44:6': 'all', 'GEN44:10-44:10': 'all', 'GEN45:14-45:14': 'all',
      'NUM15:21-15:21': 'all', 'NUM7:26-7:26': 'all', 'NUM7:38-7:38': 'all', 'EXO23:25-23:26': 'all', 'EXO23:24-23:26': 'all', 'EXO20:12-20:14': 'all',
      'GEN37:25-37:25': 'all', 'DEU31:25-31:25': 'all', 'DEU28:28-28:28': 'all', 'EXO33:19-33:19': 'all', 'DEU32:3-32:3': 'all',
      'EXO33:18-33:19': 'all', 'DEU32:2-32:3': 'all', 'NUM29:25-29:26': 'all',
      'NUM29:24-29:26': 'all', 'GEN1:3-1:3': 'all',
      'DEU30:3-30:3': 'all', 'DEU31:9-31:10': 'all', 'NUM29:31-29:32': 'all',
      'NUM29:22-29:23': 'all', 'LEV16:24-16:25': 'all', 'LEV16:26-16:26': 'all', 'LEV18:25-18:26': 'all', 'LEV19:3-19:3': 'all',
      'LEV18:21-18:22': 'all', 'NUM19:13-19:13': 'all', 'LEV25:34-25:35': 'all', 'LEV22:33-23:1': 'all',
      'EXO12:47-12:48': 'all', 'EXO12:32-12:33': 'all', 'LEV13:54-13:55': 'all',
      'LEV13:8-13:8': 'all', 'LEV13:23-13:24': 'all', 'LEV13:28-13:29': 'all', 'LEV25:50-25:51': 'all',
      'EXO27:16-27:17': 'all', 'EXO14:4-14:5': 'all', 'EXO14:20-14:20': 'all',
      'NUM29:34-29:35': 'all', 'EXO26:25-26:26': 'all', 'LEV2:13-2:14': 'all', 'EXO25:33-25:34': 'all', 'LEV5:19-5:20': 'all', 'NUM33:3-33:4': 'all',
      'LEV4:21-4:22': 'all', 'DEU1:28-1:28': 'all', 'EXO25:30-25:31': 'all', 'EXO27:8-27:9': 'all', 'LEV5:10-5:11': 'all', 'GEN50:21-50:21': 'all' });
    // reference b218 1: custom Torah, Rishon GEN50:21-50:21 (speak-b218), the verse of Yom Kippur's E44 line (Alt. Mishk. Hanefesh)
    expect(rangeBadge(index, customCatalog([{ name: 'r', type: 'torah', slots: { KOHEN: 'GEN50:21-50:21' } }])[0].options[0], CM)).toMatchObject({ level: 'verified', n: 1, m: 1, checked: true, by: 'capture' });
    // reference b189 4: custom Torah, Rishon LEV5:10-5:11 (speak-b189). It joins two verses that Vayikra's captured line (b189 3) splits at
    // a tab end: 5:10|5:11 (Shishi|Shvii)
    expect(rangeBadge(index, customCatalog([{ name: 'r', type: 'torah', slots: { KOHEN: 'LEV5:10-5:11' } }])[0].options[0], CM)).toMatchObject({ level: 'verified', n: 2, m: 2, checked: true, by: 'capture' });
    // reference b186 2 and 3: custom Torah, Rishon EXO25:30-25:31 and Rishon EXO27:8-27:9 (speak-b186). Each joins two verses that T'rumah's
    // captured line (b186 1) splits at a tab end: 25:30|25:31 (Levi|Shlishi) and 27:8|27:9 (Shishi|Shvii). With them the same-named
    // lines that read those verses inside one tab are whole: "Shabbat: Shlishi at Exodus 26:1" (T'rumah~1, Levi EXO25:17-25:40: needs
    // 25:30-31) and both lines on Shabbat Rosh Chodesh (T'rumah~2 "...25:31" and T'rumah~3 "...26:1", Shishi EXO27:1-27:19: need 27:8-9)
    for (const [range, n] of [['EXO25:30-25:31', 2], ['EXO27:8-27:9', 2]] as const) {
      expect(rangeBadge(index, customCatalog([{ name: 'r', type: 'torah', slots: { KOHEN: range } }])[0].options[0], CM), range).toMatchObject({ level: 'verified', n, m: n, checked: true, by: 'capture' });
    }
    // reference b177 1: custom Torah, Rishon DEU1:28-1:28 (speak-b177)
    expect(rangeBadge(index, customCatalog([{ name: 'r', type: 'torah', slots: { KOHEN: 'DEU1:28-1:28' } }])[0].options[0], CM)).toMatchObject({ level: 'verified', n: 1, m: 1, checked: true, by: 'capture' });
    // reference b171 3: custom Torah, Rishon LEV4:21-4:22 (speak-b171)
    expect(rangeBadge(index, customCatalog([{ name: 'r', type: 'torah', slots: { KOHEN: 'LEV4:21-4:22' } }])[0].options[0], CM)).toMatchObject({ level: 'verified', n: 2, m: 2, checked: true, by: 'capture' });
    // reference b167 2: custom Torah, Rishon NUM33:3-33:4 (speak-b167)
    expect(rangeBadge(index, customCatalog([{ name: 'r', type: 'torah', slots: { KOHEN: 'NUM33:3-33:4' } }])[0].options[0], CM)).toMatchObject({ level: 'verified', n: 2, m: 2, checked: true, by: 'capture' });
    // reference b166 4: custom Torah, Rishon LEV5:19-5:20 (speak-b166)
    expect(rangeBadge(index, customCatalog([{ name: 'r', type: 'torah', slots: { KOHEN: 'LEV5:19-5:20' } }])[0].options[0], CM)).toMatchObject({ level: 'verified', n: 2, m: 2, checked: true, by: 'capture' });
    // reference b156 4: custom Torah, Rishon EXO25:33-25:34 (speak-b156)
    expect(rangeBadge(index, customCatalog([{ name: 'r', type: 'torah', slots: { KOHEN: 'EXO25:33-25:34' } }])[0].options[0], CM)).toMatchObject({ level: 'verified', n: 2, m: 2, checked: true, by: 'capture' });
    // reference b155 2: custom Torah, Rishon LEV2:13-2:14 (speak-b155)
    expect(rangeBadge(index, customCatalog([{ name: 'r', type: 'torah', slots: { KOHEN: 'LEV2:13-2:14' } }])[0].options[0], CM)).toMatchObject({ level: 'verified', n: 2, m: 2, checked: true, by: 'capture' });
    // reference b154 4: custom Torah, Rishon EXO26:25-26:26 (speak-b154)
    expect(rangeBadge(index, customCatalog([{ name: 'r', type: 'torah', slots: { KOHEN: 'EXO26:25-26:26' } }])[0].options[0], CM)).toMatchObject({ level: 'verified', n: 2, m: 2, checked: true, by: 'capture' });
    // reference b150 3: custom Torah, Rishon NUM29:34-29:35 (speak-b150)
    expect(rangeBadge(index, customCatalog([{ name: 'r', type: 'torah', slots: { KOHEN: 'NUM29:34-29:35' } }])[0].options[0], CM)).toMatchObject({ level: 'verified', n: 2, m: 2, checked: true, by: 'capture' });
    // reference b148 6: custom Torah, Rishon EXO27:16-27:17 (speak-b148)
    expect(rangeBadge(index, customCatalog([{ name: 'r', type: 'torah', slots: { KOHEN: 'EXO27:16-27:17' } }])[0].options[0], CM)).toMatchObject({ level: 'verified', n: 2, m: 2, checked: true, by: 'capture' });
    // reference b149 3 and 4: custom Torah, Rishon only (speak-b149)
    for (const [r, n] of [['EXO14:4-14:5', 2], ['EXO14:20-14:20', 1]] as const)
      expect(rangeBadge(index, customCatalog([{ name: 'r', type: 'torah', slots: { KOHEN: r } }])[0].options[0], CM), r).toMatchObject({ level: 'verified', n, m: n, checked: true, by: 'capture' });
    // reference b143 2, 3, 4, 6: custom Torah, Rishon only (speak-b143)
    for (const [r, n] of [['LEV13:8-13:8', 1], ['LEV13:23-13:24', 2], ['LEV13:28-13:29', 2], ['LEV25:50-25:51', 2]] as const)
      expect(rangeBadge(index, customCatalog([{ name: 'r', type: 'torah', slots: { KOHEN: r } }])[0].options[0], CM), r).toMatchObject({ level: 'verified', n, m: n, checked: true, by: 'capture' });
    // reference b142 2: custom Torah, Rishon EXO12:47-12:48 (speak-b142)
    expect(rangeBadge(index, customCatalog([{ name: 'r', type: 'torah', slots: { KOHEN: 'EXO12:47-12:48' } }])[0].options[0], CM)).toMatchObject({ level: 'verified', n: 2, m: 2, checked: true, by: 'capture' });
    // reference b142 3: custom Torah, Rishon EXO12:32-12:33 (speak-b142)
    expect(rangeBadge(index, customCatalog([{ name: 'r', type: 'torah', slots: { KOHEN: 'EXO12:32-12:33' } }])[0].options[0], CM)).toMatchObject({ level: 'verified', n: 2, m: 2, checked: true, by: 'capture' });
    // reference b142 6: custom Torah, Rishon LEV13:54-13:55 (speak-b142)
    expect(rangeBadge(index, customCatalog([{ name: 'r', type: 'torah', slots: { KOHEN: 'LEV13:54-13:55' } }])[0].options[0], CM)).toMatchObject({ level: 'verified', n: 2, m: 2, checked: true, by: 'capture' });
    // reference b141 5: custom Torah, Rishon LEV22:33-23:1 (speak-b141)
    expect(rangeBadge(index, customCatalog([{ name: 'r', type: 'torah', slots: { KOHEN: 'LEV22:33-23:1' } }])[0].options[0], CM)).toMatchObject({ level: 'verified', n: 2, m: 2, checked: true, by: 'capture' });
    // reference b140 7: custom Torah, Rishon LEV25:34-25:35 (speak-b140)
    expect(rangeBadge(index, customCatalog([{ name: 'r', type: 'torah', slots: { KOHEN: 'LEV25:34-25:35' } }])[0].options[0], CM)).toMatchObject({ level: 'verified', n: 2, m: 2, checked: true, by: 'capture' });
    // reference b131 1: custom Torah, Rishon NUM29:24-29:26 (speak-b131)
    expect(rangeBadge(index, customCatalog([{ name: 'r', type: 'torah', slots: { KOHEN: 'NUM29:24-29:26' } }])[0].options[0], CM)).toMatchObject({ level: 'verified', n: 3, m: 3, checked: true, by: 'capture' });
    // reference b130 1: custom Torah, Rishon NUM29:25-29:26 (speak-b130)
    expect(rangeBadge(index, customCatalog([{ name: 'r', type: 'torah', slots: { KOHEN: 'NUM29:25-29:26' } }])[0].options[0], CM)).toMatchObject({ level: 'verified', n: 2, m: 2, checked: true, by: 'capture' });
    // reference b129 1 and 2: custom Torah, Rishon EXO33:18-33:19 and DEU32:2-32:3 (speak-b129)
    for (const r of ['EXO33:18-33:19', 'DEU32:2-32:3'])
      expect(rangeBadge(index, customCatalog([{ name: 'r', type: 'torah', slots: { KOHEN: r } }])[0].options[0], CM), r).toMatchObject({ level: 'verified', n: 2, m: 2, checked: true, by: 'capture' });
    // reference b128 4 and 6: custom Torah, Rishon EXO33:19-33:19 and DEU32:3-32:3 (speak-b128)
    for (const r of ['EXO33:19-33:19', 'DEU32:3-32:3'])
      expect(rangeBadge(index, customCatalog([{ name: 'r', type: 'torah', slots: { KOHEN: r } }])[0].options[0], CM), r).toMatchObject({ level: 'verified', n: 1, m: 1, checked: true, by: 'capture' });
    // reference b106b: custom Torah, Rishon GEN37:25-37:25 and DEU31:25-31:25 (speak-b106b, R-PREPOS-75's telisha question)
    for (const r of ['GEN37:25-37:25', 'DEU31:25-31:25'])
      expect(rangeBadge(index, customCatalog([{ name: 'r', type: 'torah', slots: { KOHEN: r } }])[0].options[0], CM), r).toMatchObject({ level: 'verified', n: 1, m: 1, checked: true, by: 'capture' });
    // reference b88 8: custom Torah, Rishon EXO20:12-20:14 (speak-b88), the first capture of Exo 20:13
    expect(rangeBadge(index, customCatalog([{ name: 'r', type: 'torah', slots: { KOHEN: 'EXO20:12-20:14' } }])[0].options[0], CM)).toMatchObject({ level: 'verified', n: 3, m: 3, checked: true, by: 'capture' });
    // reference b83 6: custom Torah, Rishon EXO23:25-23:26 (speak-b83)
    expect(rangeBadge(index, customCatalog([{ name: 'r', type: 'torah', slots: { KOHEN: 'EXO23:25-23:26' } }])[0].options[0], CM)).toMatchObject({ level: 'verified', n: 2, m: 2, checked: true, by: 'capture' });
    expect(index.ranges?.[`Haftarah|${CM}`]).toEqual({ '1KI2:37-2:37': 'all', 'MIC7:15-7:15': 'all', '1KI8:50-8:50': 'all', '1SA11:1-11:1': 'all', 'ISA10:31-10:31': 'all', 'ISA29:18-29:18': 'all', 'ISA42:5-42:5': 'all', 'ISA55:1-55:13': 'all', 'ZEC4:7-4:7': 'all', 'ZEC4:7-4:8': 'all',
      '2KI5:18-5:18': 'all', '2KI5:17-5:18': 'all', 'JER46:9-46:9': 'all', '1KI7:13-7:26': 'all', '1KI18:46-19:21': 'all', 'EZE46:1-46:24': 'all' });
    // reference b130 8: custom Haftarah, Reading 1 EZE46:1-46:24 (speak-b130)
    expect(rangeBadge(index, customCatalog([{ name: 'r', type: 'haftarah', slots: { R1: 'EZE46:1-46:24' } }])[0].options[0], CM)).toMatchObject({ level: 'verified', n: 24, m: 24, checked: true, by: 'capture' });
    // reference b127: custom Haftarah, Reading 1 1KI7:13-7:26 and 1KI18:46-19:21 (speak-b127; = Vayakhel~24 and Pinchas~11)
    expect(rangeBadge(index, customCatalog([{ name: 'r', type: 'haftarah', slots: { R1: '1KI7:13-7:26' } }])[0].options[0], CM)).toMatchObject({ level: 'verified', n: 14, m: 14, checked: true, by: 'capture' });
    expect(rangeBadge(index, customCatalog([{ name: 'r', type: 'haftarah', slots: { R1: '1KI18:46-19:21' } }])[0].options[0], CM)).toMatchObject({ level: 'verified', n: 22, m: 22, checked: true, by: 'capture' });
    // reference b118a: custom Torah, Rishon DEU28:28-28:28, and custom Haftarah, Reading 1 JER46:9-46:9 (speak-b118a, R-SHEWA-PATACH-HE-HOLAM)
    expect(rangeBadge(index, customCatalog([{ name: 'r', type: 'torah', slots: { KOHEN: 'DEU28:28-28:28' } }])[0].options[0], CM)).toMatchObject({ level: 'verified', n: 1, m: 1, checked: true, by: 'capture' });
    expect(rangeBadge(index, customCatalog([{ name: 'r', type: 'haftarah', slots: { R1: 'JER46:9-46:9' } }])[0].options[0], CM)).toMatchObject({ level: 'verified', n: 1, m: 1, checked: true, by: 'capture' });
    // reference b111c: custom Haftarah, Reading 1 2KI5:18-5:18 and 2KI5:17-5:18 (speak-b111c, R-KETIV-MAQAF-LEAD)
    expect(rangeBadge(index, customCatalog([{ name: 'r', type: 'haftarah', slots: { R1: '2KI5:18-5:18' } }])[0].options[0], CM)).toMatchObject({ level: 'verified', n: 1, m: 1, checked: true, by: 'capture' });
    expect(rangeBadge(index, customCatalog([{ name: 'r', type: 'haftarah', slots: { R1: '2KI5:17-5:18' } }])[0].options[0], CM)).toMatchObject({ level: 'verified', n: 2, m: 2, checked: true, by: 'capture' });
    expect(index.ranges?.['Haftarah|ashkenazic-spiro']?.['2KI5:18-5:18']).toBe('all');
    expect(index.ranges?.[`Torah|${SCHUBERT_QA4}`]).toEqual({ 'GEN28:9-28:9': 'all' });
    // reference qa1: the two one-verse settling captures (speak-qa1); reference qa2: the maqaf boundary (speak-qa2)
    // reference qa4: the paseq hints and the tipcha before its silluq (speak-qa4)
    expect(rangeBadge(index, customCatalog([{ name: 'r', type: 'torah', slots: { KOHEN: 'GEN28:9-28:9' } }])[0].options[0], SCHUBERT_QA4)).toMatchObject({ level: 'verified', n: 1, m: 1, checked: true, by: 'capture' });
    expect(rangeBadge(index, customCatalog([{ name: 'r', type: 'torah', slots: { KOHEN: 'NUM15:21-15:21' } }])[0].options[0], CM)).toMatchObject({ level: 'verified', n: 1, m: 1, checked: true, by: 'capture' });
    // reference b108a: custom Haftarah, Reading 1 1KI2:37-2:37 and MIC7:15-7:15 (speak-b108a, R-SHEWA-ALEF-CLOSED)
    // reference b111a: custom Haftarah, Reading 1 ISA10:31-10:31 (speak-b111, R-QAMATS-SHEWA-W8)
    for (const r of ['ISA29:18-29:18', '1SA11:1-11:1', '1KI8:50-8:50', 'ISA42:5-42:5', '1KI2:37-2:37', 'MIC7:15-7:15', 'ISA10:31-10:31'])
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
    const st = catalogueStats();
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
    const st = catalogueStats();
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
    const st = catalogueStats();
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
    const st = catalogueStats();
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
    const st = catalogueStats();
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
    const st = catalogueStats();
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
    const st = catalogueStats();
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
    const st = catalogueStats();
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
    const st = catalogueStats();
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
  // Mattot+Masei "Shabbat" became whole in Common Melody by reference b187's own capture (speak-b187 2): its red moved to Binder, still uncaptured
  // ... and moved to Spiro at b204 (reference b204-4 captured Mattot+Masei's Shabbat whole in Binder; Spiro holds 2 of its 244 verses)
  it('red: the capture credits Moroccan only, not Spiro (Mattot+Masei "Shabbat" stays partly verified there)', () => {
    expect(badgeOf('Torah', MM, 'ashkenazic-spiro').level).not.toBe('verified');
  });
  // a floor, not an equality: main's index before b87 had 851, 472, 7109
  it('the front page count: at least 864 of 1075 readings verified, 477 by a capture of the reading itself, 7264 verses (after b87)', () => {
    const st = catalogueStats();
    expect(st.total).toBe(1075);
    expect(st.verified).toBeGreaterThanOrEqual(864);
    expect(st.byCapture).toBeGreaterThanOrEqual(477);
    expect(st.verses).toBeGreaterThanOrEqual(7264);
  });
});

// reference b88: batch 8 of the verify plan, seven whole readings and the custom range EXO20:12-20:14 (speak-b88), byte for byte
describe('the committed index on the b88 readings', () => {
  const GASTER = 'sephardic-moses-gaster-spanish-portuguese', SYR = 'sephardic-syrian', KRE = 'ashkenazic-kreinces';
  const verifiedByCapture = (type: string, raws: string, style: string) => {
    const b = badgeOf(type, raws, style);
    expect(b).toMatchObject({ level: 'verified', checked: true, by: 'capture' });
    expect(b.n).toBe(b.m);
    return b;
  };
  it('Sh\'mini Atzeret "Haftarah: ... Most Ashkenazim" (b88-1, 1Ki 8:54-9:1): Verified by capture in Kreinces, 14 of 14', () => {
    expect(verifiedByCapture('Haftarah', '1KI8:54-9:1', KRE).m).toBe(14);
  });
  it('Vayeitzei "Haftarah: Most Ashkenazim (HOS12:13-14:10)" (b88-2): Verified by capture in Moses Gaster, 28 of 28; the Some Ashkenazim line (+ Joel 2:26-27) Verified too', () => {
    expect(verifiedByCapture('Haftarah', 'HOS12:13-14:10', GASTER).m).toBe(28);
    const r = index.readings['Vayeitzei~11'];
    expect([r.s[GASTER], r.m]).toEqual([30, 30]);
  });
  it('B\'har "Haftarah: Most Ashkenazim and Sephardim" (b88-4, Jer 32:6-27): Verified by capture in Moses Gaster, 22 of 22', () => {
    expect(verifiedByCapture('Haftarah', 'JER32:6-32:27', GASTER).m).toBe(22);
  });
  it('Yitro "Haftarah: Most Ashkenazim" (b88-5, Isa 6:1-7:6, 9:5-6): Verified by capture in Moses Gaster, 21 of 21', () => {
    expect(verifiedByCapture('Haftarah', 'ISA6:1-7:6 ISA9:5-9:6', GASTER).m).toBe(21);
  });
  it('Tehillim by Chapter 144, 27 and 34 (b88-3, -6, -7): Verified by capture in Syrian, every verse (each chapter\'s first verse opens the call)', () => {
    for (const [raw, id, m] of [['PSA144:1-144:15', 'Tehillim by Chapter~143', 15], ['PSA27:1-27:14', 'Tehillim by Chapter~26', 14],
      ['PSA34:1-34:23', 'Tehillim by Chapter~33', 23]] as const) {
      const b = verifiedByCapture('Tehillim', raw, SYR);
      expect([b.id, b.m]).toEqual([id, m]);
    }
  });
  it('the custom range EXO20:12-20:14 (b88-8, the first capture of Exo 20:13) is listed as captured whole in Common Melody', () => {
    expect(index.ranges?.[`Torah|${CM}`]?.['EXO20:12-20:14']).toBe('all');
  });
  // b148 captured Jer 32:6-27 in Common Melody, so this red named Binder (uncaptured), and names Spiro since reference b216-1 captured it in
  // Binder (Spiro 0 of its 22 verses)
  it('red: the haftarah captures credit their own melody only, not Spiro', () => {
    expect(badgeOf('Haftarah', 'JER32:6-32:27', 'ashkenazic-spiro').level).not.toBe('verified');
    expect(badgeOf('Haftarah', '1KI8:54-9:1', GASTER).level).not.toBe('verified');
  });
  // a floor, not an equality: main's index before b88 had 864, 477, 7264
  it('the front page count: at least 874 of 1075 readings verified, 486 by a capture of the reading itself, 7325 verses (after b88)', () => {
    const st = catalogueStats();
    expect(st.total).toBe(1075);
    expect(st.verified).toBeGreaterThanOrEqual(874);
    expect(st.byCapture).toBeGreaterThanOrEqual(486);
    expect(st.verses).toBeGreaterThanOrEqual(7325);
  });
});

// reference b89: the High Holiday melodies, one whole reading per HiHoliday melody (speak-b89), byte for byte
describe('the committed index on the b89 High Holiday readings', () => {
  /** the catalogue option `name` of reading `row`, its id and badge in `style` */
  const hh = (row: string, name: string, style: string) => {
    const r = sedrot.find((x) => x.name === row)!, i = r.options.findIndex((o) => o.name === name);
    expect(i, `${row} > ${name}`).toBeGreaterThanOrEqual(0);
    const id = encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i });
    return { id, ...badgeFor(index, id, optionRows(r.options[i]), style) };
  };
  const CASES = [
    ['Rosh Hashanah', 'Shabbat Rosh Hashanah Day 1-Holiday Melody', 'ashkenazic-binder-high-holiday', 40],
    ['Rosh Hashanah', 'Rosh Hashanah Day 2-Holiday Melody', 'ashkenazic-jacobson-high-holiday', 30],
    ['Yom Kippur', 'Shacharit-Holiday Melody', 'ashkenazic-spiro-high-holiday', 39],
    ['Yom Kippur', 'Shacharit Reform Alt.-Holiday Melody', 'ashkenazic-chabad-high-holiday', 26],
    ['Yom Kippur', 'Minchah-Holiday Melody (Some Congregations)', 'ashkenazic-n-schwartz-high-holy-days-high-key', 30],
    ['Rosh Hashanah', "Rosh Hashanah-Holiday Melody (Reform Svc 2-B'reisheet)", 'ashkenazic-binder-hi-holiday-mod', 40],
  ] as const;
  for (const [row, name, style, m] of CASES) {
    it(`${row} "${name}" in ${style}: Verified by capture, ${m} of ${m}`, () => {
      expect(hh(row, name, style)).toMatchObject({ level: 'verified', n: m, m, checked: true, by: 'capture' });
    });
  }
  it('red: a capture credits its own melody only (Rosh Hashanah Day 2 in Binder High Holiday, Yom Kippur Minchah in Spiro High Holiday)', () => {
    expect(hh('Rosh Hashanah', 'Rosh Hashanah Day 2-Holiday Melody', 'ashkenazic-binder-high-holiday').level).not.toBe('verified');
    expect(hh('Yom Kippur', 'Minchah-Holiday Melody (Some Congregations)', 'ashkenazic-spiro-high-holiday').level).not.toBe('verified');
  });
  // a floor, not an equality: main's index before b89 had 874, 486, 7325 (the verses were already counted in other melodies)
  it('the front page count: at least 880 of 1075 readings verified, 492 by a capture of the reading itself, 7325 verses (after b89)', () => {
    const st = catalogueStats();
    expect(st.total).toBe(1075);
    expect(st.verified).toBeGreaterThanOrEqual(880);
    expect(st.byCapture).toBeGreaterThanOrEqual(492);
    expect(st.verses).toBeGreaterThanOrEqual(7325);
  });
});

// reference b90: batch 10 of the verify plan, five whole readings (speak-b90), byte for byte
describe('the committed index on the b90 readings', () => {
  const IDEL = 'sephardic-moroccan-idelsohn', SYR = 'sephardic-syrian', SPIRO = 'ashkenazic-spiro';
  /** the option of reading `row` named `key` or whose tabs read exactly `key`, its id and badge in `style` */
  const at = (row: string, key: string, style: string) => {
    const r = sedrot.find((x) => x.name === row)!;
    const i = r.options.findIndex((o) => o.name === key || o.parts.map((p) => p.raw).join(' ') === key);
    expect(i, `${row} ${key}`).toBeGreaterThanOrEqual(0);
    const id = encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i });
    return { id, ...badgeFor(index, id, optionRows(r.options[i]), style) };
  };
  const CASES = [
    ['b90-1', 'Vaychi', 'Shabbat', IDEL, 'Vaychi', 85],
    ['b90-2', 'Tehillim by Chapter', 'PSA103:1-103:22', SYR, 'Tehillim by Chapter~102', 22],
    ['b90-3', "B'reisheet", 'ISA42:5-42:21', SCHUBERT_QA4, "B'reisheet~12", 17],
    ['b90-4', 'Mishpatim', 'Shabbat Triennial year 3', CM, 'Mishpatim~9', 32],
    ['b90-5', 'Vayeishev', 'AMO2:6-3:8', SPIRO, 'Vayeishev~10', 19],
  ] as const;
  for (const [k, row, key, style, id, m] of CASES) {
    it(`${k}: ${id} in ${style}: Verified by capture, ${m} of ${m}`, () => {
      expect(at(row, key, style)).toMatchObject({ id, level: 'verified', n: m, m, checked: true, by: 'capture' });
    });
  }
  it('b90-2: Ps 103:1 opens the chapter, so "Tehillim by Chapter~102" is now whole (main had 21 of 22 in Syrian, verse by verse)', () => {
    expect(index.readings['Tehillim by Chapter~102']).toEqual({ m: 22, s: { [SYR]: 22 } });
  });
  // Amos 2:6-3:8 was red in Common Melody until reference b144 captured it in Common Melody (speak-b144 7): now red in Binder, and in
  // Weisberg since reference b214-16 captured it in Binder (it is whole in Spiro already).
  // Vaychi "Shabbat" was red in Common Melody until reference b184 captured it in Common Melody (speak-b183-184): now red in Binder, and in
  // Spiro since reference b209-8 captured it in Binder
  it('red: a capture credits its own melody only (Vaychi in Spiro, Ps 103 in Halab, Amos 2:6-3:8 in Weisberg)', () => {
    expect(at('Vaychi', 'Shabbat', 'ashkenazic-spiro').level).not.toBe('verified');
    expect(at('Tehillim by Chapter', 'PSA103:1-103:22', 'sephardic-syrian-halab-aleppo').level).not.toBe('verified');
    expect(at('Vayeishev', 'AMO2:6-3:8', 'ashkenazic-weisberg').level).not.toBe('verified');
  });
  // a floor, not an equality: main's index before b90 had 880, 492, 7325
  it('the front page count: at least 890 of 1075 readings verified, 498 by a capture of the reading itself, 7424 verses (after b90)', () => {
    const st = catalogueStats();
    expect(st.total).toBe(1075);
    expect(st.verified).toBeGreaterThanOrEqual(890);
    expect(st.byCapture).toBeGreaterThanOrEqual(498);
    expect(st.verses).toBeGreaterThanOrEqual(7424);
  });
});

// reference b91: the greedy verify plan, seven whole readings (speak-b91), byte for byte
describe('the committed index on the b91 readings', () => {
  const IDEL = 'sephardic-moroccan-idelsohn', CHABAD = 'ashkenazic-chabad', PROPIS = 'ashkenazic-propis';
  const BINDER_HH_MOD = 'ashkenazic-binder-hi-holiday-mod', ROSOWSKY = 'ashkenazic-rosowsky';
  /** the option of reading `row` named `key` or whose tabs read exactly `key`, its id and badge in `style` */
  const at = (row: string, key: string, style: string) => {
    const r = sedrot.find((x) => x.name === row)!;
    const i = r.options.findIndex((o) => o.name === key || o.parts.map((p) => p.raw).join(' ') === key);
    expect(i, `${row} ${key}`).toBeGreaterThanOrEqual(0);
    const id = encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i });
    return { id, ...badgeFor(index, id, optionRows(r.options[i]), style) };
  };
  const CASES = [
    ['b91-1', 'Vaychi', '1KI2:1-2:12', CHABAD, 'Vaychi~10', 12],
    ['b91-2', 'Yitro', 'Shabbat Triennial year 1', IDEL, 'Yitro~2', 27],
    ['b91-3', "Tisha B'Av", "Tisha B'Av - Shacharit", PROPIS, "Tisha B'Av", 16],
    ['b91-4', 'Mishpatim', 'Shabbat Triennial year 2', CM, 'Mishpatim~6', 46],
    ['b91-5', 'Yom Kippur', 'Minchah (Alt. Gates of Rep. Holiday Melody)', BINDER_HH_MOD, 'Yom Kippur~18', 18],
    ['b91-6', "K'doshim", 'EZE22:1-22:19', CM, "K'doshim~15", 19],
    ['b91-7', 'Bo', 'JER46:13-46:28', ROSOWSKY, 'Bo~10', 16],
  ] as const;
  for (const [k, row, key, style, id, m] of CASES) {
    it(`${k}: ${id} in ${style}: Verified by capture, ${m} of ${m}`, () => {
      expect(at(row, key, style)).toMatchObject({ id, level: 'verified', n: m, m, checked: true, by: 'capture' });
    });
  }
  it('b91-2: the Yitro capture also makes the Annual "Shabbat" whole in Idelsohn (75 of 75; main had 48)', () => {
    expect(index.readings.Yitro.s[IDEL]).toBe(75);
  });
  // Bo's haftarah was red in Common Melody until reference b144 captured it in Common Melody (speak-b144 6): then red in Binder, and in
  // Spiro since reference b215-5 captured it in Binder (Spiro 0 of its 16 verses)
  it('red: a capture credits its own melody only (Bo in Spiro, Yom Kippur~18 in Binder High Holiday, EZE22:1-19 in Kreinces)', () => {
    expect(at('Bo', 'JER46:13-46:28', 'ashkenazic-spiro').level).not.toBe('verified');
    expect(at('Yom Kippur', 'Minchah (Alt. Gates of Rep. Holiday Melody)', 'ashkenazic-binder-high-holiday').level).not.toBe('verified');
    expect(at("K'doshim", 'EZE22:1-22:19', 'ashkenazic-kreinces').level).not.toBe('verified');
  });
  // a floor, not an equality: main's index before b91 had 890, 498, 7424
  it('the front page count: at least 899 of 1075 readings verified, 505 by a capture of the reading itself, 7482 verses (after b91)', () => {
    const st = catalogueStats();
    expect(st.total).toBe(1075);
    expect(st.verified).toBeGreaterThanOrEqual(899);
    expect(st.byCapture).toBeGreaterThanOrEqual(505);
    expect(st.verses).toBeGreaterThanOrEqual(7482);
  });
});

// reference b92: the greedy verify plan, five whole readings (speak-b92), byte for byte
describe('the committed index on the b92 readings', () => {
  const IDEL = 'sephardic-moroccan-idelsohn', HALAB = 'sephardic-syrian-halab-aleppo', VOGEL = 'ashkenazic-eliot-vogel';
  /** the option of reading `row` named `key` or whose tabs read exactly `key`, its id and badge in `style` */
  const at = (row: string, key: string, style: string) => {
    const r = sedrot.find((x) => x.name === row)!;
    const i = r.options.findIndex((o) => o.name === key || o.parts.map((p) => p.raw).join(' ') === key);
    expect(i, `${row} ${key}`).toBeGreaterThanOrEqual(0);
    const id = encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i });
    return { id, ...badgeFor(index, id, optionRows(r.options[i]), style) };
  };
  const CASES = [
    ['b92-1', "Sh'mini", '2SA6:1-6:19', HALAB, "Sh'mini~11", 19],
    ['b92-2', 'Vayishlach', 'OBA1:1-1:21', SCHUBERT_QA4, 'Vayishlach~10', 21],
    ['b92-3', "Lech L'cha", 'ISA40:27-41:16', CM, "Lech L'cha~10", 21],
    ['b92-4', 'Ki Tissa', '1KI18:1-18:39', VOGEL, 'Ki Tissa~10', 39],
  ] as const;
  for (const [k, row, key, style, id, m] of CASES) {
    it(`${k}: ${id} in ${style}: Verified by capture, ${m} of ${m}`, () => {
      expect(at(row, key, style)).toMatchObject({ id, level: 'verified', n: m, m, checked: true, by: 'capture' });
    });
  }
  it('b92-5: D\'varim "Shabbat" in Idelsohn: every verse by the capture (105 of 105; main had none in Idelsohn)', () => {
    expect(index.readings["D'varim"].s[IDEL]).toBe(105);
  });
  it('b92-4: the Most Ashkenazim capture also covers Ki Tissa~11 (1Ki 18:20-39, Sephardim and Chabad) in Eliot Vogel', () => {
    expect(index.readings['Ki Tissa~11'].s[VOGEL]).toBe(20);
  });
  // (Vayishlach~10 was the Common Melody red here until reference b145 item 4 captured it in Common Melody; now Spiro, uncaptured)
  it('red: a capture credits its own melody only (Lech L\'cha in Chabad, Vayishlach~10 in Spiro, Sh\'mini~11 in Schubert)', () => {
    expect(at("Lech L'cha", 'ISA40:27-41:16', 'ashkenazic-chabad').level).not.toBe('verified');
    expect(at('Vayishlach', 'OBA1:1-1:21', 'ashkenazic-spiro').level).not.toBe('verified');
    expect(at("Sh'mini", '2SA6:1-6:19', SCHUBERT_QA4).level).not.toBe('verified');
  });
  // a floor, not an equality: main's index before b92 had 899, 505, 7482
  it('the front page count: at least 909 of 1075 readings verified, 512 by a capture of the reading itself, 7656 verses (after b92)', () => {
    const st = catalogueStats();
    expect(st.total).toBe(1075);
    expect(st.verified).toBeGreaterThanOrEqual(909);
    expect(st.byCapture).toBeGreaterThanOrEqual(512);
    expect(st.verses).toBeGreaterThanOrEqual(7656);
  });
});

// reference b93: the greedy verify plan, four whole readings (speak-b93), byte for byte (item 1 after three rules)
describe('the committed index on the b93 readings', () => {
  const IDEL = 'sephardic-moroccan-idelsohn', WEIS = 'ashkenazic-weisberg', KREI = 'ashkenazic-kreinces';
  /** the option of reading `row` named `key` or whose tabs read exactly `key`, its id and badge in `style` */
  const at = (row: string, key: string, style: string) => {
    const r = sedrot.find((x) => x.name === row)!;
    const i = r.options.findIndex((o) => o.name === key || o.parts.map((p) => p.raw).join(' ') === key);
    expect(i, `${row} ${key}`).toBeGreaterThanOrEqual(0);
    const id = encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i });
    return { id, ...badgeFor(index, id, optionRows(r.options[i]), style) };
  };
  const CASES = [
    ['b93-2', 'Emor', 'EZE44:15-44:31', CM, 'Emor~10', 17],
    ['b93-3', 'Pesach', '2KI23:1-23:9 2KI23:21-23:25', WEIS, 'Pesach~29', 14],
    ['b93-4', 'Nasso', 'JUD13:2-13:25', KREI, 'Nasso~11', 24],
  ] as const;
  for (const [k, row, key, style, id, m] of CASES) {
    it(`${k}: ${id} in ${style}: Verified by capture, ${m} of ${m}`, () => {
      expect(at(row, key, style)).toMatchObject({ id, level: 'verified', n: m, m, checked: true, by: 'capture' });
    });
  }
  it('b93-1: Sh\'mini "Shabbat" in Idelsohn: every verse by the capture (91 of 91; main had none in Idelsohn), and Triennial years 1, 2 and 3 (35, 41, 47)', () => {
    expect(index.readings["Sh'mini"].s[IDEL]).toBe(91);
    expect(index.readings["Sh'mini~2"].s[IDEL]).toBe(35);
    expect(index.readings["Sh'mini~4"].s[IDEL]).toBe(41);
    expect(index.readings["Sh'mini~6"].s[IDEL]).toBe(47);
  });
  // b148 captured Nasso~11 in Common Melody, so this red named Binder (uncaptured), and names Spiro since reference b216-4 captured it in
  // Binder (Spiro 0 of its 24 verses)
  it('red: a capture credits its own melody only (Emor~10 in Schubert, Nasso~11 in Spiro, Pesach~29 in Kreinces)', () => {
    expect(at('Emor', 'EZE44:15-44:31', SCHUBERT_QA4).level).not.toBe('verified');
    expect(at('Nasso', 'JUD13:2-13:25', 'ashkenazic-spiro').level).not.toBe('verified');
    expect(at('Pesach', '2KI23:1-23:9 2KI23:21-23:25', KREI).level).not.toBe('verified');
  });
  // a floor, not an equality: main's index before b93 had 909, 512, 7656
  it('the front page count: at least 916 of 1075 readings verified, 517 by a capture of the reading itself, 7786 verses (after b93)', () => {
    const st = catalogueStats();
    expect(st.total).toBe(1075);
    expect(st.verified).toBeGreaterThanOrEqual(916);
    expect(st.byCapture).toBeGreaterThanOrEqual(517);
    expect(st.verses).toBeGreaterThanOrEqual(7786);
  });
});

// reference b94: the greedy verify plan, four whole readings (speak-b94), byte for byte at the first run
describe('the committed index on the b94 readings', () => {
  const IDEL = 'sephardic-moroccan-idelsohn', GASTER = 'sephardic-moses-gaster-spanish-portuguese';
  /** the option of reading `row` named `key` or whose tabs read exactly `key`, its id and badge in `style` */
  const at = (row: string, key: string, style: string) => {
    const r = sedrot.find((x) => x.name === row)!;
    const i = r.options.findIndex((o) => o.name === key || o.parts.map((p) => p.raw).join(' ') === key);
    expect(i, `${row} ${key}`).toBeGreaterThanOrEqual(0);
    const id = encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i });
    return { id, ...badgeFor(index, id, optionRows(r.options[i]), style) };
  };
  const CASES = [
    ['b94-1', 'Vayeira', '2KI4:1-4:37', GASTER, 'Vayeira~10', 37],
    ['b94-2', 'Rosh Hashanah', 'JER31:1-31:19', CM, 'Rosh Hashanah~14', 19],
    ['b94-3', "B'shalach", 'JUD4:4-5:31', CM, "B'shalach~10", 52],
  ] as const;
  for (const [k, row, key, style, id, m] of CASES) {
    it(`${k}: ${id} in ${style}: Verified by capture, ${m} of ${m}`, () => {
      expect(at(row, key, style)).toMatchObject({ id, level: 'verified', n: m, m, checked: true, by: 'capture' });
    });
  }
  it('b94-1 and b94-3 unlock the shorter Sephardic haftarot: Vayeira~11 in Gaster (23), B\'shalach~11 in Common Melody (31)', () => {
    expect(index.readings['Vayeira~11'].s[GASTER]).toBe(23);
    expect(index.readings["B'shalach~11"].s[CM]).toBe(31);
  });
  it('b94-4: Chayei Sarah "Shabbat" in Idelsohn: every verse by the capture (105 of 105; main had none in Idelsohn), and Triennial years 1, 2 and 3 (29, 43, 33)', () => {
    expect(index.readings['Chayei Sarah'].s[IDEL]).toBe(105);
    expect(index.readings['Chayei Sarah~2'].s[IDEL]).toBe(29);
    expect(index.readings['Chayei Sarah~4'].s[IDEL]).toBe(43);
    expect(index.readings['Chayei Sarah~6'].s[IDEL]).toBe(33);
  });
  // (Vayeira~10 was red in Common Melody until reference b161 2 captured it whole in Common Melody: moved to Spiro)
  it('red: a capture credits its own melody only (Vayeira~10 in Spiro, Rosh Hashanah~14 in Schubert, B\'shalach~10 in Gaster)', () => {
    expect(at('Vayeira', '2KI4:1-4:37', 'ashkenazic-spiro').level).not.toBe('verified');
    expect(at('Rosh Hashanah', 'JER31:1-31:19', SCHUBERT_QA4).level).not.toBe('verified');
    expect(at("B'shalach", 'JUD4:4-5:31', GASTER).level).not.toBe('verified');
  });
  // a floor, not an equality: main's index before b94 had 916, 517, 7786
  it('the front page count: at least 925 of 1075 readings verified, 523 by a capture of the reading itself, 7957 verses (after b94)', () => {
    const st = catalogueStats();
    expect(st.total).toBe(1075);
    expect(st.verified).toBeGreaterThanOrEqual(925);
    expect(st.byCapture).toBeGreaterThanOrEqual(523);
    expect(st.verses).toBeGreaterThanOrEqual(7957);
  });
});

// reference b95: the greedy verify plan, three whole readings (speak-b95), byte for byte at the first run
describe('the committed index on the b95 readings', () => {
  const IDEL = 'sephardic-moroccan-idelsohn';
  /** the option of reading `row` named `key` or whose tabs read exactly `key`, its id and badge in `style` */
  const at = (row: string, key: string, style: string) => {
    const r = sedrot.find((x) => x.name === row)!;
    const i = r.options.findIndex((o) => o.name === key || o.parts.map((p) => p.raw).join(' ') === key);
    expect(i, `${row} ${key}`).toBeGreaterThanOrEqual(0);
    const id = encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i });
    return { id, ...badgeFor(index, id, optionRows(r.options[i]), style) };
  };
  it("b95-1: Va'etchanan~10 (Isa 40:1-26) in Common Melody: Verified by capture, 26 of 26 (main had no entry)", () => {
    expect(at("Va'etchanan", 'ISA40:1-40:26', CM)).toMatchObject({ id: "Va'etchanan~10", level: 'verified', n: 26, m: 26, checked: true, by: 'capture' });
  });
  it('b95-2: Korach "Shabbat" in Idelsohn: every verse (95 of 95; main had none in Idelsohn), Triennial years 1, 2 and 3 (50, 40, 36)', () => {
    expect(index.readings['Korach'].s[IDEL]).toBe(95);
    expect(index.readings['Korach~2'].s[IDEL]).toBe(50);
    expect(index.readings['Korach~4'].s[IDEL]).toBe(40);
    expect(index.readings['Korach~6'].s[IDEL]).toBe(36);
  });
  it('b95-3: Tzav "Shabbat" in Idelsohn: every verse (97 of 97; main had none in Idelsohn), Triennial years 1, 2 and 3 (33, 28, 36)', () => {
    expect(index.readings['Tzav'].s[IDEL]).toBe(97);
    expect(index.readings['Tzav~2'].s[IDEL]).toBe(33);
    expect(index.readings['Tzav~4'].s[IDEL]).toBe(28);
    expect(index.readings['Tzav~6'].s[IDEL]).toBe(36);
  });
  // Korach "Shabbat" became whole in Common Melody by b171's own capture (speak-b171 4): its red moved to Schubert, still uncaptured;
  // Tzav "Shabbat" became whole in Common Melody by reference b186's own capture (speak-b186 6): its red moved to Binder, and to Spiro when
  // reference b210-12 captured it in Binder
  it("red: a capture credits its own melody only (Va'etchanan~10 and Korach \"Shabbat\" in Schubert, Tzav \"Shabbat\" in Spiro)", () => {
    expect(at("Va'etchanan", 'ISA40:1-40:26', SCHUBERT_QA4).level).not.toBe('verified');
    expect(at('Korach', 'Shabbat', IDEL)).toMatchObject({ id: 'Korach', n: 95, m: 95 });
    expect(at('Tzav', 'Shabbat', IDEL)).toMatchObject({ id: 'Tzav', n: 97, m: 97 });
    expect(at('Korach', 'Shabbat', SCHUBERT_QA4).level).not.toBe('verified');
    expect(at('Tzav', 'Shabbat', 'ashkenazic-spiro').level).not.toBe('verified');
  });
  // a floor, not an equality: main's index before b95 had 925, 523, 7957
  it('the front page count: at least 934 of 1075 readings verified, 528 by a capture of the reading itself, 8151 verses (after b95)', () => {
    const st = catalogueStats();
    expect(st.total).toBe(1075);
    expect(st.verified).toBeGreaterThanOrEqual(934);
    expect(st.byCapture).toBeGreaterThanOrEqual(528);
    expect(st.verses).toBeGreaterThanOrEqual(8151);
  });
});

// reference b96: the greedy verify plan, seven whole readings (speak-b96); items 3, 4 and 5 byte for byte after R-LENT-SPLIT,
// R-LONG-SHEWA-CONJ and R-HIRIQ-VAV
describe('the committed index on the b96 readings', () => {
  const CHABAD = 'ashkenazic-chabad', ROSOWSKY = 'ashkenazic-rosowsky', SYRIAN = 'sephardic-syrian';
  /** the option of reading `row` whose tabs read exactly `raws`, its id and badge in `style` */
  const at = (row: string, raws: string, style: string) => {
    const r = sedrot.find((x) => x.name === row)!;
    const i = r.options.findIndex((o) => o.parts.map((p) => p.raw).join(' ') === raws);
    expect(i, `${row} ${raws}`).toBeGreaterThanOrEqual(0);
    const id = encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i });
    return { id, ...badgeFor(index, id, optionRows(r.options[i]), style) };
  };
  it.each([
    ["B'midbar", 'HOS2:1-2:22', CM, "B'midbar~11", 22],
    ['Pesach', 'ISA10:32-12:6', CHABAD, 'Pesach~36', 25],
    ["T'tzaveh", 'EZE43:10-43:27', CM, "T'tzaveh~10", 18],
    ['Ki Tavo', 'ISA60:1-60:22', CM, 'Ki Tavo~10', 22],
    ["T'rumah", '1KI5:26-6:13', CM, "T'rumah~16", 20],
    ['Mishpatim', 'JER34:8-34:22 JER33:25-33:26', ROSOWSKY, 'Mishpatim~14', 17],
  ] as const)('b96: %s %s: Verified by capture in its melody (main had no entry)', (row, raws, style, id, n) => {
    expect(at(row, raws, style)).toMatchObject({ id, level: 'verified', n, m: n, checked: true, by: 'capture' });
  });
  it('b96-6: Tehillim by Chapter 37 ("Tehillim by Chapter~36") is fully Verified by capture in Syrian, 40 of 40 (main had 39: 37:1 opens the call)', () => {
    expect(at('Tehillim by Chapter', 'PSA37:1-37:40', SYRIAN)).toMatchObject({ id: 'Tehillim by Chapter~36', level: 'verified', n: 40, m: 40, by: 'capture' });
  });
  // Pesach Day 8 (ISA10:32-12:6) was red in Common Melody until reference b146 captured it in Common Melody (speak-b146 2): then red in Binder,
  // and in Spiro since reference b217-8 captured it in Binder (Spiro 0 of its 25 verses)
  it('red: a capture credits its own melody only (each item in another melody is not Verified)', () => {
    expect(at("B'midbar", 'HOS2:1-2:22', CHABAD).level).not.toBe('verified');
    expect(at('Pesach', 'ISA10:32-12:6', 'ashkenazic-spiro').level).not.toBe('verified');
    expect(at('Ki Tavo', 'ISA60:1-60:22', SCHUBERT_QA4).level).not.toBe('verified');
    // Mishpatim's haftarah was red in Common Melody until reference b147 captured it in Common Melody (speak-b147 1): then red in Binder,
    // and in Spiro since reference b215-8 captured it in Binder (Spiro 0 of its 17 verses)
    expect(at('Mishpatim', 'JER34:8-34:22 JER33:25-33:26', 'ashkenazic-spiro').level).not.toBe('verified');
  });
  // a floor, not an equality: main's index before b96 had 934, 528, 8151
  it('the front page count: at least 941 of 1075 readings verified, 535 by a capture of the reading itself, 8274 verses (after b96)', () => {
    const st = catalogueStats();
    expect(st.total).toBe(1075);
    expect(st.verified).toBeGreaterThanOrEqual(941);
    expect(st.byCapture).toBeGreaterThanOrEqual(535);
    expect(st.verses).toBeGreaterThanOrEqual(8274);
  });
});

// reference b97: the greedy verify plan, two whole readings (speak-b97); Tol'dot byte for byte with b96's R-LONG-SHEWA-CONJ
describe('the committed index on the b97 readings', () => {
  const IDEL = 'sephardic-moroccan-idelsohn';
  /** the option of reading `row` named `key`, its id and badge in `style` */
  const at = (row: string, key: string, style: string) => {
    const r = sedrot.find((x) => x.name === row)!;
    const i = r.options.findIndex((o) => o.name === key);
    expect(i, `${row} ${key}`).toBeGreaterThanOrEqual(0);
    const id = encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i });
    return { id, ...badgeFor(index, id, optionRows(r.options[i]), style) };
  };
  it('b97-1: Tol\'dot "Shabbat" in Idelsohn: every verse (106 of 106; main had none in Idelsohn), Triennial years 1, 2 and 3 (38, 40, 28)', () => {
    expect(index.readings["Tol'dot"].s[IDEL]).toBe(106);
    expect(index.readings["Tol'dot~2"].s[IDEL]).toBe(38);
    expect(index.readings["Tol'dot~4"].s[IDEL]).toBe(40);
    expect(index.readings["Tol'dot~6"].s[IDEL]).toBe(28);
  });
  it('b97-2: T\'tzaveh "Shabbat" in Idelsohn: every verse (101 of 101; main had none in Idelsohn), Triennial years 1, 2 and 3 (32, 31, 38)', () => {
    expect(index.readings["T'tzaveh"].s[IDEL]).toBe(101);
    expect(index.readings["T'tzaveh~2"].s[IDEL]).toBe(32);
    expect(index.readings["T'tzaveh~4"].s[IDEL]).toBe(31);
    expect(index.readings["T'tzaveh~6"].s[IDEL]).toBe(38);
  });
  // Tol'dot and T'tzaveh "Shabbat" became whole in Common Melody by references b188 and b187 (speak-b188 1, speak-b187 3): their reds moved
  // to Binder, still uncaptured; Tol'dot's to Spiro when reference b208-12 captured it in Binder, T'tzaveh's when reference b210-6 did
  it('red: a capture credits its own melody only (Tol\'dot and T\'tzaveh "Shabbat" in Spiro)', () => {
    expect(at("Tol'dot", 'Shabbat', IDEL)).toMatchObject({ id: "Tol'dot", n: 106, m: 106 });
    expect(at("T'tzaveh", 'Shabbat', IDEL)).toMatchObject({ id: "T'tzaveh", n: 101, m: 101 });
    expect(at("Tol'dot", 'Shabbat', 'ashkenazic-spiro').level).not.toBe('verified');
    expect(at("T'tzaveh", 'Shabbat', 'ashkenazic-spiro').level).not.toBe('verified');
  });
  // a floor, not an equality: main's index before b97 (after b96) had 941, 535, 8274
  it('the front page count: at least 949 of 1075 readings verified, 539 by a capture of the reading itself, 8445 verses (after b97)', () => {
    const st = catalogueStats();
    expect(st.total).toBe(1075);
    expect(st.verified).toBeGreaterThanOrEqual(949);
    expect(st.byCapture).toBeGreaterThanOrEqual(539);
    expect(st.verses).toBeGreaterThanOrEqual(8445);
  });
});

// reference b100: the greedy verify plan, two whole readings (speak-b100), both byte for byte at the first run
describe('the committed index on the b100 readings', () => {
  const IDEL = 'sephardic-moroccan-idelsohn';
  /** the option of reading `row` named `key`, its id and badge in `style` */
  const at = (row: string, key: string, style: string) => {
    const r = sedrot.find((x) => x.name === row)!;
    const i = r.options.findIndex((o) => o.name === key);
    expect(i, `${row} ${key}`).toBeGreaterThanOrEqual(0);
    const id = encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i });
    return { id, ...badgeFor(index, id, optionRows(r.options[i]), style) };
  };
  it('b100-1: Sh\'lach "Shabbat" in Idelsohn: every verse (119 of 119; main had none in Idelsohn), Triennial years 1, 2 and 3 (40, 45, 34)', () => {
    expect(index.readings["Sh'lach"].s[IDEL]).toBe(119);
    expect(index.readings["Sh'lach~2"].s[IDEL]).toBe(40);
    expect(index.readings["Sh'lach~4"].s[IDEL]).toBe(45);
    expect(index.readings["Sh'lach~6"].s[IDEL]).toBe(34);
  });
  it('b100-2: Emor "Shabbat" in Idelsohn: every verse (124 of 124; main had 53), Triennial years 1, 2 and 3 (40, 39, 45)', () => {
    expect(index.readings.Emor.s[IDEL]).toBe(124);
    expect(index.readings['Emor~2'].s[IDEL]).toBe(40);
    expect(index.readings['Emor~4'].s[IDEL]).toBe(39);
    expect(index.readings['Emor~6'].s[IDEL]).toBe(45);
  });
  it('b100-1 at mark 0: Num 13:1 is the words of Exo 30:11, so Ki Tissa "Shabbat" gains that verse in Idelsohn (38 -> 39 of 139), not Verified', () => {
    expect(index.readings['Ki Tissa'].s[IDEL]).toBe(39);
    expect(at('Ki Tissa', 'Shabbat', IDEL).level).not.toBe('verified');
  });
  // Sh'lach and Emor "Shabbat" became whole in Common Melody by reference b189's own captures (speak-b189 1, 2): their reds moved to
  // Binder; Emor "Shabbat" then became whole in Binder by reference b199-14: both moved to Spiro (no plan phase targets it; neither has
  // a Spiro verse)
  it('red: a capture credits its own melody only (Sh\'lach and Emor "Shabbat" in Spiro)', () => {
    expect(at("Sh'lach", 'Shabbat', IDEL)).toMatchObject({ id: "Sh'lach", n: 119, m: 119 });
    expect(at('Emor', 'Shabbat', IDEL)).toMatchObject({ id: 'Emor', n: 124, m: 124 });
    expect(at("Sh'lach", 'Shabbat', 'ashkenazic-spiro').level).not.toBe('verified');
    expect(at('Emor', 'Shabbat', 'ashkenazic-spiro').level).not.toBe('verified');
  });
  // a floor, not an equality: main's index before b100 (after b97) had 949, 539, 8445
  it('the front page count: at least 957 of 1075 readings verified, 543 by a capture of the reading itself, 8543 verses (after b100)', () => {
    const st = catalogueStats();
    expect(st.total).toBe(1075);
    expect(st.verified).toBeGreaterThanOrEqual(957);
    expect(st.byCapture).toBeGreaterThanOrEqual(543);
    expect(st.verses).toBeGreaterThanOrEqual(8543);
  });
});

// reference b99: the greedy verify plan, four whole readings (speak-b99); Shoftim and Sh'mot byte for byte after
// R-MATER-VAV-BEFORE-VAV and R-SHEWA-DAGESH-ALEF
describe('the committed index on the b99 readings', () => {
  const IDEL = 'sephardic-moroccan-idelsohn';
  /** the option of reading `row` named `key`, its id and badge in `style` */
  const at = (row: string, key: string, style: string) => {
    const r = sedrot.find((x) => x.name === row)!;
    const i = r.options.findIndex((o) => o.name === key);
    expect(i, `${row} ${key}`).toBeGreaterThanOrEqual(0);
    const id = encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i });
    return { id, ...badgeFor(index, id, optionRows(r.options[i]), style) };
  };
  it('b99-1: D\'varim "Haftarah - Standard melody" in Common Melody: every verse (27 of 27; main had 26)', () => {
    expect(index.readings["D'varim~12"].s[CM]).toBe(27);
  });
  it('b99-2: Shoftim "Shabbat" in Idelsohn: every verse (97 of 97; main had none in Idelsohn), Triennial years 1, 2 and 3 (30, 30, 37)', () => {
    expect(index.readings.Shoftim.s[IDEL]).toBe(97);
    expect(index.readings['Shoftim~2'].s[IDEL]).toBe(30);
    expect(index.readings['Shoftim~4'].s[IDEL]).toBe(30);
    expect(index.readings['Shoftim~6'].s[IDEL]).toBe(37);
  });
  it('b99-3: Sh\'mot "Haftarah: Ashkenazim" in Common Melody: every verse (23 of 23; main had none)', () => {
    expect(index.readings["Sh'mot~10"].s[CM]).toBe(23);
  });
  it('b99-4: Sukkot "Haftarah: Sukkot Shabbat Chol Hamoed" in Common Melody: every verse (22 of 22; main had none)', () => {
    expect(index.readings['Sukkot~32'].s[CM]).toBe(22);
  });
  // Shoftim "Shabbat" became whole in Common Melody by reference b188's own capture (speak-b188 3): its red moved to Binder, and to Spiro
  // when reference b213-2 captured it in Binder
  it('red: a capture credits its own melody only (Shoftim "Shabbat" in Spiro)', () => {
    expect(at('Shoftim', 'Shabbat', IDEL)).toMatchObject({ id: 'Shoftim', n: 97, m: 97 });
    expect(at('Shoftim', 'Shabbat', 'ashkenazic-spiro').level).not.toBe('verified');
  });
  // a floor, not an equality: main's index before b99 (after b100) had 957, 543, 8543
  it('the front page count: at least 964 of 1075 readings verified, 548 by a capture of the reading itself, 8668 verses (after b99)', () => {
    const st = catalogueStats();
    expect(st.total).toBe(1075);
    expect(st.verified).toBeGreaterThanOrEqual(964);
    expect(st.byCapture).toBeGreaterThanOrEqual(548);
    expect(st.verses).toBeGreaterThanOrEqual(8668);
  });
});

// reference b102: the greedy verify plan, two whole readings (speak-b102), both byte for byte at the first run
describe('the committed index on the b102 readings', () => {
  const IDEL = 'sephardic-moroccan-idelsohn';
  /** the option of reading `row` named `key`, its id and badge in `style` */
  const at = (row: string, key: string, style: string) => {
    const r = sedrot.find((x) => x.name === row)!;
    const i = r.options.findIndex((o) => o.name === key);
    expect(i, `${row} ${key}`).toBeGreaterThanOrEqual(0);
    const id = encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i });
    return { id, ...badgeFor(index, id, optionRows(r.options[i]), style) };
  };
  it('b102-1: Bo "Shabbat" in Idelsohn: every verse (106 of 106; main had 51), Triennial years 1, 2 and 3 (32, 35, 39), Weekday 11', () => {
    expect(at('Bo', 'Shabbat', IDEL)).toMatchObject({ id: 'Bo', n: 106, m: 106, level: 'verified' });
    expect(at('Bo', 'Shabbat Triennial year 1', IDEL)).toMatchObject({ id: 'Bo~2', n: 32, m: 32, level: 'verified' });
    expect(at('Bo', 'Shabbat Triennial year 2', IDEL)).toMatchObject({ id: 'Bo~4', n: 35, m: 35, level: 'verified' });
    expect(at('Bo', 'Shabbat Triennial year 3', IDEL)).toMatchObject({ id: 'Bo~6', n: 39, m: 39, level: 'verified' });
    expect(at('Bo', 'Weekday', IDEL)).toMatchObject({ id: 'Bo~9', n: 11, m: 11, level: 'verified' });
    expect(at("Va'eira", 'Shabbat afternoon (Bo)', IDEL)).toMatchObject({ id: "Va'eira~8", n: 11, m: 11, level: 'verified' });
  });
  it('b102-1 at Exo 13:1-16: the Pesach intermediate days that read it become whole in Idelsohn (7 -> 23 of 23)', () => {
    for (const k of ['Diaspora - Intermed. Day 1 (except Shabbat)', 'Diaspora - Intermed. Day 2 (on Sunday)',
      'Israel - Intermed. Day 2 (except Shabbat)', 'Israel - Intermed. Day 3 (on Sunday)'])
      expect(at('Pesach', k, IDEL), k).toMatchObject({ n: 23, m: 23, level: 'verified' });
  });
  it('b102-2: Va\'etchanan "Shabbat Triennial year 2" in Common Melody: every verse (55 of 55; main had 51), year 3 too (66 of 66; main had 63)', () => {
    expect(at("Va'etchanan", 'Shabbat Triennial year 2', CM)).toMatchObject({ id: "Va'etchanan~4", n: 55, m: 55, level: 'verified' });
    expect(at("Va'etchanan", 'Shabbat Triennial year 3', CM)).toMatchObject({ id: "Va'etchanan~6", n: 66, m: 66, level: 'verified' });
  });
  // Va'etchanan year 2 in Idelsohn became whole with reference b121 3 (Va'etchanan "Shabbat" in Idelsohn); Casablanca stays the red.
  // Bo "Shabbat" became whole in Common Melody by reference b190's own capture (speak-b190 1): its red moved to Binder, and to Spiro when
  // reference b209-17 captured it in Binder
  // Va'etchanan "Shabbat" likewise by reference b193's own capture (speak-b193 3): its red moved to Binder, and to Spiro when reference
  // b212-10 captured it in Binder
  it('red: a capture credits its own melody only (Bo and Va\'etchanan "Shabbat" in Spiro, Va\'etchanan year 2 in Casablanca)', () => {
    expect(at('Bo', 'Shabbat', 'ashkenazic-spiro').level).not.toBe('verified');
    expect(at("Va'etchanan", 'Shabbat Triennial year 2', 'sephardic-moroccan-casablanca').level).not.toBe('verified');
    expect(at("Va'etchanan", 'Shabbat', 'ashkenazic-spiro').level).not.toBe('verified');
  });
  // a floor, not an equality: main's index before b102 (after b99/b100) had 964, 548, 8668
  it('the front page count: at least 970 of 1075 readings verified, 551 by a capture of the reading itself, 8697 verses (after b102)', () => {
    const st = catalogueStats();
    expect(st.total).toBe(1075);
    expect(st.verified).toBeGreaterThanOrEqual(970);
    expect(st.byCapture).toBeGreaterThanOrEqual(551);
    expect(st.verses).toBeGreaterThanOrEqual(8697);
  });
});

// reference b103: the greedy verify plan, three whole readings (speak-b103), all byte for byte at the first run
describe('the committed index on the b103 readings', () => {
  const IDEL = 'sephardic-moroccan-idelsohn', VOGEL = 'ashkenazic-eliot-vogel';
  /** the option of reading `row` named `key`, its id and badge in `style` */
  const at = (row: string, key: string, style: string) => {
    const r = sedrot.find((x) => x.name === row)!;
    const i = r.options.findIndex((o) => o.name === key);
    expect(i, `${row} ${key}`).toBeGreaterThanOrEqual(0);
    const id = encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i });
    return { id, ...badgeFor(index, id, optionRows(r.options[i]), style) };
  };
  it('b103-1: Lech L\'cha "Shabbat" in Idelsohn: every verse (126 of 126; main had none), Triennial years 1, 2 and 3 (38, 45, 43), Weekday 13', () => {
    expect(at("Lech L'cha", 'Shabbat', IDEL)).toMatchObject({ id: "Lech L'cha", n: 126, m: 126, level: 'verified' });
    expect(at("Lech L'cha", 'Shabbat Triennial year 1', IDEL)).toMatchObject({ id: "Lech L'cha~2", n: 38, m: 38, level: 'verified' });
    expect(at("Lech L'cha", 'Shabbat Triennial year 2', IDEL)).toMatchObject({ id: "Lech L'cha~4", n: 45, m: 45, level: 'verified' });
    expect(at("Lech L'cha", 'Shabbat Triennial year 3', IDEL)).toMatchObject({ id: "Lech L'cha~6", n: 43, m: 43, level: 'verified' });
    expect(at("Lech L'cha", 'Weekday', IDEL)).toMatchObject({ id: "Lech L'cha~9", n: 13, m: 13, level: 'verified' });
    expect(at('Noach', "Shabbat afternoon (Lech L'Cha)", IDEL)).toMatchObject({ id: 'Noach~8', n: 13, m: 13, level: 'verified' });
  });
  it('b103-2: the Vayikra haftarah in Eliot Vogel (31 of 31; main had none)', () => {
    expect(at('Vayikra', 'Haftarah', VOGEL)).toMatchObject({ id: 'Vayikra~14', n: 31, m: 31, level: 'verified' });
  });
  it('b103-3: the Sukkot Day 1 haftarah in Common Melody (21 of 21; main had none)', () => {
    expect(at('Sukkot', 'Sukkot Day 1', CM)).toMatchObject({ id: 'Sukkot~30', n: 21, m: 21, level: 'verified' });
  });
  // b148 captured the Vayikra haftarah in Common Melody, so that red names Binder (uncaptured); Lech L'cha "Shabbat" became whole in
  // Common Melody by reference b190's own capture (speak-b190 2): its red moved to Binder, and to Spiro when reference b208-1 captured it in Binder.
  // The Vayikra haftarah's red moved to Spiro too when reference b215-12 captured it in Binder (Spiro 0 of its 31 verses)
  it('red: a capture credits its own melody only (Lech L\'cha in Spiro, Vayikra haftarah in Spiro, Sukkot Day 1 in Vogel)', () => {
    expect(at("Lech L'cha", 'Shabbat', 'ashkenazic-spiro').level).not.toBe('verified');
    expect(at('Vayikra', 'Haftarah', 'ashkenazic-spiro').level).not.toBe('verified');
    expect(at('Sukkot', 'Sukkot Day 1', VOGEL).level).not.toBe('verified');
  });
  // a floor, not an equality: main's index before b103 (after b102) had 970, 551, 8697
  it('the front page count: at least 976 of 1075 readings verified, 555 by a capture of the reading itself, 8862 verses (after b103)', () => {
    const st = catalogueStats();
    expect(st.total).toBe(1075);
    expect(st.verified).toBeGreaterThanOrEqual(976);
    expect(st.byCapture).toBeGreaterThanOrEqual(555);
    expect(st.verses).toBeGreaterThanOrEqual(8862);
  });
});

// reference b101: the greedy verify plan, four whole readings (speak-b101); Ki Tavo year 1 byte for byte after R-EOA-KQ-BACK
describe('the committed index on the b101 readings', () => {
  const AVERY = 'ashkenazic-avery-binder', MOD2 = 'ashkenazic-binder-mod-2';
  /** the option of reading `row` named `key`, its id and badge in `style` */
  const at = (row: string, key: string, style: string) => {
    const r = sedrot.find((x) => x.name === row)!;
    const i = r.options.findIndex((o) => o.name === key);
    expect(i, `${row} ${key}`).toBeGreaterThanOrEqual(0);
    const id = encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i });
    return { id, ...badgeFor(index, id, optionRows(r.options[i]), style) };
  };
  it('b101-1: Tol\'dot "Haftarah" in Common Melody: every verse (21 of 21; main had none)', () => {
    expect(index.readings["Tol'dot~10"].s[CM]).toBe(21);
  });
  it('b101-2: Ki Tavo "Shabbat Triennial year 1" in Avery/Binder: every verse (29 of 29; main had none in Avery/Binder)', () => {
    expect(index.readings['Ki Tavo~2'].s[AVERY]).toBe(29);
    expect(at('Ki Tavo', 'Shabbat Triennial year 1', AVERY)).toMatchObject({ id: 'Ki Tavo~2', level: 'verified', n: 29, m: 29, by: 'capture' });
  });
  it('b101-3: D\'varim "Haftarah - Eichah Melody" in Common Melody: every verse (27 of 27; main had 26)', () => {
    expect(index.readings["D'varim~11"].s[CM]).toBe(27);
  });
  it('b101-4: Ki Tavo "Shabbat Triennial year 2" in Binder Mod 2: every verse (40 of 40; main had none in Binder Mod 2)', () => {
    expect(index.readings['Ki Tavo~4'].s[MOD2]).toBe(40);
    expect(at('Ki Tavo', 'Shabbat Triennial year 2', MOD2)).toMatchObject({ id: 'Ki Tavo~4', level: 'verified', n: 40, m: 40, by: 'capture' });
  });
  // (year 2 in Avery/Binder was this red's second case until reference b106a captured exactly that: now N. Schwartz, 4 of 40)
  // (year 1 in Common Melody was this red's first case until reference b162 captured exactly that: now N. Schwartz, 14 of 29)
  it('red: a capture credits its own melody only (Ki Tavo year 1 and year 2 in N. Schwartz: not verified)', () => {
    expect(at('Ki Tavo', 'Shabbat Triennial year 1', 'ashkenazic-n-schwartz').level).not.toBe('verified');
    expect(at('Ki Tavo', 'Shabbat Triennial year 2', 'ashkenazic-n-schwartz').level).not.toBe('verified');
  });
  // a floor, not an equality: main's index before b101 (after b103) had 976, 555, 8862
  it('the front page count: at least 980 of 1075 readings verified, 559 by a capture of the reading itself, 8904 verses (after b101)', () => {
    const st = catalogueStats();
    expect(st.total).toBe(1075);
    expect(st.verified).toBeGreaterThanOrEqual(980);
    expect(st.byCapture).toBeGreaterThanOrEqual(559);
    expect(st.verses).toBeGreaterThanOrEqual(8904);
  });
});

// reference b98: the greedy verify plan, four whole readings (speak-b98); item 1 byte for byte after R-PREPOS-75
describe('the committed index on the b98 readings', () => {
  const IDEL = 'sephardic-moroccan-idelsohn', PROPIS = 'ashkenazic-propis';
  /** the option of reading `row` named `key` or whose tabs read exactly `key`, its id and badge in `style` */
  const at = (row: string, key: string, style: string) => {
    const r = sedrot.find((x) => x.name === row)!;
    const i = r.options.findIndex((o) => o.name === key || o.parts.map((p) => p.raw).join(' ') === key);
    expect(i, `${row} ${key}`).toBeGreaterThanOrEqual(0);
    const id = encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i });
    return { id, ...badgeFor(index, id, optionRows(r.options[i]), style) };
  };
  it('b98-1: Vayigash "Shabbat" in Idelsohn: Verified by capture, 106 of 106 (main had none in Idelsohn); Triennial years 1, 2 and 3 (44, 28, 34)', () => {
    expect(at('Vayigash', 'Shabbat', IDEL)).toMatchObject({ id: 'Vayigash', level: 'verified', n: 106, m: 106, checked: true, by: 'capture' });
    expect(index.readings['Vayigash~2'].s[IDEL]).toBe(44);
    expect(index.readings['Vayigash~4'].s[IDEL]).toBe(28);
    expect(index.readings['Vayigash~6'].s[IDEL]).toBe(34);
  });
  it.each([
    ['Pesach', 'JOS3:5-3:7 JOS5:2-5:15 JOS6:1-6:1 JOS6:27-6:27', PROPIS, 'Pesach~28', 19],
    ['Shoftim', 'ISA51:12-52:12', PROPIS, 'Shoftim~10', 24],
    ['Ki Teitzei', 'Shabbat Triennial year 2', SCHUBERT_QA4, 'Ki Teitzei~4', 32],
  ] as const)('b98: %s %s: Verified by capture in its melody (main had no entry)', (row, raws, style, id, n) => {
    expect(at(row, raws, style)).toMatchObject({ id, level: 'verified', n, m: n, checked: true, by: 'capture' });
  });
  // Pesach Day 1's and Shoftim's haftarot were red in Common Melody until reference b146 captured both in Common Melody (speak-b146 7, 6):
  // now red in Binder; Ki Teitzei year 2 likewise until reference b153 (speak-b153 3): now red in Binder; Vayigash "Shabbat" likewise until
  // reference b188 (speak-b188 2): now red in Binder, and in Spiro since reference b209-5 captured it in Binder; Ki Teitzei year 2 in Spiro since
  // reference b213-7 captured it in Binder; Shoftim's haftarah in Spiro since reference b216-13 captured it in Binder (Spiro 0 of its 24 verses); Pesach
  // Day 1's haftarah in Spiro since reference b217-6 captured it in Binder (Spiro 0 of its 19 verses)
  it('red: a capture credits its own melody only (Pesach Day 1\'s and Shoftim\'s haftarot, Vayigash "Shabbat" and Ki Teitzei year 2 in Spiro, are not Verified)', () => {
    expect(at('Vayigash', 'Shabbat', 'ashkenazic-spiro').level).not.toBe('verified');
    expect(at('Pesach', 'JOS3:5-3:7 JOS5:2-5:15 JOS6:1-6:1 JOS6:27-6:27', 'ashkenazic-spiro').level).not.toBe('verified');
    expect(at('Shoftim', 'ISA51:12-52:12', 'ashkenazic-spiro').level).not.toBe('verified');
    expect(at('Ki Teitzei', 'Shabbat Triennial year 2', 'ashkenazic-spiro').level).not.toBe('verified');
  });
  // a floor, not an equality: main's index before b98 (after b101) had 980, 559, 8904
  it('the front page count: at least 987 of 1075 readings verified, 564 by a capture of the reading itself, 9070 verses (after b98)', () => {
    const st = catalogueStats();
    expect(st.total).toBe(1075);
    expect(st.verified).toBeGreaterThanOrEqual(987);
    expect(st.byCapture).toBeGreaterThanOrEqual(564);
    expect(st.verses).toBeGreaterThanOrEqual(9070);
  });
});

// reference b104: the greedy verify plan, four whole readings (speak-b104); item 2 byte for byte after R-SHEWA-ALEF-CLOSED
describe('the committed index on the b104 readings', () => {
  const HALAB = 'sephardic-syrian-halab-aleppo', SPIRO = 'ashkenazic-spiro';
  /** the option of reading `row` named `key`, its id and badge in `style` */
  const at = (row: string, key: string, style: string) => {
    const r = sedrot.find((x) => x.name === row)!;
    const i = r.options.findIndex((o) => o.name === key);
    expect(i, `${row} ${key}`).toBeGreaterThanOrEqual(0);
    const id = encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i });
    return { id, ...badgeFor(index, id, optionRows(r.options[i]), style) };
  };
  it('b104-1: the Chayei Sarah haftarah in Halab (Aleppo): every verse (31; main had none)', () => {
    expect(index.readings['Chayei Sarah~10'].s[HALAB]).toBe(31);
  });
  it('b104-2: Ki Teitzei "Shabbat Triennial year 3" in Common Melody: every verse (28 of 28; main had none), the Zachor maftirs too', () => {
    expect(index.readings['Ki Teitzei~6'].s[CM]).toBe(28);
    expect(at('Ki Teitzei', 'Shabbat Triennial year 3', CM)).toMatchObject({ id: 'Ki Teitzei~6', level: 'verified', n: 28, m: 28, by: 'capture' });
    // the annual Shabbat line gains Deu 24:14-25:19 (main had 10): 32 then; a floor since b153 (its Triennial year 2 capture adds
    // Deu 23:8-24:13 here: 60)
    expect(index.readings['Ki Teitzei'].s[CM]).toBeGreaterThanOrEqual(32);
    // Shabbat Zachor's Maftir Deu 25:17-19 with T'tzaveh (main had none): 15 then; a floor since b151 (its Triennial year 2
    // capture adds Exo 28:31-29:18 here: 41)
    expect(index.readings["T'tzaveh~0~m11"].s[CM]).toBeGreaterThanOrEqual(15);
  });
  it('b104-3: B\'reisheet "Haftarah: Most Ashkenazim" in Common Melody: every verse (31; main had none)', () => {
    expect(index.readings["B'reisheet~11"].s[CM]).toBe(31);
  });
  it('b104-4: Eichah in Spiro, all three lines that read it: 154 verses each (main had 44)', () => {
    for (const id of ["Tisha B'Av~6", 'Megillot~4', 'Megillat Eichah (Lamentations)']) expect(index.readings[id].s[SPIRO], id).toBe(154);
  });
  // the Chayei Sarah haftarah was red in Common Melody until reference b153 captured it there (speak-b153 4): now red in Spiro
  it('red: a capture credits its own melody only (Ki Teitzei year 3 in Chabad, Chayei Sarah haftarah in Spiro: not verified)', () => {
    expect(at('Ki Teitzei', 'Shabbat Triennial year 3', 'ashkenazic-chabad').level).not.toBe('verified');
    expect(index.readings['Chayei Sarah~10']?.s[SPIRO] ?? 0).toBeLessThan(31);
  });
  it('b106a: Ki Tavo year 1 in Binder Mod 2 (29 of 29) and year 2 in Avery/Binder (40 of 40): each line now whole in both melodies', () => {
    expect(at('Ki Tavo', 'Shabbat Triennial year 1', 'ashkenazic-binder-mod-2')).toMatchObject({ id: 'Ki Tavo~2', level: 'verified', n: 29, m: 29 });
    expect(at('Ki Tavo', 'Shabbat Triennial year 2', 'ashkenazic-avery-binder')).toMatchObject({ id: 'Ki Tavo~4', level: 'verified', n: 40, m: 40 });
  });
  // a floor, not an equality: main's index before b104 (after b98) had 987, 564, 9070
  it('the front page count: at least 993 of 1075 readings verified, 570 by a capture of the reading itself, 9253 verses (after b104)', () => {
    const st = catalogueStats();
    expect(st.total).toBe(1075);
    expect(st.verified).toBeGreaterThanOrEqual(993);
    expect(st.byCapture).toBeGreaterThanOrEqual(570);
    expect(st.verses).toBeGreaterThanOrEqual(9253);
  });
});

// reference b108: the greedy verify plan, three whole readings (speak-b108), all byte for byte at the first run
describe('the committed index on the b108 readings', () => {
  const BINDER = 'ashkenazic-binder', IDELSOHN = 'sephardic-moroccan-idelsohn';
  /** the option of reading `row` named `key`, its id and badge in `style` */
  const at = (row: string, key: string, style: string) => {
    const r = sedrot.find((x) => x.name === row)!;
    const i = r.options.findIndex((o) => o.name === key);
    expect(i, `${row} ${key}`).toBeGreaterThanOrEqual(0);
    const id = encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i });
    return { id, ...badgeFor(index, id, optionRows(r.options[i]), style) };
  };
  it('b108-1: R\'eh "Shabbat Triennial year 1" in Binder: every verse (35 of 35; main had none)', () => {
    expect(at("R'eh", 'Shabbat Triennial year 1', BINDER)).toMatchObject({ id: "R'eh~2", level: 'verified', n: 35, m: 35, by: 'capture' });
    // the annual Shabbat line gained Deu 11:26-12:28 (main had none): 30; reference b198-14 (Shavuot Day 2 in Binder, Deu 14:22-16:17)
    // adds its verses: 74 after b197/b198; reference b204-9 captured R'eh's Shabbat whole in Binder: 126 of 126 after b204
    expect(index.readings["R'eh"].s[BINDER]).toBe(126);
  });
  it('b108-2: the Korach haftarah in Common Melody: every verse (24; main had none)', () => {
    expect(index.readings['Korach~10'].s[CM]).toBe(24);
  });
  it('b108-3: B\'midbar "Shabbat" in Moroccan (Idelsohn): every verse (159 of 159; main had none), Triennial years 1-3 too', () => {
    expect(at("B'midbar", 'Shabbat', IDELSOHN)).toMatchObject({ id: "B'midbar", level: 'verified', n: 159, m: 159, by: 'capture' });
    for (const [id, n] of [["B'midbar~2", 54], ["B'midbar~4", 47], ["B'midbar~6", 58]] as const) expect(index.readings[id].s[IDELSOHN], id).toBe(n);
  });
  // R'eh year 1 moved from Common Melody to Spiro at b172 (which captured it whole in Common Melody)
  // B'midbar "Shabbat" became whole in Common Melody by reference b193's own capture (speak-b193 1): its red moved to Binder, and to Spiro
  // when reference b211-3 captured it in Binder
  it('red: a capture credits its own melody only (R\'eh year 1 and B\'midbar "Shabbat" in Spiro: not verified)', () => {
    expect(at("R'eh", 'Shabbat Triennial year 1', 'ashkenazic-spiro').level).not.toBe('verified');
    expect(at("B'midbar", 'Shabbat', 'ashkenazic-spiro').level).not.toBe('verified');
  });
  // a floor, not an equality: main's index before b108 (after b104) had 993, 570, 9253
  it('the front page count: at least 999 of 1075 readings verified, 574 by a capture of the reading itself, 9438 verses (after b108)', () => {
    const st = catalogueStats();
    expect(st.total).toBe(1075);
    expect(st.verified).toBeGreaterThanOrEqual(999);
    expect(st.byCapture).toBeGreaterThanOrEqual(574);
    expect(st.verses).toBeGreaterThanOrEqual(9438);
  });
});

// reference b105: the greedy verify plan, three whole readings (speak-b105); item 2 byte for byte after R-QAMATS-SHEWA-W8
describe('the committed index on the b105 readings', () => {
  const IDEL = 'sephardic-moroccan-idelsohn', SPIRO = 'ashkenazic-spiro';
  /** the option of reading `row` named `key`, its id and badge in `style` */
  const at = (row: string, key: string, style: string) => {
    const r = sedrot.find((x) => x.name === row)!;
    const i = r.options.findIndex((o) => o.name === key);
    expect(i, `${row} ${key}`).toBeGreaterThanOrEqual(0);
    const id = encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i });
    return { id, ...badgeFor(index, id, optionRows(r.options[i]), style) };
  };
  it('b105-1: the Va\'eira haftarah in Common Melody: every verse (23; main had none)', () => {
    expect(index.readings["Va'eira~10"].s[CM]).toBe(23);
  });
  it('b105-2: Shir HaShirim in Spiro, all three lines that read it: 117 verses each (main had 16)', () => {
    for (const id of ['Pesach~40', 'Megillot~2', 'Megillat Shir HaShirim (Song of Songs)']) expect(index.readings[id].s[SPIRO], id).toBe(117);
  });
  it('b105-3: Va\'eira "Shabbat" in Idelsohn: every verse (121; main had none), Triennial years 1, 2 and 3 (36, 37, 48)', () => {
    expect(at("Va'eira", 'Shabbat', IDEL)).toMatchObject({ id: "Va'eira", n: 121, m: 121, level: 'verified' });
    expect(at("Va'eira", 'Shabbat Triennial year 1', IDEL)).toMatchObject({ id: "Va'eira~2", n: 36, m: 36, level: 'verified' });
    expect(at("Va'eira", 'Shabbat Triennial year 2', IDEL)).toMatchObject({ id: "Va'eira~4", n: 37, m: 37, level: 'verified' });
    expect(at("Va'eira", 'Shabbat Triennial year 3', IDEL)).toMatchObject({ id: "Va'eira~6", n: 48, m: 48, level: 'verified' });
  });
  // Va'eira "Shabbat" became whole in Common Melody by reference b191's own capture (speak-b191 1): its red moved to Binder, and to Spiro
  // when reference b209-14 captured it in Binder
  it('red: a capture credits its own melody only (Va\'eira Shabbat in Spiro, Shir HaShirim in Rosowsky/JTS: not whole)', () => {
    expect(at("Va'eira", 'Shabbat', 'ashkenazic-spiro').level).not.toBe('verified');
    expect(index.readings['Pesach~40'].s['ashkenazic-rosowsky-jts'] ?? 0).toBeLessThan(117);
  });
  // a floor, not an equality: main's index before b105 (after b108) had 999, 574, 9438
  it('the front page count: at least 1007 of 1075 readings verified, 580 by a capture of the reading itself, 9671 verses (after b105)', () => {
    const st = catalogueStats();
    expect(st.total).toBe(1075);
    expect(st.verified).toBeGreaterThanOrEqual(1007);
    expect(st.byCapture).toBeGreaterThanOrEqual(580);
    expect(st.verses).toBeGreaterThanOrEqual(9671);
  });
});

// reference b107: the greedy verify plan, three whole readings (speak-b107), all byte for byte at the first run
describe('the committed index on the b107 readings', () => {
  const IDEL = 'sephardic-moroccan-idelsohn';
  /** the option of reading `row` named `key`, its id and badge in `style` */
  const at = (row: string, key: string, style: string) => {
    const r = sedrot.find((x) => x.name === row)!;
    const i = r.options.findIndex((o) => o.name === key);
    expect(i, `${row} ${key}`).toBeGreaterThanOrEqual(0);
    const id = encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i });
    return { id, ...badgeFor(index, id, optionRows(r.options[i]), style) };
  };
  it('b107-1: the Sh\'lach haftarah in Common Melody: every verse (24; main had none)', () => {
    expect(index.readings["Sh'lach~10"].s[CM]).toBe(24);
  });
  it('b107-2: the Shavuot "Haftarah Day 1" in Common Melody: every verse (29; main had none)', () => {
    expect(index.readings['Shavuot~6'].s[CM]).toBe(29);
  });
  it('b107-3: Noach "Shabbat" in Idelsohn: every verse (153; main had none), Triennial years 1, 2 and 3 (52, 69, 32)', () => {
    expect(at('Noach', 'Shabbat', IDEL)).toMatchObject({ id: 'Noach', n: 153, m: 153, level: 'verified' });
    expect(at('Noach', 'Shabbat Triennial year 1', IDEL)).toMatchObject({ id: 'Noach~2', n: 52, m: 52, level: 'verified' });
    expect(at('Noach', 'Shabbat Triennial year 2', IDEL)).toMatchObject({ id: 'Noach~4', n: 69, m: 69, level: 'verified' });
    expect(at('Noach', 'Shabbat Triennial year 3', IDEL)).toMatchObject({ id: 'Noach~6', n: 32, m: 32, level: 'verified' });
  });
  // Noach "Shabbat" became whole in Common Melody by reference b192's own capture (speak-b192 1): its red moved to Binder, and to Spiro
  // when reference b207-15 captured it in Binder
  it('red: a capture credits its own melody only (Noach "Shabbat" in Spiro, the Sh\'lach haftarah in Eliot Vogel: not whole)', () => {
    expect(at('Noach', 'Shabbat', 'ashkenazic-spiro').level).not.toBe('verified');
    expect(index.readings["Sh'lach~10"]?.s['ashkenazic-eliot-vogel'] ?? 0).toBeLessThan(24);
  });
  // a floor, not an equality: main's index before b107 (after b105) had 1007, 580, 9671
  it('the front page count: at least 1013 of 1075 readings verified, 584 by a capture of the reading itself, 9862 verses (after b107)', () => {
    const st = catalogueStats();
    expect(st.total).toBe(1075);
    expect(st.verified).toBeGreaterThanOrEqual(1013);
    expect(st.byCapture).toBeGreaterThanOrEqual(584);
    expect(st.verses).toBeGreaterThanOrEqual(9862);
  });
});

// reference b109: the greedy verify plan, two whole readings in Moroccan (Idelsohn) (speak-b109); item 1 after R-EXTRA-A11
describe('the committed index on the b109 readings', () => {
  const IDEL = 'sephardic-moroccan-idelsohn';
  /** the option of reading `row` named `key`, its id and badge in `style` */
  const at = (row: string, key: string, style: string) => {
    const r = sedrot.find((x) => x.name === row)!;
    const i = r.options.findIndex((o) => o.name === key);
    expect(i, `${row} ${key}`).toBeGreaterThanOrEqual(0);
    const id = encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i });
    return { id, ...badgeFor(index, id, optionRows(r.options[i]), style) };
  };
  // Since reference b180 (R-INVNUN-LEAD) year 3 is 52 of 53: it opens the call at Num 10:35, whose inverted nun is sung there,
  // and b109-1 sings 10:35 mid-call (no nun), so it no longer stands for that verse
  it('b109-1: B\'ha\'alotcha "Shabbat" in Idelsohn: every verse, Num 11:26 included (136; main had 1), Triennial years 1 and 2 (40, 43), year 3 all but Num 10:35 (52 of 53)', () => {
    expect(at("B'ha'alotcha", 'Shabbat', IDEL)).toMatchObject({ id: "B'ha'alotcha", n: 136, m: 136, level: 'verified' });
    expect(at("B'ha'alotcha", 'Shabbat Triennial year 1', IDEL)).toMatchObject({ id: "B'ha'alotcha~2", n: 40, m: 40, level: 'verified' });
    expect(at("B'ha'alotcha", 'Shabbat Triennial year 2', IDEL)).toMatchObject({ id: "B'ha'alotcha~4", n: 43, m: 43, level: 'verified' });
    expect(at("B'ha'alotcha", 'Shabbat Triennial year 3', IDEL)).toMatchObject({ id: "B'ha'alotcha~6", n: 52, m: 53, level: 'partial' });
  });
  it('b109-2: Eikev "Shabbat" in Idelsohn: every verse (111; main had none), Triennial years 1, 2 and 3 (38, 37, 36)', () => {
    expect(at('Eikev', 'Shabbat', IDEL)).toMatchObject({ id: 'Eikev', n: 111, m: 111, level: 'verified' });
    expect(at('Eikev', 'Shabbat Triennial year 1', IDEL)).toMatchObject({ id: 'Eikev~2', n: 38, m: 38, level: 'verified' });
    expect(at('Eikev', 'Shabbat Triennial year 2', IDEL)).toMatchObject({ id: 'Eikev~4', n: 37, m: 37, level: 'verified' });
    expect(at('Eikev', 'Shabbat Triennial year 3', IDEL)).toMatchObject({ id: 'Eikev~6', n: 36, m: 36, level: 'verified' });
  });
  // B'ha'alotcha and Eikev "Shabbat" became whole in Common Melody by reference b192's own captures (speak-b192 3, 2): their reds moved to
  // Binder, still uncaptured (B'ha'alotcha 53 of 136 there); B'ha'alotcha's to Spiro when reference b211-8 captured it in Binder, Eikev's
  // when reference b212-13 did
  it('red: a capture credits its own melody only (B\'ha\'alotcha and Eikev "Shabbat" in Spiro: not whole)', () => {
    expect(at("B'ha'alotcha", 'Shabbat', 'ashkenazic-spiro').level).not.toBe('verified');
    expect(at('Eikev', 'Shabbat', 'ashkenazic-spiro').level).not.toBe('verified');
  });
  // a floor, not an equality: main's index before b109 (after b107) had 1013, 584, 9862
  it('the front page count: at least 1021 of 1075 readings verified, 588 by a capture of the reading itself, 9981 verses (after b109)', () => {
    const st = catalogueStats();
    expect(st.total).toBe(1075);
    expect(st.verified).toBeGreaterThanOrEqual(1021);
    expect(st.byCapture).toBeGreaterThanOrEqual(588);
    expect(st.verses).toBeGreaterThanOrEqual(9981);
  });
});

// reference b110: the greedy verify plan, two whole readings (speak-b110), both byte for byte at the first run
describe('the committed index on the b110 readings', () => {
  const IDEL = 'sephardic-moroccan-idelsohn', WEIS = 'ashkenazic-weisberg';
  /** the option of reading `row` named `key`, its id and badge in `style` */
  const at = (row: string, key: string, style: string) => {
    const r = sedrot.find((x) => x.name === row)!;
    const i = r.options.findIndex((o) => o.name === key);
    expect(i, `${row} ${key}`).toBeGreaterThanOrEqual(0);
    const id = encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i });
    return { id, ...badgeFor(index, id, optionRows(r.options[i]), style) };
  };
  it('b110-1: the Tisha B\'Av Shacharit haftarah, "Eichah Melody" line, in Weisberg: every verse (34; main had none)', () => {
    expect(at("Tisha B'Av", "Haftarat Tisha B'Av-Shacharit-Eichah Melody", WEIS)).toMatchObject({ id: "Tisha B'Av~3", n: 34, m: 34, level: 'verified' });
    // its last two verses (Jer 9:22-23, sung in Weisberg itself) also count for the "Standard Melody" line
    expect(index.readings["Tisha B'Av~2"].s[WEIS]).toBe(2);
  });
  it('b110-2: Vayishlach "Shabbat" in Idelsohn: every verse (153; main had none), Triennial years 1, 2 and 3 (50, 46, 57)', () => {
    expect(at('Vayishlach', 'Shabbat', IDEL)).toMatchObject({ id: 'Vayishlach', n: 153, m: 153, level: 'verified' });
    for (const [id, n] of [['Vayishlach~2', 50], ['Vayishlach~4', 46], ['Vayishlach~6', 57]] as const) expect(index.readings[id].s[IDEL], id).toBe(n);
  });
  // (the Eichah-melody line was red in Common Melody until reference b157 1 captured it whole in Common Melody: moved to Spiro)
  // (Vayishlach "Shabbat" became whole in Common Melody by reference b193's own capture (speak-b193 2): its red moved to Binder, and to Spiro
  // when reference b209-2 captured it in Binder)
  it('red: a capture credits its own melody only (the Eichah-melody line in Spiro, Vayishlach Shabbat in Spiro: not whole)', () => {
    expect(at("Tisha B'Av", "Haftarat Tisha B'Av-Shacharit-Eichah Melody", 'ashkenazic-spiro').level).not.toBe('verified');
    expect(at('Vayishlach', 'Shabbat', 'ashkenazic-spiro').level).not.toBe('verified');
  });
  // a floor, not an equality: main's index before b110 (after b109) had 1021, 588, 9981
  it('the front page count: at least 1026 of 1075 readings verified, 591 by a capture of the reading itself, 10010 verses (after b110)', () => {
    const st = catalogueStats();
    expect(st.total).toBe(1075);
    expect(st.verified).toBeGreaterThanOrEqual(1026);
    expect(st.byCapture).toBeGreaterThanOrEqual(591);
    expect(st.verses).toBeGreaterThanOrEqual(10010);
  });
});

// reference b106: the greedy verify plan, four whole readings (speak-b106); items 1, 2 and 4 byte for byte, item 3 (Tazria
// haftarah) after R-NAME-PREFIX-MAQAF (2Ki 5:17) and, since reference b111c, R-KETIV-MAQAF-LEAD (2Ki 5:18's ketiv with no
// qere, tt-1t1x: was the reading's known diff)
describe('the committed index on the b106 readings', () => {
  const IDEL = 'sephardic-moroccan-idelsohn', SPIRO = 'ashkenazic-spiro';
  /** the option of reading `row` named `key`, its id and badge in `style` */
  const at = (row: string, key: string, style: string) => {
    const r = sedrot.find((x) => x.name === row)!;
    const i = r.options.findIndex((o) => o.name === key);
    expect(i, `${row} ${key}`).toBeGreaterThanOrEqual(0);
    const id = encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i });
    return { id, ...badgeFor(index, id, optionRows(r.options[i]), style) };
  };
  it('b106-1: the Eikev haftarah in Common Melody: every verse (27; main had none)', () => {
    expect(at('Eikev', 'Haftarah', CM)).toMatchObject({ id: 'Eikev~10', n: 27, m: 27, level: 'verified' });
  });
  it('b106-2: the Chukkat haftarah in Spiro: every verse (33; main had none)', () => {
    expect(at('Chukkat', 'Haftarah', SPIRO)).toMatchObject({ n: 33, m: 33, level: 'verified' });
  });
  it('b106-3: the Tazria haftarah in Common Melody: every verse (22; 20 while 2Ki 5:18 was a known diff, tt-1t1x)', () => {
    expect(at('Tazria', 'Haftarah', CM)).toMatchObject({ id: 'Tazria~20', n: 22, m: 22, level: 'verified' });
  });
  // a floor, not an equality: main's index before R-KETIV-MAQAF-LEAD (after b111) had 1039, 600, 10325
  it('the front page count: at least 1040 of 1075 readings verified, 601 by a capture of the reading itself, 10327 verses (after b111c)', () => {
    const st = catalogueStats();
    expect(st.verified).toBeGreaterThanOrEqual(1040);
    expect(st.byCapture).toBeGreaterThanOrEqual(601);
    expect(st.verses).toBeGreaterThanOrEqual(10327);
  });
  it('b106-4: Sh\'mot "Shabbat" in Idelsohn: every verse (124; main had none), Triennial years 1, 2 and 3 (47, 39, 38)', () => {
    expect(at("Sh'mot", 'Shabbat', IDEL)).toMatchObject({ id: "Sh'mot", n: 124, m: 124, level: 'verified' });
    for (const [id, n] of [["Sh'mot~2", 47], ["Sh'mot~4", 39], ["Sh'mot~6", 38]] as const) expect(index.readings[id].s[IDEL], id).toBe(n);
  });
  // Sh'mot "Shabbat" became whole in Common Melody by reference b191's own capture (speak-b191 2): its red moved to Binder, and to Spiro
  // (16 of 124 verses there) when reference b209-11 captured it in Binder
  it('red: a capture credits its own melody only (the Eikev haftarah in Spiro, Sh\'mot Shabbat in Spiro: not whole)', () => {
    expect(at('Eikev', 'Haftarah', SPIRO).level).not.toBe('verified');
    expect(at("Sh'mot", 'Shabbat', SPIRO).level).not.toBe('verified');
  });
  // a floor, not an equality: main's index before b106 (after b110) had 1026, 591, 10010
  it('the front page count: at least 1032 of 1075 readings verified, 595 by a capture of the reading itself, 10197 verses (after b106)', () => {
    const st = catalogueStats();
    expect(st.total).toBe(1075);
    expect(st.verified).toBeGreaterThanOrEqual(1032);
    expect(st.byCapture).toBeGreaterThanOrEqual(595);
    expect(st.verses).toBeGreaterThanOrEqual(10197);
  });
});

// reference b112 + b111b: Nasso "Shabbat" whole in Idelsohn; Num 11:26 alone in Casablanca (speak-b112), both byte for byte
describe('the committed index on the b112 and b111b readings', () => {
  const IDEL = 'sephardic-moroccan-idelsohn', CASA = 'sephardic-moroccan-casablanca';
  /** the option of reading `row` named `key`, its id and badge in `style` */
  const at = (row: string, key: string, style: string) => {
    const r = sedrot.find((x) => x.name === row)!;
    const i = r.options.findIndex((o) => o.name === key);
    expect(i, `${row} ${key}`).toBeGreaterThanOrEqual(0);
    const id = encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i });
    return { id, ...badgeFor(index, id, optionRows(r.options[i]), style) };
  };
  it('b112-1: Nasso "Shabbat" in Idelsohn: every verse (176; main had 17), Triennial years 1, 2 and 3 (39, 48, 89)', () => {
    expect(at('Nasso', 'Shabbat', IDEL)).toMatchObject({ id: 'Nasso', n: 176, m: 176, level: 'verified' });
    for (const [id, n] of [['Nasso~2', 39], ['Nasso~4', 48], ['Nasso~6', 89]] as const) expect(index.readings[id].s[IDEL], id).toBe(n);
  });
  it('b111b-1: Num 11:26 in Casablanca counts for the B\'ha\'alotcha lines that read it (one verse; main had none)', () => {
    expect(index.readings["B'ha'alotcha"].s[CASA]).toBe(1);
    expect(index.readings["B'ha'alotcha~6"].s[CASA]).toBe(1);
  });
  // Nasso "Shabbat" became whole in Common Melody by reference b195's own capture (speak-b195 2): its red moved to Spiro (no plan phase
  // targets it; no capture of Nasso in it)
  it('red: a capture credits its own melody only (Nasso Shabbat in Spiro: not whole)', () => {
    expect(at('Nasso', 'Shabbat', 'ashkenazic-spiro').level).not.toBe('verified');
  });
  // a floor, not an equality: main's index before b112 (after b106) had 1032, 595, 10197
  it('the front page count: at least 1036 of 1075 readings verified, 597 by a capture of the reading itself, 10267 verses (after b112)', () => {
    const st = catalogueStats();
    expect(st.total).toBe(1075);
    expect(st.verified).toBeGreaterThanOrEqual(1036);
    expect(st.byCapture).toBeGreaterThanOrEqual(597);
    expect(st.verses).toBeGreaterThanOrEqual(10267);
  });
});

// reference b111 2-4 + b111a: Vayeira triennial 1 in Common Melody, Vayeitzei triennial 3 in Kreinces, the Rosh Hashanah Day 1
// haftarah in Schubert (after R-GROUP-NEXT-HEAD), and Isa 10:31 alone in Common Melody (speak-b111), all byte for byte
describe('the committed index on the b111 readings', () => {
  it('b111-2: Vayeira "Shabbat Triennial year 1" in Common Melody: every verse (33; main had 14)', () => {
    expect(index.readings['Vayeira~2'].s['ashkenazic-common-melody']).toBe(33);
    expect(index.readings['Vayeira~2'].m).toBe(33);
  });
  it('b111-3: Vayeitzei "Shabbat Triennial year 3" in Kreinces: every verse (41; main had none)', () => {
    expect(index.readings['Vayeitzei~6'].s['ashkenazic-kreinces']).toBe(41);
    expect(index.readings['Vayeitzei~6'].m).toBe(41);
  });
  it('b111-4: "Haftarah Rosh Hashanah Day 1" in Schubert: every verse (38; main had none)', () => {
    expect(index.readings['Rosh Hashanah~12'].s['ashkenazic-schubert']).toBe(38);
    expect(index.readings['Rosh Hashanah~12'].m).toBe(38);
  });
  // (the Day 1 haftarah was red in Common Melody until reference b160 1 captured it whole in Common Melody: moved to Spiro)
  it('red: a capture credits its own melody only (the Rosh Hashanah Day 1 haftarah in Spiro: not whole)', () => {
    expect(index.readings['Rosh Hashanah~12'].s['ashkenazic-spiro'] ?? 0).toBeLessThan(38);
  });
  // a floor, not an equality: main's index before b111 (after b112) had 1036, 597, 10267
  it('the front page count: at least 1039 of 1075 readings verified, 600 by a capture of the reading itself, 10325 verses (after b111)', () => {
    const st = catalogueStats();
    expect(st.total).toBe(1075);
    expect(st.verified).toBeGreaterThanOrEqual(1039);
    expect(st.byCapture).toBeGreaterThanOrEqual(600);
    expect(st.verses).toBeGreaterThanOrEqual(10325);
  });
});

// reference b115: the greedy verify plan, two whole readings (speak-b115), both byte for byte at the first run
describe('the committed index on the b115 readings', () => {
  const BMOD = 'ashkenazic-binder-hi-holiday-mod';
  /** the option of reading `row` named `key`, its id and badge in `style` */
  const at = (row: string, key: string, style: string) => {
    const r = sedrot.find((x) => x.name === row)!;
    const i = r.options.findIndex((o) => o.name === key);
    expect(i, `${row} ${key}`).toBeGreaterThanOrEqual(0);
    const id = encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i });
    return { id, ...badgeFor(index, id, optionRows(r.options[i]), style) };
  };
  it('b115-1: "Shabbat Yom Kippur-Shacharit-Holiday Melody" in Binder Hi Holiday (Mod): every verse (39; main had 4), by capture', () => {
    expect(at('Yom Kippur', 'Shabbat Yom Kippur-Shacharit-Holiday Melody', BMOD)).toMatchObject({ id: 'Yom Kippur~2', n: 39, m: 39, level: 'verified', by: 'capture' });
    // the weekday "Shacharit-Holiday Melody" (the same Lev 16 and Num 29:7-11 in six) counts every verse too (main had 5)
    expect(index.readings['Yom Kippur'].s[BMOD]).toBe(39);
  });
  it('b115-2: Vayeitzei "Shabbat Triennial year 2" in Common Melody: every verse (46; main had 41), by capture', () => {
    expect(at('Vayeitzei', 'Shabbat Triennial year 2', CM)).toMatchObject({ id: 'Vayeitzei~4', n: 46, m: 46, level: 'verified', by: 'capture' });
  });
  it('red: a capture credits its own melody only (the YK line in Binder High Holiday, Vayeitzei year 2 in Kreinces: not whole)', () => {
    expect(at('Yom Kippur', 'Shabbat Yom Kippur-Shacharit-Holiday Melody', 'ashkenazic-binder-high-holiday').level).not.toBe('verified');
    expect(at('Vayeitzei', 'Shabbat Triennial year 2', 'ashkenazic-kreinces').level).not.toBe('verified');
  });
  // a floor, not an equality: main's index before b115 (after R-KETIV-MAQAF-LEAD) had 1040, 601, 10327
  it('the front page count: at least 1042 of 1075 readings verified, 603 by a capture of the reading itself, 10327 verses (after b115)', () => {
    const st = catalogueStats();
    expect(st.total).toBe(1075);
    expect(st.verified).toBeGreaterThanOrEqual(1042);
    expect(st.byCapture).toBeGreaterThanOrEqual(603);
    expect(st.verses).toBeGreaterThanOrEqual(10327);
  });
});

// reference b113: Rosh Hashanah 2028 Day 1 (HiHoliday) in Binder Hi Holiday (Mod); the Yom Kippur Minchah haftarah (Jonah) in
// Binder; the Sh'mini haftarah (most Ashkenazim) in Rosowsky (speak-b113), all three byte for byte
describe('the committed index on the b113 readings', () => {
  const MOD = 'ashkenazic-binder-hi-holiday-mod', BINDER = 'ashkenazic-binder', ROSOWSKY = 'ashkenazic-rosowsky';
  /** the option of reading `row` named `key` (of `type`), its id and badge in `style` */
  const at = (row: string, key: string, style: string, type?: string) => {
    const r = sedrot.find((x) => x.name === row)!;
    const i = r.options.findIndex((o) => o.name === key && (!type || o.type === type));
    expect(i, `${row} ${key}`).toBeGreaterThanOrEqual(0);
    const id = encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i });
    return { id, ...badgeFor(index, id, optionRows(r.options[i]), style) };
  };
  it('b113-1: Rosh Hashanah "Day 1-Holiday Melody" in Binder Hi Holiday (Mod): every verse (40; main had 10)', () => {
    expect(at('Rosh Hashanah', 'Rosh Hashanah Day 1-Holiday Melody', MOD)).toMatchObject({ id: 'Rosh Hashanah', n: 40, m: 40, level: 'verified' });
  });
  it('b113-2: the Yom Kippur Minchah haftarah (Jonah, Mic 7:18-20) in Binder: every verse (51; main had none)', () => {
    expect(at('Yom Kippur', 'Minchah (Jonah)', BINDER, 'Haftarah')).toMatchObject({ id: 'Yom Kippur~21', n: 51, m: 51, level: 'verified' });
  });
  it('b113-3: the Sh\'mini haftarah "Most Ashkenazim" (2 Sam 6:1-7:17) in Rosowsky: every verse (40; main had none)', () => {
    expect(at("Sh'mini", 'Most Ashkenazim', ROSOWSKY, 'Haftarah')).toMatchObject({ id: "Sh'mini~10", n: 40, m: 40, level: 'verified' });
  });
  // the Jonah haftarah moved from Common Melody to Spiro at b175 (which captured it whole in Common Melody); the Sh'mini haftarah's red
  // moved from Binder to Spiro at b215 (reference b215-13 captured it whole in Binder; Spiro 0 of its 40 verses)
  it('red: a capture credits its own melody only (the Jonah haftarah in Spiro, the Sh\'mini haftarah in Spiro: not whole)', () => {
    expect(at('Yom Kippur', 'Minchah (Jonah)', 'ashkenazic-spiro', 'Haftarah').level).not.toBe('verified');
    expect(at("Sh'mini", 'Most Ashkenazim', 'ashkenazic-spiro', 'Haftarah').level).not.toBe('verified');
  });
  // a floor, not an equality: main's index before b113 (after b115) had 1042, 603, 10327
  it('the front page count: at least 1045 of 1075 readings verified, 606 by a capture of the reading itself, 10395 verses (after b113)', () => {
    const st = catalogueStats();
    expect(st.total).toBe(1075);
    expect(st.verified).toBeGreaterThanOrEqual(1045);
    expect(st.byCapture).toBeGreaterThanOrEqual(606);
    expect(st.verses).toBeGreaterThanOrEqual(10395);
  });
});

// reference b114: Ki Tissa triennial years 1 and 2 in Spiro and Hungarian, Ki Teitzei triennial year 1 in Chabad (speak-b114),
// all three byte for byte
describe('the committed index on the b114 readings', () => {
  const SPIRO = 'ashkenazic-spiro', HUNGARIAN = 'ashkenazic-hungarian', CHABAD = 'ashkenazic-chabad';
  /** the reading `id`'s verse count and its verses counted in `style` */
  const got = (id: string, style: string) => [index.readings[id].m, index.readings[id].s[style] ?? 0];
  it('b114-1: Ki Tissa "Shabbat Triennial year 1" (Ki Tissa~2) in Spiro: every verse (45; main had none)', () => {
    expect(got('Ki Tissa~2', SPIRO)).toEqual([45, 45]);
  });
  it('b114-2: Ki Tissa "Shabbat Triennial year 2" (Ki Tissa~4) in Hungarian: every verse (47; main had none)', () => {
    expect(got('Ki Tissa~4', HUNGARIAN)).toEqual([47, 47]);
  });
  it('b114-3: Ki Teitzei "Shabbat Triennial year 1" (Ki Teitzei~2) in Chabad: every verse (50; main had none)', () => {
    expect(got('Ki Teitzei~2', CHABAD)).toEqual([50, 50]);
  });
  it('red: a capture credits its own melody only (Ki Tissa year 2 in Spiro, Ki Teitzei year 1 in Hungarian: not whole)', () => {
    expect(got('Ki Tissa~4', SPIRO)[1]).toBeLessThan(47);
    expect(got('Ki Teitzei~2', HUNGARIAN)[1]).toBeLessThan(50);
  });
  // a floor, not an equality: main's index before b114 (after b113) had 1045, 606, 10395
  it('the front page count: at least 1048 of 1075 readings verified, 609 by a capture of the reading itself, 10422 verses (after b114)', () => {
    const st = catalogueStats();
    expect(st.total).toBe(1075);
    expect(st.verified).toBeGreaterThanOrEqual(1048);
    expect(st.byCapture).toBeGreaterThanOrEqual(609);
    expect(st.verses).toBeGreaterThanOrEqual(10422);
  });
});

// reference b116: the greedy verify plan, Pinchas "Shabbat" whole in Idelsohn (speak-b116), byte for byte at the first run
describe('the committed index on the b116 reading', () => {
  const IDEL = 'sephardic-moroccan-idelsohn';
  /** the option of reading `row` named `key`, its id and badge in `style` */
  const at = (row: string, key: string, style: string) => {
    const r = sedrot.find((x) => x.name === row)!;
    const i = r.options.findIndex((o) => o.name === key);
    expect(i, `${row} ${key}`).toBeGreaterThanOrEqual(0);
    const id = encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i });
    return { id, ...badgeFor(index, id, optionRows(r.options[i]), style) };
  };
  it('b116-1: Pinchas "Shabbat" in Idelsohn: every verse (168; main had 72), by capture', () => {
    expect(at('Pinchas', 'Shabbat', IDEL)).toMatchObject({ id: 'Pinchas', n: 168, m: 168, level: 'verified', by: 'capture' });
  });
  it('b116-1 also makes whole: Triennial year 1 (60; main had 1), year 2 (52; main had 15), Weekday (13; main had 1)', () => {
    expect(at('Pinchas', 'Shabbat Triennial year 1', IDEL)).toMatchObject({ id: 'Pinchas~2', n: 60, m: 60, level: 'verified' });
    expect(at('Pinchas', 'Shabbat Triennial year 2', IDEL)).toMatchObject({ id: 'Pinchas~4', n: 52, m: 52, level: 'verified' });
    expect(at('Pinchas', 'Weekday', IDEL)).toMatchObject({ id: 'Pinchas~9', n: 13, m: 13, level: 'verified' });
  });
  // Pinchas "Shabbat" became whole in Common Melody by reference b194's own capture (speak-b194 3): its red moved to Binder; then whole in
  // Binder by reference b198-12: moved to Spiro (no plan phase targets it; Pinchas has no Spiro verse)
  it('red: a capture credits its own melody only (Pinchas Shabbat in Spiro: not whole)', () => {
    expect(at('Pinchas', 'Shabbat', 'ashkenazic-spiro').level).not.toBe('verified');
  });
  // a floor, not an equality: main's index before b116 (after b114) had 1048, 609, 10422
  it('the front page count: at least 1051 of 1075 readings verified, 611 by a capture of the reading itself, 10507 verses (after b116)', () => {
    const st = catalogueStats();
    expect(st.total).toBe(1075);
    expect(st.verified).toBeGreaterThanOrEqual(1051);
    expect(st.byCapture).toBeGreaterThanOrEqual(611);
    expect(st.verses).toBeGreaterThanOrEqual(10507);
  });
});

// reference b116a: the YK "Shacharit-Some Sephardim-Standard Melody" line, every tab but its book-less Shishi (speak-b116a-yk)
describe('the committed index on the b116a line', () => {
  const at = (row: string, key: string, style: string) => {
    const r = sedrot.find((x) => x.name === row)!;
    const i = r.options.findIndex((o) => o.name === key);
    expect(i, `${row} ${key}`).toBeGreaterThanOrEqual(0);
    const id = encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i });
    return { id, ...badgeFor(index, id, optionRows(r.options[i]), style) };
  };
  // b129-5 (Yom Kippur Shacharit-Standard Melody whole in Common Melody) credits the rest of Lev 16 here too: 18 -> 37 of 39;
  // b131-4 (Minchah-Standard Melody (Mishk. Hanefesh), Lev 16:29-34 whole in Common Melody) one more: 37 -> 38;
  // b137-2/-3 (custom LEV16:24-16:25 and LEV16:26-16:26 in Common Melody) the last one: 38 -> 39 of 39, Verified
  it('b116a-1: Lev 16:1-18 counts in Common Melody (38 of 39 after b131, 39 of 39 after b137; main had none); every verse now credited (b116a itself did not sing Shishi, Lev 16:19-34: other captures cover it)', () => {
    const b = at('Yom Kippur', 'Shacharit-Some Sephardim-Standard Melody', CM);
    expect(b).toMatchObject({ n: 39, m: 39, level: 'verified' });
    expect(index.readings[b.id].s[CM]).toBe(39);
  });
  // moved from Binder to Spiro after reference b197-5 (Lev 16:1-17 sung in Binder)
  it('red: the capture credits its own melody only (the same line in Spiro: no Lev 16 count from it)', () => {
    expect(at('Yom Kippur', 'Shacharit-Some Sephardim-Standard Melody', 'ashkenazic-spiro').n ?? 0).toBeLessThan(18);
  });
});

// reference b117: the greedy verify plan, two whole readings (speak-b117), both byte for byte at the first run
describe('the committed index on the b117 readings', () => {
  const SCHWARTZ = 'ashkenazic-n-schwartz';
  /** the option of reading `row` named `key`, its id and badge in `style` */
  const at = (row: string, key: string, style: string) => {
    const r = sedrot.find((x) => x.name === row)!;
    const i = r.options.findIndex((o) => o.name === key);
    expect(i, `${row} ${key}`).toBeGreaterThanOrEqual(0);
    const id = encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i });
    return { id, ...badgeFor(index, id, optionRows(r.options[i]), style) };
  };
  it('b117-1: Simchat Torah "Some Sephardim" in N.Schwartz: every verse (81; main had none), by capture', () => {
    expect(at('Simchat Torah', 'Some Sephardim', SCHWARTZ)).toMatchObject({ id: 'Simchat Torah~1', n: 81, m: 81, level: 'verified', by: 'capture' });
  });
  it('b117-2: Ki Tissa "Shabbat Triennial year 3" in Common Melody: every verse (47; main had 45), by capture', () => {
    expect(at('Ki Tissa', 'Shabbat Triennial year 3', CM)).toMatchObject({ id: 'Ki Tissa~6', n: 47, m: 47, level: 'verified', by: 'capture' });
  });
  // (Ki Tissa year 3's red was in Binder until reference b210-10 captured it there: moved to Spiro)
  it('red: a capture credits its own melody only (Some Sephardim in Kreinces, Ki Tissa year 3 in Spiro: not whole)', () => {
    expect(at('Simchat Torah', 'Some Sephardim', 'ashkenazic-kreinces').level).not.toBe('verified');
    expect(at('Ki Tissa', 'Shabbat Triennial year 3', 'ashkenazic-spiro').level).not.toBe('verified');
  });
  // a floor, not an equality: main's index before b117 (after b116) had 1051, 611, 10507
  it('the front page count: at least 1053 of 1075 readings verified, 613 by a capture of the reading itself, 10507 verses (after b117)', () => {
    const st = catalogueStats();
    expect(st.total).toBe(1075);
    expect(st.verified).toBeGreaterThanOrEqual(1053);
    expect(st.byCapture).toBeGreaterThanOrEqual(613);
    expect(st.verses).toBeGreaterThanOrEqual(10507);
  });
});

// reference b118 1: the greedy verify plan, R'eh triennial year 2 whole in Halab (speak-b118), byte for byte at the first run
describe('the committed index on the b118 reading', () => {
  const HALAB = 'sephardic-syrian-halab-aleppo';
  /** the option of reading `row` named `key`, its id and badge in `style` */
  const at = (row: string, key: string, style: string) => {
    const r = sedrot.find((x) => x.name === row)!;
    const i = r.options.findIndex((o) => o.name === key);
    expect(i, `${row} ${key}`).toBeGreaterThanOrEqual(0);
    const id = encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i });
    return { id, ...badgeFor(index, id, optionRows(r.options[i]), style) };
  };
  it('b118-1: R\'eh "Shabbat Triennial year 2" in Halab: every verse (51; main had none), by capture', () => {
    expect(at("R'eh", 'Shabbat Triennial year 2', HALAB)).toMatchObject({ id: "R'eh~4", n: 51, m: 51, level: 'verified', by: 'capture' });
  });
  // b182 captured R'eh year 2 whole in Common Melody, so this red moved to Spiro (still not captured)
  it('red: the capture credits its own melody only (R\'eh year 2 in Spiro: not whole)', () => {
    expect(at("R'eh", 'Shabbat Triennial year 2', 'ashkenazic-spiro').level).not.toBe('verified');
  });
  // a floor, not an equality: main's index before b118 (after b117) had 1053, 613, 10507
  it('the front page count: at least 1054 of 1075 readings verified, 614 by a capture of the reading itself, 10550 verses (after b118)', () => {
    const st = catalogueStats();
    expect(st.total).toBe(1075);
    expect(st.verified).toBeGreaterThanOrEqual(1054);
    expect(st.byCapture).toBeGreaterThanOrEqual(614);
    expect(st.verses).toBeGreaterThanOrEqual(10550);
  });
});

// reference b118 2 with R-GROUP-NEXT-SAME: the Vayeira golden agrees with ours to mark 3210 (Gen 20:17 still open, tt-nhk9)
describe('the committed index on the b118 item 2 reading (R-GROUP-NEXT-SAME)', () => {
  const at = (row: string, key: string, style: string) => {
    const r = sedrot.find((x) => x.name === row)!;
    const i = r.options.findIndex((o) => o.name === key);
    expect(i, `${row} ${key}`).toBeGreaterThanOrEqual(0);
    const id = encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i });
    return { id, ...badgeFor(index, id, optionRows(r.options[i]), style) };
  };
  it('b118-2: Vayeira "Shabbat Triennial year 2" in Rosowsky: at least 54 of 56 verses by capture (whole after b118a)', () => {
    const b = at('Vayeira', 'Shabbat Triennial year 2', 'ashkenazic-rosowsky');
    expect(b).toMatchObject({ id: 'Vayeira~4', m: 56 });
    expect(b.n).toBeGreaterThanOrEqual(54);
  });
  // a floor: main's index before this change (after b118 1) had 10550 verses
  it('the front page count: at least 1054 of 1075 verified, 614 by capture, 10604 verses (after R-GROUP-NEXT-SAME)', () => {
    const st = catalogueStats();
    expect(st.verified).toBeGreaterThanOrEqual(1054);
    expect(st.byCapture).toBeGreaterThanOrEqual(614);
    expect(st.verses).toBeGreaterThanOrEqual(10604);
  });
});

// reference b118a (R-SHEWA-PATACH-HE-HOLAM) and b120: b118 item 2 and b120 byte for byte
describe('the committed index after b118a and b120', () => {
  const at = (row: string, key: string, style: string) => {
    const r = sedrot.find((x) => x.name === row)!;
    const i = r.options.findIndex((o) => o.name === key);
    expect(i, `${row} ${key}`).toBeGreaterThanOrEqual(0);
    const id = encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i });
    return { id, ...badgeFor(index, id, optionRows(r.options[i]), style) };
  };
  it('b118-2: Vayeira "Shabbat Triennial year 2" in Rosowsky: every verse (56; main had 54), by capture', () => {
    expect(at('Vayeira', 'Shabbat Triennial year 2', 'ashkenazic-rosowsky')).toMatchObject({ id: 'Vayeira~4', n: 56, m: 56, level: 'verified', by: 'capture' });
  });
  it('b120-1: Vayeira "Shabbat Triennial year 2" in Binder Mod 2: every verse (56; main had none), by capture', () => {
    expect(at('Vayeira', 'Shabbat Triennial year 2', 'ashkenazic-binder-mod-2')).toMatchObject({ id: 'Vayeira~4', n: 56, m: 56, level: 'verified', by: 'capture' });
  });
  it('b120-2: Ki Tavo "Shabbat" in Yerushalmi: every verse (122; main had none), by capture', () => {
    expect(at('Ki Tavo', 'Shabbat', 'sephardic-yerushalmi')).toMatchObject({ n: 122, m: 122, level: 'verified', by: 'capture' });
  });
  // Vayeira year 2 was moved from Common Melody (captured whole since reference b180) to Spiro, still not captured
  it('red: a capture credits its own melody only (Vayeira year 2 in Spiro, Ki Tavo in Halab: not whole)', () => {
    expect(at('Vayeira', 'Shabbat Triennial year 2', 'ashkenazic-spiro').level).not.toBe('verified');
    expect(at('Ki Tavo', 'Shabbat', 'sephardic-syrian-halab-aleppo').level).not.toBe('verified');
  });
  // a floor, not an equality: main's index before (after R-GROUP-NEXT-SAME) had 1054, 614, 10604
  it('the front page count: at least 1057 of 1075 readings verified, 616 by a capture of the reading itself, 10678 verses (after b118a and b120)', () => {
    const st = catalogueStats();
    expect(st.total).toBe(1075);
    expect(st.verified).toBeGreaterThanOrEqual(1057);
    expect(st.byCapture).toBeGreaterThanOrEqual(616);
    expect(st.verses).toBeGreaterThanOrEqual(10678);
  });
});

// reference b119: the greedy verify plan, two whole readings (speak-b119), both byte for byte at the first run
describe('the committed index on the b119 readings', () => {
  const BHM = 'ashkenazic-binder-hi-holiday-mod', SPIRO = 'ashkenazic-spiro';
  /** the option of reading `row` named `key`, its id and badge in `style` */
  const at = (row: string, key: string, style: string) => {
    const r = sedrot.find((x) => x.name === row)!;
    const i = r.options.findIndex((o) => o.name === key);
    expect(i, `${row} ${key}`).toBeGreaterThanOrEqual(0);
    const id = encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i });
    return { id, ...badgeFor(index, id, optionRows(r.options[i]), style) };
  };
  it('b119-1: Yom Kippur "Shacharit Reform Alt.-Holiday Melody" in Binder Hi Holiday (Mod): every verse (26; main had 9), by capture', () => {
    expect(at('Yom Kippur', 'Shacharit Reform Alt.-Holiday Melody', BHM)).toMatchObject({ id: 'Yom Kippur~6', n: 26, m: 26, level: 'verified', by: 'capture' });
  });
  it('b119-1 spillover: b111 1\'s "Shabbat Shacharit Reform-Holiday Melody" gains Deu 30:5-20 (26 of 26; main had 10, tabs 1-3)', () => {
    expect(at('Yom Kippur', 'Shabbat Shacharit Reform-Holiday Melody', BHM)).toMatchObject({ id: 'Yom Kippur~8', n: 26, m: 26, level: 'verified' });
  });
  it('b119-2: Kohelet in Spiro: every verse (222; main had 38) on each of the three Kohelet lines, by capture', () => {
    for (const [row, key] of [['Sukkot', 'Kohelet/Ecclesiastes'], ['Megillot', 'Kohelet (Ecclesiastes)'],
      ['Megillat Kohelet (Ecclesiastes)', 'Kohelet/Ecclesiastes']] as const)
      expect(at(row, key, SPIRO), row).toMatchObject({ n: 222, m: 222, level: 'verified', by: 'capture' });
  });
  it('red: a capture credits its own melody only (the Reform Alt. line in Binder High Holiday, Kohelet in Rosowsky/JTS: not whole)', () => {
    expect(at('Yom Kippur', 'Shacharit Reform Alt.-Holiday Melody', 'ashkenazic-binder-high-holiday').level).not.toBe('verified');
    expect(at('Sukkot', 'Kohelet/Ecclesiastes', 'ashkenazic-rosowsky-jts').level).not.toBe('verified');
  });
  // a floor, not an equality: main's index before b119 (after R-GROUP-NEXT-SAME) had 1054, 614, 10604
  it('the front page count: at least 1058 of 1075 readings verified, 617 by a capture of the reading itself, 10762 verses (after b119)', () => {
    const st = catalogueStats();
    expect(st.total).toBe(1075);
    expect(st.verified).toBeGreaterThanOrEqual(1058);
    expect(st.byCapture).toBeGreaterThanOrEqual(617);
    expect(st.verses).toBeGreaterThanOrEqual(10762);
  });
});

// reference b121: the greedy verify plan, three whole readings (speak-b121), all byte for byte at the first run
describe('the committed index on the b121 readings', () => {
  const KREINCES = 'ashkenazic-kreinces', GASTER = 'sephardic-moses-gaster-spanish-portuguese', IDELSOHN = 'sephardic-moroccan-idelsohn';
  /** the option of reading `row` named `key`, its id and badge in `style` */
  const at = (row: string, key: string, style: string) => {
    const r = sedrot.find((x) => x.name === row)!;
    const i = r.options.findIndex((o) => o.name === key);
    expect(i, `${row} ${key}`).toBeGreaterThanOrEqual(0);
    const id = encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i });
    return { id, ...badgeFor(index, id, optionRows(r.options[i]), style) };
  };
  it('b121-1: Vayeitzei "Shabbat Triennial year 1" in Kreinces: every verse (61; main had none), by capture', () => {
    expect(at('Vayeitzei', 'Shabbat Triennial year 1', KREINCES)).toMatchObject({ id: 'Vayeitzei~2', n: 61, m: 61, level: 'verified', by: 'capture' });
  });
  it('b121-1 spillover: Vayeitzei Weekday and Tol\'dot "Shabbat afternoon (Vayeitzei)" whole (13 each); Vayeitzei "Shabbat" 93 of 148 (main had 36)', () => {
    expect(at('Vayeitzei', 'Weekday', KREINCES)).toMatchObject({ n: 13, m: 13, level: 'verified' });
    expect(at("Tol'dot", 'Shabbat afternoon (Vayeitzei)', KREINCES)).toMatchObject({ n: 13, m: 13, level: 'verified' });
    expect(at('Vayeitzei', 'Shabbat', KREINCES)).toMatchObject({ n: 93, m: 148 });
  });
  it('b121-2: Nitzavim "Shabbat afternoon (Vayeilech)" in Gaster: every verse (13; main had none), by capture; Vayeilech Weekday too', () => {
    expect(at('Nitzavim', 'Shabbat afternoon (Vayeilech)', GASTER)).toMatchObject({ id: 'Nitzavim~6', n: 13, m: 13, level: 'verified', by: 'capture' });
    expect(at('Vayeilech', 'Weekday', GASTER)).toMatchObject({ n: 13, m: 13, level: 'verified' });
    expect(at('Vayeilech', 'Shabbat', GASTER)).toMatchObject({ n: 12, m: 30 });
  });
  it('b121-3: Va\'etchanan "Shabbat" in Idelsohn: every verse (122; main had none), by capture; its triennial years, Weekday, D\'varim\'s afternoon line and Tisha B\'Av Shacharit too', () => {
    expect(at("Va'etchanan", 'Shabbat', IDELSOHN)).toMatchObject({ id: "Va'etchanan", n: 122, m: 122, level: 'verified', by: 'capture' });
    for (const [row, key, m] of [["Va'etchanan", 'Shabbat Triennial year 1', 74], ["Va'etchanan", 'Shabbat Triennial year 2', 55],
      ["Va'etchanan", 'Shabbat Triennial year 3', 66], ["Va'etchanan", 'Weekday', 15], ["D'varim", "Shabbat afternoon (Va'etchanan)", 15],
      ["Tisha B'Av", "Tisha B'Av - Shacharit", 16]] as const)
      expect(at(row, key, IDELSOHN), `${row} ${key}`).toMatchObject({ n: m, m, level: 'verified' });
  });
  it('red: a capture credits its own melody only (each line in Common Melody\'s neighbours: not whole)', () => {
    expect(at('Vayeitzei', 'Shabbat Triennial year 1', 'ashkenazic-rosowsky').level).not.toBe('verified');
    expect(at('Nitzavim', 'Shabbat afternoon (Vayeilech)', 'sephardic-yerushalmi').level).not.toBe('verified');
    expect(at("Va'etchanan", 'Shabbat', 'sephardic-moroccan-casablanca').level).not.toBe('verified');
  });
  // a floor, not an equality: main's index before b121 (after b118a, b119 and b120) had 1061, 619, 10836
  it('the front page count: at least 1064 of 1075 readings verified, 624 by a capture of the reading itself, 10862 verses (after b121)', () => {
    const st = catalogueStats();
    expect(st.total).toBe(1075);
    expect(st.verified).toBeGreaterThanOrEqual(1064);
    expect(st.byCapture).toBeGreaterThanOrEqual(624);
    expect(st.verses).toBeGreaterThanOrEqual(10862);
  });
});

// reference b122: the greedy verify plan, five whole readings (speak-b122), all byte for byte at the first run
describe('the committed index on the b122 readings', () => {
  const SCHUBERT = 'ashkenazic-schubert', WEISBERG = 'ashkenazic-weisberg', KREINCES = 'ashkenazic-kreinces', SPIRO = 'ashkenazic-spiro';
  /** the option of reading `row` named `key`, its id and badge in `style` */
  const at = (row: string, key: string, style: string) => {
    const r = sedrot.find((x) => x.name === row)!;
    const i = r.options.findIndex((o) => o.name === key);
    expect(i, `${row} ${key}`).toBeGreaterThanOrEqual(0);
    const id = encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i });
    return { id, ...badgeFor(index, id, optionRows(r.options[i]), style) };
  };
  it('b122-1: Mattot+Masei "Shabbat afternoon (D\'varim)" in Schubert: every verse (11; main had none in Schubert), by capture; Masei and D\'varim\'s afternoon line too', () => {
    expect(at('Mattot+Masei', "Shabbat afternoon (D'varim)", SCHUBERT)).toMatchObject({ id: 'Mattot+Masei~14', n: 11, m: 11, level: 'verified', by: 'capture' });
    expect(at('Masei', "Shabbat afternoon (D'varim)", SCHUBERT)).toMatchObject({ n: 11, m: 11, level: 'verified' });
  });
  // the catalog names the Haftarah lines without the picker's "Haftarah: " prefix
  it('b122-2: B\'har "Haftarah: Chabad" in Weisberg: every verse (17; main had none), by capture; the longer Ashkenazim and Sephardim line 16 of 22', () => {
    expect(at("B'har", 'Chabad', WEISBERG)).toMatchObject({ id: "B'har~15", n: 17, m: 17, level: 'verified', by: 'capture' });
    expect(at("B'har", 'Most Ashkenazim and Sephardim', WEISBERG)).toMatchObject({ n: 16, m: 22 });
  });
  it('b122-3: Ki Teitzei "Shabbat" in Kreinces: every verse (110; main had none), by capture', () => {
    expect(at('Ki Teitzei', 'Shabbat', KREINCES)).toMatchObject({ id: 'Ki Teitzei', n: 110, m: 110, level: 'verified', by: 'capture' });
  });
  it('b122-4 and 5: Vayeilech "Weekday" in Spiro and in Weisberg: every verse (13; main had none in either), by capture; Nitzavim\'s afternoon line too', () => {
    for (const s of [SPIRO, WEISBERG]) {
      expect(at('Vayeilech', 'Weekday', s), s).toMatchObject({ id: 'Vayeilech~14', n: 13, m: 13, level: 'verified', by: 'capture' });
      expect(at('Nitzavim', 'Shabbat afternoon (Vayeilech)', s), s).toMatchObject({ n: 13, m: 13, level: 'verified' });
    }
  });
  it('red: a capture credits its own melody only', () => {
    expect(at('Mattot+Masei', "Shabbat afternoon (D'varim)", 'ashkenazic-kreinces').level).not.toBe('verified');
    expect(at("B'har", 'Chabad', 'ashkenazic-spiro').level).not.toBe('verified');
    expect(at('Ki Teitzei', 'Shabbat', SCHUBERT).level).not.toBe('verified');
    // b126-5 (Nitzavim's afternoon line, the same Deu 31:1-13, in Chabad) made this whole in Chabad; Hungarian has none of it
    expect(at('Vayeilech', 'Weekday', 'ashkenazic-hungarian').level).not.toBe('verified');
  });
  // a floor, not an equality: main's index before b122 (after b121) had 1064, 624, 10862
  it('the front page count: at least 1065 of 1075 readings verified, 625 by a capture of the reading itself, 10862 verses (after b122)', () => {
    const st = catalogueStats();
    expect(st.total).toBe(1075);
    expect(st.verified).toBeGreaterThanOrEqual(1065);
    expect(st.byCapture).toBeGreaterThanOrEqual(625);
    expect(st.verses).toBeGreaterThanOrEqual(10862);
  });
});

// reference b123: the greedy verify plan, seven whole readings (speak-b123), all byte for byte at the first run
describe('the committed index on the b123 readings', () => {
  const PROPIS = 'ashkenazic-propis', JACOBSON = 'ashkenazic-j-jacobson', VOGEL = 'ashkenazic-eliot-vogel', CHABAD = 'ashkenazic-chabad';
  const SCHWARTZ = 'ashkenazic-n-schwartz', ROSOWSKY = 'ashkenazic-rosowsky';
  /** the option of reading `row` named `key`, its id and badge in `style` */
  const at = (row: string, key: string, style: string) => {
    const r = sedrot.find((x) => x.name === row)!;
    const i = r.options.findIndex((o) => o.name === key);
    expect(i, `${row} ${key}`).toBeGreaterThanOrEqual(0);
    const id = encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i });
    return { id, ...badgeFor(index, id, optionRows(r.options[i]), style) };
  };
  it('b123-1 and 5: Nitzavim "Shabbat afternoon (Vayeilech)" in Propis and in J.Jacobson: every verse (13; main had none in either), by capture; Vayeilech Weekday too', () => {
    for (const s of [PROPIS, JACOBSON]) {
      expect(at('Nitzavim', 'Shabbat afternoon (Vayeilech)', s), s).toMatchObject({ id: 'Nitzavim~6', n: 13, m: 13, level: 'verified', by: 'capture' });
      expect(at('Vayeilech', 'Weekday', s), s).toMatchObject({ n: 13, m: 13, level: 'verified' });
    }
  });
  // the catalog names the Haftarah lines without the picker's "Haftarah: " prefix
  it('b123-2, 3 and 6: B\'har "Haftarah: Chabad" in Eliot Vogel, Chabad and Propis: every verse (17; main had none in any), by capture; the longer line 16 of 22', () => {
    for (const s of [VOGEL, CHABAD, PROPIS]) {
      expect(at("B'har", 'Chabad', s), s).toMatchObject({ id: "B'har~15", n: 17, m: 17, level: 'verified', by: 'capture' });
      expect(at("B'har", 'Most Ashkenazim and Sephardim', s), s).toMatchObject({ n: 16, m: 22 });
    }
  });
  it('b123-4: Nasso "Haftarah" in N.Schwartz: every verse (24; main had none), by capture', () => {
    expect(at('Nasso', 'Haftarah', SCHWARTZ)).toMatchObject({ id: 'Nasso~11', n: 24, m: 24, level: 'verified', by: 'capture' });
  });
  it('b123-7: Mattot+Masei "Shabbat afternoon (D\'varim)" in Rosowsky: every verse (11; main had none), by capture; Masei\'s afternoon line too', () => {
    expect(at('Mattot+Masei', "Shabbat afternoon (D'varim)", ROSOWSKY)).toMatchObject({ id: 'Mattot+Masei~14', n: 11, m: 11, level: 'verified', by: 'capture' });
    expect(at('Masei', "Shabbat afternoon (D'varim)", ROSOWSKY)).toMatchObject({ n: 11, m: 11, level: 'verified' });
  });
  it('red: a capture credits its own melody only', () => {
    expect(at('Mattot+Masei', "Shabbat afternoon (D'varim)", PROPIS).level).not.toBe('verified');
    expect(at("B'har", 'Chabad', 'ashkenazic-spiro').level).not.toBe('verified');
    expect(at('Nasso', 'Haftarah', 'ashkenazic-spiro').level).not.toBe('verified'); // b148 captured it in Common Melody, b216-4 in Binder
  });
  // a floor, not an equality: main's index before b123 (after R-QAMATS-NUN-MAQAF) had 1070, 628, 10863; b123 adds no new reading
  it('the front page count: at least 1070 of 1075 readings verified, 628 by a capture of the reading itself, 10863 verses (after b123)', () => {
    const st = catalogueStats();
    expect(st.total).toBe(1075);
    expect(st.verified).toBeGreaterThanOrEqual(1070);
    expect(st.byCapture).toBeGreaterThanOrEqual(628);
    expect(st.verses).toBeGreaterThanOrEqual(10863);
  });
});

// reference b124: the greedy verify plan, five whole readings (speak-b124), all byte for byte at the first run
describe('the committed index on the b124 readings', () => {
  const KREINCES = 'ashkenazic-kreinces', BINDER = 'ashkenazic-binder', BINDER_MOD1 = 'ashkenazic-binder-mod-1';
  const LANDAU = 'ashkenazic-landau', HUNGARIAN = 'ashkenazic-hungarian';
  /** the option of reading `row` named `key`, its id and badge in `style` */
  const at = (row: string, key: string, style: string) => {
    const r = sedrot.find((x) => x.name === row)!;
    const i = r.options.findIndex((o) => o.name === key);
    expect(i, `${row} ${key}`).toBeGreaterThanOrEqual(0);
    const id = encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i });
    return { id, ...badgeFor(index, id, optionRows(r.options[i]), style) };
  };
  it('b124-1: Vayeira "Shabbat" in Kreinces: every verse (147; main had none in Kreinces, and no melody whole), by capture; the triennial years and Weekday partly', () => {
    expect(at('Vayeira', 'Shabbat', KREINCES)).toMatchObject({ id: 'Vayeira', n: 147, m: 147, level: 'verified', by: 'capture' });
    expect(at('Vayeira', 'Weekday', KREINCES)).toMatchObject({ n: 12, m: 14, level: 'partial' });
    expect(at('Vayeira', 'Shabbat Triennial year 3', KREINCES)).toMatchObject({ n: 55, m: 58, level: 'partial' });
  });
  it('b124-2 and 3: Mattot+Masei "Shabbat afternoon (D\'varim)" in Binder and in Binder/Mod 1: every verse (11; main had none in either), by capture; Masei\'s line and D\'varim Weekday too', () => {
    for (const s of [BINDER, BINDER_MOD1]) {
      expect(at('Mattot+Masei', "Shabbat afternoon (D'varim)", s), s).toMatchObject({ id: 'Mattot+Masei~14', n: 11, m: 11, level: 'verified', by: 'capture' });
      expect(at('Masei', "Shabbat afternoon (D'varim)", s), s).toMatchObject({ n: 11, m: 11, level: 'verified' });
      expect(at("D'varim", 'Weekday', s), s).toMatchObject({ n: 11, m: 11, level: 'verified' });
    }
  });
  it('b124-4 and 5: Sh\'mot "Shabbat afternoon (Va\'eira)" in Landau and in Hungarian: every verse (12; main had none in either), by capture; Va\'eira Weekday too', () => {
    for (const s of [LANDAU, HUNGARIAN]) {
      expect(at("Sh'mot", "Shabbat afternoon (Va'eira)", s), s).toMatchObject({ id: "Sh'mot~8", n: 12, m: 12, level: 'verified', by: 'capture' });
      expect(at("Va'eira", 'Weekday', s), s).toMatchObject({ n: 12, m: 12, level: 'verified' });
    }
  });
  // Vayeira "Shabbat" became whole in Common Melody by reference b194's own capture (speak-b194 2): its red moved to Binder, and to Spiro
  // when reference b208-4 captured it in Binder
  it('red: a capture credits its own melody only', () => {
    expect(at('Vayeira', 'Shabbat', 'ashkenazic-spiro').level).not.toBe('verified');
    expect(at('Mattot+Masei', "Shabbat afternoon (D'varim)", 'ashkenazic-binder-mod-2').n).toBe(11); // b122/b123 neighbours: other captures
    expect(at("Sh'mot", "Shabbat afternoon (Va'eira)", 'ashkenazic-spiro').level).not.toBe('verified');
  });
  // a floor, not an equality: main's index before b124 had 1070, 628, 10863; b124 adds Vayeira "Shabbat" (no melody whole before)
  it('the front page count: at least 1071 of 1075 readings verified, 629 by a capture of the reading itself, 10863 verses (after b124)', () => {
    const st = catalogueStats();
    expect(st.total).toBe(1075);
    expect(st.verified).toBeGreaterThanOrEqual(1071);
    expect(st.byCapture).toBeGreaterThanOrEqual(629);
    expect(st.verses).toBeGreaterThanOrEqual(10863);
  });
});

// reference b125: the greedy verify plan, four whole readings (speak-b125), all byte for byte at the first run
describe('the committed index on the b125 readings', () => {
  const LANDAU = 'ashkenazic-landau', HUNGARIAN = 'ashkenazic-hungarian', SCHUBERT = 'ashkenazic-schubert', ROSOWSKY = 'ashkenazic-rosowsky';
  /** the option of reading `row` named `key`, its id and badge in `style` */
  const at = (row: string, key: string, style: string) => {
    const r = sedrot.find((x) => x.name === row)!;
    const i = r.options.findIndex((o) => o.name === key);
    expect(i, `${row} ${key}`).toBeGreaterThanOrEqual(0);
    const id = encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i });
    return { id, ...badgeFor(index, id, optionRows(r.options[i]), style) };
  };
  it('b125-4: R\'eh "Shabbat" in Rosowsky: every verse (126; no melody had it whole), by capture', () => {
    expect(at("R'eh", 'Shabbat', ROSOWSKY)).toMatchObject({ id: "R'eh", n: 126, m: 126, level: 'verified', by: 'capture' });
  });
  it('b125-1 and 2: Mattot+Masei "Shabbat afternoon (D\'varim)" in Landau and in Hungarian: every verse (11), by capture; Masei\'s line and D\'varim Weekday too', () => {
    for (const s of [LANDAU, HUNGARIAN]) {
      expect(at('Mattot+Masei', "Shabbat afternoon (D'varim)", s), s).toMatchObject({ id: 'Mattot+Masei~14', n: 11, m: 11, level: 'verified', by: 'capture' });
      expect(at('Masei', "Shabbat afternoon (D'varim)", s), s).toMatchObject({ n: 11, m: 11, level: 'verified' });
      expect(at("D'varim", 'Weekday', s), s).toMatchObject({ n: 11, m: 11, level: 'verified' });
    }
  });
  it('b125-3: Sh\'mot "Shabbat afternoon (Va\'eira)" in Schubert: every verse (12), by capture; Va\'eira Weekday too', () => {
    expect(at("Sh'mot", "Shabbat afternoon (Va'eira)", SCHUBERT)).toMatchObject({ id: "Sh'mot~8", n: 12, m: 12, level: 'verified', by: 'capture' });
    expect(at("Va'eira", 'Weekday', SCHUBERT)).toMatchObject({ n: 12, m: 12, level: 'verified' });
  });
  // R'eh "Shabbat" became whole in Common Melody by reference b194's own capture (speak-b194 1): its red moved to Spiro, still uncaptured
  // (Binder has 30 of its 126 verses from b157)
  it('red: a capture credits its own melody only', () => {
    expect(at("R'eh", 'Shabbat', 'ashkenazic-spiro').level).not.toBe('verified');
    expect(at("Sh'mot", "Shabbat afternoon (Va'eira)", 'ashkenazic-spiro').level).not.toBe('verified');
  });
  // a floor, not an equality: main's index before b125 had 1071, 629, 10863; b125 adds R'eh "Shabbat" (no melody whole before)
  it('the front page count: at least 1072 of 1075 readings verified, 630 by a capture of the reading itself, 10863 verses (after b125)', () => {
    const st = catalogueStats();
    expect(st.total).toBe(1075);
    expect(st.verified).toBeGreaterThanOrEqual(1072);
    expect(st.byCapture).toBeGreaterThanOrEqual(630);
    expect(st.verses).toBeGreaterThanOrEqual(10863);
  });
});

// reference b126: the greedy verify plan, six whole readings (speak-b126), all byte for byte at the first run
describe('the committed index on the b126 readings', () => {
  const PROPIS = 'ashkenazic-propis', CASABLANCA = 'sephardic-moroccan-casablanca', WEISBERG = 'ashkenazic-weisberg';
  const SPIRO = 'ashkenazic-spiro', CHABAD = 'ashkenazic-chabad', BINDER = 'ashkenazic-binder';
  const REEH_ERC = "Haftarah R'eh with first & last Shabbat Erev Rosh Chodesh verses";
  const HACHODESH_ERC = 'Shabbat HaChodesh+Erev Rosh Chodesh: Some Sephardim and Chabad (Ezekial 45:18-46:15)';
  /** the option of reading `row` named `key`, its id and badge in `style` */
  const at = (row: string, key: string, style: string) => {
    const r = sedrot.find((x) => x.name === row)!;
    const i = r.options.findIndex((o) => o.name === key);
    expect(i, `${row} ${key}`).toBeGreaterThanOrEqual(0);
    const id = encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i });
    return { id, ...badgeFor(index, id, optionRows(r.options[i]), style) };
  };
  it('b126-3: R\'eh "Haftarah R\'eh with first & last Shabbat Erev Rosh Chodesh verses" in Weisberg: every verse (14), by capture; its Chabad line (the same tabs) too', () => {
    expect(at("R'eh", REEH_ERC, WEISBERG)).toMatchObject({ id: "R'eh~15", n: 14, m: 14, level: 'verified', by: 'capture' });
    expect(at("R'eh", `${REEH_ERC}-Chabad`, WEISBERG)).toMatchObject({ id: "R'eh~18", n: 14, m: 14, level: 'verified', by: 'capture' });
  });
  it('b126-4: "Shabbat HaChodesh+Erev Rosh Chodesh: Some Sephardim and Chabad" in Spiro: every verse (25), by capture, in Vayakhel+P\'kudei, P\'kudei and Tazria', () => {
    expect(at("Vayakhel+P'kudei", HACHODESH_ERC, SPIRO)).toMatchObject({ id: "Vayakhel+P'kudei~23", n: 25, m: 25, level: 'verified', by: 'capture' });
    for (const row of ["P'kudei", 'Tazria']) expect(at(row, HACHODESH_ERC, SPIRO), row).toMatchObject({ n: 25, m: 25, level: 'verified', by: 'capture' });
  });
  it('b126-6: Chayei Sarah "Haftarah" in Binder: every verse (31), by capture', () => {
    expect(at('Chayei Sarah', 'Haftarah', BINDER)).toMatchObject({ id: 'Chayei Sarah~10', n: 31, m: 31, level: 'verified', by: 'capture' });
  });
  it('b126-1, 2 and 5: the three afternoon readings, every verse, by capture; the lines that read the same verses too', () => {
    expect(at("Sh'mot", "Shabbat afternoon (Va'eira)", PROPIS)).toMatchObject({ id: "Sh'mot~8", n: 12, m: 12, level: 'verified', by: 'capture' });
    expect(at("Va'eira", 'Weekday', PROPIS)).toMatchObject({ n: 12, m: 12, level: 'verified' });
    expect(at('Mattot+Masei', "Shabbat afternoon (D'varim)", CASABLANCA)).toMatchObject({ id: 'Mattot+Masei~14', n: 11, m: 11, level: 'verified', by: 'capture' });
    expect(at('Masei', "Shabbat afternoon (D'varim)", CASABLANCA)).toMatchObject({ n: 11, m: 11, level: 'verified' });
    expect(at("D'varim", 'Weekday', CASABLANCA)).toMatchObject({ n: 11, m: 11, level: 'verified' });
    expect(at('Nitzavim', 'Shabbat afternoon (Vayeilech)', CHABAD)).toMatchObject({ id: 'Nitzavim~6', n: 13, m: 13, level: 'verified', by: 'capture' });
  });
  it('red: a capture credits its own melody only', () => {
    expect(at("R'eh", REEH_ERC, 'ashkenazic-common-melody').by).toBe('verses');
    expect(at('Chayei Sarah', 'Haftarah', SPIRO).level).not.toBe('verified');
    expect(at("Vayakhel+P'kudei", HACHODESH_ERC, WEISBERG).level).not.toBe('verified');
  });
  // a floor, not an equality: main's index before b126 had 1072, 630, 10863; b126 makes five readings whole by a capture
  // of their own (R'eh's two Erev Rosh Chodesh Haftarah lines, the HaChodesh+Erev Rosh Chodesh Haftarah in three rows)
  it('the front page count: at least 1072 of 1075 readings verified, 635 by a capture of the reading itself, 10863 verses (after b126)', () => {
    const st = catalogueStats();
    expect(st.total).toBe(1075);
    expect(st.verified).toBeGreaterThanOrEqual(1072);
    expect(st.byCapture).toBeGreaterThanOrEqual(635);
    expect(st.verses).toBeGreaterThanOrEqual(10863);
  });
});

// reference b127: the front page's last three readings, captured as custom Haftarah readings whose call is byte-identical to
// the catalogue line's (speak-b127 CATALOGUE GATE); the index lays each capture over the catalogue reading by mark number
describe('the committed index on the b127 readings', () => {
  /** the option of reading `row` named `key`, its id and badge in `style` */
  const at = (row: string, key: string, style: string) => {
    const r = sedrot.find((x) => x.name === row)!;
    const i = r.options.findIndex((o) => o.name === key);
    expect(i, `${row} ${key}`).toBeGreaterThanOrEqual(0);
    const id = encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i });
    return { id, ...badgeFor(index, id, optionRows(r.options[i]), style) };
  };
  it('b127-1: Vayakhel "Sephardim and Chabad" (1Ki 7:13-26) in Common Melody: every verse (14), by capture', () => {
    expect(at('Vayakhel', 'Sephardim and Chabad', CM)).toMatchObject({ id: 'Vayakhel~24', n: 14, m: 14, level: 'verified', by: 'capture' });
  });
  it('b127-2: Tzav "Haftarah" (Jer 7:21-8:3, 9:22-23) in Common Melody: every verse (19), by capture', () => {
    expect(at('Tzav', 'Haftarah', CM)).toMatchObject({ id: 'Tzav~10', n: 19, m: 19, level: 'verified', by: 'capture' });
  });
  it('b127-3: Pinchas "Before 17th of Tammuz" (1Ki 18:46-19:21) in Common Melody: every verse (22), by capture', () => {
    expect(at('Pinchas', 'Before 17th of Tammuz', CM)).toMatchObject({ id: 'Pinchas~11', n: 22, m: 22, level: 'verified', by: 'capture' });
  });
  it('b127: the two one-slot captures are also captured ranges, whole', () => {
    expect(index.ranges?.['Haftarah|ashkenazic-common-melody']?.['1KI7:13-7:26']).toBe('all');
    expect(index.ranges?.['Haftarah|ashkenazic-common-melody']?.['1KI18:46-19:21']).toBe('all');
  });
  it('red: a capture credits its own melody only, and not a neighbour line', () => {
    expect(at('Pinchas', 'Before 17th of Tammuz', 'ashkenazic-spiro').level).not.toBe('verified');
    expect(at('Vayakhel', 'Sephardim and Chabad', 'ashkenazic-weisberg').level).not.toBe('verified');
    // Pinchas's other line (After 17th of Tammuz, Jer 1:1-2:3) was in Rosowsky only: b127-3 does not reach it. b133-3
    // (Sh'mot's Sephardim Haftarah, Jer 1:1-2:3 whole) has since verified it in Common Melody; Spiro still not
    expect(at('Pinchas', 'After 17th of Tammuz', 'ashkenazic-spiro').level).not.toBe('verified');
  });
  // a floor, not an equality: main's index before b127 had 1072, 635, 10863; b127 makes the last three readings whole by capture
  it('the front page count: 1075 of 1075 readings verified, at least 638 by a capture of the reading itself, 10908 verses (after b127)', () => {
    const st = catalogueStats();
    expect(st.total).toBe(1075);
    expect(st.verified).toBe(1075);
    expect(st.byCapture).toBeGreaterThanOrEqual(638);
    expect(st.verses).toBeGreaterThanOrEqual(10908);
  });
});

// reference b128: verify plan phase 2, eight readings whole in Common Melody (speak-b128), all byte for byte at the first run
describe('the committed index on the b128 readings', () => {
  /** the option of reading `row` named `key`, its badge in `style` */
  const at = (row: string, key: string, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    const i = r.options.findIndex((o) => o.name === key);
    expect(i, `${row} ${key}`).toBeGreaterThanOrEqual(0);
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  it('the six catalogue captures: each line whole in Common Melody, by capture', () => {
    for (const [row, key, m] of [["Vayakhel+P'kudei", 'Shabbat HaChodesh: Most Ashkenazim', 28],
      ["Vayakhel+P'kudei", 'Shabbat HaChodesh: Some Sephardim and Chabad (Ezekial 45:18-46:15)', 23],
      ['Sukkot', 'Diaspora - Intermed. Day 4 - weekday', 9], ['Sukkot', 'Diaspora - Intermed. Day 1 - weekday', 9],
      ['Mishpatim', 'Shabbat Shekalim: Sephardim and Chabad', 21], ['Mishpatim', 'Shabbat Shekalim+Rosh Chodesh: Most Ashkenazim', 19]] as const)
      expect(at(row, key), `${row} ${key}`).toMatchObject({ n: m, m, level: 'verified', by: 'capture' });
  });
  it('the two custom captures are captured ranges, whole', () => {
    expect(index.ranges?.['Torah|ashkenazic-common-melody']?.['EXO33:19-33:19']).toBe('all');
    expect(index.ranges?.['Torah|ashkenazic-common-melody']?.['DEU32:3-32:3']).toBe('all');
  });
  it('lines that read the same verses are whole in Common Melody too (the HaChodesh line in P\'kudei, the Shekalim line in T\'rumah)', () => {
    expect(whole(at("P'kudei", 'Shabbat HaChodesh: Most Sephardim (Ezekial 45:16-46:15)'))).toBe(true);
    expect(whole(at("T'rumah", 'Shabbat Shekalim: Sephardim and Chabad'))).toBe(true);
    expect(at("T'rumah", 'Shabbat Shekalim: Sephardim and Chabad').level).toBe('verified');
  });
  it('red: a capture credits its own melody only', () => {
    expect(at('Sukkot', 'Diaspora - Intermed. Day 4 - weekday', 'ashkenazic-spiro').by).not.toBe('capture');
    expect(at('Mishpatim', 'Shabbat Shekalim: Sephardim and Chabad', 'ashkenazic-weisberg').by).not.toBe('capture');
  });
  // a floor, not an equality: main's index before b128 had 1037 of 1037 offered (607 by capture) and 1075 of 1075 in the
  // catalogue (638 by capture), 10908 verses; b128 makes readings whole by a capture of their own in Common Melody
  it('the front page count: 1037 of 1037 offered, at least 613 by capture (catalogue 645), 10908 verses (after b128)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(613);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(645);
    expect(st.verses).toBeGreaterThanOrEqual(10908);
  });
  // Common Melody coverage (verify plan phase 2): readings whole in Common Melody; b128 adds 71 (355 -> 426 index entries)
  it('at least 426 index entries are whole in Common Melody (355 before b128)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(426);
  });
});

// reference b129: verify plan phase 2, seven readings whole in Common Melody (speak-b129), all byte for byte at the first run
describe('the committed index on the b129 readings', () => {
  /** the options of reading `row` named `key`, their badges in `style` */
  const all = (row: string, key: string, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    const is = r.options.flatMap((o, i) => (o.name === key ? [i] : []));
    expect(is.length, `${row} ${key}`).toBeGreaterThan(0);
    return is.map((i) => badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style));
  };
  const at = (row: string, key: string, style = CM) => all(row, key, style)[0];
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  it('the five catalogue captures: each line whole in Common Melody, by capture', () => {
    for (const [row, key, m] of [['Ki Tissa', 'Shabbat Parah: Sephardim and Chabad', 21], ['Ki Tissa', 'Shabbat Parah: Most Ashkenazim', 23],
      ['Yom Kippur', 'Shacharit-Standard Melody', 39], ['Balak', 'Shabbat Triennial year 1', 37], ['Acharei', "Shabbat afternoon (K'doshim)", 14]] as const)
      expect(at(row, key), `${row} ${key}`).toMatchObject({ n: m, m, level: 'verified', by: 'capture' });
  });
  it('the two custom captures are captured ranges, whole', () => {
    expect(index.ranges?.['Torah|ashkenazic-common-melody']?.['EXO33:18-33:19']).toBe('all');
    expect(index.ranges?.['Torah|ashkenazic-common-melody']?.['DEU32:2-32:3']).toBe('all');
  });
  it("lines that read the same verses are whole in Common Melody too (K'doshim's Weekday, Chukkat's Shabbat afternoon (Balak))", () => {
    expect(whole(at("K'doshim", 'Weekday'))).toBe(true);
    expect(whole(at('Chukkat', 'Shabbat afternoon (Balak)'))).toBe(true);
  });
  it('red: a capture credits its own melody only', () => {
    expect(at('Yom Kippur', 'Shacharit-Standard Melody', 'ashkenazic-spiro').by).not.toBe('capture');
    // moved from Binder to Spiro: reference b197-12 captured this line in Binder
    expect(at('Acharei', "Shabbat afternoon (K'doshim)", 'ashkenazic-spiro').by).not.toBe('capture');
  });
  // a floor, not an equality: main's index before b129 had 1037 of 1037 offered (613 by capture) and 1075 of 1075 in the
  // catalogue (645 by capture), 10908 verses
  it('the front page count: 1037 of 1037 offered, at least 621 by capture (catalogue 653), 10908 verses (after b129)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(621);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(653);
    expect(st.verses).toBeGreaterThanOrEqual(10908);
  });
  // Common Melody coverage (verify plan phase 2): b129 adds 32 index entries whole in Common Melody (426 -> 458)
  it('at least 458 index entries are whole in Common Melody (426 before b129)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(458);
  });
});

// reference b130: verify plan phase 2, eight readings whole in Common Melody (speak-b130), all byte for byte at the first run
describe('the committed index on the b130 readings', () => {
  const at = (row: string, key: string, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    const i = r.options.findIndex((o) => o.name === key);
    expect(i, `${row} ${key}`).toBeGreaterThanOrEqual(0);
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  it('the six catalogue captures: each line whole in Common Melody, by capture', () => {
    for (const [row, key, m] of [['Mattot+Masei', "Shabbat afternoon (D'varim)", 11], ["Acharei+K'doshim", 'Shabbat afternoon (Emor)', 15],
      ['Emor', "Shabbat afternoon (B'har)", 13], ['Acharei', 'Sephardim', 16], ["B'midbar", 'Shabbat afternoon (Nasso: Num 4:21-4:33)', 13],
      ["Sh'mini", 'Shabbat afternoon (Tazria)', 13]] as const)
      expect(at(row, key), `${row} ${key}`).toMatchObject({ n: m, m, level: 'verified', by: 'capture' });
  });
  it('the two custom captures are captured ranges, whole', () => {
    expect(index.ranges?.['Torah|ashkenazic-common-melody']?.['NUM29:25-29:26']).toBe('all');
    expect(index.ranges?.['Haftarah|ashkenazic-common-melody']?.['EZE46:1-46:24']).toBe('all');
  });
  it("lines that read the same verses are whole in Common Melody too (Masei's Shabbat afternoon (D'varim), Tazria's Weekday, Acharei's Regular - Sephardim)", () => {
    expect(whole(at('Masei', "Shabbat afternoon (D'varim)"))).toBe(true);
    expect(whole(at('Tazria', 'Weekday'))).toBe(true);
    expect(whole(at('Acharei', 'Regular - Sephardim'))).toBe(true);
  });
  it('red: a capture credits its own melody only', () => {
    expect(at('Emor', "Shabbat afternoon (B'har)", 'ashkenazic-spiro').by).not.toBe('capture');
    // moved from Binder to Spiro: reference b198-8 (Tazria year 1, Lev 12:1-13:39) sings these verses in Binder
    expect(at("Sh'mini", 'Shabbat afternoon (Tazria)', 'ashkenazic-spiro').by).not.toBe('capture');
  });
  // a floor, not an equality: main's index before b130 had 1037 of 1037 offered (621 by capture) and 1075 of 1075 in the
  // catalogue (653 by capture), 10908 verses
  it('the front page count: 1037 of 1037 offered, at least 621 by capture (catalogue 653), 10914 verses (after b130)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(621);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(653);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Common Melody coverage (verify plan phase 2): b130 adds 25 index entries whole in Common Melody (458 -> 483)
  it('at least 483 index entries are whole in Common Melody (458 before b130)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(483);
  });
});

// reference b131: verify plan phase 2, five readings whole in Common Melody (speak-b131), all byte for byte at the first run
describe('the committed index on the b131 readings', () => {
  const at = (row: string, key: string, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    const i = r.options.findIndex((o) => o.name === key);
    expect(i, `${row} ${key}`).toBeGreaterThanOrEqual(0);
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  // Chukkat's 47 verse ends are 43 verses: its Maftir repeats Num 20:18-21
  it('the four catalogue captures: each line whole in Common Melody, by capture', () => {
    for (const [row, key, m] of [['Chukkat', 'Shabbat Triennial year 3', 43], ['Nitzavim', 'Shabbat Triennial year 1', 40],
      ['Yom Kippur', 'Minchah-Standard Melody (Mishk. Hanefesh)', 30],
      ["Vayakhel+P'kudei", 'Shabbat HaChodesh+Erev Rosh Chodesh: Most Ashkenazim', 30]] as const)
      expect(at(row, key), `${row} ${key}`).toMatchObject({ n: m, m, level: 'verified', by: 'capture' });
  });
  it('the custom capture is a captured range, whole', () => {
    expect(index.ranges?.['Torah|ashkenazic-common-melody']?.['NUM29:24-29:26']).toBe('all');
  });
  it("lines that read the same verses are whole in Common Melody too (Korach's Shabbat afternoon (Chukkat), Ki Tavo's Shabbat afternoon (Nitzavim), Nitzavim's Shabbat, Yom Kippur's Minchah (Alt. Machzor Hadash))", () => {
    expect(whole(at('Korach', 'Shabbat afternoon (Chukkat)'))).toBe(true);
    expect(whole(at('Ki Tavo', 'Shabbat afternoon (Nitzavim)'))).toBe(true);
    expect(whole(at('Nitzavim', 'Shabbat'))).toBe(true);
    expect(whole(at('Yom Kippur', 'Minchah-Standard Melody (Alt. Machzor Hadash)'))).toBe(true);
  });
  it('red: a capture credits its own melody only', () => {
    expect(at('Chukkat', 'Shabbat Triennial year 3', 'ashkenazic-spiro').by).not.toBe('capture');
    // was Binder: reference b202-10 captured this line in Binder; Spiro (no plan phase targets it) has 0 of its 30 verses
    expect(at('Yom Kippur', 'Minchah-Standard Melody (Mishk. Hanefesh)', 'ashkenazic-spiro').by).not.toBe('capture');
  });
  // a floor, not an equality: main's index before b131 had 1037 of 1037 offered (621 by capture) and 1075 of 1075 in the
  // catalogue (653 by capture), 10914 verses
  it('the front page count: 1037 of 1037 offered, at least 622 by capture (catalogue 654), 10914 verses (after b131)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(622);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(654);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Common Melody coverage (verify plan phase 2): b131 adds 22 index entries whole in Common Melody (483 -> 505)
  it('at least 505 index entries are whole in Common Melody (483 before b131)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(505);
  });
});

// reference b132: verify plan phase 2, seven readings whole in Common Melody (speak-b132), all byte for byte at the first run
describe('the committed index on the b132 readings', () => {
  const at = (row: string, key: string, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    const i = r.options.findIndex((o) => o.name === key);
    expect(i, `${row} ${key}`).toBeGreaterThanOrEqual(0);
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  // M'tzora's 35 verse ends are 32 verses: its Maftir repeats Lev 14:30-32; item 6's 31 are 30 (Isa 66:23 twice)
  it('the seven catalogue captures: each line whole in Common Melody, by capture', () => {
    for (const [row, key, m] of [["B'midbar", 'Shabbat afternoon (Nasso: Num 4:21-4:37)', 17], ['Mattot+Masei', 'Sephardim', 28],
      ["B'har", "Shabbat afternoon (B'chukotai)", 11], ["M'tzora", 'Shabbat Triennial year 1', 32], ['Mattot', 'Shabbat afternoon (Masei)', 10],
      ['Mattot+Masei', 'Mattot+Masei Haftarah with first + last Rosh Chodesh verses - Sephardim', 30], ["B'reisheet", 'Weekday', 13]] as const)
      expect(at(row, key), `${row} ${key}`).toMatchObject({ n: m, m, level: 'verified', by: 'capture' });
  });
  it("lines that read the same verses are whole in Common Melody too (Nasso's and Shavuot's Num 4:21-37, B'chukotai's Weekday, Tazria's Shabbat afternoon (M'tzora), Masei's Weekday, the Chabad Rosh Chodesh line, Sh'mini Atzeret's Israel Shabbat afternoon (B'reisheet))", () => {
    for (const [row, key] of [['Nasso', 'Weekday (Num 4:21-4:37)'], ['Shavuot', 'Shabbat afternoon Day 2 (Nasso: Num 4:21-4:37)'],
      ["B'chukotai", 'Weekday'], ['Tazria', "Shabbat afternoon (M'tzora)"], ['Masei', 'Weekday'],
      ['Mattot+Masei', 'Mattot+Masei Haftarah with first + last Rosh Chodesh verses - Chabad'],
      ['Masei', 'Masei Haftarah with first + last Rosh Chodesh verses - Sephardim'], ["Sh'mini Atzeret", "Israel Shabbat afternoon (B'reisheet)"]] as const)
      expect(whole(at(row, key)), `${row} ${key}`).toBe(true);
  });
  it('red: a capture credits its own melody only', () => {
    expect(at("M'tzora", 'Shabbat Triennial year 1', 'ashkenazic-spiro').by).not.toBe('capture');
    expect(at('Mattot+Masei', 'Sephardim', 'ashkenazic-spiro').by).not.toBe('capture'); // was Binder: reference b200-6 captured it in Binder
  });
  // a floor, not an equality: main's index before b132 had 1037 of 1037 offered (622 by capture) and 1075 of 1075 in the
  // catalogue (654 by capture), 10914 verses
  it('the front page count: 1037 of 1037 offered, at least 626 by capture (catalogue 658), 10914 verses (after b132)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(626);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(658);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Common Melody coverage (verify plan phase 2): b132 adds 25 index entries whole in Common Melody (505 -> 530)
  it('at least 530 index entries are whole in Common Melody (505 before b132)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(530);
  });
});

// reference b133: verify plan phase 2, eight readings whole in Common Melody (speak-b133), all byte for byte at the first run
describe('the committed index on the b133 readings', () => {
  const at = (row: string, key: string, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    const i = r.options.findIndex((o) => o.name === key);
    expect(i, `${row} ${key}`).toBeGreaterThanOrEqual(0);
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  // Mishpatim 2027's 44 verse ends are 40 verses: its Maftir repeats Exo 21:37-22:3
  it('the eight catalogue captures: each line whole in Common Melody, by capture', () => {
    for (const [row, key, m] of [["T'tzaveh", 'Shabbat afternoon (Ki Tissa)', 11], ["Acharei+K'doshim", 'Sephardim and Italian', 19],
      ["Sh'mot", 'Sephardim', 22], ["Sh'mini Atzeret", 'Haftarat Simchat Torah-Israel: Sephardim', 9],
      ['Mishpatim', "Shabbat afternoon (T'rumah)", 16], ['Nasso', "Shabbat afternoon (B'ha'alotcha)", 14],
      ["Sh'mot", "Shabbat afternoon (Va'eira)", 12], ['Mishpatim', 'Shabbat Triennial year 1', 40]] as const)
      expect(at(row, key), `${row} ${key}`).toMatchObject({ n: m, m, level: 'verified', by: 'capture' });
  });
  it("lines that read the same verses are whole in Common Melody too (the Weekday lines of Ki Tissa, T'rumah, B'ha'alotcha and Va'eira, Acharei+K'doshim's Regular - Sephardim and Italian, Yitro's Shabbat afternoon (Mishpatim), Mishpatim's Weekday, Pinchas's After 17th of Tammuz and Mattot's Haftarah (Jer 1:1-2:3))", () => {
    for (const [row, key] of [['Ki Tissa', 'Weekday'], ["T'rumah", 'Weekday'], ["B'ha'alotcha", 'Weekday'], ["Va'eira", 'Weekday'],
      ["Acharei+K'doshim", 'Regular - Sephardim and Italian'], ['Yitro', 'Shabbat afternoon (Mishpatim)'], ['Mishpatim', 'Weekday'],
      ['Pinchas', 'After 17th of Tammuz'], ['Mattot', 'Haftarah']] as const)
      expect(whole(at(row, key)), `${row} ${key}`).toBe(true);
  });
  it('red: a capture credits its own melody only', () => {
    expect(at('Mishpatim', 'Shabbat Triennial year 1', 'ashkenazic-spiro').by).not.toBe('capture');
    // was Binder: reference b202-12 captured this haftarah in Binder; Spiro (no plan phase targets it) has 0 of its 22 verses
    expect(at("Sh'mot", 'Sephardim', 'ashkenazic-spiro').by).not.toBe('capture');
  });
  // a floor, not an equality: main's index before b133 had 1037 of 1037 offered (626 by capture) and 1075 of 1075 in the
  // catalogue (658 by capture), 10914 verses
  it('the front page count: 1037 of 1037 offered, at least 626 by capture (catalogue 659), 10914 verses (after b133)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(626);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(659);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Common Melody coverage (verify plan phase 2): b133 adds 28 index entries whole in Common Melody (530 -> 558)
  it('at least 558 index entries are whole in Common Melody (530 before b133)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(558);
  });
});

// reference b134: verify plan phase 2, six readings whole in Common Melody (speak-b134), all byte for byte at the first run
describe('the committed index on the b134 readings', () => {
  const at = (row: string, key: string, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    const i = r.options.findIndex((o) => o.name === key);
    expect(i, `${row} ${key}`).toBeGreaterThanOrEqual(0);
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  // K'doshim's 67 verse ends are 64 verses: its Maftir repeats Lev 20:25-27
  it('the six catalogue captures: each line whole in Common Melody, by capture', () => {
    for (const [row, key, m] of [["B'shalach", 'Shabbat afternoon (Yitro)', 12], ['Vayeilech', 'Ashkenazim per Hertz:Between Rosh Hashanah and Yom Kippur', 25],
      ["Sh'lach", 'Shabbat afternoon (Korach)', 13], ["P'kudei", 'Ashkenazim', 22], ["Tol'dot", 'Shabbat afternoon (Vayeitzei)', 13],
      ["K'doshim", 'Shabbat', 64]] as const)
      expect(at(row, key), `${row} ${key}`).toMatchObject({ n: m, m, level: 'verified', by: 'capture' });
  });
  it("lines that read the same verses are whole in Common Melody too (the Weekday lines of Yitro, Korach and Vayeitzei, Ha'azinu's Hertz and Etz Hayim haftarot, Vayakhel+P'kudei's Ashkenazim haftarah, Sukkot Day 2's haftarah, K'doshim's Triennial years 1-3 and Acharei+K'doshim's Triennial year 3)", () => {
    for (const [row, key] of [['Yitro', 'Weekday'], ['Korach', 'Weekday'], ['Vayeitzei', 'Weekday'],
      ["Ha'azinu", 'Ashkenazim per Hertz:Between Rosh Hashanah and Yom Kippur'], ["Ha'azinu", 'Ashkenazim per Etz Hayim:Between Rosh Hashanah and Yom Kippur'],
      ["Vayakhel+P'kudei", 'Ashkenazim'], ['Sukkot', 'Sukkot Day 2'], ["K'doshim", 'Shabbat Triennial year 1'], ["K'doshim", 'Shabbat Triennial year 2'],
      ["K'doshim", 'Shabbat Triennial year 3'], ["Acharei+K'doshim", 'Shabbat Triennial year 3']] as const)
      expect(whole(at(row, key)), `${row} ${key}`).toBe(true);
  });
  it('red: a capture credits its own melody only', () => {
    expect(at("K'doshim", 'Shabbat', 'ashkenazic-spiro').by).not.toBe('capture');
    // was Binder: reference b202-13 captured this haftarah in Binder; Spiro (no plan phase targets it) has 0 of its 22 verses
    expect(at("P'kudei", 'Ashkenazim', 'ashkenazic-spiro').by).not.toBe('capture');
  });
  // a floor, not an equality: main's index before b134 had 1037 of 1037 offered (626 by capture) and 1075 of 1075 in the
  // catalogue (659 by capture), 10914 verses
  it('the front page count: 1037 of 1037 offered, at least 629 by capture (catalogue 662), 10914 verses (after b134)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(629);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(662);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Common Melody coverage (verify plan phase 2): b134 adds 23 index entries whole in Common Melody (558 -> 581)
  it('at least 581 index entries are whole in Common Melody (558 before b134)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(581);
  });
});

// reference b135: verify plan phase 2, seven readings whole in Common Melody (speak-b135), item 4 after R-EOB-CARRY-FIRST
describe('the committed index on the b135 readings', () => {
  /** the option of `row` named `key` whose first tab reads `first` (P'kudei has six "Shabbat Triennial year 2" options) */
  const at = (row: string, key: string, first?: string, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    const i = r.options.findIndex((o) => o.name === key && (!first || o.parts[0]?.raw === first));
    expect(i, `${row} ${key}`).toBeGreaterThanOrEqual(0);
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  /** item 4's option: the "Shabbat Triennial year 2" of P'kudei whose Rishon is Exo 39:22-26 */
  const PKUDEI2 = 'EXO39:22-39:26';
  // P'kudei's 65 verse ends are 60 verses (its Maftir repeats Exo 40:34-38), Vayeilech's 33 are 30 (Deut 31:28-30)
  it('the six catalogue captures: each line whole in Common Melody, by capture', () => {
    for (const [row, key, m, first] of [['Bo', "Shabbat afternoon (B'shalach)", 14], ['Chukkat+Balak', 'Haftarah', 17],
      ['Vayeitzei', 'Sephardim (HOS11:7-12:12)', 19], ["P'kudei", 'Shabbat Triennial year 2', 60, PKUDEI2], ["B'har+B'chukotai", 'Haftarah', 17],
      ['Vayeilech', 'Shabbat', 30]] as const)
      expect(at(row, key, first), `${row} ${key}`).toMatchObject({ n: m, m, level: 'verified', by: 'capture' });
  });
  it('the custom capture: GEN1:3-1:3 in Common Melody, by capture', () => {
    expect(rangeBadge(index, customCatalog([{ name: 'r', type: 'torah', slots: { KOHEN: 'GEN1:3-1:3' } }])[0].options[0], CM)).toMatchObject({ level: 'verified', n: 1, m: 1, checked: true, by: 'capture' });
  });
  it("lines that read the same verses are whole in Common Melody too (B'shalach's Weekday, Balak's Haftarah, Vayeitzei's Chabad Haftarah, B'chukotai's Haftarah, Vayeilech's Triennial years 1-3, P'kudei's and Vayakhel+P'kudei's Triennial year 3, Demo - Torah)", () => {
    for (const [row, key] of [["B'shalach", 'Weekday'], ['Balak', 'Haftarah'], ['Vayeitzei', 'Chabad (HOS11:7-12:14)'], ["B'chukotai", 'Haftarah'],
      ['Vayeilech', 'Shabbat Triennial year 1'], ['Vayeilech', 'Shabbat Triennial year 2'], ['Vayeilech', 'Shabbat Triennial year 3'],
      ["P'kudei", 'Shabbat Triennial year 3'], ["Vayakhel+P'kudei", 'Shabbat Triennial year 3']] as const)
      expect(whole(at(row, key)), `${row} ${key}`).toBe(true);
    const demo = index.readings['Demo - Torah'];
    expect(demo.s[CM], 'Demo - Torah').toBe(demo.m);
  });
  it('red: a capture credits its own melody only', () => {
    expect(at('Vayeilech', 'Shabbat', undefined, 'ashkenazic-spiro').by).not.toBe('capture');
    // was Binder; reference b207-2 captured the Chukkat+Balak haftarah in Binder
    expect(at('Chukkat+Balak', 'Haftarah', undefined, 'ashkenazic-spiro').by).not.toBe('capture');
  });
  // a floor, not an equality: main's index before b135 had 1037 of 1037 offered (629 by capture) and 1075 of 1075 in the
  // catalogue (662 by capture), 10914 verses
  it('the front page count: 1037 of 1037 offered, at least 638 by capture (catalogue 671), 10914 verses (after b135)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(638);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(671);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Common Melody coverage (verify plan phase 2): b135 adds 22 index entries whole in Common Melody (581 -> 603)
  it('at least 603 index entries are whole in Common Melody (581 before b135)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(603);
  });
});

// reference b136: verify plan phase 2, seven readings whole in Common Melody (speak-b136)
describe('the committed index on the b136 readings', () => {
  /** the option of `row` named `key` whose first tab reads `first` */
  const at = (row: string, key: string, first?: string, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    const i = r.options.findIndex((o) => o.name === key && (!first || o.parts[0]?.raw === first));
    expect(i, `${row} ${key}`).toBeGreaterThanOrEqual(0);
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const SOME = 'Pesach Shabbat Chol HaMoed (Some - EZE36:37-37:14) ';
  it('the four catalogue captures: each line whole in Common Melody, by capture', () => {
    for (const [row, key, m] of [["D'varim", "Shabbat afternoon (Va'etchanan)", 15], ['Pesach', SOME, 16]] as const)
      expect(at(row, key), `${row} ${key}`).toMatchObject({ n: m, m, level: 'verified', by: 'capture' });
    for (const [row, key, first] of [['Acharei', 'Shabbat Triennial year 2', 'LEV17:1-17:7'], ['Shavuot', 'Day 2 (Shabbat)', undefined]] as const) {
      const b = at(row, key, first);
      expect(whole(b), `${row} ${key}`).toBe(true);
      expect(b, `${row} ${key}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
  });
  it('the three custom captures: DEU30:3-30:3, DEU31:9-31:10 and NUM29:31-29:32 in Common Melody, by capture', () => {
    for (const [range, n] of [['DEU30:3-30:3', 1], ['DEU31:9-31:10', 2], ['NUM29:31-29:32', 2]] as const)
      expect(rangeBadge(index, customCatalog([{ name: 'r', type: 'torah', slots: { KOHEN: range } }])[0].options[0], CM), range).toMatchObject({ level: 'verified', n, m: n, checked: true, by: 'capture' });
  });
  it("lines that read the same verses are whole in Common Melody too (Va'etchanan's Weekday, Acharei's Triennial years 1 and 3, Acharei+K'doshim's year 1, Shavuot's Day 2 (Weekday), Pesach's Day 8 lines and Most congregations Haftarah, Sh'mini Atzeret's Shabbat - Diaspora, Nitzavim+Vayeilech's years 1 and 2, Nitzavim's afternoon, Vayeilech's Weekday, Hoshana Rabbah)", () => {
    for (const [row, key, first] of [["Va'etchanan", 'Weekday'], ['Acharei', 'Shabbat Triennial year 1'], ['Acharei', 'Shabbat Triennial year 3', 'LEV17:1-17:7'],
      ["Acharei+K'doshim", 'Shabbat Triennial year 1'], ['Shavuot', 'Day 2 (Weekday)'], ['Pesach', 'Diaspora - Day 8 (Weekday)'], ['Pesach', 'Diaspora - Day 8 (Shabbat)'],
      ['Pesach', 'Pesach Shabbat Chol HaMoed (Most congregations)'], ["Sh'mini Atzeret", 'Shabbat - Diaspora'],
      ['Nitzavim+Vayeilech', 'Shabbat Triennial year 1', 'DEU29:9-29:11'], ['Nitzavim+Vayeilech', 'Shabbat Triennial year 2', 'DEU30:1-30:3'],
      ['Nitzavim', 'Shabbat afternoon (Vayeilech)'], ['Vayeilech', 'Weekday'], ['Hoshana Rabbah', 'Hoshana Rabbah - Diaspora']] as const)
      expect(whole(at(row, key, first)), `${row} ${key}`).toBe(true);
  });
  it('red: a capture credits its own melody only', () => {
    expect(at("D'varim", "Shabbat afternoon (Va'etchanan)", undefined, 'ashkenazic-spiro').by).not.toBe('capture');
    // was Binder; reference b207 (items 9 and 10) captured both "(Some - ...)" haftarot in Binder
    expect(at('Pesach', SOME, undefined, 'ashkenazic-spiro').by).not.toBe('capture');
  });
  // a floor, not an equality: main's index before b136 had 1037 of 1037 offered (638 by capture) and 1075 of 1075 in the
  // catalogue (671 by capture), 10914 verses
  it('the front page count: 1037 of 1037 offered, at least 640 by capture (catalogue 673), 10914 verses (after b136)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(640);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(673);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Common Melody coverage (verify plan phase 2): b136 adds 18 index entries whole in Common Melody (603 -> 621)
  it('at least 621 index entries are whole in Common Melody (603 before b136)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(621);
  });
});

// reference b137: verify plan phase 2, ten readings whole in Common Melody (speak-b137)
describe('the committed index on the b137 readings', () => {
  /** the option of `row` named `key` whose first tab reads `first` */
  const at = (row: string, key: string, first?: string, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    const i = r.options.findIndex((o) => o.name === key && (!first || o.parts[0]?.raw === first));
    expect(i, `${row} ${key}`).toBeGreaterThanOrEqual(0);
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const SOME = 'Pesach Shabbat Chol HaMoed (Some - EZE37:1-37:17) ';
  it('the three catalogue captures: each line whole in Common Melody, by capture', () => {
    for (const [row, key, m] of [['Pesach', SOME, 17], ['Ki Teitzei', 'Shabbat afternoon (Ki Tavo)', 15]] as const)
      expect(at(row, key), `${row} ${key}`).toMatchObject({ n: m, m, level: 'verified', by: 'capture' });
    const b = at("B'har+B'chukotai", 'Shabbat Triennial year 3', 'LEV27:1-27:4');
    expect(whole(b)).toBe(true);
    expect(b).toMatchObject({ level: 'verified', by: 'capture' });
  });
  it('the seven custom captures: NUM29:22-29:23, LEV16:24-16:25, LEV16:26-16:26, LEV18:25-18:26, LEV19:3-19:3, LEV18:21-18:22 and NUM19:13-19:13 in Common Melody, by capture', () => {
    for (const [range, n] of [['NUM29:22-29:23', 2], ['LEV16:24-16:25', 2], ['LEV16:26-16:26', 1], ['LEV18:25-18:26', 2], ['LEV19:3-19:3', 1],
      ['LEV18:21-18:22', 2], ['NUM19:13-19:13', 1]] as const)
      expect(rangeBadge(index, customCatalog([{ name: 'r', type: 'torah', slots: { KOHEN: range } }])[0].options[0], CM), range).toMatchObject({ level: 'verified', n, m: n, checked: true, by: 'capture' });
  });
  it("lines that read the same verses are whole in Common Melody too (Pesach's Some EZE36:37-37:17 Haftarah, B'chukotai's Triennial year 3, Ki Tavo's Weekday, Sukkot's Diaspora Intermed. Day 2, Yom Kippur's four Some Sephardim and Minchah lines, Acharei+K'doshim's year 2, Chukkat's year 1)", () => {
    for (const [row, key, first] of [['Pesach', 'Pesach Shabbat Chol HaMoed (Some - EZE36:37-37:17) '], ["B'chukotai", 'Shabbat Triennial year 3'],
      ['Ki Tavo', 'Weekday'], ['Sukkot', 'Diaspora - Intermed. Day 2 - weekday'], ['Yom Kippur', 'Shacharit-Some Sephardim-Standard Melody'],
      ['Yom Kippur', 'Shabbat Yom Kippur-Shacharit-Some Sephardim-Std. Melody'], ['Yom Kippur', 'Minchah-Standard Melody (Many Congregations)'],
      ['Yom Kippur', 'Minchah-Standard Melody - Some Sephardim'], ["Acharei+K'doshim", 'Shabbat Triennial year 2', 'LEV17:8-17:12'],
      ['Chukkat', 'Shabbat Triennial year 1', 'NUM19:1-19:6']] as const)
      expect(whole(at(row, key, first)), `${row} ${key}`).toBe(true);
  });
  it('red: a capture credits its own melody only', () => {
    expect(at('Ki Teitzei', 'Shabbat afternoon (Ki Tavo)', undefined, 'ashkenazic-spiro').by).not.toBe('capture');
    // was Binder; reference b207 (items 9 and 10) captured both "(Some - ...)" haftarot in Binder
    expect(at('Pesach', SOME, undefined, 'ashkenazic-spiro').by).not.toBe('capture');
  });
  // a floor, not an equality: main's index before b137 had 1037 of 1037 offered (640 by capture) and 1075 of 1075 in the
  // catalogue (673 by capture), 10914 verses
  it('the front page count: 1037 of 1037 offered, at least 643 by capture (catalogue 676), 10914 verses (after b137)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(643);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(676);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Common Melody coverage (verify plan phase 2): b137 adds 15 index entries whole in Common Melody (621 -> 636)
  it('at least 636 index entries are whole in Common Melody (621 before b137)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(636);
  });
});

// reference b138: verify plan phase 2, six readings whole in Common Melody (speak-b138)
describe('the committed index on the b138 readings', () => {
  /** the option of `row` named `key` whose first tab reads `first` */
  const at = (row: string, key: string, first?: string, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    const i = r.options.findIndex((o) => o.name === key && (!first || o.parts[0]?.raw === first));
    expect(i, `${row} ${key}`).toBeGreaterThanOrEqual(0);
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  it('the six captures: each line whole in Common Melody, by capture', () => {
    for (const [row, key, m] of [['Eikev', "Shabbat afternoon (R'eh)", 17], ["R'eh", 'Shabbat afternoon (Shoftim)', 18], ['Yom Kippur', 'Shacharit', 22],
      ['Vayeitzei', 'Most Ashkenazim (HOS12:13-14:10)', 28], ['Nitzavim', 'Haftarah', 23]] as const)
      expect(at(row, key), `${row} ${key}`).toMatchObject({ n: m, m, level: 'verified', by: 'capture' });
    const b = at('Vayakhel', 'Shabbat Triennial year 1', 'EXO35:1-35:3');
    expect(whole(b)).toBe(true);
    expect(b).toMatchObject({ level: 'verified', by: 'capture' });
  });
  it("lines that read the same verses are whole in Common Melody too (R'eh's and Shoftim's Weekday, Nitzavim+Vayeilech's Haftarah, Vayeitzei's Some Ashkenazim, Yom Kippur's Shacharit - Alternate, Vayakhel's Triennial years 2 and 3)", () => {
    for (const [row, key, first] of [["R'eh", 'Weekday'], ['Shoftim', 'Weekday'], ['Nitzavim+Vayeilech', 'Haftarah'],
      ['Vayeitzei', 'Some Ashkenazim (HOS12:13-14:10;JOE2:26-27)'], ['Yom Kippur', 'Shacharit - Alternate'],
      ['Vayakhel', 'Shabbat Triennial year 2', 'EXO35:1-35:3'], ['Vayakhel', 'Shabbat Triennial year 3', 'EXO35:1-35:3']] as const)
      expect(whole(at(row, key, first)), `${row} ${key}`).toBe(true);
  });
  // (by: 'capture' is the reading's, in any melody: Eikev's line was captured in Binder before, so the red counts verses)
  it('red: a capture credits its own melody only (no verse of these lines counts in Spiro from it)', () => {
    for (const [row, key, first] of [['Yom Kippur', 'Shacharit'], ['Vayakhel', 'Shabbat Triennial year 1', 'EXO35:1-35:3'], ['Nitzavim', 'Haftarah']] as const)
      expect(at(row, key, first, 'ashkenazic-spiro').n ?? 0, `${row} ${key}`).toBe(0);
  });
  // a floor, not an equality: main's index before b138 had 1037 of 1037 offered (643 by capture) and 1075 of 1075 in the
  // catalogue (676 by capture), 10914 verses; b138's six lines were each Verified by a capture already (in another melody)
  it('the front page count: 1037 of 1037 offered, at least 643 by capture (catalogue 676), 10914 verses (after b138)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(643);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(676);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Common Melody coverage (verify plan phase 2): b138 adds 22 index entries whole in Common Melody (636 -> 658)
  it('at least 658 index entries are whole in Common Melody (636 before b138)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(658);
  });
});

// reference b139: verify plan phase 2, five readings whole in Common Melody (speak-b139)
describe('the committed index on the b139 readings', () => {
  /** the option of `row` named `key` whose first tab reads `first` */
  const at = (row: string, key: string, first?: string, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    const i = r.options.findIndex((o) => o.name === key && (!first || o.parts[0]?.raw === first));
    expect(i, `${row} ${key}`).toBeGreaterThanOrEqual(0);
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  it('the five captures: each line whole in Common Melody, by capture', () => {
    for (const [row, key, first] of [["Sh'mini Atzeret", 'Haftarat Simchat Torah-Israel: Ashkenazim and Chabad'], ['Mattot+Masei', 'Most Ashkenazim'],
      ['Chukkat+Balak', 'Shabbat Triennial year 3', 'NUM22:39-23:5'], ['Chukkat', 'Shabbat Triennial year 2', 'NUM20:22-21:3'],
      ['Chukkat', 'Shabbat Triennial year 2', 'NUM21:11-21:13']] as const) {
      const b = at(row, key, first);
      expect(whole(b), `${row} ${key} ${first ?? ''}`).toBe(true);
      expect(b, `${row} ${key} ${first ?? ''}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
  });
  it("lines that read the same verses are whole in Common Melody too (Simchat Torah's Most Ashkenazim and Chabad, Masei's Most Ashkenazim, Balak's Triennial year 3, Chukkat's Triennial year 3 on both verse sets)", () => {
    for (const [row, key, first] of [['Simchat Torah', 'Haftarat Simchat Torah: Most Ashkenazim and Chabad'], ['Masei', 'Most Ashkenazim'],
      ['Balak', 'Shabbat Triennial year 3', 'NUM22:39-23:5'], ['Chukkat', 'Shabbat Triennial year 3', 'NUM20:22-21:3'],
      ['Chukkat', 'Shabbat Triennial year 3', 'NUM21:11-21:13']] as const)
      expect(whole(at(row, key, first)), `${row} ${key}`).toBe(true);
  });
  it('red: a capture credits its own melody only (no verse of these lines counts in Spiro from it)', () => {
    for (const [row, key, first] of [["Sh'mini Atzeret", 'Haftarat Simchat Torah-Israel: Ashkenazim and Chabad'], ['Chukkat', 'Shabbat Triennial year 2', 'NUM21:11-21:13']] as const)
      expect(at(row, key, first, 'ashkenazic-spiro').n ?? 0, `${row} ${key}`).toBe(0);
  });
  // a floor, not an equality: main's index before b139 had 1037 of 1037 offered (643 by capture) and 1075 of 1075 in the
  // catalogue (676 by capture), 10914 verses; b139 adds 9 readings verified by a capture of themselves (652; catalogue 685)
  it('the front page count: 1037 of 1037 offered, at least 652 by capture (catalogue 685), 10914 verses (after b139)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(652);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(685);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Common Melody coverage (verify plan phase 2): b139 adds 18 index entries whole in Common Melody (658 -> 676)
  it('at least 676 index entries are whole in Common Melody (658 before b139)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(676);
  });
});

// reference b140: verify plan phase 2, seven readings whole in Common Melody (speak-b140)
describe('the committed index on the b140 readings', () => {
  /** the option of `row` named `key` whose tabs start with `first` (one or more ranges, space-separated) */
  const at = (row: string, key: string, first?: string, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    const i = r.options.findIndex((o) => o.name === key && (!first || `${o.parts.map((p) => p.raw).join(' ')} `.startsWith(`${first} `)));
    expect(i, `${row} ${key}`).toBeGreaterThanOrEqual(0);
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  it('the six catalogue captures: each line whole in Common Melody, by capture', () => {
    for (const [row, key, first] of [['Purim', 'Purim'], ['Rosh Hashanah', 'Haftarah Rosh Hashanah Day 1 (Alt: Nehemiah 7:72)'],
      ['Vayeilech', 'Most Ashkenazim:Between Rosh Hashanah and Yom Kippur'], ["Va'etchanan", 'Shabbat afternoon (Eikev)'],
      ["B'har", 'Shabbat Triennial year 2', 'LEV25:29-25:34'], ["B'har", 'Shabbat Triennial year 1', 'LEV25:1-25:3 LEV25:4-25:7 LEV25:8-25:10']] as const) {
      const b = at(row, key, first);
      expect(whole(b), `${row} ${key} ${first ?? ''}`).toBe(true);
      expect(b, `${row} ${key} ${first ?? ''}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
  });
  it("lines that read the same verses are whole in Common Melody too (Eikev's Weekday, Ha'azinu's Most Ashkenazim, B'har's Triennial year 3 on both verse sets, B'har+B'chukotai's Triennial year 1)", () => {
    for (const [row, key, first] of [['Eikev', 'Weekday'], ["Ha'azinu", 'Most Ashkenazim :Between Rosh Hashanah and Yom Kippur'],
      ["B'har", 'Shabbat Triennial year 3', 'LEV25:1-25:3'], ["B'har", 'Shabbat Triennial year 3', 'LEV25:29-25:34'],
      ["B'har+B'chukotai", 'Shabbat Triennial year 1', 'LEV25:1-25:3']] as const)
      expect(whole(at(row, key, first)), `${row} ${key}`).toBe(true);
  });
  it('red: a capture credits its own melody only (no verse of these lines counts in Spiro from it)', () => {
    for (const [row, key, first] of [['Purim', 'Purim'], ["B'har", 'Shabbat Triennial year 2', 'LEV25:29-25:34']] as const)
      expect(at(row, key, first, 'ashkenazic-spiro').n ?? 0, `${row} ${key}`).toBe(0);
  });
  // a floor, not an equality: main's index before b140 had 1037 of 1037 offered (652 by capture) and 1075 of 1075 in the
  // catalogue (685 by capture), 10914 verses; b140 adds 3 readings verified by a capture of themselves (655; catalogue 688)
  it('the front page count: 1037 of 1037 offered, at least 655 by capture (catalogue 688), 10914 verses (after b140)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(655);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(688);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Common Melody coverage (verify plan phase 2): b140 adds 12 index entries whole in Common Melody (676 -> 688)
  it('at least 688 index entries are whole in Common Melody (676 before b140)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(688);
  });
});

// reference b141: verify plan phase 2, five readings whole in Common Melody (speak-b141)
describe('the committed index on the b141 readings', () => {
  /** every option of `row` named `key` whose tabs start with `first` (one or more ranges, space-separated), as badges */
  const all = (row: string, key: string, first?: string, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    const is = r.options.flatMap((o, i) => (o.name === key && (!first || `${o.parts.map((p) => p.raw).join(' ')} `.startsWith(`${first} `)) ? [i] : []));
    expect(is.length, `${row} ${key}`).toBeGreaterThan(0);
    return is.map((i) => badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style));
  };
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  it('the four catalogue captures: each line whole in Common Melody, by capture (Balak\'s year 2 line on both of its cycle rows)', () => {
    for (const [row, key, first] of [['Yom Kippur', 'Shacharit Reform  Alt.-Standard Melody'], ['Balak', 'Shabbat Triennial year 2', 'NUM22:39-22:41'],
      ['Masei', 'Shabbat Triennial year 1', 'NUM33:1-33:3'], ['Sukkot', 'Diaspora - Shabbat Day 1']] as const) {
      const bs = all(row, key, first);
      if (row === 'Balak') expect(bs.length).toBe(2);
      for (const b of bs) {
        expect(whole(b), `${row} ${key} ${first ?? ''}`).toBe(true);
        expect(b, `${row} ${key} ${first ?? ''}`).toMatchObject({ level: 'verified', by: 'capture' });
      }
    }
  });
  it("lines that read the same verses are whole in Common Melody too (Yom Kippur's Shabbat Reform line, Masei's year 2, Sukkot's Day 1, Day 2 and Israel lines)", () => {
    for (const [row, key, first] of [['Yom Kippur', 'Shabbat Shacharit Reform-Standard Melody'], ['Masei', 'Shabbat Triennial year 2', 'NUM33:1-33:3'],
      ['Sukkot', 'Diaspora - Day 1'], ['Sukkot', 'Diaspora - Day 1 - Some Sephardim'], ['Sukkot', 'Diaspora - Shabbat Day 2'], ['Sukkot', 'Diaspora - Day 2'],
      ['Sukkot', 'Diaspora - Day 2 - Some Sephardim'], ['Sukkot', 'Israel - Shabbat Day 1'], ['Sukkot', 'Israel - Day 1'],
      ['Sukkot', 'Israel - Day 1 - Some Sephardim']] as const)
      for (const b of all(row, key, first)) expect(whole(b), `${row} ${key}`).toBe(true);
  });
  it('red: a capture credits its own melody only (no verse of these lines counts in Spiro from it)', () => {
    for (const [row, key, first] of [['Yom Kippur', 'Shacharit Reform  Alt.-Standard Melody'], ['Masei', 'Shabbat Triennial year 1', 'NUM33:1-33:3']] as const)
      for (const b of all(row, key, first, 'ashkenazic-spiro')) expect(b.n ?? 0, `${row} ${key}`).toBe(0);
  });
  // a floor, not an equality: main's index before b141 had 1037 of 1037 offered (655 by capture) and 1075 of 1075 in the
  // catalogue (688 by capture), 10914 verses; b141 adds 5 readings verified by a capture of themselves (660; catalogue 693)
  it('the front page count: 1037 of 1037 offered, at least 660 by capture (catalogue 693), 10914 verses (after b141)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(660);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(693);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Common Melody coverage (verify plan phase 2): b141 adds 17 index entries whole in Common Melody (688 -> 705)
  it('at least 705 index entries are whole in Common Melody (688 before b141)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(705);
  });
});

// reference b142: verify plan phase 2, six readings whole in Common Melody (speak-b142)
describe('the committed index on the b142 readings', () => {
  /** every option of `row` named `key` whose tabs start with `first` (one or more ranges, space-separated), as badges */
  const all = (row: string, key: string, first?: string, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    const is = r.options.flatMap((o, i) => (o.name === key && (!first || `${o.parts.map((p) => p.raw).join(' ')} `.startsWith(`${first} `)) ? [i] : []));
    expect(is.length, `${row} ${key}`).toBeGreaterThan(0);
    return is.map((i) => badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style));
  };
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  it("the three catalogue captures: each line whole in Common Melody, by capture (Tazria's year 2 line whole on both of its cycle rows, the captured one by capture)", () => {
    for (const [row, key, first] of [['Pesach', 'Diaspora - Day 1 (Shabbat)'], ["Tazria+M'tzora", 'Shabbat Triennial year 3', 'LEV14:33-14:38'],
      ['Tazria', 'Shabbat Triennial year 2', 'LEV13:29-13:34']] as const) {
      const bs = all(row, key, first);
      if (row === 'Tazria') expect(bs.length).toBe(2);
      for (const b of bs) {
        expect(whole(b), `${row} ${key} ${first ?? ''}`).toBe(true);
        expect(b.level, `${row} ${key} ${first ?? ''}`).toBe('verified');
      }
      // the row captured is credited by capture; Tazria's other year 2 row (another cycle row) reads the same verses: by verses
      expect(bs.filter((b) => b.by === 'capture').length, `${row} ${key}`).toBe(1);
    }
  });
  it("lines that read the same verses are whole in Common Melody too (Pesach's Day 1 lines and Day 2, Bo's and M'tzora's year 3, Tazria's year 3)", () => {
    for (const [row, key, first] of [['Pesach', 'Diaspora - Day 1 (Weekday)'], ['Pesach', 'Israel - Day 1 (Weekday)'], ['Pesach', 'Israel - Day 1 (Shabbat)'],
      ['Pesach', 'Diaspora - Day 2'], ['Bo', 'Shabbat Triennial year 3', 'EXO12:29-12:32'], ["M'tzora", 'Shabbat Triennial year 3', 'LEV14:33-14:38'],
      ['Tazria', 'Shabbat Triennial year 3', 'LEV13:29-13:34']] as const)
      for (const b of all(row, key, first)) expect(whole(b), `${row} ${key}`).toBe(true);
  });
  it('red: a capture credits its own melody only (no verse of these lines counts in Spiro from it)', () => {
    for (const [row, key, first] of [['Pesach', 'Diaspora - Day 1 (Shabbat)'], ['Tazria', 'Shabbat Triennial year 2', 'LEV13:29-13:34']] as const)
      for (const b of all(row, key, first, 'ashkenazic-spiro')) expect(b.n ?? 0, `${row} ${key}`).toBe(0);
  });
  // a floor, not an equality: main's index before b142 had 1037 of 1037 offered (660 by capture) and 1075 of 1075 in the
  // catalogue (693 by capture), 10914 verses; b142 adds 2 readings verified by a capture of themselves (662; catalogue 695)
  it('the front page count: 1037 of 1037 offered, at least 662 by capture (catalogue 695), 10914 verses (after b142)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(662);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(695);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Common Melody coverage (verify plan phase 2): b142 adds 20 index entries whole in Common Melody (705 -> 725)
  it('at least 725 index entries are whole in Common Melody (705 before b142)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(725);
  });
});

// reference b143: verify plan phase 2, seven readings whole in Common Melody (speak-b143); item 7 a deliberate known diff
describe('the committed index on the b143 readings', () => {
  /** every option of `row` named `key` whose tabs start with `first` (one or more ranges, space-separated), as badges */
  const all = (row: string, key: string, first?: string, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    const is = r.options.flatMap((o, i) => (o.name === key && (!first || `${o.parts.map((p) => p.raw).join(' ')} `.startsWith(`${first} `)) ? [i] : []));
    expect(is.length, `${row} ${key}`).toBeGreaterThan(0);
    return is.map((i) => badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style));
  };
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  // the index entries (reading~option[~maftir]) b143 makes whole in Common Melody: the two lines captured (Tazria = its
  // first "Shabbat" option, B'chukotai~2 = Triennial year 1) and the options and date-specific Maftir entries that sing the
  // same verses the same way (Tazria's triennial lines, Tazria+M'tzora's year 1, B'chukotai's years 2 and 3, B'har+B'chukotai)
  const NEW = ['Tazria', "B'chukotai~2", "B'chukotai~4", "B'chukotai~6", "B'har+B'chukotai~4", "Tazria+M'tzora~2", "Tazria+M'tzora~2~m13",
    'Tazria~0~m22', 'Tazria~1', 'Tazria~1~m22', 'Tazria~10', 'Tazria~10~m22', 'Tazria~3', 'Tazria~3~m22', 'Tazria~4', 'Tazria~4~m22', 'Tazria~6', 'Tazria~6~m22',
    'Tazria~7', 'Tazria~7~m22', 'Tazria~9', 'Tazria~9~m22'];
  it('the two catalogue captures: each line whole in Common Melody, by capture', () => {
    const tz = sedrot.find((x) => x.name === 'Tazria')!, bc = sedrot.find((x) => x.name === "B'chukotai")!;
    expect([tz.options[0].name, tz.options[0].parts[0].raw]).toEqual(['Shabbat', 'LEV12:1-13:5']);
    expect([bc.options[2].name, bc.options[2].parts[0].raw]).toEqual(['Shabbat Triennial year 1', 'LEV26:3-26:5']);
    for (const [row, i] of [['Tazria', 0], ["B'chukotai", 2]] as const) {
      const r = sedrot.find((x) => x.name === row)!;
      const b = badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), CM);
      expect(whole(b), row).toBe(true);
      expect(b, row).toMatchObject({ level: 'verified', by: 'capture' });
    }
  });
  it("22 index entries whole in Common Melody that main's index had not (Tazria's lines, both of its Shabbat options, B'chukotai's triennial lines, Tazria+M'tzora's and B'har+B'chukotai's)", () => {
    for (const k of NEW) {
      const r = index.readings[k];
      expect(r, k).toBeDefined();
      expect(r.m > 0 && r.s[CM] === r.m, k).toBe(true);
    }
  });
  // item 7 was 12 of 13 in Common Melody, all but Gen 50:21 (the original never sang it as the end of Sheini), until reference b218-1
  // captured Gen 50:21 alone (custom Rishon) in Common Melody: whole by its verses' witnesses since, b143-7 staying a known diff (E44);
  // the red moves to Spiro (no plan phase targets it)
  it('item 7 (deliberate known diff): Yom Kippur "Minchah-Standard Melody (Alt. Mishk. Hanefesh)" is 13 of 13 in Common Melody since b218-1 (Gen 50:21 alone); not whole in Spiro', () => {
    const [b] = all('Yom Kippur', 'Minchah-Standard Melody (Alt. Mishk. Hanefesh)');
    expect([b.n, b.m]).toEqual([13, 13]);
    expect(b.level).toBe('verified');
    const [sp] = all('Yom Kippur', 'Minchah-Standard Melody (Alt. Mishk. Hanefesh)', undefined, 'ashkenazic-spiro');
    expect(sp.m).toBe(13);
    expect(sp.n === sp.m).toBe(false);
  });
  // a floor, not an equality: main's index before b143 (after b142) had 1037 of 1037 offered (662 by capture), catalogue
  // 695, 10914 verses; b143's two catalogue readings were already verified by a capture of themselves in Idelsohn, so these stay
  it('the front page count: 1037 of 1037 offered, at least 662 by capture (catalogue 695), 10914 verses (after b143)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(662);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(695);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Common Melody coverage (verify plan phase 2): b143 adds 22 index entries whole in Common Melody (725 -> 747)
  it('at least 747 index entries are whole in Common Melody (725 before b143)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(747);
  });
});

// reference b144: verify plan phase 2, seven readings whole in Common Melody (speak-b144)
describe('the committed index on the b144 readings', () => {
  /** every option of `row` named `key` whose tabs start with `first` (one or more ranges, space-separated), as badges */
  const all = (row: string, key: string, first?: string, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    const is = r.options.flatMap((o, i) => (o.name === key && (!first || `${o.parts.map((p) => p.raw).join(' ')} `.startsWith(`${first} `)) ? [i] : []));
    expect(is.length, `${row} ${key}`).toBeGreaterThan(0);
    return is.map((i) => badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style));
  };
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const HAFT = [['Vayishlach', '(Hosea 11:7-12:12-some Ashkenazim)'], ['Yitro', 'Sephardim and Chabad'], ["B'reisheet", 'Sephardim, Chabad and Frankfurt a.M.'],
    ['Vaychi', 'Haftarah'], ['Bo', 'Haftarah'], ['Vayeishev', 'Haftarah']] as const;
  it('the six haftarot captured: each line whole in Common Melody and Verified, by capture', () => {
    for (const [row, key] of HAFT) {
      const bs = all(row, key);
      expect(bs.length, `${row} ${key}`).toBe(1);
      expect(whole(bs[0]), `${row} ${key}`).toBe(true);
      expect(bs[0].level, `${row} ${key}`).toBe('verified');
      expect(bs[0].by, `${row} ${key}`).toBe('capture');
    }
  });
  it("Vayakhel's Shabbat Triennial year 3 (both cycle rows) and year 2, the same seven tabs: whole in Common Melody and Verified", () => {
    const y3 = all('Vayakhel', 'Shabbat Triennial year 3', 'EXO36:20-36:30'), y2 = all('Vayakhel', 'Shabbat Triennial year 2', 'EXO36:20-36:30');
    expect([y3.length, y2.length]).toEqual([2, 1]);
    for (const b of [...y3, ...y2]) {
      expect(whole(b)).toBe(true);
      expect(b.level).toBe('verified');
    }
    expect(y3.some((b) => b.by === 'capture')).toBe(true);
  });
  it('red: a capture credits its own melody only (no verse of these lines counts in Spiro from it)', () => {
    for (const [row, key] of [['Yitro', 'Sephardim and Chabad'], ['Vaychi', 'Haftarah'], ['Bo', 'Haftarah']] as const)
      for (const b of all(row, key, undefined, 'ashkenazic-spiro')) expect(b.n ?? 0, `${row} ${key}`).toBe(0);
  });
  // a floor, not an equality: main's index before b144 (after b143) had 1037 of 1037 offered (662 by capture) and 1075 of 1075 in the
  // catalogue (695 by capture), 10914 verses; b144 adds 3 readings verified by a capture of themselves (665; catalogue 698:
  // the other four haftarot were Verified by a capture already, in another melody)
  it('the front page count: 1037 of 1037 offered, at least 665 by capture (catalogue 698), 10914 verses (after b144)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(665);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(698);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Common Melody coverage (verify plan phase 2): b144 adds 15 index entries whole in Common Melody (747 -> 762)
  it('at least 762 index entries are whole in Common Melody (747 before b144)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(762);
  });
});

// reference b145: verify plan phase 2, six readings whole in Common Melody (speak-b145): five haftarot and Yitro's Triennial year 2
describe('the committed index on the b145 readings', () => {
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the six lines captured, by option index (pinned to their names and first ranges: a positive control on the referent)
  const CAPTURED = [["Sh'mini Atzeret", 8, "Haftarat Sh'mini Atzeret-Diaspora: Sephardim and Chabad", '1KI8:54-8:66'],
    ['Ki Tissa', 10, 'Most Ashkenazim', '1KI18:1-18:39'], ["Sh'mini Atzeret", 7, "Haftarat Sh'mini Atzeret-Diaspora: Most Ashkenazim", '1KI8:54-9:1'],
    ['Vayishlach', 10, '(Obadiah 1:1-1:21)', 'OBA1:1-1:21'], ["B'har", 15, 'Chabad', 'JER32:6-32:22'],
    ['Yitro', 4, 'Shabbat Triennial year 2', 'EXO19:1-19:6']] as const;
  // the index entries b145 makes whole in Common Melody: the six lines captured, Ki Tissa's Sephardim and Chabad haftarah
  // (1Ki 18:20-39, inside item 2) and Yitro's year 3 (the same tabs as year 2)
  const NEW = ["B'har~15", 'Ki Tissa~10', 'Ki Tissa~11', "Sh'mini Atzeret~7", "Sh'mini Atzeret~8", 'Vayishlach~10', 'Yitro~4', 'Yitro~6'];
  it('the six catalogue captures: each line whole in Common Melody, by capture', () => {
    for (const [row, i, name, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name.replace(/^Haftarah: /, ''), o.parts[0].raw], `${row}~${i}`).toEqual([name, first]);
      const b = badge(row, i);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
  });
  it("Ki Tissa's Sephardim and Chabad haftarah (by the verses) and Yitro's year 3 (by capture: our call for it is item 6's) are whole in Common Melody", () => {
    for (const [row, i, by] of [['Ki Tissa', 11, 'verses'], ['Yitro', 6, 'capture']] as const) {
      const b = badge(row, i);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by });
    }
    // red: Spiro was not captured, so neither line counts a verse in it
    for (const [row, i] of [['Ki Tissa', 11], ['Yitro', 6]] as const) expect(badge(row, i, 'ashkenazic-spiro').n ?? 0, `${row}~${i}`).toBe(0);
  });
  it("8 index entries whole in Common Melody that main's index had not", () => {
    for (const k of NEW) {
      const r = index.readings[k];
      expect(r, k).toBeDefined();
      expect(r.m > 0 && r.s[CM] === r.m, k).toBe(true);
    }
  });
  // a floor, not an equality: main's index before b145 (after b144) had 1037 of 1037 offered (665 by capture), catalogue
  // 698, 10914 verses; each b145 reading was already verified by a capture of itself in another melody, so these stay
  it('the front page count: 1037 of 1037 offered, at least 665 by capture (catalogue 698), 10914 verses (after b145)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(665);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(698);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Common Melody coverage (verify plan phase 2): b145 adds 8 index entries whole in Common Melody (762 -> 770, after b144)
  it('at least 770 index entries are whole in Common Melody (762 before b145)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(770);
  });
});

// reference b146: verify plan phase 2, seven readings whole in Common Melody (speak-b146)
describe('the committed index on the b146 readings', () => {
  const CAUGHT = [['Torah', 'DEU4:25-4:29 DEU4:30-4:35 DEU4:36-4:40'], ['Haftarah', 'ISA10:32-12:6'], ['Haftarah', '2KI23:1-23:9 2KI23:21-23:25'],
    ['Haftarah', '2SA6:1-6:19'], ['Haftarah', 'ISA51:12-52:12'], ['Haftarah', 'JOS3:5-3:7 JOS5:2-5:15 JOS6:1-6:1 JOS6:27-6:27'],
    ['Torah', 'GEN49:1-49:4 GEN49:5-49:7 GEN49:8-49:12 GEN49:13-49:15 GEN49:16-49:18 GEN49:19-49:21 GEN49:22-49:26']] as const;
  it('the seven readings captured: each whole in Common Melody and Verified', () => {
    for (const [type, raws] of CAUGHT) {
      const b = badgeOf(type, raws);
      expect([b.level, b.n === b.m && (b.m ?? 0) > 0], raws).toEqual(['verified', true]);
    }
  });
  it("Tisha B'Av Shacharit is Verified by a capture of itself (main had it in Propis and Idelsohn, not Common Melody)", () => {
    expect(badgeOf('Torah', CAUGHT[0][1]).by).toBe('capture');
  });
  it('red: a capture credits its own melody only (no verse of the Pesach Day 8 or Shoftim haftarah counts in Spiro from it)', () => {
    for (const raws of ['ISA10:32-12:6', 'ISA51:12-52:12']) expect(badgeOf('Haftarah', raws, 'ashkenazic-spiro').n ?? 0, raws).toBe(0);
  });
  // a floor, not an equality: main's index before b146 (after b145) had 1037 of 1037 offered (665 by capture) and 1075 of 1075 in
  // the catalogue (698 by capture), 10914 verses; b146 adds 1 reading verified by a capture of itself (Tisha B'Av Shacharit: 666;
  // catalogue 699: the other six were Verified by a capture already, in another melody)
  it('the front page count: 1037 of 1037 offered, at least 666 by capture (catalogue 699), 10914 verses (after b146)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(666);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(699);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Common Melody coverage (verify plan phase 2): b146 adds 7 index entries whole in Common Melody (770 -> 777, after b145)
  it('at least 777 index entries are whole in Common Melody (770 before b146)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(777);
  });
});

// reference b147: verify plan phase 2, four readings whole in Common Melody (speak-b147): Mishpatim 2025's haftarah (-1y), Chukkat
// 2028's Shabbat (+1y), Vayeira's Sephardim and Frankfurt a.M. haftarah, Yitro's Most Ashkenazim haftarah
describe('the committed index on the b147 readings', () => {
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the four lines captured, by option index (pinned to their names and first ranges: a positive control on the referent)
  const CAPTURED = [['Mishpatim', 14, 'Haftarah', 'JER34:8-34:22'], ['Chukkat', 3, 'Shabbat', 'NUM19:1-19:17'],
    ['Vayeira', 11, 'Sephardim and Frankfurt a.M.', '2KI4:1-4:23'], ['Yitro', 10, 'Most Ashkenazim', 'ISA6:1-7:6']] as const;
  // the index entries b147 makes whole in Common Melody: the four lines captured, the Triennial year 1 lines of Chukkat and
  // Chukkat+Balak that read inside item 2 (NUM19:1-21:20), and Chukkat's two with their Maftir row (~m5: NUM21:34-22:1)
  const NEW = ['Chukkat+Balak~2', 'Chukkat~14', 'Chukkat~14~m5', 'Chukkat~3', 'Chukkat~3~m5', 'Mishpatim~14', 'Vayeira~11', 'Yitro~10'];
  it('the four catalogue captures: each line whole in Common Melody, by capture', () => {
    for (const [row, i, name, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name.replace(/^Haftarah: /, ''), o.parts[0].raw], `${row}~${i}`).toEqual([name, first]);
      const b = badge(row, i);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
  });
  it("Chukkat's and Chukkat+Balak's Shabbat Triennial year 1 (NUM19:1-21:20, inside item 2) are whole in Common Melody", () => {
    for (const [row, i] of [['Chukkat', 14], ['Chukkat+Balak', 2]] as const) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw, o.parts.at(-1)!.raw], `${row}~${i}`).toEqual(['Shabbat Triennial year 1', 'NUM19:1-19:9', 'NUM21:10-21:20']);
      const b = badge(row, i);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b.level, `${row}~${i}`).toBe('verified');
    }
    // red: Spiro was not captured, so neither line counts a verse in it
    for (const [row, i] of [['Chukkat', 14], ['Chukkat+Balak', 2]] as const) expect(badge(row, i, 'ashkenazic-spiro').n ?? 0, `${row}~${i}`).toBe(0);
    // red: Vayeira's Most Ashkenazim haftarah (2Ki 4:1-37) held item 3's 23 verses only, so it was not whole (until reference b161 2
    // captured it whole in Common Melody: moved to Spiro, which item 3 does not credit)
    expect(whole(badge('Vayeira', 10, 'ashkenazic-spiro')), 'Vayeira~10').toBe(false);
  });
  it("8 index entries whole in Common Melody that main's index had not", () => {
    for (const k of NEW) {
      const r = index.readings[k];
      expect(r, k).toBeDefined();
      expect(r.m > 0 && r.s[CM] === r.m, k).toBe(true);
    }
  });
  // a floor, not an equality: main's index before b147 (after b146) had 1037 of 1037 offered (666 by capture), catalogue
  // 699, 10914 verses; each b147 reading was already verified by a capture of itself in another melody, so these stay
  it('the front page count: 1037 of 1037 offered, at least 666 by capture (catalogue 699), 10914 verses (after b147)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(666);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(699);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Common Melody coverage (verify plan phase 2): b147 adds 8 index entries whole in Common Melody (777 -> 785)
  it('at least 785 index entries are whole in Common Melody (777 before b147)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(785);
  });
});

// tt-sfbi: the front page's denominator is the readings the original offers, proven, from one list with a reason per
// entry (src/core/catalog/unoffered.ts, shared with tests/corpus/m7-picker.test.ts's reachability pin)
describe('the front page count: the readings the original offers (tt-sfbi)', () => {
  const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
  const all = sedrot.flatMap((r) => r.options.flatMap((o, i) => (o.type !== 'Maftir' && o.parts.length ? [optionKey(r.name, i)] : [])));
  it('the catalogue is non-empty and names every unoffered entry once (positive control)', () => {
    expect(all.length).toBe(1075);
    expect(UNOFFERED_KEYS.size).toBe(UNOFFERED.length); // no entry twice
    expect([...UNOFFERED_KEYS].filter((k) => !all.includes(k))).toEqual([]);
    expect(UNOFFERED.every((u) => u.reason.length > 20 && (u.group === 'A' || u.group === 'C'))).toBe(true);
  });
  it('the denominator is the catalogue less the proven-unoffered set: 1075 - 38 = 1037, all verified', () => {
    const st = index.stats!;
    expect(st.catalogue!.total).toBe(all.length);
    expect(st.total).toBe(all.length - UNOFFERED.length);
    expect(UNOFFERED.length).toBe(38); // the set as proven on 2026-12-13: adding or removing an entry is a decision (tt-sfbi)
    expect(st.total).toBe(1037);
    expect(st.verified).toBe(st.total);
    expect(st.byCapture).toBeLessThanOrEqual(st.catalogue!.byCapture);
  });
  it('the Megillot rule: the "Megillot" reading\'s five options are counted, with the ranges of the five separate READINGs left out', () => {
    const byName = new Map(sedrot.map((r) => [r.name, r]));
    const ranges = (o: SedrotOption) => o.parts.map((p) => JSON.stringify(p.range)).join(' ');
    const meg = byName.get('Megillot')!.options.map(ranges);
    const separate = UNOFFERED.filter((u) => u.reason.startsWith('Megillot:'));
    expect(separate.length).toBe(5);
    for (const u of separate) {
      expect(UNOFFERED_KEYS.has(optionKey('Megillot', meg.indexOf(ranges(byName.get(u.reading)!.options[u.idx]))))).toBe(false);
      expect(meg).toContain(ranges(byName.get(u.reading)!.options[u.idx]));
    }
    expect(meg.length).toBe(5);
  });
});

// reference b148: verify plan phase 2, six readings whole in Common Melody (speak-b148), all byte for byte
describe('the committed index on the b148 readings', () => {
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the five catalogue lines captured, by option index (pinned to their names and first ranges: a positive control on the referent)
  const CAPTURED = [["B'har", 14, 'Most Ashkenazim and Sephardim', 'JER32:6-32:27'], ['Nasso', 11, 'Haftarah', 'JUD13:2-13:25'],
    ['Vayigash', 4, 'Shabbat Triennial year 2', 'GEN45:28-46:4'], ['Vayikra', 14, 'Haftarah', 'ISA43:21-44:23'],
    ["T'rumah", 11, 'Shabbat Triennial year 3', 'EXO26:31-26:33']] as const;
  // the index entries b148 makes whole in Common Melody: the five lines captured, T'rumah's Triennial year 3 with Rosh Chodesh
  // (~12: + Num 28:9-15, already whole), and both with their three date-specific Maftir rows
  const NEW = ["B'har~14", 'Nasso~11', "T'rumah~11", "T'rumah~11~m17", "T'rumah~11~m21", "T'rumah~11~m24", "T'rumah~12", "T'rumah~12~m17",
    "T'rumah~12~m21", "T'rumah~12~m24", 'Vayigash~4', 'Vayikra~14'];
  it('the five catalogue captures: each line whole in Common Melody, by capture', () => {
    for (const [row, i, name, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name.replace(/^Haftarah: /, ''), o.parts[0].raw], `${row}~${i}`).toEqual([name, first]);
      const b = badge(row, i);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
    // red: Spiro was not captured, so none of them is verified in it (was Binder; reference b203-9 (T'rumah year 3) captured one of these lines in Binder)
    for (const [row, i] of CAPTURED) expect(badge(row, i, 'ashkenazic-spiro').level, `${row}~${i}`).not.toBe('verified');
    // red: T'rumah's and Vayigash's whole Shabbat lines hold only the captured verses, so they are not whole (T'rumah~0 became whole in
    // Common Melody by reference b186's own capture (speak-b186 1): its red moved to Binder, still uncaptured; Vayigash~0 likewise by reference
    // b188 (speak-b188 2))
    expect(whole(badge("T'rumah", 0, 'ashkenazic-spiro')), "T'rumah~0").toBe(false); // was Binder: reference b203-7 captured T'rumah's Shabbat in Binder
    expect(whole(badge('Vayigash', 0, 'ashkenazic-spiro')), 'Vayigash~0').toBe(false); // was Binder: reference b209-5 captured Vayigash's Shabbat in Binder
  });
  it("12 index entries whole in Common Melody that main's index had not", () => {
    for (const k of NEW) {
      const r = index.readings[k];
      expect(r, k).toBeDefined();
      expect(r.m > 0 && r.s[CM] === r.m, k).toBe(true);
    }
  });
  // a floor, not an equality: main's index before b148 (after b147) had 1037 of 1037 offered (666 by capture), catalogue
  // 699, 10914 verses; b148's three haftarot were already verified by a capture of themselves (Gaster b88, Kreinces b93 and
  // N.Schwartz b123, Vogel b103), so the two new by-capture readings are its Triennial lines (items 3 and 5)
  it('the front page count: 1037 of 1037 offered, at least 668 by capture (catalogue 701), 10914 verses (after b148)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(668);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(701);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Common Melody coverage (verify plan phase 2): b148 adds 12 index entries whole in Common Melody (785 -> 797)
  it('at least 797 index entries are whole in Common Melody (785 before b148)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(797);
  });
});

// reference b149: verify plan phase 2, four readings whole in Common Melody (speak-b149), all byte for byte: In Israel Mattot 2022
// "Shabbat" (-4y), Pesach 2025 "Diaspora - Day 7 (Shabbat)" (-1y), custom EXO14:4-14:5 and EXO14:20-14:20
describe('the committed index on the b149 readings', () => {
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the two catalogue lines captured, by option index (pinned to their names and first ranges: a positive control on the referent)
  const CAPTURED = [['Mattot', 1, 'Shabbat', 'NUM30:2-30:17'], ['Pesach', 12, 'Diaspora - Day 7 (Shabbat)', 'EXO13:17-13:19']] as const;
  // the index entries b149 makes whole in Common Melody: the two lines captured; Pesach's In Israel Day 7 (Shabbat) (~27, the
  // same eight ranges); both Day 7 (Weekday) lines (~11, ~26: EXO14:1-14:8 joins at 14:4/14:5, item 3); B'shalach's Triennial
  // year 1 (~2: its 14:15-14:20 tab ends at 14:20, item 4); the Triennial year 1 lines of Mattot (~3) and Mattot+Masei (~8, with
  // its Rosh Chodesh Maftir row), which read inside item 1
  const NEW = ["B'shalach~2", 'Mattot+Masei~8', 'Mattot+Masei~8~m16', 'Mattot~1', 'Mattot~3', 'Pesach~11', 'Pesach~12', 'Pesach~26', 'Pesach~27'];
  it('the two catalogue captures: each line whole in Common Melody, by capture', () => {
    for (const [row, i, name, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw], `${row}~${i}`).toEqual([name, first]);
      const b = badge(row, i);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
    // red: Spiro was not captured, so neither is verified in it (was Binder; reference b204-4 (Mattot+Masei's Shabbat, Num 30:2-36:13)
    // sings Mattot's Shabbat whole in Binder)
    for (const [row, i] of CAPTURED) expect(badge(row, i, 'ashkenazic-spiro').level, `${row}~${i}`).not.toBe('verified');
    // red: B'shalach's Shabbat (Exo 13:17-17:16) and Mattot+Masei's Shabbat (Num 30:2-36:13) hold only some captured verses, so
    // are not whole (was Mattot~5, Triennial year 2: made whole by b167 item 1, so moved to a line still partly verified; Mattot+Masei~6
    // became whole in Common Melody by reference b187's own capture (speak-b187 2): its red moved to Binder, still uncaptured; B'shalach~0
    // likewise by reference b190 (speak-b190 3))
    expect(whole(badge("B'shalach", 0, 'ashkenazic-spiro')), "B'shalach~0").toBe(false); // was Binder: reference b201-5 captured B'shalach's Shabbat in Binder
    expect(whole(badge('Mattot+Masei', 6, 'ashkenazic-spiro')), 'Mattot+Masei~6').toBe(false); // was Binder: reference b204-4 captured it in Binder
  });
  it("9 index entries whole in Common Melody that main's index had not", () => {
    for (const k of NEW) {
      const r = index.readings[k];
      expect(r, k).toBeDefined();
      expect(r.m > 0 && r.s[CM] === r.m, k).toBe(true);
    }
  });
  // a floor, not an equality: main's index before b149 (after b148) had 1037 of 1037 offered (668 by capture), catalogue
  // 701, 10914 verses; both catalogue lines were Verified already (whole in Moroccan (Idelsohn), verse by verse from other
  // readings' captures) but neither by a capture of itself, so both count by capture now (668 -> 670, catalogue 701 -> 703)
  it('the front page count: 1037 of 1037 offered, at least 670 by capture (catalogue 703), 10914 verses (after b149)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(670);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(703);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Common Melody coverage (verify plan phase 2): b149 adds 9 index entries whole in Common Melody (797 -> 806)
  it('at least 806 index entries are whole in Common Melody (797 before b149)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(806);
  });
});

// reference b150: verify plan phase 2, six readings whole in Common Melody (speak-b150), all byte for byte: Noach 2026 and Chayei
// Sarah 2026 "Shabbat Triennial year 3", both Rosh Hashanah 2026 "Day 2" Standard Melody splits, In Israel Mattot 2022
// "Shabbat Triennial year 3" (-4y), custom NUM29:34-29:35
describe('the committed index on the b150 readings', () => {
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the five catalogue lines captured, by option index (pinned to their names and first ranges: a positive control on the referent)
  const CAPTURED = [['Noach', 6, 'Shabbat Triennial year 3', 'GEN11:1-11:4'], ['Rosh Hashanah', 9, 'Rosh Hashanah Day 2-Standard Melody', 'GEN22:1-22:3'],
    ['Rosh Hashanah', 10, 'Rosh Hashanah Day 2-Sephardim (Standard Melody)', 'GEN22:1-22:3'], ['Chayei Sarah', 6, 'Shabbat Triennial year 3', 'GEN24:53-24:58'],
    ['Mattot', 7, 'Shabbat Triennial year 3', 'NUM30:2-30:6']] as const;
  // the index entries b150 makes whole in Common Melody: the five lines captured, Noach's year 3 with its Rosh Chodesh Maftir row
  // (~6~m13), and Pinchas's Triennial year 3 (~6: its last tab NUM29:29-30:1 holds 29:34-35, item 3; the request's "unlocks 1")
  const NEW = ['Chayei Sarah~6', 'Mattot~7', 'Noach~6', 'Noach~6~m13', 'Pinchas~6', 'Rosh Hashanah~10', 'Rosh Hashanah~9'];
  it('the five catalogue captures: each line whole in Common Melody, by capture', () => {
    for (const [row, i, name, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw], `${row}~${i}`).toEqual([name, first]);
      const b = badge(row, i);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
    // red: a melody not captured for these lines is not whole in them: Spiro (was Binder; reference b207-17 captured Noach year 3 in Binder)
    for (const [row, i] of CAPTURED) expect(whole(badge(row, i, 'ashkenazic-spiro')), `${row}~${i}`).toBe(false);
    // red: Noach's and Mattot's Triennial year 2 hold verses no b150 capture sang, so are not whole
    expect(whole(badge('Noach', 5)), 'Noach~5').toBe(false);
    expect(whole(badge('Mattot', 6)), 'Mattot~6').toBe(false);
  });
  it("7 index entries whole in Common Melody that main's index had not", () => {
    for (const k of NEW) {
      const r = index.readings[k];
      expect(r, k).toBeDefined();
      expect(r.m > 0 && r.s[CM] === r.m, k).toBe(true);
    }
  });
  // a floor, not an equality: main's index before b150 (after b149) had 1037 of 1037 offered (670 by capture), catalogue 703,
  // 10914 verses
  it('the front page count: 1037 of 1037 offered, at least 672 by capture (catalogue 705), 10914 verses (after b150)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(672);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(705);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Common Melody coverage (verify plan phase 2): b150 adds 7 index entries whole in Common Melody (806 -> 813)
  it('at least 813 index entries are whole in Common Melody (806 before b150)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(813);
  });
});

// reference b151: verify plan phase 2, four Triennial readings whole in Common Melody (speak-b151), all byte for byte: B'reisheet
// 10-Oct-2026, Tzav 28-Mar-2026 and T'tzaveh 20-Feb-2027 "Shabbat Triennial year 2", Yitro 7-Feb-2026 "Shabbat Triennial year 1"
describe('the committed index on the b151 readings', () => {
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the four catalogue lines captured, by option index (pinned to their names and first ranges: a positive control on the referent)
  const CAPTURED = [["B'reisheet", 3, 'Shabbat Triennial year 2', 'GEN2:4-2:9'], ['Tzav', 4, 'Shabbat Triennial year 2', 'LEV7:11-7:15'],
    ['Yitro', 2, 'Shabbat Triennial year 1', 'EXO18:1-18:4'], ["T'tzaveh", 4, 'Shabbat Triennial year 2', 'EXO28:31-28:35']] as const;
  // the index entries b151 makes whole in Common Melody: the four lines captured, their date-specific Maftir rows (T'tzaveh~4~m11
  // Zachor, Tzav~4~m12 and ~m15), and B'reisheet~1 "Shabbat - Shishi at v5:1" (GEN1:1-2:3 .. GEN5:25-6:8: its Gen 2:4-4:26 completed
  // by item 1; the request's example)
  const NEW = ["B'reisheet~1", "B'reisheet~3", "T'tzaveh~4", "T'tzaveh~4~m11", 'Tzav~4', 'Tzav~4~m12', 'Tzav~4~m15', 'Yitro~2'];
  it('the four catalogue captures: each line whole in Common Melody, by capture', () => {
    for (const [row, i, name, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw], `${row}~${i}`).toEqual([name, first]);
      const b = badge(row, i);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
    // red: Spiro was not captured, so none is whole in it (was Binder; reference b201-6 (Yitro year 1) captured one of these lines in Binder)
    for (const [row, i] of CAPTURED) expect(whole(badge(row, i, 'ashkenazic-spiro')), `${row}~${i}`).toBe(false);
  });
  it("8 index entries whole in Common Melody that main's index had not", () => {
    for (const k of NEW) {
      const r = index.readings[k];
      expect(r, k).toBeDefined();
      expect(r.m > 0 && r.s[CM] === r.m, k).toBe(true);
    }
  });
  // a floor, not an equality: main's index before b151 (after b150) had 1037 of 1037 offered (672 by capture), catalogue 705,
  // 10914 verses
  it('the front page count: 1037 of 1037 offered, at least 675 by capture (catalogue 708), 10914 verses (after b151)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(675);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(708);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Common Melody coverage (verify plan phase 2): b151 adds 8 index entries whole in Common Melody (813 -> 821)
  it('at least 821 index entries are whole in Common Melody (813 before b151)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(821);
  });
});

// reference b152: verify plan phase 2, four readings whole in Common Melody (speak-b152), all byte for byte: Rosh Hashanah 12-Sep-2026
// "Rosh Hashanah-Standard Melody (Reform Svc 2-B'reisheet)" (with its Maftir NUM29:1-29:6 since R-MAFTIR-SPECIAL-DAY), Tol'dot
// 14-Nov-2026 "Shabbat Triennial year 3", Vaychi 3-Jan-2026 "Shabbat Triennial year 1", Vayakhel 3-Mar-2035 "Shabbat" (+8y)
describe('the committed index on the b152 readings', () => {
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the four catalogue lines captured, by option index (pinned to their names and first ranges: a positive control on the referent)
  const CAPTURED = [['Rosh Hashanah', 5, "Rosh Hashanah-Standard Melody (Reform Svc 2-B'reisheet)", 'GEN1:1-1:8'],
    ["Tol'dot", 6, 'Shabbat Triennial year 3', 'GEN27:28-27:30'], ['Vaychi', 2, 'Shabbat Triennial year 1', 'GEN47:28-47:31'],
    ['Vayakhel', 0, 'Shabbat', 'EXO35:1-35:20']] as const;
  // the index entries b152 makes whole in Common Melody: the four lines captured; Vayakhel's date-specific Maftir rows (~0~m25,
  // ~0~m28) and its Triennial year 1 line (~6, ~6~m25, ~6~m28); Vayakhel+P'kudei's Triennial year 1 (~2, ~2~m11, ~2~m14: the
  // request's examples)
  const NEW = ['Rosh Hashanah~5', "Tol'dot~6", 'Vaychi~2', 'Vayakhel', 'Vayakhel~0~m25', 'Vayakhel~0~m28', 'Vayakhel~6', 'Vayakhel~6~m25',
    'Vayakhel~6~m28', "Vayakhel+P'kudei~2", "Vayakhel+P'kudei~2~m11", "Vayakhel+P'kudei~2~m14"];
  it('the four catalogue captures: each line whole in Common Melody, by capture', () => {
    for (const [row, i, name, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw], `${row}~${i}`).toEqual([name, first]);
      const b = badge(row, i);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
    // red: Spiro was not captured, so none is whole in it (was Binder; reference b200 captured these lines in Binder)
    for (const [row, i] of CAPTURED) expect(whole(badge(row, i, 'ashkenazic-spiro')), `${row}~${i}`).toBe(false);
  });
  it('Rosh Hashanah~5 counts its Maftir: 40 verses (Gen 1:1-2:3 and Num 29:1-6; main had 34, no Maftir), all in Common Melody', () => {
    expect([index.readings['Rosh Hashanah~5'].m, index.readings['Rosh Hashanah~5'].s[CM]]).toEqual([40, 40]);
  });
  it("12 index entries whole in Common Melody that main's index had not", () => {
    for (const k of NEW) {
      const r = index.readings[k];
      expect(r, k).toBeDefined();
      expect(r.m > 0 && r.s[CM] === r.m, k).toBe(true);
    }
  });
  // a floor, not an equality: main's index before b152 (after b151) had 1037 of 1037 offered (675 by capture), catalogue 708,
  // 10914 verses
  it('the front page count: 1037 of 1037 offered, at least 676 by capture (catalogue 709), 10914 verses (after b152)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(676);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(709);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Common Melody coverage (verify plan phase 2): b152 adds 12 index entries whole in Common Melody (821 -> 833)
  it('at least 833 index entries are whole in Common Melody (821 before b152)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(833);
  });
});

// reference b153: verify plan phase 2, five readings whole in Common Melody (speak-b153), all byte for byte: Tzav 28-Mar-2026 "Shabbat
// Triennial year 1", In Israel Masei 30-Jul-2022 "Weekday (Chabad)" (-4y), Ki Teitzei 22-Aug-2026 and D'varim 18-Jul-2026 "Shabbat
// Triennial year 2", Chayei Sarah 7-Nov-2026 "Haftarah"
describe('the committed index on the b153 readings', () => {
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the five catalogue lines captured, by option index (pinned to their names and first ranges: a positive control on the referent)
  const CAPTURED = [['Tzav', 2, 'Shabbat Triennial year 1', 'LEV6:1-6:3'], ['Masei', 10, 'Weekday (Chabad)', 'NUM33:1-33:3'],
    ['Ki Teitzei', 4, 'Shabbat Triennial year 2', 'DEU23:8-23:12'], ['Chayei Sarah', 10, 'Haftarah', '1KI1:1-1:31'],
    ["D'varim", 5, 'Shabbat Triennial year 2', 'DEU2:2-2:5']] as const;
  // the index entries b153 makes whole in Common Melody: the five lines captured and Tzav year 1's date-specific Maftir rows
  // (Tzav~2~m12, ~m15)
  const NEW = ['Chayei Sarah~10', "D'varim~5", 'Ki Teitzei~4', 'Masei~10', 'Tzav~2', 'Tzav~2~m12', 'Tzav~2~m15'];
  it('the five catalogue captures: each line whole in Common Melody, by capture', () => {
    for (const [row, i, name, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw], `${row}~${i}`).toEqual([name, first]);
      const b = badge(row, i);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
    // red: Spiro was not captured, so none is whole in it
    for (const [row, i] of CAPTURED) expect(whole(badge(row, i, 'ashkenazic-spiro')), `${row}~${i}`).toBe(false);
  });
  it("7 index entries whole in Common Melody that main's index had not", () => {
    for (const k of NEW) {
      const r = index.readings[k];
      expect(r, k).toBeDefined();
      expect(r.m > 0 && r.s[CM] === r.m, k).toBe(true);
    }
  });
  // a floor, not an equality: main's index before b153 (after b152) had 1037 of 1037 offered (676 by capture), catalogue 709,
  // 10914 verses
  it('the front page count: 1037 of 1037 offered, at least 678 by capture (catalogue 711), 10914 verses (after b153)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(678);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(711);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Common Melody coverage (verify plan phase 2): b153 adds 7 index entries whole in Common Melody (833 -> 840)
  it('at least 840 index entries are whole in Common Melody (833 before b153)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(840);
  });
});

// reference b154: verify plan phase 2, five readings whole in Common Melody (speak-b154), all byte for byte: Chayei Sarah 7-Nov-2026 and
// B'reisheet 10-Oct-2026 "Shabbat Triennial year 1", Shoftim 15-Aug-2026 and T'rumah 21-Feb-2026 "Shabbat Triennial year 2", and the
// custom range EXO26:25-26:26 (pinned with the other custom ranges above)
describe('the committed index on the b154 readings', () => {
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the four catalogue lines captured, by option index (pinned to their names and first ranges: a positive control on the referent)
  const CAPTURED = [['Chayei Sarah', 2, 'Shabbat Triennial year 1', 'GEN23:1-23:4'], ['Shoftim', 4, 'Shabbat Triennial year 2', 'DEU18:6-18:8'],
    ["T'rumah", 8, 'Shabbat Triennial year 2', 'EXO26:1-26:3'], ["B'reisheet", 2, 'Shabbat Triennial year 1', 'GEN1:1-1:5']] as const;
  // the index entries b154 makes whole in Common Melody: the four lines captured, T'rumah year 2's date-specific Maftir rows, and
  // T'rumah~9 (year 2 on Shabbat Rosh Chodesh: Shishi EXO26:22-26:30, Maftir NUM28:9-28:15) with its Maftir rows, where Exo 26:25
  // is inside Shishi: sung so in the custom range EXO26:25-26:26 (item 4), not in item 3 (where it closes Shishi)
  const NEW = ["B'reisheet~2", 'Chayei Sarah~2', 'Shoftim~4', "T'rumah~8", "T'rumah~8~m17", "T'rumah~8~m21", "T'rumah~8~m24",
    "T'rumah~9", "T'rumah~9~m17", "T'rumah~9~m21", "T'rumah~9~m24"];
  it('the four catalogue captures: each line whole in Common Melody, by capture', () => {
    for (const [row, i, name, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw], `${row}~${i}`).toEqual([name, first]);
      const b = badge(row, i);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
    // red: Spiro was not captured, so none is whole in it
    for (const [row, i] of CAPTURED) expect(whole(badge(row, i, 'ashkenazic-spiro')), `${row}~${i}`).toBe(false);
  });
  it("T'rumah~9 (year 2, Shabbat Rosh Chodesh): whole in Common Melody, Exo 26:1-30 and Num 28:9-15", () => {
    const o = sedrot.find((x) => x.name === "T'rumah")!.options[9];
    expect([o.name, o.parts.map((p) => p.raw).slice(5)]).toEqual(['Shabbat Triennial year 2', ['EXO26:22-26:30', 'NUM28:9-28:15']]);
    expect(whole(badge("T'rumah", 9)) && badge("T'rumah", 9).level).toBe('verified');
  });
  it("11 index entries whole in Common Melody that main's index had not", () => {
    for (const k of NEW) {
      const r = index.readings[k];
      expect(r, k).toBeDefined();
      expect(r.m > 0 && r.s[CM] === r.m, k).toBe(true);
    }
  });
  // a floor, not an equality: main's index before b154 (after b153) had 1037 of 1037 offered (678 by capture), catalogue 711,
  // 10914 verses
  it('the front page count: 1037 of 1037 offered, at least 680 by capture (catalogue 713), 10914 verses (after b154)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(680);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(713);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Common Melody coverage (verify plan phase 2): b154 adds 11 index entries whole in Common Melody (840 -> 851)
  it('at least 851 index entries are whole in Common Melody (840 before b154)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(851);
  });
});

// reference b155: verify plan phase 2, four readings whole in Common Melody (speak-b155), all byte for byte: Vayikra 21-Mar-2026
// "Shabbat Triennial year 1", Vayakhel 3-Mar-2035 "Shabbat Triennial year 2" (+ year x8), Yitro 7-Feb-2026 "Shabbat", and the
// custom range LEV2:13-2:14 (pinned with the other custom ranges above)
describe('the committed index on the b155 readings', () => {
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the three catalogue lines captured, by option index (pinned to their names and first ranges: a positive control on the referent)
  const CAPTURED = [['Vayikra', 3, 'Shabbat Triennial year 1', 'LEV1:1-1:4'], ['Vayakhel', 8, 'Shabbat Triennial year 2', 'EXO37:17-37:19'],
    ['Yitro', 0, 'Shabbat', 'EXO18:1-18:12']] as const;
  // the index entries b155 makes whole in Common Melody: the three lines captured, their date-specific Maftir rows, Vayikra~4
  // (year 1 on Shabbat Rosh Chodesh: Shishi LEV2:7-2:16, Maftir NUM28:9-28:15) with its Maftir row, where Lev 2:13 is inside
  // Shishi: sung so in the custom range LEV2:13-2:14 (item 2), not in item 1 (where it closes Shishi); and Shavuot Day 1
  // (Exo 19:1-20:23 as Yitro reads it, and Num 28:26-31)
  const NEW = ['Shavuot', 'Vayakhel~8', 'Vayakhel~8~m25', 'Vayakhel~8~m28', 'Vayikra~3', 'Vayikra~3~m15', 'Vayikra~4', 'Vayikra~4~m15', 'Yitro'];
  it('the three catalogue captures: each line whole in Common Melody, by capture', () => {
    for (const [row, i, name, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw], `${row}~${i}`).toEqual([name, first]);
      const b = badge(row, i);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
    // red: Spiro was not captured, so none is whole in it
    for (const [row, i] of CAPTURED) expect(whole(badge(row, i, 'ashkenazic-spiro')), `${row}~${i}`).toBe(false);
  });
  it('Vayikra~4 (year 1, Shabbat Rosh Chodesh): whole in Common Melody, Lev 1:1-2:16 and Num 28:9-15 (item 2 supplies Lev 2:13 inside Shishi)', () => {
    const o = sedrot.find((x) => x.name === 'Vayikra')!.options[4];
    expect([o.name, o.parts.map((p) => p.raw).slice(5)]).toEqual(['Shabbat Triennial year 1', ['LEV2:7-2:16', 'NUM28:9-28:15']]);
    expect(whole(badge('Vayikra', 4)) && badge('Vayikra', 4).level).toBe('verified');
  });
  it('Shavuot Day 1: whole in Common Melody (Exo 19:1-20:23 sung as Yitro sings it, Num 28:26-31)', () => {
    const o = sedrot.find((x) => x.name === 'Shavuot')!.options[0];
    expect([o.name, o.parts[0].raw, o.parts[o.parts.length - 1].raw]).toEqual(['Day 1', 'EXO19:1-19:6', 'NUM28:26-28:31']);
    expect(whole(badge('Shavuot', 0)) && badge('Shavuot', 0).level).toBe('verified');
  });
  it("9 index entries whole in Common Melody that main's index had not", () => {
    for (const k of NEW) {
      const r = index.readings[k];
      expect(r, k).toBeDefined();
      expect(r.m > 0 && r.s[CM] === r.m, k).toBe(true);
    }
  });
  // a floor, not an equality: main's index before b155 (after b154) had 1037 of 1037 offered (680 by capture), catalogue 713,
  // 10914 verses
  it('the front page count: 1037 of 1037 offered, at least 682 by capture (catalogue 715), 10914 verses (after b155)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(682);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(715);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Common Melody coverage (verify plan phase 2): b155 adds 9 index entries whole in Common Melody (851 -> 860)
  it('at least 860 index entries are whole in Common Melody (851 before b155)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(860);
  });
});

// reference b156: verify plan phase 2, five readings whole in Common Melody (speak-b156), all byte for byte: Rosh Hashanah 12-Sep-2026
// "Shabbat Rosh Hashanah Day 1-Standard Melody", Vayeira 31-Oct-2026 "Shabbat Triennial year 3", T'rumah 21-Feb-2026 and Va'eira
// 17-Jan-2026 "Shabbat Triennial year 1", and the custom range EXO25:33-25:34 (pinned with the other custom ranges above)
describe('the committed index on the b156 readings', () => {
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the four catalogue lines captured, by option index (pinned to their names and first ranges: a positive control on the referent)
  const CAPTURED = [['Rosh Hashanah', 3, 'Shabbat Rosh Hashanah Day 1-Standard Melody', 'GEN21:1-21:4'], ['Vayeira', 6, 'Shabbat Triennial year 3', 'GEN21:1-21:4'],
    ["T'rumah", 5, 'Shabbat Triennial year 1', 'EXO25:1-25:5'], ["Va'eira", 2, 'Shabbat Triennial year 1', 'EXO6:2-6:5']] as const;
  // the index entries b156 makes whole in Common Melody: the four lines captured, their date-specific Maftir rows (T'rumah~5~m17,
  // ~m21, ~m24, Va'eira~2~m12), Rosh Hashanah~1 (Day 1-Standard Melody on a weekday: Gen 21:1-34 in five, sung as in items 1 and 2,
  // and Num 29:1-6), and T'rumah~6 (year 1 on Shabbat Rosh Chodesh: Shishi EXO25:31-25:40, Maftir NUM28:9-28:15) with its Maftir
  // rows, where Exo 25:33 is inside Shishi: sung so in the custom range EXO25:33-25:34 (item 4), not in item 3 (where it closes Shishi)
  const NEW = ['Rosh Hashanah~1', 'Rosh Hashanah~3', "T'rumah~5", "T'rumah~5~m17", "T'rumah~5~m21", "T'rumah~5~m24", "T'rumah~6", "T'rumah~6~m17",
    "T'rumah~6~m21", "T'rumah~6~m24", "Va'eira~2", "Va'eira~2~m12", 'Vayeira~6'];
  it('the four catalogue captures: each line whole in Common Melody, by capture', () => {
    for (const [row, i, name, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw], `${row}~${i}`).toEqual([name, first]);
      const b = badge(row, i);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
    // red: Spiro was not captured, so none is whole in it
    for (const [row, i] of CAPTURED) expect(whole(badge(row, i, 'ashkenazic-spiro')), `${row}~${i}`).toBe(false);
  });
  it("T'rumah~6 (year 1, Shabbat Rosh Chodesh): whole in Common Melody, Exo 25:1-40 and Num 28:9-15 (item 4 supplies Exo 25:33 inside Shishi)", () => {
    const o = sedrot.find((x) => x.name === "T'rumah")!.options[6];
    expect([o.name, o.parts.map((p) => p.raw).slice(5, 7)]).toEqual(['Shabbat Triennial year 1', ['EXO25:31-25:40', 'NUM28:9-28:15']]);
    expect(whole(badge("T'rumah", 6)) && badge("T'rumah", 6).level).toBe('verified');
  });
  it('Rosh Hashanah~1 (Day 1-Standard Melody, weekday): whole in Common Melody, Gen 21:1-34 in five and Num 29:1-6', () => {
    const o = sedrot.find((x) => x.name === 'Rosh Hashanah')!.options[1];
    expect([o.name, o.parts[0].raw, o.parts[o.parts.length - 1].raw, o.maftir?.part.raw]).toEqual(['Rosh Hashanah Day 1-Standard Melody', 'GEN21:1-21:4', 'GEN21:28-21:34', 'NUM29:1-29:6']);
    expect(whole(badge('Rosh Hashanah', 1)) && badge('Rosh Hashanah', 1).level).toBe('verified');
  });
  it("13 index entries whole in Common Melody that main's index had not", () => {
    for (const k of NEW) {
      const r = index.readings[k];
      expect(r, k).toBeDefined();
      expect(r.m > 0 && r.s[CM] === r.m, k).toBe(true);
    }
  });
  // a floor, not an equality: main's index before b156 (after b155) had 1037 of 1037 offered (682 by capture), catalogue 715,
  // 10914 verses
  it('the front page count: 1037 of 1037 offered, at least 683 by capture (catalogue 716), 10914 verses (after b156)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(683);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(716);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Common Melody coverage (verify plan phase 2): b156 adds 13 index entries whole in Common Melody (860 -> 873)
  it('at least 873 index entries are whole in Common Melody (860 before b156)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(873);
  });
});

// reference b157: verify plan phase 2, three readings whole in Common Melody (speak-b157), all byte for byte: Tisha B'Av 23-Jul-2026
// "Haftarah: Haftarat Tisha B'Av-Shacharit-Eichah Melody" (the Eichah Melody box on its default Spiro), B'har+B'chukotai
// 9-May-2026 "Shabbat", Sh'lach 13-Jun-2026 "Shabbat Triennial year 3"
describe('the committed index on the b157 readings', () => {
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the three lines captured, by option index (pinned to their names and first ranges: a positive control on the referent)
  const CAPTURED = [["Tisha B'Av", 3, "Haftarat Tisha B'Av-Shacharit-Eichah Melody", 'JER8:13-9:23'], ["B'har+B'chukotai", 0, 'Shabbat', 'LEV25:1-25:18'],
    ["Sh'lach", 6, 'Shabbat Triennial year 3', 'NUM15:8-15:10']] as const;
  // the index entries b157 makes whole in Common Melody: the three lines captured, and B'har and B'chukotai "Shabbat" in the
  // years they are read apart (Lev 25:1-26:2 and 26:3-27:34, sung as in the combined reading)
  const NEW = ["B'chukotai", "B'har", "B'har+B'chukotai", "Sh'lach~6", "Tisha B'Av~3"];
  it('the three captures: each line whole in Common Melody, by capture', () => {
    for (const [row, i, name, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw], `${row}~${i}`).toEqual([name, first]);
      const b = badge(row, i);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
    // red: Spiro was not captured, so none is whole in it (was Binder; reference b203-17 (B'har+B'chukotai) captured one of these lines in Binder)
    for (const [row, i] of CAPTURED) expect(whole(badge(row, i, 'ashkenazic-spiro')), `${row}~${i}`).toBe(false);
  });
  it('Tisha B\'Av~3: 33 of 34 in Common Melody on main\'s index before b157, 34 of 34 now', () => {
    expect(index.readings["Tisha B'Av~3"]).toMatchObject({ m: 34 });
    expect(index.readings["Tisha B'Av~3"].s[CM]).toBe(34);
  });
  // Sh'lach's Annual "Shabbat" became whole in Common Melody by reference b189's own capture (speak-b189 1): its red moved to Binder,
  // and to Spiro when reference b211-11 captured it in Binder
  it("B'har and B'chukotai \"Shabbat\" (read apart): whole in Common Melody; Sh'lach's Annual \"Shabbat\" is not in Spiro (item 3 is Num 15:8-41 only)", () => {
    for (const row of ["B'har", "B'chukotai"]) {
      expect(sedrot.find((x) => x.name === row)!.options[0].name, row).toBe('Shabbat');
      expect(whole(badge(row, 0)), row).toBe(true);
    }
    expect(whole(badge("Sh'lach", 0, 'ashkenazic-spiro'))).toBe(false);
  });
  it("5 index entries whole in Common Melody that main's index had not", () => {
    for (const k of NEW) {
      const r = index.readings[k];
      expect(r, k).toBeDefined();
      expect(r.m > 0 && r.s[CM] === r.m, k).toBe(true);
    }
  });
  // a floor, not an equality: main's index before b157 (after b156) had 1037 of 1037 offered (683 by capture), catalogue 716,
  // 10914 verses
  it('the front page count: 1037 of 1037 offered, at least 685 by capture (catalogue 718), 10914 verses (after b157)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(685);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(718);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Common Melody coverage (verify plan phase 2): b157 adds 5 index entries whole in Common Melody (873 -> 878)
  it('at least 878 index entries are whole in Common Melody (873 before b157)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(878);
  });
});

// reference b159: verify plan phase 2, four readings whole in Common Melody (speak-b159), all byte for byte: Chukkat 1-Jul-2028
// "Haftarah" (+1y), In Israel Balak 27-Jun-2026 "Shabbat Triennial year 3", B'reisheet 10-Oct-2026 "Shabbat Triennial year 3",
// Lech L'cha 24-Oct-2026 "Shabbat Triennial year 1"
describe('the committed index on the b159 readings', () => {
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the four lines captured, by option index (pinned to their names and first ranges: a positive control on the referent)
  const CAPTURED = [['Chukkat', 0, 'Haftarah', 'JUD11:1-11:33'], ['Balak', 25, 'Shabbat Triennial year 3', 'NUM23:27-23:30'],
    ["B'reisheet", 4, 'Shabbat Triennial year 3', 'GEN5:1-5:5'], ["Lech L'cha", 2, 'Shabbat Triennial year 1', 'GEN12:1-12:3']] as const;
  // main's index before b159 (after b157) had each of these in Common Melody at: none of 33, 35 of 38, 35 of 40, 13 of 38
  const BEFORE: Record<string, number> = { Chukkat: 0, 'Balak~25': 35, "B'reisheet~4": 35, "Lech L'cha~2": 13 };
  it('the four captures: each line whole in Common Melody, by capture', () => {
    for (const [row, i, name, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw], `${row}~${i}`).toEqual([name, first]);
      const b = badge(row, i);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
    // red: a melody not captured for the line is not whole in it: Binder, and Spiro for Lech L'cha year 1 (was Binder; reference b200-10
    // captured it in Binder; the rest since reference b207-14 made B'reisheet~4 whole in Binder; Chukkat's
    // haftarah is whole in Spiro by its own captures, so it kept Binder until reference b216-7 captured it in Binder: now Weisberg, 0 of 33)
    for (const [row, i] of CAPTURED) expect(whole(badge(row, i, row === 'Chukkat' ? 'ashkenazic-weisberg' : 'ashkenazic-spiro')), `${row}~${i}`).toBe(false);
  });
  it("4 index entries whole in Common Melody that main's index had not (Chukkat 0 -> 33 of 33, Balak~25 35 -> 38, B'reisheet~4 35 -> 40, Lech L'cha~2 13 -> 38)", () => {
    for (const [k, before] of Object.entries(BEFORE)) {
      const r = index.readings[k];
      expect(r, k).toBeDefined();
      expect(r.m > 0 && r.s[CM] === r.m, k).toBe(true);
      expect(r.s[CM], k).toBeGreaterThan(before);
    }
  });
  // Balak's Annual "Shabbat" became whole in Common Melody by b173's own capture (speak-b173 1): its red moved to Spiro, still uncaptured;
  // Lech L'cha's likewise by reference b190 (speak-b190 2): its red moved to Binder, and to Spiro when reference b208-1 captured it in Binder
  it("neighbours not captured stay as they were: Lech L'cha's Annual \"Shabbat\" is not whole in Spiro, Balak's not in Spiro", () => {
    expect(whole(badge("Lech L'cha", 0, 'ashkenazic-spiro'))).toBe(false);
    expect(whole(badge('Balak', 1, 'ashkenazic-spiro'))).toBe(false);
  });
  // a floor, not an equality: main's index before b159 (after b157) had 1037 of 1037 offered (685 by capture), catalogue 718,
  // 10914 verses
  it('the front page count: 1037 of 1037 offered, at least 687 by capture (catalogue 720), 10914 verses (after b159)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(687);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(720);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Common Melody coverage (verify plan phase 2): b159 adds 4 index entries whole in Common Melody (878 -> 882)
  it('at least 882 index entries are whole in Common Melody (878 before b159)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(882);
  });
});

// reference b160: verify plan phase 2, four readings whole in Common Melody (speak-b160), all byte for byte: Rosh Hashanah 12-Sep-2026
// "Haftarah Rosh Hashanah Day 1", Nitzavim+Vayeilech 5-Sep-2026 "Shabbat Triennial year 3", Shoftim 15-Aug-2026 and Sh'mini
// 11-Apr-2026 "Shabbat Triennial year 1"
describe('the committed index on the b160 readings', () => {
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the four lines captured, by option index (pinned to their names and first ranges: a positive control on the referent)
  const CAPTURED = [['Rosh Hashanah', 12, 'Haftarah Rosh Hashanah Day 1', '1SA1:1-2:10'], ['Nitzavim+Vayeilech', 6, 'Shabbat Triennial year 3', 'DEU31:7-31:9'],
    ['Shoftim', 2, 'Shabbat Triennial year 1', 'DEU16:18-16:20'], ["Sh'mini", 2, 'Shabbat Triennial year 1', 'LEV9:1-9:6']] as const;
  // the index entries b160 makes whole in Common Melody: the four lines captured, and Sh'mini year 1 with its Maftir row ~m12
  const NEW = ['Nitzavim+Vayeilech~6', 'Rosh Hashanah~12', "Sh'mini~2", "Sh'mini~2~m12", 'Shoftim~2'];
  it('the four captures: each line whole in Common Melody, by capture', () => {
    for (const [row, i, name, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw], `${row}~${i}`).toEqual([name, first]);
      const b = badge(row, i);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
    // red: Spiro was not captured, so none is whole in it (was Binder; reference b198-17 captured Sh'mini year 1 in Binder)
    for (const [row, i] of CAPTURED) expect(whole(badge(row, i, 'ashkenazic-spiro')), `${row}~${i}`).toBe(false);
  });
  it('in Common Melody on main\'s index before b160: Rosh Hashanah~12 0 of 38, Nitzavim+Vayeilech~6 22 of 24, Shoftim~2 17 of 30, Sh\'mini~2 16 of 35; now every verse', () => {
    for (const [k, m] of [['Rosh Hashanah~12', 38], ['Nitzavim+Vayeilech~6', 24], ['Shoftim~2', 30], ["Sh'mini~2", 35], ["Sh'mini~2~m12", 57]] as const) {
      expect(index.readings[k], k).toMatchObject({ m });
      expect(index.readings[k].s[CM], k).toBe(m);
    }
  });
  it("5 index entries whole in Common Melody that main's index had not", () => {
    for (const k of NEW) {
      const r = index.readings[k];
      expect(r, k).toBeDefined();
      expect(r.m > 0 && r.s[CM] === r.m, k).toBe(true);
    }
  });
  // a floor, not an equality: main's index before b160 (after b159) had 1037 of 1037 offered (687 by capture), catalogue 720,
  // 10914 verses
  it('the front page count: 1037 of 1037 offered, at least 688 by capture (catalogue 721), 10914 verses (after b160)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(688);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(721);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Common Melody coverage (verify plan phase 2): b160 adds 5 index entries whole in Common Melody (882 -> 887)
  it('at least 887 index entries are whole in Common Melody (882 before b160)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(887);
  });
});

// reference b158: verify plan phase 2, four Triennial readings whole in Common Melody (speak-b158), all byte for byte: Sh'lach
// 13-Jun-2026 and T'tzaveh 20-Feb-2027 "Shabbat Triennial year 1", Mattot+Masei 11-Jul-2026 and D'varim 18-Jul-2026 "Shabbat
// Triennial year 3"
describe('the committed index on the b158 readings', () => {
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the four lines captured, by option index (pinned to their names and first ranges: a positive control on the referent)
  const CAPTURED = [["Sh'lach", 2, 'Shabbat Triennial year 1', 'NUM13:1-13:3'], ['Mattot+Masei', 12, 'Shabbat Triennial year 3', 'NUM33:50-34:15'],
    ["D'varim", 7, 'Shabbat Triennial year 3', 'DEU2:31-2:34'], ["T'tzaveh", 2, 'Shabbat Triennial year 1', 'EXO27:20-28:5']] as const;
  // the index entries b158 makes whole in Common Melody: the four lines captured, their date-specific Maftir rows
  // (Mattot+Masei~12~m16, T'tzaveh~2~m11), and Masei~6 (year 3 in the years Masei is read apart: the same Num 33:50-36:13,
  // sung as in item 2) with its ~m13
  const NEW = ["D'varim~7", 'Masei~6', 'Masei~6~m13', 'Mattot+Masei~12', 'Mattot+Masei~12~m16', "Sh'lach~2", "T'tzaveh~2", "T'tzaveh~2~m11"];
  it('the four captures: each line whole in Common Melody, by capture', () => {
    for (const [row, i, name, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw], `${row}~${i}`).toEqual([name, first]);
      const b = badge(row, i);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
    // red: Spiro was not captured, so none is whole in it (was Binder; reference b201-8 (T'tzaveh year 1) captured one of these lines in Binder)
    for (const [row, i] of CAPTURED) expect(whole(badge(row, i, 'ashkenazic-spiro')), `${row}~${i}`).toBe(false);
  });
  it('Masei~6 (year 3, Masei read apart): the same tabs as Mattot+Masei~12, whole in Common Melody', () => {
    const tabsOf = (row: string, i: number) => sedrot.find((x) => x.name === row)!.options[i].parts.map((p) => p.raw);
    expect(sedrot.find((x) => x.name === 'Masei')!.options[6].name).toBe('Shabbat Triennial year 3');
    expect(tabsOf('Masei', 6)).toEqual(tabsOf('Mattot+Masei', 12));
    expect(whole(badge('Masei', 6)) && badge('Masei', 6).level).toBe('verified');
  });
  // Sh'lach's Annual "Shabbat" became whole in Common Melody by reference b189's own capture (speak-b189 1); before it, years 1 (b158) and
  // 3 (b157) left Num 14:8-15:7 (105 of 119 on main's index before b189-190, pinned in the b189-190 block): the red moved to Binder,
  // and to Spiro when reference b211-11 captured it in Binder
  it("Sh'lach's Annual \"Shabbat\" is still not whole in Spiro (in Common Melody since b189, Binder since b211)", () => {
    expect(sedrot.find((x) => x.name === "Sh'lach")!.options[0].name).toBe('Shabbat');
    expect(whole(badge("Sh'lach", 0, 'ashkenazic-spiro'))).toBe(false);
  });
  it("8 index entries whole in Common Melody that main's index had not", () => {
    for (const k of NEW) {
      const r = index.readings[k];
      expect(r, k).toBeDefined();
      expect(r.m > 0 && r.s[CM] === r.m, k).toBe(true);
    }
  });
  // a floor, not an equality: main's index before b158 (after b160) had 1037 of 1037 offered (688 by capture), catalogue 721,
  // 10914 verses
  it('the front page count: 1037 of 1037 offered, at least 691 by capture (catalogue 724), 10914 verses (after b158)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(691);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(724);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Common Melody coverage (verify plan phase 2): b158 adds 8 index entries whole in Common Melody (887 -> 895)
  it('at least 895 index entries are whole in Common Melody (887 before b158)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(895);
  });
});

// reference b161: verify plan phase 2, four readings whole in Common Melody (speak-b161), all byte for byte: Vaychi 3-Jan-2026
// "Shabbat Triennial year 3", Vayeira 31-Oct-2026 "Haftarah: Most Ashkenazim", Nasso 30-May-2026 "Shabbat Triennial year 1",
// Emor 2-May-2026 "Shabbat Triennial year 1"
describe('the committed index on the b161 readings', () => {
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the four lines captured, by option index (pinned to their names and first ranges: a positive control on the referent)
  const CAPTURED = [['Vaychi', 6, 'Shabbat Triennial year 3', 'GEN49:27-49:30'], ['Vayeira', 10, 'Most Ashkenazim', '2KI4:1-4:37'],
    ['Nasso', 2, 'Shabbat Triennial year 1', 'NUM4:21-4:24'], ['Emor', 2, 'Shabbat Triennial year 1', 'LEV21:1-21:6']] as const;
  // main's index before b161 (after b158 and b160) had each of these in Common Melody at: 10 of 33, 22 of 37, 17 of 39, 37 of 40
  const BEFORE: Record<string, number> = { 'Vaychi~6': 10, 'Vayeira~10': 22, 'Nasso~2': 17, 'Emor~2': 37 };
  it('the four captures: each line whole in Common Melody, by capture', () => {
    for (const [row, i, name, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw], `${row}~${i}`).toEqual([name, first]);
      const b = badge(row, i);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
    // red: Spiro was not captured, so none is whole in it (was Binder; reference b199 captured Nasso and Emor year 1 in Binder)
    for (const [row, i] of CAPTURED) expect(whole(badge(row, i, 'ashkenazic-spiro')), `${row}~${i}`).toBe(false);
  });
  it("4 index entries whole in Common Melody that main's index had not (Vaychi~6 10 -> 33 of 33, Vayeira~10 22 -> 37, Nasso~2 17 -> 39, Emor~2 37 -> 40)", () => {
    for (const [k, before] of Object.entries(BEFORE)) {
      const r = index.readings[k];
      expect(r, k).toBeDefined();
      expect(r.m > 0 && r.s[CM] === r.m, k).toBe(true);
      expect(r.s[CM], k).toBeGreaterThan(before);
    }
  });
  // Emor's Annual "Shabbat" became whole in Common Melody by reference b189's own capture (speak-b189 2): its red moved to Binder, and
  // to Spiro when reference b199-14 captured it in Binder. Nasso's likewise by reference b195's own capture (speak-b195 2): its red moved to
  // Spiro (no plan phase targets it; no capture of Nasso or Emor in it)
  it('neighbours not captured stay as they were: Emor\'s and Nasso\'s Annual "Shabbat" are not whole in Spiro', () => {
    expect(whole(badge('Emor', 0, 'ashkenazic-spiro'))).toBe(false);
    expect(whole(badge('Nasso', 0, 'ashkenazic-spiro'))).toBe(false);
  });
  // a floor, not an equality: main's index before b161 (after b158 and b160) had 1037 of 1037 offered (691 by capture), catalogue 724,
  // 10914 verses
  it('the front page count: 1037 of 1037 offered, at least 692 by capture (catalogue 725), 10914 verses (after b161)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(692);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(725);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Common Melody coverage (verify plan phase 2): b161 adds 4 index entries whole in Common Melody (895 -> 899)
  it('at least 899 index entries are whole in Common Melody (895 before b161)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(899);
  });
});

// reference b163: verify plan phase 2, three readings whole in Common Melody (speak-b163), all byte for byte: M'tzora 17-Apr-2027
// "Shabbat" (Annual), Tol'dot 14-Nov-2026 "Shabbat Triennial year 1", B'ha'alotcha 6-Jun-2026 "Shabbat Triennial year 2"
describe('the committed index on the b163 readings', () => {
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the three lines captured, by option index (pinned to their names and first ranges: a positive control on the referent)
  const CAPTURED = [["M'tzora", 0, 'Shabbat', 'LEV14:1-14:12'], ["Tol'dot", 2, 'Shabbat Triennial year 1', 'GEN25:19-25:22'],
    ["B'ha'alotcha", 4, 'Shabbat Triennial year 2', 'NUM9:15-9:18']] as const;
  // the index entries b163 makes whole in Common Melody: the three lines captured, M'tzora's date-specific Maftir row ~m14, and
  // Tazria+M'tzora year 2 (~4, with its ~m13), whose M'tzora verses item 1 sings
  const NEW = ["B'ha'alotcha~4", "M'tzora", "M'tzora~0~m14", "Tazria+M'tzora~4", "Tazria+M'tzora~4~m13", "Tol'dot~2"];
  it('the three captures: each line whole in Common Melody, by capture', () => {
    for (const [row, i, name, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw], `${row}~${i}`).toEqual([name, first]);
      const b = badge(row, i);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
    // red: Spiro was not captured, so none is whole in it (was Binder; reference b201-15 (Tazria+M'tzora, so M'tzora's Shabbat) captured one of these lines in Binder)
    for (const [row, i] of CAPTURED) expect(whole(badge(row, i, 'ashkenazic-spiro')), `${row}~${i}`).toBe(false);
  });
  it("in Common Melody on main's index before b163: M'tzora 83 of 90, Tol'dot~2 20 of 38, B'ha'alotcha~4 0 of 43, Tazria+M'tzora~4 49 of 52; now every verse", () => {
    expect(sedrot.find((x) => x.name === "Tazria+M'tzora")!.options[4].name).toBe('Shabbat Triennial year 2');
    for (const [k, m] of [["M'tzora", 90], ["M'tzora~0~m14", 97], ["Tol'dot~2", 38], ["B'ha'alotcha~4", 43], ["Tazria+M'tzora~4", 52], ["Tazria+M'tzora~4~m13", 59]] as const) {
      expect(index.readings[k], k).toMatchObject({ m });
      expect(index.readings[k].s[CM], k).toBe(m);
    }
  });
  it("6 index entries whole in Common Melody that main's index had not", () => {
    for (const k of NEW) {
      const r = index.readings[k];
      expect(r, k).toBeDefined();
      expect(r.m > 0 && r.s[CM] === r.m, k).toBe(true);
    }
  });
  // a floor, not an equality: main's index before b163 (after b161) had 1037 of 1037 offered (692 by capture), catalogue 725,
  // 10914 verses
  it('the front page count: 1037 of 1037 offered, at least 694 by capture (catalogue 727), 10914 verses (after b163)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(694);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(727);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Common Melody coverage (verify plan phase 2): b163 adds 6 index entries whole in Common Melody (899 -> 905)
  it('at least 905 index entries are whole in Common Melody (899 before b163)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(905);
  });
});

// reference b162: verify plan phase 2, three readings whole in Common Melody (speak-b162), all byte for byte: P'kudei 13-Mar-2027
// "Shabbat", Tol'dot 14-Nov-2026 "Shabbat Triennial year 2", Ki Tavo 29-Aug-2026 "Shabbat Triennial year 1"
describe('the committed index on the b162 readings', () => {
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the three lines captured, by option index (pinned to their names and first ranges: a positive control on the referent)
  const CAPTURED = [["P'kudei", 0, 'Shabbat', 'EXO38:21-39:1'], ["Tol'dot", 4, 'Shabbat Triennial year 2', 'GEN26:23-26:29'],
    ['Ki Tavo', 2, 'Shabbat Triennial year 1', 'DEU26:1-26:3']] as const;
  // main's index before b162 (after b163) had each of these in Common Melody at: 85 of 92, none of 40, 14 of 29; and
  // Vayakhel+P'kudei "Shabbat Triennial year 2" (not captured: its verses are item 1's) at 61 of 65
  const BEFORE: Record<string, number> = { "P'kudei": 85, "Tol'dot~4": 0, 'Ki Tavo~2': 14, "Vayakhel+P'kudei~4": 61 };
  it('the three captures: each line whole in Common Melody, by capture', () => {
    for (const [row, i, name, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw], `${row}~${i}`).toEqual([name, first]);
      const b = badge(row, i);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
    // red: Spiro was not captured, so none is whole in it (was Binder; reference b203-10 (P'kudei 2027) captured one of these lines in Binder)
    for (const [row, i] of CAPTURED) expect(whole(badge(row, i, 'ashkenazic-spiro')), `${row}~${i}`).toBe(false);
  });
  it("4 index entries whole in Common Melody that main's index had not (P'kudei 85 -> 92 of 92, Tol'dot~4 0 -> 40, Ki Tavo~2 14 -> 29, Vayakhel+P'kudei~4 61 -> 65)", () => {
    for (const [k, before] of Object.entries(BEFORE)) {
      const r = index.readings[k];
      expect(r, k).toBeDefined();
      expect(r.m > 0 && r.s[CM] === r.m, k).toBe(true);
      expect(r.s[CM] ?? 0, k).toBeGreaterThan(before);
    }
  });
  // Tol'dot "Shabbat" became whole in Common Melody by reference b188's own capture (speak-b188 1): its red moved to Binder, still uncaptured;
  // Ki Tavo's likewise by reference b191 (speak-b191 3); Tol'dot's moved to Spiro when reference b208-12 captured it in Binder, Ki Tavo's when
  // reference b213-9 did
  it("neighbours not captured stay as they were: Tol'dot's and Ki Tavo's Annual \"Shabbat\" are not whole in Spiro", () => {
    expect(whole(badge("Tol'dot", 0, 'ashkenazic-spiro'))).toBe(false);
    expect(whole(badge('Ki Tavo', 0, 'ashkenazic-spiro'))).toBe(false);
  });
  // a floor, not an equality: main's index before b162 (after b163) had 1037 of 1037 offered (694 by capture), catalogue 727,
  // 10914 verses
  it('the front page count: 1037 of 1037 offered, at least 696 by capture (catalogue 729), 10914 verses (after b162)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(696);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(729);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Common Melody coverage (verify plan phase 2): b162 adds 7 index entries whole in Common Melody (905 -> 912): the three lines captured, P'kudei~0's date-specific Maftir (m29), and Vayakhel+P'kudei~4 (year 2) with its two Maftir variants (m11, m14)
  it('at least 912 index entries are whole in Common Melody (905 before b162)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(912);
  });
});

// reference b164: verify plan phase 2, four readings whole in Common Melody (speak-b164), all byte for byte: Sh'mini 11-Apr-2026
// and B'midbar 16-May-2026 "Shabbat Triennial year 2", Vayigash 27-Dec-2025 "Shabbat Triennial year 3", Bo 24-Jan-2026
// "Shabbat Triennial year 1"
describe('the committed index on the b164 readings', () => {
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the four lines captured, by option index (pinned to their names and first ranges: a positive control on the referent)
  const CAPTURED = [["Sh'mini", 4, 'Shabbat Triennial year 2', 'LEV10:12-10:15'], ["B'midbar", 4, 'Shabbat Triennial year 2', 'NUM2:1-2:9'],
    ['Vayigash', 6, 'Shabbat Triennial year 3', 'GEN46:28-46:30'], ['Bo', 2, 'Shabbat Triennial year 1', 'EXO10:1-10:3']] as const;
  // the index entries b164 makes whole in Common Melody: the four lines captured and Sh'mini year 2's date-specific Maftir row ~m12
  const NEW = ["B'midbar~4", 'Bo~2', "Sh'mini~4", "Sh'mini~4~m12", 'Vayigash~6'];
  it('the four captures: each line whole in Common Melody, by capture', () => {
    for (const [row, i, name, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw], `${row}~${i}`).toEqual([name, first]);
      const b = badge(row, i);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
    // red: Spiro was not captured, so none is whole in it (was Binder; reference b201-3 (Bo year 1) captured one of these lines in Binder)
    for (const [row, i] of CAPTURED) expect(whole(badge(row, i, 'ashkenazic-spiro')), `${row}~${i}`).toBe(false);
  });
  it("in Common Melody on main's index before b164: Sh'mini~4 0 of 41, B'midbar~4 0 of 47, Vayigash~6 0 of 34, Bo~2 11 of 32; now every verse", () => {
    for (const [k, m] of [["Sh'mini~4", 41], ["Sh'mini~4~m12", 63], ["B'midbar~4", 47], ['Vayigash~6', 34], ['Bo~2', 32]] as const) {
      expect(index.readings[k], k).toMatchObject({ m });
      expect(index.readings[k].s[CM], k).toBe(m);
    }
  });
  it("5 index entries whole in Common Melody that main's index had not", () => {
    for (const k of NEW) {
      const r = index.readings[k];
      expect(r, k).toBeDefined();
      expect(r.m > 0 && r.s[CM] === r.m, k).toBe(true);
    }
  });
  // a floor, not an equality: main's index before b164 (after b162) had 1037 of 1037 offered (696 by capture), catalogue 729,
  // 10914 verses. Bo~2 was already whole by capture in Idelsohn, so 4 captures add 3.
  it('the front page count: 1037 of 1037 offered, at least 699 by capture (catalogue 732), 10914 verses (after b164)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(699);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(732);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Common Melody coverage (verify plan phase 2): b164 adds 5 index entries whole in Common Melody (912 -> 917)
  it('at least 917 index entries are whole in Common Melody (912 before b164)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(917);
  });
});

// reference b165: verify plan phase 2, four readings whole in Common Melody (speak-b165), all byte for byte: Sh'mot 10-Jan-2026
// and Shoftim 15-Aug-2026 "Shabbat Triennial year 3", Emor 2-May-2026 "Shabbat Triennial year 2", Ki Tissa 27-Feb-2027
// "Shabbat Triennial year 1"
describe('the committed index on the b165 readings', () => {
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the four lines captured, by option index (pinned to their names and first ranges: a positive control on the referent)
  const CAPTURED = [["Sh'mot", 6, 'Shabbat Triennial year 3', 'EXO4:18-4:20'], ['Emor', 4, 'Shabbat Triennial year 2', 'LEV22:17-22:20'],
    ['Shoftim', 6, 'Shabbat Triennial year 3', 'DEU19:14-19:21'], ['Ki Tissa', 2, 'Shabbat Triennial year 1', 'EXO30:11-30:13']] as const;
  // the index entries b165 makes whole in Common Melody: the four lines captured and Ki Tissa year 1's date-specific Maftir row ~m12
  const NEW = ['Emor~4', 'Ki Tissa~2', 'Ki Tissa~2~m12', "Sh'mot~6", 'Shoftim~6'];
  it('the four captures: each line whole in Common Melody, by capture', () => {
    for (const [row, i, name, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw], `${row}~${i}`).toEqual([name, first]);
      const b = badge(row, i);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
    // red: a melody not captured for the line is not whole in it: Spiro (was Binder; reference b199 captured Emor year 2 in Binder), and
    // for Ki Tissa year 1, which Spiro sings whole (its Spiro captures), Weisberg (no plan phase targets either)
    for (const [row, i] of CAPTURED) {
      const other = row === 'Ki Tissa' ? 'ashkenazic-weisberg' : 'ashkenazic-spiro';
      expect(whole(badge(row, i, other)), `${row}~${i} ${other}`).toBe(false);
    }
  });
  it("in Common Melody on main's index before b165: Sh'mot~6 0 of 38, Emor~4 37 of 39, Shoftim~6 0 of 37, Ki Tissa~2 42 of 45; now every verse", () => {
    for (const [k, m] of [["Sh'mot~6", 38], ['Emor~4', 39], ['Shoftim~6', 37], ['Ki Tissa~2', 45], ['Ki Tissa~2~m12', 67]] as const) {
      expect(index.readings[k], k).toMatchObject({ m });
      expect(index.readings[k].s[CM], k).toBe(m);
    }
  });
  it("5 index entries whole in Common Melody that main's index had not", () => {
    for (const k of NEW) {
      const r = index.readings[k];
      expect(r, k).toBeDefined();
      expect(r.m > 0 && r.s[CM] === r.m, k).toBe(true);
    }
  });
  // a floor, not an equality: main's index before b165 (after b164) had 1037 of 1037 offered (699 by capture), catalogue 732,
  // 10914 verses. Ki Tissa~2 was already whole by capture in Spiro, so 4 captures add 3.
  it('the front page count: 1037 of 1037 offered, at least 702 by capture (catalogue 735), 10914 verses (after b165)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(702);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(735);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Common Melody coverage (verify plan phase 2): b165 adds 5 index entries whole in Common Melody (917 -> 922)
  it('at least 922 index entries are whole in Common Melody (917 before b165)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(922);
  });
});

// reference b166: verify plan phase 2, five readings whole in Common Melody (speak-b166), all byte for byte: Vayeitzei 29-Nov-2025,
// T'tzaveh 20-Feb-2027, Vayikra 21-Mar-2026 and Tzav 28-Mar-2026 "Shabbat Triennial year 3", and the custom range LEV5:19-5:20
// (pinned with the other custom ranges above)
describe('the committed index on the b166 readings', () => {
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the four lines captured, by option index (pinned to their names and first ranges: a positive control on the referent)
  const CAPTURED = [['Vayeitzei', 6, 'Shabbat Triennial year 3', 'GEN31:17-31:21'], ["T'tzaveh", 6, 'Shabbat Triennial year 3', 'EXO29:19-29:21'],
    ['Vayikra', 9, 'Shabbat Triennial year 3', 'LEV4:27-4:31'], ['Tzav', 6, 'Shabbat Triennial year 3', 'LEV8:1-8:5']] as const;
  // the index entries b166 makes whole in Common Melody: the four lines captured, their date-specific Maftir rows, and Vayikra~10
  // (year 3 on Shabbat Rosh Chodesh: Shishi LEV5:17-5:26, Maftir NUM28:9-28:15) with its Maftir row, where Lev 5:19-20 sit inside
  // Shishi: sung so in the custom range LEV5:19-5:20 (item 4), not in item 3 (where 5:19 closes Shishi and 5:20 opens Sh'vi'i)
  const NEW = ["T'tzaveh~6", "T'tzaveh~6~m11", 'Tzav~6', 'Tzav~6~m12', 'Tzav~6~m15', 'Vayeitzei~6', 'Vayikra~10', 'Vayikra~10~m15', 'Vayikra~9', 'Vayikra~9~m15'];
  it('the four catalogue captures: each line whole in Common Melody, by capture', () => {
    for (const [row, i, name, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw], `${row}~${i}`).toEqual([name, first]);
      const b = badge(row, i);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
    // red: Spiro was not captured, so none is whole in it (was Binder; reference b203-13 (Vayikra year 3) captured one of these lines in Binder)
    for (const [row, i] of CAPTURED) expect(whole(badge(row, i, 'ashkenazic-spiro')), `${row}~${i}`).toBe(false);
  });
  it('Vayikra~10 (year 3, Shabbat Rosh Chodesh): whole in Common Melody, Lev 4:27-5:26 and Num 28:9-15 (item 4 supplies Lev 5:19-20 inside Shishi)', () => {
    const o = sedrot.find((x) => x.name === 'Vayikra')!.options[10];
    expect([o.name, o.parts.map((p) => p.raw).slice(5)]).toEqual(['Shabbat Triennial year 3', ['LEV5:17-5:26', 'NUM28:9-28:15']]);
    expect(whole(badge('Vayikra', 10)) && badge('Vayikra', 10).level).toBe('verified');
  });
  it("in Common Melody on main's index before b166: Vayeitzei~6 36 of 41, T'tzaveh~6 0 of 38, Vayikra~9 0 of 35, Vayikra~10 7 of 42, Tzav~6 1 of 36; now every verse", () => {
    for (const [k, m] of [['Vayeitzei~6', 41], ["T'tzaveh~6", 38], ['Vayikra~9', 35], ['Vayikra~10', 42], ['Tzav~6', 36]] as const) {
      expect(index.readings[k], k).toMatchObject({ m });
      expect(index.readings[k].s[CM], k).toBe(m);
    }
  });
  it("10 index entries whole in Common Melody that main's index had not", () => {
    for (const k of NEW) {
      const r = index.readings[k];
      expect(r, k).toBeDefined();
      expect(r.m > 0 && r.s[CM] === r.m, k).toBe(true);
    }
  });
  // a floor, not an equality: main's index before b166 (after b165) had 1037 of 1037 offered (702 by capture), catalogue 735,
  // 10914 verses. Vayeitzei~6 was already whole by capture in Kreinces (b111-3), so 4 captures add 3.
  it('the front page count: 1037 of 1037 offered, at least 705 by capture (catalogue 738), 10914 verses (after b166)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(705);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(738);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Common Melody coverage (verify plan phase 2): b166 adds 10 index entries whole in Common Melody (922 -> 932)
  it('at least 932 index entries are whole in Common Melody (922 before b166)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(932);
  });
});

// reference b167: verify plan phase 2, five readings whole in Common Melody (speak-b167), all byte for byte: In Israel Mattot 23-Jul-2022,
// Ki Tavo 29-Aug-2026 and Bo 24-Jan-2026 "Shabbat Triennial year 2", Korach 20-Jun-2026 "Shabbat Triennial year 3", and the custom
// range NUM33:3-33:4 (pinned with the other custom ranges above)
describe('the committed index on the b167 readings', () => {
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the four lines captured, by option index (pinned to their names and first ranges: a positive control on the referent)
  const CAPTURED = [['Mattot', 5, 'Shabbat Triennial year 2', 'NUM32:1-32:4'], ['Ki Tavo', 4, 'Shabbat Triennial year 2', 'DEU26:12-26:15'],
    ['Bo', 4, 'Shabbat Triennial year 2', 'EXO11:4-11:10'], ['Korach', 6, 'Shabbat Triennial year 3', 'NUM17:25-18:7']] as const;
  // the index entries b167 makes whole in Common Melody: the four lines captured, Korach's date-specific Maftir row, and
  // Mattot+Masei~10 (year 2 on the combined row: Chamishi NUM33:1-33:10, where Num 33:3-4 sit mid-aliyah, sung so in the custom
  // range NUM33:3-33:4, item 2) with its Maftir row
  const NEW = ['Bo~4', 'Ki Tavo~4', 'Korach~6', 'Korach~6~m11', 'Mattot+Masei~10', 'Mattot+Masei~10~m16', 'Mattot~5'];
  it('the four catalogue captures: each line whole in Common Melody, by capture', () => {
    for (const [row, i, name, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw], `${row}~${i}`).toEqual([name, first]);
      const b = badge(row, i);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
    // red: Spiro was not captured, so none is whole in it
    for (const [row, i] of CAPTURED) expect(whole(badge(row, i, 'ashkenazic-spiro')), `${row}~${i}`).toBe(false);
  });
  it('Mattot+Masei~10 (year 2 on the combined row): whole in Common Melody, Num 33:3-4 inside Chamishi NUM33:1-33:10 (item 2)', () => {
    const o = sedrot.find((x) => x.name === 'Mattot+Masei')!.options[10];
    expect([o.name, o.parts.map((p) => p.raw)[4]]).toEqual(['Shabbat Triennial year 2', 'NUM33:1-33:10']);
    expect(whole(badge('Mattot+Masei', 10)) && badge('Mattot+Masei', 10).level).toBe('verified');
  });
  it("in Common Melody on main's index before b167: Mattot~5 37 of 42, Ki Tavo~4 14 of 40, Bo~4 8 of 35, Korach~6 0 of 36, Mattot+Masei~10 88 of 91; now every verse", () => {
    for (const [k, m] of [['Mattot~5', 42], ['Ki Tavo~4', 40], ['Bo~4', 35], ['Korach~6', 36], ['Mattot+Masei~10', 91]] as const) {
      expect(index.readings[k], k).toMatchObject({ m });
      expect(index.readings[k].s[CM], k).toBe(m);
    }
  });
  it("7 index entries whole in Common Melody that main's index had not", () => {
    for (const k of NEW) {
      const r = index.readings[k];
      expect(r, k).toBeDefined();
      expect(r.m > 0 && r.s[CM] === r.m, k).toBe(true);
    }
  });
  // a floor, not an equality: main's index before b167 (after b166) had 1037 of 1037 offered (705 by capture), catalogue 738,
  // 10914 verses. Ki Tavo~4 was already whole by capture in Avery/Binder and Binder Mod 2 (b106a-2, b101-4), so 4 captures add 3.
  it('the front page count: 1037 of 1037 offered, at least 708 by capture (catalogue 741), 10914 verses (after b167)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(708);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(741);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Common Melody coverage (verify plan phase 2): b167 adds 7 index entries whole in Common Melody (932 -> 939)
  it('at least 939 index entries are whole in Common Melody (932 before b167)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(939);
  });
});

// reference b168: verify plan phase 2, four Triennial readings whole in Common Melody (speak-b168), all byte for byte: Sh'mini
// 11-Apr-2026 and Emor 2-May-2026 "Shabbat Triennial year 3", Va'eira 17-Jan-2026 "Shabbat Triennial year 2", B'ha'alotcha
// 6-Jun-2026 "Shabbat Triennial year 1"
describe('the committed index on the b168 readings', () => {
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the four lines captured, by option index (pinned to their names and first ranges: a positive control on the referent)
  const CAPTURED = [["Sh'mini", 6, 'Shabbat Triennial year 3', 'LEV11:1-11:8'], ["Va'eira", 4, 'Shabbat Triennial year 2', 'EXO7:8-7:13'],
    ['Emor', 6, 'Shabbat Triennial year 3', 'LEV23:23-23:25'], ["B'ha'alotcha", 2, 'Shabbat Triennial year 1', 'NUM8:1-8:4']] as const;
  // the index entries b168 makes whole in Common Melody: the four lines captured and the date-specific Maftir rows of
  // Sh'mini~6 and Va'eira~4 (~m12)
  const NEW = ["B'ha'alotcha~2", 'Emor~6', "Sh'mini~6", "Sh'mini~6~m12", "Va'eira~4", "Va'eira~4~m12"];
  it('the four captures: each line whole in Common Melody, by capture', () => {
    for (const [row, i, name, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw], `${row}~${i}`).toEqual([name, first]);
      const b = badge(row, i);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
    // red: Spiro was not captured, so none is whole in it
    for (const [row, i] of CAPTURED) expect(whole(badge(row, i, 'ashkenazic-spiro')), `${row}~${i}`).toBe(false);
  });
  it("in Common Melody on main's index before b168: Sh'mini~6 32 of 47, Va'eira~4 0 of 37, Emor~6 41 of 45, B'ha'alotcha~2 27 of 40; now every verse", () => {
    for (const [k, m] of [["Sh'mini~6", 47], ["Sh'mini~6~m12", 69], ["Va'eira~4", 37], ["Va'eira~4~m12", 44], ['Emor~6', 45], ["B'ha'alotcha~2", 40]] as const) {
      expect(index.readings[k], k).toMatchObject({ m });
      expect(index.readings[k].s[CM], k).toBe(m);
    }
  });
  it("6 index entries whole in Common Melody that main's index had not", () => {
    for (const k of NEW) {
      const r = index.readings[k];
      expect(r, k).toBeDefined();
      expect(r.m > 0 && r.s[CM] === r.m, k).toBe(true);
    }
  });
  // a floor, not an equality: main's index before b168 (after b167) had 1037 of 1037 offered (708 by capture), catalogue 741,
  // 10914 verses. B'ha'alotcha~2 was already whole by capture in Idelsohn, so 4 captures add 3.
  it('the front page count: 1037 of 1037 offered, at least 711 by capture (catalogue 744), 10914 verses (after b168)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(711);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(744);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Common Melody coverage (verify plan phase 2): b168 adds 6 index entries whole in Common Melody (939 -> 945)
  it('at least 945 index entries are whole in Common Melody (939 before b168)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(945);
  });
});

// reference b169: verify plan phase 2, four Triennial readings whole in Common Melody (speak-b169), all byte for byte: Sh'mot
// 10-Jan-2026 "Shabbat Triennial year 1", Korach 20-Jun-2026 "Shabbat Triennial year 2", Lech L'cha 24-Oct-2026 and Eikev
// 1-Aug-2026 "Shabbat Triennial year 3"
describe('the committed index on the b169 readings', () => {
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the four lines captured, by option index (pinned to their names and first ranges: a positive control on the referent)
  const CAPTURED = [["Sh'mot", 2, 'Shabbat Triennial year 1', 'EXO1:1-1:7'], ['Korach', 4, 'Shabbat Triennial year 2', 'NUM16:20-16:27'],
    ["Lech L'cha", 6, 'Shabbat Triennial year 3', 'GEN16:1-16:6'], ['Eikev', 6, 'Shabbat Triennial year 3', 'DEU10:12-10:15']] as const;
  // the index entries b169 makes whole in Common Melody: the four lines captured and Korach year 2's date-specific Maftir row (~m11)
  const NEW = ['Eikev~6', 'Korach~4', 'Korach~4~m11', "Lech L'cha~6", "Sh'mot~2"];
  it('the four captures: each line whole in Common Melody, by capture', () => {
    for (const [row, i, name, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw], `${row}~${i}`).toEqual([name, first]);
      const b = badge(row, i);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
    // red: Spiro was not captured, so none is whole in it (was Binder; reference b201-1 (Sh'mot year 1) captured one of these lines in Binder)
    for (const [row, i] of CAPTURED) expect(whole(badge(row, i, 'ashkenazic-spiro')), `${row}~${i}`).toBe(false);
  });
  it("in Common Melody on main's index before b169: Sh'mot~2 17 of 47, Korach~4 1 of 40, Lech L'cha~6 0 of 43, Eikev~6 0 of 36; now every verse", () => {
    for (const [k, m] of [["Sh'mot~2", 47], ['Korach~4', 40], ['Korach~4~m11', 47], ["Lech L'cha~6", 43], ['Eikev~6', 36]] as const) {
      expect(index.readings[k], k).toMatchObject({ m });
      expect(index.readings[k].s[CM], k).toBe(m);
    }
  });
  it("5 index entries whole in Common Melody that main's index had not", () => {
    for (const k of NEW) {
      const r = index.readings[k];
      expect(r, k).toBeDefined();
      expect(r.m > 0 && r.s[CM] === r.m, k).toBe(true);
    }
  });
  // a floor, not an equality: main's index before b169 (after b168) had 1037 of 1037 offered (711 by capture), catalogue 744,
  // 10914 verses. Sh'mot~2 was already whole by capture in Avery/Binder, Jacobson, Spiro and Weisberg, so 4 captures add 3.
  it('the front page count: 1037 of 1037 offered, at least 714 by capture (catalogue 747), 10914 verses (after b169)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(714);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(747);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Common Melody coverage (verify plan phase 2): b169 adds 5 index entries whole in Common Melody (945 -> 950)
  it('at least 950 index entries are whole in Common Melody (945 before b169)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(950);
  });
});

// reference b170: verify plan phase 2, four readings whole in Common Melody (speak-b170), all byte for byte: Sh'mini 11-Apr-2026
// "Haftarah: Most Ashkenazim", Lech L'cha 24-Oct-2026 "Shabbat Triennial year 2", Vayigash 27-Dec-2025 "Shabbat Triennial
// year 1", K'doshim 11-May-2024 "Shabbat Triennial year 3"
describe('the committed index on the b170 readings', () => {
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the four lines captured, by option index (pinned to their names and first ranges: a positive control on the referent)
  const CAPTURED = [["Sh'mini", 10, 'Most Ashkenazim', '2SA6:1-7:17'], ["Lech L'cha", 4, 'Shabbat Triennial year 2', 'GEN14:1-14:9'],
    ['Vayigash', 2, 'Shabbat Triennial year 1', 'GEN44:18-44:20'], ["K'doshim", 10, 'Shabbat Triennial year 3', 'LEV19:23-19:25']] as const;
  // the index entries b170 makes whole in Common Melody: the four lines captured and K'doshim year 3's date-specific Maftir row (~m20)
  const NEW = ["K'doshim~10", "K'doshim~10~m20", "Lech L'cha~4", "Sh'mini~10", 'Vayigash~2'];
  it('the four captures: each line whole in Common Melody, by capture', () => {
    for (const [row, i, name, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw], `${row}~${i}`).toEqual([name, first]);
      const b = badge(row, i);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
    // red: Spiro was not captured, so none is whole in it (was Binder; reference b200 captured these lines in Binder)
    for (const [row, i] of CAPTURED) expect(whole(badge(row, i, 'ashkenazic-spiro')), `${row}~${i}`).toBe(false);
  });
  it("in Common Melody on main's index before b170: Sh'mini~10 18 of 40, Lech L'cha~4 0 of 45, Vayigash~2 13 of 44, K'doshim~10 40 of 42; now every verse", () => {
    for (const [k, m] of [["Sh'mini~10", 40], ["Lech L'cha~4", 45], ['Vayigash~2', 44], ["K'doshim~10", 42], ["K'doshim~10~m20", 49]] as const) {
      expect(index.readings[k], k).toMatchObject({ m });
      expect(index.readings[k].s[CM], k).toBe(m);
    }
  });
  it("5 index entries whole in Common Melody that main's index had not", () => {
    for (const k of NEW) {
      const r = index.readings[k];
      expect(r, k).toBeDefined();
      expect(r.m > 0 && r.s[CM] === r.m, k).toBe(true);
    }
  });
  // a floor, not an equality: main's index before b170 (after b169) had 1037 of 1037 offered (714 by capture), catalogue 747,
  // 10914 verses. Sh'mini~10, Vayigash~2 and K'doshim~10 were already whole by capture in other styles, so 4 captures add 1.
  it('the front page count: 1037 of 1037 offered, at least 715 by capture (catalogue 748), 10914 verses (after b170)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(715);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(748);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Common Melody coverage (verify plan phase 2): b170 adds 5 index entries whole in Common Melody (950 -> 955)
  it('at least 955 index entries are whole in Common Melody (950 before b170)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(955);
  });
});

// reference b171: verify plan phase 2, four readings whole in Common Melody (speak-b171), all byte for byte: Chayei Sarah 7-Nov-2026
// and Vayikra 21-Mar-2026 "Shabbat Triennial year 2", Korach 20-Jun-2026 "Shabbat" (Annual), and the custom range LEV4:21-4:22
// (pinned with the other custom ranges above)
describe('the committed index on the b171 readings', () => {
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the three lines captured, by option index (pinned to their names and first ranges: a positive control on the referent)
  const CAPTURED = [['Chayei Sarah', 4, 'Shabbat Triennial year 2', 'GEN24:10-24:14'], ['Vayikra', 6, 'Shabbat Triennial year 2', 'LEV3:1-3:5'],
    ['Korach', 0, 'Shabbat', 'NUM16:1-16:13']] as const;
  // the index entries b171 makes whole in Common Melody: the three lines captured, their date-specific Maftir rows, Korach~2
  // (year 1, NUM16:1-17:15, inside item 4) with its Maftir row, and Vayikra~7 (year 2 on Shabbat Rosh Chodesh: Shishi
  // LEV4:13-4:26, Sh'vi'i NUM28:9-28:15) with its Maftir row, where Lev 4:21-22 sit inside Shishi: sung so in the custom range
  // LEV4:21-4:22 (item 3), not in item 2 (where 4:21 closes Shishi and 4:22 opens Sh'vi'i)
  const NEW = ['Chayei Sarah~4', 'Korach', 'Korach~0~m11', 'Korach~2', 'Korach~2~m11', 'Vayikra~6', 'Vayikra~6~m15', 'Vayikra~7', 'Vayikra~7~m15'];
  it('the three catalogue captures: each line whole in Common Melody, by capture', () => {
    for (const [row, i, name, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw], `${row}~${i}`).toEqual([name, first]);
      const b = badge(row, i);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
    // red: Spiro was not captured, so none is whole in it (was Binder; reference b203-12 (Vayikra year 2) captured one of these lines in Binder)
    for (const [row, i] of CAPTURED) expect(whole(badge(row, i, 'ashkenazic-spiro')), `${row}~${i}`).toBe(false);
  });
  it('Vayikra~7 (year 2, Shabbat Rosh Chodesh): whole in Common Melody, Lev 3:1-4:26 and Num 28:9-15 (item 3 supplies Lev 4:21-22 inside Shishi)', () => {
    const o = sedrot.find((x) => x.name === 'Vayikra')!.options[7];
    expect([o.name, o.parts.map((p) => p.raw).slice(5)]).toEqual(['Shabbat Triennial year 2', ['LEV4:13-4:26', 'NUM28:9-28:15']]);
    expect(whole(badge('Vayikra', 7)) && badge('Vayikra', 7).level).toBe('verified');
  });
  it('Korach~2 (year 1, Num 16:1-17:15): whole in Common Melody, inside item 4', () => {
    const o = sedrot.find((x) => x.name === 'Korach')!.options[2];
    expect([o.name, o.parts[0].raw, o.parts[6].raw]).toEqual(['Shabbat Triennial year 1', 'NUM16:1-16:3', 'NUM17:9-17:15']);
    expect(whole(badge('Korach', 2)) && badge('Korach', 2).level).toBe('verified');
  });
  it("in Common Melody on main's index before b171: Chayei Sarah~4 0 of 43, Vayikra~6 0 of 43, Vayikra~7 7 of 50, Korach 78 of 95, Korach~2 42 of 50; now every verse", () => {
    for (const [k, m] of [['Chayei Sarah~4', 43], ['Vayikra~6', 43], ['Vayikra~7', 50], ['Korach', 95], ['Korach~2', 50]] as const) {
      expect(index.readings[k], k).toMatchObject({ m });
      expect(index.readings[k].s[CM], k).toBe(m);
    }
  });
  it("9 index entries whole in Common Melody that main's index had not", () => {
    for (const k of NEW) {
      const r = index.readings[k];
      expect(r, k).toBeDefined();
      expect(r.m > 0 && r.s[CM] === r.m, k).toBe(true);
    }
  });
  // a floor, not an equality: main's index before b171 (after b170) had 1037 of 1037 offered (715 by capture), catalogue 748,
  // 10914 verses. Korach "Shabbat" was already whole by capture in Idelsohn (b95-2), so 3 catalogue captures add 2.
  it('the front page count: 1037 of 1037 offered, at least 717 by capture (catalogue 750), 10914 verses (after b171)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(717);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(750);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Common Melody coverage (verify plan phase 2): b171 adds 9 index entries whole in Common Melody (955 -> 964)
  it('at least 964 index entries are whole in Common Melody (955 before b171)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(964);
  });
});

// reference b172: verify plan phase 2, three Triennial readings whole in Common Melody (speak-b172), all byte for byte: R'eh
// 8-Aug-2026 "Shabbat Triennial year 1", B'midbar 16-May-2026 "Shabbat Triennial year 1", Sh'lach 13-Jun-2026 "Shabbat
// Triennial year 2"
describe('the committed index on the b172 readings', () => {
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the three lines captured, by option index (pinned to their names and first ranges: a positive control on the referent)
  const CAPTURED = [["R'eh", 2, 'Shabbat Triennial year 1', 'DEU11:26-11:31'], ["B'midbar", 2, 'Shabbat Triennial year 1', 'NUM1:1-1:4'],
    ["Sh'lach", 4, 'Shabbat Triennial year 2', 'NUM14:8-14:10']] as const;
  // the index entries b172 makes whole in Common Melody: the three lines captured and R'eh year 1's date-specific Maftir row (~m10)
  const NEW = ["B'midbar~2", "R'eh~2", "R'eh~2~m10", "Sh'lach~4"];
  it('the three captures: each line whole in Common Melody, by capture', () => {
    for (const [row, i, name, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw], `${row}~${i}`).toEqual([name, first]);
      const b = badge(row, i);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
    // red: Spiro was not captured, so none is whole in it
    for (const [row, i] of CAPTURED) expect(whole(badge(row, i, 'ashkenazic-spiro')), `${row}~${i}`).toBe(false);
  });
  it("in Common Melody on main's index before b172: R'eh~2 17 of 35, R'eh~2~m10 24 of 42, B'midbar~2 19 of 54, Sh'lach~4 0 of 45; now every verse", () => {
    for (const [k, m] of [["R'eh~2", 35], ["R'eh~2~m10", 42], ["B'midbar~2", 54], ["Sh'lach~4", 45]] as const) {
      expect(index.readings[k], k).toMatchObject({ m });
      expect(index.readings[k].s[CM], k).toBe(m);
    }
  });
  it("4 index entries whole in Common Melody that main's index had not", () => {
    for (const k of NEW) {
      const r = index.readings[k];
      expect(r, k).toBeDefined();
      expect(r.m > 0 && r.s[CM] === r.m, k).toBe(true);
    }
  });
  // a floor, not an equality: main's index before b172 (after b171) had 1037 of 1037 offered (717 by capture), catalogue 750,
  // 10914 verses. R'eh~2, B'midbar~2 and Sh'lach~4 were already whole by capture in other styles, so 3 captures add 1.
  it('the front page count: 1037 of 1037 offered, at least 718 by capture (catalogue 751), 10914 verses (after b172)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(718);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(751);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Common Melody coverage (verify plan phase 2): b172 adds 4 index entries whole in Common Melody (964 -> 968)
  it('at least 968 index entries are whole in Common Melody (964 before b172)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(968);
  });
});

// reference b173: verify plan phase 2, three readings whole in Common Melody (speak-b173), all byte for byte: Balak 8-Jul-2028
// "Shabbat" (Annual, +1 year), Eikev 1-Aug-2026 "Shabbat Triennial year 1", Vayishlach 6-Dec-2025 "Shabbat Triennial year 3"
describe('the committed index on the b173 readings', () => {
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the three lines captured, by option index (pinned to their names and first ranges: a positive control on the referent)
  const CAPTURED = [['Balak', 1, 'Shabbat', 'NUM22:2-22:12'], ['Eikev', 2, 'Shabbat Triennial year 1', 'DEU7:12-7:16'],
    ['Vayishlach', 6, 'Shabbat Triennial year 3', 'GEN35:16-35:26']] as const;
  // the index entries b173 makes whole in Common Melody: the three lines captured, and Chukkat+Balak~4 (year 3, whose Balak
  // verses item 1 sings the same way)
  const NEW = ['Balak~1', 'Chukkat+Balak~4', 'Eikev~2', 'Vayishlach~6'];
  it('the three captures: each line whole in Common Melody, by capture', () => {
    for (const [row, i, name, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw], `${row}~${i}`).toEqual([name, first]);
      const b = badge(row, i);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
    // red: Spiro was not captured, so none is whole in it
    for (const [row, i] of CAPTURED) expect(whole(badge(row, i, 'ashkenazic-spiro')), `${row}~${i}`).toBe(false);
  });
  it("in Common Melody on main's index before b173: Balak~1 98 of 104, Chukkat+Balak~4 51 of 53, Eikev~2 23 of 38, Vayishlach~6 52 of 57; now every verse", () => {
    for (const [k, m] of [['Balak~1', 104], ['Chukkat+Balak~4', 53], ['Eikev~2', 38], ['Vayishlach~6', 57]] as const) {
      expect(index.readings[k], k).toMatchObject({ m });
      expect(index.readings[k].s[CM], k).toBe(m);
    }
  });
  it("4 index entries whole in Common Melody that main's index had not", () => {
    for (const k of NEW) {
      const r = index.readings[k];
      expect(r, k).toBeDefined();
      expect(r.m > 0 && r.s[CM] === r.m, k).toBe(true);
    }
  });
  // a floor, not an equality: main's index before b173 (after b172) had 1037 of 1037 offered (718 by capture), catalogue 751,
  // 10914 verses. Balak~1 and Vayishlach~6 were already whole by capture in Idelsohn.
  it('the front page count: 1037 of 1037 offered, at least 720 by capture (catalogue 753), 10914 verses (after b173)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(720);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(753);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Common Melody coverage (verify plan phase 2): b173 adds 4 index entries whole in Common Melody (968 -> 972)
  it('at least 972 index entries are whole in Common Melody (968 before b173)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(972);
  });
});

// reference b174: verify plan phase 2, three Triennial year 2 readings whole in Common Melody (speak-b174), all byte for byte:
// Vayishlach 6-Dec-2025, Nasso 30-May-2026 and Sh'mot 10-Jan-2026 "Shabbat Triennial year 2"
describe('the committed index on the b174 readings', () => {
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the three lines captured, by option index (pinned to their names and first ranges: a positive control on the referent)
  const CAPTURED = [['Vayishlach', 4, 'Shabbat Triennial year 2', 'GEN34:1-34:4'], ['Nasso', 4, 'Shabbat Triennial year 2', 'NUM5:11-5:15'],
    ["Sh'mot", 4, 'Shabbat Triennial year 2', 'EXO3:1-3:6']] as const;
  // the index entries b174 makes whole in Common Melody: the three lines captured
  const NEW = ['Nasso~4', "Sh'mot~4", 'Vayishlach~4'];
  it('the three captures: each line whole in Common Melody, by capture', () => {
    for (const [row, i, name, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw], `${row}~${i}`).toEqual([name, first]);
      const b = badge(row, i);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
    // red: Spiro was not captured, so none is whole in it
    for (const [row, i] of CAPTURED) expect(whole(badge(row, i, 'ashkenazic-spiro')), `${row}~${i}`).toBe(false);
  });
  it("in Common Melody on main's index before b174: Vayishlach~4 40 of 46, Nasso~4 0 of 48, Sh'mot~4 0 of 39; now every verse", () => {
    for (const [k, m] of [['Vayishlach~4', 46], ['Nasso~4', 48], ["Sh'mot~4", 39]] as const) {
      expect(index.readings[k], k).toMatchObject({ m });
      expect(index.readings[k].s[CM], k).toBe(m);
    }
  });
  // Nasso's Annual line gained again at b183 (Nasso year 3 captured whole: 159 -> 164 of 176), so it is a floor here; b183-184 pins it exactly
  // Sh'mot's Annual line (110 of 124 after b174) became whole in Common Melody by reference b191's own capture (speak-b191 2): 124 of 124
  it("the Annual lines gain the verses they share: Nasso 117 -> 159 of 176 (164 after b183), Sh'mot 76 -> 110 of 124 (124 since b191) in Common Melody (still partial)", () => {
    expect(index.readings.Nasso).toMatchObject({ m: 176 });
    expect(index.readings.Nasso.s[CM]).toBeGreaterThanOrEqual(159);
    expect(index.readings["Sh'mot"]).toMatchObject({ m: 124 });
    expect(index.readings["Sh'mot"].s[CM]).toBe(124);
  });
  it("3 index entries whole in Common Melody that main's index had not", () => {
    for (const k of NEW) {
      const r = index.readings[k];
      expect(r, k).toBeDefined();
      expect(r.m > 0 && r.s[CM] === r.m, k).toBe(true);
    }
  });
  // a floor, not an equality: main's index before b174 (after b173) had 1037 of 1037 offered (720 by capture), catalogue 753,
  // 10914 verses. None of the three lines was whole by capture in any style, so 3 captures add 3.
  it('the front page count: 1037 of 1037 offered, at least 723 by capture (catalogue 756), 10914 verses (after b174)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(723);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(756);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Common Melody coverage (verify plan phase 2): b174 adds 3 index entries whole in Common Melody (972 -> 975)
  it('at least 975 index entries are whole in Common Melody (972 before b174)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(975);
  });
});

// reference b175: verify plan phase 2, three readings whole in Common Melody (speak-b175), all byte for byte: Eikev 1-Aug-2026
// "Shabbat Triennial year 2", Vayishlach 6-Dec-2025 "Shabbat Triennial year 1", Yom Kippur 21-Sep-2026 "Haftarah: Minchah (Jonah)"
describe('the committed index on the b175 readings', () => {
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the three lines captured, by option index (pinned to their names and first ranges: a positive control on the referent)
  const CAPTURED = [['Eikev', 4, 'Shabbat Triennial year 2', 'DEU9:4-9:10'], ['Vayishlach', 2, 'Shabbat Triennial year 1', 'GEN32:4-32:6'],
    ['Yom Kippur', 21, 'Minchah (Jonah)', 'JON1:1-4:11']] as const;
  // the index entries b175 makes whole in Common Melody: exactly the three lines captured
  const NEW = ['Eikev~4', 'Vayishlach~2', 'Yom Kippur~21'];
  it('the three captures: each line whole in Common Melody, by capture', () => {
    for (const [row, i, name, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw], `${row}~${i}`).toEqual([name, first]);
      const b = badge(row, i);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
    // red: Spiro was not captured, so none is whole in it
    for (const [row, i] of CAPTURED) expect(whole(badge(row, i, 'ashkenazic-spiro')), `${row}~${i}`).toBe(false);
  });
  it("in Common Melody on main's index before b175: Eikev~4 0 of 37, Vayishlach~2 25 of 50, Yom Kippur~21 3 of 51; now every verse", () => {
    for (const [k, m] of [['Eikev~4', 37], ['Vayishlach~2', 50], ['Yom Kippur~21', 51]] as const) {
      expect(index.readings[k], k).toMatchObject({ m });
      expect(index.readings[k].s[CM], k).toBe(m);
    }
  });
  it("3 index entries whole in Common Melody that main's index had not", () => {
    for (const k of NEW) {
      const r = index.readings[k];
      expect(r, k).toBeDefined();
      expect(r.m > 0 && r.s[CM] === r.m, k).toBe(true);
    }
  });
  // a floor, not an equality: main's index before b175 (after b174) had 1037 of 1037 offered (723 by capture), catalogue 756,
  // 10914 verses. Vayishlach~2 (Idelsohn) and Yom Kippur~21 (Binder, b113-2) were already whole by capture in other styles.
  it('the front page count: 1037 of 1037 offered, at least 724 by capture (catalogue 757), 10914 verses (after b175)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(724);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(757);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Common Melody coverage (verify plan phase 2): b175 adds 3 index entries whole in Common Melody (975 -> 978)
  it('at least 978 index entries are whole in Common Melody (975 before b175)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(978);
  });
});

// reference b176: verify plan phase 2, three readings whole in Common Melody (speak-b176), all byte for byte: R'eh 8-Aug-2026
// "Shabbat Triennial year 3", Pinchas 4-Jul-2026 "Shabbat Triennial year 1", D'varim 18-Jul-2026 "Shabbat - Sheni at v1:11"
describe('the committed index on the b176 readings', () => {
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the three lines captured, by option index (pinned to their names and first ranges: a positive control on the referent)
  const CAPTURED = [["R'eh", 6, 'Shabbat Triennial year 3', 'DEU15:1-15:6'], ['Pinchas', 2, 'Shabbat Triennial year 1', 'NUM25:10-25:12'],
    ["D'varim", 1, 'Shabbat - Sheni at v1:11', 'DEU1:1-1:10']] as const;
  // the index entries b176 makes whole in Common Melody: the three lines captured, R'eh year 3's date-specific Maftir row
  // (~m10), and D'varim's Annual "Shabbat" (the same verses as item 3, sung the same way)
  const NEW = ["D'varim", "D'varim~1", 'Pinchas~2', "R'eh~6", "R'eh~6~m10"];
  it('the three captures: each line whole in Common Melody, by capture', () => {
    for (const [row, i, name, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw], `${row}~${i}`).toEqual([name, first]);
      const b = badge(row, i);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
    // red: Spiro was not captured, so none is whole in it
    for (const [row, i] of CAPTURED) expect(whole(badge(row, i, 'ashkenazic-spiro')), `${row}~${i}`).toBe(false);
  });
  it("in Common Melody on main's index before b176: R'eh~6 37 of 40, R'eh~6~m10 44 of 47, Pinchas~2 13 of 60, D'varim~1 54 of 105, D'varim 56 of 105; now every verse", () => {
    for (const [k, m] of [["R'eh~6", 40], ["R'eh~6~m10", 47], ['Pinchas~2', 60], ["D'varim~1", 105], ["D'varim", 105]] as const) {
      expect(index.readings[k], k).toMatchObject({ m });
      expect(index.readings[k].s[CM], k).toBe(m);
    }
  });
  it("5 index entries whole in Common Melody that main's index had not", () => {
    for (const k of NEW) {
      const r = index.readings[k];
      expect(r, k).toBeDefined();
      expect(r.m > 0 && r.s[CM] === r.m, k).toBe(true);
    }
  });
  // Pinchas and R'eh "Shabbat" became whole in Common Melody by reference b194's own captures (speak-b194 3, 1): their reds moved to Binder;
  // Pinchas became whole in Binder by reference b198-12: both moved to Spiro (no plan phase targets it)
  it("neighbours not captured stay partial: Pinchas \"Shabbat\" and R'eh \"Shabbat\" in Spiro", () => {
    for (const k of ['Pinchas', "R'eh"]) expect((index.readings[k].s['ashkenazic-spiro'] ?? 0) < index.readings[k].m, k).toBe(true);
  });
  // a floor, not an equality: main's index before b176 (after b175) had 1037 of 1037 offered (724 by capture), catalogue 757,
  // 10914 verses
  it('the front page count: 1037 of 1037 offered, at least 725 by capture (catalogue 758), 10914 verses (after b176)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(725);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(758);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Common Melody coverage (verify plan phase 2): b176 adds 5 index entries whole in Common Melody (978 -> 983)
  it('at least 983 index entries are whole in Common Melody (978 before b176)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(983);
  });
});

// reference b177: verify plan phase 2, four readings whole in Common Melody (speak-b177), all byte for byte: the custom range
// DEU1:28-1:28 (pinned with the other custom ranges above), Noach 17-Oct-2026 "Shabbat Triennial year 1", Va'eira 17-Jan-2026
// "Shabbat Triennial year 3", and In Israel Pesach 2026 "Israel - Intermed. Day 1"
describe('the committed index on the b177 readings', () => {
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the three lines captured, by option index (pinned to their names and first ranges: a positive control on the referent)
  const CAPTURED = [['Noach', 2, 'Shabbat Triennial year 1', 'GEN6:9-6:16'], ["Va'eira", 6, 'Shabbat Triennial year 3', 'EXO8:16-8:23'],
    ['Pesach', 17, 'Israel - Intermed. Day 1', 'LEV22:26-23:8']] as const;
  // the index entries b177 makes whole in Common Melody: the three lines captured, Noach year 1's and Va'eira year 3's
  // date-specific Maftir rows, and D'varim~3 (year 1), whose Chamishi DEU1:22-1:28 ends on item 1's verse
  const NEW = ["D'varim~3", 'Noach~2', 'Noach~2~m13', 'Pesach~17', "Va'eira~6", "Va'eira~6~m12"];
  it('the three catalogue captures: each line whole in Common Melody, by capture', () => {
    for (const [row, i, name, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw], `${row}~${i}`).toEqual([name, first]);
      const b = badge(row, i);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
    // red: Spiro was not captured, so none is whole in it
    for (const [row, i] of CAPTURED) expect(whole(badge(row, i, 'ashkenazic-spiro')), `${row}~${i}`).toBe(false);
  });
  it("D'varim~3 (year 1, Chamishi DEU1:22-1:28): whole in Common Melody, Deu 1:28 from item 1", () => {
    const o = sedrot.find((x) => x.name === "D'varim")!.options[3];
    expect([o.name, o.parts[4].raw]).toEqual(['Shabbat Triennial year 1', 'DEU1:22-1:28']);
    expect(whole(badge("D'varim", 3)) && badge("D'varim", 3).level).toBe('verified');
  });
  it("in Common Melody on main's index before b177: D'varim~3 46 of 47, Noach~2 14 of 52, Noach~2~m13 21 of 59, Pesach~17 57 of 59, Va'eira~6 0 of 48, Va'eira~6~m12 7 of 55; now every verse", () => {
    for (const [k, m] of [["D'varim~3", 47], ['Noach~2', 52], ['Noach~2~m13', 59], ['Pesach~17', 59], ["Va'eira~6", 48], ["Va'eira~6~m12", 55]] as const) {
      expect(index.readings[k], k).toMatchObject({ m });
      expect(index.readings[k].s[CM], k).toBe(m);
    }
  });
  // Noach's Annual line gained again at b178 (Noach year 2 captured whole: 74 -> 139 of 153), so it is a floor here; b178 pins it exactly
  // Va'eira's Annual line (105 of 121 after b177) became whole in Common Melody by reference b191's own capture (speak-b191 1): 121 of 121
  it("the Annual lines gain the verses they share: Noach 38 -> 74 of 153 (139 after b178), Va'eira 63 -> 105 of 121 (121 since b191) in Common Melody (still partial)", () => {
    expect(index.readings.Noach).toMatchObject({ m: 153 });
    expect(index.readings.Noach.s[CM]).toBeGreaterThanOrEqual(74);
    expect(index.readings["Va'eira"]).toMatchObject({ m: 121 });
    expect(index.readings["Va'eira"].s[CM]).toBe(121);
  });
  it("6 index entries whole in Common Melody that main's index had not", () => {
    for (const k of NEW) {
      const r = index.readings[k];
      expect(r, k).toBeDefined();
      expect(r.m > 0 && r.s[CM] === r.m, k).toBe(true);
    }
  });
  // a floor, not an equality: main's index before b177 (after b176) had 1037 of 1037 offered (725 by capture), catalogue 758,
  // 10914 verses. Noach year 1 was already whole by capture in Idelsohn (b107-3), so 3 catalogue captures add 2.
  it('the front page count: 1037 of 1037 offered, at least 727 by capture (catalogue 760), 10914 verses (after b177)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(727);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(760);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Common Melody coverage (verify plan phase 2): b177 adds 6 index entries whole in Common Melody (983 -> 989)
  it('at least 989 index entries are whole in Common Melody (983 before b177)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(989);
  });
});

// reference b178: verify plan phase 2, three Triennial readings whole in Common Melody (speak-b178), all byte for byte: Pinchas 4-Jul-2026
// "Shabbat Triennial year 2", Ki Teitzei 22-Aug-2026 "Shabbat Triennial year 1", Noach 17-Oct-2026 "Shabbat Triennial year 2"
describe('the committed index on the b178 readings', () => {
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the three lines captured, by option index (pinned to their names and first ranges: a positive control on the referent)
  const CAPTURED = [['Pinchas', 4, 'Shabbat Triennial year 2', 'NUM26:52-26:56'], ['Ki Teitzei', 2, 'Shabbat Triennial year 1', 'DEU21:10-21:14'],
    ['Noach', 4, 'Shabbat Triennial year 2', 'GEN8:15-8:22']] as const;
  // the index entries b178 makes whole in Common Melody: the three lines captured and Noach year 2's date-specific Maftir row
  const NEW = ['Ki Teitzei~2', 'Noach~4', 'Noach~4~m13', 'Pinchas~4'];
  it('the three captures: each line whole in Common Melody, by capture', () => {
    for (const [row, i, name, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw], `${row}~${i}`).toEqual([name, first]);
      const b = badge(row, i);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
    // red: Spiro was not captured, so none is whole in it
    for (const [row, i] of CAPTURED) expect(whole(badge(row, i, 'ashkenazic-spiro')), `${row}~${i}`).toBe(false);
  });
  it("in Common Melody on main's index before b178: Pinchas~4 14 of 52, Ki Teitzei~2 12 of 50, Noach~4 0 of 69, Noach~4~m13 7 of 76; now every verse", () => {
    for (const [k, m] of [['Pinchas~4', 52], ['Ki Teitzei~2', 50], ['Noach~4', 69], ['Noach~4~m13', 76]] as const) {
      expect(index.readings[k], k).toMatchObject({ m });
      expect(index.readings[k].s[CM], k).toBe(m);
    }
  });
  // Ki Teitzei "Shabbat" (96 of 110 after b178) became whole in Common Melody by reference b188's own capture (speak-b188 4): 110 of 110.
  // Noach "Shabbat" (139 of 153) and its ~0~m13 (146 of 160) likewise by reference b192's own capture (speak-b192 1): 153 of 153, 160 of 160
  // Pinchas "Shabbat" (156 of 168) likewise by reference b194's own capture (speak-b194 3): 168 of 168
  it('the Annual lines gain the verses they share: Pinchas 121 -> 156 of 168 (168 since b194), Ki Teitzei 60 -> 96 of 110 (110 since b188), Noach 74 -> 139 of 153 (and its ~0~m13 81 -> 146 of 160; 153 and 160 since b192) in Common Melody (still partial)', () => {
    for (const [k, m, cm] of [['Pinchas', 168, 168], ['Noach', 153, 153], ['Noach~0~m13', 160, 160]] as const) {
      expect(index.readings[k], k).toMatchObject({ m });
      expect(index.readings[k].s[CM], k).toBe(cm);
    }
    expect(index.readings['Ki Teitzei']).toMatchObject({ m: 110 });
    expect(index.readings['Ki Teitzei'].s[CM]).toBe(110);
  });
  it("4 index entries whole in Common Melody that main's index had not", () => {
    for (const k of NEW) {
      const r = index.readings[k];
      expect(r, k).toBeDefined();
      expect(r.m > 0 && r.s[CM] === r.m, k).toBe(true);
    }
  });
  // a floor, not an equality: main's index before b178 (after b177) had 1037 of 1037 offered (727 by capture), catalogue 760,
  // 10914 verses. Ki Teitzei year 1 was already whole by capture in Chabad (b114-3), so 3 captures add 2.
  it('the front page count: 1037 of 1037 offered, at least 729 by capture (catalogue 762), 10914 verses (after b178)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(729);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(762);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Common Melody coverage (verify plan phase 2): b178 adds 4 index entries whole in Common Melody (989 -> 993)
  it('at least 993 index entries are whole in Common Melody (989 before b178)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(993);
  });
});

// reference b180: verify plan phase 2, three readings whole in Common Melody (speak-b180), all byte for byte after R-INVNUN-LEAD:
// B'ha'alotcha 6-Jun-2026 "Shabbat Triennial year 3", Vayeitzei 29-Nov-2025 "Shabbat Triennial year 1", Vayeira 31-Oct-2026
// "Shabbat Triennial year 2"
describe('the committed index on the b180 readings', () => {
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the three lines captured, by option index (pinned to their names and first ranges: a positive control on the referent)
  const CAPTURED = [["B'ha'alotcha", 6, 'Shabbat Triennial year 3', 'NUM10:35-11:9'], ['Vayeitzei', 2, 'Shabbat Triennial year 1', 'GEN28:10-28:12'],
    ['Vayeira', 4, 'Shabbat Triennial year 2', 'GEN19:1-19:11']] as const;
  it('the three captures: each line whole in Common Melody, by capture', () => {
    for (const [row, i, name, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw], `${row}~${i}`).toEqual([name, first]);
      const b = badge(row, i);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
    // red: Spiro was not captured, so none is whole in it
    for (const [row, i] of CAPTURED) expect(whole(badge(row, i, 'ashkenazic-spiro')), `${row}~${i}`).toBe(false);
  });
  it("in Common Melody on main's index before b180: B'ha'alotcha~6 48 of 53, Vayeitzei~2 59 of 61, Vayeira~4 0 of 56; now every verse", () => {
    for (const [k, m] of [["B'ha'alotcha~6", 53], ['Vayeitzei~2', 61], ['Vayeira~4', 56]] as const) {
      expect(index.readings[k], k).toMatchObject({ m });
      expect(index.readings[k].s[CM], k).toBe(m);
    }
  });
  // Vayeira "Shabbat" (135 of 147 after b180) became whole in Common Melody by reference b194's own capture (speak-b194 2): 147 of 147
  it('the Annual Vayeira line gains the verses it shares: 85 -> 135 of 147 (147 since b194) in Common Melody (still partial)', () => {
    expect(index.readings.Vayeira).toMatchObject({ m: 147 });
    expect(index.readings.Vayeira.s[CM]).toBe(147);
  });
  // (Binder 26 -> 53 of 53 since reference b211-10 captured B'ha'alotcha~6 itself in Binder, sung from Num 10:35 with its nun: the rule's
  // own case, now whole by its capture; Idelsohn and Weisberg keep the rule's 52 and 26)
  it("R-INVNUN-LEAD: Num 10:35 opens B'ha'alotcha~6 with its inverted nun sung, so the captures that sing it mid-call no longer stand for it there (Idelsohn 53 -> 52, Weisberg 27 -> 26; Binder 27 -> 26, whole since b211)", () => {
    expect(index.readings["B'ha'alotcha~6"].s).toMatchObject({ 'sephardic-moroccan-idelsohn': 52, 'ashkenazic-binder': 53, 'ashkenazic-weisberg': 26 });
  });
  // a floor, not an equality: main's index before b180 (after b178) had 1037 of 1037 offered (729 by capture), catalogue 762,
  // 10914 verses. Vayeitzei year 1 and Vayeira year 2 were already whole by capture in other melodies (b121-1 Kreinces;
  // b118-2 Rosowsky, b120-1 Binder Mod 2), so 3 captures add 1.
  it('the front page count: 1037 of 1037 offered, at least 730 by capture (catalogue 763), 10914 verses (after b180)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(730);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(763);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Common Melody coverage (verify plan phase 2): b180 adds 3 index entries whole in Common Melody (993 -> 996)
  it('at least 996 index entries are whole in Common Melody (993 before b180)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(996);
  });
});

// reference b181: verify plan phase 2, the two Diaspora weekday lines of Sh'mini Atzeret whole in Common Melody (speak-b181), both byte
// for byte: Sh'mini Atzeret 12-Oct-2028 "Weekday - Diaspora (RA opt 1)" and "Weekday - Diaspora - Most communities (RA opt 2)"
describe('the committed index on the b181 readings', () => {
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the two lines captured, by option index (pinned to their names and first ranges: a positive control on the referent)
  const CAPTURED = [["Sh'mini Atzeret", 0, 'Weekday - Diaspora - Most communities (RA opt 2)', 'DEU14:22-15:23'],
    ["Sh'mini Atzeret", 1, 'Weekday - Diaspora (RA opt 1)', 'DEU14:22-14:29']] as const;
  // the index entries b181 makes whole in Common Melody: the two lines captured
  const NEW = ["Sh'mini Atzeret", "Sh'mini Atzeret~1"];
  it('the two captures: each line whole in Common Melody, by capture', () => {
    for (const [row, i, name, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw], `${row}~${i}`).toEqual([name, first]);
      const b = badge(row, i);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
    // red: Spiro was not captured, so neither is whole in it
    for (const [row, i] of CAPTURED) expect(whole(badge(row, i, 'ashkenazic-spiro')), `${row}~${i}`).toBe(false);
  });
  it("in Common Melody on main's index before b181: both lines 52 of 54; now every verse", () => {
    for (const k of NEW) {
      expect(index.readings[k], k).toMatchObject({ m: 54 });
      expect(index.readings[k].s[CM], k).toBe(54);
    }
  });
  // R'eh's Annual line gained again at b182 (R'eh year 2 captured whole: 77 -> 116 of 126), so it is a floor here; b182 pins it exactly
  it("R'eh (Annual, over Deu 14:22-16:17 too) gains 2 verses: 75 -> 77 of 126 (116 after b182), and its ~0~m10 82 -> 84 of 133 (123 after b182), in Common Melody (still partial)", () => {
    for (const [k, m, cm] of [["R'eh", 126, 77], ["R'eh~0~m10", 133, 84]] as const) {
      expect(index.readings[k], k).toMatchObject({ m });
      expect(index.readings[k].s[CM], k).toBeGreaterThanOrEqual(cm);
    }
  });
  it("2 index entries whole in Common Melody that main's index had not", () => {
    for (const k of NEW) {
      const r = index.readings[k];
      expect(r, k).toBeDefined();
      expect(r.m > 0 && r.s[CM] === r.m, k).toBe(true);
    }
  });
  // a floor, not an equality: main's index before b181 (after b180) had 1037 of 1037 offered (730 by capture), catalogue 763,
  // 10914 verses. Both lines were already whole by capture in Idelsohn (b82-4 sings both), so the counts stay.
  it('the front page count: 1037 of 1037 offered, at least 730 by capture (catalogue 763), 10914 verses (after b181)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(730);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(763);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Common Melody coverage (verify plan phase 2): b181 adds 2 index entries whole in Common Melody (996 -> 998)
  it('at least 998 index entries are whole in Common Melody (996 before b181)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(998);
  });
});

// reference b182: verify plan phase 2, two readings whole in Common Melody (speak-b182), both byte for byte: R'eh 8-Aug-2026
// "Shabbat Triennial year 2" and Acharei+K'doshim 25-Apr-2026 "Shabbat"
describe('the committed index on the b182 readings', () => {
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the two lines captured, by option index (pinned to their names and first ranges: a positive control on the referent)
  const CAPTURED = [["R'eh", 4, 'Shabbat Triennial year 2', 'DEU12:29-13:1'], ["Acharei+K'doshim", 0, 'Shabbat', 'LEV16:1-16:24']] as const;
  // the index entries b182 makes whole in Common Melody: the two lines captured, R'eh year 2's date-specific Maftir row and
  // Acharei's Annual line (Lev 16:1-18:30, every verse inside the Acharei+K'doshim capture)
  const NEW = ['Acharei', "Acharei+K'doshim", "R'eh~4", "R'eh~4~m10"];
  it('the two captures: each line whole in Common Melody, by capture', () => {
    for (const [row, i, name, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw], `${row}~${i}`).toEqual([name, first]);
      const b = badge(row, i);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
    // red: Spiro was not captured, so none is whole in it
    for (const [row, i] of CAPTURED) expect(whole(badge(row, i, 'ashkenazic-spiro')), `${row}~${i}`).toBe(false);
  });
  it("in Common Melody on main's index before b182: R'eh~4 8 of 51, R'eh~4~m10 15 of 58, Acharei+K'doshim 134 of 144, Acharei 76 of 80; now every verse", () => {
    for (const [k, m] of [["R'eh~4", 51], ["R'eh~4~m10", 58], ["Acharei+K'doshim", 144], ['Acharei', 80]] as const) {
      expect(index.readings[k], k).toMatchObject({ m });
      expect(index.readings[k].s[CM], k).toBe(m);
    }
  });
  // R'eh "Shabbat" (116 of 126) and its ~0~m10 (123 of 133) became whole in Common Melody by reference b194's own capture (speak-b194 1)
  it("the Annual R'eh line gains the verses it shares: 77 -> 116 of 126 (its ~0~m10 84 -> 123 of 133; 126 and 133 since b194) in Common Melody (still partial)", () => {
    for (const [k, m, cm] of [["R'eh", 126, 126], ["R'eh~0~m10", 133, 133]] as const) {
      expect(index.readings[k], k).toMatchObject({ m });
      expect(index.readings[k].s[CM], k).toBe(cm);
    }
  });
  it("4 index entries whole in Common Melody that main's index had not", () => {
    for (const k of NEW) {
      const r = index.readings[k];
      expect(r, k).toBeDefined();
      expect(r.m > 0 && r.s[CM] === r.m, k).toBe(true);
    }
  });
  // a floor, not an equality: main's index before b182 (after b181) had 1037 of 1037 offered (730 by capture), catalogue 763,
  // 10914 verses. R'eh year 2 was already whole by capture in Halab (b118-1), so 2 captures add 1.
  it('the front page count: 1037 of 1037 offered, at least 731 by capture (catalogue 764), 10914 verses (after b182)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(731);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(764);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Common Melody coverage (verify plan phase 2): b182 adds 4 index entries whole in Common Melody (998 -> 1002)
  it('at least 1002 index entries are whole in Common Melody (998 before b182)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(1002);
  });
});

// references b183 and b184: verify plan phase 2, four readings whole in Common Melody (speak-b183-184), all byte for byte: Simchat Torah
// 4-Oct-2026 "Some Sephardim", Nasso 30-May-2026 "Shabbat Triennial year 3", Vaychi 3-Jan-2026 "Shabbat", B'shalach 31-Jan-2026
// "Shabbat Triennial year 3"
describe('the committed index on the b183 and b184 readings', () => {
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the four lines captured, by option index (pinned to their names and first ranges: a positive control on the referent)
  const CAPTURED = [['Simchat Torah', 1, 'Some Sephardim', 'DEU33:1-33:7'], ['Nasso', 6, 'Shabbat Triennial year 3', 'NUM7:1-7:11'],
    ['Vaychi', 0, 'Shabbat', 'GEN47:28-48:9'], ["B'shalach", 6, 'Shabbat Triennial year 3', 'EXO14:26-15:21']] as const;
  it('the four captures: each line whole in Common Melody, by capture', () => {
    for (const [row, i, name, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw], `${row}~${i}`).toEqual([name, first]);
      const b = badge(row, i);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
    // red: Spiro was not captured, so none is whole in it
    for (const [row, i] of CAPTURED) expect(whole(badge(row, i, 'ashkenazic-spiro')), `${row}~${i}`).toBe(false);
  });
  it("in Common Melody on main's index before b183-184: Simchat Torah~1 79 of 81, Nasso~6 83 of 89, Vaychi 72 of 85, B'shalach~6 38 of 85; now every verse", () => {
    for (const [k, m] of [['Simchat Torah~1', 81], ['Nasso~6', 89], ['Vaychi', 85], ["B'shalach~6", 85]] as const) {
      expect(index.readings[k], k).toMatchObject({ m });
      expect(index.readings[k].s[CM], k).toBe(m);
    }
  });
  // B'shalach~4 (year 2) was 42 -> 52 of 54 here; b179 captured that line whole (54 of 54, pinned in the b179 block below).
  // B'shalach "Shabbat" (113 of 116 after b183-184) became whole in Common Melody by reference b190's own capture (speak-b190 3): 116 of 116
  // Nasso "Shabbat" (164 of 176) became whole in Common Melody by reference b195's own capture (speak-b195 2): 176 of 176
  it("the lines that share verses gain them (still partial): Nasso 159 -> 164 of 176 (176 since b195), B'shalach 69 -> 113 of 116 (116 since b190) in Common Melody", () => {
    for (const [k, m, cm] of [['Nasso', 176, 176]] as const) {
      expect(index.readings[k], k).toMatchObject({ m });
      expect(index.readings[k].s[CM], k).toBe(cm);
    }
    expect(index.readings["B'shalach"]).toMatchObject({ m: 116 });
    expect(index.readings["B'shalach"].s[CM]).toBe(116);
  });
  // a floor, not an equality: main's index before b183-184 (after b182) had 1037 of 1037 offered (731 by capture), catalogue 764,
  // 10914 verses. Simchat Torah "Some Sephardim" and Vaychi "Shabbat" were already whole by capture in other melodies (b117-1
  // N.Schwartz; b90-1 Idelsohn), so 4 captures add 2.
  it('the front page count: 1037 of 1037 offered, at least 733 by capture (catalogue 766), 10914 verses (after b183-184)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(733);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(766);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Common Melody coverage (verify plan phase 2): b183-184 add 4 index entries whole in Common Melody (1002 -> 1006, on main after b182)
  it('at least 1006 index entries are whole in Common Melody (1002 before b183-184)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(1006);
  });
});

// reference b185: verify plan phase 2, two readings whole in Common Melody (speak-b185), both byte for byte: Va'etchanan 25-Jul-2026
// "Shabbat Triennial year 1" (Deu 3:23-5:18) and Sh'mini 11-Apr-2026 "Shabbat" (Annual, Lev 9:1-11:47)
describe('the committed index on the b185 readings', () => {
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the two lines captured, by option index (pinned to their names and first ranges: a positive control on the referent)
  const CAPTURED = [["Va'etchanan", 2, 'Shabbat Triennial year 1', 'DEU3:23-3:25'], ["Sh'mini", 0, 'Shabbat', 'LEV9:1-9:16']] as const;
  // the index entries b185 makes whole in Common Melody: the two lines captured and Sh'mini's date-specific Maftir row ~0~m12
  const NEW = ["Va'etchanan~2", "Sh'mini", "Sh'mini~0~m12"];
  it('the two captures: each line whole in Common Melody, by capture', () => {
    for (const [row, i, name, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw], `${row}~${i}`).toEqual([name, first]);
      const b = badge(row, i);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
    // red: Spiro was not captured, so neither is whole in it
    for (const [row, i] of CAPTURED) expect(whole(badge(row, i, 'ashkenazic-spiro')), `${row}~${i}`).toBe(false);
  });
  it("in Common Melody on main's index before b185: Va'etchanan~2 46 of 74, Sh'mini 82 of 91, Sh'mini~0~m12 104 of 113; now every verse", () => {
    for (const [k, m] of [["Va'etchanan~2", 74], ["Sh'mini", 91], ["Sh'mini~0~m12", 113]] as const) {
      expect(index.readings[k], k).toMatchObject({ m });
      expect(index.readings[k].s[CM], k).toBe(m);
    }
  });
  // Sh'mini~0~m16 (108 of 111 after b185) became whole in Common Melody with references b189-190 (the three verses it lacked are among those
  // the b189 and b190 captures sing): 111 of 111
  // Va'etchanan "Shabbat" (119 of 122) became whole in Common Melody by reference b193's own capture (speak-b193 3): 122 of 122
  it("Va'etchanan \"Shabbat\" (Annual) 93 -> 119 of 122 (122 since b193) and Sh'mini~0~m16 99 -> 108 of 111 (111 since b189) in Common Melody (still partial)", () => {
    for (const [k, m, cm] of [["Va'etchanan", 122, 122]] as const) {
      expect(index.readings[k], k).toMatchObject({ m });
      expect(index.readings[k].s[CM], k).toBe(cm);
    }
    expect(index.readings["Sh'mini~0~m16"]).toMatchObject({ m: 111 });
    expect(index.readings["Sh'mini~0~m16"].s[CM]).toBe(111);
  });
  it("3 index entries whole in Common Melody that main's index had not", () => {
    for (const k of NEW) {
      const r = index.readings[k];
      expect(r, k).toBeDefined();
      expect(r.m > 0 && r.s[CM] === r.m, k).toBe(true);
    }
  });
  // a floor, not an equality: main's index before b185 (after b183-184) had 1037 of 1037 offered (733 by capture), catalogue 766,
  // 10914 verses. Both lines were already whole by capture in Idelsohn (b121-3 covers Va'etchanan year 1; b93-1 is Sh'mini
  // "Shabbat"), so the counts stay.
  it('the front page count: 1037 of 1037 offered, at least 733 by capture (catalogue 766), 10914 verses (after b185)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(733);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(766);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Common Melody coverage (verify plan phase 2): b185 adds 3 index entries whole in Common Melody (1006 -> 1009, on main after b183-184)
  it('at least 1009 index entries are whole in Common Melody (1006 before b185)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(1009);
  });
});

// reference b179: verify plan phase 2, three Triennial readings whole in Common Melody (speak-b179), all byte for byte: B'midbar
// 16-May-2026 "Shabbat Triennial year 3", Ki Tissa 27-Feb-2027 "Shabbat Triennial year 2", B'shalach 31-Jan-2026 "Shabbat
// Triennial year 2"
describe('the committed index on the b179 readings', () => {
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the three lines captured, by option index (pinned to their names and first ranges: a positive control on the referent)
  const CAPTURED = [["B'midbar", 6, 'Shabbat Triennial year 3', 'NUM3:14-3:20'], ['Ki Tissa', 4, 'Shabbat Triennial year 2', 'EXO31:18-32:6'],
    ["B'shalach", 4, 'Shabbat Triennial year 2', 'EXO14:15-14:20']] as const;
  // the index entries b179 makes whole in Common Melody: the three lines captured and Ki Tissa year 2's date-specific Maftir row (~m12)
  const NEW = ["B'midbar~6", "B'shalach~4", 'Ki Tissa~4', 'Ki Tissa~4~m12'];
  it('the three captures: each line whole in Common Melody, by capture', () => {
    for (const [row, i, name, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw], `${row}~${i}`).toEqual([name, first]);
      const b = badge(row, i);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
    // red: Spiro was not captured, so none is whole in it
    for (const [row, i] of CAPTURED) expect(whole(badge(row, i, 'ashkenazic-spiro')), `${row}~${i}`).toBe(false);
  });
  it("in Common Melody on main's index before b179: B'midbar~6 none of 58, B'shalach~4 52 of 54, Ki Tissa~4 42 of 47, Ki Tissa~4~m12 64 of 69; now every verse", () => {
    for (const [k, m] of [["B'midbar~6", 58], ["B'shalach~4", 54], ['Ki Tissa~4', 47], ['Ki Tissa~4~m12', 69]] as const) {
      expect(index.readings[k], k).toMatchObject({ m });
      expect(index.readings[k].s[CM], k).toBe(m);
    }
  });
  it("4 index entries whole in Common Melody that main's index had not", () => {
    for (const k of NEW) {
      const r = index.readings[k];
      expect(r, k).toBeDefined();
      expect(r.m > 0 && r.s[CM] === r.m, k).toBe(true);
    }
  });
  // (B'shalach "Shabbat" gains nothing from b179: b183-184 had already brought it to 113 of 116 in Common Melody)
  // B'midbar "Shabbat" (145 of 159 after b179) became whole in Common Melody by reference b193's own capture (speak-b193 1): 159 of 159
  it("neighbours not captured gain the verses they share but stay partial in Common Melody: B'midbar 91 -> 145 of 159 (159 since b193)", () => {
    expect(index.readings["B'midbar"]).toMatchObject({ m: 159 });
    expect(index.readings["B'midbar"].s[CM]).toBe(159);
  });
  // a floor, not an equality: main's index before b179 (after b185) had 1037 of 1037 offered (733 by capture), catalogue 766,
  // 10914 verses. Ki Tissa year 2 was already whole by capture in Hungarian (b114-2), so 3 catalogue captures add 2.
  it('the front page count: 1037 of 1037 offered, at least 735 by capture (catalogue 768), 10914 verses (after b179)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(735);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(768);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Common Melody coverage (verify plan phase 2): b179 adds 4 index entries whole in Common Melody (1009 -> 1013)
  it('at least 1013 index entries are whole in Common Melody (1009 before b179)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(1013);
  });
});

// reference b186: verify plan phase 2, six readings whole in Common Melody (speak-b186), all byte for byte: T'rumah 21-Feb-2026 "Shabbat:
// Shlishi at Exodus 25:31", custom EXO25:30-25:31 and EXO27:8-27:9 (pinned with the other custom ranges above), Nitzavim+Vayeilech
// 5-Sep-2026 "Shabbat", Ki Tavo 29-Aug-2026 "Shabbat Triennial year 3", Tzav 28-Mar-2026 "Shabbat"
describe('the committed index on the b186 readings', () => {
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the four catalogue lines captured, by option index (pinned to their names and first ranges: a positive control on the referent)
  const CAPTURED = [["T'rumah", 0, 'Shabbat: Shlishi at Exodus 25:31', 'EXO25:1-25:16'], ['Nitzavim+Vayeilech', 0, 'Shabbat', 'DEU29:9-29:28'],
    ['Ki Tavo', 6, 'Shabbat Triennial year 3', 'DEU27:11-28:3'], ['Tzav', 0, 'Shabbat', 'LEV6:1-6:11']] as const;
  // the lines the two custom ranges complete (with b186 1): same names as T'rumah~0, other tab ends (see the custom-range pins above)
  const BY_CUSTOM = [["T'rumah", 1, 'Shabbat: Shlishi at Exodus 26:1', 'EXO25:17-25:40'], ["T'rumah", 2, 'Shabbat: Shlishi at Exodus 25:31', 'EXO27:1-27:19'],
    ["T'rumah", 3, 'Shabbat: Shlishi at Exodus 26:1', 'EXO27:1-27:19']] as const;
  it('the four catalogue captures: each line whole in Common Melody, by capture', () => {
    for (const [row, i, name, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw], `${row}~${i}`).toEqual([name, first]);
      const b = badge(row, i);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
    // red: Spiro was not captured, so none is whole in it
    for (const [row, i] of CAPTURED) expect(whole(badge(row, i, 'ashkenazic-spiro')), `${row}~${i}`).toBe(false);
  });
  it("the custom ranges complete T'rumah's other Shabbat lines: ~1 (Shlishi at 26:1), and ~2, ~3 (on Shabbat Rosh Chodesh, Shishi 27:1-19)", () => {
    for (const [row, i, name, tab] of BY_CUSTOM) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect(o.name, `${row}~${i}`).toBe(name);
      expect(o.parts.map((p) => p.raw), `${row}~${i}`).toContain(tab);
      expect(whole(badge(row, i)), `${row}~${i}`).toBe(true);
    }
  });
  it("in Common Melody on main's index before b186: T'rumah 85 of 96, T'rumah~1 85 of 96, T'rumah~2 91 of 103, T'rumah~3 91 of 103, Nitzavim+Vayeilech 65 of 70, Ki Tavo~6 22 of 93, Tzav 83 of 97; now every verse", () => {
    for (const [k, m] of [["T'rumah", 96], ["T'rumah~1", 96], ["T'rumah~2", 103], ["T'rumah~3", 103], ['Nitzavim+Vayeilech', 70], ['Ki Tavo~6', 93], ['Tzav', 97]] as const) {
      expect(index.readings[k], k).toMatchObject({ m });
      expect(index.readings[k].s[CM], k).toBe(m);
    }
  });
  // Ki Tavo "Shabbat" (117 of 122 after b186) became whole in Common Melody by reference b191's own capture (speak-b191 3): 122 of 122
  it('the lines that share verses gain them (still partial): Ki Tavo "Shabbat" 49 -> 117 of 122 (122 since b191) in Common Melody', () => {
    expect(index.readings['Ki Tavo']).toMatchObject({ m: 122 });
    expect(index.readings['Ki Tavo'].s[CM]).toBe(122);
  });
  // 21 index entries newly whole in Common Melody: the seven lines above, T'rumah~0..~3's twelve date-specific Maftir rows (~m17, ~m21,
  // ~m24) and Tzav's two (~0~m12, ~0~m15)
  const NEW = ["T'rumah", "T'rumah~0~m17", "T'rumah~0~m21", "T'rumah~0~m24", "T'rumah~1", "T'rumah~1~m17", "T'rumah~1~m21", "T'rumah~1~m24",
    "T'rumah~2", "T'rumah~2~m17", "T'rumah~2~m21", "T'rumah~2~m24", "T'rumah~3", "T'rumah~3~m17", "T'rumah~3~m21", "T'rumah~3~m24",
    'Nitzavim+Vayeilech', 'Ki Tavo~6', 'Tzav', 'Tzav~0~m12', 'Tzav~0~m15'];
  it("21 index entries whole in Common Melody that main's index had not", () => {
    expect(NEW.length).toBe(21);
    for (const k of NEW) {
      const r = index.readings[k];
      expect(r, k).toBeDefined();
      expect(r.m > 0 && r.s[CM] === r.m, k).toBe(true);
    }
  });
  // a floor, not an equality: main's index before b186 (after b183-184 and b185) had 1037 of 1037 offered (733 by capture), catalogue 766
  // (735 and 768 after b179, so 736 and 769 with b186 on that main),
  // 10914 verses. T'rumah~0, Nitzavim+Vayeilech and Tzav "Shabbat" were already whole by capture in Idelsohn (b77-1, b71-3, b95-3),
  // and the custom ranges are not catalogue readings, so the 6 captures add 1 (Ki Tavo year 3).
  it('the front page count: 1037 of 1037 offered, at least 736 by capture (catalogue 769), 10914 verses (after b186, on main after b179)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(736);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(769);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Common Melody coverage (verify plan phase 2): b186 adds 21 index entries whole in Common Melody (1013 -> 1034, on main after b179;
  // 1006 -> 1027 on b183-184's main, before b185 and b179 landed)
  it('at least 1034 index entries are whole in Common Melody (1013 before b186)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(1034);
  });
});

// references b187 and b188: verify plan phase 2, seven Annual "Shabbat" readings whole in Common Melody (speak-b187, speak-b188), all
// byte for byte: Chayei Sarah 7-Nov-2026, Mattot+Masei 11-Jul-2026, T'tzaveh 20-Feb-2027, Tol'dot 14-Nov-2026, Vayigash 27-Dec-2025,
// Shoftim 15-Aug-2026, Ki Teitzei 22-Aug-2026
describe('the committed index on the b187 and b188 readings', () => {
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the seven catalogue lines captured, by option index (pinned to their names and first ranges: a positive control on the referent),
  // with their verse counts and Common Melody verses on main's index before b187-188
  const CAPTURED = [['Chayei Sarah', 0, 'GEN23:1-23:16', 105, 94], ['Mattot+Masei', 6, 'NUM30:2-31:12', 244, 236], ["T'tzaveh", 0, 'EXO27:20-28:12', 101, 87],
    ["Tol'dot", 0, 'GEN25:19-26:5', 106, 93], ['Vayigash', 0, 'GEN44:18-44:30', 106, 92], ['Shoftim', 0, 'DEU16:18-17:13', 97, 84],
    ['Ki Teitzei', 0, 'DEU21:10-21:21', 110, 96]] as const;
  it('the seven catalogue captures: each line "Shabbat" whole in Common Melody, by capture', () => {
    for (const [row, i, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw], `${row}~${i}`).toEqual(['Shabbat', first]);
      const b = badge(row, i);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
    // red: Spiro was not captured, so none is whole in it
    for (const [row, i] of CAPTURED) expect(whole(badge(row, i, 'ashkenazic-spiro')), `${row}~${i}`).toBe(false);
  });
  it("in Common Melody on main's index before b187-188: Chayei Sarah 94 of 105, Mattot+Masei~6 236 of 244, T'tzaveh 87 of 101, Tol'dot 93 of 106, Vayigash 92 of 106, Shoftim 84 of 97, Ki Teitzei 96 of 110; now every verse", () => {
    for (const [row, i, , m] of CAPTURED) {
      const k = i ? `${row}~${i}` : row;
      expect(index.readings[k], k).toMatchObject({ m });
      expect(index.readings[k].s[CM], k).toBe(m);
    }
  });
  // 11 index entries newly whole in Common Melody: the seven lines, Masei "Shabbat" (Num 33:1-36:13, read apart; 130 -> 132 of 132),
  // and the date-specific Maftir rows of Masei (~0~m13), Mattot+Masei (~6~m16) and T'tzaveh (~0~m11)
  const NEW = ['Chayei Sarah', 'Mattot+Masei~6', "T'tzaveh", "Tol'dot", 'Vayigash', 'Shoftim', 'Ki Teitzei', 'Masei', 'Masei~0~m13',
    'Mattot+Masei~6~m16', "T'tzaveh~0~m11"];
  it("11 index entries whole in Common Melody that main's index had not", () => {
    expect(NEW.length).toBe(11);
    for (const k of NEW) {
      const r = index.readings[k];
      expect(r, k).toBeDefined();
      expect(r.m > 0 && r.s[CM] === r.m, k).toBe(true);
    }
  });
  // a floor, not an equality: main's index before b187-188 (after b186) had 1037 of 1037 offered (736 by capture), catalogue 769,
  // 10914 verses. All seven lines were already whole by capture in another melody (Idelsohn: b94-4, b87-1, b97-2, b97-1, b98-1, b99-2;
  // Kreinces: b122-3), so the front page does not move.
  it('the front page count: 1037 of 1037 offered, at least 736 by capture (catalogue 769), 10914 verses (after b187-188)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(736);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(769);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Common Melody coverage (verify plan phase 2): b187-188 add 11 index entries whole in Common Melody (1034 -> 1045, on main after b186)
  it('at least 1045 index entries are whole in Common Melody (1034 before b187-188)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(1045);
  });
});

// references b189 and b190: verify plan phase 2, six Annual "Shabbat" readings and one custom range whole in Common Melody (speak-b189,
// speak-b190), all byte for byte: Sh'lach 13-Jun-2026, Emor 2-May-2026, Vayikra 21-Mar-2026, custom LEV5:10-5:11, Bo 24-Jan-2026,
// Lech L'cha 24-Oct-2026, B'shalach 31-Jan-2026
describe('the committed index on the b189 and b190 readings', () => {
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the six catalogue lines captured, by option index (pinned to their names and first ranges: a positive control on the referent),
  // with their verse counts and Common Melody verses on main's index before b189-190
  const CAPTURED = [["Sh'lach", 0, 'NUM13:1-13:20', 119, 105], ['Emor', 0, 'LEV21:1-21:15', 124, 122], ['Vayikra', 0, 'LEV1:1-1:13', 111, 100],
    ['Bo', 0, 'EXO10:1-10:11', 106, 93], ["Lech L'cha", 0, 'GEN12:1-12:13', 126, 112], ["B'shalach", 0, 'EXO13:17-14:8', 116, 113]] as const;
  it('the six catalogue captures: each line "Shabbat" whole in Common Melody, by capture', () => {
    for (const [row, i, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw], `${row}~${i}`).toEqual(['Shabbat', first]);
      const b = badge(row, i);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
    // red: Spiro was not captured, so none is whole in it
    for (const [row, i] of CAPTURED) expect(whole(badge(row, i, 'ashkenazic-spiro')), `${row}~${i}`).toBe(false);
  });
  it("in Common Melody on main's index before b189-190: Sh'lach 105 of 119, Emor 122 of 124, Vayikra 100 of 111, Bo 93 of 106, Lech L'cha 112 of 126, B'shalach 113 of 116; now every verse", () => {
    for (const [row, i, , m] of CAPTURED) {
      const k = i ? `${row}~${i}` : row;
      expect(index.readings[k], k).toMatchObject({ m });
      expect(index.readings[k].s[CM], k).toBe(m);
    }
  });
  // Pesach Day 7 (Diaspora ~11, Israel ~26: Exo 13:17-15:26) was whole in Common Melody but one verse only by a rule; B'shalach's
  // capture (b190 3) sings it, so both lines are now Verified by capture in Common Melody (the front page's by-capture count +2)
  it('Pesach Day 7 (Diaspora and Israel): whole in Common Melody, now by capture', () => {
    for (const i of [11, 26]) {
      expect(sedrot.find((x) => x.name === 'Pesach')!.options[i].name, `Pesach~${i}`).toMatch(/Day 7/);
      expect(badge('Pesach', i), `Pesach~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
      expect(index.readings[`Pesach~${i}`].v?.[CM], `Pesach~${i}`).toBeUndefined();
    }
  });
  // 55 index entries newly whole in Common Melody: the six lines; Vayikra~1 ("Shabbat" with the Rosh Chodesh maftir, Lev 1:1-5:26 and
  // Num 28:9-15, whose Shishi LEV4:27-5:26 reads Lev 5:10-11 in one tab: the custom range); and the date-specific Maftir rows of
  // Vayikra, Sh'mini, Tazria, Vayakhel, P'kudei and Vayakhel+P'kudei
  const NEW = ["B'shalach", 'Bo', 'Emor', "Lech L'cha", "Sh'lach", 'Vayikra', 'Vayikra~1',
    "P'kudei~0~m32", "P'kudei~2~m32", "P'kudei~4~m32", "P'kudei~6~m32", "P'kudei~8~m32", "P'kudei~10~m32", "P'kudei~12~m32", "P'kudei~14~m32",
    "P'kudei~16~m32", "P'kudei~18~m32", "Sh'mini~0~m16", "Sh'mini~2~m16", "Sh'mini~4~m16", "Sh'mini~6~m16",
    'Tazria~0~m23', 'Tazria~1~m23', 'Tazria~3~m23', 'Tazria~4~m23', 'Tazria~6~m23', 'Tazria~7~m23', 'Tazria~9~m23', 'Tazria~10~m23',
    'Tazria~12~m23', 'Tazria~13~m23', 'Tazria~15~m23', 'Tazria~16~m23', "Vayakhel+P'kudei~2~m17", "Vayakhel+P'kudei~4~m17",
    'Vayakhel~0~m31', 'Vayakhel~2~m31', 'Vayakhel~4~m31', 'Vayakhel~6~m31', 'Vayakhel~8~m31', 'Vayakhel~10~m31', 'Vayakhel~12~m31',
    'Vayakhel~14~m31', 'Vayakhel~16~m31', 'Vayakhel~18~m31', 'Vayikra~0~m15', 'Vayikra~1~m15', 'Vayikra~0~m18', 'Vayikra~1~m18',
    'Vayikra~3~m18', 'Vayikra~4~m18', 'Vayikra~6~m18', 'Vayikra~7~m18', 'Vayikra~9~m18', 'Vayikra~10~m18'];
  it("55 index entries whole in Common Melody that main's index had not", () => {
    expect(new Set(NEW).size).toBe(55);
    for (const k of NEW) {
      const r = index.readings[k];
      expect(r, k).toBeDefined();
      expect(r.m > 0 && r.s[CM] === r.m, k).toBe(true);
    }
  });
  // a floor, not an equality: main's index before b189-190 (after b187-188) had 1037 of 1037 offered (736 by capture), catalogue 769,
  // 10914 verses. The six lines were already whole by capture in Idelsohn (b100-1, b100-2, b86-5, b102-1, b103-1, b85-3); Pesach Day 7
  // (Diaspora, Israel) becomes Verified by capture: by capture 736 -> 738, catalogue 769 -> 771
  it('the front page count: 1037 of 1037 offered, at least 738 by capture (catalogue 771), 10914 verses (after b189-190)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(738);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(771);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Common Melody coverage (verify plan phase 2): b189-190 add 55 index entries whole in Common Melody (1045 -> 1100, on main after b187-188)
  it('at least 1100 index entries are whole in Common Melody (1045 before b189-190)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(1100);
  });
});

// references b191 and b192: verify plan phase 2, six Annual "Shabbat" readings whole in Common Melody (speak-b191, speak-b192), all byte for
// byte: Va'eira 17-Jan-2026, Sh'mot 10-Jan-2026, Ki Tavo 29-Aug-2026, Noach 17-Oct-2026, Eikev 1-Aug-2026, B'ha'alotcha 6-Jun-2026
describe('the committed index on the b191 and b192 readings', () => {
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the six catalogue lines captured, by option index (pinned to their names and first ranges: a positive control on the referent),
  // with their verse counts and Common Melody verses on main's index before b191-192
  const CAPTURED = [["Va'eira", 0, 'EXO6:2-6:13', 121, 105], ["Sh'mot", 0, 'EXO1:1-1:17', 124, 110], ['Ki Tavo', 0, 'DEU26:1-26:11', 122, 117],
    ['Noach', 0, 'GEN6:9-6:22', 153, 139], ['Eikev', 0, 'DEU7:12-8:10', 111, 99], ["B'ha'alotcha", 0, 'NUM8:1-8:14', 136, 127]] as const;
  it('the six catalogue captures: each line "Shabbat" whole in Common Melody, by capture', () => {
    for (const [row, i, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw], `${row}~${i}`).toEqual(['Shabbat', first]);
      const b = badge(row, i);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
    // red: Spiro was not captured, so none is whole in it
    for (const [row, i] of CAPTURED) expect(whole(badge(row, i, 'ashkenazic-spiro')), `${row}~${i}`).toBe(false);
  });
  it("in Common Melody on main's index before b191-192: Va'eira 105 of 121, Sh'mot 110 of 124, Ki Tavo 117 of 122, Noach 139 of 153, Eikev 99 of 111, B'ha'alotcha 127 of 136; now every verse", () => {
    for (const [row, i, , m] of CAPTURED) {
      const k = i ? `${row}~${i}` : row;
      expect(index.readings[k], k).toMatchObject({ m });
      expect(index.readings[k].s[CM], k).toBe(m);
    }
  });
  // 8 index entries newly whole in Common Melody: the six lines and two date-specific Maftir rows, Va'eira~0~m12 (112 -> 128 of 128)
  // and Noach~0~m13 (146 -> 160 of 160)
  const NEW = ["B'ha'alotcha", 'Eikev', 'Ki Tavo', 'Noach', 'Noach~0~m13', "Sh'mot", "Va'eira", "Va'eira~0~m12"];
  it("8 index entries whole in Common Melody that main's index had not", () => {
    expect(new Set(NEW).size).toBe(8);
    for (const k of NEW) {
      const r = index.readings[k];
      expect(r, k).toBeDefined();
      expect(r.m > 0 && r.s[CM] === r.m, k).toBe(true);
    }
    expect(index.readings["Va'eira~0~m12"]).toMatchObject({ m: 128 });
    expect(index.readings['Noach~0~m13']).toMatchObject({ m: 160 });
  });
  // a floor, not an equality: main's index before b191-192 (after b189-190) had 1037 of 1037 offered (738 by capture), catalogue 771,
  // 10914 verses. The six lines were already whole by capture in another melody (Idelsohn b105-3, b106-4, b107-3, b109-2, b109-1;
  // Ki Tavo in Yerushalmi), so the front page's counts are unchanged
  it('the front page count: 1037 of 1037 offered, at least 738 by capture (catalogue 771), 10914 verses (after b191-192)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(738);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(771);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Common Melody coverage (verify plan phase 2): b191-192 add 8 index entries whole in Common Melody (1100 -> 1108, on main after b189-190)
  it('at least 1108 index entries are whole in Common Melody (1100 before b191-192)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(1108);
  });
});

// references b193 and b194: verify plan phase 2, six Annual "Shabbat" readings whole in Common Melody (speak-b193, speak-b194), all byte for
// byte: B'midbar 16-May-2026, Vayishlach 6-Dec-2025, Va'etchanan 25-Jul-2026, R'eh 8-Aug-2026, Vayeira 31-Oct-2026, Pinchas 4-Jul-2026
describe('the committed index on the b193 and b194 readings', () => {
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the six catalogue lines captured, by option index (pinned to their names and first ranges: a positive control on the referent),
  // with their verse counts and Common Melody verses on main's index before b193-194
  const CAPTURED = [["B'midbar", 0, 'NUM1:1-1:19', 159, 145], ['Vayishlach', 0, 'GEN32:4-32:13', 153, 150], ["Va'etchanan", 0, 'DEU3:23-4:4', 122, 119],
    ["R'eh", 0, 'DEU11:26-12:10', 126, 116], ['Vayeira', 0, 'GEN18:1-18:14', 147, 135], ['Pinchas', 0, 'NUM25:10-26:4', 168, 156]] as const;
  it('the six catalogue captures: each line "Shabbat" whole in Common Melody, by capture', () => {
    for (const [row, i, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw], `${row}~${i}`).toEqual(['Shabbat', first]);
      const b = badge(row, i);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
    // red: Spiro was not captured, so none is whole in it
    for (const [row, i] of CAPTURED) expect(whole(badge(row, i, 'ashkenazic-spiro')), `${row}~${i}`).toBe(false);
  });
  it("in Common Melody on main's index before b193-194: B'midbar 145 of 159, Vayishlach 150 of 153, Va'etchanan 119 of 122, R'eh 116 of 126, Vayeira 135 of 147, Pinchas 156 of 168; now every verse", () => {
    for (const [row, i, , m] of CAPTURED) {
      const k = i ? `${row}~${i}` : row;
      expect(index.readings[k], k).toMatchObject({ m });
      expect(index.readings[k].s[CM], k).toBe(m);
    }
  });
  // 7 index entries newly whole in Common Melody: the six lines and one date-specific Maftir row, R'eh~0~m10 (123 -> 133 of 133)
  const NEW = ["B'midbar", 'Pinchas', "R'eh", "R'eh~0~m10", "Va'etchanan", 'Vayeira', 'Vayishlach'];
  it("7 index entries whole in Common Melody that main's index had not", () => {
    expect(new Set(NEW).size).toBe(7);
    for (const k of NEW) {
      const r = index.readings[k];
      expect(r, k).toBeDefined();
      expect(r.m > 0 && r.s[CM] === r.m, k).toBe(true);
    }
    expect(index.readings["R'eh~0~m10"]).toMatchObject({ m: 133 });
  });
  // a floor, not an equality: main's index before b193-194 (after b191-192) had 1037 of 1037 offered (738 by capture), catalogue 771,
  // 10914 verses. The six lines were already whole by capture in another melody (Idelsohn b108-3, b110-2, b121-3, b116-1; Rosowsky
  // b125-4; Kreinces b124-1), so the front page's counts are unchanged
  it('the front page count: 1037 of 1037 offered, at least 738 by capture (catalogue 771), 10914 verses (after b193-194)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(738);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(771);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Common Melody coverage (verify plan phase 2): b193-194 add 7 index entries whole in Common Melody (1108 -> 1115, on main after b191-192)
  it('at least 1115 index entries are whole in Common Melody (1108 before b193-194)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(1115);
  });
});

// reference b195: verify plan phase 2 (its last Common Melody batch), three Annual "Shabbat" readings whole in Common Melody (speak-b195),
// all byte for byte: Tazria+M'tzora 29-Apr-2028, Nasso 30-May-2026, Chukkat+Balak 27-Jun-2026
describe('the committed index on the b195 readings', () => {
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style = CM) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the three catalogue lines captured, by option index (pinned to their names and first ranges: a positive control on the referent),
  // with their verse counts and Common Melody verses on main's index before b195
  const CAPTURED = [["Tazria+M'tzora", 0, 'LEV12:1-13:23', 157, 151], ['Nasso', 0, 'NUM4:21-4:37', 176, 164],
    ['Chukkat+Balak', 0, 'NUM19:1-20:6', 191, 186]] as const;
  it('the three catalogue captures: each line "Shabbat" whole in Common Melody, by capture', () => {
    for (const [row, i, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw], `${row}~${i}`).toEqual(['Shabbat', first]);
      const b = badge(row, i);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
    // red: Spiro was not captured, so none is whole in it
    for (const [row, i] of CAPTURED) expect(whole(badge(row, i, 'ashkenazic-spiro')), `${row}~${i}`).toBe(false);
  });
  it("in Common Melody on main's index before b195: Tazria+M'tzora 151 of 157, Nasso 164 of 176, Chukkat+Balak 186 of 191; now every verse", () => {
    for (const [row, i, , m, before] of CAPTURED) {
      const k = i ? `${row}~${i}` : row;
      expect(index.readings[k], k).toMatchObject({ m });
      expect(index.readings[k].s[CM], k).toBe(m);
      expect(index.readings[k].s[CM], k).toBeGreaterThan(before);
    }
  });
  // 4 index entries newly whole in Common Melody: the three lines and one date-specific Maftir row, Tazria+M'tzora~0~m13 (158 -> 164 of 164)
  const NEW = ['Chukkat+Balak', 'Nasso', "Tazria+M'tzora", "Tazria+M'tzora~0~m13"];
  it("4 index entries whole in Common Melody that main's index had not", () => {
    expect(new Set(NEW).size).toBe(4);
    for (const k of NEW) {
      const r = index.readings[k];
      expect(r, k).toBeDefined();
      expect(r.m > 0 && r.s[CM] === r.m, k).toBe(true);
    }
    expect(index.readings["Tazria+M'tzora~0~m13"]).toMatchObject({ m: 164 });
  });
  // a floor, not an equality: main's index before b195 (after b193-194) had 1037 of 1037 offered (738 by capture), catalogue 771,
  // 10914 verses. Nasso and Chukkat+Balak "Shabbat" were already whole by capture in Idelsohn (b112-1, b72-2); Tazria+M'tzora
  // "Shabbat" was already verified, from captures of other readings, but by no capture of the line itself: by capture +1
  it('the front page count: 1037 of 1037 offered, at least 739 by capture (catalogue 772), 10914 verses (after b195)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(739);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(772);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Common Melody coverage (verify plan phase 2): b195 adds 4 index entries whole in Common Melody (1115 -> 1119, on main after b193-194)
  it('at least 1119 index entries are whole in Common Melody (1115 before b195)', () => {
    const cm = Object.values(index.readings).filter((r) => r.m > 0 && r.s[CM] === r.m).length;
    expect(cm).toBeGreaterThanOrEqual(1119);
  });
});

// reference b196: verify plan phase 3 (its first Binder batch), fourteen readings whole in "Ashkenazic - Binder" (speak-b196), all byte
// for byte: eleven Haftarah lines and three Torah lines (Sukkot's Diaspora intermediate days 1 and 4, Nitzavim+Vayeilech's afternoon)
describe('the committed index on the b196 readings', () => {
  const BND = 'ashkenazic-binder';
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style = BND) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the fourteen catalogue lines captured, by option index (pinned to their names and first ranges: a positive control on the
  // referent), with their verse counts and their Binder verses on main's index before b196
  const CAPTURED = [['Noach', 12, 'Shabbat Rosh Chodesh', 'ISA66:1-66:24', 24, 0],
    ["Vayakhel+P'kudei", 19, 'Shabbat HaChodesh+Erev Rosh Chodesh: Most Ashkenazim', 'EZE45:16-46:18', 30, 0],
    ["Vayakhel+P'kudei", 22, 'Shabbat HaChodesh: Some Sephardim and Chabad (Ezekial 45:18-46:15)', 'EZE45:18-46:15', 23, 0],
    ['Sukkot', 11, 'Diaspora - Intermed. Day 4 - weekday', 'NUM29:26-29:28', 9, 0],
    ["T'rumah", 23, 'Shabbat Zachor: Sephardim', '1SA15:1-15:34', 34, 0],
    ['Sukkot', 6, 'Diaspora - Intermed. Day 1 - weekday', 'NUM29:17-29:19', 9, 0],
    ['Mishpatim', 21, 'Shabbat Shekalim: Sephardim and Chabad', '2KI11:17-12:17', 21, 0],
    ["B'reisheet", 13, 'Shabbat Erev Rosh Chodesh', '1SA20:18-20:42', 25, 0],
    ['Acharei', 14, 'Ashkenazim', 'AMO9:7-9:15', 9, 0],
    ['Vayakhel', 23, 'Most Ashkenzim', '1KI7:40-7:50', 11, 0],
    ['Nitzavim+Vayeilech', 8, "Shabbat afternoon - Ashkenazim (Ha'azinu)", 'DEU32:1-32:3', 12, 0],
    ['Vayeilech', 2, 'Ashkenazim per Hertz:Between Rosh Hashanah and Yom Kippur', 'HOS14:2-14:10', 25, 2],
    ['Mishpatim', 19, 'Shabbat Shekalim+Rosh Chodesh: Most Ashkenazim', '2KI12:1-12:17', 19, 0],
    ['Ki Tissa', 14, 'Shabbat Parah: Sephardim and Chabad', 'EZE36:16-36:36', 21, 0]] as const;
  it('the fourteen catalogue captures: each line whole in Binder, by capture', () => {
    expect(CAPTURED.length).toBe(14);
    for (const [row, i, name, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw], `${row}~${i}`).toEqual([name, first]);
      const b = badge(row, i);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
    // red: Spiro was not captured, and no plan phase targets it: none of the fourteen is whole in it
    for (const [row, i] of CAPTURED) expect(whole(badge(row, i, 'ashkenazic-spiro')), `${row}~${i}`).toBe(false);
  });
  it("in Binder on main's index before b196: none whole (Vayeilech's Hertz line 2 of 25, the rest 0); now every verse", () => {
    for (const [row, i, , , m, before] of CAPTURED) {
      const k = i ? `${row}~${i}` : row;
      expect(index.readings[k], k).toMatchObject({ m });
      expect(index.readings[k].s[BND], k).toBe(m);
      expect(index.readings[k].s[BND], k).toBeGreaterThan(before);
    }
  });
  // a floor, not an equality: main's index before b196 (after b195) had 1037 of 1037 offered (739 by capture), catalogue 772,
  // 10914 verses. Each of the fourteen lines was already Verified in Common Melody, and the regenerated index has the same counts:
  // a capture in a second melody does not move the front page
  it('the front page count: 1037 of 1037 offered, at least 739 by capture (catalogue 772), 10914 verses (after b196)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(739);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(772);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Binder coverage (verify plan phase 3): b196 adds 123 index entries whole in Binder (10 -> 133, on main after b195), the request's
  // 10 -> 133; Common Melody unchanged (1119)
  it('at least 133 index entries are whole in Binder (10 before b196), and at least 1119 in Common Melody', () => {
    const n = (s: string) => Object.values(index.readings).filter((r) => r.m > 0 && r.s[s] === r.m).length;
    expect(n(BND)).toBeGreaterThanOrEqual(133);
    expect(n(CM)).toBeGreaterThanOrEqual(1119);
  });
});

// references b197 and b198 (gated together): verify plan phase 3, thirty-one readings whole in "Ashkenazic - Binder" (speak-b197,
// speak-b198), all byte for byte: haftarot, afternoons, holiday lines, Annual and Triennial Shabbat readings (b198-13 In Israel)
describe('the committed index on the b197 and b198 readings', () => {
  const BND = 'ashkenazic-binder';
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style = BND) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the thirty-one catalogue lines captured, by option index (pinned to their names and first ranges: a positive control on the
  // referent), with their verse counts and their Binder verses on main's index before b197/b198
  const CAPTURED = [['Fast of Gedalia', 1, 'Haftarah for Public Fast Day - Minchah', 'ISA55:6-56:8', 16, 0],
    ['Fast of Gedalia', 0, 'Public Fast Day', 'EXO32:11-32:14', 14, 0],
    ['Ki Tissa', 13, 'Shabbat Parah: Most Ashkenazim', 'EZE36:16-36:38', 23, 20],
    ['Nitzavim+Vayeilech', 9, "Shabbat afternoon - Sephardim (Ha'azinu)", 'DEU32:1-32:6', 18, 11],
    ["Tazria+M'tzora", 8, 'Shabbat afternoon (Acharei)', 'LEV16:1-16:6', 17, 0],
    ['Pesach', 4, 'Diaspora - Intermed. Day 1 (on Shabbat)', 'EXO33:12-33:16', 45, 0],
    ["R'eh", 15, "Haftarah R'eh with first & last Shabbat Erev Rosh Chodesh verses", 'ISA54:11-55:5', 14, 2],
    ["Ha'azinu", 10, "Shabbat afternoon (V'zot Hab'brachah)", 'DEU33:1-33:7', 17, 0],
    ["B'ha'alotcha", 10, 'Haftarah', 'ZEC2:14-4:7', 21, 0],
    ["P'kudei", 2, 'Shabbat Triennial year 1', 'EXO38:21-38:23', 32, 0],
    ['Balak', 3, 'Shabbat Triennial year 1', 'NUM22:2-22:4', 37, 0],
    ['Acharei', 12, "Shabbat afternoon (K'doshim)", 'LEV19:1-19:4', 14, 0],
    ['Tzav', 18, 'Shabbat HaGadol', 'MAL3:4-3:24', 21, 0],
    ['Chukkat+Balak', 8, 'Shabbat afternoon (Pinchas)', 'NUM25:10-25:12', 13, 0],
    ['Vayakhel', 4, 'Shabbat Triennial year 1', 'EXO35:1-35:3', 54, 0],
    ['Chukkat', 8, 'Shabbat Triennial year 3', 'NUM19:1-19:6', 43, 0],
    ['Nitzavim', 0, 'Shabbat', 'DEU29:9-29:11', 40, 0],
    ["Vayakhel+P'kudei", 18, 'Shabbat HaChodesh: Most Ashkenazim', 'EZE45:16-46:18', 28, 27],
    ['Bo', 6, 'Shabbat Triennial year 3', 'EXO12:29-12:32', 39, 0],
    ['Mishpatim', 0, 'Shabbat', 'EXO21:1-21:19', 118, 0],
    ["P'kudei", 12, 'Shabbat Triennial year 2', 'EXO39:22-39:26', 60, 0],
    ['Tazria', 3, 'Shabbat Triennial year 1', 'LEV12:1-12:4', 47, 0],
    ["M'tzora", 2, 'Shabbat Triennial year 1', 'LEV14:1-14:5', 32, 0],
    ["Acharei+K'doshim", 6, 'Shabbat Triennial year 3', 'LEV19:15-19:18', 50, 0],
    ["B'har", 2, 'Shabbat Triennial year 1', 'LEV25:1-25:3', 38, 0],
    ['Pinchas', 0, 'Shabbat', 'NUM25:10-26:4', 168, 14],
    ['Mattot', 3, 'Shabbat Triennial year 1', 'NUM30:2-30:9', 70, 0],
    ['Shavuot', 3, 'Day 2 (Shabbat)', 'DEU14:22-14:29', 54, 0],
    ['Mishpatim', 3, 'Shabbat Triennial year 1', 'EXO21:1-21:6', 40, 0],
    ['Vayikra', 3, 'Shabbat Triennial year 1', 'LEV1:1-1:4', 33, 0],
    ["Sh'mini", 2, 'Shabbat Triennial year 1', 'LEV9:1-9:6', 35, 0]] as const;
  it('the thirty-one catalogue captures: each line whole in Binder, by capture', () => {
    expect(CAPTURED.length).toBe(31);
    for (const [row, i, name, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw], `${row}~${i}`).toEqual([name, first]);
      const b = badge(row, i);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
    // red: Spiro was not captured, and no plan phase targets it: none of the thirty-one is whole in it
    for (const [row, i] of CAPTURED) expect(whole(badge(row, i, 'ashkenazic-spiro')), `${row}~${i}`).toBe(false);
  });
  it("in Binder on main's index before b197/b198: none whole (Ki Tissa~13 20 of 23, Nitzavim+Vayeilech~9 11 of 18, R'eh~15 2 of 14, Vayakhel+P'kudei~18 27 of 28, Pinchas 14 of 168, the rest 0); now every verse", () => {
    for (const [row, i, , , m, before] of CAPTURED) {
      const k = i ? `${row}~${i}` : row;
      expect(index.readings[k], k).toMatchObject({ m });
      expect(index.readings[k].s[BND], k).toBe(m);
      expect(index.readings[k].s[BND], k).toBeGreaterThan(before);
    }
  });
  // a floor, not an equality: main's index before b197/b198 (after b196) had 1037 of 1037 offered (739 by capture), catalogue 772,
  // 10914 verses. Each of the thirty-one lines was already Verified in Common Melody, so verified and verses stay; by capture rises
  // (739 -> 744, catalogue 772 -> 780: lines Verified before only through other captures' verses are now captured themselves)
  it('the front page count: 1037 of 1037 offered, at least 744 by capture (catalogue 780), 10914 verses (after b197/b198)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(744);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(780);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Binder coverage (verify plan phase 3): index entries whole in Binder 133 -> 313; Common Melody unchanged (1119)
  it('at least 313 index entries are whole in Binder (133 before b197/b198), and at least 1119 in Common Melody', () => {
    const n = (s: string) => Object.values(index.readings).filter((r) => r.m > 0 && r.s[s] === r.m).length;
    expect(n(BND)).toBeGreaterThanOrEqual(313);
    expect(n(CM)).toBeGreaterThanOrEqual(1119);
  });
});

// reference b199: verify plan phase 3, seventeen readings whole in "Ashkenazic - Binder" (speak-b199), sixteen byte for byte at once and
// item 9 (Masei 2022 In Israel, year 1) after R-JOURNEY-CARRY: Triennial years, Annual Shabbat readings, Sukkot day 1, Chanukah
describe('the committed index on the b199 readings', () => {
  const BND = 'ashkenazic-binder';
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style = BND) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the seventeen catalogue lines captured, by option index (pinned to their names and first ranges: a positive control on the
  // referent), with their verse counts and their Binder verses on main's index before b199
  const CAPTURED = [['Acharei', 4, 'Shabbat Triennial year 1', 'LEV16:1-16:3', 34, 16],
    ["Acharei+K'doshim", 0, 'Shabbat', 'LEV16:1-16:24', 144, 72],
    ['Acharei', 8, 'Shabbat Triennial year 2', 'LEV17:1-17:7', 46, 0],
    ['Emor', 2, 'Shabbat Triennial year 1', 'LEV21:1-21:6', 40, 0],
    ["B'midbar", 2, 'Shabbat Triennial year 1', 'NUM1:1-1:4', 54, 0],
    ['Nasso', 2, 'Shabbat Triennial year 1', 'NUM4:21-4:24', 39, 1],
    ['Nasso', 0, 'Shabbat', 'NUM4:21-4:37', 176, 1],
    ['Chukkat+Balak', 6, 'Shabbat Triennial year 3', 'NUM22:39-23:5', 67, 0],
    ['Masei', 2, 'Shabbat Triennial year 1', 'NUM33:1-33:3', 49, 44],
    ['Vayeilech', 4, 'Shabbat', 'DEU31:1-31:3', 30, 0],
    ["Ha'azinu", 5, 'Shabbat', 'DEU32:1-32:6', 52, 18],
    ['Sukkot', 1, 'Diaspora - Day 1', 'LEV22:26-23:3', 57, 4],
    ['Emor', 4, 'Shabbat Triennial year 2', 'LEV22:17-22:20', 39, 0],
    ['Emor', 0, 'Shabbat', 'LEV21:1-21:15', 124, 0],
    ['Chanukah', 2, 'Day 1 (Shabbat Vayeishev Triennial year 1)', 'GEN37:1-37:3', 53, 0],
    ['Chanukah', 7, 'Day 2 (Shabbat Vayeishev)', 'GEN37:1-37:11', 118, 0],
    ['Chanukah', 14, 'Day 3 (Shabbat Mikeitz Triennial year 1)', 'GEN41:1-41:4', 58, 0]] as const;
  it('the seventeen catalogue captures: each line whole in Binder, by capture', () => {
    expect(CAPTURED.length).toBe(17);
    for (const [row, i, name, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw], `${row}~${i}`).toEqual([name, first]);
      const b = badge(row, i);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
    // red: Spiro was not captured, and no plan phase targets it: none of the seventeen is whole in it
    for (const [row, i] of CAPTURED) expect(whole(badge(row, i, 'ashkenazic-spiro')), `${row}~${i}`).toBe(false);
  });
  it("in Binder on main's index before b199: none whole (Masei~2 44 of 49, Acharei+K'doshim 72 of 144, Ha'azinu~5 18 of 52, Acharei~4 16 of 34, Sukkot~1 4 of 57, Nasso 1, the rest 0); now every verse", () => {
    for (const [row, i, , , m, before] of CAPTURED) {
      const k = i ? `${row}~${i}` : row;
      expect(index.readings[k], k).toMatchObject({ m });
      expect(index.readings[k].s[BND], k).toBe(m);
      expect(index.readings[k].s[BND], k).toBeGreaterThan(before);
    }
  });
  // R-JOURNEY-CARRY: the Maftir's Num 33:47 now sings without the carry in every style with the journeys tune. Weisberg's Masei
  // Triennial years 1 and 2 and Mattot+Masei year 2 lose that verse (44 -> 43, 67 -> 66): Weisberg's captures (b35) sing 33:47 only
  // after 33:46, with the carry, so they no longer vouch for the Maftir's 33:47. In Binder, b199-9 sings both.
  it('R-JOURNEY-CARRY: the Masei Maftir lines in Binder whole; in Weisberg, 33:47 of the Maftir no longer credited', () => {
    expect(index.readings['Masei~2'].s[BND]).toBe(49);
    expect(index.readings['Masei~4'].s[BND]).toBe(49);
    expect(index.readings['Masei~2'].s['ashkenazic-weisberg']).toBe(43);
    expect(index.readings['Masei~4'].s['ashkenazic-weisberg']).toBe(43);
    expect(index.readings['Mattot+Masei~10'].s['ashkenazic-weisberg']).toBe(66);
  });
  // a floor, not an equality: main's index before b199 (after b197/b198) had 1037 of 1037 offered (744 by capture), catalogue 780,
  // 10914 verses. Each of the seventeen lines was already Verified in Common Melody, so verified and verses stay; by capture rises
  // (744 -> 747, catalogue 780 -> 783)
  it('the front page count: 1037 of 1037 offered, at least 747 by capture (catalogue 783), 10914 verses (after b199)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(747);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(783);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Binder coverage (verify plan phase 3): index entries whole in Binder 313 -> 391; Common Melody unchanged (1119)
  it('at least 391 index entries are whole in Binder (313 before b199), and at least 1119 in Common Melody', () => {
    const n = (s: string) => Object.values(index.readings).filter((r) => r.m > 0 && r.s[s] === r.m).length;
    expect(n(BND)).toBeGreaterThanOrEqual(391);
    expect(n(CM)).toBeGreaterThanOrEqual(1119);
  });
});

// reference b200: verify plan phase 3, seventeen readings whole in "Ashkenazic - Binder" (speak-b200), all byte for byte at once: three
// Chanukah Shabbatot, Rosh Chodesh Tevet's Chanukah Day 6, three haftarot and ten Genesis Triennial lines (the addendum b200a-1, a
// custom range, credits no catalogue line)
describe('the committed index on the b200 readings', () => {
  const BND = 'ashkenazic-binder';
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style = BND) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the seventeen catalogue lines captured, by option index (pinned to their names and first ranges: a positive control on the
  // referent), with their verse counts and their Binder verses on main's index before b200
  const CAPTURED = [['Chanukah', 19, 'Day 4 (Shabbat Mikeitz)', 'GEN41:1-41:14', 152, 53],
    ['Chanukah', 35, 'Day 7 (Shabbat Mikeitz Cycle 2)', 'GEN41:53-41:57', 64, 5],
    ['Rosh Chodesh', 1, 'Chanukah Day 6', 'NUM28:1-28:5', 21, 18],
    ['Chanukah', 42, 'Day 8 (Shabbat Mikeitz Cycle 3)', 'GEN43:16-43:18', 76, 35],
    ["Tazria+M'tzora", 10, 'Haftarah', '2KI7:3-7:20', 18, 0],
    ['Mattot+Masei', 1, 'Sephardim', 'JER2:4-2:28', 28, 0],
    ['Mattot+Masei', 3, 'Mattot+Masei Haftarah with first + last Rosh Chodesh verses - Sephardim', 'JER2:4-2:28', 30, 3],
    ["B'reisheet", 2, 'Shabbat Triennial year 1', 'GEN1:1-1:5', 34, 0],
    ['Noach', 2, 'Shabbat Triennial year 1', 'GEN6:9-6:16', 52, 0],
    ["Lech L'cha", 2, 'Shabbat Triennial year 1', 'GEN12:1-12:3', 38, 0],
    ['Vayeira', 2, 'Shabbat Triennial year 1', 'GEN18:1-18:5', 33, 0],
    ['Vayeitzei', 2, 'Shabbat Triennial year 1', 'GEN28:10-28:12', 61, 0],
    ['Vayishlach', 2, 'Shabbat Triennial year 1', 'GEN32:4-32:6', 50, 0],
    ['Vayeishev', 4, 'Shabbat Triennial year 2', 'GEN38:1-38:5', 30, 24],
    ['Vayeishev', 6, 'Shabbat Triennial year 3', 'GEN39:1-39:6', 46, 42],
    ['Vayigash', 2, 'Shabbat Triennial year 1', 'GEN44:18-44:20', 44, 0],
    ['Vaychi', 2, 'Shabbat Triennial year 1', 'GEN47:28-47:31', 26, 0]] as const;
  it('the seventeen catalogue captures: each line whole in Binder, by capture', () => {
    expect(CAPTURED.length).toBe(17);
    for (const [row, i, name, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw], `${row}~${i}`).toEqual([name, first]);
      const b = badge(row, i);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
    // red: Spiro was not captured, and no plan phase targets it: none of the seventeen is whole in it
    for (const [row, i] of CAPTURED) expect(whole(badge(row, i, 'ashkenazic-spiro')), `${row}~${i}`).toBe(false);
  });
  it("in Binder on main's index before b200: none whole (Chanukah~19 53 of 152, Chanukah~42 35 of 76, Vayeishev~6 42 of 46, Vayeishev~4 24 of 30, Rosh Chodesh~1 18 of 21, Chanukah~35 5 of 64, Mattot+Masei~3 3 of 30, the rest 0); now every verse", () => {
    for (const [row, i, , , m, before] of CAPTURED) {
      const k = i ? `${row}~${i}` : row;
      expect(index.readings[k], k).toMatchObject({ m });
      expect(index.readings[k].s[BND], k).toBe(m);
      expect(index.readings[k].s[BND] ?? 0, k).toBeGreaterThan(before);
    }
  });
  // a floor, not an equality: main's index before b200 (after b199) had 1037 of 1037 offered (747 by capture), catalogue 783,
  // 10914 verses, 391 entries whole in Binder. Each of the seventeen lines was already Verified in Common Melody, so verified and
  // verses stay; by capture rises (747 -> 755, catalogue 783 -> 791)
  it('the front page count: 1037 of 1037 offered, at least 755 by capture (catalogue 791), 10914 verses (after b200)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(755);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(791);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Binder coverage (verify plan phase 3): index entries whole in Binder 391 -> 488; Common Melody unchanged (1119)
  it('at least 488 index entries are whole in Binder (391 before b200), and at least 1119 in Common Melody', () => {
    const n = (s: string) => Object.values(index.readings).filter((r) => r.m > 0 && r.s[s] === r.m).length;
    expect(n(BND)).toBeGreaterThanOrEqual(488);
    expect(n(CM)).toBeGreaterThanOrEqual(1119);
  });
});

// reference b201: verify plan phase 3, seventeen Exodus and Leviticus Shabbat readings whole in "Ashkenazic - Binder" (speak-b201):
// fifteen byte for byte at once, items 6 (Yitro year 1) and 9 (Ki Tissa) after R-A11-ROUND
describe('the committed index on the b201 readings', () => {
  const BND = 'ashkenazic-binder';
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style = BND) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the seventeen catalogue lines captured, by option index (pinned to their names and first ranges: a positive control on the
  // referent), with their verse counts and their Binder verses on main's index before b201
  const CAPTURED = [["Sh'mot", 2, 'Shabbat Triennial year 1', 'EXO1:1-1:7', 47, 0],
    ["Va'eira", 2, 'Shabbat Triennial year 1', 'EXO6:2-6:5', 36, 0],
    ['Bo', 2, 'Shabbat Triennial year 1', 'EXO10:1-10:3', 32, 0],
    ["B'shalach", 2, 'Shabbat Triennial year 1', 'EXO13:17-13:22', 63, 0],
    ["B'shalach", 0, 'Shabbat', 'EXO13:17-14:8', 116, 0],
    ['Yitro', 2, 'Shabbat Triennial year 1', 'EXO18:1-18:4', 27, 0],
    ["T'rumah", 5, 'Shabbat Triennial year 1', 'EXO25:1-25:5', 40, 1],
    ["T'tzaveh", 2, 'Shabbat Triennial year 1', 'EXO27:20-28:5', 32, 0],
    ['Ki Tissa', 0, 'Shabbat', 'EXO30:11-31:17', 139, 36],
    ['Ki Tissa', 2, 'Shabbat Triennial year 1', 'EXO30:11-30:13', 45, 0],
    ['Vayakhel', 16, 'Shabbat Triennial year 3', 'EXO36:20-36:30', 68, 0],
    ['Vayakhel', 0, 'Shabbat', 'EXO35:1-35:20', 122, 51],
    ['Tzav', 2, 'Shabbat Triennial year 1', 'LEV6:1-6:3', 33, 0],
    ["Tazria+M'tzora", 6, 'Shabbat Triennial year 3', 'LEV14:33-14:38', 58, 0],
    ["Tazria+M'tzora", 0, 'Shabbat', 'LEV12:1-13:23', 157, 69],
    ['Tazria', 12, 'Shabbat Triennial year 2', 'LEV13:29-13:34', 31, 10],
    ["B'har+B'chukotai", 6, 'Shabbat Triennial year 3', 'LEV27:1-27:4', 34, 0]] as const;
  it('the seventeen catalogue captures: each line whole in Binder, by capture', () => {
    expect(CAPTURED.length).toBe(17);
    for (const [row, i, name, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw], `${row}~${i}`).toEqual([name, first]);
      const b = badge(row, i);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
    // red: a melody no plan phase targets and no capture covers: Weisberg (Spiro sings Ki Tissa year 1 whole by its own
    // captures), none of the seventeen is whole in it
    for (const [row, i] of CAPTURED) expect(whole(badge(row, i, 'ashkenazic-weisberg')), `${row}~${i}`).toBe(false);
  });
  it("in Binder on main's index before b201: none whole (Tazria+M'tzora 69 of 157, Vayakhel 51 of 122, Ki Tissa 36 of 139, Tazria~12 10 of 31, T'rumah~5 1 of 40, the rest 0); now every verse", () => {
    for (const [row, i, , , m, before] of CAPTURED) {
      const k = i ? `${row}~${i}` : row;
      expect(index.readings[k], k).toMatchObject({ m });
      expect(index.readings[k].s[BND], k).toBe(m);
      expect(index.readings[k].s[BND] ?? 0, k).toBeGreaterThan(before);
    }
  });
  // a floor, not an equality: main's index before b201 (after b200) had 1037 of 1037 offered (755 by capture), catalogue 791,
  // 10914 verses, 488 entries whole in Binder. Each of the seventeen lines was already Verified by capture in Common Melody, so
  // verified, by capture and verses stay
  it('the front page count: 1037 of 1037 offered, at least 755 by capture (catalogue 791), 10914 verses (after b201)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(755);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(791);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Binder coverage (verify plan phase 3): index entries whole in Binder 488 -> 578; Common Melody unchanged (1119)
  it('at least 578 index entries are whole in Binder (488 before b201), and at least 1119 in Common Melody', () => {
    const n = (s: string) => Object.values(index.readings).filter((r) => r.m > 0 && r.s[s] === r.m).length;
    expect(n(BND)).toBeGreaterThanOrEqual(578);
    expect(n(CM)).toBeGreaterThanOrEqual(1119);
  });
});

// reference b202: verify plan phase 3, seventeen readings whole in "Ashkenazic - Binder" (speak-b202): six Triennial lines and three
// Annual Shabbatot of Leviticus, Numbers and Deuteronomy, Yom Kippur Minchah (Mishk. Hanefesh), six haftarot and the custom
// LEV13:54-55; all seventeen byte for byte at once
describe('the committed index on the b202 readings', () => {
  const BND = 'ashkenazic-binder';
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style = BND) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the sixteen catalogue lines captured, by option index (pinned to their names and first ranges: a positive control on the
  // referent), with their verse counts and their Binder verses on main's index before b202
  const CAPTURED = [["B'chukotai", 2, 'Shabbat Triennial year 1', 'LEV26:3-26:5', 59, 14],
    ["B'ha'alotcha", 2, 'Shabbat Triennial year 1', 'NUM8:1-8:4', 40, 4],
    ["Sh'lach", 2, 'Shabbat Triennial year 1', 'NUM13:1-13:3', 40, 1],
    ['Korach', 2, 'Shabbat Triennial year 1', 'NUM16:1-16:3', 50, 0],
    ['Chukkat', 3, 'Shabbat', 'NUM19:1-19:17', 87, 40],
    ['Chukkat', 26, 'Shabbat Triennial year 2', 'NUM20:22-21:3', 44, 0],
    ['Chukkat+Balak', 0, 'Shabbat', 'NUM19:1-20:6', 191, 132],
    ['Ki Teitzei', 2, 'Shabbat Triennial year 1', 'DEU21:10-21:14', 50, 0],
    ['Nitzavim+Vayeilech', 0, 'Shabbat', 'DEU29:9-29:28', 70, 63],
    ['Yom Kippur', 15, 'Minchah-Standard Melody (Mishk. Hanefesh)', 'LEV16:29-16:34', 30, 28],
    ['Noach', 10, 'Most Ashkenazim', 'ISA54:1-55:5', 22, 20],
    ["Sh'mot", 11, 'Sephardim', 'JER1:1-2:3', 22, 0],
    ["P'kudei", 22, 'Ashkenazim', '1KI7:51-8:21', 22, 0],
    ['Acharei', 15, 'Sephardim', 'EZE22:1-22:16', 16, 0],
    ["Acharei+K'doshim", 11, 'Sephardim and Italian', 'EZE20:2-20:20', 19, 0],
    ["Ha'azinu", 0, 'Haftarah', '2SA22:1-22:51', 51, 0]] as const;
  it('the sixteen catalogue captures: each line whole in Binder, by capture', () => {
    expect(CAPTURED.length).toBe(16);
    for (const [row, i, name, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw], `${row}~${i}`).toEqual([name, first]);
      const b = badge(row, i);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
    // red: a melody no plan phase targets and no capture covers whole: Spiro (Noach's haftarah 9 of 22, Nitzavim+Vayeilech 12 of
    // 70, the rest 0), none of the sixteen is whole in it
    for (const [row, i] of CAPTURED) expect(whole(badge(row, i, 'ashkenazic-spiro')), `${row}~${i}`).toBe(false);
  });
  it("in Binder on main's index before b202: none whole (Chukkat+Balak 132 of 191, Nitzavim+Vayeilech 63 of 70, Chukkat 40 of 87, Yom Kippur~15 28 of 30, Noach~10 20 of 22, B'chukotai~2 14 of 59, B'ha'alotcha~2 4 of 40, Sh'lach~2 1 of 40, the rest 0); now every verse", () => {
    for (const [row, i, , , m, before] of CAPTURED) {
      const k = i ? `${row}~${i}` : row;
      expect(index.readings[k], k).toMatchObject({ m });
      expect(index.readings[k].s[BND], k).toBe(m);
      expect(index.readings[k].s[BND] ?? 0, k).toBeGreaterThan(before);
    }
  });
  // item 17, the custom LEV13:54-13:55 (its manifest entry's range: laid over that range, step 3b): the one verse the Binder
  // captures had not covered completes Tazria's three Shabbat Rosh Chodesh lines (the Maftir NUM28:9-15)
  it("b202-17 (custom LEV13:54-55) completes Tazria's three Shabbat Rosh Chodesh lines in Binder (73 of 74, 37 of 38, 37 of 38 before)", () => {
    for (const [i, name, m] of [[1, 'Shabbat', 74], [13, 'Shabbat Triennial year 2', 38], [16, 'Shabbat Triennial year 3', 38]] as const) {
      const o = sedrot.find((x) => x.name === 'Tazria')!.options[i];
      expect([o.name, o.parts[6].raw], `Tazria~${i}`).toEqual([name, 'NUM28:9-28:15']);
      expect(index.readings[`Tazria~${i}`], `Tazria~${i}`).toMatchObject({ m });
      expect(index.readings[`Tazria~${i}`].s[BND], `Tazria~${i}`).toBe(m);
      expect(whole(badge('Tazria', i)), `Tazria~${i}`).toBe(true);
      expect(whole(badge('Tazria', i, 'ashkenazic-spiro')), `Tazria~${i}`).toBe(false);
    }
  });
  // a floor, not an equality: main's index before b202 (after b201) had 1037 of 1037 offered (755 by capture), catalogue 791,
  // 10914 verses, 578 entries whole in Binder. Each of the sixteen lines was already Verified by capture in Common Melody, so
  // verified, by capture and verses stay
  it('the front page count: 1037 of 1037 offered, at least 755 by capture (catalogue 791), 10914 verses (after b202)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(755);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(791);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Binder coverage (verify plan phase 3): index entries whole in Binder 578 -> 661; Common Melody unchanged (1119)
  it('at least 661 index entries are whole in Binder (578 before b202), and at least 1119 in Common Melody', () => {
    const n = (s: string) => Object.values(index.readings).filter((r) => r.m > 0 && r.s[s] === r.m).length;
    expect(n(BND)).toBeGreaterThanOrEqual(661);
    expect(n(CM)).toBeGreaterThanOrEqual(1119);
  });
});

// reference b203: verify plan phase 3, seventeen Shabbat readings whole in "Ashkenazic - Binder" (speak-b203): two Genesis afternoons,
// Exodus and Leviticus Annual and Triennial lines (Yitro with the Ten Commandments); all seventeen byte for byte at once
describe('the committed index on the b203 readings', () => {
  const BND = 'ashkenazic-binder';
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style = BND) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the seventeen catalogue lines captured, by option index (pinned to their names and first ranges: a positive control on the
  // referent), with their verse counts and their Binder verses on main's index before b203
  const CAPTURED = [['Vayeira', 8, 'Shabbat afternoon (Chayei Sarah)', 'GEN23:1-23:7', 16, 0],
    ['Chayei Sarah', 8, "Shabbat afternoon (Tol'dot)", 'GEN25:19-25:22', 21, 0],
    ['Yitro', 4, 'Shabbat Triennial year 2', 'EXO19:1-19:6', 48, 0],
    ['Yitro', 0, 'Shabbat', 'EXO18:1-18:12', 75, 23],
    ['Mishpatim', 6, 'Shabbat Triennial year 2', 'EXO22:4-22:8', 46, 42],
    ['Mishpatim', 9, 'Shabbat Triennial year 3', 'EXO23:20-23:25', 32, 27],
    ["T'rumah", 0, 'Shabbat: Shlishi at Exodus 25:31', 'EXO25:1-25:16', 96, 35],
    ["T'rumah", 8, 'Shabbat Triennial year 2', 'EXO26:1-26:3', 30, 0],
    ["T'rumah", 11, 'Shabbat Triennial year 3', 'EXO26:31-26:33', 26, 0],
    ["P'kudei", 0, 'Shabbat', 'EXO38:21-39:1', 92, 85],
    ['Vayikra', 0, 'Shabbat', 'LEV1:1-1:13', 111, 29],
    ['Vayikra', 6, 'Shabbat Triennial year 2', 'LEV3:1-3:5', 43, 0],
    ['Vayikra', 9, 'Shabbat Triennial year 3', 'LEV4:27-4:31', 35, 0],
    ['Tazria', 9, 'Shabbat Triennial year 3', 'LEV12:1-12:4', 36, 35],
    ["B'har", 6, 'Shabbat Triennial year 3', 'LEV25:1-25:3', 28, 27],
    ["B'har", 8, 'Shabbat Triennial year 2', 'LEV25:29-25:34', 29, 9],
    ["B'har+B'chukotai", 0, 'Shabbat', 'LEV25:1-25:18', 135, 106]] as const;
  it('the seventeen captures: each line whole in Binder, by capture', () => {
    expect(CAPTURED.length).toBe(17);
    for (const [row, i, name, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw], `${row}~${i}`).toEqual([name, first]);
      const b = badge(row, i);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
    // red: a melody no plan phase targets and no capture covers whole: Spiro (B'har+B'chukotai 2 of 135, the rest 0), none of the
    // seventeen is whole in it
    for (const [row, i] of CAPTURED) expect(whole(badge(row, i, 'ashkenazic-spiro')), `${row}~${i}`).toBe(false);
  });
  it("in Binder on main's index before b203: none whole (B'har+B'chukotai 106 of 135, P'kudei 85 of 92, Mishpatim~6 42 of 46, T'rumah 35 of 96, Tazria~9 35 of 36, Vayikra 29 of 111, Mishpatim~9 27 of 32, B'har~6 27 of 28, Yitro 23 of 75, B'har~8 9 of 29, the rest 0); now every verse", () => {
    for (const [row, i, , , m, before] of CAPTURED) {
      const k = i ? `${row}~${i}` : row;
      expect(index.readings[k], k).toMatchObject({ m });
      expect(index.readings[k].s[BND], k).toBe(m);
      expect(index.readings[k].s[BND] ?? 0, k).toBeGreaterThan(before);
    }
  });
  // a floor, not an equality: main's index before b203 (after b202) had 1037 of 1037 offered (755 by capture), catalogue 791,
  // 10914 verses, 661 entries whole in Binder. Each of the seventeen lines was already Verified by capture in Common Melody, so
  // verified, by capture and verses stay
  it('the front page count: 1037 of 1037 offered, at least 755 by capture (catalogue 791), 10914 verses (after b203)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(755);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(791);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Binder coverage (verify plan phase 3): index entries whole in Binder 661 -> 730; Common Melody unchanged (1119)
  it('at least 730 index entries are whole in Binder (661 before b203), and at least 1119 in Common Melody', () => {
    const n = (s: string) => Object.values(index.readings).filter((r) => r.m > 0 && r.s[s] === r.m).length;
    expect(n(BND)).toBeGreaterThanOrEqual(730);
    expect(n(CM)).toBeGreaterThanOrEqual(1119);
  });
});

// reference b204: verify plan phase 3, seventeen readings whole in "Ashkenazic - Binder" (speak-b204): Numbers and Deuteronomy Shabbat
// lines (Balak 2026 and Mattot 2022 In Israel), Rosh Hashanah and Yom Kippur lines that name a melody variant, Sh'mini Atzeret In
// Israel (after R-CREATION-DAY-WORDS) and Chanukah day 2
describe('the committed index on the b204 readings', () => {
  const BND = 'ashkenazic-binder';
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style = BND) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the seventeen catalogue lines captured, by option index (pinned to their names and first ranges: a positive control on the
  // referent), with their verse counts and their Binder verses on main's index before b204
  const CAPTURED = [["B'har", 12, "Shabbat afternoon (B'chukotai)", 'LEV26:3-26:5', 11, 10],
    ['Balak', 15, 'Shabbat Triennial year 2', 'NUM22:39-22:41', 29, 24],
    ['Mattot', 5, 'Shabbat Triennial year 2', 'NUM32:1-32:4', 42, 18],
    ['Mattot+Masei', 6, 'Shabbat', 'NUM30:2-31:12', 244, 137],
    ['Mattot+Masei', 12, 'Shabbat Triennial year 3', 'NUM33:50-34:15', 83, 0],
    ["D'varim", 1, 'Shabbat - Sheni at v1:11', 'DEU1:1-1:10', 105, 7],
    ["D'varim", 9, "Shabbat afternoon (Va'etchanan)", 'DEU3:23-3:25', 15, 0],
    ["Va'etchanan", 8, 'Shabbat afternoon (Eikev)', 'DEU7:12-7:21', 25, 0],
    ["R'eh", 0, 'Shabbat', 'DEU11:26-12:10', 126, 74],
    ["R'eh", 8, 'Shabbat afternoon (Shoftim)', 'DEU16:18-16:20', 18, 0],
    ['Ki Teitzei', 8, 'Shabbat afternoon (Ki Tavo)', 'DEU26:1-26:3', 15, 0],
    ['Nitzavim+Vayeilech', 2, 'Shabbat Triennial year 1', 'DEU29:9-29:11', 34, 33],
    ['Rosh Hashanah', 1, 'Rosh Hashanah Day 1-Standard Melody', 'GEN21:1-21:4', 40, 5],
    ['Yom Kippur', 5, 'Shabbat Yom Kippur-Shacharit-Some Sephardim-Std. Melody', 'LEV16:1-16:3', 39, 35],
    ['Yom Kippur', 7, 'Shacharit Reform  Alt.-Standard Melody', 'DEU29:9-29:14', 26, 21],
    ["Sh'mini Atzeret", 4, 'Israel (Simchat Torah)', 'DEU33:1-33:7', 75, 44],
    ['Chanukah', 5, 'Day 2 Weekday - Ashkenazim', 'NUM7:18-7:20', 12, 11]] as const;
  it('the seventeen captures: each line whole in Binder, by capture', () => {
    expect(CAPTURED.length).toBe(17);
    for (const [row, i, name, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw], `${row}~${i}`).toEqual([name, first]);
      const b = badge(row, i);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
    // red: a melody no plan phase targets and no capture covers whole: Spiro, none of the seventeen is whole in it
    for (const [row, i] of CAPTURED) expect(whole(badge(row, i, 'ashkenazic-spiro')), `${row}~${i}`).toBe(false);
  });
  it("in Binder on main's index before b204: none whole (Mattot+Masei 137 of 244, R'eh 74 of 126, Sh'mini Atzeret~4 44 of 75, Yom Kippur~5 35 of 39, Nitzavim+Vayeilech~2 33 of 34, Balak~15 24 of 29, Yom Kippur~7 21 of 26, Mattot~5 18 of 42, Chanukah~5 11 of 12, B'har~12 10 of 11, D'varim~1 7 of 105, Rosh Hashanah~1 5 of 40, the rest 0); now every verse", () => {
    for (const [row, i, , , m, before] of CAPTURED) {
      const k = i ? `${row}~${i}` : row;
      expect(index.readings[k], k).toMatchObject({ m });
      expect(index.readings[k].s[BND], k).toBe(m);
      expect(index.readings[k].s[BND] ?? 0, k).toBeGreaterThan(before);
    }
  });
  // a floor, not an equality: main's index before b204 (after b203) had 1037 of 1037 offered (755 by capture), catalogue 791,
  // 10914 verses, 730 entries whole in Binder. Each of the seventeen lines was already Verified by capture in Common Melody, so
  // verified, by capture and verses stay
  it('the front page count: 1037 of 1037 offered, at least 755 by capture (catalogue 791), 10914 verses (after b204)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(755);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(791);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Binder coverage (verify plan phase 3): index entries whole in Binder 730 -> 771; Common Melody unchanged (1119)
  it('at least 771 index entries are whole in Binder (730 before b204), and at least 1119 in Common Melody', () => {
    const n = (s: string) => Object.values(index.readings).filter((r) => r.m > 0 && r.s[s] === r.m).length;
    expect(n(BND)).toBeGreaterThanOrEqual(771);
    expect(n(CM)).toBeGreaterThanOrEqual(1119);
  });
});

// reference b205 + b206: b205-1, Chukkat "Shabbat Triennial year 2" In Israel whole in "Ashkenazic - Common Melody" (phase 2); b206, verify
// plan phase 3, seventeen readings whole in "Ashkenazic - Binder" (speak-b205-206): Chukkat Triennial year 2 (2001), six Chanukah
// days, four Pesach days, six haftarot
describe('the committed index on the b205 and b206 readings', () => {
  const BND = 'ashkenazic-binder', SPIRO = 'ashkenazic-spiro';
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style: string) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the eighteen catalogue lines captured, by option index (pinned to their names and first ranges: a positive control on the
  // referent), with their melody, verse counts and their verses in that melody on main's index before b205/b206
  const CAPTURED = [['Chukkat', 18, 'Shabbat Triennial year 2', 'NUM20:1-20:6', CM, 39, 37],
    ['Chukkat', 20, 'Shabbat Triennial year 2', 'NUM21:11-21:13', BND, 26, 24],
    ['Chanukah', 11, 'Day 3 Weekday - Ashkenazim', 'NUM7:24-7:26', BND, 12, 11],
    ['Chanukah', 17, 'Day 4 Weekday - Ashkenazim', 'NUM7:30-7:32', BND, 12, 11],
    ['Chanukah', 23, 'Day 5 Weekday - Ashkenazim', 'NUM7:36-7:38', BND, 12, 11],
    ['Chanukah', 26, 'Day 6 (Shabbat Mikeitz+Rosh Chodesh)', 'GEN41:1-41:14', BND, 159, 158],
    ['Chanukah', 30, 'Day 7 Weekday - Ashkenazim', 'NUM7:48-7:50', BND, 12, 10],
    ['Chanukah', 37, 'Day 8 Weekday - Ashkenazim', 'NUM7:54-7:56', BND, 40, 38],
    ['Pesach', 0, 'Diaspora - Day 1 (Weekday)', 'EXO12:21-12:24', BND, 41, 32],
    ['Pesach', 1, 'Diaspora - Day 1 (Shabbat)', 'EXO12:21-12:24', BND, 41, 32],
    ['Pesach', 10, 'Diaspora - Intermed. Day 4', 'NUM9:1-9:5', BND, 21, 20],
    ['Pesach', 12, 'Diaspora - Day 7 (Shabbat)', 'EXO13:17-13:19', BND, 70, 69],
    ['Noach', 11, 'Sephardim and Chabad', 'ISA54:1-54:10', BND, 10, 9],
    ['Vayeitzei', 10, 'Most Ashkenazim (HOS12:13-14:10)', 'HOS12:13-14:10', BND, 28, 8],
    ['Vayeitzei', 12, 'Sephardim (HOS11:7-12:12)', 'HOS11:7-12:14', BND, 19, 0],
    ["B'shalach", 10, 'Ashkenazim', 'JUD4:4-5:31', BND, 52, 0],
    ['Ki Tissa', 10, 'Most Ashkenazim', '1KI18:1-18:39', BND, 39, 0],
    ['Tzav', 10, 'Haftarah', 'JER7:21-8:3', BND, 19, 0]] as const;
  it('the eighteen captures: each line whole in its melody (b205-1 Common Melody, b206 Binder), by capture', () => {
    expect(CAPTURED.length).toBe(18);
    for (const [row, i, name, first, st] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw], `${row}~${i}`).toEqual([name, first]);
      const b = badge(row, i, st);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
    // red: a melody no plan phase targets and no capture covers whole: Spiro, none of the eighteen is whole in it
    for (const [row, i] of CAPTURED) expect(whole(badge(row, i, SPIRO)), `${row}~${i}`).toBe(false);
  });
  it("in its melody on main's index before b205/b206: none whole (Chanukah~26 158 of 159, Pesach~12 69 of 70, Chukkat~18 37 of 39 in Common Melody, Chanukah~37 38 of 40, Pesach~0 and ~1 32 of 41, Chukkat~20 24 of 26, Pesach~10 20 of 21, Chanukah~11, ~17, ~23 11 of 12, Chanukah~30 10 of 12, Noach~11 9 of 10, Vayeitzei~10 8 of 28, the four other haftarot 0); now every verse", () => {
    for (const [row, i, , , st, m, before] of CAPTURED) {
      const k = i ? `${row}~${i}` : row;
      expect(index.readings[k], k).toMatchObject({ m });
      expect(index.readings[k].s[st], k).toBe(m);
      expect(index.readings[k].s[st] ?? 0, k).toBeGreaterThan(before);
    }
  });
  // a floor, not an equality: main's index before b205/b206 (after b204) had 1037 of 1037 offered (755 by capture), catalogue 791,
  // 10914 verses, 771 entries whole in Binder, 1119 in Common Melody
  it('the front page count: 1037 of 1037 offered, at least 761 by capture (catalogue 797), 10914 verses (after b205/b206)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(761);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(797);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Binder coverage (verify plan phase 3): index entries whole in Binder 771 -> 813; Common Melody 1119 -> 1121
  it('at least 813 index entries are whole in Binder (771 before b206), and at least 1121 in Common Melody (1119 before b205)', () => {
    const n = (s: string) => Object.values(index.readings).filter((r) => r.m > 0 && r.s[s] === r.m).length;
    expect(n(BND)).toBeGreaterThanOrEqual(813);
    expect(n(CM)).toBeGreaterThanOrEqual(1121);
  });
});

// reference b207: verify plan phase 3, seventeen readings whole in "Ashkenazic - Binder" (speak-b207): ten haftarot (two In Israel),
// custom LEV13:23-13:24 (no catalogue line of its own), B'reisheet and Noach Annual and Triennial years 2 and 3
describe('the committed index on the b207 readings', () => {
  const BND = 'ashkenazic-binder', SPIRO = 'ashkenazic-spiro';
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style: string) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the sixteen catalogue lines captured, by option index (pinned to their names and first ranges: a positive control on the
  // referent; a joined row's haftarah is its second reading's line), with their verse counts and their verses in Binder on main's
  // index before b207
  const CAPTURED = [["B'chukotai", 14, 'Haftarah', 'JER16:19-17:14', 17, 0],
    ['Balak', 0, 'Haftarah', 'MIC5:6-6:8', 17, 0],
    ['Masei', 11, 'Most Ashkenazim', 'JER2:4-2:28', 26, 25],
    ['Vayeilech', 0, 'Most Ashkenazim:Between Rosh Hashanah and Yom Kippur', 'HOS14:2-14:10', 29, 24],
    ['Yom Kippur', 19, 'Shacharit', 'ISA57:14-58:14', 22, 0],
    ["Sh'mini Atzeret", 9, 'Haftarat Simchat Torah-Israel: Ashkenazim and Chabad', 'JOS1:1-1:18', 18, 0],
    ["Sh'mini Atzeret", 10, 'Haftarat Simchat Torah-Israel: Sephardim', 'JOS1:1-1:9', 9, 0],
    ['Chanukah', 44, 'Shabbat Chanukah+Rosh Chodesh+Erev Rosh Chodesh', 'ZEC2:14-4:7', 25, 24],
    ['Pesach', 31, 'Pesach Shabbat Chol HaMoed (Some - EZE36:37-37:14) ', 'EZE36:37-36:38', 16, 1],
    ['Pesach', 32, 'Pesach Shabbat Chol HaMoed (Some - EZE37:1-37:17) ', 'EZE37:1-37:17', 17, 0],
    ["B'reisheet", 0, 'Shabbat', 'GEN1:1-2:3', 146, 28],
    ["B'reisheet", 3, 'Shabbat Triennial year 2', 'GEN2:4-2:9', 72, 0],
    ["B'reisheet", 4, 'Shabbat Triennial year 3', 'GEN5:1-5:5', 40, 0],
    ['Noach', 0, 'Shabbat', 'GEN6:9-6:22', 153, 48],
    ['Noach', 4, 'Shabbat Triennial year 2', 'GEN8:15-8:22', 69, 0],
    ['Noach', 6, 'Shabbat Triennial year 3', 'GEN11:1-11:4', 32, 0]] as const;
  it('the sixteen catalogue captures: each line whole in Binder, by capture', () => {
    expect(CAPTURED.length).toBe(16);
    for (const [row, i, name, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw], `${row}~${i}`).toEqual([name, first]);
      const b = badge(row, i, BND);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
    // red: a melody no plan phase targets and no capture covers whole: Spiro, none of the sixteen is whole in it
    for (const [row, i] of CAPTURED) expect(whole(badge(row, i, SPIRO)), `${row}~${i}`).toBe(false);
  });
  it("in Binder on main's index before b207: none whole (Masei~11 25 of 26, Chanukah~44 24 of 25, Vayeilech 24 of 29, Noach 48 of 153, B'reisheet 28 of 146, Pesach~31 1 of 16, the other ten 0); now every verse", () => {
    for (const [row, i, , , m, before] of CAPTURED) {
      const k = i ? `${row}~${i}` : row;
      expect(index.readings[k], k).toMatchObject({ m });
      expect(index.readings[k].s[BND], k).toBe(m);
      expect(index.readings[k].s[BND] ?? 0, k).toBeGreaterThan(before);
    }
  });
  // a floor, not an equality: main's index before b207 (after b205/b206) had 1037 of 1037 offered (761 by capture), catalogue 797,
  // 10914 verses, 813 entries whole in Binder, 1121 in Common Melody
  it('the front page count: 1037 of 1037 offered, at least 762 by capture (catalogue 799), 10914 verses (after b207)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(762);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(799);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Binder coverage (verify plan phase 3): index entries whole in Binder 813 -> 847; Common Melody 1121 unchanged
  it('at least 847 index entries are whole in Binder (813 before b207), and at least 1121 in Common Melody', () => {
    const n = (s: string) => Object.values(index.readings).filter((r) => r.m > 0 && r.s[s] === r.m).length;
    expect(n(BND)).toBeGreaterThanOrEqual(847);
    expect(n(CM)).toBeGreaterThanOrEqual(1121);
  });
});

// reference b208: verify plan phase 3, seventeen Torah readings whole in "Ashkenazic - Binder" (speak-b208): Lech L'cha, Vayeira, Chayei
// Sarah, Tol'dot and Vayeitzei Annual and Triennial, Rosh Hashanah Day 2-Sephardim (Standard Melody)
describe('the committed index on the b208 readings', () => {
  const BND = 'ashkenazic-binder', SPIRO = 'ashkenazic-spiro';
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style: string) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the seventeen catalogue lines captured, by option index (pinned to their names and first ranges: a positive control on the
  // referent), with their verse counts and their verses in Binder on main's index before b208
  const CAPTURED = [["Lech L'cha", 0, 'Shabbat', 'GEN12:1-12:13', 126, 34],
    ["Lech L'cha", 4, 'Shabbat Triennial year 2', 'GEN14:1-14:9', 45, 0],
    ["Lech L'cha", 6, 'Shabbat Triennial year 3', 'GEN16:1-16:6', 43, 0],
    ['Vayeira', 0, 'Shabbat', 'GEN18:1-18:14', 147, 60],
    ['Vayeira', 4, 'Shabbat Triennial year 2', 'GEN19:1-19:11', 56, 0],
    ['Vayeira', 6, 'Shabbat Triennial year 3', 'GEN21:1-21:4', 58, 31],
    ['Rosh Hashanah', 10, 'Rosh Hashanah Day 2-Sephardim (Standard Melody)', 'GEN22:1-22:3', 30, 6],
    ['Chayei Sarah', 0, 'Shabbat', 'GEN23:1-23:16', 105, 28],
    ['Chayei Sarah', 2, 'Shabbat Triennial year 1', 'GEN23:1-23:4', 29, 15],
    ['Chayei Sarah', 4, 'Shabbat Triennial year 2', 'GEN24:10-24:14', 43, 0],
    ['Chayei Sarah', 6, 'Shabbat Triennial year 3', 'GEN24:53-24:58', 33, 12],
    ["Tol'dot", 0, 'Shabbat', 'GEN25:19-26:5', 106, 19],
    ["Tol'dot", 2, 'Shabbat Triennial year 1', 'GEN25:19-25:22', 38, 20],
    ["Tol'dot", 4, 'Shabbat Triennial year 2', 'GEN26:23-26:29', 40, 0],
    ["Tol'dot", 6, 'Shabbat Triennial year 3', 'GEN27:28-27:30', 28, 0],
    ['Vayeitzei', 0, 'Shabbat', 'GEN28:10-28:22', 148, 57],
    ['Vayeitzei', 4, 'Shabbat Triennial year 2', 'GEN30:14-30:16', 46, 0]] as const;
  it('the seventeen catalogue captures: each line whole in Binder, by capture', () => {
    expect(CAPTURED.length).toBe(17);
    for (const [row, i, name, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw], `${row}~${i}`).toEqual([name, first]);
      const b = badge(row, i, BND);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
    // red: a melody no plan phase targets and no capture covers whole: Spiro, none of the seventeen is whole in it
    for (const [row, i] of CAPTURED) expect(whole(badge(row, i, SPIRO)), `${row}~${i}`).toBe(false);
  });
  it("in Binder on main's index before b208: none whole (Vayeira 60 of 147, Vayeitzei 57 of 148, Lech L'cha 34 of 126, Rosh Hashanah~10 6 of 30, ...); now every verse", () => {
    for (const [row, i, , , m, before] of CAPTURED) {
      const k = i ? `${row}~${i}` : row;
      expect(index.readings[k], k).toMatchObject({ m });
      expect(index.readings[k].s[BND], k).toBe(m);
      expect(index.readings[k].s[BND] ?? 0, k).toBeGreaterThan(before);
    }
  });
  // a floor, not an equality: main's index before b208 (after b207) had 1037 of 1037 offered (762 by capture), catalogue 799,
  // 10914 verses, 847 entries whole in Binder, 1121 in Common Melody (every b208 line was already verified by a capture in Common
  // Melody, so the front page does not move)
  it('the front page count: 1037 of 1037 offered, at least 762 by capture (catalogue 799), 10914 verses (after b208)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(762);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(799);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Binder coverage (verify plan phase 3): index entries whole in Binder 847 -> 865 (the seventeen, and Rosh Hashanah Day
  // 2-Standard Melody by its verses); Common Melody 1121 unchanged
  it('at least 865 index entries are whole in Binder (847 before b208), and at least 1121 in Common Melody; Rosh Hashanah~9 whole in Binder too', () => {
    const n = (s: string) => Object.values(index.readings).filter((r) => r.m > 0 && r.s[s] === r.m).length;
    expect(n(BND)).toBeGreaterThanOrEqual(865);
    expect(n(CM)).toBeGreaterThanOrEqual(1121);
    expect(sedrot.find((x) => x.name === 'Rosh Hashanah')!.options[9].name).toBe('Rosh Hashanah Day 2-Standard Melody');
    expect(index.readings['Rosh Hashanah~9'], 'Rosh Hashanah~9').toMatchObject({ m: 30 });
    expect(index.readings['Rosh Hashanah~9'].s[BND]).toBe(30);
  });
});

// reference b209: verify plan phase 3, seventeen Torah readings whole in "Ashkenazic - Binder" (speak-b209): Vayeitzei Triennial year 3;
// Vayishlach, Vayigash, Vaychi, Sh'mot and Va'eira Annual and Triennial years 2 and 3; Bo
describe('the committed index on the b209 readings', () => {
  const BND = 'ashkenazic-binder', SPIRO = 'ashkenazic-spiro';
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style: string) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the seventeen catalogue lines captured, by option index (pinned to their names and first ranges: a positive control on the
  // referent), with their verse counts and their verses in Binder on main's index before b209
  const CAPTURED = [['Vayeitzei', 6, 'Shabbat Triennial year 3', 'GEN31:17-31:21', 41, 36],
    ['Vayishlach', 0, 'Shabbat', 'GEN32:4-32:13', 153, 47],
    ['Vayishlach', 4, 'Shabbat Triennial year 2', 'GEN34:1-34:4', 46, 0],
    ['Vayishlach', 6, 'Shabbat Triennial year 3', 'GEN35:16-35:26', 57, 0],
    ['Vayigash', 0, 'Shabbat', 'GEN44:18-44:30', 106, 41],
    ['Vayigash', 4, 'Shabbat Triennial year 2', 'GEN45:28-46:4', 28, 0],
    ['Vayigash', 6, 'Shabbat Triennial year 3', 'GEN46:28-46:30', 34, 0],
    ['Vaychi', 0, 'Shabbat', 'GEN47:28-48:9', 85, 22],
    ['Vaychi', 4, 'Shabbat Triennial year 2', 'GEN49:1-49:4', 26, 0],
    ['Vaychi', 6, 'Shabbat Triennial year 3', 'GEN49:27-49:30', 33, 0],
    ["Sh'mot", 0, 'Shabbat', 'EXO1:1-1:17', 124, 43],
    ["Sh'mot", 4, 'Shabbat Triennial year 2', 'EXO3:1-3:6', 39, 0],
    ["Sh'mot", 6, 'Shabbat Triennial year 3', 'EXO4:18-4:20', 38, 0],
    ["Va'eira", 0, 'Shabbat', 'EXO6:2-6:13', 121, 32],
    ["Va'eira", 4, 'Shabbat Triennial year 2', 'EXO7:8-7:13', 37, 0],
    ["Va'eira", 6, 'Shabbat Triennial year 3', 'EXO8:16-8:23', 48, 0],
    ['Bo', 0, 'Shabbat', 'EXO10:1-10:11', 106, 70]] as const;
  it('the seventeen catalogue captures: each line whole in Binder, by capture', () => {
    expect(CAPTURED.length).toBe(17);
    for (const [row, i, name, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw], `${row}~${i}`).toEqual([name, first]);
      const b = badge(row, i, BND);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
    // red: a melody no plan phase targets and no capture covers whole: Spiro, none of the seventeen is whole in it
    for (const [row, i] of CAPTURED) expect(whole(badge(row, i, SPIRO)), `${row}~${i}`).toBe(false);
  });
  it("in Binder on main's index before b209: none whole (Bo 70 of 106, Vayishlach 47 of 153, Sh'mot 43 of 124, Vayeitzei~6 36 of 41, ...); now every verse", () => {
    for (const [row, i, , , m, before] of CAPTURED) {
      const k = i ? `${row}~${i}` : row;
      expect(index.readings[k], k).toMatchObject({ m });
      expect(before, k).toBeLessThan(m);
      expect(index.readings[k].s[BND], k).toBe(m);
    }
  });
  // a floor, not an equality: main's index before b209 (after b208) had 1037 of 1037 offered (762 by capture), catalogue 799,
  // 10914 verses, 865 entries whole in Binder, 1121 in Common Melody (every b209 line was already verified by a capture in Common
  // Melody, so the front page does not move)
  it('the front page count: 1037 of 1037 offered, at least 762 by capture (catalogue 799), 10914 verses (after b209)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(762);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(799);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Binder coverage (verify plan phase 3): index entries whole in Binder 865 -> 926 (+61: the seventeen, and 44
  // date-specific Maftir entries whose verses they sing); Common Melody 1121 unchanged
  it('at least 926 index entries are whole in Binder (865 before b209), and at least 1121 in Common Melody', () => {
    const n = (s: string) => Object.values(index.readings).filter((r) => r.m > 0 && r.s[s] === r.m).length;
    expect(n(BND)).toBeGreaterThanOrEqual(926);
    expect(n(CM)).toBeGreaterThanOrEqual(1121);
  });
});

// reference b210: verify plan phase 3, seventeen Torah readings whole in "Ashkenazic - Binder" (speak-b210): Bo year 2; B'shalach years 2
// and 3; T'rumah "Shlishi at Exodus 26:1"; custom EXO27:8-27:9; T'tzaveh and Tzav Annual and years 2 and 3; Ki Tissa years 2 and 3;
// Vayakhel 2035 year 2; Sh'mini Annual and year 3; Acharei+K'doshim year 2
describe('the committed index on the b210 readings', () => {
  const BND = 'ashkenazic-binder', SPIRO = 'ashkenazic-spiro';
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style: string) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the sixteen catalogue lines captured (item 5 is a custom range), by option index (pinned to their names and first ranges: a
  // positive control on the referent), with their verse counts and their verses in Binder on main's index before b210
  const CAPTURED = [['Bo', 4, 'Shabbat Triennial year 2', 'EXO11:4-11:10', 35, 31],
    ["B'shalach", 4, 'Shabbat Triennial year 2', 'EXO14:15-14:20', 54, 51],
    ["B'shalach", 6, 'Shabbat Triennial year 3', 'EXO14:26-15:21', 85, 82],
    ["T'rumah", 1, 'Shabbat: Shlishi at Exodus 26:1', 'EXO25:1-25:16', 96, 95],
    ["T'tzaveh", 0, 'Shabbat', 'EXO27:20-28:12', 101, 27],
    ["T'tzaveh", 4, 'Shabbat Triennial year 2', 'EXO28:31-28:35', 31, 0],
    ["T'tzaveh", 6, 'Shabbat Triennial year 3', 'EXO29:19-29:21', 38, 0],
    ['Ki Tissa', 4, 'Shabbat Triennial year 2', 'EXO31:18-32:6', 47, 42],
    ['Ki Tissa', 6, 'Shabbat Triennial year 3', 'EXO33:12-33:16', 47, 46],
    ['Vayakhel', 8, 'Shabbat Triennial year 2', 'EXO37:17-37:19', 33, 30],
    ['Tzav', 0, 'Shabbat', 'LEV6:1-6:11', 97, 28],
    ['Tzav', 4, 'Shabbat Triennial year 2', 'LEV7:11-7:15', 28, 0],
    ['Tzav', 6, 'Shabbat Triennial year 3', 'LEV8:1-8:5', 36, 0],
    ["Sh'mini", 0, 'Shabbat', 'LEV9:1-9:16', 91, 31],
    ["Sh'mini", 6, 'Shabbat Triennial year 3', 'LEV11:1-11:8', 47, 0],
    ["Acharei+K'doshim", 4, 'Shabbat Triennial year 2', 'LEV17:8-17:12', 53, 52]] as const;
  it('the sixteen catalogue captures: each line whole in Binder, by capture', () => {
    expect(CAPTURED.length).toBe(16);
    for (const [row, i, name, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw], `${row}~${i}`).toEqual([name, first]);
      const b = badge(row, i, BND);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
    // red: a melody no plan phase targets and no capture covers whole: Spiro, none of the sixteen is whole in it (B'shalach's two
    // lines 30 verses each there, the rest none)
    for (const [row, i] of CAPTURED) expect(whole(badge(row, i, SPIRO)), `${row}~${i}`).toBe(false);
  });
  it("in Binder on main's index before b210: none whole (T'tzaveh 27 of 101, Tzav 28 of 97, Sh'mini 31 of 91, T'rumah~1 95 of 96, ...); now every verse", () => {
    for (const [row, i, , , m, before] of CAPTURED) {
      const k = i ? `${row}~${i}` : row;
      expect(index.readings[k], k).toMatchObject({ m });
      expect(before, k).toBeLessThan(m);
      expect(index.readings[k].s[BND], k).toBe(m);
    }
  });
  // a floor, not an equality: main's index before b210 (after b209) had 1037 of 1037 offered (762 by capture), catalogue 799,
  // 10914 verses, 926 entries whole in Binder, 1121 in Common Melody
  it('the front page count: 1037 of 1037 offered, at least 763 by capture (catalogue 800), 10914 verses (after b210)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(763);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(800);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Binder coverage (verify plan phase 3): index entries whole in Binder 926 -> 965 (+39, none lost: the sixteen, Sh'mini year 2
  // (its verses all in the Annual capture), T'rumah's two ThreeTorahs lines, and 20 date-specific Maftir entries); Common Melody 1121
  // unchanged
  it('at least 965 index entries are whole in Binder (926 before b210), and at least 1121 in Common Melody', () => {
    const n = (s: string) => Object.values(index.readings).filter((r) => r.m > 0 && r.s[s] === r.m).length;
    expect(n(BND)).toBeGreaterThanOrEqual(965);
    expect(n(CM)).toBeGreaterThanOrEqual(1121);
  });
});

// reference b211: verify plan phase 3, seventeen Torah readings whole in "Ashkenazic - Binder" (speak-b211): K'doshim (11-May-2024) year 3;
// Emor year 3; B'midbar, B'ha'alotcha, Sh'lach and Korach Annual and years 2 and 3; Nasso years 2 and 3; Chukkat year 1 (In Israel)
describe('the committed index on the b211 readings', () => {
  const BND = 'ashkenazic-binder', SPIRO = 'ashkenazic-spiro';
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style: string) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the seventeen catalogue lines captured, by option index (pinned to their names and first ranges: a positive control on the
  // referent), with their verse counts and their verses in Binder on main's index before b211
  const CAPTURED = [["K'doshim", 10, 'Shabbat Triennial year 3', 'LEV19:23-19:25', 42, 40],
    ['Emor', 6, 'Shabbat Triennial year 3', 'LEV23:23-23:25', 45, 41],
    ["B'midbar", 0, 'Shabbat', 'NUM1:1-1:19', 159, 50],
    ["B'midbar", 4, 'Shabbat Triennial year 2', 'NUM2:1-2:9', 47, 1],
    ["B'midbar", 6, 'Shabbat Triennial year 3', 'NUM3:14-3:20', 58, 0],
    ['Nasso', 4, 'Shabbat Triennial year 2', 'NUM5:11-5:15', 48, 42],
    ['Nasso', 6, 'Shabbat Triennial year 3', 'NUM7:1-7:11', 89, 87],
    ["B'ha'alotcha", 0, 'Shabbat', 'NUM8:1-8:14', 136, 89],
    ["B'ha'alotcha", 4, 'Shabbat Triennial year 2', 'NUM9:15-9:18', 43, 22],
    ["B'ha'alotcha", 6, 'Shabbat Triennial year 3', 'NUM10:35-11:9', 53, 26],
    ["Sh'lach", 0, 'Shabbat', 'NUM13:1-13:20', 119, 35],
    ["Sh'lach", 4, 'Shabbat Triennial year 2', 'NUM14:8-14:10', 45, 0],
    ["Sh'lach", 6, 'Shabbat Triennial year 3', 'NUM15:8-15:10', 34, 0],
    ['Korach', 0, 'Shabbat', 'NUM16:1-16:13', 95, 47],
    ['Korach', 4, 'Shabbat Triennial year 2', 'NUM16:20-16:27', 40, 29],
    ['Korach', 6, 'Shabbat Triennial year 3', 'NUM17:25-18:7', 36, 0],
    ['Chukkat', 6, 'Shabbat Triennial year 1', 'NUM19:1-19:6', 35, 34]] as const;
  it('the seventeen captures: each line whole in Binder, by capture', () => {
    expect(CAPTURED.length).toBe(17);
    for (const [row, i, name, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw], `${row}~${i}`).toEqual([name, first]);
      const b = badge(row, i, BND);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
    // red: a melody no plan phase targets and no capture covers whole: Spiro, none of the seventeen is whole (no verse) in it
    for (const [row, i] of CAPTURED) expect(whole(badge(row, i, SPIRO)), `${row}~${i}`).toBe(false);
  });
  it("in Binder on main's index before b211: none whole (B'midbar 50 of 159, Sh'lach 35 of 119, B'ha'alotcha 89 of 136, ...); now every verse", () => {
    for (const [row, i, , , m, before] of CAPTURED) {
      const k = i ? `${row}~${i}` : row;
      expect(index.readings[k], k).toMatchObject({ m });
      expect(before, k).toBeLessThan(m);
      expect(index.readings[k].s[BND], k).toBe(m);
    }
  });
  // a floor, not an equality: main's index before b211 (after b210) had 1037 of 1037 offered (763 by capture), catalogue 800,
  // 10914 verses, 965 entries whole in Binder, 1121 in Common Melody. Every b211 line was already whole by capture in Common Melody,
  // so the by-capture counts do not move.
  it('the front page count: 1037 of 1037 offered, at least 763 by capture (catalogue 800), 10914 verses (after b211)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(763);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(800);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Binder coverage (verify plan phase 3): index entries whole in Binder 965 -> 987 (+22, none lost: the seventeen and 5
  // date-specific Maftir entries: Chukkat~6~m5, K'doshim~10~m20, Korach ~0/~4/~6 ~m11); Common Melody 1121 unchanged
  it('at least 987 index entries are whole in Binder (965 before b211), and at least 1121 in Common Melody', () => {
    const n = (s: string) => Object.values(index.readings).filter((r) => r.m > 0 && r.s[s] === r.m).length;
    expect(n(BND)).toBeGreaterThanOrEqual(987);
    expect(n(CM)).toBeGreaterThanOrEqual(1121);
    for (const k of ['Chukkat~6~m5', "K'doshim~10~m20", 'Korach~0~m11', 'Korach~4~m11', 'Korach~6~m11']) {
      const r = index.readings[k];
      expect(r.m > 0 && r.s[BND] === r.m, k).toBe(true);
    }
  });
});

// reference b212: verify plan phase 3, seventeen Torah readings whole in "Ashkenazic - Binder" (speak-b212): Chukkat year 2 and Balak
// year 3 (In Israel); Pinchas years 1 and 2; Mattot (23-Jul-2022) year 3 and Masei (30-Jul-2022) "Weekday (Chabad)" (In Israel);
// D'varim years 1, 2 and 3; Va'etchanan Annual and years 1 and 2; Eikev Annual and years 1, 2 and 3; R'eh year 2
describe('the committed index on the b212 readings', () => {
  const BND = 'ashkenazic-binder', SPIRO = 'ashkenazic-spiro';
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style: string) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the seventeen catalogue lines captured, by option index (pinned to their names and first ranges: a positive control on the
  // referent), with their verse counts and their verses in Binder on main's index before b212
  const CAPTURED = [['Chukkat', 18, 'Shabbat Triennial year 2', 'NUM20:1-20:6', 39, 37],
    ['Balak', 25, 'Shabbat Triennial year 3', 'NUM23:27-23:30', 38, 35],
    ['Pinchas', 2, 'Shabbat Triennial year 1', 'NUM25:10-25:12', 60, 57],
    ['Pinchas', 4, 'Shabbat Triennial year 2', 'NUM26:52-26:56', 52, 49],
    ['Mattot', 7, 'Shabbat Triennial year 3', 'NUM30:2-30:6', 28, 25],
    ['Masei', 10, 'Weekday (Chabad)', 'NUM33:1-33:3', 53, 52],
    ["D'varim", 3, 'Shabbat Triennial year 1', 'DEU1:1-1:3', 47, 46],
    ["D'varim", 5, 'Shabbat Triennial year 2', 'DEU2:2-2:5', 29, 23],
    ["D'varim", 7, 'Shabbat Triennial year 3', 'DEU2:31-2:34', 29, 24],
    ["Va'etchanan", 0, 'Shabbat', 'DEU3:23-4:4', 122, 13],
    ["Va'etchanan", 4, 'Shabbat Triennial year 2', 'DEU5:1-5:18', 55, 0],
    ["Va'etchanan", 2, 'Shabbat Triennial year 1', 'DEU3:23-3:25', 74, 14],
    ['Eikev', 0, 'Shabbat', 'DEU7:12-8:10', 111, 23],
    ['Eikev', 2, 'Shabbat Triennial year 1', 'DEU7:12-7:16', 38, 23],
    ['Eikev', 4, 'Shabbat Triennial year 2', 'DEU9:4-9:10', 37, 0],
    ['Eikev', 6, 'Shabbat Triennial year 3', 'DEU10:12-10:15', 36, 0],
    ["R'eh", 4, 'Shabbat Triennial year 2', 'DEU12:29-13:1', 51, 47]] as const;
  it('the seventeen captures: each line whole in Binder, by capture', () => {
    expect(CAPTURED.length).toBe(17);
    for (const [row, i, name, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw], `${row}~${i}`).toEqual([name, first]);
      const b = badge(row, i, BND);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
    // red: a melody no plan phase targets: Spiro, none of the seventeen is whole in it
    for (const [row, i] of CAPTURED) expect(whole(badge(row, i, SPIRO)), `${row}~${i}`).toBe(false);
  });
  it("in Binder on main's index before b212: none whole (Va'etchanan 13 of 122, Eikev 23 of 111, Va'etchanan year 2 none, ...); now every verse", () => {
    for (const [row, i, , , m, before] of CAPTURED) {
      const k = i ? `${row}~${i}` : row;
      expect(index.readings[k], k).toMatchObject({ m });
      expect(before, k).toBeLessThan(m);
      expect(index.readings[k].s[BND], k).toBe(m);
    }
  });
  // Va'etchanan year 3 (Deu 5:1-7:11) is sung inside item 10 (its Revii to Shvii) and, to 6:25, item 11: whole in Binder (0 of 66
  // before), not by a capture of its own
  it("Va'etchanan year 3: whole in Binder by items 10 and 11's verses (0 of 66 before b212); not in Spiro", () => {
    const o = sedrot.find((x) => x.name === "Va'etchanan")!.options[6];
    expect([o.name, o.parts[0].raw]).toEqual(['Shabbat Triennial year 3', 'DEU5:1-5:18']);
    expect(index.readings["Va'etchanan~6"]).toMatchObject({ m: 66 });
    expect(index.readings["Va'etchanan~6"].s[BND]).toBe(66);
    expect(whole(badge("Va'etchanan", 6, BND))).toBe(true);
    expect(whole(badge("Va'etchanan", 6, SPIRO))).toBe(false);
  });
  // a floor, not an equality: main's index before b212 (after b211) had 1037 of 1037 offered (763 by capture), catalogue 800,
  // 10914 verses, 987 entries whole in Binder, 1121 in Common Melody. Every b212 line was already whole by capture in Common Melody,
  // so the by-capture counts do not move.
  it('the front page count: 1037 of 1037 offered, at least 763 by capture (catalogue 800), 10914 verses (after b212)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(763);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(800);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  // Binder coverage (verify plan phase 3): index entries whole in Binder 987 -> 1007 (+20, none lost: the seventeen, Va'etchanan~6,
  // and 2 date-specific Maftir entries: Chukkat~18~m5, R'eh~4~m10); Common Melody 1121 unchanged
  it('index entries whole in Binder: at least 1007 (987 before b212); Common Melody at least 1121', () => {
    const CM = 'ashkenazic-common-melody';
    const n = (s: string) => Object.values(index.readings).filter((r) => r.m > 0 && r.s[s] === r.m).length;
    expect(n(BND)).toBeGreaterThanOrEqual(1007);
    expect(n(CM)).toBeGreaterThanOrEqual(1121);
    for (const k of ["Va'etchanan~6", 'Chukkat~18~m5', "R'eh~4~m10"]) {
      const r = index.readings[k];
      expect(r.m > 0 && r.s[BND] === r.m, k).toBe(true);
    }
  });
});


// reference b213: verify plan phase 3, seventeen Torah readings whole in "Ashkenazic - Binder" (speak-b213): R'eh year 3; Shoftim, Ki
// Teitzei and Ki Tavo Annual and Triennial years; Nitzavim+Vayeilech year 3; Rosh Chodesh; Rosh Hashanah "Shabbat Rosh Hashanah Day
// 1-Standard Melody" and "Rosh Hashanah-Standard Melody (Reform Svc 2-B'reisheet)"; Yom Kippur "Minchah-Standard Melody - Some Sephardim"
describe('the committed index on the b213 readings', () => {
  const BND = 'ashkenazic-binder', SPIRO = 'ashkenazic-spiro';
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style: string) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the seventeen catalogue lines captured, by option index (pinned to their names and first ranges: a positive control on the
  // referent), with their verse counts and their verses in Binder on main's index before b213
  const CAPTURED = [["R'eh", 6, 'Shabbat Triennial year 3', 'DEU15:1-15:6', 40, 38],
    ['Shoftim', 0, 'Shabbat', 'DEU16:18-17:13', 97, 16],
    ['Shoftim', 2, 'Shabbat Triennial year 1', 'DEU16:18-16:20', 30, 17],
    ['Shoftim', 4, 'Shabbat Triennial year 2', 'DEU18:6-18:8', 30, 0],
    ['Shoftim', 6, 'Shabbat Triennial year 3', 'DEU19:14-19:21', 37, 0],
    ['Ki Teitzei', 0, 'Shabbat', 'DEU21:10-21:21', 110, 46],
    ['Ki Teitzei', 4, 'Shabbat Triennial year 2', 'DEU23:8-23:12', 32, 0],
    ['Ki Teitzei', 6, 'Shabbat Triennial year 3', 'DEU24:14-24:16', 28, 0],
    ['Ki Tavo', 0, 'Shabbat', 'DEU26:1-26:11', 122, 14],
    ['Ki Tavo', 2, 'Shabbat Triennial year 1', 'DEU26:1-26:3', 29, 14],
    ['Ki Tavo', 4, 'Shabbat Triennial year 2', 'DEU26:12-26:15', 40, 4],
    ['Ki Tavo', 6, 'Shabbat Triennial year 3', 'DEU27:11-28:3', 93, 0],
    ['Nitzavim+Vayeilech', 6, 'Shabbat Triennial year 3', 'DEU31:7-31:9', 24, 22],
    ['Rosh Chodesh', 0, 'Rosh Chodesh', 'NUM28:1-28:3', 15, 14],
    ['Rosh Hashanah', 3, 'Shabbat Rosh Hashanah Day 1-Standard Melody', 'GEN21:1-21:4', 40, 38],
    ['Rosh Hashanah', 5, "Rosh Hashanah-Standard Melody (Reform Svc 2-B'reisheet)", 'GEN1:1-1:8', 40, 39],
    ['Yom Kippur', 11, 'Minchah-Standard Melody - Some Sephardim', 'LEV18:1-18:5', 30, 28]] as const;
  it('the seventeen captures: each line whole in Binder, by capture', () => {
    expect(CAPTURED.length).toBe(17);
    for (const [row, i, name, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw], `${row}~${i}`).toEqual([name, first]);
      const b = badge(row, i, BND);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
    }
    // red: a melody no plan phase targets and no capture covers whole: Spiro, none of the seventeen is whole in it
    for (const [row, i] of CAPTURED) expect(whole(badge(row, i, SPIRO)), `${row}~${i}`).toBe(false);
  });
  it("in Binder on main's index before b213: none whole (Shoftim 16 of 97, Ki Teitzei 46 of 110, Ki Tavo 14 of 122, ...); now every verse", () => {
    for (const [row, i, , , m, before] of CAPTURED) {
      const k = i ? `${row}~${i}` : row;
      expect(index.readings[k], k).toMatchObject({ m });
      expect(before, k).toBeLessThan(m);
      expect(index.readings[k].s[BND], k).toBe(m);
    }
  });
  // a floor, not an equality: main's index before b213 (after b211; the same after b212) had 1037 of 1037 offered (763 by capture), catalogue 800,
  // 10914 verses, 987 entries whole in Binder, 1121 in Common Melody. Yom Kippur~10 and ~11 (Minchah, Lev 18) were whole in Common
  // Melody and Idelsohn verse by verse only; b213-17 makes them whole by capture (in Binder): by capture 763 -> 764, catalogue 800 -> 801
  it('the front page count: 1037 of 1037 offered, at least 764 by capture (catalogue 801), 10914 verses (after b213)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(764);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(801);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
    for (const k of ['Yom Kippur~10', 'Yom Kippur~11']) expect(index.readings[k].s[BND], k).toBe(index.readings[k].m);
  });
  // Binder coverage (verify plan phase 3): index entries whole in Binder 987 -> 1030 on b211's index (+43, none lost: the seventeen and 26
  // date-specific Maftir entries: R'eh~6~m10 (Shabbat Rosh Chodesh, NUM28:9-15) and twenty-five Shabbat Zachor ones (DEU25:17-19,
  // b213-6/8's Maftir): T'rumah ~m21 (ten), T'tzaveh ~m11 (four), Tzav ~m12 (four), Vayikra ~m15 (seven)); Common Melody 1121 unchanged.
  // Merged on main after b212 (1007 there): 1007 -> 1050, the same +43, none lost
  it('at least 1050 index entries are whole in Binder (1007 on main after b212), and at least 1121 in Common Melody', () => {
    const n = (s: string) => Object.values(index.readings).filter((r) => r.m > 0 && r.s[s] === r.m).length;
    expect(n(BND)).toBeGreaterThanOrEqual(1050);
    expect(n(CM)).toBeGreaterThanOrEqual(1121);
    for (const k of ["R'eh~6~m10", "T'rumah~0~m21", "T'tzaveh~0~m11", 'Tzav~0~m12', 'Vayikra~0~m15']) {
      const r = index.readings[k];
      expect(r.m > 0 && r.s[BND] === r.m, k).toBe(true);
    }
  });
});

// reference b214: verify plan phase 3 (speak-b214): sixteen readings whole in "Ashkenazic - Binder": Sh'mini Atzeret 2028 "Weekday -
// Diaspora - Most communities (RA opt 2)", Simchat Torah "Some Sephardim", Chanukah "Day 1 Weekday", Purim, Pesach "Israel - Intermed.
// Day 1", Tisha B'Av "Shacharit"; the haftarot of B'reisheet (two), Lech L'cha, Vayeira (two), Tol'dot, Vayishlach (two), Vayeishev,
// Mikeitz. Item 1 (Yom Kippur "Minchah-Standard Melody (Alt. Mishk. Hanefesh)") is the deliberate known diff (E44): not whole.
describe('the committed index on the b214 readings', () => {
  const BND = 'ashkenazic-binder', SPIRO = 'ashkenazic-spiro', WEIS = 'ashkenazic-weisberg';
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style: string) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the sixteen catalogue lines captured byte for byte, by option index (pinned to their names and first ranges: a positive control
  // on the referent), with their verse counts, their verses in Binder on main's index before b214, and the red melody (one no plan
  // phase targets where the line is not whole: Spiro, but Weisberg for Vayeishev's haftarah, whole in Spiro already)
  const CAPTURED = [["Sh'mini Atzeret", 0, 'Weekday - Diaspora - Most communities (RA opt 2)', 'DEU14:22-15:23', 54, 52, SPIRO],
    ['Simchat Torah', 1, 'Some Sephardim', 'DEU33:1-33:7', 81, 79, SPIRO],
    ['Chanukah', 0, 'Day 1 Weekday', 'NUM7:1-7:11', 17, 16, SPIRO],
    ['Purim', 0, 'Purim', 'EXO17:8-17:10', 9, 7, SPIRO],
    ['Pesach', 17, 'Israel - Intermed. Day 1', 'LEV22:26-23:8', 59, 57, SPIRO],
    ["Tisha B'Av", 0, "Tisha B'Av - Shacharit", 'DEU4:25-4:29', 16, 14, SPIRO],
    ["B'reisheet", 11, 'Most Ashkenazim', 'ISA42:5-43:10', 31, 0, SPIRO],
    ["B'reisheet", 12, 'Sephardim, Chabad and Frankfurt a.M.', 'ISA42:5-42:21', 17, 0, SPIRO],
    ["Lech L'cha", 10, 'Haftarah', 'ISA40:27-41:16', 21, 0, SPIRO],
    ['Vayeira', 10, 'Most Ashkenazim', '2KI4:1-4:37', 37, 0, SPIRO],
    ['Vayeira', 11, 'Sephardim and Frankfurt a.M.', '2KI4:1-4:23', 23, 0, SPIRO],
    ["Tol'dot", 10, 'Haftarah', 'MAL1:1-2:7', 21, 0, SPIRO],
    ['Vayishlach', 10, '(Obadiah 1:1-1:21)', 'OBA1:1-1:21', 21, 0, SPIRO],
    ['Vayishlach', 11, '(Hosea 11:7-12:12-some Ashkenazim)', 'HOS11:7-12:12', 17, 16, SPIRO],
    ['Vayeishev', 10, 'Haftarah', 'AMO2:6-3:8', 19, 0, WEIS],
    ['Mikeitz', 8, 'Haftarah', '1KI3:15-4:1', 15, 0, SPIRO]] as const;
  it('the sixteen captures: each line whole in Binder, by capture', () => {
    expect(CAPTURED.length).toBe(16);
    for (const [row, i, name, first, , , red] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw], `${row}~${i}`).toEqual([name, first]);
      const b = badge(row, i, BND);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
      // red: a melody no plan phase targets
      expect(whole(badge(row, i, red)), `${row}~${i} in ${red}`).toBe(false);
    }
  });
  it("in Binder on main's index before b214: none whole (the ten haftarot 0 or 16 verses, the holiday lines one or two short); now every verse", () => {
    for (const [row, i, , , m, before] of CAPTURED) {
      const k = i ? `${row}~${i}` : row;
      expect(index.readings[k], k).toMatchObject({ m });
      expect(before, k).toBeLessThan(m);
      expect(index.readings[k].s[BND], k).toBe(m);
    }
  });
  // item 1: the original sings Gen 50:22-26 twice (its malformed Sheini, E44); ours sings the reading once, so the golden is not
  // our call and the line stayed short of whole in Binder (12 of 13: Gen 50:21 unwitnessed), as b143-7 left it in Common Melody.
  // Reference b217-16 then captured Gen 50:21 alone (custom Rishon) in Binder: the line is whole in Binder by its verses' witnesses, not
  // by b214-1. Reference b218-1 then captured Gen 50:21 alone in Common Melody: whole there too since, by the verse witnesses, not by
  // b143-7; still not whole in Spiro (no plan phase targets it)
  it('Yom Kippur "Minchah-Standard Melody (Alt. Mishk. Hanefesh)" (the known diff, E44): whole in Binder since b217-16 and in Common Melody since b218-1, not in Spiro', () => {
    const o = sedrot.find((x) => x.name === 'Yom Kippur')!.options[16];
    expect([o.name, o.parts[1].raw]).toEqual(['Minchah-Standard Melody (Alt. Mishk. Hanefesh)', 'GEN50:18-GEN50:21']);
    expect(index.readings['Yom Kippur~16']).toMatchObject({ m: 13 });
    expect(whole(badge('Yom Kippur', 16, BND))).toBe(true);
    expect(index.ranges?.['Torah|ashkenazic-binder']?.['GEN50:21-50:21']).toBe('all');
    expect(whole(badge('Yom Kippur', 16, 'ashkenazic-common-melody'))).toBe(true);
    expect(index.ranges?.['Torah|ashkenazic-common-melody']?.['GEN50:21-50:21']).toBe('all');
    expect(whole(badge('Yom Kippur', 16, 'ashkenazic-spiro'))).toBe(false);
  });
  // a floor, not an equality: main's index before b214 (after b213) had 1037 of 1037 offered (764 by capture), catalogue 801,
  // 10914 verses, 1050 entries whole in Binder, 1121 in Common Melody. Every b214 line was already whole by capture in Common
  // Melody, so the by-capture counts do not move.
  it('the front page count: 1037 of 1037 offered, at least 764 by capture (catalogue 801), 10914 verses (after b214)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(764);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(801);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  it('index entries whole in Binder: at least 1066 (1050 before b214, after b213: +16, the sixteen lines, none lost); Common Melody at least 1121', () => {
    const CM = 'ashkenazic-common-melody';
    const n = (s: string) => Object.values(index.readings).filter((r) => r.m > 0 && r.s[s] === r.m).length;
    expect(n(BND)).toBeGreaterThanOrEqual(1066);
    expect(n(CM)).toBeGreaterThanOrEqual(1121);
  });
});

// reference b215: verify plan phase 3 (speak-b215): seventeen haftarot of Exodus and Leviticus whole in "Ashkenazic - Binder": Vayigash,
// Vaychi, Sh'mot (Ashkenazim), Va'eira, Bo, Yitro (two), Mishpatim, T'rumah, T'tzaveh, Vayakhel (Sephardim and Chabad), Vayikra,
// Sh'mini (two), Tazria, K'doshim (Some Ashkenazim, EZE22:1-19), Emor. All seventeen byte for byte.
describe('the committed index on the b215 readings', () => {
  const BND = 'ashkenazic-binder', SPIRO = 'ashkenazic-spiro';
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style: string) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  // the seventeen catalogue lines captured byte for byte, by option index (pinned to their names and first ranges: a positive control
  // on the referent), with their verse counts and their verses in Binder on main's index before b215; the red melody is Spiro (no
  // plan phase targets it; none of the seventeen has a verse there)
  const CAPTURED = [['Vayigash', 10, 'Haftarah', 'EZE37:15-37:28', 14, 2], ['Vaychi', 10, 'Haftarah', '1KI2:1-2:12', 12, 0],
    ["Sh'mot", 10, 'Ashkenazim', 'ISA27:6-28:13', 23, 0], ["Va'eira", 10, 'Haftarah', 'EZE28:25-29:21', 23, 0], ['Bo', 10, 'Haftarah', 'JER46:13-46:28', 16, 0],
    ['Yitro', 10, 'Most Ashkenazim', 'ISA6:1-7:6', 21, 0], ['Yitro', 11, 'Sephardim and Chabad', 'ISA6:1-6:13', 13, 0],
    ['Mishpatim', 14, 'Haftarah', 'JER34:8-34:22', 17, 0], ["T'rumah", 16, 'Haftarah', '1KI5:26-6:13', 20, 0], ["T'tzaveh", 10, 'Haftarah', 'EZE43:10-43:27', 18, 0],
    ['Vayakhel', 24, 'Sephardim and Chabad', '1KI7:13-7:26', 14, 0], ['Vayikra', 14, 'Haftarah', 'ISA43:21-44:23', 31, 0],
    ["Sh'mini", 10, 'Most Ashkenazim', '2SA6:1-7:17', 40, 0], ["Sh'mini", 11, 'Chabad and Sephardim', '2SA6:1-6:19', 19, 0],
    ['Tazria', 20, 'Haftarah', '2KI4:42-5:19', 22, 0], ["K'doshim", 15, 'Some Ashkenazim (EZE22:1-19)', 'EZE22:1-22:19', 19, 15],
    ['Emor', 10, 'Haftarah', 'EZE44:15-44:31', 17, 0]] as const;
  it('the seventeen captures: each line whole in Binder, by capture; not whole in Spiro', () => {
    expect(CAPTURED.length).toBe(17);
    for (const [row, i, name, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw], `${row}~${i}`).toEqual([name, first]);
      const b = badge(row, i, BND);
      expect(whole(b), `${row}~${i}`).toBe(true);
      expect(b, `${row}~${i}`).toMatchObject({ level: 'verified', by: 'capture' });
      expect(whole(badge(row, i, SPIRO)), `${row}~${i} in Spiro`).toBe(false);
    }
  });
  it("in Binder on main's index before b215: none whole (Vayigash 2 of 14, K'doshim~15 15 of 19, the rest 0); now every verse", () => {
    for (const [row, i, , , m, before] of CAPTURED) {
      const k = `${row}~${i}`;
      expect(index.readings[k], k).toMatchObject({ m });
      expect(before, k).toBeLessThan(m);
      expect(index.readings[k].s[BND], k).toBe(m);
    }
  });
  // a floor, not an equality: main's index before b215 (after b214) had 1037 of 1037 offered (764 by capture), catalogue 801,
  // 10914 verses, 1066 entries whole in Binder, 1121 in Common Melody. Every b215 line was already whole by capture in Common
  // Melody, so the by-capture counts do not move.
  it('the front page count: 1037 of 1037 offered, at least 764 by capture (catalogue 801), 10914 verses (after b215)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(764);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(801);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  it('index entries whole in Binder: at least 1083 (1066 before b215, after b214: +17, the seventeen lines, none lost); Common Melody at least 1121', () => {
    const CM = 'ashkenazic-common-melody';
    const n = (s: string) => Object.values(index.readings).filter((r) => r.m > 0 && r.s[s] === r.m).length;
    expect(n(BND)).toBeGreaterThanOrEqual(1083);
    expect(n(CM)).toBeGreaterThanOrEqual(1121);
  });
});

// reference b216: verify plan phase 3 (speak-b216): seventeen haftarot of Numbers, Deuteronomy and Rosh Hashanah whole in "Ashkenazic -
// Binder": B'har (two), B'midbar, Nasso, Sh'lach, Korach, Chukkat, Pinchas (Before 17th of Tammuz, In Israel), D'varim (Eichah melody and
// standard), Va'etchanan, Eikev, Shoftim, Ki Tavo, Rosh Hashanah (Day 1, its Nehemiah alternative, Day 2). All seventeen byte for byte.
describe('the committed index on the b216 readings', () => {
  const BND = 'ashkenazic-binder', SPIRO = 'ashkenazic-spiro', WEIS = 'ashkenazic-weisberg';
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style: string) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  const key = (row: string, i: number) => (i === 0 ? row : `${row}~${i}`);
  // the seventeen catalogue lines captured byte for byte, by option index (pinned to their names and first ranges: a positive control
  // on the referent), with their verse counts; on main's index before b216 none had a verse in Binder. The red melody is Spiro (no
  // plan phase targets it; none of the seventeen has a verse there) but for Chukkat's haftarah, whole in Spiro by its own captures:
  // Weisberg (0 of 33)
  const CAPTURED = [["B'har", 14, 'Most Ashkenazim and Sephardim', 'JER32:6-32:27', 22], ["B'har", 15, 'Chabad', 'JER32:6-32:22', 17],
    ["B'midbar", 11, 'Haftarah', 'HOS2:1-2:22', 22], ['Nasso', 11, 'Haftarah', 'JUD13:2-13:25', 24], ["Sh'lach", 10, 'Haftarah', 'JOS2:1-2:24', 24],
    ['Korach', 10, 'Haftarah', '1SA11:14-12:22', 24], ['Chukkat', 0, 'Haftarah', 'JUD11:1-11:33', 33],
    ['Pinchas', 11, 'Before 17th of Tammuz', '1KI18:46-19:21', 22], ["D'varim", 11, 'Haftarah - Eichah Melody', 'ISA1:1-1:27', 27],
    ["D'varim", 12, 'Haftarah - Standard melody', 'ISA1:1-1:27', 27], ["Va'etchanan", 10, 'Haftarah', 'ISA40:1-40:26', 26],
    ['Eikev', 10, 'Haftarah', 'ISA49:14-51:3', 27], ['Shoftim', 10, 'Haftarah', 'ISA51:12-52:12', 24], ['Ki Tavo', 10, 'Haftarah', 'ISA60:1-60:22', 22],
    ['Rosh Hashanah', 12, 'Haftarah Rosh Hashanah Day 1', '1SA1:1-2:10', 38], ['Rosh Hashanah', 13, 'Haftarah Rosh Hashanah Day 1 (Alt: Nehemiah 7:72)', 'NEH7:72-8:3', 6],
    ['Rosh Hashanah', 14, 'Haftarah Rosh Hashanah Day 2', 'JER31:1-31:19', 19]] as const;
  it('the seventeen captures: each line whole in Binder, by capture; not whole in Spiro (Chukkat: Weisberg)', () => {
    expect(CAPTURED.length).toBe(17);
    for (const [row, i, name, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name, o.parts[0].raw], key(row, i)).toEqual([name, first]);
      const b = badge(row, i, BND);
      expect(whole(b), key(row, i)).toBe(true);
      expect(b, key(row, i)).toMatchObject({ level: 'verified', by: 'capture' });
      expect(whole(badge(row, i, row === 'Chukkat' ? WEIS : SPIRO)), `${key(row, i)} red`).toBe(false);
    }
    // positive control on the Chukkat exception: it is whole in Spiro
    expect(whole(badge('Chukkat', 0, SPIRO))).toBe(true);
  });
  it("in Binder on main's index before b216: none had a verse; now every verse", () => {
    for (const [row, i, , , m] of CAPTURED) {
      const k = key(row, i);
      expect(index.readings[k], k).toMatchObject({ m });
      expect(index.readings[k].s[BND], k).toBe(m);
    }
  });
  // a floor, not an equality: main's index before b216 (after b215) had 1037 of 1037 offered (764 by capture), catalogue 801,
  // 10914 verses, 1083 entries whole in Binder, 1121 in Common Melody. Every b216 line was already whole by capture in Common
  // Melody, so the by-capture counts do not move.
  it('the front page count: 1037 of 1037 offered, at least 764 by capture (catalogue 801), 10914 verses (after b216)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(764);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(801);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  it('index entries whole in Binder: at least 1100 (1083 before b216, after b215: +17, the seventeen lines, none lost); Common Melody at least 1121', () => {
    const CM = 'ashkenazic-common-melody';
    const n = (s: string) => Object.values(index.readings).filter((r) => r.m > 0 && r.s[s] === r.m).length;
    expect(n(BND)).toBeGreaterThanOrEqual(1100);
    expect(n(CM)).toBeGreaterThanOrEqual(1121);
  });
});

// reference b217: verify plan phase 3, the last Binder batch (speak-b217): twelve festival haftarot whole in "Ashkenazic - Binder" (Rosh
// Hashanah's Isaiah 55 alternative, Sukkot Day 1 and Shabbat Chol Hamoed, Sh'mini Atzeret's two Diaspora lines, Pesach Days 1, 2 and 8,
// Shavuot Days 1 and 2, Tisha B'Av Shacharit's Standard and Eichah lines) and four custom Torah ranges in Binder (GEN1:3, EXO23:25-26,
// LEV5:10-11, GEN50:21), each the one verse or two a catalogue line lacked in Binder. All sixteen byte for byte.
describe('the committed index on the b217 readings', () => {
  const BND = 'ashkenazic-binder', SPIRO = 'ashkenazic-spiro', CM = 'ashkenazic-common-melody';
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style: string) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  const key = (row: string, i: number) => (i === 0 ? row : `${row}~${i}`);
  // the twelve haftarah lines captured byte for byte, by option index (pinned to their names and first ranges: a positive control on
  // the referent), with their verse counts and their Binder verses on main's index before b217 (Rosh Hashanah's 55:6-12 by b197-1,
  // Tisha B'Av's 9:22-23 by b206-17). The red melody is Spiro (no plan phase targets it; none of the twelve has a verse there)
  const CAPTURED = [['Rosh Hashanah', 15, 'Haftarah: Haftarh Rosh Hashanah Day 2 (Alt: Isaiah 55:6)', 'ISA55:6-55:13', 8, 7],
    ['Sukkot', 30, 'Haftarah: Sukkot Day 1', 'ZEC14:1-14:21', 21, 0], ['Sukkot', 32, 'Haftarah: Sukkot Shabbat Chol Hamoed', 'EZE38:18-39:16', 22, 0],
    ["Sh'mini Atzeret", 7, "Haftarah: Haftarat Sh'mini Atzeret-Diaspora: Most Ashkenazim", '1KI8:54-9:1', 14, 0],
    ["Sh'mini Atzeret", 8, "Haftarah: Haftarat Sh'mini Atzeret-Diaspora: Sephardim and Chabad", '1KI8:54-8:66', 13, 0],
    ['Pesach', 28, 'Haftarah: Pesach Day 1', 'JOS3:5-3:7', 19, 0], ['Pesach', 29, 'Haftarah: Pesach Day 2', '2KI23:1-23:9', 14, 0],
    ['Pesach', 36, 'Haftarah: Pesach Day 8', 'ISA10:32-12:6', 25, 0], ['Shavuot', 6, 'Haftarah Day 1', 'EZE1:1-1:28', 29, 0],
    ['Shavuot', 7, 'Haftarah Day 2', 'HAB2:20-2:20', 20, 0], ["Tisha B'Av", 2, "Haftarah: Haftarat Tisha B'Av-Shacharit-Standard Melody", 'JER8:13-9:23', 34, 2],
    ["Tisha B'Av", 3, "Haftarah: Haftarat Tisha B'Av-Shacharit-Eichah Melody", 'JER8:13-9:23', 34, 2]] as const;
  // the four lines the custom ranges complete in Binder (each one verse short on main's index): [row, option, name, verses, Binder before].
  // Yom Kippur~16 (E44) is whole in Common Melody too since reference b218-1 (the b218 block); here only its Binder credit is pinned
  const COMPLETED = [['Demo - Torah', 0, "Demo - B'reisheet", 3, 2], ['Mishpatim', 1, 'Shabbat', 125, 124], ['Vayikra', 1, 'Shabbat', 118, 117],
    ['Yom Kippur', 16, 'Minchah-Standard Melody (Alt. Mishk. Hanefesh)', 13, 12]] as const;
  it('the twelve captures: each line whole in Binder, by capture; not whole in Spiro', () => {
    expect(CAPTURED.length).toBe(12);
    for (const [row, i, name, first] of CAPTURED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect([o.name.trim(), o.parts[0].raw], key(row, i)).toEqual([name.replace(/^Haftarah: /, ''), first]);
      const b = badge(row, i, BND);
      expect(whole(b), key(row, i)).toBe(true);
      expect(b, key(row, i)).toMatchObject({ level: 'verified', by: 'capture' });
      expect(whole(badge(row, i, SPIRO)), `${key(row, i)} red`).toBe(false);
    }
  });
  it("in Binder on main's index before b217: short (0 verses but Rosh Hashanah's 7 and Tisha B'Av's 2); now every verse", () => {
    for (const [row, i, , , m, before] of CAPTURED) {
      const k = key(row, i);
      expect(index.readings[k], k).toMatchObject({ m });
      expect(before, k).toBeLessThan(m);
      expect(index.readings[k].s[BND], k).toBe(m);
    }
  });
  it("the custom ranges: captured whole in Binder, each completing a line one verse short (Demo B'reisheet, Mishpatim and Vayikra \"Shabbat\", Yom Kippur's E44 line)", () => {
    for (const r of ['GEN1:3-1:3', 'EXO23:25-23:26', 'LEV5:10-5:11', 'GEN50:21-50:21']) expect(index.ranges?.[`Torah|${BND}`]?.[r], r).toBe('all');
    // red: a range one verse wider is not captured in Binder
    expect(index.ranges?.[`Torah|${BND}`]?.['EXO23:24-23:26']).toBeUndefined();
    for (const [row, i, name, m, before] of COMPLETED) {
      const o = sedrot.find((x) => x.name === row)!.options[i];
      expect(o.name.trim(), key(row, i)).toBe(name);
      expect(index.readings[key(row, i)], key(row, i)).toMatchObject({ m });
      expect(before + 1, key(row, i)).toBe(m);
      expect(index.readings[key(row, i)].s[BND], key(row, i)).toBe(m);
      expect(whole(badge(row, i, BND)), key(row, i)).toBe(true);
      expect(whole(badge(row, i, SPIRO)), `${key(row, i)} red`).toBe(false);
    }
  });
  // a floor, not an equality: main's index before b217 (after b216) had 1037 of 1037 offered (764 by capture), catalogue 801,
  // 10914 verses, 1100 entries whole in Binder, 1121 in Common Melody
  it('the front page count: 1037 of 1037 offered, at least 766 by capture (catalogue 803), 10914 verses (after b217)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(766);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(803);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  it('index entries whole in Binder: at least 1122 (1100 before b217, after b216: +22, none lost); Common Melody at least 1121', () => {
    const n = (s: string) => Object.values(index.readings).filter((r) => r.m > 0 && r.s[s] === r.m).length;
    expect(n(BND)).toBeGreaterThanOrEqual(1122);
    expect(n(CM)).toBeGreaterThanOrEqual(1121);
  });
});

// reference b218: the last reachable Common Melody reading (speak-b218): a custom Torah reading, Rishon = GEN50:21 alone, in "Ashkenazic -
// Common Melody", byte for byte. With it Yom Kippur "Minchah-Standard Melody (Alt. Mishk. Hanefesh)" (E44, sung once by us) has a
// byte-exact Common Melody witness for every verse, so the index counts it whole there (13 of 13, was 12), as b217-16 did in Binder.
describe('the committed index on the b218 readings', () => {
  const BND = 'ashkenazic-binder', SPIRO = 'ashkenazic-spiro', CM = 'ashkenazic-common-melody';
  const whole = (b: { n: number; m: number }) => b.n === b.m && b.m > 0;
  const badge = (row: string, i: number, style: string) => {
    const r = sedrot.find((x) => x.name === row)!;
    return badgeFor(index, encodeReadingId({ kind: 'catalog', reading: row, optionIdx: i }), optionRows(r.options[i]), style);
  };
  it('the custom range GEN50:21 is captured whole in Common Melody; a range one verse wider is not', () => {
    expect(index.ranges?.[`Torah|${CM}`]?.['GEN50:21-50:21']).toBe('all');
    expect(index.ranges?.[`Torah|${CM}`]?.['GEN50:20-50:21']).toBeUndefined();
    expect(index.ranges?.[`Torah|${SPIRO}`]?.['GEN50:21-50:21']).toBeUndefined();
  });
  it('Yom Kippur~16 (E44): every verse in Common Melody (13 of 13; 12 on main before b218), whole in Binder too, not whole in Spiro', () => {
    const o = sedrot.find((x) => x.name === 'Yom Kippur')!.options[16];
    expect(o.name.trim()).toBe('Minchah-Standard Melody (Alt. Mishk. Hanefesh)');
    expect(index.readings['Yom Kippur~16']).toMatchObject({ m: 13 });
    expect(index.readings['Yom Kippur~16'].s[CM]).toBe(13);
    expect(whole(badge('Yom Kippur', 16, CM))).toBe(true);
    expect(badge('Yom Kippur', 16, CM)).toMatchObject({ level: 'verified' });
    expect(whole(badge('Yom Kippur', 16, BND))).toBe(true);
    expect(whole(badge('Yom Kippur', 16, SPIRO))).toBe(false);
  });
  // a floor, not an equality: main's index before b218 (after b217) had 1037 of 1037 offered (766 by capture), catalogue 803,
  // 10914 verses, 1122 entries whole in Binder, 1121 in Common Melody. Yom Kippur~16 was already Verified by capture on the front page
  // (whole in Binder and in Moroccan (Idelsohn)), so the front-page counts do not move.
  it('the front page count: 1037 of 1037 offered, at least 766 by capture (catalogue 803), 10914 verses (after b218)', () => {
    const st = index.stats!;
    expect([st.verified, st.total]).toEqual([1037, 1037]);
    expect(st.byCapture).toBeGreaterThanOrEqual(766);
    expect(st.catalogue!.byCapture).toBeGreaterThanOrEqual(803);
    expect(st.verses).toBeGreaterThanOrEqual(10914);
  });
  it('index entries whole in Common Melody: at least 1122 (1121 before b218, after b217: +1, Yom Kippur~16, none lost); Binder at least 1122', () => {
    const n = (s: string) => Object.values(index.readings).filter((r) => r.m > 0 && r.s[s] === r.m).length;
    expect(n(CM)).toBeGreaterThanOrEqual(1122);
    expect(n(BND)).toBeGreaterThanOrEqual(1122);
  });
});
