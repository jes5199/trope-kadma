// THE b11 GATE (reference batch 11 answers, 2026-12-05: tt-handoff/shots/b11/README.txt, copied to
// tests/fixtures/golden/b11-*.txt; the reference's SHA256SUMS pinned below). TT6 6.0.422, baseline prefs. One speak() call
// each, through the app's play path (playSpan → readerChant with the ticked tabs, DEFAULT_PREFS).
//   1. b11-lam-ch3-only-play.txt  Megillat Eichah with ONLY Ch. 3 ticked (Manage sections: Clear all boxes, Chapter 3,
//      OK), the first word of 3:1 selected, toolbar Play: marks 0–1458 (numbering from 0 with one chapter ticked).
//      Spiro's Ch. 3 themes A/B/C (B4).
//   2. b11-lam3-39-…-ch3-only-ticked.txt  the same state, Lam 3:39 from its first word, Play to end of Verse: 820–841.
//   3. b11-psa22-26-…-from-first-word.txt  Ps 22:26 from M"71/)IT./:KF81]3 (status "MERCHA with REVIA KATAN"): 671–704.
//      CORRECTS b9 (whose 22:26 capture started at the SECOND word): the original sings the clicked word.
//   4. b11-psa31-19-…-from-first-word.txt  Ps 31:19 from T."71)FLA81M:NFH]3 (status "MERCHA with REVIA KATAN"): 595–627.
//   5. b11-psa22-25-…-from-last-word.txt   Ps 22:25 from its last word $FM"75(A00 (status "SILLUQ"): 666–669.
// RATCHET: KNOWN lists, per file, the first differing mark and both mark counts, with a reason and an R-* hypothesis.
// A new or changed difference fails, and so does a fixed one (delete its entry). It only shrinks.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { melodyTips } from '../../src/core/melody/passages';
import { loadTropeNames, traditionOf } from '../../src/core/tropes/names';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { DEFAULT_PREFS, tabRows } from '../../src/ui/store';
import { playSpan, readerChant, tabWords, wordOrder, type PlayRequest } from '../../src/ui/readerPlay';
import { statusTrope } from '../../src/ui/StatusBar';
import { wordInfo } from '../../src/ui/wordInfo';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const options = sedrot.flatMap((r) => r.options);
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const chapter = (n: number) => options.find((o) => o.type === 'Tehillim' && o.name === `Tehillim Chapter ${n}`)!;
const eichah = sedrot.find((r) => r.name === 'Megillat Eichah (Lamentations)')!.options[0];
/** Manage sections: Clear all boxes, then Chapter 3 */
const CH3: Record<string, boolean> = { R1: false, 'R1.2': false, 'R1.3': true, 'R1.4': false, 'R1.5': false };
const ALL: Record<string, boolean> = {};

function tab(o: SedrotOption, key: string) {
  const t = tabParts(o).find((x) => x.key === key)!;
  const l = tabRows(t, db);
  if ('error' in l) throw new Error(l.error);
  return { t, l, ...tabWords(l.rows, l.nMain, t.range.book) };
}
const PS22 = tab(chapter(22), 'R1');
const last22_25 = wordOrder(PS22.groups).filter((k) => k.startsWith('24.')).pop()!;

type Case = { file: string; o: SedrotOption; tab: string; ticked: Record<string, boolean>; req: PlayRequest; at: string; marks: [number, number]; sha: string };
const verse: PlayRequest = { kind: 'mode', mode: 'verse' };
const CASES: Case[] = [
  { file: 'b11-lam-ch3-only-play.txt', o: eichah, tab: 'R1.3', ticked: CH3, req: { kind: 'play' }, at: '0.0', marks: [0, 1458], sha: '1d2d6d30f08f66817ceb4797cb11b07cc3439a028bfcf355e004aeb7629bdec1' },
  { file: 'b11-lam3-39-play-to-end-of-verse-ch3-only-ticked.txt', o: eichah, tab: 'R1.3', ticked: CH3, req: verse, at: '38.0', marks: [820, 841], sha: 'e573df939d6c126ede03b998b50374e0f683dac2503a90171d702dcc1fb47578' },
  { file: 'b11-psa22-26-play-to-end-of-verse-from-first-word.txt', o: chapter(22), tab: 'R1', ticked: ALL, req: verse, at: '25.0', marks: [671, 704], sha: '8329d8e96d868018f43e2e03d38ab97639eac2da28b6a97e5e804f28af978da0' },
  { file: 'b11-psa31-19-play-to-end-of-verse-from-first-word.txt', o: chapter(31), tab: 'R1', ticked: ALL, req: verse, at: '18.0', marks: [595, 627], sha: 'a0e5c74536793d3c2ec69184fe6c9b75ccabfcac23657d89f7a9417339748424' },
  { file: 'b11-psa22-25-play-to-end-of-verse-from-last-word.txt', o: chapter(22), tab: 'R1', ticked: ALL, req: verse, at: last22_25, marks: [666, 669], sha: '764f0b2da4f3b61929bddbfcca316a8da3c556e6c7bfb2b46eec4a7c10e7b4db' },
];
type Known = { mark: number | 'header'; ours: number; golden: number; reason: string; hypothesis: string };
// R-THEME-EOC settled (reference b12: 3:66 alike with Ch. 4 ticked; context.ts selectIn): the Ch. 3 play is byte-identical.
const KNOWN: Record<string, Known> = {};

