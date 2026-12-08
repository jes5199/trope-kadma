// Reference batch 55 (tt-handoff/shots/b55/README.txt, TT6 6.0.422, 2026-12-08, SHA256SUMS verified). Staff shots only.
//
// Item 9 (gen1/g55-gen1-<style>-staff0.png, -staff2.png): B'reisheet Rishon, Gen 1:1–1:5 in Ashkenazic - Weisberg,
// Ashkenazic - Chabad and Sephardic - Syrian - Halab (Aleppo), Torah. Every note, rest, slur and lyric below was read by
// eye off the shots (crops at 2x, Halab's accidentals at 4–6x), verse by verse (1:5 runs into the staff2 shot), as
// staff-b40/b54: `<pitch>/<glyph>[(]:<lyric>`, the pitch as drawn (`b`, `#`, `n` = the accidental drawn, `^` = a half
// sharp), `(` slurred to the next note, CAPS = bold, `-` a hyphen after, `_` an extender, `r<glyph>` a rest.
// Halab (PITCHBEND 4) settles b54's UNVERIFIED half of R-QUARTER-ACC: its `e/` (bent: A♭4 a quarter down) is drawn as a
// G4 head with the half sharp U+1D132, not A♭ with an arrow (R-QUARTER-SPELL, staff/model.ts staffPitch), and a half
// sharp counts as an alteration for the naturals: 1:2 "v'- ru-" A4 after "a-" A4 with the half sharp is ♮A4
// (R-QUARTER-NAT, markNaturals). Ours before b55: A♭4 + ↓ arrow on 88 notes of these five verses, and the ♮ on the
// wrong A's.
//
// Staff ends (staff-end/e55-<style>-staff{0,3,5,7,9}.png, a fresh launch per style, B'har+B'chukotai's Maftir tab, the
// staff pane after 0..9 wheel notches): in all 8 styles (Common Melody too) the Maftir's 27:34 ends the staff with a
// dotted quarter rest and the thin-thin double bar, the staves below empty; and (staff0) Sh'vi'i's own 27:34 — the
// end of Leviticus inside the reading — has only its dotted quarter rest, then the red "Maftir" over 27:32 on the same
// row, NO bar (R-EOB-NO-BAR, ui/docStaff.ts; ours drew a double bar there before b55).
import { parseReadings, type ReadingRow } from '../../src/core/readings';
import { parseSedrot, tabParts } from '../../src/core/catalog/sedrot';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { melodyFor } from '../../src/core/melody/events';
import { TROPEDEF_FILES, chosenStyle, melodyOptsFor } from '../../src/core/melody/styles';
import { staffItems, staffSpelling, type StaffItem, type StaffNote } from '../../src/core/staff/model';
import { translitLyrics } from '../../src/core/staff/translit';
import { layoutSystems } from '../../src/core/staff/layout';
import { drawSystem } from '../../src/ui/staffGeometry';
import { CHANT_OPTS, partFlagsFor } from '../../src/ui/chant';
import { docParts, docTab, readingDoc } from '../../src/ui/doc';
import { docStaff } from '../../src/ui/docStaff';
import { readData } from '../helpers/data';

const OPTS = { voiceAdj: 0 as const, bpm: 46, endOfAliyah: true }; // = ui/chant.ts CHANT_OPTS
const db = parseReadings(readData('readings.jsonl'));
const catalog = parseSedrot(readData('encodings/sedrot.xml'));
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
const split = (verses: string[]) => verses.join(' ').split(' ');
const RISHON: ReadingRow[] = [...Array.from({ length: 31 }, (_, i) => db.verse('gen', 1, i + 1)!), ...[1, 2, 3].map((v) => db.verse('gen', 2, v)!)];
function staff(name: string): { style: Style; items: StaffItem[] } {
  const style = chosenStyle(styles, 'Torah', name)!;
  expect(style.name.trim()).toBe(name);
  return { style, items: staffItems(melodyFor(RISHON, style, melodyOptsFor(OPTS, 'Torah')), RISHON, translitLyrics(RISHON), undefined, staffSpelling(style)) };
}

