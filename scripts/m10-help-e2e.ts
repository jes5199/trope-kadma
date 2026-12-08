// End-to-end check of M10 Help (the built-in user guide) in Playwright's cached headless Chromium.
// Usage: start a dev server on a free port (never the user's 5199), e.g.
//   nice -19 npx vite --port 5186 --strictPort --host 127.0.0.1 &
//   nice -19 npx tsx scripts/m10-help-e2e.ts [baseUrl] [--shots]
// Checks (shots/melodyhelp/panel-help-button-opens-users-guide.png):
//  A. What you hear ▸ Help opens the guide titled "TropeTrainer(tm) software Installation and User's Guide": 7 chapters,
//     only "Viewing and Hearing readings" expanded, "Adjusting Audio options" selected, its page shown with every image
//     loaded.
//  B. A link on a page (TropeTrainer Main Window, a UTF-16 page) opens its target inside the viewer: the TOC selection
//     follows, no href reaches the DOM, Back returns.
//  C. Index tab: 52 rows, one per entry, duplicates kept (b17 5-help-index-tab.png); a keyword opens its page.
//  D. What you see ▸ Help opens at "Adjusting Viewing options"; the toolbar's Help menu ▸ Help for this window at
//     "TropeTrainer Main Window" (b17 5c); Manage
//     sections ▸ Help opens over that dialog at "Managing Aliyot and Chapters", and Escape closes the guide only; the
//     Tutor dialog's Help opens at "Opening a tutorial".
//  Also: non-modal (reference batch 17 item 4): the reading, Play and Stop stay usable while the guide is open; closing it
//  returns focus to the panel's toolbar button.
// With --shots, writes docs/evidence/m10-*.png (ours) and m10-side-*.png (the original's shot beside ours).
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

