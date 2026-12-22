// THE b203 GATE (reference batch 203, 2026-12-21: tt-handoff/shots/b203/README.txt, SHA256SUMS verified (138 files); copies in
// tests/fixtures/golden/b203-*). The eighth batch of phase 3 of the verify plan (docs/verify-plan.md): readings played whole in
// "Ashkenazic - Binder" (set in What you hear on the Torah list; *-style.png, all seventeen melody boxes pixel-identical). TT6 6.0.422
// under Wine, a fresh launch per capture, defaults (Accent blank), every tab ticked, toolbar Play from the first tab's w1 to the end,
// one speak call each (.times: one line each; the reference does not wait real time after Play), All Readings, Diaspora. CAPTURE DAY
// 2026-12-21 (06:57-09:57 UTC), pinned, not the clock: every item picked in the default range 1-Dec.-2025..10-Jan.-2028
// (range-b203-N.png = range-ref-default-21dec.png, AE 0). Triennial items: the row selected first, then the cycle dropdown (year N;
// the picker shot shows the cycle box). Each item is opened from the picker row and line *-picker.png shows (rowOptions, Details =
// our tabs, *-top.png = the tab row).
//    1  Vayeira 31-Oct-2026 "Shabbat afternoon (Chayei Sarah)" (Gen 23:1-16)                           31,419 B  marks 0..817
//    2  Chayei Sarah 7-Nov-2026 "Shabbat afternoon (Tol'dot)" (Gen 25:19-26:5)                        41,895 B  marks 0..1084
//    3  Yitro 7-Feb-2026 "Shabbat Triennial year 2" (Exo 19:1-20:23)                                 110,820 B  marks 0..2834
//    4  Yitro 7-Feb-2026 "Shabbat" (Exo 18:1-20:23; the Ten Commandments)                            177,306 B  marks 0..4529
//    5  Mishpatim 6-Feb-2027 "Shabbat Triennial year 2" (Exo 22:4-23:19)                              88,507 B  marks 0..2275
//    6  Mishpatim 6-Feb-2027 "Shabbat Triennial year 3" (Exo 23:20-24:18)                             75,433 B  marks 0..1941
//    7  T'rumah 21-Feb-2026 "Shabbat: Shlishi at Exodus 25:31" (Exo 25:1-27:19)                      199,039 B  marks 0..5106
//    8  T'rumah 21-Feb-2026 "Shabbat Triennial year 2" (Exo 26:1-30)                                  73,282 B  marks 0..1892
//    9  T'rumah 21-Feb-2026 "Shabbat Triennial year 3" (Exo 26:31-27:19)                              60,762 B  marks 0..1570
//   10  P'kudei 13-Mar-2027 "Shabbat" (Exo 38:21-40:38)                                               194,011 B  marks 0..4950
//   11  Vayikra 21-Mar-2026 "Shabbat" (Lev 1:1-5:26)                                                  264,111 B  marks 0..6730
//   12  Vayikra 21-Mar-2026 "Shabbat Triennial year 2" (Lev 3:1-4:26)                                103,969 B  marks 0..2657
//   13  Vayikra 21-Mar-2026 "Shabbat Triennial year 3" (Lev 4:27-5:26)                                94,978 B  marks 0..2446
//   14  Tazria 10-Apr-2027 "Shabbat Triennial year 3" (Lev 12:1-13:28)                                88,166 B  marks 0..2277
//   15  B'har 22-May-2027 "Shabbat Triennial year 3" (Lev 25:1-28)                                    65,642 B  marks 0..1706
//   16  B'har 22-May-2027 "Shabbat Triennial year 2" (Lev 25:29-26:2)                                 63,968 B  marks 0..1656
//   17  B'har+B'chukotai 9-May-2026 "Shabbat" (Lev 25:1-27:34)                                       284,049 B  marks 0..7252
// Results: docs/OBSERVED.md "reference batch 203".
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

/** CAPTURE DAY (pinned, not the clock) and the range of that day the items were picked in */
const DAY = '2026-12-21';
const RANGES: Record<number, string> = { 0: '1-Dec.-2025..10-Jan.-2028' };
const RULE = '---------------------';
const TORAH_D = ['Kohen', 'Levi', 'Shlishi', 'Revii', 'Chamishi', 'Shishi', 'Shvii', 'Maftir'];
const TORAH_K = ['KOHEN', 'LEVI', 'SHLISHI', 'REVII', 'CHAMISHI', 'SHISHI', 'SHVII', 'MAFTIR'];
const SEVEN = ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir'];
const BOOK: Record<string, string> = { GEN: 'Gen', EXO: 'Exo', LEV: 'Lev' };
/** the tab row's ranges as the *-top.png shots show them ("Exo. 18:1-18:12") */
const top = (rs: string[]) => rs.map((r) => { const [a, b] = r.slice(3).split('-'); return `${BOOK[r.slice(0, 3)]}. ${a}-${b}`; });

