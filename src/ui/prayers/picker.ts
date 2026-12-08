// The Navigator's data (tt-co6): the "<Select a prayer list>" drop-down and the prayer list (tree), over
// core/prayers/catalog.ts. Pure. Evidence: shots/tef21 prayer-lists.png, weekday-evening-list.png, demo-*.png, the
// user guide's PrayerTab.jpg (docs/PRAYERS.md §6).
import type { Service, ServiceItem, ServiceSection } from '../../core/prayers/catalog';
import { listedFor } from './options';

/** The services in services.json's Service_Order (ties by Service_Idx). */
export function orderedServices(all: readonly Service[]): Service[] {
  return [...all].sort((a, b) => a.order - b.order || a.idx - b.idx);
}

/** The drop-down's entries for a prayer book (options.ts listedFor), in Service_Order. */
export function listedServices(all: readonly Service[], nusach: string): Service[] {
  return orderedServices(all).filter((s) => listedFor(nusach, s));
}

/** A service's label in the drop-down: its Service_Description (prayer-lists.png: "Weekday Afternoon - Orthodox -
 *  Nusach Ashkenaz", verbatim with the data's own inconsistency), trimmed. */
export const serviceLabel = (s: Pick<Service, 'description' | 'file'>): string => s.description.trim() || s.file.replace(/\.svc$/i, '');

/** The drop-down's first entry, shown at all times: choosing a service loads its list and the drop-down goes back to it
 *  (every shot shows "<Select a prayer list>" above a loaded list). */
export const SELECT_PROMPT = '<Select a prayer list>';

/** A service's selectable items with their section (headers are not selectable). */
export type PickItem = { section: ServiceSection; item: ServiceItem };
export const serviceItems = (s: Service): PickItem[] => s.sections.flatMap((section) => section.items.map((item) => ({ section, item })));

/** What prefs persist: the service's Service_Name and the item's Service_Selection_Idx. */
export type PrayerPick = { service: string; item: number };
export type Picked = { service: Service; section: ServiceSection; item: ServiceItem | null };

/**
 * The persisted pick resolved against the catalogue. No service ('' or one no longer present): null, an empty
 * Navigator (main-default.png). A service whose item is gone (or -1): the service, no item. Ours: the original's
 * memory of the last prayer across runs is UNVERIFIED.
 */
export function resolvePick(all: readonly Service[], p: PrayerPick): Picked | null {
  const service = all.find((s) => s.file === p.service);
  if (!service) return null;
  const hit = serviceItems(service).find((x) => x.item.idx === p.item);
  return hit ? { service, ...hit } : { service, section: service.sections[0], item: null };
}

/** The pick choosing a service makes: that service and its first prayer, shown (weekday-evening-list.png: V'hu Rachum,
 *  the list's first, selected and on screen; UNVERIFIED whether 2.1 opens it by itself). */
export function pickService(s: Service): PrayerPick {
  return { service: s.file, item: serviceItems(s)[0]?.item.idx ?? -1 };
}

/** Prev / Next: the item before / after the current one in the service's list, across sections; null at either end. */
export function stepItem(s: Service, item: number, dir: -1 | 1): number | null {
  const items = serviceItems(s);
  const i = items.findIndex((x) => x.item.idx === item);
  const j = i < 0 ? (dir > 0 ? 0 : -1) : i + dir;
  return j >= 0 && j < items.length ? items[j].item.idx : null;
}
