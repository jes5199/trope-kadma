// tt-10f, M10 Print: the Print options' settings (src/ui/print.ts) against the original's dialog
// (shots/m704/m704-4-print-dialog.png), their persistence with the prefs, the @page rule, and which sections print.
import { parseSedrot } from '../../src/core/catalog/sedrot';
import {
  DEFAULT_PRINT, MUSIC_PAGE, browserHints, cleanPrint, estimatePages, pageCss, paginate, parseMargin, printArea, printSee, printedParts, tintBg, wantsBlank,
} from '../../src/ui/print';
import { DEFAULT_PREFS, loadPrefs, savePrefs } from '../../src/ui/store';

const XML = `<SEDROT><READING NAME="B'reisheet">
<OPTION TYPE="Torah" CYCLE="0" WRAPPED="TRUE" NAME="Shabbat" KOHEN="GEN1:1-2:3" LEVI="GEN2:4-2:19" SHLISHI="GEN2:20-3:21" REVII="GEN3:22-4:18" CHAMISHI="GEN4:19-4:22" SHISHI="GEN4:23-5:24" SHVII="GEN5:25-6:8"/>
</READING></SEDROT>`;
const shabbat = parseSedrot(XML)[0].options[0];

const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); } }; };

describe('Print options defaults (m704-4-print-dialog.png)', () => {
  it('margins 0.5 in, Portrait, saturation mid-scale, 1.0x, 1 copy, Print all, no extra blank page', () => {
    expect(DEFAULT_PRINT).toEqual({ lrMargin: 0.5, tbMargin: 0.5, landscape: false, saturation: 5, fontScale: 1, copies: 1,
      allPages: true, fromPage: null, throughPage: null, extraBlank: false });
    expect(DEFAULT_PREFS.print).toEqual(DEFAULT_PRINT);
  });
});

describe('persistence', () => {
  it('round-trips through the stored prefs', () => {
    const s = mem();
    const print = { ...DEFAULT_PRINT, lrMargin: 1.25, tbMargin: 0.75, landscape: true, saturation: 9, fontScale: 1.5, copies: 3, extraBlank: true };
    savePrefs({ ...DEFAULT_PREFS, print }, s);
    expect(loadPrefs(s).print).toEqual(print);
  });
  it('missing or bad stored values fall back or are clamped', () => {
    const s = mem();
    s.setItem('tt.prefs', JSON.stringify({ print: { lrMargin: 'x', tbMargin: 99, landscape: 1, saturation: -3, fontScale: 7, copies: 0, fromPage: 2.5 } }));
    expect(loadPrefs(s).print).toEqual({ ...DEFAULT_PRINT, tbMargin: 3, saturation: 0, fontScale: 2 });
    expect(loadPrefs(mem()).print).toEqual(DEFAULT_PRINT);
    expect(cleanPrint(null)).toEqual(DEFAULT_PRINT);
  });
  it('a typed margin: a number 0–3, else ignored', () => {
    expect(parseMargin(' 0.75 ')).toBe(0.75);
    expect(parseMargin('')).toBeNull();
    expect(parseMargin('abc')).toBeNull();
    expect(parseMargin('4')).toBeNull();
  });
});

describe('the @page rule', () => {
  it('defaults: Letter portrait, 0.5 in all round', () => {
    expect(pageCss(DEFAULT_PRINT)).toBe('@page { size: letter portrait; margin: 0.5in 0.5in; }');
  });
  it('landscape and the margins: top/bottom first, then left/right', () => {
    expect(pageCss({ ...DEFAULT_PRINT, landscape: true, lrMargin: 1, tbMargin: 0.25 })).toBe('@page { size: letter landscape; margin: 0.25in 1in; }');
  });
  it('Print Music ignores the printer settings ("Affects Hebrew and translation printing only")', () => {
    expect(MUSIC_PAGE).toBe(pageCss(DEFAULT_PRINT));
  });
  it('the printable area in CSS px', () => {
    expect(printArea(DEFAULT_PRINT)).toEqual({ w: 720, h: 960 });
    expect(printArea({ ...DEFAULT_PRINT, landscape: true, lrMargin: 1 })).toEqual({ w: 864, h: 720 });
  });
});

