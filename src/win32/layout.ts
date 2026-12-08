// Guest address-space layout (tt-9cq).
//
// Every VIRTUAL address is the spike's (spike/dtemu.py), so heap pointers,
// stack pointers, TEBs and stub addresses are identical in both engines and
// lockstep traces / import-call logs compare by value. Only the MAPPED sizes
// shrink: the Memory page table maps sparse guest regions onto one compact
// backing ArrayBuffer, so a 1 MB stack slot can map just its top 256 KB.
//
// Measured with spike/measure_mem.py (bump-heap high-water; the spike's heap
// never returns address space, so the high-water is what must be mapped):
//   init                      heap 336 KB   stacks T1 6.4 KB, T2 0.4, T3 2.9, T4 1.4 KB
//   init + golden-40 speak    heap 349 KB   (live peak 281 KB, largest block 152 KB)
//   init + full aliyah speak  heap 970 KB   (live peak 902 KB, largest block 305 KB = the text;
//                             304,930 input bytes, 7,832 marks, 40.2 M samples; T3 stack 3.5 KB)
// VirtualAlloc and the misc area are unused/near-unused on this path (0 B / 64 B).

export const PAGE = 0x1000;
export const align = (x: number, a: number) => Math.ceil(x / a) * a;

/** Low 1 MB as in the spike: page 0..GDT..TEB_AREA..MISC_AREA (page 0 mapped, as in the spike). */
export const LOW_BASE = 0x00000000;
export const LOW_SIZE = 0x00100000;
export const GDT_ADDR = 0x00010000; // unused by the TS CPU (FS is a base, not a selector); kept for the map
export const TEB_AREA = 0x00020000; // PEB at TEB_AREA, thread tid's TEB at TEB_AREA + 0x1000*tid
export const MISC_AREA = 0x00060000; // strings handed to the guest (cmdline, env)

/** Stack slots: thread tid owns [STACK_AREA + STACK_SLOT*(tid-1), STACK_AREA + STACK_SLOT*tid). */
export const STACK_AREA = 0x00100000;
export const STACK_SLOT = 0x00100000; // spike STACK_SIZE: fixes stack_top and the TEB StackLimit value
/** Mapped top of each slot. Deepest measured use is 6.4 KB; anything deeper faults loudly. */
export const STACK_MAPPED = 0x00040000; // 256 KB
/** The spike allows 31; the DLL makes at most 5 (4 on the wave-file path). Stacks map lazily. */
export const MAX_THREADS = 8;

export const STUB_BASE = 0x02200000;
export const STUB_SIZE = 0x00010000;

export const HEAP_BASE = 0x03000000;
/**
 * Spike: 128 MB. 16 MB is ~16x the full-aliyah high-water. The allocator only
 * reuses exact-size free blocks (spike semantics, kept for address parity), so
 * every speak() of a new text length can strand ~2x the text size; 16 MB leaves
 * room for well over a dozen full-aliyah calls in one Worker before a re-init.
 */
export const HEAP_SIZE = 0x01000000; // 16 MB

export const VA_BASE = 0x40000000; // VirtualAlloc arena (unused on the wave-file path)
export const VA_SIZE = 0x00100000; // spike: 64 MB

export const IMAGE_BASE = 0x10000000; // dtUS.dll preferred base
export const LOADED_BASE = 0x30000000; // relocation target for secondary DLLs (spike)

/** Fixed regions (image size is the DLL's SizeOfImage rounded to 64 KB). */
export function memoryCapacity(imageMapped = 0x000a0000, extra = 0): number {
  return LOW_SIZE + STUB_SIZE + HEAP_SIZE + VA_SIZE + imageMapped + STACK_MAPPED * MAX_THREADS + extra;
}

export const stackTop = (tid: number) => STACK_AREA + STACK_SLOT * tid - 0x100;
export const tebOf = (tid: number) => TEB_AREA + 0x1000 * tid;
