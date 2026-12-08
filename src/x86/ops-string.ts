// String ops: movs cmps stos lods scas (byte / word / dword), with rep,
// repe and repne. A rep-prefixed op runs to completion as one instruction.
// Source is seg:ESI (segment override honoured), destination ES:EDI (base 0).

import { type Cpu, type Size, DF, EAX, ECX, ESI, EDI } from './cpu';
import { on } from './decode';

type Elem = (c: Cpu, sz: Size, d: number) => void;

const movs: Elem = (c, sz, d) => {
  c.wr(sz, c.r[EDI], c.rd(sz, (c.r[ESI] + c.seg) >>> 0));
  c.r[ESI] += d;
  c.r[EDI] += d;
};
const cmps: Elem = (c, sz, d) => {
  const a = c.rd(sz, (c.r[ESI] + c.seg) >>> 0), b = c.rd(sz, c.r[EDI]);
  c.setSub(sz, a, b, 0);
  c.r[ESI] += d;
  c.r[EDI] += d;
};
const stos: Elem = (c, sz, d) => {
  c.wr(sz, c.r[EDI], c.getR(sz, EAX));
  c.r[EDI] += d;
};
const lods: Elem = (c, sz, d) => {
  c.setR(sz, EAX, c.rd(sz, (c.r[ESI] + c.seg) >>> 0));
  c.r[ESI] += d;
};
const scas: Elem = (c, sz, d) => {
  c.setSub(sz, c.getR(sz, EAX), c.rd(sz, c.r[EDI]), 0);
  c.r[EDI] += d;
};

function stringOp(elem: Elem, compares: boolean) {
  return (c: Cpu, op: number) => {
    const sz: Size = op & 1 ? c.opsz : 8;
    const d = (c.flags & DF ? -sz : sz) >> 3;
    if (!c.rep) return elem(c, sz, d);
    const r = c.r;
    const whileZ = c.rep === 0xf3; // repe for cmps/scas
    while (r[ECX] !== 0) {
      elem(c, sz, d);
      r[ECX]--;
      if (compares && c.zf() !== whileZ) break;
    }
  };
}

on([0xa4, 0xa5], stringOp(movs, false));
on([0xa6, 0xa7], stringOp(cmps, true));
on([0xaa, 0xab], stringOp(stos, false));
on([0xac, 0xad], stringOp(lods, false));
on([0xae, 0xaf], stringOp(scas, true));
