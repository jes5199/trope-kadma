import { DOMParser } from '@xmldom/xmldom';
import { setDomParser } from '../src/core/xml';
setDomParser(new DOMParser());

// tt-kj1: vitest runs synchronous tests back to back without returning to the event loop, so a file of many sync tests
// held the worker's loop for its whole run (speak-range-flags: 92 s, 869 tests) and the worker's RPC to the main process
// ('onTaskUpdate', 60 s timeout) failed the run with every test passing. Yield before a test once the loop has been
// held YIELD_MS since the last yield (on the real setTimeout and clock, taken before any test file can install fakes).
// tt-kdb: it used to yield before EVERY test. x86/int-vectors (5,868 ~1 ms tests) then spent most of its time in that
// hook (tests 9.8 s, 2.4 s now), and a stall of the worker over 10 s (descheduled on a loaded box) that lands in a hook
// fails it ("Hook timed out in 10000ms": hooks keep vitest's 10 s while full-suite.sh gives tests 60 s); a stall in a
// sync test passes. SIGSTOP 12 s mid-file: 2 of 4 runs failed so before, 0 of 4 now. A test after a yield-free stretch
// shorter than YIELD_MS pays nothing (the hook returns at once, no promise); the loop still turns every ~YIELD_MS.
const realSetTimeout = globalThis.setTimeout;
const clock = performance.now.bind(performance);
const YIELD_MS = 250;
let held = clock();
beforeEach(() => {
  if (clock() - held < YIELD_MS) return;
  return new Promise<void>((r) => { realSetTimeout(() => { held = clock(); r(); }, 0); });
});
