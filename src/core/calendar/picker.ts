/**
 * The "Select reading" dialog's model (M7 picker UI): the dated range and its ±year buttons, the left list for each
 * filter, the option list of a row with its preselected option, and the Details text. Pure: no DOM, no I/O.
 *
 * Every rule here is taken from the reference's captures of the original (shots/m7/, reference msgs 50598 and 50599, written up
 * in docs/OBSERVED.md "M7 picker"). Where a rule is fitted to a few observations it says so and is marked UNVERIFIED.
 * The calendar itself (which parasha, which holiday, which per-day option) comes from schedule.ts and parsha.ts.
 */
import {
  absToHebrew, ADAR, ADAR_II, dayOfWeek, formatPickerDate, hebrewToAbs, isLeapYear, monthLength, roshHashanah, SHABBAT,
  TISHREI,
} from './hebrew';
import { PARSHIOT, shabbatReading, triennialVariant, type Locale } from './parsha';
import { bestBySuffix, buildSchedule, chanukahDay, isRoshChodesh, type ScheduleEntry } from './schedule';
import { annualMaftirPart, type Part, type SedrotOption, type SedrotReading } from '../catalog/sedrot';

// ----------------------------------------------------------------------------------------------- range ----

/** The range is always the centre ± 385 days (observed on every range: each spans 770 days). */
export const RANGE_HALF_DAYS = 385;

/** The range around a centre day: centre ± 385. */
export const rangeAround = (centre: number): { from: number; to: number; centre: number } =>
  ({ from: centre - RANGE_HALF_DAYS, to: centre + RANGE_HALF_DAYS, centre });

/** The same Hebrew date `delta` years on (Adar follows Purim's month; a 30th the target month lacks becomes its 29th). */
export function shiftHebrewYears(abs: number, delta: number): number {
  const h = absToHebrew(abs);
  const y = h.y + delta;
  let m = h.m;
  if (m === ADAR_II && !isLeapYear(y)) m = ADAR;
  else if (m === ADAR && !isLeapYear(h.y) && isLeapYear(y)) m = ADAR_II;
  return hebrewToAbs({ y, m, d: Math.min(h.d, monthLength(y, m)) });
}

/**
 * One press of "+ year" (delta +1) or "− year" (delta −1): the new centre of the range, and the day around which the
 * list then selects its row (initialRow around `select`); the next press follows that row.
 *
 * A parasha row (reference batch 22 item 1, shots/b22/1a..1j, clock 7-Dec-2026, Diaspora): the selection goes to the same
 * parasha a year on or back, in whatever form is read that year; the range is centred on the row that holds the row's
 * FIRST parasha, and the list selects the row that holds its LAST:
 *   Vayakhel 6-Mar-2027 +year → centre and selection Vayakhel+P'kudei 25-Mar-2028 (6-Mar-2027 .. 14-Apr-2029);
 *   Vayakhel+P'kudei 25-Mar-2028 −year → centre Vayakhel 6-Mar-2027 (14-Feb-2026 .. 25-Mar-2028), selection P'kudei
 *   13-Mar-2027 (not Vayakhel); M'tzora 17-Apr-2027 +year → Tazria+M'tzora 29-Apr-2028 (10-Apr-2027 .. 19-May-2029),
 *   and back → centre Tazria 10-Apr-2027 (21-Mar-2026 .. 29-Apr-2028), selection M'tzora 17-Apr-2027; Tazria+M'tzora
 *   18-Apr-2026 +year → centre Tazria 10-Apr-2027 (the range unchanged), selection M'tzora 17-Apr-2027.
 * Each match is the row holding that parasha nearest the same Hebrew date `delta` years on.
 *
 * Any other dated row: the row with the same label nearest the same Hebrew date `delta` years on, as centre and select
 * (reference batch 17, shots/b17/1-range-*.png: Chanukah selected, every range from −3 to +2 is centred on 25 Kislev of its
 * year). The list's choice then follows initialRow: r8 (clock 4-Dec-2026) Vayeishev 5-Dec-2026 −1 → Vayeishev
 * 13-Dec-2025 (23 Kislev, which no date rule gives), and from there +1 lands on 5-Dec-2026, where the list selects
 * Chanukah, the later row of that day, so +4 and +6 land on Chanukah 5790 and 5796.
 * No dated row selected (UNVERIFIED): the centre's own Hebrew date `delta` years on (Adar follows Purim). A dated row with no
 * same-label match: 1 Tishrei of its year + delta (R-YEAR-NO-MATCH-TISHREI, below).
 */
export function stepYear(centre: number, row: PickerRow | undefined, delta: number, locale: Locale): { centre: number; select: number } {
  const fallback = () => { const c = shiftHebrewYears(centre, delta); return { centre: c, select: c }; };
  if (!row || row.abs === undefined) return fallback();
  const target = shiftHebrewYears(row.abs, delta);
  const near = (keep: (r: PickerRow) => boolean): number | undefined => {
    const c = pickerRows(target - 60, target + 60, locale, 'all').filter((r) => r.abs !== undefined && keep(r));
    return c.length ? c.reduce((a, b) => (Math.abs(b.abs! - target) < Math.abs(a.abs! - target) ? b : a)).abs! : undefined;
  };
  if (row.kind === 'parsha') {
    const parts = row.label.split('+');
    const holding = (p: string) => (r: PickerRow) => r.kind === 'parsha' && r.label.split('+').includes(p);
    const first = near(holding(parts[0]));
    const last = parts.length > 1 ? near(holding(parts[parts.length - 1])) : first;
    if (first === undefined && last === undefined) return fallback();
    return { centre: first ?? last!, select: last ?? first! };
  }
  const same = near((r) => r.label === row.label);
  if (same !== undefined) return { centre: same, select: same };
  // R-YEAR-NO-MATCH-TISHREI (reference b60 x-rcadar2-1/2.png, Israel): a dated row with no same-label row a year on (Rosh
  // Chodesh Adar II 9-Mar-2027, 5787, +year: 5788 has no Adar II) centres the range on 1 Tishrei of the row's Hebrew
  // year + delta (2-Oct-2027, range 12-Sept-2026 .. 21-Oct-2028), where the list then selects Rosh Hashanah.
  const t = hebrewToAbs({ y: absToHebrew(row.abs).y + delta, m: TISHREI, d: 1 });
  return { centre: t, select: t };
}

