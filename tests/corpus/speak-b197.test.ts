// THE b197 GATE (reference batch 197, reference #53954, 2026-12-20: tt-handoff/shots/b197/README.txt, SHA256SUMS verified (91 files);
// copies in tests/fixtures/golden/b197-*). The second batch of phase 3 of the verify plan (docs/verify-plan.md): readings played
// whole in "Ashkenazic - Binder" (set in What you hear for the item's reading type; *-style.png), so that every catalogue reading
// that sings those verses the same way is Verified in Binder too. TT6 6.0.422 under Wine, a fresh launch per capture, defaults
// (Accent blank), every tab ticked, toolbar Play from the first tab's w1 to the end, one speak call each (.times: one line each).
// All readings, Diaspora. CAPTURE DAY 2026-12-20 (07:21-09:50 UTC), pinned, not the clock: the default range 30-Nov.-2025..9-Jan.-2028,
// -1 year 10-Dec.-2024..19-Jan.-2027, -2 years 22-Dec.-2023..30-Jan.-2026, +2 years 9-Dec.-2027..17-Jan.-2030 (range-b197-N.png =
// range-ref-*-20dec.png, AE 0). Items 10-11: the row selected first, then the cycle dropdown "Triennial reading - year 1" (the picker
// shot shows the cycle box). Each item is opened from the picker row and line *-picker.png shows (rowOptions, Details = our tabs,
// *-top.png = the tab row). Gated together with b198 (speak-b198.test.ts), one ship.
//    1  Fast of Gedalia 14-Sep-2026 "Haftarah for Public Fast Day - Minchah" (Isa 55:6-56:8)                38,863 B  marks 0..1016
//    2  Fast of Gedalia 14-Sep-2026 "Public Fast Day" (Exo 32:11-14, 34:1-3, 34:4-10)                       38,747 B  marks 0..1009
//    3  Ki Tissa 7-Mar-2026 "Haftarah: Shabbat Parah: Most Ashkenazim" (Eze 36:16-38)                       55,715 B  marks 0..1454
//    4  Nitzavim+Vayeilech 5-Sep-2026 "Shabbat afternoon - Sephardim (Ha'azinu)" (Deu 32:1-18)              28,661 B  marks 0..744
//    5  Tazria+M'tzora 18-Apr-2026 "Shabbat afternoon (Acharei)" (Lev 16:1-17)                              42,865 B  marks 0..1116
//    6  Pesach 2-Apr-2026 "Diaspora - Intermed. Day 1 (on Shabbat)" (Exo 33:12-34:26, Num 28:19-25)        95,598 B  marks 0..2466
//    7  R'eh 23-Aug-2025 (-1 year) "Haftarah R'eh with first & last Shabbat Erev Rosh Chodesh verses"
//       (Isa 54:11-55:5, 1Sa 20:18, 20:42)                                                                   30,810 B  marks 0..810
//    8  Ha'azinu 19-Sep-2026 "Shabbat afternoon (V'zot Hab'brachah)" (Deu 33:1-17)                          31,305 B  marks 0..818
//    9  B'ha'alotcha 6-Jun-2026 "Haftarah" (Zec 2:14-4:7)                                                    51,183 B  marks 0..1340
//   10  P'kudei 16-Mar-2024 (-2 years, Triennial year 1) "Shabbat Triennial year 1" (Exo 38:21-39:21)       83,159 B  marks 0..2145
//   11  Balak 30-Jun-2029 (+2 years, Triennial year 1) "Shabbat Triennial year 1" (Num 22:2-38)             97,065 B  marks 0..2488
//   12  Acharei 1-May-2027 "Shabbat afternoon (K'doshim)" (Lev 19:1-14)                                     23,138 B  marks 0..601
//   13  Tzav 28-Mar-2026 "Haftarah: Shabbat HaGadol" (Mal 3:4-24, 3:23)                                     54,527 B  marks 0..1430
//   14  Chukkat+Balak 27-Jun-2026 "Shabbat afternoon (Pinchas)" (Num 25:10-26:4)                            24,110 B  marks 0..621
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

