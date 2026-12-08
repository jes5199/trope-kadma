// Emulator core: guest memory helpers, heap, handles, PE loading, import stubs,
// cooperative green threads + scheduler, wait primitives, host->guest calls.
// A faithful port of spike/dtemu.py's Emu (minus Unicorn): the same field and
// method names (snake_case where the HLE layer uses them, so kernel.ts/user.ts
// read like spike/win32.py), the same addresses and the same scheduling
// decisions, so the import-call sequence matches the oracle call for call.
//
// Threads are cooperative. A blocking import throws Block: EIP stays on the
// stub, the slice ends, and the stub re-executes (re-checks) when the thread is
// next scheduled. Every thread has its own CPU context: GPRs, EIP, EFLAGS, FS
// base (its TEB) and the x87 state fpr/ftop/fempty/fsw/fcw (tt-39r). A new
// thread starts with the Windows default FPU state, CW 0x027F (tt-yw9).
//
// The virtual clock is injectable (Clock). The default, SpikeClock, is the
// spike's: 1000 ms at start, +1 ms per scheduler slice, and a jump to the
// earliest deadline when every thread is in a timed wait. GetTickCount /
// timeGetTime / GetMessage's time field read it; GetLocalTime reads
// clock.localTime(). Nothing reads the host clock, so runs are deterministic.

import { Cpu, CpuFault, Memory, EAX, ECX, EDX, EBX, ESP, EBP, ESI, EDI } from '../x86';
import { loadPE, parsePE, mappedSize, type LoadedModule } from './pe';
import * as L from './layout';
import { MemFS } from './kernel';
import { install } from './hle';

export const WAIT_OBJECT_0 = 0, WAIT_TIMEOUT = 0x102, INFINITE = 0xffffffff;

const hex = (v: number) => '0x' + (v >>> 0).toString(16);

/** Thrown by a handler: the thread must wait; its stub re-executes later. */
export class Block extends Error {
  constructor() {
    super('block');
    this.name = 'Block';
  }
}

/** A handler's "jump" action (guest_call_from_stub): the stack is already rewritten. */
export interface Jump { jump: number }
export type HandlerResult = number | boolean | void | Jump;
export type HandlerFn = (...args: number[]) => HandlerResult;
export interface Handler { nargs: number; fn: HandlerFn }

/** Injectable virtual clock. */
export interface Clock {
  /** Current virtual time in ms (GetTickCount, timeGetTime, MSG.time, wait deadlines). */
  now(): number;
  /** Called once per scheduler slice. */
  slice(): void;
  /** Every thread is in a timed wait: advance to the earliest deadline. */
  skipTo(ms: number): void;
  /** SYSTEMTIME fields for GetLocalTime: year, month, dayOfWeek, day, hour, minute, second, ms. */
  localTime(): number[];
}

/** The spike's clock (spike/dtemu.py now_ms, spike/win32.py GetLocalTime). */
export class SpikeClock implements Clock {
  constructor(public now_ms = 1000, readonly local = [2012, 11, 1, 19, 12, 0, 0, 0]) {}
  now() { return this.now_ms; }
  slice() { this.now_ms += 1; }
  skipTo(ms: number) { this.now_ms = Math.max(this.now_ms, ms); }
  localTime() { return this.local; }
}

/** Saved CPU state of a green thread. */
export interface CpuContext {
  r: Uint32Array;
  eip: number;
  flags: number;
  fsBase: number;
  fpr: Float64Array;
  ftop: number;
  fempty: number;
  fsw: number;
  fcw: number;
}

export const FPU_CW_DEFAULT = 0x027f;

export type ThreadState = 'ready' | 'blocked' | 'dead' | 'host';
export type Msg = [hwnd: number, msg: number, wp: number, lp: number];

