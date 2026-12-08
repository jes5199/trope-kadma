// THE b9 GATE (reference batch 9 answers, 2026-12-05: tt-handoff/shots/b9/README.txt, copied to
// tests/fixtures/golden/b9-*.txt; the reference's SHA256SUMS pinned below). TT6 6.0.422, baseline prefs, "Sephardic - Syrian".
// Readings > Tehillim > Tehillim by Chapter > Chapter N, a word of the verse clicked, then Play (with options) >
// Play to end of Verse: one speak() call each, through the app's play path (playSpan mode 'verse' → readerChant).
//   1. b9-psa22-26-play-to-end-of-verse.txt  Ps 22:26 from its SECOND word T.:75HIL.F60T/I71Y (status "Trope:
//      OLEH-VEYORED"), marks 680–704. CORRECTION (reference b11 README): the b9 README said the first word; the status bar
//      shows the click had selected the second. The original does NOT skip the clicked word: b11's play from the first
//      word (tests/corpus/speak-b11.test.ts) starts at mark 671 and its marks 680–704 are this file's, byte for byte.
//   2. b9-psa32-8-play-to-end-of-verse.txt   Ps 32:8 from )A&:K.I75YL/:KF6305 (status "Trope: MUNACH"), marks 284–316
// RATCHET: KNOWN lists, per file, the first differing mark (firstDiff) and both mark counts, with a reason and an R-*
// hypothesis. A new or changed difference fails, and so does a fixed one (delete its entry). It only shrinks.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { DEFAULT_PREFS, tabRows } from '../../src/ui/store';
import { playSpan, readerChant, tabWords, type PlayRequest } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const db = parseReadings(readData('readings.jsonl'));
const options = parseSedrot(readData('encodings/sedrot.xml')).flatMap((r) => r.options);
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const chapter = (n: number) => options.find((o) => o.type === 'Tehillim' && o.name === `Tehillim Chapter ${n}`)!;

/** `word`: the clicked word (0-based) of the verse */
type Case = { file: string; o: SedrotOption; verse: number; word: number; marks: [number, number]; sha: string };
const CASES: Case[] = [
  { file: 'b9-psa22-26-play-to-end-of-verse.txt', o: chapter(22), verse: 26, word: 1, marks: [680, 704], sha: '09702cba5225059b1f814e16b0a7771275746ae7eec79a0e158637463d4dc69e' },
  { file: 'b9-psa32-8-play-to-end-of-verse.txt', o: chapter(32), verse: 8, word: 0, marks: [284, 316], sha: '9cd029172827c2ddb9149ad675538a33c5d58999ba0786f535aa3b2bea8866e6' },
];
type Known = { mark: number | 'header'; ours: number; golden: number; reason: string; hypothesis: string };
const KNOWN: Record<string, Known> = {};

const ours = (c: Pick<Case, 'o' | 'verse' | 'word'>, at = `${c.verse - 1}.${c.word}`, req: PlayRequest = { kind: 'mode', mode: 'verse' }) => {
  const t = tabParts(c.o)[0];
  const l = tabRows(t, db);
  if ('error' in l) throw new Error(l.error);
  const w = tabWords(l.rows, l.nMain, t.range.book);
  const sp = playSpan(req, { anchor: at, focus: at }, w.groups, l.nMain);
  const r = readerChant(db, c.o, t.key, {}, sp, chosenStyle(styles, styleType(c.o.type), undefined)!, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r.chant;
};
const state = (c: Case) => {
  const o = ours(c), g = golden(c.file), d = firstDiff(o.text, g);
  return d && { mark: d.mark, ours: splitMarks(o.text).marks.length, golden: splitMarks(g).marks.length };
};

it('positive control: the copies are the door\'s bytes; the options are single-tab chapters; the goldens are the described spans', () => {
  for (const c of CASES) {
    expect(createHash('sha256').update(fs.readFileSync(path.join(evidenceDir, c.file))).digest('hex'), c.file).toBe(c.sha);
    expect(tabParts(c.o).map((t) => t.raw)).toEqual([`PSA${c.o.name.split(' ').pop()}:1-${c.o.name.split(' ').pop()}:${db.chapterVerses('psa', Number(c.o.name.split(' ').pop())).length}`]);
    const m = splitMarks(golden(c.file)).marks;
    expect([Number(/mark (\d+)/.exec(m[0])![1]), Number(/mark (\d+)/.exec(m[m.length - 1])![1]), m.length]).toEqual([c.marks[0], c.marks[1], c.marks[1] - c.marks[0] + 1]);
  }
});

describe('RATCHET: b9 Play to end of Verse, by mark', () => {
  for (const c of CASES) it(`${c.file}: equal, or exactly the known difference`, () => {
    const k = KNOWN[c.file];
    if (k) expect(k.reason && /^R-/.test(k.hypothesis)).toBeTruthy();
    const got = state(c);
    expect(got, got ? firstDiff(ours(c).text, golden(c.file))!.report : 'byte-identical').toEqual(k ? { mark: k.mark, ours: k.ours, golden: k.golden } : null);
  });
});

describe('the gate goes red (each string against a near miss)', () => {
  for (const c of CASES) it(`red: ${c.file} played from the verse before`, () => {
    expect(firstDiff(ours(c, `${c.verse - 2}.0`).text, golden(c.file))).not.toBeNull();
  });
  it('red: 22:26 played from its FIRST word (the b9 README\'s premise) is not this file: it starts at mark 671', () => {
    const c = CASES[0], o = ours(c, `${c.verse - 1}.0`).text;
    expect(firstDiff(o, golden(c.file))).not.toBeNull();
    expect(o).toMatch(/^[^\n]*?\[:index mark 671\]/);
  });
});
