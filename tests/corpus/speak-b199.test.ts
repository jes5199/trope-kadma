// THE b199 GATE (reference batch 199, reference #53991, 2026-12-20: tt-handoff/shots/b199/README.txt, SHA256SUMS verified (151 files);
// copies in tests/fixtures/golden/b199-*). The fourth batch of phase 3 of the verify plan (docs/verify-plan.md): readings played
// whole in "Ashkenazic - Binder" (set in What you hear for the item's reading type; *-style.png). TT6 6.0.422 under Wine, a fresh
// launch per capture, defaults (Accent blank), every tab ticked, toolbar Play from the first tab's w1 to the end, one speak call each
// (.times: one line each). All readings, Diaspora except item 9 (In Israel, set before the year clicks). CAPTURE DAY 2026-12-20
// (13:44-16:57 UTC), pinned, not the clock: the default range 30-Nov.-2025..9-Jan.-2028, -1 year 10-Dec.-2024..19-Jan.-2027,
// +1 year 20-Dec.-2026..28-Jan.-2029, -3 years 2-Dec.-2022..10-Jan.-2025, -4 years 14-Dec.-2021..23-Jan.-2024 (the same In
// Israel and in Diaspora; range-b199-N.png = range-ref-*-20dec.png, AE 0). Triennial items: the row selected first, then the cycle
// dropdown (year N; the picker shot shows the cycle box and location). Each item is opened from the picker row and line
// *-picker.png shows (rowOptions, Details = our tabs, *-top.png = the tab row).
//    1  Acharei 30-Apr-2022 (-4 years) "Shabbat Triennial year 1" (Lev 16:1-34)                               94,385 B  marks 0..2417
//    2  Acharei+K'doshim 25-Apr-2026 "Shabbat" (Lev 16:1-20:27)                                             315,829 B  marks 0..8032
//    3  Acharei 1-May-2027 "Shabbat Triennial year 2" (Lev 17:1-18:30)                                       100,907 B  marks 0..2574
//    4  Emor 2-May-2026 "Shabbat Triennial year 1" (Lev 21:1-22:16)                                           84,560 B  marks 0..2173
//    5  B'midbar 16-May-2026 "Shabbat Triennial year 1" (Num 1:1-54)                                         102,616 B  marks 0..2619
//    6  Nasso 30-May-2026 "Shabbat Triennial year 1" (Num 4:21-5:10)                                          84,132 B  marks 0..2161
//    7  Nasso 30-May-2026 "Shabbat" (Num 4:21-7:89)                                                          365,736 B  marks 0..9338
//    8  Chukkat+Balak 27-Jun-2026 "Shabbat Triennial year 3" (Num 22:39-25:9)                                133,637 B  marks 0..3418
//    9  Masei 30-Jul-2022 (-4 years, In Israel) "Shabbat Triennial year 1" (Num 33:1-49, Maftir 33:47-49)     64,909 B  marks 0..1676
//       (DIFFERED from our call, 0..1674 / 64,841: R-JOURNEY-CARRY, core/melody/passages.ts; re-captured from a fresh launch as
//       b199-9r, byte-identical to b199-9, sha256 pinned below)
//   10  Vayeilech 27-Sep-2025 (-1 year) "Shabbat" (Deu 31:1-30)                                               95,465 B  marks 0..2456
//   11  Ha'azinu 19-Sep-2026 "Shabbat" (Deu 32:1-52)                                                        103,048 B  marks 0..2650
//   12  Sukkot 5-Oct-2028 > 10-Oct-2028 (+1 year) "Diaspora - Day 1" (Lev 22:26-23:44, Num 29:12-16)        119,108 B  marks 0..3046
//   13  Emor 2-May-2026 "Shabbat Triennial year 2" (Lev 22:17-23:22)                                          91,285 B  marks 0..2341
//   14  Emor 2-May-2026 "Shabbat" (Lev 21:1-24:23)                                                          252,717 B  marks 0..6440
//   15  Chanukah 5-Dec-2026 > 12-Dec-2026 "Day 1 (Shabbat Vayeishev Triennial year 1)" (Gen 37:1-36, Num 7:1-17)
//                                                                                                          113,364 B  marks 0..2910
//   16  Chanukah 8-Dec-2023 > 15-Dec-2023 (-3 years) "Day 2 (Shabbat Vayeishev)" (Gen 37:1-40:23, Num 7:18-23)
//                                                                                                          252,033 B  marks 0..6454
//   17  Chanukah 26-Dec-2024 > 2-Jan-2025 (-1 year) "Day 3 (Shabbat Mikeitz Triennial year 1)" (Gen 41:1-52, Num 7:24-29)
//                                                                                                          117,215 B  marks 0..3004
// Results: docs/OBSERVED.md "reference batch 199".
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
import { JOURNEY_CARRY, isJourneyCarry } from '../../src/core/melody/passages';
import journeys from '../../src/data/journeys.json';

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

/** CAPTURE DAY (pinned, not the clock) and the ranges of that day the items were picked in (-4 years: the same In Israel and in Diaspora) */
const DAY = '2026-12-20';
const RANGES: Record<number, string> = { 0: '30-Nov.-2025..9-Jan.-2028', [-1]: '10-Dec.-2024..19-Jan.-2027', 1: '20-Dec.-2026..28-Jan.-2029',
  [-3]: '2-Dec.-2022..10-Jan.-2025', [-4]: '14-Dec.-2021..23-Jan.-2024' };
