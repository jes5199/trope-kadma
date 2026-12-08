// @vitest-environment happy-dom
// The legacy trope font TGBTfT → Unicode (src/core/tutor/tgbt.ts) and its use in the tutorial sanitiser. R-TUTOR-TGBT.
// Cross-checks: the decoded words against readings.jsonl (rendered from Kinnor by our own notation code, an independent
// path), the trope names' byte strings in tropenames3.xml against their Kinnor spelling, and shots/tutor/
// torah-1-etnachta-lesson.png (page 2A) for the place-holder box.
import fs from 'node:fs';
import path from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { decodeTgbt, decodeTgbtText, TGBT, tgbtByte } from '../../src/core/tutor/tgbt';
import { fillPlaceholders } from '../../src/core/tutor/page';
import { renderVerse, renderWord } from '../../src/core/notation/render';
import { sanitizeTutorialHtml } from '../../src/ui/tutor/sanitize';
import { dataDir, readData } from '../helpers/data';

const PAGES = ['6B', '6C', '4D', '0a', '10a', '8A', '4A', '1A', '3A', '2A', '12A', '6F', '6E', '3D', '4B', '4a1'];
const nfc = (s: string) => s.normalize('NFC');
/** letters and points only: no accents, meteg, sof pasuq; the page's large qamats as a plain one */
const points = (s: string) => nfc(s.replace(/[֑-ֽ֯׃]/g, '').replace(/ׇ/g, 'ָ'));

