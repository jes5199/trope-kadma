// THE b204 GATE (reference batch 204, 2026-12-21: tt-handoff/shots/b204/README.txt, SHA256SUMS verified (140 files); copies in
// tests/fixtures/golden/b204-*). The tenth batch of phase 3 of the verify plan (docs/verify-plan.md): readings played whole in
// "Ashkenazic - Binder" (set in What you hear on the Torah list; *-style.png, all seventeen melody boxes pixel-identical). TT6 6.0.422
// under Wine, a fresh launch per capture, defaults (Accent blank), every tab ticked, toolbar Play from the first tab's w1 to the end,
// one speak call each (.times: one line each; the reference does not wait real time after Play), All Readings. Location In Israel for
// items 2, 3 and 16 (the radio clicked right after opening the picker, before any year click), Diaspora otherwise. CAPTURE DAY
// 2026-12-21 (11:07-14:58 UTC), pinned, not the clock: the default range 1-Dec.-2025..10-Jan.-2028 (the same In Israel), +1 year
// 26-Dec.-2026..3-Feb.-2029 (items 13 and 14), In Israel -4 years 18-Dec.-2021..27-Jan.-2024 (item 3) (range-b204-N.png =
// range-ref-*-21dec.png, AE 0). Triennial items: the row selected first, then the cycle dropdown (year N; the picker shot shows the
// cycle box). Each item is opened from the picker row and line *-picker.png shows (rowOptions, Details = our tabs, *-top.png = the
// tab row). Item 4 (12008 marks, the longest capture yet) came from the reference's fourth attempt: the app redraws slowly on it (timing
// only; its style shot shows Binder).
//    1  B'har 22-May-2027 "Shabbat afternoon (B'chukotai)" (Lev 26:3-13)                              19,357 B  marks 0..497
//    2  Balak 27-Jun-2026, In Israel, "Shabbat Triennial year 2" (Num 22:39-23:26)                     66,964 B  marks 0..1720
//    3  Mattot 23-Jul-2022 (-4 years), In Israel, "Shabbat Triennial year 2" (Num 32:1-42)            93,641 B  marks 0..2397
//    4  Mattot+Masei 11-Jul-2026 "Shabbat" (Num 30:2-36:13)                                           474,175 B  marks 0..12007
//    5  Mattot+Masei 11-Jul-2026 "Shabbat Triennial year 3" (Num 33:50-36:13)                         180,257 B  marks 0..4602
//    6  D'varim 18-Jul-2026 "Shabbat - Sheni at v1:11" (Deu 1:1-3:22)                                 256,297 B  marks 0..6554
//    7  D'varim 18-Jul-2026 "Shabbat afternoon (Va'etchanan)" (Deu 3:23-4:8)                           37,109 B  marks 0..968
//    8  Va'etchanan 25-Jul-2026 "Shabbat afternoon (Eikev)" (Deu 7:12-8:10)                            62,654 B  marks 0..1618
//    9  R'eh 8-Aug-2026 "Shabbat" (Deu 11:26-16:17)                                                   329,922 B  marks 0..8448
//   10  R'eh 8-Aug-2026 "Shabbat afternoon (Shoftim)" (Deu 16:18-17:13)                                44,014 B  marks 0..1147
//   11  Ki Teitzei 22-Aug-2026 "Shabbat afternoon (Ki Tavo)" (Deu 26:1-15)                             42,417 B  marks 0..1107
//   12  Nitzavim+Vayeilech 5-Sep-2026 "Shabbat Triennial year 1" (Deu 29:9-30:14)                     97,622 B  marks 0..2523
//   13  Rosh Hashanah 21-Sep-2028/22-Sep-2028 (+1 year) "Rosh Hashanah Day 1-Standard Melody" (Gen 21; Num 29:1-6)
//                                                                                                      76,075 B  marks 0..1951
//   14  Yom Kippur 30-Sep-2028 (+1 year) "Shabbat Yom Kippur-Shacharit-Some Sephardim-Std. Melody" (Lev 16; Num 29:7-11)
//                                                                                                      94,948 B  marks 0..2434
//   15  Yom Kippur 21-Sep-2026 "Shacharit Reform  Alt.-Standard Melody" (Deu 29:9-14, 30:1-20)         68,189 B  marks 0..1766
//   16  Sh'mini Atzeret 3-Oct-2026, In Israel, "Israel (Simchat Torah)" (Deu 33:1-34:12; Gen 1:1-2:3) 149,644 B  marks 0..3820
//   17  Chanukah 15-Dec-2025 > 22-Dec-2025 "Day 2 Weekday - Ashkenazim" (Num 7:18-29)                 20,882 B  marks 0..545
// Results: docs/OBSERVED.md "reference batch 204".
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
import { CREATION_DAY_WORDS, CREATION_DAY_WORDS_RULE, creationDayAttribs } from '../../src/core/melody/passages';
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

/** CAPTURE DAY (pinned, not the clock) and the ranges of that day the items were picked in (offset: label); -4 years was picked In
 *  Israel (item 3), the others in both locations (the default range is the same In Israel: items 2 and 16) */
