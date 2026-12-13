// "Show tropes on English transliteration" ("What you see", bead tt-jdj). Pure. Reference shot shots/6nr/6-tropes-on-translit.png
// (Gen 1:1–1:5): each word's accent glyphs, small, at the syllable whose LETTER carries them, as the reading view draws
// them (render.ts: the same marks, the same letters): the accents below the letters under the syllable (tipcha under
// 'shit', munach under 'ra', etnachta under 'him', meteg under 'vay', silluq under 'or'), the accents above over it
// (pashta over 'to' and over 'hu' of tohu: both of the word's drawn pashtas; zaqef over 'vo'); and the sof pasuq as a
// colon after the verse's last syllable ('retz:', 'yim:', 'or:').
import type { ReadingRow } from '../readings';
import { ketivLeadShift, sungWords } from '../melody/units';
import { syllableSegments } from './hebrewLyrics';
import { bookSylCtx } from '../syllables/syllabify';
import type { LyricFn, MarkFn, SylMarks } from './model';

/** The accents Unicode places below the letter (and the meteg / silluq); every other accent goes above. */
const BELOW = new Set([0x0591, 0x0596, 0x059a, 0x059b, 0x05a2, 0x05a3, 0x05a4, 0x05a5, 0x05a6, 0x05a7, 0x05aa, 0x05ad, 0x05bd]);
const isMark = (c: number) => (c >= 0x0591 && c <= 0x05ae) || c === 0x05bd;

/** A syllable's drawn text → its trope marks (null: none). */
export function sylMarks(text: string): SylMarks | null {
  let above = '', below = '';
  for (const ch of text) {
    const c = ch.codePointAt(0)!;
    if (!isMark(c)) continue;
    if (BELOW.has(c)) below += ch;
    else above += ch;
  }
  return above || below ? { above, below } : null;
}

type Word = { marks: (SylMarks | null)[]; colonAt: number };

function wordsOf(rows: ReadingRow[]): Word[][] {
  return rows.map((row) => {
    // the words the melody engine sings, R-KETIV-MAQAF-LEAD's included (as translitLyrics; UNVERIFIED for that rule: no
    // shot with tropes on the transliteration)
    const { words: toks, ketivLead: lead } = sungWords(row.text);
    const lastWord = toks.map((w) => w.some((t) => t.t === 'letter')).lastIndexOf(true);
    return toks.map((tokens, i) => {
      const { syl: own, sofPasuq } = syllableSegments(tokens, i === lastWord, bookSylCtx(row.book));
      const syl = lead.has(i) ? ketivLeadShift(own, '') : own;
      return { marks: syl.map(sylMarks), colonAt: sofPasuq ? syl.map((x) => x !== '').lastIndexOf(true) : -1 };
    });
  });
}

/** Rows → the trope marks of each syllable (row index, word index as ReadingView's, syllable as translitLyrics'). */
export function translitMarks(rows: ReadingRow[]): MarkFn {
  const verses = wordsOf(rows);
  return (r, w, s) => verses[r]?.[w]?.marks[s] ?? null;
}

/** A LyricFn with the verse-end colon: the syllable carrying the sof pasuq's word end gets ':' after it. */
export function withVerseColon(rows: ReadingRow[], lyric: LyricFn): LyricFn {
  const verses = wordsOf(rows);
  return (r, w, s) => {
    const t = lyric(r, w, s);
    return verses[r]?.[w]?.colonAt === s ? `${t}:` : t;
  };
}