/** The new centre of one ±year press (stepYear). */
export const stepCentre = (centre: number, row: PickerRow | undefined, delta: number, locale: Locale): number =>
  stepYear(centre, row, delta, locale).centre;

/**
 * The range for `today` (fixed day number) after `offset` presses of one ±year button (all "+" or all "−"), the list
 * selecting its opening row before the first press and then the row stepYear names. The dialog itself keeps the centre
 * and steps it from the row actually selected.
 */
export function pickerRange(today: number, offset: number, locale: Locale = 'diaspora'): { from: number; to: number; centre: number } {
  let centre = today, select = today;
  for (let k = 0; k < Math.abs(offset); k++) {
    const r = rangeAround(centre);
    const rows = pickerRows(r.from, r.to, locale, 'all');
    ({ centre, select } = stepYear(centre, rows[initialRow(rows, select)], Math.sign(offset), locale));
  }
  return rangeAround(centre);
}

/**
 * The range labels as the dialog prints them: "14-Nov.-2025" (a dot after a cut month name), but "1-July-2026" (b10 1a)
 * and "21-May-2026", "29-June-2028" (b14 1a: whole, no dot), and "20-Sept.-2026" (b14 1b: four letters and a dot).
 * Observed: Mar. Apr. May June July Aug. Sept. Oct. Nov. Dec. (b10, b14); Jan. and Feb. follow the same style
 * (UNVERIFIED).
 */
const RANGE_MONTH: Record<string, string> = { May: 'May', Jun: 'June', Jul: 'July', Sep: 'Sept.' };
export const rangeLabel = (abs: number): string =>
  formatPickerDate(abs).replace(/-([A-Z][a-z]{2})-/, (_m, mon: string) => `-${RANGE_MONTH[mon] ?? `${mon}.`}-`);

// ------------------------------------------------------------------------------------------- left list ----

export type PickerFilter = 'all' | 'holidays' | 'megillot' | 'tehillim';
export const FILTERS: readonly PickerFilter[] = ['all', 'holidays', 'megillot', 'tehillim'];

export type RowKind = 'parsha' | 'vzot' | 'holiday' | 'roshChodesh' | 'undated';

export type PickerRow = {
  /** Unique within the list. */
  key: string;
  kind: RowKind;
  /** The left text, e.g. "Fast of Tevet", "Rosh Chodesh Iyyar". */
  label: string;
  /** The right text, e.g. "17-Feb-2026/18-Feb-2026", "15-Dec-2025 > 22-Dec-2025", "Mon,Thu+Shab from 24-Sep-2026"; "" when undated. */
  dates: string;
  /** Red text: holidays and Rosh Chodesh. */
  red: boolean;
  /** The section header this row sits under ("B'reisheet/Genesis", "Holidays", "Tehillim", "Megillot"). */
  section: string;
  /** sedrot READING NAME. */
  reading: string;
  /** First date (fixed day), for dated rows. */
  abs?: number;
  /** The calendar entry behind a dated row (absent for V'zot Hab'rachah and undated rows). */
  entry?: ScheduleEntry;
};

/** Book headers, as the original prints them. */
const BOOK_HEADERS: Record<string, string> = {
  Genesis: "B'reisheet/Genesis", Exodus: "Sh'mot/Exodus", Leviticus: 'Vayikra/Leviticus', Numbers: "B'midbar/Numbers",
  Deuteronomy: "D'varim/Deuteronomy",
};
const BOOK_STARTS: Array<[number, string]> = [[0, 'Genesis'], [12, 'Exodus'], [23, 'Leviticus'], [33, 'Numbers'], [43, 'Deuteronomy']];
const bookOfParsha = (p: number): string => BOOK_HEADERS[BOOK_STARTS.filter(([i]) => p >= i).at(-1)![1]];

/** Rosh Chodesh month spellings in the list (observed: Heshvan, Kislev, Tevet, Shevat, Adar, Adar I, Adar II, Nisan,
 *  Iyyar, Sivan, Tammuz, Av, Elul). schedule.ts spells two differently; the list takes these. */
const RC_LABELS: Record<string, string> = { "Rosh Chodesh Sh'vat": 'Rosh Chodesh Shevat', 'Rosh Chodesh Iyar': 'Rosh Chodesh Iyyar' };
/** Holiday labels that differ from the READING name (observed). */
export const HOLIDAY_LABELS: Record<string, string> = { 'Tenth of Tevet': 'Fast of Tevet', 'Seventeenth of Tammuz': 'Fast of Tammuz' };

/** The right column: one date, two joined by "/", more as "first > last" (observed). */
export function datesText(days: number[]): string {
  if (days.length === 1) return formatPickerDate(days[0]);
  if (days.length === 2) return `${formatPickerDate(days[0])}/${formatPickerDate(days[1])}`;
  return `${formatPickerDate(days[0])} > ${formatPickerDate(days.at(-1)!)}`;
}

