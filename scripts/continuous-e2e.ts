// The continuous reading (tt-8hr): speed of the whole-reading text pane, and side-by-sides with the reference's shots.
// Usage: nice -19 npx vite --port 5187 --strictPort --host 127.0.0.1, then nice -19 npx tsx scripts/continuous-e2e.ts [baseUrl] [--shots | --stage2] [--no-music]
// --stage2 [outDir]: the staff runs on (markers, the R2 system) and Play follows across a tab end; PASS/FAIL lines, exit 1
// on a FAIL. Its side-by-sides go to outDir (default: a temp dir); with --stage2 --shots to the tracked docs/evidence (tt-7as).
// --stage3: only the one-fit-per-load and resize checks (also run by --stage2). --slow-resize=<ms>: see stage3.
// Prints one JSON line per measurement (ms). Side-by-sides go to docs/evidence/cont-*.png (reduce to 64 colours).
import { chromium, type Browser, type Page } from 'playwright-core';
import { acknowledgeStyleNotices } from './lib/e2e-prefs';
import { spinFor, yardstickMs } from './lib/cpu-reference';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

function findExe(): string {
  const root = path.join(os.homedir(), '.cache/ms-playwright');
  for (const [dir, rel] of [['chromium_headless_shell-1243', 'chrome-headless-shell'], ['chromium-1243', 'chrome']]) {
    const b = path.join(root, dir);
    if (!fs.existsSync(b)) continue;
    for (const sub of fs.readdirSync(b)) {
      const exe = path.join(b, sub, rel);
      if (fs.existsSync(exe) && fs.statSync(exe).isFile()) return exe;
    }
  }
  throw new Error(`no cached chromium under ${root}`);
}

const args = process.argv.slice(2);
const base = args.find((a) => a.startsWith('http')) ?? 'http://127.0.0.1:5187';
/** where --stage2 writes its side-by-sides: the tracked evidence only with --shots (a sweep leaves the tree clean, tt-7as) */
const stage2Out = () => {
  if (args.includes('--shots')) return 'docs/evidence';
  const d = args.find((a) => !a.startsWith('http') && !a.startsWith('--')) ?? fs.mkdtempSync(path.join(os.tmpdir(), 'continuous-e2e-'));
  fs.mkdirSync(d, { recursive: true });
  return d;
};
const RESET = { tropeColors: false, pausalColors: false, stamColors: false, showEnglish: false, showMusic: true, underlineMelodies: true,
  hebrewFont: 'tropes', stackGroups: false, hebrewLeft: false, lineBreaks: true, hebrewSize: 30, xlatSize: 15, musicSpaces: 1,
  hebrewUnderMusic: false, tropesOnTranslit: false, noAutoPopup: false, ...(process.argv.includes('--no-music') && { showMusic: false }) };
const h = (name: string, opt: number, part: string, extra?: string) => `#${[name, String(opt), part, ...(extra ? [extra] : [])].map(encodeURIComponent).join('/')}`;
const log = (what: string, value: unknown) => console.log(JSON.stringify({ what, value }));

/** Open `hash` fresh; returns ms from navigation to the text drawn and fitted (fonts ready, two frames). */
async function open(page: Page, hash: string, prefs: Record<string, unknown> = {}): Promise<{ drawn: number; fitted: number }> {
  await page.goto(`${base}/`);
  await page.evaluate((p) => localStorage.setItem('tt.prefs', JSON.stringify({ ...JSON.parse(localStorage.getItem('tt.prefs') ?? '{}'), ...p })), { ...RESET, ...prefs });
  await page.goto(`${base}/${hash}`, { waitUntil: 'commit' });
  const t0 = Date.now();
  await page.reload({ waitUntil: 'commit' });
  await page.waitForSelector('.hebrew .w', { timeout: 60000 });
  const drawn = Date.now() - t0;
  await page.evaluate(() => document.fonts.ready.then(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))));
  return { drawn, fitted: Date.now() - t0 };
}
/** ms from `act` (run in the page) to two frames later. */
const timed = (page: Page, act: string) => page.evaluate(async (src) => {
  const t0 = performance.now();
  // eslint-disable-next-line no-new-func
  new Function(src)();
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  return Math.round(performance.now() - t0);
}, act);

