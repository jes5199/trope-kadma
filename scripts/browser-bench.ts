// Browser DECtalk benchmark: same inputs and correctness gate as scripts/dectalk-bench.ts,
// but the interpreter runs in a Chromium module Worker (scripts/bench-web/).
//
//   npx tsx scripts/browser-bench.ts [--runs N] [--json] [--baseline path]
//
// Starts its own Vite dev server (port 5499, no project plugins/config), drives the
// cached Playwright headless shell, compares to scripts/dectalk-bench.baseline.json.

import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'vite';
import { chromium } from 'playwright-core';

const PORT = 5499;
const TIMEOUT_MS = 10 * 60_000;
const args = process.argv.slice(2);
const runsArg = args.indexOf('--runs');
const runs = runsArg >= 0 ? Math.max(1, +args[runsArg + 1] || 1) : 1;
const json = args.includes('--json');
const baseArg = args.indexOf('--baseline');
const BASELINE = baseArg >= 0 ? args[baseArg + 1] : 'scripts/dectalk-bench.baseline.json';

function findChromium(): string {
  if (process.env.CHROMIUM_PATH) return process.env.CHROMIUM_PATH;
  const base = join(homedir(), '.cache/ms-playwright');
  const dirs = existsSync(base) ? readdirSync(base).filter((d) => d.startsWith('chromium_headless_shell-')).sort().reverse() : [];
  const pref = dirs.includes('chromium_headless_shell-1243') ? ['chromium_headless_shell-1243', ...dirs] : dirs;
  for (const d of pref) {
    const exe = join(base, d, 'chrome-headless-shell-linux64', 'chrome-headless-shell');
    if (existsSync(exe)) return exe;
  }
  throw new Error(`no chrome-headless-shell under ${base} (set CHROMIUM_PATH)`);
}

type Summary = {
  init: { insns: number; ms: number };
  utts: { name: string; samples: number; audioS: number; marks: number; insns: number; ms: number; mips: number; xRealtime: number; sha256: string }[];
  total: { insns: number; ms: number; audioS: number; mips: number; xRealtime: number };
  runs: number; userAgent: string;
};

const server = await createServer({
  configFile: false,
  root: process.cwd(),
  logLevel: 'warn',
  clearScreen: false,
  server: { host: '127.0.0.1', port: PORT, strictPort: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true, include: [] },
});
let browser: Awaited<ReturnType<typeof chromium.launch>> | null = null;
let exitCode = 0;
try {
  await server.listen();
  browser = await chromium.launch({ executablePath: findChromium(), headless: true });
  const page = await browser.newPage();
  page.on('console', (m) => { if (!json) console.error(`[page] ${m.text()}`); });
  page.on('pageerror', (e) => console.error(`[pageerror] ${e.message}`));
  await page.goto(`http://127.0.0.1:${PORT}/scripts/bench-web/index.html?runs=${runs}`);
  const h = await page.waitForFunction(() => {
    const w = window as unknown as { __benchResult?: unknown; __benchError?: string };
    return w.__benchResult ?? (w.__benchError ? { error: w.__benchError } : undefined);
  }, null, { timeout: TIMEOUT_MS, polling: 500 });
  const res = (await h.jsonValue()) as Summary | { error: string };
  if ('error' in res) throw new Error(`benchmark failed in browser: ${res.error}`);
  const s = res;
  if (json) console.log(JSON.stringify(s));
  else {
    console.log(`browser: ${s.userAgent}  (best of ${s.runs})`);
    for (const u of s.utts)
      console.log(`${u.name.padEnd(10)} ${String(u.samples).padStart(7)} samples (${u.audioS}s) ${u.marks} marks  ` +
        `${u.insns.toLocaleString().padStart(12)} insns ${String(u.ms).padStart(6)} ms  ${u.mips} M/s  ${u.xRealtime}x RT  ${u.sha256.slice(0, 16)}`);
    console.log(`TOTAL     ${s.total.insns.toLocaleString()} insns in ${s.total.ms} ms = ${s.total.mips} M instr/s, ` +
      `${s.total.audioS}s audio = ${s.total.xRealtime}x realtime  (init ${s.init.insns} insns, ${s.init.ms} ms)`);
  }
  const want = JSON.parse(readFileSync(BASELINE, 'utf8'));
  const got = s.utts.map((u) => ({ name: u.name, samples: u.samples, marks: u.marks, insns: u.insns, sha256: u.sha256 }));
  const bad = got.filter((u, i) => JSON.stringify(u) !== JSON.stringify(want.utts[i])).map((u) => u.name);
  if (bad.length || got.length !== want.utts.length || s.init.insns !== want.init_insns) {
    console.error(`GATE RED: browser output differs from baseline for ${bad.join(', ') || '(count/init)'}`);
    console.error(' want', JSON.stringify(want.utts), want.init_insns, '\n got ', JSON.stringify(got), s.init.insns);
    exitCode = 1;
  } else console.log(`GATE GREEN: browser PCM sha256, sample counts, marks and instruction counts match ${BASELINE}`);
} catch (e) {
  console.error(e instanceof Error ? e.stack : e);
  exitCode = 2;
} finally {
  await browser?.close().catch(() => {});
  await server.close();
}
process.exit(exitCode);
