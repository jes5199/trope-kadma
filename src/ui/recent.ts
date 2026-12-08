// The Recent list (tt-ymn, tt-h5l; reference msg 50706, shots/m704/): the readings and tutorials opened lately, most recent
// first, as "TropeTrainer(tm) Recently opened readings and tutorials" lists them. Pure list rules plus localStorage.
// - A reading entry keeps what reopens exactly that option (reading, option index, date-specific or annual Maftir), never
//   the tab: reopening goes to the first tab, Rishon (observed, m704-1e-reopened.png).
// - Its label is the reader's title for the option, a haftarah named as the picker's line ("Vayeitzei: Shabbat", "M'tzora: Haftarah: Shabbat HaGadol"; a custom
//   reading its own name); a tutorial's is "<tutorial>: <lesson>" ("Esther Tutorial: The melody of Etnachta …").
// - The reading list keeps 8: a 9th drops the oldest (observed). Tutorials keep 8 too: UNVERIFIED (R-RECENT-TUT-CAP).
// - Opening an entry already listed moves it to the top, no duplicate: UNVERIFIED (R-RECENT-MOVE), the usual behaviour.
import type { SedrotOption, SedrotReading } from '../core/catalog/sedrot';
import { haftarahLabel } from '../core/calendar/picker';
import type { Selection } from './selection';

/** The reader's heading and window title, and an opened option's Recent label (reference msg 50717, shots m716: always
 *  "<parasha>: <middle-list option text>" verbatim; title bar "TropeTrainer - [<same>]"): the reader's title (ReadingView's h1: "<name>: <option>", a custom reading its own
 *  name), with a haftarah named as Select reading's line names it ("M'tzora: Haftarah: Shabbat HaGadol", observed in
 *  m704-1a, where the option's own name is "Shabbat HaGadol"). A line that already names the reading is the title alone
 *  (reference msg 50724, shots gv/2b: Mikeitz's "Shabbat Mikeitz+Rosh Chodesh (Shvi'i:Rosh Chodesh) Day 6"), as Details'
 *  head line (picker.ts detailsText). An option opened with a date-specific Maftir is named as the picker's line
 *  (store.ts openedOption), so its title is "Mishpatim: Shabbat Shekalim" (gv/1b), "Tazria+M'tzora: Shabbat Rosh
 *  Chodesh" (gv/3b). Holiday lines likewise (R-TITLE-NAMED, confirmed by batch 5, reference msg 50921, b5/yhk-3a..3d):
 *  "Purim", "Rosh Chodesh", "Haftarah: Pesach Day 1", and "Pesach: Diaspora - Day 1 (Weekday)" for a line that does not
 *  name it. */
export function recentLabel(reading: SedrotReading, option: SedrotOption): string {
  if (reading.title != null) return reading.title;
  const line = option.type === 'Haftarah' ? haftarahLabel(option.name) : option.name;
  return line.includes(reading.name) ? line : `${reading.name}: ${line}`;
}

export const RECENT_CAP = 8;
const KEY = 'tt.recent';

/** A reading to reopen: a Selection without its tab. */
export type RecentReading = { label: string; reading: string; optionIdx: number; maftirIdx?: number; annualMaftir?: true };
export type RecentTutorial = { label: string; set: number; idx: number };
export type RecentLists = { readings: RecentReading[]; tutorials: RecentTutorial[] };
export const EMPTY_RECENT: RecentLists = { readings: [], tutorials: [] };

/** A tutorial page's Recent label: "<tutorial>: <lesson>" ("Esther Tutorial: The melody of Etnachta trope phrases", m704-1b). */
export const tutorialLabel = (tutorial: string, lesson: string): string => `${tutorial}: ${lesson}`;

const readingId = (r: Omit<RecentReading, 'label'>) =>
  `${r.reading}/${r.optionIdx}/${r.maftirIdx ?? ''}/${r.maftirIdx === undefined && r.annualMaftir ? 'annual' : ''}`;
const tutorialId = (t: Omit<RecentTutorial, 'label'>) => `${t.set}/${t.idx}`;

function push<T>(list: T[], item: T, id: (x: T) => string): T[] {
  const k = id(item);
  return [item, ...list.filter((x) => id(x) !== k)].slice(0, RECENT_CAP);
}

