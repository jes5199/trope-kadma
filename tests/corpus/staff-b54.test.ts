// Reference batch 54 (tt-handoff/shots/b54/README.txt, TT6 6.0.422, 2026-12-08, SHA256SUMS verified): the first Haftarah
// staff captures in five never-captured melodies and Syrian - Halab (Aleppo). Noach, "Sephardim and Chabad" (Isa
// 54:1–10), b54-noach-<style>-staff.png, the staff pane after Play (54:1–54:3 visible).
//
// Every note, rest, slur and lyric below was read by eye off the shot (crops at 2x, the half sharp at 6x), one system
// per string, as in staff-b40: `<pitch>/<glyph>[(]:<lyric>`, the pitch as drawn (`b`, `#`, `n` = the accidental drawn,
// `^` = a half sharp), `(` slurred to the next note, CAPS = bold, `-` a hyphen after, `_` an extender, `r<glyph>` a rest.
// Spelling: Chabad (PITCHBEND -7) is drawn at the bent pitch with flats (R-STAFF-BEND): G♭4, then ♮ on the next G
// (Isa 54:1 "ni" / "rah"); the four other Ashkenazic styles and Halab (PITCHBEND 0/+2) as written.
// R-QUARTER-ACC (new, staffGeometry.ts): Halab's `fx` (54:1 "mah __", 54:2 "ta- __") is an F4 head with a half sharp
// (U+1D132) in the accidental's slot, redrawn on each such note; ours drew an F4 with a ↑ over it.
import { parseReadings, type ReadingRow } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { melodyFor } from '../../src/core/melody/events';
import { TROPEDEF_FILES, chosenStyle, melodyOptsFor } from '../../src/core/melody/styles';
import { staffItems, staffSpelling, type StaffItem, type StaffNote } from '../../src/core/staff/model';
import { translitLyrics } from '../../src/core/staff/translit';
import { layoutSystems } from '../../src/core/staff/layout';
import { accidentalText, drawSystem } from '../../src/ui/staffGeometry';
import { readData } from '../helpers/data';

