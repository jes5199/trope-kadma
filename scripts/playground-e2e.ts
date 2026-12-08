// End-to-end check of the DECtalk lab page with Playwright's cached headless Chromium.
// Usage: start a dev server (e.g. `node node_modules/vite/bin/vite.js --port 5399`), then
//   npx tsx scripts/playground-e2e.ts [baseUrl] [screenshot.png]
// Exits non-zero on any failed assertion or console error. The mock's WAVs (local/out, gitignored) are rendered first if
// missing, by our engine and proven against the spike's hashes (scripts/make-mock-wavs.ts, tt-n60).
import { chromium, type Page } from 'playwright-core';
import { acknowledgeStyleNotices } from './lib/e2e-prefs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { PlaygroundStats } from '../src/playground/main';
import { GOLDEN_URL, normalizeText } from '../src/dectalk/presets';
import { ensureMockWavs } from './make-mock-wavs';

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
const out = process.argv[3] ?? 'docs/evidence/dectalk-playground-mock.png';
const failures: string[] = [];
const check = (ok: boolean, what: string, detail: unknown) => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${what}: ${JSON.stringify(detail)}`);
  if (!ok) failures.push(what);
};
const stats = (page: Page) => page.evaluate(() => ({ ...window.__dectalk! })) as Promise<PlaygroundStats>;
const rmsOf = (s: PlaygroundStats) => Math.sqrt(s.sumSq / Math.max(1, s.samples));

await ensureMockWavs();
const browser = acknowledgeStyleNotices(await chromium.launch({ executablePath: findChromium(), args: ['--autoplay-policy=no-user-gesture-required'] }));
try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 860 }, acceptDownloads: true });
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

  // ?engine=mock: this is the mock page's check; "auto" picks the emulator now that it exists (tt-g6v)
  await page.goto(`${base}/dectalk.html?engine=mock`);
  await page.waitForSelector('.pg-badge.mock', { timeout: 15000 });
  check(true, 'worker ready, MOCK badge shown', await page.textContent('.pg-badge'));

  // 1. Hello preset → replay of hello_hb.wav
  check((await page.inputValue('select')) === 'hello', 'default preset is Hello', await page.inputValue('select'));
  await page.click('.pg-play');
  await page.waitForFunction(() => window.__dectalk?.done, null, { timeout: 15000 });
  let s = await stats(page);
  check(s.chunks >= 2 && s.contiguous, 'hello: contiguous chunks arrive', { chunks: s.chunks, contiguous: s.contiguous });
  check(s.samples === 10082, 'hello: sample count equals hello_hb.wav', s.samples);
  check(rmsOf(s) > 200, 'hello: non-silent RMS', Math.round(rmsOf(s)));
  const log = await page.textContent('.pg-logbody');
  check(/MOCK: replaying hello_hb\.wav/.test(log ?? '') && /× realtime/.test(log ?? ''), 'hello: log shows MOCK replay and ×realtime', null);

  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('text=Download WAV')]);
  const dlPath = await dl.path();
  const size = dlPath ? fs.statSync(dlPath).size : -1;
  check(size === 44 + 2 * 10082, 'download: RIFF WAV of the received PCM', size);
  const ref = 'local/out/hello_hb.wav';
  if (dlPath && fs.existsSync(ref)) check(fs.readFileSync(dlPath).equals(fs.readFileSync(ref)), 'download: byte-identical to hello_hb.wav', null);

  // 2. Custom string with marks → synthetic tones, exact marks
  await page.fill('.pg-text', '[:phon arpa on][:index mark 1][aa<300,120>][:index mark 2][iy<300,200>][:index mark 3][_<100>]');
  await page.click('.pg-play');
  await page.waitForFunction(() => window.__dectalk?.done, null, { timeout: 15000 });
  s = await stats(page);
  check(s.marks === 3 && s.samples === 3308 + 3308 + 1103 /* per-segment rounding */ && rmsOf(s) > 1000, 'synthetic: 3 marks, 0.7 s, non-silent', { marks: s.marks, samples: s.samples, rms: Math.round(rmsOf(s)) });

  // 3. Golden preset → golden_40.wav with 40 approximate marks, live highlight
  // the preset's text (fetched from the dev server: the captured fixture, else engine-refs' golden_40 text) in the box
  const golden = await page.evaluate(async (u) => { const r = await fetch(u); return r.ok ? r.text() : null; }, GOLDEN_URL);
  check(!!golden && golden.length > 1000, 'golden: the dev server serves the preset text', golden?.length ?? null);
  await page.selectOption('select', 'golden');
  await page.waitForFunction((t) => t !== null && (document.querySelector('.pg-text') as HTMLTextAreaElement).value.replace(/\r\n?/g, '\n').trim() === t,
    golden && normalizeText(golden), { timeout: 10000 });
  await page.click('.pg-play');
  await page.waitForFunction(() => window.__dectalk?.done, null, { timeout: 30000 });
  s = await stats(page);
  check(s.marks === 40 && s.samples === 234797, 'golden: 40 marks, 234,797 samples', { marks: s.marks, samples: s.samples });
  check(/APPROXIMATE/.test((await page.textContent('.pg-marks h2')) ?? ''), 'golden: marks labelled approximate', null);
  await page.waitForSelector('.pg-marks li.on', { timeout: 10000 });
  await page.waitForTimeout(2500);
  const on = await page.textContent('.pg-marks li.on .n');
  check(on !== null, 'golden: a mark is highlighted live', on);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  await page.screenshot({ path: out });

  // 4. Stop → sources cancelled, worker recreated and ready again
  await page.click('text=■ Stop');
  await page.waitForSelector('.pg-badge.mock', { timeout: 15000 });
  check(/worker restarted/.test((await page.textContent('.pg-logbody')) ?? ''), 'stop: worker restarted', null);

  check(errors.length === 0 && s.errors.length === 0, 'no console or engine errors', [...errors, ...s.errors]);
  console.log(JSON.stringify({ screenshot: out, failures }));
  if (failures.length) process.exitCode = 1;
} finally {
  await browser.close();
}
