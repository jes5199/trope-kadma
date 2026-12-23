// THE b210 GATE (reference batch 210, 2026-12-22: tt-handoff/shots/b210/README.txt, SHA256SUMS verified (141 files); copies in
// tests/fixtures/golden/b210-*). The fifteenth batch of phase 3 of the verify plan (docs/verify-plan.md): seventeen Torah readings
// played whole in "Ashkenazic - Binder" (set in What you hear on the Torah list; *-style.png). TT6 6.0.422 under Wine, a fresh launch
// per capture, defaults (Accent blank), every tab ticked, toolbar Play from the first tab's w1 to the end, one speak call each (.times:
// one line each; the reference does not wait real time after Play), All Readings, Diaspora.
// CAPTURE DAY 2026-12-22, pinned, not the clock: the default range 2-Dec.-2025..11-Jan.-2028 (range-b210-N.png =
// range-ref-default-22dec.png, AE 0), item 11 at +8 years 3-Dec.-2033..12-Jan.-2036 (= range-ref-plus8y-22dec.png). Triennial items:
// the row selected first, then the cycle dropdown (years 2 and 3; the picker shot shows the cycle box). Each item is opened from the
// picker row and line *-picker.png shows (rowOptions, Details = our tabs, *-top.png = the tab row). Item 5 is a custom reading.
//    1  Bo 24-Jan-2026 "Shabbat Triennial year 2" (Exod 11:4-12:28)                                       95,069 B  marks 0..2432
//    2  B'shalach 31-Jan-2026 "Shabbat Triennial year 2" (Exod 14:15-16:10; the Song of the Sea)       128,289 B  marks 0..3281
//    3  the same row, "Shabbat Triennial year 3" (Exod 14:26-17:16; the Song of the Sea)                191,864 B  marks 0..4900
//    4  T'rumah 21-Feb-2026 "Shabbat: Shlishi at Exodus 26:1" (Exod 25:1-27:19)                         199,039 B  marks 0..5106
//       (the size of b203-7, "Shlishi at Exodus 25:31", the same verses: NOT the same string; the aliyah ends differ, below)
//    5  Custom Torah, Rishon = EXO27:8-27:9 and nothing else (b210-5-dialog0/dialog.png), unnamed, not saved, opened
//       ("Customized reading", one tab Exo. 27:8-27:9), Play from w1                                      4,162 B  marks 0..108
//    6  T'tzaveh 20-Feb-2027 "Shabbat" (Exod 27:20-30:10)                                                233,602 B  marks 0..5974
//    7  the same row, "Shabbat Triennial year 2" (Exod 28:31-29:18)                                      70,481 B  marks 0..1804
//    8  the same row, "Shabbat Triennial year 3" (Exod 29:19-30:10)                                      94,338 B  marks 0..2428
//    9  Ki Tissa 27-Feb-2027 "Shabbat Triennial year 2" (Exod 31:18-33:11)                              122,106 B  marks 0..3140
//   10  the same row, "Shabbat Triennial year 3" (Exod 33:12-34:35)                                     112,020 B  marks 0..2883
//   11  Vayakhel 3-Mar-2035 (+8 years) "Shabbat Triennial year 2" (Exod 37:17-38:20)                     75,953 B  marks 0..1962
//   12  Tzav 28-Mar-2026 "Shabbat" (Lev 6:1-8:36)                                                       218,785 B  marks 0..5563
//   13  the same row, "Shabbat Triennial year 2" (Lev 7:11-7:38)                                         67,826 B  marks 0..1747
//   14  the same row, "Shabbat Triennial year 3" (Lev 8:1-8:36)                                          93,503 B  marks 0..2387
//   15  Sh'mini 11-Apr-2026 "Shabbat" (Lev 9:1-11:47)                                                   199,767 B  marks 0..5084
//   16  the same row, "Shabbat Triennial year 3" (Lev 11:1-11:47)                                        94,686 B  marks 0..2413
//   17  Acharei+K'doshim 25-Apr-2026 "Shabbat Triennial year 2" (Lev 17:8-19:14)                        102,061 B  marks 0..2607
// Results: docs/OBSERVED.md "reference batch 210".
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

