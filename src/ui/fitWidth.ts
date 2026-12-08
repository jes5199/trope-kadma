// The Hebrew size of the line layout ("Preserve Torah text line formatting"), from the column width (bead tt-bt1).
//
// The original's rule, fitted to its screenshots (all 1600x1200 windows; docs/OBSERVED.md "Fit to the column width"):
// the Hebrew size depends on the column width only, not on the reading. At each column width every reading has the same
// line pitch: the full-width column (Gen 1, Esther 1, Deut 33 open) 125px; the column beside the English pane (Gen 1,
// Esther 1, Psalm 150) 84px; the Tikkun's half column 64px. Psalm 150's short lines are not enlarged, and with the
// English pane on, Esther 1:2's line is too long and wraps (בשושן on a row of its own): the size is not chosen so that
// the reading's widest line fits. The six words ברא … הארץ of Gen 1:1 take 0.497 of the column (ink), ±2% over the three
// widths (residuals +1.1%, −1.5%, −2.0%: the narrower columns a little larger, as if the column were ~50px wider).
//
// Ours: the same share of the column for the same words in our font (COLUMN_EM below), and one guard the original does
// not have: the size never makes the widest line of the tab wrap (our font's word widths are not the original's; a line
// it fits with a few px to spare could otherwise wrap in ours). The guard shrinks the size when it binds. And one
// deliberate difference: the user's "Display Hebrew font size" scales the fit (see scaled()).
//
// modelColumn / solveColumn / fitColumn are pure (unit tests feed them fake samples); ColumnFit measures copies of the
// live columns (never the live ones), called by ReadingView; anchorOf / restoreAnchor keep the reader's place.

/**
 * The column's width in em of the Hebrew font, at the original's proportion: Gen 1:1's six words ברא … הארץ are
 * 0.4967 of the column's width in the original's shots, and 13.32em of ink in Ezra SIL (canvas actualBoundingBox,
 * Chromium, the words as we render them), so the column is 13.32 / 0.4967 = 26.82em. Measured by
 * `scripts/fit-width-e2e.ts --calibrate`; for another face it would need measuring again.
 */
export const COLUMN_EM = 26.82;
/** Bounds on the fitted size (px): a very narrow or very wide pane still gets a readable, sane size. */
export const MIN_PX = 14;
export const MAX_PX = 160;
/** The fallback when the column cannot be measured (no layout, e.g. happy-dom): the line layout's old fixed size. */
export const FALLBACK_PX = 30;

/** One column measured at a trial font size: the width its lines may use, and each line's natural width (its words
 *  and the smallest gaps, unjustified). Each is linear in the size (em parts plus fixed px parts), but the widest line
 *  is not the same line at every size (verse numbers are fixed px), so the lines are kept apart. */
export type FitSample = { px: number; avail: number; need: number[] };

export type FitResult = { px: number; by: 'column' | 'widest' | 'bounds' };

/**
 * What a column's size depends on besides its width, from two samples: `avail(s) = A0 + A1·s`, where A1 (≤ 0) is the
 * padding in em that narrows the column as the size grows, and A0 is the width (read live, so a resize needs no new
 * samples); each line's `need(s) = B0 + B1·s` (verse numbers and word padding are fixed px: B0). None of it depends on
 * the column's width, so it is kept until the lines, the fonts or the columns change.
 */
export type ColumnModel = { A1: number; lines: { B0: number; B1: number }[] };

export function modelColumn(a: FitSample, b: FitSample): ColumnModel | null {
  if (!(b.px !== a.px) || a.need.length !== b.need.length || ![a.avail, b.avail, ...a.need, ...b.need].every(Number.isFinite)) return null;
  const d = b.px - a.px;
  return {
    A1: (b.avail - a.avail) / d,
    lines: a.need.map((na, i) => { const B1 = (b.need[i] - na) / d; return { B0: na - B1 * a.px, B1 }; }),
  };
}

/**
 * The size for one column: the column rule s = avail(s) / columnEm, unless a line would not fit (need(s) ≤ avail(s)
 * fails): then the largest size at which every line fits. `avail`, `px`: the column's width as read at size `px`.
 * Null when the column has no width.
 */
