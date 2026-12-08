// Integer instruction set entry point. This module holds data movement,
// stack, control flow, setcc and flag ops, and pulls in the ALU
// (ops-alu.ts) and string (ops-string.ts) handlers. Importing it installs
// every integer handler into the decode tables.

import { type Cpu, type Size, CF, PF, AF, ZF, SF, DF, EAX, ECX, ESP, EBP, sext } from './cpu';
import { on, on2, modrm, range, markInstalled } from './decode';
import './ops-alu';
import './ops-string';

const szOf = (c: Cpu, op: number): Size => (op & 1 ? c.opsz : 8);

// ------------------------------------------------------------ mov
on([0x88, 0x89], (c, op) => { const sz = szOf(c, op); modrm(c); c.writeE(sz, c.readG(sz)); });
on([0x8a, 0x8b], (c, op) => { const sz = szOf(c, op); modrm(c); c.writeG(sz, c.readE(sz)); });
on([0xc6, 0xc7], (c, op) => {
  const sz = szOf(c, op);
  modrm(c);
  if (c.reg !== 0) c.raise(`unimplemented ${op.toString(16)} /${c.reg}`);
  c.writeE(sz, c.fetchImm(sz));
});
on(range(0xb0, 0xb7), (c, op) => c.set8(op & 7, c.fetch8()));
on(range(0xb8, 0xbf), (c, op) => c.setR(c.opsz, op & 7, c.fetchImm(c.opsz)));
// moffs: A0 AL,[d32]  A1 eAX,[d32]  A2 [d32],AL  A3 [d32],eAX
on(range(0xa0, 0xa3), (c, op) => {
  const sz = szOf(c, op);
  const a = (c.fetch32() + c.seg) >>> 0;
  if (op < 0xa2) c.setR(sz, EAX, c.rd(sz, a));
  else c.wr(sz, a, c.getR(sz, EAX));
});
on(0x8d, (c) => {
  // lea: the address without any segment base
  const seg = c.seg;
  c.seg = 0;
  modrm(c);
  c.seg = seg;
  if (c.mod === 3) c.raise('lea with register operand (#UD)');
  c.writeG(c.opsz, c.ea);
});

// movzx / movsx
on2([0xb6, 0xb7, 0xbe, 0xbf], (c, op) => {
  const src: Size = op & 1 ? 16 : 8;
  modrm(c);
  const v = c.readE(src);
  c.writeG(c.opsz, op >= 0xbe ? sext(src, v) >>> 0 : v);
});

// xchg
on([0x86, 0x87], (c, op) => {
  const sz = szOf(c, op);
  modrm(c);
  const a = c.readE(sz), b = c.readG(sz);
  c.writeE(sz, b);
  c.writeG(sz, a);
});
on(0x90, () => {}); // nop (xchg eax, eax)
on(range(0x91, 0x97), (c, op) => {
  const sz = c.opsz, i = op & 7;
  const t = c.getR(sz, EAX);
  c.setR(sz, EAX, c.getR(sz, i));
  c.setR(sz, i, t);
});

// ------------------------------------------------------------ stack
on(range(0x50, 0x57), (c, op) => c.push(c.opsz, c.getR(c.opsz, op & 7))); // push esp pushes the old value
on(range(0x58, 0x5f), (c, op) => { const v = c.pop(c.opsz); c.setR(c.opsz, op & 7, v); });
on(0x68, (c) => c.push(c.opsz, c.fetchImm(c.opsz)));
on(0x6a, (c) => c.push(c.opsz, c.fetchS8() >>> 0));
on(0x8f, (c) => {
  modrm(c);
  if (c.reg !== 0) c.raise(`unimplemented 8f /${c.reg}`);
  const v = c.pop(c.opsz);
  // SDM: an ESP-based destination address is computed after ESP is incremented
  if (c.mod !== 3 && c.eaEspBase) c.ea = (c.ea + (c.opsz >> 3)) >>> 0;
  c.writeE(c.opsz, v);
});
on(0x60, (c) => { // pushad
  const sp = c.r[ESP];
  for (let i = 0; i < 8; i++) c.push32(i === ESP ? sp : c.r[i]);
});
on(0x61, (c) => { // popad (the saved esp is discarded)
  for (let i = 7; i >= 0; i--) { const v = c.pop32(); if (i !== ESP) c.r[i] = v; }
});
on(0x9c, (c) => c.push32(c.getFlags() & 0x00fcffff)); // pushfd (VM, RF read as 0)
on(0x9d, (c) => c.setFlags((c.getFlags() & ~0x00244fd5) | (c.pop32() & 0x00244fd5))); // popfd
on(0xc9, (c) => { c.r[ESP] = c.r[EBP]; c.r[EBP] = c.pop32(); }); // leave
on(0xc8, (c) => { // enter imm16, 0
  const size = c.fetch16(), level = c.fetch8() & 0x1f;
  if (level) c.raise('enter with nesting level > 0');
  c.push32(c.r[EBP]);
  c.r[EBP] = c.r[ESP];
  c.r[ESP] -= size;
});