/** CAPTURE DAY (pinned, not the clock) and the ranges of that day the items were picked in */
const DAY = '2026-12-20';
const RANGES: Record<number, string> = { 0: '30-Nov.-2025..9-Jan.-2028', [-1]: '10-Dec.-2024..19-Jan.-2027', [-2]: '22-Dec.-2023..30-Jan.-2026',
  2: '9-Dec.-2027..17-Jan.-2030' };
const RULE = '---------------------';
const TORAH_D = ['Kohen', 'Levi', 'Shlishi', 'Revii', 'Chamishi', 'Shishi', 'Shvii', 'Maftir'];
const TORAH_K = ['KOHEN', 'LEVI', 'SHLISHI', 'REVII', 'CHAMISHI', 'SHISHI', 'SHVII', 'MAFTIR'];
const SEVEN = ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir'];
const BOOK: Record<string, string> = { GEN: 'Gen', EXO: 'Exo', LEV: 'Lev', NUM: 'Num', DEU: 'Deu', ISA: 'Isa', '1SA': '1Sa', EZE: 'Eze',
  ZEC: 'Zec', MAL: 'Mal' };
/** the tab row's ranges as the *-top.png shots show them ("Exo. 33:12-33:16") */
const top = (rs: string[]) => rs.map((r) => { const [a, b] = r.slice(3).split('-'); return `${BOOK[r.slice(0, 3)]}. ${a}-${b}`; });

// b197-1/2/4/8-picker.png (default range): Shoftim to Simchat Torah 2026
const DEU26 = ['Shoftim 15-Aug-2026', 'Ki Teitzei 22-Aug-2026', 'Ki Tavo 29-Aug-2026', 'Nitzavim+Vayeilech 5-Sep-2026', 'Rosh Hashanah 12-Sep-2026/13-Sep-2026',
  'Fast of Gedalia 14-Sep-2026', "Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026', "V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026",
  'Sukkot 26-Sep-2026 > 1-Oct-2026', 'Hoshana Rabbah 2-Oct-2026', "Sh'mini Atzeret 3-Oct-2026", 'Simchat Torah 4-Oct-2026'];
// b197-3/5/6/13-picker.png (default range): Fast of Esther to Emor 2026
const EXO26 = ['Fast of Esther 2-Mar-2026', 'Purim 3-Mar-2026', 'Ki Tissa 7-Mar-2026', "Vayakhel+P'kudei 14-Mar-2026", 'Rosh Chodesh Nisan 19-Mar-2026',
  'Vayikra 21-Mar-2026', 'Tzav 28-Mar-2026', 'Pesach 2-Apr-2026 > 9-Apr-2026', "Sh'mini 11-Apr-2026", 'Rosh Chodesh Iyyar 17-Apr-2026/18-Apr-2026',
  "Tazria+M'tzora 18-Apr-2026", "Acharei+K'doshim 25-Apr-2026", 'Emor 2-May-2026'];
// b197-9/14-picker.png (default range): Shavuot to Tisha B'Av 2026
const NUM26 = ['Shavuot 22-May-2026/23-May-2026', 'Nasso 30-May-2026', "B'ha'alotcha 6-Jun-2026", "Sh'lach 13-Jun-2026", 'Rosh Chodesh Tammuz 15-Jun-2026/16-Jun-2026',
  'Korach 20-Jun-2026', 'Chukkat+Balak 27-Jun-2026', 'Fast of Tammuz 2-Jul-2026', 'Pinchas 4-Jul-2026', 'Mattot+Masei 11-Jul-2026', 'Rosh Chodesh Av 15-Jul-2026',
  "D'varim 18-Jul-2026", "Tisha B'Av 23-Jul-2026"];
const D = { loc: 'diaspora' as Locale };
const GEDALIA: Row = { ...D, iso: '2026-09-14', label: 'Fast of Gedalia', off: 0, cycle: 0,
  shown: [['Torah readings (Fast of Gedalia)', 'Public Fast Day'], ['Haftarah readings (Fast of Gedalia)', 'Haftarah for Public Fast Day - Minchah']],
  around: DEU26, at: 5 };
const KITISSA: Row = { ...D, iso: '2026-03-07', label: 'Ki Tissa', off: 0, cycle: 0,
  shown: [['Torah readings (Ki Tissa)', 'Shabbat Parah', 'Shabbat afternoon (Vayakhel)', 'Weekday'],
    ['Haftarah readings (Ki Tissa)', 'Haftarah: Shabbat Parah: Most Ashkenazim', 'Haftarah: Shabbat Parah: Sephardim and Chabad']], around: EXO26, at: 2 };
