// THE b163 GATE (reference batch 163, reference #53416, 2026-12-16: tt-handoff/shots/b163/README.txt, SHA256SUMS verified (22 files);
// copies in tests/fixtures/golden/b163-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in
// "Ashkenazic - Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is
// Verified in Common Melody too. TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab
// ticked, toolbar Play from the first tab's w1 to the end, one speak call each. All readings, Diaspora, the default range
// 26-Nov.-2025..5-Jan.-2028. CAPTURE DAY 2026-12-16 (pinned, not the clock). Triennial items: the row selected first, then
// the cycle dropdown. Each item is opened from the picker row and line *-picker.png shows (rowOptions, Details = our tabs,
// *-top.png = the tab row).
//   1  M'tzora 17-Apr-2027 (Annual) "Shabbat" (Lev 14:1-15:33, Maftir 15:31-33)                    209,539 B  marks 0..5367
//   2  Tol'dot 14-Nov-2026 (Triennial year 1) "Shabbat Triennial year 1" (Gen 25:19-26:22, Maftir 26:19-22)
//                                                                                                    89,412 B  marks 0..2303
//   3  B'ha'alotcha 6-Jun-2026 (Triennial year 2) "Shabbat Triennial year 2" (Num 9:15-10:34, Maftir 10:32-34)
//                                                                                                    90,784 B  marks 0..2368
// Results: docs/OBSERVED.md "reference batch 163".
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
  const r = readerChant(db, o, tabParts(o)[0].key, {}, playSpan({ kind: 'play' }, null, [], 0), style, DEFAULT_PREFS, null);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
const verseEnds = (s: string) => (s.match(/\.\]/g) ?? []).length;

const DAY = '2026-12-16';
const RANGE0 = '26-Nov.-2025..5-Jan.-2028';
/** A picker shot: the row and its cycle, its lines (`shown`), and the left list's rows (`around`, the row at `at`; book
 *  headers left out). */
type Row = { iso: string; label: string; cycle: Cycle; shown: string[][]; around: string[]; at: number };
// b163-1-picker.png: P'kudei to K'doshim 2027 (Vayikra's book header left out)
const MTZORA: Row = { iso: '2027-04-17', label: "M'tzora", cycle: 0,
  shown: [["Torah readings (M'tzora)", 'Shabbat', 'Shabbat afternoon (Acharei)', 'Weekday'],
    ["Haftarah readings (M'tzora)", 'Haftarah: Shabbat HaGadol', 'Haftarah: Regular']],
  around: ["P'kudei 13-Mar-2027", 'Vayikra 20-Mar-2027', 'Fast of Esther 22-Mar-2027', 'Purim 23-Mar-2027', 'Tzav 27-Mar-2027', "Sh'mini 3-Apr-2027",
    'Rosh Chodesh Nisan 8-Apr-2027', 'Tazria 10-Apr-2027', "M'tzora 17-Apr-2027", 'Pesach 22-Apr-2027 > 29-Apr-2027', 'Acharei 1-May-2027',
    'Rosh Chodesh Iyyar 7-May-2027/8-May-2027', "K'doshim 8-May-2027"], at: 8 };
// b163-2-picker.png: B'reisheet to Mikeitz 2026
const TOLDOT: Row = { iso: '2026-11-14', label: "Tol'dot", cycle: 1,
  shown: [["Torah readings (Tol'dot)", 'Shabbat Triennial year 1', 'Shabbat afternoon (Vayeitzei)', 'Weekday'], ["Haftarah readings (Tol'dot)", 'Haftarah']],
  around: ["B'reisheet 10-Oct-2026", 'Rosh Chodesh Heshvan 11-Oct-2026/12-Oct-2026', 'Noach 17-Oct-2026', "Lech L'cha 24-Oct-2026", 'Vayeira 31-Oct-2026',
    'Chayei Sarah 7-Nov-2026', 'Rosh Chodesh Kislev 10-Nov-2026/11-Nov-2026', "Tol'dot 14-Nov-2026", 'Vayeitzei 21-Nov-2026', 'Vayishlach 28-Nov-2026',
    'Vayeishev 5-Dec-2026', 'Chanukah 5-Dec-2026 > 12-Dec-2026', 'Rosh Chodesh Tevet 10-Dec-2026/11-Dec-2026', 'Mikeitz 12-Dec-2026'], at: 7 };