// ------------------------------------------------------------ control flow
const jump = (c: Cpu, rel: number) => { c.eip = (c.eip + rel) >>> 0; };
on(range(0x70, 0x7f), (c, op) => { const rel = c.fetchS8(); if (c.cond(op & 15)) jump(c, rel); });
on2(range(0x80, 0x8f), (c, op) => { const rel = c.fetch32() | 0; if (c.cond(op & 15)) jump(c, rel); });
on(0xeb, (c) => { const rel = c.fetchS8(); jump(c, rel); });
on(0xe9, (c) => { const rel = c.fetch32() | 0; jump(c, rel); });
on(0xe8, (c) => { const rel = c.fetch32() | 0; c.push32(c.eip); jump(c, rel); });
on(0xc3, (c) => { c.eip = c.pop32(); });
on(0xc2, (c) => { const n = c.fetch16(); c.eip = c.pop32(); c.r[ESP] += n; });
// loop/loope/loopne/jecxz
on([0xe0, 0xe1, 0xe2], (c, op) => {
  const rel = c.fetchS8();
  c.r[ECX]--;
  if (c.r[ECX] !== 0 && (op === 0xe2 || c.zf() === (op === 0xe1))) jump(c, rel);
});
on(0xe3, (c) => { const rel = c.fetchS8(); if (c.r[ECX] === 0) jump(c, rel); });

// group 5: FF /0 inc /1 dec /2 call /4 jmp /6 push
on(0xff, (c) => {
  modrm(c);
  const sz = c.opsz;
  switch (c.reg) {
    case 0: c.writeE(sz, c.setIncDec(sz, c.readE(sz), false)); break;
    case 1: c.writeE(sz, c.setIncDec(sz, c.readE(sz), true)); break;
    case 2: { const t = c.readE(32); c.push32(c.eip); c.eip = t; break; }
    case 4: c.eip = c.readE(32); break;
    case 6: c.push(sz, c.readE(sz)); break;
    default: c.raise(`unimplemented ff /${c.reg}`);
  }
});

on2(range(0x90, 0x9f), (c, op) => { modrm(c); c.writeE(8, c.cond(op & 15) ? 1 : 0); });

// ------------------------------------------------------------ flags
on(0xf5, (c) => { c.commitCF(); c.flags ^= CF; });          // cmc
on(0xf8, (c) => { c.commitCF(); c.flags &= ~CF; });         // clc
on(0xf9, (c) => { c.commitCF(); c.flags |= CF; });          // stc
on(0xfc, (c) => { c.flags &= ~DF; });                       // cld
on(0xfd, (c) => { c.flags |= DF; });                        // std
on([0xfa, 0xfb], () => {});                                 // cli/sti: no interrupts here
const SAHF = SF | ZF | AF | PF | CF;
on(0x9e, (c) => c.setEager((c.r[EAX] >>> 8) & 0xff, SAHF)); // sahf
on(0x9f, (c) => c.set8(4, (c.getFlags() & SAHF) | 0x2));    // lahf
on(0x9b, () => {}); // wait/fwait: the x87 model raises no pending exceptions

// ------------------------------------------------------------ traps
on(0xcc, (c) => c.raise('int3 (breakpoint)'));
on(0xcd, (c) => c.raise(`int ${c.fetch8().toString(16)}`));
on(0xf4, (c) => c.raise('hlt'));

markInstalled();