describe('decodeTgbt: words from the pages', () => {
  // Every word (and every maqaf part) of readings.jsonl, rendered from Kinnor.
  const exact = new Set<string>(), pointed = new Set<string>();
  beforeAll(() => {
    for (const line of readData('readings.jsonl').split('\n')) {
      if (!line) continue;
      for (const w of renderVerse(JSON.parse(line).text)) {
        for (const part of [w.hebrew, ...w.hebrew.split('־')]) {
          const t = part.replace(/[ ׀׃]/g, '');
          exact.add(nfc(t));
          pointed.add(points(t));
        }
      }
    }
    expect(exact.size).toBeGreaterThan(30000); // the corpus is really there
  }, 120000);
  const word = (visual: string) => nfc(decodeTgbtText(visual).trim().replace(/ׇ/g, 'ָ'));

  // [page, the run(s) as the page stores them (visual order), where the word is]
  const EXACT: [string, string, string][] = [
    ['6B', 'í×²äFú', 'Gen 1:2 תְה֑וֹם'],
    ['6B', 'e²ÈðéÄîFì', 'Gen 1:11 לְמִינָ֑הּ'],
    ['6B', 'é²ÄøÈÑFbÄî', 'מִבְּשָׂרִ֑י'],
    ['6B', '×²áÎfçFìÀÐÄ{ÎìÇà', 'Gen 37:22 אַל־תִּשְׁלְחוּ־ב֑וֹ'],
    ['6B', 'ø²ÈÑÈbÎìEëFb', 'בְּכָל־בָּשָׂ֑ר (large qamats: the page\'s ׇ)'],
    ['6B', 'ø×²à', 'Gen 1:3 א֑וֹר'],
    ['6C', 'Ö²ÆëFøÍÈáÂàÇå', 'Gen 26:3 וַאֲבָֽרְכֶ֑ךָּ'],
    ['4D', 'íé½ÄãÂò×¯îÀìf', 'Gen 1:14 וּלְמ֣וֹעֲדִ֔ים'],
    ['0a', 'ä²Æø×î', 'Gen 12:6 מוֹרֶ֑ה'],
    ['0a', 'ï×¯ìÅà', 'Gen 12:6 אֵל֣וֹן'],
    ['0a', 'ã±Çò', 'Gen 12:6 עַ֖ד'],
    ['8A', 'G íÄéGÇøÀöÄnÄî', 'מִמִּצְרַ֨יִם֙ (double pashta)'],
    ['8A', 'à¬ÈøÀ÷ÄjÇå', 'וַיִּקְרָ֨א (kadma)'],
    ['4B', 'G íÄéGÇnÇä', 'הַמַּ֨יִם֙ (double pashta)'],
  ];
  // The page draws a trope Kinnor does not (the repeated telisha, the segol and zarqa copies) or a meteg it lacks, or
  // makes its own example: the letters and points still match.
  const POINTS: [string, string, string][] = [
    ['8A', '´ øÆöé´ÄjÇå', 'Gen 2:7 וַיִּ֩יצֶר֩'],
    ['12A', 'ãÆá³ÆòÈä³', 'הָ֠עֶ֠בֶד'],
    ['10a', '¿Çòé¿Ä÷ÈøÈäÎúÆà', 'Gen 1:7 אֶת־הָרָקִ֒יעַ֒'],
    ['10a', '¾õÆø¾ÈàÈá', 'בָאָ֮רֶץ֮'],
    ['6E', 'éÄçÀ{ÇuÀúÍÄä', 'Isa 52:2 הִֽתְפַּתְּחִי'],
    ['6E', 'fçÀ{ÇuÀúÍÄä', 'הִֽתְפַּתְּחוּ'],
    ['3A', 'ÏÈäÍÆÑÂòÍÇ{', 'תַּֽעֲשֶֽׂהָ׃'],
    ['6C', 'íÄé²ÇnÇä', 'הַמַּ֑יִם'],
    ['6C', 'Çòé²Ä÷ÈøÈì', 'לָרָקִ֑יעַ'],
  ];
  it.each(EXACT)('%s %s is in readings.jsonl, accents and all (%s)', (_p, visual) => {
    expect(exact.has(word(visual))).toBe(true);
  });
  it.each(POINTS)('%s %s is in readings.jsonl, letters and points (%s)', (_p, visual) => {
    expect(pointed.has(points(word(visual)))).toBe(true);
  });

  it('draws marks in reading order, prepositive and postpositive marks on their letters', () => {
    // 12A: the gray prepositive telisha gedola starts the run, the period of the sentence stays outside the word
    expect(decodeTgbtText(' ãÆá³ÆòÈä³ .')).toBe(' הָ֠עֶ֠בֶד .');
    // 8A: the postpositive telisha qetana the page set apart with a space goes on the last letter
    expect(nfc(decodeTgbtText('´ øÆöé´ÄjÇå'))).toBe(nfc('וַיִּ֩יצֶר֩'));
    // 4B: double pashta: the accented one as Kinnor 33 (U+05A8), the one on the last letter U+0599
    expect(decodeTgbtText('G íÄéGÇnÇä')).toBe('הַמַּ֨יִם֙');
    // 2A / 4A / 3D: the place-holder box carries the trope (torah-1-etnachta-lesson.png: an empty box, etnachta under it)
    expect(decodeTgbtText('²^')).toBe('□֑');
    expect(decodeTgbtText('Í^')).toBe('□ֽ');
    // 6B: a lone point is drawn on a dotted circle; 1A: words of one run keep their order (right to left)
    expect(decodeTgbtText('F')).toBe('◌ְ');
    expect(decodeTgbtText(' ï×¯ìÅà ã±Çò ')).toBe(' עַ֖ד אֵל֣וֹן ');
  });

  it('reads the cp1252 characters the pages were saved through as the font\'s bytes', () => {
    expect(tgbtByte('œ')).toBe(0x9C);
    expect(tgbtByte('–')).toBe(0x96);
    expect(tgbtByte('²')).toBe(0xB2);
    expect(decodeTgbtText('à²Èœ')).toBe('תָּ֑א');
  });

  it('draws a code it does not know as ◌ and reports it', () => {
    const d = decodeTgbt([...'àH†'].map((ch) => ({ ch, src: 0 })));
    expect(d.unknown).toEqual([0x48, 0x86]);
    expect(d.heb.filter((o) => o.unknown).map((o) => o.text)).toEqual(['◌', '◌']);
  });
});

