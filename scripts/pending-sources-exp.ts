// Does a long call scheduled far ahead overload the audio render thread? (play-halts) Schedules N future
// AudioBufferSourceNodes of 0.25 s 11025 Hz PCM (plus N/2 future oscillators, as the Instr. track makes) on one
// AudioContext, then measures how far ctx.currentTime advances per wall second (1.00 = healthy; below 1 = the render
// thread misses its deadlines: glitches on a real device) and, if available, the context's playout stats.
//   npx tsx scripts/pending-sources-exp.ts [N ...]
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const base = path.join(os.homedir(), '.cache/ms-playwright/chromium_headless_shell-1243');
const exe = fs.readdirSync(base).map((s) => path.join(base, s, 'chrome-headless-shell')).find((e) => fs.existsSync(e))!;
const ns = process.argv.slice(2).map(Number);
const browser = await chromium.launch({ executablePath: exe, args: ['--autoplay-policy=no-user-gesture-required'] });
try {
  for (const n of ns.length ? ns : [0, 1000, 4000, 10000]) {
    const page = await browser.newPage();
    await page.goto('about:blank');
    const osc = process.env.OSC !== "0";
    const r = await page.evaluate(async ([n, osc]) => {
      const ac = new AudioContext();
      await ac.resume();
      const bus = ac.createGain(); bus.connect(ac.destination);
      const ib = ac.createGain(); ib.gain.value = 0; ib.connect(ac.destination);
      const len = 2756, data = new Float32Array(len).map((_, i) => Math.sin(i / 5) * 0.1);
      const t0 = ac.currentTime + 0.2;
      const tBuild = performance.now();
      for (let i = 0; i < n; i++) {
        const b = ac.createBuffer(1, len, 11025); b.copyToChannel(data, 0);
        const s = ac.createBufferSource(); s.buffer = b; s.connect(bus); s.start(t0 + (i * len) / 11025);
        if (osc && i % 2 === 0) { const o = ac.createOscillator(), g = ac.createGain(); g.gain.value = 0.1; o.connect(g).connect(ib); o.start(t0 + (i * len) / 11025); o.stop(t0 + ((i + 2) * len) / 11025); }
      }
      const buildMs = performance.now() - tBuild;
      await new Promise((r) => setTimeout(r, 500));
      const c0 = ac.currentTime, w0 = performance.now();
      await new Promise((r) => setTimeout(r, 6000));
      const ratio = (ac.currentTime - c0) / ((performance.now() - w0) / 1000);
      const ps = (ac as unknown as { playbackStats?: Record<string, number> }).playbackStats;
      const stats = ps ? { fallbackFramesEvents: ps.fallbackFramesEvents, fallbackDuration: ps.fallbackDuration, averageLatency: ps.averageLatency } : null;
      await ac.close();
      return { n, buildMs: Math.round(buildMs), clockPerWall: +ratio.toFixed(3), stats };
    }, [n, osc] as const);
    console.log(JSON.stringify(r));
    await page.close();
  }
} finally { await browser.close(); }
