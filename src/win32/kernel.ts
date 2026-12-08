// KERNEL32 + ADVAPI32 HLE (port of spike/win32.py: process/misc, interlocked,
// TLS, heap, strings/locale, critical sections, events/waits/threads, files,
// file mapping, registry) and the in-memory file system that replaces the
// spike's host directories.
//
// Handler names, argument counts and semantics are the spike's. Where a
// Python handler would raise (KeyError on an unknown handle, a closed file),
// the TS one throws too.

import { Block, INFINITE, WAIT_OBJECT_0, WAIT_TIMEOUT, type Emu, type HandlerFn } from './sched';
import { PAGE, VA_BASE, VA_SIZE, align } from './layout';

// ------------------------------------------------------------------ in-memory FS

/** Growable byte store behind a file name (one per "inode"). */
export class FileData {
  buf = new Uint8Array(0);
  len = 0;
  constructor(init?: Uint8Array) {
    if (init) { this.buf = init.slice(); this.len = init.length; }
  }
  bytes(): Uint8Array { return this.buf.subarray(0, this.len); }
  reserve(n: number) {
    if (n <= this.buf.length) return;
    const nb = new Uint8Array(Math.max(n, this.buf.length * 2, 4096));
    nb.set(this.buf.subarray(0, this.len));
    this.buf = nb;
  }
}

/** An open file: Python file-object semantics (read/write/seek/tell/truncate). */
export class OpenFile {
  pos = 0;
  constructor(readonly data: FileData, readonly writable: boolean) {}
  read(n: number): Uint8Array {
    const d = this.data, end = Math.min(d.len, this.pos + n);
    const out = d.buf.slice(Math.min(this.pos, d.len), end);
    this.pos = Math.max(this.pos, end);
    return out;
  }
  write(b: Uint8Array) {
    if (!this.writable) throw new Error('write to a read-only file');
    const d = this.data, end = this.pos + b.length;
    d.reserve(end);
    if (this.pos > d.len) d.buf.fill(0, d.len, this.pos);
    d.buf.set(b, this.pos);
    d.len = Math.max(d.len, end);
    this.pos = end;
  }
  tell() { return this.pos; }
  seek(pos: number) { this.pos = pos; }
  size() { return this.data.len; }
  truncate() {
    if (!this.writable) throw new Error('truncate of a read-only file');
    const d = this.data;
    if (this.pos < d.len) d.len = this.pos;
    else { d.reserve(this.pos); d.buf.fill(0, d.len, this.pos); d.len = this.pos; }
  }
}

/**
 * Replaces the spike's two host directories: `root` (vendor/dectalk: files the
 * engine reads) and `out` (local/out: everything opened for writing). Lookups
 * follow spike find_file: root then out, case-insensitive, plus the alias
 * dtus.dll -> US002.ttt. Paths returned are "root/NAME" or "out/NAME".
 */
export class MemFS {
  readonly root = new Map<string, FileData>();
  readonly out = new Map<string, FileData>();

  constructor(rootFiles: Record<string, Uint8Array> = {}) {
    for (const [k, v] of Object.entries(rootFiles)) this.root.set(k, new FileData(v));
  }

  find_file(base: string): string | null {
    const lb = base.toLowerCase();
    for (const k of this.root.keys()) if (k.toLowerCase() === lb) return 'root/' + k;
    for (const k of this.out.keys()) if (k.toLowerCase() === lb) return 'out/' + k;
    if (lb === 'dtus.dll' && this.root.has('US002.ttt')) return 'root/US002.ttt';
    return null;
  }

  get(path: string): FileData | undefined {
    const [d, ...rest] = path.split('/');
    const name = rest.join('/');
    return d === 'root' ? this.root.get(name) : d === 'out' ? this.out.get(name) : undefined;
  }

  /** Bytes of a file written by the guest (by base name, exact case), or undefined. */
  written(base: string): Uint8Array | undefined { return this.out.get(base)?.bytes(); }
}

/** Python os.path.basename(nm.replace("\\", "/")). */
export const basename = (nm: string) => nm.replace(/\\/g, '/').split('/').pop()!;

// ------------------------------------------------------------------ string helpers

