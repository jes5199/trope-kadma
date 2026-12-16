// THE b156 GATE (reference batch 156, reference #53248, 2026-12-15: tt-handoff/shots/b156/README.txt, SHA256SUMS verified (39 files);
// copies in tests/fixtures/golden/b156-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in
// "Ashkenazic - Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is
// Verified in Common Melody too. TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab
// ticked, toolbar Play from the first tab's w1 to the end, one speak call each. All readings, Diaspora, the default range
// 25-Nov.-2025..4-Jan.-2028. CAPTURE DAY 2026-12-15 (pinned, not the clock). Triennial items: the row selected first, then
// the cycle dropdown. Items 1, 2, 3, 5 are opened from the picker row and line *-picker.png shows (rowOptions, Details = our
// tabs, *-top.png = the tab row). Item 4 as b64: Readings > Custom readings, type Torah, Rishon only (b156-4-dialog0.png /
// -dialog.png), unnamed, not saved, opened (b156-4-opened.png: "Customized reading", one tab Exo. 25:33-25:34), Play from w1.
//   1  Rosh Hashanah 12-Sep-2026 "Shabbat Rosh Hashanah Day 1-Standard Melody" (Gen 21:1-34 in seven, Maftir Num 29:1-6)
//                                                                                                             78,399 B  marks 0..2020
//      (b152 item 1's R-MAFTIR-SPECIAL-DAY gave the Reform Svc 2 line its Maftir; this line has its own and is unaffected)
//   2  Vayeira 31-Oct-2026 (Triennial year 3) "Shabbat Triennial year 3" (Gen 21:1-22:24, Shvii = Maftir 22:20-24)
//                                                                                                            132,415 B  marks 0..3385
//   3  T'rumah 21-Feb-2026 (Triennial year 1) "Shabbat Triennial year 1" (Exo 25:1-40, Maftir 25:37-40)        78,272 B  marks 0..2034
//   4  Custom Torah, Rishon = EXO25:33-25:34                                                                    5,395 B  marks 0..141
//   5  Va'eira 17-Jan-2026 (Triennial year 1) "Shabbat Triennial year 1" (Exo 6:2-7:7, Maftir 7:5-7)            81,163 B  marks 0..2084
// Results: docs/OBSERVED.md "reference batch 156".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { MAFTIR_SPECIAL_DAY, parseSedrot, tabParts, type SedrotOption, type SedrotReading } from '../../src/core/catalog/sedrot';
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
const SEDROT_XML = readData('encodings/sedrot.xml');
const sedrot = parseSedrot(SEDROT_XML);
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const CM = 'Ashkenazic - Common Melody', SPIRO = 'Ashkenazic - Spiro', BINDER = 'Ashkenazic - Binder';

