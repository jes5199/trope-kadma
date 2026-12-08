// tt-39d: end-to-end check of the General MIDI SoundFont for the Instr. track, in Playwright's cached headless Chromium
// with the real emulator engine. Usage: a dev server on a free port (never the user's 5199), e.g.
//   nice -19 node node_modules/vite/bin/vite.js --port 5187 --strictPort &
//   nice -19 npx tsx scripts/soundfont-e2e.ts [baseUrl]
// Checks:
// A. with "Play instrument accompaniment" unticked (the default), a page load and a Play fetch 0 bytes of the set and of
//    the player (spessasynth_lib, its AudioWorklet);
// B. ticking it fetches them once and the synth comes up ('ready'), the loading indicator shown meanwhile; the bytes
//    fetched and the tab's memory (JS heap, and the browser's whole RSS) before and after;
// C. "MIDI Instrument" Flute, Play on Gen 1:1 (B'reisheet, Kohen): the synth receives program 73 first, then the notes
//    of s1.log (68 68 70 68 68 66 61 61 68: the sung pitch + 12) at velocity 72, offs at 64, each note-on at its index
//    mark's audio time (the player's noteOns), and its output is audible and unclipped; Stop silences it;
// D. a set that fails to load (the request aborted, in a fresh page): the indicator says so and the accompaniment plays
//    the additive timbres (note-ons, none on the synth).
import { chromium, type Page, type CDPSession } from 'playwright-core';
import { acknowledgeStyleNotices } from './lib/e2e-prefs';
import { execFileSync } from 'node:child_process';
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

