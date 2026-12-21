// THE b200 GATE (reference batch 200 and its addendum, 2026-12-20: tt-handoff/shots/b200/README.txt, SHA256SUMS verified (151 files);
// copies in tests/fixtures/golden/b200-* and b200a-1-*). The fifth batch of phase 3 of the verify plan (docs/verify-plan.md): readings
// played whole in "Ashkenazic - Binder" (set in What you hear for the item's reading type, Torah or Haftarah; *-style.png). TT6
// 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab ticked, toolbar Play from the first tab's w1 to
// the end, one speak call each (.times: one line each), All Readings, Diaspora. CAPTURE DAY 2026-12-20 (17:41-21:41 UTC; the reference's
// session was killed between items 14 and 15, item 14 complete, items 15-17 and the addendum from fresh launches), pinned, not the
// clock: the default range 30-Nov.-2025..9-Jan.-2028, +1 year 20-Dec.-2026..28-Jan.-2029, +2 years 9-Dec.-2027..17-Jan.-2030, -1 year
// 10-Dec.-2024..19-Jan.-2027 (range-b200-N.png = range-ref-*-20dec.png, AE 0). Triennial items: the row selected first, then the
// cycle dropdown (year N; the picker shot shows the cycle box). Each catalogue item is opened from the picker row and line
// *-picker.png shows (rowOptions, Details = our tabs, *-top.png = the tab row).
//    1  Chanukah 13-Dec-2028 > 20-Dec-2028 (+1 year) "Day 4 (Shabbat Mikeitz)" (Gen 41:1-44:17, Num 7:30-35)    327,601 B  marks 0..8349
//    2  Chanukah 2-Dec-2029 > 9-Dec-2029 (+2 years, year 2) "Day 7 (Shabbat Mikeitz Cycle 2)" (Gen 41:53-43:15, Num 7:48-53)
//                                                                                                          137,148 B  marks 0..3502
//    3  Rosh Chodesh Tevet 10-Dec-2026/11-Dec-2026 "Chanukah Day 6" (Num 28:1-15, Num 7:42-47)                 40,019 B  marks 0..1050
//    4  Chanukah 5-Dec-2026 > 12-Dec-2026 (year 3) "Day 8 (Shabbat Mikeitz Cycle 3)" (Gen 43:16-44:17, Num 7:54-8:4)
//                                                                                                          162,315 B  marks 0..4168
//    5  Tazria+M'tzora 29-Apr-2028 (+1 year) "Haftarah" (2Ki 7:3-20)                                           64,351 B  marks 0..1693
//    6  Mattot+Masei 11-Jul-2026 "Haftarah: Sephardim" (Jer 2:4-28, 3:4, 4:1-2)                                62,388 B  marks 0..1631
//    7  Mattot+Masei 26-Jul-2025 (-1 year) "Mattot+Masei Haftarah with first + last Rosh Chodesh verses - Sephardim"
//       (Jer 2:4-28, 4:1-2, Isa 66:1, 66:23-24, 66:23)                                                      71,767 B  marks 0..1872
//    8  B'reisheet 10-Oct-2026 "Shabbat Triennial year 1" (Gen 1:1-2:3)                                       75,333 B  marks 0..1927
//    9  Noach 17-Oct-2026 "Shabbat Triennial year 1" (Gen 6:9-8:14)                                          115,833 B  marks 0..2983
//   10  Lech L'cha 24-Oct-2026 "Shabbat Triennial year 1" (Gen 12:1-13:18)                                    81,531 B  marks 0..2089
//   11  Vayeira 31-Oct-2026 "Shabbat Triennial year 1" (Gen 18:1-33)                                          76,575 B  marks 0..1968
//   12  Vayeitzei 21-Nov-2026 "Shabbat Triennial year 1" (Gen 28:10-30:13)                                   127,257 B  marks 0..3273
//   13  Vayishlach 6-Dec-2025 "Shabbat Triennial year 1" (Gen 32:4-33:20)                                    110,653 B  marks 0..2846
//   14  Vayeishev 13-Dec-2025 "Shabbat Triennial year 2" (Gen 38:1-30)                                        67,425 B  marks 0..1745
//   15  Vayeishev 13-Dec-2025 "Shabbat Triennial year 3" (Gen 39:1-40:23)                                    107,744 B  marks 0..2770
//   16  Vayigash 27-Dec-2025 "Shabbat Triennial year 1" (Gen 44:18-45:27)                                     97,740 B  marks 0..2515
//   17  Vaychi 3-Jan-2026 "Shabbat Triennial year 1" (Gen 47:28-48:22)                                       71,781 B  marks 0..1841
//   a1  (addendum, bead tt-68t5) Custom Torah, Rishon = NUM33:47-33:49 and nothing else (b200a-1-dialog0/dialog.png), unnamed,
//       not saved, opened ("Customized reading", one tab Num. 33:47-33:49), Play from w1: R-JOURNEY-CARRY's call-start case
//                                                                                                            4,569 B  marks 0..118
// All eighteen byte for byte at the first run. Results: docs/OBSERVED.md "reference batch 200".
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
import { JOURNEY_CARRY } from '../../src/core/melody/passages';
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
const DAY = '2026-12-20';
const RANGES: Record<number, string> = { 0: '30-Nov.-2025..9-Jan.-2028', [-1]: '10-Dec.-2024..19-Jan.-2027', 1: '20-Dec.-2026..28-Jan.-2029',
  2: '9-Dec.-2027..17-Jan.-2030' };
