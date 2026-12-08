// E2E for tt-0gv (reference msg 50724, shots $TT_HANDOFF/shots/gv/): special Maftirs opened from the picker.
//  A. Mishpatim 14-Feb-2026 "Shabbat Shekalim": title "Mishpatim: Shabbat Shekalim"; the Maftir tab shows
//     "(Reading continues with a later verse:)" (1c); reopening Readings selects Vayeishev 5-Dec-2026 (1d).
//  B. Mikeitz 20-Dec-2025: title "Shabbat Mikeitz+Rosh Chodesh (Shvi'i:Rosh Chodesh) Day 6" (2b); Sh'vi'i shows
//     "[Numbers]" and no label (2c); the Maftir tab shows "(Reading continues with an earlier verse:)" (2d).
// Usage: nice -19 npx vite --port 5193 --strictPort --host 127.0.0.1 &
//        npx tsx scripts/gv-maftir-e2e.ts http://127.0.0.1:5193 [--shots]
// --shots writes docs/evidence/gv-*.png. Exits non-zero on any FAIL.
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

const base = process.argv[2] ?? 'http://127.0.0.1:5193';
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
const shot = async (page: Page, name: string) => {
  if (shots) await page.screenshot({ path: path.join(EVID, `gv-${name}.png`) });
};
const LATER = '(Reading continues with a later verse:)';
const EARLIER = '(Reading continues with an earlier verse:)';

/** Readings → the row → the preselected line → Open. */
async function openFromPicker(page: Page, label: RegExp, date: string, line: string) {
  await page.click('.toolbar button:has-text("Readings")');
  await page.waitForSelector('.sr .sr-row.on', { timeout: 15000 });
  await page.locator('.sr-col:first-child .sr-row', { has: page.locator('.sr-label', { hasText: label }) })
    .filter({ has: page.locator('.sr-date', { hasText: date }) }).click();
  const sel = await page.$eval('.sr-opts .sr-row.on', (e) => e.textContent!.trim());
  check(sel === line, `${date}: preselected line`, sel);
  await page.click('.sr-act:has-text("Open")');
  await page.waitForSelector('.tabs .tab', { timeout: 15000 });
  await page.waitForSelector('.hebrew .w', { timeout: 15000 });
}
/** Click a tab by its label; return the note above the tab's text (or null) and the book heading above it (or the
 *  reading's book at the top when the tab has none). The continuous reading (tt-8hr) draws every tab: the clicked tab's
 *  own heading is the one that starts it (data-tab-start); headings are drawn from data-text by CSS. */
async function tab(page: Page, label: string, key: string) {
  await page.locator('.tabs .tab button', { hasText: label }).click();
  await page.waitForFunction((k) => location.hash.split('/')[2] === k, key, { timeout: 10000 });
  await page.waitForSelector('.hebrew .w', { timeout: 15000 });
  await page.waitForTimeout(300);
  const { note, book } = await page.evaluate((k) => {
    const heads = [...document.querySelectorAll<HTMLElement>('.hebrew .continues')];
    const i = heads.findIndex((e) => e.dataset.tabStart === k);
    // a tab's heading starts it; a book head may come first, its note right after (the note carries no data-tab-start then)
    const bookHead = i >= 0 && heads[i].classList.contains('book-head') ? heads[i] : null;
    const noteEl = bookHead ? (heads[i + 1] && !heads[i + 1].classList.contains('book-head') && bookHead.nextElementSibling === heads[i + 1] ? heads[i + 1] : null)
      : i >= 0 ? heads[i] : null;
    return { note: noteEl?.dataset.text ?? null,
      book: bookHead?.querySelector<HTMLElement>('.book')?.dataset.text ?? document.querySelector('.book-row .book')?.textContent ?? null };
  }, key);
  return { note, book };
}

const browser = acknowledgeStyleNotices(await chromium.launch({ executablePath: findChromium() }));
try {
  const errors: string[] = [];
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.location().url)) errors.push(`${m.text()} ${m.location().url}`); });
  await page.goto(`${base}/?today=2026-12-04#${encodeURIComponent("B'reisheet")}/0/KOHEN`);
  await page.evaluate(() => { localStorage.removeItem('tt.picker'); localStorage.removeItem('tt.recent'); });
  await page.reload();
  await page.waitForSelector('.hebrew .w', { timeout: 30000 });

  await section('A. Mishpatim Shabbat Shekalim', async () => {
    await openFromPicker(page, /^Mishpatim$/, '14-Feb-2026', 'Shabbat Shekalim');
    const title = await page.textContent('h1.title');
    check(title === 'Mishpatim: Shabbat Shekalim', 'A title', title);
    const m = await tab(page, 'Maftir', 'MAFTIR');
    check(m.note === LATER, 'A Maftir: later-verse note (1c)', m);
    await shot(page, 'shekalim-maftir');
    const s = await tab(page, "Sh'vi'i", 'SHVII');
    check(s.note === null, "A Sh'vi'i: no note", s);
    // reopen Readings: the upcoming Shabbat, not a Mishpatim row (1d)
    await page.click('.toolbar button:has-text("Readings")');
    await page.waitForSelector('.sr .sr-row.on', { timeout: 15000 });
    const row = await page.$eval('.sr-col:first-child .sr-row.on', (e) =>
      `${e.querySelector('.sr-label')?.textContent?.trim()} ${e.querySelector('.sr-date')?.textContent?.trim()}`);
    check(row === 'Vayeishev 5-Dec-2026', 'A reopened Readings: row (1d)', row);
    const line = await page.$eval('.sr-opts .sr-row.on', (e) => e.textContent!.trim());
    check(line === 'Shabbat: Chanukah Day 1', 'A reopened Readings: line (1d)', line);
    await shot(page, 'reopened');
    await page.click('.sr-act:has-text("Cancel")');
  });

  await section('B. Mikeitz 20-Dec-2025', async () => {
    await openFromPicker(page, /^Mikeitz$/, '20-Dec-2025', "Shabbat Mikeitz+Rosh Chodesh (Shvi'i:Rosh Chodesh) Day 6");
    const title = await page.textContent('h1.title');
    check(title === "Shabbat Mikeitz+Rosh Chodesh (Shvi'i:Rosh Chodesh) Day 6", 'B title (2b)', title);
    const s = await tab(page, "Sh'vi'i", 'SHVII');
    check(s.book === '[Numbers]' && s.note === null, "B Sh'vi'i: [Numbers], no note (2c)", s);
    await shot(page, 'mikeitz-shvii');
    const m = await tab(page, 'Maftir', 'MAFTIR');
    check(m.note === EARLIER, 'B Maftir: earlier-verse note (2d)', m);
    await shot(page, 'mikeitz-maftir');
  });

  check(errors.length === 0, 'no page errors', errors);
} finally {
  await browser.close();
}
console.log(failures.length ? `${failures.length} FAIL` : 'all PASS');
process.exit(failures.length ? 1 : 0);