const base = process.argv[2] ?? 'http://127.0.0.1:5187';
const TRACE_NOTES = [68, 68, 70, 68, 68, 66, 61, 61, 68];
const failures: string[] = [];
const check = (ok: boolean, what: string, detail: unknown) => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${what}: ${JSON.stringify(detail)}`);
  if (!ok) failures.push(what);
};
const stats = (page: Page) => page.evaluate(() => JSON.parse(JSON.stringify(window.__chant ?? null))) as Promise<ChantStats | null>;
const SF_URL = /\/soundfont\/|spessasynth|sfSynth/;

/** Every response's bytes on the wire (CDP), by URL. */
async function netLog(page: Page): Promise<{ cdp: CDPSession; bytes: Map<string, number> }> {
  const cdp = await page.context().newCDPSession(page);
  const urls = new Map<string, string>(), bytes = new Map<string, number>();
  cdp.on('Network.requestWillBeSent', (e) => urls.set(e.requestId, e.request.url));
  cdp.on('Network.loadingFinished', (e) => { const u = urls.get(e.requestId); if (u) bytes.set(u, (bytes.get(u) ?? 0) + e.encodedDataLength); });
  await cdp.send('Network.enable');
  return { cdp, bytes };
}
const sfBytes = (b: Map<string, number>) => [...b].filter(([u]) => SF_URL.test(u));
const sum = (l: [string, number][]) => l.reduce((a, [, n]) => a + n, 0);
/** RSS (kB) of every process under this one (the browser and its renderer, GPU and utility processes). */
function treeRssKb(): number {
  const out = execFileSync('ps', ['-eo', 'pid=,ppid=,rss='], { encoding: 'utf8' });
  const rows = out.trim().split('\n').map((l) => l.trim().split(/\s+/).map(Number));
  const kids = new Map<number, number[]>();
  for (const [pid, ppid] of rows) kids.set(ppid, [...(kids.get(ppid) ?? []), pid]);
  const rss = new Map(rows.map(([pid, , r]) => [pid, r]));
  let total = 0;
  const walk = (p: number) => { for (const k of kids.get(p) ?? []) { total += rss.get(k) ?? 0; walk(k); } };
  walk(process.pid);
  return total;
}
const heapMb = async (cdp: CDPSession) => {
  await cdp.send('HeapProfiler.collectGarbage').catch(() => undefined);
  const m = await cdp.send('Performance.getMetrics');
  return Math.round(((m.metrics.find((x) => x.name === 'JSHeapUsedSize')?.value ?? 0) / 1048576) * 10) / 10;
};
async function openHear(page: Page) {
  await page.locator('.toolbar button', { hasText: 'What you hear' }).hover();
  await page.waitForSelector('.hear-panel');
}

const browser = acknowledgeStyleNotices(await chromium.launch({ executablePath: findChromium(), args: ['--autoplay-policy=no-user-gesture-required'] }));
try {
  const errors: string[] = [];
  const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  const { cdp, bytes } = await netLog(page);
  await cdp.send('Performance.enable');
  const url = `${base}/#${encodeURIComponent("B'reisheet")}/0/KOHEN`;
  await page.goto(url);
  await page.waitForSelector('.hebrew .w', { timeout: 30000 });

  // A. unticked: no byte of the set or the player
  await page.click('.transport .play');
  await page.waitForFunction(() => (window.__chant?.chunks ?? 0) > 0, null, { timeout: 120000 });
  await page.waitForFunction(() => (window.__chant?.marks ?? 0) >= 12, null, { timeout: 120000 });
  await page.click('.transport .stop');
  await page.waitForTimeout(500);
  const sA = (await stats(page))!;
  const total0 = [...bytes.values()].reduce((a, b) => a + b, 0);
  check(total0 > 100_000, 'positive control: the page and the voice engine were fetched and counted', total0);
  check(sfBytes(bytes).length === 0 && sA.sf.state === 'idle', 'unticked: page load + Play fetch 0 bytes of the sound set and its player', { requests: sfBytes(bytes), state: sA.sf.state });
  const heap0 = await heapMb(cdp), rss0 = treeRssKb();

  // B. tick: the set and the player load once, the indicator shows meanwhile
  await page.evaluate(() => {
    const w = window as unknown as { __sfIndSeen: string[] };
    w.__sfIndSeen = [];
    new MutationObserver(() => { for (const e of document.querySelectorAll('.sf-ind')) if (!w.__sfIndSeen.includes(e.textContent ?? '')) w.__sfIndSeen.push(e.textContent ?? ''); })
      .observe(document.body, { subtree: true, childList: true, characterData: true });
  });
  const tTick = Date.now();
  await openHear(page);
  await page.locator('.hear-panel input[name="playInstrument"]').check();
  await page.selectOption('#midiInstrument', 'Flute');
  await page.mouse.move(800, 1000);
  await page.waitForFunction(() => window.__chant?.sf.state === 'ready' || window.__chant?.sf.state === 'failed', null, { timeout: 60000 });
  const sB = (await stats(page))!;
  const readyMs = Date.now() - tTick;
  const seen = await page.evaluate(() => (window as unknown as { __sfIndSeen: string[] }).__sfIndSeen);
  check(sB.sf.state === 'ready', 'ticked: the synth comes up', { state: sB.sf.state, readyMs, buildMs: sB.sf.buildMs });
  check(seen.some((t) => /Loading instrument sounds/.test(t)), 'the loading indicator was shown while loading', seen);
  check(await page.locator('.sf-ind').count() === 0, 'the indicator is gone once ready', await page.locator('.sf-ind').allTextContents());
  const sfB = sfBytes(bytes);
  const setBytes = sum(sfB.filter(([u]) => /TimGM6mb\.sf2/.test(u)));
  check(setBytes >= 5_969_788 && setBytes < 6_100_000, 'ticked: the set is fetched once (5,969,788 bytes + headers)', setBytes);
  console.log(`    fetched on tick: ${JSON.stringify(sfB.map(([u, n]) => [u.replace(base, ''), n]))}; total ${sum(sfB)} bytes`);
  const heap1 = await heapMb(cdp), rss1 = treeRssKb();
  console.log(`    memory: JS heap ${heap0} -> ${heap1} MB; browser RSS ${Math.round(rss0 / 1024)} -> ${Math.round(rss1 / 1024)} MB (+${Math.round((rss1 - rss0) / 1024)})`);

  // C. Play Gen 1:1 on the synth
  await page.click('.transport .play');
  await page.waitForFunction(() => (window.__chant?.sf.events.filter((e) => e.type === 'on').length ?? 0) >= 9, null, { timeout: 120000 });
  let peak = 0;
  for (let i = 0; i < 40; i++) { peak = Math.max(peak, await page.evaluate(() => window.__sfLevel?.() ?? -1)); await page.waitForTimeout(50); }
  const sC = (await stats(page))!;
  check(sC.sf.playing, 'Play: the notes start on the synth', sC.sf.playing);
  const ev = sC.sf.events;
  check(ev[0]?.type === 'program' && (ev[0] as { program: number }).program === 73, 'the synth gets the program change (Flute, 73) first, at the Play', ev[0]);
  const ons = ev.filter((e): e is Extract<typeof e, { note: number }> => e.type === 'on');
  const offs = ev.filter((e): e is Extract<typeof e, { note: number }> => e.type === 'off');
  check(JSON.stringify(ons.slice(0, 9).map((e) => e.note)) === JSON.stringify(TRACE_NOTES), "Gen 1:1's note-ons are s1.log's (sung + 12)", ons.slice(0, 9).map((e) => e.note));
  check(ons.every((e) => e.vel === 72) && offs.every((e) => e.vel === 64) && offs.length > 0, 'velocities: on 72, off 64', { ons: [...new Set(ons.map((e) => e.vel))], offs: [...new Set(offs.map((e) => e.vel))] });
  const when = sC.noteOns.slice(0, ons.length).map((n) => n.when);
  const dt = ons.map((e, i) => Math.abs(e.t - when[i]));
  check(when.length >= 9 && dt.slice(0, when.length).every((d) => d < 1e-9), "each synth note-on is at its index mark's audio time (the player's note-on)", dt.slice(0, 9));
  const chans = new Set(ev.map((e) => e.ch));
  check(chans.size === 1 && !chans.has(9), 'one melodic channel per Play (never 9, drums)', [...chans]);
  check(peak > 0.01 && peak < 1, 'the synth is audible and unclipped (peak of its output, after its gain)', +peak.toFixed(4));
  // tt-sf-stop: the worklet's clock lags the AudioContext's (the set's load); every event goes out on its clock, so Stop
  // cuts at once. Before, the all-sound-off waited behind the lag (1.6–2.3 s) and the notes played on that long.
  const clk = await page.evaluate(() => window.__sfClock?.() ?? null);
  check(!!clk && clk.observed > 0, "the synth's clock is measured off its messages (positive control for the offset)", clk);
  const tStop = await page.evaluate(() => window.__chantProbe?.()?.ctxTime ?? null);
  await page.click('.transport .stop');
  const tail: [number, number][] = []; // [s after Stop (AudioContext time), the synth's peak]
  for (const t0 = Date.now(); Date.now() - t0 < 2500;) { // the synth's reverb tail
    tail.push(await page.evaluate(() => [window.__chantProbe?.()?.ctxTime ?? NaN, window.__sfLevel?.() ?? -1] as [number, number]));
    await page.waitForTimeout(50);
  }
  const late = tail.filter(([t]) => tStop !== null && t - tStop >= 0.3).map(([, l]) => l);
  check(tStop !== null && late.length >= 5 && Math.max(...late) < 0.1, 'Stop cuts the synth at once (its peak < 0.1 from 0.3 s after Stop; a note sounds at 0.2–0.45)',
    { peakFrom300ms: late.length ? +Math.max(...late).toFixed(4) : null, samples: late.length, first: tail.slice(0, 8).map(([t, l]) => [+(t - (tStop ?? 0)).toFixed(2), +l.toFixed(3)]) });
  let after = 0;
  for (let i = 0; i < 10; i++) { after = Math.max(after, await page.evaluate(() => window.__sfLevel?.() ?? -1)); await page.waitForTimeout(50); }
  check(after < 0.002, 'Stop: the synth is silent 2.5 s later (no note handed over before Stop sounds on)', +after.toFixed(5));
  const sfAfter = sum(sfBytes(bytes));
  await page.click('.transport .play');
  await page.waitForFunction(() => (window.__chant?.sf.events.filter((e) => e.type === 'on').length ?? 0) >= 3, null, { timeout: 120000 });
  await page.click('.transport .stop');
  check(sum(sfBytes(bytes)) === sfAfter, 'a second Play fetches nothing more', sum(sfBytes(bytes)) - sfAfter);
  check(errors.length === 0, 'no console or page errors', errors);

  // D. the set fails: the indicator says so, the additive timbres play
  const p2 = await browser.newPage({ viewport: { width: 1366, height: 900 } });
  const err2: string[] = [];
  p2.on('pageerror', (e) => err2.push(e.message));
  await p2.route(/TimGM6mb\.sf2/, (r) => r.abort());
  await p2.goto(url);
  await p2.waitForSelector('.hebrew .w', { timeout: 30000 });
  await openHear(p2);
  await p2.locator('.hear-panel input[name="playInstrument"]').check();
  await p2.waitForSelector('.sf-ind.failed', { timeout: 30000 });
  const failText = await p2.locator('.sf-ind.failed').textContent();
  await p2.mouse.move(800, 1000);
  await p2.click('.transport .play');
  await p2.waitForFunction(() => (window.__chant?.noteOns.length ?? 0) >= 5, null, { timeout: 120000 });
  const sD = (await stats(p2))!;
  await p2.click('.transport .stop');
  check(sD.sf.state === 'failed' && !sD.sf.playing && sD.noteOns.length >= 5 && sD.sf.events.length === 0,
    'a failed set: the indicator says so; the additive timbres play the notes', { failText, state: sD.sf.state, noteOns: sD.noteOns.length, family: sD.instrFamily });
  check(err2.length === 0, 'no page errors with the failed set', err2);

  console.log(JSON.stringify({ failures }));
  if (failures.length) process.exitCode = 1;
} finally {
  await browser.close();
}
