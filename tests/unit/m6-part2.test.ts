// M6 part 2 ("What you see" options that were stored only): the STaM text, the stacked lines, Hebrew under music, the
// music word spacing and the font sizes. Evidence: docs/OBSERVED.md "M6 part 2" (shots/m6/m6-gen-d*, the user's guide
// help/ViewOptions.html).
import { renderVerse, type Segment } from '../../src/core/notation/render';
import { parseReadings, type ReadingRow } from '../../src/core/readings';
import { letterCount, versePhrases } from '../../src/core/tropes/colors';
import { layoutLines, stackLines, verseLines, verseTropes, type Piece } from '../../src/ui/layout';
import { isStamText, stamLineText, stamSegments, stamString, stamWordText } from '../../src/ui/stam';
import { hebrewPx, parseSize, parseSpaces } from '../../src/ui/see';
import { hebrewLyrics, hebrewSyllables, lyricPoints } from '../../src/core/staff/hebrewLyrics';
import { renderTokens } from '../../src/core/notation/render';
import { tokenizeVerse } from '../../src/core/notation/tokenize';
import { joinKetivPrefixes } from '../../src/core/melody/units';
import { translitLyrics } from '../../src/core/staff/translit';
import { SPACE_WIDTH, WORD_GAP, itemBody, itemWidth, layoutSystems, wordGap } from '../../src/core/staff/layout';
import type { StaffNote } from '../../src/core/staff/model';
import { readData } from '../helpers/data';

const db = parseReadings(readData('readings.jsonl'));
type V = { chapter: number; verse: number; words: ReturnType<typeof renderVerse>; tropes: ReturnType<typeof verseTropes>; xlat: string };
function verses(book: string, ch: number, from: number, to: number): V[] {
  const out: V[] = [];
  for (let v = from; v <= to; v++) {
    const r = db.verse(book, ch, v)!;
    const words = renderVerse(r.text, { book });
    out.push({ chapter: ch, verse: v, words, tropes: verseTropes(words, book === 'psa'), xlat: r.xlat });
  }
  return out;
}
const phraseOf = (vs: V[]) => {
  const ph = vs.map((v) => versePhrases(v.words.map((w, i) => ({ letters: letterCount(w.hebrew), trope: v.tropes[i] })), v.xlat, false));
  return (v: number, w: number) => ph[v]?.ofWord[w] ?? -1;
};
const text = (segs: readonly Segment[]) => segs.map((s) => s.text).join('');
const lineText = (line: Piece[]) => line.map((p) => text(p.segments)).join(' ');

