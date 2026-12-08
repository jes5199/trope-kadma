// Reference batch 59 (tt-handoff/shots/b59/README.txt, SHA256SUMS verified): the tutor staff of "The melody of End of Chapter
// phrases" (M13B, three `]B` phrases) in the seven melodies of the speech gate (speak-b59): b59-{lam,rks,est}-m13b-
// <style>-staff.png, read off the shots (zoomed 2x where dense: RKS Spiro's tipcha melisma). Token as staff-b43b:
// `<pitch>/<glyph>[(]:<lyric>`, `(` slurred to the next note, the lyric in CAPS when bold, `-` a hyphen after, `_` an
// extender; `r<glyph>` a rest; `|` where a phrase starts. In every shot: no bar between the phrases, one thin-thin double
// bar after the last rest (where the shot's third system is cut by the pane, its visible notes, rest and double bar).
// The lyrics are the names in the style's ENCODING: "si- luk" in the Spiro, Rosen/JTS, Rosowsky/JTS and Jacobson
// styles, "sof- pa- suk" in Chabad (b59-est-m13b-chabad-staff.png).
// R-GROUP-BOOK-EOC (core/melody/context.ts) shows here too: Rosowsky/JTS's tipcha is `tip- CHA` F#4 A4( F#4 (the
// DEFAULT), not the END_OF_CHAPTER group's melisma (b59-rks-m13b-rosowskyjts-staff.png).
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
  const p = `${L[((n.step % 7) + 7) % 7]}${n.acc ?? (n.natural ? 'n' : '')}${4 + Math.floor(n.step / 7)}`;
  const ly = n.lyric ? (n.lyric.bold ? n.lyric.text.toUpperCase() : n.lyric.text) + (n.lyric.hyphenAfter ? '-' : '') : '_';
  return `${p}/${g}${n.slurToNext ? '(' : ''}:${ly}`;
};
const tokens = (items: StaffItem[]) => items.flatMap((x, i) => (i > 0 && x.verse !== items[i - 1].verse ? ['|', token(x)] : [token(x)]));

function tutorStaff(set: string, styleName: string, strip?: (s: ReturnType<typeof chosenStyle>) => typeof s) {
  const l = sets.find((s) => s.name === set)!.lessons.find((x) => x.name === 'The melody of End of Chapter phrases')!;
  const f = fs.readdirSync(path.join(dataDir, 'tutorials')).find((x) => x.toLowerCase() === `${l.exercises!.toLowerCase()}.txt`)!;
  const ex = parseExercises(decodeText(new Uint8Array(fs.readFileSync(path.join(dataDir, 'tutorials', f)))), l.twoLine, isWrapped(l))[0];
  let st = chosenStyle(styles, styleType(l.type), styleName)!;
  if (strip) st = strip(st)!;
  const prepared = prepareLine(ex.reveal ?? ex.show, heb, st.encoding, l.type, lessonVerse(l));
  return { lesson: l, style: st, prepared, items: exerciseStaff(prepared, st, l.type) };
}

/** the three phrases: MERCHA TIPCHA MERCHA SILLUQ / MERCHA TIPCHA SILLUQ / TIPCHA MERCHA SILLUQ, from the parts (only the
 *  exercise's first syllable capitalised: "Meir-", then "meir-") */
