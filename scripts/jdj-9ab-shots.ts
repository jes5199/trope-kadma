// Side-by-sides for beads tt-jdj (tropes on the transliteration) and tt-9ab (Tikkun, Preserve off: paired flow), against
// the reference's shots in shots/6nr/ (items 6, 4a, 4b), written to docs/evidence/jdj-*.png and 9ab-*.png, with measured
// facts printed as JSON lines (docs/OBSERVED.md M6 part 2).
// Usage: start a dev server (nice -19 npx vite --port 5188 --strictPort --host 127.0.0.1), then
//   nice -19 npx tsx scripts/jdj-9ab-shots.ts [baseUrl] [jdj,9ab]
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

const base = process.argv[2] ?? 'http://127.0.0.1:5188';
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
  const fact = async (what: string, f: () => unknown) => console.log(JSON.stringify({ what, value: await page.evaluate(f) }));
  const only = process.argv[3]?.split(',') ?? null;
  const want = (k: string) => !only || only.includes(k);
  const B = "B'reisheet";

  if (want('jdj')) {
    await open(page, h(B, 0, 'KOHEN'), { tropesOnTranslit: true });
    await sideBySide(browser, await page.screenshot(), path.join(SHOTS, '6-tropes-on-translit.png'), 'docs/evidence/jdj-tropes-on-translit.png');
    // the staff's first two systems, ours beside the original's (both at 2x)
    const svg = await page.locator('svg.system').first().boundingBox();
    const ours = await page.screenshot({ clip: { x: 0, y: svg!.y, width: 800, height: 300 }, scale: 'device' });
    const zp = await browser.newPage({ viewport: { width: 1640, height: 700 } });
    const o = fs.readFileSync(path.join(SHOTS, '6-tropes-on-translit.png')).toString('base64');
    await zp.setContent(`<body style="margin:0;background:#888;font:16px sans-serif;color:#fff">ours<br><img style="width:1600px;image-rendering:pixelated" src="data:image/png;base64,${ours.toString('base64')}"><br>original (crop 0,770 800x300)<br><div style="width:1600px;height:600px;overflow:hidden;position:relative"><img style="position:absolute;left:0;top:-1540px;width:3200px;image-rendering:pixelated" src="data:image/png;base64,${o}"></div></body>`);
    await zp.waitForTimeout(200);
    await zp.screenshot({ path: 'docs/evidence/jdj-tropes-on-translit-zoom.png', fullPage: true });
    await zp.close();
    console.log('wrote docs/evidence/jdj-tropes-on-translit-zoom.png');
    await fact('jdj marks of the first system', () => [...document.querySelectorAll('svg.system')][0] ? [...document.querySelectorAll('svg.system')[0].querySelectorAll('text.trope')].map((t) => [...(t.textContent ?? '')].slice(1).map((c) => c.codePointAt(0)!.toString(16)).join('+') + '@' + Math.round(Number(t.getAttribute('y')))) : null);
    await fact('jdj colons', () => [...document.querySelectorAll('svg.system text.lyric')].map((t) => t.textContent).filter((t) => t?.endsWith(':')).slice(0, 6));
    // a click on a lyric selects the word, boxed on the staff and in the text
    await page.locator('svg.system').first().locator('rect.hit[data-word="0.2"]').first().click();
    await page.waitForTimeout(200);
    await fact('jdj click staff 0.2 -> selected text word', () => document.querySelector('.hebrew .w.sel')?.getAttribute('data-key'));
    await fact('jdj staff box present', () => !!document.querySelector('svg.system rect.staff-box'));
    // option off: no marks, no colon
    await open(page, h(B, 0, 'KOHEN'), { tropesOnTranslit: false });
    await fact('jdj off: marks, colons', () => [document.querySelectorAll('svg.system text.trope').length,
      [...document.querySelectorAll('svg.system text.lyric')].filter((t) => t.textContent?.endsWith(':')).length]);
  }
  if (want('9ab')) {
    const pairs = () => {
      const [a, b] = [...document.querySelectorAll('.tikkun > .hebrew')].map((c) => [...c.querySelectorAll(':scope > .line')]);
      const keys = (l: Element) => [...l.querySelectorAll('.w[data-key]')].map((w) => w.getAttribute('data-key'));
      const tops = (l: Element) => new Set([...l.querySelectorAll('.cell')].map((c) => Math.round(c.getBoundingClientRect().top))).size;
      return {
        lines: [a.length, b.length], flows: window.__tikkunFlows,
        sameWords: a.every((l, i) => b[i] && keys(l).every((k) => keys(b[i]).includes(k))),
        wrapped: [...a, ...b].filter((l) => tops(l) > 1).map((l) => `${l.parentElement?.classList.contains('stam-col') ? 'S' : 'P'}${l.getAttribute('data-li')}`),
        heights: a.slice(0, 8).map((l, i) => [Math.round(l.getBoundingClientRect().top), Math.round(b[i].getBoundingClientRect().top)]),
        first: a.slice(0, 3).map(keys).map((k) => k.join(' ')),
      };
    };
    await open(page, h(B, 0, 'KOHEN'), { hebrewFont: 'stam-left', lineBreaks: false });
    await fact('9ab preserve off', pairs);
    await sideBySide(browser, await page.screenshot(), path.join(SHOTS, '4b-tikkun-preserve-off.png'), 'docs/evidence/9ab-tikkun-preserve-off.png');
    // a click in either column selects the word in both; no new measurement
    const f0 = await page.evaluate(() => window.__tikkunFlows);
    await page.locator('.trope-col .w[data-key="1.3"]').click();
    await page.waitForTimeout(150);
    await fact('9ab click pointed 1.3: selected in both', () => [...document.querySelectorAll('.tikkun .w.sel')].map((w) => w.getAttribute('data-key')));
    await page.locator('.stam-col .w[data-key="2.1"]').click();
    await page.waitForTimeout(150);
    await fact('9ab click STaM 2.1: selected in both', () => [...document.querySelectorAll('.tikkun .w.sel')].map((w) => w.getAttribute('data-key')));
    await fact('9ab flows after clicks minus before', () => window.__tikkunFlows);
    console.log(JSON.stringify({ what: '9ab flows before clicks', value: f0 }));
    // resize: wrapped again (no re-measure), still paired
    await page.setViewportSize({ width: 1100, height: 1200 });
    await page.waitForTimeout(600);
    await fact('9ab after resize to 1100', pairs);
    await page.setViewportSize({ width: 1600, height: 1200 });
    // Preserve on: unchanged (paired data lines)
    await open(page, h(B, 0, 'KOHEN'), { hebrewFont: 'stam-left' });
    await fact('9ab preserve on', pairs);
    await sideBySide(browser, await page.screenshot(), path.join(SHOTS, '4a-tikkun-preserve-on.png'), 'docs/evidence/9ab-tikkun-preserve-on.png');
  }
  await browser.close();
}
main().catch((e) => { console.error(e); process.exit(1); });