const UPPER = /\p{Uppercase}/u, LOWER = /\p{Lowercase}/u, ALPHA = /\p{L}/u, ALNUM = /[\p{L}\p{N}]/u;

/** Python-semantics C1/C2-ish type bits (spike win32.py _ctype). */
export function _ctype(c: number): number {
  const ch = c < 0x110000 ? String.fromCodePoint(c) : '\0';
  let v = 0;
  if (UPPER.test(ch)) v |= 1;
  if (LOWER.test(ch)) v |= 2;
  if (c >= 0x30 && c <= 0x39) v |= 4;
  if (' \t\n\r\v\f'.includes(ch) && c !== 0) v |= 8;
  if (c >= 0x21 && c < 0x7f && !ALNUM.test(ch)) v |= 0x10;
  if (c < 0x20 || c === 0x7f) v |= 0x20;
  if (c === 0x20 || c === 0x09) v |= 0x40;
  if ((c >= 0x30 && c <= 0x39) || (c >= 0x41 && c <= 0x46) || (c >= 0x61 && c <= 0x66)) v |= 0x80;
  if (ALPHA.test(ch)) v |= 0x100;
  return v;
}

const _lcmap = (fl: number, s: string) => (fl & 0x200 ? s.toUpperCase() : fl & 0x100 ? s.toLowerCase() : s);

/** str.encode("latin-1", "replace") */
const latin1 = (s: string) => Uint8Array.from(s, (ch) => { const c = ch.codePointAt(0)!; return c < 256 ? c : 0x3f; });
const u16le = (codes: number[]) => {
  const b = new Uint8Array(codes.length * 2);
  codes.forEach((c, i) => { b[2 * i] = c & 0xff; b[2 * i + 1] = c >> 8; });
  return b;
};
const utf16 = (s: string) => Array.from({ length: s.length }, (_, i) => s.charCodeAt(i));
const pack32 = (...v: number[]) => { const b = new Uint8Array(4 * v.length); const d = new DataView(b.buffer); v.forEach((x, i) => d.setUint32(4 * i, x >>> 0, true)); return b; };
const pack16 = (...v: number[]) => { const b = new Uint8Array(2 * v.length); const d = new DataView(b.buffer); v.forEach((x, i) => d.setUint16(2 * i, x & 0xffff, true)); return b; };
const s32 = (v: number) => v | 0;

// ------------------------------------------------------------------ handlers

