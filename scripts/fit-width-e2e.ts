// End-to-end check of the fit to the column width (bead tt-bt1, ui/fitWidth.ts; docs/OBSERVED.md "Fit to the column
// width"), in Playwright's cached headless Chromium.
// Usage: start a dev server, e.g.
//   nice -19 npx vite --port 5184 --strictPort --host 127.0.0.1 &
//   nice -19 npx tsx scripts/fit-width-e2e.ts [baseUrl] [--shots] [--calibrate] [--break=<gate>]
// Checks, for B'reisheet Rishon (Gen 1:1–2:3) at two window widths (1600x1200, the original's shots, and 1100x900):
//  A. The size is the rule's: the column holds COLUMN_EM em, and (measured, not taken from the constant) Gen 1:1's six
//     words ברא … הארץ take the original's share of the column, |share − 0.4967| < 0.02 (ink, canvas); unless the guard
//     binds: then the widest line, unjustified, fills the column within 3px (a STaM column: within one whole-px step).
//  B. Every justified line fills its column (first and last word at the edges, within 3px), no data line wraps (each is
//     one row) and nothing overflows its column.
//  C. The size follows the width: the 1100 window's size / the 1600 window's = the ratio of their column widths (1%),
//     when the column rule sets both.
//  D. The same in the English pane's column and the Tikkun's two columns (one size for both, each pair one row).
//  E. Not refitted per sung word (window.__hebrewFits / __hebrewSolves do not move while the box steps through words).
//  F. The m6-colors registration holds at the fitted size: every ink layer's clusters sit on the selectable word's
//     (Range rects within 0.05px), and a select-all copies each word's full Unicode once (pausal colours on = off).
//  G. The user's "Display Hebrew font size" scales the fit under Preserve (44 → the fit × 44/30: our deliberate
//     difference); with Preserve off it is the size.
//  H. No resize loop: a short tab (Psalm 117), the window's height stepped 1px at a time through the height at which
//     the text pane starts to scroll (both states seen: the control); at each height the solves settle (none in 700ms).
//  I. The reader keeps their place: Psalm 119 scrolled half way, the window 1px narrower: the first word in view stays
//     where it was (within 1px; the browser's own scroll anchoring off, so this is ours).
// --calibrate: print the six words' ink width in em of Ezra SIL (canvas) and the COLUMN_EM it implies.
// --break=<gate>: size | fill | wrap | refit | register | em | gutter | anchor (one deliberate fault, to see its gate
// fail; em: the app's column em 22 instead of COLUMN_EM, gutter: no stable scrollbar gutter, anchor: no anchor).
// --shots: docs/evidence/fit-*.png, ours beside the original's shot. Exits non-zero on any failure.
import { chromium, type Browser, type Page } from 'playwright-core';
import { acknowledgeStyleNotices } from './lib/e2e-prefs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { COLUMN_EM } from '../src/ui/fitWidth';

function findExe(): string {
  const root = path.join(os.homedir(), '.cache/ms-playwright');
  for (const [dir, rel] of [['chromium_headless_shell-1243', 'chrome-headless-shell'], ['chromium-1243', 'chrome']]) {
    const base = path.join(root, dir);
    if (!fs.existsSync(base)) continue;
    for (const sub of fs.readdirSync(base)) {
      const exe = path.join(base, sub, rel);
      if (fs.existsSync(exe) && fs.statSync(exe).isFile()) return exe;
    }
  }
  throw new Error(`no cached chromium under ${root}`);
}

