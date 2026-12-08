// Focused unit tests for the Win32 HLE primitives (src/win32): events, waits,
// critical sections, messages, TLS, heap, MemFS files, registry, idle
// detection, unknown imports, per-thread CPU/FPU context, _ctype.
//
// Blocking behaviour is exercised with tiny raw-x86 guest programs that call
// imports through stubs (`mov eax, stub; call eax`), so the real scheduler
// (Block, re-executed waits, round robin, SpikeClock skipping) is under test.
// Non-blocking primitives are called directly through e.handlers.
// Intended semantics: spike/win32.py and spike/dtemu.py.

import { Emu, type ImportResult } from '../../src/win32/sched';
import { MemFS, _ctype } from '../../src/win32/kernel';
import { STUB_RETURNS_0 } from '../../src/win32/hle';

const CODE = 0x00400000;
const DATA = 0x00408000;
const SENT = 0xdeadbeef; // "never written" marker for result slots
const INF = 0xffffffff;
const USER = new Set(['CreateWindowExA', 'PostMessageA', 'GetMessageA', 'PostQuitMessage', 'ShowWindow']);

// x86 register numbers
const ECX = 1, EDX = 2, EBX = 3, ESP = 4, EBP = 5, ESI = 6, EDI = 7;

type Call = { tid: number; name: string; args: number[]; r: ImportResult };
type Arg = number | { m: number }; // immediate, or dword [m]

class Asm {
  b: number[] = [];
  constructor(readonly p: Prog) {}
  raw(...x: number[]) { this.b.push(...x); return this; }
  d32(v: number) { v >>>= 0; this.b.push(v & 0xff, (v >>> 8) & 0xff, (v >>> 16) & 0xff, v >>> 24); return this; }
  /** stdcall import call: push args right-to-left; mov eax, stub; call eax */
  call(name: string, ...args: Arg[]) {
    for (let i = args.length - 1; i >= 0; i--) {
      const a = args[i];
      if (typeof a === 'number') this.raw(0x68).d32(a); // push imm32
      else this.raw(0xff, 0x35).d32(a.m); // push dword [m]
    }
    return this.raw(0xb8).d32(this.p.stub(name)).raw(0xff, 0xd0);
  }
  /** call a raw stub address */
  callAddr(stub: number, ...args: number[]) {
    for (let i = args.length - 1; i >= 0; i--) this.raw(0x68).d32(args[i]);
    return this.raw(0xb8).d32(stub).raw(0xff, 0xd0);
  }
  st(addr: number) { return this.raw(0xa3).d32(addr); } // mov [addr], eax
  movi(reg: number, v: number) { return this.raw(0xb8 + reg).d32(v); } // mov r32, imm32
  str(reg: number, addr: number) { return this.raw(0x89, (reg << 3) | 5).d32(addr); } // mov [addr], r32
  fldcw(addr: number) { return this.raw(0xd9, 0x2d).d32(addr); }
  fnstcw(addr: number) { return this.raw(0xd9, 0x3d).d32(addr); }
  fld64(addr: number) { return this.raw(0xdd, 0x05).d32(addr); }
  fstp64(addr: number) { return this.raw(0xdd, 0x1d).d32(addr); }
  ret4() { return this.raw(0xc2, 0x04, 0x00); } // thread fn -> THREAD_EXIT
  ret() { return this.raw(0xc3); } // host call -> HOST_RET
}

class Prog {
  code = CODE;
  data = DATA;
  calls: Call[] = [];
  e: Emu;
  constructor(opts: ConstructorParameters<typeof Emu>[0] = {}) {
    this.e = new Emu({ ...opts, onImport: (tid, name, args, r) => this.calls.push({ tid, name, args, r }) });
    this.e.mem.map(CODE, 0x10000, 'code');
  }
  stub(name: string) { return this.e._mkstub(USER.has(name) ? 'USER32.dll' : 'KERNEL32.DLL', name); }
  fn(body: (a: Asm) => void): number {
    const a = new Asm(this);
    body(a);
    const at = this.code;
    this.e.wr(at, a.b);
    this.code += (a.b.length + 15) & ~15;
    return at;
  }
  /** n zero bytes (or `init`) in the data area, 16-aligned */
  alloc(n = 4, init?: ArrayLike<number>): number {
    const at = this.data;
    if (init) this.e.wr(at, init);
    this.data += (Math.max(n, init?.length ?? 0) + 15) & ~15;
    return at;
  }
  slot() { const a = this.alloc(4); this.e.w32(a, SENT); return a; }
  cstr(s: string) { return this.alloc(s.length + 1, [...Array.from(s, (c) => c.charCodeAt(0)), 0]); }
  f64(v: number) { const b = new Uint8Array(8); new DataView(b.buffer).setFloat64(0, v, true); return this.alloc(8, b); }
  rf64(a: number) { return new DataView(this.e.rd(a, 8).buffer.slice(0)).getFloat64(0, true); }
  /** call a handler directly (non-blocking primitives only), as the current thread */
  k(name: string, ...args: number[]) { return (this.e.handlers.get(name)!.fn(...args) as number) >>> 0; }
  event(manual: boolean, init: boolean) { return this.k('CreateEventA', 0, +manual, +init, 0); }
  ev(h: number) {
    const o = this.e.handles.get(h);
    if (o?.kind !== 'event') throw new Error('not an event');
    return o;
  }
  idx(pred: (c: Call) => boolean) { return this.calls.findIndex(pred); }
  of(tid: number, name: string) { return this.calls.filter((c) => c.tid === tid && c.name === name); }
}

