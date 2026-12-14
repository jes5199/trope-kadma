// THE b132 GATE (reference batch 132, 2026-12-13: tt-handoff/shots/b132/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b132-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in "Ashkenazic -
// Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is Verified in Common
// Melody too. TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab ticked, toolbar Play
// from the first tab's w1 to the end, one speak call each.
// Every item is opened from the picker row and line *-picker.png shows (rowOptions, Details = our tabs, *-top.png = the tab
// row). On capture day 2026-12-13 (pinned, not the clock) the default range is 23-Nov.-2025..2-Jan.-2028 (items 1-4, 7);
// item 5 In Israel at -4 years (11-Dec.-2021..20-Jan.-2024), item 6 at -1 year (7-Dec.-2024..16-Jan.-2027); item 4 the row
// selected first, then the cycle dropdown on "Triennial reading - year 1".
//   1  B'midbar 16-May-2026 "Shabbat afternoon (Nasso: Num 4:21-4:37)" (in three)                  37,828 B  marks 0..992
//   2  Mattot+Masei 11-Jul-2026 "Haftarah: Sephardim" (Jer 2:4-28, 3:4, 4:1-2)                     57,845 B  marks 0..1497
//   3  B'har 22-May-2027 "Shabbat afternoon (B'chukotai)" (Lev 26:3-13 in three)                   19,492 B  marks 0..501
//   4  M'tzora 17-Apr-2027, Triennial year 1, "Shabbat Triennial year 1" (Lev 14:1-32, Maftir 14:30-32) 87,265 B  marks 0..2257
//   5  Mattot 23-Jul-2022, In Israel (-4 years), "Shabbat afternoon (Masei)" (Num 33:1-10 in three) 19,640 B  marks 0..514
//   6  Mattot+Masei 26-Jul-2025 (-1 year) "Mattot+Masei Haftarah with first + last Rosh Chodesh verses - Sephardim"
//      (Jer 2:4-28, 4:1-2, Isa 66:1, 66:23-24, 66:23)                                              66,685 B  marks 0..1722
//   7  B'reisheet 10-Oct-2026 "Weekday" (Gen 1:1-13 in three)                                       22,973 B  marks 0..596
// Results: docs/OBSERVED.md "reference batch 132".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType, typeLabel } from '../../src/core/melody/styles';
import { auxType } from '../../src/core/melody/auxMelody';
import { absFromIso } from '../../src/core/calendar/hebrew';
import { pickerRows, pickerRange, rangeLabel, rowOptions, openTarget, type Cycle } from '../../src/core/calendar/picker';
import type { Locale } from '../../src/core/calendar/parsha';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { DEFAULT_PREFS, resolveSelection } from '../../src/ui/store';
import { playSpan, readerChant } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const CM = 'Ashkenazic - Common Melody', SPIRO = 'Ashkenazic - Spiro', BINDER = 'Ashkenazic - Binder';

/** The row `label` on `iso` in `loc`, All readings, the cycle dropdown on `cycle` (0 = Annual): its reading and groups. */
function rowOf(iso: string, label: string, cycle: Cycle = 0, loc: Locale = 'diaspora') {
  const c = absFromIso(iso);
  const row = pickerRows(c - 1200, c + 400, loc, 'all').find((x) => x.label === label && x.abs === c);
  if (!row) throw new Error(`no ${label} row on ${iso} (${loc})`);
  const reading = sedrot.find((r) => r.name === row.reading)!;
  return { reading, groups: rowOptions(row, reading, loc, { cycle, annualMaftir: false }).groups };
}
function line(iso: string, label: string, text: string, cycle: Cycle = 0, loc: Locale = 'diaspora'): SedrotOption {
  const r = rowOf(iso, label, cycle, loc), it = r.groups.flatMap((g) => g.items).find((i) => i.label === text);
  if (!it) throw new Error(`no line ${text}`);
  const s = resolveSelection(sedrot, openTarget(r.reading, it)!);
  if (!s.ok) throw new Error(s.message);
  return s.option;
}
const styleOf = (o: SedrotOption, name = CM): Style => chosenStyle(styles, styleType(o.type), name)!;
/** The toolbar's Play with nothing selected on the first tab, every tab ticked: the whole call. */
const play = (o: SedrotOption, style: Style = styleOf(o)) => {
  const t = auxType(o), aux = t ? chosenStyle(styles, t, style.name)! : null;
  const r = readerChant(db, o, tabParts(o)[0].key, {}, playSpan({ kind: 'play' }, null, [], 0), style, DEFAULT_PREFS, aux);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
const verseEnds = (s: string) => (s.match(/\.\]/g) ?? []).length;

