// Side-by-sides and the E2E check for the display sweep (beads tt-6nl ketiv size, tt-2ct End of Book rule, tt-eed
// stacked paragraph marks): ours beside the reference's shots, written to docs/evidence/sweep-*.png; checks print PASS/FAIL
// and the exit code is the verdict.
// Usage: start a dev server (nice -19 npx vite --port 5198 --strictPort --host 127.0.0.1), then
//   nice -19 npx tsx scripts/sweep-shots.ts [baseUrl]
import { chromium, type Browser, type Page } from 'playwright-core';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DOMParser } from '@xmldom/xmldom';
import { setDomParser } from '../src/core/xml';
import { parseSedrot } from '../src/core/catalog/sedrot';
setDomParser(new DOMParser());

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

const base = process.argv[2] ?? 'http://127.0.0.1:5198';
const S = '$TT_HANDOFF/shots';
const sedrot = parseSedrot(fs.readFileSync(path.join(process.env.TT_DATA_DIR ?? '$TT_DATA_DIR', 'encodings/sedrot.xml'), 'utf8'));
/** `#reading/optionIndex` of the first option of `reading` that `pred` accepts. */
const opt = (reading: string, pred: (o: { type: string; name: string }) => boolean) => {
  const i = sedrot.find((r) => r.name === reading)!.options.findIndex(pred);
  if (i < 0) throw new Error(`no option in ${reading}`);
  return `#${encodeURIComponent(reading)}/${i}`;
};
const shabbat = (o: { type: string; name: string }) => o.type === 'Torah' && o.name === 'Shabbat';
const RESET = { tropeColors: false, pausalColors: false, stamColors: false, showEnglish: false, showMusic: true, underlineMelodies: true,
  hebrewFont: 'tropes', stackGroups: false, hebrewLeft: false, lineBreaks: true, hebrewSize: 30, xlatSize: 15, musicSpaces: 1,
  hebrewUnderMusic: false, tropesOnTranslit: false, noAutoPopup: true, groupColors: undefined };
