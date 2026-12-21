// THE b201 GATE (reference batch 201, 2026-12-20/21: tt-handoff/shots/b201/README.txt, SHA256SUMS verified (141 files); copies in
// tests/fixtures/golden/b201-*). The sixth batch of phase 3 of the verify plan (docs/verify-plan.md): readings played whole in
// "Ashkenazic - Binder" (set in What you hear for Torah; *-style.png, one melody box). TT6 6.0.422 under Wine, a fresh launch per
// capture, defaults (Accent blank), every tab ticked, toolbar Play from the first tab's w1 to the end, one speak call each (.times:
// one line each; the reference no longer waits real time after Play), All Readings, Diaspora. The run crossed midnight UTC: items 11, 12,
// 14 and 15 (+8 and +1 year) on 20-Dec 23:20-00:04, the rest on 21-Dec 00:04-02:21; each range is pinned on its own capture day
// (range-b201-N.png against range-ref-*.png, AE 0): the default range on 21-Dec 1-Dec.-2025..10-Jan.-2028, +1 year on 20-Dec
// 20-Dec.-2026..28-Jan.-2029, +8 years on 20-Dec 2-Dec.-2033..11-Jan.-2036. Triennial items: the row selected first, then the cycle
// dropdown (year N; the picker shot shows the cycle box). Each item is opened from the picker row and line *-picker.png shows
// (rowOptions, Details = our tabs, *-top.png = the tab row).
//    1  Sh'mot 10-Jan-2026 "Shabbat Triennial year 1" (Exo 1:1-2:25)                       95,849 B  marks 0..2448
//    2  Va'eira 17-Jan-2026 "Shabbat Triennial year 1" (Exo 6:2-7:7)                       78,525 B  marks 0..2006
//    3  Bo 24-Jan-2026 "Shabbat Triennial year 1" (Exo 10:1-11:3)                          89,915 B  marks 0..2309
//    4  B'shalach 31-Jan-2026 "Shabbat Triennial year 1" (Exo 13:17-15:26, the Song)      149,354 B  marks 0..3816
//    5  B'shalach 31-Jan-2026 "Shabbat" (Exo 13:17-17:16, the Song)                       267,097 B  marks 0..6812
//    6  Yitro 7-Feb-2026 "Shabbat Triennial year 1" (Exo 18:1-27)                          68,661 B  marks 0..1771
//    7  T'rumah 21-Feb-2026 "Shabbat Triennial year 1" (Exo 25:1-40)                       76,410 B  marks 0..1979
//    8  T'tzaveh 20-Feb-2027 "Shabbat Triennial year 1" (Exo 27:20-28:30)                  83,014 B  marks 0..2146
//    9  Ki Tissa 27-Feb-2027 "Shabbat" (Exo 30:11-34:35)                                  313,043 B  marks 0..7998
//   10  Ki Tissa 27-Feb-2027 "Shabbat Triennial year 1" (Exo 30:11-31:17)                  91,701 B  marks 0..2347
//   11  Vayakhel 3-Mar-2035 (+8 years) "Shabbat Triennial year 3" (Exo 36:20-38:20)       144,125 B  marks 0..3690
//   12  Vayakhel 3-Mar-2035 (+8 years) "Shabbat" (Exo 35:1-38:20)                         263,014 B  marks 0..6711
//   13  Tzav 28-Mar-2026 "Shabbat Triennial year 1" (Lev 6:1-7:10)                         71,290 B  marks 0..1824
//   14  Tazria+M'tzora 29-Apr-2028 (+1 year) "Shabbat Triennial year 3" (Lev 14:33-15:33) 122,192 B  marks 0..3112
//   15  Tazria+M'tzora 29-Apr-2028 (+1 year) "Shabbat" (Lev 12:1-15:33)                   354,817 B  marks 0..9058
//   16  Tazria 10-Apr-2027 "Shabbat Triennial year 2" (Lev 13:29-59)                       78,759 B  marks 0..2050
//   17  B'har+B'chukotai 9-May-2026 "Shabbat Triennial year 3" (Lev 27:1-34)               75,461 B  marks 0..1944
// Results: docs/OBSERVED.md "reference batch 201".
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
import { A11_ROUND, a11Dur } from '../../src/core/melody/allocate';
import { durationToken } from '../../src/core/melody/duration';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const BINDER = 'Ashkenazic - Binder', CM = 'Ashkenazic - Common Melody', SPIRO = 'Ashkenazic - Spiro';

