// THE b174 GATE (reference batch 174, reference #53496, 2026-12-17: tt-handoff/shots/b174/README.txt, SHA256SUMS verified (22 files);
// copies in tests/fixtures/golden/b174-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in
// "Ashkenazic - Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is
// Verified in Common Melody too. TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab
// ticked, toolbar Play from the first tab's w1 to the end, one speak call each. All readings, Diaspora. Capture day
// 2026-12-17, the default range 27-Nov.-2025..6-Jan.-2028. Triennial items: the row selected first, then the cycle dropdown.
// Each item is opened from the picker row and line *-picker.png shows (rowOptions, Details = our tabs, *-top.png = the tab row).
//   1  Vayishlach 6-Dec-2025 (Triennial year 2) "Shabbat Triennial year 2" (Gen 34:1-35:15, Shvii and Maftir 35:12-15)  107,549 B  marks 0..2766
//   2  Nasso 30-May-2026 (Triennial year 2) "Shabbat Triennial year 2" (Num 5:11-6:27, Shvii and Maftir 6:22-27)        112,341 B  marks 0..2882
//   3  Sh'mot 10-Jan-2026 (Triennial year 2) "Shabbat Triennial year 2" (Exo 3:1-4:17, Maftir 4:14-17)                  114,903 B  marks 0..2968
// Results: docs/OBSERVED.md "reference batch 174".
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
  const r = readerChant(db, o, tabParts(o)[0].key, {}, playSpan({ kind: 'play' }, null, [], 0), style, DEFAULT_PREFS, null);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
const verseEnds = (s: string) => (s.match(/\.\]/g) ?? []).length;

const DAY = '2026-12-17';
const RANGE0 = '27-Nov.-2025..6-Jan.-2028';
/** A picker shot: the row and its cycle, its lines (`shown`), and the left list's rows (`around`, the row at `at`; book
 *  headers left out). */
type Row = { iso: string; label: string; cycle: Cycle; shown: string[][]; around: string[]; at: number };
// b174-1-picker.png: Vayeitzei 2025 to B'shalach 2026 (Sh'mot's header left out)
const VAYISHLACH: Row = { iso: '2025-12-06', label: 'Vayishlach', cycle: 2,
  shown: [['Torah readings (Vayishlach)', 'Shabbat Triennial year 2', 'Shabbat afternoon (Vayeishev)', 'Weekday'],
    ['Haftarah readings (Vayishlach)', 'Haftarah: (Obadiah 1:1-1:21)', 'Haftarah: (Hosea 11:7-12:12-some Ashkenazim)']],
  around: ['Vayeitzei 29-Nov-2025', 'Vayishlach 6-Dec-2025', 'Vayeishev 13-Dec-2025', 'Chanukah 15-Dec-2025 > 22-Dec-2025', 'Mikeitz 20-Dec-2025',
    'Vayigash 27-Dec-2025', 'Fast of Tevet 30-Dec-2025', 'Vaychi 3-Jan-2026', "Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026",
    'Rosh Chodesh Shevat 19-Jan-2026', 'Bo 24-Jan-2026', "B'shalach 31-Jan-2026"], at: 1 };
// b174-2-picker.png: B'har+B'chukotai to Mattot+Masei 2026 (B'midbar's header left out)
const NASSO: Row = { iso: '2026-05-30', label: 'Nasso', cycle: 2,
  shown: [['Torah readings (Nasso)', 'Shabbat Triennial year 2', "Shabbat afternoon (B'ha'alotcha)", 'Weekday (Num 4:21-4:33)', 'Weekday (Num 4:21-4:37)'],
    ['Haftarah readings (Nasso)', 'Haftarah']],
  around: ["B'har+B'chukotai 9-May-2026", "B'midbar 16-May-2026", 'Rosh Chodesh Sivan 17-May-2026', 'Shavuot 22-May-2026/23-May-2026', 'Nasso 30-May-2026',
    "B'ha'alotcha 6-Jun-2026", "Sh'lach 13-Jun-2026", 'Rosh Chodesh Tammuz 15-Jun-2026/16-Jun-2026', 'Korach 20-Jun-2026', 'Chukkat+Balak 27-Jun-2026',
    'Fast of Tammuz 2-Jul-2026', 'Pinchas 4-Jul-2026', 'Mattot+Masei 11-Jul-2026'], at: 4 };
