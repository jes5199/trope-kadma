// The Tutor's control icons from the original's bitmaps (bead tt-drx, reference msg 50739; src/ui/tutor/controls.ts),
// checked by RECONSTRUCTION: our masked arrow and Stop square, composited on the button's grey, against the pixels of the
// original's own window (shots/gea/10C.png "Prev", "Next", "Stop", "Next exercise").
import fs from 'node:fs';
import path from 'node:path';
import { applyMask, arrowFiles, arrowIcon, controlIconUrls, decodeBmp, keyWhite, mirror, pngBytes, pngDataUrl, stopIcon, type Bitmap } from '../../src/ui/tutor/controls';
import { dataDir } from '../helpers/data';
import { readPng, type Rgba } from '../helpers/png';

const get = async (url: string) => {
  const f = path.join(dataDir, 'media/controls', fs.readdirSync(path.join(dataDir, 'media/controls')).find((x) => x.toLowerCase() === path.basename(url))!);
  return new Uint8Array(fs.readFileSync(f));
};
const shotFile = path.join(dataDir, '../shots/gea/10C.png');
const BUTTON = [208, 208, 208];

/** `icon` composited over the button grey, against the shot at (x0, y0): the pixels that differ. */
function diff(icon: Bitmap, shot: Rgba, x0: number, y0: number): number {
  let bad = 0;
  for (let y = 0; y < icon.h; y++) for (let x = 0; x < icon.w; x++) {
    const i = 4 * (y * icon.w + x), a = icon.rgba[i + 3] / 255, s = 4 * ((y0 + y) * shot.w + x0 + x);
    for (let c = 0; c < 3; c++) {
      const want = Math.round(icon.rgba[i + c] * a + BUTTON[c] * (1 - a));
      if (Math.abs(want - shot.rgba[s + c]) > 2) { bad++; break; }
    }
  }
  return bad;
}

describe('the control bitmaps (tt-drx)', () => {
  let shot: Rgba;
  beforeAll(() => {
    expect(fs.existsSync(shotFile), shotFile).toBe(true); // fail, not skip
    shot = readPng(new Uint8Array(fs.readFileSync(shotFile)));
    expect([shot.w, shot.h]).toEqual([1600, 1200]);
  });

  it('decode: 18x18 24-bit arrows, the flat blue on white; the 4-bit HebPlay through its palette', async () => {
    const r = decodeBmp(await get('r-blue-arrow.bmp'));
    expect([r.w, r.h]).toEqual([18, 18]);
    expect(Array.from(r.rgba.subarray(4 * (8 * 18 + 9), 4 * (8 * 18 + 9) + 4))).toEqual([132, 152, 255, 255]);
    expect(Array.from(r.rgba.subarray(0, 4))).toEqual([255, 255, 255, 255]);
    const play = decodeBmp(await get('hebplay.bmp'));
    expect([play.w, play.h]).toEqual([16, 16]);
    expect(Array.from(play.rgba.subarray(4 * (7 * 16 + 7), 4 * (7 * 16 + 7) + 3))).toEqual([0, 255, 0]);
  });

  it('the masked arrows match the shot, rim included: right ("Next exercise"), up ("Prev")', async () => {
    expect(diff((await arrowIcon('right', get)).normal, shot, 751, 1154)).toBe(0);
    expect(diff((await arrowIcon('up', get)).normal, shot, 75, 1154)).toBe(0);
    // control: without the mask (white kept) it does not match
    expect(diff(decodeBmp(await get('r-blue-arrow.bmp')), shot, 751, 1154)).toBeGreaterThan(50);
    // control: the glow is not what an un-hovered button shows
    expect(diff((await arrowIcon('right', get)).glow!, shot, 751, 1154)).toBeGreaterThan(50);
  });

  it('Stop is HebStop.bmp with its white keyed out', async () => {
    const s = (await stopIcon(get)).normal;
    expect(diff(s, shot, 675, 1155)).toBe(0);
    expect(diff(decodeBmp(await get('hebstop.bmp')), shot, 675, 1155)).toBeGreaterThan(20); // white kept: no match
  });

  it('there is no plain L arrow: left is R mirrored, under L\'s own mask (R\'s mask mirrored)', async () => {
    expect(arrowFiles('left')).toMatchObject({ image: '/content/media/controls/r-blue-arrow.bmp', mask: '/content/media/controls/l-blue-arrow-mask.bmp', mirror: true });
    const rMask = decodeBmp(await get('r-blue-arrow-mask.bmp')), lMask = decodeBmp(await get('l-blue-arrow-mask.bmp'));
    expect(Buffer.from(mirror(rMask).rgba).equals(Buffer.from(lMask.rgba))).toBe(true);
    const left = (await arrowIcon('left', get)).normal;
    const r = applyMask(decodeBmp(await get('r-blue-arrow.bmp')), rMask);
    expect(Buffer.from(left.rgba).equals(Buffer.from(mirror(r).rgba))).toBe(true);
    expect(Buffer.from(left.rgba).equals(Buffer.from(r.rgba))).toBe(false);
  });

  it('the PNG we serve them as reads back pixel for pixel', async () => {
    const i = (await arrowIcon('down', get)).normal;
    const back = readPng(pngBytes(i));
    expect([back.w, back.h]).toEqual([18, 18]);
    expect(Buffer.from(back.rgba).equals(Buffer.from(i.rgba))).toBe(true);
    const s = keyWhite(decodeBmp(await get('hebstop.bmp')));
    expect(Buffer.from(readPng(pngBytes(s)).rgba).equals(Buffer.from(s.rgba))).toBe(true);
    expect(pngDataUrl(i)).toMatch(/^data:image\/png;base64,iVBORw0KGgo/);
  });

  it('controlIconUrls: the normal and glow icons as data URLs; Stop has no glow', async () => {
    const r = await controlIconUrls('right', get);
    expect(r.normal).toMatch(/^data:image\/png/);
    expect(r.glow).toMatch(/^data:image\/png/);
    expect(r.glow).not.toBe(r.normal);
    expect((await controlIconUrls('stop', get)).glow).toBeNull();
  });
});
