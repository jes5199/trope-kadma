// tt-1wg: the ink fonts (public/fonts/TTInk*.ttf, scripts/build-ink-fonts.py) are Ezra SIL with some outlines removed.
// Every table that shapes, spaces or measures text is Ezra's byte for byte, so a word set in an ink font lays out exactly
// as the selectable word above it (ui/paint.ts inkLayers); each font leaves ink only for its glyphs; OFL renaming.
import fs from 'node:fs';
import path from 'node:path';

const dir = path.resolve(__dirname, '../../public/fonts');
type Font = { buf: Buffer; tables: Map<string, Buffer> };
function load(file: string): Font {
  const buf = fs.readFileSync(path.join(dir, file));
  const n = buf.readUInt16BE(4), tables = new Map<string, Buffer>();
  for (let i = 0; i < n; i++) {
    const r = 12 + 16 * i;
    const off = buf.readUInt32BE(r + 8), len = buf.readUInt32BE(r + 12);
    tables.set(buf.toString('latin1', r, r + 4), buf.subarray(off, off + len));
  }
  return { buf, tables };
}
/** Glyph id of a codepoint (cmap 3,1 format 4). */
function gid(f: Font, cp: number): number {
  const cmap = f.tables.get('cmap')!;
  const n = cmap.readUInt16BE(2);
  for (let i = 0; i < n; i++) {
    if (cmap.readUInt16BE(4 + 8 * i) !== 3 || cmap.readUInt16BE(6 + 8 * i) !== 1) continue;
    const t = cmap.subarray(cmap.readUInt32BE(8 + 8 * i));
    const segs = t.readUInt16BE(6) / 2;
    const end = 14, start = end + 2 * segs + 2, delta = start + 2 * segs, ro = delta + 2 * segs;
    for (let s = 0; s < segs; s++) {
      if (cp > t.readUInt16BE(end + 2 * s) || cp < t.readUInt16BE(start + 2 * s)) continue;
      const r = t.readUInt16BE(ro + 2 * s), d = t.readInt16BE(delta + 2 * s);
      if (!r) return (cp + d) & 0xffff;
      const g = t.readUInt16BE(ro + 2 * s + r + 2 * (cp - t.readUInt16BE(start + 2 * s)));
      return g ? (g + d) & 0xffff : 0;
    }
  }
  return 0;
}
/** Has the glyph an outline (its glyf entry is not empty)? */
function inked(f: Font, g: number): boolean {
  const loca = f.tables.get('loca')!, short = f.tables.get('head')!.readInt16BE(50) === 0;
  const at = (i: number) => (short ? loca.readUInt16BE(2 * i) * 2 : loca.readUInt32BE(4 * i));
  return at(g + 1) > at(g);
}
function names(f: Font): string[] {
  const t = f.tables.get('name')!, n = t.readUInt16BE(2), so = t.readUInt16BE(4), out: string[] = [];
  for (let i = 0; i < n; i++) {
    const r = 6 + 12 * i, plat = t.readUInt16BE(r), id = t.readUInt16BE(r + 6), len = t.readUInt16BE(r + 8), off = t.readUInt16BE(r + 10);
    const raw = t.subarray(so + off, so + off + len);
    const s = plat === 3 ? Buffer.from(raw).swap16().toString('utf16le') : raw.toString('latin1');
    out.push(`${id}:${s}`);
  }
  return out;
}

const ezra = load('SILEOT.ttf');
const SHAPING = ['cmap', 'GDEF', 'GSUB', 'GPOS', 'hmtx', 'hhea', 'OS/2', 'maxp', 'hdmx', 'LTSH', 'VDMX', 'cvt ', 'fpgm', 'prep', 'gasp'];
const ACCENTS = Array.from({ length: 0x5AF - 0x591 + 1 }, (_, i) => 0x591 + i);
const METEG = 0x5BD;
const OTHERS = [0x5D0, 0x5D3, 0x5E8, 0x5E9, 0x5EA, 0x5B0, 0x5B4, 0x5B8, 0x5B9, 0x5BC, 0x5C1, 0x5C3, 0x5C0, 0x5BE]; // letters, vowels, dagesh, shin dot, sof pasuq, paseq, maqaf
const FONTS = {
  'TTInkLetters.ttf': { family: 'TT Ink Letters', ink: (cp: number) => !ACCENTS.includes(cp) && cp !== METEG },
  'TTInkMarks.ttf': { family: 'TT Ink Marks', ink: (cp: number) => ACCENTS.includes(cp) || cp === METEG },
  'TTInkMeteg.ttf': { family: 'TT Ink Meteg', ink: (cp: number) => cp === METEG },
};