/** CAPTURE DAY (pinned, not the clock) and the range of that day every item was picked in (offset: label), in Diaspora */
const DAY = '2026-12-22';
const RANGES: Record<number, string> = { 0: '2-Dec.-2025..11-Jan.-2028', 8: '3-Dec.-2033..12-Jan.-2036' };
const RULE = '---------------------';
const TORAH_D = ['Kohen', 'Levi', 'Shlishi', 'Revii', 'Chamishi', 'Shishi', 'Shvii', 'Maftir'];
const TORAH_K = ['KOHEN', 'LEVI', 'SHLISHI', 'REVII', 'CHAMISHI', 'SHISHI', 'SHVII', 'MAFTIR'];
const SEVEN = ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir'];
const BOOK: Record<string, string> = { EXO: 'Exo', LEV: 'Lev' };
/** the tab row's ranges as the *-top.png shots show them ("Exo. 11:4-11:10", "Lev. 6:1-6:11") */
const top = (rs: string[]) => rs.map((r) => { const [a, b] = r.slice(3).split('-'); return `${BOOK[r.slice(0, 3)]}. ${a}-${b}`; });

const D = { loc: 'diaspora' as Locale };
// b210-1-picker.png: the top of the default range, Vayishlach 2025 to Yitro 2026 (the B'reisheet/Genesis and Sh'mot/Exodus headers
// left out; as b209)
const DEC25 = ['Vayishlach 6-Dec-2025', 'Vayeishev 13-Dec-2025', 'Chanukah 15-Dec-2025 > 22-Dec-2025', 'Mikeitz 20-Dec-2025', 'Vayigash 27-Dec-2025',
  'Fast of Tevet 30-Dec-2025', 'Vaychi 3-Jan-2026', "Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026", 'Rosh Chodesh Shevat 19-Jan-2026', 'Bo 24-Jan-2026',
  "B'shalach 31-Jan-2026", 'Yitro 7-Feb-2026'];
// b210-2/3-picker.png: Vaychi to Purim 2026 (the B'reisheet/Genesis and Sh'mot/Exodus headers left out)
const JAN26 = ['Vaychi 3-Jan-2026', "Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026", 'Rosh Chodesh Shevat 19-Jan-2026', 'Bo 24-Jan-2026', "B'shalach 31-Jan-2026",
  'Yitro 7-Feb-2026', 'Mishpatim 14-Feb-2026', 'Rosh Chodesh Adar 17-Feb-2026/18-Feb-2026', "T'rumah 21-Feb-2026", "T'tzaveh 28-Feb-2026",
  'Fast of Esther 2-Mar-2026', 'Purim 3-Mar-2026'];
// b210-4-picker.png: B'shalach to Tzav 2026 (the Sh'mot/Exodus and Vayikra/Leviticus headers left out)
const FEB26 = ["B'shalach 31-Jan-2026", 'Yitro 7-Feb-2026', 'Mishpatim 14-Feb-2026', 'Rosh Chodesh Adar 17-Feb-2026/18-Feb-2026', "T'rumah 21-Feb-2026",
  "T'tzaveh 28-Feb-2026", 'Fast of Esther 2-Mar-2026', 'Purim 3-Mar-2026', 'Ki Tissa 7-Mar-2026', "Vayakhel+P'kudei 14-Mar-2026",
  'Rosh Chodesh Nisan 19-Mar-2026', 'Vayikra 21-Mar-2026', 'Tzav 28-Mar-2026'];
