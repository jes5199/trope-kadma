// A tiny store-only ZIP writer (method 0, no compression: WAV does not compress anyway) for Export's
// "One file per track". Entries are added whole (each track is rendered before it is added) and kept as Blobs, so a
// browser may page a large export out of memory. No ZIP64: an entry or the archive over 4 GiB is refused (a whole
// parasha at 11,025 Hz mono is ~60 MB). Names are UTF-8 (general-purpose flag bit 11).

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

/** CRC-32 (IEEE 802.3, as ZIP uses), continued from `crc` over `bytes`. crc32(ascii '123456789') = 0xCBF43926. */
export function crc32(bytes: Uint8Array, crc = 0): number {
  let c = ~crc >>> 0;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return ~c >>> 0;
}

/** MS-DOS date and time of `d` (local), as ZIP stores them. */
function dosTime(d: Date): { time: number; date: number } {
  return {
    time: (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1),
    date: ((Math.max(1980, d.getFullYear()) - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate(),
  };
}

type Entry = { name: Uint8Array; crc: number; size: number; offset: number };
const LIMIT = 0xffffffff;

export class StoreZip {
  private parts: BlobPart[] = [];
  private entries: Entry[] = [];
  private offset = 0;
  private stamp: { time: number; date: number };

  constructor(when = new Date()) { this.stamp = dosTime(when); }

  get count(): number { return this.entries.length; }

  /** Adds one file whose content is the concatenation of `parts`. */
  add(name: string, parts: readonly Uint8Array<ArrayBuffer>[]) {
    let crc = 0, size = 0;
    for (const p of parts) { crc = crc32(p, crc); size += p.length; }
    const n = new TextEncoder().encode(name);
    if (size > LIMIT || this.offset + 30 + n.length + size > LIMIT) throw new Error('the export is too large for a ZIP file (over 4 GB)');
    const h = new Uint8Array(30 + n.length);
    const v = new DataView(h.buffer);
    v.setUint32(0, 0x04034b50, true); // local file header
    v.setUint16(4, 10, true); // version needed: 1.0 (stored)
    v.setUint16(6, 0x0800, true); // UTF-8 names
    v.setUint16(8, 0, true); // stored
    v.setUint16(10, this.stamp.time, true); v.setUint16(12, this.stamp.date, true);
    v.setUint32(14, crc, true); v.setUint32(18, size, true); v.setUint32(22, size, true);
    v.setUint16(26, n.length, true); v.setUint16(28, 0, true);
    h.set(n, 30);
    this.entries.push({ name: n, crc, size, offset: this.offset });
    this.parts.push(new Blob([h, ...parts]));
    this.offset += h.length + size;
  }

  /** The archive: every entry, then the central directory and its end record. */
  finish(): Blob {
    const cd: Uint8Array<ArrayBuffer>[] = [];
    let cdSize = 0;
    for (const e of this.entries) {
      const h = new Uint8Array(46 + e.name.length);
      const v = new DataView(h.buffer);
      v.setUint32(0, 0x02014b50, true); // central directory header
      v.setUint16(4, 20, true); v.setUint16(6, 10, true); // made by 2.0, needs 1.0
      v.setUint16(8, 0x0800, true); v.setUint16(10, 0, true);
      v.setUint16(12, this.stamp.time, true); v.setUint16(14, this.stamp.date, true);
      v.setUint32(16, e.crc, true); v.setUint32(20, e.size, true); v.setUint32(24, e.size, true);
      v.setUint16(28, e.name.length, true); // extra, comment, disk, internal attrs: 0
      v.setUint32(42, e.offset, true);
      h.set(e.name, 46);
      cd.push(h); cdSize += h.length;
    }
    const end = new Uint8Array(22);
    const v = new DataView(end.buffer);
    v.setUint32(0, 0x06054b50, true);
    v.setUint16(8, this.entries.length, true); v.setUint16(10, this.entries.length, true);
    v.setUint32(12, cdSize, true); v.setUint32(16, this.offset, true);
    return new Blob([...this.parts, ...cd, end], { type: 'application/zip' });
  }
}
