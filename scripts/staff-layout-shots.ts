// tt-3k0: our staff at the original's window size (1600x1200), beside m3a (B'reisheet Rishon) and m3c (Psalm 150).
// Writes <out>/staff-gen1.png and staff-ps150.png and prints each system's first and last lyrics with their x (page
// px), to compare with the original's systems (docs/OBSERVED.md tt-3k0).
// Usage: npx tsx scripts/staff-layout-shots.ts http://127.0.0.1:5186 <out-dir>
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
const base = process.argv[2] ?? 'http://127.0.0.1:5186';
const out = process.argv[3] ?? 'docs/evidence';
fs.mkdirSync(out, { recursive: true });
const h = (name: string, opt: number, part: string) => `#${[name, String(opt), part].map(encodeURIComponent).join('/')}`;
const errors: string[] = [];
const browser = await chromium.launch({ executablePath: findChromium() });
try {
  for (const [name, hash] of [['gen1', h("B'reisheet", 0, 'KOHEN')], ['ps150', h('Tehillim by Chapter', 149, 'R1')]] as const) {
    const p = await browser.newPage({ viewport: { width: 1600, height: 1200 } });
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await p.addInitScript('window.__name = (f) => f;');
    await p.goto(`${base}/?norecent${hash}`);
    await p.waitForSelector('.system .lyric', { timeout: 60000 });
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(800);
    await p.screenshot({ path: path.join(out, `staff-${name}.png`) });
    const systems = await p.$$eval('svg.system', (svgs) => svgs.slice(0, 6).map((s) => {
      const ls = [...s.querySelectorAll('text.lyric, text.ext, text.extender')].map((t) => {
        const r = (t as SVGGraphicsElement).getBoundingClientRect();
        return `${t.textContent}@${Math.round(r.x + r.width / 2)}`;
      });
      const lines = s.querySelectorAll('.staff-lines line');
      const top = lines.length ? (lines[0] as SVGGraphicsElement).getBoundingClientRect().y : -1;
      const x0 = lines.length ? (lines[0] as SVGGraphicsElement).getBoundingClientRect().x : -1;
      return { top: Math.round(top), x0: Math.round(x0), n: ls.length, lyrics: ls.join(' ') };
    }));
    console.log(name);
    for (const s of systems) console.log(` top ${s.top} x0 ${s.x0}: ${s.lyrics}`);
    await p.close();
  }
} finally {
  await browser.close();
}
console.log(errors.length ? `console errors: ${errors.join(' | ')}` : 'no console errors');