const DAY = '2026-12-21';
const RANGES: Record<number, string> = { 0: '1-Dec.-2025..10-Jan.-2028', 1: '26-Dec.-2026..3-Feb.-2029', [-4]: '18-Dec.-2021..27-Jan.-2024' };
const RANGE_LOCS: Record<number, Locale> = { [-4]: 'israel' };
const RULE = '---------------------';
const TORAH_D = ['Kohen', 'Levi', 'Shlishi', 'Revii', 'Chamishi', 'Shishi', 'Shvii', 'Maftir'];
const TORAH_K = ['KOHEN', 'LEVI', 'SHLISHI', 'REVII', 'CHAMISHI', 'SHISHI', 'SHVII', 'MAFTIR'];
const SEVEN = ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir'];
const BOOK: Record<string, string> = { GEN: 'Gen', LEV: 'Lev', NUM: 'Num', DEU: 'Deu' };
/** the tab row's ranges as the *-top.png shots show them ("Num. 30:2-31:12") */
const top = (rs: string[]) => rs.map((r) => { const [a, b] = r.slice(3).split('-'); return `${BOOK[r.slice(0, 3)]}. ${a}-${b}`; });

const D = { loc: 'diaspora' as Locale }, I = { loc: 'israel' as Locale };
// b204-1-picker.png: Pesach to Sh'lach 2027 (the B'midbar/Numbers header left out; as b203-15)
const MAY27 = ['Pesach 22-Apr-2027 > 29-Apr-2027', 'Acharei 1-May-2027', 'Rosh Chodesh Iyyar 7-May-2027/8-May-2027', "K'doshim 8-May-2027", 'Emor 15-May-2027',
  "B'har 22-May-2027", "B'chukotai 29-May-2027", "B'midbar 5-Jun-2027", 'Rosh Chodesh Sivan 6-Jun-2027', 'Shavuot 11-Jun-2027/12-Jun-2027', 'Nasso 19-Jun-2027',
  "B'ha'alotcha 26-Jun-2027", "Sh'lach 3-Jul-2027"];
// b204-2-picker.png, In Israel: Chukkat to Shoftim 2026 (the D'varim/Deuteronomy header left out); In Israel Chukkat and Balak are
// two rows (Diaspora: Chukkat+Balak 27-Jun-2026)
const JUN26_IL = ['Chukkat 20-Jun-2026', 'Balak 27-Jun-2026', 'Fast of Tammuz 2-Jul-2026', 'Pinchas 4-Jul-2026', 'Mattot+Masei 11-Jul-2026',
  'Rosh Chodesh Av 15-Jul-2026', "D'varim 18-Jul-2026", "Tisha B'Av 23-Jul-2026", "Va'etchanan 25-Jul-2026", 'Eikev 1-Aug-2026', "R'eh 8-Aug-2026",
  'Rosh Chodesh Elul 13-Aug-2026/14-Aug-2026', 'Shoftim 15-Aug-2026'];
// b204-3-picker.png, In Israel, -4 years: Pinchas to Ki Teitzei 2022 (the D'varim/Deuteronomy header left out); In Israel Mattot and
// Masei are two rows that year
const JUL22_IL = ['Pinchas 16-Jul-2022', 'Fast of Tammuz 17-Jul-2022', 'Mattot 23-Jul-2022', 'Rosh Chodesh Av 29-Jul-2022', 'Masei 30-Jul-2022',
  "D'varim 6-Aug-2022", "Tisha B'Av 7-Aug-2022", "Va'etchanan 13-Aug-2022", 'Eikev 20-Aug-2022', "R'eh 27-Aug-2022", 'Rosh Chodesh Elul 27-Aug-2022/28-Aug-2022',
  'Shoftim 3-Sep-2022', 'Ki Teitzei 10-Sep-2022'];
// b204-4 and 5-picker.png: Shavuot to Tisha B'Av 2026 (the D'varim/Deuteronomy header left out)
const JUN26 = ['Shavuot 22-May-2026/23-May-2026', 'Nasso 30-May-2026', "B'ha'alotcha 6-Jun-2026", "Sh'lach 13-Jun-2026",
  'Rosh Chodesh Tammuz 15-Jun-2026/16-Jun-2026', 'Korach 20-Jun-2026', 'Chukkat+Balak 27-Jun-2026', 'Fast of Tammuz 2-Jul-2026', 'Pinchas 4-Jul-2026',
  'Mattot+Masei 11-Jul-2026', 'Rosh Chodesh Av 15-Jul-2026', "D'varim 18-Jul-2026", "Tisha B'Av 23-Jul-2026"];
