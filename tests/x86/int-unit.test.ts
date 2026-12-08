// Hand-written cases the Unicorn vectors cover poorly.

import { Cpu, CpuFault, Memory, MemFault, DF, ZF, EAX, ECX, EDX, ESP, ESI, EDI, PAGE_SIZE } from '../../src/x86';

const CODE = 0x00400000, DATA = 0x00500000, STACK_TOP = 0x00510000;
const STUB = 0x02200000;

function setup(code: number[]) {
  const mem = new Memory(0x40000);
  mem.map(CODE, 0x1000, 'code');
  mem.map(DATA, 0x10000, 'data+stack');
  mem.map(STUB, 0x1000, 'stubs');
  mem.write(CODE, code);
  const cpu = new Cpu(mem);
  cpu.eip = CODE;
  cpu.r[ESP] = STACK_TOP;
  return { mem, cpu };
}

describe('rep string ops', () => {
  it('rep movsd with ECX=0 does nothing', () => {
    const { mem, cpu } = setup([0xf3, 0xa5]);
    mem.w32(DATA, 0x11223344);
    cpu.r[ESI] = DATA; cpu.r[EDI] = DATA + 0x100; cpu.r[ECX] = 0;
    cpu.setFlags(0x2 | ZF);
    cpu.step(1);
    expect(cpu.eip).toBe(CODE + 2);
    expect(cpu.r[ESI]).toBe(DATA);
    expect(cpu.r[EDI]).toBe(DATA + 0x100);
    expect(mem.r32(DATA + 0x100)).toBe(0);
    expect(cpu.icount).toBe(1);
  });

  it('repe cmpsb with ECX=0 leaves flags alone', () => {
    const { cpu } = setup([0xf3, 0xa6]);
    cpu.r[ESI] = DATA; cpu.r[EDI] = DATA; cpu.r[ECX] = 0;
    cpu.setFlags(0x2 | 0x1 | 0x800);
    cpu.step(1);
    expect(cpu.getFlags()).toBe(0x2 | 0x1 | 0x800);
  });

  it('rep movsd with DF=1 copies backwards, so an overlapping move upward is correct', () => {
    // memmove-style: copy 4 dwords from DATA to DATA+4, walking from the top down
    const { mem, cpu } = setup([0xfd, 0xf3, 0xa5, 0xfc]); // std; rep movsd; cld
    for (let i = 0; i < 5; i++) mem.w32(DATA + 4 * i, 0xa0 + i);
    cpu.r[ESI] = DATA + 12; cpu.r[EDI] = DATA + 16; cpu.r[ECX] = 4;
    cpu.step(2);
    expect(cpu.getFlags() & DF).toBe(DF);
    expect([0, 1, 2, 3, 4].map((i) => mem.r32(DATA + 4 * i))).toEqual([0xa0, 0xa0, 0xa1, 0xa2, 0xa3]);
    expect(cpu.r[ESI]).toBe(DATA - 4);
    expect(cpu.r[EDI]).toBe(DATA);
    expect(cpu.r[ECX]).toBe(0);
    cpu.step(1);
    expect(cpu.getFlags() & DF).toBe(0);
  });

  it('rep movsb with DF=0 forward overlap smears (byte-at-a-time semantics)', () => {
    const { mem, cpu } = setup([0xf3, 0xa4]);
    mem.write(DATA, [1, 2, 3, 4]);
    cpu.r[ESI] = DATA; cpu.r[EDI] = DATA + 1; cpu.r[ECX] = 3;
    cpu.step(1);
    expect(Array.from(mem.read(DATA, 4))).toEqual([1, 1, 1, 1]);
  });

  it('repne scasb stops on the match (strlen idiom)', () => {
    const { mem, cpu } = setup([0xf2, 0xae]);
    mem.write(DATA, [...'hello'].map((ch) => ch.charCodeAt(0)).concat([0]));
    cpu.r[EAX] = 0; cpu.r[EDI] = DATA; cpu.r[ECX] = 0xffffffff;
    cpu.step(1);
    expect(cpu.r[EDI]).toBe(DATA + 6);
    expect((~cpu.r[ECX] >>> 0) - 1).toBe(5);
    expect(cpu.getFlags() & ZF).toBe(ZF);
  });
});

