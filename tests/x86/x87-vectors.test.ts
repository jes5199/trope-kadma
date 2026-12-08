// Unicorn x87 vectors (tests/vectors/x87.json, see its README).
// Same contract as int-vectors.test.ts (registers, EFLAGS under flagMask, every
// byte of the data+stack region), plus the FPU: ST(0..7) as float64 (loaded from
// the authoritative 80-bit `raw`), TOP, the full tag word, the status word under
// swMask, and the control word.
//
// The exact set must pass 100%. The stress set (`stress: true`) is reported,
// not gated: mismatch count and max ULP go to docs/DECTALK-PARITY.md.

import { readFileSync } from 'node:fs';
import { Cpu, Memory, REG_NAMES } from '../../src/x86';

interface MemRec { addr: number; hex: string }
type StVal = number | string | null;
interface Fpu { cw: number; sw: number; tag: number; top: number; st: StVal[]; raw: (string | null)[] }
interface Vec {
  id: string;
  asm: string;
  bytes: string;
  pre: { regs: Record<string, number>; mem: MemRec[]; fpu: Fpu };
  post: { regs: Record<string, number>; mem: MemRec[]; fpu: Fpu };
  flagMask: number;
  swMask: number;
  fsBase?: number;
  stress?: boolean;
}

const file = JSON.parse(readFileSync('tests/vectors/x87.json', 'utf8')) as {
  meta: { layout: { code: number; data: number; stack: number; regionEnd: number } };
  vectors: Vec[];
};
const { code: CODE, data: DATA, regionEnd: END } = file.meta.layout;

const unhex = (h: string) => Uint8Array.from(h.match(/../g) ?? [], (b) => parseInt(b, 16));
const h32 = (v: number) => '0x' + (v >>> 0).toString(16).padStart(8, '0');
const h16 = (v: number) => '0x' + (v >>> 0).toString(16).padStart(4, '0');

/** 80-bit extended (20 hex digits: sign|exp15, then the 64-bit mantissa with explicit J) → nearest float64. */
export function f80ToF64(hex: string): number {
  const se = parseInt(hex.slice(0, 4), 16);
  const mant = BigInt('0x' + hex.slice(4));
  const sign = se & 0x8000 ? -1 : 1, exp = se & 0x7fff;
  if (exp === 0x7fff) return (mant & ((1n << 63n) - 1n)) === 0n ? sign * Infinity : NaN;
  if (mant === 0n) return sign * 0;
  const E = (exp === 0 ? 1 : exp) - 16383 - 63; // value = mant * 2^E
  const lead = E + mant.toString(2).length - 1; // exponent of the leading 1
  const s = Math.max(lead - 52, -1074) - E; // bits to drop for float64 (incl. subnormal)
  let q = mant;
  if (s > 0) {
    const b = BigInt(s);
    q = mant >> b;
    const rem = mant & ((1n << b) - 1n), half = 1n << (b - 1n);
    if (rem > half || (rem === half && (q & 1n))) q += 1n;
  }
  return sign * Number(q) * 2 ** (E + Math.max(s, 0));
}

const stNum = (v: StVal): number | null =>
  v === null ? null : typeof v === 'number' ? v : v === 'NaN' ? NaN : v === '-Infinity' ? -Infinity : Infinity;

const bits64 = (x: number): bigint => {
  const dv = new DataView(new ArrayBuffer(8));
  dv.setFloat64(0, x);
  const b = dv.getBigUint64(0);
  return b >> 63n ? -(b & ((1n << 63n) - 1n)) : b; // monotone signed ordering
};
/** Distance in float64 ULPs (0 when both are NaN). */
export function ulpDiff(a: number, b: number): number {
  if (Number.isNaN(a) || Number.isNaN(b)) return Number.isNaN(a) && Number.isNaN(b) ? 0 : Infinity;
  const d = bits64(a) - bits64(b);
  return Number(d < 0n ? -d : d);
}
const same = (a: number, b: number) => Object.is(a, b) || (Number.isNaN(a) && Number.isNaN(b));

