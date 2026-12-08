// E2E for tt-nhr (open a parasha with its special Maftir), tt-34f (Tutor icon) and tt-drx (no spoken introduction;
// the control bitmaps).
// Usage: start a dev server on a free port (never the user's 5199), e.g.
//   nice -19 npx vite --port 5183 --strictPort --host 127.0.0.1 &
//   npx tsx scripts/maftir-media-e2e.ts http://127.0.0.1:5183 [--shots]
// --shots writes docs/evidence/mm-*.png. Exits non-zero on any FAIL.
import { chromium, type Page } from 'playwright-core';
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

const base = process.argv[2] ?? 'http://127.0.0.1:5183';
const shots = process.argv.includes('--shots');
const EVID = path.resolve(import.meta.dirname, '../docs/evidence');
const failures: string[] = [];
const check = (ok: boolean, what: string, detail: unknown) => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${what}: ${JSON.stringify(detail)}`);
  if (!ok) failures.push(what);
};
async function section(name: string, f: () => Promise<void>) {
  try { await f(); } catch (e) { check(false, `${name} (threw)`, (e as Error).message.split('\n')[0]); }
}
const shot = async (page: Page, name: string) => { if (shots) await page.screenshot({ path: path.join(EVID, `mm-${name}.png`) }); };

const browser = acknowledgeStyleNotices(await chromium.launch({ executablePath: findChromium() }));
try {
  const errors: string[] = [];
  const page = await browser.newPage({ viewport: { width: 1400, height: 1000 } });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.location().url)) errors.push(`${m.text()} ${m.location().url}`); });
  // Record every buffer source started (its buffer's duration), to see the intro clip sound.
  await page.addInitScript(() => {
    const w = window as unknown as { __starts: number[]; __stops: number };
    w.__starts = []; w.__stops = 0;
    const st = AudioBufferSourceNode.prototype.start, sp = AudioBufferSourceNode.prototype.stop;
    AudioBufferSourceNode.prototype.start = function (...a: Parameters<typeof st>) { w.__starts.push(this.buffer?.duration ?? -1); return st.apply(this, a); };
    AudioBufferSourceNode.prototype.stop = function (...a: Parameters<typeof sp>) { w.__stops++; return sp.apply(this, a); };
  });
  await page.goto(`${base}/?today=2026-12-04#${encodeURIComponent("B'reisheet")}/0/KOHEN`);
  await page.evaluate(() => localStorage.removeItem('tt.picker'));
  await page.reload();
  await page.waitForSelector('.hebrew .w', { timeout: 30000 });

  await section('tt-nhr Mishpatim 14-Feb-2026 from the picker', async () => {
    await page.click('.toolbar button:has-text("Readings")');
    await page.waitForSelector('.sr .sr-row.on', { timeout: 15000 });
    await page.locator('.sr-col:first-child .sr-row', { has: page.locator('.sr-label', { hasText: /^Mishpatim$/ }) })
      .filter({ has: page.locator('.sr-date', { hasText: '14-Feb-2026' }) }).click();
    const sel = await page.$eval('.sr-opts .sr-row.on', (e) => e.textContent!.trim());
    check(sel === 'Shabbat Shekalim', 'preselected line', sel);
    const det = (await page.textContent('[data-testid=details]'))!.split('\n').at(-1);
    check(det === 'Maftir: EXO30:11-30:16', 'Details last line', det);
    await page.click('.sr-act:has-text("Open")');
    await page.waitForSelector('.tabs .tab', { timeout: 15000 });
    const hash = await page.evaluate(() => location.hash);
    check(hash === '#Mishpatim/0/KOHEN/15', 'address', hash);
    const title = await page.textContent('h1.title');
    check(title === 'Mishpatim: Shabbat Shekalim', 'title', title);
    const tabs = await page.$$eval('.tabs .tab button', (b) => b.map((x) => x.textContent!.replace(/\s+/g, ' ').trim()));
    check(tabs.length === 8 && tabs[7] === 'MaftirExo. 30:11-30:16', 'tabs (last = special Maftir)', tabs);
    await shot(page, 'shekalim-open');
    await page.click('.tabs .tab:last-child button');
    await page.waitForFunction(() => location.hash === '#Mishpatim/0/MAFTIR/15', null, { timeout: 10000 });
    await page.waitForSelector('.hebrew .w', { timeout: 15000 });
    const book = await page.getAttribute('.book', 'title');
    check(!!book && /EXO30:11-30:16/.test(book), 'Maftir tab shows Exo 30:11-16', book);
    await shot(page, 'shekalim-maftir-tab');
    // leading zeros rewritten
    await page.evaluate(() => { location.hash = '#Mishpatim/00/KOHEN/015'; });
    await page.waitForFunction(() => location.hash === '#Mishpatim/0/KOHEN/15', null, { timeout: 10000 });
    check(true, 'leading zeros rewritten', await page.evaluate(() => location.hash));
  });

  await section('tt-34f toolbar Tutor icon', async () => {
    const img = page.locator('.toolbar button:has-text("Tutor") img.tb-ico');
    const ok = await img.evaluate((i: HTMLImageElement) => ({ complete: i.complete, w: i.naturalWidth, h: i.naturalHeight, src: i.getAttribute('src') }));
    check(ok.complete && ok.w === 16 && ok.h === 16, 'icon decoded 16x16', ok);
    if (shots) await page.locator('.toolbar').screenshot({ path: path.join(EVID, 'mm-toolbar.png') });
  });

  // tt-drx (reference msg 50739): the original never opens Intro.mas; the Introduction page offers nothing. The first open of
  // the dialog has no tutorial selected (R-TUTOR-DLG-KEEP), so pick Torah Tutorial first.
  await section('tt-drx no Intro button; control bitmaps', async () => {
    await page.click('.toolbar button:has-text("Tutor")');
    await page.waitForSelector('.tt-dialog', { timeout: 15000 });
    await page.locator('.tt-dialog label.tt-radio', { hasText: /^\s*Torah Tutorial$/ }).first().click();
    await page.locator('.tt-dialog label.tt-radio', { hasText: /^\s*Introduction$/ }).first().click();
    await page.click('.tt-dialog button:has-text("Open")');
    await page.waitForSelector('.tt-ctl.next', { timeout: 15000 });
    check((await page.locator('.tt-ctl.intro').count()) === 0, 'no spoken-introduction button on Torah/Introduction', null);
    await page.waitForFunction(() => !!document.querySelector('.tt-ico[data-icon="down"] img.n'), null, { timeout: 15000 });
    const ico = await page.locator('.tt-ico[data-icon="down"] img.n').evaluate((i: HTMLImageElement) => ({ w: i.naturalWidth, h: i.naturalHeight }));
    check(ico.w === 18 && ico.h === 18, 'Next arrow bitmap decoded 18x18', ico);
    await shot(page, 'intro-page');
  });

  check(errors.length === 0, 'no page errors', errors);
} finally {
  await browser.close();
}
console.log(failures.length ? `${failures.length} FAIL` : 'all PASS');
process.exit(failures.length ? 1 : 0);