describe('which sections print (Manage sections)', () => {
  it('all tabs when nothing is unticked', () => {
    expect(printedParts(shabbat, {}).map((p) => p.key)).toEqual(['KOHEN', 'LEVI', 'SHLISHI', 'REVII', 'CHAMISHI', 'SHISHI', 'SHVII']);
  });
  it('unticked tabs are left out, in tab order', () => {
    expect(printedParts(shabbat, { KOHEN: false, REVII: false, SHVII: true }).map((p) => p.key))
      .toEqual(['LEVI', 'SHLISHI', 'CHAMISHI', 'SHISHI', 'SHVII']);
  });
  it('none ticked: nothing prints', () => {
    const none = Object.fromEntries(['KOHEN', 'LEVI', 'SHLISHI', 'REVII', 'CHAMISHI', 'SHISHI', 'SHVII'].map((k) => [k, false]));
    expect(printedParts(shabbat, none)).toEqual([]);
  });
});

describe('font size and saturation', () => {
  it('1x leaves the prefs; 2x doubles the sizes and overrides the Torah line formatting; 0.5x keeps it', () => {
    const p = { ...DEFAULT_PREFS };
    expect(printSee(p, 1)).toBe(p);
    expect(printSee(p, 2)).toMatchObject({ hebrewSize: 60, xlatSize: 30, lineBreaks: false });
    expect(printSee(p, 0.5)).toMatchObject({ hebrewSize: 15, xlatSize: 8, lineBreaks: true });
  });
  it('saturation: mid leaves the colour, Pale lightens toward white, Dark deepens', () => {
    expect(tintBg('rgb(255, 200, 100)', 5)).toBe('rgb(255, 200, 100)');
    expect(tintBg('rgb(255, 200, 100)', 0)).toBe('rgb(255, 247, 232)');
    expect(tintBg('rgb(255, 200, 100)', 10)).toBe('rgb(255, 145, 0)');
    expect(tintBg(null, 0)).toBeNull();
  });
});

describe('the extra blank page and the browser hints', () => {
  it('a blank page only when asked and the page count is odd', () => {
    expect(estimatePages(960 * 3, 960)).toBe(3);
    expect(estimatePages(960 * 3 + 50, 960)).toBe(4);
    expect(wantsBlank({ ...DEFAULT_PRINT, extraBlank: true }, 3)).toBe(true);
    expect(wantsBlank({ ...DEFAULT_PRINT, extraBlank: true }, 4)).toBe(false);
    expect(wantsBlank(DEFAULT_PRINT, 3)).toBe(false);
  });
  it('copies and the page range are passed on as hints for the browser dialog', () => {
    expect(browserHints(DEFAULT_PRINT)).toBeNull();
    expect(browserHints({ ...DEFAULT_PRINT, copies: 2, allPages: false, fromPage: 2, throughPage: 3 }))
      .toBe("Set these in the browser's print dialog: Copies: 2; Pages: 2–3.");
  });
});

describe('paginate: kept-whole staff systems (tt-6cy)', () => {
  const sys = (n: number, h: number) => Array.from({ length: n }, (_, i) => ({ top: i * h, h }));
  it('with no keeps it is the plain estimate', () => {
    for (const h of [1, 959, 960, 975, 2880, 10500]) expect(paginate(h, 960, [])).toBe(estimatePages(h, 960));
  });
  it('systems that tile pages exactly need no extra page', () => {
    expect(paginate(960 * 2, 960, sys(8, 240))).toBe(2);
  });
  it('a system crossing a page end moves to the next page and pushes the rest', () => {
    // 200 px systems: 4 per page (160 px lost per page). 12 fit 3 pages; the 13th makes a 4th where the estimate says 3.
    expect(paginate(2400, 960, sys(12, 200))).toBe(3);
    expect(estimatePages(2600, 960)).toBe(3);
    expect(paginate(2600, 960, sys(13, 200))).toBe(4);
  });
  it('content after the last system is pushed by the systems moved', () => {
    // 4 systems of 300 (3 per page, 60 lost on page 1), then 700 px of text: 1900 → estimate 2; pushed 1960 → 3.
    expect(estimatePages(1900, 960)).toBe(2);
    expect(paginate(1900, 960, sys(4, 300))).toBe(3);
  });
  it('a system taller than a page is split, not moved; one at a page top is not moved', () => {
    expect(paginate(1500, 960, [{ top: 100, h: 1400 }])).toBe(2);
    expect(paginate(1200, 960, [{ top: 0, h: 960 }, { top: 960, h: 240 }])).toBe(2);
  });
  it('the order of the measured keeps does not matter', () => {
    expect(paginate(2600, 960, sys(13, 200).reverse())).toBe(4);
  });
});
