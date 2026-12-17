// THE b167 GATE (reference batch 167, reference #53466, 2026-12-17: tt-handoff/shots/b167/README.txt, SHA256SUMS verified (41 files);
// copies in tests/fixtures/golden/b167-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in
// "Ashkenazic - Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is
// Verified in Common Melody too. TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab
// ticked, toolbar Play from the first tab's w1 to the end, one speak call each. All readings. Capture day 2026-12-17: items
// 3-5 show the default range 27-Nov.-2025..6-Jan.-2028, Diaspora; item 1 is In Israel, -year pressed 4 times from a fresh
// picker (range1.png: 11-Dec.-2021..20-Jan.-2024, AE 0 against range-ref-minus4y-israel.png). Triennial items: the row
// selected first, then the cycle dropdown. Items 1, 3, 4, 5 are opened from the picker row and line *-picker.png shows
// (rowOptions, Details = our tabs, *-top.png = the tab row). Item 2 as b64: Readings > Custom readings, type Torah, Rishon
// only (b167-2-dialog0.png / -dialog.png), unnamed, not saved, opened (b167-2-opened.png: "Customized reading", one tab
// Num. 33:3-33:4), Play from w1.
//   1  In Israel: Mattot 23-Jul-2022 (Triennial year 2) "Shabbat Triennial year 2" (Num 32:1-42, Maftir 32:39-42)  96,275 B  marks 0..2475
//   2  Custom Torah, Rishon = NUM33:3-33:4                                                                            5,906 B  marks 0..154
//   3  Ki Tavo 29-Aug-2026 (Triennial year 2) "Shabbat Triennial year 2" (Deu 26:12-28:6, Maftir 28:4-6)           97,120 B  marks 0..2513
//   4  Bo 24-Jan-2026 (Triennial year 2) "Shabbat Triennial year 2" (Exo 11:4-12:28, Maftir 12:25-28)                97,729 B  marks 0..2511
//   5  Korach 20-Jun-2026 (Triennial year 3) "Shabbat Triennial year 3" (Num 17:25-18:32, Maftir 18:30-32)           98,930 B  marks 0..2548
// Results: docs/OBSERVED.md "reference batch 167".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType, typeLabel } from '../../src/core/melody/styles';
import { auxType, melodyRowTypes } from '../../src/core/melody/auxMelody';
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
const CM = 'Ashkenazic - Common Melody', SPIRO = 'Ashkenazic - Spiro', BINDER = 'Ashkenazic - Binder', AVERY = 'Ashkenazic - Avery/Binder';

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
/** The classic Custom readings form's Open, unnamed, type Torah, Rishon only (b167-2-dialog.png). */
const custom = (range: string): SedrotOption => customCatalog([openedName({ name: '', type: 'torah', slots: { KOHEN: range } })], db)[0].options[0];
const styleOf = (o: SedrotOption, name = CM): Style => chosenStyle(styles, styleType(o.type), name)!;
/** The toolbar's Play with nothing selected on the first tab, every tab ticked: the whole call. */
const play = (o: SedrotOption, style: Style = styleOf(o)) => {
  const r = readerChant(db, o, tabParts(o)[0].key, {}, playSpan({ kind: 'play' }, null, [], 0), style, DEFAULT_PREFS, null);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
const verseEnds = (s: string) => (s.match(/\.\]/g) ?? []).length;

const DAY = '2026-12-17';
const RANGE0 = '27-Nov.-2025..6-Jan.-2028', RANGE_M4 = '11-Dec.-2021..20-Jan.-2024';
/** A picker shot: the location and range offset (years), the row and its cycle, its lines (`shown`), and the left list's rows
 *  (`around`, the row at `at`; book headers left out). */
