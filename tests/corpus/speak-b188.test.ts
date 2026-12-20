// THE b188 GATE (reference batch 188, reference #53605, 2026-12-19: tt-handoff/shots/b188/README.txt, SHA256SUMS verified (34 files);
// copies in tests/fixtures/golden/b188-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in
// "Ashkenazic - Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is
// Verified in Common Melody too. TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab
// ticked, toolbar Play from the first tab's w1 to the end, one speak call each. All readings, Diaspora, the default range
// 29-Nov.-2025..8-Jan.-2028 (range-ref-default-19dec.png; range-b188-N.png pixel-identical before each pick). CAPTURE DAY
// 2026-12-19 (02:45-05:37 UTC; pinned, not the clock). Each item is opened from the picker row and line *-picker.png shows
// (rowOptions, Details = our tabs, *-top.png = the tab row). Item 2's row is four weeks into the range (Vayeitzei
// 29-Nov-2025 is its first row): pinned in range on the capture day, out of it four weeks later.
//   1  Tol'dot 14-Nov-2026 (Annual) "Shabbat" (Gen 25:19-28:9, Maftir 28:7-9)            234,383 B  marks 0..6017
//   2  Vayigash 27-Dec-2025 (Annual) "Shabbat" (Gen 44:18-47:27, Maftir 47:25-27)        239,933 B  marks 0..6147
//   3  Shoftim 15-Aug-2026 (Annual) "Shabbat" (Deu 16:18-21:9, Maftir 21:7-9)            247,686 B  marks 0..6378
//   4  Ki Teitzei 22-Aug-2026 (Annual) "Shabbat" (Deu 21:10-25:19, Maftir 25:17-19)      256,504 B  marks 0..6607
// Results: docs/OBSERVED.md "reference batches 187 and 188".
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
const CM = 'Ashkenazic - Common Melody', SPIRO = 'Ashkenazic - Spiro', BINDER = 'Ashkenazic - Binder',
  IDELSOHN = 'Sephardic - Moroccan - (Idelsohn)', KREINCES = 'Ashkenazic - Kreinces';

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

/** CAPTURE DAY (pinned, not the clock) and its default range (range-ref-default-19dec.png) */
const DAY = '2026-12-19';
const RANGE0 = '29-Nov.-2025..8-Jan.-2028';
/** A picker shot: the row and its cycle, its lines (`shown`), and the left list's rows (`around`, the row at `at`; book
 *  headers left out). */
type Row = { iso: string; label: string; cycle: Cycle; shown: string[][]; around: string[]; at: number };
/** A line to sing instead: of the same row on another cycle, or of another row. */
type Other = { text: string; cycle?: Cycle; iso?: string; label?: string };
type Case = { k: string; f: string; bytes: number; last: number; ends: number; sha: string; tabs: string[]; labels: string[]; top: string[];
  row: Row; text: string; details: string[]; neighbours: Other[] };
const SEVEN = ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir'];
const RULE = '---------------------';
const det = (head: string, ranges: string[]) =>
  [...head.split('\n'), 'Torah', RULE, ...ranges.map((r, i) => `${['Kohen', 'Levi', 'Shlishi', 'Revii', 'Chamishi', 'Shishi', 'Shvii', 'Maftir'][i]}: ${r}`)];
const tabs = (rs: string[]) => rs.map((r, i) => `${['KOHEN', 'LEVI', 'SHLISHI', 'REVII', 'CHAMISHI', 'SHISHI', 'SHVII', 'MAFTIR'][i]}=${r}`);
const BOOK: Record<string, string> = { GEN: 'Gen', EXO: 'Exo', LEV: 'Lev', NUM: 'Num', DEU: 'Deu' };
const top = (rs: string[]) => rs.map((r) => { const [a, b] = r.slice(3).split('-'); return `${BOOK[r.slice(0, 3)]}. ${a}-${b}`; });
/** an Annual "Shabbat" item: the row's eight tabs, its Details, the other cycle years and the row's other lines as neighbours */
const shabbat = (k: string, f: string, row: Row, rs: string[], name: string, size: [number, number, number, string], more: Other[]): Case => ({
  k, f, bytes: size[0], last: size[1], ends: size[2], sha: size[3], tabs: tabs(rs), labels: SEVEN, top: top(rs), row, text: 'Shabbat',
  details: det(`${name}: Shabbat`, rs),
  neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat Triennial year 3', cycle: 3 },
    ...row.shown[0].slice(2).map((text) => ({ text })), ...more] });
