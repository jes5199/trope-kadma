// THE b154 GATE (reference batch 154, reference #53220, 2026-12-15: tt-handoff/shots/b154/README.txt, SHA256SUMS verified (39 files);
// copies in tests/fixtures/golden/b154-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in
// "Ashkenazic - Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is
// Verified in Common Melody too. TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab
// ticked, toolbar Play from the first tab's w1 to the end, one speak call each. All readings, Diaspora, the default range
// 25-Nov.-2025..4-Jan.-2028. CAPTURE DAY 2026-12-15 (pinned, not the clock). Triennial items: the row selected first, then
// the cycle dropdown. Items 1, 2, 3, 5 are opened from the picker row and line *-picker.png shows (rowOptions, Details = our
// tabs, *-top.png = the tab row). Item 4 as b64: Readings > Custom readings, type Torah, Rishon only (b154-4-dialog0.png /
// -dialog.png), unnamed, not saved, opened (b154-4-opened.png: "Customized reading", one tab Exo. 26:25-26:26), Play from w1.
//   1  Chayei Sarah 7-Nov-2026 (Triennial year 1) "Shabbat Triennial year 1" (Gen 23:1-24:9, Shvii = Maftir 24:5-9)
//                                                                                                             77,400 B  marks 0..2003
//   2  Shoftim 15-Aug-2026 (Triennial year 2) "Shabbat Triennial year 2" (Deu 18:6-19:13, Shvii = Maftir 19:11-13)
//                                                                                                             76,778 B  marks 0..1984
//   3  T'rumah 21-Feb-2026 (Triennial year 2) "Shabbat Triennial year 2" (Exo 26:1-30, Shvii = Maftir 26:26-30) 75,373 B  marks 0..1953
//   4  Custom Torah, Rishon = EXO26:25-26:26                                                                    4,529 B  marks 0..117
//   5  B'reisheet 10-Oct-2026 (Triennial year 1) "Shabbat Triennial year 1" (Gen 1:1-2:3, Shvii = Maftir 2:1-3) 76,613 B  marks 0..1965
// Results: docs/OBSERVED.md "reference batch 154".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType, typeLabel } from '../../src/core/melody/styles';
import { auxType } from '../../src/core/melody/auxMelody';
import { absFromIso } from '../../src/core/calendar/hebrew';
import { detailsText, pickerRows, pickerRange, rangeLabel, rowOptions, openTarget, type Cycle } from '../../src/core/calendar/picker';
import type { Locale } from '../../src/core/calendar/parsha';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { CUSTOM_TYPES, UNSAVED_TITLE, customCatalog, customType, openedName, rangeProblem, slotText } from '../../src/core/custom/custom';
import { rangeLabel as tabLabel } from '../../src/ui/AliyahTabs';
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
function itemOf(iso: string, label: string, text: string, cycle: Cycle = 0, loc: Locale = 'diaspora') {
  const r = rowOf(iso, label, cycle, loc), it = r.groups.flatMap((g) => g.items).find((i) => i.label === text);
  if (!it) throw new Error(`no line ${text}`);
  return { reading: r.reading, it };
}
function line(iso: string, label: string, text: string, cycle: Cycle = 0, loc: Locale = 'diaspora'): SedrotOption {
  const { reading, it } = itemOf(iso, label, text, cycle, loc);
  const s = resolveSelection(sedrot, openTarget(reading, it)!);
  if (!s.ok) throw new Error(s.message);
  return s.option;
}
/** The classic Custom readings form's Open, unnamed, type Torah, Rishon only (b150-3-dialog.png). */
const custom = (range: string): SedrotOption => customCatalog([openedName({ name: '', type: 'torah', slots: { KOHEN: range } })], db)[0].options[0];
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

const DAY = '2026-12-15';
const RANGE0 = '25-Nov.-2025..4-Jan.-2028';
/** A picker shot: the location and range offset, the row and its cycle, its lines, and the left list's rows (`around`, the
 *  row at `at`; book headers left out). */
