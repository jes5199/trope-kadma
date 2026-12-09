// Reference batch 62 (tt-handoff/shots/b62/README.txt, SHA256SUMS verified): the tutor staff of "The melody of End of Aliyah
// phrases" (13B) and "The melody of End of Reading phrases" (H13B), four `]S` phrases (MERCHA TIPCHA MERCHA SOF PASUK /
// MERCHA TIPCHA SOF PASUK / TIPCHA MERCHA SOF PASUK / SOF PASUK), in the fourteen melodies of the speech gate (speak-b62):
// b62-{t13b,h13b}-<style>-staff.png, the rest of the exercise where the pane cuts it from -staff3.png / -staff6.png (the
// pane scrolled 3 and 6 notches). Every note, rest and lyric of each exercise compared with the shots, not only the first
// system. Token as staff-b54: `<pitch>/<glyph>[(]:<lyric>`, `^` a half sharp (Halab's `‡`), `n` a drawn natural, `(`
// slurred to the next note, the lyric in CAPS when bold, `-` a hyphen after, `_` an extender; `r<glyph>` a rest; one array
// entry per phrase. In every shot: no bar between the phrases, one thin-thin double bar after the last rest.
// The lyrics are the names in the style's ENCODING: "sof- pa- suk" in Common Melody, Avery/Binder, Chabad, Weisberg and
// Binder; "si- luk" in Spiro (Torah), J.Jacobson and Rosowsky; "ma- a- rich tar- cha sof- pa- suk" in Halab.
// How the strings below were made: our staff was printed in these tokens and each token then read against the shots (pitch,
// accidental, duration and dot, slur, lyric, rest); not transcribed blind. All fourteen matched at the first run (no rule
// needed).
import fs from 'node:fs';
import path from 'node:path';
import { parseTropedefs } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import type { StaffItem, StaffNote } from '../../src/core/staff/model';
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
  const q = n.quarter > 0 ? '^' : n.quarter < 0 ? 'v' : '';
  const p = `${L[((n.step % 7) + 7) % 7]}${n.acc ?? (n.natural ? 'n' : '')}${q}${4 + Math.floor(n.step / 7)}`;
  const ly = n.lyric ? (n.lyric.bold ? n.lyric.text.toUpperCase() : n.lyric.text) + (n.lyric.hyphenAfter ? '-' : '') : '_';
  return `${p}/${g}${n.slurToNext ? '(' : ''}:${ly}`;
};
/** the exercise's tokens, one string per phrase */
const phrases = (items: StaffItem[]) => {
  const out: string[][] = [];
  items.forEach((x, i) => { if (i === 0 || x.verse !== items[i - 1].verse) out.push([]); out[out.length - 1].push(token(x)); });
  return out.map((p) => p.join(' '));
};

function tutorStaff(k: string, styleName: string) {
  const [set, name] = k.startsWith('t13b') ? ['Torah Tutorial', 'The melody of End of Aliyah phrases'] : ['Haftarah Tutorial', 'The melody of End of Reading phrases'];
  const l = sets.find((s) => s.name === set)!.lessons.find((x) => x.name === name)!;
  const f = fs.readdirSync(path.join(dataDir, 'tutorials')).find((x) => x.toLowerCase() === `${l.exercises!.toLowerCase()}.txt`)!;
  const ex = parseExercises(decodeText(new Uint8Array(fs.readFileSync(path.join(dataDir, 'tutorials', f)))), l.twoLine, isWrapped(l))[0];
  const st = chosenStyle(styles, styleType(l.type), styleName)!;
  const prepared = prepareLine(ex.reveal ?? ex.show, heb, st.encoding, l.type, lessonVerse(l));
  return { lesson: l, style: st, prepared, items: exerciseStaff(prepared, st, l.type) };
}

