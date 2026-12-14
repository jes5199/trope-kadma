// @vitest-environment happy-dom
// The info page (mobile.html #info, served at / on the public site): its words are jes's, exactly (owner request), and they
// are in the static HTML, so a plain fetch of / (curl, a crawler, a link preview) shows them without running the app.
import fs from 'node:fs';
import path from 'node:path';
import { LEGACY_HOME, READINGS_PATH, READ_HOME } from '../../src/mobile/base';
import { fixedOn } from '../../src/mobile/fixWhen';
import { UNOFFERED } from '../../src/core/catalog/unoffered';
import { fillInfoStats, formatCount, parseFixAt, readInfoStats, readLastFix } from '../../tools/mobile-route-plugin';

// mobile.html as the build serves it: {{N}} of {{M}} filled from the generated validation index (never literals here)
const SOURCE = fs.readFileSync(path.resolve(__dirname, '../../mobile.html'), 'utf8');
const STATS = readInfoStats()!;
const FIX = readLastFix()!; // the most recent fix: src/mobile/generated/last-fix.json
// its Pacific date, from its "at" (never a literal: the fix moves); fixedOn itself is pinned on fixed inputs in
// tests/unit/mobile-info-stats.test.ts and tests/unit/mobile-fix-when.test.ts
const FIX_ON = fixedOn(parseFixAt(FIX.at));
const HTML = fillInfoStats(SOURCE, STATS, FIX);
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
  `Early test version. Trope Kadma can chant every verse of every reading. We are still checking it, line by line, against recordings of the original program, and fixing every difference we find. The most recent: ${FIX.phrase}, ${FIX_ON}. So far we have confirmed that ${formatCount(STATS.verses!)} of ${formatCount(STATS.verseTotal!)} verses, and ${formatCount(STATS.verified)} of the ${formatCount(STATS.total)} whole readings the original offers, match the original exactly; ${STATS.verified < STATS.total ? 'the rest' : 'the remaining verses'} have not been confirmed yet. That count takes each reading the original lists once. It leaves out the original's demo readings and the lines its calendar never lists, and counts the five Megillot once each, in the single "Megillot" reading the original lists them under. A badge on each reading shows how far it has been checked.`,
  'Not affiliated. This is a non-commercial software preservation and research project. Trope Kadma is not affiliated with Kinnor Software or with Hazzan Solutions. Kinnor Software ceased operations in 2019. Hazzan Solutions makes its own TropeTrainer, at tropetrainer.com.',
  "The original program. Copies of Trope Trainer's installers and manuals are preserved at the Internet Archive. We use data from these disc images to power this web app.",
  // the DECtalk card (its closing sentence rests on tests/dectalk/audio-m499-prefix.test.ts)
  "The original voice. Trope Trainer sings with DECtalk, a speech synthesizer from the 1990s. We didn't imitate it: Trope Kadma runs the original DECtalk program file that came with Trope Trainer 6, unchanged, on a small emulator of a Windows PC's processor, written in TypeScript, that runs inside your browser. In our tests, this technique produces byte-for-byte identical sound.",
  // the Open Source card (owner request; shipped with the public repo, owner request)
  "Open Source. Trope Kadma's source code is on GitHub.",
  'See also PocketTorah, a free Torah and Haftarah trainer by Russel Neiss and Charlie Schwartz, with its source code on GitHub.',
  'Commercial software companies come and go, but open source code could survive for millennia.',
  // the last card: the name (its example word is Gen 1:5 w1, KADMA 63 in the data)
  "Why \"Kadma\"? Kadma is one of the trope marks that tell a reader how to chant the Hebrew Bible. Its name means \"ahead\". You can see it on the first word of Genesis 1:5, וַיִּקְרָ֨א \"and He called\": the small forward-leaning stroke over the ר. Its root, QDM (ק־ד־ם), also gives kidma (קִדְמָה), \"progress\"; kadima (קָדִימָה), \"forward\"; and kadmon (קַדְמוֹן), \"ancient, original\". Kadma looks back to the original and forward at once.",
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
  it('the closing clause: "the rest" while some reading is unverified, "the remaining verses" once every reading is', () => {
    const line = (st: typeof STATS) => norm(new DOMParser().parseFromString(fillInfoStats(SOURCE, st, FIX), 'text/html').querySelector('.n-test')!.textContent);
    const some = line({ ...STATS, verified: STATS.total - 1 });
    expect(some).toContain(`${formatCount(STATS.total - 1)} of the ${formatCount(STATS.total)} whole readings the original offers, match the original exactly; the rest have not been confirmed yet.`);
    const all = line({ ...STATS, verified: STATS.total });
    expect(all).toContain(`${formatCount(STATS.total)} of the ${formatCount(STATS.total)} whole readings the original offers, match the original exactly; the remaining verses have not been confirmed yet.`);
    expect(all).not.toContain('the rest');
  });
  it('the count comes from the generated index, thousands separated; a missing count fails the build', () => {
    expect(SOURCE).toContain('The most recent: {{FIX_PHRASE}}, {{FIX_WHEN}}. So far we have confirmed that {{V}} of {{VT}} verses, and {{N}} of the {{M}} whole readings the original offers');
    expect(SOURCE).toContain('match the original exactly; {{REST}} have not been confirmed yet.');
    expect(info.querySelector('.n-test .m-info-fix')?.getAttribute('data-at')).toBe(FIX.at);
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
    expect(HTML).toContain("A reconstruction of Thomas Buchler's Trope Trainer");
    expect(doc.title).toBe('Trope Kadma');
    expect(info.querySelector('.m-info-week')).toBeNull();
  });
});