export function solveColumn(m: ColumnModel, avail: number, px0: number, columnEm = COLUMN_EM): FitResult | null {
  const A0 = avail - m.A1 * px0;
  if (!(A0 > 0) || columnEm - m.A1 <= 0) return null;
  let px = A0 / (columnEm - m.A1);
  let by: FitResult['by'] = 'column';
  for (const { B0, B1 } of m.lines) {
    if (B1 - m.A1 <= 0) continue;
    const fits = (A0 - B0 - SAFETY_PX) / (B1 - m.A1); // the size at which this line exactly fills the column
    if (fits < px) { px = fits; by = 'widest'; }
  }
  if (!(px >= MIN_PX)) return { px: MIN_PX, by: 'bounds' };
  if (px > MAX_PX) return { px: MAX_PX, by: 'bounds' };
  // down to a hundredth, so rounding never tips the widest line over the edge
  return { px: Math.floor(px * 100) / 100, by };
}

/** The size for one column from two samples (model, then solve at the first sample's width). */
export function fitColumn(a: FitSample, b: FitSample, columnEm = COLUMN_EM): FitResult | null {
  const m = modelColumn(a, b);
  return m && solveColumn(m, a.avail, a.px, columnEm);
}

/** Several columns drawn at one size (the Tikkun's STaM and pointed columns): the smallest of their sizes. */
export function fitColumns(results: (FitResult | null)[]): FitResult | null {
  const ok = results.filter((r): r is FitResult => r !== null);
  return ok.length ? ok.reduce((m, r) => (r.px < m.px ? r : m)) : null;
}

/**
 * The user's "Display Hebrew font size" on the fitted size (OUR DELIBERATE DIFFERENCE: the original ignores it under
 * Preserve; WCAG 1.4.4 wants the text enlargeable): 30, the default, is the fit itself; 60 doubles it. Above 30 the
 * lines may wrap; the no-wrap guard holds for the fit (at 30 and below).
 */
export function scaled(fit: number, hebrewSize: number): number {
  const s = Number.isFinite(hebrewSize) && hebrewSize > 0 ? hebrewSize / 30 : 1;
  return Math.max(MIN_PX, Math.round(fit * s * 100) / 100);
}

/** Kept free at the end of the widest line (px), against sub-pixel rounding. */
export const SAFETY_PX = 0.5;
/** Checks of the estimate at its own size (each may shrink it). */
export const VERIFY = 6;
/** A column of more lines than this (a whole reading, tt-8hr) samples its second size on its widest lines only. */
export const BIG_COLUMN = 150;
/** Those lines: at least this share of the widest line's width at the first trial size. */
export const CANDIDATE_SHARE = 0.85;
/** Trial sizes for the two samples. */
export const TRIAL_PX: readonly [number, number] = [20, 40];

/**
 * A measuring copy of a live column (the DOM side): the same classes and content, as wide as the column, out of the
 * flow and invisible (position fixed: it adds nothing to the pane's scroll height), aria-hidden. All the trial sizes are
 * set on copies, never on the live column, so the reader's scroll position is never clamped by a trial size.
 */
function copyOf(col: HTMLElement, host: HTMLElement, only?: number[], px?: number, measuring = false): HTMLElement {
  let c: HTMLElement;
  if (only) {
    // only some lines (the check): each with the English row after it, so a grid places it as the live one is placed
    c = col.cloneNode(false) as HTMLElement;
    const lines = col.querySelectorAll<HTMLElement>(':scope > .line');
    for (const i of only) {
      const l = lines[i];
      if (!l) continue;
      c.append(l.cloneNode(true));
      const next = l.nextElementSibling;
      if (next?.classList.contains('en-row')) c.append(next.cloneNode(true));
    }
  } else c = col.cloneNode(true) as HTMLElement;
  c.setAttribute('aria-hidden', 'true');
  c.classList.add('fit-copy');
  if (measuring) c.classList.add('fit-measure');
  if (px !== undefined) c.style.fontSize = `${px}px`;
  Object.assign(c.style, { position: 'fixed', left: '0px', top: '0px', visibility: 'hidden', pointerEvents: 'none', boxSizing: 'border-box',
    width: `${col.offsetWidth}px`, contain: 'layout style' });
  host.append(c);
  return c;
}

