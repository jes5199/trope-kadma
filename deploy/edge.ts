// The public site's edge worker (Cloudflare Workers, worker "trope-kadma"; docs/DEPLOY.md). It runs before the static
// assets (run_worker_first) and only routes; every byte it serves comes from the built dist/ via env.ASSETS.
// Every address comes from src/mobile/base.ts ("the move", owner request):
//   www.tropekadma.com/...  -> 301 to the apex, path and query kept
//   /  (and /info)          -> mobile.html: the info page (its text is in mobile.html's static HTML: curl shows it)
//   /read, /read/<nice>?..  -> mobile.html: the reader (this week's reading; a permalink). isMobileRoute decides.
//   /read/<old id>?v=1&at=  -> 301 to its nice address in one hop (niceUrl.ts, jes 2026-12-08): /read/B'reisheet?at=LEVI
//                              -> /read/breisheet#sheini (the tab is a #fragment in the Location; browsers keep it)
//   /read/<other words>     -> 302 to the Readings search (/readings?q=<words>): another spelling, an ambiguous short form
//   /readings?view=&q=      -> mobile.html: the Readings picker as a page (isMobileRoute too)
//   /m, /m/...              -> 301 to the same path under /read, as its nice address (/m/read/X?v=1 -> /read/x?…)
//   /legacy                 -> 301 to /legacy/
//   /legacy/                -> the workalike (index.html; its assets are absolute paths, its routes are #hashes)
//   anything else           -> the static asset, as is
import { LEGACY_HOME, isInfoPath, isMobileRoute, oldMobileTarget } from '../src/mobile/base';
import { readRedirect } from '../src/mobile/niceUrl';

export const APEX = 'tropekadma.com';

export interface Env { ASSETS: { fetch(req: Request): Promise<Response> } }

/** The routing decision alone (pure, for tests): a redirect, an asset path to serve instead, or pass through. */
export type Route = { redirect: string; status: 301 | 302 } | { asset: string } | { pass: true };

export function route(url: URL): Route {
  if (url.hostname === `www.${APEX}`) {
    const to = new URL(url); to.hostname = APEX; to.port = '';
    return { redirect: to.toString(), status: 301 };
  }
  const p = url.pathname;
  const old = oldMobileTarget(p, url.search);
  if (old) {
    const u = new URL(old, url);
    const nice = isMobileRoute(u.pathname) ? readRedirect(u.pathname, u.search) : null;
    return { redirect: new URL(nice ? nice.to : old, url).toString(), status: nice?.status ?? 301 };
  }
  const read = isMobileRoute(p) ? readRedirect(p, url.search) : null;
  if (read) return { redirect: new URL(read.to, url).toString(), status: read.status };
  if (p === LEGACY_HOME.replace(/\/$/, '')) return { redirect: new URL(LEGACY_HOME + url.search, url).toString(), status: 301 };
  if (p === LEGACY_HOME) return { asset: '/' };
  if (isInfoPath(p) || isMobileRoute(p)) return { asset: '/mobile' };
  return { pass: true };
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const r = route(new URL(req.url));
    if ('redirect' in r) return Response.redirect(r.redirect, r.status);
    if ('asset' in r) return env.ASSETS.fetch(new Request(new URL(r.asset, req.url), { method: req.method, headers: req.headers }));
    return env.ASSETS.fetch(req);
  },
};
