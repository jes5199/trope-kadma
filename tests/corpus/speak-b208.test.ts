// THE b208 GATE (reference batch 208, 2026-12-22: tt-handoff/shots/b208/README.txt, SHA256SUMS verified (139 files); copies in
// tests/fixtures/golden/b208-*). The thirteenth batch of phase 3 of the verify plan (docs/verify-plan.md): seventeen Torah readings
// played whole in "Ashkenazic - Binder" (set in What you hear on the Torah list; *-style.png). TT6 6.0.422 under Wine, a fresh launch
// per capture, defaults (Accent blank), every tab ticked, toolbar Play from the first tab's w1 to the end, one speak call each (.times:
// one line each; the reference does not wait real time after Play), All Readings, Diaspora.
// CAPTURE DAY 2026-12-22, pinned, not the clock: the default range 2-Dec.-2025..11-Jan.-2028 (range-b208-N.png =
// range-ref-default-22dec.png, AE 0). Triennial items: the row selected first, then the cycle dropdown (years 1, 2 and 3; the picker
// shot shows the cycle box). Each item is opened from the picker row and line *-picker.png shows (rowOptions, Details = our tabs,
// *-top.png = the tab row).
//    1  Lech L'cha 24-Oct-2026 "Shabbat" (Gen 12:1-17:27)                                              262,321 B  marks 0..6682
//    2  the same row, "Shabbat Triennial year 2" (Gen 14:1-15:21)                                       98,040 B  marks 0..2507
//    3  the same row, "Shabbat Triennial year 3" (Gen 16:1-17:27)                                       94,674 B  marks 0..2431
//    4  Vayeira 31-Oct-2026 "Shabbat" (Gen 18:1-22:24)                                                 328,336 B  marks 0..8358
//    5  the same row, "Shabbat Triennial year 2" (Gen 19:1-20:18)                                      135,054 B  marks 0..3460
//    6  the same row, "Shabbat Triennial year 3" (Gen 21:1-22:24)                                      129,303 B  marks 0..3293
//    7  Rosh Hashanah 12-Sep-2026/13-Sep-2026 "Rosh Hashanah Day 2-Sephardim (Standard Melody)" (Gen 22 in five; Maftir
//       Num 29:1-6; a holiday line of type Torah, so the Torah list's melody)                              66,608 B  marks 0..1711
//    8  Chayei Sarah 7-Nov-2026 "Shabbat" (Gen 23:1-25:18)                                             224,324 B  marks 0..5731
//    9  the same row, "Shabbat Triennial year 1" (Gen 23:1-24:9)                                        74,283 B  marks 0..1911
//   10  the same row, "Shabbat Triennial year 2" (Gen 24:10-52)                                         99,983 B  marks 0..2572
//   11  the same row, "Shabbat Triennial year 3" (Gen 24:53-25:18)                                      66,305 B  marks 0..1705
//   12  Tol'dot 14-Nov-2026 "Shabbat" (Gen 25:19-28:9)                                                 228,416 B  marks 0..5841
//   13  the same row, "Shabbat Triennial year 1" (Gen 25:19-26:22)                                      86,264 B  marks 0..2210
//   14  the same row, "Shabbat Triennial year 2" (Gen 26:23-27:27)                                      84,313 B  marks 0..2182
//   15  the same row, "Shabbat Triennial year 3" (Gen 27:28-28:9)                                       71,442 B  marks 0..1843
//   16  Vayeitzei 21-Nov-2026 "Shabbat" (Gen 28:10-32:3)                                               314,706 B  marks 0..8041
//   17  the same row, "Shabbat Triennial year 2" (Gen 30:14-31:16)                                     105,285 B  marks 0..2709
// Results: docs/OBSERVED.md "reference batch 208".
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
import { rangeLabel as tabLabel } from '../../src/ui/AliyahTabs';
import { DEFAULT_PREFS, resolveSelection } from '../../src/ui/store';
import { playSpan, readerChant } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const BINDER = 'Ashkenazic - Binder', CM = 'Ashkenazic - Common Melody', SPIRO = 'Ashkenazic - Spiro';