type Row = { loc: Locale; offset: number; range: string; iso: string; label: string; cycle: Cycle; shown: string[][]; around: string[]; at: number };
// b154-1-picker.png, b154-5-picker.png: V'zot Hab'rachah to Tol'dot 2026 (the rows b153-4-picker.png showed)
const GEN26 = ["V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026", 'Sukkot 26-Sep-2026 > 1-Oct-2026', 'Hoshana Rabbah 2-Oct-2026', "Sh'mini Atzeret 3-Oct-2026",
  'Simchat Torah 4-Oct-2026', "B'reisheet 10-Oct-2026", 'Rosh Chodesh Heshvan 11-Oct-2026/12-Oct-2026', 'Noach 17-Oct-2026', "Lech L'cha 24-Oct-2026",
  'Vayeira 31-Oct-2026', 'Chayei Sarah 7-Nov-2026', 'Rosh Chodesh Kislev 10-Nov-2026/11-Nov-2026', "Tol'dot 14-Nov-2026"];
const CHAYEI: Row = { loc: 'diaspora', offset: 0, range: RANGE0, iso: '2026-11-07', label: 'Chayei Sarah', cycle: 1,
  shown: [['Torah readings (Chayei Sarah)', 'Shabbat Triennial year 1', "Shabbat afternoon (Tol'dot)", 'Weekday'], ['Haftarah readings (Chayei Sarah)', 'Haftarah']],
  around: GEN26, at: 10 };
