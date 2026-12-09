// @vitest-environment happy-dom
// The info page (mobile.html #info, served at / on the public site): its words are jes's, exactly (owner request), and they
// are in the static HTML, so a plain fetch of / (curl, a crawler, a link preview) shows them without running the app.
import fs from 'node:fs';
import path from 'node:path';
import { LEGACY_HOME, READINGS_PATH, READ_HOME } from '../../src/mobile/base';
import { fillInfoStats, formatCount, readInfoStats } from '../../tools/mobile-route-plugin';

// mobile.html as the build serves it: {{N}} of {{M}} filled from the generated validation index (never literals here)
const SOURCE = fs.readFileSync(path.resolve(__dirname, '../../mobile.html'), 'utf8');
const STATS = readInfoStats()!;
const HTML = fillInfoStats(SOURCE, STATS);
const doc = new DOMParser().parseFromString(HTML, 'text/html');
const info = doc.getElementById('info')!;
const norm = (s: string | null) => (s ?? '').replace(/\s+/g, ' ').trim();

const TEXT = [
  'Trope Kadma',
  "A reconstruction of Thomas Buchler's Trope Trainer, using the original voices and data.",
  "Open this week's reading",
  'Browse all readings',
  "Trope Kadma brings Thomas Buchler's Trope Trainer to the web. It chants with the program's original voices, and it reads the original readings, melodies and lessons.",
  "Read about Thomas Buchler and Trope Trainer in Input: \"His software sang the words of God. Then it went silent.\"",
  `Early test version. ${formatCount(STATS.byCapture)} readings have been recorded from TropeTrainer 6.0 and matched exactly; ${formatCount(STATS.verified)} of ${formatCount(STATS.total)} readings match it verse by verse, in at least one melody. A badge on each reading shows whether it has been checked yet.`, // owner request (option C)
  'Not affiliated. Trope Kadma is not affiliated with Kinnor Software or with Hazzan Solutions. This is a non-commercial software preservation and research project. Hazzan Solutions makes its own TropeTrainer, at tropetrainer.com.',
  "The original program. Copies of Trope Trainer's installers and manuals are preserved at the Internet Archive. We use data from these disc images to power this web app.",
  // the Open Source card (owner request; shipped with the public repo, owner request)
  "Open Source Trope Kadma's source code is on GitHub.",
  'See also PocketTorah, a free Torah and Haftarah trainer by Russel Neiss and Charlie Schwartz, with its source code on GitHub.',
  'Commercial software companies come and go, but open source code could survive for millennia.',
  'Prefer the original desktop layout? Open the classic view.',
];

const LINKS: [string, string][] = [
  ["Open this week's reading", '/read'],
  ['Browse all readings', '/readings'],
  ['Input: "His software sang the words of God. Then it went silent."', 'https://www.inverse.com/input/features/tropetrainer-thomas-buchler-torah-software'],
  ['tropetrainer.com', 'https://www.tropetrainer.com'],
  ['Internet Archive', 'https://archive.org/search?query=%22trope+trainer%22'],
  ["Trope Kadma's source code", 'https://github.com/jes5199/trope-kadma'],
  ['PocketTorah', 'https://pockettorah.com'],
  ['source code on GitHub', 'https://github.com/rneiss/PocketTorah'],
  ['Open the classic view', '/legacy/'],
];

// NOT pinned here, deliberately: the in-app line under the button naming this week's reading and its date
// (src/mobile/main.tsx weekLine, .m-info-week). It is added at run time, so it is not in the static HTML read here, and it
// is not part of the approved text (scripts/mobile-e2e.ts checks it in the browser).
describe('the info page (mobile.html #info)', () => {
  it('says exactly the approved words, block by block', () => {
    const blocks = [...info.querySelectorAll('h1, p, a.m-info-open, a.m-info-browse')].filter((e) => !e.closest('[aria-hidden="true"]')).map((e) => norm(e.textContent));
    expect(blocks).toEqual(TEXT);
    // the whole page's text, less the decorative motif (the Hebrew word kadma and Genesis 1:1: aria-hidden, not words of the page)
    const text = info.cloneNode(true) as HTMLElement;
    const motif = text.querySelectorAll('[aria-hidden="true"]');
    expect(motif.length).toBe(1);
    expect(motif[0].getAttribute('lang')).toBe('he');
    motif.forEach((e) => e.remove());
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
  it('the count comes from the generated index, thousands separated; a missing count fails the build', () => {
    expect(SOURCE).toContain('{{R}} readings have been recorded');
    expect(SOURCE).toContain('{{N}} of {{M}} readings');
    expect(STATS.verified).toBeGreaterThanOrEqual(STATS.byCapture);
    expect(STATS.byCapture).toBeGreaterThan(0);
    expect(STATS.total).toBeGreaterThan(STATS.verified);
    expect(STATS.verified).toBeGreaterThan(0);
    expect(HTML).not.toMatch(/\{\{/);
    expect(formatCount(1075)).toBe('1,075');
    expect(() => fillInfoStats(SOURCE, undefined)).toThrow(/no stats/);
    expect(() => fillInfoStats(SOURCE, { verified: 1, total: 2 } as never)).toThrow(/no stats/); // a stats block without byCapture
  });
  it('is in the static HTML (curl of / shows it), and the page is titled Trope Kadma', () => {
    expect(HTML).toContain("A reconstruction of Thomas Buchler's Trope Trainer");
    expect(doc.title).toBe('Trope Kadma');
    expect(info.querySelector('.m-info-week')).toBeNull();
  });
});
