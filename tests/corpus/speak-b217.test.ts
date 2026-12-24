// THE b217 GATE (reference batch 217, 2026-12-23: tt-handoff/shots/b217/README.txt, SHA256SUMS verified (138 files); copies in
// tests/fixtures/golden/b217-*). The twenty-second and last batch of phase 3 of the verify plan (docs/verify-plan.md): twelve festival
// haftarot played whole in "Ashkenazic - Binder", set in What you hear on the Haftarah list, and four custom Torah readings (Rishon
// only) in Binder on the Torah list (*-style.png: all sixteen melody boxes pixel-identical; item 12's panel adds the "Eichah Melody:"
// row, on its default Spiro). TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab ticked, toolbar
// Play from the first tab's w1 to the end, one speak call each (.times: one line each; the reference does not wait real time after Play),
// All Readings, Diaspora.
// CAPTURE DAY 2026-12-22, pinned, not the clock (the app's clock was set to 22-Dec-2026 for every launch, a fake clock for Wine
// only): every pick in the default range 2-Dec.-2025..11-Jan.-2028 (range-b217-N.png = range-ref-default-22dec.png, AE 0).
// Items 1-12 are opened from the picker row and line *-picker.png shows (rowOptions, Details = our tabs, *-top.png = the tab row);
// items 13-16 from the classic Custom readings form (*-dialog.png: type Torah, Rishon = the range, every other slot empty,
// unnamed, not saved; Open), as b64 and b210-5 (the first word's status line: *-first-status.png).
//    1  Rosh Hashanah 12-Sep-2026/13-Sep-2026 "Haftarah: Haftarh Rosh Hashanah Day 2 (Alt: Isaiah 55:6)" (Isa 55:6-13)  18,396 B  0..478
//    2  Sukkot 26-Sep-2026 > 1-Oct-2026 "Haftarah: Sukkot Day 1" (Zec 14:1-21)                                    60,926 B  0..1589
//    3  the same row, "Haftarah: Sukkot Shabbat Chol Hamoed" (Eze 38:18-39:16)                                     54,112 B  0..1417
//    4  Sh'mini Atzeret 3-Oct-2026 "Haftarah: Haftarat Sh'mini Atzeret-Diaspora: Most Ashkenazim" (1Ki 8:54-9:1)  41,486 B  0..1082
//    5  the same row, "...-Diaspora: Sephardim and Chabad" (1Ki 8:54-66)                                           39,221 B  0..1026
//    6  Pesach 2-Apr-2026 > 9-Apr-2026 "Haftarah: Pesach Day 1" (Jos 3:5-7, 5:2-15, 6:1, 6:27)                    52,578 B  0..1374
//    7  the same row, "Haftarah: Pesach Day 2" (2Ki 23:1-9, 23:21-25)                                              53,062 B  0..1382
//    8  the same row, "Haftarah: Pesach Day 8" (Isa 10:32-12:6)                                                    49,449 B  0..1284
//    9  Shavuot 22-May-2026/23-May-2026 "Haftarah Day 1" (Eze 1:1-28, 3:12)                                       68,473 B  0..1780
//   10  the same row, "Haftarah Day 2" (Hab 2:20, 3:1-19)                                                          35,077 B  0..920
//   11  Tisha B'Av 23-Jul-2026 "Haftarah: Haftarat Tisha B'Av-Shacharit-Standard Melody" (Jer 8:13-9:23)          77,206 B  0..2014
//   12  the same row, "...-Shacharit-Eichah Melody" (Jer 8:13-9:23; 8:13-9:21 in the Eichah melody, Spiro)          80,625 B  0..2114
//   13  Custom Torah, Rishon = GEN1:3-1:3                                                                         866 B  0..18
//   14  Custom Torah, Rishon = EXO23:25-23:26                                                                   3,522 B  0..89
//   15  Custom Torah, Rishon = LEV5:10-5:11                                                                     6,355 B  0..166
//   16  Custom Torah, Rishon = GEN50:21-50:21 (the verse of b214-1's E44 line)                                  1,984 B  0..48
// Shared verses: item 5 is item 4's first twelve verses and its own closing one (pinned equal mark for mark up to 1Ki 8:66's closing
// cadence); item 1 is b197-1's (Fast of Gedalia Minchah, Isa 55:6-56:8, Binder) first seven verses and its own closing one (the same).
// Items 11 and 12 are the same verses sung two ways: different on every verse 8:13-9:21 (the Eichah melody in item 12, from its first
// mark), equal on 9:22-23 (Binder's standard melody in both), which b206-17 (Tzav 2022, Jer 7:21-8:3, 9:22-23, Binder) sings the same;
// item 12's 8:13-9:21 is b110-1's (Weisberg) and b157-1's (Common Melody), each with the same Spiro Eichah melody, verse for verse.
// Results: docs/OBSERVED.md "reference batch 217".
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
import { CUSTOM_TYPES, UNSAVED_TITLE, customCatalog, customType, openedName, rangeProblem } from '../../src/core/custom/custom';
import { playSpan, readerChant } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const SEDROT_XML = readData('encodings/sedrot.xml');
const sedrot = parseSedrot(SEDROT_XML);
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const BINDER = 'Ashkenazic - Binder', CM = 'Ashkenazic - Common Melody', SPIRO = 'Ashkenazic - Spiro', WEISBERG = 'Ashkenazic - Weisberg';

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
/** The option's TYPEAUX melody as item 12's What you hear shows it (b217-12-style.png: "Eichah Melody: Ashkenazic - Spiro", its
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

/** CAPTURE DAY (pinned, not the clock) and the range of that day the items were picked in ([offset, location, label]) */
const DAY = '2026-12-22';
const D = 'diaspora' as Locale;
const RANGES: [number, Locale, string][] = [[0, D, '2-Dec.-2025..11-Jan.-2028']];
const RULE = '---------------------';
const BOOK: Record<string, string> = { ISA: 'Isa', ZEC: 'Zec', EZE: 'Eze', '1KI': '1Ki', JOS: 'Jos', '2KI': '2Ki', HAB: 'Hab', JER: 'Jer' };
/** the tab row's ranges as the *-top.png shots show them ("1Ki. 8:54-9:1") */
const top = (rs: string[]) => rs.map((r) => { const [a, b] = r.slice(3).split('-'); return `${BOOK[r.slice(0, 3)]}. ${a}-${b}`; });