const mem = new Memory(0x4000);
mem.map(CODE, 0x1000, 'code');
mem.map(DATA, END - DATA, 'data+stack');
const cpu = new Cpu(mem);

interface Result { errs: string[]; maxUlp: number }

/** Run one vector; return its mismatches (empty = pass) and the worst ST ULP distance. */
export function runVector(v: Vec): Result {
  mem.write(CODE, new Uint8Array(0x1000));
  mem.write(DATA, new Uint8Array(END - DATA));
  mem.write(CODE, unhex(v.bytes));
  for (const m of v.pre.mem) mem.write(m.addr, unhex(m.hex));
  const before = mem.read(DATA, END - DATA);

  REG_NAMES.forEach((n, i) => { cpu.r[i] = v.pre.regs[n]; });
  cpu.eip = v.pre.regs.eip;
  cpu.setFlags(v.pre.regs.eflags);
  cpu.fsBase = v.fsBase ?? 0;
  const pf = v.pre.fpu;
  cpu.fcw = pf.cw;
  cpu.setFSW(pf.sw);
  if (cpu.ftop !== pf.top) throw new Error(`${v.id}: pre.sw TOP != pre.top`);
  cpu.setFTag(pf.tag);
  cpu.fpr.fill(0);
  for (let i = 0; i < 8; i++) {
    const raw = pf.raw[i];
    const p = (pf.top + i) & 7;
    if ((raw === null) !== !!(cpu.fempty & (1 << p))) throw new Error(`${v.id}: pre tag/raw disagree at ST(${i})`);
    if (raw !== null) cpu.fpr[p] = f80ToF64(raw);
  }
  if (cpu.getFTag() !== pf.tag) throw new Error(`${v.id}: pre tag ${h16(pf.tag)} not reproducible: ${h16(cpu.getFTag())}`);

  const errs: string[] = [];
  let maxUlp = 0;
  try {
    cpu.step(1);
  } catch (e) {
    return { errs: [`threw: ${(e as Error).message}`], maxUlp: Infinity };
  }

  for (const [i, n] of REG_NAMES.entries()) {
    const want = v.post.regs[n] ?? v.pre.regs[n];
    if (cpu.r[i] !== want) errs.push(`${n}: got ${h32(cpu.r[i])} want ${h32(want)}`);
  }
  if (cpu.eip !== v.post.regs.eip) errs.push(`eip: got ${h32(cpu.eip)} want ${h32(v.post.regs.eip)}`);
  const fl = cpu.getFlags(), wantFl = v.post.regs.eflags;
  if ((fl ^ wantFl) & v.flagMask) errs.push(`eflags: got ${h32(fl)} want ${h32(wantFl)} (mask ${h32(v.flagMask)})`);

  // ---- FPU
  const q = v.post.fpu;
  if (cpu.fcw !== q.cw) errs.push(`cw: got ${h16(cpu.fcw)} want ${h16(q.cw)}`);
  const sw = cpu.getFSW();
  if ((sw ^ q.sw) & v.swMask) errs.push(`sw: got ${h16(sw)} want ${h16(q.sw)} (mask ${h16(v.swMask)})`);
  if (cpu.ftop !== q.top) errs.push(`top: got ${cpu.ftop} want ${q.top}`);
  const tag = cpu.getFTag();
  if (tag !== q.tag) errs.push(`tag: got ${h16(tag)} want ${h16(q.tag)}`);
  for (let i = 0; i < 8; i++) {
    const p = (cpu.ftop + i) & 7;
    const got = cpu.fempty & (1 << p) ? null : cpu.fpr[p];
    const raw = q.raw[i];
    const want = raw === null ? null : f80ToF64(raw);
    if (want !== null && !same(want, stNum(q.st[i])!)) throw new Error(`${v.id}: post st[${i}] != double(raw)`);
    if (got === null || want === null) {
      if (got !== want) errs.push(`ST(${i}): got ${got} want ${want}`);
    } else if (!same(got, want)) {
      const u = ulpDiff(got, want);
      maxUlp = Math.max(maxUlp, u);
      errs.push(`ST(${i}): got ${got} want ${want} (raw ${raw}, ${u} ulp)`);
    }
  }

  const expect = before.slice();
  for (const m of v.post.mem) expect.set(unhex(m.hex), m.addr - DATA);
  const after = mem.read(DATA, END - DATA);
  for (let k = 0; k < expect.length; k++) {
    if (after[k] !== expect[k]) {
      errs.push(`mem[${h32(DATA + k)}]: got ${after[k].toString(16)} want ${expect[k].toString(16)}`);
      if (errs.length > 12) break;
    }
  }
  return { errs, maxUlp };
}