const RULE = '---------------------';
const TORAH_D = ['Kohen', 'Levi', 'Shlishi', 'Revii', 'Chamishi', 'Shishi', 'Shvii', 'Maftir'];
const TORAH_K = ['KOHEN', 'LEVI', 'SHLISHI', 'REVII', 'CHAMISHI', 'SHISHI', 'SHVII', 'MAFTIR'];
const SEVEN = ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir'];
/** a Torah line of n tabs: the first n-1 aliyot and the Maftir (Sukkot Day 1: five and the Maftir) */
const pick = <T,>(xs: T[], n: number) => (n === xs.length ? xs : [...xs.slice(0, n - 1), xs[xs.length - 1]]);
const BOOK: Record<string, string> = { GEN: 'Gen', EXO: 'Exo', LEV: 'Lev', NUM: 'Num', DEU: 'Deu' };
/** the tab row's ranges as the *-top.png shots show them ("Lev. 22:26-23:3") */
const top = (rs: string[]) => rs.map((r) => { const [a, b] = r.slice(3).split('-'); return `${BOOK[r.slice(0, 3)]}. ${a}-${b}`; });

const D = { loc: 'diaspora' as Locale };
// b199-2/4/13/14-picker.png (default range): Vayikra to Nasso 2026
const LEV26 = ['Vayikra 21-Mar-2026', 'Tzav 28-Mar-2026', 'Pesach 2-Apr-2026 > 9-Apr-2026', "Sh'mini 11-Apr-2026", 'Rosh Chodesh Iyyar 17-Apr-2026/18-Apr-2026',
  "Tazria+M'tzora 18-Apr-2026", "Acharei+K'doshim 25-Apr-2026", 'Emor 2-May-2026', "B'har+B'chukotai 9-May-2026", "B'midbar 16-May-2026",
  'Rosh Chodesh Sivan 17-May-2026', 'Shavuot 22-May-2026/23-May-2026', 'Nasso 30-May-2026'];
// b199-5/6/7-picker.png (default range): Acharei+K'doshim to Fast of Tammuz 2026
const NUM26 = ["Acharei+K'doshim 25-Apr-2026", 'Emor 2-May-2026', "B'har+B'chukotai 9-May-2026", "B'midbar 16-May-2026", 'Rosh Chodesh Sivan 17-May-2026',
  'Shavuot 22-May-2026/23-May-2026', 'Nasso 30-May-2026', "B'ha'alotcha 6-Jun-2026", "Sh'lach 13-Jun-2026", 'Rosh Chodesh Tammuz 15-Jun-2026/16-Jun-2026',
  'Korach 20-Jun-2026', 'Chukkat+Balak 27-Jun-2026', 'Fast of Tammuz 2-Jul-2026'];
// b199-1-picker.png (range -4 years, year 1): M'tzora to B'ha'alotcha 2022
const ACHAREI1: Row = { ...D, iso: '2022-04-30', label: 'Acharei', off: -4, cycle: 1,
  shown: [['Torah readings (Acharei)', 'Shabbat Triennial year 1', "Shabbat afternoon (K'doshim)", 'Weekday'],
    ['Haftarah readings (Acharei)', 'Haftarah: Shabbat Erev Rosh Chodesh']],
  around: ["M'tzora 9-Apr-2022", 'Pesach 16-Apr-2022 > 23-Apr-2022', 'Acharei 30-Apr-2022', 'Rosh Chodesh Iyyar 1-May-2022/2-May-2022', "K'doshim 7-May-2022",
    'Emor 14-May-2022', "B'har 21-May-2022", "B'chukotai 28-May-2022", 'Rosh Chodesh Sivan 31-May-2022', "B'midbar 4-Jun-2022",
    'Shavuot 5-Jun-2022/6-Jun-2022', 'Nasso 11-Jun-2022', "B'ha'alotcha 18-Jun-2022"], at: 2 };
const ACHKED: Row = { ...D, iso: '2026-04-25', label: "Acharei+K'doshim", off: 0, cycle: 0,
  shown: [["Torah readings (Acharei+K'doshim)", 'Shabbat', 'Shabbat afternoon (Emor)', 'Weekday'],
    ["Haftarah readings (Acharei+K'doshim)", 'Haftarah: Ashkenazim', 'Haftarah: Sephardim and Italian']], around: LEV26, at: 6 };
// b199-3-picker.png (default range, year 2): Purim to B'chukotai 2027
const ACHAREI2: Row = { ...D, iso: '2027-05-01', label: 'Acharei', off: 0, cycle: 2,
  shown: [['Torah readings (Acharei)', 'Shabbat Triennial year 2', "Shabbat afternoon (K'doshim)", 'Weekday'],
    ['Haftarah readings (Acharei)', 'Haftarah: Ashkenazim', 'Haftarah: Sephardim']],
  around: ['Purim 23-Mar-2027', 'Tzav 27-Mar-2027', "Sh'mini 3-Apr-2027", 'Rosh Chodesh Nisan 8-Apr-2027', 'Tazria 10-Apr-2027', "M'tzora 17-Apr-2027",
    'Pesach 22-Apr-2027 > 29-Apr-2027', 'Acharei 1-May-2027', 'Rosh Chodesh Iyyar 7-May-2027/8-May-2027', "K'doshim 8-May-2027", 'Emor 15-May-2027',
    "B'har 22-May-2027", "B'chukotai 29-May-2027"], at: 7 };
const emor = (cycle: Cycle, first: string): Row => ({ ...D, iso: '2026-05-02', label: 'Emor', off: 0, cycle,
  shown: [['Torah readings (Emor)', first, "Shabbat afternoon (B'har)", 'Weekday'], ['Haftarah readings (Emor)', 'Haftarah']], around: LEV26, at: 7 });
const EMOR1 = emor(1, 'Shabbat Triennial year 1'), EMOR2 = emor(2, 'Shabbat Triennial year 2'), EMOR = emor(0, 'Shabbat');
const BMIDBAR: Row = { ...D, iso: '2026-05-16', label: "B'midbar", off: 0, cycle: 1,
  shown: [["Torah readings (B'midbar)", 'Shabbat Triennial year 1', 'Shabbat afternoon (Nasso: Num 4:21-4:33)', 'Shabbat afternoon (Nasso: Num 4:21-4:37)', 'Weekday'],
    ["Haftarah readings (B'midbar)", 'Haftarah: Shabbat Erev Rosh Chodesh']], around: NUM26, at: 3 };
