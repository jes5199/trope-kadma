// THE b205 + b206 GATE (reference batches 205 and 206, 2026-12-21: tt-handoff/shots/b205/README.txt and shots/b206/README.txt, SHA256SUMS
// verified (10 and 144 files); copies in tests/fixtures/golden/b205-1-* and b206-*), gated together.
// b205: one capture of phase 2 of the verify plan (docs/verify-plan.md), a reading played whole in "Ashkenazic - Common Melody".
// b206: the eleventh batch of phase 3, seventeen readings played whole in "Ashkenazic - Binder" (set in What you hear for the item's
// reading type: the Torah list for items 1-11, the Haftarah list for 12-17; *-style.png, all seventeen melody boxes pixel-identical).
// TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab ticked, toolbar Play from the first tab's w1 to
// the end, one speak call each (.times: one line each; the reference does not wait real time after Play), All Readings. Location In Israel
// for b205-1 (the radio clicked right after opening the picker), Diaspora for all of b206 (item 1 too). CAPTURE DAY 2026-12-21
// (b205 15:06-15:15 UTC), pinned, not the clock: the default range 1-Dec.-2025..10-Jan.-2028 (the same In Israel), -25 years
// 9-Dec.-2000..18-Jan.-2003 (b206-1), -3 years 10-Dec.-2022..18-Jan.-2025 (b206-6), -1 year 14-Dec.-2024..23-Jan.-2027 (b206-11),
// +2 years 11-Dec.-2027..19-Jan.-2030 (b206-9), -4 years 18-Dec.-2021..27-Jan.-2024 (b206-17) (range-bNNN-N.png = range-ref-*-21dec.png,
// AE 0). Triennial items: the row selected first, then the cycle dropdown (year 2; the picker shot shows the cycle box). Each item is
// opened from the picker row and line *-picker.png shows (rowOptions, Details = our tabs, *-top.png = the tab row).
//   b205-1  Chukkat 20-Jun-2026, In Israel, "Shabbat Triennial year 2" (Num 20:1-21:10), Common Melody   94,643 B  marks 0..2429
//   b206-1  Chukkat 30-Jun-2001 (-25 years) "Shabbat Triennial year 2" (Num 21:11-22:1)                     57,013 B  marks 0..1474
//        2  Chanukah 15-Dec-2025 > 22-Dec-2025 "Day 3 Weekday - Ashkenazim" (Num 7:24-35)                    20,928 B  marks 0..548
//        3  the same row, "Day 4 Weekday - Ashkenazim" (Num 7:30-41)                                          21,135 B  marks 0..553
//        4  the same row, "Day 5 Weekday - Ashkenazim" (Num 7:36-47)                                          21,024 B  marks 0..550
//        5  the same row, "Day 6 (Shabbat Mikeitz+Rosh Chodesh)" (Gen 41:1-44:17; Num 28:9-15; Num 7:42-47) 343,201 B  marks 0..8750
//        6  Chanukah 8-Dec-2023 > 15-Dec-2023 (-3 years) "Day 7 Weekday - Ashkenazim" (Num 7:48-59)          21,096 B  marks 0..552
//        7  Chanukah 2025 "Day 8 Weekday - Ashkenazim" (Num 7:54-8:4)                                         79,690 B  marks 0..2062
//        8  Pesach 2-Apr-2026 > 9-Apr-2026 "Diaspora - Day 1 (Weekday)" (Exo 12:21-51; Num 28:16-25)          82,195 B  marks 0..2105
//        9  Pesach 31-Mar-2029 > 7-Apr-2029 (+2 years) "Diaspora - Day 1 (Shabbat)" (the same verses, 8 tabs) 82,127 B  marks 0..2103
//       10  Pesach 2026 "Diaspora - Intermed. Day 4" (Num 9:1-14; Num 28:19-25)                              44,939 B  marks 0..1170
//       11  Pesach 13-Apr-2025 > 20-Apr-2025 (-1 year) "Diaspora - Day 7 (Shabbat)" (Exo 13:17-15:26; Num 28:19-25)
//                                                                                                             148,985 B  marks 0..3812
//       12  Noach 17-Oct-2026 "Haftarah: Sephardim and Chabad" (Isa 54:1-10)                                  21,746 B  marks 0..571
//       13  Vayeitzei 21-Nov-2026 "Haftarah: Most Ashkenazim (HOS12:13-14:10)"                                50,395 B  marks 0..1319
//       14  the same row, "Haftarah: Sephardim (HOS11:7-12:12)": its one tab reads HOS11:7-12:14 (Details and tab row, as ours)
//                                                                                                              34,303 B  marks 0..896
//       15  B'shalach 31-Jan-2026 "Haftarah: Ashkenazim" (Jud 4:4-5:31, the Song of Deborah)                 125,664 B  marks 0..3256
//       16  Ki Tissa 27-Feb-2027 "Haftarah: Most Ashkenazim" (1Ki 18:1-39)                                   107,212 B  marks 0..2777
//       17  Tzav 19-Mar-2022 (-4 years) "Haftarah" (Jer 7:21-8:3, 9:22-23; two sections)                      54,286 B  marks 0..1412
// All eighteen byte for byte at once; b206-14 is also what Vayeitzei's Chabad line sings (the same tab: pinned equal). Results: docs/OBSERVED.md "reference batches 205 and 206".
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

