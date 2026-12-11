// THE qa2 GATE (reference batch qa2, 2026-12-10: tt-handoff/shots/qa2/README.txt, SHA256SUMS verified; a copy in
// tests/fixtures/golden/qa2-1-1ki8_50.txt). TT6 6.0.422 under Wine, Diaspora, a fresh launch, defaults (Accent blank).
// A custom reading, type Haftarah, Reading 1 = 1KI8:50-8:50 (the name untouched, the only field set), Open,
// "Ashkenazic - Common Melody", toolbar Play from w1 to the end: marks 0..65.
//   1  1KI8:50-8:50  0..65  P.F$:(W.-B/F92K: sung `P O | SH AX | U` (marks 28-30): settles the open boundary of
//      docs/EXCEPTIONS.md E2. A -u ending before a maqaf does not make the qamats gadol; R-QAMATS-SHEWA-U (syllabify.ts
//      Q1u) tests the whole word, so our engine already reads `O` here.
// Results: docs/OBSERVED.md "reference batch qa2".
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
import { tokenizeWord } from '../../src/core/notation/tokenize';
import { syllabifyWord } from '../../src/core/syllables/syllabify';
import { DEFAULT_PREFS } from '../../src/ui/store';
import { playSpan, readerChant } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const CM = 'Ashkenazic - Common Melody';

type Case = { k: string; f: string; range: string; first: number; last: number; bytes: number; sha: string };
const CASES: Case[] = [
  { k: '1-1ki8_50', f: 'qa2-1-1ki8_50.txt', range: '1KI8:50-8:50', first: 0, last: 65, bytes: 2589,
    sha: 'c0e93bedbac149cd49c7a49dbd0c45d35a2c244ef5791b4d76564d9fb00c7546' },
];
/** The classic form's Open on an unnamed Haftarah reading with only Reading 1 set. */
const custom = (range: string): SedrotOption => customCatalog([openedName({ name: '', type: 'haftarah', slots: { R1: range } })], db)[0].options[0];
const styleOf = (o: SedrotOption): Style => chosenStyle(styles, styleType(o.type), CM)!;
/** The app's call: toolbar Play on the one tab, blank accent. */
const run = (c: Case): string => {
  const o = custom(c.range);
  const r = readerChant(db, o, tabParts(o)[0].key, {}, playSpan({ kind: 'play' }, null, [], 0), styleOf(o), { ...DEFAULT_PREFS, accent: '' });
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const mark = (s: string, n: number) => splitMarks(s).marks.find((m) => m.startsWith(`[:index mark ${n}]`));
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
const vowels = (w: string) => syllabifyWord(tokenizeWord(w), { lastWordOfVerse: false }).map((s) => s.vowel);

describe('qa2: a -u ending before a maqaf (1Ki 8:50 P.F$:(W.-B/F92K:), Common Melody', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks ${c.first}..${c.last}, 1 verse end)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g)]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([c.first, c.last, c.last - c.first + 1]);
      expect((g.match(/\.\]/g) ?? []).length).toBe(1);
    });
  }
  it('positive control: it opens one Reading 1 tab of type Haftarah in Common Melody', () => {
    for (const c of CASES) {
      const o = custom(c.range);
      expect(tabParts(o).map((t) => t.raw)).toEqual([c.range]);
      expect([o.type, styleOf(o).name.trim()]).toEqual(['Haftarah', CM]);
    }
  });
  it('positive control: the golden sings the word asked about `P O | SH AX | U` (marks 28-30)', () => {
    const g = golden('qa2-1-1ki8_50.txt');
    expect([28, 29, 30].map((n) => mark(g, n))).toEqual([
      '[:index mark 28][P <0,196>O <245,196> ]',
      '[:index mark 29][SH<0,196>AX<82,196> ]',
      '[:index mark 30][U <245,196> ]',
    ]);
  });
  for (const c of CASES) {
    it(`BYTE GATE: ${c.k} (${c.range}, Haftarah, Common Melody)`, () => {
      const o = run(c), g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
  }
  it('R-QAMATS-SHEWA-U (E2) tests the whole word: P.F$:(W.-B/F92K: reads `O` before the maqaf', () => {
    expect(vowels('P.F$:(W.-B/F92K:').slice(0, 3)).toEqual(['O', 'AX', 'U']);
  });
  it('red: the same sub-word with the maqaf removed (P.F$:(W., a word ending in -u) reads `AH`, so the maqaf is the boundary', () => {
    expect(vowels('P.F$:(W.')).toEqual(['AH', 'AX', 'U']);
    expect(vowels('P.F$:(W.')[0]).not.toBe(vowels('P.F$:(W.-B/F92K:')[0]);
  });
  it('red: the byte gate goes red when mark 28 sings `AH` (the gate can fail)', () => {
    const g = golden('qa2-1-1ki8_50.txt');
    const bad = g.replace('[:index mark 28][P <0,196>O <245,196> ]', '[:index mark 28][P <0,196>AH<245,196> ]');
    expect(bad).not.toBe(g);
    expect(report(bad, g)).not.toBe('byte-identical');
  });
});