const nasso = (cycle: Cycle, first: string): Row => ({ ...D, iso: '2026-05-30', label: 'Nasso', off: 0, cycle,
  shown: [['Torah readings (Nasso)', first, "Shabbat afternoon (B'ha'alotcha)", 'Weekday (Num 4:21-4:33)', 'Weekday (Num 4:21-4:37)'],
    ['Haftarah readings (Nasso)', 'Haftarah']], around: NUM26, at: 6 });
const NASSO1 = nasso(1, 'Shabbat Triennial year 1'), NASSO = nasso(0, 'Shabbat');
// b199-8-picker.png (default range, year 3): Shavuot to Tisha B'Av 2026
const CHUBAL: Row = { ...D, iso: '2026-06-27', label: 'Chukkat+Balak', off: 0, cycle: 3,
  shown: [['Torah readings (Chukkat+Balak)', 'Shabbat Triennial year 3', 'Shabbat afternoon (Pinchas)', 'Weekday'], ['Haftarah readings (Chukkat+Balak)', 'Haftarah']],
  around: ['Shavuot 22-May-2026/23-May-2026', 'Nasso 30-May-2026', "B'ha'alotcha 6-Jun-2026", "Sh'lach 13-Jun-2026", 'Rosh Chodesh Tammuz 15-Jun-2026/16-Jun-2026',
    'Korach 20-Jun-2026', 'Chukkat+Balak 27-Jun-2026', 'Fast of Tammuz 2-Jul-2026', 'Pinchas 4-Jul-2026', 'Mattot+Masei 11-Jul-2026', 'Rosh Chodesh Av 15-Jul-2026',
    "D'varim 18-Jul-2026", "Tisha B'Av 23-Jul-2026"], at: 6 };
// b199-9-picker.png (and b199-9r-picker.png; In Israel, range -4 years, year 1): Balak to Shoftim 2022
const MASEI: Row = { loc: 'israel', iso: '2022-07-30', label: 'Masei', off: -4, cycle: 1,
  shown: [['Torah readings (Masei)', 'Shabbat Triennial year 1', "Shabbat afternoon (D'varim)", 'Weekday', 'Weekday (Chabad)'],
    ['Haftarah readings (Masei)', 'Haftarah: Most Ashkenazim', 'Haftarah: Sephardim and Chabad']],
  around: ['Balak 9-Jul-2022', 'Pinchas 16-Jul-2022', 'Fast of Tammuz 17-Jul-2022', 'Mattot 23-Jul-2022', 'Rosh Chodesh Av 29-Jul-2022', 'Masei 30-Jul-2022',
    "D'varim 6-Aug-2022", "Tisha B'Av 7-Aug-2022", "Va'etchanan 13-Aug-2022", 'Eikev 20-Aug-2022', "R'eh 27-Aug-2022", 'Rosh Chodesh Elul 27-Aug-2022/28-Aug-2022',
    'Shoftim 3-Sep-2022'], at: 5 };
// b199-10-picker.png (range -1 year): the rows pinned start at Nitzavim 20-Sep-2025, below the original's known calendar slip
// "Nitzavim+Vayeilech 13-Sep-2025" (m7, tests/unit/m7-picker.test.ts; ours Ki Tavo)
const VAYEILECH: Row = { ...D, iso: '2025-09-27', label: 'Vayeilech', off: -1, cycle: 0,
  shown: [['Torah readings (Vayeilech)', 'Shabbat', "Shabbat afternoon - Ashkenazim (Ha'azinu)", "Shabbat afternoon - Sephardim (Ha'azinu)", 'Weekday'],
    ['Haftarah readings (Vayeilech)', 'Haftarah: Most Ashkenazim:Between Rosh Hashanah and Yom Kippur',
      'Haftarah: Sephardim, Chabad and per Etz Hayim:Between Rosh Hashanah and Yom Kippur', 'Haftarah: Ashkenazim per Hertz:Between Rosh Hashanah and Yom Kippur',
      'Haftarah: Ashkenazim Hosea14:2-10;Micah7:18-20:Between Rosh Hashanah and Yom Kippur']],
  around: ['Nitzavim 20-Sep-2025', 'Rosh Hashanah 23-Sep-2025/24-Sep-2025', 'Fast of Gedalia 25-Sep-2025', 'Vayeilech 27-Sep-2025', 'Yom Kippur 2-Oct-2025',
    "Ha'azinu 4-Oct-2025", "V'zot Hab'rachah Mon,Thu+Shab from 6-Oct-2025", 'Sukkot 7-Oct-2025 > 12-Oct-2025', 'Hoshana Rabbah 13-Oct-2025',
    "Sh'mini Atzeret 14-Oct-2025"], at: 3 };
// b199-11-picker.png (default range): Shoftim to Simchat Torah 2026
const HAAZINU: Row = { ...D, iso: '2026-09-19', label: "Ha'azinu", off: 0, cycle: 0,
  shown: [["Torah readings (Ha'azinu)", 'Shabbat', "Shabbat afternoon (V'zot Hab'brachah)", 'Weekday - Ashkenazim', 'Weekday - Sephardim'],
    ["Haftarah readings (Ha'azinu)", 'Haftarah: Most Ashkenazim :Between Rosh Hashanah and Yom Kippur', 'Haftarah: Sephardim and Chabad:Between Rosh Hashanah and Yom Kippur',
      'Haftarah: Ashkenazim per Etz Hayim:Between Rosh Hashanah and Yom Kippur', 'Haftarah: Ashkenazim per Hertz:Between Rosh Hashanah and Yom Kippur']],
  around: ['Shoftim 15-Aug-2026', 'Ki Teitzei 22-Aug-2026', 'Ki Tavo 29-Aug-2026', 'Nitzavim+Vayeilech 5-Sep-2026', 'Rosh Hashanah 12-Sep-2026/13-Sep-2026',
    'Fast of Gedalia 14-Sep-2026', "Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026', "V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026",
    'Sukkot 26-Sep-2026 > 1-Oct-2026', 'Hoshana Rabbah 2-Oct-2026', "Sh'mini Atzeret 3-Oct-2026", 'Simchat Torah 4-Oct-2026'], at: 6 };
