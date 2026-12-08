// Reference b54 item 7 (tt-handoff/shots/b54/7-noach-sephchabad-trope-colours-full.png, SHA256SUMS verified): Noach,
// Haftarah "Sephardim and Chabad" (Isa 54:1–10), default style (Common Melody), What you see > "Color tropes to show
// pausal power" ticked; seven full text lines (54:1 to 54:10's middle) and the top of an eighth.
//
// The shot's colours, sampled (not by eye): every connected blob of pixels within 45 (RGB distance) of a MARK_RGB colour
// (red 238,11,22; orange 255,153,50; green 51,153,102), in the text pane's seven full lines; a blob most of whose pixels
// touch dark ink is a ClearType fringe on a letter, not a mark (they score 1.0, marks 0.0: none between); two blobs of
// one colour < 6 px apart are one mark (the two dots of a sof pasuq or a zakef). Each line read right to left: R O G.
// Grey (positional copies) is left out on both sides: the shot's antialiased black is grey too.
// Ours: paint.ts markColors per cluster (as ReadingView paints it), in reading order: each cluster's coloured accent runs,
// then its own colour (sof pasuq red, a legarmeh's paseq orange).
import { renderVerse } from '../../src/core/notation/render';
import { parseReadings } from '../../src/core/readings';
import { verseTropes } from '../../src/ui/layout';
import { markColors } from '../../src/ui/paint';
import { readData } from '../helpers/data';

const db = parseReadings(readData('readings.jsonl'));
const LETTER = { red: 'R', orange: 'O', green: 'G' } as const;

/** The shot's seven full text lines, each right to left (scratch: blobs over the 1600x1200 shot, y 215–665). */
const SHOT_LINES = [
  'GOGRGGORGOGOGRROOG', // 54:1 → 54:2 "מקום"
  'RGOORORORRGOROG',
  'RGORROGROGGRGGORG',
  'OGRRGORGOROGRGORR',
  'GOGOGRGOGOGRRGORGO',
  'RRGRGGORGORGORRGOGRG',
  'RGOORGOGORRGOROR',
];

function ours(pausal: boolean): string {
  let out = '';
  for (let v = 1; v <= 10; v++) {
    const words = renderVerse(db.verse('isa', 54, v)!.text, { book: 'isa' });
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

describe('b54 7: pausal-power mark colours, Isa 54:1–10 (Common Melody), against the shot', () => {
  const shot = SHOT_LINES.join('');
  it('positive control: the shot has all three colours, ~120 marks; ours with pausal colours off has none of them', () => {
    expect(shot.length).toBeGreaterThan(100);
    expect(new Set(shot)).toEqual(new Set(['R', 'O', 'G']));
    expect(ours(false)).toBe('');
  });
  it('ours, in reading order, starts with the shot\'s seven lines, mark for mark (R/O/G)', () => {
    const o = ours(true);
    expect(o.length).toBeGreaterThan(shot.length); // the eighth line (rest of 54:10) is cut off in the shot
    expect(o.slice(0, shot.length)).toBe(shot);
  });
  it('red: a sequence with one mark recoloured (54:1 "ילדה" etnachta as orange) fails', () => {
    const o = ours(true);
    const bad = `${o.slice(0, 3)}O${o.slice(4)}`;
    expect(o[3]).toBe('R');
    expect(bad.slice(0, shot.length)).not.toBe(shot);
  });
});
