// Reader chant (Task 13'): golden cut by verse range, mark → word map, highlight selection.
import fs from 'node:fs'; import path from 'node:path';
import { parseSpeak } from '../../src/core/speak/parse';
import { verseSegments } from '../../src/core/speak/golden';
import {
  ChantUnavailable, UNAVAILABLE, cutGolden, eventChant, eventMarks, firstMismatch, goldenChant, goldenSpan, goldenVerses,
  parseGolden, sungAt, sungMarkAt, wordKey, CHANT_OPTS,
} from '../../src/ui/chant';
import { melodyFor } from '../../src/core/melody/events';
import { readEvidence } from '../helpers/data';
import { commonMelody, gen } from '../helpers/melody';

const g = parseGolden(readEvidence('dectalk-speak-breisheet-rishon-207.txt'));
const rows = (ch: number, a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => gen(ch, a + i));

describe('golden cut by verse range', () => {
  it('positive control: 150 segments, 7,832 marks, header ends with the [jh-] preamble, tail [JH]', () => {
    expect(g.segs.length).toBe(150);
    expect(g.marks.length).toBe(7832);
    expect(g.header).toMatch(/^\[:phon arpa on\] .*\[:mode reading on\] \[jh-\]$/);
    expect(g.tail.trim()).toBe('[JH]');
    expect(goldenVerses.length).toBe(146);
  });
  it('the whole capture cut 0..149 reproduces the string exactly', () => {
    expect(cutGolden(g, 0, 149)).toBe(g.line);
  });
  it('Gen 1:1 alone: marks 0..24, renumbered, closed with [JH]', () => {
    const t = cutGolden(g, 0, 0);
    const m = parseSpeak(t);
    expect(m.length).toBe(25);
    expect(t.endsWith('[:index mark 24][JH<978,>-]  [JH]')).toBe(true);
    expect(verseSegments(m).length).toBe(1);
  });
  it('a mid-reading cut (Gen 2:4–2:19) is renumbered from 0 and equals the golden marks of those verses', () => {
    const span = goldenSpan(rows(2, 4, 19))!;
    expect(span).toEqual({ first: 34, last: 49 });
    const m = parseSpeak(cutGolden(g, span.first, span.last));
    const want = g.segs.slice(34, 50).flatMap((s) => s.marks);
    expect(m.map(({ n: _, ...x }) => x)).toEqual(want.map(({ n: _, ...x }) => x));
    expect(m[0].n).toBe(0);
  });
  it('goldenSpan refuses other books, gaps, and verses past 6:8', () => {
    expect(goldenSpan([])).toBeNull();
    expect(goldenSpan([{ ...gen(1, 1), book: 'exo' }])).toBeNull();
    expect(goldenSpan([gen(1, 1), gen(1, 3)])).toBeNull();
    expect(goldenSpan([gen(6, 9)])).toBeNull();
    expect(goldenSpan(rows(5, 25, 32))).toEqual({ first: 130, last: 137 }); // 31+25+24+26 = 106; 5:25 = 106+24
  });
});

