// Side-by-sides and the E2E check for beads tt-en6 (the colour table, Shalshelet, End of Book, Psalm 1) and tt-z63
// (Isaiah 66:18, Song 8:13), docs/OBSERVED.md "tt-en6 / tt-z63": ours beside the reference's shots (shots/en6, shots/c9c),
// written to docs/evidence/en6-*.png and z63-*.png; checks print PASS/FAIL and the exit code is the verdict.
// Usage: start a dev server (nice -19 npx vite --port 5197 --strictPort --host 127.0.0.1), then
//   nice -19 npx tsx scripts/en6-shots.ts [baseUrl]
import { chromium, type Browser, type Page } from 'playwright-core';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { COLOR_NAMES, MARK_RGB } from '../src/core/tropes/colors';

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

const base = process.argv[2] ?? 'http://127.0.0.1:5197';
const E6 = '$TT_HANDOFF/shots/en6', SC = '$TT_HANDOFF/shots/c9c';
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
const bare = (s: string) => s.replace(/[^א-ת]/g, '');
async function wordKey(page: Page, vi: number, word: string): Promise<string> {
  const key = await page.evaluate(([vi, word]) => {
    for (const w of document.querySelectorAll<HTMLElement>('.hebrew .w[data-key]')) {
      const [v] = (w.dataset.key ?? '').split('.').map(Number);
      if (v === vi && ((w.querySelector('.tx') ?? w).textContent ?? '').replace(/[^א-ת]/g, '') === word) return w.dataset.key;
    }
    return null;
  }, [vi, bare(word)] as const);
  if (!key) throw new Error(`no word ${word} in verse ${vi}`);
  return key;
}
async function clickWord(page: Page, vi: number, word: string) {
  await page.click(`.hebrew .w[data-key="${await wordKey(page, vi, word)}"]`);
  await page.waitForTimeout(250);
}
const scrollTo = async (page: Page, key: string) => {
  await page.evaluate((k) => document.querySelector(`.hebrew .w[data-key="${k}"]`)?.scrollIntoView({ block: 'center' }), key);
  await page.waitForTimeout(250);
};
const nameOf = (bg: string) => {
  const m = /rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)/.exec(bg);
  if (!m || m[4] === '0') return 'W';
  const c = [Number(m[1]), Number(m[2]), Number(m[3])];
  const n = Object.entries(COLOR_NAMES).find(([, v]) => v.every((x, i) => x === c[i]))?.[0];
  return ({ White: 'W', Aqua: 'A', Fuchsia: 'F', Yellow: 'Y', Blue: 'B', Gray: 'G' } as Record<string, string>)[n ?? ''] ?? `?${c.join(',')}`;
};
/** "word:colour" for the words of verse vi (data-key order). */
const verseFill = async (page: Page, vi: number) => (await page.$$eval(`.hebrew .w[data-key^="${vi}."]`, (els) =>
  els.filter((e) => /[א-ת]/.test(e.textContent ?? '')).map((e) => ({ w: Number((e as HTMLElement).dataset.key!.split('.')[1]),
    t: ((e.querySelector('.tx') ?? e).textContent ?? '').replace(/[^א-ת־]/g, ''), bg: getComputedStyle(e).backgroundColor }))
    .sort((a, b) => a.w - b.w))).map((x) => `${x.t}:${nameOf(x.bg)}`).join(' ');