describe('tt-1wg: the ink fonts', () => {
  for (const [file, want] of Object.entries(FONTS)) {
    const f = load(file);
    it(`${file}: Ezra SIL's shaping and metric tables, byte for byte`, () => {
      expect(SHAPING.filter((t) => ezra.tables.has(t))).toHaveLength(SHAPING.length);
      for (const t of SHAPING) expect(Buffer.compare(f.tables.get(t)!, ezra.tables.get(t)!), t).toBe(0);
    });
    it(`${file}: ink only for its glyphs (accents U+0591-05AF and meteg apart from the rest)`, () => {
      const cps = ACCENTS.filter((cp) => gid(ezra, cp)).concat(METEG, OTHERS);
      expect(cps.length).toBeGreaterThan(40);
      for (const cp of cps) {
        expect(inked(ezra, gid(ezra, cp)), `Ezra U+${cp.toString(16)}`).toBe(true); // the control: Ezra inks all of them
        expect(inked(f, gid(f, cp)), `U+${cp.toString(16)}`).toBe(want.ink(cp));
      }
    });
    it(`${file}: renamed (OFL: no Reserved Font Name "SIL" or "Ezra" in its names), Ezra's copyright and licence kept`, () => {
      const ns = names(f), own = ns.filter((n) => /^(1|4|6|16|17):/.test(n));
      expect(own).toContain(`1:${want.family}`);
      expect(own.filter((n) => /SIL|Ezra/.test(n))).toEqual([]);
      for (const id of ['0', '13']) expect(ns.find((n) => n.startsWith(`${id}:`))).toBe(names(ezra).find((n) => n.startsWith(`${id}:`)));
    });
  }
});

// tt-0id: the centred variants ("Put vowels under stems of Dalet and Resh" unticked, the default): the text face and the
// three ink fonts with one GPOS change, made in all four alike (scripts/build-ink-fonts.py checks, on the decompiled
// table, that Ezra's lookups are unchanged and only appended lookups, run last in 'mark', were added: tt-kkp; what they
// do is tested in dalet-resh.test.ts). So the ink layers register with
// the centred word exactly as the stock ones do with Ezra SIL.
describe('tt-0id: the centred variants', () => {
  const centred = load('TTHebrewCentred.ttf');
  const CENTRED = {
    'TTHebrewCentred.ttf': { family: 'TT Hebrew Centred', ink: () => true },
    'TTInkLettersCentred.ttf': { ...FONTS['TTInkLetters.ttf'], family: 'TT Ink Letters Centred' },
    'TTInkMarksCentred.ttf': { ...FONTS['TTInkMarks.ttf'], family: 'TT Ink Marks Centred' },
    'TTInkMetegCentred.ttf': { ...FONTS['TTInkMeteg.ttf'], family: 'TT Ink Meteg Centred' },
  };
  it('the GPOS differs from Ezra SIL\'s (lookups added; a copy of Ezra would pass every other check)', () => {
    expect(Buffer.compare(centred.tables.get('GPOS')!, ezra.tables.get('GPOS')!)).not.toBe(0);
  });
  it('TTHebrewCentred.ttf keeps Ezra SIL\'s outlines byte for byte', () => {
    for (const t of ['glyf', 'loca']) expect(Buffer.compare(centred.tables.get(t)!, ezra.tables.get(t)!), t).toBe(0);
  });
  for (const [file, want] of Object.entries(CENTRED)) {
    const f = load(file);
    it(`${file}: Ezra SIL's other shaping and metric tables byte for byte, and the one centred GPOS`, () => {
      for (const t of SHAPING.filter((x) => x !== 'GPOS')) expect(Buffer.compare(f.tables.get(t)!, ezra.tables.get(t)!), t).toBe(0);
      expect(Buffer.compare(f.tables.get('GPOS')!, centred.tables.get('GPOS')!)).toBe(0);
    });
    it(`${file}: ink only for its glyphs`, () => {
      const cps = ACCENTS.filter((cp) => gid(ezra, cp)).concat(METEG, OTHERS);
      for (const cp of cps) expect(inked(f, gid(f, cp)), `U+${cp.toString(16)}`).toBe(want.ink(cp));
    });
    it(`${file}: renamed (no "SIL" or "Ezra"), Ezra's copyright and licence kept`, () => {
      const ns = names(f), own = ns.filter((n) => /^(1|4|6|16|17):/.test(n));
      expect(own).toContain(`1:${want.family}`);
      expect(own.filter((n) => /SIL|Ezra/.test(n))).toEqual([]);
      for (const id of ['0', '13']) expect(ns.find((n) => n.startsWith(`${id}:`))).toBe(names(ezra).find((n) => n.startsWith(`${id}:`)));
    });
  }
});
