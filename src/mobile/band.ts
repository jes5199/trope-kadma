// The page scrolls (owner request: iOS Safari collapses its toolbar only when the document scrolls): the header and the tab
// strip stick at the top, the dock (the staff in Both, the player bar) at the bottom. The text shows between them: the
// "visible band". The sung word is kept inside it by scrolling the window, never an inner scroller.

/** The band the text shows in, in viewport pixels: under the tab strip (else the header), over the dock. */
export function visibleBand(doc: Document = document): { top: number; bottom: number } {
  const top = (doc.querySelector('.m-tabs') ?? doc.querySelector('header.m-head'))?.getBoundingClientRect().bottom ?? 0;
  const bottom = doc.querySelector('.m-dock')?.getBoundingClientRect().top ?? innerHeight;
  return { top, bottom: Math.max(bottom, top + 1) };
}

/** How far to scroll the window so a box at `r` (viewport pixels) shows inside `band`: 0 while it sits in the band's
 *  calm middle (from 15% to 75% of its height), else what centres it. Pure. */
export function bandScroll(r: { top: number; bottom: number }, band: { top: number; bottom: number }): number {
  const h = band.bottom - band.top;
  if (r.top >= band.top + h * 0.15 && r.bottom <= band.bottom - h * 0.25) return 0;
  return Math.round((r.top + r.bottom) / 2 - (band.top + band.bottom) / 2);
}

/** Keep `el` in the band (the sung word, as playback moves on). */
export function keepInBand(el: Element, smooth: boolean): void {
  const dy = bandScroll(el.getBoundingClientRect(), visibleBand(el.ownerDocument));
  if (dy) window.scrollBy({ top: dy, behavior: smooth ? 'smooth' : 'auto' });
}
