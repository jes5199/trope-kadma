// The page-scroll reader's visible band (src/mobile/band.ts bandScroll): the sung word is left alone while it sits in the
// band's calm middle, else the window scrolls to centre it between the tab strip and the dock.
import { describe, expect, it } from 'vitest';
import { bandScroll } from '../../src/mobile/band';

const band = { top: 120, bottom: 620 }; // 500 px: calm from 195 to 495
describe('bandScroll', () => {
  it('leaves a word in the calm middle alone', () => {
    expect(bandScroll({ top: 200, bottom: 250 }, band)).toBe(0);
    expect(bandScroll({ top: 440, bottom: 495 }, band)).toBe(0);
  });
  it('centres a word low in the band, under the dock, or below the screen (a positive scroll)', () => {
    expect(bandScroll({ top: 500, bottom: 550 }, band)).toBe(155);
    expect(bandScroll({ top: 900, bottom: 950 }, band)).toBe(555);
  });
  it('centres a word near the top, under the sticky header, or above the screen (a negative scroll)', () => {
    expect(bandScroll({ top: 150, bottom: 200 }, band)).toBe(-195);
    expect(bandScroll({ top: -300, bottom: -250 }, band)).toBe(-645);
  });
});
