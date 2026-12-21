// THE b198 GATE (reference batch 198, reference #53959, 2026-12-20: tt-handoff/shots/b198/README.txt, SHA256SUMS verified (111 files);
// copies in tests/fixtures/golden/b198-*). The third batch of phase 3 of the verify plan (docs/verify-plan.md): readings played
// whole in "Ashkenazic - Binder" (set in What you hear for the item's reading type; *-style.png). TT6 6.0.422 under Wine, a fresh
// launch per capture, defaults (Accent blank), every tab ticked, toolbar Play from the first tab's w1 to the end, one speak call each
// (.times: one line each). All readings, Diaspora except item 13 (In Israel, set before the year clicks). CAPTURE DAY 2026-12-20
// (10:12-13:16 UTC), pinned, not the clock: the default range 30-Nov.-2025..9-Jan.-2028, -1 year 10-Dec.-2024..19-Jan.-2027,
// +1 year 20-Dec.-2026..28-Jan.-2029, -12 years 12-Dec.-2013..21-Jan.-2016, +19 years 29-Nov.-2044..8-Jan.-2047, -4 years In Israel
// 14-Dec.-2021..23-Jan.-2024 (range-b198-N.png = range-ref-*-20dec.png, AE 0). Triennial items: the row selected first, then the
// cycle dropdown (year N; the picker shot shows the cycle box and location). Each item is opened from the picker row and line
// *-picker.png shows (rowOptions, Details = our tabs, *-top.png = the tab row). Gated together with b197 (speak-b197.test.ts).
//    1  Vayakhel 22-Feb-2014 (-12 years) "Shabbat Triennial year 1" (Exo 35:1-36:19)                       123,667 B  marks 0..3165
//    2  Chukkat 1-Jul-2028 (+1 year) "Shabbat Triennial year 3" (Num 19:1-20:21)                            107,294 B  marks 0..2746
//    3  Nitzavim 20-Sep-2025 (-1 year) "Shabbat" (Deu 29:9-30:20)                                           126,867 B  marks 0..3263
//    4  Vayakhel+P'kudei 14-Mar-2026 "Haftarah: Shabbat HaChodesh: Most Ashkenazim" (Eze 45:16-46:18)        75,797 B  marks 0..1982
//    5  Bo 24-Jan-2026 "Shabbat Triennial year 3" (Exo 12:29-13:16)                                          92,587 B  marks 0..2373
//    6  Mishpatim 6-Feb-2027 "Shabbat" (Exo 21:1-24:18)                                                     222,024 B  marks 0..5681
//    7  P'kudei 10-Mar-2046 (+19 years) "Shabbat Triennial year 2" (Exo 39:22-40:38)                        119,359 B  marks 0..3048
//    8  Tazria 10-Apr-2027 "Shabbat Triennial year 1" (Lev 12:1-13:39)                                      111,561 B  marks 0..2876
//    9  M'tzora 17-Apr-2027 "Shabbat Triennial year 1" (Lev 14:1-32)                                          83,467 B  marks 0..2144
//   10  Acharei+K'doshim 25-Apr-2026 "Shabbat Triennial year 3" (Lev 19:15-20:27)                           114,611 B  marks 0..2931
//   11  B'har 22-May-2027 "Shabbat Triennial year 1" (Lev 25:1-38)                                           85,371 B  marks 0..2205
//   12  Pinchas 4-Jul-2026 "Shabbat" (Num 25:10-30:1)                                                       334,831 B  marks 0..8574
//   13  Mattot 23-Jul-2022 (-4 years, In Israel) "Shabbat Triennial year 1" (Num 30:2-31:54)                150,997 B  marks 0..3848
//   14  Shavuot 22-May-2026/23-May-2026 "Day 2 (Shabbat)" (Deu 14:22-16:17, Num 28:26-31)                  136,301 B  marks 0..3516
//   15  Mishpatim 6-Feb-2027 "Shabbat Triennial year 1" (Exo 21:1-22:3)                                      75,750 B  marks 0..1960
//   16  Vayikra 21-Mar-2026 "Shabbat Triennial year 1" (Lev 1:1-2:16)                                        75,406 B  marks 0..1929
//   17  Sh'mini 11-Apr-2026 "Shabbat Triennial year 1" (Lev 9:1-10:11)                                      84,537 B  marks 0..2167
// Results: docs/OBSERVED.md "reference batches 197 and 198".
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

