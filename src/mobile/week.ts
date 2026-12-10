// This week's reading for the mobile reader (the info page's button and line, READ_HOME, the Readings picker's "This
// week"), from the calendar's Select reading rows (core/calendar/picker.ts). thisWeekRow needs no content data, so the
// info page can name this week's reading without loading the reader; weekItem picks the row's line given its reading.
//
// R-WEEK-COMING-SHABBAT: "this week's reading" is the reading of the COMING Shabbat, the first Shabbat on or after
// today (today itself on Shabbat), in the user's locale. It is that Shabbat's parasha row, opened on the line the picker
// preselects for it (Mikeitz 12-Dec-2026: "Shabbat: Chanukah Day 8"). A Shabbat with no parasha row (Shabbat Chol
// HaMoed, a Yom Tov on Shabbat, Sh'mini Atzeret) takes the holiday row that contains it, opened on that date's own
// option ("Diaspora - Intermed. Day 1 (on Shabbat)"). This is the mobile reader's rule only: the classic Select reading
// dialog keeps the original's preselection (picker.ts initialRow), which on a weekday of Chanukah 2026 is the Chanukah
// row on its first day, last Shabbat's reading.
import { pickerRows, rangeAround, rowOptions, type OptionItem, type PickerRow } from '../core/calendar/picker';
import { absFromIso, absToGregorian, dayOfWeek, formatPickerDate, gregorianToAbs, isoDate, SHABBAT } from '../core/calendar/hebrew';
import type { Locale } from '../core/calendar/parsha';
import type { SedrotReading } from '../core/catalog/sedrot';

/** Today, or `?today=YYYY-MM-DD` (tests), as the workalike's picker reads it. */
export function todayAbs(search: string = globalThis.location?.search ?? ''): number {
  const q = new URLSearchParams(search).get('today');
  if (q && /^\d{4}-\d{2}-\d{2}$/.test(q)) return absFromIso(q);
  const d = new Date();
  return gregorianToAbs({ y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate() });
}

/** The first Shabbat on or after `today` (today itself on Shabbat). */
export const comingShabbat = (today: number): number => today + ((SHABBAT - dayOfWeek(today) + 7) % 7);

/** This week's row (R-WEEK-COMING-SHABBAT): the picker row, its Shabbat, and that Shabbat's date as the picker prints it. */
export type WeekRow = { row: PickerRow; shabbat: number; date: string };

const hasDay = (r: PickerRow, abs: number) => !!r.entry?.days.some((d) => d.abs === abs);

/** A Shabbat's row among `rows`: its parasha row, else the holiday row holding it, else any row holding it. */
function shabbatRow(rows: PickerRow[], shabbat: number): PickerRow | undefined {
  return rows.find((r) => r.kind === 'parsha' && r.abs === shabbat)
    ?? rows.find((r) => r.kind === 'holiday' && hasDay(r, shabbat))
    ?? rows.find((r) => hasDay(r, shabbat));
}

/** The coming Shabbat's row (R-WEEK-COMING-SHABBAT): its parasha row, else the holiday row holding it, else null. */
export function thisWeekRow(today: number, locale: Locale): WeekRow | null {
  const shabbat = comingShabbat(today);
  const range = rangeAround(today);
  const row = shabbatRow(pickerRows(range.from, range.to, locale, 'all'), shabbat);
  return row ? { row, shabbat, date: formatPickerDate(shabbat) } : null;
}

/** The line this week's row opens on: a holiday row's option for the Shabbat date, else the picker's preselected line. */
export function weekItem(w: WeekRow, reading: SedrotReading, locale: Locale): OptionItem | null {
  return stepItem({ row: w.row, abs: w.shabbat }, reading, locale);
}

