// PE32 loader (port of the load_pe half of spike/dtemu.py, which uses pefile).
//
//   parsePE(bytes)              headers, sections, relocations, imports, exports
//   mapImage(pe, base)          the memory image pefile.get_memory_mapped_image(ImageBase=base)
//                               would produce, zero-padded to the 64 KB-aligned SizeOfImage
//   loadPE(mem, bytes, opts)    map it into guest memory, patch every IAT slot with a stub
//                               address from opts.mkstub, and resolve exports
//
// Tested against tests/vectors/layout.json (spike/dump_layout.py): image SHA-256 after
// load, the rebased image's SHA-256, the stub map and the export table.

import type { Memory } from '../x86';
import { align } from './layout';

export interface Section {
  name: string;
  va: number; // RVA
  vsize: number;
  rawSize: number;
  rawPtr: number;
}

export interface Import {
  dll: string; // upper-cased, as the spike keys stubs ("KERNEL32.DLL")
  name: string; // or "#ord"
  /** RVA of the IAT slot */
  slotRva: number;
}

export interface PEInfo {
  bytes: Uint8Array;
  imageBase: number;
  sizeOfImage: number;
  sizeOfHeaders: number;
  entryRva: number;
  sections: Section[];
  /** RVAs of HIGHLOW (type 3) relocation targets, in table order */
  relocs: number[];
  imports: Import[];
  /** name or "#ord" -> RVA */
  exports: Map<string, number>;
}

const dv = (b: Uint8Array) => new DataView(b.buffer, b.byteOffset, b.byteLength);

function asciiz(b: Uint8Array, off: number): string {
  let s = '';
  for (let i = off; i < b.length && b[i]; i++) s += String.fromCharCode(b[i]);
  return s;
}

export function parsePE(bytes: Uint8Array): PEInfo {
  const d = dv(bytes);
  if (d.getUint16(0, true) !== 0x5a4d) throw new Error('PE: no MZ header');
  const peOff = d.getUint32(0x3c, true);
  if (d.getUint32(peOff, true) !== 0x4550) throw new Error('PE: no PE signature');
  const coff = peOff + 4;
  const nsec = d.getUint16(coff + 2, true);
  const optSize = d.getUint16(coff + 16, true);
  const opt = coff + 20;
  if (d.getUint16(opt, true) !== 0x10b) throw new Error('PE: not PE32');
  const entryRva = d.getUint32(opt + 16, true);
  const imageBase = d.getUint32(opt + 28, true);
  const sizeOfImage = d.getUint32(opt + 56, true);
  const sizeOfHeaders = d.getUint32(opt + 60, true);
  const ndirs = d.getUint32(opt + 92, true);
  const dir = (i: number) =>
    i < ndirs ? { rva: d.getUint32(opt + 96 + 8 * i, true), size: d.getUint32(opt + 100 + 8 * i, true) } : { rva: 0, size: 0 };

  const sections: Section[] = [];
  for (let i = 0, s = opt + optSize; i < nsec; i++, s += 40) {
    let name = '';
    for (let k = 0; k < 8 && bytes[s + k]; k++) name += String.fromCharCode(bytes[s + k]);
    sections.push({
      name,
      vsize: d.getUint32(s + 8, true),
      va: d.getUint32(s + 12, true),
      rawSize: d.getUint32(s + 16, true),
      rawPtr: d.getUint32(s + 20, true),
    });
  }
  /** File offset of an RVA. */
  const off = (rva: number): number => {
    for (const s of sections)
      if (rva >= s.va && rva < s.va + Math.max(s.vsize, s.rawSize)) return s.rawPtr + (rva - s.va);
    if (rva < sizeOfHeaders) return rva;
    throw new Error(`PE: RVA 0x${rva.toString(16)} not in any section`);
  };

  // Base relocations
  const relocs: number[] = [];
  const rd = dir(5);
  for (let p = rd.rva, end = rd.rva + rd.size; p < end; ) {
    const o = off(p);
    const page = d.getUint32(o, true), blk = d.getUint32(o + 4, true);
    if (blk < 8) break;
    for (let k = 8; k < blk; k += 2) {
      const e = d.getUint16(o + k, true);
      const type = e >> 12;
      if (type === 0) continue; // ABSOLUTE padding
      if (type !== 3) throw new Error(`PE: unsupported relocation type ${type}`);
      relocs.push(page + (e & 0xfff));
    }
    p += blk;
  }

  // Imports
  const imports: Import[] = [];
  const id = dir(1);
  if (id.rva) {
    for (let p = off(id.rva); ; p += 20) {
      const oft = d.getUint32(p, true), nameRva = d.getUint32(p + 12, true), ft = d.getUint32(p + 16, true);
      if (!oft && !nameRva && !ft) break;
      const dll = asciiz(bytes, off(nameRva)).toUpperCase();
      const lookup = oft || ft;
      for (let i = 0; ; i++) {
        const t = d.getUint32(off(lookup + 4 * i), true);
        if (!t) break;
        const name = t & 0x80000000 ? `#${t & 0xffff}` : asciiz(bytes, off(t) + 2);
        imports.push({ dll, name, slotRva: ft + 4 * i });
      }
    }
  }

  // Exports
  const exports = new Map<string, number>();
  const ed = dir(0);
  if (ed.rva) {
    const e = off(ed.rva);
    const ordBase = d.getUint32(e + 16, true);
    const nfun = d.getUint32(e + 20, true), nnames = d.getUint32(e + 24, true);
    const funs = d.getUint32(e + 28, true), names = d.getUint32(e + 32, true), ords = d.getUint32(e + 36, true);
    const nameOf = new Map<number, string>();
    for (let i = 0; i < nnames; i++) {
      const idx = d.getUint16(off(ords + 2 * i), true);
      nameOf.set(idx, asciiz(bytes, off(d.getUint32(off(names + 4 * i), true))));
    }
    for (let i = 0; i < nfun; i++) {
      const rva = d.getUint32(off(funs + 4 * i), true);
      if (!rva) continue;
      const nm = nameOf.get(i);
      if (nm) exports.set(nm, rva);
      exports.set(`#${ordBase + i}`, rva);
    }
  }

  return { bytes, imageBase, sizeOfImage, sizeOfHeaders, entryRva, sections, relocs, imports, exports };
}

