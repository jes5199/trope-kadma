// THE b213 GATE (reference batch 213, 2026-12-22: tt-handoff/shots/b213/README.txt, SHA256SUMS verified (138 files); copies in
// tests/fixtures/golden/b213-*). The eighteenth batch of phase 3 of the verify plan (docs/verify-plan.md): seventeen Torah readings
// played whole in "Ashkenazic - Binder" (set in What you hear on the Torah list; *-style.png, all seventeen melody boxes
// pixel-identical: one box, no High Holiday box for the "Standard Melody" lines). TT6 6.0.422 under Wine, a fresh launch per capture,
// defaults (Accent blank), every tab ticked, toolbar Play from the first tab's w1 to the end, one speak call each (.times: one line
// each; the reference does not wait real time after Play), All Readings, Diaspora. CAPTURE DAY 2026-12-22 (17:12-20:51 UTC; items 10-17
// from a second driver run, each its own fresh launch), pinned, not the clock: the default range 2-Dec.-2025..11-Jan.-2028 for all
// seventeen (range-b213-N.png = range-ref-default-22dec.png, AE 0). Triennial items: the row selected first, then the cycle dropdown
// (year N; the picker shot shows the cycle box). Each item is opened from the picker row and line *-picker.png shows (rowOptions,
// Details = our tabs, *-top.png = the tab row).
//    1  R'eh 8-Aug-2026 "Shabbat Triennial year 3" (Deu 15:1-16:17)                                     114,781 B  marks 0..2963
//    2  Shoftim 15-Aug-2026 "Shabbat" (Deu 16:18-21:9)                                                  238,641 B  marks 0..6111
//    3  the same row, "Shabbat Triennial year 1" (Deu 16:18-18:5)                                        82,522 B  marks 0..2125
//    4  the same row, "Shabbat Triennial year 2" (Deu 18:6-19:13)                                        74,669 B  marks 0..1922
//    5  the same row, "Shabbat Triennial year 3" (Deu 19:14-21:9)                                        92,014 B  marks 0..2381
//    6  Ki Teitzei 22-Aug-2026 "Shabbat" (Deu 21:10-25:19)                                              249,167 B  marks 0..6391
//    7  the same row, "Shabbat Triennial year 2" (Deu 23:8-24:13)                                        72,674 B  marks 0..1870
//    8  the same row, "Shabbat Triennial year 3" (Deu 24:14-25:19)                                       68,306 B  marks 0..1775
//    9  Ki Tavo 29-Aug-2026 "Shabbat" (Deu 26:1-29:8; the bikkurim declaration, the Tochechah Deu 28:15-68)  288,769 B  marks 0..7377
//   10  the same row, "Shabbat Triennial year 1" (Deu 26:1-27:10)                                        86,404 B  marks 0..2222
//   11  the same row, "Shabbat Triennial year 2" (Deu 26:12-28:6)                                        93,664 B  marks 0..2411
//   12  the same row, "Shabbat Triennial year 3" (Deu 27:11-29:8; the Tochechah whole in Chamishi)      209,077 B  marks 0..5347
//   13  Nitzavim+Vayeilech 5-Sep-2026 "Shabbat Triennial year 3" (Deu 31:7-30)                           82,850 B  marks 0..2135
//   14  Rosh Chodesh Shevat 19-Jan-2026 "Rosh Chodesh" (Num 28:1-15)                                     31,833 B  marks 0..836
//   15  Rosh Hashanah 12-Sep-2026/13-Sep-2026 "Shabbat Rosh Hashanah Day 1-Standard Melody" (Gen 21; Num 29:1-6)
//                                                                                                        76,007 B  marks 0..1949
//   16  the same row, "Rosh Hashanah-Standard Melody (Reform Svc 2-B'reisheet)" (Gen 1:1-2:3; Num 29:1-6) 81,373 B  marks 0..2083
//   17  Yom Kippur 21-Sep-2026 "Minchah-Standard Melody - Some Sephardim" (Lev 18)                       49,915 B  marks 0..1287
// Results: docs/OBSERVED.md "reference batch 213".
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
import { CREATION_DAY_WORDS_RULE } from '../../src/core/melody/passages';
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
  tabs: string[]; labels: string[]; top: string[]; details: string[]; neighbours: Other[] };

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

