// THE b214 GATE (reference batch 214, 2026-12-22/23: tt-handoff/shots/b214/README.txt, SHA256SUMS verified (210 files); copies in
// tests/fixtures/golden/b214-*). The nineteenth batch of phase 3 of the verify plan (docs/verify-plan.md): readings played whole in
// "Ashkenazic - Binder", set in What you hear on the Torah list for items 1-7 and on the Haftarah list for items 8-17 (*-style.png:
// all eighteen melody boxes pixel-identical). TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab
// ticked, toolbar Play from the first tab's w1 to the end, one speak call each (.times: one line each; the reference does not wait real
// time after Play), All Readings, Diaspora but item 6 (In Israel, the radio set in its picker shot).
// CAPTURE DAY 2026-12-22, pinned, not the clock: the default range 2-Dec.-2025..11-Jan.-2028 (the same In Israel), items 2, 8 and 9
// at +1 year 26-Dec.-2026..3-Feb.-2029 (range-b214-N.png = range-ref-*-22dec.png, AE 0). Items 15, 16, 17 and 1r ran after 23:40 UTC
// with the app's clock set back to 22-Dec-2026 22:00 UTC (a fake clock for Wine only), keeping the 22-Dec ranges. Each item is
// opened from the picker row and line *-picker.png shows (rowOptions, Details = our tabs, *-top.png = the tab row).
//    1  Yom Kippur 21-Sep-2026 "Minchah-Standard Melody (Alt. Mishk. Hanefesh)" (Gen 50:14-26 in three)     39,045 B  marks 0..1014
//       A KNOWN DIFFERENCE, DELIBERATE (b143 item 7's line, bead tt-w8ej; this gate tt-0o1w; docs/EXCEPTIONS.md E44): sedrot.xml
//       writes its Sheini LEVI="GEN50:18-GEN50:21", the only range end in the file with a book code. The original runs that Sheini
//       to 50:26 and so sings 50:22-26 twice; ours reads it as 50:18-21 and sings the reading once (0..729, 27,977 B). Byte gate:
//       our engine on the line as the original reads it (LEVI 50:18-50:26) is the golden byte for byte; our own call is pinned.
//    2  Sh'mini Atzeret 12-Oct-2028 (+1 year) "Weekday - Diaspora - Most communities (RA opt 2)"             136,174 B  marks 0..3510
//    3  Simchat Torah 4-Oct-2026 "Some Sephardim" (Deu 33-34, Gen 1:1-2:3, Num 29:35-30:1)                  160,360 B  marks 0..4091
//    4  Chanukah 15-Dec-2025 "Day 1 Weekday" (Num 7:1-17)                                                    34,733 B  marks 0..903
//    5  Purim 3-Mar-2026 "Purim" (Exo 17:8-16)                                                               18,157 B  marks 0..474
//    6  Pesach 2-Apr-2026, In Israel, "Israel - Intermed. Day 1" (Lev 22:26-23:44, Num 28:19-25)            119,673 B  marks 0..3064
//    7  Tisha B'Av 23-Jul-2026 "Tisha B'Av - Shacharit" (Deu 4:25-40)                                         45,875 B  marks 0..1196
//    8  B'reisheet 14-Oct-2028 (+1 year) "Haftarah: Most Ashkenazim" (Isa 42:5-43:10)                          62,488 B  marks 0..1620
//    9  the same row, "Haftarah: Sephardim, Chabad and Frankfurt a.M." (Isa 42:5-21)                           31,075 B  marks 0..812
//   10  Lech L'cha 24-Oct-2026 "Haftarah" (Isa 40:27-41:16)                                                    38,838 B  marks 0..1013
//   11  Vayeira 31-Oct-2026 "Haftarah: Most Ashkenazim" (2Ki 4:1-37)                                           88,576 B  marks 0..2288
//   12  the same row, "Haftarah: Sephardim and Frankfurt a.M." (2Ki 4:1-23)                                    52,896 B  marks 0..1383
//   13  Tol'dot 14-Nov-2026 "Haftarah" (Mal 1:1-2:7)                                                           56,416 B  marks 0..1471
//   14  Vayishlach 6-Dec-2025 "Haftarah: (Obadiah 1:1-1:21)"                                                   45,363 B  marks 0..1189
//   15  the same row, "Haftarah: (Hosea 11:7-12:12-some Ashkenazim)"                                           30,968 B  marks 0..808
//   16  Vayeishev 13-Dec-2025 "Haftarah" (Amo 2:6-3:8)                                                         38,440 B  marks 0..1005
//   17  Mikeitz 20-Dec-2025 "Haftarah" (1Ki 3:15-4:1)                                                          37,549 B  marks 0..985
// Results: docs/OBSERVED.md "reference batch 214".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseRange } from '../../src/core/catalog/range';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType, typeLabel } from '../../src/core/melody/styles';
import { auxType, melodyRowTypes } from '../../src/core/melody/auxMelody';
import { absFromIso } from '../../src/core/calendar/hebrew';
import { detailsText, pickerRows, pickerRange, rangeLabel, rowOptions, openTarget, type Cycle } from '../../src/core/calendar/picker';
import type { Locale } from '../../src/core/calendar/parsha';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { rangeLabel as tabLabel } from '../../src/ui/AliyahTabs';
import { CONTINUES_EARLIER, tabHeading } from '../../src/ui/layout';
import { DEFAULT_PREFS, resolveSelection } from '../../src/ui/store';
import { playSpan, readerChant } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const SEDROT_XML = readData('encodings/sedrot.xml');
const sedrot = parseSedrot(SEDROT_XML);
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const BINDER = 'Ashkenazic - Binder', CM = 'Ashkenazic - Common Melody', SPIRO = 'Ashkenazic - Spiro';

/** A picker shot: the row (its location and the cycle dropdown as set), its groups (in full; the shot cuts a long line or list
 *  short), the left list's rows (`around`, the row at `at`; book headers left out) and the range offset the pick was made in. */