export function installKernel(e: Emu, reg: (nargs: number, name: string, f: HandlerFn) => void) {
  const N1 = 0xffffffff;

  // --- process / misc
  reg(0, 'GetVersion', () => 0x0a280105);
  reg(1, 'GetVersionExA', (p) => { e.wr(p + 4, pack32(5, 1, 2600, 2)); return 1; });
  reg(0, 'GetCommandLineA', () => {
    if (!e._cmdline) e._cmdline = e.misc_alloc(latin1('C:\\TT6\\TropeTrainer6.exe\0'));
    return e._cmdline;
  });
  reg(0, 'GetEnvironmentStrings', () => e.misc_alloc([0, 0, 0, 0]));
  reg(0, 'GetEnvironmentStringsW', () => e.misc_alloc([0, 0, 0, 0]));
  reg(1, 'FreeEnvironmentStringsA', () => 1);
  reg(1, 'FreeEnvironmentStringsW', () => 1);
  reg(3, 'GetEnvironmentVariableA', (name) => { e.log(`   GetEnvironmentVariableA '${e.cstr(name)}'`); return 0; });
  reg(1, 'GetStartupInfoA', (p) => { e.zero(p, 68); e.w32(p, 68); return 0; });
  reg(1, 'GetStdHandle', (n) => 0xf000 | (n & 0xff));
  reg(1, 'GetFileType', (h) => ((h & 0xff00) === 0xf000 ? 2 : 1));
  reg(1, 'SetHandleCount', (n) => n);
  reg(2, 'SetStdHandle', () => 1);
  reg(1, 'GetModuleHandleA', (p) => {
    if (!p) return 0x00400000;
    const nm = e.cstr(p)!.toLowerCase();
    for (const [b, m] of e.modules)
      if (m.name === nm || m.name.split('.')[0] === nm.split('.')[0]) return b;
    e.log(`   GetModuleHandleA '${nm}' -> 0`);
    return 0;
  });
  reg(3, 'GetModuleFileNameA', (h, buf, n) => {
    const m = e.modules.get(h);
    const name = latin1('C:\\TT6\\' + (m ? basename(m.path) : 'TropeTrainer6.exe'));
    const k = Math.max(0, Math.min(name.length, n - 1));
    e.wr(buf, [...name.subarray(0, k), 0]);
    return Math.min(name.length, n - 1);
  });
  reg(1, 'LoadLibraryA', (p) => {
    const nm = e.cstr(p)!;
    const base = basename(nm).toLowerCase();
    for (const [b, m] of e.modules) if (m.name === base) return b;
    const host = e.find_file(base);
    if (!host) { e.log(`   LoadLibraryA '${nm}' -> NOT FOUND`); e.last_error = 126; return 0; }
    const m = e.loadDLL(e.fs.get(host)!.bytes(), base, host);
    // call DllMain(b, DLL_PROCESS_ATTACH, 0) then return b
    return e.guest_call_from_stub(m.entry, [m.base, 1, 0], 1, () => m.base);
  });
  reg(2, 'GetProcAddress', (h, p) => {
    const m = e.modules.get(h);
    const nm = p < 0x10000 ? `#${p}` : e.cstr(p)!;
    const a = m?.exports.get(nm);
    if (a !== undefined) return a;
    e.log(`   GetProcAddress 0x${h.toString(16)} '${nm}' -> 0`);
    return 0;
  });
  reg(1, 'ExitProcess', (c) => { e.fault = `ExitProcess(${c})`; throw new Error(e.fault); });
  reg(2, 'TerminateProcess', (_h, c) => { e.fault = `TerminateProcess(${c})`; throw new Error(e.fault); });
  reg(0, 'GetCurrentProcess', () => 0xffffffff);
  reg(0, 'GetCurrentThread', () => 0xfffffffe);
  reg(0, 'GetCurrentThreadId', () => e.cur.tid);
  reg(2, 'SetThreadPriority', () => 1);
  reg(0, 'GetLastError', () => e.last_error);
  reg(1, 'SetLastError', (v) => { e.last_error = v; });
  reg(1, 'UnhandledExceptionFilter', () => { e.fault = 'UnhandledExceptionFilter'; throw new Error(e.fault); });
  reg(4, 'RtlUnwind', (frame) => {
    // minimal: unlink SEH frames up to target without calling handlers
    if (frame) e.w32(e.cur.teb, frame);
    return 0;
  });
  reg(2, 'IsBadWritePtr', (p) => (p >= 0x10000 ? 0 : 1));
  reg(0, 'GetTickCount', () => e.now_ms);
  reg(0, 'timeGetTime', () => e.now_ms);
  reg(1, 'GetLocalTime', (p) => { e.wr(p, pack16(...e.clock.localTime())); });

  // --- interlocked
  reg(1, 'InterlockedIncrement', (p) => { const v = (e.r32(p) + 1) >>> 0; e.w32(p, v); return v; });
  reg(1, 'InterlockedDecrement', (p) => { const v = (e.r32(p) - 1) >>> 0; e.w32(p, v); return v; });
  reg(2, 'InterlockedExchange', (p, v) => { const o = e.r32(p); e.w32(p, v); return o; });

  // --- TLS
  reg(0, 'TlsAlloc', () => e._tls_next++);
  reg(1, 'TlsFree', () => 1);
  reg(1, 'TlsGetValue', (i) => { e.last_error = 0; return e.cur.tls.get(i) ?? 0; });
  reg(2, 'TlsSetValue', (i, v) => { e.cur.tls.set(i, v); e.w32(e.cur.teb + 0x800 + 4 * i, v); return 1; });

  // --- heap
  reg(3, 'HeapCreate', () => 0x00e10000);
  reg(1, 'HeapDestroy', () => 1);
  reg(3, 'HeapAlloc', (_h, _f, n) => e.halloc(n));
  reg(3, 'HeapFree', (_h, _f, p) => { if (p) e.hfree(p); return 1; });
  reg(4, 'HeapReAlloc', (_h, _f, p, n) => e.hrealloc(p, n));
  reg(4, 'VirtualAlloc', (a, n) => {
    if (a) return a & ~(PAGE - 1);
    const r = e.va_ptr;
    e.va_ptr = align(e.va_ptr + n, 0x10000);
    if (e.va_ptr > VA_BASE + VA_SIZE) return 0;
    return r;
  });
  reg(3, 'VirtualFree', () => 1);
  reg(2, 'GlobalAlloc', (_f, n) => e.halloc(n));
  reg(3, 'GlobalReAlloc', (p, n) => e.hrealloc(p, n));
  reg(1, 'GlobalLock', (p) => p);
  reg(1, 'GlobalUnlock', () => 1);
  reg(1, 'GlobalHandle', (p) => p);
  reg(1, 'GlobalFree', (p) => { e.hfree(p); return 0; });

  // --- strings / locale
  reg(2, 'GetCPInfo', (_cp, p) => { e.wr(p, [...pack32(1), 0x3f, 0, ...new Array(12).fill(0)]); return 1; });
  reg(0, 'GetACP', () => 1252);
  reg(0, 'GetOEMCP', () => 437);
  reg(6, 'MultiByteToWideChar', (_cp, _fl, src, n, dst, dn) => {
    const s = n !== N1 ? Array.from(e.rd(src, n)) : [...latin1(e.cstr(src)!), 0];
    if (dn === 0) return s.length;
    e.wr(dst, u16le(s.slice(0, dn)));
    return Math.min(s.length, dn);
  });
  reg(8, 'WideCharToMultiByte', (_cp, _fl, src, n, dst, dn) => {
    const s = n !== N1 ? e.wstr(src, n) : e.wstr(src) + '\0';
    const b = latin1(s);
    if (dn === 0) return b.length;
    e.wr(dst, b.subarray(0, dn));
    return Math.min(b.length, dn);
  });
  reg(5, 'GetStringTypeA', (_lcid, _typ, src, n, out) => {
    const s = n !== N1 ? Array.from(e.rd(src, n)) : Array.from(latin1(e.cstr(src)!));
    e.wr(out, pack16(...s.map(_ctype)));
    return 1;
  });
  reg(4, 'GetStringTypeW', (_typ, src, n, out) => {
    const s = n !== N1 ? e.wstr(src, n) : e.wstr(src);
    e.wr(out, pack16(...utf16(s).map(_ctype)));
    return 1;
  });
  reg(6, 'LCMapStringA', (_lcid, fl, src, n, dst, dn) => {
    const s = n !== N1 ? String.fromCharCode(...e.rd(src, n)) : e.cstr(src)! + '\0';
    const r = latin1(_lcmap(fl, s));
    if (dn === 0) return r.length;
    e.wr(dst, r.subarray(0, dn));
    return Math.min(r.length, dn);
  });
  reg(6, 'LCMapStringW', (_lcid, fl, src, n, dst, dn) => {
    const s = n !== N1 ? e.wstr(src, n) : e.wstr(src) + '\0';
    const r = _lcmap(fl, s);
    if (dn === 0) return r.length;
    e.wr(dst, u16le(utf16(r).slice(0, dn)));
    return Math.min(r.length, dn);
  });

  // --- critical sections (cooperative, recursive)
  reg(1, 'InitializeCriticalSection', (p) => { e.crit.set(p, [0, 0]); });
  reg(1, 'DeleteCriticalSection', (p) => { e.crit.delete(p); });
  reg(1, 'EnterCriticalSection', (p) => {
    let c = e.crit.get(p);
    if (!c) e.crit.set(p, (c = [0, 0]));
    if (c[0] === 0 || c[0] === e.cur.tid) {
      c[0] = e.cur.tid; c[1] += 1;
      e._wait_end();
      return 0;
    }
    e._wait_begin(INFINITE);
    throw new Block();
  });
  reg(1, 'LeaveCriticalSection', (p) => {
    const c = e.crit.get(p);
    if (c && c[0] === e.cur.tid) {
      c[1] -= 1;
      if (c[1] === 0) c[0] = 0;
    }
  });

  // --- events / waits / threads
  reg(4, 'CreateEventA', (_sa, manual, init, name) =>
    e.new_handle({ kind: 'event', manual: !!manual, signaled: !!init, name: name ? e.cstr(name) : null }));
  reg(1, 'SetEvent', (h) => { const o = e.handles.get(h); if (o?.kind === 'event') o.signaled = true; return 1; });
  reg(1, 'ResetEvent', (h) => { const o = e.handles.get(h); if (o?.kind === 'event') o.signaled = false; return 1; });
  reg(1, 'CloseHandle', (h) => {
    const o = e.handles.get(h);
    if (o?.kind === 'file' && o.f) o.f = null;
    return 1;
  });
  reg(2, 'WaitForSingleObject', (h, to) => {
    const dl = e._wait_begin(to);
    if (e._signaled(h, true)) { e._wait_end(); return WAIT_OBJECT_0; }
    if (to === 0 || (dl !== null && e.now_ms >= dl)) { e._wait_end(); return WAIT_TIMEOUT; }
    throw new Block();
  });
  reg(4, 'WaitForMultipleObjects', (n, hp, all, to) => {
    const hs: number[] = [];
    for (let i = 0; i < n; i++) hs.push(e.r32(hp + 4 * i));
    const dl = e._wait_begin(to);
    if (all) {
      if (hs.every((h) => e._signaled(h, false))) {
        for (const h of hs) e._signaled(h, true);
        e._wait_end();
        return WAIT_OBJECT_0;
      }
    } else {
      for (let i = 0; i < hs.length; i++)
        if (e._signaled(hs[i], true)) { e._wait_end(); return WAIT_OBJECT_0 + i; }
    }
    if (to === 0 || (dl !== null && e.now_ms >= dl)) { e._wait_end(); return WAIT_TIMEOUT; }
    throw new Block();
  });
  reg(1, 'Sleep', (ms) => {
    if (ms === 0) { e._yield_after = true; return 0; }
    const dl = e._wait_begin(ms)!;
    if (e.now_ms >= dl) { e._wait_end(); return 0; }
    throw new Block();
  });
  reg(6, 'CreateThread', (_sa, _ss, fn, param, _flags, ptid) => {
    const t = e.start_thread(fn, param);
    if (ptid) e.w32(ptid, t.tid);
    // MSVC CRT _beginthreadex: real start routine at ptd+0x48, arg at ptd+0x4c
    const real = fn === e._crt_threadstart ? [e.r32(param + 0x48), e.r32(param + 0x4c)] : null;
    e.log(`   CreateThread fn=0x${fn.toString(16)} param=0x${param.toString(16)} crt_start=${real ? real.map((x) => '0x' + x.toString(16)).join(',') : 'None'} -> tid ${t.tid} handle 0x${t.handle.toString(16)}`);
    t.start = real ? real[0] : fn;
    e._yield_after = true;
    return t.handle;
  });
  reg(1, 'ExitThread', (c) => {
    e._exit_thread(c);
    throw new Block(); // never resumes: _on_stub keeps a dead thread dead
  });
  reg(2, 'GetExitCodeThread', (h, p) => {
    const o = e.handles.get(h);
    e.w32(p, o?.kind === 'thread' ? o.t.exit_code : 0);
    return 1;
  });

  // --- files
  const fileOf = (h: number) => {
    const o = e.handles.get(h);
    if (!o) throw new Error(`bad handle 0x${h.toString(16)}`);
    if (o.kind !== 'file' || !o.f) throw new Error(`handle 0x${h.toString(16)} is not an open file`);
    return o.f;
  };
  reg(7, 'CreateFileA', (name, acc, _share, _sa, disp) => {
    const nm = e.cstr(name)!;
    const base = basename(nm);
    let f: OpenFile, host: string;
    if (acc & 0x40000000) { // GENERIC_WRITE
      host = 'out/' + base;
      let d = e.fs.out.get(base);
      if (disp === 1 || disp === 2 || !d) { // "w+b"
        if (!d) e.fs.out.set(base, (d = new FileData()));
        else d.len = 0;
      }
      f = new OpenFile(d, true); // "r+b" when it exists and disp not in (1, 2)
      e.log(`   CreateFileA '${nm}' WRITE -> ${host}`);
    } else {
      const found = e.find_file(base);
      if (!found) {
        e.log(`   CreateFileA '${nm}' READ -> NOT FOUND`);
        e.last_error = 2;
        return 0xffffffff;
      }
      host = found;
      f = new OpenFile(e.fs.get(host)!, false);
      e.log(`   CreateFileA '${nm}' READ -> ${host}`);
    }
    return e.new_handle({ kind: 'file', f, path: host });
  });
  reg(5, 'ReadFile', (h, buf, n, pread) => {
    const d = fileOf(h).read(n);
    e.wr(buf, d);
    if (pread) e.w32(pread, d.length);
    return 1;
  });
  reg(5, 'WriteFile', (h, buf, n, pw) => {
    const o = e.handles.get(h);
    const d = e.rd(buf, n);
    if (o === undefined || o.kind !== 'file') {
      e.log(`   WriteFile(std 0x${h.toString(16)}): ${JSON.stringify(String.fromCharCode(...d.subarray(0, 200)))}`);
    } else {
      fileOf(h).write(d);
      e.files_written.set(o.path, (e.files_written.get(o.path) ?? 0) + n);
    }
    if (pw) e.w32(pw, n);
    return 1;
  });
  reg(4, 'SetFilePointer', (h, lo, phi, how) => {
    const f = fileOf(h);
    let off = s32(lo);
    if (phi) off += s32(e.r32(phi)) * 2 ** 32;
    if (how > 2) throw new Error(`SetFilePointer: bad move method ${how}`);
    const pos = Math.max(0, [0, f.tell(), f.size()][how] + off);
    f.seek(pos);
    if (phi) e.w32(phi, Math.floor(pos / 2 ** 32));
    return pos >>> 0;
  });
  reg(1, 'SetEndOfFile', (h) => { fileOf(h).truncate(); return 1; });
  reg(1, 'FlushFileBuffers', () => 1);
  reg(6, 'CreateFileMappingA', (hf, _sa, _prot, _hi, lo) => {
    const o = e.handles.get(hf);
    let data = new Uint8Array(0);
    if (o?.kind === 'file' && o.f) data = o.f.data.bytes().slice();
    const size = lo || data.length;
    return e.new_handle({ kind: 'mapping', data, size });
  });
  reg(5, 'MapViewOfFile', (hm, _acc, _hi, lo, n) => {
    const o = e.handles.get(hm);
    if (o?.kind !== 'mapping') throw new Error(`MapViewOfFile: bad handle 0x${hm.toString(16)}`);
    n = n || o.size;
    const a = e.halloc(Math.max(n, 1));
    e.wr(a, o.data.subarray(lo, lo + n));
    return a;
  });
  reg(1, 'UnmapViewOfFile', (a) => { e.hfree(a); return 1; });

  // --- registry (ADVAPI32)
  reg(5, 'RegOpenKeyExA', (hk, sub, _opt, _sam, out) => {
    const path = (`0x${hk.toString(16)}\\` + (e.cstr(sub) ?? '')).toLowerCase();
    if (path in e.registry) {
      const h = e.new_handle({ kind: 'key', path });
      e.w32(out, h);
      e.log(`   RegOpenKeyExA '${path}' -> ok`);
      return 0;
    }
    e.log(`   RegOpenKeyExA '${path}' -> NOT FOUND`);
    return 2;
  });
  reg(6, 'RegQueryValueExA', (hk, name, _res, ptype, data, pcb) => {
    const o = e.handles.get(hk);
    const nm = (e.cstr(name) ?? '').toLowerCase();
    const vals = e.registry[o?.kind === 'key' ? o.path : ''] ?? {};
    if (!(nm in vals)) { e.log(`   RegQueryValueExA '${nm}' -> NOT FOUND`); return 2; }
    const v = vals[nm];
    const [raw, typ] = typeof v === 'number' ? [pack32(v), 4] : [latin1(v + '\0'), 1];
    if (ptype) e.w32(ptype, typ);
    const cap = pcb ? e.r32(pcb) : 0;
    if (pcb) e.w32(pcb, raw.length);
    e.log(`   RegQueryValueExA '${nm}' -> ${JSON.stringify(v)}`);
    if (data) {
      if (cap < raw.length) return 234;
      e.wr(data, raw);
    }
    return 0;
  });
}