// one string per verse, 1:1 to 1:5 (its closing rest)
const SHOTS: Record<string, { file: string; bend: number; verses: string[] }> = {
  'Ashkenazic - Weisberg': { file: 'g55-gen1-weisberg-staff0.png', bend: 0, verses: [
    "A4/t.:B'- A4/e:rei- A4/e(:SHIT C5/s.(:_ G4/e:_ re G4/e:ba- F4/e(:RA D4/e:_ C4/e:e- C4/e:lo- G4/q:HIM rq G4/e.:EIT G4/e:ha- G4/e:sha- A4/e(:MA- C5/s.:_ G4/e:yim re E4/t.:v'- G4/e:EIT G4/e:ha- F4/e:A- C4/q:retz rq.",
    "A4/t.:V'- A4/e:ha- G4/e(:A- F4/e(:_ E4/e:_ D4/e:retz re F4/e:ha- F4/t.:y'- F4/e:TAH C5/e:TO- C5/e.:hu rs. A4/e:va- C5/e:VO- G4/e:hu re. A4/t.:v'- A4/e(:CHO- C5/s.:_ G4/e:shech re G4/e:al- G4/t.:p'- F4/e(:NEI D4/e:_ C4/t.:t'- G4/q:HOM rq A4/t.:v'- A4/e(:RU- G4/e(:_ A4/e.:_ A4/e:ach A4/e:e- A4/e:lo- C5/e(:HIM G4/e.:_ re. A4/t.:m'- A4/e:ra- A4/e(:CHE- C5/s.:_ G4/e:fet re E4/e:al- E4/t.:p'- G4/e:NEI G4/e:ha- F4/e:MA- C4/q:yim rq.",
    "E4/e:Va- G4/e.:YO- G4/e:mer G4/e:e- G4/e:lo- A4/e(:HIM C5/s.(:_ G4/e:_ re G4/t.:y'- F4/e(:HI D4/e:_ G4/q:OR rq G4/e:vay- G4/e:hi- F4/e(:OR C4/q.:_ rq.",
    "A4/e:Va- C5/e.(:YAR Bb4/s.(:_ A4/s.(:_ G4/e.:_ G4/e:e- G4/e:lo- F4/e(:HIM E4/e(:_ F4/e(:_ G4/q:_ rs. A4/e:et- A4/e:ha- A4/e(:OR C5/s.(:_ G4/e:_ re C4/e:ki- G4/q:TOV rq A4/e:va- A4/e:yav- A4/e(:DEIL G4/e(:_ A4/e.:_ A4/e:e- A4/e:lo- C5/e(:HIM G4/e.:_ re. G4/e.:BEIN G4/e:ha- A4/e(:OR C5/s.(:_ G4/e:_ re E4/e:u- G4/e:VEIN G4/e:ha- F4/e:CHO- C4/q:shech rq.",
    "F4/e:Va- F4/e:yik- A4/e.:RA A4/e:e- A4/e:lo- A4/s.(:HIM C4/s.(:_ F4/s.:_ re F4/e:la- C5/e.:OR rs. C5/e(:YOM G4/e.:_ re. A4/t.:v'- A4/e:la- A4/e(:CHO- C5/s.:_ G4/e:shech re F4/e:KA- D4/e:ra G4/q:LAY- G4/q:lah rq E4/e:vay- E4/e:hi- G4/e.:E- G4/e:rev G4/e:vay- G4/e:hi- A4/e(:VO- C5/s.:_ G4/e:ker re G4/e:YOM G4/e:e- F4/e(:CHAD C4/q.:_ rq.",
  ] },
  'Ashkenazic - Chabad': { file: 'g55-gen1-chabad-staff0.png', bend: 0, verses: [
    "G4/t.:B'- G4/e:rei- A4/e(:SHIT G4/q:_ re G4/e:ba- F4/e:RA C4/e:e- C4/e:lo- G4/e.:HIM rq G4/e(:EIT E4/e:_ G4/e:ha- G4/e:sha- A4/e:MA- G4/q:yim re C4/t.:v'- G4/e(:EIT E4/e:_ G4/e:ha- A4/e.:A- F4/e.:retz rq.",
    "G4/t.:V'- G4/e:ha- G4/q.(:A- A4/e(:_ G4/e(:_ F4/e(:_ E4/e:_ D4/e:retz re G4/e:ha- G4/t.:y'- G4/e:TAH C5/e.:TO- A4/e:hu rs. A4/e:va- C5/e.:VO- G4/e:hu re. G4/t.:v'- A4/e:CHO- G4/q:shech re G4/e:al- G4/t.:p'- F4/e:NEI C4/t.:t'- G4/e.:HOM rq G4/t.:v'- F4/e(:RU- G4/e(:_ A4/e:_ A4/s.:ach A4/e:e- A4/e:lo- C5/e.(:HIM G4/e:_ re. G4/t.:m'- G4/e:ra- A4/e:CHE- G4/q:fet re C4/e:al- C4/t.:p'- G4/e(:NEI E4/e:_ G4/e:ha- A4/e.:MA- F4/e.:yim rq.",
    "C4/e:Va- G4/e:YO- E4/e:mer G4/e:e- G4/e:lo- A4/e(:HIM G4/q:_ re G4/t.:y'- F4/e:HI G4/e.:OR rq G4/e:vay- G4/e:hi- A4/e.(:OR F4/q:_ rq.",
    "A4/e:Va- C5/e(:YAR Bb4/s.(:_ A4/s.(:_ G4/s.(:_ A4/e(:_ G4/s.:_ G4/e:e- G4/e:lo- F4/s.(:HIM G4/t(:_ F4/t(:_ E4/s.(:_ F4/s.(:_ G4/e:_ rs. G4/e:et- G4/e:ha- A4/e(:OR G4/q:_ re C4/e:ki- G4/e.:TOV rq G4/e:va- G4/e:yav- F4/e(:DEIL G4/e(:_ A4/e:_ A4/e:e- A4/e:lo- C5/e.(:HIM G4/e:_ re. G4/e(:BEIN E4/e:_ G4/e:ha- A4/e(:OR G4/q:_ re C4/e:u- G4/e(:VEIN E4/e:_ G4/e:ha- A4/e.:CHO- F4/e.:shech rq.",
    "A4/e:Va- A4/e:yik- C5/e(:RA A4/e:_ D4/e:e- D4/e:lo- G4/s(:HIM D4/s(:_ G4/e:_ re G4/e:la- C5/e.(:OR A4/e:_ rs. C5/e.(:YOM G4/e:_ re. G4/t.:v'- G4/e:la- A4/e:CHO- G4/q:shech re F4/e:KA- F4/e:ra G4/e.:LAY- G4/e:lah rq C4/e:vay- C4/e:hi- G4/e:E- E4/e:rev G4/e:vay- G4/e:hi- A4/e:VO- G4/q:ker re G4/e(:YOM E4/e:_ G4/e:e- A4/e.(:CHAD F4/q:_ rq.",
  ] },
  'Sephardic - Syrian - Halab (Aleppo)': { file: 'g55-gen1-halab-staff0.png', bend: 4, verses: [
    "G^4/t.:B'- G^4/e:rei- Gb4/e.:SHIT re G^4/e:ba- Gb4/e.:RA E4/e:e- E4/e:lo- Gb4/e(:HIM G^4/q:_ rq G^4/q:EIT E4/e:ha- E4/e:sha- Gb4/q:MA- Gb4/q:yim re Gb4/s.:v'- G^4/q:EIT Gb4/e:ha- G^4/h:A- G^4/q.:retz rq.",
    "B4/t:V'- B4/s.:ha- A^4/e(:A- Db5/e(:_ B4/e:_ G^4/q:retz re Gb4/q:ha- Gb4/s.:y'- G^4/q:TAH Gb4/q:TO- Gb4/e:hu rs. B4/e:va- G^4/q:VO- G^4/q:hu re. G^4/t.:v'- Gb4/e.:CHO- Gb4/e:shech re G^4/e:al- G^4/t.:p'- Gb4/e.:NEI E4/t.:t'- Gb4/e(:HOM G^4/q:_ rq An4/t.:v'- Gb4/q:RU- Gb4/q:ach A^4/s.:e- B4/e:lo- G^4/q:HIM re. E4/t.:m'- E4/e:ra- Gb4/q:CHE- Gb4/q:fet re Gb4/q:al- Gb4/s.:p'- G^4/q:NEI Gb4/e:ha- G^4/h:MA- G^4/q.:yim rq.",
    "Gb4/q:Va- G^4/q:YO- G^4/q:mer Gb4/e:e- Gb4/e:lo- Gb4/e.:HIM re Gb4/t.:y'- Gb4/e.:HI Gb4/e(:OR G^4/q:_ rq Gb4/e:vay- Gb4/e:hi- G^4/h:OR rq.",
    "G^4/e:Va- B4/e.(:YAR A^4/e(:_ B4/q:_ G^4/e:e- G^4/e:lo- An4/e(:HIM Gb4/e(:_ G^4/q:_ rs. G^4/e:et- G^4/e:ha- Gb4/e.:OR re E4/e:ki- Gb4/e(:TOV G^4/q:_ rq A4/e:va- A4/e:yav- Gb4/q:DEIL A^4/s.:e- B4/e:lo- G^4/q:HIM re. G^4/q:BEIN E4/e:ha- Gb4/q:OR re Gb4/q:u- G^4/q:VEIN Gb4/e:ha- G^4/h:CHO- G^4/q.:shech rq.",
    "G^4/e:Va- G^4/e:yik- An4/e:RA G^4/e:e- A4/e:lo- B4/e(:HIM G^4/e:_ re A4/e:la- Gb4/q:OR rs. G^4/q:YOM re. G^4/t.:v'- G^4/e:la- Gb4/e.:CHO- Gb4/e:shech re Gb4/e.:KA- Gb4/e:ra Gb4/e(:LAY- G^4/q:_ G^4/q:lah rq Gb4/q:vay- Gb4/q:hi- G^4/q:E- G^4/q:rev E4/e:vay- E4/e:hi- Gb4/q:VO- Gb4/q:ker re G^4/q:YOM Gb4/e:e- G^4/h:CHAD rq.",
  ] },
};

