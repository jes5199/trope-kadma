// THE b202 GATE (reference batch 202, 2026-12-21: tt-handoff/shots/b202/README.txt, SHA256SUMS verified (142 files); copies in
// tests/fixtures/golden/b202-*). The seventh batch of phase 3 of the verify plan (docs/verify-plan.md): readings played whole in
// "Ashkenazic - Binder" (set in What you hear for the item's reading type, Torah or Haftarah; *-style.png, all seventeen melody boxes
// pixel-identical). TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab ticked, toolbar Play from
// the first tab's w1 to the end, one speak call each (.times: one line each; the reference does not wait real time after Play), All
// Readings, Diaspora. CAPTURE DAY 2026-12-21 (03:11-06:17 UTC), pinned, not the clock: the default range 1-Dec.-2025..10-Jan.-2028,
// -1 year 14-Dec.-2024..23-Jan.-2027, +1 year 26-Dec.-2026..3-Feb.-2029 (range-b202-N.png = range-ref-*-21dec.png, AE 0). Item 5's
// first attempt was skipped by the reference's range gate: on 20-Dec the +1 year range was 20-Dec.-2026..28-Jan.-2029 (one row more, the
// Fast of Tevet 2026, so the Chukkat 2028 row sat one line lower); it was re-shot against a fresh 21-Dec +1 year ref. Triennial items:
// the row selected first, then the cycle dropdown (year N; the picker shot shows the cycle box). Each catalogue item is opened from
// the picker row and line *-picker.png shows (rowOptions, Details = our tabs, *-top.png = the tab row).
//    1  B'chukotai 29-May-2027 "Shabbat Triennial year 1" (Lev 26:3-27:15)                            130,252 B  marks 0..3326
//    2  B'ha'alotcha 6-Jun-2026 "Shabbat Triennial year 1" (Num 8:1-9:14)                              96,903 B  marks 0..2474
//    3  Sh'lach 13-Jun-2026 "Shabbat Triennial year 1" (Num 13:1-14:7)                                 78,383 B  marks 0..2012
//    4  Korach 20-Jun-2026 "Shabbat Triennial year 1" (Num 16:1-17:15)                                124,817 B  marks 0..3201
//    5  Chukkat 1-Jul-2028 (+1 year) "Shabbat" (Num 19:1-22:1)                                        197,836 B  marks 0..5045
//    6  Chukkat 5-Jul-2025 (-1 year) "Shabbat Triennial year 2" (Num 20:22-22:1)                       96,783 B  marks 0..2478
//    7  Chukkat+Balak 27-Jun-2026 "Shabbat" (Num 19:1-25:9)                                           416,603 B  marks 0..10588
//    8  Ki Teitzei 22-Aug-2026 "Shabbat Triennial year 1" (Deu 21:10-23:7)                            122,496 B  marks 0..3157
//    9  Nitzavim+Vayeilech 5-Sep-2026 "Shabbat" (Deu 29:9-31:30)                                      204,918 B  marks 0..5255
//   10  Yom Kippur 21-Sep-2026 "Minchah-Standard Melody (Mishk. Hanefesh)" (Lev 16:29-34, 19:1-18, 19:32-37)
//                                                                                                     55,694 B  marks 0..1434
//   11  Noach 17-Oct-2026 "Haftarah: Most Ashkenazim" (Isa 54:1-55:5)                                  46,818 B  marks 0..1223
//   12  Sh'mot 10-Jan-2026 "Haftarah: Sephardim" (Jer 1:1-2:3)                                         50,252 B  marks 0..1312
//   13  P'kudei 13-Mar-2027 "Haftarah: Ashkenazim" (1Ki 7:51-8:21)                                     57,283 B  marks 0..1487
//   14  Acharei 1-May-2027 "Haftarah: Sephardim" (Eze 22:1-16)                                         29,433 B  marks 0..774
//   15  Acharei+K'doshim 25-Apr-2026 "Haftarah: Sephardim and Italian" (Eze 20:2-20)                   49,956 B  marks 0..1304
//   16  Ha'azinu 4-Oct-2025 (-1 year) "Haftarah" (2Sa 22:1-51)                                         62,690 B  marks 0..1634
//   17  Custom Torah, Rishon = LEV13:54-13:55 and nothing else (b202-17-dialog0/dialog.png), unnamed, not saved, opened
//       ("Customized reading", one tab Lev. 13:54-13:55), Play from w1                                    5,339 B  marks 0..139
// Item 10 is not b143-7's line ("Alt. Mishk. Hanefesh", the deliberate improvement of bead tt-w8ej): that line is only a neighbour red
// here. Results: docs/OBSERVED.md "reference batch 202".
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
import { CUSTOM_TYPES, UNSAVED_TITLE, customCatalog, customType, openedName, rangeProblem } from '../../src/core/custom/custom';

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