// ---------------------------------------------------------------- events
describe('events', () => {
  it('initial state follows bInitialState; manual flag recorded', () => {
    const p = new Prog();
    const a = p.event(false, true), b = p.event(true, false);
    expect(p.ev(a)).toMatchObject({ manual: false, signaled: true });
    expect(p.ev(b)).toMatchObject({ manual: true, signaled: false });
    const ra = p.slot(), rb = p.slot();
    p.e.start_thread(p.fn((x) => x.call('WaitForSingleObject', a, 0).st(ra).call('WaitForSingleObject', b, 0).st(rb).ret4()), 0);
    expect(p.e.run()).toBe('no-threads');
    expect(p.e.r32(ra)).toBe(0);
    expect(p.e.r32(rb)).toBe(0x102);
  });

  it('manual-reset stays signaled after a successful wait: two waiters both pass', () => {
    const p = new Prog();
    const h = p.event(true, false);
    const r1 = p.slot(), r2 = p.slot();
    const w1 = p.e.start_thread(p.fn((x) => x.call('WaitForSingleObject', h, INF).st(r1).ret4()), 0);
    const w2 = p.e.start_thread(p.fn((x) => x.call('WaitForSingleObject', h, INF).st(r2).ret4()), 0);
    const s = p.e.start_thread(p.fn((x) => x.call('SetEvent', h).ret4()), 0);
    expect(p.e.run()).toBe('no-threads');
    expect([p.e.r32(r1), p.e.r32(r2)]).toEqual([0, 0]);
    expect(p.ev(h).signaled).toBe(true);
    // both waiters blocked before the SetEvent
    const set = p.idx((c) => c.tid === s.tid && c.name === 'SetEvent');
    for (const w of [w1, w2]) {
      expect(p.idx((c) => c.tid === w.tid && c.r === 'block')).toBeLessThan(set);
      expect(p.idx((c) => c.tid === w.tid && c.r === 0)).toBeGreaterThan(set);
    }
  });

  it('auto-reset wakes exactly one waiter and resets', () => {
    const p = new Prog();
    const h = p.event(false, false);
    const r1 = p.slot(), r2 = p.slot();
    const w1 = p.e.start_thread(p.fn((x) => x.call('WaitForSingleObject', h, INF).st(r1).ret4()), 0);
    const w2 = p.e.start_thread(p.fn((x) => x.call('WaitForSingleObject', h, INF).st(r2).ret4()), 0);
    p.e.start_thread(p.fn((x) => x.call('SetEvent', h).ret4()), 0);
    expect(p.e.run()).toBe('idle');
    const got = [p.e.r32(r1), p.e.r32(r2)];
    expect(got.filter((v) => v === 0).length).toBe(1);
    expect(got.filter((v) => v === SENT).length).toBe(1);
    expect(p.ev(h).signaled).toBe(false);
    expect([w1, w2].filter((t) => t.state === 'blocked').length).toBe(1);
    // a second SetEvent releases the other one
    p.k('SetEvent', h);
    expect(p.e.run()).toBe('no-threads');
    expect([p.e.r32(r1), p.e.r32(r2)]).toEqual([0, 0]);
    expect(p.ev(h).signaled).toBe(false);
  });

  it('ResetEvent clears a signaled manual event', () => {
    const p = new Prog();
    const h = p.event(true, true);
    const r = p.slot(), rr = p.slot();
    p.e.start_thread(p.fn((x) => x.call('ResetEvent', h).st(rr).call('WaitForSingleObject', h, 0).st(r).ret4()), 0);
    expect(p.e.run()).toBe('no-threads');
    expect(p.e.r32(rr)).toBe(1);
    expect(p.e.r32(r)).toBe(0x102);
    expect(p.ev(h).signaled).toBe(false);
  });
});

// ---------------------------------------------------------------- WaitForSingleObject
describe('WaitForSingleObject', () => {
  it('blocks (result block, state blocked) and wakes after SetEvent from another thread', () => {
    const p = new Prog();
    const h = p.event(false, false);
    const r = p.slot();
    const w = p.e.start_thread(p.fn((x) => x.call('WaitForSingleObject', h, INF).st(r).ret4()), 0);
    expect(p.e.run(() => p.calls.some((c) => c.name === 'WaitForSingleObject' && c.r === 'block'))).toBe('done');
    expect(w.state).toBe('blocked');
    expect(w.pending?.[1]).toBeNull();
    expect(p.e.r32(r)).toBe(SENT);
    expect(p.e.run()).toBe('idle'); // nobody can signal it yet
    expect(w.state).toBe('blocked');
    const s = p.e.start_thread(p.fn((x) => x.call('SetEvent', h).ret4()), 0);
    expect(p.e.run()).toBe('no-threads');
    expect(p.e.r32(r)).toBe(0);
    expect(w.state).toBe('dead');
    const set = p.idx((c) => c.tid === s.tid && c.name === 'SetEvent');
    expect(p.idx((c) => c.tid === w.tid && c.r === 0)).toBeGreaterThan(set);
    expect(w.pending).toBeNull();
  });

  it('timeout 0 on an unsignaled event returns WAIT_TIMEOUT without blocking', () => {
    const p = new Prog();
    const h = p.event(false, false);
    const r = p.slot();
    p.e.start_thread(p.fn((x) => x.call('WaitForSingleObject', h, 0).st(r).ret4()), 0);
    expect(p.e.run()).toBe('no-threads');
    expect(p.e.r32(r)).toBe(0x102);
    expect(p.calls.some((c) => c.r === 'block')).toBe(false);
  });

  it('finite timeout returns WAIT_TIMEOUT once the virtual clock reaches the deadline', () => {
    const p = new Prog();
    const h = p.event(false, false);
    const r = p.slot(), t0 = p.slot(), t1 = p.slot();
    p.e.start_thread(p.fn((x) => x.call('GetTickCount').st(t0).call('WaitForSingleObject', h, 50).st(r)
      .call('GetTickCount').st(t1).ret4()), 0);
    expect(p.e.run()).toBe('no-threads');
    expect(p.e.r32(r)).toBe(0x102);
    const dt = p.e.r32(t1) - p.e.r32(t0);
    expect(dt).toBeGreaterThanOrEqual(50);
    expect(dt).toBeLessThan(55); // skipped to the deadline, not stepped 1 ms at a time
    expect(p.of(p.e.threads[1].tid, 'WaitForSingleObject').filter((c) => c.r === 'block').length).toBeLessThan(5);
  });

  it('waiting on a thread handle completes when that thread exits', () => {
    const p = new Prog();
    const code = p.slot(), r = p.slot();
    const t1 = p.e.start_thread(p.fn((x) => x.call('Sleep', 20).movi(0, 7).ret4()), 0);
    const t2 = p.e.start_thread(p.fn((x) => x.call('WaitForSingleObject', t1.handle, INF).st(r)
      .call('GetExitCodeThread', t1.handle, code).ret4()), 0);
    expect(p.e.run()).toBe('no-threads');
    expect(p.e.r32(r)).toBe(0);
    expect(p.e.r32(code)).toBe(7);
    expect(t1.exit_code).toBe(7);
    expect(p.of(t2.tid, 'WaitForSingleObject')[0].r).toBe('block');
  });
});

