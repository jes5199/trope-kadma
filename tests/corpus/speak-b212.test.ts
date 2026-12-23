// THE b212 GATE (reference batch 212, 2026-12-22: tt-handoff/shots/b212/README.txt, SHA256SUMS verified (139 files); copies in
// tests/fixtures/golden/b212-*). The seventeenth batch of phase 3 of the verify plan (docs/verify-plan.md): seventeen Torah readings
// played whole in "Ashkenazic - Binder" (set in What you hear on the Torah list; *-style.png). TT6 6.0.422 under Wine, a fresh launch
// per capture, defaults (Accent blank), every tab ticked, toolbar Play from the first tab's w1 to the end, one speak call each (.times:
// one line each; the reference does not wait real time after Play; items 10, 12 and 13 waited 150 s after choosing the melody), All
// Readings, Diaspora but items 1, 2, 5 and 6 (In Israel, the radio set in their picker shots). Captured 14:01-17:08 UTC in two driver
// runs (the host stopped the first after item 12's capture had completed; items 13-17 from a second run, each a fresh launch).
// CAPTURE DAY 2026-12-22, pinned, not the clock: the default range 2-Dec.-2025..11-Jan.-2028 (range-b212-N.png =
// range-ref-default-22dec.png, AE 0; the same in Israel), items 5 and 6 In Israel at -4 years 18-Dec.-2021..27-Jan.-2024
// (= range-ref-israel-minus4y-22dec.png). Triennial items: the row selected first, then the cycle dropdown (years 1, 2 and 3; the
// picker shot shows the cycle box). Each item is opened from the picker row and line *-picker.png shows (rowOptions, Details = our
// tabs, *-top.png = the tab row).
//    1  Chukkat 20-Jun-2026, In Israel, "Shabbat Triennial year 2" (Num 20:1-21:10; b205-1 in Common Melody)  91,934 B  marks 0..2349
//    2  Balak 27-Jun-2026, In Israel, "Shabbat Triennial year 3" (Num 23:27-25:9)                            79,320 B  marks 0..2040
//    3  Pinchas 4-Jul-2026 "Shabbat Triennial year 1" (Num 25:10-26:51)                                      116,413 B  marks 0..2993
//    4  the same row, "Shabbat Triennial year 2" (Num 26:52-28:15)                                           119,696 B  marks 0..3077
//    5  Mattot 23-Jul-2022, In Israel (-4 years), "Shabbat Triennial year 3" (Num 30:2-31:12)                 68,941 B  marks 0..1763
//    6  Masei 30-Jul-2022, In Israel (-4 years), "Weekday (Chabad)" (Num 33:1-53 in 3 tabs; the journeys)     68,244 B  marks 0..1755
//    7  D'varim 18-Jul-2026 "Shabbat Triennial year 1" (Deu 1:1-2:1)                                         129,617 B  marks 0..3319
//    8  the same row, "Shabbat Triennial year 2" (Deu 2:2-2:30)                                               73,637 B  marks 0..1903
//    9  the same row, "Shabbat Triennial year 3" (Deu 2:31-3:22)                                              80,054 B  marks 0..2065
//   10  Va'etchanan 25-Jul-2026 "Shabbat" (Deu 3:23-7:11; the Decalogue in Revii, the Sh'ma opens Shishi)    316,105 B  marks 0..8083
//   11  the same row, "Shabbat Triennial year 2" (Deu 5:1-6:25; the Decalogue in Kohen, the Sh'ma Chamishi)  138,463 B  marks 0..3557
//   12  the same row, "Shabbat Triennial year 1" (Deu 3:23-5:18; the Decalogue in Shvii)                     197,297 B  marks 0..5052
//   13  Eikev 1-Aug-2026 "Shabbat" (Deu 7:12-11:25)                                                         296,785 B  marks 0..7554
//   14  the same row, "Shabbat Triennial year 1" (Deu 7:12-9:3)                                              103,567 B  marks 0..2659
//   15  the same row, "Shabbat Triennial year 2" (Deu 9:4-10:11)                                             110,046 B  marks 0..2817
//   16  the same row, "Shabbat Triennial year 3" (Deu 10:12-11:25)                                            98,237 B  marks 0..2508
//   17  R'eh 8-Aug-2026 "Shabbat Triennial year 2" (Deu 12:29-14:29)                                         143,762 B  marks 0..3705
// Results: docs/OBSERVED.md "reference batch 212".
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

