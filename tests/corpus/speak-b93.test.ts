// THE b93 GATE (reference batch 93, 2026-12-11: tt-handoff/shots/b93/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b93-*). The greedy verify plan (docs/verify-plan.md): four whole readings, each in the melody its
// *-style.png shows. TT6 6.0.422 under Wine, Diaspora, the default range, a fresh launch per capture, defaults (Accent
// blank), every tab ticked (*-top.png), toolbar Play from the first tab's w1 to the end. Each reading is opened from the
// picker row and line its *-picker.png shows (rowOptions, Details = our tabs), one speak call.
//   1  Sh'mini 11-Apr-2026 "Shabbat" (Lev 9:1-11:47 in seven, Maftir 11:45-47), Moroccan (Idelsohn)  179,024 B  marks 0..4474
//   2  Emor 2-May-2026 "Haftarah" (Eze 44:15-31), Common Melody                                          39,108 B  marks 0..1012
//   3  Pesach 2-Apr-2026 > 9-Apr-2026 "Haftarah: Pesach Day 2" (2Ki 23:1-9, 21-25), Weisberg            52,525 B  marks 0..1366
//   4  Nasso 30-May-2026 "Haftarah" (Jud 13:2-25), Kreinces (the recapture; two discarded runs)        52,492 B  marks 0..1340
// Item 1 differed from our call (0..4475, 179,054 B) in three places, each fixed by a general rule (pinned below):
// R-K1-PREV (Lev 9:22), R-PREPOS-SHARED-STRESS (Lev 10:4), R-PESIK-CONJ-ALL-BOOKS (Lev 10:12).
// Results: docs/OBSERVED.md "reference batch 93".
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
import { K1_PREV } from '../../src/core/melody/events';
import { PREPOS_SHARED } from '../../src/core/syllables/stress';
import { PESIK_CONJ_ALL_BOOKS } from '../../src/core/melody/units';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const IDELSOHN = 'Sephardic - Moroccan - (Idelsohn)', CM = 'Ashkenazic - Common Melody';
const WEISBERG = 'Ashkenazic - Weisberg', KREINCES = 'Ashkenazic - Kreinces';
const CAPTURE_DAY = absFromIso('2026-12-11');

/** The row `label` on `iso`, Diaspora, All readings, Annual cycle: its line labels. */
function lines(iso: string, label: string) {
  const c = absFromIso(iso);
  const row = pickerRows(c - 1200, c + 400, 'diaspora', 'all').find((x) => x.label === label && x.abs === c);
  if (!row) throw new Error(`no ${label} row on ${iso}`);
  const reading = sedrot.find((r) => r.name === row.reading)!;
  return { reading, items: rowOptions(row, reading, 'diaspora', { cycle: 0, annualMaftir: false }).groups.flatMap((g) => g.items) };
}
function line(iso: string, label: string, text: string): SedrotOption {
  const l = lines(iso, label), it = l.items.find((i) => i.label === text);
  if (!it) throw new Error(`no line ${text}`);
  const r = resolveSelection(sedrot, openTarget(l.reading, it)!);
  if (!r.ok) throw new Error(r.message);
  return r.option;
}

type Case = { k: string; f: string; style: string; bytes: number; last: number; ends: number; sha: string; tabs: string[];
  iso: string; label: string; text: string; /** the lines the shot shows, from the list's top (item 3's is scrolled: a prefix) */ rowLines: string[];
  neighbour: string };
