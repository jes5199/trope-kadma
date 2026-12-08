// Reference batch 60 item 1 (tt-handoff/shots/b60/README.txt, TT6 6.0.422, SHA256SUMS verified): Tehillim by Chapter,
// Sephardic - Syrian (the default Tehillim style, tehillim/psN-style.png), fresh launch per chapter, no speech. The staff
// pane's first two systems of Ps 3, 44, 79, 90 and 131 (tehillim/psN-staff.png), read note for note off 2x crops as
// staff-b58: `<pitch>/<glyph>[(]:<lyric>`, `(` slurred to the next note, CAPS = bold, `-` hyphen after, `_` extender,
// `r<glyph>` a rest, `|` a barline (Tehillim bars every row end after its rest: staff-decor's Psalm 150 rule). Every shot
// matched at the first run (no rule needed): 3:1–3:3 (with 3:3's SHALSHELET KETANAH Y:75$W.(F65TFH, "y'-shu-a-tah"),
// 44:1–44:3 (44:3's PAZER YF75D/:KF83 "ya-d'-cha"), 79:1–79:2 (79:1's PAZER ):E35LOHI83YM "e-lo-him", 79:2's
// NF75T:N83W. "Na-t'-nu"), 90:1–90:2, 131:1–131:2 (131:1's SHALSHELET GEDOLAH W:/LO75)-HIL.A65K:T.IY05 "v'-lo-hi-lach-ti").
import { parseReadings, type ReadingRow } from '../../src/core/readings';
import { parseTropedefs } from '../../src/core/melody/tropedef';
import { melodyFor } from '../../src/core/melody/events';
import { TROPEDEF_FILES, defaultStyle, melodyOptsFor, styleType } from '../../src/core/melody/styles';
import { staffItems, staffSpelling, type StaffItem, type StaffNote } from '../../src/core/staff/model';
import { translitLyrics } from '../../src/core/staff/translit';
import { staffDecor } from '../../src/core/staff/decor';
import { CHANT_OPTS } from '../../src/ui/chant';
import { readData } from '../helpers/data';
import fs from 'node:fs';
import { real } from '../helpers/status';

