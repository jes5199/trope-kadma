// THE b183-184 GATE (reference batches 183 and 184, references #53543 and #53546, 2026-12-18: tt-handoff/shots/b183/README.txt and
// tt-handoff/shots/b184/README.txt, both SHA256SUMS verified (17 files each); copies in tests/fixtures/golden/b183-* and b184-*).
// Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in "Ashkenazic - Common Melody" (*-style.png), so that
// every catalogue reading that sings those verses the same way is Verified in Common Melody too. TT6 6.0.422 under Wine, a fresh
// launch per capture, defaults (Accent blank), every tab ticked, toolbar Play from the first tab's w1 to the end, one speak call
// each. All readings, Diaspora, the default range 28-Nov.-2025..7-Jan.-2028. CAPTURE DAY 2026-12-18 (pinned, not the clock).
// Triennial items: the row selected first, then the cycle dropdown. Each is opened from the picker row and line *-picker.png
// shows (rowOptions, Details = our tabs, *-top.png = the tab row).
//   b183-1  Simchat Torah 4-Oct-2026 (Annual) "Some Sephardim" (Deu 33:1-34:12 in six, Chatan Bereisheet Bara Gen 1:1-2:3,
//           Maftir Num 29:35-30:1)                                                                  163,917 B  marks 0..4196
//   b183-2  Nasso 30-May-2026 (Triennial year 3) "Shabbat Triennial year 3" (Num 7:1-89, Maftir 7:87-89)   192,307 B  marks 0..4981
//   b184-1  Vaychi 3-Jan-2026 (Annual) "Shabbat" (Gen 47:28-50:26, Maftir 50:23-26)                     193,804 B  marks 0..4967
//   b184-2  B'shalach 31-Jan-2026 (Triennial year 3) "Shabbat Triennial year 3" (Exo 14:26-17:16, Maftir 17:14-16)
//                                                                                                       199,365 B  marks 0..5122
// Results: docs/OBSERVED.md "reference batches 183 and 184".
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
const CM = 'Ashkenazic - Common Melody', SPIRO = 'Ashkenazic - Spiro', BINDER = 'Ashkenazic - Binder', SCHWARTZ = 'Ashkenazic - N.Schwartz',
  IDELSOHN = 'Sephardic - Moroccan - (Idelsohn)';

/** The row `label` on `iso` in `loc`, All readings, the cycle dropdown on `cycle` (0 = Annual): its reading and groups. */
function rowOf(iso: string, label: string, cycle: Cycle = 0, loc: Locale = 'diaspora') {
  const c = absFromIso(iso);
  const row = pickerRows(c - 1200, c + 400, loc, 'all').find((x) => x.label === label && x.abs === c);
  if (!row) throw new Error(`no ${label} row on ${iso} (${loc})`);
  const reading = sedrot.find((r) => r.name === row.reading)!;
  return { reading, groups: rowOptions(row, reading, loc, { cycle, annualMaftir: false }).groups };
}
function itemOf(iso: string, label: string, text: string, cycle: Cycle = 0, loc: Locale = 'diaspora') {
  const r = rowOf(iso, label, cycle, loc), it = r.groups.flatMap((g) => g.items).find((i) => i.label === text);
  if (!it) throw new Error(`no line ${text}`);
  return { reading: r.reading, it };
}
function line(iso: string, label: string, text: string, cycle: Cycle = 0, loc: Locale = 'diaspora'): SedrotOption {
  const { reading, it } = itemOf(iso, label, text, cycle, loc);
  const s = resolveSelection(sedrot, openTarget(reading, it)!);
  if (!s.ok) throw new Error(s.message);
  return s.option;
}
const styleOf = (o: SedrotOption, name = CM): Style => chosenStyle(styles, styleType(o.type), name)!;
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

const DAY = '2026-12-18';
const RANGE0 = '28-Nov.-2025..7-Jan.-2028';
/** A picker shot: the location and range offset, the row and its cycle, its lines (`shown`), and the left list's rows
 *  (`around`, the row at `at`; book headers left out). */
