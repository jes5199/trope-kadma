// THE b176 GATE (reference batch 176, reference #53511, 2026-12-17: tt-handoff/shots/b176/README.txt, SHA256SUMS verified (22 files);
// copies in tests/fixtures/golden/b176-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in
// "Ashkenazic - Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is
// Verified in Common Melody too. TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab
// ticked, toolbar Play from the first tab's w1 to the end, one speak call each. All readings, Diaspora, the default range
// 27-Nov.-2025..6-Jan.-2028. CAPTURE DAY 2026-12-17 (pinned, not the clock). Triennial items: the row selected first, then
// the cycle dropdown. Each is opened from the picker row and line *-picker.png shows (rowOptions, Details = our tabs,
// *-top.png = the tab row).
//   1  R'eh 8-Aug-2026 (Triennial year 3) "Shabbat Triennial year 3" (Deu 15:1-16:17, Shvii and Maftir both 16:13-17)  119,545 B  marks 0..3104
//   2  Pinchas 4-Jul-2026 (Triennial year 1) "Shabbat Triennial year 1" (Num 25:10-26:51, Maftir 26:48-51)            118,937 B  marks 0..3067
//   3  D'varim 18-Jul-2026 (Annual) "Shabbat - Sheni at v1:11" (Deu 1:1-3:22, Kohen 1:1-10, Levi 1:11-21)              263,522 B  marks 0..6768
// Results: docs/OBSERVED.md "reference batch 176".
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

const DAY = '2026-12-17';
const RANGE0 = '27-Nov.-2025..6-Jan.-2028';
/** A picker shot: the range offset, the row and its cycle, its lines, and the left list's rows (`around`, the row at `at`;
 *  book headers left out). */