/** A picker shot: the row (its location and the cycle dropdown as set), its groups (in full; the shot cuts a long line or list
 *  short), the left list's rows (`around`, the row at `at`; book headers left out) the capture day and the range offset the pick was made in. */
type Row = { iso: string; label: string; day: string; off: number; loc: Locale; cycle: Cycle; shown: string[][]; around: string[]; at: number };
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
const strip = (m: string) => m.replace(/^\[:index mark \d+\]/, '');



/** CAPTURE DAYS (pinned, not the clock): the run crossed midnight UTC. Items 11, 12, 14 and 15 (the +8 and +1 year ranges) ran on
 *  20-Dec (23:20-00:04 UTC), the rest on 21-Dec (00:04-02:21 UTC). Each item's range is pinned on its own capture day. */
const D20 = '2026-12-20', D21 = '2026-12-21';
const RANGES: [string, number, string][] = [[D21, 0, '1-Dec.-2025..10-Jan.-2028'], [D20, 1, '20-Dec.-2026..28-Jan.-2029'],
  [D20, 8, '2-Dec.-2033..11-Jan.-2036']];
const RULE = '---------------------';
const TORAH_D = ['Kohen', 'Levi', 'Shlishi', 'Revii', 'Chamishi', 'Shishi', 'Shvii', 'Maftir'];
const TORAH_K = ['KOHEN', 'LEVI', 'SHLISHI', 'REVII', 'CHAMISHI', 'SHISHI', 'SHVII', 'MAFTIR'];
const SEVEN = ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir'];
const BOOK: Record<string, string> = { EXO: 'Exo', LEV: 'Lev' };
/** the tab row's ranges as the *-top.png shots show them ("Exo. 1:1-1:7") */
const top = (rs: string[]) => rs.map((r) => { const [a, b] = r.slice(3).split('-'); return `${BOOK[r.slice(0, 3)]}. ${a}-${b}`; });

const D = { loc: 'diaspora' as Locale };
// b201-1..6-picker.png (default range, 21-Dec): Vaychi 2026 to Purim 2026 (the B'reisheet/Genesis and Sh'mot/Exodus headers left out)
const JAN26 = ['Vaychi 3-Jan-2026', "Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026", 'Rosh Chodesh Shevat 19-Jan-2026', 'Bo 24-Jan-2026', "B'shalach 31-Jan-2026",
  'Yitro 7-Feb-2026', 'Mishpatim 14-Feb-2026', 'Rosh Chodesh Adar 17-Feb-2026/18-Feb-2026', "T'rumah 21-Feb-2026", "T'tzaveh 28-Feb-2026", 'Fast of Esther 2-Mar-2026',
  'Purim 3-Mar-2026'];
// b201-7-picker.png (default range): B'shalach to Tzav 2026 (the Vayikra/Leviticus header left out)
const FEB26 = ["B'shalach 31-Jan-2026", 'Yitro 7-Feb-2026', 'Mishpatim 14-Feb-2026', 'Rosh Chodesh Adar 17-Feb-2026/18-Feb-2026', "T'rumah 21-Feb-2026",
  "T'tzaveh 28-Feb-2026", 'Fast of Esther 2-Mar-2026', 'Purim 3-Mar-2026', 'Ki Tissa 7-Mar-2026', "Vayakhel+P'kudei 14-Mar-2026", 'Rosh Chodesh Nisan 19-Mar-2026',
  'Vayikra 21-Mar-2026', 'Tzav 28-Mar-2026'];
