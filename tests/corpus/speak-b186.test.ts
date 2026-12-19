// THE b186 GATE (reference batch 186, reference #53596, 2026-12-18: tt-handoff/shots/b186/README.txt, SHA256SUMS verified (54 files);
// copies in tests/fixtures/golden/b186-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in
// "Ashkenazic - Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is
// Verified in Common Melody too. TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab
// ticked, toolbar Play from the first tab's w1 to the end, one speak call each. All readings, Diaspora, the default range
// 28-Nov.-2025..7-Jan.-2028. CAPTURE DAY 2026-12-18 (21:04-23:57 UTC, no midnight crossing; pinned, not the clock).
// Triennial item: the row selected first, then the cycle dropdown. Catalogue items are opened from the picker row and line
// *-picker.png shows (rowOptions, Details = our tabs, *-top.png = the tab row). Items 2 and 3 as b177-1: Readings > Custom
// readings, type Torah, Rishon only (*-dialog0.png / -dialog.png), unnamed, not saved, opened (*-opened.png: "Customized
// reading", one tab), Play from w1.
//   1  T'rumah 21-Feb-2026 (Annual) "Shabbat: Shlishi at Exodus 25:31" (Exo 25:1-27:19, Maftir 27:17-19)   204,665 B  marks 0..5272
//   2  Custom Torah, Rishon = EXO25:30-25:31                                                                   3,854 B  marks 0..100
//   3  Custom Torah, Rishon = EXO27:8-27:9                                                                     4,162 B  marks 0..108
//   4  Nitzavim+Vayeilech 5-Sep-2026 (Annual) "Shabbat" (Deu 29:9-31:30, Maftir 31:28-30)                    213,453 B  marks 0..5507
//   5  Ki Tavo 29-Aug-2026 (Triennial year 3) "Shabbat Triennial year 3" (Deu 27:11-29:8, Shvii = Maftir 29:6-8)
//                                                                                                           214,574 B  marks 0..5509
//   6  Tzav 28-Mar-2026 (Annual) "Shabbat" (Lev 6:1-8:36, Maftir 8:33-36)                                    226,389 B  marks 0..5789
// Results: docs/OBSERVED.md "reference batch 186".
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
import { CUSTOM_TYPES, UNSAVED_TITLE, customCatalog, customType, openedName, rangeProblem, slotText } from '../../src/core/custom/custom';
import { rangeLabel as tabLabel } from '../../src/ui/AliyahTabs';
import { DEFAULT_PREFS, resolveSelection } from '../../src/ui/store';
import { playSpan, readerChant } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const CM = 'Ashkenazic - Common Melody', SPIRO = 'Ashkenazic - Spiro', BINDER = 'Ashkenazic - Binder',
  IDELSOHN = 'Sephardic - Moroccan - (Idelsohn)', YERUSHALMI = 'Sephardic - Yerushalmi';

