// End-to-end check of M5 Task Y (text-side display by reading type) in Playwright's cached headless Chromium.
// Usage: start a dev server on a free port (never the user's 5199), e.g.
//   nice -19 npx vite --port 5196 --strictPort --host 127.0.0.1 &
//   npx tsx scripts/text-by-type-e2e.ts [baseUrl]
// Checks, against docs/OBSERVED.md batch 3: tab labels (Psalm "Ch. 150", Esther "Ch. 1".."Ch. 10" label only,
// Noach haftarah "Section 1 / Isa. 54:1-55:5", Torah aliyah names); the Tehillim stichographic layout (Psalm 150:1
// rows step left by the `=` gaps, rows are not justified, the verse number hangs outside the first row; not in
// Genesis); no ~yN repeat (Esther Ch. 10 ends at 10:3: bead tt-kwx); the
// status bar's book code (PSA/EST/ISA). Exits non-zero on any failure.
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

const base = process.argv[2] ?? 'http://127.0.0.1:5196';
const failures: string[] = [];
const check = (ok: boolean, what: string, detail: unknown) => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${what}: ${JSON.stringify(detail)}`);
  if (!ok) failures.push(what);
};

async function open(page: Page, hash: string) {
  await page.goto(`${base}/${hash}`);
  await page.waitForSelector('.hebrew .w', { timeout: 20000 });
  await page.evaluate(() => document.fonts.ready);
}
const tabs = (page: Page) => page.$$eval('.tabs .tab', (ts) => ts.map((t) => [t.querySelector('.tab-name')?.textContent ?? '', t.querySelector('.tab-range')?.textContent ?? null]));
async function statusAfterClick(page: Page) {
  await page.locator('.hebrew .w').first().click();
  return (await page.textContent('.status')) ?? '';
}

const browser = acknowledgeStyleNotices(await chromium.launch({ executablePath: findChromium() }));
try {
  const page = await browser.newPage({ viewport: { width: 1600, height: 1200 } });
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

  // Psalm 150.
  await open(page, '#Tehillim%20by%20Chapter/149/R1');
  check(JSON.stringify(await tabs(page)) === JSON.stringify([['Ch. 150', null]]), 'Psalm 150 tab is "Ch. 150", no range line', await tabs(page));
  check(await page.locator('.hebrew.stich').count() === 1, 'Psalm 150 Hebrew pane is stichographic', null);
  const rows = await page.$$eval('.hebrew .line', (ls) => ls.slice(0, 3).map((l) => {
    const cells = [...l.querySelectorAll('.cell')] as HTMLElement[];
    const ink = cells.filter((c) => !c.querySelector('.s-gap') || c.textContent!.trim() !== '');
    // No named helper functions in here: tsx's __name wrapper does not exist in the page.
    const vn = l.querySelector('.vn');
    return {
      right: Math.round(ink[0].getBoundingClientRect().right), left: Math.round(ink.at(-1)!.getBoundingClientRect().left),
      lineLeft: Math.round(l.getBoundingClientRect().left),
      vnLeft: vn ? Math.round(vn.getBoundingClientRect().left) : null, firstCellRight: Math.round(cells[0].getBoundingClientRect().right),
    };
  }));
  const [r1, r2, r3] = rows;
  const step1 = r1.right - r2.right;
  const step2 = r2.right - r3.right;
  check(step1 > 20 && step2 > 20 && Math.abs(step2 - step1) < 0.5 * step1, 'Ps 150:1 rows step left by one gap each (0, 1, 2)', { rights: rows.map((r) => r.right), step1, step2 });
  check(r1.left - r1.lineLeft > 200, 'rows are start-aligned, not justified (row 1 leaves the left side empty)', r1);
  check(r1.vnLeft !== null && r1.vnLeft >= r1.firstCellRight - 1, 'the verse number hangs outside the first row', r1);
  check((await statusAfterClick(page)).startsWith('(PSA 150:1)'), 'status bar says PSA', await page.textContent('.status'));

  // Genesis: aliyah names, no stichographic layout.
  await open(page, "#B'reisheet/0/KOHEN");
  check((await tabs(page))[0][0] === 'Rishon' && (await tabs(page))[0][1] === 'Gen. 1:1-2:3', 'Torah keeps aliyah names', (await tabs(page))[0]);
  check(await page.locator('.hebrew.stich').count() === 0, 'Genesis is not stichographic', null);

  // Esther.
  await open(page, '#Megillat%20Esther/0/R1');
  const et = await tabs(page);
  check(JSON.stringify(et) === JSON.stringify(Array.from({ length: 10 }, (_, i) => [`Ch. ${i + 1}`, null])), 'Esther tabs are "Ch. 1".."Ch. 10", label only', et);
  check((await statusAfterClick(page)).startsWith('(EST 1:1)'), 'status bar says EST', await page.textContent('.status'));
  await page.locator('.tabs .tab button', { hasText: 'Ch. 10' }).click();
  await page.waitForFunction(() => [...document.querySelectorAll('.hebrew .vn')].some((v) => v.textContent === '10:1'));
  // tt-kwx: the ~y4 row is not drawn (the original's chant ends at 10:3; Ruth's text and chant end at 4:22).
  // The English pane is off by default (M6, as the original): turn it on ("What you see" pref) for this check.
  await page.evaluate(() => localStorage.setItem('tt.prefs', JSON.stringify({ ...JSON.parse(localStorage.getItem('tt.prefs') ?? '{}'), showEnglish: true })));
  await page.reload();
  await page.waitForFunction(() => [...document.querySelectorAll('.hebrew .vn')].some((v) => v.textContent === '10:1'));
  const end = await page.evaluate(() => ({
    hebrew: [...document.querySelectorAll('.hebrew .vn')].map((v) => v.textContent),
    english: [...document.querySelectorAll('.en-row .evn')].map((v) => v.textContent),
    repeat: document.querySelectorAll('.repeat').length,
  }));
  // the continuous reading (tt-8hr) draws Ch. 1..10: Ch. 10 is the end of both panes
  const tail = (xs: (string | null)[], first: string) => JSON.stringify(xs.slice(xs.lastIndexOf(first)));
  check(tail(end.hebrew, '10:1') === '["10:1","2","3"]' && tail(end.english, '(10)1:') === '["(10)1:","2:","3:"]' && end.repeat === 0,
    'Esther Ch. 10 ends at 10:3 in both panes, no repeated verse', end);

  // Noach haftarah.
  await open(page, '#Noach/10/R1');
  check(JSON.stringify(await tabs(page)) === JSON.stringify([['Section 1', 'Isa. 54:1-55:5']]), 'Noach haftarah tab is "Section 1 / Isa. 54:1-55:5"', await tabs(page));
  check((await statusAfterClick(page)).startsWith('(ISA 54:1)'), 'status bar says ISA', await page.textContent('.status'));

  check(errors.length === 0, 'no console errors', errors);
} finally {
  await browser.close();
}
console.log(failures.length ? `${failures.length} FAILED` : 'ALL PASS');
if (failures.length) process.exitCode = 1;