const failures: string[] = [];
const check = (ok: boolean, what: string, detail?: unknown) => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${what}${detail === undefined ? '' : ` ${JSON.stringify(detail).slice(0, 700)}`}`);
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
async function wordKey(page: Page, vi: number, word: string): Promise<string> {
  const key = await page.evaluate(([vi, word]) => {
    for (const w of document.querySelectorAll<HTMLElement>('.hebrew .w[data-key]')) {
      const [v] = (w.dataset.key ?? '').split('.').map(Number);
      if (v === vi && ((w.querySelector('.tx') ?? w).textContent ?? '').replace(/[^א-ת]/g, '') === word) return w.dataset.key;
    }
    return null;
  }, [vi, word.replace(/[^א-ת]/g, '')] as const);
  if (!key) throw new Error(`no word ${word} in verse ${vi}`);
  return key;
}
const scrollTo = async (page: Page, key: string) => {
  await page.evaluate((k) => document.querySelector(`.hebrew .w[data-key="${k}"]`)?.scrollIntoView({ block: 'center' }), key);
  await page.waitForTimeout(250);
};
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
  const errors: string[] = [];
  page.on('pageerror', (e) => { errors.push(e.message); console.log('PAGEERROR', e.message); });
  const shot = async (orig: string, name: string) => sideBySide(browser, await page.screenshot(), orig, `docs/evidence/${name}.png`);
  const ktRatio = () => page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.hebrew .kt')].map((k) => {
    const w = k.parentElement!.querySelector<HTMLElement>('.w')!;
    return Math.round(100 * parseFloat(getComputedStyle(k).fontSize) / parseFloat(getComputedStyle(w).fontSize)) / 100;
  }));
  const pmarkKey = () => page.evaluate(() => document.querySelector<HTMLElement>('.pmark')!.parentElement!.querySelector<HTMLElement>('.w')!.dataset.key!);
  try {
    // ---- tt-2ct: End of Book, Gen 50:26 (Vaychi Maftir), highlight + pausal as in en6/4b
    await open(page, `${opt('Vaychi', shabbat)}/MAFTIR`, { tropeColors: true, pausalColors: true });
    const eob = await page.evaluate(() => {
      const ls = [...document.querySelectorAll<HTMLElement>('.hebrew .line')];
      const i = ls.findIndex((l) => l.classList.contains('eob'));
      const r = ls[i]?.getBoundingClientRect();
      return { n: document.querySelectorAll('.eob').length, at: i, of: ls.length, border: ls[i] ? getComputedStyle(ls[i]).borderTopWidth : null,
        // the text lines' width (the .hebrew column also holds the Maftir box's margin)
        width: r ? Math.round(r.width) : 0, col: Math.max(...ls.map((l) => Math.round(l.getBoundingClientRect().width))),
        text: ls[i]?.textContent?.replace(/[^א-ת ]/g, '').trim() };
    });
    check(eob.n === 1 && eob.at === eob.of - 1 && eob.border === '1px' && eob.width >= eob.col - 2, 'Gen 50:26: one rule, above the last line, across the column', eob);
    await scrollTo(page, await wordKey(page, 3, 'וימת'));
    await shot(path.join(S, 'en6/4b-vaychi-gen50-26-context.png'), 'sweep-2ct-gen50-26-eob');
    await open(page, `${opt('Vaychi', shabbat)}/SHISHI`);
    check(await page.evaluate(() => document.querySelectorAll('.eob').length) === 0, 'Vaychi Shishi (ends 50:20): no rule (control)');

    // ---- tt-eed: stacked, Gen 1:5 פ and Num 22:1 ס
    await open(page, `${opt("B'reisheet", shabbat)}/KOHEN`, { stackGroups: true, showEnglish: true });
    const pg = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.pmark')].slice(0, 3).map((m) => {
      const cells = m.closest('.line')!.querySelectorAll('.cell');
      return { t: m.textContent, key: m.parentElement!.querySelector<HTMLElement>('.w')!.dataset.key, lastInLine: cells[cells.length - 1] === m.parentElement };
    }));
    check(pg[0]?.t === 'פ' && !!pg[0].key?.startsWith('4.') && !!pg[1]?.key?.startsWith('7.') && pg.every((p) => p.lastInLine),
      "Gen 1:5, 1:8: פ at the end of the verse's last line", pg);
    await scrollTo(page, await wordKey(page, 4, 'ויקרא'));
    await shot(path.join(S, '6nr/10a-gen1-f5.png'), 'sweep-eed-gen1-5-stacked');
    await open(page, `${opt('Chukkat', (o) => o.type === 'Maftir' && o.name === 'Standard')}/MAFTIR`, { stackGroups: true, showEnglish: true });
    const pn = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.pmark')].map((m) => m.textContent).join(''));
    check(pn.endsWith('ס'), 'Num 22:1: ס', pn);
    await scrollTo(page, await pmarkKey());
    await shot(path.join(S, '6nr/10c-num22-f1.png'), 'sweep-eed-num22-1-stacked');
    await open(page, `${opt("B'reisheet", shabbat)}/KOHEN`);
    check(await page.evaluate(() => document.querySelectorAll('.pmark').length) === 0, 'not stacked: no paragraph marks (control)');

    // ---- tt-6nl: the ketiv at half size (Gen 33:4, Lam 5:21)
    await open(page, `${opt('Vayishlach', shabbat)}/SHLISHI`);
    let r = await ktRatio();
    check(r.length > 0 && r.every((x) => x === 0.5), 'Vayishlach Shlishi: the ketiv at 0.5 of its qere', r);
    await scrollTo(page, await page.evaluate(() => document.querySelector<HTMLElement>('.hebrew .kt')!.parentElement!.querySelector<HTMLElement>('.w')!.dataset.key!));
    await shot(path.join(S, 'b2/2-text-33-4.png'), 'sweep-6nl-gen33-4-ketiv');
    await open(page, `${opt('Megillat Eichah (Lamentations)', () => true)}/R1.5`);
    r = await ktRatio();
    check(r.length === 7 && r.every((x) => x === 0.5), 'Lam 5: every ketiv at 0.5', r);
    await scrollTo(page, await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.hebrew .kt')].at(-1)!.parentElement!.querySelector<HTMLElement>('.w')!.dataset.key!));
    await shot(path.join(S, 'jd2/eichah5-end.png'), 'sweep-6nl-lam5-ketiv');
    check(errors.length === 0, 'no page errors', errors);
  } finally {
    await browser.close();
  }
  console.log(failures.length ? `${failures.length} FAILED` : 'ALL PASS');
  process.exit(failures.length ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
