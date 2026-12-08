// Hand-written x87 cases the Unicorn vectors do not reach: the stack-fault
// policy, fptan out of range, the power-on state, and the rounding helpers.

import { Cpu, CpuFault, Memory, EAX } from '../../src/x86';
import { roundF32, roundInt } from '../../src/x86/ops-x87';

const CODE = 0x00400000, DATA = 0x00500000;

function setup(code: number[]) {
  const mem = new Memory(0x4000);
  mem.map(CODE, 0x1000, 'code');
  mem.map(DATA, 0x1000, 'data');
  mem.write(CODE, code);
  const cpu = new Cpu(mem);
  cpu.eip = CODE;
  return { mem, cpu };
}
const fld1 = [0xd9, 0xe8];

describe('x87 state', () => {
  it('starts with the Windows default CW, an empty stack and SW = 0', () => {
    const { cpu } = setup([]);
    expect(cpu.fcw).toBe(0x027f);
    expect(cpu.getFTag()).toBe(0xffff);
    expect(cpu.getFSW()).toBe(0);
  });
  it('fnstsw ax reports TOP and condition codes', () => {
    // fld1; fldz; fcompp; fnstsw ax  → 0 < 1: C0 set, TOP back to 0
    const { cpu } = setup([...fld1, 0xd9, 0xee, 0xde, 0xd9, 0xdf, 0xe0]);
    cpu.r[EAX] = 0xdead0000;
    cpu.step(4);
    expect(cpu.r[EAX]).toBe(0xdead0100);
    expect(cpu.getFTag()).toBe(0xffff);
  });
});

describe('x87 stack faults throw (policy: see ops-x87.ts header)', () => {
  it('a 9th push is a stack overflow', () => {
    const { cpu } = setup(Array(9).fill(fld1).flat());
    cpu.step(8);
    expect(cpu.getFTag()).toBe(0);
    expect(() => cpu.step(1)).toThrow(CpuFault);
    expect(() => { cpu.eip = CODE + 16; cpu.step(1); }).toThrow(/x87 stack overflow.*eip=0x400010/);
  });
  it('reading an empty register is a stack underflow', () => {
    const { cpu } = setup([0xd8, 0xc1]); // fadd st(1) on an empty stack
    expect(() => cpu.step(1)).toThrow(/x87 stack underflow: ST\(\d\) is empty \[d8c1\]/);
    expect(cpu.eip).toBe(CODE);
  });
  it('unimplemented forms fault with their encoding', () => {
    const { cpu } = setup([0xd9, 0xe5]); // fxam (still unimplemented)
    expect(() => cpu.step(1)).toThrow(/unimplemented x87 d9 reg \/4 \[d9e5\]/);
  });
  it('constant loads push their values (fldpi, fldlg2 first met in English synthesis)', () => {
    const { cpu } = setup([0xd9, 0xeb, 0xd9, 0xec]);
    cpu.step(2);
    expect(cpu.fpr[cpu.ftop]).toBe(Math.log10(2));
    expect(cpu.fpr[(cpu.ftop + 1) & 7]).toBe(Math.PI);
  });
});

describe('fptan', () => {
  it('|x| >= 2^63 sets C2 and leaves the stack alone', () => {
    const { cpu, mem } = setup([0xdd, 0x05, ...[0, 0, 0x50, 0], 0xd9, 0xf2]); // fld qword [DATA]; fptan
    const dv = new DataView(new ArrayBuffer(8));
    dv.setFloat64(0, 2 ** 64, true);
    mem.write(DATA, new Uint8Array(dv.buffer));
    cpu.step(2);
    expect(cpu.getFSW() & 0x400).toBe(0x400);
    expect(cpu.ftop).toBe(7);
    expect(cpu.fpr[7]).toBe(2 ** 64);
  });
});

describe('rounding helpers', () => {
  it('roundInt honours every RC mode, ties to even', () => {
    const cases: [number, number[]][] = [
      [2.5, [2, 2, 3, 2]], [3.5, [4, 3, 4, 3]], [-2.5, [-2, -3, -2, -2]], [-2.4, [-2, -3, -2, -2]],
    ];
    for (const [x, want] of cases) for (let rc = 0; rc < 4; rc++) expect(roundInt(x, rc)).toBe(want[rc]);
  });
  it('roundF32 rounds in the requested direction', () => {
    const x = 1 + 2 ** -30; // between 1 and 1 + 2^-23
    expect(roundF32(x, 0)).toBe(1);
    expect(roundF32(x, 1)).toBe(1);
    expect(roundF32(x, 2)).toBe(1 + 2 ** -23);
    expect(roundF32(-x, 1)).toBe(-(1 + 2 ** -23));
    expect(roundF32(-x, 3)).toBe(-1);
    expect(roundF32(2 ** -160, 2)).toBe(2 ** -149); // up from +0 to the smallest subnormal
    expect(roundF32(1e300, 3)).toBe(3.4028234663852886e38); // truncate: max finite, not Inf
    expect(roundF32(1e300, 0)).toBe(Infinity);
  });
  it('fistp m16 saturates NaN and overflow to 0x8000', () => {
    const { cpu, mem } = setup([0xdf, 0x1d, ...[0, 0, 0x50, 0]]); // fistp word [DATA]
    for (const v of [NaN, 32768, -32769, Infinity]) {
      cpu.eip = CODE;
      cpu.fempty = 0x7f; cpu.ftop = 7; cpu.fpr[7] = v;
      cpu.step(1);
      expect(mem.r16(DATA)).toBe(0x8000);
    }
  });
});
