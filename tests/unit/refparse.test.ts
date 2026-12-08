// The go-to box's reference parser (tt-ri6s.14, owner request) against the real text and catalogue.
import { readData } from '../helpers/data';
import { parseReadings } from '../../src/core/readings';
import { parseSedrot } from '../../src/core/catalog/sedrot';
import { BOOK_CODES } from '../../src/core/catalog/range';
import { MT_VERSES, ENG_TO_MT } from '../../src/core/versification';
import { REF_BOOKS, bookKeys, refBook } from '../../src/core/refbooks';
import { findBooks, hebrewNumeral, lookupReference, parseReference, skeleton, type Candidate } from '../../src/mobile/refparse';
import { decodeReadingId } from '../../src/mobile/profile';
import { openRef } from '../../src/mobile/reading';

const db = parseReadings(readData('readings.jsonl'));
const catalog = parseSedrot(readData('encodings/sedrot.xml'));
const ctx = { catalog, db };
const key = (c: Candidate) => `${c.kind}:${c.id}`;

/** first: the best candidate; has: also offered (any place); none: no candidate at all; note / problem: what the lookup
 *  says about how it read the text / why nothing fits; noNote: read as written (MT), no Christian mapping. */
type Want = { first?: string; has?: string[]; not?: string[]; none?: true; note?: string; noNote?: true; problem?: RegExp };

