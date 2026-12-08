// End-to-end check of M11 Custom readings in Playwright's cached headless Chromium.
// Usage: start a dev server on a free port (never the user's 5199), e.g.
//   nice -19 npx vite --port 5181 --strictPort --host 127.0.0.1 &
//   nice -19 npx tsx scripts/m11-custom-e2e.ts [baseUrl] [--shots] [--red]
// Checks (reference msg 50622, shots/m553c/; docs/CUSTOM-READINGS.md):
//  A. Readings ▸ Custom readings opens the form: Torah ticked, the 8 slots, Open disabled, Save/Delete disabled (c01).
//  B. Edit Rishon: the rest greys; GEN 01:01–01:05 (two-digit lists) → Set → "GEN1:1-1:5"; Edit Sheini from 1:5: the
//     To-verse list starts at 05; → "GEN1:5-1:7". Haftarah ▸ Hosea lists 02 11 12 13 14 (from the data).
//  C. Name it, Save → "Custom reading E2E Torah was saved."; RELOAD the page; the name list holds it; choosing it loads
//     both slots; Open → the title is the name and the tabs are "Rishon Gen. 1:1-1:5", "Sheini Gen. 1:5-1:7".
//  D. Export (Hide music ticked) → Download: the .ttreading file is captured and parsed.
//  E. Delete → Yes → "Custom reading E2E Torah was deleted."; it is gone from the list.
//  F. Import the downloaded file (file picker) → saved again, Hide music applied; a hostile file is refused; a file
//     dropped on the window imports and opens.
// --red flips one expectation (the Sheini slot text) to show the run can fail. With --shots, writes
// docs/evidence/m11-*.png and m11-side-*.png (beside c01, c03-haftarah, c20). Exits non-zero on any failure.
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

const base = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'http://127.0.0.1:5181';
const shots = process.argv.includes('--shots');
const red = process.argv.includes('--red');
const EVID = path.resolve(import.meta.dirname, '../docs/evidence');
const ORIG = process.env.TT_SHOTS_DIR ?? '$TT_HANDOFF/shots';
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'm11-e2e-'));
const failures: string[] = [];
const check = (ok: boolean, what: string, detail: unknown) => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${what}: ${JSON.stringify(detail)}`);
  if (!ok) failures.push(what);
};
const eq = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

const browser = acknowledgeStyleNotices(await chromium.launch({ executablePath: findChromium() }));

async function side(orig: string, ours: string, out: string) {
  if (!shots || !fs.existsSync(orig)) return;
  const b64 = (f: string) => `data:image/png;base64,${fs.readFileSync(f).toString('base64')}`;
  const p = await browser.newPage({ viewport: { width: 2000, height: 900 } });
  await p.setContent(`<body style="margin:0;display:flex;gap:16px;background:#888;padding:8px;font:14px sans-serif">
    <figure style="margin:0"><img src="${b64(orig)}" style="height:820px"><figcaption>original: ${path.basename(orig)}</figcaption></figure>
    <figure style="margin:0"><img src="${b64(ours)}" style="height:820px"><figcaption>ours: ${path.basename(ours)}</figcaption></figure></body>`);
  await p.waitForLoadState('load');
  await p.screenshot({ path: out, fullPage: true });
  await p.close();
}
async function shot(page: Page, name: string, orig?: string) {
  if (!shots) return;
  const f = path.join(EVID, `m11-${name}.png`);
  await page.screenshot({ path: f });
  if (orig) await side(path.join(ORIG, 'm553c', orig), f, path.join(EVID, `m11-side-${name}.png`));
}

const cr = '.cr';
const slotText = (page: Page, label: string) => page.getByLabel(label, { exact: true }).first().inputValue();
const options = (page: Page, label: string) => page.locator(`select[aria-label="${label}"] option`).allTextContents();
async function openForm(page: Page) {
  await page.locator('.toolbar button', { hasText: 'Readings' }).first().click();
  await page.locator('label.sr-tab', { hasText: 'Custom readings' }).click();
  await page.waitForSelector(cr, { timeout: 5000 });
}
async function message(page: Page): Promise<string> {
  await page.waitForSelector('.cr-msg', { timeout: 5000 });
  return (await page.textContent('#cr-msg-text')) ?? '';
}
async function setSlot(page: Page, slot: string, book: string, fc: string, fv: string, tc: string, tv: string) {
  // (the panel may already be open for this slot: Edit is disabled while it is)
  if (!(await page.locator('.cr-panel').count())) await page.getByRole('button', { name: `Edit ${slot}`, exact: true }).click();
  await page.selectOption('select[aria-label="Select book"]', book);
  await page.selectOption('select[aria-label="Starting chapter"]', { label: fc });
  await page.selectOption('select[aria-label="Starting verse"]', { label: fv });
  await page.selectOption('select[aria-label="To chapter"]', { label: tc });
  await page.selectOption('select[aria-label="To verse"]', { label: tv });
}

const page = await browser.newPage({ viewport: { width: 1600, height: 1200 }, acceptDownloads: true });
page.on('pageerror', (e) => check(false, 'no page error', e.message));
await page.goto(`${base}/#${encodeURIComponent("B'reisheet")}/0/KOHEN`);
await page.evaluate(() => { localStorage.removeItem('tt.customReadings'); localStorage.removeItem('tt.prefs'); });
await page.reload();
await page.waitForSelector('.tabs', { timeout: 30000 });

