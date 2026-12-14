// @vitest-environment happy-dom
// The info page's Early test version card as the build fills it: fillInfoStats's placeholders (tools/mobile-route-plugin.ts,
// from validation.json's stats and last-fix.json), and the build's fix span that main.tsx rewrites (src/mobile/fixWhen.ts).
import { fillInfoStats, parseFixAt, type InfoStats, type LastFix } from '../../tools/mobile-route-plugin';
import { applyFixWhen, fixedOn } from '../../src/mobile/fixWhen';

const STATS: InfoStats = { verified: 272, total: 1075, byCapture: 121, verses: 2137, verseTotal: 12012 };
const FIX: LastFix = { at: '2026-12-09T08:17:09Z', phrase: 'a missing syllable in 1 Samuel 15:14 ("b\'oznai", in my ears)', batch: 'b66', rule: 'R-QAMATS-SHEWA' };
const SPAN = '<span class="m-info-fix" data-at="2026-12-09T08:17:09Z">fixed on 9 December 2026</span>';

describe('fillInfoStats', () => {
  it('fills every placeholder, counts with thousands separators, the phrase as typed', () => {
    const html = '{{R}} {{N}}/{{M}} {{V}}/{{VT}} [{{FIX_PHRASE}}] [{{FIX_WHEN}}]';
    expect(fillInfoStats(html, STATS, FIX)).toBe(`121 272/1,075 2,137/12,012 [a missing syllable in 1 Samuel 15:14 ("b'oznai", in my ears)] [${SPAN}]`);
  });
  it('the phrase is escaped as html text', () => {
    expect(fillInfoStats('{{FIX_PHRASE}}', STATS, { ...FIX, phrase: 'a <b> & c' })).toBe('a &lt;b&gt; &amp; c');
  });
  it('a placeholder the html does not use needs no data ({{R}} is not on the page now)', () => {
    expect(fillInfoStats('{{N}} of {{M}}', { verified: 1, total: 2, byCapture: 0 })).toBe('1 of 2');
    expect(fillInfoStats('no placeholders', STATS, undefined)).toBe('no placeholders');
  });
  it('throws when a placeholder the html uses has no data, or one is left unfilled', () => {
    const bare = { verified: 1, total: 2, byCapture: 0 };
    expect(() => fillInfoStats('{{V}}', bare, FIX)).toThrow(/\{\{V\}\}.*no count/);
    expect(() => fillInfoStats('{{VT}}', { ...bare, verses: 1 }, FIX)).toThrow(/\{\{VT\}\}.*no count/);
    expect(() => fillInfoStats('{{FIX_PHRASE}}', STATS, undefined)).toThrow(/\{\{FIX_PHRASE\}\}.*last-fix\.json has no "phrase"/);
    expect(() => fillInfoStats('{{FIX_WHEN}}', STATS, { ...FIX, at: '' })).toThrow(/\{\{FIX_WHEN\}\}.*no "at"/);
    expect(() => fillInfoStats('{{FIX_WHEN}}', STATS, { ...FIX, at: '2026-12-09' })).toThrow(/not a UTC timestamp/);
    expect(() => fillInfoStats('{{N}}', undefined)).toThrow(/no stats/);
    expect(() => fillInfoStats('{{FIX_DATE}}', STATS, FIX)).toThrow(/unfilled/);
  });
  it('the build date is the Pacific date; a timestamp must be exact UTC', () => {
    expect(fixedOn(parseFixAt(FIX.at))).toBe('fixed on 9 December 2026');
    expect(fixedOn(parseFixAt('2026-12-10T07:59:59Z'))).toBe('fixed on 9 December 2026'); // 11:59 PM PST on the 9th
    expect(fixedOn(parseFixAt('2026-12-10T08:00:01Z'))).toBe('fixed on 10 December 2026'); // 12:00 AM PST on the 10th
    expect(fixedOn(parseFixAt('2026-07-01T06:30:00Z'))).toBe('fixed on 30 June 2026'); // PDT, UTC-7
    expect(() => parseFixAt('2026-12-09T08:17:09+01:00')).toThrow();
    expect(() => parseFixAt('2026-02-30T00:00:00Z')).toThrow();
  });
  it("main.tsx's applyFixWhen rewrites the build's span: the time under a day, the date after", () => {
    const root = document.createElement('div');
    root.innerHTML = fillInfoStats('<p>The most recent: {{FIX_PHRASE}}, {{FIX_WHEN}}.</p>', STATS, FIX);
    applyFixWhen(root, new Date('2026-12-09T08:30:00Z'));
    expect(root.textContent).toBe(`The most recent: ${FIX.phrase}, fixed at 12:17 AM Pacific time.`);
    applyFixWhen(root, new Date('2026-12-12T08:30:00Z'));
    expect(root.textContent).toBe(`The most recent: ${FIX.phrase}, fixed on 9 December 2026.`);
  });
  it('{{REST}}: "the rest" while some reading is unverified; "the remaining verses" once every reading is (N = M)', () => {
    const st = { byCapture: 0, verses: 5, verseTotal: 9 };
    expect(fillInfoStats('{{N}} of {{M}}; {{REST}} have not', { ...st, verified: 3, total: 4 })).toBe('3 of 4; the rest have not');
    expect(fillInfoStats('{{N}} of {{M}}; {{REST}} have not', { ...st, verified: 4, total: 4 })).toBe('4 of 4; the remaining verses have not');
  });
});
