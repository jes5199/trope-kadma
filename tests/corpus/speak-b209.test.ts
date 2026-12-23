// THE b209 GATE (reference batch 209, 2026-12-22: tt-handoff/shots/b209/README.txt, SHA256SUMS verified (139 files); copies in
// tests/fixtures/golden/b209-*). The fourteenth batch of phase 3 of the verify plan (docs/verify-plan.md): seventeen Torah readings
// played whole in "Ashkenazic - Binder" (set in What you hear on the Torah list; *-style.png). TT6 6.0.422 under Wine, a fresh launch
// per capture, defaults (Accent blank), every tab ticked, toolbar Play from the first tab's w1 to the end, one speak call each (.times:
// one line each; the reference does not wait real time after Play), All Readings, Diaspora.
// CAPTURE DAY 2026-12-22, pinned, not the clock: the default range 2-Dec.-2025..11-Jan.-2028 (range-b209-N.png =
// range-ref-default-22dec.png, AE 0). Triennial items: the row selected first, then the cycle dropdown (years 2 and 3; the picker
// shot shows the cycle box). Each item is opened from the picker row and line *-picker.png shows (rowOptions, Details = our tabs,
// *-top.png = the tab row).
//    1  Vayeitzei 21-Nov-2026 "Shabbat Triennial year 3" (Gen 31:17-32:3)                                92,568 B  marks 0..2371
//    2  Vayishlach 6-Dec-2025 "Shabbat" (Gen 32:4-36:43)                                               306,569 B  marks 0..7828
//    3  the same row, "Shabbat Triennial year 2" (Gen 34:1-35:15)                                      103,933 B  marks 0..2659
//    4  the same row, "Shabbat Triennial year 3" (Gen 35:16-36:43)                                     102,456 B  marks 0..2633
//    5  Vayigash 27-Dec-2025 "Shabbat" (Gen 44:18-47:27)                                               233,076 B  marks 0..5945
//    6  the same row, "Shabbat Triennial year 2" (Gen 45:28-46:27)                                      57,098 B  marks 0..1470
//    7  the same row, "Shabbat Triennial year 3" (Gen 46:28-47:27)                                      90,785 B  marks 0..2321
//    8  Vaychi 3-Jan-2026 "Shabbat" (Gen 47:28-50:26: Jacob's blessings, the end of Genesis)           188,302 B  marks 0..4805
//    9  the same row, "Shabbat Triennial year 2" (Gen 49:1-26)                                          48,910 B  marks 0..1271
//   10  the same row, "Shabbat Triennial year 3" (Gen 49:27-50:26)                                      82,421 B  marks 0..2115
//   11  Sh'mot 10-Jan-2026 "Shabbat" (Exod 1:1-6:1)                                                   284,500 B  marks 0..7260
//   12  the same row, "Shabbat Triennial year 2" (Exod 3:1-4:17)                                       111,405 B  marks 0..2865
//   13  the same row, "Shabbat Triennial year 3" (Exod 4:18-6:1)                                        90,285 B  marks 0..2321
//   14  Va'eira 17-Jan-2026 "Shabbat" (Exod 6:2-9:35)                                                  279,272 B  marks 0..7103
//   15  the same row, "Shabbat Triennial year 2" (Exod 7:8-8:15)                                        95,171 B  marks 0..2430
//   16  the same row, "Shabbat Triennial year 3" (Exod 8:16-9:35)                                      119,235 B  marks 0..3056
//   17  Bo 24-Jan-2026 "Shabbat" (Exod 10:1-13:16)                                                     261,891 B  marks 0..6667
// Results: docs/OBSERVED.md "reference batch 209".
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