/** A picker shot: the row (its location and the cycle dropdown as set), its groups (in full; the shot cuts a long line or list
 *  short), the left list's rows (`around`, the row at `at`; book headers left out) and the range offset the pick was made in. */
type Row = { iso: string; label: string; off: number; loc: Locale; cycle: Cycle; shown: string[][]; around: string[]; at: number };
/** A line to sing instead: of the same row (on another cycle year), or of another row. */
type Other = { text: string; cycle?: Cycle; iso?: string; label?: string };
type Case = { k: string; f: string; bytes: number; last: number; ends: number; sha: string; row: Row; text: string; type: 'Torah' | 'Haftarah';
  melody: string; tabs: string[]; labels: string[]; top: string[]; details: string[]; neighbours: Other[] };

function rowOf(row: { iso: string; label: string; loc: Locale }, cycle: Cycle) {
  const c = absFromIso(row.iso);
  const r = pickerRows(c - 1200, c + 400, row.loc, 'all').find((x) => x.label === row.label && x.abs === c);
  if (!r) throw new Error(`no ${row.label} row on ${row.iso} (${row.loc})`);
  const reading = sedrot.find((x) => x.name === r.reading)!;
  return { reading, groups: rowOptions(r, reading, row.loc, { cycle, annualMaftir: false }).groups };
}
function itemOf(row: Row, text: string, cycle: Cycle) {
  const r = rowOf(row, cycle), it = r.groups.flatMap((g) => g.items).find((i) => i.label === text);
  if (!it) throw new Error(`no line ${text} (${row.label} cycle ${cycle})`);
  return { reading: r.reading, it };
}
function line(row: Row, text: string, cycle: Cycle): SedrotOption {
  const { reading, it } = itemOf(row, text, cycle);
  const s = resolveSelection(sedrot, openTarget(reading, it)!);
  if (!s.ok) throw new Error(s.message);
  return s.option;
}
const styleOf = (o: SedrotOption, name = BINDER): Style => chosenStyle(styles, styleType(o.type), name)!;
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

/** CAPTURE DAY (pinned, not the clock) and the range of that day every item was picked in (offset: label), in Diaspora */
const DAY = '2026-12-22';
const RANGES: Record<number, string> = { 0: '2-Dec.-2025..11-Jan.-2028' };
const RULE = '---------------------';
const TORAH_D = ['Kohen', 'Levi', 'Shlishi', 'Revii', 'Chamishi', 'Shishi', 'Shvii', 'Maftir'];
const TORAH_K = ['KOHEN', 'LEVI', 'SHLISHI', 'REVII', 'CHAMISHI', 'SHISHI', 'SHVII', 'MAFTIR'];
const SEVEN = ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir'];
const BOOK: Record<string, string> = { GEN: 'Gen', NUM: 'Num' };
/** the tab row's ranges as the *-top.png shots show them ("Gen. 22:1-22:3", "Num. 29:1-29:6") */
const top = (rs: string[]) => rs.map((r) => { const [a, b] = r.slice(3).split('-'); return `${BOOK[r.slice(0, 3)]}. ${a}-${b}`; });

const D = { loc: 'diaspora' as Locale };
// b208-1 to 6 and 8 to 15-picker.png: Simchat Torah to Chanukah 2026 (the D'varim and B'reisheet/Genesis headers left out; as b207-15)
const OCT26N = ['Simchat Torah 4-Oct-2026', "B'reisheet 10-Oct-2026", 'Rosh Chodesh Heshvan 11-Oct-2026/12-Oct-2026', 'Noach 17-Oct-2026', "Lech L'cha 24-Oct-2026",
  'Vayeira 31-Oct-2026', 'Chayei Sarah 7-Nov-2026', 'Rosh Chodesh Kislev 10-Nov-2026/11-Nov-2026', "Tol'dot 14-Nov-2026", 'Vayeitzei 21-Nov-2026',
  'Vayishlach 28-Nov-2026', 'Vayeishev 5-Dec-2026', 'Chanukah 5-Dec-2026 > 12-Dec-2026'];