/** CAPTURE DAY (pinned, not the clock) and the ranges of that day the items were picked in (offset: label), all in Diaspora (the
 *  default range is the same In Israel: b205-1) */
const DAY = '2026-12-21';
const RANGES: Record<number, string> = { 0: '1-Dec.-2025..10-Jan.-2028', [-25]: '9-Dec.-2000..18-Jan.-2003', [-3]: '10-Dec.-2022..18-Jan.-2025',
  [-1]: '14-Dec.-2024..23-Jan.-2027', 2: '11-Dec.-2027..19-Jan.-2030', [-4]: '18-Dec.-2021..27-Jan.-2024' };
const RULE = '---------------------';
const TORAH_D = ['Kohen', 'Levi', 'Shlishi', 'Revii', 'Chamishi', 'Shishi', 'Shvii', 'Maftir'];
const TORAH_K = ['KOHEN', 'LEVI', 'SHLISHI', 'REVII', 'CHAMISHI', 'SHISHI', 'SHVII', 'MAFTIR'];
const SEVEN = ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir'];
const BOOK: Record<string, string> = { GEN: 'Gen', EXO: 'Exo', NUM: 'Num', ISA: 'Isa', HOS: 'Hos', JUD: 'Jud', '1KI': '1Ki', JER: 'Jer' };
/** the tab row's ranges as the *-top.png shots show them ("Gen. 41:53-42:18", "1Ki. 18:1-18:39") */
const top = (rs: string[]) => rs.map((r) => { const [a, b] = r.slice(3).split('-'); return `${BOOK[r.slice(0, 3)]}. ${a}-${b}`; });

const D = { loc: 'diaspora' as Locale }, I = { loc: 'israel' as Locale };
// b205-1-picker.png, In Israel: Chukkat to Shoftim 2026 (the D'varim/Deuteronomy header left out; as b204-2); In Israel Chukkat and
// Balak are two rows (Diaspora: Chukkat+Balak 27-Jun-2026)
const JUN26_IL = ['Chukkat 20-Jun-2026', 'Balak 27-Jun-2026', 'Fast of Tammuz 2-Jul-2026', 'Pinchas 4-Jul-2026', 'Mattot+Masei 11-Jul-2026',
  'Rosh Chodesh Av 15-Jul-2026', "D'varim 18-Jul-2026", "Tisha B'Av 23-Jul-2026", "Va'etchanan 25-Jul-2026", 'Eikev 1-Aug-2026', "R'eh 8-Aug-2026",
  'Rosh Chodesh Elul 13-Aug-2026/14-Aug-2026', 'Shoftim 15-Aug-2026'];
// b206-1-picker.png, -25 years: Korach to Shoftim 2001 (the D'varim/Deuteronomy header left out)
const JUN01 = ['Korach 23-Jun-2001', 'Chukkat 30-Jun-2001', 'Balak 7-Jul-2001', 'Fast of Tammuz 8-Jul-2001', 'Pinchas 14-Jul-2001', 'Mattot+Masei 21-Jul-2001',
  "D'varim 28-Jul-2001", "Tisha B'Av 29-Jul-2001", "Va'etchanan 4-Aug-2001", 'Eikev 11-Aug-2001', "R'eh 18-Aug-2001",
  'Rosh Chodesh Elul 19-Aug-2001/20-Aug-2001', 'Shoftim 25-Aug-2001'];
// b206-2 to 5 and 7-picker.png: Vayishlach 2025 to Yitro 2026 (the Sh'mot/Exodus header left out; as b204-17)
const DEC25 = ['Vayishlach 6-Dec-2025', 'Vayeishev 13-Dec-2025', 'Chanukah 15-Dec-2025 > 22-Dec-2025', 'Mikeitz 20-Dec-2025', 'Vayigash 27-Dec-2025',
  'Fast of Tevet 30-Dec-2025', 'Vaychi 3-Jan-2026', "Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026", 'Rosh Chodesh Shevat 19-Jan-2026', 'Bo 24-Jan-2026',
  "B'shalach 31-Jan-2026", 'Yitro 7-Feb-2026'];
// b206-6-picker.png, -3 years: Chanukah 2023 to Rosh Chodesh Adar I 2024 (the Sh'mot/Exodus header left out)
const DEC23 = ['Chanukah 8-Dec-2023 > 15-Dec-2023', 'Vayeishev 9-Dec-2023', 'Mikeitz 16-Dec-2023', 'Fast of Tevet 22-Dec-2023', 'Vayigash 23-Dec-2023',
  'Vaychi 30-Dec-2023', "Sh'mot 6-Jan-2024", 'Rosh Chodesh Shevat 11-Jan-2024', "Va'eira 13-Jan-2024", 'Bo 20-Jan-2024', "B'shalach 27-Jan-2024",
  'Yitro 3-Feb-2024', 'Rosh Chodesh Adar I 9-Feb-2024/10-Feb-2024'];