// ------------------------------------------------------------------------------------- calendar readings ----
//
// R-CAL-STEPS: the calendar's readings, one per date, in date order. The reader's ‹ › bar steps along them; the front
// page's and the Readings index's "Today: …" is today's when today is not Shabbat.
// - Every Shabbat: its reading as R-WEEK-COMING-SHABBAT gives it (the parasha row on its preselected line, else the
//   holiday row on that date's option).
// - Every other day that a holiday or Rosh Chodesh row holds: that row, on that date's option. When both hold a day
//   (Rosh Chodesh Tevet inside Chanukah) the holiday's row wins: its option is the day's whole reading ("Day 6 Weekday -
//   Rosh Chodesh").
// - R-CAL-WEEKDAY: every Monday and Thursday that has no reading of the above: the "Weekday" line of the parasha the
//   coming Shabbat reads (Mon 14 and Thu 17-Dec-2026: Vayigash's, read before Shabbat Vayigash 19-Dec; a combined row's
//   own, Vayakhel+P'kudei's), in the user's locale's rows. When the coming Shabbat reads no parasha (a Yom Tov, Shabbat
//   Chol HaMoed, Rosh Hashanah on Shabbat), the next parasha's, as the custom is (the Mincha of the Shabbat before reads
//   its opening too: "Shabbat afternoon (Acharei)" before Pesach 2027); between Ha'azinu and Sukkot, V'zot Hab'rachah's
//   (its "Mon,Thu+Shab" row). A Monday or Thursday that has a reading of its own (a Chanukah day, Rosh Chodesh, a fast,
//   Chol HaMoed) keeps it as the date's step: the Weekday line is then one of its other versions (calLines.ts partItems).
// These are the dates. A date's reading is then read in parts, each a step of the bar (the haftarah and Mincha after the
// morning reading), and its other lines ("Day 5 Weekday - Sephardim", "Shabbat Triennial year 2") are other versions of
// the same step, which ‹ › follow when the user chose one: calLines.ts R-CAL-DAY-PARTS and R-CAL-VARIANT. A custom
// range, or a catalogue option no date reads, has no place in the calendar, and the reader shows no bar for it.

/** One calendar reading (R-CAL-STEPS): its date, its row, and what it is called ("Chanukah Day 5", "Shabbat Mikeitz"). */
export type CalStep = { abs: number; row: PickerRow; kind: 'shabbat' | 'day' | 'weekday'; name: string };

/** The rows around [from, to]: wide enough that every row holding a day in it is whole (a row is at most 9 days). */
const rowsNear = (from: number, to: number, locale: Locale) => pickerRows(from - 40, to + 40, locale, 'all');

/** What a row's reading on `abs` is called: a parasha "Shabbat Mikeitz"; a holiday of several days by its day
 *  ("Chanukah Day 5", "Pesach Day 3 (Chol HaMoed)", "Chanukah Day 6 (Rosh Chodesh)"); a one-day row by its label. */
export function occasionName(row: PickerRow, abs: number): string {
  if (row.kind === 'parsha' || row.kind === 'vzot') return `Shabbat ${row.label}`;
  const days = row.entry?.days ?? [];
  const opt = days.find((d) => d.abs === abs)?.option ?? '';
  const name = days.length > 1 && row.abs !== undefined ? `${row.label} Day ${abs - row.abs + 1}` : row.label;
  const extra = [/Intermed/i.test(opt) ? 'Chol HaMoed' : '', /Rosh Chodesh/.test(opt) && !/Rosh Chodesh/.test(row.label) ? 'Rosh Chodesh' : '']
    .filter(Boolean);
  return extra.length ? `${name} (${extra.join(', ')})` : name;
}

/** The weekday reading on `abs` among `rows`: the holiday row holding the day, else the Rosh Chodesh row. */
function dayRow(rows: PickerRow[], abs: number): PickerRow | undefined {
  const holding = rows.filter((r) => r.kind !== 'parsha' && r.kind !== 'vzot' && hasDay(r, abs));
  return holding.filter((r) => r.kind === 'holiday').at(-1) ?? holding.at(-1);
}

/** A Weekday line's label (R-CAL-WEEKDAY): "Weekday", "Weekday - Sephardim", "Weekday (Num 4:21-4:33)". */
export const WEEKDAY_LINE = /^Weekday\b/;
const MONDAY = 1, THURSDAY = 4;

/** The parasha row whose Weekday line a Monday or Thursday reads (R-CAL-WEEKDAY), among `rows`; undefined on any other
 *  day. Whether the date has a reading of its own is the caller's. */
function weekdayRow(rows: PickerRow[], abs: number): PickerRow | undefined {
  const w = dayOfWeek(abs);
  if (w !== MONDAY && w !== THURSDAY) return undefined;
  const shabbat = comingShabbat(abs);
  const own = rows.find((r) => r.kind === 'parsha' && r.abs === shabbat);
  if (own) return own;
  // between Ha'azinu's Shabbat and Sukkot: V'zot Hab'rachah
  for (const v of rows.filter((r) => r.kind === 'vzot')) {
    const before = rows.filter((r) => r.kind === 'parsha' && r.abs! < v.abs!).at(-1);
    const sukkot = rows.find((r) => r.reading === 'Sukkot' && r.abs! > v.abs!);
    if (before && sukkot && before.abs! < abs && abs < sukkot.abs!) return v;
  }
  return rows.find((r) => r.kind === 'parsha' && r.abs! > shabbat);
}

