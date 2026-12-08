// End-to-end check of the reader's Play/Stop (Task 13') with Playwright's cached headless Chromium and the real
// emulator engine. Usage: start a dev server on a free port (never the user's 5199), e.g.
//   node node_modules/vite/bin/vite.js --port 5599 &
//   npx tsx scripts/reader-chant-e2e.ts [baseUrl] [screenshot.png]
// Opens B'reisheet / Rishon, clicks Play and checks: PCM chunks arrive from the emulator; the highlighted word
// changes over time and walks the words of Gen 1:1 → 1:2 in the order of the hand-labelled golden marks 0..25
// (tests/fixtures/golden/gen1-1-5.json, an oracle independent of the app's mark map), each change drawn at
// the first frame after its engine mark (stats.sung's prev/t); the status bar names the trope; Stop clears the highlight; changing tab
// stops playback; no console errors. Exits non-zero on any failure.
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

const base = process.argv[2] ?? 'http://127.0.0.1:5599';
const out = process.argv[3] ?? 'docs/evidence/m2-reader-chant.png';
const failures: string[] = [];
const check = (ok: boolean, what: string, detail: unknown) => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${what}: ${JSON.stringify(detail)}`);
  if (!ok) failures.push(what);
};
const stats = (page: Page) => page.evaluate(() => JSON.parse(JSON.stringify(window.__chant ?? null))) as Promise<ChantStats | null>;

// Oracle: the words of golden marks 0..25 (notes only; a rest keeps the previous word), consecutive repeats merged.
const fix = JSON.parse(fs.readFileSync('tests/fixtures/golden/gen1-1-5.json', 'utf8')) as { marks: { n: number; kind: string; verse?: number; word?: number }[] };
const MARKS = 26;
const oracle: { key: string; mark: number }[] = [];
for (const m of fix.marks.slice(0, MARKS)) {
  if (m.kind !== 'note') continue;
  const key = `${m.verse! - 1}.${m.word}`;
  if (oracle[oracle.length - 1]?.key !== key) oracle.push({ key, mark: m.n });
}
if (oracle.length < 8) throw new Error(`oracle too short (${oracle.length}): wrong fixture?`);

const browser = acknowledgeStyleNotices(await chromium.launch({ executablePath: findChromium(), args: ['--autoplay-policy=no-user-gesture-required'] }));
try {
  const errors: string[] = [];
  const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
  // TT_CPU_THROTTLE=N slows the page (and the emulator's worker) N× through CDP: a reproducible stand-in for a loaded
  // box, where the emulator generates slower than realtime (tt-6v1).
  const throttle = Number(process.env.TT_CPU_THROTTLE ?? 0);
  if (throttle > 1) await (await page.context().newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: throttle });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  let dllFetches = 0; // the worker's fetch of the engine's DLL bundle (a dedicated worker's requests reach the context)
  page.context().on('request', (r) => { if (r.url().includes('/vendor/dectalk/US002.ttt')) dllFetches++; });
  await page.goto(`${base}/#${encodeURIComponent("B'reisheet")}/0/KOHEN`);
  await page.waitForSelector('.hebrew .w', { timeout: 30000 });
  await page.evaluate(() => document.fonts.ready);
  check(await page.isEnabled('.transport .play'), 'Play is enabled', true);
  check(await page.isDisabled('.transport .stop'), 'Stop is disabled before Play', true);
  check(await page.locator('.speed[role="group"]').count() === 1, 'Speed control present', true);
  check(await page.evaluate(() => !window.__chant), 'no worker/player before the first Play (lazy)', true);

  const t0 = Date.now();
  await page.click('.transport .play');
  await page.waitForFunction(() => (window.__chant?.chunks ?? 0) > 0, null, { timeout: 120000 });
  const first = await stats(page);
  check(first?.engine === 'emulator', 'engine is the emulator (not the mock)', first?.engine);
  console.log(`    first audio after ${((Date.now() - t0) / 1000).toFixed(1)} s`);

  // Wait until the highlight has walked past the oracle's words.
  await page.waitForFunction((n) => (window.__chant?.sung.length ?? 0) >= n, oracle.length + 1, { timeout: 60000 });
  const s = (await stats(page))!;
  const sungDom = await page.$$eval('.hebrew .w.sung', (els) => els.map((e) => (e as HTMLElement).dataset.key));
  const status = (await page.textContent('.status')) ?? '';
  fs.mkdirSync(path.dirname(out), { recursive: true });
  await page.screenshot({ path: out });

  check(s.chunks > 1 && s.samples > 11025, 'audio chunks arrive (> 1 s of PCM)', { chunks: s.chunks, samples: s.samples });
  check(s.marks >= MARKS, `index marks arrive (>= ${MARKS})`, s.marks);
  const got = s.sung.slice(0, oracle.length).map((x) => x.key);
  check(JSON.stringify(got) === JSON.stringify(oracle.map((o) => o.key)), `highlight walks the golden words of marks 0..${MARKS - 1} in order`, { got, want: oracle.map((o) => o.key) });
  check(new Set(s.sung.map((x) => x.key)).size >= oracle.length, 'the highlighted word changes over time', s.sung.length);
  // tt-6v1, play-halts: the playhead never steps back (an underrun holds the next chunks; the playhead waits).
  check(s.sung.every((x, i) => i === 0 || x.t >= s.sung[i - 1].t), 'the highlight playhead never moves backwards', s.sung.map((x) => x.t).slice(0, 40));
  const b = s as unknown as Record<string, unknown>;
  console.log(`    buffer: underruns=${s.underruns} maxLiveSources=${b.maxLiveSources} startMs=${b.startMs} lead=${b.lead} genRate=${b.genRate} expectedSec=${b.expectedSec} held=${b.held}`);
  // Each change is drawn at the first frame whose playhead reaches its first mark's sample: not before the mark
  // (t >= sample), and not a frame late (the frame before had not reached it: prev < sample). Measured against the
  // frames actually drawn, so a loaded box's long frame gaps (TT_CPU_THROTTLE=4 at load ~15: gaps of ~0.4 s) are not a
  // lag, while a change drawn a frame or more after its mark still fails (tt-3nd; it was a fixed 0-1500 samples).
  const lag = oracle.map((o, i) => {
    const mk = s.firstMarks.find((m) => m.mark === o.mark), x = s.sung[i];
    return mk && x ? { after: x.t - mk.sample, frameBefore: x.prev === null ? null : x.prev - mk.sample } : null;
  });
  check(lag.every((d) => d !== null && d.after >= 0 && (d.frameBefore === null || d.frameBefore < 0)),
    'each highlight change is drawn at the first frame at or after its engine mark', lag.map((d) => d && `${d.after}/${d.frameBefore}`));
  const gaps = s.sung.slice(0, oracle.length).map((x) => (x.prev === null ? 0 : x.t - x.prev));
  console.log(`    frame gaps at the changes (samples): max ${Math.max(...gaps)}, median ${gaps.sort((a, b) => a - b)[gaps.length >> 1]}`);
  check(sungDom.length === 1, 'exactly one sung word in the DOM mid-chant', sungDom);
  check(/Chanting \(GEN 1:\d+\)\s+Trope: \S/.test(status), 'status bar shows the current trope', status);
  const visible = await page.evaluate(() => {
    const el = document.querySelector('.hebrew .w.sung');
    if (!el) return false;
    const r = el.getBoundingClientRect();
    return r.top >= 0 && r.bottom <= innerHeight;
  });
  check(visible, 'the sung word is scrolled into view', visible);

  // Stop: highlight and audio cancelled.
  await page.click('.transport .stop');
  await page.waitForTimeout(300);
  const afterStop = { sung: await page.locator('.hebrew .w.sung').count(), play: await page.isEnabled('.transport .play'), status: await page.textContent('.status') };
  check(afterStop.sung === 0 && afterStop.play && !/Chanting/.test(afterStop.status ?? ''), 'Stop clears the highlight and re-enables Play', afterStop);
  const sungBefore = (await stats(page))!.sung.length;
  await page.waitForTimeout(800);
  check((await stats(page))!.sung.length === sungBefore, 'no highlight after Stop', sungBefore);

  // Play again (the worker is reused), then change tab: playback stops.
  await page.click('.transport .play');
  await page.waitForFunction(() => (window.__chant?.sung.length ?? 0) >= 2, null, { timeout: 60000 });
  await page.click('.tabs .tab:nth-child(2) button');
  await page.waitForTimeout(300);
  const afterTab = { sung: await page.locator('.hebrew .w.sung').count(), play: await page.isEnabled('.transport .play'), hash: await page.evaluate(() => location.hash) };
  check(afterTab.sung === 0 && afterTab.play && afterTab.hash.endsWith('/LEVI'), 'changing tab stops playback', afterTab);
  check(dllFetches === 1, 'the DLL was fetched exactly once across two Plays (0 would mean the counter is blind)', dllFetches);

  // Since the generator (fbb2e7e), any Torah reading chants: Noach must sing, with no chant message.
  await page.goto(`${base}/#${encodeURIComponent('Noach')}/0/KOHEN`);
  await page.waitForSelector('.hebrew .w', { timeout: 30000 });
  await page.evaluate(() => { if (window.__chant) window.__chant.sung = []; });
  await page.click('.transport .play');
  await page.waitForFunction(() => (window.__chant?.sung.length ?? 0) >= 2, null, { timeout: 60000 }).catch(() => {});
  const noach = { sung: await page.evaluate(() => window.__chant?.sung.length ?? 0), msg: await page.locator('.chant-msg').count() };
  check(noach.sung >= 2 && noach.msg === 0, 'another Torah reading (Noach) chants with the generator', noach);
  await page.click('.transport .stop');

  // M4 T3: Play from the selected word. Va-yar (1:4, word 3.0) selected → the first index mark the engine reports is
  // 94 (the reference's capture m4-3-play-from-vayar-1_4.txt) and the first sung word is Va-yar.
  await page.goto(`${base}/#${encodeURIComponent("B'reisheet")}/0/KOHEN`);
  await page.waitForSelector('.hebrew .w[data-key="3.0"]', { timeout: 30000 });
  await page.click('.hebrew .w[data-key="3.0"]');
  await page.evaluate(() => { if (window.__chant) window.__chant.sung = []; });
  await page.click('.transport .play');
  await page.waitForFunction(() => (window.__chant?.sung.length ?? 0) >= 2, null, { timeout: 60000 }).catch(() => {});
  const fromSel = (await stats(page))!;
  const vayar = { firstSung: fromSel.sung[0]?.key, firstMark: fromSel.firstMarks[0]?.mark, dom: await page.$$eval('.hebrew .w.sung', (els) => els.map((e) => (e as HTMLElement).dataset.key)) };
  check(vayar.firstSung === '3.0' && vayar.firstMark === 94, 'Play from the selection: Va-yar selected → the first sung word is Va-yar (mark 94)', vayar);
  await page.click('.transport .stop');

  // M4 T4: Play chains the ticked tabs. The last word of Rishon (2:3) selected → playback crosses into Levi: the tab
  // follows (UNVERIFIED R-PLAY-FOLLOW) without stopping, and the highlight goes on in Levi's text.
  // Rishon's last word: the one before Levi's first (the continuous reading draws every ticked tab, tt-8hr)
  const lastKey = await page.$$eval('.hebrew .w', (els) => {
    const i = els.indexOf(document.querySelector('.hebrew [data-tab-start="LEVI"] .w')!);
    return (els[(i > 0 ? i : els.length) - 1] as HTMLElement).dataset.key!;
  });
  await page.click(`.hebrew .w[data-key="${lastKey}"]`);
  await page.evaluate(() => { if (window.__chant) window.__chant.sung = []; });
  await page.click('.transport .play');
  await page.waitForFunction(() => location.hash.endsWith('/LEVI') && document.querySelector('.hebrew .w.sung'), null, { timeout: 90000 }).catch(() => {});
  await page.waitForTimeout(1500);
  const follow = { last: lastKey, hash: await page.evaluate(() => location.hash), sung: await page.$$eval('.hebrew .w.sung', (els) => els.map((e) => (e as HTMLElement).dataset.key)),
    playing: await page.isEnabled('.transport .stop'), keys: (await stats(page))!.sung.map((x) => x.key).slice(0, 6), underruns: (await stats(page))!.underruns, sungT: (await stats(page))!.sung.slice(0, 6).map((x) => x.t) };
  check(follow.hash.endsWith('/LEVI') && follow.sung.length === 1 && follow.playing && follow.keys[0] === lastKey,
    'Play crosses from Rishon into Levi: the tab follows, playback goes on, Levi words highlight', follow);
  // Unticking Levi: the same Play ends after Rishon (the reader stays on Rishon).
  await page.click('.transport .stop');
  await page.goto(`${base}/#${encodeURIComponent("B'reisheet")}/0/KOHEN`);
  await page.waitForSelector(`.hebrew .w[data-key="${lastKey}"]`, { timeout: 30000 });
  check(await page.isChecked('.tabs .tab:nth-child(2) input'), 'the Levi tab is ticked by default', true);
  // The checkbox opens "Manage sections" (tt-nhw): untick Levi..Maftir there, OK.
  await page.click('.tabs .tab:nth-child(2) input');
  await page.waitForSelector('.ms[role="dialog"]', { timeout: 10000 });
  for (let i = 2; i <= 8; i++) await page.click(`.ms-item:nth-child(${i}) input`);
  await page.click('.ms-right .ms-btn:has-text("OK")');
  await page.waitForSelector('.ms[role="dialog"]', { state: 'detached', timeout: 10000 });
  const greyed = await page.$$eval('.tabs .tab', (els) => els.map((e) => e.classList.contains('off')));
  check(JSON.stringify(greyed) === JSON.stringify([false, true, true, true, true, true, true, true]), 'after OK the unticked tabs are greyed', greyed);
  await page.waitForSelector(`.hebrew .w[data-key="${lastKey}"]`, { timeout: 30000 });
  await page.click(`.hebrew .w[data-key="${lastKey}"]`);
  await page.evaluate(() => { if (window.__chant) window.__chant.sung = []; });
  await page.click('.transport .play');
  await page.waitForFunction(() => (window.__chant?.done ?? false) && !document.querySelector('.hebrew .w.sung'), null, { timeout: 90000 }).catch(() => {});
  await page.waitForTimeout(500);
  const alone = { hash: await page.evaluate(() => location.hash), done: (await stats(page))!.done, play: await page.isEnabled('.transport .play') };
  check(alone.hash.endsWith('/KOHEN') && alone.done && alone.play, 'with the later tabs unticked, Play ends with Rishon and stays there', alone);

  check(errors.length === 0, 'no console or page errors', errors);
  console.log(JSON.stringify({ screenshot: out, failures }));
  if (failures.length) process.exitCode = 1;
} finally {
  await browser.close();
}
