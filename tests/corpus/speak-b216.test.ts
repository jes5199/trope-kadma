// THE b216 GATE (reference batch 216, 2026-12-23: tt-handoff/shots/b216/README.txt, SHA256SUMS verified (141 files); copies in
// tests/fixtures/golden/b216-*). The twenty-first batch of phase 3 of the verify plan (docs/verify-plan.md): seventeen haftarot of
// Numbers, Deuteronomy and Rosh Hashanah played whole in "Ashkenazic - Binder", set in What you hear on the Haftarah list
// (*-style.png: all seventeen melody boxes pixel-identical; item 9's panel adds the "Eichah Melody:" row, on its default Spiro).
// TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab ticked, toolbar Play from the first tab's
// w1 to the end, one speak call each (.times: one line each; the reference does not wait real time after Play), All Readings, Diaspora
// but item 8 (In Israel, the radio as b216-8-picker.png shows it).
// CAPTURE DAY 2026-12-22, pinned, not the clock (the app's clock was set to 22-Dec-2026 for every launch, a fake clock for Wine
// only): the default range 2-Dec.-2025..11-Jan.-2028; items 3 and 7 at +1 year 26-Dec.-2026..3-Feb.-2029, item 8 In Israel at
// -4 years 18-Dec.-2021..27-Jan.-2024 (range-b216-N.png = range-ref-*-22dec.png, AE 0).
// Each item is opened from the picker row and line *-picker.png shows (rowOptions, Details = our tabs, *-top.png = the tab row).
//    1  B'har 22-May-2027 "Haftarah: Most Ashkenazim and Sephardim" (Jer 32:6-27)                              59,892 B  marks 0..1568
//    2  the same row, "Haftarah: Chabad" (Jer 32:6-22)                                                          46,276 B  marks 0..1213
//    3  B'midbar 27-May-2028 (+1 year) "Haftarah" (Hos 2:1-22)                                                  48,850 B  marks 0..1276
//    4  Nasso 30-May-2026 "Haftarah" (Jud 13:2-25)                                                              59,157 B  marks 0..1536
//    5  Sh'lach 13-Jun-2026 "Haftarah" (Jos 2:1-24)                                                             68,671 B  marks 0..1791
//    6  Korach 20-Jun-2026 "Haftarah" (1Sa 11:14-12:22)                                                         68,885 B  marks 0..1788
//    7  Chukkat 1-Jul-2028 (+1 year) "Haftarah" (Jud 11:1-33)                                                   85,436 B  marks 0..2207
//    8  In Israel: Pinchas 16-Jul-2022 (-4 years) "Haftarah: Before 17th of Tammuz" (1Ki 18:46-19:21)            64,493 B  marks 0..1677
//    9  D'varim 18-Jul-2026 "Haftarah - Eichah Melody" (Isa 1:1-27; 1:2-26 in the Eichah melody, Spiro)        55,891 B  marks 0..1473
//   10  the same row, "Haftarah - Standard melody" (Isa 1:1-27)                                                 53,158 B  marks 0..1393
//   11  Va'etchanan 25-Jul-2026 "Haftarah" (Isa 40:1-26)                                                        46,643 B  marks 0..1220
//   12  Eikev 1-Aug-2026 "Haftarah" (Isa 49:14-51:3)                                                            64,080 B  marks 0..1667
//   13  Shoftim 15-Aug-2026 "Haftarah" (Isa 51:12-52:12)                                                        53,461 B  marks 0..1402
//   14  Ki Tavo 29-Aug-2026 "Haftarah" (Isa 60:1-22)                                                            47,849 B  marks 0..1242
//   15  Rosh Hashanah 12-Sep-2026/13-Sep-2026 "Haftarah Rosh Hashanah Day 1" (1Sa 1:1-2:10)                     86,499 B  marks 0..2249
//   16  the same row, "Haftarah Rosh Hashanah Day 1 (Alt: Nehemiah 7:72)" (Neh 7:72-8:3, 8:9-10)                20,393 B  marks 0..533
//   17  the same row, "Haftarah Rosh Hashanah Day 2" (Jer 31:1-19)                                              46,317 B  marks 0..1219
// Shared verses: item 2 is item 1's first sixteen verses and its own closing one; the run is pinned equal mark for mark through
// Jer 32:21 and on into 32:22 up to the closing cadence. Items 9 and 10 are the same verses (Isa 1:1-27) sung two ways: equal on
// 1:1 and 1:27 (Binder's standard melody in both), different on every verse 1:2-26 (the Eichah melody in item 9), and item 9's
// 1:2-26 is b101-3's (Common Melody with the same Spiro Eichah melody) verse for verse.
// Results: docs/OBSERVED.md "reference batch 216".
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
  tabs: string[]; labels: string[]; top: string[]; details: string[]; aux: string | null; neighbours: Other[] };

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
/** The option's TYPEAUX melody as item 9's What you hear shows it (b216-9-style.png: "Eichah Melody: Ashkenazic - Spiro", its
 *  default), or none. */
