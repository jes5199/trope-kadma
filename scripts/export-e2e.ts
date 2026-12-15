// End-to-end check of Export readings (tt-v0n, M10; reference msg 50706 item 3, shots/m704/3a, 3d) in Playwright's cached
// headless Chromium. Usage: start a dev server on a free port (never the user's 5199), e.g.
//   nice -19 npx vite --port 5191 --strictPort --host 127.0.0.1 &
//   nice -19 npx tsx scripts/export-e2e.ts [baseUrl] [--shots]
// With --shots, writes docs/evidence/export-dialog.png.
// Checks: the toolbar Export opens "Export readings", empty ("No tracks added for export"); Add current text on
// B'reisheet gives "Exporting 150 tracks", Kohen's GEN1:1 = 1; Manage sections down to Maftir alone, Clear track list,
// Add: 4 tracks; Download audio (zip): the downloaded zip has 4 WAV entries named "<nn> … GEN6.5.wav" …, the first a
// 16-bit mono 11,025 Hz WAV whose length is within 2 % of the samples Play generates for that verse ("Play to end of
// Verse" on its first word). Exits non-zero on any failure.
import { chromium } from 'playwright-core';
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

const base = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'http://127.0.0.1:5191';
const shots = process.argv.includes('--shots');
const EVID = path.resolve(import.meta.dirname, '../docs/evidence');
const failures: string[] = [];
const check = (ok: boolean, what: string, detail: unknown) => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${what}: ${JSON.stringify(detail)}`);
  if (!ok) failures.push(what);
};

/** A store-only zip's entries (end record → central directory → local headers). */
function unzip(b: Buffer): { name: string; data: Buffer }[] {
  const end = b.length - 22;
  if (b.readUInt32LE(end) !== 0x06054b50) throw new Error('no zip end record');
  let cd = b.readUInt32LE(end + 16);
  const out = [];
  for (let i = b.readUInt16LE(end + 10); i > 0; i--) {
    const size = b.readUInt32LE(cd + 24), nl = b.readUInt16LE(cd + 28), lo = b.readUInt32LE(cd + 42);
    const name = b.subarray(cd + 46, cd + 46 + nl).toString('utf8');
    const start = lo + 30 + b.readUInt16LE(lo + 26);
    out.push({ name, data: b.subarray(start, start + size) });
    cd += 46 + nl + b.readUInt16LE(cd + 30) + b.readUInt16LE(cd + 32);
  }
  return out;
}

const browser = acknowledgeStyleNotices(await chromium.launch({ executablePath: findChromium(), args: ['--autoplay-policy=no-user-gesture-required'] }));
let dlDir = '';   // the download's temp dir, removed in the finally
try {
  const errors: string[] = [];
  const page = await browser.newPage({ viewport: { width: 1400, height: 1000 }, acceptDownloads: true });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.location().url)) errors.push(`${m.text()} ${m.location().url}`); });
  await page.goto(`${base}/?norecent#${encodeURIComponent("B'reisheet")}/0/KOHEN`);
  await page.waitForSelector('.hebrew .w[data-key="0.0"]', { timeout: 60000 });

  await page.click('.toolbar button.export');
  await page.waitForSelector('.ex');
  check(await page.textContent('.ex .rc-title') === 'Export readings', 'title', await page.textContent('.ex .rc-title'));
  check(await page.textContent('.ex-status') === 'No tracks added for export', 'empty status', await page.textContent('.ex-status'));
  await page.click('.ex-add');
  check(await page.textContent('.ex-status') === 'Exporting 150 tracks', "B'reisheet: 150 tracks", await page.textContent('.ex-status'));
  await page.locator('.ex-section').first().locator('.ex-box').click();
  const first = await page.$$eval('.ex-track', (els) => els.slice(0, 3).map((e) => e.textContent));
  check(JSON.stringify(first) === JSON.stringify(['GEN1:11', 'GEN1:22', 'GEN1:33']), 'Kohen expanded: GEN1:1 = 1 …', first);
  if (shots) { fs.mkdirSync(EVID, { recursive: true }); await page.locator('.ex').screenshot({ path: path.join(EVID, 'export-dialog.png') }); }
  await page.click('.ex-close');

  // Manage sections: Maftir alone (GEN6:5-6:8, 4 verses)
  await page.click('.tabs .tab:nth-child(1) input');
  await page.waitForSelector('.ms-item');
  await page.click('.ms-bottom .ms-btn:has-text("Clear all boxes")');
  await page.click('.ms-item:nth-child(8) input');
  await page.click('.ms-right .ms-btn:has-text("OK")');
  // OK stays on (jumps back to) the first tab even when it is unticked; show Maftir to play its first verse
  await page.click('.tabs .tab:nth-child(8) .tab-name');
  await page.waitForFunction(() => location.hash.endsWith('/MAFTIR'), null, { timeout: 10000 }).catch(() => {});
  await page.waitForSelector('.hebrew .w[data-key="0.0"]');
  check(await page.evaluate(() => location.hash.endsWith('/MAFTIR')), 'Maftir shown', await page.evaluate(() => location.hash));

  // the verse's playback length: Play to end of Verse on its first word (generated samples)
  await page.click('.hebrew .w[data-key="0.0"]');
  await page.click('.play-opt-caret');
  await page.click('.play-menu-item[data-mode="verse"]');
  await page.waitForFunction(() => window.__chant?.done === true, null, { timeout: 180000 });
  const played = await page.evaluate(() => window.__chant!.samples);
  await page.click('.tb.stop').catch(() => {});

  await page.click('.toolbar button.export');
  await page.waitForSelector('.ex');
  // b8 2c: Clear asks "Are you sure you want to delete all tracks?"; No keeps the list, Yes clears it
  let asked = '';
  page.once('dialog', (d) => { asked = d.message(); void d.dismiss(); });
  await page.click('.ex-clear');
  check(asked === 'Are you sure you want to delete all tracks?' && await page.textContent('.ex-status') === 'Exporting 150 tracks', 'Clear asks; No keeps the list', [asked, await page.textContent('.ex-status')]);
  page.once('dialog', (d) => { void d.accept(); });
  await page.click('.ex-clear');
  check(await page.textContent('.ex-status') === 'No tracks added for export', 'Clear, Yes: empty', await page.textContent('.ex-status'));
  await page.click('.ex-add');
  check(await page.textContent('.ex-status') === 'Exporting 4 tracks', 'Maftir alone: 4 tracks', await page.textContent('.ex-status'));
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 300000 }), page.click('.ex-go')]);
  dlDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ttexport-'));
  const file = path.join(dlDir, dl.suggestedFilename());
  await dl.saveAs(file);
  check(dl.suggestedFilename() === "B'reisheet - Shabbat.zip", 'download name', dl.suggestedFilename());
  const e = unzip(fs.readFileSync(file));
  check(e.length === 4, 'zip entries', e.map((x) => x.name));
  check(e[0]?.name === "01 B'reisheet - Shabbat Maftir GEN6.5.wav", 'first entry name', e[0]?.name);
  const w = e[0].data;
  const hdr = { riff: w.toString('latin1', 0, 4), wave: w.toString('latin1', 8, 12), fmt: w.readUInt16LE(20), ch: w.readUInt16LE(22), rate: w.readUInt32LE(24), bits: w.readUInt16LE(34), data: w.readUInt32LE(40) };
  check(hdr.riff === 'RIFF' && hdr.wave === 'WAVE' && hdr.fmt === 1 && hdr.ch === 1 && hdr.rate === 11025 && hdr.bits === 16 && hdr.data === w.length - 44, 'first WAV header', hdr);
  const samples = hdr.data / 2;
  check(Math.abs(samples - played) <= played * 0.02, 'first WAV duration ≈ the verse\'s playback', { wavSec: samples / 11025, playSec: played / 11025 });
  check(errors.length === 0, 'no page errors', errors);
} finally {
  await browser.close();
  if (dlDir) fs.rmSync(dlDir, { recursive: true, force: true });
}
if (failures.length) { console.log(`${failures.length} FAILED`); process.exit(1); }
console.log('ALL PASS');