const NITZVAY: Row = { ...D, iso: '2026-09-05', label: 'Nitzavim+Vayeilech', off: 0, cycle: 0,
  shown: [['Torah readings (Nitzavim+Vayeilech)', 'Shabbat', "Shabbat afternoon - Ashkenazim (Ha'azinu)", "Shabbat afternoon - Sephardim (Ha'azinu)", 'Weekday'],
    ['Haftarah readings (Nitzavim+Vayeilech)', 'Haftarah']], around: DEU26, at: 3 };
const TAZMETZ: Row = { ...D, iso: '2026-04-18', label: "Tazria+M'tzora", off: 0, cycle: 0,
  shown: [["Torah readings (Tazria+M'tzora)", 'Shabbat Rosh Chodesh', 'Shabbat afternoon (Acharei)', 'Weekday'],
    ["Haftarah readings (Tazria+M'tzora)", 'Haftarah: Shabbat Rosh Chodesh']], around: EXO26, at: 10 };
// b197-6-picker.png: the Pesach row's list scrolls (the shot shows its first lines); in full here
const PESACH: Row = { ...D, iso: '2026-04-02', label: 'Pesach', off: 0, cycle: 0,
  shown: [["Torah readings (Pesach)", "Diaspora - Day 1 (Weekday)", "Diaspora - Day 2", "Diaspora - Intermed. Day 1 (on Shabbat)", "Diaspora - Intermed. Day 2 (on Sunday)", "Diaspora - Intermed. Day 3 (on Monday)", "Diaspora - Intermed. Day 4", "Diaspora - Day 7 (Weekday)", "Diaspora - Day 8 (Weekday)", "Shabbat afternoon (Sh'mini)"], ["Haftarah readings (Pesach)", "Haftarah: Pesach Day 1", "Haftarah: Pesach Day 2", "Haftarah: Pesach Shabbat Chol HaMoed (Most congregations)", "Haftarah: Pesach Shabbat Chol HaMoed (Some - EZE36:37-37:14) ", "Haftarah: Pesach Shabbat Chol HaMoed (Some - EZE37:1-37:17) ", "Haftarah: Pesach Shabbat Chol HaMoed (Some - EZE36:37-37:17) ", "Haftarah: Pesach Day 7 - Diaspora", "Haftarah: Pesach Day 8"], ["Megillah readings (Pesach)", "Shir HaShirim"]], around: EXO26, at: 7 };
// b197-7-picker.png (range -1 year): D'varim to Vayeilech 2025; the rows pinned stop above the original's known calendar slip
// "Nitzavim+Vayeilech 13-Sep-2025" (m7, tests/unit/m7-picker.test.ts; ours Ki Tavo)
// b197-7-picker.png's Details pane heads with the line alone (no "R'eh: "), as ours does for this line
const REH_ERC = "Haftarah R'eh with first & last Shabbat Erev Rosh Chodesh verses";
const REH: Row = { ...D, iso: '2025-08-23', label: "R'eh", off: -1, cycle: 0,
  shown: [["Torah readings (R'eh)", 'Shabbat', 'Shabbat afternoon (Shoftim)', 'Weekday'],
    ["Haftarah readings (R'eh)", 'Haftarah Shabbat Erev Rosh Chodesh', REH_ERC, `${REH_ERC}-Chabad`]],
  around: ["D'varim 2-Aug-2025", "Tisha B'Av 3-Aug-2025", "Va'etchanan 9-Aug-2025", 'Eikev 16-Aug-2025', "R'eh 23-Aug-2025",
    'Rosh Chodesh Elul 24-Aug-2025/25-Aug-2025', 'Shoftim 30-Aug-2025', 'Ki Teitzei 6-Sep-2025'], at: 4 };
