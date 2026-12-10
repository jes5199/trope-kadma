// THE b65b GATE (reference batch 65b, 2026-12-09: the two known diffs of b65; tt-handoff/shots/b65b/README.txt, SHA256SUMS
// verified; copies in tests/fixtures/golden/b65b-*). TT6 6.0.422 under Wine, Diaspora, a fresh launch per capture, Play to
// end of Verse from the verse's w1, through the app's play path (readerChant, DEFAULT_PREFS):
//   1  custom chapter Eze 36 (Haftarah type, R1 EZE36:1-36:38), Common Melody: 36:1 0–45, 36:2 47–104, 36:3 106–210
//   2  Tehillim by Chapter, Sephardic - Syrian: Ps 26 0–38, Ps 35 0–26, Ps 14 0–51
// Rules (each seen red, documented where its code is; docs/OBSERVED.md "reference batch 65b"):
//   R-QAMATS-SHEWA-CONJ (syllabify.ts W6q): 1, Eze 36:2 HF71Y:TFH (b65 8's Eze 36:4 numbering, tt-58ly);
//   R-LENT-UNIT (allocate.ts K2, events.ts): b65 7's Ps 144:1 and 28:1 (tt-wseg), and ps-book1 21:2 (was R-KETIV-UPBEAT).
//   R-NAME-SHUREQ-PREFIX (syllabify.ts nameOfHashem, generate.ts syllablePhonemes): 2, Ps 26:1 W./BA/YHWF71H (as ps-book1's
//   26:1): the conjunction's U and the prefix's A1 in one mark.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Note } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { customCatalog, openedName } from '../../src/core/custom/custom';
import { tokenizeWord } from '../../src/core/notation/tokenize';
import { syllabifyWord, type Syllable } from '../../src/core/syllables/syllabify';
import { allocate } from '../../src/core/melody/allocate';
import { DEFAULT_PREFS, tabRows } from '../../src/ui/store';
import { playSpan, readerChant, tabWords } from '../../src/ui/readerPlay';
import { evidenceDir, readData } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const RAW = readData('readings.jsonl');
const db = parseReadings(RAW);
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const CM = 'Ashkenazic - Common Melody', SYRIAN = 'Sephardic - Syrian';
const opt = (reading: string, name: string): SedrotOption => sedrot.find((r) => r.name === reading)!.options.find((o) => o.name === name)!;
/** A custom reading of type Haftarah whose Reading 1 is the whole chapter (the classic form's Open, unsaved). */
const chapter = (range: string): SedrotOption => customCatalog([openedName({ name: '', type: 'haftarah', slots: { R1: range } })], db)[0].options[0];
const psalm = (n: number) => () => opt('Tehillim by Chapter', `Tehillim Chapter ${n}`);
const eze36 = () => chapter('EZE36:1-36:38');

type Case = { k: string; f: string; o: () => SedrotOption; ch: number; v: number; style?: string; bytes: number; first: number; last: number; sha: string };
const CASES: Case[] = [
  { k: '1-eze36_1', f: 'b65b-1-eze36_1.txt', o: eze36, ch: 36, v: 1, style: CM, bytes: 1883, first: 0, last: 45,
    sha: '30350e031264c80120a11979621fde7a7cba8d7e71bf4a4d16859cabb6e465d6' },
  { k: '1-eze36_2', f: 'b65b-1-eze36_2.txt', o: eze36, ch: 36, v: 2, style: CM, bytes: 2276, first: 47, last: 104,
    sha: '869f1a2251ad7349b2be41deab9f2822a631f11386300420e4ec5fb6191972cc' },
  { k: '1-eze36_3', f: 'b65b-1-eze36_3.txt', o: eze36, ch: 36, v: 3, style: CM, bytes: 4145, first: 106, last: 210,
    sha: 'ec40fa4f101bf44e502a6f86c807132fdbdd0611847fe86b4d15c215d8c2394e' },
  { k: '2-ps14', f: 'b65b-2-ps14.txt', o: psalm(14), ch: 14, v: 1, bytes: 2053, first: 0, last: 51,
    sha: '0b3991f3e963b1b2e45e6f68b8f8bafad7a42cacea830b8646290dcd3e08eb32' },
  { k: '2-ps26', f: 'b65b-2-ps26.txt', o: psalm(26), ch: 26, v: 1, bytes: 1637, first: 0, last: 38,
    sha: '19e4f99090a143571de5e1d254aa97bba687ddf2055542794f9c39cd914028a9' },
  { k: '2-ps35', f: 'b65b-2-ps35.txt', o: psalm(35), ch: 35, v: 1, bytes: 1183, first: 0, last: 26,
    sha: 'dbcab0e9f672dc2a974c2747a36b6747452aa807fc1dde00af26631f7041606a' },
];
const byK = (k: string) => CASES.find((c) => c.k === k)!;
const EXACT = ['1-eze36_1', '1-eze36_2', '1-eze36_3', '2-ps14', '2-ps35'];

