// i386 CPU state: GPRs, EIP, EFLAGS (lazy arithmetic flags), FS base, and the
// fetch/execute loop. Instruction semantics live in ops-*.ts and are reached
// through the dispatch tables in decode.ts. Import the CPU through
// `src/x86/index.ts`, which installs the integer ops.

import { MemFault, type Memory } from './mem';
import { OP1, opsInstalled } from './decode';

export const EAX = 0, ECX = 1, EDX = 2, EBX = 3, ESP = 4, EBP = 5, ESI = 6, EDI = 7;
export const REG_NAMES = ['eax', 'ecx', 'edx', 'ebx', 'esp', 'ebp', 'esi', 'edi'] as const;

export const CF = 0x1, PF = 0x4, AF = 0x10, ZF = 0x40, SF = 0x80;
export const TF = 0x100, IF = 0x200, DF = 0x400, OF = 0x800;
/** The six arithmetic status flags. */
export const OSZAPC = OF | SF | ZF | AF | PF | CF;

/** Lazy-flag producers. */
export const L_ADD = 0, L_SUB = 1, L_LOGIC = 2;

/** PARITY[b] = PF if b has an even number of set bits. */
export const PARITY = new Uint8Array(256);
for (let i = 0; i < 256; i++) {
  let p = 0;
  for (let b = i; b; b >>= 1) p ^= b & 1;
  PARITY[i] = p ? 0 : PF;
}

/** Operand size in bits. */
export type Size = 8 | 16 | 32;
export const maskOf = (sz: Size) => (sz === 32 ? 0xffffffff : sz === 16 ? 0xffff : 0xff);
export const signOf = (sz: Size) => (sz === 32 ? 0x80000000 : sz === 16 ? 0x8000 : 0x80);
/** Sign-extend an `sz`-bit value to a JS int32. */
export const sext = (sz: Size, v: number) => (sz === 32 ? v | 0 : sz === 16 ? (v << 16) >> 16 : (v << 24) >> 24);

export type Handler = (c: Cpu, op: number) => void;
export type StopReason = 'count' | 'stub';

/** The block engine (block.ts) installs itself here; see Cpu.useBlocks. */
let blockEngine: ((c: Cpu, n: number) => StopReason) | null = null;
export const installBlockEngine = (f: (c: Cpu, n: number) => StopReason) => { blockEngine = f; };

if (new Uint8Array(new Uint32Array([1]).buffer)[0] !== 1) throw new Error('x86 interpreter needs a little-endian host');

const hex = (v: number) => '0x' + (v >>> 0).toString(16);

/** A guest-level fault (bad opcode, #DE, int3, unmapped access) with the EIP that raised it. */
export class CpuFault extends Error {
  constructor(message: string, readonly eip: number, readonly cause?: unknown) {
    super(message);
    this.name = 'CpuFault';
  }
}

export class Cpu {
  /** GPRs, indexed EAX..EDI. Writes truncate to 32 bits. */
  readonly r: Uint32Array;
  /**
   * Views of the same register storage for the block engine: `ri` as int32
   * (ri[8] is a constant-zero pseudo-register used for absent base/index),
   * `rw` 16-bit halves (AX = rw[2*i]) and `rb` bytes (AL = rb[0], AH = rb[1]).
   */
  readonly ri: Int32Array;
  readonly rw: Uint16Array;
  readonly rb: Uint8Array;
  /** Run through the pre-decoded block cache (block.ts). False = the plain one-instruction-at-a-time loop. */
  useBlocks = true;
  /** Block-cache state, owned by block.ts. */
  blocks: unknown = null;
  eip = 0;
  fsBase = 0;
  gsBase = 0;
  /** Instructions retired (a `rep` string op counts as one). */
  icount = 0;

  // ---- x87 (semantics in ops-x87.ts). Registers are float64, not 80-bit:
  // see docs/DECTALK-PARITY.md for what that loses.
  /** The 8 data registers, indexed by PHYSICAL register (ST(i) = fpr[(ftop+i)&7]). */
  readonly fpr = new Float64Array(8);
  /** Stack top, 0..7. */
  ftop = 0;
  /** Bit i set = physical register i is empty. The full tag word is derived from the values. */
  fempty = 0xff;
  /** Status word without the TOP field (bits 11-13 are always 0 here). */
  fsw = 0;
  /** Control word. 0x027F is the Windows process default (decision tt-yw9). */
  fcw = 0x027f;

