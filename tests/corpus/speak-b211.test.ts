// THE b211 GATE (reference batch 211, 2026-12-22: tt-handoff/shots/b211/README.txt, SHA256SUMS verified (139 files); copies in
// tests/fixtures/golden/b211-*). The sixteenth batch of phase 3 of the verify plan (docs/verify-plan.md): seventeen Torah readings
// played whole in "Ashkenazic - Binder" (set in What you hear on the Torah list; *-style.png). TT6 6.0.422 under Wine, a fresh launch
// per capture, defaults (Accent blank), every tab ticked, toolbar Play from the first tab's w1 to the end, one speak call each (.times:
// one line each; the reference does not wait real time after Play), All Readings, Diaspora but item 17 (In Israel, the radio set in its
// picker shot).
// CAPTURE DAY 2026-12-22, pinned, not the clock: the default range 2-Dec.-2025..11-Jan.-2028 (range-b211-N.png =
// range-ref-default-22dec.png, AE 0; the same in Israel), item 1 at -2 years 23-Dec.-2023..31-Jan.-2026 (= range-ref-minus2y-22dec.png).
// Triennial items: the row selected first, then the cycle dropdown (years 1, 2 and 3; the picker shot shows the cycle box). Each item
// is opened from the picker row and line *-picker.png shows (rowOptions, Details = our tabs, *-top.png = the tab row).
//    1  K'doshim 11-May-2024 (-2 years) "Shabbat Triennial year 3" (Lev 19:23-20:27)                     97,836 B  marks 0..2506
//    2  Emor 2-May-2026 "Shabbat Triennial year 3" (Lev 23:23-24:23)                                      94,131 B  marks 0..2413
//    3  B'midbar 16-May-2026 "Shabbat" (Num 1:1-4:20)                                                    307,396 B  marks 0..7825
//    4  the same row, "Shabbat Triennial year 2" (Num 2:1-3:13)                                           89,995 B  marks 0..2314
//    5  the same row, "Shabbat Triennial year 3" (Num 3:14-4:20)                                         125,233 B  marks 0..3202
//    6  Nasso 30-May-2026 "Shabbat Triennial year 2" (Num 5:11-6:27; the Priestly Blessing in Shvii)     108,824 B  marks 0..2778
//    7  the same row, "Shabbat Triennial year 3" (Num 7:1-7:89; the twelve princes' offerings)           182,509 B  marks 0..4690
//    8  B'ha'alotcha 6-Jun-2026 "Shabbat" (Num 8:1-12:16; Num 10:35-36, the inverted nuns, opens Shishi)  297,541 B  marks 0..7607
//    9  the same row, "Shabbat Triennial year 2" (Num 9:15-10:34)                                         85,597 B  marks 0..2215
//   10  the same row, "Shabbat Triennial year 3" (Num 10:35-12:16; the inverted nuns open Kohen)         127,629 B  marks 0..3284
//   11  Sh'lach 13-Jun-2026 "Shabbat" (Num 13:1-15:41)                                                   247,764 B  marks 0..6320
//   12  the same row, "Shabbat Triennial year 2" (Num 14:8-15:7)                                         100,933 B  marks 0..2592
//   13  the same row, "Shabbat Triennial year 3" (Num 15:8-15:41)                                         78,363 B  marks 0..2011
//   14  Korach 20-Jun-2026 "Shabbat" (Num 16:1-18:32)                                                    228,131 B  marks 0..5826
//   15  the same row, "Shabbat Triennial year 2" (Num 16:20-17:24)                                        96,625 B  marks 0..2480
//   16  the same row, "Shabbat Triennial year 3" (Num 17:25-18:32)                                        95,759 B  marks 0..2454
//   17  Chukkat 20-Jun-2026, In Israel, "Shabbat Triennial year 1" (Num 19:1-20:13)                       98,123 B  marks 0..2519
// Results: docs/OBSERVED.md "reference batch 211".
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

/** CAPTURE DAY (pinned, not the clock) and the ranges of that day the items were picked in ([offset, location, label]) */
const DAY = '2026-12-22';
const RANGES: [number, Locale, string][] = [[0, 'diaspora', '2-Dec.-2025..11-Jan.-2028'], [-2, 'diaspora', '23-Dec.-2023..31-Jan.-2026'],
  [0, 'israel', '2-Dec.-2025..11-Jan.-2028']];
