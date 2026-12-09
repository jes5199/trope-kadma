// The reader scrolls with the page (owner request: iOS Safari collapses its toolbar only when the DOCUMENT scrolls). Shared by
// scripts/mobile-e2e.ts (Chromium) and its --webkit pass (WebKit), each at iPhone size (390x844, touch):
//   1. a long reading (B'reisheet) makes the document taller than the window, and scrolling the window moves the text;
//   2. the header stays at the top (and the tab strip under it) after scrolling;
//   3. the player bar and the staff (Both, the default) stay visible at the bottom;
//   4. a very short reading (Gen 1:1 alone) still fills the screen: the player at the bottom of the viewport;
//   5. playing keeps the sung word inside the visible band, between the tab strip and the staff / player.
import type { Page } from 'playwright-core';
import { READ_PREFIX } from '../../src/mobile/base';

type Check = (ok: boolean, what: string, detail: unknown) => void;

export async function pageScrollChecks(page: Page, base: string, check: Check, shot: (name: string) => Promise<void>, label: string): Promise<void> {
  const BRE = `${base}${READ_PREFIX}${encodeURIComponent("B'reisheet").replace(/%27/g, "'")}`;
  await page.goto(BRE);
  await page.waitForSelector('.m-text .m-w', { timeout: 60000 });
  await page.waitForSelector('.m-dock .m-staff svg.system', { timeout: 60000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);

  // 1. the document scrolls, and the text moves with it
  const s1 = await page.evaluate(async () => {
    const se = document.scrollingElement!, v = document.querySelector('.m-text .m-verse:nth-of-type(3)') as HTMLElement;
    const before = { y: scrollY, top: v.getBoundingClientRect().top };
    window.scrollTo(0, 600);
    await new Promise((r) => setTimeout(r, 400));
    return { sh: se.scrollHeight, ih: innerHeight, y: scrollY, moved: Math.round(before.top - v.getBoundingClientRect().top), before,
      innerScrollers: [...document.querySelectorAll('.m-app *')].filter((e) => { const cs = getComputedStyle(e);
        return /auto|scroll/.test(cs.overflowY) && e.scrollHeight > e.clientHeight + 1; }).map((e) => e.className) };
  });
  check(s1.sh > s1.ih && s1.y >= 590 && Math.abs(s1.moved - s1.y) <= 2 && s1.innerScrollers.length === 0,
    `${label}: a long reading scrolls the document (no inner text scroller), and the text moves with it`, s1);

  // 2, 3. header and tab strip stay at the top; the staff and the player stay at the bottom, visible
  // (no named functions inside page.evaluate: tsx wraps them in a __name helper the page does not have)
  const bars = await page.evaluate(() => {
    const box = Object.fromEntries(['header.m-head', '.m-tabs', '.m-staff', '.m-player'].map((q) => {
      const b = document.querySelector(q)?.getBoundingClientRect();
      return [q, b ? { top: Math.round(b.top), bottom: Math.round(b.bottom) } : null];
    }));
    const pl = document.querySelector('.m-player')!.getBoundingClientRect(), st = document.querySelector('.m-staff')!.getBoundingClientRect();
    return { head: box['header.m-head'], tabs: box['.m-tabs'], staff: box['.m-staff'], player: box['.m-player'], ih: innerHeight, y: scrollY,
      playerHit: !!document.elementFromPoint(innerWidth / 2, pl.top + pl.height / 2)?.closest('.m-player'),
      staffHit: !!document.elementFromPoint(innerWidth / 2, st.top + st.height / 2)?.closest('.m-staff'),
      headHit: !!document.elementFromPoint(innerWidth - 30, 30)?.closest('header.m-head') };
  });
  check(!!bars.head && bars.head.top === 0 && !!bars.tabs && Math.abs(bars.tabs.top - bars.head.bottom) <= 1 && bars.headHit,
    `${label}: after scrolling, the header stays at the top with the tab strip under it`, bars);
  check(!!bars.player && Math.abs(bars.player.bottom - bars.ih) <= 1 && !!bars.staff && bars.staff.top >= bars.tabs!.bottom
    && Math.abs(bars.staff.bottom - bars.player.top) <= 1 && bars.playerHit && bars.staffHit,
    `${label}: after scrolling, the staff and the player bar stay visible at the bottom`, bars);
  await shot('m13-scrolled');

  // the end of the text is reachable above the bars
  const end = await page.evaluate(async () => {
    window.scrollTo(0, document.scrollingElement!.scrollHeight);
    await new Promise((r) => setTimeout(r, 400));
    const ws = [...document.querySelectorAll('.m-text .m-w')], last = ws[ws.length - 1].getBoundingClientRect();
    return { lastBottom: Math.round(last.bottom), dockTop: Math.round(document.querySelector('.m-dock')!.getBoundingClientRect().top) };
  });
  check(end.lastBottom <= end.dockTop, `${label}: scrolled to the end, the last word shows above the staff and player`, end);

  // a tab click brings the new tab's start to the top
  await page.click('.m-tab[data-tab="LEVI"]');
  await page.waitForFunction(() => document.querySelector('.m-tab.on')?.getAttribute('data-tab') === 'LEVI');
  await page.waitForTimeout(400);
  check(await page.evaluate(() => scrollY) === 0, `${label}: a tab click shows the tab from its start`, await page.evaluate(() => scrollY));

  // 4. a very short reading: the player at the bottom of the viewport all the same
  await page.goto(`${base}${READ_PREFIX}GEN.1.1-1.1`);
  await page.waitForSelector('.m-text .m-w', { timeout: 60000 });
  await page.waitForTimeout(300);
  const short = await page.evaluate(() => ({ bottom: Math.round(document.querySelector('.m-player')!.getBoundingClientRect().bottom), ih: innerHeight,
    sh: document.scrollingElement!.scrollHeight }));
  check(Math.abs(short.bottom - short.ih) <= 1 && short.sh <= short.ih + 1, `${label}: a one-verse reading fills the screen, the player at the bottom`, short);
  await shot('m13-short');

  // 5. playing: the sung word stays between the tab strip and the staff / player, as the chant goes down the page
  await page.goto(BRE);
  await page.waitForSelector('.m-text .m-w', { timeout: 60000 });
  await page.waitForSelector('.m-dock .m-staff svg.system', { timeout: 60000 });
  // the control: the first word of verse 8 starts below the screen, so only the page following the chant brings it into view
  const FAR = 8;
  const start = await page.evaluate((v) => { window.scrollTo(0, 0); const w = document.querySelector(`.m-w[data-key="${v}.0"]`)!.getBoundingClientRect();
    return { top: Math.round(w.top), ih: innerHeight }; }, FAR);
  check(start.top > start.ih, `${label}: (control) verse ${FAR} starts below the screen before playing`, start);
  await page.click('.m-play');
  const far = await page.waitForFunction((v) => {
    const k = (document.querySelector('.m-w.sung') as HTMLElement | null)?.dataset.key;
    return k && Number(k.split('.')[0]) >= v ? k : null;
  }, FAR, { timeout: 240000 }).then((h) => h.jsonValue()).catch(() => null);
  const bands: unknown[] = [];
  let inBand = !!far;
  for (let i = 0; far && i < 3; i++) {
    await page.waitForTimeout(900);
    const b = await page.evaluate(() => {
      const w = document.querySelector('.m-w.sung')?.getBoundingClientRect();
      const top = document.querySelector('.m-tabs')!.getBoundingClientRect().bottom, bottom = document.querySelector('.m-dock')!.getBoundingClientRect().top;
      return w ? { key: (document.querySelector('.m-w.sung') as HTMLElement).dataset.key, w: [Math.round(w.top), Math.round(w.bottom)], band: [Math.round(top), Math.round(bottom)], y: scrollY } : null;
    });
    bands.push(b);
    if (!b || b.w[0] < b.band[0] || b.w[1] > b.band[1]) inBand = false;
  }
  check(inBand, `${label}: playing keeps the sung word in the visible band (the page follows it)`, { far, bands });
  await shot('m13-playing');
  await page.click('.m-play');
}
