// The modern view's English translation (jes 2026-12-09): each verse's `xlat` (the classic English pane's source), in
// the classic pane's phrases (core/tropes/colors.ts versePhrases: its `^` chunks matched to the trope phrases). Two
// places, each its own setting (profile.ts): under the staff, each phrase under its own notes (`enStaff`, default on),
// and under each verse in the text (`enText`, default off). Pure apart from rendering the verses.
import type { ReadingRow } from '../core/readings';
import { letterCount, versePhrases, type Phrases } from '../core/tropes/colors';
import type { WordTrope } from '../core/tropes/dispatch';
import { infoVerses } from '../ui/wordInfo';
import type { SystemDraw } from '../ui/staffGeometry';

/** A row's translation as shown: none for an empty one or the Torah's `PPP` marker. */
export const realXlat = (x: string): string => (x.trim() && !/^P+$/.test(x.trim()) ? x : '');

/** The phrases of a verse (null: no translation). `words` and `tropes` are the rendered verse's, by word index. */
export function phrasesOf(words: readonly { hebrew: string }[], tropes: readonly (WordTrope | null)[], xlat: string, tehillim: boolean): Phrases | null {
  const x = realXlat(xlat);
  if (!x) return null;
  const p = versePhrases(words.map((w, i) => ({ letters: letterCount(w.hebrew), trope: tropes[i] ?? null })), x, tehillim);
  return p.chunks.length ? p : null;
}

/** The phrases of every row of a tab (the staff's rows: the same indices as the text's verses). */
export function rowPhrases(rows: readonly ReadingRow[], book: string): (Phrases | null)[] {
  return infoVerses(rows, book, false).map((v, i) => phrasesOf(v.words ?? [], v.tropes, rows[i].xlat, book === 'psa'));
}

/** The phrase lit for a word key `${verse}.${word}` (the sung word, else the selected one): `${verse}.${phrase}`, or null. */
export function litPhrase(phrases: readonly (Phrases | null)[] | null, key: string | null): string | null {
  if (!key || !phrases) return null;
  const [vi, wi] = key.split('.').map(Number);
  const ph = phrases[vi]?.ofWord[wi];
  return ph === undefined || ph < 0 ? null : `${vi}.${ph}`;
}

/** One phrase's English under a staff system: from its first note to the next phrase's (the last: to its own last
 *  note), in drawing units of the system. */
export type StaffPhrase = { key: string; verse: number; phrase: number; text: string; x: number; width: number };

/** The phrases sung in a system, left to right, each placed under its notes (a phrase across two systems: under each). */
export function staffPhrases(d: SystemDraw, phrases: readonly (Phrases | null)[]): StaffPhrase[] {
  const span = new Map<string, { verse: number; phrase: number; x1: number; x2: number }>();
  for (const h of d.hits) {
    if (!h.note || h.lent) continue;
    const ph = phrases[h.verse]?.ofWord[h.word];
    if (ph === undefined || ph < 0) continue;
    const k = `${h.verse}.${ph}`;
    const s = span.get(k);
    if (!s) span.set(k, { verse: h.verse, phrase: ph, x1: h.bx1, x2: h.bx2 });
    else { s.x1 = Math.min(s.x1, h.bx1); s.x2 = Math.max(s.x2, h.bx2); }
  }
  const list = [...span.entries()].sort((a, b) => a[1].x1 - b[1].x1);
  return list.map(([key, s], i) => {
    const next = list[i + 1]?.[1].x1;
    return { key, verse: s.verse, phrase: s.phrase, text: phrases[s.verse]!.chunks[s.phrase].join(' '), x: s.x1,
      width: Math.max(next !== undefined ? next - s.x1 : s.x2 - s.x1, 1) };
  });
}
