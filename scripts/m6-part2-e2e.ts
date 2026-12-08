// End-to-end check of M6 part 2, the "What you see" options that were stored only (docs/OBSERVED.md "M6 part 2";
// shots/m6/m6-gen-d1/d2/d3 and the user's guide help/ViewOptions.html), in Playwright's cached headless Chromium.
// Usage: start a dev server, e.g.
//   nice -19 npx vite --port 5187 --strictPort --host 127.0.0.1 &
//   nice -19 npx tsx scripts/m6-part2-e2e.ts [baseUrl] [--shots] [--break=<gate>]
// Each option is toggled, with a screenshot each under --shots (docs/evidence/m6p2-*.png, ours beside the original's).
// Checks:
//  A. The panel: only "vowels under stems" still says "(not yet)" (tropes on the transliteration is built, tt-jdj).
//  B. STaM:Left<|>Tropes:Right (Gen 1:1–2:3): the STaM column left of the pointed one, the lines paired (same words,
//     same top); the STaM column's copy is exactly the STaM form of the pointed column's copy (letters and spaces only);
//     the pointed column's copy is the default view's copy, every accent included; no English; the selected word is
//     boxed in both; the STaM face is loaded and used.
//  C. Highlight on STaM text (d2): the STaM words have the original's group colours, the pointed words none.
//  D. Torah (STaM -- no vowels) (d3): one STaM column, no verse numbers; copy = STaM form of the default copy.
//  E. Stacking: Gen 1:1–1:4 one phrase a line, an English row per line; copy unchanged. Hebrew left: the Hebrew lines left
//     of the English rows (lines, stacked, and the flow layout).
//  F. Font sizes live (no Redraw): Preserve off, 40 → 40px, translation 20 → 20px; Preserve on: the size fitted to the
//     column scaled by 40/30 (ui/fitWidth.ts, tt-bt1: our deliberate difference; scripts/fit-width-e2e.ts checks the fit).
//  G. Music: 5 spaces widen the staff; Hebrew under music draws Hebrew syllables.
//  H. "Don't auto-popup": hovering no longer opens either panel; a click does; leaving closes (shots/6nr/9d).
// --break=<gate>: stamcopy | pair | tropecopy | stack | left | size | popup | hebmusic (one deliberate fault).
// Exits non-zero on any failure.
import { chromium, type Browser, type Page } from 'playwright-core';
import { acknowledgeStyleNotices } from './lib/e2e-prefs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { GROUP_COLOURS } from '../tests/fixtures/m6/observed';
import { COLOR_NAMES } from '../src/core/tropes/colors';
import { isStamText, stamString } from '../src/ui/stam';

function findExe(): string {
  const root = path.join(os.homedir(), '.cache/ms-playwright');
  for (const [dir, rel] of [['chromium_headless_shell-1243', 'chrome-headless-shell'], ['chromium-1243', 'chrome']]) {
    const base = path.join(root, dir);
    if (!fs.existsSync(base)) continue;
    for (const sub of fs.readdirSync(base)) {
      const exe = path.join(base, sub, rel);
      if (fs.existsSync(exe) && fs.statSync(exe).isFile()) return exe;
    }
  }
  throw new Error(`no cached chromium under ${root}`);
}

