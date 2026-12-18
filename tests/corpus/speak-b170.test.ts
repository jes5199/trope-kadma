// THE b170 GATE (reference batch 170, reference #53475, 2026-12-17: tt-handoff/shots/b170/README.txt, SHA256SUMS verified (30 files);
// copies in tests/fixtures/golden/b170-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in
// "Ashkenazic - Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is
// Verified in Common Melody too. TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab
// ticked, toolbar Play from the first tab's w1 to the end, one speak call each. All readings, Diaspora, items 1-3 in the default
// range 27-Nov.-2025..6-Jan.-2028 (item 4: "- year" twice from a fresh picker, 16-Dec.-2023..24-Jan.-2026; range4.png pixel-equal
// to range-ref-minus2y.png). CAPTURE DAY 2026-12-17 (pinned, not the clock). Triennial items: the row selected first, then the
// cycle dropdown. Each is opened from the picker row and line *-picker.png shows (rowOptions, Details = our tabs, *-top.png =
// the tab row).
//   1  Sh'mini 11-Apr-2026 "Haftarah: Most Ashkenazim" (2Sa 6:1-7:17)                                         94,993 B  marks 0..2429
//   2  Lech L'cha 24-Oct-2026 (Triennial year 2) "Shabbat Triennial year 2" (Gen 14:1-15:21, Shvii and Maftir 15:17-21)
//                                                                                                             100,794 B  marks 0..2588
//   3  Vayigash 27-Dec-2025 (Triennial year 1) "Shabbat Triennial year 1" (Gen 44:18-45:27, Maftir 45:25-27)  100,514 B  marks 0..2597
//   4  K'doshim 11-May-2024 (Triennial year 3, -2 years) "Shabbat Triennial year 3" (Lev 19:23-20:27, Maftir 20:25-27)
//                                                                                                             102,500 B  marks 0..2644
// Results: docs/OBSERVED.md "reference batch 170".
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
const CM = 'Ashkenazic - Common Melody', SPIRO = 'Ashkenazic - Spiro', BINDER = 'Ashkenazic - Binder';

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

const DAY = '2026-12-17';
const RANGE0 = '27-Nov.-2025..6-Jan.-2028', RANGE_M2 = '16-Dec.-2023..24-Jan.-2026';
/** A picker shot: the location and range offset, the row and its cycle, its lines, and the left list's rows (`around`, the
 *  row at `at`; book headers left out). */
type Row = { loc: Locale; offset: number; range: string; iso: string; label: string; cycle: Cycle; shown: string[][]; around: string[]; at: number };
// b170-1-picker.png: Pesach to Sh'lach 2026 (B'midbar's book header left out)
const SHMINI: Row = { loc: 'diaspora', offset: 0, range: RANGE0, iso: '2026-04-11', label: "Sh'mini", cycle: 0,
  shown: [["Torah readings (Sh'mini)", 'Shabbat', 'Shabbat afternoon (Tazria)', 'Weekday'],
    ["Haftarah readings (Sh'mini)", 'Haftarah: Most Ashkenazim', 'Haftarah: Chabad and Sephardim']],
  around: ['Pesach 2-Apr-2026 > 9-Apr-2026', "Sh'mini 11-Apr-2026", 'Rosh Chodesh Iyyar 17-Apr-2026/18-Apr-2026', "Tazria+M'tzora 18-Apr-2026",
    "Acharei+K'doshim 25-Apr-2026", 'Emor 2-May-2026', "B'har+B'chukotai 9-May-2026", "B'midbar 16-May-2026", 'Rosh Chodesh Sivan 17-May-2026',
    'Shavuot 22-May-2026/23-May-2026', 'Nasso 30-May-2026', "B'ha'alotcha 6-Jun-2026", "Sh'lach 13-Jun-2026"], at: 1 };
// b170-2-picker.png: V'zot Hab'rachah to Tol'dot 2026 (B'reisheet's book header left out; the rows b169-3-picker.png showed)
const LECH: Row = { loc: 'diaspora', offset: 0, range: RANGE0, iso: '2026-10-24', label: "Lech L'cha", cycle: 2,
  shown: [["Torah readings (Lech L'cha)", 'Shabbat Triennial year 2', 'Shabbat afternoon (Vayeira)', 'Weekday'], ["Haftarah readings (Lech L'cha)", 'Haftarah']],
  around: ["V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026", 'Sukkot 26-Sep-2026 > 1-Oct-2026', 'Hoshana Rabbah 2-Oct-2026', "Sh'mini Atzeret 3-Oct-2026",
    'Simchat Torah 4-Oct-2026', "B'reisheet 10-Oct-2026", 'Rosh Chodesh Heshvan 11-Oct-2026/12-Oct-2026', 'Noach 17-Oct-2026', "Lech L'cha 24-Oct-2026",
    'Vayeira 31-Oct-2026', 'Chayei Sarah 7-Nov-2026', 'Rosh Chodesh Kislev 10-Nov-2026/11-Nov-2026', "Tol'dot 14-Nov-2026"], at: 8 };
