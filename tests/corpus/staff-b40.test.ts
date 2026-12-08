// Reference batch 40 (tt-handoff/shots/b40/README.txt, TT6 6.0.422): the first staff captures in non-default Torah styles
// (Gen 1:1–1:6, B'reisheet Rishon, J.Jacobson / Spiro / Avery-Binder), in Shir haShirim and Kohelet (Spiro, the
// default, and Rosowsky/JTS), and the tutor's exercise staff in the Haftarah, Esther and Tehillim tutorials.
//
// Every note, rest, slur and lyric below was read by eye off the shot (crops at 2x, accidentals and dots at 4x), one
// system per string, and is compared with our staff model item for item. Token: `<pitch>/<glyph>[(]:<lyric>`, the pitch
// as drawn (`b`, `#`, `n` = the accidental drawn), `(` = slurred to the next note, the lyric in CAPS when bold, `-` when a
// hyphen follows, `_` an extender; `r<glyph>` a rest. No shot shows a key signature (KEY="F MAJOR" in Spiro Torah draws
// B♭4 with its flat, 5-spiro "Va-yar"), and none a barline in a reading; the Tehillim tutor's bar is in its own test.
import { parseReadings, type ReadingRow } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { melodyFor } from '../../src/core/melody/events';
import { TROPEDEF_FILES, chosenStyle, melodyOptsFor, styleType } from '../../src/core/melody/styles';
import { staffItems, staffSpelling, type StaffItem, type StaffNote } from '../../src/core/staff/model';
import { translitLyrics } from '../../src/core/staff/translit';
import { parseTraining, isWrapped, lessonVerse } from '../../src/core/tutor/training';
import { parseExercises } from '../../src/core/tutor/exercises';
import { loadHebNames } from '../../src/core/tutor/hebNames';
import { decodeText } from '../../src/core/tutor/decode';
import { exerciseStaff, prepareLine, tutorDecor } from '../../src/ui/tutor/exerciseChant';
import fs from 'node:fs';
import path from 'node:path';
import { dataDir, readData } from '../helpers/data';

