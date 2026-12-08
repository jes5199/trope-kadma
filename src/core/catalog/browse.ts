/**
 * PORT-ONLY: the whole catalogue by category, for the "Browse all readings…" view of the Select reading dialog. The
 * original's controls as we have built them (calendar lists at any year offset, every cycle) still leave 37 options
 * unopened: the Demo readings, haftarot no date selects, the five separate Megillat readings and two more (bead
 * tt-6xb; docs/OBSERVED.md "2026-12-07 reference batch 21"; pinned in tests/corpus/m7-picker.test.ts). This
 * keeps every option openable; it goes away only when nothing is left unreachable.
 */
import { CATEGORY_ORDER, type Category } from './categories';
import { isMaftirOption, type SedrotReading } from './sedrot';

export type BrowseOption = { optionIdx: number; label: string; detail: string; openable: boolean };
export type BrowseReading = { reading: string; options: BrowseOption[] };
export type BrowseCategory = { category: Category; readings: BrowseReading[] };

/** Every non-Maftir option of every reading, grouped by category in CATEGORY_ORDER, in file order. */
export function browseCatalogue(catalog: SedrotReading[]): BrowseCategory[] {
  return CATEGORY_ORDER.map((category) => ({
    category,
    readings: catalog
      .map((r) => ({
        reading: r.name,
        options: r.options.flatMap((o, i) => (o.category !== category || isMaftirOption(o) ? [] : [{
          optionIdx: i,
          label: o.name || '(unnamed option)',
          detail: [o.type, o.cycle && o.cycle !== '0' ? `cycle ${o.cycle}` : ''].filter(Boolean).join(', '),
          openable: o.parts.length > 0,
        }])),
      }))
      .filter((r) => r.options.length > 0),
  })).filter((c) => c.readings.length > 0);
}
