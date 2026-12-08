// End-to-end check of the DECtalk lab page with Playwright's cached headless Chromium.
// Usage: start a dev server (e.g. `node node_modules/vite/bin/vite.js --port 5399`), then
//   npx tsx scripts/playground-e2e.ts [baseUrl] [screenshot.png]
// Exits non-zero on any failed assertion or console error.
import { chromium, type Page } from 'playwright-core';
import fs from 'node:fs';
import crypto from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import type { PlaygroundStats } from '../src/playground/main';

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

const base = process.argv[2] ?? 'http://127.0.0.1:5399';
const out = process.argv[3] ?? 'docs/evidence/dectalk-playground-emulator.png';
const failures: string[] = [];
const check = (ok: boolean, what: string, detail: unknown) => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${what}: ${JSON.stringify(detail)}`);
  if (!ok) failures.push(what);
};
const stats = (page: Page) => page.evaluate(() => ({ ...window.__dectalk! })) as Promise<PlaygroundStats>;
const rmsOf = (s: PlaygroundStats) => Math.sqrt(s.sumSq / Math.max(1, s.samples));

const browser = await chromium.launch({ executablePath: findChromium(), args: ['--autoplay-policy=no-user-gesture-required'] });
try {
  const refs = JSON.parse(fs.readFileSync('tests/vectors/engine-refs.json', 'utf8')).cases as Record<string, { text: string; samples: number; pcm_sha256: string; marks: { mark: number; sample: number }[] }>;
  const errors: string[] = [];
  for (const [name, ref] of Object.entries(refs)) {
    // Fresh page => fresh worker => first utterance, matching how the refs were made.
    const page = await browser.newPage({ viewport: { width: 1366, height: 860 }, acceptDownloads: true });
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(`${base}/dectalk.html`);
    await page.waitForFunction(() => document.querySelector('.pg-badge')?.textContent === 'emulator', null, { timeout: 60000 });
    await page.fill('.pg-text', ref.text);
    await page.click('.pg-play');
    if (ref.marks.length) { await page.waitForSelector('.pg-marks li.on', { timeout: 120000 }); }
    await page.waitForFunction(() => window.__dectalk?.done, null, { timeout: 300000 });
    const s = await stats(page);
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('text=Download WAV')]);
    const buf = fs.readFileSync((await dl.path())!);
    const sha = crypto.createHash('sha256').update(buf.subarray(44)).digest('hex');
    check(sha === ref.pcm_sha256 && s.samples === ref.samples && s.marks === ref.marks.length,
      `${name}: browser PCM byte-identical to spike (sha256), ${ref.marks.length} marks`, { samples: s.samples, marks: s.marks, sha: sha.slice(0, 12) });
    const log = (await page.textContent('.pg-logbody')) ?? '';
    console.log('   ', (log.match(/[0-9.]+× realtime[^\n]*/g) ?? []).slice(-1)[0] ?? log.slice(-160));
    if (name === 'golden_40') { fs.mkdirSync(path.dirname(out), { recursive: true }); await page.screenshot({ path: out }); }
    await page.close();
  }
  check(errors.length === 0, 'no console or engine errors', errors);
  console.log(JSON.stringify({ screenshot: out, failures }));
  if (failures.length) process.exitCode = 1;
} finally {
  await browser.close();
}
