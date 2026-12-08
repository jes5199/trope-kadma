// @vitest-environment happy-dom
// Fit to the column width (bead tt-bt1, ui/fitWidth.ts): the line layout's Hebrew size from the column width, with the
// guard that the widest line never wraps. The size computation is fed fake samples; the DOM path a fake layout (happy-dom
// has none: line widths are stubbed, scaling with the font size); measuring never touches the live column; the view's
// fit runs when the lines or columns change, never per sung or selected word; the reader keeps their place.
import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { CHECK_MIN, COLUMN_EM, ColumnFit, FALLBACK_PX, MAX_PX, MIN_PX, anchorOf, fitColumn, fitColumns, restoreAnchor, scaled, type FitSample } from '../../src/ui/fitWidth';
import { ReadingView, type WordInfo } from '../../src/ui/ReadingView';
import { parseSedrot, tabParts } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { loadPrefs, type Prefs } from '../../src/ui/store';
import { readData } from '../helpers/data';

/** A column of `width` px less `padEm` em of padding, whose widest line is `fixed` px plus `em` em. */
const col = (width: number, padEm: number, fixed: number, em: number) => (px: number): FitSample => ({ px, avail: width - padEm * px, need: [fixed + em * px, em * px / 2] });
const two = (f: (px: number) => FitSample) => [f(20), f(40)] as const;

describe('fitColumn: the size from two samples', () => {
  it('the column rule: the column holds COLUMN_EM em', () => {
    const r = fitColumn(...two(col(1500, 0, 0, 5)))!;
    expect(r.by).toBe('column');
    expect(r.px).toBeCloseTo(1500 / COLUMN_EM, 1);
  });
  it('a padding in em narrows the column as the size grows (solved, not read at one size)', () => {
    const r = fitColumn(...two(col(1500, 3.4, 0, 5)))!;
    expect(r.px).toBeCloseTo(1500 / (COLUMN_EM + 3.4), 1);
    expect(r.px * COLUMN_EM).toBeCloseTo(1500 - 3.4 * r.px, 0);
  });
  it('the guard: a line too wide at the column size sets the size, and then exactly fills the column', () => {
    const f = col(1000, 0, 40, COLUMN_EM * 1.1); // the widest line is 10% more than the column holds, plus 40px of numbers
    const r = fitColumn(...two(f))!;
    expect(r.by).toBe('widest');
    const at = f(r.px);
    expect(at.need[0]).toBeLessThanOrEqual(at.avail);
    expect(at.avail - at.need[0]).toBeLessThan(1);
    expect(r.px).toBeLessThan(1000 / COLUMN_EM);
  });
  it('the widest line is chosen per size: a line with more fixed px is widest when small, another when large', () => {
    // line 0: 300px of numbers + 10em; line 1: 14em. At 20px line 0 is wider (500 vs 280); at 100px line 1 (1300 vs 1400)
    const f = (px: number): FitSample => ({ px, avail: 1400, need: [300 + 10 * px, 14 * px] });
    const r = fitColumn(f(20), f(40), 10)!; // the column rule alone would give 140px
    expect(r.by).toBe('widest');
    expect(r.px).toBeCloseTo((1400 - 0.5) / 14, 1); // line 1 sets it, though line 0 was the widest at both trial sizes
  });
  it('control: a widest line that fits at the column size does not bind', () => {
    expect(fitColumn(...two(col(1000, 0, 40, COLUMN_EM * 0.9)))!.by).toBe('column');
  });
  it('bounds, and no size for an unmeasured column', () => {
    expect(fitColumn(...two(col(100, 0, 0, 1)))).toEqual({ px: MIN_PX, by: 'bounds' });
    expect(fitColumn(...two(col(9000, 0, 0, 1)))).toEqual({ px: MAX_PX, by: 'bounds' });
    expect(fitColumn(...two(col(0, 0, 0, 0)))).toBeNull();
    const f = col(1000, 0, 0, 1);
    expect(fitColumn(f(20), f(20))).toBeNull();
  });
  it('several columns at one size: the smallest', () => {
    expect(fitColumns([{ px: 50, by: 'column' }, null, { px: 42, by: 'widest' }])).toEqual({ px: 42, by: 'widest' });
    expect(fitColumns([null])).toBeNull();
  });
});

