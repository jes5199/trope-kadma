// tt-9rc (b7 3-9rc-*.png, reference msg 51002): "Display Hebrew font size" scales the paragraph text (Eichah, haftarot); the
// title does not change. The original's line pitch, measured on the shots (autocorrelation of the dark-pixel row profile
// over the Hebrew, x 600-1500): Eichah Ch. 1 at 20 / 30 / 40 → 42 / 62 / 83 px; M'tzora's Shabbat HaGadol haftarah at
// 30 / 40 → 62 / 83 px. Linear in the size (≈ 2.07 px per unit). Ours: hebrewPx(size, 'para') = size × 28/30 with
// line-height 2.2 (styles.css .hebrew.para), i.e. 41 / 62 / 82 px: within 1.5 px at every measured size.
import fs from 'node:fs';
import path from 'node:path';
import { hebrewPx } from '../../src/ui/see';

const MEASURED: Array<[number, number]> = [[20, 42], [30, 62], [40, 83]];
const css = fs.readFileSync(path.resolve(__dirname, '../../src/ui/styles.css'), 'utf8');
const lineHeight = Number(/\.hebrew\.para\s*\{[^}]*line-height:\s*([\d.]+)/.exec(css)![1]);
const pitch = (px: (n: number) => number) => (n: number) => px(n) * lineHeight;

describe('paragraph text follows "Display Hebrew font size" (tt-9rc, b7)', () => {
  it('the CSS line height was read (2.2)', () => { expect(lineHeight).toBe(2.2); });
  it.each(MEASURED)('size %i: line pitch %i px in the original, ours within 1.5 px', (size, px) => {
    expect(Math.abs(pitch((n) => hebrewPx(n, 'para'))(size) - px)).toBeLessThanOrEqual(1.5);
  });
  it('the default (30) stays 28 px', () => { expect(hebrewPx(30, 'para')).toBe(28); });
  it('control: a fixed 28 px paragraph fails at 20 and 40 (the gate can go red)', () => {
    const fixed = pitch(() => 28);
    expect(MEASURED.filter(([s, px]) => Math.abs(fixed(s) - px) > 1.5).map(([s]) => s)).toEqual([20, 40]);
  });
});
