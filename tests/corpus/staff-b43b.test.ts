// Reference batch 43b (tt-handoff/shots/b43b/README.txt, TT6 6.0.422, baseline profile, SHA256SUMS verified): the tutor staff
// of a Haftarah and an Esther lesson with three phrases (the b43 ask, tt-3xmi: R-TUTOR-BARS was UNVERIFIED there).
//   1  Haftarah Tutorial > Segol Phrases, page 2 "The melody of Segol trope phrases" (10B.TXT line 1):
//      1-segol-p2-full.png, 1-segol-staff-top.png, 1-segol-staff-scrolled.png
//   2a Esther Tutorial "The melody of Segol trope phrases" (10B.TXT line 1): 2-est-segol-p1-full.png,
//      2-est-segol-staff-top.png, -scrolled.png, -scrolled2.png
//   2b Esther Tutorial "The melody of End of Chapter phrases" (M13B.TXT line 1, each phrase `]B`): 2-est-eoc-p1-full.png,
//      2-est-eoc-staff-top.png, 2-est-eoc-staff-scrolled.png
// In all three: no bar between phrases (each ends on its rest, the next carries straight on), one thin-thin double bar
// after the last rest. Read off the shots at 3x. Token as in staff-b40/b43: `<pitch>/<glyph>[(]:<lyric>`, `(` slurred
// to the next note in the chant (a slur cut by a system break is not drawn, staffGeometry b8 8: so it is in the shots), the
// lyric in CAPS when bold, `-` a hyphen after, `_` an extender; `r<glyph>` a rest; `|` where a phrase starts.
import fs from 'node:fs';
import path from 'node:path';
import { parseTropedefs } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, melodyOptsFor, styleType } from '../../src/core/melody/styles';
import { staffItems, staffSpelling, type StaffItem, type StaffNote } from '../../src/core/staff/model';
import { translitLyrics } from '../../src/core/staff/translit';
import { CAPTURE_207, speakReading } from '../../src/core/speak/generate';
import { parseTraining, isWrapped, lessonVerse } from '../../src/core/tutor/training';
import { parseExercises } from '../../src/core/tutor/exercises';
import { loadHebNames } from '../../src/core/tutor/hebNames';
import { decodeText } from '../../src/core/tutor/decode';
import { exerciseStaff, prepareLine, tutorDecor } from '../../src/ui/tutor/exerciseChant';
import { dataDir, readData } from '../helpers/data';

const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const heb = loadHebNames(readData('encodings/tropenames3.xml'));
const sets = parseTraining(readData('encodings/training.xml'));
const L = 'CDEFGAB';

const token = (it: StaffItem): string => {
  const g = `${it.glyph.base}${it.glyph.dots ? '.' : ''}`;
  if (it.kind === 'rest') return `r${g}`;
  const n = it as StaffNote;
  const p = `${L[((n.step % 7) + 7) % 7]}${n.acc ?? (n.natural ? 'n' : '')}${4 + Math.floor(n.step / 7)}`;
  const ly = n.lyric ? (n.lyric.bold ? n.lyric.text.toUpperCase() : n.lyric.text) + (n.lyric.hyphenAfter ? '-' : '') : '_';
  return `${p}/${g}${n.slurToNext ? '(' : ''}:${ly}`;
};
/** the tokens, with `|` before each phrase's first item */
const tokens = (items: StaffItem[]) => items.flatMap((x, i) => (i > 0 && x.verse !== items[i - 1].verse ? ['|', token(x)] : [token(x)]));

function tutorStaff(set: string, name: string) {
  const l = sets.find((s) => s.name === set)!.lessons.find((x) => x.name === name)!;
  const f = fs.readdirSync(path.join(dataDir, 'tutorials')).find((x) => x.toLowerCase() === `${l.exercises!.toLowerCase()}.txt`)!;
  const ex = parseExercises(decodeText(new Uint8Array(fs.readFileSync(path.join(dataDir, 'tutorials', f)))), l.twoLine, isWrapped(l))[0];
  const st = chosenStyle(styles, styleType(l.type), undefined)!;
  const prepared = prepareLine(ex.reveal ?? ex.show, heb, st.encoding, l.type, lessonVerse(l));
  return { lesson: l, style: st, prepared, items: exerciseStaff(prepared, st, l.type) };
}