describe('STaM text (ui/stam.ts)', () => {
  it('every STaM word of the whole corpus is letters, maqaf, sof pasuq, inverted nun and spaces only; its letters are the word\'s', () => {
    let words = 0, kq = 0;
    const bad: string[] = [];
    for (const row of db.rows) {
      const lines = layoutLines([{ chapter: row.chapter, verse: row.verse, words: renderVerse(row.text, { book: row.book }) }], false);
      for (const p of lines.flat()) {
        const t = stamWordText(p.segments, p.ketiv);
        words++;
        if (!isStamText(t)) bad.push(`${row.book} ${row.chapter}:${row.verse} ${JSON.stringify(t)}`);
        if (p.ketiv || p.segments.some((s) => s.kq)) { kq++; continue; }
        // without ketiv/qere: exactly the word's letters, a maqaf a space
        const want = text(p.segments.filter((s) => s.t === 'letter' || s.t === 'maqaf' || s.t === 'invertedNun')).replace(/־/g, ' ').replace(/[^א-ת׆ ]/g, '').trim();
        if (t !== want) bad.push(`${row.book} ${row.chapter}:${row.verse} ${t} != ${want}`);
      }
    }
    expect(bad.slice(0, 5)).toEqual([]);
    expect(words).toBeGreaterThan(130000); // the corpus was really searched (positive control: 135,483 words)
    expect(kq).toBeGreaterThan(400); // 402 ketiv/qere pieces
  }, 40_000); // whole-corpus sweep: 9.9 s at nice 19, load 13 (bead tt-mlb); the 5 s default tripped under load
  it('the alphabet check can fail: pointed letters, accents, paseq, a Latin letter', () => {
    for (const s of ['בְּ', 'א֑', 'א ׀', 'אb', 'א:']) expect(isStamText(s)).toBe(false);
    expect(isStamText('על פני׃ ־ ׆')).toBe(true);
  });
  it('Gen 1:1–1:5 as the original\'s STaM column (m6-gen-d1): no maqaf, no sof pasuq, no paseq, no verse numbers; the big bet', () => {
    const lines = layoutLines(verses('gen', 1, 1, 5), true);
    expect(stamLineText(lines[0])).toBe('בראשית ברא אלהים את השמים ואת הארץ');
    expect(stamLineText(lines[1])).toBe('והארץ היתה תהו ובהו וחשך על פני תהום ורוח');
    expect(stamLineText(lines[3])).toBe('אור ויהי אור וירא אלהים את האור כי טוב');
    expect(stamLineText(lines[5])).toBe('אלהים לאור יום ולחשך קרא לילה ויהי ערב');
    expect(stamSegments(lines[0][0].segments)[0]).toMatchObject({ t: 'letter', text: 'ב', size: 'large' });
    // the copy of a line is the STaM form of the pointed line's copy (verse numbers, maqaf, sof pasuq gone)
    for (const l of lines) expect(stamLineText(l)).toBe(stamString(lineText(l)));
  });
  it('Deut 33:2: the STaM has the ketiv אשדת as one word; the pointed text the qere אֵשׁ דָּת with the ketiv label (6nr 1b, 1c)', () => {
    const line = layoutLines(verses('deu', 33, 2, 2), false)[0];
    expect(stamLineText(line)).toBe('ויאמר יהוה מסיני בא וזרח משעיר למו הופיע מהר פארן ואתה מרבבת קדש מימינו אשדת למו');
    // the pointed column (STaM|Tropes right, V&T): the label rides on the first qere word, and the qere is two words
    const i = line.findIndex((p) => p.ketiv);
    expect(stamString(text(line[i].ketiv!))).toBe('אשדת');
    expect([line[i], line[i + 1]].map((p) => stamString(text(p.segments)))).toEqual(['אש', 'דת']);
    expect(line[i + 1].segments.every((s) => s.kq === 'qere')).toBe(true);
  });
  it('Num 10:35–36: the inverted nun before 10:35 and after 10:36, in the STaM too; 10:35\'s number after the nun (6nr 2a, 2b)', () => {
    const vs = verses('num', 10, 35, 36);
    const [line] = layoutLines(vs, false);
    const stam = stamLineText(line);
    expect(stam.startsWith('׆ ויהי בנסע')).toBe(true);
    expect(stam.endsWith('אלפי ישראל ׆')).toBe(true);
    expect(isStamText(stam)).toBe(true);
    // V&T: ׆ then 10:35 then ויהי (the label on the first word, not on the nun)
    expect(line[0].segments.map((s) => s.t)).toEqual(['invertedNun']);
    expect(line[0].vn).toBeUndefined();
    expect(line[1].vn).toBe('10:35');
  });
  it('Gen 2:4: the small he of בהבראם stays small in the STaM (6nr 3-zoom-bhibaram)', () => {
    const [line] = layoutLines(verses('gen', 2, 4, 4), false);
    const p = line.find((x) => stamWordText(x.segments) === 'בהבראם')!;
    expect(stamSegments(p.segments).filter((s) => s.size === 'small').map((s) => s.text)).toEqual(['ה']);
  });
});