describe('faults', () => {
  it('div by zero throws a JS error naming the EIP, with EIP left on the div', () => {
    const { cpu } = setup([0x90, 0xf7, 0xf1]); // nop; div ecx
    cpu.r[ECX] = 0; cpu.r[EAX] = 5;
    let err: unknown;
    try { cpu.step(2); } catch (e) { err = e; }
    expect(err).toBeInstanceOf(CpuFault);
    expect((err as Error).message).toMatch(/division by zero.*eip=0x400001/);
    expect((err as CpuFault).eip).toBe(CODE + 1);
    expect(cpu.eip).toBe(CODE + 1);
    expect(cpu.icount).toBe(1);
  });

  it('idiv quotient overflow (INT_MIN / -1) throws', () => {
    const { cpu } = setup([0xf7, 0xf9]); // idiv ecx
    cpu.r[EAX] = 0x80000000; cpu.r[EDX] = 0xffffffff; cpu.r[ECX] = 0xffffffff;
    expect(() => cpu.step(1)).toThrow(/quotient overflow.*eip=0x400000/);
  });

  it('div with a 64-bit dividend uses the exact path', () => {
    const { cpu } = setup([0xf7, 0xf1]); // div ecx: 0x12345678_9abcdef0 / 0x87654321
    cpu.r[EDX] = 0x12345678; cpu.r[EAX] = 0x9abcdef0; cpu.r[ECX] = 0x87654321;
    cpu.step(1);
    const d = 0x123456789abcdef0n, s = 0x87654321n;
    expect(cpu.r[EAX]).toBe(Number(d / s));
    expect(cpu.r[EDX]).toBe(Number(d % s));
  });

  it('unmapped access names the address and the EIP', () => {
    const { cpu } = setup([0x8b, 0x00]); // mov eax, [eax]
    cpu.r[EAX] = 0x12345678;
    expect(() => cpu.step(1)).toThrow(/unmapped read32 at 0x12345678 at eip=0x400000 \[8b00/);
  });

  it('int3 and unknown opcodes fault loudly', () => {
    expect(() => setup([0xcc]).cpu.step(1)).toThrow(/int3.*eip=0x400000/);
    expect(() => setup([0x0f, 0x0b]).cpu.step(1)).toThrow(/unimplemented opcode 0f 0b/);
  });

  it('x87 opcodes are installed (the index imports ops-x87)', () => {
    // On an empty stack these are x87 stack faults, not the "x87 not implemented" placeholder.
    for (const [op, m] of [[0xd8, 0xc0], [0xd9, 0xc0], [0xdd, 0xd8]]) expect(() => setup([op, m]).cpu.step(1)).toThrow(/x87 stack underflow/);
    expect(() => setup([0xda, 0xc0]).cpu.step(1)).toThrow(/unimplemented x87 da/);
  });
});

describe('fs segment', () => {
  it('mov eax, fs:[0] / mov fs:[0], esp go through the FS base (TEB SEH chain)', () => {
    const TEB = DATA + 0x2000;
    const { mem, cpu } = setup([0x64, 0xa1, 0, 0, 0, 0, 0x64, 0x89, 0x25, 0, 0, 0, 0, 0x64, 0x8b, 0x0d, 0x18, 0, 0, 0]);
    cpu.fsBase = TEB;
    mem.w32(TEB, 0xffffffff);
    mem.w32(TEB + 0x18, TEB);
    cpu.step(1);
    expect(cpu.r[EAX]).toBe(0xffffffff);
    cpu.step(1);
    expect(mem.r32(TEB)).toBe(STACK_TOP);
    cpu.step(1);
    expect(cpu.r[ECX]).toBe(TEB);
  });

  it('without fs: the same displacement is an absolute address', () => {
    const { cpu } = setup([0xa1, 0, 0, 0, 0]);
    cpu.fsBase = DATA;
    expect(() => cpu.step(1)).toThrow(/unmapped read32 at 0x00000000/);
  });

  it('lea ignores the segment base', () => {
    const { cpu } = setup([0x64, 0x8d, 0x40, 0x10]); // lea eax, fs:[eax+0x10]
    cpu.fsBase = DATA; cpu.r[EAX] = 0x100;
    cpu.step(1);
    expect(cpu.r[EAX]).toBe(0x110);
  });
});

describe('call/ret and the stub hook', () => {
  it('call rel32 pushes the return address; ret 8 pops it and the args', () => {
    // 400000: push 1; push 2; call 400010 ; (40000c) nop
    // 400010: ret 8
    const code = new Array(0x14).fill(0x90);
    code.splice(0, 9, 0x6a, 0x01, 0x6a, 0x02, 0xe8, 0x07, 0, 0, 0);
    code.splice(0x10, 3, 0xc2, 0x08, 0x00);
    const { mem, cpu } = setup(code);
    cpu.step(3);
    expect(cpu.eip).toBe(CODE + 0x10);
    expect(cpu.r[ESP]).toBe(STACK_TOP - 12);
    expect(mem.r32(STACK_TOP - 12)).toBe(CODE + 9);
    expect(mem.r32(STACK_TOP - 8)).toBe(2);
    cpu.step(1);
    expect(cpu.eip).toBe(CODE + 9);
    expect(cpu.r[ESP]).toBe(STACK_TOP);
  });

  it('call [mem] reads the target before pushing (esp-relative target)', () => {
    const { mem, cpu } = setup([0xff, 0x14, 0x24]); // call [esp]
    cpu.r[ESP] = STACK_TOP - 4;
    mem.w32(STACK_TOP - 4, CODE + 0x40);
    cpu.step(1);
    expect(cpu.eip).toBe(CODE + 0x40);
    expect(mem.r32(STACK_TOP - 8)).toBe(CODE + 3);
  });

  it('step() stops before executing when EIP enters the stub region', () => {
    // call [DATA] where [DATA] holds a stub address (an import thunk)
    const { mem, cpu } = setup([0xff, 0x15, ...le32(DATA), 0x90]);
    mem.w32(DATA, STUB + 0x10);
    mem.w8(STUB + 0x10, 0xcc); // int3: would fault if it ever executed
    cpu.stubBase = STUB; cpu.stubSize = 0x1000;
    expect(cpu.step(100)).toBe('stub');
    expect(cpu.eip).toBe(STUB + 0x10);
    expect(cpu.icount).toBe(1);
    // the host "returns" from the import: pop the return address, resume
    cpu.eip = cpu.pop32();
    expect(cpu.eip).toBe(CODE + 6);
    expect(cpu.step(1)).toBe('count');
    expect(cpu.eip).toBe(CODE + 7);
  });

  it('pop [esp] computes the address after the increment', () => {
    const { mem, cpu } = setup([0x8f, 0x04, 0x24]); // pop dword [esp]
    cpu.r[ESP] = STACK_TOP - 8;
    mem.w32(STACK_TOP - 8, 0xdeadbeef);
    cpu.step(1);
    expect(cpu.r[ESP]).toBe(STACK_TOP - 4);
    expect(mem.r32(STACK_TOP - 4)).toBe(0xdeadbeef);
  });
});

describe('memory', () => {
  it('32-bit access across two pages of one region', () => {
    const { mem } = setup([]);
    mem.w32(DATA + PAGE_SIZE - 2, 0x44332211);
    expect(mem.r32(DATA + PAGE_SIZE - 2)).toBe(0x44332211);
    expect(mem.r16(DATA + PAGE_SIZE - 1)).toBe(0x3322);
  });

  it('access across two separately mapped regions takes the byte path', () => {
    const mem = new Memory(0x3000);
    mem.map(0x2000, 0x1000, 'b');
    mem.map(0x1000, 0x1000, 'a'); // adjacent in guest space, reversed in the backing buffer
    mem.w32(0x1ffe, 0xa1b2c3d4);
    expect(mem.r32(0x1ffe)).toBe(0xa1b2c3d4);
    expect(mem.r8(0x2000)).toBe(0xb2);
  });

  it('a straddling write into an unmapped page faults without a partial store', () => {
    const mem = new Memory(0x1000);
    mem.map(0x1000, 0x1000);
    expect(() => mem.w32(0x1ffe, 0xffffffff)).toThrow(MemFault);
    expect(mem.r16(0x1ffe)).toBe(0);
    expect(() => mem.r32(0x1ffe)).toThrow(/unmapped read32 at 0x00001ffe/);
  });

  it('readCString, map validation', () => {
    const mem = new Memory(0x2000);
    mem.map(0x1000, 0x1000);
    mem.write(0x1010, [0x68, 0x69, 0]);
    expect(mem.readCString(0x1010)).toBe('hi');
    expect(() => mem.map(0x1000, 0x1000)).toThrow(/already mapped/);
    expect(() => mem.map(0x1001, 0x1000)).toThrow(/page-aligned/);
    expect(() => mem.map(0x8000, 0x2000)).toThrow(/out of backing memory/);
    expect(mem.isMapped(0x1ffc, 4)).toBe(true);
    expect(mem.isMapped(0x1ffc, 5)).toBe(false);
  });
});

describe('flags plumbing', () => {
  it('inc preserves a lazily computed CF', () => {
    const { cpu } = setup([0x83, 0xe8, 0x01, 0x40]); // sub eax, 1 (eax=0 -> CF); inc eax
    cpu.r[EAX] = 0;
    cpu.step(2);
    expect(cpu.getFlags() & 0x1).toBe(1);
    expect(cpu.getFlags() & ZF).toBe(ZF);
  });

  it('sahf/lahf round-trip and cmc on a lazy CF', () => {
    const { cpu } = setup([0x39, 0xc0, 0xf5, 0x9f]); // cmp eax,eax; cmc; lahf
    cpu.step(3);
    expect((cpu.r[EAX] >>> 8) & 0xff).toBe(0x47); // ZF|PF|CF|bit1
  });

  it('mul edx:eax 32x32 full product', () => {
    const { cpu } = setup([0xf7, 0xe1]); // mul ecx
    cpu.r[EAX] = 0xffffffff; cpu.r[ECX] = 0xffffffff;
    cpu.step(1);
    expect(cpu.r[EDX]).toBe(0xfffffffe);
    expect(cpu.r[EAX]).toBe(1);
  });
});

function le32(v: number) {
  return [v & 0xff, (v >>> 8) & 0xff, (v >>> 16) & 0xff, v >>> 24];
}
