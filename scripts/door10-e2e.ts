// Batch 10 fold-in (tt-i8s, branch door10) in one browser pass: 2 Export from Levi's first word (116 tracks, the tree
// starts at Levi, GEN2:4 = 1), 3 Gen 1:11 "maz-ri-" cut by a system break (the next row starts "__ __", no slur),
// 4 the 2.1 Avot and Ashrei staffs (no line ends on a rest; barlines; the endings). Screenshots for the eyeball check.
// Usage: npx tsx scripts/door10-e2e.ts http://127.0.0.1:5187 <out-dir>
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
try {
  // 2. Export from Levi's first word (Sheini tab, Gen 2:4)
  {
    const p = await page();
    await p.goto(`${base}/?norecent#${BR}/0/LEVI`);
    await p.waitForSelector('.hebrew .w', { timeout: 30000 });
    // the text runs on through every tab: Sheini's first word is the one its tab starts at
    await p.locator('.hebrew [data-tab-start="LEVI"] .w').first().click();
    const st = (await p.textContent('footer.status')) ?? '';
    await p.click('.toolbar button.export');
    await p.waitForSelector('.ex');
    await p.click('.ex-add');
    const s = await p.textContent('.ex-status');
    const sec = await p.$$eval('.ex-section', (r) => r.map((x) => x.textContent!.replace(/[+−]/g, '')));
    await p.locator('.ex-section').first().locator('.ex-box').click();
    const t = await p.$$eval('.ex-track', (r) => r.slice(0, 2).map((x) => x.textContent));
    check(st.startsWith('(GEN 2:4)') && s === 'Exporting 116 tracks' && sec[0] === 'Levi' && t[0] === 'GEN2:41' && t[1] === 'GEN2:52',
      "Levi's first word: 116 tracks, Levi node first, GEN2:4 = 1", [st.slice(0, 30), s, sec.slice(0, 2), t]);
    await p.locator('.ex').screenshot({ path: path.join(out, 'd10-2-export-116.png') });
    await p.close();
  }
  // 3. Gen 1:11 "maz-ri-": widths tried until a system starts with the two continuation notes
  {
    let met: Record<string, unknown> | null = null;
    let diag: unknown = null;
    // One page, narrowed 11 px at a time (tt-kdb: a fresh page per width cost ~8 s idle, every system drawn, and under
    // sweep load one outlasted its 30 s wait). At each width, wait for the staff laid out AT that width (it lays out
    // again STAFF_RESIZE_MS after the width settles): the first system's width is the pane's inner width (Staff.tsx).
    const p = await page(1600, 1200);
    await p.addInitScript(() => { (window as unknown as { __staffAll: boolean }).__staffAll = true; });
    await p.goto(`${base}/?norecent#${BR}/0/KOHEN`);
    await p.waitForSelector('.staff-pane svg.system', { timeout: 120000 }); // the page's load: a gross bound
    for (let w = 1600; w >= 900 && !met; w -= 11) {
      await p.setViewportSize({ width: w, height: 1200 });
      const at = await p.waitForFunction(() => {
        const v = document.querySelector('.staff-pane .staff-view'), s = document.querySelector('.staff-pane svg.system');
        return !!v && !!s && Number(s.getAttribute('width')) === Math.max(240, v.clientWidth - 2 * 12 - 4); // PAD_X 12
      }, null, { timeout: 60000 }).then(() => true, () => false);
      if (!at) { diag = { w, error: 'the staff was not laid out at this width in 60 s' }; break; }
      const r = await p.evaluate(() => {
        const syss = [...document.querySelectorAll('.staff-pane svg.system')];
        const lyrOf = (s: Element) => [...s.querySelectorAll('text.lyric')].map((t) => ({ x: Number(t.getAttribute('x')), t: t.textContent ?? '' })).sort((a, b) => a.x - b.x);
        const headsOf = (s: Element) => [...s.querySelectorAll('ellipse')].map((e) => Number(e.getAttribute('cx'))).sort((a, b) => a - b);
        const slurs = (sv: Element) => [...sv.querySelectorAll('path.slur')].map((x) => [...(x.getAttribute('d') ?? '').matchAll(/-?[\d.]+/g)].map(Number));
        for (const [i, s] of syss.entries()) {
          const l = lyrOf(s).filter((x) => x.t !== '-');
          const k = l.findIndex((x, j) => /^maz/.test(x.t) && /^ri/.test(l[j + 1]?.t ?? ''));
          if (k < 0) continue;
          const diag = { i, end: l.slice(-3).map((x) => x.t), next: syss[i + 1] ? lyrOf(syss[i + 1]).slice(0, 4).map((x) => x.t) : null };
          if (k + 2 !== l.length || !syss[i + 1]) return { met: false, diag };
          const n = syss[i + 1], nl = lyrOf(n), nh = headsOf(n), ph = headsOf(s);
          const firstLyricX = nl.find((x) => x.t !== '__')?.x ?? Infinity;
          const contHeads = nh.filter((x) => x < firstLyricX - 5).length;
          const nearStart = slurs(n).filter((d) => d[0] < firstLyricX).length;
          const nearEnd = slurs(s).filter((d) => d.some((v, j) => j % 2 === 0 && v > ph.at(-1)! - 2)).length;
          n.scrollIntoView();
          return { met: true, diag, contHeads, nearStart, nearEnd };
        }
        return { met: false, diag: 'no maz-ri system' };
      });
      diag = r.diag;
      if (r.met) { met = { w, ...r }; await p.screenshot({ path: path.join(out, 'd10-3-mazri.png') }); }
    }
    await p.close();
    if (!met) console.log('last diag', JSON.stringify(diag));
    check(!!met && met.contHeads === 2 && met.nearStart === 0 && met.nearEnd === 0, '"maz-ri-" | "__ __ a ze-": no slur on either side of the break (the case met)', met);
  }
  // 4. the 2.1 Avot (item 2) and Ashrei (item 3) staffs
  for (const [item, name] of [[2, 'avot'], [3, 'ashrei']] as const) {
    const p = await page(1600, 1200, { prayerService: '00-0-TfTrDemo-NusachAshk.svc', prayerItem: item });
    await p.addInitScript(() => { (window as unknown as { __staffAll: boolean }).__staffAll = true; }); // every system drawn
    await p.goto(`${base}/?norecent#~prayers`);
    await p.waitForSelector('.tf-staff svg.system', { timeout: 20000 });
    await p.waitForTimeout(500);
    const r = await p.evaluate(() => {
      const syss = [...document.querySelectorAll('.tf-staff svg.system')];
      const restEnds: number[] = [];
      syss.slice(0, -1).forEach((s, i) => {
        const restX = Math.max(-1, ...[...s.querySelectorAll('text.rest')].map((t) => Number(t.getAttribute('x'))));
        const headX = Math.max(-1, ...[...s.querySelectorAll('ellipse')].map((e) => Number(e.getAttribute('cx'))));
        if (restX > headX) restEnds.push(i);
      });
      const last = syss.at(-1)!;
      const bars = [...last.querySelectorAll('.bars line')].map((l) => Number(l.getAttribute('x1')));
      const red = [...last.querySelectorAll('.phrase-bar')].map((l) => Number(l.getAttribute('x1')));
      const headX = Math.max(...[...last.querySelectorAll('ellipse')].map((e) => Number(e.getAttribute('cx'))));
      const restX = Math.max(-1, ...[...last.querySelectorAll('text.rest')].map((t) => Number(t.getAttribute('x'))));
      last.scrollIntoView();
      const lyr = [...last.querySelectorAll('text.lyric')].map((t) => t.textContent).slice(-3);
      return { systems: syss.length, restEnds, lastBars: bars.slice(-2), allBars: bars, red, headX, lyr, redAfterEnd: red.filter((x) => x > headX), endsOnRest: restX > headX };
    });
    const [b1, b2] = r.lastBars;
    if (name === 'avot') check(r.restEnds.length === 0 && r.endsOnRest && b2 - b1 === 4 && r.redAfterEnd.length === 0,
      'Avot: no line ends on a rest; ends note, rest, double bar, no red bar', r);
    else check(r.restEnds.length === 0 && !r.endsOnRest && b2 - b1 === 4 && r.redAfterEnd.length === 1 && r.redAfterEnd[0] > b2,
      'Ashrei: no line ends on a rest; ends "yah. __", double bar, red bar right of it', r);
    await p.screenshot({ path: path.join(out, `d10-4-${name}-end.png`) });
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
