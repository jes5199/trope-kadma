// Event-loop watch (tt-kj1). A test file that blocks the worker's event loop for ~60 s right after a task update makes
// vitest's worker RPC time out ('[vitest-worker]: Timeout calling "onTaskUpdate"'): every test passes, the run exits 1.
// A 1 s heartbeat measures each stall; at the end of the file the longest one is reported, with the phase or test that
// was current on both sides of it, when it is over LOOP_WATCH_MS (default 20000). LOOP_WATCH_MS=0 reports every file.
import { afterAll, afterEach, beforeAll, beforeEach, expect } from 'vitest';

const THRESHOLD = Number(process.env.LOOP_WATCH_MS ?? 20000);
const TICK = 1000;
const clock = performance.now.bind(performance); // the real clock: a test may fake Date or spy on performance.now
// The phases (collect, hooks, test names) entered since the last tick: a stall spans them.
let seen: string[] = ['(collect)'];
let last = clock();
let worst = { ms: 0, seen: ['(none)'] };
const realClearInterval = globalThis.clearInterval; // a test file may install fake timers
function tick(end: string | null) {
  const now = clock(), stall = now - last - TICK;
  if (end) seen.push(end);
  if (stall > worst.ms) worst = { ms: stall, seen };
  last = now; seen = [seen.at(-1)!];
}
const timer = setInterval(() => tick(null), TICK);
timer.unref();
const enter = (l: string) => { if (seen.at(-1) !== l) seen.push(l); };

beforeAll(() => enter('(beforeAll)'));
beforeEach(() => enter(expect.getState().currentTestName ?? '(test)'));
afterEach(() => enter('(between tests)'));
afterAll(() => {
  realClearInterval(timer);
  tick('(afterAll)');
  if (worst.ms < THRESHOLD) return;
  const file = (expect.getState().testPath ?? '?').replace(process.cwd() + '/', '');
  const tests = worst.seen.filter((l) => !l.startsWith('('));
  const where = `${worst.seen[0]} … ${worst.seen.at(-1)}` + (tests.length ? `, across ${tests.length} test(s): ${tests.slice(0, 2).join(' | ')}${tests.length > 2 ? ' | …' : ''}` : '');
  process.stderr.write(`[loop-watch] ${file}: event loop blocked ${(worst.ms / 1000).toFixed(1)} s in ${where}\n`);
});