// b210-6 to 10-picker.png: Yitro to Tzav 2027, a leap year (the Sh'mot/Exodus and Vayikra/Leviticus headers left out)
const FEB27 = ['Yitro 30-Jan-2027', 'Mishpatim 6-Feb-2027', 'Rosh Chodesh Adar I 7-Feb-2027/8-Feb-2027', "T'rumah 13-Feb-2027", "T'tzaveh 20-Feb-2027",
  'Ki Tissa 27-Feb-2027', 'Vayakhel 6-Mar-2027', 'Rosh Chodesh Adar II 9-Mar-2027/10-Mar-2027', "P'kudei 13-Mar-2027", 'Vayikra 20-Mar-2027',
  'Fast of Esther 22-Mar-2027', 'Purim 23-Mar-2027', 'Tzav 27-Mar-2027'];
// b210-11-picker.png, +8 years: Bo to the Fast of Esther 2035, a leap year (the Sh'mot/Exodus and Vayikra/Leviticus headers left out)
const MAR35 = ['Bo 13-Jan-2035', "B'shalach 20-Jan-2035", 'Yitro 27-Jan-2035', 'Mishpatim 3-Feb-2035', 'Rosh Chodesh Adar I 9-Feb-2035/10-Feb-2035',
  "T'rumah 10-Feb-2035", "T'tzaveh 17-Feb-2035", 'Ki Tissa 24-Feb-2035', 'Vayakhel 3-Mar-2035', "P'kudei 10-Mar-2035",
  'Rosh Chodesh Adar II 11-Mar-2035/12-Mar-2035', 'Vayikra 17-Mar-2035', 'Fast of Esther 22-Mar-2035'];
// b210-12 to 17-picker.png: Vayikra to Nasso 2026 (the Vayikra/Leviticus and B'midbar/Numbers headers left out)
const MAR26 = ['Vayikra 21-Mar-2026', 'Tzav 28-Mar-2026', 'Pesach 2-Apr-2026 > 9-Apr-2026', "Sh'mini 11-Apr-2026", 'Rosh Chodesh Iyyar 17-Apr-2026/18-Apr-2026',
  "Tazria+M'tzora 18-Apr-2026", "Acharei+K'doshim 25-Apr-2026", 'Emor 2-May-2026', "B'har+B'chukotai 9-May-2026", "B'midbar 16-May-2026",
  'Rosh Chodesh Sivan 17-May-2026', 'Shavuot 22-May-2026/23-May-2026', 'Nasso 30-May-2026'];
const LISTS: [string[], number][] = [[DEC25, 0], [JAN26, 0], [FEB26, 0], [FEB27, 0], [MAR35, 8], [MAR26, 0]];

/** a Shabbat row as its picker shot shows it: the Torah lines (the first on the cycle set), and the haftarot */
const shab = (iso: string, label: string, cycle: Cycle, torah: string[], haf: string[], around: string[], at: number, off = 0): Row => ({
  ...D, iso, label, off, cycle, shown: [[`Torah readings (${label})`, ...torah], [`Haftarah readings (${label})`, ...haf]], around, at });
const T2 = 'Shabbat Triennial year 2', T3 = 'Shabbat Triennial year 3';
const TN = ['Shabbat', 'Shabbat Triennial year 1', T2, T3];
const tor = (first: string, after: string) => [first, `Shabbat afternoon (${after})`, 'Weekday'];
const H = ['Haftarah'];
const bo = (cy: Cycle) => shab('2026-01-24', 'Bo', cy, tor(TN[cy], "B'shalach"), H, DEC25, 10);
const bshalach = (cy: Cycle) => shab('2026-01-31', "B'shalach", cy, tor(TN[cy], 'Yitro'), ['Haftarah: Ashkenazim', 'Haftarah: Sephardim'], JAN26, 5);
// b210-4-picker.png: the Annual row lists both Shlishi lines (and the original's "T'tazaveh" spelling)
const TRUMAH = shab('2026-02-21', "T'rumah", 0, ['Shabbat: Shlishi at Exodus 25:31', 'Shabbat: Shlishi at Exodus 26:1', "Shabbat afternoon (T'tazaveh)", 'Weekday'],
  H, FEB26, 4);