export class Thread {
  ctx: CpuContext | null = null;
  state: ThreadState = 'ready';
  /** [stub eip, deadline ms or null] of a re-executed wait */
  pending: [number, number | null] | null = null;
  msgq: Msg[] = [];
  tls = new Map<number, number>();
  handle = 0;
  exit_code = 0x103;
  /** continuation callbacks of guest calls made from a stub */
  conts: { cb: (eax: number) => HandlerResult; nargs: number }[] = [];
  /** start routine (the CRT's real one for _beginthreadex) */
  start = 0;
  constructor(readonly tid: number, readonly stack_top: number, readonly teb: number) {}
}

/** Kernel object behind a handle. */
export type Obj =
  | { kind: 'event'; manual: boolean; signaled: boolean; name: string | null }
  | { kind: 'thread'; t: Thread }
  | { kind: 'file'; f: import('./kernel').OpenFile | null; path: string }
  | { kind: 'mapping'; data: Uint8Array; size: number }
  | { kind: 'key'; path: string }
  | { kind: 'waveout'; cb: number; inst: number; fl: number; written: number };

export type ImportResult = number | 'block' | ['jump', number];

export interface EmuOptions {
  clock?: Clock;
  /** Trace sink (the spike's trace.log lines). Off by default. */
  log?: (s: string) => void;
  /** Called for every import-handler invocation, after it returns or blocks. */
  onImport?: (tid: number, name: string, args: number[], result: ImportResult) => void;
  /** Extra backing bytes beyond the fixed layout (e.g. for LoadLibrary of a second DLL). */
  extraMemory?: number;
  fs?: MemFS;
  /** Instructions per slice before a forced switch (spike: 2,000,000). */
  sliceInsns?: number;
}

/** Imports that the spike's trace.log does not log (spike/dtemu.py _on_stub). */
const QUIET = new Set([
  'EnterCriticalSection', 'LeaveCriticalSection', 'TlsGetValue', 'InterlockedIncrement',
  'InterlockedDecrement', 'GetCurrentThreadId', 'InterlockedExchange', 'TlsSetValue',
  'GetLastError', 'SetLastError', 'HeapAlloc', 'HeapFree', 'GetTickCount', 'timeGetTime',
]);

export class Emu {
  readonly mem: Memory;
  readonly cpu: Cpu;
  readonly clock: Clock;
  readonly fs: MemFS;
  sliceInsns: number;
  logSink?: (s: string) => void;
  onImport?: EmuOptions['onImport'];

  counts = new Map<string, number>();
  import_set = new Set<string>();
  heap_ptr = L.HEAP_BASE + 0x10000;
  heap_free = new Map<number, number[]>(); // size -> [addr]
  heap_sizes = new Map<number, number>();
  va_ptr = L.VA_BASE;
  stubs = new Map<number, string>(); // addr -> "DLL!fn"
  stub_by_name = new Map<string, number>();
  stub_ptr = L.STUB_BASE;
  handlers = new Map<string, Handler>();
  modules = new Map<number, LoadedModule>();
  handles = new Map<number, Obj>();
  next_handle = 0x100;
  threads: Thread[] = [];
  cur!: Thread;
  misc_ptr = L.MISC_AREA;
  crit = new Map<number, [number, number]>(); // addr -> [owner tid, count]
  windows = new Map<number, { proc: number; tid: number; longs: Map<number, number> }>();
  classes = new Map<string, number>();
  next_hwnd = 0x10010;
  next_regmsg = 0xc100;
  wave_out: Uint8Array[] = [];
  wave_fmt: number[] | null = null;
  last_error = 0;
  fault: string | null = null;
  registry: Record<string, Record<string, string | number>> = {};
  host_stubs = new Map<string, (e: Emu) => number | void>();
  regmsgs = new Map<string, number>();
  files_written = new Map<string, number>();
  _crt_threadstart = 0x10046154; // dtUS.dll _threadstartex (diagnostic only)
  _tls_next = 0;
  _cmdline = 0;
  _yield_after = false;
  _wait_progress = false;
  host_result = 0;

  readonly HOST_RET: number;
  readonly THREAD_EXIT: number;
  readonly CONT: number;
  readonly main: Thread;