type Row = { offset: number; range: string; iso: string; label: string; cycle: Cycle; shown: string[][]; around: string[]; at: number };
// b176-1-picker.png: Va'etchanan to Sukkot 2026
const REH: Row = { offset: 0, range: RANGE0, iso: '2026-08-08', label: "R'eh", cycle: 3,
  shown: [["Torah readings (R'eh)", 'Shabbat Triennial year 3', 'Shabbat afternoon (Shoftim)', 'Weekday'], ["Haftarah readings (R'eh)", 'Haftarah']],
  around: ["Va'etchanan 25-Jul-2026", 'Eikev 1-Aug-2026', "R'eh 8-Aug-2026", 'Rosh Chodesh Elul 13-Aug-2026/14-Aug-2026', 'Shoftim 15-Aug-2026',
    'Ki Teitzei 22-Aug-2026', 'Ki Tavo 29-Aug-2026', 'Nitzavim+Vayeilech 5-Sep-2026', 'Rosh Hashanah 12-Sep-2026/13-Sep-2026', 'Fast of Gedalia 14-Sep-2026',
    "Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026', "V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026", 'Sukkot 26-Sep-2026 > 1-Oct-2026'], at: 2 };
// b176-2-picker.png and b176-3-picker.png: Pinchas to Nitzavim+Vayeilech 2026 (D'varim's book header left out)
const AROUND_PINCHAS = ['Pinchas 4-Jul-2026', 'Mattot+Masei 11-Jul-2026', 'Rosh Chodesh Av 15-Jul-2026', "D'varim 18-Jul-2026", "Tisha B'Av 23-Jul-2026",
  "Va'etchanan 25-Jul-2026", 'Eikev 1-Aug-2026', "R'eh 8-Aug-2026", 'Rosh Chodesh Elul 13-Aug-2026/14-Aug-2026', 'Shoftim 15-Aug-2026',
  'Ki Teitzei 22-Aug-2026', 'Ki Tavo 29-Aug-2026', 'Nitzavim+Vayeilech 5-Sep-2026'];
const PINCHAS: Row = { offset: 0, range: RANGE0, iso: '2026-07-04', label: 'Pinchas', cycle: 1,
  shown: [['Torah readings (Pinchas)', 'Shabbat Triennial year 1', 'Shabbat afternoon (Mattot)', 'Weekday'],
    ['Haftarah readings (Pinchas)', 'Haftarah: After 17th of Tammuz']], around: AROUND_PINCHAS, at: 0 };
const DVARIM: Row = { offset: 0, range: RANGE0, iso: '2026-07-18', label: "D'varim", cycle: 0,
  shown: [["Torah readings (D'varim)", 'Shabbat', 'Shabbat - Sheni at v1:11', "Shabbat afternoon (Va'etchanan)", 'Weekday'],
    ["Haftarah readings (D'varim)", 'Haftarah - Eichah Melody', 'Haftarah - Standard melody']], around: AROUND_PINCHAS, at: 3 };
const ROWS = [REH, PINCHAS, DVARIM];

/** A line to sing instead: of the same row on another cycle, or of another row (in another location). */
type Other = { text: string; cycle?: Cycle; iso?: string; label?: string; loc?: Locale };
type Case = { k: string; f: string; bytes: number; last: number; ends: number; sha: string; tabs: string[]; top: string[];
  details: string[]; row: Row; text: string;
  /** neighbour lines that sing another string (red) */
  neighbours: Other[] };
const SEVEN = ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir'];
const RULE = '---------------------';
const det = (head: string, ranges: string[], names = ['Kohen', 'Levi', 'Shlishi', 'Revii', 'Chamishi', 'Shishi', 'Shvii', 'Maftir']) =>
  [head, 'Torah', RULE, ...ranges.map((r, i) => `${names[i]}: ${r}`)];
const tabs = (rs: string[], keys = ['KOHEN', 'LEVI', 'SHLISHI', 'REVII', 'CHAMISHI', 'SHISHI', 'SHVII', 'MAFTIR']) => rs.map((r, i) => `${keys[i]}=${r}`);
const top = (book: string, rs: string[]) => rs.map((r) => { const [a, b] = r.replace(/^[A-Z0-9]{3}/, '').split('-'); return `${book}. ${a}-${b}`; });
// the request lists DEU16:13-16:17 twice: b176-1-picker.png (Shvii and Maftir) and b176-1-top.png (Sh'vi'i and Maftir) both show it
const REH_R = ['DEU15:1-15:6', 'DEU15:7-15:11', 'DEU15:12-15:18', 'DEU15:19-15:23', 'DEU16:1-16:8', 'DEU16:9-16:12', 'DEU16:13-16:17', 'DEU16:13-16:17'];
const PINCHAS_R = ['NUM25:10-25:12', 'NUM25:13-25:15', 'NUM25:16-26:4', 'NUM26:5-26:11', 'NUM26:12-26:22', 'NUM26:23-26:34', 'NUM26:35-26:51', 'NUM26:48-26:51'];
const DVARIM_R = ['DEU1:1-1:10', 'DEU1:11-1:21', 'DEU1:22-1:38', 'DEU1:39-2:1', 'DEU2:2-2:30', 'DEU2:31-3:14', 'DEU3:15-3:22', 'DEU3:20-3:22'];
const CASES: Case[] = [
  { k: '1-reh-triennial-3', f: 'b176-1-reh-triennial-3-cm.txt', bytes: 119545, last: 3104, ends: 45,
    sha: '09520e33d632890c733895860d7465f1bc9db1766b08c2efa842d785b4a3b8ad', tabs: tabs(REH_R), top: top('Deu', REH_R),
    details: det("R'eh: Shabbat Triennial year 3", REH_R), row: REH, text: 'Shabbat Triennial year 3',
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 3', iso: '2026-08-01', label: 'Eikev' }, { text: 'Shabbat Triennial year 3', iso: '2026-08-15', label: 'Shoftim' }] },
  { k: '2-pinchas-triennial-1', f: 'b176-2-pinchas-triennial-1-cm.txt', bytes: 118937, last: 3067, ends: 64,
    sha: '97afb6daf138c9f5874980779a54766320db0568eed917caee37af7da7decbce', tabs: tabs(PINCHAS_R), top: top('Num', PINCHAS_R),
    details: det('Pinchas: Shabbat Triennial year 1', PINCHAS_R), row: PINCHAS, text: 'Shabbat Triennial year 1',
    neighbours: [{ text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 1', iso: '2026-06-27', label: 'Chukkat+Balak' }, { text: 'Shabbat Triennial year 1', iso: '2026-07-11', label: 'Mattot+Masei' }] },
  { k: '3-dvarim-sheni-at-v1-11', f: 'b176-3-dvarim-sheni-at-v1-11-cm.txt', bytes: 263522, last: 6768, ends: 108,
    sha: 'f46e6ad4149ce2a831d702da78c4d781931352b7e751703ec0c87ea0cea25460', tabs: tabs(DVARIM_R), top: top('Deu', DVARIM_R),
    details: det("D'varim: Shabbat - Sheni at v1:11", DVARIM_R), row: DVARIM, text: 'Shabbat - Sheni at v1:11',
    neighbours: [{ text: 'Shabbat', cycle: 0 }, { text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat Triennial year 3', cycle: 3 },
      { text: 'Shabbat', iso: '2026-07-11', label: 'Mattot+Masei' }, { text: 'Shabbat', iso: '2026-07-25', label: "Va'etchanan" }] },
];
/** neighbour lines that are reference goldens themselves: ours sings each byte for byte (a second, independent anchor) */
const GOLDEN_NEIGHBOURS: [string, Other, string, string?][] = [
  ['1-reh-triennial-3', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b172-1-reh-triennial-1-cm.txt'],
  ['1-reh-triennial-3', { text: 'Shabbat Triennial year 3', iso: '2026-08-01', label: 'Eikev' }, 'b169-4-eikev-triennial-3-cm.txt'],
  ['1-reh-triennial-3', { text: 'Shabbat Triennial year 3', iso: '2026-08-15', label: 'Shoftim' }, 'b165-3-shoftim-triennial-3-cm.txt'],
  ['2-pinchas-triennial-1', { text: 'Shabbat', cycle: 0 }, 'b116-1-pinchas-shabbat.txt', IDELSOHN],
  ['3-dvarim-sheni-at-v1-11', { text: 'Shabbat', cycle: 0 }, 'b92-5-dvarim-shabbat.txt', IDELSOHN],
  ['3-dvarim-sheni-at-v1-11', { text: 'Shabbat Triennial year 2', cycle: 2 }, 'b153-5-dvarim-triennial-2-cm.txt'],
  ['3-dvarim-sheni-at-v1-11', { text: 'Shabbat Triennial year 3', cycle: 3 }, 'b158-3-dvarim-triennial-3-cm.txt'],
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => line(c.row.iso, c.row.label, c.text, c.row.cycle);
const otherOf = (c: Case, n: Other) => line(n.iso ?? c.row.iso, n.label ?? c.row.label, n.text, n.cycle ?? c.row.cycle, n.loc ?? 'diaspora');
const rangeOn = (day: string, o: number) => pickerRange(absFromIso(day), o, 'diaspora');
const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const rowsIn = (day: string, o: number) => { const r = rangeOn(day, o); return pickerRows(r.from, r.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`); };
const groupsOf = (row: Row, cy: Cycle = row.cycle) => rowOf(row.iso, row.label, cy).groups.map((g) => [g.title, ...g.items.map((i) => i.label)]);
const linesOn = (row: Row, cy: Cycle) => rowOf(row.iso, row.label, cy).groups[0].items.map((i) => i.label);

describe('b176: phase 2, three readings whole in Common Melody', () => {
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
      expect(tabParts(o).map((t) => t.label)).toEqual(SEVEN);
      expect(tabParts(o).map((t) => tabLabel(t.range))).toEqual(c.top);
      const { reading, it: item } = itemOf(c.row.iso, c.row.label, c.text, c.row.cycle);
      expect(detailsText(reading, item).split('\n')).toEqual(c.details);
      expect(styleOf(o).name.trim()).toBe(CM);
      expect(typeLabel(styleType(o.type)), c.k).toBe('Torah');
      // What you hear (b176-*-style.png): one melody box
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
  it('the ranges and rows each pick was made in, on capture day 2026-12-17 (pinned, not the clock)', () => {
    for (const row of ROWS) {
      expect(lab(rangeOn(DAY, row.offset)), `${row.label} at ${row.offset}`).toBe(row.range);
      const rs = rowsIn(DAY, row.offset), i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} ${row.iso}`).toEqual(row.around);
    }
    // red: the neighbouring offsets are other ranges; the day before shows another default range
    for (const other of [-1, 1, 2, -2]) expect(lab(rangeOn(DAY, other)), `offset ${other}`).not.toBe(RANGE0);
    expect(lab(rangeOn('2026-12-16', 0))).toBe('26-Nov.-2025..5-Jan.-2028');
  });
  it('the cycle dropdown: each item\'s line exists only with its own cycle (Triennial year 3 and 1 for items 1-2, Annual for item 3)', () => {
    for (const c of CASES) {
      expect(linesOn(c.row, c.row.cycle)).toContain(c.text);
      for (const cy of ([0, 1, 2, 3] as const).filter((x) => x !== c.row.cycle)) expect(linesOn(c.row, cy), `${c.k} cycle ${cy}`).not.toContain(c.text);
    }
  });
  it(`pinned equal: neighbour lines that are door goldens (${GOLDEN_NEIGHBOURS.map((x) => x[2].split('-').slice(0, 2).join('-')).join(', ')}) are sung byte for byte`, () => {
    for (const [k, n, g, st] of GOLDEN_NEIGHBOURS) {
      const c = caseOf(k), o = otherOf(c, n);
      expect(c.neighbours, k).toContainEqual(n);
      expect(report(play(o, st ? styleOf(o, st) : styleOf(o)), golden(g)), `${k} vs ${g}`).toBe('byte-identical');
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
