// Pre-decoded basic-block engine (still an interpreter: no code generation).
//
// The first time EIP reaches an address, compileBlock() decodes the straight-
// line run of instructions starting there, up to and including the first
// control transfer (or MAX_BLOCK instructions), into instruction records
// ("slots": parallel Int32Arrays) with every operand already decoded:
// registers as indices into the register views, memory operands as
// base/index/scale/disp (absent base/index = the constant-zero register 8),
// immediates and branch targets as constants. Running a block is one call of
// exec(), a loop over its slots with a switch on the slot kind: no fetch, no
// prefix or ModRM decode, no per-instruction EIP/prefix bookkeeping, no calls
// for the common instructions.
//
// Instructions without a fast case run through the reference interpreter
// (OP1 dispatch from their start address): GEN slots. A GEN instruction whose
// length is known and which cannot branch stays inside the block; anything
// else (branches, unknown or undecodable bytes) ends the block.
//
// Flags: the fast cases produce the same lazy-flag state as ops-*.ts. Within
// a block, a flag-producing instruction whose flags are all overwritten
// before any instruction reads them (backward liveness over the block; the
// block's exit counts as reading everything) computes only its value. So the
// architectural flags are exact at every block boundary. A step() budget that
// ends INSIDE a block runs that block's exact encoding instead (every flag
// computed), so flags are exact at every instruction a caller can observe.
// After a guest fault mid-block, flags of the faulting block may be stale.
//
// Self-modifying code: every page a block was decoded from is write-guarded
// (Memory.ptw). The first guest or host write through Memory to such a page
// drops all blocks decoded from it. Writes that bypass Memory's accessors
// (direct `mem.u8` stores) are not seen.

import { type Cpu, type Size, type StopReason, installBlockEngine, PARITY } from './cpu';
import { OP1 } from './decode';
import { shift } from './ops-alu';
import { f32FromBits, f32Bits, f64FromBits, roundF32, stInt, arith, compare } from './ops-x87';

const CF = 0x1, PF = 0x4, AF = 0x10, ZF = 0x40, SF = 0x80, OF = 0x800;
const ALL = OF | SF | ZF | AF | PF | CF;
const L_ADD = 0, L_SUB = 1, L_LOGIC = 2;
const ZERO = 8; // ri[8] is always 0
const MAX_BLOCK = 64;

/** Flags read by Jcc/SETcc condition cc>>1. */
const COND_READS = [OF, CF, ZF, CF | ZF, SF, PF, SF | OF, ZF | SF | OF];

// ------------------------------------------------------------ static decode
interface Dec {
  start: number;
  next: number;
  /** first opcode byte after prefixes; 0x100 | b for 0F b */
  op: number;
  opsz: 16 | 32;
  rep: number;
  /** a 64/65 (fs/gs) segment prefix is present */
  segPrefix: boolean;
  /** 67 prefix seen (not supported: generic op raises) */
  addr16: boolean;
  // ModRM (when hasModrm)
  hasModrm: boolean;
  mod: number;
  reg: number;
  rm: number;
  B: number;
  X: number;
  S: number;
  D: number;
  imm: number;
  /** ends the block (may change EIP) */
  term: boolean;
  /** the length could not be determined: generic terminator, decoding stops */
  unknown: boolean;
}

const s8 = (v: number) => (v << 24) >> 24;
const s16 = (v: number) => (v << 16) >> 16;

/** Opcodes with a ModRM byte (one-byte map), as implemented in ops-*.ts. */
const MODRM1 = new Uint8Array(256);
for (let k = 0; k < 8; k++) for (let j = 0; j < 4; j++) MODRM1[k * 8 + j] = 1;
for (const o of [0x69, 0x6b, 0x80, 0x81, 0x82, 0x83, 0x84, 0x85, 0x86, 0x87, 0x88, 0x89, 0x8a, 0x8b, 0x8d, 0x8f,
  0xc0, 0xc1, 0xc6, 0xc7, 0xd0, 0xd1, 0xd2, 0xd3, 0xd8, 0xd9, 0xda, 0xdb, 0xdc, 0xdd, 0xde, 0xdf, 0xf6, 0xf7, 0xfe, 0xff]) MODRM1[o] = 1;
/** Immediate size of one-byte opcodes: 1, 2, 3, 4, or 9 = operand size; 0 none. */
const IMM1 = new Uint8Array(256);
for (let k = 0; k < 8; k++) { IMM1[k * 8 + 4] = 1; IMM1[k * 8 + 5] = 9; }
for (const o of [0x6a, 0x6b, 0x70, 0x71, 0x72, 0x73, 0x74, 0x75, 0x76, 0x77, 0x78, 0x79, 0x7a, 0x7b, 0x7c, 0x7d, 0x7e, 0x7f,
  0x80, 0x82, 0x83, 0xa8, 0xc0, 0xc1, 0xc6, 0xcd, 0xe0, 0xe1, 0xe2, 0xe3, 0xeb]) IMM1[o] = 1;
for (let o = 0xb0; o <= 0xb7; o++) IMM1[o] = 1;
for (let o = 0xb8; o <= 0xbf; o++) IMM1[o] = 9;
for (const o of [0x68, 0x69, 0x81, 0xa9, 0xc7]) IMM1[o] = 9;
for (const o of [0xa0, 0xa1, 0xa2, 0xa3, 0xe8, 0xe9]) IMM1[o] = 4;
IMM1[0xc2] = 2;
IMM1[0xc8] = 3;
/** One-byte opcodes implemented by ops-*.ts (others raise: treated as unknown). */
const KNOWN1 = new Uint8Array(256);
for (let k = 0; k < 8; k++) for (let j = 0; j < 6; j++) KNOWN1[k * 8 + j] = 1;
for (let o = 0x40; o <= 0x61; o++) KNOWN1[o] = 1;
for (let o = 0x68; o <= 0x6b; o++) KNOWN1[o] = 1;
for (let o = 0x70; o <= 0x8b; o++) KNOWN1[o] = 1;
for (let o = 0x8d; o <= 0xbf; o++) KNOWN1[o] = 1;
KNOWN1[0x9a] = 0; // far call
for (const o of [0x8f, 0xc0, 0xc1, 0xc2, 0xc3, 0xc6, 0xc7, 0xc8, 0xc9, 0xd0, 0xd1, 0xd2, 0xd3,
  0xd8, 0xd9, 0xda, 0xdb, 0xdc, 0xdd, 0xde, 0xdf, 0xe0, 0xe1, 0xe2, 0xe3, 0xe8, 0xe9, 0xeb,
  0xf5, 0xf6, 0xf7, 0xf8, 0xf9, 0xfa, 0xfb, 0xfc, 0xfd, 0xfe, 0xff]) KNOWN1[o] = 1;
/** One-byte opcodes that (may) transfer control. */
const BRANCH1 = new Uint8Array(256);
for (let o = 0x70; o <= 0x7f; o++) BRANCH1[o] = 1;
for (const o of [0xc2, 0xc3, 0xcc, 0xcd, 0xe0, 0xe1, 0xe2, 0xe3, 0xe8, 0xe9, 0xeb, 0xf4]) BRANCH1[o] = 1;