describe('stacking (Stack major trope groups onto separate lines)', () => {
  it('Num 22:2 stacks as the user\'s guide shows it (image060)', () => {
    const vs = verses('num', 22, 2, 2);
    expect(stackLines(vs, phraseOf(vs)).map((l) => stamLineText(l))).toEqual(['וירא בלק בן צפור', 'את כל אשר עשה ישראל לאמרי']);
  });
  it('Num 22:1–4 as v6 stacks them (shots/6nr/10c-num22-f1..f3): 22:3 breaks after מאד (TIPCHA), not העם (TEVIR)', () => {
    const vs = verses('num', 22, 1, 4);
    expect(stackLines(vs, phraseOf(vs)).map((l) => stamLineText(l))).toEqual([
      'ויסעו בני ישראל', 'ויחנו בערבות מואב', 'מעבר לירדן ירחו',
      'וירא בלק בן צפור', 'את כל אשר עשה ישראל לאמרי',
      'ויגר מואב מפני העם מאד', 'כי רב הוא', 'ויקץ מואב', 'מפני בני ישראל',
      'ויאמר מואב אל זקני מדין', 'עתה ילחכו הקהל את כל סביבתינו', 'כלחך השור את ירק השדה',
      'ובלק בן צפור מלך למואב בעת ההוא']); // the last line is below f3's crop
  });
  it('Gen 1:5–1:8 as v6 stacks them (shots/6nr/10a-gen1-f5..f10): 1:8 breaks at the ETNACHTA שמים, not the TEVIR אלהים', () => {
    const vs = verses('gen', 1, 5, 8);
    expect(stackLines(vs, phraseOf(vs)).map((l) => stamLineText(l))).toEqual([
      'ויקרא אלהים לאור יום', 'ולחשך קרא לילה', 'ויהי ערב ויהי בקר יום אחד',
      'ויאמר אלהים', 'יהי רקיע בתוך המים', 'ויהי מבדיל', 'בין מים למים',
      'ויעש אלהים את הרקיע', 'ויבדל בין המים אשר מתחת לרקיע', 'ובין המים אשר מעל לרקיע', 'ויהי כן',
      'ויקרא אלהים לרקיע שמים', 'ויהי ערב ויהי בקר יום שני']);
  });
  it('Esther 1:1–1:3 as v6 stacks them (shots/6nr/10b-esther-f1..f5)', () => {
    const vs = verses('est', 1, 1, 3);
    expect(stackLines(vs, phraseOf(vs)).map((l) => stamLineText(l))).toEqual([
      'ויהי בימי אחשורוש', 'הוא אחשורוש', 'המלך מהדו ועד כוש', 'שבע ועשרים ומאה מדינה',
      'בימים ההם', 'כשבת המלך אחשורוש', 'על כסא מלכותו', 'אשר בשושן הבירה',
      'בשנת שלוש למלכו', 'עשה משתה', 'לכל שריו ועבדיו', 'חיל פרס ומדי', 'הפרתמים ושרי המדינות לפניו']);
  });
  it('Gen 1:1–1:4: one line per phrase, the phrases observed in sel-gen1_1-1_3 (docs/OBSERVED.md batch 13)', () => {
    const vs = verses('gen', 1, 1, 4);
    expect(stackLines(vs, phraseOf(vs)).map((l) => stamLineText(l))).toEqual([
      'בראשית ברא אלהים', 'את השמים ואת הארץ',
      'והארץ היתה תהו ובהו', 'וחשך על פני תהום', 'ורוח אלהים', 'מרחפת על פני המים',
      'ויאמר אלהים יהי אור', 'ויהי אור',
      'וירא אלהים את האור כי טוב', 'ויבדל אלהים', 'בין האור ובין החשך']);
  });
  it('over all of Genesis: every word once, in order; a line never spans two verses or two phrases; each new verse and phrase starts one', () => {
    const vs = verses('gen', 1, 1, 31).concat(...Array.from({ length: 49 }, (_, c) => {
      const n = db.rows.filter((r) => r.book === 'gen' && r.chapter === c + 2).length;
      return verses('gen', c + 2, 1, n);
    }));
    const of = phraseOf(vs);
    const lines = stackLines(vs, of);
    const flat = layoutLines(vs, false)[0];
    expect(lines.flat().map((p) => p.key)).toEqual(flat.map((p) => p.key));
    expect(flat.length).toBeGreaterThan(17000); // 17,668 pieces (a maqaf compound is one)
    for (const l of lines) {
      expect(new Set(l.map((p) => `${p.verse}.${of(p.verse, p.word)}`)).size).toBe(1);
    }
    for (let i = 1; i < lines.length; i++) {
      const a = lines[i - 1].at(-1)!, b = lines[i][0];
      expect(a.verse !== b.verse || of(a.verse, a.word) !== of(b.verse, b.word)).toBe(true);
    }
    // the first word of each verse carries its label
    expect(lines.filter((l) => l[0].vn).length).toBe(vs.length);
  });
  it('verseLines (Tikkun without the data\'s breaks): one line per verse', () => {
    const vs = verses('gen', 1, 1, 5);
    expect(verseLines(vs).map((l) => new Set(l.map((p) => p.verse)).size)).toEqual([1, 1, 1, 1, 1]);
  });
});

