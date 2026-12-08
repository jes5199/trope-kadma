// Tikkun with "Preserve Torah text line formatting" off (bead tt-9ab, shots/6nr/4b-tikkun-preserve-off.png): both
// columns flow across the verses as paired lines holding the same words; a line breaks where EITHER column would
// overflow. pairedWrap is the greedy wrap over the two measured columns; flowLines re-cuts the verse rows.
import { flowLines, pairedWrap, verseLines } from '../../src/ui/layout';
import { renderVerse } from '../../src/core/notation/render';
import { parseReadings } from '../../src/core/readings';
import { readData } from '../helpers/data';

describe('pairedWrap', () => {
  it('one column: greedy, the gap only between two words', () => {
    // 30 + 5 + 30 + 5 + 30 = 100 fits; the fourth word goes on
    expect(pairedWrap([{ widths: [30, 30, 30, 30, 30], gap: 5, width: 100 }])).toEqual([0, 3]);
  });
  it('a line breaks where EITHER column would overflow', () => {
    const a = { widths: [30, 30, 30, 30], gap: 5, width: 100 }; // alone: [0, 3]
    const b = { widths: [40, 40, 10, 10], gap: 5, width: 100 }; // alone: [0, 3] as well
    expect(pairedWrap([a])).toEqual([0, 3]);
    expect(pairedWrap([b])).toEqual([0, 3]);
    expect(pairedWrap([a, b])).toEqual([0, 3]);
    const c = { widths: [40, 40, 40, 10], gap: 5, width: 100 };
    expect(pairedWrap([a, c])).toEqual([0, 2]); // the left column breaks first
  });
  it('a word not drawn in one column (width 0) takes no room or gap there', () => {
    // b's second word is absent: 47 + 5 + 47 = 99 fits (with a second gap it would be 104)
    expect(pairedWrap([{ widths: [40, 10, 40], gap: 5, width: 100 }, { widths: [47, 0, 47], gap: 5, width: 100 }])).toEqual([0]);
  });
  it('a word wider than the column stays alone on its line', () => {
    expect(pairedWrap([{ widths: [150, 20, 200, 20], gap: 5, width: 100 }])).toEqual([0, 1, 2, 3]);
  });
  it('the lead (the Maftir box) takes room on the first line only', () => {
    expect(pairedWrap([{ widths: [30, 30, 30, 30, 30, 30], gap: 5, width: 100, lead: 40 }])).toEqual([0, 1, 4]);
  });
  it('no words: no lines', () => expect(pairedWrap([{ widths: [], gap: 5, width: 100 }])).toEqual([]));
});

describe('flowLines', () => {
  const db = parseReadings(readData('readings.jsonl').split('\n').filter((l) => /"book": "gen", "chapter": 1,/.test(l)).join('\n'));
  const vs = [1, 2, 3].map((v) => { const r = db.verse('gen', 1, v)!; return { chapter: 1, verse: v, words: renderVerse(r.text, { book: 'gen' }) }; });
  it('re-cuts the verse rows at the starts, across verses, keeping every word once and in order', () => {
    const rows = verseLines(vs);
    const flat = rows.flat().map((p) => p.key);
    const lines = flowLines(rows, [0, 5, 9, 20]);
    expect(lines.map((l) => l.length)).toEqual([5, 4, 11, flat.length - 20]);
    expect(lines.flat().map((p) => p.key)).toEqual(flat);
    // Gen 1:1 has 7 words: the second line holds the end of 1:1 and the start of 1:2, its label kept on the word
    expect(new Set(lines[1].map((p) => p.verse)).size).toBe(2);
    expect(lines[1].find((p) => p.verse === 1)?.vn).toBeTruthy();
  });
});
