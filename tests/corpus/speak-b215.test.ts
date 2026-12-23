// THE b215 GATE (reference batch 215, 2026-12-22/23: tt-handoff/shots/b215/README.txt, SHA256SUMS verified (141 files); copies in
// tests/fixtures/golden/b215-*). The twentieth batch of phase 3 of the verify plan (docs/verify-plan.md): seventeen haftarot of
// Exodus and Leviticus played whole in "Ashkenazic - Binder", set in What you hear on the Haftarah list (*-style.png: all seventeen
// melody boxes pixel-identical). TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab ticked,
// toolbar Play from the first tab's w1 to the end, one speak call each (.times: one line each; the reference does not wait real time
// after Play), All Readings, Diaspora.
// CAPTURE DAY 2026-12-22, pinned, not the clock (the app's clock was set to 22-Dec-2026 for every launch, a fake clock for Wine
// only): the default range 2-Dec.-2025..11-Jan.-2028; item 8 at -1 year 14-Dec.-2024..23-Jan.-2027, item 16 at -2 years
// 23-Dec.-2023..31-Jan.-2026, item 11 at +8 years 3-Dec.-2033..12-Jan.-2036 (range-b215-N.png = range-ref-*-22dec.png, AE 0).
// Items 15-17 came from a second run after two launch crashes (a harness problem; nothing was captured from those launches).
// Each item is opened from the picker row and line *-picker.png shows (rowOptions, Details = our tabs, *-top.png = the tab row).
//    1  Vayigash 27-Dec-2025 "Haftarah" (Eze 37:15-28)                                                          39,741 B  marks 0..1052
//    2  Vaychi 3-Jan-2026 "Haftarah" (1Ki 2:1-12)                                                               35,573 B  marks 0..938
//    3  Sh'mot 10-Jan-2026 "Haftarah: Ashkenazim" (Isa 27:6-28:13, 29:22-23)                                    53,370 B  marks 0..1399
//    4  Va'eira 17-Jan-2026 "Haftarah" (Eze 28:25-29:21)                                                        63,593 B  marks 0..1651
//    5  Bo 24-Jan-2026 "Haftarah" (Jer 46:13-28)                                                                37,794 B  marks 0..994
//    6  Yitro 7-Feb-2026 "Haftarah: Most Ashkenazim" (Isa 6:1-7:6, 9:5-6)                                       54,922 B  marks 0..1443
//    7  the same row, "Haftarah: Sephardim and Chabad" (Isa 6:1-13)                                             30,397 B  marks 0..803
//    8  Mishpatim 22-Feb-2025 (-1 year) "Haftarah" (Jer 34:8-22, 33:25-26)                                      52,922 B  marks 0..1379
//    9  T'rumah 21-Feb-2026 "Haftarah" (1Ki 5:26-6:13)                                                          48,017 B  marks 0..1249
//   10  T'tzaveh 20-Feb-2027 "Haftarah" (Eze 43:10-27)                                                          49,010 B  marks 0..1290
//   11  Vayakhel 3-Mar-2035 (+8 years) "Haftarah: Sephardim and Chabad" (1Ki 7:13-26)                           41,102 B  marks 0..1088
//   12  Vayikra 21-Mar-2026 "Haftarah" (Isa 43:21-44:23)                                                        63,190 B  marks 0..1643
//   13  Sh'mini 11-Apr-2026 "Haftarah: Most Ashkenazim" (2Sa 6:1-7:17)                                         103,642 B  marks 0..2684
//   14  the same row, "Haftarah: Chabad and Sephardim" (2Sa 6:1-19)                                             51,423 B  marks 0..1347
//   15  Tazria 10-Apr-2027 "Haftarah" (2Ki 4:42-5:19)                                                           67,052 B  marks 0..1750
//   16  K'doshim 11-May-2024 (-2 years) "Haftarah: Some Ashkenazim (EZE22:1-19)" (Eze 22:1-19)                  35,465 B  marks 0..933
//   17  Emor 2-May-2026 "Haftarah" (Eze 44:15-31)                                                               42,258 B  marks 0..1105
// Shared verses: item 7 is item 6's first chapter and item 14 item 13's first, and item 16 runs on from b202-14 (Acharei
// "Haftarah: Sephardim", Eze 22:1-16): each shared run is pinned equal mark for mark, up to the shorter line's last verse (sung
// with the haftarah's closing cadence).
// Results: docs/OBSERVED.md "reference batch 215".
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
const RANGES: [number, Locale, string][] = [[0, 'diaspora', '2-Dec.-2025..11-Jan.-2028'], [-1, 'diaspora', '14-Dec.-2024..23-Jan.-2027'],
  [-2, 'diaspora', '23-Dec.-2023..31-Jan.-2026'], [8, 'diaspora', '3-Dec.-2033..12-Jan.-2036']];
