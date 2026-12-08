// M5 Z on the real data, chanted as Play chants it (default style per type, CHANT_OPTS + the type's flags):
// Psalm 150's barlines fall where m3c-psalm150-staff.png has them; Esther 1:1–3, Isa 54:1–3 and Gen 1:1–5 have none
// (m3d, m3e, m3a); one slur per melisma run over Gen 1:1–2:3, PAZER at 1:21 included (m3b, tt-3k0).
import { parseReadings, type ReadingRow } from '../../src/core/readings';
import { parseTropedefs } from '../../src/core/melody/tropedef';
import { melodyFor } from '../../src/core/melody/events';
import { TROPEDEF_FILES, defaultStyle, melodyOptsFor, styleType } from '../../src/core/melody/styles';
import { staffItems, type StaffItem } from '../../src/core/staff/model';
import { translitLyrics } from '../../src/core/staff/translit';
import { staffDecor } from '../../src/core/staff/decor';
import { layoutSystems } from '../../src/core/staff/layout';
import { drawSystem } from '../../src/ui/staffGeometry';
import { readData } from '../helpers/data';

const OPTS = { voiceAdj: 0 as const, bpm: 46, endOfAliyah: true }; // = ui/chant.ts CHANT_OPTS
const db = parseReadings(readData('readings.jsonl'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
function staff(type: string, book: string, ch: number, a: number, z: number) {
  const rows: ReadingRow[] = [];
  for (let v = a; v <= z; v++) rows.push(db.verse(book, ch, v)!);
  const style = defaultStyle(styles, styleType(type))!.style;
  const events = melodyFor(rows, style, melodyOptsFor(OPTS, type));
  const items = staffItems(events, rows, translitLyrics(rows));
  return { rows, items, style };
}
/** The lyric of the last note before item i (the syllable a bar follows). */
const before = (items: StaffItem[], i: number) => {
  for (let k = i - 1; k >= 0; k--) { const it = items[k]; if (it.kind === 'note' && it.lyric) return it.lyric.text; }
  return null;
};

it('Psalm 150: a bar at every row end (13 rows → 12 bars), after the closing rest, then a double bar', () => {
  const { rows, items, style } = staff('Tehillim', 'psa', 150, 1, 6);
  expect(style.name).toBe('Sephardic - Syrian');
  expect(items.length).toBeGreaterThan(100);
  const d = staffDecor(items, rows, 'Tehillim', { key: 'R1', label: 'Ch. 150' }, { last: true });
  const bars = [...d.bars.keys()];
  // the original: yah | b'kod-sho | u-zo | vig-vu-ro-tav | gud-lo | sho-far | v'-chi-nor | u-ma-chol | v'-u-gav |
  // v'-tzil-tz'-lei-sha-ma | t'-ru-ah | t'-ha-leil yah | ha-l'-lu-yah ||
  expect(bars.map((i) => before(items, i))).toEqual(['yah', 'sho', 'zo', 'tav', 'lo', 'far', 'nor', 'chol', 'gav', 'ma', 'ah', 'yah']);
  for (const i of bars) expect(items[i - 1].kind, `item ${i - 1}`).toBe('rest'); // the bar follows the row's rest
  // the revia "hal'luhu" and the dechi "Hal'luhu" rest without a bar
  const rests = items.map((it, i) => (it.kind === 'rest' ? i + 1 : -1)).filter((i) => i > 0 && i < items.length);
  expect(rests.length).toBeGreaterThan(bars.length + 5);
  expect(d.end).toBe('double');
  expect(d.marker).toBe('R1');
  const systems = layoutSystems(items, rows, 1500, (t) => t.length * 7, d);
  expect(systems.flatMap((s) => s.bars).map((b) => b.kind)).toEqual([...Array(12).fill('single'), 'double']);
  expect(systems.flatMap((s) => s.verseLabels).filter((l) => l.marker).map((l) => [l.label, l.marker])).toEqual([['150:1', 'R1']]);
});

it('Esther 1:1–3, Isa 54:1–3 (haftarah), Gen 1:1–5: no barline, no end bar; R1 / R1 / no marker', () => {
  const cases = [
    ['Esther', 'est', 1, 1, 3, { key: 'R1', label: 'Ch. 1' }, 'R1'],
    ['Haftarah', 'isa', 54, 1, 3, { key: 'R1', label: 'Section 1' }, 'R1'],
    ['Torah', 'gen', 1, 1, 5, { key: 'KOHEN', label: 'Rishon' }, null],
  ] as const;
  for (const [type, book, ch, a, z, part, marker] of cases) {
    const { rows, items } = staff(type, book, ch, a, z);
    expect(items.length, type).toBeGreaterThan(50);
    // their rows have `?` breaks too (positive control: the rule would fire if the type were barred)
    expect(staffDecor(items, rows, 'Tehillim', part, { last: false }).bars.size, type).toBeGreaterThan(0);
    const d = staffDecor(items, rows, type, part, { last: false });
    expect(d.bars.size, type).toBe(0);
    expect(d.end, type).toBeNull();
    expect(d.marker, type).toBe(marker);
  }
});

it('Gen 1:1–2:3: one slur per melisma run, never one per pair; PAZER on ha-ro-me-set (1:21) is one slur over its seven notes', () => {
  const all = [...staff('Torah', 'gen', 1, 1, 31).rows, ...[1, 2, 3].map((v) => db.verse('gen', 2, v)!)];
  const its = staffItems(melodyFor(all, defaultStyle(styles, 'Torah')!.style, OPTS), all, translitLyrics(all));
  const runs = its.filter((it, i) => it.kind === 'note' && it.slurToNext && !(its[i - 1]?.kind === 'note' && (its[i - 1] as { slurToNext: boolean }).slurToNext)).length;
  const pairs = its.filter((it) => it.kind === 'note' && it.slurToNext).length;
  const measure = (t: string) => t.length * 7;
  const slursAt = (w: number) => {
    const systems = layoutSystems(its, all, w, measure);
    return { n: systems.length, slurs: systems.reduce((s, sys) => s + drawSystem(sys, { measure }).slurs.length, 0) };
  };
  expect(runs).toBeGreaterThan(100);
  expect(pairs).toBeGreaterThan(runs);
  expect(slursAt(1e7)).toEqual({ n: 1, slurs: runs });
  // systems now break inside words (tt-3k0), so a run may be cut by a break: each piece of two notes or more keeps its
  // own slur, a lone note none; at most one run per break changes
  const at = slursAt(1500);
  expect(Math.abs(at.slurs - runs)).toBeLessThanOrEqual(at.n - 1);
  // PAZER, 1:21: the syllable "me" and its continuations under one slur. Six extenders, as the lyric golden
  // (staff-lyrics-gen1_1-2_3.txt, transcribed from the original's pages) has them; OBSERVED batch 3 says "five".
  const v21 = its.findIndex((it) => it.verse === 20 && it.kind === 'note' && it.lyric?.text === 'me');
  expect(v21).toBeGreaterThan(0);
  let k = v21;
  while (its[k].kind === 'note' && (its[k] as { slurToNext: boolean }).slurToNext) k++;
  expect(k - v21 + 1).toBe(7);
  const sys = layoutSystems(its, all, 1500, measure).find((x) => x.items.some((p) => p.item === its[v21]))!;
  const d = drawSystem(sys, { measure });
  const cx = (j: number) => d.heads.find((h) => h.ev === its[j].ev)!.cx;
  const path = d.slurs.find((p) => p.startsWith(`M${cx(v21) + 1} `));
  expect(path, 'a slur starts at "me"').toBeDefined();
  expect(path!.endsWith(` ${cx(k) - 1} ${/ (\S+)$/.exec(path!)![1]}`), 'and ends at its last continuation').toBe(true);
  expect(d.slurs.filter((p) => { const x = Number(/^M(\S+)/.exec(p)![1]); return x > cx(v21) + 1 && x < cx(k); })).toEqual([]);
});