// b206-8 and 10-picker.png: Vayikra to Nasso 2026 (the B'midbar/Numbers header left out; as b202-15)
const APR26 = ['Vayikra 21-Mar-2026', 'Tzav 28-Mar-2026', 'Pesach 2-Apr-2026 > 9-Apr-2026', "Sh'mini 11-Apr-2026", 'Rosh Chodesh Iyyar 17-Apr-2026/18-Apr-2026',
  "Tazria+M'tzora 18-Apr-2026", "Acharei+K'doshim 25-Apr-2026", 'Emor 2-May-2026', "B'har+B'chukotai 9-May-2026", "B'midbar 16-May-2026",
  'Rosh Chodesh Sivan 17-May-2026', 'Shavuot 22-May-2026/23-May-2026', 'Nasso 30-May-2026'];
// b206-9-picker.png, +2 years: Vayikra to Shavuot 2029 (the list scrolled to its Vayikra/Leviticus header; the B'midbar/Numbers
// header left out)
const MAR29 = ['Vayikra 17-Mar-2029', 'Tzav 24-Mar-2029', 'Pesach 31-Mar-2029 > 7-Apr-2029', "Sh'mini 14-Apr-2029", 'Rosh Chodesh Iyyar 15-Apr-2029/16-Apr-2029',
  "Tazria+M'tzora 21-Apr-2029", "Acharei+K'doshim 28-Apr-2029", 'Emor 5-May-2029', "B'har+B'chukotai 12-May-2029", 'Rosh Chodesh Sivan 15-May-2029',
  "B'midbar 19-May-2029", 'Shavuot 20-May-2029/21-May-2029'];
// b206-11-picker.png, -1 year: Fast of Esther to Acharei+K'doshim 2025 (the Vayikra/Leviticus header left out)
const APR25 = ['Fast of Esther 13-Mar-2025', 'Purim 14-Mar-2025', 'Ki Tissa 15-Mar-2025', 'Vayakhel 22-Mar-2025', "P'kudei 29-Mar-2025",
  'Rosh Chodesh Nisan 30-Mar-2025', 'Vayikra 5-Apr-2025', 'Tzav 12-Apr-2025', 'Pesach 13-Apr-2025 > 20-Apr-2025', "Sh'mini 26-Apr-2025",
  'Rosh Chodesh Iyyar 28-Apr-2025/29-Apr-2025', "Tazria+M'tzora 3-May-2025", "Acharei+K'doshim 10-May-2025"];
// b206-12-picker.png: Simchat Torah to Chanukah 2026 (the B'reisheet/Genesis header left out)
const OCT26 = ['Simchat Torah 4-Oct-2026', "B'reisheet 10-Oct-2026", 'Rosh Chodesh Heshvan 11-Oct-2026/12-Oct-2026', 'Noach 17-Oct-2026', "Lech L'cha 24-Oct-2026",
  'Vayeira 31-Oct-2026', 'Chayei Sarah 7-Nov-2026', 'Rosh Chodesh Kislev 10-Nov-2026/11-Nov-2026', "Tol'dot 14-Nov-2026", 'Vayeitzei 21-Nov-2026',
  'Vayishlach 28-Nov-2026', 'Vayeishev 5-Dec-2026', 'Chanukah 5-Dec-2026 > 12-Dec-2026'];
// b206-13 and 14-picker.png: Vayeira to Vaychi 2026
const NOV26 = ['Vayeira 31-Oct-2026', 'Chayei Sarah 7-Nov-2026', 'Rosh Chodesh Kislev 10-Nov-2026/11-Nov-2026', "Tol'dot 14-Nov-2026", 'Vayeitzei 21-Nov-2026',
  'Vayishlach 28-Nov-2026', 'Vayeishev 5-Dec-2026', 'Chanukah 5-Dec-2026 > 12-Dec-2026', 'Rosh Chodesh Tevet 10-Dec-2026/11-Dec-2026', 'Mikeitz 12-Dec-2026',
  'Vayigash 19-Dec-2026', 'Fast of Tevet 20-Dec-2026', 'Vaychi 26-Dec-2026'];
// b206-15-picker.png: Vaychi to Purim 2026 (the Sh'mot/Exodus header left out; as b202-12)
const JAN26 = ['Vaychi 3-Jan-2026', "Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026", 'Rosh Chodesh Shevat 19-Jan-2026', 'Bo 24-Jan-2026', "B'shalach 31-Jan-2026",
  'Yitro 7-Feb-2026', 'Mishpatim 14-Feb-2026', 'Rosh Chodesh Adar 17-Feb-2026/18-Feb-2026', "T'rumah 21-Feb-2026", "T'tzaveh 28-Feb-2026", 'Fast of Esther 2-Mar-2026',
  'Purim 3-Mar-2026'];
