// End-to-end check of the M7 "Select reading" dialog in Playwright's cached headless Chromium.
// Usage: start a dev server on a free port (never the user's 5199), e.g.
//   nice -19 npx vite --port 5188 --strictPort --host 127.0.0.1 &
//   nice -19 npx tsx scripts/m7-picker-e2e.ts [baseUrl] [--shots]
// The page is opened with ?today=2026-12-04, the day of the reference's captures (shots/m7/, reference msgs 50598, 50599).
// Checks:
//  A. Toolbar "Readings" opens "Select reading": range 14-Nov.-2025 .. 24-Dec.-2027, Vayeishev 5-Dec-2026 selected,
//     its preselected option and Details; the list starts under "B'reisheet/Genesis" with Chayei Sarah (r1 p01); the
//     header stays pinned when the list scrolls; holiday rows are red.
//  B. −year / +year / Today move the range (r8-*-range.png). B2: ±year from a clicked parasha row, the range kept across
//     Cancel and reopen (reference batch 22 item 1).
//  C. In Israel: Pesach 2-Apr-2026 > 8-Apr-2026 (r2); Holidays only follows the mode (r3, msg 50599); Tehillim: four
//     rows, Day 24 preselected on first open (r4); Megillot: one row, five megillot (r7).
//  D. The mode and filter survive a reload.
//  E. Double-click an option opens it (Mishpatim, "Shabbat Shekalim") and closes the dialog; Escape closes too.
//  F. (port-only) Browse all readings… opens a triennial option. A, B also check focus, keyboard and scroll-into-view.
// With --shots, writes docs/evidence/m7-*.png (ours) and m7-side-*.png (the original's shot beside ours).
// Exits non-zero on any failure.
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

