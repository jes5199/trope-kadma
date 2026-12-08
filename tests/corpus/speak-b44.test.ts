// THE b44 GATE (reference batch 44, 2026-12-06: tt-handoff/shots/b44/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b44-*). TT6 6.0.422, a fresh launch for each capture (only tab clicks and arrow-key steps before
// Play). Asked to judge R-FILL-UPBEAT (fill notes timed as upbeats); every capture is a word with a fill in ours:
//   1   "Ashkenazic - Schubert", B'reisheet, Gen 2:7 w1, Play to end of Verse: marks 2003–2068
//   2a  "Sephardic - Moses Gaster(Spanish-Portuguese)", B'reisheet, Maftir tab, Gen 6:5 w1, Play to end of Verse: 7407–7459
//   2b  the same, Gen 6:7 w1: 7496–7570
//   3   "Ashkenazic - Rosowsky/JTS", Shir haShirim ch. 1 from 1:1 w1, Play to end of Aliyah (the chapter): 0–655
//   4   "Ashkenazic - Binder", Chayei Sarah Shabbat, Chamishi (Gen 24:53–67) from 24:53 w1, Play to end of Aliyah: 4022–4740
// Through the app's play path (playSpan → readerChant, DEFAULT_PREFS). Rules found here (docs/M5-GATES.md "b44"):
// R-FILL-UPBEAT kept for the pre-tonic fill (allocate.ts; its previous-note branch dropped), R-FILL-PAST-STRESS
// (allocate.ts), R-PASHTA-PAST-STRESS (allocate.ts), R-GROUP-GERESH and R-GROUP-PASSAGE (context.ts). 1, 2a and 2b start
// mid-book: their first mark numbers count every note sung from Gen 1:1 in the style, so they gate the whole of
// Gen 1:1–2:6 (Schubert) and 1:1–6:6 (Gaster) by note count too.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { DEFAULT_PREFS, tabRows } from '../../src/ui/store';
import { playSpan, readerChant, tabWords } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const option = (reading: string, name: string): SedrotOption => sedrot.find((r) => r.name === reading)!.options.find((o) => o.name === name)!;
const BRE = option("B'reisheet", 'Shabbat'), CHAYEI = option('Chayei Sarah', 'Shabbat');
const SOS = option('Megillot', 'Shir HaShirim (Song of Songs)');
const GASTER = 'Sephardic - Moses Gaster(Spanish-Portuguese)';

type Case = { f: string; o: SedrotOption; tab: string; ch: number; v: number; mode: 'verse' | 'aliyah'; style: string;
  bytes: number; first: number; last: number; sha: string; span: string };
const CASES: Case[] = [
  { f: 'b44-1-schubert-gen2_7-play-to-end-of-verse.txt', o: BRE, tab: 'LEVI', ch: 2, v: 7, mode: 'verse', style: 'Ashkenazic - Schubert',
    bytes: 2766, first: 2003, last: 2068, sha: 'aac74b86df8f251366d40d2355e3cedb2f1e16058e25cc011d62d890fb0a74cd', span: 'gen 2:4-2:19' },
  { f: 'b44-2a-gaster-gen6_5-play-to-end-of-verse.txt', o: BRE, tab: 'MAFTIR', ch: 6, v: 5, mode: 'verse', style: GASTER,
    bytes: 2237, first: 7407, last: 7459, sha: 'e68986fd78240f47bb678b1b049de366fa90cdf550f44116f4b6914a23bc5b37', span: 'gen 6:5-6:8' },
  { f: 'b44-2b-gaster-gen6_7-play-to-end-of-verse.txt', o: BRE, tab: 'MAFTIR', ch: 6, v: 7, mode: 'verse', style: GASTER,
    bytes: 3110, first: 7496, last: 7570, sha: 'b18af54c16b80401ccd179ada5c68b15d9714bf7d14d1a7b9c648bec89be4321', span: 'gen 6:5-6:8' },
  { f: 'b44-3-rosowsky-jts-sos-ch1-play-to-end-of-aliyah.txt', o: SOS, tab: 'R1', ch: 1, v: 1, mode: 'aliyah', style: 'Ashkenazic - Rosowsky/JTS',
    bytes: 24654, first: 0, last: 655, sha: '5852102f25183136ebb152244b162feb86c505ffe82f6cf7dee759d61d0c8618', span: 'sos 1:1-1:17' },
  { f: 'b44-4-binder-gen24_53-67-play-to-end-of-aliyah.txt', o: CHAYEI, tab: 'CHAMISHI', ch: 24, v: 53, mode: 'aliyah', style: 'Ashkenazic - Binder',
    bytes: 28553, first: 4022, last: 4740, sha: '782ae77c52d9660f328db1d91129b8bb837cbc3f8c5688e9c1111b71501d9fd8', span: 'gen 24:53-24:67' },
];