const CASES: Case[] = [
  { k: '1-shmini-shabbat', f: 'b93-1-shmini-shabbat.txt', style: IDELSOHN, bytes: 179024, last: 4474, ends: 94, sha: 'fbdbcccc0dedb652fe987dfbf588c9d643cad6ff2a95b2d1915ab670c1bd2034',
    tabs: ['KOHEN=LEV9:1-9:16', 'LEVI=LEV9:17-9:23', 'SHLISHI=LEV9:24-10:11', 'REVII=LEV10:12-10:15', 'CHAMISHI=LEV10:16-10:20',
      'SHISHI=LEV11:1-11:32', 'SHVII=LEV11:33-11:47', 'MAFTIR=LEV11:45-11:47'], iso: '2026-04-11', label: "Sh'mini", text: 'Shabbat',
    rowLines: ['Shabbat', 'Shabbat afternoon (Tazria)', 'Weekday', 'Haftarah: Most Ashkenazim', 'Haftarah: Chabad and Sephardim'], neighbour: 'Weekday' },
  { k: '2-emor-haf', f: 'b93-2-emor-haf.txt', style: CM, bytes: 39108, last: 1012, ends: 17, sha: '8fcc5083a9f3611d307752a33ccc7c9b6669cb72194ea5f190abfd09a7e1df1a',
    tabs: ['R1=EZE44:15-44:31'], iso: '2026-05-02', label: 'Emor', text: 'Haftarah',
    rowLines: ['Shabbat', "Shabbat afternoon (B'har)", 'Weekday', 'Haftarah'], neighbour: 'Weekday' },
  { k: '3-pesach2-haf', f: 'b93-3-pesach2-haf.txt', style: WEISBERG, bytes: 52525, last: 1366, ends: 14, sha: 'b215ee0cbf54568851426794bb22193ec62476ed4d73007b957f64deff5fc24f',
    tabs: ['R1=2KI23:1-23:9', 'R2=2KI23:21-23:25'], iso: '2026-04-02', label: 'Pesach', text: 'Haftarah: Pesach Day 2',
    rowLines: ['Diaspora - Day 1 (Weekday)', 'Diaspora - Day 2', 'Diaspora - Intermed. Day 1 (on Shabbat)', 'Diaspora - Intermed. Day 2 (on Sunday)',
      'Diaspora - Intermed. Day 3 (on Monday)', 'Diaspora - Intermed. Day 4', 'Diaspora - Day 7 (Weekday)', 'Diaspora - Day 8 (Weekday)',
      "Shabbat afternoon (Sh'mini)", 'Haftarah: Pesach Day 1', 'Haftarah: Pesach Day 2', 'Haftarah: Pesach Shabbat Chol HaMoed (Most congregations)'],
    neighbour: 'Haftarah: Pesach Day 1' },
  { k: '4-nasso-haf', f: 'b93-4-nasso-haf.txt', style: KREINCES, bytes: 52492, last: 1340, ends: 24, sha: 'd3303f00e8c567af3ebca86d42366018f7e61d653402fb8f04593fa61b2d57be',
    tabs: ['R1=JUD13:2-13:25'], iso: '2026-05-30', label: 'Nasso', text: 'Haftarah',
    rowLines: ['Shabbat', "Shabbat afternoon (B'ha'alotcha)", 'Weekday (Num 4:21-4:33)', 'Weekday (Num 4:21-4:37)', 'Haftarah'],
    neighbour: 'Weekday (Num 4:21-4:37)' },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => line(c.iso, c.label, c.text);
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
const body = (m: string) => m.replace(/^\[:index mark \d+\]/, '');

describe('b93: four whole readings, each in its melody (the greedy verify plan)', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k} opens the tabs its Details show, from a row listing the lines its picker shot shows`, () => {
      expect(lines(c.iso, c.label).items.map((i) => i.label).slice(0, c.rowLines.length)).toEqual(c.rowLines);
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
  it('item 4: the 2026 Nasso list has exactly the two Weekday lines the shot shows, and nothing after the haftarah', () => {
    const ls = lines('2026-05-30', 'Nasso').items.map((i) => i.label);
    expect(ls).toEqual(caseOf('4-nasso-haf').rowLines);
    expect(ls.filter((l) => l.startsWith('Weekday'))).toEqual(['Weekday (Num 4:21-4:33)', 'Weekday (Num 4:21-4:37)']);
  });
  it('positive control: the four goldens are four different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('the range and rows each pick was made in, from the capture day (pinned, not the clock)', () => {
    const r0 = pickerRange(CAPTURE_DAY, 0);
    expect(`${rangeLabel(r0.from)}..${rangeLabel(r0.to)}`).toBe('21-Nov.-2025..31-Dec.-2027');
    const rs = pickerRows(r0.from, r0.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`);
    const around = (row: string) => { const i = rs.indexOf(row); expect(i, row).toBeGreaterThan(0); return rs.slice(i - 1, i + 2); };
    expect(around("Sh'mini 11-Apr-2026")).toEqual(['Pesach 2-Apr-2026 > 9-Apr-2026', "Sh'mini 11-Apr-2026", 'Rosh Chodesh Iyyar 17-Apr-2026/18-Apr-2026']);
    expect(around('Emor 2-May-2026')).toEqual(["Acharei+K'doshim 25-Apr-2026", 'Emor 2-May-2026', "B'har+B'chukotai 9-May-2026"]);
    expect(around('Pesach 2-Apr-2026 > 9-Apr-2026')).toEqual(['Tzav 28-Mar-2026', 'Pesach 2-Apr-2026 > 9-Apr-2026', "Sh'mini 11-Apr-2026"]);
    expect(around('Nasso 30-May-2026')).toEqual(['Shavuot 22-May-2026/23-May-2026', 'Nasso 30-May-2026', "B'ha'alotcha 6-Jun-2026"]);
  });
  it('red: a golden against a neighbour melody or a neighbour line is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), other = c.style === CM ? 'Ashkenazic - Chabad' : CM, s = styleOf(o, other);
      expect(s.name.trim(), c.k).toBe(other);
      expect(run(c, o, s) === golden(c.f), `${c.k} vs ${other}`).toBe(false);
      const n = line(c.iso, c.label, c.neighbour);
      expect(run(c, n, styleOf(n, c.style)) === golden(c.f), `${c.k} vs ${c.neighbour}`).toBe(false);
    }
    // the gate's own comparison goes red on a one-byte change
    const c2 = caseOf('2-emor-haf'), call = run(c2), g2 = golden(c2.f), flipped = call.slice(0, 3000) + (call[3000] === 'A' ? 'B' : 'A') + call.slice(3001);
    expect(report(call, g2)).toBe('byte-identical');
    expect(report(flipped, g2)).not.toBe('byte-identical');
  });
}, 600000);

