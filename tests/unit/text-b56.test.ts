// @vitest-environment happy-dom
// Reference b56 items 3 and 7 (tt-handoff/shots/b56/3-num36-maftir-trope-colours-full.png, -scrolled.png;
// 7-exo40-maftir-trope-colours-full.png, -scrolled.png; SHA256SUMS verified): Common Melody, the Maftir tab, pausal
// colours on, the trope-group highlight off (3-/7-seepanel-ticked.png). As b55's Leviticus:
//   - "(Reading continues with an earlier verse:)" above the Maftir's first verse, right-aligned;
//   - the vertical boxed מפטיר just right of (before) the first word;
//   - the book's last verse to its last word (Num 36:13 יְרֵחוֹ׃, Exo 40:38 מַסְעֵיהֶם׃) and NOTHING after it.
// New in b56 (item 3): Num 36:11's first word וַתִּהְיֶינָה ends its scroll line (the line holds 36:10's end before it),
// and the shot draws it ALONE on its line at the line's END (the left, x 15–250, the box at 295–350, the right 1,200 px
// empty): the rest of the scroll line, where it is in the scroll. Exo 40:34 starts a scroll line: its line is full,
// from the right. R-RUN-TAIL: a run (a heading's) whose first word does not start a scroll line draws its first line
// end-aligned. Ours drew it from the right (flex start) before b56.
import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { parseReadings } from '../../src/core/readings';
import { parseSedrot, tabParts } from '../../src/core/catalog/sedrot';
import { DEFAULT_PREFS, type Prefs } from '../../src/ui/store';
import { ReadingView } from '../../src/ui/ReadingView';
import { CONTINUES_EARLIER, MAFTIR_LABEL } from '../../src/ui/layout';
import { docParts, docTab, readingDoc } from '../../src/ui/doc';
import fs from 'node:fs';
import path from 'node:path';
import { renderVerse } from '../../src/core/notation/render';
import { startsMidLine } from '../../src/ui/layout';
import { readData } from '../helpers/data';

const db = parseReadings(readData('readings.jsonl'));
const catalog = parseSedrot(readData('encodings/sedrot.xml'));
const letters = (s: string | null) => (s ?? '').replace(/[^\u05D0-\u05EA]/g, '');
const prefs: Prefs = { ...DEFAULT_PREFS, showEnglish: false, pausalColors: true, tropeColors: false };

const CASES = [
  { k: 'num36', row: 'Mattot+Masei', first: [36, 11], last: [36, 13], firstWord: 'ותהיינה', lastWord: 'ירחו', tail: true },
  { k: 'exo40', row: "P'kudei", first: [40, 34], last: [40, 38], firstWord: 'ויכס', lastWord: 'מסעיהם', tail: false },
];

for (const C of CASES) {
  describe(`b56 ${C.k === 'num36' ? 3 : 7}: the text pane at ${C.row}'s Maftir (${C.first.join(':')}–${C.last[1]})`, () => {
    const r = catalog.find((x) => x.name === C.row)!;
    const option = r.options.find((o) => o.type === 'Torah' && o.name === 'Shabbat')!;
    const ticked = Object.fromEntries(tabParts(option).map((t) => [t.key, t.key === 'SHVII' || t.key === 'MAFTIR']));
    const parts = docParts(option, ticked, null);
    const d = readingDoc(parts, db, tabParts(option));
    it('positive control: the document is Sh\'vi\'i, then the Maftir as its own run with the heading', () => {
      expect(d.tabs.map((t) => t.key)).toEqual(['SHVII', 'MAFTIR']);
      const m = docTab(d, 'MAFTIR')!;
      expect([d.rows[m.start].chapter, d.rows[m.start].verse]).toEqual(C.first);
      expect([d.rows.at(-1)!.chapter, d.rows.at(-1)!.verse]).toEqual(C.last);
      expect(d.runs.map((x) => [x.tab, x.heading])).toEqual([['SHVII', null], ['MAFTIR', CONTINUES_EARLIER]]);
      expect(m.box).toBe(MAFTIR_LABEL);
    });
    it(`drawn: the heading, the boxed מפטיר before the first word, nothing after the last; the first line ${C.tail ? 'is the scroll line\'s tail (end-aligned, one word)' : 'starts its scroll line'}`, async () => {
      const el = document.createElement('div');
      document.body.append(el);
      const part = parts.find((t) => t.key === 'MAFTIR')!;
      await act(() => { render(h(ReadingView, { db, reading: r, option, part, parts, prefs, selected: null, onSelect: () => {}, sung: null }), el); });
      const m = docTab(d, 'MAFTIR')!;
      const heads = [...el.querySelectorAll<HTMLElement>('.continues')];
      expect(heads.map((x) => [x.dataset.text, x.getAttribute('data-tab-start')])).toEqual([[CONTINUES_EARLIER, 'MAFTIR']]);
      const box = [...el.querySelectorAll<HTMLElement>('.section-box')].map((b) => [b.dataset.box, b.closest('.cell')!.querySelector('.w')!.getAttribute('data-key')]);
      expect(box).toEqual([[MAFTIR_LABEL, `${m.start}.0`]]);
      const ws = [...el.querySelectorAll('.hebrew .w')];
      const firstW = ws.find((w) => w.getAttribute('data-key') === `${m.start}.0`)!;
      expect(letters(firstW.textContent)).toContain(C.firstWord);
      const line = firstW.closest('.line')!;
      const words = [...line.querySelectorAll(".w")];
      expect(words.length === 1).toBe(C.tail);
      expect(line.classList.contains('tail')).toBe(C.tail);
      // only the run's first line can be a tail
      expect(el.querySelectorAll('.line.tail').length).toBe(C.tail ? 1 : 0);
      const lastW = ws.at(-1)!;
      expect(lastW.getAttribute('data-key')!.split('.')[0]).toBe(`${d.rows.length - 1}`);
      expect(letters(lastW.textContent)).toContain(C.lastWord);
      expect(el.querySelectorAll('.eob').length).toBe(0); // R-EOB-RULE-HIGHLIGHT: the highlight is off
      expect(lastW.closest('.line')!.nextElementSibling).toBeNull();
      render(null, el);
      el.remove();
    });
  });
}

describe('R-RUN-TAIL: startsMidLine reads the data\'s line break at the end of the verse before', () => {
  const words = (b: string, c: number, v: number) => renderVerse(db.verse(b, c, v)!.text, { book: b });
  it('Num 36:10 ends without a break (36:11 starts mid line); Exo 40:33 ends `P?` (40:34 starts a line); a book\'s first verse: no', () => {
    expect(startsMidLine(words('num', 36, 10))).toBe(true);
    expect(startsMidLine(words('exo', 40, 33))).toBe(false);
    expect(startsMidLine(null)).toBe(false);
  });
  it('the CSS draws a tail line end-aligned and unjustified', () => {
    const css = fs.readFileSync(path.resolve(__dirname, '../../src/ui/styles.css'), 'utf8');
    expect(css).toContain('.hebrew.lined .line.tail { justify-content: flex-end; }');
    expect(css).toContain('.hebrew.lined .line.tail .gap { flex-grow: 0; }');
  });
});