/** The row `label` on `iso`, Diaspora, All readings, the cycle dropdown on `cycle` (0 = Annual): its reading and groups. */
function rowOf(iso: string, label: string, cycle: Cycle = 0, loc: Locale = 'diaspora') {
  const c = absFromIso(iso);
  const row = pickerRows(c - 1200, c + 400, loc, 'all').find((x) => x.label === label && x.abs === c);
  if (!row) throw new Error(`no ${label} row on ${iso} (${loc})`);
  const reading = sedrot.find((r) => r.name === row.reading)!;
  return { reading, groups: rowOptions(row, reading, loc, { cycle, annualMaftir: false }).groups };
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
/** The classic Custom readings form's Open, unnamed, type Torah, Rishon only (b186-2-dialog.png, b186-3-dialog.png). */
const custom = (range: string): SedrotOption => customCatalog([openedName({ name: '', type: 'torah', slots: { KOHEN: range } })], db)[0].options[0];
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
/** A picker shot: the row and its cycle, its lines (`shown`), and the left list's rows (`around`, the row at `at`; book
 *  headers left out). */
type Row = { iso: string; label: string; cycle: Cycle; shown: string[][]; around: string[]; at: number };
const EXODUS_ROWS = ["Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026", 'Rosh Chodesh Shevat 19-Jan-2026', 'Bo 24-Jan-2026', "B'shalach 31-Jan-2026", 'Yitro 7-Feb-2026',
  'Mishpatim 14-Feb-2026', 'Rosh Chodesh Adar 17-Feb-2026/18-Feb-2026', "T'rumah 21-Feb-2026", "T'tzaveh 28-Feb-2026", 'Fast of Esther 2-Mar-2026',
  'Purim 3-Mar-2026', 'Ki Tissa 7-Mar-2026', "Vayakhel+P'kudei 14-Mar-2026"];
const DEVARIM_ROWS = ["Va'etchanan 25-Jul-2026", 'Eikev 1-Aug-2026', "R'eh 8-Aug-2026", 'Rosh Chodesh Elul 13-Aug-2026/14-Aug-2026', 'Shoftim 15-Aug-2026',
  'Ki Teitzei 22-Aug-2026', 'Ki Tavo 29-Aug-2026', 'Nitzavim+Vayeilech 5-Sep-2026', 'Rosh Hashanah 12-Sep-2026/13-Sep-2026', 'Fast of Gedalia 14-Sep-2026',
  "Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026', "V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026", 'Sukkot 26-Sep-2026 > 1-Oct-2026'];
// b186-1-picker.png: Sh'mot to Vayakhel+P'kudei 2026 (Sh'mot's book header left out)
const TRUMAH: Row = { iso: '2026-02-21', label: "T'rumah", cycle: 0,
  shown: [["Torah readings (T'rumah)", 'Shabbat: Shlishi at Exodus 25:31', 'Shabbat: Shlishi at Exodus 26:1', "Shabbat afternoon (T'tazaveh)", 'Weekday'],
    ["Haftarah readings (T'rumah)", 'Haftarah']],
  around: EXODUS_ROWS, at: 8 };
// b186-4-picker.png and b186-5-picker.png: Va'etchanan to Sukkot 2026 (D'varim's book header left out)
const NITZAVIM: Row = { iso: '2026-09-05', label: 'Nitzavim+Vayeilech', cycle: 0,
  shown: [['Torah readings (Nitzavim+Vayeilech)', 'Shabbat', "Shabbat afternoon - Ashkenazim (Ha'azinu)", "Shabbat afternoon - Sephardim (Ha'azinu)", 'Weekday'],
    ['Haftarah readings (Nitzavim+Vayeilech)', 'Haftarah']],
  around: DEVARIM_ROWS, at: 7 };
const KITAVO: Row = { iso: '2026-08-29', label: 'Ki Tavo', cycle: 3,
  shown: [['Torah readings (Ki Tavo)', 'Shabbat Triennial year 3', 'Shabbat afternoon (Nitzavim)', 'Weekday'], ['Haftarah readings (Ki Tavo)', 'Haftarah']],
  around: DEVARIM_ROWS, at: 6 };
// b186-6-picker.png: Ki Tissa to B'har+B'chukotai 2026 (the Sh'mot, Vayikra and B'midbar book headers left out)
const TZAV: Row = { iso: '2026-03-28', label: 'Tzav', cycle: 0,
  shown: [['Torah readings (Tzav)', 'Shabbat', "Shabbat afternoon (Sh'mini)", 'Weekday'], ['Haftarah readings (Tzav)', 'Haftarah: Shabbat HaGadol']],
  around: ['Ki Tissa 7-Mar-2026', "Vayakhel+P'kudei 14-Mar-2026", 'Rosh Chodesh Nisan 19-Mar-2026', 'Vayikra 21-Mar-2026', 'Tzav 28-Mar-2026',
    'Pesach 2-Apr-2026 > 9-Apr-2026', "Sh'mini 11-Apr-2026", 'Rosh Chodesh Iyyar 17-Apr-2026/18-Apr-2026', "Tazria+M'tzora 18-Apr-2026",
    "Acharei+K'doshim 25-Apr-2026", 'Emor 2-May-2026', "B'har+B'chukotai 9-May-2026"], at: 4 };
const ROWS = [TRUMAH, NITZAVIM, KITAVO, TZAV];

/** A line to sing instead: of the same row on another cycle, or of another row. */
type Other = { text: string; cycle?: Cycle; iso?: string; label?: string };
type Case = { k: string; f: string; bytes: number; last: number; ends: number; sha: string; tabs: string[]; labels: string[]; top: string[];
  /** a catalogue item: its row and line, its Details pane, and neighbour lines that sing another string (red) */
  row?: Row; text?: string; details?: string[]; neighbours?: Other[];
  /** a custom item: its Rishon range (book, chapter, verse to chapter, verse), and ranges a verse longer or shorter (red) */
  range?: [string, number, number, number, number]; others?: string[] };
const SEVEN = ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir'];
const RULE = '---------------------';
const det = (head: string, ranges: string[]) =>
  [...head.split('\n'), 'Torah', RULE, ...ranges.map((r, i) => `${['Kohen', 'Levi', 'Shlishi', 'Revii', 'Chamishi', 'Shishi', 'Shvii', 'Maftir'][i]}: ${r}`)];
const tabs = (rs: string[]) => rs.map((r, i) => `${['KOHEN', 'LEVI', 'SHLISHI', 'REVII', 'CHAMISHI', 'SHISHI', 'SHVII', 'MAFTIR'][i]}=${r}`);
const BOOK: Record<string, string> = { GEN: 'Gen', EXO: 'Exo', LEV: 'Lev', NUM: 'Num', DEU: 'Deu' };
const top = (rs: string[]) => rs.map((r) => { const [a, b] = r.slice(3).split('-'); return `${BOOK[r.slice(0, 3)]}. ${a}-${b}`; });
const TRUMAH_R = ['EXO25:1-25:16', 'EXO25:17-25:30', 'EXO25:31-26:14', 'EXO26:15-26:30', 'EXO26:31-26:37', 'EXO27:1-27:8', 'EXO27:9-27:19', 'EXO27:17-27:19'];
const NITZAVIM_R = ['DEU29:9-29:28', 'DEU30:1-30:6', 'DEU30:7-30:14', 'DEU30:15-31:6', 'DEU31:7-31:13', 'DEU31:14-31:19', 'DEU31:20-31:30', 'DEU31:28-31:30'];
const KITAVO_R = ['DEU27:11-28:3', 'DEU28:4-28:6', 'DEU28:7-28:11', 'DEU28:12-28:14', 'DEU28:15-28:69', 'DEU29:1-29:5', 'DEU29:6-29:8', 'DEU29:6-29:8'];
const TZAV_R = ['LEV6:1-6:11', 'LEV6:12-7:10', 'LEV7:11-7:38', 'LEV8:1-8:13', 'LEV8:14-8:21', 'LEV8:22-8:29', 'LEV8:30-8:36', 'LEV8:33-8:36'];
const CASES: Case[] = [
  { k: '1-trumah-shlishi-2531', f: 'b186-1-trumah-shlishi-2531-cm.txt', bytes: 204665, last: 5272, ends: 99,
    sha: '5eb2631ee2527ccf8655eba0471979817e0170705760c58c87adc28c7e16702b', tabs: tabs(TRUMAH_R), labels: SEVEN, top: top(TRUMAH_R),
    row: TRUMAH, text: 'Shabbat: Shlishi at Exodus 25:31', details: det("T'rumah: Shabbat: Shlishi at Exodus 25:31", TRUMAH_R),
    neighbours: [{ text: 'Shabbat: Shlishi at Exodus 26:1' }, { text: "Shabbat afternoon (T'tazaveh)" }, { text: 'Weekday' },
      { text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat Triennial year 3', cycle: 3 },
      { text: 'Shabbat Shekalim', iso: '2026-02-14', label: 'Mishpatim' }, { text: "Shabbat afternoon (T'rumah)", iso: '2026-02-14', label: 'Mishpatim' },
      { text: 'Shabbat Zachor', iso: '2026-02-28', label: "T'tzaveh" }] },
  { k: '2-custom-exo25_30-31', f: 'b186-2-custom-exo25_30-31-cm.txt', bytes: 3854, last: 100, ends: 2,
    sha: 'feb747c8d100058deefed969baf27cce2d45a20314d4ce1081ac57744df16350', tabs: ['KOHEN=EXO25:30-25:31'], labels: ['Rishon'], top: ['Exo. 25:30-25:31'],
    range: ['EXO', 25, 30, 25, 31], others: ['EXO25:30-25:32', 'EXO25:29-25:31', 'EXO25:30-25:30', 'EXO25:31-25:31'] },
  { k: '3-custom-exo27_8-9', f: 'b186-3-custom-exo27_8-9-cm.txt', bytes: 4162, last: 108, ends: 2,
    sha: '05b98819d496f048d23e5cb63050c806ab25692d5d294370ce3457a90f492bbc', tabs: ['KOHEN=EXO27:8-27:9'], labels: ['Rishon'], top: ['Exo. 27:8-27:9'],
    range: ['EXO', 27, 8, 27, 9], others: ['EXO27:8-27:10', 'EXO27:7-27:9', 'EXO27:8-27:8', 'EXO27:9-27:9'] },
  { k: '4-nitzavim-vayeilech', f: 'b186-4-nitzavim-vayeilech-cm.txt', bytes: 213453, last: 5507, ends: 73,
    sha: 'bbfd5d0ef4d79b5ad4ed9b1d1155a7729c886e3ab761ca179cfefaf04c994f64', tabs: tabs(NITZAVIM_R), labels: SEVEN, top: top(NITZAVIM_R),
    row: NITZAVIM, text: 'Shabbat', details: det('Nitzavim+Vayeilech: Shabbat', NITZAVIM_R),
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat Triennial year 3', cycle: 3 },
      { text: "Shabbat afternoon - Ashkenazim (Ha'azinu)" }, { text: 'Weekday' },
      { text: 'Shabbat', iso: '2026-08-29', label: 'Ki Tavo' }, { text: 'Shabbat', iso: '2026-09-19', label: "Ha'azinu" }] },
  { k: '5-ki-tavo-triennial-3', f: 'b186-5-ki-tavo-triennial-3-cm.txt', bytes: 214574, last: 5509, ends: 96,
    sha: '65c6c44df607c781a65f5659156727eaa12f8c32784fb73160c4b19530a87dd5', tabs: tabs(KITAVO_R), labels: SEVEN, top: top(KITAVO_R),
    row: KITAVO, text: 'Shabbat Triennial year 3', details: det('Ki Tavo: Shabbat Triennial year 3', KITAVO_R),
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat afternoon (Nitzavim)' }, { text: 'Weekday' },
      { text: 'Shabbat Triennial year 3', iso: '2026-08-22', label: 'Ki Teitzei' }, { text: 'Shabbat Triennial year 3', iso: '2026-09-05', label: 'Nitzavim+Vayeilech' }] },
  { k: '6-tzav', f: 'b186-6-tzav-cm.txt', bytes: 226389, last: 5789, ends: 101,
    sha: '58e30503ba293182a0e554ca3f2f4a73d948e286bb1eb39eb91fc9514348cb0e', tabs: tabs(TZAV_R), labels: SEVEN, top: top(TZAV_R),
    row: TZAV, text: 'Shabbat', details: det('Tzav: Shabbat', TZAV_R),
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat Triennial year 3', cycle: 3 },
      { text: "Shabbat afternoon (Sh'mini)" }, { text: 'Weekday' },
      { text: 'Shabbat', iso: '2026-03-21', label: 'Vayikra' }, { text: 'Shabbat', iso: '2026-04-11', label: "Sh'mini" }] },
];
/** neighbour lines that are reference goldens themselves: ours sings each byte for byte in Common Melody (a second, independent anchor) */
const GOLDEN_NEIGHBOURS: [string, Other, string][] = [
  ['1-trumah-shlishi-2531', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b156-3-trumah-triennial-1-cm.txt'],
  ['1-trumah-shlishi-2531', { text: 'Shabbat Triennial year 2', cycle: 2 }, 'b154-3-trumah-triennial-2-cm.txt'],
  ['1-trumah-shlishi-2531', { text: 'Shabbat Triennial year 3', cycle: 3 }, 'b148-5-trumah-triennial-3-cm.txt'],
  ['1-trumah-shlishi-2531', { text: "Shabbat afternoon (T'tazaveh)" }, 'b82-2-trumah-pm.txt'],
  ['1-trumah-shlishi-2531', { text: "Shabbat afternoon (T'rumah)", iso: '2026-02-14', label: 'Mishpatim' }, 'b133-5-mishpatim-afternoon-trumah-cm.txt'],
  ['4-nitzavim-vayeilech', { text: 'Shabbat Triennial year 3', cycle: 3 }, 'b160-2-nitzavim-vayeilech-triennial-3-cm.txt'],
  ['5-ki-tavo-triennial-3', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b162-3-ki-tavo-triennial-1-cm.txt'],
  ['5-ki-tavo-triennial-3', { text: 'Shabbat Triennial year 2', cycle: 2 }, 'b167-3-ki-tavo-triennial-2-cm.txt'],
  ['5-ki-tavo-triennial-3', { text: 'Shabbat Triennial year 3', iso: '2026-08-22', label: 'Ki Teitzei' }, 'b104-2-kiteitzei-tri3.txt'],
  ['5-ki-tavo-triennial-3', { text: 'Shabbat Triennial year 3', iso: '2026-09-05', label: 'Nitzavim+Vayeilech' }, 'b160-2-nitzavim-vayeilech-triennial-3-cm.txt'],
  ['6-tzav', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b153-1-tzav-triennial-1-cm.txt'],
  ['6-tzav', { text: 'Shabbat Triennial year 2', cycle: 2 }, 'b151-2-tzav-triennial-2-cm.txt'],
  ['6-tzav', { text: 'Shabbat Triennial year 3', cycle: 3 }, 'b166-5-tzav-triennial-3-cm.txt'],
  ['6-tzav', { text: "Shabbat afternoon (Sh'mini)" }, 'b75-3-tzav-pm.txt'],
];
/** the captured lines (or the same row's Annual line) as reference goldens in another melody: ours sings each byte for byte there */
const STYLE_GOLDENS: [string, Other, string, string][] = [
  ['1-trumah-shlishi-2531', { text: 'Shabbat: Shlishi at Exodus 25:31' }, IDELSOHN, 'b77-1-trumah-shlishi2531.txt'],
  ['4-nitzavim-vayeilech', { text: 'Shabbat' }, IDELSOHN, 'b71-3-nitzavim-vayeilech.txt'],
  ['5-ki-tavo-triennial-3', { text: 'Shabbat', cycle: 0 }, YERUSHALMI, 'b120-2-kitavo-shabbat.txt'],
  ['6-tzav', { text: 'Shabbat' }, IDELSOHN, 'b95-3-tzav-shabbat.txt'],
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const rangeOf = (c: Case) => slotText(...c.range!);
const optOf = (c: Case) => (c.range ? custom(rangeOf(c)) : line(c.row!.iso, c.row!.label, c.text!, c.row!.cycle));
const otherOf = (c: Case, n: Other) => line(n.iso ?? c.row!.iso, n.label ?? c.row!.label, n.text, n.cycle ?? c.row!.cycle);
const rangeOn = (day: string, o = 0) => pickerRange(absFromIso(day), o, 'diaspora');
const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const rowsIn = (day: string) => { const r = rangeOn(day); return pickerRows(r.from, r.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`); };
const groupsOf = (row: Row) => rowOf(row.iso, row.label, row.cycle).groups.map((g) => [g.title, ...g.items.map((i) => i.label)]);
const linesOn = (row: Row, cy: Cycle) => rowOf(row.iso, row.label, cy).groups[0].items.map((i) => i.label);

describe('b186: phase 2, six readings whole in Common Melody (three Annual, one Triennial year 3, two custom ranges)', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k} opens the tabs its ${c.row ? 'Details and ' : ''}tab row show${c.row ? ', from a row whose groups list the lines its picker shot shows' : ''}`, () => {
      if (c.row) expect(groupsOf(c.row)).toEqual(c.row.shown);
      const o = optOf(c);
      expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).toEqual(c.tabs);
      expect(tabParts(o).map((t) => t.label)).toEqual(c.labels);
      expect(tabParts(o).map((t) => tabLabel(t.range))).toEqual(c.top);
      if (c.row) {
        const { reading, it: item } = itemOf(c.row.iso, c.row.label, c.text!, c.row.cycle);
        expect(detailsText(reading, item).split('\n')).toEqual(c.details);
      }
      expect(styleOf(o).name.trim()).toBe(CM);
      expect(typeLabel(styleType(o.type)), c.k).toBe('Torah');
      // What you hear (b186-*-style.png): one melody box
      expect(melodyRowTypes(o), c.k).toEqual({ melody: 'Torah', aux: null });
      expect(auxType(o), c.k).toBeNull();
    });
    it(`BYTE GATE: ${c.k}`, () => {
      const o = play(optOf(c)), g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
  }
  it('positive control: the six goldens are six different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('the custom dialogs (b186-2-dialog.png, b186-3-dialog.png): type Torah, the eight slots, Rishon set by Edit and nothing else; opened as "Customized reading"', () => {
    expect(CUSTOM_TYPES.map((t) => t.label)).toEqual(['Torah', 'Haftarah', 'Megillah', 'High Holidays Torah']);
    expect(customType('torah').slots.map((s) => s.label)).toEqual(['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', 'Shvii', 'Maftir']);
    expect(CASES.filter((c) => c.range).map((c) => rangeOf(c))).toEqual(['EXO25:30-25:31', 'EXO27:8-27:9']);
    for (const c of CASES.filter((x) => x.range)) {
      expect(rangeProblem(db, 'torah', rangeOf(c)), c.k).toBeNull();
      expect(openedName({ name: '', type: 'torah', slots: { KOHEN: rangeOf(c) } }).name, c.k).toBe(UNSAVED_TITLE);
    }
    expect(UNSAVED_TITLE).toBe('Customized reading');
  });
  it('the range and rows each pick was made in, on capture day 2026-12-18 (pinned, not the clock)', () => {
    expect(lab(rangeOn(DAY))).toBe(RANGE0);
    const rs = rowsIn(DAY);
    for (const row of ROWS) {
      const i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} ${row.iso}`).toEqual(row.around);
    }
    // red: the neighbouring offsets are other ranges; the day before shows another default range
    for (const other of [-1, 1]) expect(lab(rangeOn(DAY, other)), `offset ${other}`).not.toBe(RANGE0);
    expect(lab(rangeOn('2026-12-17'))).toBe('27-Nov.-2025..6-Jan.-2028');
  });
  it("the cycle dropdown: item 5's line exists only with year 3; the Annual items' lines only on Annual", () => {
    for (const c of CASES.filter((x) => x.row)) {
      expect(linesOn(c.row!, c.row!.cycle)).toContain(c.text);
      for (const cy of ([0, 1, 2, 3] as const).filter((x) => x !== c.row!.cycle)) expect(linesOn(c.row!, cy), `${c.k} cycle ${cy}`).not.toContain(c.text);
    }
  });
  it('pinned equal: neighbour lines that are door goldens (b156-3, b154-3, b148-5, b82-2, b133-5, b160-2, b162-3, b167-3, b104-2, b153-1, b151-2, b166-5, b75-3) are sung byte for byte', () => {
    for (const [k, n, g] of GOLDEN_NEIGHBOURS) {
      const c = caseOf(k);
      expect(c.neighbours, k).toContainEqual(n);
      expect(report(play(otherOf(c, n)), golden(g)), `${k} vs ${g}`).toBe('byte-identical');
    }
  });
  it('pinned equal: these lines in another melody (b77-1, b71-3, b95-3 in Idelsohn; b120-2 in Yerushalmi) are sung byte for byte; and none is a new golden', () => {
    const news = new Set(CASES.map((c) => golden(c.f)));
    for (const [k, n, name, g] of STYLE_GOLDENS) {
      const c = caseOf(k), o = otherOf(c, n), s = styleOf(o, name);
      expect(s.name.trim(), k).toBe(name);
      const call = play(o, s);
      expect(report(call, golden(g)), `${k} vs ${g}`).toBe('byte-identical');
      expect(news.has(call), `${k} ${name}`).toBe(false);
    }
  });
  it('red: a golden against another melody, a neighbour line (another cycle year or Annual, the other lines of the row, the row before or after) or a custom range a verse longer or shorter is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), g = golden(c.f);
      for (const other of [SPIRO, BINDER]) {
        const s = styleOf(o, other);
        expect(s.name.trim(), c.k).toBe(other);
        expect(play(o, s) === g, `${c.k} in ${other}`).toBe(false);
      }
      const ns = c.range ? c.others!.map((r) => custom(r)) : c.neighbours!.map((n) => otherOf(c, n));
      expect(ns.length, c.k).toBeGreaterThanOrEqual(3);
      for (const [j, n] of ns.entries()) expect(play(n) === g, `${c.k} vs ${c.others?.[j] ?? JSON.stringify(c.neighbours![j])}`).toBe(false);
    }
    // the gate's own comparison goes red on a one-byte change, for every golden
    for (const c of CASES) {
      const call = play(optOf(c)), g = golden(c.f), at = Math.min(2000, call.length >> 1);
      const flipped = call.slice(0, at) + (call[at] === 'A' ? 'B' : 'A') + call.slice(at + 1);
      expect(report(call, g), c.k).toBe('byte-identical');
      expect(report(flipped, g), c.k).not.toBe('byte-identical');
    }
  });
}, 600000);
