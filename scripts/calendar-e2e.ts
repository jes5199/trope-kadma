// End-to-end check of the Jewish Calendar dialog (tt-9n3) in Playwright's cached headless Chromium.
// Usage: start a dev server on a free port (never the user's 5199), e.g.
//   nice -19 npx vite --port 5187 --strictPort --host 127.0.0.1 &
//   nice -19 npx tsx scripts/calendar-e2e.ts [baseUrl] [--shots]
// The page is opened with ?today=2026-12-04. Checks: Select reading's Calendar button opens the calendar on the
// selected reading's month (Pesach 2026, as shots/j9w/j9w-3-calendar.png), the header, a cell's labels, the Month and
// Year arrows, Today, Open reading centring the range on the day and selecting its row and the row's first option (then Open opens it), and
// Escape closing the calendar only. With --shots, writes docs/evidence/calendar-apr2026.png and
// calendar-side-apr2026.png (the original's shot beside ours). Exits non-zero on any failure.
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

const base = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'http://127.0.0.1:5187';
const shots = process.argv.includes('--shots');
const EVID = path.resolve(import.meta.dirname, '../docs/evidence');
const ORIG = path.join(process.env.TT_SHOTS_DIR ?? '$TT_HANDOFF/shots', 'j9w', 'j9w-3-calendar.png');
const failures: string[] = [];
const check = (ok: boolean, what: string, detail: unknown) => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${what}: ${JSON.stringify(detail)}`);
  if (!ok) failures.push(what);
};
async function section(name: string, f: () => Promise<void>) {
  try { await f(); } catch (e) { check(false, `${name} (threw)`, (e as Error).message.split('\n')[0]); }
}

const header = async (page: Page) =>
  `${await page.textContent('[data-testid=cal-title]')} / ${await page.textContent('[data-testid=cal-hebrew]')}`;
const selDay = (page: Page) => page.$eval('.cal-cell.on', (e) => (e as HTMLElement).dataset.day);
const cellText = (page: Page, d: number) =>
  page.$eval(`.cal-cell[data-day="${d}"]`, (e) => [...e.children].map((c) => c.textContent).filter(Boolean).join(' | '));
const selectedRow = (page: Page) => page.$eval('.sr-col:first-child .sr-row.on', (e) =>
  `${e.querySelector('.sr-label')!.textContent} | ${e.querySelector('.sr-date')!.textContent}`);
const selectedOption = (page: Page) => page.$eval('.sr-opts .sr-row.on', (e) => e.textContent!.trim());
/** The row the list chose, once it is `want`: the picker selects it in a useEffect, after the next paint (tt-kdb, as
 *  m7-picker's listChose), so a read straight after the click can see the row selected before. 10 s, then read. */
const listChose = async (page: Page, want: string) => {
  await page.waitForFunction((w) => {
    const on = document.querySelector('.sr-col:first-child .sr-row.on');
    return !!on && `${on.querySelector('.sr-label')!.textContent} | ${on.querySelector('.sr-date')!.textContent}` === w;
  }, want, { timeout: 10000 }).catch(() => null);
  return selectedRow(page).catch(() => null);
};
const openPicker = async (page: Page) => {
  await page.click('.toolbar button:has-text("Readings")');
  await page.waitForSelector('.sr .sr-row.on', { timeout: 15000 });
};
const openCalendar = async (page: Page) => {
  await page.locator('.sr-col:first-child .sr-row', { has: page.locator('.sr-date', { hasText: /^2-Apr-2026 > / }) }).click();
  await page.click('.sr-btn:has-text("Calendar")');
  await page.waitForSelector('.cal .cal-cell.on', { timeout: 10000 });
};

const browser = acknowledgeStyleNotices(await chromium.launch({ executablePath: findChromium() }));
try {
  const errors: string[] = [];
  const page = await browser.newPage({ viewport: { width: 1600, height: 1200 } });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.location().url)) errors.push(`${m.text()} ${m.location().url}`); });
  await page.goto(`${base}/?today=2026-12-04#${encodeURIComponent("B'reisheet")}/0/KOHEN`);
  await page.evaluate(() => localStorage.removeItem('tt.picker'));
  await page.reload();
  await page.waitForSelector('.hebrew .w', { timeout: 30000 });

  await section('open from the button', async () => {
    await openPicker(page);
    await openCalendar(page);
    check(await header(page) === 'Apr. 2026 / Nisan 5786/Iyyar 5786', 'header', await header(page));
    check(await selDay(page) === '2', 'opens on the selected reading\'s day (2 Apr, Pesach Day 1)', await selDay(page));
    const c18 = await cellText(page, 18);
    check(c18 === "1 Iyyar18 | Eve Omer 17 | Tazria+M'tzora | Rosh Chodesh", 'cell 18-Apr-2026', c18);
    const c4 = await cellText(page, 4);
    check(c4 === '17 Nisan4 | Eve Omer 3 | Pesach intermed. 1', 'cell 4-Apr-2026', c4);
    const magenta = await page.$eval('.cal-cell[data-day="4"] .cal-bottom', (e) => getComputedStyle(e).color);
    check(magenta === 'rgb(130, 38, 144)', 'Pesach intermed. 1 is magenta', magenta);
    if (shots) {
      fs.mkdirSync(EVID, { recursive: true });
      const ours = path.join(EVID, 'calendar-apr2026.png');
      await page.screenshot({ path: ours });
      const b64 = (f: string) => `data:image/png;base64,${fs.readFileSync(f).toString('base64')}`;
      const p = await browser.newPage({ viewport: { width: 2100, height: 800 } });
      await p.setContent(`<body style="margin:0;display:flex;gap:16px;background:#888;padding:8px;font:14px sans-serif">
        <figure style="margin:0"><img src="${b64(ORIG)}" style="height:750px"><figcaption>original: j9w/j9w-3-calendar.png</figcaption></figure>
        <figure style="margin:0"><img src="${b64(ours)}" style="height:750px"><figcaption>ours: calendar-apr2026.png</figcaption></figure></body>`);
      await p.waitForLoadState('load');
      await p.screenshot({ path: path.join(EVID, 'calendar-side-apr2026.png'), fullPage: true });
      await p.close();
    }
  });

  await section('arrows and Today', async () => {
    await page.click('.cal [aria-label="Next month"]');
    check(await header(page) === 'May 2026 / Iyyar 5786/Sivan 5786' && await selDay(page) === '1', 'Next month, its 1st selected', [await header(page), await selDay(page)]);
    await page.click('.cal [aria-label="Next year"]');
    check((await header(page)).startsWith('May 2027 / '), 'Next year', await header(page));
    await page.click('.cal [aria-label="Previous year"]');
    await page.click('.cal [aria-label="Previous month"]');
    check(await header(page) === 'Apr. 2026 / Nisan 5786/Iyyar 5786', 'Previous year, Previous month', await header(page));
    await page.click('.cal-today');
    check(await header(page) === 'Dec. 2026 / Kislev 5787/Tevet 5787' && await selDay(page) === '4', 'Today', [await header(page), await selDay(page)]);
    await page.focus('.cal-grid'); // the arrow keys belong to the grid; Today keeps the focus
    await page.keyboard.press('ArrowLeft');
    check(await selDay(page) === '3', 'ArrowLeft moves the day', await selDay(page));
  });

  await section('Escape', async () => {
    await page.keyboard.press('Escape');
    check(await page.locator('.cal').count() === 0 && await page.locator('.sr').count() === 1, 'Escape closes the calendar only', null);
    // The focus goes back in the Calendar's effect cleanup, which Preact 11 runs after the next paint, not at the
    // unmount (tt-kdb: read at once, under load it was still on <body>): wait for it (5 s), then judge.
    await page.waitForFunction(() => document.activeElement?.textContent === '▦Calendar', null, { timeout: 5000 }).catch(() => null);
    const focus = await page.evaluate(() => document.activeElement === document.body ? '<body>' : document.activeElement?.textContent);
    check(focus === '▦Calendar', 'focus back on the Calendar button', focus);
  });

  await section('Open reading', async () => {
    await openCalendar(page);
    // shots/9n3/9n3-3a-apr6-selected.png and 9n3-3b-after-open.png (reference msg 50692)
    await page.click('.cal-cell[data-day="6"]');
    await page.click('.cal-act:has-text("Open reading")');
    check(await page.locator('.cal').count() === 0 && await page.locator('.sr').count() === 1,
      'Open reading closes the calendar and opens no reading', null);
    const range = [await page.textContent('[data-testid=range-from]'), await page.textContent('[data-testid=range-to]')];
    check(range.join(' ') === '17-Mar.-2025 26-Apr.-2027', 'the range is centred on the day', range);
    const row = await listChose(page, 'Pesach | 2-Apr-2026 > 9-Apr-2026');
    check(row === 'Pesach | 2-Apr-2026 > 9-Apr-2026', 'its row is selected', row);
    check(await selectedOption(page) === 'Diaspora - Day 1 (Weekday)', 'the row\'s first option is selected', await selectedOption(page));
    await page.click('.sr-act:has-text("Open")');
    await page.waitForFunction(() => !document.querySelector('.sr'), null, { timeout: 10000 });
    const hash = decodeURIComponent(await page.evaluate(() => location.hash));
    check(/^#Pesach\/\d+\//.test(hash), 'Open then opens Pesach', hash);
    await page.waitForSelector('.hebrew .w', { timeout: 30000 });
    const title = await page.evaluate(() => document.body.innerText.includes('Day 1'));
    check(title, 'the reading shown is Day 1', title);
  });

  check(errors.length === 0, 'no page errors', errors);
} finally {
  await browser.close();
}
if (failures.length) { console.log(`\n${failures.length} FAILED:\n  ${failures.join('\n  ')}`); process.exit(1); }
console.log('\nall passed');
