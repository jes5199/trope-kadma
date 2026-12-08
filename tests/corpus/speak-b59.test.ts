// THE b59 GATE (reference batch 59, 2026-12-08: tt-handoff/shots/b59/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b59-*). TT6 6.0.422, baseline profile, a fresh launch per capture: Tutor > the tutorial >
// "The melody of End of Chapter phrases" (M13B) > Open, the melody set on the lesson page (What you hear; *-style.png),
// then the page's Exercise Controls Play: all three phrases in one string, each closing with a phrase end (`.]`).
//   1 Eichah Tutorial M13B: Ashkenazic - Spiro (1,904 B, marks 0–46), Ashkenazic - Rosen/JTS (1,898 B, 0–46)
//   2 Ruth/Koheles/Shir Hashirim Tutorial M13B: Ashkenazic - Spiro (2,285 B, 0–58), Ashkenazic - Rosowsky/JTS (1,805 B, 0–43)
//   3 Esther Tutorial M13B: Ashkenazic - Spiro (1,421 B, 0–31), Ashkenazic - Jacobson (1,517 B, 0–34), Ashkenazic -
//     Chabad (1,565 B, 0–34)
// Built through the tutor's real chant path (as speak-tutor / speak-b57 8): the lesson's R1 file (M13B.txt of its
// tutorial), %HEB_VALUE_X% spelled in the style's ENCODING, exerciseChant with the app's default hear options. Six were
// byte for byte at the first run. Rule found here (docs/OBSERVED.md "reference batch 59"): R-GROUP-BOOK-EOC
// (core/melody/context.ts): the tutor's `]B` phrases end their book, and an END_OF_BOOK extent is not in the
// TROPE_GROUP="END_OF_CHAPTER" group (Rosowsky/JTS's TIPCHA, the data's only such context), though END_OF_CHAPTER="TRUE"
// holds there (its MERCHA BEFORE="TIPCHA" END_OF_CHAPTER="TRUE").
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseTraining, isWrapped, lessonVerse, type Lesson } from '../../src/core/tutor/training';
import { parseExercises } from '../../src/core/tutor/exercises';
import { loadHebNames } from '../../src/core/tutor/hebNames';
import { decodeText } from '../../src/core/tutor/decode';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { playbackOpts } from '../../src/core/speak/speed';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { DEFAULT_PREFS } from '../../src/ui/store';
import { hearSpeakOpts } from '../../src/ui/hear';
import { exerciseChant, prepareLine } from '../../src/ui/tutor/exerciseChant';
import { dataDir, evidenceDir, readData } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const heb = loadHebNames(readData('encodings/tropenames3.xml'));
const sets = parseTraining(readData('encodings/training.xml'));
const M13B = 'The melody of End of Chapter phrases';
const lessonOf = (set: string) => sets.find((s) => s.name === set)!.lessons.find((l) => l.name === M13B)!;
const exLine = (l: Lesson) => {
  const fn = fs.readdirSync(path.join(dataDir, 'tutorials')).find((x) => x.toLowerCase() === `${l.exercises!.toLowerCase()}.txt`)!;
  const ex = parseExercises(decodeText(new Uint8Array(fs.readFileSync(path.join(dataDir, 'tutorials', fn)))), l.twoLine, isWrapped(l));
  return ex[0].reveal ?? ex[0].show;
};
const styleOf = (l: Lesson, name: string) => chosenStyle(styles, styleType(l.type), name)!;
const chant = (l: Lesson, st: Style) =>
  exerciseChant(prepareLine(exLine(l), heb, st.encoding, l.type, lessonVerse(l)), st, l.type,
    hearSpeakOpts(DEFAULT_PREFS, playbackOpts(DEFAULT_PREFS.speed, DEFAULT_PREFS.voiceLevel))).text;
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';

const EICHAH = 'Eichah Tutorial', RKS = 'Ruth/Koheles/Shir Hashirim Tutorial', ESTHER = 'Esther Tutorial';
type Case = { k: string; f: string; set: string; type: string; style: string; bytes: number; last: number; sha: string };
const CASES: Case[] = [
  { k: 'lam-spiro', f: 'b59-lam-m13b-spiro.txt', set: EICHAH, type: 'Eichah', style: 'Ashkenazic - Spiro', bytes: 1904, last: 46,
    sha: '22f691103326150b8bd6016c9fd5140b96d602c0a6f62350aec3304db7c314ab' },
  { k: 'lam-rosenjts', f: 'b59-lam-m13b-rosenjts.txt', set: EICHAH, type: 'Eichah', style: 'Ashkenazic - Rosen/JTS', bytes: 1898, last: 46,
    sha: '8a2f9720daf3ea361dd3ed62993c1713f22e9513bac84da61bca63940132514c' },
  { k: 'rks-spiro', f: 'b59-rks-m13b-spiro.txt', set: RKS, type: 'Ruth-Koheles-ShirHashirim', style: 'Ashkenazic - Spiro', bytes: 2285, last: 58,
    sha: '64a161e5f49fab0757593fac9e877a27da1bfbe77a518d39f7e56c2cca35048c' },
  { k: 'rks-rosowskyjts', f: 'b59-rks-m13b-rosowskyjts.txt', set: RKS, type: 'Ruth-Koheles-ShirHashirim', style: 'Ashkenazic - Rosowsky/JTS', bytes: 1805,
    last: 43, sha: '8cbad9ddb6f713e7906e78ae071a8ff9383adbbec4f283dfe2dfe5987f2d76b8' },
  { k: 'est-spiro', f: 'b59-est-m13b-spiro.txt', set: ESTHER, type: 'Esther', style: 'Ashkenazic - Spiro', bytes: 1421, last: 31,
    sha: '9b6b09d64e0869ced62670a8553d556f82de1d75bc1229832b5d3953637db9ef' },
  { k: 'est-jacobson', f: 'b59-est-m13b-jacobson.txt', set: ESTHER, type: 'Esther', style: 'Ashkenazic - Jacobson', bytes: 1517, last: 34,
    sha: 'a7fb7d5aa41fc467533d08c9eb24092627142ebd5603b59064609975ebb5cb17' },
  { k: 'est-chabad', f: 'b59-est-m13b-chabad.txt', set: ESTHER, type: 'Esther', style: 'Ashkenazic - Chabad', bytes: 1565, last: 34,
    sha: '526bc635ef61962cb0cec17ab293845539244138019d09f5779dedb76c9808a5' },
];

