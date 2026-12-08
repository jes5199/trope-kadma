/**
 * The fixed Hebrew calendar, written from its published rules (docs/M7-CALENDAR.md):
 *  - the molad (mean conjunction) advances 29 days 12 hours 793 parts per month (1 hour = 1080 parts);
 *  - the molad of Tishrei of year 1 ("BaHaRaD") is Monday, 5 hours 204 parts after the start of that day (6 pm);
 *  - 7 of every 19 years are leap years (years 3, 6, 8, 11, 14, 17, 19 of the cycle) with a 13th month;
 *  - Rosh Hashanah is the molad's day, postponed by the four dechiyot (molad zaken, lo ADU rosh, GaTaRaD, BeTUTaKPaT);
 *  - the year's length follows from the two Rosh Hashanahs; Cheshvan and Kislev absorb the difference.
 *
 * Absolute day numbers are "fixed" days: day 1 is Monday, 1 January of year 1 in the proleptic Gregorian calendar,
 * so day mod 7 gives the weekday with 0 = Sunday.
 *
 * Months use the biblical numbering: Nisan = 1 … Elul = 6, Tishrei = 7 … Shevat = 11, Adar = 12 (Adar I in a leap
 * year), Adar II = 13 (leap years only). The year begins with Tishrei.
 */

// ---------------------------------------------------------------------------------------------- Gregorian ----

export type GDate = { y: number; m: number; d: number };

const CUM_DAYS = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];

export const isGregorianLeap = (y: number): boolean => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

export function gregorianMonthLength(y: number, m: number): number {
  if (m === 2) return isGregorianLeap(y) ? 29 : 28;
  return [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
}

/** Fixed day number of a Gregorian date (1 Jan 1 CE = 1). */
export function gregorianToAbs({ y, m, d }: GDate): number {
  const p = y - 1;
  const before = 365 * p + Math.floor(p / 4) - Math.floor(p / 100) + Math.floor(p / 400);
  const leapAdj = m > 2 && isGregorianLeap(y) ? 1 : 0;
  return before + CUM_DAYS[m - 1] + leapAdj + d;
}

export function absToGregorian(abs: number): GDate {
  // Estimate the year from the mean year length, then correct by at most a step either way.
  let y = Math.floor((abs - 1) / 365.2425) + 1;
  while (gregorianToAbs({ y, m: 1, d: 1 }) > abs) y--;
  while (gregorianToAbs({ y: y + 1, m: 1, d: 1 }) <= abs) y++;
  let m = 1;
  while (m < 12 && gregorianToAbs({ y, m: m + 1, d: 1 }) <= abs) m++;
  return { y, m, d: abs - gregorianToAbs({ y, m, d: 1 }) + 1 };
}

/** 0 = Sunday … 6 = Saturday (Shabbat). */
export const dayOfWeek = (abs: number): number => ((abs % 7) + 7) % 7;
export const SHABBAT = 6;

const MONTH_ABBR = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** The picker's date style, as observed: "10-Oct-2026", "3-Dec-2026" (no leading zero). */
export function formatPickerDate(abs: number): string {
  const g = absToGregorian(abs);
  return `${g.d}-${MONTH_ABBR[g.m - 1]}-${g.y}`;
}
/** ISO yyyy-mm-dd, for tests and keys. */
export function isoDate(abs: number): string {
  const g = absToGregorian(abs);
  return `${String(g.y).padStart(4, '0')}-${String(g.m).padStart(2, '0')}-${String(g.d).padStart(2, '0')}`;
}
export function absFromIso(iso: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) throw new Error(`bad ISO date ${iso}`);
  return gregorianToAbs({ y: +m[1], m: +m[2], d: +m[3] });
}

// ------------------------------------------------------------------------------------------------- Hebrew ----

export const NISAN = 1, IYAR = 2, SIVAN = 3, TAMMUZ = 4, AV = 5, ELUL = 6;
export const TISHREI = 7, CHESHVAN = 8, KISLEV = 9, TEVET = 10, SHEVAT = 11, ADAR = 12, ADAR_II = 13;

export type HDate = { y: number; m: number; d: number };

const PARTS_PER_HOUR = 1080;
const PARTS_PER_DAY = 24 * PARTS_PER_HOUR; // 25920
const LUNATION = 29 * PARTS_PER_DAY + 12 * PARTS_PER_HOUR + 793; // 765433 parts
/** BaHaRaD: 5 hours 204 parts into Hebrew day 0 (Monday, 1 Tishrei of year 1). */
const MOLAD_EPOCH = 5 * PARTS_PER_HOUR + 204;
/** Fixed day number of 1 Tishrei of year 1 (a Monday): 7 Oct 3761 BCE, proleptic Julian. */
export const HEBREW_EPOCH = -1373427;

export const isLeapYear = (y: number): boolean => (((7 * y + 1) % 19) + 19) % 19 < 7;
export const monthsInYear = (y: number): number => (isLeapYear(y) ? 13 : 12);

/** Months from the epoch molad to the molad of Tishrei of year y (235 months per 19-year cycle). */
export const monthsBeforeYear = (y: number): number => Math.floor((235 * y - 234) / 19);

/** Molad of Tishrei of year y, in parts since the start of Hebrew day 0. Exact: < 2^53 for any year in use. */
export function moladTishrei(y: number): { day: number; parts: number } {
  const total = MOLAD_EPOCH + monthsBeforeYear(y) * LUNATION;
  return { day: Math.floor(total / PARTS_PER_DAY), parts: total % PARTS_PER_DAY };
}

