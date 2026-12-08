// THE TUTOR GATES (M8 part 2, reference msg 50602, batch m591 in docs/OBSERVED.md). What the exercise panel's Play speaks,
// against the original app's own speak() strings, BYTE FOR BYTE, built through the tutor's real chant path: the lesson
// in training.xml → its R1 file (parseExercises, with the lesson's TWOLINE and WRAPPED) → %HEB_VALUE_X% spelled in the
// style's ENCODING (prepareLine) → exerciseChant (playCall → the speak-string generator), with the app's default What
// you hear / Speed / Voice options (hearSpeakOpts(DEFAULT_PREFS, playbackOpts(...)), as App's tutorSpeakOpts). Torah
// set, default speed and volume, 207 config:
//   m591-torah-2B-example-line1   "The melody of Etnachta trope phrases" (2B), first line, Common Melody: marks 0–12
//   m591-torah-2C-test-line1      the 2C TWOLINE test, first pair, after Play: byte-identical to 2B
//   m591-torah-2B-idelsohn        2B under "Sephardic - Moroccan - (Idelsohn)": the names in its tradition (SEPHARDIC:
//                                 ma'arich tarcha shofar holeich atnach) and its melody
//   m591-torah-16B-endofbook      "The melody of End of Book phrases" (16B), first line: THREE phrases in one exercise,
//                                 one string, each closing `.]` + `[JH<978,>-]`, every sof pasuk ]B (the End of Book melisma)
//   m591-torah-3B-sofpasuk        "The melody of Sof-Pasuk trope phrases" (3B), first line
//   m591-torah-endofaliyah        "The melody of End of Aliyah phrases" (13B), first line: four phrases, each ]S
//   m591-torah-blessing-before    "Blessing before Torah reading" (T18A, TorahBlessing, "Ashkenazic - Binder"): the whole
//                                 file (WRAPPED="TRUE") in one string, 96 marks, the {captions} not spoken, V-codes sung
//   gea-10C-7box                  (reference msg 50739, tt-gea) the Segol test (10C) 7-box item after Play: SIX names, marks
//                                 0–28, the file's wrapped trailing SEGOL line dropped (R-TUTOR-ODD, CONFIRMED)
// Each gate is shown able to go red: a control changes one input the gate depends on and must differ from the golden.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseTraining, isWrapped, lessonVerse, type Lesson } from '../../src/core/tutor/training';
import { parseExercises, type Phrase } from '../../src/core/tutor/exercises';
import { loadHebNames } from '../../src/core/tutor/hebNames';
import { decodeText } from '../../src/core/tutor/decode';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { playbackOpts } from '../../src/core/speak/speed';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { DEFAULT_PREFS } from '../../src/ui/store';
import { hearSpeakOpts } from '../../src/ui/hear';
import { exerciseChant, exerciseStaff, prepareLine, type Prepared } from '../../src/ui/tutor/exerciseChant';
import { dataDir, readData, readEvidence } from '../helpers/data';

const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const heb = loadHebNames(readData('encodings/tropenames3.xml'));
const torahSet = parseTraining(readData('encodings/training.xml')).find((s) => s.name === 'Torah Tutorial')!;
const allSets = parseTraining(readData('encodings/training.xml'));
const lesson = (name: string) => {
  const l = torahSet.lessons.find((x) => x.name === name) ?? allSets.flatMap((x) => x.lessons).find((x) => x.name === name);
  if (!l) throw new Error(`no lesson "${name}"`);
  return l;
};
const readR1 = (n: string) => {
  const f = fs.readdirSync(path.join(dataDir, 'tutorials')).find((x) => x.toLowerCase() === `${n.toLowerCase()}.txt`);
  if (!f) throw new Error(`no exercise file ${n}`);
  return decodeText(new Uint8Array(fs.readFileSync(path.join(dataDir, 'tutorials', f))));
};
const appOpts = () => hearSpeakOpts(DEFAULT_PREFS, playbackOpts(DEFAULT_PREFS.speed, DEFAULT_PREFS.voiceLevel));
const styleFor = (l: Lesson, name?: string) => chosenStyle(styles, styleType(l.type), name)!;

