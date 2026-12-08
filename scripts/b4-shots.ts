// Side-by-sides for beads tt-c57, tt-p91, tt-ow6, tt-b16 against the reference's shots/b4 (reference msg 50887), written to
// docs/evidence/b4-*.png (then reduced to 64 colours), with measured facts printed as JSON lines (docs/OBSERVED.md).
// Usage: nice -19 npx vite --port 5187 --strictPort --host 127.0.0.1, then nice -19 npx tsx scripts/b4-shots.ts [baseUrl]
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

const base = process.argv[2] ?? 'http://127.0.0.1:5187';
const SHOTS = '$TT_HANDOFF/shots/b4';
const RESET = { tropeColors: false, pausalColors: false, stamColors: false, showEnglish: false, showMusic: true, underlineMelodies: true,
  hebrewFont: 'tropes', stackGroups: false, hebrewLeft: false, lineBreaks: true, hebrewSize: 30, xlatSize: 15, musicSpaces: 1,
  hebrewUnderMusic: false, tropesOnTranslit: false, noAutoPopup: false, groupColors: undefined };
const h = (name: string, opt: number, part: string) => `#${[name, String(opt), part].map(encodeURIComponent).join('/')}`;

async function open(page: Page, hash: string, prefs: Record<string, unknown> = {}) {
  await page.goto(`${base}/`);
  await page.evaluate((p) => localStorage.setItem('tt.prefs', JSON.stringify({ ...JSON.parse(localStorage.getItem('tt.prefs') ?? '{}'), ...p })), { ...RESET, ...prefs });
  await page.goto(`${base}/${hash}`);
  await page.reload();
  await page.waitForSelector('.hebrew .w', { timeout: 30000 });
  await page.waitForSelector('svg.system', { timeout: 30000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
}
/** Scroll both panes to their ends. */
async function toEnd(page: Page) {
  await page.evaluate(() => {
    const ws = document.querySelectorAll('.hebrew .w');
    ws[ws.length - 1]?.scrollIntoView({ block: 'end' });
    const st = document.querySelector('.staff-pane');
    if (st) st.scrollTop = st.scrollHeight;
  });
  await page.waitForTimeout(300);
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
  const staffFacts = () => [...document.querySelectorAll('svg.system')].map((s) => ({
    labels: [...s.querySelectorAll('.vlabel')].map((t) => t.textContent),
    markers: [...s.querySelectorAll('.vmarker')].map((t) => t.textContent),
    bars: s.querySelectorAll('.bars line').length,
    acc: [...s.querySelectorAll('.acc')].map((t) => t.textContent).join(''),
  })).filter((x, i, a) => i >= a.length - 3);
  const out = 'docs/evidence';

  // tt-c57: Esther Ch. 1's end (no end bar: the reading runs on), the Noach haftarah's end (the reading's end: double)
  await open(page, h('Megillat Esther', 0, 'R1'));
  await toEnd(page);
  await fact('esther ch1 end: last systems', staffFacts);
  await sideBySide(browser, await page.screenshot(), path.join(SHOTS, '1a-esther-ch1-end.png'), `${out}/b4-1a-esther-ch1-end.png`);
  await open(page, h('Noach', 10, 'R1'));
  await fact('noach haftarah opening: first system', () => {
    const s = document.querySelector('svg.system')!;
    return { labels: [...s.querySelectorAll('.vlabel')].map((t) => t.textContent), markers: [...s.querySelectorAll('.vmarker')].map((t) => t.textContent), acc: [...s.querySelectorAll('.acc')].map((t) => t.textContent).join('') };
  });
  // tt-ow6: the opening staff crop, ours above the original's
  const svg = await page.locator('svg.system').first().boundingBox();
  const ours = await page.screenshot({ clip: { x: 0, y: svg!.y - 4, width: 1600, height: 260 } });
  const zp = await browser.newPage({ viewport: { width: 1600, height: 560 } });
  const o = fs.readFileSync(path.join(SHOTS, '2-noach-haftarah-opening-staff-crop.png')).toString('base64');
  await zp.setContent(`<body style="margin:0;background:#888;font:16px sans-serif;color:#fff">ours<br><img src="data:image/png;base64,${ours.toString('base64')}"><br>original: 2-noach-haftarah-opening-staff-crop.png<br><img src="data:image/png;base64,${o}"></body>`);
  await zp.waitForTimeout(200);
  await zp.screenshot({ path: `${out}/b4-2-noach-haftarah-staff.png`, fullPage: true });
  await zp.close();
  console.log(`wrote ${out}/b4-2-noach-haftarah-staff.png`);
  await toEnd(page);
  await fact('noach haftarah end: last systems', staffFacts);
  await sideBySide(browser, await page.screenshot(), path.join(SHOTS, '1b-noach-haftarah-end.png'), `${out}/b4-1b-noach-haftarah-end.png`);

  // tt-p91: Eichah Ch. 5's end, the repeat on its own system
  await open(page, h('Megillat Eichah (Lamentations)', 0, 'R1.5'));
  await toEnd(page);
  await fact('eichah ch5 end: last systems', staffFacts);
  await sideBySide(browser, await page.screenshot(), path.join(SHOTS, '3-eichah-ch5-end.png'), `${out}/b4-3-eichah-ch5-end.png`);

  // tt-b16: Shir Ch. 8 and the RC haftarah's Section 2, English on
  await open(page, h('Megillat Shir HaShirim (Song of Songs)', 0, 'R1.8'), { showEnglish: true });
  await toEnd(page);
  await fact('shir ch8 english end', () => [...document.querySelectorAll('.en-row')].map((r) => r.textContent?.trim()).filter(Boolean).slice(-1));
  await fact('shir ch8 staff end', staffFacts);
  await sideBySide(browser, await page.screenshot(), path.join(SHOTS, '4a-shir-ch8-english-end.png'), `${out}/b4-4a-shir-ch8-english.png`);
  await open(page, h('Noach', 12, 'R2'), { showEnglish: true });
  await fact('rc section 2 english', () => [...document.querySelectorAll('.en-row')].map((r) => r.textContent?.trim()).filter(Boolean));
  await fact('rc section 2 staff', staffFacts);
  await sideBySide(browser, await page.screenshot(), path.join(SHOTS, '4b-rc-haftarah-sec1-step-end.png'), `${out}/b4-4b-rc-haftarah-sec2-english.png`);
  await open(page, h('Noach', 12, 'R1'), { showEnglish: true });
  await toEnd(page);
  await fact('rc section 1 end: last systems', staffFacts);
  await fact('rc section 1 english last row', () => [...document.querySelectorAll('.en-row')].map((r) => r.textContent?.trim()).filter(Boolean).slice(-1));
  await browser.close();
}
main().catch((e) => { console.error(e); process.exit(1); });