// ---------------------------------------------------------------- WaitForMultipleObjects
describe('WaitForMultipleObjects', () => {
  it('wait-any returns WAIT_OBJECT_0+index of the first signaled and consumes only that auto event', () => {
    const p = new Prog();
    const a = p.event(false, false), b = p.event(false, true), c = p.event(false, true);
    const arr = p.alloc(12);
    [a, b, c].forEach((h, i) => p.e.w32(arr + 4 * i, h));
    const r = p.slot();
    p.e.start_thread(p.fn((x) => x.call('WaitForMultipleObjects', 3, arr, 0, INF).st(r).ret4()), 0);
    expect(p.e.run()).toBe('no-threads');
    expect(p.e.r32(r)).toBe(1);
    expect([p.ev(a).signaled, p.ev(b).signaled, p.ev(c).signaled]).toEqual([false, false, true]);
  });

  it('wait-all blocks until all are signaled (consuming none meanwhile), then consumes all', () => {
    const p = new Prog();
    const a = p.event(false, true), b = p.event(false, false);
    const arr = p.alloc(8);
    p.e.w32(arr, a); p.e.w32(arr + 4, b);
    const r = p.slot();
    const w = p.e.start_thread(p.fn((x) => x.call('WaitForMultipleObjects', 2, arr, 1, INF).st(r).ret4()), 0);
    expect(p.e.run()).toBe('idle');
    expect(w.state).toBe('blocked');
    expect(p.ev(a).signaled).toBe(true); // not consumed by the failed all-check
    p.e.start_thread(p.fn((x) => x.call('SetEvent', b).ret4()), 0);
    expect(p.e.run()).toBe('no-threads');
    expect(p.e.r32(r)).toBe(0);
    expect([p.ev(a).signaled, p.ev(b).signaled]).toEqual([false, false]);
  });

  it('timeout 0 with nothing signaled returns WAIT_TIMEOUT', () => {
    const p = new Prog();
    const arr = p.alloc(8);
    p.e.w32(arr, p.event(false, false)); p.e.w32(arr + 4, p.event(true, false));
    const r1 = p.slot(), r2 = p.slot();
    p.e.start_thread(p.fn((x) => x.call('WaitForMultipleObjects', 2, arr, 0, 0).st(r1)
      .call('WaitForMultipleObjects', 2, arr, 1, 0).st(r2).ret4()), 0);
    expect(p.e.run()).toBe('no-threads');
    expect([p.e.r32(r1), p.e.r32(r2)]).toEqual([0x102, 0x102]);
  });
});

// ---------------------------------------------------------------- critical sections
describe('critical sections', () => {
  it('contention across green threads: B blocks in Enter until A leaves', () => {
    const p = new Prog();
    const cs = p.alloc(24);
    const ev = p.event(false, false);
    p.k('InitializeCriticalSection', cs);
    const mark = p.slot();
    const A = p.e.start_thread(p.fn((x) => x.call('EnterCriticalSection', cs).call('WaitForSingleObject', ev, INF)
      .call('LeaveCriticalSection', cs).ret4()), 0);
    const B = p.e.start_thread(p.fn((x) => x.call('EnterCriticalSection', cs).call('GetCurrentThreadId').st(mark)
      .call('LeaveCriticalSection', cs).ret4()), 0);
    const C = p.e.start_thread(p.fn((x) => x.call('Sleep', 10).call('SetEvent', ev).ret4()), 0);
    expect(p.e.run()).toBe('no-threads');
    expect(p.e.r32(mark)).toBe(B.tid);
    const aEnter = p.idx((c) => c.tid === A.tid && c.name === 'EnterCriticalSection' && c.r === 0);
    const bBlock = p.idx((c) => c.tid === B.tid && c.name === 'EnterCriticalSection' && c.r === 'block');
    const set = p.idx((c) => c.tid === C.tid && c.name === 'SetEvent');
    const aLeave = p.idx((c) => c.tid === A.tid && c.name === 'LeaveCriticalSection');
    const bEnter = p.idx((c) => c.tid === B.tid && c.name === 'EnterCriticalSection' && c.r === 0);
    expect(aEnter).toBeGreaterThanOrEqual(0);
    expect(aEnter).toBeLessThan(bBlock);
    expect(bBlock).toBeLessThan(set);
    expect(set).toBeLessThan(aLeave);
    expect(aLeave).toBeLessThan(bEnter);
    expect(p.e.crit.get(cs)).toEqual([0, 0]);
  });

  it('is recursive: enter twice, leave once is still owned', () => {
    const p = new Prog();
    const cs = p.alloc(24);
    const enter2leave1 = p.fn((x) => x.call('EnterCriticalSection', cs).call('EnterCriticalSection', cs)
      .call('LeaveCriticalSection', cs).ret());
    const leave1 = p.fn((x) => x.call('LeaveCriticalSection', cs).ret());
    p.e.call(enter2leave1);
    expect(p.e.crit.get(cs)).toEqual([p.e.main.tid, 1]);
    const mark = p.slot();
    const B = p.e.start_thread(p.fn((x) => x.call('EnterCriticalSection', cs).movi(0, 0x5a).st(mark).ret4()), 0);
    expect(p.e.run()).toBe('idle');
    expect(B.state).toBe('blocked');
    expect(p.e.r32(mark)).toBe(SENT);
    // a non-owner's Leave is ignored
    const C = p.e.start_thread(p.fn((x) => x.call('LeaveCriticalSection', cs).ret4()), 0);
    expect(p.e.run()).toBe('idle');
    expect(C.state).toBe('dead');
    expect(p.e.crit.get(cs)).toEqual([p.e.main.tid, 1]);
    p.e.call(leave1);
    expect(p.e.run()).toBe('no-threads');
    expect(p.e.r32(mark)).toBe(0x5a);
    expect(p.e.crit.get(cs)).toEqual([B.tid, 1]);
  });
});

