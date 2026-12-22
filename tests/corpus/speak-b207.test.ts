// THE b207 GATE (reference batch 207, 2026-12-21/22: tt-handoff/shots/b207/README.txt, SHA256SUMS verified (142 files); copies in
// tests/fixtures/golden/b207-*). The twelfth batch of phase 3 of the verify plan (docs/verify-plan.md): seventeen readings played
// whole in "Ashkenazic - Binder" (set in What you hear for the item's reading type: the Haftarah list for items 1-10, the Torah list
// for 11-17; *-style.png, all seventeen melody boxes pixel-identical). TT6 6.0.422 under Wine, a fresh launch per capture, defaults
// (Accent blank), every tab ticked, toolbar Play from the first tab's w1 to the end, one speak call each (.times: one line each; the
// reference does not wait real time after Play), All Readings. Location In Israel for items 6 and 7 (the radio clicked right after
// opening the picker; both rerun after item 17 with the right lines, the app's clock set back to 21-Dec), Diaspora otherwise.
// CAPTURE DAY 2026-12-21, pinned, not the clock: the default range 1-Dec.-2025..10-Jan.-2028 (the same In Israel), -1 year
// 14-Dec.-2024..23-Jan.-2027 (item 4) (range-b207-N.png = range-ref-*-21dec.png, AE 0). Triennial items: the row selected first,
// then the cycle dropdown (years 2 and 3; the picker shot shows the cycle box). Each catalogue item is opened from the picker row
// and line *-picker.png shows (rowOptions, Details = our tabs, *-top.png = the tab row). Item 11 is a custom reading.
//    1  B'har+B'chukotai 9-May-2026 "Haftarah" (Jer 16:19-17:14)                                         35,366 B  marks 0..932
//    2  Chukkat+Balak 27-Jun-2026 "Haftarah" (Mic 5:6-6:8)                                               33,840 B  marks 0..893
//    3  Mattot+Masei 11-Jul-2026 "Haftarah: Most Ashkenazim" (Jer 2:4-28, 3:4; two sections)            58,024 B  marks 0..1519
//    4  Vayeilech 27-Sep-2025 (-1 year) "Haftarah: Most Ashkenazim:Between Rosh Hashanah and Yom Kippur"
//       (Hos 14:2-10, Joe 2:11-27, Mic 7:18-20; three sections)                                          64,254 B  marks 0..1676
//    5  Yom Kippur 21-Sep-2026 "Haftarah: Shacharit" (Isa 57:14-58:14)                                   51,614 B  marks 0..1341
//    6  Sh'mini Atzeret 3-Oct-2026, In Israel, "Haftarah: Haftarat Simchat Torah-Israel: Ashkenazim and Chabad" (Jos 1:1-18)
//                                                                                                          52,117 B  marks 0..1362
//    7  the same row, "Haftarah: Haftarat Simchat Torah-Israel: Sephardim" (Jos 1:1-9)                    24,766 B  marks 0..650
//    8  Chanukah 15-Dec-2025 > 22-Dec-2025 "Haftarah: Shabbat Chanukah+Rosh Chodesh+Erev Rosh Chodesh"
//       (Zec 2:14-4:7, Isa 66:1, Isa 66:23, 1Sa 20:18, 1Sa 20:42; five sections joined in one call)     62,197 B  marks 0..1625
//    9  Pesach 2-Apr-2026 > 9-Apr-2026 "Haftarah: Pesach Shabbat Chol HaMoed (Some - EZE36:37-37:14) " (two sections)
//                                                                                                          44,226 B  marks 0..1174
//   10  the same row, "Haftarah: Pesach Shabbat Chol HaMoed (Some - EZE37:1-37:17) "                      45,067 B  marks 0..1193
//   11  Custom Torah, Rishon = LEV13:23-13:24 and nothing else (b207-11-dialog0/dialog.png), unnamed, not saved, opened
//       ("Customized reading", one tab Lev. 13:23-13:24), Play from w1                                    4,154 B  marks 0..107
//   12  B'reisheet 10-Oct-2026 "Shabbat" (Gen 1:1-6:8; an ordinary Shabbat: no creation-day melody)     298,884 B  marks 0..7626
//   13  the same row, "Shabbat Triennial year 2" (Gen 2:4-4:26)                                         157,145 B  marks 0..4024
//   14  the same row, "Shabbat Triennial year 3" (Gen 5:1-6:8)                                           77,911 B  marks 0..2012
//   15  Noach 17-Oct-2026 "Shabbat" (Gen 6:9-11:32)                                                     290,059 B  marks 0..7400
//   16  the same row, "Shabbat Triennial year 2" (Gen 8:15-10:32)                                       123,619 B  marks 0..3160
//   17  the same row, "Shabbat Triennial year 3" (Gen 11:1-32)                                           64,123 B  marks 0..1643
// Results: docs/OBSERVED.md "reference batch 207".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType, typeLabel } from '../../src/core/melody/styles';
import { auxType, melodyRowTypes } from '../../src/core/melody/auxMelody';
import { CREATION_DAY_WORDS_RULE } from '../../src/core/melody/passages';
import { absFromIso } from '../../src/core/calendar/hebrew';
import { detailsText, pickerRows, pickerRange, rangeLabel, rowOptions, openTarget, type Cycle } from '../../src/core/calendar/picker';
import type { Locale } from '../../src/core/calendar/parsha';
import { CUSTOM_TYPES, UNSAVED_TITLE, customCatalog, customType, openedName, rangeProblem } from '../../src/core/custom/custom';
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