const RULE = '---------------------';
const TORAH_D = ['Kohen', 'Levi', 'Shlishi', 'Revii', 'Chamishi', 'Shishi', 'Shvii', 'Maftir'];
const TORAH_K = ['KOHEN', 'LEVI', 'SHLISHI', 'REVII', 'CHAMISHI', 'SHISHI', 'SHVII', 'MAFTIR'];
const SEVEN = ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir'];
const BOOK: Record<string, string> = { LEV: 'Lev', NUM: 'Num' };
/** the tab row's ranges as the *-top.png shots show them ("Num. 19:1-19:6") */
const top = (rs: string[]) => rs.map((r) => { const [a, b] = r.slice(3).split('-'); return `${BOOK[r.slice(0, 3)]}. ${a}-${b}`; });

const D = { loc: 'diaspora' as Locale };
// b211-1-picker.png, -2 years: Tazria to Nasso 2024 (the Vayikra/Leviticus and B'midbar/Numbers headers left out)
const APR24 = ['Tazria 13-Apr-2024', "M'tzora 20-Apr-2024", 'Pesach 23-Apr-2024 > 30-Apr-2024', 'Acharei 4-May-2024',
  'Rosh Chodesh Iyyar 8-May-2024/9-May-2024', "K'doshim 11-May-2024", 'Emor 18-May-2024', "B'har 25-May-2024", "B'chukotai 1-Jun-2024",
  'Rosh Chodesh Sivan 7-Jun-2024', "B'midbar 8-Jun-2024", 'Shavuot 12-Jun-2024/13-Jun-2024', 'Nasso 15-Jun-2024'];
// b211-2 to 5-picker.png: Acharei+K'doshim to the Fast of Tammuz 2026 (the Vayikra/Leviticus and B'midbar/Numbers headers left out)
const APR26 = ["Acharei+K'doshim 25-Apr-2026", 'Emor 2-May-2026', "B'har+B'chukotai 9-May-2026", "B'midbar 16-May-2026",
  'Rosh Chodesh Sivan 17-May-2026', 'Shavuot 22-May-2026/23-May-2026', 'Nasso 30-May-2026', "B'ha'alotcha 6-Jun-2026", "Sh'lach 13-Jun-2026",
  'Rosh Chodesh Tammuz 15-Jun-2026/16-Jun-2026', 'Korach 20-Jun-2026', 'Chukkat+Balak 27-Jun-2026', 'Fast of Tammuz 2-Jul-2026'];
// b211-6 to 16-picker.png: Shavuot to Tisha B'Av 2026 (the B'midbar/Numbers and D'varim/Deuteronomy headers left out)
const MAY26 = ['Shavuot 22-May-2026/23-May-2026', 'Nasso 30-May-2026', "B'ha'alotcha 6-Jun-2026", "Sh'lach 13-Jun-2026",
  'Rosh Chodesh Tammuz 15-Jun-2026/16-Jun-2026', 'Korach 20-Jun-2026', 'Chukkat+Balak 27-Jun-2026', 'Fast of Tammuz 2-Jul-2026',
  'Pinchas 4-Jul-2026', 'Mattot+Masei 11-Jul-2026', 'Rosh Chodesh Av 15-Jul-2026', "D'varim 18-Jul-2026", "Tisha B'Av 23-Jul-2026"];
// b211-17-picker.png, In Israel: Chukkat to Shoftim 2026 (Chukkat and Balak apart; the D'varim/Deuteronomy header left out)
const JUN26_IL = ['Chukkat 20-Jun-2026', 'Balak 27-Jun-2026', 'Fast of Tammuz 2-Jul-2026', 'Pinchas 4-Jul-2026', 'Mattot+Masei 11-Jul-2026',
  'Rosh Chodesh Av 15-Jul-2026', "D'varim 18-Jul-2026", "Tisha B'Av 23-Jul-2026", "Va'etchanan 25-Jul-2026", 'Eikev 1-Aug-2026',
  "R'eh 8-Aug-2026", 'Rosh Chodesh Elul 13-Aug-2026/14-Aug-2026', 'Shoftim 15-Aug-2026'];
const LISTS: [string[], number, Locale][] = [[APR24, -2, 'diaspora'], [APR26, 0, 'diaspora'], [MAY26, 0, 'diaspora'], [JUN26_IL, 0, 'israel']];