const base = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'http://127.0.0.1:5186';
const shots = process.argv.includes('--shots');
const EVID = path.resolve(import.meta.dirname, '../docs/evidence');
const ORIG = process.env.TT_SHOTS_DIR ?? '$TT_HANDOFF/shots';
const failures: string[] = [];
const check = (ok: boolean, what: string, detail: unknown) => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${what}: ${JSON.stringify(detail)}`);
  if (!ok) failures.push(what);
};
async function section(name: string, f: () => Promise<void>) {
  try { await f(); } catch (e) { check(false, `${name} (threw)`, (e as Error).message.split('\n')[0]); }
}

/** Ours, and the original's shot beside it (both scaled to the same height), as one PNG. */
async function side(orig: string, ours: string, out: string) {
  if (!shots || !fs.existsSync(orig)) return;
  const b64 = (f: string) => `data:image/png;base64,${fs.readFileSync(f).toString('base64')}`;
  const p = await browser.newPage({ viewport: { width: 2000, height: 900 } });
  await p.setContent(`<body style="margin:0;display:flex;gap:16px;background:#888;padding:8px;font:14px sans-serif">
    <figure style="margin:0"><img src="${b64(orig)}" style="height:820px"><figcaption>original: ${path.basename(orig)}</figcaption></figure>
    <figure style="margin:0"><img src="${b64(ours)}" style="height:820px"><figcaption>ours: ${path.basename(ours)}</figcaption></figure></body>`);
  await p.waitForLoadState('load');
  await p.screenshot({ path: out, fullPage: true });
  await p.close();
}
async function shot(page: Page, name: string, orig?: string) {
  if (!shots) return;
  const f = path.join(EVID, `m10-${name}.png`);
  await page.screenshot({ path: f });
  if (orig) await side(path.join(ORIG, orig), f, path.join(EVID, `m10-side-${name}.png`));
}

const selected = (page: Page) => page.$$eval('.hv-tree [role="treeitem"][aria-selected="true"]', (e) => e.map((x) => x.textContent?.trim()));
const expanded = (page: Page) => page.$$eval('.hv-tree .hv-ch[aria-expanded="true"]', (e) => e.map((x) => x.textContent?.replace(/^[+−]/, '').trim()));
const shown = (page: Page) => page.getAttribute('.hv-doc', 'data-page');
/** Waits for page `file` to be in the pane with every image decoded; returns the images that failed. */
async function pageReady(page: Page, file: string) {
  await page.waitForFunction((f) => document.querySelector('.hv-doc')?.getAttribute('data-page') === f, file, { timeout: 10000 });
  await page.waitForFunction(() => Array.from(document.querySelectorAll<HTMLImageElement>('.hv-doc img')).every((i) => i.complete), null, { timeout: 15000 });
  return page.$$eval('.hv-doc img', (e) => (e as HTMLImageElement[]).filter((i) => !i.naturalWidth).map((i) => i.getAttribute('src')));
}
async function openPanel(page: Page, label: string, panel: string) {
  await page.mouse.move(5, 600);
  await page.locator('.toolbar button', { hasText: label }).hover();
  await page.waitForSelector(panel, { timeout: 5000 });
}

const browser = acknowledgeStyleNotices(await chromium.launch({ executablePath: findChromium() }));
try {
  const errors: string[] = [];
  const bad: string[] = [];
  const page = await browser.newPage({ viewport: { width: 1600, height: 1200 } });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.location().url)) errors.push(`${m.text()} ${m.location().url}`); });
  // The one image the original's own folder lacks (iTunesExport-TT6.html names HebRec.jpg) is allowed to 404.
  page.on('response', (r) => { if (r.url().includes('/content/help/') && r.status() >= 400 && !/hebrec\.jpg$/.test(r.url())) bad.push(`${r.status()} ${r.url()}`); });
  await page.goto(`${base}/#${encodeURIComponent("B'reisheet")}/0/KOHEN`);
  await page.waitForSelector('.hebrew .w', { timeout: 60000 });
  await page.evaluate(() => document.fonts.ready);

  await section('A hear help', async () => {
    await openPanel(page, 'What you hear', '.hear-panel');
    // The panel's second Help button ("Melody Help" is the first, and has-text matches substrings).
    await page.locator('.hear-panel .hear-help-btn').nth(1).click();
    await page.waitForSelector('.hv[role="dialog"]', { timeout: 10000 });
    check((await page.textContent('.hv-titlebar span'))?.trim() === "TropeTrainer(tm) software Installation and User's Guide", 'titled as the original', await page.textContent('.hv-titlebar span'));
    const chapters = await page.$$eval('.hv-tree .hv-ch', (e) => e.map((x) => x.textContent?.replace(/^[+−]/, '').trim()));
    check(chapters.length === 7 && chapters[2] === 'Viewing and Hearing readings', '7 chapters, in the original\'s order', chapters);
    check(JSON.stringify(await expanded(page)) === JSON.stringify(['Viewing and Hearing readings']), 'only "Viewing and Hearing readings" is expanded', await expanded(page));
    const pages = await page.$$eval('.hv-tree .hv-pg', (e) => e.map((x) => x.textContent?.trim()));
    check(JSON.stringify(pages) === JSON.stringify(['TropeTrainer Main Window', 'Adjusting Viewing options', 'Adjusting Audio options', 'Managing Aliyot and Chapters']),
      'its four pages', pages);
    check(JSON.stringify(await selected(page)) === JSON.stringify(['Adjusting Audio options']), 'the selected TOC node is "Adjusting Audio options"', await selected(page));
    const failed = await pageReady(page, 'AudioSettings.html');
    check(failed.length === 0, 'every image on the page loads', failed);
    const n = await page.$$eval('.hv-doc img', (e) => e.length);
    check(n === 7, 'the page\'s 7 images', n);
    const text = (await page.textContent('.hv-doc')) ?? '';
    check(/What you hear/i.test(text) && !/[\u0000�]/.test(text) && !/Ã|â€/.test(text), 'the windows-1252 page reads cleanly', text.slice(0, 80));
    await shot(page, 'help-hear', 'melodyhelp/panel-help-button-opens-users-guide.png');
    // The transport stays usable under Help: not inert, and nothing covers Play / Stop.
    const live = await page.$$eval('.toolbar .transport .tb.play, .toolbar .transport .tb.stop', (els) => els.map((e) => {
      const r = e.getBoundingClientRect();
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return !e.closest('[inert]') && !!hit && e.contains(hit);
    }));
    check(live.length === 2 && live.every(Boolean), 'Play and Stop stay reachable while the guide is open', live);
    const readingInert = await page.$eval('.hebrew .w', (e) => !!e.closest('[inert]'));
    check(!readingInert, 'non-modal: the reading behind stays live (b17 4b)', readingInert);
    check(await page.$eval('.hv', (e) => e.getAttribute('aria-modal')) === 'false', 'the guide is not aria-modal', null);
  });

  await section('B internal link', async () => {
    await page.click('.hv-tree .hv-pg:has-text("TropeTrainer Main Window")');
    await pageReady(page, 'MainWindow-TT6.html');
    const text = (await page.textContent('.hv-doc')) ?? '';
    check(/TropeTrainer/.test(text) && !/\u0000/.test(text), 'the UTF-16 page decodes', text.replace(/\s+/g, ' ').slice(0, 80));
    const hrefs = await page.$$eval('.hv-doc [href], .hv-doc a', (e) => e.length);
    check(hrefs === 0, 'no <a> or href in the page', hrefs);
    const links = await page.$$eval('.hv-doc .tt-help-link', (e) => e.map((x) => [x.textContent?.replace(/\s+/g, ' ').trim(), x.getAttribute('data-help-page')]));
    check(links.length >= 8, 'its links became in-viewer links', links);
    const link = page.locator('.hv-doc .tt-help-link').filter({ hasText: /Select/i }).first();
    const target = (await link.count()) ? link : page.locator('.hv-doc .tt-help-link').first();
    const label = (await target.textContent())?.replace(/\s+/g, ' ').trim();
    const urlBefore = page.url();
    await target.click();
    await page.waitForFunction(() => document.querySelector('.hv-doc')?.getAttribute('data-page') !== 'MainWindow-TT6.html', null, { timeout: 10000 });
    const now = await shown(page);
    check(now === 'SelectReading-TT6.html', `following "${label}" opens its page in the viewer`, now);
    check(JSON.stringify(await selected(page)) === JSON.stringify(['Selecting a new reading']), 'the TOC selection follows (its chapter expanded)', await selected(page));
    check(page.url() === urlBefore, 'the app did not navigate', page.url());
    await pageReady(page, 'SelectReading-TT6.html');
    await shot(page, 'help-link');
    await page.click('.hv-tool[aria-label="Back"]');
    await pageReady(page, 'MainWindow-TT6.html');
    check(true, 'Back returns to the page with the link', null);
    // The old name the page uses for the audio page ("Audio%20settings.htm") still opens it.
    const audio = page.locator('.hv-doc .tt-help-link[data-help-page="10"]');
    check(await audio.count() > 0, 'the link to the old "Audio settings.htm" name is mapped', await audio.count());
    if (await audio.count()) {
      await audio.first().focus();
      await page.keyboard.press('Enter');
      await pageReady(page, 'AudioSettings.html');
      check(true, 'Enter on a focused link opens it', null);
    }
  });

  await section('C index', async () => {
    await page.click('.hv-tab[aria-label="Index"]');
    const rows = await page.$$eval('.hv-list > li', (e) => e.length);
    check(rows === 52, 'the index lists 52 rows (duplicates kept)', rows);
    await page.click('.hv-list button:has-text("Jewish calendar")');
    await pageReady(page, 'HebrewCalendar-TT6.html');
    check(true, 'a keyword opens its page', null);
    await page.click('.hv-tab[aria-label="Contents"]');
    check(JSON.stringify(await selected(page)) === JSON.stringify(['Using the Jewish Calendar']), 'Contents shows it selected', await selected(page));
    await page.keyboard.press('Escape');
    await page.waitForSelector('.hv', { state: 'detached', timeout: 5000 });
    check(true, 'Escape closes the guide', null);
    // The focus goes back in the viewer's effect cleanup, which Preact 11 runs after the next paint, not at the unmount
    // (tt-kdb: read at once, under load it was still on <body>): wait for it (5 s), then judge.
    await page.waitForFunction(() => document.activeElement?.textContent?.replace(/\s+/g, ' ').trim() === 'What you hear ▾', null, { timeout: 5000 }).catch(() => null);
    const back = await page.evaluate(() => document.activeElement === document.body ? '<body>' : document.activeElement?.textContent?.replace(/\s+/g, ' ').trim());
    check(back === 'What you hear ▾', 'focus returns to the What you hear toolbar button (the panel\'s Help button is gone)', back);
  });

  await section('D other Help buttons', async () => {
    await openPanel(page, 'What you see', '.see-panel');
    await page.click('.see-panel button:has-text("Help")');
    await page.waitForSelector('.hv', { timeout: 10000 });
    check(JSON.stringify(await selected(page)) === JSON.stringify(['Adjusting Viewing options']), 'What you see ▸ Help opens at "Adjusting Viewing options"', await selected(page));
    await pageReady(page, 'ViewOptions.html');
    await page.click('.hv-close');
    await page.waitForSelector('.hv', { state: 'detached', timeout: 5000 });

    await page.mouse.move(5, 600);
    await page.click('.toolbar button.help');
    await page.click('.help-menu [role="menuitem"]:has-text("Help for this window")');
    await page.waitForSelector('.hv', { timeout: 10000 });
    check(JSON.stringify(await selected(page)) === JSON.stringify(['TropeTrainer Main Window']), 'the toolbar\'s Help for this window opens at "TropeTrainer Main Window"', await selected(page));
    await page.keyboard.press('Escape');
    await page.waitForSelector('.hv', { state: 'detached', timeout: 5000 });

    await page.click('.tabs .tab:nth-child(3) input');
    await page.waitForSelector('.ms[role="dialog"]', { timeout: 5000 });
    await page.click('.ms .ms-btn:has-text("Help")');
    await page.waitForSelector('.hv', { timeout: 10000 });
    check(JSON.stringify(await selected(page)) === JSON.stringify(['Managing Aliyot and Chapters']), 'Manage sections ▸ Help opens at "Managing Aliyot and Chapters"', await selected(page));
    await pageReady(page, 'ManageAliyahs-TT6.html');
    await page.locator('.hv-tree [aria-selected="true"]').focus();
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('Enter');
    await pageReady(page, 'AudioSettings.html');
    check(true, 'the tree answers the arrow keys and Enter (over the Manage sections dialog)', null);
    await shot(page, 'help-over-manage');
    await page.keyboard.press('Escape');
    await page.waitForSelector('.hv', { state: 'detached', timeout: 5000 });
    check(await page.locator('.ms[role="dialog"]').count() === 1, 'Escape closed the guide only; Manage sections stays open', null);
    const msInert = await page.$eval('.ms[role="dialog"]', (e) => !!e.closest('[inert]'));
    check(!msInert, 'the Manage sections dialog is live again', msInert);
    await page.keyboard.press('Escape');
    await page.waitForSelector('.ms[role="dialog"]', { state: 'detached', timeout: 5000 });

    await page.mouse.move(5, 600);
    await page.click('.toolbar button:has-text("Tutor")');
    await page.waitForSelector('.tt-dialog', { timeout: 10000 });
    await page.click('.tt-dialog button:has-text("Help")');
    await page.waitForSelector('.hv', { timeout: 10000 });
    check(JSON.stringify(await selected(page)) === JSON.stringify(['Opening a tutorial']), 'the Tutor dialog\'s Help opens at "Opening a tutorial"', await selected(page));
    await pageReady(page, 'OpenTutorial-TT6.html');
    // (the viewer takes the focus in an effect, after its first paint: waited for, as the focus return above)
    await page.waitForFunction(() => !!document.querySelector('.hv')?.contains(document.activeElement), null, { timeout: 5000 }).catch(() => null);
    const inside = await page.evaluate(() => !!document.querySelector('.hv')?.contains(document.activeElement));
    check(inside, 'the guide takes focus as it opens', inside);
    await page.keyboard.press('Escape');
    await page.waitForSelector('.hv', { state: 'detached', timeout: 5000 });
    check(await page.locator('.tt-dialog').count() === 1, 'Escape closed the guide only; the Tutor dialog stays open', null);
    await page.keyboard.press('Escape');
  });

  check(bad.length === 0, 'no failed help requests', bad.slice(0, 5));
  check(errors.length === 0, 'no page errors', errors.slice(0, 5));
} finally {
  await browser.close();
}
if (failures.length) { console.log(`\n${failures.length} FAILED:\n  ${failures.join('\n  ')}`); process.exit(1); }
console.log('\nall M10 Help checks passed');