// b163-3-picker.png: B'har+B'chukotai to Mattot+Masei 2026 (B'midbar's book header left out)
const BHAALOTCHA: Row = { iso: '2026-06-06', label: "B'ha'alotcha", cycle: 2,
  shown: [["Torah readings (B'ha'alotcha)", 'Shabbat Triennial year 2', "Shabbat afternoon (Sh'lach)", 'Weekday'], ["Haftarah readings (B'ha'alotcha)", 'Haftarah']],
  around: ["B'har+B'chukotai 9-May-2026", "B'midbar 16-May-2026", 'Rosh Chodesh Sivan 17-May-2026', 'Shavuot 22-May-2026/23-May-2026', 'Nasso 30-May-2026',
    "B'ha'alotcha 6-Jun-2026", "Sh'lach 13-Jun-2026", 'Rosh Chodesh Tammuz 15-Jun-2026/16-Jun-2026', 'Korach 20-Jun-2026', 'Chukkat+Balak 27-Jun-2026',
    'Fast of Tammuz 2-Jul-2026', 'Pinchas 4-Jul-2026', 'Mattot+Masei 11-Jul-2026'], at: 5 };
const ROWS = [MTZORA, TOLDOT, BHAALOTCHA];

/** A line to sing instead: of the same row on another cycle, or of another row. */
type Other = { text: string; cycle?: Cycle; iso?: string; label?: string };
type Case = { k: string; f: string; bytes: number; last: number; ends: number; sha: string; tabs: string[]; labels: string[]; top: string[];
  row: Row; text: string; details: string[]; neighbours: Other[] };
const SEVEN = ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir'];
const RULE = '---------------------';
const det = (head: string, ranges: string[], names = ['Kohen', 'Levi', 'Shlishi', 'Revii', 'Chamishi', 'Shishi', 'Shvii', 'Maftir']) =>
  [head, 'Torah', RULE, ...ranges.map((r, i) => `${names[i]}: ${r}`)];