/** CAPTURE DAY (pinned, not the clock) and the ranges of that day the items were picked in (offset: label), in Diaspora (the
 *  default range is the same In Israel: items 6 and 7) */
const DAY = '2026-12-21';
const RANGES: Record<number, string> = { 0: '1-Dec.-2025..10-Jan.-2028', [-1]: '14-Dec.-2024..23-Jan.-2027' };
const RULE = '---------------------';
const TORAH_D = ['Kohen', 'Levi', 'Shlishi', 'Revii', 'Chamishi', 'Shishi', 'Shvii', 'Maftir'];
const TORAH_K = ['KOHEN', 'LEVI', 'SHLISHI', 'REVII', 'CHAMISHI', 'SHISHI', 'SHVII', 'MAFTIR'];
const SEVEN = ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir'];
const BOOK: Record<string, string> = { GEN: 'Gen', LEV: 'Lev', ISA: 'Isa', HOS: 'Hos', JER: 'Jer', MIC: 'Mic', JOE: 'Joe', JOS: 'Jos', ZEC: 'Zec',
  '1SA': '1Sa', EZE: 'Eze' };
/** the tab row's ranges as the *-top.png shots show them ("Zec. 2:14-4:7", "1Sa. 20:18-20:18") */
const top = (rs: string[]) => rs.map((r) => { const [a, b] = r.slice(3).split('-'); return `${BOOK[r.slice(0, 3)]}. ${a}-${b}`; });

const D = { loc: 'diaspora' as Locale }, I = { loc: 'israel' as Locale };
// b207-1, 9 and 10-picker.png: Vayikra to Nasso 2026 (the B'midbar/Numbers header left out; as b206-8)
const APR26 = ['Vayikra 21-Mar-2026', 'Tzav 28-Mar-2026', 'Pesach 2-Apr-2026 > 9-Apr-2026', "Sh'mini 11-Apr-2026", 'Rosh Chodesh Iyyar 17-Apr-2026/18-Apr-2026',
  "Tazria+M'tzora 18-Apr-2026", "Acharei+K'doshim 25-Apr-2026", 'Emor 2-May-2026', "B'har+B'chukotai 9-May-2026", "B'midbar 16-May-2026",
  'Rosh Chodesh Sivan 17-May-2026', 'Shavuot 22-May-2026/23-May-2026', 'Nasso 30-May-2026'];
// b207-2 and 3-picker.png: Shavuot to Tisha B'Av 2026 (the D'varim/Deuteronomy header left out); Diaspora: Chukkat+Balak one row
const JUN26 = ['Shavuot 22-May-2026/23-May-2026', 'Nasso 30-May-2026', "B'ha'alotcha 6-Jun-2026", "Sh'lach 13-Jun-2026",
  'Rosh Chodesh Tammuz 15-Jun-2026/16-Jun-2026', 'Korach 20-Jun-2026', 'Chukkat+Balak 27-Jun-2026', 'Fast of Tammuz 2-Jul-2026', 'Pinchas 4-Jul-2026',
  'Mattot+Masei 11-Jul-2026', 'Rosh Chodesh Av 15-Jul-2026', "D'varim 18-Jul-2026", "Tisha B'Av 23-Jul-2026"];
// b207-4-picker.png, -1 year: Fast of Gedalia to Lech L'cha 2025 (the B'reisheet/Genesis header left out; as b202-16)
const OCT25 = ['Fast of Gedalia 25-Sep-2025', 'Vayeilech 27-Sep-2025', 'Yom Kippur 2-Oct-2025', "Ha'azinu 4-Oct-2025",
  "V'zot Hab'rachah Mon,Thu+Shab from 6-Oct-2025", 'Sukkot 7-Oct-2025 > 12-Oct-2025', 'Hoshana Rabbah 13-Oct-2025', "Sh'mini Atzeret 14-Oct-2025",
  'Simchat Torah 15-Oct-2025', "B'reisheet 18-Oct-2025", 'Rosh Chodesh Heshvan 22-Oct-2025/23-Oct-2025', 'Noach 25-Oct-2025', "Lech L'cha 1-Nov-2025"];
// b207-5 and 12 to 14-picker.png: Ha'azinu to Chayei Sarah 2026 (the B'reisheet/Genesis header left out; as b204-15)
const OCT26 = ["Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026', "V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026", 'Sukkot 26-Sep-2026 > 1-Oct-2026',
  'Hoshana Rabbah 2-Oct-2026', "Sh'mini Atzeret 3-Oct-2026", 'Simchat Torah 4-Oct-2026', "B'reisheet 10-Oct-2026", 'Rosh Chodesh Heshvan 11-Oct-2026/12-Oct-2026',
  'Noach 17-Oct-2026', "Lech L'cha 24-Oct-2026", 'Vayeira 31-Oct-2026', 'Chayei Sarah 7-Nov-2026'];
