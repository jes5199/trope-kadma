// Flat little-endian guest memory for the i386 interpreter.
//
// All mapped memory lives in ONE ArrayBuffer (`buf`). A page table maps each
// 4 KB guest page to its offset in that buffer (-1 = unmapped), so guest
// regions can sit anywhere in the 4 GB space while the backing store stays
// compact. Each map() call takes a contiguous run of the backing buffer, so an
// access that crosses a page boundary inside one region is still contiguous;
// a crossing between two separately mapped regions takes the slow byte path.

export const PAGE_SHIFT = 12;
export const PAGE_SIZE = 1 << PAGE_SHIFT;
const PAGE_MASK = PAGE_SIZE - 1;
const NUM_PAGES = 1 << (32 - PAGE_SHIFT);

const hex = (v: number) => '0x' + (v >>> 0).toString(16).padStart(8, '0');

/** Thrown on any access to an unmapped guest address. */
export class MemFault extends Error {
  constructor(
    readonly kind: 'read' | 'write',
    readonly addr: number,
    readonly size: number,
  ) {
    super(`unmapped ${kind}${size * 8} at ${hex(addr)}`);
    this.name = 'MemFault';
  }
}

export interface Region {
  base: number;
  size: number;
  name: string;
  offset: number; // offset in the backing buffer
}

export class Memory {
  readonly buf: ArrayBuffer;
  readonly u8: Uint8Array;
  readonly dv: DataView;
  /** guest page -> byte offset in `buf`, or -1 when unmapped */
  readonly pt: Int32Array;
  /**
   * Write page table: equal to `pt`, except -1 on write-guarded pages (pages
   * holding pre-decoded code, see block.ts). Write fast paths consult it, so a
   * store to a guarded page falls to the slow path, which fires the code-write
   * listeners (they drop the stale decoded blocks) and unguards the page.
   */
  readonly ptw: Int32Array;
  /** Called with the page number on the first write to a guarded page. */
  readonly codeWriteListeners: ((page: number) => void)[] = [];
  readonly regions: Region[] = [];
  private brk = 0;

  /** @param capacity total bytes of guest memory that may ever be mapped */
  constructor(capacity: number) {
    if (capacity % PAGE_SIZE) throw new Error('capacity must be page-aligned');
    this.buf = new ArrayBuffer(capacity);
    this.u8 = new Uint8Array(this.buf);
    this.dv = new DataView(this.buf);
    this.pt = new Int32Array(NUM_PAGES).fill(-1);
    this.ptw = new Int32Array(NUM_PAGES).fill(-1);
  }

  /** Write-guard a mapped page (no-op if unmapped). */
  guardPage(page: number): void {
    if (this.pt[page] >= 0) this.ptw[page] = -1;
  }
  isGuarded(page: number): boolean {
    return this.pt[page] >= 0 && this.ptw[page] < 0;
  }
  /** Unguard every guarded page in [addr, addr+n), firing the listeners. */
  private unguard(addr: number, n: number): void {
    const p0 = addr >>> PAGE_SHIFT, p1 = ((addr + n - 1) >>> PAGE_SHIFT) & (NUM_PAGES - 1);
    for (let p = p0; ; p = (p + 1) & (NUM_PAGES - 1)) {
      if (this.pt[p] >= 0 && this.ptw[p] < 0) {
        this.ptw[p] = this.pt[p];
        for (const f of this.codeWriteListeners) f(p);
      }
      if (p === p1) break;
    }
  }

  /** Map [base, base+size) (both page-aligned), zero-filled. */
  map(base: number, size: number, name = ''): Region {
    base >>>= 0;
    if (base & PAGE_MASK || size & PAGE_MASK || size <= 0)
      throw new Error(`map ${name}: base ${hex(base)} / size ${size} not page-aligned`);
    if (base + size > 0x1_0000_0000) throw new Error(`map ${name}: past 4 GB`);
    if (this.brk + size > this.buf.byteLength)
      throw new Error(`map ${name}: out of backing memory (${this.brk + size} > ${this.buf.byteLength})`);
    const p0 = base >>> PAGE_SHIFT, np = size >>> PAGE_SHIFT;
    for (let i = 0; i < np; i++)
      if (this.pt[p0 + i] >= 0) throw new Error(`map ${name}: page ${hex(base + i * PAGE_SIZE)} already mapped`);
    const offset = this.brk;
    for (let i = 0; i < np; i++) this.pt[p0 + i] = this.ptw[p0 + i] = offset + i * PAGE_SIZE;
    this.brk += size;
    this.u8.fill(0, offset, offset + size);
    const r = { base, size, name, offset };
    this.regions.push(r);
    return r;
  }

  isMapped(addr: number, len = 1): boolean {
    for (let a = addr >>> 0, end = a + len; a < end; a = (a | PAGE_MASK) + 1)
      if (a >= 0x1_0000_0000 || this.pt[a >>> PAGE_SHIFT] < 0) return false;
    return true;
  }