/** a Shabbat row as its picker shot shows it: the Torah lines (the first on the cycle set), and the haftarot */
const shab = (iso: string, label: string, cycle: Cycle, torah: string[], haf: string[], around: string[], at: number, off = 0, loc: Locale = D.loc): Row => ({
  loc, iso, label, off, cycle, shown: [[`Torah readings (${label})`, ...torah], [`Haftarah readings (${label})`, ...haf]], around, at });
const T1 = 'Shabbat Triennial year 1', T2 = 'Shabbat Triennial year 2', T3 = 'Shabbat Triennial year 3';
const TN = ['Shabbat', T1, T2, T3];
const tor = (first: string, after: string) => [first, `Shabbat afternoon (${after})`, 'Weekday'];
const H = ['Haftarah'];
// b211-1-picker.png: K'doshim 2024 alone (not with Acharei), its four haftarah lines as the shot spells them
const kdoshim24 = (cy: Cycle) => shab('2024-05-11', "K'doshim", cy, tor(TN[cy], 'Emor'), ['Haftarah: Ashkenazim (EZE22:1-16)',
  'Haftarah: Some Ashkenazim (EZE22:1-19)', 'Haftarah: Sephardim,Chabad,Italian(EZE20:2-20:20)',
  'Ashkenazim (when Special Haftarah read for Acharei: AMO9:7-15)'], APR24, 5, -2);
const emor = (cy: Cycle) => shab('2026-05-02', 'Emor', cy, tor(TN[cy], "B'har"), H, APR26, 1);
// b211-3/4/5-picker.png: B'midbar's two afternoon lines (Nasso to 4:33 and to 4:37), the haftarah of Shabbat Erev Rosh Chodesh
const bmidbar = (cy: Cycle) => shab('2026-05-16', "B'midbar", cy, [TN[cy], 'Shabbat afternoon (Nasso: Num 4:21-4:33)',
  'Shabbat afternoon (Nasso: Num 4:21-4:37)', 'Weekday'], ['Haftarah: Shabbat Erev Rosh Chodesh'], APR26, 3);
// b211-6/7-picker.png: Nasso's two weekday lines
const nasso = (cy: Cycle) => shab('2026-05-30', 'Nasso', cy, [TN[cy], "Shabbat afternoon (B'ha'alotcha)", 'Weekday (Num 4:21-4:33)',
  'Weekday (Num 4:21-4:37)'], H, MAY26, 1);
const bhaalotcha = (cy: Cycle) => shab('2026-06-06', "B'ha'alotcha", cy, tor(TN[cy], "Sh'lach"), H, MAY26, 2);
const shlach = (cy: Cycle) => shab('2026-06-13', "Sh'lach", cy, tor(TN[cy], 'Korach'), H, MAY26, 3);
const korach = (cy: Cycle) => shab('2026-06-20', 'Korach', cy, tor(TN[cy], 'Chukkat'), H, MAY26, 5);
const chukkatIL = (cy: Cycle) => shab('2026-06-20', 'Chukkat', cy, tor(TN[cy], 'Balak'), H, JUN26_IL, 0, 0, 'israel');

/** the row's other lines (all groups) on the case's cycle, and for a cycle line (a "Shabbat..." line) the same row's Torah line on
 *  each other cycle year */
const isCycleLine = (text: string) => /^Shabbat( Triennial year \d)?$|^Shabbat: Shlishi at |\(Shabbat [^)]*\)$/.test(text);
/** a case (every item a Torah line of the eight aliyot) */
const mk = (k: string, f: string, row: Row, text: string, rs: string[], size: [number, number, number, string]): Case => ({
  k, f, bytes: size[0], last: size[1], ends: size[2], sha: size[3], row, text, type: 'Torah', melody: BINDER,
  tabs: rs.map((r, i) => `${TORAH_K[i]}=${r}`), labels: SEVEN.slice(0, rs.length), top: top(rs),
  details: [`${row.label}: ${text}`, 'Torah', RULE, ...rs.map((r, i) => `${TORAH_D[i]}: ${r}`)], neighbours: [] });