describe('b59: the Eichah, RKS and Esther tutors\' End of Chapter phrases (M13B), the exercise\'s Play, byte for byte', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, 3 phrase ends); the lesson is ${c.type} M13B, three \`]B\` phrases`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g)]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect((g.match(/\.\]/g) ?? []).length).toBe(3);
      const l = lessonOf(c.set);
      expect([l.type, l.exercises]).toEqual([c.type, 'M13B']);
      const st = styleOf(l, c.style);
      expect([st.name.trim(), st.type]).toEqual([c.style, c.type]);
      const p = prepareLine(exLine(l), heb, st.encoding, l.type, lessonVerse(l));
      expect(p.phrases.map((x) => x.endOfBook)).toEqual([true, true, true]);
    });
  }
  it('positive control: the seven goldens are seven different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(7);
  });
  for (const c of CASES) {
    it(`BYTE GATE: ${c.k} (${c.style})`, () => {
      const o = chant(lessonOf(c.set), styleOf(lessonOf(c.set), c.style)), g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
  }
  it('red: each golden sung in another style of its type is not byte-identical', () => {
    const other: Record<string, string> = { 'lam-spiro': 'Ashkenazic - Rosen/JTS', 'lam-rosenjts': 'Ashkenazic - Spiro',
      'rks-spiro': 'Ashkenazic - Rosowsky/JTS', 'rks-rosowskyjts': 'Ashkenazic - Spiro', 'est-spiro': 'Ashkenazic - Chabad',
      'est-jacobson': 'Ashkenazic - Spiro', 'est-chabad': 'Ashkenazic - Jacobson' };
    for (const c of CASES) {
      const l = lessonOf(c.set), st = styleOf(l, other[c.k]);
      expect(st.name.trim()).toBe(other[c.k]);
      expect(chant(l, st) === golden(c.f), `${c.k} in ${other[c.k]}`).toBe(false);
    }
  });
  // R-GROUP-BOOK-EOC. The TIPCHA's END_OF_CHAPTER="TRUE" TROPE_GROUP="END_OF_CHAPTER" context with its TROPE_GROUP taken
  // away (END_OF_CHAPTER="TRUE" alone, which holds on a `]B` phrase: R-TUTOR-EOB-EOC) sings the melisma `^D D C#12 …`
  // where the golden has the DEFAULT `^f# a f#`: red at mark 2 (T IY<326,185>, the tipcha's first syllable).
  it('red (R-GROUP-BOOK-EOC): Rosowsky/JTS with its TIPCHA context\'s TROPE_GROUP removed sings the END_OF_CHAPTER melisma, red at mark 2', () => {
    const c = CASES.find((x) => x.k === 'rks-rosowskyjts')!, l = lessonOf(c.set), s = styleOf(l, c.style);
    const tropes = new Map(s.tropes), tip = tropes.get('TIPCHA')!;
    const eoc = tip.contexts.filter((x) => x.attrs.TROPE_GROUP === 'END_OF_CHAPTER');
    expect(eoc.map((x) => [x.attrs.END_OF_CHAPTER, x.notes.map((n) => `${n.upbeat ? '^' : ''}${n.pitch}${n.duration}`).join(' ')]))
      .toEqual([['TRUE', '^D8 D8 C#12 b12 a12 b12 C#8 b4']]);
    const strip = tip.contexts.map((x) => (x.attrs.TROPE_GROUP ? { ...x, attrs: Object.fromEntries(Object.entries(x.attrs).filter(([k]) => k !== 'TROPE_GROUP')) } : x));
    tropes.set('TIPCHA', { ...tip, contexts: strip });
    const d = firstDiff(chant(l, { ...s, tropes }), golden(c.f));
    expect(d?.mark).toBe(2);
    // and the MERCHA before it does sing its END_OF_CHAPTER="TRUE" context (`^d f#8`: CHA an eighth, 326), the DEFAULT's
    // f#4 would be 652: END_OF_CHAPTER itself holds on the `]B` phrase
    expect(splitMarks(golden(c.f)).marks[1]).toBe("[:index mark 1][CZ<0,185>'AH<326,185>JH<10,> ]");
  });
});