/** CAPTURE DAY (pinned, not the clock) and the ranges of that day the items were picked in */
const DAY = '2026-12-21';
const RANGES: Record<number, string> = { 0: '1-Dec.-2025..10-Jan.-2028', [-1]: '14-Dec.-2024..23-Jan.-2027', 1: '26-Dec.-2026..3-Feb.-2029' };
const RULE = '---------------------';
const TORAH_D = ['Kohen', 'Levi', 'Shlishi', 'Revii', 'Chamishi', 'Shishi', 'Shvii', 'Maftir'];
const TORAH_K = ['KOHEN', 'LEVI', 'SHLISHI', 'REVII', 'CHAMISHI', 'SHISHI', 'SHVII', 'MAFTIR'];
const SEVEN = ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir'];
const BOOK: Record<string, string> = { LEV: 'Lev', NUM: 'Num', DEU: 'Deu', ISA: 'Isa', JER: 'Jer', '1KI': '1Ki', EZE: 'Eze', '2SA': '2Sa' };
/** the tab row's ranges as the *-top.png shots show them ("Num. 8:1-8:4", "1Ki. 7:51-8:21") */
const top = (rs: string[]) => rs.map((r) => { const [a, b] = r.slice(3).split('-'); return `${BOOK[r.slice(0, 3)]}. ${a}-${b}`; });

const D = { loc: 'diaspora' as Locale };
// b202-1-picker.png (default range, year 1): Pesach to Sh'lach 2027 (the B'midbar/Numbers header left out)
const MAY27 = ['Pesach 22-Apr-2027 > 29-Apr-2027', 'Acharei 1-May-2027', 'Rosh Chodesh Iyyar 7-May-2027/8-May-2027', "K'doshim 8-May-2027", 'Emor 15-May-2027',
  "B'har 22-May-2027", "B'chukotai 29-May-2027", "B'midbar 5-Jun-2027", 'Rosh Chodesh Sivan 6-Jun-2027', 'Shavuot 11-Jun-2027/12-Jun-2027', 'Nasso 19-Jun-2027',
  "B'ha'alotcha 26-Jun-2027", "Sh'lach 3-Jul-2027"];
// b202-2, 3, 4 and 7-picker.png (default range): Shavuot to Tisha B'Av 2026 (the D'varim/Deuteronomy header left out)
const JUN26 = ['Shavuot 22-May-2026/23-May-2026', 'Nasso 30-May-2026', "B'ha'alotcha 6-Jun-2026", "Sh'lach 13-Jun-2026", 'Rosh Chodesh Tammuz 15-Jun-2026/16-Jun-2026',
  'Korach 20-Jun-2026', 'Chukkat+Balak 27-Jun-2026', 'Fast of Tammuz 2-Jul-2026', 'Pinchas 4-Jul-2026', 'Mattot+Masei 11-Jul-2026', 'Rosh Chodesh Av 15-Jul-2026',
  "D'varim 18-Jul-2026", "Tisha B'Av 23-Jul-2026"];
// b202-5-picker.png (+1 year): Rosh Chodesh Sivan to Mattot+Masei 2028 (the B'midbar/Numbers header left out); Korach and Rosh Chodesh
// Tammuz both on 24-Jun-2028
const JUL28 = ['Rosh Chodesh Sivan 26-May-2028', "B'midbar 27-May-2028", 'Shavuot 31-May-2028/1-Jun-2028', 'Nasso 3-Jun-2028', "B'ha'alotcha 10-Jun-2028",
  "Sh'lach 17-Jun-2028", 'Korach 24-Jun-2028', 'Rosh Chodesh Tammuz 24-Jun-2028/25-Jun-2028', 'Chukkat 1-Jul-2028', 'Balak 8-Jul-2028', 'Fast of Tammuz 11-Jul-2028',
  'Pinchas 15-Jul-2028', 'Mattot+Masei 22-Jul-2028'];
// b202-6-picker.png (-1 year, year 2): Korach to Shoftim 2025 (the D'varim/Deuteronomy header left out)
const JUL25 = ['Korach 28-Jun-2025', 'Chukkat 5-Jul-2025', 'Balak 12-Jul-2025', 'Fast of Tammuz 13-Jul-2025', 'Pinchas 19-Jul-2025', 'Mattot+Masei 26-Jul-2025',
  "D'varim 2-Aug-2025", "Tisha B'Av 3-Aug-2025", "Va'etchanan 9-Aug-2025", 'Eikev 16-Aug-2025', "R'eh 23-Aug-2025", 'Rosh Chodesh Elul 24-Aug-2025/25-Aug-2025',
  'Shoftim 30-Aug-2025'];