/** CAPTURE DAY (pinned, not the clock) and the range of that day every item was picked in (offset: label), in Diaspora */
const DAY = '2026-12-22';
const RANGES: Record<number, string> = { 0: '2-Dec.-2025..11-Jan.-2028' };
const RULE = '---------------------';
const TORAH_D = ['Kohen', 'Levi', 'Shlishi', 'Revii', 'Chamishi', 'Shishi', 'Shvii', 'Maftir'];
const TORAH_K = ['KOHEN', 'LEVI', 'SHLISHI', 'REVII', 'CHAMISHI', 'SHISHI', 'SHVII', 'MAFTIR'];
const SEVEN = ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir'];
const BOOK: Record<string, string> = { GEN: 'Gen', EXO: 'Exo' };
/** the tab row's ranges as the *-top.png shots show them ("Gen. 22:1-22:3", "Num. 29:1-29:6") */
const top = (rs: string[]) => rs.map((r) => { const [a, b] = r.slice(3).split('-'); return `${BOOK[r.slice(0, 3)]}. ${a}-${b}`; });

const D = { loc: 'diaspora' as Locale };
// b209-1-picker.png: Vayeira to Vaychi 2026 (the B'reisheet/Genesis and Sh'mot/Exodus headers left out; as b208-16)
const NOV26 = ['Vayeira 31-Oct-2026', 'Chayei Sarah 7-Nov-2026', 'Rosh Chodesh Kislev 10-Nov-2026/11-Nov-2026', "Tol'dot 14-Nov-2026", 'Vayeitzei 21-Nov-2026',
  'Vayishlach 28-Nov-2026', 'Vayeishev 5-Dec-2026', 'Chanukah 5-Dec-2026 > 12-Dec-2026', 'Rosh Chodesh Tevet 10-Dec-2026/11-Dec-2026', 'Mikeitz 12-Dec-2026',
  'Vayigash 19-Dec-2026', 'Fast of Tevet 20-Dec-2026', 'Vaychi 26-Dec-2026'];
// b209-2 to 17-picker.png: the top of the default range, Vayishlach 2025 to Yitro 2026 (the B'reisheet/Genesis and Sh'mot/Exodus
// headers left out)
const DEC25 = ['Vayishlach 6-Dec-2025', 'Vayeishev 13-Dec-2025', 'Chanukah 15-Dec-2025 > 22-Dec-2025', 'Mikeitz 20-Dec-2025', 'Vayigash 27-Dec-2025',
  'Fast of Tevet 30-Dec-2025', 'Vaychi 3-Jan-2026', "Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026", 'Rosh Chodesh Shevat 19-Jan-2026', 'Bo 24-Jan-2026',
  "B'shalach 31-Jan-2026", 'Yitro 7-Feb-2026'];

/** a Shabbat row as its picker shot shows it: the Torah lines (the first on the cycle set), and the haftarot */
const shab = (iso: string, label: string, cycle: Cycle, torah: string[], haf: string[], around: string[], at: number): Row => ({
  ...D, iso, label, off: 0, cycle, shown: [[`Torah readings (${label})`, ...torah], [`Haftarah readings (${label})`, ...haf]], around, at });
const T2 = 'Shabbat Triennial year 2', T3 = 'Shabbat Triennial year 3';
const TN = ['Shabbat', 'Shabbat Triennial year 1', T2, T3];
const tor = (first: string, after: string) => [first, `Shabbat afternoon (${after})`, 'Weekday'];
const H = ['Haftarah'];
const VAYEITZEI_H = ['Haftarah: Most Ashkenazim (HOS12:13-14:10)', 'Haftarah: Some Ashkenazim (HOS12:13-14:10;JOE2:26-27)', 'Haftarah: Sephardim (HOS11:7-12:12)',
  'Haftarah: Chabad (HOS11:7-12:14)'];
const VAYISHLACH_H = ['Haftarah: (Obadiah 1:1-1:21)', 'Haftarah: (Hosea 11:7-12:12-some Ashkenazim)'];
const SHMOT_H = ['Haftarah: Ashkenazim', 'Haftarah: Sephardim'];
const vayeitzei = (cy: Cycle) => shab('2026-11-21', 'Vayeitzei', cy, tor(TN[cy], 'Vayishlach'), VAYEITZEI_H, NOV26, 4);
const vayishlach = (cy: Cycle) => shab('2025-12-06', 'Vayishlach', cy, tor(TN[cy], 'Vayeishev'), VAYISHLACH_H, DEC25, 0);
const vayigash = (cy: Cycle) => shab('2025-12-27', 'Vayigash', cy, tor(TN[cy], 'Vaychi'), H, DEC25, 4);
const vaychi = (cy: Cycle) => shab('2026-01-03', 'Vaychi', cy, tor(TN[cy], "Sh'mot"), H, DEC25, 6);
const shmot = (cy: Cycle) => shab('2026-01-10', "Sh'mot", cy, tor(TN[cy], "Va'eira"), SHMOT_H, DEC25, 7);
const vaeira = (cy: Cycle) => shab('2026-01-17', "Va'eira", cy, tor(TN[cy], 'Bo'), H, DEC25, 8);
const bo = (cy: Cycle) => shab('2026-01-24', 'Bo', cy, tor(TN[cy], "B'shalach"), H, DEC25, 10);