// b206-16-picker.png: Yitro to Tzav 2027 (the Vayikra/Leviticus header left out)
const FEB27 = ['Yitro 30-Jan-2027', 'Mishpatim 6-Feb-2027', 'Rosh Chodesh Adar I 7-Feb-2027/8-Feb-2027', "T'rumah 13-Feb-2027", "T'tzaveh 20-Feb-2027",
  'Ki Tissa 27-Feb-2027', 'Vayakhel 6-Mar-2027', 'Rosh Chodesh Adar II 9-Mar-2027/10-Mar-2027', "P'kudei 13-Mar-2027", 'Vayikra 20-Mar-2027',
  'Fast of Esther 22-Mar-2027', 'Purim 23-Mar-2027', 'Tzav 27-Mar-2027'];
// b206-17-picker.png, -4 years: Fast of Esther to Rosh Chodesh Sivan 2022
const MAR22 = ['Fast of Esther 16-Mar-2022', 'Purim 17-Mar-2022', 'Tzav 19-Mar-2022', "Sh'mini 26-Mar-2022", 'Tazria 2-Apr-2022', "M'tzora 9-Apr-2022",
  'Pesach 16-Apr-2022 > 23-Apr-2022', 'Acharei 30-Apr-2022', 'Rosh Chodesh Iyyar 1-May-2022/2-May-2022', "K'doshim 7-May-2022", 'Emor 14-May-2022',
  "B'har 21-May-2022", "B'chukotai 28-May-2022", 'Rosh Chodesh Sivan 31-May-2022'];

/** a Shabbat row as its picker shot shows it: the Torah lines (the first on the cycle set), and the haftarot */
const shab = (loc: { loc: Locale }, iso: string, label: string, off: number, cycle: Cycle, torah: string[], haf: string[], around: string[], at: number): Row => ({
  ...loc, iso, label, off, cycle, shown: [[`Torah readings (${label})`, ...torah], [`Haftarah readings (${label})`, ...haf]], around, at });
const T2 = 'Shabbat Triennial year 2';
const tor = (first: string, after: string) => [first, `Shabbat afternoon (${after})`, 'Weekday'];
const H = ['Haftarah'];
const CHUKKAT_IL = shab(I, '2026-06-20', 'Chukkat', 0, 2, tor(T2, 'Balak'), H, JUN26_IL, 0);
const CHUKKAT01 = shab(D, '2001-06-30', 'Chukkat', -25, 2, tor(T2, 'Balak'), H, JUN01, 1);
const NOACH = shab(D, '2026-10-17', 'Noach', 0, 0, tor('Shabbat', "Lech L'Cha"), ['Haftarah: Most Ashkenazim', 'Haftarah: Sephardim and Chabad'], OCT26, 3);
const VAY_H = ['Haftarah: Most Ashkenazim (HOS12:13-14:10)', 'Haftarah: Some Ashkenazim (HOS12:13-14:10;JOE2:26-27)', 'Haftarah: Sephardim (HOS11:7-12:12)',
  'Haftarah: Chabad (HOS11:7-12:14)'];
const VAYEITZEI = shab(D, '2026-11-21', 'Vayeitzei', 0, 0, tor('Shabbat', 'Vayishlach'), VAY_H, NOV26, 4);
const BSHALACH = shab(D, '2026-01-31', "B'shalach", 0, 0, tor('Shabbat', 'Yitro'), ['Haftarah: Ashkenazim', 'Haftarah: Sephardim'], JAN26, 5);
const KITISSA = shab(D, '2027-02-27', 'Ki Tissa', 0, 0, tor('Shabbat', 'Vayakhel'), ['Haftarah: Most Ashkenazim', 'Haftarah: Sephardim and Chabad'], FEB27, 5);
const TZAV22 = shab(D, '2022-03-19', 'Tzav', -4, 0, tor('Shabbat', "Sh'mini"), ['Haftarah', 'Haftarah: Chabad'], MAR22, 2);
// b206-2 to 5 and 7-picker.png: the Chanukah 2025 row (day 6 is Shabbat Mikeitz and Rosh Chodesh; the list scrolls, its haftarah below
// the shot; as b204-17)
const CHANUKAH25: Row = { ...D, iso: '2025-12-15', label: 'Chanukah', off: 0, cycle: 0,
  shown: [['Torah readings (Chanukah)', 'Day 1 Weekday', 'Day 2 Weekday - Ashkenazim', 'Day 2 Weekday - Sephardim', 'Day 3 Weekday - Ashkenazim',
    'Day 3 Weekday - Sephardim', 'Day 4 Weekday - Ashkenazim', 'Day 4 Weekday - Sephardim', 'Day 5 Weekday - Ashkenazim', 'Day 5 Weekday - Sephardim',
    'Day 6 (Shabbat Mikeitz+Rosh Chodesh)', 'Day 7 Weekday - Rosh Chodesh', 'Day 8 Weekday - Ashkenazim', 'Day 8 Weekday - Sephardim'],
  ['Haftarah readings (Chanukah)', 'Haftarah: Shabbat Chanukah+Rosh Chodesh+Erev Rosh Chodesh']], around: DEC25, at: 2 };
