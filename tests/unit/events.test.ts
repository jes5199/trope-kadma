// Task 10 step 1: Gen 1:1 alone gives exactly the 25 golden events (hand-labelled fixture gen1-1-5.json).
import fs from 'node:fs'; import path from 'node:path';
import { melodyFor, type MelodyEvent } from '../../src/core/melody/events';
import { commonMelody, gen } from '../helpers/melody';

type FixMark = { n: number; kind: 'note' | 'rest'; ms: number; hz?: number; continues?: boolean; verse?: number; word?: number; syl?: number; vowel?: string; stressed?: boolean };
const fix = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../fixtures/golden/gen1-1-5.json'), 'utf8')) as { marks: FixMark[] };
const shape = (e: MelodyEvent) => e.kind === 'rest' ? { kind: 'rest', ms: e.ms }
  : { kind: 'note', ms: e.ms, hz: e.hz, continues: e.continues, verse: e.verse.verse, word: e.word, syl: e.syl, vowel: e.vowel, stressed: e.stressed };
const want = (m: FixMark) => m.kind === 'rest' ? { kind: 'rest', ms: m.ms }
  : { kind: 'note', ms: m.ms, hz: m.hz, continues: m.continues, verse: m.verse, word: m.word, syl: m.syl, vowel: m.vowel, stressed: m.stressed };

it('Gen 1:1, voiceAdj 0: the 25 golden events (21 notes, 4 rests), word/syllable labels included', () => {
  const ev = melodyFor([gen(1, 1)], commonMelody(), { voiceAdj: 0, bpm: 46 });
  expect(ev.map(shape)).toEqual(fix.marks.slice(0, 25).map(want));
  expect(ev.filter((e) => e.kind === 'note').length).toBe(21);
});
it('Gen 1:1–1:5 in one call: the 182 golden events', () => {
  const ev = melodyFor([1, 2, 3, 4, 5].map((v) => gen(1, v)), commonMelody(), { voiceAdj: 0, bpm: 46 });
  expect(ev.map(shape)).toEqual(fix.marks.slice(0, 182).map(want));
});
it('the note event carries the pitch token, N, T and the D letter', () => {
  const [e0] = melodyFor([gen(1, 1)], commonMelody(), { voiceAdj: 0 });
  expect(e0).toMatchObject({ kind: 'note', pitch: 'g', n: 67, t: 1, hz: 207, letter: 't.', ms: 122, stressed: false, continues: false, trope: 'TIPCHA' });
  const [f0] = melodyFor([gen(1, 1)], commonMelody(), { voiceAdj: -6 });
  expect(f0).toMatchObject({ t: -5, hz: 147 });
});
