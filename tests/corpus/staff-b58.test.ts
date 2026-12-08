// Reference batch 58 (tt-handoff/shots/b58/README.txt, TT6 6.0.422, 2026-12-08, SHA256SUMS verified): the megillot styles' and
// the blessings' staffs. Each shot read note for note off 2–3x crops, as staff-b57: `<pitch>/<glyph>[(]:<lyric>`, the
// accidental as drawn (no key signature, no barlines: every flat drawn, `n` a natural), `(` slurred to the next note,
// CAPS = bold, `-` hyphen after, `_` extender, `r<glyph>` a rest. The staff is the whole reading's (ui/docStaff.ts).
//   1 Esther, Chabad (b58-est4-chabad-staff.png) and staff-only Spiro, Jacobson (staff/e58-est4-*-staff.png): the run-on
//     from 3:15's end into 4:1, two rows. Chabad's 3:15 v'-ha-IR shu-SHAN (an EICHAH passage at Ch. 3's end) is
//     R-THEME-EOC-STYLE (MERCHA EICHAH BEFORE=TIPCHA A4 A4 D♮5; TIPCHA D5 D5 Db5 B4), its 4:1 "sak" R-TROPEGROUP-NONE
//     (D5 Db5 B4): speak-b58 gates both in the speech.
//   2 Ruth 1:1, Rosowsky/JTS (b58-ruth1-rosowskyjts-staff.png) and Spiro (staff/e58-ruth1-spiro-staff.png): the first row.
//   3 Eichah Ch. 5's end, Rosen/JTS (staff/f58-lam5-rosenjts-staff{30,35}.png): 5:22 "ad m'-od", a dotted quarter rest,
//     then the purple "R2" over "5:21" on the SAME system (R-REPEAT-RUN-ON, ui/docStaff.ts), the repeat sung through
//     "k'-ke-dem" with its closing cadence (DEISH F4, not the first 5:21's Ab4), a dotted quarter rest, the double bar.
//   4 Es18B in Spiro, Jacobson, Chabad (tutor/b58-es18b-*-staff.png): the first row.
//   5 T18A, "Ashkenazic - Binder" as the notice set it (tutor/b58-t18a-staff.png, b58-t18a-notice.png): the first row.
import fs from 'node:fs';
import path from 'node:path';
import { parseReadings, type ReadingRow } from '../../src/core/readings';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { melodyFor } from '../../src/core/melody/events';
import { TROPEDEF_FILES, chosenStyle, defaultStyle, firstOpenDialog, melodyOptsFor, styleType } from '../../src/core/melody/styles';
import { staffItems, staffSpelling, type StaffItem, type StaffNote } from '../../src/core/staff/model';
import { translitLyrics } from '../../src/core/staff/translit';
import { layoutSystems } from '../../src/core/staff/layout';
import { parseTraining, isWrapped, lessonVerse } from '../../src/core/tutor/training';
import { parseExercises } from '../../src/core/tutor/exercises';
import { loadHebNames } from '../../src/core/tutor/hebNames';
import { decodeText } from '../../src/core/tutor/decode';
import { CHANT_OPTS, partFlagsFor } from '../../src/ui/chant';
import { docParts, readingDoc } from '../../src/ui/doc';
import { docStaff } from '../../src/ui/docStaff';
import { exerciseStaff, prepareLine, tutorDecor } from '../../src/ui/tutor/exerciseChant';
import { dataDir, readData } from '../helpers/data';