/** CAPTURE DAY (pinned, not the clock) and the range of that day every item was picked in (offset: label) */
const DAY = '2026-12-22';
const RANGES: Record<number, string> = { 0: '2-Dec.-2025..11-Jan.-2028' };
const RANGE_LOCS: Record<number, Locale> = {};
const RULE = '---------------------';
const TORAH_D = ['Kohen', 'Levi', 'Shlishi', 'Revii', 'Chamishi', 'Shishi', 'Shvii', 'Maftir'];
const TORAH_K = ['KOHEN', 'LEVI', 'SHLISHI', 'REVII', 'CHAMISHI', 'SHISHI', 'SHVII', 'MAFTIR'];
const SEVEN = ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir'];
const BOOK: Record<string, string> = { GEN: 'Gen', LEV: 'Lev', NUM: 'Num', DEU: 'Deu' };
/** the tab row's ranges as the *-top.png shots show them ("Deu. 15:1-15:6") */
const top = (rs: string[]) => rs.map((r) => { const [a, b] = r.slice(3).split('-'); return `${BOOK[r.slice(0, 3)]}. ${a}-${b}`; });

const D = { loc: 'diaspora' as Locale };
// b213-1 to 13-picker.png: D'varim to Yom Kippur 2026 (as b204-6 to 11)
const JUL26 = ["D'varim 18-Jul-2026", "Tisha B'Av 23-Jul-2026", "Va'etchanan 25-Jul-2026", 'Eikev 1-Aug-2026', "R'eh 8-Aug-2026",
  'Rosh Chodesh Elul 13-Aug-2026/14-Aug-2026', 'Shoftim 15-Aug-2026', 'Ki Teitzei 22-Aug-2026', 'Ki Tavo 29-Aug-2026', 'Nitzavim+Vayeilech 5-Sep-2026',
  'Rosh Hashanah 12-Sep-2026/13-Sep-2026', 'Fast of Gedalia 14-Sep-2026', "Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026'];
// b213-14-picker.png: Vayishlach 2025 to Yitro 2026 (the Sh'mot/Exodus header left out; as b204-17)
const DEC25 = ['Vayishlach 6-Dec-2025', 'Vayeishev 13-Dec-2025', 'Chanukah 15-Dec-2025 > 22-Dec-2025', 'Mikeitz 20-Dec-2025', 'Vayigash 27-Dec-2025',
  'Fast of Tevet 30-Dec-2025', 'Vaychi 3-Jan-2026', "Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026", 'Rosh Chodesh Shevat 19-Jan-2026', 'Bo 24-Jan-2026',
  "B'shalach 31-Jan-2026", 'Yitro 7-Feb-2026'];
// b213-15 to 17-picker.png: Shoftim to Simchat Torah 2026 (the B'reisheet/Genesis header left out; as b204-12)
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
const reh = (cy: Cycle) => shab('2026-08-08', "R'eh", cy, tor(TN[cy], 'Shoftim'), H, JUL26, 4);
const shoftim = (cy: Cycle) => shab('2026-08-15', 'Shoftim', cy, tor(TN[cy], 'Ki Teitzei'), H, JUL26, 6);
// b213-6 to 8-picker.png: Ki Teitzei's second haftarah (as b204-11)
const kiTeitzei = (cy: Cycle) => shab('2026-08-22', 'Ki Teitzei', cy, tor(TN[cy], 'Ki Tavo'),
  ['Haftarah', "Haftarah for 14th of Elul (with R'eh Haftarah - some congregations)"], JUL26, 7);
const kiTavo = (cy: Cycle) => shab('2026-08-29', 'Ki Tavo', cy, tor(TN[cy], 'Nitzavim'), H, JUL26, 8);
// b213-13-picker.png: Nitzavim+Vayeilech's two afternoon lines (as b204-12)
const nitzVay = (cy: Cycle) => shab('2026-09-05', 'Nitzavim+Vayeilech', cy, [TN[cy], "Shabbat afternoon - Ashkenazim (Ha'azinu)",
  "Shabbat afternoon - Sephardim (Ha'azinu)", 'Weekday'], H, JUL26, 9);
// b213-14-picker.png: a weekday Rosh Chodesh, one Torah line and no haftarah group; the Details head names the line alone
const RC_SHEVAT: Row = { ...D, iso: '2026-01-19', label: 'Rosh Chodesh Shevat', off: 0, cycle: 0,
  shown: [['Torah readings (Rosh Chodesh)', 'Rosh Chodesh']], around: DEC25, at: 9 };
// b213-15 and 16-picker.png: the Rosh Hashanah 2026 row, its first day a Shabbat (nine Torah lines, two of them Mincha on Shabbat;
// four haftarot, the last below the shot's fold; the Details head names the line alone, without the row, as b204-13)
const RH26: Row = { ...D, iso: '2026-09-12', label: 'Rosh Hashanah', off: 0, cycle: 0,
  shown: [['Torah readings (Rosh Hashanah)', 'Shabbat Rosh Hashanah Day 1-Holiday Melody', 'Shabbat Rosh Hashanah Day 1-Standard Melody',
    "Rosh Hashanah-Holiday Melody (Reform Svc 2-B'reisheet)", "Rosh Hashanah-Standard Melody (Reform Svc 2-B'reisheet)",
    "Mincha on Shabbat - Ashkenazim (Ha'azinu)", "Mincha on Shabbat - Sephardim (Ha'azinu)", 'Rosh Hashanah Day 2-Holiday Melody',
    'Rosh Hashanah Day 2-Standard Melody', 'Rosh Hashanah Day 2-Sephardim (Standard Melody)'],
  ['Haftarah readings (Rosh Hashanah)', 'Haftarah Rosh Hashanah Day 1', 'Haftarah Rosh Hashanah Day 1 (Alt: Nehemiah 7:72)', 'Haftarah Rosh Hashanah Day 2',
    'Haftarah: Haftarh Rosh Hashanah Day 2 (Alt: Isaiah 55:6)']], around: SEP26, at: 4 };
// b213-17-picker.png: the Yom Kippur 2026 row, a weekday (as b204-15; the list scrolls, its last lines below the shot)
const YK_MIN = ['Minchah-Standard Melody (Many Congregations)', 'Minchah-Standard Melody - Some Sephardim', 'Minchah-Holiday Melody (Some Congregations)',
  'Minchah-Standard Melody (Alt. Harlow Machzor and Lev Shalem)', 'Minchah-Standard Melody (Alt. Machzor Hadash)', 'Minchah-Standard Melody (Mishk. Hanefesh)',
  'Minchah-Standard Melody (Alt. Mishk. Hanefesh)', 'Minchah (Alt. Gates of Rep. Std Melody)', 'Minchah (Alt. Gates of Rep. Holiday Melody)'];
const YK26: Row = { ...D, iso: '2026-09-21', label: 'Yom Kippur', off: 0, cycle: 0,
  shown: [['Torah readings (Yom Kippur)', 'Shacharit-Holiday Melody', 'Shacharit-Standard Melody', 'Shacharit-Some Sephardim-Standard Melody',
    'Shacharit Reform Alt.-Holiday Melody', 'Shacharit Reform  Alt.-Standard Melody', ...YK_MIN],
  ['Haftarah readings (Yom Kippur)', 'Haftarah: Shacharit', 'Haftarah: Shacharit - Alternate', 'Haftarah: Minchah (Jonah)']], around: SEP26, at: 7 };

/** the row's other lines (both groups) on the case's cycle, and for a cycle line (a "Shabbat..." line) the same row's Torah line on
 *  each other cycle year */
const isCycleLine = (text: string) => /^Shabbat( Triennial year \d)?$|\(Shabbat [^)]*\)$/.test(text);
/** a case; `names` = [tab keys, tab labels, Details names] where the reading's tabs are not the usual aliyot */
const mk = (k: string, f: string, row: Row, text: string, rs: string[], size: [number, number, number, string], head?: string,
  names: [string[], string[], string[]] = [TORAH_K, SEVEN, TORAH_D], more: Other[] = []): Case => ({
  k, f, bytes: size[0], last: size[1], ends: size[2], sha: size[3], row, text, type: 'Torah',
  tabs: rs.map((r, i) => `${names[0][i]}=${r}`), labels: names[1].slice(0, rs.length), top: top(rs),
  details: [head ?? `${row.label}: ${text}`, 'Torah', RULE, ...rs.map((r, i) => `${names[2][i]}: ${r}`)], neighbours: more });
