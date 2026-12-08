// The Tutor's Lesson / Exercise control icons: the original's own resource bitmaps (bead tt-drx, reference msg 50739;
// tt-handoff/data/media/controls/, verbatim from TropeTrainer6 Resources). Shipped as media like the Tutor icon (tt-34f,
// src/ui/media.ts; the repo is private, the files are the original's content and are served only to the app).
//
// - The blue arrows (18x18, 24-bit): X-Blue-Arrow.bmp is the flat arrow (132,152,255 on white), X-Blue-Arrow-Mask.bmp its
//   mask: WHITE is transparent, black opaque, the greys of its rim partly so (alpha = 255 - grey). Sampled against the
//   shots: the up arrow's rim on the grey button (208) is 162,174,235 = 132,152,255 over 208 at mask grey 105
//   (shots/gea/10C.png "Prev", "Next exercise").
// - X-Blue-Arrow[_]Glow.bmp: the same arrow shaded, with a dark rim; drawn on hover. UNVERIFIED: no shot shows a hovered
//   control; the name and the shared outline suggest it. It takes the same mask.
// - There is no plain L-Blue-Arrow.bmp (only its mask and glow): ours DERIVES it by mirroring R-Blue-Arrow.bmp left to
//   right, under L's own mask (which is R's mask mirrored, tests/unit/tutor-controls.test.ts).
//   (Nothing in the Tutor draws a left arrow in the shots; it is here for completeness.)
// - HebStop.bmp (16x16): a red square on white, white keyed out (shots/gea/10C.png "Stop" shows the 255/246/254 reds of
//   the file and no white). HebPlay.bmp (a LEFT-pointing, black-outlined 0,255,0 triangle) is NOT the exercise Play: the
//   shots show a right-pointing 0,180,0 triangle with no outline (tutor.css .tt-tri). HebRec.bmp: we have no Rec control.

import { crc32 } from '../zip';

export type Dir ='up' | 'down' | 'right' | 'left';
export type Bitmap = { w: number; h: number; rgba: Uint8ClampedArray };

const BASE = '/content/media/controls/';
const LETTER: Record<Dir, string> = { up: 'u', down: 'd', right: 'r', left: 'l' };
/** The glow files' names are not uniform: U- and L- have `_Glow`, D- and R- `Glow`. */
const GLOW: Record<Dir, string> = { up: 'u-blue-arrow_glow.bmp', down: 'd-blue-arrowglow.bmp', right: 'r-blue-arrowglow.bmp', left: 'l-blue-arrow_glow.bmp' };
/** The bitmaps a control icon is built from (lower case, as served). Left's image is right's, mirrored (`mirror`). */
export function arrowFiles(d: Dir): { image: string; mask: string; glow: string; mirror: boolean } {
  const l = LETTER[d];
  return { image: `${BASE}${d === 'left' ? 'r' : l}-blue-arrow.bmp`, mask: `${BASE}${l}-blue-arrow-mask.bmp`, glow: `${BASE}${GLOW[d]}`, mirror: d === 'left' };
}
export const STOP_URL = `${BASE}hebstop.bmp`;
/** Every control bitmap the app asks for (the build test checks each is in dist). */
export const CONTROL_URLS: readonly string[] = [
  ...new Set((['up', 'down', 'right', 'left'] as Dir[]).flatMap((d) => { const f = arrowFiles(d); return [f.image, f.mask, f.glow]; })),
  STOP_URL,
];

/** A BMP (BITMAPINFOHEADER; 1, 4, 8 or 24 bits; bottom-up or top-down) → RGBA, opaque. */
export function decodeBmp(b: Uint8Array): Bitmap {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  if (b[0] !== 0x42 || b[1] !== 0x4d) throw new Error('not a BMP');
  const off = v.getUint32(10, true), hdr = v.getUint32(14, true);
  const w = v.getInt32(18, true), hRaw = v.getInt32(22, true), bpp = v.getUint16(28, true), comp = v.getUint32(30, true);
  if (comp !== 0) throw new Error(`BMP compression ${comp} not supported`);
  if (![1, 4, 8, 24].includes(bpp)) throw new Error(`BMP ${bpp} bits not supported`);
  const h = Math.abs(hRaw);
  const ncol = bpp <= 8 ? (v.getUint32(46, true) || 1 << bpp) : 0;
  const pal = Array.from({ length: ncol }, (_, i) => [b[14 + hdr + 4 * i + 2], b[14 + hdr + 4 * i + 1], b[14 + hdr + 4 * i]]);
  const stride = Math.floor((w * bpp + 31) / 32) * 4;
  const rgba = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    const row = off + (hRaw > 0 ? h - 1 - y : y) * stride;
    for (let x = 0; x < w; x++) {
      let c: number[];
      if (bpp === 24) c = [b[row + 3 * x + 2], b[row + 3 * x + 1], b[row + 3 * x]];
      else {
        const bit = x * bpp, byte = b[row + (bit >> 3)];
        c = pal[(byte >> (8 - bpp - (bit & 7))) & ((1 << bpp) - 1)];
      }
      rgba.set([c[0], c[1], c[2], 255], 4 * (y * w + x));
    }
  }
  return { w, h, rgba };
}