const three = (m: string, t: string, m2: string, s: string) => `${m} ${t} ${m2} ${s} | ${m.replace('Meir-', 'meir-')} ${t} ${s} | ${t} ${m2} ${s}`;
const PAGES = [
  { id: 'Eichah, Spiro (b59-lam-m13b-spiro-staff.png)', set: 'Eichah Tutorial', style: 'Ashkenazic - Spiro',
    // tip-CHA E5 dotted quarter, the run down D5 C5 B4 (dotted 16ths) to A4 e., 𝄾; si-LUK A4 q, G4 q. (♮G after the
    // first phrase's ♭G), ♭G4 e, E4 h, dotted quarter rest
    shot: 'E4/e:Meir- A4/q:CHA A4/e:tip- E5/q.(:CHA D5/s.(:_ C5/s.(:_ B4/s.(:_ A4/e.:_ re E4/e:meir- E4/e:CHA E4/e:si- A4/q(:LUK G4/q.(:_ Gb4/e(:_ E4/h:_ rq. ' +
      '| E4/e:meir- A4/q:CHA A4/e:tip- E5/q.(:CHA D5/s.(:_ C5/s.(:_ B4/s.(:_ A4/e.:_ re A4/e:si- A4/q(:LUK Gn4/q.(:_ Gb4/e(:_ E4/h:_ rq. ' +
      '| A4/e:tip- E5/q.(:CHA D5/s.(:_ C5/s.(:_ B4/s.(:_ A4/e.:_ re E4/e:meir- E4/e:CHA E4/e:si- A4/q(:LUK Gn4/q.(:_ Gb4/e(:_ E4/h:_ rq.' },
  { id: 'Eichah, Rosen/JTS (b59-lam-m13b-rosenjts-staff.png)', set: 'Eichah Tutorial', style: 'Ashkenazic - Rosen/JTS',
    shot: three('C4/e:Meir- F4/q:CHA', 'F4/e:tip- C5/q.(:CHA Bb4/s.(:_ Ab4/s.(:_ G4/s.(:_ F4/e.:_ re', 'F4/e:meir- F4/e:CHA',
      'C4/e(:si- F4/e:_ Eb4/e.(:LUK D4/e(:_ C4/e:_ rq.') },
  { id: 'RKS, Spiro (b59-rks-m13b-spiro-staff.png)', set: 'Ruth/Koheles/Shir Hashirim Tutorial', style: 'Ashkenazic - Spiro',
    shot: three('Ab4/e:Meir- Ab4/q:CHA', 'B4/e:tip- E5/s.(:CHA Eb5/s.(:_ Db5/s.(:_ B4/s.(:_ Db5/s.(:_ Eb5/s.(:_ Db5/e.:_ re', 'B4/e:meir- B4/q:CHA',
      'B4/e:si- B4/q(:LUK An4/s.(:_ Ab4/s.(:_ Gb4/s.(:_ Ab4/q(:_ En4/q.:_ rq.') },
  { id: 'RKS, Rosowsky/JTS (b59-rks-m13b-rosowskyjts-staff.png)', set: 'Ruth/Koheles/Shir Hashirim Tutorial', style: 'Ashkenazic - Rosowsky/JTS',
    shot: three('D4/e:Meir- F#4/e:CHA', 'F#4/e:tip- A4/e(:CHA F#4/e:_ re', 'F#4/e:meir- A4/e:CHA',
      'A4/e:si- A4/e(:LUK G4/s.(:_ F#4/s.(:_ E4/s.(:_ F#4/q(:_ D4/q.:_ rq.') },
  { id: 'Esther, Spiro (b59-est-m13b-spiro-staff.png)', set: 'Esther Tutorial', style: 'Ashkenazic - Spiro',
    shot: three('E4/e:Meir- B4/q:CHA', 'B4/e:tip- B4/e(:CHA E4/e:_ re', 'E4/e:meir- B4/q:CHA', 'C5/e:si- B4/q(:LUK A4/q:_ rq.') },
  { id: 'Esther, Jacobson (b59-est-m13b-jacobson-staff.png)', set: 'Esther Tutorial', style: 'Ashkenazic - Jacobson',
    // the second phrase's silluq after a TIPCHA: si- F4 e ( ♭D5 e, LUK C5 q ( ♭B4 h; after a MERCHA: ♭B4 e ( C5 e, ♭D5 q ( ♭B4 h
    shot: 'Ab4/e:Meir- C5/e:CHA C5/e:tip- C5/e(:CHA F4/q:_ re F4/e:meir- Bb4/q:CHA Bb4/e(:si- C5/e:_ Db5/q(:LUK Bb4/h:_ rq. ' +
      '| Ab4/e:meir- C5/e:CHA C5/e:tip- C5/e(:CHA F4/q:_ re F4/e(:si- Db5/e:_ C5/q(:LUK Bb4/h:_ rq. ' +
      '| C5/e:tip- C5/e(:CHA F4/q:_ re F4/e:meir- Bb4/q:CHA Bb4/e(:si- C5/e:_ Db5/q(:LUK Bb4/h:_ rq.' },
  { id: 'Esther, Chabad (b59-est-m13b-chabad-staff.png)', set: 'Esther Tutorial', style: 'Ashkenazic - Chabad',
    shot: three('Gb4/e:Meir- Db5/q:CHA', 'Db5/e:tip- Db5/e(:CHA Gb4/e:_ re', 'Gb4/e:meir- Db5/q:CHA', 'B4/e:sof- B4/e:pa- Db5/q(:SUK B4/q:_ rq.') },
];

describe('b59: the M13B tutor staffs in seven melodies, note for note', () => {
  for (const pg of PAGES) {
    it(`${pg.id}: three phrases, note for note and rest for rest`, () => {
      const { style, prepared, items } = tutorStaff(pg.set, pg.style);
      expect([style.name.trim(), prepared.rows.length]).toEqual([pg.style, 3]);
      expect(tokens(items)).toEqual(pg.shot.split(' '));
    });
    it(`${pg.id}: no bar between the phrases; the double bar after the last rest`, () => {
      const { lesson, items } = tutorStaff(pg.set, pg.style);
      const d = tutorDecor(items, lesson.type);
      expect([[...d.bars.entries()], d.end, d.labels]).toEqual([[], 'double', false]);
      expect(items.at(-1)!.kind).toBe('rest');
    });
  }
  it('positive control: the seven transcriptions are seven different staffs', () => {
    expect(new Set(PAGES.map((p) => p.shot)).size).toBe(7);
  });
  it('red (R-GROUP-BOOK-EOC): Rosowsky/JTS with the TIPCHA\'s TROPE_GROUP removed draws the melisma, not the shot\'s `tip- CHA` F#4 A4( F#4', () => {
    const { items } = tutorStaff('Ruth/Koheles/Shir Hashirim Tutorial', 'Ashkenazic - Rosowsky/JTS', (s) => {
      const tropes = new Map(s!.tropes), tip = tropes.get('TIPCHA')!;
      tropes.set('TIPCHA', { ...tip, contexts: tip.contexts.map((x) => ({ ...x, attrs: Object.fromEntries(Object.entries(x.attrs).filter(([k]) => k !== 'TROPE_GROUP')) })) });
      return { ...s!, tropes };
    });
    const t = tokens(items);
    expect(t.slice(2, 5)).not.toEqual(['F#4/e:tip-', 'A4/e(:CHA', 'F#4/e:_']);
    expect(t.length).toBeGreaterThan(PAGES[3].shot.split(' ').length);
  });
});