// b208-16 and 17-picker.png: Vayeira to Vaychi 2026 (the B'reisheet/Genesis and Sh'mot/Exodus headers left out)
const NOV26 = ['Vayeira 31-Oct-2026', 'Chayei Sarah 7-Nov-2026', 'Rosh Chodesh Kislev 10-Nov-2026/11-Nov-2026', "Tol'dot 14-Nov-2026", 'Vayeitzei 21-Nov-2026',
  'Vayishlach 28-Nov-2026', 'Vayeishev 5-Dec-2026', 'Chanukah 5-Dec-2026 > 12-Dec-2026', 'Rosh Chodesh Tevet 10-Dec-2026/11-Dec-2026', 'Mikeitz 12-Dec-2026',
  'Vayigash 19-Dec-2026', 'Fast of Tevet 20-Dec-2026', 'Vaychi 26-Dec-2026'];
// b208-7-picker.png: Shoftim to Simchat Torah 2026 (the D'varim/Deuteronomy header left out; as b204-12)
const SEP26 = ['Shoftim 15-Aug-2026', 'Ki Teitzei 22-Aug-2026', 'Ki Tavo 29-Aug-2026', 'Nitzavim+Vayeilech 5-Sep-2026', 'Rosh Hashanah 12-Sep-2026/13-Sep-2026',
  'Fast of Gedalia 14-Sep-2026', "Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026', "V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026", 'Sukkot 26-Sep-2026 > 1-Oct-2026',
  'Hoshana Rabbah 2-Oct-2026', "Sh'mini Atzeret 3-Oct-2026", 'Simchat Torah 4-Oct-2026'];

/** a Shabbat row as its picker shot shows it: the Torah lines (the first on the cycle set), and the haftarot */
const shab = (iso: string, label: string, cycle: Cycle, torah: string[], haf: string[], around: string[], at: number): Row => ({
  ...D, iso, label, off: 0, cycle, shown: [[`Torah readings (${label})`, ...torah], [`Haftarah readings (${label})`, ...haf]], around, at });
const T1 = 'Shabbat Triennial year 1', T2 = 'Shabbat Triennial year 2', T3 = 'Shabbat Triennial year 3';
const TN = ['Shabbat', T1, T2, T3];
const tor = (first: string, after: string) => [first, `Shabbat afternoon (${after})`, 'Weekday'];
const H = ['Haftarah'];
const VAYEIRA_H = ['Haftarah: Most Ashkenazim', 'Haftarah: Sephardim and Frankfurt a.M.'];
const VAYEITZEI_H = ['Haftarah: Most Ashkenazim (HOS12:13-14:10)', 'Haftarah: Some Ashkenazim (HOS12:13-14:10;JOE2:26-27)', 'Haftarah: Sephardim (HOS11:7-12:12)',
  'Haftarah: Chabad (HOS11:7-12:14)'];
const lechlcha = (cy: Cycle) => shab('2026-10-24', "Lech L'cha", cy, tor(TN[cy], 'Vayeira'), H, OCT26N, 4);
const vayeira = (cy: Cycle) => shab('2026-10-31', 'Vayeira', cy, tor(TN[cy], 'Chayei Sarah'), VAYEIRA_H, OCT26N, 5);
const chayei = (cy: Cycle) => shab('2026-11-07', 'Chayei Sarah', cy, tor(TN[cy], "Tol'dot"), H, OCT26N, 6);
const toldot = (cy: Cycle) => shab('2026-11-14', "Tol'dot", cy, tor(TN[cy], 'Vayeitzei'), H, OCT26N, 8);
const vayeitzei = (cy: Cycle) => shab('2026-11-21', 'Vayeitzei', cy, tor(TN[cy], 'Vayishlach'), VAYEITZEI_H, NOV26, 4);
// b208-7-picker.png: the Rosh Hashanah 2026 row, Day 1 a Shabbat (the Torah list scrolls; as b152-1); the Details head names the line
// alone, without the row
const RH26: Row = { ...D, iso: '2026-09-12', label: 'Rosh Hashanah', off: 0, cycle: 0,
  shown: [['Torah readings (Rosh Hashanah)', 'Shabbat Rosh Hashanah Day 1-Holiday Melody', 'Shabbat Rosh Hashanah Day 1-Standard Melody',
    "Rosh Hashanah-Holiday Melody (Reform Svc 2-B'reisheet)", "Rosh Hashanah-Standard Melody (Reform Svc 2-B'reisheet)", "Mincha on Shabbat - Ashkenazim (Ha'azinu)",
    "Mincha on Shabbat - Sephardim (Ha'azinu)", 'Rosh Hashanah Day 2-Holiday Melody', 'Rosh Hashanah Day 2-Standard Melody', 'Rosh Hashanah Day 2-Sephardim (Standard Melody)'],
  ['Haftarah readings (Rosh Hashanah)', 'Haftarah Rosh Hashanah Day 1', 'Haftarah Rosh Hashanah Day 1 (Alt: Nehemiah 7:72)', 'Haftarah Rosh Hashanah Day 2',
    'Haftarah: Haftarh Rosh Hashanah Day 2 (Alt: Isaiah 55:6)']], around: SEP26, at: 4 };