/** CAPTURE DAY (pinned, not the clock) and the ranges of that day the items were picked in (-4 years: In Israel) */
const DAY = '2026-12-20';
const RANGES: Record<number, string> = { 0: '30-Nov.-2025..9-Jan.-2028', [-1]: '10-Dec.-2024..19-Jan.-2027', 1: '20-Dec.-2026..28-Jan.-2029',
  [-12]: '12-Dec.-2013..21-Jan.-2016', 19: '29-Nov.-2044..8-Jan.-2047', [-4]: '14-Dec.-2021..23-Jan.-2024' };
const RULE = '---------------------';
const TORAH_D = ['Kohen', 'Levi', 'Shlishi', 'Revii', 'Chamishi', 'Shishi', 'Shvii', 'Maftir'];
const TORAH_K = ['KOHEN', 'LEVI', 'SHLISHI', 'REVII', 'CHAMISHI', 'SHISHI', 'SHVII', 'MAFTIR'];
const SEVEN = ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir'];
const BOOK: Record<string, string> = { GEN: 'Gen', EXO: 'Exo', LEV: 'Lev', NUM: 'Num', DEU: 'Deu', ISA: 'Isa', '1SA': '1Sa', EZE: 'Eze',
  ZEC: 'Zec', MAL: 'Mal' };
/** the tab row's ranges as the *-top.png shots show them ("Exo. 33:12-33:16") */
const top = (rs: string[]) => rs.map((r) => { const [a, b] = r.slice(3).split('-'); return `${BOOK[r.slice(0, 3)]}. ${a}-${b}`; });

// b198-4/16/17-picker.png (default range): Fast of Esther to Emor 2026
const EXO26 = ['Fast of Esther 2-Mar-2026', 'Purim 3-Mar-2026', 'Ki Tissa 7-Mar-2026', "Vayakhel+P'kudei 14-Mar-2026", 'Rosh Chodesh Nisan 19-Mar-2026',
  'Vayikra 21-Mar-2026', 'Tzav 28-Mar-2026', 'Pesach 2-Apr-2026 > 9-Apr-2026', "Sh'mini 11-Apr-2026", 'Rosh Chodesh Iyyar 17-Apr-2026/18-Apr-2026',
  "Tazria+M'tzora 18-Apr-2026", "Acharei+K'doshim 25-Apr-2026", 'Emor 2-May-2026'];
// b198-6/15-picker.png (default range): Yitro to Tzav 2027
const EXO27 = ['Yitro 30-Jan-2027', 'Mishpatim 6-Feb-2027', 'Rosh Chodesh Adar I 7-Feb-2027/8-Feb-2027', "T'rumah 13-Feb-2027", "T'tzaveh 20-Feb-2027",
  'Ki Tissa 27-Feb-2027', 'Vayakhel 6-Mar-2027', 'Rosh Chodesh Adar II 9-Mar-2027/10-Mar-2027', "P'kudei 13-Mar-2027", 'Vayikra 20-Mar-2027',
  'Fast of Esther 22-Mar-2027', 'Purim 23-Mar-2027', 'Tzav 27-Mar-2027'];
// b198-8/9/11-picker.png (default range): Purim to B'chukotai 2027
const LEV27 = ['Purim 23-Mar-2027', 'Tzav 27-Mar-2027', "Sh'mini 3-Apr-2027", 'Rosh Chodesh Nisan 8-Apr-2027', 'Tazria 10-Apr-2027', "M'tzora 17-Apr-2027",
  'Pesach 22-Apr-2027 > 29-Apr-2027', 'Acharei 1-May-2027', 'Rosh Chodesh Iyyar 7-May-2027/8-May-2027', "K'doshim 8-May-2027", 'Emor 15-May-2027',
  "B'har 22-May-2027", "B'chukotai 29-May-2027"];
