// End-to-end check of the Select reading cycle dropdown and "Use annual maftir" (bead tt-j9w, reference msg 50635) in
// Playwright's cached headless Chromium.
// Usage: start a dev server on a free port (never the user's 5199), e.g.
//   nice -19 npx vite --port 5186 --strictPort --host 127.0.0.1 &
//   nice -19 npx tsx scripts/triennial-e2e.ts [baseUrl] [--red] [--shots]
// Checks, on ?today=2026-12-04 with Vayishlach open:
//  A. The dropdown lists Annual + three years, Annual selected; the box is unticked.
//  B. Year 2: Vayishlach 28-Nov-2026's line reads "Shabbat Triennial year 2", Details shows the year's third;
//     Vayeishev 5-Dec-2026 reads "Shabbat Triennial year 2: Chanukah Day 1" with the Chanukah Maftir.
//  C. The box swaps Vayishlach year 2's Maftir for GEN36:40-36:43 in Details; unticking restores it.
//  D. Open (box unticked) opens the year-2 tabs; the year survives a reload of the dialog (which reopens on the row after
//     today, Vayeishev 5-Dec-2026: b8 1a/1b).
//  E. Open with the box ticked: the address ends in /annual, the Maftir tab is 36:40-43, and a reload keeps it.
// --shots writes docs/evidence/triennial-*.png (ours: the dialog, and the reader's tabs).
// --red flips one expectation (the year-2 Kohen range) to show the run can fail. Exits non-zero on any failure.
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

