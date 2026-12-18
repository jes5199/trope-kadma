// THE b172 GATE (reference batch 172, reference #53481, 2026-12-17: tt-handoff/shots/b172/README.txt, SHA256SUMS verified (22 files);
// copies in tests/fixtures/golden/b172-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in
// "Ashkenazic - Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is
// Verified in Common Melody too. TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab
// ticked, toolbar Play from the first tab's w1 to the end, one speak call each. All readings, Diaspora, the default range
// 27-Nov.-2025..6-Jan.-2028. CAPTURE DAY 2026-12-17 (pinned, not the clock). Triennial items: the row selected first, then
// the cycle dropdown. Each is opened from the picker row and line *-picker.png shows (rowOptions, Details = our tabs,
// *-top.png = the tab row).
//   1  R'eh 8-Aug-2026 (Triennial year 1) "Shabbat Triennial year 1" (Deu 11:26-12:28, Shvii and Maftir 12:26-28)  106,093 B  marks 0..2733
//   2  B'midbar 16-May-2026 (Triennial year 1) "Shabbat Triennial year 1" (Num 1:1-54, Maftir 1:52-54)              105,547 B  marks 0..2706
//   3  Sh'lach 13-Jun-2026 (Triennial year 2) "Shabbat Triennial year 2" (Num 14:8-15:7, Shvii and Maftir 15:4-7)   103,367 B  marks 0..2664
// Results: docs/OBSERVED.md "reference batch 172".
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
const RANGE0 = '27-Nov.-2025..6-Jan.-2028';
/** A picker shot: the location and range offset, the row and its cycle, its lines, and the left list's rows (`around`, the
 *  row at `at`; book headers left out). */
