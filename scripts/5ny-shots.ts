// Side-by-sides and the E2E check for beads tt-5ny (the English pane in the flow layouts) and tt-c9c (the phrase
// box and English span), docs/OBSERVED.md "tt-5ny / tt-c9c": ours beside the reference's shots (shots/5ny, shots/c9c),
// written to docs/evidence/5ny-*.png and c9c-*.png; checks print PASS/FAIL and the exit code is the verdict.
// Usage: start a dev server (nice -19 npx vite --port 5196 --strictPort --host 127.0.0.1), then
//   nice -19 npx tsx scripts/5ny-shots.ts [baseUrl]
import { chromium, type Browser, type Page } from 'playwright-core';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

function findExe(): string {
  const root = path.join(os.homedir(), '.cache/ms-playwright');
  for (const [dir, rel] of [['chromium_headless_shell-1243', 'chrome-headless-shell'], ['chromium-1243', 'chrome']]) {
    const b = path.join(root, dir);
    if (!fs.existsSync(b)) continue;
    for (const sub of fs.readdirSync(b)) {
      const exe = path.join(b, sub, rel);
      if (fs.existsSync(exe) && fs.statSync(exe).isFile()) return exe;
    }
  }
  throw new Error(`no cached chromium under ${root}`);
}

const base = process.argv[2] ?? 'http://127.0.0.1:5196';
const S5 = '$TT_HANDOFF/shots/5ny', SC = '$TT_HANDOFF/shots/c9c';
const RESET = { tropeColors: false, pausalColors: false, stamColors: false, showEnglish: true, showMusic: true, underlineMelodies: true,
  hebrewFont: 'tropes', stackGroups: false, hebrewLeft: false, lineBreaks: true, hebrewSize: 30, xlatSize: 15, musicSpaces: 1,
  hebrewUnderMusic: false, tropesOnTranslit: false, noAutoPopup: true, groupColors: undefined };