const PAGES = [
  {
    id: '1 Haftarah Segol (1-segol-staff-top/-scrolled.png)', set: 'Haftarah Tutorial', name: 'The melody of Segol trope phrases',
    style: 'Ashkenazic - Common Melody', last: 'rq',
    // system 1 "Mu-nach zar-ka … 𝄿. mu-nach se-gol … 𝄽 t'-li-sha-k'-ta-nah", system 2 "kad-ma meir-cha zar-ka … 𝄿. mu-nach
    // mu-nach se-gol", system 3 G4 𝄽 ‖
    shot: "D4/e:Mu- G4/e:NACH G4/e:zar- G4/e(:KA F4/e(:_ D4/e(:_ F4/q(:_ D4/e.:_ rs. D4/e:mu- D4/e:NACH D4/e:se- G4/e(:GOL F4/e(:_ A4/e(:_ G4/e:_ rq " +
      "| G4/t:t'- G4/s.:li- G4/s.:sha- G4/t:k'- G4/s.:ta- D4/e(:NAH E4/e(:_ F4/e(:_ E4/e(:_ F4/q:_ D4/e:kad- A4/e.(:MA G4/e:_ D4/e:meir- F4/e(:CHA D4/e.:_ G4/e:zar- G4/e(:KA F4/e(:_ D4/e(:_ F4/q(:_ D4/e.:_ rs. " +
      '| D4/e:mu- G4/e:NACH D4/e:mu- D4/e:NACH D4/e:se- G4/e(:GOL F4/e(:_ A4/e(:_ G4/e:_ rq',
  },
  {
    id: '2a Esther Segol (2-est-segol-staff-top/-scrolled*.png)', set: 'Esther Tutorial', name: 'The melody of Segol trope phrases',
    style: 'Ashkenazic - Binder: No detours ', last: 'rq',
    shot: 'A4/e:Mu- C5/e(:NACH B4/e:_ A4/e:zar- E5/q.(:KA D5/s.(:_ C5/s.(:_ B4/s.(:_ A4/e(:_ Ab4/e(:_ An4/e(:_ B4/e(:_ A4/e(:_ E4/e.:_ rs. E4/e:mu- C5/e(:NACH B4/e:_ A4/e:se- A4/e(:GOL Ab4/e(:_ An4/e(:_ B4/e(:_ A4/q.:_ rq ' +
      "| A4/t:t'- A4/s.:li- A4/s.:sha- A4/t:k'- A4/s.:ta- A4/s.(:NAH B4/s.(:_ C5/s.(:_ D5/s.(:_ E5/e(:_ D5/q:_ B4/e:kad- D5/e:MA B4/e:meir- B4/e:CHA A4/e:zar- E5/q.(:KA D5/s.(:_ C5/s.(:_ B4/s.(:_ A4/e(:_ Ab4/e(:_ An4/e(:_ B4/e(:_ A4/e(:_ E4/e.:_ rs. " +
      '| B4/e:mu- D5/s.(:NACH C5/e(:_ B4/e:_ E4/e:mu- C5/e(:NACH B4/e:_ A4/e:se- A4/e(:GOL Ab4/e(:_ An4/e(:_ B4/e(:_ A4/q.:_ rq',
  },
  {
    id: '2b Esther End of Chapter (2-est-eoc-staff-top/-scrolled.png)', set: 'Esther Tutorial', name: 'The melody of End of Chapter phrases',
    style: 'Ashkenazic - Binder: No detours ', last: 'rq.',
    // each "tip- cha" E5 E5 then the melisma D5. C5. B4. A4 ♭A4 ♮A4 B4 A4 and a quarter E4, 𝄾; each "suk" B4 A4 (quarters) 𝄽.
    shot: 'B4/e:Meir- B4/e:CHA E5/e:tip- E5/e(:CHA D5/s.(:_ C5/s.(:_ B4/s.(:_ A4/e(:_ Ab4/e(:_ An4/e(:_ B4/e(:_ A4/e(:_ E4/q:_ re E4/e:meir- C5/e:CHA C5/e:sof- C5/e:pa- B4/q(:SUK A4/q:_ rq. ' +
      '| B4/e:meir- B4/e:CHA E5/e:tip- E5/e(:CHA D5/s.(:_ C5/s.(:_ B4/s.(:_ A4/e(:_ Ab4/e(:_ An4/e(:_ B4/e(:_ A4/e(:_ E4/q:_ re C5/e:sof- C5/e:pa- B4/q(:SUK A4/q:_ rq. ' +
      '| E5/e:tip- E5/e(:CHA D5/s.(:_ C5/s.(:_ B4/s.(:_ A4/e(:_ Ab4/e(:_ An4/e(:_ B4/e(:_ A4/e(:_ E4/q:_ re E4/e:meir- C5/e:CHA C5/e:sof- C5/e:pa- B4/q(:SUK A4/q:_ rq.',
  },
];

