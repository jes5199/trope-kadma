// "Use Hebrew under music instead of English transliteration" ("What you see", M6 part 2): the staff's lyric line in
// Hebrew. Pure. The user's guide (help/ViewOptions.html, ViewOptions.fld/image003.png): "The Hebrew letters are
// displayed with the letters of each syllable shown right-to-left, but each syllable placed to the right of the
// previous one -- left to right"; its picture shows each syllable pointed (vowels, dagesh), with no te'amim.
// Each syllable is the same syllable the transliteration spells (translit.ts translitWord: the syllabifier's
// boundaries), so the notes, bold (stress), hyphens and extenders are unchanged; only the text differs.
// Reference shot shots/6nr/7-hebrew-under-music.png (bead tt-6nr): the verse's last syllable keeps its sof pasuq (רֶץ׃), and
// continuation notes show "-->" (ui/staffGeometry.ts DrawOpts.extender) in place of the transliteration's "__".
import type { ReadingRow } from '../readings';
import type { Token } from '../notation/tokenize';
import { renderTokens } from '../notation/render';
import { ketivLeadShift, sungWords } from '../melody/units';
import { translitWord, withPunct } from './translit';
import { bookSylCtx, type BookSylCtx } from '../syllables/syllabify';
import type { LyricFn } from './model';

/** The points kept on a lyric: vowels U+05B0–05BC (with dagesh), rafe U+05BF, shin/sin dots, qamats qatan U+05C7. The
 *  meteg U+05BD, the accents U+0591–05AF and paseq/sof pasuq go. */
export const lyricPoints = (s: string): string => s.replace(/[֑-ֽ֯׀׃׆ ]/g, '');

/** One word's tokens → each of its syllables' drawn segments (letters with ALL their points and accents, as the reading
 *  view draws them: render.ts), and whether the word ends in a sof pasuq. The syllables are the transliteration's. */
export function syllableSegments(tokens: Token[], lastWordOfVerse: boolean, book: BookSylCtx = {}): { syl: string[]; sofPasuq: boolean } {
  const { syllables } = translitWord(tokens, lastWordOfVerse, book);
  const rw = renderTokens('', tokens);
  // renderTokens draws one `letter` segment per letter token, in order: letter token index → its segment
  const letterSegs = rw.segments.filter((s) => s.t === 'letter');
  const segOfTok = new Map<number, (typeof letterSegs)[number]>();
  let k = 0;
  tokens.forEach((t, i) => { if (t.t === 'letter') segOfTok.set(i, letterSegs[k++]); });
  // Each letter goes to the first syllable whose token range holds it (a carried vowel's letter, Jerusalem's hiriq, is
  // in two ranges and is drawn once, with the first); a letter in no range (a silent one between two syllables:
  // Issachar's second ש, Isa 66:25's) rides on the last syllable that starts before it, so none is dropped.
  const out = syllables.map(() => '');
  if (!syllables.length) return { syl: out, sofPasuq: false };
  tokens.forEach((t, i) => {
    const seg = segOfTok.get(i);
    if (t.t !== 'letter' || !seg || seg.kq === 'ketiv') return;
    let k = syllables.findIndex((y) => y.letters[0] <= i && i <= y.letters[1]);
    if (k < 0) k = Math.max(0, syllables.reduce((at, y, n) => (y.letters[0] <= i ? n : at), -1));
    out[k] += seg.text;
  });
  return { syl: out, sofPasuq: lastWordOfVerse && rw.segments.some((s) => s.t === 'sofPasuq') };
}

/** One word's tokens → the Hebrew of each of its syllables (the letters in the syllable's token range, pointed). */
export function hebrewSyllables(tokens: Token[], lastWordOfVerse: boolean, book: BookSylCtx = {}): string[] {
  const { syl, sofPasuq } = syllableSegments(tokens, lastWordOfVerse, book);
  const out = syl.map(lyricPoints);
  if (sofPasuq) {
    const k = out.map((x) => x !== '').lastIndexOf(true);
    if (k >= 0) out[k] += '׃';
  }
  return out;
}

/** Rows → a LyricFn (as translitLyrics) giving each syllable in Hebrew; a syllable with no letter of its own (the
 *  carried hiriq of a Jerusalem yod) gives its transliteration's place an empty string. */
export function hebrewLyrics(rows: ReadingRow[]): LyricFn {
  const verses = rows.map((row) => {
    const { words: toks, ketivLead: lead } = sungWords(row.text); // the engine's words, as translitLyrics
    const lastWord = toks.map((w) => w.some((t) => t.t === 'letter')).lastIndexOf(true);
    // the tutorials' `],` / `].` (b8 4): "," / "." after the word's last syllable, as under the transliteration (the
    // SVG lyric runs left to right, so the mark lands at the syllable's right, as in 4-byameinu-sb-top-vs-p-bottom-4x)
    return toks.map((tokens, i) => withPunct(tokens, hebrewSyllables(tokens, i === lastWord, bookSylCtx(row.book))))
      .map((w, i) => (lead.has(i) ? ketivLeadShift(w, '') : w));
  });
  return (r, w, s) => {
    const t = verses[r]?.[w]?.[s];
    if (t === undefined) throw new Error(`hebrewLyrics: no syllable ${s} of word ${w} in row ${r}`);
    return t;
  };
}