const RULE = '---------------------';
const BOOK: Record<string, string> = { ISA: 'Isa', EZE: 'Eze', JER: 'Jer', '1KI': '1Ki', '2KI': '2Ki', '2SA': '2Sa' };
/** the tab row's ranges as the *-top.png shots show them ("Eze. 37:15-37:28", "2Sa. 6:1-7:17") */
const top = (rs: string[]) => rs.map((r) => { const [a, b] = r.slice(3).split('-'); return `${BOOK[r.slice(0, 3)]}. ${a}-${b}`; });

const D = 'diaspora' as Locale;
// b215-1..5-picker.png: Vayishlach 2025 to Yitro 2026 (the Sh'mot/Exodus header left out)
const DEC25 = ['Vayishlach 6-Dec-2025', 'Vayeishev 13-Dec-2025', 'Chanukah 15-Dec-2025 > 22-Dec-2025', 'Mikeitz 20-Dec-2025', 'Vayigash 27-Dec-2025',
  'Fast of Tevet 30-Dec-2025', 'Vaychi 3-Jan-2026', "Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026", 'Rosh Chodesh Shevat 19-Jan-2026', 'Bo 24-Jan-2026',
  "B'shalach 31-Jan-2026", 'Yitro 7-Feb-2026'];
// b215-6/7/9-picker.png: B'shalach to Tzav 2026 (the Vayikra/Leviticus header left out)
const FEB26 = ["B'shalach 31-Jan-2026", 'Yitro 7-Feb-2026', 'Mishpatim 14-Feb-2026', 'Rosh Chodesh Adar 17-Feb-2026/18-Feb-2026', "T'rumah 21-Feb-2026",
  "T'tzaveh 28-Feb-2026", 'Fast of Esther 2-Mar-2026', 'Purim 3-Mar-2026', 'Ki Tissa 7-Mar-2026', "Vayakhel+P'kudei 14-Mar-2026",
  'Rosh Chodesh Nisan 19-Mar-2026', 'Vayikra 21-Mar-2026', 'Tzav 28-Mar-2026'];
// b215-8-picker.png (-1 year): B'shalach to Vayikra 2025
const FEB25 = ["B'shalach 8-Feb-2025", 'Yitro 15-Feb-2025', 'Mishpatim 22-Feb-2025', 'Rosh Chodesh Adar 28-Feb-2025/1-Mar-2025', "T'rumah 1-Mar-2025",
  "T'tzaveh 8-Mar-2025", 'Fast of Esther 13-Mar-2025', 'Purim 14-Mar-2025', 'Ki Tissa 15-Mar-2025', 'Vayakhel 22-Mar-2025', "P'kudei 29-Mar-2025",
  'Rosh Chodesh Nisan 30-Mar-2025', 'Vayikra 5-Apr-2025'];
// b215-10-picker.png: Yitro to Tzav 2027 (Adar I and II)
const FEB27 = ['Yitro 30-Jan-2027', 'Mishpatim 6-Feb-2027', 'Rosh Chodesh Adar I 7-Feb-2027/8-Feb-2027', "T'rumah 13-Feb-2027", "T'tzaveh 20-Feb-2027",
  'Ki Tissa 27-Feb-2027', 'Vayakhel 6-Mar-2027', 'Rosh Chodesh Adar II 9-Mar-2027/10-Mar-2027', "P'kudei 13-Mar-2027", 'Vayikra 20-Mar-2027',
  'Fast of Esther 22-Mar-2027', 'Purim 23-Mar-2027', 'Tzav 27-Mar-2027'];