const RULE = '---------------------';
const TORAH_D = ['Kohen', 'Levi', 'Shlishi', 'Revii', 'Chamishi', 'Shishi', 'Shvii', 'Maftir'];
const TORAH_K = ['KOHEN', 'LEVI', 'SHLISHI', 'REVII', 'CHAMISHI', 'SHISHI', 'SHVII', 'MAFTIR'];
const SEVEN = ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir'];
const BOOK: Record<string, string> = { GEN: 'Gen', EXO: 'Exo', LEV: 'Lev', NUM: 'Num', DEU: 'Deu', '2KI': '2Ki', JER: 'Jer', ISA: 'Isa' };
/** the tab row's ranges as the *-top.png shots show them ("Gen. 41:1-41:14") */
const top = (rs: string[]) => rs.map((r) => { const [a, b] = r.slice(3).split('-'); return `${BOOK[r.slice(0, 3)]}. ${a}-${b}`; });

const D = { loc: 'diaspora' as Locale };
const CHAN_D = ['Day 2 Weekday - Ashkenazim', 'Day 2 Weekday - Sephardim', 'Day 3 Weekday - Ashkenazim', 'Day 3 Weekday - Sephardim',
  'Day 4 Weekday - Ashkenazim', 'Day 4 Weekday - Sephardim', 'Day 5 Weekday - Ashkenazim', 'Day 5 Weekday - Sephardim'];
// b200-1-picker.png (range +1 year): Chayei Sarah 2028 to Sh'mot 2029 (the Sh'mot/Exodus header left out)
const CHANUKAH28: Row = { ...D, iso: '2028-12-13', label: 'Chanukah', off: 1, cycle: 0,
  shown: [['Torah readings (Chanukah)', 'Day 1 Weekday', ...CHAN_D.slice(0, 4), 'Day 4 (Shabbat Mikeitz)', ...CHAN_D.slice(6),
    'Day 6 Weekday - Rosh Chodesh', 'Day 7 Weekday - Rosh Chodesh', 'Day 8 Weekday - Ashkenazim', 'Day 8 Weekday - Sephardim'],
  ['Haftarah readings (Chanukah)', 'Haftarah: Shabbat Chanukah']],
  around: ['Chayei Sarah 11-Nov-2028', "Tol'dot 18-Nov-2028", 'Rosh Chodesh Kislev 19-Nov-2028', 'Vayeitzei 25-Nov-2028', 'Vayishlach 2-Dec-2028',
    'Vayeishev 9-Dec-2028', 'Chanukah 13-Dec-2028 > 20-Dec-2028', 'Mikeitz 16-Dec-2028', 'Rosh Chodesh Tevet 18-Dec-2028/19-Dec-2028', 'Vayigash 23-Dec-2028',
    'Fast of Tevet 28-Dec-2028', 'Vaychi 30-Dec-2028', "Sh'mot 6-Jan-2029"], at: 6 };
// b200-2-picker.png (range +2 years, year 2): Noach to Vaychi 2029
const CHANUKAH29: Row = { ...D, iso: '2029-12-02', label: 'Chanukah', off: 2, cycle: 2,
  shown: [['Torah readings (Chanukah)', 'Day 1 Weekday', ...CHAN_D, 'Day 6 Weekday - Rosh Chodesh', 'Day 7 (Shabbat Mikeitz Cycle 2)',
    'Day 8 Weekday - Ashkenazim', 'Day 8 Weekday - Sephardim'], ['Haftarah readings (Chanukah)', 'Haftarah: Shabbat Chanukah']],
  around: ['Noach 13-Oct-2029', "Lech L'cha 20-Oct-2029", 'Vayeira 27-Oct-2029', 'Chayei Sarah 3-Nov-2029', 'Rosh Chodesh Kislev 8-Nov-2029', "Tol'dot 10-Nov-2029",
    'Vayeitzei 17-Nov-2029', 'Vayishlach 24-Nov-2029', 'Vayeishev 1-Dec-2029', 'Chanukah 2-Dec-2029 > 9-Dec-2029', 'Mikeitz 8-Dec-2029', 'Vayigash 15-Dec-2029',
    'Fast of Tevet 16-Dec-2029', 'Vaychi 22-Dec-2029'], at: 9 };
// b200-3-picker.png and b200-4-picker.png (default range): Vayeishev 2026 to Mishpatim 2027 (the Sh'mot/Exodus header left out)
const DEC26 = ['Vayeishev 5-Dec-2026', 'Chanukah 5-Dec-2026 > 12-Dec-2026', 'Rosh Chodesh Tevet 10-Dec-2026/11-Dec-2026', 'Mikeitz 12-Dec-2026',
  'Vayigash 19-Dec-2026', 'Fast of Tevet 20-Dec-2026', 'Vaychi 26-Dec-2026', "Sh'mot 2-Jan-2027", "Va'eira 9-Jan-2027", 'Bo 16-Jan-2027',
  "B'shalach 23-Jan-2027", 'Yitro 30-Jan-2027', 'Mishpatim 6-Feb-2027'];
const RCTEVET: Row = { ...D, iso: '2026-12-10', label: 'Rosh Chodesh Tevet', off: 0, cycle: 0,
  shown: [['Torah readings (Rosh Chodesh)', 'Chanukah Day 6']], around: DEC26, at: 2 };
