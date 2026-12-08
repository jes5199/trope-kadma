// Corpus-backed fixtures for the melody unit tests: Common Melody / Torah and Genesis verses from TT_DATA_DIR.
// Missing inputs FAIL (readData throws).
import { parseReadings, type ReadingRow } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { readData } from './data';

let style: Style | null = null;
export function commonMelody(): Style {
  if (!style) {
    style = parseTropedefs(readData('encodings/tropedef.xml'), 'tropedef.xml')[0];
    if (style.name !== 'Ashkenazic - Common Melody' || style.type !== 'Torah') throw new Error(`style 0 is ${style.name}`);
  }
  return style;
}
let db: ReturnType<typeof parseReadings> | null = null;
export function gen(ch: number, v: number): ReadingRow {
  db ??= parseReadings(readData('readings.jsonl'));
  const r = db.verse('gen', ch, v);
  if (!r) throw new Error(`gen ${ch}:${v} missing`);
  return r;
}