type Row = { loc: Locale; offset: number; range: string; iso: string; label: string; cycle: Cycle; shown?: string[][]; scrolled?: string[]; around: string[]; at: number };
// b183-1-picker.png: Ki Tavo to Rosh Chodesh Heshvan 2026 (B'reisheet's book header left out)
const SIMCHAT: Row = { loc: 'diaspora', offset: 0, range: RANGE0, iso: '2026-10-04', label: 'Simchat Torah', cycle: 0,
  shown: [['Torah readings (Simchat Torah)', 'Ashkenazim and some Sephardim', 'Some Sephardim'],
    ['Haftarah readings (Simchat Torah)', 'Haftarah: Haftarat Simchat Torah: Most Ashkenazim and Chabad', 'Haftarah: Haftarat Simchat Torah: Sephardim']],
  around: ['Ki Tavo 29-Aug-2026', 'Nitzavim+Vayeilech 5-Sep-2026', 'Rosh Hashanah 12-Sep-2026/13-Sep-2026', 'Fast of Gedalia 14-Sep-2026',
    "Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026', "V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026", 'Sukkot 26-Sep-2026 > 1-Oct-2026',
    'Hoshana Rabbah 2-Oct-2026', "Sh'mini Atzeret 3-Oct-2026", 'Simchat Torah 4-Oct-2026', "B'reisheet 10-Oct-2026",
    'Rosh Chodesh Heshvan 11-Oct-2026/12-Oct-2026'], at: 10 };
// b183-2-picker.png: B'har+B'chukotai to Mattot+Masei 2026 (B'midbar's book header left out)
const NASSO: Row = { loc: 'diaspora', offset: 0, range: RANGE0, iso: '2026-05-30', label: 'Nasso', cycle: 3,
  shown: [['Torah readings (Nasso)', 'Shabbat Triennial year 3', "Shabbat afternoon (B'ha'alotcha)", 'Weekday (Num 4:21-4:33)', 'Weekday (Num 4:21-4:37)'],
    ['Haftarah readings (Nasso)', 'Haftarah']],
  around: ["B'har+B'chukotai 9-May-2026", "B'midbar 16-May-2026", 'Rosh Chodesh Sivan 17-May-2026', 'Shavuot 22-May-2026/23-May-2026', 'Nasso 30-May-2026',
    "B'ha'alotcha 6-Jun-2026", "Sh'lach 13-Jun-2026", 'Rosh Chodesh Tammuz 15-Jun-2026/16-Jun-2026', 'Korach 20-Jun-2026', 'Chukkat+Balak 27-Jun-2026',
    'Fast of Tammuz 2-Jul-2026', 'Pinchas 4-Jul-2026', 'Mattot+Masei 11-Jul-2026'], at: 4 };
// b184-1-picker.png: Vayeitzei 2025 (the range's first row) to B'shalach 2026 (Sh'mot's book header left out)
const VAYCHI: Row = { loc: 'diaspora', offset: 0, range: RANGE0, iso: '2026-01-03', label: 'Vaychi', cycle: 0,
  shown: [['Torah readings (Vaychi)', 'Shabbat', "Shabbat afternoon (Sh'mot)", 'Weekday'], ['Haftarah readings (Vaychi)', 'Haftarah']],
  around: ['Vayeitzei 29-Nov-2025', 'Vayishlach 6-Dec-2025', 'Vayeishev 13-Dec-2025', 'Chanukah 15-Dec-2025 > 22-Dec-2025', 'Mikeitz 20-Dec-2025',
    'Vayigash 27-Dec-2025', 'Fast of Tevet 30-Dec-2025', 'Vaychi 3-Jan-2026', "Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026",
    'Rosh Chodesh Shevat 19-Jan-2026', 'Bo 24-Jan-2026', "B'shalach 31-Jan-2026"], at: 7 };
