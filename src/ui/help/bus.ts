// The Help buttons (toolbar, What you hear / What you see panels, Manage sections, the Tutor dialog) ask App to open
// the user guide at a page (a file name from core/help/guide.ts HELP_TOPIC), or at the top of the guide (null).
// Where focus returns on close is captured at the press: the pressed button, and, when it sits in a drop-down panel
// (which closes, detaching it), that panel's toolbar button as the fallback.
export type HelpOpener = { el: HTMLElement | null; fallback: HTMLElement | null };
const listeners = new Set<(page: string | null, opener: HelpOpener) => void>();

function captureOpener(): HelpOpener {
  const el = (typeof document !== 'undefined' ? document.activeElement : null) as HTMLElement | null;
  const fallback = el?.closest?.('.menu-wrap')?.querySelector<HTMLElement>(':scope > button') ?? null;
  return { el, fallback };
}

export const openHelp = (page: string | null = null) => {
  const opener = captureOpener();
  listeners.forEach((f) => f(page, opener));
};

/** Subscribe (App); returns the unsubscribe. */
export function onOpenHelp(f: (page: string | null, opener: HelpOpener) => void): () => void {
  listeners.add(f);
  return () => { listeners.delete(f); };
}
