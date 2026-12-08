// What a mobile address opens: a ReadingRef (profile.ts) → the catalogue option and its tabs, through the workalike's
// own lookups (ui/store.ts resolveSelection, core/custom customCatalog, core/calendar/picker). Pure.
import { tabParts, type Part, type SedrotOption, type SedrotReading } from '../core/catalog/sedrot';
import { BOOK_CODES } from '../core/catalog/range';
import { CUSTOM_TYPES, customCatalog, type CustomTypeId } from '../core/custom/custom';
import { openTarget, rowOptions } from '../core/calendar/picker';
import { thisWeekRow } from './week';
import type { Locale } from '../core/calendar/parsha';
import type { ReadingsDb } from '../core/readings';
import { resolveSelection } from '../ui/store';
import { recentLabel } from '../ui/recent';
import { styleType } from '../core/melody/styles';
import type { CatalogRef, RangeRef, ReadingRef } from './profile';

export type Opened = {
  title: string; option: SedrotOption; tabs: Part[];
  /** the tropedef TYPE its melody styles are of */ styleType: string;
};

/** The custom reading type a book's range is read as (the custom-readings form's book lists); null: none takes it. */
export function rangeType(code: string): CustomTypeId | null {
  for (const id of ['torah', 'megillah', 'haftarah'] as const) {
    if (CUSTOM_TYPES.find((t) => t.id === id)!.books.some((b) => b.code === code)) return id;
  }
  return null;
}

export const rangeText = (r: RangeRef) => `${r.code}${r.from.ch}:${r.from.v}-${r.to.ch}:${r.to.v}`;
const rangeTitle = (r: RangeRef) => {
  const book = CUSTOM_TYPES.flatMap((t) => t.books).find((b) => b.code === r.code)?.label ?? r.code;
  return `${book} ${r.from.ch}:${r.from.v}–${r.to.ch}:${r.to.v}`;
};

export function openRef(ref: ReadingRef, catalog: readonly SedrotReading[], db: ReadingsDb): Opened | { error: string } {
  if (ref.kind === 'range') {
    if (!BOOK_CODES[ref.code]) return { error: `${ref.code} is not a book code.` };
    const type = rangeType(ref.code);
    if (!type) return { error: `${ref.code} ranges cannot be opened as a reading.` };
    const slot = CUSTOM_TYPES.find((t) => t.id === type)!.slots[0].key;
    const [entry] = customCatalog([{ name: rangeTitle(ref), type, slots: { [slot]: rangeText(ref) } }], db);
    if (!entry) return { error: `${rangeText(ref)} is not a range of verses in the text.` };
    const option = entry.options[0];
    return { title: rangeTitle(ref), option, tabs: tabParts(option), styleType: styleType(option.type) };
  }
  const reading = catalog.find((r) => r.name === ref.reading);
  const first = reading?.options[ref.optionIdx]?.parts[0]?.key ?? '';
  const r = resolveSelection(catalog as SedrotReading[], { reading: ref.reading, optionIdx: ref.optionIdx, partKey: first,
    ...(ref.maftirIdx !== undefined && { maftirIdx: ref.maftirIdx }), ...(ref.annualMaftir && { annualMaftir: true as const }) });
  if (!r.ok) return { error: r.message };
  const tabs = tabParts(r.option);
  if (!tabs.length) return { error: `"${ref.reading}" has nothing to read.` };
  return { title: recentLabel(r.reading, r.option), option: r.option, tabs, styleType: styleType(r.option.type) };
}

/** This week's reading: the Select reading dialog's row for `today` and its preselected line (picker.ts initialRow,
 *  rowOptions, openTarget), as a ref. Null when the calendar offers nothing openable. */
export function thisWeek(catalog: readonly SedrotReading[], today: number, locale: Locale): CatalogRef | null {
  const row = thisWeekRow(today, locale);
  const reading = row && catalog.find((r) => r.name === row.reading);
  if (!row || !reading) return null;
  const opts = rowOptions(row, reading, locale);
  const item = opts.groups[opts.preselected[0]]?.items[opts.preselected[1]];
  const t = item && openTarget(reading, item);
  if (!t) return null;
  return { kind: 'catalog', reading: t.reading, optionIdx: t.optionIdx, ...(t.maftirIdx !== undefined && { maftirIdx: t.maftirIdx }),
    ...(t.annualMaftir && { annualMaftir: true as const }) };
}
