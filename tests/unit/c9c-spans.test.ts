// tt-c9c: the selection phrase and its English span, word by word, against the original (reference msg 50738,
// shots/c9c: Esther 1:1–1:8 w3, 100 steps; Psalm 150, 34 words; tt-z63, reference msg 50766: Isaiah 66:18, three spans,
// and Song 8:13, two: the verses whose '^' chunks outnumber their ZAKEF/ETNACHTA closers). Fixture: tests/fixtures/c9c-spans.json, read from
// the crops (docs/OBSERVED.md "tt-c9c").
import fs from 'node:fs';
import path from 'node:path';
import { renderVerse } from '../../src/core/notation/render';
import { parseReadings } from '../../src/core/readings';
import { letterCount, versePhrases } from '../../src/core/tropes/colors';
import { verseTropes } from '../../src/ui/layout';
import { readData } from '../helpers/data';

type Book = 'est' | 'psa' | 'isa' | 'sos';
type Fx = { ref: string; phrases: { steps: [number, number]; hebrew: string; english: string }[] }[];
const fx = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../fixtures/c9c-spans.json'), 'utf8')) as Record<Book, Fx>;
const db = parseReadings(readData('readings.jsonl'));
const bare = (s: string) => s.replace(/[^א-ת־ ]/g, '').trim();

/** Our phrases of a verse as the fixture writes them: the words (bare letters) and the English of each phrase. */
function ours(book: Book, ref: string) {
  const [ch, v] = ref.split(':').map(Number);
  const r = db.verse(book, ch, v)!;
  const words = renderVerse(r.text, { book });
  const tropes = verseTropes(words, book === 'psa');
  const ph = versePhrases(words.map((w, i) => ({ letters: letterCount(w.hebrew), trope: tropes[i] })), r.xlat, book === 'psa');
  const heb: string[][] = ph.chunks.map(() => []);
  words.forEach((w, i) => { if (ph.ofWord[i] >= 0 && bare(w.hebrew)) heb[ph.ofWord[i]].push(bare(w.hebrew)); });
  return heb.map((h, p) => `${h.join(' ')} = ${ph.chunks[p].join(' ')}`);
}

describe('tt-c9c: the phrase box and the English span, step by step (shots/c9c)', () => {
  for (const book of ['est', 'psa', 'isa', 'sos'] as const) {
    for (const v of fx[book]) {
      it(`${book} ${v.ref}`, () => {
        // the last verse may be seen in part (Esther 1:8: its first phrase, steps 96–99)
        expect(ours(book, v.ref).slice(0, v.phrases.length)).toEqual(v.phrases.map((p) => `${p.hebrew} = ${p.english}`));
      });
    }
  }
  it('the fixture covers every step it claims: Esther 0–99, Psalm 150 0–33, Isaiah 66:18 0–9, Song 8:13 0–5, contiguous', () => {
    for (const [book, last] of [['est', 99], ['psa', 33], ['isa', 9], ['sos', 5]] as const) {
      const steps = fx[book].flatMap((v) => v.phrases.map((p) => p.steps));
      expect(steps[0][0]).toBe(0);
      steps.forEach((s, i) => { if (i) expect(s[0]).toBe(steps[i - 1][1] + 1); });
      expect(steps.at(-1)![1]).toBe(last);
    }
  });
});