const OPTS = { voiceAdj: 0 as const, bpm: 46, endOfAliyah: true }; // = ui/chant.ts CHANT_OPTS
const db = parseReadings(readData('readings.jsonl'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const L = 'CDEFGAB';

const token = (it: StaffItem): string => {
  const g = `${it.glyph.base}${it.glyph.dots ? '.' : ''}`;
  if (it.kind === 'rest') return `r${g}`;
  const n = it as StaffNote;
  const p = `${L[((n.step % 7) + 7) % 7]}${n.acc ?? (n.natural ? 'n' : '')}${4 + Math.floor(n.step / 7)}`;
  const ly = n.lyric ? (n.lyric.bold ? n.lyric.text.toUpperCase() : n.lyric.text) + (n.lyric.hyphenAfter ? '-' : '') : '_';
  return `${p}/${g}${n.slurToNext ? '(' : ''}:${ly}`;
};
const split = (systems: string[]) => systems.join(' ').split(' ');

function reading(type: string, name: string, book: string, spans: Array<[number, number, number]>): { style: Style; items: StaffItem[] } {
  const rows: ReadingRow[] = spans.flatMap(([ch, a, z]) => Array.from({ length: z - a + 1 }, (_, i) => db.verse(book, ch, a + i)!));
  const style = chosenStyle(styles, styleType(type), name)!;
  expect(style.name).toBe(name);
  return { style, items: staffItems(melodyFor(rows, style, melodyOptsFor(OPTS, type)), rows, translitLyrics(rows), undefined, staffSpelling(style)) };
}
const RISHON: Array<[number, number, number]> = [[1, 1, 31], [2, 1, 3]];

// ─────────────────────────── 5: Gen 1:1–1:6, B'reisheet Rishon, three Torah styles (PITCHBEND 0)
// systems 1–4 from 5-gen1_1-5-<style>-staff.png, system 5 (Jacobson, Spiro, Avery: the 4th of the scrolled shot) from
// -scrolled.png; each ends where the shot's system ends.
const SHOTS: Record<string, { file: string; systems: string[] }> = {
  'Ashkenazic - J.Jacobson': {
    file: '5-gen1_1-5-jacobson-staff.png',
    systems: [
      "G4/t.:B'- G4/e:rei- A4/q(:SHIT G4/q:_ re G4/e:ba- F4/q(:RA D4/q:_ C4/e:e- C4/e:lo- G4/h:HIM rq G4/q(:EIT E4/q:_ G4/e:ha- G4/e:sha- A4/q:MA- G4/q:yim re G4/t.:v'- G4/q(:EIT E4/q:_ C4/e:ha- F4/h:A- F4/q.:retz rq. A4/t.:V'- A4/e:ha- G4/q(:A- F4/e(:_ E4/e:_ D4/q:retz re F4/e:ha- F4/t.:y'- F4/e:TAH C5/q:TO- A4/q:hu",
      "rs. C5/e:va- A4/q:VO- G4/q.:hu re. G4/t.:v'- A4/q:CHO- G4/q:shech re G4/e:al- G4/t.:p'- F4/q(:NEI D4/q:_ C4/t.:t'- G4/h:HOM rq A4/t.:v'- A4/e(:RU- G4/e(:_ C5/q:_ C5/q:ach C5/e:e- C5/e:lo- A4/q(:HIM G4/h:_ re. G4/t.:m'- G4/e:ra- A4/q:CHE- G4/q:fet re G4/e:al- G4/t.:p'- G4/q(:NEI E4/q:_ C4/e:ha- F4/h:MA- F4/q.:yim rq. E4/e:Va-",
      "G4/q:YO- E4/q:mer G4/e:e- G4/e:lo- A4/q(:HIM G4/q:_ re G4/t.:y'- F4/q(:HI D4/q:_ G4/h:OR rq G4/e:vay- G4/e:hi- A4/q(:OR F4/h:_ rq. C5/e:Va- C5/q(:YAR Bb4/e(:_ A4/e(:_ G4/q:_ G4/e:e- G4/e:lo- F4/e(:HIM E4/e(:_ F4/e(:_ G4/q:_ rs. G4/e:et- G4/e:ha- A4/q(:OR G4/q:_ re C4/e:ki- G4/h:TOV rq A4/e:va- A4/e:yav-",
      'A4/e(:DEIL G4/e(:_ C5/q:_ C5/e:e- C5/e:lo- A4/q(:HIM G4/h:_ re. G4/q(:BEIN E4/q:_ G4/e:ha- A4/q(:OR G4/q:_ re G4/e:u- G4/q(:VEIN E4/q:_ C4/e:ha- F4/h:CHO- F4/q.:shech rq. F4/e:Va- F4/e:yik- C5/q:RA C5/e:e- C5/e:lo- C5/e(:HIM F4/q:_ re F4/e:la- C5/e(:OR A4/q:_ rs. A4/q(:YOM G4/h:_ re. G4/t.:v\'- G4/e:la-',
      "A4/q:CHO- G4/q:shech re F4/q:KA- D4/q:ra G4/h:LAY- G4/q.:lah rq E4/e:vay- E4/e:hi- G4/q:E- E4/q:rev G4/e:vay- G4/e:hi- A4/q:VO- G4/q:ker re G4/q(:YOM E4/q:_ C4/e:e- F4/h:CHAD rq. A4/e:Va- A4/e(:YO- G4/e(:_ C5/q:_ C5/q:mer C5/e:e- C5/e:lo- A4/q(:HIM G4/h:_ re. E4/t.:y'- G4/q(:HI E4/q:_ G4/e:ra- A4/q:KI- G4/q:a re",
    ],
  },
  'Ashkenazic - Spiro': {
    file: '5-gen1_1-5-spiro-staff.png',
    systems: [
      "A4/t.:B'- A4/e:rei- A4/e(:SHIT C5/s.(:_ G4/e:_ re G4/e:ba- F4/e(:RA D4/e:_ C4/e:e- C4/e:lo- G4/q:HIM rq G4/q:EIT G4/e:ha- G4/e:sha- A4/e(:MA- C5/s.:_ G4/s.:yim re E4/t.:v'- G4/q:EIT G4/e:ha- F4/e:A- C4/e:retz rq. A4/t.:V'- A4/e:ha- G4/e.(:A- F4/s.(:_ E4/s.:_ D4/e:retz re F4/e:ha- F4/t.:y'- F4/e:TAH C5/e.:TO- C5/e.:hu",
      "rs. A4/e:va- C5/e:VO- G4/e:hu re. A4/t.:v'- A4/e(:CHO- C5/s.:_ G4/s.:shech re G4/e:al- G4/t.:p'- F4/e(:NEI D4/e:_ C4/t.:t'- G4/q:HOM rq A4/t.:v'- A4/e(:RU- G4/e(:_ A4/e.:_ A4/e:ach A4/e:e- A4/e:lo- C5/e(:HIM G4/e:_ re. A4/t.:m'- A4/e:ra- A4/e(:CHE- C5/s.:_ G4/s.:fet re E4/e:al- E4/t.:p'- G4/q:NEI G4/e:ha- F4/e:MA- C4/e:yim rq.",
      "E4/e:Va- G4/q:YO- G4/q:mer G4/e:e- G4/e:lo- A4/e(:HIM C5/s.(:_ G4/e:_ re G4/t.:y'- F4/e(:HI D4/e:_ G4/q:OR rq G4/e:vay- G4/e:hi- F4/e(:OR C4/e:_ rq. A4/e:Va- C5/e.(:YAR Bb4/s.(:_ A4/s.(:_ G4/q:_ G4/e:e- G4/e:lo- F4/e(:HIM E4/e(:_ F4/e(:_ G4/e.:_ rs. A4/e:et- A4/e:ha- A4/e(:OR C5/s.(:_ G4/e:_ re",
      'C4/e:ki- G4/q:TOV rq A4/e:va- A4/e:yav- A4/e(:DEIL G4/e(:_ A4/e.:_ A4/e:e- A4/e:lo- C5/e(:HIM G4/e:_ re. G4/q:BEIN G4/e:ha- A4/e(:OR C5/s.(:_ G4/e:_ re E4/e:u- G4/q:VEIN G4/e:ha- F4/e:CHO- C4/e:shech rq. F4/e:Va- F4/e:yik- A4/e.:RA A4/e:e- A4/e:lo- A4/s.(:HIM C4/s.(:_ F4/e:_ re F4/e:la- C5/e.:OR rs. C5/e(:YOM',
      "G4/e:_ re. A4/t.:v'- A4/e:la- A4/e(:CHO- C5/s.:_ G4/s.:shech re F4/e:KA- D4/e:ra G4/q:LAY- G4/q:lah rq E4/e:vay- E4/e:hi- G4/q:E- G4/q:rev G4/e:vay- G4/e:hi- A4/e(:VO- C5/s.:_ G4/s.:ker re G4/q:YOM G4/e:e- F4/e(:CHAD C4/e:_ rq. A4/e:Va- A4/e(:YO- G4/e(:_ A4/e.:_ A4/e:mer A4/e:e- A4/e:lo- C5/e(:HIM G4/e:_ re. E4/t.:y'-",
    ],
  },
  'Ashkenazic - Avery/Binder': {
    file: '5-gen1_1-5-avery-staff.png',
    systems: [
      "G4/t.:B'- G4/e:rei- A4/e(:SHIT C5/s.(:_ G4/e:_ re G4/e:ba- F4/e(:RA D4/e:_ C4/e:e- C4/e:lo- G4/q:HIM rq G4/e.:EIT G4/e:ha- G4/e:sha- A4/e(:MA- C5/s.:_ G4/e:yim re E4/t.:v'- G4/e:EIT G4/e:ha- F4/e:A- C4/q:retz rq. A4/t.:V'- A4/e:ha- G4/e(:A- F4/e(:_ E4/e:_ D4/q:retz re F4/e:ha- F4/t.:y'- F4/e:TAH C5/e:TO- C5/e.:hu",
      "rs. A4/e:va- C5/e:VO- G4/e:hu re. G4/t.:v'- A4/e(:CHO- C5/s.:_ G4/e:shech re G4/e:al- G4/t.:p'- F4/e(:NEI D4/e:_ C4/t.:t'- G4/q:HOM rq A4/t.:v'- A4/e(:RU- G4/e(:_ A4/e.:_ A4/e:ach A4/e:e- A4/e:lo- C5/e(:HIM G4/e.:_ re. G4/t.:m'- G4/e:ra- A4/e(:CHE- C5/s.:_ G4/e:fet re E4/e:al- E4/t.:p'- G4/e:NEI G4/e:ha- F4/e:MA- C4/q:yim rq.",
      "E4/e:Va- G4/e.:YO- G4/e:mer G4/e:e- G4/e:lo- A4/e(:HIM C5/s.(:_ G4/e:_ re G4/t.:y'- F4/e(:HI D4/e:_ G4/q:OR rq G4/e:vay- G4/e:hi- F4/e(:OR C4/q.:_ rq. A4/e:Va- C5/e.(:YAR Bb4/s.(:_ A4/s.(:_ G4/e.:_ G4/e:e- G4/e:lo- F4/e(:HIM E4/e(:_ F4/e(:_ G4/q:_ rs. G4/e:et- G4/e:ha- A4/e(:OR C5/s.(:_ G4/e:_ re",
      'C4/e:ki- G4/q:TOV rq A4/e:va- A4/e:yav- A4/e(:DEIL G4/e(:_ A4/e.:_ A4/e:e- A4/e:lo- C5/e(:HIM G4/e.:_ re. G4/e.:BEIN G4/e:ha- A4/e(:OR C5/s.(:_ G4/e:_ re E4/e:u- G4/e:VEIN G4/e:ha- F4/e:CHO- C4/q:shech rq. F4/e:Va- F4/e:yik- A4/e.:RA A4/e:e- A4/e:lo- A4/s.(:HIM C4/s.(:_ F4/s.:_ re F4/s.:la- C5/e.:OR rs. C5/e(:YOM',
      "G4/e.:_ re. G4/t.:v'- G4/e:la- A4/e(:CHO- C5/s.:_ G4/e:shech re F4/e:KA- D4/e:ra G4/q:LAY- G4/q:lah rq E4/e:vay- E4/e:hi- G4/e.:E- G4/e:rev G4/e:vay- G4/e:hi- A4/e(:VO- C5/s.:_ G4/e:ker re G4/e:YOM G4/e:e- F4/e(:CHAD C4/q.:_ rq. A4/e:Va- A4/e(:YO- G4/e(:_ A4/e.:_ A4/e:mer A4/e:e- A4/e:lo- C5/e(:HIM G4/e.:_ re. E4/t.:y'-",
    ],
  },
};

describe('b40 5: Gen 1:1–1:6 staff in three Torah styles = the shots, note for note', () => {
  it.each(Object.keys(SHOTS))('%s', (name) => {
    const { style, items } = reading('Torah', name, 'gen', RISHON);
    expect(style.pitchbend).toBe(0);
    const want = split(SHOTS[name].systems);
    expect(want.length).toBeGreaterThan(150);
    expect(items.slice(0, want.length).map(token)).toEqual(want);
  });
});

// ─────────────────────────── 1, 2, 3: Shir haShirim and Kohelet ch. 1
describe('b40 1/2: Shir haShirim and Kohelet 1:1, "Ashkenazic - Spiro" (PITCHBEND +4): flats, and a natural by letter', () => {
  // 1-sos-1_1-spiro-staff.png, systems 1 and 2 (the third is clipped)
  const SOS = [
    "Ab4/q:SHIR Ab4/e:ha- Ab4/e:shi- B4/e(:RIM Ab4/e:_ re Ab4/e:a- Ab4/q:SHER Ab4/e:lish- Ab4/e:lo- Ab4/e(:MO Gb4/e(:_ E4/e(:_ Gb4/q(:_ E4/q:_ rq. Ab4/e:Yi- Ab4/e:sha- Eb5/e.:KEI- Eb5/e.:ni rs. B4/e:mi- B4/t:n'- B4/e:shi- B4/s.(:KOT An4/s.(:_ B4/e:_ B4/e.(:PI- A4/s.:_ Ab4/s.:hu",
    "re. Ab4/e:ki- Ab4/e:to- Ab4/q:VIM Ab4/e:do- B4/e:DE- Ab4/s.:cha re Ab4/e:mi- Ab4/e(:YA- Gb4/e(:_ En4/e(:_ Gb4/q:_ E4/q:yin rq. Ab4/t.:L'- Eb5/e.:REI- Eb5/e.:ach rs. B4/t.:sh'- B4/e:ma- B4/s.(:NE- An4/s.(:_ B4/e:_ B4/e:cha B4/e:to- B4/e.(:VIM A4/s.(:_ Ab4/e:_ re. B4/e:SHE- Ab4/s.:men re Ab4/e:tu-",
  ];
  // 2-koh-1_1-spiro-staff.png, systems 1 and 2
  const KOH = [
    "Ab4/e:Div- Eb5/e.:REI rs. B4/e:ko- B4/s.(:HE- An4/s.(:_ B4/e:_ B4/e:let B4/e:ben- B4/e:da- B4/e.(:VID A4/s.(:_ Ab4/e:_ re. B4/e:ME- Ab4/s.:lech re Ab4/e:bi- Ab4/e:ru- Ab4/e:sha- Ab4/e(:LA- Gb4/e(:_ En4/e(:_ Gb4/q:_ E4/q:im rq. Db5/e:Ha- B4/e(:VEIL An4/e(:_ Ab4/q:_ Ab4/e:ha- Ab4/e:va-",
    "Eb5/e.:LIM rs. B4/e:a- B4/s.(:MAR An4/s.(:_ B4/e:_ B4/e:ko- B4/e.(:HE- A4/s.:_ Ab4/s.:let re. Ab4/e:ha- Ab4/q:VEIL Ab4/e:ha- Ab4/e:va- B4/e(:LIM Ab4/e:_ re Ab4/e:ha- Ab4/q:KOL Ab4/e(:HA- Gb4/e(:_ En4/e(:_ Gb4/q:_ E4/q:vel rq. Ab4/e:Mah- Ab4/e:yit- B4/e(:RON Ab4/e:_ re Gb4/e:la-",
  ];
  it('Shir 1:1–1:3 "tu-"', () => {
    const { style, items } = reading('Ruth-Koheles-ShirHashirim', 'Ashkenazic - Spiro', 'sos', [[1, 1, 17]]);
    expect(style.pitchbend).toBe(4);
    const want = split(SOS);
    expect(items.slice(0, want.length).map(token)).toEqual(want);
  });
  it('Kohelet 1:1–1:3 "la-"', () => {
    const { items } = reading('Ruth-Koheles-ShirHashirim', 'Ashkenazic - Spiro', 'qoh', [[1, 1, 18]]);
    const want = split(KOH);
    expect(items.slice(0, want.length).map(token)).toEqual(want);
  });
});

describe('b40 3: Shir haShirim and Kohelet 1:1, "Ashkenazic - Rosowsky/JTS" (PREFER_FLATS="FALSE"): sharps', () => {
  // 3a-sos-1_1-rosowsky-staff.png, systems 1 and 2. The two vocal shevas of MUNACH BEFORE=ZAKEF_KATON (no upbeat), 1:2
  // "n'" a 32nd and 1:3 "sh'" a dotted 32nd (read at 4x), are R-FILL-UPBEAT (allocate.ts): a fill timed as an upbeat
  // (tt-d7y; they were pinned as eighths, the old FILL's whole next note).
  const SOS = [
    "F#4/q:SHIR F#4/e:ha- F#4/e:shi- A4/e(:RIM F#4/e:_ re D4/e:a- F#4/q:SHER F#4/e:lish- F#4/e:lo- E4/e(:MO D4/e(:_ E4/q(:_ D4/q:_ rq. F#4/e:Yi- F#4/e:sha- C#5/e.:KEI- B4/e.:ni rs. F#4/e:mi- F#4/t:n'- F#4/e:shi- F#4/e(:KOT A4/s(:_ G#4/s(:_ A4/e:_ B4/q:PI- F#4/e:hu re.",
    "D4/e:ki- D4/e:to- F#4/q:VIM F#4/e:do- A4/e:DE- F#4/e:cha re F#4/e:mi- E4/e(:YA- D4/e(:_ E4/q:_ D4/q:yin rq. F#4/t.:L'- C#5/e.:REI- B4/e.:ach rs. F#4/t.:sh'- F#4/e:ma- F#4/e(:NE- A4/s(:_ G#4/s(:_ A4/e:_ A4/e:cha A4/e:to- B4/q(:VIM F#4/e:_ re. A4/e:SHE- F#4/e:men re F#4/e:tu- F#4/e(:RAK",
  ];
  // 3b-koh-1_1-rosowsky-staff.png, systems 1 and 2
  const KOH = [
    "F#4/e:Div- C#5/e(:REI B4/q:_ rs. F#4/e:ko- F#4/e(:HE- A4/s(:_ G#4/s(:_ A4/e:_ A4/e:let A4/e:ben- A4/e:da- B4/q(:VID F#4/e:_ re. A4/e:ME- F#4/e:lech re F#4/e:bi- F#4/e:ru- F#4/e:sha- E4/e(:LA- D4/e(:_ E4/q:_ D4/q:im rq. B4/e:Ha- B4/e(:VEIL F#4/q:_ F#4/e:ha- F#4/e:va- C#5/e(:LIM",
    "B4/q:_ rs. F#4/e:a- F#4/e(:MAR A4/s(:_ G#4/s(:_ A4/e:_ A4/e:ko- B4/q:HE- F#4/e:let re. D4/e:ha- F#4/q:VEIL F#4/e:ha- F#4/e:va- A4/e(:LIM F#4/e:_ re D4/e:ha- F#4/q:KOL E4/e(:HA- D4/e(:_ E4/q:_ D4/q:vel rq. F#4/e:Mah- F#4/e:yit- A4/e(:RON F#4/e:_ re F#4/e:la- F#4/e:a- E4/e(:DAM",
  ];
  it('Shir 1:1–1:3 "tu-rak"', () => {
    const { style, items } = reading('Ruth-Koheles-ShirHashirim', 'Ashkenazic - Rosowsky/JTS', 'sos', [[1, 1, 17]]);
    expect(style.pitchbend).toBe(0);
    const want = split(SOS);
    expect(items.slice(0, want.length).map(token)).toEqual(want);
  });
  it('Kohelet 1:1–1:3 "dam"', () => {
    const { items } = reading('Ruth-Koheles-ShirHashirim', 'Ashkenazic - Rosowsky/JTS', 'qoh', [[1, 1, 18]]);
    const want = split(KOH);
    expect(items.slice(0, want.length).map(token)).toEqual(want);
  });
});

// ─────────────────────────── 4: the tutor's exercise staff (the page's first exercise, the default style)
const heb = loadHebNames(readData('encodings/tropenames3.xml'));
const sets = parseTraining(readData('encodings/training.xml'));
function tutorStaff(set: string, lessonName: string) {
  const l = sets.find((s) => s.name === set)!.lessons.find((x) => x.name === lessonName)!;
  const f = fs.readdirSync(path.join(dataDir, 'tutorials')).find((x) => x.toLowerCase() === `${l.exercises!.toLowerCase()}.txt`)!;
  const ex = parseExercises(decodeText(new Uint8Array(fs.readFileSync(path.join(dataDir, 'tutorials', f)))), l.twoLine, isWrapped(l))[0];
  const st = chosenStyle(styles, styleType(l.type), undefined)!;
  const prepared = prepareLine(ex.reveal ?? ex.show, heb, st.encoding, l.type, lessonVerse(l));
  return { style: st, prepared, type: l.type, items: exerciseStaff(prepared, st, l.type) };
}

describe('b40 4: the tutor\'s exercise staff', () => {
  it('4a Haftarah Tutorial, The melody of Etnachta trope phrases (Common Melody, -7): 4a-tut-haft-staff.png', () => {
    const { style, items } = tutorStaff('Haftarah Tutorial', 'The melody of Etnachta trope phrases');
    expect(style.pitchbend).toBe(-7);
    expect(items.map(token)).toEqual(split(['D4/e:Meir- F4/e(:CHA D4/e.:_ F4/e:tip- G4/e.:CHA re D4/e:mu- D4/e:NACH F4/e:et- F4/e:nach- A4/e.(:TA G4/e:_ rq']));
  });
  it('4b Esther Tutorial, The melody of Etnachta trope phrases (Binder: No detours, +4): 4b-tut-esth-staff.png', () => {
    const { style, items } = tutorStaff('Esther Tutorial', 'The melody of Etnachta trope phrases');
    expect(style.pitchbend).toBe(4);
    expect(items.map(token)).toEqual(split(['B4/e:Meir- B4/e:CHA B4/e:tip- E5/e(:CHA B4/e:_ re E4/e:mu- A4/e:NACH G4/s:et- G4/s:nach- Gb4/s.(:TA E4/q:_ rq']));
  });
  it('4c Tehillim Tutorial, Melody of Oleh v\'Yored (Syrian): 4c-tut-teh-staff.png, systems 1 and 2', () => {
    const { items } = tutorStaff('Tehillim Tutorial', "Melody of Oleh v'Yored");
    // Only the exercise's first syllable is capitalised ("Gal"; then "y'", "mei-", "tzi-": the phrases are not verses).
    // Phrase 2's "y'" is a plain 32nd in the shot (4x) and 82 ms in the reference's speak string (mark 12); it was pinned
    // (ours dotted) until the b40 speech fix R-A6-PART (upbeat compression across tutor phrases) made it equal.
    const shot = [
      "D4/e:Gal- D4/e(:GAL E4/e(:_ F4/e(:_ G4/q(:_ F4/e:_ E4/s.:o- E4/s.:leh- E4/t:v'- F4/e:yo- D4/q:REID rq",
      "D4/t:y'- D4/e:shu- D4/e(:OT E4/e(:_ F4/e(:_ G4/q(:_ F4/e:_ F4/e:mal- D4/q:KO rq",
      'D4/e:mei- D4/e(:RI- E4/e(:_ F4/e(:_ G4/q(:_ F4/e:_ F4/e:vei D4/q:AM rq',
      "F4/e:tzi- G4/q(:NOR F4/e(:_ G4/e(:_ F4/q(:_ E4/s.(:_ D4/e.:_ D4/e:gal- D4/e(:GAL E4/e(:_ F4/e(:_ G4/q(:_ F4/e:_ E4/s.:o- E4/s.:leh- E4/t:v'- F4/e:yo- D4/q:REID rq",
    ];
    const want = split(shot);
    expect(items.slice(0, want.length).map(token)).toEqual(want);
  });
});

describe('b40 4: the tutor staff\'s decorations (no verse labels; a bar after each phrase; the double bar at the end)', () => {
  it('4c: a single bar before each later phrase\'s first item, the double bar after the last; no labels', () => {
    const { items, prepared, type } = tutorStaff('Tehillim Tutorial', "Melody of Oleh v'Yored");
    const d = tutorDecor(items, type);
    expect(prepared.rows.length).toBeGreaterThan(3);
    const starts = items.flatMap((it, i) => (i > 0 && it.verse !== items[i - 1].verse ? [i] : []));
    expect(starts).toHaveLength(prepared.rows.length - 1);
    expect([...d.bars.entries()]).toEqual(starts.map((i) => [i, 'single']));
    expect(items[starts[0] - 1].kind).toBe('rest'); // the bar comes after the phrase's rest (4c-tut-teh-staff.png)
    expect(d.end).toBe('double');
    expect(d.labels).toBe(false);
    expect(d.marker).toBeNull();
  });
  it('4a: one phrase, no bar inside, the double bar at the end (4a-tut-haft-staff.png)', () => {
    const { items, type } = tutorStaff('Haftarah Tutorial', 'The melody of Etnachta trope phrases');
    const d = tutorDecor(items, type);
    expect(d.bars.size).toBe(0);
    expect(d.end).toBe('double');
  });
});