// b199-12-picker.png (range +1 year): V'zot Hab'rachah to Tol'dot 2028
const SUKKOT: Row = { ...D, iso: '2028-10-05', label: 'Sukkot', off: 1, cycle: 0,
  shown: [['Torah readings (Sukkot)', 'Diaspora - Day 1', 'Diaspora - Day 1 - Some Sephardim', 'Diaspora - Day 2', 'Diaspora - Day 2 - Some Sephardim',
    'Diaspora - Intermed. Day 1 - Shabbat', 'Diaspora - Intermed. Day 2 - weekday', 'Diaspora - Intermed. Day 3 - weekday', 'Diaspora - Intermed. Day 4 - weekday',
    "Shabbat afternoon (V'zot Hab'rachah)"], ['Haftarah readings (Sukkot)', 'Haftarah: Sukkot Day 1', 'Haftarah: Sukkot Day 2', 'Haftarah: Sukkot Shabbat Chol Hamoed'],
  ['Megillah readings (Sukkot)', 'Kohelet/Ecclesiastes']],
  around: ["V'zot Hab'rachah Mon,Thu+Shab from 25-Sep-2028", 'Yom Kippur 30-Sep-2028', 'Sukkot 5-Oct-2028 > 10-Oct-2028', 'Hoshana Rabbah 11-Oct-2028',
    "Sh'mini Atzeret 12-Oct-2028", 'Simchat Torah 13-Oct-2028', "B'reisheet 14-Oct-2028", 'Rosh Chodesh Heshvan 20-Oct-2028/21-Oct-2028', 'Noach 21-Oct-2028',
    "Lech L'cha 28-Oct-2028", 'Vayeira 4-Nov-2028', 'Chayei Sarah 11-Nov-2028', "Tol'dot 18-Nov-2028"], at: 2 };
// b199-15-picker.png (default range, year 1): Vayeishev 2026 to Mishpatim 2027
const CHANUKAH26: Row = { ...D, iso: '2026-12-05', label: 'Chanukah', off: 0, cycle: 1,
  shown: [['Torah readings (Chanukah)', 'Day 1 (Shabbat Vayeishev Triennial year 1)', 'Day 2 Weekday - Ashkenazim', 'Day 2 Weekday - Sephardim',
    'Day 3 Weekday - Ashkenazim', 'Day 3 Weekday - Sephardim', 'Day 4 Weekday - Ashkenazim', 'Day 4 Weekday - Sephardim', 'Day 5 Weekday - Ashkenazim',
    'Day 5 Weekday - Sephardim', 'Day 6 Weekday - Rosh Chodesh', 'Day 7 Weekday - Rosh Chodesh', 'Day 8 (Shabbat Mikeitz Cycle 1)'],
  ['Haftarah readings (Chanukah)', 'Haftarah: Shabbat Chanukah', 'Haftarah: Shabbat Chanukah II']],
  around: ['Vayeishev 5-Dec-2026', 'Chanukah 5-Dec-2026 > 12-Dec-2026', 'Rosh Chodesh Tevet 10-Dec-2026/11-Dec-2026', 'Mikeitz 12-Dec-2026', 'Vayigash 19-Dec-2026',
    'Fast of Tevet 20-Dec-2026', 'Vaychi 26-Dec-2026', "Sh'mot 2-Jan-2027", "Va'eira 9-Jan-2027", 'Bo 16-Jan-2027', "B'shalach 23-Jan-2027", 'Yitro 30-Jan-2027',
    'Mishpatim 6-Feb-2027'], at: 1 };
// b199-16-picker.png (range -3 years): Lech L'cha to Vaychi 2023
const CHANUKAH23: Row = { ...D, iso: '2023-12-08', label: 'Chanukah', off: -3, cycle: 0,
  shown: [['Torah readings (Chanukah)', 'Day 1 Weekday', 'Day 2 (Shabbat Vayeishev)', 'Day 3 Weekday - Ashkenazim', 'Day 3 Weekday - Sephardim',
    'Day 4 Weekday - Ashkenazim', 'Day 4 Weekday - Sephardim', 'Day 5 Weekday - Ashkenazim', 'Day 5 Weekday - Sephardim', 'Day 6 Weekday - Rosh Chodesh',
    'Day 7 Weekday - Ashkenazim', 'Day 7 Weekday - Sephardim', 'Day 8 Weekday - Ashkenazim', 'Day 8 Weekday - Sephardim'],
  ['Haftarah readings (Chanukah)', 'Haftarah: Shabbat Chanukah']],
  around: ["Lech L'cha 28-Oct-2023", 'Vayeira 4-Nov-2023', 'Chayei Sarah 11-Nov-2023', 'Rosh Chodesh Kislev 14-Nov-2023', "Tol'dot 18-Nov-2023", 'Vayeitzei 25-Nov-2023',
    'Vayishlach 2-Dec-2023', 'Chanukah 8-Dec-2023 > 15-Dec-2023', 'Vayeishev 9-Dec-2023', 'Mikeitz 16-Dec-2023', 'Fast of Tevet 22-Dec-2023', 'Vayigash 23-Dec-2023',
    'Vaychi 30-Dec-2023'], at: 7 };