const ttzaveh = (cy: Cycle) => shab('2027-02-20', "T'tzaveh", cy, tor(TN[cy], 'Ki Tissa'), H, FEB27, 4);
const kitissa = (cy: Cycle) => shab('2027-02-27', 'Ki Tissa', cy, tor(TN[cy], 'Vayakhel'), ['Haftarah: Most Ashkenazim', 'Haftarah: Sephardim and Chabad'], FEB27, 5);
// b210-11-picker.png: the original's "Most Ashkenzim" spelling
const vayakhel35 = (cy: Cycle) => shab('2035-03-03', 'Vayakhel', cy, tor(TN[cy], "P'kudei"), ['Haftarah: Most Ashkenzim', 'Haftarah: Sephardim and Chabad'], MAR35, 8, 8);
const tzav = (cy: Cycle) => shab('2026-03-28', 'Tzav', cy, tor(TN[cy], "Sh'mini"), ['Haftarah: Shabbat HaGadol'], MAR26, 1);
const shmini = (cy: Cycle) => shab('2026-04-11', "Sh'mini", cy, tor(TN[cy], 'Tazria'), ['Haftarah: Most Ashkenazim', 'Haftarah: Chabad and Sephardim'], MAR26, 3);
const ak = (cy: Cycle) => shab('2026-04-25', "Acharei+K'doshim", cy, tor(TN[cy], 'Emor'), ['Haftarah: Ashkenazim', 'Haftarah: Sephardim and Italian'], MAR26, 6);

/** the row's other lines (all groups) on the case's cycle, and for a cycle line (a "Shabbat..." line, T'rumah's two Shlishi lines)
 *  the same row's Torah line on each other cycle year */
const isCycleLine = (text: string) => /^Shabbat( Triennial year \d)?$|^Shabbat: Shlishi at |\(Shabbat [^)]*\)$/.test(text);
/** a case (every item a Torah line of the eight aliyot) */
const mk = (k: string, f: string, row: Row, text: string, rs: string[], size: [number, number, number, string]): Case => ({
  k, f, bytes: size[0], last: size[1], ends: size[2], sha: size[3], row, text, type: 'Torah', melody: BINDER,
  tabs: rs.map((r, i) => `${TORAH_K[i]}=${r}`), labels: SEVEN.slice(0, rs.length), top: top(rs),
  details: [`${row.label}: ${text}`, 'Torah', RULE, ...rs.map((r, i) => `${TORAH_D[i]}: ${r}`)], neighbours: [] });
