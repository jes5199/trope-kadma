import { FILTERS, type Cycle, type PickerFilter } from '../core/calendar/picker';
import type { Locale } from '../core/calendar/parsha';

/** The Select reading dialog's remembered choices: In Israel / In Diaspora, the filter, and (bead tt-j9w) the cycle
 *  dropdown and the "Use annual maftir" box. `cycleFrom` (tt-v3k1) is the Torah cycle (picker.ts torahCycleOf) of the
 *  row the year was chosen on; the shown year follows the row from there (shownCycle). Absent in older prefs. */
export type PickerPrefs = { locale: Locale; filter: PickerFilter; cycle: Cycle; annualMaftir: boolean; cycleFrom?: number };
export const DEFAULT_PICKER_PREFS: PickerPrefs = { locale: 'diaspora', filter: 'all', cycle: 0, annualMaftir: false };
const KEY = 'tt.picker';

/** Stored prefs over the defaults; anything unreadable or unknown falls back to its default. */
export function loadPickerPrefs(storage: Pick<Storage, 'getItem'> | null = globalThis.localStorage ?? null): PickerPrefs {
  let raw: unknown = null;
  try { raw = JSON.parse(storage?.getItem(KEY) ?? 'null'); } catch { /* corrupt: defaults */ }
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const out: PickerPrefs = {
    locale: o.locale === 'israel' || o.locale === 'diaspora' ? o.locale : DEFAULT_PICKER_PREFS.locale,
    filter: (FILTERS as readonly unknown[]).includes(o.filter) ? (o.filter as PickerFilter) : DEFAULT_PICKER_PREFS.filter,
    cycle: o.cycle === 0 || o.cycle === 1 || o.cycle === 2 || o.cycle === 3 ? o.cycle : DEFAULT_PICKER_PREFS.cycle,
    annualMaftir: typeof o.annualMaftir === 'boolean' ? o.annualMaftir : DEFAULT_PICKER_PREFS.annualMaftir,
  };
  if (Number.isInteger(o.cycleFrom)) out.cycleFrom = o.cycleFrom as number;
  return out;
}

export function savePickerPrefs(p: PickerPrefs, storage: Pick<Storage, 'setItem'> | null = globalThis.localStorage ?? null): void {
  try { storage?.setItem(KEY, JSON.stringify(p)); } catch { /* storage full or blocked: the session keeps them */ }
}