// b217-1..5-picker.png: Shoftim to Simchat Torah 2026 (the D'varim/Deuteronomy header left out)
const SEP26 = ['Shoftim 15-Aug-2026', 'Ki Teitzei 22-Aug-2026', 'Ki Tavo 29-Aug-2026', 'Nitzavim+Vayeilech 5-Sep-2026', 'Rosh Hashanah 12-Sep-2026/13-Sep-2026',
  'Fast of Gedalia 14-Sep-2026', "Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026', "V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026",
  'Sukkot 26-Sep-2026 > 1-Oct-2026', 'Hoshana Rabbah 2-Oct-2026', "Sh'mini Atzeret 3-Oct-2026", 'Simchat Torah 4-Oct-2026'];
// b217-6/7/8-picker.png: Vayikra to Nasso 2026 (the B'midbar/Numbers header left out)
const MAR26 = ['Vayikra 21-Mar-2026', 'Tzav 28-Mar-2026', 'Pesach 2-Apr-2026 > 9-Apr-2026', "Sh'mini 11-Apr-2026", 'Rosh Chodesh Iyyar 17-Apr-2026/18-Apr-2026',
  "Tazria+M'tzora 18-Apr-2026", "Acharei+K'doshim 25-Apr-2026", 'Emor 2-May-2026', "B'har+B'chukotai 9-May-2026", "B'midbar 16-May-2026",
  'Rosh Chodesh Sivan 17-May-2026', 'Shavuot 22-May-2026/23-May-2026', 'Nasso 30-May-2026'];
// b217-9/10-picker.png: Acharei+K'doshim to the Fast of Tammuz 2026 (the B'midbar/Numbers header left out)
const APR26 = ["Acharei+K'doshim 25-Apr-2026", 'Emor 2-May-2026', "B'har+B'chukotai 9-May-2026", "B'midbar 16-May-2026", 'Rosh Chodesh Sivan 17-May-2026',
  'Shavuot 22-May-2026/23-May-2026', 'Nasso 30-May-2026', "B'ha'alotcha 6-Jun-2026", "Sh'lach 13-Jun-2026", 'Rosh Chodesh Tammuz 15-Jun-2026/16-Jun-2026',
  'Korach 20-Jun-2026', 'Chukkat+Balak 27-Jun-2026', 'Fast of Tammuz 2-Jul-2026'];
