// USER32 (hidden message window: RegisterWindowMessage, window classes,
// PostMessage / GetMessage / DispatchMessage) and WINMM waveOut capture.
// Port of the corresponding parts of spike/win32.py, same names and semantics.
// waveOut* is not exercised on the wave-file path (FINDINGS §3) but is kept.

import { Block, INFINITE, type Emu, type HandlerFn } from './sched';

const pack32 = (...v: number[]) => {
  const b = new Uint8Array(4 * v.length);
  const d = new DataView(b.buffer);
  v.forEach((x, i) => d.setUint32(4 * i, x >>> 0, true));
  return b;
};

export function installUser(e: Emu, reg: (nargs: number, name: string, f: HandlerFn) => void) {
  // --- USER32 (hidden message window)
  reg(1, 'RegisterWindowMessageA', (p) => {
    const v = e.next_regmsg++;
    const nm = e.cstr(p)!;
    e.regmsgs.set(nm, v);
    e.log(`   RegisterWindowMessageA '${nm}' -> 0x${v.toString(16)}`);
    return v;
  });
  reg(1, 'RegisterClassA', (wc) => {
    const proc = e.r32(wc + 4), nm = e.cstr(e.r32(wc + 36))!;
    e.classes.set(nm.toLowerCase(), proc);
    return 0xc000 + e.classes.size;
  });
  reg(2, 'UnregisterClassA', () => 1);
  reg(2, 'LoadIconA', () => 0x1);
  reg(2, 'LoadCursorA', () => 0x1);
  reg(12, 'CreateWindowExA', (_exs, cls) => {
    const nm = cls >= 0x10000 ? e.cstr(cls)! : `#${cls}`;
    const hwnd = e.next_hwnd;
    e.next_hwnd += 4;
    e.windows.set(hwnd, { proc: e.classes.get(nm.toLowerCase()) ?? 0, tid: e.cur.tid, longs: new Map() });
    e.log(`   CreateWindowExA class '${nm}' -> hwnd 0x${hwnd.toString(16)} (WM_CREATE not sent)`);
    return hwnd;
  });
  reg(1, 'DestroyWindow', (h) => { e.windows.delete(h); return 1; });
  reg(2, 'GetWindowLongA', (h, i) => e.windows.get(h)?.longs.get(i) ?? 0);
  reg(3, 'SetWindowLongA', (h, i, v) => {
    const w = e.windows.get(h);
    if (!w) return 0;
    const o = w.longs.get(i) ?? 0;
    w.longs.set(i, v);
    return o;
  });
  reg(4, 'PostMessageA', (h, m, wp, lp) => {
    const w = e.windows.get(h);
    if (!w) { e.log(`   PostMessageA to unknown hwnd 0x${h.toString(16)}`); return 0; }
    e.threads[w.tid - 1].msgq.push([h, m, wp, lp]);
    return 1;
  });
  reg(1, 'PostQuitMessage', (c) => { e.cur.msgq.push([0, 0x12, c, 0]); });
  reg(4, 'GetMessageA', (pmsg) => {
    const q = e.cur.msgq;
    if (q.length) {
      const [hw, m, wp, lp] = q.shift()!;
      e.wr(pmsg, pack32(hw, m, wp, lp, e.now_ms, 0, 0));
      e._wait_end();
      return m === 0x12 ? 0 : 1;
    }
    e._wait_begin(INFINITE);
    throw new Block();
  });
  reg(1, 'DispatchMessageA', (pmsg) => {
    const hw = e.r32(pmsg), m = e.r32(pmsg + 4), wp = e.r32(pmsg + 8), lp = e.r32(pmsg + 12);
    const w = e.windows.get(hw);
    if (!w || !w.proc) return 0;
    return e.guest_call_from_stub(w.proc, [hw, m, wp, lp], 1, (r) => r);
  });
  reg(4, 'SendMessageA', (hw, m, wp, lp) => {
    const w = e.windows.get(hw);
    if (!w || !w.proc) return 0;
    return e.guest_call_from_stub(w.proc, [hw, m, wp, lp], 4, (r) => r);
  });

  // --- WINMM waveOut (capture)
  reg(0, 'waveOutGetNumDevs', () => 1);
  reg(3, 'waveOutGetDevCapsA', (_dev, p, n) => {
    e.zero(p, Math.min(n, 52));
    e.wr(p + 8, Array.from('Emulated Wave Out\0', (c) => c.charCodeAt(0)));
    e.w32(p + 40, 0xfff); e.w16(p + 44, 1); e.w32(p + 48, 0xc);
    return 0;
  });
  reg(6, 'waveOutOpen', (ph, _dev, fmt, cb, inst, fl) => {
    const f = [e.r16(fmt), e.r16(fmt + 2), e.r32(fmt + 4), e.r32(fmt + 8), e.r16(fmt + 12), e.r16(fmt + 14)];
    e.log(`   waveOutOpen fmt tag=${f[0]} ch=${f[1]} rate=${f[2]} bits=${f[5]} flags=0x${fl.toString(16)} cb=0x${cb.toString(16)}`);
    if (fl & 1) return 0; // WAVE_FORMAT_QUERY
    e.wave_fmt = f;
    const h = e.new_handle({ kind: 'waveout', cb, inst, fl, written: 0 });
    if (ph) e.w32(ph, h);
    _wave_notify(e, h, 0x3bb, 0); // WOM_OPEN
    return 0;
  });
  reg(1, 'waveOutClose', (h) => { _wave_notify(e, h, 0x3bc, 0); return 0; });
  reg(3, 'waveOutPrepareHeader', (_h, hdr) => { e.w32(hdr + 16, e.r32(hdr + 16) | 2); return 0; });
  reg(3, 'waveOutUnprepareHeader', (_h, hdr) => { e.w32(hdr + 16, e.r32(hdr + 16) & ~2); return 0; });
  reg(3, 'waveOutWrite', (h, hdr) => {
    const p = e.r32(hdr), ln = e.r32(hdr + 4);
    e.wave_out.push(e.rd(p, ln));
    const o = e.handles.get(h);
    if (o?.kind !== 'waveout') throw new Error(`waveOutWrite: bad handle 0x${h.toString(16)}`);
    o.written += ln;
    e.w32(hdr + 16, (e.r32(hdr + 16) | 1) & ~0x10); // DONE, clear INQUEUE
    _wave_notify(e, h, 0x3bd, hdr);
    return 0;
  });
  reg(2, 'waveOutGetVolume', (_h, p) => { if (p) e.w32(p, 0xffffffff); return 0; });
  reg(2, 'waveOutGetID', (_h, p) => { if (p) e.w32(p, 0); return 0; });
  reg(3, 'waveOutGetPosition', (h, p) => {
    const o = e.handles.get(h);
    e.w32(p, 4); // TIME_BYTES
    e.w32(p + 4, o?.kind === 'waveout' ? o.written : 0);
    return 0;
  });
}

export function _wave_notify(e: Emu, h: number, msg: number, p1: number) {
  const o = e.handles.get(h);
  if (o?.kind !== 'waveout') return;
  const kind = o.fl & 0x70000;
  if (kind === 0x10000) { // CALLBACK_WINDOW
    const w = e.windows.get(o.cb);
    if (w) e.threads[w.tid - 1].msgq.push([o.cb, msg, h, p1]);
  } else if (kind === 0x50000) { // CALLBACK_EVENT
    const ev = e.handles.get(o.cb);
    if (ev?.kind === 'event') ev.signaled = true;
  } else if (kind === 0x20000) { // CALLBACK_THREAD
    for (const t of e.threads) if (t.tid === o.cb) t.msgq.push([0, msg, h, p1]);
  } else if (kind === 0x30000) {
    e.log(`   waveOut CALLBACK_FUNCTION not implemented (msg 0x${msg.toString(16)})`);
  }
}
