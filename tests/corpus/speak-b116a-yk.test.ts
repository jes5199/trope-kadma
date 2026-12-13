// THE b116a GATE (reference batch 116a, 2026-12-12: tt-handoff/shots/b116a/README.txt and tabprobe/, SHA256SUMS verified; copy
// in tests/fixtures/golden/b116a-1-yk-some-sephardim.txt). TT6 6.0.422 under Wine, Diaspora, the default range
// (22-Nov-2025..1-Jan-2028), a fresh launch, defaults, every tab ticked, the default melody "Ashkenazic - Common Melody",
// toolbar Play from Rishon.
//   1  Yom Kippur 21-Sep-2026 "Shacharit-Some Sephardim-Standard Melody"                        58,559 B  marks 0..1527
// The second book-less tab (the first: b111 item 1, speak-b111-yk.test.ts, tt-w8ej). sedrot.xml writes this line's
// SHISHI="16:19-16:34" with no book; the original shows "16:. 19-16:34" and drops the part: Play makes ONE call of
// LEV16:1-18 + NUM29:7-11 (23 verse ends), straight from Chamishi into the Maftir. Its Shishi tab click shows the Maftir
// (NUM 29:7) and its Maftir tab click returns to Rishon (tabprobe). Ours infers the book (LEV, from Chamishi's range:
// core/catalog/sedrot.ts prevBook, core/catalog/range.ts parseRange inheritBook) and plays Lev 16:19-34 too. jes's
// standing decision (tt-w8ej): fix the original's broken data in ours, a deliberate improvement, a known non-sung
// difference (docs/OBSERVED.md "reference batch 116a"). So the byte gate is our call with every tab but Shishi ticked.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { auxType } from '../../src/core/melody/auxMelody';
import { absFromIso } from '../../src/core/calendar/hebrew';
import { pickerRows, pickerRange, rangeLabel, rowOptions, openTarget } from '../../src/core/calendar/picker';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { rangeLabel as tabLabel } from '../../src/ui/AliyahTabs';
import { DEFAULT_PREFS, resolveSelection } from '../../src/ui/store';
import { playSpan, readerChant } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'latin1');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const CM = 'Ashkenazic - Common Melody', BINDER = 'Ashkenazic - Binder';
const F = 'b116a-1-yk-some-sephardim.txt', SHA = '2f25e49edb07d89822dfbdecdbbe5c88d04d65a19beb359594d579c987bc2c2c';
const LINE = 'Shacharit-Some Sephardim-Standard Melody', DAY = '2026-12-12', ISO = '2026-09-21';
const TABS = ['KOHEN=LEV16:1-16:3', 'LEVI=LEV16:4-16:6', 'SHLISHI=LEV16:7-16:11', 'REVII=LEV16:12-16:15', 'CHAMISHI=LEV16:16-16:18',
  'SHISHI=16:19-16:34', 'MAFTIR=NUM29:7-29:11'];
/** Every tab but the book-less Shishi: what the original's Play reaches. */
const NO_SHISHI = { SHISHI: false };