// b215-11-picker.png (+8 years): Bo to the Fast of Esther 2035
const MAR35 = ['Bo 13-Jan-2035', "B'shalach 20-Jan-2035", 'Yitro 27-Jan-2035', 'Mishpatim 3-Feb-2035', 'Rosh Chodesh Adar I 9-Feb-2035/10-Feb-2035',
  "T'rumah 10-Feb-2035", "T'tzaveh 17-Feb-2035", 'Ki Tissa 24-Feb-2035', 'Vayakhel 3-Mar-2035', "P'kudei 10-Mar-2035",
  'Rosh Chodesh Adar II 11-Mar-2035/12-Mar-2035', 'Vayikra 17-Mar-2035', 'Fast of Esther 22-Mar-2035'];
// b215-12/13/14-picker.png: Vayikra to Nasso 2026 (the B'midbar/Numbers header left out)
const MAR26 = ['Vayikra 21-Mar-2026', 'Tzav 28-Mar-2026', 'Pesach 2-Apr-2026 > 9-Apr-2026', "Sh'mini 11-Apr-2026", 'Rosh Chodesh Iyyar 17-Apr-2026/18-Apr-2026',
  "Tazria+M'tzora 18-Apr-2026", "Acharei+K'doshim 25-Apr-2026", 'Emor 2-May-2026', "B'har+B'chukotai 9-May-2026", "B'midbar 16-May-2026",
  'Rosh Chodesh Sivan 17-May-2026', 'Shavuot 22-May-2026/23-May-2026', 'Nasso 30-May-2026'];
// b215-15-picker.png: Purim to B'chukotai 2027
const APR27 = ['Purim 23-Mar-2027', 'Tzav 27-Mar-2027', "Sh'mini 3-Apr-2027", 'Rosh Chodesh Nisan 8-Apr-2027', 'Tazria 10-Apr-2027', "M'tzora 17-Apr-2027",
  'Pesach 22-Apr-2027 > 29-Apr-2027', 'Acharei 1-May-2027', 'Rosh Chodesh Iyyar 7-May-2027/8-May-2027', "K'doshim 8-May-2027", 'Emor 15-May-2027',
  "B'har 22-May-2027", "B'chukotai 29-May-2027"];
// b215-16-picker.png (-2 years): Tazria to Nasso 2024 (the B'midbar/Numbers header left out)
const APR24 = ['Tazria 13-Apr-2024', "M'tzora 20-Apr-2024", 'Pesach 23-Apr-2024 > 30-Apr-2024', 'Acharei 4-May-2024', 'Rosh Chodesh Iyyar 8-May-2024/9-May-2024',
  "K'doshim 11-May-2024", 'Emor 18-May-2024', "B'har 25-May-2024", "B'chukotai 1-Jun-2024", 'Rosh Chodesh Sivan 7-Jun-2024', "B'midbar 8-Jun-2024",
  'Shavuot 12-Jun-2024/13-Jun-2024', 'Nasso 15-Jun-2024'];
// b215-17-picker.png: Acharei+K'doshim to the Fast of Tammuz 2026 (the B'midbar/Numbers header left out)
const MAY26 = ["Acharei+K'doshim 25-Apr-2026", 'Emor 2-May-2026', "B'har+B'chukotai 9-May-2026", "B'midbar 16-May-2026", 'Rosh Chodesh Sivan 17-May-2026',
  'Shavuot 22-May-2026/23-May-2026', 'Nasso 30-May-2026', "B'ha'alotcha 6-Jun-2026", "Sh'lach 13-Jun-2026", 'Rosh Chodesh Tammuz 15-Jun-2026/16-Jun-2026',
  'Korach 20-Jun-2026', 'Chukkat+Balak 27-Jun-2026', 'Fast of Tammuz 2-Jul-2026'];
const LISTS: [string[], number, Locale][] = [[DEC25, 0, D], [FEB26, 0, D], [FEB25, -1, D], [FEB27, 0, D], [MAR35, 8, D], [MAR26, 0, D], [APR27, 0, D],
  [APR24, -2, D], [MAY26, 0, D]];