// b206-6-picker.png (-3 years): the Chanukah 2023 row (day 2 is Shabbat Vayeishev, day 6 Rosh Chodesh on a weekday; its haftarah below
// the shot)
const CHANUKAH23: Row = { ...D, iso: '2023-12-08', label: 'Chanukah', off: -3, cycle: 0,
  shown: [['Torah readings (Chanukah)', 'Day 1 Weekday', 'Day 2 (Shabbat Vayeishev)', 'Day 3 Weekday - Ashkenazim', 'Day 3 Weekday - Sephardim',
    'Day 4 Weekday - Ashkenazim', 'Day 4 Weekday - Sephardim', 'Day 5 Weekday - Ashkenazim', 'Day 5 Weekday - Sephardim', 'Day 6 Weekday - Rosh Chodesh',
    'Day 7 Weekday - Ashkenazim', 'Day 7 Weekday - Sephardim', 'Day 8 Weekday - Ashkenazim', 'Day 8 Weekday - Sephardim'],
  ['Haftarah readings (Chanukah)', 'Haftarah: Shabbat Chanukah']], around: DEC23, at: 0 };
// b206-8, 9, 10 and 11-picker.png: the Pesach rows (the haftarah list scrolls: its last lines and the Megillah group below the shots).
// 2026 starts on a Thursday (Chol HaMoed has a Shabbat: three haftarot for it, the catalogue's "(Some - ...)" lines end in a space);
// 2029 starts on a Shabbat, 2025 on a Sunday (its day 7 a Shabbat)
const PES_MEG = ['Megillah readings (Pesach)', 'Shir HaShirim'];
const PES_H = ['Haftarah: Pesach Day 1', 'Haftarah: Pesach Day 2'], PES_H78 = ['Haftarah: Pesach Day 7 - Diaspora', 'Haftarah: Pesach Day 8'];
const PESACH26: Row = { ...D, iso: '2026-04-02', label: 'Pesach', off: 0, cycle: 0,
  shown: [['Torah readings (Pesach)', 'Diaspora - Day 1 (Weekday)', 'Diaspora - Day 2', 'Diaspora - Intermed. Day 1 (on Shabbat)', 'Diaspora - Intermed. Day 2 (on Sunday)',
    'Diaspora - Intermed. Day 3 (on Monday)', 'Diaspora - Intermed. Day 4', 'Diaspora - Day 7 (Weekday)', 'Diaspora - Day 8 (Weekday)', "Shabbat afternoon (Sh'mini)"],
  ['Haftarah readings (Pesach)', ...PES_H, 'Haftarah: Pesach Shabbat Chol HaMoed (Most congregations)', 'Haftarah: Pesach Shabbat Chol HaMoed (Some - EZE36:37-37:14) ',
    'Haftarah: Pesach Shabbat Chol HaMoed (Some - EZE37:1-37:17) ', 'Haftarah: Pesach Shabbat Chol HaMoed (Some - EZE36:37-37:17) ', ...PES_H78], PES_MEG],
  around: APR26, at: 2 };
const PES_EXC = ['Diaspora - Day 2', 'Diaspora - Intermed. Day 1 (except Shabbat)', 'Diaspora - Intermed. Day 2 (except Sunday)', 'Diaspora - Intermed. Day 3 (exc. Mon. or Shab.)',
  'Diaspora - Intermed. Day 4'];
const PESACH29: Row = { ...D, iso: '2029-03-31', label: 'Pesach', off: 2, cycle: 0,
  shown: [['Torah readings (Pesach)', 'Diaspora - Day 1 (Shabbat)', ...PES_EXC, 'Diaspora - Day 7 (Weekday)', 'Diaspora - Day 8 (Shabbat)', "Shabbat afternoon (Sh'mini)"],
    ['Haftarah readings (Pesach)', ...PES_H, ...PES_H78], PES_MEG], around: MAR29, at: 2 };
const PESACH25: Row = { ...D, iso: '2025-04-13', label: 'Pesach', off: -1, cycle: 0,
  shown: [['Torah readings (Pesach)', 'Diaspora - Day 1 (Weekday)', ...PES_EXC, 'Diaspora - Day 7 (Shabbat)', 'Diaspora - Day 8 (Weekday)', "Shabbat afternoon (Sh'mini)"],
    ['Haftarah readings (Pesach)', ...PES_H, ...PES_H78], PES_MEG], around: APR25, at: 8 };

/** the row's other lines (all groups) on the case's cycle, and for a cycle line (a "Shabbat..." line, Chanukah's "Day 6 (Shabbat
 *  ...)" too) the same row's Torah line on each other cycle year */