const CHANUKAH26: Row = { ...D, iso: '2026-12-05', label: 'Chanukah', off: 0, cycle: 3,
  shown: [['Torah readings (Chanukah)', 'Day 1 (Shabbat Vayeishev Triennial year 3)', ...CHAN_D, 'Day 6 Weekday - Rosh Chodesh',
    'Day 7 Weekday - Rosh Chodesh', 'Day 8 (Shabbat Mikeitz Cycle 3)'], ['Haftarah readings (Chanukah)', 'Haftarah: Shabbat Chanukah', 'Haftarah: Shabbat Chanukah II']],
  around: DEC26, at: 1 };
// b200-5-picker.png (range +1 year): Pesach to Sh'lach 2028 (the B'midbar/Numbers header left out)
const TAZMETZ: Row = { ...D, iso: '2028-04-29', label: "Tazria+M'tzora", off: 1, cycle: 0,
  shown: [["Torah readings (Tazria+M'tzora)", 'Shabbat', 'Shabbat afternoon (Acharei)', 'Weekday'], ["Haftarah readings (Tazria+M'tzora)", 'Haftarah']],
  around: ['Pesach 11-Apr-2028 > 18-Apr-2028', "Sh'mini 22-Apr-2028", 'Rosh Chodesh Iyyar 26-Apr-2028/27-Apr-2028', "Tazria+M'tzora 29-Apr-2028",
    "Acharei+K'doshim 6-May-2028", 'Emor 13-May-2028', "B'har+B'chukotai 20-May-2028", 'Rosh Chodesh Sivan 26-May-2028', "B'midbar 27-May-2028",
    'Shavuot 31-May-2028/1-Jun-2028', 'Nasso 3-Jun-2028', "B'ha'alotcha 10-Jun-2028", "Sh'lach 17-Jun-2028"], at: 3 };
// b200-6-picker.png (default range): Chukkat+Balak to Ki Teitzei 2026 (the D'varim/Deuteronomy header left out)
const MM26: Row = { ...D, iso: '2026-07-11', label: 'Mattot+Masei', off: 0, cycle: 0,
  shown: [['Torah readings (Mattot+Masei)', 'Shabbat', "Shabbat afternoon (D'varim)", 'Weekday'],
    ['Haftarah readings (Mattot+Masei)', 'Haftarah: Most Ashkenazim', 'Haftarah: Sephardim']],
  around: ['Chukkat+Balak 27-Jun-2026', 'Fast of Tammuz 2-Jul-2026', 'Pinchas 4-Jul-2026', 'Mattot+Masei 11-Jul-2026', 'Rosh Chodesh Av 15-Jul-2026',
    "D'varim 18-Jul-2026", "Tisha B'Av 23-Jul-2026", "Va'etchanan 25-Jul-2026", 'Eikev 1-Aug-2026', "R'eh 8-Aug-2026", 'Rosh Chodesh Elul 13-Aug-2026/14-Aug-2026',
    'Shoftim 15-Aug-2026', 'Ki Teitzei 22-Aug-2026'], at: 3 };
// b200-7-picker.png (range -1 year): Korach to Shoftim 2025 (the D'varim/Deuteronomy header left out)
const RC_HAF = ['Mattot+Haftarah with first + last Rosh Chodesh verses - Ashkenazim', 'Mattot+Masei Haftarah with first + last Rosh Chodesh verses - Sephardim',
  'Mattot+Masei Haftarah with first + last Rosh Chodesh verses - Chabad', 'Haftarah Shabbat Rosh Chodesh (some congregations)'];
const MM25: Row = { ...D, iso: '2025-07-26', label: 'Mattot+Masei', off: -1, cycle: 0,
  shown: [['Torah readings (Mattot+Masei)', 'Shabbat Rosh Chodesh', "Shabbat afternoon (D'varim)", 'Weekday'], ['Haftarah readings (Mattot+Masei)', ...RC_HAF]],
  around: ['Korach 28-Jun-2025', 'Chukkat 5-Jul-2025', 'Balak 12-Jul-2025', 'Fast of Tammuz 13-Jul-2025', 'Pinchas 19-Jul-2025', 'Mattot+Masei 26-Jul-2025',
    "D'varim 2-Aug-2025", "Tisha B'Av 3-Aug-2025", "Va'etchanan 9-Aug-2025", 'Eikev 16-Aug-2025', "R'eh 23-Aug-2025", 'Rosh Chodesh Elul 24-Aug-2025/25-Aug-2025',
    'Shoftim 30-Aug-2025'], at: 5 };
// b200-8..11-picker.png (default range, year 1): Simchat Torah to Chanukah 2026 (the B'reisheet/Genesis header left out)
const OCT26 = ['Simchat Torah 4-Oct-2026', "B'reisheet 10-Oct-2026", 'Rosh Chodesh Heshvan 11-Oct-2026/12-Oct-2026', 'Noach 17-Oct-2026', "Lech L'cha 24-Oct-2026",
  'Vayeira 31-Oct-2026', 'Chayei Sarah 7-Nov-2026', 'Rosh Chodesh Kislev 10-Nov-2026/11-Nov-2026', "Tol'dot 14-Nov-2026", 'Vayeitzei 21-Nov-2026',
  'Vayishlach 28-Nov-2026', 'Vayeishev 5-Dec-2026', 'Chanukah 5-Dec-2026 > 12-Dec-2026'];
