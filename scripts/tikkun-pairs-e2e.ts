// The Tikkun's line pairs stay level whatever arrives after they were paired (tt-fnf). m6-part2-e2e B and fit-width-e2e
// D failed now and then: the STaM and pointed columns drifted 1.25 px apart from line 7 of Gen 1. The pairing (each
// pair of lines given the taller one's height, ReadingView fit) ran when the lines or the size changed; the melody
// styles load on their own (App loadStyles), and when they came after the pairing the special-melody underline
// (.cell.tip, border-bottom 1px: Gen 1 lines 5 and 6) made those lines 1px taller in the STaM column and 0.375px in the
// pointed one, with nothing to pair them again. A web font that finishes loading late changes heights the same way.
// This script makes the order certain: in a fresh browser context one resource (the melody styles, or one font face)
// is answered only once the app has fitted the size and paired the lines at it (plus --delay ms); then every line pair
// must have the same top and height. Each held resource in turn, and nothing held back (the control).
// Since tt-vvg the pairs are level by the grid (styles.css .tikkun: each column a subgrid over the Tikkun's rows), not by
// a measuring pass: this script checks that it holds whatever arrives late.
// Usage: start a dev server, e.g.
//   nice -19 npx vite --port 5189 --strictPort --host 127.0.0.1 &
//   nice -19 npx tsx scripts/tikkun-pairs-e2e.ts [baseUrl] [--delay=500] [--only=<name>]
// Exits non-zero on any failure.
import { chromium, type Browser } from 'playwright-core';
import { acknowledgeStyleNotices } from './lib/e2e-prefs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

function findExe(): string {
  const root = path.join(os.homedir(), '.cache/ms-playwright');
  for (const [dir, rel] of [['chromium_headless_shell-1243', 'chrome-headless-shell'], ['chromium-1243', 'chrome']]) {
    const base = path.join(root, dir);
    if (!fs.existsSync(base)) continue;
    for (const sub of fs.readdirSync(base)) {
      const exe = path.join(base, sub, rel);
      if (fs.existsSync(exe) && fs.statSync(exe).isFile()) return exe;
    }
  }
  throw new Error(`no cached chromium under ${root}`);
}

const args = process.argv.slice(2);
const base = args[0] && !args[0].startsWith('--') ? args[0] : 'http://127.0.0.1:5189';
const delay = Number(args.find((a) => a.startsWith('--delay='))?.slice(8) ?? 500);
const only = args.find((a) => a.startsWith('--only='))?.slice(7) ?? null;
const failures: string[] = [];
const check = (ok: boolean, what: string, detail: unknown) => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${what}: ${JSON.stringify(detail)?.slice(0, 700)}`);
  if (!ok) failures.push(what);
};
const B = encodeURIComponent("B'reisheet");
// What can arrive after the pairing: the melody styles (the special-melody underline), and the faces the Tikkun draws
// with (styles.css @font-face; *Centred: the pointed column's three centred faces, tt-0id). null: nothing held back.
const HOLDS: (null | { name: string; glob: string })[] = [
  null,
  { name: 'melody styles', glob: '**/content/encodings/tropedef*' }, // App loadStyles (TROPEDEF_FILES)
  ...['*Centred.ttf', 'TTHebrewCentred.ttf', 'StamAshkenazCLM.ttf', 'SILEOT.ttf', 'TTInkLetters.ttf']
    .map((f) => ({ name: f, glob: `**/fonts/${f}` })),
];
const PREFS = { tropeColors: false, pausalColors: false, stamColors: false, showEnglish: true, showMusic: true, underlineMelodies: true,
  hebrewFont: 'stam-left', stackGroups: false, hebrewLeft: false, lineBreaks: true, hebrewSize: 30, xlatSize: 15, musicSpaces: 1,
  hebrewUnderMusic: false, noAutoPopup: false };

async function run(browser: Browser, hold: { name: string; glob: string } | null) {
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 1200 } });
  const page = await ctx.newPage();
  await page.addInitScript(() => { (globalThis as unknown as { __name: (f: unknown) => unknown }).__name = (f) => f; });
  // as m6-part2-e2e opens a view: the app with no reading, the prefs, the reading, a reload
  await page.goto(`${base}/`);
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate((p) => localStorage.setItem('tt.prefs', JSON.stringify({ ...JSON.parse(localStorage.getItem('tt.prefs') ?? '{}'), ...p })), PREFS);
  const held: string[] = [];
  let release: () => void = () => {};
  const gate = new Promise<void>((f) => { release = f; });
  if (hold) await page.route(hold.glob, async (r) => { held.push(r.request().url()); await gate; await r.continue(); });
  await page.goto(`${base}/#${B}/0/KOHEN`, { waitUntil: 'commit' });
  await page.reload({ waitUntil: 'commit' }); // a held font holds the load event
  await page.waitForSelector('.tikkun > .trope-col .w', { timeout: 30000 });
  // drawn at the fitted size
  await page.waitForFunction(() => {
    const w = window as unknown as { __hebrewFit?: { px: number } | null };
    const px = w.__hebrewFit?.px, col = document.querySelector<HTMLElement>('.tikkun > .trope-col');
    return !!px && !!col && Math.abs(parseFloat(col.style.fontSize) - px) < 0.01;
  }, undefined, { timeout: 60000 });
  await page.waitForTimeout(hold ? delay : 0);
  release();
  if (hold?.name === 'melody styles') await page.waitForSelector('.tikkun .cell.tip', { timeout: 30000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(150);
  const t = await page.evaluate(() => {
    const [a, b] = [...document.querySelectorAll('.tikkun > .hebrew')].map((c) => [...c.querySelectorAll<HTMLElement>(':scope > .line')]);
    const bad: string[] = [];
    (b ?? []).forEach((l, i) => {
      const x = a?.[i]?.getBoundingClientRect(), y = l.getBoundingClientRect();
      if (!x || Math.abs(x.top - y.top) > 1 || Math.abs(x.height - y.height) > 1)
        bad.push(`${i} top ${x?.top.toFixed(2)}/${y.top.toFixed(2)} h ${x?.height.toFixed(2)}/${y.height.toFixed(2)} min ${l.style.minHeight}`);
    });
    return {
      lines: [a?.length ?? 0, b?.length ?? 0], bad: bad.slice(0, 3), nBad: bad.length,
      tips: document.querySelectorAll('.tikkun .cell.tip').length,
      faces: [...document.fonts].filter((f) => f.status !== 'unloaded').map((f) => `${f.family.replace(/"/g, '')}:${f.status}`).join(' '),
    };
  });
  check(t.lines[0] === t.lines[1] && t.lines[0] > 30 && t.nBad === 0 && t.tips > 0,
    `Gen 1 Tikkun, ${hold ? `${hold.name} held back until paired + ${delay}ms (${held.length} request${held.length === 1 ? '' : 's'})` : 'nothing held back'}: every line pair level`, t);
  await ctx.close();
  return held.length;
}

async function main() {
  const browser = acknowledgeStyleNotices(await chromium.launch({ executablePath: findExe() }));
  let heldAny = 0;
  for (const h of HOLDS.filter((x) => !only || x === null || x.name === only)) heldAny += await run(browser, h);
  // positive control: the interception did hold back something the Tikkun asked for
  check(heldAny > 0, 'positive control: a held-back resource was requested by the Tikkun', heldAny);
  await browser.close();
  if (failures.length) { console.log(`\n${failures.length} FAILED:\n  ${failures.join('\n  ')}`); process.exit(1); }
  console.log('\nall passed');
}
main().catch((e) => { console.error(e); process.exit(1); });