function decode(c: Cpu, a: number): Dec {
  const mem = c.mem;
  const start = a;
  const d: Dec = {
    start, next: 0, op: 0, opsz: 32, rep: 0, segPrefix: false, addr16: false,
    hasModrm: false, mod: 3, reg: 0, rm: 0, B: ZERO, X: ZERO, S: 0, D: 0, imm: 0, term: false, unknown: false,
  };
  let b = mem.r8(a);
  for (let np = 0; ; np++) {
    if (np > 14) { d.unknown = true; return d; }
    if (b === 0x66) d.opsz = 16;
    else if (b === 0xf2 || b === 0xf3) d.rep = b;
    else if (b === 0x64 || b === 0x65) d.segPrefix = true;
    else if (b === 0x67) d.addr16 = true;
    else if (!(b === 0xf0 || b === 0x26 || b === 0x2e || b === 0x36 || b === 0x3e)) break;
    a = (a + 1) >>> 0;
    b = mem.r8(a);
  }
  a = (a + 1) >>> 0;
  let immSize: number;
  if (b === 0x0f) {
    const b2 = mem.r8(a);
    a = (a + 1) >>> 0;
    d.op = 0x100 | b2;
    if (b2 >= 0x80 && b2 <= 0x8f) { d.term = true; immSize = 4; }
    else if ((b2 >= 0x90 && b2 <= 0x9f) || b2 === 0xaf || b2 === 0xb6 || b2 === 0xb7 || b2 === 0xbe || b2 === 0xbf) { d.hasModrm = true; immSize = 0; }
    else { d.unknown = true; return d; }
  } else {
    d.op = b;
    if (!KNOWN1[b] || d.addr16) { d.unknown = true; return d; }
    d.hasModrm = MODRM1[b] === 1;
    immSize = IMM1[b] === 9 ? d.opsz >> 3 : IMM1[b];
    d.term = BRANCH1[b] === 1;
  }
  if (d.hasModrm) {
    const m = mem.r8(a);
    a = (a + 1) >>> 0;
    d.mod = m >> 6; d.reg = (m >> 3) & 7; d.rm = m & 7;
    if (d.mod !== 3) {
      if (d.rm === 4) {
        const sib = mem.r8(a);
        a = (a + 1) >>> 0;
        const base = sib & 7, idx = (sib >> 3) & 7;
        if (base === 5 && d.mod === 0) { d.D = mem.r32(a) | 0; a = (a + 4) >>> 0; }
        else d.B = base;
        if (idx !== 4) { d.X = idx; d.S = sib >> 6; }
      } else if (d.rm === 5 && d.mod === 0) {
        d.D = mem.r32(a) | 0; a = (a + 4) >>> 0;
      } else d.B = d.rm;
      if (d.mod === 1) { d.D = (d.D + s8(mem.r8(a))) | 0; a = (a + 1) >>> 0; }
      else if (d.mod === 2) { d.D = (d.D + (mem.r32(a) | 0)) | 0; a = (a + 4) >>> 0; }
    }
    // group ops whose immediate / branching depends on /reg
    if (d.op === 0xf6 || d.op === 0xf7) {
      if (d.reg <= 1) immSize = d.op === 0xf6 ? 1 : d.opsz >> 3;
    } else if (d.op === 0xff) {
      if (d.reg === 2 || d.reg === 4) d.term = true;
      else if (d.reg !== 0 && d.reg !== 1 && d.reg !== 6) { d.unknown = true; return d; }
    }
  }
  if (immSize === 1) d.imm = mem.r8(a);
  else if (immSize === 2) d.imm = mem.r16(a);
  else if (immSize === 3) d.imm = mem.r16(a) | (mem.r8((a + 2) >>> 0) << 16);
  else if (immSize === 4) d.imm = mem.r32(a);
  d.next = (a + immSize) >>> 0;
  return d;
}

// ------------------------------------------------------------ instruction records
// A decoded instruction is one "slot": the same index into each field array of
// the cache's Slots. KIND selects the case in exec(); the meaning of the other
// fields depends on it (see the case). Register operands are pre-scaled to the
// view they index: r/ri (32-bit: reg), rw (16-bit: 2*reg), rb (8-bit: RB[reg]).

const enum K {
  GEN, // reference interpreter from START; AUX&1 = may branch (ends the block)
  MOV_RR32, MOV_RM32, MOV_MR32, MOV_RR16, MOV_RM16, MOV_MR16, MOV_RR8, MOV_RM8, MOV_MR8,
  MOV_RI32, MOV_RI16, MOV_RI8, MOV_MI32, MOV_MI16, MOV_MI8, LEA,
  MOVSX16_R, MOVSX16_M, MOVZX16_R, MOVZX16_M, MOVSX8_R, MOVSX8_M, MOVZX8_R, MOVZX8_M,
  ALU_RR32, ALU_RM32, ALU_MR32, ALU_RI32, ALU_MI32,
  ALU_RR16, ALU_RM16, ALU_MR16, ALU_RI16, ALU_MI16,
  ALU_RR8, ALU_RM8, ALU_MR8, ALU_RI8, ALU_MI8,
  INC_R32, INC_M32, INC_R16, INC_M16, INC_R8, INC_M8,
  IMUL_RR, IMUL_RM, IMUL_RRI, IMUL_RMI,
  SHF_R32, SHF_M32, SHF_R16, SHF_M16, SHF_R8, SHF_M8,
  NOT_R32, NEG_R32,
  PUSH_R, PUSH_I, PUSH_M, POP_R, LEAVE, CWDE, CDQ, NOP,
  JCC, JMP, CALL, CALL_R, CALL_M, JMP_R, JMP_M, RET,
  SETCC_R, SETCC_M,
  FX, // x87: AUX = FX_* sub-op | reg<<8 | FX_POP; E = rm (ST(i)); falls back to GEN on a stack fault
  WAIT,
}

// AUX bits
const A_K = 7; // ALU / shift kind, or condition code (& 15) for JCC/SETCC
const A_FLAGS = 0x100; // compute flags (else value only)
const A_WRITE = 0x200; // ALU: store the result (not cmp/test)
const A_DEC = 0x400; // INC_*: decrement
const A_CL = 0x800; // SHF_*: count from CL (else IMM)
const A_TERM = 1; // GEN: ends the block

interface Slots {
  cap: number;
  n: number;
  /** MF = base | index << 4 | scale << 8 (base/index 8 = none) */
  KIND: Int32Array; R: Int32Array; E: Int32Array; MF: Int32Array;
  MD: Int32Array; IMM: Int32Array; AUX: Int32Array; NEXT: Int32Array; TGT: Int32Array; START: Int32Array;
  /** set by exec when an instruction throws: its slot */
  fp: number;
}
const FIELDS = ['KIND', 'R', 'E', 'MF', 'MD', 'IMM', 'AUX', 'NEXT', 'TGT', 'START'] as const;
const MAX_SLOTS = 1 << 18;

function newSlots(cap: number): Slots {
  const s = { cap, n: 0, fp: 0 } as Slots;
  for (const f of FIELDS) s[f] = new Int32Array(cap);
  return s;
}

/** 8-bit register encoding i -> byte index in rb. */
const RB = [0, 4, 8, 12, 1, 5, 9, 13];

interface Enc { kind: K; R: number; E: number; IMM: number; AUX: number; TGT: number; reads: number; writes: number }

/**
 * Encode one decoded instruction. `live` = flags read after it before being
 * overwritten. Returns null for the generic path.
 */
