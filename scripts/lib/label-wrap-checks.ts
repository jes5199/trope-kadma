// A reading's label wraps between its phrases, never inside one (src/mobile/phrases.ts R-LABEL-PHRASES), checked in a
// browser at phone widths: with the clock at Thu 10-Dec-2026 (Chanukah Day 6, Rosh Chodesh Tevet) the info page's
// "Today: Chanukah Day 6 (Rosh Chodesh)" and the Readings index's Today row lay "(Rosh Chodesh)" out on one line (the
// Range rects of its characters share one top), "Chanukah Day 6" on one line, and nothing overflows its box.
// The info page's Today chip (main.tsx R-CHIP-COLUMNS) is a row: the dot, the "Today:" label, then the name in its own
// column. Every line of the name starts at one x, right of the label's right edge (no text flows under "Today:"); the dot
// sits level with the name's first line; the group is left-aligned (R-CHIP-LEFT: the dot's left edge within LEFT_TOL px
// of the chip's content-box left edge), for the two-line name and a one-line one, and nothing passes the right inner edge.
// Used by scripts/mobile-e2e.ts.
import type { Page } from 'playwright-core';
import { READINGS_PATH } from '../../src/mobile/base';

type Check = (ok: boolean, what: string, detail: unknown) => void;
type Shot = (page: Page, name: string) => Promise<void>;

/** For each phrase, the distinct tops (rounded) of its non-space characters' rects inside the first `sel` whose text
 *  contains it, and whether that box overflows sideways. */
// (a string, not a function: tsx's __name helper does not exist in the page)
const LAYOUT_JS = `(([sel, phrases]) => {
  const el = [...document.querySelectorAll(sel)].find((e) => phrases.every((p) => (e.textContent ?? '').includes(p)));
  if (!el) return null;
  const nodes = [];
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) nodes.push(n);
  const text = nodes.map((n) => n.data).join('');
  const at = (i) => { let k = i; for (const n of nodes) { if (k < n.data.length) return [n, k]; k -= n.data.length; } throw new Error('past end'); };
  const tops = (p) => {
    const s = text.indexOf(p), out = new Set();
    for (let i = s; i < s + p.length; i++) {
      if (/\\s/.test(text[i])) continue;
      const [n, k] = at(i), r = document.createRange();
      r.setStart(n, k); r.setEnd(n, k + 1);
      out.add(Math.round(r.getBoundingClientRect().top));
    }
    return [...out];
  };
  return { text, lines: Object.fromEntries(phrases.map((p) => [p, tops(p)])), overflow: el.scrollWidth > el.clientWidth + 1,
    pageScrolls: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 };
})`;
type Layout = { text: string; lines: Record<string, number[]>; overflow: boolean; pageScrolls: boolean } | null;
const layout = (page: Page, sel: string, phrases: string[]): Promise<Layout> =>
  page.evaluate(`${LAYOUT_JS}(${JSON.stringify([sel, phrases])})`) as Promise<Layout>;

const LEFT_TOL = 2;
/** The Today chip measured from its text, so it reads any markup: the "Today:" label's glyphs (the chip's text up to the
 *  first colon) and the name's (the rest), each glyph's Range rect, clustered into lines by vertical middle. The dot is
 *  the chip's .m-info-today-dot, else (the R-CHIP-CENTRED markup) its ::before, a flex gap before the first text. */