const TITLE = "b188: phase 2, four Annual readings whole in Common Melody (Tol'dot 2026, Vayigash 2025, Shoftim 2026, Ki Teitzei 2026)";
// b188-1-picker.png: B'reisheet 2026 to Mikeitz 2026 (the B'reisheet book header left out)
const TOLDOT: Row = { iso: '2026-11-14', label: "Tol'dot", cycle: 0,
  shown: [["Torah readings (Tol'dot)", 'Shabbat', 'Shabbat afternoon (Vayeitzei)', 'Weekday'], ["Haftarah readings (Tol'dot)", 'Haftarah']],
  around: ["B'reisheet 10-Oct-2026", 'Rosh Chodesh Heshvan 11-Oct-2026/12-Oct-2026', 'Noach 17-Oct-2026', "Lech L'cha 24-Oct-2026", 'Vayeira 31-Oct-2026',
    'Chayei Sarah 7-Nov-2026', 'Rosh Chodesh Kislev 10-Nov-2026/11-Nov-2026', "Tol'dot 14-Nov-2026", 'Vayeitzei 21-Nov-2026', 'Vayishlach 28-Nov-2026',
    'Vayeishev 5-Dec-2026', 'Chanukah 5-Dec-2026 > 12-Dec-2026', 'Rosh Chodesh Tevet 10-Dec-2026/11-Dec-2026', 'Mikeitz 12-Dec-2026'], at: 7 };
// b188-2-picker.png: the range's first rows, Vayeitzei 2025 to B'shalach 2026 (the Sh'mot book header left out)
const VAYIGASH: Row = { iso: '2025-12-27', label: 'Vayigash', cycle: 0,
  shown: [['Torah readings (Vayigash)', 'Shabbat', 'Shabbat afternoon (Vaychi)', 'Weekday'], ['Haftarah readings (Vayigash)', 'Haftarah']],
  around: ['Vayeitzei 29-Nov-2025', 'Vayishlach 6-Dec-2025', 'Vayeishev 13-Dec-2025', 'Chanukah 15-Dec-2025 > 22-Dec-2025', 'Mikeitz 20-Dec-2025',
    'Vayigash 27-Dec-2025', 'Fast of Tevet 30-Dec-2025', 'Vaychi 3-Jan-2026', "Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026",
    'Rosh Chodesh Shevat 19-Jan-2026', 'Bo 24-Jan-2026', "B'shalach 31-Jan-2026"], at: 5 };