// b201-8..10-picker.png (default range): Yitro to Tzav 2027 (the Vayikra/Leviticus header left out)
const FEB27 = ['Yitro 30-Jan-2027', 'Mishpatim 6-Feb-2027', 'Rosh Chodesh Adar I 7-Feb-2027/8-Feb-2027', "T'rumah 13-Feb-2027", "T'tzaveh 20-Feb-2027",
  'Ki Tissa 27-Feb-2027', 'Vayakhel 6-Mar-2027', 'Rosh Chodesh Adar II 9-Mar-2027/10-Mar-2027', "P'kudei 13-Mar-2027", 'Vayikra 20-Mar-2027',
  'Fast of Esther 22-Mar-2027', 'Purim 23-Mar-2027', 'Tzav 27-Mar-2027'];
// b201-11/12-picker.png (+8 years, 20-Dec): Bo to Fast of Esther 2035 (the Vayikra/Leviticus header left out)
const MAR35 = ['Bo 13-Jan-2035', "B'shalach 20-Jan-2035", 'Yitro 27-Jan-2035', 'Mishpatim 3-Feb-2035', 'Rosh Chodesh Adar I 9-Feb-2035/10-Feb-2035',
  "T'rumah 10-Feb-2035", "T'tzaveh 17-Feb-2035", 'Ki Tissa 24-Feb-2035', 'Vayakhel 3-Mar-2035', "P'kudei 10-Mar-2035", 'Rosh Chodesh Adar II 11-Mar-2035/12-Mar-2035',
  'Vayikra 17-Mar-2035', 'Fast of Esther 22-Mar-2035'];
// b201-13 and b201-17-picker.png (default range): Vayikra to Nasso 2026 (the B'midbar/Numbers header left out)
const MAR26 = ['Vayikra 21-Mar-2026', 'Tzav 28-Mar-2026', 'Pesach 2-Apr-2026 > 9-Apr-2026', "Sh'mini 11-Apr-2026", 'Rosh Chodesh Iyyar 17-Apr-2026/18-Apr-2026',
  "Tazria+M'tzora 18-Apr-2026", "Acharei+K'doshim 25-Apr-2026", 'Emor 2-May-2026', "B'har+B'chukotai 9-May-2026", "B'midbar 16-May-2026",
  'Rosh Chodesh Sivan 17-May-2026', 'Shavuot 22-May-2026/23-May-2026', 'Nasso 30-May-2026'];
// b201-14/15-picker.png (+1 year, 20-Dec): Pesach to Sh'lach 2028 (the B'midbar/Numbers header left out)
const APR28 = ['Pesach 11-Apr-2028 > 18-Apr-2028', "Sh'mini 22-Apr-2028", 'Rosh Chodesh Iyyar 26-Apr-2028/27-Apr-2028', "Tazria+M'tzora 29-Apr-2028",
  "Acharei+K'doshim 6-May-2028", 'Emor 13-May-2028', "B'har+B'chukotai 20-May-2028", 'Rosh Chodesh Sivan 26-May-2028', "B'midbar 27-May-2028",
  'Shavuot 31-May-2028/1-Jun-2028', 'Nasso 3-Jun-2028', "B'ha'alotcha 10-Jun-2028", "Sh'lach 17-Jun-2028"];
// b201-16-picker.png (default range): Purim to B'chukotai 2027 (the B'midbar/Numbers header below left out)
const APR27 = ['Purim 23-Mar-2027', 'Tzav 27-Mar-2027', "Sh'mini 3-Apr-2027", 'Rosh Chodesh Nisan 8-Apr-2027', 'Tazria 10-Apr-2027', "M'tzora 17-Apr-2027",
  'Pesach 22-Apr-2027 > 29-Apr-2027', 'Acharei 1-May-2027', 'Rosh Chodesh Iyyar 7-May-2027/8-May-2027', "K'doshim 8-May-2027", 'Emor 15-May-2027',
  "B'har 22-May-2027", "B'chukotai 29-May-2027"];