const row = (iso: string, label: string, off: number, loc: Locale, shown: string[][], around: string[], at: number): Row =>
  ({ iso, label, off, loc, cycle: 0, shown, around, at });
/** a Shabbat row as its picker shot shows it: the Torah lines and the haftarot */
const shab = (iso: string, label: string, off: number, torah: string[], haf: string[], around: string[], at: number): Row =>
  row(iso, label, off, D, [[`Torah readings (${label})`, ...torah], [`Haftarah readings (${label})`, ...haf]], around, at);
const tor = (after: string, first = 'Shabbat') => [first, `Shabbat afternoon (${after})`, 'Weekday'];
const H = ['Haftarah'];
// the rows (b215-N-picker.png); T'rumah's afternoon line reads "T'tazaveh" in the shot and in sedrot.xml, and Vayakhel's first
// haftarah "Most Ashkenzim" (both as shown)
const VAYIGASH = shab('2025-12-27', 'Vayigash', 0, tor('Vaychi'), H, DEC25, 4);
const VAYCHI = shab('2026-01-03', 'Vaychi', 0, tor("Sh'mot"), H, DEC25, 6);
const SHMOT = shab('2026-01-10', "Sh'mot", 0, tor("Va'eira"), ['Haftarah: Ashkenazim', 'Haftarah: Sephardim'], DEC25, 7);
const VAEIRA = shab('2026-01-17', "Va'eira", 0, tor('Bo'), H, DEC25, 8);
const BO = shab('2026-01-24', 'Bo', 0, tor("B'shalach"), H, DEC25, 10);
const YITRO = shab('2026-02-07', 'Yitro', 0, tor('Mishpatim'), ['Haftarah: Most Ashkenazim', 'Haftarah: Sephardim and Chabad'], FEB26, 1);
const MISHPATIM25 = shab('2025-02-22', 'Mishpatim', -1, tor("T'rumah"), H, FEB25, 2);
const TRUMAH = shab('2026-02-21', "T'rumah", 0, ['Shabbat: Shlishi at Exodus 25:31', 'Shabbat: Shlishi at Exodus 26:1', "Shabbat afternoon (T'tazaveh)", 'Weekday'],
  H, FEB26, 4);
const TTZAVEH27 = shab('2027-02-20', "T'tzaveh", 0, tor('Ki Tissa'), H, FEB27, 4);
const VAYAKHEL35 = shab('2035-03-03', 'Vayakhel', 8, tor("P'kudei"), ['Haftarah: Most Ashkenzim', 'Haftarah: Sephardim and Chabad'], MAR35, 8);
const VAYIKRA = shab('2026-03-21', 'Vayikra', 0, tor('Tzav'), H, MAR26, 0);
const SHMINI = shab('2026-04-11', "Sh'mini", 0, tor('Tazria'), ['Haftarah: Most Ashkenazim', 'Haftarah: Chabad and Sephardim'], MAR26, 3);
const TAZRIA27 = shab('2027-04-10', 'Tazria', 0, tor("M'tzora"), H, APR27, 4);
const KDOSHIM24 = shab('2024-05-11', "K'doshim", -2, tor('Emor'), ['Haftarah: Ashkenazim (EZE22:1-16)', 'Haftarah: Some Ashkenazim (EZE22:1-19)',
  'Haftarah: Sephardim,Chabad,Italian(EZE20:2-20:20)', 'Ashkenazim (when Special Haftarah read for Acharei: AMO9:7-15)'], APR24, 5);
const EMOR = shab('2026-05-02', 'Emor', 0, tor("B'har"), H, MAY26, 1);

