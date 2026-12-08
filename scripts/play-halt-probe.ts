// Probe for "playback halts deep into a long reading" (play-halts). Plays a long call (default: B'reisheet from
// Rishon with every tab ticked, i.e. the whole parasha as one call) and samples the player every POLL ms: audio
// generated, the playhead, the AudioContext clock and state, the buffer phase, frames drawn. Prints a timeline,
// the generation rate per window, every halt (the playhead not moving while the call is unfinished) with its length,
// and the player's own transition log (window.__chant.log). Usage (server already up):
//   npx tsx scripts/play-halt-probe.ts [baseUrl] [--throttle N] [--minutes M] [--hide FROM-TO] [--hash H] [--out file.json]
// --hide FROM-TO (wall seconds after Play) makes the tab look hidden: visibilityState 'hidden', a visibilitychange,
// and requestAnimationFrame callbacks held until TO (what Chrome does to a background tab or an occluded window).
// Exits non-zero if the call never finishes within --minutes or a halt longer than --max-halt seconds is seen.
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { ChantProbe, ChantStats } from '../src/ui/player';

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
const opt = (k: string, d: string) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const base = args[0] && !args[0].startsWith('--') ? args[0] : 'http://127.0.0.1:5194';
const throttle = Number(opt('--throttle', process.env.TT_CPU_THROTTLE ?? '0'));
const minutes = Number(opt('--minutes', '30'));
const hide = opt('--hide', '');
const hash = opt('--hash', `#${encodeURIComponent("B'reisheet")}/0/KOHEN`);
const out = opt('--out', '');
const maxHalt = Number(opt('--max-halt', '1e9'));
const POLL = 1000;