const DAY = '2026-12-13';
const RANGES: Record<number, string> = { 0: '23-Nov.-2025..2-Jan.-2028', [-1]: '7-Dec.-2024..16-Jan.-2027', [-4]: '11-Dec.-2021..20-Jan.-2024' };
/** A picker shot: the row, its lines, and the left list's rows as far as the shot shows them (`around`, the row at `at`). */
type Row = { iso: string; label: string; cycle: Cycle; loc: Locale; offset: 0 | -1 | -4; shown: string[][]; around: string[]; at: number };
// b132-1-picker.png (as b130-6): the list from B'har+B'chukotai to Mattot+Masei; both Nasso afternoon lines
const BMIDBAR: Row = { iso: '2026-05-16', label: "B'midbar", cycle: 0, loc: 'diaspora', offset: 0,
  shown: [["Torah readings (B'midbar)", 'Shabbat', 'Shabbat afternoon (Nasso: Num 4:21-4:33)', 'Shabbat afternoon (Nasso: Num 4:21-4:37)', 'Weekday'],
    ["Haftarah readings (B'midbar)", 'Haftarah: Shabbat Erev Rosh Chodesh']],
  around: ["B'har+B'chukotai 9-May-2026", "B'midbar 16-May-2026", 'Rosh Chodesh Sivan 17-May-2026', 'Shavuot 22-May-2026/23-May-2026',
    'Nasso 30-May-2026', "B'ha'alotcha 6-Jun-2026", "Sh'lach 13-Jun-2026", 'Rosh Chodesh Tammuz 15-Jun-2026/16-Jun-2026', 'Korach 20-Jun-2026',
    'Chukkat+Balak 27-Jun-2026', 'Fast of Tammuz 2-Jul-2026', 'Pinchas 4-Jul-2026', 'Mattot+Masei 11-Jul-2026'], at: 1 };
// b132-2-picker.png: Korach to Shoftim; two Haftarah lines
const MM26: Row = { iso: '2026-07-11', label: 'Mattot+Masei', cycle: 0, loc: 'diaspora', offset: 0,
  shown: [['Torah readings (Mattot+Masei)', 'Shabbat', "Shabbat afternoon (D'varim)", 'Weekday'],
    ['Haftarah readings (Mattot+Masei)', 'Haftarah: Most Ashkenazim', 'Haftarah: Sephardim']],
  around: ['Korach 20-Jun-2026', 'Chukkat+Balak 27-Jun-2026', 'Fast of Tammuz 2-Jul-2026', 'Pinchas 4-Jul-2026', 'Mattot+Masei 11-Jul-2026',
    'Rosh Chodesh Av 15-Jul-2026', "D'varim 18-Jul-2026", "Tisha B'Av 23-Jul-2026", "Va'etchanan 25-Jul-2026", 'Eikev 1-Aug-2026',
    "R'eh 8-Aug-2026", 'Rosh Chodesh Elul 13-Aug-2026/14-Aug-2026', 'Shoftim 15-Aug-2026'], at: 4 };
// b132-3-picker.png: M'tzora to B'ha'alotcha
const BHAR: Row = { iso: '2027-05-22', label: "B'har", cycle: 0, loc: 'diaspora', offset: 0,
  shown: [["Torah readings (B'har)", 'Shabbat', "Shabbat afternoon (B'chukotai)", 'Weekday'],
    ["Haftarah readings (B'har)", 'Haftarah: Most Ashkenazim and Sephardim', 'Haftarah: Chabad']],
  around: ["M'tzora 17-Apr-2027", 'Pesach 22-Apr-2027 > 29-Apr-2027', 'Acharei 1-May-2027', 'Rosh Chodesh Iyyar 7-May-2027/8-May-2027',
    "K'doshim 8-May-2027", 'Emor 15-May-2027', "B'har 22-May-2027", "B'chukotai 29-May-2027", "B'midbar 5-Jun-2027",
    'Rosh Chodesh Sivan 6-Jun-2027', 'Shavuot 11-Jun-2027/12-Jun-2027', 'Nasso 19-Jun-2027', "B'ha'alotcha 26-Jun-2027"], at: 6 };