// b202-8-picker.png (default range, year 1): D'varim to Yom Kippur 2026
const AUG26 = ["D'varim 18-Jul-2026", "Tisha B'Av 23-Jul-2026", "Va'etchanan 25-Jul-2026", 'Eikev 1-Aug-2026', "R'eh 8-Aug-2026", 'Rosh Chodesh Elul 13-Aug-2026/14-Aug-2026',
  'Shoftim 15-Aug-2026', 'Ki Teitzei 22-Aug-2026', 'Ki Tavo 29-Aug-2026', 'Nitzavim+Vayeilech 5-Sep-2026', 'Rosh Hashanah 12-Sep-2026/13-Sep-2026',
  'Fast of Gedalia 14-Sep-2026', "Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026'];
// b202-9-picker.png (default range): Shoftim to Simchat Torah 2026
const SEP26 = ['Shoftim 15-Aug-2026', 'Ki Teitzei 22-Aug-2026', 'Ki Tavo 29-Aug-2026', 'Nitzavim+Vayeilech 5-Sep-2026', 'Rosh Hashanah 12-Sep-2026/13-Sep-2026',
  'Fast of Gedalia 14-Sep-2026', "Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026', "V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026", 'Sukkot 26-Sep-2026 > 1-Oct-2026',
  'Hoshana Rabbah 2-Oct-2026', "Sh'mini Atzeret 3-Oct-2026", 'Simchat Torah 4-Oct-2026'];
// b202-10-picker.png (default range): Ha'azinu to Chayei Sarah 2026 (the B'reisheet/Genesis header left out)
const OCT26 = ["Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026', "V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026", 'Sukkot 26-Sep-2026 > 1-Oct-2026',
  'Hoshana Rabbah 2-Oct-2026', "Sh'mini Atzeret 3-Oct-2026", 'Simchat Torah 4-Oct-2026', "B'reisheet 10-Oct-2026", 'Rosh Chodesh Heshvan 11-Oct-2026/12-Oct-2026',
  'Noach 17-Oct-2026', "Lech L'cha 24-Oct-2026", 'Vayeira 31-Oct-2026', 'Chayei Sarah 7-Nov-2026'];
// b202-11-picker.png (default range): Simchat Torah to Chanukah 2026 (the B'reisheet/Genesis header left out)
const NOV26 = ['Simchat Torah 4-Oct-2026', "B'reisheet 10-Oct-2026", 'Rosh Chodesh Heshvan 11-Oct-2026/12-Oct-2026', 'Noach 17-Oct-2026', "Lech L'cha 24-Oct-2026",
  'Vayeira 31-Oct-2026', 'Chayei Sarah 7-Nov-2026', 'Rosh Chodesh Kislev 10-Nov-2026/11-Nov-2026', "Tol'dot 14-Nov-2026", 'Vayeitzei 21-Nov-2026',
  'Vayishlach 28-Nov-2026', 'Vayeishev 5-Dec-2026', 'Chanukah 5-Dec-2026 > 12-Dec-2026'];
// b202-12-picker.png (default range): Vaychi to Purim 2026 (the Sh'mot/Exodus header left out)
const JAN26 = ['Vaychi 3-Jan-2026', "Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026", 'Rosh Chodesh Shevat 19-Jan-2026', 'Bo 24-Jan-2026', "B'shalach 31-Jan-2026",
  'Yitro 7-Feb-2026', 'Mishpatim 14-Feb-2026', 'Rosh Chodesh Adar 17-Feb-2026/18-Feb-2026', "T'rumah 21-Feb-2026", "T'tzaveh 28-Feb-2026", 'Fast of Esther 2-Mar-2026',
  'Purim 3-Mar-2026'];
// b202-13-picker.png (default range): Vayakhel to Acharei 2027 (the Vayikra/Leviticus header left out)
const MAR27 = ['Vayakhel 6-Mar-2027', 'Rosh Chodesh Adar II 9-Mar-2027/10-Mar-2027', "P'kudei 13-Mar-2027", 'Vayikra 20-Mar-2027', 'Fast of Esther 22-Mar-2027',
  'Purim 23-Mar-2027', 'Tzav 27-Mar-2027', "Sh'mini 3-Apr-2027", 'Rosh Chodesh Nisan 8-Apr-2027', 'Tazria 10-Apr-2027', "M'tzora 17-Apr-2027",
  'Pesach 22-Apr-2027 > 29-Apr-2027', 'Acharei 1-May-2027'];
// b202-14-picker.png (default range): Purim to B'chukotai 2027
const APR27 = ['Purim 23-Mar-2027', 'Tzav 27-Mar-2027', "Sh'mini 3-Apr-2027", 'Rosh Chodesh Nisan 8-Apr-2027', 'Tazria 10-Apr-2027', "M'tzora 17-Apr-2027",
  'Pesach 22-Apr-2027 > 29-Apr-2027', 'Acharei 1-May-2027', 'Rosh Chodesh Iyyar 7-May-2027/8-May-2027', "K'doshim 8-May-2027", 'Emor 15-May-2027',
  "B'har 22-May-2027", "B'chukotai 29-May-2027"];
// b202-15-picker.png (default range): Vayikra to Nasso 2026 (the B'midbar/Numbers header left out)
const APR26 = ['Vayikra 21-Mar-2026', 'Tzav 28-Mar-2026', 'Pesach 2-Apr-2026 > 9-Apr-2026', "Sh'mini 11-Apr-2026", 'Rosh Chodesh Iyyar 17-Apr-2026/18-Apr-2026',
  "Tazria+M'tzora 18-Apr-2026", "Acharei+K'doshim 25-Apr-2026", 'Emor 2-May-2026', "B'har+B'chukotai 9-May-2026", "B'midbar 16-May-2026",
  'Rosh Chodesh Sivan 17-May-2026', 'Shavuot 22-May-2026/23-May-2026', 'Nasso 30-May-2026'];
// b202-16-picker.png (-1 year): Fast of Gedalia to Lech L'cha 2025 (the B'reisheet/Genesis header left out)
const OCT25 = ['Fast of Gedalia 25-Sep-2025', 'Vayeilech 27-Sep-2025', 'Yom Kippur 2-Oct-2025', "Ha'azinu 4-Oct-2025",
  "V'zot Hab'rachah Mon,Thu+Shab from 6-Oct-2025", 'Sukkot 7-Oct-2025 > 12-Oct-2025', 'Hoshana Rabbah 13-Oct-2025', "Sh'mini Atzeret 14-Oct-2025",
  'Simchat Torah 15-Oct-2025', "B'reisheet 18-Oct-2025", 'Rosh Chodesh Heshvan 22-Oct-2025/23-Oct-2025', 'Noach 25-Oct-2025', "Lech L'cha 1-Nov-2025"];

/** a Shabbat row as its picker shot shows it: the Torah lines (the first on the cycle set), and the haftarot */
const shab = (iso: string, label: string, off: number, cycle: Cycle, torah: string[], haf: string[], around: string[], at: number): Row => ({
  ...D, iso, label, off, cycle, shown: [[`Torah readings (${label})`, ...torah], [`Haftarah readings (${label})`, ...haf]], around, at });
const T1 = 'Shabbat Triennial year 1';
const tor = (first: string, after: string) => [first, `Shabbat afternoon (${after})`, 'Weekday'];
const H = ['Haftarah'];
const BCHUKOTAI = shab('2027-05-29', "B'chukotai", 0, 1, tor(T1, "B'midbar"), H, MAY27, 6);
const BHAALOTCHA = shab('2026-06-06', "B'ha'alotcha", 0, 1, tor(T1, "Sh'lach"), H, JUN26, 2);
const SHLACH = shab('2026-06-13', "Sh'lach", 0, 1, tor(T1, 'Korach'), H, JUN26, 3);
const KORACH = shab('2026-06-20', 'Korach', 0, 1, tor(T1, 'Chukkat'), H, JUN26, 5);
const CHUKKAT28 = shab('2028-07-01', 'Chukkat', 1, 0, tor('Shabbat', 'Balak'), H, JUL28, 8);
const CHUKKAT25 = shab('2025-07-05', 'Chukkat', -1, 2, tor('Shabbat Triennial year 2', 'Balak'), H, JUL25, 1);
const CHBALAK = shab('2026-06-27', 'Chukkat+Balak', 0, 0, tor('Shabbat', 'Pinchas'), H, JUN26, 6);
const KITEITZEI = shab('2026-08-22', 'Ki Teitzei', 0, 1, tor(T1, 'Ki Tavo'), ['Haftarah', "Haftarah for 14th of Elul (with R'eh Haftarah - some congregations)"], AUG26, 7);
const NITZVAY = shab('2026-09-05', 'Nitzavim+Vayeilech', 0, 0, ['Shabbat', "Shabbat afternoon - Ashkenazim (Ha'azinu)", "Shabbat afternoon - Sephardim (Ha'azinu)",
  'Weekday'], H, SEP26, 3);
// b202-10-picker.png: the Torah list scrolls (its first five lines above the shot; as b131-4's YK row)
const YK: Row = { ...D, iso: '2026-09-21', label: 'Yom Kippur', off: 0, cycle: 0,
  shown: [['Torah readings (Yom Kippur)', 'Shacharit-Holiday Melody', 'Shacharit-Standard Melody', 'Shacharit-Some Sephardim-Standard Melody',
    'Shacharit Reform Alt.-Holiday Melody', 'Shacharit Reform  Alt.-Standard Melody', 'Minchah-Standard Melody (Many Congregations)',
    'Minchah-Standard Melody - Some Sephardim', 'Minchah-Holiday Melody (Some Congregations)',
    'Minchah-Standard Melody (Alt. Harlow Machzor and Lev Shalem)', 'Minchah-Standard Melody (Alt. Machzor Hadash)',
    'Minchah-Standard Melody (Mishk. Hanefesh)', 'Minchah-Standard Melody (Alt. Mishk. Hanefesh)',
    'Minchah (Alt. Gates of Rep. Std Melody)', 'Minchah (Alt. Gates of Rep. Holiday Melody)'],
  ['Haftarah readings (Yom Kippur)', 'Haftarah: Shacharit', 'Haftarah: Shacharit - Alternate', 'Haftarah: Minchah (Jonah)']], around: OCT26, at: 1 };
const AS = ['Haftarah: Ashkenazim', 'Haftarah: Sephardim'];
const NOACH = shab('2026-10-17', 'Noach', 0, 0, tor('Shabbat', "Lech L'Cha"), ['Haftarah: Most Ashkenazim', 'Haftarah: Sephardim and Chabad'], NOV26, 3);
const SHMOT = shab('2026-01-10', "Sh'mot", 0, 0, tor('Shabbat', "Va'eira"), AS, JAN26, 1);
const PKUDEI = shab('2027-03-13', "P'kudei", 0, 0, tor('Shabbat', 'Vayikra'), AS, MAR27, 2);
const ACHAREI = shab('2027-05-01', 'Acharei', 0, 0, tor('Shabbat', "K'doshim"), AS, APR27, 7);
const ACHKDO = shab('2026-04-25', "Acharei+K'doshim", 0, 0, tor('Shabbat', 'Emor'), ['Haftarah: Ashkenazim', 'Haftarah: Sephardim and Italian'], APR26, 6);
// b202-16-picker.png: the afternoon line reads "(V'zot Hab'brachah)", as the catalogue spells it (as b197)
const HAAZINU = shab('2025-10-04', "Ha'azinu", -1, 0, ['Shabbat', "Shabbat afternoon (V'zot Hab'brachah)", 'Weekday - Ashkenazim', 'Weekday - Sephardim'], H, OCT25, 3);

/** the row's other lines (both groups) on the case's cycle, and for a cycle line (a "Shabbat..." line) the same row's Torah line
 *  on each other cycle year */
const isCycleLine = (text: string) => /^Shabbat( Triennial year \d)?$|\(Shabbat [^)]*\)$/.test(text);
const mk = (k: string, f: string, row: Row, text: string, type: 'Torah' | 'Haftarah', rs: string[],
  size: [number, number, number, string], more: Other[] = []): Case => ({
  k, f, bytes: size[0], last: size[1], ends: size[2], sha: size[3], row, text, type,
  tabs: rs.map((r, i) => `${type === 'Torah' ? TORAH_K[i] : `R${i + 1}`}=${r}`),
  labels: type === 'Torah' ? SEVEN.slice(0, rs.length) : rs.map((_, i) => `Section ${i + 1}`), top: top(rs),
  details: [`${row.label}: ${text}`, type, RULE,
    ...rs.map((r, i) => (type === 'Torah' ? `${TORAH_D[i]}: ${r}` : `Reading section ${i + 1}: ${r}`))], neighbours: more });