/** A copy measured at a trial size: the width a line may use, then with `.fit-measure` (styles.css: lines unjustified,
 *  not wrapping, as wide as their content) each line's width. */
export function sampleColumn(copy: HTMLElement, px: number): FitSample {
  copy.style.fontSize = `${px}px`;
  const lines = [...copy.querySelectorAll<HTMLElement>(':scope > .line')];
  const avail = lines.length ? Math.max(...lines.map((l) => l.clientWidth)) : 0;
  copy.classList.add('fit-measure');
  const need = lines.map((l) => l.getBoundingClientRect().width);
  copy.classList.remove('fit-measure');
  return { px, avail, need };
}

/**
 * A column sampled at a trial size with one layout of its lines (tt-vvg; sampleColumn lays a copy out twice, as drawn
 * and then measuring, and a whole reading's copy is thousands of lines): the width a line may use, read on a copy of
 * the first line only (a line is as wide as the column whatever it holds), then each line's natural width on a copy
 * (of all the lines, or of `only`) that is measuring from the start, so it is never laid out as drawn.
 */
export function sampleCopies(col: HTMLElement, host: HTMLElement, px: number, only?: number[]): FitSample {
  const one = copyOf(col, host, [0], px);
  let avail: number;
  try {
    const lines = [...one.querySelectorAll<HTMLElement>(':scope > .line')];
    avail = lines.length ? Math.max(...lines.map((l) => l.clientWidth)) : 0;
  } finally { one.remove(); }
  const all = copyOf(col, host, only, px, true);
  try {
    return { px, avail, need: [...all.querySelectorAll<HTMLElement>(':scope > .line')].map((l) => l.getBoundingClientRect().width) };
  } finally { all.remove(); }
}

/** The live column's line width and the size it is drawn at: read only. */
function liveWidth(col: HTMLElement): { avail: number; px: number } {
  const lines = [...col.querySelectorAll<HTMLElement>(':scope > .line')];
  return { avail: lines.length ? Math.max(...lines.map((l) => l.clientWidth)) : 0, px: parseFloat(getComputedStyle(col).fontSize) };
}

/**
 * The fit of a view's Hebrew columns (one size for all). `build()` samples copies at the two trial sizes and keeps the
 * models (on a change of lines, fonts or columns); `solve()` reads only the live widths, solves, and checks the result
 * once on copies at that size: widths are not linear everywhere (in Chromium a STaM line in the Tikkun was 740.6px at
 * 26.3px and 761.8px at 26.5px, a step), so while a line is wider than its column the size shrinks by the overflow.
 */
export class ColumnFit {
  models: (ColumnModel | null)[] = [];
  constructor(readonly cols: HTMLElement[], readonly host: HTMLElement) {}

  /** The indices of column i's lines worth checking at size px (the live width read at its own size). */
  nearEdge(i: number, live: { avail: number; px: number }, px: number): number[] {
    const m = this.models[i];
    if (!m) return [];
    const avail = live.avail + m.A1 * (px - live.px);
    const share = m.lines.map((l, j) => [(l.B0 + l.B1 * px) / avail, j] as const).sort((a, b) => b[0] - a[0]);
    return share.filter(([v], k) => k < CHECK_MIN || v > 1 - CHECK_MARGIN).map(([, j]) => j).sort((a, b) => a - b);
  }