/** CAPTURE DAY (pinned, not the clock) and the ranges of that day the items were picked in ([offset, location, label]) */
const DAY = '2026-12-22';
const RANGES: [number, Locale, string][] = [[0, 'diaspora', '2-Dec.-2025..11-Jan.-2028'], [0, 'israel', '2-Dec.-2025..11-Jan.-2028'],
  [-4, 'israel', '18-Dec.-2021..27-Jan.-2024']];
const RULE = '---------------------';
const TORAH_D = ['Kohen', 'Levi', 'Shlishi', 'Revii', 'Chamishi', 'Shishi', 'Shvii', 'Maftir'];
const TORAH_K = ['KOHEN', 'LEVI', 'SHLISHI', 'REVII', 'CHAMISHI', 'SHISHI', 'SHVII', 'MAFTIR'];
const SEVEN = ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir'];
const BOOK: Record<string, string> = { NUM: 'Num', DEU: 'Deu' };
/** the tab row's ranges as the *-top.png shots show them ("Deu. 1:1-1:3") */
const top = (rs: string[]) => rs.map((r) => { const [a, b] = r.slice(3).split('-'); return `${BOOK[r.slice(0, 3)]}. ${a}-${b}`; });

const D = { loc: 'diaspora' as Locale };
// b212-1/2-picker.png, In Israel: Chukkat to Shoftim 2026 (Chukkat and Balak apart; the D'varim/Deuteronomy header left out)
const JUN26_IL = ['Chukkat 20-Jun-2026', 'Balak 27-Jun-2026', 'Fast of Tammuz 2-Jul-2026', 'Pinchas 4-Jul-2026', 'Mattot+Masei 11-Jul-2026',
  'Rosh Chodesh Av 15-Jul-2026', "D'varim 18-Jul-2026", "Tisha B'Av 23-Jul-2026", "Va'etchanan 25-Jul-2026", 'Eikev 1-Aug-2026',
  "R'eh 8-Aug-2026", 'Rosh Chodesh Elul 13-Aug-2026/14-Aug-2026', 'Shoftim 15-Aug-2026'];
// b212-3/4-picker.png: Chukkat+Balak to Ki Teitzei 2026 (the D'varim/Deuteronomy header left out)
const JUN26 = ['Chukkat+Balak 27-Jun-2026', 'Fast of Tammuz 2-Jul-2026', 'Pinchas 4-Jul-2026', 'Mattot+Masei 11-Jul-2026',
  'Rosh Chodesh Av 15-Jul-2026', "D'varim 18-Jul-2026", "Tisha B'Av 23-Jul-2026", "Va'etchanan 25-Jul-2026", 'Eikev 1-Aug-2026',
  "R'eh 8-Aug-2026", 'Rosh Chodesh Elul 13-Aug-2026/14-Aug-2026', 'Shoftim 15-Aug-2026', 'Ki Teitzei 22-Aug-2026'];
// b212-5/6-picker.png, In Israel, -4 years: Pinchas to Ki Teitzei 2022 (Mattot and Masei apart; the D'varim/Deuteronomy header left out)
const JUL22_IL = ['Pinchas 16-Jul-2022', 'Fast of Tammuz 17-Jul-2022', 'Mattot 23-Jul-2022', 'Rosh Chodesh Av 29-Jul-2022', 'Masei 30-Jul-2022',
  "D'varim 6-Aug-2022", "Tisha B'Av 7-Aug-2022", "Va'etchanan 13-Aug-2022", 'Eikev 20-Aug-2022', "R'eh 27-Aug-2022",
  'Rosh Chodesh Elul 27-Aug-2022/28-Aug-2022', 'Shoftim 3-Sep-2022', 'Ki Teitzei 10-Sep-2022'];