const CASES: Case[] = [
  mk('1-bchukotai-tri1-2027', 'b202-1-bchukotai-triennial-1-2027-binder.txt', BCHUKOTAI, T1, 'Torah',
    ['LEV26:3-26:5', 'LEV26:6-26:9', 'LEV26:10-26:46', 'LEV27:1-27:4', 'LEV27:5-27:8', 'LEV27:9-27:11', 'LEV27:12-27:15', 'LEV27:12-27:15'], [130252, 3326, 63, '9947c19879715e2deca59b8695330e0b3aa90ae4d1479a4999a91c475950515c']),
  mk('2-bhaalotcha-tri1', 'b202-2-bhaalotcha-triennial-1-binder.txt', BHAALOTCHA, T1, 'Torah',
    ['NUM8:1-8:4', 'NUM8:5-8:9', 'NUM8:10-8:14', 'NUM8:15-8:22', 'NUM8:23-8:26', 'NUM9:1-9:8', 'NUM9:9-9:14', 'NUM9:12-9:14'], [96903, 2474, 43, 'b96c73442d48c5d965bcc5444dae9ffb7eb3d6f2e2a999cfc05238c6f4cc22bf']),
  mk('3-shlach-tri1', 'b202-3-shlach-triennial-1-binder.txt', SHLACH, T1, 'Torah',
    ['NUM13:1-13:3', 'NUM13:4-13:16', 'NUM13:17-13:20', 'NUM13:21-13:24', 'NUM13:25-13:30', 'NUM13:31-13:33', 'NUM14:1-14:7', 'NUM14:5-14:7'], [78383, 2012, 43, 'a422c05a41f756bbb7b563dacc4f2d37d29f963ad73daa45b91643af92ac1ebf']),
  mk('4-korach-tri1', 'b202-4-korach-triennial-1-binder.txt', KORACH, T1, 'Torah',
    ['NUM16:1-16:3', 'NUM16:4-16:7', 'NUM16:8-16:13', 'NUM16:14-16:19', 'NUM16:20-16:35', 'NUM17:1-17:8', 'NUM17:9-17:15', 'NUM17:9-17:15'], [124817, 3201, 57, '6a3986a98a5fb9d1d61504f690bf156851e34d445015706eb20942df343b5e4b']),
  mk('5-chukkat-2028', 'b202-5-chukkat-shabbat-2028-binder.txt', CHUKKAT28, 'Shabbat', 'Torah',
    ['NUM19:1-19:17', 'NUM19:18-20:6', 'NUM20:7-20:13', 'NUM20:14-20:21', 'NUM20:22-21:9', 'NUM21:10-21:20', 'NUM21:21-22:1', 'NUM21:34-22:1'], [197836, 5045, 90, '28ea8264d5bc37d79e420a2e46df35f4dd94b5ca5450db12f609bc76689a0362']),
  mk('6-chukkat-tri2-2025', 'b202-6-chukkat-triennial-2-2025-binder.txt', CHUKKAT25, 'Shabbat Triennial year 2', 'Torah',
    ['NUM20:22-21:3', 'NUM21:4-21:10', 'NUM21:11-21:16', 'NUM21:17-21:20', 'NUM21:21-21:25', 'NUM21:26-21:33', 'NUM21:34-22:1', 'NUM21:34-22:1'], [96783, 2478, 47, '9bc8c35e95f43c294bfea1a43b39544659391c62c99863da95ebcc0da9ed3173']),
  mk('7-chukkat-balak', 'b202-7-chukkat-balak-shabbat-binder.txt', CHBALAK, 'Shabbat', 'Torah',
    ['NUM19:1-20:6', 'NUM20:7-20:21', 'NUM20:22-21:20', 'NUM21:21-22:12', 'NUM22:13-22:38', 'NUM22:39-23:26', 'NUM23:27-25:9', 'NUM25:7-25:9'], [416603, 10588, 194, '092f556e6215a622b3f04d8f91e88754d0c8780e589c809c4c4fbc6beed425c4']),
  mk('8-ki-teitzei-tri1', 'b202-8-ki-teitzei-triennial-1-binder.txt', KITEITZEI, T1, 'Torah',
    ['DEU21:10-21:14', 'DEU21:15-21:17', 'DEU21:18-21:21', 'DEU21:22-22:7', 'DEU22:8-22:12', 'DEU22:13-22:29', 'DEU23:1-23:7', 'DEU23:4-23:7'], [122496, 3157, 54, 'f361440ccc59a2c3bdaef03f656f151d54c70c4e2d2c14677f94605c1d285aad']),
  mk('9-nitzavim-vayeilech', 'b202-9-nitzavim-vayeilech-shabbat-binder.txt', NITZVAY, 'Shabbat', 'Torah',
    ['DEU29:9-29:28', 'DEU30:1-30:6', 'DEU30:7-30:14', 'DEU30:15-31:6', 'DEU31:7-31:13', 'DEU31:14-31:19', 'DEU31:20-31:30', 'DEU31:28-31:30'], [204918, 5255, 73, 'c8e3e6c12450896d059f812752a663103476c3af67fcdebd355f692f563c3efa']),
  mk('10-yk-minchah-mishk-hanefesh', 'b202-10-yom-kippur-minchah-standard-mishkan-binder.txt', YK, 'Minchah-Standard Melody (Mishk. Hanefesh)', 'Torah',
    ['LEV16:29-16:34', 'LEV19:1-19:18', 'LEV19:32-19:37'], [55694, 1434, 30, '1189037da10edab0999704bd164fe267e042f756454be3a5a60b86565da02a8b']),
  mk('11-noach-haftarah-most-ashk', 'b202-11-noach-haftarah-most-ashkenazim-binder.txt', NOACH, 'Haftarah: Most Ashkenazim', 'Haftarah',
    ['ISA54:1-55:5'], [46818, 1223, 22, 'fe163d6859d814dc64a9177c7b06e74977037be13e9ac6c49c7dce8d800fce22']),
  mk('12-shmot-haftarah-seph', 'b202-12-shmot-haftarah-sephardim-binder.txt', SHMOT, 'Haftarah: Sephardim', 'Haftarah',
    ['JER1:1-2:3'], [50252, 1312, 22, 'bf5253cb386dd522fe93cf9b861d00b77e583b4620296838cc68b40b89386709']),
  mk('13-pkudei-haftarah-ashk-2027', 'b202-13-pkudei-haftarah-ashkenazim-2027-binder.txt', PKUDEI, 'Haftarah: Ashkenazim', 'Haftarah',
    ['1KI7:51-8:21'], [57283, 1487, 22, '20a6af95c21492353696311015952983af8049b13299790b727f396caf54041b']),
  mk('14-acharei-haftarah-seph-2027', 'b202-14-acharei-haftarah-sephardim-2027-binder.txt', ACHAREI, 'Haftarah: Sephardim', 'Haftarah',
    ['EZE22:1-22:16'], [29433, 774, 16, 'd588663549aeb504d8a9bdba1bb5c1cbcdc9c2c1a5e37f2d41a4e212129d7cd0']),
  mk('15-acharei-kdoshim-haftarah-seph-ital', 'b202-15-acharei-kdoshim-haftarah-sephardim-italian-binder.txt', ACHKDO, 'Haftarah: Sephardim and Italian', 'Haftarah',
    ['EZE20:2-20:20'], [49956, 1304, 19, '18ad098583ff84f66b6ac36a8abe8eed5032cf3cb883dcc0cf88e404d22c0ff4']),
  mk('16-haazinu-haftarah-2025', 'b202-16-haazinu-haftarah-2025-binder.txt', HAAZINU, 'Haftarah', 'Haftarah',
    ['2SA22:1-22:51'], [62690, 1634, 51, '06bd744e0e4a624f984000ef0f4a4471cf4141565fc7971cd88fc2d59b27b7e9']),
];
const ROWS = CASES.map((c) => c.row);
/** neighbour lines that sing the captured string too (pinned equal, not red); found by the red check below, which pins every
 *  equal neighbour here. The same row's line on another Triennial year that the catalogue gives the same eight tabs (as b145 for
 *  Yitro): B'chukotai's year 2 (= year 1, LEV26:3-27:15, b202-1) and Chukkat's year 3 (= year 2, NUM20:22-22:1, b202-6). */
