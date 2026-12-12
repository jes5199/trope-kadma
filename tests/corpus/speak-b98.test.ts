// THE b98 GATE (reference batch 98, 2026-12-11: tt-handoff/shots/b98/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b98-*). The greedy verify plan (docs/verify-plan.md): four whole readings, each in the melody its
// *-style.png shows. TT6 6.0.422 under Wine, Diaspora, the default range, a fresh launch per capture, defaults (Accent
// blank), every tab ticked (*-top.png), toolbar Play from the first tab's w1 to the end. Each reading is opened from the
// picker row, cycle and line its *-picker.png shows (rowOptions, Details = our tabs), one speak call.
//   1  Vayigash 27-Dec-2025 "Shabbat" (Gen 44:18-47:27, 8 tabs), Moroccan (Idelsohn)          209,341 B  marks 0..5247
//   2  Pesach 2-Apr-2026 > 9-Apr-2026 "Haftarah: Pesach Day 1" (Jos 3:5-7, 5:2-6:1, 6:27), Propis 50,104 B  marks 0..1301
//   3  Shoftim 15-Aug-2026 "Haftarah" (Isa 51:12-52:12), Propis                               49,640 B  marks 0..1289
//   4  Ki Teitzei 22-Aug-2026, cycle "Triennial reading - year 2", "Shabbat Triennial year 2" (Deu 23:8-24:13), Schubert
//                                                                                            74,433 B  marks 0..1922
// Item 1 differed from our call (0..5248, 209,373: one mark too many at Gen 45:23) and is byte for byte after R-PREPOS-75;
// items 2-4 byte for byte at the first run. docs/OBSERVED.md "reference batch 98".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { absFromIso } from '../../src/core/calendar/hebrew';
import { pickerRows, pickerRange, rangeLabel, rowOptions, openTarget, type Cycle } from '../../src/core/calendar/picker';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { DEFAULT_PREFS, resolveSelection } from '../../src/ui/store';
import { playSpan, readerChant } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';
import { PREPOS_75 } from '../../src/core/syllables/syllabify';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const CM = 'Ashkenazic - Common Melody', IDELSOHN = 'Sephardic - Moroccan - (Idelsohn)', PROPIS = 'Ashkenazic - Propis';
const SCHUBERT = 'Ashkenazic - Schubert';
const CAPTURE_DAY = absFromIso('2026-12-11');

/** The row `label` on `iso`, Diaspora, All readings, the cycle dropdown on `cycle`: its line labels. */
function lines(iso: string, label: string, cycle: Cycle) {
  const c = absFromIso(iso);
  const row = pickerRows(c - 1200, c + 400, 'diaspora', 'all').find((x) => x.label === label && x.abs === c);
  if (!row) throw new Error(`no ${label} row on ${iso}`);
  const reading = sedrot.find((r) => r.name === row.reading)!;
  return { reading, items: rowOptions(row, reading, 'diaspora', { cycle, annualMaftir: false }).groups.flatMap((g) => g.items) };
}

type Case = { k: string; f: string; style: string; bytes: number; last: number; ends: number; sha: string; tabs: string[];
  iso: string; label: string; cycle: Cycle; text: string;
  /** the lines the shot shows, top to bottom; `window` when the list is scrolled (a run of the list, not its top) */
  rowLines: string[]; window?: boolean; neighbour: string; other: string };
