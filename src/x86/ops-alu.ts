// Integer ALU: add/or/adc/sbb/and/sub/xor/cmp, test, inc/dec, not/neg,
// mul/imul/div/idiv, shifts and rotates, cbw/cwde/cwd/cdq.
//
// Undefined flags follow QEMU (the oracle) where cheap: AF=0 after logic ops
// and shifts; mul sets SZP from the low half.

import { type Cpu, type Size, CF, ZF, SF, OF, OSZAPC, PARITY, EAX, EDX, maskOf, signOf, sext } from './cpu';
import { on, on2, modrm, range } from './decode';

const szOf = (c: Cpu, op: number): Size => (op & 1 ? c.opsz : 8);

/** SZP bits of an `sz`-bit result. */
const szp = (sz: Size, r: number) =>
  ((r & maskOf(sz)) === 0 ? ZF : 0) | (r & signOf(sz) ? SF : 0) | PARITY[r & 0xff];

// ------------------------------------------------------------ add/or/adc/sbb/and/sub/xor/cmp
/** ALU op `k` (0 add 1 or 2 adc 3 sbb 4 and 5 sub 6 xor 7 cmp). Returns the result. */
export function alu(c: Cpu, k: number, sz: Size, a: number, b: number): number {
  switch (k) {
    case 0: return c.setAdd(sz, a, b, 0);
    case 1: return c.setLogic(sz, (a | b) >>> 0);
    case 2: return c.setAdd(sz, a, b, c.cf());
    case 3: return c.setSub(sz, a, b, c.cf());
    case 4: return c.setLogic(sz, (a & b) >>> 0);
    case 5: return c.setSub(sz, a, b, 0);
    case 6: return c.setLogic(sz, (a ^ b) >>> 0);
    default: return c.setSub(sz, a, b, 0);
  }
}

for (let k = 0; k < 8; k++) {
  const base = k * 8;
  const write = k !== 7;
  // op Eb,Gb / Ev,Gv
  on([base, base + 1], (c, op) => {
    const sz = szOf(c, op);
    modrm(c);
    const r = alu(c, k, sz, c.readE(sz), c.readG(sz));
    if (write) c.writeE(sz, r);
  });
  // op Gb,Eb / Gv,Ev
  on([base + 2, base + 3], (c, op) => {
    const sz = szOf(c, op);
    modrm(c);
    const r = alu(c, k, sz, c.readG(sz), c.readE(sz));
    if (write) c.writeG(sz, r);
  });
  // op AL,Ib / eAX,Iv
  on([base + 4, base + 5], (c, op) => {
    const sz = szOf(c, op);
    const r = alu(c, k, sz, c.getR(sz, EAX), c.fetchImm(sz));
    if (write) c.setR(sz, EAX, r);
  });
}

// group 1: 80 Eb,Ib  81 Ev,Iv  82 Eb,Ib (alias)  83 Ev,Ib (sign-extended)
on([0x80, 0x81, 0x82, 0x83], (c, op) => {
  const sz: Size = op === 0x81 || op === 0x83 ? c.opsz : 8;
  modrm(c);
  const imm = op === 0x83 ? c.fetchS8() & maskOf(sz) : c.fetchImm(sz);
  const r = alu(c, c.reg, sz, c.readE(sz), imm >>> 0);
  if (c.reg !== 7) c.writeE(sz, r);
});

// test
on([0x84, 0x85], (c, op) => {
  const sz = szOf(c, op);
  modrm(c);
  c.setLogic(sz, (c.readE(sz) & c.readG(sz)) >>> 0);
});
on([0xa8, 0xa9], (c, op) => {
  const sz = szOf(c, op);
  c.setLogic(sz, (c.getR(sz, EAX) & c.fetchImm(sz)) >>> 0);
});

// inc/dec r16/r32
on(range(0x40, 0x4f), (c, op) => {
  const i = op & 7, sz = c.opsz;
  c.setR(sz, i, c.setIncDec(sz, c.getR(sz, i), op >= 0x48));
});
// group 4: FE /0 inc Eb, /1 dec Eb
on(0xfe, (c) => {
  modrm(c);
  if (c.reg > 1) c.raise(`unimplemented fe /${c.reg}`);
  c.writeE(8, c.setIncDec(8, c.readE(8), c.reg === 1));
});

// ------------------------------------------------------------ group 3: test not neg mul imul div idiv
/** Unsigned 32x32 -> [lo, hi]. */
export function mulu32(a: number, b: number): [number, number] {
  const a0 = a & 0xffff, a1 = a >>> 16, b0 = b & 0xffff, b1 = b >>> 16;
  const p00 = a0 * b0, p01 = a0 * b1, p10 = a1 * b0, p11 = a1 * b1;
  const mid = (p00 >>> 16) + (p01 & 0xffff) + (p10 & 0xffff);
  const lo = ((mid << 16) | (p00 & 0xffff)) >>> 0;
  const hi = (p11 + Math.floor(p01 / 0x10000) + Math.floor(p10 / 0x10000) + (mid >>> 16)) >>> 0;
  return [lo, hi];
}