/** Section of a non-parsha date: the book of the latest parasha read on or before it. */
function sectionAt(abs: number, locale: Locale): string {
  let s = abs - ((dayOfWeek(abs) - SHABBAT + 7) % 7);
  for (let i = 0; i < 10; i++, s -= 7) {
    const r = shabbatReading(s, locale);
    if (r.kind === 'parsha') return bookOfParsha(r.parshiot[0]);
  }
  throw new Error(`no parasha within ten weeks before day ${abs}`);
}

/**
 * Which Rosh Chodesh rows the original lists (observed over 2024–2036):
 *  - a one-day Rosh Chodesh on Shabbat is not listed (Shevat 9-Jan-2027; the Shabbat's parasha row carries it);
 *  - Rosh Chodesh Tevet (inside Chanukah) is listed only when one of its days is a Monday or a Thursday: listed in
 *    2026 (Thu/Fri), 2028 and 2035 (Mon/Tue); not listed in 2024 and 2034 (Tue/Wed), 2025 (Sat/Sun), 2029 and 2036
 *    (Fri only). The rule is fitted to these eight years (UNVERIFIED as a rule; every case is pinned in the tests).
 */
export function listsRoshChodesh(days: number[]): boolean {
  if (days.every((a) => dayOfWeek(a) === SHABBAT)) return false;
  if (days.some((a) => chanukahDay(a) > 0)) return days.some((a) => dayOfWeek(a) === 1 || dayOfWeek(a) === 4);
  return true;
}

/**
 * The V'zot Hab'rachah row (observed in every range: "Mon,Thu+Shab from <date>", in the D'varim section): the first
 * Monday or Thursday after the Shabbat of Ha'azinu that is before Sukkot and is not Yom Kippur. When there is none
 * (Ha'azinu on 13 Tishrei: 2029, 2036) the row is not listed (observed).
 */
export function vzotDate(y: number): number | null {
  const sukkot = hebrewToAbs({ y, m: TISHREI, d: 15 });
  const yk = hebrewToAbs({ y, m: TISHREI, d: 10 });
  let haazinu = 0;
  for (let s = roshHashanah(y) + ((SHABBAT - dayOfWeek(roshHashanah(y)) + 7) % 7); s < sukkot; s += 7) {
    if (shabbatReading(s, 'diaspora').reading === "Ha'azinu") haazinu = s;
  }
  if (!haazinu) return null;
  for (let a = haazinu + 1; a < sukkot; a++) {
    const w = dayOfWeek(a);
    if ((w === 1 || w === 4) && a !== yk) return a;
  }
  return null;
}

const TEHILLIM_READINGS = ['Daily Tehillim (complete each month)', 'Daily Tehillim (complete each week)', 'Tehillim by Chapter', 'Tehillim by Book'];

/**
 * The left list for a filter. Dated rows are those whose every date lies in [from, to] (observed at the end of a range:
 * Chanukah 21..28-Dec-2030 is not listed in a range ending 22-Dec-2030). Sorted by first date; on the same date the
 * parasha comes before the holiday (Vayeishev, then Chanukah, 5-Dec-2026).
 */
export function pickerRows(from: number, to: number, locale: Locale, filter: PickerFilter): PickerRow[] {
  if (filter === 'megillot') {
    return [{ key: 'Megillot', kind: 'undated', label: 'Megillot', dates: '', red: false, section: 'Megillot', reading: 'Megillot' }];
  }
  if (filter === 'tehillim') {
    return TEHILLIM_READINGS.map((r) => ({ key: r, kind: 'undated', label: r, dates: '', red: false, section: 'Tehillim', reading: r }));
  }
  const rows: PickerRow[] = [];
  const holidaysOnly = filter === 'holidays';
  for (const e of buildSchedule(from, to, locale, { tehillim: false })) {
    const days = e.days.map((d) => d.abs);
    // R-HOLIDAYS-ONLY-FIRST-DAY (reference b60 8-holidays-list-05/06.png, Israel, range to 28-Dec-2027): "Holidays only"
    // lists a row whose first day is in the range though it runs past the end (Chanukah 25-Dec-2027 > 1-Jan-2028).
    // "All readings" wants every day in it (r8: Chanukah 21-Dec-2030 is not listed in a range ending 22-Dec-2030).
    // Reference ask tt-9ar1: the All list at the b60 range end, to tell this from a cut a few days past `to`.
    if (holidaysOnly ? days[0] < from || days[0] > to : days.some((a) => a < from || a > to)) continue;
    if (e.kind === 'roshChodesh' && !listsRoshChodesh(days)) continue;
    if (e.kind === 'parsha' && holidaysOnly) continue;
    const label = e.kind === 'roshChodesh' ? (RC_LABELS[e.label] ?? e.label) : (HOLIDAY_LABELS[e.label] ?? e.label);
    const section = holidaysOnly ? 'Holidays'
      : e.kind === 'parsha' ? BOOK_HEADERS[e.book!] : sectionAt(days[0], locale);
    rows.push({
      key: `${e.reading}|${days[0]}`, kind: e.kind === 'parsha' ? 'parsha' : e.kind === 'roshChodesh' ? 'roshChodesh' : 'holiday',
      label, dates: datesText(days), red: e.kind !== 'parsha', section, reading: e.reading, abs: days[0], entry: e,
    });
  }
  if (!holidaysOnly) {
    for (let y = absToHebrew(from).y; y <= absToHebrew(to).y; y++) {
      const a = vzotDate(y);
      if (a === null || a < from || a > to) continue;
      rows.push({ key: `V'zot|${a}`, kind: 'vzot', label: "V'zot Hab'rachah", dates: `Mon,Thu+Shab from ${formatPickerDate(a)}`,
        red: false, section: BOOK_HEADERS.Deuteronomy, reading: "V'zot Hab'rachah", abs: a });
    }
  }
  const rank = (r: PickerRow) => (r.kind === 'parsha' || r.kind === 'vzot' ? 0 : 1);
  return rows.sort((a, b) => a.abs! - b.abs! || rank(a) - rank(b));
}

