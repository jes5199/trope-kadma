// End-to-end check of range selection, repeat play, the hotkeys and "Play (with options)" (tt-1j8), in Playwright's
// cached headless Chromium, against the original's speak strings (reference msg 50613, tests/fixtures/golden/m553-*.txt).
// Usage: start a dev server on a free port (never the user's 5199), e.g.
//   nice -19 npx vite --port 5182 --strictPort --host 127.0.0.1 &
//   nice -19 npx tsx scripts/range-play-e2e.ts [baseUrl] [--shots]
// B'reisheet Shabbat, Rishon, every tab ticked, default prefs (a fresh context: empty localStorage). Every play's
// speak() string (window.__chant.text) is compared BYTE FOR BYTE with the capture for the same gesture:
//  A. the menu: five items in the original's order, the fresh button's two icons; each item plays its capture (verse,
//     aliyah, group, word from b'reishit) and puts its icon on the button; the button then plays that item.
//  B. click + Shift+click (b'reishit…elohim): a box on each of the 3 words, one span box in the score.
//  C. click + Shift+Left ×3 (bara…ha-shamayim): 4 boxes; F5 plays the range ONCE (m553-f5-range).
//  D. F3 repeats the range (m553-f3-range2) back to back: two passes, then F2 stops (Stop greyed) and no pass follows.
//  E. Space on one word plays to the end (m553-space-fresh); Space again stops.
//  F. double-click elohim in the Hebrew (m553-dbl-hebrew) and a lyric of bara in the score (m553-dbl-score).
//  G. F4 = to end of Trope Group (m553-f4-rishon) while the button holds another item; F5 on one word (m553-f5-single).
//  H. no hotkey while a modal is open (Readings) or while typing in a field.
// With --shots, writes docs/evidence/range-*.png (ours; the original's m553-*.png are named alike).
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