type Row = { loc: Locale; offset: number; range: string; iso: string; label: string; cycle: Cycle; shown: string[][]; around: string[]; at: number };
// b167-1-picker.png: In Israel, -4 years, Sh'lach to Va'etchanan 2022 (the rows b153-2-picker.png showed; D'varim's header left out)
const MATTOT: Row = { loc: 'israel', offset: -4, range: RANGE_M4, iso: '2022-07-23', label: 'Mattot', cycle: 2,
  shown: [['Torah readings (Mattot)', 'Shabbat Triennial year 2', 'Shabbat afternoon (Masei)', 'Weekday'], ['Haftarah readings (Mattot)', 'Haftarah']],
  around: ["Sh'lach 18-Jun-2022", 'Korach 25-Jun-2022', 'Rosh Chodesh Tammuz 29-Jun-2022/30-Jun-2022', 'Chukkat 2-Jul-2022', 'Balak 9-Jul-2022',
    'Pinchas 16-Jul-2022', 'Fast of Tammuz 17-Jul-2022', 'Mattot 23-Jul-2022', 'Rosh Chodesh Av 29-Jul-2022', 'Masei 30-Jul-2022',
    "D'varim 6-Aug-2022", "Tisha B'Av 7-Aug-2022", "Va'etchanan 13-Aug-2022"], at: 7 };