const CASES: Case[] = [
  mk('1-bo-tri2', 'b210-1-bo-triennial-2-binder.txt', bo(2), T2,
    ['EXO11:4-11:10', 'EXO12:1-12:10', 'EXO12:11-12:13', 'EXO12:14-12:16', 'EXO12:17-12:20', 'EXO12:21-12:24', 'EXO12:25-12:28', 'EXO12:25-12:28'], [95069, 2432, 39, '3bd39c0b292ce19bafb02191728cdebd9f89b6c5f8eaeb6daa97437cb07a7dd1']),
  mk('2-bshalach-tri2', 'b210-2-bshalach-triennial-2-binder.txt', bshalach(2), T2,
    ['EXO14:15-14:20', 'EXO14:21-14:25', 'EXO14:26-15:21', 'EXO15:22-15:26', 'EXO15:27-16:3', 'EXO16:4-16:7', 'EXO16:8-16:10', 'EXO16:8-16:10'], [128289, 3281, 57, 'cc4e1131091e7bba55c0fa6be9abf04550ca0e8a3ef392e918c9a950dbe4c4ac']),
  mk('3-bshalach-tri3', 'b210-3-bshalach-triennial-3-binder.txt', bshalach(3), T3,
    ['EXO14:26-15:21', 'EXO15:22-15:26', 'EXO15:27-16:10', 'EXO16:11-16:27', 'EXO16:28-16:36', 'EXO17:1-17:7', 'EXO17:8-17:16', 'EXO17:14-17:16'], [191864, 4900, 88, '6325882fe5fdfbb0a2b6574736cd7ca923f011d8a0f2eaac78a7fb74104a5338']),
  mk('4-trumah-shlishi-26_1', 'b210-4-trumah-shlishi-26-1-binder.txt', TRUMAH, 'Shabbat: Shlishi at Exodus 26:1',
    ['EXO25:1-25:16', 'EXO25:17-25:40', 'EXO26:1-26:14', 'EXO26:15-26:30', 'EXO26:31-26:37', 'EXO27:1-27:8', 'EXO27:9-27:19', 'EXO27:17-27:19'], [199039, 5106, 99, 'a50f9bbb3d189408857ff989a4046ae9b88f0e4e333c9bfabe540f0363a1f41c']),
  mk('6-ttzaveh', 'b210-6-ttzaveh-shabbat-binder.txt', ttzaveh(0), 'Shabbat',
    ['EXO27:20-28:12', 'EXO28:13-28:30', 'EXO28:31-28:43', 'EXO29:1-29:18', 'EXO29:19-29:37', 'EXO29:38-29:46', 'EXO30:1-30:10', 'EXO30:8-30:10'], [233602, 5974, 104, 'b692f9553ca500b16b46ef3d495096f20f278d25ea406f318c3036f9c94c7465']),
  mk('7-ttzaveh-tri2', 'b210-7-ttzaveh-triennial-2-binder.txt', ttzaveh(2), T2,
    ['EXO28:31-28:35', 'EXO28:36-28:38', 'EXO28:39-28:43', 'EXO29:1-29:4', 'EXO29:5-29:9', 'EXO29:10-29:14', 'EXO29:15-29:18', 'EXO29:15-29:18'], [70481, 1804, 35, 'b770058e5ba95a3b9f7e408e8f12cb7d2ebb0c203b66cd1fa0a46616ba63d410']),
  mk('8-ttzaveh-tri3', 'b210-8-ttzaveh-triennial-3-binder.txt', ttzaveh(3), T3,
    ['EXO29:19-29:21', 'EXO29:22-29:25', 'EXO29:26-29:30', 'EXO29:31-29:34', 'EXO29:35-29:37', 'EXO29:38-29:46', 'EXO30:1-30:10', 'EXO30:8-30:10'], [94338, 2428, 41, '264f3e9e54775c8f0c34ff952e544f7896ba549ef45f355949d79492b2b8978d']),
  mk('9-kitissa-tri2', 'b210-9-kitissa-triennial-2-binder.txt', kitissa(2), T2,
    ['EXO31:18-32:6', 'EXO32:7-32:11', 'EXO32:12-32:14', 'EXO32:15-32:24', 'EXO32:25-32:29', 'EXO32:30-33:6', 'EXO33:7-33:11', 'EXO33:9-33:11'], [122106, 3140, 50, '089b109171b3d868424ae65e357a8df32dcd37054f6886156a3fcdfb1f70a598']),
  mk('10-kitissa-tri3', 'b210-10-kitissa-triennial-3-binder.txt', kitissa(3), T3,
    ['EXO33:12-33:16', 'EXO33:17-33:23', 'EXO34:1-34:9', 'EXO34:10-34:17', 'EXO34:18-34:21', 'EXO34:22-34:26', 'EXO34:27-34:35', 'EXO34:33-34:35'], [112020, 2883, 50, 'f6b6837e7193dbf0002f8edf64ccfb806a877344107529ff70e4fd47e0931c86']),
  mk('11-vayakhel35-tri2', 'b210-11-vayakhel-2035-triennial-2-binder.txt', vayakhel35(2), T2,
    ['EXO37:17-37:19', 'EXO37:20-37:24', 'EXO37:25-37:29', 'EXO38:1-38:3', 'EXO38:4-38:8', 'EXO38:9-38:15', 'EXO38:16-38:20', 'EXO38:18-38:20'], [75953, 1962, 36, 'ac53ef181a59ec3455138b2f518e639df1b289d84bc0312c6b06375eeb0dd0ec']),
  mk('12-tzav', 'b210-12-tzav-shabbat-binder.txt', tzav(0), 'Shabbat',
    ['LEV6:1-6:11', 'LEV6:12-7:10', 'LEV7:11-7:38', 'LEV8:1-8:13', 'LEV8:14-8:21', 'LEV8:22-8:29', 'LEV8:30-8:36', 'LEV8:33-8:36'], [218785, 5563, 101, '5364932cf71156532701d8c269c08764cf361795b994f3523e22feb2b6764080']),
  mk('13-tzav-tri2', 'b210-13-tzav-triennial-2-binder.txt', tzav(2), T2,
    ['LEV7:11-7:15', 'LEV7:16-7:18', 'LEV7:19-7:21', 'LEV7:22-7:27', 'LEV7:28-7:31', 'LEV7:32-7:34', 'LEV7:35-7:38', 'LEV7:35-7:38'], [67826, 1747, 32, '2e895c9294c63ed5ec574b3b8c0d734dea88751fc59d8d74395de2df7cb8dd23']),
  mk('14-tzav-tri3', 'b210-14-tzav-triennial-3-binder.txt', tzav(3), T3,
    ['LEV8:1-8:5', 'LEV8:6-8:9', 'LEV8:10-8:13', 'LEV8:14-8:17', 'LEV8:18-8:21', 'LEV8:22-8:29', 'LEV8:30-8:36', 'LEV8:33-8:36'], [93503, 2387, 40, '165daff1f261798d53b5285ee1f04c22313f331575f3aef2ea73b96a221bf6ed']),
  mk('15-shmini', 'b210-15-shmini-shabbat-binder.txt', shmini(0), 'Shabbat',
    ['LEV9:1-9:16', 'LEV9:17-9:23', 'LEV9:24-10:11', 'LEV10:12-10:15', 'LEV10:16-10:20', 'LEV11:1-11:32', 'LEV11:33-11:47', 'LEV11:45-11:47'], [199767, 5084, 94, '904d86787564186e714609ea4ad0bd4ab941d081688c0eb61ed1fa94940e8596']),
  mk('16-shmini-tri3', 'b210-16-shmini-triennial-3-binder.txt', shmini(3), T3,
    ['LEV11:1-11:8', 'LEV11:9-11:12', 'LEV11:13-11:19', 'LEV11:20-11:28', 'LEV11:29-11:32', 'LEV11:33-11:38', 'LEV11:39-11:47', 'LEV11:45-11:47'], [94686, 2413, 50, '9669b4ba3d011e9ed78c7a8307497180a1de31df1aeef53170c87476ab9e1de7']),
  mk('17-achareikdoshim-tri2', 'b210-17-achareikdoshim-triennial-2-binder.txt', ak(2), T2,
    ['LEV17:8-17:12', 'LEV17:13-17:16', 'LEV18:1-18:5', 'LEV18:6-18:21', 'LEV18:22-18:30', 'LEV19:1-19:3', 'LEV19:4-19:14', 'LEV19:11-19:14'], [102061, 2607, 57, '8bec74a14a91b68ba7d17be8d70d3fa46d09ea6a316defe694f05475dfab25b1']),
];
const ROWS = CASES.map((c) => c.row);
/** neighbour lines that sing the captured string too (pinned equal, not red); found by the red check below, which pins every
 *  equal neighbour here */
