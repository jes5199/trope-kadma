// THE b96 GATE (reference batch 96, 2026-12-11: tt-handoff/shots/b96/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b96-*). The greedy verify plan (docs/verify-plan.md): seven whole readings, each in the melody its
// *-style.png shows. TT6 6.0.422 under Wine, Diaspora, a fresh launch per capture, defaults (Accent blank), every tab
// ticked (*-top.png), toolbar Play from the first tab's w1 to the end. Each reading is opened from the picker row and line
// its *-picker.png shows (rowOptions, Details = our tabs), one speak call.
//   1  B'midbar 27-May-2028 "Haftarah" (Hos 2:1-22), Common Melody, the range +1 year           44,825 B  marks 0..1157
//   2  Pesach 2-Apr-2026 > 9-Apr-2026 "Haftarah: Pesach Day 8" (Isa 10:32-12:6), Chabad         45,429 B  marks 0..1165
//   3  T'tzaveh 20-Feb-2027 "Haftarah" (Eze 43:10-27), Common Melody                            44,935 B  marks 0..1170
//   4  Ki Tavo 29-Aug-2026 "Haftarah" (Isa 60:1-22), Common Melody                              44,466 B  marks 0..1142
//   5  T'rumah 21-Feb-2026 "Haftarah" (1Ki 5:26-6:13), Common Melody                            44,933 B  marks 0..1158
//   6  Tehillim only > Tehillim by Chapter > "Tehillim Chapter 37" (Ps 37:1-40), Syrian         41,889 B  marks 0..1073
//   7  Mishpatim 22-Feb-2025 "Haftarah" (Jer 34:8-22, 33:25-26), Rosowsky, the range -1 year    52,424 B  marks 0..1364
// Items 4 and 5 differed from our call at the first run (docs/OBSERVED.md "reference batch 96").
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { absFromIso } from '../../src/core/calendar/hebrew';
import { pickerRows, pickerRange, rangeLabel, rowOptions, openTarget } from '../../src/core/calendar/picker';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { DEFAULT_PREFS, resolveSelection } from '../../src/ui/store';
import { playSpan, readerChant } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';
import { HIRIQ_VAV } from '../../src/core/speak/generate';
import { LONG_SHEWA_CONJ } from '../../src/core/syllables/syllabify';
import { LENT_SPLIT } from '../../src/core/melody/allocate';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const CM = 'Ashkenazic - Common Melody', CHABAD = 'Ashkenazic - Chabad', SYRIAN = 'Sephardic - Syrian';
const ROSOWSKY = 'Ashkenazic - Rosowsky';
const CAPTURE_DAY = absFromIso('2026-12-11');

/** The row `label` on `iso`, Diaspora, All readings, Annual cycle: its line labels. */
function lines(iso: string, label: string) {
  const c = absFromIso(iso);
  const row = pickerRows(c - 1200, c + 400, 'diaspora', 'all').find((x) => x.label === label && x.abs === c);
  if (!row) throw new Error(`no ${label} row on ${iso}`);
  const reading = sedrot.find((r) => r.name === row.reading)!;
  return { reading, items: rowOptions(row, reading, 'diaspora', { cycle: 0, annualMaftir: false }).groups.flatMap((g) => g.items) };
}
/** Tehillim only: the row `label`, its lines. */
function tLines(label: string) {
  const row = pickerRows(CAPTURE_DAY - 400, CAPTURE_DAY + 400, 'diaspora', 'tehillim').find((x) => x.label === label);
  if (!row) throw new Error(`no ${label} row`);
  const reading = sedrot.find((r) => r.name === row.reading)!;
  return { reading, items: rowOptions(row, reading, 'diaspora', { cycle: 0, annualMaftir: false }).groups.flatMap((g) => g.items) };
}
function open(l: ReturnType<typeof lines>, text: string): SedrotOption {
  const it = l.items.find((i) => i.label === text);
  if (!it) throw new Error(`no line ${text}`);
  const r = resolveSelection(sedrot, openTarget(l.reading, it)!);
  if (!r.ok) throw new Error(r.message);
  return r.option;
}

type Case = { k: string; f: string; style: string; bytes: number; last: number; ends: number; sha: string; tabs: string[];
  /** a catalogue row on `iso`, or (no iso) Tehillim only's row `label` */ iso?: string; label: string; text: string;
  /** the lines the shot shows, top to bottom; `window` when the list is scrolled (a run of the list, not its top) */
  rowLines: string[]; window?: boolean; neighbour: string;
  /** another melody for the reading type ('' for Tehillim: Syrian is its only style) */ other: string };