/** The list with its section headers: a header before the first row and wherever the section changes. */
export type ListItem = { header: string } | { row: PickerRow; index: number };
export function withHeaders(rows: PickerRow[]): ListItem[] {
  const out: ListItem[] = [];
  rows.forEach((row, index) => {
    if (index === 0 || rows[index - 1].section !== row.section) out.push({ header: row.section });
    out.push({ row, index });
  });
  return out;
}

/**
 * The row selected when the list opens (R-PICKER-REOPEN, observed). The reading open in the main window plays no part.
 * 1. TODAY's row: a row whose dates run over the centre of the range (today, or the Calendar's day). When several rows
 *    contain the day, the LAST in list order: b6 yhk-r1/r2 (5-Dec-2026: Chanukah 5-Dec > 12-Dec, not Vayeishev 5-Dec,
 *    which sorts first) and b8 1b (10-Dec-2026: Rosh Chodesh Tevet 10-Dec/11-Dec, not Chanukah). "Contains" is
 *    first..last date (b8 1b: a day inside the Chanukah row).
 * 2. Else the first row dated after the centre: b8 1a (3-Dec-2026, a Thursday, B'reisheet open from Recent: Vayeishev
 *    5-Dec-2026, the next Shabbat, NOT B'reisheet), gv/1d and b5 yhk-1b (4-Dec-2026 → Vayeishev 5-Dec-2026), centre
 *    2-Dec-2029 → Chanukah 2-Dec-2029. The reference calls it "the next Shabbat"; whether a weekday holiday row before the
 *    next Shabbat would win is UNVERIFIED (we take the first row, of either kind).
 * The older picker-breisheet-shabbat.png (B'reisheet 10-Oct-2026 selected on 3-Dec-2026) is superseded by b8 1a.
 * Undated lists: the first row.
 */
/** A dated row's last day (its first for single-day rows and V'zot Hab'rachah). */
const lastDay = (r: PickerRow): number => (r.entry ? r.entry.days[r.entry.days.length - 1].abs : r.abs!);

export function initialRow(rows: PickerRow[], centre: number): number {
  if (!rows.length) return -1;
  if (rows[0].abs === undefined) return 0;
  let today = -1;
  rows.forEach((r, i) => { if (r.abs! <= centre && centre <= lastDay(r)) today = i; });
  if (today >= 0) return today;
  const i = rows.findIndex((r) => r.abs! >= centre);
  return i >= 0 ? i : rows.length - 1;
}

// --------------------------------------------------------------------------------------- option list ----

export type OptionItem = {
  /** Index into reading.options. */
  optionIdx: number;
  /** The text in the list. */
  label: string;
  /** A date-specific Maftir (Shekalim, Rosh Chodesh, Chanukah Day n …) that replaces the option's own in Details. */
  maftir?: SedrotOption;
  /** "Use annual maftir" (tt-j9w): the annual Maftir that replaces a triennial option's own. Never with `maftir`. */
  annualMaftir?: Part;
};
export type OptionGroup = { title: string; items: OptionItem[] };
/**
 * The cycle dropdown and the "Use annual maftir (end of annual reading)" box (bead tt-j9w, reference msg 50635). Cycle 0 is
 * the annual reading (the default; the year is never chosen by date alone, as in the original); 1..3 the triennial
 * years, which are the sedrot options with CYCLE="1".."3". Once chosen, the year shown moves with the row's Torah
 * cycle (shownCycle, reference batch 53).
 */
export type Cycle = 0 | 1 | 2 | 3;
export type CycleChoice = { cycle: Cycle; annualMaftir: boolean };
export const ANNUAL: CycleChoice = { cycle: 0, annualMaftir: false };
export const CYCLE_LABELS: ReadonlyArray<[Cycle, string]> = [
  [0, 'Annual (Complete) reading'], [1, 'Triennial reading - year 1'], [2, 'Triennial reading - year 2'],
  [3, 'Triennial reading - year 3'],
];

/**
 * The Torah cycle a date falls in, numbered by the Hebrew year in which that cycle began on Simchat Torah (23 Tishrei in
 * the Diaspora, 22 Tishrei in Israel): Ha'azinu 19-Sep-2026 (8 Tishrei 5787) is in cycle 5786, B'reisheet 10-Oct-2026
 * in 5787. The Simchat Torah day itself opens the new cycle (UNVERIFIED: no capture on it or on Sh'mini Atzeret).
 */
export function torahCycleOf(abs: number, locale: Locale): number {
  const y = absToHebrew(abs).y;
  return abs >= hebrewToAbs({ y, m: TISHREI, d: locale === 'israel' ? 22 : 23 }) ? y : y - 1;
}

