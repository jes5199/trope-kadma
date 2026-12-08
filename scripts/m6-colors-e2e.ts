// End-to-end check of M6 part 1, "What you see" (docs/OBSERVED.md batch 13, shots/m6 and shots/m523), in Playwright's
// cached headless Chromium, Firefox or WebKit (one browser per run).
// Usage: start a dev server, e.g.
//   nice -19 npx vite --port 5192 --strictPort --host 127.0.0.1 &
//   nice -19 npx tsx scripts/m6-colors-e2e.ts [baseUrl] [--firefox | --webkit] [--shots] [--break=<gate>]
// Checks:
//  A. The panel: opens on pointer-over; the observed defaults; "(not yet)" on the one still stored-only choice; Show details
//     shows the 15-entry table; the three palette buttons set the observed palettes; choices persist across a reload.
//  B. Trope-group colours: every word of Gen 1:1–1:7, Esther 1:1–1:5 and Psalm 150 has the original's background
//     (default palette), and Gen 1:1–1:7 with the ten-colour palette (m523).
//  C. Pausal power: the marks are coloured by layers (no span around a mark): red/orange/green clusters where the shots
//     have them, the positional pashta grey with colours off too; the layers are registered: every cluster of every
//     layer sits where the selectable word's sits (span rects, 0.05px), the coloured pixels are there, and (tt-1wg) the
//     ink is the word's own: with every layer forced black, each layered word of Rishon draws the pixels the word
//     itself draws in black (the pre-tt-1wg 'letters' layer, the word shaped without its coloured marks, did not).
//  D. Selection: all 34 frames of sel-gen1_1-1_3 (selected word 200, phrase 229 with English on, the English span);
//     with English off only the word; with colours on the word darkens to 3/4; the box follows the sung word.
//  E. Underline (Gen 1:5 words 8–11), Show Music score, ketiv/qere (Deut 33:2: red ketiv at 0.6, on the baseline,
//     before the green qere).
// --break=<gate> breaks one thing in the page first (to see that gate go red): groups | pausal | register | ink | copy | underline | phrase | ketiv.
// With --shots, writes docs/evidence/m6-*-<browser>.png, ours beside the original's shot.
// Exits non-zero on any failure.
import { chromium, firefox, webkit, type Browser, type Page } from 'playwright-core';
import { acknowledgeStyleNotices } from './lib/e2e-prefs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { GROUP_COLOURS, GROUP_COLOURS_TEN, SEL_FRAMES } from '../tests/fixtures/m6/observed';
import { COLOR_NAMES, MARK_RGB } from '../src/core/tropes/colors';

function findExe(kind: 'chromium' | 'firefox'): string {
  const root = path.join(os.homedir(), '.cache/ms-playwright');
  const tries = kind === 'firefox' ? [['firefox-1572', 'firefox']] : [['chromium_headless_shell-1243', 'chrome-headless-shell'], ['chromium-1243', 'chrome']];
  for (const [dir, rel] of tries) {
    const base = path.join(root, dir);
    if (!fs.existsSync(base)) continue;
    if (fs.existsSync(path.join(base, rel)) && kind === 'firefox') return path.join(base, rel, 'firefox');
    for (const sub of fs.readdirSync(base)) {
      const exe = path.join(base, sub, rel);
      if (fs.existsSync(exe) && fs.statSync(exe).isFile()) return exe;
    }
  }
  throw new Error(`no cached ${kind} under ${root}`);
}

const args = process.argv.slice(2);
const base = args[0] && !args[0].startsWith('--') ? args[0] : 'http://127.0.0.1:5192';
const kind = args.includes('--firefox') ? 'firefox' : args.includes('--webkit') ? 'webkit' : 'chromium';
const shots = args.includes('--shots');
const breakGate = args.find((a) => a.startsWith('--break='))?.slice(8) ?? null;
const failures: string[] = [];
/** The ink gate (tt-1wg): a layered word's ink, every layer forced black, against the selectable word itself drawn black:
 *  a pixel differs when no pixel of the other within 1px is within INK_DIFF in every channel; a word fails with more
 *  than INK_MAX_PX such pixels. */