const SAME: [string, Other][] = [];
const SAME_N = 0;
const TITLE = "b210: phase 3, seventeen Torah readings whole in Binder (Bo year 2; B'shalach years 2 and 3; T'rumah Shlishi at 26:1; custom EXO27:8-27:9; T'tzaveh Annual and years 2 and 3; Ki Tissa years 2 and 3; Vayakhel 2035 year 2; Tzav Annual and years 2 and 3; Sh'mini Annual and year 3; Acharei+K'doshim year 2)";

/** The classic Custom readings form's Open, unnamed, type Torah, Rishon only (b210-5-dialog.png). */
const custom = (range: string): SedrotOption => customCatalog([openedName({ name: '', type: 'torah', slots: { KOHEN: range } })], db)[0].options[0];
const C5 = { f: 'b210-5-custom-exo27-8-9-binder.txt', range: 'EXO27:8-27:9', bytes: 4162, last: 108, ends: 2, sha: 'c47d3445c070b98fa5a51b1647ec46c9af6d120b6aca49c6b83a3f3528026ee0',
  others: ['EXO27:7-27:9', 'EXO27:8-27:8', 'EXO27:9-27:9', 'EXO27:8-27:10'] };
/** b203-7: the same row's other Shlishi line, the same verses (Exod 25:1-27:19) and the same size as item 4 */
const B203_7 = 'b203-7-trumah-shabbat-shlishi-25-31-binder.txt';

