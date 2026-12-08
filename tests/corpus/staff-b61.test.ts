// Reference batch 61 (tt-handoff/shots/b61/README.txt, TT6 6.0.422, 2026-12-08, SHA256SUMS verified): the staff pane in the
// five b61-*-full.png shots, Common Melody, the reading as opened (its first word selected; the Mikeitz shot at the Maftir
// tab, whose first system opens with Gen 44:17's tail "el-a-vi-CHEM" and then 7:54 under the "Maftir" label).
// The first two systems of each (the Mikeitz one from 7:54 to the second system's "mish-") were read by eye off the shot
// (crops at 2x), as in staff-b54: `<pitch>/<glyph>[(]:<lyric>`, the pitch as drawn (`b` the flat drawn), `(` slurred to
// the next note, CAPS = bold, `-` a hyphen after, `_` an extender, `r<glyph>` a rest. All five matched at the first run.
import { parseReadings, type ReadingRow } from '../../src/core/readings';
import { parseTropedefs } from '../../src/core/melody/tropedef';
import { melodyFor } from '../../src/core/melody/events';
import { TROPEDEF_FILES, chosenStyle, melodyOptsFor } from '../../src/core/melody/styles';
import { staffItems, staffSpelling, type StaffItem, type StaffNote } from '../../src/core/staff/model';
import { translitLyrics } from '../../src/core/staff/translit';
import { readData } from '../helpers/data';