/** the row's other lines (all groups) on the case's cycle, and for a cycle line (a "Shabbat..." line) the same row's Torah line on
 *  each other cycle year */
const isCycleLine = (text: string) => /^Shabbat( Triennial year \d)?$|\(Shabbat [^)]*\)$/.test(text);
/** a case (every item a Torah line of the eight aliyot) */
const mk = (k: string, f: string, row: Row, text: string, rs: string[], size: [number, number, number, string]): Case => ({
  k, f, bytes: size[0], last: size[1], ends: size[2], sha: size[3], row, text, type: 'Torah', melody: BINDER,
  tabs: rs.map((r, i) => `${TORAH_K[i]}=${r}`), labels: SEVEN.slice(0, rs.length), top: top(rs),
  details: [`${row.label}: ${text}`, 'Torah', RULE, ...rs.map((r, i) => `${TORAH_D[i]}: ${r}`)], neighbours: [] });
const CASES: Case[] = [
  mk('1-vayeitzei-tri3', 'b209-1-vayeitzei-triennial-3-binder.txt', vayeitzei(3), T3,
    ['GEN31:17-31:21', 'GEN31:22-31:24', 'GEN31:25-31:35', 'GEN31:36-31:42', 'GEN31:43-31:45', 'GEN31:46-31:50', 'GEN31:51-32:3', 'GEN32:1-32:3'], [92568, 2371, 44, '76fe64da1002dbe90f40e73f8ede6af919e60fcbfad609ba1649a2677b80f288']),
  mk('2-vayishlach', 'b209-2-vayishlach-shabbat-binder.txt', vayishlach(0), 'Shabbat',
    ['GEN32:4-32:13', 'GEN32:14-32:30', 'GEN32:31-33:5', 'GEN33:6-33:20', 'GEN33:21-35:11', 'GEN35:12-36:19', 'GEN36:20-36:43', 'GEN36:40-36:43'], [306569, 7828, 157, '0a0e0ca2599ee550d0d96243dcff5210f9f54e935597c6b6f0a894dbe8fb98c9']),
  mk('3-vayishlach-tri2', 'b209-3-vayishlach-triennial-2-binder.txt', vayishlach(2), T2,
    ['GEN34:1-34:4', 'GEN34:5-34:12', 'GEN34:13-34:17', 'GEN34:18-34:23', 'GEN34:24-34:31', 'GEN35:1-35:11', 'GEN35:12-35:15', 'GEN35:12-35:15'], [103933, 2659, 50, 'fb2761a69645f2fab5914730bbf120910ebbbe2ece86a32688c5d0d3b2f70c66']),
  mk('4-vayishlach-tri3', 'b209-4-vayishlach-triennial-3-binder.txt', vayishlach(3), T3,
    ['GEN35:16-35:26', 'GEN35:27-35:29', 'GEN36:1-36:8', 'GEN36:9-36:19', 'GEN36:20-36:30', 'GEN36:31-36:39', 'GEN36:40-36:43', 'GEN36:40-36:43'], [102456, 2633, 61, '26cbf28775a7cdb608315effc93a5f5327ae8b93360588f22c2f20a0f12814db']),
  mk('5-vayigash', 'b209-5-vayigash-shabbat-binder.txt', vayigash(0), 'Shabbat',
    ['GEN44:18-44:30', 'GEN44:31-45:7', 'GEN45:8-45:18', 'GEN45:19-45:27', 'GEN45:28-46:27', 'GEN46:28-47:10', 'GEN47:11-47:27', 'GEN47:25-47:27'], [233076, 5945, 109, '1cd3aba3f28570d84e620a71e3f28ebf058d865b5f8d1c6d13f4824de54a8e68']),
  mk('6-vayigash-tri2', 'b209-6-vayigash-triennial-2-binder.txt', vayigash(2), T2,
    ['GEN45:28-46:4', 'GEN46:5-46:7', 'GEN46:8-46:11', 'GEN46:12-46:15', 'GEN46:16-46:18', 'GEN46:19-46:22', 'GEN46:23-46:27', 'GEN46:23-46:27'], [57098, 1470, 33, 'a9c103c0b47f9be9bb0368883f837357a9bcc78c5e25d5b143526993b890eb39']),
  mk('7-vayigash-tri3', 'b209-7-vayigash-triennial-3-binder.txt', vayigash(3), T3,
    ['GEN46:28-46:30', 'GEN46:31-46:34', 'GEN47:1-47:6', 'GEN47:7-47:10', 'GEN47:11-47:19', 'GEN47:20-47:22', 'GEN47:23-47:27', 'GEN47:25-47:27'], [90785, 2321, 37, 'e53ee421cb033861ee37deef943b8e52daf679294511cd0e269e93db60887adc']),
  mk('8-vaychi', 'b209-8-vaychi-shabbat-binder.txt', vaychi(0), 'Shabbat',
    ['GEN47:28-48:9', 'GEN48:10-48:16', 'GEN48:17-48:22', 'GEN49:1-49:18', 'GEN49:19-49:26', 'GEN49:27-50:20', 'GEN50:21-50:26', 'GEN50:23-50:26'], [188302, 4805, 89, 'e795f23a0de2a0fcef62c94c10c1dbda42759125afbacc2ed91084d3fc4c3a43']),
  mk('9-vaychi-tri2', 'b209-9-vaychi-triennial-2-binder.txt', vaychi(2), T2,
    ['GEN49:1-49:4', 'GEN49:5-49:7', 'GEN49:8-49:12', 'GEN49:13-49:15', 'GEN49:16-49:18', 'GEN49:19-49:21', 'GEN49:22-49:26', 'GEN49:22-49:26'], [48910, 1271, 31, 'f10e4cf4399ddd1ae1022139dd3b18fd0e0aa4164587d2f3f3d48f958c9db4fb']),
  mk('10-vaychi-tri3', 'b209-10-vaychi-triennial-3-binder.txt', vaychi(3), T3,
    ['GEN49:27-49:30', 'GEN49:31-49:33', 'GEN50:1-50:6', 'GEN50:7-50:9', 'GEN50:10-50:14', 'GEN50:15-50:20', 'GEN50:21-50:26', 'GEN50:23-50:26'], [82421, 2115, 37, '1e0e2e38cb69752db6154ed5b1daa98c29a504480931c27adc1aaaa94ef445f9']),
  mk('11-shmot', 'b209-11-shmot-shabbat-binder.txt', shmot(0), 'Shabbat',
    ['EXO1:1-1:17', 'EXO1:18-2:10', 'EXO2:11-2:25', 'EXO3:1-3:15', 'EXO3:16-4:17', 'EXO4:18-4:31', 'EXO5:1-6:1', 'EXO5:22-6:1'], [284500, 7260, 127, '2c2af2b8c3f3fbeddc868171228a8093774f48abdd3cf0aa3c3236a374207d3a']),
  mk('12-shmot-tri2', 'b209-12-shmot-triennial-2-binder.txt', shmot(2), T2,
    ['EXO3:1-3:6', 'EXO3:7-3:10', 'EXO3:11-3:15', 'EXO3:16-3:22', 'EXO4:1-4:5', 'EXO4:6-4:9', 'EXO4:10-4:17', 'EXO4:14-4:17'], [111405, 2865, 43, 'dda9d04753ac81069beb8a9b173f1daeadb6f5582b866b47444cc6b9514a5981']),
  mk('13-shmot-tri3', 'b209-13-shmot-triennial-3-binder.txt', shmot(3), T3,
    ['EXO4:18-4:20', 'EXO4:21-4:26', 'EXO4:27-4:31', 'EXO5:1-5:5', 'EXO5:6-5:9', 'EXO5:10-5:14', 'EXO5:15-6:1', 'EXO5:22-6:1'], [90285, 2321, 41, '98b0b103b576e16d4fe5f0fc60f5a77002895d9b1d1caab9b98169e32b0a6b8c']),
  mk('14-vaeira', 'b209-14-vaeira-shabbat-binder.txt', vaeira(0), 'Shabbat',
    ['EXO6:2-6:13', 'EXO6:14-6:28', 'EXO6:29-7:7', 'EXO7:8-8:6', 'EXO8:7-8:18', 'EXO8:19-9:16', 'EXO9:17-9:35', 'EXO9:33-9:35'], [279272, 7103, 124, '4720f8aceca6dea60d49fc3418d52fdad1f2daada1edfdde32a76eb50d8c2a3f']),
  mk('15-vaeira-tri2', 'b209-15-vaeira-triennial-2-binder.txt', vaeira(2), T2,
    ['EXO7:8-7:13', 'EXO7:14-7:18', 'EXO7:19-7:25', 'EXO7:26-7:29', 'EXO8:1-8:6', 'EXO8:7-8:11', 'EXO8:12-8:15', 'EXO8:12-8:15'], [95171, 2430, 41, '0f14f9c7a6deb0e58c829afc80beac606697b21e5e7f18dce91933869af4d124']),
  mk('16-vaeira-tri3', 'b209-16-vaeira-triennial-3-binder.txt', vaeira(3), T3,
    ['EXO8:16-8:23', 'EXO8:24-8:28', 'EXO9:1-9:7', 'EXO9:8-9:16', 'EXO9:17-9:21', 'EXO9:22-9:26', 'EXO9:27-9:35', 'EXO9:33-9:35'], [119235, 3056, 51, 'edc18d248ce3fe8a769419f7c0073e24a888e75cf58a0701de22a7fe2e0eba81']),
  mk('17-bo', 'b209-17-bo-shabbat-binder.txt', bo(0), 'Shabbat',
    ['EXO10:1-10:11', 'EXO10:12-10:23', 'EXO10:24-11:3', 'EXO11:4-12:20', 'EXO12:21-12:28', 'EXO12:29-12:51', 'EXO13:1-13:16', 'EXO13:14-13:16'], [261891, 6667, 109, 'cd1d32e2cb42ae91ef7f35eaa7ed86e4772b916f89fb8825e8569a8a7cc0b902']),
];
const ROWS = CASES.map((c) => c.row);
/** neighbour lines that sing the captured string too (pinned equal, not red); found by the red check below, which pins every
 *  equal neighbour here */