/** The parasha row whose Weekday line is read on `abs` (R-CAL-WEEKDAY), whether or not the date has a reading of its
 *  own; null on any day but a Monday or Thursday. */
export const weekdayRowOn = (abs: number, locale: Locale): PickerRow | null => weekdayRow(rowsNear(abs, abs, locale), abs) ?? null;

/** Whether a step reads its row's Weekday line (R-CAL-WEEKDAY): a parasha (or V'zot Hab'rachah) row on a weekday. */
export const isWeekdayStep = (s: Pick<CalStep, 'row' | 'abs'>): boolean =>
  (s.row.kind === 'parsha' || s.row.kind === 'vzot') && dayOfWeek(s.abs) !== SHABBAT;

function stepIn(rows: PickerRow[], abs: number): CalStep | null {
  const shabbat = dayOfWeek(abs) === SHABBAT;
  const row = shabbat ? shabbatRow(rows, abs) : dayRow(rows, abs);
  if (row) return { abs, row, kind: shabbat ? 'shabbat' : 'day', name: occasionName(row, abs) };
  const wk = shabbat ? undefined : weekdayRow(rows, abs);
  return wk ? { abs, row: wk, kind: 'weekday', name: `${wk.label} Weekday` } : null;
}

/** The calendar reading on `abs` (R-CAL-STEPS), or null when the day has none of its own. */
export const stepOn = (abs: number, locale: Locale): CalStep | null => stepIn(rowsNear(abs, abs, locale), abs);

/** Today's own reading (the "Today: …" button): a weekday's reading (R-CAL-STEPS); null on Shabbat (this week's reading
 *  is then today's: one button) and on a day with none. */
export const todayStep = (today: number, locale: Locale): CalStep | null =>
  (dayOfWeek(today) === SHABBAT ? null : stepOn(today, locale));

/** Every calendar reading from `from` to `to`, in date order (R-CAL-STEPS). */
export function calendarSteps(from: number, to: number, locale: Locale): CalStep[] {
  const rows = rowsNear(from, to, locale);
  const out: CalStep[] = [];
  for (let a = from; a <= to; a++) { const s = stepIn(rows, a); if (s) out.push(s); }
  return out;
}

/** The calendar reading before (dir -1) or after (+1) the date `abs` (R-CAL-STEPS): a Shabbat is at most 7 days away
 *  (a Monday or Thursday at most 4, R-CAL-WEEKDAY). */
export function stepFrom(abs: number, dir: 1 | -1, locale: Locale): CalStep | null {
  const rows = rowsNear(abs - 7, abs + 7, locale);
  for (let a = abs + dir, i = 0; i < 7; a += dir, i++) { const s = stepIn(rows, a); if (s) return s; }
  return null;
}

/** The line a calendar reading opens on: a holiday's (or Rosh Chodesh's) option for its date, a parasha's Weekday line
 *  on a Monday or Thursday (R-CAL-WEEKDAY), else the picker's preselected line (a parasha's, with its date-specific
 *  Maftir). */
export function stepItem(s: Pick<CalStep, 'row' | 'abs'>, reading: SedrotReading, locale: Locale): OptionItem | null {
  const opts = rowOptions(s.row, reading, locale);
  if (isWeekdayStep(s)) return opts.groups.flatMap((g) => g.items).find((it) => WEEKDAY_LINE.test(reading.options[it.optionIdx].name)) ?? null;
  const own = s.row.kind === 'parsha' ? undefined : s.row.entry?.days.find((d) => d.abs === s.abs)?.option;
  const day = own ? opts.groups.flatMap((g) => g.items).find((it) => reading.options[it.optionIdx].name === own) : undefined;
  return day ?? opts.groups[opts.preselected[0]]?.items[opts.preselected[1]] ?? null;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** The bar's date: "Wed 9 Dec", with the year when it is not `today`'s ("Sat 1 Jan 2028"). */
export function shortDate(abs: number, today: number): string {
  const g = absToGregorian(abs);
  const y = g.y !== absToGregorian(today).y ? ` ${g.y}` : '';
  return `${WEEKDAYS[dayOfWeek(abs)]} ${g.d} ${MONTHS[g.m - 1]}${y}`;
}

/** The reader's home with a date (the front page's "Today: …"): READ_HOME?on=YYYY-MM-DD opens that date's calendar
 *  reading, else that week's. */
export const onQuery = (abs: number): string => `on=${isoDate(abs)}`;
/** The date `?on=` names, or null. */
export function onDate(search: string): number | null {
  const q = new URLSearchParams(search).get('on');
  return q && /^\d{4}-\d{2}-\d{2}$/.test(q) ? absFromIso(q) : null;
}