// ---------------------------------------------------------------- messages
describe('GetMessageA / PostMessageA', () => {
  it('blocks on an empty queue, wakes on PostMessageA from another thread, fills MSG; WM_QUIT returns 0', () => {
    const p = new Prog();
    const hw = p.slot(), r1 = p.slot(), t1 = p.slot(), r2 = p.slot(), ps = p.slot();
    const msg1 = p.alloc(28), msg2 = p.alloc(28);
    const R = p.e.start_thread(p.fn((x) => x.call('CreateWindowExA', 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0).st(hw)
      .call('GetMessageA', msg1, 0, 0, 0).st(r1).call('GetTickCount').st(t1)
      .call('PostQuitMessage', 3).call('GetMessageA', msg2, 0, 0, 0).st(r2).ret4()), 0);
    const S = p.e.start_thread(p.fn((x) => x.call('PostMessageA', { m: hw }, 0x401, 0x11, 0x22).st(ps).ret4()), 0);
    expect(p.e.run()).toBe('no-threads');
    const hwnd = p.e.r32(hw);
    expect(p.e.windows.get(hwnd)?.tid).toBe(R.tid);
    expect(p.e.r32(ps)).toBe(1);
    expect(p.e.r32(r1)).toBe(1);
    const m1 = [0, 4, 8, 12, 16, 20, 24].map((o) => p.e.r32(msg1 + o));
    expect(m1).toEqual([hwnd, 0x401, 0x11, 0x22, p.e.r32(t1), 0, 0]);
    expect(p.e.r32(t1)).toBeGreaterThan(1000);
    expect(p.e.r32(r2)).toBe(0);
    expect([0, 4, 8].map((o) => p.e.r32(msg2 + o))).toEqual([0, 0x12, 3]);
    const blk = p.idx((c) => c.tid === R.tid && c.name === 'GetMessageA' && c.r === 'block');
    const post = p.idx((c) => c.tid === S.tid && c.name === 'PostMessageA');
    const got = p.idx((c) => c.tid === R.tid && c.name === 'GetMessageA' && c.r === 1);
    expect(blk).toBeGreaterThanOrEqual(0);
    expect(blk).toBeLessThan(post);
    expect(post).toBeLessThan(got);
  });

  it('PostMessageA to a pre-populated window queues on the owning thread; unknown hwnd returns 0', () => {
    const p = new Prog();
    const r = p.slot(), msg = p.alloc(28);
    const R = p.e.start_thread(p.fn((x) => x.call('GetMessageA', msg, 0, 0, 0).st(r).ret4()), 0);
    p.e.windows.set(0x5000, { proc: 0, tid: R.tid, longs: new Map() });
    expect(p.e.run()).toBe('idle');
    expect(p.k('PostMessageA', 0x5004, 1, 2, 3)).toBe(0);
    expect(p.k('PostMessageA', 0x5000, 0x400, 5, 6)).toBe(1);
    expect(R.msgq).toEqual([[0x5000, 0x400, 5, 6]]);
    expect(p.e.run()).toBe('no-threads');
    expect(p.e.r32(r)).toBe(1);
    expect([0, 4, 8, 12].map((o) => p.e.r32(msg + o))).toEqual([0x5000, 0x400, 5, 6]);
  });
});

