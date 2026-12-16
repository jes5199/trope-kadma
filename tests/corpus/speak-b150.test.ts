// THE b150 GATE (reference batch 150, reference #53181, 2026-12-15: tt-handoff/shots/b150/README.txt, SHA256SUMS verified (47 files);
// copies in tests/fixtures/golden/b150-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in
// "Ashkenazic - Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is
// Verified in Common Melody too. TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab
// ticked, toolbar Play from the first tab's w1 to the end, one speak call each. All readings.
// CAPTURE DAY 2026-12-15 (pinned, not the clock). Items 1, 2, 4, 5 Diaspora, the default range 25-Nov.-2025..4-Jan.-2028;
// item 6 In Israel, "- year" 4 times (range6.png: 11-Dec.-2021..20-Jan.-2024). Triennial items: the row selected first,
// then the cycle dropdown "Triennial reading - year 3". Items 1, 2, 4, 5, 6 are opened from the picker row and line
// *-picker.png shows (rowOptions, Details = our tabs, *-top.png = the tab row). Item 3 as b64: Readings > Custom readings,
// type Torah, Rishon only (b150-3-dialog0.png / -dialog.png), unnamed, not saved, opened (b150-3-opened.png), Play from w1.
//   1  Noach 17-Oct-2026 (Triennial year 3) "Shabbat Triennial year 3" (Gen 11:1-32 in seven, Maftir 11:29-32)  65,249 B  marks 0..1676
//   2  Rosh Hashanah 12-Sep-2026 "Rosh Hashanah Day 2-Standard Melody" (Gen 22:1-24 in five, Sheni 22:4-8; Maftir Num 29:1-6)
//                                                                                                                68,171 B  marks 0..1757
//   3  Custom Torah, Rishon = NUM29:34-29:35                                                                       2,706 B  marks 0..67
//   4  Rosh Hashanah 12-Sep-2026 "Rosh Hashanah Day 2-Sephardim (Standard Melody)" (the same verses, Sheni 22:4-6,
//      Shlishi 22:7-14)                                                                                            68,171 B  marks 0..1757
//   5  Chayei Sarah 7-Nov-2026 (Triennial year 3) "Shabbat Triennial year 3" (Gen 24:53-25:18, Shvii = Maftir 25:16-18)
//                                                                                                                68,604 B  marks 0..1773
//   6  In Israel: Mattot 23-Jul-2022 (Triennial year 3) "Shabbat Triennial year 3" (Num 30:2-31:12, Shvii = Maftir 31:9-12)
//                                                                                                                71,511 B  marks 0..1839
// Items 2 and 4: the same marks and length, not the same bytes (the reference: first difference at byte 16,326, where the tab
// splits differ). Results: docs/OBSERVED.md "reference batch 150".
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
const RANGE0 = '25-Nov.-2025..4-Jan.-2028', RANGE_M4 = '11-Dec.-2021..20-Jan.-2024';
/** A picker shot: the location and range offset, the row and its cycle, its lines (`shown` whole, or `scrolled`: a run of
 *  the flattened list as the shot shows it), and the left list's rows (`around`, the row at `at`; book headers left out). */
type Row = { loc: Locale; offset: number; range: string; iso: string; label: string; cycle: Cycle; shown?: string[][]; scrolled?: string[];
  around: string[]; at: number };
// b150-1-picker.png, b150-5-picker.png: V'zot Hab'rachah to Tol'dot 2026
const GEN26 = ["V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026", 'Sukkot 26-Sep-2026 > 1-Oct-2026', 'Hoshana Rabbah 2-Oct-2026', "Sh'mini Atzeret 3-Oct-2026",
  'Simchat Torah 4-Oct-2026', "B'reisheet 10-Oct-2026", 'Rosh Chodesh Heshvan 11-Oct-2026/12-Oct-2026', 'Noach 17-Oct-2026', "Lech L'cha 24-Oct-2026",
  'Vayeira 31-Oct-2026', 'Chayei Sarah 7-Nov-2026', 'Rosh Chodesh Kislev 10-Nov-2026/11-Nov-2026', "Tol'dot 14-Nov-2026"];
