// Reference batch 32 item 4 (tt-handoff/shots/b32/README.txt, SHA256SUMS verified): the staff of D'varim "Haftarah - Eichah
// Melody" with Eichah Melody = "Ashkenazic - Rosen/JTS" (isa1_2w1-staff.png: Isa 1:1–1:4, 1:2 w1 selected;
// isa1_21w1-staff.png: Isa 1:18–1:22, 1:21 w4 kir-yah selected), and b25 3a-open-half.png (the same passage in the
// default "Ashkenazic - Spiro"). Notes read off the shots by eye (3x crops): pitch as drawn, `b` flat, `n` natural.
//   STAFF-AUX-BEND: the Eichah verses are drawn as sung, at PITCHBEND 0: not the haftarah's −7 (ours was: Isa 1:2 drawn
//   a fifth low, E♭3 A♭3 for B♭3 E♭4) and not the Eichah style's own (Spiro +4 would give D5 for B♭4).
//   Flats: Rosen/JTS has no PREFER_FLATS and 53 sharp tokens; its `d#` (Isa 1:2 v'-ha-a-zi-ni) is drawn E♭4, so b28's
//   "absent = flats" holds for it too.
//   R1: the maroon "R1" over 1:1 is the R section's key (decor.ts R-MARK partMarker), as on Isa 54:1.
//   Status: "(ISA 1:2)  Trope: MAPACH", "(ISA 1:21)  Trope: TIPCHA" (isa1_2w1-status.png, isa1_21w1-status.png).
import { parseReadings, type ReadingRow } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { parseSedrot, tabParts } from '../../src/core/catalog/sedrot';
import { melodyFor, type MelodyEvent } from '../../src/core/melody/events';
import { auxMelody } from '../../src/core/melody/auxMelody';
import { TROPEDEF_FILES, chosenStyle, melodyOptsFor } from '../../src/core/melody/styles';
import { staffItems, staffSpelling, type StaffItem, type StaffNote } from '../../src/core/staff/model';
import { partMarker } from '../../src/core/staff/decor';
import { translitLyrics } from '../../src/core/staff/translit';
import { status } from '../helpers/status';
import { readData } from '../helpers/data';

