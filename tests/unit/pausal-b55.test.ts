// Reference b55 item 8 (tt-handoff/shots/b55/8-lev27-maftir-trope-colours-full.png and -scrolled.png, SHA256SUMS verified):
// B'har+B'chukotai, the Maftir tab (Lev 27:32–34), default style (Common Melody), What you see > "Color tropes to show
// pausal power" ticked (8-seepanel-ticked.png). The full shot shows the text from 27:32 to 27:34's second line; the
// scrolled one 27:33's last line to the end of 27:34 (סִינָי׃), and nothing after it.
//
// The shot's colours, sampled (not by eye) as pausal-b54: connected blobs of pixels within 45 (RGB distance) of a
// MARK_RGB colour (red 238,11,22; orange 255,153,50; green 51,153,102) per text line; a blob most of whose pixels touch
// dark ink is a ClearType fringe on a letter; a blob under 20 px is the antialiased rim of a red mark (it reads orange);
// two blobs of one colour < 12 px apart are one mark (the dots of a sof pasuq, the stroke and dots of a zakef gadol).
// Each line read right to left: R O G. Lines: full shot y 140–265, 268–390, 395–515, 520–640; scrolled y 340–460 (the
// last line; the full shot's 3rd and 4th lines are the scrolled shot's 1st and 2nd, the same blobs).
// Ours: paint.ts markColors per cluster (as ReadingView paints it), in reading order.
import { renderVerse } from '../../src/core/notation/render';
import { parseReadings } from '../../src/core/readings';
import { verseTropes } from '../../src/ui/layout';
import { markColors } from '../../src/ui/paint';
import { readData } from '../helpers/data';

const db = parseReadings(readData('readings.jsonl'));
const LETTER = { red: 'R', orange: 'O', green: 'G' } as const;

const SHOT_LINES = ['GORGO', 'GRRORRGO', 'GOGRGRG', 'OOGRRGRG', 'GOOGRORR'];

function ours(pausal: boolean): string {
  let out = '';
  for (let v = 32; v <= 34; v++) {
    const words = renderVerse(db.verse('lev', 27, v)!.text, { book: 'lev' });
    const tropes = verseTropes(words, false);
    const last = words.map((w) => w.accents.length > 0).lastIndexOf(true);
    words.forEach((w, i) => {
      const mc = markColors({ segments: w.segments, accents: w.accents, trope: tropes[i] ?? null, last: i === last }, { tehillim: false, pausal });
      w.segments.forEach((s, si) => {
        (s.runs ?? []).forEach((_, ri) => { const c = mc.of(si, ri); if (c && c !== 'grey') out += LETTER[c]; });
        const c = mc.seg(si);
        if (c && c !== 'grey') out += LETTER[c];
      });
    });
  }
  return out;
}

describe('b55 8: pausal-power mark colours, Lev 27:32–34 (the Maftir, Common Melody), against the shots', () => {
  const shot = SHOT_LINES.join('');
  it('positive control: the shots have all three colours; ours with pausal colours off has none of them', () => {
    expect(shot.length).toBeGreaterThan(30);
    expect(new Set(shot)).toEqual(new Set(['R', 'O', 'G']));
    expect(ours(false)).toBe('');
  });
  it('ours, in reading order, is the shots\' five lines mark for mark (R/O/G), to the book\'s last sof pasuq', () => {
    expect(ours(true)).toBe(shot);
  });
  it('red: one mark recoloured fails', () => {
    const o = ours(true);
    expect(`${o.slice(0, 1)}R${o.slice(2)}`).not.toBe(shot);
  });
});