// b170-3-picker.png: Vayeitzei 2025 to B'shalach 2026 (Sh'mot's book header left out)
const VAYIGASH: Row = { loc: 'diaspora', offset: 0, range: RANGE0, iso: '2025-12-27', label: 'Vayigash', cycle: 1,
  shown: [['Torah readings (Vayigash)', 'Shabbat Triennial year 1', 'Shabbat afternoon (Vaychi)', 'Weekday'], ['Haftarah readings (Vayigash)', 'Haftarah']],
  around: ['Vayeitzei 29-Nov-2025', 'Vayishlach 6-Dec-2025', 'Vayeishev 13-Dec-2025', 'Chanukah 15-Dec-2025 > 22-Dec-2025', 'Mikeitz 20-Dec-2025',
    'Vayigash 27-Dec-2025', 'Fast of Tevet 30-Dec-2025', 'Vaychi 3-Jan-2026', "Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026", 'Rosh Chodesh Shevat 19-Jan-2026',
    'Bo 24-Jan-2026', "B'shalach 31-Jan-2026"], at: 5 };
// b170-4-picker.png: -2 years, M'tzora to B'ha'alotcha 2024 (B'midbar's book header left out)
const KDOSHIM: Row = { loc: 'diaspora', offset: -2, range: RANGE_M2, iso: '2024-05-11', label: "K'doshim", cycle: 3,
  shown: [["Torah readings (K'doshim)", 'Shabbat Triennial year 3', 'Shabbat afternoon (Emor)', 'Weekday'],
    ["Haftarah readings (K'doshim)", 'Haftarah: Ashkenazim (EZE22:1-16)', 'Haftarah: Some Ashkenazim (EZE22:1-19)',
      'Haftarah: Sephardim,Chabad,Italian(EZE20:2-20:20)', 'Ashkenazim (when Special Haftarah read for Acharei: AMO9:7-15)']],
  around: ["M'tzora 20-Apr-2024", 'Pesach 23-Apr-2024 > 30-Apr-2024', 'Acharei 4-May-2024', 'Rosh Chodesh Iyyar 8-May-2024/9-May-2024', "K'doshim 11-May-2024",
    'Emor 18-May-2024', "B'har 25-May-2024", "B'chukotai 1-Jun-2024", 'Rosh Chodesh Sivan 7-Jun-2024', "B'midbar 8-Jun-2024", 'Shavuot 12-Jun-2024/13-Jun-2024',
    'Nasso 15-Jun-2024', "B'ha'alotcha 22-Jun-2024"], at: 4 };
const ROWS = [SHMINI, LECH, VAYIGASH, KDOSHIM];

/** A line to sing instead: of the same row on another cycle, or of another row. */
type Other = { text: string; cycle?: Cycle; iso?: string; label?: string };
type Case = { k: string; f: string; bytes: number; last: number; ends: number; sha: string; tabs: string[]; labels: string[]; top: string[];
  details: string[]; type: 'Torah' | 'Haftarah'; row: Row; text: string;
  /** neighbour lines that sing another string (red) */
  neighbours: Other[];
  /** lines of the same row on other cycle years that sing the same string (pinned equal) */
  same?: Other[] };
const SEVEN = ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir'];
const RULE = '---------------------';
const det = (head: string, ranges: string[], names = ['Kohen', 'Levi', 'Shlishi', 'Revii', 'Chamishi', 'Shishi', 'Shvii', 'Maftir']) =>
  [head, 'Torah', RULE, ...ranges.map((r, i) => `${names[i]}: ${r}`)];
