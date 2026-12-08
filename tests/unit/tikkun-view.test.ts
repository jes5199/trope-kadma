// @vitest-environment happy-dom
// The Tikkun view ("STaM:Left<|>Tropes:Right", M6 part 2) in ReadingView, from the review of m6-part2:
// - the line pairs are level by the grid (each column spans one row per heading or line), nothing measured per word;
// - the STaM column repeats the pointed text, so it is aria-hidden and its words are not Tab stops (a click selects);
// - alone (Torah STaM) the STaM words are the buttons and carry the pointed form for a screen reader.
import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { ReadingView, type WordInfo } from '../../src/ui/ReadingView';
import { parseSedrot, tabParts } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { loadPrefs, type Prefs } from '../../src/ui/store';
import { readData } from '../helpers/data';

const XML = `<SEDROT><READING NAME="B'reisheet"><OPTION TYPE="Torah" CYCLE="0" WRAPPED="TRUE" NAME="Shabbat" KOHEN="GEN1:1-2:3"/></READING></SEDROT>`;
const reading = parseSedrot(XML)[0];
const option = reading.options[0];
const part = tabParts(option)[0];
const db = parseReadings(readData('readings.jsonl').split('\n').filter((l) => /"book": "gen", "chapter": [12],/.test(l)).join('\n'));
const prefsOf = (o: Partial<Prefs>): Prefs => ({ ...loadPrefs({ getItem: () => null }), ...o });

function show(el: HTMLElement, prefs: Prefs, sung: string | null, selected: WordInfo | null = null, onSelect = (_w: WordInfo) => {}) {
  return act(() => {
    render(h(ReadingView, { db, reading, option, part, prefs, selected, onSelect, sung }), el);
  });
}

