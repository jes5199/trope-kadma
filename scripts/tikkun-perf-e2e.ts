// The Tikkun's first draw of a long reading (tt-vvg): opening B'reisheet in "STaM:Left<|>Tropes:Right" was one ~5 s
// main-thread task plus ~2 s on this box (the whole reading drawn in both columns, then measured and paired). Each
// scenario opens the reading from a short one (Psalm 150) (a hash change, as a pick in the reading list does), waits until
// the fit and the pairing have settled, and records:
//   - the main thread's CPU time (CDP Performance ThreadTime) from the hash change until settled, and the long tasks
//     (PerformanceObserver 'longtask') in that time; and from a 'toplevel' trace of the same time each main-thread
//     task's wall and thread CPU time: the longest task's CPU time is gated (below);
//   - with --profile, the V8 CPU profile of that time (top self and inclusive functions) into <out>/<label>-<name>.profile.txt;
//   - the paired lines (each pair's word keys in both columns, the fitted size) into <out>/<label>-<name>.pairs.json.
// --compare=<labelA>,<labelB> compares two labels' pairs files (exit 1 on any difference): the output unchanged.
// Usage: start a dev server, e.g.
//   nice -19 npx vite --port 5198 --strictPort --host 127.0.0.1 &
//   nice -19 npx tsx scripts/tikkun-perf-e2e.ts [baseUrl] [outDir] [--label=after] [--profile] [--only=<name>] [--slow=<ms>]
// --slow=<ms>: a deliberate regression (that much main-thread CPU work, a fixed loop, in the Tikkun's first draw): the gate
// must go red.
// Gates (the two B'reisheet scenarios): only the lines near the view laid out (load-independent; red before tt-vvg at
// any load); the longest main-thread task's thread CPU time over a yardstick's (lib/cpu-reference.ts) under a bound (not
// wall time: under sweep load the same task's wall time stretched 1,043 -> 7,875 ms, tt-kdb; nor CPU time alone, which
// grew 1,068 -> 1,684 with the load), taken per open (OPENS opens, each in a fresh page) and then the median, a breach
// retried once (tt-z5mu); gross bounds on its CPU and wall time; and the trace seeing that task in every open.
// Exits non-zero on any failure.
import { chromium, type Browser } from 'playwright-core';
import { acknowledgeStyleNotices } from './lib/e2e-prefs';
import { median, spinFor, yardstickMs } from './lib/cpu-reference';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

function findExe(): string {
  const root = path.join(os.homedir(), '.cache/ms-playwright');
  for (const [dir, rel] of [['chromium_headless_shell-1243', 'chrome-headless-shell'], ['chromium-1243', 'chrome']]) {
    const base = path.join(root, dir);
    if (!fs.existsSync(base)) continue;
    for (const sub of fs.readdirSync(base)) {
      const exe = path.join(base, sub, rel);
      if (fs.existsSync(exe) && fs.statSync(exe).isFile()) return exe;
    }
  }
  throw new Error(`no cached chromium under ${root}`);
}

