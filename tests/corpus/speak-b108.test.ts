// THE b108 GATE (reference batch 108, 2026-12-11/12: tt-handoff/shots/b108/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b108-*). The greedy verify plan (docs/verify-plan.md): three whole readings, each in the melody its
// *-style.png shows. TT6 6.0.422 under Wine, Diaspora, the default range, a fresh launch per capture, defaults (Accent
// blank), every tab ticked (*-top.png), toolbar Play from the first tab's w1 to the end. Each reading is opened from the
// picker range, cycle, row and line its *-picker.png shows (rowOptions, Details = our tabs), one speak call.
//   1  R'eh 8-Aug-2026, cycle "Triennial reading - year 1" (row first, then cycle), "Shabbat Triennial year 1"
//      (Deut 11:26-12:28 in seven, Maftir 12:26-28), Binder                                             101,980 B  marks 0..2612
//   2  Korach 20-Jun-2026 "Haftarah" (1 Sam 11:14-12:22), Common Melody                                  64,401 B  marks 0..1656
//   3  B'midbar 16-May-2026 "Shabbat" (Num 1:1-4:20 in seven, Maftir 4:17-20), Moroccan (Idelsohn)     272,238 B  marks 0..6790
// Items 1 and 2 were picked on 2026-12-11 (range 21-Nov-2025..31-Dec-2027); item 3 after local midnight, on 2026-12-12, when
// the default range had moved to 22-Nov-2025..1-Jan-2028 (its picker shot). Each item pins its own capture day, not the clock.
// Results: docs/OBSERVED.md "reference batch 108".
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

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const IDELSOHN = 'Sephardic - Moroccan - (Idelsohn)', CM = 'Ashkenazic - Common Melody', BINDER = 'Ashkenazic - Binder';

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
  { k: '1-reeh-tri1', f: 'b108-1-reeh-tri1.txt', style: BINDER, bytes: 101980, last: 2612, ends: 38, sha: 'b27d9e8f5970273ea81abbe467bf7782d0cbe94622ce800ef0ec0446b8052133',
    tabs: ['KOHEN=DEU11:26-11:31', 'LEVI=DEU11:32-12:5', 'SHLISHI=DEU12:6-12:10', 'REVII=DEU12:11-12:16', 'CHAMISHI=DEU12:17-12:19',
      'SHISHI=DEU12:20-12:25', 'SHVII=DEU12:26-12:28', 'MAFTIR=DEU12:26-12:28'], iso: '2026-08-08', label: "R'eh", text: 'Shabbat Triennial year 1', cycle: 1,
    rowLines: ['Shabbat Triennial year 1', 'Shabbat afternoon (Shoftim)', 'Weekday', 'Haftarah'], neighbour: 'Weekday', other: CM,
    day: '2026-12-11', range: '21-Nov.-2025..31-Dec.-2027', around: ['Eikev 1-Aug-2026', "R'eh 8-Aug-2026", 'Rosh Chodesh Elul 13-Aug-2026/14-Aug-2026'] },
  { k: '2-korach-haf', f: 'b108-2-korach-haf.txt', style: CM, bytes: 64401, last: 1656, ends: 24, sha: '387f4eeaabb0c9731b9ea0250ecd4daca1b9e416ed337b38bede8681ab802d5b',
    tabs: ['R1=1SA11:14-12:22'], iso: '2026-06-20', label: 'Korach', text: 'Haftarah', cycle: 0,
    rowLines: ['Shabbat', 'Shabbat afternoon (Chukkat)', 'Weekday', 'Haftarah'], neighbour: 'Weekday', other: 'Ashkenazic - Chabad',
    day: '2026-12-11', range: '21-Nov.-2025..31-Dec.-2027', around: ['Rosh Chodesh Tammuz 15-Jun-2026/16-Jun-2026', 'Korach 20-Jun-2026', 'Chukkat+Balak 27-Jun-2026'] },
  { k: '3-bmidbar-shabbat', f: 'b108-3-bmidbar-shabbat.txt', style: IDELSOHN, bytes: 272238, last: 6790, ends: 163, sha: '21c2e7c8a211b63af3790d2f46ce32a8a1f59bcb0469015312def961979e17e1',
    tabs: ['KOHEN=NUM1:1-1:19', 'LEVI=NUM1:20-1:54', 'SHLISHI=NUM2:1-2:34', 'REVII=NUM3:1-3:13', 'CHAMISHI=NUM3:14-3:39',
      'SHISHI=NUM3:40-3:51', 'SHVII=NUM4:1-4:20', 'MAFTIR=NUM4:17-4:20'], iso: '2026-05-16', label: "B'midbar", text: 'Shabbat', cycle: 0,
    rowLines: ['Shabbat', 'Shabbat afternoon (Nasso: Num 4:21-4:33)', 'Shabbat afternoon (Nasso: Num 4:21-4:37)', 'Weekday', 'Haftarah: Shabbat Erev Rosh Chodesh'],
    neighbour: 'Weekday', other: CM,
    day: '2026-12-12', range: '22-Nov.-2025..1-Jan.-2028', around: ["B'har+B'chukotai 9-May-2026", "B'midbar 16-May-2026", 'Rosh Chodesh Sivan 17-May-2026'] },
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

describe('b108: three whole readings, each in its melody (the greedy verify plan)', () => {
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
  it('positive control: the three goldens are three different strings', () => {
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
  it('item 1: the cycle dropdown decides the line: Annual lists "Shabbat", year 1 "Shabbat Triennial year 1", year 2 a second', () => {
    const c = caseOf('1-reeh-tri1');
    expect(lines(c.iso, c.label, 0).items.map((i) => i.label)[0]).toBe('Shabbat');
    expect(lines(c.iso, c.label, 2).items.map((i) => i.label)[0]).toBe('Shabbat Triennial year 2');
    const annual = line(c.iso, c.label, 'Shabbat', 0);
    expect(run(c, annual, styleOf(annual, c.style)) === golden(c.f)).toBe(false);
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
    const c1 = caseOf('2-korach-haf'), call = run(c1), g1 = golden(c1.f), flipped = call.slice(0, 3000) + (call[3000] === 'A' ? 'B' : 'A') + call.slice(3001);
    expect(report(call, g1)).toBe('byte-identical');
    expect(report(flipped, g1)).not.toBe('byte-identical');
  });
}, 600000);
