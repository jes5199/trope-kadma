// Reference batch 28 item 2 (tt-handoff/shots/b28/README.txt, 2026-12-07): staff spelling of a sharp PITCH token.
// The original spells it as a flat both when the style says PREFER_FLATS="TRUE" (N.Schwartz High Holy Days high key,
// D# → E♭5) and when the style has no PREFER_FLATS (Torah Common Melody, g# → A♭4). Only FALSE draws sharps (b40 3,
// staff-b40.test.ts). Notes read off the shots by eye (2x/4x crops): pitch as drawn, `b` flat, `n` natural.
import { parseReadings, type ReadingRow } from '../../src/core/readings';
import { parseTropedefs } from '../../src/core/melody/tropedef';
import { melodyFor } from '../../src/core/melody/events';
import { TROPEDEF_FILES, chosenStyle, melodyOptsFor, styleType } from '../../src/core/melody/styles';
import { staffItems, staffSpelling, type StaffItem, type StaffNote } from '../../src/core/staff/model';
import { translitLyrics } from '../../src/core/staff/translit';
import { readData } from '../helpers/data';

const OPTS = { voiceAdj: 0 as const, bpm: 46, endOfAliyah: true }; // = ui/chant.ts CHANT_OPTS
const db = parseReadings(readData('readings.jsonl'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const L = 'CDEFGAB';
/** `<pitch as drawn>:<lyric or _>`, `r` for a rest */
const token = (it: StaffItem): string => {
  if (it.kind === 'rest') return 'r';
  const n = it as StaffNote;
  return `${L[((n.step % 7) + 7) % 7]}${n.acc ?? (n.natural ? 'n' : '')}${4 + Math.floor(n.step / 7)}:${n.lyric?.text ?? '_'}`;
};
function staff(type: string, name: string, ch: number, a: number, z: number) {
  const rows: ReadingRow[] = [];
  for (let v = a; v <= z; v++) rows.push(db.verse('gen', ch, v)!);
  const style = chosenStyle(styles, styleType(type), name)!;
  expect(style.name).toBe(name);
  const items = staffItems(melodyFor(rows, style, melodyOptsFor(OPTS, type)), rows, translitLyrics(rows), undefined, staffSpelling(style));
  return { style, toks: items.map(token) };
}
/** the run of tokens starting at the k-th note sung on `lyric` */
function at(toks: string[], lyric: string, n: number, k = 0): string[] {
  const i = toks.map((t, j) => (t.endsWith(`:${lyric}`) ? j : -1)).filter((j) => j >= 0)[k];
  expect(i, lyric).toBeGreaterThanOrEqual(0);
  return toks.slice(i, i + n);
}

describe('b28 2: a sharp token is drawn as a flat unless the style says PREFER_FLATS="FALSE"', () => {
  it('2a N.Schwartz High Holy Days high key (PREFER_FLATS="TRUE"), RH Day 1 Gen 21:3 Avraham: F E♭ D C F C (2-schwartz-gen21_3-avraham-Eflat-crop3x.png)', () => {
    const { style, toks } = staff('HiHoliday', 'Ashkenazic - N.Schwartz High Holy Days high key', 21, 1, 4);
    expect(style.flags.PREFER_FLATS).toBe('TRUE');
    expect(style.pitchbend).toBe(0);
    // "av-ra-" ends row 3; "ham" and its melisma open row 4 (the token D# is the second note)
    expect(at(toks, 'av', 3, 1)).toEqual(['C5:av', 'C5:ra', 'F5:ham']); // k=1: 21:2's "l'-av-ra-ham" comes first
    expect(at(toks, 'ham', 6, 1)).toEqual(['F5:ham', 'Eb5:_', 'D5:_', 'C5:_', 'F5:_', 'C5:_']);
  });

  it('2b Torah Common Melody (no PREFER_FLATS), Gen 12:7 w5 l\'zar\'acha: F A♭ A♭ A♭ F A♭ C A♭ | B♭ A♭ G, then ♮A at "tein" (2-common-gen12_7w5-staff.png, 2-common-gen12_7w5-Aflat-crop.png)', () => {
    const { style, toks } = staff('Torah', 'Ashkenazic - Common Melody', 12, 6, 8);
    expect(style.flags.PREFER_FLATS).toBeUndefined();
    expect(style.pitchbend).toBe(0);
    // Row 2's selected word, then row 3's first three notes (the reference's list reads row 3's first as A♭; the shot at 4x
    // has it on the middle line with a flat, B♭4, the token `b-`). The G after A♭ has no natural (its letter never
    // held an accidental); the next A, "e-tein", is drawn ♮A4.
    expect(at(toks, "l'", 14)).toEqual([
      "F4:l'", 'Ab4:zar', 'Ab4:a', 'Ab4:cha', 'F4:_', 'Ab4:_', 'C5:_', 'Ab4:_',
      'Bb4:_', 'Ab4:_', 'G4:_', 'r', 'G4:e', 'An4:tein',
    ]);
  });
});
