// x87 subset on float64: the instructions dtUS.dll executes (spike/FINDINGS.md §6)
// plus their sibling register/memory forms. State lives on Cpu (fpr, ftop,
// fempty, fsw, fcw).
//
// Model and its deliberate limits (details and measurements in docs/DECTALK-PARITY.md):
// - Registers hold float64, so every result is rounded to 53 bits, round-to-
//   nearest, whatever CW.PC and CW.RC say. With PC = 64-bit (CW 0x037F, 0x0F7F,
//   0x0E00) real hardware keeps 11 more mantissa bits; with PC = 24-bit it keeps
//   fewer. Only these honour CW.RC: fist/fistp (integer rounding) and fst/fstp m32
//   (float32 narrowing).
// - Exception flags (IE DE ZE OE UE PE, SF, ES, B) are never raised and no #MF
//   is delivered. The oracle (Unicorn 2 = QEMU 5 softfloat) does not raise them
//   either, and lockstep needs to match the oracle. Masked responses come from
//   IEEE float64 (x/0 = ±Inf, 0/0 = NaN), as hardware does with exceptions masked.
// - Stack overflow (push onto a non-empty register) and underflow (reading an
//   empty register) THROW a CpuFault naming the instruction and the register.
//   The DLL never does either, so a fault means an interpreter bug; silently
//   producing the masked "indefinite" NaN would hide it.
// - C1 is cleared by every data instruction (no stack faults, round-up not
//   reported: QEMU 5 does not report it either). fnstsw/fnstcw/fldcw/fnclex
//   leave C0-C3 alone.

import { type Cpu, EAX } from './cpu';
import { installX87, modrm } from './decode';

const C0 = 0x100, C1 = 0x200, C2 = 0x400, C3 = 0x4000;

// ------------------------------------------------------------ float bit conversions
const scratch = new DataView(new ArrayBuffer(8));
export const f32FromBits = (b: number) => { scratch.setUint32(0, b, true); return scratch.getFloat32(0, true); };
export const f32Bits = (x: number) => { scratch.setFloat32(0, x, true); return scratch.getUint32(0, true); };
export const f64FromBits = (lo: number, hi: number) => {
  scratch.setUint32(0, lo, true); scratch.setUint32(4, hi, true);
  return scratch.getFloat64(0, true);
};
export const f64Bits = (x: number): [number, number] => {
  scratch.setFloat64(0, x, true);
  return [scratch.getUint32(0, true), scratch.getUint32(4, true)];
};

/** RC field of the control word: 0 nearest-even, 1 down, 2 up, 3 truncate. */
const rcOf = (c: Cpu) => (c.fcw >> 10) & 3;

/** Narrow x to float32 under rounding mode rc. */
export function roundF32(x: number, rc: number): number {
  const f = Math.fround(x);
  if (rc === 0 || f === x || Number.isNaN(x)) return f;
  // f is the nearest float32; step one float32 ULP if it is on the wrong side of x.
  const wrong = rc === 1 ? f > x : rc === 2 ? f < x : Math.abs(f) > Math.abs(x);
  if (!wrong) return f;
  // Moving toward zero decrements the magnitude bits, away from zero increments them.
  // f and x share a sign (f may be ±0 or ±Inf).
  const towardZero = rc === 3 || (rc === 1 ? x > 0 : x < 0);
  const b = f32Bits(f);
  return f32FromBits(towardZero ? b - 1 : b + 1);
}

/** Round x to an integer-valued double under rounding mode rc. */
export function roundInt(x: number, rc: number): number {
  switch (rc) {
    case 1: return Math.floor(x);
    case 2: return Math.ceil(x);
    case 3: return Math.trunc(x);
  }
  const fl = Math.floor(x), d = x - fl;
  if (d > 0.5) return fl + 1;
  if (d < 0.5) return fl;
  return fl % 2 === 0 ? fl : fl + 1; // tie: even
}

// ------------------------------------------------------------ stack
const hex2 = (v: number) => v.toString(16).padStart(2, '0');
function what(c: Cpu): string {
  let s = '';
  for (let a = c.start; a !== c.eip && s.length < 24; a = (a + 1) >>> 0) s += hex2(c.mem.r8(a));
  return `[${s}]`;
}

