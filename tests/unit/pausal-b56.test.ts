// Reference b56 items 3 and 7 (tt-handoff/shots/b56/3-num36-maftir-trope-colours-full.png, -scrolled.png;
// 7-exo40-maftir-trope-colours-full.png, -scrolled.png; SHA256SUMS verified): the Maftir tabs of Mattot+Masei (Num
// 36:11–13) and P'kudei (Exo 40:34–38), Common Melody, "Color tropes to show pausal power" ticked (3-/7-seepanel-ticked).
//
// Sampled (not by eye) as pausal-b54/b55: connected blobs within 45 (RGB distance) of a MARK_RGB colour (red 238,11,22;
// orange 255,153,50; green 51,153,102) per text line; a blob most of whose pixels touch dark ink is a ClearType fringe;
// a blob under 20 px is the antialiased rim of a red mark; one colour < 12 px apart is one mark. Each line right to
// left. Lines: full shots y 140–265, 268–390, 395–515, 520–640; Num scrolled y 335–455, 460–590 (its first two lines are
// the full shot's 3rd and 4th, the same blobs); Exo scrolled y 335–455, 460–585 (its first two = full 3rd, 4th; the
// same) and 590–688, the last line (40:38 "lay-lah bo … mas-ei-hem"), whose marks below the letters are cut off by the
// pane's bottom: only its sof pasuq (R, the colon's dots are above the cut) is in the shot.
import { renderVerse } from '../../src/core/notation/render';
import { parseReadings } from '../../src/core/readings';
import { verseTropes } from '../../src/ui/layout';
import { markColors } from '../../src/ui/paint';
import { readData } from '../helpers/data';

const db = parseReadings(readData('readings.jsonl'));
const LETTER = { red: 'R', orange: 'O', green: 'G' } as const;

const NUM_LINES = ['O', 'GRGOOGR', 'GORROGO', 'GROROGRR', 'GORGGO', 'OGRGROGRR'];
const EXO_LINES = ['GOGRGRO', 'RRGROGR', 'GORGRORR', 'GOGROGR', 'ORRGORGRO', 'RRGGGORRG'];
const EXO_LAST = 'R'; // the last line's sof pasuq; its other marks are below the pane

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

describe('b56 3: pausal-power mark colours, Num 36:11–13 (Mattot+Masei Maftir, Common Melody), against the shots', () => {
  const shot = NUM_LINES.join('');
  it('positive control: the shots have all three colours; ours with pausal colours off has none', () => {
    expect(shot.length).toBeGreaterThan(30);
    expect(new Set(shot)).toEqual(new Set(['R', 'O', 'G']));
    expect(ours('num', 36, 11, 13, false)).toBe('');
  });
  it('ours, in reading order, is the shots\' six lines mark for mark, to the book\'s last sof pasuq', () => {
    expect(ours('num', 36, 11, 13, true)).toBe(shot);
  });
  it('red: one mark recoloured fails', () => {
    const o = ours('num', 36, 11, 13, true);
    expect(`${o.slice(0, 1)}R${o.slice(2)}`).not.toBe(shot);
  });
});

describe('b56 7: pausal-power mark colours, Exo 40:34–38 (P\'kudei Maftir, Common Melody), against the shots', () => {
  const shot = EXO_LINES.join('');
  it('positive control: all three colours in the shots; pausal off → none', () => {
    expect(shot.length).toBeGreaterThan(40);
    expect(new Set(shot)).toEqual(new Set(['R', 'O', 'G']));
    expect(ours('exo', 40, 34, 38, false)).toBe('');
  });
  it('ours, in reading order, starts with the shots\' six full lines mark for mark and ends with the last sof pasuq', () => {
    const o = ours('exo', 40, 34, 38, true);
    expect(o.slice(0, shot.length)).toBe(shot);
    expect(o.at(-1)).toBe(EXO_LAST);
    // the hidden part is the last line's marks below the letters (at most one per word of "lay-lah … mas-ei-hem", 7 words)
    expect(o.length - shot.length).toBeGreaterThan(0);
    expect(o.length - shot.length).toBeLessThanOrEqual(8);
  });
  it('red: one mark recoloured fails', () => {
    const o = ours('exo', 40, 34, 38, true);
    expect(`${o.slice(0, 1)}R${o.slice(1, shot.length)}`.slice(0, shot.length)).not.toBe(shot);
  });
});