// b184-2-picker.png: Sh'mot to Vayakhel+P'kudei 2026
const BSHALACH: Row = { loc: 'diaspora', offset: 0, range: RANGE0, iso: '2026-01-31', label: "B'shalach", cycle: 3,
  shown: [["Torah readings (B'shalach)", 'Shabbat Triennial year 3', 'Shabbat afternoon (Yitro)', 'Weekday'],
    ["Haftarah readings (B'shalach)", 'Haftarah: Ashkenazim', 'Haftarah: Sephardim']],
  around: ["Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026", 'Rosh Chodesh Shevat 19-Jan-2026', 'Bo 24-Jan-2026', "B'shalach 31-Jan-2026", 'Yitro 7-Feb-2026',
    'Mishpatim 14-Feb-2026', 'Rosh Chodesh Adar 17-Feb-2026/18-Feb-2026', "T'rumah 21-Feb-2026", "T'tzaveh 28-Feb-2026", 'Fast of Esther 2-Mar-2026',
    'Purim 3-Mar-2026', 'Ki Tissa 7-Mar-2026', "Vayakhel+P'kudei 14-Mar-2026"], at: 4 };
const ROWS = [SIMCHAT, NASSO, VAYCHI, BSHALACH];

/** A line to sing instead: of the same row on another cycle, or of another row. */
type Other = { text: string; cycle?: Cycle; iso?: string; label?: string };
type Case = { k: string; f: string; bytes: number; last: number; ends: number; sha: string; tabs: string[]; labels: string[]; top: string[];
  details: string[]; type: 'Torah' | 'Haftarah'; row: Row; text: string;
  /** neighbour lines that sing another string (red) */
  neighbours: Other[] };
const SEVEN = ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir'];
const RULE = '---------------------';
const det = (head: string, ranges: string[], names = ['Kohen', 'Levi', 'Shlishi', 'Revii', 'Chamishi', 'Shishi', 'Shvii', 'Maftir']) =>
  [head, 'Torah', RULE, ...ranges.map((r, i) => `${names[i]}: ${r}`)];