async function measure(page: Page, label: string, hash: string, tab: string) {
  const first = await open(page, hash);
  const words = await page.evaluate(() => document.querySelectorAll('.hebrew .w').length);
  const fit = await page.evaluate(() => window.__hebrewFit);
  log(`${label}: first render (reload to words drawn / fonts + fit)`, { ...first, words, fit });
  // a plain row (tt-tzv, 2ff284a: Tehillim Book 5) labels its tabs with the bare number ("150" for "Ch. 150"); the button's
  // click bubbles to the plain tab's own handler
  const click = await timed(page, `[...document.querySelectorAll('.tabs .tab button')].find((b) => { const n = b.querySelector('.tab-name').textContent; return n.includes(${JSON.stringify(tab)}) || 'Ch. ' + n === ${JSON.stringify(tab)}; }).click()`);
  log(`${label}: tab click ${tab} (scroll + select)`, { ms: click, top: await page.evaluate(() => document.querySelector('.page')?.scrollTop) });
  const steps: number[] = [];
  for (let i = 0; i < 5; i++) steps.push(await timed(page, `window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }))`));
  log(`${label}: arrow step x5`, { ms: steps });
  const solves0 = await page.evaluate(() => window.__hebrewSolves ?? 0);
  const t0 = Date.now();
  await page.setViewportSize({ width: 1300, height: 1200 });
  await page.waitForFunction((n) => (window.__hebrewSolves ?? 0) > n, solves0, { timeout: 10000 }).catch(() => null);
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  log(`${label}: resize 1600 -> 1300 (incl. the 60 ms debounce)`, { ms: Date.now() - t0, solveMs: await page.evaluate(() => Math.round(window.__hebrewSolveMs ?? -1)) });
  await page.setViewportSize({ width: 1600, height: 1200 });
}

async function sideBySide(browser: Browser, ours: Buffer, original: string, out: string) {
  const p = await browser.newPage({ viewport: { width: 3220, height: 1220 } });
  const o = fs.readFileSync(original).toString('base64');
  await p.setContent(`<body style="margin:0;display:flex;gap:20px;background:#888;align-items:flex-start"><div><div style="font:20px sans-serif;color:#fff">ours (chromium)</div><img src="data:image/png;base64,${ours.toString('base64')}"></div><div><div style="font:20px sans-serif;color:#fff">original: ${path.basename(original)}</div><img src="data:image/png;base64,${o}"></div></body>`);
  await p.waitForTimeout(200);
  await p.screenshot({ path: out, fullPage: true });
  await p.close();
  console.log(`wrote ${out}`);
}

/** Select doc word `key` by clicking it, then put its line `fromTop` px below the pane's top (< 0: above its bottom). */
async function selectAt(page: Page, pick: string, fromTop = 120) {
  await page.evaluate(({ pick, fromTop }) => {
    const w = (new Function(`return ${pick}`))() as HTMLElement;
    w.click();
    const sc = document.querySelector('.page') as HTMLElement;
    sc.scrollTop += w.getBoundingClientRect().top - sc.getBoundingClientRect().top - (fromTop < 0 ? sc.clientHeight + fromTop : fromTop);
  }, { pick, fromTop });
  await page.waitForTimeout(400);
}

/** The fit with every line sampled at both sizes (fitWidth.ts BIG_COLUMN off), to compare with the fast one. */
async function exactFit(browser: Browser, hash: string) {
  const p = await browser.newPage({ viewport: { width: 1600, height: 1200 } });
  await p.addInitScript(() => { (globalThis as unknown as { __name: (f: unknown) => unknown }).__name = (f) => f; window.__ttFitDebug = { exact: true }; });
  await open(p, hash);
  const r = await p.evaluate(() => window.__hebrewFit);
  await p.close();
  return r;
}

/** The staff's systems: labels, markers, bars (and whether it holds the sung/selected box). */
const staffFacts = () => [...document.querySelectorAll('svg.system')].map((s, i) => ({
  i, labels: [...s.querySelectorAll('.vlabel')].map((t) => t.textContent), markers: [...s.querySelectorAll('.vmarker')].map((t) => t.textContent),
  bars: s.querySelectorAll('.bars line').length, box: !!s.querySelector('.staff-box'), cur: !!s.querySelector('.cur-layer'),
}));
let fails = 0;
const check = (what: string, ok: boolean, value: unknown) => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'} ${what}: ${JSON.stringify(value)}`); };

/** Stage 3: a long reading is measured for the fit once on its first load. A font face that finished loading after
 *  the text was drawn made the fit measure the whole reading again (Tehillim Book 5: +1.3-2.5 s); index.html preloads
 *  the fonts and main.tsx loads them at once. */
