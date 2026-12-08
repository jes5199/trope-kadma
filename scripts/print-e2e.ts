// E2E of Print (tt-10f, M10). Usage, with a dev server running:
//   npx tsx scripts/print-e2e.ts [baseUrl] [outDir] [--shots]
// B'reisheet / Shabbat with trope group colours on; Manage sections leaves Kohen and Chamishi ticked; the Print dialog
// is set to Landscape, margins 1 in (left/right) and 0.75 in (top/bottom), the extra blank page on; Print Hebrew is
// printed to PDF twice (saturation Pale, then Dark) with window.print() stubbed and page.pdf() honouring @page.
// Checks: the PDF's page size (landscape Letter), its page count against the estimate (+ the blank page), the margins
// (the ink's bounding box on page 1), only the ticked sections laid out, the saturation changing the colours (pixels).
// Then Print Music lays out staves, its PDF page count = the measured count (+ blank) (tt-6cy). Exits non-zero on any failure.
// Writes m10-print-hebrew-p1.png into outDir; with --shots the tracked docs/evidence/m10-print-hebrew-p1.png instead (tt-7as:
// a sweep leaves the tree clean).
import { chromium } from 'playwright-core';
import { acknowledgeStyleNotices } from './lib/e2e-prefs';
import { execFileSync } from 'node:child_process';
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