function encode(d: Dec, live: number): Enc | null {
  if (d.unknown || d.segPrefix || d.rep) return null;
  const op = d.op, sz16 = d.opsz === 16, mem = d.mod !== 3;
  const szv = d.opsz;
  const e = (kind: K, R = 0, E = 0, IMM = 0, AUX = 0, reads = 0, writes = 0, TGT = 0): Enc => ({ kind, R, E, IMM, AUX, TGT, reads, writes });
  /** register index pre-scaled for size */
  const ix = (sz: number, i: number) => (sz === 32 ? i : sz === 16 ? 2 * i : RB[i]);
  const flagsFor = (w: number) => ((live & w) !== 0 ? A_FLAGS : 0);
  const sized = (sz: number, k32: K, k16: K, k8: K) => (sz === 32 ? k32 : sz === 16 ? k16 : k8);

  // ---- ALU r/m and accumulator forms (00-3d)
  if (op < 0x40 && (op & 7) < 6) {
    const k = op >> 3;
    if (k === 2 || k === 3) return null; // adc/sbb
    const sz = op & 1 ? szv : 8;
    const aux = k | flagsFor(ALL) | (k === 7 ? 0 : A_WRITE);
    switch (op & 7) {
      case 0: case 1: // E op= G
        return mem ? e(sized(sz, K.ALU_MR32, K.ALU_MR16, K.ALU_MR8), ix(sz, d.reg), 0, 0, aux, 0, ALL)
          : e(sized(sz, K.ALU_RR32, K.ALU_RR16, K.ALU_RR8), ix(sz, d.rm), ix(sz, d.reg), 0, aux, 0, ALL);
      case 2: case 3: // G op= E
        return mem ? e(sized(sz, K.ALU_RM32, K.ALU_RM16, K.ALU_RM8), ix(sz, d.reg), 0, 0, aux, 0, ALL)
          : e(sized(sz, K.ALU_RR32, K.ALU_RR16, K.ALU_RR8), ix(sz, d.reg), ix(sz, d.rm), 0, aux, 0, ALL);
      default:
        return e(sized(sz, K.ALU_RI32, K.ALU_RI16, K.ALU_RI8), ix(sz, 0), 0, d.imm, aux, 0, ALL);
    }
  }

  switch (op) {
    case 0x80: case 0x81: case 0x82: case 0x83: {
      const k = d.reg;
      if (k === 2 || k === 3) return null;
      const sz = op === 0x81 || op === 0x83 ? szv : 8;
      const imm = op === 0x83 ? s8(d.imm) & MASK(sz) : d.imm;
      const aux = k | flagsFor(ALL) | (k === 7 ? 0 : A_WRITE);
      return mem ? e(sized(sz, K.ALU_MI32, K.ALU_MI16, K.ALU_MI8), 0, 0, imm, aux, 0, ALL)
        : e(sized(sz, K.ALU_RI32, K.ALU_RI16, K.ALU_RI8), ix(sz, d.rm), 0, imm, aux, 0, ALL);
    }
    case 0x84: case 0x85: { // test E, G
      const sz = op & 1 ? szv : 8, aux = 4 | flagsFor(ALL);
      return mem ? e(sized(sz, K.ALU_MR32, K.ALU_MR16, K.ALU_MR8), ix(sz, d.reg), 0, 0, aux, 0, ALL)
        : e(sized(sz, K.ALU_RR32, K.ALU_RR16, K.ALU_RR8), ix(sz, d.rm), ix(sz, d.reg), 0, aux, 0, ALL);
    }
    case 0xa8: case 0xa9: {
      const sz = op & 1 ? szv : 8;
      return e(sized(sz, K.ALU_RI32, K.ALU_RI16, K.ALU_RI8), ix(sz, 0), 0, d.imm, 4 | flagsFor(ALL), 0, ALL);
    }
    case 0xf6: case 0xf7: {
      const sz = op & 1 ? szv : 8;
      if (d.reg <= 1) {
        const aux = 4 | flagsFor(ALL);
        return mem ? e(sized(sz, K.ALU_MI32, K.ALU_MI16, K.ALU_MI8), 0, 0, d.imm, aux, 0, ALL)
          : e(sized(sz, K.ALU_RI32, K.ALU_RI16, K.ALU_RI8), ix(sz, d.rm), 0, d.imm, aux, 0, ALL);
      }
      if (sz === 32 && !mem && d.reg === 2) return e(K.NOT_R32, d.rm);
      if (sz === 32 && !mem && d.reg === 3) return e(K.NEG_R32, d.rm, 0, 0, flagsFor(ALL), 0, ALL);
      return null;
    }

    case 0x40: case 0x41: case 0x42: case 0x43: case 0x44: case 0x45: case 0x46: case 0x47:
    case 0x48: case 0x49: case 0x4a: case 0x4b: case 0x4c: case 0x4d: case 0x4e: case 0x4f: {
      const W = ALL & ~CF;
      return e(sz16 ? K.INC_R16 : K.INC_R32, ix(szv, op & 7), 0, 0, (op >= 0x48 ? A_DEC : 0) | flagsFor(W), 0, W);
    }
    case 0xfe: case 0xff: {
      if (d.reg <= 1) {
        const sz = op === 0xfe ? 8 : szv, W = ALL & ~CF;
        const aux = (d.reg === 1 ? A_DEC : 0) | flagsFor(W);
        return mem ? e(sized(sz, K.INC_M32, K.INC_M16, K.INC_M8), 0, 0, 0, aux, 0, W)
          : e(sized(sz, K.INC_R32, K.INC_R16, K.INC_R8), ix(sz, d.rm), 0, 0, aux, 0, W);
      }
      if (op === 0xfe || sz16) return null;
      if (d.reg === 6) return mem ? e(K.PUSH_M) : e(K.PUSH_R, d.rm);
      if (d.reg === 2) return mem ? e(K.CALL_M) : e(K.CALL_R, 0, d.rm);
      if (d.reg === 4) return mem ? e(K.JMP_M) : e(K.JMP_R, 0, d.rm);
      return null;
    }

    case 0x88: case 0x89: { // mov E, G
      const sz = op & 1 ? szv : 8;
      return mem ? e(sized(sz, K.MOV_MR32, K.MOV_MR16, K.MOV_MR8), ix(sz, d.reg))
        : e(sized(sz, K.MOV_RR32, K.MOV_RR16, K.MOV_RR8), ix(sz, d.rm), ix(sz, d.reg));
    }
    case 0x8a: case 0x8b: { // mov G, E
      const sz = op & 1 ? szv : 8;
      return mem ? e(sized(sz, K.MOV_RM32, K.MOV_RM16, K.MOV_RM8), ix(sz, d.reg))
        : e(sized(sz, K.MOV_RR32, K.MOV_RR16, K.MOV_RR8), ix(sz, d.reg), ix(sz, d.rm));
    }
    case 0xc6: case 0xc7: {
      if (d.reg !== 0) return null;
      const sz = op & 1 ? szv : 8;
      return mem ? e(sized(sz, K.MOV_MI32, K.MOV_MI16, K.MOV_MI8), 0, 0, d.imm)
        : e(sized(sz, K.MOV_RI32, K.MOV_RI16, K.MOV_RI8), ix(sz, d.rm), 0, d.imm);
    }
    case 0xb0: case 0xb1: case 0xb2: case 0xb3: case 0xb4: case 0xb5: case 0xb6: case 0xb7:
      return e(K.MOV_RI8, RB[op & 7], 0, d.imm);
    case 0xb8: case 0xb9: case 0xba: case 0xbb: case 0xbc: case 0xbd: case 0xbe: case 0xbf:
      return e(sz16 ? K.MOV_RI16 : K.MOV_RI32, ix(szv, op & 7), 0, d.imm);
    case 0x8d:
      if (!mem || sz16) return null;
      return e(K.LEA, d.reg);
    case 0x1b6: case 0x1b7: case 0x1be: case 0x1bf: {
      if (sz16) return null;
      if (op === 0x1bf) return mem ? e(K.MOVSX16_M, d.reg) : e(K.MOVSX16_R, d.reg, 2 * d.rm);
      if (op === 0x1b7) return mem ? e(K.MOVZX16_M, d.reg) : e(K.MOVZX16_R, d.reg, 2 * d.rm);
      if (op === 0x1be) return mem ? e(K.MOVSX8_M, d.reg) : e(K.MOVSX8_R, d.reg, RB[d.rm]);
      return mem ? e(K.MOVZX8_M, d.reg) : e(K.MOVZX8_R, d.reg, RB[d.rm]);
    }
    case 0x90: return e(K.NOP);
    case 0x98: return sz16 ? null : e(K.CWDE);
    case 0x99: return sz16 ? null : e(K.CDQ);

    case 0x50: case 0x51: case 0x52: case 0x53: case 0x54: case 0x55: case 0x56: case 0x57:
      return sz16 ? null : e(K.PUSH_R, op & 7);
    case 0x58: case 0x59: case 0x5a: case 0x5b: case 0x5c: case 0x5d: case 0x5e: case 0x5f:
      return sz16 ? null : e(K.POP_R, op & 7);
    case 0x68: return sz16 ? null : e(K.PUSH_I, 0, 0, d.imm);
    case 0x6a: return sz16 ? null : e(K.PUSH_I, 0, 0, s8(d.imm));
    case 0xc9: return e(K.LEAVE);

    case 0x1af:
      if (sz16) return null;
      return mem ? e(K.IMUL_RM, d.reg, 0, 0, flagsFor(ALL), 0, ALL) : e(K.IMUL_RR, d.reg, d.rm, 0, flagsFor(ALL), 0, ALL);
    case 0x69: case 0x6b: {
      if (sz16) return null;
      const imm = op === 0x6b ? s8(d.imm) : d.imm;
      return mem ? e(K.IMUL_RMI, d.reg, 0, imm, flagsFor(ALL), 0, ALL) : e(K.IMUL_RRI, d.reg, d.rm, imm, flagsFor(ALL), 0, ALL);
    }

    case 0xc0: case 0xc1: case 0xd0: case 0xd1: case 0xd2: case 0xd3: {
      const k = d.reg, sz = op & 1 ? szv : 8;
      const kind = mem ? sized(sz, K.SHF_M32, K.SHF_M16, K.SHF_M8) : sized(sz, K.SHF_R32, K.SHF_R16, K.SHF_R8);
      const R = mem ? 0 : ix(sz, d.rm);
      const reads = k === 2 || k === 3 ? CF : 0;
      if (op >= 0xd2) return e(kind, R, 0, 0, k | A_CL | A_FLAGS, reads, 0); // flags only when CL & 31 != 0
      const n = (op <= 0xc1 ? d.imm : 1) & 0x1f;
      if (n === 0) return e(kind, R, 0, 0, k | A_FLAGS, 0, 0); // no-op (reads the operand)
      const W = k < 4 ? CF | OF : ALL;
      return e(kind, R, 0, n, k | (k < 4 ? A_FLAGS : flagsFor(W)), reads, W);
    }

    case 0x70: case 0x71: case 0x72: case 0x73: case 0x74: case 0x75: case 0x76: case 0x77:
    case 0x78: case 0x79: case 0x7a: case 0x7b: case 0x7c: case 0x7d: case 0x7e: case 0x7f:
      return e(K.JCC, 0, 0, 0, op & 15, COND_READS[(op & 15) >> 1], 0, (d.next + s8(d.imm)) >>> 0);
    case 0x180: case 0x181: case 0x182: case 0x183: case 0x184: case 0x185: case 0x186: case 0x187:
    case 0x188: case 0x189: case 0x18a: case 0x18b: case 0x18c: case 0x18d: case 0x18e: case 0x18f:
      return e(K.JCC, 0, 0, 0, op & 15, COND_READS[(op & 15) >> 1], 0, (d.next + d.imm) >>> 0);
    case 0xeb: return e(K.JMP, 0, 0, 0, 0, 0, 0, (d.next + s8(d.imm)) >>> 0);
    case 0xe9: return e(K.JMP, 0, 0, 0, 0, 0, 0, (d.next + d.imm) >>> 0);
    case 0xe8: return e(K.CALL, 0, 0, 0, 0, 0, 0, (d.next + d.imm) >>> 0);
    case 0xc3: return e(K.RET);
    case 0xc2: return e(K.RET, 0, 0, d.imm);
    case 0x190: case 0x191: case 0x192: case 0x193: case 0x194: case 0x195: case 0x196: case 0x197:
    case 0x198: case 0x199: case 0x19a: case 0x19b: case 0x19c: case 0x19d: case 0x19e: case 0x19f:
      return mem ? e(K.SETCC_M, 0, 0, 0, op & 15, COND_READS[(op & 15) >> 1])
        : e(K.SETCC_R, 0, RB[d.rm], 0, op & 15, COND_READS[(op & 15) >> 1]);
    case 0x9b: return e(K.WAIT);
  }
  if (op >= 0xd8 && op <= 0xdf) {
    const f = fxOf(d);
    return f < 0 ? null : e(K.FX, 0, d.rm, 0, f);
  }
  return null;
}

