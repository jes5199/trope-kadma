// Reference batch 57 (tt-handoff/shots/b57/README.txt, TT6 6.0.422, 2026-12-08, SHA256SUMS verified). Deuteronomy's end.
//
// Simchat Torah > "Ashkenazim and some Sephardim", the Chatan HaTorah tab (Deu 33:27–34:12), a fresh launch per style.
// b57-deu33-kreinces-staff{,3,5,7,9,11}.png (item 1, Kreinces) and staff-end/g57-deu34-<style>-staff{,35,40}.png (item 2:
// Kreinces, Common Melody, Avery/Binder, Weisberg, Spiro, J.Jacobson, Chabad, Syrian Halab; Halab also -staff45/50),
// f57-deu34-common-staff{,15,20,25,30,40}.png (Common Melody, more depths). Read off the shots (3x crops of the end):
//   - the staff does NOT end at 34:12. 34:12's last word (yis-ra-eil) ends with a dotted quarter rest and NO bar, then
//     the boxed (purple) "ChatanBereisheetBara" over "1:1", "B'-rei-shit ba-ra e-lo-him …", 1:2, 1:3 (Halab to 1:5, its
//     notes longer) on the staff, in all 8 styles. That is R-EOB-NO-BAR (reference b55: a book's end INSIDE the reading gets
//     no bar), now for Deuteronomy, whose end is followed by Genesis; the decor.ts UNVERIFIED note is settled.
//   - in f57-deu34-common-staff40.png the marker starts a row (1:1 is the 4th row's first item); in g57-deu34-halab the
//     row holding 1:1 also begins with it. Where a row breaks is the layout's (b56): the rule is only that the
//     Chatan Bereisheet Bara tab asks for no break.
// The speech stops at 34:12 (speak-b57: 15 verse ends), as R-EOB-CARRY says: the staff is the whole reading's.
import fs from 'node:fs';
import path from 'node:path';
import { parseReadings, type ReadingRow } from '../../src/core/readings';
import { parseSedrot, tabParts } from '../../src/core/catalog/sedrot';
import { parseTropedefs } from '../../src/core/melody/tropedef';
import { melodyFor } from '../../src/core/melody/events';
import { TROPEDEF_FILES, chosenStyle, melodyOptsFor, styleType } from '../../src/core/melody/styles';
import { staffItems, staffSpelling, type StaffItem, type StaffNote } from '../../src/core/staff/model';
import { translitLyrics } from '../../src/core/staff/translit';
import { layoutSystems } from '../../src/core/staff/layout';
import { parseTraining, isWrapped, lessonVerse } from '../../src/core/tutor/training';
import { parseExercises } from '../../src/core/tutor/exercises';
import { loadHebNames } from '../../src/core/tutor/hebNames';
import { decodeText } from '../../src/core/tutor/decode';
import { CHANT_OPTS, partFlagsFor } from '../../src/ui/chant';
import { docParts, docTab, readingDoc } from '../../src/ui/doc';
import { docStaff } from '../../src/ui/docStaff';
import { exerciseStaff, prepareLine, tutorDecor } from '../../src/ui/tutor/exerciseChant';
import { dataDir, readData } from '../helpers/data';

const db = parseReadings(readData('readings.jsonl'));
const catalog = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const option = catalog.find((r) => r.name === 'Simchat Torah')!.options.find((o) => o.name === 'Ashkenazim and some Sephardim')!;
const STYLES = ['Ashkenazic - Kreinces', 'Ashkenazic - Common Melody', 'Ashkenazic - Avery/Binder', 'Ashkenazic - Weisberg',
  'Ashkenazic - Spiro', 'Ashkenazic - J.Jacobson', 'Ashkenazic - Chabad', 'Sephardic - Syrian - Halab (Aleppo)'];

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
const glyph = (it: { kind: string; glyph: { base: string; dots: number } }) => `${it.kind === 'rest' ? 'r' : ''}${it.glyph.base}${it.glyph.dots ? '.' : ''}`;
const ref = (r: ReadingRow) => `${r.book} ${r.chapter}:${r.verse}`;