const D = { loc: 'diaspora' as Locale };
// b198-1-picker.png (range -12 years, year 1): T'tzaveh to M'tzora 2014
const VAYAKHEL: Row = { ...D, iso: '2014-02-22', label: 'Vayakhel', off: -12, cycle: 1,
  shown: [['Torah readings (Vayakhel)', 'Shabbat Triennial year 1', "Shabbat afternoon (P'kudei)", 'Weekday'],
    ['Haftarah readings (Vayakhel)', 'Haftarah: Most Ashkenzim', 'Haftarah: Sephardim and Chabad']],
  around: ["T'tzaveh 8-Feb-2014", 'Ki Tissa 15-Feb-2014', 'Vayakhel 22-Feb-2014', "P'kudei 1-Mar-2014", 'Rosh Chodesh Adar II 2-Mar-2014/3-Mar-2014',
    'Vayikra 8-Mar-2014', 'Fast of Esther 13-Mar-2014', 'Tzav 15-Mar-2014', 'Purim 16-Mar-2014', "Sh'mini 22-Mar-2014", 'Tazria 29-Mar-2014',
    'Rosh Chodesh Nisan 1-Apr-2014', "M'tzora 5-Apr-2014"], at: 2 };
// b198-2-picker.png (range +1 year, year 3): B'har+B'chukotai to Pinchas 2028
const CHUKKAT: Row = { ...D, iso: '2028-07-01', label: 'Chukkat', off: 1, cycle: 3,
  shown: [['Torah readings (Chukkat)', 'Shabbat Triennial year 3', 'Shabbat afternoon (Balak)', 'Weekday'], ['Haftarah readings (Chukkat)', 'Haftarah']],
  around: ["B'har+B'chukotai 20-May-2028", 'Rosh Chodesh Sivan 26-May-2028', "B'midbar 27-May-2028", 'Shavuot 31-May-2028/1-Jun-2028', 'Nasso 3-Jun-2028',
    "B'ha'alotcha 10-Jun-2028", "Sh'lach 17-Jun-2028", 'Korach 24-Jun-2028', 'Rosh Chodesh Tammuz 24-Jun-2028/25-Jun-2028', 'Chukkat 1-Jul-2028',
    'Balak 8-Jul-2028', 'Fast of Tammuz 11-Jul-2028', 'Pinchas 15-Jul-2028'], at: 9 };
// b198-3-picker.png (range -1 year): the rows pinned start at Nitzavim 20-Sep-2025, below the original's known calendar slip
// "Nitzavim+Vayeilech 13-Sep-2025" (m7, tests/unit/m7-picker.test.ts; ours Ki Tavo)
const NITZAVIM: Row = { ...D, iso: '2025-09-20', label: 'Nitzavim', off: -1, cycle: 0,
  shown: [['Torah readings (Nitzavim)', 'Shabbat', 'Shabbat afternoon (Vayeilech)', 'Weekday'], ['Haftarah readings (Nitzavim)', 'Haftarah']],
  around: ['Nitzavim 20-Sep-2025', 'Rosh Hashanah 23-Sep-2025/24-Sep-2025', 'Fast of Gedalia 25-Sep-2025', 'Vayeilech 27-Sep-2025', 'Yom Kippur 2-Oct-2025',
    "Ha'azinu 4-Oct-2025", "V'zot Hab'rachah Mon,Thu+Shab from 6-Oct-2025", 'Sukkot 7-Oct-2025 > 12-Oct-2025', 'Hoshana Rabbah 13-Oct-2025',
    "Sh'mini Atzeret 14-Oct-2025"], at: 0 };
const HACHODESH = ['Haftarah: Shabbat HaChodesh: Most Ashkenazim', 'Haftarah: Shabbat HaChodesh+Erev Rosh Chodesh: Most Ashkenazim',
  'Haftarah: Shabbat HaChodesh: Most Sephardim (Ezekial 45:16-46:15)', 'Haftarah: Shabbat HaChodesh+Erev Rosh Chodesh: Most Sephardim (Ezekial 45:16-46:15)',
  'Haftarah: Shabbat HaChodesh: Some Sephardim and Chabad (Ezekial 45:18-46:15)',
  'Haftarah: Shabbat HaChodesh+Erev Rosh Chodesh: Some Sephardim and Chabad (Ezekial 45:18-46:15)'];
const VP: Row = { ...D, iso: '2026-03-14', label: "Vayakhel+P'kudei", off: 0, cycle: 0,
  shown: [["Torah readings (Vayakhel+P'kudei)", 'Shabbat HaChodesh', 'Shabbat afternoon (Vayikra)', 'Weekday'], ["Haftarah readings (Vayakhel+P'kudei)", ...HACHODESH]],
  around: EXO26, at: 3 };