const failures: string[] = [];
const check = (ok: boolean, what: string, detail?: unknown) => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${what}${detail === undefined ? '' : ` ${JSON.stringify(detail)}`}`);
  if (!ok) failures.push(what);
};

async function open(page: Page, hash: string, prefs: Record<string, unknown> = {}) {
  await page.goto(`${base}/`);
  await page.evaluate((p) => localStorage.setItem('tt.prefs', JSON.stringify({ ...JSON.parse(localStorage.getItem('tt.prefs') ?? '{}'), ...p })), { ...RESET, ...prefs });
  await page.goto(`${base}/${hash}`);
  await page.reload();
  await page.waitForSelector('.hebrew .w', { timeout: 30000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
}
const bare = (s: string) => s.replace(/[^א-ת]/g, '');
/** Clicks the first word of the view whose letters are `word`, in verse `vi` (index in the view). */
async function clickWord(page: Page, vi: number, word: string) {
  const key = await page.evaluate(([vi, word]) => {
    for (const w of document.querySelectorAll<HTMLElement>('.hebrew .w[data-key]')) {
      const [v] = (w.dataset.key ?? '').split('.').map(Number);
      if (v === vi && ((w.querySelector('.tx') ?? w).textContent ?? '').replace(/[^א-ת]/g, '') === word) return w.dataset.key;
    }
    return null;
  }, [vi, bare(word)] as const);
  if (!key) throw new Error(`no word ${word} in verse ${vi}`);
  await page.click(`.hebrew .w[data-key="${key}"]`);
  await page.waitForTimeout(250);
}

async function sideBySide(browser: Browser, ours: Buffer, original: string, out: string) {
  const p = await browser.newPage({ viewport: { width: 3220, height: 1220 } });
  const o = fs.readFileSync(original).toString('base64');
  await p.setContent(`<body style="margin:0;display:flex;gap:20px;background:#888;align-items:flex-start"><div><div style="font:20px sans-serif;color:#fff">ours (chromium)</div><img src="data:image/png;base64,${ours.toString('base64')}"></div><div><div style="font:20px sans-serif;color:#fff">original: ${path.basename(original)}</div><img src="data:image/png;base64,${o}"></div></body>`);
  await p.waitForTimeout(200);
  await p.screenshot({ path: out, fullPage: true });
  await p.close();
  console.log(`wrote ${out}`);
}

/** The flow English: each paragraph's top against the top of its Hebrew line (the line of its first phrase's first
 *  word), and the paragraphs' order; also what is grey in both panes. */
const flowFacts = (page: Page) => page.evaluate(() => {
  const col = document.querySelector('.english.en-flow');
  const paras = [...document.querySelectorAll<HTMLElement>('.english.en-flow > .en-para')];
  const heb = document.querySelector('.hebrew')!;
  const words = [...heb.querySelectorAll<HTMLElement>('.w[data-key]')];
  const off: number[] = [];
  for (const p of paras) {
    const ph = p.querySelector<HTMLElement>('.en-ph')?.dataset.ph;
    if (!ph) continue;
    const top = Number(p.dataset.top);
    // the paragraph's target is its line top; it may sit lower only if the one before runs over (then it touches it)
    const prev = p.previousElementSibling?.getBoundingClientRect().bottom ?? -1e9;
    const pt = p.getBoundingClientRect().top - col!.getBoundingClientRect().top;
    const want = Math.max(top, prev - col!.getBoundingClientRect().top);
    off.push(Math.round(pt - want));
  }
  const grey = (sel: string) => [...document.querySelectorAll<HTMLElement>(sel)].map((e) => (e.querySelector('.tx') ?? e).textContent!.replace(/[^א-תA-Za-z0-9 ,.;:!?'"()-]/g, '').trim());
  return {
    flow: !!col, lined: !!document.querySelector('.hebrew.en .en-row'), paras: paras.length, maxOff: Math.max(0, ...off.map(Math.abs)),
    first: paras.slice(0, 3).map((p) => p.textContent), cur: grey('.en-ph.cur'),
    hebGrey: words.filter((w) => /229, 229, 229|200, 200, 200/.test(w.style.background)).map((w) => (w.querySelector('.tx') ?? w).textContent!.replace(/[^א-ת־]/g, '')),
    enLeft: col ? col.getBoundingClientRect().right <= heb.getBoundingClientRect().left + 1 : null,
    measures: (window as unknown as { __enFlowMeasures?: number }).__enFlowMeasures ?? 0,
  };
});

async function main() {
  const browser = await chromium.launch({ executablePath: findExe() });
  const page = await browser.newPage({ viewport: { width: 1600, height: 1200 } });
  await page.addInitScript(() => { (globalThis as unknown as { __name: (f: unknown) => unknown }).__name = (f) => f; });
  const errors: string[] = [];
  page.on('pageerror', (e) => { errors.push(e.message); console.log('PAGEERROR', e.message); });
  const shot = async (orig: string, name: string) => sideBySide(browser, await page.screenshot(), orig, `docs/evidence/${name}.png`);
  try {
    // ---- tt-5ny: the three flow layouts, before and after a click
    await open(page, '#Noach/10/R1');
    let f = await flowFacts(page);
    check(f.flow && !f.lined && f.enLeft === true, 'Noach haftarah: the English is a left column (flow)', f);
    check(f.maxOff <= 1, 'Noach haftarah: each paragraph level with its Hebrew line', { maxOff: f.maxOff, paras: f.paras });
    check(/^\(54\)1: Sing, barren, you who didn't bear; break forth into singing/.test(f.first[0] ?? ''), 'Noach: the first paragraph is 54:1 (line 1 phrases)', f.first);
    await shot(path.join(S5, 'a1-noach-haftarah-english.png'), '5ny-a1-noach-haftarah');
    await clickWord(page, 0, 'רני');
    f = await flowFacts(page);
    check(f.cur.join(' ') === "(54)1: Sing, barren, you who didn't bear;" && f.hebGrey.join(' ') === 'רני עקרה לא ילדה', 'Noach: a click greys רני עקרה לא ילדה and "Sing, barren, you who didn\'t bear;"', f);
    const m0 = f.measures;
    await clickWord(page, 0, 'פצחי');
    check((await flowFacts(page)).measures === m0, 'a click does not measure the lines again', { m0 });
    await clickWord(page, 0, 'רני');
    await shot(path.join(S5, 'a2-noach-haftarah-english-click.png'), '5ny-a2-noach-haftarah-click');

    await open(page, '#Megillot/4/R1');
    check(((await page.textContent('h1.title')) ?? '').includes('Eichah'), 'Megillot/4 is Eichah', await page.textContent('h1.title'));
    f = await flowFacts(page);
    check(f.flow && f.maxOff <= 1, 'Eichah Ch. 1: paragraphs level with their lines', { maxOff: f.maxOff, paras: f.paras });
    await shot(path.join(S5, 'b1-eichah1-english.png'), '5ny-b1-eichah1');
    await clickWord(page, 1, 'בכו');
    f = await flowFacts(page);
    check(f.cur.join(' ') === '2: She weeps sore in the night,' && f.hebGrey.join(' ') === 'בכו תבכה בלילה', 'Eichah 1:2: a click greys בכו תבכה בלילה and "2: She weeps sore in the night,"', f);
    await shot(path.join(S5, 'b2-eichah1-english-click.png'), '5ny-b2-eichah1-click');

    await open(page, "#B'reisheet/0/KOHEN", { lineBreaks: false });
    f = await flowFacts(page);
    check(f.flow && f.maxOff <= 1, "B'reisheet, Preserve off: paragraphs level with their lines", { maxOff: f.maxOff, paras: f.paras });
    await shot(path.join(S5, 'c1-breisheet-preserve-off-english.png'), '5ny-c1-breisheet-preserve-off');
    await clickWord(page, 1, 'מרחפת');
    f = await flowFacts(page);
    check(f.cur.join(' ') === 'was hovering over the surface of the waters.' && f.hebGrey.join(' ') === 'מרחפת על־פני המים', "Gen 1:2: a click greys מרחפת על־פני המים and its English", f);
    await shot(path.join(S5, 'c2-breisheet-preserve-off-english-click.png'), '5ny-c2-breisheet-preserve-off-click');
    // a narrower window wraps the Hebrew again: the paragraphs follow
    await page.setViewportSize({ width: 1100, height: 1200 });
    await page.waitForTimeout(1500);
    f = await flowFacts(page);
    check(f.flow && f.maxOff <= 1, 'after a resize the paragraphs follow the new lines', { maxOff: f.maxOff, paras: f.paras });
    await page.setViewportSize({ width: 1600, height: 1200 });

    // the line layout (Preserve on) keeps its English rows
    await open(page, "#B'reisheet/0/KOHEN");
    f = await flowFacts(page);
    check(!f.flow && f.lined, 'Preserve on: the English rows beside the lines, no flow column', { flow: f.flow, lined: f.lined });

    // ---- tt-c9c: Esther 1:5 לכל־העם (t054) and Psalm 150:3 הללוהו (t015)
    await open(page, '#Megillat%20Esther/0/R1');
    await clickWord(page, 4, 'לכל־העם');
    f = await flowFacts(page);
    check(f.cur.join(' ') === 'for all the people who were present in Shushan the palace,' && f.hebGrey.join(' ') === 'לכל־העם הנמצאים בשושן הבירה', 'Esther 1:5 (c9c t054): phrase and span', f);
    await page.evaluate(() => document.querySelector('.hebrew .w[data-key="2.0"]')?.scrollIntoView({ block: 'start' }));
    await page.waitForTimeout(200);
    await shot(path.join(SC, 'esther/t054.png'), 'c9c-esther-t054');
    await open(page, '#Tehillim%20by%20Chapter/149/R1');
    await clickWord(page, 2, 'בנבל');
    f = await flowFacts(page);
    check(f.cur.join(' ') === 'Praise Him with harp and lyre!' && f.hebGrey.join(' ') === 'הללוהו בנבל וכנור', 'Psalm 150:3 (c9c t015): הללוהו joins בנבל וכנור', f);
    await shot(path.join(SC, 'psalm150/t015.png'), 'c9c-psalm150-t015');
    check(errors.length === 0, 'no page errors', errors);
  } finally {
    await browser.close();
  }
  console.log(failures.length ? `${failures.length} FAILED` : 'ALL PASS');
  process.exit(failures.length ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