describe('decodeTgbt: the trope names in tropenames3.xml', () => {
  it('decodes 43 of the 96 HEB_CHAR_VALUE strings to exactly their HEB_VALUE (the rest are slips in the data)', () => {
    const xml = readData('encodings/tropenames3.xml');
    const pairs = new Set<string>();
    for (const m of xml.matchAll(/HEB_VALUE="([^"]*)" HEB_CHAR_VALUE="([0-9A-F]+)"/g)) pairs.add(`${m[1].replace(/&#34;/g, '"')}\t${m[2]}`);
    expect(pairs.size).toBe(96);
    let same = 0;
    const etnachta: string[] = [];
    for (const p of pairs) {
      const [kin, hex] = p.split('\t');
      const visual = hex.match(/../g)!.map((h) => String.fromCharCode(parseInt(h, 16))).join('');
      const dec = nfc(decodeTgbtText(visual).replace(/ /g, '')), ren = nfc(renderWord(kin).replace(/ /g, ''));
      if (dec === ren) same++;
      if (kin === ')ET:NAX:T.F92)') etnachta.push(dec);
    }
    expect(etnachta).toEqual([nfc(renderWord(')ET:NAX:T.F92)'))]);
    expect(same).toBeGreaterThanOrEqual(43);
  });
});