const args = process.argv.slice(2);
const base = args[0] && !args[0].startsWith('--') ? args[0] : 'http://127.0.0.1:5184';
const shots = args.includes('--shots');
const calibrate = args.includes('--calibrate');
const breakGate = args.find((a) => a.startsWith('--break='))?.slice(8) ?? null;
const failures: string[] = [];
const check = (ok: boolean, what: string, detail: unknown) => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${what}: ${JSON.stringify(detail)?.slice(0, 600)}`);
  if (!ok) failures.push(what);
};
/** --only=H,I: run only the sections whose name starts with one of these. */
const only = args.find((a) => a.startsWith('--only='))?.slice(7).split(',') ?? null;
async function section(name: string, f: () => Promise<void>) {
  if (only && !only.some((o) => name.startsWith(o))) return;
  try { await f(); } catch (e) { check(false, `${name} (threw)`, (e as Error).message.split('\n')[0]); }
}
const B = encodeURIComponent("B'reisheet");
const SHOTS = '$TT_HANDOFF/shots';
/** The original: Gen 1:1's six words ברא … הארץ take this share of the column (ink; m6-gen-0-default, m6-english-on,
 *  m6-gen-d1 least squares; docs/OBSERVED.md "Fit to the column width"). */
const ORIGINAL_SHARE = 0.4967;
const RESET = { tropeColors: false, pausalColors: false, stamColors: false, showEnglish: false, showMusic: true, underlineMelodies: true,
  hebrewFont: 'tropes', stackGroups: false, hebrewLeft: false, lineBreaks: true, hebrewSize: 30, xlatSize: 15, musicSpaces: 1,
  hebrewUnderMusic: false, noAutoPopup: false, groupColors: undefined };

async function open(page: Page, hash: string, prefs: Record<string, unknown> = {}) {
  await page.goto(`${base}/`);
  await page.evaluate((p) => localStorage.setItem('tt.prefs', JSON.stringify({ ...JSON.parse(localStorage.getItem('tt.prefs') ?? '{}'), ...p })), { ...RESET, ...prefs });
  await page.goto(`${base}/${hash}`);
  await page.reload();
  await page.waitForSelector('.hebrew .w', { timeout: 30000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(250);
  if (breakGate) await breakPage(page);
}

async function breakPage(page: Page) {
  const css: Record<string, string> = {
    size: '.hebrew.lined { font-size: 30px !important; }',
    fill: '.hebrew.lined .gap { flex-grow: 0 !important; }',
    wrap: '.hebrew.lined .gap { flex-basis: 2.5em !important; }',
    register: '.w.layered .ink-letters { transform: translateX(1.5px); }',
    gutter: '.page { scrollbar-gutter: auto !important; }',
  };
  if (css[breakGate!]) await page.addStyleTag({ content: css[breakGate!] });
  if (breakGate === 'refit') {
    // a fault that refits on every click: the reading's width flips by a pixel (its ResizeObserver refits)
    await page.evaluate(() => document.addEventListener('click', () => {
      const art = document.querySelector('.reading') as HTMLElement;
      art.style.marginRight = art.style.marginRight === '1px' ? '' : '1px';
    }, true));
  }
  await page.waitForTimeout(200);
}

type ColReport = { px: number; avail: number; widest: number; lines: number; rows: { li: string; rows: number }[]; unfilled: string[];
  overflow: string[]; stam: boolean };
/** Per Hebrew column: its size, the width a line may use, the widest line's natural width (measured as fitWidth does),
 *  the lines that are more than one row, the justified lines that do not reach both edges, and any overflow. */
const columns = (page: Page) => page.evaluate((): ColReport[] => [...document.querySelectorAll<HTMLElement>('.hebrew.lined')].map((col) => {
  const lines = [...col.querySelectorAll<HTMLElement>(':scope > .line')];
  const avail = Math.max(...lines.map((l) => l.clientWidth));
  col.classList.add('fit-measure');
  const widest = Math.max(...lines.map((l) => l.getBoundingClientRect().width));
  col.classList.remove('fit-measure');
  const rows: { li: string; rows: number }[] = [], unfilled: string[] = [], overflow: string[] = [];
  for (const l of lines) {
    const cells = [...l.querySelectorAll<HTMLElement>(':scope > .cell')];
    if (!cells.length) continue;
    const tops = new Set(cells.map((c) => Math.round(c.getBoundingClientRect().top)));
    if (tops.size > 1) rows.push({ li: l.dataset.li!, rows: tops.size });
    const lr = l.getBoundingClientRect();
    const cs = getComputedStyle(l);
    const inner = { left: lr.left + parseFloat(cs.paddingLeft), right: lr.right - parseFloat(cs.paddingRight) };
    const xs = cells.map((c) => c.getBoundingClientRect());
    const left = Math.min(...xs.map((r) => r.left)), right = Math.max(...xs.map((r) => r.right));
    const justified = !l.classList.contains('last') && !l.classList.contains('para-end') && !col.classList.contains('stich');
    if (justified && cells.length > 1 && (left - inner.left > 3 || inner.right - right > 3)) unfilled.push(`${l.dataset.li}:${(left - inner.left).toFixed(1)}/${(inner.right - right).toFixed(1)}`);
    if (l.scrollWidth > l.clientWidth + 1 || left < inner.left - 1 || right > inner.right + 1) overflow.push(l.dataset.li!);
  }
  return { px: parseFloat(getComputedStyle(col).fontSize), avail, widest, lines: lines.length, rows, unfilled, overflow, stam: col.classList.contains('stam') };
}));
const fitOf = (page: Page) => page.evaluate(() => (window as unknown as { __hebrewFit?: { px: number; by: string } }).__hebrewFit ?? null);

/** The six words ברא … הארץ of Gen 1:1, their ink width in em of the column's face (canvas, the text as rendered). */
const sixWordsEm = (page: Page) => page.evaluate(() => {
  const col = document.querySelector('.hebrew.lined:not(.stam)') as HTMLElement;
  const fam = getComputedStyle(col).fontFamily;
  const ctx = document.createElement('canvas').getContext('2d')!;
  ctx.font = `100px ${fam}`;
  ctx.direction = 'rtl';
  let sum = 0;
  for (let i = 1; i <= 6; i++) {
    const w = col.querySelector(`.w[data-key="0.${i}"]`)!;
    const t = (w.querySelector('.tx') ?? w).textContent!;
    const m = ctx.measureText(t);
    sum += m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
  }
  return { em: sum / 100, fam, loaded: document.fonts.check(`100px ${fam.split(',')[0]}`) };
});

async function sideBySide(browser: Browser, ours: Buffer, original: string, out: string) {
  const p = await browser.newPage({ viewport: { width: 3220, height: 1220 } });
  const o = fs.readFileSync(original).toString('base64');
  await p.setContent(`<body style="margin:0;display:flex;gap:20px;background:#888;align-items:flex-start"><div><div style="font:20px sans-serif;color:#fff">ours (chromium)</div><img src="data:image/png;base64,${ours.toString('base64')}"></div><div><div style="font:20px sans-serif;color:#fff">original: ${path.basename(original)}</div><img src="data:image/png;base64,${o}"></div></body>`);
  await p.waitForTimeout(200);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  await p.screenshot({ path: out, fullPage: true });
  await p.close();
  console.log(`wrote ${out}`);
}

/** A: the size is the rule's; B: lines fill, one row each, no overflow. Returns the column report. */
async function sizeAndLines(page: Page, label: string): Promise<ColReport[]> {
  const cols = await columns(page);
  const fit = await fitOf(page);
  const pxs = new Set(cols.map((c) => c.px));
  const c0 = cols[cols.length - 1]; // the pointed column (the Tikkun's right one)
  let ok = !!fit && pxs.size === 1 && Math.abs(c0.px - fit.px) < 0.01;
  let detail: Record<string, unknown> = { fit, pxs: [...pxs], avail: cols.map((c) => c.avail), widest: cols.map((c) => +c.widest.toFixed(1)) };
  if (fit?.by === 'column') {
    const want = Math.min(...cols.map((c) => c.avail)) / COLUMN_EM;
    ok &&= Math.abs(c0.px - want) / want < 0.01 && cols.every((c) => c.widest <= c.avail + 0.5);
    detail = { ...detail, want: +want.toFixed(2) };
  } else if (fit?.by === 'widest') {
    // a STaM column's widths step with the whole-pixel size of its 1.5em words (Chromium: a Tikkun line 740.6px at
    // 26.3px, 761.8px at 26.5px), so it can fill only to within one such step: the column / the words' px
    const tol = (c: ColReport) => (c.stam ? Math.max(3, c.avail / (1.5 * c.px)) : 3);
    ok &&= cols.some((c) => c.avail - c.widest <= tol(c)) && cols.every((c) => c.widest <= c.avail + 0.5);
    detail = { ...detail, tolerance: cols.map((c) => +tol(c).toFixed(1)) };
  } else ok = false;
  check(ok, `${label}: A. the size is the rule's (column holds ${COLUMN_EM}em, or the widest line fills it within 3px)`, detail);
  const rows = cols.flatMap((c) => c.rows), unfilled = cols.flatMap((c) => c.unfilled), overflow = cols.flatMap((c) => c.overflow);
  check(cols.every((c) => c.lines > 20) && rows.length === 0 && unfilled.length === 0 && overflow.length === 0,
    `${label}: B. every justified line fills its column, no line wraps, nothing overflows`, { lines: cols.map((c) => c.lines), rows, unfilled, overflow });
  return cols;
}

