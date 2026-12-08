// tt-u0s: the tutor's coloured words (src/ui/tutor/sanitize.ts, the TGBTfT runs of 16 lesson pages) register with the
// selectable word, as the reader's (scripts/m6-colors-e2e.ts C). Chromium (Playwright's cached headless shell).
// Usage: start a dev server on a free port (never the user's 5199), e.g.
//   nice -19 npx vite --port 5186 --strictPort --host 127.0.0.1 &
//   nice -19 npx tsx scripts/tutor-ink-e2e.ts [baseUrl] [--scale=N] [--break=register|ink]
// The 16 pages are sanitised by the app's own modules and their layered words (45) set in a test pane with the app's CSS,
// each word's font size times --scale (default 3, so a vowel off by 0.05em is 2px+). Checks:
//  R. rects: each ink layer's cluster spans against the word's (.tt-tx) spans, x and width (gate 0.05px);
//  I. ink: every layer forced black against the word itself in black (its layers hidden), per word: a pixel differs when
//     no pixel of the other within 1px is within 96 in every channel; a word fails with more than 4 such pixels.
// --break shifts a layer (register: the letters layer 1.5px; ink: the marks layer 0.04em) to see the gates go red.
import { chromium } from 'playwright-core';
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
const args = process.argv.slice(2);
const base = args[0] && !args[0].startsWith('--') ? args[0] : 'http://127.0.0.1:5186';
const scale = Number(args.find((a) => a.startsWith('--scale='))?.slice(8) ?? 3);
const breakGate = args.find((a) => a.startsWith('--break='))?.slice(8) ?? null;
const PAGES = ['6B', '6C', '4D', '0a', '10a', '8A', '4A', '1A', '3A', '2A', '12A', '6F', '6E', '3D', '4B', '4a1'];
const RECT_TOL = 0.05, INK_DIFF = 96, INK_MAX_PX = 4;
const failures: string[] = [];
const check = (ok: boolean, what: string, detail: unknown) => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${what}: ${JSON.stringify(detail)?.slice(0, 800)}`);
  if (!ok) failures.push(what);
};

const browser = acknowledgeStyleNotices(await chromium.launch({ executablePath: findChromium() }));
try {
  const page = await browser.newPage({ viewport: { width: 1600, height: 1200 } });
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript('window.__name = (f) => f;'); // tsx's esbuild names the functions passed to evaluate
  await page.goto(`${base}/`);
  await page.waitForSelector('.toolbar', { timeout: 30000 });
  // the test pane: every layered word of the 16 pages, one per row, at scale times its own size
  const n = await page.evaluate(async ({ pages, scale }) => {
    const imp = (u: string) => import(/* @vite-ignore */ u); // the app's own modules, from the dev server
    const { sanitizeTutorialHtml } = await imp('/src/ui/tutor/sanitize.ts');
    const { fillPlaceholders } = await imp('/src/core/tutor/page.ts');
    const { loadPage } = await imp('/src/ui/tutor/data.ts');
    const pane = document.createElement('div');
    pane.id = 'ink-test';
    pane.className = 'tt-page-body';
    pane.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#fff;overflow:auto;padding:8px;';
    document.body.appendChild(pane);
    let n = 0;
    for (const p of pages) {
      const raw = await loadPage(p);
      const html = sanitizeTutorialHtml(fillPlaceholders(raw, { name: (x: string) => x, hebChars: () => null }));
      const d = document.createElement('div');
      d.innerHTML = html;
      for (const w of Array.from(d.querySelectorAll('.tt-layered')) as HTMLElement[]) {
        const row = document.createElement('div');
        row.style.cssText = 'padding:6px 0;';
        row.dataset.page = p;
        const fs = parseFloat(getComputedStyle(document.body).fontSize);
        const pt = /font-size:\s*([\d.]+)pt/.exec(w.getAttribute('style') ?? '');
        w.style.fontSize = `${(pt ? Number(pt[1]) * 4 / 3 : fs) * scale}px`;
        row.appendChild(w);
        pane.appendChild(row);
        n++;
      }
    }
    return n;
  }, { pages: PAGES, scale });
  await page.evaluate(() => document.fonts.ready);
  if (breakGate === 'register') await page.addStyleTag({ content: '.tt-layered .tt-ink:nth-of-type(2) { transform: translateX(1.5px); }' });
  if (breakGate === 'ink') await page.addStyleTag({ content: '.tt-layered .tt-ink:last-child { transform: translateX(0.04em); }' });
  check(n === 45, 'the 45 layered words of the 16 pages are set (positive control)', n);
  // the faces the word and its layers are actually set in (first family of each), loaded
  const fonts = await page.evaluate(() => ['> .tt-tx', '> .tt-ink:nth-child(2)', '> .tt-ink:nth-child(3)'].map((s) => {
    const fam = getComputedStyle(document.querySelector(`#ink-test .tt-layered ${s}`)!).fontFamily.split(',')[0].trim();
    return [fam, document.fonts.check(`20px ${fam}`)] as const;
  }));
  check(fonts.every(([, ok]) => ok) && fonts[1][0] !== fonts[0][0], 'the word\'s face and the ink fonts it is layered in are loaded', fonts);

  // R. rects
  const rects = await page.evaluate(() => {
    const out: { word: string; layer: string; dx: number; dw: number }[] = [];
    for (const w of Array.from(document.querySelectorAll('#ink-test .tt-layered'))) {
      const box = (s: Element) => s.getBoundingClientRect();
      const tx = Array.from(w.querySelector(':scope > .tt-tx')!.children).map(box);
      for (const l of Array.from(w.querySelectorAll(':scope > .tt-ink'))) {
        const ls = Array.from(l.children).map(box);
        let dx = 0, dw = 0;
        ls.forEach((r, i) => { if (tx[i]) { dx = Math.max(dx, Math.abs(r.left - tx[i].left)); dw = Math.max(dw, Math.abs(r.width - tx[i].width)); } });
        if (ls.length !== tx.length) dx = dw = 999;
        out.push({ word: w.querySelector('.tt-tx')!.textContent!, layer: l.className, dx, dw });
      }
    }
    return out;
  });
  const worstR = Math.max(...rects.map((r) => Math.max(r.dx, r.dw)));
  const offR = rects.filter((r) => Math.max(r.dx, r.dw) > RECT_TOL);
  check(rects.length >= 90 && offR.length === 0, `R: every ink layer's cluster spans on the word's (x and width within ${RECT_TOL}px, text ${scale}x)`,
    { layers: rects.length, worst: +worstR.toFixed(3), off: offR.length, words: [...new Set(offR.map((r) => r.word))].slice(0, 12) });

  // I. ink, word by word (each word scrolled into view and screenshot by its box)
  const MONO = '#ink-test .tt-layered .tt-ink, #ink-test .tt-layered .tt-ink span:not([style*="transparent"]) { color: #000 !important; }';
  const FLAT = '#ink-test .tt-layered .tt-ink { display: none !important; } #ink-test .tt-layered .tt-tx, #ink-test .tt-layered .tt-tx * { color: #000 !important; }';
  const words = page.locator('#ink-test .tt-layered');
  const ink: { word: string; page: string; px: number }[] = [];
  for (let i = 0; i < n; i++) {
    const w = words.nth(i);
    await w.scrollIntoViewIfNeeded();
    const shot = async (css: string) => {
      const tag = await page.addStyleTag({ content: css });
      const png = await w.screenshot();
      await tag.evaluate((t) => (t as Element).remove());
      return png.toString('base64');
    };
    const a = await shot(MONO), b = await shot(FLAT);
    const px = await page.evaluate(async ({ a, b, lim }) => {
      const load = async (s: string) => {
        const img = new Image(); img.src = `data:image/png;base64,${s}`; await img.decode();
        const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
        const g = c.getContext('2d')!; g.drawImage(img, 0, 0);
        return { d: g.getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height };
      };
      const A = await load(a), B = await load(b);
      if (A.w !== B.w || A.h !== B.h) return 9999;
      const d = (P: typeof A, Q: typeof A, i: number, j: number) =>
        Math.max(Math.abs(P.d[i] - Q.d[j]), Math.abs(P.d[i + 1] - Q.d[j + 1]), Math.abs(P.d[i + 2] - Q.d[j + 2]));
      const near = (P: typeof A, Q: typeof A, x: number, y: number) => {
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx, yy = y + dy;
          if (xx >= 0 && yy >= 0 && xx < A.w && yy < A.h && d(P, Q, 4 * (y * A.w + x), 4 * (yy * A.w + xx)) <= lim) return true;
        }
        return false;
      };
      let n = 0;
      for (let y = 0; y < A.h; y++) for (let x = 0; x < A.w; x++) if (!near(A, B, x, y) || !near(B, A, x, y)) n++;
      return n;
    }, { a, b, lim: INK_DIFF });
    ink.push({ word: await w.locator('.tt-tx').textContent() ?? '', page: await w.evaluate((e) => (e.parentElement as HTMLElement).dataset.page!), px });
  }
  const worstI = Math.max(...ink.map((r) => r.px));
  const offI = ink.filter((r) => r.px > INK_MAX_PX);
  check(offI.length === 0, `I: each word's ink, layers forced black, is the word's own (at most ${INK_MAX_PX} px differ, text ${scale}x)`,
    { words: ink.length, worst: worstI, off: offI.length, list: offI.slice(0, 15).map((r) => `${r.page} ${r.word} ${r.px}`) });
  check(errors.length === 0, 'no page errors', errors.slice(0, 3));
} finally {
  await browser.close();
}
console.log(failures.length ? `\n${failures.length} FAILED` : '\nALL PASS');
process.exit(failures.length ? 1 : 0);
