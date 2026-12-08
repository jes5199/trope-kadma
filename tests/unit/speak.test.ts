import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto';
import { parseSpeak, type Mark } from '../../src/core/speak/parse';
import { syllables, verseSegments, counts, markRange } from '../../src/core/speak/golden';
import { readEvidence, evidenceDir, readData } from '../helpers/data';
import { parseReadings } from '../../src/core/readings';

const s = "[:phon arpa on] [:rate 97][:mode reading on] [jh-][:index mark 0][B <0,207>AX<122,207> ][:index mark 1][R <0,207>EY<326,207>JH<10,> ][:index mark 2][SH<0,233>'IY<326,233>-] [:index mark 3]['IY<652,207>T <0,207> ][:index mark 4][JH<326,>-]";

it('parses notes, melisma continuation and rests', () => {
  const m = parseSpeak(s);
  expect(m.map((x) => x.kind)).toEqual(['note', 'note', 'note', 'note', 'rest']);
  expect(m[0]).toMatchObject({ vowel: 'AX', ms: 122, hz: 207, stressed: false, continues: false });
  expect(m[2]).toMatchObject({ vowel: 'IY', ms: 326, hz: 233, stressed: true, continues: true });
  expect(m[4]).toEqual({ n: 4, kind: 'rest', ms: 326 });
});
it('groups marks into syllables', () => expect(syllables(parseSpeak(s)).map((x) => x.marks.length)).toEqual([1, 1, 2]));
it('rejects a gap in mark numbers', () => expect(() => parseSpeak(s.replace('mark 3]', 'mark 7]'))).toThrow(/mark 7/));

it('keeps the 10 ms glottal in phons but not as the vowel', () => {
  const m = parseSpeak(s)[1];
  expect(m.kind === 'note' && m.phons.map((p) => p.ph)).toEqual(['R', 'EY', 'JH']);
  expect(m.kind === 'note' && m.phons[2]).toEqual({ ph: 'JH', ms: 10, hz: null, stressed: false });
});
it('splits bare phonemes (T S, HHHH) and reads the period', () => {
  const m = parseSpeak("[:index mark 0][R <0,185>EH<489,185>T S <0,185>.][:index mark 1]['AH<652,207>HHHHAL<0,207> ]");
  expect(m[0]).toMatchObject({ vowel: 'EH', period: true, continues: false });
  expect(m[0].kind === 'note' && m[0].phons.map((p) => p.ph)).toEqual(['R', 'EH', 'T', 'S']);
  expect(m[1].kind === 'note' && m[1].phons.map((p) => p.ph)).toEqual(['AH', 'HH', 'HH', 'AL']);
});
it('throws, with the mark number, on a group with no vowel or two vowels', () => {
  expect(() => parseSpeak('[:index mark 0][B <0,207> ]')).toThrow(/mark 0/);
  expect(() => parseSpeak('[:index mark 0][AH<326,207>IY<326,207> ]')).toThrow(/mark 0/);
});
it('throws on unparsed characters in a group', () => expect(() => parseSpeak('[:index mark 0][AH<326,207>% ]')).toThrow(/mark 0/));
it('throws when a mark has no group, or two', () => {
  expect(() => parseSpeak('[:index mark 0][:index mark 1][JH<326,>-]')).toThrow(/mark 0/);
  expect(() => parseSpeak('[:index mark 0][JH<326,>-][JH<326,>-][:index mark 1][JH<326,>-]')).toThrow(/mark 0/);
});
it('throws when a melisma runs into a rest', () =>
  expect(() => syllables(parseSpeak("[:index mark 0]['IY<326,233>-][:index mark 1][JH<326,>-]")))
    .toThrow(/mark 0/));
it('splits verse segments at a period note followed by its rest', () => {
  const v = "[:index mark 0][AH<326,207>.][:index mark 1][JH<978,>-][:index mark 2][AH<326,207> ][:index mark 3][AH<326,207>.][:index mark 4][JH<978,>-]";
  expect(verseSegments(parseSpeak(v)).map((x) => [x.first, x.last])).toEqual([[0, 1], [2, 4]]);
});

