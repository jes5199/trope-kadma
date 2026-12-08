// Reference batch 43 (tt-handoff/shots/b43/README.txt, TT6 6.0.422, SHA256SUMS verified): staff items 5, 6 and 7.
//   5  Esther 4:5 (the default "Ashkenazic - Binder: No detours "): est4_5w12-staff.png, est4_5-mah-lyrics-crop3x.png
//   6  Torah Tutorial "The melody of End of Book phrases" (16B, Common Melody): 6-eob-p2-staff-top.png / -scrolled.png,
//      6-eob-phrase1-rest-crop4x.png, 6-eob-end-bar-crop4x.png; "End of Book phrase exercises with words": 6-eob-p3-half.png;
//      the Blessing lesson's notice: 6x-torahblessing-notice.png
//   7  "Ashkenazic - Wolff/Portnoy" (PREFER_FLATS="FALSE", PITCHBEND 0, AUDIOPITCHBEND 1), Gen 1:1–1:5: 7-wolff-staff.png,
//      7-wolff-gen1_4-sharp-crop3x.png
// Token as in staff-b40: `<pitch>/<glyph>[(]:<lyric>`, the pitch as drawn (`#`, `b`, `n` = the accidental drawn), `(`
// slurred to the next note, the lyric in CAPS when bold, `-` a hyphen after, `_` an extender; `r<glyph>` a rest.
import fs from 'node:fs';
import path from 'node:path';
import { parseReadings, type ReadingRow } from '../../src/core/readings';
import { parseTropedefs } from '../../src/core/melody/tropedef';
import { melodyFor } from '../../src/core/melody/events';
import { TROPEDEF_FILES, chosenStyle, defaultStyle, firstOpenDialog, hasFirstOpenDialog, melodyOptsFor, styleType } from '../../src/core/melody/styles';
import { staffItems, staffSpelling, type StaffItem, type StaffNote } from '../../src/core/staff/model';
import { translitLyrics } from '../../src/core/staff/translit';
import { parseTraining, isWrapped, lessonVerse } from '../../src/core/tutor/training';
import { parseExercises } from '../../src/core/tutor/exercises';
import { loadHebNames } from '../../src/core/tutor/hebNames';
import { decodeText } from '../../src/core/tutor/decode';
import { exerciseStaff, prepareLine, tutorDecor } from '../../src/ui/tutor/exerciseChant';
import { dataDir, readData } from '../helpers/data';

