// End-to-end check of M4 T1 (the Instr. track and the Voice / Instr. volume rows) in Playwright's cached headless
// Chromium with the real emulator engine. Usage: start a dev server on a free port (never the user's 5199), e.g.
//   nice -19 node node_modules/vite/bin/vite.js --port 5197 --strictPort &
//   nice -19 npx tsx scripts/instr-e2e.ts [baseUrl]
// Checks: the Volume rows start at Voice 3, Instr. 3 (fresh storage) and persist across a reload; the Instr. bus is 0
// until "Play instrument accompaniment" is ticked, then follows its level live; every note event among the first marks gets exactly one instrument note-on and no rest does;
// each note-on is at its index mark's audio time, computed independently from the scheduled PCM chunk that holds
// the mark (chunk start + offset / 11025), within one render quantum (128 frames); Stop ends the note-ons.
import { chromium, type Page } from 'playwright-core';
import { acknowledgeStyleNotices } from './lib/e2e-prefs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { ChantStats } from '../src/ui/player';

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

const base = process.argv[2] ?? 'http://127.0.0.1:5197';
const RATE = 11025;
const NOTES = 150; // note-ons to collect before judging
const failures: string[] = [];
const check = (ok: boolean, what: string, detail: unknown) => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${what}: ${JSON.stringify(detail)}`);
  if (!ok) failures.push(what);
};
const near = (a: number, b: number) => Math.abs(a - b) < 1e-9;
const stats = (page: Page) => page.evaluate(() => JSON.parse(JSON.stringify(window.__chant ?? null))) as Promise<ChantStats | null>;
const level = (page: Page, row: string) => page.getAttribute(`.vol-row[data-vol="${row}"] .vol-bar`, 'aria-valuenow').then(Number);
const click = async (page: Page, row: string, btn: 'inc' | 'dec', n: number) => {
  for (let i = 0; i < n; i++) await page.click(`.vol-row[data-vol="${row}"] .${btn}`);
};

const browser = acknowledgeStyleNotices(await chromium.launch({ executablePath: findChromium(), args: ['--autoplay-policy=no-user-gesture-required'] }));
try {
  const errors: string[] = [];
  const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  const url = `${base}/#${encodeURIComponent("B'reisheet")}/0/KOHEN`;
  await page.goto(url);
  await page.waitForSelector('.hebrew .w', { timeout: 30000 });

  // M4: 7 positions (0–6), both default 3 (sliders-default.png). M5: the Instr. track sounds only with "Play instrument
  // accompaniment" ticked in "What you hear" (default off); the voice level goes into the speak() string, so its bus is unity.
  check((await level(page, 'Voice')) === 3 && (await level(page, 'Instr.')) === 3, 'defaults: Voice 3, Instr. 3', [await level(page, 'Voice'), await level(page, 'Instr.')]);
  await click(page, 'Instr.', 'inc', 3);
  check(await page.isDisabled('.vol-row[data-vol="Instr."] .inc'), 'Instr. + is disabled at 6', true);
  await click(page, 'Voice', 'dec', 1);
  await page.reload();
  await page.waitForSelector('.hebrew .w', { timeout: 30000 });
  check((await level(page, 'Voice')) === 2 && (await level(page, 'Instr.')) === 6, 'levels persist across a reload', [await level(page, 'Voice'), await level(page, 'Instr.')]);

  await page.click('.transport .play');
  await page.waitForFunction(() => (window.__chant?.chunks ?? 0) > 0, null, { timeout: 120000 });
  const g0 = (await stats(page))!.gains;
  check(g0.voice === 1 && g0.instr === 0, 'at Play: voice bus unity; Instr. bus 0 (accompaniment off by default)', g0);
  await page.locator('.toolbar button', { hasText: 'What you hear' }).hover();
  await page.locator('.hear-panel input[name="playInstrument"]').check();
  await page.mouse.move(800, 1000);
  await page.waitForTimeout(100);
  const g1 = (await stats(page))!.gains;
  check(g1.voice === 1 && near(g1.instr, 1), 'accompaniment ticked: the Instr. bus follows its level (6 of 6 = 1), live', g1);
  await click(page, 'Instr.', 'dec', 2);
  await page.waitForTimeout(100);
  const g2 = (await stats(page))!.gains;
  check(near(g2.instr, (4 / 6) ** 2), 'Instr. level applies live ((4/6)^2)', g2);

  await page.waitForFunction((n) => (window.__chant?.noteOns.length ?? 0) >= n, NOTES, { timeout: 120000 });
  const s = (await stats(page))!;
  check(s.engine === 'emulator', 'engine is the emulator', s.engine);
  const marks = s.firstMarks;
  // The judged range: marks up to the last one whose note (if any) must have started by now.
  const lastOn = Math.max(...s.noteOns.map((n) => n.mark));
  const judged = marks.filter((m) => m.mark < lastOn);
  const noteMarks = judged.filter((m) => s.kinds[m.mark] === 'n').map((m) => m.mark);
  const restMarks = judged.filter((m) => s.kinds[m.mark] === 'r').map((m) => m.mark);
  const ons = new Map<number, number>();
  const dup: number[] = [];
  for (const n of s.noteOns) { if (ons.has(n.mark)) dup.push(n.mark); ons.set(n.mark, n.when); }
  check(noteMarks.length >= 100, 'positive control: at least 100 note marks judged', noteMarks.length);
  check(restMarks.length > 0, 'positive control: rests are in the judged range', restMarks.length);
  check(dup.length === 0, 'no mark has two note-on entries', dup);
  check(noteMarks.every((m) => ons.has(m)), 'every note event gets a note-on', noteMarks.filter((m) => !ons.has(m)));
  check(restMarks.every((m) => !ons.has(m)), 'no rest gets a note-on', restMarks.filter((m) => ons.has(m)));

  const markTime = (sample: number) => {
    const c = s.chunkTimes.find((k) => sample >= k.startSample && sample < k.startSample + k.length);
    return c ? c.when + (sample - c.startSample) / RATE : NaN;
  };
  const quantum = 128 / s.ctxRate;
  const errs = noteMarks.map((m) => {
    const mk = marks.find((x) => x.mark === m)!;
    return { mark: m, err: (ons.get(m)! - markTime(mk.sample)) * s.ctxRate };
  });
  const worst = errs.reduce((a, b) => (Math.abs(b.err) > Math.abs(a.err) || Number.isNaN(b.err) ? b : a), { mark: -1, err: 0 });
  console.log(`    ${errs.length} note-ons; ctx ${s.ctxRate} Hz; underruns ${s.underruns}; worst |error| ${Math.abs(worst.err).toFixed(3)} frames at mark ${worst.mark}`);
  check(errs.every((e) => Math.abs(e.err) <= 128), `each note-on is at its mark's chunk-timeline time within one render quantum (${(quantum * 1000).toFixed(2)} ms)`,
    errs.filter((e) => !(Math.abs(e.err) <= 128)).slice(0, 10));

  await page.click('.transport .stop');
  await page.waitForTimeout(200);
  const n0 = (await stats(page))!.noteOns.length;
  await page.waitForTimeout(800);
  check((await stats(page))!.noteOns.length === n0, 'no note-ons after Stop', n0);

  check(errors.length === 0, 'no console or page errors', errors);
  console.log(JSON.stringify({ failures }));
  if (failures.length) process.exitCode = 1;
} finally {
  await browser.close();
}