/** the row's other lines (all groups) on the case's cycle, and for a cycle line (a "Shabbat..." line) the same row's Torah line on
 *  each other cycle year */
const isCycleLine = (text: string) => /^Shabbat( Triennial year \d)?$|\(Shabbat [^)]*\)$/.test(text);
/** a case (every item a Torah line); `head` = the Details pane's first line where it is the line alone; `names` = [tab keys, tab
 *  labels, Details names] where the tabs are not the eight aliyot */
const mk = (k: string, f: string, row: Row, text: string, rs: string[], size: [number, number, number, string], head?: string,
  names: [string[], string[], string[]] = [TORAH_K, SEVEN, TORAH_D]): Case => ({
  k, f, bytes: size[0], last: size[1], ends: size[2], sha: size[3], row, text, type: 'Torah', melody: BINDER,
  tabs: rs.map((r, i) => `${names[0][i]}=${r}`), labels: names[1].slice(0, rs.length), top: top(rs),
  details: [head ?? `${row.label}: ${text}`, 'Torah', RULE, ...rs.map((r, i) => `${names[2][i]}: ${r}`)], neighbours: [] });
const MAFTIR6: [string[], string[], string[]] = [[...TORAH_K.slice(0, 5), 'MAFTIR'], [...SEVEN.slice(0, 5), 'Maftir'], [...TORAH_D.slice(0, 5), 'Maftir']];
const RH2_SEPH = 'Rosh Hashanah Day 2-Sephardim (Standard Melody)';
const CASES: Case[] = [
  mk('1-lech-lcha', 'b208-1-lech-lcha-shabbat-binder.txt', lechlcha(0), 'Shabbat',
    ['GEN12:1-12:13', 'GEN12:14-13:4', 'GEN13:5-13:18', 'GEN14:1-14:20', 'GEN14:21-15:6', 'GEN15:7-17:6', 'GEN17:7-17:27', 'GEN17:24-17:27'], [262321, 6682, 130, '585d90718d7150705fa5afa1456cd2c16c834edbb67f4688f17f4ed5df3d5db2']),
  mk('2-lech-lcha-tri2', 'b208-2-lech-lcha-triennial-2-binder.txt', lechlcha(2), T2,
    ['GEN14:1-14:9', 'GEN14:10-14:16', 'GEN14:17-14:20', 'GEN14:21-14:24', 'GEN15:1-15:6', 'GEN15:7-15:16', 'GEN15:17-15:21', 'GEN15:17-15:21'], [98040, 2507, 50, '9f5ca5a14bcdb50d8c9e5f555a29443c4326ea75fc7bd70f4bbf955b53c22454']),
  mk('3-lech-lcha-tri3', 'b208-3-lech-lcha-triennial-3-binder.txt', lechlcha(3), T3,
    ['GEN16:1-16:6', 'GEN16:7-16:9', 'GEN16:10-16:16', 'GEN17:1-17:6', 'GEN17:7-17:17', 'GEN17:18-17:23', 'GEN17:24-17:27', 'GEN17:24-17:27'], [94674, 2431, 47, 'd30497d2e28eacdc5b7e729705ea2e1127656fb2e3160d6fd84922fff9c2c15a']),
  mk('4-vayeira', 'b208-4-vayeira-shabbat-binder.txt', vayeira(0), 'Shabbat',
    ['GEN18:1-18:14', 'GEN18:15-18:33', 'GEN19:1-19:20', 'GEN19:21-21:4', 'GEN21:5-21:21', 'GEN21:22-21:34', 'GEN22:1-22:24', 'GEN22:20-22:24'], [328336, 8358, 152, '0c3936e9e55291e40ed7b76db826ae9250c23dd97f5b5d52db5829ec011ec45e']),
  mk('5-vayeira-tri2', 'b208-5-vayeira-triennial-2-binder.txt', vayeira(2), T2,
    ['GEN19:1-19:11', 'GEN19:12-19:20', 'GEN19:21-19:29', 'GEN19:30-19:38', 'GEN20:1-20:8', 'GEN20:9-20:14', 'GEN20:15-20:18', 'GEN20:15-20:18'], [135054, 3460, 60, 'b3acb3e912df8dec454ce5b66b09918a7856e78dd40e612938c51f5726e737cf']),
  mk('6-vayeira-tri3', 'b208-6-vayeira-triennial-3-binder.txt', vayeira(3), T3,
    ['GEN21:1-21:4', 'GEN21:5-21:13', 'GEN21:14-21:21', 'GEN21:22-21:34', 'GEN22:1-22:8', 'GEN22:9-22:19', 'GEN22:20-22:24', 'GEN22:20-22:24'], [129303, 3293, 63, '04d53e79d922df5cb09fb3ff1c8f5a75c935a21b81004f221b7fa6b11af3b497']),
  mk('7-rosh-hashanah-2-sephardim', 'b208-7-rosh-hashanah-day-2-sephardim-standard-melody-binder.txt', RH26, RH2_SEPH,
    ['GEN22:1-22:3', 'GEN22:4-22:6', 'GEN22:7-22:14', 'GEN22:15-22:19', 'GEN22:20-22:24', 'NUM29:1-29:6'], [66608, 1711, 30, '48aa473276f18eb77f51473f55e9301717d1d4cdff2f893b37bd68df8c62c466'], RH2_SEPH, MAFTIR6),
  mk('8-chayei-sarah', 'b208-8-chayei-sarah-shabbat-binder.txt', chayei(0), 'Shabbat',
    ['GEN23:1-23:16', 'GEN23:17-24:9', 'GEN24:10-24:26', 'GEN24:27-24:52', 'GEN24:53-24:67', 'GEN25:1-25:11', 'GEN25:12-25:18', 'GEN25:16-25:18'], [224324, 5731, 108, '55ea75557822dbcc5567e777b6b387fbcdb95e374afc1c62d71372f56dd22455']),
  mk('9-chayei-sarah-tri1', 'b208-9-chayei-sarah-triennial-1-binder.txt', chayei(1), T1,
    ['GEN23:1-23:4', 'GEN23:5-23:7', 'GEN23:8-23:12', 'GEN23:13-23:16', 'GEN23:17-23:20', 'GEN24:1-24:4', 'GEN24:5-24:9', 'GEN24:5-24:9'], [74283, 1911, 34, 'c0f8e0d4d92ece8ea22739f156232783498a38327b4417f8fb86f900d6ec53ba']),
  mk('10-chayei-sarah-tri2', 'b208-10-chayei-sarah-triennial-2-binder.txt', chayei(2), T2,
    ['GEN24:10-24:14', 'GEN24:15-24:20', 'GEN24:21-24:26', 'GEN24:27-24:33', 'GEN24:34-24:41', 'GEN24:42-24:49', 'GEN24:50-24:52', 'GEN24:50-24:52'], [99983, 2572, 46, 'fa6db115058d14386551b66754a75b3c4a5d4a322b95db5d5d5d9e9cf466996c']),
  mk('11-chayei-sarah-tri3', 'b208-11-chayei-sarah-triennial-3-binder.txt', chayei(3), T3,
    ['GEN24:53-24:58', 'GEN24:59-24:61', 'GEN24:62-24:67', 'GEN25:1-25:6', 'GEN25:7-25:11', 'GEN25:12-25:15', 'GEN25:16-25:18', 'GEN25:16-25:18'], [66305, 1705, 36, '69647652ab9c7cfc312082edf844280b7dc4cafbe40f1cf830b8da57dacd5d42']),
  mk('12-toldot', 'b208-12-toldot-shabbat-binder.txt', toldot(0), 'Shabbat',
    ['GEN25:19-26:5', 'GEN26:6-26:12', 'GEN26:13-26:22', 'GEN26:23-26:29', 'GEN26:30-27:27', 'GEN27:28-28:4', 'GEN28:5-28:9', 'GEN28:7-28:9'], [228416, 5841, 109, '39434cf51a0d9ffb3eb41eea2f7523fbcc5adca6c4b579df4b1f09866d968504']),
  mk('13-toldot-tri1', 'b208-13-toldot-triennial-1-binder.txt', toldot(1), T1,
    ['GEN25:19-25:22', 'GEN25:23-25:26', 'GEN25:27-25:34', 'GEN26:1-26:5', 'GEN26:6-26:12', 'GEN26:13-26:16', 'GEN26:17-26:22', 'GEN26:19-26:22'], [86264, 2210, 42, 'a8950dbe9a202aedf8ff7759511736694e1c582c8a5422b201db5a006828ed0a']),
  mk('14-toldot-tri2', 'b208-14-toldot-triennial-2-binder.txt', toldot(2), T2,
    ['GEN26:23-26:29', 'GEN26:30-26:33', 'GEN26:34-27:4', 'GEN27:5-27:13', 'GEN27:14-27:17', 'GEN27:18-27:23', 'GEN27:24-27:27', 'GEN27:24-27:27'], [84313, 2182, 44, '51586253a1de5fbf112303a0ed6f9af88945a7799dc3e2afabe9866439ad99da']),
  mk('15-toldot-tri3', 'b208-15-toldot-triennial-3-binder.txt', toldot(3), T3,
    ['GEN27:28-27:30', 'GEN27:31-27:33', 'GEN27:34-27:37', 'GEN27:38-27:40', 'GEN27:41-27:46', 'GEN28:1-28:4', 'GEN28:5-28:9', 'GEN28:7-28:9'], [71442, 1843, 31, '44314b8b19935d7ce7256dd1b14a13963e5c32c27e20455818587d51461d3841']),
  mk('16-vayeitzei', 'b208-16-vayeitzei-shabbat-binder.txt', vayeitzei(0), 'Shabbat',
    ['GEN28:10-28:22', 'GEN29:1-29:17', 'GEN29:18-30:13', 'GEN30:14-30:27', 'GEN30:28-31:16', 'GEN31:17-31:42', 'GEN31:43-32:3', 'GEN32:1-32:3'], [314706, 8041, 151, 'd5f78909c8950ebf8786ee4cbe470e17cc7da392513f2b3b8beecd2e4dc17e13']),
  mk('17-vayeitzei-tri2', 'b208-17-vayeitzei-triennial-2-binder.txt', vayeitzei(2), T2,
    ['GEN30:14-30:16', 'GEN30:17-30:21', 'GEN30:22-30:27', 'GEN30:28-30:36', 'GEN30:37-30:43', 'GEN31:1-31:9', 'GEN31:10-31:16', 'GEN31:14-31:16'], [105285, 2709, 49, 'f72dfdb006ea79cd02a5ccb328835d344b8df8faf9f3fe0c1da0efb58a08a881']),
];
const ROWS = CASES.map((c) => c.row);
/** neighbour lines that sing the captured string too (pinned equal, not red); found by the red check below, which pins every
 *  equal neighbour here */
