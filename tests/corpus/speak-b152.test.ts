// THE b152 GATE (reference batch 152, reference #53211, 2026-12-15: tt-handoff/shots/b152/README.txt, SHA256SUMS verified (39 files);
// copies in tests/fixtures/golden/b152-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in
// "Ashkenazic - Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is
// Verified in Common Melody too. TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab
// ticked, toolbar Play from the first tab's w1 to the end, one speak call each. All readings, Diaspora, the default range
// 25-Nov.-2025..4-Jan.-2028 (item 4: "+ year" 8 times from a fresh picker, 26-Nov.-2033..5-Jan.-2036). CAPTURE DAY
// 2026-12-15 (pinned, not the clock). Triennial items: the row selected first, then the cycle dropdown. Each is opened
// from the picker row and line *-picker.png shows (rowOptions, Details = our tabs, *-top.png = the tab row).
//   1  Rosh Hashanah 12-Sep-2026 "Rosh Hashanah-Standard Melody (Reform Svc 2-B'reisheet)" (Gen 1:1-2:3 in five, Maftir
//      Num 29:1-6)                                                                                     83,025 B  marks 0..2132
//      The reference: DIFFERS from our call (0..1827, 71,162 B): the original opens six tabs, the five GEN tabs and Maftir
//      NUM29:1-29:6, and its Details list that Maftir. Its first 1828 marks are our call less the ending "  [JH]"; the first
//      differing mark is 1828, where the Maftir begins. Fixed by R-MAFTIR-SPECIAL-DAY (sedrot.ts attachMaftirs). A repeat
//      capture (b152-1r) is byte-identical (the same SHA-256, not copied).
//   2  Tol'dot 14-Nov-2026 (Triennial year 3) "Shabbat Triennial year 3" (Gen 27:28-28:9, Maftir 28:7-9)  72,742 B  marks 0..1881
//   3  Vaychi 3-Jan-2026 (Triennial year 1) "Shabbat Triennial year 1" (Gen 47:28-48:22, Shvii = Maftir 48:20-22)
//                                                                                                         74,193 B  marks 0..1912
//   4  Vayakhel 3-Mar-2035 "Shabbat" (+ year x8; Exo 35:1-38:20, Maftir 38:18-20)                          271,594 B  marks 0..6965
// The picker observation (plus8-after-row-selected.png): "+ year" 8 times after a row had been selected gave
// 27-Aug.-2033..6-Oct.-2035 with Ha'azinu 16-Sep-2034 selected; ours gives exactly that from item 1's row (pinned below).
// Results: docs/OBSERVED.md "reference batch 152".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { MAFTIR_SPECIAL_DAY, parseSedrot, tabParts, type SedrotOption, type SedrotReading } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType, typeLabel } from '../../src/core/melody/styles';
import { auxType } from '../../src/core/melody/auxMelody';
import { absFromIso } from '../../src/core/calendar/hebrew';
import {
  detailsText, initialRow, pickerRows, pickerRange, rangeAround, rangeLabel, rowOptions, openTarget, stepYear, type Cycle, type PickerRow,
} from '../../src/core/calendar/picker';
import type { Locale } from '../../src/core/calendar/parsha';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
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
const RANGE0 = '25-Nov.-2025..4-Jan.-2028', RANGE_P8 = '26-Nov.-2033..5-Jan.-2036';
/** A picker shot: the range offset, the row and its cycle, its lines (`shown` whole, or `scrolled`: a run of the flattened
 *  list as the shot shows it), and the left list's rows (`around`, the row at `at`; book headers left out). */
type Row = { offset: number; range: string; iso: string; label: string; cycle: Cycle; shown?: string[][]; scrolled?: string[];
  around: string[]; at: number };
