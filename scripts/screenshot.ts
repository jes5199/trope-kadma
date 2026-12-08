// Screenshot the default reader view with Playwright's cached headless Chromium (no download).
// TT_STAFF_SCROLL=end scrolls the staff pane to the end of the part.
// Usage: start the dev server (127.0.0.1:5199, or TT_PORT=<port>; viewport TT_W x TT_H, default 1366x900), then `npx tsx scripts/screenshot.ts [out.png] [hash] [--full]`.
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

function findChromium(): string {
  const root = path.join(os.homedir(), '.cache/ms-playwright');
  for (const [dir, rel] of [
    ['chromium_headless_shell-1243', 'chrome-headless-shell'],
    ['chromium-1243', 'chrome'],
  ]) {
    const base = path.join(root, dir);
    if (!fs.existsSync(base)) continue;
    for (const sub of fs.readdirSync(base)) {
      const exe = path.join(base, sub, rel);
      if (fs.existsSync(exe)) return exe;
    }
  }
  throw new Error(`no cached Chromium under ${root}`);
}

const out = process.argv[2] ?? 'docs/evidence/m1-genesis.png';
const hash = process.argv[3] ?? '';
const fullPage = process.argv[4] === '--full';
const browser = await chromium.launch({ executablePath: findChromium() });
try {
  const page = await browser.newPage({ viewport: { width: Number(process.env.TT_W ?? 1366), height: Number(process.env.TT_H ?? 900) } });
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`http://127.0.0.1:${process.env.TT_PORT ?? '5199'}/${hash}`);
  await page.waitForSelector('.w, .range-error, .banner', { timeout: 20000 });
  await page.evaluate(() => document.fonts.ready);
  const before = await page.textContent('.status');
  const clickSel = process.env.TT_CLICK; // e.g. `.w:has(.qere)` to click a qere word
  if (clickSel) await page.locator(clickSel).first().click();
  else if (await page.locator('.w').count() > 1) await page.locator('.w').nth(1).click(); // word 2 of the first verse
  const after = await page.textContent('.status');
  // TT_STAFF_SCROLL=end: scroll the staff pane to its bottom (the end of the part: the end bar).
  if (process.env.TT_STAFF_SCROLL === 'end') {
    await page.waitForSelector('.staff-pane svg.system', { timeout: 20000 });
    await page.evaluate(() => { const p = document.querySelector('.staff-pane'); if (p) p.scrollTop = p.scrollHeight; });
  }
  const stats = await page.evaluate(() => ({
    title: document.querySelector('.title')?.textContent ?? null,
    words: document.querySelectorAll('.hebrew .w').length,
    unknownMarkers: (document.querySelector('.hebrew')?.textContent ?? '').split('\u27e6').length - 1,
    rangeErrors: Array.from(document.querySelectorAll('.range-error')).map((e) => e.textContent),
    banners: Array.from(document.querySelectorAll('.banner')).map((e) => e.textContent),
  }));
  const lines = await page.$$eval('.hebrew .line', (ls) => ls.slice(0, 8).map((l) => l.querySelectorAll('.w').length));
  const font = await page.evaluate(() => document.fonts.check('31px "Ezra SIL"'));
  fs.mkdirSync(path.dirname(out), { recursive: true });
  await page.screenshot({ path: out, fullPage });
  console.log(JSON.stringify({ out, hash, ...stats, before, after, wordsPerLine: lines, hebrewFontLoaded: font, errors }, null, 1));
  if (errors.length) process.exitCode = 1;
} finally {
  await browser.close();
}