const TABLE: Array<[string, Want]> = [
  // English, the usual forms
  ['Gen 1:1', { first: "reading:B'reisheet", has: ['range:GEN.1.1-1.1'] }],
  ['genesis 1', { first: "reading:B'reisheet", has: ['range:GEN.1.1-1.31'] }],
  ['Gn 1.1-5', { first: "reading:B'reisheet~2", has: ['range:GEN.1.1-1.5'] }],
  // the whole of an option (triennial year 1) before a tab of one (the annual Rishon)
  ['Gen 1:1-2:3', { first: "reading:B'reisheet~2", has: ['range:GEN.1.1-2.3'] }],
  ['Gen 1:1–2:3', { has: ['range:GEN.1.1-2.3'] }],
  ['GEN 1 : 1 - 2 : 3', { has: ['range:GEN.1.1-2.3'] }],
  ['gen 1:1 to 2:3', { has: ['range:GEN.1.1-2.3'] }],
  ['Gen. 1.1', { has: ['range:GEN.1.1-1.1'] }],
  ['Gen 1, 1', { has: ['range:GEN.1.1-1.1'] }],
  ['Gen 1-3', { has: ['range:GEN.1.1-3.24'] }],
  ['Exodus 12:1-20', { first: 'reading:Bo', has: ['range:EXO.12.1-12.20'] }],
  ['Exodus 20', { has: ['range:EXO.20.1-20.23'] }],
  // numbered books, every style
  ['1 Kings 7:40', { has: ['range:1KI.7.40-7.40'] }],
  ['1 Kgs 7:40', { has: ['range:1KI.7.40-7.40'] }],
  ['I Kings 7:40', { has: ['range:1KI.7.40-7.40'] }],
  ['1Ki 7:40', { has: ['range:1KI.7.40-7.40'] }],
  ['First Kings 7:40', { has: ['range:1KI.7.40-7.40'] }],
  ['Kings I 7:40', { has: ['range:1KI.7.40-7.40'] }],
  ['Melachim Alef 7:40', { has: ['range:1KI.7.40-7.40'] }],
  ['1 Kgs 7:40-50', { first: 'reading:Mikeitz~24', has: ['range:1KI.7.40-7.50'] }],
  ['Shmuel Bet 6:1', { has: ['range:2SA.6.1-6.1'] }],
  ['II Sam 6:1', { has: ['range:2SA.6.1-6.1'] }],
  ['Melachim Bet 4:1', { has: ['range:2KI.4.1-4.1'] }],
  // Psalms: the catalogue's chapter reading (a Psalms range does not open as a custom reading)
  ['Ps 23', { first: 'reading:Tehillim by Chapter~22', not: ['range:PSA.23.1-23.6'] }],
  ['Psalm 23', { first: 'reading:Tehillim by Chapter~22' }],
  ['Psalms 23', { first: 'reading:Tehillim by Chapter~22' }],
  ['Tehillim 23', { first: 'reading:Tehillim by Chapter~22' }],
  ['תהלים כג', { first: 'reading:Tehillim by Chapter~22' }],
  // Megillot
  ['Song of Songs 2', { has: ['range:SOS.2.1-2.17'] }],
  ['Song of Solomon 2', { has: ['range:SOS.2.1-2.17'] }],
  ['Canticles 2', { has: ['range:SOS.2.1-2.17'] }],
  ['Shir HaShirim 2:8', { has: ['range:SOS.2.8-2.8'] }],
  ['Shir HaShirim', { first: 'reading:Megillat Shir HaShirim (Song of Songs)', has: ['range:SOS.1.1-1.17'] }],
  ['Koheles', { first: 'reading:Megillat Kohelet (Ecclesiastes)' }],
  ['Ecclesiastes 3', { has: ['range:QOH.3.1-3.22'] }],
  ['Eccl 3', { has: ['range:QOH.3.1-3.22'] }],
  ['Qohelet 3', { has: ['range:QOH.3.1-3.22'] }],
  ['Eichah 1', { has: ['range:LAM.1.1-1.22'] }],
  ['Lamentations 3:1–66', { has: ['range:LAM.3.1-3.66'] }],
  // transliterated Hebrew book names
  ['Bereishis 1:1', { has: ['range:GEN.1.1-1.1'] }],
  ["B'reisheet 1:1", { has: ['range:GEN.1.1-1.1'] }],
  ['Bereshit 1:1', { has: ['range:GEN.1.1-1.1'] }],
  ['Shemot 3', { has: ['range:EXO.3.1-3.22'] }],
  ['Vayikra 1', { has: ['range:LEV.1.1-1.17'] }],
  ['Bamidbar 1', { has: ['range:NUM.1.1-1.54'] }],
  ['Devarim 1:1', { has: ['range:DEU.1.1-1.1'] }],
  ['Yehoshua 1:1', { has: ['range:JOS.1.1-1.1'] }],
  ['Shoftim 5', { has: ['range:JUD.5.1-5.31'] }],
  ['Yeshayahu 40:1', { has: ['range:ISA.40.1-40.1'] }],
  ['Yirmiyahu 1:1', { has: ['range:JER.1.1-1.1'] }],
  ['Yonah 2', { has: ['range:JON.2.1-2.11'] }],
  // Hebrew script, Hebrew-letter numerals, niqqud
  ['בראשית א:א', { has: ['range:GEN.1.1-1.1'] }],
  ['בְּרֵאשִׁית א:א', { has: ['range:GEN.1.1-1.1'] }],
  ['שמות יב:א-כ', { has: ['range:EXO.12.1-12.20'] }],
  ['מלכים א ז:מ', { has: ['range:1KI.7.40-7.40'] }],
  // reading names
  ['Mikeitz', { first: 'reading:Mikeitz' }],
  ['Miketz', { first: 'reading:Mikeitz' }],
  ['mikketz', { first: 'reading:Mikeitz' }],
  ['Vayeshev', { first: 'reading:Vayeishev' }],
  ['Parashat Vayeishev', { first: 'reading:Vayeishev' }],
  ['Toldot', { first: "reading:Tol'dot" }],
  ['Toledot', { first: "reading:Tol'dot" }],
  ["Re'eh", { first: "reading:R'eh" }],
  ['Vaera', { first: "reading:Va'eira", not: ['reading:Vayeira'] }],
  ['Noah', { first: 'reading:Noach' }],
  ['Lech Lecha', { first: "reading:Lech L'cha" }],
  ['Vayakhel Pekudei', { first: "reading:Vayakhel+P'kudei" }],
  ['Chanukah day 3', { first: 'reading:Chanukah~11' }],
  ['Hanukkah 3rd day', { first: 'reading:Chanukah~11' }],
  ['Chanukah', { first: 'reading:Chanukah' }],
  ['Shabbat Chanukah', { first: 'reading:Chanukah~43' }],
  ['Shabbos Chanukah', { first: 'reading:Chanukah~43' }],
  ['Yom Kippur', { first: 'reading:Yom Kippur' }],
  ['Shoftim', { first: 'reading:Shoftim', not: ['range:JUD.4.1-4.24'] }],
  ['Esther', { first: 'reading:Megillat Esther', has: ['range:EST.1.1-1.22'] }],
  // Christian numbering: mapped to MT only where MT has no such verse, with a note
  ['Mal 4:1-6', { first: 'reading:Tzav~18', has: ['range:MAL.3.19-3.24'], note: 'Malachi 4:1–6 (Christian numbering) = Malachi 3:19–24' }],
  ['Malachi 4', { has: ['range:MAL.3.19-3.24'], note: 'Malachi 4 (Christian numbering) = Malachi 3:19–24' }],
  ['Mal 3:19', { has: ['range:MAL.3.19-3.19'], noNote: true }],
  ['Deut 12:32', { has: ['range:DEU.13.1-13.1'], note: 'Deuteronomy 12:32 (Christian numbering) = Deuteronomy 13:1' }],
  ['Num 16:36-50', { first: 'reading:Korach', has: ['range:NUM.17.1-17.15'], note: 'Numbers 16:36–50 (Christian numbering) = Numbers 17:1–15' }],
  ['Jonah 1:17', { has: ['range:JON.2.1-2.1'], note: 'Jonah 1:17 (Christian numbering) = Jonah 2:1' }],
  ['Joel 2:28-32', { none: true, note: 'Joel 2:28–32 (Christian numbering) = Joel 3:1–5', problem: /Joel 3:1–5 is not in this app's text/ }],
  ['1 Kgs 4:21-34', { none: true, note: '1 Kings 4:21–34 (Christian numbering) = 1 Kings 5:1–14' }],
  // valid in MT: MT wins, never remapped (KJV Neh 4:1 = MT 3:33, KJV Isa 64:1 = MT 63:19b, Joel 3 exists in MT)
  ['Neh 4:1-6', { none: true, noNote: true, problem: /Nehemiah 4:1–6 is not in this app's text/ }],
  ['Isa 64:1', { none: true, noNote: true }],
  ['Joel 3', { none: true, noNote: true }],
  ['Ps 3:9', { first: 'reading:Tehillim by Chapter~2', noNote: true }],
  ['Gen 32:1', { has: ['range:GEN.32.1-32.1'], noNote: true }],
  // no candidate
  ['Gen 51', { none: true, problem: /^Genesis has 50 chapters\.$/ }],
  ['Gen 1:32', { none: true, problem: /^Genesis 1 has 31 verses\.$/ }],
  ['Gen 0', { none: true }],
  ['Gen 2:3-1:1', { none: true, problem: /runs backwards/ }],
  ['Ps 151', { none: true }],
  ['Exodus 20:24', { none: true, problem: /Exodus 20 has 23 verses/ }],
  ['Daniel 1:1', { none: true, problem: /^Daniel is not in this app's text\.$/ }],
  ['Divrei HaYamim Alef 1:1', { none: true, problem: /^1 Chronicles is not in this app's text\.$/ }],
  ['xyz 1:1', { none: true }],
  ['hello', { none: true }],
  ['', { none: true }],
  ['   ', { none: true }],
];

describe('parseReference: the table', () => {
  it('has at least 40 rows', () => { expect(TABLE.length).toBeGreaterThanOrEqual(40); });
  it.each(TABLE)('%s', (input, want) => {
    const r = lookupReference(input, ctx);
    const keys = r.candidates.map(key);
    if (want.none) expect(keys).toEqual([]);
    else expect(keys.length).toBeGreaterThan(0);
    if (want.first) expect(keys[0]).toBe(want.first);
    for (const h of want.has ?? []) expect(keys).toContain(h);
    for (const h of want.not ?? []) expect(keys).not.toContain(h);
    if (want.note) {
      expect(r.notes).toContain(want.note);
      for (const c of r.candidates) expect(c.note).toBe(want.note);
    }
    if (want.noNote) expect(r.notes).toEqual([]);
    if (want.problem) expect(r.problems.some((p) => want.problem!.test(p))).toBe(true);
    if (!want.none) expect(r.problems).toEqual([]);
  });
});

describe('parseReference: candidates', () => {
  it('a range equal to (or inside) a catalogue reading offers the reading first, the custom range after', () => {
    const cs = parseReference('Gen 1:1-2:3', ctx);
    const range = cs.findIndex((c) => c.kind === 'range');
    expect(range).toBeGreaterThan(0);
    expect(cs.slice(0, range).every((c) => c.kind === 'reading' && c.match === 'equals')).toBe(true);
    const first = cs[0];
    expect(first.kind === 'reading' && first.at).toBe('KOHEN');
  });
  it('every candidate of the table opens in the reader (openRef), and its id decodes to its ref', () => {
    let n = 0;
    for (const [input] of TABLE) {
      for (const c of parseReference(input, ctx)) {
        expect(decodeReadingId(c.id)).toEqual(c.ref);
        const opened = openRef(c.ref, catalog, db);
        expect('error' in opened ? `${input}: ${opened.error}` : 'ok').toBe('ok');
        n++;
      }
    }
    expect(n).toBeGreaterThan(100); // the check ran over real candidates
  });
  it('labels', () => {
    const label = (s: string) => parseReference(s, ctx).find((c) => c.kind === 'range')?.label;
    expect(label('Gen 1:1')).toBe('Genesis 1:1');
    expect(label('Gen 1:1-5')).toBe('Genesis 1:1–5');
    expect(label('Gen 1:1-2:3')).toBe('Genesis 1:1–2:3');
    expect(label('Gen 1')).toBe('Genesis 1');
    expect(label('Gen 1-3')).toBe('Genesis 1–3');
    expect(label('1 Kgs 7:40')).toBe('1 Kings 7:40');
  });
});

describe('book names', () => {
  const inText = db.books().filter((b) => Object.values(BOOK_CODES).includes(b));
  it('the text holds the 30 books of sedrot.xml (positive control: the corpus is not empty)', () => {
    expect(inText.length).toBe(30);
    expect(inText.sort()).toEqual(Object.values(BOOK_CODES).sort());
  });
  it.each(inText)('%s has English, transliterated and Hebrew names', (id) => {
    const b = refBook(id)!;
    expect(b).toBeDefined();
    expect(b.english.length).toBeGreaterThan(0);
    expect(b.translit.length).toBeGreaterThan(0);
    expect(b.hebrew.length).toBeGreaterThan(0);
  });
  it('the 39 books of the Tanakh are all named, in versification.ts too', () => {
    expect(REF_BOOKS.length).toBe(39);
    expect(Object.keys(MT_VERSES).sort()).toEqual(REF_BOOKS.map((b) => b.id).sort());
  });
  it('every name leads back to its own book (only 1/2 Samuel, Kings, Chronicles share an unnumbered name)', () => {
    let n = 0;
    for (const b of REF_BOOKS) {
      for (const k of bookKeys(b).latin) {
        expect(findBooks(k).map((x) => x.id), k).toEqual([b.id]);
        n++;
      }
    }
    expect(n).toBeGreaterThan(300);
    expect(findBooks('Samuel').map((b) => b.id)).toEqual(['1sa', '2sa']);
    expect(findBooks('deuteron').map((b) => b.id)).toEqual(['deu']);
    expect(findBooks('nonsense')).toEqual([]);
  });
  it('Hebrew numerals', () => {
    expect([hebrewNumeral('א'), hebrewNumeral('כג'), hebrewNumeral('טו'), hebrewNumeral('קיט'), hebrewNumeral("כ\"ג")]).toEqual([1, 23, 15, 119, 23]);
    expect(hebrewNumeral('abc')).toBeNull();
  });
  it('transliteration skeletons', () => {
    expect(skeleton('Mikeitz')).toBe(skeleton('Miketz'));
    expect(skeleton("B'reisheet")).toBe(skeleton('Bereshit'));
    expect(skeleton('Bereishis')).toBe(skeleton('Bereshit'));
    expect(skeleton('Chanukah')).toBe(skeleton('Hanukkah'));
    expect(skeleton("Va'eira")).not.toBe(skeleton('Vayeira'));
  });
});

describe('versification data (Copenhagen Alliance org.json / eng.json)', () => {
  // Where the text holds a whole chapter, its last verse is BHS's except where our text numbers the Decalogue chapters
  // and Num 25/26 its own way (the text's own lengths rule there: refparse isComplete/textLen).
  const TEXT_DIFFERS = new Set(['exo 20', 'deu 5', 'num 25']);
  it('every chapter of the text fits the MT counts', () => {
    let chapters = 0;
    const differ: string[] = [];
    for (const b of db.books()) {
      if (!MT_VERSES[b]) continue;
      for (const c of db.chapters(b)) {
        chapters++;
        const last = db.lastVerse(b, c)!;
        const mt = MT_VERSES[b][c - 1];
        // Isaiah 66:25 is the text's repeat of 66:23 at the end of the haftarah (a "PPP" row), not a verse of BHS.
        if (b === 'isa' && c === 66) { expect(last).toBe(25); continue; }
        expect(last, `${b} ${c}`).toBeLessThanOrEqual(mt);
        if (db.chapterVerses(b, c).length === last && last < mt && ['gen', 'exo', 'lev', 'num', 'deu'].includes(b)) differ.push(`${b} ${c}`);
      }
    }
    expect(chapters).toBeGreaterThan(450);
    expect(differ.sort()).toEqual([...TEXT_DIFFERS].sort());
  });
  it('the mapping holds the shifts jes named', () => {
    const has = (b: string, ch: number, v: number, tch: number, tv: number) =>
      ENG_TO_MT.some(([bb, c, v1, v2, tc, t1]) => bb === b && c === ch && v >= v1 && v <= v2 && tc === tch && t1 + (v - v1) === tv);
    expect(has('mal', 4, 1, 3, 19)).toBe(true);
    expect(has('joe', 2, 28, 3, 1)).toBe(true);
    expect(has('deu', 12, 32, 13, 1)).toBe(true);
    expect(has('num', 16, 36, 17, 1)).toBe(true);
    expect(has('1ki', 4, 21, 5, 1)).toBe(true);
    expect(has('jon', 1, 17, 2, 1)).toBe(true);
    expect(has('neh', 4, 1, 3, 33)).toBe(true);
  });
});
