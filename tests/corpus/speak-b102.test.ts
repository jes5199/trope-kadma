// THE b102 GATE (reference batch 102, 2026-12-11: tt-handoff/shots/b102/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b102-*). The greedy verify plan (docs/verify-plan.md): two whole readings, each in the melody its
// *-style.png shows. TT6 6.0.422 under Wine, Diaspora, the default range, a fresh launch per capture, defaults (Accent
// blank), every tab ticked (*-top.png), toolbar Play from the first tab's w1 to the end. Each reading is opened from the
// picker range, cycle, row and line its *-picker.png shows (rowOptions, Details = our tabs), one speak call.
//   1  Bo 24-Jan-2026 "Shabbat" (Exod 10:1-13:16 in seven, Maftir 13:14-16), Moroccan (Idelsohn)        233,632 B  marks 0..5835
//   2  Va'etchanan 25-Jul-2026, cycle "Triennial reading - year 2" (row first, then cycle), "Shabbat Triennial year 2"
//      (Deut 5:1-6:25 in seven, Maftir 6:23-25), Common Melody                                          143,044 B  marks 0..3693
// Results: docs/OBSERVED.md "reference batch 102".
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
const IDELSOHN = 'Sephardic - Moroccan - (Idelsohn)', CM = 'Ashkenazic - Common Melody';
const CAPTURE_DAY = absFromIso('2026-12-11');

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
  neighbour: string };
const CASES: Case[] = [
  { k: '1-bo-shabbat', f: 'b102-1-bo-shabbat.txt', style: IDELSOHN, bytes: 233632, last: 5835, ends: 109, sha: 'abd3e990fdc266602fe3c8cdd5f77259603890ac3ee275f91ffc7aec17b3f51c',
    tabs: ['KOHEN=EXO10:1-10:11', 'LEVI=EXO10:12-10:23', 'SHLISHI=EXO10:24-11:3', 'REVII=EXO11:4-12:20', 'CHAMISHI=EXO12:21-12:28',
      'SHISHI=EXO12:29-12:51', 'SHVII=EXO13:1-13:16', 'MAFTIR=EXO13:14-13:16'], iso: '2026-01-24', label: 'Bo', text: 'Shabbat', cycle: 0,
    rowLines: ['Shabbat', "Shabbat afternoon (B'shalach)", 'Weekday', 'Haftarah'], neighbour: 'Weekday' },
  { k: '2-vaetchanan-tri2', f: 'b102-2-vaetchanan-tri2.txt', style: CM, bytes: 143044, last: 3693, ends: 54, sha: 'c87ca9517e33df2de50a07341ee01f06c61145639f9b50dcab121b4aecee6a4c',
    tabs: ['KOHEN=DEU5:1-5:18', 'LEVI=DEU5:19-5:24', 'SHLISHI=DEU5:25-5:30', 'REVII=DEU6:1-6:3', 'CHAMISHI=DEU6:4-6:9',
      'SHISHI=DEU6:10-6:19', 'SHVII=DEU6:20-6:25', 'MAFTIR=DEU6:23-6:25'], iso: '2026-07-25', label: "Va'etchanan", text: 'Shabbat Triennial year 2', cycle: 2,
    rowLines: ['Shabbat Triennial year 2', 'Shabbat afternoon (Eikev)', 'Weekday', 'Haftarah'], neighbour: 'Weekday' },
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
const body = (m: string) => m.replace(/^\[:index mark \d+\]/, '');

describe('b102: two whole readings, each in its melody (the greedy verify plan)', () => {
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
  it('the range and rows each pick was made in, from the capture day (pinned, not the clock)', () => {
    const r0 = pickerRange(CAPTURE_DAY, 0);
    expect(`${rangeLabel(r0.from)}..${rangeLabel(r0.to)}`).toBe('21-Nov.-2025..31-Dec.-2027');
    const rs = pickerRows(r0.from, r0.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`);
    const around = (row: string) => { const i = rs.indexOf(row); expect(i, row).toBeGreaterThan(0); return rs.slice(i - 1, i + 2); };
    expect(around('Bo 24-Jan-2026')).toEqual(['Rosh Chodesh Shevat 19-Jan-2026', 'Bo 24-Jan-2026', "B'shalach 31-Jan-2026"]);
    expect(around("Va'etchanan 25-Jul-2026")).toEqual(["Tisha B'Av 23-Jul-2026", "Va'etchanan 25-Jul-2026", 'Eikev 1-Aug-2026']);
  });
  it('item 2: the cycle dropdown decides the line: Annual lists "Shabbat", year 2 lists "Shabbat Triennial year 2", year 3 a third', () => {
    const c = caseOf('2-vaetchanan-tri2');
    expect(lines(c.iso, c.label, 0).items.map((i) => i.label)[0]).toBe('Shabbat');
    expect(lines(c.iso, c.label, 3).items.map((i) => i.label)[0]).toBe('Shabbat Triennial year 3');
    const annual = line(c.iso, c.label, 'Shabbat', 0);
    expect(run(c, annual, styleOf(annual, c.style)) === golden(c.f)).toBe(false);
  });
  it('red: a golden against a neighbour melody or a neighbour line is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), other = c.style === CM ? 'Ashkenazic - Chabad' : CM, s = styleOf(o, other);
      expect(s.name.trim(), c.k).toBe(other);
      expect(run(c, o, s) === golden(c.f), `${c.k} vs ${other}`).toBe(false);
      const n = line(c.iso, c.label, c.neighbour, c.cycle);
      expect(run(c, n, styleOf(n, c.style)) === golden(c.f), `${c.k} vs ${c.neighbour}`).toBe(false);
    }
    // the gate's own comparison goes red on a one-byte change
    const c1 = caseOf('2-vaetchanan-tri2'), call = run(c1), g1 = golden(c1.f), flipped = call.slice(0, 3000) + (call[3000] === 'A' ? 'B' : 'A') + call.slice(3001);
    expect(report(call, g1)).toBe('byte-identical');
    expect(report(flipped, g1)).not.toBe('byte-identical');
  });
}, 600000);