// x87 sub-ops (FX slots). Semantics mirror ops-x87.ts exactly.
const FX_LD_M32 = 1, FX_LD_M64 = 2, FX_ILD_M32 = 3, FX_ILD_M16 = 4, FX_ST_M32 = 5, FX_ST_M64 = 6,
  FX_IST32 = 7, FX_IST16 = 8, FX_IST64 = 9, FX_AR_M32 = 10, FX_AR_M64 = 11, FX_AR_ST0 = 12, FX_AR_STI = 13,
  FX_COMPP = 14, FX_LD_ST = 15, FX_XCH = 16, FX_ST_ST = 17, FX_CHS = 18, FX_ABS = 19, FX_LD1 = 20, FX_LDZ = 21,
  FX_NSTSW = 22, FX_LDCW = 23, FX_NSTCW = 24;
const FX_POP = 0x10000;

/** FX sub-op for a decoded D8-DF instruction, or -1 (generic). */
function fxOf(d: Dec): number {
  const reg = d.reg, rm = d.rm, R = reg << 8;
  if (d.mod !== 3) {
    switch (d.op) {
      case 0xd8: return FX_AR_M32 | R;
      case 0xdc: return FX_AR_M64 | R;
      case 0xd9:
        if (reg === 0) return FX_LD_M32;
        if (reg === 2 || reg === 3) return FX_ST_M32 | (reg === 3 ? FX_POP : 0);
        if (reg === 5) return FX_LDCW;
        if (reg === 7) return FX_NSTCW;
        return -1;
      case 0xdd:
        if (reg === 0) return FX_LD_M64;
        if (reg === 2 || reg === 3) return FX_ST_M64 | (reg === 3 ? FX_POP : 0);
        return -1;
      case 0xdb:
        if (reg === 0) return FX_ILD_M32;
        if (reg === 2 || reg === 3) return FX_IST32 | (reg === 3 ? FX_POP : 0);
        return -1;
      case 0xdf:
        if (reg === 0) return FX_ILD_M16;
        if (reg === 2 || reg === 3) return FX_IST16 | (reg === 3 ? FX_POP : 0);
        if (reg === 7) return FX_IST64 | FX_POP;
        return -1;
    }
    return -1;
  }
  switch (d.op) {
    case 0xd8: return FX_AR_ST0 | R;
    case 0xd9:
      if (reg === 0) return FX_LD_ST;
      if (reg === 1) return FX_XCH;
      if (reg === 4 && rm === 0) return FX_CHS;
      if (reg === 4 && rm === 1) return FX_ABS;
      if (reg === 5 && rm === 0) return FX_LD1;
      if (reg === 5 && rm === 6) return FX_LDZ;
      return -1;
    case 0xdc: return reg === 2 || reg === 3 ? -1 : FX_AR_STI | R;
    case 0xde:
      if (reg === 3) return rm === 1 ? FX_COMPP : -1;
      return reg === 2 ? -1 : FX_AR_STI | R | FX_POP;
    case 0xdd: return reg === 2 || reg === 3 ? FX_ST_ST | (reg === 3 ? FX_POP : 0) : -1;
    case 0xdf: return reg === 4 && rm === 0 ? FX_NSTSW : -1;
  }
  return -1;
}

const MASK = (sz: number) => (sz === 32 ? 0xffffffff : sz === 16 ? 0xffff : 0xff);

// ------------------------------------------------------------ execution helpers
// Lazy-flag producers, identical in effect to Cpu.setAdd/setSub/setLogic.
function fAdd(c: Cpu, m: number, sb: number, a: number, b: number): number {
  const r = a + b;
  c.lop = L_ADD; c.la = a; c.lb = b; c.lres = r; c.lm = m; c.lsb = sb; c.lazy = ALL;
  return (r & m) >>> 0;
}
function fSub(c: Cpu, m: number, sb: number, a: number, b: number): number {
  const r = a - b;
  c.lop = L_SUB; c.la = a; c.lb = b; c.lres = r; c.lm = m; c.lsb = sb; c.lazy = ALL;
  return (r & m) >>> 0;
}
function fLogic(c: Cpu, m: number, sb: number, r: number): number {
  c.lop = L_LOGIC; c.la = 0; c.lb = 0; c.lres = r; c.lm = m; c.lsb = sb; c.lazy = ALL;
  return r;
}
/** ALU kind k (0 add 1 or 4 and 5 sub 6 xor 7 cmp) on unsigned sz-bit a, b. The result may be unmasked when flags are off. */
function alu(c: Cpu, aux: number, m: number, sb: number, a: number, b: number): number {
  if (aux & A_FLAGS) {
    switch (aux & A_K) {
      case 0: return fAdd(c, m, sb, a, b);
      case 1: return fLogic(c, m, sb, (a | b) >>> 0);
      case 4: return fLogic(c, m, sb, (a & b) >>> 0);
      case 6: return fLogic(c, m, sb, (a ^ b) >>> 0);
      default: return fSub(c, m, sb, a, b);
    }
  }
  switch (aux & A_K) {
    case 0: return a + b;
    case 1: return a | b;
    case 4: return a & b;
    case 6: return a ^ b;
    default: return a - b;
  }
}
/** inc/dec: like add/sub 1 with CF preserved (committed from the previous lazy state). */
function incdec(c: Cpu, aux: number, m: number, sb: number, v: number): number {
  if (!(aux & A_FLAGS)) return aux & A_DEC ? v - 1 : v + 1;
  c.commitCF();
  const r = aux & A_DEC ? fSub(c, m, sb, v, 1) : fAdd(c, m, sb, v, 1);
  c.lazy = ALL & ~CF;
  return r;
}
/** imul r32 with flags (as ops-alu imulTrunc, sz 32): CF=OF=overflow, SZP from the result, AF=0. */
function imulF(c: Cpu, a: number, b: number): number {
  const lo = Math.imul(a, b);
  const r = lo >>> 0;
  c.setEager((a * b !== lo ? CF | OF : 0) | (r === 0 ? ZF : 0) | (r & 0x80000000 ? SF : 0) | PARITY[r & 0xff], ALL);
  return r;
}
/** Shift/rotate of an unsigned sz-bit value. With flags (or rotates, or CL): ops-alu shift(); else value only (shl/shr/sar, count 1..31). */
function shf(c: Cpu, aux: number, sz: number, v: number, imm: number): number {
  const n = aux & A_CL ? c.r[1] & 0xff : imm;
  if (aux & A_FLAGS) return shift(c, aux & A_K, sz as Size, v, n);
  switch (aux & A_K) {
    case 5: return v >>> n;
    case 7: return ((((v << (32 - sz)) >> (32 - sz)) >> n) & MASK(sz)) >>> 0;
    default: return ((v << n) & MASK(sz)) >>> 0;
  }
}