const ours = (c: Pick<Case, 'o' | 'tab' | 'ticked' | 'req' | 'at'>) => {
  const w = tab(c.o, c.tab);
  const sp = playSpan(c.req, { anchor: c.at, focus: c.at }, w.groups, w.l.nMain);
  const r = readerChant(db, c.o, c.tab, c.ticked, sp, chosenStyle(styles, styleType(c.o.type), undefined)!, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r.chant;
};
const state = (c: Case) => {
  const o = ours(c), g = golden(c.file), d = firstDiff(o.text, g);
  return d && { mark: d.mark, ours: splitMarks(o.text).marks.length, golden: splitMarks(g).marks.length };
};

it('positive control: the copies are the door\'s bytes; the tabs and clicked words are the described ones; the goldens are the described spans', () => {
  for (const c of CASES) {
    expect(createHash('sha256').update(fs.readFileSync(path.join(evidenceDir, c.file))).digest('hex'), c.file).toBe(c.sha);
    const m = splitMarks(golden(c.file)).marks;
    expect([Number(/mark (\d+)/.exec(m[0])![1]), Number(/mark (\d+)/.exec(m[m.length - 1])![1]), m.length], c.file).toEqual([c.marks[0], c.marks[1], c.marks[1] - c.marks[0] + 1]);
  }
  expect(tabParts(eichah).map((t) => `${t.key} ${t.label}`)).toEqual(['R1 Ch. 1', 'R1.2 Ch. 2', 'R1.3 Ch. 3', 'R1.4 Ch. 4', 'R1.5 Ch. 5']);
  const lam3 = tab(eichah, 'R1.3');
  expect([lam3.l.rows[0].chapter, lam3.l.rows[0].verse, lam3.l.rows[38].verse, lam3.l.rows.length]).toEqual([3, 1, 39, 66]);
  expect(PS22.l.rows[25].text.split(' ')[0]).toBe('M"71/)IT./:KF81]3');
  expect(tab(chapter(31), 'R1').l.rows[18].text.split(' ')[0]).toBe('T."71)FLA81M:NFH]3');
  expect([last22_25, PS22.l.rows[24].text.trim().split(' ').pop()]).toEqual(['24.12', '$FM"75(A00?']);
});

describe('RATCHET: b11, by mark', () => {
  for (const c of CASES) it(`${c.file}: equal, or exactly the known difference`, () => {
    const k = KNOWN[c.file];
    if (k) expect(k.reason && /^R-/.test(k.hypothesis)).toBeTruthy();
    const got = state(c);
    expect(got, got ? firstDiff(ours(c).text, golden(c.file))!.report : 'byte-identical').toEqual(k ? { mark: k.mark, ours: k.ours, golden: k.golden } : null);
  });
  it('Lam Ch. 3 alone: every mark before 3:66 is equal (the themes A/B/C of 3:1–3:65, B4)', () => {
    const o = splitMarks(ours(CASES[0]).text).marks, g = splitMarks(golden(CASES[0].file)).marks;
    expect(o.slice(0, 1431)).toEqual(g.slice(0, 1431));
  });
});

describe('the gate goes red (each string against a near miss)', () => {
  it('red: Lam Ch. 3 played with EVERY tab ticked (the call starts at Ch. 1: no mark 0 at 3:1)', () => {
    expect(firstDiff(ours({ ...CASES[0], ticked: ALL }).text, golden(CASES[0].file))?.mark).toBe(0);
  });
  it('red: Lam 3:39 with every tab ticked (marks numbered from Ch. 1)', () => {
    expect(firstDiff(ours({ ...CASES[1], ticked: ALL }).text, golden(CASES[1].file))?.mark).toBe(0);
  });
  for (const c of CASES.slice(2, 4)) it(`red: ${c.file} from the second word (b9's premise) is not this file`, () => {
    expect(firstDiff(ours({ ...c, at: `${c.at.split('.')[0]}.1` }).text, golden(c.file))).not.toBeNull();
  });
  it('red: 22:25 from the verse\'s first word', () => {
    expect(firstDiff(ours({ ...CASES[4], at: '24.0' }).text, golden(CASES[4].file))).not.toBeNull();
  });
});

describe('Lam 3:39 status bar (Ch. 3 only): the theme note on every word, the read prefix (AL- of the ketiv) with no trope name', () => {
  const spiro = chosenStyle(styles, 'Eichah', undefined)!;
  const names = loadTropeNames(readData('encodings/tropenames3.xml'));
  const tradition = traditionOf(names, spiro.encoding);
  const lam3 = tab(eichah, 'R1.3');
  const tips = melodyTips(spiro);
  const status = (wi: number) => statusTrope(wordInfo('lam', lam3.info, 38, wi, tips)!, tradition, names);
  it('the first word: the shot lam3-39-status.png', () => {
    expect(`(${wordInfo('lam', lam3.info, 38, 0, tips)!.ref})  Trope: ${status(0)}`).toBe('(LAM 3:39)  Trope: [Use Theme C melody for this word.]  PASHTA');
  });
  it('word by word (README b11 3): PASHTA, MUNACH, KATON, TIPCHA, then (AL- with the note and no name', () => {
    expect(lam3.l.rows[38].text.split(' ')[4]).toBe('(AL-*XE+:)OW');
    const keys = wordOrder(lam3.groups).filter((k) => k.startsWith('38.'));
    expect(keys.slice(0, 5).map((k) => status(Number(k.split('.')[1])))).toEqual(['PASHTA', 'MUNACH', 'KATON', 'TIPCHA', ''].map((n) => `[Use Theme C melody for this word.]${n ? `  ${n}` : ''}`));
  });
});