// b212-7 to 17-picker.png (the left column AE 0 between the items of one row): D'varim to Yom Kippur 2026
const JUL26 = ["D'varim 18-Jul-2026", "Tisha B'Av 23-Jul-2026", "Va'etchanan 25-Jul-2026", 'Eikev 1-Aug-2026', "R'eh 8-Aug-2026",
  'Rosh Chodesh Elul 13-Aug-2026/14-Aug-2026', 'Shoftim 15-Aug-2026', 'Ki Teitzei 22-Aug-2026', 'Ki Tavo 29-Aug-2026',
  'Nitzavim+Vayeilech 5-Sep-2026', 'Rosh Hashanah 12-Sep-2026/13-Sep-2026', 'Fast of Gedalia 14-Sep-2026', "Ha'azinu 19-Sep-2026",
  'Yom Kippur 21-Sep-2026'];
const LISTS: [string[], number, Locale][] = [[JUN26_IL, 0, 'israel'], [JUN26, 0, 'diaspora'], [JUL22_IL, -4, 'israel'], [JUL26, 0, 'diaspora']];

/** a Shabbat row as its picker shot shows it: the Torah lines (the first on the cycle set), and the haftarot */
const shab = (iso: string, label: string, cycle: Cycle, torah: string[], haf: string[], around: string[], at: number, off = 0, loc: Locale = D.loc): Row => ({
  loc, iso, label, off, cycle, shown: [[`Torah readings (${label})`, ...torah], [`Haftarah readings (${label})`, ...haf]], around, at });
const T1 = 'Shabbat Triennial year 1', T2 = 'Shabbat Triennial year 2', T3 = 'Shabbat Triennial year 3';
const TN = ['Shabbat', T1, T2, T3];
const tor = (first: string, after: string) => [first, `Shabbat afternoon (${after})`, 'Weekday'];
const H = ['Haftarah'];
const chukkatIL = (cy: Cycle) => shab('2026-06-20', 'Chukkat', cy, tor(TN[cy], 'Balak'), H, JUN26_IL, 0, 0, 'israel');
const balakIL = (cy: Cycle) => shab('2026-06-27', 'Balak', cy, tor(TN[cy], 'Pinchas'), H, JUN26_IL, 1, 0, 'israel');
const pinchas = (cy: Cycle) => shab('2026-07-04', 'Pinchas', cy, tor(TN[cy], 'Mattot'), ['Haftarah: After 17th of Tammuz'], JUN26, 2);
const mattotIL = (cy: Cycle) => shab('2022-07-23', 'Mattot', cy, tor(TN[cy], 'Masei'), H, JUL22_IL, 2, -4, 'israel');
// b212-6-picker.png: Masei's Chabad weekday line, two haftarot (the cycle box on Annual)
const maseiIL = (cy: Cycle) => shab('2022-07-30', 'Masei', cy, [...tor(TN[cy], "D'varim"), 'Weekday (Chabad)'],
  ['Haftarah: Most Ashkenazim', 'Haftarah: Sephardim and Chabad'], JUL22_IL, 4, -4, 'israel');
// b212-7/8/9-picker.png: D'varim's two haftarah lines (Eichah melody, standard melody)
const dvarim = (cy: Cycle) => shab('2026-07-18', "D'varim", cy, tor(TN[cy], "Va'etchanan"), ['Haftarah - Eichah Melody', 'Haftarah - Standard melody'], JUL26, 0);
const vaetchanan = (cy: Cycle) => shab('2026-07-25', "Va'etchanan", cy, tor(TN[cy], 'Eikev'), H, JUL26, 2);
const eikev = (cy: Cycle) => shab('2026-08-01', 'Eikev', cy, tor(TN[cy], "R'eh"), H, JUL26, 3);
const reh = (cy: Cycle) => shab('2026-08-08', "R'eh", cy, tor(TN[cy], 'Shoftim'), H, JUL26, 4);