type Page = { k: string; style: string; phrases: string[] };
const PAGES: Page[] = [
  { k: 't13b-averybinder', style: 'Ashkenazic - Avery/Binder', phrases: [
    'D4/e:Meir- F4/e.:CHA D4/s.:tip- C5/e(:CHA A4/e:_ re A4/e:meir- A4/e:CHA A4/s.:sof- A4/s.:pa- G4/e(:SUK D4/q.:_ rq.',
    'D4/e:meir- F4/e.:CHA D4/s.:tip- C5/e(:CHA A4/e:_ re A4/s.:sof- A4/s.:pa- G4/e(:SUK D4/q.:_ rq.',
    'D4/e:tip- C5/e(:CHA A4/e:_ re A4/e:meir- A4/e:CHA A4/s.:sof- A4/s.:pa- G4/e(:SUK D4/q.:_ rq.',
    'A4/s.:sof- A4/s.:pa- G4/e(:SUK D4/q.:_ rq.',
  ] },
  { k: 't13b-chabad', style: 'Ashkenazic - Chabad', phrases: [
    'G4/e:Meir- G4/e:CHA G4/e:tip- C5/e(:CHA A4/e:_ re G4/e:meir- G4/e:CHA A4/e:sof- A4/e:pa- G4/e.(:SUK D4/e.:_ rq.',
    'G4/e:meir- G4/e:CHA G4/e:tip- C5/e(:CHA A4/e:_ re A4/e:sof- A4/e:pa- G4/e.(:SUK D4/e.:_ rq.',
    'G4/e:tip- C5/e(:CHA A4/e:_ re G4/e:meir- G4/e:CHA A4/e:sof- A4/e:pa- G4/e.(:SUK D4/e.:_ rq.',
    'A4/e:sof- A4/e:pa- G4/e.(:SUK D4/e.:_ rq.',
  ] },
  { k: 't13b-spiro', style: 'Ashkenazic - Spiro', phrases: [
    'D4/e:Meir- F4/e.:CHA G4/e:tip- A4/e(:CHA C5/s.(:_ G4/e:_ re A4/e:meir- A4/e(:CHA G4/e:_ G4/s.:si- G4/e(:LUK A4/e(:_ G4/e(:_ D4/q.:_ rq.',
    'D4/e:meir- F4/e.:CHA G4/e:tip- A4/e(:CHA C5/s.(:_ G4/e:_ re G4/e:si- G4/e(:LUK A4/e(:_ G4/e(:_ D4/q.:_ rq.',
    'D4/e:tip- C5/e(:CHA A4/e:_ re A4/e:meir- A4/e(:CHA G4/e:_ G4/s.:si- G4/e(:LUK A4/e(:_ G4/e(:_ D4/q.:_ rq.',
    'G4/e:si- G4/e(:LUK A4/e(:_ G4/e(:_ D4/q.:_ rq.',
  ] },
  { k: 't13b-weisberg', style: 'Ashkenazic - Weisberg', phrases: [
    'F4/e:Meir- F4/e(:CHA E4/e:_ D4/e:tip- D5/q(:CHA A4/q:_ re A4/e:meir- A4/e:CHA F4/s.:sof- F4/s.:pa- G4/s.(:SUK A4/s.(:_ G4/q(:_ D4/h:_ rq.',
    'F4/e:meir- F4/e(:CHA E4/e:_ D4/e:tip- D5/q(:CHA A4/q:_ re F4/s.:sof- F4/s.:pa- G4/s.(:SUK A4/s.(:_ G4/q(:_ D4/h:_ rq.',
    'D4/e:tip- D5/q(:CHA A4/q:_ re A4/e:meir- A4/e:CHA F4/s.:sof- F4/s.:pa- G4/s.(:SUK A4/s.(:_ G4/q(:_ D4/h:_ rq.',
    'F4/s.:sof- F4/s.:pa- G4/s.(:SUK A4/s.(:_ G4/q(:_ D4/h:_ rq.',
  ] },
  { k: 't13b-jjacobson', style: 'Ashkenazic - J.Jacobson', phrases: [
    'F4/e:Meir- F4/q(:CHA E4/q:_ D4/s.:tip- D5/q(:CHA A4/q:_ re F4/e:meir- F4/q(:CHA G4/q:_ A4/s.:si- G4/q(:LUK D4/h:_ rq.',
    'F4/e:meir- F4/q(:CHA E4/q:_ D4/s.:tip- D5/q(:CHA A4/q:_ re A4/e:si- G4/q(:LUK D4/h:_ rq.',
    'D4/e:tip- D5/q(:CHA A4/q:_ re F4/e:meir- F4/q(:CHA G4/q:_ A4/s.:si- G4/q(:LUK D4/h:_ rq.',
    'A4/e:si- G4/q(:LUK D4/h:_ rq.',
  ] },
  { k: 't13b-rosowsky', style: 'Ashkenazic - Rosowsky', phrases: [
    'D4/e:Meir- F4/q:CHA F4/e:tip- C5/e(:CHA A4/e:_ re A4/e:meir- A4/e(:CHA G4/e:_ G4/e:si- G4/e(:LUK D4/e:_ rq.',
    'D4/e:meir- F4/q:CHA F4/e:tip- C5/e(:CHA A4/e:_ re G4/e:si- G4/e(:LUK D4/e:_ rq.',
    'F4/e:tip- C5/e(:CHA A4/e:_ re A4/e:meir- A4/e(:CHA G4/e:_ G4/e:si- G4/e(:LUK D4/e:_ rq.',
    'G4/e:si- G4/e(:LUK D4/e:_ rq.',
  ] },
  { k: 't13b-halab', style: 'Sephardic - Syrian - Halab (Aleppo)', phrases: [
    'Gb4/q:Ma- Gb4/q:a- G^4/q:RICH E4/e:tar- Gb4/q:CHA re Gb4/q:ma- Gb4/q:a- G^4/q:RICH G^4/e:sof- G^4/e:pa- G^4/e(:SUK D5/e(:_ Db5/e(:_ B4/e(:_ A4/e(:_ G^4/e(:_ Gb4/e(:_ E4/e(:_ A4/e(:_ G^4/e(:_ Gb4/h:_ rq.',
    'Gb4/q:ma- Gb4/q:a- G^4/q:RICH E4/e:tar- Gb4/q:CHA re G^4/e:sof- G^4/e:pa- G^4/e(:SUK Dn5/e(:_ Db5/e(:_ B4/e(:_ A4/e(:_ G^4/e(:_ Gb4/e(:_ E4/e(:_ A4/e(:_ G^4/e(:_ Gb4/h:_ rq.',
    'E4/e:tar- Gb4/q:CHA re Gb4/q:ma- Gb4/q:a- G^4/q:RICH G^4/e:sof- G^4/e:pa- G^4/e(:SUK Dn5/e(:_ Db5/e(:_ B4/e(:_ A4/e(:_ G^4/e(:_ Gb4/e(:_ E4/e(:_ A4/e(:_ G^4/e(:_ Gb4/h:_ rq.',
    'G^4/e:sof- G^4/e:pa- G^4/e(:SUK Dn5/e(:_ Db5/e(:_ B4/e(:_ A4/e(:_ G^4/e(:_ Gb4/e(:_ E4/e(:_ A4/e(:_ G^4/e(:_ Gb4/h:_ rq.',
  ] },
  { k: 'h13b-common', style: 'Ashkenazic - Common Melody', phrases: [
    'G4/e:Meir- C5/e:CHA G4/e:tip- G4/e(:CHA C5/q(:_ G4/e.:_ re A4/e:meir- A4/e:CHA A4/e:sof- A4/e:pa- A4/e(:SUK G4/e(:_ A4/e.(:_ G4/q:_ rq.',
    'G4/e:meir- C5/e:CHA G4/e:tip- G4/e(:CHA C5/q(:_ G4/e.:_ re A4/e:sof- A4/e:pa- A4/q(:SUK G4/e(:_ A4/e.(:_ G4/q:_ rq.',
    'G4/e:tip- G4/e(:CHA C5/q(:_ G4/e.:_ re A4/e:meir- A4/e:CHA A4/e:sof- A4/e:pa- A4/e(:SUK G4/e(:_ A4/e.(:_ G4/q:_ rq.',
    'A4/e:sof- A4/e:pa- A4/q(:SUK G4/e(:_ A4/e.(:_ G4/q:_ rq.',
  ] },
  { k: 'h13b-binder', style: 'Ashkenazic - Binder', phrases: [
    'F4/e:Meir- Bb4/e.:CHA Bb4/e:tip- Bb4/e(:CHA A4/e(:_ G4/e:_ re F4/e:meir- F4/e:CHA F4/s.:sof- F4/s.:pa- G4/e(:SUK F4/q:_ rq.',
    'F4/e:meir- Bb4/e.:CHA Bb4/e:tip- Bb4/e(:CHA A4/e(:_ G4/e:_ re F4/s.:sof- F4/s.:pa- G4/e(:SUK F4/q:_ rq.',
    'Bb4/e:tip- Bb4/e(:CHA A4/e(:_ G4/e:_ re F4/e:meir- F4/e:CHA F4/s.:sof- F4/s.:pa- G4/e(:SUK F4/q:_ rq.',
    'F4/s.:sof- F4/s.:pa- G4/e(:SUK F4/q:_ rq.',
  ] },
  { k: 'h13b-chabad', style: 'Ashkenazic - Chabad', phrases: [
    'D4/e:Meir- Gb4/e.(:CHA D4/e.:_ F4/e:tip- Gn4/e.(:CHA F4/e.:_ re F4/e:meir- F4/e.:CHA F4/e:sof- F4/e:pa- F4/e.(:SUK D4/e:_ rq.',
    'D4/e:meir- Gb4/e.(:CHA D4/e.:_ F4/e:tip- Gn4/e.(:CHA F4/e.:_ re F4/e:sof- F4/e:pa- F4/e.(:SUK D4/e:_ rq.',
    'F4/e:tip- G4/e.(:CHA F4/e.:_ re F4/e:meir- F4/e.:CHA F4/e:sof- F4/e:pa- F4/e.(:SUK D4/e:_ rq.',
    'F4/e:sof- F4/e:pa- F4/e.(:SUK D4/e:_ rq.',
  ] },
  { k: 'h13b-spiro', style: 'Ashkenazic - Spiro', phrases: [
    'F4/e:Meir- Bb4/q:CHA Bb4/e:tip- Bb4/e(:CHA F4/e:_ re Bb4/e:meir- Bb4/e:CHA Bb4/s.:sof- Bb4/s.:pa- Bb4/e(:SUK A4/q.(:_ G4/e(:_ F4/q.(:_ G4/e(:_ F4/q.:_ rq.',
    'F4/e:meir- Bb4/q:CHA Bb4/e:tip- Bb4/e(:CHA F4/e:_ re Bb4/s.:sof- Bb4/s.:pa- Bb4/e(:SUK A4/q.(:_ G4/e(:_ F4/q.(:_ G4/e(:_ F4/q.:_ rq.',
    'Bb4/e:tip- Bb4/e(:CHA F4/e:_ re Bb4/e:meir- Bb4/e:CHA Bb4/s.:sof- Bb4/s.:pa- Bb4/e(:SUK A4/q.(:_ G4/e(:_ F4/q.(:_ G4/e(:_ F4/q.:_ rq.',
    'Bb4/s.:sof- Bb4/s.:pa- Bb4/e(:SUK A4/q.(:_ G4/e(:_ F4/q.(:_ G4/e(:_ F4/q.:_ rq.',
  ] },
  { k: 'h13b-weisberg', style: 'Ashkenazic - Weisberg', phrases: [
    'F4/e:Meir- Bb4/e:CHA Bb4/e:tip- Bb4/e(:CHA F4/e.:_ re F4/e:meir- F4/q:CHA F4/e:sof- G4/s.(:pa- A4/s.:_ Bb4/e(:SUK A4/e(:_ G4/e(:_ F4/e(:_ G4/q(:_ F4/q:_ rq.',
    'F4/e:meir- Bb4/e:CHA Bb4/e:tip- Bb4/e(:CHA F4/e.:_ re F4/e:sof- G4/s.(:pa- A4/s.:_ Bb4/e(:SUK A4/e(:_ G4/e(:_ F4/e(:_ G4/q(:_ F4/q:_ rq.',
    'Bb4/e:tip- Bb4/e(:CHA F4/e.:_ re F4/e:meir- F4/q:CHA F4/e:sof- G4/s.(:pa- A4/s.:_ Bb4/e(:SUK A4/e(:_ G4/e(:_ F4/e(:_ G4/q(:_ F4/q:_ rq.',
    'F4/e:sof- G4/s.(:pa- A4/s.:_ Bb4/e(:SUK A4/e(:_ G4/e(:_ F4/e(:_ G4/q(:_ F4/q:_ rq.',
  ] },
  { k: 'h13b-eliotvogel', style: 'Ashkenazic - Eliot Vogel', phrases: [
    'F4/e:Meir- Bb4/e:CHA Bb4/e:tip- Bb4/q(:CHA F4/q:_ re F4/e:meir- Bb4/e:CHA Bb4/s.:sof- Bb4/s.:pa- Bb4/q(:SUK A4/e(:_ G4/e(:_ F4/e(:_ G4/e(:_ F4/q:_ rq.',
    'F4/e:meir- Bb4/e:CHA Bb4/e:tip- Bb4/q(:CHA F4/q:_ re Bb4/s.:sof- Bb4/s.:pa- Bb4/q(:SUK A4/e(:_ G4/e(:_ F4/e(:_ G4/e(:_ F4/q:_ rq.',
    'Bb4/e:tip- Bb4/q(:CHA F4/q:_ re F4/e:meir- Bb4/e:CHA Bb4/s.:sof- Bb4/s.:pa- Bb4/q(:SUK A4/e(:_ G4/e(:_ F4/e(:_ G4/e(:_ F4/q:_ rq.',
    'Bb4/s.:sof- Bb4/s.:pa- Bb4/q(:SUK A4/e(:_ G4/e(:_ F4/e(:_ G4/e(:_ F4/q:_ rq.',
  ] },
  { k: 'h13b-halab', style: 'Sephardic - Syrian - Halab (Aleppo)', phrases: [
    'G4/e:Ma- G4/e:a- G4/e.(:RICH A4/e:_ G4/e:tar- A4/q:CHA re A4/e:ma- A4/e:a- Bb4/e(:RICH A4/e:_ C5/e:sof- C5/e:pa- G4/q(:SUK A4/h:_ rq.',
    'G4/e:ma- G4/e:a- G4/e.(:RICH A4/e:_ G4/e:tar- A4/q:CHA re C5/e:sof- C5/e:pa- G4/q(:SUK A4/h:_ rq.',
    'G4/e:tar- A4/q:CHA re A4/e:ma- A4/e:a- Bb4/e(:RICH A4/e:_ C5/e:sof- C5/e:pa- G4/q(:SUK A4/h:_ rq.',
    'C5/e:sof- C5/e:pa- G4/q(:SUK A4/h:_ rq.',
  ] },
];

