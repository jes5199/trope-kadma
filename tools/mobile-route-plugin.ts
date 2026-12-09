import type { Plugin, Connect } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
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

/** The generated validation index (scripts/validation-index.ts; its stale check covers `stats`). */
export const VALIDATION_JSON = path.resolve(__dirname, '../src/mobile/generated/validation.json');
export type InfoStats = { verified: number; total: number; byCapture: number };
export const formatCount = (n: number): string => n.toLocaleString('en-US');

/** mobile.html with the info page's count filled in: `{{N}} of {{M}} readings` from the validation index (never typed by
 *  hand). Throws when the index has no stats or a placeholder is left, so a build cannot ship the braces. */
export function fillInfoStats(html: string, stats: InfoStats | undefined): string {
  if (!stats || !Number.isInteger(stats.verified) || !Number.isInteger(stats.total) || !Number.isInteger(stats.byCapture))
    throw new Error('validation.json has no stats: regenerate it (scripts/validation-index.ts)');
  // {{R}}: readings recorded whole from the original and matched exactly; {{N}} of {{M}}: verse by verse (owner request)
  const out = html.replaceAll('{{R}}', formatCount(stats.byCapture)).replaceAll('{{N}}', formatCount(stats.verified)).replaceAll('{{M}}', formatCount(stats.total));
  if (/\{\{[A-Z]+\}\}/.test(out)) throw new Error('mobile.html: an unfilled {{...}} placeholder');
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