const CASES: Case[] = [
  { k: '1-bmidbar-haf', f: 'b96-1-bmidbar-haf.txt', style: CM, bytes: 44825, last: 1157, ends: 22,
    sha: '0d94035f01f515c97e9b1dbe1753af01e872b78f6e5dacc17a3580763229ca55', tabs: ['R1=HOS2:1-2:22'], iso: '2028-05-27', label: "B'midbar", text: 'Haftarah',
    rowLines: ['Shabbat', 'Shabbat afternoon (Nasso: Num 4:21-4:33)', 'Shabbat afternoon (Nasso: Num 4:21-4:37)', 'Weekday', 'Haftarah'],
    neighbour: 'Weekday', other: CHABAD },
  { k: '2-pesach8-haf-chabad', f: 'b96-2-pesach8-haf-chabad.txt', style: CHABAD, bytes: 45429, last: 1165, ends: 25,
    sha: '316057548593ed90d62e4cd1b06983c4dda8ffc8001e7b5063e0711747c2be50', tabs: ['R1=ISA10:32-12:6'], iso: '2026-04-02', label: 'Pesach',
    text: 'Haftarah: Pesach Day 8', window: true,
    rowLines: ['Diaspora - Day 8 (Weekday)', "Shabbat afternoon (Sh'mini)", 'Haftarah: Pesach Day 1', 'Haftarah: Pesach Day 2',
      'Haftarah: Pesach Shabbat Chol HaMoed (Most congregations)', 'Haftarah: Pesach Shabbat Chol HaMoed (Some - EZE36:37-37:14)',
      'Haftarah: Pesach Shabbat Chol HaMoed (Some - EZE37:1-37:17)', 'Haftarah: Pesach Shabbat Chol HaMoed (Some - EZE36:37-37:17)',
      'Haftarah: Pesach Day 7 - Diaspora', 'Haftarah: Pesach Day 8', 'Shir HaShirim'],
    neighbour: 'Haftarah: Pesach Day 7 - Diaspora', other: CM },
  { k: '3-ttzaveh-haf', f: 'b96-3-ttzaveh-haf.txt', style: CM, bytes: 44935, last: 1170, ends: 18,
    sha: '3c3df486fefa0802e7a298542a34840700b1da249800492f12c56fb40995fbfe', tabs: ['R1=EZE43:10-43:27'], iso: '2027-02-20', label: "T'tzaveh", text: 'Haftarah',
    rowLines: ['Shabbat', 'Shabbat afternoon (Ki Tissa)', 'Weekday', 'Haftarah'], neighbour: 'Weekday', other: CHABAD },
  { k: '4-kitavo-haf', f: 'b96-4-kitavo-haf.txt', style: CM, bytes: 44466, last: 1142, ends: 22,
    sha: '514a08d0beb345613ca6e6497c7ce3bdb75131d2f232aa208206cf66d1b497a9', tabs: ['R1=ISA60:1-60:22'], iso: '2026-08-29', label: 'Ki Tavo', text: 'Haftarah',
    rowLines: ['Shabbat', 'Shabbat afternoon (Nitzavim)', 'Weekday', 'Haftarah'], neighbour: 'Weekday', other: CHABAD },
  { k: '5-trumah-haf', f: 'b96-5-trumah-haf.txt', style: CM, bytes: 44933, last: 1158, ends: 20,
    sha: '45a2cc03fb253aa3d340d5e64c2fa9b0c0b74f9d5ea061346473e00520def027', tabs: ['R1=1KI5:26-6:13'], iso: '2026-02-21', label: "T'rumah", text: 'Haftarah',
    rowLines: ['Shabbat: Shlishi at Exodus 25:31', 'Shabbat: Shlishi at Exodus 26:1', "Shabbat afternoon (T'tazaveh)", 'Weekday', 'Haftarah'],
    neighbour: 'Weekday', other: CHABAD },
  { k: '6-psalm37-syrian', f: 'b96-6-psalm37-syrian.txt', style: SYRIAN, bytes: 41889, last: 1073, ends: 40,
    sha: 'a9cbf91ceb48c84a7ef71e8e777cea030e9ffc4a5f1d7f676bb2ed445c41aef8', tabs: ['R1=PSA37:1-37:40'], label: 'Tehillim by Chapter', text: 'Tehillim Chapter 37',
    window: true, rowLines: Array.from({ length: 14 }, (_, i) => `Tehillim Chapter ${37 + i}`), neighbour: 'Tehillim Chapter 38', other: '' },
  { k: '7-mishpatim-haf-rosowsky', f: 'b96-7-mishpatim-haf-rosowsky.txt', style: ROSOWSKY, bytes: 52424, last: 1364, ends: 17,
    sha: '995dd6b4d68c9c490de1223a036329ec442dd5b01825a10d5956ced79031747e', tabs: ['R1=JER34:8-34:22', 'R2=JER33:25-33:26'], iso: '2025-02-22',
    label: 'Mishpatim', text: 'Haftarah', rowLines: ['Shabbat', "Shabbat afternoon (T'rumah)", 'Weekday', 'Haftarah'], neighbour: 'Weekday', other: CM },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const linesOf = (c: Case) => (c.iso ? lines(c.iso, c.label) : tLines(c.label));
const optOf = (c: Case, text = c.text) => open(linesOf(c), text);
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
/** `ls` holds `w` as one unbroken run */
const body = (m: string) => m.replace(/^\[:index mark \d+\]/, '');
/** where each rule off differs from the golden: [ours from, to, golden from, to) */
const RUNS3 = [[143, 148, 143, 148]], RUNS4 = [[1070, 1071, 1070, 1072]], RUNS5 = [[459, 460, 459, 460]];
const runOf = (ls: string[], w: string[]) => { const i = ls.indexOf(w[0]); return i < 0 ? [] : ls.slice(i, i + w.length); };

describe('b96: seven whole readings, each in its melody (the greedy verify plan)', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k} opens the tabs its Details show, from a row listing the lines its picker shot shows`, () => {
      // the shot cannot show a label's trailing blank (Pesach's three "(Some - EZE...) " lines carry one in sedrot.xml)
      const ls = linesOf(c).items.map((i) => i.label.trimEnd());
      if (c.window) expect(runOf(ls, c.rowLines)).toEqual(c.rowLines);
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
  it('positive control: the seven goldens are seven different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('the ranges and rows each pick was made in, from the capture day (pinned, not the clock)', () => {
    const at = (step: number) => {
      const r = pickerRange(CAPTURE_DAY, step);
      return { label: `${rangeLabel(r.from)}..${rangeLabel(r.to)}`, rows: pickerRows(r.from, r.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`) };
    };
    const r0 = at(0), rp = at(1), rm = at(-1);
    expect(r0.label).toBe('21-Nov.-2025..31-Dec.-2027');
    expect(rp.label).toBe('12-Sept.-2026..21-Oct.-2028');
    expect(rm.label).toBe('20-Nov.-2024..30-Dec.-2026');
    const around = (rs: string[], row: string) => { const i = rs.indexOf(row); expect(i, row).toBeGreaterThan(0); return rs.slice(i - 1, i + 2); };
    expect(around(rp.rows, "B'midbar 27-May-2028")).toEqual(['Rosh Chodesh Sivan 26-May-2028', "B'midbar 27-May-2028", 'Shavuot 31-May-2028/1-Jun-2028']);
    expect(around(r0.rows, 'Pesach 2-Apr-2026 > 9-Apr-2026')).toEqual(['Tzav 28-Mar-2026', 'Pesach 2-Apr-2026 > 9-Apr-2026', "Sh'mini 11-Apr-2026"]);
    expect(around(r0.rows, "T'tzaveh 20-Feb-2027")).toEqual(["T'rumah 13-Feb-2027", "T'tzaveh 20-Feb-2027", 'Ki Tissa 27-Feb-2027']);
    expect(around(r0.rows, 'Ki Tavo 29-Aug-2026')).toEqual(['Ki Teitzei 22-Aug-2026', 'Ki Tavo 29-Aug-2026', 'Nitzavim+Vayeilech 5-Sep-2026']);
    expect(around(r0.rows, "T'rumah 21-Feb-2026")).toEqual(['Rosh Chodesh Adar 17-Feb-2026/18-Feb-2026', "T'rumah 21-Feb-2026", "T'tzaveh 28-Feb-2026"]);
    expect(around(rm.rows, 'Mishpatim 22-Feb-2025').slice(1)).toEqual(['Mishpatim 22-Feb-2025', 'Rosh Chodesh Adar 28-Feb-2025/1-Mar-2025']);
  });
  it('red: a golden against a neighbour melody or a neighbour line is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c);
      if (c.other) {
        const s = styleOf(o, c.other);
        expect(s.name.trim(), c.k).toBe(c.other);
        expect(run(c, o, s) === golden(c.f), `${c.k} vs ${c.other}`).toBe(false);
      }
      const n = optOf(c, c.neighbour);
      expect(run(c, n, styleOf(n, c.style)) === golden(c.f), `${c.k} vs ${c.neighbour}`).toBe(false);
    }
    const c6 = caseOf('6-psalm37-syrian'), p36 = optOf(c6, 'Tehillim Chapter 36');
    expect(run(c6, p36, styleOf(p36, SYRIAN)) === golden(c6.f), 'ps37 vs 36').toBe(false);
    // the gate's own comparison goes red on a one-byte change
    const c1 = caseOf('1-bmidbar-haf'), call = run(c1), g1 = golden(c1.f), flipped = call.slice(0, 3000) + (call[3000] === 'A' ? 'B' : 'A') + call.slice(3001);
    expect(report(call, g1)).toBe('byte-identical');
    expect(report(flipped, g1)).not.toBe('byte-identical');
  });
}, 600000);

