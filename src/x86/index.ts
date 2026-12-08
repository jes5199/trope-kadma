// Public entry for the i386 interpreter. Importing this module installs the
// integer handlers into the decode tables and the x87 ones.
import './ops-int';
import './ops-x87';
import './block'; // pre-decoded block engine behind Cpu.step (Cpu.useBlocks = false: reference loop)

export { Cpu, CpuFault, type StopReason, type Size, REG_NAMES, CF, PF, AF, ZF, SF, DF, OF, OSZAPC } from './cpu';
export { EAX, ECX, EDX, EBX, ESP, EBP, ESI, EDI } from './cpu';
export { Memory, MemFault, PAGE_SIZE } from './mem';
export { installX87, modrm } from './decode';
export { blockStats } from './block';