  build(): this {
    this.models = this.cols.map((col) => {
      const a = sampleCopies(col, this.host, TRIAL_PX[0]);
      if (a.need.length <= BIG_COLUMN || (typeof window !== 'undefined' && window.__ttFitDebug?.exact)) return modelColumn(a, sampleCopies(col, this.host, TRIAL_PX[1]));
      // A whole reading (tt-8hr, hundreds of lines): the second size on a copy of only the widest lines at the first
      // (each copy lays out every line it holds). The others get a model through the origin (B0 = 0): it overstates
      // their growth by their fixed px (a verse number), far less than the CANDIDATE_SHARE they are below the widest,
      // and the check at the size found (solve) still measures the lines near the edge.
      const max = Math.max(0, ...a.need);
      // nothing laid out (no layout engine: happy-dom) is no candidate: without this every line was one, a second copy
      // of the whole reading (the unit suite's peak memory, tt-8hr)
      const top = max > 0 ? a.need.flatMap((n, i) => (n >= CANDIDATE_SHARE * max ? [i] : [])) : [];
      const b = sampleCopies(col, this.host, TRIAL_PX[1], top);
      const m = modelColumn({ px: a.px, avail: a.avail, need: top.map((i) => a.need[i]) }, b);
      if (!m) return null;
      const lines = a.need.map((n) => ({ B0: 0, B1: n / a.px }));
      top.forEach((i, k) => { lines[i] = m.lines[k]; });
      return { A1: m.A1, lines };
    });
    return this;
  }

  solve(columnEm = COLUMN_EM): FitResult | null {
    const r = fitColumns(this.cols.map((c, i) => {
      const m = this.models[i];
      if (!m) return null;
      const live = liveWidth(c);
      return Number.isFinite(live.px) ? solveColumn(m, live.avail, live.px, columnEm) : null;
    }));
    if (!r || r.by === 'bounds') return r;
    let { px, by } = r;
    // the check copies only the lines the model puts near the edge (a long reading has hundreds: Psalm 119)
    const copies = this.cols.map((c, i) => copyOf(c, this.host, this.nearEdge(i, liveWidth(c), px)));
    try {
      for (let k = 0; k < VERIFY; k++) {
        const over = Math.max(...copies.map((c) => { const s = sampleColumn(c, px); return Math.max(0, ...s.need) / Math.max(1, s.avail - SAFETY_PX); }));
        if (over <= 1) break;
        px = Math.round(Math.floor((px / over) * 100) - 1) / 100;
        by = 'widest';
      }
    } finally { copies.forEach((c) => c.remove()); }
    return px >= MIN_PX ? { px, by } : { px: MIN_PX, by: 'bounds' };
  }
}

/** Lines checked at the size found: those the model puts within CHECK_MARGIN of the edge, and at least the CHECK_MIN
 *  widest (as a share of the column). */
export const CHECK_MARGIN = 0.05;
export const CHECK_MIN = 8;

/** The reader's place: a word and its top relative to the scrolling pane, to be kept across a refit. */
export type Anchor = { el: Element; top: number };
/** The word to keep in place: the sung or selected word if it is in view, else the first word in view. */
export function anchorOf(col: HTMLElement | null, scroller: HTMLElement | null, key: string | null): Anchor | null {
  if (!col || !scroller) return null;
  const view = scroller.getBoundingClientRect();
  if (!(view.height > 0)) return null;
  const inView = (e: Element) => { const r = e.getBoundingClientRect(); return r.bottom > view.top && r.top < view.bottom; };
  const cur = key ? col.querySelector(`[data-key="${key}"]`) : null;
  let el: Element | null = cur && inView(cur) ? cur : null;
  if (!el) {
    // the first line whose bottom is below the pane's top (lines are in order: a binary search), then its first word
    const lines = [...col.querySelectorAll(':scope > .line')];
    let lo = 0, hi = lines.length;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (lines[mid].getBoundingClientRect().bottom <= view.top) lo = mid + 1; else hi = mid; }
    el = lines[lo]?.querySelector('.w') ?? null;
  }
  return el ? { el, top: el.getBoundingClientRect().top - view.top } : null;
}
/** Scrolls the pane so the anchor's word is where it was. */
export function restoreAnchor(a: Anchor | null, scroller: HTMLElement | null): void {
  if (!a || !scroller || !a.el.isConnected) return;
  const d = a.el.getBoundingClientRect().top - scroller.getBoundingClientRect().top - a.top;
  if (Math.abs(d) >= 0.5) scroller.scrollTop += d;
}