/** Play to end of Verse from the verse's w1 on the reading's first tab. `d`: other readings (the red tests' edits). */
const run = (c: Case, d = db): string => {
  const o = c.o(), st = chosenStyle(styles, styleType(o.type), c.style)!;
  const t = tabParts(o)[0];
  const l = tabRows(t, d);
  if ('error' in l) throw new Error(l.error);
  const w = tabWords(l.rows, l.nMain, t.range.book);
  const vi = l.rows.findIndex((r) => r.chapter === c.ch && r.verse === c.v);
  const key = `${vi}.0`;
  const r = readerChant(d, o, t.key, {}, playSpan({ kind: 'mode', mode: 'verse' }, { anchor: key, focus: key }, w.groups, l.nMain), st, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
/** readings.jsonl with one verse's text edited (`from` must occur in it). */
const edited = (book: string, ch: number, v: number, from: string, to: string) => {
  const head = `"book": "${book}", "chapter": ${ch}, "verse": ${v},`;
  const raw = RAW.split('\n').map((l) => (l.includes(head) ? l.replace(from, to) : l)).join('\n');
  expect(raw).not.toBe(RAW);
  return parseReadings(raw);
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const marksOf = (s: string) => splitMarks(s).marks;
const body = (m: string) => m.replace(/^\[:index mark \d+\]/, '');
const byMark = (s: string) => new Map(marksOf(s).map((m) => [markNo(m), body(m)]));
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';

describe('b65b: the captures', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks ${c.first}–${c.last}, one verse)`, () => {
      const g = golden(c.f), m = marksOf(g);
      expect([sha(g), Buffer.byteLength(g)]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([c.first, c.last, c.last - c.first + 1]);
      expect((g.match(/\.\]/g) ?? []).length).toBe(1);
    });
  }
  it('positive control: the readings open as the README says (one tab; Common Melody, Syrian)', () => {
    expect(tabParts(eze36()).map((t) => `${t.label} ${t.raw}`)).toEqual(['Section 1 EZE36:1-36:38']);
    for (const c of CASES) expect(chosenStyle(styles, styleType(c.o().type), c.style)!.name.trim(), c.k).toBe(c.k.startsWith('1') ? CM : SYRIAN);
  });
  for (const k of EXACT) {
    it(`BYTE GATE: ${k}`, () => {
      const c = byK(k), o = run(c), g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o === g).toBe(true);
    });
  }
  it('the Eze 36 marks chain: 36:1 ends at 45, 36:2 starts at 47 (the rest 46 between), 36:3 at 106, b65 8\'s 36:4 at 212', () => {
    const last = (f: string) => markNo(marksOf(golden(f)).at(-1)!), first = (f: string) => markNo(marksOf(golden(f))[0]);
    expect([last('b65b-1-eze36_1.txt'), first('b65b-1-eze36_2.txt'), last('b65b-1-eze36_2.txt'), first('b65b-1-eze36_3.txt'),
      last('b65b-1-eze36_3.txt'), first('b65-8-eze36_4.txt')]).toEqual([45, 47, 104, 106, 210, 212]);
  });
}, 300000);

// 1 (tt-58ly): the one mark was Eze 36:2's HF71Y:TFH
describe('b65b 1: Eze 36:2 HF71Y:TFH (R-QAMATS-SHEWA-CONJ)', () => {
  it('the golden: `H \'AH | Y AX | T AH | L \'AH` (marks 100–103), the shewa after the mercha-stressed qamats vocal', () => {
    const g = byMark(golden('b65b-1-eze36_2.txt'));
    expect([100, 101, 102, 103].map((m) => g.get(m))).toEqual(["[H <0,247>'AH<326,247> ]", '[Y <0,247>AX<61,247> ]', '[T <0,247>AH<326,247> ]',
      "[L <0,196>'AH<326,196> ]"]);
  });
  it('the rule: a qamats stressed by 74, 71 or 93 before a shewa and a plain full-vowel letter (not in Psalms: W6d)', () => {
    const syl = (w: string) => syllabifyWord(tokenizeWord(w)).map((s: Syllable) => `${s.stressed ? "'" : ''}${s.vowel}`).join(' ');
    expect(syl('HF71Y:TFH')).toBe("'AH AX AH");
    expect(syl('W:/HF74Y:TFH')).toBe("AX 'AH AX AH"); // Jer 33:9 (uncaptured)
    expect(syl('HF92Y:TFH')).toBe("'AH AH"); // a disjunctive: W6, silent (pausal LF92Y:LFH alike)
    expect(syl('LF92Y:LFH')).toBe("'AH AH");
    expect(syl('HF70Y:TFH')).toBe("'AH AH"); // Jer 32:31's mehuppakh: left out (UNVERIFIED), as in W6d
  });
  it('red (R-QAMATS-SHEWA-CONJ): with the shewa hinted silent (HF71Y:]-TFH), 36:2 is one mark short from 100 (`H \'AH Y`)', () => {
    const o = run(byK('1-eze36_2'), edited('eze', 36, 2, 'HF71Y:TFH', 'HF71Y:]-TFH'));
    expect(firstDiff(o, golden('b65b-1-eze36_2.txt'))?.mark).toBe(100 - 47);
    expect(marksOf(o).length).toBe(marksOf(golden('b65b-1-eze36_2.txt')).length - 1);
  });
}, 300000);