type Row = { loc: Locale; offset: number; range: string; iso: string; label: string; cycle: Cycle; shown: string[][]; around: string[]; at: number };
// b172-1-picker.png: Va'etchanan to Sukkot 2026 (D'varim's book header left out)
const REH: Row = { loc: 'diaspora', offset: 0, range: RANGE0, iso: '2026-08-08', label: "R'eh", cycle: 1,
  shown: [["Torah readings (R'eh)", 'Shabbat Triennial year 1', 'Shabbat afternoon (Shoftim)', 'Weekday'], ["Haftarah readings (R'eh)", 'Haftarah']],
  around: ["Va'etchanan 25-Jul-2026", 'Eikev 1-Aug-2026', "R'eh 8-Aug-2026", 'Rosh Chodesh Elul 13-Aug-2026/14-Aug-2026', 'Shoftim 15-Aug-2026',
    'Ki Teitzei 22-Aug-2026', 'Ki Tavo 29-Aug-2026', 'Nitzavim+Vayeilech 5-Sep-2026', 'Rosh Hashanah 12-Sep-2026/13-Sep-2026', 'Fast of Gedalia 14-Sep-2026',
    "Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026', "V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026", 'Sukkot 26-Sep-2026 > 1-Oct-2026'], at: 2 };
// b172-2-picker.png and b172-3-picker.png: B'har+B'chukotai to Mattot+Masei 2026 (Vayikra's and B'midbar's book headers left out)
const NUM_AROUND = ["B'har+B'chukotai 9-May-2026", "B'midbar 16-May-2026", 'Rosh Chodesh Sivan 17-May-2026', 'Shavuot 22-May-2026/23-May-2026',
  'Nasso 30-May-2026', "B'ha'alotcha 6-Jun-2026", "Sh'lach 13-Jun-2026", 'Rosh Chodesh Tammuz 15-Jun-2026/16-Jun-2026', 'Korach 20-Jun-2026',
  'Chukkat+Balak 27-Jun-2026', 'Fast of Tammuz 2-Jul-2026', 'Pinchas 4-Jul-2026', 'Mattot+Masei 11-Jul-2026'];
const BMIDBAR: Row = { loc: 'diaspora', offset: 0, range: RANGE0, iso: '2026-05-16', label: "B'midbar", cycle: 1,
  shown: [["Torah readings (B'midbar)", 'Shabbat Triennial year 1', 'Shabbat afternoon (Nasso: Num 4:21-4:33)', 'Shabbat afternoon (Nasso: Num 4:21-4:37)', 'Weekday'],
    ["Haftarah readings (B'midbar)", 'Haftarah: Shabbat Erev Rosh Chodesh']],
  around: NUM_AROUND, at: 1 };
const SHLACH: Row = { loc: 'diaspora', offset: 0, range: RANGE0, iso: '2026-06-13', label: "Sh'lach", cycle: 2,
  shown: [["Torah readings (Sh'lach)", 'Shabbat Triennial year 2', 'Shabbat afternoon (Korach)', 'Weekday'], ["Haftarah readings (Sh'lach)", 'Haftarah']],
  around: NUM_AROUND, at: 6 };
const ROWS = [REH, BMIDBAR, SHLACH];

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
const top = (book: string, rs: string[]) => rs.map((r) => { const [a, b] = r.replace(/^[A-Z0-9]{3}/, '').split('-'); return `${book}. ${a}-${b}`; });
const REH_R = ['DEU11:26-11:31', 'DEU11:32-12:5', 'DEU12:6-12:10', 'DEU12:11-12:16', 'DEU12:17-12:19', 'DEU12:20-12:25', 'DEU12:26-12:28', 'DEU12:26-12:28'];
const BMIDBAR_R = ['NUM1:1-1:4', 'NUM1:5-1:16', 'NUM1:17-1:19', 'NUM1:20-1:27', 'NUM1:28-1:35', 'NUM1:36-1:43', 'NUM1:44-1:54', 'NUM1:52-1:54'];
const SHLACH_R = ['NUM14:8-14:10', 'NUM14:11-14:20', 'NUM14:21-14:25', 'NUM14:26-14:38', 'NUM14:39-14:42', 'NUM14:43-15:3', 'NUM15:4-15:7', 'NUM15:4-15:7'];
const CASES: Case[] = [
  { k: '1-reh-triennial-1', f: 'b172-1-reh-triennial-1-cm.txt', bytes: 106093, last: 2733, ends: 38,
    sha: '0be984a6b793bbd58212127f3e0a30de82899a38277ca0ed00b3ab53eb45815d', tabs: tabs(REH_R), labels: SEVEN, top: top('Deu', REH_R),
    details: det("R'eh: Shabbat Triennial year 1", REH_R), type: 'Torah', row: REH, text: 'Shabbat Triennial year 1',
    neighbours: [{ text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat afternoon (Shoftim)' },
      { text: 'Shabbat Triennial year 1', iso: '2026-08-01', label: 'Eikev' }, { text: 'Shabbat Triennial year 1', iso: '2026-08-15', label: 'Shoftim' }] },
  { k: '2-bmidbar-triennial-1', f: 'b172-2-bmidbar-triennial-1-cm.txt', bytes: 105547, last: 2706, ends: 57,
    sha: 'aa699ffb2539e877c964f03fcfe2c5985b6d9c2ee1c402e91920c7b26297ced7', tabs: tabs(BMIDBAR_R), labels: SEVEN, top: top('Num', BMIDBAR_R),
    details: det("B'midbar: Shabbat Triennial year 1", BMIDBAR_R), type: 'Torah', row: BMIDBAR, text: 'Shabbat Triennial year 1',
    neighbours: [{ text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat afternoon (Nasso: Num 4:21-4:33)' }, { text: 'Shabbat afternoon (Nasso: Num 4:21-4:37)' },
      { text: 'Shabbat Triennial year 1', iso: '2026-05-09', label: "B'har+B'chukotai" }, { text: 'Shabbat Triennial year 1', iso: '2026-05-30', label: 'Nasso' }] },
  { k: '3-shlach-triennial-2', f: 'b172-3-shlach-triennial-2-cm.txt', bytes: 103367, last: 2664, ends: 49,
    sha: 'bacfca4aabce1b1195f71d34180ceb3fd17fb29a66483f938a78746ed3f428a1', tabs: tabs(SHLACH_R), labels: SEVEN, top: top('Num', SHLACH_R),
    details: det("Sh'lach: Shabbat Triennial year 2", SHLACH_R), type: 'Torah', row: SHLACH, text: 'Shabbat Triennial year 2',
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat afternoon (Korach)' },
      { text: 'Shabbat Triennial year 2', iso: '2026-06-06', label: "B'ha'alotcha" }, { text: 'Shabbat Triennial year 2', iso: '2026-06-20', label: 'Korach' }] },
];
/** neighbour lines that are reference goldens themselves: ours sings each byte for byte (a second, independent anchor) */
const GOLDEN_NEIGHBOURS: [string, Other, string][] = [
  ['1-reh-triennial-1', { text: 'Shabbat afternoon (Shoftim)' }, 'b138-2-reh-afternoon-shoftim-cm.txt'],
  ['1-reh-triennial-1', { text: 'Shabbat Triennial year 1', iso: '2026-08-15', label: 'Shoftim' }, 'b160-3-shoftim-triennial-1-cm.txt'],
  ['2-bmidbar-triennial-1', { text: 'Shabbat Triennial year 2', cycle: 2 }, 'b164-2-bmidbar-triennial-2-cm.txt'],
  ['2-bmidbar-triennial-1', { text: 'Shabbat afternoon (Nasso: Num 4:21-4:33)' }, 'b130-6-bmidbar-afternoon-nasso-4_21-33-cm.txt'],
  ['2-bmidbar-triennial-1', { text: 'Shabbat afternoon (Nasso: Num 4:21-4:37)' }, 'b132-1-bmidbar-afternoon-nasso-4_21-37-cm.txt'],
  ['2-bmidbar-triennial-1', { text: 'Shabbat Triennial year 1', iso: '2026-05-30', label: 'Nasso' }, 'b161-3-nasso-triennial-1-cm.txt'],
  ['3-shlach-triennial-2', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b158-1-shlach-triennial-1-cm.txt'],
  ['3-shlach-triennial-2', { text: 'Shabbat Triennial year 3', cycle: 3 }, 'b157-3-shlach-triennial-3-cm.txt'],
  ['3-shlach-triennial-2', { text: 'Shabbat afternoon (Korach)' }, 'b134-3-shlach-afternoon-korach-cm.txt'],
  ['3-shlach-triennial-2', { text: 'Shabbat Triennial year 2', iso: '2026-06-20', label: 'Korach' }, 'b169-2-korach-triennial-2-cm.txt'],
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

describe('b172: phase 2, three Triennial readings whole in Common Melody', () => {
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
      // What you hear (b172-*-style.png): one melody box
      expect(melodyRowTypes(o), c.k).toEqual({ melody: c.type, aux: null });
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
  it('the ranges and rows each pick was made in, on capture day 2026-12-17 (pinned, not the clock)', () => {
    for (const row of ROWS) {
      expect(lab(rangeOn(DAY, row.offset, row.loc)), `${row.label} at ${row.offset} ${row.loc}`).toBe(row.range);
      const rs = rowsIn(DAY, row.offset, row.loc), i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} ${row.iso}`).toEqual(row.around);
    }
    // red: the neighbouring offsets are other ranges; the day before shows another default range
    for (const other of [-1, 1]) expect(lab(rangeOn(DAY, other, 'diaspora')), `offset ${other}`).not.toBe(RANGE0);
    expect(lab(rangeOn('2026-12-16', 0, 'diaspora'))).toBe('26-Nov.-2025..5-Jan.-2028');
  });
  it('the cycle dropdown: each Triennial item\'s line exists only with its own year', () => {
    for (const c of CASES.filter((x) => x.row.cycle !== 0)) {
      expect(linesOn(c.row, c.row.cycle)).toContain(c.text);
      for (const cy of ([0, 1, 2, 3] as const).filter((x) => x !== c.row.cycle)) expect(linesOn(c.row, cy), `${c.k} cycle ${cy}`).not.toContain(c.text);
    }
  });
  it('pinned equal: neighbour lines that are door goldens (b138-2, b160-3, b164-2, b130-6, b132-1, b161-3, b158-1, b157-3, b134-3, b169-2) are sung byte for byte', () => {
    for (const [k, n, g] of GOLDEN_NEIGHBOURS) {
      const c = caseOf(k);
      expect(c.neighbours, k).toContainEqual(n);
      expect(report(play(otherOf(c, n)), golden(g)), `${k} vs ${g}`).toBe('byte-identical');
    }
  });
  it('red: a golden against another melody or a neighbour line (another cycle year or Annual, the row before or after, the afternoon lines of the row) is not byte-identical', () => {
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