const CHIP_JS = `(() => {
  const a = document.querySelector('#info .m-info-today');
  if (!a) return null;
  const nodes = [];
  const w = document.createTreeWalker(a, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) nodes.push(n);
  const text = nodes.map((n) => n.data).join('');
  const at = (i) => { let k = i; for (const n of nodes) { if (k < n.data.length) return [n, k]; k -= n.data.length; } throw new Error('past end'); };
  const glyph = (i) => { const [n, k] = at(i), r = document.createRange(); r.setStart(n, k); r.setEnd(n, k + 1); return r.getBoundingClientRect(); };
  const colon = text.indexOf(':');
  const tag = [], name = [];
  for (let i = 0; i < text.length; i++) if (!/\\s/.test(text[i])) (i <= colon ? tag : name).push(glyph(i));
  const lines = (rs) => {
    const out = [];
    for (const q of [...rs].sort((x, y) => (x.top + x.bottom) - (y.top + y.bottom))) {
      const m = (q.top + q.bottom) / 2, last = out[out.length - 1];
      if (last && m - last.mid <= 8) { last.left = Math.min(last.left, q.left); last.right = Math.max(last.right, q.right); }
      else out.push({ mid: m, left: q.left, right: q.right, top: q.top, bottom: q.bottom });
    }
    return out;
  };
  const tagLines = lines(tag), nameLines = lines(name);
  const cs = getComputedStyle(a), box = a.getBoundingClientRect();
  const inL = box.left + parseFloat(cs.borderLeftWidth) + parseFloat(cs.paddingLeft);
  const inR = box.right - parseFloat(cs.borderRightWidth) - parseFloat(cs.paddingRight);
  const dotEl = a.querySelector('.m-info-today-dot');
  let dotL, dotMid = null;
  if (dotEl) { const d = dotEl.getBoundingClientRect(); dotL = d.left; dotMid = (d.top + d.bottom) / 2; }
  else { const dot = getComputedStyle(a, '::before'); dotL = Math.min(...tag.map((q) => q.left)) - parseFloat(cs.columnGap || cs.gap) - parseFloat(dot.width); }
  const r1 = (x) => Math.round(x * 10) / 10;
  const textR = Math.max(...tag.concat(name).map((q) => q.right));
  return { text, tagLines: tagLines.length, tagRight: r1(Math.max(...tag.map((q) => q.right))),
    nameStarts: nameLines.map((l) => r1(l.left)), nameLines: nameLines.length,
    dotOffFirst: dotMid === null ? null : r1(dotMid - nameLines[0].mid),
    tagOffFirst: r1(tagLines[0].mid - nameLines[0].mid),
    left: r1(dotL - inL), right: r1(inR - textR),
    pageScrolls: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 };
})()`;
type Chip = { text: string; tagLines: number; tagRight: number; nameStarts: number[]; nameLines: number; dotOffFirst: number | null;
  tagOffFirst: number; left: number; right: number; pageScrolls: boolean } | null;

/** a weekday with a short one-line Today label (Shabbat itself shows no Today chip: week.ts todayStep) */
const SHORT_DAY = '2026-12-20'; // "Today: Fast of Tevet"

export async function labelWrapChecks(page: Page, base: string, check: Check, shot: Shot): Promise<void> {
  const phrases = ['(Rosh Chodesh)', 'Chanukah Day 6'];
  const one = (l: Layout) => !!l && phrases.every((p) => l.lines[p]?.length === 1) && !l.overflow && !l.pageScrolls;
  for (const width of [360, 320]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(`${base}/info?today=2026-12-10`);
    await page.waitForSelector('#info .m-info-today', { timeout: 30000 });
    await page.evaluate(() => document.fonts.ready.then(() => true));
    const chip = await layout(page, '#info .m-info-today', phrases);
    check(one(chip) && chip!.text === 'Today: Chanukah Day 6 (Rosh Chodesh)',
      `at ${width}px the info page's "Today: Chanukah Day 6 (Rosh Chodesh)" wraps between phrases: "(Rosh Chodesh)" and "Chanukah Day 6" each on one line, no overflow`, chip);
    await shot(page, `m7-today-wrap-${width}`);
    // the dot, "Today:" and the name in its own column, left-aligned as one group
    for (const [iso, lines] of [['2026-12-10', 2], [SHORT_DAY, 1]] as const) {
      if (iso !== '2026-12-10') {
        await page.goto(`${base}/info?today=${iso}`);
        await page.waitForSelector('#info .m-info-today', { timeout: 30000 });
        await page.evaluate(() => document.fonts.ready.then(() => true));
      }
      const c = await page.evaluate(CHIP_JS) as Chip;
      const n = `at ${width}px the info page's Today chip (${lines === 2 ? 'Chanukah Day 6 (Rosh Chodesh)' : 'Fast of Tevet'})`;
      check(!!c && c.nameLines === lines && c.tagLines === 1 && c.nameStarts.every((x) => Math.abs(x - c.nameStarts[0]!) <= 1)
        && c.nameStarts[0]! > c.tagRight && Math.abs(c.tagOffFirst) <= 2,
        `${n}: "Today:" on one line, every line of the name starting at one x right of it, level with its first line`, c);
      check(!!c && c.dotOffFirst !== null && Math.abs(c.dotOffFirst) <= 2,
        `${n}: the dot is level with the name's first line`, c);
      check(!!c && Math.abs(c.left) <= LEFT_TOL && c.right >= -1 && !c.pageScrolls,
        `${n}: left-aligned as one group, the dot within ${LEFT_TOL}px of the chip's inner left, nothing overflows`, c);
    }
    await page.goto(`${base}${READINGS_PATH}?today=2026-12-10`);
    await page.waitForSelector('.m-rp-item .m-rp-title', { timeout: 30000 });
    await page.evaluate(() => document.fonts.ready.then(() => true));
    const row = await layout(page, '.m-rp-item .m-rp-title', phrases);
    check(one(row) && /^Today: Chanukah Day 6 \(Rosh Chodesh\)/.test(row!.text),
      `at ${width}px the Readings index's "Today: Chanukah Day 6 (Rosh Chodesh)" row wraps between phrases, no overflow`, row);
  }
  await page.setViewportSize({ width: 390, height: 844 });
}
