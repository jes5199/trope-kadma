// THE qa4 GATE (reference batch qa4, 2026-12-10: tt-handoff/shots/qa4/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/qa4-*). TT6 6.0.422 under Wine, Diaspora, a fresh launch per capture, defaults (Accent blank).
// Each is a custom reading, Reading 1 (Rishon) = the one verse (the name untouched, the only field set), Open, the melody
// set in What you hear (*-style.png), toolbar Play from w1 to the end: marks 0..N-1, one verse end.
//   1  GEN28:9-28:9   Torah     Schubert       0..68  )E75T-MFX:ALA74T05]+ (marks 24-31) sung as MUNACH_LEGARMEH
//      (`g g g | f g a f | g`, then the paseq pause), in the AZLA group before a KADMA: settles docs/EXCEPTIONS.md E15
//      for R-LEGARMEH-HINT (the `05]+` decides) and refutes "a munach + paseq before a mahpach is a legarmeh".
//   2  ISA42:5-42:5   Haftarah  Common Melody  0..77  HF/)"74L05]- (marks 8-9), the data's one `05]-`, in a REVIA group:
//      plain MUNACH (one note a syllable, then the 326 ms paseq pause). Ours sang MUNACH_LEGARMEH (the revia rule) until
//      the R-LEGARMEH-HINT converse: `05]-` keeps the base trope in any group (tropeNames.ts legarmehName).
//   3  NUM15:21-15:21 Torah     Common Melody  0..34  L:/DORO73T"Y/KE75M00 (marks 27-33): the tipcha's notes carry no
//      stress mark, the silluq's `CZ 'EH` does: settles E14, R-TIPCHA-SILLUQ outside Leviticus.
// Items 1 and 3 were byte for byte at the first run; item 2 needed the converse rule (red first: mark 9).
// Results: docs/OBSERVED.md "reference batch qa4".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings, type ReadingsDb } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { customCatalog, openedName } from '../../src/core/custom/custom';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { tokenizeWord } from '../../src/core/notation/tokenize';
import { analyzeWord } from '../../src/core/syllables/syllabify';
import { prepareVerses, tropeUnits } from '../../src/core/melody/units';
import { DEFAULT_PREFS } from '../../src/ui/store';
import { playSpan, readerChant } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const RAW = readData('readings.jsonl');
const db = parseReadings(RAW);
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const CM = 'Ashkenazic - Common Melody', SCHUBERT = 'Ashkenazic - Schubert';