const exact = file.vectors.filter((v) => !v.stress);
const stress = file.vectors.filter((v) => v.stress);

describe('x87.json Unicorn vectors', () => {
  it('has the expected vector counts', () => {
    expect(exact.length).toBe(2016);
    expect(stress.length).toBe(672);
  });

  describe('exact set (gated)', () => {
    it.each(exact.map((v) => [v.id, v.asm, v] as const))('%s  %s', (id, asm, v) => {
      const { errs } = runVector(v);
      if (errs.length) throw new Error(`vector ${id} (${asm}) [${v.bytes}]:\n  ${errs.join('\n  ')}`);
    });
  });

  it('stress set (reported, not gated)', () => {
    let bad = 0, maxUlp = 0, stUlpMismatch = 0, other = 0;
    const byOp = new Map<string, number>();
    const lines: string[] = [];
    for (const v of stress) {
      const r = runVector(v);
      if (!r.errs.length) continue;
      bad++;
      if (Number.isFinite(r.maxUlp)) maxUlp = Math.max(maxUlp, r.maxUlp);
      if (r.errs.every((e) => e.startsWith('ST('))) stUlpMismatch++;
      else other++;
      const op = v.asm.split(' ')[0];
      byOp.set(op, (byOp.get(op) ?? 0) + 1);
      const cw = v.pre.fpu.cw;
      lines.push(`  ${v.id} cw=${h16(cw)} pc=${(cw >> 8) & 3} rc=${(cw >> 10) & 3}: ${r.errs.join('; ')}`);
    }
    const ops = [...byOp].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k}=${n}`).join(' ');
    console.log(
      `x87 stress: ${stress.length - bad}/${stress.length} match, ${bad} mismatch ` +
        `(${stUlpMismatch} ST-value only, ${other} other), max ST ulp ${maxUlp}\n  by op: ${ops}\n` +
        (process.env.X87_STRESS_DETAIL ? lines.join('\n') : '  (set X87_STRESS_DETAIL=1 for the list)'),
    );
  });
});

describe('x87 helpers', () => {
  it('f80ToF64 rounds to nearest-even, handles specials and subnormals', () => {
    expect(f80ToF64('3fff8000000000000000')).toBe(1);
    expect(f80ToF64('bfff8000000000000000')).toBe(-1);
    expect(Object.is(f80ToF64('80000000000000000000'), -0)).toBe(true);
    expect(f80ToF64('7fff8000000000000000')).toBe(Infinity);
    expect(f80ToF64('7fffc000000000000000')).toBeNaN();
    // 1 + 2^-53 (a tie) → 1 (even); 1 + 2^-53 + 2^-63 → 1 + 2^-52
    expect(f80ToF64('3fff8000000000000400')).toBe(1);
    expect(f80ToF64('3fff8000000000000401')).toBe(1 + 2 ** -52);
    expect(f80ToF64('3fff8000000000000c00')).toBe(1 + 2 ** -51); // 1+3*2^-53: tie, odd → up
    // 2^-1074 (smallest subnormal) and half of it with a sticky bit
    expect(f80ToF64((16383 - 1074).toString(16).padStart(4, '0') + '8000000000000000')).toBe(2 ** -1074);
    expect(f80ToF64((16383 - 1075).toString(16).padStart(4, '0') + '8000000000000001')).toBe(2 ** -1074);
  });
  it('ulpDiff', () => {
    expect(ulpDiff(1, 1 + 2 ** -52)).toBe(1);
    expect(ulpDiff(-0, 0)).toBe(0);
    expect(ulpDiff(2 ** -1074, -(2 ** -1074))).toBe(2);
  });
});