// ---- the shared body (speak-b209's) ----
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
    const fs_ = [...CASES.map((c) => c.f), C5.f];
    expect(fs_.length).toBe(17);
    expect(new Set(fs_.map((f) => golden(f))).size).toBe(fs_.length);
    const mine = new Set(fs_), sizes = new Set([...CASES.map((c) => c.bytes), C5.bytes]);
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
    // red: the day before shows other ranges; the neighbouring offsets are other ranges; a row of another range is not in the default
    for (const o of Object.keys(RANGES).map(Number)) {
      // (the +8 range is the same on 21-Dec: only the default range moves with the day here)
      if (o === 0) expect(lab(rangeOn(o, 'diaspora', '2026-12-21')), `offset ${o} on 21-Dec`).not.toBe(RANGES[o]);
      for (const x of [o - 1, o + 1]) expect(lab(rangeOn(x)), `offset ${x}`).not.toBe(RANGES[o]);
    }
    // every pick in Diaspora, in the default range but item 11 (+8 years)
    expect(ROWS.filter((r) => r.loc !== 'diaspora')).toEqual([]);
    expect(CASES.filter((c) => c.row.off !== 0).map((c) => [c.k, c.row.off])).toEqual([['11-vayakhel35-tri2', 8]]);
    // red: a row's list a year on (the same parshiyot) is not the shot's
    for (const [around, off] of LISTS) {
      // (the ranges overlap by a year: take the first row of the same name on another date)
      const rs = rowsIn(off + 1, 'diaspora'), i = rs.findIndex((x) => x.startsWith(around[0].split(' ')[0] + ' ') && x !== around[0]);
      expect(i, around[0]).toBeGreaterThanOrEqual(0);
      expect(i < 0 ? [] : rs.slice(i, i + around.length)).not.toEqual(around);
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
    expect(tri.length).toBe(12);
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

  // ---- item 4 against b203-7: the same row, the same verses (Exod 25:1-27:19), the same size, NOT the same string ----
  it('item 4 is not b203-7: the same verses and size, but the marks from the end of Exod 25:30 to the end of 25:40 differ (b203-7\'s Levi ends at 25:30, item 4\'s at 25:40)', () => {
    const g4 = golden(caseOf('4-trumah-shlishi-26_1').f), g7 = golden(B203_7);
    expect([Buffer.byteLength(g4, 'latin1'), Buffer.byteLength(g7, 'latin1')]).toEqual([199039, 199039]);
    const a = splitMarks(g4).marks, b = splitMarks(g7).marks;
    expect([a.length, b.length]).toEqual([5107, 5107]);
    const diff = a.map((m, i) => (m === b[i] ? -1 : i)).filter((i) => i >= 0);
    expect(diff.length).toBeGreaterThan(400);
    expect([diff[0], diff[diff.length - 1]]).toEqual([1329, 1866]);
    // the 30th and the 40th verse ends (Exod 25:30, the end of b203-7's Levi; Exod 25:40, the end of item 4's Levi), counted on item 4
    const ends = a.map((m, i) => (m.includes('.]') ? i : -1)).filter((i) => i >= 0);
    expect([ends[29], ends[39]]).toEqual([1341, 1866]);
    expect(diff[0]).toBeLessThanOrEqual(ends[29]);
    expect(diff[0]).toBeGreaterThan(ends[28]);
    // the tabs: only Levi and Shlishi differ
    const t4 = caseOf('4-trumah-shlishi-26_1').tabs, t7 = tabParts(line(TRUMAH, 'Shabbat: Shlishi at Exodus 25:31', 0)).map((t) => `${t.key}=${t.raw}`);
    expect(t4.filter((t, i) => t !== t7[i])).toEqual(['LEVI=EXO25:17-25:40', 'SHLISHI=EXO26:1-26:14']);
    expect(t7.filter((t, i) => t !== t4[i])).toEqual(['LEVI=EXO25:17-25:30', 'SHLISHI=EXO25:31-26:14']);
  });

  // ---- item 5: the custom reading EXO27:8-27:9 ----
  it(`positive control: ${C5.f} is the door's file (${C5.bytes} B, marks 0–${C5.last}, ${C5.ends} verse ends)`, () => {
    const g = golden(C5.f), m = splitMarks(g).marks;
    expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([C5.sha, C5.bytes]);
    expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, C5.last, C5.last + 1]);
    expect(verseEnds(g)).toBe(C5.ends);
  });
  it('the custom dialog (b210-5-dialog.png): type Torah, the eight slots, Rishon set by Edit and nothing else; opened as "Customized reading", one tab Exo. 27:8-27:9', () => {
    expect(CUSTOM_TYPES.map((t) => t.label)).toEqual(['Torah', 'Haftarah', 'Megillah', 'High Holidays Torah']);
    expect(customType('torah').slots.map((s) => s.label)).toEqual(['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', 'Shvii', 'Maftir']);
    expect(rangeProblem(db, 'torah', C5.range)).toBeNull();
    expect(openedName({ name: '', type: 'torah', slots: { KOHEN: C5.range } }).name).toBe(UNSAVED_TITLE);
    expect(UNSAVED_TITLE).toBe('Customized reading');
    const o = custom(C5.range);
    expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).toEqual(['KOHEN=EXO27:8-27:9']);
    expect(tabParts(o).map((t) => t.label)).toEqual(['Rishon']);
    expect(tabParts(o).map((t) => tabLabel(t.range))).toEqual(['Exo. 27:8-27:9']);
    expect(styleOf(o).name.trim()).toBe(BINDER);
    expect(melodyRowTypes(o)).toEqual({ melody: 'Torah', aux: null });
  });
  it('BYTE GATE: 5-custom-exo27_8-9', () => {
    const o = play(custom(C5.range)), g = golden(C5.f);
    expect(report(o, g)).toBe('byte-identical');
    expect(o).toBe(g);
  });
  it('red: b210-5 against Common Melody and Spiro, custom ranges a verse longer or shorter, and a one-byte change', () => {
    const o = custom(C5.range), g = golden(C5.f);
    for (const other of [CM, SPIRO]) {
      const s = styleOf(o, other);
      expect(s.name.trim()).toBe(other);
      expect(play(o, s) === g, other).toBe(false);
    }
    for (const r of C5.others) {
      expect(rangeProblem(db, 'torah', r), r).toBeNull();
      expect(play(custom(r)) === g, r).toBe(false);
    }
    const call = play(o), at = call.length >> 1;
    expect(report(call, g)).toBe('byte-identical');
    expect(report(call.slice(0, at) + (call[at] === 'A' ? 'B' : 'A') + call.slice(at + 1), g)).not.toBe('byte-identical');
  });
}, 1800000);
