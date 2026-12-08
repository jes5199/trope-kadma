// tt-ri6s.16 (owner request: "in classic view, our about pane overflows but doesn't allow scrolling"): the workalike's
// dialogs on a phone, in Playwright's cached headless Chromium. Usage: start a dev server on a free port (never 5199), e.g.
//   nice -19 npx vite --port 5194 --strictPort --host 127.0.0.1 &
//   nice -19 npx tsx scripts/legacy-dialogs-e2e.ts [baseUrl] [--shots=<dir>]
// Phone (390 x 844, isMobile, hasTouch; the page panned first): each dialog (About, Select reading, Calendar, Recent, Tutor, Print, Export,
// Manage sections, Help) lies inside the viewport, and a finger drag (CDP Input.dispatchTouchEvent)
// moves its overflowing content: scrollHeight > clientHeight and scrollTop changes (a dialog wider than the screen pans). Controls first: the screen is 390
// wide, and the page is wider (the bug: .app min-width 960 grows the layout viewport fixed overlays fill). Desktop (1600 x 1200 and 1024 x 720, the e2e sizes): the small-screen query does not match and
// About / Select reading keep max-height none (so desktop shots are unchanged; --shots writes them for a byte compare).
// Exits non-zero on any failure.
import { chromium, type CDPSession, type Page } from 'playwright-core';
import { acknowledgeStyleNotices } from './lib/e2e-prefs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

function findChromium(): string {
  const root = path.join(os.homedir(), '.cache/ms-playwright');
  for (const [dir, rel] of [['chromium_headless_shell-1243', 'chrome-headless-shell'], ['chromium-1243', 'chrome']]) {
    const base = path.join(root, dir);
    if (!fs.existsSync(base)) continue;
    for (const sub of fs.readdirSync(base)) {
      const exe = path.join(base, sub, rel);
      if (fs.existsSync(exe)) return exe;
    }
  }
  throw new Error(`no cached Chromium under ${root}`);
}

