// THE b153 GATE (reference batch 153, reference #53217, 2026-12-15: tt-handoff/shots/b153/README.txt, SHA256SUMS verified (38 files);
// copies in tests/fixtures/golden/b153-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in
// "Ashkenazic - Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is
// Verified in Common Melody too. TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab
// ticked, toolbar Play from the first tab's w1 to the end, one speak call each. All readings, Diaspora, the default range
// 25-Nov.-2025..4-Jan.-2028 (item 2: In Israel, "- year" 4 times from a fresh picker, 11-Dec.-2021..20-Jan.-2024; range2.png
// pixel-equal to range4-ref.png). CAPTURE DAY 2026-12-15 (pinned, not the clock). Triennial items: the row selected first,
// then the cycle dropdown. Each is opened from the picker row and line *-picker.png shows (rowOptions, Details = our tabs,
// *-top.png = the tab row).
//   1  Tzav 28-Mar-2026 (Triennial year 1) "Shabbat Triennial year 1" (Lev 6:1-7:10, Shvii = Maftir 7:7-10)   74,284 B  marks 0..1913
//   2  In Israel: Masei 30-Jul-2022 "Weekday (Chabad)" (Num 33:1-3, 33:4-49, 33:50-53)                         69,791 B  marks 0..1801
//   3  Ki Teitzei 22-Aug-2026 (Triennial year 2) "Shabbat Triennial year 2" (Deu 23:8-24:13, Shvii = Maftir 24:10-13)
//                                                                                                             75,126 B  marks 0..1942
//   4  Chayei Sarah 7-Nov-2026 "Haftarah" (1Ki 1:1-31)                                                        71,242 B  marks 0..1837
//   5  D'varim 18-Jul-2026 (Triennial year 2) "Shabbat Triennial year 2" (Deu 2:2-30, Maftir 2:28-30)         75,870 B  marks 0..1969
// Results: docs/OBSERVED.md "reference batch 153".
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
/** A picker shot: the location and range offset, the row and its cycle, its lines, and the left list's rows (`around`, the
 *  row at `at`; book headers left out). */
type Row = { loc: Locale; offset: number; range: string; iso: string; label: string; cycle: Cycle; shown: string[][]; around: string[]; at: number };
// b153-1-picker.png: Ki Tissa to B'har+B'chukotai 2026 (the rows b151-2-picker.png showed)
const TZAV: Row = { loc: 'diaspora', offset: 0, range: RANGE0, iso: '2026-03-28', label: 'Tzav', cycle: 1,
  shown: [['Torah readings (Tzav)', 'Shabbat Triennial year 1', "Shabbat afternoon (Sh'mini)", 'Weekday'],
    ['Haftarah readings (Tzav)', 'Haftarah: Shabbat HaGadol']],
  around: ['Ki Tissa 7-Mar-2026', "Vayakhel+P'kudei 14-Mar-2026", 'Rosh Chodesh Nisan 19-Mar-2026', 'Vayikra 21-Mar-2026', 'Tzav 28-Mar-2026',
    'Pesach 2-Apr-2026 > 9-Apr-2026', "Sh'mini 11-Apr-2026", 'Rosh Chodesh Iyyar 17-Apr-2026/18-Apr-2026', "Tazria+M'tzora 18-Apr-2026",
    "Acharei+K'doshim 25-Apr-2026", 'Emor 2-May-2026', "B'har+B'chukotai 9-May-2026"], at: 4 };