type Row = { iso: string; label: string; off: number; loc: Locale; cycle: Cycle; shown: string[][]; around: string[]; at: number };
/** A line to sing instead: of the same row (on another cycle year), or of another row. */
type Other = { text: string; cycle?: Cycle; iso?: string; label?: string };
type Kind = 'Torah' | 'Haftarah';
type Case = { k: string; f: string; bytes: number; last: number; ends: number; sha: string; row: Row; text: string; type: Kind;
  tabs: string[]; labels: string[]; top: string[]; details: string[]; neighbours: Other[] };

function rowOf(row: { iso: string; label: string; loc: Locale }, cycle: Cycle, cat = sedrot) {
  const c = absFromIso(row.iso);
  const r = pickerRows(c - 1200, c + 400, row.loc, 'all').find((x) => x.label === row.label && x.abs === c);
  if (!r) throw new Error(`no ${row.label} row on ${row.iso} (${row.loc})`);
  const reading = cat.find((x) => x.name === r.reading)!;
  return { reading, groups: rowOptions(r, reading, row.loc, { cycle, annualMaftir: false }).groups };
}
function itemOf(row: Row, text: string, cycle: Cycle, cat = sedrot) {
  const r = rowOf(row, cycle, cat), it = r.groups.flatMap((g) => g.items).find((i) => i.label === text);
  if (!it) throw new Error(`no line ${text} (${row.label} cycle ${cycle})`);
  return { reading: r.reading, it };
}
function line(row: Row, text: string, cycle: Cycle, cat = sedrot): SedrotOption {
  const { reading, it } = itemOf(row, text, cycle, cat);
  const s = resolveSelection(cat, openTarget(reading, it)!);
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
const byMark = (s: string) => new Map(splitMarks(s).marks.map((m) => [markNo(m), m] as const));
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
const verseEnds = (s: string) => (s.match(/\.\]/g) ?? []).length;
/** the verses a range holds, counted in the text (readings.jsonl) */
const versesIn = (raw: string) => {
  const { book, from, to } = parseRange(raw);
  let n = 0;
  for (let ch = from.ch; ch <= to.ch; ch++) n += db.chapterVerses(book, ch).filter((r) => (ch > from.ch || r.verse >= from.v) && (ch < to.ch || r.verse <= to.v)).length;
  return n;
};

/** CAPTURE DAY (pinned, not the clock) and the ranges of that day the items were picked in ([offset, location, label]) */
const DAY = '2026-12-22';
const RANGES: [number, Locale, string][] = [[0, 'diaspora', '2-Dec.-2025..11-Jan.-2028'], [0, 'israel', '2-Dec.-2025..11-Jan.-2028'],
  [1, 'diaspora', '26-Dec.-2026..3-Feb.-2029']];
const RULE = '---------------------';
const TORAH_D: Record<string, string> = { KOHEN: 'Kohen', LEVI: 'Levi', SHLISHI: 'Shlishi', REVII: 'Revii', CHAMISHI: 'Chamishi',
  CHATANHATORAH: 'Chatan HaTorah', CHATANBEREISHEETBARA: 'Chatan Bereisheet Bara', MAFTIR: 'Maftir' };
const TORAH_L: Record<string, string> = { KOHEN: 'Rishon', LEVI: 'Sheini', SHLISHI: 'Shlishi', REVII: "R'vi'i", CHAMISHI: 'Chamishi',
  CHATANHATORAH: 'Chatan HaTorah', CHATANBEREISHEETBARA: 'Chatan Bereisheet Bara', MAFTIR: 'Maftir' };
const BOOK: Record<string, string> = { GEN: 'Gen', EXO: 'Exo', LEV: 'Lev', NUM: 'Num', DEU: 'Deu', ISA: 'Isa', '2KI': '2Ki', '1KI': '1Ki',
  MAL: 'Mal', OBA: 'Oba', HOS: 'Hos', AMO: 'Amo' };
/** the tab row's ranges as the *-top.png shots show them ("Deu. 33:1-33:7", "1Ki. 3:15-4:1") */
const top = (rs: string[]) => rs.map((r) => { const [a, b] = r.slice(3).split('-'); return `${BOOK[r.slice(0, 3)]}. ${a}-${b}`; });

const D = 'diaspora' as Locale;
// b214-1/3-picker.png: Shoftim to Simchat Torah 2026 (the B'reisheet/Genesis header cut at the foot)
const SEP26 = ['Shoftim 15-Aug-2026', 'Ki Teitzei 22-Aug-2026', 'Ki Tavo 29-Aug-2026', 'Nitzavim+Vayeilech 5-Sep-2026',
  'Rosh Hashanah 12-Sep-2026/13-Sep-2026', 'Fast of Gedalia 14-Sep-2026', "Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026',
  "V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026", 'Sukkot 26-Sep-2026 > 1-Oct-2026', 'Hoshana Rabbah 2-Oct-2026', "Sh'mini Atzeret 3-Oct-2026",
  'Simchat Torah 4-Oct-2026'];
// b214-2/8/9-picker.png (+1 year): Yom Kippur to Rosh Chodesh Kislev 2028 (the B'reisheet/Genesis header left out)
const OCT28 = ['Yom Kippur 30-Sep-2028', 'Sukkot 5-Oct-2028 > 10-Oct-2028', 'Hoshana Rabbah 11-Oct-2028', "Sh'mini Atzeret 12-Oct-2028",
  'Simchat Torah 13-Oct-2028', "B'reisheet 14-Oct-2028", 'Rosh Chodesh Heshvan 20-Oct-2028/21-Oct-2028', 'Noach 21-Oct-2028', "Lech L'cha 28-Oct-2028",
  'Vayeira 4-Nov-2028', 'Chayei Sarah 11-Nov-2028', "Tol'dot 18-Nov-2028", 'Rosh Chodesh Kislev 19-Nov-2028'];
