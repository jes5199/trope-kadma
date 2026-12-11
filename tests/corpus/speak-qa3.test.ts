// THE qa3 GATE, item 1 (reference batch qa3, 2026-12-10: tt-handoff/shots/qa3/README.txt, SHA256SUMS verified; copy in
// tests/fixtures/golden/qa3-1-gen45_14.txt). TT6 6.0.422 under Wine, Diaspora, a fresh launch, defaults (Accent blank).
// A custom reading, type Torah, Rishon = the one verse (the name untouched, the only field set), Open,
// "Ashkenazic - Common Melody", toolbar Play from w1 to the end: marks 0..45, 1835 chars.
//   GEN45:14-45:14  (AL-CAW.:)R"71Y sung `V AX JH | R 'EY` (marks 11-12): the quiescent alef after the vocal shewa stays
//   in the shewa's syllable. Decides docs/EXCEPTIONS.md E11's alef case: R-SHEWA-OPEN moves only a sounded letter
//   (syllabify.ts lettered). Red on the first R-SHEWA-OPEN (523cd60), which gave `V AX | JH R 'EY`.
// Results: docs/OBSERVED.md "reference batch qa3".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { customCatalog, openedName } from '../../src/core/custom/custom';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { DEFAULT_PREFS } from '../../src/ui/store';
import { playSpan, readerChant } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const CM = 'Ashkenazic - Common Melody';

const C = { k: '1-gen45_14', f: 'qa3-1-gen45_14.txt', range: 'GEN45:14-45:14', first: 0, last: 45, bytes: 1835,
  sha: '811302d09cec8543ef5c0995e3d0db75a20c79592ea022f8916c88c0d4a8bbeb' };
/** The classic form's Open on an unnamed Torah reading with only Rishon set. */
const custom = (range: string): SedrotOption => customCatalog([openedName({ name: '', type: 'torah', slots: { KOHEN: range } })], db)[0].options[0];
const styleOf = (o: SedrotOption): Style => chosenStyle(styles, styleType(o.type), CM)!;
/** The app's call: toolbar Play on the one tab, blank accent. */
const run = (range: string): string => {
  const o = custom(range);
  const r = readerChant(db, o, tabParts(o)[0].key, {}, playSpan({ kind: 'play' }, null, [], 0), styleOf(o), { ...DEFAULT_PREFS, accent: '' });
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const mark = (s: string, n: number) => splitMarks(s).marks.find((m) => m.startsWith(`[:index mark ${n}]`));
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';

describe('qa3: the quiescent alef after a vocal shewa (Gen 45:14 (AL-CAW.:)R"71Y), Torah, Common Melody', () => {
  it(`positive control: ${C.f} is the door's file (${C.bytes} B, marks ${C.first}..${C.last}, 1 verse end)`, () => {
    const g = golden(C.f), m = splitMarks(g).marks;
    expect([sha(g), Buffer.byteLength(g)]).toEqual([C.sha, C.bytes]);
    expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([C.first, C.last, C.last - C.first + 1]);
    expect((g.match(/\.\]/g) ?? []).length).toBe(1);
  });
  it('positive control: it opens one Rishon tab of type Torah in Common Melody', () => {
    const o = custom(C.range);
    expect(tabParts(o).map((t) => t.raw)).toEqual([C.range]);
    expect([o.type, styleOf(o).name.trim()]).toEqual(['Torah', CM]);
  });
  it('positive control: the golden sings the alef with the shewa\'d vav (`V AX JH | R \'EY`)', () => {
    expect(mark(golden(C.f), 11)).toBe('[:index mark 11][VV<0,138>AX<82,138>JH<10,> ]');
    expect(mark(golden(C.f), 12)).toBe("[:index mark 12][R <0,207>'EY<326,207>-] ");
  });
  it(`BYTE GATE: ${C.k} (${C.range}, Torah, Common Melody)`, () => {
    const o = run(C.range), g = golden(C.f);
    expect(report(o, g)).toBe('byte-identical');
    expect(o).toBe(g);
  });
});