// b198-5-picker.png (default range, year 3): Vayechi to Purim 2026
const BO: Row = { ...D, iso: '2026-01-24', label: 'Bo', off: 0, cycle: 3,
  shown: [['Torah readings (Bo)', 'Shabbat Triennial year 3', "Shabbat afternoon (B'shalach)", 'Weekday'], ['Haftarah readings (Bo)', 'Haftarah']],
  around: ['Vaychi 3-Jan-2026', "Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026", 'Rosh Chodesh Shevat 19-Jan-2026', 'Bo 24-Jan-2026', "B'shalach 31-Jan-2026",
    'Yitro 7-Feb-2026', 'Mishpatim 14-Feb-2026', 'Rosh Chodesh Adar 17-Feb-2026/18-Feb-2026', "T'rumah 21-Feb-2026", "T'tzaveh 28-Feb-2026",
    'Fast of Esther 2-Mar-2026', 'Purim 3-Mar-2026'], at: 4 };
const MISHPATIM: Row = { ...D, iso: '2027-02-06', label: 'Mishpatim', off: 0, cycle: 0,
  shown: [['Torah readings (Mishpatim)', 'Shabbat', "Shabbat afternoon (T'rumah)", 'Weekday'], ['Haftarah readings (Mishpatim)', 'Haftarah: Shabbat Erev Rosh Chodesh']],
  around: EXO27, at: 1 };
const MISHPATIM1: Row = { ...MISHPATIM, cycle: 1,
  shown: [['Torah readings (Mishpatim)', 'Shabbat Triennial year 1', "Shabbat afternoon (T'rumah)", 'Weekday'],
    ['Haftarah readings (Mishpatim)', 'Haftarah: Shabbat Erev Rosh Chodesh']] };
// b198-7-picker.png (range +19 years, year 2): Bo to Fast of Esther 2046
const PKUDEI: Row = { ...D, iso: '2046-03-10', label: "P'kudei", off: 19, cycle: 2,
  shown: [["Torah readings (P'kudei)", 'Shabbat Triennial year 2', 'Shabbat afternoon (Vayikra)', 'Weekday'],
    ["Haftarah readings (P'kudei)", 'Haftarah: Ashkenazim', 'Haftarah: Sephardim']],
  around: ['Bo 13-Jan-2046', "B'shalach 20-Jan-2046", 'Yitro 27-Jan-2046', 'Mishpatim 3-Feb-2046', 'Rosh Chodesh Adar I 6-Feb-2046/7-Feb-2046',
    "T'rumah 10-Feb-2046", "T'tzaveh 17-Feb-2046", 'Ki Tissa 24-Feb-2046', 'Vayakhel 3-Mar-2046', 'Rosh Chodesh Adar II 8-Mar-2046/9-Mar-2046',
    "P'kudei 10-Mar-2046", 'Vayikra 17-Mar-2046', 'Fast of Esther 21-Mar-2046'], at: 10 };
const TAZRIA: Row = { ...D, iso: '2027-04-10', label: 'Tazria', off: 0, cycle: 1,
  shown: [['Torah readings (Tazria)', 'Shabbat Triennial year 1', "Shabbat afternoon (M'tzora)", 'Weekday'], ['Haftarah readings (Tazria)', 'Haftarah']],
  around: LEV27, at: 4 };
const METZORA: Row = { ...D, iso: '2027-04-17', label: "M'tzora", off: 0, cycle: 1,
  shown: [["Torah readings (M'tzora)", 'Shabbat Triennial year 1', 'Shabbat afternoon (Acharei)', 'Weekday'],
    ["Haftarah readings (M'tzora)", 'Haftarah: Shabbat HaGadol', 'Haftarah: Regular']], around: LEV27, at: 5 };
// b198-10-picker.png (default range, year 3): Vayikra to Nasso 2026
const ACHKED: Row = { ...D, iso: '2026-04-25', label: "Acharei+K'doshim", off: 0, cycle: 3,
  shown: [["Torah readings (Acharei+K'doshim)", 'Shabbat Triennial year 3', 'Shabbat afternoon (Emor)', 'Weekday'],
    ["Haftarah readings (Acharei+K'doshim)", 'Haftarah: Ashkenazim', 'Haftarah: Sephardim and Italian']],
  around: ['Vayikra 21-Mar-2026', 'Tzav 28-Mar-2026', 'Pesach 2-Apr-2026 > 9-Apr-2026', "Sh'mini 11-Apr-2026", 'Rosh Chodesh Iyyar 17-Apr-2026/18-Apr-2026',
    "Tazria+M'tzora 18-Apr-2026", "Acharei+K'doshim 25-Apr-2026", 'Emor 2-May-2026', "B'har+B'chukotai 9-May-2026", "B'midbar 16-May-2026",
    'Rosh Chodesh Sivan 17-May-2026', 'Shavuot 22-May-2026/23-May-2026', 'Nasso 30-May-2026'], at: 6 };
