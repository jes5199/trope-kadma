// THE b196 GATE (reference batch 196, reference #53894, 2026-12-20: tt-handoff/shots/b196/README.txt, SHA256SUMS verified (118 files);
// copies in tests/fixtures/golden/b196-*). The FIRST batch of phase 3 of the verify plan (docs/verify-plan.md): readings played
// whole in "Ashkenazic - Binder" (set in What you hear for the item's reading type: the Haftarah list, or the Torah list for items
// 4, 6 and 11; *-style.png), so that every catalogue reading that sings those verses the same way is Verified in Binder too. TT6
// 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab ticked, toolbar Play from the first tab's w1 to
// the end, one speak call each (.times: one line each). All readings, Diaspora. CAPTURE DAY 2026-12-20 (02:38-06:12 UTC), pinned,
// not the clock: the default range 30-Nov.-2025..9-Jan.-2028, +1 year 20-Dec.-2026..28-Jan.-2029, -1 year 10-Dec.-2024..19-Jan.-2027,
// -5 years 24-Nov.-2020..3-Jan.-2023, +8 years 2-Dec.-2033..11-Jan.-2036 (range-b196-N.png = range-ref-*-20dec.png, AE 0). Each
// item is opened from the picker row and line *-picker.png shows (rowOptions, Details = our tabs, *-top.png = the tab row).
//    1  Noach 21-Oct-2028 (+1 year) "Haftarah: Shabbat Rosh Chodesh" (Isa 66:1-24, 66:23)                67,375 B  marks 0..1756
//    2  Vayakhel+P'kudei 14-Mar-2026 "Haftarah: Shabbat HaChodesh+Erev Rosh Chodesh: Most Ashkenazim"
//       (Eze 45:16-46:18, 1Sa 20:18, 20:42)                                                                81,812 B  marks 0..2139
//    3  Vayakhel+P'kudei 14-Mar-2026 "Haftarah: Shabbat HaChodesh: Some Sephardim and Chabad (Ezekial 45:18-46:15)"
//                                                                                                          60,333 B  marks 0..1585
//    4  Sukkot 26-Sep-2026 "Diaspora - Intermed. Day 4 - weekday" (Num 29:26-34, 29:26-31)                 27,326 B  marks 0..723
//    5  T'rumah 20-Feb-2021 (-5 years) "Haftarah: Shabbat Zachor: Sephardim" (1Sa 15:1-34)                 81,456 B  marks 0..2099
//    6  Sukkot 26-Sep-2026 "Diaspora - Intermed. Day 1 - weekday" (Num 29:17-25, 29:17-22)                 28,606 B  marks 0..756
//    7  Mishpatim 14-Feb-2026 "Haftarah: Shabbat Shekalim: Sephardim and Chabad" (2Ki 11:17-12:17)         56,369 B  marks 0..1457
//    8  B'reisheet 10-Oct-2026 "Haftarah: Shabbat Erev Rosh Chodesh" (1Sa 20:18-42)                         65,254 B  marks 0..1707
//    9  Acharei 1-May-2027 "Haftarah: Ashkenazim" (Amo 9:7-15)                                             24,947 B  marks 0..657
//   10  Vayakhel 3-Mar-2035 (+8 years) "Haftarah: Most Ashkenzim" (1Ki 7:40-50)                            29,112 B  marks 0..760
//   11  Nitzavim+Vayeilech 5-Sep-2026 "Shabbat afternoon - Ashkenazim (Ha'azinu)" (Deu 32:1-12)            18,426 B  marks 0..478
//   12  Vayeilech 27-Sep-2025 (-1 year) "Haftarah: Ashkenazim per Hertz:Between Rosh Hashanah and Yom Kippur"
//       (Hos 14:2-10, Mic 7:18-20, Joe 2:15-27)                                                            54,966 B  marks 0..1439
//   13  Mishpatim 14-Feb-2026 "Haftarah: Shabbat Shekalim+Rosh Chodesh: Most Ashkenazim" (2Ki 12:1-17, Isa 66:1, 66:23)
//                                                                                                          48,011 B  marks 0..1246
//   14  Ki Tissa 7-Mar-2026 "Haftarah: Shabbat Parah: Sephardim and Chabad" (Eze 36:16-36)                 50,247 B  marks 0..1312
// Results: docs/OBSERVED.md "reference batch 196".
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

