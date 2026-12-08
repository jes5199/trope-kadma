// End-to-end gate for play-halts with Playwright's headless Chromium and the real emulator. Usage (server up):
//   npx tsx scripts/play-halts-e2e.ts [baseUrl]
// 1. Underrun: B'reisheet Maftir (Gen. 6:5-8). Play; once the audio has started, the worker's messages are held back
//    (a gate on the page's Worker: to the player the generator has stalled), so the audio runs dry. Checked:
//    "Buffering… NN%" appears by Play during the hold; the AudioContext is never suspended by the page; after the
//    gate opens (everything held is delivered in order) the call plays to its end and the player goes back to idle (no
//    permanent halt). tt-lsn: this was an 8× CDP CPU throttle, which stopped causing underruns (the emulator outran
//    it: the checks failed at d4a03e7 and since); the gate makes the underrun certain and independent of the box.
// 2. Hidden tab: B'reisheet Maftir; after the start the page looks hidden (visibilityState 'hidden', animation frames
//    held, as Chrome does to a background tab or an occluded window). Checked: the call still ends while hidden.
// Throughout: the voice sources in the audio graph (started, not ended: counted by hooks on the Web Audio API, so the
// check does not depend on the player's own bookkeeping) stay few; no console or page errors. Exits non-zero on any
// failure.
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