const OPTS = { voiceAdj: 0 as const, bpm: 46, endOfAliyah: true }; // = ui/chant.ts CHANT_OPTS
const db = parseReadings(readData('readings.jsonl'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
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
const split = (systems: string[]) => systems.join(' ').split(' ');
const rows: ReadingRow[] = Array.from({ length: 10 }, (_, i) => db.verse('isa', 54, i + 1)!);
function staff(name: string): { style: Style; items: StaffItem[] } {
  const style = chosenStyle(styles, 'Haftarah', name)!;
  expect(style.name).toBe(name);
  return { style, items: staffItems(melodyFor(rows, style, melodyOptsFor(OPTS, 'Haftarah')), rows, translitLyrics(rows), undefined, staffSpelling(style)) };
}

const SHOTS: Record<string, { file: string; bend: number; systems: string[] }> = {
  'Ashkenazic - Binder': { file: 'b54-noach-binder-staff.png', bend: 0, systems: [
    "D4/e:Ro- G4/e.:NI G4/s.:a- G4/s.:ka- F4/e(:RAH D4/q:_ re F4/e:LO D4/e:ya- F4/e(:LA- D4/e(:_ F4/e(:_ A4/e:_ G4/q:dah rq D4/e:pitz- G4/e.:CHI G4/s.:ri- G4/e(:NAH D4/e(:_ C4/e:_ D4/f.:v'- D4/s:tza- D4/s:ha- Bb4/e:LI rs. A4/s:lo- G4/e:CHA- F4/e:lah re. G4/e:ki- G4/e:ra- D5/e(:BIM C5/s.(:_ Bb4/s.(:_ A4/s.(:_ G4/q.:_ D4/t:b'- D4/s.:nei-",
  ] },
  'Ashkenazic - Weisberg': { file: 'b54-noach-weisberg-staff.png', bend: 0, systems: [
    "D4/e:Ro- F4/q(:NI D4/q:_ F4/e:a- F4/e:ka- G4/q:RAH re F4/e:LO D4/e:ya- D4/q(:LA- F4/q(:_ A4/q:_ G4/q:dah rq D4/e:pitz- G4/e.:CHI G4/e:ri- G4/e(:NAH D4/e:_ D4/t:v'- D4/s.:tza- D4/s.:ha- A4/e(:LI G4/e:_ rs. G4/e:lo- A4/e:CHA- F4/e:lah re. G4/e:ki- G4/e:ra- C5/q(:BIM Bb4/s.(:_ A4/s.(:_ G4/s.:_ G4/t:b'- G4/s.:nei- G4/s.:sho- G4/s.:mei-",
  ] },
  'Ashkenazic - Spiro': { file: 'b54-noach-spiro-staff.png', bend: 2, systems: [
    "D4/e:Ro- F4/e(:NI D4/e:_ F4/e:a- F4/e:ka- G4/e.:RAH re F4/q:LO D4/e:ya- D4/e(:LA- F4/e(:_ A4/e:_ G4/e:dah rq D4/e:pitz- A4/e(:CHI G4/e:_ G4/e:ri- G4/e(:NAH D4/e:_ D4/t:v'- D4/s.:tza- D4/s.:ha- A4/e(:LI G4/e:_ rs. G4/e:lo- A4/e:CHA- F4/s.:lah re. G4/e:ki- G4/e:ra- C5/e.(:BIM Bb4/s.(:_ A4/s.(:_ G4/q:_ G4/t:b'- G4/s.:nei- G4/s.:sho-",
  ] },
  'Ashkenazic - Chabad': { file: 'b54-noach-chabad-staff.png', bend: -7, systems: [
    "D4/e:Ro- Gb4/e.(:NI D4/e.:_ F4/e:a- F4/e:ka- Gn4/e.(:RAH F4/e.:_ re F4/e.:LO F4/e:ya- F4/e.:LA- D4/e:dah rq D4/e:pitz- G4/e.:CHI G4/e:ri- G4/e(:NAH D4/e:_ D4/t:v'- D4/s.:tza- D4/s.:ha- A4/e.(:LI G4/e.:_ rs. G4/e:lo- G4/e.:CHA- Gb4/e:lah re. D4/e:ki- D4/e:ra- Bb4/e(:BIM C5/e(:_ Bb4/e(:_ A4/e(:_ Gn4/e(:_ A4/e(:_ G4/e.:_ G4/t:b'-",
    "G4/s.:nei- G4/s.:sho- G4/s.:mei- D4/e.(:MAH G4/s.(:_ Gb4/q:_ rs. D4/e:mi- D4/t.:b'- Gb4/e.(:NEI D4/e.:_ F4/t:v'- F4/e:u- Gn4/e.(:LAH F4/e.:_ re F4/e:a- F4/e.:MAR F4/e:a- F4/e:do- F4/e(:NAY D4/q:_ rq. D4/e:Har- G4/q:CHI- G4/q:vi re D4/t.:m'- G4/e:KOM G4/e:a- G4/e:ho- G4/e(:LEICH F4/e(:_ G4/e(:_ D4/q:_ re D4/e:vi- D4/e:ri-",
  ] },
  'Ashkenazic - Eliot Vogel': { file: 'b54-noach-eliotvogel-staff.png', bend: 0, systems: [
    "D4/e:Ro- F4/e(:NI D4/e:_ F4/e:a- F4/e:ka- G4/q:RAH re F4/e:LO D4/e(:ya- F4/e:_ A4/e:LA- G4/e:dah rq D4/e:pitz- G4/e.:CHI G4/e:ri- G4/e(:NAH D4/e:_ D4/t:v'- D4/s.:tza- D4/s.:ha- A4/e(:LI G4/e:_ rs. G4/e:lo- A4/e:CHA- F4/e:lah re. G4/e:ki- G4/e:ra- C5/e(:BIM Bb4/s.(:_ A4/s.(:_ G4/s.:_ G4/t:b'- G4/s.:nei- G4/s.:sho- G4/s.:mei- D4/e(:MAH",
  ] },
  'Sephardic - Syrian - Halab (Aleppo)': { file: 'b54-noach-halab-staff.png', bend: 0, systems: [
    "G4/e:Ro- G4/e.(:NI A4/e:_ G4/e:a- G4/e:ka- A4/q:RAH re A4/e:LO A4/e:ya- G4/q:LA- G4/q:dah rq C5/q:pitz- A4/e:CHI F4/e:ri- C5/e(:NAH B4/e:_ C5/t:v'- C5/s.:tza- C5/s.:ha- A4/q:LI rs. A4/e:lo- G4/q:CHA- G4/q:lah re. G4/e:ki- G4/e:ra- A4/e(:BIM Bb4/e(:_ A4/e(:_ Bb4/e:_ A4/t:b'- A4/s.:nei- A4/s.:sho- A4/s.:mei- G4/e(:MAH F^4/e(:_",
    "G4/e(:_ A4/e(:_ G4/e.:_ rs. G4/e:mi- G4/t.:b'- G4/e.(:NEI A4/e:_ G4/t:v'- G4/e:u- A4/q:LAH re A4/e:a- Bb4/e(:MAR A4/e:_ Bb4/e:a- A4/e:do- G4/e(:NAY A4/h:_ rq. G4/e:Har- G4/q(:CHI- C5/e:_ C5/e:vi re A4/t.:m'- Bb4/e(:KOM A4/e(:_ Bb4/e:_ C5/e:a- C5/e:ho- Bb4/e(:LEICH A4/e(:_ G4/q:_ re G4/e:vi- G4/e:ri-",
    // system 3 to "so-" (the first half of the row)
    "A4/e(:OT Bb4/e(:_ A4/e(:_ Bb4/e:_ A4/s.:mish- A4/t:k'- A4/s.:no- G4/e(:TA- F^4/e(:_ G4/e(:_ A4/e:_ G4/e:yich rs. G4/e:ya- A4/q:TU re Bb4/s.:al- A4/e:tach- G4/q:SO-",
  ] },
};

describe('b54: Isa 54:1–54:3 staff in six Haftarah styles = the shots, note for note', () => {
  it.each(Object.keys(SHOTS))('%s', (name) => {
    const { style, items } = staff(name);
    expect(style.pitchbend).toBe(SHOTS[name].bend);
    const want = split(SHOTS[name].systems);
    expect(want.length).toBeGreaterThan(30);
    expect(items.slice(0, want.length).map(token)).toEqual(want);
  });
  it('red: a neighbour style\'s staff is not the shot (Binder ≠ Binder/Avery; Eliot Vogel ≠ Weisberg)', () => {
    const tok = (n: string, k: number) => staff(n).items.slice(0, k).map(token);
    expect(tok('Ashkenazic - Binder/Avery (Reform Standard)', 39)).not.toEqual(split(SHOTS['Ashkenazic - Binder'].systems));
    expect(tok('Ashkenazic - Weisberg', 39)).not.toEqual(split(SHOTS['Ashkenazic - Eliot Vogel'].systems));
  });
});

describe('b54: R-QUARTER-ACC, the Halab `fx` drawn as an F4 with a half sharp, no arrow', () => {
  const { items } = staff('Sephardic - Syrian - Halab (Aleppo)');
  const q = items.flatMap((it, i) => (it.kind === 'note' && it.quarter ? [i] : []));
  it('positive control: 54:1–10 has six `fx` notes, all unaltered F4 melisma notes; the shot shows the first two (items 37, 83)', () => {
    expect(q.length).toBe(6);
    expect(q.slice(0, 2)).toEqual([37, 83]);
    expect(new Set(q.map((i) => token(items[i]).replace(/:.*/, '')))).toEqual(new Set(['F^4/e(']));
  });
  it('the drawn system: U+1D132 in the accidental slot, left of the head, at the head\'s height; no quarter arrow', () => {
    const measure = (t: string) => t.length * 7;
    const sys = layoutSystems(items, rows, 1e7, measure)[0];
    const d = drawSystem(sys, { measure });
    const half = d.accidentals.filter((a) => a.text === '\u{1D132}');
    expect(half.length).toBe(6);
    expect(d.quarterArrows).toEqual([]);
    const heads = q.map((i) => d.heads.find((h) => h.ev === items[i].ev)!);
    half.forEach((a, k) => { expect(a.x).toBeLessThan(heads[k].cx); expect(a.y).toBe(heads[k].cy); });
  });
  it('accidentalText: ♯/♭ win; a quarter alone is its sign (down = U+1D133, UNVERIFIED); ♮; else none', () => {
    expect(accidentalText({ acc: null, quarter: 1 })).toBe('\u{1D132}');
    expect(accidentalText({ acc: null, quarter: -1 })).toBe('\u{1D133}');
    expect(accidentalText({ acc: 'b', quarter: 0 })).toBe('♭');
    expect(accidentalText({ acc: null, quarter: 0, natural: true })).toBe('♮');
    expect(accidentalText({ acc: null, quarter: 0 })).toBeNull();
  });
});
