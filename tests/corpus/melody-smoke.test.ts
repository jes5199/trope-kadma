// Smoke: the melody engine plays every Torah verse (Gen–Deut, chapter by chapter) with Common Melody / Torah. Outside
// the golden range nothing is checked against an oracle; this pins the diagnostics so a new one is visible.
import { parseReadings } from '../../src/core/readings';
import { melodyFor, type MelodyTrace } from '../../src/core/melody/events';
import { readData } from '../helpers/data';
import { commonMelody } from '../helpers/melody';

it('every Torah verse yields notes for every syllable; diagnostics are exactly the known ones', () => {
  const db = parseReadings(readData('readings.jsonl'));
  let verses = 0, notes = 0;
  const diag: string[] = [];
  for (const b of ['gen', 'exo', 'lev', 'num', 'deu']) for (const ch of db.chapters(b)) {
    const rows = db.chapterVerses(b, ch);
    const tr: MelodyTrace = { units: [], selections: [], diag: [] };
    const ev = melodyFor(rows, commonMelody(), { voiceAdj: 0 }, tr);
    verses += rows.length;
    notes += ev.filter((e) => e.kind === 'note').length;
    expect(ev.every((e) => e.ms > 0 && (e.kind === 'rest' || e.hz > 0))).toBe(true);
    diag.push(...tr.diag.map((d) => `${b} ${d}`));
  }
  expect(verses).toBe(5846);
  expect(notes).toBeGreaterThan(280000);
  expect(diag).toEqual([
    'gen 24:67 w2 syllable 2: no note (filled)', // UNVERIFIED R-ALLOC FILL (double pashta with a syllable between)
  ]);
}, 120_000); // whole-Torah sweep: ~3 s idle, 8+ s at nice 19 on a loaded box