const db = parseReadings(readData('readings.jsonl'));
const catalog = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const meg = catalog.find((r) => r.name === 'Megillot')!;
const opt = (name: string) => meg.options.find((o) => o.name === name)!;
const L = 'CDEFGAB';
const token = (it: StaffItem): string => {
  const g = `${it.glyph.base}${it.glyph.dots ? '.' : ''}`;
  if (it.kind === 'rest') return `r${g}`;
  const n = it as StaffNote;
  const p = `${L[((n.step % 7) + 7) % 7]}${n.acc ?? (n.natural ? 'n' : '')}${n.quarter ? '?' : ''}${4 + Math.floor(n.step / 7)}`;
  const ly = n.lyric ? (n.lyric.bold ? n.lyric.text.toUpperCase() : n.lyric.text) + (n.lyric.hyphenAfter ? '-' : '') : '_';
  return `${p}/${g}${n.slurToNext ? '(' : ''}:${ly}`;
};
const build = (o: SedrotOption, name: string, edit: (s: Style) => Style = (s) => s) => {
  const style = edit(chosenStyle(styles, styleType(o.type), name)!);
  const doc = readingDoc(docParts(o, {}, null), db, tabParts(o));
  const base = melodyOptsFor(CHANT_OPTS, o.type);
  const s = docStaff(doc, tabParts(o), (ps) => partFlagsFor(o.type, ps, style), (rows: ReadingRow[], f) => {
    const events = melodyFor(rows, style, { ...base, ...(f ?? {}) });
    return { events, items: staffItems(events, rows, translitLyrics(rows), undefined, staffSpelling(style)) };
  }, o.type);
  if ('error' in s) throw new Error(s.error);
  return { style, doc, s };
};
const at = (rows: ReadingRow[], ch: number, v: number) => rows.findIndex((r) => r.chapter === ch && r.verse === v);
const lastIdx = <T,>(xs: T[], f: (x: T) => boolean) => { for (let i = xs.length - 1; i >= 0; i--) if (f(xs[i])) return i; return -1; };
/** the shot's tokens, from the first item `from` on */
const from = (items: StaffItem[], i: number, n: number) => items.slice(i, i + n).map(token).join(' ');

