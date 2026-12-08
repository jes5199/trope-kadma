// R-TUTOR-PAUSAL (reference b59 item 4, tt-handoff/shots/b59/text/4-{est,lam,rks}-m13b-page-{plain,colours}.png and
// 4-teh-atnach-page-*.png): "Color tropes to show pausal power" colours the exercise panel's marks as it colours the
// reader's (ui/paint.ts markColors: conjunctives green, the minor disjunctives orange, the silluq, the sof pasuq and the
// atnach red; the Tehillim ranks for Tehillim lessons). Unticked, no mark is coloured (the plain shots); the lesson page
// on the left is not affected (its own coloured words, sanitize.ts, are the same in both), nor is the staff.
// Each exercise phrase is one row: its silluq is the last 75 on the row's last troped word, as a verse's.
import type { RenderedWord } from '../../core/notation/render';
import { verseTropes } from '../layout';
import { inkLayers, markColors, type Ink, type MarkWord } from '../paint';

/** The mark-colour input of every word of the panel's rows (by row, word). */
export function exerciseMarkWords(rows: RenderedWord[][], tehillim: boolean): (MarkWord | null)[][] {
  return rows.map((words) => {
    const tropes = verseTropes(words, tehillim);
    const last = tropes.map((t) => !!t).lastIndexOf(true);
    return words.map((w, i) => (w.para ? null : { segments: w.segments, accents: w.accents, trope: tropes[i] ?? null, last: i === last }));
  });
}

/** A word's ink layers (null: drawn plainly), with pausal colours `pausal`. */
export const exerciseInks = (mw: MarkWord | null, tehillim: boolean, pausal: boolean): Ink[] | null =>
  (mw ? inkLayers(mw, { tehillim, pausal }) : null);

/** The colours of a row's marks in reading order, one letter each (R red, O orange, G green; grey and none left out):
 *  each word's accent runs, then its sof pasuq. */
export function rowMarkLetters(row: (MarkWord | null)[], tehillim: boolean, pausal: boolean): string {
  const L = { red: 'R', orange: 'O', green: 'G' } as Record<string, string>;
  let out = '';
  for (const w of row) {
    if (!w) continue;
    const mc = markColors(w, { tehillim, pausal });
    w.segments.forEach((s, si) => {
      (s.runs ?? []).forEach((_, ri) => { out += L[mc.of(si, ri) ?? ''] ?? ''; });
      out += L[mc.seg(si) ?? ''] ?? '';
    });
  }
  return out;
}