describe('b55 9: Gen 1:1–1:5 staff in three Torah styles = the shots, note for note', () => {
  it.each(Object.keys(SHOTS))('%s', (name) => {
    const { style, items } = staff(name);
    expect(style.pitchbend).toBe(SHOTS[name].bend);
    const want = split(SHOTS[name].verses);
    expect(want.length).toBeGreaterThan(150);
    // positive control: the shots' span ends with 1:5's closing rest, and 1:6 follows it
    const n15 = items.filter((it) => RISHON[it.verse].chapter === 1 && RISHON[it.verse].verse <= 5).length;
    expect(n15).toBe(want.length);
    expect(items.slice(0, want.length).map(token)).toEqual(want);
  });
  it('red: a neighbour style\'s staff is not the shot (Weisberg ≠ Spiro; Halab ≠ Moroccan Casablanca)', () => {
    const tok = (n: string, k: number) => staff(n).items.slice(0, k).map(token);
    expect(tok('Ashkenazic - Spiro', 40)).not.toEqual(split(SHOTS['Ashkenazic - Weisberg'].verses).slice(0, 40));
    expect(tok('Sephardic - Moroccan - Casablanca', 40)).not.toEqual(split(SHOTS['Sephardic - Syrian - Halab (Aleppo)'].verses).slice(0, 40));
  });
});

