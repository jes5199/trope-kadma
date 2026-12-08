// @vitest-environment happy-dom
// Reference b58 item 6 (tt-handoff/shots/b58/text/6-{esther,ruth,shir,kohelet,eichah}-colours-full.png; SHA256SUMS verified):
// Readings > "Megillot only" (the "Megillot" reading), each megillah opened in its default style, its Ch. 1 tab with 1:1
// w1 selected, pausal colours ticked. Read off the shots:
//   - the title "Megillot: <the option's name>" (Megillat Esther, Megillat Ruth, Shir HaShirim (Song of Songs), Kohelet
//     (Ecclesiastes), Eichah (Lamentations)), maroon, over a rule;
//   - the blue book heading at the top right: "[Esther]", "[Ruth]", and, by their Hebrew names (R-BOOK-HEAD-MEGILLOT,
//     ui/books.ts), "[Shir HaShirim]", "[Koheles/Ecclesiastes]", "[Eichah/Lamentations]" (ours drew "[Song of Songs]",
//     "[Ecclesiastes]", "[Lamentations]" before);
//   - the layout: Esther and Kohelet (sedrot WRAPPED="TRUE") in the data's lines, fitted to the column (a large font, 4–5
//     lines in the pane); Ruth, Shir haShirim and Eichah (WRAPPED="FALSE") as running paragraphs in the small font (12–14
//     lines). Ours: paragraphLayout (ui/layout.ts) and the fitted size (ReadingView `fit`).
//   - the first word, the selected one, is 1:1's first; Shir haShirim's text runs on into Ch. 2 (pausal-b58).
// Known difference (tt-8vek, b57): the original writes 1:1's label "(1) 1:" (the chapter in blue); ours "1:1".
import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { parseReadings } from '../../src/core/readings';
import { parseSedrot, tabParts } from '../../src/core/catalog/sedrot';
import { DEFAULT_PREFS, type Prefs } from '../../src/ui/store';
import { ReadingView } from '../../src/ui/ReadingView';
import { docParts } from '../../src/ui/doc';
import { bookHeading } from '../../src/ui/books';
import { paragraphLayout } from '../../src/ui/layout';
import { readData } from '../helpers/data';

const db = parseReadings(readData('readings.jsonl'));
const catalog = parseSedrot(readData('encodings/sedrot.xml'));
const reading = catalog.find((x) => x.name === 'Megillot')!;
const letters = (s: string | null) => (s ?? '').replace(/[^א-ת]/g, '');
const prefs: Prefs = { ...DEFAULT_PREFS, showEnglish: false, pausalColors: true, tropeColors: false };

const CASES = [
  { k: 'esther', option: 'Megillat Esther', book: 'est', title: 'Megillot: Megillat Esther', head: '[Esther]', wrapped: true, first: 'ויהי' },
  { k: 'ruth', option: 'Megillat Ruth', book: 'rut', title: 'Megillot: Megillat Ruth', head: '[Ruth]', wrapped: false, first: 'ויהי' },
  { k: 'shir', option: 'Shir HaShirim (Song of Songs)', book: 'sos', title: 'Megillot: Shir HaShirim (Song of Songs)', head: '[Shir HaShirim]', wrapped: false, first: 'שיר' },
  { k: 'kohelet', option: 'Kohelet (Ecclesiastes)', book: 'qoh', title: 'Megillot: Kohelet (Ecclesiastes)', head: '[Koheles/Ecclesiastes]', wrapped: true, first: 'דברי' },
  { k: 'eichah', option: 'Eichah (Lamentations)', book: 'lam', title: 'Megillot: Eichah (Lamentations)', head: '[Eichah/Lamentations]', wrapped: false, first: 'איכה' },
];

describe('b58 6: the megillot\'s text pane as it opens (title, book heading, layout)', () => {
  it('positive control: the five options of the "Megillot" reading, their WRAPPED flags; R-BOOK-HEAD-MEGILLOT leaves the other books alone', () => {
    expect(reading.options.map((o) => [o.name, o.wrapped])).toEqual(CASES.map((c) => [c.option, c.wrapped]));
    expect(['gen', 'num', 'isa', 'psa'].map(bookHeading)).toEqual(['[Genesis ]', '[Numbers]', '[Isaiah]', '[Psalms]']);
  });
  it.each(CASES)('$k: "$title", "$head", $first first; the line layout fitted iff WRAPPED', async (c) => {
    const option = reading.options.find((o) => o.name === c.option)!;
    expect(paragraphLayout(option)).toBe(!c.wrapped);
    const ticked = Object.fromEntries(tabParts(option).map((t, i) => [t.key, i === 0]));
    const parts = docParts(option, ticked, null);
    const el = document.createElement('div');
    document.body.append(el);
    await act(() => { render(h(ReadingView, { db, reading, option, part: parts[0], parts, prefs, selected: null, onSelect: () => {}, sung: null }), el); });
    expect(el.querySelector('h1.title')!.textContent).toBe(c.title);
    expect(el.querySelector('.book-row .book')!.textContent).toBe(c.head);
    expect(bookHeading(c.book)).toBe(c.head);
    expect(el.querySelector('article.reading')!.classList.contains('fit')).toBe(c.wrapped);
    const heb = el.querySelector('.hebrew')!;
    expect(heb.classList.contains('lined')).toBe(c.wrapped);
    expect(heb.classList.contains('para')).toBe(!c.wrapped);
    expect(letters(el.querySelector('.hebrew .w')!.textContent)).toContain(c.first);
    render(null, el);
    el.remove();
  });
});