const BHAR: Row = { ...D, iso: '2027-05-22', label: "B'har", off: 0, cycle: 1,
  shown: [["Torah readings (B'har)", 'Shabbat Triennial year 1', "Shabbat afternoon (B'chukotai)", 'Weekday'],
    ["Haftarah readings (B'har)", 'Haftarah: Most Ashkenazim and Sephardim', 'Haftarah: Chabad']], around: LEV27, at: 11 };
// b198-12-picker.png (default range): Shavuot to Tisha B'Av 2026
const PINCHAS: Row = { ...D, iso: '2026-07-04', label: 'Pinchas', off: 0, cycle: 0,
  shown: [['Torah readings (Pinchas)', 'Shabbat', 'Shabbat afternoon (Mattot)', 'Weekday'], ['Haftarah readings (Pinchas)', 'Haftarah: After 17th of Tammuz']],
  around: ['Shavuot 22-May-2026/23-May-2026', 'Nasso 30-May-2026', "B'ha'alotcha 6-Jun-2026", "Sh'lach 13-Jun-2026", 'Rosh Chodesh Tammuz 15-Jun-2026/16-Jun-2026',
    'Korach 20-Jun-2026', 'Chukkat+Balak 27-Jun-2026', 'Fast of Tammuz 2-Jul-2026', 'Pinchas 4-Jul-2026', 'Mattot+Masei 11-Jul-2026', 'Rosh Chodesh Av 15-Jul-2026',
    "D'varim 18-Jul-2026", "Tisha B'Av 23-Jul-2026"], at: 8 };
// b198-13-picker.png (In Israel, range -4 years, year 1): Balak to Shoftim 2022
const MATTOT: Row = { loc: 'israel', iso: '2022-07-23', label: 'Mattot', off: -4, cycle: 1,
  shown: [['Torah readings (Mattot)', 'Shabbat Triennial year 1', 'Shabbat afternoon (Masei)', 'Weekday'], ['Haftarah readings (Mattot)', 'Haftarah']],
  around: ['Balak 9-Jul-2022', 'Pinchas 16-Jul-2022', 'Fast of Tammuz 17-Jul-2022', 'Mattot 23-Jul-2022', 'Rosh Chodesh Av 29-Jul-2022', 'Masei 30-Jul-2022',
    "D'varim 6-Aug-2022", "Tisha B'Av 7-Aug-2022", "Va'etchanan 13-Aug-2022", 'Eikev 20-Aug-2022', "R'eh 27-Aug-2022", 'Rosh Chodesh Elul 27-Aug-2022/28-Aug-2022',
    'Shoftim 3-Sep-2022'], at: 3 };
// b198-14-picker.png (default range): Acharei+K'doshim to Fast of Tammuz 2026
const SHAVUOT: Row = { ...D, iso: '2026-05-22', label: 'Shavuot', off: 0, cycle: 0,
  shown: [['Torah readings (Shavuot)', 'Day 1', 'Day 2 (Shabbat)', 'Shabbat afternoon Day 2 (Nasso: Num 4:21-4:33)', 'Shabbat afternoon Day 2 (Nasso: Num 4:21-4:37)'],
    ['Haftarah readings (Shavuot)', 'Haftarah Day 1', 'Haftarah Day 2']],
  around: ["Acharei+K'doshim 25-Apr-2026", 'Emor 2-May-2026', "B'har+B'chukotai 9-May-2026", "B'midbar 16-May-2026", 'Rosh Chodesh Sivan 17-May-2026',
    'Shavuot 22-May-2026/23-May-2026', 'Nasso 30-May-2026', "B'ha'alotcha 6-Jun-2026", "Sh'lach 13-Jun-2026", 'Rosh Chodesh Tammuz 15-Jun-2026/16-Jun-2026',
    'Korach 20-Jun-2026', 'Chukkat+Balak 27-Jun-2026', 'Fast of Tammuz 2-Jul-2026'], at: 5 };
