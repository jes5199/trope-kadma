// Prayers mode (tt-co6) end to end over the parts only unit-tested before: the prayer staff (beside
// shots/tef21/demo-shabbat-avot.png), the Preferences' "spaces between words in music", the Motifs tab, Printing
// (Hebrew, music, motifs: each prints pages, only its own part), and the Calendar setting the season and special day.
// Writes screenshots and PDFs to <outDir>; exits non-zero on any failed check or console error.
// Usage: nice -19 npx vite --port 5187 --strictPort --host 127.0.0.1 &
//        nice -19 npx tsx scripts/prayers-e2e.ts [baseUrl] <outDir>
import { chromium, type Page } from 'playwright-core';
import { acknowledgeStyleNotices } from './lib/e2e-prefs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

function findChromium(): string {
  const root = path.join(os.homedir(), '.cache/ms-playwright');
  for (const [dir, rel] of [['chromium_headless_shell-1243', 'chrome-headless-shell'], ['chromium-1243', 'chrome']]) {
    const base = path.join(root, dir);
    if (!fs.existsSync(base)) continue;
    for (const sub of fs.readdirSync(base)) {
      const exe = path.join(base, sub, rel);
      if (fs.existsSync(exe)) return exe;
    }
  }
  throw new Error(`no cached Chromium under ${root}`);
}

const args = process.argv.slice(2);
const base = args.length > 1 ? args[0] : 'http://127.0.0.1:5187';
const out = args[args.length - 1];
fs.mkdirSync(out, { recursive: true });
const DEMO = '00-0-TfTrDemo-NusachAshk.svc';

let bad = 0;
const check = (ok: boolean, what: string, detail?: unknown) => {
  console.log(ok ? 'ok  ' : 'FAIL', what, detail === undefined ? '' : JSON.stringify(detail));
  if (!ok) bad++;
};
const pdfPages = (buf: Buffer) => (buf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) ?? []).length;

async function open(browser: import('playwright-core').Browser, item: number, extra: Record<string, unknown> = {}): Promise<Page> {
  const page = await browser.newPage({ viewport: { width: 1024, height: 720 } });
  page.on('console', (m) => { if (m.type() === 'error') { console.log('console:', m.text()); bad++; } });
  page.on('pageerror', (e) => { console.log('pageerror:', e.message); bad++; });
  // tsx's keepNames wraps named functions in __name(); the page has none
  await page.addInitScript('window.__name = (f) => f;');
  await page.addInitScript(([svc, it, ex]) => {
    const p = JSON.parse(localStorage.getItem('tt.prefs') ?? '{}');
    localStorage.setItem('tt.prefs', JSON.stringify({ ...p, styles: { Torah: 'Ashkenazic - Common Melody' }, prayerService: svc, prayerItem: it, ...ex }));
    // window.print is recorded, not run: the test prints with page.pdf() while the print classes are on
    (window as unknown as { __printed: number }).__printed = 0;
    window.print = () => { (window as unknown as { __printed: number }).__printed++; };
  }, [DEMO, item, extra] as const);
  await page.goto(`${base}/?norecent#~prayers`);
  await page.waitForSelector('.tf-heb .tf-w', { timeout: 20000 });
  await page.waitForTimeout(400);
  return page;
}

