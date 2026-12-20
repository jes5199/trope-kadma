// Batch 8 fold-in (tt-5d9, branch door8) in one browser pass: 1 the picker's tie-breaks (3-Dec / 10-Dec-2026), 2 Export
// from the selected word (150 fresh, 146 from Gen 1:5, the Clear question), 3 the Gen 1:5 status note with underlines
// off, 4 the tutor staff in Hebrew with `],` / `].`, 5 no slur across a system break, 6 the 2.1 Ashrei staff (barlines,
// a phrase at a line start, dark-red bars). Screenshots for the eyeball check.
// Usage: npx tsx scripts/door8-e2e.ts http://127.0.0.1:5187 <out-dir>
import { chromium, type Page } from 'playwright-core';
import { acknowledgeStyleNotices } from './lib/e2e-prefs';
import { dumpOnThrow, netWatch } from './lib/e2e-diag';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

function findChromium(): string {
  const root = path.join(os.homedir(), '.cache/ms-playwright');
  for (const [dir, rel] of [['chromium_headless_shell-1243', 'chrome-headless-shell'], ['chromium-1243', 'chrome']]) {
    const base = path.join(root, dir);
    if (!fs.existsSync(base)) continue;
    for (const sub of fs.readdirSync(base)) { const exe = path.join(base, sub, rel); if (fs.existsSync(exe)) return exe; }
  }
  throw new Error(`no cached Chromium under ${root}`);
}
const base = process.argv[2] ?? 'http://127.0.0.1:5187';
const out = process.argv[3] ?? 'docs/evidence';
fs.mkdirSync(out, { recursive: true });
let bad = 0;
const check = (ok: boolean, what: string, detail?: unknown) => { console.log(ok ? 'PASS' : 'FAIL', what, detail === undefined ? '' : JSON.stringify(detail)); if (!ok) bad++; };
const errors: string[] = [];
const net: string[] = []; // failed requests, printed if the run throws (tt-tzgh)
const BR = encodeURIComponent("B'reisheet");
const letters = (s: string) => s.replace(/[^א-ת]/g, '');