/** a case: `tabs` as KEY=RANGE (a haftarah's sections R1..) */
const mk = (k: string, f: string, r: Row, text: string, tabs: string[], size: [number, number, number, string]): Case => {
  const rs = tabs.map((t) => t.split('=')[1]);
  return { k, f, bytes: size[0], last: size[1], ends: size[2], sha: size[3], row: r, text, type: 'Haftarah', tabs,
    labels: rs.map((_, i) => `Section ${i + 1}`), top: top(rs),
    details: [`${r.label}: ${text}`, 'Haftarah', RULE, ...rs.map((x, i) => `Reading section ${i + 1}: ${x}`)], neighbours: [] };
};
const CASES: Case[] = [
  mk('1-vayigash-haf', 'b215-1-vayigash-haftarah-binder.txt', VAYIGASH, 'Haftarah', ['R1=EZE37:15-37:28'],
    [39741, 1052, 14, '1afa6bfd219f7466ae2720815b93c649e86f73e501cebf355da7a4dffcc44321']),
  mk('2-vaychi-haf', 'b215-2-vaychi-haftarah-binder.txt', VAYCHI, 'Haftarah', ['R1=1KI2:1-2:12'],
    [35573, 938, 12, '436791342e62d3d058c0de4140a1a21033028c4d3736637bd26e5ccdba4e18be']),
  mk('3-shmot-haf-ashk', 'b215-3-shmot-haftarah-ashkenazim-binder.txt', SHMOT, 'Haftarah: Ashkenazim', ['R1=ISA27:6-28:13', 'R2=ISA29:22-29:23'],
    [53370, 1399, 23, 'cb7a5bc084a7d6f90e1e9a8d9748df990618682ef2e67c357dd3201a759ffaac']),
  mk('4-vaeira-haf', 'b215-4-vaeira-haftarah-binder.txt', VAEIRA, 'Haftarah', ['R1=EZE28:25-29:21'],
    [63593, 1651, 23, '6089948413ac29793fd02b7ff9c2dd2d9f8c8d95e4dad547f471abd0edeaf5fe']),
  mk('5-bo-haf', 'b215-5-bo-haftarah-binder.txt', BO, 'Haftarah', ['R1=JER46:13-46:28'],
    [37794, 994, 16, 'bfbf83ace9d4adaa1100f60268dd43162ace927e83f1477f90693c9462814161']),
  mk('6-yitro-haf-most-ashk', 'b215-6-yitro-haftarah-most-ashkenazim-binder.txt', YITRO, 'Haftarah: Most Ashkenazim', ['R1=ISA6:1-7:6', 'R2=ISA9:5-9:6'],
    [54922, 1443, 21, '78762edc8203ed884f37172d0c85d9c582bb6428b3c1c0d7763805f94a242f1f']),
  mk('7-yitro-haf-seph', 'b215-7-yitro-haftarah-sephardim-chabad-binder.txt', YITRO, 'Haftarah: Sephardim and Chabad', ['R1=ISA6:1-6:13'],
    [30397, 803, 13, '28eb7601cb72f7602f220a6f7ac79d8025ba3185f57417aa23aacb99b4e74b7b']),
  mk('8-mishpatim-haf-2025', 'b215-8-mishpatim-haftarah-2025-binder.txt', MISHPATIM25, 'Haftarah', ['R1=JER34:8-34:22', 'R2=JER33:25-33:26'],
    [52922, 1379, 17, '89ada84400b899eb518206734583494fc5ec0c58a11458feed27a3209d1db924']),
  mk('9-trumah-haf', 'b215-9-trumah-haftarah-binder.txt', TRUMAH, 'Haftarah', ['R1=1KI5:26-6:13'],
    [48017, 1249, 20, '0712d0426df6bf9f1db2d8bc29cbfa2abc72b1b99d6b8b8fa38eab4bc6fdecad']),
  mk('10-ttzaveh-haf-2027', 'b215-10-ttzaveh-haftarah-2027-binder.txt', TTZAVEH27, 'Haftarah', ['R1=EZE43:10-43:27'],
    [49010, 1290, 18, 'd30904f7ae62152ec0ad120b0b27bafda8648cfdb8505c5fa05e6a61486d39f9']),
  mk('11-vayakhel-haf-seph-2035', 'b215-11-vayakhel-haftarah-sephardim-chabad-2035-binder.txt', VAYAKHEL35, 'Haftarah: Sephardim and Chabad', ['R1=1KI7:13-7:26'],
    [41102, 1088, 14, '1f342a6b23e85c4b22054e2071e6b5edda5ab983f2b3a4f6d5a7d3d1714878c9']),
  mk('12-vayikra-haf', 'b215-12-vayikra-haftarah-binder.txt', VAYIKRA, 'Haftarah', ['R1=ISA43:21-44:23'],
    [63190, 1643, 31, '06a62a9497ced7454f1735d65fa0c1a08880abb20355ef08ca626c38ab820f0c']),
  mk('13-shmini-haf-most-ashk', 'b215-13-shmini-haftarah-most-ashkenazim-binder.txt', SHMINI, 'Haftarah: Most Ashkenazim', ['R1=2SA6:1-7:17'],
    [103642, 2684, 40, 'd49ca450e2e275a425c861be5092fd0751fb529032dc4bf149b8a30264e73390']),
  mk('14-shmini-haf-chabad-seph', 'b215-14-shmini-haftarah-chabad-sephardim-binder.txt', SHMINI, 'Haftarah: Chabad and Sephardim', ['R1=2SA6:1-6:19'],
    [51423, 1347, 19, '9d10e948e1e28da2ea753806a92d8ba906f256d5b0a8478ac69292f5e683e076']),
  mk('15-tazria-haf-2027', 'b215-15-tazria-haftarah-2027-binder.txt', TAZRIA27, 'Haftarah', ['R1=2KI4:42-5:19'],
    [67052, 1750, 22, '237c507f519479a38a7e1ab407ee8bf14a244c15e1f099e014e61be1bc7c794e']),
  mk('16-kdoshim-haf-some-ashk-2024', 'b215-16-kdoshim-haftarah-some-ashkenazim-eze22-2024-binder.txt', KDOSHIM24, 'Haftarah: Some Ashkenazim (EZE22:1-19)',
    ['R1=EZE22:1-22:19'], [35465, 933, 19, 'd5bf9e8a0b1c6df51ebc469ec4d64785386511062d89b01e4eaa24228ecf1880']),
  mk('17-emor-haf', 'b215-17-emor-haftarah-binder.txt', EMOR, 'Haftarah', ['R1=EZE44:15-44:31'],
    [42258, 1105, 17, 'dbb1eabdcb85fa40090f98e7d77b1f4eaae218f5c2940232000222921fe8cdd5']),
];
const ROWS = CASES.map((c) => c.row);
/** neighbour lines that sing the captured string too (pinned equal, not red); found by the red check below, which pins every
 *  equal neighbour here */
