// THE b109 GATE (reference batch 109, 2026-12-12: tt-handoff/shots/b109/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b109-*). The greedy verify plan (docs/verify-plan.md): two whole readings in Moroccan (Idelsohn),
// as each *-style.png shows. TT6 6.0.422 under Wine, Diaspora, the default range 22-Nov-2025..1-Jan-2028, a fresh launch
// per capture, defaults (Accent blank), every tab ticked (*-top.png), toolbar Play from the first tab's w1 to the end.
// Each reading is opened from the picker row and line its *-picker.png shows (Details = our tabs), one speak call.
//   1  B'ha'alotcha 6-Jun-2026 "Shabbat" (Num 8:1-12:16 in seven, Maftir 12:14-16)   266,646 B  marks 0..6698
//   2  Eikev 1-Aug-2026 "Shabbat" (Deu 7:12-11:25 in seven, Maftir 11:22-25)         268,520 B  marks 0..6722
// Both were picked on 2026-12-12 (range 22-Nov-2025..1-Jan-2028); each item pins its capture day, not the clock. Item 2's
// first attempt opened R'eh by mistake and was discarded; its picker shot shows Eikev.
// Results: docs/OBSERVED.md "reference batch 109".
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
import { EXTRA_A11 } from '../../src/core/melody/allocate';
import { DEFAULT_PREFS, resolveSelection } from '../../src/ui/store';
import { playSpan, readerChant } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const IDELSOHN = 'Sephardic - Moroccan - (Idelsohn)', CM = 'Ashkenazic - Common Melody';

/** The row `label` on `iso`, Diaspora, All readings, the cycle dropdown on `cycle`: its line labels. */
function lines(iso: string, label: string, cycle: Cycle = 0) {
  const c = absFromIso(iso);
  const row = pickerRows(c - 1200, c + 400, 'diaspora', 'all').find((x) => x.label === label && x.abs === c);
  if (!row) throw new Error(`no ${label} row on ${iso}`);
  const reading = sedrot.find((r) => r.name === row.reading)!;
  return { reading, items: rowOptions(row, reading, 'diaspora', { cycle, annualMaftir: false }).groups.flatMap((g) => g.items) };
}
function line(iso: string, label: string, text: string, cycle: Cycle = 0): SedrotOption {
  const l = lines(iso, label, cycle), it = l.items.find((i) => i.label === text);
  if (!it) throw new Error(`no line ${text}`);
  const r = resolveSelection(sedrot, openTarget(l.reading, it)!);
  if (!r.ok) throw new Error(r.message);
  return r.option;
}

type Case = { k: string; f: string; style: string; bytes: number; last: number; ends: number; sha: string; tabs: string[];
  iso: string; label: string; text: string; cycle: Cycle; /** the lines the shot shows */ rowLines: string[];
  neighbour: string; other: string; /** the local day of the pick, the range it shows, the rows around it */ day: string; range: string; around: string[] };