  /** EIP in [stubBase, stubBase+stubSize) stops step() *before* executing. */
  stubBase = 0;
  stubSize = 0;

  // ---- EFLAGS. Bits in `lazy` are computed from (lop, la, lb, lres, lm, lsb);
  // every other bit is in `flags`.
  flags = 0x2;
  lazy = 0;
  lop = 0;
  la = 0;
  lb = 0;
  /** Untruncated result: a+b+cin for L_ADD (may exceed lm), a-b-bin for L_SUB (may be < 0). */
  lres = 0;
  lm = 0;
  lsb = 0;

  // ---- per-instruction decode state (set by the prefix/ModRM decoders)
  /** EIP of the instruction being executed. */
  start = 0;
  opsz: 16 | 32 = 32;
  /** 0, 0xF2 (repne) or 0xF3 (rep/repe). */
  rep = 0;
  /** Segment base added to memory operands: 0, or fsBase/gsBase after a 64/65 prefix. */
  seg = 0;
  mod = 0;
  reg = 0;
  rm = 0;
  /** Effective linear address of the ModRM memory operand (when mod != 3). */
  ea = 0;
  /** ModRM addressing used ESP as base (pop Ev needs to know). */
  eaEspBase = false;

  constructor(readonly mem: Memory) {
    if (!opsInstalled()) throw new Error('x86 ops not installed: import the CPU from src/x86/index.ts');
    const buf = new ArrayBuffer(4 * 9);
    this.r = new Uint32Array(buf, 0, 8);
    this.ri = new Int32Array(buf);
    this.rw = new Uint16Array(buf);
    this.rb = new Uint8Array(buf);
  }

  // ------------------------------------------------------------ execution
  /**
   * Execute up to `n` instructions. Returns 'stub' (with EIP on the stub,
   * nothing executed there) when EIP enters the stub region, else 'count'.
   * Guest faults throw CpuFault with EIP left on the faulting instruction.
   */
  step(n: number): StopReason {
    if (this.useBlocks && blockEngine) return blockEngine(this, n);
    return this.stepInterp(n);
  }

  /** The reference loop: fetch, decode and execute one instruction at a time. */
  stepInterp(n: number): StopReason {
    const mem = this.mem;
    let i = 0;
    try {
      for (; i < n; i++) {
        const eip = this.eip;
        if (((eip - this.stubBase) >>> 0) < this.stubSize) return 'stub';
        this.start = eip;
        this.opsz = 32;
        this.rep = 0;
        this.seg = 0;
        const b = mem.r8(eip);
        this.eip = (eip + 1) >>> 0;
        OP1[b](this, b);
        this.icount++;
      }
    } catch (e) {
      throw this.fault(e);
    }
    return 'count';
  }

  /** Convert an exception from the instruction at `this.start` into a CpuFault, EIP left on it. */
  fault(e: unknown): Error {
    const at = this.start;
    this.eip = at;
    if (e instanceof CpuFault) return e;
    let bytes = '';
    for (let k = 0; k < 8; k++) {
      try { bytes += this.mem.r8((at + k) >>> 0).toString(16).padStart(2, '0'); } catch { break; }
    }
    const what = e instanceof MemFault ? e.message : e instanceof Error ? e.message : String(e);
    return new CpuFault(`${what} at eip=${hex(at)} [${bytes}]`, at, e);
  }

  /** Raise a fault for the current instruction. */
  raise(msg: string): never {
    throw new CpuFault(`${msg} at eip=${hex(this.start)}`, this.start);
  }

  // ------------------------------------------------------------ fetch
  fetch8(): number {
    const v = this.mem.r8(this.eip);
    this.eip = (this.eip + 1) >>> 0;
    return v;
  }
  fetchS8(): number {
    return (this.fetch8() << 24) >> 24;
  }
  fetch16(): number {
    const v = this.mem.r16(this.eip);
    this.eip = (this.eip + 2) >>> 0;
    return v;
  }
  fetch32(): number {
    const v = this.mem.r32(this.eip);
    this.eip = (this.eip + 4) >>> 0;
    return v;
  }
  /** Immediate of the operand size (Iv / Ib). */
  fetchImm(sz: Size): number {
    return sz === 8 ? this.fetch8() : sz === 16 ? this.fetch16() : this.fetch32();
  }