const tri1 = (iso: string, label: string, after: string, haf: string[], around: string[], at: number): Row => ({ ...D, iso, label, off: 0, cycle: 1,
  shown: [[`Torah readings (${label})`, 'Shabbat Triennial year 1', `Shabbat afternoon (${after})`, 'Weekday'], [`Haftarah readings (${label})`, ...haf]], around, at });
const BREISHEET = tri1('2026-10-10', "B'reisheet", 'Noach', ['Haftarah: Shabbat Erev Rosh Chodesh'], OCT26, 1);
const NOACH = tri1('2026-10-17', 'Noach', "Lech L'Cha", ['Haftarah: Most Ashkenazim', 'Haftarah: Sephardim and Chabad'], OCT26, 3);
const LECHLCHA = tri1('2026-10-24', "Lech L'cha", 'Vayeira', ['Haftarah'], OCT26, 4);
const VAYEIRA = tri1('2026-10-31', 'Vayeira', 'Chayei Sarah', ['Haftarah: Most Ashkenazim', 'Haftarah: Sephardim and Frankfurt a.M.'], OCT26, 5);
// b200-12-picker.png (default range, year 1): Vayeira to Vaychi 2026 (the Sh'mot/Exodus header below left out)
const VAYEITZEI = tri1('2026-11-21', 'Vayeitzei', 'Vayishlach', ['Haftarah: Most Ashkenazim (HOS12:13-14:10)', 'Haftarah: Some Ashkenazim (HOS12:13-14:10;JOE2:26-27)',
  'Haftarah: Sephardim (HOS11:7-12:12)', 'Haftarah: Chabad (HOS11:7-12:14)'],
['Vayeira 31-Oct-2026', 'Chayei Sarah 7-Nov-2026', 'Rosh Chodesh Kislev 10-Nov-2026/11-Nov-2026', "Tol'dot 14-Nov-2026", 'Vayeitzei 21-Nov-2026', 'Vayishlach 28-Nov-2026',
  'Vayeishev 5-Dec-2026', 'Chanukah 5-Dec-2026 > 12-Dec-2026', 'Rosh Chodesh Tevet 10-Dec-2026/11-Dec-2026', 'Mikeitz 12-Dec-2026', 'Vayigash 19-Dec-2026',
  'Fast of Tevet 20-Dec-2026', 'Vaychi 26-Dec-2026'], 4);
// b200-13..17-picker.png (default range, its first rows): Vayishlach 2025 to Yitro 2026 (the Sh'mot/Exodus header left out)
const DEC25 = ['Vayishlach 6-Dec-2025', 'Vayeishev 13-Dec-2025', 'Chanukah 15-Dec-2025 > 22-Dec-2025', 'Mikeitz 20-Dec-2025', 'Vayigash 27-Dec-2025',
  'Fast of Tevet 30-Dec-2025', 'Vaychi 3-Jan-2026', "Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026", 'Rosh Chodesh Shevat 19-Jan-2026', 'Bo 24-Jan-2026',
  "B'shalach 31-Jan-2026", 'Yitro 7-Feb-2026'];
const VAYISHLACH = tri1('2025-12-06', 'Vayishlach', 'Vayeishev', ['Haftarah: (Obadiah 1:1-1:21)', 'Haftarah: (Hosea 11:7-12:12-some Ashkenazim)'], DEC25, 0);
const vayeishev = (cycle: 2 | 3): Row => ({ ...D, iso: '2025-12-13', label: 'Vayeishev', off: 0, cycle,
  shown: [['Torah readings (Vayeishev)', `Shabbat Triennial year ${cycle}`, 'Shabbat afternoon (Mikeitz)', 'Weekday'], ['Haftarah readings (Vayeishev)', 'Haftarah']],
  around: DEC25, at: 1 });
const VAYEISHEV2 = vayeishev(2), VAYEISHEV3 = vayeishev(3);
const VAYIGASH = tri1('2025-12-27', 'Vayigash', 'Vaychi', ['Haftarah'], DEC25, 4);
const VAYCHI = tri1('2026-01-03', 'Vaychi', "Sh'mot", ['Haftarah'], DEC25, 6);

/** the row's other lines (both groups) on the case's cycle, and for a cycle line (a "Shabbat..." line, or a Chanukah day's
 *  "(Shabbat ...)" line) the same line on each other cycle year (the same Chanukah day; else the row's first Torah line) */
const isCycleLine = (text: string) => /^Shabbat( Triennial year \d)?$|\(Shabbat [^)]*\)$/.test(text);
const mk = (k: string, f: string, row: Row, text: string, type: 'Torah' | 'Haftarah', rs: string[],
  size: [number, number, number, string], more: Other[] = [], head?: string): Case => ({
  k, f, bytes: size[0], last: size[1], ends: size[2], sha: size[3], row, text, type,
  tabs: rs.map((r, i) => `${type === 'Torah' ? TORAH_K[i] : `R${i + 1}`}=${r}`),
  labels: type === 'Torah' ? SEVEN.slice(0, rs.length) : rs.map((_, i) => `Section ${i + 1}`), top: top(rs),
  details: [head ?? `${row.label}: ${text}`, type, RULE,
    ...rs.map((r, i) => (type === 'Torah' ? `${TORAH_D[i]}: ${r}` : `Reading section ${i + 1}: ${r}`))], neighbours: more });
const T1 = 'Shabbat Triennial year 1';
/** item 3's row lists one line: its neighbours are the Chanukah row's two Rosh Chodesh days */
const RC_MORE: Other[] = [{ text: 'Day 6 Weekday - Rosh Chodesh', iso: '2026-12-05', label: 'Chanukah' },
  { text: 'Day 7 Weekday - Rosh Chodesh', iso: '2026-12-05', label: 'Chanukah' }];