describe('sanitizeTutorialHtml: the 16 pages with TGBTfT runs', () => {
  const page = (p: string) => sanitizeTutorialHtml(fillPlaceholders(fs.readFileSync(path.join(dataDir, 'tutorials', `${p}.htm`), 'utf8'),
    { name: (x) => x, hebChars: () => null }));

  it('2A: the etnachta (red) under the box (black); the mercha (green) under the kaf by ink layers, as the reader', () => {
    const out = page('2A');
    // the box and its mark are separate runs anyway: a span per colour
    expect(out).toContain('<span class="tt-tgbt" dir="rtl" lang="he"><span style="font-size: 24.0pt; color: black">\u25A1</span>'
      + '<span style="font-size: 24.0pt; color: red">\u0591</span></span>');
    // a span round a mark on a letter is drawn in the letter's colour by Chromium (UNICODE-DISPLAY.md G2; seen in
    // docs/evidence/tgbt-2A-zoom1.png before this): the word transparent in flow, then the whole word in the letters
    // font (black) and in the marks font (green), tt-u0s
    const K = '\u05DB', MER = '\u05A5', ink = (f: string, st: string, t: string) => `<span class="tt-ink tt-ink-${f}" aria-hidden="true"><span style="${st}">${t}</span></span>`;
    expect(out).toContain(`<span class="tt-tgbt tt-layered" dir="rtl" lang="he" style="font-size: 16.0pt"><span class="tt-tx"><span style="color: black">${K}${MER}</span></span>`
      + ink('letters', 'color: black', K + MER) + ink('marks', 'color: #92D050', K + MER) + '</span>');
    expect(out).not.toMatch(/TGBT/);
  });

  // tt-erx: shots/b28 3-4B-text-full.png, sampled: the accented (Kinnor 33, U+05A8) pashta's core #FF9900, the trailing
  // one (U+0599) #999999, the letters black: the page's own run colours. Ours draws them so in Chromium (2026-12-05: the
  // marks layer's cores ff9c08 and 9c9c9c, OBSERVED.md); only Ezra's pashta is a hairline beside TGBTfT's thick arc.
  it('4B: double pashta: the accented one orange, the trailing one grey, the letters black', () => {
    const d = new DOMParser().parseFromString(`<body>${page('4B')}</body>`, 'text/html');
    const w = Array.from(d.querySelectorAll('.tt-layered')).find((e) => /֨/.test(e.textContent ?? ''))!;
    expect(w).toBeTruthy();
    const segs = (cls: string) => Array.from(w.querySelector(`:scope > .${cls}`)!.children)
      .map((s) => [s.textContent, /color: ([^;]+)/.exec(s.getAttribute('style') ?? '')?.[1]]);
    const marks = segs('tt-ink-marks');
    expect(marks.find(([t]) => /֨/.test(t!))?.[1]).toBe('#FF9900');
    expect(marks.find(([t]) => /֙/.test(t!))?.[1]).toBe('#999999');
    expect(segs('tt-ink-letters').map(([, c]) => c)).toEqual(['black', 'black', 'black', 'black']);
  });

  // tt-u0s: the layers register with the word by construction: each ink layer is the word's own text, cluster for
  // cluster, set in an ink font that shapes as Ezra SIL (tests/unit/ink-fonts.test.ts); only colours differ. (Until
  // tt-u0s a 'letters' layer left the coloured marks out, and its vowels sat elsewhere: Ezra sets a vowel beside an
  // accent below.) The browser half: scripts/tutor-ink-e2e.ts.
  it('every layered word: each ink layer is the whole word, cluster for cluster, in the letters and marks fonts', () => {
    let words = 0, clusters = 0, metegLayers = 0;
    const bad: string[] = [];
    for (const p of PAGES) {
      const d = new DOMParser().parseFromString(`<body>${page(p)}</body>`, 'text/html');
      for (const w of Array.from(d.querySelectorAll('.tt-layered'))) {
        words++;
        const segs = (l: Element) => Array.from(l.children).map((s) => s.textContent);
        const tx = segs(w.querySelector(':scope > .tt-tx')!);
        clusters += tx.length;
        const inks = Array.from(w.querySelectorAll(':scope > .tt-ink'));
        const fonts = inks.map((l) => l.getAttribute('class'));
        metegLayers += fonts.filter((f) => f === 'tt-ink tt-ink-meteg').length;
        if (fonts[0] !== 'tt-ink tt-ink-letters' || fonts[1] !== 'tt-ink tt-ink-marks' || fonts.length > 3) bad.push(`${p} ${tx.join('')}: ${fonts}`);
        for (const l of inks) if (JSON.stringify(segs(l)) !== JSON.stringify(tx)) bad.push(`${p} ${tx.join('')}: ${l.getAttribute('class')} has ${segs(l).join('')}`);
        // every cluster is drawn by the letters layer (no transparent cluster there)
        if (Array.from(inks[0]?.children ?? []).some((s) => /transparent/.test(s.getAttribute('style') ?? ''))) bad.push(`${p} ${tx.join('')}: a letter not drawn`);
      }
    }
    expect(words).toBe(45); // positive control: the layered words are there
    expect(clusters).toBeGreaterThan(150);
    expect(metegLayers).toBe(0); // no meteg coloured apart from its accent in the 16 pages
    expect(bad).toEqual([]);
  });

  it('0a: three words set as three runs keep the page\'s left-to-right order (מוֹרֶ֑ה אֵל֣וֹן עַ֖ד, read right to left)', () => {
    const d = new DOMParser().parseFromString(`<body>${page('0a')}</body>`, 'text/html');
    const words = Array.from(d.querySelectorAll('.tt-tgbt')).map((e) => nfc((e.querySelector('.tt-tx') ?? e).textContent ?? ''));
    const at = words.indexOf(nfc('מוֹרֶ֑ה'));
    expect(at).toBeGreaterThanOrEqual(0);
    expect(words.slice(at, at + 3)).toEqual([nfc('מוֹרֶ֑ה'), nfc('אֵל֣וֹן'), nfc('עַ֖ד')]);
  });

  it('leaves no code unknown on any of the 16 pages', () => {
    let groups = 0, unknown = 0;
    const codes = new Set<number>();
    for (const p of PAGES) {
      const out = page(p);
      groups += (out.match(/class="tt-tgbt( tt-layered)?"/g) ?? []).length;
      unknown += out.split('tt-tgbt-unknown').length - 1;
      const src = new DOMParser().parseFromString(fs.readFileSync(path.join(dataDir, 'tutorials', `${p}.htm`), 'utf8'), 'text/html');
      src.querySelectorAll('[style*="TGBT"]').forEach((e) => { for (const ch of e.textContent ?? '') codes.add(tgbtByte(ch)); });
    }
    expect(groups).toBe(77); // 77 Hebrew groups from the 184 runs: the runs are really there (positive control)
    expect(codes.size).toBeGreaterThan(60);
    const missing = [...codes].filter((b) => !TGBT.has(b) && !/[\s .,:;!?()'"\-_]/.test(String.fromCharCode(b)));
    expect(missing).toEqual([]);
    expect(unknown).toBe(0);
  });
});