const base = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'http://127.0.0.1:5186';
const red = process.argv.includes('--red');
const shots = process.argv.includes('--shots');
const EVID = path.resolve(import.meta.dirname, '../docs/evidence');
async function shot(page: Page, name: string, sel: string) {
  if (!shots) return;
  await page.locator(sel).first().screenshot({ path: path.join(EVID, `triennial-${name}.png`) });
}
const failures: string[] = [];
const check = (ok: boolean, what: string, detail: unknown) => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${what}: ${JSON.stringify(detail)}`);
  if (!ok) failures.push(what);
};
async function section(name: string, f: () => Promise<void>) {
  try { await f(); } catch (e) { check(false, `${name} (threw)`, (e as Error).message.split('\n')[0]); }
}

const openDialog = async (page: Page) => {
  await page.click('.toolbar button:has-text("Readings")');
  await page.waitForSelector('.sr .sr-row.on', { timeout: 15000 });
};
const selectedRow = (page: Page) => page.$eval('.sr-col:first-child .sr-row.on', (e) =>
  `${e.querySelector('.sr-label')!.textContent} | ${e.querySelector('.sr-date')!.textContent}`);
const selectedOption = (page: Page) => page.$eval('.sr-opts .sr-row.on', (e) => e.textContent!.trim());
const details = async (page: Page) => ((await page.textContent('[data-testid=details]')) ?? '').split('\n');
const clickRow = (page: Page, label: string, date: string) =>
  page.locator('.sr-col:first-child .sr-row', { has: page.locator('.sr-label', { hasText: new RegExp(`^${label}$`) }) })
    .filter({ has: page.locator('.sr-date', { hasText: date }) }).click();
const tabs = (page: Page) => page.$$eval('nav.tabs .tab', (els) => els.map((e) =>
  `${e.querySelector('.tab-name')?.textContent} ${e.querySelector('.tab-range')?.textContent ?? ''}`.trim()));
const hash = (page: Page) => page.evaluate(() => decodeURIComponent(location.hash));
const waitClosed = (page: Page) => page.waitForFunction(() => !document.querySelector('.sr'), null, { timeout: 10000 });
const CYCLE = '.sr-cycle select', BOX = '.sr-cycle input[type=checkbox]';

const browser = acknowledgeStyleNotices(await chromium.launch({ executablePath: findChromium() }));
try {
  const errors: string[] = [];
  const page = await browser.newPage({ viewport: { width: 1400, height: 1000 } });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.location().url)) errors.push(`${m.text()} ${m.location().url}`); });
  await page.goto(`${base}/?today=2026-12-04#Vayishlach/0/KOHEN`);
  await page.evaluate(() => localStorage.removeItem('tt.picker'));
  await page.reload();
  await page.waitForSelector('.hebrew .w', { timeout: 30000 });

  await section('A controls', async () => {
    await openDialog(page);
    const opts = await page.$$eval(`${CYCLE} option`, (els) => els.map((e) => e.textContent));
    check(JSON.stringify(opts) === JSON.stringify(['Annual (Complete) reading', 'Triennial reading - year 1', 'Triennial reading - year 2',
      'Triennial reading - year 3']), 'the dropdown lists Annual and the three years, in order', opts);
    check(await page.$eval(CYCLE, (e) => (e as HTMLSelectElement).selectedOptions[0].textContent) === 'Annual (Complete) reading', 'Annual by default', null);
    check(!(await page.isChecked(BOX)), '"Use annual maftir" unticked by default', null);
    // the picker opens on the first row after today, not the open reading's (2b04856, reference b8 1a/1b, OBSERVED.md
    // "Picker tie-breaks"; merge e638e94): on 4-Dec-2026 that is Vayeishev 5-Dec-2026. Pick Vayishlach by hand.
    check(await selectedRow(page) === 'Vayeishev | 5-Dec-2026', 'opens on the row after today: Vayeishev 5-Dec-2026', await selectedRow(page));
    await clickRow(page, 'Vayishlach', '28-Nov-2026');
    check(await selectedRow(page) === 'Vayishlach | 28-Nov-2026' && await selectedOption(page) === 'Shabbat', 'Vayishlach 28-Nov-2026, "Shabbat"', await selectedOption(page));
  });

  await section('B year 2', async () => {
    await page.selectOption(CYCLE, { label: 'Triennial reading - year 2' });
    check(await selectedOption(page) === 'Shabbat Triennial year 2', 'the Shabbat line is renamed and stays selected', await selectedOption(page));
    const d = await details(page);
    check(d[0] === 'Vayishlach: Shabbat Triennial year 2' && d[1] === 'Torah', 'Details header', d.slice(0, 2));
    check(d[3] === (red ? 'Kohen: GEN34:1-34:5' : 'Kohen: GEN34:1-34:4') && d.at(-1) === 'Maftir: GEN35:12-35:15',
      `Details: year 2's third${red ? ' (--red: expects the wrong Kohen)' : ''}`, [d[3], d.at(-1)]);
    await clickRow(page, 'Vayeishev', '5-Dec-2026');
    const v = await details(page);
    check(await selectedOption(page) === 'Shabbat Triennial year 2: Chanukah Day 1' && v[3] === 'Kohen: GEN38:1-38:5' && v.at(-1) === 'Maftir: NUM7:1-7:17',
      'Vayeishev 5-Dec-2026: "Shabbat Triennial year 2: Chanukah Day 1", Chanukah Maftir', [await selectedOption(page), v[3], v.at(-1)]);
    await shot(page, 'vayeishev-year2', '.sr');
    const afternoon = await page.$$eval('.sr-opts .sr-row', (els) => els.map((e) => e.textContent!.trim()));
    check(afternoon.includes('Shabbat afternoon (Mikeitz)') && afternoon.includes('Weekday'), 'afternoon and Weekday lines unchanged', afternoon.slice(0, 3));
  });

  await section('C annual maftir box', async () => {
    await page.check(BOX);
    check((await details(page)).at(-1) === 'Maftir: NUM7:1-7:17', 'Vayeishev Chanukah: the box changes nothing', (await details(page)).at(-1));
    await clickRow(page, 'Vayishlach', '28-Nov-2026');
    check((await details(page)).at(-1) === 'Maftir: GEN36:40-36:43', 'Vayishlach year 2 + box: Maftir GEN36:40-36:43', (await details(page)).at(-1));
    await shot(page, 'vayishlach-year2-annual-maftir', '.sr');
    await page.uncheck(BOX);
    check((await details(page)).at(-1) === 'Maftir: GEN35:12-35:15', 'unticked: the year\'s own Maftir again', (await details(page)).at(-1));
  });

  await section('D open year 2', async () => {
    await page.click('.sr-act:has-text("Open")');
    await waitClosed(page);
    await page.waitForSelector('.hebrew .w', { timeout: 30000 });
    const h = await hash(page);
    check(/^#Vayishlach\/\d+\/KOHEN$/.test(h) && h !== '#Vayishlach/0/KOHEN', 'Open: a year-2 option, no /annual', h);
    const t = await tabs(page);
    check(t.length === 8 && /34:1/.test(t[0]) && /35:12/.test(t[7]), 'eight tabs: Rishon at 34:1 … Maftir at 35:12', t);
    await shot(page, 'year2-tabs', 'nav.tabs');
    await openDialog(page);
    check(await page.$eval(CYCLE, (e) => (e as HTMLSelectElement).selectedOptions[0].textContent) === 'Triennial reading - year 2', 'the year is remembered', null);
    check(await selectedRow(page) === 'Vayeishev | 5-Dec-2026' && await selectedOption(page) === 'Shabbat Triennial year 2: Chanukah Day 1',
      'and it reopens on the row after today, in year 2 (b8 1a/1b)', [await selectedRow(page), await selectedOption(page)]);
  });

  await section('E open with the box', async () => {
    await clickRow(page, 'Vayishlach', '28-Nov-2026');
    check(await selectedOption(page) === 'Shabbat Triennial year 2', 'Vayishlach year 2 picked again', await selectedOption(page));
    await page.check(BOX);
    await page.click('.sr-act:has-text("Open")');
    await waitClosed(page);
    await page.waitForSelector('.hebrew .w', { timeout: 30000 });
    const h = await hash(page);
    check(/^#Vayishlach\/\d+\/KOHEN\/annual$/.test(h), 'the address ends in /annual', h);
    const t = await tabs(page);
    check(t.length === 8 && /34:1/.test(t[0]) && /36:40/.test(t[7]), 'the Maftir tab is the annual one (36:40)', t);
    await shot(page, 'year2-annual-maftir-tabs', 'nav.tabs');
    await page.reload();
    await page.waitForSelector('.hebrew .w', { timeout: 30000 });
    const t2 = await tabs(page);
    check(JSON.stringify(t2) === JSON.stringify(t) && await hash(page) === h, 'a reload keeps it', t2.at(-1));
    await openDialog(page);
    check(await page.isChecked(BOX), 'the box is remembered', await page.evaluate(() => localStorage.getItem('tt.picker')));
    await page.keyboard.press('Escape');
  });

  check(errors.length === 0, 'no page errors', errors);
} finally {
  await browser.close();
}
if (failures.length) { console.log(`\n${failures.length} FAILED:\n  ${failures.join('\n  ')}`); process.exit(1); }
console.log('\nall passed');
