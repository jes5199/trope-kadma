import { parseReadings, classifyRow } from '../../src/core/readings';
import { readData } from '../helpers/data';

const db = parseReadings(readData('readings.jsonl'));

it('has the expected row counts', () => {
  expect(db.rows).toHaveLength(12175);
  // R-PPP-ROW: Isa 66:25, whose text is only the "PPP" marker, is a placeholder (kind 'marker'), not a verse.
  expect(db.verses).toHaveLength(12143);
  expect(db.placeholders).toHaveLength(32);
  const kinds = db.placeholders.map((r) => classifyRow(r).kind);
  expect(kinds.filter((k) => k === 'empty')).toHaveLength(26);
  expect(kinds.filter((k) => k === 'blank')).toHaveLength(1);
  expect(kinds.filter((k) => k === 'repeat')).toHaveLength(4);
  expect(kinds.filter((k) => k === 'marker')).toHaveLength(1);
});
it('has 31 books including cls', () => {
  expect(db.books()).toHaveLength(31);
  expect(db.books()).toContain('cls');
});
it('length === text.length for every verse', () => {
  const bad = db.verses.filter((r) => r.length !== r.text.length);
  expect(bad.map((r) => `${r.book} ${r.chapter}:${r.verse}`)).toEqual([]);
});
it('~yN rows: N is the row own verse number, one past the chapter last real verse', () => {
  const reps = db.placeholders.filter((r) => classifyRow(r).kind === 'repeat');
  const where = reps.map((r) => `${r.book} ${r.chapter}:${r.verse}`).sort();
  expect(where).toEqual(['est 10:4', 'hab 3:20', 'mal 3:25', 'rut 4:23']);
  for (const r of reps) {
    expect((classifyRow(r) as { verse: number }).verse).toBe(r.verse);
    expect(r.verse).toBe(db.lastVerse(r.book, r.chapter)! + 1);
  }
});
it('verse text splits into words with a trailing space tolerated', () => {
  const v = db.verses[0];
  expect(v.text.split(' ').filter(Boolean).length).toBeGreaterThan(0);
});