// b214-4/14/15/16/17-picker.png: Vayishlach 2025 to Yitro 2026 (the Sh'mot/Exodus header left out)
const DEC25 = ['Vayishlach 6-Dec-2025', 'Vayeishev 13-Dec-2025', 'Chanukah 15-Dec-2025 > 22-Dec-2025', 'Mikeitz 20-Dec-2025', 'Vayigash 27-Dec-2025',
  'Fast of Tevet 30-Dec-2025', 'Vaychi 3-Jan-2026', "Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026", 'Rosh Chodesh Shevat 19-Jan-2026', 'Bo 24-Jan-2026',
  "B'shalach 31-Jan-2026", 'Yitro 7-Feb-2026'];
// b214-5-picker.png: Fast of Esther to Emor 2026 (the Vayikra/Leviticus header left out)
const MAR26 = ['Fast of Esther 2-Mar-2026', 'Purim 3-Mar-2026', 'Ki Tissa 7-Mar-2026', "Vayakhel+P'kudei 14-Mar-2026", 'Rosh Chodesh Nisan 19-Mar-2026',
  'Vayikra 21-Mar-2026', 'Tzav 28-Mar-2026', 'Pesach 2-Apr-2026 > 9-Apr-2026', "Sh'mini 11-Apr-2026", 'Rosh Chodesh Iyyar 17-Apr-2026/18-Apr-2026',
  "Tazria+M'tzora 18-Apr-2026", "Acharei+K'doshim 25-Apr-2026", 'Emor 2-May-2026'];
// b214-6-picker.png, In Israel: Vayikra to Nasso 2026 (Pesach to 8-Apr; Shavuot one day; the B'midbar/Numbers header left out)
const APR26_IL = ['Vayikra 21-Mar-2026', 'Tzav 28-Mar-2026', 'Pesach 2-Apr-2026 > 8-Apr-2026', "Sh'mini 11-Apr-2026",
  'Rosh Chodesh Iyyar 17-Apr-2026/18-Apr-2026', "Tazria+M'tzora 18-Apr-2026", "Acharei+K'doshim 25-Apr-2026", 'Emor 2-May-2026',
  "B'har+B'chukotai 9-May-2026", "B'midbar 16-May-2026", 'Rosh Chodesh Sivan 17-May-2026', 'Shavuot 22-May-2026', 'Nasso 23-May-2026'];
// b214-7-picker.png: D'varim to Yom Kippur 2026
const JUL26 = ["D'varim 18-Jul-2026", "Tisha B'Av 23-Jul-2026", "Va'etchanan 25-Jul-2026", 'Eikev 1-Aug-2026', "R'eh 8-Aug-2026",
  'Rosh Chodesh Elul 13-Aug-2026/14-Aug-2026', 'Shoftim 15-Aug-2026', 'Ki Teitzei 22-Aug-2026', 'Ki Tavo 29-Aug-2026',
  'Nitzavim+Vayeilech 5-Sep-2026', 'Rosh Hashanah 12-Sep-2026/13-Sep-2026', 'Fast of Gedalia 14-Sep-2026', "Ha'azinu 19-Sep-2026",
  'Yom Kippur 21-Sep-2026'];
// b214-10..13-picker.png: Simchat Torah to Chanukah 2026 (the B'reisheet/Genesis header left out)
const OCT26 = ['Simchat Torah 4-Oct-2026', "B'reisheet 10-Oct-2026", 'Rosh Chodesh Heshvan 11-Oct-2026/12-Oct-2026', 'Noach 17-Oct-2026',
  "Lech L'cha 24-Oct-2026", 'Vayeira 31-Oct-2026', 'Chayei Sarah 7-Nov-2026', 'Rosh Chodesh Kislev 10-Nov-2026/11-Nov-2026', "Tol'dot 14-Nov-2026",
  'Vayeitzei 21-Nov-2026', 'Vayishlach 28-Nov-2026', 'Vayeishev 5-Dec-2026', 'Chanukah 5-Dec-2026 > 12-Dec-2026'];
const LISTS: [string[], number, Locale][] = [[SEP26, 0, D], [OCT28, 1, D], [DEC25, 0, D], [MAR26, 0, D], [APR26_IL, 0, 'israel'], [JUL26, 0, D], [OCT26, 0, D]];

const row = (iso: string, label: string, off: number, loc: Locale, shown: string[][], around: string[], at: number): Row =>
  ({ iso, label, off, loc, cycle: 0, shown, around, at });
/** a Shabbat row as its picker shot shows it: the Torah lines and the haftarot */
const shab = (iso: string, label: string, off: number, torah: string[], haf: string[], around: string[], at: number): Row =>
  row(iso, label, off, D, [[`Torah readings (${label})`, ...torah], [`Haftarah readings (${label})`, ...haf]], around, at);
const tor = (after: string, first = 'Shabbat') => [first, `Shabbat afternoon (${after})`, 'Weekday'];
const H = ['Haftarah'];
// the holiday rows (b214-1..7-picker.png; Yom Kippur's, Chanukah's and Pesach's lists scroll in the shot: in full here)
const ALT_MISHK = 'Minchah-Standard Melody (Alt. Mishk. Hanefesh)';
const YK = row('2026-09-21', 'Yom Kippur', 0, D, [['Torah readings (Yom Kippur)', 'Shacharit-Holiday Melody', 'Shacharit-Standard Melody',
  'Shacharit-Some Sephardim-Standard Melody', 'Shacharit Reform Alt.-Holiday Melody', 'Shacharit Reform  Alt.-Standard Melody',
  'Minchah-Standard Melody (Many Congregations)', 'Minchah-Standard Melody - Some Sephardim', 'Minchah-Holiday Melody (Some Congregations)',
  'Minchah-Standard Melody (Alt. Harlow Machzor and Lev Shalem)', 'Minchah-Standard Melody (Alt. Machzor Hadash)',
  'Minchah-Standard Melody (Mishk. Hanefesh)', ALT_MISHK, 'Minchah (Alt. Gates of Rep. Std Melody)', 'Minchah (Alt. Gates of Rep. Holiday Melody)'],
['Haftarah readings (Yom Kippur)', 'Haftarah: Shacharit', 'Haftarah: Shacharit - Alternate', 'Haftarah: Minchah (Jonah)']], SEP26, 7);
const SHMINI28 = row('2028-10-12', "Sh'mini Atzeret", 1, D, [["Torah readings (Sh'mini Atzeret)", 'Weekday - Diaspora - Most communities (RA opt 2)',
  'Weekday - Diaspora (RA opt 1)'], ["Haftarah readings (Sh'mini Atzeret)", "Haftarah: Haftarat Sh'mini Atzeret-Diaspora: Most Ashkenazim",
  "Haftarah: Haftarat Sh'mini Atzeret-Diaspora: Sephardim and Chabad"]], OCT28, 3);