describe('Tikkun view', () => {
  it('positive control: Gen 1:1–2:3 is drawn in two columns of the same lines', async () => {
    const el = document.createElement('div');
    document.body.append(el);
    await show(el, prefsOf({ hebrewFont: 'stam-left' }), null);
    const cols = el.querySelectorAll('.tikkun > .hebrew');
    expect(cols.length).toBe(2);
    expect(cols[0].querySelectorAll(':scope > .line').length).toBe(cols[1].querySelectorAll(':scope > .line').length);
    expect(cols[1].querySelectorAll('.w').length).toBe(400); // Gen 1:1–2:3, maqaf compounds one word
    render(null, el);
  });

  // tt-vvg: the pairs are level by construction (styles.css .tikkun: each column a subgrid over the Tikkun's rows), so
  // nothing measures the lines' heights (it was a forced layout of every line of both columns, ~200 ms a pass on
  // B'reisheet, run 6 times on opening it). What makes it hold: each column spans exactly its own children.
  const spans = (el: HTMLElement) => [...el.querySelectorAll<HTMLElement>('.tikkun > .hebrew')].map((c) => [c.style.gridRow, `1 / span ${c.children.length}`]);
  it('each column spans one Tikkun row per heading or line (the pairs level by the grid), with or without the data\'s breaks', async () => {
    const el = document.createElement('div');
    document.body.append(el);
    const prefs = prefsOf({ hebrewFont: 'stam-left' });
    for (const p of [prefs, { ...prefs, lineBreaks: false }]) {
      await show(el, p, '1.3');
      const s = spans(el);
      expect(s.length).toBe(2);
      for (const [have, want] of s) expect(have).toBe(want);
      expect(el.querySelector('.tikkun > .hebrew')!.children.length).toBeGreaterThan(30); // positive control: lines drawn
      // nothing sets a line's height
      expect([...el.querySelectorAll<HTMLElement>('.tikkun .line, .tikkun .continues')].filter((l) => l.style.minHeight)).toEqual([]);
    }
    render(null, el);
  });

  it('a whole parashah with headings between its tabs: the spans count the headings too', async () => {
    const xml = `<SEDROT><READING NAME="B'reisheet"><OPTION TYPE="Torah" CYCLE="0" WRAPPED="TRUE" NAME="Shabbat" KOHEN="GEN1:1-1:13" LEVI="GEN1:14-2:3" MAFTIR="GEN2:1-2:3"/></READING></SEDROT>`;
    const r = parseSedrot(xml)[0], o = r.options[0];
    const el = document.createElement('div');
    document.body.append(el);
    await act(() => { render(h(ReadingView, { db, reading: r, option: o, part: tabParts(o)[0], parts: tabParts(o), prefs: prefsOf({ hebrewFont: 'stam-left' }),
      selected: null, onSelect: () => {}, sung: null }), el); });
    expect(el.querySelectorAll('.tikkun > .hebrew > .continues').length).toBeGreaterThan(0); // positive control: a heading drawn
    for (const [have, want] of spans(el)) expect(have).toBe(want);
    render(null, el);
  });

  it('tt-fnf, tt-vvg: the paired flow is measured again when a web font finishes loading, not on fonts.ready when they were loaded', async () => {
    const el = document.createElement('div');
    document.body.append(el);
    const prefs = prefsOf({ hebrewFont: 'stam-left', lineBreaks: false });
    // happy-dom has no document.fonts: a FontFaceSet stand-in that the test can fire 'loadingdone' on
    const fonts = Object.assign(new EventTarget(), { ready: Promise.resolve(), status: 'loaded' });
    Object.defineProperty(document, 'fonts', { value: fonts, configurable: true });
    try {
      window.__tikkunFlows = 0;
      await show(el, prefs, null);
      await act(() => Promise.resolve());
      const mounted = window.__tikkunFlows;
      expect(mounted).toBeGreaterThan(0);
      await act(() => { fonts.dispatchEvent(new Event('loadingdone')); });
      expect(window.__tikkunFlows).toBe(mounted + 1);
    } finally {
      render(null, el);
      delete (document as { fonts?: unknown }).fonts;
    }
  });

  it('Preserve off (tt-9ab): the columns flow as paired lines across verses, measured from the cells, not per sung word', async () => {
    const el = document.createElement('div');
    document.body.append(el);
    // happy-dom lays nothing out: give every cell 60px and each column 420px (+1) (6 words a line: 6 x 60 + 5 gaps of 0.3em = 9px = 405)
    const rect = HTMLElement.prototype.getBoundingClientRect;
    HTMLElement.prototype.getBoundingClientRect = function () {
      const r = rect.call(this);
      if (this.classList.contains('cell')) return { ...r.toJSON?.() ?? r, width: 60, height: 20 } as DOMRect;
      return this.classList.contains('hebrew') ? { ...r.toJSON?.() ?? r, width: 421 } as DOMRect : r; // 420 + the 1px slack
    };
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get() { return this.classList.contains('hebrew') ? 421 : 900; } });
    try {
      const prefs = prefsOf({ hebrewFont: 'stam-left', lineBreaks: false });
      window.__tikkunFlows = 0;
      await show(el, prefs, null);
      const [stam, trope] = [...el.querySelectorAll('.tikkun > .hebrew')];
      expect(trope.classList.contains('tik-flow')).toBe(true);
      const lineKeys = (c: Element) => [...c.querySelectorAll(':scope > .line')].map((l) => [...l.querySelectorAll('.w')].map((w) => (w as HTMLElement).dataset.key));
      const a = lineKeys(stam), b = lineKeys(trope);
      // Gen 1:1–2:3 flows as 391 word cells: 65 lines of 6, then 1
      expect(b.map((l) => l.length)).toEqual([...Array(65).fill(6), 1]);
      expect(b[0]).toEqual(['0.0', '0.1', '0.2', '0.3', '0.4', '0.5']);
      expect(b[1][0]).toBe('0.6');
      expect(b[1][1]).toBe('1.0'); // Gen 1:1's last word and 1:2's first on one line
      expect(a).toEqual(b.map((l) => l.filter((k) => a.flat().includes(k))));
      const flows = window.__tikkunFlows!;
      expect(flows).toBeGreaterThan(0);
      for (const k of ['0.0', '0.1', '1.3', '2.4']) await show(el, prefs, k);
      expect(window.__tikkunFlows).toBe(flows);
    } finally {
      HTMLElement.prototype.getBoundingClientRect = rect;
      delete (HTMLElement.prototype as unknown as Record<string, unknown>).clientWidth;
      render(null, el);
    }
  });

  it('the STaM column is aria-hidden and has no Tab stops; its words still select on click', async () => {
    const el = document.createElement('div');
    document.body.append(el);
    let picked: WordInfo | null = null;
    await show(el, prefsOf({ hebrewFont: 'stam-left' }), null, null, (w) => { picked = w; });
    const [stam, trope] = [...el.querySelectorAll('.tikkun > .hebrew')];
    expect(stam.getAttribute('aria-hidden')).toBe('true');
    expect(trope.getAttribute('aria-hidden')).toBeNull();
    const tabStops = el.querySelectorAll('[tabindex="0"]').length;
    const tropeWords = trope.querySelectorAll('.w').length;
    expect(tabStops).toBe(tropeWords);
    expect(stam.querySelectorAll('[role], [tabindex]').length).toBe(0);
    expect(stam.querySelector('.continues, .line')?.closest('[aria-hidden="true"]')).toBe(stam);
    await act(() => { (stam.querySelector('.w[data-key="0.2"]') as HTMLElement).click(); });
    expect(picked).not.toBeNull();
    expect((picked as unknown as WordInfo).key).toBe('0.2');
    render(null, el);
  });

  it('Torah STaM alone: the STaM words are buttons with the pointed word as their description', async () => {
    const el = document.createElement('div');
    document.body.append(el);
    await show(el, prefsOf({ hebrewFont: 'stam' }), null);
    const w = el.querySelector('.hebrew.stam .w[data-key="0.1"]')!;
    expect(w.getAttribute('role')).toBe('button');
    expect(w.getAttribute('tabindex')).toBe('0');
    expect(w.textContent).toBe('ברא');
    expect(w.getAttribute('aria-description')!.normalize('NFC')).toBe('בָּרָ֣א'.normalize('NFC'));
    expect(el.querySelector('[aria-hidden="true"].hebrew')).toBeNull();
    render(null, el);
  });
});