const CASES: Case[] = [
  { k: '1-vayigash-moroccan', f: 'b98-1-vayigash-moroccan.txt', style: IDELSOHN, bytes: 209341, last: 5247, ends: 109,
    sha: '6b930ae759578fd7a2ce3d6ed72bcac077c8201ba8204928c14360601cfeecbc', iso: '2025-12-27', label: 'Vayigash', cycle: 0, text: 'Shabbat',
    tabs: ['KOHEN=GEN44:18-44:30', 'LEVI=GEN44:31-45:7', 'SHLISHI=GEN45:8-45:18', 'REVII=GEN45:19-45:27', 'CHAMISHI=GEN45:28-46:27', 'SHISHI=GEN46:28-47:10',
      'SHVII=GEN47:11-47:27', 'MAFTIR=GEN47:25-47:27'],
    rowLines: ['Shabbat', 'Shabbat afternoon (Vaychi)', 'Weekday', 'Haftarah'], neighbour: 'Weekday', other: CM },
  { k: '2-pesach1-haf-propis', f: 'b98-2-pesach1-haf-propis.txt', style: PROPIS, bytes: 50104, last: 1301, ends: 19,
    sha: '71c72ccdf541657bcec525cfde483608f4b24be0b2ec377da601b1aa83c070d2', iso: '2026-04-02', label: 'Pesach', cycle: 0,
    text: 'Haftarah: Pesach Day 1', tabs: ['R1=JOS3:5-3:7', 'R2=JOS5:2-5:15', 'R3=JOS6:1-6:1', 'R4=JOS6:27-6:27'], window: true,
    rowLines: ['Diaspora - Day 1 (Weekday)', 'Diaspora - Day 2', 'Diaspora - Intermed. Day 1 (on Shabbat)', 'Diaspora - Intermed. Day 2 (on Sunday)',
      'Diaspora - Intermed. Day 3 (on Monday)', 'Diaspora - Intermed. Day 4', 'Diaspora - Day 7 (Weekday)', 'Diaspora - Day 8 (Weekday)',
      "Shabbat afternoon (Sh'mini)", 'Haftarah: Pesach Day 1', 'Haftarah: Pesach Day 2', 'Haftarah: Pesach Shabbat Chol HaMoed (Most congregations)'],
    neighbour: 'Haftarah: Pesach Day 2', other: CM },
  { k: '3-shoftim-haf-propis', f: 'b98-3-shoftim-haf-propis.txt', style: PROPIS, bytes: 49640, last: 1289, ends: 24,
    sha: 'd9333a4bcd5547524145c335b5ba61c9bb115dfc176cacc01aec7549a35da73d', iso: '2026-08-15', label: 'Shoftim', cycle: 0, text: 'Haftarah',
    tabs: ['R1=ISA51:12-52:12'], rowLines: ['Shabbat', 'Shabbat afternoon (Ki Teitzei)', 'Weekday', 'Haftarah'], neighbour: 'Weekday', other: CM },
  { k: '4-kiteitzei-tri2-schubert', f: 'b98-4-kiteitzei-tri2-schubert.txt', style: SCHUBERT, bytes: 74433, last: 1922, ends: 36,
    sha: 'e7d561ed0b370172995dacb6324446c1b685e429708ee3460499d5d761281134', iso: '2026-08-22', label: 'Ki Teitzei', cycle: 2,
    text: 'Shabbat Triennial year 2',
    tabs: ['KOHEN=DEU23:8-23:12', 'LEVI=DEU23:13-23:15', 'SHLISHI=DEU23:16-23:19', 'REVII=DEU23:20-23:24', 'CHAMISHI=DEU23:25-24:4', 'SHISHI=DEU24:5-24:9',
      'SHVII=DEU24:10-24:13', 'MAFTIR=DEU24:10-24:13'],
    rowLines: ['Shabbat Triennial year 2', 'Shabbat afternoon (Ki Tavo)', 'Weekday', 'Haftarah',
      "Haftarah for 14th of Elul (with R'eh Haftarah - some congregations)"], neighbour: 'Weekday', other: CM },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
function optOf(c: Case, text = c.text, cycle: Cycle = c.cycle): SedrotOption {
  const l = lines(c.iso, c.label, cycle), it = l.items.find((i) => i.label === text);
  if (!it) throw new Error(`no line ${text}`);
  const r = resolveSelection(sedrot, openTarget(l.reading, it)!);
  if (!r.ok) throw new Error(r.message);
  return r.option;
}
const styleOf = (o: SedrotOption, name: string): Style => chosenStyle(styles, styleType(o.type), name)!;
/** The toolbar's Play with nothing selected on the first tab, every tab ticked: the whole call. */
const run = (c: Case, o: SedrotOption = optOf(c), style: Style = styleOf(o, c.style)) => {
  const r = readerChant(db, o, tabParts(o)[0].key, {}, playSpan({ kind: 'play' }, null, [], 0), style, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
const verseEnds = (s: string) => (s.match(/\.\]/g) ?? []).length;

describe('b98: four whole readings, each in its melody (the greedy verify plan)', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k} opens the tabs its Details show, from a row listing the lines its picker shot shows`, () => {
      const ls = lines(c.iso, c.label, c.cycle).items.map((i) => i.label.trimEnd());
      if (c.window) { const i = ls.indexOf(c.rowLines[0]); expect(ls.slice(i, i + c.rowLines.length)).toEqual(c.rowLines); }
      else expect(ls).toEqual(c.rowLines);
      const o = optOf(c);
      expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).toEqual(c.tabs);
      expect(styleOf(o, c.style).name.trim()).toBe(c.style.trim());
    });
    it(`BYTE GATE: ${c.k}`, () => {
      const o = run(c), g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
  }
}, 600000);

describe('b98: four whole readings (reds and controls)', () => {
  it('positive control: the four goldens are four different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('the range each pick was made in, from the capture day (pinned, not the clock), and the rows around each', () => {
    const r = pickerRange(CAPTURE_DAY, 0);
    expect(`${rangeLabel(r.from)}..${rangeLabel(r.to)}`).toBe('21-Nov.-2025..31-Dec.-2027');
    const rows = pickerRows(r.from, r.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`);
    const around = (row: string) => { const i = rows.indexOf(row); expect(i, row).toBeGreaterThan(0); return rows.slice(i - 1, i + 2); };
    expect(around('Vayigash 27-Dec-2025')).toEqual(['Mikeitz 20-Dec-2025', 'Vayigash 27-Dec-2025', 'Fast of Tevet 30-Dec-2025']);
    expect(around('Pesach 2-Apr-2026 > 9-Apr-2026')).toEqual(['Tzav 28-Mar-2026', 'Pesach 2-Apr-2026 > 9-Apr-2026', "Sh'mini 11-Apr-2026"]);
    expect(around('Shoftim 15-Aug-2026')).toEqual(['Rosh Chodesh Elul 13-Aug-2026/14-Aug-2026', 'Shoftim 15-Aug-2026', 'Ki Teitzei 22-Aug-2026']);
    expect(around('Ki Teitzei 22-Aug-2026')).toEqual(['Shoftim 15-Aug-2026', 'Ki Teitzei 22-Aug-2026', 'Ki Tavo 29-Aug-2026']);
  });
  it('red: a golden against a neighbour melody, a neighbour line or (item 4) the annual cycle is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), s = styleOf(o, c.other);
      expect(s.name.trim(), c.k).toBe(c.other);
      expect(run(c, o, s) === golden(c.f), `${c.k} vs ${c.other}`).toBe(false);
      const n = optOf(c, c.neighbour);
      expect(run(c, n, styleOf(n, c.style)) === golden(c.f), `${c.k} vs ${c.neighbour}`).toBe(false);
    }
    const c4 = caseOf('4-kiteitzei-tri2-schubert'), y1 = optOf(c4, 'Shabbat Triennial year 1', 1);
    expect(tabParts(y1).map((t) => t.raw)[0]).not.toBe('DEU23:8-23:12');
    expect(run(c4, y1, styleOf(y1, SCHUBERT)) === golden(c4.f), 'tri2 vs tri1').toBe(false);
    // the gate's own comparison goes red on a one-byte change
    const c2 = caseOf('2-pesach1-haf-propis'), call = run(c2), g2 = golden(c2.f), flipped = call.slice(0, 3000) + (call[3000] === 'A' ? 'B' : 'A') + call.slice(3001);
    expect(report(call, g2)).toBe('byte-identical');
    expect(report(flipped, g2)).not.toBe('byte-identical');
  });
}, 600000);

