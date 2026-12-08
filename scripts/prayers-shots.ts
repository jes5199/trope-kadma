// Prayers mode (tt-co6) beside Tefillah Trainer 2.1's shots (shots/tef21): opens #~prayers on the Demo list with a
// prayer chosen and writes our screenshots to the given directory, for a by-eye comparison. Checks that the window
// renders (the Navigator, the title, Hebrew rows, the highlight); exits non-zero if not.
// Usage: nice -19 npx vite --port 5187 --strictPort --host 127.0.0.1 &
//        nice -19 npx tsx scripts/prayers-shots.ts [baseUrl] <outDir>
import { chromium } from 'playwright-core';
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
const base = args.length > 1 ? args[0] : 'http://127.0.0.1:5187';
const out = args[args.length - 1];
fs.mkdirSync(out, { recursive: true });
const DEMO = '00-0-TfTrDemo-NusachAshk.svc';
const cases: [string, number][] = [['weekday-avot', 2], ['ashrei', 3], ['shabbat-avot', 5], ['ein-keiloheinu', 6], ['kaddish-yatom', 8]];

const browser = await chromium.launch({ executablePath: findChromium() });
let bad = 0;
try {
  for (const [name, item] of cases) {
    const page = await browser.newPage({ viewport: { width: 1024, height: 720 } });
    page.on('console', (m) => { if (m.type() === 'error') console.log('console:', m.text()); });
    page.on('pageerror', (e) => console.log('pageerror:', e.message));
    await page.addInitScript(([svc, it]) => {
      const p = JSON.parse(localStorage.getItem('tt.prefs') ?? '{}');
      localStorage.setItem('tt.prefs', JSON.stringify({ ...p, styles: { Torah: 'Ashkenazic - Common Melody' }, prayerService: svc, prayerItem: it }));
    }, [DEMO, item] as const);
    await page.goto(`${base}/?norecent#~prayers`);
    try { await page.waitForSelector('.tf-heb .tf-w', { timeout: 20000 }); } catch { await page.screenshot({ path: path.join(out, 'fail-' + name + '.png') }); console.log('FAIL', name, (await page.content()).slice(0, 3000)); bad++; continue; }
    await page.waitForTimeout(400);
    const info = await page.evaluate(() => ({
      title: document.querySelector('.tf-title-eng')?.textContent, rows: document.querySelectorAll('.tf-row').length,
      hi: document.querySelector('.tf-syl.hi')?.textContent, toolbar: !!document.querySelector('header.toolbar'),
    }));
    console.log(name, JSON.stringify(info));
    if (!info.title || !info.rows || !info.hi || info.toolbar) bad++;
    await page.screenshot({ path: path.join(out, `ours-${name}.png`) });
    await page.close();
  }
} finally {
  await browser.close();
}
process.exit(bad ? 1 : 0);