describe('b57 staff: Simchat Torah, Deu 34:12 runs on into Chatan Bereisheet Bara (Gen 1:1), 8 styles', () => {
  it('positive control: the reading\'s tabs (3-deu34-common-colours-full-a.png: Rishon … Chatan HaTorah, Chatan Bereisheet Bara, Maftir); Chatan HaTorah is Deu 33:27–34:12, the next tab Gen 1:1', () => {
    const tabs = tabParts(option);
    expect(tabs.map((t) => t.key)).toEqual(['KOHEN', 'LEVI', 'SHLISHI', 'REVII', 'CHAMISHI', 'CHATANHATORAH', 'CHATANBEREISHEETBARA', 'MAFTIR']);
    const doc = readingDoc(docParts(option, {}, null), db, tabs);
    const ch = docTab(doc, 'CHATANHATORAH')!, cb = docTab(doc, 'CHATANBEREISHEETBARA')!;
    expect([ref(doc.rows[ch.start]), ref(doc.rows[cb.start - 1]), ref(doc.rows[cb.start])]).toEqual(['deu 33:27', 'deu 34:12', 'gen 1:1']);
  });
  it.each(STYLES)('%s: 34:12 ends with a dotted quarter rest, then "ChatanBereisheetBara" over 1:1, no bar; the double bar only at the reading\'s end', (name) => {
    const { style, doc, s } = build(name);
    expect(style.name.trim()).toBe(name);
    const cb = docTab(doc, 'CHATANBEREISHEETBARA')!;
    const m = s.items.findIndex((it) => it.verse === cb.start);
    expect(m).toBeGreaterThan(0);
    const before = s.items[m - 1];
    expect([ref(s.rows[before.verse]), glyph(before)]).toEqual(['deu 34:12', 'rq.']);
    expect(s.decor.markers?.get(m)).toBe('ChatanBereisheetBara');
    expect(s.decor.breaks?.has(m) ?? false).toBe(false);
    expect(s.decor.bars.size).toBe(0); // R-EOB-NO-BAR
    const measure = (t: string) => t.length * 7;
    const systems = layoutSystems(s.items, s.rows, 1500, measure, s.decor);
    // the only bar of the whole staff is the reading's end (the Maftir, Num 30:1), not Deuteronomy's
    expect(systems.flatMap((x) => x.bars.map((b) => b.kind))).toEqual(['double']);
    expect(ref(s.rows[s.items.at(-1)!.verse])).toBe('num 30:1');
    const sys = systems.find((x) => x.items.some((p) => p.item === s.items[m]))!;
    expect(sys.verseLabels.find((l) => l.marker)).toMatchObject({ label: '1:1', marker: 'ChatanBereisheetBara' });
  });
});