const VAYIKRA: Row = { ...D, iso: '2026-03-21', label: 'Vayikra', off: 0, cycle: 1,
  shown: [['Torah readings (Vayikra)', 'Shabbat Triennial year 1', 'Shabbat afternoon (Tzav)', 'Weekday'], ['Haftarah readings (Vayikra)', 'Haftarah']],
  around: EXO26, at: 5 };
const SHMINI: Row = { ...D, iso: '2026-04-11', label: "Sh'mini", off: 0, cycle: 1,
  shown: [["Torah readings (Sh'mini)", 'Shabbat Triennial year 1', 'Shabbat afternoon (Tazria)', 'Weekday'],
    ["Haftarah readings (Sh'mini)", 'Haftarah: Most Ashkenazim', 'Haftarah: Chabad and Sephardim']], around: EXO26, at: 8 };

/** the row's other lines (both groups) on the case's cycle, and for a "Shabbat..." line the row's first Torah line on each other
 *  cycle year (Annual "Shabbat..." against the Triennial years, a Triennial year against Annual and the other years) */
const isCycleLine = (text: string) => /^Shabbat( Triennial year \d)?$/.test(text);
const mk = (k: string, f: string, row: Row, text: string, type: 'Torah' | 'Haftarah', rs: string[],
  size: [number, number, number, string], more: Other[] = [], head?: string): Case => ({
  k, f, bytes: size[0], last: size[1], ends: size[2], sha: size[3], row, text, type,
  tabs: rs.map((r, i) => `${type === 'Torah' ? TORAH_K[i] : `R${i + 1}`}=${r}`),
  labels: type === 'Torah' ? SEVEN.slice(0, rs.length) : rs.map((_, i) => `Section ${i + 1}`), top: top(rs),
  details: [head ?? `${row.label}: ${text}`, type, RULE,
    ...rs.map((r, i) => (type === 'Torah' ? `${TORAH_D[i]}: ${r}` : `Reading section ${i + 1}: ${r}`))], neighbours: more });