// ───────────────────────── 1: Esther, 3:15's end run on into 4:1 (two rows of each shot)
const EST: Array<{ style: string; shot: string; start: string; tokens: string }> = [
  { style: 'Ashkenazic - Chabad', shot: 'b58-est4-chabad-staff.png', start: "v'-",
    tokens: "A4/t.:v'- A4/e:ha- Dn5/q:IR D5/e:shu- D5/e(:SHAN Db5/e(:_ B4/e:_ re B4/e:na- A4/e(:VO- Ab4/e:_ Gb4/q:chah rq. " +
      'Db5/e:U- Db5/e:mor- Db5/e:do- Db5/q.(:CHAY B4/s.(:_ An4/s.(:_ Ab4/s.(:_ Gb4/s.(:_ An4/e(:_ Gb4/e(:_ E4/q:_ re Db5/e:ya- E5/e.:DA rs. ' +
      'Ab4/e:et- Ab4/e:kol- Ab4/e:a- An4/e:SHER B4/e:na- B4/e:a- Db5/e(:SAH A4/e:_ re. B4/e:va- B4/e:yik- B4/e:RA Db5/e:mor- Db5/e:do- E5/e.:CHAY rs. ' +
      "B4/e:et- B4/t:b'- B4/e:ga- Db5/e(:DAV A4/e:_ re. A4/e:va- A4/e:yil- Dn5/q:BASH D5/e(:SAK Db5/e(:_ B4/e:_ re B4/e:va- A4/e(:EI- Ab4/e:_ Gb4/q:fer rq " +
      'Db5/e:va- Db5/e:yei- E5/e.:TZEI rs.' },
  { style: 'Ashkenazic - Spiro', shot: 'staff/e58-est4-spiro-staff.png', start: "v'-",
    tokens: "E4/t.:v'- E4/e:ha- C5/q:IR C5/e:shu- C5/e(:SHAN B4/e(:_ A4/e.:_ re E4/e(:na- A4/e:_ Gn4/e.(:VO- Gb4/e:_ E4/e:chah rq. " +
      'B4/e:U- B4/e:mor- B4/e:do- B4/q.(:CHAY A4/s.(:_ Gn4/s.(:_ Gb4/s.(:_ E4/s.(:_ Gn4/e(:_ E4/e(:_ D4/q:_ re B4/e:ya- E5/e(:DA D5/e:_ rs. ' +
      'D4/e:et- D4/e:kol- D4/e:a- A4/s.(:SHER Gb4/s.(:_ A4/e:_ A4/e:na- A4/e:a- B4/e(:SAH Gn4/e:_ re. D5/e:va- D5/e:yik- D5/e(:RA B4/e(:_ G4/e:_ ' +
      "B4/e:mor- B4/e:do- E5/e(:CHAY D5/e:_ rs. A4/e:et- A4/t:b'- A4/e:ga- B4/e(:DAV G4/e:_ re. E4/e:va- E4/e:yil- C5/q:BASH C5/e(:SAK B4/e(:_ A4/e.:_ re " +
      'A4/e:va- G4/e(:EI- Gb4/e:_ E4/q:fer rq B4/e:va- B4/e:yei- E5/e(:TZEI D5/e:_ rs.' },
  // the shot's first row starts at 3:15's "na-" (the row above, v'-ha-ir shu-shan, is off the pane)
  { style: 'Ashkenazic - Jacobson', shot: 'staff/e58-est4-jacobson-staff.png', start: 'na-',
    tokens: 'F4/e(:na- Bb4/e:_ Ab4/e(:VO- G4/e:_ F4/q:chah rq. ' +
      'C5/e:U- C5/e:mor- C5/e:do- C5/e(:CHAY Bb4/s.(:_ Ab4/s.(:_ F4/s.(:_ Ab4/e(:_ F4/e(:_ Eb4/e:_ re C5/e:ya- F5/e(:DA Eb5/e:_ rs. ' +
      'Eb5/e:et- Eb5/e:kol- Eb5/e:a- Ab4/e:SHER Bb4/e:na- Bb4/e:a- C5/e(:SAH Ab4/q:_ re. Eb5/e:va- Eb5/e:yik- Eb5/e(:RA Db5/e:_ C5/e:mor- C5/e:do- F5/e(:CHAY Eb5/e:_ rs. ' +
      "Bb4/e:et- Bb4/t:b'- Bb4/e:ga- C5/e(:DAV Ab4/q:_ re. Eb4/e:va- Eb4/e:yil- Bn4/q:BASH Db5/e(:SAK C5/e(:_ Bb4/q:_ re F4/e(:va- Bb4/e:_ Ab4/e(:EI- G4/e:_ F4/q:fer rq " +
      'C5/e:va- C5/e:yei- F5/e(:TZEI Eb5/e:_ rs.' },
];
describe('b58 staff 1: Esther 3:15 → 4:1 in Chabad, Spiro, Jacobson, note for note', () => {
  it.each(EST)('$style ($shot)', (c) => {
    const { style, doc, s } = build(opt('Megillat Esther'), c.style);
    expect(style.name.trim()).toBe(c.style);
    const v315 = at(doc.rows, 3, 15), v41 = at(doc.rows, 4, 1);
    expect(v41).toBe(v315 + 1);
    // the last note of 3:15 with the start lyric: the row the shot begins with
    const i = lastIdx(s.items, (it) => it.verse === v315 && it.kind === 'note' && it.lyric?.text + (it.lyric?.hyphenAfter ? '-' : '') === c.start);
    expect(i).toBeGreaterThan(0);
    const want = c.tokens.split(' ');
    expect(from(s.items, i, want.length)).toBe(c.tokens);
    // no marker and no bar at the chapter's start (b4/1a, b49 1: Esther runs on)
    expect(s.decor.markers).toBeUndefined();
    expect(s.decor.bars.size).toBe(0);
  });
  it('red: Chabad\'s rows drawn in Jacobson are not the Chabad shot', () => {
    const { doc, s } = build(opt('Megillat Esther'), 'Ashkenazic - Jacobson');
    const v315 = at(doc.rows, 3, 15);
    const i = lastIdx(s.items, (it) => it.verse === v315 && it.kind === 'note' && it.lyric?.text === "v'" && it.lyric.hyphenAfter);
    expect(from(s.items, i, 20)).not.toBe(EST[0].tokens.split(' ').slice(0, 20).join(' '));
  });
  // R-THEME-EOC-STYLE off: a never-sung trope whose context names END_OF_CHAPTER opens the rule's gate and changes nothing
  // else. Then R-THEME-EOC fires on 3:15's themed words in the chapter's closing phrase: Spiro's IR sings `g` (B4), not the
  // shot's C5 (its shu-SHAN unchanged); Chabad's v'-ha-IR is not the shot's A4 A4 D♮5 and its shu-SHAN two plain eighths
  // A4 A4, not the shot's D5 D5–Db5–B4 melisma (the 2 marks of speak-b58). Two shots read independently; from "na-" on
  // (outside the themed words) nothing moves. Jacobson's shot starts at "na-": it cannot tell.
  const eocOn = (s: Style): Style => {
    const any = [...s.tropes.values()][0];
    return { ...s, tropes: new Map([...s.tropes, ['ZZZ_EOC', { ...any, contexts: [{ ...any.contexts[0], attrs: { END_OF_CHAPTER: 'TRUE' } }] }]]) };
  };
  it.each(EST.slice(0, 2))('red (R-THEME-EOC-STYLE off): $style\'s 3:15 v\'-ha-IR is not the shot\'s', (c) => {
    const { doc, s } = build(opt('Megillat Esther'), c.style, eocOn);
    const v315 = at(doc.rows, 3, 15);
    const i = lastIdx(s.items, (it) => it.verse === v315 && it.kind === 'note' && it.lyric?.text === "v'" && it.lyric.hyphenAfter);
    expect(from(s.items, i, 3)).not.toBe(c.tokens.split(' ').slice(0, 3).join(' '));
    const want = c.tokens.split(' '), k = want.findIndex((t) => t.endsWith(':na-'));
    const j = s.items.findIndex((it, x) => x > i && it.kind === 'note' && it.lyric?.text === 'na' && !!it.lyric.hyphenAfter);
    expect(from(s.items, j, 30)).toBe(want.slice(k, k + 30).join(' ')); // from "na-" on, as before
    if (c.style === 'Ashkenazic - Chabad') expect(from(s.items, i + 3, 2)).toBe('A4/e:shu- A4/e:SHAN');
  });
});