/** The row `label` on `iso`, Diaspora, All readings, Annual: its reading and groups. */
function rowOf(iso: string, label: string, cycle: Cycle = 0) {
  const c = absFromIso(iso);
  const row = pickerRows(c - 1200, c + 400, 'diaspora', 'all').find((x) => x.label === label && x.abs === c);
  if (!row) throw new Error(`no ${label} row on ${iso}`);
  const reading = sedrot.find((r) => r.name === row.reading)!;
  return { reading, groups: rowOptions(row, reading, 'diaspora', { cycle, annualMaftir: false }).groups };
}
function itemOf(iso: string, label: string, text: string, cycle: Cycle = 0) {
  const r = rowOf(iso, label, cycle), it = r.groups.flatMap((g) => g.items).find((i) => i.label === text);
  if (!it) throw new Error(`no line ${text}`);
  return { reading: r.reading, it };
}
function line(iso: string, label: string, text: string, cycle: Cycle = 0): SedrotOption {
  const { reading, it } = itemOf(iso, label, text, cycle);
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

/** CAPTURE DAY (pinned, not the clock) and the five ranges of that day the items were picked in */
const DAY = '2026-12-20';
const RANGES: Record<number, string> = { 0: '30-Nov.-2025..9-Jan.-2028', 1: '20-Dec.-2026..28-Jan.-2029', [-1]: '10-Dec.-2024..19-Jan.-2027',
  [-5]: '24-Nov.-2020..3-Jan.-2023', 8: '2-Dec.-2033..11-Jan.-2036' };
/** A picker shot: the row, its groups (in full; the shot cuts a long line short), the left list's rows (`around`, the row at `at`;
 *  book headers left out) and the range offset the pick was made in. */
type Row = { iso: string; label: string; off: number; shown: string[][]; around: string[]; at: number };
/** A line to sing instead: of the same row, or of another row. */
type Other = { text: string; iso?: string; label?: string };
type Case = { k: string; f: string; bytes: number; last: number; ends: number; sha: string; row: Row; text: string; type: 'Torah' | 'Haftarah';
  tabs: string[]; labels: string[]; top: string[]; details: string[]; neighbours: Other[] };
const RULE = '---------------------';
/** a Details pane: the head, the type, the rule and one line per tab */
const hdet = (head: string, ranges: string[]) => [head, 'Haftarah', RULE, ...ranges.map((r, i) => `Reading section ${i + 1}: ${r}`)];
const tdet = (head: string, ranges: string[]) => [head, 'Torah', RULE, ...ranges.map((r, i) => `${['Kohen', 'Levi', 'Shlishi', 'Revii'][i]}: ${r}`)];
const htabs = (rs: string[]) => rs.map((r, i) => `R${i + 1}=${r}`);
const ttabs = (rs: string[]) => rs.map((r, i) => `${['KOHEN', 'LEVI', 'SHLISHI', 'REVII'][i]}=${r}`);
const SECTIONS = (n: number) => Array.from({ length: n }, (_, i) => `Section ${i + 1}`);
const FOUR = ['Rishon', 'Sheini', 'Shlishi', "R'vi'i"];

// b196-1-picker.png (range +1 year): B'reisheet to Mikeitz 2028
const NOACH: Row = { iso: '2028-10-21', label: 'Noach', off: 1,
  shown: [['Torah readings (Noach)', 'Shabbat Rosh Chodesh', "Shabbat afternoon (Lech L'Cha)", 'Weekday'], ['Haftarah readings (Noach)', 'Haftarah: Shabbat Rosh Chodesh']],
  around: ["B'reisheet 14-Oct-2028", 'Rosh Chodesh Heshvan 20-Oct-2028/21-Oct-2028', 'Noach 21-Oct-2028', "Lech L'cha 28-Oct-2028", 'Vayeira 4-Nov-2028',
    'Chayei Sarah 11-Nov-2028', "Tol'dot 18-Nov-2028", 'Rosh Chodesh Kislev 19-Nov-2028', 'Vayeitzei 25-Nov-2028', 'Vayishlach 2-Dec-2028',
    'Vayeishev 9-Dec-2028', 'Chanukah 13-Dec-2028 > 20-Dec-2028', 'Mikeitz 16-Dec-2028'], at: 2 };
// b196-2/3/14-picker.png (default range): Fast of Esther to Emor 2026
const EXO26 = ['Fast of Esther 2-Mar-2026', 'Purim 3-Mar-2026', 'Ki Tissa 7-Mar-2026', "Vayakhel+P'kudei 14-Mar-2026", 'Rosh Chodesh Nisan 19-Mar-2026',
  'Vayikra 21-Mar-2026', 'Tzav 28-Mar-2026', 'Pesach 2-Apr-2026 > 9-Apr-2026', "Sh'mini 11-Apr-2026", 'Rosh Chodesh Iyyar 17-Apr-2026/18-Apr-2026',
  "Tazria+M'tzora 18-Apr-2026", "Acharei+K'doshim 25-Apr-2026", 'Emor 2-May-2026'];
const HACHODESH = ['Haftarah: Shabbat HaChodesh: Most Ashkenazim', 'Haftarah: Shabbat HaChodesh+Erev Rosh Chodesh: Most Ashkenazim',
  'Haftarah: Shabbat HaChodesh: Most Sephardim (Ezekial 45:16-46:15)', 'Haftarah: Shabbat HaChodesh+Erev Rosh Chodesh: Most Sephardim (Ezekial 45:16-46:15)',
  'Haftarah: Shabbat HaChodesh: Some Sephardim and Chabad (Ezekial 45:18-46:15)',
  'Haftarah: Shabbat HaChodesh+Erev Rosh Chodesh: Some Sephardim and Chabad (Ezekial 45:18-46:15)'];
const VP: Row = { iso: '2026-03-14', label: "Vayakhel+P'kudei", off: 0,
  shown: [["Torah readings (Vayakhel+P'kudei)", 'Shabbat HaChodesh', 'Shabbat afternoon (Vayikra)', 'Weekday'], ["Haftarah readings (Vayakhel+P'kudei)", ...HACHODESH]],
  around: EXO26, at: 3 };
const KITISSA: Row = { iso: '2026-03-07', label: 'Ki Tissa', off: 0,
  shown: [['Torah readings (Ki Tissa)', 'Shabbat Parah', 'Shabbat afternoon (Vayakhel)', 'Weekday'],
    ['Haftarah readings (Ki Tissa)', 'Haftarah: Shabbat Parah: Most Ashkenazim', 'Haftarah: Shabbat Parah: Sephardim and Chabad']], around: EXO26, at: 2 };
// b196-4/6-picker.png (default range): Ha'azinu to Chayei Sarah 2026
const SUKKOT: Row = { iso: '2026-09-26', label: 'Sukkot', off: 0,
  shown: [['Torah readings (Sukkot)', 'Diaspora - Shabbat Day 1', 'Diaspora - Day 2', 'Diaspora - Day 2 - Some Sephardim', 'Diaspora - Intermed. Day 1 - weekday',
    'Diaspora - Intermed. Day 2 - weekday', 'Diaspora - Intermed. Day 3 - weekday', 'Diaspora - Intermed. Day 4 - weekday', "Shabbat afternoon (V'zot Hab'rachah)"],
  ['Haftarah readings (Sukkot)', 'Haftarah: Sukkot Day 1', 'Haftarah: Sukkot Day 2', 'Haftarah: Sukkot Shabbat Chol Hamoed']],
  around: ["Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026', "V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026", 'Sukkot 26-Sep-2026 > 1-Oct-2026',
    'Hoshana Rabbah 2-Oct-2026', "Sh'mini Atzeret 3-Oct-2026", 'Simchat Torah 4-Oct-2026', "B'reisheet 10-Oct-2026", 'Rosh Chodesh Heshvan 11-Oct-2026/12-Oct-2026',
    'Noach 17-Oct-2026', "Lech L'cha 24-Oct-2026", 'Vayeira 31-Oct-2026', 'Chayei Sarah 7-Nov-2026'], at: 3 };
// b196-5-picker.png (range -5 years): Bo to Vayikra 2021
const TRUMAH: Row = { iso: '2021-02-20', label: "T'rumah", off: -5,
  shown: [["Torah readings (T'rumah)", 'Shabbat: Shlishi at Exodus 25:31: Shabbat Zachor', 'Shabbat: Shlishi at Exodus 26:1: Shabbat Zachor',
    "Shabbat afternoon (T'tazaveh)", 'Weekday'], ["Haftarah readings (T'rumah)", 'Haftarah: Shabbat Zachor: Ashkenazim', 'Haftarah: Shabbat Zachor: Sephardim']],
  around: ['Bo 23-Jan-2021', "B'shalach 30-Jan-2021", 'Yitro 6-Feb-2021', 'Rosh Chodesh Adar 12-Feb-2021/13-Feb-2021', 'Mishpatim 13-Feb-2021',
    "T'rumah 20-Feb-2021", 'Fast of Esther 25-Feb-2021', 'Purim 26-Feb-2021', "T'tzaveh 27-Feb-2021", 'Ki Tissa 6-Mar-2021', "Vayakhel+P'kudei 13-Mar-2021",
    'Rosh Chodesh Nisan 14-Mar-2021', 'Vayikra 20-Mar-2021'], at: 5 };
// b196-7/13-picker.png (default range): B'shalach to Tzav 2026
const MISHPATIM: Row = { iso: '2026-02-14', label: 'Mishpatim', off: 0,
  shown: [['Torah readings (Mishpatim)', 'Shabbat Shekalim', "Shabbat afternoon (T'rumah)", 'Weekday'],
    ['Haftarah readings (Mishpatim)', 'Haftarah: Shabbat Shekalim: Most Ashkenazim', 'Haftarah: Shabbat Shekalim+Rosh Chodesh: Most Ashkenazim',
      'Haftarah: Shabbat Shekalim+Erev Rosh Chodesh: Most Ashkenazim', 'Haftarah: Shabbat Shekalim: Sephardim and Chabad',
      'Haftarah: Shabbat Shekalim+Rosh Chodesh: Sephardim and Chabad', 'Haftarah: Shabbat Shekalim+Erev Rosh Chodesh: Sephardim and Chabad']],
  around: ["B'shalach 31-Jan-2026", 'Yitro 7-Feb-2026', 'Mishpatim 14-Feb-2026', 'Rosh Chodesh Adar 17-Feb-2026/18-Feb-2026', "T'rumah 21-Feb-2026",
    "T'tzaveh 28-Feb-2026", 'Fast of Esther 2-Mar-2026', 'Purim 3-Mar-2026', 'Ki Tissa 7-Mar-2026', "Vayakhel+P'kudei 14-Mar-2026",
    'Rosh Chodesh Nisan 19-Mar-2026', 'Vayikra 21-Mar-2026', 'Tzav 28-Mar-2026'], at: 2 };
// b196-8-picker.png (default range): Simchat Torah to Chanukah 2026
const BREISHEET: Row = { iso: '2026-10-10', label: "B'reisheet", off: 0,
  shown: [["Torah readings (B'reisheet)", 'Shabbat', 'Shabbat - Shishi at v5:1', 'Shabbat afternoon (Noach)', 'Weekday'],
    ["Haftarah readings (B'reisheet)", 'Haftarah: Shabbat Erev Rosh Chodesh']],
  around: ['Simchat Torah 4-Oct-2026', "B'reisheet 10-Oct-2026", 'Rosh Chodesh Heshvan 11-Oct-2026/12-Oct-2026', 'Noach 17-Oct-2026', "Lech L'cha 24-Oct-2026",
    'Vayeira 31-Oct-2026', 'Chayei Sarah 7-Nov-2026', 'Rosh Chodesh Kislev 10-Nov-2026/11-Nov-2026', "Tol'dot 14-Nov-2026", 'Vayeitzei 21-Nov-2026',
    'Vayishlach 28-Nov-2026', 'Vayeishev 5-Dec-2026', 'Chanukah 5-Dec-2026 > 12-Dec-2026'], at: 1 };
// b196-9-picker.png (default range): Purim to B'chukotai 2027
const ACHAREI: Row = { iso: '2027-05-01', label: 'Acharei', off: 0,
  shown: [['Torah readings (Acharei)', 'Shabbat', "Shabbat afternoon (K'doshim)", 'Weekday'], ['Haftarah readings (Acharei)', 'Haftarah: Ashkenazim', 'Haftarah: Sephardim']],
  around: ['Purim 23-Mar-2027', 'Tzav 27-Mar-2027', "Sh'mini 3-Apr-2027", 'Rosh Chodesh Nisan 8-Apr-2027', 'Tazria 10-Apr-2027', "M'tzora 17-Apr-2027",
    'Pesach 22-Apr-2027 > 29-Apr-2027', 'Acharei 1-May-2027', 'Rosh Chodesh Iyyar 7-May-2027/8-May-2027', "K'doshim 8-May-2027", 'Emor 15-May-2027',
    "B'har 22-May-2027", "B'chukotai 29-May-2027"], at: 7 };
// b196-10-picker.png (range +8 years): Bo to Fast of Esther 2035
const VAYAKHEL: Row = { iso: '2035-03-03', label: 'Vayakhel', off: 8,
  shown: [['Torah readings (Vayakhel)', 'Shabbat', "Shabbat afternoon (P'kudei)", 'Weekday'],
    ['Haftarah readings (Vayakhel)', 'Haftarah: Most Ashkenzim', 'Haftarah: Sephardim and Chabad']],
  around: ['Bo 13-Jan-2035', "B'shalach 20-Jan-2035", 'Yitro 27-Jan-2035', 'Mishpatim 3-Feb-2035', 'Rosh Chodesh Adar I 9-Feb-2035/10-Feb-2035',
    "T'rumah 10-Feb-2035", "T'tzaveh 17-Feb-2035", 'Ki Tissa 24-Feb-2035', 'Vayakhel 3-Mar-2035', "P'kudei 10-Mar-2035",
    'Rosh Chodesh Adar II 11-Mar-2035/12-Mar-2035', 'Vayikra 17-Mar-2035', 'Fast of Esther 22-Mar-2035'], at: 8 };
// b196-11-picker.png (default range): Shoftim to Simchat Torah 2026
const NITZVAY: Row = { iso: '2026-09-05', label: 'Nitzavim+Vayeilech', off: 0,
  shown: [['Torah readings (Nitzavim+Vayeilech)', 'Shabbat', "Shabbat afternoon - Ashkenazim (Ha'azinu)", "Shabbat afternoon - Sephardim (Ha'azinu)", 'Weekday'],
    ['Haftarah readings (Nitzavim+Vayeilech)', 'Haftarah']],
  around: ['Shoftim 15-Aug-2026', 'Ki Teitzei 22-Aug-2026', 'Ki Tavo 29-Aug-2026', 'Nitzavim+Vayeilech 5-Sep-2026', 'Rosh Hashanah 12-Sep-2026/13-Sep-2026',
    'Fast of Gedalia 14-Sep-2026', "Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026', "V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026",
    'Sukkot 26-Sep-2026 > 1-Oct-2026', 'Hoshana Rabbah 2-Oct-2026', "Sh'mini Atzeret 3-Oct-2026", 'Simchat Torah 4-Oct-2026'], at: 3 };
// b196-12-picker.png (range -1 year): the row above Nitzavim 2025 shows "Nitzavim+Vayeilech 13-Sep-2025", the original's known
// calendar slip (m7, tests/unit/m7-picker.test.ts; ours Ki Tavo), so the rows pinned start at Nitzavim 20-Sep-2025
const HERTZ = 'Haftarah: Ashkenazim per Hertz:Between Rosh Hashanah and Yom Kippur';
const VAYEILECH: Row = { iso: '2025-09-27', label: 'Vayeilech', off: -1,
  shown: [['Torah readings (Vayeilech)', 'Shabbat', "Shabbat afternoon - Ashkenazim (Ha'azinu)", "Shabbat afternoon - Sephardim (Ha'azinu)", 'Weekday'],
    ['Haftarah readings (Vayeilech)', 'Haftarah: Most Ashkenazim:Between Rosh Hashanah and Yom Kippur',
      'Haftarah: Sephardim, Chabad and per Etz Hayim:Between Rosh Hashanah and Yom Kippur', HERTZ,
      'Haftarah: Ashkenazim Hosea14:2-10;Micah7:18-20:Between Rosh Hashanah and Yom Kippur']],
  around: ['Nitzavim 20-Sep-2025', 'Rosh Hashanah 23-Sep-2025/24-Sep-2025', 'Fast of Gedalia 25-Sep-2025', 'Vayeilech 27-Sep-2025', 'Yom Kippur 2-Oct-2025',
    "Ha'azinu 4-Oct-2025", "V'zot Hab'rachah Mon,Thu+Shab from 6-Oct-2025", 'Sukkot 7-Oct-2025 > 12-Oct-2025', 'Hoshana Rabbah 13-Oct-2025',
    "Sh'mini Atzeret 14-Oct-2025"], at: 3 };

/** the same-group lines of a row other than `text`, as neighbours */
const lines = (row: Row, gi: number, text: string): Other[] => row.shown[gi].slice(1).filter((t) => t !== text).map((t) => ({ text: t }));
const mk = (k: string, f: string, row: Row, text: string, type: 'Torah' | 'Haftarah', rs: string[], top: string[],
  size: [number, number, number, string], more: Other[] = []): Case => ({
  k, f, bytes: size[0], last: size[1], ends: size[2], sha: size[3], row, text, type,
  tabs: type === 'Torah' ? ttabs(rs) : htabs(rs), labels: type === 'Torah' ? FOUR.slice(0, rs.length) : SECTIONS(rs.length), top,
  details: (type === 'Torah' ? tdet : hdet)(`${row.label}: ${text}`, rs), neighbours: [...lines(row, type === 'Torah' ? 0 : 1, text), ...more] });
const CASES: Case[] = [
  mk('1-noach-rc', 'b196-1-noach-haftarah-rosh-chodesh-2028-binder.txt', NOACH, 'Haftarah: Shabbat Rosh Chodesh', 'Haftarah',
    ['ISA66:1-66:24', 'ISA66:23-66:23'], ['Isa. 66:1-66:24', 'Isa. 66:23-66:23'],
    [67375, 1756, 25, '6cb755682cc75435312ab050e25c6ed3b94a8ed43050a93fc12f07b58f32ea46'],
    [{ text: 'Haftarah: Shabbat Erev Rosh Chodesh', iso: '2026-10-10', label: "B'reisheet" }]),
  mk('2-vp-hachodesh-erev-rc-ashk', 'b196-2-vayakhel-pkudei-haftarah-hachodesh-erev-rc-ashk-binder.txt', VP, HACHODESH[1], 'Haftarah',
    ['EZE45:16-46:18', '1SA20:18-20:18', '1SA20:42-20:42'], ['Eze. 45:16-46:18', '1Sa. 20:18-20:18', '1Sa. 20:42-20:42'],
    [81812, 2139, 30, '0dd4daa21c9ac28e33d2c8d8a6386c83a9b057c98eaea6b31173795948c85c98']),
  mk('3-vp-hachodesh-seph-chabad', 'b196-3-vayakhel-pkudei-haftarah-hachodesh-seph-chabad-binder.txt', VP, HACHODESH[4], 'Haftarah',
    ['EZE45:18-46:15'], ['Eze. 45:18-46:15'],
    [60333, 1585, 23, 'e4b2abed45324d1c8aaa11d1448feb854f6cad0fabd9ac35ad3c3487f7cddbdf']),
  mk('4-sukkot-intermed-4', 'b196-4-sukkot-diaspora-intermed-day4-binder.txt', SUKKOT, 'Diaspora - Intermed. Day 4 - weekday', 'Torah',
    ['NUM29:26-29:28', 'NUM29:29-29:31', 'NUM29:32-29:34', 'NUM29:26-29:31'], ['Num. 29:26-29:28', 'Num. 29:29-29:31', 'Num. 29:32-29:34', 'Num. 29:26-29:31'],
    [27326, 723, 15, '50432b59336c33b72c472413db5766f18957587f5dab4040244b11abe7d31c1c']),
  mk('5-trumah-zachor-seph', 'b196-5-trumah-haftarah-zachor-seph-2021-binder.txt', TRUMAH, 'Haftarah: Shabbat Zachor: Sephardim', 'Haftarah',
    ['1SA15:1-15:34'], ['1Sa. 15:1-15:34'],
    [81456, 2099, 34, 'c506cf4e825d5cb7f43f4396526bcc54097ed36fb958f6ac5fe5f7614e68e69f']),
  mk('6-sukkot-intermed-1', 'b196-6-sukkot-diaspora-intermed-day1-binder.txt', SUKKOT, 'Diaspora - Intermed. Day 1 - weekday', 'Torah',
    ['NUM29:17-29:19', 'NUM29:20-29:22', 'NUM29:23-29:25', 'NUM29:17-29:22'], ['Num. 29:17-29:19', 'Num. 29:20-29:22', 'Num. 29:23-29:25', 'Num. 29:17-29:22'],
    [28606, 756, 15, '70dd7ac9bc1f6beaa7c0575e602b87ebf7081d21784651ce60766ef09d838c39']),
  mk('7-mishpatim-shekalim-seph-chabad', 'b196-7-mishpatim-haftarah-shekalim-seph-chabad-binder.txt', MISHPATIM, 'Haftarah: Shabbat Shekalim: Sephardim and Chabad',
    'Haftarah', ['2KI11:17-12:17'], ['2Ki. 11:17-12:17'],
    [56369, 1457, 21, '576bea82468a7d27a70921cbf00deb5eb3efaa3d21f37abbe3234b56a83ef1ea']),
  mk('8-breisheet-erev-rc', 'b196-8-breisheet-haftarah-erev-rc-binder.txt', BREISHEET, 'Haftarah: Shabbat Erev Rosh Chodesh', 'Haftarah',
    ['1SA20:18-20:42'], ['1Sa. 20:18-20:42'],
    [65254, 1707, 25, 'c58f2ccf527888bfd080ac93fb7a70770c625b3ed9b19513743a95eae389377d'],
    [{ text: 'Haftarah: Shabbat Rosh Chodesh', iso: '2028-10-21', label: 'Noach' }]),
  mk('9-acharei-ashk', 'b196-9-acharei-haftarah-ashk-2027-binder.txt', ACHAREI, 'Haftarah: Ashkenazim', 'Haftarah', ['AMO9:7-9:15'], ['Amo. 9:7-9:15'],
    [24947, 657, 9, 'acdd0697c33ea2c926ba1b9cf6ff992b37248e16bdf0b91bddcc43ca91e55b3a']),
  mk('10-vayakhel-most-ashk', 'b196-10-vayakhel-haftarah-most-ashk-2035-binder.txt', VAYAKHEL, 'Haftarah: Most Ashkenzim', 'Haftarah', ['1KI7:40-7:50'], ['1Ki. 7:40-7:50'],
    [29112, 760, 11, '4bac14b8067fb63d7ef4ff48b2d36fdc4b77151209a298de37387c9ffb419569']),
  mk('11-nitzavim-vayeilech-aft-ashk', 'b196-11-nitzavim-vayeilech-aft-haazinu-ashk-binder.txt', NITZVAY, "Shabbat afternoon - Ashkenazim (Ha'azinu)", 'Torah',
    ['DEU32:1-32:3', 'DEU32:4-32:6', 'DEU32:7-32:12'], ['Deu. 32:1-32:3', 'Deu. 32:4-32:6', 'Deu. 32:7-32:12'],
    [18426, 478, 12, 'b863050cc664466b64ca0c12e3f918d9708d43a784bd7c6cf831b71c17b1c7c0']),
  mk('12-vayeilech-hertz', 'b196-12-vayeilech-haftarah-hertz-2025-binder.txt', VAYEILECH, HERTZ, 'Haftarah',
    ['HOS14:2-14:10', 'MIC7:18-7:20', 'JOE2:15-2:27'], ['Hos. 14:2-14:10', 'Mic. 7:18-7:20', 'Joe. 2:15-2:27'],
    [54966, 1439, 25, '8a72766857dea81b414b374518f2e5dfce3755bdaabfe6d81fc139600e4e29e9']),
  mk('13-mishpatim-shekalim-rc-ashk', 'b196-13-mishpatim-haftarah-shekalim-rc-ashk-binder.txt', MISHPATIM, 'Haftarah: Shabbat Shekalim+Rosh Chodesh: Most Ashkenazim',
    'Haftarah', ['2KI12:1-12:17', 'ISA66:1-66:1', 'ISA66:23-66:23'], ['2Ki. 12:1-12:17', 'Isa. 66:1-66:1', 'Isa. 66:23-66:23'],
    [48011, 1246, 19, 'ce4b7614e9cb70212b02a9fe942e074d0bce4cb51c821e94e6c47ea8ea2b0e45']),
  mk('14-kitissa-parah-seph-chabad', 'b196-14-ki-tissa-haftarah-parah-seph-chabad-binder.txt', KITISSA, 'Haftarah: Shabbat Parah: Sephardim and Chabad', 'Haftarah',
    ['EZE36:16-36:36'], ['Eze. 36:16-36:36'],
    [50247, 1312, 21, '55167028366cb2c2673e9f377efd9e03907ec6bafba52350a48c2f844b1f9f92']),
];
const ROWS = [NOACH, VP, KITISSA, SUKKOT, TRUMAH, MISHPATIM, BREISHEET, ACHAREI, VAYAKHEL, NITZVAY, VAYEILECH];
/** neighbour lines that sing the captured string too (pinned equal, not red): none (every other line of each row sings another string) */
const SAME: [string, Other][] = [];
/** reference goldens ours sings byte for byte (a second, independent anchor): each captured line in Common Melody (13 of the 14 have one;
 *  Nitzavim+Vayeilech's afternoon line has none), and item 11's row's Haftarah line in Binder (b83-4) */
const GOLDEN_NEIGHBOURS: [string, Other, string, string][] = [
  ['1-noach-rc', { text: 'Haftarah: Shabbat Rosh Chodesh' }, CM, 'b66-3-vaeira-shabbat-rc.txt'],
  ['2-vp-hachodesh-erev-rc-ashk', { text: HACHODESH[1] }, CM, 'b131-5-vp-haftarah-hachodesh-erev-rc-most-ashkenazim-cm.txt'],
  ['2-vp-hachodesh-erev-rc-ashk', { text: HACHODESH[1] }, 'Sephardic - Moses Gaster(Spanish-Portuguese)', 'b66-1-vp-hachodesh-erc.txt'],
  ['3-vp-hachodesh-seph-chabad', { text: HACHODESH[4] }, CM, 'b128-2-vp-haftarah-hachodesh-some-sephardim-chabad-cm.txt'],
  ['4-sukkot-intermed-4', { text: 'Diaspora - Intermed. Day 4 - weekday' }, CM, 'b128-3-sukkot-intermed-day4-weekday-cm.txt'],
  ['5-trumah-zachor-seph', { text: 'Haftarah: Shabbat Zachor: Sephardim' }, CM, 'b66-6-ttzaveh-zachor-seph.txt'],
  ['6-sukkot-intermed-1', { text: 'Diaspora - Intermed. Day 1 - weekday' }, CM, 'b128-5-sukkot-intermed-day1-weekday-cm.txt'],
  ['7-mishpatim-shekalim-seph-chabad', { text: 'Haftarah: Shabbat Shekalim: Sephardim and Chabad' }, CM, 'b128-7-mishpatim-haftarah-shekalim-sephardim-chabad-cm.txt'],
  ['8-breisheet-erev-rc', { text: 'Haftarah: Shabbat Erev Rosh Chodesh' }, CM, 'm663-2-erevrc-haftarah.txt'],
  ['9-acharei-ashk', { text: 'Haftarah: Ashkenazim' }, CM, 'b69-5-acharei-ash.txt'],
  ['10-vayakhel-most-ashk', { text: 'Haftarah: Most Ashkenzim' }, CM, 'b61-1kgs7-chanukah2.txt'],
  ['11-nitzavim-vayeilech-aft-ashk', { text: 'Haftarah' }, BINDER, 'b83-4-nitzavim-haf.txt'],
  ['12-vayeilech-hertz', { text: HERTZ }, CM, 'b134-2-vayeilech-haftarah-hertz-rh-yk-cm.txt'],
  ['13-mishpatim-shekalim-rc-ashk', { text: 'Haftarah: Shabbat Shekalim+Rosh Chodesh: Most Ashkenazim' }, CM, 'b128-8-mishpatim-haftarah-shekalim-rc-most-ashkenazim-cm.txt'],
  ['14-kitissa-parah-seph-chabad', { text: 'Haftarah: Shabbat Parah: Sephardim and Chabad' }, CM, 'b129-3-kitissa-haftarah-parah-sephardim-chabad-cm.txt'],
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => line(c.row.iso, c.row.label, c.text);
const otherOf = (c: Case, n: Other) => line(n.iso ?? c.row.iso, n.label ?? c.row.label, n.text);
const rangeOn = (o: number, day = DAY) => pickerRange(absFromIso(day), o, 'diaspora');
const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const rowsIn = (o: number) => { const r = rangeOn(o); return pickerRows(r.from, r.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`); };
const groupsOf = (row: Row, cy: Cycle = 0) => rowOf(row.iso, row.label, cy).groups.map((g) => [g.title, ...g.items.map((i) => i.label)]);
const isSame = (k: string, n: Other) => SAME.some(([k2, n2]) => k2 === k && JSON.stringify(n2) === JSON.stringify(n));

describe('b196: phase 3, fourteen readings whole in Binder (the first Binder batch)', () => {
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
      const { reading, it: item } = itemOf(c.row.iso, c.row.label, c.text);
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
    for (const [o, want] of Object.entries(RANGES)) expect(lab(rangeOn(Number(o))), `offset ${o}`).toBe(want);
    for (const row of ROWS) {
      const rs = rowsIn(row.off), i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} ${row.iso}`).toEqual(row.around);
    }
    // red: the day before shows other ranges (each one day earlier); the neighbouring offsets are other ranges
    for (const o of [0, 1, -1, -5, 8]) expect(lab(rangeOn(o, '2026-12-19')), `offset ${o} on 19-Dec`).not.toBe(RANGES[o]);
    expect(lab(rangeOn(0, '2026-12-19'))).toBe('29-Nov.-2025..8-Jan.-2028');
    for (const [o, near] of [[1, [0, 2]], [-1, [0, -2]], [-5, [-4, -6]], [8, [7, 9]]] as const)
      for (const x of near) expect(lab(rangeOn(x)), `offset ${x}`).not.toBe(RANGES[o]);
    // the rows picked from another range are in no default range of that day (they need the clicks)
    const def = rowsIn(0);
    for (const row of ROWS.filter((r) => r.off !== 0)) expect(def, row.label).not.toContain(row.around[row.at]);
  });
  it('the cycle dropdown: each captured line is offered on Annual and on every Triennial year, opening the same tabs (no line is a cycle line); each row\'s "Triennial year N" lines only on year N', () => {
    for (const c of CASES) for (const cy of [0, 1, 2, 3] as const) {
      expect(groupsOf(c.row, cy).flat(), `${c.k} cycle ${cy}`).toContain(c.text);
      expect(tabParts(line(c.row.iso, c.row.label, c.text, cy)).map((t) => `${t.key}=${t.raw}`), `${c.k} cycle ${cy}`).toEqual(c.tabs);
      expect(c.text, c.k).not.toMatch(/Triennial/);
    }
    let seen = 0;
    for (const row of ROWS) for (const cy of [0, 1, 2, 3] as const) for (const t of groupsOf(row, cy).flat()) {
      const m = /Triennial year (\d)/.exec(t);
      if (m) { seen++; expect(Number(m[1]), `${row.label} cycle ${cy}: ${t}`).toBe(cy); }
    }
    // a positive control on the scan: the rows' Shabbat lines become "Shabbat Triennial year N..." on years 1-3 (not Sukkot's)
    expect(seen).toBeGreaterThanOrEqual(3 * (ROWS.length - 1));
    expect(groupsOf(NOACH, 2)[0][1]).toBe('Shabbat Triennial year 2: Shabbat Rosh Chodesh');
  });
  it('pinned equal: neighbour lines that sing the captured string, and door goldens ours sings byte for byte', () => {
    for (const [k, n] of SAME) {
      const c = caseOf(k);
      expect(c.neighbours, k).toContainEqual(n);
      expect(report(play(otherOf(c, n)), golden(c.f)), `${k} vs ${JSON.stringify(n)}`).toBe('byte-identical');
    }
    for (const [k, n, name, g] of GOLDEN_NEIGHBOURS) {
      const c = caseOf(k), o = otherOf(c, n), s = styleOf(o, name);
      expect(s.name.trim(), k).toBe(name);
      expect(report(play(o, s), golden(g)), `${k} vs ${g}`).toBe('byte-identical');
    }
  });
  it('red: a golden against Common Melody and Spiro, a neighbour line (the row\'s other lines, the line of another row) and a one-byte change is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), g = golden(c.f);
      for (const other of [CM, SPIRO]) {
        const s = styleOf(o, other);
        expect(s.name.trim(), c.k).toBe(other);
        expect(play(o, s) === g, `${c.k} in ${other}`).toBe(false);
      }
      const ns = c.neighbours.filter((n) => !isSame(c.k, n));
      expect(ns.length, c.k).toBeGreaterThanOrEqual(1);
      for (const n of ns) expect(play(otherOf(c, n)) === g, `${c.k} vs ${JSON.stringify(n)}`).toBe(false);
    }
    // the gate's own comparison goes red on a one-byte change, for every golden
    for (const c of CASES) {
      const call = play(optOf(c)), g = golden(c.f), at = Math.min(2000, call.length >> 1);
      const flipped = call.slice(0, at) + (call[at] === 'A' ? 'B' : 'A') + call.slice(at + 1);
      expect(report(call, g), c.k).toBe('byte-identical');
      expect(report(flipped, g), c.k).not.toBe('byte-identical');
    }
  });
}, 900000);
