// Screenshots the font test page (fonts.html) in one Playwright engine and saves the evidence:
//   docs/evidence/fonttest/<engine>/full.png        full page, Hebrew at 48px (legible marks; GPOS scales with size)
//   docs/evidence/fonttest/<engine>/<case>.png      one crop per case row (all fonts), 48px; the originals are
//                                                   in public/fonttest/ and on full.png
//   docs/evidence/fonttest/<engine>/full-30px.png   full page at the app's own size (30px)
//   docs/evidence/fonttest/<engine>/checks.json     programmatic checks + cell rectangles
// Usage (dev server running):  npx tsx scripts/fonttest-shots.ts chromium|firefox|webkit [baseUrl]
// Exits non-zero when a control does not go red, a non-control cell's face fails to load, or the page errors.
// NOTE: "webkit" here is Playwright's WebKit build for Linux (HarfBuzz shaping, FreeType raster). It is NOT
// Safari/iOS (CoreText); nothing in this script stands in for Safari.
import { chromium, firefox, webkit, type BrowserType } from 'playwright-core';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { FontTestState } from '../src/fonttest/main';

const engine = process.argv[2] ?? 'chromium';
const base = process.argv[3] ?? 'http://127.0.0.1:5195';
const outDir = path.join('docs/evidence/fonttest', engine);

function chromiumExe(): string | undefined {
  const root = path.join(os.homedir(), '.cache/ms-playwright');
  for (const [dir, rel] of [['chromium_headless_shell-1243', 'chrome-headless-shell'], ['chromium-1243', 'chrome']]) {
    const b = path.join(root, dir);
    if (!fs.existsSync(b)) continue;
    for (const sub of fs.readdirSync(b)) if (fs.existsSync(path.join(b, sub, rel))) return path.join(b, sub, rel);
  }
  return undefined;
}

const types: Record<string, BrowserType> = { chromium, firefox, webkit };
const type = types[engine];
if (!type) throw new Error(`unknown engine ${engine}`);
// WebKit on a host without its system libraries (no sudo): `apt-get download` the packages Playwright names,
// `dpkg -x` them into one root, and set FONTTEST_WEBKIT_LIBS to its usr/lib/x86_64-linux-gnu. The bundled
// minibrowser-wpe/MiniBrowser wrapper overwrites LD_LIBRARY_PATH, so FONTTEST_WEBKIT_EXE must point at a
// copy of pw_run.sh beside a patched wrapper that appends $FONTTEST_WEBKIT_LIBS (the rest symlinked to the
// cache). Also set PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS=1: the gstreamer libav plugin is still
// "missing", and text rendering does not use it.
const wkExe = process.env.FONTTEST_WEBKIT_EXE;
const browser = await type.launch(engine === 'chromium' ? { executablePath: chromiumExe() }
  : engine === 'webkit' && wkExe ? { executablePath: wkExe } : {});
const failures: string[] = [];
try {
  const page = await browser.newPage({ viewport: { width: 4800, height: 1400 }, deviceScaleFactor: 1 });
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`${base}/fonts.html?px=48&w=440`, { waitUntil: 'load' });
  await page.waitForSelector('body[data-ready="1"]', { timeout: 120_000 });
  const state = (await page.evaluate(() => window.__fonttest)) as FontTestState;
  if (state.error) failures.push(`page error: ${state.error}`);
  fs.mkdirSync(outDir, { recursive: true });
  for (const f of fs.readdirSync(outDir)) if (f.endsWith('.png')) fs.rmSync(path.join(outDir, f));
  await page.screenshot({ path: path.join(outDir, 'full.png'), fullPage: true });
  const ids = await page.$$eval('tbody.ft-case', (els) => els.map((e) => (e as HTMLElement).dataset.case!));
  for (const id of ids) await page.locator(`tbody.ft-case[data-case="${id}"] tr.ft-row`).screenshot({ path: path.join(outDir, `${id}.png`) });
  // Rectangle of each cell's Hebrew block (scripts/fonttest-diff.py crops full.png with these).
  const rects = await page.$$eval('td.ft-cell', (els) => els.map((e) => {
    const r = e.querySelector('.hebrew')!.getBoundingClientRect();
    const d = (e as HTMLElement).dataset;
    return { caseId: d.case, fontId: d.font, x: Math.round(r.left + scrollX), y: Math.round(r.top + scrollY), w: Math.round(r.width), h: Math.round(r.height) };
  }));
  // The same page at the app's size (30px), full page only.
  const page30 = await browser.newPage({ viewport: { width: 3400, height: 1400 }, deviceScaleFactor: 1 });
  await page30.goto(`${base}/fonts.html`, { waitUntil: 'load' });
  await page30.waitForSelector('body[data-ready="1"]', { timeout: 120_000 });
  await page30.screenshot({ path: path.join(outDir, 'full-30px.png'), fullPage: true });
  const version = browser.version();
  fs.writeFileSync(path.join(outDir, 'checks.json'), JSON.stringify({ engine, version, userAgent: state.userAgent, errors, checks: state.checks, rects }, null, 1) + '\n');

  // Gates: the controls must go red in every column that can see them; real faces must load.
  for (const k of state.checks) {
    // The span controls (c-detached red, c-same green) are gated by scripts/fonttest-diff.py.
    // (the system column has no face of its own, so the fallback check is n/a there)
    if (k.caseId === 'c-fallback' && k.fontId !== 'system' && !k.fallback.some((cl) => cl.includes('ก'))) failures.push(`fallback control stayed green: ${k.fontId}`);
    if (k.caseId === 'c-fallback' && k.fallback.some((cl) => !cl.includes('ก'))) failures.push(`fallback control flagged a Hebrew cluster too: ${k.fontId}`);
    if (k.fontsCheck === false) failures.push(`face not loaded: ${k.fontId} (${k.caseId})`);
  }
  if (errors.length) failures.push(`console errors: ${errors.join(' | ')}`);
  const bad = state.checks.filter((k) => !k.caseId.startsWith('c-') && (k.fallback.length || k.advance.length));
  console.log(`${engine} ${version}: ${ids.length} cases, ${state.checks.length} cells; flagged non-control cells: ${bad.length}`);
  for (const k of bad) console.log(`  ${k.caseId} × ${k.fontId}: fallback=${k.fallback.join(' ')} advance=${k.advance.join(' ')}`);
} finally {
  await browser.close();
}
if (failures.length) { console.error('FAIL\n  ' + failures.join('\n  ')); process.exit(1); }
console.log('PASS (gates)');