/**
 * R-CYCLE-FOLLOWS-ROW (tt-v3k1, reference batch 53 item 2, shots/b53/2-cycle): the cycle dropdown's shown year follows the
 * selected row. The year the user chose (`cycle`, on a row in Torah cycle `from`, torahCycleOf) is that cycle's year;
 * a row in a later cycle shows the next year, one in an earlier cycle the year before, wrapping 3 -> 1 (the wrap is
 * UNVERIFIED: the captures go 1 -> 2 and back). Year 1 picked on Chanukah 15-Dec-2025 showed year 1 on Sh'mot
 * 10-Jan-2026, R'eh 8-Aug-2026 and Ha'azinu 19-Sep-2026, year 2 on B'reisheet 10-Oct-2026, Chanukah 5-Dec-2026, Sh'mot
 * 2-Jan-2027 and R'eh 28-Aug-2027, and year 1 again on Chanukah 2025 and R'eh 2026: a function of the row, not a running
 * count. Annual stays Annual; a row without a date (or a choice without a row, `from` null) shows the chosen year
 * (UNVERIFIED).
 */
export function shownCycle(cycle: Cycle, from: number | null, abs: number | undefined, locale: Locale): Cycle {
  if (!cycle || from === null || abs === undefined) return cycle;
  const d = torahCycleOf(abs, locale) - from;
  return ((((cycle - 1 + d) % 3) + 3) % 3 + 1) as Cycle;
}

export type RowOptions = { reading: SedrotReading; groups: OptionGroup[]; /** [group, item] preselected. */ preselected: [number, number] };

const MEGILLAH_TYPES = new Set(['Esther', 'Eichah', 'Ruth-Koheles-ShirHashirim']);
const TORAH_TYPES = new Set(['Torah', 'HiHoliday']);
const isTriennial = (o: SedrotOption) => o.cycle === '1' || o.cycle === '2' || o.cycle === '3';
const special = (o: SedrotOption) => o.attr('SPECIAL');

/** Haftarah lines read "Haftarah: <name>" unless the name already starts with "Haftarah" (observed). */
export const haftarahLabel = (name: string): string => (/^Haftarah/.test(name) ? name : `Haftarah: ${name}`);

/** An option for the other locale is not listed (observed: Sukkot, Sh'mini Atzeret, Hoshana Rabbah). */
function forLocale(o: SedrotOption, locale: Locale): boolean {
  const il = /Israel/.test(o.name), dia = /Diaspora/.test(o.name);
  if (il && !dia) return locale === 'israel';
  if (dia && !il) return locale === 'diaspora';
  return true;
}

/** The first parasha read on a Shabbat after `abs`, by its first parasha's name. */
function nextParsha(abs: number, locale: Locale): string {
  let s = abs + 1 + ((SHABBAT - dayOfWeek(abs + 1) + 7) % 7);
  for (let i = 0; i < 10; i++, s += 7) {
    const r = shabbatReading(s, locale);
    if (r.kind === 'parsha') return PARSHIOT[r.parshiot[0]];
  }
  throw new Error(`no parasha within ten weeks after day ${abs}`);
}

/** An afternoon option naming another week's parasha in parentheses ("Shabbat afternoon (Acharei)") is listed only
 *  when that parasha is the next one read (observed: Pesach 2026 lists "(Sh'mini)" only). V'zot Hab'rachah always. */
function afternoonFits(name: string, next: string): boolean {
  const m = /\(([^):]+)[):]/.exec(name);
  if (!m) return true;
  const named = m[1].trim();
  if (!(PARSHIOT as readonly string[]).includes(named)) return true;
  return named === next || named === "V'zot Hab'rachah";
}

/** The parasha row's Torah label with its date-specific Maftir (observed): "Shabbat Shekalim", "Shabbat Rosh Chodesh",
 *  "Shabbat: Chanukah Day 1", and for the three-Torah option "Shabbat Mikeitz+Rosh Chodesh (Shvi'i:Rosh Chodesh) Day 6"
 *  (that form is seen once, Mikeitz 20-Dec-2025; UNVERIFIED for Shekalim/HaChodesh on Rosh Chodesh). */
export function torahLabel(o: SedrotOption, maftir: SedrotOption | undefined): string {
  if (!maftir) return o.name;
  if (special(o) === 'ThreeTorahs') return `${o.name} (Shvi'i:Rosh Chodesh) ${maftir.name.replace(/^Chanukah /, '')}`;
  if (o.name === 'Shabbat' && maftir.name.startsWith('Shabbat')) return maftir.name;
  return `${o.name}: ${maftir.name}`;
}

/** The Torah options of triennial year `n` for a parasha row: CYCLE="N", else the separate-parasha variant. */
function yearOptions(row: PickerRow, reading: SedrotReading, n: 1 | 2 | 3, locale: Locale): SedrotOption[] {
  const torah = reading.options.filter((o) => o.type === 'Torah');
  const plain = torah.filter((o) => o.cycle === String(n));
  if (plain.length) return plain;
  const v = triennialVariant(row.abs!, reading.name, n, locale);
  return v ? torah.filter((o) => o.cycle === v) : [];
}

/**
 * A parasha row's option list. With a triennial year (tt-j9w) the Shabbat Torah lines are that year's CYCLE="N"
 * options in place of the annual CYCLE="0" ones, so "Shabbat" reads "Shabbat Triennial year N" and, with a date-specific
 * Maftir, "Shabbat Triennial year N: Chanukah Day 1" (observed, Vayishlach 28-Nov-2026 and Vayeishev 5-Dec-2026). The
 * afternoon and Weekday lines (CYCLE="4") and the haftarot do not change (observed). A date-specific Maftir wins in
 * every cycle (Chanukah NUM7:1-7:17, observed); otherwise, with the box ticked, the year's STDMAFTIR replaces its own.
 * A joined pair's row (Vayakhel+P'kudei, Tazria+M'tzora …) has plain CYCLE="N" options like any parasha (observed,
 * reference msgs 50678/50679: 14-Mar-2026 "Shabbat Triennial year N: Shabbat HaChodesh", 18-Apr-2026 "… : Shabbat Rosh
 * Chodesh", one Torah option per year, the special Maftir winning). A parasha of a pair read on its own has only
 * variants such as "1SST", "2TST", "3TTS": triennialVariant picks one (UNVERIFIED, see there); when the data has no
 * such variant the row keeps the annual lines, as before.
 */
