// @vitest-environment happy-dom
// Reference b60 items 1-2 (tt-handoff/shots/b60/README.txt, SHA256SUMS verified): Tehillim by Chapter, Chapters 3, 44, 79, 90,
// 131, the default "Sephardic - Syrian", fresh launch per chapter, 1:1 w1 selected. tehillim/psN-plain-full.png (colours
// off) and psN-colours-full.png (pausal colours ticked, psN-seepanel.png; the same text), read off the shots:
//   - the title "Tehillim by Chapter: Tehillim Chapter N" (maroon, over a rule), the blue "[Psalms]" at the top right;
//   - the stichographic rows: each verse's first row after its label, its other rows indented by whole gaps, and the
//     wide gaps inside a row (where the data's `=` falls mid-row), every word in place, the paseq drawn "|":
//       3:1 מזמור לדוד ‖ בברחו מפני | אבשלום בנו; 3:2 two rows (רבים קמים עלי indented one gap); 3:3's first row;
//       44:1 one row; 44:2 אלהים | באזנינו שמענו ‖ אבותינו ספרו־לנו, then פעל פעלת בימיהם בימי קדם (one gap); 44:3's first;
//       79:1 four rows indented 0, 1, 3, 2 gaps (טמאו את־היכל קדשך the deepest);
//       90:1 two rows (the second with a wide gap before בדר ודר); 90:2 בטרם | הרים ילדו ‖ ותחולל ארץ ותבל, then
//       ומעולם עד־עולם ‖ אתה אל;
//       131:1 three rows indented 0, 1, 2 (יהוה | לא־גבה לבי ‖ ולא־רמו עיני; ולא־הלכתי | בגדלות ובנפלאות ממני); 131:2's first.
//   - the first word (w1) is the selected one.
// Ours matched every row at the first run (ui/layout.ts layoutLines, stichographic). Known difference (tt-8vek, b57):
// the original labels 1:1 "(N) 1:" (the chapter in blue parentheses), ours "N:1".
import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import fs from 'node:fs';
import { parseReadings } from '../../src/core/readings';
import { parseSedrot, tabParts } from '../../src/core/catalog/sedrot';
import { renderVerse } from '../../src/core/notation/render';
import { DEFAULT_PREFS, type Prefs } from '../../src/ui/store';
import { ReadingView } from '../../src/ui/ReadingView';
import { docParts } from '../../src/ui/doc';
import { bookHeading } from '../../src/ui/books';
import { layoutLines, type LaidVerse } from '../../src/ui/layout';
import { readData } from '../helpers/data';

const db = parseReadings(readData('readings.jsonl'));
const catalog = parseSedrot(readData('encodings/sedrot.xml'));
const reading = catalog.find((x) => x.name === 'Tehillim by Chapter')!;
const SHOTS = '$TT_HANDOFF/shots/b60/tehillim';
const letters = (s: string | null) => (s ?? '').replace(/[^א-ת]/g, '');

/** The shot's rows: `_` a whole gap (leading = the indent, inside = a wide gap), `|` the paseq after a word */
const ROWS: Record<number, string[]> = {
  3: ['מזמור לדוד _ בברחו מפני| אבשלום בנו', 'יהוה מה־רבו צרי', '_ רבים קמים עלי', 'רבים אמרים לנפשי'],
  44: ['למנצח| לבני־קרח משכיל', 'אלהים| באזנינו שמענו _ אבותינו ספרו־לנו', '_ פעל פעלת בימיהם בימי קדם', 'אתה| ידך גוים הורשת ותטעם'],
  79: ['מזמור לאסף', '_ אלהים באו גוים| בנחלתך', '_ _ _ טמאו את־היכל קדשך', '_ _ שמו את־ירושלם לעיים'],
  90: ['תפלה למשה איש־האלהים', '_ אדני מעון אתה היית לנו _ בדר ודר', 'בטרם| הרים ילדו _ ותחולל ארץ ותבל', '_ ומעולם עד־עולם _ אתה אל'],
  131: ['שיר המעלות לדוד', '_ יהוה| לא־גבה לבי _ ולא־רמו עיני', '_ _ ולא־הלכתי| בגדלות ובנפלאות ממני', 'אם־לא שויתי| ודוממתי נפשי'],
};

function ourRows(ch: number, n: number): string[] {
  const vs: LaidVerse[] = [];
  for (let v = 1; db.verse('psa', ch, v) && v <= 4; v++) vs.push({ chapter: ch, verse: v, words: renderVerse(db.verse('psa', ch, v)!.text, { book: 'psa' }) });
  return layoutLines(vs, true).slice(0, n).map((line) => line.map((p) => (p.segments.every((s) => s.t === 'gap') ? '_'
    : (vs[p.verse].words[p.word].hebrew ?? '').replace(/[^א-ת־]/g, '') + (p.segments.some((s) => s.t === 'paseq') ? '|' : ''))).join(' '));
}

describe('b60 1-2: the Tehillim chapters\' text pane as it opens', () => {
  it.each(Object.keys(ROWS).map(Number))('Ps %i: the rows of tehillim/psN-plain-full.png (and -colours-full.png)', (ch) => {
    expect(fs.existsSync(`${SHOTS}/ps${ch}-plain-full.png`) && fs.existsSync(`${SHOTS}/ps${ch}-colours-full.png`)).toBe(true);
    expect(ourRows(ch, ROWS[ch].length)).toEqual(ROWS[ch]);
  });
  it.each(Object.keys(ROWS).map(Number))('Ps %i: "Tehillim by Chapter: Tehillim Chapter N", "[Psalms]", w1 first', async (ch) => {
    const option = reading.options.find((o) => o.name === `Tehillim Chapter ${ch}`)!;
    const prefs: Prefs = { ...DEFAULT_PREFS, showEnglish: false };
    const parts = docParts(option, Object.fromEntries(tabParts(option).map((t, i) => [t.key, i === 0])), null);
    const el = document.createElement('div');
    document.body.append(el);
    await act(() => { render(h(ReadingView, { db, reading, option, part: parts[0], parts, prefs, selected: null, onSelect: () => {}, sung: null }), el); });
    expect(el.querySelector('h1.title')!.textContent).toBe(`Tehillim by Chapter: Tehillim Chapter ${ch}`);
    expect(el.querySelector('.book-row .book')!.textContent).toBe('[Psalms]');
    expect(bookHeading('psa')).toBe('[Psalms]');
    expect(letters(el.querySelector('.hebrew .w')!.textContent)).toBe(letters(ROWS[ch][0].split(' ')[0]));
    render(null, el);
    el.remove();
  });
  it('positive control: the rows differ without the line breaks (paragraph), and between chapters', () => {
    const vs: LaidVerse[] = [{ chapter: 79, verse: 1, words: renderVerse(db.verse('psa', 79, 1)!.text, { book: 'psa' }) }];
    expect(layoutLines(vs, false).length).toBeLessThan(4);
    expect(ourRows(79, 4)).not.toEqual(ROWS[3]);
  });
});