/** The panel's Play on exercise `i` of lesson `l` (a test revealed first, as Play does), in `style`. */
/** As TutorView: the lesson's verse (FORCE*) given, so its MELODY-kind passages sing; `noVerse` leaves it out. */
function prepared(l: Lesson, i: number, style: Style, o: { wrapped?: boolean; line?: (s: string) => string; noVerse?: boolean } = {}): Prepared {
  const ex = parseExercises(readR1(l.exercises!), l.twoLine, o.wrapped ?? isWrapped(l))[i];
  const line = ex.reveal ?? ex.show;
  return prepareLine(o.line ? o.line(line) : line, heb, style.encoding, l.type, o.noVerse ? null : lessonVerse(l));
}
const chant = (p: Prepared, style: Style, type: string) => exerciseChant(p, style, type, appOpts()).text;
const golden = (f: string) => readEvidence(f).split('\n').filter((l) => l.trim()).pop()!;
/** The rests and the phrase ends of a string, in order, the notes counted between them: "5n R326" (5 notes, a 326 ms
 *  rest), "." on a note closing with `.]`. */
const restsAndEnds = (s: string): string[] => {
  const out: string[] = [];
  let n = 0;
  for (const m of splitMarks(s).marks) {
    const r = /\[JH<(\d+),>-\]/.exec(m);
    if (r) { out.push(`${n}n R${r[1]}`); n = 0; continue; }
    n++;
    if (/\.\]\s*$/.test(m)) { out.push(`${n}n .`); n = 0; }
  }
  if (n) out.push(`${n}n`);
  return out;
};
const markCount = (s: string) => splitMarks(s).marks.length;
const expectSame = (ours: string, gold: string) => {
  expect(firstDiff(ours, gold)?.report ?? null).toBeNull();
  expect(ours === gold).toBe(true);
};
const expectRed = (ours: string, gold: string) => {
  expect(firstDiff(ours, gold)).not.toBeNull();
  expect(ours).not.toBe(gold);
};

type Case = { lesson: string; ex: number; style?: string; marks: number };
const CASES: Record<string, Case> = {
  'm591-torah-2B-example-line1.txt': { lesson: 'The melody of Etnachta trope phrases', ex: 0, marks: 13 },
  'm591-torah-2C-test-line1.txt': { lesson: 'Etnachta phrase trope symbol exercises', ex: 0, marks: 13 },
  'm591-torah-2B-idelsohn.txt': { lesson: 'The melody of Etnachta trope phrases', ex: 0, style: 'Sephardic - Moroccan - (Idelsohn)', marks: 15 },
  'm591-torah-16B-endofbook.txt': { lesson: 'The melody of End of Book phrases', ex: 0, marks: 58 },
  'm591-torah-3B-sofpasuk.txt': { lesson: 'The melody of Sof-Pasuk trope phrases', ex: 0, marks: 15 },
  'm591-torah-endofaliyah.txt': { lesson: 'The melody of End of Aliyah phrases', ex: 0, marks: 40 },
  'm591-torah-blessing-before.txt': { lesson: 'Blessing before Torah reading', ex: 0, marks: 96 },
  'gea-10C-7box.txt': { lesson: 'Segol phrase trope symbol exercises', ex: 12, marks: 29 },
};
const build = (file: string) => {
  const c = CASES[file], l = lesson(c.lesson), st = styleFor(l, c.style);
  return { c, l, st, p: prepared(l, c.ex, st) };
};

