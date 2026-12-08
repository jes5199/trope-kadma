// Side-by-sides for bead tt-6nr (docs/OBSERVED.md "M6 part 2"): ours beside the reference's shots in shots/6nr/, each
// written to docs/evidence/6nr-<name>.png, plus a few measured facts printed as JSON lines.
// Usage: start a dev server (nice -19 npx vite --port 5195 --strictPort --host 127.0.0.1), then
//   nice -19 npx tsx scripts/6nr-shots.ts [baseUrl]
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

const base = process.argv[2] ?? 'http://127.0.0.1:5195';
const SHOTS = '$TT_HANDOFF/shots/6nr';
const RESET = { tropeColors: false, pausalColors: false, stamColors: false, showEnglish: false, showMusic: true, underlineMelodies: true,
  hebrewFont: 'tropes', stackGroups: false, hebrewLeft: false, lineBreaks: true, hebrewSize: 30, xlatSize: 15, musicSpaces: 1,
  hebrewUnderMusic: false, tropesOnTranslit: false, noAutoPopup: false, groupColors: undefined };
const h = (name: string, opt: number, part: string) => `#${encodeURIComponent(name)}/${opt}/${part}`;

async function open(page: Page, hash: string, prefs: Record<string, unknown> = {}, at?: string) {
  await page.goto(`${base}/`);
  await page.evaluate((p) => localStorage.setItem('tt.prefs', JSON.stringify({ ...JSON.parse(localStorage.getItem('tt.prefs') ?? '{}'), ...p })), { ...RESET, ...prefs });
  await page.goto(`${base}/${hash}`);
  await page.reload();
  await page.waitForSelector('.hebrew .w', { timeout: 30000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  if (at) {
    await page.evaluate((k) => {
      const el = document.querySelector(`.hebrew .w[data-key="${k}"]`);
      el?.scrollIntoView({ block: 'start' });
    }, at);
    await page.waitForTimeout(200);
  }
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

async function main() {
  const browser = await chromium.launch({ executablePath: findExe() });
  const page = await browser.newPage({ viewport: { width: 1600, height: 1200 } });
  await page.addInitScript(() => { (globalThis as unknown as { __name: (f: unknown) => unknown }).__name = (f) => f; });
  page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  const shot = async (orig: string, name: string) => sideBySide(browser, await page.screenshot(), path.join(SHOTS, orig), `docs/evidence/6nr-${name}.png`);
  const fact = async (what: string, f: () => unknown) => console.log(JSON.stringify({ what, value: await page.evaluate(f) }));
  const only = process.argv[3]?.split(',') ?? null;
  const want = (k: string) => !only || only.includes(k);

  const ST = 'Simchat Torah', B = "B'reisheet";
  if (want('1')) {
    await open(page, h(ST, 0, 'KOHEN'), { hebrewFont: 'stam' }, '1.0');
    await fact('1b STaM Deut 33:2 words', () => [...document.querySelectorAll('.hebrew .w')].map((w) => w.textContent).slice(0, 40).join(' '));
    await shot('1b-deut33-2-stam.png', '1b-stam-deut33-2');
    await open(page, h(ST, 0, 'KOHEN'), { hebrewFont: 'stam-left' });
    await fact('1c ketiv label', () => [...document.querySelectorAll('.trope-col .kt')].map((k) => k.textContent));
    await shot('1c-deut33-2-tikkun.png', '1c-tikkun-deut33-2');
  }
  if (want('2')) {
    await open(page, h("B'ha'alotcha", 0, 'SHISHI'));
    await fact('2a first pieces', () => [...document.querySelectorAll('.hebrew .cell')].slice(0, 3).map((c) => c.textContent));
    await shot('2a-num10-35-vowels-tropes.png', '2a-vt-num10-35');
    await open(page, h("B'ha'alotcha", 0, 'SHISHI'), { hebrewFont: 'stam' });
    // the nun is drawn (Stam Ashkenaz CLM's own U+05C6 is empty: the piece measured 8px wide before the CSS fix)
    await fact('2b STaM inverted nun pieces (width px)', () => [...document.querySelectorAll('.hebrew .w')].filter((w) => w.textContent === '׆').map((w) => Math.round(w.getBoundingClientRect().width)));
    await shot('2b-num10-35-stam.png', '2b-stam-num10-35');
  }
  if (want('3')) {
    await open(page, h(B, 0, 'LEVI'), { hebrewFont: 'stam' });
    await shot('3-stam-gen2-4-small-he.png', '3-stam-gen2-4');
  }
  if (want('4')) {
    await open(page, h(B, 0, 'KOHEN'), { hebrewFont: 'stam-left' });
    await shot('4a-tikkun-preserve-on.png', '4a-tikkun-preserve-on');
    await open(page, h(B, 0, 'KOHEN'), { hebrewFont: 'stam-left', lineBreaks: false });
    await shot('4b-tikkun-preserve-off.png', '4b-tikkun-preserve-off');
    await open(page, h(B, 0, 'KOHEN'), { lineBreaks: false });
    await shot('4x-vowels-tropes-preserve-off.png', '4x-vt-preserve-off');
  }
  if (want('5')) {
    await open(page, h(B, 0, 'KOHEN'), { hebrewFont: 'stam', showEnglish: true });
    await fact('5 english left of the STaM', () => {
      const e = document.querySelector('.en-row')?.getBoundingClientRect(), w = document.querySelector('.hebrew .w')?.getBoundingClientRect();
      return e && w ? { enRight: e.right, hebLeft: w.left, left: e.right <= w.left } : null;
    });
    await shot('5-stam-with-english.png', '5-stam-english');
  }
  if (want('6')) {
    await open(page, h(B, 0, 'KOHEN'), { tropesOnTranslit: true });
    await shot('6-tropes-on-translit.png', '6-tropes-on-translit');
  }
  if (want('7')) {
    await open(page, h(B, 0, 'KOHEN'), { hebrewUnderMusic: true });
    await shot('7-hebrew-under-music.png', '7-hebrew-under-music');
  }
  if (want('8')) {
    for (const n of [0, 5]) {
      await open(page, h(B, 0, 'KOHEN'), { musicSpaces: n });
      await fact(`8 spaces ${n}: lyrics of the first system`, () => [...(document.querySelector('.system')?.querySelectorAll('.lyric') ?? [])].map((t) => t.textContent).join(' '));
      await shot(`8-spaces-${n}.png`, `8-spaces-${n}`);
    }
  }
  if (want('10')) {
    const lines = () => [...document.querySelectorAll('.hebrew.stack > .line')].slice(0, 14).map((l) => [...l.querySelectorAll('.w')].map((w) => (w.querySelector('.tx') ?? w).textContent).join(' ').replace(/[֑-ׇ]/g, '').replace(/\s+/g, ' ').trim());
    await open(page, h(B, 0, 'KOHEN'), { stackGroups: true, showEnglish: true });
    await fact('10a lines', lines);
    await shot('10a-stack-english-gen1.png', '10a-stack-gen1');
    await open(page, '#Megillat%20Esther/0/R1', { stackGroups: true, showEnglish: true });
    await fact('10b lines', lines);
    await shot('10b-stack-english-esther1.png', '10b-stack-esther1');
    await open(page, h('Balak', 1, 'KOHEN'), { stackGroups: true, showEnglish: true });
    await fact('10c lines', lines);
    await shot('10c-num22-f2.png', '10c-stack-num22');
  }
  await browser.close();
}
main().catch((e) => { console.error(e); process.exit(1); });
