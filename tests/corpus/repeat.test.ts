// Bead tt-kwx: the `~yN` rows of readings.jsonl. The original does NOT draw or chant a repeat there: Ruth ends at 4:22
// in text and chant, and Esther's chant ends at 10:3 (docs/OBSERVED.md batch 9). These cases test tabRows, the rows
// ReadingView draws for a tab (its own rows plus a folded megillah repeat), so a ~yN row reaching the view fails them.
import { classifyRow, parseReadings } from '../../src/core/readings';
import { parseSedrot, tabParts } from '../../src/core/catalog/sedrot';
import { tabRows } from '../../src/ui/store';
import { readData } from '../helpers/data';

const db = parseReadings(readData('readings.jsonl'));
const readings = parseSedrot(readData('encodings/sedrot.xml'));
const tab = (reading: string, option: string, label: string) => {
  const o = readings.find((r) => r.name === reading)!.options.find((x) => x.name === option)!;
  return tabParts(o).find((t) => t.label === label)!;
};
/** What the text pane draws for a tab; also checks that no drawn row is a placeholder (~yN or other). */
const drawn = (t: Parameters<typeof tabRows>[0]) => {
  const l = tabRows(t, db);
  if ('error' in l) throw new Error(l.error);
  expect(l.rows.filter((r) => classifyRow(r).kind !== 'verse').map((r) => r.text)).toEqual([]);
  return l.rows.map((r) => `${r.book} ${r.chapter}:${r.verse}`);
};
const shown = (reading: string, option: string, label: string) => drawn(tab(reading, option, label));

describe('~yN rows', () => {
  it('exactly four exist, each one past the last real verse of its book', () => {
    const reps = db.placeholders.filter((r) => classifyRow(r).kind === 'repeat');
    expect(reps.map((r) => `${r.book} ${r.chapter}:${r.verse} ${r.text}`).sort()).toEqual(['est 10:4 ~y4', 'hab 3:20 ~y20', 'mal 3:25 ~y25', 'rut 4:23 ~y23']);
    for (const r of reps) {
      expect(db.lastVerse(r.book, r.chapter)).toBe(r.verse - 1);
      expect(db.chapters(r.book).at(-1)).toBe(r.chapter);
    }
  });
  it('Ruth Ch. 4 shows 4:1 … 4:22, each once, and nothing after (m5-6-ruth-end-text.png)', () => {
    const v = shown('Megillot', 'Megillat Ruth', 'Ch. 4');
    expect(v).toEqual(Array.from({ length: 22 }, (_, i) => `rut 4:${i + 1}`));
  });
  it('Esther Ch. 10 ends at 10:3, no repeat of 10:2', () => {
    expect(shown('Megillat Esther', 'Megillat Esther', 'Ch. 10')).toEqual(['est 10:1', 'est 10:2', 'est 10:3']);
  });
  it('Shavuot Day 2 haftarah (HAB3:1-3:19) ends at 3:19', () => {
    const o = readings.flatMap((r) => r.options).find((x) => x.parts.some((p) => p.raw === 'HAB3:1-3:19'))!;
    expect(drawn(tabParts(o).find((t) => t.raw === 'HAB3:1-3:19')!)).toEqual(Array.from({ length: 19 }, (_, i) => `hab 3:${i + 1}`));
  });
  it('control: the view\'s rows do include a folded repeat (Eichah Ch. 5: 5:1 … 5:22, then 5:21)', () => {
    expect(shown('Megillot', 'Eichah (Lamentations)', 'Ch. 5')).toEqual([...Array.from({ length: 22 }, (_, i) => `lam 5:${i + 1}`), 'lam 5:21']);
  });
});