// b207-6 and 7-picker.png, In Israel: Fast of Gedalia to Chayei Sarah 2026 (as b204-16); no Simchat Torah row In Israel
const OCT26_IL = ['Fast of Gedalia 14-Sep-2026', "Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026', "V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026",
  'Sukkot 26-Sep-2026 > 1-Oct-2026', 'Hoshana Rabbah 2-Oct-2026', "Sh'mini Atzeret 3-Oct-2026", "B'reisheet 10-Oct-2026",
  'Rosh Chodesh Heshvan 11-Oct-2026/12-Oct-2026', 'Noach 17-Oct-2026', "Lech L'cha 24-Oct-2026", 'Vayeira 31-Oct-2026', 'Chayei Sarah 7-Nov-2026'];
// b207-8-picker.png: Vayishlach 2025 to Yitro 2026 (the Sh'mot/Exodus header left out; as b206-2)
const DEC25 = ['Vayishlach 6-Dec-2025', 'Vayeishev 13-Dec-2025', 'Chanukah 15-Dec-2025 > 22-Dec-2025', 'Mikeitz 20-Dec-2025', 'Vayigash 27-Dec-2025',
  'Fast of Tevet 30-Dec-2025', 'Vaychi 3-Jan-2026', "Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026", 'Rosh Chodesh Shevat 19-Jan-2026', 'Bo 24-Jan-2026',
  "B'shalach 31-Jan-2026", 'Yitro 7-Feb-2026'];
// b207-15 to 17-picker.png: Simchat Torah to Chanukah 2026 (the B'reisheet/Genesis header left out; as b206-12)
const OCT26N = ['Simchat Torah 4-Oct-2026', "B'reisheet 10-Oct-2026", 'Rosh Chodesh Heshvan 11-Oct-2026/12-Oct-2026', 'Noach 17-Oct-2026', "Lech L'cha 24-Oct-2026",
  'Vayeira 31-Oct-2026', 'Chayei Sarah 7-Nov-2026', 'Rosh Chodesh Kislev 10-Nov-2026/11-Nov-2026', "Tol'dot 14-Nov-2026", 'Vayeitzei 21-Nov-2026',
  'Vayishlach 28-Nov-2026', 'Vayeishev 5-Dec-2026', 'Chanukah 5-Dec-2026 > 12-Dec-2026'];

/** a Shabbat row as its picker shot shows it: the Torah lines (the first on the cycle set), and the haftarot */
const shab = (loc: { loc: Locale }, iso: string, label: string, off: number, cycle: Cycle, torah: string[], haf: string[], around: string[], at: number): Row => ({
  ...loc, iso, label, off, cycle, shown: [[`Torah readings (${label})`, ...torah], [`Haftarah readings (${label})`, ...haf]], around, at });
const T2 = 'Shabbat Triennial year 2', T3 = 'Shabbat Triennial year 3';
const tor = (first: string, after: string) => [first, `Shabbat afternoon (${after})`, 'Weekday'];
const H = ['Haftarah'];
const BHAR = shab(D, '2026-05-09', "B'har+B'chukotai", 0, 0, tor('Shabbat', "B'midbar"), H, APR26, 8);
const CHUKKAT_BALAK = shab(D, '2026-06-27', 'Chukkat+Balak', 0, 0, tor('Shabbat', 'Pinchas'), H, JUN26, 6);
const MATTOT_MASEI = shab(D, '2026-07-11', 'Mattot+Masei', 0, 0, tor('Shabbat', "D'varim"), ['Haftarah: Most Ashkenazim', 'Haftarah: Sephardim'], JUN26, 9);
// b207-4-picker.png (-1 year): Vayeilech 2025, Shabbat Shuvah (four haftarot, the shot cuts the long ones short; as b134-1)
const VAYEILECH25: Row = { ...D, iso: '2025-09-27', label: 'Vayeilech', off: -1, cycle: 0,
  shown: [['Torah readings (Vayeilech)', 'Shabbat', "Shabbat afternoon - Ashkenazim (Ha'azinu)", "Shabbat afternoon - Sephardim (Ha'azinu)", 'Weekday'],
    ['Haftarah readings (Vayeilech)', 'Haftarah: Most Ashkenazim:Between Rosh Hashanah and Yom Kippur',
      'Haftarah: Sephardim, Chabad and per Etz Hayim:Between Rosh Hashanah and Yom Kippur', 'Haftarah: Ashkenazim per Hertz:Between Rosh Hashanah and Yom Kippur',
      'Haftarah: Ashkenazim Hosea14:2-10;Micah7:18-20:Between Rosh Hashanah and Yom Kippur']],
  around: OCT25, at: 1 };