const SAME: [string, Other][] = [];
const SAME_N = 0;
const TITLE = "b209: phase 3, seventeen Torah readings whole in Binder (Vayeitzei year 3; Vayishlach, Vayigash, Vaychi, Sh'mot, Va'eira Annual and Triennial years 2 and 3; Bo)";

// ---- the shared body (speak-b208's) ----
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
      const rs = rowsIn(row.off, row.loc), i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} ${row.iso}`).toEqual(row.around);
    }
    // red: the day before shows other ranges; the neighbouring offsets are other ranges; a row of another range is not in the default
    for (const o of Object.keys(RANGES).map(Number)) {
      expect(lab(rangeOn(o, 'diaspora', '2026-12-21')), `offset ${o} on 21-Dec`).not.toBe(RANGES[o]);
      for (const x of [o - 1, o + 1]) expect(lab(rangeOn(x)), `offset ${x}`).not.toBe(RANGES[o]);
    }
    // every pick in the default range, in Diaspora
    expect(ROWS.filter((r) => r.off !== 0 || r.loc !== 'diaspora')).toEqual([]);
    // red: a row's list a year on (the same parshiyot) is not the shot's
    for (const around of [NOV26, DEC25]) {
      const rs = rowsIn(1, 'diaspora'), i = rs.findIndex((x) => x.startsWith(around[0].split(' ')[0] + ' '));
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
    expect(tri.length).toBe(11);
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

}, 1800000);
