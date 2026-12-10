// The info page's "most recent fix" time (the Early test version card): the build writes the date as the no-JS
// fallback; on the page, a fix under 24 hours old reads as its time of day in Pacific time instead.
const TZ = 'America/Los_Angeles';
const DAY_MS = 24 * 60 * 60 * 1000;

/** "fixed at 12:17 AM Pacific time" when `at` is under 24 h before `now`, else "fixed on 9 December 2026" (Pacific date). */
export function fixWhen(at: Date, now: Date): string {
  const age = now.getTime() - at.getTime();
  if (age >= 0 && age < DAY_MS) {
    const t = new Intl.DateTimeFormat('en-US', { timeZone: TZ, hour: 'numeric', minute: '2-digit' }).format(at);
    return `fixed at ${t} Pacific time`;
  }
  return fixedOn(at);
}

/** "fixed on 9 December 2026" (the Pacific date): the build's text (tools/mobile-route-plugin.ts fillInfoStats {{FIX_WHEN}}). */
export function fixedOn(at: Date): string {
  const d = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, day: 'numeric', month: 'long', year: 'numeric' }).format(at);
  return `fixed on ${d}`;
}

/** Rewrites each `.m-info-fix[data-at]` span from its timestamp; leaves the build's text if the timestamp is bad. */
export function applyFixWhen(root: ParentNode, now = new Date()): void {
  for (const el of root.querySelectorAll<HTMLElement>('.m-info-fix[data-at]')) {
    const at = new Date(el.dataset.at ?? '');
    if (!Number.isNaN(at.getTime())) el.textContent = fixWhen(at, now);
  }
}