  constructor(opts: EmuOptions = {}) {
    this.clock = opts.clock ?? new SpikeClock();
    this.logSink = opts.log;
    this.onImport = opts.onImport;
    this.sliceInsns = opts.sliceInsns ?? 2_000_000;
    this.fs = opts.fs ?? new MemFS();
    this.mem = new Memory(L.memoryCapacity(0x000a0000, opts.extraMemory ?? 0));
    const mem = this.mem;
    mem.map(L.LOW_BASE, L.LOW_SIZE, 'low'); // page 0 mapped but unused, as in the spike
    mem.map(L.STUB_BASE, L.STUB_SIZE, 'stubs');
    mem.map(L.HEAP_BASE, L.HEAP_SIZE, 'heap');
    mem.map(L.VA_BASE, L.VA_SIZE, 'virtualalloc');
    this.cpu = new Cpu(mem);
    this.cpu.stubBase = L.STUB_BASE;
    this.cpu.stubSize = L.STUB_SIZE;
    install(this);
    this.HOST_RET = this._mkstub('__host__', 'return');
    this.THREAD_EXIT = this._mkstub('__host__', 'thread_exit');
    this.CONT = this._mkstub('__host__', 'cont');
    this.main = this._new_thread();
    this.cur = this.main;
    this.cpu.r[ESP] = this.main.stack_top;
    this.cpu.fsBase = this.main.teb;
    this._fpu_reset();
    this.main.ctx = this._save();
    this.main.state = 'host';
  }

  get now_ms() { return this.clock.now(); }

  // ------------------------------------------------------------ memory
  r32(a: number) { return this.mem.r32(a); }
  w32(a: number, v: number) { this.mem.w32(a, v >>> 0); }
  r16(a: number) { return this.mem.r16(a); }
  w16(a: number, v: number) { this.mem.w16(a, v & 0xffff); }
  rd(a: number, n: number) { return this.mem.read(a, n); }
  wr(a: number, b: ArrayLike<number>) { this.mem.write(a, b); }
  /** Zero-fill n bytes (one bounds check per page). */
  zero(a: number, n: number) {
    const mem = this.mem;
    if (!mem.isMapped(a, n)) this.wr(a, new Uint8Array(n)); // throws the MemFault
    while (n > 0) {
      const lo = a & (L.PAGE - 1), k = Math.min(n, L.PAGE - lo);
      const o = mem.pt[a >>> 12] + lo;
      mem.u8.fill(0, o, o + k);
      a += k; n -= k;
    }
  }

  /** NUL-terminated Latin-1 string, at most maxn bytes (no NUL needed); null for a null pointer. */
  cstr(a: number, maxn = 4096): string | null {
    if (!a) return null;
    let s = '';
    for (let i = 0; i < maxn; i++) {
      const b = this.mem.r8((a + i) >>> 0);
      if (b === 0) break;
      s += String.fromCharCode(b);
    }
    return s;
  }
  /** UTF-16 string: n code units, or up to the NUL when n < 0. */
  wstr(a: number, n = -1): string {
    let s = '';
    for (let i = 0; n < 0 || i < n; i++) {
      const c = this.r16(a + 2 * i);
      if (n < 0 && c === 0) break;
      s += String.fromCharCode(c);
    }
    return s;
  }

  misc_alloc(data: ArrayLike<number>): number {
    const a = this.misc_ptr;
    this.wr(a, data);
    this.misc_ptr = L.align(a + data.length + 1, 16);
    return a;
  }