const auxOf = (o: SedrotOption): Style | null => { const t = auxType(o); return t ? chosenStyle(styles, t, SPIRO)! : null; };
/** The toolbar's Play with nothing selected on the first tab, every tab ticked: the whole call. */
const play = (o: SedrotOption, style: Style = styleOf(o), aux: Style | null = auxOf(o)) => {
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
/** a call's verses: each verse's marks (to its verse end), the closing rest last; with the index numbers taken out, so a verse
 *  can be compared across calls whose numbering differs */
const verses = (s: string) => {
  const out: string[][] = [];
  let cur: string[] = [];
  for (const m of splitMarks(s).marks) { cur.push(m); if (m.includes('.]')) { out.push(cur); cur = []; } }
  if (cur.length) out.push(cur);
  return out;
};
const bare = (ms: string[]) => ms.join('').replace(/\[:index mark \d+\]/g, '');
/** per verse, '=' where two calls sing it the same and 'x' where not */
const sameVerses = (a: string, b: string) => {
  const va = verses(a), vb = verses(b);
  expect(va.length).toBe(vb.length);
  return va.map((v, i) => (bare(v) === bare(vb[i]) ? '=' : 'x')).join('');
};

/** CAPTURE DAY (pinned, not the clock) and the ranges of that day the items were picked in ([offset, location, label]) */
const DAY = '2026-12-22';
const D = 'diaspora' as Locale, I = 'israel' as Locale;
const RANGES: [number, Locale, string][] = [[0, D, '2-Dec.-2025..11-Jan.-2028'], [1, D, '26-Dec.-2026..3-Feb.-2029'],
  [-4, I, '18-Dec.-2021..27-Jan.-2024']];
const RULE = '---------------------';
const BOOK: Record<string, string> = { ISA: 'Isa', JER: 'Jer', HOS: 'Hos', JUD: 'Jud', JOS: 'Jos', '1SA': '1Sa', '1KI': '1Ki', NEH: 'Neh' };
/** the tab row's ranges as the *-top.png shots show them ("1Sa. 11:14-12:22", "Neh. 7:72-8:3") */
const top = (rs: string[]) => rs.map((r) => { const [a, b] = r.slice(3).split('-'); return `${BOOK[r.slice(0, 3)]}. ${a}-${b}`; });

// b216-1/2-picker.png: Pesach to Sh'lach 2027 (the B'midbar/Numbers header left out)
const MAY27 = ['Pesach 22-Apr-2027 > 29-Apr-2027', 'Acharei 1-May-2027', 'Rosh Chodesh Iyyar 7-May-2027/8-May-2027', "K'doshim 8-May-2027", 'Emor 15-May-2027',
  "B'har 22-May-2027", "B'chukotai 29-May-2027", "B'midbar 5-Jun-2027", 'Rosh Chodesh Sivan 6-Jun-2027', 'Shavuot 11-Jun-2027/12-Jun-2027', 'Nasso 19-Jun-2027',
  "B'ha'alotcha 26-Jun-2027", "Sh'lach 3-Jul-2027"];
// b216-3-picker.png (+1 year): Rosh Chodesh Sivan to Mattot+Masei 2028 (the B'midbar/Numbers header left out)
const MAY28 = ['Rosh Chodesh Sivan 26-May-2028', "B'midbar 27-May-2028", 'Shavuot 31-May-2028/1-Jun-2028', 'Nasso 3-Jun-2028', "B'ha'alotcha 10-Jun-2028",
  "Sh'lach 17-Jun-2028", 'Korach 24-Jun-2028', 'Rosh Chodesh Tammuz 24-Jun-2028/25-Jun-2028', 'Chukkat 1-Jul-2028', 'Balak 8-Jul-2028',
  'Fast of Tammuz 11-Jul-2028', 'Pinchas 15-Jul-2028', 'Mattot+Masei 22-Jul-2028'];
// b216-7-picker.png (+1 year): Sh'lach to Eikev 2028 (the D'varim/Deuteronomy header left out)
const JUL28 = ["Sh'lach 17-Jun-2028", 'Korach 24-Jun-2028', 'Rosh Chodesh Tammuz 24-Jun-2028/25-Jun-2028', 'Chukkat 1-Jul-2028', 'Balak 8-Jul-2028',
  'Fast of Tammuz 11-Jul-2028', 'Pinchas 15-Jul-2028', 'Mattot+Masei 22-Jul-2028', 'Rosh Chodesh Av 24-Jul-2028', "D'varim 29-Jul-2028",
  "Tisha B'Av 1-Aug-2028", "Va'etchanan 5-Aug-2028", 'Eikev 12-Aug-2028'];
// b216-4/5/6-picker.png: Shavuot to Tisha B'Av 2026 (the D'varim/Deuteronomy header left out)
const MAY26 = ['Shavuot 22-May-2026/23-May-2026', 'Nasso 30-May-2026', "B'ha'alotcha 6-Jun-2026", "Sh'lach 13-Jun-2026", 'Rosh Chodesh Tammuz 15-Jun-2026/16-Jun-2026',
  'Korach 20-Jun-2026', 'Chukkat+Balak 27-Jun-2026', 'Fast of Tammuz 2-Jul-2026', 'Pinchas 4-Jul-2026', 'Mattot+Masei 11-Jul-2026', 'Rosh Chodesh Av 15-Jul-2026',
  "D'varim 18-Jul-2026", "Tisha B'Av 23-Jul-2026"];
// b216-8-picker.png (In Israel, -4 years): B'ha'alotcha to Tisha B'Av 2022 (the D'varim/Deuteronomy header left out); Israel's
// Pinchas is a week ahead of the Diaspora's that summer
const JUL22 = ["B'ha'alotcha 11-Jun-2022", "Sh'lach 18-Jun-2022", 'Korach 25-Jun-2022', 'Rosh Chodesh Tammuz 29-Jun-2022/30-Jun-2022', 'Chukkat 2-Jul-2022',
  'Balak 9-Jul-2022', 'Pinchas 16-Jul-2022', 'Fast of Tammuz 17-Jul-2022', 'Mattot 23-Jul-2022', 'Rosh Chodesh Av 29-Jul-2022', 'Masei 30-Jul-2022',
  "D'varim 6-Aug-2022", "Tisha B'Av 7-Aug-2022"];
// b216-9..14-picker.png: D'varim to Yom Kippur 2026
const JUL26 = ["D'varim 18-Jul-2026", "Tisha B'Av 23-Jul-2026", "Va'etchanan 25-Jul-2026", 'Eikev 1-Aug-2026', "R'eh 8-Aug-2026",
  'Rosh Chodesh Elul 13-Aug-2026/14-Aug-2026', 'Shoftim 15-Aug-2026', 'Ki Teitzei 22-Aug-2026', 'Ki Tavo 29-Aug-2026', 'Nitzavim+Vayeilech 5-Sep-2026',
  'Rosh Hashanah 12-Sep-2026/13-Sep-2026', 'Fast of Gedalia 14-Sep-2026', "Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026'];
// b216-15/16/17-picker.png: Shoftim to Simchat Torah 2026 (the B'reisheet/Genesis header left out)
const SEP26 = ['Shoftim 15-Aug-2026', 'Ki Teitzei 22-Aug-2026', 'Ki Tavo 29-Aug-2026', 'Nitzavim+Vayeilech 5-Sep-2026', 'Rosh Hashanah 12-Sep-2026/13-Sep-2026',
  'Fast of Gedalia 14-Sep-2026', "Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026', "V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026",
  'Sukkot 26-Sep-2026 > 1-Oct-2026', 'Hoshana Rabbah 2-Oct-2026', "Sh'mini Atzeret 3-Oct-2026", 'Simchat Torah 4-Oct-2026'];
const LISTS: [string[], number, Locale][] = [[MAY27, 0, D], [MAY28, 1, D], [JUL28, 1, D], [MAY26, 0, D], [JUL22, -4, I], [JUL26, 0, D], [SEP26, 0, D]];

const row = (iso: string, label: string, off: number, loc: Locale, shown: string[][], around: string[], at: number): Row =>
  ({ iso, label, off, loc, cycle: 0, shown, around, at });
/** a Shabbat row as its picker shot shows it: the Torah lines and the haftarot */
const shab = (iso: string, label: string, off: number, torah: string[], haf: string[], around: string[], at: number, loc: Locale = D): Row =>
  row(iso, label, off, loc, [[`Torah readings (${label})`, ...torah], [`Haftarah readings (${label})`, ...haf]], around, at);
const tor = (after: string, first = 'Shabbat') => [first, `Shabbat afternoon (${after})`, 'Weekday'];
const H = ['Haftarah'];
// the rows (b216-N-picker.png)
const BHAR27 = shab('2027-05-22', "B'har", 0, tor("B'chukotai"), ['Haftarah: Most Ashkenazim and Sephardim', 'Haftarah: Chabad'], MAY27, 5);
const BMIDBAR28 = shab('2028-05-27', "B'midbar", 1, ['Shabbat', 'Shabbat afternoon (Nasso: Num 4:21-4:33)', 'Shabbat afternoon (Nasso: Num 4:21-4:37)', 'Weekday'],
  H, MAY28, 1);
const NASSO = shab('2026-05-30', 'Nasso', 0, ['Shabbat', "Shabbat afternoon (B'ha'alotcha)", 'Weekday (Num 4:21-4:33)', 'Weekday (Num 4:21-4:37)'], H, MAY26, 1);
const SHLACH = shab('2026-06-13', "Sh'lach", 0, tor('Korach'), H, MAY26, 3);
const KORACH = shab('2026-06-20', 'Korach', 0, tor('Chukkat'), H, MAY26, 5);
const CHUKKAT28 = shab('2028-07-01', 'Chukkat', 1, tor('Balak'), H, JUL28, 3);
const PINCHAS22 = shab('2022-07-16', 'Pinchas', -4, tor('Mattot'), ['Haftarah: Before 17th of Tammuz'], JUL22, 6, I);
const DVARIM = shab('2026-07-18', "D'varim", 0, ['Shabbat', 'Shabbat - Sheni at v1:11', "Shabbat afternoon (Va'etchanan)", 'Weekday'],
  ['Haftarah - Eichah Melody', 'Haftarah - Standard melody'], JUL26, 0);
const VAETCHANAN = shab('2026-07-25', "Va'etchanan", 0, tor('Eikev'), H, JUL26, 2);
const EIKEV = shab('2026-08-01', 'Eikev', 0, tor("R'eh"), H, JUL26, 3);
const SHOFTIM = shab('2026-08-15', 'Shoftim', 0, tor('Ki Teitzei'), H, JUL26, 6);
const KITAVO = shab('2026-08-29', 'Ki Tavo', 0, tor('Nitzavim'), H, JUL26, 8);
// b216-15/16/17-picker.png: the Torah list is scrolled (its first line, "Shabbat Rosh Hashanah Day 1-Holiday Melody", above the
// fold, the scroll bar shown); every other line as shown
const RH = row('2026-09-12', 'Rosh Hashanah', 0, D, [['Torah readings (Rosh Hashanah)', 'Shabbat Rosh Hashanah Day 1-Holiday Melody',
  'Shabbat Rosh Hashanah Day 1-Standard Melody', "Rosh Hashanah-Holiday Melody (Reform Svc 2-B'reisheet)", "Rosh Hashanah-Standard Melody (Reform Svc 2-B'reisheet)",
  "Mincha on Shabbat - Ashkenazim (Ha'azinu)", "Mincha on Shabbat - Sephardim (Ha'azinu)", 'Rosh Hashanah Day 2-Holiday Melody', 'Rosh Hashanah Day 2-Standard Melody',
  'Rosh Hashanah Day 2-Sephardim (Standard Melody)'], ['Haftarah readings (Rosh Hashanah)', 'Haftarah Rosh Hashanah Day 1',
  'Haftarah Rosh Hashanah Day 1 (Alt: Nehemiah 7:72)', 'Haftarah Rosh Hashanah Day 2', 'Haftarah: Haftarh Rosh Hashanah Day 2 (Alt: Isaiah 55:6)']], SEP26, 4);

/** a case: `tabs` as KEY=RANGE (a haftarah's sections R1..); a holiday row's Details names the line alone (b216-15..17) */
const mk = (k: string, f: string, r: Row, text: string, tabs: string[], size: [number, number, number, string], aux: string | null = null): Case => {
  const rs = tabs.map((t) => t.split('=')[1]);
  return { k, f, bytes: size[0], last: size[1], ends: size[2], sha: size[3], row: r, text, type: 'Haftarah', tabs,
    labels: rs.map((_, i) => `Section ${i + 1}`), top: top(rs),
    details: [r === RH ? text : `${r.label}: ${text}`, 'Haftarah', RULE, ...rs.map((x, i) => `Reading section ${i + 1}: ${x}`)], aux, neighbours: [] };
};
const CASES: Case[] = [
  mk('1-bhar-haf-most-ashk-2027', 'b216-1-bhar-haftarah-most-ashkenazim-sephardim-2027-binder.txt', BHAR27, 'Haftarah: Most Ashkenazim and Sephardim', ['R1=JER32:6-32:27'],
    [59892, 1568, 22, '391214e69f83db44985597ff4b4923e9975cf3d1697daff6d50efded02a1fb90']),
  mk('2-bhar-haf-chabad-2027', 'b216-2-bhar-haftarah-chabad-2027-binder.txt', BHAR27, 'Haftarah: Chabad', ['R1=JER32:6-32:22'],
    [46276, 1213, 17, 'e6495a074bb307714951f1de713419956530a1beaf89247103118de4099161b1']),
  mk('3-bmidbar-haf-2028', 'b216-3-bmidbar-haftarah-2028-binder.txt', BMIDBAR28, 'Haftarah', ['R1=HOS2:1-2:22'],
    [48850, 1276, 22, 'e95107c2c37f783d8eaf350c4b0897137f6002af7171c02526a8f551328c51de']),
  mk('4-nasso-haf', 'b216-4-nasso-haftarah-binder.txt', NASSO, 'Haftarah', ['R1=JUD13:2-13:25'],
    [59157, 1536, 24, 'eddfe4b6b8041e4aedf6eb06380f8d563f2fdd27d34d1277f7f7004bb56c84c4']),
  mk('5-shlach-haf', 'b216-5-shlach-haftarah-binder.txt', SHLACH, 'Haftarah', ['R1=JOS2:1-2:24'],
    [68671, 1791, 24, '15d09a715b188f8fd477bd9144f1ced175056265abba26ba22d6ce3471e23f45']),
  mk('6-korach-haf', 'b216-6-korach-haftarah-binder.txt', KORACH, 'Haftarah', ['R1=1SA11:14-12:22'],
    [68885, 1788, 24, '2cbb3bd1448a6ac4e93ad7710e5856729fc1dca752d42eb0383c27c3974374fe']),
  mk('7-chukkat-haf-2028', 'b216-7-chukkat-haftarah-2028-binder.txt', CHUKKAT28, 'Haftarah', ['R1=JUD11:1-11:33'],
    [85436, 2207, 33, '509381b8309657d2af3482961e29070a836d63354d3ee872825acb0e8b4e71cd']),
  mk('8-pinchas-haf-before-17-tammuz-israel-2022', 'b216-8-pinchas-haftarah-before-17-tammuz-israel-2022-binder.txt', PINCHAS22, 'Haftarah: Before 17th of Tammuz',
    ['R1=1KI18:46-19:21'], [64493, 1677, 22, 'f3b20e1af311c738ea50bfc23aac722c2b9c2a17407b6a779572e314a2a8c6db']),
  mk('9-dvarim-haf-eichah', 'b216-9-dvarim-haftarah-eichah-melody-binder.txt', DVARIM, 'Haftarah - Eichah Melody', ['R1=ISA1:1-1:27'],
    [55891, 1473, 27, 'e02c90190ee3a664cb0f207a6a32da4c8a7331c6504dea99656e43b1e0f7e460'], 'Eichah'),
  mk('10-dvarim-haf-standard', 'b216-10-dvarim-haftarah-standard-melody-binder.txt', DVARIM, 'Haftarah - Standard melody', ['R1=ISA1:1-1:27'],
    [53158, 1393, 27, '95c8f51fc6ff3a838cb1e4b1eff898db17ce6917d0bd6416e1ad194c8e641050']),
  mk('11-vaetchanan-haf', 'b216-11-vaetchanan-haftarah-binder.txt', VAETCHANAN, 'Haftarah', ['R1=ISA40:1-40:26'],
    [46643, 1220, 26, 'a205e08d2f09e48ce11958a76ea39aae3ee6adfceedfbdea813571e28703d947']),
  mk('12-eikev-haf', 'b216-12-eikev-haftarah-binder.txt', EIKEV, 'Haftarah', ['R1=ISA49:14-51:3'],
    [64080, 1667, 27, 'f173f012a13087b40c9d53bda02665d839b0c52325da6fe0c41ae70d46aa7940']),
  mk('13-shoftim-haf', 'b216-13-shoftim-haftarah-binder.txt', SHOFTIM, 'Haftarah', ['R1=ISA51:12-52:12'],
    [53461, 1402, 24, 'fc133073d30e82461efddca759b5d447ef6c598e25bf99158b9316314c9b77af']),
  mk('14-kitavo-haf', 'b216-14-kitavo-haftarah-binder.txt', KITAVO, 'Haftarah', ['R1=ISA60:1-60:22'],
    [47849, 1242, 22, '3aa4d15c7b177e9110edcee06aca4cfd5e7a477ca8ebb7ea90d0c2e60f0eaeec']),
  mk('15-rh-haf-day1', 'b216-15-rosh-hashanah-haftarah-day1-binder.txt', RH, 'Haftarah Rosh Hashanah Day 1', ['R1=1SA1:1-2:10'],
    [86499, 2249, 38, '2a072b91275b8e1affa97963f9896bb1b9b5c2224c8f713ba1425e5578fac285']),
  mk('16-rh-haf-day1-alt-neh', 'b216-16-rosh-hashanah-haftarah-day1-alt-neh-binder.txt', RH, 'Haftarah Rosh Hashanah Day 1 (Alt: Nehemiah 7:72)',
    ['R1=NEH7:72-8:3', 'R2=NEH8:9-8:10'], [20393, 533, 6, 'bd0be68725cbf75c50362e2ffedfee5b41e606bd048a370f97e878df99500962']),
  mk('17-rh-haf-day2', 'b216-17-rosh-hashanah-haftarah-day2-binder.txt', RH, 'Haftarah Rosh Hashanah Day 2', ['R1=JER31:1-31:19'],
    [46317, 1219, 19, 'd9c1fac5533e7cd631e6a523bb3d4783be3f80dfcc64719b1fc02687f6bb0c0e']),
];
const ROWS = [...new Set(CASES.map((c) => c.row))];
/** neighbour lines that sing the captured string too (pinned equal, not red); found by the red check below, which pins every
 *  equal neighbour here */
const SAME: [string, Other][] = [];
const SAME_N = 0;
/** shared verses (the request: pin the shared run equal): [the longer line's golden, the shorter one's, the last shared mark, the
 *  first mark of the shorter line's last verse]. That verse is its haftarah's last, sung with the closing cadence: the run goes on
 *  into it and stops where the cadence begins. */
const SHARED: [string, string, number, number, string][] = [
  ['b216-1-bhar-haftarah-most-ashkenazim-sephardim-2027-binder.txt', 'b216-2-bhar-haftarah-chabad-2027-binder.txt', 1202, 1157, 'Jer 32:6-21 and 32:22 to its cadence']];
const B101_3 = 'b101-3-dvarim-haf-eichah.txt';
const TITLE = 'b216: phase 3, seventeen haftarot of Numbers, Deuteronomy and Rosh Hashanah whole in Binder';

const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => line(c.row, c.text, c.row.cycle);
const otherOf = (c: Case, n: Other) => line(n.iso ? { ...c.row, iso: n.iso, label: n.label ?? c.row.label } : c.row, n.text, n.cycle ?? c.row.cycle);
const rangeOn = (o: number, loc: Locale = D, day = DAY) => pickerRange(absFromIso(day), o, loc);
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
      // What you hear (*-style.png): the melody box set to Binder on the Haftarah list, and on item 9 alone the "Eichah Melody:"
      // row (Spiro, its default)
      expect(melodyRowTypes(o), c.k).toEqual({ melody: c.type, aux: c.aux });
      expect(auxType(o), c.k).toBe(c.aux);
      expect(auxOf(o)?.name.trim() ?? null, c.k).toBe(c.aux ? SPIRO : null);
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
    expect(versesIn('JER32:6-32:27')).toBe(versesIn('JER32:6-32:26') + 1);
  });
  it('shared verses are sung the same: the shared run equal mark for mark (the same header too), up to the closing cadence', () => {
    expect(SHARED.length).toBe(1);
    for (const [long, short, last, lastVerse, what] of SHARED) {
      const a = golden(long), b = golden(short), am = byMark(a), bm = byMark(b);
      expect(head(a), what).toBe(head(b));
      for (let n = 0; n <= last; n++) expect(am.get(n), `${what} mark ${n}`).toBe(bm.get(n));
      // the shorter line's last verse starts at `lastVerse` (all its earlier verses are in the run) and the run stops on a rest
      // inside it, where the cadence begins: the next mark differs
      const vb = verses(b);
      expect(vb.slice(0, -2).reduce((n, v) => n + v.length, 0), what).toBe(lastVerse);
      expect(lastVerse).toBeLessThanOrEqual(last);
      expect(bm.get(last), what).toMatch(/\[JH<\d+,>-\]$/);
      expect(am.get(last + 1) === bm.get(last + 1), `${what} mark ${last + 1}`).toBe(false);
      expect(a.slice(0, a.indexOf(`[:index mark ${last + 1}]`))).toBe(b.slice(0, b.indexOf(`[:index mark ${last + 1}]`)));
    }
  });
  it('items 9 and 10, Isa 1:1-27 sung two ways: equal on 1:1 and 1:27, different on each of 1:2-26 (the Eichah melody, Spiro)', () => {
    const c9 = caseOf('9-dvarim-haf-eichah'), c10 = caseOf('10-dvarim-haf-standard'), g9 = golden(c9.f), g10 = golden(c10.f);
    // positive control on the referents: the same tab, the same verses
    expect(c9.tabs).toEqual(c10.tabs);
    expect(head(g9)).toBe(head(g10));
    // 27 verses and the closing rest; '=' where the two sing a verse the same
    expect(sameVerses(g9, g10)).toBe(`=${'x'.repeat(25)}==`);
    // 1:1 is marks 0..68 in both, equal mark for mark; 1:2 starts at 69 (its first word on the same note in both) and the strings part
    // at its second word, mark 70
    const m9 = byMark(g9), m10 = byMark(g10);
    expect(verses(g9)[0].length).toBe(69);
    for (let n = 0; n <= 69; n++) expect(m9.get(n), `mark ${n}`).toBe(m10.get(n));
    expect(m9.get(70) === m10.get(70)).toBe(false);
    // the Eichah melody: Binder has none, so the line's "Eichah Melody:" row stays on its default, Spiro (as b216-9-style.png)
    expect(styles.filter((s) => s.type === 'Eichah').map((s) => s.name.trim())).not.toContain(BINDER);
    const o9 = optOf(c9);
    expect(chosenStyle(styles, 'Eichah', BINDER)!.name.trim()).toBe(SPIRO);
    // red: the Eichah line without its Eichah melody sings the Standard line's string; with Rosen/JTS's Eichah melody it is not item 9
    expect(play(o9, styleOf(o9), null) === g9).toBe(false);
    expect(report(play(o9, styleOf(o9), null), g10)).toBe('byte-identical');
    // (Spiro's "No detours" version sings it too: pinned equal; it differs from Spiro on Eichah 3 alone, which Isa 1 does not reach)
    const eichah = styles.filter((s) => s.type === 'Eichah' && s.name.trim() !== SPIRO);
    expect(eichah.map((s) => s.name.trim()).sort()).toEqual(['Ashkenazic - Rosen/JTS', 'Ashkenazic - Spiro:No detours']);
    for (const s of eichah) expect(play(o9, styleOf(o9), s) === g9, s.name).toBe(s.name.trim() === 'Ashkenazic - Spiro:No detours');
    // and its 1:2-26 is b101-3's (Common Melody, the same Spiro Eichah melody) verse for verse; 1:1 and 1:27 are not (Common
    // Melody there)
    const g101 = golden(B101_3);
    expect(head(g101)).toBe(head(g9));
    expect(sameVerses(g9, g101)).toBe(`x${'='.repeat(25)}x=`);
    expect(report(play(o9, styleOf(o9, CM)), g101)).toBe('byte-identical');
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
    // every pick in the default range but items 3 and 7 (+1 year) and 8 (-4 years, In Israel); all in Diaspora but item 8
    expect(CASES.filter((c) => c.row.off !== 0).map((c) => `${c.k} ${c.row.off}`)).toEqual(['3-bmidbar-haf-2028 1', '7-chukkat-haf-2028 1',
      '8-pinchas-haf-before-17-tammuz-israel-2022 -4']);
    expect(CASES.filter((c) => c.row.loc !== D).map((c) => c.k)).toEqual(['8-pinchas-haf-before-17-tammuz-israel-2022']);
    // red: each off-default row is not in the default range's list
    for (const c of CASES.filter((x) => x.row.off !== 0)) expect(rowsIn(0, c.row.loc), c.k).not.toContain(c.row.around[c.row.at]);
    // red: item 8's row is Israel's alone (the Diaspora reads Balak on 16-Jul-2022, and its Pinchas is a week later)
    expect(rowsIn(-4, I)).toContain('Pinchas 16-Jul-2022');
    expect(rowsIn(-4, D)).not.toContain('Pinchas 16-Jul-2022');
    expect(rowsIn(-4, D)).toContain('Balak 16-Jul-2022');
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
    expect(neighboursOf(caseOf('1-bhar-haf-most-ashk-2027')).map((n) => n.text)).toContain('Haftarah: Chabad');
    expect(neighboursOf(caseOf('9-dvarim-haf-eichah')).map((n) => n.text)).toContain('Haftarah - Standard melody');
    expect(neighboursOf(caseOf('16-rh-haf-day1-alt-neh')).map((n) => n.text)).toEqual(expect.arrayContaining(['Haftarah Rosh Hashanah Day 1',
      'Haftarah Rosh Hashanah Day 2', 'Haftarah: Haftarh Rosh Hashanah Day 2 (Alt: Isaiah 55:6)']));
    for (const c of CASES) {
      const call = play(optOf(c)), g = golden(c.f), at = Math.min(2000, call.length >> 1);
      const flipped = call.slice(0, at) + (call[at] === 'A' ? 'B' : 'A') + call.slice(at + 1);
      expect(report(call, g), c.k).toBe('byte-identical');
      expect(report(flipped, g), c.k).not.toBe('byte-identical');
    }
  });
}, 1800000);