// 2 (tt-wseg): the empty note after a one-word first stich (R-PSALM-EMPTY-SYL) and its length (R-LENT-UNIT)
describe('b65b 2: Psalm openings in Syrian (R-LENT-UNIT)', () => {
  it('Ps 26 (w2 M\'HUPACH) and 35 (w2 MUNACH): the empty note e 326 at mark 5, after the rest; the next unit has syllables of its own', () => {
    for (const f of ['b65b-2-ps26.txt', 'b65b-2-ps35.txt']) {
      const g = byMark(golden(f));
      expect([g.get(4), g.get(5)], f).toEqual(['[JH<326,>-]', "[<0,147>'<326,147><0,147> ]"]);
    }
  });
  it('Ps 14:1 (a two-word first stich, "Lamnatzeach l\'David = amar"): no empty note after the rest (mark 12 is amar\'s alef)', () => {
    const g = byMark(golden('b65b-2-ps14.txt'));
    expect([10, 11, 12, 13].map((m) => g.get(m))).toEqual(["[V <0,147>'IY<652,147>D <0,147> ]", '[JH<652,>-]', '[JH<10,>AH<326,147> ]', "[M <0,147>'AH<326,147>R <0,147> ]"]);
    expect(golden('b65b-2-ps14.txt')).not.toContain("[<0,147>'<");
  });
  // The note's length: TZINNORIT and M'HUPACH upbeats are both d8 (Syrian); k = 0 sings e. 489, k = 1 e 326.
  const notes: Note[] = [{ pitch: 'd', duration: '8', upbeat: true, cont: null, extra: null, raw: {} }, { pitch: 'd', duration: '8', upbeat: false, cont: null, extra: null, raw: {} }];
  const syls: Syllable[] = [{ letters: [0, 0], vowel: '', kind: 'full', stressed: true, morpheme: 0, subword: 0 },
    { letters: [1, 2], vowel: 'AH', kind: 'full', stressed: false, morpheme: 0, subword: 0 }];
  const empty = (last: boolean, lent?: number) => allocate(notes, { syllables: syls, owned: [0, 1], stressSyl: 1, last, lent })[0][0].dur;
  it('allocate: a one-syllable lent prefix as the unit\'s only pre-tonic syllable is k = 0 only on a unit that is not its word\'s last', () => {
    expect([empty(false, 1), empty(true, 1), empty(false), empty(true)]).toEqual([6, 8, 8, 8]);
  });
  it('the b65 goldens: 144:1 and 28:1 (TZINNORIT, then the word\'s M\'HUPACH) 489, 98:1 (M\'HUPACH, the word\'s one unit) 326', () => {
    for (const [f, ms] of [['b65-7-ps144.txt', 489], ['b65-7-ps28.txt', 489], ['b65-7-ps98.txt', 326]] as const) {
      expect(golden(f), f).toContain(`[<0,147>'<${ms},147><0,147> ]`);
    }
  });
  it('red/green (R-LENT-UNIT): 98:1 $I70YRW. with a tzinnorit put before its mehuppakh ($I82YR70W.) sings the empty note 489', () => {
    const c98 = { ...byK('2-ps35'), o: psalm(98), ch: 98 };
    const note = (s: string) => byMark(s).get(4);
    expect(note(run(c98))).toBe("[<0,147>'<326,147><0,147> ]");
    expect(note(run(c98, edited('psa', 98, 1, '$I70YRW.', '$I82YR70W.')))).toBe("[<0,147>'<489,147><0,147> ]");
  });
  it('R-NAME-SHUREQ-PREFIX: Ps 26:1 W./BA/YHWF71H sings `U B A1<0>` in one mark (golden mark 29), then `D O`', () => {
    const o = marksOf(run(byK('2-ps26'))), g = marksOf(golden('b65b-2-ps26.txt'));
    expect([o.length, g.length]).toEqual([39, 39]);
    expect([body(o[29]), body(o[30])]).toEqual(['[U <326,147>B A1<0,147> ]', '[D <0,147>O <326,147> ]']);
    expect(o.map(body)).toEqual(g.map(body));
  });
  it('BYTE GATE (R-NAME-SHUREQ-PREFIX): Ps 26', () => expect(run(byK('2-ps26'))).toBe(golden('b65b-2-ps26.txt')));
}, 300000);