// ---------------------------------------------------------------- TLS
describe('TLS', () => {
  it('TlsAlloc indices increase', () => {
    const p = new Prog();
    expect([p.k('TlsAlloc'), p.k('TlsAlloc'), p.k('TlsAlloc')]).toEqual([0, 1, 2]);
  });

  it('values are per thread, mirrored at TEB+0x800+4*i; TlsGetValue clears last error', () => {
    const p = new Prog();
    p.k('TlsAlloc');
    const i = p.k('TlsAlloc'); // 1
    const g1 = p.slot(), g2 = p.slot(), le = p.slot();
    const T1 = p.e.start_thread(p.fn((x) => x.call('TlsSetValue', i, 0xaaaa).call('Sleep', 10)
      .call('SetLastError', 5).call('TlsGetValue', i).st(g1).call('GetLastError').st(le).ret4()), 0);
    const T2 = p.e.start_thread(p.fn((x) => x.call('TlsSetValue', i, 0xbbbb).call('Sleep', 10)
      .call('TlsGetValue', i).st(g2).ret4()), 0);
    expect(p.e.run()).toBe('no-threads');
    // both set before either read (interleaved)
    const lastSet = Math.max(...[T1, T2].map((t) => p.idx((c) => c.tid === t.tid && c.name === 'TlsSetValue')));
    const firstGet = Math.min(...[T1, T2].map((t) => p.idx((c) => c.tid === t.tid && c.name === 'TlsGetValue')));
    expect(lastSet).toBeLessThan(firstGet);
    expect([p.e.r32(g1), p.e.r32(g2)]).toEqual([0xaaaa, 0xbbbb]);
    expect(p.e.r32(T1.teb + 0x800 + 4 * i)).toBe(0xaaaa);
    expect(p.e.r32(T2.teb + 0x800 + 4 * i)).toBe(0xbbbb);
    expect(p.e.r32(T1.teb + 0x2c)).toBe(T1.teb + 0x800); // TEB TLS-array pointer
    expect(p.e.r32(le)).toBe(0);
    expect(p.e.last_error).toBe(0);
  });

  it('an unset index reads 0 on a thread that never set it', () => {
    const p = new Prog();
    const i = p.k('TlsAlloc');
    p.e.cur = p.e.main;
    p.k('TlsSetValue', i, 9);
    const g = p.slot();
    p.e.start_thread(p.fn((x) => x.call('TlsGetValue', i).st(g).ret4()), 0);
    expect(p.e.run()).toBe('no-threads');
    expect(p.e.r32(g)).toBe(0);
  });
});

// ---------------------------------------------------------------- heap
describe('heap', () => {
  const H = 0x00e10000;
  it('HeapAlloc returns 16-aligned zeroed memory', () => {
    const p = new Prog();
    for (const n of [1, 10, 16, 17, 100]) {
      const a = p.k('HeapAlloc', H, 0, n);
      expect(a % 16).toBe(0);
      expect(Array.from(p.e.rd(a, Math.ceil(n / 16) * 16)).every((b) => b === 0)).toBe(true);
    }
  });

  it('HeapFree then same-size alloc reuses the address (LIFO), re-zeroed', () => {
    const p = new Prog();
    const a = p.k('HeapAlloc', H, 0, 24), b = p.k('HeapAlloc', H, 0, 24);
    expect(b).not.toBe(a);
    p.e.wr(a, [1, 2, 3, 4]);
    expect(p.k('HeapFree', H, 0, a)).toBe(1);
    expect(p.k('HeapFree', H, 0, b)).toBe(1);
    expect(p.k('HeapAlloc', H, 0, 20)).toBe(b); // same 32-byte class, last freed first
    expect(p.k('HeapAlloc', H, 0, 32)).toBe(a);
    expect(Array.from(p.e.rd(a, 4))).toEqual([0, 0, 0, 0]);
    const c = p.k('HeapAlloc', H, 0, 24);
    expect(c).not.toBe(a);
    expect(c).not.toBe(b);
  });

  it('HeapReAlloc: same class keeps the pointer; growing copies and frees the old block', () => {
    const p = new Prog();
    const a = p.k('HeapAlloc', H, 0, 20); // 32-byte class
    const pat = Array.from({ length: 32 }, (_, i) => i + 1);
    p.e.wr(a, pat);
    expect(p.k('HeapReAlloc', H, 0, a, 30)).toBe(a);
    expect(p.k('HeapReAlloc', H, 0, a, 4)).toBe(a); // shrink
    const b = p.k('HeapReAlloc', H, 0, a, 100);
    expect(b).not.toBe(a);
    expect(b % 16).toBe(0);
    expect(Array.from(p.e.rd(b, 32))).toEqual(pat);
    expect(p.e.heap_sizes.has(a)).toBe(false);
    expect(p.k('HeapAlloc', H, 0, 32)).toBe(a); // old block is on the free list
  });

  it('HeapReAlloc of null allocates; of an unknown pointer returns 0', () => {
    const p = new Prog();
    const a = p.k('HeapReAlloc', H, 0, 0, 8);
    expect(a).not.toBe(0);
    expect(p.e.heap_sizes.get(a)).toBe(16);
    expect(p.k('HeapReAlloc', H, 0, 0x00450000, 8)).toBe(0);
    expect(p.k('HeapReAlloc', H, 0, a + 16, 8)).toBe(0);
  });
});