/** a Shabbat row as its picker shot shows it: the line on the cycle set, the afternoon line, Weekday, and the haftarot */
const shab = (iso: string, label: string, day: string, off: number, cycle: Cycle, after: string, haf: string[], around: string[], at: number): Row => ({
  ...D, iso, label, day, off, cycle,
  shown: [[`Torah readings (${label})`, cycle ? `Shabbat Triennial year ${cycle}` : 'Shabbat', `Shabbat afternoon (${after})`, 'Weekday'],
    [`Haftarah readings (${label})`, ...haf]], around, at });
const H = ['Haftarah'], AS = ['Haftarah: Ashkenazim', 'Haftarah: Sephardim'], MOST = ['Haftarah: Most Ashkenazim', 'Haftarah: Sephardim and Chabad'];
// b201-11/12-picker.png: Vayakhel's first haftarah reads "Most Ashkenzim", as the catalogue spells it (as b127, b196-10)
const MOST_VAY = ['Haftarah: Most Ashkenzim', 'Haftarah: Sephardim and Chabad'];
const SHMOT = shab('2026-01-10', "Sh'mot", D21, 0, 1, "Va'eira", AS, JAN26, 1);
const VAEIRA = shab('2026-01-17', "Va'eira", D21, 0, 1, 'Bo', H, JAN26, 2);
const BO = shab('2026-01-24', 'Bo', D21, 0, 1, "B'shalach", H, JAN26, 4);
const BSHALACH1 = shab('2026-01-31', "B'shalach", D21, 0, 1, 'Yitro', AS, JAN26, 5);
const BSHALACH = shab('2026-01-31', "B'shalach", D21, 0, 0, 'Yitro', AS, JAN26, 5);
const YITRO = shab('2026-02-07', 'Yitro', D21, 0, 1, 'Mishpatim', MOST, JAN26, 6);
// b201-7-picker.png: the afternoon line reads "(T'tazaveh)", as the catalogue spells it
const TRUMAH = shab('2026-02-21', "T'rumah", D21, 0, 1, "T'tazaveh", H, FEB26, 4);
const TTZAVEH = shab('2027-02-20', "T'tzaveh", D21, 0, 1, 'Ki Tissa', H, FEB27, 4);
const KITISSA = shab('2027-02-27', 'Ki Tissa', D21, 0, 0, 'Vayakhel', MOST, FEB27, 5);
const KITISSA1 = shab('2027-02-27', 'Ki Tissa', D21, 0, 1, 'Vayakhel', MOST, FEB27, 5);
const VAYAKHEL3 = shab('2035-03-03', 'Vayakhel', D20, 8, 3, "P'kudei", MOST_VAY, MAR35, 8);
const VAYAKHEL = shab('2035-03-03', 'Vayakhel', D20, 8, 0, "P'kudei", MOST_VAY, MAR35, 8);
// b201-13-picker.png: Tzav 2026 is Shabbat HaGadol (Pesach 2-Apr-2026)
const TZAV = shab('2026-03-28', 'Tzav', D21, 0, 1, "Sh'mini", ['Haftarah: Shabbat HaGadol'], MAR26, 1);
const TAZMETZ3 = shab('2028-04-29', "Tazria+M'tzora", D20, 1, 3, 'Acharei', H, APR28, 3);
const TAZMETZ = shab('2028-04-29', "Tazria+M'tzora", D20, 1, 0, 'Acharei', H, APR28, 3);
const TAZRIA2 = shab('2027-04-10', 'Tazria', D21, 0, 2, "M'tzora", H, APR27, 4);
const BHARBCH3 = shab('2026-05-09', "B'har+B'chukotai", D21, 0, 3, "B'midbar", H, MAR26, 8);

/** the row's other lines (both groups) on the case's cycle, and for a cycle line (a "Shabbat..." line) the same row's Torah line
 *  on each other cycle year */
