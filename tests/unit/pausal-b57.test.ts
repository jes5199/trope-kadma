// Reference b57 item 3 (tt-handoff/shots/b57/3-deu34-common-colours-full-{g,f,e,d,c,b,a}.png, 3-seepanel-ticked.png; SHA256SUMS
// verified): Simchat Torah, Common Melody, "Color tropes to show pausal power" ticked, the text pane scrolled from 34:5 (g)
// to 34:12 and the Genesis run-on (a).
//
// Sampled (not by eye) as pausal-b54/b55/b56: connected blobs within 45 (RGB distance) of a MARK_RGB colour (red 238,11,22;
// orange 255,153,50; green 51,153,102); a blob most of whose pixels touch dark ink is a ClearType fringe; a blob under 20 px
// is an antialiased rim (an orange-ish 15 px rim of g's red silluq under תעבר); one colour < 12 px apart is one mark (a
// sof pasuq's two dots, a zakef's). Each text line found by its band of ink rows (letters), the marks taken 32 px above to
// 30 px below it, right to left. The seven shots overlap; their lines in order, each full line once (a line cut by the
// pane's top or bottom edge is taken from the shot where it is whole; every line seen twice sampled the same):
//   g: 34:4 "אתננה … תעבר׃" + 5 "וימת" | 34:5 | 34:6 | 34:6–7;  f/e: 34:7–8, 34:8;  e/d: 34:8–9, 34:9;  d: 34:9, 34:10;
//   c: 34:10–11, 34:11, 34:11–12;  b: 34:12, "לעיני כל־ישראל׃" (34:12's last line, also in a).
import { renderVerse } from '../../src/core/notation/render';
import { parseReadings } from '../../src/core/readings';
import { verseTropes } from '../../src/ui/layout';
import { markColors } from '../../src/ui/paint';
import { readData } from '../helpers/data';

const db = parseReadings(readData('readings.jsonl'));
const LETTER = { red: 'R', orange: 'O', green: 'G' } as const;

const LINES = ['RGROGRRG', 'OGOGOGRR', 'GGOGROGR', 'GOGROGRRR', 'GOORGOGRR', 'GGGOGOG', 'RRGOGRRGRO', 'GRGOORG', 'GOROGORR', 'GGOOROG',
  'RORRGOR', 'GOROGR', 'GORROG', 'ROGROGR', 'ORR'];
/** the first line starts at 34:4's 13th mark (of 19): its last six words (אתננה הראיתיך בעיניך ושמה לא תעבר׃) */
const FROM_34_4 = 12;

function ours(book: string, ch: number, from: number, to: number, pausal: boolean): string {
  let out = '';
  for (let v = from; v <= to; v++) {
    const words = renderVerse(db.verse(book, ch, v)!.text, { book });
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

describe('b57 3: pausal-power mark colours, Deu 34:4 (end) – 34:12 (Simchat Torah, Common Melody), against the shots', () => {
  const shot = LINES.join('');
  it('positive control: the shots have all three colours; ours with pausal colours off has none', () => {
    expect(shot.length).toBeGreaterThan(100);
    expect(new Set(shot)).toEqual(new Set(['R', 'O', 'G']));
    expect(ours('deu', 34, 4, 12, false)).toBe('');
  });
  it('ours, in reading order, is the shots\' lines mark for mark, from 34:4\'s אתננה to the book\'s last sof pasuq', () => {
    const o = ours('deu', 34, 4, 12, true);
    expect(o.slice(FROM_34_4)).toBe(shot);
    expect(ours('deu', 34, 4, 4, true).length - FROM_34_4).toBe(7); // the six words (תעבר׃: silluq and sof pasuq)
  });
  it('red: one mark recoloured fails', () => {
    const o = ours('deu', 34, 4, 12, true).slice(FROM_34_4);
    expect(`${o.slice(0, 1)}O${o.slice(2)}`).not.toBe(shot);
  });
});