const browser = acknowledgeStyleNotices(await chromium.launch({ executablePath: findChromium() }));
async function page(w = 1600, h = 1200, prefs: Record<string, unknown> = {}): Promise<Page> {
  const p = await browser.newPage({ viewport: { width: w, height: h } });
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  netWatch(p, net);
  await p.addInitScript('window.__name = (f) => f;');
  await p.addInitScript((ex) => { const o = JSON.parse(localStorage.getItem('tt.prefs') ?? '{}'); localStorage.setItem('tt.prefs', JSON.stringify({ ...o, ...ex })); }, prefs);
  return p;
}
const keyOf = (p: Page, word: string) => p.evaluate((wd) => {
  const ws = [...document.querySelectorAll<HTMLElement>('.hebrew [data-key]')];
  return ws.find((w) => (w.textContent ?? '').replace(/[^א-ת]/g, '') === wd)?.dataset.key ?? null;
}, word);
try {
  // 1. picker tie-breaks
  for (const [day, want] of [['2026-12-03', 'Vayeishev5-Dec-2026'], ['2026-12-10', 'Rosh Chodesh Tevet10-Dec-2026/11-Dec-2026']] as const) {
    const p = await page();
    await p.goto(`${base}/?norecent&today=${day}#${BR}/0/KOHEN`);
    await p.waitForSelector('.hebrew .w', { timeout: 30000 });
    await p.click('.toolbar button:has-text("Readings")');
    await p.waitForSelector('.sr-col:first-child .sr-row.on');
    const row = (await p.textContent('.sr-col:first-child .sr-row.on')) ?? '';
    check(row === want, `Readings on ${day} (B'reisheet open) selects ${want}`, row);
    await p.screenshot({ path: path.join(out, `d8-1-picker-${day}.png`) });
    await p.close();
  }
  // 2. Export from the selected word
  {
    const p = await page();
    await p.goto(`${base}/?norecent#${BR}/0/KOHEN`);
    await p.waitForSelector('.hebrew .w', { timeout: 30000 });
    await p.click('.toolbar button.export');
    await p.waitForSelector('.ex');
    await p.click('.ex-add');
    const s1 = await p.textContent('.ex-status');
    const sec1 = await p.$$eval('.ex-section', (r) => r.map((x) => x.textContent!.replace(/[+−]/g, '')));
    check(s1 === 'Exporting 150 tracks' && sec1[0] === 'Kohen', 'fresh: 150 tracks, Kohen first', [s1, sec1[0]]);
    await p.click('.ex-close');
    const k = await keyOf(p, 'לילה');
    check(!!k && k.startsWith('4.'), 'Gen 1:5 לילה found', k);
    await p.locator(`.hebrew [data-key="${k}"]`).first().click();
    await p.click('.toolbar button.export');
    await p.waitForSelector('.ex');
    let asked = '';
    p.once('dialog', (d) => { asked = d.message(); void d.accept(); });
    await p.click('.ex-clear');
    await p.click('.ex-add');
    const s2 = await p.textContent('.ex-status');
    const sec2 = await p.$$eval('.ex-section', (r) => r.map((x) => x.textContent!.replace(/[+−]/g, '')));
    await p.locator('.ex-section').first().locator('.ex-box').click();
    const t2 = await p.$$eval('.ex-track', (r) => r.slice(0, 2).map((x) => x.textContent));
    check(asked === 'Are you sure you want to delete all tracks?', 'Clear asks first', asked);
    check(s2 === 'Exporting 146 tracks' && sec2[0] === 'Levi' && t2[0] === 'GEN2:431', 'from Gen 1:5: 146 tracks, no Kohen node, Levi GEN2:4 = 31', [s2, sec2.slice(0, 2), t2]);
    await p.locator('.ex').screenshot({ path: path.join(out, 'd8-2-export-146.png') });
    await p.close();
  }
  // 3. the Gen 1:5 note with underlines off
  {
    const p = await page(1600, 1200, { underlineMelodies: false });
    await p.goto(`${base}/?norecent#${BR}/0/KOHEN`);
    await p.waitForSelector('.hebrew .w', { timeout: 30000 });
    const k = await keyOf(p, 'ויהיערב');
    if (k) await p.locator(`.hebrew [data-key="${k}"]`).first().click();
    const st = (await p.textContent('footer.status')) ?? '';
    check(!!k && st.startsWith("(GEN 1:5)  Trope: [On Simchat Torah: Chanted with 'Festive' melody.]  "), 'underlines off: the Gen 1:5 note still shows', st);
    await p.close();
  }
  // 4. the tutor staff in Hebrew: H18Sb
  {
    const p = await page(1600, 1200, { hebrewUnderMusic: true });
    await p.goto(`${base}/?norecent#${BR}/0/KOHEN`);
    await p.waitForSelector('.hebrew .w', { timeout: 30000 });
    await p.click('.toolbar button:has-text("Tutor")');
    await p.waitForSelector('.tt-dialog', { timeout: 15000 });
    await p.click('.tt-dialog label:has-text("Haftarah Tutorial") input');
    await p.click('.tt-lessons label:text-is("Blessing after Shabbat Haftarah reading") input');
    await p.click('.tt-dialog button:has-text("Open")');
    await p.waitForSelector('.tt-staff svg.system', { timeout: 30000 }).catch(() => {});
    const lyr = await p.$$eval('.tt-staff text.lyric', (t) => t.map((x) => x.textContent ?? ''));
    check(lyr.length > 0 && lyr.some((x) => /[א-ת]/.test(x)) && lyr.filter((x) => x.endsWith(',')).length >= 3,
      'tutor staff in Hebrew with `],` commas', { n: lyr.length, commas: lyr.filter((x) => x.endsWith(',')).slice(0, 4) });
    await p.screenshot({ path: path.join(out, 'd8-4-tutor-hebrew.png') });
    await p.close();
  }
  // 5. no slur across a system break (B'reisheet Kohen; widths tried until a system starts inside a melisma)
  {
    let met = { w: 0, startsCont: 0, slurFromEdge: 0, systems: 0 };
    for (let w = 1600; w >= 900 && !met.startsCont; w -= 23) {
      const p = await page(w, 1200);
      await p.goto(`${base}/?norecent#${BR}/0/KOHEN`);
      await p.waitForSelector('.staff-pane svg.system', { timeout: 30000 });
      const r = await p.evaluate(() => {
        const syss = [...document.querySelectorAll('.staff-pane svg.system')];
        let startsCont = 0, slurFromEdge = 0;
        for (const s of syss) {
          // the system's left-most lyric is the extender "__": it starts with a continuation note
          const lyr = [...s.querySelectorAll('text.lyric')].map((t) => ({ x: Number(t.getAttribute('x')), t: t.textContent ?? '' })).sort((a, b) => a.x - b.x);
          const heads = [...s.querySelectorAll('ellipse')].map((e) => Number(e.getAttribute('cx'))).sort((a, b) => a - b);
          if (heads.length && lyr[0]?.t === '__') {
            startsCont++;
            const slurs = [...s.querySelectorAll('path.slur')].map((x) => Number((x.getAttribute('d') ?? '').match(/^M\s*([\d.]+)/)?.[1]));
            if (slurs.some((x) => Math.abs(x - heads[0]) < 12)) slurFromEdge++;
          }
        }
        return { systems: syss.length, startsCont, slurFromEdge };
      });
      met = { w, ...r };
      if (r.startsCont) await p.screenshot({ path: path.join(out, 'd8-5-staff.png') });
      await p.close();
    }
    check(met.startsCont > 0 && met.slurFromEdge === 0, 'no slur from the left edge of a system that starts inside a melisma (the case met)', met);
  }
  // 6. the 2.1 Ashrei staff
  {
    const p = await page(1600, 1200, { prayerService: '00-0-TfTrDemo-NusachAshk.svc', prayerItem: 3 });
    await p.goto(`${base}/?norecent#~prayers`);
    await p.waitForSelector('.tf-staff svg.system', { timeout: 20000 });
    await p.waitForTimeout(500);
    const r = await p.evaluate(() => {
      const syss = [...document.querySelectorAll('.tf-staff svg.system')];
      const colors = new Set([...document.querySelectorAll('.phrase-bar')].map((b) => getComputedStyle(b).stroke));
      const bars = syss.reduce((n, s) => n + s.querySelectorAll('.bars line').length, 0);
      return { systems: syss.length, colors: [...colors], bars };
    });
    check(r.bars > 10 && r.colors.length === 1 && r.colors[0] === 'rgb(130, 48, 5)', 'Ashrei: staff barlines drawn; phrase bars one dark red', r);
    await p.screenshot({ path: path.join(out, 'd8-6-ashrei.png') });
    await p.close();
  }
} catch (e) {
  dumpOnThrow(errors, net);
  throw e;
} finally {
  await browser.close();
}
check(!errors.length, 'no console errors', errors.slice(0, 5));
console.log(bad ? `${bad} FAIL` : 'ALL PASS');
process.exit(bad ? 1 : 0);