function mulFlags(c: Cpu, sz: Size, lo: number, overflow: boolean) {
  c.setEager((overflow ? CF | OF : 0) | szp(sz, lo), OSZAPC);
}

function divide(c: Cpu, sz: Size, signed: boolean, src: number) {
  if (src === 0) c.raise('divide error (#DE: division by zero)');
  const m = maskOf(sz);
  let q: number, rem: number;
  if (sz === 32) {
    const lo = c.r[EAX], hi = c.r[EDX];
    if (!signed && hi === 0) {
      q = Math.floor(lo / src);
      rem = lo - q * src;
    } else if (signed && hi === (lo & 0x80000000 ? 0xffffffff : 0)) {
      const d = lo | 0, s = src | 0;
      q = Math.trunc(d / s);
      rem = d - q * s;
    } else {
      // 64-bit dividend: exact via BigInt (rare on this path)
      let d = (BigInt(hi) << 32n) | BigInt(lo);
      let s = BigInt(src);
      if (signed) { d = BigInt.asIntN(64, d); s = BigInt.asIntN(32, s); }
      const bq = d / s;
      if (signed ? bq < -0x80000000n || bq > 0x7fffffffn : bq > 0xffffffffn) c.raise('divide error (#DE: quotient overflow)');
      q = Number(bq);
      rem = Number(d % s);
    }
  } else {
    // 16: DX:AX / r16 -> AX, DX.   8: AX / r8 -> AL, AH.
    let d = sz === 16 ? ((c.r[EDX] & 0xffff) << 16 | (c.r[EAX] & 0xffff)) >>> 0 : c.r[EAX] & 0xffff;
    let s = src;
    if (signed) { d = sz === 16 ? d | 0 : (d << 16) >> 16; s = sext(sz, s); }
    q = Math.trunc(d / s);
    rem = d - q * s;
  }
  const ok = signed ? q >= -(signOf(sz)) && q <= signOf(sz) - 1 : q <= m;
  if (!ok) c.raise('divide error (#DE: quotient overflow)');
  if (sz === 8) c.setR(16, EAX, ((rem & 0xff) << 8) | (q & 0xff));
  else { c.setR(sz, EAX, q >>> 0); c.setR(sz, EDX, rem >>> 0); }
}

function mul1(c: Cpu, sz: Size, signed: boolean, src: number) {
  if (sz === 32) {
    const a = c.r[EAX];
    let [lo, hi] = mulu32(a, src);
    if (signed) hi = (hi - (a & 0x80000000 ? src : 0) - (src & 0x80000000 ? a : 0)) >>> 0;
    c.r[EAX] = lo;
    c.r[EDX] = hi;
    mulFlags(c, 32, lo, signed ? hi !== (lo & 0x80000000 ? 0xffffffff : 0) : hi !== 0);
    return;
  }
  const a = c.getR(sz, EAX);
  const p = signed ? sext(sz, a) * sext(sz, src) : a * src;
  const m = maskOf(sz), lo = p & m, hi = (p >> sz) & m;
  if (sz === 8) c.setR(16, EAX, p & 0xffff);
  else { c.setR(16, EAX, lo); c.setR(16, EDX, hi); }
  mulFlags(c, sz, lo, signed ? p !== sext(sz, lo) : hi !== 0);
}

on([0xf6, 0xf7], (c, op) => {
  const sz = szOf(c, op);
  modrm(c);
  switch (c.reg) {
    case 0: case 1: c.setLogic(sz, (c.readE(sz) & c.fetchImm(sz)) >>> 0); break;
    case 2: c.writeE(sz, ~c.readE(sz) & maskOf(sz)); break;
    case 3: c.writeE(sz, c.setSub(sz, 0, c.readE(sz), 0)); break;
    case 4: mul1(c, sz, false, c.readE(sz)); break;
    case 5: mul1(c, sz, true, c.readE(sz)); break;
    case 6: divide(c, sz, false, c.readE(sz)); break;
    default: divide(c, sz, true, c.readE(sz)); break;
  }
});