type Kind = 'torah' | 'haftarah';
type Case = { k: string; f: string; type: Kind; range: string; melody: string; last: number; bytes: number; sha: string };
const CASES: Case[] = [
  { k: '1-gen28_9', f: 'qa4-1-gen28_9.txt', type: 'torah', range: 'GEN28:9-28:9', melody: SCHUBERT, last: 68, bytes: 2683,
    sha: '8914ffe0c57153b4959de0144e2996d46ed1bb216ef4ecf51546b8264ede2721' },
  { k: '2-isa42_5', f: 'qa4-2-isa42_5.txt', type: 'haftarah', range: 'ISA42:5-42:5', melody: CM, last: 77, bytes: 3012,
    sha: '818511707fa2e9a91f6f14cbe02ddcf710e1c5d6c388c6018a7eaeaff7e0f3cc' },
  { k: '3-num15_21', f: 'qa4-3-num15_21.txt', type: 'torah', range: 'NUM15:21-15:21', melody: CM, last: 34, bytes: 1421,
    sha: '0ed4a8954119b684fd4e61c5902cf341cfb17bdd2487ac6a31aa0e9d6e68dd42' },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
/** The classic Custom readings form's Open, unnamed, only Reading 1 set (Rishon for Torah, R1 for Haftarah). */
const custom = (d: ReadingsDb, type: Kind, range: string): SedrotOption =>
  customCatalog([openedName({ name: '', type, slots: { [type === 'torah' ? 'KOHEN' : 'R1']: range } })], d)[0].options[0];
const styleOf = (o: SedrotOption, melody: string): Style => chosenStyle(styles, styleType(o.type), melody)!;
/** The app's call: toolbar Play on the one tab, blank accent (on `d`, the data or a mutated copy of it). */
const run = (c: Case, d: ReadingsDb = db, melody = c.melody): string => {
  const o = custom(d, c.type, c.range);
  const r = readerChant(d, o, tabParts(o)[0].key, {}, playSpan({ kind: 'play' }, null, [], 0), styleOf(o, melody), { ...DEFAULT_PREFS, accent: '' });
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
/** The data with one word rewritten (a red: the same run, the feature the rule reads taken away). */
const mutated = (from: string, to: string): ReadingsDb => {
  const j = JSON.stringify(from).slice(1, -1), t = JSON.stringify(to).slice(1, -1);
  expect(RAW.split(j).length).toBe(2); // the word is in the data once
  return parseReadings(RAW.replace(j, t));
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const byMark = (s: string) => new Map(splitMarks(s).marks.map((m) => [markNo(m), m.replace(/^\[:index mark \d+\]/, '')]));
const marks = (s: string, a: number, b: number) => { const m = byMark(s); return Array.from({ length: b - a + 1 }, (_, i) => m.get(a + i)); };
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
const pesikNames = (book: string, ch: number, v: number, melody: string, type: string) => {
  const st = chosenStyle(styles, type, melody)!;
  return tropeUnits(prepareVerses([db.verse(book, ch, v)!], {}), { styleTropes: new Set(st.tropes.keys()) })
    .filter((u) => u.beforePesik).map((u) => `${u.name}/${u.groupHead}`);
};
const stressCodes = (w: string, last = false) => [...analyzeWord(tokenizeWord(w), { lastWordOfVerse: last }).stress.values()];

describe('qa4: the paseq hints (Gen 28:9 05]+, Isa 42:5 05]-) and a tipcha before its silluq (Num 15:21)', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0..${c.last}, 1 verse end)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g)]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect((g.match(/\.\]/g) ?? []).length).toBe(1);
    });
  }
  it('positive control: each opens one Reading 1 tab of its type in its melody', () => {
    for (const c of CASES) {
      const o = custom(db, c.type, c.range);
      expect(tabParts(o).map((t) => t.raw)).toEqual([c.range]);
      expect([o.type, styleOf(o, c.melody).name.trim()]).toEqual([c.type === 'torah' ? 'Torah' : 'Haftarah', c.melody]);
    }
  });
  it('positive control: the words asked about are in the data as the door heard them', () => {
    expect(db.verse('gen', 28, 9)!.text).toContain(')E75T-MFX:ALA74T05]+ B.AT-YI$:MF("63)L B.EN-)AB:RFHF61M]L');
    expect(db.verse('isa', 42, 5)!.text).toContain('K.O75H-)FMA62R HF/)"74L05]- Y:HWF81H?');
    expect(db.verse('num', 15, 21)!.text).toContain('L:/DORO73T"Y/KE75M00');
    // the data's paseq hints: three `05]+`, one `05]-`
    expect([RAW.split('05]+').length - 1, RAW.split('05]-').length - 1]).toEqual([3, 1]);
  });
  for (const c of CASES) {
    it(`BYTE GATE: ${c.k} (${c.range}, ${c.type}, ${c.melody})`, () => {
      const o = run(c), g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
  }
  it('red: each golden against the other melody (Schubert <-> Common Melody)', () => {
    for (const c of CASES) expect(run(c, db, c.melody === CM ? SCHUBERT : CM) === golden(c.f)).toBe(false);
  });
});

describe('qa4 1: Gen 28:9 )E75T-MFX:ALA74T05]+ in Schubert (E15, R-LEGARMEH-HINT)', () => {
  const g = golden('qa4-1-gen28_9.txt');
  it('sings MUNACH_LEGARMEH: `g g g | f g a f | g`, then the paseq pause (marks 24-32)', () => {
    expect(marks(g, 24, 33)).toEqual(['[JH<10,>EH<326,207>T <0,207> ]', '[M <0,207>AH<326,207> ]', '[CH<0,207>A1<326,207> ]',
      "[L <0,185>'AH<245,185>-] ", "['AH<245,207>-] ", "['AH<245,233>-] ", "['AH<245,185>-] ", "['AH<326,207>T <0,207> ]",
      '[JH<326,>-]', '[B <0,207>AH<326,207>T <0,207> ]']);
    expect(pesikNames('gen', 28, 9, SCHUBERT, 'Torah')).toEqual(['MUNACH_LEGARMEH/AZLA']);
  });
  it('refutes "a munach + paseq before a mahpach is a legarmeh": the next accent is a kadma (63), not a mahpach (70)', () => {
    const t = db.verse('gen', 28, 9)!.text;
    const next = t.slice(t.indexOf('05]+') + 5).split(' ')[0];
    expect(next).toBe('B.AT-YI$:MF("63)L');
    expect(next).not.toMatch(/70/);
  });
  it('red: the rule off (the `]+` taken from the data) sings MUNACH, and the gate sees it at mark 27', () => {
    const d = mutated(')E75T-MFX:ALA74T05]+', ')E75T-MFX:ALA74T05');
    const o = run(caseOf('1-gen28_9'), d);
    expect(o === g).toBe(false);
    expect(firstDiff(o, g)!.report).toMatch(/first differing mark: 2[4-7]/);
    expect(marks(o, 27, 27)[0]).not.toBe("[L <0,185>'AH<245,185>-] ");
  });
});