describe('the golden copies are the door\'s files (tt-handoff/speak/SHA256SUMS, door msg 50602)', () => {
  const SUMS: Record<string, string> = {
    'm591-torah-16B-endofbook.txt': '199b35514fdee660680ff5c780c05478cdc9c590e44194b589416b9ca76058ec',
    'm591-torah-2B-example-line1.txt': '6adf649f4cb9cafd6a4de7b6349ae335e74c6260456444ebaa08ca591e134908',
    'm591-torah-2B-idelsohn.txt': '507ebbc3b128b850d3bbd520795ddafb3f673069c9d089055711d018a202db0a',
    'm591-torah-2C-test-line1.txt': '6adf649f4cb9cafd6a4de7b6349ae335e74c6260456444ebaa08ca591e134908',
    'm591-torah-3B-sofpasuk.txt': 'eac8334f13032b9ae2f24a665a03396b031d268b39aa78ad8eb37e7f75b10bc1',
    'm591-torah-blessing-before.txt': 'a1fce1f5e499e13b103a8bc2248821ee50f8493394cc9e5c531d8df52c90c153',
    'm591-torah-endofaliyah.txt': '1733c9c3cdda8da956516ccad987c973e7f58d7cccd845cb9bf233bb99e055ec',
    'gea-10C-7box.txt': '15438ab3539690ea6173880f093e0ae2565e13ecede06315a6f7e7489a6ea072', // tt-handoff/speak/gea/SHA256SUMS
    'b5-hy8-H18P-exercise-play.txt': '33c3402ec7a8c800b1acb47f9dc6a04c071d3434a2d38e43c989535f4ecdb71e', // tt-handoff/speak/b5/SHA256SUMS
    'b13-5-Es18B-exercise-play.txt': '4141372d0062f042a57dd834c927e605c9768eb7108c999262ff483818d3cfe8', // tt-handoff/shots/b13/SHA256SUMS
    // tt-handoff/shots/b19 (no SHA256SUMS there yet: these are the sums of the files as copied, 2026-12-05)
    'b19-1b-es18a-blessing-before-exercise-play.txt': '6a3925125bf7d3821718e32b207cc5d85cc88a7d35e3e79014ea03c196a69bc0',
  };
  it.each(Object.keys(SUMS))('%s', (f) => {
    expect(createHash('sha256').update(readEvidence(f)).digest('hex')).toBe(SUMS[f]);
  });
  it('the 2C test after Play is byte-identical to the 2B example (as the door reports)', () => {
    expect(golden('m591-torah-2C-test-line1.txt')).toBe(golden('m591-torah-2B-example-line1.txt'));
  });
});

describe('the tutor chant, byte for byte', () => {
  it.each(Object.keys(CASES))('%s', (file) => {
    const { c, l, st, p } = build(file);
    const ours = chant(p, st, l.type), gold = golden(file);
    expect(markCount(gold)).toBe(c.marks); // the golden was read (a positive control on the corpus)
    expectSame(ours, gold);
  });
});