const D = { loc: 'diaspora' as Locale };
// b203-1 and 2-picker.png: Simchat Torah to Chanukah 2026 (the D'varim/Deuteronomy and B'reisheet/Genesis headers left out)
const NOV26 = ['Simchat Torah 4-Oct-2026', "B'reisheet 10-Oct-2026", 'Rosh Chodesh Heshvan 11-Oct-2026/12-Oct-2026', 'Noach 17-Oct-2026', "Lech L'cha 24-Oct-2026",
  'Vayeira 31-Oct-2026', 'Chayei Sarah 7-Nov-2026', 'Rosh Chodesh Kislev 10-Nov-2026/11-Nov-2026', "Tol'dot 14-Nov-2026", 'Vayeitzei 21-Nov-2026',
  'Vayishlach 28-Nov-2026', 'Vayeishev 5-Dec-2026', 'Chanukah 5-Dec-2026 > 12-Dec-2026'];
// b203-3 and 4-picker.png: Vaychi to Purim 2026 (the B'reisheet/Genesis and Sh'mot/Exodus headers left out)
const JAN26 = ['Vaychi 3-Jan-2026', "Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026", 'Rosh Chodesh Shevat 19-Jan-2026', 'Bo 24-Jan-2026', "B'shalach 31-Jan-2026",
  'Yitro 7-Feb-2026', 'Mishpatim 14-Feb-2026', 'Rosh Chodesh Adar 17-Feb-2026/18-Feb-2026', "T'rumah 21-Feb-2026", "T'tzaveh 28-Feb-2026", 'Fast of Esther 2-Mar-2026',
  'Purim 3-Mar-2026'];
// b203-5 and 6-picker.png: Yitro to Tzav 2027 (the Vayikra/Leviticus header left out)
const FEB27 = ['Yitro 30-Jan-2027', 'Mishpatim 6-Feb-2027', 'Rosh Chodesh Adar I 7-Feb-2027/8-Feb-2027', "T'rumah 13-Feb-2027", "T'tzaveh 20-Feb-2027",
  'Ki Tissa 27-Feb-2027', 'Vayakhel 6-Mar-2027', 'Rosh Chodesh Adar II 9-Mar-2027/10-Mar-2027', "P'kudei 13-Mar-2027", 'Vayikra 20-Mar-2027',
  'Fast of Esther 22-Mar-2027', 'Purim 23-Mar-2027', 'Tzav 27-Mar-2027'];
// b203-7, 8 and 9-picker.png: B'shalach to Tzav 2026 (the Vayikra/Leviticus header left out)
const FEB26 = ["B'shalach 31-Jan-2026", 'Yitro 7-Feb-2026', 'Mishpatim 14-Feb-2026', 'Rosh Chodesh Adar 17-Feb-2026/18-Feb-2026', "T'rumah 21-Feb-2026",
  "T'tzaveh 28-Feb-2026", 'Fast of Esther 2-Mar-2026', 'Purim 3-Mar-2026', 'Ki Tissa 7-Mar-2026', "Vayakhel+P'kudei 14-Mar-2026", 'Rosh Chodesh Nisan 19-Mar-2026',
  'Vayikra 21-Mar-2026', 'Tzav 28-Mar-2026'];
// b203-10-picker.png: Vayakhel to Acharei 2027 (the Vayikra/Leviticus header left out)
const MAR27 = ['Vayakhel 6-Mar-2027', 'Rosh Chodesh Adar II 9-Mar-2027/10-Mar-2027', "P'kudei 13-Mar-2027", 'Vayikra 20-Mar-2027', 'Fast of Esther 22-Mar-2027',
  'Purim 23-Mar-2027', 'Tzav 27-Mar-2027', "Sh'mini 3-Apr-2027", 'Rosh Chodesh Nisan 8-Apr-2027', 'Tazria 10-Apr-2027', "M'tzora 17-Apr-2027",
  'Pesach 22-Apr-2027 > 29-Apr-2027', 'Acharei 1-May-2027'];