const off = <T>(flag: { on: boolean }, f: () => T): T => { flag.on = false; try { return f(); } finally { flag.on = true; } };
const marksAt = (s: string, ns: number[]) => { const m = splitMarks(s).marks; return ns.map((n) => m[n]); };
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
describe('b96 items 3, 4 and 5: the rules that made them byte for byte', () => {
  it('R-LENT-SPLIT: Eze 43:11 W:/KFL-*CW.RFTOW **C63W.ROTF70/YW, the KADMA\'s upbeats on the lent W:/KFL- at k 0, the MAHPAKH\'s on RO counting them', () => {
    const c = caseOf('3-ttzaveh-haf'), g = marksAt(golden(c.f), [143, 144, 145, 147]);
    expect(g).toEqual(['[:index mark 143][V <0,165>AX<163,165> ]', '[:index mark 144][CZ<0,165>O <489,165>L <0,165> ]',
      '[:index mark 145][T S <0,247>U <489,247>-] ', '[:index mark 147][R <0,220>O <245,220> ]']);
    expect(marksAt(run(c), [143, 144, 145, 147])).toEqual(g);
  });
  it('R-LONG-SHEWA-CONJ: Isa 60:21 YI74YR:$W. reads its shewa vocal after the munach\'s hiriq-yod, `Y \'IY | R AX<61> | SH U`', () => {
    const c = caseOf('4-kitavo-haf'), g = marksAt(golden(c.f), [1070, 1071, 1072]);
    expect(g).toEqual(["[:index mark 1070][Y <0,165>'IY<326,165> ]", '[:index mark 1071][R <0,165>AX<61,165> ]', '[:index mark 1072][SH<0,165>U <326,165> ]']);
    expect(marksAt(run(c), [1070, 1071, 1072])).toEqual(g);
  });
  it('R-HIRIQ-VAV: 1Ki 6:1 ZI81W (the month Ziv) sings its vav, `\'IY<652,165>V <0,165>`', () => {
    const c = caseOf('5-trumah-haf'), g = marksAt(golden(c.f), [459]);
    expect(g).toEqual(["[:index mark 459]['IY<652,165>V <0,165> ]"]);
    expect(marksAt(run(c), [459])).toEqual(g);
  });
  it('red: each rule off moves exactly its own marks, and gives our old call', () => {
    const c3 = caseOf('3-ttzaveh-haf'), c4 = caseOf('4-kitavo-haf'), c5 = caseOf('5-trumah-haf');
    for (const c of [c3, c4, c5]) expect(diffRuns(run(c), golden(c.f)), c.k).toEqual([]);
    const o3 = off(LENT_SPLIT, () => run(c3)), o4 = off(LONG_SHEWA_CONJ, () => run(c4)), o5 = off(HIRIQ_VAV, () => run(c5));
    expect(diffRuns(o3, golden(c3.f))).toEqual(RUNS3);
    expect(diffRuns(o4, golden(c4.f))).toEqual(RUNS4);
    expect(diffRuns(o5, golden(c5.f))).toEqual(RUNS5);
    // our old calls: item 3 the same size (0..1170, 44,935), item 4 one mark and 31 chars short, item 5 nine chars short
    expect([splitMarks(o3).marks.length - 1, o3.length, splitMarks(o4).marks.length - 1, o4.length, splitMarks(o5).marks.length - 1, o5.length])
      .toEqual([1170, 44935, 1141, 44435, 1158, 44924]);
    // each rule reaches only its own item: off, the other items stay byte for byte
    expect(off(LENT_SPLIT, () => [run(c4), run(c5)])).toEqual([golden(c4.f), golden(c5.f)]);
    expect(off(LONG_SHEWA_CONJ, () => [run(c3), run(c5)])).toEqual([golden(c3.f), golden(c5.f)]);
    expect(off(HIRIQ_VAV, () => [run(c3), run(c4)])).toEqual([golden(c3.f), golden(c4.f)]);
  });
}, 600000);