// b132-4-picker.png (Triennial reading - year 1): Fast of Esther to B'chukotai
const MTZORA: Row = { iso: '2027-04-17', label: "M'tzora", cycle: 1, loc: 'diaspora', offset: 0,
  shown: [["Torah readings (M'tzora)", 'Shabbat Triennial year 1', 'Shabbat afternoon (Acharei)', 'Weekday'],
    ["Haftarah readings (M'tzora)", 'Haftarah: Shabbat HaGadol', 'Haftarah: Regular']],
  around: ['Fast of Esther 22-Mar-2027', 'Purim 23-Mar-2027', 'Tzav 27-Mar-2027', "Sh'mini 3-Apr-2027", 'Rosh Chodesh Nisan 8-Apr-2027',
    'Tazria 10-Apr-2027', "M'tzora 17-Apr-2027", 'Pesach 22-Apr-2027 > 29-Apr-2027', 'Acharei 1-May-2027',
    'Rosh Chodesh Iyyar 7-May-2027/8-May-2027', "K'doshim 8-May-2027", 'Emor 15-May-2027', "B'har 22-May-2027", "B'chukotai 29-May-2027"], at: 6 };
// b132-5-picker.png (In Israel, -4 years): Sh'lach to Va'etchanan; Israel reads Mattot alone on 23-Jul-2022 (as b127b's Pinchas row)
const MATTOT22: Row = { iso: '2022-07-23', label: 'Mattot', cycle: 0, loc: 'israel', offset: -4,
  shown: [['Torah readings (Mattot)', 'Shabbat', 'Shabbat afternoon (Masei)', 'Weekday'], ['Haftarah readings (Mattot)', 'Haftarah']],
  around: ["Sh'lach 18-Jun-2022", 'Korach 25-Jun-2022', 'Rosh Chodesh Tammuz 29-Jun-2022/30-Jun-2022', 'Chukkat 2-Jul-2022', 'Balak 9-Jul-2022',
    'Pinchas 16-Jul-2022', 'Fast of Tammuz 17-Jul-2022', 'Mattot 23-Jul-2022', 'Rosh Chodesh Av 29-Jul-2022', 'Masei 30-Jul-2022',
    "D'varim 6-Aug-2022", "Tisha B'Av 7-Aug-2022", "Va'etchanan 13-Aug-2022"], at: 7 };
// b132-6-picker.png (-1 year): Rosh Chodesh Tammuz to Rosh Chodesh Elul; Shabbat Rosh Chodesh Av, four Haftarah lines (the
// second is cut off at the list's edge; Details prints it whole)
const MM25: Row = { iso: '2025-07-26', label: 'Mattot+Masei', cycle: 0, loc: 'diaspora', offset: -1,
  shown: [['Torah readings (Mattot+Masei)', 'Shabbat Rosh Chodesh', "Shabbat afternoon (D'varim)", 'Weekday'],
    ['Haftarah readings (Mattot+Masei)', 'Mattot+Haftarah with first + last Rosh Chodesh verses - Ashkenazim',
      'Mattot+Masei Haftarah with first + last Rosh Chodesh verses - Sephardim',
      'Mattot+Masei Haftarah with first + last Rosh Chodesh verses - Chabad', 'Haftarah Shabbat Rosh Chodesh (some congregations)']],
  around: ['Rosh Chodesh Tammuz 26-Jun-2025/27-Jun-2025', 'Korach 28-Jun-2025', 'Chukkat 5-Jul-2025', 'Balak 12-Jul-2025',
    'Fast of Tammuz 13-Jul-2025', 'Pinchas 19-Jul-2025', 'Mattot+Masei 26-Jul-2025', "D'varim 2-Aug-2025", "Tisha B'Av 3-Aug-2025",
    "Va'etchanan 9-Aug-2025", 'Eikev 16-Aug-2025', "R'eh 23-Aug-2025", 'Rosh Chodesh Elul 24-Aug-2025/25-Aug-2025'], at: 6 };
