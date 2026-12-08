// THE b40 GATE (reference batch 40, 2026-12-06: tt-handoff/shots/b40/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b40-*). TT6 6.0.422, a fresh launch for each speech capture. The first captures of Shir haShirim,
// Kohelet, the "Ashkenazic - Rosowsky/JTS" melody and the non-Torah tutorials.
//   1   Shir haShirim ch. 1, Spiro (the default), from 1:1 w1, Play to end of Aliyah (the tab is the chapter): 0–675
//   2   Kohelet ch. 1, Spiro, the same: 0–889;  extra: Kohelet ch. 3, Spiro (2480–3582)
//   3   Rosowsky/JTS, 1:1 Play to end of Verse: Shir haShirim 0–13, Kohelet 0–24;  extra: Kohelet 3:1 (2453–2476)
//   4a  Haftarah Tutorial "The melody of Etnachta trope phrases", the exercise's Play (Common Melody): 0–12
//   4b  Esther Tutorial, the same lesson (Binder: No detours, its first-open style): 0–12, other bytes than 4a
//   4c  Tehillim Tutorial "Melody of Oleh v'Yored", the page's examples in one string (Sephardic - Syrian): 0–94
// The reader captures go through readerChant (THE play path, as speak-b33 / speak-m5-gates); the tutor ones through the
// tutor's chant path (as speak-tutor). Rules found here (docs/M5-GATES.md "b40"): S4n (stress.ts), R-A6-MAHPAKH (retired
// by reference b50: R-MAHPAKH-SHEWA-STRESS, events.ts, explains Qoh 1:7 in both styles) and R-A6-YORED (events.ts), R-A6-PART (generate.ts), R-DOUBLE-PASHTA-THIRD (units.ts), R-EOC-CARRY (units.ts).
// Extra 3:1 Rosowsky/JTS is byte for byte (R-ROS-MARK-OFFSET: was 9 early; b44's R-GROUP-PASSAGE added 10 at the chapter
// ends of chs. 1–2; reference b45 located the one extra mark at Qoh 1:7 $E70/HA/N.:XFLIYM03; reference b50's probe settled it,
// R-MAHPAKH-SHEWA-STRESS, speak-b50). Pinned (RATCHET): 4c is ours but the H of (OWLEH- before the maqaf (R-NAME-MAQAF-H, 3 marks).
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { playbackOpts } from '../../src/core/speak/speed';
import { parseTraining, isWrapped, lessonVerse, type Lesson } from '../../src/core/tutor/training';
import { parseExercises } from '../../src/core/tutor/exercises';
import { loadHebNames } from '../../src/core/tutor/hebNames';
import { decodeText } from '../../src/core/tutor/decode';
import { DEFAULT_PREFS, tabRows } from '../../src/ui/store';
import { hearSpeakOpts } from '../../src/ui/hear';
import { playSpan, readerChant, tabWords } from '../../src/ui/readerPlay';
import { exerciseChant, prepareLine, type Prepared } from '../../src/ui/tutor/exerciseChant';
import { dataDir, evidenceDir, readData } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const megillot = parseSedrot(readData('encodings/sedrot.xml')).find((r) => r.name === 'Megillot')!;
const BOOK: Record<string, SedrotOption> = {
  sos: megillot.options.find((o) => o.name === 'Shir HaShirim (Song of Songs)')!,
  qoh: megillot.options.find((o) => o.name === 'Kohelet (Ecclesiastes)')!,
};
const SPIRO = 'Ashkenazic - Spiro', ROS = 'Ashkenazic - Rosowsky/JTS';
const rksStyle = (name?: string) => chosenStyle(styles, 'Ruth-Koheles-ShirHashirim', name)!;
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const firstLast = (s: string) => { const m = splitMarks(s).marks; return [markNo(m[0]), markNo(m[m.length - 1])]; };
const report = (ours: string, gold: string) => firstDiff(ours, gold)?.report ?? 'byte-identical';

