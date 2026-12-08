// Interpreter throughput smoke test: `npx tsx scripts/x86-perf.ts`.
// Runs ~10M simple instructions in two loops (register-only, and with
// memory/stack traffic) and prints instructions per second.
import { Cpu, Memory, ECX, ESI, ESP } from '../src/x86';

function run(name: string, body: number[], bodyInsns: number, iters: number) {
  const mem = new Memory(0x20000);
  mem.map(0x400000, 0x1000, 'code');
  mem.map(0x500000, 0x10000, 'data');
  // mov ecx, iters ; L: <body> ; dec ecx ; jnz L ; (then a nop we never reach)
  const loop = [...body, 0x49, 0x75, (-(body.length + 3)) & 0xff];
  mem.write(0x400000, [0xb9, iters & 0xff, (iters >> 8) & 0xff, (iters >> 16) & 0xff, iters >>> 24, ...loop, 0x90]);
  const cpu = new Cpu(mem);
  cpu.eip = 0x400000;
  cpu.r[ESI] = 0x500100;
  cpu.r[ESP] = 0x508000;
  const total = 1 + iters * (bodyInsns + 2);
  const t0 = performance.now();
  cpu.step(total);
  const ms = performance.now() - t0;
  if (cpu.icount !== total || cpu.r[ECX] !== 0) throw new Error(`${name}: ran ${cpu.icount}/${total}, ecx=${cpu.r[ECX]}`);
  console.log(`${name.padEnd(10)} ${total.toLocaleString()} insns in ${ms.toFixed(0)} ms = ${(total / ms / 1000).toFixed(1)} M insn/s`);
}
// register-only: add eax,ebx ; xor edx,eax ; (dec ; jnz) -> 4 insns/iter
run('reg-only', [0x01, 0xd8, 0x31, 0xc2], 2, 2_500_000);
// memory: mov [esi],eax ; add eax,[esi+4] ; push eax ; pop edx ; (dec ; jnz) -> 6 insns/iter
run('mem+stack', [0x89, 0x06, 0x03, 0x46, 0x04, 0x50, 0x5a], 4, 1_666_667);