const isCycleLine = (text: string) => /^Shabbat( Triennial year \d)?$|\(Shabbat [^)]*\)$/.test(text);
/** a case; `names` = [tab keys, tab labels, Details names] where the reading's tabs are not the usual aliyot or sections */
const mk = (k: string, f: string, row: Row, text: string, type: 'Torah' | 'Haftarah', rs: string[], size: [number, number, number, string],
  melody = BINDER, names?: [string[], string[], string[]], more: Other[] = []): Case => {
  const n: [string[], string[], string[]] = names ?? (type === 'Torah' ? [TORAH_K, SEVEN, TORAH_D]
    : [rs.map((_, i) => `R${i + 1}`), rs.map((_, i) => `Section ${i + 1}`), rs.map((_, i) => `Reading section ${i + 1}`)]);
  return { k, f, bytes: size[0], last: size[1], ends: size[2], sha: size[3], row, text, type, melody,
    tabs: rs.map((r, i) => `${n[0][i]}=${r}`), labels: n[1].slice(0, rs.length), top: top(rs),
    details: [`${row.label}: ${text}`, type, RULE, ...rs.map((r, i) => `${n[2][i]}: ${r}`)], neighbours: more };
};
const MAFTIR6: [string[], string[], string[]] = [[...TORAH_K.slice(0, 5), 'MAFTIR'], [...SEVEN.slice(0, 5), 'Maftir'], [...TORAH_D.slice(0, 5), 'Maftir']];
const CASES: Case[] = [
  mk('b205-1-chukkat-israel-tri2', 'b205-1-chukkat-israel-triennial-2-cm.txt', CHUKKAT_IL, T2, 'Torah',
    ['NUM20:1-20:6', 'NUM20:7-20:13', 'NUM20:14-20:17', 'NUM20:18-20:21', 'NUM20:22-21:3', 'NUM21:4-21:7', 'NUM21:8-21:10', 'NUM21:8-21:10'],
    [94643, 2429, 42, 'b8ede36b42f5ba02243d5e90406210d1b8599571f80a24281dbd1883c3b21445'], CM),
  mk('1-chukkat-tri2-2001', 'b206-1-chukkat-triennial-2-2001-binder.txt', CHUKKAT01, T2, 'Torah',
    ['NUM21:11-21:13', 'NUM21:14-21:16', 'NUM21:17-21:20', 'NUM21:21-21:25', 'NUM21:26-21:28', 'NUM21:29-21:33', 'NUM21:34-22:1', 'NUM21:34-22:1'],
    [57013, 1474, 29, 'b05c721493d4ffebd49eb7893c1a15763dca463631f3499f5160551aafd7879f']),
  mk('2-chanukah-3-ashk', 'b206-2-chanukah-day-3-weekday-ashkenazim-binder.txt', CHANUKAH25, 'Day 3 Weekday - Ashkenazim', 'Torah',
    ['NUM7:24-7:26', 'NUM7:27-7:29', 'NUM7:30-7:35'], [20928, 548, 12, '5837a8b7d600eaa07eeafd731fa007369ab391d802d8c12fb9d5de4dc0968574']),
  mk('3-chanukah-4-ashk', 'b206-3-chanukah-day-4-weekday-ashkenazim-binder.txt', CHANUKAH25, 'Day 4 Weekday - Ashkenazim', 'Torah',
    ['NUM7:30-7:32', 'NUM7:33-7:35', 'NUM7:36-7:41'], [21135, 553, 12, 'b85a22ea399faa32da81a7c5f36270ecdb774df9199674f69168fa70470e1f0c']),
  mk('4-chanukah-5-ashk', 'b206-4-chanukah-day-5-weekday-ashkenazim-binder.txt', CHANUKAH25, 'Day 5 Weekday - Ashkenazim', 'Torah',
    ['NUM7:36-7:38', 'NUM7:39-7:41', 'NUM7:42-7:47'], [21024, 550, 12, 'b9717b380d51039367c008e914794973302d16d29bfe2f7f35a5e49e914fa6ae']),
  mk('5-chanukah-6-shabbat-mikeitz-rc', 'b206-5-chanukah-day-6-shabbat-mikeitz-rosh-chodesh-binder.txt', CHANUKAH25, 'Day 6 (Shabbat Mikeitz+Rosh Chodesh)', 'Torah',
    ['GEN41:1-41:14', 'GEN41:15-41:38', 'GEN41:39-41:52', 'GEN41:53-42:18', 'GEN42:19-43:15', 'GEN43:16-44:17', 'NUM28:9-28:15', 'NUM7:42-7:47'],
    [343201, 8750, 159, 'c124570da21f5114b2f11e7d3f5dd4304971c3842724fcc4e0ca67158303a593']),
  mk('6-chanukah-7-ashk-2023', 'b206-6-chanukah-day-7-weekday-ashkenazim-2023-binder.txt', CHANUKAH23, 'Day 7 Weekday - Ashkenazim', 'Torah',
    ['NUM7:48-7:50', 'NUM7:51-7:53', 'NUM7:54-7:59'], [21096, 552, 12, 'a3fb8ad5955da058be772ab4b80b06df65f0a833d00d29cc671ef248531fe02f']),
  mk('7-chanukah-8-ashk', 'b206-7-chanukah-day-8-weekday-ashkenazim-binder.txt', CHANUKAH25, 'Day 8 Weekday - Ashkenazim', 'Torah',
    ['NUM7:54-7:56', 'NUM7:57-7:59', 'NUM7:60-8:4'], [79690, 2062, 40, '0293d5a0817c100c53ea74a239f5cdb79eccd2b1624352fd14d591b1e3d940b8']),
  mk('8-pesach-1-weekday', 'b206-8-pesach-diaspora-day-1-weekday-binder.txt', PESACH26, 'Diaspora - Day 1 (Weekday)', 'Torah',
    ['EXO12:21-12:24', 'EXO12:25-12:28', 'EXO12:29-12:36', 'EXO12:37-12:42', 'EXO12:43-12:51', 'NUM28:16-28:25'],
    [82195, 2105, 41, '3bc865095c22d35deed3560ce55949114081da499169ed1d67c06e8257a48ead'], BINDER, MAFTIR6),
  mk('9-pesach-1-shabbat-2029', 'b206-9-pesach-diaspora-day-1-shabbat-2029-binder.txt', PESACH29, 'Diaspora - Day 1 (Shabbat)', 'Torah',
    ['EXO12:21-12:24', 'EXO12:25-12:28', 'EXO12:29-12:32', 'EXO12:33-12:36', 'EXO12:37-12:42', 'EXO12:43-12:47', 'EXO12:48-12:51', 'NUM28:16-28:25'],
    [82127, 2103, 41, '810945a691e18b2bf2136067d1f6a2f74e32449d1f71c7c52bb77ee8a511818b']),
  mk('10-pesach-intermed-4', 'b206-10-pesach-diaspora-intermed-day-4-binder.txt', PESACH26, 'Diaspora - Intermed. Day 4', 'Torah',
    ['NUM9:1-9:5', 'NUM9:6-9:8', 'NUM9:9-9:14', 'NUM28:19-28:25'], [44939, 1170, 21, 'aadc9fbd6c0c15fc290ff4aa720128cbffb40d136fbad3585d39ddcb08a96d6b']),
  mk('11-pesach-7-shabbat-2025', 'b206-11-pesach-diaspora-day-7-shabbat-2025-binder.txt', PESACH25, 'Diaspora - Day 7 (Shabbat)', 'Torah',
    ['EXO13:17-13:19', 'EXO13:20-13:22', 'EXO14:1-14:4', 'EXO14:5-14:8', 'EXO14:9-14:14', 'EXO14:15-14:25', 'EXO14:26-15:26', 'NUM28:19-28:25'],
    [148985, 3812, 70, '03468b5274ab028c0d3199991af6acca3da1eb306b67891f523263a1e9cdbd7e']),
  mk('12-noach-haftarah-seph-chabad', 'b206-12-noach-haftarah-sephardim-chabad-binder.txt', NOACH, 'Haftarah: Sephardim and Chabad', 'Haftarah',
    ['ISA54:1-54:10'], [21746, 571, 10, '9e86bb08de04300aa47c8ecb4abe8f785bb56c416dcdede2317cab52a5d15080']),
  mk('13-vayeitzei-haftarah-most-ashk', 'b206-13-vayeitzei-haftarah-most-ashkenazim-binder.txt', VAYEITZEI, 'Haftarah: Most Ashkenazim (HOS12:13-14:10)', 'Haftarah',
    ['HOS12:13-14:10'], [50395, 1319, 28, 'e255075729158b24be4f2b760e9202de1476851bc0fa7f45cc58d6370a54a529']),
  // the line names HOS11:7-12:12; its one tab (Details and the tab row, the original's and ours) reads HOS11:7-12:14
  mk('14-vayeitzei-haftarah-seph', 'b206-14-vayeitzei-haftarah-sephardim-binder.txt', VAYEITZEI, 'Haftarah: Sephardim (HOS11:7-12:12)', 'Haftarah',
    ['HOS11:7-12:14'], [34303, 896, 19, '3fd6a0115ce6e38c49af4323f97ac408b79a3d23f5d750468f0b8781f8ec5440']),
  mk('15-bshalach-haftarah-ashk', 'b206-15-bshalach-haftarah-ashkenazim-binder.txt', BSHALACH, 'Haftarah: Ashkenazim', 'Haftarah',
    ['JUD4:4-5:31'], [125664, 3256, 52, 'dfdafc16a73126af8a91af3668868e12f6d02b62e385ba8996b678c35288baf2']),
  mk('16-ki-tissa-haftarah-most-ashk', 'b206-16-ki-tissa-haftarah-most-ashkenazim-binder.txt', KITISSA, 'Haftarah: Most Ashkenazim', 'Haftarah',
    ['1KI18:1-18:39'], [107212, 2777, 39, '87daf04f1b4c04912d468451a9fc072883c393c4b25184f634f1d65916ee6083']),
  mk('17-tzav-haftarah-2022', 'b206-17-tzav-haftarah-2022-binder.txt', TZAV22, 'Haftarah', 'Haftarah',
    ['JER7:21-8:3', 'JER9:22-9:23'], [54286, 1412, 19, '4981d0862c872d1efb3b39d60f8197f1f8e494a57f4422fba552e5dea8047a70']),
];
const ROWS = CASES.map((c) => c.row);
/** neighbour lines that sing the captured string too (pinned equal, not red); found by the red check below, which pins every
 *  equal neighbour here. Vayeitzei's Chabad haftarah "(HOS11:7-12:14)" opens the very tab the Sephardim line opens (its label
 *  names 12:12, its tab reads 12:14), so it sings b206-14 */