const SIMCHAT = row('2026-10-04', 'Simchat Torah', 0, D, [['Torah readings (Simchat Torah)', 'Ashkenazim and some Sephardim', 'Some Sephardim'],
  ['Haftarah readings (Simchat Torah)', 'Haftarah: Haftarat Simchat Torah: Most Ashkenazim and Chabad', 'Haftarah: Haftarat Simchat Torah: Sephardim']], SEP26, 12);
const CHANUKAH = row('2025-12-15', 'Chanukah', 0, D, [['Torah readings (Chanukah)', 'Day 1 Weekday', 'Day 2 Weekday - Ashkenazim', 'Day 2 Weekday - Sephardim',
  'Day 3 Weekday - Ashkenazim', 'Day 3 Weekday - Sephardim', 'Day 4 Weekday - Ashkenazim', 'Day 4 Weekday - Sephardim', 'Day 5 Weekday - Ashkenazim',
  'Day 5 Weekday - Sephardim', 'Day 6 (Shabbat Mikeitz+Rosh Chodesh)', 'Day 7 Weekday - Rosh Chodesh', 'Day 8 Weekday - Ashkenazim', 'Day 8 Weekday - Sephardim'],
['Haftarah readings (Chanukah)', 'Haftarah: Shabbat Chanukah+Rosh Chodesh+Erev Rosh Chodesh']], DEC25, 2);
const PURIM = row('2026-03-03', 'Purim', 0, D, [['Torah readings (Purim)', 'Purim'], ['Megillah readings (Purim)', 'Megillat Esther']], MAR26, 1);
const PESACH_IL = row('2026-04-02', 'Pesach', 0, 'israel', [['Torah readings (Pesach)', 'Israel - Day 1 (Weekday)', 'Israel - Intermed. Day 1',
  'Israel - Intermed. Day 2 (on Shabbat)', 'Israel - Intermed. Day 3 (on Sunday)', 'Israel - Intermed. Day 4 (on Monday)', 'Israel - Intermed. Day 5',
  'Israel - Day 7 (Weekday)', "Shabbat afternoon (Sh'mini)"], ['Haftarah readings (Pesach)', 'Haftarah: Pesach Day 1', 'Haftarah: Pesach Day 2',
  'Haftarah: Pesach Shabbat Chol HaMoed (Most congregations)', 'Haftarah: Pesach Shabbat Chol HaMoed (Some - EZE36:37-37:14) ',
  'Haftarah: Pesach Shabbat Chol HaMoed (Some - EZE37:1-37:17) ', 'Haftarah: Pesach Shabbat Chol HaMoed (Some - EZE36:37-37:17) ',
  'Haftarah: Pesach Day 7 - Israel'], ['Megillah readings (Pesach)', 'Shir HaShirim']], APR26_IL, 2);
const TISHA = row('2026-07-23', "Tisha B'Av", 0, D, [["Torah readings (Tisha B'Av)", "Tisha B'Av - Shacharit", "Tisha B'Av - Minchah"],
  ["Haftarah readings (Tisha B'Av)", "Haftarah: Haftarat Tisha B'Av-Shacharit-Standard Melody", "Haftarah: Haftarat Tisha B'Av-Shacharit-Eichah Melody",
    "Haftarah: Haftarat Tisha B'Av-Minchah-Ashkenazim", "Haftarah: Haftarat Tisha B'Av-Minchah-Sephardim"], ["Megillah readings (Tisha B'Av)", 'Eichah/Lamentations']], JUL26, 1);
// the haftarah rows (b214-8..17-picker.png)
const BREISHEET28 = shab('2028-10-14', "B'reisheet", 1, ['Shabbat', 'Shabbat - Shishi at v5:1', 'Shabbat afternoon (Noach)', 'Weekday'],
  ['Haftarah: Most Ashkenazim', 'Haftarah: Sephardim, Chabad and Frankfurt a.M.'], OCT28, 5);
const LECHLCHA = shab('2026-10-24', "Lech L'cha", 0, tor('Vayeira'), H, OCT26, 4);
const VAYEIRA = shab('2026-10-31', 'Vayeira', 0, tor('Chayei Sarah'), ['Haftarah: Most Ashkenazim', 'Haftarah: Sephardim and Frankfurt a.M.'], OCT26, 5);
const TOLDOT = shab('2026-11-14', "Tol'dot", 0, tor('Vayeitzei'), H, OCT26, 8);
const VAYISHLACH = shab('2025-12-06', 'Vayishlach', 0, tor('Vayeishev'), ['Haftarah: (Obadiah 1:1-1:21)', 'Haftarah: (Hosea 11:7-12:12-some Ashkenazim)'], DEC25, 0);
const VAYEISHEV = shab('2025-12-13', 'Vayeishev', 0, tor('Mikeitz'), H, DEC25, 1);
const MIKEITZ = shab('2025-12-20', 'Mikeitz', 0, tor('Vayigash', "Shabbat Mikeitz+Rosh Chodesh (Shvi'i:Rosh Chodesh) Day 6"), H, DEC25, 3);

/** a case: `tabs` as KEY=RANGE (a haftarah's sections R1..); Details print a holiday's title without the row name when the
 *  line is the title ("Purim", "Tisha B'Av - Shacharit") as the picker shots show */