// b203-11, 12, 13 and 17-picker.png: Vayikra to Nasso 2026 (the B'midbar/Numbers header left out)
const APR26 = ['Vayikra 21-Mar-2026', 'Tzav 28-Mar-2026', 'Pesach 2-Apr-2026 > 9-Apr-2026', "Sh'mini 11-Apr-2026", 'Rosh Chodesh Iyyar 17-Apr-2026/18-Apr-2026',
  "Tazria+M'tzora 18-Apr-2026", "Acharei+K'doshim 25-Apr-2026", 'Emor 2-May-2026', "B'har+B'chukotai 9-May-2026", "B'midbar 16-May-2026",
  'Rosh Chodesh Sivan 17-May-2026', 'Shavuot 22-May-2026/23-May-2026', 'Nasso 30-May-2026'];
// b203-14-picker.png: Purim to B'chukotai 2027
const APR27 = ['Purim 23-Mar-2027', 'Tzav 27-Mar-2027', "Sh'mini 3-Apr-2027", 'Rosh Chodesh Nisan 8-Apr-2027', 'Tazria 10-Apr-2027', "M'tzora 17-Apr-2027",
  'Pesach 22-Apr-2027 > 29-Apr-2027', 'Acharei 1-May-2027', 'Rosh Chodesh Iyyar 7-May-2027/8-May-2027', "K'doshim 8-May-2027", 'Emor 15-May-2027',
  "B'har 22-May-2027", "B'chukotai 29-May-2027"];
// b203-15 and 16-picker.png: Pesach to Sh'lach 2027 (the B'midbar/Numbers header left out)
const MAY27 = ['Pesach 22-Apr-2027 > 29-Apr-2027', 'Acharei 1-May-2027', 'Rosh Chodesh Iyyar 7-May-2027/8-May-2027', "K'doshim 8-May-2027", 'Emor 15-May-2027',
  "B'har 22-May-2027", "B'chukotai 29-May-2027", "B'midbar 5-Jun-2027", 'Rosh Chodesh Sivan 6-Jun-2027', 'Shavuot 11-Jun-2027/12-Jun-2027', 'Nasso 19-Jun-2027',
  "B'ha'alotcha 26-Jun-2027", "Sh'lach 3-Jul-2027"];

/** a Shabbat row as its picker shot shows it: the Torah lines (the first on the cycle set), and the haftarot */
const shab = (iso: string, label: string, cycle: Cycle, torah: string[], haf: string[], around: string[], at: number): Row => ({
  ...D, iso, label, off: 0, cycle, shown: [[`Torah readings (${label})`, ...torah], [`Haftarah readings (${label})`, ...haf]], around, at });
const T2 = 'Shabbat Triennial year 2', T3 = 'Shabbat Triennial year 3';
const tor = (first: string, after: string) => [first, `Shabbat afternoon (${after})`, 'Weekday'];
const H = ['Haftarah'];
const VAYEIRA = shab('2026-10-31', 'Vayeira', 0, tor('Shabbat', 'Chayei Sarah'), ['Haftarah: Most Ashkenazim', 'Haftarah: Sephardim and Frankfurt a.M.'], NOV26, 5);
const CHAYEI = shab('2026-11-07', 'Chayei Sarah', 0, tor('Shabbat', "Tol'dot"), H, NOV26, 6);
const YITRO_H = ['Haftarah: Most Ashkenazim', 'Haftarah: Sephardim and Chabad'];
const YITRO2 = shab('2026-02-07', 'Yitro', 2, tor(T2, 'Mishpatim'), YITRO_H, JAN26, 6);
const YITRO = shab('2026-02-07', 'Yitro', 0, tor('Shabbat', 'Mishpatim'), YITRO_H, JAN26, 6);
// b203-5 and 6-picker.png: Mishpatim 2027 falls on Shabbat Erev Rosh Chodesh Adar I (its one haftarah line)
const MISHP_H = ['Haftarah: Shabbat Erev Rosh Chodesh'];
const MISHPATIM2 = shab('2027-02-06', 'Mishpatim', 2, tor(T2, "T'rumah"), MISHP_H, FEB27, 1);
const MISHPATIM3 = shab('2027-02-06', 'Mishpatim', 3, tor(T3, "T'rumah"), MISHP_H, FEB27, 1);
// b203-7-picker.png: the Annual list has two Shabbat lines (where Shlishi starts); the afternoon line reads "(T'tazaveh)", as the
// catalogue spells it
const TRUMAH = shab('2026-02-21', "T'rumah", 0, ['Shabbat: Shlishi at Exodus 25:31', 'Shabbat: Shlishi at Exodus 26:1', "Shabbat afternoon (T'tazaveh)", 'Weekday'],
  H, FEB26, 4);
