// THE qa1 GATE (reference batch qa1, 2026-12-10: tt-handoff/shots/qa1/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/qa1-*). TT6 6.0.422 under Wine, Diaspora, a fresh launch per capture, defaults (Accent blank).
// Each is a custom reading, type Haftarah, Reading 1 = the one verse (the name untouched, the only field set), Open,
// "Ashkenazic - Common Melody", toolbar Play from w1 to the end (as speak-dn1's Torah items): marks 0..N-1.
//   1  ISA29:18-29:18  0..48   W:/$FM:(94W. sung `SH AH` (mark 1): decides docs/EXCEPTIONS.md E2 for the -u ending,
//      R-QAMATS-SHEWA-U (syllabify.ts Q1u): red on the old book rule (R-QAMATS-SHEWA-PSALM read `SH O` outside Psalms).
//   2  1SA11:1-11:1    0..67   K.:RFT-LF71/NW. sung `R O` (marks 51-52): decides E1, the tav closure is not the feature
//      (our Q1 already reads `R O`; Ps 16:5 M:NFT- is now read by R-QAMATS-NUN-MAQAF, tt-6xne).
// Results: docs/OBSERVED.md "reference batch qa1".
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
  { k: '1-isa29_18', f: 'qa1-1-isa29_18.txt', range: 'ISA29:18-29:18', first: 0, last: 48, bytes: 1937,
    sha: 'bd3c3f94d3b8e12578de83dce326bb171365c553dadac6f3a7aa588f5d6c5773' },
  { k: '2-1sa11_1', f: 'qa1-2-1sa11_1.txt', range: '1SA11:1-11:1', first: 0, last: 67, bytes: 2667,
    sha: '798044692b200d40ee9b163cae9e6bb44238c2c39563e621b65d71538a3c3f5b' },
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

describe('qa1: the qamats before a spoken shewa (Isa 29:18) and before a maqaf closed by tav (1Sa 11:1), Common Melody', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks ${c.first}..${c.last}, 1 verse end)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g)]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([c.first, c.last, c.last - c.first + 1]);
      expect((g.match(/\.\]/g) ?? []).length).toBe(1);
    });
  }
  it('positive control: each opens one Reading 1 tab of type Haftarah in Common Melody', () => {
    for (const c of CASES) {
      const o = custom(c.range);
      expect(tabParts(o).map((t) => t.raw)).toEqual([c.range]);
      expect([o.type, styleOf(o).name.trim()]).toEqual(['Haftarah', CM]);
    }
  });
  it('positive control: the goldens sing the words asked about so', () => {
    expect(mark(golden('qa1-1-isa29_18.txt'), 1)).toBe('[:index mark 1][SH<0,220>AH<326,220> ]');
    expect(mark(golden('qa1-2-1sa11_1.txt'), 51)).toBe('[:index mark 51][K <0,220>AX<122,220> ]');
    expect(mark(golden('qa1-2-1sa11_1.txt'), 52)).toBe('[:index mark 52][R <0,220>O <326,220>T <0,220> ]');
  });
  for (const c of CASES) {
    it(`BYTE GATE: ${c.k} (${c.range}, Haftarah, Common Melody)`, () => {
      const o = run(c), g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
  }
  it('R-QAMATS-SHEWA-U (E2): Isa 29:18 W:/$FM:(94W. `V AX | SH AH | M AX | \'U` outside Psalms; 1Sa 15:14 B.:/)FZ:NF92Y stays `JH O`', () => {
    expect(vowels('W:/$FM:(94W.')).toEqual(['AX', 'AH', 'AX', 'U']);
    expect(vowels('B.:/)FZ:NF92Y')).toEqual(['AX', 'O', 'AX', 'AH']); // golden b66-6 mark 811: no -u ending
  });
  it('E1: 1Sa 11:1 K.:RFT-LF71/NW. reads the tav-closed qamats qatan `R O T` (Q1), so a tav rule for Ps 16:5 M:NFT- is refuted', () => {
    expect(vowels('K.:RFT-LF71/NW.').slice(0, 2)).toEqual(['AX', 'O']);
  });
});