const args = process.argv.slice(2);
const pos = args.filter((a) => !a.startsWith('--'));
const base = pos[0] ?? 'http://127.0.0.1:5189';
const out = pos[1] ?? path.join(os.tmpdir(), 'tikkun-perf');
const label = args.find((a) => a.startsWith('--label='))?.slice(8) ?? 'run';
const profile = args.includes('--profile');
const only = args.find((a) => a.startsWith('--only='))?.slice(7) ?? null;
const slow = Number(args.find((a) => a.startsWith('--slow='))?.slice(7) ?? 0);
const compare = args.find((a) => a.startsWith('--compare='))?.slice(10).split(',') ?? null;
const failures: string[] = [];
const check = (ok: boolean, what: string, detail: unknown) => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${what}: ${JSON.stringify(detail)?.slice(0, 700)}`);
  if (!ok) failures.push(what);
};

/** The longest main-thread task's thread CPU time while the Tikkun opens a whole parashah, over the yardstick's
 *  (lib/cpu-reference.ts, run in the same page just before and after: the median of six). Wall times before tt-vvg:
 *  ~5,000 ms on this box at load 7-9, 1,737-1,980 at load 3; after, 1,003-1,095 at load 3-5 (docs/OBSERVED.md
 *  2026-12-06). The old bound, 2,500 ms of WALL time, went red under sweep load (2,747, tt-kdb). Measured (tt-kdb,
 *  docs/OBSERVED.md 2026-12-07) from the box's usual load ~3 to 8 nice-19 burners (load 11): wall 1,043-7,875 ms, CPU
 *  1,068-1,684 (CPU time grows with load here too), ratio 5.9-8.6 with no trend. Red: the pre-tt-vvg code 13.6
 *  (unloaded; its 2,110 ms wall passed the old bound); --slow=1500 13.9-18.9 at every load. */
const LONGEST_RATIO = 11;
/** The opens per gated scenario (tt-z5mu). Each open's ratio is its longest task's CPU over the mean of the yardstick
 *  medians just before and just after it; the gate is the median of the OPENS ratios, and a breach runs OPENS more and
 *  fails only if their median breaches too: a real regression is in every open, a load burst in one. The single-open
 *  ratio (over the median of all six yardsticks) fired falsely at 11.43 on 08ee27f (one 1,762 ms task, 1,542 ms of CPU,
 *  under a parallel corpus run; the same run's other scenario 6.62, the 11 sweeps before 5.5-8.6), the burst landing on
 *  the task and not the yardsticks around it. The old ratio is still logged (oldRatio). */
const OPENS = 3;
/** Gross: the longest task's CPU time, whatever the yardstick says. */
const LONGEST_CPU_MS = 5000;
/** Gross: the longest task's wall time (a hang, not a slowdown; 5,898 ms at load 11, tt-kdb). */
const LONGEST_WALL_MS = 20000;

const PREFS = { tropeColors: false, pausalColors: false, stamColors: false, showEnglish: true, showMusic: true, underlineMelodies: true,
  hebrewFont: 'stam-left', stackGroups: false, hebrewLeft: false, lineBreaks: true, hebrewSize: 30, xlatSize: 15, musicSpaces: 1,
  hebrewUnderMusic: false, noAutoPopup: false };
const SCENARIOS = [
  // the whole parashah (every tab ticked: the continuous document), with the data's line breaks (the fit to the column)
  { name: 'breisheet-breaks', hash: `#${encodeURIComponent("B'reisheet")}/0/KOHEN`, prefs: { lineBreaks: true }, gate: true },
  // without them: the paired flow (tt-9ab, every word measured in both columns)
  { name: 'breisheet-flow', hash: `#${encodeURIComponent("B'reisheet")}/0/KOHEN`, prefs: { lineBreaks: false }, gate: true },
  // a haftarah (paragraphs: the paired flow)
  { name: 'haftarah', hash: '#Noach/10/R1', prefs: {}, gate: false },
];

const START = '#Tehillim%20by%20Chapter/149/R1';

type Pairs = { title: string; px: string; lines: [number, number]; pairs: [string, string][] };

/** One open of the scenario's reading in a fresh page: its measurements, and (first only) the pairs file, the profile
 *  and the checks that do not depend on the timing. */