const SAME: [string, Other][] = [];
const SAME_N = 0;
const TITLE = "b208: phase 3, seventeen Torah readings whole in Binder (Lech L'cha, Vayeira, Chayei Sarah, Tol'dot, Vayeitzei Annual and Triennial; Rosh Hashanah Day 2-Sephardim)";

// ---- the shared body (speak-b207's) ----
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => line(c.row, c.text, c.row.cycle);
const otherOf = (c: Case, n: Other) => line(n.iso ? { ...c.row, iso: n.iso, label: n.label ?? c.row.label } : c.row, n.text, n.cycle ?? c.row.cycle);
const rangeOn = (o: number, loc: Locale = 'diaspora', day = DAY) => pickerRange(absFromIso(day), o, loc);
const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const rowsIn = (o: number, loc: Locale) => { const r = rangeOn(o, loc); return pickerRows(r.from, r.to, loc, 'all').map((x) => `${x.label} ${x.dates}`); };
const groupsOf = (row: Row, cy: Cycle = row.cycle) => rowOf(row, cy).groups.map((g) => [g.title, ...g.items.map((i) => i.label)]);
const isSame = (k: string, n: Other) => SAME.some(([k2, n2]) => k2 === k && JSON.stringify(n2) === JSON.stringify(n));
/** every neighbour: the row's other lines (all groups), and for a cycle line the same row's Torah line on the other years */
const neighboursOf = (c: Case): Other[] => {
  const own: Other[] = groupsOf(c.row).flatMap((g) => g.slice(1)).filter((t) => t !== c.text).map((text) => ({ text }));
  const cyc: Other[] = isCycleLine(c.text)
    ? ([0, 1, 2, 3] as const).filter((cy) => cy !== c.row.cycle).map((cy) => ({ text: groupsOf(c.row, cy)[0][1], cycle: cy })) : [];
  return [...own, ...cyc, ...c.neighbours];
};