// ---------------------------------------------------------------- files
describe('files on MemFS', () => {
  const GR = 0x80000000, GW = 0x40000000;
  const bytes = (s: string) => Uint8Array.from(s, (c) => c.charCodeAt(0));
  const str = (b: Uint8Array | undefined) => (b ? String.fromCharCode(...b) : undefined);
  function setup() {
    const fs = new MemFS({ 'DTALK_HB.DIC': bytes('0123456789') });
    const p = new Prog({ fs });
    const buf = p.alloc(64), cnt = p.alloc(4);
    const open = (name: string, acc: number, disp: number) => p.k('CreateFileA', p.cstr(name), acc, 0, 0, disp, 0, 0);
    const read = (h: number, n: number) => {
      p.e.w32(cnt, SENT);
      expect(p.k('ReadFile', h, buf, n, cnt, 0)).toBe(1);
      return str(p.e.rd(buf, p.e.r32(cnt)));
    };
    const write = (h: number, s: string) => {
      p.e.wr(buf, bytes(s));
      p.e.w32(cnt, SENT);
      expect(p.k('WriteFile', h, buf, s.length, cnt, 0)).toBe(1);
      expect(p.e.r32(cnt)).toBe(s.length);
    };
    const seek = (h: number, lo: number, how: number) => p.k('SetFilePointer', h, lo, 0, how);
    return { p, open, read, write, seek };
  }

  it('reads a root file case-insensitively with directories stripped', () => {
    const { p, open, read } = setup();
    const h = open('C:\\Program Files\\DECtalk/dict\\dtalk_hb.dic', GR, 3);
    expect(h).not.toBe(0xffffffff);
    expect(p.e.handles.get(h)).toMatchObject({ kind: 'file', path: 'root/DTALK_HB.DIC' });
    expect(read(h, 4)).toBe('0123');
    expect(read(h, 4)).toBe('4567');
    expect(read(h, 10)).toBe('89'); // short read at EOF
    expect(read(h, 10)).toBe('');
  });

  it('missing file returns INVALID_HANDLE_VALUE and last error 2', () => {
    const { p, open } = setup();
    p.e.last_error = 0;
    expect(open('C:\\x\\nope.bin', GR, 3)).toBe(0xffffffff);
    expect(p.e.last_error).toBe(2);
  });

  it('write mode: CREATE_ALWAYS truncates, OPEN_ALWAYS keeps contents; files_written; fs.written', () => {
    const { p, open, write, seek, read } = setup();
    let h = open('C:\\out\\Log.txt', GW, 2);
    write(h, 'hello');
    expect(str(p.e.fs.written('Log.txt'))).toBe('hello');
    p.k('CloseHandle', h);
    h = open('Log.txt', GW, 4); // OPEN_ALWAYS on an existing file
    expect(str(p.e.fs.written('Log.txt'))).toBe('hello');
    expect(seek(h, 0, 2)).toBe(5);
    write(h, '!');
    expect(str(p.e.fs.written('Log.txt'))).toBe('hello!');
    expect(p.e.files_written.get('out/Log.txt')).toBe(6);
    // the written file is now readable by name (out dir), case-insensitively
    const hr = open('LOG.TXT', GR, 3);
    expect(p.e.handles.get(hr)).toMatchObject({ path: 'out/Log.txt' });
    expect(read(hr, 64)).toBe('hello!');
    h = open('Log.txt', GW, 2); // CREATE_ALWAYS truncates
    expect(p.e.fs.written('Log.txt')!.length).toBe(0);
    write(h, 'ab');
    expect(str(p.e.fs.written('Log.txt'))).toBe('ab');
    expect(p.e.files_written.get('out/Log.txt')).toBe(8); // cumulative bytes written
  });

  it('SetFilePointer BEGIN/CURRENT/END incl. negative offsets and the clamp at 0', () => {
    const { p, open, read, seek } = setup();
    const h = open('dtalk_hb.dic', GR, 3);
    expect(seek(h, 2, 0)).toBe(2);
    expect(seek(h, 3, 1)).toBe(5);
    expect(read(h, 1)).toBe('5');
    expect(seek(h, 0xfffffffe, 1)).toBe(4); // CURRENT -2
    expect(seek(h, 0xffffffff, 2)).toBe(9); // END -1
    expect(read(h, 5)).toBe('9');
    expect(seek(h, 0xfffffff0, 0)).toBe(0); // BEGIN -16 clamps
    expect(seek(h, 0xffffff00, 1)).toBe(0); // CURRENT far negative clamps
    expect(seek(h, 0xffffff00, 2)).toBe(0);
    expect(read(h, 2)).toBe('01');
    // lpDistanceToMoveHigh is read and written back
    const phi = p.alloc(4);
    p.e.w32(phi, 0);
    expect(p.k('SetFilePointer', h, 7, phi, 0)).toBe(7);
    expect(p.e.r32(phi)).toBe(0);
  });

  it('write past EOF zero-fills the gap', () => {
    const { p, open, write, seek } = setup();
    const h = open('gap.bin', GW, 2);
    write(h, 'abc');
    expect(seek(h, 8, 0)).toBe(8);
    write(h, 'Z');
    expect(Array.from(p.e.fs.written('gap.bin')!)).toEqual([0x61, 0x62, 0x63, 0, 0, 0, 0, 0, 0x5a]);
    expect(p.e.files_written.get('out/gap.bin')).toBe(4);
  });
});

// ---------------------------------------------------------------- registry
describe('registry', () => {
  function setup() {
    const p = new Prog();
    p.e.registry['0x80000002\\software\\dectalk software\\dectalk\\5.00\\hb'] = { maindict: 'dtalk_hb.dic' };
    const out = p.alloc(4), ptype = p.alloc(4), data = p.alloc(64), pcb = p.alloc(4);
    return { p, out, ptype, data, pcb };
  }
  it('RegOpenKeyExA (case-insensitive) + RegQueryValueExA returns REG_SZ with its length', () => {
    const { p, out, ptype, data, pcb } = setup();
    expect(p.k('RegOpenKeyExA', 0x80000002, p.cstr('Software\\DECtalk Software\\DECtalk\\5.00\\HB'), 0, 0x20019, out)).toBe(0);
    const hk = p.e.r32(out);
    expect(p.e.handles.get(hk)?.kind).toBe('key');
    p.e.w32(pcb, 64);
    expect(p.k('RegQueryValueExA', hk, p.cstr('MainDict'), 0, ptype, data, pcb)).toBe(0);
    expect(p.e.r32(ptype)).toBe(1);
    expect(p.e.r32(pcb)).toBe(13);
    expect(String.fromCharCode(...p.e.rd(data, 13))).toBe('dtalk_hb.dic\0');
  });

  it('buffer too small returns ERROR_MORE_DATA (234) and reports the needed size; null data is a size query', () => {
    const { p, out, ptype, data, pcb } = setup();
    p.k('RegOpenKeyExA', 0x80000002, p.cstr('software\\dectalk software\\dectalk\\5.00\\hb'), 0, 0, out);
    const hk = p.e.r32(out);
    p.e.wr(data, [0x77, 0x77]);
    p.e.w32(pcb, 5);
    expect(p.k('RegQueryValueExA', hk, p.cstr('maindict'), 0, ptype, data, pcb)).toBe(234);
    expect(p.e.r32(pcb)).toBe(13);
    expect(Array.from(p.e.rd(data, 2))).toEqual([0x77, 0x77]); // untouched
    p.e.w32(pcb, 0);
    expect(p.k('RegQueryValueExA', hk, p.cstr('MAINDICT'), 0, 0, 0, pcb)).toBe(0);
    expect(p.e.r32(pcb)).toBe(13);
    expect(p.k('RegQueryValueExA', hk, p.cstr('Other'), 0, ptype, data, pcb)).toBe(2);
  });

  it('HKCU path not found returns 2 and writes no handle', () => {
    const { p, out } = setup();
    p.e.w32(out, SENT);
    expect(p.k('RegOpenKeyExA', 0x80000001, p.cstr('Software\\DECtalk Software\\DECtalk\\5.00\\HB'), 0, 0, out)).toBe(2);
    expect(p.e.r32(out)).toBe(SENT);
  });
});