const MAFTIR6: [string[], string[], string[]] = [[...TORAH_K.slice(0, 5), 'MAFTIR'], [...SEVEN.slice(0, 5), 'Maftir'], [...TORAH_D.slice(0, 5), 'Maftir']];
// item 14's row has one line: its neighbours are lines of other rows (Rosh Chodesh Tevet in Chanukah 2025: day 7, a weekday;
// Rosh Chodesh Adar 2026, another weekday Rosh Chodesh)
const RC_ADAR: Other = { text: 'Rosh Chodesh', iso: '2026-02-17', label: 'Rosh Chodesh Adar' };
const RC_MORE: Other[] = [{ text: 'Day 7 Weekday - Rosh Chodesh', iso: '2025-12-15', label: 'Chanukah' }, RC_ADAR];
const CASES: Case[] = [
  mk('1-reh-tri3', 'b213-1-reh-triennial-3-binder.txt', reh(3), T3,
    ['DEU15:1-15:6', 'DEU15:7-15:11', 'DEU15:12-15:18', 'DEU15:19-15:23', 'DEU16:1-16:8', 'DEU16:9-16:12', 'DEU16:13-16:17', 'DEU16:13-16:17'], [114781, 2963, 45, '79efd9c09ffed89b3cd0e99841e1f7b87bdce36e9bebca32cd65db09cb374a30']),
  mk('2-shoftim', 'b213-2-shoftim-shabbat-binder.txt', shoftim(0), 'Shabbat',
    ['DEU16:18-17:13', 'DEU17:14-17:20', 'DEU18:1-18:5', 'DEU18:6-18:13', 'DEU18:14-19:13', 'DEU19:14-20:9', 'DEU20:10-21:9', 'DEU21:7-21:9'], [238641, 6111, 100, '0baea343d69bbd29260d1136486c7920ec9c626a2777f8feac8c93fb6d87faf6']),
  mk('3-shoftim-tri1', 'b213-3-shoftim-triennial-1-binder.txt', shoftim(1), T1,
    ['DEU16:18-16:20', 'DEU16:21-17:7', 'DEU17:8-17:10', 'DEU17:11-17:13', 'DEU17:14-17:17', 'DEU17:18-17:20', 'DEU18:1-18:5', 'DEU18:3-18:5'], [82522, 2125, 33, '54bcccc55eb147b626a5d831db927fe4e029aa880f93fca6a3c3c75c93b670be']),
  mk('4-shoftim-tri2', 'b213-4-shoftim-triennial-2-binder.txt', shoftim(2), T2,
    ['DEU18:6-18:8', 'DEU18:9-18:13', 'DEU18:14-18:17', 'DEU18:18-18:22', 'DEU19:1-19:7', 'DEU19:8-19:10', 'DEU19:11-19:13', 'DEU19:11-19:13'], [74669, 1922, 33, 'c3cd8ce486fa203a5e2d19e9a6c548f0ee7b112e123d35f11947c52de43bdb2a']),
  mk('5-shoftim-tri3', 'b213-5-shoftim-triennial-3-binder.txt', shoftim(3), T3,
    ['DEU19:14-19:21', 'DEU20:1-20:4', 'DEU20:5-20:9', 'DEU20:10-20:14', 'DEU20:15-20:20', 'DEU21:1-21:6', 'DEU21:7-21:9', 'DEU21:7-21:9'], [92014, 2381, 40, '546f96185ca3cbbcdfa276b303449c5145bafc4ef35d3d266d39f9d85c7d1643']),
  mk('6-ki-teitzei', 'b213-6-ki-teitzei-shabbat-binder.txt', kiTeitzei(0), 'Shabbat',
    ['DEU21:10-21:21', 'DEU21:22-22:7', 'DEU22:8-23:7', 'DEU23:8-23:24', 'DEU23:25-24:4', 'DEU24:5-24:13', 'DEU24:14-25:19', 'DEU25:17-25:19'], [249167, 6391, 113, '5b0011e24c8c6624f49c746b4f530bb21e30cc0cf5a892bf6b559e60159512c7']),
  mk('7-ki-teitzei-tri2', 'b213-7-ki-teitzei-triennial-2-binder.txt', kiTeitzei(2), T2,
    ['DEU23:8-23:12', 'DEU23:13-23:15', 'DEU23:16-23:19', 'DEU23:20-23:24', 'DEU23:25-24:4', 'DEU24:5-24:9', 'DEU24:10-24:13', 'DEU24:10-24:13'], [72674, 1870, 36, '6aa7c20b080dd3990c7f68ee4d3591b873cf0022564bbedee93968564d9073cb']),
  mk('8-ki-teitzei-tri3', 'b213-8-ki-teitzei-triennial-3-binder.txt', kiTeitzei(3), T3,
    ['DEU24:14-24:16', 'DEU24:17-24:19', 'DEU24:20-24:22', 'DEU25:1-25:4', 'DEU25:5-25:10', 'DEU25:11-25:16', 'DEU25:17-25:19', 'DEU25:17-25:19'], [68306, 1775, 31, '88482bd682a69db6060511d19b048e8b381857dea3448e143ae32391e66ae0a1']),
  mk('9-ki-tavo', 'b213-9-ki-tavo-shabbat-binder.txt', kiTavo(0), 'Shabbat',
    ['DEU26:1-26:11', 'DEU26:12-26:15', 'DEU26:16-26:19', 'DEU27:1-27:10', 'DEU27:11-28:6', 'DEU28:7-28:69', 'DEU29:1-29:8', 'DEU29:6-29:8'], [288769, 7377, 125, '1d5d9c56674330dfee2f615e650cf695b4625df2ca30f6b162a055e99bdc60b0']),
  mk('10-ki-tavo-tri1', 'b213-10-ki-tavo-triennial-1-binder.txt', kiTavo(1), T1,
    ['DEU26:1-26:3', 'DEU26:4-26:8', 'DEU26:9-26:11', 'DEU26:12-26:15', 'DEU26:16-26:19', 'DEU27:1-27:4', 'DEU27:5-27:10', 'DEU27:7-27:10'], [86404, 2222, 33, '84fecb19982e45c48f02542d02c848de1d1fdf029fc27cd29ac8f022a10b4e72']),
  mk('11-ki-tavo-tri2', 'b213-11-ki-tavo-triennial-2-binder.txt', kiTavo(2), T2,
    ['DEU26:12-26:15', 'DEU26:16-26:19', 'DEU27:1-27:3', 'DEU27:4-27:8', 'DEU27:6-27:10', 'DEU27:11-28:3', 'DEU28:4-28:6', 'DEU28:4-28:6'], [93664, 2411, 46, '562c3546ac221b807c41cccef04e930d7176a371acfef419500765e15c7fa9cc']),
  mk('12-ki-tavo-tri3', 'b213-12-ki-tavo-triennial-3-binder.txt', kiTavo(3), T3,
    ['DEU27:11-28:3', 'DEU28:4-28:6', 'DEU28:7-28:11', 'DEU28:12-28:14', 'DEU28:15-28:69', 'DEU29:1-29:5', 'DEU29:6-29:8', 'DEU29:6-29:8'], [209077, 5347, 96, 'eb77950f71a4742f0044f13c2a281ade55d93653d4541a378a6ce744252bea9a']),
  mk('13-nitzavim-vayeilech-tri3', 'b213-13-nitzavim-vayeilech-triennial-3-binder.txt', nitzVay(3), T3,
    ['DEU31:7-31:9', 'DEU31:10-31:13', 'DEU31:14-31:19', 'DEU31:20-31:22', 'DEU31:22-31:24', 'DEU31:25-31:27', 'DEU31:28-31:30', 'DEU31:28-31:30'], [82850, 2135, 28, 'cd18d236cc8109130733fed99b3747294e5d8d58a721d3eb9c3cfb8851736c95']),
  mk('14-rosh-chodesh-shevat', 'b213-14-rosh-chodesh-shevat-2026-binder.txt', RC_SHEVAT, 'Rosh Chodesh',
    ['NUM28:1-28:3', 'NUM28:3-28:5', 'NUM28:6-28:10', 'NUM28:11-28:15'], [31833, 836, 16, '2a951c1376c7672c1f67066ad19c9ed5ad042899958055f1aca6fe0532fa4f9c'],
    'Rosh Chodesh', undefined, RC_MORE),
  mk('15-rosh-hashanah-shabbat-1-std', 'b213-15-rosh-hashanah-shabbat-day-1-binder.txt', RH26, 'Shabbat Rosh Hashanah Day 1-Standard Melody',
    ['GEN21:1-21:4', 'GEN21:5-21:8', 'GEN21:9-21:12', 'GEN21:13-21:17', 'GEN21:18-21:21', 'GEN21:22-21:27', 'GEN21:28-21:34', 'NUM29:1-29:6'], [76007, 1949, 40, '5f4f4b255490ed40e7783ae5a78181d2f2acb25d00f8875ab042b31f8431893a'],
    'Shabbat Rosh Hashanah Day 1-Standard Melody'),
  mk('16-rosh-hashanah-reform-breisheet-std', 'b213-16-rosh-hashanah-reform-breisheet-binder.txt', RH26, "Rosh Hashanah-Standard Melody (Reform Svc 2-B'reisheet)",
    ['GEN1:1-1:8', 'GEN1:9-1:13', 'GEN1:14-1:19', 'GEN1:20-1:25', 'GEN1:26-2:3', 'NUM29:1-29:6'], [81373, 2083, 40, 'c44d95c2b558c6be44018fe5f2d033d68cfe402a7296cda5a54903229a521b63'],
    "Rosh Hashanah-Standard Melody (Reform Svc 2-B'reisheet)", MAFTIR6),
  mk('17-yom-kippur-minchah-some-sephardim', 'b213-17-yom-kippur-minchah-some-sephardim-binder.txt', YK26, 'Minchah-Standard Melody - Some Sephardim',
    ['LEV18:1-18:5', 'LEV18:6-18:26', 'LEV18:27-18:30'], [49915, 1287, 30, 'e3ac6fdf5e3ed71ab9fb45eba64ebd5b3ea0ce9623341c41124642db293e574e']),
];
const ROWS = CASES.map((c) => c.row);
/** neighbour lines that sing the captured string too (pinned equal, not red); found by the red check below, which pins every
 *  equal neighbour here */