/** ST(i), which must be valid. */
function st(c: Cpu, i: number): number {
  const p = (c.ftop + i) & 7;
  if (c.fempty & (1 << p)) c.raise(`x87 stack underflow: ST(${i}) is empty ${what(c)}`);
  return c.fpr[p];
}
function setSt(c: Cpu, i: number, v: number): void {
  const p = (c.ftop + i) & 7;
  c.fpr[p] = v;
  c.fempty &= ~(1 << p);
}
function push(c: Cpu, v: number): void {
  const p = (c.ftop - 1) & 7;
  if (!(c.fempty & (1 << p))) c.raise(`x87 stack overflow: push onto full stack ${what(c)}`);
  c.ftop = p;
  c.fpr[p] = v;
  c.fempty &= ~(1 << p);
}
function pop(c: Cpu): void {
  c.fempty |= 1 << c.ftop;
  c.ftop = (c.ftop + 1) & 7;
}
const clearC1 = (c: Cpu) => { c.fsw &= ~C1; };

// ------------------------------------------------------------ memory operands
const ldM32 = (c: Cpu) => f32FromBits(c.mem.r32(c.ea));
const ldM64 = (c: Cpu) => f64FromBits(c.mem.r32(c.ea), c.mem.r32((c.ea + 4) >>> 0));
const stM32 = (c: Cpu, x: number) => c.mem.w32(c.ea, f32Bits(roundF32(x, rcOf(c))));
function stM64(c: Cpu, x: number): void {
  const [lo, hi] = f64Bits(x);
  c.mem.w32(c.ea, lo);
  c.mem.w32((c.ea + 4) >>> 0, hi);
}
const ldI16 = (c: Cpu) => (c.mem.r16(c.ea) << 16) >> 16;
const ldI32 = (c: Cpu) => c.mem.r32(c.ea) | 0;
function ldI64(c: Cpu): number {
  const lo = BigInt(c.mem.r32(c.ea)), hi = BigInt(c.mem.r32((c.ea + 4) >>> 0));
  return Number(BigInt.asIntN(64, (hi << 32n) | lo)); // rounds to 53 bits if |v| > 2^53
}

/** fist/fistp: round per CW.RC, store, and saturate to the integer indefinite on overflow/NaN. */
export function stInt(c: Cpu, bits: 16 | 32 | 64, x: number): void {
  const r = roundInt(x, rcOf(c));
  const lim = 2 ** (bits - 1);
  const ok = r >= -lim && r < lim; // false for NaN and ±Inf
  if (bits === 16) c.mem.w16(c.ea, ok ? r : 0x8000);
  else if (bits === 32) c.mem.w32(c.ea, ok ? r : 0x80000000);
  else {
    const v = ok ? BigInt.asUintN(64, BigInt(r)) : 1n << 63n;
    c.mem.w32(c.ea, Number(v & 0xffffffffn));
    c.mem.w32((c.ea + 4) >>> 0, Number(v >> 32n));
  }
}

// ------------------------------------------------------------ arithmetic
/**
 * D8-style arithmetic: /0 add, /1 mul, /4 a-b, /5 b-a, /6 a/b, /7 b/a,
 * where a is the destination's old value and b the source.
 */
export function arith(r: number, a: number, b: number): number {
  switch (r) {
    case 0: return a + b;
    case 1: return a * b;
    case 4: return a - b;
    case 5: return b - a;
    case 6: return a / b;
    default: return b / a;
  }
}

/** fcom: C3 C2 C0 = 000 (>), 001 (<), 100 (=), 111 (unordered); C1 = 0. */
export function compare(c: Cpu, a: number, b: number): void {
  let cc: number;
  if (a > b) cc = 0;
  else if (a < b) cc = C0;
  else if (a === b) cc = C3;
  else cc = C3 | C2 | C0;
  c.fsw = (c.fsw & ~(C3 | C2 | C1 | C0)) | cc;
}