// b188-3-picker.png and b188-4-picker.png: Va'etchanan to Sukkot 2026 (the D'varim book header left out)
const DEVARIM_ROWS = ["Va'etchanan 25-Jul-2026", 'Eikev 1-Aug-2026', "R'eh 8-Aug-2026", 'Rosh Chodesh Elul 13-Aug-2026/14-Aug-2026', 'Shoftim 15-Aug-2026',
  'Ki Teitzei 22-Aug-2026', 'Ki Tavo 29-Aug-2026', 'Nitzavim+Vayeilech 5-Sep-2026', 'Rosh Hashanah 12-Sep-2026/13-Sep-2026', 'Fast of Gedalia 14-Sep-2026',
  "Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026', "V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026", 'Sukkot 26-Sep-2026 > 1-Oct-2026'];
const SHOFTIM: Row = { iso: '2026-08-15', label: 'Shoftim', cycle: 0,
  shown: [['Torah readings (Shoftim)', 'Shabbat', 'Shabbat afternoon (Ki Teitzei)', 'Weekday'], ['Haftarah readings (Shoftim)', 'Haftarah']],
  around: DEVARIM_ROWS, at: 4 };
const KITEITZEI: Row = { iso: '2026-08-22', label: 'Ki Teitzei', cycle: 0,
  shown: [['Torah readings (Ki Teitzei)', 'Shabbat', 'Shabbat afternoon (Ki Tavo)', 'Weekday'],
    ['Haftarah readings (Ki Teitzei)', 'Haftarah', "Haftarah for 14th of Elul (with R'eh Haftarah - some congregations)"]],
  around: DEVARIM_ROWS, at: 5 };
const ROWS = [TOLDOT, VAYIGASH, SHOFTIM, KITEITZEI];
/** item 2: Vayigash 27-Dec-2025 is in the capture day's range, whose first row is Vayeitzei 29-Nov-2025; red: on 2027-01-17 the
 *  default range starts 28-Dec.-2025 and the row is gone (on 2027-01-16 it is still the range's first day but one) */
const RANGE_EXTRA = (rs: string[]) => {
  expect(rs[0]).toBe('Vayeitzei 29-Nov-2025');
  expect(rs.indexOf('Vayigash 27-Dec-2025')).toBe(5);
  expect(rowsIn('2027-01-16')).toContain('Vayigash 27-Dec-2025');
  expect(lab(rangeOn('2027-01-17')).startsWith('28-Dec.-2025..')).toBe(true);
  expect(rowsIn('2027-01-17')).not.toContain('Vayigash 27-Dec-2025');
};

const TOLDOT_R = ['GEN25:19-26:5', 'GEN26:6-26:12', 'GEN26:13-26:22', 'GEN26:23-26:29', 'GEN26:30-27:27', 'GEN27:28-28:4', 'GEN28:5-28:9', 'GEN28:7-28:9'];
const VAYIGASH_R = ['GEN44:18-44:30', 'GEN44:31-45:7', 'GEN45:8-45:18', 'GEN45:19-45:27', 'GEN45:28-46:27', 'GEN46:28-47:10', 'GEN47:11-47:27', 'GEN47:25-47:27'];
const SHOFTIM_R = ['DEU16:18-17:13', 'DEU17:14-17:20', 'DEU18:1-18:5', 'DEU18:6-18:13', 'DEU18:14-19:13', 'DEU19:14-20:9', 'DEU20:10-21:9', 'DEU21:7-21:9'];
const KITEITZEI_R = ['DEU21:10-21:21', 'DEU21:22-22:7', 'DEU22:8-23:7', 'DEU23:8-23:24', 'DEU23:25-24:4', 'DEU24:5-24:13', 'DEU24:14-25:19', 'DEU25:17-25:19'];
const CASES: Case[] = [
  shabbat('1-toldot', 'b188-1-toldot-cm.txt', TOLDOT, TOLDOT_R, "Tol'dot",
    [234383, 6017, 109, '08ab92cedfc0c3172a264e6dec4f2f2fcacfa1cc5f002659a4fe46323bc10280'],
    [{ text: 'Shabbat', iso: '2026-11-07', label: 'Chayei Sarah' }, { text: 'Shabbat', iso: '2026-11-21', label: 'Vayeitzei' }]),
  shabbat('2-vayigash', 'b188-2-vayigash-cm.txt', VAYIGASH, VAYIGASH_R, 'Vayigash',
    [239933, 6147, 109, '4ccfdc46ba311d2d4669f95a5f14c78d13039eeaa6b312984660358b0a3cdb99'],
    [{ text: "Shabbat Mikeitz+Rosh Chodesh (Shvi'i:Rosh Chodesh) Day 6", iso: '2025-12-20', label: 'Mikeitz' }, { text: 'Shabbat', iso: '2026-01-03', label: 'Vaychi' }]),
  shabbat('3-shoftim', 'b188-3-shoftim-cm.txt', SHOFTIM, SHOFTIM_R, 'Shoftim',
    [247686, 6378, 100, 'fd6f6de9f058ddbaf347edd8f27f3cc7c8c65431f680c63971c4ef4e1a4fbfde'],
    [{ text: 'Shabbat', iso: '2026-08-08', label: "R'eh" }, { text: 'Shabbat', iso: '2026-08-22', label: 'Ki Teitzei' }]),
  shabbat('4-ki-teitzei', 'b188-4-ki-teitzei-cm.txt', KITEITZEI, KITEITZEI_R, 'Ki Teitzei',
    [256504, 6607, 113, 'd95da1219a43b6742eed6976ebf05f637a65379cfb06aee298376aab2fab9a65'],
    [{ text: 'Shabbat', iso: '2026-08-15', label: 'Shoftim' }, { text: 'Shabbat', iso: '2026-08-29', label: 'Ki Tavo' }]),
];
/** neighbour lines that are reference goldens themselves: ours sings each byte for byte in Common Melody (a second, independent anchor) */
const GOLDEN_NEIGHBOURS: [string, Other, string][] = [
  ['1-toldot', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b163-2-toldot-triennial-1-cm.txt'],
  ['1-toldot', { text: 'Shabbat Triennial year 2', cycle: 2 }, 'b162-2-toldot-triennial-2-cm.txt'],
  ['1-toldot', { text: 'Shabbat Triennial year 3', cycle: 3 }, 'b152-2-toldot-triennial-3-cm.txt'],
  ['1-toldot', { text: 'Shabbat afternoon (Vayeitzei)' }, 'b134-5-toldot-afternoon-vayeitzei-cm.txt'],
  ['1-toldot', { text: 'Shabbat', iso: '2026-11-07', label: 'Chayei Sarah' }, 'b187-1-chayei-sarah-cm.txt'],
  ['2-vayigash', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b170-3-vayigash-triennial-1-cm.txt'],
  ['2-vayigash', { text: 'Shabbat Triennial year 2', cycle: 2 }, 'b148-3-vayigash-triennial-2-cm.txt'],
  ['2-vayigash', { text: 'Shabbat Triennial year 3', cycle: 3 }, 'b164-3-vayigash-triennial-3-cm.txt'],
  ['2-vayigash', { text: 'Shabbat afternoon (Vaychi)' }, 'b81-1-vayigash-pm.txt'],
  ['3-shoftim', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b160-3-shoftim-triennial-1-cm.txt'],
  ['3-shoftim', { text: 'Shabbat Triennial year 2', cycle: 2 }, 'b154-2-shoftim-triennial-2-cm.txt'],
  ['3-shoftim', { text: 'Shabbat Triennial year 3', cycle: 3 }, 'b165-3-shoftim-triennial-3-cm.txt'],
  ['3-shoftim', { text: 'Shabbat afternoon (Ki Teitzei)' }, 'b79-8-shoftim-pm.txt'],
  ['3-shoftim', { text: 'Shabbat', iso: '2026-08-22', label: 'Ki Teitzei' }, 'b188-4-ki-teitzei-cm.txt'],
  ['4-ki-teitzei', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b178-2-ki-teitzei-triennial-1-cm.txt'],
  ['4-ki-teitzei', { text: 'Shabbat Triennial year 2', cycle: 2 }, 'b153-3-ki-teitzei-triennial-2-cm.txt'],
  ['4-ki-teitzei', { text: 'Shabbat Triennial year 3', cycle: 3 }, 'b104-2-kiteitzei-tri3.txt'],
  ['4-ki-teitzei', { text: 'Shabbat afternoon (Ki Tavo)' }, 'b137-10-ki-teitzei-afternoon-kitavo-cm.txt'],
  ['4-ki-teitzei', { text: 'Shabbat', iso: '2026-08-15', label: 'Shoftim' }, 'b188-3-shoftim-cm.txt'],
];
/** the captured lines as reference goldens in another melody: ours sings each byte for byte there */
const STYLE_GOLDENS: [string, Other, string, string][] = [
  ['1-toldot', { text: 'Shabbat', iso: '2025-11-22' }, IDELSOHN, 'b97-1-toldot-shabbat.txt'],
  ['2-vayigash', { text: 'Shabbat' }, IDELSOHN, 'b98-1-vayigash-moroccan.txt'],
  ['3-shoftim', { text: 'Shabbat' }, IDELSOHN, 'b99-2-shoftim-shabbat.txt'],
  ['4-ki-teitzei', { text: 'Shabbat' }, KREINCES, 'b122-3-ki-teitzei-shabbat.txt'],
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => line(c.row.iso, c.row.label, c.text, c.row.cycle);
const otherOf = (c: Case, n: Other) => line(n.iso ?? c.row.iso, n.label ?? c.row.label, n.text, n.cycle ?? c.row.cycle);
const rangeOn = (day: string, o = 0) => pickerRange(absFromIso(day), o, 'diaspora');
const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const rowsIn = (day: string) => { const r = rangeOn(day); return pickerRows(r.from, r.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`); };
const groupsOf = (row: Row) => rowOf(row.iso, row.label, row.cycle).groups.map((g) => [g.title, ...g.items.map((i) => i.label)]);
const linesOn = (row: Row, cy: Cycle) => rowOf(row.iso, row.label, cy).groups[0].items.map((i) => i.label);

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
      const { reading, it: item } = itemOf(c.row.iso, c.row.label, c.text, c.row.cycle);
      expect(detailsText(reading, item).split('\n')).toEqual(c.details);
      expect(styleOf(o).name.trim()).toBe(CM);
      expect(typeLabel(styleType(o.type)), c.k).toBe('Torah');
      // What you hear (*-style.png): one melody box
      expect(melodyRowTypes(o), c.k).toEqual({ melody: 'Torah', aux: null });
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
    const mine = new Set(CASES.map((c) => c.f)), olds = new Set(CASES.map((c) => c.bytes));
    for (const f of fs.readdirSync(evidenceDir).filter((x) => x.endsWith('.txt') && !mine.has(x))) {
      if (!olds.has(fs.statSync(path.join(evidenceDir, f)).size)) continue;
      const g = golden(f);
      for (const c of CASES) expect(g === golden(c.f), `${c.f} vs ${f}`).toBe(false);
    }
  });
  it(`the range and rows each pick was made in, on capture day ${DAY} (pinned, not the clock)`, () => {
    expect(lab(rangeOn(DAY))).toBe(RANGE0);
    const rs = rowsIn(DAY);
    for (const row of ROWS) {
      const i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} ${row.iso}`).toEqual(row.around);
    }
    // red: the neighbouring offsets are other ranges; the day before shows another default range
    for (const other of [-1, 1]) expect(lab(rangeOn(DAY, other)), `offset ${other}`).not.toBe(RANGE0);
    expect(lab(rangeOn('2026-12-18'))).toBe('28-Nov.-2025..7-Jan.-2028');
    RANGE_EXTRA(rs);
  });
  it('the cycle dropdown: each line "Shabbat" is on Annual only; each Triennial line only on its own cycle year', () => {
    for (const c of CASES) {
      expect(linesOn(c.row, c.row.cycle)).toContain(c.text);
      for (const cy of ([0, 1, 2, 3] as const).filter((x) => x !== c.row.cycle)) expect(linesOn(c.row, cy), `${c.k} cycle ${cy}`).not.toContain(c.text);
      for (const cy of [1, 2, 3] as const) {
        const t = `Shabbat Triennial year ${cy}`;
        for (const other of ([0, 1, 2, 3] as const)) expect(linesOn(c.row, other).includes(t), `${c.k} ${t} on cycle ${other}`).toBe(other === cy);
      }
    }
  });
  it(`pinned equal: neighbour lines that are door goldens (${GOLDEN_NEIGHBOURS.map((x) => x[2].split('-').slice(0, 2).join('-')).join(', ')}) are sung byte for byte`, () => {
    for (const [k, n, g] of GOLDEN_NEIGHBOURS) {
      const c = caseOf(k);
      expect(c.neighbours, k).toContainEqual(n);
      expect(report(play(otherOf(c, n)), golden(g)), `${k} vs ${g}`).toBe('byte-identical');
    }
  });
  it(`pinned equal: these lines in another melody (${STYLE_GOLDENS.map((x) => x[3].split('-').slice(0, 2).join('-')).join(', ')}) are sung byte for byte; and none is a new golden`, () => {
    const news = new Set(CASES.map((c) => golden(c.f)));
    for (const [k, n, name, g] of STYLE_GOLDENS) {
      const c = caseOf(k), o = otherOf(c, n), s = styleOf(o, name);
      expect(s.name.trim(), k).toBe(name);
      const call = play(o, s);
      expect(report(call, golden(g)), `${k} vs ${g}`).toBe('byte-identical');
      expect(news.has(call), `${k} ${name}`).toBe(false);
    }
  });
  it('red: a golden against another melody, or a neighbour line (the other cycle years, the other lines of the row, the rows before and after) is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), g = golden(c.f);
      for (const other of [SPIRO, BINDER]) {
        const s = styleOf(o, other);
        expect(s.name.trim(), c.k).toBe(other);
        expect(play(o, s) === g, `${c.k} in ${other}`).toBe(false);
      }
      expect(c.neighbours.length, c.k).toBeGreaterThanOrEqual(7);
      for (const n of c.neighbours) expect(play(otherOf(c, n)) === g, `${c.k} vs ${JSON.stringify(n)}`).toBe(false);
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
