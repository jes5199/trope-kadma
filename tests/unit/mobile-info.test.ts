// @vitest-environment happy-dom
// The info page (mobile.html #info, served at / on the public site): its words are jes's, exactly (owner request), and they
// are in the static HTML, so a plain fetch of / (curl, a crawler, a link preview) shows them without running the app.
import fs from 'node:fs';
import path from 'node:path';
import { LEGACY_HOME, READINGS_PATH, READ_HOME } from '../../src/mobile/base';
import { UNOFFERED } from '../../src/core/catalog/unoffered';
import { fillInfoStats, formatCount, readInfoStats } from '../../tools/mobile-route-plugin';

// mobile.html as the build serves it: {{N}} of {{M}} filled from the generated validation index (never literals here)
const SOURCE = fs.readFileSync(path.resolve(__dirname, '../../mobile.html'), 'utf8');
const STATS = readInfoStats()!;
const HTML = fillInfoStats(SOURCE, STATS);
const doc = new DOMParser().parseFromString(HTML, 'text/html');
const info = doc.getElementById('info')!;
const norm = (s: string | null) => (s ?? '').replace(/\s+/g, ' ').trim();

// the words: Astra's cadence revision (tropekadma.com front page, 2026-12-14), the test box with "in at least one melody"
// added (stats.verses and N count a verse or a whole reading matched in some melody)
const READINGS = STATS.verified === STATS.total ? formatCount(STATS.total) : `${formatCount(STATS.verified)} of ${formatCount(STATS.total)}`;
const TEXT = [
  'Trope Kadma',
  'Thomas Buchler’s Trope Trainer, reconstructed for the web with its original voices and data.',
  'Open this week’s reading',
  'Browse all readings',
  'You can listen to Trope Trainer’s readings, try its melodies and work through its lessons here in your browser.',
  'For the story of Thomas Buchler and Trope Trainer, read Input: “His software sang the words of God. Then it went silent.”',
  `Early test version. We’re checking the sound against recordings of the original program and fixing differences as we find them. So far, ${formatCount(STATS.verses!)} of ${formatCount(STATS.verseTotal!)} verses and ${READINGS} whole readings have been confirmed to match exactly in at least one melody. Each reading has a badge showing how far it’s been checked.`,
  'Not affiliated. This is a non-commercial software preservation and research project. Trope Kadma is not affiliated with Kinnor Software or Hazzan Solutions. Kinnor Software ceased operations in 2019. Hazzan Solutions makes its own TropeTrainer, available at tropetrainer.com.',
  'The original program. The Internet Archive preserves copies of Trope Trainer’s installers and manuals. The data used here comes from those disc images.',
  // the DECtalk card (its closing sentence rests on tests/dectalk/audio-m499-prefix.test.ts; the emulator is src/x86, src/win32)
  'The original voice. Trope Trainer sings with DECtalk, a speech synthesizer from the 1990s. We run the same DECtalk program file that came with Trope Trainer 6, unchanged. To get it working in a browser, we use a small emulator of a Windows PC’s processor, written in TypeScript. In our tests, it produces byte-for-byte identical sound.',
  'Open Source. You’ll find Trope Kadma’s source code on GitHub.',
  'You might also like PocketTorah, a free Torah and Haftarah trainer by Russel Neiss and Charlie Schwartz. Its source code is on GitHub too.',
  'With the source code available, someone else has a chance to keep the software running, even after its makers are gone.',
  // the name card (its example word is Gen 1:5 w1, KADMA 63 in the data)
  'Why “Kadma”? Kadma is one of the trope marks that tell a reader how to chant the Hebrew Bible. The name means “ahead”. Look at the first word of Genesis 1:5, וַיִּקְרָ֨א, “and He called”. The small forward-leaning stroke over the ר is a kadma.',
  'The same root, QDM (ק־ד־ם), gives us kidma (קִדְמָה), “progress”; kadima (קָדִימָה), “forward”; and kadmon (קַדְמוֹן), “ancient, original”. Those meanings suit a project that brings an old program to the web.',
  'Prefer the original desktop layout? Open the classic view.',
];

const LINKS: [string, string][] = [
  ['Open this week’s reading', '/read'],
  ['Browse all readings', '/readings'],
  ['Input: “His software sang the words of God. Then it went silent.”', 'https://www.inverse.com/input/features/tropetrainer-thomas-buchler-torah-software'],
  ['tropetrainer.com', 'https://www.tropetrainer.com'],
  ['Internet Archive', 'https://archive.org/search?query=%22trope+trainer%22'],
  ['Trope Kadma’s source code', 'https://github.com/jes5199/trope-kadma'],
  ['PocketTorah', 'https://pockettorah.com'],
  ['source code', 'https://github.com/rneiss/PocketTorah'],
  ['Open the classic view', '/legacy/'],
];