const tab = (c: Case) => {
  const t = tabParts(c.o).find((x) => x.key === c.tab)!;
  const l = tabRows(t, db);
  if ('error' in l) throw new Error(l.error);
  return { t, l, ...tabWords(l.rows, l.nMain, t.range.book) };
};
const at = (c: Case) => `${tab(c).l.rows.findIndex((r) => r.chapter === c.ch && r.verse === c.v)}.0`;
const styleOf = (c: Case) => chosenStyle(styles, styleType(c.o.type), c.style)!;
const run = (c: Case) => {
  const w = tab(c), k = at(c);
  const sp = playSpan({ kind: 'mode', mode: c.mode }, { anchor: k, focus: k }, w.groups, w.l.nMain);
  const r = readerChant(db, c.o, c.tab, {}, sp, styleOf(c), DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r.chant;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const byMark = (s: string) => new Map(splitMarks(s).marks.map((m) => [markNo(m), m]));
/** the sung (vowel) segment's `ms,hz` of a mark: the first `<ms,hz>` with ms > 0 */
const vowel = (m: string) => [...m.matchAll(/<(\d+),(\d+)>/g)].find((x) => x[1] !== '0')!.slice(1).join(',');

describe('b44: the five captures, byte for byte', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks ${c.first}–${c.last}); the tab, style and first word are the described ones`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g)]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([c.first, c.last, c.last - c.first + 1]);
      expect(styleOf(c).name).toBe(c.style);
      const r = tab(c).l.rows;
      expect(`${r[0].book} ${r[0].chapter}:${r[0].verse}-${r.at(-1)!.chapter}:${r.at(-1)!.verse}`).toBe(c.span);
      expect(Number(at(c).split('.')[0])).toBeGreaterThanOrEqual(0);
    });
    it(`BYTE GATE: ${c.style}, ${c.f.replace(/^b44-|\.txt$/g, '')}`, () => {
      const o = run(c).text, g = golden(c.f);
      expect(firstDiff(o, g)?.report ?? 'byte-identical').toBe('byte-identical');
      expect(o).toBe(g);
    });
  }
});

// The words R-FILL-UPBEAT moved, and what each capture sings there (the marks are the reference's)
describe('b44: the fill notes and the rules, mark by mark', () => {
  const marks = (i: number) => byMark(golden(CASES[i].f));
  const ours = (i: number) => byMark(run(CASES[i]).text);
  const both = (i: number, ms: number[]) => { const g = marks(i), o = ours(i); return [ms.map((m) => o.get(m)), ms.map((m) => g.get(m))]; };
  it('R-FILL-UPBEAT, Rosowsky/JTS (MUNACH BEFORE=ZAKEF_KATON f#8, no upbeat): the vocal shevas of 1:2, 1:3, 1:5, 1:7, 1:9 sing t / t.', () => {
    const g = marks(3);
    expect([21, 47, 176, 332, 425].map((m) => vowel(g.get(m)!).split(',')[0])).toEqual(['82', '122', '82', '122', '122']);
    const [o, w] = both(3, [21, 47, 176, 332, 425]);
    expect(o).toEqual(w);
  });
  it('R-FILL-UPBEAT, Moses Gaster (DOUBLE_PASHTA a9 g9, no upbeat): 6:5 W: t (7436), 6:7 ):A$ER-B.FRF33 A1 SHER BA s. (7515–7517)', () => {
    expect(marks(1).get(7436)).toBe('[:index mark 7436][V <0,233>AX<82,233> ]');
    expect([7515, 7516, 7517].map((m) => vowel(marks(2).get(m)!))).toEqual(['245,311', '245,311', '245,311']);
    expect(ours(1).get(7436)).toBe(marks(1).get(7436));
    const [o, w] = both(2, [7515, 7516, 7517]);
    expect(o).toEqual(w);
  });
  it('R-FILL-PAST-STRESS, Binder Gen 24:67 HF/)O33H:EL/FH03: the chataf HE sings the PASHTA\'s C6 as a k = 0 upbeat, q 652 (not 245, not 326)', () => {
    expect(marks(4).get(4686)).toBe('[:index mark 4686][H <0,277>E1<652,277> ]');
    expect(ours(4).get(4686)).toBe(marks(4).get(4686));
  });
  it('R-PASHTA-PAST-STRESS, Gaster: PASHTA AFTER=DOUBLE_PASHTA `^a9 D9 C9 a9 g6` on the last syllable of a mileil word sings D C a (no g)', () => {
    const [o, w] = both(1, [7440, 7441, 7442, 7443]);
    expect(w).toEqual(['[:index mark 7440][T S <0,311>EH<326,311>-] ', '[:index mark 7441][EH<326,277>-] ', '[:index mark 7442][EH<326,233>R <0,233> ]', '[:index mark 7443][JH<245,>-]']);
    expect(o).toEqual(w);
  });
  it('R-GROUP-GERESH, Schubert Gen 2:7 Y:HWF63H before the milra ):ELOHI61YM: KADMA DEFAULT `^g C6`, no fill', () => {
    const [o, w] = both(0, [2009, 2010, 2011]);
    expect(w).toEqual(['[:index mark 2009][AL<0,207>A1<326,207> ]', '[:index mark 2010][D <0,207>O <326,207> ]', '[:index mark 2011][N <0,277>\'AH<489,277>Y <0,277> ]']);
    expect(o).toEqual(w);
  });
  it('R-GROUP-PASSAGE, Rosowsky/JTS Song 1:17 **RAHIY+/"73NW.: TIPCHA END_OF_CHAPTER TROPE_GROUP=END_OF_CHAPTER (the melisma on TEY)', () => {
    const [o, w] = both(3, [640, 641, 642, 643, 644, 645, 646]);
    expect(w.map((m) => vowel(m!))).toEqual(['326,293', '245,277', '245,247', '245,220', '245,247', '326,277', '652,247']);
    expect(o).toEqual(w);
  });
});