  halloc(size: number, zero = true): number {
    size = L.align(Math.max(size, 1), 16);
    const lst = this.heap_free.get(size);
    let a: number;
    if (lst && lst.length) a = lst.pop()!;
    else {
      a = this.heap_ptr;
      this.heap_ptr += size + 16;
      if (this.heap_ptr >= L.HEAP_BASE + L.HEAP_SIZE)
        throw new Error(`emulated heap exhausted (${L.HEAP_SIZE} bytes; request ${size})`);
    }
    this.heap_sizes.set(a, size);
    if (zero) this.zero(a, size);
    return a;
  }
  hfree(a: number): boolean {
    const size = this.heap_sizes.get(a);
    if (size === undefined) return false;
    this.heap_sizes.delete(a);
    let lst = this.heap_free.get(size);
    if (!lst) this.heap_free.set(size, (lst = []));
    lst.push(a);
    return true;
  }
  hrealloc(a: number, size: number): number {
    if (!a) return this.halloc(size);
    const old = this.heap_sizes.get(a);
    if (old === undefined) return 0;
    if (L.align(size, 16) <= old) return a;
    const n = this.halloc(size);
    this.wr(n, this.rd(a, old));
    this.hfree(a);
    return n;
  }
  /** Bytes of heap address space ever handed out (the bump high-water). */
  get heapHighWater() { return this.heap_ptr - L.HEAP_BASE; }

  // ------------------------------------------------------------ handles
  new_handle(obj: Obj): number {
    const h = this.next_handle;
    this.next_handle += 4;
    this.handles.set(h, obj);
    return h;
  }

  // ------------------------------------------------------------ CPU context
  _save(): CpuContext {
    const c = this.cpu;
    return {
      r: c.r.slice(), eip: c.eip, flags: c.getFlags(), fsBase: c.fsBase,
      fpr: c.fpr.slice(), ftop: c.ftop, fempty: c.fempty, fsw: c.fsw, fcw: c.fcw,
    };
  }
  _restore(x: CpuContext) {
    const c = this.cpu;
    c.r.set(x.r); c.eip = x.eip; c.setFlags(x.flags); c.fsBase = x.fsBase;
    c.fpr.set(x.fpr); c.ftop = x.ftop; c.fempty = x.fempty; c.fsw = x.fsw; c.fcw = x.fcw;
  }
  /** Windows default FPU state for a new thread: CW 0x027F, SW 0, all registers empty. */
  _fpu_reset() {
    const c = this.cpu;
    c.fcw = FPU_CW_DEFAULT; c.fsw = 0; c.ftop = 0; c.fempty = 0xff; c.fpr.fill(0);
  }

  // ------------------------------------------------------------ threads
  _new_thread(): Thread {
    const tid = this.threads.length + 1;
    if (tid > L.MAX_THREADS) throw new Error(`too many threads (layout maps ${L.MAX_THREADS} stacks)`);
    const stack_top = L.stackTop(tid), teb = L.tebOf(tid);
    const slotEnd = L.STACK_AREA + L.STACK_SLOT * tid;
    this.mem.map(slotEnd - L.STACK_MAPPED, L.STACK_MAPPED, `stack t${tid}`);
    const t = new Thread(tid, stack_top, teb);
    const tlsarr = teb + 0x800;
    this.w32(teb + 0x0, 0xffffffff); // SEH chain end
    this.w32(teb + 0x4, stack_top);
    this.w32(teb + 0x8, stack_top - L.STACK_SLOT + 0x200); // the spike's StackLimit value (address parity)
    this.w32(teb + 0x18, teb);
    this.w32(teb + 0x20, 0x42);
    this.w32(teb + 0x24, tid);
    this.w32(teb + 0x2c, tlsarr);
    this.w32(teb + 0x30, L.TEB_AREA); // PEB at TEB_AREA
    this.threads.push(t);
    return t;
  }

  _switch_to(t: Thread) {
    if (t.ctx) this._restore(t.ctx);
    this.cpu.fsBase = t.teb;
    this.cur = t;
  }
  _save_cur() { this.cur.ctx = this._save(); }

  push(v: number) { this.cpu.push32(v >>> 0); }