// ───────────────────────── B: the High Holiday styles' staffs (hh/b57-*-staff.png) and the T19 tutor's (tutor/8-t19-staff.png)
// Each shot's FIRST ROW read note for note off 2x crops (8-t19: the exercise's last phrase and its end), as staff-b54/b55:
// `<pitch>/<glyph>[(]:<lyric>`, the accidental as drawn (every flat is drawn: no key signature, no barlines), `(` slurred
// to the next note, CAPS = bold, `-` hyphen after, `_` extender, `r<glyph>` a rest. Jacobson HH (PITCHBEND 0) draws
// naturals and F♯ only; Chabad / Spiro / Binder HH (PITCHBEND 6 / 8 / 8) draw the flats of their bend (R-STAFF-BEND).
// Jacobson's first row shows R-UPBEAT-COUNT on the staff: Num 29:7 "la- chem" is G4 QUARTER (la), G4 eighth (CHEM) slurred
// to F♯4, G4 (the old reading drew la an eighth and CHEM a quarter).
const L = 'CDEFGAB';
const token = (it: StaffItem): string => {
  const g = `${it.glyph.base}${it.glyph.dots ? '.' : ''}`;
  if (it.kind === 'rest') return `r${g}`;
  const n = it as StaffNote;
  const p = `${L[((n.step % 7) + 7) % 7]}${n.acc ?? (n.natural ? 'n' : '')}${n.quarter ? '?' : ''}${4 + Math.floor(n.step / 7)}`;
  const ly = n.lyric ? (n.lyric.bold ? n.lyric.text.toUpperCase() : n.lyric.text) + (n.lyric.hyphenAfter ? '-' : '') : '_';
  return `${p}/${g}${n.slurToNext ? '(' : ''}:${ly}`;
};
const HH: Array<{ file: string; row: string; option: string; tab: string; style: string; first: string; shot: string }> = [
  { file: 'b57-yk-maftir-jacobsonhh-staff.png', row: 'Yom Kippur', option: 'Shacharit-Holiday Melody', tab: 'MAFTIR', style: 'Ashkenazic - Jacobson High Holiday', first: 'num 29:7',
    shot: "D4/s.:U- D4/s.:ve- D4/s.:a- D4/e(:SOR C4/e(:_ D4/e(:_ E4/e(:_ D4/q:_ D4/e:la- G4/q:CHO- G4/q:desh G4/s.:ha- G4/t:sh'- G4/s.:vi- A4/e(:I G4/q.:_ rs " +
      'G4/e:ha- G4/e(:ZE F4/s.(:_ E4/s.(:_ D4/e(:_ E4/e(:_ D4/e(:_ C4/q:_ re D4/e:mik- D4/e:ra- A4/e:KO- G4/q:desh rs. D4/e:yih- G4/q:YE G4/q:la- G4/e(:CHEM F#4/e(:_ G4/e(:_' },
  { file: 'b57-ykreform-kohen-chabadhh-staff.png', row: 'Yom Kippur', option: 'Shacharit Reform Alt.-Holiday Melody', tab: 'KOHEN', style: 'Ashkenazic - Chabad High Holiday', first: 'deu 29:9',
    shot: 'Bb4/e:A- Eb5/q:TEM Bb4/e:ni- Bb4/e:tza- Bb4/e(:VIM Ab4/e(:_ Bb4/e:_ Bb4/s.:ha- Eb5/q:YOM rs. D5/q:ku- D5/s.:l\'- C5/e(:CHEM D5/e(:_ C5/e(:_ Bb4/q:_ re. ' +
      'Bb4/e:lif- Bb4/e(:NEI Db5/e(:_ Bb4/e.:_ re Bb4/e:a- Bb4/e:do- Bb4/e:NAY Ab4/s.:e- Ab4/s.:lo- Ab4/s.:hei- Ab4/e.(:CHEM' },
  { file: 'b57-yk-kohen-spirohh-staff.png', row: 'Yom Kippur', option: 'Shacharit-Holiday Melody', tab: 'KOHEN', style: 'Ashkenazic - Spiro High Holiday', first: 'lev 16:1',
    shot: 'Eb5/e:Vay- Eb5/e:da- Eb5/e(:BEIR Bb4/e(:_ Ab4/e(:_ Bb4/q:_ Bb4/s.:a- Bb4/s.:do- F5/s.(:NAY Eb5/e:_ rs. D5/e:el- D5/e:mo- Eb5/e(:SHE Bb4/q:_ re. ' +
      "Bb4/e:a- Bb4/e:cha- D5/e(:REI Bb4/e(:_ Eb5/e:_ Eb5/e(:MOT Bb4/q:_ re. C5/t.:sh'- Db5/e(:NEI Eb5/s.(:_ C5/e:_ re C5/t.:b'-" },
  { file: 'b57-rh1-kohen-binderhh-staff.png', row: 'Rosh Hashanah', option: 'Shabbat Rosh Hashanah Day 1-Holiday Melody', tab: 'KOHEN', style: 'Ashkenazic - Binder High Holiday', first: 'gen 21:1',
    shot: 'Bb4/e:Va- Bb4/e:do- Bb4/e.(:NAY Ab4/s.(:_ Bb4/s.(:_ Db5/e.(:_ C5/e(:_ Bb4/q:_ rs. Bb4/e:pa- Bb4/e.:KAD Bb4/e:et- Bb4/e:sa- Eb5/e(:RAH Bb4/q:_ re ' +
      'Bb4/e:ka- Bb4/e:a- Ab4/e:SHER Ab4/e:a- Db5/e.(:MAR C5/e(:_ Bb4/q:_ rq Bb4/e:va- F5/e(:YA- Eb5/e(:_ Db5/e(:_ C5/e:_' },
];
describe('b57 staff B: the High Holiday styles, the first row of each shot note for note', () => {
  it.each(HH)('$style ($file): the tab\'s first verse opens with the shot\'s first row', (c) => {
    const opt = catalog.find((r) => r.name === c.row)!.options.find((o) => o.name === c.option)!;
    expect(opt.type).toBe('HiHoliday');
    const style = chosenStyle(styles, styleType(opt.type), c.style)!;
    expect(style.name.trim()).toBe(c.style);
    const doc = readingDoc(docParts(opt, {}, null), db, tabParts(opt));
    const base = melodyOptsFor(CHANT_OPTS, opt.type);
    const s = docStaff(doc, tabParts(opt), (ps) => partFlagsFor(opt.type, ps, style), (rows: ReadingRow[], f) => {
      const events = melodyFor(rows, style, { ...base, ...(f ?? {}) });
      return { events, items: staffItems(events, rows, translitLyrics(rows), undefined, staffSpelling(style)) };
    }, opt.type);
    if ('error' in s) throw new Error(s.error);
    const t = docTab(doc, c.tab)!;
    expect(ref(doc.rows[t.start])).toBe(c.first);
    const want = c.shot.split(' ');
    const ours = s.items.filter((it) => it.verse >= t.start).slice(0, want.length).map(token);
    expect(ours.join(' ')).toBe(want.join(' '));
  });
  it('red: Spiro HH\'s first row in Binder HH is not the shot', () => {
    const c = HH[2], opt = catalog.find((r) => r.name === c.row)!.options.find((o) => o.name === c.option)!;
    const style = chosenStyle(styles, 'HiHoliday', 'Ashkenazic - Binder High Holiday')!;
    const t = tabParts(opt).find((x) => x.key === 'KOHEN')!;
    const rows = [db.verse('lev', 16, 1)!];
    expect(t.range.book).toBe('lev');
    const items = staffItems(melodyFor(rows, style, melodyOptsFor(CHANT_OPTS, opt.type)), rows, translitLyrics(rows), undefined, staffSpelling(style));
    expect(items.slice(0, 10).map(token).join(' ')).not.toBe(c.shot.split(' ').slice(0, 10).join(' '));
  });
});

