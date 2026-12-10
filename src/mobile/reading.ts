// What a mobile address opens: a ReadingRef (profile.ts) → the catalogue option and its tabs, through the workalike's
// own lookups (ui/store.ts resolveSelection, core/custom customCatalog, core/calendar/picker). Pure.
import { tabParts, type Part, type SedrotOption, type SedrotReading } from '../core/catalog/sedrot';
import { BOOK_CODES } from '../core/catalog/range';
import { CUSTOM_TYPES, customCatalog, type CustomTypeId } from '../core/custom/custom';
import { openTarget, RANGE_HALF_DAYS } from '../core/calendar/picker';
import { calendarSteps, stepFrom, stepItem, stepOn, thisWeekRow, type CalStep } from './week';
import { encodeReadingId } from './profile';
import { CAL_PARTS, dayLines, pickLine, type CalItem, type CalLine, type Variant } from './calLines';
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

/** This week's reading (week.ts R-WEEK-COMING-SHABBAT): the coming Shabbat's row and its line, as a ref. Null when the
 *  calendar offers nothing openable. */
export function thisWeek(catalog: readonly SedrotReading[], today: number, locale: Locale): CatalogRef | null {
  const w = thisWeekRow(today, locale);
  return w && stepRef({ row: w.row, abs: w.shabbat }, catalog, locale);
}

/** A calendar reading (week.ts R-CAL-STEPS) as a ref: its row on its date's line. Null when nothing there opens. */
export function stepRef(s: Pick<CalStep, 'row' | 'abs'>, catalog: readonly SedrotReading[], locale: Locale): CatalogRef | null {
  const reading = catalog.find((r) => r.name === s.row.reading);
  const item = reading && stepItem(s, reading, locale);
  const t = item && openTarget(reading, item);
  if (!t) return null;
  return { kind: 'catalog', reading: t.reading, optionIdx: t.optionIdx, ...(t.maftirIdx !== undefined && { maftirIdx: t.maftirIdx }),
    ...(t.annualMaftir && { annualMaftir: true as const }) };
}

/** A line of a step (calLines.ts) as a ref; null when it has nothing to read. `reading` is the step's row's: a line of
 *  another reading's (CalItem.of) opens in that one. */
export function lineRef(reading: SedrotReading, item: CalItem): CatalogRef | null {
  const t = openTarget(item.of ?? reading, item);
  if (!t) return null;
  return { kind: 'catalog', reading: t.reading, optionIdx: t.optionIdx, ...(t.maftirIdx !== undefined && { maftirIdx: t.maftirIdx }),
    ...(t.annualMaftir && { annualMaftir: true as const }) };
}

/** A date's steps (calLines.ts R-CAL-DAY-PARTS), each with the lines that open. */
export function linesOn(s: CalStep, catalog: readonly SedrotReading[], locale: Locale): CalLine[] {
  const reading = catalog.find((r) => r.name === s.row.reading);
  if (!reading) return [];
  return dayLines(s, reading, locale, catalog).map((l) => ({ ...l, items: l.items.filter((it) => lineRef(reading, it)) })).filter((l) => l.items.length);
}

/** Where a reading stands in the calendar (R-CAL-STEPS, R-CAL-DAY-PARTS), for the reader's ‹ › bar: the step on `hint`
 *  that has this very reading among its lines (the default or another version: the bar's own steps, the Today button),
 *  else the one nearest `today` within a year either way that has it (a reading picked from a list, a shared link); null
 *  when none does (a custom range, a line no date reads): no bar. The steps searched are the reading's own rows' and the
 *  dates within a week of them: another reading's line on a date (R-CAL-WEEKDAY's on a holiday Monday, R-CAL-MEGILLAH's
 *  Kohelet on Sh'mini Atzeret) is a step of the row that holds the date. */
export function locateStep(ref: ReadingRef, catalog: readonly SedrotReading[], locale: Locale, today: number, hint: number | null): CalLine | null {
  if (ref.kind !== 'catalog') return null;
  const id = encodeReadingId(ref);
  if (!catalog.some((r) => r.name === ref.reading)) return null;
  const has = (s: CalStep) => {
    const reading = catalog.find((r) => r.name === s.row.reading);
    return (reading && linesOn(s, catalog, locale).find((l) => l.items.some((it) => { const r = lineRef(reading, it); return !!r && encodeReadingId(r) === id; }))) || null;
  };
  if (hint !== null) { const s = stepOn(hint, locale); const l = s && has(s); if (l) return l; }
  const all = calendarSteps(today - RANGE_HALF_DAYS, today + RANGE_HALF_DAYS, locale);
  const own = all.filter((s) => s.row.reading === ref.reading);
  const near = all.filter((s) => s.row.reading === ref.reading || own.some((o) => Math.abs(o.abs - s.abs) <= 7));
  const dist = (s: CalStep) => Math.abs(s.abs - today);
  near.sort((a, b) => dist(a) - dist(b) || b.abs - a.abs);
  for (const s of near) { const l = has(s); if (l) return l; }
  return null;
}

/** The open line of a step: the one `ref` opens, else null. */
export function openItem(line: CalLine, ref: ReadingRef, catalog: readonly SedrotReading[]): CalItem | null {
  const reading = catalog.find((r) => r.name === line.row.reading);
  if (!reading || ref.kind !== 'catalog') return null;
  const id = encodeReadingId(ref);
  return line.items.find((it) => { const r = lineRef(reading, it); return !!r && encodeReadingId(r) === id; }) ?? null;
}

/** The step before (-1) or after (+1) `from` (R-CAL-STEPS, R-CAL-DAY-PARTS: a date's parts in order, then the next date's),
 *  on the line the user's variant picks (R-CAL-VARIANT), with its ref; null past a year. */
export function stepNear(from: Pick<CalLine, 'abs' | 'part'>, dir: 1 | -1, catalog: readonly SedrotReading[], locale: Locale,
  want: Variant = {}): { step: CalLine; ref: CatalogRef } | null {
  const pick = (l: CalLine) => {
    const reading = catalog.find((r) => r.name === l.row.reading)!;
    const ref = lineRef(reading, pickLine(l.items, reading, want))!;
    return { step: l, ref };
  };
  const here = stepOn(from.abs, locale);
  if (here) {
    const ls = linesOn(here, catalog, locale);
    // the same date's next (previous) part that has lines
    const k = CAL_PARTS.indexOf(from.part);
    const same = ls.filter((l) => (CAL_PARTS.indexOf(l.part) - k) * dir > 0);
    if (same.length) return pick(dir > 0 ? same[0] : same[same.length - 1]);
  }
  let at = from.abs;
  for (let i = 0; i < 60; i++) {
    const s = stepFrom(at, dir, locale);
    if (!s) return null;
    const ls = linesOn(s, catalog, locale);
    if (ls.length) return pick(dir > 0 ? ls[0] : ls[ls.length - 1]);
    at = s.abs;
  }
  return null;
}