async function openOnce(browser: Browser, sc: (typeof SCENARIOS)[number], first: boolean) {
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 1200 } });
  const page = await ctx.newPage();
  await page.addInitScript(() => {
    (globalThis as unknown as { __name: (f: unknown) => unknown }).__name = (f) => f;
    const w = window as unknown as { __longTasks: { start: number; ms: number }[] };
    w.__longTasks = [];
    new PerformanceObserver((l) => { for (const e of l.getEntries()) w.__longTasks.push({ start: e.startTime, ms: e.duration }); })
      .observe({ type: 'longtask', buffered: true });
  });
  // the empty page is B'reisheet (selection.ts DEFAULT_SELECTION): start from a short reading instead (Psalm 150)
  await page.goto(`${base}/${START}`);
  await page.evaluate((p) => localStorage.setItem('tt.prefs', JSON.stringify({ ...JSON.parse(localStorage.getItem('tt.prefs') ?? '{}'), ...p })),
    { ...PREFS, ...sc.prefs });
  await page.reload();
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1500); // the start page settled
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Performance.enable');
  const threadMs = async () => ((await cdp.send('Performance.getMetrics')).metrics.find((m) => m.name === 'ThreadTime')?.value ?? NaN) * 1000;
  if (slow) {
    // a fixed amount of work (lib/cpu-reference.ts spinFor), as a real regression: not a wall-clock busy loop
    const n = await spinFor(page, threadMs, slow);
    await page.evaluate((k) => {
      const mo = new MutationObserver(() => {
        if (!document.querySelector('.tikkun')) return;
        mo.disconnect();
        let x = 0;
        for (let i = 0; i < k; i++) x = (x * 31 + i) | 0;
        (window as unknown as { __slowSink: number }).__slowSink = x;
      });
      mo.observe(document.body, { childList: true, subtree: true });
    }, n);
  }
  if (profile && first) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 200 }); await cdp.send('Profiler.start'); }
  const title0 = await page.evaluate(() => document.querySelector('.reading .title')?.textContent ?? '');
  await yardstickMs(page, threadMs, 1); // warm
  const ref0 = await yardstickMs(page, threadMs);
  await browser.startTracing(page, { categories: ['toplevel'] });
  const c0 = await threadMs();
  const t0 = await page.evaluate((h) => { const t = performance.now(); location.hash = h; return t; }, sc.hash);
  const wall0 = Date.now();
  await page.waitForFunction((t) => (document.querySelector('.reading .title')?.textContent ?? t) !== t, title0, { timeout: 120000 });
  await page.waitForSelector('.tikkun > .trope-col .w', { timeout: 120000 });
  // settled: the counters and the long tasks unchanged for 2.5 s
  let last = '', since = Date.now();
  while (Date.now() - since < 2500) {
    if (Date.now() - wall0 > 180000) break;
    const s = await page.evaluate(() => {
      const w = window as unknown as Record<string, unknown> & { __longTasks: unknown[] };
      return JSON.stringify([w.__longTasks.length, w.__tikkunFlows, w.__hebrewFits, w.__hebrewSolves,
        document.querySelectorAll('.tikkun .line').length]);
    });
    if (s !== last) { last = s; since = Date.now(); }
    await page.waitForTimeout(250);
  }
  const cpu = Math.round((await threadMs()) - c0);
  const traced = mainTasks(await browser.stopTracing());
  const ref1 = await yardstickMs(page, threadMs);
  const ref = [...ref0, ...ref1];
  const refMs = median(ref);
  const wall = Date.now() - wall0 - 2500;
  if (profile && first) {
    const { profile: p } = await cdp.send('Profiler.stop') as { profile: CpuProfile };
    fs.writeFileSync(path.join(out, `${label}-${sc.name}.profile.txt`), summarise(p));
  }
  const m = await page.evaluate((t) => {
    const w = window as unknown as Record<string, number> & { __longTasks: { start: number; ms: number }[] };
    const tasks = w.__longTasks.filter((x) => x.start >= t).map((x) => Math.round(x.ms));
    return { tasks, flows: w.__tikkunFlows, hebrewFits: w.__hebrewFits, solves: w.__hebrewSolves };
  }, t0);
  const pairs = await page.evaluate((): Pairs => {
    const [a, b] = [...document.querySelectorAll('.tikkun > .hebrew')].map((c) => [...c.querySelectorAll<HTMLElement>(':scope > .line')]);
    const keys = (l: HTMLElement) => [...l.querySelectorAll<HTMLElement>('.w[data-key]')].map((x) => x.dataset.key).join(' ');
    return {
      title: document.querySelector('.reading .title')?.textContent ?? '',
      px: (document.querySelector('.tikkun > .trope-col') as HTMLElement).style.fontSize,
      lines: [a.length, b.length],
      pairs: a.map((l, i) => [keys(l), b[i] ? keys(b[i]) : '']),
    };
  });
  if (first) fs.writeFileSync(path.join(out, `${label}-${sc.name}.pairs.json`), JSON.stringify(pairs));
  // the lines far off screen are not laid out (content-visibility: auto; before tt-vvg the Tikkun laid out every one, to
  // measure the pairs' heights): a load-independent check of what the timing gate below measures
  const drawn = await page.evaluate(() => {
    const ws = [...document.querySelectorAll<HTMLElement>('.tikkun > .hebrew > .line')].map((l) => l.querySelector<HTMLElement>('.cell'));
    return { lines: ws.length, laidOut: ws.filter((w) => w && w.checkVisibility({ contentVisibilityAuto: true })).length };
  });
  const words = pairs.pairs.reduce((n, [x]) => n + (x ? x.split(' ').length : 0), 0);
  const longest = Math.max(0, ...m.tasks);
  // the trace's longest task is the longtask observer's (checked in run: a trace that missed the main thread reads 0 CPU)
  const top = traced.reduce((a, t) => (t.wall > a.wall ? t : a), { wall: 0, cpu: NaN });
  const seen = longest >= 50 && Math.abs(top.wall - longest) <= Math.max(5, longest * 0.02) && top.cpu > 0 && top.cpu <= top.wall + 5;
  // this open's ratio: over the mean of the yardstick medians either side of it (tt-z5mu); oldRatio: the pre-tt-z5mu
  // math (over the median of all six), logged for comparison only
  const ratio = +(top.cpu / Math.max(1, (median(ref0) + median(ref1)) / 2)).toFixed(2);
  const oldRatio = +(top.cpu / refMs).toFixed(2);
  console.log(JSON.stringify({ label, scenario: sc.name, title: pairs.title, px: pairs.px, lines: pairs.lines, words, cpuMs: cpu, wallMs: wall,
    longestMs: longest, longTasks: m.tasks.length > 12 ? [...m.tasks.slice(0, 12), `+${m.tasks.length - 12}`] : m.tasks,
    flows: m.flows, hebrewFits: m.hebrewFits, solves: m.solves,
    ref, refMs, ratio, oldRatio, tracedTop: [...traced].sort((x, y) => y.wall - x.wall).slice(0, 4).map((t) => [Math.round(t.wall), Math.round(t.cpu)]) }));
  if (first) check(pairs.lines[0] === pairs.lines[1] && pairs.lines[0] > 30 && pairs.pairs.every(([x, y]) => x === y),
    `${sc.name}: the Tikkun drawn, every pair of lines the same words`, { lines: pairs.lines, words });
  if (sc.gate && first) check(drawn.lines > 200 && drawn.laidOut > 0 && drawn.laidOut < drawn.lines / 4,
    `${sc.name}: only the lines near the view are laid out (the others skipped, content-visibility: auto)`, drawn);
  await ctx.close();
  return { title: pairs.title, words, seen, ratio, oldRatio, longestCpuMs: Math.round(top.cpu), longestMs: longest, traced: [Math.round(top.wall), Math.round(top.cpu)],
    tasks: traced.length, ref, cpuMs: cpu, wallMs: wall };
}

