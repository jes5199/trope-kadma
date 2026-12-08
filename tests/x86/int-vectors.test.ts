// Unicorn single-instruction vectors (tests/vectors/int.json, see its README).
// For each vector: set pre-state, execute exactly one instruction, then check
// registers (absent from post = unchanged), EFLAGS under flagMask, and every
// byte of the data+stack region (written bytes = post.mem, the rest unchanged).

import { readFileSync } from 'node:fs';
import { Cpu, Memory, REG_NAMES } from '../../src/x86';

interface MemRec { addr: number; hex: string }
interface Vec {
  id: string;
  asm: string;
  bytes: string;
  pre: { regs: Record<string, number>; mem: MemRec[] };
  post: { regs: Record<string, number>; mem: MemRec[] };
  flagMask: number;
  fsBase?: number;
}

const file = JSON.parse(readFileSync('tests/vectors/int.json', 'utf8')) as {
  meta: { layout: { code: number; data: number; stack: number; regionEnd: number } };
  vectors: Vec[];
};
const { code: CODE, data: DATA, regionEnd: END } = file.meta.layout;

const unhex = (h: string) => Uint8Array.from(h.match(/../g) ?? [], (b) => parseInt(b, 16));
const h32 = (v: number) => '0x' + (v >>> 0).toString(16).padStart(8, '0');

const mem = new Memory(0x4000);
mem.map(CODE, 0x1000, 'code');
mem.map(DATA, END - DATA, 'data+stack');
const cpu = new Cpu(mem);

/** Run one vector; return the list of mismatches (empty = pass). */
export function runVector(v: Vec): string[] {
  mem.write(CODE, new Uint8Array(0x1000));
  mem.write(DATA, new Uint8Array(END - DATA));
  mem.write(CODE, unhex(v.bytes));
  for (const m of v.pre.mem) mem.write(m.addr, unhex(m.hex));
  const before = mem.read(DATA, END - DATA);

  REG_NAMES.forEach((n, i) => { cpu.r[i] = v.pre.regs[n]; });
  cpu.eip = v.pre.regs.eip;
  cpu.setFlags(v.pre.regs.eflags);
  cpu.fsBase = v.fsBase ?? 0;

  const errs: string[] = [];
  try {
    cpu.step(1);
  } catch (e) {
    return [`threw: ${(e as Error).message}`];
  }

  for (const [i, n] of REG_NAMES.entries()) {
    const want = v.post.regs[n] ?? v.pre.regs[n];
    if (cpu.r[i] !== want) errs.push(`${n}: got ${h32(cpu.r[i])} want ${h32(want)}`);
  }
  if (cpu.eip !== v.post.regs.eip) errs.push(`eip: got ${h32(cpu.eip)} want ${h32(v.post.regs.eip)}`);
  const fl = cpu.getFlags(), wantFl = v.post.regs.eflags;
  const diff = (fl ^ wantFl) & v.flagMask;
  if (diff) {
    const names = ['CF', '', 'PF', '', 'AF', '', 'ZF', 'SF', '', '', 'DF', 'OF'];
    const bad = names.filter((nm, b) => nm && diff & (1 << b)).join(',');
    errs.push(`eflags[${bad}]: got ${h32(fl)} want ${h32(wantFl)} (mask ${h32(v.flagMask)})`);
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
  return errs;
}

describe('int.json Unicorn vectors', () => {
  it('has the expected vector count', () => {
    expect(file.vectors.length).toBe(5867);
  });
  it.each(file.vectors.map((v) => [v.id, v.asm, v] as const))('%s  %s', (id, asm, v) => {
    const errs = runVector(v);
    if (errs.length) throw new Error(`vector ${id} (${asm}) [${v.bytes}]:\n  ${errs.join('\n  ')}`);
  });
});
