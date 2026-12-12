// THE b108a GATE (reference batch 108a, 2026-12-12: tt-handoff/shots/b108a/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b108a-*). Follow-up to b104: R-SHEWA-ALEF-CLOSED (docs/EXCEPTIONS.md E36) on two of the three
// words of its reach no capture covered. Two custom readings (as b106b): type Haftarah, a one-verse range in the Reading 1
// slot (*-dialog.png), Open, "Ashkenazic - Common Melody" (*-style.png), toolbar Play, one speak call each.
//   1  Custom 1KI2:37-2:37 (B.:/YOWM C")T/:KF: the infinitive C")T + suffix)    2,280 B  marks 0..57
//   2  Custom MIC7:15-7:15 (K.I/YM"Y C")T/:KF)                                   1,099 B  marks 0..24
// Both sing the shewa under T SILENT, `T S EY JH T | CZ 'AH`: T closes the syllable after the tsere and the quiescent
// alef, as the rule predicts (Deu 25:17 in b104-2). E36 confirmed. Results: docs/OBSERVED.md "reference batch 108a".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { customCatalog, customType, openedName } from '../../src/core/custom/custom';
import { SHEWA_ALEF_CLOSED } from '../../src/core/syllables/syllabify';
import { DEFAULT_PREFS } from '../../src/ui/store';
import { playSpan, readerChant } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const CM = 'Ashkenazic - Common Melody', CHABAD = 'Ashkenazic - Chabad';

/** The classic Custom readings form's Open, unnamed, type Haftarah, only Reading 1 set (b108a-N-dialog.png). */
const custom = (range: string): SedrotOption =>
  customCatalog([openedName({ name: '', type: 'haftarah', slots: { R1: range } })], db)[0].options[0];

type Case = { k: string; f: string; range: string; bytes: number; last: number; sha: string; word: number;
  marks: string[]; neighbour: string };
const CASES: Case[] = [
  { k: '1-custom-1ki2', f: 'b108a-1-custom-1ki2.txt', range: '1KI2:37-2:37', bytes: 2280, last: 57,
    sha: '6c14a0df3827da4db3a0837b1d1c98181c39f03fcb806632def068312bcaaaa9', word: 10, neighbour: '1KI2:38-2:38',
    marks: ['[:index mark 10][T S <0,220>EY<326,220>JH<10,>T  ]', "[:index mark 11][CZ<0,220>'AH<489,220>-] "] },
  { k: '2-custom-mic7', f: 'b108a-2-custom-mic7.txt', range: 'MIC7:15-7:15', bytes: 1099, last: 24,
    sha: '952fd620fbf30cf56f1ebae58dd81439349184608715051d70990077cd9289a5', word: 3, neighbour: 'MIC7:16-7:16',
    marks: ['[:index mark 3][T S <0,196>EY<326,196>JH<10,>T  ]', "[:index mark 4][CZ<0,220>'AH<489,220> ]"] },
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

describe('b108a: 1Ki 2:37 and Mic 7:15 as custom Haftarah ranges in Common Melody (R-SHEWA-ALEF-CLOSED, E36)', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, one verse end)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect((g.match(/\.\]/g) ?? []).length).toBe(1);
    });
    it(`positive control: ${c.k} opens one tab, R1=${c.range}, in Common Melody`, () => {
      const o = custom(c.range);
      expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).toEqual([`R1=${c.range}`]);
      expect(styleOf(o, CM).name.trim()).toBe(CM);
    });
    it(`BYTE GATE: ${c.k}`, () => {
      expect(report(run(c), golden(c.f))).toBe('byte-identical');
    });
    it(`${c.k}: C")T/:KF sings its shewa silent, \`T S EY JH T | CZ 'AH\`, in the golden and in ours`, () => {
      const ns = [c.word, c.word + 1], g = marksAt(golden(c.f), ns);
      expect(g).toEqual(c.marks);
      expect(marksAt(run(c), ns)).toEqual(g);
    });
  }
  it('red: R-SHEWA-ALEF-CLOSED off (the shewa vocal) breaks both goldens at the word, one mark more each', () => {
    SHEWA_ALEF_CLOSED.on = false;
    let o: string[];
    try { o = CASES.map((c) => run(c)); } finally { SHEWA_ALEF_CLOSED.on = true; }
    CASES.forEach((c, i) => {
      const g = golden(c.f);
      expect(firstDiff(o[i], g)?.mark, c.k).toBe(c.word);
      expect(marksAt(o[i], [c.word + 1])[0], c.k).toMatch(/^\[:index mark \d+\]\[T <0,\d+>AX</);
      expect(splitMarks(o[i]).marks.length, c.k).toBe(c.last + 2); // one mark more
    });
    expect(SHEWA_ALEF_CLOSED).toEqual({ on: true });
  });
  it('the Haftarah type\'s book list is the original\'s: 19 prophets, 1 Kings .. Zechariah, "Nechemiah" as c22 spells it', () => {
    expect(customType('haftarah').books.map((b) => b.label)).toEqual(['1 Kings', '1 Samuel', '2 Kings', '2 Samuel', 'Amos', 'Ezekiel',
      'Habakkuk', 'Hosea', 'Isaiah', 'Jeremiah', 'Joel', 'Jonah', 'Joshua', 'Judges', 'Malachi', 'Micah', 'Nechemiah', 'Obadiah', 'Zechariah']);
  });
  it('red: each golden against a neighbour verse, another melody, and a one-byte change is not byte-identical', () => {
    for (const c of CASES) {
      const n = custom(c.neighbour);
      expect(run(c, n, styleOf(n, CM)) === golden(c.f), `${c.k} vs ${c.neighbour}`).toBe(false);
      const o = custom(c.range), k = styleOf(o, CHABAD);
      expect(k.name.trim()).toBe(CHABAD);
      expect(run(c, o, k) === golden(c.f), `${c.k} vs ${CHABAD}`).toBe(false);
    }
    const c1 = caseOf('1-custom-1ki2'), call = run(c1), g1 = golden(c1.f), flipped = call.slice(0, 1000) + (call[1000] === 'A' ? 'B' : 'A') + call.slice(1001);
    expect(report(call, g1)).toBe('byte-identical');
    expect(report(flipped, g1)).not.toBe('byte-identical');
  });
}, 600000);