describe('golden', () => {
  const F207 = 'dectalk-speak-breisheet-rishon-207.txt';
  const F147 = 'dectalk-speak-breisheet-rishon.txt';
  const lastLine = (t: string) => t.split('\n').filter((l) => l.trim() !== '').pop() as string;
  // Loaded inside each test (memoized), not in beforeAll: a missing file then FAILS every test
  // instead of vitest reporting them as skipped.
  const cache = new Map<string, Mark[]>();
  const golden = (f: string) => {
    if (!cache.has(f)) cache.set(f, parseSpeak(lastLine(readEvidence(f))));
    return cache.get(f) as Mark[];
  };

  it('copies are byte-identical to the sibling feasibility blobs', () => {
    for (const [f, id] of [[F207, 'bd403b9b1e01cdaa560c18959df8ac5086163a1e'], [F147, 'b18778b59cdab4f0f1e3d2e67443c1a6b584765f']]) {
      readEvidence(f);
      const b = fs.readFileSync(path.join(evidenceDir, f));
      expect(createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex'), f).toBe(id);
    }
  });
  it('whole-string counts', () =>
    expect(counts(golden(F207))).toEqual({ marks: 7832, notes: 6728, rests: 1104, syllables: 4629, stressedStarts: expect.any(Number) }));
  it('150 verse segments with the plan ranges', () => {
    const seg = verseSegments(golden(F207));
    expect(seg.length).toBe(150);
    expect([seg[0].last, seg[4].last, seg[33].last, seg[145].last]).toEqual([24, 181, 1831, 7643]);
  });
  it('range counts', () => {
    const c = (a: number, b: number) => counts(markRange(golden(F207), a, b));
    expect(c(0, 24)).toMatchObject({ marks: 25, notes: 21, rests: 4, syllables: 18 });
    expect(c(0, 181)).toMatchObject({ marks: 182, notes: 154, rests: 28, syllables: 118 });
    expect(c(0, 1831)).toEqual({ marks: 1832, notes: 1589, rests: 243, syllables: 1120, stressedStarts: 391 });
    expect(c(0, 7643)).toMatchObject({ marks: 7644, notes: 6566, rests: 1078, syllables: 4513 });
  });
  it('segments 147–150 repeat 143–146 exactly (maftir)', () => {
    const seg = verseSegments(golden(F207));
    const body = (s: { marks: Mark[] }) => JSON.stringify(s.marks.map(({ n: _n, ...rest }) => rest));
    for (let k = 146; k < 150; k++) expect(body(seg[k]), `segment ${k + 1}`).toBe(body(seg[k - 4]));
  });
  it('distinct note durations', () => {
    const d = new Set(golden(F207).flatMap((m) => (m.kind === 'note' ? [m.ms] : [])));
    expect([...d].sort((a, b) => a - b)).toEqual([82, 122, 163, 245, 326, 489, 652, 978]);
  });
  it('147 capture: same structure and durations at every mark, pitch exactly +6 semitones', () => {
    const g207 = golden(F207), g147 = golden(F147);
    expect(g147.length).toBe(g207.length);
    for (let i = 0; i < g207.length; i++) {
      const a = g207[i], b = g147[i];
      expect([b.kind, b.ms], `mark ${i}`).toEqual([a.kind, a.ms]);
      if (a.kind === 'note' && b.kind === 'note') {
        expect([b.continues, b.period, b.stressed], `mark ${i}`).toEqual([a.continues, a.period, a.stressed]);
        expect(Math.abs(12 * Math.log2(a.hz / b.hz) - 6), `mark ${i} ${a.hz}/${b.hz}`).toBeLessThan(0.1);
      }
    }
  });
});

describe('gen1-1-5 fixture (hand labels)', () => {
  type FM = { n: number; raw: string; kind: 'note' | 'rest'; ms: number; hz?: number; vowel?: string; stressed?: boolean;
    continues?: boolean; period?: boolean; verse?: number; word?: number; syl?: number };
  const FIX = path.resolve(__dirname, '../fixtures/golden/gen1-1-5.json');
  const fixture = () => {
    if (!fs.existsSync(FIX)) throw new Error(`fixture missing (tests FAIL, not skip): ${FIX}`);
    return JSON.parse(fs.readFileSync(FIX, 'utf8')) as { verses: { verse: number; words: string[] }[]; marks: FM[] };
  };
  const golden0181 = () => markRange(parseSpeak(readEvidence('dectalk-speak-breisheet-rishon-207.txt')
    .split('\n').filter((l) => l.trim() !== '').pop() as string), 0, 181);

  it('decoded fields equal the golden string, marks 0–181, and each raw group re-parses to itself', () => {
    const fx = fixture(), g = golden0181();
    expect(fx.marks.length).toBe(182);
    for (const [i, m] of g.entries()) {
      const f = fx.marks[i];
      const want = m.kind === 'rest' ? { n: m.n, kind: 'rest', ms: m.ms }
        : { n: m.n, kind: 'note', ms: m.ms, hz: m.hz, vowel: m.vowel, stressed: m.stressed, continues: m.continues, period: m.period };
      expect(f, `mark ${i}`).toMatchObject(want);
      expect(parseSpeak(`[:index mark 0][${f.raw}]`)[0], `mark ${i} raw`).toEqual({ ...m, n: 0 });
    }
  });
  it('verse words equal readings.jsonl Gen 1:1–1:5', () => {
    const db = parseReadings(readData('readings.jsonl'));
    for (const v of fixture().verses)
      expect(v.words, `1:${v.verse}`).toEqual(db.verse('gen', 1, v.verse)?.text.split(' ').filter(Boolean));
  });
  it('labels: every note labelled, rests not; one label per golden syllable; words/syllables in order', () => {
    const fx = fixture();
    const byN = new Map(fx.marks.map((m) => [m.n, m]));
    for (const m of fx.marks) {
      if (m.kind === 'rest') expect([m.verse, m.word, m.syl], `rest ${m.n}`).toEqual([undefined, undefined, undefined]);
      else expect([typeof m.verse, typeof m.word, typeof m.syl], `note ${m.n}`).toEqual(['number', 'number', 'number']);
    }
    const segs = verseSegments(golden0181());
    let prev: [number, number, number] = [0, -1, -1];
    segs.forEach((seg, k) => {
      const words = fx.verses[k].words;
      for (const s of syllables(seg.marks)) {
        const ls = s.marks.map((m) => byN.get(m.n) as FM);
        const key = (f: FM) => [f.verse, f.word, f.syl] as [number, number, number];
        for (const f of ls) expect(key(f), `mark ${f.n} vs syllable head ${s.first}`).toEqual(key(ls[0]));
        const [v, w, y] = key(ls[0]);
        expect(v, `mark ${s.first} verse`).toBe(k + 1);
        expect(w, `mark ${s.first} word`).toBeLessThan(words.length);
        // next syllable of the same word, or syllable 0 of a later word (words may be skipped only if note-less)
        const ok = v !== prev[0] ? w === 0 && y === 0 : (w === prev[1] && y === prev[2] + 1) || (w === prev[1] + 1 && y === 0);
        expect(ok, `mark ${s.first}: ${v}:${w}.${y} after ${prev.join(':')}`).toBe(true);
        prev = [v, w, y];
      }
      expect(prev[1], `verse ${k + 1}: last labelled word`).toBe(words.filter((x) => x !== 'P?').length - 1);
    });
  });
  it('Gen 1:1 word labels match the plan table', () => {
    const w = fixture().marks.filter((m) => m.n <= 24 && m.kind === 'note').map((m) => [m.n, m.word, m.syl]);
    expect(w).toEqual([[0, 0, 0], [1, 0, 1], [2, 0, 2], [3, 0, 2], [5, 1, 0], [6, 1, 1], [7, 2, 0], [8, 2, 1], [9, 2, 2],
      [11, 3, 0], [12, 3, 0], [13, 4, 0], [14, 4, 1], [15, 4, 2], [16, 4, 3], [18, 5, 0], [19, 5, 1], [20, 5, 1],
      [21, 6, 0], [22, 6, 1], [23, 6, 2]]);
  });
});