const CASES: Case[] = [
  mk('1-kdoshim24-tri3', 'b211-1-kdoshim-2024-triennial-3-binder.txt', kdoshim24(3), T3,
    ['LEV19:23-19:25', 'LEV19:26-19:28', 'LEV19:29-19:32', 'LEV19:33-19:37', 'LEV20:1-20:7', 'LEV20:8-20:22', 'LEV20:23-20:27', 'LEV20:25-20:27'], [97836, 2506, 45, 'f3ed4012414377562199075630ce291253bcc9eaab72e64c9a49b525cb86ad48']),
  mk('2-emor-tri3', 'b211-2-emor-triennial-3-binder.txt', emor(3), T3,
    ['LEV23:23-23:25', 'LEV23:26-23:32', 'LEV23:33-23:44', 'LEV24:1-24:4', 'LEV24:5-24:9', 'LEV24:10-24:12', 'LEV24:13-24:23', 'LEV24:21-24:23'], [94131, 2413, 48, '6af00d01ae7374f3c175961f8cb8fe15bd74585fea6ab2577f8d93758f5e84a5']),
  mk('3-bmidbar', 'b211-3-bmidbar-shabbat-binder.txt', bmidbar(0), 'Shabbat',
    ['NUM1:1-1:19', 'NUM1:20-1:54', 'NUM2:1-2:34', 'NUM3:1-3:13', 'NUM3:14-3:39', 'NUM3:40-3:51', 'NUM4:1-4:20', 'NUM4:17-4:20'], [307396, 7825, 163, '1ba28f748c96a107a6f131e74477bc7ef78dff5feda71e4f897ff2ef2030da40']),
  mk('4-bmidbar-tri2', 'b211-4-bmidbar-triennial-2-binder.txt', bmidbar(2), T2,
    ['NUM2:1-2:9', 'NUM2:10-2:16', 'NUM2:17-2:24', 'NUM2:25-2:31', 'NUM2:32-2:34', 'NUM3:1-3:4', 'NUM3:5-3:13', 'NUM3:11-3:13'], [89995, 2314, 50, '286bdef87d800bcff376747bf9f93243d7895f7355093268e143a0d25d3f3245']),
  mk('5-bmidbar-tri3', 'b211-5-bmidbar-triennial-3-binder.txt', bmidbar(3), T3,
    ['NUM3:14-3:20', 'NUM3:21-3:26', 'NUM3:27-3:39', 'NUM3:40-3:43', 'NUM3:44-3:51', 'NUM4:1-4:10', 'NUM4:11-4:20', 'NUM4:17-4:20'], [125233, 3202, 62, '226ecd2a38bf6f84a979784d6191b6a95f8525a8441fd875f6488225eb90c745']),
  mk('6-nasso-tri2', 'b211-6-nasso-triennial-2-binder.txt', nasso(2), T2,
    ['NUM5:11-5:15', 'NUM5:16-5:26', 'NUM5:27-6:4', 'NUM6:5-6:8', 'NUM6:9-6:15', 'NUM6:16-6:21', 'NUM6:22-6:27', 'NUM6:22-6:27'], [108824, 2778, 54, 'fe5eeea7c71cd2ca79791df65e16b1096519998c86ca4edbac5d58871f7ae1b6']),
  mk('7-nasso-tri3', 'b211-7-nasso-triennial-3-binder.txt', nasso(3), T3,
    ['NUM7:1-7:11', 'NUM7:12-7:23', 'NUM7:24-7:35', 'NUM7:36-7:47', 'NUM7:48-7:59', 'NUM7:60-7:71', 'NUM7:72-7:89', 'NUM7:87-7:89'], [182509, 4690, 92, 'b23e76b66c176f10e200e4061433f5c41b06eedddc21c24a6c46db246fda0f5b']),
  mk('8-bhaalotcha', 'b211-8-bhaalotcha-shabbat-binder.txt', bhaalotcha(0), 'Shabbat',
    ['NUM8:1-8:14', 'NUM8:15-8:26', 'NUM9:1-9:14', 'NUM9:15-10:10', 'NUM10:11-10:34', 'NUM10:35-11:29', 'NUM11:30-12:16', 'NUM12:14-12:16'], [297541, 7607, 139, '9c3d09d2945ef493713d992351bcbd9287d67b695d7dcc8a225cda26bfacd60a']),
  mk('9-bhaalotcha-tri2', 'b211-9-bhaalotcha-triennial-2-binder.txt', bhaalotcha(2), T2,
    ['NUM9:15-9:18', 'NUM9:19-9:23', 'NUM10:1-10:7', 'NUM10:8-10:10', 'NUM10:11-10:20', 'NUM10:21-10:28', 'NUM10:29-10:34', 'NUM10:32-10:34'], [85597, 2215, 46, '477a2fd5857cd03c6cb733c4c4594f17dc7b3f7e91cc387da552960b0eb6d715']),
  mk('10-bhaalotcha-tri3', 'b211-10-bhaalotcha-triennial-3-binder.txt', bhaalotcha(3), T3,
    ['NUM10:35-11:9', 'NUM11:10-11:18', 'NUM11:19-11:22', 'NUM11:23-11:29', 'NUM11:30-11:35', 'NUM12:1-12:13', 'NUM12:14-12:16', 'NUM12:14-12:16'], [127629, 3284, 56, '584935812b53b36ab3e99e15bc3871cb79ed9cdc3ead5eac7de074cf43fc1070']),
  mk('11-shlach', 'b211-11-shlach-shabbat-binder.txt', shlach(0), 'Shabbat',
    ['NUM13:1-13:20', 'NUM13:21-14:7', 'NUM14:8-14:25', 'NUM14:26-15:7', 'NUM15:8-15:16', 'NUM15:17-15:26', 'NUM15:27-15:41', 'NUM15:37-15:41'], [247764, 6320, 124, '617ec4f0c387604fedf832365139c39b31325cf5603375c7eb70804f8f08f34e']),
  mk('12-shlach-tri2', 'b211-12-shlach-triennial-2-binder.txt', shlach(2), T2,
    ['NUM14:8-14:10', 'NUM14:11-14:20', 'NUM14:21-14:25', 'NUM14:26-14:38', 'NUM14:39-14:42', 'NUM14:43-15:3', 'NUM15:4-15:7', 'NUM15:4-15:7'], [100933, 2592, 49, 'af903a7f968ba1f1c33e0d04440d7f1490f8558bc664d93b946cf71803865515']),
  mk('13-shlach-tri3', 'b211-13-shlach-triennial-3-binder.txt', shlach(3), T3,
    ['NUM15:8-15:10', 'NUM15:11-15:16', 'NUM15:17-15:21', 'NUM15:22-15:26', 'NUM15:27-15:31', 'NUM15:32-15:36', 'NUM15:37-15:41', 'NUM15:37-15:41'], [78363, 2011, 39, 'ed895955d7a1941c491a56c0838ca35a0b7fe59c59a589b878e43e7c0d333712']),
  mk('14-korach', 'b211-14-korach-shabbat-binder.txt', korach(0), 'Shabbat',
    ['NUM16:1-16:13', 'NUM16:14-16:19', 'NUM16:20-17:8', 'NUM17:9-17:15', 'NUM17:16-17:24', 'NUM17:25-18:20', 'NUM18:21-18:32', 'NUM18:30-18:32'], [228131, 5826, 98, '83de5cedba7744148acc386f8e2adc5cdca01633faf4435983ecde6efd964bae']),
  mk('15-korach-tri2', 'b211-15-korach-triennial-2-binder.txt', korach(2), T2,
    ['NUM16:20-16:27', 'NUM16:28-16:35', 'NUM17:1-17:5', 'NUM17:6-17:8', 'NUM17:9-17:15', 'NUM17:16-17:20', 'NUM17:21-17:24', 'NUM17:21-17:24'], [96625, 2480, 44, '353f7ce298c08e10b20e5c6e013e61b4bb433b296c5e91415c0158826e1298e6']),
  mk('16-korach-tri3', 'b211-16-korach-triennial-3-binder.txt', korach(3), T3,
    ['NUM17:25-18:7', 'NUM18:8-18:10', 'NUM18:11-18:13', 'NUM18:14-18:20', 'NUM18:21-18:24', 'NUM18:25-18:29', 'NUM18:30-18:32', 'NUM18:30-18:32'], [95759, 2454, 39, 'e762721a113f80be2ad63e922b8f0e0e3a94f0af6b5320a79de7ba1cae0193be']),
  mk('17-chukkat-il-tri1', 'b211-17-chukkat-israel-triennial-1-binder.txt', chukkatIL(1), T1,
    ['NUM19:1-19:6', 'NUM19:7-19:9', 'NUM19:10-19:13', 'NUM19:14-19:17', 'NUM19:18-19:22', 'NUM20:1-20:6', 'NUM20:7-20:13', 'NUM20:7-20:13'], [98123, 2519, 42, '3387c091ac0f138e0075ec88d0ccc59d92fde9f48802b2465f4d95d7aef497f8']),
];
const ROWS = CASES.map((c) => c.row);
/** neighbour lines that sing the captured string too (pinned equal, not red); found by the red check below, which pins every
 *  equal neighbour here */