const base = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'http://127.0.0.1:5188';
const shots = process.argv.includes('--shots');
const EVID = path.resolve(import.meta.dirname, '../docs/evidence');
const ORIG = path.join(process.env.TT_SHOTS_DIR ?? '$TT_HANDOFF/shots', 'm7');
const failures: string[] = [];
const check = (ok: boolean, what: string, detail: unknown) => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${what}: ${JSON.stringify(detail)}`);
  if (!ok) failures.push(what);
};
async function section(name: string, f: () => Promise<void>) {
  try { await f(); } catch (e) { check(false, `${name} (threw)`, (e as Error).message.split('\n')[0]); }
}

/** The original's shot beside ours, both at the same height, as one PNG. */
async function side(orig: string, ours: string, out: string) {
  if (!shots) return;
  if (!fs.existsSync(orig)) { check(false, `reference shot exists: ${orig}`, null); return; }
  const b64 = (f: string) => `data:image/png;base64,${fs.readFileSync(f).toString('base64')}`;
  const p = await browser.newPage({ viewport: { width: 2100, height: 700 } });
  await p.setContent(`<body style="margin:0;display:flex;gap:16px;background:#888;padding:8px;font:14px sans-serif">
    <figure style="margin:0"><img src="${b64(orig)}" style="height:500px"><figcaption>original: ${path.basename(path.dirname(orig))}/${path.basename(orig)}</figcaption></figure>
    <figure style="margin:0"><img src="${b64(ours)}" style="height:500px"><figcaption>ours: ${path.basename(ours)}</figcaption></figure></body>`);
  await p.waitForLoadState('load');
  await p.screenshot({ path: out, fullPage: true });
  await p.close();
}
/** Ours: the dialog's top 500px (as the reference's 1000x500 captures), or the left list (as r1/r3's 380x460 crops). */
async function shot(page: Page, name: string, what: 'dialog' | 'list', orig?: string) {
  if (!shots) return;
  const f = path.join(EVID, `m7-${name}.png`);
  if (what === 'dialog') {
    const b = (await page.locator('.sr').boundingBox())!;
    await page.screenshot({ path: f, clip: { x: b.x, y: b.y, width: b.width, height: Math.min(500, b.height) } });
  } else {
    await page.locator('.sr-list').first().screenshot({ path: f });
  }
  if (orig) await side(path.join(ORIG, orig), f, path.join(EVID, `m7-side-${name}.png`));
}

const rowsText = (page: Page) =>
  page.$$eval('.sr-col:first-child .sr-row', (els) => els.map((e) => `${e.querySelector('.sr-label')!.textContent} | ${e.querySelector('.sr-date')!.textContent}`));
const selectedRow = (page: Page) => page.$eval('.sr-col:first-child .sr-row.on', (e) =>
  `${e.querySelector('.sr-label')!.textContent} | ${e.querySelector('.sr-date')!.textContent}`);
const options = (page: Page) => page.$$eval('.sr-opts .sr-row', (els) => els.map((e) => e.textContent!.trim()));
const selectedOption = (page: Page) => page.$eval('.sr-opts .sr-row.on', (e) => e.textContent!.trim());
const range = async (page: Page) => [await page.textContent('[data-testid=range-from]'), await page.textContent('[data-testid=range-to]')];
const openDialog = async (page: Page) => {
  await page.click('.toolbar button:has-text("Readings")');
  await page.waitForSelector('.sr .sr-row.on', { timeout: 15000 });
};
/** Whether the selected left-list row is fully inside the list's visible area (and below the pinned header). */
const rowVisible = (page: Page) => page.evaluate(() => {
  const l = document.querySelector('.sr-col:first-child .sr-list')!, on = l.querySelector('.sr-row.on');
  if (!on) return false;
  const a = l.getBoundingClientRect(), b = on.getBoundingClientRect(), h = l.querySelector('.sr-head')!.getBoundingClientRect().height;
  return b.top >= a.top + h - 1 && b.bottom <= a.bottom + 1;
});
/**
 * The list's own choice of row, once it has landed. A new list (range, mode, filter) or Today selects its opening row in
 * an effect that runs after the next paint (SelectReading's useEffect on [rows, recentre]); a click resolves before
 * that, so a read straight after it saw the row selected before (5-30 ms unloaded; under sweep load the old row was
 * read, tt-kdb). Waits up to 10 s for `want` selected and fully in view (as rowVisible); returns what is there then.
 */
async function listChose(page: Page, want: string) {
  await page.waitForFunction((w) => {
    const l = document.querySelector('.sr-col:first-child .sr-list'), on = l?.querySelector('.sr-row.on');
    if (!l || !on || `${on.querySelector('.sr-label')!.textContent} | ${on.querySelector('.sr-date')!.textContent}` !== w) return false;
    const a = l.getBoundingClientRect(), b = on.getBoundingClientRect(), h = l.querySelector('.sr-head')!.getBoundingClientRect().height;
    return b.top >= a.top + h - 1 && b.bottom <= a.bottom + 1;
  }, want, { timeout: 10000 }).catch(() => null);
  const row = await selectedRow(page).catch(() => null), visible = await rowVisible(page);
  return { ok: row === want && visible, row, visible };
}
const clickRow = (page: Page, label: string, date: string) =>
  page.locator('.sr-col:first-child .sr-row', { has: page.locator('.sr-label', { hasText: new RegExp(`^${label.replace(/[+()]/g, '\\$&')}$`) }) })
    .filter({ has: page.locator('.sr-date', { hasText: date }) }).click();

const browser = acknowledgeStyleNotices(await chromium.launch({ executablePath: findChromium() }));
try {
  const errors: string[] = [];
  const page = await browser.newPage({ viewport: { width: 1400, height: 1000 } });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.location().url)) errors.push(`${m.text()} ${m.location().url}`); });
  const url = `${base}/?today=2026-12-04#${encodeURIComponent("B'reisheet")}/0/KOHEN`;
  await page.goto(url);
  await page.evaluate(() => localStorage.removeItem('tt.picker'));
  await page.reload();
  await page.waitForSelector('.hebrew .w', { timeout: 30000 });

  await section('A open', async () => {
    await openDialog(page);
    check(await page.textContent('.sr-title') === 'Select reading', 'title bar "Select reading"', await page.textContent('.sr-title'));
    const r = await range(page);
    check(r[0] === '14-Nov.-2025' && r[1] === '24-Dec.-2027', 'range 14-Nov.-2025 .. 24-Dec.-2027 (picker shots)', r);
    // The open reading (B'reisheet) plays no part (b8 1a): no row holds 4-Dec-2026, so the next Shabbat's row.
    check(await selectedRow(page) === 'Vayeishev | 5-Dec-2026', 'the next Shabbat, Vayeishev 5-Dec-2026, is selected (b8 1a)', await selectedRow(page));
    check(await rowVisible(page), 'and scrolled into view', null);
    check(await page.evaluate(() => document.activeElement?.getAttribute('role')) === 'listbox', 'focus starts in the left list', null);
    await clickRow(page, "B'reisheet", '10-Oct-2026');
    check(await page.isChecked('input[name=sr-locale] >> nth=1'), 'In Diaspora by default', null);
    check(await selectedOption(page) === 'Shabbat', "B'reisheet 10-Oct-2026 preselects \"Shabbat\" (r5)", await selectedOption(page));
    const det = await page.textContent('[data-testid=details]') ?? '';
    check(/^B'reisheet: .*\nTorah\n-{21}\nKohen: GEN1:1-/.test(det), 'Details: heading, type, rule, Kohen GEN1:1', det.split('\n').slice(0, 4));
    const rows = await rowsText(page);
    check(rows[0] === 'Chayei Sarah | 15-Nov-2025' && rows.at(-1) === 'Vayishlach | 18-Dec-2027', 'first and last rows (r1)', [rows[0], rows.at(-1)]);
    const heads = await page.$$eval('.sr-col:first-child .sr-head', (e) => e.map((x) => x.textContent));
    check(heads[0] === "B'reisheet/Genesis" && heads.length === 11, '11 book headers, first Genesis', heads);
    const red = await page.$eval('.sr-row.red .sr-label', (e) => getComputedStyle(e).color);
    const black = await page.$eval('.sr-row:not(.red) .sr-label', (e) => getComputedStyle(e).color);
    check(red !== black && /^rgb\(2[0-5]\d, [4-9]\d, [6-9]\d\)$/.test(red), 'holiday rows are red, parshiot are not', [red, black]);
    // Scroll to the top: header pinned while rows scroll under it.
    await page.$eval('.sr-col:first-child .sr-list', (l) => { l.scrollTop = 0; });
    await shot(page, 'r1-list-top', 'list', 'r1-diaspora-all/p01.png');
    await page.$eval('.sr-col:first-child .sr-list', (l) => { l.scrollTop = 150; });
    const pinned = await page.evaluate(() => {
      const l = document.querySelector('.sr-col:first-child .sr-list')!, h = l.querySelector('.sr-head')!;
      return Math.round(h.getBoundingClientRect().top - l.getBoundingClientRect().top);
    });
    check(pinned <= 1, 'the book header stays pinned at the top while scrolling', pinned);
    await shot(page, 'r1-dialog', 'dialog');
    await clickRow(page, 'Vayeishev', '5-Dec-2026');
    check(await selectedRow(page) === 'Vayeishev | 5-Dec-2026', 'click selects a row', await selectedRow(page));
    const opts = await options(page);
    check(opts[0] === 'Shabbat: Chanukah Day 1' && await selectedOption(page) === 'Shabbat: Chanukah Day 1',
      'Vayeishev 5-Dec-2026: "Shabbat: Chanukah Day 1", preselected', opts.slice(0, 3));
    await page.locator('.sr-opts .sr-row', { hasText: 'Weekday' }).first().click();
    check((await page.textContent('[data-testid=details]'))!.startsWith('Vayeishev: Weekday'), 'click an option: Details follows', (await page.textContent('[data-testid=details]'))!.split('\n')[0]);
  });

  await section('B range', async () => {
    await page.click('button[aria-label="Previous year"]');
    // the original's range since door17's ±year rule (tt-1s3, OBSERVED.md reference batch 17 item 1; merge 2a6e789): the
    // centre is Vayeishev 13-Dec-2025, the selected row's reading a year back (the old KNOWN GAP was 25-Nov .. 4-Jan)
    check(JSON.stringify(await range(page)) === JSON.stringify(['23-Nov.-2024', '2-Jan.-2027']),
      '−year: 23-Nov.-2024 .. 2-Jan.-2027 (the original\'s, r8)', await range(page));
    for (let i = 0; i < 4; i++) await page.click('button[aria-label="Next year"]');
    check(JSON.stringify(await range(page)) === JSON.stringify(['12-Nov.-2028', '22-Dec.-2030']), '+3: 12-Nov.-2028 .. 22-Dec.-2030 (r8-2029-range)', await range(page));
    const y3 = await listChose(page, 'Chanukah | 2-Dec-2029 > 9-Dec-2029');
    check(y3.row === 'Chanukah | 2-Dec-2029 > 9-Dec-2029', 'the centre row is selected: Chanukah 2-Dec-2029 (r8-2029)', y3.row);
    check(y3.visible, 'and scrolled into view after +year', null);
    if (shots) {
      const f = path.join(EVID, 'm7-r8-2029-range.png');
      const a = (await page.locator('button[aria-label="Previous year"]').boundingBox())!, b = (await page.locator('button[aria-label="Next year"]').boundingBox())!;
      await page.screenshot({ path: f, clip: { x: a.x - 4, y: a.y - 14, width: b.x + b.width - a.x + 8, height: a.height + 28 } });
      await side(path.join(ORIG, 'r8-2029-range.png'), f, path.join(EVID, 'm7-side-r8-2029-range.png'));
    }
    await page.click('.sr-btn:has-text("Today")');
    check(JSON.stringify(await range(page)) === JSON.stringify(['14-Nov.-2025', '24-Dec.-2027']), 'Today resets the range', await range(page));
    const t1 = await listChose(page, 'Vayeishev | 5-Dec-2026');
    check(t1.row === 'Vayeishev | 5-Dec-2026', 'and selects Vayeishev 5-Dec-2026, the centre row (r1)', t1.row);
    check(t1.visible, 'scrolled into view', null);
    await page.focus('.sr-col:first-child .sr-list');
    await page.keyboard.press('ArrowDown');
    check(await selectedRow(page) === 'Chanukah | 5-Dec-2026 > 12-Dec-2026', 'keyboard: ArrowDown selects the next row', await selectedRow(page));
    await page.keyboard.press('End');
    check(await selectedRow(page) === 'Vayishlach | 18-Dec-2027' && await rowVisible(page), 'keyboard: End selects and shows the last row', await selectedRow(page));
    await page.click('.sr-btn:has-text("Today")');
    const t2 = await listChose(page, 'Vayeishev | 5-Dec-2026');
    check(t2.ok, 'Today at offset 0 re-centres', t2);
  });

  // Reference batch 22 item 1 (shots/b22/1*.png; OBSERVED.md "reference batch 22"): a clicked parasha row, then ±year, goes to the
  // same parasha a year on or back, split or combined; the range is kept across Cancel and reopen.
  await section('B2 ±year from a clicked row (b22)', async () => {
    const step = async (btn: 'Next year' | 'Previous year', want: string[], row: string, what: string) => {
      await page.click(`button[aria-label="${btn}"]`);
      const chose = await listChose(page, row);
      const r = await range(page);
      check(JSON.stringify(r) === JSON.stringify(want) && chose.row === row, what, [r, chose.row]);
    };
    await clickRow(page, 'Vayakhel', '6-Mar-2027');
    await step('Next year', ['6-Mar.-2027', '14-Apr.-2029'], "Vayakhel+P'kudei | 25-Mar-2028", "Vayakhel 2027 +year → Vayakhel+P'kudei 2028 (b22 1c)");
    await step('Previous year', ['14-Feb.-2026', '25-Mar.-2028'], "P'kudei | 13-Mar-2027", "−year → P'kudei 13-Mar-2027, not Vayakhel (b22 1d)");
    await page.click('.sr-act:has-text("Cancel")');
    await openDialog(page);
    check(JSON.stringify(await range(page)) === JSON.stringify(['14-Feb.-2026', '25-Mar.-2028']), 'Cancel and reopen keep the range (b22)', await range(page));
    await clickRow(page, "Tazria+M'tzora", '18-Apr-2026');
    await step('Next year', ['21-Mar.-2026', '29-Apr.-2028'], "M'tzora | 17-Apr-2027", "Tazria+M'tzora 2026 +year → M'tzora 2027 (b22 1i)");
    await step('Next year', ['10-Apr.-2027', '19-May-2029'], "Tazria+M'tzora | 29-Apr-2028", "+year → Tazria+M'tzora 2028 (b22 1j, 1f)");
    await step('Previous year', ['21-Mar.-2026', '29-Apr.-2028'], "M'tzora | 17-Apr-2027", "−year → M'tzora 17-Apr-2027 (b22 1g)");
    await page.click('.sr-btn:has-text("Today")');
    check(JSON.stringify(await range(page)) === JSON.stringify(['14-Nov.-2025', '24-Dec.-2027']), 'Today restores the range', await range(page));
  });

  await section('C modes and filters', async () => {
    await page.click('.sr-locale label:has-text("In Israel") input');
    const il = await rowsText(page);
    check(il.includes('Pesach | 2-Apr-2026 > 8-Apr-2026') && !il.some((x) => x.startsWith('Simchat Torah')), 'Israel: Pesach to 8-Apr, no Simchat Torah (r2)', il.filter((x) => /^Pesach/.test(x)));
    await page.click('.sr-tab:has-text("Holidays only") input');
    const hol = await rowsText(page);
    const heads = await page.$$eval('.sr-col:first-child .sr-head', (e) => e.map((x) => x.textContent));
    check(JSON.stringify(heads) === '["Holidays"]', 'Holidays only: one "Holidays" header', heads);
    check(hol.includes('Shavuot | 22-May-2026') && hol.includes('Pesach | 22-Apr-2027 > 28-Apr-2027') && !hol.some((x) => x.startsWith('Simchat Torah')),
      'Holidays only follows the mode (Israel; door msg 50599)', hol.filter((x) => /^(Shavuot|Pesach)/.test(x)));
    const ch = await listChose(page, 'Chanukah | 5-Dec-2026 > 12-Dec-2026');
    check(ch.ok, 'Holidays only opens on Chanukah', ch);
    await page.$eval('.sr-col:first-child .sr-list', (l) => { l.scrollTop = 0; });
    await shot(page, 'r3-israel-holidays', 'list', 'r3-israel-holidays/p01.png');
    await page.click('.sr-tab:has-text("Tehillim") input');
    check(JSON.stringify(await rowsText(page)) === JSON.stringify(['Daily Tehillim (complete each month) | ', 'Daily Tehillim (complete each week) | ',
      'Tehillim by Chapter | ', 'Tehillim by Book | ']), 'Tehillim: four rows (r4)', await rowsText(page));
    await listChose(page, 'Daily Tehillim (complete each month) | '); // the list's opening row, its option with it
    check(await selectedOption(page) === 'Tehillim Day 24', 'first open preselects today: Day 24 (msg 50598)', await selectedOption(page));
    await clickRow(page, 'Daily Tehillim (complete each month)', '');
    check(await selectedOption(page) === 'Tehillim Day 1', 'clicked again: Day 1 (r4 month-preselected)', await selectedOption(page));
    await shot(page, 'r4-month', 'dialog', 'r4/month-preselected.png');
    await clickRow(page, 'Daily Tehillim (complete each week)', '');
    check(await selectedOption(page) === 'Tehillim Sunday', 'weekly: Sunday', await selectedOption(page));
    await shot(page, 'r4-week', 'dialog', 'r4/week-a.png');
    await page.click('.sr-tab:has-text("Megillot only") input');
    check(JSON.stringify(await rowsText(page)) === JSON.stringify(['Megillot | ']), 'Megillot: one row (r7)', await rowsText(page));
    check(JSON.stringify(await options(page)) === JSON.stringify(['Megillat Esther', 'Megillat Ruth', 'Shir HaShirim (Song of Songs)',
      'Kohelet (Ecclesiastes)', 'Eichah (Lamentations)']), 'five megillot, Esther first', await options(page));
    await shot(page, 'r7-megillot-israel', 'dialog', 'r7-megillot-israel.png');
  });

  await section('D prefs survive a reload', async () => {
    await page.keyboard.press('Escape');
    check(await page.locator('.sr').count() === 0, 'Escape closes the dialog', null);
    await page.reload();
    await page.waitForSelector('.hebrew .w', { timeout: 30000 });
    await openDialog(page);
    check(await page.isChecked('.sr-locale label:has-text("In Israel") input') && await page.isChecked('.sr-tab:has-text("Megillot only") input'),
      'In Israel and Megillot only are remembered', await page.evaluate(() => localStorage.getItem('tt.picker')));
  });

  await section('E open a reading', async () => {
    await page.click('.sr-locale label:has-text("In Diaspora") input');
    await page.click('.sr-tab:has-text("All Readings") input');
    await clickRow(page, 'Mishpatim', '14-Feb-2026');
    check(await selectedOption(page) === 'Shabbat Shekalim', 'Mishpatim 14-Feb-2026 preselects "Shabbat Shekalim" (r5 pg02-r06)', await selectedOption(page));
    await shot(page, 'mishpatim-shekalim', 'dialog');
    await page.locator('.sr-opts .sr-row.on').dblclick();
    await page.waitForFunction(() => !document.querySelector('.sr'), null, { timeout: 10000 });
    const hash = decodeURIComponent(await page.evaluate(() => location.hash));
    // the date-specific Maftir (Shabbat Shekalim) rides on the address as its option index (gv, tt-0gv)
    check(/^#Mishpatim\/\d+\/KOHEN(\/\d+)?$/.test(hash), 'double-click opens Mishpatim and closes the dialog', hash);
    await page.waitForSelector('.hebrew .w', { timeout: 30000 });
    await openDialog(page);
    await page.click('.sr-act:has-text("Cancel")');
    check(await page.locator('.sr').count() === 0, 'Cancel closes the dialog', null);
  });

  await section('F browse all readings (port-only)', async () => {
    await openDialog(page);
    await page.click('.sr-browse');
    await page.click('.sr-bcol[aria-label=Readings] button:text-is("Vayakhel")');
    await shot(page, 'browse-all', 'dialog');
    await page.click('.sr-bcol[aria-label=Options] button:has-text("Shabbat Triennial year 2") >> nth=0');
    await page.waitForFunction(() => !document.querySelector('.sr'), null, { timeout: 10000 });
    const hash = decodeURIComponent(await page.evaluate(() => location.hash));
    check(/^#Vayakhel\/\d+\//.test(hash), 'a triennial option opens from Browse all readings', hash);
  });

  check(errors.length === 0, 'no page errors', errors);
} finally {
  await browser.close();
}
if (failures.length) { console.log(`\n${failures.length} FAILED:\n  ${failures.join('\n  ')}`); process.exit(1); }
console.log('\nall passed');