/** A fake layout: each `.line` is `width` px wide (less `padEm` em of its column's padding); under `.fit-measure` it is
 *  as wide as its words: `data-em` em of its column's font size (10em when unset) plus `data-px` fixed px (40 when
 *  unset), so a line's width scales with the size, as a real one does. `calls` counts the measured lines. */
function fakeLayout(width: number, padEm = 0) {
  const calls = { measured: 0 };
  const px = (l: HTMLElement) => parseFloat((l.parentElement as HTMLElement).style.fontSize);
  const measuring = (l: HTMLElement) => l.parentElement!.classList.contains('fit-measure');
  Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get(this: HTMLElement) {
    return this.classList.contains('line') && !measuring(this) ? width - padEm * px(this) : 0;
  } });
  const rect = HTMLElement.prototype.getBoundingClientRect;
  HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
    const r = rect.call(this);
    if (!this.classList.contains('line') || !measuring(this)) return r;
    calls.measured++;
    const w = Number(this.dataset.em ?? 10) * px(this) + Number(this.dataset.px ?? 40);
    return { ...r.toJSON?.(), x: 0, y: 0, left: 0, top: 0, right: w, bottom: 0, height: 0, width: w, toJSON: () => ({}) } as DOMRect;
  };
  return { calls, undo: () => { delete (HTMLElement.prototype as { clientWidth?: number }).clientWidth; HTMLElement.prototype.getBoundingClientRect = rect; } };
}
const mkCol = (ems: number[]) => {
  const c = document.createElement('div');
  c.style.fontSize = '30px';
  for (const e of ems) { const l = document.createElement('div'); l.className = 'line'; l.dataset.em = String(e); l.dataset.px = '0'; c.append(l); }
  document.body.append(c);
  return c;
};

describe('ColumnFit: the DOM measurement', () => {
  it('measures copies at the trial sizes, never the live column; one size for all columns', () => {
    const { undo } = fakeLayout(1200);
    try {
      const a = mkCol([10, 12]), b = mkCol([COLUMN_EM * 1.2]);
      const sizes: string[] = [];
      const obs = new MutationObserver(() => sizes.push(a.style.fontSize, b.style.fontSize));
      obs.observe(document.body, { attributes: true, subtree: true, attributeFilter: ['style'] });
      const one = new ColumnFit([a], document.body).build().solve()!;
      expect(one.by).toBe('column');
      expect(one.px).toBeCloseTo(1200 / COLUMN_EM, 1);
      const both = new ColumnFit([a, b], document.body).build().solve()!;
      expect(both.by).toBe('widest');
      expect(both.px).toBeCloseTo(1200 / (COLUMN_EM * 1.2), 1);
      obs.disconnect();
      expect([a.style.fontSize, b.style.fontSize]).toEqual(['30px', '30px']);
      expect(new Set(sizes)).toEqual(new Set(sizes.length ? ['30px'] : [])); // the live columns never took a trial size
      expect(document.querySelectorAll('.fit-copy').length).toBe(0); // the copies are gone
    } finally { undo(); }
  });

  it('a resize solves from the kept model: the new width, no new samples', () => {
    const fake = fakeLayout(1200);
    try {
      const a = mkCol([10, 12]);
      const fit = new ColumnFit([a], document.body).build();
      const built = fake.calls.measured;
      expect(fit.solve()!.px).toBeCloseTo(1200 / COLUMN_EM, 1);
      fake.undo();
      const f2 = fakeLayout(900); // the pane narrowed
      try {
        const before = f2.calls.measured;
        expect(fit.solve()!.px).toBeCloseTo(900 / COLUMN_EM, 1);
        expect(f2.calls.measured - before).toBe(2); // only the one check at the size found: 2 lines once
        expect(built).toBe(4); // the build: 2 lines at 2 trial sizes
      } finally { f2.undo(); }
    } finally { fake.undo(); }
  });

  it('the check at the size found copies only the lines near the edge (at least CHECK_MIN, the widest first)', () => {
    const fit = new ColumnFit([], document.body);
    // 30 lines, line j is (10 + j/2) em wide; the column 1000px; at 50px the widest (24.5em = 1225px) overflow
    fit.models = [{ A1: 0, lines: Array.from({ length: 30 }, (_, j) => ({ B0: 0, B1: 10 + j / 2 })) }];
    expect(fit.nearEdge(0, { avail: 1000, px: 30 }, 20)).toEqual([22, 23, 24, 25, 26, 27, 28, 29]); // none near: the 8 widest
    const near = fit.nearEdge(0, { avail: 1000, px: 30 }, 50); // over 0.95·1000 = 950px (19em, line 18): lines 19 on
    expect(near).toEqual(Array.from({ length: 11 }, (_, k) => 19 + k));
    expect(CHECK_MIN).toBe(8);
  });
  it('a whole reading (over BIG_COLUMN lines, tt-8hr) samples the second size on its widest lines only, and solves the same', () => {
    // 400 lines, 8..26 em, fixed parts 0..60 px; the widest line is 26em + 0px, a near one 25em + 60px
    const ems = Array.from({ length: 400 }, (_, j) => 8 + ((j * 37) % 19));
    for (const [w, label] of [[1200, 'column'], [700, 'narrow']] as const) {
      const { calls, undo } = fakeLayout(w);
      try {
        const a = mkCol(ems);
        [...a.children].forEach((l, j) => { (l as HTMLElement).dataset.px = String((j * 13) % 61); });
        (a.children[5] as HTMLElement).dataset.em = '25'; (a.children[5] as HTMLElement).dataset.px = '60';
        window.__ttFitDebug = { exact: true };
        const exact = new ColumnFit([a], document.body).build().solve()!;
        const exactCalls = calls.measured;
        window.__ttFitDebug = undefined;
        calls.measured = 0;
        const fast = new ColumnFit([a], document.body).build().solve()!;
        expect(fast, label).toEqual(exact);
        expect(calls.measured, label).toBeLessThan(exactCalls * 0.75); // 400 + the candidates (+ the check), not 800
        a.remove();
      } finally { undo(); window.__ttFitDebug = undefined; }
    }
  });
  it('a padding in em is solved from the copies (the live column is read at its own size)', () => {
    const { undo } = fakeLayout(1200, 2);
    try {
      const a = mkCol([5]);
      const r = new ColumnFit([a], document.body).build().solve()!;
      expect(r.px).toBeCloseTo(1200 / (COLUMN_EM + 2), 1);
    } finally { undo(); }
  });
});

