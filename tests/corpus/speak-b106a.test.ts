import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { absFromIso } from '../../src/core/calendar/hebrew';
import { pickerRows, rowOptions, openTarget, type Cycle } from '../../src/core/calendar/picker';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { EOA_KQ_BACK } from '../../src/core/speak/sections';
import { DEFAULT_PREFS, resolveSelection } from '../../src/ui/store';
import { playSpan, readerChant } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const AVERY = 'Ashkenazic - Avery/Binder', MOD2 = 'Ashkenazic - Binder Mod 2';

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

const TRI1 = ['KOHEN=DEU26:1-26:3', 'LEVI=DEU26:4-26:8', 'SHLISHI=DEU26:9-26:11', 'REVII=DEU26:12-26:15', 'CHAMISHI=DEU26:16-26:19',
  'SHISHI=DEU27:1-27:4', 'SHVII=DEU27:5-27:10', 'MAFTIR=DEU27:7-27:10'];
const TRI2 = ['KOHEN=DEU26:12-26:15', 'LEVI=DEU26:16-26:19', 'SHLISHI=DEU27:1-27:3', 'REVII=DEU27:4-27:8', 'CHAMISHI=DEU27:6-27:10',
  'SHISHI=DEU27:11-28:3', 'SHVII=DEU28:4-28:6', 'MAFTIR=DEU28:4-28:6'];
type Case = { k: string; f: string; style: string; bytes: number; last: number; ends: number; sha: string; tabs: string[];
  text: string; cycle: Cycle; /** the b101 capture of the same line in the other melody */ was: string; other: string };
const CASES: Case[] = [
  { k: '1-kitavo-tri1-binder2', f: 'b106a-1-kitavo-tri1-binder2.txt', style: MOD2, bytes: 85651, last: 2200, ends: 33,
    sha: '03a44f621dd4405189e49114e0a38ba66806404fadf9cf4296638c5d111e53bd', tabs: TRI1, text: 'Shabbat Triennial year 1', cycle: 1,
    was: 'b101-2-kitavo-tri1-avery.txt', other: AVERY },
  { k: '2-kitavo-tri2-avery', f: 'b106a-2-kitavo-tri2-avery.txt', style: AVERY, bytes: 94105, last: 2424, ends: 46,
    sha: 'b101ca1850e2576e5dceac994cc923fd68720062eb373d0a3e7dacc475327054', tabs: TRI2, text: 'Shabbat Triennial year 2', cycle: 2,
    was: 'b101-4-kitavo-tri2-binder2.txt', other: MOD2 },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => line('2026-08-29', 'Ki Tavo', c.text, c.cycle);
const styleOf = (o: SedrotOption, name: string): Style => chosenStyle(styles, styleType(o.type), name)!;
/** The toolbar's Play with nothing selected on the first tab, every tab ticked: the whole call. */
const run = (c: Case, style: Style = styleOf(optOf(c), c.style)) => {
  const o = optOf(c), r = readerChant(db, o, tabParts(o)[0].key, {}, playSpan({ kind: 'play' }, null, [], 0), style, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
const verseEnds = (s: string) => (s.match(/\.\]/g) ?? []).length;
const flag = <T>(patch: Partial<typeof EOA_KQ_BACK>, f: () => T): T => {
  Object.assign(EOA_KQ_BACK, patch); try { return f(); } finally { Object.assign(EOA_KQ_BACK, { on: true, layout: true }); }
};

// THE b106a GATE (reference batch 106a, 2026-12-11: tt-handoff/shots/b106a/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b106a-*): b101 items 2 and 4 with the melodies swapped, to settle R-EOA-KQ-BACK (layout or style,
// docs/EXCEPTIONS.md E35). Ki Tavo 29-Aug-2026, row then cycle, every tab ticked, toolbar Play from Rishon w1 to the end.
//   1  "Shabbat Triennial year 1" (Sh'vi'i DEU27:5-27:10, Maftir DEU27:7-27:10), Binder Mod 2    85,651 B  marks 0..2200
//   2  "Shabbat Triennial year 2" (Chamishi DEU27:6-27:10, then Shishi from 27:11), Avery/Binder  94,105 B  marks 0..2424
// (the README's "0..2199" and "0..2423" are one short: the files' last marks are 2200 and 2424; lengths as stated.)
// Answer: LAYOUT. Year 1 closes Deut 27:9 with END_OF_ALIYAH in Binder Mod 2 too, year 2 plain in Avery/Binder too.
describe('b106a: Ki Tavo years 1 and 2 with b101\'s melodies swapped (R-EOA-KQ-BACK is the layout)', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
      expect(g === golden(c.was)).toBe(false);
    });
    it(`positive control: ${c.k} opens the tabs its Details show, in its melody`, () => {
      const o = optOf(c);
      expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).toEqual(c.tabs);
      expect(styleOf(o, c.style).name.trim()).toBe(c.style);
    });
    it(`BYTE GATE: ${c.k}`, () => {
      const o = run(c), g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
  }
  it('red: each golden against the other melody (b101\'s) is not byte-identical', () => {
    for (const c of CASES) expect(run(c, styleOf(optOf(c), c.other)) === golden(c.f), c.k).toBe(false);
  });
  it('R-EOA-KQ-BACK off: year 1 in Binder Mod 2 goes red at Deut 27:9 (mark 1928), as b101-2 did in Avery/Binder: the early close is not the melody\'s', () => {
    const c = caseOf('1-kitavo-tri1-binder2'), o = flag({ on: false }, () => run(c)), g = golden(c.f);
    expect([splitMarks(o).marks.length - 1, o.length]).toEqual([2194, 85449]);
    expect(firstDiff(o, g)?.report.split('\n')[0]).toBe('first differing mark: 1928 (ours 2195 marks, golden 2201)');
    // the year 2 call does not take the rule either way: off, it stays byte for byte
    expect(flag({ on: false }, () => run(caseOf('2-kitavo-tri2-avery')))).toBe(golden(caseOf('2-kitavo-tri2-avery').f));
  });
  it('R-EOA-KQ-BACK without its layout condition: year 2 in Avery/Binder goes red at Deut 27:9 (mark 1351), as b101-4 did in Binder Mod 2', () => {
    const c = caseOf('2-kitavo-tri2-avery'), o = flag({ layout: false }, () => run(c)), g = golden(c.f);
    expect(firstDiff(o, g)?.report.split('\n')[0]).toBe('first differing mark: 1351 (ours 2424 marks, golden 2425)');
    expect(flag({ layout: false }, () => run(caseOf('1-kitavo-tri1-binder2')))).toBe(golden(caseOf('1-kitavo-tri1-binder2').f));
  });
}, 600000);