const isCycleLine = (text: string) => /^Shabbat( Triennial year \d)?$|\(Shabbat [^)]*\)$/.test(text);
const mk = (k: string, f: string, row: Row, rs: string[], size: [number, number, number, string], more: Other[] = []): Case => {
  const text = row.cycle ? `Shabbat Triennial year ${row.cycle}` : 'Shabbat';
  return { k, f, bytes: size[0], last: size[1], ends: size[2], sha: size[3], row, text, type: 'Torah',
    tabs: rs.map((r, i) => `${TORAH_K[i]}=${r}`), labels: SEVEN.slice(0, rs.length), top: top(rs),
    details: [`${row.label}: ${text}`, 'Torah', RULE, ...rs.map((r, i) => `${TORAH_D[i]}: ${r}`)], neighbours: more };
};
const CASES: Case[] = [
  mk('1-shmot-tri1', 'b201-1-shmot-triennial-1-binder.txt', SHMOT,
    ['EXO1:1-1:7', 'EXO1:8-1:12', 'EXO1:13-1:17', 'EXO1:18-1:22', 'EXO2:1-2:10', 'EXO2:11-2:15', 'EXO2:16-2:25', 'EXO2:23-2:25'], [95849, 2448, 50, 'b737c221a587ed60ea836f8d12446241f55379715b3710b7bcd28e5484672e18']),
  mk('2-vaeira-tri1', 'b201-2-vaeira-triennial-1-binder.txt', VAEIRA,
    ['EXO6:2-6:5', 'EXO6:6-6:9', 'EXO6:10-6:13', 'EXO6:14-6:19', 'EXO6:20-6:25', 'EXO6:26-6:28', 'EXO6:29-7:7', 'EXO7:5-7:7'], [78525, 2006, 39, '30bc1c556024d6ab26d9393c6415a1dea67cab7f96142b56253a86af68a53798']),
  mk('3-bo-tri1', 'b201-3-bo-triennial-1-binder.txt', BO,
    ['EXO10:1-10:3', 'EXO10:4-10:6', 'EXO10:7-10:11', 'EXO10:12-10:15', 'EXO10:16-10:23', 'EXO10:24-10:29', 'EXO11:1-11:3', 'EXO11:1-11:3'], [89915, 2309, 35, 'b8bdd7c463452afce1e02c96b23a5cfd2abb4d2de08d8cc9de00b99934e67de6']),
  mk('4-bshalach-tri1', 'b201-4-bshalach-triennial-1-binder.txt', BSHALACH1,
    ['EXO13:17-13:22', 'EXO14:1-14:4', 'EXO14:5-14:8', 'EXO14:9-14:14', 'EXO14:15-14:20', 'EXO14:21-14:25', 'EXO14:26-15:26', 'EXO15:22-15:26'], [149354, 3816, 68, '17d28b046d62a70d3b36becda34eeb460a0ac775551c671a800ada0ec98a4dde']),
  mk('5-bshalach', 'b201-5-bshalach-shabbat-binder.txt', BSHALACH,
    ['EXO13:17-14:8', 'EXO14:9-14:14', 'EXO14:15-14:25', 'EXO14:26-15:26', 'EXO15:27-16:10', 'EXO16:11-16:36', 'EXO17:1-17:16', 'EXO17:14-17:16'], [267097, 6812, 119, '98ad3bd94a556fe9f6a4164933e8936aec907e51f457a788780dc81b33991bf4']),
  mk('6-yitro-tri1', 'b201-6-yitro-triennial-1-binder.txt', YITRO,
    ['EXO18:1-18:4', 'EXO18:5-18:8', 'EXO18:9-18:12', 'EXO18:13-18:16', 'EXO18:17-18:19', 'EXO18:20-18:23', 'EXO18:24-18:27', 'EXO18:24-18:27'], [68661, 1771, 31, '85e4fdaf40298b36b41dcb9564738800c1549e55b5d58767acf12157aba53bbe']),
  mk('7-trumah-tri1', 'b201-7-trumah-triennial-1-binder.txt', TRUMAH,
    ['EXO25:1-25:5', 'EXO25:6-25:9', 'EXO25:10-25:16', 'EXO25:17-25:22', 'EXO25:23-25:30', 'EXO25:31-25:33', 'EXO25:34-25:40', 'EXO25:37-25:40'], [76410, 1979, 44, 'e45aee6df19e8c675c64ba1c8710e362712d096e6697d92db4bd375bcfb34b2d']),
  mk('8-ttzaveh-tri1-2027', 'b201-8-ttzaveh-triennial-1-2027-binder.txt', TTZAVEH,
    ['EXO27:20-28:5', 'EXO28:6-28:9', 'EXO28:10-28:12', 'EXO28:13-28:17', 'EXO28:18-28:21', 'EXO28:22-28:25', 'EXO28:26-28:30', 'EXO28:28-28:30'], [83014, 2146, 35, '2cbe3a571bc745045ec64b61707a76abc4efc2b00b13105f8db991405c44641c']),
  mk('9-ki-tissa-2027', 'b201-9-ki-tissa-shabbat-2027-binder.txt', KITISSA,
    ['EXO30:11-31:17', 'EXO31:18-33:11', 'EXO33:12-33:16', 'EXO33:17-33:23', 'EXO34:1-34:9', 'EXO34:10-34:26', 'EXO34:27-34:35', 'EXO34:33-34:35'], [313043, 7998, 142, 'cd105f0ddbec776264da771a67c3e9d5083459a6a88d65060ab469d632ff36d3']),
  mk('10-ki-tissa-tri1-2027', 'b201-10-ki-tissa-triennial-1-2027-binder.txt', KITISSA1,
    ['EXO30:11-30:13', 'EXO30:14-30:16', 'EXO30:17-30:21', 'EXO30:22-30:33', 'EXO30:34-30:38', 'EXO31:1-31:11', 'EXO31:12-31:17', 'EXO31:15-31:17'], [91701, 2347, 48, 'f9726406d9dda09288f6bd8fd2415719bd80b5c938366a9138938a066f2ca2f1']),
  mk('11-vayakhel-tri3-2035', 'b201-11-vayakhel-triennial-3-2035-binder.txt', VAYAKHEL3,
    ['EXO36:20-36:30', 'EXO36:31-36:38', 'EXO37:1-37:16', 'EXO37:17-37:24', 'EXO37:25-37:29', 'EXO38:1-38:8', 'EXO38:9-38:20', 'EXO38:18-38:20'], [144125, 3690, 71, '8d4a7c1b1fe2019941c3fe8eaf6d43eff0065dee1f103dbab0872e04a6e43900']),
  mk('12-vayakhel-2035', 'b201-12-vayakhel-shabbat-2035-binder.txt', VAYAKHEL,
    ['EXO35:1-35:20', 'EXO35:21-35:29', 'EXO35:30-36:7', 'EXO36:8-36:19', 'EXO36:20-37:16', 'EXO37:17-37:29', 'EXO38:1-38:20', 'EXO38:18-38:20'], [263014, 6711, 125, 'c9343764902ad0cf22c673edd395c004f9ff12ea46600fafc50eee6a731c688b']),
  mk('13-tzav-tri1', 'b201-13-tzav-triennial-1-binder.txt', TZAV,
    ['LEV6:1-6:3', 'LEV6:4-6:6', 'LEV6:7-6:11', 'LEV6:12-6:16', 'LEV6:17-6:23', 'LEV7:1-7:6', 'LEV7:7-7:10', 'LEV7:7-7:10'], [71290, 1824, 37, 'b71d80879b163423618f0d64d2a6188d883a75b01f72c79f7662ed5ba858ae00']),
  mk('14-tazria-metzora-tri3-2028', 'b201-14-tazria-metzora-triennial-3-2028-binder.txt', TAZMETZ3,
    ['LEV14:33-14:38', 'LEV14:39-14:47', 'LEV14:48-14:53', 'LEV14:54-15:7', 'LEV15:8-15:15', 'LEV15:16-15:28', 'LEV15:29-15:33', 'LEV15:31-15:33'], [122192, 3112, 61, 'adfc9e02f70e1bc15c2b4fb22766c59f069e716f4b1993532cb61f38a3bb579d']),
  mk('15-tazria-metzora-2028', 'b201-15-tazria-metzora-shabbat-2028-binder.txt', TAZMETZ,
    ['LEV12:1-13:23', 'LEV13:24-13:39', 'LEV13:40-13:54', 'LEV13:55-14:20', 'LEV14:21-14:32', 'LEV14:33-15:15', 'LEV15:16-15:33', 'LEV15:31-15:33'], [354817, 9058, 160, '811dcdf46ddb152f661e1fc27215e36b57a6aeffe11c03c3cee0394e3e2a3a4e']),
  mk('16-tazria-tri2-2027', 'b201-16-tazria-triennial-2-2027-binder.txt', TAZRIA2,
    ['LEV13:29-13:34', 'LEV13:35-13:39', 'LEV13:40-13:42', 'LEV13:43-13:46', 'LEV13:47-13:50', 'LEV13:51-13:54', 'LEV13:55-13:59', 'LEV13:57-13:59'], [78759, 2050, 34, '301a3ecd727d42e036d89e23470374ad198149ced0272f28c734b66ac9220671']),
  mk('17-bhar-bchukotai-tri3', 'b201-17-bhar-bchukotai-triennial-3-binder.txt', BHARBCH3,
    ['LEV27:1-27:4', 'LEV27:5-27:8', 'LEV27:9-27:15', 'LEV27:16-27:21', 'LEV27:22-27:25', 'LEV27:26-27:28', 'LEV27:29-27:34', 'LEV27:32-27:34'], [75461, 1944, 37, '162e2deb8eafdd2f2f69b5ec4667646095e1f273f480656140d56a687f14ae73']),
];
const ROWS = CASES.map((c) => c.row);
/** neighbour lines that sing the captured string too (pinned equal, not red); found by the red check below, which pins every
 *  equal neighbour here. */