async function main() {
  // classic scrollbars (Playwright hides them by default: headless then has overlay scrollbars that take no room, and
  // the scrollbar-threshold loop of gate H could not happen at all)
  const browser = acknowledgeStyleNotices(await chromium.launch({ executablePath: findExe(), ignoreDefaultArgs: ['--hide-scrollbars'] }));
  const page = await browser.newPage({ viewport: { width: 1600, height: 1200 } });
  await page.addInitScript(() => { (globalThis as unknown as { __name: (f: unknown) => unknown }).__name = (f) => f; });
  if (breakGate === 'em') await page.addInitScript(() => { (window as unknown as { __ttFitDebug: object }).__ttFitDebug = { columnEm: 22 }; });
  if (breakGate === 'anchor') await page.addInitScript(() => { (window as unknown as { __ttFitDebug: object }).__ttFitDebug = { noAnchor: true }; });
  const shot = async (original: string, name: string) => { if (shots) await sideBySide(browser, await page.screenshot(), original, `docs/evidence/fit-${name}.png`); };

  const sizes: Record<string, { px: number; avail: number; by: string }> = {};
  for (const [w, hgt] of [[1600, 1200], [1100, 900]] as const) {
    await section(`default ${w}`, async () => {
      await page.setViewportSize({ width: w, height: hgt });
      await open(page, `#${B}/0/KOHEN`);
      const cols = await sizeAndLines(page, `Gen 1 default, ${w}px window`);
      const fit = (await fitOf(page))!;
      sizes[w] = { px: cols[0].px, avail: cols[0].avail, by: fit.by };
      const six = await sixWordsEm(page);
      const share = (six.em * cols[0].px) / cols[0].avail;
      console.log(`INFO ${w}px: size ${cols[0].px}px (${fit.by}), column ${cols[0].avail}px, widest line ${cols[0].widest.toFixed(1)}px; six words ${six.em.toFixed(3)}em = ${(share * 100).toFixed(1)}% of the column (original ${(ORIGINAL_SHARE * 100).toFixed(1)}%); face ${six.fam} loaded=${six.loaded}`);
      check(fit.by === 'column' && Math.abs(share - ORIGINAL_SHARE) < 0.02, `Gen 1 default, ${w}px window: A. the six words take the original's share of the column (|share − ${ORIGINAL_SHARE}| < 0.02)`, { share: +share.toFixed(4), em: six.em, px: cols[0].px, avail: cols[0].avail });
      if (calibrate) console.log(`CALIBRATE six words ${six.em.toFixed(4)}em → COLUMN_EM = ${(six.em / ORIGINAL_SHARE).toFixed(3)}`);
      if (w === 1600) await shot(`${SHOTS}/m6/m6-gen-0-default-a.png`, 'gen-default');
    });
  }
  await section('C. width', async () => {
    const [a, b] = [sizes[1600], sizes[1100]];
    const ok = !!a && !!b && (a.by !== 'column' || b.by !== 'column' || Math.abs(b.px / a.px - b.avail / a.avail) < 0.01);
    check(ok && !!a && b.px < a.px, 'C. the size follows the column width (1100 vs 1600 window)', { a, b, sizeRatio: b && a && +(b.px / a.px).toFixed(4), widthRatio: b && a && +(b.avail / a.avail).toFixed(4) });
  });

  await page.setViewportSize({ width: 1600, height: 1200 });
  await section('D. English', async () => {
    await open(page, `#${B}/0/KOHEN`, { showEnglish: true });
    await sizeAndLines(page, 'Gen 1 English pane');
    await shot(`${SHOTS}/m6/m6-english-on-a.png`, 'gen-english');
    await open(page, `#${B}/0/KOHEN`, { showEnglish: true, hebrewLeft: true });
    await sizeAndLines(page, 'Gen 1 English pane, Hebrew left');
  });
  await section('D. Tikkun', async () => {
    await open(page, `#${B}/0/KOHEN`, { hebrewFont: 'stam-left' });
    await sizeAndLines(page, 'Gen 1 Tikkun');
    const pairs = await page.evaluate(() => {
      const [a, b] = [...document.querySelectorAll('.tikkun > .hebrew')].map((c) => [...c.querySelectorAll<HTMLElement>(':scope > .line')]);
      return a.map((x, i) => Math.abs(x.getBoundingClientRect().top - b[i].getBoundingClientRect().top)).filter((d) => d > 0.5).length;
    });
    check(pairs === 0, 'Gen 1 Tikkun: each pair of lines level', { misaligned: pairs });
    await shot(`${SHOTS}/m6/m6-gen-d1-stam-left-tropes-right-a.png`, 'gen-tikkun');
    await open(page, `#${B}/0/KOHEN`, { hebrewFont: 'stam' });
    await sizeAndLines(page, 'Gen 1 Torah STaM');
    await shot(`${SHOTS}/m6/m6-gen-d3-torah-stam-no-vowels-a.png`, 'gen-stam');
  });
  await section('other readings', async () => {
    await open(page, '#Megillat%20Esther/0/R1', { showEnglish: true });
    const e = await columns(page);
    console.log(`INFO Esther 1 English: size ${e[0].px}px, by ${(await fitOf(page))?.by}, column ${e[0].avail}, widest ${e[0].widest.toFixed(1)}, wrapped ${JSON.stringify(e[0].rows)}`);
    await shot(`${SHOTS}/m6/m6-esther-0-default-a.png`, 'esther-english');
    await open(page, '#Megillat%20Esther/0/R1');
    await sizeAndLines(page, 'Esther 1 default');
    await shot(`${SHOTS}/m3d-esther-opening.png`, 'esther-default');
    await open(page, '#Tehillim%20by%20Chapter/149/R1', { showEnglish: true });
    const p = await columns(page);
    console.log(`INFO Psalm 150 English: size ${p[0].px}px, by ${(await fitOf(page))?.by}, column ${p[0].avail}`);
    await shot(`${SHOTS}/m6/m6-ps150-0-default-a.png`, 'ps150-english');
  });

  await section('E. no refit per word', async () => {
    await open(page, `#${B}/0/KOHEN`);
    const passes = () => page.evaluate(() => { const w = window as unknown as { __hebrewFits?: number; __hebrewSolves?: number }; return (w.__hebrewFits ?? 0) + (w.__hebrewSolves ?? 0); });
    const before = await passes();
    for (const k of ['0.0', '0.1', '0.2', '0.3', '1.0', '1.4', '2.2', '3.1']) {
      await page.click(`.hebrew .w[data-key="${k}"]`);
      await page.waitForTimeout(60);
    }
    const after = await passes();
    check(after === before, 'E. selecting word after word does not refit', { before, after });
  });

  await section('F. registration and copy', async () => {
    await open(page, `#${B}/0/KOHEN`, { pausalColors: true });
    const reg = await page.evaluate(() => {
      const rect = (e: Element) => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.width]; };
      let layers = 0, worst = 0; const bad: string[] = [];
      for (const w of document.querySelectorAll('.hebrew .w.layered')) {
        const top = [...w.querySelector('.tx')!.children].map(rect);
        for (const ink of w.querySelectorAll('.ink')) {
          layers++;
          [...ink.children].forEach((sp, i) => {
            if (getComputedStyle(sp).color === 'rgba(0, 0, 0, 0)') return;
            const r = rect(sp), d = Math.max(...r.map((x, j) => Math.abs(x - top[i][j])));
            worst = Math.max(worst, d);
            if (d > 0.05) bad.push((w as HTMLElement).dataset.key!);
          });
        }
      }
      return { layers, worst, bad: [...new Set(bad)].slice(0, 20), px: (document.querySelector('.hebrew') as HTMLElement).style.fontSize };
    });
    check(reg.layers > 200 && reg.bad.length === 0, 'F. at the fitted size the ink layers are registered with the word (within 0.05px)', reg);
    const copy = () => page.evaluate(() => {
      const el = document.querySelector('.hebrew')!;
      const g = getSelection()!; const r = document.createRange(); r.selectNodeContents(el);
      g.removeAllRanges(); g.addRange(r); const t = g.toString(); g.removeAllRanges();
      return t.replace(/\s+/g, ' ').trim();
    });
    // the words' own text (each word's selectable span, its layers left out), against what a select-all copies
    const words = () => page.evaluate(() => [...document.querySelectorAll('.hebrew .w')].map((w) => (w.querySelector('.tx') ?? w).textContent).join(''));
    const nonSpace = (s: string) => s.replace(/[\s\d:()]/g, '').normalize('NFC');
    const layered = await copy(), layeredWords = await words();
    await open(page, `#${B}/0/KOHEN`);
    const plain = await copy();
    const word = 'בָּרָ֣א'.normalize('NFC');
    check(layered === plain && nonSpace(plain) === nonSpace(layeredWords) && plain.normalize('NFC').includes(word) && plain.length > 4000,
      'F. a select-all copies each word once, every mark included (pausal on = off = the words\' own text)',
      { len: [layered.length, plain.length], words: nonSpace(layeredWords).length, copied: nonSpace(plain).length });
  });

  await section('G. user size', async () => {
    await open(page, `#${B}/0/KOHEN`, { hebrewSize: 44 });
    const fitted = await page.$eval('.hebrew', (e) => parseFloat(getComputedStyle(e).fontSize));
    const fit = (await fitOf(page))!;
    await open(page, `#${B}/0/KOHEN`, { hebrewSize: 44, lineBreaks: false });
    const flow = await page.$eval('.hebrew', (e) => getComputedStyle(e).fontSize);
    check(Math.abs(fitted - (fit.px * 44) / 30) < 0.02 && fit.by === 'column' && flow === '44px',
      'G. under Preserve the user size scales the fit (44 = the fit × 44/30); with Preserve off it is the size', { fitted, base: fit.px, flow });
  });

  // how much taller the text is than the pane (negative: shorter; scrollHeight cannot show that)
  const pane = () => page.evaluate(() => {
    const p = document.querySelector('.page') as HTMLElement, cs = getComputedStyle(p);
    const content = (document.querySelector('.reading') as HTMLElement).getBoundingClientRect().height + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
    return { over: Math.round(content - p.clientHeight), scrolls: p.scrollHeight > p.clientHeight, width: p.clientWidth };
  });
  /** Waits until a solve after `n` has happened (a long reading lays out slowly on a busy box), then two frames. */
  const solvedAfter = async (n: number) => {
    await page.waitForFunction((k) => ((window as unknown as { __hebrewSolves?: number }).__hebrewSolves ?? 0) > k, n, { timeout: 30000 });
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(null)))));
  };
  const solves = () => page.evaluate(() => (window as unknown as { __hebrewSolves?: number }).__hebrewSolves ?? 0);
  await section('H. no resize loop', async () => {
    await page.setViewportSize({ width: 1600, height: 1200 });
    await open(page, '#Tehillim%20by%20Chapter/116/R1'); // Psalm 117: two verses
    const h0 = 1200 + (await pane()).over; // the window height at which the pane just holds the text
    const moved: { h: number; solves: number }[] = [];
    const states = new Set<boolean>();
    for (let h = h0 - 20; h <= h0 + 20; h++) {
      await page.setViewportSize({ width: 1600, height: h });
      await page.waitForTimeout(450);
      const a = await solves();
      await page.waitForTimeout(700);
      const b = await solves();
      states.add((await pane()).scrolls);
      if (b !== a) moved.push({ h, solves: b - a });
    }
    check(states.size === 2, 'H. control: the steps cross the height at which the text pane starts to scroll', { h0, states: [...states] });
    check(moved.length === 0, 'H. at every height the fit settles (no solves while the window stands still)', { h0, moved: moved.slice(0, 10) });
    await page.setViewportSize({ width: 1600, height: 1200 });
  });

  await section('I. the reader keeps their place', async () => {
    await page.setViewportSize({ width: 1600, height: 1200 });
    await open(page, '#Tehillim%20by%20Chapter/118/R1'); // Psalm 119
    await page.addStyleTag({ content: '.page { overflow-anchor: none !important; }' }); // the browser's own anchoring off
    const where = (key: string | null) => page.evaluate((k) => {
      const p = document.querySelector('.page') as HTMLElement;
      const top = p.getBoundingClientRect().top;
      const el = k ? document.querySelector(`.hebrew.lined .w[data-key="${k}"]`)
        : [...document.querySelectorAll('.hebrew.lined .w')].find((w) => w.getBoundingClientRect().top >= top);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { key: (el as HTMLElement).dataset.key!, top: r.top - top, inView: r.bottom > top && r.top < top + p.clientHeight, scrollTop: p.scrollTop,
        px: (document.querySelector('.hebrew.lined') as HTMLElement).style.fontSize };
    }, key);
    await page.evaluate(() => { const p = document.querySelector('.page') as HTMLElement; p.scrollTop = p.scrollHeight / 2; });
    await page.waitForTimeout(300);
    const a = (await where(null))!;
    const n = await solves();
    await page.setViewportSize({ width: 1599, height: 1200 });
    await solvedAfter(n);
    await page.waitForTimeout(300);
    const b = (await where(a.key))!;
    check(!!a && !!b && a.px !== b.px && b.inView && Math.abs(b.top - a.top) < 1, 'I. after a 1px resize the first word in view stays where it was (Psalm 119, half way)', { a, b });
    await page.setViewportSize({ width: 1600, height: 1200 });
  });

  await browser.close();
  console.log(failures.length ? `\n${failures.length} FAIL: ${failures.join('; ')}` : '\nALL PASS');
  process.exit(failures.length ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(2); });