// Item 1's three rules: the golden marks each decides, ours = golden with it on; with it off, only those marks move.
const marksAt = (s: string, ks: number[]) => { const m = splitMarks(s).marks; return ks.map((k) => m[k]); };
const off = <T>(flag: { on: boolean }, f: () => T): T => { flag.on = false; try { return f(); } finally { flag.on = true; } };
/** body-level differences of `o` against `g` as [ours from, ours to, golden from, golden to] runs (an LCS on the marks) */
function diffRuns(o: string, g: string): number[][] {
  const a = splitMarks(o).marks.map(body), b = splitMarks(g).marks.map(body);
  let i = 0, j = 0; const runs: number[][] = [];
  while (i < a.length || j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    // the next point where they agree again for 20 marks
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
describe('b93 item 1: the rules that made it byte for byte', () => {
  const c = caseOf('1-shmini-shabbat');
  it('R-K1-PREV: Lev 9:22 )AH:ARO94N )ET-*YFDOW **YFDF91Y/W sings TEVIR DEFAULT after the DARGA, not AFTER="DARGA"', () => {
    const g = marksAt(golden(c.f), [995, 996, 997, 998, 999]);
    expect(g).toEqual(['[:index mark 995][JH<10,>EH<652,196>T <0,196> ]', '[:index mark 996][Y <0,196>AH<652,196> ]',
      "[:index mark 997][D <0,174>'AH<326,174>-] ", "[:index mark 998]['AH<326,196>-] ", "[:index mark 999]['AH<652,220>V <0,220> ]"]);
    expect(marksAt(run(c), [995, 996, 997, 998, 999])).toEqual(g);
  });
  it('R-PREPOS-SHARED-STRESS: Lev 10:4 14QIR:B62W.]3 stresses VU, and sings GERSHAYIM then TELISHA_GEDOLA there', () => {
    const g = marksAt(golden(c.f), [1373, 1374, 1379, 1380, 1386]);
    expect(g).toEqual(['[:index mark 1373][K <0,220>IY<652,220>R <0,220> ]', "[:index mark 1374][V <0,293>'U <652,293>-] ",
      "[:index mark 1379]['U <326,247>-] ", "[:index mark 1380]['U <978,196>-] ", "[:index mark 1386]['U <652,196> ]"]);
    expect(marksAt(run(c), [1373, 1374, 1379, 1380, 1386])).toEqual(g);
  });
  it('R-PESIK-CONJ-ALL-BOOKS: Lev 10:12 W:/)EL-)I63YTFMF71R05 takes no rest before B.FNFY/W02', () => {
    const g = marksAt(golden(c.f), [1790, 1791, 1792]);
    expect(g).toEqual(["[:index mark 1790][M <0,233>'AH<326,233>-] ", "[:index mark 1791]['AH<326,220>R <0,220> ]",
      '[:index mark 1792][B <0,220>AH<326,220> ]']);
    expect(marksAt(run(c), [1790, 1791, 1792])).toEqual(g);
  });
  it('red: each rule off moves exactly its own verse\'s marks (and the three off together are our old call, 0..4475, 179,054 B)', () => {
    const g = golden(c.f);
    expect(diffRuns(run(c), g)).toEqual([]);
    expect(diffRuns(off(K1_PREV, () => run(c)), g)).toEqual([[995, 1001, 995, 1000]]);
    expect(diffRuns(off(PREPOS_SHARED, () => run(c)), g)).toEqual([[1373, 1386, 1373, 1387]]);
    expect(diffRuns(off(PESIK_CONJ_ALL_BOOKS, () => run(c)), g)).toEqual([[1792, 1793, 1792, 1792]]);
    const old = off(K1_PREV, () => off(PREPOS_SHARED, () => off(PESIK_CONJ_ALL_BOOKS, () => run(c))));
    expect([splitMarks(old).marks.length - 1, old.length]).toEqual([4475, 179054]);
    expect(firstDiff(old, g)?.report.split('\n')[0]).toBe('first differing mark: 995 (ours 4476 marks, golden 4475)');
  });
}, 600000);