const SAME: [string, Other][] = [];
const TITLE = 'b201: phase 3, seventeen Exodus and Leviticus Shabbat readings whole in Binder (thirteen Triennial lines, four Annual: B\'shalach with the Song of the Sea, Ki Tissa, Vayakhel, Tazria+M\'tzora)';

// ---- the shared body (speak-b200's, with each row's own capture day) ----
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => line(c.row, c.text, c.row.cycle);
const otherOf = (c: Case, n: Other) => line(n.iso ? { ...c.row, iso: n.iso, label: n.label ?? c.row.label } : c.row, n.text, n.cycle ?? c.row.cycle);
const rangeOn = (o: number, day: string, loc: Locale = 'diaspora') => pickerRange(absFromIso(day), o, loc);
const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const rowsIn = (o: number, day: string, loc: Locale = 'diaspora') => { const r = rangeOn(o, day, loc); return pickerRows(r.from, r.to, loc, 'all').map((x) => `${x.label} ${x.dates}`); };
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
  it(`the ranges and rows each pick was made in, each on its own capture day (pinned, not the clock)`, () => {
    for (const [day, o, want] of RANGES) expect(lab(rangeOn(o, day)), `offset ${o} on ${day}`).toBe(want);
    for (const row of ROWS) {
      const rs = rowsIn(row.off, row.day, row.loc), i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} ${row.iso}`).toEqual(row.around);
    }
    // every row was picked in one of the pinned ranges, on that range's day
    for (const row of ROWS) expect(RANGES.some(([d, o]) => d === row.day && o === row.off), `${row.label} ${row.iso}`).toBe(true);
    // red: the other day shows other ranges (the 20-Dec default is 30-Nov-2025..9-Jan-2028, range-ref-default-20dec.png, AE 2274 against
    // the 21-Dec headers); the neighbouring offsets are other ranges
    for (const [day, o, want] of RANGES) {
      const other = day === D20 ? D21 : D20;
      expect(lab(rangeOn(o, other)), `offset ${o} on ${other}`).not.toBe(want);
      for (const x of [o - 1, o + 1]) expect(lab(rangeOn(x, day)), `offset ${x} on ${day}`).not.toBe(want);
    }
    expect(lab(rangeOn(0, D20))).toBe('30-Nov.-2025..9-Jan.-2028');
    // the rows picked from another range are in no default range of their day (they need the clicks); +8 years is eight clicks
    for (const row of ROWS.filter((r) => r.off !== 0)) expect(rowsIn(0, row.day, row.loc), row.label).not.toContain(row.around[row.at]);
    for (const o of [6, 7]) expect(rowsIn(o, D20), `offset ${o}`).not.toContain(VAYAKHEL.around[VAYAKHEL.at]);
    // the 21-Dec default range starts a day later than 20-Dec's: the rows differ, so each default item is pinned on 21-Dec
    expect(rowsIn(0, D21)).not.toEqual(rowsIn(0, D20));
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
    expect(tri.length).toBe(13);
    for (const r of tri) for (const cy of [1, 2, 3] as const) expect(groupsOf(r, cy)[0], `${r.label} ${cy}`).toContain(`Shabbat Triennial year ${cy}`);
    expect(seen).toBeGreaterThanOrEqual(3 * tri.length);
  });
  it('pinned equal: neighbour lines that sing the captured string', () => {
    for (const [k, n] of SAME) {
      const c = caseOf(k);
      expect(neighboursOf(c), k).toContainEqual(n);
      expect(report(play(otherOf(c, n)), golden(c.f)), `${k} vs ${JSON.stringify(n)}`).toBe('byte-identical');
    }
  });
  // ---- R-A11-ROUND (items 6 and 9): A11's short note is one rounding of d × 15/4 ----
  const roundOff = <T,>(f: () => T): T => { A11_ROUND.on = false; try { return f(); } finally { A11_ROUND.on = true; } };
  it('R-A11-ROUND red/green on b201-6 and b201-9: Exo 18:7 and 33:8 HF/)O75HEL/FH (SILLUQ `^g8 f8 c3`), the chataf HE sings c3 passed on as e 326 (11.25 -> 11), not s. 245 (Round(3 x 5/4) x 3 = 12)', () => {
    // the arithmetic: the codes whose duration LETTER the two roundings part on are 1 (q vs q.) and 3 (e vs s.); 6 rounds its
    // tie up (22.5 -> 23, t.: b2-3's chataf HE, 122 ms)
    const old = (d: number) => Math.floor((d * 5) / 4 + 0.5) * 3;
    const codes = Array.from({ length: 24 }, (_, i) => i + 1);
    expect(codes.filter((d) => durationToken(a11Dur(String(d))) !== durationToken(old(d)))).toEqual([1, 3]);
    expect([a11Dur('3'), old(3), a11Dur('5'), a11Dur('6'), old(6), a11Dur('8')]).toEqual([11, 12, 19, 23, 24, 30]);
    expect([durationToken(11), durationToken(12), durationToken(23)]).toEqual(['e', 's.', 't.']);
    expect(roundOff(() => a11Dur('3'))).toBe(12);
    for (const [k, at] of [['6-yitro-tri1', 368], ['9-ki-tissa-2027', 4921]] as const) {
      const c = caseOf(k), g = golden(c.f), gm = splitMarks(g).marks;
      // the golden: HA | 'O f 185 e | HE c 138 e 326 | LAH c 138 q 652, the verse's end
      expect(gm.slice(at - 2, at + 2).map(strip), k).toEqual(['[H <0,207>AH<326,207> ]', "[AL<0,185>'O <326,185> ]", '[H <0,138>E1<326,138> ]',
        '[L <0,138>AH<652,138>.]']);
      // green: the rule
      expect(report(play(optOf(c)), g), k).toBe('byte-identical');
      // red: the older rounding sings s. 245 on the HE, at that one mark only
      const off = roundOff(() => play(optOf(c))), om = splitMarks(off).marks;
      expect(firstDiff(off, g)?.mark, k).toBe(at);
      expect(strip(om[at]), k).toBe('[H <0,138>E1<245,138> ]');
      expect(om.length, k).toBe(gm.length);
      expect(om.filter((m, i) => m !== gm[i]).length, k).toBe(1);
    }
    // Common Melody's `^g8 a6 f5` sings the same word with s 163 under either rounding (b151-3 Exo 18:7, b179-2 Exo 33:8, gated there)
    expect([a11Dur('5'), old(5)]).toEqual([19, 18]);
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