describe(TITLE, () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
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
      const { reading, it: item } = itemOf(c.row, c.text, c.row.cycle);
      expect(detailsText(reading, item).split('\n')).toEqual(c.details);
      expect(styleOf(o, c.melody).name.trim()).toBe(c.melody);
      expect(typeLabel(styleType(o.type)), c.k).toBe(c.type);
      // What you hear (*-style.png): one melody box, set to Binder for the item's reading type
      expect(melodyRowTypes(o), c.k).toEqual({ melody: c.type, aux: null });
      expect(auxType(o), c.k).toBeNull();
    });
    it(`BYTE GATE: ${c.k}`, () => {
      const o = play(optOf(c), styleOf(optOf(c), c.melody)), g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
  }
  it('positive control: the goldens are different strings, and none is an older golden', () => {
    const fs_ = CASES.map((c) => c.f);
    expect(new Set(fs_.map((f) => golden(f))).size).toBe(fs_.length);
    const mine = new Set(fs_), sizes = new Set(CASES.map((c) => c.bytes));
    let scanned = 0;
    for (const f of fs.readdirSync(evidenceDir).filter((x) => x.endsWith('.txt') && !mine.has(x))) {
      scanned++;
      if (!sizes.has(fs.statSync(path.join(evidenceDir, f)).size)) continue;
      const g = golden(f);
      for (const m of fs_) expect(g === golden(m), `${m} vs ${f}`).toBe(false);
    }
    expect(scanned).toBeGreaterThan(1000);
  });
  it(`the ranges and rows each pick was made in, on capture day ${DAY} (pinned, not the clock)`, () => {
    for (const [o, want] of Object.entries(RANGES)) expect(lab(rangeOn(Number(o))), `offset ${o}`).toBe(want);
    for (const row of ROWS) {
      const rs = rowsIn(row.off, row.loc), i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} ${row.iso}`).toEqual(row.around);
    }
    // red: the day before shows other ranges; the neighbouring offsets are other ranges; a row of another range is not in the default
    for (const o of Object.keys(RANGES).map(Number)) {
      expect(lab(rangeOn(o, 'diaspora', '2026-12-21')), `offset ${o} on 21-Dec`).not.toBe(RANGES[o]);
      for (const x of [o - 1, o + 1]) expect(lab(rangeOn(x)), `offset ${x}`).not.toBe(RANGES[o]);
    }
    // every pick in the default range, in Diaspora
    expect(ROWS.filter((r) => r.off !== 0 || r.loc !== 'diaspora')).toEqual([]);
    // red: the location matters: In Israel there is no Simchat Torah 2026 row, so the Simchat Torah-to-Chanukah and Shoftim-to-Simchat
    // Torah lists are not the shots'
    for (const around of [OCT26N, SEP26]) {
      const rs = rowsIn(0, 'israel'), i = rs.indexOf(around[4]);
      expect(i < 0 ? [] : rs.slice(i - 4, i - 4 + around.length)).not.toEqual(around);
    }
  });
  it('the cycle dropdown: each "Shabbat..." line only on its own cycle; every other captured line on Annual and every Triennial year, opening the same tabs; each row\'s "Triennial year N" lines only on year N', () => {
    for (const c of CASES) for (const cy of [0, 1, 2, 3] as const) {
      const on = groupsOf(c.row, cy).flat().includes(c.text);
      if (isCycleLine(c.text)) expect(on, `${c.k} cycle ${cy}`).toBe(cy === c.row.cycle);
      else {
        expect(on, `${c.k} cycle ${cy}`).toBe(true);
        expect(tabParts(line(c.row, c.text, cy)).map((t) => `${t.key}=${t.raw}`), `${c.k} cycle ${cy}`).toEqual(c.tabs);
      }
    }
    let seen = 0;
    for (const row of ROWS) for (const cy of [0, 1, 2, 3] as const) for (const t of groupsOf(row, cy).flat()) {
      const m = /Triennial year (\d)/.exec(t);
      if (m) { seen++; expect(Number(m[1]), `${row.label} cycle ${cy}: ${t}`).toBe(cy); }
    }
    // a positive control on the scan: the Triennial rows list "Shabbat Triennial year N" on year N
    const tri = ROWS.filter((r) => r.cycle !== 0);
    expect(tri.length).toBe(11);
    for (const r of tri) for (const cy of [1, 2, 3] as const) expect(groupsOf(r, cy)[0], `${r.label} ${cy}`).toContain(`Shabbat Triennial year ${cy}`);
    expect(seen).toBeGreaterThanOrEqual(3 * tri.length);
  });
  it('pinned equal: neighbour lines that sing the captured string (none in this batch)', () => {
    expect(SAME.length).toBe(SAME_N);
    for (const [k, n] of SAME) {
      const c = caseOf(k);
      expect(neighboursOf(c), k).toContainEqual(n);
      expect(report(play(otherOf(c, n), styleOf(otherOf(c, n), c.melody)), golden(c.f)), `${k} vs ${JSON.stringify(n)}`).toBe('byte-identical');
    }
  });
  it('red: a golden against Common Melody and Spiro, a neighbour line (the row\'s other lines, the other cycle years) and a one-byte change is not byte-identical', () => {
    const found: [string, Other][] = [];
    for (const c of CASES) {
      const o = optOf(c), g = golden(c.f);
      for (const other of [CM, SPIRO]) {
        const s = styleOf(o, other);
        expect(s.name.trim(), c.k).toBe(other);
        expect(play(o, s) === g, `${c.k} in ${other}`).toBe(false);
      }
      const all = neighboursOf(c), ns = all.filter((n) => !isSame(c.k, n));
      expect(ns.length, c.k).toBeGreaterThanOrEqual(1);
      // every neighbour that sings the golden is one pinned equal in SAME; the rest are reds
      for (const n of all) {
        const no = otherOf(c, n), st = chosenStyle(styles, styleType(no.type), c.melody);
        if (st && play(no, st) === g) found.push([c.k, n]);
      }
    }
    expect(found).toEqual(SAME);
    // the gate's own comparison goes red on a one-byte change, for every golden
    for (const c of CASES) {
      const call = play(optOf(c), styleOf(optOf(c), c.melody)), g = golden(c.f), at = Math.min(2000, call.length >> 1);
      const flipped = call.slice(0, at) + (call[at] === 'A' ? 'B' : 'A') + call.slice(at + 1);
      expect(report(call, g), c.k).toBe('byte-identical');
      expect(report(flipped, g), c.k).not.toBe('byte-identical');
    }
  });

}, 1800000);