const TRUMAH2 = shab('2026-02-21', "T'rumah", 2, tor(T2, "T'tazaveh"), H, FEB26, 4);
const TRUMAH3 = shab('2026-02-21', "T'rumah", 3, tor(T3, "T'tazaveh"), H, FEB26, 4);
const PKUDEI = shab('2027-03-13', "P'kudei", 0, tor('Shabbat', 'Vayikra'), ['Haftarah: Ashkenazim', 'Haftarah: Sephardim'], MAR27, 2);
const VAYIKRA = shab('2026-03-21', 'Vayikra', 0, tor('Shabbat', 'Tzav'), H, APR26, 0);
const VAYIKRA2 = shab('2026-03-21', 'Vayikra', 2, tor(T2, 'Tzav'), H, APR26, 0);
const VAYIKRA3 = shab('2026-03-21', 'Vayikra', 3, tor(T3, 'Tzav'), H, APR26, 0);
const TAZRIA3 = shab('2027-04-10', 'Tazria', 3, tor(T3, "M'tzora"), H, APR27, 4);
const BHAR_H = ['Haftarah: Most Ashkenazim and Sephardim', 'Haftarah: Chabad'];
const BHAR3 = shab('2027-05-22', "B'har", 3, tor(T3, "B'chukotai"), BHAR_H, MAY27, 5);
const BHAR2 = shab('2027-05-22', "B'har", 2, tor(T2, "B'chukotai"), BHAR_H, MAY27, 5);
const BHBCH = shab('2026-05-09', "B'har+B'chukotai", 0, tor('Shabbat', "B'midbar"), H, APR26, 8);

/** the row's other lines (both groups) on the case's cycle, and for a cycle line (a "Shabbat..." line, T'rumah's "Shabbat: Shlishi
 *  at ..." lines too) the same row's Torah line on each other cycle year */
const isCycleLine = (text: string) => /^Shabbat( Triennial year \d)?$|^Shabbat: Shlishi at |\(Shabbat [^)]*\)$/.test(text);
const mk = (k: string, f: string, row: Row, text: string, rs: string[], size: [number, number, number, string], more: Other[] = []): Case => ({
  k, f, bytes: size[0], last: size[1], ends: size[2], sha: size[3], row, text, type: 'Torah',
  tabs: rs.map((r, i) => `${TORAH_K[i]}=${r}`), labels: SEVEN.slice(0, rs.length), top: top(rs),
  details: [`${row.label}: ${text}`, 'Torah', RULE, ...rs.map((r, i) => `${TORAH_D[i]}: ${r}`)], neighbours: more });