// ───────────────────────── 2: Ruth 1:1, the first row (and the next row's first two items)
const RUTH = [
  { style: 'Ashkenazic - Rosowsky/JTS', shot: 'b58-ruth1-rosowskyjts-staff.png',
    tokens: "A4/e:Vay- A4/s.(:HI G4/s.(:_ F#4/s.(:_ E4/s.(:_ F#4/s.(:_ G4/s.(:_ F#4/q:_ re F#4/e:bi- C#5/e(:MEI B4/q:_ rs. F#4/t.:sh'- F#4/e(:FOT " +
      "A4/s(:_ G#4/s(:_ A4/e:_ A4/e:ha- A4/e:sho- A4/t:f'- B4/q(:TIM F#4/e:_ re. D4/e:vay- F#4/q:HI F#4/e:ra- A4/e(:AV F#4/e:_ re F#4/e:ba- E4/e(:A- D4/e(:_ " +
      'F#4/q:_ F#4/q:retz rq' },
  { style: 'Ashkenazic - Spiro', shot: 'staff/e58-ruth1-spiro-staff.png',
    tokens: "B4/e:Vay- B4/q(:HI A4/s.(:_ Ab4/s.(:_ Gb4/s.(:_ Ab4/e.:_ re Ab4/e:bi- Eb5/e.:MEI rs. B4/t.:sh'- B4/s.(:FOT An4/s.(:_ B4/e:_ B4/s.:ha- " +
      "B4/s.:sho- B4/t:f'- B4/e.(:TIM A4/s.(:_ Ab4/e:_ re. Ab4/e:vay- Ab4/q:HI Ab4/e:ra- B4/e(:AV Ab4/e:_ re Gb4/e:ba- En4/q(:A- An4/s.:_ Ab4/q:retz rq Ab4/e:va-" },
];
describe('b58 staff 2: Ruth 1:1 in Rosowsky/JTS and Spiro, the first row note for note, "R1" over 1:1', () => {
  it.each(RUTH)('$style ($shot)', (c) => {
    const { style, s } = build(opt('Megillat Ruth'), c.style);
    expect(style.name.trim()).toBe(c.style);
    expect(from(s.items, 0, c.tokens.split(' ').length)).toBe(c.tokens);
    expect(s.decor.marker).toBe('R1');
  });
  it('red: the Rosowsky/JTS row is not Spiro\'s', () => {
    const { s } = build(opt('Megillat Ruth'), 'Ashkenazic - Spiro');
    expect(from(s.items, 0, 10)).not.toBe(RUTH[0].tokens.split(' ').slice(0, 10).join(' '));
  });
});

// ───────────────────────── 3: Eichah Ch. 5's end in Rosen/JTS: 5:22, then R2 = 5:21 again on the same system, ||
const LAM_END = "F4/e:ad- F4/t.:m'- Eb4/q(:OD D4/q(:_ C4/q:_ rq. G4/e:Ha- G4/e:shi- Bb4/q:VEI- Bb4/q:nu Bb3/e:a- Bb3/e:do- Eb4/e:NAY re G4/e:ei- " +
  "C5/e:LE- Bb4/e:cha rs. F4/t.:v'- F4/e:na- G4/e:SHU- Eb4/e:vah re. C4/e:cha- F4/q:DEISH F4/e:ya- C5/q.(:MEI- Bb4/s.(:_ Ab4/s.(:_ G4/s.:_ F4/e:nu re " +
  "C4/t.(:k'- F4/t.:_ Eb4/e.(:KE- D4/e:_ C4/e:dem rq.";
