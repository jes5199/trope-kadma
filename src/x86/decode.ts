// Decoder: opcode dispatch tables, prefixes, and ModRM/SIB effective addresses.
//
// OP1 is indexed by the first opcode byte, OP2 by the byte after 0x0F. Prefix
// bytes are themselves OP1 entries: they record their effect on the CPU's
// per-instruction state and dispatch the next byte.
//
// x87 extension point: D8–DF start out as `x87Missing`. ops-x87.ts (Task 3)
// installs its handler with `installX87(handler)`; the handler receives the
// opcode byte and calls `modrm(c)` itself.

import type { Cpu, Handler } from './cpu';

const hex2 = (v: number) => v.toString(16).padStart(2, '0');

const unimpl1: Handler = (c, op) => c.raise(`unimplemented opcode ${hex2(op)}`);
const unimpl2: Handler = (c, op) => c.raise(`unimplemented opcode 0f ${hex2(op)}`);
const x87Missing: Handler = (c, op) => c.raise(`x87 not implemented (opcode ${hex2(op)})`);

export const OP1: Handler[] = new Array(256).fill(unimpl1);
export const OP2: Handler[] = new Array(256).fill(unimpl2);
for (let op = 0xd8; op <= 0xdf; op++) OP1[op] = x87Missing;

let installed = false;
/** True once ops-int.ts has registered its handlers. */
export const opsInstalled = () => installed;
export const markInstalled = () => { installed = true; };

export function on(op: number | number[], h: Handler): void {
  for (const o of typeof op === 'number' ? [op] : op) OP1[o] = h;
}
export function on2(op: number | number[], h: Handler): void {
  for (const o of typeof op === 'number' ? [op] : op) OP2[o] = h;
}
export const range = (lo: number, hi: number) => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);

/** Install the x87 handler for opcodes D8–DF (Task 3). */
export function installX87(h: Handler): void {
  on(range(0xd8, 0xdf), h);
}

// ------------------------------------------------------------ prefixes
const next = (c: Cpu) => {
  const b = c.fetch8();
  OP1[b](c, b);
};
on(0x0f, (c) => {
  const b = c.fetch8();
  OP2[b](c, b);
});
on(0x66, (c) => { c.opsz = 16; next(c); });
on([0xf2, 0xf3], (c, op) => { c.rep = op; next(c); });
on(0xf0, next); // lock: no effect for a single-threaded interpreter
on([0x26, 0x2e, 0x36, 0x3e], (c) => { c.seg = 0; next(c); }); // es cs ss ds: flat, base 0
on(0x64, (c) => { c.seg = c.fsBase; next(c); });
on(0x65, (c) => { c.seg = c.gsBase; next(c); });
on(0x67, (c) => c.raise('address-size prefix (67) not supported'));

// ------------------------------------------------------------ ModRM / SIB
/**
 * Decode a ModRM byte (and SIB/displacement) at EIP into c.mod/reg/rm and,
 * for memory forms, c.ea (segment base included).
 */
export function modrm(c: Cpu): void {
  const b = c.fetch8();
  const mod = b >> 6, rm = b & 7;
  c.mod = mod;
  c.reg = (b >> 3) & 7;
  c.rm = rm;
  if (mod === 3) return;
  const r = c.r;
  let a: number;
  c.eaEspBase = false;
  if (rm === 4) {
    const sib = c.fetch8();
    const base = sib & 7, idx = (sib >> 3) & 7;
    if (base === 5 && mod === 0) a = c.fetch32();
    else {
      a = r[base];
      c.eaEspBase = base === 4;
    }
    if (idx !== 4) a += r[idx] << (sib >> 6);
  } else if (rm === 5 && mod === 0) {
    a = c.fetch32();
  } else {
    a = r[rm];
  }
  if (mod === 1) a += c.fetchS8();
  else if (mod === 2) a += c.fetch32() | 0;
  c.ea = (a + c.seg) >>> 0;
}