const mk = (k: string, f: string, r: Row, text: string, type: Kind, tabs: string[], size: [number, number, number, string], head = `${r.label}: ${text}`): Case => {
  const rs = tabs.map((t) => t.split('=')[1]), keys = tabs.map((t) => t.split('=')[0]);
  return { k, f, bytes: size[0], last: size[1], ends: size[2], sha: size[3], row: r, text, type, tabs,
    labels: type === 'Torah' ? keys.map((x) => TORAH_L[x]) : rs.map((_, i) => `Section ${i + 1}`), top: top(rs),
    details: [head, type, RULE, ...rs.map((x, i) => (type === 'Torah' ? `${TORAH_D[keys[i]]}: ${x}` : `Reading section ${i + 1}: ${x}`))], neighbours: [] };
};
const CASES: Case[] = [
  mk('2-shmini-atzeret-ra2-2028', 'b214-2-shmini-atzeret-weekday-diaspora-ra-opt2-2028-binder.txt', SHMINI28, 'Weekday - Diaspora - Most communities (RA opt 2)', 'Torah',
    ['KOHEN=DEU14:22-15:23', 'LEVI=DEU16:1-16:3', 'SHLISHI=DEU16:4-16:8', 'REVII=DEU16:9-16:12', 'CHAMISHI=DEU16:13-16:17', 'MAFTIR=NUM29:35-30:1'],
    [136174, 3510, 54, '89203e491d2a11426c25e42616339172bab1fc9149cacc89d029c2aceb2c4741']),
  mk('3-simchat-torah-some-seph', 'b214-3-simchat-torah-some-sephardim-binder.txt', SIMCHAT, 'Some Sephardim', 'Torah',
    ['KOHEN=DEU33:1-33:7', 'LEVI=DEU33:8-33:12', 'SHLISHI=DEU33:13-33:17', 'REVII=DEU33:18-33:23', 'CHAMISHI=DEU33:24-33:26', 'CHATANHATORAH=DEU33:27-34:12',
      'CHATANBEREISHEETBARA=GEN1:1-2:3', 'MAFTIR=NUM29:35-30:1'], [160360, 4091, 81, 'fe711f13d3995538f57876711f5400005aa56234bb64cbfb2aeb8fdf97f40580']),
  mk('4-chanukah-day1', 'b214-4-chanukah-day1-weekday-binder.txt', CHANUKAH, 'Day 1 Weekday', 'Torah',
    ['KOHEN=NUM7:1-7:11', 'LEVI=NUM7:12-7:14', 'SHLISHI=NUM7:15-7:17'], [34733, 903, 17, '52bcee6504b438b02befff780af8d1f804274a1d0fe0d070eef0ecf8f30128db']),
  mk('5-purim', 'b214-5-purim-binder.txt', PURIM, 'Purim', 'Torah',
    ['KOHEN=EXO17:8-17:10', 'LEVI=EXO17:11-17:13', 'SHLISHI=EXO17:14-17:16'], [18157, 474, 9, 'e0ad502f236334b1950881e7fd6ffc685c61643cb287cd252806c010a35077f3'], 'Purim'),
  mk('6-pesach-il-intermed1', 'b214-6-pesach-israel-intermed-day1-binder.txt', PESACH_IL, 'Israel - Intermed. Day 1', 'Torah',
    ['KOHEN=LEV22:26-23:8', 'LEVI=LEV23:9-23:14', 'SHLISHI=LEV23:15-23:44', 'MAFTIR=NUM28:19-28:25'], [119673, 3064, 59, '96bce3d83b7ae159bd14e856fd36fb75dfb56db884de1ce9656db7cd352acc52']),
  mk('7-tisha-bav-shacharit', 'b214-7-tisha-bav-shacharit-binder.txt', TISHA, "Tisha B'Av - Shacharit", 'Torah',
    ['KOHEN=DEU4:25-4:29', 'LEVI=DEU4:30-4:35', 'SHLISHI=DEU4:36-4:40'], [45875, 1196, 16, 'da224ee2ef908c4450bafea3534df72e8250154ce079e0c327ac1b039891faa6'], "Tisha B'Av - Shacharit"),
  mk('8-breisheet-haf-most-ashk-2028', 'b214-8-breisheet-haftarah-most-ashkenazim-2028-binder.txt', BREISHEET28, 'Haftarah: Most Ashkenazim', 'Haftarah',
    ['R1=ISA42:5-43:10'], [62488, 1620, 31, 'f5f3209ce5aeee3aee1a6cad486742608cf0a350ce897cea9908fbfac4b9c6f0']),
  mk('9-breisheet-haf-seph-2028', 'b214-9-breisheet-haftarah-sephardim-chabad-frankfurt-2028-binder.txt', BREISHEET28, 'Haftarah: Sephardim, Chabad and Frankfurt a.M.', 'Haftarah',
    ['R1=ISA42:5-42:21'], [31075, 812, 17, 'a40e44609d98e81206e14a57f95768521fed266ef460cf5f63b2006336f2a22a']),
  mk('10-lech-lcha-haf', 'b214-10-lech-lcha-haftarah-binder.txt', LECHLCHA, 'Haftarah', 'Haftarah',
    ['R1=ISA40:27-41:16'], [38838, 1013, 21, '3f790835b58cb76cc52a08c3f59bbb25c3bbe0cb2644d5a8b663f6446b14bcca']),
  mk('11-vayeira-haf-most-ashk', 'b214-11-vayeira-haftarah-most-ashkenazim-binder.txt', VAYEIRA, 'Haftarah: Most Ashkenazim', 'Haftarah',
    ['R1=2KI4:1-4:37'], [88576, 2288, 37, '37eb5f0cb373ce3f9d38daa61c606176274ba24b1538845b3b94770b97f68096']),
  mk('12-vayeira-haf-seph', 'b214-12-vayeira-haftarah-sephardim-frankfurt-binder.txt', VAYEIRA, 'Haftarah: Sephardim and Frankfurt a.M.', 'Haftarah',
    ['R1=2KI4:1-4:23'], [52896, 1383, 23, 'b3412cc79af1ef30b7e027a08f6cd095e70ec3e09fd4d16246251f9da9c1d7bc']),
  mk('13-toldot-haf', 'b214-13-toldot-haftarah-binder.txt', TOLDOT, 'Haftarah', 'Haftarah',
    ['R1=MAL1:1-2:7'], [56416, 1471, 21, '5ee2a2da4ae8d9d886b4cbd6cc9a20bc351f3fdcadf51c0e3e4f07bb74060b36']),
  mk('14-vayishlach-haf-obadiah', 'b214-14-vayishlach-haftarah-obadiah-binder.txt', VAYISHLACH, 'Haftarah: (Obadiah 1:1-1:21)', 'Haftarah',
    ['R1=OBA1:1-1:21'], [45363, 1189, 21, '02a8c0f6c2b309d7120087628ba4321fb2082f22eaca00cc54b9970f7317c778']),
  mk('15-vayishlach-haf-hosea', 'b214-15-vayishlach-haftarah-hosea-some-ashkenazim-binder.txt', VAYISHLACH, 'Haftarah: (Hosea 11:7-12:12-some Ashkenazim)', 'Haftarah',
    ['R1=HOS11:7-12:12'], [30968, 808, 17, 'b47d0d7b30493b19b658f59b4434e3e732a2c1202665553577a59c2f608e9738']),
  mk('16-vayeishev-haf', 'b214-16-vayeishev-haftarah-binder.txt', VAYEISHEV, 'Haftarah', 'Haftarah',
    ['R1=AMO2:6-3:8'], [38440, 1005, 19, '293895d38604bac1967fd1fa864f93fed47f6bbce3aa4bf59c102e971b62a150']),
  mk('17-mikeitz-haf', 'b214-17-mikeitz-haftarah-binder.txt', MIKEITZ, 'Haftarah', 'Haftarah',
    ['R1=1KI3:15-4:1'], [37549, 985, 15, 'b222e259e3f212b0b08a591a1eed54f5db9e35c02385085e60b531fc6b0ef7cb']),
];
const ROWS = [YK, ...CASES.map((c) => c.row)];
/** neighbour lines that sing the captured string too (pinned equal, not red); found by the red check below, which pins every
 *  equal neighbour here */
