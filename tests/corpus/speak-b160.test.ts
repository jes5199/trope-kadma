// THE b160 GATE (reference batch 160, reference #53399, 2026-12-16: tt-handoff/shots/b160/README.txt, SHA256SUMS verified (29 files);
// copies in tests/fixtures/golden/b160-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in
// "Ashkenazic - Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is
// Verified in Common Melody too. TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab
// ticked, toolbar Play from the first tab's w1 to the end, one speak call each. All readings, Diaspora, the default range
// 26-Nov.-2025..5-Jan.-2028. CAPTURE DAY 2026-12-16 (pinned, not the clock). Triennial items: the row selected first, then
// the cycle dropdown. Each item is opened from the picker row and line *-picker.png shows (rowOptions, Details = our tabs,
// *-top.png = the tab row).
//   1  Rosh Hashanah 12-Sep-2026 "Haftarah Rosh Hashanah Day 1" (1Sa 1:1-2:10)                    79,596 B  marks 0..2045
//   2  Nitzavim+Vayeilech 5-Sep-2026 (Triennial year 3) "Shabbat Triennial year 3" (Deu 31:7-30, Shvii = Maftir 31:28-30)
//                                                                                                    86,609 B  marks 0..2246
//   3  Shoftim 15-Aug-2026 (Triennial year 1) "Shabbat Triennial year 1" (Deu 16:18-18:5, Maftir 18:3-5)
//                                                                                                    87,213 B  marks 0..2264
//   4  Sh'mini 11-Apr-2026 (Triennial year 1) "Shabbat Triennial year 1" (Lev 9:1-10:11, Shvii = Maftir 10:8-11)
//                                                                                                    85,534 B  marks 0..2197
// Results: docs/OBSERVED.md "reference batch 160".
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
/** A picker shot: the row and its cycle, its lines (`shown` whole, or `scrolled`: a run of the flattened list as the shot
 *  shows it), and the left list's rows (`around`, the row at `at`; book headers left out). */
