// The status bar's text and the underlined words of a verse, as the reference's captures count words (reference b18, b26).
import { renderVerse } from '../../src/core/notation/render';
import { parseReadings } from '../../src/core/readings';
import { loadTropeNames, traditionOf } from '../../src/core/tropes/names';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle } from '../../src/core/melody/styles';
import { melodyTips } from '../../src/core/melody/passages';
import { verseTropes } from '../../src/ui/layout';
import { statusText } from '../../src/ui/StatusBar';
import { wordInfo } from '../../src/ui/wordInfo';
import { readData } from './data';

export const db = parseReadings(readData('readings.jsonl'));
export const names = loadTropeNames(readData('encodings/tropenames3.xml'));
export const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
export const TYPE: Record<string, string> = { est: 'Esther', num: 'Torah', gen: 'Torah', lev: 'Torah', psa: 'Tehillim' };
export const def = (book: string) => chosenStyle(styles, TYPE[book], undefined)!;
export const named = (type: string, name: string) => styles.find((s) => s.type === type && s.name.trim() === name)!;

export const rendered = (book: string, ch: number, vs: number) => renderVerse(db.verse(book, ch, vs)!.text, { book });
/** The rendered-word indices of the verse's words as the reference counts them (w1 = the first word with letters; the
 *  rendered list also holds line-break and paragraph markers, which have none) */
export const real = (book: string, ch: number, vs: number) => rendered(book, ch, vs).flatMap((w, i) => (!w.para && /[א-ת]/.test(w.hebrew) ? [i] : []));
/** The status line of word `n` (1-based, the reference's "wN") under `style` */
export function status(book: string, ch: number, vs: number, n: number, style: Style = def(book)) {
  const words = rendered(book, ch, vs);
  const v = { chapter: ch, verse: vs, words, tropes: verseTropes(words, book === 'psa') };
  const w = wordInfo(book, [v], 0, real(book, ch, vs)[n - 1], melodyTips(style))!;
  return statusText(w, traditionOf(names, style.encoding), names);
}
/** The words (1-based) underlined in a verse: those melodyTips gives a note (ReadingView's .cell.tip) */
export function underlined(book: string, ch: number, vs: number, style: Style) {
  const tips = melodyTips(style);
  return real(book, ch, vs).flatMap((i, k) => (tips?.({ book, chapter: ch, verse: vs }, i) ? [k + 1] : []));
}
export const nWords = (book: string, ch: number, vs: number) => real(book, ch, vs).length;
export const upTo = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, k) => a + k);