const SAME: [string, Other][] = [['14-rosh-chodesh-shevat', RC_ADAR]];
const SAME_N = 1;
const TITLE = "b213: phase 3, seventeen Torah readings whole in Binder (R'eh year 3; Shoftim, Ki Teitzei and Ki Tavo Annual and Triennial years; Nitzavim+Vayeilech year 3; Rosh Chodesh Shevat; Rosh Hashanah 2026 (a Shabbat) Day 1 and Reform B'reisheet, Standard Melody; Yom Kippur Minchah - Some Sephardim)";

// ---- the shared body (speak-b203's, with b199's locations) ----
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => line(c.row, c.text, c.row.cycle);
const otherOf = (c: Case, n: Other) => line(n.iso ? { ...c.row, iso: n.iso, label: n.label ?? c.row.label } : c.row, n.text, n.cycle ?? c.row.cycle);
const rangeOn = (o: number, loc: Locale = 'diaspora', day = DAY) => pickerRange(absFromIso(day), o, loc);
const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const rowsIn = (o: number, loc: Locale) => { const r = rangeOn(o, loc); return pickerRows(r.from, r.to, loc, 'all').map((x) => `${x.label} ${x.dates}`); };
const groupsOf = (row: Row, cy: Cycle = row.cycle) => rowOf(row, cy).groups.map((g) => [g.title, ...g.items.map((i) => i.label)]);
const isSame = (k: string, n: Other) => SAME.some(([k2, n2]) => k2 === k && JSON.stringify(n2) === JSON.stringify(n));
/** every neighbour: `more`, the row's other lines (both groups), and for a cycle line the same row's Torah line on the other years */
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
      expect(styleOf(o).name.trim()).toBe(BINDER);
      expect(typeLabel(styleType(o.type)), c.k).toBe(c.type);
      // What you hear (*-style.png): one melody box, set to Binder for the item's reading type
      expect(melodyRowTypes(o), c.k).toEqual({ melody: c.type, aux: null });
      expect(auxType(o), c.k).toBeNull();
    });
    it(`BYTE GATE: ${c.k}`, () => {
      const o = play(optOf(c)), g = golden(c.f);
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
    for (const [o, want] of Object.entries(RANGES)) expect(lab(rangeOn(Number(o), RANGE_LOCS[Number(o)])), `offset ${o}`).toBe(want);
    for (const row of ROWS) {
      const rs = rowsIn(row.off, row.loc), i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} ${row.iso}`).toEqual(row.around);
    }
    // every pick in the default range, in Diaspora
    expect(CASES.filter((c) => c.row.off !== 0 || c.row.loc !== 'diaspora').map((c) => c.k)).toEqual([]);
    // red: the day before shows another default range; the neighbouring offsets are other ranges
    expect(lab(rangeOn(0, 'diaspora', '2026-12-21')), 'offset 0 on 21-Dec').not.toBe(RANGES[0]);
    for (const x of [-1, 1]) expect(lab(rangeOn(x)), `offset ${x}`).not.toBe(RANGES[0]);
    // red: a year on, the same rows' lists are not the shots' (the rows move to other dates)
    for (const row of ROWS) expect(rowsIn(1, row.loc).filter((r) => row.around.includes(r)).length, `${row.label} +1`).toBeLessThan(row.around.length);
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
    expect(tri.length).toBe(10);
    for (const r of tri) for (const cy of [1, 2, 3] as const) expect(groupsOf(r, cy)[0], `${r.label} ${cy}`).toContain(`Shabbat Triennial year ${cy}`);
    expect(seen).toBeGreaterThanOrEqual(3 * tri.length);
  });
  it('pinned equal: neighbour lines that sing the captured string (another weekday Rosh Chodesh row: the same tabs)', () => {
    expect(SAME.length).toBe(SAME_N);
    for (const [k, n] of SAME) {
      const c = caseOf(k);
      expect(neighboursOf(c), k).toContainEqual(n);
      expect(tabParts(otherOf(c, n)).map((t) => `${t.key}=${t.raw}`), k).toEqual(c.tabs);
      expect(report(play(otherOf(c, n)), golden(c.f)), `${k} vs ${JSON.stringify(n)}`).toBe('byte-identical');
    }
  });
  // ---- item 16 (Gen 1:1-2:3 on Rosh Hashanah, Reform Svc 2): sung plainly, as on Shabbat B'reisheet. R-CREATION-DAY-WORDS (b204-16)
  // sings the creation-day phrases festively only in the Chatan Bereishit tab (Simchat Torah); here Gen 1 is the KOHEN..CHAMISHI tabs ----
  it('item 16: R-CREATION-DAY-WORDS does not touch Gen 1 read on Rosh Hashanah (the rule off sings the same golden; b204-16 still needs it)', () => {
    const ruleOff = <T,>(f: () => T): T => { CREATION_DAY_WORDS_RULE.on = false; try { return f(); } finally { CREATION_DAY_WORDS_RULE.on = true; } };
    const c = caseOf('16-rosh-hashanah-reform-breisheet-std');
    expect(tabParts(optOf(c)).map((t) => t.key)).not.toContain('CHATANBEREISHEETBARA');
    expect(report(ruleOff(() => play(optOf(c))), golden(c.f))).toBe('byte-identical');
    // positive control: the switch works (b204-16's Chatan Bereishit tab changes with it)
    const st = { ...D, iso: '2026-10-03', label: "Sh'mini Atzeret", off: 0, cycle: 0 as Cycle, shown: [], around: [], at: 0, loc: 'israel' as Locale };
    const o = line(st, 'Israel (Simchat Torah)', 0);
    expect(ruleOff(() => play(o))).not.toBe(play(o));
    expect(play(o)).toBe(golden('b204-16-shmini-atzeret-israel-simchat-torah-binder.txt'));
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
      for (const n of all) if (play(otherOf(c, n)) === g) found.push([c.k, n]);
    }
    expect(found).toEqual(SAME);
    // the gate's own comparison goes red on a one-byte change, for every golden
    for (const c of CASES) {
      const call = play(optOf(c)), g = golden(c.f), at = Math.min(2000, call.length >> 1);
      const flipped = call.slice(0, at) + (call[at] === 'A' ? 'B' : 'A') + call.slice(at + 1);
      expect(report(call, g), c.k).toBe('byte-identical');
      expect(report(flipped, g), c.k).not.toBe('byte-identical');
    }
  });

}, 1800000);
