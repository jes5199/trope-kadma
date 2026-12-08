// Diagnostic: per-EIP execution histogram of the DECtalk bench workload (hello + golden10).
//   npx tsx scripts/eip-histogram.ts [topN]
import { readFileSync } from 'node:fs';
import { Cpu } from '../src/x86';
import { OP1 } from '../src/x86/decode';
import { ROOT_FILES, HELLO, goldenPrefix, runBench } from './lib/dectalk-bench-core';

const hist = new Map<number, number>();
const opc = new Map<string, number>();
Cpu.prototype.step = function (this: Cpu, n: number) {
  for (let i = 0; i < n; i++) {
    const eip = this.eip;
    if (((eip - this.stubBase) >>> 0) < this.stubSize) return 'stub';
    hist.set(eip, (hist.get(eip) ?? 0) + 1);
    let k = eip, b = this.mem.r8(k), key = '';
    while (b === 0x66 || b === 0xf3 || b === 0xf2 || b === 0x0f) { key += b.toString(16) + ' '; b = this.mem.r8(++k); }
    key += b.toString(16).padStart(2, '0');
    if (b >= 0x80 && b <= 0x83 || b >= 0xc0 && b <= 0xc1 || b >= 0xd0 && b <= 0xdf || b === 0xf7 || b === 0xff || b === 0xf6) key += '/' + ((this.mem.r8(k + 1) >> 3) & 7) + (this.mem.r8(k + 1) >= 0xc0 ? 'r' : 'm');
    opc.set(key, (opc.get(key) ?? 0) + 1);
    this.start = eip; this.opsz = 32; this.rep = 0; this.seg = 0;
    const op = this.mem.r8(eip); this.eip = (eip + 1) >>> 0;
    try { OP1[op](this, op); } catch (e) { this.eip = eip; throw e; }
    this.icount++;
  }
  return 'count';
};
const files = Object.fromEntries(ROOT_FILES.map((f) => [f, new Uint8Array(readFileSync(`vendor/dectalk/${f}`))]));
runBench(files, [{ name: 'hw', text: 'hello world.' }, { name: 'hello', text: HELLO },
  { name: 'g', text: goldenPrefix(readFileSync('local/fixtures/breisheet-rishon-207.txt', 'latin1'), 10) }], () => 0);
const tot = [...hist.values()].reduce((a, b) => a + b, 0);
const top = +(process.argv[2] ?? 40);
const pages = new Map<number, number>();
for (const [e, n] of hist) pages.set(e >>> 12, (pages.get(e >>> 12) ?? 0) + n);
console.log('total', tot, 'distinct eips', hist.size);
console.log('pages:', [...pages].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([p, n]) => `0x${(p << 12 >>> 0).toString(16)} ${(100 * n / tot).toFixed(1)}%`).join('  '));
console.log('opcodes:');
for (const [k, n] of [...opc].sort((a, b) => b[1] - a[1]).slice(0, top)) console.log(`  ${(100 * n / tot).toFixed(2).padStart(6)}%  ${k}`);
if (process.env.HIST_OUT) (await import('node:fs')).writeFileSync(process.env.HIST_OUT, JSON.stringify([...hist]));