describe('b58 staff 3: Eichah Ch. 5\'s end (Rosen/JTS): 5:22, "R2" over the repeated 5:21 on the same system, the double bar', () => {
  const { style, doc, s } = build(opt('Eichah (Lamentations)'), 'Ashkenazic - Rosen/JTS');
  const v522 = at(doc.rows, 5, 22), rep = doc.rows.length - 1;
  const r2 = s.items.findIndex((it) => it.verse === rep);
  it('positive control: the style; the document ends 5:22 then the repeated 5:21 (the Ch. 5 tab\'s fold)', () => {
    expect(style.name.trim()).toBe('Ashkenazic - Rosen/JTS');
    expect(doc.rows.slice(-2).map((r) => `${r.chapter}:${r.verse}`)).toEqual(['5:22', '5:21']);
    expect(rep).toBe(v522 + 1);
    expect(r2).toBeGreaterThan(0);
  });
  it('note for note from 5:22\'s "ad-" to the end (staff35: the dotted quarter rest, R2, 5:21, k\'-ke-dem, rest)', () => {
    const want = LAM_END.split(' ');
    const i = lastIdx(s.items, (it) => it.verse === v522 && it.kind === 'note' && it.lyric?.text === 'ad' && it.lyric.hyphenAfter);
    expect(from(s.items, i, want.length)).toBe(LAM_END);
    expect(i + want.length).toBe(s.items.length);
    expect(token(s.items[r2 - 1])).toBe('rq.');
  });
  it('R-REPEAT-RUN-ON: "R2" is a marker on the repeat\'s first item, no system break; the double bar at the end only', () => {
    expect(s.decor.breaks).toBeUndefined();
    expect(s.decor.markers?.get(r2)).toBe('R2');
    expect([s.decor.end, s.decor.bars.size]).toEqual(['double', 0]);
    const measure = (t: string) => t.length * 7;
    const systems = layoutSystems(s.items, s.rows, 1e7, measure, s.decor);
    expect(systems).toHaveLength(1); // one system on an endless pane: nothing forces a break
    const labels = systems[0].verseLabels;
    const k = labels.findIndex((l) => l.marker === 'R2');
    expect([labels[k - 1].label, labels[k].label]).toEqual(['5:22', '5:21']);
    expect(systems[0].bars.map((b) => b.kind)).toEqual(['double']);
  });
  it('red: the first 5:21 (mid-chapter) sings DEISH Ab4, not the repeat\'s F4 (its closing cadence)', () => {
    const v521 = at(doc.rows, 5, 21);
    const deish = s.items.filter((it) => it.kind === 'note' && it.lyric?.text === 'deish' && (it.verse === v521 || it.verse === rep)).map(token);
    expect(deish).toEqual(['Ab4/q:DEISH', 'F4/q:DEISH']);
  });
});