// ------------------------------------------------------------ x87 and conditions
const f64s = new DataView(new ArrayBuffer(8));
const C1 = 0x200;

/**
 * Execute an FX slot (x87). Returns false, having changed nothing, when the
 * instruction would hit a stack overflow/underflow: the caller then runs it
 * through the reference interpreter, which raises the fault.
 */
function fx(c: Cpu, aux: number, a: number, i: number): boolean {
  const fpr = c.fpr, top = c.ftop, empty = c.fempty;
  const p0 = top & 7, reg = (aux >> 8) & 7;
  switch (aux & 0xff) {
    case FX_LD_M32: case FX_LD_M64: case FX_ILD_M32: case FX_ILD_M16: {
      const q = (top - 1) & 7;
      if (!(empty & (1 << q))) return false;
      const k = aux & 0xff;
      const v = k === FX_LD_M32 ? f32FromBits(c.mem.r32(a))
        : k === FX_LD_M64 ? f64FromBits(c.mem.r32(a), c.mem.r32((a + 4) | 0))
        : k === FX_ILD_M32 ? c.mem.r32(a) | 0 : (c.mem.r16(a) << 16) >> 16;
      c.ftop = q; fpr[q] = v; c.fempty = empty & ~(1 << q); c.fsw &= ~C1;
      return true;
    }
    case FX_ST_M32: case FX_ST_M64: case FX_IST32: case FX_IST16: case FX_IST64: {
      if (empty & (1 << p0)) return false;
      const x = fpr[p0], k = aux & 0xff;
      if (k === FX_ST_M32) c.mem.w32(a, f32Bits(roundF32(x, (c.fcw >> 10) & 3)));
      else if (k === FX_ST_M64) {
        f64s.setFloat64(0, x, true);
        c.mem.w32(a, f64s.getUint32(0, true));
        c.mem.w32((a + 4) | 0, f64s.getUint32(4, true));
      } else {
        c.ea = a >>> 0;
        stInt(c, k === FX_IST32 ? 32 : k === FX_IST16 ? 16 : 64, x);
      }
      if (aux & FX_POP) { c.fempty |= 1 << p0; c.ftop = (top + 1) & 7; }
      c.fsw &= ~C1;
      return true;
    }
    case FX_AR_M32: case FX_AR_M64: case FX_AR_ST0: {
      const k = aux & 0xff;
      let src: number;
      if (k === FX_AR_ST0) {
        const q = (top + i) & 7;
        if (empty & (1 << q)) return false;
        src = fpr[q];
      } else src = k === FX_AR_M32 ? f32FromBits(c.mem.r32(a)) : f64FromBits(c.mem.r32(a), c.mem.r32((a + 4) | 0));
      if (empty & (1 << p0)) return false;
      const x = fpr[p0];
      if (reg === 2 || reg === 3) {
        compare(c, x, src);
        if (reg === 3) { c.fempty |= 1 << p0; c.ftop = (top + 1) & 7; }
        return true;
      }
      fpr[p0] = arith(reg, x, src); c.fsw &= ~C1;
      return true;
    }
    case FX_AR_STI: { // ST(i) op= ST(0) with the DC/DE reversed /4../7 encoding
      const q = (top + i) & 7;
      if (empty & ((1 << p0) | (1 << q))) return false;
      fpr[q] = arith(reg >= 4 ? reg ^ 1 : reg, fpr[q], fpr[p0]);
      c.fsw &= ~C1;
      if (aux & FX_POP) { c.fempty |= 1 << p0; c.ftop = (top + 1) & 7; }
      return true;
    }
    case FX_COMPP: {
      const q = (top + 1) & 7;
      if (empty & ((1 << p0) | (1 << q))) return false;
      compare(c, fpr[p0], fpr[q]);
      c.fempty |= (1 << p0) | (1 << q); c.ftop = (top + 2) & 7;
      return true;
    }
    case FX_LD_ST: case FX_LD1: case FX_LDZ: {
      const k = aux & 0xff;
      let v: number;
      if (k === FX_LD_ST) {
        const q = (top + i) & 7;
        if (empty & (1 << q)) return false;
        v = fpr[q];
      } else v = k === FX_LD1 ? 1 : 0;
      const q = (top - 1) & 7;
      if (!(empty & (1 << q))) return false;
      c.ftop = q; fpr[q] = v; c.fempty = empty & ~(1 << q); c.fsw &= ~C1;
      return true;
    }
    case FX_XCH: {
      const q = (top + i) & 7;
      if (empty & ((1 << p0) | (1 << q))) return false;
      const t = fpr[p0]; fpr[p0] = fpr[q]; fpr[q] = t; c.fsw &= ~C1;
      return true;
    }
    case FX_ST_ST: {
      if (empty & (1 << p0)) return false;
      const q = (top + i) & 7;
      fpr[q] = fpr[p0]; c.fempty = empty & ~(1 << q);
      if (aux & FX_POP) { c.fempty |= 1 << p0; c.ftop = (top + 1) & 7; }
      c.fsw &= ~C1;
      return true;
    }
    case FX_CHS: case FX_ABS:
      if (empty & (1 << p0)) return false;
      fpr[p0] = (aux & 0xff) === FX_CHS ? -fpr[p0] : Math.abs(fpr[p0]); c.fsw &= ~C1;
      return true;
    case FX_NSTSW: c.rw[0] = c.getFSW(); return true;
    case FX_LDCW: c.fcw = c.mem.r16(a); return true;
    case FX_NSTCW: c.mem.w16(a, c.fcw); return true;
  }
  return false;
}

/** Jcc condition from a full lazy state (c.lazy === ALL), as Cpu.cond computes it. */
function condLazy(c: Cpu, cc: number): boolean {
  const lop = c.lop, r = c.lres, m = c.lm, sb = c.lsb;
  let t: boolean;
  switch (cc >> 1) {
    case 0: t = lop === L_ADD ? ((c.la ^ r) & (c.lb ^ r) & sb) !== 0 : lop === L_SUB ? ((c.la ^ c.lb) & (c.la ^ r) & sb) !== 0 : false; break;
    case 1: t = lop === L_ADD ? r > m : lop === L_SUB ? r < 0 : false; break;
    case 2: t = (r & m) === 0; break;
    case 3: t = (lop === L_ADD ? r > m : lop === L_SUB ? r < 0 : false) || (r & m) === 0; break;
    case 4: t = (r & sb) !== 0; break;
    case 5: t = PARITY[r & 0xff] !== 0; break;
    case 6: {
      const of = lop === L_ADD ? ((c.la ^ r) & (c.lb ^ r) & sb) !== 0 : lop === L_SUB ? ((c.la ^ c.lb) & (c.la ^ r) & sb) !== 0 : false;
      t = ((r & sb) !== 0) !== of;
      break;
    }
    default: {
      const of = lop === L_ADD ? ((c.la ^ r) & (c.lb ^ r) & sb) !== 0 : lop === L_SUB ? ((c.la ^ c.lb) & (c.la ^ r) & sb) !== 0 : false;
      t = (r & m) === 0 || ((r & sb) !== 0) !== of;
      break;
    }
  }
  return cc & 1 ? !t : t;
}

/** Reference-interpreter execution of the instruction at `start` (GEN slots, and FX fallbacks). */
function gen(c: Cpu, start: number, next: number, term: boolean): void {
  c.start = start; c.opsz = 32; c.rep = 0; c.seg = 0;
  const b = c.mem.r8(start);
  c.eip = (start + 1) >>> 0;
  OP1[b](c, b);
  if (!term && c.eip !== next)
    throw new Error(`block engine: generic op at 0x${start.toString(16)} left EIP 0x${(c.eip >>> 0).toString(16)}, expected 0x${next.toString(16)}`);
}

// ------------------------------------------------------------ blocks and cache
export interface Block {
  start: number;
  /** address after the last instruction */
  end: number;
  n: number;
  /** first slot (flag-dead-eliminated encoding) */
  p: number;
  /** first slot of the exact (all-flags) encoding, -1 until a partial run needs it */
  px: number;
  decs: Dec[];
  /** the last slot sets EIP itself */
  term: boolean;
  pages: number[];
  valid: boolean;
}

interface Cache {
  s: Slots;
  map: Map<number, Block>;
  /** direct-mapped front for map */
  dm: (Block | null)[];
  byPage: Map<number, Block[]>;
  compiled: number;
  invalidated: number;
  flushes: number;
}

const DM_BITS = 14;
const DM_MASK = (1 << DM_BITS) - 1;