function parshaOptions(row: PickerRow, reading: SedrotReading, cyc: CycleChoice, locale: Locale): OptionGroup[] {
  const e = row.entry!;
  const opts = reading.options;
  const idx = (o: SedrotOption) => opts.indexOf(o);
  const h = absToHebrew(row.abs!);
  const rc = isRoshChodesh(h), erev = h.d === 29 || h.d === 30;
  const tags = e.specials;
  let maftir: SedrotOption | undefined;
  for (const t of tags) {
    const hits = opts.filter((o) => o.type === 'Maftir' && special(o) === t);
    if (hits.length) { maftir = bestBySuffix(hits, rc, erev); break; }
  }
  const cycle0 = opts.filter((o) => o.type === 'Torah' && o.cycle === '0');
  const year = cyc.cycle ? yearOptions(row, reading, cyc.cycle, locale) : [];
  const pool = year.length ? year : cycle0;
  const three = tags.includes('ThreeTorahs') ? pool.filter((o) => special(o) === 'ThreeTorahs') : [];
  const shabbat = three.length ? three : pool.filter((o) => !special(o));
  const annual = (o: SedrotOption) => (!maftir && cyc.annualMaftir && year.length ? annualMaftirPart(reading, o) : undefined);
  const torah: OptionItem[] = [
    ...shabbat.map((o) => {
      const am = annual(o);
      return { optionIdx: idx(o), label: torahLabel(o, maftir), ...(maftir && { maftir }), ...(am && { annualMaftir: am }) };
    }),
    ...opts.filter((o) => o.type === 'Torah' && o.cycle === '4').map((o) => ({ optionIdx: idx(o), label: o.name })),
  ];
  // Haftarah: the first SPECIAL tag that a haftarah carries selects all of that tag's haftarot (Shekalim: six). The
  // Shabbat Chanukah haftarot are never chosen by date (observed: Vayeishev 2026, Mikeitz 2025 and 2026 list only the
  // plain "Haftarah"), though the Chanukah Maftir is.
  // A Rosh Chodesh tag takes the haftarot of every Rosh Chodesh tag of the date, in file order (reference batch 21, R'eh
  // 11-Aug-2029, Rosh Chodesh and Erev Rosh Chodesh: the "Shabbat Rosh Chodesh" and "… and Erev Rosh Chodesh" haftarot,
  // four lines). Other tags (Shekalim on Rosh Chodesh) keep only their own.
  let haft: SedrotOption[] = [];
  const own = tags.filter((x) => !/^Shabbat Chanukah/.test(x));
  for (const t of own) {
    const pick = /Rosh Chodesh/.test(t) ? new Set(own.filter((x) => /Rosh Chodesh/.test(x))) : new Set([t]);
    haft = opts.filter((o) => o.type === 'Haftarah' && pick.has(special(o) ?? ''));
    if (haft.length) break;
  }
  if (!haft.length) haft = opts.filter((o) => o.type === 'Haftarah' && !special(o));
  return [
    { title: `Torah readings (${reading.name})`, items: torah },
    { title: `Haftarah readings (${reading.name})`, items: haft.map((o) => ({ optionIdx: idx(o), label: haftarahLabel(o.name) })) },
  ];
}

const DAY_NAMED = /\b(Day \d|Intermed\. Day \d)/;

/**
 * R-DAY-N-SPAN (reference b60 4-shavuot-*.png, Israel; m7 r5-israel-rows pg04-r04): an afternoon Torah line or a haftarah
 * whose name is for "Day N" of the holiday (not an intermediate day) is listed only when the row has at least N days.
 * Israel's one-day Shavuot lists "Day 1" and "Haftarah Day 1" alone: no "Shabbat afternoon Day 2 (Nasso …)" and no
 * "Haftarah Day 2", which the two-day Diaspora row lists (m7 r5-diaspora-rows pg04-r04). Israel's seven-day Pesach keeps
 * "Pesach Day 2" (m7 r5-israel-rows pg03-r06); its "Pesach Day 8" falls out by the same rule (UNVERIFIED: below the fold).
 */
function withinDays(name: string, days: number): boolean {
  const m = /(?<!Intermed\. )\bDay (\d)/.exec(name);
  return !m || Number(m[1]) <= days;
}

/** Torah options of a holiday or Rosh Chodesh row (observed lists: Rosh Hashanah, Yom Kippur, Sukkot, Sh'mini Atzeret,
 *  Simchat Torah, Chanukah 2025/2026, Pesach, Shavuot, Tisha B'Av): file order, the other locale's out, and
 *  - an option with a SPECIAL is listed when a day of the row has that SPECIAL ("Shabbat Day 1", "Intermed. Day 2" …;
 *    Sukkot lists "Diaspora - Day 2 - Some Sephardim" beside "Diaspora - Day 2");
 *  - otherwise (Rosh Hashanah's Reform options carry SPECIAL="Day 1" and are listed on a Shabbat Day 1) an option named
 *    for a day ("Day 3 …", "Intermed. Day 2 …") only when it is a day's own option or, for Chanukah,
 *    its Ashkenazim/Sephardim twin;
 *  - "Weekday …" is not listed on Shabbat, "Shabbat …" (not "Shabbat afternoon") not on a weekday;
 *  - an afternoon option naming a parasha only when that parasha is read next. */