// Batch 5 (reference msg 50921, bead tt-hy8): "Blessing after Pesach Haftarah reading" (H18P.TXT, HaftarahBlessing, its
// first-open style "Ashkenazic - Schleifer"), Play on the whole file (WRAPPED, all 10 lines), 470 marks. What it shows:
// `],` adds NO rest; a JH<326> rest follows every word whose melody code has `l` (Vl03), with or without `],`; a line
// ending `P?` closes with `.` and JH<978>, a line without P ends with JH<978> and no `.` (the open phrase of 10C).
// HARD: the sequence of rests and phrase ends; and, since tt-hy8's leftover (2026-12-05), the whole string byte for byte
// (was ratcheted: 5 runs of 49 one note off and 16 marks' durations, first differing mark 15; the causes and rules in
// docs/OBSERVED.md "tt-hy8 leftover").
describe('H18P, the Haftarah blessing (b5-hy8): rests and line ends', () => {
  const H18P = 'b5-hy8-H18P-exercise-play.txt';
  const l = lesson('Blessing after Pesach Haftarah reading');
  const st = styleFor(l);
  const shape = (s: string) => restsAndEnds(s).map((x) => x.replace(/^\d+n ?/, ''));
  const gold = () => golden(H18P);
  it('the golden was read: 470 marks, 49 runs; the style is the observed first-open one', () => {
    expect(st.name).toBe('Ashkenazic - Schleifer');
    expect(markCount(gold())).toBe(470);
    expect(restsAndEnds(gold())).toHaveLength(49);
  });
  it('HARD: the same rests (326 after each `l` word, none for `],`) and line ends (`.` + 978 with P, 978 alone without)', () => {
    expect(shape(chant(prepared(l, 0, st), st, l.type))).toEqual(shape(gold()));
  });
  it('BYTE FOR BYTE (tt-hy8: B-S2 V:nn on the stress, B-S3 upbeats compressed to the stress, W9 HAM:DAB."R)', () => {
    expectSame(chant(prepared(l, 0, st), st, l.type), gold());
  });
  it('red: `l` taken out of the melody codes (no rests), or every line closed as a verse end', () => {
    const noL = prepared(l, 0, st, { line: (s) => s.replace(/Vl(\d)/g, 'V$1') });
    expect(shape(chant(noL, st, l.type))).not.toEqual(shape(gold()));
    const p = prepared(l, 0, st);
    expect(p.phrases.some((x) => x.open)).toBe(true);
    const closed = { ...p, phrases: p.phrases.map(({ open: _, ...x }) => x) };
    expect(shape(chant(closed, st, l.type))).not.toEqual(shape(gold()));
  });
});