function drop(cache: Cache, b: Block) {
  if (!b.valid) return;
  b.valid = false;
  cache.invalidated++;
  if (cache.map.get(b.start) === b) cache.map.delete(b.start);
  if (cache.dm[b.start & DM_MASK] === b) cache.dm[b.start & DM_MASK] = null;
}

function cacheOf(c: Cpu): Cache {
  let k = c.blocks as Cache | null;
  if (!k) {
    const s = newSlots(1 << 12) as Slots;
    const cache: Cache = { s, map: new Map(), dm: new Array(1 << DM_BITS).fill(null), byPage: new Map(), compiled: 0, invalidated: 0, flushes: 0 };
    k = cache;
    c.blocks = k;
    c.mem.codeWriteListeners.push((page) => {
      const list = cache.byPage.get(page);
      if (!list) return;
      cache.byPage.delete(page);
      for (const b of list) drop(cache, b);
    });
  }
  return k;
}

/** Allocate n slots, growing the arrays; when full, flush every block (they are re-decoded on demand). */
function alloc(c: Cpu, cache: Cache, n: number): number {
  let s = cache.s;
  if (s.n + n > s.cap) {
    if (s.n + n > MAX_SLOTS) {
      for (const b of cache.map.values()) drop(cache, b);
      cache.byPage.clear();
      cache.flushes++;
      s.n = 0;
    } else {
      const ns = newSlots(Math.min(MAX_SLOTS, Math.max(2 * s.cap, s.n + n))) as Slots;
      for (const f of FIELDS) ns[f].set(s[f].subarray(0, s.n));
      ns.n = s.n;
      cache.s = s = ns;
    }
  }
  const p = s.n;
  s.n += n;
  return p;
}

function encodeBlock(s: Slots, p: number, decs: Dec[], exact: boolean): void {
  let live = ALL; // block exit: everything may be read
  for (let k = decs.length - 1; k >= 0; k--) {
    const d = decs[k], q = p + k;
    const x = encode(d, exact ? ALL : live);
    s.START[q] = d.start; s.NEXT[q] = d.next;
    s.MF[q] = d.B | (d.X << 4) | (d.S << 8); s.MD[q] = d.D;
    if (x === null) {
      s.KIND[q] = K.GEN; s.AUX[q] = d.term || d.unknown ? A_TERM : 0;
      s.R[q] = 0; s.E[q] = 0; s.IMM[q] = 0; s.TGT[q] = 0;
      // x87 (D8-DF) leaves EFLAGS alone; any other generic op may read every flag
      if (!(d.op >= 0xd8 && d.op <= 0xdf) || d.unknown) live = ALL;
    } else {
      s.KIND[q] = x.kind; s.R[q] = x.R; s.E[q] = x.E; s.IMM[q] = x.IMM; s.AUX[q] = x.AUX; s.TGT[q] = x.TGT;
      live = (live & ~x.writes) | x.reads;
    }
  }
}

function compileBlock(c: Cpu, cache: Cache, eip: number): Block {
  const decs: Dec[] = [];
  const stubLo = c.stubBase, stubN = c.stubSize;
  let a = eip;
  for (;;) {
    let d: Dec;
    try {
      d = decode(c, a);
    } catch {
      // undecodable (e.g. runs into unmapped memory): the reference interpreter faults on it at run time
      d = { start: a, next: a, op: -1, opsz: 32, rep: 0, segPrefix: false, addr16: false, hasModrm: false,
        mod: 3, reg: 0, rm: 0, B: ZERO, X: ZERO, S: 0, D: 0, imm: 0, term: true, unknown: true };
    }
    decs.push(d);
    if (d.term || d.unknown) break;
    a = d.next;
    if (decs.length >= MAX_BLOCK || ((a - stubLo) >>> 0) < stubN) break;
  }
  const last = decs[decs.length - 1];
  const end = last.unknown ? last.start : last.next;
  const pages: number[] = [];
  const lastPage = (Math.max(end, eip + 1) - 1) >>> 12;
  for (let p = eip >>> 12; ; p = (p + 1) & 0xfffff) {
    pages.push(p);
    if (p === lastPage) break;
  }
  const p = alloc(c, cache, decs.length);
  encodeBlock(cache.s, p, decs, false);
  const b: Block = { start: eip, end, n: decs.length, p, px: -1, decs, term: last.term || last.unknown, pages, valid: true };
  for (const pg of pages) {
    let list = cache.byPage.get(pg);
    if (!list) cache.byPage.set(pg, (list = []));
    list.push(b);
    c.mem.guardPage(pg);
  }
  cache.map.set(eip, b);
  cache.compiled++;
  return b;
}

/**
 * Cpu.step: run blocks until `n` instructions have retired or EIP reaches the
 * stub region. One loop over blocks and their slots, with a switch per slot.
 */