const OPTS = { voiceAdj: 0 as const, bpm: 46, endOfAliyah: true }; // = ui/chant.ts CHANT_OPTS
const db = parseReadings(readData('readings.jsonl'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const L = 'CDEFGAB';

const token = (it: StaffItem, dots = true): string => {
  const g = `${it.glyph.base}${dots && it.glyph.dots ? '.' : ''}`;
  if (it.kind === 'rest') return `r${it.glyph.base}${it.glyph.dots ? '.' : ''}`;
  const n = it as StaffNote;
  const p = `${L[((n.step % 7) + 7) % 7]}${n.acc ?? (n.natural ? 'n' : '')}${4 + Math.floor(n.step / 7)}`;
  const ly = n.lyric ? (n.lyric.bold ? n.lyric.text.toUpperCase() : n.lyric.text) + (n.lyric.hyphenAfter ? '-' : '') : '_';
  return `${p}/${g}${n.slurToNext ? '(' : ''}:${ly}`;
};
const split = (systems: string[]) => systems.join(' ').split(' ');

function reading(type: string, name: string | undefined, book: string, spans: Array<[number, number, number]>, spell = true) {
  const rows: ReadingRow[] = spans.flatMap(([ch, a, z]) => Array.from({ length: z - a + 1 }, (_, i) => db.verse(book, ch, a + i)!));
  const style = chosenStyle(styles, styleType(type), name)!;
  return { style, items: staffItems(melodyFor(rows, style, melodyOptsFor(OPTS, type)), rows, translitLyrics(rows), undefined, spell ? staffSpelling(style) : undefined) };
}

// ─────────────────────────── 5: Esther 4:5 "mah-"
describe('b43 5: Esther 4:5, the accentless maqaf sub-word MAH- prints "mah-" (final he after patach: "h")', () => {
  // est4_5-mah-lyrics-crop3x.png and est4_5w12-staff.png system 2 (read at 3x): "la- da- at mah- ze __ 𝄾 v'- al- mah- ze __ 𝄽."
  const SHOT = "B4/e:la- B4/e:DA- B4/e:at B4/e:mah- B4/e(:ZE E4/e:_ re C5/t:v'- C5/e:al- C5/e:mah- B4/q(:ZE A4/q:_ rq.";
  it('the verse\'s last two words, note for note', () => {
    const { style, items } = reading('Esther', undefined, 'est', [[4, 1, 6]]);
    expect(style.name).toBe('Ashkenazic - Binder: No detours ');
    const t = items.map((x) => token(x)), want = SHOT.split(' ');
    const at = t.findIndex((x, i) => x === want[0] && t[i + 1] === want[1] && t[i + 3] === want[3]);
    expect(at).toBeGreaterThan(0);
    expect(t.slice(at, at + want.length)).toEqual(want);
    expect(items[at].verse).toBe(4); // 4:5 (rows 4:1–4:6)
  });
});

// ─────────────────────────── 6: the Torah tutor's End of Book staff
const heb = loadHebNames(readData('encodings/tropenames3.xml'));
const sets = parseTraining(readData('encodings/training.xml'));
const lessonOf = (set: string, name: string) => sets.find((s) => s.name === set)!.lessons.find((x) => x.name === name)!;
function tutorStaff(set: string, name: string) {
  const l = lessonOf(set, name);
  const f = fs.readdirSync(path.join(dataDir, 'tutorials')).find((x) => x.toLowerCase() === `${l.exercises!.toLowerCase()}.txt`)!;
  const ex = parseExercises(decodeText(new Uint8Array(fs.readFileSync(path.join(dataDir, 'tutorials', f)))), l.twoLine, isWrapped(l))[0];
  const st = chosenStyle(styles, styleType(l.type), undefined)!;
  const prepared = prepareLine(ex.reveal ?? ex.show, heb, st.encoding, l.type, lessonVerse(l));
  return { lesson: l, style: st, prepared, items: exerciseStaff(prepared, st, l.type) };
}

describe('b43 6: Torah Tutorial, End of Book (16B): no bar between phrases, the double bar at the end (R-TUTOR-BARS)', () => {
  // 6-eob-p2-staff-top.png systems 1–2 and -scrolled.png system 3 (read at 2x; the rest and end bar at 4x). Dots are not
  // compared on notes: at this size a dot on a slurred sixteenth is hidden under the slur (phrase1-rest-crop4x).
  const SHOT = [
    'E4/e:Meir- G4/e:CHA G4/e:tip- G4/e(:CHA A4/s(:_ G4/s(:_ E4/e(:_ F4/s(:_ E4/e(:_ C4/q:_ re C4/e:sof- C5/e(:pa- C5/e(:_ C5/e:_ C5/e(:SUK D5/s(:_ C5/s(:_ G4/e:_ rq. G4/e:tip- G4/e(:CHA A4/s(:_ G4/s(:_ E4/e(:_',
    'F4/s(:_ E4/e(:_ C4/q:_ re C4/e:sof- C5/e(:pa- C5/e(:_ C5/e:_ C5/e(:SUK D5/s(:_ C5/s(:_ G4/e:_ rq. G4/e:tip- G4/e(:CHA A4/s(:_ G4/s(:_ E4/e(:_ F4/s(:_ E4/e(:_ C4/q:_ re C4/e:meir- C4/e:CHA C4/e:sof-',
    'C5/e(:pa- C5/e(:_ C5/e:_ C5/e(:SUK D5/s(:_ C5/s(:_ G4/e:_ rq.',
  ];
  it('the three phrases (MERCHA TIPCHA SOF PASUK / TIPCHA SOF PASUK / TIPCHA MERCHA SOF PASUK), note for note', () => {
    const { lesson, style, prepared, items } = tutorStaff('Torah Tutorial', 'The melody of End of Book phrases');
    expect([lesson.type, style.name, prepared.rows.length]).toEqual(['Torah', 'Ashkenazic - Common Melody', 3]);
    expect(items.map((x) => token(x, false))).toEqual(split(SHOT));
  });
  it('no single bar after either phrase\'s dotted quarter rest; one double bar after the last rest; no labels', () => {
    const { lesson, items } = tutorStaff('Torah Tutorial', 'The melody of End of Book phrases');
    const d = tutorDecor(items, lesson.type);
    const ends = items.flatMap((it, i) => (i > 0 && it.verse !== items[i - 1].verse ? [i] : []));
    expect(ends.map((i) => token(items[i - 1]))).toEqual(['rq.', 'rq.']); // each phrase ends on its rest (the shot's 𝄽.)
    expect([...d.bars.entries()]).toEqual([]);
    expect([token(items.at(-1)!), d.end, d.labels, d.marker]).toEqual(['rq.', 'double', false, null]);
  });
  it('red (the old rule, a bar between phrases in every tutor): two single bars, where the shot has none', () => {
    const { items } = tutorStaff('Torah Tutorial', 'The melody of End of Book phrases');
    const old = tutorDecor(items, 'Tehillim'); // the Tehillim tutor keeps them (staff-b40 4c)
    expect([...old.bars.values()]).toEqual(['single', 'single']);
  });
  it('page 3, "End of Book phrase exercises with words" (16D, one phrase): Va-yi-sem ba-a-ron … b\'-mitz-ra-yim, then the double bar', () => {
    const { lesson, items } = tutorStaff('Torah Tutorial', 'End of Book phrase exercises with words');
    const ly = items.flatMap((x) => (x.kind === 'note' && x.lyric ? [x.lyric.text] : []));
    expect(ly).toEqual(['Va', 'yi', 'sem', 'ba', 'a', 'ron', "b'", 'mitz', 'ra', 'yim']);
    const d = tutorDecor(items, lesson.type);
    expect([d.bars.size, d.end]).toEqual([0, 'double']);
  });
  it('Next from "High Holiday Melodies" opens "Blessing before Torah reading" (TorahBlessing): its first open pops the notice, word for word (6x-torahblessing-notice.png); the HiHoliday lesson pops none', () => {
    const ls = sets.find((s) => s.name === 'Torah Tutorial')!.lessons;
    const i = ls.findIndex((l) => l.name === 'High Holiday Melodies');
    expect([ls[i].type, ls[i + 1].name, ls[i + 1].type]).toEqual(['HiHoliday', 'Blessing before Torah reading', 'TorahBlessing']);
    expect([hasFirstOpenDialog('HiHoliday'), hasFirstOpenDialog('TorahBlessing')]).toEqual([false, true]);
    expect(firstOpenDialog('TorahBlessing', defaultStyle(styles, 'TorahBlessing')!.style.name)).toEqual([
      'You have not yet set a melody style for TorahBlessing. The "Ashkenazic - Binder" style has been set for you.',
      'If this is not correct, change the "Melody" setting by moving your mouse cursor over the "What you hear" button.',
    ]);
  });
});

// ─────────────────────────── 7: Wolff/Portnoy, PREFER_FLATS="FALSE" with AUDIOPITCHBEND 1
describe('b43 7: "Ashkenazic - Wolff/Portnoy" Gen 1:1–1:5 = the shot (sharps; the staff at PITCHBEND 0, not AUDIOPITCHBEND)', () => {
  // 7-wolff-staff.png systems 1–4. The notes, rests, slurs and system breaks are those of b40's Avery/Binder shot
  // (staff-b40 5, read note for note there), checked system by system on this shot; the one altered note is 1:4 "Va-yar":
  // C5 then A♯4 (drawn ♯, its head in the A space: staff lines at y 227/235/243/251/259, the head at 246), A♮4 (drawn ♮),
  // G4 (crop 3x). The README calls it G♯ then G♮; the heads are a step above the G line.
  const SHOT = [
    "G4/t.:B'- G4/e:rei- A4/e(:SHIT C5/s.(:_ G4/e:_ re G4/e:ba- F4/e(:RA D4/e:_ C4/e:e- C4/e:lo- G4/q:HIM rq G4/e.:EIT G4/e:ha- G4/e:sha- A4/e(:MA- C5/s.:_ G4/e:yim re E4/t.:v'- G4/e:EIT G4/e:ha- F4/e:A- C4/q:retz rq. A4/t.:V'- A4/e:ha- G4/e(:A- F4/e(:_ E4/e:_ D4/q:retz re F4/e:ha- F4/t.:y'- F4/e:TAH C5/e:TO- C5/e.:hu",
    "rs. A4/e:va- C5/e:VO- G4/e:hu re. G4/t.:v'- A4/e(:CHO- C5/s.:_ G4/e:shech re G4/e:al- G4/t.:p'- F4/e(:NEI D4/e:_ C4/t.:t'- G4/q:HOM rq A4/t.:v'- A4/e(:RU- G4/e(:_ A4/e.:_ A4/e:ach A4/e:e- A4/e:lo- C5/e(:HIM G4/e.:_ re. G4/t.:m'- G4/e:ra- A4/e(:CHE- C5/s.:_ G4/e:fet re E4/e:al- E4/t.:p'- G4/e:NEI G4/e:ha- F4/e:MA- C4/q:yim rq.",
    "E4/e:Va- G4/e.:YO- G4/e:mer G4/e:e- G4/e:lo- A4/e(:HIM C5/s.(:_ G4/e:_ re G4/t.:y'- F4/e(:HI D4/e:_ G4/q:OR rq G4/e:vay- G4/e:hi- F4/e(:OR C4/q.:_ rq. A4/e:Va- C5/e.(:YAR A#4/s.(:_ An4/s.(:_ G4/e.:_ G4/e:e- G4/e:lo- F4/e(:HIM E4/e(:_ F4/e(:_ G4/q:_ rs. G4/e:et- G4/e:ha- A4/e(:OR C5/s.(:_ G4/e:_ re",
    'C4/e:ki- G4/q:TOV rq A4/e:va- A4/e:yav- A4/e(:DEIL G4/e(:_ A4/e.:_ A4/e:e- A4/e:lo- C5/e(:HIM G4/e.:_ re. G4/e.:BEIN G4/e:ha- A4/e(:OR C5/s.(:_ G4/e:_ re E4/e:u- G4/e:VEIN G4/e:ha- F4/e:CHO- C4/q:shech rq. F4/e:Va- F4/e:yik- A4/e.:RA A4/e:e- A4/e:lo- A4/s.(:HIM C4/s.(:_ F4/s.:_ re F4/s.:la- C5/e.:OR rs. C5/e(:YOM',
  ];
  it('note for note', () => {
    const { style, items } = reading('Torah', 'Ashkenazic - Wolff/Portnoy', 'gen', [[1, 1, 31]]);
    expect([style.pitchbend, style.flags.PREFER_FLATS]).toEqual([0, 'FALSE']);
    const want = split(SHOT);
    expect(items.slice(0, want.length).map((x) => token(x))).toEqual(want);
  });
  it('red: spelled with flats (the default spelling) 1:4 would draw B♭4 ♮A4, as Avery/Binder does', () => {
    const { items } = reading('Torah', 'Ashkenazic - Wolff/Portnoy', 'gen', [[1, 1, 31]], false);
    const t = items.map((x) => token(x));
    expect(t).toContain('Bb4/s.(:_');
    expect(t).not.toContain('A#4/s.(:_');
  });
});