// Batch 13 item 5 (shots/b13/README.txt): Esther Tutorial > "Blessing after Megillah reading" (Es18B.TXT, WRAPPED), the
// exercise's Play: 4,226 B, marks 0–102, one string. Both lines of the blessing: the first ends MIC.FR"35YNW.V:01, the
// second HAM.OW$I35Y(A(V:02).
// BYTE FOR BYTE since R-MELODY-KIND (docs/M2-RESEARCH.md): the tune is the style's own MELODY-kind passage. training.xml
// gives the lesson FORCEBOOK="EST" FORCECHAPTER="11" FORCEVERSE="2"; "Ashkenazic - Binder: No detours " has `MELODY
// TYPE="MELODY" LOC="EST11:2" STARTWORD="1" ENDWORD="33"` and `TROPE NAME="EST11:2"` with one CONTEXT per word, ATTRIB="1"
// … "33": word n sings context n (before, every word sang its V01 / Vl01 placeholder, 127 marks to the golden's 103).
// Also HARD on their own: the rests and line ends, and the syllables (W9: W:HAM:$AL."M).
describe('Es18B, the blessing after the Megillah (b13-5)', () => {
  const ES18B = 'b13-5-Es18B-exercise-play.txt';
  const l = allSets.find((x) => x.name === 'Esther Tutorial')!.lessons.find((x) => x.name === 'Blessing after Megillah reading')!;
  const st = styleFor(l);
  const gold = () => golden(ES18B);
  const shape = (x: string) => restsAndEnds(x).map((y) => y.replace(/^\d+n ?/, ''));
  /** The string's syllables without pitch and duration: a note ending in `-` (a melisma) is joined to the next one,
   *  whose repeated vowel is dropped; a rest is `|`. */
  const syllables = (x: string): string[] => {
    const out: string[][] = [];
    let join = false;
    for (const m of splitMarks(x).marks) {
      if (/\[JH<\d+,>-\]/.test(m)) { out.push(['|']); join = false; continue; }
      const t = [...m.matchAll(/('?[A-Z]+\d?)\s*<[^>]*>/g)].map((y) => y[1]);
      if (join && t[0] === out[out.length - 1].at(-1)) out[out.length - 1].push(...t.slice(1)); // the held vowel again
      else if (join) out[out.length - 1].push(...t);
      else out.push(t);
      join = /-\]\s*$/.test(m);
    }
    return out.map((y) => y.join(' '));
  };
  it('the golden was read: 103 marks (0–102); the lesson is Es18B, WRAPPED, its first-open style Binder', () => {
    expect(l.exercises!.toLowerCase()).toBe('es18b');
    expect(isWrapped(l)).toBe(true);
    expect(st.name).toBe('Ashkenazic - Binder: No detours ');
    expect(markCount(gold())).toBe(103);
    const r1 = readR1(l.exercises!);
    expect(r1).toContain('MIC.FR"35YNW.V:01');
    expect(r1).toContain('HAM.OW$I35Y(A');
  });
  it('HARD: the same rests (326 after each `Vl` word) and line ends (978; `.` + 978 at the end)', () => {
    expect(shape(gold())).toEqual(['R326', 'R326', 'R326', 'R326', 'R326', 'R326', 'R978', 'R326', 'R326', '.', 'R978']);
    expect(shape(chant(prepared(l, 0, st), st, l.type))).toEqual(shape(gold()));
  });
  it('HARD: the same syllables, word by word (W9: W:HAM:$AL."M `V AX | H AH | M AX | SH AH | L EY M`)', () => {
    const g = syllables(gold());
    expect(g.length).toBeGreaterThan(80);
    expect(syllables(chant(prepared(l, 0, st), st, l.type))).toEqual(g);
  });
  it('BYTE FOR BYTE (R-MELODY-KIND: the lesson verse EST 11:2 sings the style\'s TROPE "EST11:2", context n on word n)', () => {
    expectSame(chant(prepared(l, 0, st), st, l.type), gold());
  });
  it('the staff (shots/b13/5): G♭4 D5 D5 D5 D5 D5 D5(q) 𝄾 | A4 s. A4 s. A4 (the passage\'s notes at the PITCHBEND, +4)', () => {
    const items = exerciseStaff(prepared(l, 0, st), st, l.type).slice(0, 11);
    const name = (x: (typeof items)[number]) => x.kind === 'rest' ? `R${x.glyph.base}`
      : `${'CDEFGAB'[((x.step % 7) + 7) % 7]}${x.acc === 'b' ? 'b' : x.acc ?? ''}${4 + Math.floor(x.step / 7)}${x.glyph.base}${x.glyph.dots ? '.' : ''}`;
    expect(items.map(name)).toEqual(['Gb4e', 'D5e', 'D5e', 'D5e', 'D5e', 'D5e', 'D5q', 'Re', 'A4s.', 'A4s.', 'A4e']);
  });
  it('red: without the lesson\'s verse (the words sing their own V-codes), or as EST 11:1', () => {
    const own = chant(prepared(l, 0, st, { noVerse: true }), st, l.type);
    expectRed(own, gold());
    expect(markCount(own)).toBe(128);
    const v1 = exerciseChant({ ...prepared(l, 0, st), verse: { book: 'est', chapter: 11, verse: 1 } }, st, l.type, appOpts()).text;
    expectRed(v1, gold());
  });
  it('red: only its first line (not WRAPPED)', () => {
    const one = chant(prepared(l, 0, st, { wrapped: false }), st, l.type);
    expect(shape(one)).not.toEqual(shape(gold()));
    expect(syllables(one)).not.toEqual(syllables(gold()));
  });
});

// Batch 19 item 1b (shots/b19/README.txt): Esther Tutorial > "Blessing before Megillah reading" (Es18A.TXT, WRAPPED, three
// phrases), the exercise's Play under "Ashkenazic - Binder: No detours ": 6,525 B, marks 0–170. The lesson's verse is EST
// 11:1 (FORCEVERSE="1"); the style's TROPE "EST11:1" has contexts ATTRIB="1" … "36", the words numbered on across the
// three phrases (R-MELODY-KIND).
describe('Es18A, the blessing before the Megillah (b19-1b)', () => {
  const ES18A = 'b19-1b-es18a-blessing-before-exercise-play.txt';
  const l = allSets.find((x) => x.name === 'Esther Tutorial')!.lessons.find((x) => x.name === 'Blessing before Megillah reading')!;
  const st = styleFor(l);
  it('the golden was read: 171 marks (0–170); the lesson is Es18A, verse EST 11:1, style Binder: No detours', () => {
    expect(l.exercises!.toLowerCase()).toBe('es18a');
    expect(lessonVerse(l)).toEqual({ book: 'est', chapter: 11, verse: 1 });
    expect(st.name).toBe('Ashkenazic - Binder: No detours ');
    expect(markCount(golden(ES18A))).toBe(171);
  });
  const bodies = (x: string) => splitMarks(x).marks.map((m) => m.replace(/^\[:index mark \d+\]/, ''));
  // RATCHET (R-MELODY-KIND-DP, open). Three of the 36 words carry two accents, `33` on the stressed syllable and `03`
  // (postpositive) on the last: QID.:$F33NW.03 (context 8 `^d10 ^d10 ^g8 g10`), ):ELOH"33YNW.03 (4, 16, 29) and
  // $EHEX:EYF33NW.03 (32 `^d10 ^d10 ^d10 ^g6 d4`). The passage is sung by the word's last unit (the 03, its stress on
  // NW.): the upbeats go one per syllable up to it, compressed as k = the syllables before the true stress (B-S3), the
  // main note on NW. That is the golden for ):ELOH"YNW. (all three) and for every other note of the other two, but the
  // golden also sings the main note, compressed, on the stressed syllable after its upbeat: $F `'AH<245,247>` (g10, k 2:
  // s.) after g8, and YF `'AH<489,185>` (d4, k 3: e.) after g6. Ours has neither, so it is one mark short at each.
  // Every other mark (169 of 171) is the golden's. Pinned exactly: a fix or any other change fails here.
  it('byte for byte but two double-accent words (RATCHET: golden marks 31 and 144, the main note on the stressed syllable)', () => {
    const ours = chant(prepared(l, 0, st), st, l.type);
    const g = bodies(golden(ES18A));
    expect([g[30], g[31], g[143], g[144]]).toEqual(["[SH<0,247>'AH<326,247>-] ", "['AH<245,247> ]", "[Y <0,247>'AH<326,247>-] ", "['AH<489,185> ]"]);
    const expected = [...g.slice(0, 30), "[SH<0,247>'AH<326,247> ]", ...g.slice(32, 143), "[Y <0,247>'AH<326,247> ]", ...g.slice(145)];
    expect(bodies(ours)).toEqual(expected);
    expect(ours.slice(0, ours.indexOf('[:index mark 0]'))).toBe(golden(ES18A).slice(0, golden(ES18A).indexOf('[:index mark 0]')));
  });
  it.fails('BYTE FOR BYTE (fails: R-MELODY-KIND-DP, the ratchet above)', () => {
    expectSame(chant(prepared(l, 0, st), st, l.type), golden(ES18A));
  });
  it('red: without the lesson\'s verse, or with the words numbered afresh in each phrase', () => {
    expectRed(chant(prepared(l, 0, st, { noVerse: true }), st, l.type), golden(ES18A));
    const p = prepared(l, 0, st);
    expect(p.rows.length).toBe(3);
    // each phrase on its own, numbered from 1: the phrases' marks joined are not the golden's
    const each = p.rows.map((r, i) => chant({ phrases: [p.phrases[i]], rows: [r], verse: p.verse }, st, l.type));
    expect(each.map(bodies).flat().slice(0, 60)).not.toEqual(bodies(golden(ES18A)).slice(0, 60));
  });
});

describe('each gate can go red', () => {
  const g = golden;
  it('2B: the Idelsohn chant is not the Common Melody golden, and the other way round', () => {
    const l = lesson('The melody of Etnachta trope phrases');
    const ide = styleFor(l, 'Sephardic - Moroccan - (Idelsohn)'), common = styleFor(l);
    expectRed(chant(prepared(l, 0, ide), ide, l.type), g('m591-torah-2B-example-line1.txt'));
    // the names in the wrong tradition: the Idelsohn melody on the Ashkenazic names
    const wrongNames = prepareLine(parseExercises(readR1('2B'), false)[0].show, heb, common.encoding, l.type);
    expectRed(chant(wrongNames, ide, l.type), g('m591-torah-2B-idelsohn.txt'));
  });
  it('2C: chanting the boxes line instead of the revealed names', () => {
    const l = lesson('Etnachta phrase trope symbol exercises'), st = styleFor(l);
    const ex = parseExercises(readR1('2C'), true)[0];
    expect(() => chant(prepareLine(ex.show, heb, st.encoding, l.type), st, l.type)).not.toThrow();
    expectRed(chant(prepareLine(ex.show, heb, st.encoding, l.type), st, l.type), g('m591-torah-2C-test-line1.txt'));
  });
  const without = (p: Prepared, f: (ph: Phrase) => Phrase): Prepared => ({ ...p, phrases: p.phrases.map(f) });
  it('16B: without the ]B flags (no End of Book melisma)', () => {
    const { l, st, p } = build('m591-torah-16B-endofbook.txt');
    expect(p.phrases.map((x) => x.endOfBook)).toEqual([true, true, true]);
    expectRed(chant(without(p, (x) => ({ ...x, endOfBook: false })), st, l.type), g('m591-torah-16B-endofbook.txt'));
    // …and as ]S instead: still not the golden
    expectRed(chant(without(p, (x) => ({ ...x, endOfBook: false, endOfAliyah: true })), st, l.type), g('m591-torah-16B-endofbook.txt'));
  });
  it('End of Aliyah: without the ]S flags', () => {
    const { l, st, p } = build('m591-torah-endofaliyah.txt');
    expect(p.phrases.map((x) => x.endOfAliyah)).toEqual([true, true, true, true]);
    expectRed(chant(without(p, (x) => ({ ...x, endOfAliyah: false })), st, l.type), g('m591-torah-endofaliyah.txt'));
  });
  it('3B: with an End of Aliyah cadence it would not match', () => {
    const { l, st, p } = build('m591-torah-3B-sofpasuk.txt');
    expectRed(chant(without(p, (x) => ({ ...x, endOfAliyah: true })), st, l.type), g('m591-torah-3B-sofpasuk.txt'));
  });
  it('the blessing: only its first line (not WRAPPED), or the captions spoken as words', () => {
    const l = lesson('Blessing before Torah reading'), st = styleFor(l);
    expect(st.name).toBe('Ashkenazic - Binder');
    expectRed(chant(prepared(l, 0, st, { wrapped: false }), st, l.type), g('m591-torah-blessing-before.txt'));
    // a caption chanted as a word (with one of the style's V-codes: a word with no trope the style has is not sung)
    const spoken = chant(prepared(l, 0, st, { line: (s) => s.replace(/\{Congregation chants:\}/, 'QFHFLV05 ') }), st, l.type);
    expectRed(spoken, g('m591-torah-blessing-before.txt'));
  });
  it('10C 7-box: with the trailing SEGOL line kept (an odd last line joined to the last pair)', () => {
    const { l, st, p } = build('gea-10C-7box.txt');
    expect(p.rows.map((r) => r.text.trim().split(/\s+/).length)).toEqual([6]);
    const lines = readR1('10C').split(/\r?\n/).filter((x) => x.trim());
    expect(lines.length % 2).toBe(1); // the odd line is there to drop
    const kept = prepared(l, 12, st, { line: (s) => `${s} ${lines[lines.length - 1]}` });
    expect(kept.rows.map((r) => r.text.trim().split(/\s+/).length)).toEqual([8]); // 7 names and the P?
    expectRed(chant(kept, st, l.type), g('gea-10C-7box.txt'));
    // …or the names line, which has no P?, chanted as a closed phrase (a verse end: `.]` on its last note)
    expect(p.phrases.map((x) => !!x.open)).toEqual([true]);
    expectRed(chant(without(p, ({ open: _, ...x }) => x), st, l.type), g('gea-10C-7box.txt'));
  });
});