/** D8 (m32fp / ST(i)) and DC (m64fp) source forms: ST(0) op= src. */
function arithSt0(c: Cpu, src: number): void {
  const a = st(c, 0);
  if (c.reg === 2 || c.reg === 3) {
    compare(c, a, src);
    if (c.reg === 3) pop(c);
    return;
  }
  setSt(c, 0, arith(c.reg, a, src));
  clearC1(c);
}

/**
 * DC and DE register forms: ST(i) op= ST(0), with the Intel encoding quirk that
 * /4 is fsubr (ST(i) = ST(0) - ST(i)) and /5 fsub, /6 fdivr and /7 fdiv. With
 * a = ST(i) and b = ST(0) that is the D8 formula of reg ^ 1.
 */
function arithStI(c: Cpu, popAfter: boolean): void {
  const i = c.rm;
  const r = c.reg >= 4 ? c.reg ^ 1 : c.reg;
  const b = st(c, 0);
  setSt(c, i, arith(r, st(c, i), b));
  clearC1(c);
  if (popAfter) pop(c);
}

const unimpl = (c: Cpu, op: number): never =>
  c.raise(`unimplemented x87 ${hex2(op)} ${c.mod === 3 ? 'reg' : 'mem'} /${c.reg} ${what(c)}`);

// ------------------------------------------------------------ dispatch
function x87(c: Cpu, op: number): void {
  modrm(c);
  const reg = c.reg, mem = c.mod !== 3;
  switch (op) {
    case 0xd8:
      if (mem) arithSt0(c, ldM32(c));
      else arithSt0(c, st(c, c.rm));
      return;

    case 0xd9:
      if (mem) {
        switch (reg) {
          case 0: push(c, ldM32(c)); clearC1(c); return; // fld m32fp
          case 2: stM32(c, st(c, 0)); clearC1(c); return; // fst m32fp
          case 3: stM32(c, st(c, 0)); pop(c); clearC1(c); return; // fstp m32fp
          case 5: c.fcw = c.mem.r16(c.ea); return; // fldcw
          case 7: c.mem.w16(c.ea, c.fcw); return; // fnstcw
        }
        return unimpl(c, op);
      }
      switch (reg) {
        case 0: push(c, st(c, c.rm)); clearC1(c); return; // fld st(i)
        case 1: { // fxch st(i)
          const a = st(c, 0), b = st(c, c.rm);
          setSt(c, 0, b);
          setSt(c, c.rm, a);
          clearC1(c);
          return;
        }
      }
      switch (c.rm | (reg << 3)) {
        case 0x20: setSt(c, 0, -st(c, 0)); clearC1(c); return; // fchs
        case 0x21: setSt(c, 0, Math.abs(st(c, 0))); clearC1(c); return; // fabs
        case 0x28: push(c, 1); clearC1(c); return; // fld1
        case 0x29: push(c, Math.log2(10)); clearC1(c); return; // fldl2t
        case 0x2a: push(c, Math.LOG2E); clearC1(c); return; // fldl2e
        case 0x2b: push(c, Math.PI); clearC1(c); return; // fldpi
        case 0x2c: push(c, Math.log10(2)); clearC1(c); return; // fldlg2 (first seen in English synthesis)
        case 0x2d: push(c, Math.LN2); clearC1(c); return; // fldln2
        case 0x2e: push(c, 0); clearC1(c); return; // fldz
        // Transcendentals beyond the Unicorn-vector census. They are float64 approximations of the
        // 80-bit results (see DECTALK-PARITY.md); no oracle vectors cover them yet.
        case 0x24: compare(c, st(c, 0), 0); return; // ftst
        case 0x30: setSt(c, 0, Math.pow(2, st(c, 0)) - 1); clearC1(c); return; // f2xm1
        case 0x31: setSt(c, 1, st(c, 1) * Math.log2(st(c, 0))); pop(c); clearC1(c); return; // fyl2x
        case 0x33: setSt(c, 1, Math.atan2(st(c, 1), st(c, 0))); pop(c); clearC1(c); return; // fpatan
        case 0x38: case 0x35: { // fprem / fprem1 (complete in one step for float64 ranges)
          const a = st(c, 0), b = st(c, 1);
          const q = c.rm === 5 ? Math.round(a / b) : Math.trunc(a / b);
          setSt(c, 0, a - q * b);
          c.fsw &= ~(C0 | C1 | C2 | C3);
          if (q & 1) c.fsw |= C1; if (q & 2) c.fsw |= C3; if (q & 4) c.fsw |= C0;
          return;
        }
        case 0x3b: { const x = st(c, 0); setSt(c, 0, Math.sin(x)); push(c, Math.cos(x)); c.fsw &= ~C2; clearC1(c); return; } // fsincos
        case 0x3c: setSt(c, 0, roundInt(st(c, 0), rcOf(c))); clearC1(c); return; // frndint
        case 0x3d: setSt(c, 0, st(c, 0) * Math.pow(2, Math.trunc(st(c, 1)))); clearC1(c); return; // fscale
        case 0x3e: setSt(c, 0, Math.sin(st(c, 0))); c.fsw &= ~C2; clearC1(c); return; // fsin
        case 0x3f: setSt(c, 0, Math.cos(st(c, 0))); c.fsw &= ~C2; clearC1(c); return; // fcos
        case 0x32: { // fptan
          const x = st(c, 0);
          clearC1(c);
          if (Math.abs(x) >= 2 ** 63) { c.fsw |= C2; return; } // out of range: unchanged
          // Math.tan matches the oracle bit for bit (it uses the host's double tan()).
          setSt(c, 0, Math.tan(x));
          push(c, 1);
          c.fsw &= ~C2;
          return;
        }
        case 0x3a: setSt(c, 0, Math.sqrt(st(c, 0))); clearC1(c); return; // fsqrt
      }
      return unimpl(c, op);

    case 0xdb:
      if (mem) {
        switch (reg) {
          case 0: push(c, ldI32(c)); clearC1(c); return; // fild m32int
          case 2: stInt(c, 32, st(c, 0)); clearC1(c); return; // fist m32int
          case 3: stInt(c, 32, st(c, 0)); pop(c); clearC1(c); return; // fistp m32int
        }
        return unimpl(c, op);
      }
      if (reg === 4 && c.rm === 2) { c.fsw &= ~0x80ff; return; } // fnclex
      return unimpl(c, op);

    case 0xdc:
      if (mem) return arithSt0(c, ldM64(c));
      if (reg === 2 || reg === 3) return unimpl(c, op); // undocumented fcom aliases
      return arithStI(c, false);

    case 0xdd:
      if (mem) {
        switch (reg) {
          case 0: push(c, ldM64(c)); clearC1(c); return; // fld m64fp
          case 2: stM64(c, st(c, 0)); clearC1(c); return; // fst m64fp
          case 3: stM64(c, st(c, 0)); pop(c); clearC1(c); return; // fstp m64fp
        }
        return unimpl(c, op);
      }
      if (reg === 2 || reg === 3) { // fst / fstp st(i)
        setSt(c, c.rm, st(c, 0));
        if (reg === 3) pop(c);
        clearC1(c);
        return;
      }
      return unimpl(c, op);

    case 0xde:
      if (mem) return unimpl(c, op); // m16int arithmetic: not used
      if (reg === 3) { // fcompp
        if (c.rm !== 1) return unimpl(c, op);
        compare(c, st(c, 0), st(c, 1));
        pop(c);
        pop(c);
        return;
      }
      if (reg === 2) return unimpl(c, op);
      return arithStI(c, true);

    case 0xdf:
      if (mem) {
        switch (reg) {
          case 0: push(c, ldI16(c)); clearC1(c); return; // fild m16int
          case 2: stInt(c, 16, st(c, 0)); clearC1(c); return; // fist m16int
          case 3: stInt(c, 16, st(c, 0)); pop(c); clearC1(c); return; // fistp m16int
          case 5: push(c, ldI64(c)); clearC1(c); return; // fild m64int
          case 7: stInt(c, 64, st(c, 0)); pop(c); clearC1(c); return; // fistp m64int
        }
        return unimpl(c, op);
      }
      if (reg === 4 && c.rm === 0) { c.setR(16, EAX, c.getFSW()); return; } // fnstsw ax
      return unimpl(c, op);
  }
  return unimpl(c, op); // da: m32int arithmetic / fcmov: not used
}

installX87(x87);