// b199-17-picker.png (range -1 year, year 1): Vayishlach 2024 to Yitro 2025
const CHANUKAH24: Row = { ...D, iso: '2024-12-26', label: 'Chanukah', off: -1, cycle: 1,
  shown: [['Torah readings (Chanukah)', 'Day 1 Weekday', 'Day 2 Weekday - Ashkenazim', 'Day 2 Weekday - Sephardim', 'Day 3 (Shabbat Mikeitz Triennial year 1)',
    'Day 4 Weekday - Ashkenazim', 'Day 4 Weekday - Sephardim', 'Day 5 Weekday - Ashkenazim', 'Day 5 Weekday - Sephardim', 'Day 6 Weekday - Rosh Chodesh',
    'Day 7 Weekday - Rosh Chodesh', 'Day 8 Weekday - Ashkenazim', 'Day 8 Weekday - Sephardim'], ['Haftarah readings (Chanukah)', 'Haftarah: Shabbat Chanukah']],
  around: ['Vayishlach 14-Dec-2024', 'Vayeishev 21-Dec-2024', 'Chanukah 26-Dec-2024 > 2-Jan-2025', 'Mikeitz 28-Dec-2024', 'Vayigash 4-Jan-2025', 'Fast of Tevet 10-Jan-2025',
    'Vaychi 11-Jan-2025', "Sh'mot 18-Jan-2025", "Va'eira 25-Jan-2025", 'Rosh Chodesh Shevat 30-Jan-2025', 'Bo 1-Feb-2025', "B'shalach 8-Feb-2025", 'Yitro 15-Feb-2025'],
  at: 2 };

/** the row's other lines (both groups) on the case's cycle, and for a cycle line (a "Shabbat..." line, or a Chanukah day's
 *  "(Shabbat ...)" line) the row's first Torah line on each other cycle year */
const isCycleLine = (text: string) => /^Shabbat( Triennial year \d)?$|\(Shabbat [^)]*\)$/.test(text);
const mk = (k: string, f: string, row: Row, text: string, type: 'Torah' | 'Haftarah', rs: string[],
  size: [number, number, number, string], more: Other[] = [], head?: string): Case => ({
  k, f, bytes: size[0], last: size[1], ends: size[2], sha: size[3], row, text, type,
  tabs: rs.map((r, i) => `${pick(TORAH_K, rs.length)[i]}=${r}`), labels: pick(SEVEN, rs.length), top: top(rs),
  details: [head ?? `${row.label}: ${text}`, type, RULE, ...rs.map((r, i) => `${pick(TORAH_D, rs.length)[i]}: ${r}`)], neighbours: more });
