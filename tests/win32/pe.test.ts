// PE loader vs the spike loader (tests/vectors/layout.json from spike/dump_layout.py).

import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { Memory } from '../../src/x86';
import { loadPE, mapImage, parsePE, mappedSize } from '../../src/win32/pe';
import { IMAGE_BASE, STUB_BASE, memoryCapacity } from '../../src/win32/layout';

const layout = JSON.parse(readFileSync('tests/vectors/layout.json', 'utf8'));
const dll = new Uint8Array(readFileSync('vendor/dectalk/US002.ttt'));
const sha = (b: Uint8Array) => createHash('sha256').update(b).digest('hex');

describe('PE loader vs spike', () => {
  const pe = parsePE(dll);

  it('headers and sections', () => {
    expect(pe.imageBase).toBe(layout.preferred_base);
    expect(pe.sizeOfImage).toBe(layout.size_of_image);
    expect(mappedSize(pe)).toBe(layout.mapped_size);
    expect(pe.imageBase + pe.entryRva).toBe(layout.entry);
    expect(pe.sections.map((s) => ({ name: s.name, va: pe.imageBase + s.va, vsize: s.vsize, raw_size: s.rawSize, raw_ptr: s.rawPtr })))
      .toEqual(layout.sections);
    expect(pe.relocs.length).toBeLessThanOrEqual(layout.reloc_entries);
    expect(pe.relocs.length).toBeGreaterThan(0);
  });

  it('IAT matches pefile (dll, name, slot VA) in order', () => {
    expect(pe.imports.map((i) => [`${i.dll}!${i.name}`, pe.imageBase + i.slotRva])).toEqual(layout.iat);
  });

  it('rebased image matches pefile.relocate_image byte for byte', () => {
    expect(sha(mapImage(pe, layout.rebased.base))).toBe(layout.rebased.sha256);
    // the gate can fail: the unrelocated image differs
    expect(sha(mapImage(pe))).not.toBe(layout.rebased.sha256);
  });

  it('loads at the preferred base: same image hash, stub map and exports as the spike', () => {
    // The spike's Emu makes three __host__ stubs before load_pe; mirror its _mkstub.
    const mem = new Memory(memoryCapacity());
    mem.map(STUB_BASE, 0x10000, 'stubs');
    const stubs = new Map<string, number>();
    let ptr = STUB_BASE;
    const mkstub = (d: string, f: string) => {
      const k = `${d}!${f}`;
      if (!stubs.has(k)) { stubs.set(k, ptr); ptr += 16; }
      return stubs.get(k)!;
    };
    for (const f of ['return', 'thread_exit', 'cont']) mkstub('__host__', f);
    const m = loadPE(mem, dll, { name: 'dtus.dll', path: 'US002.ttt', mkstub });
    expect(m.base).toBe(layout.image_base);
    expect(m.base).toBe(IMAGE_BASE);
    expect(m.entry).toBe(layout.entry);
    expect(sha(mem.read(m.base, m.size))).toBe(layout.image_sha256);
    expect([...stubs]).toEqual(layout.stubs);
    expect(Object.fromEntries([...m.exports].sort())).toEqual(layout.exports);
  });

  it('gate goes red when stub addresses are off by one slot (no __host__ stubs first)', () => {
    const mem = new Memory(memoryCapacity());
    const stubs = new Map<string, number>();
    const mkstub = (d: string, f: string) => {
      const k = `${d}!${f}`;
      if (!stubs.has(k)) stubs.set(k, STUB_BASE + 16 * stubs.size);
      return stubs.get(k)!;
    };
    const m = loadPE(mem, dll, { name: 'dtus.dll', mkstub });
    expect(sha(mem.read(m.base, m.size))).not.toBe(layout.image_sha256);
  });
});