/** a row's other lines (all groups) on the case's cycle, and for a cycle line (a "Shabbat..." line) the same row's Torah line on
 *  each other cycle year */
const isCycleLine = (text: string) => /^Shabbat( Triennial year \d)?$|^Shabbat: Shlishi at |\(Shabbat [^)]*\)$/.test(text);
/** a case (every item a Torah line of the aliyot it lists) */
const mk = (k: string, f: string, row: Row, text: string, rs: string[], size: [number, number, number, string]): Case => ({
  k, f, bytes: size[0], last: size[1], ends: size[2], sha: size[3], row, text, type: 'Torah', melody: BINDER,
  tabs: rs.map((r, i) => `${TORAH_K[i]}=${r}`), labels: SEVEN.slice(0, rs.length), top: top(rs),
  details: [`${row.label}: ${text}`, 'Torah', RULE, ...rs.map((r, i) => `${TORAH_D[i]}: ${r}`)], neighbours: [] });
const CASES: Case[] = [
  mk('1-chukkat-il-tri2', 'b212-1-chukkat-israel-triennial-2-binder.txt', chukkatIL(2), T2,
    ['NUM20:1-20:6', 'NUM20:7-20:13', 'NUM20:14-20:17', 'NUM20:18-20:21', 'NUM20:22-21:3', 'NUM21:4-21:7', 'NUM21:8-21:10', 'NUM21:8-21:10'], [91934, 2349, 42, '27df732bdb9271eaa702f49f32b4ace2f2f301b29722c501b7abc51086aa4048']),
  mk('2-balak-il-tri3', 'b212-2-balak-israel-triennial-3-binder.txt', balakIL(3), T3,
    ['NUM23:27-23:30', 'NUM24:1-24:9', 'NUM24:10-24:13', 'NUM24:14-24:19', 'NUM24:20-24:25', 'NUM25:1-25:6', 'NUM25:7-25:9', 'NUM25:7-25:9'], [79320, 2040, 41, '9f9462a2caef4f4fd681c417cf3bd56205313161f96e116d0641e00332c8c4d1']),
  mk('3-pinchas-tri1', 'b212-3-pinchas-triennial-1-binder.txt', pinchas(1), T1,
    ['NUM25:10-25:12', 'NUM25:13-25:15', 'NUM25:16-26:4', 'NUM26:5-26:11', 'NUM26:12-26:22', 'NUM26:23-26:34', 'NUM26:35-26:51', 'NUM26:48-26:51'], [116413, 2993, 64, '3d51327edfd78be5b0e41cdae1e2fe563a0ef739ae2f9e4bd594c67c55da964d']),
  mk('4-pinchas-tri2', 'b212-4-pinchas-triennial-2-binder.txt', pinchas(2), T2,
    ['NUM26:52-26:56', 'NUM26:57-26:62', 'NUM26:63-27:5', 'NUM27:6-27:14', 'NUM27:15-27:23', 'NUM28:1-28:10', 'NUM28:11-28:15', 'NUM28:11-28:15'], [119696, 3077, 57, 'ae43df91a9b37fe9867831b7c8e8fa04340e348b2933253f18898e0ec1074aae']),
  mk('5-mattot22-il-tri3', 'b212-5-mattot-2022-israel-triennial-3-binder.txt', mattotIL(3), T3,
    ['NUM30:2-30:6', 'NUM30:7-30:9', 'NUM30:10-30:13', 'NUM30:14-30:17', 'NUM31:1-31:4', 'NUM31:5-31:8', 'NUM31:9-31:12', 'NUM31:9-31:12'], [68941, 1763, 32, '07f9f1fdd8c7d659e636e0522266e2e6ae7f0238a128de46f146b48e9b208562']),
  mk('6-masei22-il-chabad', 'b212-6-masei-2022-israel-weekday-chabad-binder.txt', maseiIL(0), 'Weekday (Chabad)',
    ['NUM33:1-33:3', 'NUM33:4-33:49', 'NUM33:50-33:53'], [68244, 1755, 53, '3be48b9c32ac70b4834c1955ac7345bfb2b6c136e5f5b5fb8a8356db8f5cfff3']),
  mk('7-dvarim-tri1', 'b212-7-dvarim-triennial-1-binder.txt', dvarim(1), T1,
    ['DEU1:1-1:3', 'DEU1:4-1:7', 'DEU1:8-1:10', 'DEU1:11-1:21', 'DEU1:22-1:28', 'DEU1:29-1:38', 'DEU1:39-2:1', 'DEU1:39-2:1'], [129617, 3319, 56, '1852fc03f21de7a004e0925922c932b83727b6ee821c64aba87d45df516f0064']),
  mk('8-dvarim-tri2', 'b212-8-dvarim-triennial-2-binder.txt', dvarim(2), T2,
    ['DEU2:2-2:5', 'DEU2:6-2:12', 'DEU2:13-2:16', 'DEU2:17-2:19', 'DEU2:20-2:22', 'DEU2:23-2:25', 'DEU2:26-2:30', 'DEU2:28-2:30'], [73637, 1903, 32, 'b06b46c9fa2d27b62d9d04c463b7a2ecd28454106304b110eb644c467c7608a5']),
  mk('9-dvarim-tri3', 'b212-9-dvarim-triennial-3-binder.txt', dvarim(3), T3,
    ['DEU2:31-2:34', 'DEU2:35-2:37', 'DEU3:1-3:3', 'DEU3:4-3:7', 'DEU3:8-3:11', 'DEU3:12-3:14', 'DEU3:15-3:22', 'DEU3:20-3:22'], [80054, 2065, 32, '7c07bc3a6fc53e8e1305f4daaf5ea007777370ff3c0881371deeb8fb191c69dc']),
  mk('10-vaetchanan', 'b212-10-vaetchanan-shabbat-binder.txt', vaetchanan(0), 'Shabbat',
    ['DEU3:23-4:4', 'DEU4:5-4:40', 'DEU4:41-4:49', 'DEU5:1-5:18', 'DEU5:19-6:3', 'DEU6:4-6:25', 'DEU7:1-7:11', 'DEU7:9-7:11'], [316105, 8083, 121, '2bcffae7395b67101f2cde87d8cb7704d8e4acbeb6c5f744068aae3030f0f4ec']),
  mk('11-vaetchanan-tri2', 'b212-11-vaetchanan-triennial-2-binder.txt', vaetchanan(2), T2,
    ['DEU5:1-5:18', 'DEU5:19-5:24', 'DEU5:25-5:30', 'DEU6:1-6:3', 'DEU6:4-6:9', 'DEU6:10-6:19', 'DEU6:20-6:25', 'DEU6:23-6:25'], [138463, 3557, 54, 'b536683244f1bb6cadc1fbf58fb6b9f047eec9fd9a72a928bd05aad2864a5961']),
  mk('12-vaetchanan-tri1', 'b212-12-vaetchanan-triennial-1-binder.txt', vaetchanan(1), T1,
    ['DEU3:23-3:25', 'DEU3:26-4:4', 'DEU4:5-4:14', 'DEU4:15-4:20', 'DEU4:21-4:40', 'DEU4:41-4:49', 'DEU5:1-5:18', 'DEU5:16-5:18'], [197297, 5052, 76, '9048afc59d6ec4d48803f4f72fad6e6d1d135de6177d71f57743dea0b1958689']),
  mk('13-eikev', 'b212-13-eikev-shabbat-binder.txt', eikev(0), 'Shabbat',
    ['DEU7:12-8:10', 'DEU8:11-9:3', 'DEU9:4-9:29', 'DEU10:1-10:11', 'DEU10:12-11:9', 'DEU11:10-11:21', 'DEU11:22-11:25', 'DEU11:22-11:25'], [296785, 7554, 115, '038fc6b29c75af0e41906105161a599a2e845ed2c7921713a94b7d1719ba6fa1']),
  mk('14-eikev-tri1', 'b212-14-eikev-triennial-1-binder.txt', eikev(1), T1,
    ['DEU7:12-7:16', 'DEU7:17-7:21', 'DEU7:22-7:26', 'DEU8:1-8:3', 'DEU8:4-8:10', 'DEU8:11-8:18', 'DEU8:19-9:3', 'DEU9:1-9:3'], [103567, 2659, 41, 'eecc371084476c12de83e5b0d0a58e5cd350c480e9cdba871fdb0c97f52e7fea']),
  mk('15-eikev-tri2', 'b212-15-eikev-triennial-2-binder.txt', eikev(2), T2,
    ['DEU9:4-9:10', 'DEU9:11-9:14', 'DEU9:15-9:21', 'DEU9:22-9:29', 'DEU10:1-10:5', 'DEU10:6-10:8', 'DEU10:9-10:11', 'DEU10:9-10:11'], [110046, 2817, 40, '42a0e7b86842a4a906215ec71b2b8f35fab4a6ca5e1b2148e752e8358b7f927e']),
  mk('16-eikev-tri3', 'b212-16-eikev-triennial-3-binder.txt', eikev(3), T3,
    ['DEU10:12-10:15', 'DEU10:16-10:22', 'DEU11:1-11:9', 'DEU11:10-11:12', 'DEU11:13-11:15', 'DEU11:16-11:21', 'DEU11:22-11:25', 'DEU11:22-11:25'], [98237, 2508, 40, '4be77de9b1cfff5ff04ebb3376323436ff8a3a0407cd6a2e0027ced3b8631246']),
  mk('17-reh-tri2', 'b212-17-reh-triennial-2-binder.txt', reh(2), T2,
    ['DEU12:29-13:1', 'DEU13:2-13:6', 'DEU13:7-13:12', 'DEU13:13-13:19', 'DEU14:1-14:8', 'DEU14:9-14:21', 'DEU14:22-14:29', 'DEU14:22-14:29'], [143762, 3705, 59, '2e06e12a8a31abd6a491f5a731c4177812560f8e5930fe031d047a7b9bfa3f4f']),
];
const ROWS = CASES.map((c) => c.row);
/** neighbour lines that sing the captured string too (pinned equal, not red); found by the red check below, which pins every
 *  equal neighbour here */