// b207-5-picker.png: the Yom Kippur 2026 row, a weekday (the Torah list scrolls; as b204-15)
const YK_MIN = ['Minchah-Standard Melody (Many Congregations)', 'Minchah-Standard Melody - Some Sephardim', 'Minchah-Holiday Melody (Some Congregations)',
  'Minchah-Standard Melody (Alt. Harlow Machzor and Lev Shalem)', 'Minchah-Standard Melody (Alt. Machzor Hadash)', 'Minchah-Standard Melody (Mishk. Hanefesh)',
  'Minchah-Standard Melody (Alt. Mishk. Hanefesh)', 'Minchah (Alt. Gates of Rep. Std Melody)', 'Minchah (Alt. Gates of Rep. Holiday Melody)'];
const YK26: Row = { ...D, iso: '2026-09-21', label: 'Yom Kippur', off: 0, cycle: 0,
  shown: [['Torah readings (Yom Kippur)', 'Shacharit-Holiday Melody', 'Shacharit-Standard Melody', 'Shacharit-Some Sephardim-Standard Melody',
    'Shacharit Reform Alt.-Holiday Melody', 'Shacharit Reform  Alt.-Standard Melody', ...YK_MIN],
  ['Haftarah readings (Yom Kippur)', 'Haftarah: Shacharit', 'Haftarah: Shacharit - Alternate', 'Haftarah: Minchah (Jonah)']], around: OCT26, at: 1 };
// b207-6 and 7-picker.png, In Israel: the Sh'mini Atzeret 2026 row (Simchat Torah's day In Israel: two Torah lines, two haftarot)
const SHMINI_IL: Row = { ...I, iso: '2026-10-03', label: "Sh'mini Atzeret", off: 0, cycle: 0,
  shown: [["Torah readings (Sh'mini Atzeret)", 'Israel (Simchat Torah)', "Israel Shabbat afternoon (B'reisheet)"],
    ["Haftarah readings (Sh'mini Atzeret)", 'Haftarah: Haftarat Simchat Torah-Israel: Ashkenazim and Chabad', 'Haftarah: Haftarat Simchat Torah-Israel: Sephardim']],
  around: OCT26_IL, at: 6 };
// b207-8-picker.png: the Chanukah 2025 row (day 6 is Shabbat Mikeitz and Rosh Chodesh; the Torah list scrolls; as b206-2)
const CHANUKAH25: Row = { ...D, iso: '2025-12-15', label: 'Chanukah', off: 0, cycle: 0,
  shown: [['Torah readings (Chanukah)', 'Day 1 Weekday', 'Day 2 Weekday - Ashkenazim', 'Day 2 Weekday - Sephardim', 'Day 3 Weekday - Ashkenazim',
    'Day 3 Weekday - Sephardim', 'Day 4 Weekday - Ashkenazim', 'Day 4 Weekday - Sephardim', 'Day 5 Weekday - Ashkenazim', 'Day 5 Weekday - Sephardim',
    'Day 6 (Shabbat Mikeitz+Rosh Chodesh)', 'Day 7 Weekday - Rosh Chodesh', 'Day 8 Weekday - Ashkenazim', 'Day 8 Weekday - Sephardim'],
  ['Haftarah readings (Chanukah)', 'Haftarah: Shabbat Chanukah+Rosh Chodesh+Erev Rosh Chodesh']], around: DEC25, at: 2 };
// b207-9 and 10-picker.png: the Pesach 2026 row (Chol HaMoed has a Shabbat: three haftarot for it, the catalogue's "(Some - ...)"
// lines end in a space; the Torah list scrolls; as b206-8)
const PESACH26: Row = { ...D, iso: '2026-04-02', label: 'Pesach', off: 0, cycle: 0,
  shown: [['Torah readings (Pesach)', 'Diaspora - Day 1 (Weekday)', 'Diaspora - Day 2', 'Diaspora - Intermed. Day 1 (on Shabbat)', 'Diaspora - Intermed. Day 2 (on Sunday)',
    'Diaspora - Intermed. Day 3 (on Monday)', 'Diaspora - Intermed. Day 4', 'Diaspora - Day 7 (Weekday)', 'Diaspora - Day 8 (Weekday)', "Shabbat afternoon (Sh'mini)"],
  ['Haftarah readings (Pesach)', 'Haftarah: Pesach Day 1', 'Haftarah: Pesach Day 2', 'Haftarah: Pesach Shabbat Chol HaMoed (Most congregations)',
    'Haftarah: Pesach Shabbat Chol HaMoed (Some - EZE36:37-37:14) ', 'Haftarah: Pesach Shabbat Chol HaMoed (Some - EZE37:1-37:17) ',
    'Haftarah: Pesach Shabbat Chol HaMoed (Some - EZE36:37-37:17) ', 'Haftarah: Pesach Day 7 - Diaspora', 'Haftarah: Pesach Day 8'],
  ['Megillah readings (Pesach)', 'Shir HaShirim']], around: APR26, at: 2 };
// b207-12 to 14-picker.png: B'reisheet 2026 is Shabbat Erev Rosh Chodesh (its one haftarah); Annual lists "Shabbat - Shishi at v5:1"
const BRH_H = ["Haftarah readings (B'reisheet)", 'Haftarah: Shabbat Erev Rosh Chodesh'];
const brh = (cycle: Cycle, torah: string[]): Row => ({ ...D, iso: '2026-10-10', label: "B'reisheet", off: 0, cycle,
  shown: [["Torah readings (B'reisheet)", ...torah], BRH_H], around: OCT26, at: 7 });