// ---------------------------------------------------------------- idle detection
describe('idle detection', () => {
  it('all threads in infinite waits => idle', () => {
    const p = new Prog();
    const a = p.event(false, false), b = p.event(true, false);
    const t1 = p.e.start_thread(p.fn((x) => x.call('WaitForSingleObject', a, INF).ret4()), 0);
    const t2 = p.e.start_thread(p.fn((x) => x.call('WaitForSingleObject', b, INF).ret4()), 0);
    const before = p.e.now_ms;
    expect(p.e.run()).toBe('idle');
    expect([t1.state, t2.state]).toEqual(['blocked', 'blocked']);
    expect(p.e.now_ms - before).toBeLessThan(20); // no clock skipping for infinite waits
  });

  it('a timed wait (Sleep(50)) is not idle: the clock advances and it completes', () => {
    const p = new Prog();
    const a = p.event(false, false);
    const done = p.slot(), t0 = p.slot(), t1 = p.slot();
    const W = p.e.start_thread(p.fn((x) => x.call('WaitForSingleObject', a, INF).ret4()), 0);
    const S = p.e.start_thread(p.fn((x) => x.call('GetTickCount').st(t0).call('Sleep', 50).call('GetTickCount').st(t1)
      .movi(0, 1).st(done).ret4()), 0);
    expect(p.e.run()).toBe('idle');
    expect(p.e.r32(done)).toBe(1);
    expect(S.state).toBe('dead');
    expect(W.state).toBe('blocked');
    const dt = p.e.r32(t1) - p.e.r32(t0);
    expect(dt).toBeGreaterThanOrEqual(50);
    expect(dt).toBeLessThan(55);
    // reached by skipping to the deadline, not by 50 one-ms re-check slices
    expect(p.of(S.tid, 'Sleep').filter((c) => c.r === 'block').length).toBeLessThan(5);
  });

  it('no live threads => no-threads', () => {
    const p = new Prog();
    expect(p.e.run()).toBe('no-threads'); // main is in host state
    p.e.start_thread(p.fn((x) => x.ret4()), 0);
    expect(p.e.run()).toBe('no-threads');
    expect(p.e.threads[1].state).toBe('dead');
  });
});

// ---------------------------------------------------------------- unknown imports
describe('unknown imports', () => {
  it('an import with no handler throws naming the import', () => {
    const p = new Prog();
    const s = p.e._mkstub('WINMM.dll', 'mmioOpenA');
    p.e.start_thread(p.fn((x) => x.callAddr(s, 0, 0, 0).ret4()), 0);
    expect(() => p.e.run()).toThrow(/mmioOpenA/);
    expect(p.e.fault).toMatch(/WINMM\.dll!mmioOpenA/);
  });

  it('a STUB_RETURNS_0 import returns 0 and pops its stdcall args', () => {
    const p = new Prog();
    expect(STUB_RETURNS_0.ShowWindow).toBe(2);
    const r = p.slot(), esp0 = p.slot(), esp1 = p.slot();
    const fn = p.fn((x) => x.str(ESP, esp0).call('ShowWindow', 0x1234, 5).st(r).str(ESP, esp1).ret());
    p.e.call(fn);
    expect(p.e.r32(r)).toBe(0);
    expect(p.e.r32(esp1)).toBe(p.e.r32(esp0));
    expect(p.calls.find((c) => c.name === 'ShowWindow')).toMatchObject({ args: [0x1234, 5], r: 0 });
  });
});