/** The capture day's default range (pinned, not the clock): its Yom Kippur 21-Sep-2026 row's lines. */
function ykLines() {
  const r0 = pickerRange(absFromIso(DAY), 0), c = absFromIso(ISO);
  const row = pickerRows(r0.from, r0.to, 'diaspora', 'all').find((x) => x.abs === c && /Yom Kippur/.test(x.label));
  if (!row) throw new Error(`no Yom Kippur row on ${ISO}`);
  const reading = sedrot.find((r) => r.name === row.reading)!;
  return { r0, row, reading, items: rowOptions(row, reading, 'diaspora', { cycle: 0, annualMaftir: false }).groups.flatMap((g) => g.items) };
}
function line(text: string): SedrotOption {
  const l = ykLines(), it = l.items.find((i) => i.label === text);
  if (!it) throw new Error(`no line ${text}`);
  const r = resolveSelection(sedrot, openTarget(l.reading, it)!);
  if (!r.ok) throw new Error(r.message);
  return r.option;
}
const styleOf = (o: SedrotOption, name: string): Style => chosenStyle(styles, styleType(o.type), name)!;
/** The toolbar's Play from Rishon w1 with `ticked`. */
const run = (o: SedrotOption, ticked: Record<string, boolean>, style: Style = styleOf(o, CM)) => {
  const r = readerChant(db, o, tabParts(o)[0].key, ticked, playSpan({ kind: 'play' }, null, [], 0), style, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
const verseEnds = (s: string) => (s.match(/\.\]/g) ?? []).length;

describe('b116a 1: Yom Kippur 2026 "Shacharit-Some Sephardim-Standard Melody" in Common Melody, every tab but Shishi', () => {
  it(`positive control: ${F} is the door's file (58,559 B, marks 0–1527, 23 verse ends, ending at the [JH] tail)`, () => {
    const g = golden(F), m = splitMarks(g).marks;
    expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([SHA, 58559]);
    expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, 1527, 1528]);
    expect(verseEnds(g)).toBe(23);
    expect(g.endsWith('[:index mark 1527][JH<978,>-]  [JH]')).toBe(true);
  });
  it('positive control: the line opens the seven tabs sedrot.xml writes (Shishi book-less), in Common Melody (the default)', () => {
    const o = line(LINE);
    expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).toEqual(TABS);
    expect(tabParts(o).map((t) => t.range.book)).toEqual(['lev', 'lev', 'lev', 'lev', 'lev', 'lev', 'num']); // Shishi: from CHAMISHI's LEV
    expect(styleOf(o, CM).name.trim()).toBe(CM);
    expect(auxType(o)).toBeNull();
  });
  it('BYTE GATE: b116a-1, every tab but Shishi (LEV16:1-18 + NUM29:7-11) played from Rishon', () => {
    const o = run(line(LINE), NO_SHISHI), g = golden(F);
    expect(report(o, g)).toBe('byte-identical');
    expect(o).toBe(g);
  });
  it('known diff: the original drops the book-less Shishi; we play it (Lev 16:19-34; deliberate, jes, tt-w8ej)', () => {
    // The original's Play, every tab ticked, is the golden: LEV16:1-18 then the Maftir. Ours, every tab ticked, plays
    // Lev 16:19-34 between them (16 more verses). Not sung differently: the golden's Chamishi and Maftir are ours.
    const all = run(line(LINE), {}), g = golden(F);
    expect(all === g).toBe(false);
    expect(verseEnds(all)).toBe(39); // 18 + 16 + 5
    expect(verseEnds(g)).toBe(23);
  });
  it('our Shishi tab label carries the inferred book: "Lev. 16:19-16:34" (the original prints "16:. 19-16:34")', () => {
    expect(tabParts(line(LINE)).map((t) => tabLabel(t.range))).toEqual(['Lev. 16:1-16:3', 'Lev. 16:4-16:6', 'Lev. 16:7-16:11',
      'Lev. 16:12-16:15', 'Lev. 16:16-16:18', 'Lev. 16:19-16:34', 'Num. 29:7-29:11']);
  });
  it('the default range from the capture day (pinned, not the clock), and the row\'s lines include this one', () => {
    const l = ykLines();
    expect(`${rangeLabel(l.r0.from)}..${rangeLabel(l.r0.to)}`).toBe('22-Nov.-2025..1-Jan.-2028');
    expect(l.items.map((i) => i.label)).toContain(LINE);
  });
  it('red: the golden against Shishi included, a neighbour line, another melody, and a one-byte change', () => {
    const o = line(LINE), g = golden(F);
    expect(run(o, {}) === g).toBe(false); // Shishi ticked (every tab)
    // the row's "Shacharit-Standard Melody" line (TYPE Torah, Common Melody; Lev 16:1-34 in six, the same Maftir)
    const n = line('Shacharit-Standard Melody');
    expect(styleOf(n, CM).name.trim()).toBe(CM);
    expect(run(n, NO_SHISHI) === g).toBe(false);
    const b = styleOf(o, BINDER);
    expect(b.name.trim()).toBe(BINDER);
    expect(run(o, NO_SHISHI, b) === g).toBe(false);
    const call = run(o, NO_SHISHI), flipped = call.slice(0, 1000) + (call[1000] === 'A' ? 'B' : 'A') + call.slice(1001);
    expect(report(flipped, g)).not.toBe('byte-identical');
  });
});