  /**
   * Like the spike: the new context is the creator's current one (so EFLAGS
   * are inherited) with EAX..EDI/EBP zeroed, the default FPU state, ESP at the
   * new stack with [THREAD_EXIT, param], and EIP = fn.
   */
  start_thread(fn: number, param: number): Thread {
    const t = this._new_thread();
    const prev = this._save();
    const c = this.cpu;
    for (const r of [EAX, EBX, ECX, EDX, ESI, EDI, EBP]) c.r[r] = 0;
    c.r[ESP] = t.stack_top;
    this._fpu_reset();
    this.push(param);
    this.push(this.THREAD_EXIT);
    c.eip = fn >>> 0;
    c.fsBase = t.teb;
    t.ctx = this._save();
    this._restore(prev);
    t.handle = this.new_handle({ kind: 'thread', t });
    return t;
  }

  // ------------------------------------------------------------ PE loading
  /** Load a DLL from bytes (spike load_pe): preferred base unless taken, then LOADED_BASE + 16 MB * n. */
  loadDLL(bytes: Uint8Array, name: string, path = name): LoadedModule {
    name = name.toLowerCase();
    const pe = parsePE(bytes);
    const size = mappedSize(pe);
    let base = pe.imageBase;
    for (const [b, m] of this.modules)
      if ((b <= base && base < b + m.size) || (base <= b && b < base + size)) {
        base = L.LOADED_BASE + 0x01000000 * this.modules.size;
        break;
      }
    const m = loadPE(this.mem, bytes, { name, path, base, mkstub: (d, f) => this._mkstub(d, f) });
    this.modules.set(base, m);
    this.log(`LOAD ${name} at ${hex(base)} (pref ${hex(pe.imageBase)}) size ${hex(size)} ` +
      `imports ${pe.imports.length} exports ${m.exports.size}`);
    return m;
  }

  _mkstub(dll: string, fn: string): number {
    const key = `${dll}!${fn}`;
    const have = this.stub_by_name.get(key);
    if (have !== undefined) return have;
    const a = this.stub_ptr;
    this.stub_ptr += 16;
    this.mem.w8(a, 0xcc); // never executed: step() stops before it
    this.stubs.set(a, key);
    this.stub_by_name.set(key, a);
    return a;
  }

  // ------------------------------------------------------------ logging
  log(s: string) { this.logSink?.(s); }

  // ------------------------------------------------------------ stubs
  arg(i: number) { return this.r32((this.cpu.r[ESP] + 4 + 4 * i) >>> 0); }

  /** EIP is on a stub. Returns true when the slice must end. */
  _on_stub(addr: number): boolean {
    const cpu = this.cpu;
    const key = this.stubs.get(addr);
    if (key === undefined) throw new CpuFault(`EIP inside the stub page but not on a stub: ${hex(addr)}`, addr);
    const bang = key.indexOf('!');
    const dll = key.slice(0, bang), fn = key.slice(bang + 1);
    if (dll === '__host__') return this._host_stub(fn);
    this.counts.set(fn, (this.counts.get(fn) ?? 0) + 1);
    this.import_set.add(key);
    const h = this.handlers.get(fn);
    if (!h) {
      this.fault = `unimplemented import ${key} (tid ${this.cur.tid}, ret ${hex(this.arg(-1))})`;
      this.log('FAULT ' + this.fault);
      throw new Error(this.fault);
    }
    const args: number[] = [];
    for (let i = 0; i < h.nargs; i++) args.push(this.arg(i));
    let r: HandlerResult;
    try {
      r = h.fn(...args);
    } catch (e) {
      if (e instanceof Block) {
        this.onImport?.(this.cur.tid, fn, args, 'block');
        // ExitThread blocks after _exit_thread: the spike then overwrote "dead"
        // with "blocked" (contrary to its own comment); keep the thread dead.
        if (this.cur.state !== 'dead') {
          this.cur.state = 'blocked';
          cpu.eip = addr;
        }
        return true;
      }
      throw e;
    }
    if (r === undefined) r = 0;
    else if (typeof r === 'boolean') r = r ? 1 : 0;
    const ret = this.arg(-1);
    const jump = typeof r === 'object';
    this.onImport?.(this.cur.tid, fn, args, jump ? ['jump', (r as Jump).jump >>> 0] : ((r as number) >>> 0));
    if (this.logSink && !QUIET.has(fn)) {
      const v = jump ? (r as Jump).jump : (r as number);
      this.log(`[t${this.cur.tid} ${this.now_ms}ms] ${fn}(${args.map(hex).join(', ')}) = ${hex(v)}  <- ${hex(ret)}`);
    }
    if (jump) {
      cpu.eip = (r as Jump).jump >>> 0;
      return false;
    }
    cpu.r[EAX] = r as number;
    cpu.r[ESP] = cpu.r[ESP] + 4 + 4 * h.nargs;
    cpu.eip = ret;
    if (this._yield_after) {
      this._yield_after = false;
      return true;
    }
    return false;
  }

