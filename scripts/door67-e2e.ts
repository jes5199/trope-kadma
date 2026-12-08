// Batch 6+7 fold-in (tt-6df, branch door67) in one browser pass: 1 Readings opens on today's row (5-Dec-2026: Chanukah),
// 3 prayers (Calendar view-only + port-only button, Motifs mode name, phrase bars), 4 the start-up About box (?splash),
// 6 Eichah's paragraph size at 20/30/40, 7 Gen 2:7 / 1:30 doubled telisha (screenshots), 8 Gen 1:5 status-bar note.
// Usage: npx tsx scripts/door67-e2e.ts http://127.0.0.1:5187 <out-dir>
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
const BR = encodeURIComponent("B'reisheet");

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
  // 1. Readings on 5-Dec-2026, B'reisheet open: Chanukah row, first open and after Cancel
  {
    const p = await page();
    await p.goto(`${base}/?norecent&today=2026-12-05#${BR}/0/KOHEN`);
    await p.waitForSelector('.hebrew .w', { timeout: 30000 });
    const rows: string[] = [];
    for (let i = 0; i < 2; i++) {
      await p.click('.toolbar button:has-text("Readings")');
      await p.waitForSelector('.sr-col:first-child .sr-row.on');
      rows.push((await p.textContent('.sr-col:first-child .sr-row.on')) ?? '');
      if (i === 0) await p.screenshot({ path: path.join(out, 'd67-1-readings.png') });
      await p.click('button:has-text("Cancel")');
    }
    check(rows.every((r) => r === 'Chanukah5-Dec-2026 > 12-Dec-2026'), 'Readings opens on Chanukah 5-Dec-2026 (first open, after Cancel)', rows);
    await p.close();
  }
  // 3. prayers: Motifs name, phrase bars, Calendar view-only
  {
    const p = await page(1024, 720, { prayerService: '00-0-TfTrDemo-NusachAshk.svc', prayerItem: 2 });
    await p.goto(`${base}/?norecent#~prayers`);
    await p.waitForSelector('.tf-staff svg.system', { timeout: 20000 });
    await p.waitForTimeout(500);
    const bars = await p.evaluate(() => {
      // the first system with a phrase end: since the staff fills item by item (tt-3k0, 43665d8) and a phrase-end rest
      // moves with its phrase (979f209, b8 6/7), the first system at 1024 px holds no phrase end (tt-g6v)
      const all = [...document.querySelectorAll('.tf-staff svg.system')];
      const sys = all.find((s) => s.querySelector('.phrase-bar')) ?? all[0];
      const bar = sys.querySelector('.phrase-bar');
      const bx = bar ? Number(bar.getAttribute('x1')) : null;
      const lyr = [...sys.querySelectorAll('text.lyric')].map((t) => ({ x: (t as SVGTextElement).getBBox().x, t: t.textContent }));
      const next = bx === null ? null : lyr.filter((l) => l.x > bx).sort((a, b) => a.x - b.x)[0];
      return { n: sys.querySelectorAll('.phrase-bar').length, bx, next };
    });
    check(bars.n > 0 && !!bars.next && bars.next.x - (bars.bx ?? 0) < 12, 'a phrase bar just left of the next phrase\'s first lyric', bars);
    await p.screenshot({ path: path.join(out, 'd67-3-prayer-staff.png') });
    await p.getByRole('tab', { name: 'Motifs' }).click();
    await p.waitForTimeout(800);
    const name = await p.$$eval('.tf-motif-name > span', (s) => s.map((x) => x.textContent));
    check(name[0] === 'Weekday Amidah Mode' && name[1] === "(Pentatonic - Amidah L'Chol)", 'Motifs mode name in two lines', name);
    await p.screenshot({ path: path.join(out, 'd67-3-motifs.png') });
    await p.getByRole('tab', { name: 'Prayers' }).click();
    const before = await p.$$eval('.tf-options select', (s) => s.map((x) => (x as HTMLSelectElement).value));
    await p.getByRole('button', { name: 'Calendar' }).click();
    await p.waitForSelector('.cal');
    await p.locator('.cal-cell[data-day="10"]').first().dblclick();
    await p.waitForTimeout(200);
    const still = await p.locator('.cal').count();
    const btn = (await p.textContent('.cal-act.ours')) ?? '';
    await p.screenshot({ path: path.join(out, 'd67-3-calendar.png') });
    await p.getByRole('button', { name: 'Close' }).click();
    const after = await p.$$eval('.tf-options select', (s) => s.map((x) => (x as HTMLSelectElement).value));
    check(still === 1 && JSON.stringify(before) === JSON.stringify(after) && btn === 'Use this day (port only)', 'Calendar view-only: a double-click changes nothing; port-only button shown', { still, btn, before, after });
    await p.close();
  }
  // 4. start-up About box
  {
    // Timed in the page, from the box's own appearance (tt-kdb: timed from goto, the page's load counted too, it read
    // 11.2 s under sweep load). It stays SPLASH_MIN_MS (7 s) and goes once that is up AND the reading is shown
    // (Splash.tsx): gone no sooner than 7 s after it appeared, and within GO_MS of the later of the two, not counting
    // the page's long tasks meanwhile (under load the reading's first layout holds the main thread for seconds, 1.1 s
    // with 3 burners). Escape and a click come while it must stay (before its 7 s), so "not dismissed" is never a race.
    type Sp = { on?: number; off?: number; words?: number; input?: number; busy: [number, number][] };
    const p = await page();
    await p.addInitScript(() => {
      const w = window as unknown as { __splash: Sp };
      const s: Sp = w.__splash = { busy: [] };
      new PerformanceObserver((l) => { for (const e of l.getEntries()) s.busy.push([e.startTime, e.startTime + e.duration]); })
        .observe({ type: 'longtask', buffered: true });
      new MutationObserver(() => {
        const now = performance.now(), here = !!document.querySelector('.tt-splash');
        if (here && s.on === undefined) s.on = now;
        if (!here && s.on !== undefined && s.off === undefined) s.off = now;
        if (s.words === undefined && document.querySelector('.hebrew .w')) s.words = now;
      }).observe(document, { childList: true, subtree: true });
      addEventListener('keydown', () => { s.input ??= performance.now(); }, true);
    });
    await p.goto(`${base}/?norecent&splash#${BR}/0/KOHEN`);
    await p.waitForSelector('.tt-splash', { state: 'attached', timeout: 15000 });
    await p.keyboard.press('Escape');
    await p.mouse.click(800, 600);
    const at2 = await p.locator('.tt-splash').count();
    await p.waitForSelector('.hebrew .w', { timeout: 30000 });
    await p.screenshot({ path: path.join(out, 'd67-4-splash.png') });
    await p.waitForSelector('.tt-splash', { state: 'detached', timeout: 60000 }); // (a gross bound: the check is below)
    await p.waitForTimeout(200); // the long task that ended the box is reported after it
    const s = await p.evaluate(() => (window as unknown as { __splash: Sp }).__splash);
    const MIN = 7000, GO_MS = 1000;
    const ok = s.on !== undefined && s.off !== undefined && s.words !== undefined && s.input !== undefined;
    const due = ok ? Math.max(s.on! + MIN, s.words!) : 0;
    const busy = ok ? s.busy.reduce((a, [b, e]) => a + Math.max(0, Math.min(e, s.off!) - Math.max(b, due)), 0) : 0;
    const r = ok ? { at2, inputMs: Math.round(s.input! - s.on!), shownMs: Math.round(s.off! - s.on!), readingMs: Math.round(s.words! - s.on!),
      lateMs: Math.round(s.off! - due), busyMs: Math.round(busy) } : { at2, s };
    check(ok && at2 === 1 && s.input! - s.on! < MIN && s.off! - s.on! >= MIN && s.off! - due - busy < GO_MS,
      `splash: not dismissed by Escape/click, gone ${MIN / 1000} s after it appeared (or once the reading is shown; within ${GO_MS} ms of idle)`, r);
    await p.close();
  }
  // 6. Eichah paragraph size follows the setting
  {
    const sizes: number[] = [];
    for (const hebrewSize of [20, 30, 40]) {
      const p = await page(1600, 1200, { hebrewSize });
      await p.goto(`${base}/?norecent#Megillot/4/R1`);
      await p.waitForSelector('.hebrew .w', { timeout: 30000 });
      sizes.push(await p.$eval('.hebrew', (h) => parseFloat(getComputedStyle(h).fontSize)));
      await p.screenshot({ path: path.join(out, `d67-6-eichah-${hebrewSize}.png`) });
      await p.close();
    }
    check(Math.abs(sizes[0] - 18.67) < 0.05 && sizes[1] === 28 && Math.abs(sizes[2] - 37.33) < 0.05, 'Eichah 18.67 / 28 / 37.33 px at 20 / 30 / 40', sizes);
  }
  // 7 + 8. Gen 1:30, 2:7 telisha; Gen 1:5 status note
  {
    const p = await page();
    await p.goto(`${base}/?norecent#${BR}/0/KOHEN`);
    await p.waitForSelector('.hebrew .w', { timeout: 30000 });
    const k = await p.evaluate(() => {
      const ws = [...document.querySelectorAll<HTMLElement>('.hebrew [data-key]')];
      const letters = (s: string) => s.replace(/[^א-ת]/g, '');
      return ws.find((w) => letters(w.textContent ?? '') === 'ויהיערב')?.dataset.key ?? null;
    });
    check(!!k, 'found ויהי־ערב', k);
    if (k) {
      await p.locator(`.hebrew [data-key="${k}"]`).first().click();
      const st = (await p.textContent('footer.status')) ?? '';
      check(st.startsWith("(GEN 1:5)  Trope: [On Simchat Torah: Chanted with 'Festive' melody.]  "), 'status bar note for Gen 1:5', st);
      await p.screenshot({ path: path.join(out, 'd67-8-status.png') });
    }
    // keys: Gen 1:30 ha'aretz = doc verse 29 word 1; Gen 2:7 vayyitzer = verse 37 word 0 (Kohen 1:1-2:3 is 34 verses)
    for (const [v, key, greyOn] of [['1:30', '29.1', 'ה'], ['2:7', '37.0', 'ר']] as const) {
      const el = p.locator(`.hebrew [data-key="${key}"]`).first();
      await el.scrollIntoViewIfNeeded();
      const r = await p.evaluate(([k]) => {
        const w = document.querySelector(`.hebrew [data-key="${k}"]`)!;
        const tx = w.querySelector('.tx')?.textContent ?? '';
        const grey = [...w.querySelectorAll<HTMLElement>('.ink-marks .s-letter')].filter((x) => x.style.color === 'rgb(133, 133, 133)').map((x) => x.textContent);
        return { telishas: (tx.match(/[\u05A0\u05A9]/g) ?? []).length, grey };
      }, [key] as const);
      check(r.telishas === 2 && r.grey.length === 1 && r.grey[0]!.startsWith(greyOn), `${v}: telisha twice, the grey copy on ${greyOn}`, r);
      const bb = (await el.boundingBox())!;
      await p.screenshot({ path: path.join(out, `d67-7-${v.replace(':', '_')}.png`), clip: { x: bb.x - 20, y: bb.y - 40, width: bb.width + 40, height: bb.height + 60 } });
    }
    await p.close();
  }
} finally {
  await browser.close();
}
check(!errors.length, 'no console errors', errors.slice(0, 5));
console.log(bad ? `${bad} FAIL` : 'ALL PASS');
process.exit(bad ? 1 : 0);