/** The entry for an opened selection (its tab dropped), labelled with the reader's title. */
export function recentReading(s: Selection, label: string): RecentReading {
  return {
    label, reading: s.reading, optionIdx: s.optionIdx,
    ...(s.maftirIdx !== undefined ? { maftirIdx: s.maftirIdx } : s.annualMaftir ? { annualMaftir: true as const } : {}),
  };
}

export const addReading = (l: RecentLists, r: RecentReading): RecentLists => ({ ...l, readings: push(l.readings, r, readingId) });
export const addTutorial = (l: RecentLists, t: RecentTutorial): RecentLists => ({ ...l, tutorials: push(l.tutorials, t, tutorialId) });
export const deleteReading = (l: RecentLists, i: number): RecentLists => ({ ...l, readings: l.readings.filter((_, k) => k !== i) });
export const deleteTutorial = (l: RecentLists, i: number): RecentLists => ({ ...l, tutorials: l.tutorials.filter((_, k) => k !== i) });

/** The selection that reopens an entry, on `firstTab` (Rishon: the option's first tab). */
export function reopenSelection(r: RecentReading, firstTab: string): Selection {
  return {
    reading: r.reading, optionIdx: r.optionIdx, partKey: firstTab,
    ...(r.maftirIdx !== undefined ? { maftirIdx: r.maftirIdx } : r.annualMaftir ? { annualMaftir: true as const } : {}),
  };
}

const isInt = (x: unknown): x is number => typeof x === 'number' && Number.isSafeInteger(x) && x >= 0;

function cleanReading(x: unknown): RecentReading | null {
  if (!x || typeof x !== 'object') return null;
  const o = x as Record<string, unknown>;
  if (typeof o.label !== 'string' || typeof o.reading !== 'string' || !isInt(o.optionIdx)) return null;
  if (o.maftirIdx !== undefined && !isInt(o.maftirIdx)) return null;
  return recentReading({ reading: o.reading, optionIdx: o.optionIdx, partKey: '',
    ...(o.maftirIdx !== undefined && { maftirIdx: o.maftirIdx as number }), ...(o.annualMaftir === true && { annualMaftir: true }) }, o.label);
}
function cleanTutorial(x: unknown): RecentTutorial | null {
  if (!x || typeof x !== 'object') return null;
  const o = x as Record<string, unknown>;
  return typeof o.label === 'string' && isInt(o.set) && isInt(o.idx) ? { label: o.label, set: o.set, idx: o.idx } : null;
}

/** The stored lists; anything unreadable is dropped (a corrupt store gives empty lists). */
export function loadRecent(storage: Pick<Storage, 'getItem'> | null = globalThis.localStorage ?? null): RecentLists {
  let raw: unknown = null;
  try { raw = JSON.parse(storage?.getItem(KEY) ?? 'null'); } catch { /* corrupt: empty */ }
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const list = <T>(v: unknown, f: (x: unknown) => T | null) =>
    (Array.isArray(v) ? v.map(f).filter((x): x is T => x !== null) : []).slice(0, RECENT_CAP);
  return { readings: list(o.readings, cleanReading), tutorials: list(o.tutorials, cleanTutorial) };
}

export function saveRecent(l: RecentLists, storage: Pick<Storage, 'setItem'> | null = globalThis.localStorage ?? null): void {
  try { storage?.setItem(KEY, JSON.stringify(l)); } catch { /* storage full or blocked: the session keeps them */ }
}

/**
 * Whether the dialog opens by itself at startup. The original shows it on every start; we do only when the address names
 * no reading (a shared or bookmarked link opens straight on its reading: a deliberate difference, docs/OBSERVED.md).
 * `?norecent` turns it off, and so does an automated browser (navigator.webdriver: the E2E scripts load "/" and expect
 * the reader) unless `?recent` asks for it.
 */
export function showRecentAtStartup(hash: string, search: string, webdriver: boolean): boolean {
  if (hash && hash !== '#') return false;
  const q = new URLSearchParams(search);
  if (q.has('norecent')) return false;
  return !webdriver || q.has('recent');
}