// b150-2-picker.png, b150-4-picker.png: Va'etchanan to Sukkot 2026
const DEU26 = ["Va'etchanan 25-Jul-2026", 'Eikev 1-Aug-2026', "R'eh 8-Aug-2026", 'Rosh Chodesh Elul 13-Aug-2026/14-Aug-2026', 'Shoftim 15-Aug-2026',
  'Ki Teitzei 22-Aug-2026', 'Ki Tavo 29-Aug-2026', 'Nitzavim+Vayeilech 5-Sep-2026', 'Rosh Hashanah 12-Sep-2026/13-Sep-2026', 'Fast of Gedalia 14-Sep-2026',
  "Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026', "V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026", 'Sukkot 26-Sep-2026 > 1-Oct-2026'];
const RH2 = 'Rosh Hashanah Day 2-Standard Melody', RH2S = 'Rosh Hashanah Day 2-Sephardim (Standard Melody)';
const NOACH: Row = { loc: 'diaspora', offset: 0, range: RANGE0, iso: '2026-10-17', label: 'Noach', cycle: 3,
  shown: [['Torah readings (Noach)', 'Shabbat Triennial year 3', "Shabbat afternoon (Lech L'Cha)", 'Weekday'],
    ['Haftarah readings (Noach)', 'Haftarah: Most Ashkenazim', 'Haftarah: Sephardim and Chabad']], around: GEN26, at: 7 };
// the Rosh Hashanah list is scrolled in its shots: the run from the first line shown to the last
const ROSH: Row = { loc: 'diaspora', offset: 0, range: RANGE0, iso: '2026-09-12', label: 'Rosh Hashanah', cycle: 0,
  scrolled: ['Shabbat Rosh Hashanah Day 1-Holiday Melody', 'Shabbat Rosh Hashanah Day 1-Standard Melody',
    "Rosh Hashanah-Holiday Melody (Reform Svc 2-B'reisheet)", "Rosh Hashanah-Standard Melody (Reform Svc 2-B'reisheet)",
    "Mincha on Shabbat - Ashkenazim (Ha'azinu)", "Mincha on Shabbat - Sephardim (Ha'azinu)", 'Rosh Hashanah Day 2-Holiday Melody', RH2, RH2S,
    'Haftarah readings (Rosh Hashanah)', 'Haftarah Rosh Hashanah Day 1', 'Haftarah Rosh Hashanah Day 1 (Alt: Nehemiah 7:72)',
    'Haftarah Rosh Hashanah Day 2', 'Haftarah: Haftarh Rosh Hashanah Day 2 (Alt: Isaiah 55:6)'], around: DEU26, at: 8 };
const CHAYEI: Row = { loc: 'diaspora', offset: 0, range: RANGE0, iso: '2026-11-07', label: 'Chayei Sarah', cycle: 3,
  shown: [['Torah readings (Chayei Sarah)', 'Shabbat Triennial year 3', "Shabbat afternoon (Tol'dot)", 'Weekday'],
    ['Haftarah readings (Chayei Sarah)', 'Haftarah']], around: GEN26, at: 10 };
// b150-6-picker.png: In Israel, "- year" 4 times, Sh'lach to Va'etchanan 2022 (the rows b149-1-picker.png showed)
const MATTOT: Row = { loc: 'israel', offset: -4, range: RANGE_M4, iso: '2022-07-23', label: 'Mattot', cycle: 3,
  shown: [['Torah readings (Mattot)', 'Shabbat Triennial year 3', 'Shabbat afternoon (Masei)', 'Weekday'], ['Haftarah readings (Mattot)', 'Haftarah']],
  around: ["Sh'lach 18-Jun-2022", 'Korach 25-Jun-2022', 'Rosh Chodesh Tammuz 29-Jun-2022/30-Jun-2022', 'Chukkat 2-Jul-2022', 'Balak 9-Jul-2022',
    'Pinchas 16-Jul-2022', 'Fast of Tammuz 17-Jul-2022', 'Mattot 23-Jul-2022', 'Rosh Chodesh Av 29-Jul-2022', 'Masei 30-Jul-2022',
    "D'varim 6-Aug-2022", "Tisha B'Av 7-Aug-2022", "Va'etchanan 13-Aug-2022"], at: 7 };
const ROWS = [NOACH, ROSH, CHAYEI, MATTOT];

/** A line to sing instead: of the same row on another cycle or location. */
type Other = { text: string; cycle?: Cycle; loc?: Locale; iso?: string; label?: string };
type Case = { k: string; f: string; bytes: number; last: number; ends: number; sha: string; tabs: string[]; labels: string[]; top: string[];
  /** a catalogue item: its row and line, its Details pane, and neighbour lines to sing instead */
  row?: Row; text?: string; details?: string[]; neighbours?: Other[];
  /** a custom item: its Rishon range (book, chapter, verse to chapter, verse), and the range one verse longer */
  range?: [string, number, number, number, number]; longer?: string };
const SEVEN = ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir'];
const RULE = '---------------------';
const det = (head: string, ranges: string[], names = ['Kohen', 'Levi', 'Shlishi', 'Revii', 'Chamishi', 'Shishi', 'Shvii', 'Maftir']) =>
  [head, 'Torah', RULE, ...ranges.map((r, i) => `${names[i]}: ${r}`)];
// the Rosh Hashanah Details pane heads with the line alone (b150-2-picker.png, b150-4-picker.png), no "Rosh Hashanah: "
const RH_NAMES = ['Kohen', 'Levi', 'Shlishi', 'Revii', 'Chamishi', 'Maftir'];
const tabs = (rs: string[], keys = ['KOHEN', 'LEVI', 'SHLISHI', 'REVII', 'CHAMISHI', 'SHISHI', 'SHVII', 'MAFTIR']) => rs.map((r, i) => `${keys[i]}=${r}`);
const RH_KEYS = ['KOHEN', 'LEVI', 'SHLISHI', 'REVII', 'CHAMISHI', 'MAFTIR'];
const top = (book: string, rs: string[]) => rs.map((r) => { const [a, b] = r.replace(/^[A-Z]+/, '').split('-'); return `${book}. ${a}-${b}`; });
const NOACH_R = ['GEN11:1-11:4', 'GEN11:5-11:9', 'GEN11:10-11:13', 'GEN11:14-11:17', 'GEN11:18-11:21', 'GEN11:22-11:25', 'GEN11:26-11:32', 'GEN11:29-11:32'];
const RH2_R = ['GEN22:1-22:3', 'GEN22:4-22:8', 'GEN22:9-22:14', 'GEN22:15-22:19', 'GEN22:20-22:24', 'NUM29:1-29:6'];
const RH2S_R = ['GEN22:1-22:3', 'GEN22:4-22:6', 'GEN22:7-22:14', 'GEN22:15-22:19', 'GEN22:20-22:24', 'NUM29:1-29:6'];
const CHAYEI_R = ['GEN24:53-24:58', 'GEN24:59-24:61', 'GEN24:62-24:67', 'GEN25:1-25:6', 'GEN25:7-25:11', 'GEN25:12-25:15', 'GEN25:16-25:18', 'GEN25:16-25:18'];
const MATTOT_R = ['NUM30:2-30:6', 'NUM30:7-30:9', 'NUM30:10-30:13', 'NUM30:14-30:17', 'NUM31:1-31:4', 'NUM31:5-31:8', 'NUM31:9-31:12', 'NUM31:9-31:12'];
// the Rosh Hashanah tab row (b150-2-top.png, b150-4-top.png): six tabs, no Shishi or Sh'vi'i
const RH_LABELS = ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Maftir'];
const RH_TOP = (rs: string[]) => [...top('Gen', rs.slice(0, 5)), ...top('Num', rs.slice(5))];
const CASES: Case[] = [
  { k: '1-noach-triennial-3', f: 'b150-1-noach-triennial-3-cm.txt', bytes: 65249, last: 1676, ends: 36,
    sha: '7fa7e3186241939f1a8c6f5e43d3fc04eebf809248be7bc2420dcf3d8e15b72b', tabs: tabs(NOACH_R), labels: SEVEN, top: top('Gen', NOACH_R),
    details: det('Noach: Shabbat Triennial year 3', NOACH_R), row: NOACH, text: 'Shabbat Triennial year 3',
    neighbours: [{ text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat Triennial year 3', iso: '2026-10-24', label: "Lech L'cha" }] },
  { k: '2-rosh-hashanah-day2-standard', f: 'b150-2-rosh-hashanah-day2-standard-cm.txt', bytes: 68171, last: 1757, ends: 30,
    sha: 'd8b9b68f17d3ddb0a896cf7bafcc5e6eeb2a9e2d6eedcd743060bf8767333b39', tabs: tabs(RH2_R, RH_KEYS), labels: RH_LABELS, top: RH_TOP(RH2_R),
    details: det(RH2, RH2_R, RH_NAMES), row: ROSH, text: RH2, neighbours: [{ text: RH2S }, { text: 'Rosh Hashanah Day 2-Holiday Melody' }] },
  { k: '3-custom-num29_34-35', f: 'b150-3-custom-num29_34-35-cm.txt', bytes: 2706, last: 67, ends: 2,
    sha: '57913cf4bf1a3f8c81db0510ffd4909f61f6284ac3a8cbd78d15dfe74006ee65', tabs: ['KOHEN=NUM29:34-29:35'], labels: ['Rishon'], top: ['Num. 29:34-29:35'],
    range: ['NUM', 29, 34, 29, 35], longer: 'NUM29:34-29:36' },
  { k: '4-rosh-hashanah-day2-sephardim', f: 'b150-4-rosh-hashanah-day2-sephardim-cm.txt', bytes: 68171, last: 1757, ends: 30,
    sha: '5c3ae214c6d726725d8fe57c24ab550e2ec674c2b22d842071bcf1c2e3441a90', tabs: tabs(RH2S_R, RH_KEYS), labels: RH_LABELS, top: RH_TOP(RH2S_R),
    details: det(RH2S, RH2S_R, RH_NAMES), row: ROSH, text: RH2S, neighbours: [{ text: RH2 }, { text: 'Rosh Hashanah Day 2-Holiday Melody' }] },
  { k: '5-chayei-sarah-triennial-3', f: 'b150-5-chayei-sarah-triennial-3-cm.txt', bytes: 68604, last: 1773, ends: 36,
    sha: '2ebf7a111b011ebda3417d30ebf91d5f12455a5bae2edd3a84298701d89dc00e', tabs: tabs(CHAYEI_R), labels: SEVEN, top: top('Gen', CHAYEI_R),
    details: det('Chayei Sarah: Shabbat Triennial year 3', CHAYEI_R), row: CHAYEI, text: 'Shabbat Triennial year 3',
    neighbours: [{ text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat Triennial year 3', iso: '2026-10-31', label: 'Vayeira' }] },
  { k: '6-mattot-2022-triennial-3-israel', f: 'b150-6-mattot-2022-triennial-3-israel-cm.txt', bytes: 71511, last: 1839, ends: 32,
    sha: 'e058717e08a024b67e817266b17491b73a15071b65f0128fac76fe5a204cc2c6', tabs: tabs(MATTOT_R), labels: SEVEN, top: top('Num', MATTOT_R),
    details: det('Mattot: Shabbat Triennial year 3', MATTOT_R), row: MATTOT, text: 'Shabbat Triennial year 3',
    // Diaspora 2022 read Mattot+Masei together on 30-Jul-2022: its year 3 line is the In Israel item's counterpart there
    neighbours: [{ text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat Triennial year 3', loc: 'diaspora', iso: '2022-07-30', label: 'Mattot+Masei' }] },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const rangeOf = (c: Case) => slotText(...c.range!);
const optOf = (c: Case) => (c.range ? custom(rangeOf(c)) : line(c.row!.iso, c.row!.label, c.text!, c.row!.cycle, c.row!.loc));
const otherOf = (c: Case, n: Other) => line(n.iso ?? c.row!.iso, n.label ?? c.row!.label, n.text, n.cycle ?? c.row!.cycle, n.loc ?? c.row!.loc);
const rangeOn = (day: string, o: number, loc: Locale) => pickerRange(absFromIso(day), o, loc);
const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const rowsIn = (day: string, o: number, loc: Locale) => { const r = rangeOn(day, o, loc); return pickerRows(r.from, r.to, loc, 'all').map((x) => `${x.label} ${x.dates}`); };
const groupsOf = (row: Row, cy: Cycle = row.cycle) => rowOf(row.iso, row.label, cy, row.loc).groups.map((g) => [g.title, ...g.items.map((i) => i.label)]);
const linesOn = (row: Row, cy: Cycle) => rowOf(row.iso, row.label, cy, row.loc).groups[0].items.map((i) => i.label);

describe('b150: phase 2, six readings whole in Common Melody', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last})`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k} opens the tabs its ${c.row ? 'Details and ' : ''}tab row show${c.row ? ', from a row whose groups list the lines its picker shot shows' : ''}`, () => {
      if (c.row?.shown) expect(groupsOf(c.row)).toEqual(c.row.shown);
      if (c.row?.scrolled) {
        const flat = groupsOf(c.row).flat(), i = flat.indexOf(c.row.scrolled[0]);
        expect(i).toBeGreaterThan(0);
        expect(flat.slice(i, i + c.row.scrolled.length)).toEqual(c.row.scrolled);
      }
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
  it('positive control: the six goldens are six different strings; items 2 and 4 the same length, first apart at byte 16,326', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
    const a = golden(caseOf('2-rosh-hashanah-day2-standard').f), b = golden(caseOf('4-rosh-hashanah-day2-sephardim').f);
    expect(a.length).toBe(b.length);
    let i = 0;
    while (a[i] === b[i]) i++;
    expect(i + 1).toBe(16326);
  });
  it('the custom dialog (b150-3-dialog.png): type Torah, the eight slots, Rishon set by Edit and nothing else; opened as "Customized reading"', () => {
    expect(CUSTOM_TYPES.map((t) => t.label)).toEqual(['Torah', 'Haftarah', 'Megillah', 'High Holidays Torah']);
    expect(customType('torah').slots.map((s) => s.label)).toEqual(['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', 'Shvii', 'Maftir']);
    const c = caseOf('3-custom-num29_34-35');
    expect(rangeOf(c)).toBe('NUM29:34-29:35');
    expect(rangeProblem(db, 'torah', rangeOf(c))).toBeNull();
    expect(openedName({ name: '', type: 'torah', slots: { KOHEN: rangeOf(c) } }).name).toBe(UNSAVED_TITLE);
    expect(UNSAVED_TITLE).toBe('Customized reading');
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
    // red: Mattot 2022 is outside the default range (the year steps were needed), and in Diaspora 2022 there is no Mattot
    // 23-Jul-2022 row (Mattot+Masei 30-Jul-2022)
    expect(rowsIn(DAY, 0, 'israel')).not.toContain('Mattot 23-Jul-2022');
    expect(rowsIn(DAY, -4, 'diaspora')).not.toContain('Mattot 23-Jul-2022');
    expect(rowsIn(DAY, -4, 'diaspora')).toContain('Mattot+Masei 30-Jul-2022');
  });
  it('the cycle dropdown: the Triennial items\' line exists only with "Triennial reading - year 3"', () => {
    for (const row of [NOACH, CHAYEI, MATTOT]) {
      expect(linesOn(row, 3)).toContain('Shabbat Triennial year 3');
      for (const cy of [0, 1, 2] as const) expect(linesOn(row, cy), `${row.label} cycle ${cy}`).not.toContain('Shabbat Triennial year 3');
    }
  });
  it('red: a golden against another melody, a neighbour line (the other Rosh Hashanah split, the next cycle or row, Diaspora) or a range one verse longer is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), g = golden(c.f);
      for (const other of [SPIRO, BINDER]) {
        const s = styleOf(o, other);
        expect(s.name.trim(), c.k).toBe(other);
        expect(play(o, s) === g, `${c.k} in ${other}`).toBe(false);
      }
      const ns = c.range ? [custom(c.longer!)] : c.neighbours!.map((n) => otherOf(c, n));
      for (const [j, n] of ns.entries()) expect(play(n) === g, `${c.k} vs ${c.longer ?? JSON.stringify(c.neighbours![j])}`).toBe(false);
    }
    // items 2 and 4 against each other: the first differing byte is the reference's (16,326)
    const a = caseOf('2-rosh-hashanah-day2-standard'), b = caseOf('4-rosh-hashanah-day2-sephardim');
    for (const [x, y] of [[a, b], [b, a]]) {
      const p = play(optOf(x)), g = golden(y.f);
      expect(p.length).toBe(g.length);
      expect(report(p, g), `${x.k} vs ${y.f}`).not.toBe('byte-identical');
      let i = 0;
      while (p[i] === g[i]) i++;
      expect(i + 1, `${x.k} vs ${y.f}`).toBe(16326);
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