// ───────────────────────── 4, 5: the blessing pages' staffs
const heb = loadHebNames(readData('encodings/tropenames3.xml'));
const sets = parseTraining(readData('encodings/training.xml'));
const lessonOf = (set: string, name: string) => sets.find((x) => x.name === set)!.lessons.find((x) => x.name === name)!;
const exStaff = (set: string, name: string, styleName?: string) => {
  const l = lessonOf(set, name);
  const fn = fs.readdirSync(path.join(dataDir, 'tutorials')).find((x) => x.toLowerCase() === `${l.exercises!.toLowerCase()}.txt`)!;
  const ex = parseExercises(decodeText(new Uint8Array(fs.readFileSync(path.join(dataDir, 'tutorials', fn)))), l.twoLine, isWrapped(l));
  const st = chosenStyle(styles, styleType(l.type), styleName)!;
  const items = exerciseStaff(prepareLine(ex[0].reveal ?? ex[0].show, heb, st.encoding, l.type, lessonVerse(l)), st, l.type);
  return { l, st, items, decor: tutorDecor(items, l.type) };
};
const ES18B = [
  { style: 'Ashkenazic - Spiro', shot: 'tutor/b58-es18b-spiro-staff.png',
    tokens: 'Gb4/e:Ba- D5/e:RUCH D5/e:a- D5/e:TAH D5/e:a- D5/e:do- D5/q:NAY re A4/s.:e- A4/s.:lo- A4/e:HEI- A4/e:nu A4/e:ME- A4/e:lech A4/s.:ha- A4/s.:o- ' +
      'B4/e(:LAM A4/q:_ re A4/e:ha- A4/e:RAV A4/e:ET A4/e:ri- D5/e:VEI- D5/e:nu re' },
  { style: 'Ashkenazic - Jacobson', shot: 'tutor/b58-es18b-jacobson-staff.png',
    tokens: 'F4/e:Ba- Db5/e:RUCH Db5/e:a- Db5/e:TAH Db5/e:a- Db5/e:do- Db5/q:NAY re Ab4/s.:e- Ab4/s.:lo- Ab4/e:HEI- Ab4/e:nu Ab4/e:ME- Ab4/e:lech ' +
      'Ab4/s.:ha- Ab4/s.:o- Bb4/e(:LAM Ab4/q:_ re' },
  { style: 'Ashkenazic - Chabad', shot: 'tutor/b58-es18b-chabad-staff.png',
    tokens: 'Ab4/e:Ba- E5/e:RUCH E5/e:a- E5/e:TAH E5/e:a- E5/e:do- E5/q:NAY re B4/s.:e- B4/s.:lo- B4/e:HEI- B4/e:nu B4/e:ME- B4/e:lech B4/s.:ha- B4/s.:o- ' +
      'Db5/e(:LAM B4/q:_ re B4/e:ha- B4/e:RAV B4/e:ET B4/e:ri- E5/e:VEI- E5/e:nu' },
];
describe('b58 staff 4: Es18B (the blessing after the Megillah) in Spiro, Jacobson, Chabad, the first row note for note', () => {
  it.each(ES18B)('$style ($shot)', (c) => {
    const { st, items, decor } = exStaff('Esther Tutorial', 'Blessing after Megillah reading', c.style);
    expect(st.name.trim()).toBe(c.style);
    expect(from(items, 0, c.tokens.split(' ').length)).toBe(c.tokens);
    expect([decor.end, decor.bars.size]).toEqual(['double', 0]);
  });
  it('red: the three first rows differ (PITCHBEND +4/+6 and the styles\' own EST11:2 passages)', () => {
    expect(new Set(ES18B.map((c) => from(exStaff('Esther Tutorial', 'Blessing after Megillah reading', c.style).items, 0, 8))).size).toBe(3);
  });
});

const T18A = "D4/e:Ba- D4/t.:r'- G4/e.:CHU G4/e:ET G4/s.:a- G4/s.:do- G4/e:NAY D4/s.:ha- D4/t:m'- D4/s.:vo- F4/q.:RACH rq. D4/e:ba- A4/e:RUCH G4/s.:a- " +
  "G4/s.:do- G4/e:NAY G4/s.:ha- G4/t:m'- G4/s.:vo- G4/e:RACH G4/t:l'- G4/s.:o- G4/e:LAM D4/e:va- F4/q.:ED";
describe('b58 staff 5: T18A (Blessing before Torah reading), TorahBlessing style as the notice set it', () => {
  it('the notice (tutor/b58-t18a-notice.png): no TorahBlessing style yet, "Ashkenazic - Binder" set', () => {
    const l = lessonOf('Torah Tutorial', 'Blessing before Torah reading');
    expect(l.type).toBe('TorahBlessing');
    expect(firstOpenDialog('TorahBlessing', defaultStyle(styles, 'TorahBlessing')!.style.name)).toEqual([
      'You have not yet set a melody style for TorahBlessing. The "Ashkenazic - Binder" style has been set for you.',
      'If this is not correct, change the "Melody" setting by moving your mouse cursor over the "What you hear" button.',
    ]);
  });
  it('the first row note for note (tutor/b58-t18a-staff.png), the double bar at the end', () => {
    const { st, items, decor } = exStaff('Torah Tutorial', 'Blessing before Torah reading');
    expect(st.name.trim()).toBe('Ashkenazic - Binder');
    expect(from(items, 0, T18A.split(' ').length)).toBe(T18A);
    expect([decor.end, decor.bars.size]).toEqual(['double', 0]);
  });
});
