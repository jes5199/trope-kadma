// THE b185 GATE (reference batch 185, reference #53552, 2026-12-18: tt-handoff/shots/b185/README.txt, SHA256SUMS verified (17 files);
// copies in tests/fixtures/golden/b185-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in
// "Ashkenazic - Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is
// Verified in Common Melody too. TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab
// ticked, toolbar Play from the first tab's w1 to the end, one speak call each. All readings, Diaspora, the default range
// 28-Nov.-2025..7-Jan.-2028. CAPTURE DAY 2026-12-18 (pinned, not the clock). Triennial item: the row selected first, then
// the cycle dropdown. Each is opened from the picker row and line *-picker.png shows (rowOptions, Details = our tabs,
// *-top.png = the tab row).
//   1  Va'etchanan 25-Jul-2026 (Triennial year 1) "Shabbat Triennial year 1" (Deu 3:23-5:18, Maftir 5:16-18)   205,625 B  marks 0..5298
//   2  Sh'mini 11-Apr-2026 (Annual) "Shabbat" (Lev 9:1-11:47, Maftir 11:45-47)                                 202,544 B  marks 0..5166
// Results: docs/OBSERVED.md "reference batch 185".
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
const CM = 'Ashkenazic - Common Melody', SPIRO = 'Ashkenazic - Spiro', BINDER = 'Ashkenazic - Binder', IDELSOHN = 'Sephardic - Moroccan - (Idelsohn)';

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
// b185-1-picker.png: Va'etchanan to Sukkot 2026 (D'varim's book header left out)
const VAETCHANAN: Row = { loc: 'diaspora', offset: 0, range: RANGE0, iso: '2026-07-25', label: "Va'etchanan", cycle: 1,
  shown: [["Torah readings (Va'etchanan)", 'Shabbat Triennial year 1', 'Shabbat afternoon (Eikev)', 'Weekday'], ["Haftarah readings (Va'etchanan)", 'Haftarah']],
  around: ["Va'etchanan 25-Jul-2026", 'Eikev 1-Aug-2026', "R'eh 8-Aug-2026", 'Rosh Chodesh Elul 13-Aug-2026/14-Aug-2026', 'Shoftim 15-Aug-2026',
    'Ki Teitzei 22-Aug-2026', 'Ki Tavo 29-Aug-2026', 'Nitzavim+Vayeilech 5-Sep-2026', 'Rosh Hashanah 12-Sep-2026/13-Sep-2026', 'Fast of Gedalia 14-Sep-2026',
    "Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026', "V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026", 'Sukkot 26-Sep-2026 > 1-Oct-2026'], at: 0 };
// b185-2-picker.png: Pesach to Sh'lach 2026 (B'midbar's book header left out)
const SHMINI: Row = { loc: 'diaspora', offset: 0, range: RANGE0, iso: '2026-04-11', label: "Sh'mini", cycle: 0,
  shown: [["Torah readings (Sh'mini)", 'Shabbat', 'Shabbat afternoon (Tazria)', 'Weekday'],
    ["Haftarah readings (Sh'mini)", 'Haftarah: Most Ashkenazim', 'Haftarah: Chabad and Sephardim']],
  around: ['Pesach 2-Apr-2026 > 9-Apr-2026', "Sh'mini 11-Apr-2026", 'Rosh Chodesh Iyyar 17-Apr-2026/18-Apr-2026', "Tazria+M'tzora 18-Apr-2026",
    "Acharei+K'doshim 25-Apr-2026", 'Emor 2-May-2026', "B'har+B'chukotai 9-May-2026", "B'midbar 16-May-2026", 'Rosh Chodesh Sivan 17-May-2026',
    'Shavuot 22-May-2026/23-May-2026', 'Nasso 30-May-2026', "B'ha'alotcha 6-Jun-2026", "Sh'lach 13-Jun-2026"], at: 1 };
const ROWS = [VAETCHANAN, SHMINI];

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
const VAETCHANAN_R = ['DEU3:23-3:25', 'DEU3:26-4:4', 'DEU4:5-4:14', 'DEU4:15-4:20', 'DEU4:21-4:40', 'DEU4:41-4:49', 'DEU5:1-5:18', 'DEU5:16-5:18'];
const SHMINI_R = ['LEV9:1-9:16', 'LEV9:17-9:23', 'LEV9:24-10:11', 'LEV10:12-10:15', 'LEV10:16-10:20', 'LEV11:1-11:32', 'LEV11:33-11:47', 'LEV11:45-11:47'];
const CASES: Case[] = [
  { k: '1-vaetchanan-triennial-1', f: 'b185-1-vaetchanan-triennial-1-cm.txt', bytes: 205625, last: 5298, ends: 76,
    sha: '0c20b4d1ba372f4be9957155cdde5b3edebda20c171d610e7a993288bcdd54b8', tabs: tabs(VAETCHANAN_R), labels: SEVEN, top: top('Deu', VAETCHANAN_R),
    details: det("Va'etchanan: Shabbat Triennial year 1", VAETCHANAN_R), type: 'Torah', row: VAETCHANAN, text: 'Shabbat Triennial year 1',
    neighbours: [{ text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat afternoon (Eikev)' },
      { text: 'Shabbat Triennial year 1', iso: '2026-07-18', label: "D'varim" }, { text: 'Shabbat Triennial year 1', iso: '2026-08-01', label: 'Eikev' }] },
  { k: '2-shmini', f: 'b185-2-shmini-cm.txt', bytes: 202544, last: 5166, ends: 94,
    sha: '2dc6feabb15511c5ed55f587bf1bb5ca935e38117441a3a6ad382d6595b7ac8d', tabs: tabs(SHMINI_R), labels: SEVEN, top: top('Lev', SHMINI_R),
    details: det("Sh'mini: Shabbat", SHMINI_R), type: 'Torah', row: SHMINI, text: 'Shabbat',
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat Triennial year 3', cycle: 3 },
      { text: 'Shabbat afternoon (Tazria)' },
      { text: 'Shabbat Rosh Chodesh', iso: '2026-04-18', label: "Tazria+M'tzora" }] },
];
/** neighbour lines that are reference goldens themselves: ours sings each byte for byte (a second, independent anchor) */
const GOLDEN_NEIGHBOURS: [string, Other, string][] = [
  ['1-vaetchanan-triennial-1', { text: 'Shabbat Triennial year 2', cycle: 2 }, 'b102-2-vaetchanan-tri2.txt'],
  ['1-vaetchanan-triennial-1', { text: 'Shabbat afternoon (Eikev)' }, 'b140-4-vaetchanan-afternoon-eikev-cm.txt'],
  ['1-vaetchanan-triennial-1', { text: 'Shabbat Triennial year 1', iso: '2026-08-01', label: 'Eikev' }, 'b173-2-eikev-triennial-1-cm.txt'],
  ['2-shmini', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b160-4-shmini-triennial-1-cm.txt'],
  ['2-shmini', { text: 'Shabbat Triennial year 2', cycle: 2 }, 'b164-1-shmini-triennial-2-cm.txt'],
  ['2-shmini', { text: 'Shabbat Triennial year 3', cycle: 3 }, 'b168-1-shmini-triennial-3-cm.txt'],
  ['2-shmini', { text: 'Shabbat afternoon (Tazria)' }, 'b130-7-shmini-afternoon-tazria-cm.txt'],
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

describe('b185: phase 2, Va\'etchanan Triennial year 1 and Sh\'mini Annual whole in Common Melody', () => {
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
      // What you hear (b185-*-style.png): one melody box
      expect(melodyRowTypes(o), c.k).toEqual({ melody: c.type, aux: null });
      expect(auxType(o), c.k).toBeNull();
    });
    it(`BYTE GATE: ${c.k}`, () => {
      const o = play(optOf(c)), g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
  }
  it('positive control: the two goldens are two different strings', () => {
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
  it('pinned equal: neighbour lines that are door goldens (b102-2, b140-4, b173-2, b160-4, b164-1, b168-1, b130-7) are sung byte for byte', () => {
    for (const [k, n, g] of GOLDEN_NEIGHBOURS) {
      const c = caseOf(k);
      expect(c.neighbours, k).toContainEqual(n);
      expect(report(play(otherOf(c, n)), golden(g)), `${k} vs ${g}`).toBe('byte-identical');
    }
  });
  it('pinned equal: item 2 in Moroccan (Idelsohn) is the door\'s b93-1 (Sh\'mini "Shabbat", Idelsohn), byte for byte; and not this golden', () => {
    const o = optOf(caseOf('2-shmini')), s = styleOf(o, IDELSOHN);
    expect(s.name.trim()).toBe(IDELSOHN);
    const call = play(o, s);
    expect(report(call, golden('b93-1-shmini-shabbat.txt'))).toBe('byte-identical');
    expect(call === golden('b185-2-shmini-cm.txt')).toBe(false);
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