const greys = (page: Page) => page.evaluate(() => ({
  heb: [...document.querySelectorAll<HTMLElement>('.hebrew .w[data-key]')].filter((w) => /229, 229, 229|200, 200, 200/.test(w.style.background))
    .map((w) => (w.querySelector('.tx') ?? w).textContent!.replace(/[^א-ת־]/g, '')).join(' '),
  en: [...document.querySelectorAll<HTMLElement>('.en-ph.cur')].map((e) => e.textContent!.trim()).join(' '),
}));
async function countPixels(page: Page, sel: string, rgb: readonly number[], tol = 30): Promise<number> {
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
  try {
    // ---- tt-en6 1: Show details, the drop-down
    await open(page, "#B'reisheet/0/KOHEN");
    await page.click('.toolbar button:has-text("What you see")');
    await page.waitForSelector('.see-panel', { timeout: 5000 });
    await page.click('.see-details');
    const t = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.see-table .see-color')].map((l) => {
      const s = l.querySelector('select')!;
      return { label: l.querySelector('span')!.textContent, shown: s.selectedOptions[0]?.textContent,
        menu: [...s.options].filter((o) => !o.hidden).map((o) => o.textContent).join(',') };
    }));
    check(t.map((x) => `${x.label} ${x.shown}`).join('|') === 'Sof Pasuk Aqua|Etnachta Fuchsia|Zakef Katon Yellow|Revia White|Tevir White|Segol White|Geresh White|Gershayim White|Telisha Gedola White|Zakef Gadol White|Pazer White|Shalshelet White|Karne Fara White|End of Aliyah Blue|End of Book Gray',
      'Show details: the 15 slots and their defaults (1-color-details)', t.map((x) => `${x.label} ${x.shown}`));
    const MENU = 'White,Aqua,Fuchsia,Purple,Pink,Red,Yellow,Blue,Orange,Salmon,Green,Gray';
    check(t.every((x) => x.menu === MENU), 'every drop-down lists the 12 names in order (2-color-dropdown-open)', t[13].menu);
    const btns = await page.$$eval('.see-palettes button', (bs) => bs.map((b) => b.textContent).join('|'));
    check(btns === 'Use Version 5 color defaults|Use five default colors|Use ten default colors', 'the three buttons', btns);
    await shot(path.join(E6, '1-color-details.png'), 'en6-1-color-details');
    await page.mouse.move(800, 1100);

    // ---- tt-en6 2: Shalshelet, Gen 39:8 (Vayeishev Shishi, 39:7-39:23), highlight + pausal
    await open(page, '#Vayeishev/0/SHISHI', { tropeColors: true, pausalColors: true });
    const f398 = await verseFill(page, 1);
    check(f398.startsWith('וימאן:W ויאמר:Y'), 'Gen 39:8: וימאן has no box (White)', f398);
    const kSh = await wordKey(page, 1, 'וימאן');
    const red = await countPixels(page, `.hebrew .w[data-key="${kSh}"]`, MARK_RGB.red);
    check(red >= 6, 'Gen 39:8: the shalshelet mark is red', { red });
    await scrollTo(page, kSh);
    await shot(path.join(E6, '3-vayeishev-shishi-gen39-8-shalshelet.png'), 'en6-3-gen39-8-shalshelet');

    // ---- tt-en6 3: End of Book, Gen 50:26 (Vaychi Maftir 50:23-50:26)
    await open(page, '#Vaychi/0/MAFTIR', { tropeColors: true, pausalColors: true });
    const f5025 = await verseFill(page, 2), f5026 = await verseFill(page, 3);
    check(f5026 === 'וימת:Y יוסף:Y בן־מאה:F ועשר:F שנים:F ויחנטו:Y אתו:Y ויישם:G בארון:G במצרים:G', 'Gen 50:26: the last group Gray, the others keep theirs', f5026);
    check(f5025 === 'וישבע:Y יוסף:Y את־בני:F ישראל:F לאמר:F פקד:Y יפקד:Y אלהים:Y אתכם:Y והעלתם:A את־עצמתי:A מזה:A', 'Gen 50:25 keeps its colours', f5025);
    await scrollTo(page, await wordKey(page, 3, 'וימת'));
    await shot(path.join(E6, '4b-vaychi-gen50-26-context.png'), 'en6-4b-gen50-26-end-of-book');

    // ---- tt-en6 4: Psalm 1 (the chapter tab), highlight + pausal
    await open(page, '#Tehillim%20by%20Chapter/0/R1', { tropeColors: true, pausalColors: true });
    const ps: string[] = [];
    for (let v = 0; v < 6; v++) ps.push((await verseFill(page, v)).split(' ').filter((x) => !x.endsWith(':W')).join(' '));
    check(JSON.stringify(ps) === JSON.stringify(['לא:F עמד:F ישב:A', 'יומם:A ולילה:A', 'ועלהו:F לא־יבול:F יצליח:A', 'לא־כן:F הרשעים:F אשר־תדפנו:A רוח:A',
      'במשפט:F בעדת:A צדיקים:A', 'דרך:F צדיקים:F תאבד:B']), 'Psalm 1: the filled words (5-psalm1-f1..f6)', ps);
    await clickWord(page, 0, 'אשרי');
    await shot(path.join(E6, '5-psalm1-highlight-pausal.png'), 'en6-5-psalm1');
    await scrollTo(page, await wordKey(page, 5, 'תאבד'));
    await shot(path.join(E6, '5-psalm1-f6.png'), 'en6-5-psalm1-f6');

    // ---- tt-z63: Isaiah 66:18 (Noach, Shabbat Rosh Chodesh haftarah, 66:1-24: verse 17), English on
    await open(page, '#Noach/12/R1', { showEnglish: true });
    const steps: [string, string, string][] = [
      ['ואנכי', 'ואנכי מעשיהם ומחשבתיהם', '18: For I know their works and their thoughts:'],
      ['לקבץ', 'באה לקבץ את־כל־הגוים והלשנות', 'the time comes, that I will gather all nations and languages;'],
      ['ובאו', 'ובאו וראו את־כבודי', 'and they shall come, and shall see My glory.'],
    ];
    for (const [w, heb, en] of steps) {
      await clickWord(page, 17, w);
      const g = await greys(page);
      check(g.heb === heb && g.en === en, `Isaiah 66:18 ${w}: phrase and span (c9c/isaiah66-18)`, g);
    }
    await clickWord(page, 17, 'לקבץ');
    await scrollTo(page, await wordKey(page, 17, 'לקבץ'));
    await shot(path.join(SC, 'isaiah66-18/t004.png'), 'z63-isaiah66-18-t004');

    // ---- tt-z63: Song 8:13 (Megillot / Shir HaShirim, Ch. 8: verse 12)
    await open(page, '#Megillot/2/R1.8', { showEnglish: true });
    await clickWord(page, 12, 'היושבת');
    let g = await greys(page);
    check(g.heb === 'היושבת בגנים' && g.en === '13: You who dwell in the gardens,', 'Song 8:13 היושבת: phrase and span (c9c/song8-13 t000)', g);
    await shot(path.join(SC, 'song8-13/t000.png'), 'z63-song8-13-t000');
    await clickWord(page, 12, 'מקשיבים');
    g = await greys(page);
    check(g.heb === 'חברים מקשיבים לקולך השמיעני' && g.en === 'with friends in attendance, let me hear your voice!', 'Song 8:13 מקשיבים: the second span', g);
    // the side observation: v6's English pane repeats 8:13 after 8:14 (no Hebrew). Ours: recorded, not matched
    const repeat = await page.evaluate(() => document.body.textContent!.split('You who dwell in the gardens').length - 1);
    console.log(`INFO Song 8: "You who dwell in the gardens" appears ${repeat} time(s) in our English (v6: 2)`);
    check(errors.length === 0, 'no page errors', errors);
  } finally {
    await browser.close();
  }
  console.log(failures.length ? `${failures.length} FAILED` : 'ALL PASS');
  process.exit(failures.length ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