function holidayTorah(row: PickerRow, reading: SedrotReading, locale: Locale): OptionItem[] {
  const e = row.entry!;
  const opts = reading.options;
  const perDay = e.days.map((d) => d.option!).filter(Boolean);
  const tags = new Set(perDay.map((n) => opts.find((o) => o.name === n)).map((o) => o && special(o)).filter((t): t is string => !!t));
  const twins = perDay.filter((n) => / - Ashkenazim$/.test(n)).map((n) => n.replace(/Ashkenazim$/, ''));
  const anyShabbat = e.days.some((d) => dayOfWeek(d.abs) === SHABBAT);
  const allShabbat = e.days.every((d) => dayOfWeek(d.abs) === SHABBAT);
  // R-RC-FIRST-DAY-OPTION (reference b60 israel-opened.png, 9-2026-12-10-a/b; m7 r5 pg04-r03, pg07-r01, pg07-r12; b60
  // x-rcadar2-1): a Rosh Chodesh row lists its first day's own option and nothing else, in both locales: "Rosh Chodesh"
  // (Sivan 17-May-2026, Heshvan 11/12-Oct-2026, Adar II 9/10-Mar-2027), "Chanukah Day 6" alone for Tevet
  // 10/11-Dec-2026 (no plain "Rosh Chodesh", no "Chanukah Day 7" for its second day).
  if (row.kind === 'roshChodesh') {
    const i = opts.findIndex((o) => TORAH_TYPES.has(o.type) && o.name === perDay[0]);
    return i >= 0 ? [{ optionIdx: i, label: opts[i].name }] : [];
  }
  const next = nextParsha(e.days.at(-1)!.abs, locale);
  const out: OptionItem[] = [];
  opts.forEach((o, i) => {
    if (!TORAH_TYPES.has(o.type) || isTriennial(o) || !forLocale(o, locale)) return;
    let ok: boolean;
    const sp = special(o);
    if (sp && tags.has(sp)) ok = true;
    else if (perDay.includes(o.name)) ok = true;
    else if (o.cycle === '4') ok = afternoonFits(o.name, next) && withinDays(o.name, e.days.length);
    else if (DAY_NAMED.test(o.name)) ok = twins.some((t) => o.name.startsWith(t) && !/Rosh Chodesh/.test(o.name));
    else if (/\bWeekday\b/.test(o.name)) ok = !allShabbat;
    else if (/^Shabbat\b/.test(o.name) && !/afternoon/.test(o.name)) ok = anyShabbat;
    else ok = true;
    if (ok) out.push({ optionIdx: i, label: o.name });
  });
  return out;
}

/**
 * A holiday line in triennial year `n` (reference batch 21): an annual CYCLE="0" option is replaced by the CYCLE="n" option
 * that follows it in the file, when there is one. Only Chanukah's Shabbat days have such options: observed "Day 6
 * (Shabbat Mikeitz+Rosh Chodesh-Cycle N)" (15-Dec-2025, years 1-3), "Day 1 (Shabbat Vayeishev Triennial year 2)" and
 * "Day 8 (Shabbat Mikeitz Cycle 2)" (5-Dec-2026); Days 2, 3, 4 and 7 on Shabbat are not captured (UNVERIFIED, same rule).
 * Holidays without them (Pesach, Rosh Chodesh) do not change with the cycle (j9w captures).
 */
function withYear(opts: SedrotOption[], it: OptionItem, n: Cycle): OptionItem {
  if (opts[it.optionIdx].cycle !== '0') return it;
  for (let i = it.optionIdx + 1; i < opts.length && isTriennial(opts[i]); i++) {
    if (opts[i].cycle === String(n)) return { optionIdx: i, label: opts[i].name };
  }
  return it;
}

/**
 * The Chanukah row's haftarot (reference batch 21): one per Shabbat of the week. A Shabbat on Rosh Chodesh reads "Shabbat
 * Chanukah+Rosh Chodesh+Erev Rosh Chodesh" (15-Dec-2025: that line alone, chanukah2025-tri1-scrolled.png); otherwise
 * the first Shabbat "Shabbat Chanukah" and a second "Shabbat Chanukah II" (5-Dec-2026: both). A week whose only
 * Shabbat is a plain one lists "Shabbat Chanukah" alone (UNVERIFIED: not captured).
 */
function chanukahHaftarot(row: PickerRow): string[] {
  const out: string[] = [];
  let plain = 0;
  for (const d of row.entry!.days) {
    if (dayOfWeek(d.abs) !== SHABBAT) continue;
    if (isRoshChodesh(absToHebrew(d.abs))) out.push('Shabbat Chanukah+Rosh Chodesh+Erev Rosh Chodesh');
    else out.push(plain++ ? 'Shabbat Chanukah II' : 'Shabbat Chanukah');
  }
  return out;
}