const RHR = "Rosh Hashanah-Standard Melody (Reform Svc 2-B'reisheet)", RHR_HI = "Rosh Hashanah-Holiday Melody (Reform Svc 2-B'reisheet)";
// b152-1-picker.png: Va'etchanan to Sukkot 2026 (the rows b150-2-picker.png showed); the Rosh Hashanah list is scrolled
const ROSH: Row = { offset: 0, range: RANGE0, iso: '2026-09-12', label: 'Rosh Hashanah', cycle: 0,
  scrolled: ['Shabbat Rosh Hashanah Day 1-Holiday Melody', 'Shabbat Rosh Hashanah Day 1-Standard Melody', RHR_HI, RHR,
    "Mincha on Shabbat - Ashkenazim (Ha'azinu)", "Mincha on Shabbat - Sephardim (Ha'azinu)", 'Rosh Hashanah Day 2-Holiday Melody',
    'Rosh Hashanah Day 2-Standard Melody', 'Rosh Hashanah Day 2-Sephardim (Standard Melody)',
    'Haftarah readings (Rosh Hashanah)', 'Haftarah Rosh Hashanah Day 1', 'Haftarah Rosh Hashanah Day 1 (Alt: Nehemiah 7:72)',
    'Haftarah Rosh Hashanah Day 2', 'Haftarah: Haftarh Rosh Hashanah Day 2 (Alt: Isaiah 55:6)'],
  around: ["Va'etchanan 25-Jul-2026", 'Eikev 1-Aug-2026', "R'eh 8-Aug-2026", 'Rosh Chodesh Elul 13-Aug-2026/14-Aug-2026', 'Shoftim 15-Aug-2026',
    'Ki Teitzei 22-Aug-2026', 'Ki Tavo 29-Aug-2026', 'Nitzavim+Vayeilech 5-Sep-2026', 'Rosh Hashanah 12-Sep-2026/13-Sep-2026', 'Fast of Gedalia 14-Sep-2026',
    "Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026', "V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026", 'Sukkot 26-Sep-2026 > 1-Oct-2026'], at: 8 };
// b152-2-picker.png: B'reisheet to Mikeitz 2026
const TOLDOT: Row = { offset: 0, range: RANGE0, iso: '2026-11-14', label: "Tol'dot", cycle: 3,
  shown: [["Torah readings (Tol'dot)", 'Shabbat Triennial year 3', 'Shabbat afternoon (Vayeitzei)', 'Weekday'], ["Haftarah readings (Tol'dot)", 'Haftarah']],
  around: ["B'reisheet 10-Oct-2026", 'Rosh Chodesh Heshvan 11-Oct-2026/12-Oct-2026', 'Noach 17-Oct-2026', "Lech L'cha 24-Oct-2026", 'Vayeira 31-Oct-2026',
    'Chayei Sarah 7-Nov-2026', 'Rosh Chodesh Kislev 10-Nov-2026/11-Nov-2026', "Tol'dot 14-Nov-2026", 'Vayeitzei 21-Nov-2026', 'Vayishlach 28-Nov-2026',
    'Vayeishev 5-Dec-2026', 'Chanukah 5-Dec-2026 > 12-Dec-2026', 'Rosh Chodesh Tevet 10-Dec-2026/11-Dec-2026', 'Mikeitz 12-Dec-2026'], at: 7 };
// b152-3-picker.png: Vayeitzei 2025 to B'shalach 2026
const VAYCHI: Row = { offset: 0, range: RANGE0, iso: '2026-01-03', label: 'Vaychi', cycle: 1,
  shown: [['Torah readings (Vaychi)', 'Shabbat Triennial year 1', "Shabbat afternoon (Sh'mot)", 'Weekday'], ['Haftarah readings (Vaychi)', 'Haftarah']],
  around: ['Vayeitzei 29-Nov-2025', 'Vayishlach 6-Dec-2025', 'Vayeishev 13-Dec-2025', 'Chanukah 15-Dec-2025 > 22-Dec-2025', 'Mikeitz 20-Dec-2025',
    'Vayigash 27-Dec-2025', 'Fast of Tevet 30-Dec-2025', 'Vaychi 3-Jan-2026', "Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026",
    'Rosh Chodesh Shevat 19-Jan-2026', 'Bo 24-Jan-2026', "B'shalach 31-Jan-2026"], at: 7 };
// b152-4-picker.png: "+ year" 8 times, T'rumah to Rosh Chodesh Nisan 2035 (the data's "Most Ashkenzim" as written)
const VAYAKHEL: Row = { offset: 8, range: RANGE_P8, iso: '2035-03-03', label: 'Vayakhel', cycle: 0,
  shown: [['Torah readings (Vayakhel)', 'Shabbat', "Shabbat afternoon (P'kudei)", 'Weekday'],
    ['Haftarah readings (Vayakhel)', 'Haftarah: Most Ashkenzim', 'Haftarah: Sephardim and Chabad']],
  around: ["T'rumah 10-Feb-2035", "T'tzaveh 17-Feb-2035", 'Ki Tissa 24-Feb-2035', 'Vayakhel 3-Mar-2035', "P'kudei 10-Mar-2035",
    'Rosh Chodesh Adar II 11-Mar-2035/12-Mar-2035', 'Vayikra 17-Mar-2035', 'Fast of Esther 22-Mar-2035', 'Tzav 24-Mar-2035', 'Purim 25-Mar-2035',
    "Sh'mini 31-Mar-2035", 'Tazria 7-Apr-2035', 'Rosh Chodesh Nisan 10-Apr-2035'], at: 3 };
const ROWS = [ROSH, TOLDOT, VAYCHI, VAYAKHEL];

/** A line to sing instead: of the same row on another cycle, or of another row. */
type Other = { text: string; cycle?: Cycle; iso?: string; label?: string };
type Case = { k: string; f: string; bytes: number; last: number; ends: number; sha: string; tabs: string[]; labels: string[]; top: string[];
  details: string[]; row: Row; text: string; neighbours: Other[] };
const SEVEN = ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir'];
const RULE = '---------------------';
const det = (head: string, ranges: string[], names = ['Kohen', 'Levi', 'Shlishi', 'Revii', 'Chamishi', 'Shishi', 'Shvii', 'Maftir']) =>
  [head, 'Torah', RULE, ...ranges.map((r, i) => `${names[i]}: ${r}`)];
const tabs = (rs: string[], keys = ['KOHEN', 'LEVI', 'SHLISHI', 'REVII', 'CHAMISHI', 'SHISHI', 'SHVII', 'MAFTIR']) => rs.map((r, i) => `${keys[i]}=${r}`);
const top = (book: string, rs: string[]) => rs.map((r) => { const [a, b] = r.replace(/^[A-Z]+/, '').split('-'); return `${book}. ${a}-${b}`; });
// the Rosh Hashanah Details pane heads with the line alone (b152-1-picker.png), no "Rosh Hashanah: "; six tabs (b152-1-top.png)
const RH_NAMES = ['Kohen', 'Levi', 'Shlishi', 'Revii', 'Chamishi', 'Maftir'];
const RH_KEYS = ['KOHEN', 'LEVI', 'SHLISHI', 'REVII', 'CHAMISHI', 'MAFTIR'];
const RH_LABELS = ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Maftir'];
const RHR_R = ['GEN1:1-1:8', 'GEN1:9-1:13', 'GEN1:14-1:19', 'GEN1:20-1:25', 'GEN1:26-2:3', 'NUM29:1-29:6'];
const TOLDOT_R = ['GEN27:28-27:30', 'GEN27:31-27:33', 'GEN27:34-27:37', 'GEN27:38-27:40', 'GEN27:41-27:46', 'GEN28:1-28:4', 'GEN28:5-28:9', 'GEN28:7-28:9'];
const VAYCHI_R = ['GEN47:28-47:31', 'GEN48:1-48:3', 'GEN48:4-48:9', 'GEN48:10-48:13', 'GEN48:14-48:16', 'GEN48:17-48:19', 'GEN48:20-48:22', 'GEN48:20-48:22'];
const VAYAKHEL_R = ['EXO35:1-35:20', 'EXO35:21-35:29', 'EXO35:30-36:7', 'EXO36:8-36:19', 'EXO36:20-37:16', 'EXO37:17-37:29', 'EXO38:1-38:20', 'EXO38:18-38:20'];
const CASES: Case[] = [
  { k: '1-rosh-hashanah-reform-standard', f: 'b152-1-rosh-hashanah-reform-standard-cm.txt', bytes: 83025, last: 2132, ends: 40,
    sha: '5ed4f29e3c77c4dbc9ce2f8095c50ebfdaccd2e2cf66c7d04513d3fd682ddd62', tabs: tabs(RHR_R, RH_KEYS), labels: RH_LABELS,
    top: [...top('Gen', RHR_R.slice(0, 5)), ...top('Num', RHR_R.slice(5))], details: det(RHR, RHR_R, RH_NAMES), row: ROSH, text: RHR,
    neighbours: [{ text: RHR_HI }, { text: 'Shabbat Rosh Hashanah Day 1-Standard Melody' }, { text: 'Rosh Hashanah Day 2-Standard Melody' }] },
  { k: '2-toldot-triennial-3', f: 'b152-2-toldot-triennial-3-cm.txt', bytes: 72742, last: 1881, ends: 31,
    sha: '2d682043ea71104451133191d985b79f3c1d525b41b648da3d649ce881b8d04a', tabs: tabs(TOLDOT_R), labels: SEVEN, top: top('Gen', TOLDOT_R),
    details: det("Tol'dot: Shabbat Triennial year 3", TOLDOT_R), row: TOLDOT, text: 'Shabbat Triennial year 3',
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 3', iso: '2026-11-07', label: 'Chayei Sarah' }, { text: 'Shabbat Triennial year 3', iso: '2026-11-21', label: 'Vayeitzei' }] },
  { k: '3-vaychi-triennial-1', f: 'b152-3-vaychi-triennial-1-cm.txt', bytes: 74193, last: 1912, ends: 29,
    sha: '7abfde7a80ad36857dff789e1890076c54a442fd86b9bfbf4204bb4245a37ef3', tabs: tabs(VAYCHI_R), labels: SEVEN, top: top('Gen', VAYCHI_R),
    details: det('Vaychi: Shabbat Triennial year 1', VAYCHI_R), row: VAYCHI, text: 'Shabbat Triennial year 1',
    neighbours: [{ text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 1', iso: '2025-12-27', label: 'Vayigash' }] },
  { k: '4-vayakhel-2035', f: 'b152-4-vayakhel-2035-cm.txt', bytes: 271594, last: 6965, ends: 125,
    sha: 'd39be19ced72c7b135fb21cfb902bf2a0aa5cea75811371e98c2a20efea834a6', tabs: tabs(VAYAKHEL_R), labels: SEVEN, top: top('Exo', VAYAKHEL_R),
    details: det('Vayakhel: Shabbat', VAYAKHEL_R), row: VAYAKHEL, text: 'Shabbat',
    neighbours: [{ text: "Shabbat afternoon (P'kudei)" }, { text: 'Shabbat Shekalim', iso: '2035-03-10', label: "P'kudei" }, { text: 'Shabbat', iso: '2035-02-24', label: 'Ki Tissa' }] },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case, cat: SedrotReading[] = sedrot) => line(c.row.iso, c.row.label, c.text, c.row.cycle, 'diaspora', cat);
const otherOf = (c: Case, n: Other) => line(n.iso ?? c.row.iso, n.label ?? c.row.label, n.text, n.cycle ?? c.row.cycle);
const rangeOn = (day: string, o: number) => pickerRange(absFromIso(day), o, 'diaspora');
const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const rowsIn = (day: string, o: number) => { const r = rangeOn(day, o); return pickerRows(r.from, r.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`); };
const groupsOf = (row: Row, cy: Cycle = row.cycle) => rowOf(row.iso, row.label, cy).groups.map((g) => [g.title, ...g.items.map((i) => i.label)]);
const linesOn = (row: Row, cy: Cycle) => rowOf(row.iso, row.label, cy).groups[0].items.map((i) => i.label);
/** The catalogue as parsed with R-MAFTIR-SPECIAL-DAY off (attachMaftirs runs in parseSedrot). */
const withoutRule = () => { MAFTIR_SPECIAL_DAY.on = false; try { return parseSedrot(SEDROT_XML); } finally { MAFTIR_SPECIAL_DAY.on = true; } };

describe('b152: phase 2, four readings whole in Common Melody', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last})`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k} opens the tabs its Details and tab row show, from a row whose groups list the lines its picker shot shows`, () => {
      if (c.row.shown) expect(groupsOf(c.row)).toEqual(c.row.shown);
      if (c.row.scrolled) {
        const flat = groupsOf(c.row).flat(), i = flat.indexOf(c.row.scrolled[0]);
        expect(i).toBeGreaterThan(0);
        expect(flat.slice(i, i + c.row.scrolled.length)).toEqual(c.row.scrolled);
      }
      const o = optOf(c);
      expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).toEqual(c.tabs);
      expect(tabParts(o).map((t) => t.label)).toEqual(c.labels);
      expect(tabParts(o).map((t) => tabLabel(t.range))).toEqual(c.top);
      const { reading, it: item } = itemOf(c.row.iso, c.row.label, c.text, c.row.cycle);
      expect(detailsText(reading, item).split('\n')).toEqual(c.details);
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
  it('positive control: the four goldens are four different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('R-MAFTIR-SPECIAL-DAY red/green: off, item 1 opens five tabs, no Maftir in Details, and sings the door\'s first 1828 marks then ends (0..1827, 71,162 B)', () => {
    const c = caseOf('1-rosh-hashanah-reform-standard'), g = golden(c.f), off = withoutRule();
    const o = optOf(c, off);
    expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).toEqual(c.tabs.slice(0, 5));
    const { reading, it: item } = itemOf(c.row.iso, c.row.label, c.text, c.row.cycle, 'diaspora', off);
    expect(detailsText(reading, item).split('\n')).toEqual(c.details.slice(0, -1));
    const call = play(o), m = splitMarks(call).marks;
    expect([markNo(m[0]), markNo(m[m.length - 1]), call.length]).toEqual([0, 1827, 71162]);
    // the reference's arithmetic: its string up to mark 1828 is 71,156 characters, and ours is that plus the ending "  [JH]"
    const cut = g.indexOf('[:index mark 1828]');
    expect(cut).toBe(71156);
    expect(call).toBe(`${g.slice(0, cut)}  [JH]`);
    expect(report(call, g)).not.toBe('byte-identical');
    // on: byte for byte (the BYTE GATE above), and the Holiday Melody twin keeps the Maftir it had either way
    expect(tabParts(line(c.row.iso, c.row.label, RHR_HI, 0, 'diaspora', off)).map((t) => t.raw).at(-1)).toBe('NUM29:1-29:6');
    expect(tabParts(optOf(c)).map((t) => t.raw).at(-1)).toBe('NUM29:1-29:6');
  });
  it('R-MAFTIR-SPECIAL-DAY over the whole data: it gives this one option its Maftir and changes no other', () => {
    const snap = (cat: SedrotReading[]) => cat.flatMap((r) => r.options.map((o) => `${r.name} | ${o.name} | ${o.maftir?.part.raw ?? '-'}`));
    const on = snap(sedrot), off = snap(withoutRule());
    expect(on.length).toBe(off.length);
    expect(on.filter((x, i) => x !== off[i])).toEqual([`Rosh Hashanah | ${RHR} | NUM29:1-29:6`]);
    // the two Sh'mini Atzeret options R-MAFTIR-CYCLE4 was written for still have none (b60, b65-6a/6b)
    const sa = sedrot.find((r) => r.name === "Sh'mini Atzeret")!;
    for (const n of ['Shabbat - Diaspora', 'Israel (Simchat Torah)']) expect(sa.options.find((o) => o.name === n)!.maftir, n).toBeNull();
  });
  it('the ranges and rows each pick was made in, on capture day 2026-12-15 (pinned, not the clock)', () => {
    for (const row of ROWS) {
      expect(lab(rangeOn(DAY, row.offset)), `${row.label} at ${row.offset}`).toBe(row.range);
      const rs = rowsIn(DAY, row.offset), i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} ${row.iso}`).toEqual(row.around);
    }
    // red: the neighbouring offsets are other ranges (range4.png equals range8-ref.png; the 7-press header differs); the day
    // before shows another default range; Vayakhel 2035 is outside the default range
    for (const other of [-1, 1]) expect(lab(rangeOn(DAY, other)), `offset ${other}`).not.toBe(RANGE0);
    for (const other of [7, 9]) expect(lab(rangeOn(DAY, other)), `offset ${other}`).not.toBe(RANGE_P8);
    expect(lab(rangeOn('2026-12-14', 0))).toBe('24-Nov.-2025..3-Jan.-2028');
    expect(rowsIn(DAY, 0)).not.toContain('Vayakhel 3-Mar-2035');
  });
  it('the cycle dropdown: each Triennial item\'s line exists only with its own year', () => {
    for (const [row, text] of [[TOLDOT, 'Shabbat Triennial year 3'], [VAYCHI, 'Shabbat Triennial year 1']] as const) {
      expect(linesOn(row, row.cycle)).toContain(text);
      for (const cy of ([0, 1, 2, 3] as const).filter((x) => x !== row.cycle)) expect(linesOn(row, cy), `${row.label} cycle ${cy}`).not.toContain(text);
    }
  });
  it('picker (plus8-after-row-selected.png): "+ year" 8 times with Rosh Hashanah 12-Sep-2026 selected gives 27-Aug.-2033..6-Oct.-2035 and Ha\'azinu 16-Sep-2034; from a fresh picker 26-Nov.-2033..5-Jan.-2036', () => {
    // the dialog's ±year (SelectReading.tsx year()): stepYear from the selected row, then the new list selects initialRow
    // around stepYear's `select`; the next press follows that row
    const press8 = (start: PickerRow) => {
      let centre = absFromIso(DAY), row: PickerRow = start;
      for (let k = 0; k < 8; k++) {
        const s = stepYear(centre, row, 1, 'diaspora');
        centre = s.centre;
        const r = rangeAround(centre), rows = pickerRows(r.from, r.to, 'diaspora', 'all');
        row = rows[initialRow(rows, s.select)];
      }
      const r = rangeAround(centre);
      return { range: lab(r), row: `${row.label} ${row.dates}`, rows: pickerRows(r.from, r.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`) };
    };
    const r0 = rangeAround(absFromIso(DAY)), rows0 = pickerRows(r0.from, r0.to, 'diaspora', 'all');
    const rh = rows0.find((x) => `${x.label} ${x.dates}` === 'Rosh Hashanah 12-Sep-2026/13-Sep-2026')!;
    const got = press8(rh);
    expect([got.range, got.row]).toEqual(['27-Aug.-2033..6-Oct.-2035', "Ha'azinu 16-Sep-2034"]);
    const around = ['Ki Teitzei 26-Aug-2034', 'Ki Tavo 2-Sep-2034', 'Nitzavim+Vayeilech 9-Sep-2034', 'Rosh Hashanah 14-Sep-2034/15-Sep-2034',
      "Ha'azinu 16-Sep-2034", 'Fast of Gedalia 17-Sep-2034', "V'zot Hab'rachah Mon,Thu+Shab from 18-Sep-2034", 'Yom Kippur 23-Sep-2034',
      'Sukkot 28-Sep-2034 > 3-Oct-2034', 'Hoshana Rabbah 4-Oct-2034', "Sh'mini Atzeret 5-Oct-2034", 'Simchat Torah 6-Oct-2034', "B'reisheet 7-Oct-2034"];
    const i = got.rows.indexOf(around[0]);
    expect(got.rows.slice(i, i + around.length)).toEqual(around);
    const HZ = 'Between Rosh Hashanah and Yom Kippur';
    expect(groupsOf({ offset: 0, range: '', iso: '2034-09-16', label: "Ha'azinu", cycle: 0, around: [], at: 0 })).toEqual([
      ["Torah readings (Ha'azinu)", 'Shabbat', "Shabbat afternoon (V'zot Hab'brachah)", 'Weekday - Ashkenazim', 'Weekday - Sephardim'],
      ["Haftarah readings (Ha'azinu)", `Haftarah: Most Ashkenazim :${HZ}`, `Haftarah: Sephardim and Chabad:${HZ}`, `Haftarah: Ashkenazim per Etz Hayim:${HZ}`,
        `Haftarah: Ashkenazim per Hertz:${HZ}`]]);
    const hz = itemOf('2034-09-16', "Ha'azinu", 'Shabbat');
    expect(detailsText(hz.reading, hz.it).split('\n')).toEqual(det("Ha'azinu: Shabbat",
      ['DEU32:1-32:6', 'DEU32:7-32:12', 'DEU32:13-32:18', 'DEU32:19-32:28', 'DEU32:29-32:39', 'DEU32:40-32:43', 'DEU32:44-32:52', 'DEU32:48-32:52']));
    // red: from a fresh picker (the list's own opening row) the same 8 presses give item 4's range, not this one
    expect(lab(rangeOn(DAY, 8))).toBe(RANGE_P8);
    const fresh = press8(rows0[initialRow(rows0, absFromIso(DAY))]);
    expect(fresh.range).toBe(RANGE_P8);
    // the selected row decides it: Ha'azinu 19-Sep-2026 lands there too, Tol'dot 14-Nov-2026 does not
    expect(press8(rows0.find((x) => x.label === "Ha'azinu")!).range).toBe('27-Aug.-2033..6-Oct.-2035');
    expect(press8(rows0.find((x) => x.label === "Tol'dot")!).range).not.toBe('27-Aug.-2033..6-Oct.-2035');
  });
  it('red: a golden against another melody, a neighbour line (another cycle year or Annual, the row before or after, the other Reform Svc 2 line, Day 1 or Day 2) is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), g = golden(c.f);
      for (const other of [SPIRO, BINDER]) {
        const s = styleOf(o, other);
        expect(s.name.trim(), c.k).toBe(other);
        expect(play(o, s) === g, `${c.k} in ${other}`).toBe(false);
      }
      for (const n of c.neighbours) expect(play(otherOf(c, n)) === g, `${c.k} vs ${JSON.stringify(n)}`).toBe(false);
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