const BREISHEET = brh(0, ['Shabbat', 'Shabbat - Shishi at v5:1', 'Shabbat afternoon (Noach)', 'Weekday']);
const BREISHEET2 = brh(2, tor(T2, 'Noach')), BREISHEET3 = brh(3, tor(T3, 'Noach'));
const NOACH_H = ['Haftarah: Most Ashkenazim', 'Haftarah: Sephardim and Chabad'];
const NOACH = shab(D, '2026-10-17', 'Noach', 0, 0, tor('Shabbat', "Lech L'Cha"), NOACH_H, OCT26N, 3);
const NOACH2 = shab(D, '2026-10-17', 'Noach', 0, 2, tor(T2, "Lech L'Cha"), NOACH_H, OCT26N, 3);
const NOACH3 = shab(D, '2026-10-17', 'Noach', 0, 3, tor(T3, "Lech L'Cha"), NOACH_H, OCT26N, 3);

/** the row's other lines (all groups) on the case's cycle, and for a cycle line (a "Shabbat..." line) the same row's Torah line on
 *  each other cycle year */
const isCycleLine = (text: string) => /^Shabbat( Triennial year \d)?$|\(Shabbat [^)]*\)$/.test(text);
/** a case; `names` = [tab keys, tab labels, Details names] where the reading's tabs are not the usual aliyot or sections; `head` =
 *  the Details pane's first line where it is the line alone (the line names the row: "Haftarah: Shabbat Chanukah+...") */