/** The image with the mask's alpha: white transparent, black opaque, a grey partly (255 - its level). */
export function applyMask(img: Bitmap, mask: Bitmap): Bitmap {
  if (img.w !== mask.w || img.h !== mask.h) throw new Error('mask size differs');
  const rgba = new Uint8ClampedArray(img.rgba);
  for (let i = 0; i < rgba.length; i += 4) {
    const m = mask.rgba;
    rgba[i + 3] = 255 - Math.round((m[i] + m[i + 1] + m[i + 2]) / 3);
  }
  return { ...img, rgba };
}

/** Pure white keyed out (a bitmap with no mask file: HebStop.bmp). */
export function keyWhite(img: Bitmap): Bitmap {
  const rgba = new Uint8ClampedArray(img.rgba);
  for (let i = 0; i < rgba.length; i += 4) if (rgba[i] === 255 && rgba[i + 1] === 255 && rgba[i + 2] === 255) rgba[i + 3] = 0;
  return { ...img, rgba };
}

/** Left to right. */
export function mirror(img: Bitmap): Bitmap {
  const rgba = new Uint8ClampedArray(img.rgba.length);
  for (let y = 0; y < img.h; y++) for (let x = 0; x < img.w; x++) {
    const s = 4 * (y * img.w + x), d = 4 * (y * img.w + (img.w - 1 - x));
    rgba.set(img.rgba.subarray(s, s + 4), d);
  }
  return { ...img, rgba };
}

export type ControlIcon = { normal: Bitmap; glow: Bitmap | null };
type Fetch = (url: string) => Promise<Uint8Array>;

/** An arrow's icons: the plain arrow (left: right's, mirrored) and its glow, both through the arrow's mask. */
export async function arrowIcon(d: Dir, get: Fetch): Promise<ControlIcon> {
  const f = arrowFiles(d);
  const [img, mask, glow] = await Promise.all([get(f.image), get(f.mask), get(f.glow)]).then((bs) => bs.map(decodeBmp));
  return { normal: applyMask(f.mirror ? mirror(img) : img, mask), glow: applyMask(glow, mask) };
}
export async function stopIcon(get: Fetch): Promise<ControlIcon> {
  return { normal: keyWhite(decodeBmp(await get(STOP_URL))), glow: null };
}

/** The bitmap as a PNG (RGBA, uncompressed deflate): tiny icons, encoded without a canvas so it is pure and testable. */
export function pngBytes(img: Bitmap): Uint8Array {
  const line = 1 + 4 * img.w;
  const raw = new Uint8Array(img.h * line); // filter byte 0 (None) per row
  for (let y = 0; y < img.h; y++) raw.set(img.rgba.subarray(4 * img.w * y, 4 * img.w * (y + 1)), y * line + 1);
  // zlib: stored blocks of at most 65535 bytes, then the Adler-32
  const z: number[] = [0x78, 0x01];
  for (let at = 0; ; at += 65535) {
    const n = Math.min(65535, raw.length - at), last = at + n >= raw.length;
    z.push(last ? 1 : 0, n & 255, n >> 8, ~n & 255, (~n >> 8) & 255, ...raw.subarray(at, at + n));
    if (last) break;
  }
  let a = 1, b = 0;
  for (const x of raw) { a = (a + x) % 65521; b = (b + a) % 65521; }
  z.push(b >> 8, b & 255, a >> 8, a & 255);
  const be = (n: number) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
  const chunk = (type: string, data: number[]) => {
    const td = new Uint8Array([...type].map((c) => c.charCodeAt(0)).concat(data));
    return [...be(data.length), ...td, ...be(crc32(td))];
  };
  return new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    ...chunk('IHDR', [...be(img.w), ...be(img.h), 8, 6, 0, 0, 0]), ...chunk('IDAT', z), ...chunk('IEND', [])]);
}
export const pngDataUrl = (img: Bitmap) => `data:image/png;base64,${btoa(String.fromCharCode(...pngBytes(img)))}`;

const fetchBytes: Fetch = async (url) => {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url} returned ${r.status}`);
  return new Uint8Array(await r.arrayBuffer());
};
export type IconUrls = { normal: string; glow: string | null };
const cache = new Map<string, Promise<IconUrls>>();
/** The icon as data URLs, built once per session; a failure is not cached. */
export function controlIconUrls(which: Dir | 'stop', get: Fetch = fetchBytes): Promise<IconUrls> {
  let p = cache.get(which);
  if (!p) {
    p = (which === 'stop' ? stopIcon(get) : arrowIcon(which, get))
      .then((i) => ({ normal: pngDataUrl(i.normal), glow: i.glow && pngDataUrl(i.glow) }));
    cache.set(which, p);
    p.catch(() => cache.delete(which));
  }
  return p;
}