const argv = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const base = argv[0] ?? 'http://127.0.0.1:5190';
const outDir = argv[1] ?? fs.mkdtempSync(path.join(os.tmpdir(), 'print-e2e-'));
const evidence = process.argv.includes('--shots') ? 'docs/evidence/m10-print-hebrew-p1.png' : path.join(outDir, 'm10-print-hebrew-p1.png');
const failures: string[] = [];
const check = (ok: boolean, what: string, detail: unknown) => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${what}: ${JSON.stringify(detail)}`);
  if (!ok) failures.push(what);
};

/** Page 1 as a PPM at 72 dpi (1 px = 1 pt): the ink's bounding box and the mean chroma of the coloured pixels. */
function inspect(pdf: string) {
  const prefix = pdf.replace(/\.pdf$/, '-p1');
  execFileSync('pdftoppm', ['-r', '72', '-f', '1', '-l', '1', '-singlefile', pdf, prefix]);
  const buf = fs.readFileSync(`${prefix}.ppm`);
  const head = buf.subarray(0, 40).toString('latin1').split(/\s+/);
  const [w, h] = [+head[1], +head[2]];
  const off = buf.length - w * h * 3;
  let [x0, y0, x1, y1] = [w, h, -1, -1];
  let chroma = 0, coloured = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = off + (y * w + x) * 3;
    const [r, g, b] = [buf[i], buf[i + 1], buf[i + 2]];
    if (r < 245 || g < 245 || b < 245) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    const c = Math.max(r, g, b) - Math.min(r, g, b);
    if (c > 8) { chroma += c; coloured++; }
  }
  return { w, h, box: [x0, y0, x1, y1], meanChroma: coloured ? chroma / coloured : 0, coloured };
}
const pages = (pdf: string) => +(/Pages:\s+(\d+)/.exec(execFileSync('pdfinfo', [pdf]).toString())?.[1] ?? 0);
const pageSize = (pdf: string) => /Page size:\s+([\d.]+) x ([\d.]+)/.exec(execFileSync('pdfinfo', [pdf]).toString())!.slice(1).map(Number);

const browser = acknowledgeStyleNotices(await chromium.launch({ executablePath: findChromium() }));
try {
  const errors: string[] = [];
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 1200 } });
  await ctx.addInitScript(() => {
    (window as unknown as { __printed: number }).__printed = 0;
    window.print = () => { (window as unknown as { __printed: number }).__printed++; };
    // merged in: the style seeding (lib/e2e-prefs.ts) has already written tt.prefs, so "only if there is none" never
    // turned the colours on (tt-g6v)
    const o = JSON.parse(localStorage.getItem('tt.prefs') ?? '{}');
    if (!('tropeColors' in o)) localStorage.setItem('tt.prefs', JSON.stringify({ ...o, tropeColors: true }));
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`${base}/#${encodeURIComponent("B'reisheet")}/0/KOHEN`);
  await page.waitForSelector('.hebrew .w', { timeout: 60000 });
  await page.evaluate(() => document.fonts.ready);

  // Manage sections: keep Kohen and Chamishi.
  await page.click('.tabs .tab:nth-child(1) input');
  await page.waitForSelector('.ms[role="dialog"]');
  await page.click('.ms-btn:has-text("Clear all boxes")');
  await page.check('.ms-item[data-key="KOHEN"] input');
  await page.check('.ms-item[data-key="CHAMISHI"] input');
  await page.click('.ms-right .ms-btn:has-text("OK")');
  await page.waitForSelector('.ms[role="dialog"]', { state: 'detached' });

  const job = async (sat: string, pdf: string) => {
    await page.click('.toolbar .tb.print');
    await page.waitForSelector('.pr[role="dialog"]');
    await page.fill('[name=lrMargin]', '1');
    await page.fill('[name=tbMargin]', '0.75');
    await page.check('[name=align] >> nth=1');
    await page.$eval('[name=saturation]', (e, v) => {
      (e as HTMLInputElement).value = v; e.dispatchEvent(new Event('input', { bubbles: true }));
    }, sat);
    await page.check('[name=extraBlank]');
    const n = await page.evaluate(() => (window as unknown as { __printed: number }).__printed);
    await page.click('[data-print="hebrew"]');
    await page.waitForFunction((n0) => (window as unknown as { __printed: number }).__printed > n0, n, { timeout: 60000 });
    const info = await page.evaluate(() => ({
      job: window.__printJob,
      sections: [...document.querySelectorAll('.print-root .print-section')].map((e) => (e as HTMLElement).dataset.section),
      bg: [...document.querySelectorAll<HTMLElement>('.print-root .w')].map((e) => e.style.background).find((b) => b) ?? null,
    }));
    await page.pdf({ path: pdf, preferCSSPageSize: true, printBackground: true });
    await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
    await page.waitForSelector('.print-root', { state: 'detached' });
    return info;
  };
  const pale = path.join(outDir, 'print-pale.pdf');
  const dark = path.join(outDir, 'print-dark.pdf');
  const a = await job('0', pale);
  const b = await job('10', dark);

  check(JSON.stringify(a.sections) === '["KOHEN","CHAMISHI"]', 'only the ticked sections are laid out', a.sections);
  const [pw, ph] = pageSize(dark);
  check(Math.abs(pw - 792) < 1 && Math.abs(ph - 612) < 1, 'landscape Letter (792 x 612 pt)', [pw, ph]);
  const n = pages(dark);
  check(n === b.job!.pages + (b.job!.blank ? 1 : 0), 'PDF pages = estimate (+ the extra blank page)', { pdf: n, job: b.job });
  check(n % 2 === 0, 'extra blank page: an even page count', n);
  const ip = inspect(pale), id = inspect(dark);
  // margins in pt at 72 dpi: left/right 72, top/bottom 54. The ink starts at or inside them.
  const [x0, y0, x1, y1] = id.box;
  check(x0 >= 70 && x1 <= id.w - 70 && y0 >= 52 && y1 <= id.h - 52, 'ink inside the 1 in / 0.75 in margins', { box: id.box, w: id.w, h: id.h });
  check(x0 < 90 || x1 > id.w - 90, 'the text reaches a margin (the layout uses the page width)', id.box);
  check(a.bg !== b.bg, 'saturation changes the word backgrounds (DOM)', { pale: a.bg, dark: b.bg });
  check(id.meanChroma > ip.meanChroma * 1.5, 'Dark is visibly more saturated than Pale (PDF pixels)',
    { pale: ip.meanChroma.toFixed(1), dark: id.meanChroma.toFixed(1) });

  // Print Music: staves for the same sections.
  await page.click('.toolbar .tb.print');
  await page.waitForSelector('.pr[role="dialog"]');
  const m0 = await page.evaluate(() => (window as unknown as { __printed: number }).__printed);
  await page.click('[data-print="music"]');
  await page.waitForFunction((n0) => (window as unknown as { __printed: number }).__printed > n0, m0, { timeout: 60000 });
  const music = await page.evaluate(() => ({ job: window.__printJob, svgs: document.querySelectorAll('.print-root svg').length }));
  check(music.job?.kind === 'music' && music.svgs > 0, 'Print Music lays out staves', music);
  const musicPdf = path.join(outDir, 'print-music.pdf');
  await page.pdf({ path: musicPdf, preferCSSPageSize: true, printBackground: true });
  // tt-6cy: the music page count is paginated from the measured staff systems (kept whole), not estimated.
  const nm = pages(musicPdf);
  check(nm === music.job!.pages + (music.job!.blank ? 1 : 0), 'Music: PDF pages = measured count (+ the extra blank page)',
    { pdf: nm, job: music.job });
  check(nm % 2 === 0, 'Music: extra blank page gives an even page count', nm);

  execFileSync('pdftoppm', ['-r', '100', '-f', '1', '-l', '1', '-singlefile', '-png', dark, evidence.replace(/\.png$/, '')]);
  console.log(`evidence: ${evidence}; PDFs in ${outDir}`);
  check(errors.length === 0, 'no page errors', errors);
} finally {
  await browser.close();
}
if (failures.length) { console.log(`${failures.length} FAILED: ${failures.join('; ')}`); process.exit(1); }
console.log('ALL PASS');