// b132-7-picker.png: Fast of Gedalia to Vayeira. README.txt says the selected row had scrolled just below the list, but the
// shot itself shows it (grey, under the B'reisheet/Genesis header); Details reads "B'reisheet: Weekday" either way
const BREISHEET: Row = { iso: '2026-10-10', label: "B'reisheet", cycle: 0, loc: 'diaspora', offset: 0,
  shown: [["Torah readings (B'reisheet)", 'Shabbat', 'Shabbat - Shishi at v5:1', 'Shabbat afternoon (Noach)', 'Weekday'],
    ["Haftarah readings (B'reisheet)", 'Haftarah: Shabbat Erev Rosh Chodesh']],
  around: ['Fast of Gedalia 14-Sep-2026', "Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026', "V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026",
    'Sukkot 26-Sep-2026 > 1-Oct-2026', 'Hoshana Rabbah 2-Oct-2026', "Sh'mini Atzeret 3-Oct-2026", 'Simchat Torah 4-Oct-2026',
    "B'reisheet 10-Oct-2026", 'Rosh Chodesh Heshvan 11-Oct-2026/12-Oct-2026', 'Noach 17-Oct-2026', "Lech L'cha 24-Oct-2026", 'Vayeira 31-Oct-2026'], at: 8 };
const ROWS = [BMIDBAR, MM26, BHAR, MTZORA, MATTOT22, MM25, BREISHEET];

type Case = { k: string; f: string; bytes: number; last: number; ends: number; sha: string; tabs: string[]; labels: string[];
  type: 'Torah' | 'Haftarah'; row: Row; text: string; /** a line of the same row, of the same kind, to sing instead */ neighbour: string };