const tabs = (rs: string[], keys = ['KOHEN', 'LEVI', 'SHLISHI', 'REVII', 'CHAMISHI', 'SHISHI', 'SHVII', 'MAFTIR']) => rs.map((r, i) => `${keys[i]}=${r}`);
const top = (book: string, rs: string[]) => rs.map((r) => { const [a, b] = r.replace(/^[A-Z0-9]{3}/, '').split('-'); return `${book}. ${a}-${b}`; });
const LECH_R = ['GEN14:1-14:9', 'GEN14:10-14:16', 'GEN14:17-14:20', 'GEN14:21-14:24', 'GEN15:1-15:6', 'GEN15:7-15:16', 'GEN15:17-15:21', 'GEN15:17-15:21'];
const VAYIGASH_R = ['GEN44:18-44:20', 'GEN44:21-44:24', 'GEN44:25-44:30', 'GEN44:31-44:34', 'GEN45:1-45:7', 'GEN45:8-45:18', 'GEN45:19-45:27', 'GEN45:25-45:27'];
const KDOSHIM_R = ['LEV19:23-19:25', 'LEV19:26-19:28', 'LEV19:29-19:32', 'LEV19:33-19:37', 'LEV20:1-20:7', 'LEV20:8-20:22', 'LEV20:23-20:27', 'LEV20:25-20:27'];
const CASES: Case[] = [
  { k: '1-shmini-haftarah-most-ashkenazim', f: 'b170-1-shmini-haftarah-most-ashkenazim-cm.txt', bytes: 94993, last: 2429, ends: 40,
    sha: 'bc5dbe5184c86bf6f6798169f7c3632a8b4d568880b8572239455ae113fa85ea', tabs: ['R1=2SA6:1-7:17'], labels: ['Section 1'], top: ['2Sa. 6:1-7:17'],
    details: ["Sh'mini: Haftarah: Most Ashkenazim", 'Haftarah', RULE, 'Reading section 1: 2SA6:1-7:17'], type: 'Haftarah', row: SHMINI,
    text: 'Haftarah: Most Ashkenazim',
    neighbours: [{ text: 'Haftarah: Chabad and Sephardim' }, { text: 'Haftarah: Pesach Day 8', iso: '2026-04-02', label: 'Pesach' }, { text: 'Haftarah: Shabbat Rosh Chodesh', iso: '2026-04-18', label: "Tazria+M'tzora" }],
    same: [{ text: 'Haftarah: Most Ashkenazim', cycle: 1 }, { text: 'Haftarah: Most Ashkenazim', cycle: 2 }, { text: 'Haftarah: Most Ashkenazim', cycle: 3 }] },
  { k: '2-lech-lcha-triennial-2', f: 'b170-2-lech-lcha-triennial-2-cm.txt', bytes: 100794, last: 2588, ends: 50,
    sha: 'a76b95204a2ce5f503d61a2eb8f4e018cd3ff2fd0f46bf7be6b2d3da0ad383f2', tabs: tabs(LECH_R), labels: SEVEN, top: top('Gen', LECH_R),
    details: det("Lech L'cha: Shabbat Triennial year 2", LECH_R), type: 'Torah', row: LECH, text: 'Shabbat Triennial year 2',
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 2', iso: '2026-10-17', label: 'Noach' }, { text: 'Shabbat Triennial year 2', iso: '2026-10-31', label: 'Vayeira' }] },
  { k: '3-vayigash-triennial-1', f: 'b170-3-vayigash-triennial-1-cm.txt', bytes: 100514, last: 2597, ends: 47,
    sha: 'e22493aa89a07cb326e9598ea175a69b648634197e1305d450ed3e1e35e9d6ca', tabs: tabs(VAYIGASH_R), labels: SEVEN, top: top('Gen', VAYIGASH_R),
    details: det('Vayigash: Shabbat Triennial year 1', VAYIGASH_R), type: 'Torah', row: VAYIGASH, text: 'Shabbat Triennial year 1',
    neighbours: [{ text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 1', iso: '2025-12-13', label: 'Vayeishev' }, { text: 'Shabbat Triennial year 1', iso: '2026-01-03', label: 'Vaychi' }] },
  { k: '4-kdoshim-2024-triennial-3', f: 'b170-4-kdoshim-2024-triennial-3-cm.txt', bytes: 102500, last: 2644, ends: 45,
    sha: '3fdc2d01a35b35bc1e5e64f7a364d836f5e4ad9c5b26a54419c9caefb382de92', tabs: tabs(KDOSHIM_R), labels: SEVEN, top: top('Lev', KDOSHIM_R),
    details: det("K'doshim: Shabbat Triennial year 3", KDOSHIM_R), type: 'Torah', row: KDOSHIM, text: 'Shabbat Triennial year 3',
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 3', iso: '2024-05-04', label: 'Acharei' }, { text: 'Shabbat Triennial year 3', iso: '2024-05-18', label: 'Emor' }] },
];
/** neighbour lines that are reference goldens themselves: ours sings each byte for byte (a second, independent anchor) */
const GOLDEN_NEIGHBOURS: [string, Other, string][] = [
  ['1-shmini-haftarah-most-ashkenazim', { text: 'Haftarah: Chabad and Sephardim' }, 'b146-4-shmini-haftarah-chabad-sephardim-cm.txt'],
  ['2-lech-lcha-triennial-2', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b159-4-lech-lcha-triennial-1-cm.txt'],
  ['2-lech-lcha-triennial-2', { text: 'Shabbat Triennial year 3', cycle: 3 }, 'b169-3-lech-lcha-triennial-3-cm.txt'],
  ['3-vayigash-triennial-1', { text: 'Shabbat Triennial year 2', cycle: 2 }, 'b148-3-vayigash-triennial-2-cm.txt'],
  ['3-vayigash-triennial-1', { text: 'Shabbat Triennial year 3', cycle: 3 }, 'b164-3-vayigash-triennial-3-cm.txt'],
  ['3-vayigash-triennial-1', { text: 'Shabbat Triennial year 1', iso: '2026-01-03', label: 'Vaychi' }, 'b152-3-vaychi-triennial-1-cm.txt'],
  ['4-kdoshim-2024-triennial-3', { text: 'Shabbat', cycle: 0 }, 'b134-6-kdoshim-shabbat-2024-cm.txt'],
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

describe('b170: phase 2, four readings whole in Common Melody', () => {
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
      const { reading, it: item } = itemOf(c.row.iso, c.row.label, c.text, c.row.cycle, c.row.loc);
      expect(detailsText(reading, item).split('\n')).toEqual(c.details);
      expect(styleOf(o).name.trim()).toBe(CM);
      expect(typeLabel(styleType(o.type)), c.k).toBe(c.type);
      // What you hear (b170-*-style.png): one melody box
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
  it('the ranges and rows each pick was made in, on capture day 2026-12-17 (pinned, not the clock)', () => {
    for (const row of ROWS) {
      expect(lab(rangeOn(DAY, row.offset, row.loc)), `${row.label} at ${row.offset} ${row.loc}`).toBe(row.range);
      const rs = rowsIn(DAY, row.offset, row.loc), i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} ${row.iso}`).toEqual(row.around);
    }
    // red: the neighbouring offsets are other ranges (range4.png, after 2 presses, equals range-ref-minus2y.png from a fresh
    // picker); the day before shows another default range
    for (const other of [-1, 1]) expect(lab(rangeOn(DAY, other, 'diaspora')), `offset ${other}`).not.toBe(RANGE0);
    for (const other of [-1, -3]) expect(lab(rangeOn(DAY, other, 'diaspora')), `offset ${other}`).not.toBe(RANGE_M2);
    expect(lab(rangeOn('2026-12-16', 0, 'diaspora'))).toBe('26-Nov.-2025..5-Jan.-2028');
    // red: item 4's row is outside the default range (the year steps were needed)
    expect(rowsIn(DAY, 0, 'diaspora')).not.toContain(KDOSHIM.around[KDOSHIM.at]);
  });
  it('the cycle dropdown: each Triennial item\'s line exists only with its own year', () => {
    for (const c of CASES.filter((x) => x.row.cycle !== 0)) {
      expect(linesOn(c.row, c.row.cycle)).toContain(c.text);
      for (const cy of ([0, 1, 2, 3] as const).filter((x) => x !== c.row.cycle)) expect(linesOn(c.row, cy), `${c.k} cycle ${cy}`).not.toContain(c.text);
    }
  });
  it('pinned equal: item 1 is on every cycle year\'s list and sings the same string there', () => {
    for (const c of CASES.filter((x) => x.same)) {
      for (const n of c.same!) expect(play(otherOf(c, n)) === golden(c.f), `${c.k} vs ${JSON.stringify(n)}`).toBe(true);
    }
    expect(CASES.filter((x) => x.same).map((x) => x.k)).toEqual(['1-shmini-haftarah-most-ashkenazim']);
  });
  it('pinned equal: neighbour lines that are door goldens (b146-4, b159-4, b169-3, b148-3, b164-3, b152-3, b134-6) are sung byte for byte', () => {
    for (const [k, n, g] of GOLDEN_NEIGHBOURS) {
      const c = caseOf(k);
      expect(c.neighbours, k).toContainEqual(n);
      expect(report(play(otherOf(c, n)), golden(g)), `${k} vs ${g}`).toBe('byte-identical');
    }
  });
  it('red: a golden against another melody or a neighbour line (another cycle year or Annual, the row before or after, another line of the row) is not byte-identical', () => {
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