// NOT pinned here, deliberately: the in-app line under the button naming this week's reading and its date
// (src/mobile/main.tsx weekLine, .m-info-week). It is added at run time, so it is not in the static HTML read here, and it
// is not part of the approved text (scripts/mobile-e2e.ts checks it in the browser).
describe('the info page (mobile.html #info)', () => {
  it('says exactly the approved words, block by block', () => {
    const blocks = [...info.querySelectorAll('h1, p, a.m-info-open, a.m-info-browse')].filter((e) => !e.closest('[aria-hidden="true"]')).map((e) => norm(e.textContent));
    expect(blocks).toEqual(TEXT);
    // the whole page's text, less the motif: the Hebrew word kadma (decorative: aria-hidden) and Genesis 1:1 (the button
    // that chants it, src/mobile/infoPlay.ts: named by its aria-label, its Hebrew not words of the page)
    const text = info.cloneNode(true) as HTMLElement;
    const motif = text.querySelectorAll('[aria-hidden="true"]');
    expect(motif.length).toBe(1);
    expect(motif[0].getAttribute('lang')).toBe('he');
    motif.forEach((e) => e.remove());
    const verse = text.querySelectorAll('.m-info-motif button.m-info-verse');
    expect(verse.length).toBe(1);
    expect([verse[0].getAttribute('type'), verse[0].getAttribute('aria-label'), norm(verse[0].textContent)])
      .toEqual(['button', 'Play Genesis 1:1', 'בְּרֵאשִׁ֖ית בָּרָ֣א אֱלֹהִ֑ים אֵ֥ת הַשָּׁמַ֖יִם וְאֵ֥ת הָאָֽרֶץ׃']);
    verse.forEach((e) => e.remove());
    expect(norm(text.textContent)).toBe(TEXT.join(' '));
    expect(info.querySelector('h1')?.textContent).toBe('Trope Kadma');
  });
  it('links each phrase to its address', () => {
    expect([...info.querySelectorAll('a')].map((a) => [norm(a.textContent), a.getAttribute('href')])).toEqual(LINKS);
  });
  it('the internal links derive from base.ts; external links carry rel=noopener', () => {
    expect(LINKS[0][1]).toBe(READ_HOME);
    expect(LINKS[1][1]).toBe(READINGS_PATH);
    expect(LINKS[8][1]).toBe(LEGACY_HOME);
    for (const a of info.querySelectorAll('a')) {
      if (/^https?:/.test(a.getAttribute('href')!)) expect(a.getAttribute('rel')).toBe('noopener');
    }
  });
  it('the readings count: "M whole readings" once every reading is verified, "N of M whole readings" before', () => {
    const line = (st: typeof STATS) => norm(new DOMParser().parseFromString(fillInfoStats(SOURCE, st), 'text/html').querySelector('.n-test')!.textContent);
    const v = `So far, ${formatCount(STATS.verses!)} of ${formatCount(STATS.verseTotal!)} verses and `;
    const tail = ' whole readings have been confirmed to match exactly in at least one melody. Each reading has a badge showing how far it’s been checked.';
    expect(line({ ...STATS, verified: STATS.total - 1 })).toContain(`${v}${formatCount(STATS.total - 1)} of ${formatCount(STATS.total)}${tail}`);
    const all = line({ ...STATS, verified: STATS.total });
    expect(all).toContain(`${v}${formatCount(STATS.total)}${tail}`);
    // the old card's latest fix and denominator footnote are gone
    expect(all).not.toMatch(/most recent|fixed (on|at)|demo readings|Megillot|readings the original offers/);
  });
  it('the meta description is the subtitle', () => {
    expect(doc.querySelector('meta[name="description"]')?.getAttribute('content')).toBe(TEXT[1]);
  });
  it('the count comes from the generated index, thousands separated; a missing count fails the build', () => {
    expect(SOURCE).toContain('So far, {{V}} of {{VT}} verses and {{READINGS}} whole readings have been confirmed to match exactly in at least one melody.');
    expect(STATS.verses).toBeGreaterThan(0);
    expect(STATS.verseTotal).toBeGreaterThan(STATS.verses!);
    expect(STATS.verified).toBeGreaterThanOrEqual(STATS.byCapture);
    expect(STATS.byCapture).toBeGreaterThan(0);
    // b127 made every reading verified (equal is the whole front page, not a fault); the total is the readings the
    // original offers (tt-sfbi), the catalogue less src/core/catalog/unoffered.ts
    expect(STATS.catalogue!.total - STATS.total).toBe(UNOFFERED.length);
    expect(STATS.total).toBeGreaterThanOrEqual(STATS.verified);
    expect(STATS.verified).toBeGreaterThan(0);
    expect(HTML).not.toMatch(/\{\{/);
    expect(formatCount(1075)).toBe('1,075');
    expect(() => fillInfoStats(SOURCE, undefined)).toThrow(/no stats/);
    expect(() => fillInfoStats(SOURCE, { verified: 1, total: 2 } as never)).toThrow(/no stats/); // a stats block without byCapture
  });
  it('is in the static HTML (curl of / shows it), and the page is titled Trope Kadma', () => {
    expect(HTML).toContain('Thomas Buchler’s Trope Trainer, reconstructed for the web');
    expect(doc.title).toBe('Trope Kadma');
    expect(info.querySelector('.m-info-week')).toBeNull();
  });
});