  /** Backing-buffer offset of an `n`-byte access, or -1 if it needs the slow path. */
  private off(addr: number, n: number, kind: 'read' | 'write'): number {
    const o = this.pt[addr >>> PAGE_SHIFT];
    if (o < 0) throw new MemFault(kind, addr, n);
    const lo = addr & PAGE_MASK;
    if (lo + n <= PAGE_SIZE) return o + lo;
    const o2 = this.pt[((addr + n - 1) >>> PAGE_SHIFT) & (NUM_PAGES - 1)];
    if (o2 < 0 || (addr + n - 1) >= 0x1_0000_0000) throw new MemFault(kind, addr, n);
    return o2 === o + PAGE_SIZE ? o + lo : -1;
  }

  r8(addr: number): number {
    const o = this.pt[addr >>> PAGE_SHIFT];
    if (o < 0) throw new MemFault('read', addr >>> 0, 1);
    return this.u8[o + (addr & PAGE_MASK)];
  }
  // Fast paths: a mapped page and an access that does not cross its end. Every
  // other case (unmapped, page-crossing) goes to the *Slow variants.
  r16(addr: number): number {
    const o = this.pt[addr >>> PAGE_SHIFT], lo = addr & PAGE_MASK;
    if (o >= 0 && lo <= PAGE_SIZE - 2) return this.dv.getUint16(o + lo, true);
    return this.r16Slow(addr >>> 0);
  }
  r32(addr: number): number {
    const o = this.pt[addr >>> PAGE_SHIFT], lo = addr & PAGE_MASK;
    if (o >= 0 && lo <= PAGE_SIZE - 4) return this.dv.getUint32(o + lo, true);
    return this.r32Slow(addr >>> 0);
  }
  w8(addr: number, v: number): void {
    const o = this.ptw[addr >>> PAGE_SHIFT];
    if (o >= 0) this.u8[o + (addr & PAGE_MASK)] = v;
    else this.w8Slow(addr >>> 0, v);
  }
  w16(addr: number, v: number): void {
    const o = this.ptw[addr >>> PAGE_SHIFT], lo = addr & PAGE_MASK;
    if (o >= 0 && lo <= PAGE_SIZE - 2) this.dv.setUint16(o + lo, v, true);
    else this.w16Slow(addr >>> 0, v);
  }
  w32(addr: number, v: number): void {
    const o = this.ptw[addr >>> PAGE_SHIFT], lo = addr & PAGE_MASK;
    if (o >= 0 && lo <= PAGE_SIZE - 4) this.dv.setInt32(o + lo, v, true);
    else this.w32Slow(addr >>> 0, v);
  }

  private r16Slow(addr: number): number {
    const o = this.off(addr, 2, 'read');
    return o >= 0 ? this.dv.getUint16(o, true) : this.r8(addr) | (this.r8((addr + 1) >>> 0) << 8);
  }
  private r32Slow(addr: number): number {
    const o = this.off(addr, 4, 'read');
    if (o >= 0) return this.dv.getUint32(o, true);
    return (this.r16(addr) | (this.r16((addr + 2) >>> 0) << 16)) >>> 0;
  }
  private w8Slow(addr: number, v: number): void {
    const o = this.pt[addr >>> PAGE_SHIFT];
    if (o < 0) throw new MemFault('write', addr, 1);
    this.unguard(addr, 1);
    this.u8[o + (addr & PAGE_MASK)] = v;
  }
  private w16Slow(addr: number, v: number): void {
    const o = this.off(addr, 2, 'write');
    this.unguard(addr, 2);
    if (o >= 0) this.dv.setUint16(o, v, true);
    else { this.checkW(addr, 2); this.w8(addr, v); this.w8((addr + 1) >>> 0, v >>> 8); }
  }
  private w32Slow(addr: number, v: number): void {
    const o = this.off(addr, 4, 'write');
    this.unguard(addr, 4);
    if (o >= 0) this.dv.setInt32(o, v | 0, true);
    else { this.checkW(addr, 4); this.w16(addr, v); this.w16((addr + 2) >>> 0, v >>> 16); }
  }
  /** A split write must fault before touching any byte (no partial stores). */
  private checkW(addr: number, n: number) {
    if (!this.isMapped(addr, n)) throw new MemFault('write', addr, n);
  }

  read(addr: number, len: number): Uint8Array {
    const out = new Uint8Array(len);
    for (let i = 0; i < len; i++) out[i] = this.r8((addr + i) >>> 0);
    return out;
  }
  write(addr: number, bytes: ArrayLike<number>): void {
    if (!this.isMapped(addr, bytes.length)) throw new MemFault('write', addr, bytes.length);
    for (let i = 0; i < bytes.length; i++) this.w8((addr + i) >>> 0, bytes[i]);
  }
  /** NUL-terminated byte string (Latin-1). Throws if no NUL within `max` bytes. */
  readCString(addr: number, max = 65536): string {
    let s = '';
    for (let i = 0; i < max; i++) {
      const b = this.r8((addr + i) >>> 0);
      if (b === 0) return s;
      s += String.fromCharCode(b);
    }
    throw new Error(`readCString: no NUL within ${max} bytes at ${hex(addr)}`);
  }
}