const CASES: Case[] = [
  mk('1-chanukah-day4', 'b200-1-chanukah-day4-shabbat-mikeitz-2028-binder.txt', CHANUKAH28, 'Day 4 (Shabbat Mikeitz)', 'Torah',
    ['GEN41:1-41:14', 'GEN41:15-41:38', 'GEN41:39-41:52', 'GEN41:53-42:18', 'GEN42:19-43:15', 'GEN43:16-43:29', 'GEN43:30-44:17', 'NUM7:30-7:35'], [327601, 8349, 152, '7392e03f03f158bd98533cb159d8b43e1f818c28dbb7a187990365bde376a7be']),
  mk('2-chanukah-day7-cycle2', 'b200-2-chanukah-day7-shabbat-mikeitz-cycle2-2029-binder.txt', CHANUKAH29, 'Day 7 (Shabbat Mikeitz Cycle 2)', 'Torah',
    ['GEN41:53-41:57', 'GEN42:1-42:5', 'GEN42:6-42:18', 'GEN42:19-42:28', 'GEN42:29-42:38', 'GEN43:1-43:7', 'GEN43:8-43:15', 'NUM7:48-7:53'], [137148, 3502, 64, '03bf470348c1b083ee0b346e98a3f195f3f6e3b110574eefc618968f1404a86c']),
  mk('3-rc-tevet-chanukah-day6', 'b200-3-rosh-chodesh-tevet-chanukah-day6-binder.txt', RCTEVET, 'Chanukah Day 6', 'Torah',
    ['NUM28:1-28:5', 'NUM28:6-28:10', 'NUM28:11-28:15', 'NUM7:42-7:47'], [40019, 1050, 21, '128ca154730181d5445e16c5c8c2d8ee2142d8353c27a4228ccadb74ca013f3e'], RC_MORE,
    'Rosh Chodesh: Chanukah Day 6'),
  mk('4-chanukah-day8-cycle3', 'b200-4-chanukah-day8-shabbat-mikeitz-cycle3-binder.txt', CHANUKAH26, 'Day 8 (Shabbat Mikeitz Cycle 3)', 'Torah',
    ['GEN43:16-43:18', 'GEN43:19-43:25', 'GEN43:26-43:29', 'GEN43:30-43:34', 'GEN44:1-44:6', 'GEN44:7-44:10', 'GEN44:11-44:17', 'NUM7:54-8:4'], [162315, 4168, 76, '301966390e7e8392a487d969e30ed90c0b9a8bf3b541232636920dbc089d91eb']),
  mk('5-tazria-metzora-haftarah', 'b200-5-tazria-metzora-haftarah-2028-binder.txt', TAZMETZ, 'Haftarah', 'Haftarah',
    ['2KI7:3-7:20'], [64351, 1693, 18, 'a6ce128b3c441ed446c744e21a583e4d1a7056e13a11554d8b376abffd9c7145']),
  mk('6-mattot-masei-haftarah-seph', 'b200-6-mattot-masei-haftarah-sephardim-binder.txt', MM26, 'Haftarah: Sephardim', 'Haftarah',
    ['JER2:4-2:28', 'JER3:4-3:4', 'JER4:1-4:2'], [62388, 1631, 28, '00ad5283725059177f341e07c011aecc661769dad39c481c9b79016155a6baf5']),
  mk('7-mattot-masei-haftarah-rc-seph', 'b200-7-mattot-masei-haftarah-rc-sephardim-2025-binder.txt', MM25, RC_HAF[1], 'Haftarah',
    ['JER2:4-2:28', 'JER4:1-4:2', 'ISA66:1-66:1', 'ISA66:23-66:24', 'ISA66:23-66:23'], [71767, 1872, 31, '42ff116a91be6fea89c2a1fe938751dec4b5752bd00a17e288c6b125719aa53c'],
    [], RC_HAF[1]),
  mk('8-breisheet-tri1', 'b200-8-breisheet-triennial-1-binder.txt', BREISHEET, T1, 'Torah',
    ['GEN1:1-1:5', 'GEN1:6-1:8', 'GEN1:9-1:13', 'GEN1:14-1:19', 'GEN1:20-1:23', 'GEN1:24-1:31', 'GEN2:1-2:3', 'GEN2:1-2:3'], [75333, 1927, 37, '7e5041e8ad39bc54a5fc256e076f9dfcb654649a9e78eb9d305a0a2007caadd5']),
  mk('9-noach-tri1', 'b200-9-noach-triennial-1-binder.txt', NOACH, T1, 'Torah',
    ['GEN6:9-6:16', 'GEN6:17-6:19', 'GEN6:20-6:22', 'GEN7:1-7:9', 'GEN7:10-7:16', 'GEN7:17-7:24', 'GEN8:1-8:14', 'GEN8:12-8:14'], [115833, 2983, 55, '6dd39a95b1c20ccae58722d473204bf0171a5d6f7fb870dbef11b597eff406b0']),
  mk('10-lech-lcha-tri1', 'b200-10-lech-lcha-triennial-1-binder.txt', LECHLCHA, T1, 'Torah',
    ['GEN12:1-12:3', 'GEN12:4-12:9', 'GEN12:10-12:13', 'GEN12:14-12:20', 'GEN13:1-13:4', 'GEN13:5-13:11', 'GEN13:12-13:18', 'GEN13:16-13:18'], [81531, 2089, 41, '0140247d10af709ab4612dcb1c86fa1d182d7bbdc68f8861d12b3f350c9197eb']),
  mk('11-vayeira-tri1', 'b200-11-vayeira-triennial-1-binder.txt', VAYEIRA, T1, 'Torah',
    ['GEN18:1-18:5', 'GEN18:6-18:8', 'GEN18:9-18:14', 'GEN18:15-18:21', 'GEN18:22-18:26', 'GEN18:27-18:30', 'GEN18:31-18:33', 'GEN18:31-18:33'], [76575, 1968, 36, '4004e03dcc24eaa6031895bbe7d9d4c8342b45c0992643bb79210a61427cadb0']),
  mk('12-vayeitzei-tri1', 'b200-12-vayeitzei-triennial-1-binder.txt', VAYEITZEI, T1, 'Torah',
    ['GEN28:10-28:12', 'GEN28:13-28:17', 'GEN28:18-28:22', 'GEN29:1-29:8', 'GEN29:9-29:17', 'GEN29:18-29:33', 'GEN29:34-30:13', 'GEN30:9-30:13'], [127257, 3273, 66, '908b87fa16860a001c3de02ec6ea3f2db189f9a639157dc0795d508aac29c82f']),
  mk('13-vayishlach-tri1', 'b200-13-vayishlach-triennial-1-binder.txt', VAYISHLACH, T1, 'Torah',
    ['GEN32:4-32:6', 'GEN32:7-32:9', 'GEN32:10-32:13', 'GEN32:14-32:22', 'GEN32:23-32:30', 'GEN32:31-33:5', 'GEN33:6-33:20', 'GEN33:18-33:20'], [110653, 2846, 53, 'fb4f106122afecbaa4a33fa2075388bf37f6ead7bd1589e5e763c537e9dfc2d3']),
  mk('14-vayeishev-tri2', 'b200-14-vayeishev-triennial-2-binder.txt', VAYEISHEV2, 'Shabbat Triennial year 2', 'Torah',
    ['GEN38:1-38:5', 'GEN38:6-38:11', 'GEN38:12-38:14', 'GEN38:15-38:19', 'GEN38:20-38:23', 'GEN38:24-38:26', 'GEN38:27-38:30', 'GEN38:27-38:30'], [67425, 1745, 34, '40d6f3083d849ee65b4a2c1e053934a1a2f2fd4dca4df861e260d3ff97aa8700']),
  mk('15-vayeishev-tri3', 'b200-15-vayeishev-triennial-3-binder.txt', VAYEISHEV3, 'Shabbat Triennial year 3', 'Torah',
    ['GEN39:1-39:6', 'GEN39:7-39:10', 'GEN39:11-39:18', 'GEN39:19-39:23', 'GEN40:1-40:8', 'GEN40:9-40:15', 'GEN40:16-40:23', 'GEN40:20-40:23'], [107744, 2770, 50, '0c06a4536f7671df829492664c0cc70aef0bb02f88babacb388a190f86704bb5']),
  mk('16-vayigash-tri1', 'b200-16-vayigash-triennial-1-binder.txt', VAYIGASH, T1, 'Torah',
    ['GEN44:18-44:20', 'GEN44:21-44:24', 'GEN44:25-44:30', 'GEN44:31-44:34', 'GEN45:1-45:7', 'GEN45:8-45:18', 'GEN45:19-45:27', 'GEN45:25-45:27'], [97740, 2515, 47, '09ecfa97b0f869cd487d081ed864ecd3e3d961f614dcc9c7dc35f2eb107cd307']),
  mk('17-vaychi-tri1', 'b200-17-vaychi-triennial-1-binder.txt', VAYCHI, T1, 'Torah',
    ['GEN47:28-47:31', 'GEN48:1-48:3', 'GEN48:4-48:9', 'GEN48:10-48:13', 'GEN48:14-48:16', 'GEN48:17-48:19', 'GEN48:20-48:22', 'GEN48:20-48:22'], [71781, 1841, 29, 'c881900ea0426863edd4a72b370b5f080abf7552321ba75bcfa8cf2c934563b1']),
];
const ROWS = [CHANUKAH28, CHANUKAH29, RCTEVET, CHANUKAH26, TAZMETZ, MM26, MM25, BREISHEET, NOACH, LECHLCHA, VAYEIRA, VAYEITZEI, VAYISHLACH, VAYEISHEV2,
  VAYEISHEV3, VAYIGASH, VAYCHI];