  // ------------------------------------------------------------ registers
  /** 8-bit register by encoding: 0-3 = al cl dl bl, 4-7 = ah ch dh bh. */
  get8(i: number): number {
    return i < 4 ? this.r[i] & 0xff : (this.r[i - 4] >>> 8) & 0xff;
  }
  set8(i: number, v: number): void {
    if (i < 4) this.r[i] = (this.r[i] & 0xffffff00) | (v & 0xff);
    else this.r[i - 4] = (this.r[i - 4] & 0xffff00ff) | ((v & 0xff) << 8);
  }
  getR(sz: Size, i: number): number {
    return sz === 32 ? this.r[i] : sz === 16 ? this.r[i] & 0xffff : this.get8(i);
  }
  setR(sz: Size, i: number, v: number): void {
    if (sz === 32) this.r[i] = v;
    else if (sz === 16) this.r[i] = (this.r[i] & 0xffff0000) | (v & 0xffff);
    else this.set8(i, v);
  }

  // ------------------------------------------------------------ memory by size
  rd(sz: Size, a: number): number {
    return sz === 32 ? this.mem.r32(a) : sz === 16 ? this.mem.r16(a) : this.mem.r8(a);
  }
  wr(sz: Size, a: number, v: number): void {
    if (sz === 32) this.mem.w32(a, v);
    else if (sz === 16) this.mem.w16(a, v);
    else this.mem.w8(a, v);
  }

  // ------------------------------------------------------------ ModRM operands
  // (valid after decode.modrm(c))
  readE(sz: Size): number {
    return this.mod === 3 ? this.getR(sz, this.rm) : this.rd(sz, this.ea);
  }
  writeE(sz: Size, v: number): void {
    if (this.mod === 3) this.setR(sz, this.rm, v);
    else this.wr(sz, this.ea, v);
  }
  readG(sz: Size): number {
    return this.getR(sz, this.reg);
  }
  writeG(sz: Size, v: number): void {
    this.setR(sz, this.reg, v);
  }

  // ------------------------------------------------------------ stack
  push32(v: number): void {
    const sp = (this.r[ESP] - 4) >>> 0;
    this.mem.w32(sp, v);
    this.r[ESP] = sp;
  }
  pop32(): number {
    const v = this.mem.r32(this.r[ESP]);
    this.r[ESP] = this.r[ESP] + 4;
    return v;
  }
  push(sz: 16 | 32, v: number): void {
    if (sz === 32) return this.push32(v);
    const sp = (this.r[ESP] - 2) >>> 0;
    this.mem.w16(sp, v);
    this.r[ESP] = sp;
  }
  pop(sz: 16 | 32): number {
    if (sz === 32) return this.pop32();
    const v = this.mem.r16(this.r[ESP]);
    this.r[ESP] = this.r[ESP] + 2;
    return v;
  }

  // ------------------------------------------------------------ flags
  /** a + b + cin, setting OSZAPC lazily. Returns the truncated result. */
  setAdd(sz: Size, a: number, b: number, cin: number): number {
    const m = maskOf(sz);
    this.lop = L_ADD; this.la = a; this.lb = b; this.lres = a + b + cin;
    this.lm = m; this.lsb = signOf(sz); this.lazy = OSZAPC;
    return (this.lres & m) >>> 0;
  }
  /** a - b - bin, setting OSZAPC lazily. Returns the truncated result. */
  setSub(sz: Size, a: number, b: number, bin: number): number {
    const m = maskOf(sz);
    this.lop = L_SUB; this.la = a; this.lb = b; this.lres = a - b - bin;
    this.lm = m; this.lsb = signOf(sz); this.lazy = OSZAPC;
    return (this.lres & m) >>> 0;
  }
  /** Result of a logic op: CF=OF=AF=0, SZP from r. */
  setLogic(sz: Size, r: number): number {
    this.lop = L_LOGIC; this.la = 0; this.lb = 0; this.lres = r;
    this.lm = maskOf(sz); this.lsb = signOf(sz); this.lazy = OSZAPC;
    return r;
  }
  /** inc/dec: like add/sub by 1 but CF is preserved. */
  setIncDec(sz: Size, a: number, dec: boolean): number {
    this.commitCF();
    const r = dec ? this.setSub(sz, a, 1, 0) : this.setAdd(sz, a, 1, 0);
    this.lazy = OSZAPC & ~CF;
    return r;
  }
  /** Set the flags in `mask` to `bits` eagerly. */
  setEager(bits: number, mask: number): void {
    if (this.lazy & ~mask) this.commit();
    else this.lazy = 0;
    this.flags = (this.flags & ~mask) | (bits & mask);
  }
  commitCF(): void {
    if (this.lazy & CF) {
      this.flags = (this.flags & ~CF) | this.cf();
      this.lazy &= ~CF;
    }
  }
  /** Fold all lazy flags into `flags`. */
  commit(): void {
    if (this.lazy) {
      this.flags = this.getFlags();
      this.lazy = 0;
    }
  }
  /** Full EFLAGS value. */
  getFlags(): number {
    const lz = this.lazy;
    if (!lz) return this.flags;
    let f = this.flags & ~lz;
    if (lz & CF && this.cf()) f |= CF;
    if (lz & PF) f |= this.pf();
    if (lz & AF && this.af()) f |= AF;
    if (lz & ZF && this.zf()) f |= ZF;
    if (lz & SF && this.sf()) f |= SF;
    if (lz & OF && this.of()) f |= OF;
    return f;
  }
  setFlags(v: number): void {
    this.flags = (v | 0x2) >>> 0;
    this.lazy = 0;
  }