const SAME: [string, Other][] = [];
const SAME_N = 0;
const TITLE = "b211: phase 3, seventeen Torah readings whole in Binder (K'doshim 2024 year 3; Emor year 3; B'midbar, B'ha'alotcha, Sh'lach and Korach Annual and years 2 and 3; Nasso years 2 and 3; Chukkat year 1 In Israel)";

// ---- the shared body (speak-b210's, with the location per row) ----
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
    const fs_ = CASES.map((c) => c.f);
    expect(fs_.length).toBe(17);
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
    for (const [o, loc, want] of RANGES) expect(lab(rangeOn(o, loc)), `offset ${o} ${loc}`).toBe(want);
    for (const row of ROWS) {
      const rs = rowsIn(row.off, row.loc), i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} ${row.iso}`).toEqual(row.around);
    }
    // red: the day before shows another default range; the neighbouring offsets are other ranges
    for (const [o, loc, want] of RANGES) {
      // (the -2 range is the same on 21-Dec: only the default range moves with the day here)
      if (o === 0) expect(lab(rangeOn(o, loc, '2026-12-21')), `offset ${o} ${loc} on 21-Dec`).not.toBe(want);
      for (const x of [o - 1, o + 1]) expect(lab(rangeOn(x, loc)), `offset ${x} ${loc}`).not.toBe(want);
    }
    // every pick in the default range but item 1 (-2 years), and in Diaspora but item 17 (In Israel)
    expect(CASES.filter((c) => c.row.off !== 0).map((c) => [c.k, c.row.off])).toEqual([['1-kdoshim24-tri3', -2]]);
    expect(CASES.filter((c) => c.row.loc !== 'diaspora').map((c) => [c.k, c.row.loc])).toEqual([['17-chukkat-il-tri1', 'israel']]);
    // red: Diaspora's list on 20-Jun-2026 is Korach, not Israel's Chukkat; Israel's has no Korach that day
    expect(rowsIn(0, 'diaspora')).not.toContain('Chukkat 20-Jun-2026');
    expect(rowsIn(0, 'diaspora')).toContain('Korach 20-Jun-2026');
    expect(rowsIn(0, 'israel')).not.toContain('Korach 20-Jun-2026');
    expect(() => rowOf({ iso: '2026-06-20', label: 'Chukkat', loc: 'diaspora' }, 1)).toThrow(/no Chukkat row/);
    // red: a row's list a year or more on or back (the same parshiyot) is not the shot's
    for (const [around, off, loc] of LISTS) {
      // (the ranges overlap by a year: take the first range, nearest first, holding a row of the shot's row's name on another date
      // (K'doshim read alone is in no range a year either side of 2024), and the list lined up on that row)
      let tried = 0;
      for (const x of [off + 1, off - 1, off + 2, off - 2, off + 3, off - 3]) {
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

  // ---- Num 10:35-36 (the inverted nuns): item 8 sings them as its Shishi's first two verses, item 10 as its Kohen's ----
  it('Num 10:35-36 is the same string in item 8 (Shishi, mid-reading) and item 10 (the reading\'s start) but for the first mark', () => {
    const norm = (s: string) => s.replace(/\[:index mark \d+\]/g, '[M]');
    const ends = (s: string) => [...s.matchAll(/\.\]/g)].map((m) => m.index! + 2);
    const g8 = golden(caseOf('8-bhaalotcha').f), g10 = golden(caseOf('10-bhaalotcha-tri3').f), e8 = ends(g8), e10 = ends(g10);
    // Num 8:1-10:34 is 83 verses (26 + 23 + 34): item 8's 10:35-36 are its 84th and 85th
    const a = norm(g8.slice(e8[82], e8[84])), b = norm(g10.slice(g10.indexOf('[:index mark 0]'), e10[1]));
    const tail = (s: string) => s.slice(s.indexOf('[M]', 1));
    expect(tail(a).length).toBeGreaterThan(2000);
    expect(tail(a)).toBe(tail(b));
    // the first mark (10:35's inverted nun) differs: a pause after Chamishi in item 8; at the reading's start in item 10
    expect(a.slice(0, a.indexOf('[M]', 1))).not.toBe(b.slice(0, b.indexOf('[M]', 1)));
  });
}, 1800000);