const OPTS = { voiceAdj: 0 as const, bpm: 46, endOfAliyah: true }; // = ui/chant.ts CHANT_OPTS
const db = parseReadings(readData('readings.jsonl'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const DV_E = sedrot.find((r) => r.name === "D'varim")!.options.find((o) => o.name === 'Haftarah - Eichah Melody')!;
const HAFT = chosenStyle(styles, 'Haftarah', undefined)!;
const ROSEN = chosenStyle(styles, 'Eichah', 'Ashkenazic - Rosen/JTS')!;
const SPIRO = chosenStyle(styles, 'Eichah', undefined)!;
const L = 'CDEFGAB';
const token = (it: StaffItem): string => {
  if (it.kind === 'rest') return 'r';
  const n = it as StaffNote;
  return `${L[((n.step % 7) + 7) % 7]}${n.acc ?? (n.natural ? 'n' : '')}${4 + Math.floor(n.step / 7)}:${n.lyric?.text ?? '_'}`;
};
const rows: ReadingRow[] = Array.from({ length: 27 }, (_, k) => db.verse('isa', 1, k + 1)!);
const events = (aux: Style) => melodyFor(rows, HAFT, { ...melodyOptsFor(OPTS, 'Haftarah'), aux: auxMelody(DV_E, db, aux)! });
const toks = (ev: MelodyEvent[], st: Style = HAFT) => staffItems(ev, rows, translitLyrics(rows), undefined, staffSpelling(st)).map(token);
/** the run of `n` tokens from the k-th note sung on `lyric` */
function at(t: string[], lyric: string, n: number, k = 0): string[] {
  const i = t.map((x, j) => (x.endsWith(`:${lyric}`) ? j : -1)).filter((j) => j >= 0)[k];
  expect(i, lyric).toBeGreaterThanOrEqual(0);
  return t.slice(i, i + n);
}

const ISA_1_1 = ['D4:Cha', 'A4:zon', 'G4:_', 'r', "D4:y'", 'D4:sha', 'Bb4:ya', 'A4:hu'];
const ROSEN_1_2 = ['Bb3:Shim', 'Eb4:u', 'G4:sha', 'C5:ma', 'Bb4:yim', 'r', "Eb4:v'", 'Eb4:ha', 'Eb4:a', 'Eb4:zi', 'Eb4:ni', 'G4:e', 'Eb4:retz', 'r',
  'Ab4:ki', 'Ab4:a', 'Ab4:do', 'Ab4:nay', 'G4:_', 'F4:_'];
const ROSEN_1_21 = ['G4:Ei', 'C5:chah', 'Bb4:_', 'r', 'Eb4:ha', "Eb4:y'", 'Eb4:tah', "F4:l'", 'F4:zo', 'G4:nah', 'Eb4:_', 'r',
  'Ab4:kir', 'Ab4:yah', 'G4:_', 'F4:_', 'r', 'C4:ne', 'C4:e', 'F4:ma', 'Eb4:nah', 'D4:_', 'C4:_'];
// b32b: Isa 1:27 Tzi-yon b'-mish-pat ti-pa-de | v'-sha-ve-ha bitz-da-kah (two rows), ending at the double bar
const ISA_1_27 = ['C5:Tzi', 'D5:yon', 'r', "An4:b'", 'A4:mish', 'A4:pat', 'C5:ti', 'C5:pa', 'En5:de', 'D5:_', 'r',
  "D5:v'", 'D5:sha', 'D5:ve', 'G5:_', 'D5:ha', 'r', 'E5:bitz', 'E5:da', 'E5:kah', 'D5:_', 'E5:_', 'D5:_', 'r'];
// ... preceded by the end of 1:26 (Rosen/JTS, at 0): kir-yah A♭4 A♭4 G4 F4, ne-e-ma-nah F4 F4 F4 E♭4 D4 C4
const ISA_1_26_27 = ['Ab4:kir', 'Ab4:yah', 'G4:_', 'F4:_', 'r', 'F4:ne', 'F4:e', 'F4:ma', 'Eb4:nah', 'D4:_', 'C4:_', 'r', ...ISA_1_27];
const SPIRO_1_2 =['Bb4:Shim', 'Bb4:u', 'G4:_', 'Eb4:_', 'G4:sha', 'C5:ma', 'Bb4:yim', 'r', "Bb3:v'", 'Bb3:ha'];

describe('b32 4: the Eichah-melody haftarah\'s staff', () => {
  it('Isa 1:1 (standard melody) is drawn at the haftarah\'s PITCHBEND −7, as before (isa1_2w1-staff.png row 1)', () => {
    expect(toks(events(ROSEN)).slice(0, 8)).toEqual(ISA_1_1);
  });
  it('Rosen/JTS Isa 1:2 Shim-u … ki a-do-nay: B♭3 E♭4 G4 C5 B♭4 | E♭4×5 G4 E♭4 | A♭4×4 G4 F4 (isa1_2w1-staff.png rows 2–3); the `d#` drawn E♭4', () => {
    const ev = events(ROSEN);
    const i = ev.findIndex((e) => e.kind === 'note' && e.verse.verse === 2);
    expect(ev.slice(i + 6, i + 11).map((e) => (e.kind === 'note' ? e.pitch : 'r'))).toEqual(['d#', 'd#', 'd#', 'd#', 'd#']);
    expect(ROSEN.flags.PREFER_FLATS).toBeUndefined();
    expect(at(toks(ev), 'Shim', ROSEN_1_2.length)).toEqual(ROSEN_1_2);
  });
  it('Rosen/JTS Isa 1:21 Ei-chah … kir-yah ne-e-ma-nah (isa1_21w1-staff.png row 3)', () => {
    expect(at(toks(events(ROSEN)), 'Ei', ROSEN_1_21.length)).toEqual(ROSEN_1_21);
  });
  it('Spiro (PITCHBEND +4) Isa 1:2 is drawn at 0 too: B♭4 B♭4 G4 E♭4 … v\'-ha B♭3 (b25 3a-open-half.png)', () => {
    expect(SPIRO.pitchbend).toBe(4);
    expect(at(toks(events(SPIRO)), 'Shim', SPIRO_1_2.length)).toEqual(SPIRO_1_2);
  });
  it('red (STAFF-AUX-BEND out: every note at the haftarah\'s −7, the old drawing): Isa 1:2 a fifth low', () => {
    const t = toks(events(ROSEN).map((e) => ({ ...e, bend: undefined })));
    expect(at(t, 'Shim', 5)).toEqual(['Eb3:Shim', 'Ab3:u', 'C4:sha', 'F4:ma', 'Eb4:yim']);
    expect(at(t, 'Shim', 5)).not.toEqual(ROSEN_1_2.slice(0, 5));
  });
  it('red (the aux style\'s own PITCHBEND): Spiro at +4 would draw D5 for Shim', () => {
    const t = toks(events(SPIRO).map((e) => (e.kind === 'note' && e.bend === 0 ? { ...e, bend: SPIRO.pitchbend } : e)));
    expect(at(t, 'Shim', 2)).toEqual(['D5:Shim', 'D5:u']);
  });
  it('red (sharps): spelled as PREFER_FLATS="FALSE" the `d#` would be D♯4', () => {
    const t = toks(events(ROSEN), { ...HAFT, flags: { ...HAFT.flags, PREFER_FLATS: 'FALSE' } });
    expect(at(t, "v'", 2)).toEqual(["D#4:v'", 'D#4:ha']);
  });
  // b32b 1 (tt-handoff/shots/b32b, SHA256SUMS verified): isa1_27w1-staff.png (1:27 w1 Tzi-yon selected), the 2x crop
  // isa1_27-notes-crop2x.png and isa1_1-staff.png. Note heads located by pixel against the staff lines (lines every 8 px,
  // F5 E4 at y 35..67 on row 1). The reference's eye reading (Tzi-yon C5 C5; ♮ on B and E) was approximate: yon sits ON the
  // D5 line, and the first ♮ is on A4 (the space under the middle line), after 1:26's A♭4 on the same row.
  it('b32b: the end of 1:26 (Rosen/JTS) low, then Isa 1:27 (standard melody) drawn at PITCHBEND 0, a fifth above 1:1, A♮4 and E♮5 (isa1_27w1-staff.png)', () => {
    const t = toks(events(ROSEN));
    expect(t.slice(-ISA_1_26_27.length)).toEqual(ISA_1_26_27);
  });
  it('b32b: Spiro (b25 3a\'s style) draws the same 1:27', () => {
    const t = toks(events(SPIRO));
    expect(t.slice(-ISA_1_27.length)).toEqual(ISA_1_27);
  });
  it('red (1:27 back at the haftarah\'s −7, the register of 1:1): Tzi-yon would be F4 G4', () => {
    const t = toks(events(ROSEN).map((e) => (e.kind === 'note' && e.verse.verse === 27 ? { ...e, bend: undefined } : e)));
    expect(at(t, 'Tzi', 2)).toEqual(['F4:Tzi', 'G4:yon']);
    expect(t.slice(-ISA_1_27.length)).not.toEqual(ISA_1_27);
  });
  it('the maroon "R1" over 1:1: the R section\'s key (R-MARK)', () => {
    expect(tabParts(DV_E).map((p) => [p.key, partMarker(p)])).toEqual([['R1', 'R1']]);
  });
  it('status bar: Isa 1:2 w1 MAPACH, Isa 1:21 w4 TIPCHA, Isa 1:27 w1 TIPCHA (b32b); red: w3 of 1:21 and w2 of 1:27 are not TIPCHA', () => {
    expect(status('isa', 1, 2, 1, HAFT)).toBe('(ISA 1:2)  Trope: MAPACH');
    expect(status('isa', 1, 21, 4, HAFT)).toBe('(ISA 1:21)  Trope: TIPCHA');
    expect(status('isa', 1, 21, 3, HAFT)).not.toBe('(ISA 1:21)  Trope: TIPCHA');
    expect(status('isa', 1, 27, 1, HAFT)).toBe('(ISA 1:27)  Trope: TIPCHA'); // b32b isa1_27w1-status.png
    expect(status('isa', 1, 27, 2, HAFT)).not.toBe('(ISA 1:27)  Trope: TIPCHA');
  });
});