  cf(): number {
    if (!(this.lazy & CF)) return this.flags & CF;
    if (this.lop === L_ADD) return this.lres > this.lm ? 1 : 0;
    if (this.lop === L_SUB) return this.lres < 0 ? 1 : 0;
    return 0;
  }
  zf(): boolean {
    return this.lazy & ZF ? (this.lres & this.lm) === 0 : (this.flags & ZF) !== 0;
  }
  sf(): boolean {
    return this.lazy & SF ? (this.lres & this.lsb) !== 0 : (this.flags & SF) !== 0;
  }
  of(): boolean {
    if (!(this.lazy & OF)) return (this.flags & OF) !== 0;
    const a = this.la, b = this.lb, r = this.lres;
    if (this.lop === L_ADD) return ((a ^ r) & (b ^ r) & this.lsb) !== 0;
    if (this.lop === L_SUB) return ((a ^ b) & (a ^ r) & this.lsb) !== 0;
    return false;
  }
  pf(): number {
    return this.lazy & PF ? PARITY[this.lres & 0xff] : this.flags & PF;
  }
  af(): boolean {
    if (!(this.lazy & AF)) return (this.flags & AF) !== 0;
    return this.lop !== L_LOGIC && ((this.la ^ this.lb ^ this.lres) & 0x10) !== 0;
  }

  // ------------------------------------------------------------ x87 state words
  /** FPU status word including TOP. */
  getFSW(): number {
    return (this.fsw & ~0x3800) | (this.ftop << 11);
  }
  setFSW(v: number): void {
    this.ftop = (v >> 11) & 7;
    this.fsw = v & 0xc7ff;
  }
  /** Full 16-bit tag word by physical register: 00 valid, 01 zero, 10 special (NaN/Inf), 11 empty. */
  getFTag(): number {
    let t = 0;
    for (let i = 0; i < 8; i++) {
      const v = this.fpr[i];
      const tag = this.fempty & (1 << i) ? 3 : v === 0 ? 1 : Number.isFinite(v) ? 0 : 2;
      t |= tag << (2 * i);
    }
    return t;
  }
  /** Only the empty/non-empty distinction is kept; the other tags follow from the values. */
  setFTag(v: number): void {
    let e = 0;
    for (let i = 0; i < 8; i++) if (((v >> (2 * i)) & 3) === 3) e |= 1 << i;
    this.fempty = e;
  }

  /** Jcc/SETcc condition 0..15 (o no b ae e ne be a s ns p np l ge le g). */
  cond(cc: number): boolean {
    let t: boolean;
    switch (cc >> 1) {
      case 0: t = this.of(); break;
      case 1: t = this.cf() !== 0; break;
      case 2: t = this.zf(); break;
      case 3: t = this.cf() !== 0 || this.zf(); break;
      case 4: t = this.sf(); break;
      case 5: t = this.pf() !== 0; break;
      case 6: t = this.sf() !== this.of(); break;
      default: t = this.zf() || this.sf() !== this.of(); break;
    }
    return cc & 1 ? !t : t;
  }
}