describe('golden stand-in source', () => {
  const src = goldenChant(g);
  it("B'reisheet Rishon (Gen 1:1–2:3): 1,832 marks, every one mapped; mark 0 = verse 0 word 0", () => {
    const c = src(rows(1, 1, 31).concat(rows(2, 1, 3)), commonMelody());
    expect(parseSpeak(c.text).length).toBe(1832);
    expect(c.marks.size).toBe(1832);
    expect(c.marks.get(0)).toEqual({ verse: 0, word: 0 });
    expect(c.text.startsWith(g.header)).toBe(true);
  });
  it('marks 0..181 map to the words of Gen 1:1–5 (hand-labelled fixture gen1-1-5.json)', () => {
    const fix = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../fixtures/golden/gen1-1-5.json'), 'utf8')) as
      { marks: { n: number; kind: string; verse?: number; word?: number }[] };
    const c = src(rows(1, 1, 31).concat(rows(2, 1, 3)), commonMelody());
    for (const m of fix.marks.slice(0, 182)) if (m.kind === 'note') expect(c.marks.get(m.n), `mark ${m.n}`).toEqual({ verse: m.verse! - 1, word: m.word });
  });
  it('every Shabbat part of Gen 1:1–6:8 chants (Shvii 5:25–6:8 ends at the capture\'s last verse segment 145)', () => {
    const parts: [number, number, number, number][] = [[1, 1, 2, 3], [2, 4, 2, 19], [2, 20, 3, 21], [3, 22, 4, 18], [4, 19, 4, 22], [4, 23, 5, 24], [5, 25, 6, 8]];
    const range = ([c1, v1, c2, v2]: [number, number, number, number]) => goldenVerses.filter((x) => x.chapter * 1000 + x.verse >= c1 * 1000 + v1 && x.chapter * 1000 + x.verse <= c2 * 1000 + v2).map((x) => gen(x.chapter, x.verse));
    const total = parts.reduce((a, p) => a + src(range(p), commonMelody()).marks.size, 0);
    expect(total).toBe(7644);
  });
  it('a rest highlights the word it follows', () => {
    const ev = melodyFor([gen(1, 1)], commonMelody(), CHANT_OPTS);
    const map = eventMarks(ev, [gen(1, 1)]);
    const r = ev.findIndex((e) => e.kind === 'rest');
    expect(map.get(r)).toEqual(map.get(r - 1));
  });
  it('refuses another reading with the user-facing message', () => {
    expect(() => src([{ ...gen(1, 1), book: 'exo' }], commonMelody())).toThrow(ChantUnavailable);
    expect(() => src([{ ...gen(1, 1), book: 'exo' }], commonMelody())).toThrow(UNAVAILABLE);
  });
  it('red: a doctored golden (one note hz changed) is refused at that mark', () => {
    const bad = { ...g, line: g.line.replace('[:index mark 2][SH<0,233>', '[:index mark 2][SH<0,234>').replace("'IY<326,233>-]", "'IY<326,234>-]") };
    expect(() => goldenChant(bad)([gen(1, 1)], commonMelody())).toThrow(/mark 2 differs/);
  });
  it('refuses a range the capture does not end there (Gen 1:1–5 ends an aliyah only in the triennial cycle)', () => {
    expect(() => src(rows(1, 1, 5), commonMelody())).toThrow(/mark 167 differs/);
  });
  it('firstMismatch: -1 on equal, index on a length difference', () => {
    const ev = melodyFor([gen(1, 1)], commonMelody(), { ...CHANT_OPTS, endOfAliyah: false });
    const m = parseSpeak(cutGolden(g, 0, 0));
    expect(firstMismatch(ev, m)).toBe(-1);
    expect(firstMismatch(ev.slice(0, 20), m)).toBe(20);
  });
});

describe('generator-backed source (the swap target)', () => {
  it('passes the events to the generator and numbers marks 0..N-1', () => {
    let seen = 0;
    const c = eventChant((ev) => { seen = ev.length; return 'TEXT'; })([gen(1, 1), gen(1, 2)], commonMelody());
    expect(c.text).toBe('TEXT');
    expect(c.marks.size).toBe(seen);
    expect([...c.marks.keys()]).toEqual([...Array(seen).keys()]);
    expect(c.marks.get(seen - 1)!.verse).toBe(1);
  });
});

describe('highlight selection', () => {
  const map = new Map([[0, { verse: 0, word: 0 }], [1, { verse: 0, word: 1 }], [2, { verse: 0, word: 1 }], [3, { verse: 1, word: 0 }]]);
  const marks = [{ mark: 0, sample: 100 }, { mark: 1, sample: 500 }, { mark: 2, sample: 900 }, { mark: 3, sample: 1500 }];
  it('nothing before the first mark', () => {
    expect(sungAt(marks, -Infinity, map)).toBeNull();
    expect(sungAt(marks, 99, map)).toBeNull();
    expect(sungAt([], 1e9, map)).toBeNull();
  });
  it('the last mark at or before the playhead', () => {
    expect(sungAt(marks, 100, map)).toEqual({ verse: 0, word: 0 });
    expect(sungAt(marks, 499, map)).toEqual({ verse: 0, word: 0 });
    expect(sungAt(marks, 500, map)).toEqual({ verse: 0, word: 1 });
    expect(sungAt(marks, 1000, map)).toEqual({ verse: 0, word: 1 });
    expect(wordKey(sungAt(marks, 2000, map)!)).toBe('1.0');
  });
  it('an unmapped mark gives no highlight', () => {
    expect(sungAt([{ mark: 9, sample: 0 }], 10, map)).toBeNull();
    expect(sungMarkAt([{ mark: 9, sample: 0 }], 10, map)).toBeNull();
  });
  it('sungMarkAt names the mark (= event) under the same playhead', () => {
    expect(sungMarkAt(marks, 99, map)).toBeNull();
    expect(sungMarkAt(marks, 100, map)).toEqual({ mark: 0, word: { verse: 0, word: 0 } });
    expect(sungMarkAt(marks, 600, map)).toEqual({ mark: 1, word: { verse: 0, word: 1 } });
    expect(sungMarkAt(marks, 900, map)).toEqual({ mark: 2, word: { verse: 0, word: 1 } });
    expect(sungMarkAt(marks, 2000, map)).toEqual({ mark: 3, word: { verse: 1, word: 0 } });
  });
});
