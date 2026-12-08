// The cheap batch's visible changes, in one browser pass (branch `cheap`, docs/OBSERVED.md 2026-12-05 cheap batch):
//  1. About box (tt-f6r)  3. tutor test box outline on a group colour (tt-151)  tt-9rc paragraph size, same at both
//  widths  5. prayer staff: teal nusach symbols, red phrase bars, the selected syllable boxed  6. the 2009 edition's list
//  opens a 2009-only prayer. Usage: npx tsx scripts/cheap-batch-e2e.ts http://127.0.0.1:5187 <out-dir>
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

const browser = acknowledgeStyleNotices(await chromium.launch({ executablePath: findChromium() }));
async function page(w = 1600, h = 1200, prefs: Record<string, unknown> = {}): Promise<Page> {
  const p = await browser.newPage({ viewport: { width: w, height: h } });
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await p.addInitScript('window.__name = (f) => f;');
  await p.addInitScript((ex) => { const o = JSON.parse(localStorage.getItem('tt.prefs') ?? '{}'); localStorage.setItem('tt.prefs', JSON.stringify({ ...o, ...ex })); }, prefs);
  return p;
}
try {
  // 1. About
  {
    const p = await page();
    await p.goto(`${base}/?norecent#${encodeURIComponent("B'reisheet")}/0/KOHEN`);
    await p.waitForSelector('.hebrew .w', { timeout: 30000 });
    await p.click('.toolbar button.help'); // the Help menu (reference batch 17, 5c)
    await p.click('.help-menu [role="menuitem"]:has-text("About")');
    await p.waitForSelector('.tt-about');
    const t = await p.textContent('.tt-about') ?? '';
    check(/Ezra SIL/.test(t) && /Culmus/.test(t) && /TimGM6mb/.test(t) && /Research use only/.test(t), 'About lists fonts, Culmus offer, SoundFont, DECtalk', t.slice(0, 80));
    const hrefs = await p.$$eval('.tt-about a', (as) => as.map((a) => a.getAttribute('href')));
    for (const h of hrefs) { const r = await p.request.get(`${base}${h}`); check(r.ok(), `licence link ${h} is served`, r.status()); }
    await p.screenshot({ path: path.join(out, 'cheap-1-about.png') });
    await p.keyboard.press('Escape');
    check(await p.locator('.tt-about').count() === 0, 'Escape closes About');
    await p.close();
  }
  // 3. tutor box outline (2C with Highlight trope group colors on)
  {
    const p = await page(1600, 1200, { tropeColors: true });
    await p.goto(`${base}/?norecent#${encodeURIComponent("B'reisheet")}/0/KOHEN`);
    await p.waitForSelector('.hebrew .w', { timeout: 30000 });
    await p.click('.toolbar button:has-text("Tutor")');
    await p.waitForSelector('.tt-dialog');
    await p.screenshot({ path: path.join(out, 'cheap-3-dialog.png') });
    await p.click('.tt-dialog label:has-text("Torah Tutorial") input');
    await p.click('.tt-lessons label:has-text("Etnachta Phrases") input', { timeout: 10000 });
    await p.click('.tt-dialog button:has-text("Open")');
    await p.waitForSelector('.tutor .tt-page-body', { timeout: 15000 });
    await p.click('.tt-ctl.next');
    await p.waitForFunction(() => document.querySelector('.tutor')?.getAttribute('data-lesson') === 'The melody of Etnachta trope phrases');
    await p.click('.tt-ctl.next');
    await p.waitForSelector('.tt-line .tt-box', { timeout: 15000 });
    const sq = await p.$$eval('.tt-box', (bs) => bs.map((b) => ({ sel: b.classList.contains('sel'), grp: b.classList.contains('grp'), bg: getComputedStyle(b).backgroundColor,
      line: getComputedStyle(b.querySelector('.tt-sq')!).borderTopColor })));
    // white since 911df05 (tt-151 generalised, b7 shots; merge 092361c): the #fde5e0 of 2C-highlight-on.png was a ClearType fringe
    check(sq.length === 4 && sq[0].sel && sq[0].line === 'rgb(255, 255, 255)' && sq.slice(1).every((s) => s.line === 'rgb(0, 0, 0)'),
      '2C with colours: the selected box\'s outline white, the others black', sq);
    await p.locator('.tt-line').screenshot({ path: path.join(out, 'cheap-3-tutor-2c-outline.png') });
    await p.close();
  }
  // tt-9rc: Eichah at 28px, full width and beside the English pane
  {
    const sizes: number[] = [];
    for (const showEnglish of [false, true]) {
      const p = await page(1600, 1200, { showEnglish });
      await p.goto(`${base}/?norecent#Megillot/4/R1`);
      await p.waitForSelector('.hebrew .w', { timeout: 30000 });
      await p.evaluate(() => document.fonts.ready);
      sizes.push(await p.$eval('.hebrew', (h) => parseFloat(getComputedStyle(h).fontSize)));
      await p.screenshot({ path: path.join(out, `cheap-9rc-eichah${showEnglish ? '-english' : ''}.png`) });
      await p.close();
    }
    check(sizes[0] === 28 && sizes[1] === 28, 'Eichah 28px with and without the English pane (fixed, as the original)', sizes);
  }
  // 5. prayer staff (Shabbat Avot, demo item 5)
  {
    const p = await page(1024, 720, { styles: { Torah: 'Ashkenazic - Common Melody' }, prayerService: '00-0-TfTrDemo-NusachAshk.svc', prayerItem: 5 });
    await p.goto(`${base}/?norecent#~prayers`);
    await p.waitForSelector('.tf-staff svg.system', { timeout: 20000 });
    // what is read below, drawn (tt-kdb: a fixed 500 ms, not a state); 20 s, then judged as found
    await p.waitForFunction(() => !!document.querySelector('.tf-staff .staff-box') && !!document.querySelector('.tf-staff .lyric .nsym')
      && !!document.querySelector('.tf-staff .phrase-bar'), null, { timeout: 20000 }).catch(() => null);
    const st = await p.evaluate(() => ({
      nsym: [...document.querySelectorAll('.tf-staff .lyric .nsym')].map((t) => [t.textContent, getComputedStyle(t).fill]).slice(0, 4),
      bars: [...document.querySelectorAll('.tf-staff .phrase-bar')].map((l) => getComputedStyle(l).stroke).slice(0, 2),
      nbars: document.querySelectorAll('.tf-staff .phrase-bar').length,
      box: (() => { const b = document.querySelector('.tf-staff .staff-box'); return b ? Number(b.getAttribute('width')) : null; })(),
    }));
    check(st.nsym.length > 0 && st.nsym.every(([, f]) => f === 'rgb(0, 127, 127)'), 'nusach symbols teal', st.nsym);
    // #823005 since tt-uxo (the b8 6 ClearType pair read as one line); #c03005 from 979f209, #c03107 before
    check(st.nbars > 0 && st.bars.every((s) => s === 'rgb(130, 48, 5)'), 'red phrase bars drawn', { n: st.nbars, s: st.bars });
    check(st.box !== null && st.box < 40, 'the box covers one syllable ("A"), not "A-do-nai"', st.box);
    await p.screenshot({ path: path.join(out, 'cheap-5-prayer-staff.png') });
    await p.close();
  }
  // 6. the 2009 edition
  {
    const book = '2009 edition: prayers only in Tefillah Trainer 2.1 (UNVERIFIED)';
    const p = await page(1024, 720, { tefillah: { nusach: book }, prayerService: '', prayerItem: -1 });
    await p.goto(`${base}/?norecent#~prayers`);
    await p.waitForSelector('.tf', { timeout: 20000 });
    // the lists come with the services' data (tt-kdb: a fixed 1.5 s, not a state); 20 s, then judged as found
    await p.waitForFunction(() => [...document.querySelectorAll('select option')].some((o) => /2009\): prayers not in the 2014 data/.test(o.textContent ?? '')),
      null, { timeout: 20000 }).catch(() => null);
    const opts = await p.$$eval('select option', (os) => os.map((o) => o.textContent ?? ''));
    const label = opts.find((o) => /2009\): prayers not in the 2014 data/.test(o));
    check(!!label, 'the 2009 list is offered under the 2009 book', opts.filter((o) => /2009|Select/.test(o)));
    if (label) {
      const sel = p.locator('select', { has: p.locator('option', { hasText: label }) });
      await sel.selectOption({ label });
      await p.waitForFunction(() => document.querySelectorAll('.tf-list li, .tf-tree li, [role="treeitem"]').length > 30, null, { timeout: 20000 }).catch(() => null);
      const items = await p.$$eval('.tf-list li, .tf-tree li, [role="treeitem"]', (ls) => ls.map((l) => l.textContent?.trim() ?? ''));
      check(items.length > 30, 'its prayers are listed', items.slice(0, 6));
      // open the first (Ashrei 1, Study Minor: only in 2009), then one from "Not in a 2009 service"
      for (const nth of [0, -1]) {
        const btn = nth === 0 ? p.locator('button.tf-item').first() : p.locator('button.tf-item').last();
        const file = await btn.getAttribute('title');
        // this prayer shown, not the one before (the second used to pass on the first's words and fetch): its button
        // pressed, words shown (other than the last prayer's, if that was another), and its own file fetched from the 2009
        // folder (whenever: choosing the list may already have opened it)
        const was = await p.evaluate(() => ({ text: document.querySelector('.tf-heb')?.textContent ?? '',
          pressed: document.querySelector('button.tf-item[aria-pressed="true"]')?.getAttribute('title') ?? null }));
        await btn.click();
        const ok = await p.waitForFunction(({ was, file }) => {
          const t = document.querySelector('.tf-heb'), on = document.querySelector('button.tf-item[aria-pressed="true"]');
          const got = performance.getEntriesByType('resource').some((r) => decodeURIComponent(r.name).toLowerCase().includes(`tftr2009/prayers/${file!.toLowerCase()}`));
          return got && on?.getAttribute('title') === file && !!t?.querySelector('.tf-w') && (was.pressed === file || t.textContent !== was.text);
        }, { was, file }, { timeout: 15000 }).then(() => true, () => false);
        const asked = await p.evaluate((file) => performance.getEntriesByType('resource')
          .filter((r) => decodeURIComponent(r.name).toLowerCase().includes(`tftr2009/prayers/${file!.toLowerCase()}`)).length, file);
        check(ok && asked > 0, `a 2009-only prayer opens, fetched from /content/tftr2009 (${file})`, { ok, asked });
      }
      await p.screenshot({ path: path.join(out, 'cheap-6-2009-list.png') });
    }
    await p.close();
  }
  check(errors.length === 0, 'no console or page errors', errors.slice(0, 5));
} finally {
  await browser.close();
}
console.log(bad ? `${bad} FAILED` : 'all ok');
process.exit(bad ? 1 : 0);