const mk = (k: string, f: string, row: Row, text: string, type: 'Torah' | 'Haftarah', rs: string[], size: [number, number, number, string],
  head = `${row.label}: ${text}`): Case => {
  const n: [string[], string[], string[]] = type === 'Torah' ? [TORAH_K, SEVEN, TORAH_D]
    : [rs.map((_, i) => `R${i + 1}`), rs.map((_, i) => `Section ${i + 1}`), rs.map((_, i) => `Reading section ${i + 1}`)];
  return { k, f, bytes: size[0], last: size[1], ends: size[2], sha: size[3], row, text, type, melody: BINDER,
    tabs: rs.map((r, i) => `${n[0][i]}=${r}`), labels: n[1].slice(0, rs.length), top: top(rs),
    details: [head, type, RULE, ...rs.map((r, i) => `${n[2][i]}: ${r}`)], neighbours: [] };
};
const CASES: Case[] = [
  mk('1-bhar-bchukotai-haftarah', 'b207-1-bhar-bchukotai-haftarah-binder.txt', BHAR, 'Haftarah', 'Haftarah', ['JER16:19-17:14'],
    [35366, 932, 17, '80b006401f44cb96ebf9b3694c12e9b8ffd3e2ed9f1f9c1607b442fb3614d2de']),
  mk('2-chukkat-balak-haftarah', 'b207-2-chukkat-balak-haftarah-binder.txt', CHUKKAT_BALAK, 'Haftarah', 'Haftarah', ['MIC5:6-6:8'],
    [33840, 893, 17, '188bec1f55acd38f14e1e83f2bd766a5aa3a3d28ef96ccc77ca46cf95aeca8a7']),
  mk('3-mattot-masei-haftarah-most-ashk', 'b207-3-mattot-masei-haftarah-most-ashkenazim-binder.txt', MATTOT_MASEI, 'Haftarah: Most Ashkenazim', 'Haftarah',
    ['JER2:4-2:28', 'JER3:4-3:4'], [58024, 1519, 26, '318647760a41adb33348f70a0ab6f5b2460877d43239c09cf4511d4d425925d2']),
  mk('4-vayeilech-haftarah-most-ashk-2025', 'b207-4-vayeilech-haftarah-most-ashkenazim-between-rh-yk-2025-binder.txt', VAYEILECH25,
    'Haftarah: Most Ashkenazim:Between Rosh Hashanah and Yom Kippur', 'Haftarah', ['HOS14:2-14:10', 'JOE2:11-2:27', 'MIC7:18-7:20'],
    [64254, 1676, 29, 'e7dfeff8b89772df79d4029d2a1419f8854e7417a3e3146e34881ddb2df1e4f8']),
  mk('5-yom-kippur-haftarah-shacharit', 'b207-5-yom-kippur-haftarah-shacharit-binder.txt', YK26, 'Haftarah: Shacharit', 'Haftarah', ['ISA57:14-58:14'],
    [51614, 1341, 22, '9721772264567c68a0ee2c4616ee3aba5e155650d2e229865b440745ecd844f5']),
  mk('6-shmini-atzeret-israel-haftarah-ashk-chabad', 'b207-6-shmini-atzeret-israel-haftarah-simchat-torah-ashkenazim-chabad-binder.txt', SHMINI_IL,
    'Haftarah: Haftarat Simchat Torah-Israel: Ashkenazim and Chabad', 'Haftarah', ['JOS1:1-1:18'],
    [52117, 1362, 18, 'f7cdc9c3d9155f931b61901c196d506b098c06276dce7316936225ff133aa3df']),
  mk('7-shmini-atzeret-israel-haftarah-seph', 'b207-7-shmini-atzeret-israel-haftarah-simchat-torah-sephardim-binder.txt', SHMINI_IL,
    'Haftarah: Haftarat Simchat Torah-Israel: Sephardim', 'Haftarah', ['JOS1:1-1:9'],
    [24766, 650, 9, '178caac7cd6ff3bc8299679e08b7ac8363d58ec8da4db74c4ec00d8145750749']),
  // three haftarah portions joined: Shabbat Chanukah (Zec 2:14-4:7), Shabbat Rosh Chodesh's first and last verses (Isa 66:1, 66:23),
  // Erev Rosh Chodesh's (1Sa 20:18, 20:42); the Details pane's first line is the line alone
  mk('8-chanukah-haftarah-shabbat-rc-erev-rc', 'b207-8-chanukah-haftarah-shabbat-rosh-chodesh-erev-rosh-chodesh-binder.txt', CHANUKAH25,
    'Haftarah: Shabbat Chanukah+Rosh Chodesh+Erev Rosh Chodesh', 'Haftarah', ['ZEC2:14-4:7', 'ISA66:1-66:1', 'ISA66:23-66:23', '1SA20:18-20:18', '1SA20:42-20:42'],
    [62197, 1625, 25, 'f65c9d2d89ad337bd3108939f414caf928674cc859bf77016d0110eef1de5c84'], 'Haftarah: Shabbat Chanukah+Rosh Chodesh+Erev Rosh Chodesh'),
  mk('9-pesach-haftarah-chm-eze36_37-37_14', 'b207-9-pesach-haftarah-shabbat-chol-hamoed-eze36-37-37-14-binder.txt', PESACH26,
    'Haftarah: Pesach Shabbat Chol HaMoed (Some - EZE36:37-37:14) ', 'Haftarah', ['EZE36:37-36:38', 'EZE37:1-37:14'],
    [44226, 1174, 16, 'a610612ad84f12a6b0b6f45621fa2290931195e69ece79691a81bcf21de1fb04'], 'Haftarah: Pesach Shabbat Chol HaMoed (Some - EZE36:37-37:14) '),
  mk('10-pesach-haftarah-chm-eze37_1-37_17', 'b207-10-pesach-haftarah-shabbat-chol-hamoed-eze37-1-37-17-binder.txt', PESACH26,
    'Haftarah: Pesach Shabbat Chol HaMoed (Some - EZE37:1-37:17) ', 'Haftarah', ['EZE37:1-37:17'],
    [45067, 1193, 17, 'f3749c89506206dd45cec77331c8a21d91079d8467de0792210e8a565617184e'], 'Haftarah: Pesach Shabbat Chol HaMoed (Some - EZE37:1-37:17) '),
  mk('12-breisheet', 'b207-12-breisheet-shabbat-binder.txt', BREISHEET, 'Shabbat', 'Torah',
    ['GEN1:1-2:3', 'GEN2:4-2:19', 'GEN2:20-3:21', 'GEN3:22-4:18', 'GEN4:19-4:22', 'GEN4:23-5:24', 'GEN5:25-6:8', 'GEN6:5-6:8'],
    [298884, 7626, 150, '9b943a20fb17b878afdc55fe8f0d887021677f6ac5603c5683c11e82a0c112ba']),
  mk('13-breisheet-tri2', 'b207-13-breisheet-triennial-2-binder.txt', BREISHEET2, T2, 'Torah',
    ['GEN2:4-2:9', 'GEN2:10-2:19', 'GEN2:20-2:25', 'GEN3:1-3:21', 'GEN3:22-3:24', 'GEN4:1-4:18', 'GEN4:19-4:26', 'GEN4:23-4:26'],
    [157145, 4024, 76, 'b5b59709f747bbd0b54f0f2f44208dd9b6ba8416ccdbc7139104b5d38d999631']),
  mk('14-breisheet-tri3', 'b207-14-breisheet-triennial-3-binder.txt', BREISHEET3, T3, 'Torah',
    ['GEN5:1-5:5', 'GEN5:6-5:8', 'GEN5:9-5:14', 'GEN5:15-5:20', 'GEN5:21-5:24', 'GEN5:25-5:31', 'GEN5:32-6:8', 'GEN6:5-6:8'],
    [77911, 2012, 44, '577ddaae0e050833bcd8691907b18e001ec2efd6d80426810602e1425745d7b4']),
  mk('15-noach', 'b207-15-noach-shabbat-binder.txt', NOACH, 'Shabbat', 'Torah',
    ['GEN6:9-6:22', 'GEN7:1-7:16', 'GEN7:17-8:14', 'GEN8:15-9:7', 'GEN9:8-9:17', 'GEN9:18-10:32', 'GEN11:1-11:32', 'GEN11:29-11:32'],
    [290059, 7400, 157, '286bee0f0887f2f7f65d5b8dcf7ebe9e6c2d89056f83d2e540f9a9890a5a5aca']),
  mk('16-noach-tri2', 'b207-16-noach-triennial-2-binder.txt', NOACH2, T2, 'Torah',
    ['GEN8:15-8:22', 'GEN9:1-9:7', 'GEN9:8-9:17', 'GEN9:18-9:29', 'GEN10:1-10:14', 'GEN10:15-10:20', 'GEN10:21-10:32', 'GEN10:26-10:32'],
    [123619, 3160, 76, 'b484ff04267e7aa7fe495c370533aa3f5e5cc14527cb01444d36072421f139d5']),
  mk('17-noach-tri3', 'b207-17-noach-triennial-3-binder.txt', NOACH3, T3, 'Torah',
    ['GEN11:1-11:4', 'GEN11:5-11:9', 'GEN11:10-11:13', 'GEN11:14-11:17', 'GEN11:18-11:21', 'GEN11:22-11:25', 'GEN11:26-11:32', 'GEN11:29-11:32'],
    [64123, 1643, 36, '8ad54ef9c8244ed0e4ccc93859081cc4e48beb7f7b0bb7e6a924d1e07953e4d4']),
];
const ROWS = CASES.map((c) => c.row);
/** neighbour lines that sing the captured string too (pinned equal, not red); found by the red check below, which pins every
 *  equal neighbour here */