// b197-8-picker.png: the Haftarah lines are cut short in the shot; in full here
const HAAZINU: Row = { ...D, iso: '2026-09-19', label: "Ha'azinu", off: 0, cycle: 0,
  shown: [["Torah readings (Ha'azinu)", "Shabbat", "Shabbat afternoon (V'zot Hab'brachah)", "Weekday - Ashkenazim", "Weekday - Sephardim"], ["Haftarah readings (Ha'azinu)", "Haftarah: Most Ashkenazim :Between Rosh Hashanah and Yom Kippur", "Haftarah: Sephardim and Chabad:Between Rosh Hashanah and Yom Kippur", "Haftarah: Ashkenazim per Etz Hayim:Between Rosh Hashanah and Yom Kippur", "Haftarah: Ashkenazim per Hertz:Between Rosh Hashanah and Yom Kippur"]], around: DEU26, at: 6 };
const BHAALOTCHA: Row = { ...D, iso: '2026-06-06', label: "B'ha'alotcha", off: 0, cycle: 0,
  shown: [["Torah readings (B'ha'alotcha)", 'Shabbat', "Shabbat afternoon (Sh'lach)", 'Weekday'], ["Haftarah readings (B'ha'alotcha)", 'Haftarah']],
  around: NUM26, at: 2 };
// b197-10-picker.png (range -2 years, cycle "Triennial reading - year 1"): T'rumah to Tazria 2024
const PKUDEI: Row = { ...D, iso: '2024-03-16', label: "P'kudei", off: -2, cycle: 1,
  shown: [["Torah readings (P'kudei)", 'Shabbat Triennial year 1', 'Shabbat afternoon (Vayikra)', 'Weekday'],
    ["Haftarah readings (P'kudei)", 'Haftarah: Ashkenazim', 'Haftarah: Sephardim']],
  around: ["T'rumah 17-Feb-2024", "T'tzaveh 24-Feb-2024", 'Ki Tissa 2-Mar-2024', 'Vayakhel 9-Mar-2024', 'Rosh Chodesh Adar II 10-Mar-2024/11-Mar-2024',
    "P'kudei 16-Mar-2024", 'Fast of Esther 21-Mar-2024', 'Vayikra 23-Mar-2024', 'Purim 24-Mar-2024', 'Tzav 30-Mar-2024', "Sh'mini 6-Apr-2024",
    'Rosh Chodesh Nisan 9-Apr-2024', 'Tazria 13-Apr-2024'], at: 5 };
// b197-11-picker.png (range +2 years, cycle "Triennial reading - year 1"): Korach to Rosh Chodesh Elul 2029
const BALAK: Row = { ...D, iso: '2029-06-30', label: 'Balak', off: 2, cycle: 1,
  shown: [['Torah readings (Balak)', 'Shabbat Triennial year 1', 'Shabbat afternoon (Pinchas)', 'Weekday'], ['Haftarah readings (Balak)', 'Haftarah']],
  around: ['Korach 16-Jun-2029', 'Chukkat 23-Jun-2029', 'Balak 30-Jun-2029', 'Fast of Tammuz 1-Jul-2029', 'Pinchas 7-Jul-2029', 'Rosh Chodesh Av 13-Jul-2029',
    'Mattot+Masei 14-Jul-2029', "D'varim 21-Jul-2029", "Tisha B'Av 22-Jul-2029", "Va'etchanan 28-Jul-2029", 'Eikev 4-Aug-2029', "R'eh 11-Aug-2029",
    'Rosh Chodesh Elul 11-Aug-2029/12-Aug-2029'], at: 2 };
// b197-12-picker.png (default range): Purim to B'chukotai 2027
const ACHAREI: Row = { ...D, iso: '2027-05-01', label: 'Acharei', off: 0, cycle: 0,
  shown: [['Torah readings (Acharei)', 'Shabbat', "Shabbat afternoon (K'doshim)", 'Weekday'], ['Haftarah readings (Acharei)', 'Haftarah: Ashkenazim', 'Haftarah: Sephardim']],
  around: ['Purim 23-Mar-2027', 'Tzav 27-Mar-2027', "Sh'mini 3-Apr-2027", 'Rosh Chodesh Nisan 8-Apr-2027', 'Tazria 10-Apr-2027', "M'tzora 17-Apr-2027",
    'Pesach 22-Apr-2027 > 29-Apr-2027', 'Acharei 1-May-2027', 'Rosh Chodesh Iyyar 7-May-2027/8-May-2027', "K'doshim 8-May-2027", 'Emor 15-May-2027',
    "B'har 22-May-2027", "B'chukotai 29-May-2027"], at: 7 };
