// THE b106b GATE (reference batch 106b, 2026-12-11: tt-handoff/shots/b106b/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b106b-*). Follow-up to b98: settles R-PREPOS-75's binary question (docs/EXCEPTIONS.md E32), the
// telisha or the meteg'd holam? Two custom readings (as b88 item 8): type Torah, a one-verse range in the Rishon slot
// (*-dialog.png), Open, "Ashkenazic - Common Melody" (*-style.png), toolbar Play, one speak call each.
//   1  Custom GEN37:25-37:25 (NO75&:)I81YM: a 75 on the holam, a revia, no prepositive)    3,652 B  marks 0..94
//   2  Custom DEU31:25-31:25 (NO75&:)"91Y: a 75 on the holam, a telisha qetana)           1,493 B  marks 0..35
// Both sing the shewa VOCAL, `N O | S AX`: the holam with its 75 does not close the syllable by itself; Gen 45:23's
// silent shewa (b98-1) needs the telisha gedola. R-PREPOS-75 stands as written. Results: docs/OBSERVED.md "reference batch 106b".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { customCatalog, openedName } from '../../src/core/custom/custom';
import { PREPOS_75 } from '../../src/core/syllables/syllabify';
import { DEFAULT_PREFS } from '../../src/ui/store';
import { playSpan, readerChant } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const CM = 'Ashkenazic - Common Melody', KREINCES = 'Ashkenazic - Kreinces';

/** The classic Custom readings form's Open, unnamed, type Torah, only Rishon set (b106b-N-dialog.png). */
const custom = (range: string): SedrotOption =>
  customCatalog([openedName({ name: '', type: 'torah', slots: { KOHEN: range } })], db)[0].options[0];

type Case = { k: string; f: string; range: string; bytes: number; last: number; sha: string; word: number;
  marks: string[]; neighbour: string };
const CASES: Case[] = [
  { k: '1-custom-gen37', f: 'b106b-1-custom-gen37.txt', range: 'GEN37:25-37:25', bytes: 3652, last: 94,
    sha: '3db4d4978fab64479baf4aabe4190c7ff497a071415e0a347f26d933e63f66ff', word: 62, neighbour: 'GEN37:26-37:26',
    marks: ['[:index mark 62][N <0,207>O <326,207> ]', '[:index mark 63][S <0,207>AX<122,207> ]', "[:index mark 64][JH<10,>'IY<978,207>-] "] },
  { k: '2-custom-deu31', f: 'b106b-2-custom-deu31.txt', range: 'DEU31:25-31:25', bytes: 1493, last: 35,
    sha: 'd12de29bee5ac4144ba244b9fb2c7d15e976751d6f72b7fe644adb2417d26a63', word: 14, neighbour: 'DEU31:24-31:24',
    marks: ['[:index mark 14][N <0,138>O <326,138> ]', '[:index mark 15][S <0,138>AX<122,138> ]', "[:index mark 16][JH<10,>'EY<245,185>-] "] },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const styleOf = (o: SedrotOption, name: string): Style => chosenStyle(styles, styleType(o.type), name)!;
/** The toolbar's Play with nothing selected: the whole call. */
const run = (c: Case, o: SedrotOption = custom(c.range), style: Style = styleOf(o, CM)) => {
  const r = readerChant(db, o, tabParts(o)[0].key, {}, playSpan({ kind: 'play' }, null, [], 0), style, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
const marksAt = (s: string, ns: number[]) => { const m = splitMarks(s).marks; return ns.map((n) => m[n]); };

describe('b106b: Gen 37:25 and Deu 31:25 as custom ranges in Common Melody (R-PREPOS-75: telisha or holam?)', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, one verse end)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect((g.match(/\.\]/g) ?? []).length).toBe(1);
    });
    it(`positive control: ${c.k} opens one tab, KOHEN=${c.range}, in Common Melody`, () => {
      const o = custom(c.range);
      expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).toEqual([`KOHEN=${c.range}`]);
      expect(styleOf(o, CM).name.trim()).toBe(CM);
    });
    it(`BYTE GATE: ${c.k}`, () => {
      expect(report(run(c), golden(c.f))).toBe('byte-identical');
    });
    it(`${c.k}: NO75&:)... (a 75 on the holam, no prepositive) sings its shewa vocal, \`N O | S AX\`, in the golden and in ours`, () => {
      const ns = [c.word, c.word + 1, c.word + 2], g = marksAt(golden(c.f), ns);
      expect(g).toEqual(c.marks);
      expect(marksAt(run(c), ns)).toEqual(g);
    });
  }
  it('R-PREPOS-75 does not reach either word: the rule off gives the same two calls', () => {
    const on = CASES.map((c) => run(c));
    PREPOS_75.on = false;
    let off: string[];
    try { off = CASES.map((c) => run(c)); } finally { PREPOS_75.on = true; }
    expect(off).toEqual(on);
  });
  it('red: the "holam, not telisha" reading (the 75 alone closes the syllable) breaks both goldens at the word', () => {
    PREPOS_75.anyWord = true;
    let o: string[];
    try { o = CASES.map((c) => run(c)); } finally { PREPOS_75.anyWord = false; }
    CASES.forEach((c, i) => {
      const g = golden(c.f);
      expect(firstDiff(o[i], g)?.mark, c.k).toBe(c.word);
      expect(marksAt(o[i], [c.word])[0], c.k).toMatch(/N <0,\d+>O <326,\d+>S <0,\d+> \]$/);
      expect(splitMarks(o[i]).marks.length, c.k).toBe(c.last); // one mark fewer
    });
    // the knobs are back to the app's setting
    expect(PREPOS_75).toEqual({ on: true, anyWord: false });
  });
  it('red: each golden against a neighbour verse, another melody, and a one-byte change is not byte-identical', () => {
    for (const c of CASES) {
      const n = custom(c.neighbour);
      expect(run(c, n, styleOf(n, CM)) === golden(c.f), `${c.k} vs ${c.neighbour}`).toBe(false);
      const o = custom(c.range), k = styleOf(o, KREINCES);
      expect(k.name.trim()).toBe(KREINCES);
      expect(run(c, o, k) === golden(c.f), `${c.k} vs ${KREINCES}`).toBe(false);
    }
    const c1 = caseOf('1-custom-gen37'), call = run(c1), g1 = golden(c1.f), flipped = call.slice(0, 3000) + (call[3000] === 'A' ? 'B' : 'A') + call.slice(3001);
    expect(report(call, g1)).toBe('byte-identical');
    expect(report(flipped, g1)).not.toBe('byte-identical');
  });
}, 600000);