// b153-2-picker.png: In Israel, -4 years, Annual, Sh'lach to Va'etchanan 2022 (Mattot and Masei apart in Israel)
const MASEI: Row = { loc: 'israel', offset: -4, range: RANGE_M4, iso: '2022-07-30', label: 'Masei', cycle: 0,
  shown: [['Torah readings (Masei)', 'Shabbat', "Shabbat afternoon (D'varim)", 'Weekday', 'Weekday (Chabad)'],
    ['Haftarah readings (Masei)', 'Haftarah: Most Ashkenazim', 'Haftarah: Sephardim and Chabad']],
  around: ["Sh'lach 18-Jun-2022", 'Korach 25-Jun-2022', 'Rosh Chodesh Tammuz 29-Jun-2022/30-Jun-2022', 'Chukkat 2-Jul-2022', 'Balak 9-Jul-2022',
    'Pinchas 16-Jul-2022', 'Fast of Tammuz 17-Jul-2022', 'Mattot 23-Jul-2022', 'Rosh Chodesh Av 29-Jul-2022', 'Masei 30-Jul-2022',
    "D'varim 6-Aug-2022", "Tisha B'Av 7-Aug-2022", "Va'etchanan 13-Aug-2022"], at: 9 };
// b153-3-picker.png: Va'etchanan to Sukkot 2026
const ELUL26 = ["Va'etchanan 25-Jul-2026", 'Eikev 1-Aug-2026', "R'eh 8-Aug-2026", 'Rosh Chodesh Elul 13-Aug-2026/14-Aug-2026', 'Shoftim 15-Aug-2026',
  'Ki Teitzei 22-Aug-2026', 'Ki Tavo 29-Aug-2026', 'Nitzavim+Vayeilech 5-Sep-2026', 'Rosh Hashanah 12-Sep-2026/13-Sep-2026', 'Fast of Gedalia 14-Sep-2026',
  "Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026', "V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026", 'Sukkot 26-Sep-2026 > 1-Oct-2026'];
const KI_TEITZEI: Row = { loc: 'diaspora', offset: 0, range: RANGE0, iso: '2026-08-22', label: 'Ki Teitzei', cycle: 2,
  shown: [['Torah readings (Ki Teitzei)', 'Shabbat Triennial year 2', 'Shabbat afternoon (Ki Tavo)', 'Weekday'],
    ['Haftarah readings (Ki Teitzei)', 'Haftarah', "Haftarah for 14th of Elul (with R'eh Haftarah - some congregations)"]],
  around: ELUL26, at: 5 };
// b153-4-picker.png: V'zot Hab'rachah to Tol'dot 2026 (the rows b151-1-picker.png showed)
const CHAYEI: Row = { loc: 'diaspora', offset: 0, range: RANGE0, iso: '2026-11-07', label: 'Chayei Sarah', cycle: 0,
  shown: [['Torah readings (Chayei Sarah)', 'Shabbat', "Shabbat afternoon (Tol'dot)", 'Weekday'], ['Haftarah readings (Chayei Sarah)', 'Haftarah']],
  around: ["V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026", 'Sukkot 26-Sep-2026 > 1-Oct-2026', 'Hoshana Rabbah 2-Oct-2026', "Sh'mini Atzeret 3-Oct-2026",
    'Simchat Torah 4-Oct-2026', "B'reisheet 10-Oct-2026", 'Rosh Chodesh Heshvan 11-Oct-2026/12-Oct-2026', 'Noach 17-Oct-2026', "Lech L'cha 24-Oct-2026",
    'Vayeira 31-Oct-2026', 'Chayei Sarah 7-Nov-2026', 'Rosh Chodesh Kislev 10-Nov-2026/11-Nov-2026', "Tol'dot 14-Nov-2026"], at: 10 };
// b153-5-picker.png: D'varim to Ha'azinu 2026 (D'varim the first row under its book header)
const DVARIM: Row = { loc: 'diaspora', offset: 0, range: RANGE0, iso: '2026-07-18', label: "D'varim", cycle: 2,
  shown: [["Torah readings (D'varim)", 'Shabbat Triennial year 2', "Shabbat afternoon (Va'etchanan)", 'Weekday'],
    ["Haftarah readings (D'varim)", 'Haftarah - Eichah Melody', 'Haftarah - Standard melody']],
  around: ["D'varim 18-Jul-2026", "Tisha B'Av 23-Jul-2026", ...ELUL26.slice(0, 11)], at: 0 };
const ROWS = [TZAV, MASEI, KI_TEITZEI, CHAYEI, DVARIM];

/** A line to sing instead: of the same row on another cycle, or of another row. */
type Other = { text: string; cycle?: Cycle; iso?: string; label?: string };
type Case = { k: string; f: string; bytes: number; last: number; ends: number; sha: string; tabs: string[]; labels: string[]; top: string[];
  details: string[]; type: 'Torah' | 'Haftarah'; row: Row; text: string;
  /** neighbour lines that sing another string (red) */
  neighbours: Other[];
  /** lines of the same row on other cycle years that sing the same string (pinned equal) */
  same?: Other[] };
const SEVEN = ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir'];
const RULE = '---------------------';
const det = (head: string, ranges: string[], names = ['Kohen', 'Levi', 'Shlishi', 'Revii', 'Chamishi', 'Shishi', 'Shvii', 'Maftir']) =>
  [head, 'Torah', RULE, ...ranges.map((r, i) => `${names[i]}: ${r}`)];
const tabs = (rs: string[], keys = ['KOHEN', 'LEVI', 'SHLISHI', 'REVII', 'CHAMISHI', 'SHISHI', 'SHVII', 'MAFTIR']) => rs.map((r, i) => `${keys[i]}=${r}`);
const top = (book: string, rs: string[]) => rs.map((r) => { const [a, b] = r.replace(/^[A-Z0-9]{3}/, '').split('-'); return `${book}. ${a}-${b}`; });
const TZAV_R = ['LEV6:1-6:3', 'LEV6:4-6:6', 'LEV6:7-6:11', 'LEV6:12-6:16', 'LEV6:17-6:23', 'LEV7:1-7:6', 'LEV7:7-7:10', 'LEV7:7-7:10'];
const MASEI_R = ['NUM33:1-33:3', 'NUM33:4-33:49', 'NUM33:50-33:53'];
const KI_TEITZEI_R = ['DEU23:8-23:12', 'DEU23:13-23:15', 'DEU23:16-23:19', 'DEU23:20-23:24', 'DEU23:25-24:4', 'DEU24:5-24:9', 'DEU24:10-24:13', 'DEU24:10-24:13'];
const DVARIM_R = ['DEU2:2-2:5', 'DEU2:6-2:12', 'DEU2:13-2:16', 'DEU2:17-2:19', 'DEU2:20-2:22', 'DEU2:23-2:25', 'DEU2:26-2:30', 'DEU2:28-2:30'];
const CASES: Case[] = [
  { k: '1-tzav-triennial-1', f: 'b153-1-tzav-triennial-1-cm.txt', bytes: 74284, last: 1913, ends: 37,
    sha: 'b5b3ec89e34294370456498241a9b88e8459089b15810a6b78c049c06aefd302', tabs: tabs(TZAV_R), labels: SEVEN, top: top('Lev', TZAV_R),
    details: det('Tzav: Shabbat Triennial year 1', TZAV_R), type: 'Torah', row: TZAV, text: 'Shabbat Triennial year 1',
    neighbours: [{ text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 1', iso: '2026-03-21', label: 'Vayikra' }] },
  { k: '2-masei-2022-weekday-chabad-israel', f: 'b153-2-masei-2022-weekday-chabad-israel-cm.txt', bytes: 69791, last: 1801, ends: 53,
    sha: 'ea48c2cb2f9d6d79550947a6d3063dcfee879b1f8a67e5bee35dc0eb0b5ed830', tabs: tabs(MASEI_R), labels: SEVEN.slice(0, 3), top: top('Num', MASEI_R),
    details: det('Masei: Weekday (Chabad)', MASEI_R), type: 'Torah', row: MASEI, text: 'Weekday (Chabad)',
    neighbours: [{ text: 'Weekday' }, { text: "Shabbat afternoon (D'varim)" }, { text: 'Weekday', iso: '2022-07-23', label: 'Mattot' }],
    same: [{ text: 'Weekday (Chabad)', cycle: 1 }, { text: 'Weekday (Chabad)', cycle: 2 }, { text: 'Weekday (Chabad)', cycle: 3 }] },
  { k: '3-ki-teitzei-triennial-2', f: 'b153-3-ki-teitzei-triennial-2-cm.txt', bytes: 75126, last: 1942, ends: 36,
    sha: '821dae2bd5ba809e6746c2b1af893c414149ac8f0b193c8f595fce851e7e16f1', tabs: tabs(KI_TEITZEI_R), labels: SEVEN, top: top('Deu', KI_TEITZEI_R),
    details: det('Ki Teitzei: Shabbat Triennial year 2', KI_TEITZEI_R), type: 'Torah', row: KI_TEITZEI, text: 'Shabbat Triennial year 2',
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 2', iso: '2026-08-15', label: 'Shoftim' }, { text: 'Shabbat Triennial year 2', iso: '2026-08-29', label: 'Ki Tavo' }] },
  { k: '4-chayei-sarah-haftarah', f: 'b153-4-chayei-sarah-haftarah-cm.txt', bytes: 71242, last: 1837, ends: 31,
    sha: '1a11f0413aec9844c49fd1d76ec57d7a2548907b2752380a9bd5f7fea7b908fb', tabs: ['R1=1KI1:1-1:31'], labels: ['Section 1'], top: ['1Ki. 1:1-1:31'],
    details: ['Chayei Sarah: Haftarah', 'Haftarah', RULE, 'Reading section 1: 1KI1:1-1:31'], type: 'Haftarah', row: CHAYEI, text: 'Haftarah',
    neighbours: [{ text: 'Haftarah', iso: '2026-10-24', label: "Lech L'cha" }, { text: 'Haftarah', iso: '2026-11-14', label: "Tol'dot" }],
    same: [{ text: 'Haftarah', cycle: 1 }, { text: 'Haftarah', cycle: 2 }, { text: 'Haftarah', cycle: 3 }] },
  { k: '5-dvarim-triennial-2', f: 'b153-5-dvarim-triennial-2-cm.txt', bytes: 75870, last: 1969, ends: 32,
    sha: '88dc84662706341a7d5433afe9a219c08a62dda21784b52cb89f249d5cc42e5f', tabs: tabs(DVARIM_R), labels: SEVEN, top: top('Deu', DVARIM_R),
    details: det("D'varim: Shabbat Triennial year 2", DVARIM_R), type: 'Torah', row: DVARIM, text: 'Shabbat Triennial year 2',
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 2', iso: '2026-07-25', label: "Va'etchanan" }] },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => line(c.row.iso, c.row.label, c.text, c.row.cycle, c.row.loc);
const otherOf = (c: Case, n: Other) => line(n.iso ?? c.row.iso, n.label ?? c.row.label, n.text, n.cycle ?? c.row.cycle, c.row.loc);
const rangeOn = (day: string, o: number, loc: Locale) => pickerRange(absFromIso(day), o, loc);
const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const rowsIn = (day: string, o: number, loc: Locale) => {
  const r = rangeOn(day, o, loc);
  return pickerRows(r.from, r.to, loc, 'all').map((x) => `${x.label} ${x.dates}`);
};
const groupsOf = (row: Row, cy: Cycle = row.cycle) => rowOf(row.iso, row.label, cy, row.loc).groups.map((g) => [g.title, ...g.items.map((i) => i.label)]);
const linesOn = (row: Row, cy: Cycle) => rowOf(row.iso, row.label, cy, row.loc).groups[0].items.map((i) => i.label);

describe('b153: phase 2, five readings whole in Common Melody', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last})`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k} opens the tabs its Details and tab row show, from a row whose groups list the lines its picker shot shows`, () => {
      expect(groupsOf(c.row)).toEqual(c.row.shown);
      const o = optOf(c);
      expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).toEqual(c.tabs);
      expect(tabParts(o).map((t) => t.label)).toEqual(c.labels);
      expect(tabParts(o).map((t) => tabLabel(t.range))).toEqual(c.top);
      const { reading, it: item } = itemOf(c.row.iso, c.row.label, c.text, c.row.cycle, c.row.loc);
      expect(detailsText(reading, item).split('\n')).toEqual(c.details);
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
  it('positive control: the five goldens are five different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('the ranges and rows each pick was made in, on capture day 2026-12-15 (pinned, not the clock)', () => {
    for (const row of ROWS) {
      expect(lab(rangeOn(DAY, row.offset, row.loc)), `${row.label} at ${row.offset} ${row.loc}`).toBe(row.range);
      const rs = rowsIn(DAY, row.offset, row.loc), i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} ${row.iso}`).toEqual(row.around);
    }
    // red: the neighbouring offsets are other ranges (range2.png, after 4 presses, equals range4-ref.png from a fresh picker);
    // the day before shows another default range
    for (const other of [-1, 1]) expect(lab(rangeOn(DAY, other, 'diaspora')), `offset ${other}`).not.toBe(RANGE0);
    for (const other of [-3, -5]) expect(lab(rangeOn(DAY, other, 'israel')), `offset ${other}`).not.toBe(RANGE_M4);
    expect(lab(rangeOn('2026-12-14', 0, 'diaspora'))).toBe('24-Nov.-2025..3-Jan.-2028');
    // red: item 2's row is outside the default range (the year steps were needed), and only In Israel is Masei a row of its own
    expect(rowsIn(DAY, 0, 'israel')).not.toContain(MASEI.around[MASEI.at]);
    expect(rowsIn(DAY, -4, 'diaspora')).not.toContain('Masei 30-Jul-2022');
    expect(rowsIn(DAY, -4, 'diaspora')).toContain('Mattot+Masei 30-Jul-2022');
  });
  it('the cycle dropdown: each Triennial item\'s line exists only with its own year', () => {
    for (const c of CASES.filter((x) => x.row.cycle !== 0)) {
      expect(linesOn(c.row, c.row.cycle)).toContain(c.text);
      for (const cy of ([0, 1, 2, 3] as const).filter((x) => x !== c.row.cycle)) expect(linesOn(c.row, cy), `${c.k} cycle ${cy}`).not.toContain(c.text);
    }
  });
  it('pinned equal: items 2 and 4 are on every cycle year\'s list and sing the same string there; Tzav year 2 is b151-2\'s golden', () => {
    for (const c of CASES.filter((x) => x.same)) {
      for (const n of c.same!) expect(play(otherOf(c, n)) === golden(c.f), `${c.k} vs ${JSON.stringify(n)}`).toBe(true);
    }
    expect(CASES.filter((x) => x.same).map((x) => x.k)).toEqual(['2-masei-2022-weekday-chabad-israel', '4-chayei-sarah-haftarah']);
    // the year-1 golden's neighbour on the same row is a reference golden too (b151-2), and ours sings it byte for byte
    const tzav2 = otherOf(caseOf('1-tzav-triennial-1'), { text: 'Shabbat Triennial year 2', cycle: 2 });
    expect(play(tzav2)).toBe(golden('b151-2-tzav-triennial-2-cm.txt'));
  });
  it('red: a golden against another melody, a neighbour line (another cycle year or Annual, the row before or after, another line of the row) is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), g = golden(c.f);
      for (const other of [SPIRO, BINDER]) {
        const s = styleOf(o, other);
        expect(s.name.trim(), c.k).toBe(other);
        expect(play(o, s) === g, `${c.k} in ${other}`).toBe(false);
      }
      expect(c.neighbours.length, c.k).toBeGreaterThanOrEqual(2);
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
