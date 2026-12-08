// A yardstick for the e2e CPU gates (tt-kdb): a fixed piece of main-thread work (text laid out at five widths, then a
// tight integer loop) run in the page under test, its renderer main-thread CPU time read from CDP ThreadTime around it.
// On this box a thread's CPU time is not load-independent: the kernel has no paravirt steal accounting
// (CONFIG_PARAVIRT_TIME_ACCOUNTING unset), so time the host takes from the vCPU, and cache and memory contention, are
// billed to the thread that was running. Stage 3's resize median, gated on CPU time alone, read 463 ms against a 450
// bound in a sweep at load ~10; the Tikkun's longest task grew 1,068 -> 1,684 ms of CPU from load ~3 to 11. The same
// page doing the yardstick at the same time pays the same tax: a gate on (work / yardstick) keeps its power, not the load.
import type { Page } from 'playwright-core';

/** One run of the yardstick in the page (no named inner functions: tsx's __name helper is not in the page). */
function yardstick(): number {
  const d = document.createElement('div');
  d.style.cssText = 'position:absolute;left:0;top:0;width:900px;visibility:hidden;contain:layout;font:20px serif';
  const parts: string[] = [];
  for (let i = 0; i < 4000; i++) parts.push(`word${i % 97} שָׁלוֹם`);
  d.textContent = parts.join(' ');
  document.documentElement.appendChild(d); // not under body: the scripts' --slow hooks observe body's subtree
  let h = 0;
  for (const w of [900, 700, 500, 800, 600]) { d.style.width = `${w}px`; h += d.offsetHeight; }
  d.remove();
  let x = 0;
  for (let i = 0; i < 2e6; i++) x = (x * 31 + i) | 0;
  return h + (x & 1);
}

/** The yardstick's CPU time (ms) for each of `n` runs, timed by `clock`. ~130-170 ms a run unloaded here. */
export async function yardstickMs(page: Page, clock: () => Promise<number>, n = 3): Promise<number[]> {
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    const c0 = await clock();
    await page.evaluate(yardstick);
    out.push(Math.round((await clock()) - c0));
  }
  return out;
}

/** A tight integer loop of `n` iterations in the page (the unit of the deliberate regressions below). */
function spin(n: number): number {
  let x = 0;
  for (let i = 0; i < n; i++) x = (x * 31 + i) | 0;
  return x;
}

/**
 * The iteration count of `spin` that costs about `ms` of this page's main-thread CPU, measured now (the cheaper of two
 * trials). A deliberate regression of a fixed amount of work, as a real one is: a busy loop timed by the wall clock does
 * less work the busier the box, so under load it would test a smaller regression than its name says.
 */
export async function spinFor(page: Page, clock: () => Promise<number>, ms: number): Promise<number> {
  const n0 = 2e7;
  let best = Infinity;
  for (let k = 0; k < 2; k++) {
    const c0 = await clock();
    await page.evaluate(spin, n0);
    best = Math.min(best, (await clock()) - c0);
  }
  return Math.round((n0 * ms) / Math.max(1, best));
}

export const median = (a: number[]) => [...a].sort((x, y) => x - y)[a.length >> 1];