  _host_stub(fn: string): boolean {
    const cpu = this.cpu;
    if (fn === 'return') {
      this.host_result = cpu.r[EAX];
      this.cur.state = 'host';
      cpu.eip = this.HOST_RET;
      return true;
    }
    if (fn === 'thread_exit') {
      this._exit_thread(cpu.r[EAX]);
      return true;
    }
    const hs = this.host_stubs.get(fn);
    if (hs) {
      // extra host-implemented guest-callable function (cdecl: plain ret)
      const r = hs(this);
      const esp = cpu.r[ESP];
      cpu.r[EAX] = (r ?? 0) >>> 0;
      cpu.r[ESP] = esp + 4;
      cpu.eip = this.r32(esp);
      return false;
    }
    if (fn === 'cont') {
      const { cb, nargs } = this.cur.conts.pop()!;
      let r = cb(cpu.r[EAX]);
      if (typeof r === 'object') throw new Error('continuation returned a jump');
      r = typeof r === 'boolean' ? +r : (r ?? 0);
      const esp = cpu.r[ESP];
      const ret = this.r32(esp);
      cpu.r[EAX] = r >>> 0;
      cpu.r[ESP] = esp + 4 + 4 * nargs;
      cpu.eip = ret;
      return false;
    }
    throw new Error(`unknown host stub ${fn}`);
  }

  _exit_thread(code: number) {
    const t = this.cur;
    t.state = 'dead';
    t.exit_code = code >>> 0;
    this.log(`[t${t.tid}] thread exit code ${hex(code)}`);
    this.cpu.eip = this.THREAD_EXIT;
  }

  /**
   * From inside an import handler (stub with `nargs` stdcall args): call guest
   * fn(...args) (stdcall), then return then(eax) to the original caller.
   */
  guest_call_from_stub(fn: number, args: number[], nargs: number, then: (eax: number) => HandlerResult): Jump {
    this.cur.conts.push({ cb: then, nargs });
    for (let i = args.length - 1; i >= 0; i--) this.push(args[i]);
    this.push(this.CONT);
    return { jump: fn >>> 0 };
  }

  // ------------------------------------------------------------ scheduler
  /** Run the current thread for up to `n` instructions (a stub counts as one, as in Unicorn). */
  _run_slice(n: number) {
    const cpu = this.cpu;
    let left = n;
    while (left > 0) {
      const before = cpu.icount;
      const r = cpu.step(left);
      left -= cpu.icount - before;
      if (r === 'count') return;
      left -= 1;
      if (this._on_stub(cpu.eip)) return;
    }
  }

  /** Run threads until `until()` or nothing can make progress. Returns done | idle | no-threads | timeout. */
  run(until: () => boolean = () => false, slice_insns = this.sliceInsns, max_ms = 600_000): string {
    const it = this.runIter(until, slice_insns, max_ms);
    for (;;) {
      const r = it.next();
      if (r.done) return r.value;
    }
  }