async function run(browser: Browser, sc: (typeof SCENARIOS)[number]) {
  if (!sc.gate) { await openOnce(browser, sc, true); return; }
  let first = true;
  const opens = async () => {
    const o: Awaited<ReturnType<typeof openOnce>>[] = [];
    for (let i = 0; i < OPENS; i++) { o.push(await openOnce(browser, sc, first)); first = false; }
    return { ratio: median(o.map((x) => x.ratio)), ratios: o.map((x) => x.ratio), oldRatios: o.map((x) => x.oldRatio), opens: o };
  };
  const tries = [await opens()];
  if (tries[0].ratio >= LONGEST_RATIO) tries.push(await opens());
  const all = tries.flatMap((t) => t.opens);
  const { title, words } = all[0];
  // the trace's longest task is the longtask observer's (the control: a trace that missed the main thread reads 0 CPU)
  const seen = all.every((o) => o.seen);
  check(seen, `${sc.name}: the trace saw the longest task in every open (wall as the longtask observer's, with its thread CPU time)`,
    all.map((o) => ({ longtaskMs: o.longestMs, traced: o.traced, tasks: o.tasks })));
  check(seen && tries.some((t) => t.ratio < LONGEST_RATIO),
    `${sc.name}: opening ${title} (${words} words) in the Tikkun, longest main-thread task under ${LONGEST_RATIO}x the yardstick's CPU, median of ${OPENS} per-open ratios (a breach retried once)`,
    tries.map((t) => ({ ratio: t.ratio, ratios: t.ratios, oldRatios: t.oldRatios, longestCpuMs: t.opens.map((o) => o.longestCpuMs),
      refMs: t.opens.map((o) => o.ref), longestMs: t.opens.map((o) => o.longestMs) })));
  const cpuMed = median(tries[0].opens.map((o) => o.longestCpuMs)), wallMed = median(tries[0].opens.map((o) => o.longestMs));
  check(cpuMed < LONGEST_CPU_MS, `${sc.name}: and under ${LONGEST_CPU_MS} ms of CPU, median of ${OPENS} (gross)`, tries[0].opens.map((o) => o.longestCpuMs));
  check(wallMed < LONGEST_WALL_MS, `${sc.name}: and under ${LONGEST_WALL_MS} ms of wall time, median of ${OPENS} (gross: a hang)`, tries[0].opens.map((o) => o.longestMs));
}