/** Mapped (64 KB-aligned) size, as the spike maps it. */
export const mappedSize = (pe: PEInfo) => align(pe.sizeOfImage, 0x10000);

/**
 * The memory image at `base`: headers, then each section's raw data at its RVA
 * (pefile semantics: a section with no raw data and no virtual size is skipped;
 * raw data is copied in full), then HIGHLOW relocations by (base - imageBase).
 */
export function mapImage(pe: PEInfo, base = pe.imageBase): Uint8Array {
  const img = new Uint8Array(mappedSize(pe));
  img.set(pe.bytes.subarray(0, pe.sizeOfHeaders));
  for (const s of pe.sections) {
    if (s.vsize === 0 && s.rawSize === 0) continue;
    img.set(pe.bytes.subarray(s.rawPtr, s.rawPtr + s.rawSize), s.va);
  }
  const delta = (base - pe.imageBase) >>> 0;
  if (delta) {
    const d = dv(img);
    for (const r of pe.relocs) d.setUint32(r, (d.getUint32(r, true) + delta) >>> 0, true);
  }
  return img;
}

export interface LoadedModule {
  name: string;
  path: string;
  base: number;
  size: number;
  entry: number;
  /** name or "#ord" -> absolute address */
  exports: Map<string, number>;
  pe: PEInfo;
}

/**
 * Map `bytes` at `base` (default: preferred base), patch each IAT slot with
 * `mkstub(dll, name)` (called in import-table order, like the spike), and
 * return the module record.
 */
export function loadPE(
  mem: Memory,
  bytes: Uint8Array,
  opts: { name: string; path?: string; base?: number; mkstub: (dll: string, fn: string) => number },
): LoadedModule {
  const pe = parsePE(bytes);
  const base = opts.base ?? pe.imageBase;
  const size = mappedSize(pe);
  const img = mapImage(pe, base);
  mem.map(base, size, opts.name);
  mem.write(base, img);
  for (const imp of pe.imports) mem.w32(base + imp.slotRva, opts.mkstub(imp.dll, imp.name));
  const exports = new Map<string, number>();
  for (const [k, rva] of pe.exports) exports.set(k, base + rva);
  return { name: opts.name, path: opts.path ?? opts.name, base, size, entry: base + pe.entryRva, exports, pe };
}