const OPTS = { voiceAdj: 0 as const, bpm: 46, endOfAliyah: true }; // = ui/chant.ts CHANT_OPTS
const db = parseReadings(readData('readings.jsonl'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const CM = 'Ashkenazic - Common Melody';
const L = 'CDEFGAB';
const token = (it: StaffItem): string => {
  const g = `${it.glyph.base}${it.glyph.dots ? '.' : ''}`;
  if (it.kind === 'rest') return `r${g}`;
  const n = it as StaffNote;
  const q = n.quarter > 0 ? '^' : n.quarter < 0 ? 'v' : '';
  const p = `${L[((n.step % 7) + 7) % 7]}${n.acc ?? (n.natural ? 'n' : '')}${q}${4 + Math.floor(n.step / 7)}`;
  const ly = n.lyric ? (n.lyric.bold ? n.lyric.text.toUpperCase() : n.lyric.text) + (n.lyric.hyphenAfter ? '-' : '') : '_';
  return `${p}/${g}${n.slurToNext ? '(' : ''}:${ly}`;
};
const verses = (book: string, ch: number, a: number, b: number): ReadingRow[] => Array.from({ length: b - a + 1 }, (_, i) => db.verse(book, ch, a + i)!);
function staff(rows: ReadingRow[], type: 'Torah' | 'Haftarah'): string[] {
  const style = chosenStyle(styles, type, CM)!;
  expect(style.name.trim()).toBe(CM);
  return staffItems(melodyFor(rows, style, melodyOptsFor(OPTS, type)), rows, translitLyrics(rows), undefined, staffSpelling(style)).map(token);
}

const SHOTS: { file: string; rows: () => ReadingRow[]; type: 'Torah' | 'Haftarah'; systems: string[] }[] = [
  { file: 'b61-1kgs7-chanukah2-full.png', rows: () => verses('1ki', 7, 40, 50), type: 'Haftarah', systems: [
    "D4/e:Va- Bb4/e.:YA- A4/e:as G4/e:chi- A4/e.(:ROM F4/e:_ re. D4/e:et- A4/e.(:ha- G4/e:_ G4/e:ki- G4/e:yo- A4/e.(:ROT F4/e:_ re. F4/t:v'- F4/s.:et- F4/s.:ha- F4/s.:ya- G4/e.:IM re D4/t:v'- D4/s.:et- D4/s.:ha- D4/s.:miz- F4/s.:ra- A4/e.(:KOT G4/e:_ rq D4/e:vay- G4/e:CHAL G4/e:chi- G4/e.(:RAM F4/e(:_ E4/e(:_ D4/e(:_ F4/e.(:_ D4/q:_ re",
    "D4/e:la- D4/e:a- A4/e.(:SOT G4/e.:_ rs. G4/s.:et- G4/s.:kol- G4/s.:ha- G4/t:m'- G4/s.:la- A4/e.(:CHAH F4/e:_ re. D4/e:a- F4/e(:SHER D4/e.:_ G4/e:a- D4/e.(:SAH C4/e(:_ D4/e(:_ F4/e:_ rs. D4/e:la- F4/e:ME- D4/e:lech F4/t:sh'- F4/e:lo- G4/e.:MO re A4/e:BEIT A4/e:a- A4/e:do- F4/e(:NAY D4/q:_ rq. D4/e:A- D4/e:mu- Bb4/e.(:DIM",
  ] },
  { file: 'b61-num7-day2-full.png', rows: () => verses('num', 7, 18, 29), type: 'Torah', systems: [
    "G4/e:Ba- C5/e.(:YOM A4/e:_ rs. A4/e:ha- A4/e:shei- C5/e.(:NI G4/e:_ re. G4/e:hik- A4/e(:RIV G4/q:_ re G4/t.:n'- G4/e:tan- F4/e:EIL C4/e:ben- C4/e:tzu- G4/e.:AR rq G4/t.:n'- A4/e(:SI G4/q:_ re G4/e:yi- G4/e:sa- A4/e.(:CHAR F4/q:_ rq. A4/e:Hik- C5/e:RIV A4/e:et- A4/e:kor- A4/e:ba- D5/e(:NO C5/e:_ rs G4/e:ka-",
    "G4/e:a- G4/e:rat- G4/s.(:KE- C5/s:_ A4/e:sef G4/e:a- G4/q.(:CHAT A4/e(:_ G4/e(:_ F4/e(:_ E4/e(:_ D4/e.:_ re G4/t.:sh'- G4/e:lo- Bb4/e(:SHIM A4/e:_ G4/e:u- G4/e:mei- G4/q(:AH F4/e(:_ E4/e(:_ D4/e(:_ E4/e(:_ D4/e(:_ C4/e:_ rs. D4/e:mish- D4/e:ka- A4/e.(:LAH G4/e.:_ rq D4/e:miz- G4/s(:RAK D4/s(:_ G4/e:_ G4/e:e- C5/e.(:CHAD",
  ] },
  { file: 'b61-num7-day4-full.png', rows: () => verses('num', 7, 30, 41), type: 'Torah', systems: [
    "G4/e:Ba- C5/e.(:YOM A4/e:_ rs. A4/e:ha- A4/t:r'- A4/e:vi- C5/e.(:I G4/e:_ re. G4/e:na- A4/e(:SI G4/q:_ re G4/e:liv- F4/e:NEI C4/t.:r'- C4/e:u- G4/e.:VEIN rq G4/e:e- G4/e:li- A4/e(:TZUR G4/q:_ re G4/e:ben- G4/t:sh'- G4/e:dei- A4/e.(:UR F4/q:_ rq. G4/e:Kor- G4/e:ba- A4/q(:NO G4/e(:_ F4/e(:_ G4/e(:_ A4/e.:_",
    "rs G4/e:ka- G4/e:a- G4/e:rat- G4/s.(:KE- C5/s:_ A4/e:sef G4/e:a- G4/q.(:CHAT A4/e(:_ G4/e(:_ F4/e(:_ E4/e(:_ D4/e.:_ re G4/t.:sh'- G4/e:lo- Bb4/e(:SHIM A4/e:_ G4/e:u- G4/e:mei- G4/q(:AH F4/e(:_ E4/e(:_ D4/e(:_ E4/e(:_ D4/e(:_ C4/e:_ rs. D4/e:mish- D4/e:ka- A4/e.(:LAH G4/e.:_ rq D4/e:miz- G4/s(:RAK D4/s(:_ G4/e:_ G4/e:e-",
  ] },
  { file: 'b61-mikeitz-maftir-day8-full.png', rows: () => verses('num', 7, 54, 89), type: 'Torah', systems: [
    // from 7:54 (the first system's second half) to the second system's "mish-"
    "G4/e:Ba- C5/e.(:YOM A4/e:_ rs. A4/e:ha- A4/t:sh'- A4/e:mi- C5/e.(:NI G4/e:_ re. G4/e:na- A4/e(:SI G4/q:_ re G4/e:liv- F4/e:NEI C4/t.:m'- C4/e:na- G4/e.:SHE rq G4/e:gam- G4/e:li- A4/e(:EIL G4/q:_ re G4/e:ben- G4/t:p'- G4/e:dah- A4/e.(:TZUR F4/q:_ rq.",
    "G4/e:Kor- G4/e:ba- A4/q(:NO G4/e(:_ F4/e(:_ G4/e(:_ A4/e.:_ rs G4/e:ka- G4/e:a- G4/e:rat- G4/s.(:KE- C5/s:_ A4/e:sef G4/e:a- G4/q.(:CHAT A4/e(:_ G4/e(:_ F4/e(:_ E4/e(:_ D4/e.:_ re G4/t.:sh'- G4/e:lo- Bb4/e(:SHIM A4/e:_ G4/e:u- G4/e:mei- G4/q(:AH F4/e(:_ E4/e(:_ D4/e(:_ E4/e(:_ D4/e(:_ C4/e:_ rs. D4/e:mish-",
  ] },
  { file: 'b61-day7-rc-full.png', rows: () => verses('num', 28, 1, 15), type: 'Torah', systems: [
    "C4/e:Vay- C4/e:da- G4/e(:BEIR E4/e:_ G4/e:a- G4/e:do- A4/e(:NAY G4/q:_ re C4/e:el- C4/e:mo- G4/e(:SHE E4/e:_ G4/e:lei- A4/e.(:MOR F4/q:_ rq. C5/e.:TZAV rs. G4/e:et- G4/t.:b'- F4/e(:NEI G4/e(:_ A4/e:_ A4/e:yis- A4/e:ra- C5/e.(:EIL G4/e:_ re. G4/t:v'- G4/e:a- G4/e:mar- A4/e(:TA G4/q:_ re C4/e:a- C4/e:lei-",
    "G4/e.:HEM rq A4/e:et- A4/e:kor- A4/e:ba- C5/e:NI A4/e:lach- D5/e(:MI C5/e:_ rs G4/t.:l'- G4/e:i- G4/q.(:SHAY A4/e(:_ G4/e(:_ F4/e(:_ E4/e(:_ D4/e.:_ re C5/e.:REI- C5/e:ach rs. A4/e:ni- A4/e:cho- C5/e.(:CHI G4/e:_ re. G4/e:tish- G4/t.:m'- C5/e(:RU A4/s(:_ C5/s(:_ A4/e(:_ G4/e:_ re. C4/t.:l'- C4/e:hak- G4/e(:RIV E4/e:_ A4/e(:LI",
  ] },
];

describe('b61: the Hanukkah readings\' first two staff systems (Common Melody) = the shots, note for note', () => {
  it.each(SHOTS.map((s) => [s.file, s] as const))('%s', (_f, s) => {
    const want = s.systems.join(' ').split(' ');
    expect(want.length).toBeGreaterThan(60);
    expect(staff(s.rows(), s.type).slice(0, want.length)).toEqual(want);
  });
  it('red: Day 2 is not Day 4 (r\'-vi-I vs shei-NI), and the haftarah in the Torah melody is not the shot', () => {
    const d2 = SHOTS[1].systems.join(' ').split(' ');
    expect(staff(verses('num', 7, 30, 41), 'Torah').slice(0, d2.length)).not.toEqual(d2);
    const k = SHOTS[0].systems.join(' ').split(' ');
    expect(staff(verses('1ki', 7, 40, 50), 'Torah').slice(0, k.length)).not.toEqual(k);
  });
});