const base = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'http://127.0.0.1:5194';
const shotDir = process.argv.find((a) => a.startsWith('--shots='))?.slice(8);
if (shotDir) fs.mkdirSync(shotDir, { recursive: true });
/** The query in src/ui/styles.css (tt-ri6s.16). */
const SMALL = '(max-width: 700px), (max-height: 500px) and (pointer: coarse)';
const READING = `#${encodeURIComponent("B'reisheet")}/0/KOHEN`;
const failures: string[] = [];
const check = (ok: boolean, what: string, detail: unknown) => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${what}: ${JSON.stringify(detail)}`);
  if (!ok) failures.push(what);
};
async function section(name: string, f: () => Promise<void>) {
  try { await f(); } catch (e) { check(false, `${name} (threw)`, (e as Error).message.split('\n')[0]); }
}

/** Click through the DOM (a phone-width toolbar may put the button off screen; the dialog is what is under test). */
const domClick = (page: Page, sel: string) => page.$eval(sel, (e) => (e as HTMLElement).click());

interface Dlg { name: string; sel: string; open(page: Page): Promise<void> }
const DIALOGS: Dlg[] = [
  { name: 'About', sel: '.tt-about', open: async (p) => { await domClick(p, '.toolbar .tb.help'); await domClick(p, '.help-about'); } },
  { name: 'Select reading', sel: '.sr', open: (p) => p.$$eval('.toolbar button.tb', (bs) => (bs.find((b) => b.textContent === 'Readings') as HTMLElement).click()) },
  { name: 'Calendar', sel: '.cal', open: async (p) => {
    await p.$$eval('.toolbar button.tb', (bs) => (bs.find((b) => b.textContent === 'Readings') as HTMLElement).click());
    await p.waitForSelector('.sr');
    await p.$$eval('.sr-btn', (bs) => (bs.find((b) => /Calendar/.test(b.textContent ?? '')) as HTMLElement).click());
  } },
  { name: 'Recent', sel: '.rc:not(.ex)', open: (p) => domClick(p, '.toolbar .tb.recent') },
  { name: 'Tutor', sel: '.tt-dialog', open: (p) => p.$$eval('.toolbar button.tb', (bs) => (bs.find((b) => /Tutor/.test(b.textContent ?? '')) as HTMLElement).click()) },
  { name: 'Print', sel: '.pr', open: (p) => domClick(p, '.toolbar .tb.print') },
  { name: 'Export', sel: '.rc.ex', open: (p) => domClick(p, '.toolbar .tb.export') },
  { name: 'Manage sections', sel: '.ms', open: (p) => domClick(p, '.tabs .tab:nth-child(1) input') },
  { name: 'Help', sel: '.hv', open: async (p) => {
    await domClick(p, '.toolbar .tb.help');
    await p.$$eval('.help-menu .play-menu-item', (bs) => (bs.find((b) => /Help for this window/.test(b.textContent ?? '')) as HTMLElement).click());
  } },
];

async function fresh(page: Page) {
  await page.goto(`${base}/?today=2026-12-04&norecent${READING}`, { timeout: 120000 });
  await page.waitForSelector('.hebrew .w', { timeout: 120000 });
}

/** The dialog's box against the visual viewport (the part of the page on screen; getBoundingClientRect is in the layout
 *  viewport, which on a phone is wider than the screen here: .app's min-width), and its innermost overflowing scroller,
 *  with a point on it in visual-viewport coordinates (Input.dispatchTouchEvent's). */
const measure = (page: Page, sel: string) => page.$eval(sel, (d) => {
  const vv = window.visualViewport!;
  const b = d.getBoundingClientRect();
  const r = { left: b.left - vv.offsetLeft, top: b.top - vv.offsetTop, right: b.right - vv.offsetLeft, bottom: b.bottom - vv.offsetTop };
  const vw = vv.width, vh = vv.height;
  const scrollers = [d, ...d.querySelectorAll('*')].filter((e) => {
    const cs = getComputedStyle(e);
    return /auto|scroll/.test(cs.overflowY) && e.scrollHeight > e.clientHeight + 1 && e.clientHeight > 0;
  });
  // the innermost visible overflowing scroller (the gesture lands on it and chains outward)
  const inner = scrollers.filter((e) => !scrollers.some((o) => o !== e && e.contains(o))).at(-1) ?? null;
  let target = null;
  if (inner) {
    const ib = inner.getBoundingClientRect();
    const ir = { left: ib.left - vv.offsetLeft, top: ib.top - vv.offsetTop, right: ib.right - vv.offsetLeft, bottom: ib.bottom - vv.offsetTop };
    const x0 = Math.max(ir.left, r.left, 0), x1 = Math.min(ir.right, r.right, vw);
    const y0 = Math.max(ir.top, r.top, 0), y1 = Math.min(ir.bottom, r.bottom, vh);
    target = { x: Math.round((x0 + x1) / 2), y: Math.round((y0 + y1) / 2), cls: inner.className, sh: inner.scrollHeight, ch: inner.clientHeight };
    inner.setAttribute('data-e2e-scroller', '');
  }
  return { rect: { l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom) }, vw: Math.round(vw), vh: Math.round(vh),
    vv: { x: Math.round(vv.offsetLeft), y: Math.round(vv.offsetTop), scale: vv.scale, page: [Math.round(vv.pageLeft), Math.round(vv.pageTop)] }, target,
    hOverflow: d.scrollWidth > d.clientWidth + 1, sw: d.scrollWidth, cw: d.clientWidth,
    mid: { x: Math.round((Math.max(r.left, 0) + Math.min(r.right, vw)) / 2), y: Math.round((Math.max(r.top, 0) + Math.min(r.bottom, vh)) / 2) } };
});

/** The scroll offsets summed over the dialog and its descendants (a drag moves the inner scroller or, chained, the dialog). */
const offsets = (page: Page, sel: string) => page.$eval(sel, (d) => [d, ...d.querySelectorAll('*')]
  .reduce((a, e) => ({ top: a.top + e.scrollTop, left: a.left + e.scrollLeft }), { top: 0, left: 0 }));

/** A finger drag (touchStart, six touchMoves, touchEnd) from x0,y0 by dx,dy, in visual-viewport CSS px. (CDP's touch
 *  synthesizeScrollGesture moved nothing in this headless shell, even where this drag and a wheel did.) */
async function drag(cdp: CDPSession, page: Page, x0: number, y0: number, dx: number, dy: number) {
  for (let i = 0; i <= 6; i++) {
    await cdp.send('Input.dispatchTouchEvent', { type: i ? 'touchMove' : 'touchStart', touchPoints: [{ x: x0 + dx * i / 6, y: y0 + dy * i / 6 }] });
    await page.waitForTimeout(30);
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(400);
}

const browser = acknowledgeStyleNotices(await chromium.launch({ executablePath: findChromium() }));
try {
  // ---- phone
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const cdp = await ctx.newCDPSession(page);
  await fresh(page);
  await section('phone viewport (control)', async () => {
    const v = await page.evaluate((q) => ({ w: document.documentElement.clientWidth, h: document.documentElement.clientHeight, small: matchMedia(q).matches,
      doc: document.documentElement.scrollWidth, inner: innerWidth, vv: visualViewport!.width }), SMALL);
    check(v.w === 390 && v.vv === 390 && v.small, 'phone: the screen is 390 wide and the small-screen query matches', v);
    // the bug's condition: the page is wider than the screen, so a fixed overlay's layout viewport is too (innerWidth)
    check(v.doc > 390 && v.inner > 390, 'phone: the page and the layout viewport are wider than the screen (the condition of the bug)', v);
  });
  for (const d of DIALOGS) {
    await section(`phone ${d.name}`, async () => {
      await fresh(page);
      // a reader who has panned the wide page sideways (a drag on the toolbar): the dialog must still come up on screen
      await drag(cdp, page, 350, 25, -300, 0);
      const panned = await page.evaluate(() => Math.round(visualViewport!.offsetLeft));
      check(panned > 100, `phone ${d.name}: the page was panned before opening (control)`, panned);
      await d.open(page);
      await page.waitForSelector(d.sel, { timeout: 30000 });
      await page.waitForTimeout(300);
      if (shotDir && d.name === 'About') await page.screenshot({ path: path.join(shotDir, 'phone-about.png') });
      if (shotDir && d.name === 'Select reading') await page.screenshot({ path: path.join(shotDir, 'phone-select-reading.png') });
      const m = await measure(page, d.sel);
      const inside = m.rect.l >= 0 && m.rect.t >= 0 && m.rect.r <= m.vw && m.rect.b <= m.vh;
      check(inside, `phone ${d.name}: the dialog lies inside the ${m.vw}x${m.vh} visible viewport`, m);
      if (m.target) {
        check(m.target.sh > m.target.ch, `phone ${d.name}: scrollHeight > clientHeight (${m.target.cls})`, m.target);
        const a = await offsets(page, d.sel);
        await drag(cdp, page, m.target.x, m.target.y, 0, -180);
        const b = await offsets(page, d.sel);
        check(b.top > a.top, `phone ${d.name}: a finger drag up at ${m.target.x},${m.target.y} scrolls its content`, { a, b });
      }
      if (m.hOverflow) {
        const a = await offsets(page, d.sel);
        await drag(cdp, page, m.mid.x, m.mid.y, -180, 0);
        const b = await offsets(page, d.sel);
        check(b.left > a.left, `phone ${d.name}: wider than the screen (${m.sw} > ${m.cw}); a finger drag left pans it`, { a, b });
      }
      if (!m.target && !m.hOverflow) check(true, `phone ${d.name}: all its content is visible (nothing to scroll)`, { sw: m.sw, cw: m.cw });
    });
  }
  check(errors.length === 0, 'phone: no page errors', errors);
  await ctx.close();

  // ---- desktop: the query does not match; About and Select reading keep their desktop box
  for (const [w, h] of [[1600, 1200], [1024, 720]] as const) {
    await section(`desktop ${w}x${h}`, async () => {
      const p = await browser.newPage({ viewport: { width: w, height: h } });
      await fresh(p);
      check(!(await p.evaluate((q) => matchMedia(q).matches, SMALL)), `desktop ${w}x${h}: the small-screen query does not match`, w);
      for (const d of DIALOGS.slice(0, 2)) {
        await fresh(p);
        await d.open(p);
        await p.waitForSelector(d.sel, { timeout: 30000 });
        await p.waitForTimeout(300);
        const cs = await p.$eval(d.sel, (e) => { const s = getComputedStyle(e); return { maxHeight: s.maxHeight, overflow: s.overflow }; });
        check(cs.maxHeight === 'none' && cs.overflow === 'visible', `desktop ${w}x${h} ${d.name}: no small-screen clamp`, cs);
        if (shotDir) await p.screenshot({ path: path.join(shotDir, `desktop-${w}-${d.name === 'About' ? 'about' : 'select-reading'}.png`) });
      }
      await p.close();
    });
  }
} finally {
  await browser.close();
}
console.log(failures.length ? `FAILED ${failures.length}: ${failures.join('; ')}` : 'ALL PASS');
process.exit(failures.length ? 1 : 0);