const browser = await chromium.launch({ executablePath: findChromium(), args: ['--autoplay-policy=no-user-gesture-required'] });
let code = 0;
try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  // Keep the speak string (to replay the same call in Node: --save-text file).
  await page.addInitScript(`(() => {
    const orig = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function (m, ...rest) {
      if (m && typeof m === 'object' && m.type === 'speak') window.__speakText = m.text;
      return orig.call(this, m, ...rest);
    };
  })()`);
  if (throttle > 1) await (await page.context().newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: throttle });
  await page.goto(`${base}/${hash}`);
  await page.waitForSelector('.hebrew .w', { timeout: 60000 });
  const tabs = await page.$$eval('.tabs .tab', (els) => els.map((e) => e.textContent?.trim()));
  console.log(`tabs (all ticked): ${tabs.join(', ')}; throttle ${throttle || 1}x`);
  const t0 = Date.now();
  await page.click('.transport .play');
  const [hFrom, hTo] = hide ? hide.split('-').map(Number) : [NaN, NaN];
  let hidden = false;
  const samples: { t: number; gen: number; head: number | null; ctx: number | null; state: string; phase: string; ahead: number | null; ticks: number; buffering: boolean; hash: string; play: boolean; heap: number }[] = [];
  let finished = false;
  for (;;) {
    await page.waitForTimeout(POLL);
    const t = (Date.now() - t0) / 1000;
    if (!hidden && t >= hFrom && t < hTo) {
      hidden = true;
      await page.evaluate(() => {
        const w = window as unknown as { __rafHeld: FrameRequestCallback[]; __rafOrig: typeof requestAnimationFrame };
        w.__rafHeld = []; w.__rafOrig = window.requestAnimationFrame;
        window.requestAnimationFrame = (cb) => { w.__rafHeld.push(cb); return 0; };
        Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });
        Object.defineProperty(document, 'hidden', { configurable: true, value: true });
        document.dispatchEvent(new Event('visibilitychange'));
      });
      console.log(`  [${t.toFixed(0)} s] tab hidden (rAF held)`);
    } else if (hidden && t >= hTo) {
      hidden = false;
      await page.evaluate(() => {
        const w = window as unknown as { __rafHeld: FrameRequestCallback[]; __rafOrig: typeof requestAnimationFrame };
        window.requestAnimationFrame = w.__rafOrig;
        delete (document as unknown as Record<string, unknown>).visibilityState; delete (document as unknown as Record<string, unknown>).hidden;
        document.dispatchEvent(new Event('visibilitychange'));
        for (const cb of w.__rafHeld.splice(0)) requestAnimationFrame(cb);
      });
      console.log(`  [${t.toFixed(0)} s] tab visible again`);
    }
    const s = await page.evaluate(() => {
      const c = window.__chant!, p = window.__chantProbe?.() ?? null;
      const mem = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory;
      return { c: { samples: c.samples, done: c.done, buffering: c.buffering, ticks: c.ticks, underruns: c.underruns, live: c.liveSources, maxLive: c.maxLiveSources, errors: c.errors },
        p, hash: location.hash, play: !!document.querySelector('.transport .play') && !(document.querySelector('.transport .play') as HTMLButtonElement).disabled,
        heap: mem ? mem.usedJSHeapSize : 0 };
    }) as { c: Pick<ChantStats, 'samples' | 'done' | 'buffering' | 'ticks' | 'underruns' | 'errors'> & { live: number; maxLive: number }; p: ChantProbe | null; hash: string; play: boolean; heap: number };
    const row = { t, gen: s.c.samples / 11025, head: s.p?.head == null ? null : s.p.head / 11025, ctx: s.p?.ctxTime ?? null, state: s.p?.ctxState ?? '?',
      phase: s.p?.phase ?? '?', ahead: s.p?.ahead ?? null, ticks: s.c.ticks, buffering: s.c.buffering, hash: decodeURIComponent(s.hash).split('/').pop()!, play: s.play, heap: s.heap };
    samples.push(row);
    if (samples.length % 10 === 1)
      console.log(`  t=${t.toFixed(0)}s gen=${row.gen.toFixed(1)}s head=${row.head?.toFixed(1)}s ctx=${row.ctx?.toFixed(1)} ${row.state} ${row.phase} ahead=${row.ahead?.toFixed(1)} ticks=${row.ticks} tab=${row.hash} heap=${(row.heap / 1e6).toFixed(0)}MB`);
    // finished: the call is done and the player went back to idle (Play enabled again)
    if (s.c.done && s.play) { finished = true; break; }
    if (t > minutes * 60) break;
  }
  const stats = (await page.evaluate(() => JSON.parse(JSON.stringify(window.__chant)))) as ChantStats;
  const saveText = opt('--save-text', '');
  if (saveText) fs.writeFileSync(saveText, await page.evaluate(() => (window as unknown as { __speakText: string }).__speakText));
  // Generation rate per 60 s window (audio s per wall s).
  const rates: string[] = [];
  for (let w = 60; w <= samples[samples.length - 1].t + 1; w += 60) {
    const a = samples.find((x) => x.t >= w - 60) ?? samples[0], b = [...samples].reverse().find((x) => x.t <= w) ?? a;
    if (b.t > a.t) rates.push(`min ${w / 60}: ${((b.gen - a.gen) / (b.t - a.t)).toFixed(2)}x`);
  }
  console.log(`generation rate per minute: ${rates.join(', ')}`);
  // Halts: runs of samples where the playhead did not move while the call was unfinished (after the start).
  const halts: { from: number; len: number; why: string }[] = [];
  let run: { from: number; why: string } | null = null;
  for (let i = 1; i < samples.length; i++) {
    const a = samples[i - 1], b = samples[i];
    const stuck = a.head !== null && b.head !== null && b.head - a.head < 0.05 && !(stats.done && b.play);
    if (stuck && !run) run = { from: a.t, why: `${b.state}/${b.phase} ahead=${b.ahead?.toFixed(1)} gen=${b.gen.toFixed(1)} head=${b.head?.toFixed(1)}` };
    if (!stuck && run) { halts.push({ from: run.from, len: a.t - run.from + (b.t - a.t), why: run.why }); run = null; }
  }
  if (run) halts.push({ from: run.from, len: samples[samples.length - 1].t - run.from, why: run.why + ' (never resumed)' });
  console.log(`halts (playhead still >= ${POLL} ms): ${halts.length}`);
  for (const h of halts) console.log(`  at ${h.from.toFixed(0)} s for ${h.len.toFixed(1)} s: ${h.why}`);
  console.log(`underruns=${stats.underruns} maxLiveSources=${stats.maxLiveSources} startMs=${stats.startMs} lead=${stats.lead} genRate=${stats.genRate?.toFixed(2)} expectedSec=${stats.expectedSec?.toFixed(0)} errors=${JSON.stringify(stats.errors)} pageErrors=${JSON.stringify(errors)}`);
  console.log(`log: ${stats.log.filter((e) => e.ev !== 'late').slice(0, 200).map((e) => `${e.t}:${e.ev}${e.d === undefined ? '' : JSON.stringify(e.d)}`).join(' ')}`);
  console.log(`heap: first ${(samples[0].heap / 1e6).toFixed(0)} MB, last ${(samples[samples.length - 1].heap / 1e6).toFixed(0)} MB`);
  if (out) fs.writeFileSync(out, JSON.stringify({ samples, halts, log: stats.log, rates }, null, 1));
  const longest = Math.max(0, ...halts.map((h) => h.len));
  console.log(JSON.stringify({ finished, wallSec: samples[samples.length - 1].t, audioSec: stats.samples / 11025, halts: halts.length, longestHalt: longest }));
  if (!finished || longest > maxHalt) code = 1;
} finally {
  await browser.close();
}
process.exitCode = code;