const INK_DIFF = 96;
// WebKit places an absolutely positioned layer on 1/64px layout units and the inline word's glyphs on floats: the rect
// gate sees 0.016px, and a lone mark (a darga) can then rasterise at another subpixel phase, up to 12 px of antialiased
// edge on 4 words of Rishon, varying with the scroll position (it was 0 on a re-take); Chromium: 0.
const INK_MAX_PX = Number(process.env.M6_INK_MAX_PX ?? (process.argv.includes('--webkit') ? 16 : 4));
const check = (ok: boolean, what: string, detail: unknown) => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${what}: ${JSON.stringify(detail)?.slice(0, 600)}`);
  if (!ok) failures.push(what);
};
async function section(name: string, f: () => Promise<void>) {
  // M6_ONLY=C (letters): run only those sections
  if (process.env.M6_ONLY && !process.env.M6_ONLY.includes(name[0])) return;
  try { await f(); } catch (e) { check(false, `${name} (threw)`, (e as Error).message.split('\n')[0]); }
}
const B = encodeURIComponent("B'reisheet");
const SHOTS = '$TT_HANDOFF/shots';

/** Sets prefs (over the stored ones) and opens a reading. */
async function open(page: Page, hash: string, prefs: Record<string, unknown> = {}) {
  await page.goto(`${base}/`);
  await page.evaluate((p) => localStorage.setItem('tt.prefs', JSON.stringify({ ...JSON.parse(localStorage.getItem('tt.prefs') ?? '{}'), ...p })), prefs);
  await page.goto(`${base}/${hash}`);
  await page.reload();
  await page.waitForSelector('.hebrew .w', { timeout: 30000 });
  await page.evaluate(() => document.fonts.ready);
  if (breakGate) await breakPage(page);
}
const RESET = { tropeColors: false, pausalColors: false, showEnglish: false, showMusic: true, underlineMelodies: true, groupColors: undefined };

/** --break: one deliberate fault, so the gate it targets is seen to fail. */
async function breakPage(page: Page) {
  await page.addStyleTag({ content: {
    groups: '.w[data-key="0.0"] { background: rgb(255, 255, 112) !important; }',
    pausal: '.w.layered .ink-marks { display: none !important; }',
    register: '.w.layered .ink-letters { transform: translateX(1.5px); }',
    // the ink gate against a layer that is not the full word's shaping (the pre-tt-1wg 'letters' layer did this)
    ink: '.w.layered .ink-marks { transform: translateX(0.04em); }',
    copy: '.w.layered .tx { display: none !important; }',
    underline: '.gap.tip { border-bottom: 0 !important; }',
    phrase: '.w[data-key="1.1"] { background: none !important; }',
    ketiv: '.kt { font-size: 0.5em !important; } .kt .ketiv { font-size: 0.5em !important; }',
  }[breakGate!] ?? '' });
}

const LETTER_OF = (bg: string) => {
  const m = /rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)/.exec(bg);
  if (!m || m[4] === '0') return '-';
  const c = [Number(m[1]), Number(m[2]), Number(m[3])];
  return Object.entries(COLOR_NAMES).find(([, v]) => v.every((x, i) => x === c[i]))?.[0] ?? `?${c.join(',')}`;
};
/** Backgrounds of the words of verse index vi, in word order (data-key `vi.wi`). */
const verseBgs = (page: Page, vi: number) => page.$$eval(`.hebrew .w[data-key^="${vi}."]`, (els) =>
  els.filter((e) => /[\u05D0-\u05EA]/.test(e.textContent ?? '')).map((e) => ({ w: Number((e as HTMLElement).dataset.key!.split('.')[1]), bg: getComputedStyle(e).backgroundColor }))
    .sort((a, b) => a.w - b.w).map((x) => x.bg));

async function groupsGate(page: Page, rows: { ref: string; colours: string }[], letters: Record<string, string>, label: string) {
  const bad: string[] = [];
  for (const [i, r] of rows.entries()) {
    const got = (await verseBgs(page, i)).map((bg) => letters[LETTER_OF(bg)] ?? LETTER_OF(bg)).join('').slice(0, r.colours.length);
    if (got !== r.colours) bad.push(`${r.ref} want ${r.colours} got ${got}`);
  }
  check(bad.length === 0, `${label}: every word has the original's group colour`, bad.length ? bad : rows.length);
}
const V5 = { Aqua: 'A', Fuchsia: 'F', Yellow: 'Y', Blue: 'B', White: 'W', Gray: 'G' };
const TEN = { Red: 'R', LightBlue: 'L', Yellow: 'Y', Orange: 'O', Green: 'G', Aqua: 'A', White: 'W', Fuchsia: 'F', Pink: 'P', Salmon: 'S' };

/** Pixels of one colour (exact, ±tol) in an element's screenshot. */
async function countPixels(page: Page, sel: string, rgb: readonly number[], tol = 24): Promise<number> {
  const png = await page.locator(sel).first().screenshot();
  return page.evaluate(async ({ b64, rgb, tol }) => {
    const img = new Image();
    img.src = `data:image/png;base64,${b64}`;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.width; c.height = img.height;
    const g = c.getContext('2d')!;
    g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - rgb[0]) <= tol && Math.abs(d[i + 1] - rgb[1]) <= tol && Math.abs(d[i + 2] - rgb[2]) <= tol) n++;
    return n;
  }, { b64: png.toString('base64'), rgb, tol });
}