describe('b55 9: R-QUARTER-SPELL and R-QUARTER-NAT, Torah Halab (PITCHBEND 4) drawn', () => {
  const { items } = staff('Sephardic - Syrian - Halab (Aleppo)');
  const n15 = items.filter((it) => RISHON[it.verse].chapter === 1 && RISHON[it.verse].verse <= 5);
  it('no note of 1:1–1:5 is an altered note with a quarter (the old A♭ + ↓); the half-sharp notes are G4 and A4', () => {
    const q = n15.filter((it): it is StaffNote => it.kind === 'note' && it.quarter !== 0);
    expect(q.length).toBeGreaterThan(50); // positive control: the bent `e/` is everywhere in these verses
    expect(q.every((n) => n.acc === null && n.quarter === 1)).toBe(true);
    expect(new Set(q.map((n) => token(n).slice(0, 3)))).toEqual(new Set(['G^4', 'A^4']));
  });
  it('the first system drawn: U+1D132 on every half-sharp head, at its height and left of it; no quarter arrow; ♮ on 1:2 "v\'-"', () => {
    const measure = (t: string) => t.length * 7;
    const sys = layoutSystems(n15, RISHON, 1e7, measure)[0];
    const d = drawSystem(sys, { measure });
    expect(d.quarterArrows).toEqual([]);
    const half = d.accidentals.filter((a) => a.text === '\u{1D132}');
    const qi = n15.flatMap((it, i) => (it.kind === 'note' && it.quarter ? [i] : []));
    expect(half.length).toBe(qi.length);
    const heads = qi.map((i) => d.heads.find((h) => h.ev === n15[i].ev)!);
    half.forEach((a, k) => { expect(a.x).toBeLessThan(heads[k].cx); expect(a.y).toBe(heads[k].cy); });
    expect(d.accidentals.filter((a) => a.text === '♮').length).toBe(n15.filter((it) => it.kind === 'note' && it.natural).length);
    expect(n15.filter((it) => it.kind === 'note' && it.natural).map((it) => token(it))).toEqual(["An4/t.:v'-", 'An4/e(:HIM', 'An4/e:RA']);
  });
});