const CASES: Case[] = [
  mk('1-vayeira-afternoon', 'b203-1-vayeira-shabbat-afternoon-binder.txt', VAYEIRA, 'Shabbat afternoon (Chayei Sarah)',
    ['GEN23:1-23:7', 'GEN23:8-23:12', 'GEN23:13-23:16'], [31419, 817, 16, '6bb4150a5bf5ceba30b5c38e0ac8da1747aee0082fd3e2403ec8205a5c9f80e2']),
  mk('2-chayei-sarah-afternoon', 'b203-2-chayei-sarah-shabbat-afternoon-binder.txt', CHAYEI, "Shabbat afternoon (Tol'dot)",
    ['GEN25:19-25:22', 'GEN25:23-25:26', 'GEN25:27-26:5'], [41895, 1084, 21, '1a4c2e67f685f8de80914725f57c4ebb42c113022c098496bd60b28753ec2085']),
  mk('3-yitro-tri2', 'b203-3-yitro-triennial-2-binder.txt', YITRO2, T2,
    ['EXO19:1-19:6', 'EXO19:7-19:9', 'EXO19:10-19:13', 'EXO19:14-19:19', 'EXO19:20-20:14', 'EXO20:15-20:18', 'EXO20:19-20:23', 'EXO20:21-20:23'], [110820, 2834, 47, 'db462155443e758af08dc3c0fec9df0c771738cc0131e0256f9044d7e06b98db']),
  mk('4-yitro', 'b203-4-yitro-shabbat-binder.txt', YITRO, 'Shabbat',
    ['EXO18:1-18:12', 'EXO18:13-18:23', 'EXO18:24-18:27', 'EXO19:1-19:6', 'EXO19:7-19:19', 'EXO19:20-20:14', 'EXO20:15-20:23', 'EXO20:19-20:23'], [177306, 4529, 76, 'cd265d5efdf77bcf0a663ae8f57b68f25035c07c752eb15379d8a4e0ed2073c1']),
  mk('5-mishpatim-tri2-2027', 'b203-5-mishpatim-triennial-2-2027-binder.txt', MISHPATIM2, T2,
    ['EXO22:4-22:8', 'EXO22:9-22:12', 'EXO22:13-22:18', 'EXO22:19-22:26', 'EXO22:27-23:5', 'EXO23:6-23:13', 'EXO23:14-23:19', 'EXO23:14-23:19'], [88507, 2275, 52, 'b28f8df6c7e2890dad5ecdfc12e1c5e7b45b60c2d7852dd65e1b2aa74b8a0893']),
  mk('6-mishpatim-tri3-2027', 'b203-6-mishpatim-triennial-3-2027-binder.txt', MISHPATIM3, T3,
    ['EXO23:20-23:25', 'EXO23:26-23:30', 'EXO23:31-23:33', 'EXO24:1-24:6', 'EXO24:7-24:11', 'EXO24:12-24:14', 'EXO24:15-24:18', 'EXO24:15-24:18'], [75433, 1941, 36, 'b43e4b5f5d67c823c4eaf80ef87f3b24b6f62b593f291b001b5fdb1dacc47152']),
  mk('7-trumah-shlishi-25_31', 'b203-7-trumah-shabbat-shlishi-25-31-binder.txt', TRUMAH, 'Shabbat: Shlishi at Exodus 25:31',
    ['EXO25:1-25:16', 'EXO25:17-25:30', 'EXO25:31-26:14', 'EXO26:15-26:30', 'EXO26:31-26:37', 'EXO27:1-27:8', 'EXO27:9-27:19', 'EXO27:17-27:19'], [199039, 5106, 99, '21ec3fb198fa6a9571ebccf5936802a8dbcf24702e4e2f08c76ac9d0f5773b25']),
  mk('8-trumah-tri2', 'b203-8-trumah-triennial-2-binder.txt', TRUMAH2, T2,
    ['EXO26:1-26:3', 'EXO26:4-26:6', 'EXO26:7-26:11', 'EXO26:12-26:14', 'EXO26:15-26:21', 'EXO26:22-26:25', 'EXO26:26-26:30', 'EXO26:26-26:30'], [73282, 1892, 35, '38ff92d0af8328b55bb32845e44ef72adf51f9bc2908dea2721a47da6e16d2de']),
  mk('9-trumah-tri3', 'b203-9-trumah-triennial-3-binder.txt', TRUMAH3, T3,
    ['EXO26:31-26:33', 'EXO26:34-26:37', 'EXO27:1-27:3', 'EXO27:4-27:8', 'EXO27:9-27:12', 'EXO27:13-27:16', 'EXO27:17-27:19', 'EXO27:17-27:19'], [60762, 1570, 29, '5ea7552840fcee4a5c1f1807bb7c712bc2dbac85952b73ee59f6a0006424f192']),
  mk('10-pkudei-2027', 'b203-10-pkudei-shabbat-2027-binder.txt', PKUDEI, 'Shabbat',
    ['EXO38:21-39:1', 'EXO39:2-39:21', 'EXO39:22-39:32', 'EXO39:33-39:43', 'EXO40:1-40:16', 'EXO40:17-40:27', 'EXO40:28-40:38', 'EXO40:34-40:38'], [194011, 4950, 97, '53097011bd18724b062d2c4d7dfe4a87aa51c96b535b0784663f1f841c640d51']),
  mk('11-vayikra', 'b203-11-vayikra-shabbat-binder.txt', VAYIKRA, 'Shabbat',
    ['LEV1:1-1:13', 'LEV1:14-2:6', 'LEV2:7-2:16', 'LEV3:1-3:17', 'LEV4:1-4:26', 'LEV4:27-5:10', 'LEV5:11-5:26', 'LEV5:24-5:26'], [264111, 6730, 114, 'b56e7e3ec7e628e79814b5b1c62576633a2f330983b06b1fddef4e8aeab8c0c8']),
  mk('12-vayikra-tri2', 'b203-12-vayikra-triennial-2-binder.txt', VAYIKRA2, T2,
    ['LEV3:1-3:5', 'LEV3:6-3:11', 'LEV3:12-3:17', 'LEV4:1-4:7', 'LEV4:8-4:12', 'LEV4:13-4:21', 'LEV4:22-4:26', 'LEV4:24-4:26'], [103969, 2657, 46, '1b1fcaa9895bbaef2a04165d2ef3f5b5e1be6e20a9554aaeeb7f71f085fc80a7']),
  mk('13-vayikra-tri3', 'b203-13-vayikra-triennial-3-binder.txt', VAYIKRA3, T3,
    ['LEV4:27-4:31', 'LEV4:32-4:35', 'LEV5:1-5:10', 'LEV5:11-5:13', 'LEV5:14-5:16', 'LEV5:17-5:19', 'LEV5:20-5:26', 'LEV5:24-5:26'], [94978, 2446, 38, '98d39666b53ad245e2dc899ae75bf9f5fce663531306fedb04a9fb407b9d8a25']),
  mk('14-tazria-tri3-2027', 'b203-14-tazria-triennial-3-2027-binder.txt', TAZRIA3, T3,
    ['LEV12:1-12:4', 'LEV12:5-12:8', 'LEV13:1-13:5', 'LEV13:6-13:8', 'LEV13:9-13:17', 'LEV13:18-13:23', 'LEV13:24-13:28', 'LEV13:26-13:28'], [88166, 2277, 39, '9fed5d218e5900de7ae1525df770c28c7ca5c9a58aad1eb01a36fb6c1b176844']),
  mk('15-bhar-tri3-2027', 'b203-15-bhar-triennial-3-2027-binder.txt', BHAR3, T3,
    ['LEV25:1-25:3', 'LEV25:4-25:7', 'LEV25:8-25:10', 'LEV25:11-25:13', 'LEV25:14-25:18', 'LEV25:19-25:24', 'LEV25:25-25:28', 'LEV25:25-25:28'], [65642, 1706, 32, 'e2c8db8f2d926bc7b6020fae61f0697026508e4fa13c6876717831765eb31b32']),
  mk('16-bhar-tri2-2027', 'b203-16-bhar-triennial-2-2027-binder.txt', BHAR2, T2,
    ['LEV25:29-25:34', 'LEV25:35-25:38', 'LEV25:39-25:43', 'LEV25:44-25:46', 'LEV25:47-25:50', 'LEV25:51-25:54', 'LEV25:55-26:2', 'LEV25:55-26:2'], [63968, 1656, 32, '43e209782a55ab5f4540a4ae0ba10b2f133a29779fa0cf73a68ce5af3f2f9f8a']),
  mk('17-bhar-bchukotai', 'b203-17-bhar-bchukotai-shabbat-binder.txt', BHBCH, 'Shabbat',
    ['LEV25:1-25:18', 'LEV25:19-25:28', 'LEV25:29-25:38', 'LEV25:39-26:9', 'LEV26:10-26:46', 'LEV27:1-27:15', 'LEV27:16-27:34', 'LEV27:32-27:34'], [284049, 7252, 138, 'cb40d3128f34abc7b2c427f35fe752ba8da1ff8ed9a9c2bc67f52151e312640f']),
];
const ROWS = CASES.map((c) => c.row);
/** neighbour lines that sing the captured string too (pinned equal, not red); found by the red check below, which pins every
 *  equal neighbour here. The same row's line on another Triennial year that the catalogue gives the same eight tabs (as b145 for
 *  Yitro): Yitro's year 3 (= year 2, EXO19:1-20:23, b203-3). */
const SAME: [string, Other][] = [['3-yitro-tri2', { text: 'Shabbat Triennial year 3', cycle: 3 }]];
const TITLE = 'b203: phase 3, seventeen Shabbat readings whole in Binder (two Genesis afternoons, Exodus and Leviticus Annual and Triennial lines; Yitro with the Ten Commandments)';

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
    expect(tri.length).toBe(10);
    for (const r of tri) for (const cy of [1, 2, 3] as const) expect(groupsOf(r, cy)[0], `${r.label} ${cy}`).toContain(`Shabbat Triennial year ${cy}`);
    expect(seen).toBeGreaterThanOrEqual(3 * tri.length);
  });
  it('pinned equal: neighbour lines that sing the captured string (the same tabs on another Triennial year)', () => {
    expect(SAME.length).toBe(1);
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

}, 1800000);