/** The option list of a row and its preselected option. `reading` is the row's sedrot READING. */
export function rowOptions(row: PickerRow, reading: SedrotReading, locale: Locale, cyc: CycleChoice = ANNUAL): RowOptions {
  const opts = reading.options;
  const items = (pred: (o: SedrotOption) => boolean, label = (o: SedrotOption) => o.name): OptionItem[] =>
    opts.flatMap((o, i) => (pred(o) ? [{ optionIdx: i, label: label(o) }] : []));
  let groups: OptionGroup[];
  let pre: [number, number] = [0, 0];
  if (row.kind === 'parsha') {
    groups = parshaOptions(row, reading, cyc, locale);
  } else if (row.kind === 'undated' && row.section === 'Tehillim') {
    groups = [{ title: `Tehillim - Psalms (${reading.name})`, items: items((o) => o.type === 'Tehillim') }];
  } else if (row.kind === 'undated') {
    groups = [{ title: `Megillah readings (${reading.name})`, items: items((o) => MEGILLAH_TYPES.has(o.type)) }];
  } else if (row.kind === 'vzot') {
    groups = [{ title: `Torah readings (${reading.name})`, items: items((o) => TORAH_TYPES.has(o.type) && !isTriennial(o)) }];
  } else {
    const annual = holidayTorah(row, reading, locale);
    const torah = cyc.cycle ? annual.map((it) => withYear(opts, it, cyc.cycle)) : annual;
    groups = [{ title: `Torah readings (${reading.name})`, items: torah }];
    const chanukah = reading.name === 'Chanukah' && row.entry ? chanukahHaftarot(row) : null;
    const nDays = row.entry?.days.length ?? 1;
    const haft = items((o) => o.type === 'Haftarah' && forLocale(o, locale) && (!chanukah || chanukah.includes(o.name))
      && withinDays(o.name, nDays), (o) => haftarahLabel(o.name));
    if (haft.length) groups.push({ title: `Haftarah readings (${reading.name})`, items: haft });
    // R-RKS-NOT-LISTED (reference b60 4-shavuot-*.png; m7 r5 pg04-r04 both locales, pg06-r07): a holiday row lists the
    // Esther and Eichah megillot (Purim "Megillat Esther", pg02-r11; Tisha B'Av "Eichah/Lamentations", pg12-r03) but no
    // Ruth-Koheles-ShirHashirim option: Shavuot shows no "Megillat Ruth", Sukkot 2026 no "Kohelet/Ecclesiastes".
    // Pesach's "Shir HaShirim" follows (UNVERIFIED: below the fold). They open from "Megillot only".
    const meg = items((o) => MEGILLAH_TYPES.has(o.type) && o.type !== 'Ruth-Koheles-ShirHashirim');
    if (meg.length) groups.push({ title: `Megillah readings (${reading.name})`, items: meg });
    // Hoshana Rabbah lists its Tehillim books under the Torah reading (reference batch 21, hoshana-rabbah.png).
    const teh = items((o) => o.type === 'Tehillim');
    if (teh.length) groups.push({ title: `Tehillim - Psalms (${reading.name})`, items: teh });
    // The first day's own option is preselected (observed: Chanukah opens on its first day, Rosh Chodesh Tevet 2026
    // on "Chanukah Day 6"; in a triennial year its year line, b21 chanukah2026-tri1.png).
    const first = row.entry?.days[0].option;
    const at = annual.findIndex((it) => opts[it.optionIdx].name === first);
    if (at >= 0) pre = [0, at];
  }
  groups = groups.filter((g) => g.items.length);
  return { reading, groups, preselected: pre };
}

/** What Open (or a double-click) opens for an option line: the option on its first tab, with the line's date-specific
 *  Maftir when it has one (bead tt-nhr; the same shape as ui/selection.ts Selection). null for an option without parts. */
export function openTarget(reading: SedrotReading, item: OptionItem):
  { reading: string; optionIdx: number; partKey: string; maftirIdx?: number; annualMaftir?: true } | null {
  const o = reading.options[item.optionIdx];
  if (!o?.parts.length) return null;
  const m = item.maftir ? reading.options.indexOf(item.maftir) : -1;
  return {
    reading: reading.name, optionIdx: item.optionIdx, partKey: o.parts[0].key, ...(m >= 0 && { maftirIdx: m }),
    ...(m < 0 && item.annualMaftir && { annualMaftir: true as const }),
  };
}

/** The Tehillim day option for a date ("Tehillim Day 24", "Tehillim Day 29 (of 30)", "Tehillim Day 30"). */
export { tehillimDayName } from './schedule';

// -------------------------------------------------------------------------------------------- details ----

const DETAIL_NAMES: Record<string, string> = {
  KOHEN: 'Kohen', LEVI: 'Levi', SHLISHI: 'Shlishi', REVII: 'Revii', CHAMISHI: 'Chamishi', SHISHI: 'Shishi', SHVII: 'Shvii',
  MAFTIR: 'Maftir',
};
const partLine = (p: Part): string => {
  const r = /^R(\d+)$/.exec(p.key);
  return `${r ? `Reading section ${r[1]}` : (DETAIL_NAMES[p.key] ?? p.label)}: ${p.raw}`;
};

/**
 * The Details pane (observed): "<READING>: <option>" (just the option when it already contains the reading's name:
 * "Rosh Chodesh", "Shabbat Rosh Hashanah Day 1-Holiday Melody"), the option TYPE, a rule, then one line per part
 * ("Kohen: GEN1:1-2:3" … "Maftir: GEN6:5-6:8", "Reading section 1: PSA1:1-9:21"). A date-specific Maftir replaces the
 * option's own (Mishpatim 14-Feb-2026: "Maftir: EXO30:11-30:16").
 */
export function detailsText(reading: SedrotReading, item: OptionItem): string {
  const o = reading.options[item.optionIdx];
  const head = item.label.includes(reading.name) ? item.label : `${reading.name}: ${item.label}`;
  const parts = o.parts.filter((p) => p.key !== 'MAFTIR');
  const own = o.parts.find((p) => p.key === 'MAFTIR') ?? o.maftir?.part;
  const maftir = item.maftir?.parts.find((p) => p.key === 'MAFTIR') ?? item.annualMaftir ?? own;
  const lines = [...parts, ...(maftir ? [maftir] : [])].map(partLine);
  return [head, o.type, '---------------------', ...lines].join('\n');
}