describe('scaled: the user size on the fit (our deliberate difference)', () => {
  it('30 is the fit itself, 60 doubles it, 15 halves it, never under the floor', () => {
    expect([scaled(57.27, 30), scaled(57.27, 60), scaled(57.27, 15), scaled(20, 8), scaled(57.27, NaN)]).toEqual([57.27, 114.54, 28.64, MIN_PX, 57.27]);
  });
});

describe('anchorOf / restoreAnchor: the reader keeps their place', () => {
  it('the sung word in view is kept where it was; else the first word in view', () => {
    const scroller = document.createElement('div');
    const col = document.createElement('div');
    scroller.append(col);
    document.body.append(scroller);
    let shift = 0; // how far the text moved down (a larger size above the word)
    const rects = new Map<Element, number>();
    for (let i = 0; i < 20; i++) {
      const l = document.createElement('div'); l.className = 'line';
      const w = document.createElement('span'); w.className = 'w'; w.dataset.key = `0.${i}`;
      l.append(w); col.append(l); rects.set(l, i * 50); rects.set(w, i * 50);
    }
    const rect = HTMLElement.prototype.getBoundingClientRect;
    HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
      if (this === scroller) return { top: 0, bottom: 400, height: 400, left: 0, right: 0, width: 0 } as DOMRect;
      const t = rects.get(this);
      if (t === undefined) return rect.call(this);
      const top = t - scroller.scrollTop + shift;
      return { top, bottom: top + 40, height: 40, left: 0, right: 0, width: 0 } as DOMRect;
    };
    try {
      let st = 300;
      Object.defineProperty(scroller, 'scrollTop', { configurable: true, get: () => st, set: (v: number) => { st = v; } });
      const a = anchorOf(col, scroller, '0.9')!; // 0.9 at 450 - 300 = 150: in view
      expect((a.el as HTMLElement).dataset.key).toBe('0.9');
      shift = 120;
      restoreAnchor(a, scroller);
      expect(st).toBe(420);
      const b = anchorOf(col, scroller, '0.1')!; // 0.1 is above the pane: the first word in view instead
      expect((b.el as HTMLElement).dataset.key).toBe('0.6'); // 6*50 - 420 + 120 = 0
    } finally { HTMLElement.prototype.getBoundingClientRect = rect; scroller.remove(); }
  });
});