/** Side-by-side: our screenshot beside the original's shot, one PNG. */
async function sideBySide(browser: Browser, ours: Buffer, original: string, out: string) {
  const p = await browser.newPage({ viewport: { width: 3220, height: 1220 } });
  const o = fs.readFileSync(original).toString('base64');
  await p.setContent(`<body style="margin:0;display:flex;gap:20px;background:#888"><div><div style="font:20px sans-serif;color:#fff">ours (${kind})</div><img src="data:image/png;base64,${ours.toString('base64')}"></div><div><div style="font:20px sans-serif;color:#fff">original: ${path.basename(original)}</div><img src="data:image/png;base64,${o}"></div></body>`);
  await p.waitForTimeout(200);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  await p.screenshot({ path: out, fullPage: true });
  await p.close();
  console.log(`wrote ${out}`);
}

async function main() {
  // WebKit (Linux WPE, not Safari): M6_WEBKIT_EXE is a pw_run.sh whose MiniBrowser wrapper finds the extracted system
  // libraries (see scripts/fonttest-shots.ts); set PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS=1 with it.
  const browser = acknowledgeStyleNotices(kind === 'webkit' ? await webkit.launch(process.env.M6_WEBKIT_EXE ? { executablePath: process.env.M6_WEBKIT_EXE } : {})
    : await (kind === 'firefox' ? firefox : chromium).launch({ executablePath: findExe(kind) }));
  const page = await browser.newPage({ viewport: { width: 1600, height: 1200 } });
  page.on('pageerror', (e) => check(false, 'page error', e.message));
  // tsx (esbuild keepNames) wraps named functions inside page.evaluate callbacks in __name(): give the page one.
  await page.addInitScript('globalThis.__name = (f) => f;');
  console.log(`browser: ${kind} ${browser.version()}${breakGate ? `, BROKEN: ${breakGate}` : ''}`);

  // ---- A. the panel
  await section('A panel', async () => {
    await open(page, `#${B}/0/KOHEN`, RESET);
    await page.hover('.toolbar button:has-text("What you see")');
    await page.waitForSelector('.see-panel', { timeout: 5000 });
    const st = await page.evaluate(() => {
      const c = (n: string) => (document.querySelector(`.see-panel input[name="${n}"]`) as HTMLInputElement | null)?.checked;
      const v = (n: string) => (document.querySelector(`.see-panel input[name="${n}"]`) as HTMLInputElement | null)?.value;
      return { english: c('showEnglish'), music: c('showMusic'), colors: c('tropeColors'), pausal: c('pausalColors'), underline: c('underlineMelodies'),
        preserve: c('lineBreaks'), font: (document.querySelector('.see-panel input[name="hebrewFont"]:checked') as HTMLInputElement)?.value,
        heb: v('hebrewSize'), xlat: v('xlatSize'), notYet: document.querySelectorAll('.see-panel .see-notyet').length };
    });
    check(st.english === false && st.music === true && st.colors === false && st.pausal === false && st.underline === true && st.preserve === true
      && st.font === 'tropes' && st.heb === '30' && st.xlat === '15', 'the observed defaults', st);
    check(st.notYet === 0, 'no stored-only choice is left (vowels under stems of Dalet and Resh is drawn: tt-0id)', st.notYet);
    await page.click('.see-details');
    const n = await page.locator('.see-table select').count();
    check(n === 15, 'Show details shows the 15-entry colour table', n);
    await page.click('.see-palettes button:has-text("Use ten default colors")');
    const sp = await page.$eval('select[name="color-SOF_PASUK"]', (s) => [(s as HTMLSelectElement).value, getComputedStyle(s).backgroundColor]);
    check(sp[0] === 'Red' && sp[1] === 'rgb(255, 128, 128)', '"Use ten default colors": Sof Pasuk Red 255,128,128', sp);
    await page.click('.see-panel input[name="tropeColors"]');
    await page.reload();
    await page.waitForSelector('.hebrew .w');
    const kept = await page.evaluate(() => JSON.parse(localStorage.getItem('tt.prefs') ?? '{}'));
    check(kept.tropeColors === true && kept.groupColors?.SOF_PASUK === 'Red' && kept.groupColors?.TEVIR === 'Green', 'choices persist across a reload', { c: kept.tropeColors, g: kept.groupColors });
    await page.hover('.toolbar button:has-text("What you see")');
    await page.waitForSelector('.see-panel');
    await page.click('.see-details');
    await page.click('.see-palettes button:has-text("Use five default colors")');
    const five = await page.evaluate(() => JSON.parse(localStorage.getItem('tt.prefs') ?? '{}').groupColors);
    check(five.SOF_PASUK === 'Red' && five.REVIA === 'Orange' && five.TEVIR === 'White' && five.END_OF_BOOK === 'Salmon', '"Use five default colors"', five);
    await page.click('.see-palettes button:has-text("Use Version 5 color defaults")');
    const v5 = await page.evaluate(() => JSON.parse(localStorage.getItem('tt.prefs') ?? '{}').groupColors);
    check(v5.SOF_PASUK === 'Aqua' && v5.ETNACHTA === 'Fuchsia' && v5.END_OF_BOOK === 'Gray' && v5.TEVIR === 'White', '"Use Version 5 color defaults"', v5);
    if (shots) {
      const png = await page.screenshot({ clip: { x: 0, y: 0, width: 1600, height: 560 } });
      await sideBySide(browser, png, `${SHOTS}/m6/m6-customize-colors.png`, `docs/evidence/m6-panel-${kind}.png`);
    }
    await page.mouse.move(800, 1000);
  });

  // ---- B. trope groups
  await section('B groups', async () => {
    await open(page, `#${B}/0/KOHEN`, { ...RESET, tropeColors: true });
    await groupsGate(page, GROUP_COLOURS.gen, V5, 'Gen 1:1–1:7');
    if (shots) await sideBySide(browser, await page.screenshot(), `${SHOTS}/m6/m6-gen-a-highlight-groups-a.png`, `docs/evidence/m6-groups-gen-${kind}.png`);
    await open(page, '#Megillat%20Esther/0/R1', { ...RESET, tropeColors: true });
    await groupsGate(page, GROUP_COLOURS.est, V5, 'Esther 1:1–1:5');
    await open(page, '#Tehillim%20by%20Chapter/149/R1', { ...RESET, tropeColors: true });
    await groupsGate(page, GROUP_COLOURS.psa, V5, 'Psalm 150 (last group End of Aliyah)');
    if (shots) await sideBySide(browser, await page.screenshot(), `${SHOTS}/m6/m6-ps150-a-highlight-groups-b.png`, `docs/evidence/m6-groups-ps150-${kind}.png`);
    await open(page, `#${B}/0/KOHEN`, { ...RESET, tropeColors: true, groupColors: {
      SOF_PASUK: 'Red', ETNACHTA: 'LightBlue', ZAKEF_KATON: 'Yellow', REVIA: 'Orange', TEVIR: 'Green', SEGOL: 'Aqua', GERESH: 'Fuchsia',
      GERSHAYIM: 'Fuchsia', TELISHA_GEDOLA: 'Pink', ZAKEF_GADOL: 'Orange', PAZER: 'Pink', SHALSHELET: 'White', KARNEI_FARAH: 'White',
      END_OF_ALIYAH: 'Salmon', END_OF_BOOK: 'Salmon' } });
    await groupsGate(page, GROUP_COLOURS_TEN, TEN, 'Gen 1:1–1:7, ten-colour palette (m523)');
    await page.click('.hebrew .w[data-key="0.0"]');
    const sel = await page.$eval('.hebrew .w[data-key="0.0"]', (e) => getComputedStyle(e).backgroundColor);
    check(sel === 'rgb(95, 134, 191)', 'the selected word is its group colour × 3/4 (m523: 95,134,191)', sel);
    if (shots) await sideBySide(browser, await page.screenshot(), `${SHOTS}/m523/m523-gen-highlight-ten-palette-a.png`, `docs/evidence/m6-groups-ten-${kind}.png`);
  });

  // ---- C. pausal power, by layers
  const pausalGate = async (label: string) => {
    const want: [string, string][] = [['0.6', 'red'], ['0.0', 'orange'], ['0.1', 'green'], ['0.2', 'red'], ['1.2', 'grey'], ['1.2', 'orange'], ['3.1', 'orange']];
    const got = await page.evaluate(({ w, rgbs }) => w.map(([k, c]) => {
      const el = document.querySelector(`.hebrew .w[data-key="${k}"]`);
      const tx = el?.querySelector('.tx');
      const inks = [...(el?.querySelectorAll('.ink') ?? [])];
      // a cluster drawn in the colour, in a layer that is drawn
      const layer = inks.some((i) => getComputedStyle(i).display !== 'none' && [...i.children].some((s) => (s as HTMLElement).style.color === rgbs[c]));
      return { k, c, layer, hidden: inks.every((i) => i.getAttribute('aria-hidden') === 'true'),
        // the selectable word is the COMPLETE word (its marks included), drawn transparent; every ink layer is that word too
        whole: !!inks.length && inks.every((i) => i.textContent === tx?.textContent), clear: tx ? getComputedStyle(tx).color === 'rgba(0, 0, 0, 0)' : false };
    }), { w: want, rgbs: Object.fromEntries(Object.entries(MARK_RGB).map(([k, v]) => [k, `rgb(${v.join(', ')})`])) });
    const bad = got.filter((g) => !g.layer || !g.hidden || !g.whole || !g.clear);
    check(bad.length === 0, `${label}: coloured marks are drawn by aria-hidden layers, each the whole word; the selectable word is whole and transparent`, bad.length ? bad : got.length);
    const px: Record<string, number> = {};
    for (const [k, c] of [['0.6', 'red'], ['0.0', 'orange'], ['0.1', 'green'], ['1.2', 'grey']] as const) {
      px[`${k}:${c}`] = await countPixels(page, `.hebrew .w[data-key="${k}"]`, MARK_RGB[c], 30);
    }
    check(Object.values(px).every((n) => n >= 6), `${label}: the mark colours are drawn (pixels of each colour in the word)`, px);
  };
  /** The layered words of Rishon (Gen 1:1–2:3) only, as measured (the continuous reading, tt-8hr, draws the whole parasha). */
  const RISHON = `() => {
    const end = document.querySelector('.hebrew [data-tab-start="LEVI"]');
    return [...document.querySelectorAll('.hebrew .w.layered')].filter((w) => !end || !!(w.compareDocumentPosition(end) & Node.DOCUMENT_POSITION_FOLLOWING));
  }`;
  /** The ink gate (tt-1wg): screen by screen through Rishon, each layered word's ink with every layer forced black
   *  against the selectable word itself drawn black (its layers hidden). Registered layers give the same pixels. */
  const inkGate = async () => {
    const MONO = '.hebrew .w.layered .ink, .hebrew .w.layered .ink span:not([style*="transparent"]) { color: #000 !important; }';
    const FLAT = '.hebrew .w.layered .ink { display: none !important; } .hebrew .w.layered .tx, .hebrew .w.layered .tx * { color: #000 !important; }';
    await page.mouse.move(2, 1190);
    await page.evaluate(`window.__rishonLayered = ${RISHON}`);
    const scroller = await page.evaluateHandle(() => document.querySelector('.hebrew')!.closest('.page') as HTMLElement);
    await scroller.evaluate((s) => { s.scrollTop = 0; });
    const frames = () => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    const out = { words: 0, screens: 0, worst: 0, bad: [] as string[] };
    for (let guard = 0; guard < 40; guard++) {
      await frames();
      const view = await scroller.evaluate((s) => { const r = s.getBoundingClientRect(); return { x: r.left, y: r.top, width: r.width, height: r.height }; });
      const words = await page.evaluate((v) => (window as unknown as { __rishonLayered(): Element[] }).__rishonLayered().map((w) => {
        const r = w.getBoundingClientRect();
        return { key: (w as HTMLElement).dataset.key!, x: r.left - v.x, y: r.top - v.y, w: r.width, h: r.height };
      }).filter((r) => r.y >= 0 && r.y + r.h <= v.height && r.w > 0), view);
      if (words.length) {
        const shot = async (css: string) => {
          const tag = await page.addStyleTag({ content: css });
          await frames();
          const png = await page.screenshot({ clip: view });
          await tag.evaluate((t) => (t as Element).remove());
          return png.toString('base64');
        };
        const a = await shot(MONO), b = await shot(FLAT);
        const diffs = await page.evaluate(async ({ a, b, words, lim }) => {
          const px = async (s: string) => {
            const img = new Image(); img.src = `data:image/png;base64,${s}`; await img.decode();
            const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
            const g = c.getContext('2d')!; g.drawImage(img, 0, 0);
            return { d: g.getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height };
          };
          const A = await px(a), B = await px(b), s = devicePixelRatio;
          return words.map((r) => {
            let n = 0;
            const x0 = Math.max(0, Math.floor(r.x * s)), y0 = Math.max(0, Math.floor(r.y * s));
            const x1 = Math.min(A.w, Math.ceil((r.x + r.w) * s)), y1 = Math.min(A.h, Math.ceil((r.y + r.h) * s));
            // a pixel differs when no pixel of the other image within 1px matches it (within lim): WebKit draws a mark
            // alone in its layer at another subpixel phase than in the whole word (an antialiased edge, under 1px),
            // which is no misregistration; a glyph 2px or more off still differs (and the rect gate holds clusters to 0.05px)
            const d = (P: typeof A, Q: typeof A, i: number, j: number) =>
              Math.max(Math.abs(P.d[i] - Q.d[j]), Math.abs(P.d[i + 1] - Q.d[j + 1]), Math.abs(P.d[i + 2] - Q.d[j + 2]));
            const near = (P: typeof A, Q: typeof A, x: number, y: number) => {
              for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
                const xx = x + dx, yy = y + dy;
                if (xx >= 0 && yy >= 0 && xx < A.w && yy < A.h && d(P, Q, 4 * (y * A.w + x), 4 * (yy * A.w + xx)) <= lim) return true;
              }
              return false;
            };
            for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (!near(A, B, x, y) || !near(B, A, x, y)) n++;
            return [r.key, n] as const;
          });
        }, { a, b, words, lim: INK_DIFF });
        out.screens++;
        for (const [key, n] of diffs) {
          out.words++;
          out.worst = Math.max(out.worst, n);
          if (n > INK_MAX_PX) out.bad.push(`${key}:${n}`);
        }
      }
      const more = await scroller.evaluate((s) => {
        const end = document.querySelector('.hebrew [data-tab-start="LEVI"]');
        if (end && end.getBoundingClientRect().top < s.getBoundingClientRect().bottom) return false;
        const before = s.scrollTop; s.scrollTop += Math.floor(s.clientHeight * 0.8); return s.scrollTop > before;
      });
      if (!more) break;
    }
    return out;
  };
  await section('C pausal', async () => {
    await open(page, `#${B}/0/KOHEN`, { ...RESET, pausalColors: true });
    await pausalGate('pausal on');
    // registration: every cluster (one segment span) an ink layer draws sits where the same cluster of the selectable
    // word is, in every layer (tt-1wg: each layer is the full word, in an ink font with Ezra SIL's shaping)
    const reg = await page.evaluate((rishon) => {
      const rect = (e: Element) => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.width]; };
      const o = { layers: 0, words: 0, worst: 0, bad: [] as string[] };
      for (const w of (new Function(`return (${rishon})()`)() as Element[])) {
        o.words++;
        const top = [...w.querySelector('.tx')!.children].map(rect);
        for (const ink of w.querySelectorAll('.ink')) {
          o.layers++;
          [...ink.children].forEach((sp, i) => {
            if (getComputedStyle(sp).color === 'rgba(0, 0, 0, 0)') return;
            const r = rect(sp), d = Math.max(...r.map((x, j) => Math.abs(x - top[i][j])));
            o.worst = Math.max(o.worst, d);
            if (d > 0.05) o.bad.push((w as HTMLElement).dataset.key!);
          });
        }
      }
      o.bad = [...new Set(o.bad)];
      return o;
    }, RISHON);
    const textPx = await page.$eval('.hebrew', (e) => parseFloat(getComputedStyle(e).fontSize));
    check(reg.layers > 200 && reg.bad.length === 0, `every ink layer is registered with the selectable word (cluster rects within 0.05px; text ${textPx}px)`, reg);
    const ink = await inkGate();
    check(ink.words >= reg.words && ink.words > 200 && ink.bad.length === 0,
      `the ink is where the word's own glyphs are: each layered word of Rishon, its layers in black against the word in black, at most ${INK_MAX_PX} px differ by > ${INK_DIFF} (text ${textPx}px)`, ink);
    // copying the text (and so find-in-page and screen readers) gets every accent, in every mode
    const accents = async (prefs: Record<string, unknown>) => {
      await open(page, `#${B}/0/KOHEN`, { ...RESET, ...prefs });
      return page.evaluate(() => {
        const sel = getSelection()!;
        const r = document.createRange(); r.selectNodeContents(document.querySelector('.hebrew')!);
        sel.removeAllRanges(); sel.addRange(r);
        const t = sel.toString(); sel.removeAllRanges();
        return { accents: (t.match(/[\u0591-\u05AF]/g) ?? []).length, pashta: (t.match(/\u0599/g) ?? []).length, words: t.split(/\s+/).filter(Boolean).length };
      });
    };
    const cp = { off: await accents({}), pausal: await accents({ pausalColors: true }), both: await accents({ pausalColors: true, tropeColors: true }) };
    check(cp.off.accents > 300 && cp.pausal.accents === cp.off.accents && cp.both.accents === cp.off.accents && cp.pausal.words === cp.off.words,
      'a copy of Gen 1:1–2:3 has every accent once, with colours off and on', cp);
    await open(page, `#${B}/0/KOHEN`, { ...RESET, pausalColors: true });
    if (shots) await sideBySide(browser, await page.screenshot(), `${SHOTS}/m6/m6-gen-b-pausal-a.png`, `docs/evidence/m6-pausal-${kind}.png`);
    await open(page, `#${B}/0/KOHEN`, RESET);
    const off = await page.evaluate(() => ({
      grey: [...document.querySelectorAll('.hebrew .w[data-key="1.2"] .ink > span')].some((s) => (s as HTMLElement).style.color === 'rgb(133, 133, 133)'),
      others: [...document.querySelectorAll('.hebrew .ink-marks > span')].filter((s) => !['', 'rgb(133, 133, 133)'].includes((s as HTMLElement).style.color)).length,
    }));
    check(off.grey && off.others === 0, 'colours off: only the positional pashta is grey (a layer), no other mark coloured', off);
  });

  // ---- D. selection
  await section('D selection', async () => {
    await open(page, `#${B}/0/KOHEN`, { ...RESET, showEnglish: true });
    const bad: unknown[] = [];
    for (const f of SEL_FRAMES) {
      const vi = f.verse - 1;
      await page.click(`.hebrew .w[data-key="${vi}.${f.word}"]`);
      const st = await page.evaluate(({ vi }) => ({
        bgs: [...document.querySelectorAll(`.hebrew .w[data-key^="${vi}."]`)].map((e) => [Number((e as HTMLElement).dataset.key!.split('.')[1]), getComputedStyle(e).backgroundColor] as const),
        en: document.querySelector('.en-row .en-ph.cur')?.textContent?.replace(/^\(\d+\)\d+:\s*|^\d+:\s*/, '').trim(),
        enBg: document.querySelector('.en-row .en-ph.cur') ? getComputedStyle(document.querySelector('.en-row .en-ph.cur')!).backgroundColor : null,
      }), { vi });
      for (const [w, bg] of st.bgs) {
        const want = w === f.word ? 'rgb(200, 200, 200)' : f.phrase.includes(w) ? 'rgb(229, 229, 229)' : 'rgba(0, 0, 0, 0)';
        if (bg !== want) bad.push({ frame: `${f.verse}.${f.word}`, w, bg, want });
      }
      if (st.en !== f.english || st.enBg !== 'rgb(200, 200, 200)') bad.push({ frame: `${f.verse}.${f.word}`, en: st.en, want: f.english, enBg: st.enBg });
    }
    check(bad.length === 0, `all ${SEL_FRAMES.length} frames: word 200, phrase 229, English span`, bad.slice(0, 6));
    if (shots) {
      await page.click('.hebrew .w[data-key="1.2"]');
      await sideBySide(browser, await page.screenshot(), `${SHOTS}/m6/m6-english-select-tohu.png`, `docs/evidence/m6-english-${kind}.png`);
    }
    await open(page, `#${B}/0/KOHEN`, RESET);
    await page.click('.hebrew .w[data-key="1.2"]');
    const alone = await page.evaluate(() => ['1.1', '1.2'].map((k) => getComputedStyle(document.querySelector(`.hebrew .w[data-key="${k}"]`)!).backgroundColor));
    check(alone[1] === 'rgb(200, 200, 200)' && alone[0] === 'rgba(0, 0, 0, 0)' && !(await page.$('.en-row')), 'English off: no English pane, only the word boxed', alone);
    await open(page, `#${B}/0/KOHEN`, { ...RESET, tropeColors: true, showEnglish: true });
    await page.click('.hebrew .w[data-key="0.0"]');
    const dark = await page.evaluate(() => ['0.0', '0.1', '0.3'].map((k) => getComputedStyle(document.querySelector(`.hebrew .w[data-key="${k}"]`)!).backgroundColor));
    check(dark[0] === 'rgb(191, 108, 191)' && dark[1] === 'rgb(255, 144, 255)' && dark[2] === 'rgb(112, 255, 255)', 'colours on: only the word changes, to its colour × 3/4', dark);
    // the box follows the sung word (the dev hook drives it, no audio): colours off, English on
    await open(page, `#${B}/0/KOHEN`, { ...RESET, showEnglish: true });
    await page.click('.hebrew .w[data-key="0.0"]');
    await page.mouse.move(5, 1100);
    await page.evaluate(() => (window as unknown as { __tt: { setSung(k: string | null): void } }).__tt.setSung('KOHEN#1.8'));
    await page.waitForSelector('.hebrew .w.sung');
    const follow = await page.evaluate(() => ({
      sung: getComputedStyle(document.querySelector('.hebrew .w[data-key="1.8"]')!).backgroundColor,
      phrase: getComputedStyle(document.querySelector('.hebrew .w[data-key="1.7"]')!).backgroundColor,
      selected: getComputedStyle(document.querySelector('.hebrew .w[data-key="0.0"]')!).backgroundColor,
      en: document.querySelector('.en-row .en-ph.cur')?.textContent?.trim(),
    }));
    await page.evaluate(() => (window as unknown as { __tt: { setSung(k: string | null): void } }).__tt.setSung(null));
    check(follow.sung === 'rgb(200, 200, 200)' && follow.phrase === 'rgb(229, 229, 229)' && follow.selected === 'rgba(0, 0, 0, 0)' && follow.en === "God's Spirit",
      'the box follows the sung word during playback (Gen 1:2 רוח אלהים)', follow);
  });

  // ---- E. underline, music, ketiv
  await section('E underline/music/ketiv', async () => {
    await open(page, `#${B}/0/KOHEN`, RESET);
    const tip = await page.evaluate(() => ({
      cells: [...document.querySelectorAll('.cell.tip')].map((c) => ({ key: (c.querySelector('.w') as HTMLElement).dataset.key, title: c.getAttribute('title'),
        border: getComputedStyle(c).borderBottomStyle })),
      gaps: [...document.querySelectorAll('.gap.tip')].filter((g) => getComputedStyle(g).borderBottomStyle === 'solid' && (g.previousElementSibling as HTMLElement)?.querySelector('[data-key^="4."]')).length,
    }));
    const v5 = tip.cells.filter((t) => t.key?.startsWith('4.'));
    // 1:5 wraps after ויהי־ערב as in the original (m6-gen-0-default-b): two gaps underlined on the next line
    check(v5.map((t) => t.key).join() === '4.7,4.8,4.9,4.10' && v5.every((t) => /Simchat Torah/.test(t.title ?? '') && t.border === 'solid') && tip.gaps === 2,
      'Gen 1:5 words 8–11 are underlined, and the gaps between them', { v5, gaps: tip.gaps });
    if (shots) await sideBySide(browser, await page.screenshot(), `${SHOTS}/m6/m6-gen-0-default-a.png`, `docs/evidence/m6-default-${kind}.png`);
    await open(page, `#${B}/0/KOHEN`, { ...RESET, underlineMelodies: false, showMusic: false });
    const off = await page.evaluate(() => ({ tips: document.querySelectorAll('.cell.tip, .gap.tip').length, staff: document.querySelectorAll('.staff-pane').length }));
    check(off.tips === 0 && off.staff === 0, 'underline off: none; Show Music score off: no staff pane', off);
    // Masei Sheini (Num 33:11–49): Binder style, 28 underlined passages, Preserve formatting off and on: the text keeps
    // inside its column and every verse 33:17–36 is drawn
    for (const lineBreaks of [false, true]) {
      await open(page, '#Masei/0/LEVI', { ...RESET, lineBreaks, styles: { Torah: 'Ashkenazic - Binder' } });
      await page.waitForSelector('.cell.tip', { timeout: 30000 });
      const m = await page.evaluate(() => {
        const col = document.querySelector('.hebrew')!.getBoundingClientRect();
        const ws = [...document.querySelectorAll('.hebrew .w')] as HTMLElement[];
        const out = ws.filter((w) => { const r = w.getBoundingClientRect(); return r.left < col.left - 1 || r.right > col.right + 1; }).map((w) => w.dataset.key);
        const widest = Math.max(...[...document.querySelectorAll('.hebrew .line > *')].map((e) => e.getBoundingClientRect().width));
        // Sheini's own verse numbers: from its start to the next tab's (the continuous reading draws every tab, tt-8hr)
        const from = document.querySelector('.hebrew [data-tab-start="LEVI"]')!;
        const to = [...document.querySelectorAll('.hebrew [data-tab-start]')].find((e) => e !== from && !!(from.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING));
        const inTab = (e: Element) => (e === from || !!(from.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING) || from.contains(e))
          && (!to || !!(e.compareDocumentPosition(to) & Node.DOCUMENT_POSITION_FOLLOWING));
        const vns = [...document.querySelectorAll('.hebrew .vn')].filter(inTab).map((v) => v.textContent);
        return { col: Math.round(col.width), widest: Math.round(widest), outside: out.slice(0, 5), nOutside: out.length, tips: document.querySelectorAll('.cell.tip').length, vns: vns.slice(0, 3), n: vns.length };
      });
      check(m.nOutside === 0 && m.widest <= m.col && m.tips > 50 && /^(33:)?11$/.test(m.vns[0] ?? '') && m.n === 39, // the run-on labels a tab's first verse '11' (b4/1c: ':20'), alone '33:11'
        `Masei Sheini (Num 33:11–49), Binder, Preserve formatting ${lineBreaks ? 'on' : 'off'}: underlined, every word inside the column`, m);
    }
    await open(page, `#${encodeURIComponent('Simchat Torah')}/0/KOHEN`, RESET);
    const kt = await page.evaluate(() => {
      const k = document.querySelector('.hebrew .kt');
      if (!k) return null;
      const heb = parseFloat(getComputedStyle(document.querySelector('.hebrew')!).fontSize);
      const inner = k.querySelector('.ketiv');
      const w = k.nextElementSibling as HTMLElement | null;
      const qere = w?.querySelector('.qere');
      return { ratio: parseFloat(getComputedStyle(k).fontSize) / heb, inner: inner ? parseFloat(getComputedStyle(inner).fontSize) / heb : null,
        colour: getComputedStyle(inner ?? k).color, valign: getComputedStyle(k).verticalAlign, beforeQere: !!w?.classList.contains('w'),
        right: w ? k.getBoundingClientRect().left >= w.getBoundingClientRect().right - 1 : false, qere: qere ? getComputedStyle(qere).color : null };
    });
    // half the text since the display sweep (4bb4d04, tt-6nl); 0.6 before
    check(!!kt && Math.abs(kt.ratio - 0.5) < 0.02 && (kt.inner === null || Math.abs(kt.inner - 0.5) < 0.02) && kt.colour === 'rgb(238, 11, 22)'
      && kt.valign === 'baseline' && kt.beforeQere && kt.right && kt.qere === 'rgb(0, 118, 0)',
      'Deut 33:2 ketiv: red, half the text (once), on the baseline, right of the green qere', kt);
    if (shots) {
      await page.locator('.hebrew .kt').first().scrollIntoViewIfNeeded();
      await sideBySide(browser, await page.screenshot(), `${SHOTS}/m16/m16-c-simchat-torah-open.png`, `docs/evidence/m6-ketiv-${kind}.png`);
    }
  });

  await browser.close();
  console.log(failures.length ? `\n${failures.length} FAILED:\n  ${failures.join('\n  ')}` : '\nall M6 checks passed');
  process.exit(failures.length ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(2); });