const T1 = 'Shabbat Triennial year 1', T2 = 'Shabbat Triennial year 2', T3 = 'Shabbat Triennial year 3';
const CASES: Case[] = [
  mk('1-acharei-tri1', 'b199-1-acharei-triennial-1-2022-binder.txt', ACHAREI1, T1, 'Torah',
    ['LEV16:1-16:3', 'LEV16:4-16:6', 'LEV16:7-16:11', 'LEV16:12-16:17', 'LEV16:18-16:24', 'LEV16:25-16:30', 'LEV16:31-16:34', 'LEV16:31-16:34'], [94385, 2417, 38, '858de2123c5eec78c7468819f802f5ae1c1be974635bcab9711b4099f834ae21']),
  mk('2-acharei-kdoshim', 'b199-2-acharei-kdoshim-binder.txt', ACHKED, 'Shabbat', 'Torah',
    ['LEV16:1-16:24', 'LEV16:25-17:7', 'LEV17:8-18:21', 'LEV18:22-19:14', 'LEV19:15-19:32', 'LEV19:33-20:7', 'LEV20:8-20:27', 'LEV20:25-20:27'], [315829, 8032, 147, 'ffb135af475576f68c9d5fe224839cce1e8e8845b97aaf9a7c65720f64878692']),
  mk('3-acharei-tri2', 'b199-3-acharei-triennial-2-2027-binder.txt', ACHAREI2, T2, 'Torah',
    ['LEV17:1-17:7', 'LEV17:8-17:12', 'LEV17:13-17:16', 'LEV18:1-18:5', 'LEV18:6-18:21', 'LEV18:22-18:25', 'LEV18:26-18:30', 'LEV18:26-18:30'], [100907, 2574, 51, '03eecb4ab40f0fe85dbab96e47fd2d31865cad358fc95ae71f436ea0c8f4bdbf']),
  mk('4-emor-tri1', 'b199-4-emor-triennial-1-binder.txt', EMOR1, T1, 'Torah',
    ['LEV21:1-21:6', 'LEV21:7-21:12', 'LEV21:13-21:15', 'LEV21:16-21:24', 'LEV22:1-22:9', 'LEV22:10-22:12', 'LEV22:13-22:16', 'LEV22:13-22:16'], [84560, 2173, 44, '7e9f4c6f496c62afe53fa6bba3c0a2cb1ba436a62710f6b610a6cfdcf41c4239']),
  mk('5-bmidbar-tri1', 'b199-5-bmidbar-triennial-1-binder.txt', BMIDBAR, T1, 'Torah',
    ['NUM1:1-1:4', 'NUM1:5-1:16', 'NUM1:17-1:19', 'NUM1:20-1:27', 'NUM1:28-1:35', 'NUM1:36-1:43', 'NUM1:44-1:54', 'NUM1:52-1:54'], [102616, 2619, 57, '5d939ba0386409c0daed8be61ac543b30981bee7103458379e545216e5d4a148']),
  mk('6-nasso-tri1', 'b199-6-nasso-triennial-1-binder.txt', NASSO1, T1, 'Torah',
    ['NUM4:21-4:24', 'NUM4:25-4:28', 'NUM4:29-4:33', 'NUM4:34-4:37', 'NUM4:38-4:49', 'NUM5:1-5:4', 'NUM5:5-5:10', 'NUM5:8-5:10'], [84132, 2161, 42, 'd0d48e91a06e30928621501dbca4098efe2fa2d4745fd0d9b682bf85381adea7']),
  mk('7-nasso', 'b199-7-nasso-binder.txt', NASSO, 'Shabbat', 'Torah',
    ['NUM4:21-4:37', 'NUM4:38-4:49', 'NUM5:1-5:10', 'NUM5:11-6:27', 'NUM7:1-7:41', 'NUM7:42-7:71', 'NUM7:72-7:89', 'NUM7:87-7:89'], [365736, 9338, 179, 'd2959ed43b3532b94c5ace5c8513c0064b455175e856b556ef04a7f692fd75ae']),
  mk('8-chukkat-balak-tri3', 'b199-8-chukkat-balak-triennial-3-binder.txt', CHUBAL, T3, 'Torah',
    ['NUM22:39-23:5', 'NUM23:6-23:12', 'NUM23:13-23:26', 'NUM23:27-23:30', 'NUM24:1-24:13', 'NUM24:14-24:25', 'NUM25:1-25:9', 'NUM25:7-25:9'], [133637, 3418, 70, '4732c265a4d0d44bf4ad7a868c56d24e6f648b18694e3db614e11a74384615b3']),
  mk('9-masei-israel-tri1', 'b199-9-masei-israel-triennial-1-2022-binder.txt', MASEI, T1, 'Torah',
    ['NUM33:1-33:3', 'NUM33:4-33:6', 'NUM33:7-33:10', 'NUM33:11-33:23', 'NUM33:24-33:36', 'NUM33:37-33:43', 'NUM33:44-33:49', 'NUM33:47-33:49'], [64909, 1676, 52, '7ac048d1e3a0048a8dc096abf2fed2316e1944cb874f0823487a6074eec9d69f']),
  mk('10-vayeilech', 'b199-10-vayeilech-2025-binder.txt', VAYEILECH, 'Shabbat', 'Torah',
    ['DEU31:1-31:3', 'DEU31:4-31:6', 'DEU31:7-31:9', 'DEU31:10-31:13', 'DEU31:14-31:19', 'DEU31:20-31:24', 'DEU31:25-31:30', 'DEU31:28-31:30'], [95465, 2456, 33, '2a757841108fc1578c58cc04e8eb6a6d2f611863f12e00f1542d54952cab4f5e']),
  mk('11-haazinu', 'b199-11-haazinu-binder.txt', HAAZINU, 'Shabbat', 'Torah',
    ['DEU32:1-32:6', 'DEU32:7-32:12', 'DEU32:13-32:18', 'DEU32:19-32:28', 'DEU32:29-32:39', 'DEU32:40-32:43', 'DEU32:44-32:52', 'DEU32:48-32:52'], [103048, 2650, 57, '36d5633c6f67845fda9498ee3d9ade192edbd3a13a257f239af196c15ac6804f']),
  mk('12-sukkot-day1', 'b199-12-sukkot-diaspora-day1-2028-binder.txt', SUKKOT, 'Diaspora - Day 1', 'Torah',
    ['LEV22:26-23:3', 'LEV23:4-23:14', 'LEV23:15-23:22', 'LEV23:23-23:32', 'LEV23:33-23:44', 'NUM29:12-29:16'], [119108, 3046, 57, '6afdbba88fdab102302fc6a3235aea798f96fe6f2ceddb84c3c0bc55d8232566']),
  mk('13-emor-tri2', 'b199-13-emor-triennial-2-binder.txt', EMOR2, T2, 'Torah',
    ['LEV22:17-22:20', 'LEV22:21-22:25', 'LEV22:26-22:33', 'LEV23:1-23:3', 'LEV23:4-23:8', 'LEV23:9-23:14', 'LEV23:15-23:22', 'LEV23:19-23:22'], [91285, 2341, 43, 'd2ab129df4c2e4f2ef8b08e9be24c87f8a6a53a9777630810be8461a2f6a915f']),
  mk('14-emor', 'b199-14-emor-binder.txt', EMOR, 'Shabbat', 'Torah',
    ['LEV21:1-21:15', 'LEV21:16-22:16', 'LEV22:17-22:33', 'LEV23:1-23:22', 'LEV23:23-23:32', 'LEV23:33-23:44', 'LEV24:1-24:23', 'LEV24:21-24:23'], [252717, 6440, 127, 'f3392ff5bc3aa9eca998b9f53b97a2b5baa9d5747c7b06d66e260edd4935d24d']),
  mk('15-chanukah-day1-tri1', 'b199-15-chanukah-day1-shabbat-vayeishev-triennial-1-binder.txt', CHANUKAH26, 'Day 1 (Shabbat Vayeishev Triennial year 1)', 'Torah',
    ['GEN37:1-37:3', 'GEN37:4-37:7', 'GEN37:8-37:11', 'GEN37:12-37:17', 'GEN37:18-37:22', 'GEN37:23-37:28', 'GEN37:29-37:36', 'NUM7:1-7:17'], [113364, 2910, 53, '5c67d89094893796b768e3fe9bf26896a4307845da34264bdcd5680fb2f34c35']),
  mk('16-chanukah-day2', 'b199-16-chanukah-day2-shabbat-vayeishev-2023-binder.txt', CHANUKAH23, 'Day 2 (Shabbat Vayeishev)', 'Torah',
    ['GEN37:1-37:11', 'GEN37:12-37:22', 'GEN37:23-37:36', 'GEN38:1-38:30', 'GEN39:1-39:6', 'GEN39:7-39:23', 'GEN40:1-40:23', 'NUM7:18-7:23'], [252033, 6454, 118, '471e2166102ad5643cc77bced0b2e7ac83bf82486654fe6b623faaab79410389']),
  mk('17-chanukah-day3-tri1', 'b199-17-chanukah-day3-shabbat-mikeitz-triennial-1-2024-binder.txt', CHANUKAH24, 'Day 3 (Shabbat Mikeitz Triennial year 1)', 'Torah',
    ['GEN41:1-41:4', 'GEN41:5-41:7', 'GEN41:8-41:14', 'GEN41:15-41:24', 'GEN41:25-41:38', 'GEN41:39-41:43', 'GEN41:44-41:52', 'NUM7:24-7:29'], [117215, 3004, 58, '088e72ee36de5ed699caa769e8fbf14104437eb25b664ced8cd52d51ba787ce2']),
];
const ROWS = [ACHAREI1, ACHKED, ACHAREI2, EMOR1, BMIDBAR, NASSO1, NASSO, CHUBAL, MASEI, VAYEILECH, HAAZINU, SUKKOT, EMOR2, EMOR, CHANUKAH26, CHANUKAH23, CHANUKAH24];
/** neighbour lines that sing the captured string too (pinned equal, not red); found by the red check below, which pins every
 *  equal neighbour here. Cycle years the catalogue gives the same eight ranges: Acharei 2022 year 3 (= year 1, LEV16:1-34), Masei
 *  2022 In Israel year 2 (= year 1, NUM33:1-49; with R-JOURNEY-CARRY in its Maftir too), Vayeilech 2025 years 1-3 (= Annual: read
 *  alone, the whole parashah every year). Sukkot's "Diaspora - Day 2" reads Day 1's ranges (LEV22:26-23:44, NUM29:12-16). */
