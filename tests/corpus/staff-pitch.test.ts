// tt-ow6: the staff writes each note at the style's PITCHBEND (semitones), spelled with flats, and draws a natural on
// a note whose staff position last held a flat or sharp. Pinned against the original's staff, read note by note off
// tt-handoff/shots/b4/2-noach-haftarah-opening-staff-crop.png (Isa 54:1–2, Noach haftarah, Ashkenazic - Common
// Melody, PITCHBEND -7) and shots/m3d-esther-opening.png (Est 1:2–1:3, Ashkenazic - Binder: No detours, +4).
import { parseReadings, type ReadingRow } from '../../src/core/readings';
import { parseTropedefs } from '../../src/core/melody/tropedef';
import { melodyFor } from '../../src/core/melody/events';
import { TROPEDEF_FILES, defaultStyle, melodyOptsFor, styleType } from '../../src/core/melody/styles';
import { staffItems, type StaffNote } from '../../src/core/staff/model';
import { translitLyrics } from '../../src/core/staff/translit';
import { readData } from '../helpers/data';

const OPTS = { voiceAdj: 0 as const, bpm: 46, endOfAliyah: true }; // = ui/chant.ts CHANT_OPTS
const db = parseReadings(readData('readings.jsonl'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const L = 'CDEFGAB';
/** A note as the staff draws it: letter, the accidental drawn (b, #, n for natural, none), octave. */
const name = (n: StaffNote) => `${L[((n.step % 7) + 7) % 7]}${n.acc ?? (n.natural ? 'n' : '')}${4 + Math.floor(n.step / 7)}`;
function notes(type: string, book: string, ch: number, a: number, z: number) {
  const rows: ReadingRow[] = [];
  for (let v = a; v <= z; v++) rows.push(db.verse(book, ch, v)!);
  const style = defaultStyle(styles, styleType(type))!.style;
  const items = staffItems(melodyFor(rows, style, melodyOptsFor(OPTS, type)), rows, translitLyrics(rows), undefined, style.pitchbend);
  return { style, notes: items.filter((i): i is StaffNote => i.kind === 'note') };
}

it('Isa 54:1–2 (haftarah, Common Melody, PITCHBEND -7): every note of the crop, "Ro" on D4', () => {
  const { style, notes: ns } = notes('Haftarah', 'isa', 54, 1, 2);
  expect(style.name).toBe('Ashkenazic - Common Melody');
  expect(style.pitchbend).toBe(-7);
  // read off the crop, system 1 (Ro-ni … b'-nei-sho-) then system 2 (mei-mah … a-ho-leich)
  const crop = [
    'D4 F4 D4 F4 F4 G4', 'D4 F4 A4 G4', 'D4 A4 G4 G4 G4 D4', 'D4 D4 D4 A4 G4', 'G4 A4 F4', 'G4 G4 C5 Bb4 A4 G4 A4 G4', 'G4 G4 G4',
    'G4 D4 C4 D4 F4', 'D4 D4 F4 D4', 'F4 F4 G4', 'A4 A4 A4 A4 F4 D4', 'D4 G4 Gb4 Gn4 A4 G4', 'D4 G4 G4 G4 G4 F4 E4 D4 F4 D4',
  ].join(' ').split(' ');
  expect(crop).toHaveLength(69);
  expect(ns.slice(0, crop.length).map(name)).toEqual(crop);
  expect(ns[0].lyric?.text).toBe('Ro');
});

it('Est 1:2–1:3 (Binder: No detours, PITCHBEND +4): flats on every altered note, a natural after one', () => {
  const { style, notes: ns } = notes('Esther', 'est', 1, 2, 3);
  expect(style.pitchbend).toBe(4);
  const at = (lyric: string, k = 0) => {
    const i = ns.map((n, j) => (n.lyric?.text === lyric ? j : -1)).filter((j) => j >= 0)[k];
    return i;
  };
  // "a-chash-vei-rosh" … "al" (m3d system 1): B4 B4 B4 B4 A4 G4 Gb4 E4, then al D5
  const r = at('rosh');
  expect(ns.slice(r, r + 5).map(name)).toEqual(['B4', 'A4', 'G4', 'Gb4', 'E4']);
  expect(name(ns[at('al')])).toBe('D5');
  // "ki-sei … mal-chu-to __": D4 A4 Gb4 A4, A4 A4 A4 Gb4 (the flat drawn again)
  const k = at('ki');
  expect(ns.slice(k, k + 8).map(name)).toEqual(['D4', 'A4', 'Gb4', 'A4', 'A4', 'A4', 'A4', 'Gb4']);
  // 1:3 "Bish-nat sha-losh": D4 Gn4 B4 D5
  const b = at('Bish');
  expect(ns.slice(b, b + 4).map(name)).toEqual(['D4', 'Gn4', 'B4', 'D5']);
});