/** Weekday (0 = Sunday) of Hebrew day index n (day 0 is a Monday). */
const hWeekday = (n: number): number => (((n + 1) % 7) + 7) % 7;

/** Day index (days since 1 Tishrei of year 1) of Rosh Hashanah of year y, after the four postponements. */
export function roshHashanahDayIndex(y: number): number {
  const { day, parts } = moladTishrei(y);
  let rh = day;
  const wd = hWeekday(day);
  if (parts >= 18 * PARTS_PER_HOUR) {
    rh += 1; // molad zaken: a molad at or after noon moves the new year to the next day
  } else if (wd === 2 && parts >= 9 * PARTS_PER_HOUR + 204 && !isLeapYear(y)) {
    rh += 1; // GaTaRaD: Tuesday ≥ 9h 204p in a common year (Wednesday is then excluded below → Thursday)
  } else if (wd === 1 && parts >= 15 * PARTS_PER_HOUR + 589 && isLeapYear(y - 1)) {
    rh += 1; // BeTUTaKPaT: Monday ≥ 15h 589p in the year after a leap year → Tuesday
  }
  const w = hWeekday(rh);
  if (w === 0 || w === 3 || w === 5) rh += 1; // lo ADU rosh: never Sunday, Wednesday or Friday
  return rh;
}

const rhCache = new Map<number, number>();
/** Fixed day number of 1 Tishrei of year y. */
export function roshHashanah(y: number): number {
  let v = rhCache.get(y);
  if (v === undefined) {
    v = HEBREW_EPOCH + roshHashanahDayIndex(y);
    rhCache.set(y, v);
  }
  return v;
}

export const yearLength = (y: number): number => roshHashanah(y + 1) - roshHashanah(y);

export type YearKind = 'deficient' | 'regular' | 'complete';
export function yearKind(y: number): YearKind {
  const len = yearLength(y) % 30; // 353/383 → 23, 354/384 → 24, 355/385 → 25
  if (len === 23) return 'deficient';
  if (len === 24) return 'regular';
  if (len === 25) return 'complete';
  throw new Error(`impossible length ${yearLength(y)} for year ${y}`);
}

export function monthLength(y: number, m: number): number {
  switch (m) {
    case NISAN: case SIVAN: case AV: case TISHREI: case SHEVAT: return 30;
    case IYAR: case TAMMUZ: case ELUL: case TEVET: case ADAR_II: return 29;
    case CHESHVAN: return yearKind(y) === 'complete' ? 30 : 29;
    case KISLEV: return yearKind(y) === 'deficient' ? 29 : 30;
    case ADAR: return isLeapYear(y) ? 30 : 29;
  }
  throw new Error(`bad month ${m}`);
}

/** The months of year y in calendar order (from Tishrei). */
export function monthsOfYear(y: number): number[] {
  const out = [TISHREI, CHESHVAN, KISLEV, TEVET, SHEVAT, ADAR];
  if (isLeapYear(y)) out.push(ADAR_II);
  out.push(NISAN, IYAR, SIVAN, TAMMUZ, AV, ELUL);
  return out;
}

export function hebrewToAbs({ y, m, d }: HDate): number {
  if (m === ADAR_II && !isLeapYear(y)) throw new Error(`year ${y} has no Adar II`);
  let abs = roshHashanah(y);
  for (const mm of monthsOfYear(y)) {
    if (mm === m) return abs + d - 1;
    abs += monthLength(y, mm);
  }
  throw new Error(`bad month ${m}`);
}

export function absToHebrew(abs: number): HDate {
  // Estimate from the mean year, then step to the year whose Rosh Hashanah is the last one on or before abs.
  let y = Math.floor((abs - HEBREW_EPOCH) / 365.2468) + 1;
  while (roshHashanah(y) > abs) y--;
  while (roshHashanah(y + 1) <= abs) y++;
  let start = roshHashanah(y);
  for (const m of monthsOfYear(y)) {
    const len = monthLength(y, m);
    if (abs < start + len) return { y, m, d: abs - start + 1 };
    start += len;
  }
  throw new Error(`unreachable: ${abs} not in year ${y}`);
}

/** Adar of a leap year is "Adar I"; the month Purim and the four parshiyot follow is Adar II in a leap year. */
export const purimMonth = (y: number): number => (isLeapYear(y) ? ADAR_II : ADAR);

/**
 * Month names for picker labels ("Rosh Chodesh Heshvan"). Only "Heshvan" is observed (docs/OBSERVED.md batch 1); the
 * other spellings are UNVERIFIED (see docs/M7-CALENDAR.md, reference request R3).
 */
export function monthName(y: number, m: number): string {
  switch (m) {
    case NISAN: return 'Nisan';
    case IYAR: return 'Iyar';
    case SIVAN: return 'Sivan';
    case TAMMUZ: return 'Tammuz';
    case AV: return 'Av';
    case ELUL: return 'Elul';
    case TISHREI: return 'Tishrei';
    case CHESHVAN: return 'Heshvan';
    case KISLEV: return 'Kislev';
    case TEVET: return 'Tevet';
    case SHEVAT: return "Sh'vat";
    case ADAR: return isLeapYear(y) ? 'Adar I' : 'Adar';
    case ADAR_II: return 'Adar II';
  }
  throw new Error(`bad month ${m}`);
}
