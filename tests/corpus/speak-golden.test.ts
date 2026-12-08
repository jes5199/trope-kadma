// THE SPEAK-STRING GATE (plan Revision 1, Task 10b). The generated DECtalk speak() string for B'reisheet (option
// "Shabbat", Ashkenazic - Common Melody / Torah, bpm 46) against the original app's own string, BYTE FOR BYTE.
// HARD GATE: Gen 1:1–2:3 (KOHEN; marks 0–1831), header + body + trailer, in both captured configs, no allowlist.
// RATCHET: the whole call (all seven parts + maftir 6:5–6:8, marks 1832–7831) per index mark against
// tests/fixtures/golden/m2-known-diffs.json#speak — a new diff fails, a fixed one must be deleted. With the list
// empty, header + every mark chunk equal ⇔ the whole 305 KB string is byte-identical (the last chunk holds the trailer).
import fs from 'node:fs'; import path from 'node:path';
import { loadCorpus, type Corpus } from '../../scripts/lib/melody-golden';
import { speakReading, CAPTURE_147, CAPTURE_207, TRAILER, type SpeakOpts, type SpeakPart } from '../../src/core/speak/generate';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { readEvidence } from '../helpers/data';

const F207 = 'dectalk-speak-breisheet-rishon-207.txt', F147 = 'dectalk-speak-breisheet-rishon.txt';
const GATE_MARKS = 1832;
const goldenLine = (f: string) => readEvidence(f).split('\n').filter((l) => l.trim() && !l.startsWith('#')).pop() as string;
const goldenKohen = (f: string) => { const t = goldenLine(f); return t.slice(0, t.indexOf(`[:index mark ${GATE_MARKS}]`)) + TRAILER; };

/** The app's call: every part of the option in order (END_OF_ALIYAH at each part's end), then maftir 6:5–6:8. */
function readingParts(c: Corpus): SpeakPart[] {
  const keys = [...new Set(c.verses.map((v) => v.part))];
  const parts: SpeakPart[] = keys.map((k) => ({ rows: c.verses.filter((v) => v.part === k).map((v) => v.row), endOfAliyah: true }));
  parts.push({ rows: c.rows.filter((r) => r.chapter === 6 && r.verse >= 5 && r.verse <= 8), endOfAliyah: true });
  return parts;
}
const kohen = (c: Corpus, o: SpeakOpts) => speakReading(readingParts(c).slice(0, 1), c.style, o);

const c207 = loadCorpus(F207), c147 = loadCorpus(F147);

it('positive control: the golden KOHEN prefix holds 1,832 marks and the KOHEN part is 1:1–2:3; the call is 8 parts, 7,832 marks', () => {
  expect(splitMarks(goldenKohen(F207)).marks).toHaveLength(GATE_MARKS);
  const p = readingParts(c207);
  expect(p.map((x) => x.rows.length)).toEqual([34, 16, 27, 21, 4, 28, 16, 4]);
  expect(`${p[0].rows[0].chapter}:${p[0].rows[0].verse}–${p[0].rows[33].chapter}:${p[0].rows[33].verse}`).toBe('1:1–2:3');
  expect(splitMarks(goldenLine(F207)).marks).toHaveLength(7832);
});

it('HARD GATE (207 config): Gen 1:1–2:3 speak() string byte for byte', () => {
  const ours = kohen(c207, CAPTURE_207).text;
  expect(firstDiff(ours, goldenKohen(F207))?.report ?? null).toBeNull();
  expect(ours.length).toBe(goldenKohen(F207).length);
});
it('HARD GATE (147 config, voice block, voiceAdj −6): Gen 1:1–2:3 speak() string byte for byte', () => {
  const ours = kohen(c147, CAPTURE_147).text;
  expect(firstDiff(ours, goldenKohen(F147))?.report ?? null).toBeNull();
});

describe('ratchet vs m2-known-diffs.json#speak (marks 1832–7831: Gen 2:4–6:8 + maftir)', () => {
  type Known = { ref: string; mark: number; ours: string; golden: string; reason?: string; hypothesis?: string };
  const known = (JSON.parse(fs.readFileSync(path.resolve(__dirname, '../fixtures/golden/m2-known-diffs.json'), 'utf8')) as { speak: Known[] }).speak;
  it('every known entry is documented', () => {
    for (const d of known) expect(d.reason && /^R-/.test(d.hypothesis ?? ''), `mark ${d.mark} needs reason + R-* hypothesis`).toBeTruthy();
  });
  for (const [name, c, o, f] of [['207', c207, CAPTURE_207, F207], ['147', c147, CAPTURE_147, F147]] as const) {
    it(`${name} config: header equal, mark count equal, mismatching marks equal the known list`, () => {
      const s = speakReading(readingParts(c), c.style, o);
      const a = splitMarks(s.text), b = splitMarks(goldenLine(f));
      expect(a.head).toBe(b.head);
      expect(a.marks.length).toBe(b.marks.length);
      const got: Known[] = [];
      for (let i = GATE_MARKS; i < b.marks.length; i++) if (a.marks[i] !== b.marks[i]) {
        const m = s.marks[i];
        got.push({ ref: `gen ${m.verse.chapter}:${m.verse.verse}`, mark: i, ours: a.marks[i], golden: b.marks[i] });
      }
      const key = (d: Known) => `${d.mark}|${d.ours}|${d.golden}`;
      const fresh = got.filter((d) => !known.some((k) => key(k) === key(d)));
      const fixed = known.filter((k) => !got.some((d) => key(k) === key(d)));
      const report = fresh.length ? firstDiff(s.text, goldenLine(f))!.report : '';
      expect(fresh.map(key), `NEW speak mismatches (fix them, or list them with a reason + R-* hypothesis):\n${report}`).toEqual([]);
      expect(fixed.map(key), 'FIXED: delete these entries from m2-known-diffs.json#speak').toEqual([]);
    });
  }
  it('the ratchet is currently empty: the whole 7,832-mark call is byte-identical in both configs', () => {
    expect(known).toEqual([]);
    expect(speakReading(readingParts(c207), c207.style, CAPTURE_207).text === goldenLine(F207)).toBe(true);
    expect(speakReading(readingParts(c147), c147.style, CAPTURE_147).text === goldenLine(F147)).toBe(true);
  });
});

describe('the gate goes red (it can fail, at the expected mark)', () => {
  it('red (a): shin perturbed SH → S in the consonant table → FAIL at mark 2 (SH\'IY of b\'reishit)', () => {
    const d = firstDiff(kohen(c207, { ...CAPTURE_207, consonants: { $: ['S ', 'S '] } }).text, goldenKohen(F207));
    console.log(`red (a) gate output:\n${d?.report}`);
    expect(d?.mark).toBe(2);
  });
  it('red (b): the 147 glottal rule on the 207 capture → FAIL at mark 112 (HF/)OWR, 1:4)', () => {
    const d = firstDiff(kohen(c207, { ...CAPTURE_207, glottal: 'sound' }).text, goldenKohen(F207));
    console.log(`red (b) gate output:\n${d?.report}`);
    expect(d?.mark).toBe(112);
  });
  it('red (c): the 207 header on the 147 capture → FAIL at the header', () =>
    expect(firstDiff(kohen(c147, { ...CAPTURE_147, voiceBlock: false }).text, goldenKohen(F147))?.mark).toBe('header'));
});