describe('Use Hebrew under music', () => {
  const rows = [db.verse('gen', 1, 1)!, db.verse('gen', 1, 2)!] as ReadingRow[];
  it('Gen 1:1: the transliteration\'s syllables, in Hebrew, pointed, no te\'amim', () => {
    const h = hebrewLyrics(rows), t = translitLyrics(rows);
    // NFC on both sides: the same points, whatever order they are written in
    const word = (f: typeof h, w: number, n: number) => Array.from({ length: n }, (_, s) => f(0, w, s).normalize('NFC'));
    const nfc = (a: string[]) => a.map((x) => x.normalize('NFC'));
    expect(word(t, 0, 3)).toEqual(["B'", 'rei', 'shit']);
    expect(word(h, 0, 3)).toEqual(nfc(['בְּ', 'רֵא', 'שִׁית']));
    expect(word(h, 4, 4)).toEqual(nfc(['הַ', 'שָּׁ', 'מַ', 'יִם']));
    // the verse's last syllable keeps its sof pasuq (shots/6nr/7-hebrew-under-music.png: רֶץ׃, יִם׃); no other one has it
    expect(word(h, 6, 3)).toEqual(nfc(['הָ', 'אָ', 'רֶץ׃']));
    expect(word(h, 5, 2).join('')).not.toContain('׃');
    expect(() => h(0, 0, 3)).toThrow(/no syllable/);
  });
  it('a continuation note is as wide as its mark: "__" (m3a: the extenders set a melisma\'s spacing) or "-->"', () => {
    const cont: StaffNote = { kind: 'note', ev: 0, verse: 0, word: 0, syl: 0, step: 4, acc: null, quarter: 0,
      glyph: { base: 'e', dots: 0 }, slurToNext: false, lyric: null, extender: true };
    const measure = (t: string) => t.length * 10;
    expect(itemBody(cont, measure)).toBe(20); // "__", wider than NOTE_MIN.e
    expect(itemBody(cont, measure, '-->')).toBe(30);
  });
  it('lyricPoints keeps vowels and dagesh, drops accents and meteg', () => {
    expect(lyricPoints('הָֽאָ֗רֶץ')).toBe('הָאָרֶץ');
    expect(lyricPoints('שׁ')).toBe('שׁ');
  });
});

