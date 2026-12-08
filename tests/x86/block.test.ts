// Block engine (src/x86/block.ts): self-modifying-code write guard, and a
// differential check against the reference loop (Cpu.useBlocks = false) at
// every possible step() budget, which exercises intra-block dead-flag
// elimination and the exact encoding used when a budget ends inside a block.

import { Cpu, Memory, blockStats, EAX, EBX, ECX, EDX, ESI, ESP } from '../../src/x86';

const CODE = 0x400000, DATA = 0x500000;

function machine(code: number[], blocks: boolean) {
  const mem = new Memory(0x20000);
  mem.map(CODE, 0x2000, 'code');
  mem.map(DATA, 0x10000, 'data');
  mem.write(CODE, code);
  const cpu = new Cpu(mem);
  cpu.useBlocks = blocks;
  cpu.eip = CODE;
  cpu.r[ESP] = DATA + 0x8000;
  cpu.r[ESI] = DATA + 0x100;
  return { mem, cpu };
}

const le32 = (v: number) => [v & 0xff, (v >>> 8) & 0xff, (v >>> 16) & 0xff, v >>> 24];

describe('block engine write guard', () => {
  it('re-decodes a block after the host rewrites its code', () => {
    // mov eax, 1 ; jmp $
    const { mem, cpu } = machine([0xb8, 1, 0, 0, 0, 0xeb, 0xfe], true);
    cpu.step(2);
    expect(cpu.r[EAX]).toBe(1);
    expect(blockStats(cpu).blocks).toBeGreaterThan(0);
    mem.w8(CODE + 1, 7); // through Memory: fires the guard
    cpu.eip = CODE;
    cpu.step(2);
    expect(cpu.r[EAX]).toBe(7);
    expect(blockStats(cpu).invalidated).toBeGreaterThan(0);
  });

  it('re-decodes a block after the guest stores into it', () => {
    // B2 at CODE+0x100: mov eax, imm32 ; jmp $
    // B1 at CODE:       mov byte [CODE+0x101], 9 ; jmp B2
    const code = new Array(0x110).fill(0x90);
    code.splice(0x100, 7, 0xb8, 5, 0, 0, 0, 0xeb, 0xfe);
    code.splice(0, 12, 0xc6, 0x05, ...le32(CODE + 0x101), 9, 0xe9, ...le32(0x100 - 12));
    const { cpu } = machine(code, true);
    cpu.eip = CODE + 0x100;
    cpu.step(2); // B2 decoded with imm 5
    expect(cpu.r[EAX]).toBe(5);
    cpu.eip = CODE;
    cpu.step(4); // B1 patches B2, then B2 runs again
    expect(cpu.r[EAX]).toBe(9);
  });
});

describe('block engine vs reference loop', () => {
  // A loop mixing flag producers whose flags are mostly dead, flag readers
  // (jcc, setcc, adc, pushfd), 16/8-bit forms, memory operands, x87 and a call.
  //   L: add eax, ebx ; xor edx, eax ; sub ebx, 3 ; inc word [esi] ; cmp eax, edx
  //      setl cl ; adc edx, 1 ; shl eax, 3 ; sar edx, 1 ; imul ebx, eax
  //      mov [esi+4], eax ; movsx eax, word [esi+4] ; test al, 1 ; pushfd ; pop edx
  //      fild dword [esi+4] ; fstp dword [esi+8] ; call F ; dec ecx ; jnz L ; jmp $
  //   F: add dword [esi+8], 1 ; ret
  const loop = [
    0x01, 0xd8, 0x31, 0xc2, 0x83, 0xeb, 0x03, 0x66, 0xff, 0x06, 0x39, 0xd0,
    0x0f, 0x9c, 0xc1, 0x83, 0xd2, 0x01, 0xc1, 0xe0, 0x03, 0xd1, 0xfa, 0x0f, 0xaf, 0xd8,
    0x89, 0x46, 0x04, 0x0f, 0xbf, 0x46, 0x04, 0xa8, 0x01, 0x9c, 0x5a,
    0xdb, 0x46, 0x04, 0xd9, 0x5e, 0x08,
  ];
  const callAt = loop.length;
  const F = 0x80;
  const body = [...loop, 0xe8, ...le32(F - (callAt + 5)), 0x49, 0x75];
  body.push((-(body.length + 1)) & 0xff, 0xeb, 0xfe);
  const code = [...body, ...new Array(F - body.length).fill(0x90), 0x83, 0x46, 0x08, 0x01, 0xc3];

  const state = (cpu: Cpu, mem: Memory) =>
    JSON.stringify([Array.from(cpu.r), cpu.eip, cpu.getFlags(), cpu.icount, Array.from(cpu.fpr), cpu.ftop, cpu.fempty, Array.from(mem.read(DATA, 0x200)), Array.from(mem.read(DATA + 0x7f00, 0x100))]);

  it('matches at every budget size 1..40 over 300 instructions', () => {
    for (let k = 1; k <= 40; k++) {
      const a = machine(code, true), b = machine(code, false);
      for (const m of [a, b]) { m.cpu.r[EAX] = 0x12345678; m.cpu.r[EBX] = 0x9abcdef1; m.cpu.r[ECX] = 50; m.cpu.r[EDX] = 7; }
      while (a.cpu.icount < 300) {
        a.cpu.step(k);
        b.cpu.step(k);
        expect(state(a.cpu, a.mem)).toBe(state(b.cpu, b.mem));
      }
    }
  });
});