  /**
   * `run` as a generator: the same scheduling decisions, but it yields after
   * every scheduler round, so a caller can interleave other work (a Worker's
   * message loop) and resume. The round-robin position and idle count live in
   * the generator, so draining it in pieces is identical to one `run`.
   */
  *runIter(until: () => boolean = () => false, slice_insns = this.sliceInsns, max_ms = 600_000): Generator<void, string, void> {
    let rr = 0;
    let idle_rounds = 0;
    while (!until()) {
      if (this.fault) throw new Error(this.fault);
      if (!this.threads.some((t) => t.state === 'ready' || t.state === 'blocked')) return 'no-threads';
      let progressed = false;
      const n = this.threads.length;
      for (let k = 0; k < n; k++) {
        const t = this.threads[(rr + k) % n];
        if (t.state !== 'ready' && t.state !== 'blocked') continue;
        rr = (rr + k + 1) % n;
        this._save_cur();
        this._switch_to(t);
        t.state = 'ready';
        this._wait_progress = false;
        try {
          this._run_slice(slice_insns);
        } catch (e) {
          const msg = e instanceof Error ? e.message : String(e);
          this.fault = this.fault ?? `${msg} tid=${t.tid}`;
          throw e instanceof CpuFault ? new CpuFault(`${msg} (tid ${t.tid})`, e.eip, e) : e;
        }
        this.cur.ctx = this._save();
        if ((t.state as ThreadState) !== 'blocked' || this._wait_progress) progressed = true;
        this.clock.slice();
        break;
      }
      yield;
      if (until()) break;
      if (!progressed) {
        const blocked = this.threads.filter((t) => t.state === 'blocked');
        if (this.threads.every((t) => t.state !== 'blocked' || this._is_waiting_forever(t)) &&
            this.threads.every((t) => t.state !== 'ready')) {
          idle_rounds += 1;
          if (idle_rounds > 3 * Math.max(1, blocked.length)) return 'idle';
        } else {
          idle_rounds = 0;
          const dl = blocked.filter((t) => t.pending && t.pending[1] !== null).map((t) => t.pending![1]!);
          if (dl.length) this.clock.skipTo(Math.min(...dl));
        }
      } else idle_rounds = 0;
      if (this.now_ms > max_ms) return 'timeout';
    }
    return 'done';
  }

  _is_waiting_forever(t: Thread) { return t.pending === null || t.pending[1] === null; }

  /** Host call into a guest function on the main thread (cdecl or stdcall: ESP is restored). */
  call(fn: number, ...args: number[]): number {
    const t = this.main;
    this._save_cur();
    this._switch_to(t);
    const esp0 = this.cpu.r[ESP];
    for (let i = args.length - 1; i >= 0; i--) this.push(args[i]);
    this.push(this.HOST_RET);
    this.cpu.eip = fn >>> 0;
    t.state = 'ready';
    t.ctx = this._save();
    const st = this.run(() => t.state === 'host');
    if ((t.state as ThreadState) !== 'host') throw new Error(`host call ${hex(fn)} did not return (${st})`);
    this._switch_to(t);
    this.cpu.r[ESP] = esp0;
    t.ctx = this._save();
    return this.host_result;
  }

  // ------------------------------------------------------------ waits
  /** Record/fetch the deadline for a re-executable wait at this stub. */
  _wait_begin(timeout: number): number | null {
    const t = this.cur;
    const eip = this.cpu.eip;
    if (t.pending && t.pending[0] === eip) return t.pending[1];
    const dl = timeout >>> 0 === INFINITE ? null : this.now_ms + (timeout >>> 0);
    t.pending = [eip, dl];
    return dl;
  }
  _wait_end() {
    this.cur.pending = null;
    this._wait_progress = true;
  }
  _signaled(h: number, consume: boolean): boolean {
    const o = this.handles.get(h);
    if (o === undefined) return true;
    if (o.kind === 'event') {
      if (o.signaled) {
        if (consume && !o.manual) o.signaled = false;
        return true;
      }
      return false;
    }
    if (o.kind === 'thread') return o.t.state === 'dead';
    return true;
  }

  /** find_file: root (read-only files) then outdir, case-insensitive; alias dtus.dll -> US002.ttt. */
  find_file(base: string): string | null { return this.fs.find_file(base); }

  summary(): [string, number][] {
    return [...this.counts].sort((a, b) => b[1] - a[1]);
  }
}