// b204-6 to 11-picker.png: D'varim to Yom Kippur 2026
const JUL26 = ["D'varim 18-Jul-2026", "Tisha B'Av 23-Jul-2026", "Va'etchanan 25-Jul-2026", 'Eikev 1-Aug-2026', "R'eh 8-Aug-2026",
  'Rosh Chodesh Elul 13-Aug-2026/14-Aug-2026', 'Shoftim 15-Aug-2026', 'Ki Teitzei 22-Aug-2026', 'Ki Tavo 29-Aug-2026', 'Nitzavim+Vayeilech 5-Sep-2026',
  'Rosh Hashanah 12-Sep-2026/13-Sep-2026', 'Fast of Gedalia 14-Sep-2026', "Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026'];
// b204-12-picker.png: Shoftim to Simchat Torah 2026 (the B'reisheet/Genesis header left out; as b202-9)
const SEP26 = ['Shoftim 15-Aug-2026', 'Ki Teitzei 22-Aug-2026', 'Ki Tavo 29-Aug-2026', 'Nitzavim+Vayeilech 5-Sep-2026', 'Rosh Hashanah 12-Sep-2026/13-Sep-2026',
  'Fast of Gedalia 14-Sep-2026', "Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026', "V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026", 'Sukkot 26-Sep-2026 > 1-Oct-2026',
  'Hoshana Rabbah 2-Oct-2026', "Sh'mini Atzeret 3-Oct-2026", 'Simchat Torah 4-Oct-2026'];
// b204-13 and 14-picker.png, +1 year: Ki Tavo to Rosh Chodesh Heshvan 2028 (the B'reisheet/Genesis header left out)
const SEP28 = ['Ki Tavo 9-Sep-2028', 'Nitzavim+Vayeilech 16-Sep-2028', 'Rosh Hashanah 21-Sep-2028/22-Sep-2028', "Ha'azinu 23-Sep-2028", 'Fast of Gedalia 24-Sep-2028',
  "V'zot Hab'rachah Mon,Thu+Shab from 25-Sep-2028", 'Yom Kippur 30-Sep-2028', 'Sukkot 5-Oct-2028 > 10-Oct-2028', 'Hoshana Rabbah 11-Oct-2028',
  "Sh'mini Atzeret 12-Oct-2028", 'Simchat Torah 13-Oct-2028', "B'reisheet 14-Oct-2028", 'Rosh Chodesh Heshvan 20-Oct-2028/21-Oct-2028'];
// b204-15-picker.png: Ha'azinu to Chayei Sarah 2026 (the B'reisheet/Genesis header left out; as b202-10)
const OCT26 = ["Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026', "V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026", 'Sukkot 26-Sep-2026 > 1-Oct-2026',
  'Hoshana Rabbah 2-Oct-2026', "Sh'mini Atzeret 3-Oct-2026", 'Simchat Torah 4-Oct-2026', "B'reisheet 10-Oct-2026", 'Rosh Chodesh Heshvan 11-Oct-2026/12-Oct-2026',
  'Noach 17-Oct-2026', "Lech L'cha 24-Oct-2026", 'Vayeira 31-Oct-2026', 'Chayei Sarah 7-Nov-2026'];
// b204-16-picker.png, In Israel: Fast of Gedalia to Chayei Sarah 2026 (the B'reisheet/Genesis header left out); no Simchat Torah row
// In Israel (it is Sh'mini Atzeret's day)
const OCT26_IL = ['Fast of Gedalia 14-Sep-2026', "Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026', "V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026",
  'Sukkot 26-Sep-2026 > 1-Oct-2026', 'Hoshana Rabbah 2-Oct-2026', "Sh'mini Atzeret 3-Oct-2026", "B'reisheet 10-Oct-2026",
  'Rosh Chodesh Heshvan 11-Oct-2026/12-Oct-2026', 'Noach 17-Oct-2026', "Lech L'cha 24-Oct-2026", 'Vayeira 31-Oct-2026', 'Chayei Sarah 7-Nov-2026'];
// b204-17-picker.png: Vayishlach 2025 to Yitro 2026 (the Sh'mot/Exodus header left out)
const DEC25 = ['Vayishlach 6-Dec-2025', 'Vayeishev 13-Dec-2025', 'Chanukah 15-Dec-2025 > 22-Dec-2025', 'Mikeitz 20-Dec-2025', 'Vayigash 27-Dec-2025',
  'Fast of Tevet 30-Dec-2025', 'Vaychi 3-Jan-2026', "Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026", 'Rosh Chodesh Shevat 19-Jan-2026', 'Bo 24-Jan-2026',
  "B'shalach 31-Jan-2026", 'Yitro 7-Feb-2026'];

/** a Shabbat row as its picker shot shows it: the Torah lines (the first on the cycle set), and the haftarot */
const shab = (loc: { loc: Locale }, iso: string, label: string, off: number, cycle: Cycle, torah: string[], haf: string[], around: string[], at: number): Row => ({
  ...loc, iso, label, off, cycle, shown: [[`Torah readings (${label})`, ...torah], [`Haftarah readings (${label})`, ...haf]], around, at });
const T1 = 'Shabbat Triennial year 1', T2 = 'Shabbat Triennial year 2', T3 = 'Shabbat Triennial year 3';
const tor = (first: string, after: string) => [first, `Shabbat afternoon (${after})`, 'Weekday'];
const H = ['Haftarah'];
const BHAR = shab(D, '2027-05-22', "B'har", 0, 0, tor('Shabbat', "B'chukotai"), ['Haftarah: Most Ashkenazim and Sephardim', 'Haftarah: Chabad'], MAY27, 5);
const BALAK2 = shab(I, '2026-06-27', 'Balak', 0, 2, tor(T2, 'Pinchas'), H, JUN26_IL, 1);
const MATTOT2 = shab(I, '2022-07-23', 'Mattot', -4, 2, tor(T2, 'Masei'), H, JUL22_IL, 2);
const MM_H = ['Haftarah: Most Ashkenazim', 'Haftarah: Sephardim'];
const MM = shab(D, '2026-07-11', 'Mattot+Masei', 0, 0, tor('Shabbat', "D'varim"), MM_H, JUN26, 9);
const MM3 = shab(D, '2026-07-11', 'Mattot+Masei', 0, 3, tor(T3, "D'varim"), MM_H, JUN26, 9);
// b204-6 and 7-picker.png: D'varim's Annual list has two Shabbat lines (the second: Sheni at 1:11), and its two haftarot name a melody
const DVARIM = shab(D, '2026-07-18', "D'varim", 0, 0, ['Shabbat', 'Shabbat - Sheni at v1:11', "Shabbat afternoon (Va'etchanan)", 'Weekday'],
  ['Haftarah - Eichah Melody', 'Haftarah - Standard melody'], JUL26, 0);
const VAETCHANAN = shab(D, '2026-07-25', "Va'etchanan", 0, 0, tor('Shabbat', 'Eikev'), H, JUL26, 2);
const REH = shab(D, '2026-08-08', "R'eh", 0, 0, tor('Shabbat', 'Shoftim'), H, JUL26, 4);
const KITEITZEI = shab(D, '2026-08-22', 'Ki Teitzei', 0, 0, tor('Shabbat', 'Ki Tavo'), ['Haftarah', "Haftarah for 14th of Elul (with R'eh Haftarah - some congregations)"], JUL26, 7);
const NITZVAY1 = shab(D, '2026-09-05', 'Nitzavim+Vayeilech', 0, 1, [T1, "Shabbat afternoon - Ashkenazim (Ha'azinu)", "Shabbat afternoon - Sephardim (Ha'azinu)",
  'Weekday'], H, SEP26, 3);
// b204-13 and 14-picker.png (+1 year): the Rosh Hashanah 2028 row (seven Torah lines, four haftarot; the Details head names the line
// alone, without the row) and the Yom Kippur 2028 row, a Shabbat: its first five Torah lines name Shabbat (the list scrolls; its last
// lines below the shot, as b202-10's)
const YK_MIN = ['Minchah-Standard Melody (Many Congregations)', 'Minchah-Standard Melody - Some Sephardim', 'Minchah-Holiday Melody (Some Congregations)',
  'Minchah-Standard Melody (Alt. Harlow Machzor and Lev Shalem)', 'Minchah-Standard Melody (Alt. Machzor Hadash)', 'Minchah-Standard Melody (Mishk. Hanefesh)',
  'Minchah-Standard Melody (Alt. Mishk. Hanefesh)', 'Minchah (Alt. Gates of Rep. Std Melody)', 'Minchah (Alt. Gates of Rep. Holiday Melody)'];
const YK_H = ['Haftarah readings (Yom Kippur)', 'Haftarah: Shacharit', 'Haftarah: Shacharit - Alternate', 'Haftarah: Minchah (Jonah)'];
const RH28: Row = { ...D, iso: '2028-09-21', label: 'Rosh Hashanah', off: 1, cycle: 0,
  shown: [['Torah readings (Rosh Hashanah)', 'Rosh Hashanah Day 1-Holiday Melody', 'Rosh Hashanah Day 1-Standard Melody',
    "Rosh Hashanah-Holiday Melody (Reform Svc 2-B'reisheet)", "Rosh Hashanah-Standard Melody (Reform Svc 2-B'reisheet)", 'Rosh Hashanah Day 2-Holiday Melody',
    'Rosh Hashanah Day 2-Standard Melody', 'Rosh Hashanah Day 2-Sephardim (Standard Melody)'],
  ['Haftarah readings (Rosh Hashanah)', 'Haftarah Rosh Hashanah Day 1', 'Haftarah Rosh Hashanah Day 1 (Alt: Nehemiah 7:72)', 'Haftarah Rosh Hashanah Day 2',
    'Haftarah: Haftarh Rosh Hashanah Day 2 (Alt: Isaiah 55:6)']], around: SEP28, at: 2 };
const YK28: Row = { ...D, iso: '2028-09-30', label: 'Yom Kippur', off: 1, cycle: 0,
  shown: [['Torah readings (Yom Kippur)', 'Shabbat Yom Kippur-Shacharit-Holiday Melody', 'Shabbat Yom Kippur-Shacharit-Standard Melody',
    'Shabbat Yom Kippur-Shacharit-Some Sephardim-Std. Melody', 'Shabbat Shacharit Reform-Holiday Melody', 'Shabbat Shacharit Reform-Standard Melody', ...YK_MIN], YK_H],
  around: SEP28, at: 6 };
// b204-15-picker.png: the Yom Kippur 2026 row, a weekday (as b202-10's; "Shacharit Reform  Alt.-Standard Melody" with two spaces, as
// the catalogue spells it)
const YK26: Row = { ...D, iso: '2026-09-21', label: 'Yom Kippur', off: 0, cycle: 0,
  shown: [['Torah readings (Yom Kippur)', 'Shacharit-Holiday Melody', 'Shacharit-Standard Melody', 'Shacharit-Some Sephardim-Standard Melody',
    'Shacharit Reform Alt.-Holiday Melody', 'Shacharit Reform  Alt.-Standard Melody', ...YK_MIN], YK_H], around: OCT26, at: 1 };
// b204-16-picker.png, In Israel: the Sh'mini Atzeret 2026 row (Simchat Torah's day In Israel: two Torah lines, two haftarot)
const SHMINI_IL: Row = { ...I, iso: '2026-10-03', label: "Sh'mini Atzeret", off: 0, cycle: 0,
  shown: [["Torah readings (Sh'mini Atzeret)", 'Israel (Simchat Torah)', "Israel Shabbat afternoon (B'reisheet)"],
    ["Haftarah readings (Sh'mini Atzeret)", 'Haftarah: Haftarat Simchat Torah-Israel: Ashkenazim and Chabad', 'Haftarah: Haftarat Simchat Torah-Israel: Sephardim']],
  around: OCT26_IL, at: 6 };
// b204-17-picker.png: the Chanukah 2025 row (day 6 is Shabbat Mikeitz and Rosh Chodesh; the list scrolls, its haftarah below the shot)
const CHANUKAH25: Row = { ...D, iso: '2025-12-15', label: 'Chanukah', off: 0, cycle: 0,
  shown: [['Torah readings (Chanukah)', 'Day 1 Weekday', 'Day 2 Weekday - Ashkenazim', 'Day 2 Weekday - Sephardim', 'Day 3 Weekday - Ashkenazim',
    'Day 3 Weekday - Sephardim', 'Day 4 Weekday - Ashkenazim', 'Day 4 Weekday - Sephardim', 'Day 5 Weekday - Ashkenazim', 'Day 5 Weekday - Sephardim',
    'Day 6 (Shabbat Mikeitz+Rosh Chodesh)', 'Day 7 Weekday - Rosh Chodesh', 'Day 8 Weekday - Ashkenazim', 'Day 8 Weekday - Sephardim'],
  ['Haftarah readings (Chanukah)', 'Haftarah: Shabbat Chanukah+Rosh Chodesh+Erev Rosh Chodesh']], around: DEC25, at: 2 };

/** the row's other lines (both groups) on the case's cycle, and for a cycle line (a "Shabbat..." line, D'varim's "Shabbat - Sheni at
 *  v1:11" too) the same row's Torah line on each other cycle year */
const isCycleLine = (text: string) => /^Shabbat( Triennial year \d)?$|^Shabbat - Sheni at |\(Shabbat [^)]*\)$/.test(text);
/** a case; `names` = [tab keys, tab labels, Details names] where the reading's tabs are not the usual eight aliyot */
const mk = (k: string, f: string, row: Row, text: string, rs: string[], size: [number, number, number, string], head?: string,
  names: [string[], string[], string[]] = [TORAH_K, SEVEN, TORAH_D], more: Other[] = []): Case => ({
  k, f, bytes: size[0], last: size[1], ends: size[2], sha: size[3], row, text, type: 'Torah',
  tabs: rs.map((r, i) => `${names[0][i]}=${r}`), labels: names[1].slice(0, rs.length), top: top(rs),
  details: [head ?? `${row.label}: ${text}`, 'Torah', RULE, ...rs.map((r, i) => `${names[2][i]}: ${r}`)], neighbours: more });