/** The renderer main thread's tasks in a 'toplevel' trace: each one's wall time and its thread CPU time (ms). */
function mainTasks(buf: Buffer): { wall: number; cpu: number }[] {
  type Ev = { ph: string; name: string; pid: number; tid: number; dur?: number; tdur?: number; args?: { name?: string } };
  const raw = JSON.parse(buf.toString()) as Ev[] | { traceEvents: Ev[] };
  const ev = Array.isArray(raw) ? raw : raw.traceEvents;
  const mains = new Set(ev.filter((e) => e.ph === 'M' && e.name === 'thread_name' && e.args?.name === 'CrRendererMain').map((e) => `${e.pid}:${e.tid}`));
  return ev.filter((e) => e.ph === 'X' && e.name === 'ThreadControllerImpl::RunTask' && mains.has(`${e.pid}:${e.tid}`))
    .map((e) => ({ wall: (e.dur ?? 0) / 1000, cpu: (e.tdur ?? NaN) / 1000 }));
}

type CpuProfile = { nodes: { id: number; callFrame: { functionName: string; url: string; lineNumber: number }; children?: number[] }[];
  samples: number[]; timeDeltas: number[] };
/** Self and inclusive time per function (ms), the top 40 of each. */
function summarise(p: CpuProfile): string {
  const self = new Map<number, number>();
  p.samples.forEach((id, i) => self.set(id, (self.get(id) ?? 0) + (p.timeDeltas[i] ?? 0) / 1000));
  const byId = new Map(p.nodes.map((n) => [n.id, n]));
  const name = (id: number) => { const f = byId.get(id)!.callFrame; return `${f.functionName || '(anon)'} ${f.url.replace(/^.*\/(src|node_modules)\//, '$1/')}:${f.lineNumber + 1}`; };
  const selfBy = new Map<string, number>(), incl = new Map<string, number>();
  const walk = (id: number, seen: Set<string>): number => {
    const n = byId.get(id)!, k = name(id);
    let t = self.get(id) ?? 0;
    selfBy.set(k, (selfBy.get(k) ?? 0) + t);
    const s2 = new Set(seen); s2.add(k);
    for (const c of n.children ?? []) t += walk(c, s2);
    if (!seen.has(k)) incl.set(k, (incl.get(k) ?? 0) + t);
    return t;
  };
  const total = walk(p.nodes[0].id, new Set());
  const top = (m: Map<string, number>) => [...m].sort((a, b) => b[1] - a[1]).slice(0, 40).map(([k, v]) => `${v.toFixed(0).padStart(7)} ms  ${k}`).join('\n');
  return `total ${total.toFixed(0)} ms\n\nSELF\n${top(selfBy)}\n\nINCLUSIVE\n${top(incl)}\n`;
}

function compareLabels(a: string, b: string) {
  for (const sc of SCENARIOS) {
    const f = (l: string) => path.join(out, `${l}-${sc.name}.pairs.json`);
    if (!fs.existsSync(f(a)) || !fs.existsSync(f(b))) { check(false, `${sc.name}: both pairs files`, [f(a), f(b)]); continue; }
    const [x, y] = [f(a), f(b)].map((p) => JSON.parse(fs.readFileSync(p, 'utf8')) as Pairs);
    const diff = x.pairs.flatMap((p, i) => (JSON.stringify(p) === JSON.stringify(y.pairs[i]) ? [] : [i]));
    check(x.pairs.length > 30 && x.pairs.length === y.pairs.length && diff.length === 0 && x.px === y.px,
      `${sc.name}: ${a} and ${b} draw the same paired lines at the same size`, { lines: [x.pairs.length, y.pairs.length], px: [x.px, y.px], diff: diff.slice(0, 5) });
  }
}

async function main() {
  fs.mkdirSync(out, { recursive: true });
  if (compare) compareLabels(compare[0], compare[1]);
  else {
    const browser = acknowledgeStyleNotices(await chromium.launch({ executablePath: findExe() }));
    for (const sc of SCENARIOS.filter((s) => !only || s.name === only)) {
      try { await run(browser, sc); } catch (e) { check(false, `${sc.name} (threw)`, (e as Error).message.split('\n')[0]); }
    }
    await browser.close();
  }
  if (failures.length) { console.log(`\n${failures.length} FAILED:\n  ${failures.join('\n  ')}`); process.exit(1); }
  console.log('\nall passed');
}
main().catch((e) => { console.error(e); process.exit(1); });