describe('qa4 2: Isa 42:5 HF/)"74L05]- in Common Melody Haftarah (the R-LEGARMEH-HINT converse)', () => {
  const g = golden('qa4-2-isa42_5.txt');
  it('sings plain MUNACH, one note a syllable, then the paseq pause (marks 8-10)', () => {
    expect(marks(g, 8, 11)).toEqual(['[H <0,165>AH<326,165> ]', "[JH<10,>'EY<326,220>L <0,220> ]", '[JH<326,>-]', '[AL<0,220>A1<326,220> ]']);
    // in a REVIA group (Y:HWF81H), where an unhinted munach + paseq is a legarmeh; the style has a MUNACH_LEGARMEH
    expect(pesikNames('isa', 42, 5, CM, 'Haftarah')).toEqual(['MUNACH/REVIA']);
    expect(styleOf(custom(db, 'haftarah', 'ISA42:5-42:5'), CM).tropes.has('MUNACH_LEGARMEH')).toBe(true);
  });
  it('control: the same word with the paseq unhinted is MUNACH_LEGARMEH (the revia rule stands)', () => {
    const d = mutated('HF/)"74L05]-', 'HF/)"74L05');
    const st = chosenStyle(styles, 'Haftarah', CM)!;
    expect(tropeUnits(prepareVerses([d.verse('isa', 42, 5)!], {}), { styleTropes: new Set(st.tropes.keys()) })
      .filter((u) => u.beforePesik).map((u) => `${u.name}/${u.groupHead}`)).toEqual(['MUNACH_LEGARMEH/REVIA']);
  });
  it('red: the rule off (the `]-` taken from the data) sings the legarmeh figure, first differing at mark 9', () => {
    const o = run(caseOf('2-isa42_5'), mutated('HF/)"74L05]-', 'HF/)"74L05'));
    expect(firstDiff(o, g)!.report).toMatch(/first differing mark: 9 /);
    expect(marks(o, 9, 9)[0]).toBe("[JH<10,>'EY<326,220>-] ");
  });
});

describe('qa4 3: Num 15:21 L:/DORO73T"Y/KE75M00 in Common Melody (E14, R-TIPCHA-SILLUQ)', () => {
  const g = golden('qa4-3-num15_21.txt');
  it('the tipcha\'s notes on `R O` carry no stress mark; the silluq\'s `CZ \'EH` does (marks 27-33)', () => {
    expect(marks(g, 27, 33)).toEqual(['[L <0,207>AX<122,207> ]', '[D <0,207>O <326,207> ]', '[R <0,277>O <326,277>-] ', '[O <326,233> ]',
      '[T <0,233>EY<326,233> ]', "[CZ<0,207>'EH<489,207>-] ", "['EH<489,155>M <0,155>.]"]);
    expect(stressCodes('L:/DORO73T"Y/KE75M00', true)).toEqual(['75']);
    // control: not verse-final (its 75 a meteg), the tipcha keeps the stress
    expect(stressCodes('L:/DORO73T"Y/KE75M')).toEqual(['73']);
  });
  it('red: with the tipcha the word\'s stress (the silluq\'s 75 taken from the data), the gate sees `\'` at mark 29', () => {
    const o = run(caseOf('3-num15_21'), mutated('L:/DORO73T"Y/KE75M00', 'L:/DORO73T"Y/KEM00'));
    expect(o === g).toBe(false);
    expect(marks(o, 29, 29)[0]).toMatch(/^\[R <0,\d+>'O/);
  });
});