const marksAt = (s: string, ns: number[]) => { const m = splitMarks(s).marks; return ns.map((n) => m[n]); };
const body = (m: string) => m.replace(/^\[:index mark \d+\]/, '');
/** [ours from, ours to, golden from, golden to) runs where the two differ, re-aligned after each (20 equal marks) */
function diffRuns(o: string, g: string): number[][] {
  const a = splitMarks(o).marks.map(body), b = splitMarks(g).marks.map(body);
  let i = 0, j = 0; const runs: number[][] = [];
  while (i < a.length || j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    let best: number[] | null = null;
    for (let d = 1; d < 40 && !best; d++) for (let x = 0; x <= d && !best; x++) {
      const ii = i + x, jj = j + d - x;
      if (a.slice(ii, ii + 20).every((m, k) => m === b[jj + k])) best = [ii, jj];
    }
    if (!best) { runs.push([i, a.length, j, b.length]); break; }
    runs.push([i, best[0], j, best[1]]); [i, j] = best;
  }
  return runs;
}
describe('b98 item 1: R-PREPOS-75', () => {
  it('R-PREPOS-75: Gen 45:23 14NO75&:)O44T (telisha gedola, a 75 on NO) sings `N O S | JH \'O`, its shewa silent', () => {
    const c = caseOf('1-vayigash-moroccan'), g = marksAt(golden(c.f), [1852, 1853, 1854]);
    expect(g).toEqual(['[:index mark 1852][JH<163,>-]', '[:index mark 1853][N <0,220>O <326,220>S <0,220> ]', "[:index mark 1854][JH<10,>'O <978,196>-] "]);
    expect(marksAt(run(c), [1852, 1853, 1854])).toEqual(g);
  });
  it('control: the same verse\'s NO35&:)I73YM (a 35, tipcha) is vocal in the golden and in ours, `N O | S AX | JH \'IY M`', () => {
    const c = caseOf('1-vayigash-moroccan'), g = marksAt(golden(c.f), [1830, 1831, 1832]);
    expect(g).toEqual(['[:index mark 1830][N <0,233>O <326,233> ]', '[:index mark 1831][S <0,233>AX<122,233> ]', "[:index mark 1832][JH<10,>'IY<326,220>M <0,220> ]"]);
    expect(marksAt(run(c), [1830, 1831, 1832])).toEqual(g);
  });
  it('red: the rule off moves exactly its own mark and gives our old call (0..5248, 209,373)', () => {
    const c = caseOf('1-vayigash-moroccan'), g = golden(c.f);
    expect(diffRuns(run(c), g)).toEqual([]);
    PREPOS_75.on = false;
    let o: string;
    try { o = run(c); } finally { PREPOS_75.on = true; }
    expect(diffRuns(o, g)).toEqual([[1853, 1855, 1853, 1854]]);
    expect(marksAt(o, [1853, 1854])).toEqual(['[:index mark 1853][N <0,220>O <326,220> ]', '[:index mark 1854][S <0,220>AX<122,220> ]']);
    expect([splitMarks(o).marks.length - 1, o.length]).toEqual([5248, 209373]);
    expect(firstDiff(o, g)?.mark).toBe(1853);
  });
}, 600000);
