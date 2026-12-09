// THE b62 GATE (reference batch 62, 2026-12-08: tt-handoff/shots/b62/README.txt, SHA256SUMS verified, 187 files; copies in
// tests/fixtures/golden/b62-*). TT6 6.0.422, Diaspora, baseline prefs, a fresh launch per capture: Tutor > Torah "End
// of Aliyah" / Haftarah "End of Reading" > Open (a prose intro page), Lesson Next (the 4-phrase page "The melody of
// End of Aliyah phrases" 13B / "The melody of End of Reading phrases" H13B), the melody set on the page (What you hear;
// *-style.png), then Exercise Controls Play: all four `]S` phrases in one string, each closing with a phrase end (`.]`).
//   A Torah 13B: Avery/Binder (1,760 B, marks 0–39), Chabad (1,760 B, 0–39), Spiro (1,952 B, 0–47), Weisberg (2,084 B,
//     0–49), J.Jacobson (1,700 B, 0–39), Rosowsky (1,632 B, 0–37), Sephardic - Syrian - Halab (Aleppo) (2,948 B, 0–76)
//   B Haftarah H13B: Common Melody (2,112 B, 0–50), Binder (1,856 B, 0–42), Chabad (1,824 B, 0–41), Spiro (2,272 B,
//     0–55), Weisberg (2,396 B, 0–59), Eliot Vogel (2,272 B, 0–55), Halab (Aleppo) (1,924 B, 0–44)
// Built through the tutor's real chant path (as speak-b59): the lesson's R1 file, %HEB_VALUE_X% spelled in the style's
// ENCODING, exerciseChant with the app's default hear options. All fourteen were byte for byte at the first run: no rule
// was needed. The Torah Chabad golden is the very file of m591-torah-endofaliyah (Common Melody, speak-tutor): the two
// melodies sing this exercise alike (ours too).
// The melody the page opens in after Next, before any change (NAME-style-asopened.png, all 14): "Ashkenazic - Common
// Melody", the TYPE's observed default and its first style, prefs.styles unset at a fresh launch (bead tt-b8yz).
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
const T13B = 'The melody of End of Aliyah phrases', H13B = 'The melody of End of Reading phrases';
const lessonOf = (set: string, name: string) => sets.find((s) => s.name === set)!.lessons.find((l) => l.name === name)!;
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

const TORAH = 'Torah Tutorial', HAFT = 'Haftarah Tutorial';
type Case = { k: string; f: string; set: string; lesson: string; style: string; bytes: number; last: number; sha: string };
const CASES: Case[] = [
  { k: 't13b-averybinder', f: 'b62-t13b-averybinder.txt', set: TORAH, lesson: T13B, style: 'Ashkenazic - Avery/Binder', bytes: 1760, last: 39,
    sha: '9e3a5cfa921db4500a6aac73cefd18df3446a0c5a58409b1ede0d15b9afb49fd' },
  { k: 't13b-chabad', f: 'b62-t13b-chabad.txt', set: TORAH, lesson: T13B, style: 'Ashkenazic - Chabad', bytes: 1760, last: 39,
    sha: '1733c9c3cdda8da956516ccad987c973e7f58d7cccd845cb9bf233bb99e055ec' },
  { k: 't13b-spiro', f: 'b62-t13b-spiro.txt', set: TORAH, lesson: T13B, style: 'Ashkenazic - Spiro', bytes: 1952, last: 47,
    sha: '0b47905b717669acdc81f1a6f180175397fdcb6364df5c96ac323084f790bc4e' },
  { k: 't13b-weisberg', f: 'b62-t13b-weisberg.txt', set: TORAH, lesson: T13B, style: 'Ashkenazic - Weisberg', bytes: 2084, last: 49,
    sha: '69178335782a726aa32008139d75bb560bae55a1fc32e88e749bf11eaff684b5' },
  { k: 't13b-jjacobson', f: 'b62-t13b-jjacobson.txt', set: TORAH, lesson: T13B, style: 'Ashkenazic - J.Jacobson', bytes: 1700, last: 39,
    sha: '427edf42cb158a9fb3dd2d8eaae48343412b8778b046be6cab624d70a871f8b8' },
  { k: 't13b-rosowsky', f: 'b62-t13b-rosowsky.txt', set: TORAH, lesson: T13B, style: 'Ashkenazic - Rosowsky', bytes: 1632, last: 37,
    sha: 'e2ddeef6e1e8dbd0e92972d504d99a039acd6ec662179b31fc29371b81c3c7a4' },
  { k: 't13b-halab', f: 'b62-t13b-halab.txt', set: TORAH, lesson: T13B, style: 'Sephardic - Syrian - Halab (Aleppo)', bytes: 2948, last: 76,
    sha: '6435d89d8e28876675057dbd899e31afce092d5a1411514488017eb6470390f5' },
  { k: 'h13b-common', f: 'b62-h13b-common.txt', set: HAFT, lesson: H13B, style: 'Ashkenazic - Common Melody', bytes: 2112, last: 50,
    sha: '1d68d414d063b21d920ffbf5df897fad0ff599abfb7b835431334af2fcc7061b' },
  { k: 'h13b-binder', f: 'b62-h13b-binder.txt', set: HAFT, lesson: H13B, style: 'Ashkenazic - Binder', bytes: 1856, last: 42,
    sha: '87b87164194bfc50a0936fd5b62ea1b02320561b109d9ee60f039048fbdbb2cb' },
  { k: 'h13b-chabad', f: 'b62-h13b-chabad.txt', set: HAFT, lesson: H13B, style: 'Ashkenazic - Chabad', bytes: 1824, last: 41,
    sha: 'eceea72252393174ebf8f9e07aaf7e36a111d6a39e71fd2da805c230aada88f9' },
  { k: 'h13b-spiro', f: 'b62-h13b-spiro.txt', set: HAFT, lesson: H13B, style: 'Ashkenazic - Spiro', bytes: 2272, last: 55,
    sha: '9aecf2775c73a6c0e35db23090dbc173ccaf1b97578cd6b378a1825077d16c6a' },
  { k: 'h13b-weisberg', f: 'b62-h13b-weisberg.txt', set: HAFT, lesson: H13B, style: 'Ashkenazic - Weisberg', bytes: 2396, last: 59,
    sha: 'dffa3096021b02668b8e6d8f747f030358fbcb78b7920e2d68f16bebe2a7ca5b' },
  { k: 'h13b-eliotvogel', f: 'b62-h13b-eliotvogel.txt', set: HAFT, lesson: H13B, style: 'Ashkenazic - Eliot Vogel', bytes: 2272, last: 55,
    sha: 'e885d17bbb3f45eb9683fc30d1fc826a8510909c96a5548fa238747a347e35f6' },
  { k: 'h13b-halab', f: 'b62-h13b-halab.txt', set: HAFT, lesson: H13B, style: 'Sephardic - Syrian - Halab (Aleppo)', bytes: 1924, last: 44,
    sha: '105e3f5b9b63c1ab1d35f5f92f4d72954457bbae3713d00c03196321879910e2' },
];
const file = (c: Case) => c.f;