/** A resize's main-thread CPU over the yardstick's, taken per resize and then the median of five (see stage3). New code
 *  1.73-2.48 from the box's usual load ~3 to 8 nice-19 burners (load 11-15), no trend with load. Red: --slow-resize=300
 *  (fixed work) 4.14 idle, 3.61-4.14 loaded; --slow-resize=150 3.54 idle but 2.59 under 4 burners (not caught loaded).
 *  docs/OBSERVED.md 2026-12-07 tt-kdb. tt-2puj: the old ratio of medians (median resize over median yardstick) fired
 *  falsely at 3.15 and 3.04 under parallel gates, the load bursts hitting resizes and yardsticks that did not pair up;
 *  over 83 logged sweeps the per-resize median read at most 2.95 where the old math read 3.15. */
const RESIZE_RATIO = 3;

async function stage3(browser: Browser) {
  const p = await browser.newPage({ viewport: { width: 1600, height: 1200 } });
  await p.goto(`${base}/${h('Tehillim by Book', 4, 'R1')}`);
  await p.waitForSelector('.hebrew .w', { timeout: 60000 });
  await p.evaluate(() => document.fonts.ready);
  await p.waitForSelector('.staff-pane svg.system', { timeout: 60000 }); // the staff's music font in use too
  await p.waitForTimeout(1500);
  const fits = await p.evaluate(() => window.__hebrewFits ?? 0);
  check('Stage 3: Tehillim Book 5 is measured for the fit once on its first load (the fonts are loaded before it)', fits === 1, fits);
  // Resize: the text's fit solved and painted (two frames) after the window's change; then the staff follows the new
  // width. Judged by the renderer main thread's CPU time (CDP ThreadTime) from the change until it has settled (1.2 s
  // later: the text's solve and the staff's layout), the median of five; not by wall time: on a loaded box the wall
  // time to the painted text was 281-889 ms for the same code (tt-n60). Nor by CPU time alone: on this box a thread's
  // CPU time grows with the load too (no paravirt steal accounting; cache and memory contention), and a sweep at load
  // ~10 read a median of 463 ms against the old 450 bound (tt-kdb). So it is judged against a yardstick
  // (lib/cpu-reference.ts: fixed text layout + a JS loop, run in this page before the first resize and after each
  // resize's window). Each resize is paired with the yardsticks on either side of it, its ratio = its CPU over their
  // mean, and the gate is the median of the five ratios under RESIZE_RATIO (tt-2puj: the median resize over the median
  // yardstick fired falsely at 3.04 and 3.15 under parallel gates, the bursts landing on samples that did not pair up).
  // A breach runs the five again (the other way round in width) and fails only if that median breaches too: a real
  // regression is in every resize, a burst is not. Measured (tt-kdb): raw medians 328-411 ms as the load went from
  // the box's usual ~3 to 8 nice-19 burners, while the ratio stayed 1.73-2.48 with no trend. The wall time and the raw
  // CPU are logged, each with only a gross bound (a hang, a lost solve); each resize must solve the text exactly once.
  // --slow-resize=<ms>: a deliberate regression, that much main-thread CPU work on every resize (the gate must go red).
  const cdp = await p.context().newCDPSession(p);
  await cdp.send('Performance.enable');
  const threadMs = async () => ((await cdp.send('Performance.getMetrics')).metrics.find((m) => m.name === 'ThreadTime')?.value ?? NaN) * 1000;
  const slow = Number(args.find((a) => a.startsWith('--slow-resize='))?.slice(14) ?? 0);
  if (slow) {
    // a fixed amount of work (lib/cpu-reference.ts spinFor), as a real regression: not a wall-clock busy loop
    const n = await spinFor(p, threadMs, slow);
    await p.evaluate((k) => addEventListener('resize', () => {
      let x = 0;
      for (let i = 0; i < k; i++) x = (x * 31 + i) | 0;
      (window as unknown as { __slowSink: number }).__slowSink = x;
    }), n);
  }
  await yardstickMs(p, threadMs, 1); // warm
  const med = (a: number[]) => [...a].sort((x, y) => x - y)[a.length >> 1];
  /** Five resizes, each between two yardsticks (ref[i] before resize i, ref[i + 1] after it). */
  const fiveResizes = async (widths: number[]) => {
    const ms: number[] = [], cpu: number[] = [], paintCpu: number[] = [], solves: number[] = [];
    const ref = await yardstickMs(p, threadMs, 1);
    for (const w of widths) {
      const n = await p.evaluate(() => window.__hebrewSolves ?? 0);
      const c0 = await threadMs();
      const t0 = Date.now();
      await p.setViewportSize({ width: w, height: 1200 });
      await p.waitForFunction((k) => (window.__hebrewSolves ?? 0) > k, n, { timeout: 10000 }).catch(() => null);
      await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
      ms.push(Date.now() - t0);
      paintCpu.push(Math.round((await threadMs()) - c0));
      await p.waitForTimeout(1200);
      cpu.push(Math.round((await threadMs()) - c0));
      solves.push(await p.evaluate((k) => (window.__hebrewSolves ?? 0) - k, n));
      ref.push(...await yardstickMs(p, threadMs, 1));
    }
    const pairs = cpu.map((c, i) => +(c / Math.max(1, (ref[i] + ref[i + 1]) / 2)).toFixed(2));
    // oldRatio: the pre-tt-2puj math (median resize over the median yardstick after it), logged for comparison only
    return { ratio: med(pairs), pairs, oldRatio: +(med(cpu) / med(ref.slice(1))).toFixed(2), cpuMs: cpu, refMs: ref, toPaintCpuMs: paintCpu, wallMs: ms, solves };
  };
  const tries = [await fiveResizes([1300, 1600, 1300, 1600, 1300])];
  if (tries[0].ratio >= RESIZE_RATIO) tries.push(await fiveResizes([1600, 1300, 1600, 1300, 1600]));
  const { cpuMs: cpu, wallMs: ms } = tries[0];
  check(`Stage 3: Tehillim Book 5 resize (the text solved and the staff laid out) under ${RESIZE_RATIO}x the yardstick's main-thread CPU, median of five per-resize ratios (a breach retried once)`,
    tries.some((t) => t.ratio < RESIZE_RATIO), tries.map(({ solves: _s, ...t }) => t));
  check('Stage 3: each resize solved the text once', tries.every((t) => t.solves.every((x) => x === 1)), tries.map((t) => t.solves));
  check('Stage 3: Tehillim Book 5 resize: under 1,500 ms of main-thread CPU, median of five (gross, whatever the load)', med(cpu) < 1500, cpu);
  check('Stage 3: Tehillim Book 5 resize: the text solved and painted within 3 s of wall time (gross: a hang or a lost solve)', med(ms) < 3000, ms);
  const sw = await p.evaluate(() => ({ pane: document.querySelector('.staff-view')?.clientWidth ?? 0,
    svg: Math.max(0, ...[...document.querySelectorAll('.staff-view svg.system')].map((e) => e.getBoundingClientRect().width)) }));
  check('Stage 3: after the resize the staff is laid out to the new width (no system wider than its pane)', sw.svg > 0 && sw.svg <= sw.pane + 1, sw);
  await p.close();
}