// A
await openForm(page);
check(await page.isChecked('input[name="cr-type"] >> nth=0'), 'A: Torah ticked', true);
const labels = await page.locator('.cr-slot-label').allTextContents();
check(eq(labels, ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', 'Shvii', 'Maftir']), 'A: the Torah slots', labels);
const dis = async (name: string) => page.getByRole('button', { name, exact: true }).isDisabled();
check(await dis('Open') && await dis('Save') && await dis('Delete'), 'A: Open, Save, Delete disabled', [await dis('Open'), await dis('Save'), await dis('Delete')]);
check(await page.getAttribute('#cr-name', 'placeholder') === '- Select reading or enter new name -', 'A: the placeholder', await page.getAttribute('#cr-name', 'placeholder'));
await shot(page, 'c01-form', 'c01-open.png');

// B
await page.getByRole('button', { name: 'Edit Rishon', exact: true }).click();
check(await page.isDisabled('.cr-top') || await page.locator('.cr-top').evaluate((e) => (e as HTMLFieldSetElement).disabled), 'B: the rest greys while editing', true);
check(await dis('Edit Sheini'), 'B: Edit Sheini disabled while editing', true);
await page.selectOption('select[aria-label="Select book"]', 'GEN');
const ch = await options(page, 'Starting chapter');
check(ch.length === 50 && ch[0] === '01' && ch[49] === '50', 'B: Genesis chapters 01 … 50', [ch.length, ch[0], ch.at(-1)]);
await setSlot(page, 'Rishon', 'GEN', '01', '01', '01', '05');
await page.getByRole('button', { name: 'Set', exact: true }).click();
check(await slotText(page, 'Rishon') === 'GEN1:1-1:5', 'B: Rishon after Set', await slotText(page, 'Rishon'));
await setSlot(page, 'Sheini', 'GEN', '01', '05', '01', '07');
const tv = await options(page, 'To verse');
check(tv[0] === '05', 'B: the To-verse list starts at the starting verse', tv.slice(0, 3));
await page.selectOption('select[aria-label="To chapter"]', { label: '02' });
const tv2 = await options(page, 'To verse');
check(tv2[0] === '01', 'B: in a later chapter, from 01', tv2.slice(0, 3));
await page.selectOption('select[aria-label="To chapter"]', { label: '01' });
await page.selectOption('select[aria-label="To verse"]', { label: '07' });
await page.getByRole('button', { name: 'Set', exact: true }).click();
check(await slotText(page, 'Sheini') === (red ? 'GEN1:5-1:8' : 'GEN1:5-1:7'), `B: Sheini after Set${red ? ' (--red: expects the wrong range)' : ''}`, await slotText(page, 'Sheini'));
// Edit reloads the slot (J3 not replicated)
await page.getByRole('button', { name: 'Edit Rishon', exact: true }).click();
const reload = [await page.inputValue('select[aria-label="Select book"]'), await page.locator('select[aria-label="To verse"] option:checked').textContent()];
check(eq(reload, ['GEN', '05']), 'B: Edit reloads the slot\'s range', reload);
await page.getByRole('button', { name: 'Cancel', exact: true }).first().click();
check(!(await dis('Open')), 'B: Open enabled once a slot is set', true);
// Haftarah ▸ Hosea, without disturbing the Torah slots: a fresh form is opened again below
await page.locator('.cr-types label', { hasText: 'Haftarah' }).click();
const hl = await page.locator('.cr-slot-label').allTextContents();
check(eq(hl, ['Reading 1', 'Reading 2', 'Reading 3', 'Reading 4', 'Reading 5', 'Reading 6']), 'B: the Haftarah slots', hl);
await shot(page, 'c03-haftarah', 'c03-haftarah.png');
await page.getByRole('button', { name: 'Edit Reading 1', exact: true }).click();
await page.selectOption('select[aria-label="Select book"]', 'HOS');
const hos = await options(page, 'Starting chapter');
check(eq(hos, ['02', '11', '12', '13', '14']), 'B: Hosea chapters from the data', hos);
const books = await options(page, 'Select book');
check(books.length === 20 && books[1] === '1 Kings' && books[19] === 'Zechariah', 'B: 19 Haftarah books', [books.length, books[1], books.at(-1)]);
await page.getByRole('button', { name: 'Cancel', exact: true }).first().click();
await page.locator('.cr-types label', { hasText: 'High Holidays Torah' }).click();
await page.getByRole('button', { name: 'Edit Rishon', exact: true }).click();
check(eq(await options(page, 'Select book'), ['-Select a book-', 'Genesis', 'Numbers', 'Leviticus', 'Deuteronomy']), 'B: HH books', await options(page, 'Select book'));
await page.selectOption('select[aria-label="Select book"]', 'GEN');
const hhg = await options(page, 'Starting chapter');
check(eq(hhg, ['01', '02', '03', '04', '18', '21', '22', '50']), 'B: HH Genesis chapters (c41)', hhg);
await page.getByRole('button', { name: 'Cancel', exact: true }).first().click();
await page.getByRole('button', { name: 'Cancel', exact: true }).click(); // close the form
await page.waitForSelector(cr, { state: 'detached' });

// C: build it again (the type switch cleared the Torah slots), save, reload
await openForm(page);
await setSlot(page, 'Rishon', 'GEN', '01', '01', '01', '05');
await page.getByRole('button', { name: 'Set', exact: true }).click();
await setSlot(page, 'Sheini', 'GEN', '01', '05', '01', '07');
await page.getByRole('button', { name: 'Set', exact: true }).click();
await page.fill('#cr-name', 'E2E Torah');
await page.getByRole('button', { name: 'Save', exact: true }).click();
const saved = await message(page);
check(saved === 'Custom reading E2E Torah was saved.', 'C: the saved message', saved);
await page.getByRole('button', { name: 'OK', exact: true }).click();
const stored = await page.evaluate(() => localStorage.getItem('tt.customReadings'));
check(stored === '<?xml version="1.0" encoding="UTF-8"?><READINGS><READING NAME="E2E Torah" TYPE="Torah" WRAPPED="TRUE" KOHEN="GEN1:1-1:5" LEVI="GEN1:5-1:7"/></READINGS>',
  'C: localStorage holds the original\'s XML', stored);
await page.reload();
await page.waitForSelector('.tabs', { timeout: 30000 });
await openForm(page);
const names = await page.locator('select.cr-names option').allTextContents();
check(eq(names.slice(1), ['E2E Torah']), 'C: after reload the list holds it', names);
await page.selectOption('select.cr-names', 'E2E Torah');
const loaded = [await page.inputValue('#cr-name'), await slotText(page, 'Rishon'), await slotText(page, 'Sheini')];
check(eq(loaded, ['E2E Torah', 'GEN1:1-1:5', 'GEN1:5-1:7']), 'C: choosing it loads the slots', loaded);
await page.getByRole('button', { name: 'Open', exact: true }).click();
await page.waitForSelector(cr, { state: 'detached' });
await page.waitForFunction(() => document.querySelector('h1.title')?.textContent === 'E2E Torah', null, { timeout: 10000 });
const tabs = await page.locator('.tabs .tab button').evaluateAll((e) => e.map((x) => x.textContent?.trim()));
check(eq(tabs, ['RishonGen. 1:1-1:5', 'SheiniGen. 1:5-1:7']), 'C: the tabs', tabs);
const ticks = await page.locator('.tabs .tab input').evaluateAll((e) => e.map((x) => (x as HTMLInputElement).checked));
check(eq(ticks, [true, true]), 'C: all ticked', ticks);
check(decodeURIComponent(new URL(page.url()).hash) === '#custom:E2E Torah/0/KOHEN', 'C: the address', page.url());
await shot(page, 'c20-opened', 'c20-opened.png');

// D: export
await openForm(page);
await page.selectOption('select.cr-names', 'E2E Torah');
await page.getByRole('button', { name: 'Export custom reading...', exact: true }).click();
const exLabels = await page.locator('.cr-panel .cr-check').allTextContents();
check(eq(exLabels, ['Use my melody setting', 'Hide music', 'Use Hebrew text in music']), 'D: the three options', exLabels);
await page.locator('.cr-check', { hasText: 'Hide music' }).locator('input').check();
await shot(page, 'c34-export', 'c35-export-filled.png');
const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download', exact: true }).click()]);
const file = path.join(TMP, dl.suggestedFilename());
await dl.saveAs(file);
check(dl.suggestedFilename() === 'E2E_Torah.ttreading', 'D: the file name', dl.suggestedFilename());
const doc = JSON.parse(fs.readFileSync(file, 'utf8'));
check(eq(doc, { format: 'tropetrainer-reading', version: 1, reading: { name: 'E2E Torah', type: 'torah', slots: { KOHEN: 'GEN1:1-1:5', LEVI: 'GEN1:5-1:7' } },
  options: { useMyMelody: false, hideMusic: true, hebrewInMusic: false } }), 'D: the exported file', doc);
await page.getByRole('button', { name: 'OK', exact: true }).click();

// E: delete
await page.getByRole('button', { name: 'Delete', exact: true }).click();
const ask = await message(page);
check(ask === 'Do you want to delete the custom reading E2E Torah?', 'E: the question', ask);
await page.getByRole('button', { name: 'Yes', exact: true }).click();
const gone = await message(page);
check(gone === 'Custom reading E2E Torah was deleted.', 'E: the deleted message', gone);
await page.getByRole('button', { name: 'OK', exact: true }).click();
check((await page.locator('select.cr-names option').count()) === 1, 'E: the list is empty', await page.locator('select.cr-names option').allTextContents());

// F: import it back (file picker), a hostile file, then a drop
await page.setInputFiles('.cr input[type=file]', file);
const imp = await message(page);
check(imp === 'Custom reading E2E Torah was imported.', 'F: imported', imp);
await page.getByRole('button', { name: 'OK', exact: true }).click();
const back = [await page.inputValue('#cr-name'), await slotText(page, 'Rishon'), await slotText(page, 'Sheini')];
check(eq(back, ['E2E Torah', 'GEN1:1-1:5', 'GEN1:5-1:7']), 'F: the form shows it', back);
const prefs = await page.evaluate(() => JSON.parse(localStorage.getItem('tt.prefs') ?? '{}').showMusic);
check(prefs === false, 'F: Hide music applied', prefs);
const bad = path.join(TMP, 'bad.ttreading');
fs.writeFileSync(bad, JSON.stringify({ ...doc, reading: { ...doc.reading, name: 'Bad', slots: { KOHEN: 'GEN1:5-1:1' } } }));
await page.setInputFiles('.cr input[type=file]', bad);
const refused = await message(page);
check(/^Could not import the custom reading: Slot KOHEN: .*reversed/.test(refused), 'F: a reversed range is refused', refused);
await page.getByRole('button', { name: 'OK', exact: true }).click();
// the verse cap: all of Genesis in one slot
const huge = path.join(TMP, 'huge.ttreading');
fs.writeFileSync(huge, JSON.stringify({ ...doc, reading: { ...doc.reading, name: 'Huge', slots: { KOHEN: 'GEN1:1-50:26' } } }));
await page.setInputFiles('.cr input[type=file]', huge);
const capped = await message(page);
check(/^Could not import the custom reading: Slot KOHEN: GEN1:1-50:26 has \d+ verses; at most 300/.test(capped), 'F: GEN1:1-50:26 is refused', capped);
await page.getByRole('button', { name: 'OK', exact: true }).click();
// importing over the saved E2E Torah asks first; No keeps the saved one, Yes replaces it
const over = path.join(TMP, 'over.ttreading');
fs.writeFileSync(over, JSON.stringify({ ...doc, reading: { ...doc.reading, slots: { KOHEN: 'GEN2:1-2:3' } } }));
await page.setInputFiles('.cr input[type=file]', over);
const q = await message(page);
check(q === 'A custom reading named E2E Torah is already saved. Do you want to replace it?', 'F: importing over a saved name asks first', q);
await page.getByRole('button', { name: 'No', exact: true }).click();
const kept = await page.evaluate(() => localStorage.getItem('tt.customReadings') ?? '');
check(kept.includes('KOHEN="GEN1:1-1:5"') && !kept.includes('GEN2:1-2:3'), 'F: No keeps the saved reading', kept.slice(0, 200));
await page.setInputFiles('.cr input[type=file]', over);
await message(page);
await page.getByRole('button', { name: 'Yes', exact: true }).click();
const replaced = await message(page);
check(/replaced the one saved under that name/.test(replaced), 'F: Yes replaces it', replaced);
await page.getByRole('button', { name: 'OK', exact: true }).click();
check(await slotText(page, 'Rishon') === 'GEN2:1-2:3', 'F: the form shows the replacement', await slotText(page, 'Rishon'));
await page.getByRole('button', { name: 'Cancel', exact: true }).click();
await page.waitForSelector(cr, { state: 'detached' });
const dropped = JSON.stringify({ ...doc, reading: { name: 'Dropped', type: 'haftarah', slots: { R1: 'ISA66:1-66:3', R2: 'HOS14:2-14:4' } }, options: { useMyMelody: false, hideMusic: false, hebrewInMusic: false } });
await page.evaluate((text) => {
  const dt = new DataTransfer();
  dt.items.add(new File([text], 'Dropped.ttreading', { type: 'application/json' }));
  window.dispatchEvent(new DragEvent('dragover', { dataTransfer: dt, cancelable: true }));
  window.dispatchEvent(new DragEvent('drop', { dataTransfer: dt, cancelable: true }));
}, dropped);
await page.waitForFunction(() => document.querySelector('h1.title')?.textContent === 'Dropped', null, { timeout: 10000 }).catch(() => {});
const dtitle = await page.textContent('h1.title');
check(dtitle === 'Dropped', 'F: a dropped file imports and opens', dtitle);
const dtabs = await page.locator('.tabs .tab button').evaluateAll((e) => e.map((x) => x.textContent?.trim()));
check(dtabs.length === 2, 'F: its two tabs', dtabs);

await browser.close();
fs.rmSync(TMP, { recursive: true, force: true });
if (failures.length) { console.log(`\n${failures.length} FAILED:\n  ${failures.join('\n  ')}`); process.exit(1); }
console.log('\nall passed');