const THREE = ['Rishon', 'Sheini', 'Shlishi'], SECTIONS = (n: number) => Array.from({ length: n }, (_, i) => `Section ${i + 1}`);
const CASES: Case[] = [
  { k: '1-bmidbar-afternoon-nasso-4_21-37', f: 'b132-1-bmidbar-afternoon-nasso-4_21-37-cm.txt', bytes: 37828, last: 992, ends: 17,
    sha: '0da0e3258152b4afff31f8a2557b54ba80ea9ffe5c11b9f008bef87175bb40a9',
    tabs: ['KOHEN=NUM4:21-4:24', 'LEVI=NUM4:25-4:28', 'SHLISHI=NUM4:29-4:37'], labels: THREE, type: 'Torah',
    row: BMIDBAR, text: 'Shabbat afternoon (Nasso: Num 4:21-4:37)', neighbour: 'Shabbat afternoon (Nasso: Num 4:21-4:33)' },
  { k: '2-mattot-masei-haftarah-sephardim', f: 'b132-2-mattot-masei-haftarah-sephardim-cm.txt', bytes: 57845, last: 1497, ends: 28,
    sha: 'a20f289ea54caee45c046770bda6939ef179e7bd839a19629d35d14df4874c1d',
    tabs: ['R1=JER2:4-2:28', 'R2=JER3:4-3:4', 'R3=JER4:1-4:2'], labels: SECTIONS(3), type: 'Haftarah',
    row: MM26, text: 'Haftarah: Sephardim', neighbour: 'Haftarah: Most Ashkenazim' },
  { k: '3-bhar-afternoon-bchukotai', f: 'b132-3-bhar-afternoon-bchukotai-cm.txt', bytes: 19492, last: 501, ends: 11,
    sha: 'dc795b4ef82474cba0d89e6559f411671bf9ce04ae0a29a28c281a98e9514848',
    tabs: ['KOHEN=LEV26:3-26:5', 'LEVI=LEV26:6-26:9', 'SHLISHI=LEV26:10-26:13'], labels: THREE, type: 'Torah',
    row: BHAR, text: "Shabbat afternoon (B'chukotai)", neighbour: 'Weekday' },
  { k: '4-mtzora-triennial-year1', f: 'b132-4-mtzora-triennial-year1-cm.txt', bytes: 87265, last: 2257, ends: 35,
    sha: '14fd7edb845af8ef9afa14fc6ecd9d14f0b1a80100087c6a32f256d28b736233',
    tabs: ['KOHEN=LEV14:1-14:5', 'LEVI=LEV14:6-14:9', 'SHLISHI=LEV14:10-14:12', 'REVII=LEV14:13-14:15', 'CHAMISHI=LEV14:16-14:20',
      'SHISHI=LEV14:21-14:25', 'SHVII=LEV14:26-14:32', 'MAFTIR=LEV14:30-14:32'],
    labels: ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir'], type: 'Torah',
    row: MTZORA, text: 'Shabbat Triennial year 1', neighbour: 'Shabbat afternoon (Acharei)' },
  { k: '5-mattot-afternoon-masei-israel', f: 'b132-5-mattot-afternoon-masei-israel-cm.txt', bytes: 19640, last: 514, ends: 10,
    sha: '9f9f8e304a7791589ba14c88116f3eebe569efbe222fb66d55a0aea97d8e8a0a',
    tabs: ['KOHEN=NUM33:1-33:3', 'LEVI=NUM33:4-33:6', 'SHLISHI=NUM33:7-33:10'], labels: THREE, type: 'Torah',
    row: MATTOT22, text: 'Shabbat afternoon (Masei)', neighbour: 'Weekday' },
  { k: '6-mattot-masei-haftarah-rc-sephardim', f: 'b132-6-mattot-masei-haftarah-rc-sephardim-cm.txt', bytes: 66685, last: 1722, ends: 31,
    sha: '3ca1024ece34bcc9092d224c1e0230f315d499c60e92daf076525746932afef3',
    tabs: ['R1=JER2:4-2:28', 'R2=JER4:1-4:2', 'R3=ISA66:1-66:1', 'R4=ISA66:23-66:24', 'R5=ISA66:23-66:23'], labels: SECTIONS(5), type: 'Haftarah',
    row: MM25, text: 'Mattot+Masei Haftarah with first + last Rosh Chodesh verses - Sephardim',
    neighbour: 'Mattot+Haftarah with first + last Rosh Chodesh verses - Ashkenazim' },
  { k: '7-breisheet-weekday', f: 'b132-7-breisheet-weekday-cm.txt', bytes: 22973, last: 596, ends: 13,
    sha: '353a89a204901b4fb921ecffe726ea9bc6f1ffa2065022708051688aab6356c6',
    tabs: ['KOHEN=GEN1:1-1:5', 'LEVI=GEN1:6-1:8', 'SHLISHI=GEN1:9-1:13'], labels: THREE, type: 'Torah',
    row: BREISHEET, text: 'Weekday', neighbour: 'Shabbat afternoon (Noach)' },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => line(c.row.iso, c.row.label, c.text, c.row.cycle, c.row.loc);
const at = (o: number) => pickerRange(absFromIso(DAY), o);
const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const rowsIn = (o: number, loc: Locale) => { const r = at(o); return pickerRows(r.from, r.to, loc, 'all').map((x) => `${x.label} ${x.dates}`); };

describe('b132: phase 2, seven readings whole in Common Melody', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k} opens the tabs its Details and tab row show, from a row whose groups list the lines its picker shot shows`, () => {
      const gs = rowOf(c.row.iso, c.row.label, c.row.cycle, c.row.loc).groups.map((g) => [g.title, ...g.items.map((i) => i.label)]);
      expect(gs).toEqual(c.row.shown);
      const o = optOf(c);
      expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).toEqual(c.tabs);
      expect(tabParts(o).map((t) => t.label)).toEqual(c.labels);
      expect(styleOf(o).name.trim()).toBe(CM);
      expect(typeLabel(styleType(o.type)), c.k).toBe(c.type);
      expect(auxType(o), c.k).toBeNull();
    });
    it(`BYTE GATE: ${c.k}`, () => {
      const o = play(optOf(c)), g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
  }
  it('positive control: the seven goldens are seven different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('the ranges and rows each pick was made in, from capture day 2026-12-13 (pinned, not the clock); item 5 In Israel at -4 years, item 6 at -1 year', () => {
    // the picker shots print these ranges
    for (const o of [0, -1, -4]) expect(lab(at(o)), `offset ${o}`).toBe(RANGES[o]);
    for (const row of ROWS) {
      const rs = rowsIn(row.offset, row.loc), i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} ${row.iso}`).toEqual(row.around);
    }
    // red: Mattot 23-Jul-2022 is an Israel row only (the Diaspora reads Pinchas that day), and not in the default or -1 ranges
    expect(rowsIn(-4, 'diaspora')).not.toContain('Mattot 23-Jul-2022');
    expect(rowsIn(-4, 'diaspora')).toContain('Pinchas 23-Jul-2022');
    expect(rowsIn(0, 'israel')).not.toContain('Mattot 23-Jul-2022');
    expect(rowsIn(-1, 'israel')).not.toContain('Mattot 23-Jul-2022');
    // red: Mattot+Masei 26-Jul-2025 is not in the default range
    expect(rowsIn(0, 'diaspora')).not.toContain('Mattot+Masei 26-Jul-2025');
    // red: the day before shows another default range
    expect(lab(pickerRange(absFromIso('2026-12-12'), 0))).not.toBe(RANGES[0]);
  });
  it('the cycle dropdown: item 4\'s line exists only with "Triennial reading - year 1"', () => {
    for (const cy of [0, 2, 3] as const) expect(rowOf(MTZORA.iso, MTZORA.label, cy).groups[0].items.map((i) => i.label), `cycle ${cy}`).not.toContain('Shabbat Triennial year 1');
  });
  it('red: a golden against another melody or a neighbour line is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), g = golden(c.f);
      for (const other of [SPIRO, BINDER]) {
        const s = styleOf(o, other);
        expect(s.name.trim(), c.k).toBe(other);
        expect(play(o, s) === g, `${c.k} in ${other}`).toBe(false);
      }
      const n = line(c.row.iso, c.row.label, c.neighbour, c.row.cycle, c.row.loc);
      expect(play(n) === g, `${c.k} vs ${c.neighbour}`).toBe(false);
    }
    // the gate's own comparison goes red on a one-byte change
    const c4 = caseOf('4-mtzora-triennial-year1'), call = play(optOf(c4)), g4 = golden(c4.f);
    const flipped = call.slice(0, 60000) + (call[60000] === 'A' ? 'B' : 'A') + call.slice(60001);
    expect(report(call, g4)).toBe('byte-identical');
    expect(report(flipped, g4)).not.toBe('byte-identical');
  });
  it('red: item 1 (Num 4:21-37) sings b130-6\'s Num 4:21-33 marks first, and goes on where b130-6 stops', () => {
    const g1 = splitMarks(golden(caseOf('1-bmidbar-afternoon-nasso-4_21-37').f)).marks;
    const g0 = splitMarks(golden('b130-6-bmidbar-afternoon-nasso-4_21-33-cm.txt')).marks;
    expect([g0.length, g1.length]).toEqual([795, 993]);
    expect(g1.slice(0, 700)).toEqual(g0.slice(0, 700));
  });
  it('the Chabad line of the same row reads the same five sections and sings the golden too (so the Ashkenazim line is the red neighbour)', () => {
    const c6 = caseOf('6-mattot-masei-haftarah-rc-sephardim');
    const chabad = line(MM25.iso, MM25.label, 'Mattot+Masei Haftarah with first + last Rosh Chodesh verses - Chabad', 0, 'diaspora');
    expect(tabParts(chabad).map((t) => `${t.key}=${t.raw}`)).toEqual(c6.tabs);
    expect(play(chabad)).toBe(golden(c6.f));
  });
  it('red: items 2 and 6 both open with Jer 2:4-28, then part (3:4 against 4:1-2)', () => {
    const g2 = splitMarks(golden(caseOf('2-mattot-masei-haftarah-sephardim').f)).marks;
    const g6 = splitMarks(golden(caseOf('6-mattot-masei-haftarah-rc-sephardim').f)).marks;
    const same = g2.findIndex((m, i) => m !== g6[i]);
    expect(same).toBeGreaterThan(1000);
    expect(g2.slice(0, same - 1)).toEqual(g6.slice(0, same - 1));
    expect(g2[same + 5]).not.toBe(g6[same + 5]);
  });
}, 600000);