async function stage2(browser: Browser, windowed: Page) {
  const out = stage2Out();
  // the whole staff read off a page that draws every system (Staff.tsx window.__staffAll); Play follow on the windowed one
  let page = await browser.newPage({ viewport: { width: 1600, height: 1200 } });
  await page.addInitScript(() => { (globalThis as unknown as { __name: (f: unknown) => unknown }).__name = (f) => f; window.__staffAll = true; });
  // b4/1c: Sheini's last word selected; the staff runs on: "Shlishi" over 2:20 on the system 2:19 ends on (or the next)
  await open(page, h("B'reisheet", 0, 'LEVI'));
  await selectAt(page, `(() => { const ws = [...document.querySelectorAll('.hebrew .w')]; return ws[ws.indexOf(document.querySelector('[data-tab-start="SHLISHI"] .w')) - 1]; })()`, 100);
  const f = await page.evaluate(staffFacts);
  const shl = f.find((x) => x.markers.includes('Shlishi'));
  const markers = f.flatMap((x) => x.markers);
  check("B'reisheet: one staff for the reading, every later aliyah's marker on it", JSON.stringify(markers) === JSON.stringify(['Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir']), { systems: f.length, markers });
  // b4/1c: "hu sh'-mo" (2:19's end, boxed) then "Shlishi" 2:20 on one system
  check("B'reisheet: \"Shlishi\" rides on 2:20's label, on the system that holds 2:19's last word (selected, boxed): no break", !!shl && shl.labels.includes('2:20') && shl.box, shl);
  await sideBySide(browser, await page.screenshot(), '$TT_HANDOFF/shots/b4/1c-breisheet-sheini-end.png', `${out}/cont2-1c-breisheet-staff.png`);
  // b4/3: Eichah, the whole reading; Ch. 5's last word selected: the repeat 5:21 under R2 (run on, b58), the double bar
  await open(page, h('Megillat Eichah (Lamentations)', 0, 'R1.5'));
  await selectAt(page, `(() => { const ws = [...document.querySelectorAll('.hebrew .w')]; return ws[ws.length - 1]; })()`, 700);
  const e = await page.evaluate(staffFacts);
  const r2 = e.find((x) => x.markers.includes('R2'));
  check('Eichah: one staff from Ch. 1 (R1) to the repeat: R1 first, R2 last, nothing between', JSON.stringify(e.flatMap((x) => x.markers)) === '["R1","R2"]', e.flatMap((x) => x.markers));
  // R-REPEAT-RUN-ON (reference b58, staff/f58-lam5-rosenjts-staff35.png): the repeat runs on after 5:22 (no forced break), R2
  // over its 5:21 label; whether 5:22 ends the row before it is the layout's
  const labels = e.flatMap((x) => x.labels);
  const lastBefore = labels[labels.lastIndexOf('5:21') - 1];
  check('Eichah: the repeat 5:21 carries R2 on its system; the label before it is 5:22', !!r2 && r2.labels.includes('5:21') && lastBefore === '5:22', { r2, lastBefore });
  check('Eichah: the double bar after the repeat (the last system), none before', e.at(-1)!.bars === 2 && e.slice(0, -1).every((x) => x.bars === 0), e.slice(-2));
  await sideBySide(browser, await page.screenshot(), '$TT_HANDOFF/shots/b4/3-eichah-ch5-end.png', `${out}/cont2-3-eichah-staff.png`);
  // Play follows across a tab end: Space on 2:19's first word plays on into Shlishi; the text scrolls to the sung word,
  // the tab follows, the staff (not remounted) boxes the sung note in view
  await page.close();
  page = windowed;
  await open(page, h("B'reisheet", 0, 'LEVI'));
  const win = await page.evaluate(() => ({ drawn: document.querySelectorAll('svg.system').length, blank: document.querySelectorAll('.system-ph').length }));
  check('the staff draws only the systems near its view (the others blank, same height)', win.drawn > 0 && win.drawn < 40 && win.blank > 100, win);
  await selectAt(page, `(() => { const ws = [...document.querySelectorAll('.hebrew .w')]; const i = ws.indexOf(document.querySelector('[data-tab-start="SHLISHI"] .w')); return ws.slice(0, i).reverse().find((w, k, a) => a[k + 1] && a[k + 1].getAttribute('data-key').split('.')[0] !== w.getAttribute('data-key').split('.')[0]); })()`, -110);
  // (near the pane's bottom: the sung word leaves the view unless the text follows it)
  const before = await page.evaluate(() => {
    (window as unknown as { __staffEl: Element | null }).__staffEl = document.querySelector('.staff-view');
    return { sel: document.querySelector('.w.sel')?.getAttribute('data-key'), shl: document.querySelector('[data-tab-start="SHLISHI"] .w')?.getAttribute('data-key') };
  });
  await page.keyboard.press('Space');
  const shlV = Number(before.shl!.split('.')[0]);
  // The chant reaches Shlishi as fast as the emulator makes its audio: slower than real time on a loaded box (player.ts
  // tt-6v1; 90 s ran out at 2:20's 6th word under sweep load, tt-kdb). So wait while it moves (the sung word or the
  // audio made so far), and fail once nothing has moved for FOLLOW_STALL_MS: a chant that stops at the tab end is red
  // in that long. 600 s is a gross bound only.
  const FOLLOW_STALL_MS = 30000;
  const follow = await page.waitForFunction(({ v, stallMs }) => {
    const w = window as unknown as { __chant?: { chunks: number; samples: number }; __follow?: { sig: string; at: number; t0: number; gap: number } };
    const s = document.querySelector('.w.sung'), key = s?.getAttribute('data-key') ?? null;
    const now = performance.now(), sig = `${key}|${w.__chant?.chunks}|${w.__chant?.samples}`;
    const f = (w.__follow ??= { sig, at: now, t0: now, gap: 0 });
    if (sig !== f.sig) { f.gap = Math.max(f.gap, now - f.at); f.sig = sig; f.at = now; }
    const res = { sung: key, ms: Math.round(now - f.t0), longestStillMs: Math.round(Math.max(f.gap, now - f.at)) };
    if (key && Number(key.split('.')[0]) >= v && Number(key.split('.')[1]) >= 6) return { ok: true, ...res };
    return now - f.at > stallMs ? { ok: false, ...res } : null;
  }, { v: shlV, stallMs: FOLLOW_STALL_MS }, { timeout: 600000, polling: 100 })
    .then((h) => h.jsonValue(), (e: Error) => ({ ok: false, sung: null, ms: null, longestStillMs: null, threw: e.message.split('\n')[0] }));
  const got = follow?.ok === true;
  await page.waitForTimeout(300);
  const at = await page.evaluate(() => {
    const pane = document.querySelector('.page')!.getBoundingClientRect();
    const s = document.querySelector('.w.sung')?.getBoundingClientRect();
    const sp = document.querySelector('.staff-pane')!.getBoundingClientRect();
    const cur = document.querySelector('svg.system .cur-layer')?.closest('svg')!.getBoundingClientRect();
    return { sung: document.querySelector('.w.sung')?.getAttribute('data-key'), tab: document.querySelector('.tab.on')?.textContent,
      // scrollIntoView 'nearest' leaves the word flush with an edge (subpixel): 2 px of slack
      textInView: !!s && s.top >= pane.top - 2 && s.bottom <= pane.bottom + 2,
      rects: s && [Math.round(pane.top), Math.round(pane.bottom), Math.round(s.top), Math.round(s.bottom)],
      staffInView: !!cur && cur.bottom > sp.top && cur.top < sp.bottom,
      sameStaff: (window as unknown as { __staffEl: Element | null }).__staffEl === document.querySelector('.staff-view'),
      // the sung note (the index mark) on the system of the sung word's box: the part's marks counted on right
      noteWord: (() => {
        const svg = document.querySelector('svg.system .cur-layer')?.closest('svg');
        const b = svg?.querySelector('.staff-box');
        if (!svg || !b) return null;
        const x = Number(b.getAttribute('x')) + Number(b.getAttribute('width')) / 2;
        return [...svg.querySelectorAll('rect.hit')].find((r) => Number(r.getAttribute('x')) <= x && x <= Number(r.getAttribute('x')) + Number(r.getAttribute('width')))?.getAttribute('data-word') ?? null;
      })() };
  });
  check('Play follow: the chant reached Shlishi', got, { before, follow, at });
  check('Play follow: the tab follows to Shlishi', !!at.tab?.startsWith('Shlishi'), at.tab);
  check('Play follow: the sung word is in view in the text', at.textInView, at);
  check('Play follow: the staff boxes the sung note in view, the same staff (not remounted at the tab end)', at.staffInView && at.sameStaff, at);
  // (sampled together: the note may be a word ahead of the text's highlight; the same verse)
  check("Play follow: the staff's sung note is the sung word's verse (Shlishi's index marks count on from the parts before)", !!at.noteWord && !!at.sung && at.noteWord.split('.')[0] === at.sung.split('.')[0], at);
  await page.keyboard.press('Space'); // stop
}

