// Arial 14px advance widths (the original's staff lyric face, m3a/m3c), per mille of the em: enough to lay our staff
// out with the original's text widths and compare it with the original's screenshots (bead tt-3k0).
const ARIAL: Record<string, [number, number]> = {};
const set = (cs: string, r: number, b: number) => { for (const c of cs) ARIAL[c] = [r, b]; };
set('abdeghnopqu0123456789', 556, 611); set('c', 500, 556); set('k', 500, 556); set('sv', 500, 556); set('xyz', 500, 556);
set('fjt', 278, 333); set('il', 222, 278); set('r', 333, 389); set('m', 833, 889); set('w', 722, 778);
set("'", 191, 238); set('-', 333, 333); set(' ', 278, 278); set(':', 278, 333); set('_', 556, 556);
set('ABEKPSVXY', 667, 722); set('CDHNRU', 722, 722); set('FTZ', 611, 611); set('GOQ', 778, 778); set('IJ', 278, 556);
set('L', 556, 611); set('M', 833, 833); set('W', 944, 944);
/** The width of `t` in Arial 14px (bold: Arial Bold). */
export const arial = (t: string, bold: boolean): number => [...t].reduce((s, c) => s + (ARIAL[c] ?? [556, 611])[bold ? 1 : 0], 0) * 14 / 1000;