const args = process.argv.slice(2);
const base = args[0] && !args[0].startsWith('--') ? args[0] : 'http://127.0.0.1:5187';
const shots = args.includes('--shots');
const breakGate = args.find((a) => a.startsWith('--break='))?.slice(8) ?? null;
const failures: string[] = [];
const check = (ok: boolean, what: string, detail: unknown) => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${what}: ${JSON.stringify(detail)?.slice(0, 500)}`);
  if (!ok) failures.push(what);
};
async function section(name: string, f: () => Promise<void>) {
  try { await f(); } catch (e) { check(false, `${name} (threw)`, (e as Error).message.split('\n')[0]); }
}
const B = encodeURIComponent("B'reisheet");
const SHOTS = '$TT_HANDOFF/shots';
const GUIDE = '$TT_DATA_DIR/help/View options_files';
const RESET = { tropeColors: false, pausalColors: false, stamColors: false, showEnglish: false, showMusic: true, underlineMelodies: true,
  hebrewFont: 'tropes', stackGroups: false, hebrewLeft: false, lineBreaks: true, hebrewSize: 30, xlatSize: 15, musicSpaces: 1,
  hebrewUnderMusic: false, noAutoPopup: false, groupColors: undefined };

async function open(page: Page, hash: string, prefs: Record<string, unknown> = {}) {
  await page.goto(`${base}/`);
  await page.evaluate((p) => localStorage.setItem('tt.prefs', JSON.stringify({ ...JSON.parse(localStorage.getItem('tt.prefs') ?? '{}'), ...p })), { ...RESET, ...prefs });
  await page.goto(`${base}/${hash}`);
  await page.reload();
  // the Tikkun draws Gen 1:1–2:3 twice (3,458 words): ~7 s of main thread at nice 19 on a busy box; under a sweep's load
  // that passed 30 s once (tt-36l). 60 s, as continuous-e2e waits for a whole reading.
  await page.waitForSelector('.hebrew .w', { timeout: 60000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(150);
  if (breakGate) await breakPage(page);
}

/** --break: one deliberate fault, so the gate it targets is seen to fail. */
async function breakPage(page: Page) {
  const css: Record<string, string> = {
    pair: '.stam-col > .line[data-li="3"] { transform: translateY(9px); }',
    left: '.heb-left > .english { order: 0 !important; } .hebrew.en.heb-left > .line { grid-column: 1 !important; } .hebrew.en.heb-left > .en-row { grid-column: 2 !important; }',
    size: '.hebrew { font-size: 30px !important; }',
  };
  if (css[breakGate!]) await page.addStyleTag({ content: css[breakGate!] });
  await page.evaluate((g) => {
    if (g === 'stamcopy') document.querySelector('.stam-w')?.append('־');
    if (g === 'tropecopy') { const w = document.querySelector('.trope-col .w[data-key="0.1"]'); if (w) w.textContent = (w.textContent ?? '').replace(/[֑-֯]/g, ''); }
    if (g === 'stack') { const ls = document.querySelectorAll('.hebrew.stack > .line'); if (ls[1]?.firstElementChild) ls[0].append(ls[1].firstElementChild); }
    if (g === 'popup') document.querySelectorAll('.see-wrap > button, .hear-wrap > button').forEach((b) => b.addEventListener('pointerenter', () => (b as HTMLElement).click()));
    if (g === 'hebmusic') document.querySelectorAll('.system .lyric.he').forEach((t) => t.remove());
  }, breakGate);
}

/** The text a select-all of an element copies. */
const copyOf = (page: Page, sel: string) => page.evaluate((s) => {
  const el = document.querySelector(s);
  if (!el) return null;
  const g = getSelection()!;
  const r = document.createRange(); r.selectNodeContents(el);
  g.removeAllRanges(); g.addRange(r);
  const t = g.toString(); g.removeAllRanges();
  return t;
}, sel);
const firstDiff = (a: string, b: string) => { let i = 0; while (i < a.length && a[i] === b[i]) i++; return i >= a.length && a.length === b.length ? null : { at: i, got: a.slice(i - 20, i + 30), want: b.slice(i - 20, i + 30) }; };
const norm = (s: string) => s.replace(/\s+/g, ' ').trim();

const LETTER_OF = (bg: string) => {
  const m = /rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)/.exec(bg);
  if (!m || m[4] === '0') return '-';
  const c = [Number(m[1]), Number(m[2]), Number(m[3])];
  return Object.entries(COLOR_NAMES).find(([, v]) => v.every((x, i) => x === c[i]))?.[0] ?? `?${c.join(',')}`;
};
const V5: Record<string, string> = { Aqua: 'A', Fuchsia: 'F', Yellow: 'Y', Blue: 'B', White: 'W', Gray: 'G' };

async function sideBySide(browser: Browser, ours: Buffer, original: string, out: string) {
  const p = await browser.newPage({ viewport: { width: 3220, height: 1220 } });
  const o = fs.readFileSync(original).toString('base64');
  const mime = original.endsWith('.jpg') ? 'jpeg' : 'png';
  await p.setContent(`<body style="margin:0;display:flex;gap:20px;background:#888;align-items:flex-start"><div><div style="font:20px sans-serif;color:#fff">ours (chromium)</div><img src="data:image/png;base64,${ours.toString('base64')}"></div><div><div style="font:20px sans-serif;color:#fff">original: ${path.basename(original)}</div><img src="data:image/${mime};base64,${o}"></div></body>`);
  await p.waitForTimeout(200);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  await p.screenshot({ path: out, fullPage: true });
  await p.close();
  console.log(`wrote ${out}`);
}

async function main() {
  const browser = acknowledgeStyleNotices(await chromium.launch({ executablePath: findExe() }));
  const page = await browser.newPage({ viewport: { width: 1600, height: 1200 } });
  // tsx (esbuild keepNames) wraps named functions inside page.evaluate callbacks in __name(): give the page one
  await page.addInitScript(() => { (globalThis as unknown as { __name: (f: unknown) => unknown }).__name = (f) => f; });
  const shot = async (original: string, name: string) => { if (shots) await sideBySide(browser, await page.screenshot(), original, `docs/evidence/m6p2-${name}.png`); };

  // the default view's copy of Gen 1:1–2:3: the reference for every mode
  await open(page, `#${B}/0/KOHEN`);
  const defCopy = (await copyOf(page, '.hebrew'))!;
  const accents = (s: string) => (s.match(/[֑-֯]/g) ?? []).length;
  check(accents(defCopy) > 300, 'positive control: the default copy of Gen 1:1–2:3 has its accents', accents(defCopy));

  await section('A. panel', async () => {
    await page.hover('.see-wrap > button');
    await page.waitForSelector('.see-panel', { timeout: 5000 });
    const nots = await page.$$eval('.see-panel .see-notyet', (els) => els.map((e) => e.parentElement?.textContent?.replace('(not yet)', '').trim()));
    check(nots.length === 0, 'no choice says "(not yet)" (the last, vowels under stems of Dalet and Resh, is drawn: tt-0id)', nots);
    await page.mouse.move(5, 1100);
  });

  await section('B. Tikkun', async () => {
    await open(page, `#${B}/0/KOHEN`, { hebrewFont: 'stam-left', showEnglish: true });
    // tt-36l: the Tikkun's pointed column is set in the centred faces (tt-0id); loaded only when it first used them, they
    // made the whole reading measured for the fit again (+1-1.3 s of main thread; ×4-6 under sweep load, past the 30 s
    // the next open waited). main.tsx loads them at start-up with the others.
    await page.waitForTimeout(500);
    const fits = await page.evaluate(() => window.__hebrewFits ?? 0);
    check(fits === 1, 'Tikkun: Gen 1:1–2:3 is measured for the fit once on its first load (every face it uses loaded before)', fits);
    await page.click('.trope-col .w[data-key="0.0"]');
    await page.waitForTimeout(150);
    const t = await page.evaluate(() => {
      const stam = document.querySelector('.tikkun > .stam-col')!, trope = document.querySelector('.tikkun > .trope-col')!;
      const ls = [...stam.querySelectorAll(':scope > .line')], lt = [...trope.querySelectorAll(':scope > .line')];
      const keys = (l: Element) => [...l.querySelectorAll('.w')].map((w) => (w as HTMLElement).dataset.key).join(',');
      const pairBad = lt.map((l, i) => {
        const a = ls[i]?.getBoundingClientRect(), b = l.getBoundingClientRect();
        return !a || Math.abs(a.top - b.top) > 1 || Math.abs(a.height - b.height) > 1 ? `${i} top ${a?.top}/${b.top} h ${a?.height}/${b.height}` : null;
      }).filter(Boolean);
      const sel = (c: Element) => getComputedStyle(c.querySelector('.w[data-key="0.0"]')!).backgroundColor;
      const face = [...document.fonts].find((f) => f.family.replace(/"/g, '') === 'Stam Ashkenaz CLM');
      return {
        left: stam.getBoundingClientRect().right <= trope.getBoundingClientRect().left + 1,
        lines: [ls.length, lt.length], keysDiffer: lt.filter((l, i) => keys(l) !== keys(ls[i])).length, pairBad: pairBad.slice(0, 3),
        english: document.querySelectorAll('.en-row, .english').length, vns: stam.querySelectorAll('.vn').length,
        sel: [sel(stam), sel(trope)], family: getComputedStyle(stam).fontFamily, face: face?.status ?? null,
      };
    });
    check(t.left && t.lines[0] === t.lines[1] && t.lines[0] > 30 && t.keysDiffer === 0 && t.pairBad.length === 0,
      'STaM column left of the pointed one; every line pair has the same words, top and height', t);
    check(t.english === 0 && t.vns === 0, 'no English in Tikkun (user\'s guide), no verse numbers in the STaM column', t);
    check(t.sel[0] === 'rgb(200, 200, 200)' && t.sel[1] === 'rgb(200, 200, 200)', 'the selected word is boxed in both columns', t.sel);
    check(/Stam Ashkenaz CLM/.test(t.family) && t.face === 'loaded', 'the STaM column is set in Stam Ashkenaz CLM, loaded', [t.family, t.face]);
    const stamCopy = (await copyOf(page, '.stam-col'))!, tropeCopy = (await copyOf(page, '.trope-col'))!;
    check(isStamText(norm(stamCopy)) && norm(stamCopy) === stamString(tropeCopy) && norm(stamCopy).length > 1000,
      'the STaM column\'s copy is exactly the STaM form of the pointed text (letters and spaces only)',
      { n: norm(stamCopy).length, head: norm(stamCopy).slice(0, 60), want: stamString(tropeCopy).slice(0, 60) });
    check(norm(tropeCopy) === norm(defCopy), 'the pointed column\'s copy is the default view\'s copy, every letter, vowel and accent',
      { accents: [accents(tropeCopy), accents(defCopy)], len: [tropeCopy.length, defCopy.length] });
    await page.hover('.stam-col .w[data-key="0.0"]');
    const hint = await page.evaluate(() => getComputedStyle(document.querySelector('.stam-col .w[data-key="0.0"]')!, '::after').content);
    const hovered = (await copyOf(page, '.stam-col'))!;
    check(/ְ|ֵ/.test(hint) && hint.includes('ב') && norm(hovered) === norm(stamCopy),
      'hovering the selected STaM word shows it pointed (::after), and a copy made while it shows is still the bare STaM text', { hint, same: norm(hovered) === norm(stamCopy) });
    await page.mouse.move(5, 1100);
    await page.evaluate(() => scrollTo(0, 0));
    await shot(`${SHOTS}/m6/m6-gen-d1-stam-left-tropes-right-a.png`, 'tikkun');
  });

  await section('C. STaM colours', async () => {
    await open(page, `#${B}/0/KOHEN`, { hebrewFont: 'stam-left', stamColors: true });
    const bad: string[] = [];
    for (const [i, r] of GROUP_COLOURS.gen.entries()) {
      const bgs = await page.$$eval(`.stam-col .w[data-key^="${i}."]`, (els) => els.map((e) => ({ w: Number((e as HTMLElement).dataset.key!.split('.')[1]), bg: getComputedStyle(e).backgroundColor })).sort((a, b) => a.w - b.w).map((x) => x.bg));
      const got = bgs.map((bg) => V5[LETTER_OF(bg)] ?? LETTER_OF(bg)).join('').slice(0, r.colours.length);
      if (got !== r.colours) bad.push(`${r.ref} want ${r.colours} got ${got}`);
    }
    const trope = await page.$$eval('.trope-col .w', (els) => els.filter((e) => getComputedStyle(e).backgroundColor !== 'rgba(0, 0, 0, 0)').length);
    check(bad.length === 0 && trope === 0, 'Highlight on STaM text: the STaM words have the original\'s group colours (Gen 1:1–1:7), the pointed none', { bad, trope });
    await shot(`${SHOTS}/m6/m6-gen-d2-stam-left-highlight-stam-a.png`, 'tikkun-stam-colours');
  });

  await section('D. Torah STaM', async () => {
    await open(page, `#${B}/0/KOHEN`, { hebrewFont: 'stam' });
    const d = await page.evaluate(() => ({ cols: document.querySelectorAll('.hebrew').length, stam: document.querySelectorAll('.hebrew.stam').length, vns: document.querySelectorAll('.hebrew .vn').length }));
    const c = (await copyOf(page, '.hebrew'))!;
    check(d.cols === 1 && d.stam === 1 && d.vns === 0 && norm(c) === stamString(defCopy) && isStamText(norm(c)),
      'Torah (STaM): one STaM column, no verse numbers; its copy is the STaM form of the default copy', { ...d, diff: firstDiff(norm(c), stamString(defCopy)) });
    await shot(`${SHOTS}/m6/m6-gen-d3-torah-stam-no-vowels-a.png`, 'torah-stam');
  });

  await section('E. stacking and Hebrew left', async () => {
    await open(page, `#${B}/0/KOHEN`, { stackGroups: true, showEnglish: true });
    const s = await page.evaluate(() => {
      const ls = [...document.querySelectorAll('.hebrew.stack > .line')].slice(0, 11);
      const txt = (l: Element) => [...l.querySelectorAll('.w')].map((w) => (w.querySelector('.tx') ?? w).textContent!.replace(/[^א-ת־ ]/g, '')).join(' ');
      return { lines: ls.map(txt), en: ls.map((l) => (l.nextElementSibling?.classList.contains('en-row') ? l.nextElementSibling.querySelectorAll('.en-ph').length : -1)) };
    });
    const want = ['בראשית ברא אלהים', 'את השמים ואת הארץ', 'והארץ היתה תהו ובהו', 'וחשך על־פני תהום', 'ורוח אלהים', 'מרחפת על־פני המים',
      'ויאמר אלהים יהי אור', 'ויהי־אור', 'וירא אלהים את־האור כי־טוב', 'ויבדל אלהים', 'בין האור ובין החשך'];
    check(JSON.stringify(s.lines) === JSON.stringify(want) && s.en.every((n) => n === 1), 'stacked: Gen 1:1–1:4 one phrase a line, its English chunk beside it', s);
    // compared without white space and verse numbers: the default's lines can break inside a maqaf compound
    check((await copyOf(page, '.hebrew'))!.replace(/[^֑-ת]/g, '') === defCopy.replace(/[^֑-ת]/g, ''),
      'stacked: the copy has every letter, vowel and accent of the default view', accents((await copyOf(page, '.hebrew'))!));
    await shot(`${GUIDE}/image060.jpg`, 'stacked');
    const leftOf = () => page.evaluate(() => {
      const line = document.querySelector('.hebrew .line')!.getBoundingClientRect();
      const en = (document.querySelector('.en-row') ?? document.querySelector('.english'))!.getBoundingClientRect();
      return { heb: [Math.round(line.left), Math.round(line.right)], en: [Math.round(en.left), Math.round(en.right)], ok: line.right <= en.left + 1 };
    });
    for (const [label, p] of [['stacked', { stackGroups: true }], ['lines', {}], ['flow', { lineBreaks: false }]] as const) {
      await open(page, `#${B}/0/KOHEN`, { ...p, showEnglish: true, hebrewLeft: true });
      const l = await leftOf();
      check(l.ok, `Hebrew on left (${label}): the Hebrew left of the English`, l);
      if (label === 'stacked') await shot(`${GUIDE}/image062.jpg`, 'stacked-hebrew-left');
      if (label === 'lines') await shot(`${GUIDE}/image071.jpg`, 'hebrew-left');
    }
    await open(page, `#${B}/0/KOHEN`, { showEnglish: true });
    const def = await leftOf();
    check(!def.ok && def.en[1] <= def.heb[0] + 1, 'control: by default the English is left of the Hebrew', def);
  });

  await section('F. font sizes', async () => {
    const size = (sel: string) => page.$eval(sel, (e) => getComputedStyle(e).fontSize);
    await open(page, `#${B}/0/KOHEN`, { lineBreaks: false, showEnglish: true });
    await page.hover('.see-wrap > button');
    await page.waitForSelector('.see-panel');
    await page.fill('input[name="hebrewSize"]', '40');
    await page.fill('input[name="xlatSize"]', '20');
    await page.waitForTimeout(150);
    const live = { heb: await size('.hebrew'), en: await size('.english') };
    await page.mouse.move(5, 1100);
    await open(page, `#${B}/0/KOHEN`, { hebrewSize: 40 });
    const preserve = await size('.hebrew');
    const fitted = await page.evaluate(() => (window as unknown as { __hebrewFit?: { px: number } }).__hebrewFit?.px ?? null);
    check(live.heb === '40px' && live.en === '20px' && fitted !== null && Math.abs(parseFloat(preserve) - (fitted * 40) / 30) < 0.02,
      'sizes apply as typed (Preserve off); under Preserve the Hebrew is the column fit × 40/30', { live, preserve, fitted });
    if (shots) { await open(page, `#${B}/0/KOHEN`, { lineBreaks: false, hebrewSize: 40, xlatSize: 20, showEnglish: true }); await shot(`${SHOTS}/m6/m6-whatyousee-panel.png`, 'sizes-40-20'); }
  });

  await section('G. music', async () => {
    const staff = async () => {
      await page.waitForSelector('.system .lyric', { timeout: 60000 });
      return page.evaluate(() => {
        const sys = [...document.querySelectorAll('.system')];
        const lyr = [...sys[0].querySelectorAll('.lyric')].map((t) => t.textContent!);
        // the staff draws only the systems near its view (Staff.tsx, tt-8hr): the blank ones count too
        return { systems: document.querySelectorAll('.staff-view > .system, .staff-view > .system-ph').length, he: document.querySelectorAll('.system .lyric.he').length, first: lyr.slice(0, 6),
          x: [...sys[0].querySelectorAll('.lyric')].slice(0, 6).map((t) => Math.round(Number(t.getAttribute('x')))) };
      });
    };
    await open(page, `#${B}/0/KOHEN`);
    const one = await staff();
    await open(page, `#${B}/0/KOHEN`, { musicSpaces: 5 });
    const five = await staff();
    check(five.systems > one.systems && five.x[5] > one.x[5], 'five spaces between words widen the staff (more systems, later lyrics)', { one: [one.systems, one.x], five: [five.systems, five.x] });
    await open(page, `#${B}/0/KOHEN`, { hebrewUnderMusic: true });
    const he = await staff();
    check(one.he === 0 && he.he > 100 && he.first.every((t) => /^[ְ-ת]*$/.test(t)), 'Hebrew under music: the lyrics are Hebrew syllables', he);
    if (shots) { await page.locator('.staff-pane').scrollIntoViewIfNeeded(); await sideBySide(browser, await page.locator('.staff-pane').screenshot(), `$TT_DATA_DIR/help/ViewOptions.fld/image003.png`, 'docs/evidence/m6p2-hebrew-under-music.png'); }
  });

  await section('H. no auto-popup', async () => {
    const hoverOpens = async (wrap: string, panel: string) => {
      await page.mouse.move(5, 1100);
      await page.waitForTimeout(100);
      await page.hover(`${wrap} > button`);
      await page.waitForTimeout(250);
      return !!(await page.$(panel));
    };
    await open(page, `#${B}/0/KOHEN`);
    const def = [await hoverOpens('.see-wrap', '.see-panel'), await hoverOpens('.hear-wrap', '.hear-panel')];
    await page.mouse.move(5, 1100);
    await open(page, `#${B}/0/KOHEN`, { noAutoPopup: true });
    const off = [await hoverOpens('.see-wrap', '.see-panel'), await hoverOpens('.hear-wrap', '.hear-panel')];
    await page.click('.see-wrap > button');
    await page.waitForTimeout(200);
    const click = !!(await page.$('.see-panel'));
    await page.mouse.move(5, 1100);
    await page.waitForTimeout(200);
    const closesOnLeave = !(await page.$('.see-panel'));
    await page.click('.see-wrap > button');
    await page.waitForTimeout(200);
    const reopened = !!(await page.$('.see-panel'));
    await page.click('.see-wrap > button');
    await page.waitForTimeout(200);
    const toggled = !(await page.$('.see-panel'));
    check(def.every(Boolean) && off.every((x) => !x) && click && closesOnLeave && reopened && toggled,
      "Don't auto-popup: hover opens neither panel (it does by default); a click opens, leaving closes (6nr 9d), a click closes",
      { def, off, click, closesOnLeave, reopened, toggled });
  });

  await browser.close();
  console.log(failures.length ? `\n${failures.length} FAILED:\n  ${failures.join('\n  ')}` : '\nall M6 part 2 checks passed');
  process.exit(failures.length ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(2); });