// b174-3-picker.png: Sh'mot to Vayakhel+P'kudei 2026 (Sh'mot's header left out)
const SHMOT: Row = { iso: '2026-01-10', label: "Sh'mot", cycle: 2,
  shown: [["Torah readings (Sh'mot)", 'Shabbat Triennial year 2', "Shabbat afternoon (Va'eira)", 'Weekday'], ["Haftarah readings (Sh'mot)", 'Haftarah: Ashkenazim', 'Haftarah: Sephardim']],
  around: ["Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026", 'Rosh Chodesh Shevat 19-Jan-2026', 'Bo 24-Jan-2026', "B'shalach 31-Jan-2026", 'Yitro 7-Feb-2026',
    'Mishpatim 14-Feb-2026', 'Rosh Chodesh Adar 17-Feb-2026/18-Feb-2026', "T'rumah 21-Feb-2026", "T'tzaveh 28-Feb-2026", 'Fast of Esther 2-Mar-2026',
    'Purim 3-Mar-2026', 'Ki Tissa 7-Mar-2026', "Vayakhel+P'kudei 14-Mar-2026"], at: 0 };
const ROWS = [VAYISHLACH, NASSO, SHMOT];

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
const VAYISHLACH_R = ['GEN34:1-34:4', 'GEN34:5-34:12', 'GEN34:13-34:17', 'GEN34:18-34:23', 'GEN34:24-34:31', 'GEN35:1-35:11', 'GEN35:12-35:15', 'GEN35:12-35:15'];
const NASSO_R = ['NUM5:11-5:15', 'NUM5:16-5:26', 'NUM5:27-6:4', 'NUM6:5-6:8', 'NUM6:9-6:15', 'NUM6:16-6:21', 'NUM6:22-6:27', 'NUM6:22-6:27'];
const SHMOT_R = ['EXO3:1-3:6', 'EXO3:7-3:10', 'EXO3:11-3:15', 'EXO3:16-3:22', 'EXO4:1-4:5', 'EXO4:6-4:9', 'EXO4:10-4:17', 'EXO4:14-4:17'];
const T2 = 'Shabbat Triennial year 2';
const CASES: Case[] = [
  { k: '1-vayishlach-triennial-2', f: 'b174-1-vayishlach-triennial-2-cm.txt', bytes: 107549, last: 2766, ends: 50,
    sha: 'a5ee0dd3f0276969c1a8c1ed7697cc53c878796dd16085f32464481e38b94141', tabs: tabs(VAYISHLACH_R), labels: SEVEN, top: top('Gen', VAYISHLACH_R),
    row: VAYISHLACH, text: T2, details: det('Vayishlach: Shabbat Triennial year 2', VAYISHLACH_R),
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat', cycle: 0 },
      { text: T2, iso: '2025-11-29', label: 'Vayeitzei' }, { text: T2, iso: '2025-12-13', label: 'Vayeishev' }] },
  { k: '2-nasso-triennial-2', f: 'b174-2-nasso-triennial-2-cm.txt', bytes: 112341, last: 2882, ends: 54,
    sha: '6b4fef4f08a9e957e4d1930792d719581ffdb414c59e1f6858c1221ffee71856', tabs: tabs(NASSO_R), labels: SEVEN, top: top('Num', NASSO_R),
    row: NASSO, text: T2, details: det('Nasso: Shabbat Triennial year 2', NASSO_R),
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat', cycle: 0 },
      { text: T2, iso: '2026-05-16', label: "B'midbar" }, { text: T2, iso: '2026-06-06', label: "B'ha'alotcha" }] },
  { k: '3-shmot-triennial-2', f: 'b174-3-shmot-triennial-2-cm.txt', bytes: 114903, last: 2968, ends: 43,
    sha: 'cf440a70d5a4487788c8bad2d06789c156a812446d704ba5e886035db7ebacaf', tabs: tabs(SHMOT_R), labels: SEVEN, top: top('Exo', SHMOT_R),
    row: SHMOT, text: T2, details: det("Sh'mot: Shabbat Triennial year 2", SHMOT_R),
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat', cycle: 0 },
      { text: T2, iso: '2026-01-03', label: 'Vaychi' }, { text: T2, iso: '2026-01-17', label: "Va'eira" }] },
];
/** neighbour lines that are reference goldens themselves: ours sings each byte for byte (a second, independent anchor) */
const GOLDEN_NEIGHBOURS: [string, Other, string, string?][] = [
  ['1-vayishlach-triennial-2', { text: T2, iso: '2025-11-29', label: 'Vayeitzei' }, 'b115-2-vayeitzei-tri2.txt'],
  ['1-vayishlach-triennial-2', { text: 'Shabbat Triennial year 3', cycle: 3 }, 'b173-3-vayishlach-triennial-3-cm.txt'],
  // the same row's Annual line in Idelsohn (b110-2)
  ['1-vayishlach-triennial-2', { text: 'Shabbat', cycle: 0 }, 'b110-2-vayishlach-shabbat.txt', IDELSOHN],
  ['2-nasso-triennial-2', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b161-3-nasso-triennial-1-cm.txt'],
  ['2-nasso-triennial-2', { text: T2, iso: '2026-05-16', label: "B'midbar" }, 'b164-2-bmidbar-triennial-2-cm.txt'],
  ['2-nasso-triennial-2', { text: T2, iso: '2026-06-06', label: "B'ha'alotcha" }, 'b163-3-behaalotcha-triennial-2-cm.txt'],
  ['2-nasso-triennial-2', { text: 'Shabbat', cycle: 0 }, 'b112-1-nasso-shabbat.txt', IDELSOHN],
  ['3-shmot-triennial-2', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b169-1-shmot-triennial-1-cm.txt'],
  ['3-shmot-triennial-2', { text: 'Shabbat Triennial year 3', cycle: 3 }, 'b165-1-shmot-triennial-3-cm.txt'],
  ['3-shmot-triennial-2', { text: T2, iso: '2026-01-03', label: 'Vaychi' }, 'b146-5-vaychi-triennial-2-cm.txt'],
  ['3-shmot-triennial-2', { text: T2, iso: '2026-01-17', label: "Va'eira" }, 'b168-2-vaeira-triennial-2-cm.txt'],
  ['3-shmot-triennial-2', { text: 'Shabbat', cycle: 0 }, 'b106-4-shmot-shabbat.txt', IDELSOHN],
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => line(c.row.iso, c.row.label, c.text, c.row.cycle);
const otherOf = (c: Case, n: Other) => line(n.iso ?? c.row.iso, n.label ?? c.row.label, n.text, n.cycle ?? c.row.cycle);
const rangeOn = (day: string, o = 0) => pickerRange(absFromIso(day), o, 'diaspora');
const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const rowsIn = (day: string) => { const r = rangeOn(day); return pickerRows(r.from, r.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`); };
const groupsOf = (row: Row, cy: Cycle = row.cycle) => rowOf(row.iso, row.label, cy).groups.map((g) => [g.title, ...g.items.map((i) => i.label)]);
const linesOn = (row: Row, cy: Cycle) => rowOf(row.iso, row.label, cy).groups[0].items.map((i) => i.label);

describe('b174: phase 2, three Triennial year 2 readings whole in Common Melody', () => {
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
      // What you hear (b174-*-style.png): one melody box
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
  it('the range and rows each pick was made in, on capture day 2026-12-17 (pinned, not the clock)', () => {
    expect(lab(rangeOn(DAY))).toBe(RANGE0);
    for (const row of ROWS) {
      const rs = rowsIn(DAY), i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} ${row.iso}`).toEqual(row.around);
    }
    // Vayishlach's shot starts the list at Vayeitzei 29-Nov-2025: the range's first row
    expect(rowsIn(DAY)[0]).toBe('Vayeitzei 29-Nov-2025');
    // red: the day before shows another default range, and so do the neighbouring offsets
    expect(lab(rangeOn('2026-12-16'))).toBe('26-Nov.-2025..5-Jan.-2028');
    for (const other of [-1, 1]) expect(lab(rangeOn(DAY, other)), `offset ${other}`).not.toBe(RANGE0);
  });
  it("the cycle dropdown: each item's line exists only with Triennial year 2", () => {
    for (const c of CASES) {
      expect(linesOn(c.row, c.row.cycle)).toContain(c.text);
      for (const cy of ([0, 1, 2, 3] as const).filter((x) => x !== c.row.cycle)) expect(linesOn(c.row, cy), `${c.k} cycle ${cy}`).not.toContain(c.text);
    }
  });
  it('pinned equal: neighbour lines that are door goldens (b115-2, b173-3, b161-3, b164-2, b163-3, b169-1, b165-1, b146-5, b168-2; b110-2, b112-1 and b106-4 in Idelsohn) are sung byte for byte', () => {
    for (const [k, n, g, st] of GOLDEN_NEIGHBOURS) {
      const c = caseOf(k), o = otherOf(c, n);
      expect(c.neighbours, k).toContainEqual(n);
      expect(report(play(o, st ? styleOf(o, st) : styleOf(o)), golden(g)), `${k} vs ${g}`).toBe('byte-identical');
    }
  });
  it('red: a golden against another melody, or a neighbour line (another cycle year or Annual, the row before or after), is not byte-identical', () => {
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
      const call = play(optOf(c)), g = golden(c.f), at = Math.min(2000, call.length >> 1);
      const flipped = call.slice(0, at) + (call[at] === 'A' ? 'B' : 'A') + call.slice(at + 1);
      expect(report(call, g), c.k).toBe('byte-identical');
      expect(report(flipped, g), c.k).not.toBe('byte-identical');
    }
  });
}, 600000);