const MAFTIR6: [string[], string[], string[]] = [[...TORAH_K.slice(0, 5), 'MAFTIR'], [...SEVEN.slice(0, 5), 'Maftir'], [...TORAH_D.slice(0, 5), 'Maftir']];
const CHATAN: [string[], string[], string[]] = [[...TORAH_K.slice(0, 5), 'CHATANHATORAH', 'CHATANBEREISHEETBARA'],
  [...SEVEN.slice(0, 5), 'Chatan HaTorah', 'Chatan Bereisheet Bara'], [...TORAH_D.slice(0, 5), 'Chatan HaTorah', 'Chatan Bereisheet Bara']];
const CASES: Case[] = [
  mk('1-bhar-afternoon-2027', 'b204-1-bhar-shabbat-afternoon-2027-binder.txt', BHAR, "Shabbat afternoon (B'chukotai)",
    ['LEV26:3-26:5', 'LEV26:6-26:9', 'LEV26:10-26:13'], [19357, 497, 11, 'b9569f5f36f67dd72f20ca7279b7c7f0d06787a338960a5aec1eda13319eaecd']),
  mk('2-balak-israel-tri2', 'b204-2-balak-israel-triennial-2-binder.txt', BALAK2, T2,
    ['NUM22:39-22:41', 'NUM23:1-23:3', 'NUM23:4-23:6', 'NUM23:7-23:12', 'NUM23:13-23:15', 'NUM23:16-23:18', 'NUM23:19-23:26', 'NUM23:19-23:26'], [66964, 1720, 37, 'ee8ef9ff2b8bee32ef2498822e5a80f8fc737736ee51dda6269de3598c349dac']),
  mk('3-mattot-israel-tri2-2022', 'b204-3-mattot-israel-triennial-2-2022-binder.txt', MATTOT2, T2,
    ['NUM32:1-32:4', 'NUM32:5-32:19', 'NUM32:20-32:24', 'NUM32:25-32:27', 'NUM32:28-32:30', 'NUM32:31-32:38', 'NUM32:39-32:42', 'NUM32:39-32:42'], [93641, 2397, 46, 'f58c015e32ea0a99091872f2118471cf1c5b6d9544339e813054bb77c1b06180']),
  mk('4-mattot-masei', 'b204-4-mattot-masei-shabbat-binder.txt', MM, 'Shabbat',
    ['NUM30:2-31:12', 'NUM31:13-31:54', 'NUM32:1-32:19', 'NUM32:20-33:49', 'NUM33:50-34:15', 'NUM34:16-35:8', 'NUM35:9-36:13', 'NUM36:11-36:13'], [474175, 12007, 247, '463f270034c7a6d5af4f75d91a65fb0c4ae5efa35493389cd74f7b15b87fd24a']),
  mk('5-mattot-masei-tri3', 'b204-5-mattot-masei-triennial-3-binder.txt', MM3, T3,
    ['NUM33:50-34:15', 'NUM34:16-34:29', 'NUM35:1-35:8', 'NUM35:9-35:15', 'NUM35:16-35:29', 'NUM35:30-35:34', 'NUM36:1-36:13', 'NUM36:10-36:13'], [180257, 4602, 87, '489259b072a83ca4370e4ab1a7d1b6d5f4610c6648888527b131a45ff6c7ff40']),
  mk('6-dvarim-sheni-1_11', 'b204-6-dvarim-shabbat-sheni-1-11-binder.txt', DVARIM, 'Shabbat - Sheni at v1:11',
    ['DEU1:1-1:10', 'DEU1:11-1:21', 'DEU1:22-1:38', 'DEU1:39-2:1', 'DEU2:2-2:30', 'DEU2:31-3:14', 'DEU3:15-3:22', 'DEU3:20-3:22'], [256297, 6554, 108, '2c8d61ec12a8d05f95a8a809c91e29466efdf8a4b4d95f681976a96d4c3182e4']),
  mk('7-dvarim-afternoon', 'b204-7-dvarim-shabbat-afternoon-binder.txt', DVARIM, "Shabbat afternoon (Va'etchanan)",
    ['DEU3:23-3:25', 'DEU3:26-4:4', 'DEU4:5-4:8'], [37109, 968, 15, '9d590e04b61ed815b05640ecca68476c0f1d30cc5aeafd25454a6a2767946101']),
  mk('8-vaetchanan-afternoon', 'b204-8-vaetchanan-shabbat-afternoon-binder.txt', VAETCHANAN, 'Shabbat afternoon (Eikev)',
    ['DEU7:12-7:21', 'DEU7:22-8:3', 'DEU8:4-8:10'], [62654, 1618, 25, '68fe6ebbd0f37bf8a3fff3239be93bf0a187e170842fa9aa27a167e62fe41df1']),
  mk('9-reh', 'b204-9-reh-shabbat-binder.txt', REH, 'Shabbat',
    ['DEU11:26-12:10', 'DEU12:11-12:28', 'DEU12:29-13:19', 'DEU14:1-14:21', 'DEU14:22-14:29', 'DEU15:1-15:18', 'DEU15:19-16:17', 'DEU16:13-16:17'], [329922, 8448, 131, 'eebb3ee58efe445a0df3021eae56d659aa14a12f7f232c17f2ea826be35d617d']),
  mk('10-reh-afternoon', 'b204-10-reh-shabbat-afternoon-binder.txt', REH, 'Shabbat afternoon (Shoftim)',
    ['DEU16:18-16:20', 'DEU16:21-17:10', 'DEU17:11-17:13'], [44014, 1147, 18, 'ac4428e5d35f081be746b56f82e72abed2ed991b3b0e1b94536a4f73b321d8e3']),
  mk('11-ki-teitzei-afternoon', 'b204-11-ki-teitzei-shabbat-afternoon-binder.txt', KITEITZEI, 'Shabbat afternoon (Ki Tavo)',
    ['DEU26:1-26:3', 'DEU26:4-26:11', 'DEU26:12-26:15'], [42417, 1107, 15, 'e9e4d3e24eb5f2a607a26c2b34d768e6fe4792acad167eeb5371591abdcafbf9']),
  mk('12-nitzavim-vayeilech-tri1', 'b204-12-nitzavim-vayeilech-triennial-1-binder.txt', NITZVAY1, T1,
    ['DEU29:9-29:11', 'DEU29:12-29:14', 'DEU29:15-29:28', 'DEU30:1-30:3', 'DEU30:4-30:6', 'DEU30:7-30:10', 'DEU30:11-30:14', 'DEU30:11-30:14'], [97622, 2523, 38, '739f720db4e87b0a57cc30cd9b7de35486b4b4d280f4b178ee3173d5ca70e700']),
  mk('13-rosh-hashanah-1-std-2028', 'b204-13-rosh-hashanah-day-1-standard-2028-binder.txt', RH28, 'Rosh Hashanah Day 1-Standard Melody',
    ['GEN21:1-21:4', 'GEN21:5-21:12', 'GEN21:13-21:21', 'GEN21:22-21:27', 'GEN21:28-21:34', 'NUM29:1-29:6'], [76075, 1951, 40, '4c9417508a0f0eb9062d247d317e6991f45ed01c1df72d00f3bee91d43416275'],
    'Rosh Hashanah Day 1-Standard Melody', MAFTIR6),
  mk('14-yom-kippur-shabbat-sephardim-std-2028', 'b204-14-yom-kippur-shabbat-shacharit-some-sephardim-std-2028-binder.txt', YK28,
    'Shabbat Yom Kippur-Shacharit-Some Sephardim-Std. Melody',
    ['LEV16:1-16:3', 'LEV16:4-16:6', 'LEV16:7-16:11', 'LEV16:12-16:15', 'LEV16:16-16:18', 'LEV16:19-16:26', 'LEV16:27-16:34', 'NUM29:7-29:11'], [94948, 2434, 39, 'b081ecf9dea8a1a3f8b0a8a3557382ff1fc623d87593f877473b3e7482c22830'],
    'Shabbat Yom Kippur-Shacharit-Some Sephardim-Std. Melody'),
  mk('15-yom-kippur-reform-alt-std', 'b204-15-yom-kippur-shacharit-reform-alt-standard-binder.txt', YK26, 'Shacharit Reform  Alt.-Standard Melody',
    ['DEU29:9-29:14', 'DEU30:1-30:4', 'DEU30:5-30:7', 'DEU30:8-30:10', 'DEU30:11-30:16', 'DEU30:17-30:20'], [68189, 1766, 26, '5bb1bb1ca9b957944385793ebaec6430e3ca2ffebe9bd51d4218105503cb5d5e']),
  mk('16-shmini-atzeret-israel', 'b204-16-shmini-atzeret-israel-simchat-torah-binder.txt', SHMINI_IL, 'Israel (Simchat Torah)',
    ['DEU33:1-33:7', 'DEU33:8-33:12', 'DEU33:13-33:17', 'DEU33:18-33:21', 'DEU33:22-33:26', 'DEU33:27-34:12', 'GEN1:1-2:3'], [149644, 3820, 75, '59c66ab73daa9fb4409a560595f387f3c6f3040b4a51b90340d273c34250d13a'],
    undefined, CHATAN),
  mk('17-chanukah-2-ashkenazim', 'b204-17-chanukah-day-2-weekday-ashkenazim-binder.txt', CHANUKAH25, 'Day 2 Weekday - Ashkenazim',
    ['NUM7:18-7:20', 'NUM7:21-7:23', 'NUM7:24-7:29'], [20882, 545, 12, '3d73978816138cb3c29a655b49cd032fa7a47ef080e63c1e38f25626029eb994']),
];
const ROWS = CASES.map((c) => c.row);
/** neighbour lines that sing the captured string too (pinned equal, not red); found by the red check below, which pins every
 *  equal neighbour here */
