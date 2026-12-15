// The info page's Early test version card as the build fills it: fillInfoStats's placeholders (tools/mobile-route-plugin.ts,
// from validation.json's stats).
import { fillInfoStats, type InfoStats } from '../../tools/mobile-route-plugin';

const STATS: InfoStats = { verified: 272, total: 1075, byCapture: 121, verses: 2137, verseTotal: 12012 };

describe('fillInfoStats', () => {
  it('fills every placeholder, counts with thousands separators', () => {
    expect(fillInfoStats('{{R}} {{N}}/{{M}} {{V}}/{{VT}} [{{READINGS}}]', STATS)).toBe('121 272/1,075 2,137/12,012 [272 of 1,075]');
  });
  it('{{READINGS}}: "N of M" while some reading is unverified; "M" once every reading is (N = M)', () => {
    const html = 'and {{READINGS}} whole readings have been confirmed';
    expect(fillInfoStats(html, { ...STATS, verified: 1036, total: 1037 })).toBe('and 1,036 of 1,037 whole readings have been confirmed');
    expect(fillInfoStats(html, { ...STATS, verified: 1037, total: 1037 })).toBe('and 1,037 whole readings have been confirmed');
  });
  it('a placeholder the html does not use needs no data ({{R}} is not on the page now)', () => {
    expect(fillInfoStats('{{N}} of {{M}}', { verified: 1, total: 2, byCapture: 0 })).toBe('1 of 2');
    expect(fillInfoStats('no placeholders', STATS)).toBe('no placeholders');
  });
  it('throws when a placeholder the html uses has no data, or one is left unfilled (the old card\'s included)', () => {
    const bare = { verified: 1, total: 2, byCapture: 0 };
    expect(() => fillInfoStats('{{V}}', bare)).toThrow(/\{\{V\}\}.*no count/);
    expect(() => fillInfoStats('{{VT}}', { ...bare, verses: 1 })).toThrow(/\{\{VT\}\}.*no count/);
    expect(() => fillInfoStats('{{N}}', undefined)).toThrow(/no stats/);
    for (const old of ['{{FIX_PHRASE}}', '{{FIX_WHEN}}', '{{REST}}', '{{FIX_DATE}}']) expect(() => fillInfoStats(old, STATS)).toThrow(/unfilled/);
  });
});