describe('Number of spaces to add between words in music', () => {
  const note = (text: string): StaffNote => ({ kind: 'note', ev: 0, verse: 0, word: 0, syl: 0, step: 4, acc: null, quarter: 0,
    glyph: { base: 'q', dots: 0 }, slurToNext: false, lyric: { text, bold: false, hyphenAfter: false }, extender: false });
  const measure = (t: string) => t.length * 10;
  it('one space is the default gap; each space adds a space width (0 spaces: a narrow gap, not none)', () => {
    expect(wordGap(1)).toBe(WORD_GAP);
    // shots/6nr/8-spaces-0/5: v6's first system holds about 11 words at 0, 10 at 1, 6.5 at 5 (the 5-space staff is
    // ~1.5x as wide as the default); measured (tt-3k0): Gen 1:1 "shit → __" is 31, 47, 111px head to head, 16px a space
    expect(wordGap(3)).toBe(WORD_GAP + 2 * SPACE_WIDTH);
    expect(wordGap(0)).toBe(WORD_GAP - SPACE_WIDTH);
    expect(itemWidth([note('abcde')], 0, measure, wordGap(4))).toBe(50 + WORD_GAP + 3 * SPACE_WIDTH);
  });
  it('the layout carries the gap to the drawing (System.wordGap) and widens', () => {
    const row = { idx: 0, book: 'gen', chapter: 1, verse: 1, alt_idx: null, alt_tag: null, length: 0, text: '', xlat: '' } as unknown as ReadingRow;
    const items = [note('abcde'), { ...note('fghij'), ev: 1, word: 1 }];
    const one = layoutSystems(items, [row], 1000, measure), five = layoutSystems(items, [row], 1000, measure, undefined, wordGap(5));
    expect(one[0].wordGap).toBeUndefined();
    expect(five[0].wordGap).toBe(WORD_GAP + 4 * SPACE_WIDTH);
    expect(five[0].width - one[0].width).toBe(8 * SPACE_WIDTH);
  });
});

describe('font sizes', () => {
  it('our px follow the user\'s size, except the line layout with the data\'s breaks (the original ignores it there)', () => {
    expect([hebrewPx(30, 'free'), hebrewPx(40, 'free'), hebrewPx(30, 'para'), hebrewPx(36, 'para'), hebrewPx(50, 'lined')]).toEqual([30, 40, 28, 33.6, 30]);
  });
  it('a typed size counts when it is a number in range', () => {
    expect([parseSize('42', 8, 96), parseSize(' 9.6 ', 8, 96), parseSize('', 8, 96), parseSize('4', 8, 96), parseSize('x', 8, 96)]).toEqual([42, 10, null, null, null]);
  });
  it('word spacing: a whole number 0–9; empty or anything else is ignored (not 0)', () => {
    expect([parseSpaces('0'), parseSpaces('5'), parseSpaces(''), parseSpaces(' '), parseSpaces('1.5'), parseSpaces('10'), parseSpaces('a')])
      .toEqual([0, 5, null, null, null, null, null]);
  });
});

describe('Use Hebrew under music: every letter of the corpus (review of m6-part2)', () => {
  it('each word\'s syllables hold all its read letters (not ketiv), in order, none dropped (Issachar\'s silent ש, Isa 66:25)', () => {
    let n = 0, issachar = 0;
    const bad: string[] = [];
    for (const row of db.rows) {
      const toks = joinKetivPrefixes(tokenizeVerse(row.text));
      const last = toks.map((w) => w.some((t) => t.t === 'letter')).lastIndexOf(true);
      toks.forEach((tokens, i) => {
        const syl = hebrewSyllables(tokens, i === last);
        n++;
        const want = renderTokens('', tokens).segments.filter((x) => x.t === 'letter' && x.kq !== 'ketiv').map((x) => x.text).join('')
          .replace(/[^א-ת]/g, '');
        const got = syl.join('').replace(/[^א-ת]/g, '');
        if (want.includes('יששכר')) issachar++;
        if (syl.length && got !== want) bad.push(`${row.book} ${row.chapter}:${row.verse} w${i} got ${got} want ${want}`);
      });
    }
    expect(bad.slice(0, 8)).toEqual([]);
    expect(n).toBeGreaterThan(130000);
    expect(issachar).toBeGreaterThanOrEqual(20); // positive control: the corpus has the words this gate is about
  }, 90_000); // whole-corpus sweep: 22.8 s at nice 19, load 13 (bead tt-mlb)
});