async function main() {
  const browser = acknowledgeStyleNotices(await chromium.launch({ executablePath: findExe() }));
  const page = await browser.newPage({ viewport: { width: 1600, height: 1200 } });
  await page.addInitScript(() => { (globalThis as unknown as { __name: (f: unknown) => unknown }).__name = (f) => f; });
  page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  try {
    if (args.includes('--stage3')) {
      await stage3(browser);
      if (fails) { console.log(`${fails} FAILED`); process.exitCode = 1; } else console.log('ALL PASS');
    } else if (args.includes('--stage2')) {
      await stage3(browser);
      await stage2(browser, page);
      if (fails) { console.log(`${fails} FAILED`); process.exitCode = 1; } else console.log('ALL PASS');
    } else if (!args.includes('--shots')) {
      await measure(page, "B'reisheet Shabbat", h("B'reisheet", 0, 'KOHEN'), 'Maftir');
      await measure(page, 'Tehillim Book 5', h('Tehillim by Book', 4, 'R1'), 'Ch. 150');
      log("B'reisheet: the fit with every line sampled (compare)", await exactFit(browser, h("B'reisheet", 0, 'KOHEN')));
      log('Tehillim Book 5: the fit with every line sampled (compare)', await exactFit(browser, h('Tehillim by Book', 4, 'R1')));
      await measure(page, 'reference, one short tab: Tehillim Chapter 150', h('Tehillim by Chapter', 149, 'R1'), 'Ch. 150');
    } else {
      const out = 'docs/evidence';
      // b4/1a: Esther Ch. 1's last word selected, the view running on into Ch. 2
      await open(page, h('Megillat Esther', 0, 'R1'));
      await selectAt(page, `[...document.querySelectorAll('.hebrew .w')].filter((w) => w.closest('.cell')?.parentElement && true).find((w, i, a) => a[i + 1]?.closest('.cell')?.querySelector('.vn')?.textContent === '2:1')`, 100);
      log('esther: tab after selecting 1:22', await page.evaluate(() => document.querySelector('.tab.on')?.textContent));
      await sideBySide(browser, await page.screenshot(), '$TT_HANDOFF/shots/b4/1a-esther-ch1-end.png', `${out}/cont-1a-esther.png`);
      // b4/1c: B'reisheet Sheini's last word (2:19) selected, Shlishi's box in view
      await open(page, h("B'reisheet", 0, 'LEVI'));
      // the word before Shlishi's first: Sheini's last (2:19 שמו)
      await selectAt(page, `(() => { const ws = [...document.querySelectorAll('.hebrew .w')]; return ws[ws.indexOf(document.querySelector('[data-tab-start="SHLISHI"] .w')) - 1]; })()`, 100);
      log('breisheet: tab with 2:19 selected', await page.evaluate(() => document.querySelector('.tab.on')?.textContent));
      await page.evaluate(() => { const sc = document.querySelector('.page') as HTMLElement; const b = document.querySelector('[data-tab-start="SHLISHI"]')!; sc.scrollTop += b.getBoundingClientRect().top - sc.getBoundingClientRect().top - 130; });
      await page.waitForTimeout(300);
      await sideBySide(browser, await page.screenshot(), '$TT_HANDOFF/shots/b4/1c-breisheet-sheini-end.png', `${out}/cont-1c-breisheet.png`);
      // gv/1c: Mishpatim with the Shabbat Shekalim Maftir (option 0, Maftir option index from the picker) — the Maftir tab clicked
      const mi = await page.evaluate(async () => {
        const x = await (await fetch('/content/encodings/sedrot.xml')).text();
        const d = new DOMParser().parseFromString(x, 'text/xml');
        const r = [...d.querySelectorAll('READING')].find((e) => e.getAttribute('NAME') === 'Mishpatim')!;
        const k = [...d.querySelectorAll('READING')].find((e) => e.getAttribute('NAME') === 'Mikeitz')!;
        const idx = (re: Element, n: string) => [...re.querySelectorAll('OPTION, HAFTARAH')].findIndex((o) => o.getAttribute('NAME') === n && o.getAttribute('TYPE') === 'Maftir');
        return { shek: idx(r, 'Shabbat Shekalim'), ch6: idx(k, 'Chanukah Day 6'),
          mik: [...k.querySelectorAll('OPTION, HAFTARAH')].findIndex((o) => o.getAttribute('NAME') === 'Shabbat Mikeitz+Rosh Chodesh' && o.getAttribute('CYCLE') === '0') };
      });
      log('option indexes', mi);
      await open(page, h('Mishpatim', 0, 'KOHEN', String(mi.shek)));
      await page.click('.tabs .tab:last-child button');
      await page.waitForTimeout(600);
      log('mishpatim maftir: selected word', await page.evaluate(() => document.querySelector('.status, .statusbar, footer')?.textContent));
      await sideBySide(browser, await page.screenshot(), '$TT_HANDOFF/shots/gv/1c-maftir-tab.png', `${out}/cont-gv1c-shekalim.png`);
      // gv/2c: Mikeitz + Rosh Chodesh + Chanukah 6, Sh'vi'i clicked
      await open(page, h('Mikeitz', mi.mik, 'KOHEN', String(mi.ch6)));
      await page.click('.tabs .tab:nth-last-child(2) button');
      await page.waitForTimeout(600);
      await sideBySide(browser, await page.screenshot(), '$TT_HANDOFF/shots/gv/2c-shvii-tab.png', `${out}/cont-gv2c-mikeitz.png`);
    }
  } finally {
    await browser.close();
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
