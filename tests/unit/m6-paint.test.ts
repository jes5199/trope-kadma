// M6 word painting (src/ui/paint.ts): the box colour rules and the mark layers.
import { renderVerse } from '../../src/core/notation/render';
import { parseReadings } from '../../src/core/readings';
import { DEFAULT_GROUP_COLORS } from '../../src/core/tropes/colors';
import { verseTropes } from '../../src/ui/layout';
import { inkLayers, markColors, markRgb, wordBackground } from '../../src/ui/paint';
import { readData } from '../helpers/data';

const db = parseReadings(readData('readings.jsonl'));
const base = { colors: DEFAULT_GROUP_COLORS, inPhrase: false, english: false, selected: false };

describe('word box colour', () => {
  it('colours off: selected 200, phrase 229 only with English, else none', () => {
    expect(wordBackground({ ...base, colorsOn: false, group: 'ETNACHTA', selected: true })).toBe('rgb(200, 200, 200)');
    expect(wordBackground({ ...base, colorsOn: false, group: 'ETNACHTA', inPhrase: true })).toBeNull();
    expect(wordBackground({ ...base, colorsOn: false, group: 'ETNACHTA', inPhrase: true, english: true })).toBe('rgb(229, 229, 229)');
  });
  it('colours on: the group colour, the selected word × 3/4, a White phrase word 229', () => {
    expect(wordBackground({ ...base, colorsOn: true, group: 'ETNACHTA' })).toBe('rgb(255, 144, 255)');
    expect(wordBackground({ ...base, colorsOn: true, group: 'ETNACHTA', selected: true })).toBe('rgb(191, 108, 191)');
    expect(wordBackground({ ...base, colorsOn: true, group: 'ETNACHTA', inPhrase: true, english: true })).toBe('rgb(255, 144, 255)');
    expect(wordBackground({ ...base, colorsOn: true, group: 'REVIA', inPhrase: true, english: true })).toBe('rgb(229, 229, 229)');
    expect(wordBackground({ ...base, colorsOn: true, group: 'REVIA', selected: true })).toBe('rgb(191, 191, 191)');
  });
});

describe('mark layers', () => {
  const r = db.verse('gen', 1, 2)!;
  const words = renderVerse(r.text, { book: 'gen' });
  const tropes = verseTropes(words, false);
  const mw = (i: number) => ({ segments: words[i].segments, accents: words[i].accents, trope: tropes[i], last: i === words.length - 1 });
  it('Gen 1:2 תהו: the positional pashta grey with colours off, and the stress copy orange with them on', () => {
    expect(markColors(mw(2), { tehillim: false, pausal: false }).used).toEqual(['grey']);
    expect(new Set(markColors(mw(2), { tehillim: false, pausal: true }).used)).toEqual(new Set(['orange', 'grey']));
  });
  // tt-1wg: every layer is the COMPLETE word (so it shapes exactly as the selectable word), in an ink font; the
  // colours are per cluster on the 'marks' layer
  it('the ink layers: the full word in every layer; letters in the text colour, each cluster\'s accents in its colour', () => {
    const inks = inkLayers(mw(2), { tehillim: false, pausal: true })!;
    expect(inks.map((k) => k.kind)).toEqual(['letters', 'marks']);
    const full = words[2].hebrew.replace(/[\u05C0\u05C3 ]/g, '');
    for (const k of inks) expect(k.segs.map((g) => g.text).join('')).toBe(full);
    const [letters, marks] = inks;
    expect(letters.segs.every((g) => g.color === null)).toBe(true);
    const coloured = (c: string) => marks.segs.filter((g) => g.color === c).map((g) => g.text).join('');
    expect(coloured(markRgb('grey'))).toBe('\u05D5\u05BC\u0599'); // the positional pashta on the last letter (shureq), grey
    expect(coloured(markRgb('orange'))).toBe('\u05EA\u05B9\u05A8'); // the stress copy (U+05A8) on the tav, orange
    expect(marks.segs.filter((g) => g.color === null)).toHaveLength(marks.segs.length - 2);
  });
  it('a meteg coloured apart from its cluster\'s accent gets its own layer (Gen 45:23 \u05E0\u05B9\u05BD\u05A0: telisha gedolah, meteg)', () => {
    const v = db.verse('gen', 45, 23)!;
    const ws = renderVerse(v.text, { book: 'gen' }), tr = verseTropes(ws, false);
    const m = (i: number) => ({ segments: ws[i].segments, accents: ws[i].accents, trope: tr[i], last: i === ws.length - 1 });
    const inks = inkLayers(m(10), { tehillim: false, pausal: true })!;
    expect(inks.map((k) => k.kind)).toEqual(['letters', 'marks', 'meteg']);
    const si = ws[10].segments.findIndex((s) => s.text.includes('\u05BD') && s.text.includes('\u05A0'));
    expect(inks[1].segs[si].color).not.toBeNull(); // the telisha coloured
    expect(inks[2].segs[si].color).toBeNull(); // its meteg in the text colour, over it
    expect(inks[2].segs.filter((g, i) => i !== si).every((g) => g.color === 'transparent')).toBe(true);
    // a silluq (meteg coloured, no other accent) needs no meteg layer: the marks layer colours it
    const end = ws.length - 1;
    expect(inkLayers(m(end), { tehillim: false, pausal: true })!.map((k) => k.kind)).toEqual(['letters', 'marks']);
  });
  it('no coloured mark (colours off, no positional copy): no layers, the word is drawn as is', () => {
    expect(inkLayers(mw(0), { tehillim: false, pausal: false })).toBeNull();
  });
  it('the sof pasuq is red with pausal colours (a segment colour, not a layer)', () => {
    const last = words.length - 1;
    const m = markColors(mw(last), { tehillim: false, pausal: true });
    const si = words[last].segments.findIndex((s) => s.t === 'sofPasuq');
    expect(si).toBeGreaterThanOrEqual(0);
    expect(m.seg(si)).toBe('red');
    expect(markColors(mw(last), { tehillim: false, pausal: false }).seg(si)).toBeNull();
  });
});

// b8 5 (shots/b8/5-gen2_7-vayyitzer-pausal-3x.png, 5-gen1_30-haaretz-pausal-3x.png): with "Color tropes to show pausal
// power" on, a doubled telisha's stress copy takes the pausal colour and the positional copy stays grey.
describe('doubled telisha under pausal colours (b8 5)', () => {
  /** The first word of the verse carrying `stress`: each accent run's "code:colour", in segment order. */
  const colorsOf = (book: string, c: number, v: number, stress: string) => {
    const words = renderVerse(db.verse(book, c, v)!.text, { book });
    const tropes = verseTropes(words, false);
    const i = words.findIndex((w) => w.accents.includes(stress));
    expect(i).toBeGreaterThanOrEqual(0);
    const m = markColors({ segments: words[i].segments, accents: words[i].accents, trope: tropes[i], last: i === words.length - 1 },
      { tehillim: false, pausal: true });
    return words[i].segments.flatMap((s, si) => (s.runs ?? []).flatMap((r, ri) => (r.acc ? [`${r.acc}:${m.of(si, ri)}`] : [])));
  };
  it('Gen 2:7 vayyitzer (24/04): the stressed copy GREEN, the positional grey', () => {
    expect(colorsOf('gen', 2, 7, '24')).toEqual(['24:green', '04:grey']);
  });
  it("Gen 1:30 ha'aretz (14/44): the stressed copy ORANGE, the positional grey", () => {
    expect(colorsOf('gen', 1, 30, '44')).toEqual(['14:grey', '44:orange']);
  });
});
