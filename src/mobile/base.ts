// Where the mobile UI lives: THE one place its addresses are written (owner request, "the move": the site root is
// the info page, the reader is at /read, the workalike at /legacy/). Every address the app, the router
// (tools/mobile-route-plugin.ts, deploy/edge.ts), the tests and scripts/mobile-e2e.ts make or read derives from these.

/** The reader's base: `/read` opens this week's reading; `/read/<id>?...` is a permalink. No trailing slash. */
export const READ_BASE = '/read';
/** The reader's home (this week's reading). */
export const READ_HOME = READ_BASE;
/** The prefix of a reading's address: `/read/`. */
export const READ_PREFIX = `${READ_BASE}/`;
/** The info page's addresses: `/` on the public site; `/info` too (the dev/preview server keeps the workalike at `/`). */
export const INFO_PATHS: readonly string[] = ['/', '/info'];
/** Slice 1's base: `/m`, `/m/...` links 301 to the same path under READ_BASE (`/m/read/X?v=1` -> `/read/X?v=1`). */
export const OLD_MOBILE_BASE = '/m';
/** The workalike on the public site (index.html). */
export const LEGACY_HOME = '/legacy/';

/** The Readings picker as a page of its own (mobile-5, owner request): `/readings?view=book&q=Noach`. */
export const READINGS_PATH = '/readings';

/** True for the Readings page's address (with or without a trailing slash). */
export const isReadingsPath = (pathname: string): boolean => pathname === READINGS_PATH || pathname === `${READINGS_PATH}/`;

/** The Readings page's state in its address: the view (only By book is written), the search, and By calendar's anchor
 *  date (`date=YYYY-MM-DD`; absent: today). `today` is the test clock (`?today=`, week.ts todayAbs), carried along so a
 *  step on a test page keeps its clock. */
export function readingsUrl(page: { view?: 'calendar' | 'book'; q?: string; date?: string; today?: string }): string {
  // (named `page`, not `s`: scripts/data-coverage.ts reads `s.date` as a services.json Service field)
  const p = new URLSearchParams();
  if (page.view === 'book') p.set('view', 'book');
  if (page.q?.trim()) p.set('q', page.q);
  if (page.date && isDateParam(page.date)) p.set('date', page.date);
  if (page.today) p.set('today', page.today);
  const qs = p.toString();
  return qs ? `${READINGS_PATH}?${qs}` : READINGS_PATH;
}
/** The Readings page's address read back. An invalid `date` (not a real YYYY-MM-DD in 1800-2299) is left out: today. */
export function readingsParams(search: string): { view?: 'calendar' | 'book'; q: string; date?: string } {
  const p = new URLSearchParams(search);
  const v = p.get('view');
  const date = p.get('date');
  return { ...(v === 'book' || v === 'calendar' ? { view: v } : {}), q: (p.get('q') ?? '').slice(0, 100),
    ...(date && isDateParam(date) ? { date } : {}) };
}
/** A real calendar date written YYYY-MM-DD, years 1800-2299 (the calendar's working span; 2026-02-30 is not one). */
export function isDateParam(s: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return false;
  const [y, mo, d] = [+m[1], +m[2], +m[3]];
  if (y < 1800 || y > 2299) return false;
  const t = new Date(Date.UTC(y, mo - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === mo - 1 && t.getUTCDate() === d;
}

/** True for the info page's address. */
export const isInfoPath = (pathname: string): boolean => INFO_PATHS.includes(pathname);

/** Where an old slice-1 address (`/m`, `/m/...`) now lives, path and query kept: `/m/read/X?v=1` -> `/read/X?v=1`,
 *  `/m`, `/m/` and anything else under it -> READ_HOME. null: not an old address. */
export function oldMobileTarget(pathname: string, search = ''): string | null {
  if (pathname !== OLD_MOBILE_BASE && !pathname.startsWith(`${OLD_MOBILE_BASE}/`)) return null;
  const rest = pathname.slice(OLD_MOBILE_BASE.length);
  const read = rest.startsWith(READ_PREFIX) && rest.length > READ_PREFIX.length ? rest : READ_HOME;
  return read + search;
}

/** A request URL's path (no query, no hash). */
export const pathOf = (url: string | undefined): string => (url ?? '').split(/[?#]/)[0];

/** True for a request the reader's page (mobile.html) answers: READ_BASE and any path under it that does not name a file
 *  with an extension (so /read/x.js stays a 404 rather than HTML); a reading's address always (its id may look like a
 *  file name). The info page is not here (isInfoPath): the dev/preview server keeps the workalike at `/` (devRoute). */
export function isMobileRoute(url: string | undefined): boolean {
  const path = pathOf(url);
  if (isReadingsPath(path)) return true; // the Readings page (mobile-5)
  if (path !== READ_BASE && !path.startsWith(READ_PREFIX)) return false;
  // a reading's address is always the page: its id may look like a file name (a range GEN.1.1-2.3 ends in ".3")
  if (path.length > READ_PREFIX.length && !path.slice(READ_PREFIX.length).includes('/')) return true;
  const last = path.slice(path.lastIndexOf('/') + 1);
  return !/\.[A-Za-z0-9]{1,8}$/.test(last);
}
