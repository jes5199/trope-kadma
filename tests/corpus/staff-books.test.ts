// tt-g6v: the staff's lyrics must syllabify each word as the melody engine does, book rules included. W6e (42160da,
// Eichah only: no W6 after a munach-stressed vowel) reached the engine (units.ts) but not the staff, so Eichah's
// staff threw "translit: no syllable 3 of word 2 in row 11" (Lam 1:12) and the app showed no staff for the whole
// reading. Every verse of Eichah, and Psalms with their own rules (W6c), chanted with the type's default style, builds a
// staff under the transliteration AND under the Hebrew (Hebrew under music).
import { parseReadings, type ReadingRow } from '../../src/core/readings';
import { parseTropedefs } from '../../src/core/melody/tropedef';
import { melodyFor } from '../../src/core/melody/events';
import { TROPEDEF_FILES, defaultStyle, melodyOptsFor, styleType } from '../../src/core/melody/styles';
import { staffItems } from '../../src/core/staff/model';
import { translitLyrics } from '../../src/core/staff/translit';
import { hebrewLyrics } from '../../src/core/staff/hebrewLyrics';
import { CHANT_OPTS } from '../../src/ui/chant';
import { readData } from '../helpers/data';

const db = parseReadings(readData('readings.jsonl'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
function chapter(book: string, ch: number): ReadingRow[] {
  const rows: ReadingRow[] = [];
  for (let v = 1; db.verse(book, ch, v); v++) rows.push(db.verse(book, ch, v)!);
  return rows;
}

describe.each([
  ['Eichah', 'lam', [1, 2, 3, 4, 5]],
  ['Tehillim', 'psa', [1, 22, 32, 64, 90, 119, 145, 150]],
] as const)('%s: a staff for every chapter, both lyric kinds', (type, book, chapters) => {
  const style = defaultStyle(styles, styleType(type))!.style;
  it.each(chapters.map((c) => [c]))('chapter %i', (ch) => {
    const rows = chapter(book, ch);
    expect(rows.length).toBeGreaterThan(0); // the corpus is there
    const events = melodyFor(rows, style, melodyOptsFor(CHANT_OPTS, type));
    for (const lyrics of [translitLyrics(rows), hebrewLyrics(rows)]) {
      const items = staffItems(events, rows, lyrics);
      expect(items.filter((i) => i.kind === 'note').length).toBeGreaterThan(0);
    }
  });
});
