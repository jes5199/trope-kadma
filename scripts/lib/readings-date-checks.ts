// The Readings index's date bar (By calendar re-anchored on a chosen date), checked in a browser: › moves a week and
// writes `date=` in the address, the date field re-anchors the list, a reload keeps it, Today returns (and clears
// `date=`), an invalid date opens on today. Used by scripts/mobile-e2e.ts's Readings section.
import type { Page } from 'playwright-core';
import { READINGS_PATH } from '../../src/mobile/base';

type Check = (ok: boolean, what: string, detail: unknown) => void;
type Shot = (page: Page, name: string) => Promise<void>;

/** The bar and the list's head, as shown. */
const state = (page: Page) => page.evaluate(() => ({
  search: location.search,
  label: document.querySelector('.m-rp-anchor')?.textContent ?? null,
  input: (document.querySelector('.m-rp-datein') as HTMLInputElement | null)?.value ?? null,
  todayOff: (document.querySelector('.m-rp-todaybtn') as HTMLButtonElement | null)?.disabled ?? null,
  head: document.querySelector('.m-rp-sec h4')?.textContent ?? null,
  first: [...document.querySelectorAll('.m-rp-sec')][0]?.querySelector(':scope > ul > li > .m-rp-item .m-rp-title')?.textContent ?? null,
  firstSub: [...document.querySelectorAll('.m-rp-sec')][0]?.querySelector(':scope > ul > li > .m-rp-item .m-rp-sub')?.textContent ?? null,
  scrolls: (() => { const l = document.querySelector('.m-rp-list') as HTMLElement | null; return l ? l.scrollWidth > l.clientWidth + 1 : null; })(),
}));

export async function readingsDateChecks(page: Page, base: string, check: Check, shot: Shot): Promise<void> {
  const settle = () => page.waitForTimeout(250);
  await page.goto(`${base}${READINGS_PATH}?today=2026-12-09`);
  await page.waitForSelector('.m-rp-date .m-rp-anchor', { timeout: 30000 });
  await settle();
  const d0 = await state(page);
  check(d0.label === 'Wed 9 Dec 2026' && d0.input === '2026-12-09' && d0.todayOff === true && d0.head === 'This week' && d0.first === 'Today: Chanukah Day 5' && d0.scrolls === false,
    'the Readings date bar opens on today (Today disabled), This week first', d0);
  await shot(page, 'm8-index-date-today');

  await page.click('.m-rp-step[data-step="next"]');
  await settle();
  const d1 = await state(page);
  check(d1.search === '?date=2026-12-19&today=2026-12-09' && d1.label === 'Sat 19 Dec 2026' && d1.todayOff === false && d1.head === 'Week of 19-Dec-2026' && d1.first === 'Vayigash',
    '› moves a week: Week of 19-Dec-2026 (Vayigash), date= in the address, Today enabled', d1);
  await shot(page, 'm8-index-date-next');
  await page.click('.m-rp-step[data-step="prev"]');
  await settle();
  const d1b = await state(page);
  check(d1b.search === '?date=2026-12-12&today=2026-12-09' && d1b.head === 'This week' && d1b.first === 'Mikeitz', '‹ steps back to this week\'s Shabbat (no Today: line)', d1b);

  await page.fill('.m-rp-datein', '2027-04-20');
  await settle();
  const d2 = await state(page);
  check(d2.search === '?date=2027-04-20&today=2026-12-09' && d2.label === 'Tue 20 Apr 2027' && d2.head === 'Week of 24-Apr-2027' && d2.first === 'Pesach',
    'the date field re-anchors the list: Pesach 2027', d2);
  await page.reload();
  await page.waitForSelector('.m-rp-date .m-rp-anchor', { timeout: 30000 });
  await settle();
  const d3 = await state(page);
  check(d3.search === d2.search && d3.label === d2.label && d3.head === d2.head && d3.first === d2.first, 'a reload keeps the date', d3);
  await page.fill('.m-rp-datein', '2025-09-01');
  await settle();
  const d4 = await state(page);
  check(d4.search === '?date=2025-09-01&today=2026-12-09' && d4.head === 'Week of 6-Sep-2025' && d4.first === 'Ki Teitzei', 'a date far from today: 2025-09-01 lists Ki Teitzei', d4);
  await shot(page, 'm8-index-date-far');

  await page.click('.m-rp-todaybtn');
  await settle();
  const d5 = await state(page);
  check(d5.search === '?today=2026-12-09' && d5.todayOff === true && d5.head === 'This week' && d5.first === 'Today: Chanukah Day 5', 'Today returns (date= cleared)', d5);

  await page.goto(`${base}${READINGS_PATH}?date=2027-02-30&today=2026-12-09`);
  await page.waitForSelector('.m-rp-date .m-rp-anchor', { timeout: 30000 });
  await settle();
  const d6 = await state(page);
  check(d6.label === 'Wed 9 Dec 2026' && d6.head === 'This week', 'an invalid date= opens on today', d6);
}