const SAME: [string, Other][] = [['1-acharei-tri1', { text: 'Shabbat Triennial year 3', cycle: 3 }],
  ['9-masei-israel-tri1', { text: 'Shabbat Triennial year 2', cycle: 2 }],
  ['10-vayeilech', { text: 'Shabbat Triennial year 1', cycle: 1 }], ['10-vayeilech', { text: 'Shabbat Triennial year 2', cycle: 2 }],
  ['10-vayeilech', { text: 'Shabbat Triennial year 3', cycle: 3 }], ['12-sukkot-day1', { text: 'Diaspora - Day 2' }]];
const TITLE = 'b199: phase 3, seventeen readings whole in Binder (Triennial years, Annual Acharei+K\'doshim, Nasso, Emor, Vayeilech, Ha\'azinu, Sukkot day 1, three Chanukah Shabbatot; Masei by R-JOURNEY-CARRY)';

// ---- the shared body (speak-b198 has the same) ----
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => line(c.row, c.text, c.row.cycle);
const otherOf = (c: Case, n: Other) => line(n.iso ? { ...c.row, iso: n.iso, label: n.label ?? c.row.label } : c.row, n.text, n.cycle ?? c.row.cycle);
const rangeOn = (o: number, loc: Locale = 'diaspora', day = DAY) => pickerRange(absFromIso(day), o, loc);
const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const rowsIn = (o: number, loc: Locale) => { const r = rangeOn(o, loc); return pickerRows(r.from, r.to, loc, 'all').map((x) => `${x.label} ${x.dates}`); };
const groupsOf = (row: Row, cy: Cycle = row.cycle) => rowOf(row, cy).groups.map((g) => [g.title, ...g.items.map((i) => i.label)]);
const isSame = (k: string, n: Other) => SAME.some(([k2, n2]) => k2 === k && JSON.stringify(n2) === JSON.stringify(n));
/** every neighbour: `more`, the row's other lines (both groups), and for a cycle line the first Torah line on the other years */
const neighboursOf = (c: Case): Other[] => {
  const own: Other[] = groupsOf(c.row).flatMap((g) => g.slice(1)).filter((t) => t !== c.text).map((text) => ({ text }));
  const cyc: Other[] = isCycleLine(c.text)
    ? ([0, 1, 2, 3] as const).filter((cy) => cy !== c.row.cycle).map((cy) => ({ text: groupsOf(c.row, cy)[0][1], cycle: cy })) : [];
  return [...own, ...cyc, ...c.neighbours];
};
const RANGE_LOCS: Record<number, Locale> = { [-4]: 'israel' };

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
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
    const mine = new Set(CASES.map((c) => c.f)), sizes = new Set(CASES.map((c) => c.bytes));
    let scanned = 0;
    for (const f of fs.readdirSync(evidenceDir).filter((x) => x.endsWith('.txt') && !mine.has(x))) {
      scanned++;
      if (!sizes.has(fs.statSync(path.join(evidenceDir, f)).size)) continue;
      const g = golden(f);
      for (const c of CASES) expect(g === golden(c.f), `${c.f} vs ${f}`).toBe(false);
    }
    expect(scanned).toBeGreaterThan(1000);
  });
  it(`the ranges and rows each pick was made in, on capture day ${DAY} (pinned, not the clock)`, () => {
    for (const [o, want] of Object.entries(RANGES)) expect(lab(rangeOn(Number(o), RANGE_LOCS[Number(o)])), `offset ${o}`).toBe(want);
    // -4 years is the same range in Diaspora (item 1) and In Israel (item 9): range-ref-minus4y-20dec.png and -israel-20dec.png
    expect(lab(rangeOn(-4, 'diaspora'))).toBe(RANGES[-4]);
    for (const row of ROWS) {
      const rs = rowsIn(row.off, row.loc), i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} ${row.iso}`).toEqual(row.around);
    }
    // red: the day before shows other ranges; the neighbouring offsets are other ranges
    for (const o of Object.keys(RANGES).map(Number)) {
      expect(lab(rangeOn(o, RANGE_LOCS[o], '2026-12-19')), `offset ${o} on 19-Dec`).not.toBe(RANGES[o]);
      for (const x of [o - 1, o + 1]) expect(lab(rangeOn(x, RANGE_LOCS[o])), `offset ${x}`).not.toBe(RANGES[o]);
    }
    expect(lab(rangeOn(0, 'diaspora', '2026-12-19'))).toBe('29-Nov.-2025..8-Jan.-2028');
    // the rows picked from another range are in no default range of that day (they need the clicks)
    for (const row of ROWS.filter((r) => r.off !== 0)) expect(rowsIn(0, row.loc), row.label).not.toContain(row.around[row.at]);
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
    // a positive control on the scan: every row whose Annual list has a plain "Shabbat" line lists "Shabbat Triennial year N" on year N
    const plain = ROWS.filter((r) => groupsOf(r, 0)[0].includes('Shabbat'));
    expect(plain.length).toBeGreaterThanOrEqual(3);
    for (const r of plain) for (const cy of [1, 2, 3] as const) expect(groupsOf(r, cy)[0], `${r.label} ${cy}`).toContain(`Shabbat Triennial year ${cy}`);
    expect(seen).toBeGreaterThanOrEqual(3 * plain.length);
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
  // R-JOURNEY-CARRY (core/melody/passages.ts; item 9, the one difference of the batch). Reference: 0..1676 / 64,909 B, our call was
  // 0..1674 / 64,841 B; b199-9r, re-captured from a fresh launch, is byte-identical to b199-9 (sha256 7ac048d1...d69f both).
  const withoutCarry = <T,>(f: () => T): T => { JOURNEY_CARRY.on = false; try { return f(); } finally { JOURNEY_CARRY.on = true; } };
  const CARRIES = ['num 10:17', 'num 33:13', 'num 33:37', 'num 33:47'];
  it('R-JOURNEY-CARRY: the carry verses are the four w1-only entries of the journeys table that continue the verse before', () => {
    const table = journeys.verses as unknown as Record<string, Array<[number, number, string]>>;
    expect(Object.keys(table).length).toBe(40); // positive control: the table is read
    const carry = Object.keys(table).filter((k) => { const [b, cv] = k.split(' '), [c, v] = cv.split(':').map(Number);
      return isJourneyCarry({ book: b, chapter: c, verse: v }); });
    expect(carry).toEqual(CARRIES);
    // red: a whole journey verse, and a verse outside the table, are not carries
    expect(isJourneyCarry({ book: 'num', chapter: 33, verse: 46 })).toBe(false);
    expect(isJourneyCarry({ book: 'num', chapter: 33, verse: 48 })).toBe(false);
  });
  it('R-JOURNEY-CARRY red/green on b199-9: with the rule the call is the golden; without it, the Maftir\'s 33:47 w1 sings the carry (first differing mark 1558, two marks and 68 B short)', () => {
    const c = caseOf('9-masei-israel-tri1'), o = optOf(c), g = golden(c.f), gm = splitMarks(g).marks;
    // positive control on the referent: mark 1557 is the pause after the 49th verse end (Sh'vi'i's 33:49); 1558 opens the Maftir
    let ends = 0, at = -1;
    for (let i = 0; i < gm.length && at < 0; i++) { ends += (gm[i].match(/\.\]/g) ?? []).length; if (ends === 49) at = i + 2; }
    expect(at).toBe(1558);
    expect(gm[1557]).toBe('[:index mark 1557][JH<978,>-]');
    // the golden: the Maftir's WA/Y.IS:(73W. sings TIPCHA DEFAULT a a | a C g (233, 277, 207 Hz) ...
    expect(gm.slice(1558, 1563).map((m) => m.replace(/^\[:index mark \d+\]/, ''))).toEqual(['[V <0,233>AH<326,233> ]',
      '[YY<0,233>IY<326,233>S <0,233> ]', "['U <326,233>-] ", "['U <245,277>-] ", "['U <326,207> ]"]);
    // ... where Sh'vi'i's 33:47 (after 33:46) and Shishi's opening 33:37 (after Chamishi's 33:36) sing the carry C C (277 Hz)
    for (const k of [1441, 1095]) expect(gm.slice(k, k + 3).map((m) => m.replace(/^\[:index mark \d+\]/, '')), `mark ${k}`).toEqual([
      '[V <0,277>AH<326,277> ]', '[YY<0,277>IY<326,277>S <0,277> ]', "['U <326,277> ]"]);
    const on = play(o), off = withoutCarry(() => play(o));
    expect(report(on, g)).toBe('byte-identical');
    expect(firstDiff(off, g)?.mark).toBe(1558);
    const om = splitMarks(off).marks;
    expect([markNo(om[om.length - 1]), off.length]).toEqual([1674, 64841]);
    // the rule changes nothing else: with the Maftir's five golden marks put back as the carry's three, the strings are equal
    const carried = gm.slice(1441, 1444).map((m) => m.replace(/^\[:index mark \d+\]/, ''));
    const back = [...gm.slice(0, 1558).map((m) => m.replace(/^\[:index mark \d+\]/, '')), ...carried,
      ...gm.slice(1563).map((m) => m.replace(/^\[:index mark \d+\]/, ''))];
    expect(om.map((m) => m.replace(/^\[:index mark \d+\]/, ''))).toEqual(back);
  });
  it('R-JOURNEY-CARRY reach: of the catalogue\'s Torah lines in Binder, only those with a tab opening on a carry verse after another verse change; mid-part carries keep it', () => {
    const touched: string[] = [], kept: string[] = [];
    for (const r of sedrot) for (const o of r.options) {
      const raws = tabParts(o).map((t) => t.raw);
      const has = raws.some((x) => /^NUM(10|33):/.test(x));
      if (!has) continue;
      // a tab opening on a carry verse whose verse before is not the end of the tab before (or the call's first tab)
      const opens = raws.some((x, i) => {
        const first = x.slice(3).split('-')[0], [ch, v] = first.split(':').map(Number);
        const prevEnd = i ? `${raws[i - 1].slice(0, 3)}${raws[i - 1].split('-')[1]}` : null;
        return CARRIES.includes(`num ${first}`) && prevEnd !== `NUM${ch}:${v - 1}`;
      });
      const st = chosenStyle(styles, styleType(o.type), BINDER);
      if (!st) continue;
      let a: string, b: string;
      try { a = play(o, st); b = withoutCarry(() => play(o, st)); } catch { continue; }
      (a === b ? kept : touched).push(`${r.name} | ${o.name} | ${raws.join(' ')}`);
      expect(a !== b, `${r.name} | ${o.name}`).toBe(opens);
    }
    expect(touched.length).toBeGreaterThanOrEqual(4);
    expect(touched.some((t) => t.startsWith('Masei | Shabbat Triennial year 1 |'))).toBe(true);
    // positive control: lines that sing a carry verse mid-part (B'ha'alotcha, Mattot+Masei) are played and unchanged
    expect(kept.some((t) => t.includes('NUM33:'))).toBe(true);
    expect(kept.some((t) => t.includes('NUM10:'))).toBe(true);
  });
}, 1800000);