const SAME: [string, Other][] = [];
const SAME_N = 0;
/** shared verses (the request: pin the shared run equal): [the longer line's golden, the shorter one's, the last shared mark].
 *  The shorter line's last verse is its haftarah's last, sung with the closing cadence, so the run stops before it. */
const B202_14 = 'b202-14-acharei-haftarah-sephardim-2027-binder.txt';
const SHARED: [string, string, number, string][] = [
  ['b215-6-yitro-haftarah-most-ashkenazim-binder.txt', 'b215-7-yitro-haftarah-sephardim-chabad-binder.txt', 792, 'Isa 6:1-12'],
  ['b215-13-shmini-haftarah-most-ashkenazim-binder.txt', 'b215-14-shmini-haftarah-chabad-sephardim-binder.txt', 1332, '2Sa 6:1-18'],
  ['b215-16-kdoshim-haftarah-some-ashkenazim-eze22-2024-binder.txt', B202_14, 760, 'Eze 22:1-15']];
const TITLE = 'b215: phase 3, seventeen haftarot of Exodus and Leviticus whole in Binder';

// ---- the shared body (speak-b214's) ----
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
const head = (s: string) => s.slice(0, s.indexOf('[:index mark 0]'));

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
      // What you hear (*-style.png): one melody box, set to Binder on the Haftarah list
      expect(melodyRowTypes(o), c.k).toEqual({ melody: c.type, aux: null });
      expect(auxType(o), c.k).toBeNull();
    });
    it(`BYTE GATE: ${c.k}`, () => {
      const o = play(optOf(c)), g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
  }
  it("the haftarot are the sections' verses and nothing else: no blessing before or after, one sentence a verse", () => {
    expect(CASES.filter((c) => c.type === 'Haftarah').length).toBe(17);
    for (const c of CASES) {
      const g = golden(c.f);
      expect(verseEnds(g), c.k).toBe(c.tabs.reduce((n, t) => n + versesIn(t.split('=')[1]), 0));
      // the call's last sung mark is a verse end and the closing rest
      expect(g.endsWith('[JH<978,>-]  [JH]'), c.k).toBe(true);
    }
    // red: a range one verse longer counts one more
    expect(versesIn('2SA6:1-7:17')).toBe(versesIn('2SA6:1-7:16') + 1);
  });
  it('shared verses are sung the same: each shared run equal mark for mark (the same header too), the shorter line\'s closing verse not', () => {
    expect(SHARED.length).toBe(3);
    for (const [long, short, last, what] of SHARED) {
      const a = golden(long), b = golden(short), am = byMark(a), bm = byMark(b);
      expect(head(a), what).toBe(head(b));
      for (let n = 0; n <= last; n++) expect(am.get(n), `${what} mark ${n}`).toBe(bm.get(n));
      // the run ends on a verse end (a JH rest), and the next mark (the shorter line's last verse, its closing cadence) differs
      expect(bm.get(last), what).toMatch(/\[JH<\d+,>-\]$/);
      expect(am.get(last + 1) === bm.get(last + 1), `${what} mark ${last + 1}`).toBe(false);
      expect(a.slice(0, a.indexOf(`[:index mark ${last + 1}]`))).toBe(b.slice(0, b.indexOf(`[:index mark ${last + 1}]`)));
    }
    // positive control on the referent: b202-14 is Acharei's "Haftarah: Sephardim" (Eze 22:1-16), 0..774; and K'doshim 2024's
    // "Haftarah: Ashkenazim (EZE22:1-16)" (the same verses) sings it byte for byte in Binder: pinned equal
    const g202 = golden(B202_14), m202 = splitMarks(g202).marks;
    expect([markNo(m202[m202.length - 1]), verseEnds(g202)]).toEqual([774, 16]);
    const ashk = line(KDOSHIM24, 'Haftarah: Ashkenazim (EZE22:1-16)', 0);
    expect(tabParts(ashk).map((t) => t.raw)).toEqual(['EZE22:1-22:16']);
    expect(report(play(ashk), g202)).toBe('byte-identical');
    // red: a run one mark longer is not shared
    const a = byMark(golden(SHARED[0][0])), b = byMark(golden(SHARED[0][1]));
    expect(a.get(793) === b.get(793)).toBe(false);
  });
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
    // every pick in the default range but items 8 (-1 year), 11 (+8 years) and 16 (-2 years), all in Diaspora
    expect(CASES.filter((c) => c.row.off !== 0).map((c) => `${c.k} ${c.row.off}`)).toEqual(['8-mishpatim-haf-2025 -1', '11-vayakhel-haf-seph-2035 8',
      '16-kdoshim-haf-some-ashk-2024 -2']);
    expect(CASES.every((c) => c.row.loc === 'diaspora')).toBe(true);
    // red: each off-default row is not in the default range's list
    for (const c of CASES.filter((x) => x.row.off !== 0)) expect(rowsIn(0, D), c.k).not.toContain(c.row.around[c.row.at]);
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
  });
  it('pinned equal: neighbour lines of the same row that sing the captured string (none in this batch)', () => {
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
    // the adjacent haftarah line of the same row, where there is one, is among the reds (positive control on the neighbour list)
    expect(neighboursOf(caseOf('6-yitro-haf-most-ashk')).map((n) => n.text)).toContain('Haftarah: Sephardim and Chabad');
    expect(neighboursOf(caseOf('16-kdoshim-haf-some-ashk-2024')).map((n) => n.text)).toContain('Haftarah: Ashkenazim (EZE22:1-16)');
    for (const c of CASES) {
      const call = play(optOf(c)), g = golden(c.f), at = Math.min(2000, call.length >> 1);
      const flipped = call.slice(0, at) + (call[at] === 'A' ? 'B' : 'A') + call.slice(at + 1);
      expect(report(call, g), c.k).toBe('byte-identical');
      expect(report(flipped, g), c.k).not.toBe('byte-identical');
    }
  });
}, 1800000);