const XML = `<SEDROT><READING NAME="B'reisheet"><OPTION TYPE="Torah" CYCLE="0" WRAPPED="TRUE" NAME="Shabbat" KOHEN="GEN1:1-2:3"/></READING></SEDROT>`;
const reading = parseSedrot(XML)[0];
const option = reading.options[0];
const part = tabParts(option)[0];
const db = parseReadings(readData('readings.jsonl').split('\n').filter((l) => /"book": "gen", "chapter": [12],/.test(l)).join('\n'));
const prefsOf = (o: Partial<Prefs>): Prefs => ({ ...loadPrefs({ getItem: () => null }), ...o });
const show = (el: HTMLElement, prefs: Prefs, sung: string | null, selected: WordInfo | null = null) =>
  act(() => { render(h(ReadingView, { db, reading, option, part, prefs, selected, onSelect: () => {}, sung }), el); });
const size = (el: HTMLElement) => [...el.querySelectorAll<HTMLElement>('.hebrew')].map((c) => c.style.fontSize);
const passes = () => (window.__hebrewFits ?? 0) + (window.__hebrewSolves ?? 0);

describe('ReadingView: the fit', () => {
  it('runs on mount and when the lines or columns change, never when the sung or selected word moves', async () => {
    const { undo } = fakeLayout(900);
    const el = document.createElement('div');
    document.body.append(el);
    try {
      const prefs = prefsOf({});
      window.__hebrewFits = 0; window.__hebrewSolves = 0;
      await show(el, prefs, null);
      const mounted = passes();
      expect(window.__hebrewFits).toBeGreaterThan(0);
      expect(window.__hebrewSolves).toBeGreaterThan(0);
      for (const k of ['0.0', '0.1', '0.2', '1.0', '1.3', '2.4', '3.1']) await show(el, prefs, k);
      const sel = { key: '1.3' } as WordInfo;
      await show(el, prefs, null, sel);
      expect(passes() - mounted).toBe(0);
      await show(el, { ...prefs, showEnglish: true }, null, sel); // another column: it runs again
      const english = passes();
      expect(english).toBeGreaterThan(mounted);
      await show(el, { ...prefs, hebrewFont: 'stam-left' }, null, sel); // the Tikkun's two columns
      expect(passes()).toBeGreaterThan(english);
      const tik = passes();
      for (const k of ['0.0', '0.3', '2.1']) await show(el, { ...prefs, hebrewFont: 'stam-left' }, k, sel);
      await show(el, { ...prefs, hebrewFont: 'stam-left', hebrewSize: 40 }, '2.1', sel); // the user size: no new measurement
      expect(passes() - tik).toBe(0);
    } finally { undo(); render(null, el); }
  });

  it('with no layout (happy-dom) the line layout keeps its fallback size; the user size still applies in flow', async () => {
    const el = document.createElement('div');
    document.body.append(el);
    await show(el, prefsOf({ hebrewSize: 44 }), null);
    expect(size(el)).toEqual([`${FALLBACK_PX}px`]);
    await show(el, prefsOf({ hebrewSize: 44, lineBreaks: false }), null);
    expect(size(el)).toEqual(['44px']);
    render(null, el);
  });

  it('with a layout the line layout takes the fitted size scaled by the user size; the Tikkun one size for both', async () => {
    const { undo } = fakeLayout(900);
    const el = document.createElement('div');
    document.body.append(el);
    try {
      await show(el, prefsOf({}), null);
      const want = Math.floor((900 / COLUMN_EM) * 100) / 100;
      expect(size(el)).toEqual([`${want}px`]);
      expect(window.__hebrewFit).toEqual({ px: want, by: 'column' });
      expect(el.querySelector('.reading')!.classList.contains('fit')).toBe(true);
      await show(el, prefsOf({ hebrewSize: 60 }), null); // twice the default: twice the fit
      expect(size(el)).toEqual([`${scaled(want, 60)}px`]);
      await show(el, prefsOf({ hebrewFont: 'stam-left' }), null);
      expect(size(el)).toEqual([`${want}px`, `${want}px`]);
      await show(el, prefsOf({ hebrewSize: 44, stackGroups: true }), null); // stacked: no fit, the user's size
      expect(size(el)).toEqual(['44px']);
      expect(el.querySelector('.reading')!.classList.contains('fit')).toBe(false);
    } finally { undo(); render(null, el); }
  });
});