describe('b57 staff 8: the T19 tutor (Binder Hi Holiday (Mod)), the exercise\'s last phrase and end (8-t19-staff.png)', () => {
  const heb = loadHebNames(readData('encodings/tropenames3.xml'));
  const l = parseTraining(readData('encodings/training.xml')).find((x) => x.name === 'Torah Tutorial')!.lessons.find((x) => x.name === 'High Holiday Melodies')!;
  // the last phrase, "{ End of aliya:}" MERCHA TIPCHA MERCHA SOF_PASUK ]S: the shot's 1st row from "meir-" and its 2nd row
  const LAST = 'Bb4/e:meir- Bb4/e.:CHA Bb4/e:tip- F5/e(:CHA Eb5/s.(:_ Db5/s.(:_ C5/s.(:_ Bb4/q:_ re Bb4/e:meir- Bb4/e(:CHA Ab4/q:_ Bb4/e:sof- C5/e:pa- ' +
    'C5/e(:SUK Bb4/e(:_ Ab4/e(:_ G4/e(:_ Bb4/e(:_ Ab4/q:_ rq.';
  it('the last phrase note for note, then the double bar', () => {
    const fn = fs.readdirSync(path.join(dataDir, 'tutorials')).find((x) => x.toLowerCase() === `${l.exercises!.toLowerCase()}.txt`)!;
    const ex = parseExercises(decodeText(new Uint8Array(fs.readFileSync(path.join(dataDir, 'tutorials', fn)))), l.twoLine, isWrapped(l));
    const st = chosenStyle(styles, styleType(l.type), undefined)!;
    expect(st.name).toBe('Ashkenazic - Binder Hi Holiday (Mod)');
    const p = prepareLine(ex[0].reveal ?? ex[0].show, heb, st.encoding, l.type, lessonVerse(l));
    const items = exerciseStaff(p, st, l.type);
    expect(p.phrases.at(-1)!.endOfAliyah).toBe(true);
    expect(items.filter((it) => it.verse === p.rows.length - 1).map(token).join(' ')).toBe(LAST);
    const d = tutorDecor(items, l.type);
    expect([d.end, d.bars.size]).toEqual(['double', 0]);
  });
});
