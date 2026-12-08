// End-to-end check of the mobile UI (src/mobile, slice 1 tt-ri6s.1) at a phone's size (390x844), headless Chromium with
// the real DECtalk engine. Usage: a dev server on a free port (never the user's 5199), e.g.
//   node node_modules/vite/bin/vite.js --port 5193 &
//   npx tsx scripts/mobile-e2e.ts [baseUrl] [--shots <dir>]
// A shared permalink applies its profile exactly (banner, melody, speed, size, tab) and is recorded in the recent-shared
// list without touching the reader's defaults; its Play speaks at the link's speed; "Use mine" switches to the defaults;
// the recent list switches back; Play on "mine" produces a speak() string and walks the highlight; Share writes the exact
// profile; garbage params fall back to defaults; a range permalink opens; the home opens this week's reading; a reading's
// validation badge shows and its sheet opens (slice 2); the info page (at /info here: the dev server keeps the
// workalike at /) shows its text and its button opens the reader at /read; an old slice-1 /m/read/X link lands on
// /read/X; /legacy/ is the workalike; the Readings picker (mobile-5) finds Noach and opens it keeping the profile;
// the settings sheet (slice 3, tt-ri6s.11) opens from "Settings", its voice, accompaniment and colour scheme reach
// the permalink and the defaults, Play speaks the changed header, the colours repaint, the theme applies; Play asks
// iOS for the playback audio session (owner request: navigator.audioSession stubbed); word taps (owner request, 22017).
// Slice 4: the book heading (again where Simchat Torah crosses into Genesis), the shown tab's info bar, and the music
// staff (Text / Staff / Both: every note drawn, Play moves its highlight, the page never scrolls sideways).
// The picker's Go to section (refparse) reads "Mal 4:1" as Malachi 3:19 with a note and opens it, and offers Mikeitz.
// Every address derives from src/mobile/base.ts. Exits non-zero on any failure.
import { chromium, type Page } from 'playwright-core';
import { acknowledgeStyleNotices } from './lib/e2e-prefs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type {} from '../src/ui/player'; // window.__chant
import { READINGS_PATH, READ_HOME, READ_PREFIX, readingsUrl } from '../src/mobile/base';
import { VOICE_BLOCK } from '../src/core/speak/hearOpts';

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
const shotsAt = args.indexOf('--shots');
const shots = shotsAt >= 0 ? args[shotsAt + 1] : null;
const base = args.find((a, i) => !a.startsWith('--') && (shotsAt < 0 || i !== shotsAt + 1)) ?? 'http://127.0.0.1:5193'; // without --shots, shotsAt + 1 is 0: the base itself was skipped (sweep RED on 1bd0943)
const failures: string[] = [];
const check = (ok: boolean, what: string, detail: unknown) => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${what}: ${JSON.stringify(detail)}`);
  if (!ok) failures.push(what);
};
const shot = async (page: Page, name: string) => {
  if (!shots) return;
  fs.mkdirSync(shots, { recursive: true });
  await page.screenshot({ path: path.join(shots, `${name}.png`) });
};
const store = (page: Page, k: string) => page.evaluate((key) => localStorage.getItem(key), k);
const chip = async (page: Page) => ({
  style: (await page.textContent('.m-style span'))?.trim(), speed: (await page.textContent('.m-speed span'))?.trim(),
  banner: await page.locator('.m-banner').count(), tab: await page.getAttribute('.m-tab.on', 'data-tab'),
});

const SHARED = `${READ_PREFIX}Noach?v=1&style=ashkenazic-binder&speed=8&colors=1&size=l&at=LEVI`;
const SHARED_KEY = `${READ_PREFIX}Noach?v=1&style=ashkenazic-binder&speed=8&colors=1&size=l`;

const browser = acknowledgeStyleNotices(await chromium.launch({ executablePath: findChromium(), args: ['--autoplay-policy=no-user-gesture-required'] }));
try {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  // Safari 17's Audio Session API, stubbed (Chromium has none): Play must set its type to 'playback'
  await ctx.addInitScript(() => { (navigator as unknown as { audioSession: { type: string } }).audioSession = { type: 'auto' }; });
  const page = await ctx.newPage();
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

  // 0. the info page (the move, owner request): its text, its links; the button opens this week's reading under /read
  await page.goto(`${base}/info?today=2026-12-04`);
  await page.waitForSelector('#info:not([hidden])', { timeout: 30000 });
  const info = { h1: await page.textContent('#info h1'), title: await page.title(), app: await page.locator('#app *').count(),
    open: await page.getAttribute('#info .m-info-open', 'href'), legacy: await page.getAttribute('#info a[href="/legacy/"]', 'href') };
  check(info.h1 === 'Trope Kadma' && info.title === 'Trope Kadma' && info.app === 0 && info.open === READ_HOME && info.legacy === '/legacy/'
    && /A reconstruction of Thomas Buchler's Trope Trainer/.test((await page.textContent('#info')) ?? ''), 'the info page shows its text and links (no reader)', info);
  const count = (await page.textContent('#info .n-test'))?.match(/[\d,]+ of [\d,]+ readings/)?.[0] ?? null;
  check(!!count && !/\{\{/.test((await page.textContent('#info')) ?? ''), 'the info page shows the generated count', count);
  const week = { text: (await page.textContent('#info .m-info-week'))?.trim(), aria: await page.getAttribute('#info .m-info-week', 'aria-label') };
  check(week.text === 'Vayeishev · 5-Dec-2026' && week.aria === "This week's reading: Vayeishev, 5-Dec-2026", "the info page names this week's reading under the button", week);
  await shot(page, 'm0-info');
  await page.emulateMedia({ colorScheme: 'dark' });
  await shot(page, 'm0-info-dark');
  await page.emulateMedia({ colorScheme: 'light' });
  await page.click('#info .m-info-open');
  await page.waitForSelector('.m-text .m-w', { timeout: 30000 });
  check(new URL(page.url()).pathname.startsWith(READ_PREFIX) && !(await page.locator('#info').count()), "\"Open this week's reading\" opens the reader at /read/<this week>", page.url());

  // an old slice-1 link (/m/read/X?...) lands on the same reading under /read, query kept
  // owner request: no sideways page scroll at 390 px; only the intended scrollers (text, tab strip, sheets) scroll
  const noPan = async () => page.evaluate(() => ({ sw: document.scrollingElement!.scrollWidth, iw: innerWidth, bw: document.body.scrollWidth }));
  const panInfo = await noPan();
  check(panInfo.sw <= panInfo.iw && panInfo.iw === 390, 'the info page does not scroll sideways at 390 px (scrollWidth <= innerWidth)', panInfo);
  await page.goto(`${base}/m/read/Noach?at=LEVI`);
  await page.waitForSelector('.m-text .m-w', { timeout: 30000 });
  check(new URL(page.url()).pathname + new URL(page.url()).search === `${READ_PREFIX}Noach?at=LEVI` && /Noach/.test((await page.textContent('h1.m-title')) ?? ''),
    'an old /m/read/X link lands on /read/X', page.url());

  // /legacy/ is the workalike
  const legacy = await (await fetch(`${base}/legacy/`)).text();
  check(/<title>TropeTrainer<\/title>/.test(legacy) && /src\/main\.tsx/.test(legacy), '/legacy/ serves the workalike', legacy.slice(0, 120));

  // 1. a shared permalink: its profile, exactly
  await page.goto(base + SHARED);
  await page.waitForSelector('.m-text .m-w', { timeout: 30000 });
  await page.waitForFunction(() => !!document.querySelector('.m-style span')?.textContent?.includes('-'), null, { timeout: 30000 });
  await page.evaluate(() => document.fonts.ready);
  const s1 = await chip(page);
  await page.waitForTimeout(500);
  const panRead = await noPan();
  check(panRead.sw <= panRead.iw && panRead.iw === 390, 'the reader does not scroll sideways at 390 px (scrollWidth <= innerWidth)', panRead);
  check(/Noach/.test((await page.textContent('h1.m-title')) ?? ''), 'the permalink opens Noach', await page.textContent('h1.m-title'));
  check(s1.banner === 1 && /Use mine/.test((await page.textContent('.m-banner')) ?? ''), 'shared banner with "Use mine"', s1);
  check(s1.style === 'Ashkenazic - Binder' && s1.speed === '8' && s1.tab === 'LEVI', 'the link\'s melody, speed and tab apply', s1);
  const px = await page.evaluate(() => getComputedStyle(document.querySelector('.m-text')!).fontSize);
  check(px === '40px', 'the link\'s text size applies (l = 40px)', px);
  const tinted = await page.locator('.m-w.tinted').count();
  check(tinted > 5, 'trope groups are coloured (colors=1)', tinted);
  const recent1 = JSON.parse((await store(page, 'tt.m.recentShared')) ?? '[]') as { url: string; label: string }[];
  check(recent1.length === 1 && recent1[0].url === SHARED_KEY && /Binder/.test(recent1[0].label), 'the shared profile is in the recent list', recent1);
  check((await store(page, 'tt.m.defaults')) === null, 'opening a shared link never writes the defaults', await store(page, 'tt.m.defaults'));
  await shot(page, 'm1-shared');

  // the shared profile plays at its own speed (speed 8: [:rate 145])
  await page.click('.m-play');
  await page.waitForFunction(() => (window.__chant?.text.length ?? 0) > 0, null, { timeout: 60000 });
  const head1 = await page.evaluate(() => window.__chant!.head);
  check(/\[:rate 145\]/.test(head1), 'the shared profile\'s Play speaks at its speed (rate 145)', head1.slice(0, 120));
  await page.click('.m-play'); // stop

  // a settings change on a shared profile stays in the address, not the defaults
  await page.click('.m-speed');
  await page.fill('.m-settings input[name="speed"]', '9');
  await page.dispatchEvent('.m-settings input[name="speed"]', 'change');
  await page.click('.m-sheet-head .m-done');
  check(/speed=9/.test(page.url()) && (await store(page, 'tt.m.defaults')) === null, 'a change on a shared profile edits the address only', page.url());
  await shot(page, 'm2-shared-settings');

  // 2. "Use mine"
  await page.click('.m-banner .m-link');
  await page.waitForFunction(() => !document.querySelector('.m-banner'));
  const s2 = await chip(page);
  check(s2.style === 'Ashkenazic - Common Melody' && s2.speed === '4' && s2.tab === 'LEVI', '"Use mine" switches to the defaults, same tab', s2);
  check(!/[?&]v=/.test(page.url()), 'the address carries no profile on "mine"', page.url());

  // 3. the recent list: one settings sheet (owner request), its first section the profile, then the layout
  await page.click('.m-gear');
  await page.waitForSelector('.m-settings .m-profiles');
  const secs = await page.$$eval('.m-settings section h3', (h) => h.map((x) => x.textContent));
  check(secs[0] === 'Profile' && secs[1] === 'Layout' && secs.includes('Chant') && await page.locator('.m-sheet').count() === 1,
    'one settings sheet: Profile, then Layout, then the settings', secs);
  const items = await page.$$eval('.m-profiles button', (b) => b.map((x) => ({ text: x.textContent, url: (x as HTMLElement).dataset.url ?? null })));
  check(items.length === 2 && /My settings/.test(items[0].text ?? '') && items[1].url === SHARED_KEY, 'the switcher lists My settings and the recent shared profile', items);
  await shot(page, 'm3-profiles');
  await page.click(`.m-profiles button[data-url="${SHARED_KEY}"]`);
  await page.waitForSelector('.m-banner');
  const s3 = await chip(page);
  check(s3.style === 'Ashkenazic - Binder' && s3.speed === '8', 'switching back to the recent shared profile applies it', s3);
  await page.click('.m-banner .m-link');
  await page.waitForFunction(() => !document.querySelector('.m-banner'));

  // 4. Play on "mine": a speak() string, the engine's audio, the highlight walking
  await page.click('.m-play');
  await page.waitForFunction(() => (window.__chant?.text.length ?? 0) > 0, null, { timeout: 60000 });
  const c = await page.evaluate(() => ({ head: window.__chant!.head, bytes: window.__chant!.text.length }));
  check(/\[:rate 97\]/.test(c.head) && c.bytes > 1000, 'Play on "mine" produces a speak() string at the default speed (rate 97)', { bytes: c.bytes, head: c.head.slice(0, 80) });
  await page.waitForFunction(() => (window.__chant?.chunks ?? 0) > 0, null, { timeout: 120000 }).catch(() => {});
  await page.waitForSelector('.m-w.sung', { timeout: 120000 }).catch(() => {});
  const sung = await page.$$eval('.m-w.sung', (e) => e.map((x) => (x as HTMLElement).dataset.key));
  const eng = await page.evaluate(() => ({ engine: window.__chant?.engine, chunks: window.__chant?.chunks }));
  check(eng.chunks! > 0, 'audio arrives from the engine', eng);
  check(sung.length === 1, 'one word is highlighted while chanting', sung);
  const first = sung[0];
  const moved = await page.waitForFunction((k) => { const e = document.querySelector('.m-w.sung') as HTMLElement | null; return e && e.dataset.key !== k ? e.dataset.key : null; },
    first, { timeout: 60000 }).then((h) => h.jsonValue()).catch(() => null);
  check(!!moved, 'the highlight follows playback to the next word', { from: first, to: moved });
  await shot(page, 'm4-playing');
  await page.click('.m-play');
  await page.waitForTimeout(300);
  check(await page.locator('.m-w.sung').count() === 0, 'Stop clears the highlight', true);

  // 5. Share: the exact profile (the melody resolved to the one in use)
  await page.click('.m-share');
  await page.waitForSelector('.m-toast');
  const shared = await page.getAttribute('.m-toast', 'data-url');
  // (the tab is the one shown: the recent entry reopened on the first tab, KOHEN, whose address names none)
  const want = `${base}${READ_PREFIX}Noach?v=1&style=ashkenazic-common-melody&speed=4&colors=1&size=m`;
  check(!!shared && (shared === want || /^&at=[A-Z]+$/.test(shared.slice(want.length)) && shared.startsWith(want)), 'Share writes the exact profile', shared);

  // 6. garbage params: each falls back to its default; still a shared profile
  await page.goto(`${base}${READ_PREFIX}Noach?v=1&speed=999&style=NOT%20A%20SLUG&size=huge&colors=maybe&tabs=%3Cx%3E&at=ZZZ`);
  await page.waitForSelector('.m-text .m-w', { timeout: 30000 });
  await page.waitForFunction(() => !!document.querySelector('.m-style span')?.textContent?.includes('-'), null, { timeout: 30000 });
  const s6 = await chip(page);
  check(s6.banner === 1 && s6.style === 'Ashkenazic - Common Melody' && s6.speed === '4' && s6.tab === 'KOHEN', 'garbage params fall back to defaults', s6);
  check(errors.length === 0, 'no page errors so far', errors);

  // a custom range permalink (its id ends like a file name: the SPA fallback must still serve the page)
  await page.goto(`${base}${READ_PREFIX}GEN.1.1-2.3?v=1&speed=6`);
  await page.waitForSelector('.m-text .m-w', { timeout: 30000 });
  check(/Genesis 1:1/.test((await page.textContent('h1.m-title')) ?? '') && (await page.locator('.m-tab').count()) === 1,
    'a range permalink opens as one section', await page.textContent('h1.m-title'));

  // 7. the home opens this week's reading (4-Dec-2026: Vayeishev)
  await page.goto(`${base}${READ_HOME}?today=2026-12-04`);
  await page.waitForSelector('.m-text .m-w', { timeout: 30000 });
  check(new URL(page.url()).pathname.startsWith(`${READ_PREFIX}Vayeishev`) && /Vayeishev/.test((await page.textContent('h1.m-title')) ?? ''), "the home opens this week's reading", page.url());
  await page.emulateMedia({ colorScheme: 'dark' });
  await shot(page, 'm5-dark');

  // 8. the validation badge (slice 2, tt-ri6s.6): B'reisheet in Common Melody is Verified; the sheet explains it;
  //    Shabbat Chanukah II's haftarah (1 Kgs 7:40-50) is Not verified. Readings by their catalogue ids (validation.json).
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto(`${base}${READ_PREFIX}${encodeURIComponent("B'reisheet").replace(/%27/g, "'")}`);
  await page.waitForSelector('.m-text .m-w', { timeout: 30000 });
  await page.waitForSelector('.m-badge', { timeout: 30000 });
  const b1 = { text: await page.getAttribute('.m-badge', 'title'), cls: await page.getAttribute('.m-badge', 'class'), style: (await page.textContent('.m-style span'))?.trim() };
  check(b1.text === 'Verified' && /verified/.test(b1.cls ?? '') && b1.style === 'Ashkenazic - Common Melody', "B'reisheet in Common Melody shows the Verified badge", b1);
  await page.click('.m-badge');
  await page.waitForSelector('.m-check');
  const sheet = {
    chant: (await page.textContent('.m-check [data-line="chant"]'))?.trim(), text: (await page.textContent('.m-check [data-line="text"]'))?.trim(),
    legend: (await page.textContent('.m-check h3'))?.trim(), body: (await page.textContent('.m-check')) ?? '',
  };
  check(sheet.chant === 'Chant checked for all 146 verses.' && /Text colours/.test(sheet.text ?? '') && sheet.legend === 'What does this mean?'
    && /original TropeTrainer 6/.test(sheet.body) && /likely right/.test(sheet.body), 'the badge opens its sheet: detail, text colours, legend', { ...sheet, body: sheet.body.slice(0, 80) });
  await shot(page, 'm6-validation-sheet');
  await page.click('.m-scrim', { position: { x: 10, y: 10 } });
  await page.goto(`${base}${READ_PREFIX}GEN.1.1-1.1`); // Gen 1:1 alone: its last phrase takes the end-of-aliyah close, never captured (1 Kgs 7:40-50 became Verified in b61)
  await page.waitForSelector('.m-badge', { timeout: 30000 });
  const b2 = await page.getAttribute('.m-badge', 'title');
  check(b2 === 'Not verified' && /Genesis 1:1/.test((await page.textContent('h1.m-title')) ?? ''), 'an uncaptured range (Gen 1:1 alone) shows Not verified', { badge: b2, title: await page.textContent('h1.m-title') });
  check(/ · Trope Kadma$/.test(await page.title()), 'the page title says Trope Kadma', await page.title());

  const recentEnd = JSON.parse((await store(page, 'tt.m.recentShared')) ?? '[]') as unknown[];
  check(recentEnd.length === 3, 'the recent list holds the three distinct shared profiles opened', recentEnd.length);

  // 9. the Readings picker (mobile-5, tt-ri6s.13): from a shared profile on B'reisheet, open Readings (This week first,
  //    nothing scrolls sideways), search "Noach", pick it: the Noach permalink with the profile kept; By book is kept in
  //    the profile and lists Genesis first.
  const PROFILE = 'v=1&style=ashkenazic-binder&speed=8&colors=1&size=l';
  await page.goto(`${base}${READ_PREFIX}${encodeURIComponent("B'reisheet").replace(/%27/g, "'")}?${PROFILE}`);
  await page.waitForSelector('.m-text .m-w', { timeout: 30000 });
  await page.click('.m-readings');
  await page.waitForSelector('.m-rp .m-rp-item', { timeout: 30000 });
  await page.waitForSelector('.m-rp-badge', { timeout: 30000 });
  const rp = await page.evaluate(() => ({
    first: document.querySelector('.m-rp-sec h4')?.textContent, row: document.querySelector('.m-rp-item .m-rp-title')?.textContent,
    sideways: document.documentElement.scrollWidth > innerWidth || [...document.querySelectorAll('.m-rp, .m-rp-list')].some((e) => e.scrollWidth > e.clientWidth + 1),
    badges: document.querySelectorAll('.m-rp-badge').length,
  }));
  check(rp.first === 'This week' && !!rp.row && !rp.sideways && rp.badges > 10, 'the Readings picker opens on This week, with badges, nothing scrolls sideways', rp);
  await shot(page, 'm7-picker');
  await page.fill('.m-rp-search', 'Noach');
  await page.locator('.m-rp-item[data-id="Noach"]').first().click();
  await page.waitForFunction(() => /Noach/.test(document.querySelector('h1.m-title')?.textContent ?? ''), null, { timeout: 30000 });
  await page.waitForSelector('.m-text .m-w', { timeout: 30000 });
  const picked = new URL(page.url());
  check(picked.pathname + picked.search === `${READ_PREFIX}Noach?${PROFILE}` && !(await page.locator('.m-rp').count()) && (await chip(page)).speed === '8',
    'picking Noach opens its permalink with the profile kept', { url: picked.pathname + picked.search, h1: await page.textContent('h1.m-title') });
  await page.click('.m-readings');
  await page.click('.m-rp-views button:has-text("By book")');
  await page.waitForFunction(() => document.querySelector('.m-rp-sec h4')?.textContent === 'Genesis', null, { timeout: 30000 });
  check(/[?&]view=book/.test(page.url()), 'By book is kept in the profile (view=book)', page.url());
  await shot(page, 'm8-picker-book');
  await page.click('.m-rp-close');
  check(!(await page.locator('.m-rp').count()), 'the picker closes', true);

  // 10. the Readings page (owner request): the info page's "Browse all readings" opens it; its address carries the view
  //     and the search; a direct /readings?view=book&q=Noach opens By book searched; picking opens the reading.
  await page.goto(`${base}/info`);
  await page.waitForSelector('#info:not([hidden])', { timeout: 30000 });
  check((await page.getAttribute('#info .m-info-browse', 'href')) === READINGS_PATH, 'the info page links Browse all readings to /readings', await page.getAttribute('#info .m-info-browse', 'href'));
  await page.click('#info .m-info-browse');
  await page.waitForSelector('.m-rp .m-rp-item', { timeout: 30000 });
  check(new URL(page.url()).pathname === READINGS_PATH && !!(await page.locator('.m-rp').count()), '"Browse all readings" opens the Readings page', page.url());
  await page.goto(`${base}${readingsUrl({ view: 'book', q: 'Noach' })}`);
  await page.waitForSelector('.m-rp .m-rp-item', { timeout: 30000 });
  const direct = { q: await page.inputValue('.m-rp-search'), on: (await page.textContent('.m-rp-views .on'))?.trim(), first: await page.textContent('.m-rp-sec h4') };
  check(direct.q === 'Noach' && direct.on === 'By book' && direct.first === 'Genesis', '/readings?view=book&q=Noach opens By book, searched', direct);
  await page.fill('.m-rp-search', 'Vayeishev');
  check(new URL(page.url()).search === '?view=book&q=Vayeishev', 'the search is kept in the address', page.url());
  await page.fill('.m-rp-search', 'Noach');
  await page.locator('.m-rp-item[data-id="Noach"]').first().click();
  await page.waitForFunction(() => /Noach/.test(document.querySelector('h1.m-title')?.textContent ?? ''), null, { timeout: 30000 });
  check(new URL(page.url()).pathname === `${READ_PREFIX}Noach` && !(await page.locator('.m-rp').count()), 'a pick on the Readings page opens the reader', page.url());
  check(errors.length === 0, 'no console or page errors (picker)', errors);

  // 11. Go to (refparse, tt-ri6s.14): /readings?q=Mal 4:1 reads Christian numbering as MT with a note and opens
  //     Malachi 3:19 as a custom range; a reference to nothing says why; "Mikeitz" offers the reading; the footer
  //     credits the versification tables.
  await page.goto(`${base}${readingsUrl({ q: 'Mal 4:1' })}`);
  await page.waitForSelector('.m-rp-goto button[data-go="range"]', { timeout: 30000 });
  const go1 = await page.evaluate(() => ({
    note: document.querySelector('.m-rp-goto .m-rp-gonote')?.textContent, top: document.querySelector('.m-rp-list')?.firstElementChild?.classList.contains('m-rp-goto'),
    range: document.querySelector<HTMLElement>('.m-rp-goto button[data-go="range"]')?.dataset.id, credit: document.querySelector('.m-rp-credit')?.textContent,
  }));
  check(go1.note === 'Malachi 4:1 (Christian numbering) = Malachi 3:19' && go1.top === true && go1.range === 'MAL.3.19-3.19',
    '"Mal 4:1" shows Go to at the top with the Christian-numbering note and Malachi 3:19', go1);
  check(go1.credit === 'Verse numbering tables: Copenhagen Alliance versification data, CC BY-SA 4.0', 'the picker credits the versification tables', go1.credit);
  await shot(page, 'm9-goto');
  await page.click('.m-rp-goto button[data-go="range"]');
  await page.waitForFunction(() => /Malachi 3:19/.test(document.querySelector('h1.m-title')?.textContent ?? ''), null, { timeout: 30000 });
  await page.waitForSelector('.m-text .m-w', { timeout: 30000 });
  check(new URL(page.url()).pathname === `${READ_PREFIX}MAL.3.19-3.19` && !(await page.locator('.m-rp').count()), 'the Go to range opens Malachi 3:19 in the reader', page.url());
  await page.click('.m-readings');
  await page.fill('.m-rp-search', 'Gen 51');
  await page.waitForSelector('.m-rp-goproblem', { timeout: 30000 });
  check((await page.textContent('.m-rp-goproblem')) === 'Genesis has 50 chapters.', '"Gen 51" says why nothing opens', await page.textContent('.m-rp-goproblem'));
  await page.fill('.m-rp-search', 'Mikeitz');
  await page.waitForSelector('.m-rp-goto button[data-go="reading"][data-id="Mikeitz"]', { timeout: 30000 });
  await page.click('.m-rp-goto button[data-go="reading"][data-id="Mikeitz"]');
  await page.waitForFunction(() => /Mikeitz/.test(document.querySelector('h1.m-title')?.textContent ?? ''), null, { timeout: 30000 });
  check(new URL(page.url()).pathname === `${READ_PREFIX}Mikeitz`, '"Mikeitz" in Go to opens the reading', page.url());
  check(errors.length === 0, 'no console or page errors (Go to)', errors);
  // 9a. taps (slice 3, owner request; src/mobile/tap.ts), on "mine" (the default profile = the m553 captures' setup):
  //     a tap sets the cursor; the cursor tapped again sings that word alone, byte for byte the original's double-click
  //     (golden m553-dbl-hebrew.txt, elohim); a tap while playing goes on from that word at once (Va-yar: mark 94).
  await page.goto(`${base}${READ_PREFIX}${encodeURIComponent("B'reisheet").replace(/%27/g, "'")}`);
  await page.waitForSelector('.m-text .m-w[data-key="0.2"]', { timeout: 30000 });
  await page.waitForFunction(() => !!document.querySelector('.m-style span')?.textContent?.includes('-'), null, { timeout: 30000 });
  const chantId = () => page.evaluate(() => window.__chant?.id ?? 0);
  const id0 = await chantId();
  await page.click('.m-w[data-key="0.2"]');
  await page.waitForTimeout(600);
  const t1 = { sel: await page.$$eval('.m-w.sel', (e) => e.map((x) => (x as HTMLElement).dataset.key)), id: await chantId(), play: await page.getAttribute('.m-play', 'class') };
  check(t1.sel.length === 1 && t1.sel[0] === '0.2' && t1.id === id0 && /idle/.test(t1.play ?? ''), 'a tap on a word sets the cursor (nothing plays)', t1);
  await page.click('.m-w[data-key="0.2"]');
  await page.waitForFunction((i) => (window.__chant?.id ?? 0) > i && (window.__chant?.text.length ?? 0) > 0, id0, { timeout: 60000 });
  const goldenWord = fs.readFileSync(path.join(import.meta.dirname, '../tests/fixtures/golden/m553-dbl-hebrew.txt'), 'utf8');
  const t2 = await page.evaluate(() => ({ text: window.__chant!.text, marks: window.__chant!.marks }));
  await page.waitForFunction(() => window.__chant!.done || (window.__chant!.firstMarks.length ?? 0) > 0, null, { timeout: 60000 }).catch(() => {});
  const t2m = await page.evaluate(() => window.__chant!.firstMarks.map((m) => m.mark));
  check(t2.text === goldenWord && (t2m.length === 0 || t2m[0] === 7), 'the cursor tapped again sings that word alone, = the original\'s double-click (m553-dbl-hebrew.txt)',
    { bytes: t2.text.length, golden: goldenWord.length, marks: t2m.slice(0, 4) });
  await page.waitForFunction(() => /idle/.test(document.querySelector('.m-play')?.className ?? ''), null, { timeout: 60000 }).catch(() => {});
  if (!/idle/.test((await page.getAttribute('.m-play', 'class')) ?? '')) await page.click('.m-play');
  await page.click('.m-play'); // Play from the cursor (elohim)
  await page.waitForFunction(() => (window.__chant?.chunks ?? 0) > 0, null, { timeout: 60000 });
  const id3 = await chantId();
  await page.click('.m-w[data-key="3.0"]');
  await page.waitForFunction((i) => (window.__chant?.id ?? 0) > i && (window.__chant?.sung.length ?? 0) >= 1 && (window.__chant?.firstMarks.length ?? 0) > 0, id3, { timeout: 60000 }).catch(() => {});
  const t3 = await page.evaluate(() => ({ firstSung: window.__chant?.sung[0]?.key, firstMark: window.__chant?.firstMarks[0]?.mark }));
  const t3play = await page.getAttribute('.m-play', 'class');
  check(t3.firstSung === '3.0' && t3.firstMark === 94 && !/idle/.test(t3play ?? ''), 'a tap while playing goes on from that word at once (Va-yar, mark 94)', { ...t3, play: t3play });
  await page.click('.m-play'); // stop
  // a desktop double-click on a word selects no text (owner request)
  await page.dblclick('.m-w[data-key="1.0"]');
  const selText = await page.evaluate(() => window.getSelection()?.toString() ?? '');
  check(selText === '', 'a double-click on a word makes no text selection', selText);
  await page.waitForTimeout(300);
  if (!/idle/.test((await page.getAttribute('.m-play', 'class')) ?? '')) await page.click('.m-play');

  // 9. the settings sheet (slice 3): voice, accompaniment, colour scheme, theme
  await page.goto(`${base}${READ_PREFIX}${encodeURIComponent("B'reisheet").replace(/%27/g, "'")}`);
  await page.waitForSelector('.m-text .m-w.tinted', { timeout: 30000 });
  await page.evaluate(() => document.fonts.ready);
  const paint = () => page.$$eval('.m-w', (ws) => ws.map((w) => (w as HTMLElement).style.getPropertyValue('--g') || '-').join('|'));
  const before = { paint: await paint(), tinted: await page.locator('.m-w.tinted').count(), layered: await page.locator('.m-w.layered').count() };
  await page.click('.m-gear');
  await page.waitForSelector('.m-sheet.m-full .m-settings');
  const sheetBox = await page.locator('.m-sheet.m-full').boundingBox();
  check(!!sheetBox && sheetBox.height >= 800 && /Voice/.test((await page.textContent('.m-settings')) ?? ''), '"Settings" opens the full-screen settings sheet', sheetBox);
  await shot(page, 'm7-settings-light');
  await page.selectOption('.m-settings select[name="voice"]', 'Bass');
  await page.check('.m-settings input[name="instr"]');
  await page.selectOption('.m-settings select[name="midi"]', '40');
  await page.click('.m-palettes button[data-value="ten"]');
  await page.check('.m-settings input[name="pausal"]');
  await page.click('.m-settings .m-seg button[data-value="dark"]');
  await page.waitForFunction(() => document.documentElement.dataset.theme === 'dark');
  const darkBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  check(darkBg === 'rgb(18, 22, 29)', 'the Dark theme applies at once', darkBg);
  await shot(page, 'm7-settings-dark');
  await page.locator('.m-settings').evaluate((e) => e.closest('.m-sheet')!.scrollTo(0, 99999));
  await shot(page, 'm7-settings-dark-end');
  const saved = JSON.parse((await store(page, 'tt.m.defaults')) ?? '{}') as Record<string, unknown>;
  check(saved.voice === 'Bass' && saved.instr === true && saved.midi === 40 && saved.palette === 'ten' && saved.pausal === true && saved.theme === 'dark',
    'on "mine" the settings are saved as the defaults', saved);
  await page.click('.m-sheet-head .m-done');
  // the colours repaint: the five-colour palette, and the pausal ink layers
  const after = { paint: await paint(), tinted: await page.locator('.m-w.tinted').count(), layered: await page.locator('.m-w.layered').count() };
  check(after.paint !== before.paint && after.tinted > before.tinted && before.layered === 0 && after.layered > 10,
    'the colours repaint (ten colours over the original five-group default; pausal marks layered)', { before: { tinted: before.tinted, layered: before.layered }, after: { tinted: after.tinted, layered: after.layered } });
  await shot(page, 'm8-ten-pausal-dark');
  // the permalink carries them
  await page.click('.m-share');
  await page.waitForSelector('.m-toast');
  const link = (await page.getAttribute('.m-toast', 'data-url')) ?? '';
  check(['voice=bass', 'instr=1', 'midi=40', 'palette=ten', 'pausal=1', 'theme=dark'].every((x) => new URL(link).searchParams.toString().includes(x)),
    'Share\'s permalink carries the voice, accompaniment, colour scheme and theme', link);
  // Play: the changed header (the Bass voice block), the instrument on, and iOS's playback session asked for
  await page.click('.m-play');
  await page.waitForFunction(() => (window.__chant?.text.length ?? 0) > 0, null, { timeout: 60000 });
  const c9 = await page.evaluate(() => ({ head: window.__chant!.head, session: (navigator as unknown as { audioSession: { type: string } }).audioSession.type,
    sf: window.__chant!.sf }));
  check(c9.head.includes(VOICE_BLOCK[5]) && !head1.includes(VOICE_BLOCK[5]), 'Play speaks the changed header (Bass voice block)', c9.head.slice(0, 200));
  check(c9.session === 'playback', 'Play sets navigator.audioSession.type to playback (iOS silent switch)', c9.session);
  check(c9.sf.state !== 'idle', 'the accompaniment asks for the instrument sounds', c9.sf);
  await page.click('.m-play');
  // the link opened elsewhere applies them exactly (a shared profile)
  const other = await ctx.newPage();
  other.on('pageerror', (e) => errors.push(e.message));
  await other.goto(link);
  await other.waitForSelector('.m-text .m-w.layered', { timeout: 30000 });
  const theme = await other.evaluate(() => document.documentElement.dataset.theme), banner = await other.locator('.m-banner').count();
  await other.click('.m-gear');
  const o9 = { theme, banner, voice: await other.inputValue('.m-settings select[name="voice"]'), midi: await other.inputValue('.m-settings select[name="midi"]') };
  check(o9.theme === 'dark' && o9.banner === 1 && o9.voice === 'Bass' && o9.midi === '40', 'the shared link opens with its settings', o9);
  await other.close();

  // 9. slice 4 (tt-ri6s.12): the book heading, the tab info bar, the music staff (Text / Staff / Both)
  const BRE = `${base}${READ_PREFIX}${encodeURIComponent("B'reisheet").replace(/%27/g, "'")}`;
  // a phone browser widens its layout viewport to fit wide content (innerWidth grows past the device's 390), so
  // scrollWidth <= innerWidth alone is blind: innerWidth must stay the device width too
  const noHScroll = () => page.evaluate(() => ({ sw: document.scrollingElement!.scrollWidth, iw: innerWidth, ok: innerWidth === 390 && document.scrollingElement!.scrollWidth <= 390 }));
  await page.goto(BRE);
  await page.waitForSelector('.m-text .m-w', { timeout: 30000 });
  const heads1 = await page.$$eval('.m-book', (e) => e.map((x) => x.textContent));
  check(heads1.length === 1 && heads1[0] === 'בְּרֵאשִׁית · Genesis', 'the book heading names the book in Hebrew and English', heads1);
  // the tab info bar: a tap on the tab already shown opens it, a second tap closes it; a tap elsewhere closes it too
  await page.click('.m-tab.on');
  const bar = await page.locator('.m-tabinfo').count() ? (await page.textContent('.m-tabinfo')) ?? '' : '';
  check(/Rishon/.test(bar) && /Gen\. 1:1–/.test(bar) && /First aliyah/.test(bar), 'tapping the shown tab opens its info bar with the range', bar);
  await shot(page, 'm7-tab-info');
  await page.click('.m-tab.on');
  check(await page.locator('.m-tabinfo').count() === 0, 'tapping the shown tab again closes the info bar', true);
  await page.click('.m-tab.on');
  await page.click('.m-text', { position: { x: 100, y: 300 } });
  check(await page.locator('.m-tabinfo').count() === 0, 'a tap elsewhere closes the info bar', true);
  // Simchat Torah crosses from Deuteronomy into Genesis: the heading again on the Genesis tab
  await page.goto(`${base}${READ_PREFIX}${encodeURIComponent('Simchat Torah')}`);
  await page.waitForSelector('.m-text .m-w', { timeout: 30000 });
  const st1 = await page.$$eval('.m-book', (e) => e.map((x) => x.textContent));
  await page.click('.m-tab[data-tab="CHATANBEREISHEETBARA"]');
  await page.waitForFunction(() => document.querySelector('.m-book')?.textContent?.includes('Genesis'), null, { timeout: 30000 }).catch(() => {});
  const st2 = await page.$$eval('.m-book', (e) => e.map((x) => x.textContent));
  check(st1[0] === 'דְּבָרִים · Deuteronomy' && st2[0] === 'בְּרֵאשִׁית · Genesis', 'Simchat Torah: Deuteronomy, then Genesis on Chatan Bereisheet Bara', { st1, st2 });
  // the classic pane's other headings (owner request), text verbatim: the inline section label, the aliyah box
  const lbl = await page.$$eval('.m-section-label', (e) => e.map((x) => x.textContent));
  check(lbl.length === 1 && lbl[0] === 'חתן בראשית ברא', 'Simchat Torah: the section label before Gen 1:1, as the classic pane', lbl);
  await shot(page, 'm7b-simchat-torah-genesis');
  await page.click('.m-tab[data-tab="LEVI"]');
  await page.waitForSelector('.m-abox', { timeout: 30000 }).catch(() => {});
  const abox = await page.$$eval('.m-abox', (e) => e.map((x) => x.textContent));
  check(abox.length === 1 && abox[0] === 'שני', 'Sheini opens with the classic aliyah box', abox);

  // the staff. The Text / Staff / Both switch is in the settings sheet (owner request); a change there keeps the chant going.
  const setLayout = async (l: string) => {
    await page.click('.m-gear');
    await page.waitForSelector('.m-settings [data-layout]');
    await page.click(`.m-settings [data-layout="${l}"]`);
    await page.click('.m-settings .m-done');
  };
  await page.goto(BRE);
  await page.waitForSelector('.m-text .m-w', { timeout: 30000 });
  // Both is the default (owner request): the text, then the staff below it, then the player; the header is one line (owner request)
  await page.waitForSelector('.m-staff svg.system', { timeout: 30000 });
  const def = await page.evaluate(() => {
    const st = document.querySelector('.m-staff')!.getBoundingClientRect(), tx = document.querySelector('.m-text')!.getBoundingClientRect();
    const pl = document.querySelector('.m-player')?.getBoundingClientRect();
    const head = document.querySelector('.m-head')!.getBoundingClientRect();
    const btns = [...document.querySelectorAll('.m-head button')].map((b) => b.getBoundingClientRect());
    return { below: st.top >= tx.bottom - 1, abovePlayer: !pl || st.bottom <= pl.top + 1, layoutInUrl: /layout=/.test(location.search),
      headH: Math.round(head.height), oneRow: btns.every((b) => Math.abs(b.top - btns[0].top) < 2), targets: btns.every((b) => b.width >= 44 && b.height >= 44),
      headerSwitch: document.querySelectorAll('.m-head [data-layout], .m-viewbar').length };
  });
  // the selected tab keeps a gap from both screen edges, also after scrolling into view (owner request)
  const gaps = await page.evaluate(async () => {
    const strip = document.querySelector('.m-tabs') as HTMLElement, tabs = [...strip.querySelectorAll('.m-tab')] as HTMLElement[];
    const first = tabs[0].getBoundingClientRect().left;
    strip.scrollLeft = strip.scrollWidth; await new Promise((r) => setTimeout(r, 300));
    const last = innerWidth - tabs[tabs.length - 1].getBoundingClientRect().right;
    strip.scrollLeft = 0;
    return { first: Math.round(first), last: Math.round(last) };
  });
  check(gaps.first >= 12 && gaps.last >= 12, 'the tab strip keeps a gap at both screen edges', gaps);
  check(def.below && def.abovePlayer && !def.layoutInUrl, 'default Both: the staff below the scripture, above the player bar', def);
  check(def.headH <= 64 && def.oneRow && def.targets && def.headerSwitch === 0, 'the header is one line of 44 px buttons, with no layout switch', def);
  await shot(page, 'm10-default-both');
  await setLayout('staff');
  await page.waitForSelector('.m-staff svg.system', { timeout: 30000 });
  await page.evaluate(() => document.fonts.ready);
  const staff1 = await page.evaluate(() => {
    const el = document.querySelector('.m-staff') as HTMLElement;
    return { notes: Number(el.dataset.notes), heads: el.querySelectorAll('svg.system > .head').length, text: document.querySelectorAll('.m-text').length,
      overflow: getComputedStyle(el).overflowX, touch: getComputedStyle(el).touchAction, wide: el.scrollWidth > el.clientWidth };
  });
  check(staff1.notes > 300 && staff1.heads === staff1.notes && staff1.text === 0, 'Staff: the staff draws every note of the tab, no text', staff1);
  check(staff1.overflow === 'auto' && staff1.touch === 'pan-x' && staff1.wide, 'the staff scrolls sideways in its own box', staff1);
  const d1 = JSON.parse((await store(page, 'tt.m.defaults')) ?? '{}') as { layout?: string };
  check(d1.layout === 'staff', 'the layout is saved in the defaults', d1);
  const w1 = await noHScroll();
  check(w1.ok, 'Staff: the page itself does not scroll sideways', w1);
  await shot(page, 'm8-staff');
  await page.emulateMedia({ colorScheme: 'dark' });
  await shot(page, 'm8-staff-dark');
  await page.emulateMedia({ colorScheme: 'light' });
  // Play: the sung note is highlighted, moves, and stays in the staff's view
  await page.click('.m-play');
  await page.waitForFunction(() => !!(document.querySelector('.m-staff') as HTMLElement | null)?.dataset.sungEv, null, { timeout: 120000 }).catch(() => {});
  const ev1 = await page.getAttribute('.m-staff', 'data-sung-ev');
  const ev2 = await page.waitForFunction((e) => { const v = (document.querySelector('.m-staff') as HTMLElement | null)?.dataset.sungEv; return v && v !== e && Number(v) > 12 ? v : null; },
    ev1, { timeout: 90000 }).then((h) => h.jsonValue()).catch(() => null);
  const inView = await page.evaluate(() => {
    const s = document.querySelector('.m-staff')!.getBoundingClientRect();
    const h = document.querySelector('.m-staff .cur-layer .head, .m-staff .cur-layer .rest')?.getBoundingClientRect();
    return h ? { ok: h.left >= s.left && h.right <= s.right, scroll: document.querySelector('.m-staff')!.scrollLeft } : null;
  });
  check(!!ev1 && !!ev2 && Number(ev2) > Number(ev1), 'Play: the staff highlight moves with the chant', { ev1, ev2 });
  check(!!inView?.ok, 'the sung note is kept in the staff\'s view', inView);
  await shot(page, 'm9-staff-playing');
  await setLayout('both');
  await page.waitForSelector('.m-text .m-w');
  const both = await page.evaluate(() => ({ staff: !!document.querySelector('.m-staff svg.system'), text: !!document.querySelector('.m-text .m-w'),
    below: document.querySelector('.m-staff')!.getBoundingClientRect().top >= document.querySelector('.m-text')!.getBoundingClientRect().bottom - 1 }));
  check(both.staff && both.text && both.below, 'Both: the staff strip below the text', both);
  const sungText = await page.waitForSelector('.m-w.sung', { timeout: 30000 }).then(() => true).catch(() => false);
  check(sungText && !!(await page.getAttribute('.m-staff', 'data-sung-ev')), 'a layout change does not stop the chant: the text and the staff follow it', sungText);
  await shot(page, 'm10-both-playing');
  await page.emulateMedia({ colorScheme: 'dark' });
  await shot(page, 'm10-both-playing-dark');
  await page.emulateMedia({ colorScheme: 'light' });
  await page.click('.m-play'); // stop
  const w2 = await noHScroll();
  check(w2.ok, 'Both: the page itself does not scroll sideways', w2);
  // a shared link carries a layout that is not the default
  await page.goto(`${BRE}?v=1&speed=4&layout=text`);
  await page.waitForSelector('.m-text .m-w', { timeout: 30000 });
  check(await page.locator('.m-staff').count() === 0, 'a link with layout=text opens on Text: no staff', page.url());
  await page.click('.m-gear');
  check(await page.locator('.m-settings [data-layout="text"].on').count() === 1, 'the settings sheet shows Text selected', true);
  await page.click('.m-settings .m-done');
  // back to the default for whoever runs next in this profile
  await page.goto(BRE);
  await page.waitForSelector('.m-text .m-w', { timeout: 30000 });
  await setLayout('both');

  check(errors.length === 0, 'no console or page errors', errors);
} finally {
  await browser.close();
}
console.log(failures.length ? `\n${failures.length} FAILED: ${failures.join('; ')}` : '\nALL PASS');
process.exit(failures.length ? 1 : 0);