/** The row `label` on `iso` in `loc`, All readings, the cycle dropdown on `cycle` (0 = Annual): its reading and groups. */
function rowOf(iso: string, label: string, cycle: Cycle = 0, loc: Locale = 'diaspora', cat: SedrotReading[] = sedrot) {
  const c = absFromIso(iso);
  const row = pickerRows(c - 1200, c + 400, loc, 'all').find((x) => x.label === label && x.abs === c);
  if (!row) throw new Error(`no ${label} row on ${iso} (${loc})`);
  const reading = cat.find((r) => r.name === row.reading)!;
  return { reading, groups: rowOptions(row, reading, loc, { cycle, annualMaftir: false }).groups };
}
function itemOf(iso: string, label: string, text: string, cycle: Cycle = 0, loc: Locale = 'diaspora', cat: SedrotReading[] = sedrot) {
  const r = rowOf(iso, label, cycle, loc, cat), it = r.groups.flatMap((g) => g.items).find((i) => i.label === text);
  if (!it) throw new Error(`no line ${text}`);
  return { reading: r.reading, it };
}
function line(iso: string, label: string, text: string, cycle: Cycle = 0, loc: Locale = 'diaspora', cat: SedrotReading[] = sedrot): SedrotOption {
  const { reading, it } = itemOf(iso, label, text, cycle, loc, cat);
  const s = resolveSelection(cat, openTarget(reading, it)!);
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
/** A picker shot: the location and range offset, the row and its cycle, its lines (`shown` whole, or `scrolled`: a run of the
 *  flattened list as the shot shows it), and the left list's rows (`around`, the row at `at`; book headers left out). */
type Row = { loc: Locale; offset: number; range: string; iso: string; label: string; cycle: Cycle; shown?: string[][]; scrolled?: string[];
  around: string[]; at: number };
const RHR = "Rosh Hashanah-Standard Melody (Reform Svc 2-B'reisheet)", RHR_HI = "Rosh Hashanah-Holiday Melody (Reform Svc 2-B'reisheet)";
const RH1 = 'Shabbat Rosh Hashanah Day 1-Standard Melody', RH1_HI = 'Shabbat Rosh Hashanah Day 1-Holiday Melody', RH2 = 'Rosh Hashanah Day 2-Standard Melody';
// b156-1-picker.png: Va'etchanan to Sukkot 2026 (the rows b152-1-picker.png showed); the Rosh Hashanah list scrolled to its top
const ROSH: Row = { loc: 'diaspora', offset: 0, range: RANGE0, iso: '2026-09-12', label: 'Rosh Hashanah', cycle: 0,
  scrolled: [RH1_HI, RH1, RHR_HI, RHR, "Mincha on Shabbat - Ashkenazim (Ha'azinu)", "Mincha on Shabbat - Sephardim (Ha'azinu)",
    'Rosh Hashanah Day 2-Holiday Melody', RH2, 'Rosh Hashanah Day 2-Sephardim (Standard Melody)',
    'Haftarah readings (Rosh Hashanah)', 'Haftarah Rosh Hashanah Day 1', 'Haftarah Rosh Hashanah Day 1 (Alt: Nehemiah 7:72)',
    'Haftarah Rosh Hashanah Day 2', 'Haftarah: Haftarh Rosh Hashanah Day 2 (Alt: Isaiah 55:6)'],
  around: ["Va'etchanan 25-Jul-2026", 'Eikev 1-Aug-2026', "R'eh 8-Aug-2026", 'Rosh Chodesh Elul 13-Aug-2026/14-Aug-2026', 'Shoftim 15-Aug-2026',
    'Ki Teitzei 22-Aug-2026', 'Ki Tavo 29-Aug-2026', 'Nitzavim+Vayeilech 5-Sep-2026', 'Rosh Hashanah 12-Sep-2026/13-Sep-2026', 'Fast of Gedalia 14-Sep-2026',
    "Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026', "V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026", 'Sukkot 26-Sep-2026 > 1-Oct-2026'], at: 8 };
// b156-2-picker.png: V'zot Hab'rachah to Tol'dot 2026 (the rows b154-1-picker.png showed)
const GEN26 = ["V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026", 'Sukkot 26-Sep-2026 > 1-Oct-2026', 'Hoshana Rabbah 2-Oct-2026', "Sh'mini Atzeret 3-Oct-2026",
  'Simchat Torah 4-Oct-2026', "B'reisheet 10-Oct-2026", 'Rosh Chodesh Heshvan 11-Oct-2026/12-Oct-2026', 'Noach 17-Oct-2026', "Lech L'cha 24-Oct-2026",
  'Vayeira 31-Oct-2026', 'Chayei Sarah 7-Nov-2026', 'Rosh Chodesh Kislev 10-Nov-2026/11-Nov-2026', "Tol'dot 14-Nov-2026"];
const VAYEIRA: Row = { loc: 'diaspora', offset: 0, range: RANGE0, iso: '2026-10-31', label: 'Vayeira', cycle: 3,
  shown: [['Torah readings (Vayeira)', 'Shabbat Triennial year 3', 'Shabbat afternoon (Chayei Sarah)', 'Weekday'],
    ['Haftarah readings (Vayeira)', 'Haftarah: Most Ashkenazim', 'Haftarah: Sephardim and Frankfurt a.M.']], around: GEN26, at: 9 };
// b156-3-picker.png, b156-5-picker.png: Sh'mot to Vayakhel+P'kudei 2026 (the rows b154-3-picker.png showed)
const EXO26 = ["Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026", 'Rosh Chodesh Shevat 19-Jan-2026', 'Bo 24-Jan-2026', "B'shalach 31-Jan-2026", 'Yitro 7-Feb-2026',
  'Mishpatim 14-Feb-2026', 'Rosh Chodesh Adar 17-Feb-2026/18-Feb-2026', "T'rumah 21-Feb-2026", "T'tzaveh 28-Feb-2026", 'Fast of Esther 2-Mar-2026',
  'Purim 3-Mar-2026', 'Ki Tissa 7-Mar-2026', "Vayakhel+P'kudei 14-Mar-2026"];
const TRUMAH: Row = { loc: 'diaspora', offset: 0, range: RANGE0, iso: '2026-02-21', label: "T'rumah", cycle: 1,
  shown: [["Torah readings (T'rumah)", 'Shabbat Triennial year 1', "Shabbat afternoon (T'tazaveh)", 'Weekday'], ["Haftarah readings (T'rumah)", 'Haftarah']],
  around: EXO26, at: 8 };
const VAEIRA: Row = { loc: 'diaspora', offset: 0, range: RANGE0, iso: '2026-01-17', label: "Va'eira", cycle: 1,
  shown: [["Torah readings (Va'eira)", 'Shabbat Triennial year 1', 'Shabbat afternoon (Bo)', 'Weekday'], ["Haftarah readings (Va'eira)", 'Haftarah']],
  around: EXO26, at: 1 };
const ROWS = [ROSH, VAYEIRA, TRUMAH, VAEIRA];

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
// the Rosh Hashanah Details pane heads with the line alone (b156-1-picker.png), no "Rosh Hashanah: "; eight tabs (b156-1-top.png)
const RH1_R = ['GEN21:1-21:4', 'GEN21:5-21:8', 'GEN21:9-21:12', 'GEN21:13-21:17', 'GEN21:18-21:21', 'GEN21:22-21:27', 'GEN21:28-21:34', 'NUM29:1-29:6'];
const VAYEIRA_R = ['GEN21:1-21:4', 'GEN21:5-21:13', 'GEN21:14-21:21', 'GEN21:22-21:34', 'GEN22:1-22:8', 'GEN22:9-22:19', 'GEN22:20-22:24', 'GEN22:20-22:24'];
const TRUMAH_R = ['EXO25:1-25:5', 'EXO25:6-25:9', 'EXO25:10-25:16', 'EXO25:17-25:22', 'EXO25:23-25:30', 'EXO25:31-25:33', 'EXO25:34-25:40', 'EXO25:37-25:40'];
const VAEIRA_R = ['EXO6:2-6:5', 'EXO6:6-6:9', 'EXO6:10-6:13', 'EXO6:14-6:19', 'EXO6:20-6:25', 'EXO6:26-6:28', 'EXO6:29-7:7', 'EXO7:5-7:7'];
const CASES: Case[] = [
  { k: '1-rosh-hashanah-shabbat-day1-sm', f: 'b156-1-rosh-hashanah-shabbat-day1-sm-cm.txt', bytes: 78399, last: 2020, ends: 40,
    sha: '2ed1ceb705ce642130d7aca62f1eca103535eb7654b9dc1f0080685b310aa6f2', tabs: tabs(RH1_R), labels: SEVEN,
    top: [...top('Gen', RH1_R.slice(0, 7)), ...top('Num', RH1_R.slice(7))], details: det(RH1, RH1_R), row: ROSH, text: RH1,
    neighbours: [{ text: RH1_HI }, { text: RHR }, { text: RH2 }, { text: 'Shabbat Triennial year 3', iso: '2026-10-31', label: 'Vayeira', cycle: 3 }] },
  { k: '2-vayeira-triennial-3', f: 'b156-2-vayeira-triennial-3-cm.txt', bytes: 132415, last: 3385, ends: 63,
    sha: '470e720f811b38ebe3c6c036edc765826cf3671252ace8efefb13f1d3eee7b61', tabs: tabs(VAYEIRA_R), labels: SEVEN, top: top('Gen', VAYEIRA_R),
    details: det('Vayeira: Shabbat Triennial year 3', VAYEIRA_R), row: VAYEIRA, text: 'Shabbat Triennial year 3',
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 3', iso: '2026-10-24', label: "Lech L'cha" }, { text: 'Shabbat Triennial year 3', iso: '2026-11-07', label: 'Chayei Sarah' }] },
  { k: '3-trumah-triennial-1', f: 'b156-3-trumah-triennial-1-cm.txt', bytes: 78272, last: 2034, ends: 44,
    sha: '91571e91b5c70ebe756ccc1cd502087494d1cf7bb571f75e8c7aa9f4bad60939', tabs: tabs(TRUMAH_R), labels: SEVEN, top: top('Exo', TRUMAH_R),
    details: det("T'rumah: Shabbat Triennial year 1", TRUMAH_R), row: TRUMAH, text: 'Shabbat Triennial year 1',
    neighbours: [{ text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat: Shlishi at Exodus 26:1', cycle: 0 },
      { text: 'Shabbat Triennial year 1: Shabbat Shekalim', iso: '2026-02-14', label: 'Mishpatim' }, { text: 'Shabbat Triennial year 1: Shabbat Zachor', iso: '2026-02-28', label: "T'tzaveh" }] },
  { k: '4-custom-exo25_33-34', f: 'b156-4-custom-exo25_33-34-cm.txt', bytes: 5395, last: 141, ends: 2,
    sha: 'ee6b1e9488d1a747701c89420e605097af806256e33a5af7c84af340814868a3', tabs: ['KOHEN=EXO25:33-25:34'], labels: ['Rishon'], top: ['Exo. 25:33-25:34'],
    range: ['EXO', 25, 33, 25, 34], others: ['EXO25:33-25:35', 'EXO25:32-25:34', 'EXO25:33-25:33'] },
  { k: '5-vaeira-triennial-1', f: 'b156-5-vaeira-triennial-1-cm.txt', bytes: 81163, last: 2084, ends: 39,
    sha: '4f910132c63da6579e47fd137f5f2168b006fb2ff3a86e91c16c2c9348b9a9f1', tabs: tabs(VAEIRA_R), labels: SEVEN, top: top('Exo', VAEIRA_R),
    details: det("Va'eira: Shabbat Triennial year 1", VAEIRA_R), row: VAEIRA, text: 'Shabbat Triennial year 1',
    neighbours: [{ text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 1', iso: '2026-01-10', label: "Sh'mot" }, { text: 'Shabbat Triennial year 1', iso: '2026-01-24', label: 'Bo' }] },
];
/** neighbour lines that are reference goldens themselves: ours sings each byte for byte (a second, independent anchor) */
const GOLDEN_NEIGHBOURS: [string, Other, string][] = [
  ['1-rosh-hashanah-shabbat-day1-sm', { text: RHR }, 'b152-1-rosh-hashanah-reform-standard-cm.txt'],
  ['1-rosh-hashanah-shabbat-day1-sm', { text: RH2 }, 'b150-2-rosh-hashanah-day2-standard-cm.txt'],
  ['3-trumah-triennial-1', { text: 'Shabbat Triennial year 2', cycle: 2 }, 'b154-3-trumah-triennial-2-cm.txt'],
  ['3-trumah-triennial-1', { text: 'Shabbat Triennial year 3', cycle: 3 }, 'b148-5-trumah-triennial-3-cm.txt'],
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const rangeOf = (c: Case) => slotText(...c.range!);
const optOf = (c: Case, cat: SedrotReading[] = sedrot) => (c.range ? custom(rangeOf(c)) : line(c.row!.iso, c.row!.label, c.text!, c.row!.cycle, c.row!.loc, cat));
const otherOf = (c: Case, n: Other) => line(n.iso ?? c.row!.iso, n.label ?? c.row!.label, n.text, n.cycle ?? c.row!.cycle, c.row!.loc);
/** The catalogue as parsed with R-MAFTIR-SPECIAL-DAY off (attachMaftirs runs in parseSedrot). */
const withoutRule = () => { MAFTIR_SPECIAL_DAY.on = false; try { return parseSedrot(SEDROT_XML); } finally { MAFTIR_SPECIAL_DAY.on = true; } };
const rangeOn = (day: string, o: number, loc: Locale) => pickerRange(absFromIso(day), o, loc);
const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const rowsIn = (day: string, o: number, loc: Locale) => { const r = rangeOn(day, o, loc); return pickerRows(r.from, r.to, loc, 'all').map((x) => `${x.label} ${x.dates}`); };
const groupsOf = (row: Row, cy: Cycle = row.cycle) => rowOf(row.iso, row.label, cy, row.loc).groups.map((g) => [g.title, ...g.items.map((i) => i.label)]);
const linesOn = (row: Row, cy: Cycle) => rowOf(row.iso, row.label, cy, row.loc).groups[0].items.map((i) => i.label);

describe('b156: phase 2, five readings whole in Common Melody', () => {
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
  it('positive control: the five goldens are five different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('the custom dialog (b156-4-dialog.png): type Torah, the eight slots, Rishon set by Edit and nothing else; opened as "Customized reading"', () => {
    expect(CUSTOM_TYPES.map((t) => t.label)).toEqual(['Torah', 'Haftarah', 'Megillah', 'High Holidays Torah']);
    expect(customType('torah').slots.map((s) => s.label)).toEqual(['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', 'Shvii', 'Maftir']);
    const c = caseOf('4-custom-exo25_33-34');
    expect(rangeOf(c)).toBe('EXO25:33-25:34');
    expect(rangeProblem(db, 'torah', rangeOf(c))).toBeNull();
    expect(openedName({ name: '', type: 'torah', slots: { KOHEN: rangeOf(c) } }).name).toBe(UNSAVED_TITLE);
    expect(UNSAVED_TITLE).toBe('Customized reading');
  });
  it('item 4 is a slice of item 3: T\'rumah year 1\'s Shishi ends on 25:33 and its Sh\'vi\'i starts on 25:34', () => {
    expect(TRUMAH_R.slice(5, 7)).toEqual(['EXO25:31-25:33', 'EXO25:34-25:40']);
  });
  it('R-MAFTIR-SPECIAL-DAY (b152 item 1) leaves item 1 alone: off or on, the same eight tabs, the same Details and the same call', () => {
    const c = caseOf('1-rosh-hashanah-shabbat-day1-sm'), off = withoutRule(), o = optOf(c, off);
    expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).toEqual(c.tabs);
    const { reading, it: item } = itemOf(c.row!.iso, c.row!.label, c.text!, c.row!.cycle, 'diaspora', off);
    expect(detailsText(reading, item).split('\n')).toEqual(c.details);
    expect(report(play(o), golden(c.f))).toBe('byte-identical');
    // the rule's one change is still there: off, the Reform Svc 2 Standard line loses its Maftir
    expect(tabParts(line(c.row!.iso, c.row!.label, RHR, 0, 'diaspora', off)).map((t) => t.raw).at(-1)).not.toBe('NUM29:1-29:6');
    expect(tabParts(line(c.row!.iso, c.row!.label, RHR, 0, 'diaspora')).map((t) => t.raw).at(-1)).toBe('NUM29:1-29:6');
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
    for (const c of CASES.filter((x) => x.row && x.row.cycle)) {
      expect(linesOn(c.row!, c.row!.cycle)).toContain(c.text);
      for (const cy of ([0, 1, 2, 3] as const).filter((x) => x !== c.row!.cycle)) expect(linesOn(c.row!, cy), `${c.k} cycle ${cy}`).not.toContain(c.text);
    }
  });
  it('pinned equal: neighbour lines that are door goldens (b152-1, b150-2, b154-3, b148-5) are sung byte for byte', () => {
    for (const [k, n, g] of GOLDEN_NEIGHBOURS) {
      const c = caseOf(k);
      expect(c.neighbours, k).toContainEqual(n);
      expect(report(play(otherOf(c, n)), golden(g)), `${k} vs ${g}`).toBe('byte-identical');
    }
  });
  it('red: a golden against another melody, a neighbour line (another cycle year or Annual, the row before or after, the Holiday Melody, Reform Svc 2 or Day 2 line) or a custom range a verse longer or shorter is not byte-identical', () => {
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