function runBlocks(c: Cpu, n: number): StopReason {
  const cache = cacheOf(c);
  const dm = cache.dm;
  const r = c.r, ri = c.ri, rw = c.rw, rb = c.rb, mem = c.mem;
  let s = cache.s;
  const pt = mem.pt, ptw = mem.ptw, dv = mem.dv;
  let f = 0, o = 0; // scratch: packed EA fields, page offset
  let KIND = s.KIND, R = s.R, E = s.E, MF = s.MF, MD = s.MD;
  let IMM = s.IMM, AUX = s.AUX, NEXT = s.NEXT, TGT = s.TGT, START = s.START;
  // One flat loop over slots (nested block/slot loops defeat V8's on-stack
  // replacement: every exit from an OSR'd inner loop deoptimizes). When p
  // reaches `end`, the current block is finished and the next one looked up.
  let i = 0, p = 0, base = 0, end = 0, m = 0;
  let b: Block | null = null;
  try {
    for (;;) {
      if (p === end) {
        if (b !== null) {
          if (m < b.n) { // budget ended inside the block
            c.eip = b.decs[m].start;
            c.icount += m;
            return 'count';
          }
          if (!b.term) c.eip = b.end;
          c.icount += m;
          i += m;
          b = null;
        }
        if (i >= n) return 'count';
        const eip = c.eip;
        if (((eip - c.stubBase) >>> 0) < c.stubSize) return 'stub';
        let nb = dm[eip & DM_MASK];
        if (nb === null || nb.start !== eip) {
          nb = cache.map.get(eip) ?? compileBlock(c, cache, eip);
          dm[eip & DM_MASK] = nb;
        }
        const len = nb.n;
        // A budget that ends inside the block runs its first m instructions with every flag computed.
        m = len <= n - i ? len : n - i;
        if (m < len && nb.px < 0) {
          const px = alloc(c, cache, len);
          if (!nb.valid) { m = 0; continue; } // alloc flushed the cache: re-decode
          encodeBlock(cache.s, px, nb.decs, true);
          nb.px = px;
        }
        if (cache.s !== s) {
          s = cache.s;
          KIND = s.KIND; R = s.R; E = s.E; MF = s.MF; MD = s.MD;
          IMM = s.IMM; AUX = s.AUX; NEXT = s.NEXT; TGT = s.TGT; START = s.START;
        }
        b = nb;
        base = p = m < len ? nb.px : nb.p;
        end = base + m;
        continue;
      }
      {
        switch (KIND[p]) {
          case K.GEN: gen(c, START[p] >>> 0, NEXT[p] >>> 0, (AUX[p] & A_TERM) !== 0); break;
          case K.FX: {
            const a = (ri[(f = MF[p]) & 15] + (ri[(f >> 4) & 15] << (f >> 8)) + MD[p]) | 0;
            if (!fx(c, AUX[p], a, E[p])) gen(c, START[p] >>> 0, NEXT[p] >>> 0, false);
            break;
          }
          case K.WAIT: break;
          // ---- moves
          case K.MOV_RR32: ri[R[p]] = ri[E[p]]; break;
          case K.MOV_RM32: { const a = (ri[(f = MF[p]) & 15] + (ri[(f >> 4) & 15] << (f >> 8)) + MD[p]) | 0; r[R[p]] = ((o = pt[a >>> 12]) >= 0 && (a & 4095) <= 4092 ? dv.getUint32(o + (a & 4095), true) : mem.r32(a)); break; }
          case K.MOV_MR32: { const a = (ri[(f = MF[p]) & 15] + (ri[(f >> 4) & 15] << (f >> 8)) + MD[p]) | 0, v = ri[R[p]]; if ((o = ptw[a >>> 12]) >= 0 && (a & 4095) <= 4092) dv.setInt32(o + (a & 4095), v, true); else mem.w32(a, v); break; }
          case K.MOV_RR16: rw[R[p]] = rw[E[p]]; break;
          case K.MOV_RM16: { const a = (ri[(f = MF[p]) & 15] + (ri[(f >> 4) & 15] << (f >> 8)) + MD[p]) | 0; rw[R[p]] = ((o = pt[a >>> 12]) >= 0 && (a & 4095) <= 4094 ? dv.getUint16(o + (a & 4095), true) : mem.r16(a)); break; }
          case K.MOV_MR16: { const a = (ri[(f = MF[p]) & 15] + (ri[(f >> 4) & 15] << (f >> 8)) + MD[p]) | 0, v = rw[R[p]]; if ((o = ptw[a >>> 12]) >= 0 && (a & 4095) <= 4094) dv.setUint16(o + (a & 4095), v, true); else mem.w16(a, v); break; }
          case K.MOV_RR8: rb[R[p]] = rb[E[p]]; break;
          case K.MOV_RM8: rb[R[p]] = mem.r8((ri[(f = MF[p]) & 15] + (ri[(f >> 4) & 15] << (f >> 8)) + MD[p]) | 0); break;
          case K.MOV_MR8: mem.w8((ri[(f = MF[p]) & 15] + (ri[(f >> 4) & 15] << (f >> 8)) + MD[p]) | 0, rb[R[p]]); break;
          case K.MOV_RI32: ri[R[p]] = IMM[p]; break;
          case K.MOV_RI16: rw[R[p]] = IMM[p]; break;
          case K.MOV_RI8: rb[R[p]] = IMM[p]; break;
          case K.MOV_MI32: mem.w32((ri[(f = MF[p]) & 15] + (ri[(f >> 4) & 15] << (f >> 8)) + MD[p]) | 0, IMM[p]); break;
          case K.MOV_MI16: mem.w16((ri[(f = MF[p]) & 15] + (ri[(f >> 4) & 15] << (f >> 8)) + MD[p]) | 0, IMM[p]); break;
          case K.MOV_MI8: mem.w8((ri[(f = MF[p]) & 15] + (ri[(f >> 4) & 15] << (f >> 8)) + MD[p]) | 0, IMM[p]); break;
          case K.LEA: ri[R[p]] = (ri[(f = MF[p]) & 15] + (ri[(f >> 4) & 15] << (f >> 8)) + MD[p]) | 0; break;
          case K.MOVSX16_R: ri[R[p]] = (rw[E[p]] << 16) >> 16; break;
          case K.MOVSX16_M: { const a = (ri[(f = MF[p]) & 15] + (ri[(f >> 4) & 15] << (f >> 8)) + MD[p]) | 0; ri[R[p]] = (((o = pt[a >>> 12]) >= 0 && (a & 4095) <= 4094 ? dv.getUint16(o + (a & 4095), true) : mem.r16(a)) << 16) >> 16; break; }
          case K.MOVZX16_R: ri[R[p]] = rw[E[p]]; break;
          case K.MOVZX16_M: ri[R[p]] = mem.r16((ri[(f = MF[p]) & 15] + (ri[(f >> 4) & 15] << (f >> 8)) + MD[p]) | 0); break;
          case K.MOVSX8_R: ri[R[p]] = (rb[E[p]] << 24) >> 24; break;
          case K.MOVSX8_M: ri[R[p]] = (mem.r8((ri[(f = MF[p]) & 15] + (ri[(f >> 4) & 15] << (f >> 8)) + MD[p]) | 0) << 24) >> 24; break;
          case K.MOVZX8_R: ri[R[p]] = rb[E[p]]; break;
          case K.MOVZX8_M: ri[R[p]] = mem.r8((ri[(f = MF[p]) & 15] + (ri[(f >> 4) & 15] << (f >> 8)) + MD[p]) | 0); break;

          // ---- ALU (R = first operand / destination register, E = second register)
          case K.ALU_RR32: { const aux = AUX[p], v = alu(c, aux, 0xffffffff, 0x80000000, r[R[p]], r[E[p]]); if (aux & A_WRITE) r[R[p]] = v; break; }
          case K.ALU_RM32: { const aux = AUX[p], a = (ri[(f = MF[p]) & 15] + (ri[(f >> 4) & 15] << (f >> 8)) + MD[p]) | 0; const v = alu(c, aux, 0xffffffff, 0x80000000, r[R[p]], ((o = pt[a >>> 12]) >= 0 && (a & 4095) <= 4092 ? dv.getUint32(o + (a & 4095), true) : mem.r32(a))); if (aux & A_WRITE) r[R[p]] = v; break; }
          case K.ALU_MR32: { const aux = AUX[p], a = (ri[(f = MF[p]) & 15] + (ri[(f >> 4) & 15] << (f >> 8)) + MD[p]) | 0; const v = alu(c, aux, 0xffffffff, 0x80000000, mem.r32(a), r[R[p]]); if (aux & A_WRITE) mem.w32(a, v); break; }
          case K.ALU_RI32: { const aux = AUX[p], v = alu(c, aux, 0xffffffff, 0x80000000, r[R[p]], IMM[p] >>> 0); if (aux & A_WRITE) r[R[p]] = v; break; }
          case K.ALU_MI32: { const aux = AUX[p], a = (ri[(f = MF[p]) & 15] + (ri[(f >> 4) & 15] << (f >> 8)) + MD[p]) | 0; const v = alu(c, aux, 0xffffffff, 0x80000000, mem.r32(a), IMM[p] >>> 0); if (aux & A_WRITE) mem.w32(a, v); break; }
          case K.ALU_RR16: { const aux = AUX[p], v = alu(c, aux, 0xffff, 0x8000, rw[R[p]], rw[E[p]]); if (aux & A_WRITE) rw[R[p]] = v; break; }
          case K.ALU_RM16: { const aux = AUX[p], a = (ri[(f = MF[p]) & 15] + (ri[(f >> 4) & 15] << (f >> 8)) + MD[p]) | 0; const v = alu(c, aux, 0xffff, 0x8000, rw[R[p]], ((o = pt[a >>> 12]) >= 0 && (a & 4095) <= 4094 ? dv.getUint16(o + (a & 4095), true) : mem.r16(a))); if (aux & A_WRITE) rw[R[p]] = v; break; }
          case K.ALU_MR16: { const aux = AUX[p], a = (ri[(f = MF[p]) & 15] + (ri[(f >> 4) & 15] << (f >> 8)) + MD[p]) | 0; const v = alu(c, aux, 0xffff, 0x8000, ((o = pt[a >>> 12]) >= 0 && (a & 4095) <= 4094 ? dv.getUint16(o + (a & 4095), true) : mem.r16(a)), rw[R[p]]); if (aux & A_WRITE) { if ((o = ptw[a >>> 12]) >= 0 && (a & 4095) <= 4094) dv.setUint16(o + (a & 4095), v, true); else mem.w16(a, v); } break; }
          case K.ALU_RI16: { const aux = AUX[p], v = alu(c, aux, 0xffff, 0x8000, rw[R[p]], IMM[p]); if (aux & A_WRITE) rw[R[p]] = v; break; }
          case K.ALU_MI16: { const aux = AUX[p], a = (ri[(f = MF[p]) & 15] + (ri[(f >> 4) & 15] << (f >> 8)) + MD[p]) | 0; const v = alu(c, aux, 0xffff, 0x8000, mem.r16(a), IMM[p]); if (aux & A_WRITE) mem.w16(a, v); break; }
          case K.ALU_RR8: { const aux = AUX[p], v = alu(c, aux, 0xff, 0x80, rb[R[p]], rb[E[p]]); if (aux & A_WRITE) rb[R[p]] = v; break; }
          case K.ALU_RM8: { const aux = AUX[p], v = alu(c, aux, 0xff, 0x80, rb[R[p]], mem.r8((ri[(f = MF[p]) & 15] + (ri[(f >> 4) & 15] << (f >> 8)) + MD[p]) | 0)); if (aux & A_WRITE) rb[R[p]] = v; break; }
          case K.ALU_MR8: { const aux = AUX[p], a = (ri[(f = MF[p]) & 15] + (ri[(f >> 4) & 15] << (f >> 8)) + MD[p]) | 0; const v = alu(c, aux, 0xff, 0x80, mem.r8(a), rb[R[p]]); if (aux & A_WRITE) mem.w8(a, v); break; }
          case K.ALU_RI8: { const aux = AUX[p], v = alu(c, aux, 0xff, 0x80, rb[R[p]], IMM[p]); if (aux & A_WRITE) rb[R[p]] = v; break; }
          case K.ALU_MI8: { const aux = AUX[p], a = (ri[(f = MF[p]) & 15] + (ri[(f >> 4) & 15] << (f >> 8)) + MD[p]) | 0; const v = alu(c, aux, 0xff, 0x80, mem.r8(a), IMM[p]); if (aux & A_WRITE) mem.w8(a, v); break; }

          case K.INC_R32: r[R[p]] = incdec(c, AUX[p], 0xffffffff, 0x80000000, r[R[p]]); break;
          case K.INC_R16: rw[R[p]] = incdec(c, AUX[p], 0xffff, 0x8000, rw[R[p]]); break;
          case K.INC_R8: rb[R[p]] = incdec(c, AUX[p], 0xff, 0x80, rb[R[p]]); break;
          case K.INC_M32: { const a = (ri[(f = MF[p]) & 15] + (ri[(f >> 4) & 15] << (f >> 8)) + MD[p]) | 0; mem.w32(a, incdec(c, AUX[p], 0xffffffff, 0x80000000, mem.r32(a))); break; }
          case K.INC_M16: { const a = (ri[(f = MF[p]) & 15] + (ri[(f >> 4) & 15] << (f >> 8)) + MD[p]) | 0; const v = incdec(c, AUX[p], 0xffff, 0x8000, ((o = pt[a >>> 12]) >= 0 && (a & 4095) <= 4094 ? dv.getUint16(o + (a & 4095), true) : mem.r16(a))); if ((o = ptw[a >>> 12]) >= 0 && (a & 4095) <= 4094) dv.setUint16(o + (a & 4095), v, true); else mem.w16(a, v); break; }
          case K.INC_M8: { const a = (ri[(f = MF[p]) & 15] + (ri[(f >> 4) & 15] << (f >> 8)) + MD[p]) | 0; mem.w8(a, incdec(c, AUX[p], 0xff, 0x80, mem.r8(a))); break; }

          case K.IMUL_RR: if (AUX[p] & A_FLAGS) r[R[p]] = imulF(c, ri[R[p]], ri[E[p]]); else ri[R[p]] = Math.imul(ri[R[p]], ri[E[p]]); break;
          case K.IMUL_RM: {
            const a = (ri[(f = MF[p]) & 15] + (ri[(f >> 4) & 15] << (f >> 8)) + MD[p]) | 0, b = ((o = pt[a >>> 12]) >= 0 && (a & 4095) <= 4092 ? dv.getUint32(o + (a & 4095), true) : mem.r32(a)) | 0;
            if (AUX[p] & A_FLAGS) r[R[p]] = imulF(c, ri[R[p]], b); else ri[R[p]] = Math.imul(ri[R[p]], b);
            break;
          }
          case K.IMUL_RRI: if (AUX[p] & A_FLAGS) r[R[p]] = imulF(c, ri[E[p]], IMM[p]); else ri[R[p]] = Math.imul(ri[E[p]], IMM[p]); break;
          case K.IMUL_RMI: {
            const a = mem.r32((ri[(f = MF[p]) & 15] + (ri[(f >> 4) & 15] << (f >> 8)) + MD[p]) | 0) | 0;
            if (AUX[p] & A_FLAGS) r[R[p]] = imulF(c, a, IMM[p]); else ri[R[p]] = Math.imul(a, IMM[p]);
            break;
          }

          case K.SHF_R32: { const v = r[R[p]], x = shf(c, AUX[p], 32, v, IMM[p]); if (x !== v) r[R[p]] = x; break; }
          case K.SHF_R16: { const v = rw[R[p]], x = shf(c, AUX[p], 16, v, IMM[p]); if (x !== v) rw[R[p]] = x; break; }
          case K.SHF_R8: { const v = rb[R[p]], x = shf(c, AUX[p], 8, v, IMM[p]); if (x !== v) rb[R[p]] = x; break; }
          case K.SHF_M32: { const a = (ri[(f = MF[p]) & 15] + (ri[(f >> 4) & 15] << (f >> 8)) + MD[p]) | 0, v = mem.r32(a), x = shf(c, AUX[p], 32, v, IMM[p]); if (x !== v) mem.w32(a, x); break; }
          case K.SHF_M16: { const a = (ri[(f = MF[p]) & 15] + (ri[(f >> 4) & 15] << (f >> 8)) + MD[p]) | 0, v = mem.r16(a), x = shf(c, AUX[p], 16, v, IMM[p]); if (x !== v) mem.w16(a, x); break; }
          case K.SHF_M8: { const a = (ri[(f = MF[p]) & 15] + (ri[(f >> 4) & 15] << (f >> 8)) + MD[p]) | 0, v = mem.r8(a), x = shf(c, AUX[p], 8, v, IMM[p]); if (x !== v) mem.w8(a, x); break; }

          case K.NOT_R32: ri[R[p]] = ~ri[R[p]]; break;
          case K.NEG_R32: { const v = r[R[p]]; r[R[p]] = AUX[p] & A_FLAGS ? fSub(c, 0xffffffff, 0x80000000, 0, v) : -v; break; }

          // ---- stack
          case K.PUSH_R: { const v = ri[R[p]], a = (ri[4] - 4) | 0; if ((o = ptw[a >>> 12]) >= 0 && (a & 4095) <= 4092) dv.setInt32(o + (a & 4095), v, true); else mem.w32(a, v); ri[4] = a; break; }
          case K.PUSH_I: { const sp = (ri[4] - 4) | 0; mem.w32(sp, IMM[p]); ri[4] = sp; break; }
          case K.PUSH_M: { const v = mem.r32((ri[(f = MF[p]) & 15] + (ri[(f >> 4) & 15] << (f >> 8)) + MD[p]) | 0), sp = (ri[4] - 4) | 0; mem.w32(sp, v); ri[4] = sp; break; }
          case K.POP_R: { const a = ri[4], v = ((o = pt[a >>> 12]) >= 0 && (a & 4095) <= 4092 ? dv.getUint32(o + (a & 4095), true) : mem.r32(a)); ri[4] = (a + 4) | 0; r[R[p]] = v; break; }
          case K.LEAVE: { const sp = ri[5], v = mem.r32(sp); ri[4] = (sp + 4) | 0; r[5] = v; break; }
          case K.CWDE: ri[0] = (ri[0] << 16) >> 16; break;
          case K.CDQ: ri[2] = ri[0] >> 31; break;
          case K.NOP: break;

          // ---- control flow: always the last slot of a block; sets EIP
          case K.JCC: c.eip = (c.lazy === ALL ? condLazy(c, AUX[p]) : c.cond(AUX[p] & 15)) ? TGT[p] >>> 0 : NEXT[p] >>> 0; break;
          case K.JMP: c.eip = TGT[p] >>> 0; break;
          case K.CALL: { const sp = (ri[4] - 4) | 0; mem.w32(sp, NEXT[p]); ri[4] = sp; c.eip = TGT[p] >>> 0; break; }
          case K.CALL_R: { const t = r[E[p]], sp = (ri[4] - 4) | 0; mem.w32(sp, NEXT[p]); ri[4] = sp; c.eip = t; break; }
          case K.CALL_M: { const t = mem.r32((ri[(f = MF[p]) & 15] + (ri[(f >> 4) & 15] << (f >> 8)) + MD[p]) | 0), sp = (ri[4] - 4) | 0; mem.w32(sp, NEXT[p]); ri[4] = sp; c.eip = t; break; }
          case K.JMP_R: c.eip = r[E[p]]; break;
          case K.JMP_M: c.eip = mem.r32((ri[(f = MF[p]) & 15] + (ri[(f >> 4) & 15] << (f >> 8)) + MD[p]) | 0); break;
          case K.RET: { const sp = ri[4]; c.eip = mem.r32(sp); ri[4] = (sp + 4 + IMM[p]) | 0; break; }
          case K.SETCC_R: rb[E[p]] = c.cond(AUX[p] & 15) ? 1 : 0; break;
          case K.SETCC_M: mem.w8((ri[(f = MF[p]) & 15] + (ri[(f >> 4) & 15] << (f >> 8)) + MD[p]) | 0, c.cond(AUX[p] & 15) ? 1 : 0); break;
          default: throw new Error(`block engine: bad slot kind ${KIND[p]}`);
        }
        p++;
      }
    }
  } catch (e) {
    if (b === null) throw e;
    const k = p - base;
    c.icount += k;
    c.start = b.decs[k].start;
    throw c.fault(e);
  }
}

/** Block-cache statistics (diagnostics). */
export function blockStats(c: Cpu) {
  const k = c.blocks as Cache | null;
  return k ? { blocks: k.map.size, compiled: k.compiled, invalidated: k.invalidated, flushes: k.flushes, slots: k.s.n }
    : { blocks: 0, compiled: 0, invalidated: 0, flushes: 0, slots: 0 };
}

installBlockEngine(runBlocks);
