// This week's row of the Select reading dialog (core/calendar/picker.ts), from the calendar alone: no content data, so
// the info page can name this week's reading without loading the reader. reading.ts thisWeek resolves it to a reading.
import { initialRow, pickerRows, rangeAround, type PickerRow } from '../core/calendar/picker';
import { absFromIso, gregorianToAbs } from '../core/calendar/hebrew';
import type { Locale } from '../core/calendar/parsha';

/** Today, or `?today=YYYY-MM-DD` (tests), as the workalike's picker reads it. */
export function todayAbs(search: string = globalThis.location?.search ?? ''): number {
  const q = new URLSearchParams(search).get('today');
  if (q && /^\d{4}-\d{2}-\d{2}$/.test(q)) return absFromIso(q);
  const d = new Date();
  return gregorianToAbs({ y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate() });
}

/** The picker's preselected row for `today` (its label, e.g. "Vayeishev", and dates), or null. */
export function thisWeekRow(today: number, locale: Locale): PickerRow | null {
  const range = rangeAround(today);
  const rows = pickerRows(range.from, range.to, locale, 'all');
  return rows[initialRow(rows, today)] ?? null;
}