const tabs = (rs: string[], keys = ['KOHEN', 'LEVI', 'SHLISHI', 'REVII', 'CHAMISHI', 'SHISHI', 'SHVII', 'MAFTIR']) => rs.map((r, i) => `${keys[i]}=${r}`);
const top = (book: string, rs: string[]) => rs.map((r) => { const [a, b] = r.replace(/^[A-Z]+/, '').split('-'); return `${book}. ${a}-${b}`; });
const MTZ_R = ['LEV14:1-14:12', 'LEV14:13-14:20', 'LEV14:21-14:32', 'LEV14:33-14:53', 'LEV14:54-15:15', 'LEV15:16-15:28', 'LEV15:29-15:33', 'LEV15:31-15:33'];
const TOL_R = ['GEN25:19-25:22', 'GEN25:23-25:26', 'GEN25:27-25:34', 'GEN26:1-26:5', 'GEN26:6-26:12', 'GEN26:13-26:16', 'GEN26:17-26:22', 'GEN26:19-26:22'];
const BHA_R = ['NUM9:15-9:18', 'NUM9:19-9:23', 'NUM10:1-10:7', 'NUM10:8-10:10', 'NUM10:11-10:20', 'NUM10:21-10:28', 'NUM10:29-10:34', 'NUM10:32-10:34'];
const CASES: Case[] = [
  { k: '1-mtzora-shabbat', f: 'b163-1-mtzora-shabbat-cm.txt', bytes: 209539, last: 5367, ends: 93,
    sha: 'c06665a65bf84994a183cd97d8a42d71ddb049714e37f38e7acc7e8f01ac735c', tabs: tabs(MTZ_R), labels: SEVEN, top: top('Lev', MTZ_R),
    row: MTZORA, text: 'Shabbat', details: det("M'tzora: Shabbat", MTZ_R),
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat Triennial year 3', cycle: 3 },
      { text: 'Shabbat', iso: '2027-04-10', label: 'Tazria' }, { text: 'Shabbat', iso: '2027-05-01', label: 'Acharei' }] },
  { k: '2-toldot-triennial-1', f: 'b163-2-toldot-triennial-1-cm.txt', bytes: 89412, last: 2303, ends: 42,
    sha: '253ebec90c2fd9a2156eb7b97a81923c6689007ba6427af219081b1976165948', tabs: tabs(TOL_R), labels: SEVEN, top: top('Gen', TOL_R),
    row: TOLDOT, text: 'Shabbat Triennial year 1', details: det("Tol'dot: Shabbat Triennial year 1", TOL_R),
    neighbours: [{ text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 1', iso: '2026-11-07', label: 'Chayei Sarah' }, { text: 'Shabbat Triennial year 1', iso: '2026-11-21', label: 'Vayeitzei' }] },
  { k: '3-behaalotcha-triennial-2', f: 'b163-3-behaalotcha-triennial-2-cm.txt', bytes: 90784, last: 2368, ends: 46,
    sha: 'b13a0ebc94864c245df831a3e7d1d1b4a34b85442cf918b3c4c10c67c11744ef', tabs: tabs(BHA_R), labels: SEVEN, top: top('Num', BHA_R),
    row: BHAALOTCHA, text: 'Shabbat Triennial year 2', details: det("B'ha'alotcha: Shabbat Triennial year 2", BHA_R),
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 2', iso: '2026-05-30', label: 'Nasso' }, { text: 'Shabbat Triennial year 2', iso: '2026-06-13', label: "Sh'lach" }] },
];
/** neighbour lines that are reference goldens themselves: ours sings each byte for byte (a second, independent anchor) */
const GOLDEN_NEIGHBOURS: [string, Other, string][] = [
  ['1-mtzora-shabbat', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b132-4-mtzora-triennial-year1-cm.txt'],
  ['2-toldot-triennial-1', { text: 'Shabbat Triennial year 3', cycle: 3 }, 'b152-2-toldot-triennial-3-cm.txt'],
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => line(c.row.iso, c.row.label, c.text, c.row.cycle);
const otherOf = (c: Case, n: Other) => line(n.iso ?? c.row.iso, n.label ?? c.row.label, n.text, n.cycle ?? c.row.cycle);
const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const rowsIn = (day: string) => { const r = pickerRange(absFromIso(day), 0, 'diaspora'); return pickerRows(r.from, r.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`); };
const groupsOf = (row: Row, cy: Cycle = row.cycle) => rowOf(row.iso, row.label, cy).groups.map((g) => [g.title, ...g.items.map((i) => i.label)]);
const linesOn = (row: Row, cy: Cycle) => rowOf(row.iso, row.label, cy).groups[0].items.map((i) => i.label);

describe('b163: phase 2, three readings whole in Common Melody', () => {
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
      // What you hear (b163-*-style.png): one melody box
      expect(melodyRowTypes(o), c.k).toEqual({ melody: 'Torah', aux: null });
      expect(auxType(o), c.k).toBeNull();
    });
    it(`BYTE GATE: ${c.k}`, () => {
      const o = play(optOf(c)), g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
  }
  it('positive control: the three goldens are three different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('the range and rows each pick was made in, on capture day 2026-12-16 (pinned, not the clock)', () => {
    expect(lab(pickerRange(absFromIso(DAY), 0, 'diaspora'))).toBe(RANGE0);
    const rs = rowsIn(DAY);
    for (const row of ROWS) {
      const i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} ${row.iso}`).toEqual(row.around);
    }
    // red: the day before shows another default range
    expect(lab(pickerRange(absFromIso('2026-12-15'), 0, 'diaspora'))).toBe('25-Nov.-2025..4-Jan.-2028');
  });
  it('the cycle dropdown: each Triennial item\'s line exists only with its own year; item 1\'s Annual line only on Annual', () => {
    for (const c of CASES) {
      expect(linesOn(c.row, c.row.cycle)).toContain(c.text);
      for (const cy of ([0, 1, 2, 3] as const).filter((x) => x !== c.row.cycle)) expect(linesOn(c.row, cy), `${c.k} cycle ${cy}`).not.toContain(c.text);
    }
  });
  it('pinned equal: neighbour lines that are door goldens (b132-4, b152-2) are sung byte for byte', () => {
    for (const [k, n, g] of GOLDEN_NEIGHBOURS) {
      const c = caseOf(k);
      expect(c.neighbours, k).toContainEqual(n);
      expect(report(play(otherOf(c, n)), golden(g)), `${k} vs ${g}`).toBe('byte-identical');
    }
  });
  it('red: a golden against another melody or a neighbour line (another cycle year or Annual, the row before or after) is not byte-identical', () => {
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