describe('b62: the 13B and H13B tutor staffs in fourteen melodies, note for note', () => {
  for (const pg of PAGES) {
    it(`${pg.k} (${pg.style}, b62-${pg.k}-staff.png): four phrases, note for note and rest for rest`, () => {
      const { style, prepared, items } = tutorStaff(pg.k, pg.style);
      expect([style.name.trim(), prepared.rows.length]).toEqual([pg.style, 4]);
      expect(phrases(items)).toEqual(pg.phrases);
    });
    it(`${pg.k}: no bar between the phrases; the double bar after the last rest`, () => {
      const { lesson, items } = tutorStaff(pg.k, pg.style);
      const d = tutorDecor(items, lesson.type);
      expect([[...d.bars.entries()], d.end, d.labels]).toEqual([[], 'double', false]);
      expect(items.at(-1)!.kind).toBe('rest');
    });
  }
  it('positive control: the fourteen transcriptions are fourteen different staffs; the half sharps are Halab\'s alone', () => {
    expect(new Set(PAGES.map((p) => p.phrases.join(' | '))).size).toBe(14);
    expect(PAGES.filter((p) => p.phrases.join(' ').includes('^')).map((p) => p.k)).toEqual(['t13b-halab']);
  });
  it('red: a staff drawn in another style of the type is not the shot', () => {
    for (const pg of PAGES) {
      const other = pg.style === 'Ashkenazic - Spiro' ? 'Ashkenazic - Weisberg' : 'Ashkenazic - Spiro';
      expect(phrases(tutorStaff(pg.k, other).items), pg.k).not.toEqual(pg.phrases);
    }
  });
});