const SAME: [string, Other][] = [];
const SAME_N = 0;
const TITLE = "b212: phase 3, seventeen Torah readings whole in Binder (Chukkat year 2 and Balak year 3 In Israel; Pinchas years 1 and 2; Mattot 2022 year 3 and Masei 2022 Weekday (Chabad) In Israel; D'varim years 1, 2 and 3; Va'etchanan Annual and years 1 and 2; Eikev Annual and years 1, 2 and 3; R'eh year 2)";

// ---- the shared body (speak-b211's, with the location per row) ----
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
const nameOf = (r: string) => r.replace(/ \d.*$/, '');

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
    expect(fs_.length).toBe(17);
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
    for (const [o, loc, want] of RANGES) expect(lab(rangeOn(o, loc)), `offset ${o} ${loc}`).toBe(want);
    for (const row of ROWS) {
      const rs = rowsIn(row.off, row.loc), i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} ${row.iso}`).toEqual(row.around);
    }
    // red: the day before shows another default range; the neighbouring offsets are other ranges
    for (const [o, loc, want] of RANGES) {
      // (the -2 range is the same on 21-Dec: only the default range moves with the day here)
      if (o === 0) expect(lab(rangeOn(o, loc, '2026-12-21')), `offset ${o} ${loc} on 21-Dec`).not.toBe(want);
      for (const x of [o - 1, o + 1]) expect(lab(rangeOn(x, loc)), `offset ${x} ${loc}`).not.toBe(want);
    }
    // every pick in the default range but items 5 and 6 (-4 years), and in Diaspora but items 1, 2, 5 and 6 (In Israel)
    expect(CASES.filter((c) => c.row.off !== 0).map((c) => [c.k, c.row.off])).toEqual([['5-mattot22-il-tri3', -4], ['6-masei22-il-chabad', -4]]);
    expect(CASES.filter((c) => c.row.loc !== 'diaspora').map((c) => c.k)).toEqual(['1-chukkat-il-tri2', '2-balak-il-tri3', '5-mattot22-il-tri3',
      '6-masei22-il-chabad']);
    // red: Diaspora's list reads Korach on 20-Jun-2026 and Chukkat+Balak on 27-Jun-2026, not Israel's Chukkat and Balak; Diaspora's
    // 2022 reads Mattot+Masei on 30-Jul-2022, not Israel's Mattot and Masei apart
    for (const r of ['Chukkat 20-Jun-2026', 'Balak 27-Jun-2026']) expect(rowsIn(0, 'diaspora')).not.toContain(r);
    expect(rowsIn(0, 'diaspora')).toContain('Chukkat+Balak 27-Jun-2026');
    for (const r of ['Mattot 23-Jul-2022', 'Masei 30-Jul-2022']) expect(rowsIn(-4, 'diaspora')).not.toContain(r);
    expect(rowsIn(-4, 'diaspora')).toContain('Mattot+Masei 30-Jul-2022');
    expect(() => rowOf({ iso: '2026-06-20', label: 'Chukkat', loc: 'diaspora' }, 2)).toThrow(/no Chukkat row/);
    expect(() => rowOf({ iso: '2022-07-30', label: 'Masei', loc: 'diaspora' }, 0)).toThrow(/no Masei row/);
    // red: a row's list a year or more on or back (the same parshiyot) is not the shot's
    for (const [around, off, loc] of LISTS) {
      // (the ranges overlap by a year: take the first range, nearest first, holding a row of the shot's row's name on another date
      // and the list lined up on that row)
      let tried = 0;
      for (const x of [off + 1, off - 1, off + 2, off - 2, off + 3, off - 3]) {
        const rs = rowsIn(x, loc);
        const j = around.findIndex((a) => rs.some((r) => nameOf(r) === nameOf(a) && r !== a));
        if (j < 0) continue;
        const i = rs.findIndex((r) => nameOf(r) === nameOf(around[j]) && r !== around[j]);
        tried++;
        expect(rs.slice(Math.max(0, i - j), i - j + around.length), `${around[j]} offset ${x}`).not.toEqual(around);
        break;
      }
      expect(tried, around[0]).toBeGreaterThanOrEqual(1);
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
    expect(tri.length).toBe(14);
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


  // ---- Deut 5 (the Decalogue, with its double cantillation) and the Sh'ma: items 10, 11 and 12 sing the same strings ----
  /** the goldens with the mark numbers blanked; and the runs of `b` (from each of its marks, the longest stretch also found in `a`) */
  const norm = (s: string) => s.replace(/\[:index mark \d+\]/g, '[M]');
  const runsIn = (a: string, b: string) => {
    const ms = [...b.matchAll(/\[M\]/g)].map((m) => m.index!), out: [number, number, number, number][] = [];
    for (let k = 1; k < ms.length - 1;) {
      const st = ms[k], i = a.indexOf(b.slice(st, st + 600));
      if (i < 0) { k++; continue; }
      let n = 0;
      while (st + n < b.length && i + n < a.length && a[i + n] === b[st + n]) n++;
      let k2 = k;
      while (k2 < ms.length && ms[k2] < st + n) k2++;
      out.push([k, k2 - 1, n, i]);
      k = k2 + 1;
    }
    return out;
  };
  it('the Decalogue (Deu 5:1-18) is one string in items 10 (Revii), 11 (Kohen) and 12 (Shvii) but for the first mark', () => {
    const g10 = norm(golden(caseOf('10-vaetchanan').f)), g11 = norm(golden(caseOf('11-vaetchanan-tri2').f));
    const g12 = norm(golden(caseOf('12-vaetchanan-tri1').f));
    // item 11 from its mark 1 runs on in item 12 to the end of item 12's Shvii (5:18; item 12's Maftir 5:16-18 follows, a tab
    // the others do not have): 1122 marks, 26,926 characters
    const r12 = runsIn(g12, g11)[0];
    expect(r12).toEqual([1, 1122, 26926, 91000]);
    const dec = g11.slice(g11.indexOf('[M]', 1), g11.indexOf('[M]', 1) + r12[2]);
    // the same string in item 10's Revii, once; and in item 12, once
    expect([g10.split(dec).length - 1, g12.split(dec).length - 1]).toEqual([1, 1]);
    // in item 10 and item 11 it runs on to 5:24 (both have a tab at 5:19; item 11's Shlishi at 5:25 is none of item 10's)
    expect(runsIn(g10, g11)[0].slice(0, 3)).toEqual([1, 1590, 38142]);
    // the first mark differs (item 11's reading starts there; item 10 and 12 pause before a mid-reading tab)
    const first = (s: string, at: number) => s.slice(s.lastIndexOf('[M]', at - 1), at);
    expect(first(g11, g11.indexOf('[M]', 1))).not.toBe(first(g10, g10.indexOf(dec)));
  });
  it("item 11 (Deu 5:1-6:25, the Sh'ma in Chamishi) is item 10's string piece by piece: one run per stretch between tabs that are not both readings'", () => {
    const g10 = norm(golden(caseOf('10-vaetchanan').f)), g11 = norm(golden(caseOf('11-vaetchanan-tri2').f));
    const runs = runsIn(g10, g11);
    expect(runs.map((r) => [r[0], r[1]])).toEqual([[1, 1590], [1602, 2004], [2014, 2474], [2487, 3024], [3035, 3390], [3392, 3557]]);
    // the runs cover all of item 11 but the few marks at each of its tabs (5:25, 6:1, 6:4, 6:10, 6:20, 6:23)
    const covered = runs.reduce((n, r) => n + r[1] - r[0] + 1, 0);
    expect(covered).toBeGreaterThan(3557 - 70);
    // red: Common Melody's item 11 is in no long run of the Binder item 10
    const cm = norm(play(optOf(caseOf('11-vaetchanan-tri2')), styleOf(optOf(caseOf('11-vaetchanan-tri2')), CM)));
    expect(runsIn(g10, cm).filter((r) => r[1] - r[0] > 50)).toEqual([]);
  });
  it('item 1 is the line b205-1 sang in Common Melody: our Common Melody call is b205-1, our Binder call is b212-1', () => {
    const o = optOf(caseOf('1-chukkat-il-tri2'));
    expect(report(play(o, styleOf(o, CM)), golden('b205-1-chukkat-israel-triennial-2-cm.txt'))).toBe('byte-identical');
    expect(golden('b205-1-chukkat-israel-triennial-2-cm.txt')).not.toBe(golden(caseOf('1-chukkat-il-tri2').f));
  });
  it("item 6 (Masei Weekday (Chabad), Num 33:1-53) sings the journeys as b199-9 (Masei 2022 year 1, Num 33:1-49) does, piece by piece", () => {
    const g6 = norm(golden(caseOf('6-masei22-il-chabad').f)), g199 = norm(golden('b199-9-masei-israel-triennial-1-2022-binder.txt'));
    const runs = runsIn(g199, g6);
    expect(runs.map((r) => [r[0], r[1]])).toEqual([[1, 292], [303, 495], [506, 1082], [1094, 1561]]);
  });
}, 1800000);
