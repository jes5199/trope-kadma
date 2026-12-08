// tt-5ny: the English pane in the flow layouts (haftarot, Eichah/Ruth, Torah with "Preserve Torah text line
// formatting" off). Evidence: shots/5ny (reference msg 50735), docs/OBSERVED.md "tt-5ny".
import { renderVerse } from '../../src/core/notation/render';
import { parseReadings } from '../../src/core/readings';
import { letterCount, versePhrases } from '../../src/core/tropes/colors';
import { englishLabel, englishRows, paragraphMargins, verseTropes, visualLines } from '../../src/ui/layout';
import { readData } from '../helpers/data';

const db = parseReadings(readData('readings.jsonl'));

describe('visualLines: the browser-wrapped lines from the word tops', () => {
  it('groups words by top, a new line when a word sits lower by more than half its height', () => {
    const w = (top: number, id: number) => ({ top, height: 40, id });
    const ls = visualLines([w(0, 0), w(1, 1), w(-1, 2), w(62, 3), w(63, 4), w(124, 5)]);
    expect(ls.map((l) => l.words.map((x) => x.id))).toEqual([[0, 1, 2], [3, 4], [5]]);
    expect(ls.map((l) => l.top)).toEqual([0, 62, 124]);
    expect(visualLines([])).toEqual([]);
  });
});

describe('paragraphMargins: each paragraph level with its line, after the one before', () => {
  it('a gap to the line top; none when the paragraph before still runs there (it follows)', () => {
    // lines every 62px; paragraphs 60, 80 (overflows its line), 40 high; the column starts at 0
    expect(paragraphMargins([0, 62, 124], [60, 80, 40])).toEqual([0, 2, 0]);
    expect(paragraphMargins([10, 62], [20, 20], 4)).toEqual([6, 32]);
    expect(paragraphMargins([], [])).toEqual([]);
  });
});

/** The Hebrew lines of shots/5ny/c2 (Gen 1:1–1:8, Preserve unticked), as the original wrapped them: the words per
 *  line, and the English paragraph beside each line, as printed. */
const C2_LINES = [11, 11, 11, 10, 13, 11, 10];
const C2_PARAS = [
  '(1)1: In the beginning God created the heavens and the earth. 2: Now the earth was formless and empty.',
  'Darkness was on the surface of the deep. God\'s Spirit was hovering over the surface of the waters. 3: God said, "Let there be light,"',
  'and there was light. 4: God saw the light that it was good. God divided the light from the darkness.',
  '5: God called the light Day, and the darkness He called Night. There was evening and there was morning, one day.',
  '6: God said, "Let there be an expanse in the midst of the waters, and let it divide the waters from the waters."',
  '7: God made the expanse, and divided the waters which were under the expanse from the waters which were above the expanse,',
  'and it was so. 8: God called the expanse sky. There was evening and there was morning, a second day.',
];

describe('the flow layout English: one paragraph per wrapped Hebrew line (shots/5ny/c2)', () => {
  it('Gen 1:1–1:8: the paragraphs hold the phrases that begin on each line', () => {
    const vs = Array.from({ length: 8 }, (_, i) => {
      const r = db.verse('gen', 1, i + 1)!;
      const words = renderVerse(r.text, { book: 'gen' });
      const tropes = verseTropes(words, false);
      return { chapter: 1, verse: i + 1, words, ph: versePhrases(words.map((w, j) => ({ letters: letterCount(w.hebrew), trope: tropes[j] })), r.xlat, false) };
    });
    // the words in reading order (those with letters: a paragraph marker or a lone paseq is not a word of a line)
    const all = vs.flatMap((v, vi) => v.words.map((w, wi) => ({ verse: vi, word: wi, n: letterCount(w.hebrew) })).filter((x) => x.n > 0));
    const lines: { verse: number; word: number }[][] = [];
    let at = 0;
    for (const n of C2_LINES) { lines.push(all.slice(at, at + n)); at += n; }
    lines.push(all.slice(at)); // line 8 (יום שני): no phrase begins there
    const rows = englishRows(lines, (v, w) => vs[v].ph.ofWord[w]);
    const text = rows.map((row) => row.map(({ verse, phrase }) =>
      `${phrase === 0 ? `${englishLabel(vs[verse], verse === 0)} ` : ''}${vs[verse].ph.chunks[phrase].join(' ')}`).join(' '));
    expect(text).toEqual([...C2_PARAS, '']);
  });
});