describe("b55 staff ends: B'har+B'chukotai, the whole reading's staff, in the 8 styles of staff-end/", () => {
  const option = catalog.find((r) => r.name === "B'har+B'chukotai")!.options.find((o) => o.type === 'Torah' && o.name === 'Shabbat')!;
  const STYLES = ['Ashkenazic - Common Melody', 'Ashkenazic - Binder Mod 2', 'Ashkenazic - Weisberg', 'Ashkenazic - Spiro', 'Ashkenazic - J.Jacobson',
    'Ashkenazic - Chabad', 'Ashkenazic - Landau', 'Sephardic - Syrian - Halab (Aleppo)'];
  const build = (name: string) => {
    const style = chosenStyle(styles, 'Torah', name)!;
    const doc = readingDoc(docParts(option, {}, null), db, tabParts(option));
    const base = melodyOptsFor(CHANT_OPTS, option.type);
    const s = docStaff(doc, tabParts(option), (ps) => partFlagsFor(option.type, ps, style), (rows: ReadingRow[], f) => {
      const events = melodyFor(rows, style, { ...base, ...(f ?? {}) });
      return { events, items: staffItems(events, rows, translitLyrics(rows), undefined, staffSpelling(style)) };
    }, option.type);
    if ('error' in s) throw new Error(s.error);
    return { style, doc, s };
  };
  it.each(STYLES)('%s: the Maftir\'s 27:34 ends with a dotted quarter rest and the thin-thin double bar; Sh\'vi\'i\'s 27:34 with its rest, then "Maftir", no bar', (name) => {
    const { style, doc, s } = build(name);
    expect(style.name.trim()).toBe(name);
    const last = s.items.at(-1)!;
    expect([s.rows[last.verse].chapter, s.rows[last.verse].verse, last.verse]).toEqual([27, 34, s.rows.length - 1]);
    expect(`${last.kind === 'rest' ? 'r' : ''}${last.glyph.base}${last.glyph.dots ? '.' : ''}`).toBe('rq.');
    expect(s.decor.end).toBe('double');
    const m = s.items.findIndex((it) => it.verse === docTab(doc, 'MAFTIR')!.start);
    const before = s.items[m - 1];
    expect([s.rows[before.verse].verse, before.kind, before.glyph.base, before.glyph.dots]).toEqual([34, 'rest', 'q', 1]);
    expect(s.decor.bars.size).toBe(0); // R-EOB-NO-BAR: no bar anywhere mid-staff
    expect(s.decor.markers?.get(m)).toBe('Maftir');
    expect(s.decor.breaks?.has(m) ?? false).toBe(false); // the same row
    // drawn: the last system's two strokes, after the rest
    const measure = (t: string) => t.length * 7;
    const systems = layoutSystems(s.items, s.rows, 1500, measure, s.decor);
    expect(systems.flatMap((x) => x.bars.map((b) => b.kind))).toEqual(['double']);
    const d = drawSystem(systems.at(-1)!, { measure, width: 1500 });
    expect(d.barlines.length).toBe(2);
    expect(d.barlines[0].x1).toBeGreaterThan(Math.max(...d.hits.map((h) => h.x)));
  });
  it('the last row, Weisberg (e55-weisberg-staff5.png row 3, 27:34 "a-sher tzi-vah … b\'-har si-nay"), note for note; "a-do-nay", "si-nay" (R-LYR-AY)', () => {
    const { s } = build('Ashkenazic - Weisberg');
    const ROW = "re F4/e:a- A4/e.:SHER A4/e:tzi- C5/e.(:VAH Bb4/s.(:_ A4/s.(:_ G4/e.:_ G4/e:a- G4/e:do- F4/e(:NAY E4/e(:_ F4/e(:_ G4/q:_ rs. A4/e:et- A4/e:mo- A4/e(:SHE C5/s.(:_ G4/e:_ re G4/e:el- G4/t.:b'- F4/e(:NEI D4/e:_ C4/e:yis- C4/e:ra- G4/q:EIL rq D5/t.:b'- D5/e(:HAR C5/e(:_ A4/e:_ re G4/e:si- G4/e(:NAY F4/q.:_ rq.".split(' ');
    expect(s.items.slice(-ROW.length).map(token)).toEqual(ROW);
  });
});