const T1 = 'Shabbat Triennial year 1', T2 = 'Shabbat Triennial year 2', T3 = 'Shabbat Triennial year 3';
const CASES: Case[] = [
  mk('1-vayakhel-tri1', 'b198-1-vayakhel-triennial-1-2014-binder.txt', VAYAKHEL, T1, 'Torah',
    ['EXO35:1-35:3', 'EXO35:4-35:10', 'EXO35:11-35:20', 'EXO35:21-35:29', 'EXO35:30-35:35', 'EXO36:1-36:7', 'EXO36:8-36:19', 'EXO36:17-36:19'], [123667, 3165, 57, 'e0a723a41fca81a08e718e66d68c47b68fe4fdc685996e5a0e20972a63d55c8d']),
  mk('2-chukkat-tri3', 'b198-2-chukkat-triennial-3-2028-binder.txt', CHUKKAT, T3, 'Torah',
    ['NUM19:1-19:6', 'NUM19:7-19:9', 'NUM19:10-19:17', 'NUM19:18-19:22', 'NUM20:1-20:6', 'NUM20:7-20:13', 'NUM20:14-20:21', 'NUM20:18-20:21'], [107294, 2746, 47, '9a6c29ffe55acf3babcf5da09b1a6c954fad96e77b7bd14ee66356ae3fb13a5f']),
  mk('3-nitzavim', 'b198-3-nitzavim-2025-binder.txt', NITZAVIM, 'Shabbat', 'Torah',
    ['DEU29:9-29:11', 'DEU29:12-29:14', 'DEU29:15-29:28', 'DEU30:1-30:6', 'DEU30:7-30:10', 'DEU30:11-30:14', 'DEU30:15-30:20', 'DEU30:15-30:20'], [126867, 3263, 46, '18b4188ece0cd4c5596c5fbebcbce85f55a0d0eb15a1d247289cc096a882f5c4']),
  mk('4-vp-hachodesh-ashk', 'b198-4-vayakhel-pkudei-haftarah-hachodesh-most-ashk-binder.txt', VP, HACHODESH[0], 'Haftarah', ['EZE45:16-46:18'], [75797, 1982, 28, '73e21e14702fc8f024edf428c8d959aa68e68b1b7f2fed43a1f79078bdb73d29']),
  mk('5-bo-tri3', 'b198-5-bo-triennial-3-binder.txt', BO, T3, 'Torah',
    ['EXO12:29-12:32', 'EXO12:33-12:36', 'EXO12:37-12:42', 'EXO12:43-12:51', 'EXO13:1-13:4', 'EXO13:5-13:10', 'EXO13:11-13:16', 'EXO13:14-13:16'], [92587, 2373, 42, '22d7503e65ca45765bab036d9919745a8d4d10825337fccfabdef5ce0dde0850']),
  mk('6-mishpatim', 'b198-6-mishpatim-2027-binder.txt', MISHPATIM, 'Shabbat', 'Torah',
    ['EXO21:1-21:19', 'EXO21:20-22:3', 'EXO22:4-22:26', 'EXO22:27-23:5', 'EXO23:6-23:19', 'EXO23:20-23:25', 'EXO23:26-24:18', 'EXO24:16-24:18'], [222024, 5681, 121, '12bc906c204b4f6f937602e47e211c78f28eda4af4a9f75294d55a5c544b213b']),
  mk('7-pkudei-tri2', 'b198-7-pkudei-triennial-2-2046-binder.txt', PKUDEI, T2, 'Torah',
    ['EXO39:22-39:26', 'EXO39:27-39:32', 'EXO39:33-39:43', 'EXO40:1-40:8', 'EXO40:9-40:16', 'EXO40:17-40:27', 'EXO40:28-40:38', 'EXO40:34-40:38'], [119359, 3048, 65, '606436f74a3717e6f17f51b25d053c2671c853ff5284d77844f83d3ffa81d3c5']),
  mk('8-tazria-tri1', 'b198-8-tazria-triennial-1-2027-binder.txt', TAZRIA, T1, 'Torah',
    ['LEV12:1-12:4', 'LEV12:5-12:8', 'LEV13:1-13:5', 'LEV13:6-13:17', 'LEV13:18-13:23', 'LEV13:24-13:28', 'LEV13:29-13:39', 'LEV13:37-13:39'], [111561, 2876, 50, '494d0b012d1a8a248c2c7b170edc20118719b9a2d6493100aeb14f76c7550b0b']),
  mk('9-metzora-tri1', 'b198-9-mtzora-triennial-1-2027-binder.txt', METZORA, T1, 'Torah',
    ['LEV14:1-14:5', 'LEV14:6-14:9', 'LEV14:10-14:12', 'LEV14:13-14:15', 'LEV14:16-14:20', 'LEV14:21-14:25', 'LEV14:26-14:32', 'LEV14:30-14:32'], [83467, 2144, 35, '4857119d11757d1736875fd68a3c27e389959cc3c5451999ff6b469cc3af2f3d']),
  mk('10-acharei-kdoshim-tri3', 'b198-10-acharei-kdoshim-triennial-3-binder.txt', ACHKED, T3, 'Torah',
    ['LEV19:15-19:18', 'LEV19:19-19:22', 'LEV19:23-19:32', 'LEV19:33-19:37', 'LEV20:1-20:7', 'LEV20:8-20:22', 'LEV20:23-20:27', 'LEV20:25-20:27'], [114611, 2931, 53, '3677a7752bef3d502d343a7c0dfd7310a8b3d22180b2206d24791efbe73de15e']),
  mk('11-bhar-tri1', 'b198-11-bhar-triennial-1-2027-binder.txt', BHAR, T1, 'Torah',
    ['LEV25:1-25:3', 'LEV25:4-25:7', 'LEV25:8-25:13', 'LEV25:14-25:18', 'LEV25:19-25:24', 'LEV25:25-25:28', 'LEV25:29-25:38', 'LEV25:35-25:38'], [85371, 2205, 42, '44d60add2aab2a96b7edcd86d2a83ac56a7473add3ff49b856f10eba570bcd15']),
  mk('12-pinchas', 'b198-12-pinchas-binder.txt', PINCHAS, 'Shabbat', 'Torah',
    ['NUM25:10-26:4', 'NUM26:5-26:51', 'NUM26:52-27:5', 'NUM27:6-27:23', 'NUM28:1-28:15', 'NUM28:16-29:11', 'NUM29:12-30:1', 'NUM29:35-30:1'], [334831, 8574, 174, '929d0923a9b1748fdce1505af75adb728fe13e0db467d20455b16150989fd110']),
  mk('13-mattot-israel-tri1', 'b198-13-mattot-israel-triennial-1-2022-binder.txt', MATTOT, T1, 'Torah',
    ['NUM30:2-30:9', 'NUM30:10-30:13', 'NUM30:14-30:17', 'NUM31:1-31:12', 'NUM31:13-31:24', 'NUM31:25-31:41', 'NUM31:42-31:54', 'NUM31:51-31:54'], [150997, 3848, 74, '51ec2fc574ec5f561e3428e633abd7de605c4dbf12ef8933a17c89039306b5fa']),
  mk('14-shavuot-day2-shabbat', 'b198-14-shavuot-day2-shabbat-binder.txt', SHAVUOT, 'Day 2 (Shabbat)', 'Torah',
    ['DEU14:22-14:29', 'DEU15:1-15:18', 'DEU15:19-15:23', 'DEU16:1-16:3', 'DEU16:4-16:8', 'DEU16:9-16:12', 'DEU16:13-16:17', 'NUM28:26-28:31'], [136301, 3516, 54, 'e2b165999acc210e898cca0d046aded3bf86da119bad00cc48e53c52ab90a37a']),
  mk('15-mishpatim-tri1', 'b198-15-mishpatim-triennial-1-2027-binder.txt', MISHPATIM1, T1, 'Torah',
    ['EXO21:1-21:6', 'EXO21:7-21:11', 'EXO21:12-21:19', 'EXO21:20-21:27', 'EXO21:28-21:32', 'EXO21:33-21:36', 'EXO21:37-22:3', 'EXO21:37-22:3'], [75750, 1960, 44, 'd8d60061fc9d6d4e7c842212013b3dc01f549a8c5971882300e5159581074bbe']),
  mk('16-vayikra-tri1', 'b198-16-vayikra-triennial-1-binder.txt', VAYIKRA, T1, 'Torah',
    ['LEV1:1-1:4', 'LEV1:5-1:9', 'LEV1:10-1:13', 'LEV1:14-1:17', 'LEV2:1-2:6', 'LEV2:7-2:13', 'LEV2:14-2:16', 'LEV2:14-2:16'], [75406, 1929, 36, '279e6219ce93725df3a2f10f460f13818fca9bb0ed60563a57a4d9bf0fff3d91']),
  mk('17-shmini-tri1', 'b198-17-shmini-triennial-1-binder.txt', SHMINI, T1, 'Torah',
    ['LEV9:1-9:6', 'LEV9:7-9:10', 'LEV9:11-9:16', 'LEV9:17-9:23', 'LEV9:24-10:3', 'LEV10:4-10:7', 'LEV10:8-10:11', 'LEV10:8-10:11'], [84537, 2167, 39, '11b0d5859a6b3afe99cec34beecac50aa06b79083469a17f4acb1ef97de802c6']),
];
const ROWS = [VAYAKHEL, CHUKKAT, NITZAVIM, VP, BO, MISHPATIM, MISHPATIM1, PKUDEI, TAZRIA, METZORA, ACHKED, BHAR, PINCHAS, MATTOT, SHAVUOT, VAYIKRA, SHMINI];
/** neighbour lines that sing the captured string too (pinned equal, not red): Vayakhel's "Shabbat Triennial year 3" (a leap year:
 *  Vayakhel read alone) opens the same eight ranges as year 1 (EXO35:1-36:19) in the catalogue, so it sings b198-1 byte for byte */
/** Likewise (the catalogue gives these rows one reading for several cycle years): Chukkat 2028 years 1 and 2 (= year 3), P'kudei
 *  2046 year 3 (= year 2), M'tzora 2027 year 2 (= year 1). Found by the red check below, which pins every equal neighbour here. */
const SAME: [string, Other][] = [['1-vayakhel-tri1', { text: 'Shabbat Triennial year 3', cycle: 3 }],
  ['2-chukkat-tri3', { text: 'Shabbat Triennial year 1', cycle: 1 }], ['2-chukkat-tri3', { text: 'Shabbat Triennial year 2', cycle: 2 }],
  ['7-pkudei-tri2', { text: 'Shabbat Triennial year 3', cycle: 3 }], ['9-metzora-tri1', { text: 'Shabbat Triennial year 2', cycle: 2 }]];
const TITLE = 'b198: phase 3, seventeen readings whole in Binder (Triennial years, Annual Nitzavim, Mishpatim, Pinchas, Shavuot day 2, HaChodesh)';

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
}, 1800000);