const SAME: [string, Other][] = [['1-bchukotai-tri1-2027', { text: 'Shabbat Triennial year 2', cycle: 2 }],
  ['6-chukkat-tri2-2025', { text: 'Shabbat Triennial year 3', cycle: 3 }]];
const TITLE = 'b202: phase 3, seventeen readings whole in Binder (six Triennial lines and three Annual Shabbatot of Leviticus, Numbers and Deuteronomy, Yom Kippur Minchah (Mishk. Hanefesh), six haftarot, custom LEV13:54-55)';

// ---- the shared body (speak-b200's) ----
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => line(c.row, c.text, c.row.cycle);
const otherOf = (c: Case, n: Other) => line(n.iso ? { ...c.row, iso: n.iso, label: n.label ?? c.row.label } : c.row, n.text, n.cycle ?? c.row.cycle);
const rangeOn = (o: number, day = DAY) => pickerRange(absFromIso(day), o, 'diaspora');
const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const rowsIn = (o: number, day = DAY) => { const r = rangeOn(o, day); return pickerRows(r.from, r.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`); };
const groupsOf = (row: Row, cy: Cycle = row.cycle) => rowOf(row, cy).groups.map((g) => [g.title, ...g.items.map((i) => i.label)]);
const isSame = (k: string, n: Other) => SAME.some(([k2, n2]) => k2 === k && JSON.stringify(n2) === JSON.stringify(n));
/** every neighbour: `more`, the row's other lines (both groups), and for a cycle line the same row's Torah line on the other years */
const neighboursOf = (c: Case): Other[] => {
  const own: Other[] = groupsOf(c.row).flatMap((g) => g.slice(1)).filter((t) => t !== c.text).map((text) => ({ text }));
  const cyc: Other[] = isCycleLine(c.text)
    ? ([0, 1, 2, 3] as const).filter((cy) => cy !== c.row.cycle).map((cy) => ({ text: groupsOf(c.row, cy)[0][1], cycle: cy })) : [];
  return [...own, ...cyc, ...c.neighbours];
};

/** The classic Custom readings form's Open, unnamed, type Torah, Rishon only (b202-17-dialog.png). */
const custom = (range: string): SedrotOption => customCatalog([openedName({ name: '', type: 'torah', slots: { KOHEN: range } })], db)[0].options[0];
const C17 = { f: 'b202-17-custom-lev13-54-55-binder.txt', range: 'LEV13:54-13:55', bytes: 5339, last: 139, ends: 2, sha: '061b8e06130af1b5e6e6ed3ba5f9335b1e18a4f07bb2fc19dcf12c9d3b106d6e',
  others: ['LEV13:53-13:55', 'LEV13:54-13:54', 'LEV13:55-13:55', 'LEV13:54-13:56'] };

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
    const fs_ = [...CASES.map((c) => c.f), C17.f];
    expect(new Set(fs_.map((f) => golden(f))).size).toBe(fs_.length);
    const mine = new Set(fs_), sizes = new Set([...CASES.map((c) => c.bytes), C17.bytes]);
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
      const rs = rowsIn(row.off), i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} ${row.iso}`).toEqual(row.around);
    }
    // red: the day before shows other ranges; the neighbouring offsets are other ranges
    for (const o of Object.keys(RANGES).map(Number)) {
      expect(lab(rangeOn(o, '2026-12-20')), `offset ${o} on 20-Dec`).not.toBe(RANGES[o]);
      for (const x of [o - 1, o + 1]) expect(lab(rangeOn(x)), `offset ${x}`).not.toBe(RANGES[o]);
    }
    // item 5's first attempt (README): on 20-Dec the +1 year range was 20-Dec.-2026..28-Jan.-2029, one row more above (the Fast of
    // Tevet 20-Dec-2026), so the Chukkat 2028 row sat one line lower; on 21-Dec it moved up one line
    expect(lab(rangeOn(1, '2026-12-20'))).toBe('20-Dec.-2026..28-Jan.-2029');
    const ch = CHUKKAT28.around[CHUKKAT28.at], r20 = rowsIn(1, '2026-12-20'), r21 = rowsIn(1);
    expect(r20[0]).toBe('Fast of Tevet 20-Dec-2026');
    expect(r20.slice(1)).toEqual(r21.slice(0, r20.length - 1));
    expect(r20.indexOf(ch)).toBe(r21.indexOf(ch) + 1);
    // the rows picked from another range are in no default range of that day (they need the clicks)
    for (const row of ROWS.filter((r) => r.off !== 0)) expect(rowsIn(0), row.label).not.toContain(row.around[row.at]);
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
    expect(tri.length).toBe(6);
    for (const r of tri) for (const cy of [1, 2, 3] as const) expect(groupsOf(r, cy)[0], `${r.label} ${cy}`).toContain(`Shabbat Triennial year ${cy}`);
    expect(seen).toBeGreaterThanOrEqual(3 * tri.length);
  });
  it('pinned equal: neighbour lines that sing the captured string (the same tabs on another Triennial year)', () => {
    expect(SAME.length).toBe(2);
    for (const [k, n] of SAME) {
      const c = caseOf(k);
      expect(neighboursOf(c), k).toContainEqual(n);
      expect(tabParts(otherOf(c, n)).map((t) => `${t.key}=${t.raw}`), k).toEqual(c.tabs);
      expect(report(play(otherOf(c, n)), golden(c.f)), `${k} vs ${JSON.stringify(n)}`).toBe('byte-identical');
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

  // ---- item 17: the custom reading LEV13:54-13:55 ----
  it(`positive control: ${C17.f} is the door's file (${C17.bytes} B, marks 0–${C17.last}, ${C17.ends} verse ends)`, () => {
    const g = golden(C17.f), m = splitMarks(g).marks;
    expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([C17.sha, C17.bytes]);
    expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, C17.last, C17.last + 1]);
    expect(verseEnds(g)).toBe(C17.ends);
  });
  it('the custom dialog (b202-17-dialog.png): type Torah, the eight slots, Rishon set by Edit and nothing else; opened as "Customized reading", one tab Lev. 13:54-13:55', () => {
    expect(CUSTOM_TYPES.map((t) => t.label)).toEqual(['Torah', 'Haftarah', 'Megillah', 'High Holidays Torah']);
    expect(customType('torah').slots.map((s) => s.label)).toEqual(['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', 'Shvii', 'Maftir']);
    expect(rangeProblem(db, 'torah', C17.range)).toBeNull();
    expect(openedName({ name: '', type: 'torah', slots: { KOHEN: C17.range } }).name).toBe(UNSAVED_TITLE);
    expect(UNSAVED_TITLE).toBe('Customized reading');
    const o = custom(C17.range);
    expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).toEqual(['KOHEN=LEV13:54-13:55']);
    expect(tabParts(o).map((t) => t.label)).toEqual(['Rishon']);
    expect(tabParts(o).map((t) => tabLabel(t.range))).toEqual(['Lev. 13:54-13:55']);
    expect(styleOf(o).name.trim()).toBe(BINDER);
    expect(melodyRowTypes(o)).toEqual({ melody: 'Torah', aux: null });
  });
  it('BYTE GATE: 17-custom-lev13_54-55', () => {
    const o = play(custom(C17.range)), g = golden(C17.f);
    expect(report(o, g)).toBe('byte-identical');
    expect(o).toBe(g);
  });
  it('red: b202-17 against Common Melody and Spiro, custom ranges a verse longer or shorter, and a one-byte change', () => {
    const o = custom(C17.range), g = golden(C17.f);
    for (const other of [CM, SPIRO]) {
      const s = styleOf(o, other);
      expect(s.name.trim()).toBe(other);
      expect(play(o, s) === g, other).toBe(false);
    }
    for (const r of C17.others) {
      expect(rangeProblem(db, 'torah', r), r).toBeNull();
      expect(play(custom(r)) === g, r).toBe(false);
    }
    const call = play(o), at = call.length >> 1;
    expect(report(call, g)).toBe('byte-identical');
    expect(report(call.slice(0, at) + (call[at] === 'A' ? 'B' : 'A') + call.slice(at + 1), g)).not.toBe('byte-identical');
  });
}, 1800000);
