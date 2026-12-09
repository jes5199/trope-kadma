// NOT in the e2e sweep yet (named *-check.ts, not *-e2e.ts, so the sweep coverage test does not require it): WebKit needs
// the extra-libs launcher wired in for the sweep and its second check has not yet run green on this box (bead: mobile-e2e --webkit).
// Two quick taps on a word sing that word alone (owner request), in WebKit at iPhone size with touch: the second tap of
// a pair is iOS Safari's double-tap-zoom gesture unless the text is touch-action: manipulation (mobile.css).
// Headless WebKit does not run Safari's zoom gesture itself (nor, on this box, an audio clock), so this checks (1) the
// computed touch-action on the words, which is what lets Safari deliver the second tap, and (2) that tap, tap (300 ms
// apart) gets to the handler: one tap leaves Play, the second starts the one-word chant. The zoom itself: jes's iPhone.
//   npx tsx scripts/tap-tap-webkit-check.ts [baseUrl=http://127.0.0.1:5193]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { webkit } from 'playwright-core';

function findWebkit(): string {
  const root = path.join(os.homedir(), '.cache', 'ms-playwright');
  const dirs = fs.existsSync(root) ? fs.readdirSync(root).filter((d) => /^webkit-\d+$/.test(d)).sort().reverse() : [];
  for (const d of dirs) for (const rel of ['pw_run.sh', 'minibrowser-wpe/MiniBrowser', 'minibrowser-gtk/MiniBrowser']) {
    const exe = path.join(root, d, rel);
    if (fs.existsSync(exe)) return exe;
  }
  throw new Error(`no cached WebKit under ${root}`);
}

const base = process.argv[2] ?? 'http://127.0.0.1:5193';
const failures: string[] = [];
const check = (ok: boolean, what: string, detail: unknown) => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${what}: ${JSON.stringify(detail)}`);
  if (!ok) failures.push(what);
};

// This box has no root: the WebKit build's missing system libraries (libevent, gstreamer bases, …) are unpacked from the
// distro's .debs into PW_WEBKIT_LIBS (default ~/.local/share/pw-webkit-libs/root/usr/lib/x86_64-linux-gnu). The bundle's own
// MiniBrowser wrapper overwrites LD_LIBRARY_PATH, so when that dir exists we launch through a copy of the wrapper that
// appends it (same variables, same binary).
const extraLibs = process.env.PW_WEBKIT_LIBS ?? path.join(os.homedir(), '.local/share/pw-webkit-libs/root/usr/lib/x86_64-linux-gnu');
function launcher(): string {
  const exe = findWebkit();
  if (!fs.existsSync(extraLibs)) return exe;
  const mb = path.join(path.dirname(exe), 'minibrowser-wpe');
  const wrap = path.join(os.tmpdir(), `pw-webkit-minibrowser-${process.pid}.sh`);
  fs.writeFileSync(wrap, `#!/bin/sh\nexport WEBKIT_EXEC_PATH="${mb}/bin"\nexport WEBKIT_INJECTED_BUNDLE_PATH="${mb}/lib"\n`
    + `export WEBKIT_INSPECTOR_RESOURCES_PATH="${mb}/share"\nexport LD_LIBRARY_PATH="${mb}/lib:${mb}/sys/lib:${extraLibs}"\n`
    + `exec "${mb}/bin/MiniBrowser" "$@"\n`, { mode: 0o755 });
  process.on('exit', () => { try { fs.unlinkSync(wrap); } catch { /* gone */ } });
  return wrap;
}
const browser = await webkit.launch({ executablePath: launcher() });
try {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`${base}/read/B'reisheet`);
  await page.waitForSelector('.m-text .m-w', { timeout: 60000 });
  const ta = await page.evaluate(() => {
    const w = document.querySelectorAll('.m-text .m-w')[2] as HTMLElement;
    return { word: getComputedStyle(w).touchAction, text: getComputedStyle(document.querySelector('.m-text')!).touchAction };
  });
  check(ta.word === 'manipulation' && ta.text === 'manipulation', 'the words are touch-action: manipulation (no double-tap zoom eats the 2nd tap)', ta);
  // Headless WebKit on this box has no running audio clock, so no word is ever highlighted as sung; what is observable
  // is the player's state: one tap only moves the cursor (Play stays Play), the second tap on it starts the chant.
  const w = page.locator('.m-text .m-w').nth(2);
  const label = () => page.getAttribute('.m-play', 'aria-label');
  const before = await label();
  await w.tap();
  await page.waitForTimeout(300);
  const afterOne = await label();
  const cursor = await w.evaluate((e) => e.classList.contains('sel') || e.getAttribute('aria-current') !== null || e.className);
  await w.tap();
  const afterTwo = await page.waitForFunction(() => document.querySelector('.m-play')?.getAttribute('aria-label') !== 'Play', null, { timeout: 15000 })
    .then(() => label()).catch(() => label());
  check(before === 'Play' && afterOne === 'Play', 'one tap only moves the cursor', { before, afterOne, cursor });
  check(afterTwo !== 'Play', 'the second tap on the same word starts its chant (the player leaves Play)', { afterTwo });
  check(errors.length === 0, 'no page errors', errors);
} finally {
  await browser.close();
}
console.log(failures.length ? `\n${failures.length} FAILED: ${failures.join('; ')}` : '\nALL PASS');
process.exit(failures.length ? 1 : 0);