const SAME: [string, Other][] = [];
const SAME_N = 0;
const TITLE = 'b207: phase 3, seventeen readings whole in Binder (ten haftarot, custom LEV13:23-13:24, B\'reisheet and Noach Annual and Triennial years 2 and 3)';

/** The classic Custom readings form's Open, unnamed, type Torah, Rishon only (b207-11-dialog.png). */
const custom = (range: string): SedrotOption => customCatalog([openedName({ name: '', type: 'torah', slots: { KOHEN: range } })], db)[0].options[0];
const C11 = { f: 'b207-11-custom-lev13-23-24-binder.txt', range: 'LEV13:23-13:24', bytes: 4154, last: 107, ends: 2, sha: 'b84748140a4b309b86e0fa555d5d2edd0b8383844bd2ddef34ef8bfc475e403d',
  others: ['LEV13:22-13:24', 'LEV13:23-13:23', 'LEV13:24-13:24', 'LEV13:23-13:25'] };

// ---- the shared body (speak-b205-206's) ----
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
    const fs_ = [...CASES.map((c) => c.f), C11.f];
    expect(new Set(fs_.map((f) => golden(f))).size).toBe(fs_.length);
    const mine = new Set(fs_), sizes = new Set([...CASES.map((c) => c.bytes), C11.bytes]);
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
    // the default range is the same In Israel (items 6 and 7; range-b207-6/7.png = range-ref-default-21dec.png)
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
    const past = ROWS.filter((r) => r.off !== 0);
    expect(past.length).toBe(1);
    for (const row of past) expect(rowsIn(0, row.loc), row.label).not.toContain(row.around[row.at]);
    // red: the location matters: In Israel Sh'mini Atzeret 2026 has no Simchat Torah row after it; in Diaspora the list is not the shot's
    const il = ROWS.filter((r) => r.loc === 'israel');
    expect(il.length).toBe(2);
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
    expect(tri.length).toBe(4);
    for (const r of tri) for (const cy of [1, 2, 3] as const) expect(groupsOf(r, cy)[0], `${r.label} ${cy}`).toContain(`Shabbat Triennial year ${cy}`);
    expect(seen).toBeGreaterThanOrEqual(3 * tri.length);
    // "Shabbat - Shishi at v5:1" is an Annual line of B'reisheet only
    for (const cy of [0, 1, 2, 3] as const) expect(groupsOf(BREISHEET, cy).flat().includes('Shabbat - Shishi at v5:1'), `cycle ${cy}`).toBe(cy === 0);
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

  // ---- item 8: three haftarah portions joined in one call ----
  it('item 8 joins its five sections in one call: each section\'s verses in order, the whole the size of the parts', () => {
    const c = caseOf('8-chanukah-haftarah-shabbat-rc-erev-rc'), o = optOf(c), g = golden(c.f);
    expect(tabParts(o).length).toBe(5);
    // the verse ends: Zec 2:14-4:7 (21 verses: 2:14-17 four, ch. 3 ten, 4:1-7 seven) and one each for the four single verses
    expect(verseEnds(g)).toBe(4 + 10 + 7 + 4);
    // red: the Shabbat Chanukah portion alone (the 2023 row's line) is a shorter call, its start the same as item 8's
    const alone = line({ ...D, iso: '2023-12-08', label: 'Chanukah', off: -3, cycle: 0, shown: [], around: [], at: 0 }, 'Haftarah: Shabbat Chanukah', 0);
    expect(tabParts(alone).map((t) => t.raw)).toEqual(['ZEC2:14-4:7']);
    const a = play(alone);
    expect(a === g).toBe(false);
    expect(verseEnds(a)).toBe(21);
    expect(splitMarks(a).marks.length).toBeLessThan(splitMarks(g).marks.length);
  });

  // ---- item 12: B'reisheet on an ordinary Shabbat: R-CREATION-DAY-WORDS (b204) does not fire ----
  const ruleOff = <T,>(f: () => T): T => { CREATION_DAY_WORDS_RULE.on = false; try { return f(); } finally { CREATION_DAY_WORDS_RULE.on = true; } };
  const strip = (m: string) => m.replace(/^\[:index mark \d+\]/, '');
  it('item 12: Gen 1\'s six "va-yehi erev va-yehi voker" phrases sung plainly (R-CREATION-DAY-WORDS is the Chatan Bereishit tab\'s only); b204-16 sings them festively', () => {
    const c = caseOf('12-breisheet'), g = golden(c.f), gm = splitMarks(g).marks.map(strip);
    expect(tabParts(optOf(c))[0].key).toBe('KOHEN');
    // the rule off: the same call (it is not used here)
    expect(ruleOff(() => play(optOf(c)))).toBe(g);
    // b204-16 (Sh'mini Atzeret In Israel, Binder): its Chatan Bereishit tab (GEN1:1-2:3) from mark 2027 sings the same verses;
    // item 12's Kohen tab (the same verses, marks 0..1792) is equal to it but for the opening word (marks 0-4, sung higher on
    // Simchat Torah) and the six festive phrases (72 marks, from b204-16's 2193, 2344, 2602, 2886, 3111, 3665)
    const st = splitMarks(golden('b204-16-shmini-atzeret-israel-simchat-torah-binder.txt')).marks.map(strip);
    const KOHEN_END = 1792, AT = 2027;
    expect(gm.slice(0, KOHEN_END + 1).join('').match(/\.\]/g)!.length).toBe(34);
    const diff = gm.slice(0, KOHEN_END + 1).map((m, i) => (m !== st[AT + i] ? i : -1)).filter((i) => i >= 0);
    expect(diff.slice(0, 5)).toEqual([0, 1, 2, 3, 4]);
    const phr = diff.slice(5), starts = phr.filter((i, j) => j === 0 || i - phr[j - 1] > 20);
    expect(phr.length).toBe(72);
    expect(starts).toEqual([2193, 2344, 2602, 2886, 3111, 3665].map((x) => x - AT));
    for (const s of starts) {
      expect(gm[s], `${s}`).toBe('[V <0,174>AH<326,174>Y <0,174> ]');
      expect(st[AT + s], `${s}`).toBe('[V <0,277>AH<326,277>Y <0,277> ]');
    }
    // no festive phrase anywhere in item 12
    expect(gm.filter((m) => m === '[V <0,277>AH<326,277>Y <0,277> ]').length).toBe(0);
  });

  // ---- item 11: the custom reading LEV13:23-13:24 ----
  it(`positive control: ${C11.f} is the door's file (${C11.bytes} B, marks 0–${C11.last}, ${C11.ends} verse ends)`, () => {
    const g = golden(C11.f), m = splitMarks(g).marks;
    expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([C11.sha, C11.bytes]);
    expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, C11.last, C11.last + 1]);
    expect(verseEnds(g)).toBe(C11.ends);
  });
  it('the custom dialog (b207-11-dialog.png): type Torah, the eight slots, Rishon set by Edit and nothing else; opened as "Customized reading", one tab Lev. 13:23-13:24', () => {
    expect(CUSTOM_TYPES.map((t) => t.label)).toEqual(['Torah', 'Haftarah', 'Megillah', 'High Holidays Torah']);
    expect(customType('torah').slots.map((s) => s.label)).toEqual(['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', 'Shvii', 'Maftir']);
    expect(rangeProblem(db, 'torah', C11.range)).toBeNull();
    expect(openedName({ name: '', type: 'torah', slots: { KOHEN: C11.range } }).name).toBe(UNSAVED_TITLE);
    expect(UNSAVED_TITLE).toBe('Customized reading');
    const o = custom(C11.range);
    expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).toEqual(['KOHEN=LEV13:23-13:24']);
    expect(tabParts(o).map((t) => t.label)).toEqual(['Rishon']);
    expect(tabParts(o).map((t) => tabLabel(t.range))).toEqual(['Lev. 13:23-13:24']);
    expect(styleOf(o).name.trim()).toBe(BINDER);
    expect(melodyRowTypes(o)).toEqual({ melody: 'Torah', aux: null });
  });
  it('BYTE GATE: 11-custom-lev13_23-24', () => {
    const o = play(custom(C11.range)), g = golden(C11.f);
    expect(report(o, g)).toBe('byte-identical');
    expect(o).toBe(g);
  });
  it('red: b207-11 against Common Melody and Spiro, custom ranges a verse longer or shorter, and a one-byte change', () => {
    const o = custom(C11.range), g = golden(C11.f);
    for (const other of [CM, SPIRO]) {
      const s = styleOf(o, other);
      expect(s.name.trim()).toBe(other);
      expect(play(o, s) === g, other).toBe(false);
    }
    for (const r of C11.others) {
      expect(rangeProblem(db, 'torah', r), r).toBeNull();
      expect(play(custom(r)) === g, r).toBe(false);
    }
    const call = play(o), at = call.length >> 1;
    expect(report(call, g)).toBe('byte-identical');
    expect(report(call.slice(0, at) + (call[at] === 'A' ? 'B' : 'A') + call.slice(at + 1), g)).not.toBe('byte-identical');
  });
}, 1800000);