describe('b43b: Haftarah and Esther tutor staffs with three phrases (R-TUTOR-BARS verified; R-TUTOR-EOB-EOC)', () => {
  for (const pg of PAGES) {
    describe(pg.id, () => {
      it(`${pg.id.split(' (')[0]}: three phrases, note for note and rest for rest`, () => {
        const { lesson, style, prepared, items } = tutorStaff(pg.set, pg.name);
        expect([style.name, prepared.rows.length]).toEqual([pg.style, 3]);
        expect(lesson.type).toBe(pg.set.split(' ')[0]);
        expect(tokens(items)).toEqual(pg.shot.split(' '));
      });
      it(`${pg.id.split(' (')[0]}: no bar between the phrases; one double bar after the last rest; no labels`, () => {
        const { lesson, items } = tutorStaff(pg.set, pg.name);
        const d = tutorDecor(items, lesson.type);
        expect([...d.bars.entries()]).toEqual([]);
        expect([token(items.at(-1)!), d.end, d.labels, d.marker]).toEqual([pg.last, 'double', false, null]);
      });
      it(`${pg.id.split(' (')[0]}: red (the old rule, a bar between phrases in every tutor): two single bars, where the shot has none`, () => {
        const { items } = tutorStaff(pg.set, pg.name);
        expect([...tutorDecor(items, 'Tehillim').bars.values()]).toEqual(['single', 'single']); // the Tehillim tutor keeps them (b40 4c)
      });
    });
  }

  // (until reference b55 the counterfactual sang the TIPCHA's TROPE_GROUP="SOF_PASUK" context `B4 B4 E4`; R-GROUP-BOOK,
  // melody/context.ts, keeps an END_OF_BOOK extent out of that group, so it falls to the DEFAULT `B4 E5 B4`)
  it('2b red: without END_OF_CHAPTER on the `]B` phrases each TIPCHA sings its DEFAULT `B4 E5 B4`, not the shot\'s melisma', () => {
    const { lesson, style, prepared } = tutorStaff('Esther Tutorial', 'The melody of End of Chapter phrases');
    expect(prepared.phrases.map((p) => p.endOfBook)).toEqual([true, true, true]);
    const parts = prepared.rows.map((r, i) => ({ rows: [r], endOfAliyah: prepared.phrases[i].endOfAliyah, endOfBook: prepared.phrases[i].endOfBook }));
    const sp = speakReading(parts, style, melodyOptsFor({ ...CAPTURE_207 }, lesson.type));
    const old = tokens(staffItems(sp.events, prepared.rows, translitLyrics(prepared.rows), undefined, staffSpelling(style)));
    expect(old.slice(2, 5)).toEqual(['B4/e:tip-', 'E5/e(:CHA', 'B4/e:_']);
    expect(old).not.toContain('Ab4/e(:_');
  });
});