// b167-3-picker.png: Va'etchanan to Sukkot 2026 (the rows b153-3-picker.png showed)
const KI_TAVO: Row = { loc: 'diaspora', offset: 0, range: RANGE0, iso: '2026-08-29', label: 'Ki Tavo', cycle: 2,
  shown: [['Torah readings (Ki Tavo)', 'Shabbat Triennial year 2', 'Shabbat afternoon (Nitzavim)', 'Weekday'], ['Haftarah readings (Ki Tavo)', 'Haftarah']],
  around: ["Va'etchanan 25-Jul-2026", 'Eikev 1-Aug-2026', "R'eh 8-Aug-2026", 'Rosh Chodesh Elul 13-Aug-2026/14-Aug-2026', 'Shoftim 15-Aug-2026',
    'Ki Teitzei 22-Aug-2026', 'Ki Tavo 29-Aug-2026', 'Nitzavim+Vayeilech 5-Sep-2026', 'Rosh Hashanah 12-Sep-2026/13-Sep-2026', 'Fast of Gedalia 14-Sep-2026',
    "Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026', "V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026", 'Sukkot 26-Sep-2026 > 1-Oct-2026'], at: 6 };
// b167-4-picker.png: Sh'mot to Vayakhel+P'kudei 2026
const BO: Row = { loc: 'diaspora', offset: 0, range: RANGE0, iso: '2026-01-24', label: 'Bo', cycle: 2,
  shown: [['Torah readings (Bo)', 'Shabbat Triennial year 2', "Shabbat afternoon (B'shalach)", 'Weekday'], ['Haftarah readings (Bo)', 'Haftarah']],
  around: ["Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026", 'Rosh Chodesh Shevat 19-Jan-2026', 'Bo 24-Jan-2026', "B'shalach 31-Jan-2026", 'Yitro 7-Feb-2026',
    'Mishpatim 14-Feb-2026', 'Rosh Chodesh Adar 17-Feb-2026/18-Feb-2026', "T'rumah 21-Feb-2026", "T'tzaveh 28-Feb-2026", 'Fast of Esther 2-Mar-2026',
    'Purim 3-Mar-2026', 'Ki Tissa 7-Mar-2026', "Vayakhel+P'kudei 14-Mar-2026"], at: 3 };
// b167-5-picker.png: B'har+B'chukotai to Mattot+Masei 2026 (B'midbar's header left out)
const KORACH: Row = { loc: 'diaspora', offset: 0, range: RANGE0, iso: '2026-06-20', label: 'Korach', cycle: 3,
  shown: [['Torah readings (Korach)', 'Shabbat Triennial year 3', 'Shabbat afternoon (Chukkat)', 'Weekday'], ['Haftarah readings (Korach)', 'Haftarah']],
  around: ["B'har+B'chukotai 9-May-2026", "B'midbar 16-May-2026", 'Rosh Chodesh Sivan 17-May-2026', 'Shavuot 22-May-2026/23-May-2026', 'Nasso 30-May-2026',
    "B'ha'alotcha 6-Jun-2026", "Sh'lach 13-Jun-2026", 'Rosh Chodesh Tammuz 15-Jun-2026/16-Jun-2026', 'Korach 20-Jun-2026', 'Chukkat+Balak 27-Jun-2026',
    'Fast of Tammuz 2-Jul-2026', 'Pinchas 4-Jul-2026', 'Mattot+Masei 11-Jul-2026'], at: 8 };
const ROWS = [MATTOT, KI_TAVO, BO, KORACH];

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
const MATTOT_R = ['NUM32:1-32:4', 'NUM32:5-32:19', 'NUM32:20-32:24', 'NUM32:25-32:27', 'NUM32:28-32:30', 'NUM32:31-32:38', 'NUM32:39-32:42', 'NUM32:39-32:42'];
const KI_TAVO_R = ['DEU26:12-26:15', 'DEU26:16-26:19', 'DEU27:1-27:3', 'DEU27:4-27:8', 'DEU27:6-27:10', 'DEU27:11-28:3', 'DEU28:4-28:6', 'DEU28:4-28:6'];
const BO_R = ['EXO11:4-11:10', 'EXO12:1-12:10', 'EXO12:11-12:13', 'EXO12:14-12:16', 'EXO12:17-12:20', 'EXO12:21-12:24', 'EXO12:25-12:28', 'EXO12:25-12:28'];
const KORACH_R = ['NUM17:25-18:7', 'NUM18:8-18:10', 'NUM18:11-18:13', 'NUM18:14-18:20', 'NUM18:21-18:24', 'NUM18:25-18:29', 'NUM18:30-18:32', 'NUM18:30-18:32'];
const CASES: Case[] = [
  { k: '1-mattot-2022-triennial-2-israel', f: 'b167-1-mattot-2022-triennial-2-israel-cm.txt', bytes: 96275, last: 2475, ends: 46,
    sha: 'b875acedfc879fdb07b0b45b4c9ba541241dbbdd05a24ff7a58de42ddb1f9e89', tabs: tabs(MATTOT_R), labels: SEVEN, top: top('Num', MATTOT_R),
    row: MATTOT, text: 'Shabbat Triennial year 2', details: det('Mattot: Shabbat Triennial year 2', MATTOT_R),
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 2', iso: '2022-07-16', label: 'Pinchas' }, { text: 'Shabbat Triennial year 2', iso: '2022-07-30', label: 'Masei' }] },
  { k: '2-custom-num33_3-4', f: 'b167-2-custom-num33_3-4-cm.txt', bytes: 5906, last: 154, ends: 2,
    sha: '125b04d112c611c3043cfe5909a8962396600fe998e12ddba8d8e44e352e0682', tabs: ['KOHEN=NUM33:3-33:4'], labels: ['Rishon'], top: ['Num. 33:3-33:4'],
    range: ['NUM', 33, 3, 33, 4], others: ['NUM33:3-33:5', 'NUM33:2-33:4', 'NUM33:3-33:3', 'NUM33:4-33:4'] },
  { k: '3-ki-tavo-triennial-2', f: 'b167-3-ki-tavo-triennial-2-cm.txt', bytes: 97120, last: 2513, ends: 46,
    sha: 'd5bcb4008d4162fdad76f234201a4a571d94848a181e4943bca57f8e1228aa6d', tabs: tabs(KI_TAVO_R), labels: SEVEN, top: top('Deu', KI_TAVO_R),
    row: KI_TAVO, text: 'Shabbat Triennial year 2', details: det('Ki Tavo: Shabbat Triennial year 2', KI_TAVO_R),
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 2', iso: '2026-08-22', label: 'Ki Teitzei' }, { text: 'Shabbat Triennial year 2', iso: '2026-09-05', label: 'Nitzavim+Vayeilech' }] },
  { k: '4-bo-triennial-2', f: 'b167-4-bo-triennial-2-cm.txt', bytes: 97729, last: 2511, ends: 39,
    sha: 'a2a353e99be077fa25741455d384dfb327774148c40f9909dd6129bdf7a4917f', tabs: tabs(BO_R), labels: SEVEN, top: top('Exo', BO_R),
    row: BO, text: 'Shabbat Triennial year 2', details: det('Bo: Shabbat Triennial year 2', BO_R),
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 2', iso: '2026-01-17', label: "Va'eira" }, { text: 'Shabbat Triennial year 2', iso: '2026-01-31', label: "B'shalach" }] },
  { k: '5-korach-triennial-3', f: 'b167-5-korach-triennial-3-cm.txt', bytes: 98930, last: 2548, ends: 39,
    sha: '025227ed86996d7ba0ae57fcc63687b4b97a0d1a505d2dcc9ccf6764a99e1355', tabs: tabs(KORACH_R), labels: SEVEN, top: top('Num', KORACH_R),
    row: KORACH, text: 'Shabbat Triennial year 3', details: det('Korach: Shabbat Triennial year 3', KORACH_R),
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 3', iso: '2026-06-13', label: "Sh'lach" }, { text: 'Shabbat Triennial year 3', iso: '2026-06-27', label: 'Chukkat+Balak' }] },
];
/** neighbour lines that are reference goldens themselves: ours sings each byte for byte (a second, independent anchor) */
const GOLDEN_NEIGHBOURS: [string, Other, string, string?][] = [
  ['1-mattot-2022-triennial-2-israel', { text: 'Shabbat Triennial year 3', cycle: 3 }, 'b150-6-mattot-2022-triennial-3-israel-cm.txt'],
  ['1-mattot-2022-triennial-2-israel', { text: 'Shabbat', cycle: 0 }, 'b149-1-mattot-2022-shabbat-israel-cm.txt'],
  ['3-ki-tavo-triennial-2', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b162-3-ki-tavo-triennial-1-cm.txt'],
  ['3-ki-tavo-triennial-2', { text: 'Shabbat Triennial year 2', iso: '2026-08-22', label: 'Ki Teitzei' }, 'b153-3-ki-teitzei-triennial-2-cm.txt'],
  // item 3's own line in Avery/Binder (b106a-2): sung in another melody
  ['3-ki-tavo-triennial-2', { text: 'Shabbat Triennial year 2' }, 'b106a-2-kitavo-tri2-avery.txt', AVERY],
  ['4-bo-triennial-2', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b164-4-bo-triennial-1-cm.txt'],
  ['5-korach-triennial-3', { text: 'Shabbat Triennial year 3', iso: '2026-06-13', label: "Sh'lach" }, 'b157-3-shlach-triennial-3-cm.txt'],
  ['5-korach-triennial-3', { text: 'Shabbat Triennial year 3', iso: '2026-06-27', label: 'Chukkat+Balak' }, 'b139-3-chukkat-balak-triennial-3-cm.txt'],
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const rangeOf = (c: Case) => slotText(...c.range!);
const optOf = (c: Case) => (c.range ? custom(rangeOf(c)) : line(c.row!.iso, c.row!.label, c.text!, c.row!.cycle, c.row!.loc));
const otherOf = (c: Case, n: Other) => line(n.iso ?? c.row!.iso, n.label ?? c.row!.label, n.text, n.cycle ?? c.row!.cycle, c.row!.loc);
const rangeOn = (day: string, o: number, loc: Locale) => pickerRange(absFromIso(day), o, loc);
const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const rowsIn = (day: string, o: number, loc: Locale) => {
  const r = rangeOn(day, o, loc);
  return pickerRows(r.from, r.to, loc, 'all').map((x) => `${x.label} ${x.dates}`);
};
const groupsOf = (row: Row, cy: Cycle = row.cycle) => rowOf(row.iso, row.label, cy, row.loc).groups.map((g) => [g.title, ...g.items.map((i) => i.label)]);
const linesOn = (row: Row, cy: Cycle) => rowOf(row.iso, row.label, cy, row.loc).groups[0].items.map((i) => i.label);

describe('b167: phase 2, five readings whole in Common Melody', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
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
      // What you hear (b167-*-style.png): one melody box
      expect(melodyRowTypes(o), c.k).toEqual({ melody: 'Torah', aux: null });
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
  it('the custom dialog (b167-2-dialog.png): type Torah, the eight slots, Rishon set by Edit and nothing else; opened as "Customized reading"', () => {
    expect(CUSTOM_TYPES.map((t) => t.label)).toEqual(['Torah', 'Haftarah', 'Megillah', 'High Holidays Torah']);
    expect(customType('torah').slots.map((s) => s.label)).toEqual(['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', 'Shvii', 'Maftir']);
    const c = caseOf('2-custom-num33_3-4');
    expect(rangeOf(c)).toBe('NUM33:3-33:4');
    expect(rangeProblem(db, 'torah', rangeOf(c))).toBeNull();
    expect(openedName({ name: '', type: 'torah', slots: { KOHEN: rangeOf(c) } }).name).toBe(UNSAVED_TITLE);
    expect(UNSAVED_TITLE).toBe('Customized reading');
  });
  it('the ranges and rows each pick was made in, on capture day 2026-12-17 (pinned, not the clock)', () => {
    for (const row of ROWS) {
      expect(lab(rangeOn(DAY, row.offset, row.loc)), `${row.label} at ${row.offset} ${row.loc}`).toBe(row.range);
      const rs = rowsIn(DAY, row.offset, row.loc), i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} ${row.iso}`).toEqual(row.around);
    }
    // red: the neighbouring offsets are other ranges (range1.png, after 4 presses, is AE 0 against the fresh-picker reference);
    // the day before shows another default range
    for (const other of [-3, -5]) expect(lab(rangeOn(DAY, other, 'israel')), `offset ${other}`).not.toBe(RANGE_M4);
    for (const other of [-1, 1]) expect(lab(rangeOn(DAY, other, 'diaspora')), `offset ${other}`).not.toBe(RANGE0);
    expect(lab(rangeOn('2026-12-16', 0, 'diaspora'))).toBe('26-Nov.-2025..5-Jan.-2028');
    // red: item 1's row is outside the default range (the year steps were needed), and in the Diaspora Mattot 2022 is no row of its own
    expect(rowsIn(DAY, 0, 'israel')).not.toContain('Mattot 23-Jul-2022');
    expect(rowsIn(DAY, -4, 'diaspora')).not.toContain('Mattot 23-Jul-2022');
  });
  it('the cycle dropdown: each Triennial item\'s line exists only with its own year', () => {
    for (const c of CASES.filter((x) => x.row)) {
      expect(linesOn(c.row!, c.row!.cycle)).toContain(c.text);
      for (const cy of ([0, 1, 2, 3] as const).filter((x) => x !== c.row!.cycle)) expect(linesOn(c.row!, cy), `${c.k} cycle ${cy}`).not.toContain(c.text);
    }
  });
  it('pinned equal: neighbour lines that are door goldens (b150-6, b149-1, b162-3, b153-3, b164-4, b157-3, b139-3; b106a-2 in Avery/Binder) are sung byte for byte', () => {
    for (const [k, n, g, st] of GOLDEN_NEIGHBOURS) {
      const c = caseOf(k), o = otherOf(c, n);
      if (n.text !== c.text || (n.cycle ?? c.row!.cycle) !== c.row!.cycle || n.iso) expect(c.neighbours, k).toContainEqual(n);
      expect(report(play(o, st ? styleOf(o, st) : styleOf(o)), golden(g)), `${k} vs ${g}`).toBe('byte-identical');
    }
    // item 3's own line in Avery/Binder is b106a-2 byte for byte, and is not item 3's golden (the melody is what differs)
    const c = caseOf('3-ki-tavo-triennial-2'), o = optOf(c);
    expect(play(o, styleOf(o, AVERY)) === golden(c.f)).toBe(false);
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
      expect(ns.length, c.k).toBeGreaterThanOrEqual(3);
      for (const [j, n] of ns.entries()) expect(play(n) === g, `${c.k} vs ${c.others?.[j] ?? JSON.stringify(c.neighbours![j])}`).toBe(false);
    }
    // the gate's own comparison goes red on a one-byte change, for every golden
    for (const c of CASES) {
      const call = play(optOf(c)), g = golden(c.f), at = Math.min(2000, call.length >> 1);
      const flipped = call.slice(0, at) + (call[at] === 'A' ? 'B' : 'A') + call.slice(at + 1);
      expect(report(call, g), c.k).toBe('byte-identical');
      expect(report(flipped, g), c.k).not.toBe('byte-identical');
    }
  });
}, 600000);