const base = process.argv[2] ?? 'http://127.0.0.1:5194';
const failures: string[] = [];
const check = (ok: boolean, what: string, detail: unknown) => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${what}: ${JSON.stringify(detail)}`);
  if (!ok) failures.push(what);
};

/** Web Audio hooks: voice sources live now / at most, AudioContext.suspend() calls. */
// Plain JS in a string: a function passed from tsx would carry esbuild's `__name` helper into the page and throw there.
const HOOKS = `(() => {
  const a = { live: 0, maxLive: 0, started: 0, suspends: 0, calls: [] };
  window.__audio = a;
  const t = () => Math.round(performance.now());
  const note = (ctx, what) => { if (a.calls.length < 200) a.calls.push(t() + ':' + what + '[state=' + ctx.state + ' time=' + ctx.currentTime.toFixed(2) + ']'); };
  const seen = new WeakSet();
  const watch = (ctx) => { if (!seen.has(ctx)) { seen.add(ctx); ctx.addEventListener('statechange', () => note(ctx, 'statechange')); } };
  const start = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...args) {
    a.live++; a.started++; if (a.live > a.maxLive) a.maxLive = a.live;
    let gone = false;
    const done = () => { if (!gone) { gone = true; a.live--; } };
    this.addEventListener('ended', done);
    const stop = this.stop.bind(this);
    this.stop = (...s) => { if (!s.length) done(); return stop(...s); };
    return start.apply(this, args);
  };
  const suspend = AudioContext.prototype.suspend;
  AudioContext.prototype.suspend = function () {
    watch(this); a.suspends++; note(this, 'suspend()');
    const p = suspend.call(this); p.then(() => note(this, 'suspend:resolved'), (e) => note(this, 'suspend:rejected ' + e)); return p;
  };
  // the generator stall: once window.__gate.on, messages from the DECtalk worker are queued (in order) until open()
  const gate = { on: false, armAfterStart: false, held: 0, q: [], open() { gate.on = false; gate.armAfterStart = false; const q = gate.q; gate.q = []; for (const f of q) f(); } };
  window.__gate = gate;
  const W = window.Worker;
  window.Worker = class extends W {
    set onmessage(f) {
      super.onmessage = f && ((e) => {
        if (gate.armAfterStart && window.__chant && window.__chant.startMs != null) gate.on = true;
        if (gate.on) { gate.held++; gate.q.push(() => f.call(this, e)); } else f.call(this, e);
      });
    }
    get onmessage() { return super.onmessage; }
  };
  const resume = AudioContext.prototype.resume;
  AudioContext.prototype.resume = function () {
    watch(this); note(this, 'resume()');
    const p = resume.call(this); p.then(() => note(this, 'resume:resolved'), (e) => note(this, 'resume:rejected ' + e)); return p;
  };
})();`;
const audio = (page: Page) => page.evaluate(() => (window as unknown as { __audio: { live: number; maxLive: number; started: number; suspends: number; calls: string[] } }).__audio);
/** Waits for the audio to start; on a timeout says what the player was doing. */
async function started(page: Page, what: string) {
  try {
    await page.waitForFunction(() => window.__chant?.startMs != null, null, { timeout: 240000 });
    return true;
  } catch {
    const s = await page.evaluate(() => { const c = window.__chant; return c && { chunks: c.chunks, samples: c.samples, buffering: c.buffering, lead: c.lead, genRate: c.genRate, errors: c.errors, engine: c.engine }; });
    check(false, `${what}: the audio starts`, s);
    return false;
  }
}
const idle = (page: Page) => page.evaluate(() => !(document.querySelector('.transport .play') as HTMLButtonElement).disabled);

const browser = acknowledgeStyleNotices(await chromium.launch({ executablePath: findChromium(), args: ['--autoplay-policy=no-user-gesture-required'] }));
try {
  const errors: string[] = [];
  const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
  await page.addInitScript(HOOKS);
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

  // ---- 1. an underrun mid-call, then the end
  await page.goto(`${base}/#${encodeURIComponent("B'reisheet")}/0/MAFTIR`);
  await page.waitForSelector('.hebrew .w', { timeout: 60000 });
  // the gate closes at the first worker message after the audio started (TT_NO_GATE=1: never; the checks must then fail)
  if (!process.env.TT_NO_GATE) await page.evaluate(() => { (window as unknown as { __gate: { armAfterStart: boolean } }).__gate.armAfterStart = true; });
  await page.click('.transport .play');
  await started(page, 'underrun call');
  const t0 = Date.now();
  let ind: string | null = null;
  try {
    await page.waitForSelector('.transport .buffering-ind', { timeout: 60000 });
    ind = await page.textContent('.transport .buffering-ind');
  } catch { /* checked below */ }
  const heldAt = (Date.now() - t0) / 1000;
  const gated = await page.evaluate(() => { const g = (window as unknown as { __gate: { on: boolean; held: number } }).__gate; return { on: g.on, held: g.held }; });
  check(!!ind && /Buffering… \d{1,3}%/.test(ind), 'the indicator "Buffering… NN%" appears by Play during an underrun', { ind, afterSec: heldAt, gated });
  await page.waitForTimeout(3000);
  const during = await page.evaluate(() => ({ ind: document.querySelector('.transport .buffering-ind')?.textContent ?? null, underruns: window.__chant?.underruns }));
  check(during.ind !== null, 'the indicator stays while the generator is stalled (3 s)', during);
  await page.evaluate(() => (window as unknown as { __gate: { open(): void } }).__gate.open());
  await page.waitForFunction(() => window.__chant?.done && !(document.querySelector('.transport .play') as HTMLButtonElement).disabled, null, { timeout: 600000 }).catch(() => {});
  const s1 = await page.evaluate(() => JSON.parse(JSON.stringify(window.__chant)));
  const a1 = await audio(page);
  check(s1.done && (await idle(page)), 'the call plays to its end after the underrun and the player goes idle', { done: s1.done, underruns: s1.underruns, wallSec: (Date.now() - t0) / 1000 });
  check(await page.locator('.transport .buffering-ind').count() === 0, 'the indicator is gone after the end', null);
  check(s1.underruns >= 1, 'the underrun was a hold (counted)', s1.underruns);
  check(a1.suspends === 0, 'the page never suspended its AudioContext', a1.suspends);
  check(a1.maxLive <= 100, 'voice sources in the audio graph stay few (the horizon)', { live: a1.live, maxLive: a1.maxLive, started: a1.started });
  console.log(`    AudioContext calls: ${a1.calls.join(' ')}`);
  const log = ((s1.log ?? []) as { t: number; ev: string }[]).filter((e) => /hold|release|start|end|ctx|resume|blocked/.test(e.ev)).map((e) => `${e.t}:${e.ev}`);
  console.log(`    log: ${log.join(' ')}`);
  const ts = (s1.sung as { t: number }[]).map((x) => x.t);
  check(ts.every((x, i) => i === 0 || x >= ts[i - 1]), 'the highlight playhead never moved backwards', ts.length);

  // ---- 2. a hidden tab: the call still ends
  await page.goto(`${base}/#${encodeURIComponent("B'reisheet")}/0/MAFTIR`);
  await page.waitForSelector('.hebrew .w', { timeout: 60000 });
  await page.click('.transport .play');
  await started(page, 'hidden-tab call');
  // a string, not a function: tsx would add esbuild's `__name` helper to the getters, which the page lacks
  await page.evaluate(`(() => {
    window.requestAnimationFrame = () => 0; // frames stop
    Object.defineProperty(document, 'visibilityState', { configurable: true, get() { return 'hidden'; } });
    Object.defineProperty(document, 'hidden', { configurable: true, get() { return true; } });
    document.dispatchEvent(new Event('visibilitychange'));
  })()`);
  const h0 = Date.now();
  await page.waitForFunction(() => window.__chant?.done && !(document.querySelector('.transport .play') as HTMLButtonElement).disabled, null, { timeout: 240000 }).catch(() => {});
  const s2 = await page.evaluate(() => ({ done: window.__chant!.done, expectedSec: window.__chant!.expectedSec }));
  check(s2.done && (await idle(page)), 'in a hidden tab (no animation frames) the call still plays to its end', { ...s2, hiddenSec: (Date.now() - h0) / 1000 });

  check(errors.length === 0, 'no console or page errors', errors);
  console.log(JSON.stringify({ failures }));
  if (failures.length) process.exitCode = 1;
} finally {
  await browser.close();
}