const SAME: [string, Other][] = [];
const SAME_N = 0;
const TITLE = "b214: phase 3, sixteen readings whole in Binder (six holiday Torah lines, ten haftarot of Genesis)";

// ---- the shared body (speak-b212's, with the reading type per case) ----
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => line(c.row, c.text, c.row.cycle);
const otherOf = (c: Case, n: Other) => line(n.iso ? { ...c.row, iso: n.iso, label: n.label ?? c.row.label } : c.row, n.text, n.cycle ?? c.row.cycle);
const rangeOn = (o: number, loc: Locale = 'diaspora', day = DAY) => pickerRange(absFromIso(day), o, loc);
const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const rowsIn = (o: number, loc: Locale) => { const r = rangeOn(o, loc); return pickerRows(r.from, r.to, loc, 'all').map((x) => `${x.label} ${x.dates}`); };
const groupsOf = (r: Row, cy: Cycle = r.cycle) => rowOf(r, cy).groups.map((g) => [g.title, ...g.items.map((i) => i.label)]);
const isSame = (k: string, n: Other) => SAME.some(([k2, n2]) => k2 === k && JSON.stringify(n2) === JSON.stringify(n));
/** every neighbour: the row's other lines (all groups; none of this batch's lines is a cycle line) */
const neighboursOf = (c: Case): Other[] =>
  [...groupsOf(c.row).flatMap((g) => g.slice(1)).filter((t) => t !== c.text).map((text) => ({ text })), ...c.neighbours];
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
      expect(styleOf(o).name.trim()).toBe(BINDER);
      expect(typeLabel(styleType(o.type)), c.k).toBe(c.type);
      // What you hear (*-style.png): one melody box, set to Binder for the item's reading type (the Haftarah list for 8-17)
      expect(melodyRowTypes(o), c.k).toEqual({ melody: c.type, aux: null });
      expect(auxType(o), c.k).toBeNull();
    });
    it(`BYTE GATE: ${c.k}`, () => {
      const o = play(optOf(c)), g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
  }
  it('the haftarot (items 8-17) are the sections\' verses and nothing else: no blessing before or after, one sentence a verse', () => {
    const haf = CASES.filter((c) => c.type === 'Haftarah');
    expect(haf.length).toBe(10);
    for (const c of haf) {
      const g = golden(c.f), raw = c.tabs[0].split('=')[1];
      expect(verseEnds(g), c.k).toBe(versesIn(raw));
      // the call's first sung mark is the section's first word, its last a verse end and the closing rest
      expect(g.endsWith('[JH<978,>-]  [JH]'), c.k).toBe(true);
    }
    // positive control on the count: the Torah items' sentences are their tabs' verses too
    for (const c of CASES.filter((x) => x.type === 'Torah')) expect(verseEnds(golden(c.f)), c.k).toBe(c.tabs.reduce((n, t) => n + versesIn(t.split('=')[1]), 0));
    // red: a range one verse longer counts one more
    expect(versesIn('ISA42:5-43:11')).toBe(versesIn('ISA42:5-43:10') + 1);
  });
  it('positive control: the goldens are different strings, and none is an older golden', () => {
    const fs_ = [...CASES.map((c) => c.f), F1];
    expect(fs_.length).toBe(17);
    expect(new Set(fs_.map((f) => golden(f))).size).toBe(fs_.length);
    const mine = new Set(fs_), sizes = new Set([...CASES.map((c) => c.bytes), 39045]);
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
    for (const r of ROWS) {
      const rs = rowsIn(r.off, r.loc), i = rs.indexOf(r.around[r.at]);
      expect(i, r.label).toBeGreaterThanOrEqual(r.at);
      expect(rs.slice(i - r.at, i - r.at + r.around.length), `${r.label} ${r.iso}`).toEqual(r.around);
    }
    // red: the day before shows another default range; the neighbouring offsets are other ranges
    for (const [o, loc, want] of RANGES) {
      if (o === 0) expect(lab(rangeOn(o, loc, '2026-12-21')), `offset ${o} ${loc} on 21-Dec`).not.toBe(want);
      for (const x of [o - 1, o + 1]) expect(lab(rangeOn(x, loc)), `offset ${x} ${loc}`).not.toBe(want);
    }
    // every pick in the default range but items 2, 8 and 9 (+1 year), and in Diaspora but item 6 (In Israel)
    expect(CASES.filter((c) => c.row.off !== 0).map((c) => c.k)).toEqual(['2-shmini-atzeret-ra2-2028', '8-breisheet-haf-most-ashk-2028', '9-breisheet-haf-seph-2028']);
    expect(CASES.filter((c) => c.row.loc !== 'diaspora').map((c) => c.k)).toEqual(['6-pesach-il-intermed1']);
    // red: Diaspora's Pesach runs to 9-Apr-2026 and has no "Israel - ..." lines; Israel's list has the one-day Shavuot
    expect(rowsIn(0, 'diaspora')).toContain('Pesach 2-Apr-2026 > 9-Apr-2026');
    expect(rowsIn(0, 'diaspora')).not.toContain('Pesach 2-Apr-2026 > 8-Apr-2026');
    expect(groupsOf({ ...PESACH_IL, loc: 'diaspora' }).flat()).not.toContain('Israel - Intermed. Day 1');
    // red: a list a year on or back (the same names) is not the shot's
    for (const [around, off, loc] of LISTS) {
      let tried = 0;
      for (const x of [off + 1, off - 1, off + 2, off - 2]) {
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
  it('the cycle dropdown: every captured line is on Annual and every Triennial year, opening the same tabs', () => {
    for (const c of CASES) for (const cy of [0, 1, 2, 3] as const) {
      expect(groupsOf(c.row, cy).flat(), `${c.k} cycle ${cy}`).toContain(c.text);
      expect(tabParts(line(c.row, c.text, cy)).map((t) => `${t.key}=${t.raw}`), `${c.k} cycle ${cy}`).toEqual(c.tabs);
    }
    for (const cy of [0, 1, 2, 3] as const) expect(groupsOf(YK, cy).flat(), `YK cycle ${cy}`).toContain(ALT_MISHK);
  });
  it('pinned equal: neighbour lines that sing the captured string (none in this batch)', () => {
    expect(SAME.length).toBe(SAME_N);
  });
  it('red: a golden against Common Melody and Spiro, every other line of its row and a one-byte change is not byte-identical', () => {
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
      for (const n of all) {
        const no = otherOf(c, n), st = chosenStyle(styles, styleType(no.type), BINDER);
        if (st && play(no, st) === g) found.push([c.k, n]);
      }
    }
    expect(found).toEqual(SAME);
    for (const c of CASES) {
      const call = play(optOf(c)), g = golden(c.f), at = Math.min(2000, call.length >> 1);
      const flipped = call.slice(0, at) + (call[at] === 'A' ? 'B' : 'A') + call.slice(at + 1);
      expect(report(call, g), c.k).toBe('byte-identical');
      expect(report(flipped, g), c.k).not.toBe('byte-identical');
    }
  });
}, 1800000);

// ---- item 1: Yom Kippur "Minchah-Standard Melody (Alt. Mishk. Hanefesh)", b143 item 7's line, in Binder ----
const F1 = 'b214-1-yom-kippur-minchah-alt-mishk-hanefesh-binder.txt';
const SHA1 = '2421c2fcf8ca9ce5d4faab6d0d586cec50c9878e168beb6cc52c0b3ac65bce96';
const F1R_SHA = SHA1; // b214-1r (the fresh-launch rerun) is byte-identical (README; cmp)
const LEVI_AS_WRITTEN = 'LEVI="GEN50:18-GEN50:21"';
/** The catalogue with this line's Sheini rewritten (`levi`), everything else as sedrot.xml writes it. */
const withLevi = (levi: string) => {
  expect(SEDROT_XML.split(LEVI_AS_WRITTEN).length).toBe(2); // the attribute is there, once
  return parseSedrot(SEDROT_XML.replace(LEVI_AS_WRITTEN, `LEVI="${levi}"`));
};
const yk = (cat = sedrot) => line(YK, ALT_MISHK, 0, cat);
/** The line as the original reads its data (b143-7 and b214-1: its Sheini runs to 50:26, the end of Genesis) */
const ykAsOriginal = () => yk(withLevi('GEN50:18-50:26'));
const strip = (s: string) => s.replace(/\[:index mark \d+\]/g, '');
const pass = (m: Map<number, string>, lo: number, hi: number) => strip([...m.entries()].filter(([n]) => n >= lo && n <= hi).map(([, t]) => t).join(''));
const binder = (o: SedrotOption) => play(o, styleOf(o, BINDER));

describe('b214 1: Yom Kippur "Minchah-Standard Melody (Alt. Mishk. Hanefesh)" in Binder: the original\'s malformed Sheini (deliberate known diff, tt-w8ej, tt-0o1w, EXCEPTIONS E44)', () => {
  it(`positive control: ${F1} is the door's file (39,045 B, marks 0–1014, 18 verse ends), and the rerun b214-1r is the same bytes`, () => {
    const g = golden(F1), m = splitMarks(g).marks;
    expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([SHA1, 39045]);
    expect(F1R_SHA).toBe(SHA1);
    expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, 1014, 1015]);
    expect(verseEnds(g)).toBe(18);
    // README: sentence ends after these marks (Gen 50:14-17 | 18-21 | 22-26 | 22-26 again)
    const ends = m.filter((x) => x.includes('.]')).map(markNo);
    expect(ends).toEqual([47, 117, 154, 253, 296, 335, 395, 445, 487, 539, 634, 685, 729, 771, 823, 918, 969, 1013]);
    expect(g.endsWith('[:index mark 1014][JH<978,>-]  [JH]')).toBe(true);
  });
  it('positive control: the line opens the three tabs the Details pane and tab row show, in Binder on the Torah list', () => {
    const o = yk();
    expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).toEqual(['KOHEN=GEN50:14-50:17', 'LEVI=GEN50:18-GEN50:21', 'SHLISHI=GEN50:22-50:26']);
    expect(tabParts(o).map((t) => t.label)).toEqual(['Rishon', 'Sheini', 'Shlishi']);
    const { reading, it: item } = itemOf(YK, ALT_MISHK, 0);
    expect(detailsText(reading, item).split('\n')).toEqual([`Yom Kippur: ${ALT_MISHK}`, 'Torah', RULE,
      'Kohen: GEN50:14-50:17', 'Levi: GEN50:18-GEN50:21', 'Shlishi: GEN50:22-50:26']);
    expect(groupsOf(YK)).toEqual(YK.shown);
    expect(styleOf(o).name.trim()).toBe(BINDER);
    expect(melodyRowTypes(o)).toEqual({ melody: 'Torah', aux: null });
  });
  it('the data: LEVI="GEN50:18-GEN50:21" is still the only range end in sedrot.xml that carries a book code', () => {
    const ranges = [...SEDROT_XML.matchAll(/="([0-9]?[A-Z]+)?\d+:\d+-([0-9]?[A-Z]+)?\d+:\d+"/g)];
    expect(ranges.length).toBeGreaterThan(3800);
    expect(ranges.filter((m) => m[2]).map((m) => m[0])).toEqual(['="GEN50:18-GEN50:21"']);
  });
  it('BYTE GATE: b214-1 as the original reads its data (Sheini GEN50:18-50:26): our engine sings the golden byte for byte in Binder', () => {
    const o = binder(ykAsOriginal()), g = golden(F1);
    expect(report(o, g)).toBe('byte-identical');
    expect(o).toBe(g);
    // the same reading of the data gives b143-7 in Common Melody (the mechanism holds across melodies)
    const a = ykAsOriginal();
    expect(report(play(a, styleOf(a, CM)), golden('b143-7-yom-kippur-minchah-alt-mishk-hanefesh-cm.txt'))).toBe('byte-identical');
  });
  it("the original's string: Gen 50:14-26 once (marks 0..729), then 50:22-26 again (731..1013), the JH at 730 between", () => {
    const gm = byMark(golden(F1));
    expect(gm.get(730)).toBe('[:index mark 730][JH<978,>-]');
    expect(gm.get(446)).toBe('[:index mark 446][JH<978,>-]');
    expect(pass(gm, 447, 729)).toBe(pass(gm, 731, 1013));
    expect(pass(gm, 447, 729).length).toBe(6181);
  });
  it('known diff: ours reads Sheini as 50:18-21 and sings the reading once (0..729, 27,977 B, 13 verse ends); it is the original\'s first pass but for 50:21\'s close', () => {
    const ours = binder(yk()), g = golden(F1), om = byMark(ours), gm = byMark(g);
    expect(verseEnds(ours)).toBe(13);
    expect([Math.max(...om.keys()), ours.length]).toEqual([729, 27977]);
    expect(ours.endsWith('[:index mark 729][JH<978,>-]  [JH]')).toBe(true);
    // the same header, and marks 0..435 byte for byte
    expect(ours.slice(0, ours.indexOf('[:index mark 0]'))).toBe(g.slice(0, g.indexOf('[:index mark 0]')));
    expect([...om.keys()].filter((n) => n <= 435 && om.get(n) !== gm.get(n))).toEqual([]);
    expect(report(ours, g)).toMatch(/first differing mark: 436/);
    // 50:21's last words (ours 436..445, the original's 436..446): ours closes Sheini there (an aliyah end), the original sings
    // it mid-tab, one mark more
    expect(pass(om, 436, 445)).not.toBe(pass(gm, 436, 446));
    // from 50:22 on, ours is the original's first pass with the marks one lower: ours 446..728 = the original's 447..729
    expect(pass(om, 446, 728)).toBe(pass(gm, 447, 729));
    expect(pass(om, 446, 728).length).toBe(6181);
    // the same as the corrected range (the repeated book reads as the plain range, core/catalog/range.ts)
    expect(binder(yk(withLevi('GEN50:18-50:21')))).toBe(ours);
  });
  it("the staff: as the original reads it, Sheini's 50:18-26 would put \"(Reading continues with an earlier verse:)\" over Shlishi; ours does not", () => {
    // the original's screen (run-1r/b214-1r-run-42) shows that heading before the repeat, Shlishi highlighted throughout
    expect(tabHeading(tabParts(ykAsOriginal()), 'SHLISHI')).toBe(CONTINUES_EARLIER);
    expect(tabHeading(tabParts(yk()), 'SHLISHI')).toBeNull();
    // the tab row: ours prints Sheini "Gen. 50:18-50:21" (the original "Gen. 50:18-GEN50:21", b214-1-top.png; a text diff, b143)
    expect(tabParts(yk()).map((t) => tabLabel(t.range))).toEqual(['Gen. 50:14-50:17', 'Gen. 50:18-50:21', 'Gen. 50:22-50:26']);
  });
  it('red: the golden against our own call, Common Melody and Spiro (as the original reads it), a neighbour line, and a one-byte change', () => {
    const g = golden(F1), a = ykAsOriginal();
    expect(binder(yk()) === g).toBe(false);
    for (const other of [CM, SPIRO]) expect(play(a, styleOf(a, other)) === g, other).toBe(false);
    expect(binder(line(YK, 'Minchah-Standard Melody (Mishk. Hanefesh)', 0)) === g).toBe(false);
    const call = binder(a), flipped = call.slice(0, 30000) + (call[30000] === 'A' ? 'B' : 'A') + call.slice(30001);
    expect(report(call, g)).toBe('byte-identical');
    expect(report(flipped, g)).not.toBe('byte-identical');
  });
}, 600000);
