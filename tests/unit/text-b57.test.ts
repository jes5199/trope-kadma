// @vitest-environment happy-dom
// Reference b57 item 3 (tt-handoff/shots/b57/3-deu34-common-colours-full-{g,f,e,d,c,b,a}.png; SHA256SUMS verified): Simchat
// Torah "Ashkenazim and some Sephardim", every tab ticked, Common Melody, pausal colours on (3-seepanel-ticked.png),
// the text pane scrolled from 34:5 (g) to 34:12 and on (a). Shot a: 34:12 ends "לְעֵינֵי כׇּל־יִשְׂרָאֵל׃" (selected), then
//   - the blue right-aligned "[Genesis ]" book heading (as Vaychi → … in OBSERVED batch 7: R-BOOK-HEAD, ui/books.ts);
//   - "חתן בראשית ברא" dark red, inline, NOT boxed, before Gen 1:1's verse label, then בְּרֵאשִׁית … (R-SECTION-LABEL-INLINE,
//     ui/doc.ts SECTION_LABEL: ours drew no label there before b57; the aliyah names stay the vertical box).
// Deuteronomy's end inside the reading is not the reading's end: the text runs on (as the staff, staff-b57).
// Ours: the document of Chatan HaTorah + Chatan Bereisheet Bara only (a whole reading's DOM is ~300 MB in happy-dom).
// Known difference (bead tt-8vek, docs/OBSERVED.md b57): the original writes a chapter's first verse "(1) 1:" (the chapter in
// blue, then "1:"), other verses "5:"; ours writes "1:1" and "5".
import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { parseReadings } from '../../src/core/readings';
import { parseSedrot, tabParts } from '../../src/core/catalog/sedrot';
import { DEFAULT_PREFS, type Prefs } from '../../src/ui/store';
import { ReadingView } from '../../src/ui/ReadingView';
import { docParts, docTab, readingDoc, SECTION_LABEL } from '../../src/ui/doc';
import { bookHeading } from '../../src/ui/books';
import { readData } from '../helpers/data';

const db = parseReadings(readData('readings.jsonl'));
const catalog = parseSedrot(readData('encodings/sedrot.xml'));
const r = catalog.find((x) => x.name === 'Simchat Torah')!;
const option = r.options.find((o) => o.name === 'Ashkenazim and some Sephardim')!;
const letters = (s: string | null) => (s ?? '').replace(/[^א-ת]/g, '');
const prefs: Prefs = { ...DEFAULT_PREFS, showEnglish: false, pausalColors: true, tropeColors: false };
const pick = (keys: string[]) => Object.fromEntries(tabParts(option).map((t) => [t.key, keys.includes(t.key)]));

describe('b57 3: the text pane at Deuteronomy\'s end on Simchat Torah: [Genesis ], then חתן בראשית ברא before Gen 1:1', () => {
  const parts = docParts(option, pick(['CHATANHATORAH', 'CHATANBEREISHEETBARA']), null);
  const d = readingDoc(parts, db, tabParts(option));
  it('positive control: the document is Deu 33:27–34:12, then Gen 1:1–2:3 as a new run under the book heading', () => {
    expect(d.tabs.map((t) => [t.key, t.label ?? null, t.box])).toEqual([['CHATANHATORAH', null, null], ['CHATANBEREISHEETBARA', 'חתן בראשית ברא', null]]);
    const g = docTab(d, 'CHATANBEREISHEETBARA')!;
    expect([d.rows[g.start - 1].book, d.rows[g.start - 1].chapter, d.rows[g.start - 1].verse]).toEqual(['deu', 34, 12]);
    expect([d.rows[g.start].book, d.rows[g.start].chapter, d.rows[g.start].verse]).toEqual(['gen', 1, 1]);
    expect(d.runs.map((x) => [x.tab, x.bookHead])).toEqual([['CHATANHATORAH', null], ['CHATANBEREISHEETBARA', 'gen']]);
    expect(bookHeading('gen')).toBe('[Genesis ]');
    expect(SECTION_LABEL.CHATANBEREISHEETBARA).toBe('חתן בראשית ברא');
  });
  it('drawn: 34:12\'s last word, then "[Genesis ]", then the inline unboxed label before 1:1\'s label and first word', async () => {
    const el = document.createElement('div');
    document.body.append(el);
    const part = parts.find((t) => t.key === 'CHATANHATORAH')!;
    await act(() => { render(h(ReadingView, { db, reading: r, option, part, parts, prefs, selected: null, onSelect: () => {}, sung: null }), el); });
    const g = docTab(d, 'CHATANBEREISHEETBARA')!;
    const head = el.querySelector<HTMLElement>('.book-head')!;
    expect(head.querySelector<HTMLElement>('.book')!.dataset.text).toBe('[Genesis ]');
    // the last word before the heading is 34:12's last (ישראל)
    const ws = [...el.querySelectorAll('.hebrew .w')];
    const at = ws.findIndex((w) => w.getAttribute('data-key') === `${g.start}.0`);
    const before = ws[at - 1];
    expect(before.getAttribute('data-key')!.split('.')[0]).toBe(`${g.start - 1}`);
    expect(letters(before.textContent)).toContain('כלישראל');
    expect(head.compareDocumentPosition(before) & Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy();
    expect(head.compareDocumentPosition(ws[at]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // the label: one, in Gen 1:1's first cell, before its verse label; no aliyah box anywhere
    const labels = [...el.querySelectorAll<HTMLElement>('.section-label')];
    expect(labels.map((x) => [x.dataset.label, x.closest('.cell')!.querySelector('.w')!.getAttribute('data-key')])).toEqual([['חתן בראשית ברא', `${g.start}.0`]]);
    const cell = labels[0].closest('.cell')!;
    expect([...cell.children].map((c) => c.classList[0])).toEqual(['section-label', 'vn', 'w']);
    expect(letters(ws[at].textContent)).toContain('בראשית');
    expect(el.querySelectorAll('.section-box').length).toBe(0);
    render(null, el);
    el.remove();
  });
  it('red: Chatan Bereisheet Bara opened alone (the first drawn tab) has no label; an aliyah keeps its box', () => {
    const alone = readingDoc(docParts(option, pick(['CHATANBEREISHEETBARA']), null), db, tabParts(option));
    expect(alone.tabs[0].label ?? null).toBeNull();
    const two = readingDoc(docParts(option, pick(['KOHEN', 'LEVI']), null), db, tabParts(option));
    expect(two.tabs.map((t) => [t.box, t.label ?? null])).toEqual([[null, null], ['שני', null]]);
  });
});