const base = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'http://127.0.0.1:5182';
const shots = process.argv.includes('--shots');
const EVID = path.resolve(import.meta.dirname, '../docs/evidence');
const GOLD = path.resolve(import.meta.dirname, '../tests/fixtures/golden');
const failures: string[] = [];
const check = (ok: boolean, what: string, detail: unknown) => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${what}: ${JSON.stringify(detail)}`);
  if (!ok) failures.push(what);
};
async function section(name: string, f: () => Promise<void>) {
  console.log(`-- ${name}`);
  try { await f(); } catch (e) { check(false, `${name} (threw)`, (e as Error).message.split('\n')[0]); }
}
async function shot(page: Page, name: string) {
  if (shots) await page.screenshot({ path: path.join(EVID, `range-${name}.png`) });
}

const golden = (f: string) => fs.readFileSync(path.join(GOLD, f), 'utf8');
const nCalls = (page: Page) => page.evaluate(() => window.__chant?.calls.length ?? 0);
/** Waits for a new speak() call after `n`, then compares the whole string with capture `file`. */
async function expectCall(page: Page, n: number, file: string, what: string) {
  await page.waitForFunction((k) => (window.__chant?.calls.length ?? 0) > k, n, { timeout: 60000 });
  const text = await page.evaluate(() => window.__chant?.text ?? '');
  const g = golden(file);
  let at = 0;
  while (at < Math.min(text.length, g.length) && text[at] === g[at]) at++;
  check(text === g, `${what} = ${file} byte for byte`, text === g ? { bytes: text.length } : { ours: text.length, golden: g.length, firstDiffAt: at, ours_: text.slice(at, at + 60) });
}
const stopDisabled = (page: Page) => page.locator('.toolbar .tb.stop').isDisabled();
async function waitIdle(page: Page, timeout = 120000) {
  await page.waitForFunction(() => (document.querySelector('.toolbar .tb.stop') as HTMLButtonElement | null)?.disabled === true, null, { timeout });
}
async function stop(page: Page) {
  await page.keyboard.press('F2');
  await waitIdle(page, 10000);
}
const word = (page: Page, key: string) => page.locator(`.hebrew .w[data-key="${key}"]`).first();
const inRange = (page: Page) => page.$$eval('.hebrew .w.in-range', (e) => e.map((x) => x.getAttribute('data-key')));
const iconOf = (page: Page) => page.$$eval('.play-opt-main .play-ico', (e) => e.map((x) => x.getAttribute('data-icon')));
async function menuItem(page: Page, label: string) {
  await page.mouse.move(5, 700);
  await page.locator('.play-opt-main').hover();
  await page.waitForSelector('.play-menu', { timeout: 5000 });
  // exact label: "Play selected Word" is also a case-insensitive substring of "Repeat play selected words"
  await page.locator('.play-menu-item', { hasText: new RegExp(`^${label}$`) }).click();
  await page.mouse.move(5, 700);
}

const browser = acknowledgeStyleNotices(await chromium.launch({ executablePath: findChromium(), args: ['--autoplay-policy=no-user-gesture-required'] }));
try {
  const page = await browser.newPage({ viewport: { width: 1600, height: 1200 } });
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${base}/#${encodeURIComponent("B'reisheet")}/0/KOHEN`);
  await page.waitForSelector('.hebrew .w[data-key="0.0"]', { timeout: 60000 });
  await page.waitForSelector('.staff-pane svg.system', { timeout: 60000 });

  await section('A. Play (with options)', async () => {
    check(JSON.stringify(await iconOf(page)) === JSON.stringify(['verse', 'aliyah']), 'fresh button: the verse and aliyah icons', await iconOf(page));
    await word(page, '0.0').click();
    await page.locator('.play-opt-main').hover();
    await page.waitForSelector('.play-menu', { timeout: 5000 });
    const items = await page.$$eval('.play-menu-item', (e) => e.map((x) => [x.textContent?.trim(), x.querySelector('.play-ico')?.getAttribute('data-icon')]));
    check(JSON.stringify(items) === JSON.stringify([['Repeat play selected words', 'repeat'], ['Play to end of Aliyah', 'aliyah'],
      ['Play to end of Verse', 'verse'], ['Play to end of Trope Group', 'group'], ['Play selected Word', 'word']]), 'menu items in order, with icons', items);
    await shot(page, 'menu');
    for (const [label, mode, file] of [['Play to end of Verse', 'verse', 'm553-menu-verse.txt'], ['Play to end of Aliyah', 'aliyah', 'm553-menu-aliyah.txt'],
      ['Play to end of Trope Group', 'group', 'm553-menu-group.txt'], ['Play selected Word', 'word', 'm553-menu-word.txt']] as const) {
      const n = await nCalls(page);
      await menuItem(page, label);
      await expectCall(page, n, file, `menu "${label}"`);
      check(JSON.stringify(await iconOf(page)) === JSON.stringify([mode]), `the button takes the ${mode} icon`, await iconOf(page));
      if (mode === 'aliyah') {
        check(await page.locator('.play-opt-main').isDisabled(), 'Play (with options) greyed while playing', true);
        await shot(page, 'after-menu-aliyah');
      }
      await stop(page);
      if (mode === 'verse') await shot(page, 'after-verse');
    }
    // the button now holds "Play selected Word": a click plays it again
    const n = await nCalls(page);
    await page.locator('.play-opt-main').click();
    await expectCall(page, n, 'm553-menu-word.txt', 'the button plays its item (word)');
    await waitIdle(page);
  });

  await section('B. click + Shift+click', async () => {
    await word(page, '0.0').click();
    await word(page, '0.2').click({ modifiers: ['Shift'] });
    const r = await inRange(page);
    check(JSON.stringify(r) === JSON.stringify(['0.0', '0.1', '0.2']), 'three words boxed', r);
    const boxes = await page.$$eval('.hebrew .w.in-range', (e) => e.map((x) => getComputedStyle(x).backgroundColor));
    check(boxes.every((b) => b === 'rgb(200, 200, 200)'), 'each its own grey box', boxes);
    const staffBoxes = await page.locator('.staff-pane .staff-box').count();
    const w = await page.locator('.staff-pane .staff-box').first().getAttribute('width');
    check(staffBoxes === 1 && Number(w) > 150, 'one span box over the range in the score', { staffBoxes, width: w });
    await shot(page, 'range-sel');
  });

  await section('C. Shift+Left ×3, F5 plays the range once', async () => {
    await word(page, '0.1').click();
    for (let i = 0; i < 3; i++) await page.keyboard.press('Shift+ArrowLeft');
    const r = await inRange(page);
    check(JSON.stringify(r) === JSON.stringify(['0.1', '0.2', '0.3', '0.4']), 'bara…ha-shamayim boxed', r);
    await shot(page, 'range2-sel');
    const n = await nCalls(page);
    await page.keyboard.press('F5');
    await expectCall(page, n, 'm553-f5-range.txt', 'F5 on the range');
    await waitIdle(page);
    await page.waitForTimeout(1500);
    check(await nCalls(page) === n + 1, 'played once (no second pass)', { calls: (await nCalls(page)) - n });
  });

  await section('D. F3 repeats until F2', async () => {
    const n = await nCalls(page);
    await page.keyboard.press('F3');
    await expectCall(page, n, 'm553-f3-range2.txt', 'F3 pass 1');
    await page.waitForFunction((k) => (window.__chant?.calls.length ?? 0) >= k + 2, n, { timeout: 120000 });
    await expectCall(page, n + 1, 'm553-f3-range2.txt', 'F3 pass 2');
    await shot(page, 'range-during');
    const third = await page.waitForFunction((k) => (window.__chant?.calls.length ?? 0) >= k + 3, n, { timeout: 120000 }).then(() => true, () => false);
    const passes = (await nCalls(page)) - n;
    const same = await page.evaluate(() => window.__chant?.calls.slice(-3).map((c) => c.bytes) ?? []);
    check(third && passes >= 3 && same.every((b) => b === 626), 'a third pass started by itself, each the 626 B range string', { passes, bytes: same });
    await page.keyboard.press('F2');
    await waitIdle(page, 10000);
    check(await stopDisabled(page), 'F2: Stop greyed', true);
    const after = await nCalls(page);
    await page.waitForTimeout(4000);
    check(await nCalls(page) === after, 'no pass after F2', { calls: (await nCalls(page)) - after });
    await shot(page, 'range2-afterF2');
  });

  await section('E. Space toggles', async () => {
    await word(page, '0.1').click();
    const n = await nCalls(page);
    await page.keyboard.press(' ');
    await expectCall(page, n, 'm553-space-fresh.txt', 'Space on one word');
    check(!(await stopDisabled(page)), 'playing after the first Space', true);
    await shot(page, 'space-during');
    await page.keyboard.press(' ');
    await waitIdle(page, 10000);
    check(await stopDisabled(page), 'the second Space stops', true);
    await page.waitForTimeout(1000);
    check(await nCalls(page) === n + 1, 'one call', { calls: (await nCalls(page)) - n });
    // keyboard: focus another word (as Tab does) and Space plays from THAT word (et, 1:1: its first mark is 11)
    await word(page, '0.3').focus();
    const m = await nCalls(page);
    await page.keyboard.press(' ');
    await page.waitForFunction((k) => (window.__chant?.calls.length ?? 0) > k, m, { timeout: 60000 });
    const head = await page.evaluate(() => window.__chant?.text.slice(0, 200) ?? '');
    check(head.includes('[jh-][:index mark 11]['), 'Space on a focused word plays from it', head.slice(-60));
    check(await word(page, '0.3').evaluate((e) => e.classList.contains('sel')), 'and selects it', true);
    await page.keyboard.press(' ');
    await waitIdle(page, 10000);
  });

  await section('F. double-click', async () => {
    let n = await nCalls(page);
    await word(page, '0.2').dblclick();
    await expectCall(page, n, 'm553-dbl-hebrew.txt', 'double-click elohim (Hebrew)');
    await waitIdle(page);
    check(await word(page, '0.2').evaluate((e) => e.classList.contains('sel')), 'elohim selected', true);
    await shot(page, 'dbl-hebrew');
    n = await nCalls(page);
    const hit = page.locator('.staff-pane rect.hit[data-word="0.1"]').last();
    await hit.dblclick();
    await expectCall(page, n, 'm553-dbl-score.txt', 'double-click a lyric of bara (score)');
    await waitIdle(page);
    check(await word(page, '0.1').evaluate((e) => e.classList.contains('sel')), 'bara selected', true);
    await shot(page, 'dbl-score');
  });

  await section('G. F4 and F5', async () => {
    await word(page, '0.0').click();
    const opt = await page.getAttribute('.play-opt-main', 'data-option');
    let n = await nCalls(page);
    await page.keyboard.press('F4');
    await expectCall(page, n, 'm553-f4-rishon.txt', `F4 (the button holds "${opt}")`);
    await waitIdle(page);
    await word(page, '0.1').click();
    n = await nCalls(page);
    await page.keyboard.press('F5');
    await expectCall(page, n, 'm553-f5-single.txt', 'F5 on one word');
    await stop(page);
  });

  await section('I. the status-bar trope name follows the melody (tt-38p, door msg 50632)', async () => {
    const status = () => page.locator('footer.status').innerText();
    await word(page, '0.1').click(); // Gen 1:1 bara
    check((await status()).trim() === '(GEN 1:1)  Trope: MUNACH', 'Common Melody: bara reads MUNACH', await status());
    await page.locator('.toolbar button', { hasText: 'What you hear' }).hover();
    await page.locator('#hear-melody').selectOption({ label: 'Sephardic - Moroccan - (Idelsohn)' });
    await page.waitForTimeout(300);
    check((await status()).trim() === '(GEN 1:1)  Trope: SHOFAR HOLEICH', 'Idelsohn: bara reads SHOFAR HOLEICH', await status());
    await shot(page, 'trope-name-idelsohn');
    await page.locator('#hear-melody').selectOption({ label: 'Ashkenazic - Common Melody' });
    await page.waitForTimeout(300);
    check((await status()).trim() === '(GEN 1:1)  Trope: MUNACH', 'back to Common: MUNACH', await status());
    await page.mouse.move(800, 1100);
  });

  await section('H. no hotkeys in a modal or a field', async () => {
    const n = await nCalls(page);
    await page.locator('.toolbar button', { hasText: 'Readings' }).click();
    await page.waitForSelector('[aria-modal="true"]', { timeout: 5000 });
    await page.keyboard.press('F5');
    await page.keyboard.press('F3');
    await page.waitForTimeout(800);
    check(await nCalls(page) === n, 'F5/F3 with the Readings dialog open: nothing', { calls: (await nCalls(page)) - n });
    await page.keyboard.press('Escape');
    await page.waitForSelector('[aria-modal="true"]', { state: 'detached', timeout: 5000 });
    // a drop-down: the Melody select of "What you hear" (the toolbar's Tradition select is gone, tt-38p)
    await page.locator('.toolbar button', { hasText: 'What you hear' }).hover();
    await page.locator('#hear-melody').focus();
    await page.keyboard.press(' ');
    await page.keyboard.press('F5');
    await page.waitForTimeout(800);
    check(await nCalls(page) === n, 'Space/F5 in a drop-down: nothing', { calls: (await nCalls(page)) - n });
  });

  check(errors.length === 0, 'no page errors', errors);
} finally {
  await browser.close();
}
console.log(failures.length ? `\n${failures.length} FAILED: ${failures.join('; ')}` : '\nALL PASS');
process.exit(failures.length ? 1 : 0);
