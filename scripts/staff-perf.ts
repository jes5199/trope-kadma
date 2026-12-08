// Per-note staff update check (M3 review item 1). Drives the sung index mark through the dev-only hook
// window.__tt (App.tsx: markStore + setPlay, no audio) on a long part, and measures what each note change touches:
// SystemSvg renders, systems whose DOM mutated, mutated nodes, uncached lyric measurements and time per update.
// GATE: exits 1 when a note change re-renders or mutates more than 2 systems on average, or measures any lyric.
// Usage: start the dev server, then `TT_PORT=<port> npx tsx scripts/staff-perf.ts ["#Nasso/0/CHAMISHI"] [notes]`.
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

function findChromium(): string {
  const root = path.join(os.homedir(), '.cache/ms-playwright');
  for (const [dir, rel] of [['chromium_headless_shell-1243', 'chrome-headless-shell'], ['chromium-1243', 'chrome']]) {
    const base = path.join(root, dir);
    if (!fs.existsSync(base)) continue;
    for (const sub of fs.readdirSync(base)) { const exe = path.join(base, sub, rel); if (fs.existsSync(exe)) return exe; }
  }
  throw new Error(`no cached Chromium under ${root}`);
}

const hash = process.argv[2] ?? '#Nasso/0/CHAMISHI'; // Num 7:1-41
const notes = Number(process.argv[3] ?? 200);
const browser = await chromium.launch({ executablePath: findChromium() });
try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
  // tsx (esbuild keepNames) wraps named functions in __name(); the page needs it too.
  await page.addInitScript('window.__name = (f) => f');
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`http://127.0.0.1:${process.env.TT_PORT ?? '5199'}/${hash}`);
  await page.waitForSelector('.staff-view svg.system', { timeout: 60000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
  const r = await page.evaluate(async (n) => {
    type Hook = { markStore: { set(v: number | null): void }; setPlay(s: string): void };
    const tt = (window as unknown as { __tt?: Hook }).__tt;
    if (!tt) throw new Error('window.__tt missing: not a dev build?');
    const frame = () => new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
    const view = document.querySelector('.staff-view')!;
    const systems = view.querySelectorAll('svg.system').length;
    const elements = view.querySelectorAll('svg *').length;
    tt.setPlay('playing');
    tt.markStore.set(0);
    await frame();
    window.__staffRenders = { systems: 0, measures: 0 };
    const touched: number[] = [];
    let nodes = 0;
    const mo = new MutationObserver((ms) => {
      const sys = new Set<string>();
      for (const m of ms) {
        nodes += m.type === 'childList' ? m.addedNodes.length + m.removedNodes.length : 1;
        const t = (m.target instanceof Element ? m.target : m.target.parentElement)?.closest('svg.system');
        sys.add(t?.getAttribute('data-sys') ?? 'view');
      }
      touched.push(sys.size);
    });
    mo.observe(view, { subtree: true, childList: true, attributes: true, characterData: true });
    const t0 = performance.now();
    for (let i = 1; i <= n; i++) { tt.markStore.set(i); await frame(); }
    const ms = performance.now() - t0;
    mo.disconnect();
    tt.setPlay('idle');
    tt.markStore.set(null);
    const c = window.__staffRenders!;
    return { systems, elements, updates: n, systemRendersPerNote: c.systems / n, mutatedSystemsPerNote: touched.reduce((a, b) => a + b, 0) / n,
      mutatedNodesPerNote: nodes / n, lyricMeasures: c.measures, msPerNoteInclTwoFrames: ms / n };
  }, notes);
  const ok = r.systemRendersPerNote <= 2 && r.mutatedSystemsPerNote <= 2 && r.lyricMeasures === 0 && !errors.length;
  console.log(JSON.stringify({ hash, ...r, errors, gate: ok ? 'PASS' : 'FAIL' }, null, 1));
  if (!ok) process.exitCode = 1;
} finally {
  await browser.close();
}