/** neighbour lines that sing the captured string too (pinned equal, not red); found by the red check below, which pins every
 *  equal neighbour here. Lines the catalogue gives the same ranges: the Chanukah row's "Day 6 Weekday - Rosh Chodesh" (= Rosh
 *  Chodesh's "Chanukah Day 6", NUM28:1-15 and NUM7:42-47, b200-3), and the Chabad Rosh Chodesh haftarah of Mattot+Masei (= the
 *  Sephardim's, the same five sections, b200-7). */
const SAME: [string, Other][] = [['3-rc-tevet-chanukah-day6', { text: 'Day 6 Weekday - Rosh Chodesh', iso: '2026-12-05', label: 'Chanukah' }],
  ['7-mattot-masei-haftarah-rc-seph', { text: RC_HAF[2] }]];
const TITLE = 'b200: phase 3, seventeen readings whole in Binder (three Chanukah Shabbatot, Rosh Chodesh Chanukah Day 6, three haftarot, ten Triennial Genesis lines) and the addendum (custom NUM33:47-49, R-JOURNEY-CARRY at a call\'s start)';

// ---- the shared body (speak-b199 has the same; the cycle neighbours of a Chanukah day are the same day's line) ----
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => line(c.row, c.text, c.row.cycle);
const otherOf = (c: Case, n: Other) => line(n.iso ? { ...c.row, iso: n.iso, label: n.label ?? c.row.label } : c.row, n.text, n.cycle ?? c.row.cycle);
const rangeOn = (o: number, loc: Locale = 'diaspora', day = DAY) => pickerRange(absFromIso(day), o, loc);
const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const rowsIn = (o: number, loc: Locale) => { const r = rangeOn(o, loc); return pickerRows(r.from, r.to, loc, 'all').map((x) => `${x.label} ${x.dates}`); };
const groupsOf = (row: Row, cy: Cycle = row.cycle) => rowOf(row, cy).groups.map((g) => [g.title, ...g.items.map((i) => i.label)]);
const isSame = (k: string, n: Other) => SAME.some(([k2, n2]) => k2 === k && JSON.stringify(n2) === JSON.stringify(n));
const dayOf = (t: string) => /^(Day \d) \(/.exec(t)?.[1];
/** every neighbour: `more`, the row's other lines (both groups), and for a cycle line the same line on the other years */
const neighboursOf = (c: Case): Other[] => {
  const own: Other[] = groupsOf(c.row).flatMap((g) => g.slice(1)).filter((t) => t !== c.text).map((text) => ({ text }));
  const cyc: Other[] = isCycleLine(c.text)
    ? ([0, 1, 2, 3] as const).filter((cy) => cy !== c.row.cycle).map((cy) => {
      const ts = groupsOf(c.row, cy)[0].slice(1), d = dayOf(c.text);
      return { text: (d && ts.find((t) => dayOf(t) === d)) || ts[0], cycle: cy };
    }) : [];
  return [...own, ...cyc, ...c.neighbours];
};

/** The classic Custom readings form's Open, unnamed, type Torah, Rishon only (b200a-1-dialog.png). */
const custom = (range: string): SedrotOption => customCatalog([openedName({ name: '', type: 'torah', slots: { KOHEN: range } })], db)[0].options[0];
const A1 = { f: 'b200a-1-custom-num33-47-49-binder.txt', range: 'NUM33:47-33:49', bytes: 4569, last: 118, ends: 3,
  sha: '6f9d13e78d830273b06c71c923c475740e783ecc437fb802dc94343e14368927', others: ['NUM33:46-33:49', 'NUM33:47-33:48', 'NUM33:48-33:49', 'NUM33:47-33:50'] };
const strip = (m: string) => m.replace(/^\[:index mark \d+\]/, '');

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
    const fs_ = [...CASES.map((c) => c.f), A1.f];
    expect(new Set(fs_.map((f) => golden(f))).size).toBe(fs_.length);
    const mine = new Set(fs_), sizes = new Set([...CASES.map((c) => c.bytes), A1.bytes]);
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
    // red: the day before shows other ranges; the neighbouring offsets are other ranges
    for (const o of Object.keys(RANGES).map(Number)) {
      expect(lab(rangeOn(o, 'diaspora', '2026-12-19')), `offset ${o} on 19-Dec`).not.toBe(RANGES[o]);
      for (const x of [o - 1, o + 1]) expect(lab(rangeOn(x)), `offset ${x}`).not.toBe(RANGES[o]);
    }
    expect(lab(rangeOn(0, 'diaspora', '2026-12-19'))).toBe('29-Nov.-2025..8-Jan.-2028');
    // the rows picked from another range are in no default range of that day (they need the clicks)
    for (const row of ROWS.filter((r) => r.off !== 0)) expect(rowsIn(0, row.loc), row.label).not.toContain(row.around[row.at]);
    // +2 years (item 2) is two clicks: its row is in neither the default nor the +1 year range
    expect(rowsIn(1, 'diaspora')).not.toContain(CHANUKAH29.around[CHANUKAH29.at]);
  });
  it('the cycle dropdown: each "Shabbat..." line and each Chanukah "(Shabbat ...)" line only on its own cycle; every other captured line on Annual and every Triennial year, opening the same tabs; each row\'s "Triennial year N" lines only on year N', () => {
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
    const tri = ROWS.filter((r) => r.cycle !== 0 && r.label !== 'Chanukah');
    expect(tri.length).toBeGreaterThanOrEqual(10);
    for (const r of tri) for (const cy of [1, 2, 3] as const) expect(groupsOf(r, cy)[0], `${r.label} ${cy}`).toContain(`Shabbat Triennial year ${cy}`);
    expect(seen).toBeGreaterThanOrEqual(3 * tri.length);
    // the Chanukah Shabbat lines say their cycle ("Cycle N") on that year only
    for (const r of [CHANUKAH28, CHANUKAH29, CHANUKAH26]) for (const cy of [1, 2, 3] as const) {
      const cl = groupsOf(r, cy)[0].filter((t) => /Cycle \d\)$/.test(t));
      for (const t of cl) expect(t, `${r.iso} ${cy}`).toMatch(new RegExp(`Cycle ${cy}\\)$`));
    }
  });
  it('pinned equal: neighbour lines that sing the captured string', () => {
    for (const [k, n] of SAME) {
      const c = caseOf(k);
      expect(neighboursOf(c), k).toContainEqual(n);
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

  // ---- the addendum b200a-1 (bead tt-68t5): R-JOURNEY-CARRY when the call STARTS on a carry verse ----
  it(`positive control: ${A1.f} is the door's file (${A1.bytes} B, marks 0–${A1.last}, ${A1.ends} verse ends, ends "  [JH]")`, () => {
    const g = golden(A1.f), m = splitMarks(g).marks;
    expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([A1.sha, A1.bytes]);
    expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, A1.last, A1.last + 1]);
    expect(verseEnds(g)).toBe(A1.ends);
    expect(g.endsWith('  [JH]')).toBe(true);
  });
  it('the custom dialog (b200a-1-dialog.png): type Torah, the eight slots, Rishon set by Edit and nothing else; opened as "Customized reading", one tab Num. 33:47-33:49', () => {
    expect(CUSTOM_TYPES.map((t) => t.label)).toEqual(['Torah', 'Haftarah', 'Megillah', 'High Holidays Torah']);
    expect(customType('torah').slots.map((s) => s.label)).toEqual(['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', 'Shvii', 'Maftir']);
    expect(rangeProblem(db, 'torah', A1.range)).toBeNull();
    expect(openedName({ name: '', type: 'torah', slots: { KOHEN: A1.range } }).name).toBe(UNSAVED_TITLE);
    expect(UNSAVED_TITLE).toBe('Customized reading');
    const o = custom(A1.range);
    expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).toEqual(['KOHEN=NUM33:47-33:49']);
    expect(tabParts(o).map((t) => t.label)).toEqual(['Rishon']);
    expect(tabParts(o).map((t) => tabLabel(t.range))).toEqual(['Num. 33:47-33:49']);
    expect(styleOf(o).name.trim()).toBe(BINDER);
    expect(melodyRowTypes(o)).toEqual({ melody: 'Torah', aux: null });
  });
  it('BYTE GATE: a1-custom-num33_47-49', () => {
    const o = play(custom(A1.range)), g = golden(A1.f);
    expect(report(o, g)).toBe('byte-identical');
    expect(o).toBe(g);
  });
  const forced = <T,>(f: () => T): T => { JOURNEY_CARRY.atStart = true; try { return f(); } finally { JOURNEY_CARRY.atStart = false; } };
  it('R-JOURNEY-CARRY at a call\'s start (tt-68t5) red/green on b200a-1: no carry, plain TIPCHA DEFAULT on w1 (233, 233, 233, 277, 207 Hz); the carry forced on is red at mark 0', () => {
    const g = golden(A1.f), gm = splitMarks(g).marks.map(strip), o = custom(A1.range);
    // the golden: w1 WA/Y.IS:(73W. sings TIPCHA DEFAULT a a | a C g, as b199-9's Maftir after Sh'vi'i (marks 1558-1562)
    expect(gm.slice(0, 5)).toEqual(['[V <0,233>AH<326,233> ]', '[YY<0,233>IY<326,233>S <0,233> ]', "['U <326,233>-] ", "['U <245,277>-] ", "['U <326,207> ]"]);
    const b199 = splitMarks(golden('b199-9-masei-israel-triennial-1-2022-binder.txt')).marks.map(strip);
    expect(b199.slice(1558, 1563)).toEqual(gm.slice(0, 5));
    // green: our rule (no carry at a call's start)
    expect(JOURNEY_CARRY).toEqual({ on: true, atStart: false });
    expect(report(play(o), g)).toBe('byte-identical');
    // red: the carry forced on at the call's start sings b199-9's carried form (C C, 277 Hz, three marks): first differing mark 0,
    // two marks fewer, and otherwise the same string
    const f = forced(() => play(o)), fm = splitMarks(f).marks.map(strip);
    expect(firstDiff(f, g)?.mark).toBe(0);
    expect(fm.slice(0, 3)).toEqual(b199.slice(1441, 1444));
    expect(fm.slice(0, 3)).toEqual(['[V <0,277>AH<326,277> ]', '[YY<0,277>IY<326,277>S <0,277> ]', "['U <326,277> ]"]);
    expect(fm.length).toBe(gm.length - 2);
    expect(fm.slice(3)).toEqual(gm.slice(5));
    // the switch only touches a call's start: b199-9 (the Maftir opens after Sh'vi'i, not at the start) stays byte for byte with it on
    const masei = line({ loc: 'israel', iso: '2022-07-30', label: 'Masei', off: -4, cycle: 1, shown: [], around: [], at: 0 }, T1, 1);
    expect(report(forced(() => play(masei)), golden('b199-9-masei-israel-triennial-1-2022-binder.txt'))).toBe('byte-identical');
    // red: another melody, and custom ranges a verse longer or shorter
    for (const other of [CM, SPIRO]) {
      const s = styleOf(o, other);
      expect(s.name.trim()).toBe(other);
      expect(play(o, s) === g, other).toBe(false);
    }
    for (const r of A1.others) {
      expect(rangeProblem(db, 'torah', r), r).toBeNull();
      expect(play(custom(r)) === g, r).toBe(false);
    }
    // the gate's own comparison goes red on a one-byte change
    const call = play(o), at = call.length >> 1;
    expect(report(call.slice(0, at) + (call[at] === 'A' ? 'B' : 'A') + call.slice(at + 1), g)).not.toBe('byte-identical');
  });
}, 1800000);