/** Truncating signed multiply for imul r,r/m(,imm). */
function imulTrunc(c: Cpu, sz: Size, a: number, b: number): number {
  const sa = sext(sz, a), sb = sext(sz, b);
  let lo: number, overflow: boolean;
  if (sz === 32) {
    lo = Math.imul(sa, sb);
    overflow = sa * sb !== lo; // the double product is exact whenever it fits in int32
  } else {
    const p = sa * sb;
    lo = sext(sz, p & maskOf(sz));
    overflow = p !== lo;
  }
  const r = (lo & maskOf(sz)) >>> 0;
  mulFlags(c, sz, r, overflow);
  return r;
}
on2(0xaf, (c) => {
  const sz = c.opsz;
  modrm(c);
  c.writeG(sz, imulTrunc(c, sz, c.readG(sz), c.readE(sz)));
});
on([0x69, 0x6b], (c, op) => {
  const sz = c.opsz;
  modrm(c);
  const src = c.readE(sz);
  const imm = op === 0x6b ? c.fetchS8() & maskOf(sz) : c.fetchImm(sz);
  c.writeG(sz, imulTrunc(c, sz, src, imm >>> 0));
});

// ------------------------------------------------------------ shifts and rotates
/**
 * Shift/rotate `k` (0 rol 1 ror 2 rcl 3 rcr 4 shl 5 shr 6 sal 7 sar) of an
 * `sz`-bit value by `count`. Returns the new value; leaves value and flags
 * alone when the masked count is 0.
 */
export function shift(c: Cpu, k: number, sz: Size, v: number, count: number): number {
  const n = count & 0x1f;
  if (n === 0) return v;
  const m = maskOf(sz), msb = sz - 1;
  let r: number, cf: number, of: number;
  switch (k) {
    case 0: { // rol
      const s = n % sz;
      r = s ? ((v << s) | (v >>> (sz - s))) & m : v;
      cf = r & 1;
      of = ((r >>> msb) & 1) ^ cf;
      c.setEager((cf ? CF : 0) | (of ? OF : 0), CF | OF);
      return r >>> 0;
    }
    case 1: { // ror
      const s = n % sz;
      r = s ? ((v >>> s) | (v << (sz - s))) & m : v;
      cf = (r >>> msb) & 1;
      of = cf ^ ((r >>> (msb - 1)) & 1);
      c.setEager((cf ? CF : 0) | (of ? OF : 0), CF | OF);
      return r >>> 0;
    }
    case 2: case 3: { // rcl, rcr: rotate through CF, (sz+1)-bit rotation
      const s = sz === 32 ? n : n % (sz + 1);
      if (s === 0) return v;
      cf = c.cf();
      r = v;
      for (let i = 0; i < s; i++) {
        if (k === 2) { const out = (r >>> msb) & 1; r = ((r << 1) | cf) & m; cf = out; }
        else { const out = r & 1; r = ((r >>> 1) | (cf << msb)) & m; cf = out; }
      }
      r >>>= 0;
      of = (((v ^ r) >>> msb) & 1); // QEMU: MSB(src ^ dst); the SDM's value for count 1
      c.setEager((cf ? CF : 0) | (of ? OF : 0), CF | OF);
      return r;
    }
    case 4: case 6: { // shl
      r = ((v << n) & m) >>> 0;
      cf = n <= sz ? (v >>> (sz - n)) & 1 : 0;
      of = ((r >>> msb) & 1) ^ cf;
      break;
    }
    case 5: { // shr
      r = v >>> n;
      cf = (v >>> (n - 1)) & 1;
      of = (((v >>> (n - 1)) ^ r) >>> msb) & 1;
      break;
    }
    default: { // sar
      const sv = sext(sz, v);
      r = ((sv >> n) & m) >>> 0;
      cf = (sv >> (n - 1)) & 1;
      of = 0;
      break;
    }
  }
  c.setEager((cf ? CF : 0) | (of ? OF : 0) | szp(sz, r), OSZAPC); // AF = 0
  return r;
}

// C0 Eb,Ib  C1 Ev,Ib  D0 Eb,1  D1 Ev,1  D2 Eb,CL  D3 Ev,CL
on([0xc0, 0xc1, 0xd0, 0xd1, 0xd2, 0xd3], (c, op) => {
  const sz = szOf(c, op);
  modrm(c);
  const v = c.readE(sz);
  const n = op <= 0xc1 ? c.fetch8() : op <= 0xd1 ? 1 : c.r[1] & 0xff;
  const r = shift(c, c.reg, sz, v, n);
  if (r !== v) c.writeE(sz, r);
});

// ------------------------------------------------------------ sign extension
on(0x98, (c) => { // cbw / cwde
  if (c.opsz === 16) c.setR(16, EAX, sext(8, c.r[EAX] & 0xff) & 0xffff);
  else c.r[EAX] = sext(16, c.r[EAX] & 0xffff);
});
on(0x99, (c) => { // cwd / cdq
  if (c.opsz === 16) c.setR(16, EDX, c.r[EAX] & 0x8000 ? 0xffff : 0);
  else c.r[EDX] = c.r[EAX] & 0x80000000 ? 0xffffffff : 0;
});