const SAME: [string, Other][] = [];
const SAME_N = 0;
const TITLE = 'b204: phase 3, seventeen readings whole in Binder (Numbers and Deuteronomy Shabbat lines, two In Israel; Rosh Hashanah, Yom Kippur, Sh\'mini Atzeret In Israel, Chanukah)';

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
    // the default range is the same In Israel (items 2 and 16; range-b204-2 and 16.png = range-ref-default-21dec.png)
    expect(lab(rangeOn(0, 'israel'))).toBe(RANGES[0]);
    for (const row of ROWS) {
      const rs = rowsIn(row.off, row.loc), i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} ${row.iso}`).toEqual(row.around);
    }
    // red: the day before shows other ranges; the neighbouring offsets are other ranges; a row of another range is not in the default
    for (const o of Object.keys(RANGES).map(Number)) {
      expect(lab(rangeOn(o, RANGE_LOCS[o], '2026-12-20')), `offset ${o} on 20-Dec`).not.toBe(RANGES[o]);
      for (const x of [o - 1, o + 1]) expect(lab(rangeOn(x, RANGE_LOCS[o])), `offset ${x}`).not.toBe(RANGES[o]);
    }
    for (const row of ROWS.filter((r) => r.off !== 0)) expect(rowsIn(0, row.loc), row.label).not.toContain(row.around[row.at]);
    // red: the location matters: In Israel 2026 Balak is its own row (Diaspora: Chukkat+Balak), and Sh'mini Atzeret 2026 has no
    // Simchat Torah row after it; in Diaspora these lists are not the shots'
    for (const row of ROWS.filter((r) => r.loc === 'israel')) {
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
    expect(tri.length).toBe(4);
    for (const r of tri) for (const cy of [1, 2, 3] as const) expect(groupsOf(r, cy)[0], `${r.label} ${cy}`).toContain(`Shabbat Triennial year ${cy}`);
    expect(seen).toBeGreaterThanOrEqual(3 * tri.length);
  });
  it('pinned equal: neighbour lines that sing the captured string (the same tabs on another Triennial year)', () => {
    expect(SAME.length).toBe(SAME_N);
    for (const [k, n] of SAME) {
      const c = caseOf(k);
      expect(neighboursOf(c), k).toContainEqual(n);
      expect(tabParts(otherOf(c, n)).map((t) => `${t.key}=${t.raw}`), k).toEqual(c.tabs);
      expect(report(play(otherOf(c, n)), golden(c.f)), `${k} vs ${JSON.stringify(n)}`).toBe('byte-identical');
    }
  });
  // ---- R-CREATION-DAY-WORDS (item 16): Binder has the IN_CREATION_DAY contexts but no Gen 1 tooltips; it sings the six
  // creation-day phrases of the Chatan Bereishit tab festively all the same ----
  const ruleOff = <T,>(f: () => T): T => { CREATION_DAY_WORDS_RULE.on = false; try { return f(); } finally { CREATION_DAY_WORDS_RULE.on = true; } };
  const strip = (m: string) => m.replace(/^\[:index mark \d+\]/, '');
  it('R-CREATION-DAY-WORDS red/green on b204-16: the six "va-yehi erev va-yehi voker yom ..." phrases of Gen 1 (Chatan Bereishit) sung with Binder\'s IN_CREATION_DAY contexts, on the words every tooltip-bearing style names', () => {
    // the data: Binder has the contexts and no Simchat Torah tooltip for Gen 1; Common Melody's tooltips name exactly the fixed words
    const binder = chosenStyle(styles, 'Torah', BINDER)!, cm = chosenStyle(styles, 'Torah', CM)!;
    expect(binder.melodies.filter((m) => /^GEN1:/i.test(m.loc)).length).toBe(0);
    const tips = (st: Style) => st.melodies.filter((m) => /^GEN1:/i.test(m.loc) && /simchat torah/i.test(m.tip ?? ''))
      .map((m) => [Number(m.loc.split(':')[1]), m.startWord, m.endWord]).sort((a, b) => a[0] - b[0]);
    expect(tips(cm)).toEqual(CREATION_DAY_WORDS.map((x) => [...x]));
    // every style with tooltips names the same words; the styles without them that sing the contexts are the three Binder styles
    const withTips = styles.filter((st) => tips(st).length), bare = styles.filter((st) => !tips(st).length && creationDayAttribs(st));
    expect(withTips.length).toBeGreaterThanOrEqual(10);
    for (const st of withTips) expect(tips(st).filter((x, i, a) => i === 0 || x[0] !== a[i - 1][0]), st.name).toEqual(CREATION_DAY_WORDS.map((x) => [...x]));
    expect(bare.map((st) => st.name.trim()).sort()).toEqual(['Ashkenazic - Binder', 'Ashkenazic - Binder Mod 2', 'Ashkenazic - Binder/Mod 1']);
    // red: without the rule Binder has no creation-day words, and no style without the contexts gets any
    expect(ruleOff(() => creationDayAttribs(binder))).toBeNull();
    expect(ruleOff(() => styles.filter((st) => !tips(st).length && creationDayAttribs(st)).length)).toBe(0);
    expect(creationDayAttribs(chosenStyle(styles, 'Torah', SPIRO)!)).toBeNull();
    const c = caseOf('16-shmini-atzeret-israel'), g = golden(c.f), gm = splitMarks(g).marks;
    // green: the rule
    expect(report(play(optOf(c)), g)).toBe('byte-identical');
    // red: plain, the call differs in six clusters (one a phrase, each from its "va-yehi"), 72 marks, the same mark count
    const off = ruleOff(() => play(optOf(c))), om = splitMarks(off).marks;
    expect(om.length).toBe(gm.length);
    const diff = om.map((m, i) => (m !== gm[i] ? i : -1)).filter((i) => i >= 0);
    expect(diff.length).toBe(72);
    const starts = diff.filter((i, j) => j === 0 || i - diff[j - 1] > 20);
    expect(starts).toEqual([2193, 2344, 2602, 2886, 3111, 3665]);
    for (const st of starts) {
      expect(strip(gm[st]), `${st}`).toBe('[V <0,277>AH<326,277>Y <0,277> ]');
      expect(strip(om[st]), `${st}`).toBe('[V <0,174>AH<326,174>Y <0,174> ]');
      expect(diff.filter((i) => i >= st && i < st + 15).length, `${st}`).toBe(12);
    }
    // Common Melody's own festive phrases are its tooltips' (unchanged by the rule: its Simchat Torah golden m461 is gated elsewhere)
    expect(ruleOff(() => play(optOf(c), styleOf(optOf(c), CM)))).toBe(play(optOf(c), styleOf(optOf(c), CM)));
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