/** Play from the tab's verse 1 w1 (`aliyah`: Play to end of Aliyah; `verse`: Play to end of Verse) */
function reader(book: keyof typeof BOOK, ch: number, mode: 'aliyah' | 'verse', style: Style): string {
  const o = BOOK[book], t = tabParts(o)[ch - 1];
  const l = tabRows(t, db);
  if ('error' in l) throw new Error(l.error);
  const w = tabWords(l.rows, l.nMain, t.range.book);
  const sp = playSpan({ kind: 'mode', mode }, { anchor: '0.0', focus: '0.0' }, w.groups, l.nMain);
  const r = readerChant(db, o, t.key, {}, sp, style, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
}

type ReaderCase = { f: string; book: keyof typeof BOOK; ch: number; mode: 'aliyah' | 'verse'; style: string; bytes: number; first: number; last: number; sha: string };
const READER: ReaderCase[] = [
  { f: 'b40-1-sos-ch1-spiro-default-play-to-end-of-chapter.txt', book: 'sos', ch: 1, mode: 'aliyah', style: SPIRO, bytes: 25310, first: 0, last: 675,
    sha: '20e3bbe2b0d3817d5501bc5e48c23304b84e1e33c54eac1bc3fd0173842d7ca9' },
  { f: 'b40-2-koh-ch1-spiro-default-play-to-end-of-chapter.txt', book: 'qoh', ch: 1, mode: 'aliyah', style: SPIRO, bytes: 33796, first: 0, last: 889,
    sha: 'c9817e2ac45dcbf88898d18b7f1ab67e7c5f70e08f31d44fc2cf4125b2c73b2c' },
  { f: 'b40-extra-koh-ch3-spiro-play-to-end-of-chapter.txt', book: 'qoh', ch: 3, mode: 'aliyah', style: SPIRO, bytes: 42849, first: 2480, last: 3582,
    sha: '2659592bbf651aa010666a6327c1a22d3fe587e04a0294e8b666346f16b260a0' },
  { f: 'b40-3a-sos-1_1-rosowsky-jts-play-to-end-of-verse.txt', book: 'sos', ch: 1, mode: 'verse', style: ROS, bytes: 682, first: 0, last: 13,
    sha: '2a06f5ef74788ccaa52a4dc37b03577049d88313d27e8993410aae894f768b7f' },
  { f: 'b40-3b-koh-1_1-rosowsky-jts-play-to-end-of-verse.txt', book: 'qoh', ch: 1, mode: 'verse', style: ROS, bytes: 1078, first: 0, last: 24,
    sha: '17f8a932eab703ccee214e0cf2172259b2b2bd3b5bab55b38d7de98dbfb48d42' },
];
const ROS_3_1: ReaderCase = { f: 'b40-extra-koh-3_1-rosowsky-jts-play-to-end-of-verse.txt', book: 'qoh', ch: 3, mode: 'verse', style: ROS, bytes: 1123,
  first: 2453, last: 2476, sha: 'a308ed1bb9569e64d523dc96d912245066fc641953523549743cbf83312936cc' };
/** R-ROS-MARK-OFFSET (settled by reference b50, R-MAHPAKH-SHEWA-STRESS, speak-b50): was 9 marks early, then (reference b44,
 * R-GROUP-PASSAGE) 1 late: the PASHTA's b on Qoh 1:7 $E70/HA/N.:XFLIYM03 (b45), which the original does not sing. Now 0. */

describe('b40 1-3: Shir haShirim and Kohelet, Spiro and Rosowsky/JTS, byte for byte', () => {
  for (const c of [...READER, ROS_3_1]) {
    it(`positive control: ${c.f} is the door's file, ${c.bytes} B, marks ${c.first}–${c.last}; the style is ${c.style}`, () => {
      const g = golden(c.f);
      expect([sha(g), Buffer.byteLength(g)]).toEqual([c.sha, c.bytes]);
      expect(firstLast(g)).toEqual([c.first, c.last]);
      expect(rksStyle(c.style).name).toBe(c.style);
    });
  }
  it('the default style of Shir haShirim and Kohelet is Spiro, and the melody list is Spiro and Rosowsky/JTS (README, 1-sos-melody-list.png)', () => {
    expect(BOOK.sos.type).toBe('Ruth-Koheles-ShirHashirim');
    expect(BOOK.qoh.type).toBe('Ruth-Koheles-ShirHashirim');
    expect(rksStyle().name).toBe(SPIRO);
    expect(styles.filter((s) => s.type === 'Ruth-Koheles-ShirHashirim').map((s) => s.name)).toEqual([SPIRO, ROS]);
    expect(tabParts(BOOK.qoh).length).toBe(12); // 12 chapter tabs (README: "Kohelet has 12 tabs")
  });
  for (const c of READER) {
    it(`BYTE FOR BYTE: ${c.f.replace(/^b40-/, '').replace(/\.txt$/, '')}`, () => {
      const t = reader(c.book, c.ch, c.mode, rksStyle(c.style));
      expect(report(t, golden(c.f))).toBe('byte-identical');
      expect(t === golden(c.f)).toBe(true);
    });
  }
  it('BYTE FOR BYTE (R-ROS-MARK-OFFSET settled, b50): Kohelet 3:1 Rosowsky/JTS', () => {
    const t = reader('qoh', 3, 'verse', rksStyle(ROS));
    expect(report(t, golden(ROS_3_1.f))).toBe('byte-identical');
    expect(t).toBe(golden(ROS_3_1.f));
  });
  // reds: each gate depends on its inputs
  it('red: each Spiro capture in Rosowsky/JTS, and each Rosowsky/JTS capture in Spiro, is not the golden', () => {
    for (const c of READER) {
      const other = rksStyle(c.style === SPIRO ? ROS : SPIRO);
      expect(reader(c.book, c.ch, c.mode, other) === golden(c.f), c.f).toBe(false);
    }
  });
  it('red (R-EOC-CARRY): Kohelet ch. 3 with Spiro\'s TIPCHA END_OF_CHAPTER context renamed: 3:1 w1 is plain, red at mark 2480', () => {
    const s = rksStyle(SPIRO);
    const tropes = new Map(s.tropes), t = tropes.get('TIPCHA')!;
    tropes.set('TIPCHA', { ...t, contexts: t.contexts.map((x) => (x.attrs.END_OF_CHAPTER ? { ...x, attrs: { ...x.attrs, END_OF_CHAPTER: 'xTRUE' } } : x)) });
    const d = firstDiff(reader('qoh', 3, 'aliyah', { ...s, tropes }), golden(READER[2].f));
    expect(d?.mark).toBe(0); // the first mark of the call, 2480
  });
}, 120000);

// ───────────────────────── 4: the tutor
const heb = loadHebNames(readData('encodings/tropenames3.xml'));
const sets = parseTraining(readData('encodings/training.xml'));
const lessonOf = (set: string, name: string): Lesson => sets.find((s) => s.name === set)!.lessons.find((x) => x.name === name)!;
const readR1 = (n: string) => {
  const f = fs.readdirSync(path.join(dataDir, 'tutorials')).find((x) => x.toLowerCase() === `${n.toLowerCase()}.txt`);
  if (!f) throw new Error(`no exercise file ${n}`);
  return decodeText(new Uint8Array(fs.readFileSync(path.join(dataDir, 'tutorials', f))));
};
const appOpts = () => hearSpeakOpts(DEFAULT_PREFS, playbackOpts(DEFAULT_PREFS.speed, DEFAULT_PREFS.voiceLevel));
const prepared = (l: Lesson, st: Style): Prepared => {
  const ex = parseExercises(readR1(l.exercises!), l.twoLine, isWrapped(l))[0];
  return prepareLine(ex.reveal ?? ex.show, heb, st.encoding, l.type, lessonVerse(l));
};
const tutorChant = (l: Lesson, st: Style, p = prepared(l, st)) => exerciseChant(p, st, l.type, appOpts()).text;
const tutorGolden = (f: string) => golden(f).split('\n').filter((x) => x.trim()).pop()!;

type TutorCase = { f: string; set: string; lesson: string; style: string; bytes: number; marks: number; sha: string };
const TUTOR: TutorCase[] = [
  { f: 'b40-4a-tut-haftarah-etnachta-phrases-exercise.txt', set: 'Haftarah Tutorial', lesson: 'The melody of Etnachta trope phrases', style: 'Ashkenazic - Common Melody',
    bytes: 674, marks: 13, sha: '16fcb0c2a863806f9db6c7709609bf902ed84fe97e38805d22f041500be986b4' },
  { f: 'b40-4b-tut-esther-etnachta-exercise.txt', set: 'Esther Tutorial', lesson: 'The melody of Etnachta trope phrases', style: 'Ashkenazic - Binder: No detours ',
    bytes: 674, marks: 13, sha: '3980864984823fb7a4a5ab36f6ff8e30f2fcd2d1ff2697b2c252e5cba55c604b' },
  { f: 'b40-4c-tut-tehillim-oleh-veyored-examples.txt', set: 'Tehillim Tutorial', lesson: "Melody of Oleh v'Yored", style: 'Sephardic - Syrian',
    bytes: 3609, marks: 95, sha: '6b95504a4881f8d41c0a64b2ff68b1a7867a2250321abd7a5b5f9714765bba0d' },
];
const tc = (k: number) => {
  const c = TUTOR[k], l = lessonOf(c.set, c.lesson);
  return { c, l, st: chosenStyle(styles, styleType(l.type), undefined)! };
};
/** R-NAME-MAQAF-H: the golden's marks where the OLEH name's (OWLEH- sounds its H before the maqaf (ours: silent) */
const OLEH_H = [7, 45, 80];

describe('b40 4: the Haftarah, Esther and Tehillim tutorials', () => {
  TUTOR.forEach((c, k) => {
    it(`positive control: ${c.f} is the door's file, ${c.bytes} B, marks 0–${c.marks - 1}; the lesson's first-open style is ${c.style.trim()}`, () => {
      const g = golden(c.f);
      expect([sha(g), Buffer.byteLength(g)]).toEqual([c.sha, c.bytes]);
      expect(firstLast(tutorGolden(c.f))).toEqual([0, c.marks - 1]);
      expect(tc(k).st.name).toBe(c.style);
    });
  });
  it('4a and 4b are the same four names (mercha tipcha munach etnachta) and different bytes', () => {
    expect(golden(TUTOR[0].f)).not.toBe(golden(TUTOR[1].f));
    const words = (s: string) => splitMarks(s).marks.length;
    expect(words(tutorGolden(TUTOR[0].f))).toBe(words(tutorGolden(TUTOR[1].f)));
  });
  for (const k of [0, 1]) {
    it(`BYTE FOR BYTE: ${TUTOR[k].set}, ${TUTOR[k].lesson}`, () => {
      const { l, st } = tc(k);
      const t = tutorChant(l, st);
      expect(report(t, tutorGolden(TUTOR[k].f))).toBe('byte-identical');
      expect(t === tutorGolden(TUTOR[k].f)).toBe(true);
    });
  }
  it('RATCHET (R-NAME-MAQAF-H): Tehillim "Melody of Oleh v\'Yored" byte for byte but the H of (OWLEH- at golden marks 7, 45, 80', () => {
    const { l, st } = tc(2);
    const ours = splitMarks(tutorChant(l, st)), g = splitMarks(tutorGolden(TUTOR[2].f));
    expect(ours.head).toBe(g.head);
    expect(ours.marks.length).toBe(g.marks.length);
    const differ = g.marks.flatMap((m, i) => (m === ours.marks[i] ? [] : [i]));
    expect(differ).toEqual(OLEH_H);
    for (const i of OLEH_H) expect(ours.marks[i].replace(/ \]$/, 'H <0,165> ]')).toBe(g.marks[i]);
  });
  it.fails('BYTE FOR BYTE (fails: R-NAME-MAQAF-H): Tehillim "Melody of Oleh v\'Yored"', () => {
    const { l, st } = tc(2);
    expect(tutorChant(l, st)).toBe(tutorGolden(TUTOR[2].f));
  });
  // reds
  it('red: 4a in the Esther style and 4b in the Haftarah style are not the goldens', () => {
    const a = tc(0), b = tc(1);
    expect(tutorChant(a.l, b.st) === tutorGolden(TUTOR[0].f)).toBe(false);
    expect(tutorChant(b.l, a.st) === tutorGolden(TUTOR[1].f)).toBe(false);
  });
  it('red (R-A6-PART): 4c with each phrase chanted on its own (A6 not carried across phrases): marks 12 and 50–52 are not the golden\'s', () => {
    const { l, st } = tc(2);
    const p = prepared(l, st);
    expect(p.phrases.length).toBe(7);
    const g = splitMarks(tutorGolden(TUTOR[2].f)).marks.map((m) => m.replace(/^\[:index mark \d+\]/, ''));
    const each = p.rows.flatMap((r, i) => splitMarks(exerciseChant({ phrases: [p.phrases[i]], rows: [r], verse: p.verse }, st, l.type, appOpts()).text).marks)
      .map((m) => m.replace(/^\[:index mark \d+\]/, ''));
    // (each call also ends its last rest as a call does, so the phrase-end rests differ as well; the notes are the point)
    const differ = g.flatMap((m, i) => (m === each[i] || /\[JH<\d+,>-\]/.test(m) ? [] : [i]));
    expect(differ).toEqual([7, 12, 45, 50, 51, 52, 80]);
    expect([g[12], each[12]]).toEqual(['[Y <0,147>AX<82,147> ]', '[Y <0,147>AX<122,147> ]']);
  });
});
