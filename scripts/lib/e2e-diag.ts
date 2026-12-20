// What an e2e run prints when it throws (tt-tzgh): a page-load timeout said only "waitForSelector: Timeout 20000ms
// exceeded", with no way to tell a slow box from a module that failed to load or an app error. A script records each
// page's failed requests and HTTP errors with netWatch, and its catch prints them with the console errors so far.
import fs from 'node:fs';
import type { Page } from 'playwright-core';

const at = () => new Date().toISOString().slice(11, 23);

/** Records the page's failed requests and 4xx/5xx responses (time, what, URL) into sink. */
export function netWatch(p: Page, sink: string[]): void {
  p.on('requestfailed', (r) => sink.push(`${at()} ${r.failure()?.errorText ?? 'failed'} ${r.url()}`));
  p.on('response', (r) => { if (r.status() >= 400) sink.push(`${at()} HTTP ${r.status()} ${r.url()}`); });
}

/** Printed by a script's catch before it rethrows. */
export function dumpOnThrow(errors: readonly string[], net: readonly string[]): void {
  let load = '?';
  try { load = fs.readFileSync('/proc/loadavg', 'utf8').split(' ').slice(0, 3).join(' '); } catch { /* not Linux */ }
  console.log(`THROWN at ${at()} UTC; load ${load}`);
  console.log('console errors so far:', JSON.stringify(errors.slice(-10)));
  console.log('failed requests so far:', JSON.stringify(net.slice(-15)));
}