// b217-11/12-picker.png: D'varim to Yom Kippur 2026
const JUL26 = ["D'varim 18-Jul-2026", "Tisha B'Av 23-Jul-2026", "Va'etchanan 25-Jul-2026", 'Eikev 1-Aug-2026', "R'eh 8-Aug-2026",
  'Rosh Chodesh Elul 13-Aug-2026/14-Aug-2026', 'Shoftim 15-Aug-2026', 'Ki Teitzei 22-Aug-2026', 'Ki Tavo 29-Aug-2026', 'Nitzavim+Vayeilech 5-Sep-2026',
  'Rosh Hashanah 12-Sep-2026/13-Sep-2026', 'Fast of Gedalia 14-Sep-2026', "Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026'];
const LISTS: [string[], number, Locale][] = [[SEP26, 0, D], [MAR26, 0, D], [APR26, 0, D], [JUL26, 0, D]];

const row = (iso: string, label: string, shown: string[][], around: string[], at: number): Row =>
  ({ iso, label, off: 0, loc: D, cycle: 0, shown, around, at });
// the rows (b217-N-picker.png). Rosh Hashanah's and Pesach's Torah lists are scrolled (their first lines above the fold, the scroll
// bar shown); every other line as shown
const RH = row('2026-09-12', 'Rosh Hashanah', [['Torah readings (Rosh Hashanah)', 'Shabbat Rosh Hashanah Day 1-Holiday Melody',
  'Shabbat Rosh Hashanah Day 1-Standard Melody', "Rosh Hashanah-Holiday Melody (Reform Svc 2-B'reisheet)", "Rosh Hashanah-Standard Melody (Reform Svc 2-B'reisheet)",
  "Mincha on Shabbat - Ashkenazim (Ha'azinu)", "Mincha on Shabbat - Sephardim (Ha'azinu)", 'Rosh Hashanah Day 2-Holiday Melody', 'Rosh Hashanah Day 2-Standard Melody',
  'Rosh Hashanah Day 2-Sephardim (Standard Melody)'], ['Haftarah readings (Rosh Hashanah)', 'Haftarah Rosh Hashanah Day 1',
  'Haftarah Rosh Hashanah Day 1 (Alt: Nehemiah 7:72)', 'Haftarah Rosh Hashanah Day 2', 'Haftarah: Haftarh Rosh Hashanah Day 2 (Alt: Isaiah 55:6)']], SEP26, 4);
const SUKKOT = row('2026-09-26', 'Sukkot', [['Torah readings (Sukkot)', 'Diaspora - Shabbat Day 1', 'Diaspora - Day 2', 'Diaspora - Day 2 - Some Sephardim',
  'Diaspora - Intermed. Day 1 - weekday', 'Diaspora - Intermed. Day 2 - weekday', 'Diaspora - Intermed. Day 3 - weekday', 'Diaspora - Intermed. Day 4 - weekday',
  "Shabbat afternoon (V'zot Hab'rachah)"], ['Haftarah readings (Sukkot)', 'Haftarah: Sukkot Day 1', 'Haftarah: Sukkot Day 2', 'Haftarah: Sukkot Shabbat Chol Hamoed']],
  SEP26, 9);
const SHMINI = row('2026-10-03', "Sh'mini Atzeret", [["Torah readings (Sh'mini Atzeret)", 'Shabbat - Diaspora', "Shabbat afternoon - Diaspora (V'zot Hab'rachah)"],
  ["Haftarah readings (Sh'mini Atzeret)", "Haftarah: Haftarat Sh'mini Atzeret-Diaspora: Most Ashkenazim", "Haftarah: Haftarat Sh'mini Atzeret-Diaspora: Sephardim and Chabad"]],
  SEP26, 11);
// (three Pesach lines end in a space, as sedrot.xml writes them: the shot cannot show it)
const PESACH = row('2026-04-02', 'Pesach', [['Torah readings (Pesach)', 'Diaspora - Day 1 (Weekday)', 'Diaspora - Day 2', 'Diaspora - Intermed. Day 1 (on Shabbat)',
  'Diaspora - Intermed. Day 2 (on Sunday)', 'Diaspora - Intermed. Day 3 (on Monday)', 'Diaspora - Intermed. Day 4', 'Diaspora - Day 7 (Weekday)', 'Diaspora - Day 8 (Weekday)',
  "Shabbat afternoon (Sh'mini)"], ['Haftarah readings (Pesach)', 'Haftarah: Pesach Day 1', 'Haftarah: Pesach Day 2', 'Haftarah: Pesach Shabbat Chol HaMoed (Most congregations)',
  'Haftarah: Pesach Shabbat Chol HaMoed (Some - EZE36:37-37:14) ', 'Haftarah: Pesach Shabbat Chol HaMoed (Some - EZE37:1-37:17) ',
  'Haftarah: Pesach Shabbat Chol HaMoed (Some - EZE36:37-37:17) ', 'Haftarah: Pesach Day 7 - Diaspora', 'Haftarah: Pesach Day 8'],
  ['Megillah readings (Pesach)', 'Shir HaShirim']], MAR26, 2);
const SHAVUOT = row('2026-05-22', 'Shavuot', [['Torah readings (Shavuot)', 'Day 1', 'Day 2 (Shabbat)', 'Shabbat afternoon Day 2 (Nasso: Num 4:21-4:33)',
  'Shabbat afternoon Day 2 (Nasso: Num 4:21-4:37)'], ['Haftarah readings (Shavuot)', 'Haftarah Day 1', 'Haftarah Day 2']], APR26, 5);
const TISHA = row('2026-07-23', "Tisha B'Av", [["Torah readings (Tisha B'Av)", "Tisha B'Av - Shacharit", "Tisha B'Av - Minchah"], ["Haftarah readings (Tisha B'Av)",
  "Haftarah: Haftarat Tisha B'Av-Shacharit-Standard Melody", "Haftarah: Haftarat Tisha B'Av-Shacharit-Eichah Melody", "Haftarah: Haftarat Tisha B'Av-Minchah-Ashkenazim",
  "Haftarah: Haftarat Tisha B'Av-Minchah-Sephardim"], ["Megillah readings (Tisha B'Av)", 'Eichah/Lamentations']], JUL26, 1);

/** a case: `tabs` as KEY=RANGE (a haftarah's sections R1..); `title` is the Details pane's first line (the line alone, but Shavuot's
 *  "Shavuot: Haftarah Day 1", as the shots show) */
const mk = (k: string, f: string, r: Row, text: string, title: string, tabs: string[], size: [number, number, number, string], aux: string | null = null): Case => {
  const rs = tabs.map((t) => t.split('=')[1]);
  return { k, f, bytes: size[0], last: size[1], ends: size[2], sha: size[3], row: r, text, type: 'Haftarah', tabs,
    labels: rs.map((_, i) => `Section ${i + 1}`), top: top(rs),
    details: [title, 'Haftarah', RULE, ...rs.map((x, i) => `Reading section ${i + 1}: ${x}`)], aux, neighbours: [] };
};
const HRH2 = 'Haftarah: Haftarh Rosh Hashanah Day 2 (Alt: Isaiah 55:6)', SA_ASH = "Haftarah: Haftarat Sh'mini Atzeret-Diaspora: Most Ashkenazim",
  SA_SEF = "Haftarah: Haftarat Sh'mini Atzeret-Diaspora: Sephardim and Chabad", TB_STD = "Haftarah: Haftarat Tisha B'Av-Shacharit-Standard Melody",
  TB_EICHAH = "Haftarah: Haftarat Tisha B'Av-Shacharit-Eichah Melody";
const CASES: Case[] = [
  mk('1-rh-haf-day2-alt-isa55', 'b217-1-rosh-hashanah-haftarah-day2-alt-isa55-binder.txt', RH, HRH2, HRH2, ['R1=ISA55:6-55:13'],
    [18396, 478, 8, '35477ec277022a6d1ae13fc7836a4ea75d76a785f9d961b76f3f961df357fc2b']),
  mk('2-sukkot-haf-day1', 'b217-2-sukkot-day1-haftarah-binder.txt', SUKKOT, 'Haftarah: Sukkot Day 1', 'Haftarah: Sukkot Day 1', ['R1=ZEC14:1-14:21'],
    [60926, 1589, 21, 'b84cf38e6c1f8636e7a114ff40d58a006bced4a209f9fef4538c6264a4298d00']),
  mk('3-sukkot-haf-shabbat-chol-hamoed', 'b217-3-sukkot-shabbat-chol-hamoed-haftarah-binder.txt', SUKKOT, 'Haftarah: Sukkot Shabbat Chol Hamoed',
    'Haftarah: Sukkot Shabbat Chol Hamoed', ['R1=EZE38:18-39:16'], [54112, 1417, 22, 'fb6a3aa3e99f3015a8ae31e35a6cc9486380634c932b1d575985d9b3f1224bda']),
  mk('4-shmini-atzeret-haf-most-ashk', 'b217-4-shmini-atzeret-haftarah-diaspora-most-ashkenazim-binder.txt', SHMINI, SA_ASH, SA_ASH, ['R1=1KI8:54-9:1'],
    [41486, 1082, 14, '591a99c1c3b9cb6e8656e1db5e00c04338ed18890fa70d039ab91c9edb892584']),
  mk('5-shmini-atzeret-haf-sef-chabad', 'b217-5-shmini-atzeret-haftarah-diaspora-sephardim-chabad-binder.txt', SHMINI, SA_SEF, SA_SEF, ['R1=1KI8:54-8:66'],
    [39221, 1026, 13, 'd7630f2751c0815672cd493d751ecfb12ac5425c063044ee432b621529188bb4']),
  mk('6-pesach-haf-day1', 'b217-6-pesach-day1-haftarah-binder.txt', PESACH, 'Haftarah: Pesach Day 1', 'Haftarah: Pesach Day 1',
    ['R1=JOS3:5-3:7', 'R2=JOS5:2-5:15', 'R3=JOS6:1-6:1', 'R4=JOS6:27-6:27'], [52578, 1374, 19, '85691000ea27e4806ed25c54f768db6fe0f84adbda3ddcb9d86ab90a309f15ab']),
  mk('7-pesach-haf-day2', 'b217-7-pesach-day2-haftarah-binder.txt', PESACH, 'Haftarah: Pesach Day 2', 'Haftarah: Pesach Day 2', ['R1=2KI23:1-23:9', 'R2=2KI23:21-23:25'],
    [53062, 1382, 14, 'edf16c3d87034ab3e8688832be1f2e97281e7fe3a3dbc727829a6a5c6da773ef']),
  mk('8-pesach-haf-day8', 'b217-8-pesach-day8-haftarah-binder.txt', PESACH, 'Haftarah: Pesach Day 8', 'Haftarah: Pesach Day 8', ['R1=ISA10:32-12:6'],
    [49449, 1284, 25, '6038e925100766568e98047cd64ff42aaa4e24e32fe5ab8dad3fdcb8ffab5eec']),
  mk('9-shavuot-haf-day1', 'b217-9-shavuot-haftarah-day1-binder.txt', SHAVUOT, 'Haftarah Day 1', 'Shavuot: Haftarah Day 1', ['R1=EZE1:1-1:28', 'R2=EZE3:12-3:12'],
    [68473, 1780, 29, 'bec7dd41f029b0069718eb4ea63313b2515d67f0ea1ee67d93cf2dc6ac8bc005']),
  mk('10-shavuot-haf-day2', 'b217-10-shavuot-haftarah-day2-binder.txt', SHAVUOT, 'Haftarah Day 2', 'Shavuot: Haftarah Day 2', ['R1=HAB2:20-2:20', 'R2=HAB3:1-3:19'],
    [35077, 920, 20, '86a311dbc4f9ca0a585b4d644217e60bc38f910fa8448e42fd19d6267c4f4863']),
  mk('11-tisha-bav-haf-standard', 'b217-11-tisha-bav-shacharit-haftarah-standard-melody-binder.txt', TISHA, TB_STD, TB_STD, ['R1=JER8:13-9:23'],
    [77206, 2014, 34, '1cc0171f2705186f78f69379e55bb5e31014462a2e2dc4c4a664b5b30a8991b1']),
  mk('12-tisha-bav-haf-eichah', 'b217-12-tisha-bav-shacharit-haftarah-eichah-melody-binder.txt', TISHA, TB_EICHAH, TB_EICHAH, ['R1=JER8:13-9:23'],
    [80625, 2114, 34, '231371b692f8798590c1dfddc3083ea753b6df6df0d64e91748c3c1c4ee3f4bf'], 'Eichah'),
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
  ['b217-4-shmini-atzeret-haftarah-diaspora-most-ashkenazim-binder.txt', 'b217-5-shmini-atzeret-haftarah-diaspora-sephardim-chabad-binder.txt', 1015, 925,
    '1Ki 8:54-65 and 8:66 to its cadence'],
  ['b197-1-fast-of-gedalia-haftarah-minchah-binder.txt', 'b217-1-rosh-hashanah-haftarah-day2-alt-isa55-binder.txt', 465, 417, 'Isa 55:6-12 and 55:13 to its cadence']];
const B110_1 = 'b110-1-tishabav-haf-eichah.txt', B157_1 = 'b157-1-tishabav-haf-eichah-cm.txt', B206_17 = 'b206-17-tzav-haftarah-2022-binder.txt';
const B214_1 = 'b214-1-yom-kippur-minchah-alt-mishk-hanefesh-binder.txt';
const TITLE = "b217: phase 3, twelve festival haftarot (Rosh Hashanah, Sukkot, Sh'mini Atzeret, Pesach, Shavuot, Tisha B'Av) and four custom Torah ranges whole in Binder";

/** The classic Custom readings form's Open, unnamed, type Torah, Rishon only (b217-13..16-dialog.png). */
const custom = (range: string): SedrotOption => customCatalog([openedName({ name: '', type: 'torah', slots: { KOHEN: range } })], db)[0].options[0];
type Custom = { k: string; f: string; range: string; tab: string; status: string; bytes: number; last: number; ends: number; sha: string; others: string[] };
const CUSTOMS: Custom[] = [
  { k: '13-custom-gen1_3', f: 'b217-13-custom-gen1-3-binder.txt', range: 'GEN1:3-1:3', tab: 'Gen. 1:3-1:3', status: 'GEN 1:3', bytes: 866, last: 18, ends: 1,
    sha: '8bf711598953a9aafe507bbacf18bc82e027cbeaee76aae05906cb4e954a3bad', others: ['GEN1:2-1:3', 'GEN1:3-1:4', 'GEN1:4-1:4', 'GEN1:2-1:2'] },
  { k: '14-custom-exo23_25-26', f: 'b217-14-custom-exo23-25-26-binder.txt', range: 'EXO23:25-23:26', tab: 'Exo. 23:25-23:26', status: 'EXO 23:25', bytes: 3522, last: 89,
    ends: 2, sha: 'deb7a49962f1e4e6137e69831a9c8e98c42ea36288839d0350febec0c8d800e5', others: ['EXO23:24-23:26', 'EXO23:25-23:25', 'EXO23:26-23:26', 'EXO23:25-23:27'] },
  { k: '15-custom-lev5_10-11', f: 'b217-15-custom-lev5-10-11-binder.txt', range: 'LEV5:10-5:11', tab: 'Lev. 5:10-5:11', status: 'LEV 5:10', bytes: 6355, last: 166,
    ends: 2, sha: 'eccd17d2a64dae5b0e04bf8ce4f3c90b52e13f6ff2bc6b9c8445b385539d7d8a', others: ['LEV5:9-5:11', 'LEV5:10-5:10', 'LEV5:11-5:11', 'LEV5:10-5:12'] },
  { k: '16-custom-gen50_21', f: 'b217-16-custom-gen50-21-binder.txt', range: 'GEN50:21-50:21', tab: 'Gen. 50:21-50:21', status: 'GEN 50:21', bytes: 1984, last: 48,
    ends: 1, sha: 'a807b79412b919c785d5031406bddd871f58431fa1d10bd9a909533ab68f8537', others: ['GEN50:20-50:21', 'GEN50:21-50:22', 'GEN50:20-50:20', 'GEN50:22-50:22'] },
];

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
      // What you hear (*-style.png): the melody box set to Binder on the Haftarah list, and on item 12 alone the "Eichah Melody:"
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
    expect(CASES.filter((c) => c.type === 'Haftarah').length).toBe(12);
    for (const c of CASES) {
      const g = golden(c.f);
      expect(verseEnds(g), c.k).toBe(c.tabs.reduce((n, t) => n + versesIn(t.split('=')[1]), 0));
      // the call's last sung mark is a verse end and the closing rest
      expect(g.endsWith('[JH<978,>-]  [JH]'), c.k).toBe(true);
    }
    // red: a range one verse longer counts one more
    expect(versesIn('1KI8:54-9:1')).toBe(versesIn('1KI8:54-8:66') + 1);
  });
  it('shared verses are sung the same: the shared run equal mark for mark (the same header too), up to the closing cadence', () => {
    expect(SHARED.length).toBe(2);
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
    // positive control on b197-1's referent: Fast of Gedalia's Minchah haftarah, Isa 55:6-56:8 (15 verses)
    expect(verseEnds(golden(SHARED[1][0]))).toBe(versesIn('ISA55:6-56:8'));
  });
  it("items 11 and 12, Jer 8:13-9:23 sung two ways: different on each of 8:13-9:21 (the Eichah melody, Spiro), equal on 9:22-23", () => {
    const c11 = caseOf('11-tisha-bav-haf-standard'), c12 = caseOf('12-tisha-bav-haf-eichah'), g11 = golden(c11.f), g12 = golden(c12.f);
    // positive control on the referents: the same tab, the same verses
    expect(c11.tabs).toEqual(c12.tabs);
    expect(head(g11)).toBe(head(g12));
    // 34 verses and the closing rest; '=' where the two sing a verse the same
    expect(sameVerses(g11, g12)).toBe(`${'x'.repeat(32)}===`);
    // unlike D'varim's (b216-9/10, whose first verse is Binder's in both), the strings part at the first mark
    expect(byMark(g11).get(0) === byMark(g12).get(0)).toBe(false);
    // the Eichah melody: Binder has none, so the line's "Eichah Melody:" row stays on its default, Spiro (as b217-12-style.png)
    expect(styles.filter((s) => s.type === 'Eichah').map((s) => s.name.trim())).not.toContain(BINDER);
    expect(chosenStyle(styles, 'Eichah', BINDER)!.name.trim()).toBe(SPIRO);
    const o12 = optOf(c12);
    // red: the Eichah line without its Eichah melody sings the Standard line's string; with Rosen/JTS's Eichah melody it is not item
    // 12; Spiro's "No detours" version sings it too (pinned equal: it differs from Spiro on Eichah 3 alone)
    expect(play(o12, styleOf(o12), null) === g12).toBe(false);
    expect(report(play(o12, styleOf(o12), null), g11)).toBe('byte-identical');
    const eichah = styles.filter((s) => s.type === 'Eichah' && s.name.trim() !== SPIRO);
    expect(eichah.map((s) => s.name.trim()).sort()).toEqual(['Ashkenazic - Rosen/JTS', 'Ashkenazic - Spiro:No detours']);
    for (const s of eichah) expect(play(o12, styleOf(o12), s) === g12, s.name).toBe(s.name.trim() === 'Ashkenazic - Spiro:No detours');
    // item 12's 8:13-9:21 is b110-1's (Weisberg) and b157-1's (Common Melody), each with the same Spiro Eichah melody, verse for
    // verse; 9:22-23 are not (each its own standard melody there); our calls of the line in those melodies are still theirs
    for (const [f, m] of [[B110_1, WEISBERG], [B157_1, CM]] as const) {
      const g = golden(f);
      expect(head(g), f).toBe(head(g12));
      expect(sameVerses(g12, g), f).toBe(`${'='.repeat(32)}xx=`);
      expect(report(play(o12, styleOf(o12, m)), g), f).toBe('byte-identical');
    }
  });
  it("Jer 9:22-23 and the closing rest: items 11 and 12 sing them as b206-17 (Tzav 2022's haftarah, Jer 7:21-8:3, 9:22-23, Binder) does", () => {
    const g206 = golden(B206_17), v206 = verses(g206);
    // positive control on the referent: 17 verses of Jer 7:21-8:3, then 9:22-23 and the closing rest
    expect(v206.length).toBe(versesIn('JER7:21-8:3') + 2 + 1);
    for (const c of [caseOf('11-tisha-bav-haf-standard'), caseOf('12-tisha-bav-haf-eichah')]) {
      const v = verses(golden(c.f));
      expect(v.slice(-3).map(bare), c.k).toEqual(v206.slice(-3).map(bare));
      // red: the verse before (9:21) is not b206-17's 8:3 (the verse before there)
      expect(bare(v[v.length - 4]) === bare(v206[v206.length - 4]), c.k).toBe(false);
    }
  });
  it('positive control: the goldens are different strings, and none is an older golden', () => {
    const fs_ = [...CASES.map((c) => c.f), ...CUSTOMS.map((c) => c.f)];
    expect(fs_.length).toBe(16);
    expect(new Set(fs_.map((f) => golden(f))).size).toBe(fs_.length);
    const mine = new Set(fs_), sizes = new Set([...CASES.map((c) => c.bytes), ...CUSTOMS.map((c) => c.bytes)]);
    let scanned = 0;
    for (const f of fs.readdirSync(evidenceDir).filter((x) => x.endsWith('.txt') && !mine.has(x))) {
      scanned++;
      if (!sizes.has(fs.statSync(path.join(evidenceDir, f)).size)) continue;
      const g = golden(f);
      for (const m of fs_) expect(g === golden(m), `${m} vs ${f}`).toBe(false);
    }
    expect(scanned).toBeGreaterThan(1000);
  });
  it(`the range and rows each pick was made in, on capture day ${DAY} (pinned, not the clock)`, () => {
    for (const [o, loc, want] of RANGES) expect(lab(rangeOn(o, loc)), `offset ${o} ${loc}`).toBe(want);
    for (const r of ROWS) {
      const rs = rowsIn(r.off, r.loc), i = rs.indexOf(r.around[r.at]);
      expect(i, r.label).toBeGreaterThanOrEqual(r.at);
      expect(rs.slice(i - r.at, i - r.at + r.around.length), `${r.label} ${r.iso}`).toEqual(r.around);
    }
    // red: the day before shows another default range; the neighbouring offsets are other ranges
    for (const [o, loc, want] of RANGES) {
      expect(lab(rangeOn(o, loc, '2026-12-21')), `offset ${o} ${loc} on 21-Dec`).not.toBe(want);
      for (const x of [o - 1, o + 1]) expect(lab(rangeOn(x, loc)), `offset ${x} ${loc}`).not.toBe(want);
    }
    // every pick in the default range, in Diaspora
    expect(CASES.filter((c) => c.row.off !== 0 || c.row.loc !== D).map((c) => c.k)).toEqual([]);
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
    expect(neighboursOf(caseOf('4-shmini-atzeret-haf-most-ashk')).map((n) => n.text)).toContain(SA_SEF);
    expect(neighboursOf(caseOf('11-tisha-bav-haf-standard')).map((n) => n.text)).toContain(TB_EICHAH);
    expect(neighboursOf(caseOf('1-rh-haf-day2-alt-isa55')).map((n) => n.text)).toContain('Haftarah Rosh Hashanah Day 2');
    expect(neighboursOf(caseOf('6-pesach-haf-day1')).map((n) => n.text)).toEqual(expect.arrayContaining(['Haftarah: Pesach Day 2', 'Haftarah: Pesach Day 8']));
    for (const c of CASES) {
      const call = play(optOf(c)), g = golden(c.f), at = Math.min(2000, call.length >> 1);
      const flipped = call.slice(0, at) + (call[at] === 'A' ? 'B' : 'A') + call.slice(at + 1);
      expect(report(call, g), c.k).toBe('byte-identical');
      expect(report(flipped, g), c.k).not.toBe('byte-identical');
    }
  });

  // ---- items 13-16: custom Torah readings, Rishon only ----
  for (const c of CUSTOMS) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
      expect(verseEnds(g)).toBe(versesIn(c.range));
      expect(g.endsWith('[JH<978,>-]  [JH]')).toBe(true);
    });
    it(`the custom dialog (b217-${c.k.split('-')[0]}-dialog.png): type Torah, Rishon = ${c.range} and nothing else; opened as "Customized reading", one tab ${c.tab}`, () => {
      expect(CUSTOM_TYPES.map((t) => t.label)).toEqual(['Torah', 'Haftarah', 'Megillah', 'High Holidays Torah']);
      expect(customType('torah').slots.map((s) => s.label)).toEqual(['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', 'Shvii', 'Maftir']);
      expect(rangeProblem(db, 'torah', c.range)).toBeNull();
      expect(openedName({ name: '', type: 'torah', slots: { KOHEN: c.range } }).name).toBe(UNSAVED_TITLE);
      expect(UNSAVED_TITLE).toBe('Customized reading');
      const o = custom(c.range);
      expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).toEqual([`KOHEN=${c.range}`]);
      expect(tabParts(o).map((t) => t.label)).toEqual(['Rishon']);
      expect(tabParts(o).map((t) => tabLabel(t.range))).toEqual([c.tab]);
      // the first word's status line (*-first-status.png) names the range's first verse
      const r = parseRange(c.range);
      expect(`${r.book.toUpperCase()} ${r.from.ch}:${r.from.v}`).toBe(c.status);
      expect(styleOf(o).name.trim()).toBe(BINDER);
      expect(melodyRowTypes(o)).toEqual({ melody: 'Torah', aux: null });
    });
    it(`BYTE GATE: ${c.k}`, () => {
      const o = play(custom(c.range)), g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
    it(`red: ${c.k} against Common Melody and Spiro, custom ranges a verse longer, shorter or beside, and a one-byte change`, () => {
      const o = custom(c.range), g = golden(c.f);
      for (const other of [CM, SPIRO]) {
        const s = styleOf(o, other);
        expect(s.name.trim()).toBe(other);
        expect(play(o, s) === g, other).toBe(false);
      }
      expect(c.others.length).toBe(4);
      for (const r of c.others) {
        expect(rangeProblem(db, 'torah', r), r).toBeNull();
        expect(play(custom(r)) === g, r).toBe(false);
      }
      const call = play(o), at = call.length >> 1;
      expect(report(call, g)).toBe('byte-identical');
      expect(report(call.slice(0, at) + (call[at] === 'A' ? 'B' : 'A') + call.slice(at + 1), g)).not.toBe('byte-identical');
    });
  }
  it("item 16 is GEN 50:21 alone, the verse of b214-1's E44 line (Yom Kippur Minchah Alt. Mishk. Hanefesh, Sheini GEN50:18-GEN50:21): its own string, not a slice of b214-1", () => {
    const g16 = golden(CUSTOMS[3].f), g214 = golden(B214_1);
    // positive control on the referent: b214-1 is the reference's E44 capture (39,045 B, marks 0..1014)
    expect([Buffer.byteLength(g214, 'latin1'), markNo(splitMarks(g214).marks.at(-1)!)]).toEqual([39045, 1014]);
    // the verse sung alone ends a reading (the closing rest after it); in b214-1 50:21 runs on mid-tab, so no verse there is item 16's
    const v16 = bare(verses(g16)[0]);
    expect(verses(g214).map(bare)).not.toContain(v16);
  });
}, 1800000);