const CASES: Case[] = [
  { k: '1-bhaalotcha-shabbat', f: 'b109-1-bhaalotcha-shabbat.txt', style: IDELSOHN, bytes: 266646, last: 6698, ends: 139, sha: '19d184ec39795549f51f1b64a25efb8fd20f67b08dc44525d2716a3fb4ab13cf',
    tabs: ['KOHEN=NUM8:1-8:14', 'LEVI=NUM8:15-8:26', 'SHLISHI=NUM9:1-9:14', 'REVII=NUM9:15-10:10', 'CHAMISHI=NUM10:11-10:34',
      'SHISHI=NUM10:35-11:29', 'SHVII=NUM11:30-12:16', 'MAFTIR=NUM12:14-12:16'], iso: '2026-06-06', label: "B'ha'alotcha", text: 'Shabbat', cycle: 0,
    rowLines: ['Shabbat', "Shabbat afternoon (Sh'lach)", 'Weekday', 'Haftarah'], neighbour: 'Weekday', other: CM,
    day: '2026-12-12', range: '22-Nov.-2025..1-Jan.-2028', around: ['Nasso 30-May-2026', "B'ha'alotcha 6-Jun-2026", "Sh'lach 13-Jun-2026"] },
  { k: '2-eikev-shabbat', f: 'b109-2-eikev-shabbat.txt', style: IDELSOHN, bytes: 268520, last: 6722, ends: 115, sha: '5584cd9907b021eee463a377c36ec1a52db930e39b95284efe8355ce4cf37057',
    tabs: ['KOHEN=DEU7:12-8:10', 'LEVI=DEU8:11-9:3', 'SHLISHI=DEU9:4-9:29', 'REVII=DEU10:1-10:11', 'CHAMISHI=DEU10:12-11:9',
      'SHISHI=DEU11:10-11:21', 'SHVII=DEU11:22-11:25', 'MAFTIR=DEU11:22-11:25'], iso: '2026-08-01', label: 'Eikev', text: 'Shabbat', cycle: 0,
    rowLines: ['Shabbat', "Shabbat afternoon (R'eh)", 'Weekday', 'Haftarah'], neighbour: 'Weekday', other: CM,
    day: '2026-12-12', range: '22-Nov.-2025..1-Jan.-2028', around: ["Va'etchanan 25-Jul-2026", 'Eikev 1-Aug-2026', "R'eh 8-Aug-2026"] },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => line(c.iso, c.label, c.text, c.cycle);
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
const off = <T>(flag: { on: boolean }, f: () => T): T => { flag.on = false; try { return f(); } finally { flag.on = true; } };

describe('b109: two whole readings in Moroccan (Idelsohn) (the greedy verify plan)', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k} opens the tabs its Details show, from a row listing exactly the lines its picker shot shows`, () => {
      expect(lines(c.iso, c.label, c.cycle).items.map((i) => i.label)).toEqual(c.rowLines);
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
  it('positive control: the two goldens are two different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('the range and rows each pick was made in, from its own capture day (pinned, not the clock)', () => {
    for (const c of CASES) {
      const r0 = pickerRange(absFromIso(c.day), 0);
      expect(`${rangeLabel(r0.from)}..${rangeLabel(r0.to)}`, c.k).toBe(c.range);
      const rs = pickerRows(r0.from, r0.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`);
      const i = rs.indexOf(c.around[1]);
      expect(i, c.k).toBeGreaterThan(0);
      expect(rs.slice(i - 1, i + 2), c.k).toEqual(c.around);
    }
    // control: the midnight move. The 12th's range starts one row later: the 11th's first row is gone from its list.
    const r11 = pickerRange(absFromIso('2026-12-11'), 0), r12 = pickerRange(absFromIso('2026-12-12'), 0);
    const first = (r: { from: number; to: number }) => pickerRows(r.from, r.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`);
    expect(first(r11).length - first(r12).length).toBe(1);
    expect(first(r12)).not.toContain(first(r11)[0]);
  });
  it('R-EXTRA-A11 off (item 1): Num 11:26 HF/)O92H:EL/FH loses the chataf HE\'s EXTRA note, one mark and 32 characters short', () => {
    const c = caseOf('1-bhaalotcha-shabbat'), g = golden(c.f), o = off(EXTRA_A11, () => run(c));
    expect(report(o, g)).toMatch(/^first differing mark: 5388 \(ours 6698 marks, golden 6699\)/);
    expect(g.length - o.length).toBe(32);
    // the golden's word: 'O a4, HE a (A11) then c (the EXTRA, A11-short), LAH a then c
    const m = splitMarks(g).marks.slice(5387, 5392).map((x) => x.replace(/^\[:index mark \d+\]/, ''));
    expect(m).toEqual(["[AL<0,220>'O <652,220> ]", '[H <0,220>E1<245,220>-] ', '[E1<61,131> ]', '[L <0,220>AH<652,220>-] ', '[AH<122,131> ]']);
    expect(run(c)).toBe(g);
    // the rule reaches no word of item 2: off, it stays byte for byte
    const c2 = caseOf('2-eikev-shabbat');
    expect(off(EXTRA_A11, () => run(c2))).toBe(golden(c2.f));
  });
  it('red: a golden against a neighbour melody or a neighbour line is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), other = c.other, s = styleOf(o, other);
      expect(s.name.trim(), c.k).toBe(other);
      expect(run(c, o, s) === golden(c.f), `${c.k} vs ${other}`).toBe(false);
      const n = line(c.iso, c.label, c.neighbour, c.cycle);
      expect(run(c, n, styleOf(n, c.style)) === golden(c.f), `${c.k} vs ${c.neighbour}`).toBe(false);
    }
    // the gate's own comparison goes red on a one-byte change
    const c1 = caseOf('2-eikev-shabbat'), call = run(c1), g1 = golden(c1.f), flipped = call.slice(0, 3000) + (call[3000] === 'A' ? 'B' : 'A') + call.slice(3001);
    expect(report(call, g1)).toBe('byte-identical');
    expect(report(flipped, g1)).not.toBe('byte-identical');
  });
}, 600000);