type Row = { iso: string; label: string; cycle: Cycle; shown?: string[][]; scrolled?: string[]; around: string[]; at: number };
// b160-1/2/3-picker.png: Va'etchanan to Sukkot 2026 (the rows b156-1-picker.png showed)
const DEU26 = ["Va'etchanan 25-Jul-2026", 'Eikev 1-Aug-2026', "R'eh 8-Aug-2026", 'Rosh Chodesh Elul 13-Aug-2026/14-Aug-2026', 'Shoftim 15-Aug-2026',
  'Ki Teitzei 22-Aug-2026', 'Ki Tavo 29-Aug-2026', 'Nitzavim+Vayeilech 5-Sep-2026', 'Rosh Hashanah 12-Sep-2026/13-Sep-2026', 'Fast of Gedalia 14-Sep-2026',
  "Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026', "V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026", 'Sukkot 26-Sep-2026 > 1-Oct-2026'];
const RHD1 = 'Haftarah Rosh Hashanah Day 1', RHD1_NEH = 'Haftarah Rosh Hashanah Day 1 (Alt: Nehemiah 7:72)', RHD2 = 'Haftarah Rosh Hashanah Day 2';
// b160-1-picker.png: the Rosh Hashanah list scrolled down to its haftarah lines (the first Torah line out of view)
const ROSH: Row = { iso: '2026-09-12', label: 'Rosh Hashanah', cycle: 0,
  scrolled: ['Shabbat Rosh Hashanah Day 1-Holiday Melody', 'Shabbat Rosh Hashanah Day 1-Standard Melody', "Rosh Hashanah-Holiday Melody (Reform Svc 2-B'reisheet)",
    "Rosh Hashanah-Standard Melody (Reform Svc 2-B'reisheet)", "Mincha on Shabbat - Ashkenazim (Ha'azinu)", "Mincha on Shabbat - Sephardim (Ha'azinu)",
    'Rosh Hashanah Day 2-Holiday Melody', 'Rosh Hashanah Day 2-Standard Melody', 'Rosh Hashanah Day 2-Sephardim (Standard Melody)',
    'Haftarah readings (Rosh Hashanah)', RHD1, RHD1_NEH, RHD2, 'Haftarah: Haftarh Rosh Hashanah Day 2 (Alt: Isaiah 55:6)'],
  around: DEU26, at: 8 };
const NITZAVIM: Row = { iso: '2026-09-05', label: 'Nitzavim+Vayeilech', cycle: 3,
  shown: [['Torah readings (Nitzavim+Vayeilech)', 'Shabbat Triennial year 3', "Shabbat afternoon - Ashkenazim (Ha'azinu)", "Shabbat afternoon - Sephardim (Ha'azinu)", 'Weekday'],
    ['Haftarah readings (Nitzavim+Vayeilech)', 'Haftarah']], around: DEU26, at: 7 };
const SHOFTIM: Row = { iso: '2026-08-15', label: 'Shoftim', cycle: 1,
  shown: [['Torah readings (Shoftim)', 'Shabbat Triennial year 1', 'Shabbat afternoon (Ki Teitzei)', 'Weekday'], ['Haftarah readings (Shoftim)', 'Haftarah']],
  around: DEU26, at: 4 };
// b160-4-picker.png: Pesach to Sh'lach 2026 (the rows b157-2-picker.png showed, B'midbar's book header left out)
const SHMINI: Row = { iso: '2026-04-11', label: "Sh'mini", cycle: 1,
  shown: [["Torah readings (Sh'mini)", 'Shabbat Triennial year 1', 'Shabbat afternoon (Tazria)', 'Weekday'],
    ["Haftarah readings (Sh'mini)", 'Haftarah: Most Ashkenazim', 'Haftarah: Chabad and Sephardim']],
  around: ['Pesach 2-Apr-2026 > 9-Apr-2026', "Sh'mini 11-Apr-2026", 'Rosh Chodesh Iyyar 17-Apr-2026/18-Apr-2026', "Tazria+M'tzora 18-Apr-2026",
    "Acharei+K'doshim 25-Apr-2026", 'Emor 2-May-2026', "B'har+B'chukotai 9-May-2026", "B'midbar 16-May-2026", 'Rosh Chodesh Sivan 17-May-2026',
    'Shavuot 22-May-2026/23-May-2026', 'Nasso 30-May-2026', "B'ha'alotcha 6-Jun-2026", "Sh'lach 13-Jun-2026"], at: 1 };
const ROWS = [ROSH, NITZAVIM, SHOFTIM, SHMINI];

/** A line to sing instead: of the same row on another cycle, or of another row. */
type Other = { text: string; cycle?: Cycle; iso?: string; label?: string };
type Case = { k: string; f: string; bytes: number; last: number; ends: number; sha: string; tabs: string[]; labels: string[]; top: string[];
  type: string; row: Row; text: string; details: string[]; neighbours: Other[] };
const SEVEN = ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir'];
const RULE = '---------------------';
const det = (head: string, ranges: string[], names = ['Kohen', 'Levi', 'Shlishi', 'Revii', 'Chamishi', 'Shishi', 'Shvii', 'Maftir']) =>
  [head, 'Torah', RULE, ...ranges.map((r, i) => `${names[i]}: ${r}`)];
const tabs = (rs: string[], keys = ['KOHEN', 'LEVI', 'SHLISHI', 'REVII', 'CHAMISHI', 'SHISHI', 'SHVII', 'MAFTIR']) => rs.map((r, i) => `${keys[i]}=${r}`);
const top = (book: string, rs: string[]) => rs.map((r) => { const [a, b] = r.replace(/^[A-Z]+/, '').split('-'); return `${book}. ${a}-${b}`; });
const NITZ_R = ['DEU31:7-31:9', 'DEU31:10-31:13', 'DEU31:14-31:19', 'DEU31:20-31:22', 'DEU31:22-31:24', 'DEU31:25-31:27', 'DEU31:28-31:30', 'DEU31:28-31:30'];
const SHOF_R = ['DEU16:18-16:20', 'DEU16:21-17:7', 'DEU17:8-17:10', 'DEU17:11-17:13', 'DEU17:14-17:17', 'DEU17:18-17:20', 'DEU18:1-18:5', 'DEU18:3-18:5'];
const SHMINI_R = ['LEV9:1-9:6', 'LEV9:7-9:10', 'LEV9:11-9:16', 'LEV9:17-9:23', 'LEV9:24-10:3', 'LEV10:4-10:7', 'LEV10:8-10:11', 'LEV10:8-10:11'];
const CASES: Case[] = [
  { k: '1-rosh-hashanah-haf-day1', f: 'b160-1-rosh-hashanah-haf-day1-cm.txt', bytes: 79596, last: 2045, ends: 38,
    sha: 'd981435e0a110de832cbdb1cfa9e741dd28f684b44441fa07c3e71cd723d4a66', tabs: ['R1=1SA1:1-2:10'], labels: ['Section 1'], top: ['1Sa. 1:1-2:10'],
    type: 'Haftarah', row: ROSH, text: RHD1, details: [RHD1, 'Haftarah', RULE, 'Reading section 1: 1SA1:1-2:10'],
    neighbours: [{ text: RHD1_NEH }, { text: RHD2 }, { text: 'Haftarah', iso: '2026-09-05', label: 'Nitzavim+Vayeilech' }] },
  { k: '2-nitzavim-vayeilech-triennial-3', f: 'b160-2-nitzavim-vayeilech-triennial-3-cm.txt', bytes: 86609, last: 2246, ends: 28,
    sha: '29150c6e069d164117e909d9e44085a4078e6cc3f18af9a5d7928a49d44f4bef', tabs: tabs(NITZ_R), labels: SEVEN, top: top('Deu', NITZ_R),
    type: 'Torah', row: NITZAVIM, text: 'Shabbat Triennial year 3', details: det('Nitzavim+Vayeilech: Shabbat Triennial year 3', NITZ_R),
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 3', iso: '2026-08-29', label: 'Ki Tavo' }, { text: 'Shabbat Triennial year 3', iso: '2026-09-19', label: "Ha'azinu" }] },
  { k: '3-shoftim-triennial-1', f: 'b160-3-shoftim-triennial-1-cm.txt', bytes: 87213, last: 2264, ends: 33,
    sha: '8b7ae078b9d2fb95423e4ab67b0bf65155fc69898da2c26a0599757e6b3abe3d', tabs: tabs(SHOF_R), labels: SEVEN, top: top('Deu', SHOF_R),
    type: 'Torah', row: SHOFTIM, text: 'Shabbat Triennial year 1', details: det('Shoftim: Shabbat Triennial year 1', SHOF_R),
    neighbours: [{ text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 1', iso: '2026-08-08', label: "R'eh" }, { text: 'Shabbat Triennial year 1', iso: '2026-08-22', label: 'Ki Teitzei' }] },
  { k: '4-shmini-triennial-1', f: 'b160-4-shmini-triennial-1-cm.txt', bytes: 85534, last: 2197, ends: 39,
    sha: '1afe1e654947e653444a3e51b56cfb137e445a98aea7d5c0341140ac43c9b6e9', tabs: tabs(SHMINI_R), labels: SEVEN, top: top('Lev', SHMINI_R),
    type: 'Torah', row: SHMINI, text: 'Shabbat Triennial year 1', details: det("Sh'mini: Shabbat Triennial year 1", SHMINI_R),
    neighbours: [{ text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 1', iso: '2026-03-28', label: 'Tzav' },
      { text: 'Shabbat Triennial year 1: Shabbat Rosh Chodesh', iso: '2026-04-18', label: "Tazria+M'tzora" }] },
];
/** neighbour lines that are reference goldens themselves: ours sings each byte for byte (a second, independent anchor) */
const GOLDEN_NEIGHBOURS: [string, Other, string][] = [
  ['1-rosh-hashanah-haf-day1', { text: RHD1_NEH }, 'b140-2-rh-day1-haftarah-nehemiah-cm.txt'],
  ['3-shoftim-triennial-1', { text: 'Shabbat Triennial year 2', cycle: 2 }, 'b154-2-shoftim-triennial-2-cm.txt'],
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => line(c.row.iso, c.row.label, c.text, c.row.cycle);
const otherOf = (c: Case, n: Other) => line(n.iso ?? c.row.iso, n.label ?? c.row.label, n.text, n.cycle ?? c.row.cycle);
const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const rowsIn = (day: string) => { const r = pickerRange(absFromIso(day), 0, 'diaspora'); return pickerRows(r.from, r.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`); };
const groupsOf = (row: Row, cy: Cycle = row.cycle) => rowOf(row.iso, row.label, cy).groups.map((g) => [g.title, ...g.items.map((i) => i.label)]);
const linesOn = (row: Row, cy: Cycle) => rowOf(row.iso, row.label, cy).groups[0].items.map((i) => i.label);

describe('b160: phase 2, four readings whole in Common Melody', () => {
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
        expect(i).toBeGreaterThan(0);
        expect(flat.slice(i, i + c.row.scrolled.length)).toEqual(c.row.scrolled);
        expect(flat.length, 'the shot\'s last line is the list\'s last').toBe(i + c.row.scrolled.length);
      }
      const o = optOf(c);
      expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).toEqual(c.tabs);
      expect(tabParts(o).map((t) => t.label)).toEqual(c.labels);
      expect(tabParts(o).map((t) => tabLabel(t.range))).toEqual(c.top);
      const { reading, it: item } = itemOf(c.row.iso, c.row.label, c.text, c.row.cycle);
      expect(detailsText(reading, item).split('\n')).toEqual(c.details);
      expect(styleOf(o).name.trim()).toBe(CM);
      expect(typeLabel(styleType(o.type)), c.k).toBe(c.type);
      // What you hear (b160-*-style.png): one melody box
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
  it('the cycle dropdown: each Triennial item\'s line exists only with its own year; item 1\'s haftarah lines on every cycle', () => {
    for (const c of CASES.filter((x) => x.row.cycle)) {
      expect(linesOn(c.row, c.row.cycle)).toContain(c.text);
      for (const cy of ([0, 1, 2, 3] as const).filter((x) => x !== c.row.cycle)) expect(linesOn(c.row, cy), `${c.k} cycle ${cy}`).not.toContain(c.text);
    }
    for (const cy of [0, 1, 2, 3] as const) expect(groupsOf(ROSH, cy), `cycle ${cy}`).toEqual(groupsOf(ROSH, 0));
  });
  it('pinned equal: neighbour lines that are door goldens (b140-2, b154-2) are sung byte for byte', () => {
    for (const [k, n, g] of GOLDEN_NEIGHBOURS) {
      const c = caseOf(k);
      expect(c.neighbours, k).toContainEqual(n);
      expect(report(play(otherOf(c, n)), golden(g)), `${k} vs ${g}`).toBe('byte-identical');
    }
  });
  it('red: a golden against another melody or a neighbour line (another cycle year or Annual, the row before or after, the other Day 1 / Day 2 haftarah) is not byte-identical', () => {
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
