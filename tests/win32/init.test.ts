// Integration smoke test: DllMain(PROCESS_ATTACH) + L15 TextToSpeechStartupEx +
// run-until-idle, exactly as spike/dectalk.py DECtalk.init() does it, and the
// import-call sequence compared call for call (tid, name, args, result) with the
// spike's (local/traces/init_imports.json from `spike/dump_layout.py --imports`).

import { existsSync, readFileSync } from 'node:fs';
import { Emu, type ImportResult } from '../../src/win32/sched';
import { MemFS } from '../../src/win32/kernel';

// Committed copy (18 KB) so the gate runs in a fresh clone; regenerate with spike/dump_layout.py --imports
// and copy from local/traces/.
const TRACE = 'tests/vectors/init_imports.json';
const VENDOR = 'vendor/dectalk';
const ROOT_FILES = ['README.md', 'US002.ttt', 'dtalk_hb.dic', 'dtalk_hb.dll']; // the spike's root dir

type Call = [number, string, number[], ImportResult];

function boot() {
  const fs = new MemFS(Object.fromEntries(ROOT_FILES.map((f) => [f, new Uint8Array(readFileSync(`${VENDOR}/${f}`))])));
  const calls: Call[] = [];
  const e = new Emu({ fs, onImport: (tid, name, args, r) => calls.push([tid, name, args, r]) });
  e.registry['0x80000002\\software\\dectalk software\\dectalk\\5.00\\hb'] = { maindict: 'dtalk_hb.dic' };
  const events: number[][] = [];
  e.host_stubs.set('dtcallback', (em) => { events.push([0, 1, 2, 3].map((i) => em.arg(i))); });
  const m = e.loadDLL(fs.root.get('US002.ttt')!.bytes(), 'dtus.dll', 'US002.ttt');
  const r = e.call(m.entry, m.base, 1, 0);
  const nDllMain = calls.length;
  const cb = e._mkstub('__host__', 'dtcallback');
  const ph = e.halloc(4);
  const r15 = e.call(m.exports.get('L15')!, ph, 0xffffffff, 0x80000000, cb);
  const nL15 = calls.length - nDllMain;
  const st = e.run();
  return { e, m, r, r15, st, calls, nDllMain, nL15, handle: e.r32(ph), events };
}

describe('DECtalk init under the TS HLE', () => {
  let b: ReturnType<typeof boot>;
  beforeAll(() => { b = boot(); });

  it('DllMain returns TRUE, StartupEx returns 0, threads go idle', () => {
    expect(b.r).toBe(1);
    expect(b.r15).toBe(0);
    expect(b.st).toBe('idle');
    expect(b.e.threads.length).toBe(4);
    expect(b.e.threads.slice(1).every((t) => t.state === 'blocked' && t.pending?.[1] === null)).toBe(true);
    expect(b.handle).not.toBe(0);
    expect(b.e.fs.written('dtdic.log')?.length).toBeGreaterThan(0);
  });

  it('import-call sequence matches the spike call for call', () => {
    if (!existsSync(TRACE)) throw new Error(`${TRACE} missing: run local/venv/bin/python spike/dump_layout.py --imports`);
    const spike = JSON.parse(readFileSync(TRACE, 'utf8'));
    const want: Call[] = spike.calls;
    const n = Math.min(want.length, b.calls.length);
    let first = -1;
    for (let i = 0; i < n && first < 0; i++)
      if (JSON.stringify(want[i]) !== JSON.stringify(b.calls[i])) first = i;
    if (first < 0 && want.length !== b.calls.length) first = n;
    if (first >= 0) {
      const ctx = (a: Call[]) => a.slice(Math.max(0, first - 3), first + 3).map((c) => JSON.stringify(c)).join('\n  ');
      throw new Error(`first divergence at call #${first}\n spike:\n  ${ctx(want)}\n ts:\n  ${ctx(b.calls)}`);
    }
    expect(b.nDllMain).toBe(spike.dllmain_calls);
    expect(b.nL15).toBe(spike.l15_calls);
    expect(b.handle).toBe(spike.handle);
    expect(b.e.now_ms).toBe(spike.now_ms);
    expect(b.e.heap_ptr).toBe(spike.heap_ptr);
    expect(b.e.misc_ptr).toBe(spike.misc_ptr);
  });
});