const browser = acknowledgeStyleNotices(await chromium.launch({ executablePath: findChromium() }));
try {
  // 1. The prayer staff (Shabbat Avot, as demo-shabbat-avot.png)
  const page = await open(browser, 5);
  await page.waitForSelector('.tf-staff svg.system', { timeout: 10000 });
  const staff = await page.evaluate(() => ({
    systems: document.querySelectorAll('.tf-staff .system, .tf-staff .system-ph').length,
    heads: document.querySelectorAll('.tf-staff ellipse').length,
    lyrics: [...document.querySelectorAll('.tf-staff text')].map((t) => t.textContent).filter((t) => t && /[a-z]/i.test(t)).slice(0, 12),
    box: !!document.querySelector('.tf-staff .staff-box'),
    labels: [...document.querySelectorAll('.tf-staff text')].map((t) => t.textContent).filter((t) => /^\d+:\d+$/.test(t ?? '')),
  }));
  check(staff.systems > 0 && staff.heads > 20, 'staff drawn', staff);
  check(staff.lyrics[0] === '◁A', 'staff lyric starts "◁A-do-nai" (the nusach symbol before the syllable, as the shot)', staff.lyrics.slice(0, 6));
  check(!staff.labels.length, 'no verse labels on the prayer staff (the shot has none)', staff.labels.slice(0, 4));
  check(staff.box, 'staff highlights the selected word');
  await page.screenshot({ path: path.join(out, 'staff-shabbat-avot.png') });
  // a click on the staff selects the word in the text
  const words = await page.$$('.tf-staff rect.hit');
  if (words.length > 3) {
    await words[3].click();
    await page.waitForTimeout(200);
    const k = await page.evaluate(() => document.querySelector('.tf-syl.hi')?.closest('.tf-w')?.getAttribute('data-key'));
    check(!!k && k !== '0.0', 'a staff click moves the text highlight', k);
  }

  // 2. Preferences: "Number of spaces to add between words in music" widens the staff
  const width = () => page.evaluate(() => [...document.querySelectorAll('.tf-staff svg.system')].reduce((a, s) => a + Number(s.getAttribute('width')), 0) / Math.max(1, document.querySelectorAll('.tf-staff svg.system').length));
  const lastWordX = () => page.evaluate(() => { const r = [...document.querySelectorAll('.tf-staff svg.system')][0]?.querySelectorAll('rect.hit'); return r?.length ? Number(r[r.length - 1].getAttribute('x')) / r.length : 0; });
  void width;
  const before = await lastWordX();
  await page.getByRole('tab', { name: 'Preferences' }).click();
  await page.getByLabel('Number of spaces to add between words in music').fill('5');
  await page.waitForTimeout(300);
  const after = await lastWordX();
  check(after > before * 1.1, 'music spaces widen the words on the staff', { before, after });

  // 3. Motifs tab
  await page.getByRole('tab', { name: 'Motifs' }).click();
  await page.waitForSelector('.tf-motifs', { timeout: 5000 });
  try { await page.waitForSelector('.tf-motif-staff svg.system', { timeout: 10000 }); } catch { /* reported below */ }
  const motifs = await page.evaluate(() => ({
    name: document.querySelector('.tf-motif-name')?.textContent,
    msg: [...document.querySelectorAll('.tf-motifs .tf-msg')].map((x) => x.textContent),
    systems: document.querySelectorAll('.tf-motif-staff .system, .tf-motif-staff .system-ph').length,
    heads: document.querySelectorAll('.tf-motif-staff ellipse').length,
    labels: [...document.querySelectorAll('.tf-motif-staff text')].map((t) => t.textContent).filter((t) => /^\d+:\d+$/.test(t ?? '')),
    lyrics: [...document.querySelectorAll('.tf-motif-staff text')].map((t) => t.textContent).filter((t) => t && !/^[𝄞]$/u.test(t)).slice(0, 20),
  }));
  check(!!motifs.name && motifs.systems > 0 && motifs.heads > 5 && !motifs.msg.length && !motifs.labels.length, 'Motifs tab draws the motif file', motifs);
  await page.screenshot({ path: path.join(out, 'motifs-tab.png') });
  await page.getByRole('tab', { name: 'Prayers' }).click();

  // 4. Printing: each button prints pages showing only its part
  await page.getByRole('tab', { name: 'Printing' }).click();
  for (const [btn, kind, shows, hides] of [
    ['Print Hebrew', 'hebrew', '.tf-text', ['.tf-staff', '.tf-nav', '.tf-top']],
    ['Print Prayer Music', 'music', '.tf-staff', ['.tf-text', '.tf-nav', '.tf-top', '.tf-prevnext', '.tf-staff .staff-box']],
    ['Print Motifs', 'motifs', '.tf-motifs', ['.tf-main', '.tf-top', '.tf-service']],
  ] as const) {
    const n0 = await page.evaluate(() => (window as unknown as { __printed: number }).__printed);
    await page.getByRole('button', { name: btn }).click();
    await page.waitForTimeout(600);
    const st = await page.evaluate((k) => ({ printed: (window as unknown as { __printed: number }).__printed, cls: document.querySelector('.tf')!.className, k }), kind);
    check(st.printed === n0 + 1 && st.cls.includes(`tf-print-${kind}`), `${btn} calls print with its class`, st);
    await page.emulateMedia({ media: 'print' });
    const vis = await page.evaluate(([s, h]) => {
      const seen = (q: string) => { const e = document.querySelector(q) as HTMLElement | null; return !!e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().height > 0; };
      return { shows: seen(s), hidden: (h as readonly string[]).filter((q) => seen(q)) };
    }, [shows, hides] as const);
    check(vis.shows && !vis.hidden.length, `${btn} prints only its part`, vis);
    await page.screenshot({ path: path.join(out, `print-${kind}.png`), fullPage: true });
    const pdf = await page.pdf({ path: path.join(out, `print-${kind}.pdf`), format: 'Letter' });
    const pages = pdfPages(pdf);
    check(pages >= 1, `${btn} produces pages`, { pages, bytes: pdf.length });
    await page.emulateMedia({ media: 'screen' });
    await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
    await page.waitForTimeout(200);
    const cls = await page.evaluate(() => document.querySelector('.tf')!.className);
    check(!cls.includes('tf-print-'), `${btn}: the print class is cleared after printing`, cls);
  }
  if (await page.$('.tf-motifs')) await page.getByRole('tab', { name: 'Prayers' }).click();

  // 5. Calendar sets the season and special day
  await page.getByRole('tab', { name: 'Prayer options' }).click();
  const opts = () => page.evaluate(() => ({
    season: (document.querySelector('.tf-options .season select') as HTMLSelectElement | null)?.value,
    day: (document.querySelector('.tf-options .day select') as HTMLSelectElement | null)?.value,
  }));
  const calendarDay = async (y: number, m: number, d: number) => {
    await page.getByRole('button', { name: 'Calendar' }).click();
    await page.waitForSelector('.cal', { timeout: 5000 });
    const M3 = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const want = y * 12 + m;
    const shown = async () => {
      const t = await page.evaluate(() => document.querySelector('.cal-grid')?.getAttribute('aria-label') ?? '');
      const [mn, yy] = t.split(' ');
      return Number(yy) * 12 + M3.indexOf(mn.slice(0, 3)) + 1;
    };
    for (let i = 0; i < 40 && (await shown()) !== want; i++) {
      await page.getByRole('button', { name: (await shown()) < want ? 'Next month' : 'Previous month' }).click();
    }
    const title = await page.evaluate(() => document.querySelector('.cal-grid')?.getAttribute('aria-label') ?? '');
    if ((await shown()) !== want) check(false, `Calendar reaches ${m}/${y}`, title);
    await page.locator(`.cal-cell[data-day="${d}"]`).first().click();
    const sel = await page.evaluate(() => document.querySelector('.cal-cell.on')?.textContent);
    console.log('     calendar day:', sel);
    const open = page.getByRole('button', { name: 'Use this day' });
    const enabled = await open.isEnabled();
    if (enabled) await open.click(); else await page.getByRole('button', { name: 'Close' }).click();
    await page.waitForTimeout(200);
    return enabled;
  };
  for (const [y, m, d, season, day, what] of [
    [2026, 12, 7, 'Late Winter', 'Chanukah', 'a Chanukah weekday (Mon 7 Dec 2026)'],
    [2026, 12, 2, 'Early Winter', 'No', 'a plain weekday (Wed 2 Dec 2026)'],
    [2027, 4, 22, 'Summer', 'Pesach', 'Pesach (Thu 22 Apr 2027)'],
    [2027, 3, 23, 'Late Winter', 'Purim', 'Purim (Tue 23 Mar 2027)'],
  ] as const) {
    const enabled = await calendarDay(y, m, d);
    const o = await opts();
    check(enabled && !!o.season?.startsWith(season) && o.day === day, `Calendar on ${what} sets ${season} / ${day}`, { enabled, ...o });
  }
  await page.getByRole('button', { name: 'Calendar' }).click();
  await page.waitForSelector('.cal');
  await page.screenshot({ path: path.join(out, 'calendar.png') });
  await page.keyboard.press('Escape');
  await page.close();
} finally {
  await browser.close();
}
console.log(bad ? `${bad} failed` : 'all ok');
process.exit(bad ? 1 : 0);
