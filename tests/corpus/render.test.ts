// Corpus gate for the renderer: every real verse renders; by default nothing unknown or ASCII is
// drawn; with the dev toggle exactly the unknown-hidden bracket codes (]3 ]N ]L) appear.
import fs from 'node:fs';
import path from 'node:path';
import { parseReadings } from '../../src/core/readings';
import { renderVerse } from '../../src/core/notation/render';
import { readData } from '../helpers/data';

type Entry = { ruling: string; count?: number };
const rulings: { bracket: Record<string, Entry> } = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, '../../data-rulings/notation-rulings.json'), 'utf8'));
const db = parseReadings(readData('readings.jsonl'));

const HEBREW_ONLY = /^[֑-ׇא-ת  ]*$/;

it('the corpus is non-empty (positive control)', () => expect(db.verses.length).toBeGreaterThan(12000));

it('default rendering draws only Hebrew, spaces and the gap', () => {
  const bad: string[] = [];
  let letters = 0;
  for (const v of db.verses)
    for (const w of renderVerse(v.text, { book: v.book })) {
      letters += w.segments.filter((s) => s.t === 'letter').length;
      if (!HEBREW_ONLY.test(w.hebrew) && bad.length < 20) bad.push(`${v.book} ${v.chapter}:${v.verse} ${w.raw} → ${w.hebrew}`);
    }
  expect(bad).toEqual([]);
  expect(letters).toBeGreaterThan(500000);
});

it('the dev toggle reveals exactly the unknown-hidden bracket codes', () => {
  const shown = new Map<string, number>();
  for (const v of db.verses)
    for (const w of renderVerse(v.text, { book: v.book, showUnknown: true }))
      for (const s of w.segments) if (s.t === 'unknown') shown.set(s.text, (shown.get(s.text) ?? 0) + 1);
  const expected = Object.fromEntries(Object.entries(rulings.bracket)
    .filter(([, e]) => e.ruling === 'unknown-hidden').map(([k, e]) => [`⟦]${k}⟧`, e.count]));
  expect(Object.fromEntries(shown)).toEqual(expected);
});