describe('b62: the Torah and Haftarah tutors\' End of Aliyah / End of Reading phrases (13B, H13B), the exercise\'s Play, byte for byte', () => {
  for (const c of CASES) {
    it(`positive control: ${file(c)} is the door's file (${c.bytes} B, marks 0–${c.last}, 4 phrase ends); the lesson and style exist`, () => {
      const g = golden(file(c)), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g)]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect((g.match(/\.\]/g) ?? []).length).toBe(4);
      const l = lessonOf(c.set, c.lesson);
      expect([l.type, l.exercises, l.listed]).toEqual([c.set === TORAH ? 'Torah' : 'Haftarah', c.lesson === T13B ? '13B' : 'H13B', false]);
      const st = styleOf(l, c.style);
      expect([st.name.trim(), st.type]).toEqual([c.style, l.type]);
    });
  }
  it('positive control: the fourteen goldens are fourteen different strings; Torah Chabad is m591\'s Common Melody file', () => {
    expect(new Set(CASES.map((c) => golden(file(c)))).size).toBe(14);
    expect(golden('b62-t13b-chabad.txt')).toBe(golden('m591-torah-endofaliyah.txt'));
    const l = lessonOf(TORAH, T13B);
    expect(chant(l, styleOf(l, 'Ashkenazic - Common Melody'))).toBe(golden('b62-t13b-chabad.txt'));
  });
  for (const c of CASES) {
    it(`BYTE GATE: ${c.k} (${c.style})`, () => {
      const l = lessonOf(c.set, c.lesson), o = chant(l, styleOf(l, c.style)), g = golden(file(c));
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
  }
  it('red: each golden sung in another style of its type is not byte-identical', () => {
    const other = (c: Case) => (c.style === 'Ashkenazic - Spiro' ? 'Ashkenazic - Weisberg' : 'Ashkenazic - Spiro');
    for (const c of CASES) {
      const l = lessonOf(c.set, c.lesson), st = styleOf(l, other(c));
      expect(st.name.trim()).toBe(other(c));
      expect(chant(l, st) === golden(file(c)), `${c.k} in ${other(c)}`).toBe(false);
    }
  });
  it('red: the Haftarah lesson (the same lines) in the Haftarah Common Melody is not the Torah Common Melody golden', () => {
    const l = lessonOf(HAFT, H13B);
    expect(chant(l, styleOf(l, 'Ashkenazic - Common Melody')) === golden('b62-t13b-chabad.txt')).toBe(false);
  });
  // tt-b8yz: every run's NAME-style-asopened.png reads "Ashkenazic - Common Melody" (fresh launch, baseline prefs: no
  // style chosen for Torah or Haftarah). Ours: chosenStyle with no choice is the TYPE's default (OBSERVED_DEFAULTS), here
  // also the TYPE's first style in tropedef.xml.
  it('the melody as opened (tt-b8yz): Common Melody for both lessons with no style chosen', () => {
    for (const [set, name] of [[TORAH, T13B], [HAFT, H13B]] as const) {
      const l = lessonOf(set, name), st = chosenStyle(styles, styleType(l.type), undefined)!;
      expect(st.name, name).toBe('Ashkenazic - Common Melody');
      expect(styles.find((s) => s.type === l.type)!.name, name).toBe('Ashkenazic - Common Melody');
    }
  });
});
