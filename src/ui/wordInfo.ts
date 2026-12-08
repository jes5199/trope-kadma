// What a click on a word reports (status bar): shared by the Hebrew pane (ReadingView) and the staff (Staff).
import type { ReadingRow } from '../core/readings';
import { renderVerse } from '../core/notation/render';
import type { WordTrope } from '../core/tropes/dispatch';
import { boxHead, verseTropes } from './layout';
import { bookCode } from './books';
import type { VerseRef } from '../core/melody/units';

export type WordInfo = { key: string; ref: string; trope: string | null; beforePesik: boolean;
  /** the word's accents with where they stand (WordTrope.parts): the status bar's "X with Y" */ parts?: WordTrope['parts'];
  /** the note of a special-melody passage the word is in (tropedef MELODY TIP) */ tip?: string };
/** A verse as far as WordInfo needs it: its number and each word's trope (indexed like the verse's words). */
export type InfoVerse = { chapter: number; verse: number; tropes: (WordTrope | null)[];
  /** the verse's book when it is not the caller's (a continuous reading crosses books: Mikeitz's Sh'vi'i in Numbers) */ book?: string;
  /** the rendered words (their letters, paragraph markers): colorGroups tells words from markers with them */ words?: { hebrew: string; para?: unknown; segments?: readonly { t: string; kq?: string }[] }[] };

/** The style's special-melody notes (core/melody/passages melodyTips): (verse, word index) → the note, or null. */
export type TipFn = (v: VerseRef, word: number) => string | null;

/** Word `wi` of verse `vi` (indices into the part's rows and the verse's space-separated words). `tips`: the melody
 *  style's special-melody notes; a word in one carries it (tt-eys, b7: Gen 1:5 ויהי־ערב, the status bar's
 *  "[On Simchat Torah: Chanted with 'Festive' melody.]"), whether or not the passages are underlined (b8 3: the note
 *  shows with "Underline words with special melodies" off; `tips` takes no part of that pref). The yored word of a
 *  two-word oleh ve-yored gives its box's info, the oleh's word (layout.ts boxHead). */
export function wordInfo(book: string, verses: readonly InfoVerse[], vi: number, wi0: number, tips?: TipFn | null): WordInfo | null {
  const v = verses[vi];
  if (!v) return null;
  // a two-word oleh ve-yored is one box: its yored word reports (and selects) the box, keyed by the oleh's word (b18 2c)
  const wi = boxHead(v.tropes, wi0, (v.book ?? book) === 'psa');
  const tip = tips?.({ book: v.book ?? book, chapter: v.chapter, verse: v.verse }, wi) ?? null;
  return { key: `${vi}.${wi}`, ref: `${bookCode(v.book ?? book)} ${v.chapter}:${v.verse}`, trope: v.tropes[wi]?.name ?? null, beforePesik: v.tropes[wi]?.beforePesik ?? false,
    ...(tip ? { tip } : {}), ...(v.tropes[wi]?.parts ? { parts: v.tropes[wi]!.parts } : {}) };
}

/** The InfoVerses of a part's rows, as ReadingView derives them (a verse that cannot be rendered has no tropes). */
export function infoVerses(rows: readonly ReadingRow[], book: string, showUnknown: boolean): InfoVerse[] {
  return rows.map((row) => {
    let tropes: (WordTrope | null)[] = [];
    let words: InfoVerse['words'];
    try { const r = renderVerse(row.text, { book, showUnknown }); tropes = verseTropes(r, book === 'psa'); words = r; } catch { /* no tropes */ }
    return { chapter: row.chapter, verse: row.verse, tropes, words };
  });
}