const db = parseReadings(readData('readings.jsonl'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const SHOTS = '$TT_HANDOFF/shots/b60/tehillim';
const L = 'CDEFGAB';
const token = (it: StaffItem): string => {
  const g = `${it.glyph.base}${it.glyph.dots ? '.' : ''}`;
  if (it.kind === 'rest') return `r${g}`;
  const n = it as StaffNote;
  const p = `${L[((n.step % 7) + 7) % 7]}${n.acc ?? (n.natural ? 'n' : '')}${n.quarter ? '?' : ''}${4 + Math.floor(n.step / 7)}`;
  const ly = n.lyric ? (n.lyric.bold ? n.lyric.text.toUpperCase() : n.lyric.text) + (n.lyric.hyphenAfter ? '-' : '') : '_';
  return `${p}/${g}${n.slurToNext ? '(' : ''}:${ly}`;
};
/** the chapter's staff (its first `z` verses), barred as the Tehillim tab draws it */
function staff(ch: number, z: number) {
  const rows: ReadingRow[] = [];
  for (let v = 1; v <= z; v++) rows.push(db.verse('psa', ch, v)!);
  const style = defaultStyle(styles, styleType('Tehillim'))!.style;
  const events = melodyFor(rows, style, melodyOptsFor(CHANT_OPTS, 'Tehillim'));
  const items = staffItems(events, rows, translitLyrics(rows), undefined, staffSpelling(style));
  const d = staffDecor(items, rows, 'Tehillim', { key: 'R1', label: `Ch. ${ch}` }, { last: false });
  const bars = new Set(d.bars.keys());
  return { style, d, items, tokens: items.map((it, i) => (bars.has(i) ? '| ' : '') + token(it)).join(' ') };
}
/** the notes of verse `v` word `w` (the reference's 1-based count) */
function wordNotes(ch: number, v: number, w: number) {
  const { items } = staff(ch, Math.max(v, 2));
  const wi = real('psa', ch, v)[w - 1];
  return items.filter((it) => it.kind === 'note' && it.verse === v - 1 && it.word === wi).map(token).join(' ');
}

const SHOT: Array<[number, number, string]> = [
  [3, 4, "D4/e:Miz- E4/e:MOR F4/t:l'- F4/e:da- F4/e(:VID G4/e(:_ E4/q:_ rq F4/t.:b'- F4/e:vor- E4/q(:CHO D4/e:_ rs D4/e:mi- D4/t.:p'- " +
    'D4/q.(:NEI E4/q:_ re D4/e:av- D4/e:sha- D4/e:LOM F4/t.:b\'- D4/q:NO rh | D4/e:A- D4/e:do- F4/q:NAY rs F4/e:mah- F4/e:ra- F4/e:BU F4/e:tza- ' +
    'F4/e(:RAY G4/e(:_ E4/q:_ rq | F4/e:ra- E4/q(:BIM D4/e:_ rs D4/e:ka- F4/e:MIM F4/e:a- D4/q:LAY rh | F4/e:Ra- G4/q(:BIM F4/e(:_ G4/e(:_ ' +
    "F4/q(:_ E4/s.(:_ D4/e.:_ D4/e:o- D4/t.:m'- D4/e(:RIM E4/e(:_ F4/e(:_ G4/q(:_ F4/e:_ E4/t.:l'- F4/e:naf- D4/q:SHI rq | D4/e:EIN D4/t:y'- " +
    'D4/e:shu- D4/e:A- D4/e:tah D4/e:LO D4/e:vei- D4/e:lo- D4/e:HIM D4/q:SE-'],
  [44, 4, "D4/e:Lam- D4/e:na- D4/e:TZEI- D4/e:ach re D4/e:liv- D4/e:nei- D4/e:KO- D4/e:rach F4/e:mas- D4/q:KIL rh | D4/e:E- D4/e:lo- " +
    "D4/q.(:HIM E4/q:_ re D4/t.:b'- D4/e:oz- D4/e:NEI- D4/e:nu F4/e:sha- F4/e(:MA- E4/s.(:_ D4/s.(:_ C4/s.(:_ D4/e.:_ D4/e:nu re. D4/e:a- " +
    "D4/e:vo- E4/e:TEI- E4/e:nu F4/s.:si- F4/t:p'- F4/s.:ru- F4/e(:LA- G4/e:_ E4/q:nu rq | D4/e:PO- D4/e:al D4/e:pa- D4/e:AL- D4/e:ta " +
    'F4/e:vi- F4/e:mei- E4/q(:HEM D4/e:_ rs E4/q:BI- E4/q:mei D4/q:KE- D4/q:dem rh | D4/e:A- D4/q.(:TAH E4/q:_ re D4/e:ya- D4/t.:d\'- ' +
    'D4/q.(:CHA E4/q:_ rs E4/e:go- F4/e:YIM F4/e:ho- F4/q:RASH- F4/e.:ta rs F4/e:va- F4/e:ti- F4/e:ta- F4/e(:EIM G4/e(:_ E4/q:_'],
  [79, 3, "D4/e:Miz- D4/e(:MOR E4/e(:_ F4/e(:_ G4/q(:_ F4/e:_ rs E4/t.:l'- F4/e:a- D4/q:SAF rq | D4/e:e- D4/e:lo- D4/q.(:HIM E4/q:_ rs " +
    "D4/e:BA- D4/e:u D4/e:go- D4/q.(:YIM E4/q:_ re F4/t:b'- F4/s.:na- F4/s.:cha- F4/s.:la- F4/e(:TE- E4/s.(:_ D4/s.(:_ C4/s.(:_ D4/e.:_ " +
    "D4/e:cha re. | D4/e:ti- D4/t.:m'- F4/q:U rs F4/e:et- F4/e:hei- F4/e:CHAL F4/e:kod- F4/e(:SHE- G4/e:_ E4/q:cha rq | D4/e:SA- D4/e:mu " +
    "D4/s.:et- D4/t:y'- D4/s.:ru- D4/s.:sha- E4/q:LA- E4/q:im rs G4/t:l'- G4/e:i- F4/q(:YIM E4/s.(:_ D4/q:_ rh | D4/e:Na- D4/t.:t'- " +
    'D4/q.(:NU E4/q:_ re. D4/e:et- D4/e:niv- D4/e:LAT F4/e:a- F4/e:va- F4/e(:DE- E4/s.(:_ D4/s.(:_ C4/s.(:_ D4/e.:_ D4/e:cha re. D4/e:ma- D4/e:a-'],
  [90, 3, "E4/t.:T'- F4/e:fi- G4/q(:LAH F4/e(:_ G4/e(:_ F4/q(:_ E4/s.(:_ D4/e.:_ D4/t.:l'- D4/e:mo- D4/e(:SHE E4/e(:_ F4/e(:_ G4/q(:_ " +
    'F4/e:_ E4/s.:ish- E4/s.:ha- E4/s.:e- F4/e:lo- D4/q:HIM rq | F4/e:a- F4/e:do- F4/e(:NAY E4/s.(:_ D4/s.(:_ C4/s.(:_ D4/e.:_ re. E4/e:ma- ' +
    "F4/e:ON F4/e:a- F4/q:TAH rs D4/e:ha- D4/e:YI- D4/e:ta F4/e(:LA- E4/s.(:_ D4/s.(:_ C4/s.(:_ D4/e.:_ D4/e:nu re. D4/t.:b'- E4/q:DOR " +
    "F4/e:va- D4/q:DOR rh | D4/t.:B'- D4/q.(:TE- E4/q:_ E4/q:rem re D4/e:ha- D4/e:RIM F4/e:yu- F4/e(:LA- E4/s.(:_ D4/s.(:_ C4/s.(:_ " +
    "D4/e.:_ D4/e:du re. D4/e:va- D4/t.:t'- F4/e:CHO- F4/e:leil F4/e:E- F4/e:retz F4/t:v'- F4/e:tei- F4/e(:VEIL G4/e(:_ E4/q:_ rq | " +
    'D4/e:u- D4/e:mei- D4/e:o-'],
  [131, 2, "D4/e:SHIR D4/s.:ha- D4/s.:ma- D4/s.:a- D4/e(:LOT E4/e(:_ F4/e(:_ G4/q(:_ F4/e:_ rs E4/t.:l'- F4/e:da- D4/q:VID rq | " +
    "D4/e:a- D4/e:do- D4/q.(:NAY E4/q:_ re D4/e:lo- E4/e:ga- F4/e:VAH F4/e:li- F4/q:BI rs F4/t:v'- F4/e:lo- F4/e:ra- F4/e:MU F4/e:ei- " +
    "F4/e(:NAY G4/e(:_ E4/q:_ rq | D4/t:v'- D4/e:lo- D4/e:hi- D4/q.(:LACH- E4/q:_ E4/q:ti re D4/e:big- D4/e:do- D4/e:LOT D4/s.:uv- " +
    "D4/s.:nif- D4/s.:la- E4/q:OT rs G4/e:mi- F4/q(:ME- E4/s.:_ D4/q:ni rh | D4/e:Im- D4/e:LO D4/e:shi- D4/q.(:VI- E4/q:_ E4/q:ti re " +
    "D4/t.:v'- D4/e:do- D4/e(:MAM- E4/e(:_ F4/e(:_ G4/q:_ F4/e:ti rs F4/e:naf- D4/q:SHI rq | D4/t:k'- D4/e:ga- F4/q:MUL rs F4/e:a- " +
    'F4/e:LEI F4/e:i- F4/e(:MO G4/e(:_'],
];

// Item 3's target sessions (colours on, the word selected by stepping Left): tehillim/3-LABEL-staff.png, the staff's grey
// box over the selected word's notes, read as above.
const TARGET: Array<[string, number, number, number, string]> = [
  ['ps3_3-shalshelet', 3, 3, 5, "D4/t:y'- D4/e:shu- D4/e:A- D4/e:tah"],
  ['ps44_3-pazer', 44, 3, 2, "D4/e:ya- D4/t.:d'- D4/q.(:CHA E4/q:_"],
  ['ps44_4-pazer', 44, 4, 3, "D4/t:v'- D4/e:char- D4/q.(:BAM E4/q:_"],
  ['ps79_1-pazer', 79, 1, 3, 'D4/e:e- D4/e:lo- D4/q.(:HIM E4/q:_'],
  ['ps79_2-pazer', 79, 2, 1, "D4/e:Na- D4/t.:t'- D4/q.(:NU E4/q:_"],
  ['ps90_4-pazer', 90, 4, 3, 'D4/e:sha- D4/q.(:NIM E4/q:_'],
  ['ps131_1-shalshelet', 131, 1, 9, "D4/t:v'- D4/e:lo- D4/e:hi- D4/q.(:LACH- E4/q:_ E4/q:ti"],
];

describe('b60 1: Tehillim staffs, the first two systems (Sephardic - Syrian)', () => {
  it.each(SHOT)('Ps %i: tehillim/ps%i-staff.png note for note, bars at the row ends', (ch, z, want) => {
    expect(fs.existsSync(`${SHOTS}/ps${ch}-staff.png`)).toBe(true);
    const { style, d, tokens } = staff(ch, z);
    expect(style.name).toBe('Sephardic - Syrian');
    expect(d.marker).toBe('R1');
    expect(tokens.startsWith(want), tokens.slice(0, want.length + 40)).toBe(true);
  });
  it.each(TARGET)('3-%s-staff.png: the selected word\'s box (Ps %i:%i w%i)', (label, ch, v, w, want) => {
    expect(fs.existsSync(`${SHOTS}/3-${label}-staff.png`)).toBe(true);
    expect(wordNotes(ch, v, w)).toBe(want);
  });
  it('positive control: a token off by a step or a slur fails (the comparison is not a prefix of anything)', () => {
    const { tokens } = staff(3, 4);
    expect(tokens.startsWith(SHOT[0][2].replace('E4/e:MOR', 'F4/e:MOR'))).toBe(false);
    expect(tokens.startsWith(SHOT[0][2].replace('F4/e(:VID', 'F4/e:VID'))).toBe(false);
    expect(SHOT.every(([, , w]) => w.split(' ').length > 70)).toBe(true);
  });
});
