import type { Plugin, Connect } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LEGACY_HOME, isInfoPath, isMobileRoute, oldMobileTarget, pathOf } from '../src/mobile/base';
import { readRedirect } from '../src/mobile/niceUrl';

// (isMobileRoute lives in base.ts, pure: deploy/edge.ts imports it without this file's node imports)
export { isMobileRoute };

export type DevRoute = { redirect: string; status?: 302 } | { serve: '/mobile.html' | '/index.html' } | null;

/** The dev/preview server's routing. The workalike stays at `/` there (every e2e tool opens it): a 301 for an old
 *  slice-1 address and for an old reader address (to its nice one, as deploy/edge.ts), mobile.html for the reader's routes and the info page's other address (`/info`), index.html for
 *  LEGACY_HOME. Pure, for tests. */
export function devRoute(url: string | undefined): DevRoute {
  const path = pathOf(url);
  const search = (url ?? '').slice(path.length).replace(/#.*$/, '');
  const old = oldMobileTarget(path, search);
  if (old) {
    const p = pathOf(old), q = old.slice(p.length);
    const nice = isMobileRoute(p) ? readRedirect(p, q) : null;
    return nice?.status === 302 ? { redirect: nice.to, status: 302 } : { redirect: nice ? nice.to : old };
  }
  const read = isMobileRoute(path) ? readRedirect(path, search) : null;
  if (read) return read.status === 302 ? { redirect: read.to, status: 302 } : { redirect: read.to };
  if (path === LEGACY_HOME.replace(/\/$/, '')) return { redirect: LEGACY_HOME + search };
  if (isMobileRoute(path) || (path !== '/' && isInfoPath(path))) return { serve: '/mobile.html' };
  if (path === LEGACY_HOME) return { serve: '/index.html' };
  return null;
}

// the package is ESM: no __dirname (tsx fails a graph with top-level await that uses it: scripts/mobile-e2e.ts)
const HERE = path.dirname(fileURLToPath(import.meta.url));
/** The generated validation index (scripts/validation-index.ts; its stale check covers `stats`). */
export const VALIDATION_JSON = path.resolve(HERE, '../src/mobile/generated/validation.json');
/** The most recent engine fix, written by hand (tests/unit/last-fix.test.ts fails when docs/OBSERVED.md has a newer
 *  rule-making reference batch than its `batch`). */
export type InfoStats = { verified: number; total: number; byCapture: number; verses?: number; verseTotal?: number;
  /** every catalogue reading (the page counts `total`, the readings the original offers) */ catalogue?: { verified: number; total: number; byCapture: number } };
export const formatCount = (n: number): string => n.toLocaleString('en-US');

/** mobile.html with the info page's numbers filled in from the validation index, never typed by hand: {{R}}, {{N}} of
 *  {{M}} (readings), {{V}} of {{VT}} (verses) and {{READINGS}} (the card's readings count before "whole readings":
 *  "1,037" once every reading the original offers is verified, N = M, else "1,000 of 1,037"). Throws when the index has no stats, when a
 *  placeholder the html uses has no data, or when a placeholder is left, so a build cannot ship the braces. A
 *  placeholder the html does not use needs no data. */
export function fillInfoStats(html: string, stats: InfoStats | undefined): string {
  if (!stats || !Number.isInteger(stats.verified) || !Number.isInteger(stats.total) || !Number.isInteger(stats.byCapture))
    throw new Error('validation.json has no stats: regenerate it (scripts/validation-index.ts)');
  const count = (name: string, n: number | undefined) => {
    if (!Number.isInteger(n)) throw new Error(`mobile.html uses {{${name}}} but validation.json's stats have no count for it: regenerate it (scripts/validation-index.ts)`);
    return formatCount(n!);
  };
  // {{R}}: readings recorded whole from the original and matched exactly; {{N}} of {{M}}: readings matched verse by verse
  // in some one melody (owner request); {{V}} of {{VT}}: verses matched exactly in some melody, of the Bible verses in the
  // readings data (scripts/validation-index.ts stats)
  const N = formatCount(stats.verified), M = formatCount(stats.total);
  const fills: Record<string, () => string> = {
    R: () => formatCount(stats.byCapture), N: () => N, M: () => M,
    V: () => count('V', stats.verses), VT: () => count('VT', stats.verseTotal),
    READINGS: () => (stats.verified === stats.total ? N : `${N} of ${M}`),
  };
  let out = html;
  for (const [name, fill] of Object.entries(fills)) if (out.includes(`{{${name}}}`)) out = out.replaceAll(`{{${name}}}`, fill());
  if (/\{\{[A-Z_]+\}\}/.test(out)) throw new Error('mobile.html: an unfilled {{...}} placeholder');
  return out;
}
export const readInfoStats = (): InfoStats | undefined => (JSON.parse(fs.readFileSync(VALIDATION_JSON, 'utf8')) as { stats?: InfoStats }).stats;

/** The mobile UI (mobile.html, src/mobile) in the dev server and in `vite preview` (the built dist/mobile.html). */
export function mobileRoutePlugin(): Plugin {
  const rewrite: Connect.NextHandleFunction = (req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    const r = devRoute(req.url);
    if (r && 'redirect' in r) { res.statusCode = r.status ?? 301; res.setHeader('Location', r.redirect); res.end(); return; }
    if (r) req.url = r.serve;
    next();
  };
  return {
    name: 'tt-mobile-route',
    configureServer(server) { server.middlewares.use(rewrite); },
    configurePreviewServer(server) { server.middlewares.use(rewrite); },
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) { return path.basename(ctx.filename) === 'mobile.html' ? fillInfoStats(html, readInfoStats()) : html; },
    },
  };
}
