// The mobile reader's staff strip (slice 4, tt-ri6s.12): one tab's staff (ui/tabStaff.ts, the same notes the
// workalike draws) laid out as ONE long system that scrolls sideways in its own container (StaffView.tsx). Pure.
import { layoutSystems } from '../core/staff/layout';
import type { StaffItem } from '../core/staff/model';
import type { StaffDecor } from '../core/staff/decor';
import type { ReadingRow } from '../core/readings';
import { drawSystem, systemOfEv, type SystemDraw } from '../ui/staffGeometry';

type Measure = (text: string, bold: boolean) => number;

/** The strip's systems: one, unless the decor forces a break (a folded repeat on its own system); drawn side by side. */
export function stripDraws(items: StaffItem[], rows: ReadingRow[], decor: StaffDecor, measure: Measure): SystemDraw[] {
  return layoutSystems(items, rows, Infinity, measure, decor).map((s) => drawSystem(s, { measure }));
}

/** Where the chant is in a tab: the call part's offset into the tab's rows (0: the tab; > 0: its folded repeat) and
 *  the index mark within that part (ui/chant.ts ChantWord.local). */
export type SungAt = { tab: string; offset: number; local: number };

/** The staff event being sung on the tab `tab` (its repeat's marks count on from `againEv`), or null. */
export function sungEv(at: SungAt | null, tab: string, againEv: number): number | null {
  if (!at || at.tab !== tab) return null;
  return at.offset > 0 ? againEv + at.local : at.local;
}

/** An event's x on the strip (px at scale 1, from the strip's left; the systems sit side by side), or null. */
export function evStripX(draws: readonly SystemDraw[], ev: number | null): number | null {
  const s = systemOfEv(draws, ev);
  if (s < 0) return null;
  const h = draws[s].hits.find((x) => x.ev === ev);
  if (!h) return null;
  let x0 = 0;
  for (let i = 0; i < s; i++) x0 += draws[i].width;
  return x0 + h.x + h.width / 2;
}

/** The scrollLeft that keeps `x` (scaled px) comfortably in view: unchanged (null) while it sits between 15% and 75% of
 *  the view, else the view moved so it lands at 30% (clamped at the strip's start). */
export function stripScroll(view: { left: number; width: number }, x: number): number | null {
  const rel = x - view.left;
  if (rel >= view.width * 0.15 && rel <= view.width * 0.75) return null;
  return Math.max(0, Math.round(x - view.width * 0.3));
}
