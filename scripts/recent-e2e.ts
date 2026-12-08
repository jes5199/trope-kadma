// End-to-end check of the Recent dialog (tt-ymn, tt-h5l; reference msg 50706, shots/m704/) in Playwright's cached headless
// Chromium. Usage: start a dev server on a free port (never the user's 5199), e.g.
//   nice -19 npx vite --port 5189 --strictPort --host 127.0.0.1 &
//   nice -19 npx tsx scripts/recent-e2e.ts [baseUrl] [--shots]
// With --shots, writes docs/evidence/recent-dialog.png and recent-side-1a.png (shot 1a beside ours).
// Checks: the dialog at startup (`?recent`: an automated browser otherwise skips it) and not with a reading address;
// 9 readings opened through Select reading list the last 8, latest first, labelled as the reader's title; reopening
// an entry goes to its first tab though another tab was viewed; Delete (greyed until chosen); a tutorial entry from the
// Tutor dialog; the lists after a reload; Select reading's "Reopen recent". Exits non-zero on any failure.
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

const base = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'http://127.0.0.1:5189';
const shots = process.argv.includes('--shots');
const EVID = path.resolve(import.meta.dirname, '../docs/evidence');
const ORIG = path.join(process.env.TT_SHOTS_DIR ?? '$TT_HANDOFF/shots', 'm704', 'm704-1a-recent-dialog.png');
const failures: string[] = [];
const check = (ok: boolean, what: string, detail: unknown) => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${what}: ${JSON.stringify(detail)}`);
  if (!ok) failures.push(what);
};
async function section(name: string, f: () => Promise<void>) {
  try { await f(); } catch (e) { check(false, `${name} (threw)`, (e as Error).message.split('\n')[0]); }
}

const items = (page: Page, list: 'reading' | 'tutorial') =>
  page.$$eval(`.rc [data-list=${list}] [role=option]`, (els) => els.map((e) => e.textContent!));
const title = (page: Page) => page.textContent('h1.title');
const openRecent = async (page: Page) => { await page.click('.toolbar button.recent'); await page.waitForSelector('.rc'); };
const activeTab = (page: Page) => page.$eval('.tabs .tab.on .tab-name', (e) => e.textContent);
const firstTab = (page: Page) => page.$eval('.tabs .tab .tab-name', (e) => e.textContent);

const browser = acknowledgeStyleNotices(await chromium.launch({ executablePath: findChromium() }));
try {
  const errors: string[] = [];
  const page = await browser.newPage({ viewport: { width: 1600, height: 1200 } });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.location().url)) errors.push(`${m.text()} ${m.location().url}`); });
  await page.goto(`${base}/?today=2026-12-04&norecent`);
  await page.evaluate(() => { localStorage.removeItem('tt.recent'); localStorage.removeItem('tt.picker'); });

  await section('startup', async () => {
    await page.goto(`${base}/?today=2026-12-04&recent`);
    await page.waitForSelector('.rc', { timeout: 30000 });
    check(await page.textContent('.rc-title') === 'TropeTrainer(tm) Recently opened readings and tutorials', 'title', await page.textContent('.rc-title'));
    check((await items(page, 'reading')).length === 0 && (await items(page, 'tutorial')).length === 0, 'empty lists on a first start', null);
    await page.click('.rc-bottom button:has-text("Cancel")');
    check(!(await page.$('.rc')), 'Cancel closes it', null);
    await page.goto(`${base}/?today=2026-12-04#${encodeURIComponent("B'reisheet")}/0/KOHEN`);
    await page.waitForSelector('.hebrew .w', { timeout: 30000 });
    check(!(await page.$('.rc')), 'no dialog with a reading address', null);
    await page.goto(`${base}/?today=2026-12-04`);
    await page.waitForSelector('.toolbar button.recent:not([disabled])', { timeout: 30000 });
    check(!(await page.$('.rc')), 'no dialog for an automated browser without ?recent', null);
  });

  const opened: string[] = [];
  await section('nine readings, eight kept', async () => {
    await page.click('.toolbar button:has-text("Readings")');
    await page.waitForSelector('.sr .sr-row.on');
    const rows = await page.$$eval('.sr-col:first-child .sr-row:not(.red)', (els) => els.map((e) => e.textContent!).slice(0, 9));
    await page.click('.sr-act:has-text("Cancel")');
    for (const r of rows) {
      await page.click('.toolbar button:has-text("Readings")');
      await page.waitForSelector('.sr .sr-row.on');
      await page.locator('.sr-col:first-child .sr-row', { hasText: r }).first().click();
      await page.click('.sr-act:has-text("Open")');
      await page.waitForSelector('h1.title');
      opened.push((await title(page))!);
    }
    await openRecent(page);
    const got = await items(page, 'reading');
    const want = opened.slice(1).reverse();
    check(JSON.stringify(got) === JSON.stringify(want), 'the last 8, latest first, labelled as the reader\'s title', { got, want });
    if (shots) {
      fs.mkdirSync(EVID, { recursive: true });
      const ours = path.join(EVID, 'recent-dialog.png');
      await page.locator('.rc').screenshot({ path: ours });
      const b64 = (f: string) => `data:image/png;base64,${fs.readFileSync(f).toString('base64')}`;
      const p = await browser.newPage({ viewport: { width: 1320, height: 520 } });
      await p.setContent(`<body style="margin:0;display:flex;gap:16px;background:#888;padding:8px;font:14px sans-serif">
        <figure style="margin:0"><img src="${b64(ORIG)}"><figcaption>original: m704/m704-1a-recent-dialog.png</figcaption></figure>
        <figure style="margin:0"><img src="${b64(ours)}"><figcaption>ours: recent-dialog.png</figcaption></figure></body>`);
      await p.waitForLoadState('load');
      await p.screenshot({ path: path.join(EVID, 'recent-side-1a.png'), fullPage: true });
      await p.close();
    }
  });

  await section('reopen goes to the first tab', async () => {
    await page.click('.rc-bottom button:has-text("Cancel")');
    await page.click('.tabs .tab:nth-child(3) button');
    const viewed = await activeTab(page);
    await openRecent(page);
    await page.click('.rc [data-list=reading] [role=option] >> nth=0');
    await page.click('.rc [data-list=reading] .rc-open');
    await page.waitForFunction(() => !document.querySelector('.rc'));
    const [a, f] = [await activeTab(page), await firstTab(page)];
    check(a === f && a !== viewed, 'reopened on the first tab, not the one viewed', { active: a, first: f, viewed });
    await openRecent(page);
    await page.click('.rc [data-list=reading] [role=option] >> nth=3');
    await page.click('.rc [data-list=reading] .rc-open');
    await page.waitForFunction(() => !document.querySelector('.rc'));
    check(await title(page) === opened[5], 'an older entry opens its reading', { title: await title(page), want: opened[5] });
    check(await activeTab(page) === await firstTab(page), 'on its first tab', await activeTab(page));
    await openRecent(page);
    const got = await items(page, 'reading');
    check(got[0] === opened[5] && got.length === 8 && new Set(got).size === 8, 'it moved to the top, no duplicate', got);
  });

  await section('Delete', async () => {
    const del = page.locator('.rc [data-list=reading] .rc-delete');
    check(await del.isDisabled(), 'Delete greyed with nothing chosen', null);
    const before = await items(page, 'reading');
    await page.click('.rc [data-list=reading] [role=option] >> nth=2');
    check(await del.isEnabled(), 'Delete enabled once an entry is chosen', null);
    await del.click();
    const after = await items(page, 'reading');
    check(JSON.stringify(after) === JSON.stringify(before.filter((_, i) => i !== 2)), 'the chosen entry deleted', after);
    check(await del.isDisabled(), 'Delete greyed again', null);
  });

  await section('a tutorial entry', async () => {
    await page.click('.rc-top button:has-text("Open new tutorial")');
    await page.waitForSelector('.tt-dialog', { timeout: 15000 });
    await page.click('.tt-dialog label:has-text("Esther Tutorial") input');
    const lesson = (await page.$eval('.tt-dialog input[name="tt-lesson"]:checked', (e) => e.parentElement!.textContent!.trim()));
    await page.click('.tt-buttons button:has-text("Open")');
    await page.waitForFunction(() => !document.querySelector('.tt-dialog'));
    await openRecent(page);
    const got = await items(page, 'tutorial');
    check(JSON.stringify(got) === JSON.stringify([`Esther Tutorial: ${lesson}`]), 'the tutorial listed as "<tutorial>: <lesson>"', got);
    await page.click('.rc-bottom button:has-text("Cancel")');
  });

  await section('after a reload, and Reopen recent', async () => {
    await page.goto(`${base}/?today=2026-12-04&recent`);
    await page.waitForSelector('.rc', { timeout: 30000 });
    const [r, t] = [await items(page, 'reading'), await items(page, 'tutorial')];
    check(r.length === 7 && t.length === 1, 'the lists survive a reload', { r, t });
    await page.click('.rc-top button:has-text("Open new reading")');
    await page.waitForSelector('.sr .sr-row.on');
    await page.click('.sr-recent');
    await page.waitForSelector('.rc');
    check(!(await page.$('.sr')), 'Reopen recent closes Select reading and opens the Recent dialog', null);
  });

  check(errors.length === 0, 'no page errors', errors);
} finally {
  await browser.close();
}
if (failures.length) { console.log(`\n${failures.length} FAILED: ${failures.join('; ')}`); process.exit(1); }
console.log('\nall passed');