const SAME: [string, Other][] = [['14-vayeitzei-haftarah-seph', { text: 'Haftarah: Chabad (HOS11:7-12:14)' }]];
const SAME_N = 1;
const TITLE = 'b205 + b206: Chukkat Triennial year 2 In Israel whole in Common Melody; phase 3, seventeen readings whole in Binder (Chukkat Triennial year 2 2001, six Chanukah days, four Pesach days, six haftarot)';

// ---- the shared body (speak-b204's, with a melody per case) ----
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => line(c.row, c.text, c.row.cycle);
const otherOf = (c: Case, n: Other) => line(n.iso ? { ...c.row, iso: n.iso, label: n.label ?? c.row.label } : c.row, n.text, n.cycle ?? c.row.cycle);
const rangeOn = (o: number, loc: Locale = 'diaspora', day = DAY) => pickerRange(absFromIso(day), o, loc);
const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const rowsIn = (o: number, loc: Locale) => { const r = rangeOn(o, loc); return pickerRows(r.from, r.to, loc, 'all').map((x) => `${x.label} ${x.dates}`); };
const groupsOf = (row: Row, cy: Cycle = row.cycle) => rowOf(row, cy).groups.map((g) => [g.title, ...g.items.map((i) => i.label)]);
const isSame = (k: string, n: Other) => SAME.some(([k2, n2]) => k2 === k && JSON.stringify(n2) === JSON.stringify(n));
/** every neighbour: `more`, the row's other lines (all groups), and for a cycle line the same row's Torah line on the other years */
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
      // What you hear (*-style.png): one melody box, set to the item's melody for its reading type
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
    // the default range is the same In Israel (b205-1; range-b205-1.png = range-ref-default-21dec.png)
    expect(lab(rangeOn(0, 'israel'))).toBe(RANGES[0]);
    for (const row of ROWS) {
      const rs = rowsIn(row.off, row.loc), i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} ${row.iso}`).toEqual(row.around);
    }
    // red: the day before shows other ranges; the neighbouring offsets are other ranges; a row of another range is not in the default
    for (const o of Object.keys(RANGES).map(Number)) {
      expect(lab(rangeOn(o, 'diaspora', '2026-12-20')), `offset ${o} on 20-Dec`).not.toBe(RANGES[o]);
      for (const x of [o - 1, o + 1]) expect(lab(rangeOn(x)), `offset ${x}`).not.toBe(RANGES[o]);
    }
    for (const row of ROWS.filter((r) => r.off !== 0)) expect(rowsIn(0, row.loc), row.label).not.toContain(row.around[row.at]);
    // red: the location matters: In Israel 2026 Chukkat is its own row (Diaspora: Chukkat+Balak); in Diaspora the list is not the shot's
    const il = ROWS.filter((r) => r.loc === 'israel');
    expect(il.length).toBe(1);
    for (const row of il) {
      const rs = rowsIn(row.off, 'diaspora'), i = rs.indexOf(row.around[row.at]);
      expect(i < 0 ? [] : rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} in Diaspora`).not.toEqual(row.around);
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
    expect(tri.length).toBe(2);
    for (const r of tri) for (const cy of [1, 2, 3] as const) expect(groupsOf(r, cy)[0], `${r.label} ${cy}`).toContain(`Shabbat Triennial year ${cy}`);
    expect(seen).toBeGreaterThanOrEqual(3 * tri.length);
  });
  it('pinned equal: neighbour lines that sing the captured string (the same tab on another line of the row)', () => {
    expect(SAME.length).toBe(SAME_N);
    for (const [k, n] of SAME) {
      const c = caseOf(k);
      expect(neighboursOf(c), k).toContainEqual(n);
      expect(tabParts(otherOf(c, n)).map((t) => `${t.key}=${t.raw}`), k).toEqual(c.tabs);
      expect(report(play(otherOf(c, n), styleOf(otherOf(c, n), c.melody)), golden(c.f)), `${k} vs ${JSON.stringify(n)}`).toBe('byte-identical');
    }
  });
  it('red: a golden against two other Ashkenazic melodies (Binder: Common Melody and Spiro; Common Melody: Binder and Spiro), a neighbour line (the row\'s other lines, the other cycle years) and a one-byte change is not byte-identical', () => {
    const found: [string, Other][] = [];
    for (const c of CASES) {
      const o = optOf(c), g = golden(c.f);
      const others = c.melody === BINDER ? [CM, SPIRO] : [BINDER, SPIRO];
      for (const other of others) {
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
