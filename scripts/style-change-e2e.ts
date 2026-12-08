// End-to-end check that the staff and the audio cannot disagree about the melody style, and that a part whose range
// does not expand says so in the staff pane. Playwright's cached headless Chromium, the real emulator engine.
// Usage: start a dev server on a free port (never the user's 5199), e.g.
//   nice -19 npx vite --port 5597 --strictPort --host 127.0.0.1 &
//   nice -19 npx tsx scripts/style-change-e2e.ts [baseUrl]
// Checks:
//  1. Vayishlach / Shabbat / Chamishi, GEN33:21-35:11 (data-rulings/known-data-issues.json): read as 34:1-35:11 since
//     tt-0h6 (693e6f6), so the staff is drawn (it was a range error); never "Loading the melody…" forever.
//  2. Choosing a style in "What you hear" while the first Play is still LOADING (the engine's DLL fetch held back)
//     stops it: Play is usable again at once and the old style is never sung; the next Play sings.
//  3. Choosing a style while PLAYING stops playback (Play enabled, Stop disabled, no sung word); the menu stays
//     enabled while playing.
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

const base = process.argv[2] ?? 'http://127.0.0.1:5597';
const failures: string[] = [];
const check = (ok: boolean, what: string, detail: unknown) => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${what}: ${JSON.stringify(detail)}`);
  if (!ok) failures.push(what);
};

async function open(page: Page, hash: string) {
  await page.goto(`${base}/${hash}`);
  await page.waitForSelector('.hebrew .w', { timeout: 30000 });
}
const hearButton = (page: Page) => page.getByRole('button', { name: /What you hear/ });
/** Pick, in the "What you hear" panel's Melody list, the first style that is not the chosen one; returns its name. */
async function pickOtherStyle(page: Page): Promise<string> {
  await hearButton(page).hover();
  await page.waitForSelector('.hear-panel #hear-melody');
  const name = await page.$eval('#hear-melody', (s) => [...(s as HTMLSelectElement).options].find((o) => !o.selected)!.value);
  await page.selectOption('#hear-melody', name);
  await page.mouse.move(800, 1000); // leave: the panel closes
  return name.trim();
}
const playState = async (page: Page) => ({
  play: await page.isEnabled('.transport .play'),
  stop: await page.isEnabled('.transport .stop'),
  sung: await page.locator('.hebrew .w.sung').count(),
});

const browser = acknowledgeStyleNotices(await chromium.launch({ executablePath: findChromium(), args: ['--autoplay-policy=no-user-gesture-required'] }));
try {
  const errors: string[] = [];
  const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  // Count the utterances the page sends to the engine worker (ChantPlayer.play posts one 'speak' each).
  await page.addInitScript(() => {
    const w = window as unknown as { __speaks: number };
    w.__speaks = 0;
    const post = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function (this: Worker, m: unknown, ...rest: unknown[]) {
      if ((m as { type?: string })?.type === 'speak') w.__speaks++;
      return (post as (...a: unknown[]) => void).call(this, m, ...rest);
    };
  });
  const speaks = () => page.evaluate(() => (window as unknown as { __speaks: number }).__speaks);

  // 1. A part whose range does not expand.
  await page.goto(`${base}/#Vayishlach/0/CHAMISHI`);
  await page.waitForSelector('.staff-pane', { timeout: 30000 });
  // the styles load in well under this; still "Loading the melody…" after it means it never ends
  await page.waitForSelector('.staff-pane [role="alert"]', { timeout: 15000 }).catch(() => {});
  const pane = (await page.textContent('.staff-pane'))?.trim() ?? '';
  // the staff, no error, and Chamishi's 34:1 on it (the continuous reading draws every tab's staff, tt-8hr)
  const on = await page.evaluate(() => [...document.querySelectorAll('.staff-pane .vlabel')].map((t) => t.textContent));
  check(!pane.includes('could not') && !pane.includes('Loading the melody') && (await page.locator('.staff-pane svg.system').count()) > 0,
    'Vayishlach Chamishi (GEN33:21-35:11, read 34:1-35:11, tt-0h6): the staff is drawn, no error', { pane: pane.slice(0, 80), labels: on.slice(0, 4) });

  // 2. A style change while the first Play is loading. The engine worker's fetches (the DLL bundle) are held for
  // HOLD_MS, so the player is still loading (no audio yet) when the style changes.
  const HOLD_MS = 6000;
  await page.context().route('**/vendor/dectalk/**', async (r) => { await new Promise((ok) => setTimeout(ok, HOLD_MS)); await r.continue(); });
  await open(page, `#${encodeURIComponent("B'reisheet")}/0/KOHEN`);
  await page.waitForSelector('.staff-pane svg', { timeout: 30000 });
  await page.click('.transport .play');
  await page.waitForTimeout(300);
  const loading = { play: await page.isEnabled('.transport .play'), chunks: await page.evaluate(() => window.__chant?.chunks ?? null) };
  const picked = await pickOtherStyle(page);
  check(!loading.play && loading.chunks === 0, 'the style was changed while the Play was loading (no audio yet)', { loading, picked });
  await page.waitForTimeout(500);
  check((await playState(page)).play && !(await playState(page)).stop, 'Play is enabled, Stop disabled, right after the style change', await playState(page));
  // Past the hold: the abandoned utterance must never sound (its chunks are dropped by id).
  await page.waitForTimeout(HOLD_MS + 4000);
  const stale = { chunks: await page.evaluate(() => window.__chant?.chunks ?? 0), sung: await page.locator('.hebrew .w.sung').count() };
  check(stale.chunks === 0 && stale.sung === 0, 'the old style is never sung after the change', stale);
  await page.context().unroute('**/vendor/dectalk/**');
  // Positive control: the next Play sings (one more utterance, two in all).
  await page.click('.transport .play', { timeout: 5000 }).catch(() => {});
  await page.waitForFunction(() => (window.__chant?.sung.length ?? 0) >= 2, null, { timeout: 120000 }).catch(() => {});
  const ids = { speaks: await speaks(), sung: await page.evaluate(() => window.__chant?.sung.length ?? 0) };
  check(ids.speaks === 2 && ids.sung >= 2, 'the next Play sings (two utterances sent to the engine in all)', ids);

  // 3. A style change while playing.
  check(await hearButton(page).isEnabled(), '"What you hear" is enabled while playing', true);
  const before = await playState(page);
  const picked2 = await pickOtherStyle(page);
  await page.waitForTimeout(300);
  const after = await playState(page);
  check(before.stop && after.play && !after.stop && after.sung === 0, 'choosing a style while playing stops playback', { before, picked2, after });

  check(errors.length === 0, 'no console or page errors', errors);
  console.log(JSON.stringify({ failures }));
  if (failures.length) process.exitCode = 1;
} finally {
  await browser.close();
}