const tabs = (rs: string[], keys = ['KOHEN', 'LEVI', 'SHLISHI', 'REVII', 'CHAMISHI', 'SHISHI', 'SHVII', 'MAFTIR']) => rs.map((r, i) => `${keys[i]}=${r}`);
const BOOK: Record<string, string> = { GEN: 'Gen', EXO: 'Exo', LEV: 'Lev', NUM: 'Num', DEU: 'Deu' };
const top = (rs: string[]) => rs.map((r) => { const [a, b] = r.slice(3).split('-'); return `${BOOK[r.slice(0, 3)]}. ${a}-${b}`; });
const SIMCHAT_R = ['DEU33:1-33:7', 'DEU33:8-33:12', 'DEU33:13-33:17', 'DEU33:18-33:23', 'DEU33:24-33:26', 'DEU33:27-34:12', 'GEN1:1-2:3', 'NUM29:35-30:1'];
const SIMCHAT_KEYS = ['KOHEN', 'LEVI', 'SHLISHI', 'REVII', 'CHAMISHI', 'CHATANHATORAH', 'CHATANBEREISHEETBARA', 'MAFTIR'];
const NASSO_R = ['NUM7:1-7:11', 'NUM7:12-7:23', 'NUM7:24-7:35', 'NUM7:36-7:47', 'NUM7:48-7:59', 'NUM7:60-7:71', 'NUM7:72-7:89', 'NUM7:87-7:89'];
const VAYCHI_R = ['GEN47:28-48:9', 'GEN48:10-48:16', 'GEN48:17-48:22', 'GEN49:1-49:18', 'GEN49:19-49:26', 'GEN49:27-50:20', 'GEN50:21-50:26', 'GEN50:23-50:26'];
const BSHALACH_R = ['EXO14:26-15:21', 'EXO15:22-15:26', 'EXO15:27-16:10', 'EXO16:11-16:27', 'EXO16:28-16:36', 'EXO17:1-17:7', 'EXO17:8-17:16', 'EXO17:14-17:16'];
const CASES: Case[] = [
  { k: 'b183-1-simchat-torah-some-sephardim', f: 'b183-1-simchat-torah-some-sephardim-cm.txt', bytes: 163917, last: 4196, ends: 81,
    sha: 'b1c5f056d40a42ea073fde72bbe9fe501a2e602c3a60fa465560b21b000cb02c', tabs: tabs(SIMCHAT_R, SIMCHAT_KEYS),
    labels: ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Chatan HaTorah', 'Chatan Bereisheet Bara', 'Maftir'], top: top(SIMCHAT_R),
    details: det('Simchat Torah: Some Sephardim', SIMCHAT_R, ['Kohen', 'Levi', 'Shlishi', 'Revii', 'Chamishi', 'Chatan HaTorah', 'Chatan Bereisheet Bara', 'Maftir']),
    type: 'Torah', row: SIMCHAT, text: 'Some Sephardim',
    neighbours: [{ text: 'Ashkenazim and some Sephardim' }, { text: 'Haftarah: Haftarat Simchat Torah: Sephardim' },
      { text: 'Shabbat', iso: '2026-10-10', label: "B'reisheet" }] },
  { k: 'b183-2-nasso-triennial-3', f: 'b183-2-nasso-triennial-3-cm.txt', bytes: 192307, last: 4981, ends: 92,
    sha: '691b2b5a7e34b8da73c195ad6b4ac8bd67ab96fb1e3e76f5a90fd6e3d4be6e8a', tabs: tabs(NASSO_R), labels: SEVEN, top: top(NASSO_R),
    details: det('Nasso: Shabbat Triennial year 3', NASSO_R), type: 'Torah', row: NASSO, text: 'Shabbat Triennial year 3',
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat', cycle: 0 },
      { text: "Shabbat afternoon (B'ha'alotcha)" }, { text: 'Weekday (Num 4:21-4:37)' },
      { text: 'Shabbat Triennial year 3', iso: '2026-05-16', label: "B'midbar" }, { text: 'Shabbat Triennial year 3', iso: '2026-06-06', label: "B'ha'alotcha" }] },
  { k: 'b184-1-vaychi', f: 'b184-1-vaychi-cm.txt', bytes: 193804, last: 4967, ends: 89,
    sha: 'ed500b6d8dfd98225c4f04b2e0392b103ef7b6e5631fda56dc3c8d712832a760', tabs: tabs(VAYCHI_R), labels: SEVEN, top: top(VAYCHI_R),
    details: det('Vaychi: Shabbat', VAYCHI_R), type: 'Torah', row: VAYCHI, text: 'Shabbat',
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat Triennial year 3', cycle: 3 },
      { text: "Shabbat afternoon (Sh'mot)" }, { text: 'Weekday' },
      { text: 'Shabbat', iso: '2025-12-27', label: 'Vayigash' }, { text: 'Shabbat', iso: '2026-01-10', label: "Sh'mot" }] },
  { k: 'b184-2-bshalach-triennial-3', f: 'b184-2-bshalach-triennial-3-cm.txt', bytes: 199365, last: 5122, ends: 88,
    sha: '390333a4fd32e2e2de2f18f750fc83f6080f9b8e0f7738296f0edba9da20200f', tabs: tabs(BSHALACH_R), labels: SEVEN, top: top(BSHALACH_R),
    details: det("B'shalach: Shabbat Triennial year 3", BSHALACH_R), type: 'Torah', row: BSHALACH, text: 'Shabbat Triennial year 3',
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat afternoon (Yitro)' }, { text: 'Weekday' },
      { text: 'Shabbat Triennial year 3', iso: '2026-01-24', label: 'Bo' }, { text: 'Shabbat Triennial year 3', iso: '2026-02-07', label: 'Yitro' }] },
];
/** neighbour lines that are reference goldens themselves: ours sings each byte for byte in Common Melody (a second, independent anchor) */
const GOLDEN_NEIGHBOURS: [string, Other, string][] = [
  ['b183-1-simchat-torah-some-sephardim', { text: 'Ashkenazim and some Sephardim' }, 'm461-simchat-torah-from-33_1-full.txt'],
  ['b183-1-simchat-torah-some-sephardim', { text: 'Haftarah: Haftarat Simchat Torah: Sephardim' }, 'b133-4-shmini-atzeret-haftarah-simchat-torah-israel-sephardim-cm.txt'],
  ['b183-2-nasso-triennial-3', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b161-3-nasso-triennial-1-cm.txt'],
  ['b183-2-nasso-triennial-3', { text: 'Shabbat Triennial year 2', cycle: 2 }, 'b174-2-nasso-triennial-2-cm.txt'],
  ['b183-2-nasso-triennial-3', { text: "Shabbat afternoon (B'ha'alotcha)" }, 'b133-6-nasso-afternoon-bhaalotcha-cm.txt'],
  ['b183-2-nasso-triennial-3', { text: 'Weekday (Num 4:21-4:37)' }, 'b132-1-bmidbar-afternoon-nasso-4_21-37-cm.txt'],
  ['b184-1-vaychi', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b152-3-vaychi-triennial-1-cm.txt'],
  ['b184-1-vaychi', { text: 'Shabbat Triennial year 2', cycle: 2 }, 'b146-5-vaychi-triennial-2-cm.txt'],
  ['b184-1-vaychi', { text: 'Shabbat Triennial year 3', cycle: 3 }, 'b161-1-vaychi-triennial-3-cm.txt'],
  ['b184-1-vaychi', { text: "Shabbat afternoon (Sh'mot)" }, 'b80-2-vaychi-pm.txt'],
  ['b184-2-bshalach-triennial-3', { text: 'Shabbat afternoon (Yitro)' }, 'b134-1-bshalach-afternoon-yitro-cm.txt'],
  ['b184-2-bshalach-triennial-3', { text: 'Weekday' }, 'b135-1-bo-afternoon-bshalach-cm.txt'],
];
/** lines of these rows that are reference goldens in another melody: ours sings each byte for byte in that melody */
const STYLE_GOLDENS: [string, Other, string, string][] = [
  ['b183-1-simchat-torah-some-sephardim', { text: 'Some Sephardim' }, SCHWARTZ, 'b117-1-simchat-some-seph-schwartz.txt'],
  ['b183-2-nasso-triennial-3', { text: 'Shabbat', cycle: 0 }, IDELSOHN, 'b112-1-nasso-shabbat.txt'],
  ['b184-1-vaychi', { text: 'Shabbat' }, IDELSOHN, 'b90-1-vaychi.txt'],
  ['b184-2-bshalach-triennial-3', { text: 'Shabbat', cycle: 0 }, IDELSOHN, 'b85-3-bshalach.txt'],
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => line(c.row.iso, c.row.label, c.text, c.row.cycle, c.row.loc);
const otherOf = (c: Case, n: Other) => line(n.iso ?? c.row.iso, n.label ?? c.row.label, n.text, n.cycle ?? c.row.cycle, c.row.loc);
const rangeOn = (day: string, o: number, loc: Locale) => pickerRange(absFromIso(day), o, loc);
const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const rowsIn = (day: string, o: number, loc: Locale) => {
  const r = rangeOn(day, o, loc);
  return pickerRows(r.from, r.to, loc, 'all').map((x) => `${x.label} ${x.dates}`);
};
const groupsOf = (row: Row, cy: Cycle = row.cycle) => rowOf(row.iso, row.label, cy, row.loc).groups.map((g) => [g.title, ...g.items.map((i) => i.label)]);
const linesOn = (row: Row, cy: Cycle) => rowOf(row.iso, row.label, cy, row.loc).groups[0].items.map((i) => i.label);

describe('b183-184: phase 2, four readings whole in Common Melody (two Annual, two Triennial year 3)', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k} opens the tabs its Details and tab row show, from a row whose groups list the lines its picker shot shows`, () => {
      if (c.row.shown) expect(groupsOf(c.row)).toEqual(c.row.shown);
      if (c.row.scrolled) {
        const flat = groupsOf(c.row).flat(), i = flat.indexOf(c.row.scrolled[0]);
        expect(i, c.k).toBeGreaterThan(0);
        // the shot's list runs to its last line
        expect(flat.slice(i), c.k).toEqual(c.row.scrolled);
      }
      const o = optOf(c);
      expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).toEqual(c.tabs);
      expect(tabParts(o).map((t) => t.label)).toEqual(c.labels);
      expect(tabParts(o).map((t) => tabLabel(t.range))).toEqual(c.top);
      const { reading, it: item } = itemOf(c.row.iso, c.row.label, c.text, c.row.cycle, c.row.loc);
      expect(detailsText(reading, item).split('\n')).toEqual(c.details);
      expect(styleOf(o).name.trim()).toBe(CM);
      expect(typeLabel(styleType(o.type)), c.k).toBe(c.type);
      // What you hear (b183-*-style.png, b184-*-style.png): one melody box
      expect(melodyRowTypes(o), c.k).toEqual({ melody: c.type, aux: null });
      expect(auxType(o), c.k).toBeNull();
    });
    it(`BYTE GATE: ${c.k}`, () => {
      const o = play(optOf(c)), g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
  }
  it('positive control: the four goldens are four different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('the ranges and rows each pick was made in, on capture day 2026-12-18 (pinned, not the clock)', () => {
    for (const row of ROWS) {
      expect(lab(rangeOn(DAY, row.offset, row.loc)), `${row.label} at ${row.offset} ${row.loc}`).toBe(row.range);
      const rs = rowsIn(DAY, row.offset, row.loc), i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} ${row.iso}`).toEqual(row.around);
    }
    // red: the neighbouring offsets are other ranges; the day before shows another default range
    for (const other of [-1, 1]) expect(lab(rangeOn(DAY, other, 'diaspora')), `offset ${other}`).not.toBe(RANGE0);
    expect(lab(rangeOn('2026-12-17', 0, 'diaspora'))).toBe('27-Nov.-2025..6-Jan.-2028');
  });
  it('the cycle dropdown: each Triennial item\'s line exists only with its own year', () => {
    for (const c of CASES.filter((x) => x.row.cycle !== 0)) {
      expect(linesOn(c.row, c.row.cycle)).toContain(c.text);
      for (const cy of ([0, 1, 2, 3] as const).filter((x) => x !== c.row.cycle)) expect(linesOn(c.row, cy), `${c.k} cycle ${cy}`).not.toContain(c.text);
    }
  });
  it('pinned equal: neighbour lines that are door goldens (m461, b133-4, b161-3, b174-2, b133-6, b132-1, b152-3, b146-5, b161-1, b80-2, b134-1, b135-1) are sung byte for byte', () => {
    for (const [k, n, g] of GOLDEN_NEIGHBOURS) {
      const c = caseOf(k);
      expect(c.neighbours, k).toContainEqual(n);
      expect(report(play(otherOf(c, n)), golden(g)), `${k} vs ${g}`).toBe('byte-identical');
    }
  });
  it('pinned equal: lines of these rows in another melody (b117-1 in N.Schwartz; b112-1, b90-1, b85-3 in Idelsohn) are sung byte for byte; and none is a new golden', () => {
    const news = new Set(CASES.map((c) => golden(c.f)));
    for (const [k, n, name, g] of STYLE_GOLDENS) {
      const c = caseOf(k), o = otherOf(c, n), s = styleOf(o, name);
      expect(s.name.trim(), k).toBe(name);
      const call = play(o, s);
      expect(report(call, golden(g)), `${k} vs ${g}`).toBe('byte-identical');
      expect(news.has(call), `${k} ${name}`).toBe(false);
    }
  });
  it('red: a golden against another melody or a neighbour line (another cycle year or Annual, the row before or after, the afternoon line of the row) is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), g = golden(c.f);
      for (const other of [SPIRO, BINDER]) {
        const s = styleOf(o, other);
        expect(s.name.trim(), c.k).toBe(other);
        expect(play(o, s) === g, `${c.k} in ${other}`).toBe(false);
      }
      expect(c.neighbours.length, c.k).toBeGreaterThanOrEqual(3);
      for (const n of c.neighbours) expect(play(otherOf(c, n)) === g, `${c.k} vs ${JSON.stringify(n)}`).toBe(false);
    }
    // the gate's own comparison goes red on a one-byte change, for every golden
    for (const c of CASES) {
      const call = play(optOf(c)), g = golden(c.f);
      const flipped = call.slice(0, 2000) + (call[2000] === 'A' ? 'B' : 'A') + call.slice(2001);
      expect(report(call, g), c.k).toBe('byte-identical');
      expect(report(flipped, g), c.k).not.toBe('byte-identical');
    }
  });
}, 600000);