const TZAV: Row = { ...D, iso: '2026-03-28', label: 'Tzav', off: 0, cycle: 0,
  shown: [['Torah readings (Tzav)', 'Shabbat', "Shabbat afternoon (Sh'mini)", 'Weekday'], ['Haftarah readings (Tzav)', 'Haftarah: Shabbat HaGadol']],
  around: EXO26, at: 6 };
const CHUKBALAK: Row = { ...D, iso: '2026-06-27', label: 'Chukkat+Balak', off: 0, cycle: 0,
  shown: [['Torah readings (Chukkat+Balak)', 'Shabbat', 'Shabbat afternoon (Pinchas)', 'Weekday'], ['Haftarah readings (Chukkat+Balak)', 'Haftarah']],
  around: NUM26, at: 6 };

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
const CASES: Case[] = [
  mk('1-gedalia-haftarah', 'b197-1-fast-of-gedalia-haftarah-minchah-binder.txt', GEDALIA, 'Haftarah for Public Fast Day - Minchah', 'Haftarah', ['ISA55:6-56:8'],
    [38863, 1016, 16, 'ed08361d4dfbebf930ce95f723f1fbaab62d143510bfe736ef955d397d505578']),
  mk('2-gedalia-torah', 'b197-2-fast-of-gedalia-public-fast-day-binder.txt', GEDALIA, 'Public Fast Day', 'Torah', ['EXO32:11-32:14', 'EXO34:1-34:3', 'EXO34:4-34:10'],
    [38747, 1009, 14, '9bdfcfd2742f0babfedb03763cb32afacf3216f2cfdc3a42a7062e9a244275cb']),
  mk('3-kitissa-parah-ashk', 'b197-3-ki-tissa-haftarah-parah-most-ashk-binder.txt', KITISSA, 'Haftarah: Shabbat Parah: Most Ashkenazim', 'Haftarah', ['EZE36:16-36:38'],
    [55715, 1454, 23, 'baa59ed1b6cf267f5dc2caf5672211a4bd77fcbc331f05c28cfb15962d232e4b']),
  mk('4-nitzvay-aft-seph', 'b197-4-nitzavim-vayeilech-aft-haazinu-seph-binder.txt', NITZVAY, "Shabbat afternoon - Sephardim (Ha'azinu)", 'Torah',
    ['DEU32:1-32:6', 'DEU32:7-32:12', 'DEU32:13-32:18'], [28661, 744, 18, 'd23370512cea855a23e92945a16121acc9858cd6c9d4d92a646ae9a6e2c916df']),
  mk('5-tazmetz-aft', 'b197-5-tazria-mtzora-aft-acharei-binder.txt', TAZMETZ, 'Shabbat afternoon (Acharei)', 'Torah', ['LEV16:1-16:6', 'LEV16:7-16:11', 'LEV16:12-16:17'],
    [42865, 1116, 17, '686528c136ebecb31b642f1645c67bc01eaf7071eeb7dfa8b4f51448cc5125ed']),
  mk('6-pesach-intermed-1-shabbat', 'b197-6-pesach-diaspora-intermed-day1-shabbat-binder.txt', PESACH, 'Diaspora - Intermed. Day 1 (on Shabbat)', 'Torah',
    ['EXO33:12-33:16', 'EXO33:17-33:19', 'EXO33:20-33:23', 'EXO34:1-34:3', 'EXO34:4-34:10', 'EXO34:11-34:17', 'EXO34:18-34:26', 'NUM28:19-28:25'],
    [95598, 2466, 45, '29db1978cac257cc3b47c95f08520bcce4c447d3104410c02af25cbb36977d36']),
  mk('7-reh-erc', 'b197-7-reh-haftarah-first-last-erev-rc-2025-binder.txt', REH, REH_ERC, 'Haftarah', ['ISA54:11-55:5', '1SA20:18-20:18', '1SA20:42-20:42'],
    [30810, 810, 14, 'ba80bd19f47297fb2f8ab5f23cd470bc9fcb8ab4bc19861d8ad0012a58fb4095'], [], REH_ERC),
  mk('8-haazinu-aft', 'b197-8-haazinu-aft-vzot-habrachah-binder.txt', HAAZINU, "Shabbat afternoon (V'zot Hab'brachah)", 'Torah',
    ['DEU33:1-33:7', 'DEU33:8-33:12', 'DEU33:13-33:17'], [31305, 818, 17, 'bc22b0179b0e382cff6870858b2cd7c6007e73ab8cbabc8b5d010891b31196bf']),
  mk('9-bhaalotcha-haftarah', 'b197-9-bhaalotcha-haftarah-binder.txt', BHAALOTCHA, 'Haftarah', 'Haftarah', ['ZEC2:14-4:7'], [51183, 1340, 21, '738ccbc3ee1f475899425a964506521768697196968752b14548560ac5c75f2e']),
  mk('10-pkudei-tri1', 'b197-10-pkudei-triennial-1-2024-binder.txt', PKUDEI, 'Shabbat Triennial year 1', 'Torah',
    ['EXO38:21-38:23', 'EXO38:24-38:27', 'EXO38:28-39:1', 'EXO39:2-39:7', 'EXO39:8-39:14', 'EXO39:15-39:18', 'EXO39:19-39:21', 'EXO39:19-39:21'],
    [83159, 2145, 35, '3eceec1e4757f14dfc74dd538ec5cf935d263b09482ce5c6e1dc441b9dbe4d25']),
  mk('11-balak-tri1', 'b197-11-balak-triennial-1-2029-binder.txt', BALAK, 'Shabbat Triennial year 1', 'Torah',
    ['NUM22:2-22:4', 'NUM22:5-22:7', 'NUM22:8-22:12', 'NUM22:13-22:20', 'NUM22:21-22:27', 'NUM22:28-22:30', 'NUM22:31-22:38', 'NUM22:36-22:38'],
    [97065, 2488, 40, 'd4c9aeced63e700f7de3d7d742b166aed73e7a8306df79939199eb9cf24e9217']),
  mk('12-acharei-aft', 'b197-12-acharei-aft-kdoshim-2027-binder.txt', ACHAREI, "Shabbat afternoon (K'doshim)", 'Torah', ['LEV19:1-19:4', 'LEV19:5-19:10', 'LEV19:11-19:14'],
    [23138, 601, 14, 'e666281950de09947a2590c02e4ac662d87e29cb4de1905f6857ae2f987a989b']),
  mk('13-tzav-hagadol', 'b197-13-tzav-haftarah-hagadol-binder.txt', TZAV, 'Haftarah: Shabbat HaGadol', 'Haftarah', ['MAL3:4-3:24', 'MAL3:23-3:23'],
    [54527, 1430, 22, 'a0f55a7919dddd59889d258313ada114e4016fa59eb2aef159906a1db029cd31']),
  mk('14-chukbalak-aft', 'b197-14-chukkat-balak-aft-pinchas-binder.txt', CHUKBALAK, 'Shabbat afternoon (Pinchas)', 'Torah', ['NUM25:10-25:12', 'NUM25:13-25:15', 'NUM25:16-26:4'],
    [24110, 621, 13, 'b84428339c8d2f14357ec15c5a2ae347a31b4edcd97bea2c7899052b1a4121b3']),
];
const ROWS = [GEDALIA, KITISSA, NITZVAY, TAZMETZ, PESACH, REH, HAAZINU, BHAALOTCHA, PKUDEI, BALAK, ACHAREI, TZAV, CHUKBALAK];
/** neighbour lines that sing the captured string too (pinned equal, not red): R'eh's "...verses-Chabad" line opens the same three
 *  ranges (ISA54:11-55:5, 1SA20:18, 1SA20:42) as the captured line in the catalogue, so it sings b197-7 byte for byte */
/** P'kudei 2024 (a leap year, P'kudei read alone): its "Shabbat Triennial year 2" opens the same ranges as year 1 in the catalogue */
const SAME: [string, Other][] = [['7-reh-erc', { text: `${REH_ERC}-Chabad` }], ['10-pkudei-tri1', { text: 'Shabbat Triennial year 2', cycle: 2 }]];
const TITLE = 'b197: phase 3, fourteen readings whole in Binder (Fast of Gedalia, Parah, HaGadol, afternoons, Pesach, Triennial year 1)';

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
const RANGE_LOCS: Record<number, Locale> = {};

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
