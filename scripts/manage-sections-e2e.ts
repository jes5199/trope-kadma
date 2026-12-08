// E2E of the "Manage sections" dialog (tt-nhw) against the original's (docs/OBSERVED.md batch 4,
// $TT_HANDOFF/shots/m4/m4-manage-sections-dialog.png). Usage, with a dev server running:
//   npx tsx scripts/manage-sections-e2e.ts [baseUrl] [screenshot.png]
// Checks: a tab checkbox opens the modal (and does not toggle by itself); the caption, tree heading, section labels,
// buttons and side text; double-click jumps to a section; Cancel discards; Ctrl-C copies the list; Clear/Check all;
// OK greys the unticked tabs, clears their checkboxes and jumps back to the first section's first verse. Writes a
// screenshot of the open dialog (1600×1200, as the reference). Exits non-zero on any failure.
import { chromium } from 'playwright-core';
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
const out = process.argv[3] ?? 'docs/evidence/m4-manage-sections.png';
const failures: string[] = [];
const check = (ok: boolean, what: string, detail: unknown) => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${what}: ${JSON.stringify(detail)}`);
  if (!ok) failures.push(what);
};
const LABELS = ['Kohen: GEN1:1-2:3', 'Levi: GEN2:4-2:19', 'Shlishi: GEN2:20-3:21', 'Revii: GEN3:22-4:18', 'Chamishi: GEN4:19-4:22',
  'Shishi: GEN4:23-5:24', 'Shvii: GEN5:25-6:8', 'Maftir: GEN6:5-6:8'];
const SIDE = "Hide sections by unchecking the box next to the section you want to hide. Use this to hide sections you don't want printed. Press Ctrl-C or Command-C to copy list to clipboard.";

const browser = acknowledgeStyleNotices(await chromium.launch({ executablePath: findChromium() }));
try {
  const errors: string[] = [];
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 1200 } });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: base });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`${base}/#${encodeURIComponent("B'reisheet")}/0/KOHEN`);
  await page.waitForSelector('.hebrew .w', { timeout: 60000 });
  await page.evaluate(() => document.fonts.ready);
  const dialog = '.ms[role="dialog"]';
  const ticks = () => page.$$eval('.tabs .tab input', (els) => els.map((e) => (e as HTMLInputElement).checked));
  const greys = () => page.$$eval('.tabs .tab', (els) => els.map((e) => e.classList.contains('off')));

  // Open from Shlishi's checkbox, as the shot (word 1:4 selected).
  await page.click('.hebrew .w[data-key="3.0"]');
  await page.click('.tabs .tab:nth-child(3) input');
  await page.waitForSelector(dialog, { timeout: 5000 });
  check((await ticks()).every(Boolean), 'clicking a tab checkbox opens the dialog without toggling it', await ticks());
  check((await page.textContent('.ms-title')) === 'Manage sections', 'title', await page.textContent('.ms-title'));
  check((await page.textContent('.ms-caption')) === 'Doubleclick to jump to a section:', 'caption', await page.textContent('.ms-caption'));
  check((await page.textContent('.ms-head')) === "B'reisheet: Shabbat:", 'tree heading', await page.textContent('.ms-head'));
  const labels = await page.$$eval('.ms-item span', (els) => els.map((e) => e.textContent));
  check(JSON.stringify(labels) === JSON.stringify(LABELS), 'one checkbox per section, labelled as the original', labels);
  const buttons = await page.$$eval('.ms .ms-btn', (els) => els.map((e) => e.textContent));
  check(['OK', 'Cancel', 'Help', 'Check all boxes', 'Clear all boxes'].every((b) => buttons.includes(b)), 'buttons', buttons);
  const side = (await page.$$eval('.ms-right p', (els) => els.map((e) => e.textContent))).join(' ');
  check(side === SIDE, 'side text', side);
  await page.screenshot({ path: out });
  console.log(`    screenshot ${out}`);

  // Ctrl-C copies the list.
  await page.keyboard.press('Control+c');
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  check(clip.startsWith("B'reisheet: Shabbat:\n") && LABELS.every((l) => clip.includes(`[x] ${l}`)), 'Ctrl-C copies the list', clip);

  // Cancel discards.
  await page.click('.ms-bottom .ms-btn:has-text("Clear all boxes")');
  const cleared = await page.$$eval('.ms-item input', (els) => els.map((e) => (e as HTMLInputElement).checked));
  check(cleared.every((c) => !c), 'Clear all boxes', cleared);
  await page.click('.ms-bottom .ms-btn:has-text("Check all boxes")');
  check((await page.$$eval('.ms-item input', (els) => els.every((e) => (e as HTMLInputElement).checked))), 'Check all boxes', true);
  await page.click('.ms-item:nth-child(2) input');
  await page.click('.ms-right .ms-btn:has-text("Cancel")');
  await page.waitForSelector(dialog, { state: 'detached', timeout: 5000 });
  check((await ticks()).every(Boolean) && (await greys()).every((g) => !g), 'Cancel discards the changes', await ticks());

  // Double-click jumps to a section (the dialog stays open: UNVERIFIED).
  await page.click('.tabs .tab:nth-child(1) input');
  await page.waitForSelector(dialog, { timeout: 5000 });
  await page.dblclick('.ms-item:nth-child(4) span');
  await page.waitForFunction(() => location.hash.endsWith('/REVII'), null, { timeout: 10000 }).catch(() => {});
  check((await page.evaluate(() => location.hash)).endsWith('/REVII'), 'double-click jumps to the section (Revii)', await page.evaluate(() => location.hash));

  // OK applies: untick Levi and Shvii.
  await page.click('.ms-item:nth-child(2) input');
  await page.click('.ms-item:nth-child(7) input');
  await page.click('.ms-right .ms-btn:has-text("OK")');
  await page.waitForSelector(dialog, { state: 'detached', timeout: 5000 });
  const t = await ticks(), g = await greys();
  check(JSON.stringify(t) === JSON.stringify([true, false, true, true, true, true, false, true]), 'OK clears the unticked tabs\' checkboxes', t);
  check(JSON.stringify(g) === JSON.stringify([false, true, false, false, false, false, true, false]), 'OK greys the unticked tabs', g);
  await page.waitForFunction(() => location.hash.endsWith('/KOHEN'), null, { timeout: 10000 }).catch(() => {});
  const top = await page.evaluate(() => {
    const first = document.querySelector('.hebrew .w');
    const r = first?.getBoundingClientRect();
    return { hash: location.hash, firstKey: (first as HTMLElement | null)?.dataset.key, visible: !!r && r.top >= 0 && r.bottom <= innerHeight, selected: document.querySelectorAll('.hebrew .w.sel, .hebrew .w.selected').length };
  });
  check(top.hash.endsWith('/KOHEN') && top.firstKey === '0.0' && top.visible, 'OK jumps back to the first section, first verse', top);
  // Reopening shows the applied state.
  await page.click('.tabs .tab:nth-child(1) input');
  await page.waitForSelector(dialog, { timeout: 5000 });
  const re = await page.$$eval('.ms-item input', (els) => els.map((e) => (e as HTMLInputElement).checked));
  check(JSON.stringify(re) === JSON.stringify(t), 'reopening shows the applied ticks', re);
  await page.keyboard.press('Escape');
  await page.waitForSelector(dialog, { state: 'detached', timeout: 5000 });
  check(errors.length === 0, 'no console or page errors', errors);
  console.log(JSON.stringify({ screenshot: out, failures }));
  if (failures.length) process.exitCode = 1;
} finally {
  await browser.close();
}