// b154-2-picker.png: Va'etchanan to Sukkot 2026 (the rows b153-3-picker.png showed)
const SHOFTIM: Row = { loc: 'diaspora', offset: 0, range: RANGE0, iso: '2026-08-15', label: 'Shoftim', cycle: 2,
  shown: [['Torah readings (Shoftim)', 'Shabbat Triennial year 2', 'Shabbat afternoon (Ki Teitzei)', 'Weekday'], ['Haftarah readings (Shoftim)', 'Haftarah']],
  around: ["Va'etchanan 25-Jul-2026", 'Eikev 1-Aug-2026', "R'eh 8-Aug-2026", 'Rosh Chodesh Elul 13-Aug-2026/14-Aug-2026', 'Shoftim 15-Aug-2026',
    'Ki Teitzei 22-Aug-2026', 'Ki Tavo 29-Aug-2026', 'Nitzavim+Vayeilech 5-Sep-2026', 'Rosh Hashanah 12-Sep-2026/13-Sep-2026', 'Fast of Gedalia 14-Sep-2026',
    "Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026', "V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026", 'Sukkot 26-Sep-2026 > 1-Oct-2026'], at: 4 };
// b154-3-picker.png: Sh'mot to Vayakhel+P'kudei 2026
const TRUMAH: Row = { loc: 'diaspora', offset: 0, range: RANGE0, iso: '2026-02-21', label: "T'rumah", cycle: 2,
  shown: [["Torah readings (T'rumah)", 'Shabbat Triennial year 2', "Shabbat afternoon (T'tazaveh)", 'Weekday'], ["Haftarah readings (T'rumah)", 'Haftarah']],
  around: ["Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026", 'Rosh Chodesh Shevat 19-Jan-2026', 'Bo 24-Jan-2026', "B'shalach 31-Jan-2026", 'Yitro 7-Feb-2026',
    'Mishpatim 14-Feb-2026', 'Rosh Chodesh Adar 17-Feb-2026/18-Feb-2026', "T'rumah 21-Feb-2026", "T'tzaveh 28-Feb-2026", 'Fast of Esther 2-Mar-2026',
    'Purim 3-Mar-2026', 'Ki Tissa 7-Mar-2026', "Vayakhel+P'kudei 14-Mar-2026"], at: 8 };
const BREISHEET: Row = { loc: 'diaspora', offset: 0, range: RANGE0, iso: '2026-10-10', label: "B'reisheet", cycle: 1,
  shown: [["Torah readings (B'reisheet)", 'Shabbat Triennial year 1', 'Shabbat afternoon (Noach)', 'Weekday'],
    ["Haftarah readings (B'reisheet)", 'Haftarah: Shabbat Erev Rosh Chodesh']], around: GEN26, at: 5 };
const ROWS = [CHAYEI, SHOFTIM, TRUMAH, BREISHEET];

/** A line to sing instead: of the same row on another cycle, or of another row. */
type Other = { text: string; cycle?: Cycle; iso?: string; label?: string };
type Case = { k: string; f: string; bytes: number; last: number; ends: number; sha: string; tabs: string[]; labels: string[]; top: string[];
  /** a catalogue item: its row and line, its Details pane, and neighbour lines that sing another string (red) */
  row?: Row; text?: string; details?: string[]; neighbours?: Other[];
  /** a custom item: its Rishon range (book, chapter, verse to chapter, verse), and ranges a verse longer or shorter (red) */
  range?: [string, number, number, number, number]; others?: string[] };
const SEVEN = ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir'];
const RULE = '---------------------';
const det = (head: string, ranges: string[], names = ['Kohen', 'Levi', 'Shlishi', 'Revii', 'Chamishi', 'Shishi', 'Shvii', 'Maftir']) =>
  [head, 'Torah', RULE, ...ranges.map((r, i) => `${names[i]}: ${r}`)];
const tabs = (rs: string[], keys = ['KOHEN', 'LEVI', 'SHLISHI', 'REVII', 'CHAMISHI', 'SHISHI', 'SHVII', 'MAFTIR']) => rs.map((r, i) => `${keys[i]}=${r}`);
const top = (book: string, rs: string[]) => rs.map((r) => { const [a, b] = r.replace(/^[A-Z]+/, '').split('-'); return `${book}. ${a}-${b}`; });
const CHAYEI_R = ['GEN23:1-23:4', 'GEN23:5-23:7', 'GEN23:8-23:12', 'GEN23:13-23:16', 'GEN23:17-23:20', 'GEN24:1-24:4', 'GEN24:5-24:9', 'GEN24:5-24:9'];
const SHOFTIM_R = ['DEU18:6-18:8', 'DEU18:9-18:13', 'DEU18:14-18:17', 'DEU18:18-18:22', 'DEU19:1-19:7', 'DEU19:8-19:10', 'DEU19:11-19:13', 'DEU19:11-19:13'];
const TRUMAH_R = ['EXO26:1-26:3', 'EXO26:4-26:6', 'EXO26:7-26:11', 'EXO26:12-26:14', 'EXO26:15-26:21', 'EXO26:22-26:25', 'EXO26:26-26:30', 'EXO26:26-26:30'];
const BREISHEET_R = ['GEN1:1-1:5', 'GEN1:6-1:8', 'GEN1:9-1:13', 'GEN1:14-1:19', 'GEN1:20-1:23', 'GEN1:24-1:31', 'GEN2:1-2:3', 'GEN2:1-2:3'];
const CASES: Case[] = [
  { k: '1-chayei-sarah-triennial-1', f: 'b154-1-chayei-sarah-triennial-1-cm.txt', bytes: 77400, last: 2003, ends: 34,
    sha: '8730e07c544cf6babe3a60e4ea27d4d9d992479003958124a76fc9fa45d05692', tabs: tabs(CHAYEI_R), labels: SEVEN, top: top('Gen', CHAYEI_R),
    details: det('Chayei Sarah: Shabbat Triennial year 1', CHAYEI_R), row: CHAYEI, text: 'Shabbat Triennial year 1',
    neighbours: [{ text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 1', iso: '2026-10-31', label: 'Vayeira' }] },
  { k: '2-shoftim-triennial-2', f: 'b154-2-shoftim-triennial-2-cm.txt', bytes: 76778, last: 1984, ends: 33,
    sha: '1d088d85130d71fda51432c6e40f1bfc71259f3db2d69a90b16d73bb8ee4a276', tabs: tabs(SHOFTIM_R), labels: SEVEN, top: top('Deu', SHOFTIM_R),
    details: det('Shoftim: Shabbat Triennial year 2', SHOFTIM_R), row: SHOFTIM, text: 'Shabbat Triennial year 2',
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 2', iso: '2026-08-08', label: "R'eh" }, { text: 'Shabbat Triennial year 2', iso: '2026-08-22', label: 'Ki Teitzei' }] },
  { k: '3-trumah-triennial-2', f: 'b154-3-trumah-triennial-2-cm.txt', bytes: 75373, last: 1953, ends: 35,
    sha: '2a163424c97ba58d2516b37b216c2b916fcb2915a97ffcddf7d3b31a3b9f41a9', tabs: tabs(TRUMAH_R), labels: SEVEN, top: top('Exo', TRUMAH_R),
    details: det("T'rumah: Shabbat Triennial year 2", TRUMAH_R), row: TRUMAH, text: 'Shabbat Triennial year 2',
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat: Shlishi at Exodus 26:1', cycle: 0 },
      { text: 'Shabbat Triennial year 2: Shabbat Shekalim', iso: '2026-02-14', label: 'Mishpatim' }, { text: 'Shabbat Triennial year 2: Shabbat Zachor', iso: '2026-02-28', label: "T'tzaveh" }] },
  { k: '4-custom-exo26_25-26', f: 'b154-4-custom-exo26_25-26-cm.txt', bytes: 4529, last: 117, ends: 2,
    sha: '01394f994d9c4b794b8d97ccadf8e785f0de4fdb59880eb0c132ecc29ea31773', tabs: ['KOHEN=EXO26:25-26:26'], labels: ['Rishon'], top: ['Exo. 26:25-26:26'],
    range: ['EXO', 26, 25, 26, 26], others: ['EXO26:25-26:27', 'EXO26:24-26:26', 'EXO26:25-26:25'] },
  { k: '5-breisheet-triennial-1', f: 'b154-5-breisheet-triennial-1-cm.txt', bytes: 76613, last: 1965, ends: 37,
    sha: '2684c004bc555b3278c0a569c47a527435691f10703bd471d6ad5e320b1cf74a', tabs: tabs(BREISHEET_R), labels: SEVEN, top: top('Gen', BREISHEET_R),
    details: det("B'reisheet: Shabbat Triennial year 1", BREISHEET_R), row: BREISHEET, text: 'Shabbat Triennial year 1',
    neighbours: [{ text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 1', iso: '2026-10-17', label: 'Noach' }] },
];
/** neighbour lines that are reference goldens themselves: ours sings each byte for byte (a second, independent anchor) */
const GOLDEN_NEIGHBOURS: [string, Other, string][] = [
  ['1-chayei-sarah-triennial-1', { text: 'Shabbat Triennial year 3', cycle: 3 }, 'b150-5-chayei-sarah-triennial-3-cm.txt'],
  ['2-shoftim-triennial-2', { text: 'Shabbat Triennial year 2', iso: '2026-08-22', label: 'Ki Teitzei' }, 'b153-3-ki-teitzei-triennial-2-cm.txt'],
  ['3-trumah-triennial-2', { text: 'Shabbat Triennial year 3', cycle: 3 }, 'b148-5-trumah-triennial-3-cm.txt'],
  ['5-breisheet-triennial-1', { text: 'Shabbat Triennial year 2', cycle: 2 }, 'b151-1-breisheet-triennial-2-cm.txt'],
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const rangeOf = (c: Case) => slotText(...c.range!);
const optOf = (c: Case) => (c.range ? custom(rangeOf(c)) : line(c.row!.iso, c.row!.label, c.text!, c.row!.cycle, c.row!.loc));
const otherOf = (c: Case, n: Other) => line(n.iso ?? c.row!.iso, n.label ?? c.row!.label, n.text, n.cycle ?? c.row!.cycle, c.row!.loc);
const rangeOn = (day: string, o: number, loc: Locale) => pickerRange(absFromIso(day), o, loc);
const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const rowsIn = (day: string, o: number, loc: Locale) => { const r = rangeOn(day, o, loc); return pickerRows(r.from, r.to, loc, 'all').map((x) => `${x.label} ${x.dates}`); };
const groupsOf = (row: Row, cy: Cycle = row.cycle) => rowOf(row.iso, row.label, cy, row.loc).groups.map((g) => [g.title, ...g.items.map((i) => i.label)]);
const linesOn = (row: Row, cy: Cycle) => rowOf(row.iso, row.label, cy, row.loc).groups[0].items.map((i) => i.label);

describe('b154: phase 2, five readings whole in Common Melody', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last})`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k} opens the tabs its ${c.row ? 'Details and ' : ''}tab row show${c.row ? ', from a row whose groups list the lines its picker shot shows' : ''}`, () => {
      if (c.row) expect(groupsOf(c.row)).toEqual(c.row.shown);
      const o = optOf(c);
      expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).toEqual(c.tabs);
      expect(tabParts(o).map((t) => t.label)).toEqual(c.labels);
      expect(tabParts(o).map((t) => tabLabel(t.range))).toEqual(c.top);
      if (c.row) {
        const { reading, it: item } = itemOf(c.row.iso, c.row.label, c.text!, c.row.cycle, c.row.loc);
        expect(detailsText(reading, item).split('\n')).toEqual(c.details);
      }
      expect(styleOf(o).name.trim()).toBe(CM);
      expect(typeLabel(styleType(o.type)), c.k).toBe('Torah');
      expect(auxType(o), c.k).toBeNull();
    });
    it(`BYTE GATE: ${c.k}`, () => {
      const o = play(optOf(c)), g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
  }
  it('positive control: the five goldens are five different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('the custom dialog (b154-4-dialog.png): type Torah, the eight slots, Rishon set by Edit and nothing else; opened as "Customized reading"', () => {
    expect(CUSTOM_TYPES.map((t) => t.label)).toEqual(['Torah', 'Haftarah', 'Megillah', 'High Holidays Torah']);
    expect(customType('torah').slots.map((s) => s.label)).toEqual(['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', 'Shvii', 'Maftir']);
    const c = caseOf('4-custom-exo26_25-26');
    expect(rangeOf(c)).toBe('EXO26:25-26:26');
    expect(rangeProblem(db, 'torah', rangeOf(c))).toBeNull();
    expect(openedName({ name: '', type: 'torah', slots: { KOHEN: rangeOf(c) } }).name).toBe(UNSAVED_TITLE);
    expect(UNSAVED_TITLE).toBe('Customized reading');
  });
  it('item 4 is a slice of item 3: T\'rumah year 2\'s Shishi ends on 26:25 and its Sh\'vi\'i starts on 26:26', () => {
    expect(TRUMAH_R.slice(5, 7)).toEqual(['EXO26:22-26:25', 'EXO26:26-26:30']);
  });
  it('the ranges and rows each pick was made in, on capture day 2026-12-15 (pinned, not the clock)', () => {
    for (const row of ROWS) {
      expect(lab(rangeOn(DAY, row.offset, row.loc)), `${row.label} at ${row.offset} ${row.loc}`).toBe(row.range);
      const rs = rowsIn(DAY, row.offset, row.loc), i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} ${row.iso}`).toEqual(row.around);
    }
    // red: the neighbouring offsets are other ranges; the day before shows another default range
    for (const other of [-1, 1]) expect(lab(rangeOn(DAY, other, 'diaspora')), `offset ${other}`).not.toBe(RANGE0);
    expect(lab(rangeOn('2026-12-14', 0, 'diaspora'))).toBe('24-Nov.-2025..3-Jan.-2028');
  });
  it('the cycle dropdown: each Triennial item\'s line exists only with its own year', () => {
    for (const c of CASES.filter((x) => x.row)) {
      expect(linesOn(c.row!, c.row!.cycle)).toContain(c.text);
      for (const cy of ([0, 1, 2, 3] as const).filter((x) => x !== c.row!.cycle)) expect(linesOn(c.row!, cy), `${c.k} cycle ${cy}`).not.toContain(c.text);
    }
  });
  it('pinned equal: neighbour lines that are door goldens (b150-5, b153-3, b148-5, b151-1) are sung byte for byte', () => {
    for (const [k, n, g] of GOLDEN_NEIGHBOURS) {
      const c = caseOf(k);
      expect(c.neighbours, k).toContainEqual(n);
      expect(report(play(otherOf(c, n)), golden(g)), `${k} vs ${g}`).toBe('byte-identical');
    }
  });
  it('red: a golden against another melody, a neighbour line (another cycle year or Annual, the row before or after) or a custom range a verse longer or shorter is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), g = golden(c.f);
      for (const other of [SPIRO, BINDER]) {
        const s = styleOf(o, other);
        expect(s.name.trim(), c.k).toBe(other);
        expect(play(o, s) === g, `${c.k} in ${other}`).toBe(false);
      }
      const ns = c.range ? c.others!.map((r) => custom(r)) : c.neighbours!.map((n) => otherOf(c, n));
      expect(ns.length, c.k).toBeGreaterThanOrEqual(2);
      for (const [j, n] of ns.entries()) expect(play(n) === g, `${c.k} vs ${c.others?.[j] ?? JSON.stringify(c.neighbours![j])}`).toBe(false);
    }
    // the gate's own comparison goes red on a one-byte change, for every golden
    for (const c of CASES) {
      const call = play(optOf(c)), g = golden(c.f);
      const flipped = call.slice(0, 2000) + (call[2000] === 'A' ? 'B' : 'A') + call.slice(2001);
      expect(report(call, g), c.k).toBe('byte-identical');
      expect(report(flipped, g), c.k).not.toBe('byte-identical');
    }
  });
}, 600000);