// ---------------------------------------------------------------- per-thread CPU/FPU context
describe('per-thread CPU/FPU context', () => {
  it('a new thread starts with fcw 0x027F and an empty x87 stack even if the creator changed fcw', () => {
    const p = new Prog();
    const cw = p.alloc(2, [0x7f, 0x03]); // 0x037F
    const one = p.f64(1);
    const cwOut = p.slot(), swOut = p.slot();
    const child = p.fn((x) => x.fnstcw(cwOut).raw(0xdf, 0xe0).st(swOut).ret4()); // fnstsw ax
    const creator = p.fn((x) => x.fldcw(cw).fld64(one).call('CreateThread', 0, 0, child, 0, 0, 0).ret());
    p.e.call(creator);
    const t = p.e.threads[1];
    expect(t.ctx!.fcw).toBe(0x027f);
    expect(t.ctx!.fempty).toBe(0xff);
    expect(t.ctx!.ftop).toBe(0);
    expect(p.e.main.ctx!.fcw).toBe(0x037f);
    expect(p.e.main.ctx!.fempty).not.toBe(0xff);
    expect(p.e.run()).toBe('no-threads');
    expect(p.e.r32(cwOut) & 0xffff).toBe(0x027f);
    expect((p.e.r32(swOut) >> 11) & 7).toBe(0); // TOP = 0
  });

  it('context switches preserve each thread\'s GPRs and fcw/fpr', () => {
    const p = new Prog();
    const regs = [EBX, ECX, EDX, ESI, EDI, EBP];
    const mk = (base: number, cwv: number, v: number) => {
      const cw = p.alloc(2, [cwv & 0xff, cwv >> 8]);
      const val = p.f64(v);
      const out = { regs: regs.map(() => p.slot()), cw: p.slot(), f: p.alloc(8) };
      const fn = p.fn((x) => {
        regs.forEach((r, i) => x.movi(r, base + i));
        x.fldcw(cw).fld64(val).call('Sleep', 10);
        regs.forEach((r, i) => x.str(r, out.regs[i]));
        x.fnstcw(out.cw).fstp64(out.f).ret4();
      });
      return { fn, out };
    };
    const A = mk(0x11110000, 0x0f7f, 1.5), B = mk(0x22220000, 0x007f, -2.25);
    const TA = p.e.start_thread(A.fn, 0), TB = p.e.start_thread(B.fn, 0);
    expect(p.e.run()).toBe('no-threads');
    // both slept before either woke
    const sleeps = p.calls.filter((c) => c.name === 'Sleep');
    expect(sleeps.slice(0, 2).map((c) => [c.tid, c.r])).toEqual([[TA.tid, 'block'], [TB.tid, 'block']]);
    for (const [X, base, cwv, v] of [[A, 0x11110000, 0x0f7f, 1.5], [B, 0x22220000, 0x007f, -2.25]] as const) {
      expect(X.out.regs.map((a) => p.e.r32(a))).toEqual(regs.map((_, i) => base + i));
      expect(p.e.r32(X.out.cw) & 0xffff).toBe(cwv);
      expect(p.rf64(X.out.f)).toBe(v);
    }
  });
});

// ---------------------------------------------------------------- _ctype
describe('_ctype', () => {
  // spike/win32.py _ctype over 0..255, computed with CPython's str methods
  const SPIKE = [
    0x20, 0x20, 0x20, 0x20, 0x20, 0x20, 0x20, 0x20, 0x20, 0x68, 0x28, 0x28, 0x28, 0x28, 0x20, 0x20,
    0x20, 0x20, 0x20, 0x20, 0x20, 0x20, 0x20, 0x20, 0x20, 0x20, 0x20, 0x20, 0x20, 0x20, 0x20, 0x20,
    0x48, 0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x10,
    0x84, 0x84, 0x84, 0x84, 0x84, 0x84, 0x84, 0x84, 0x84, 0x84, 0x10, 0x10, 0x10, 0x10, 0x10, 0x10,
    0x10, 0x181, 0x181, 0x181, 0x181, 0x181, 0x181, 0x101, 0x101, 0x101, 0x101, 0x101, 0x101, 0x101, 0x101, 0x101,
    0x101, 0x101, 0x101, 0x101, 0x101, 0x101, 0x101, 0x101, 0x101, 0x101, 0x101, 0x10, 0x10, 0x10, 0x10, 0x10,
    0x10, 0x182, 0x182, 0x182, 0x182, 0x182, 0x182, 0x102, 0x102, 0x102, 0x102, 0x102, 0x102, 0x102, 0x102, 0x102,
    0x102, 0x102, 0x102, 0x102, 0x102, 0x102, 0x102, 0x102, 0x102, 0x102, 0x102, 0x10, 0x10, 0x10, 0x10, 0x20,
    0x0, 0x0, 0x0, 0x0, 0x0, 0x0, 0x0, 0x0, 0x0, 0x0, 0x0, 0x0, 0x0, 0x0, 0x0, 0x0,
    0x0, 0x0, 0x0, 0x0, 0x0, 0x0, 0x0, 0x0, 0x0, 0x0, 0x0, 0x0, 0x0, 0x0, 0x0, 0x0,
    0x0, 0x0, 0x0, 0x0, 0x0, 0x0, 0x0, 0x0, 0x0, 0x0, 0x102, 0x0, 0x0, 0x0, 0x0, 0x0,
    0x0, 0x0, 0x0, 0x0, 0x0, 0x102, 0x0, 0x0, 0x0, 0x0, 0x102, 0x0, 0x0, 0x0, 0x0, 0x0,
    0x101, 0x101, 0x101, 0x101, 0x101, 0x101, 0x101, 0x101, 0x101, 0x101, 0x101, 0x101, 0x101, 0x101, 0x101, 0x101,
    0x101, 0x101, 0x101, 0x101, 0x101, 0x101, 0x101, 0x0, 0x101, 0x101, 0x101, 0x101, 0x101, 0x101, 0x101, 0x102,
    0x102, 0x102, 0x102, 0x102, 0x102, 0x102, 0x102, 0x102, 0x102, 0x102, 0x102, 0x102, 0x102, 0x102, 0x102, 0x102,
    0x102, 0x102, 0x102, 0x102, 0x102, 0x102, 0x102, 0x0, 0x102, 0x102, 0x102, 0x102, 0x102, 0x102, 0x102, 0x102,
  ];
  it('matches the spike table for 0..255 exactly', () => {
    expect(SPIKE.length).toBe(256);
    expect(Array.from({ length: 256 }, (_, c) => _ctype(c))).toEqual(SPIKE);
  });
  it('GetStringTypeA writes the same table', () => {
    const p = new Prog();
    const src = p.alloc(256, Array.from({ length: 256 }, (_, i) => i));
    const out = p.alloc(512);
    expect(p.k('GetStringTypeA', 0, 1, src, 256, out)).toBe(1);
    expect(Array.from({ length: 256 }, (_, i) => p.e.r16(out + 2 * i))).toEqual(SPIKE);
  });
});
