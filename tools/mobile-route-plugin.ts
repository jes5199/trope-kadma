import type { Plugin, Connect } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LEGACY_HOME, isInfoPath, isMobileRoute, oldMobileTarget, pathOf } from '../src/mobile/base';
import { readRedirect } from '../src/mobile/niceUrl';
import { fixedOn } from '../src/mobile/fixWhen';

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
export const LAST_FIX_JSON = path.resolve(HERE, '../src/mobile/generated/last-fix.json');
export type InfoStats = { verified: number; total: number; byCapture: number; verses?: number; verseTotal?: number;
  /** every catalogue reading (the page counts `total`, the readings the original offers) */ catalogue?: { verified: number; total: number; byCapture: number } };
export type LastFix = { at: string; phrase: string; batch: string; rule: string };
export const formatCount = (n: number): string => n.toLocaleString('en-US');
// text content keeps its quotes as typed (the card's "b'oznai"); an attribute value also escapes the double quote
const escapeText = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escapeAttr = (s: string) => escapeText(s).replace(/"/g, '&quot;');
/** last-fix.json's `at`: a UTC timestamp YYYY-MM-DDTHH:MM:SSZ, else throws (a typo must not ship as a wrong date) */
export function parseFixAt(at: string): Date {
  const d = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(at) ? new Date(at) : null;
  if (!d || Number.isNaN(d.getTime()) || d.toISOString().replace('.000Z', 'Z') !== at)
    throw new Error(`last-fix.json: "at" is not a UTC timestamp YYYY-MM-DDTHH:MM:SSZ: ${JSON.stringify(at)}`);
  return d;
}

/** mobile.html with the info page's numbers filled in, never typed by hand: from the validation index {{R}}, {{N}} of
 *  {{M}} (readings), {{V}} of {{VT}} (verses) and {{REST}} ("the rest", or "the remaining verses" once N = M); from last-fix.json {{FIX_PHRASE}} and {{FIX_WHEN}} (a span whose build
 *  text is "fixed on <date>" and whose data-at is the timestamp, for main.tsx: src/mobile/fixWhen.ts). Throws when the
 *  index has no stats, when a placeholder the html uses has no data, or when a placeholder is left, so a build cannot ship
 *  the braces. A placeholder the html does not use needs no data. */
export function fillInfoStats(html: string, stats: InfoStats | undefined, lastFix?: LastFix): string {
  if (!stats || !Number.isInteger(stats.verified) || !Number.isInteger(stats.total) || !Number.isInteger(stats.byCapture))
    throw new Error('validation.json has no stats: regenerate it (scripts/validation-index.ts)');
  const count = (name: string, n: number | undefined) => {
    if (!Number.isInteger(n)) throw new Error(`mobile.html uses {{${name}}} but validation.json's stats have no count for it: regenerate it (scripts/validation-index.ts)`);
    return formatCount(n!);
  };
  const fix = (name: string, key: 'phrase' | 'at') => {
    const v = lastFix?.[key];
    if (typeof v !== 'string' || !v) throw new Error(`mobile.html uses {{${name}}} but last-fix.json has no "${key}" (src/mobile/generated/last-fix.json)`);
    return v;
  };
  // {{R}}: readings recorded whole from the original and matched exactly; {{N}} of {{M}}: verse by verse (owner request);
  // {{V}} of {{VT}}: verses matched exactly in some melody, of the Bible verses in the readings data
  const fills: Record<string, () => string> = {
    R: () => formatCount(stats.byCapture), N: () => formatCount(stats.verified), M: () => formatCount(stats.total),
    V: () => count('V', stats.verses), VT: () => count('VT', stats.verseTotal),
    // {{REST}}: what is left to confirm. Every reading verified (N = M), "the rest" could only mean verses, so say so.
    REST: () => (stats.verified < stats.total ? 'the rest' : 'the remaining verses'),
    FIX_PHRASE: () => escapeText(fix('FIX_PHRASE', 'phrase')),
    FIX_WHEN: () => { const at = fix('FIX_WHEN', 'at'); return `<span class="m-info-fix" data-at="${escapeAttr(at)}">${escapeText(fixedOn(parseFixAt(at)))}</span>`; },
  };
  let out = html;
  for (const [name, fill] of Object.entries(fills)) if (out.includes(`{{${name}}}`)) out = out.replaceAll(`{{${name}}}`, fill());
  if (/\{\{[A-Z_]+\}\}/.test(out)) throw new Error('mobile.html: an unfilled {{...}} placeholder');
  return out;
}
export const readInfoStats = (): InfoStats | undefined => (JSON.parse(fs.readFileSync(VALIDATION_JSON, 'utf8')) as { stats?: InfoStats }).stats;
export const readLastFix = (): LastFix | undefined => (fs.existsSync(LAST_FIX_JSON) ? (JSON.parse(fs.readFileSync(LAST_FIX_JSON, 'utf8')) as LastFix) : undefined);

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
      handler(html, ctx) { return path.basename(ctx.filename) === 'mobile.html' ? fillInfoStats(html, readInfoStats(), readLastFix()) : html; },
    },
  };
}
