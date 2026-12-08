/**
 * The Jewish Calendar dialog's model (bead tt-9n3): one Gregorian month as a Sunday..Shabbat grid whose cells carry the
 * Hebrew date, the Omer, the parasha and holiday names, and which reading a day opens. Pure: no DOM, no I/O. The
 * calendar rules themselves come from hebrew.ts, parsha.ts, schedule.ts and picker.ts; nothing here computes a date.
 *
 * Observed (reference msg 50678, shots/j9w/j9w-3-calendar.png: April 2026, Diaspora). A cell shows, top to bottom:
 *  - the Hebrew date, bold ("14 Nisan", "1 Iyyar"), and at the right the Gregorian day, big and blue;
 *  - "Eve Omer N" from 15 Nisan (Eve Omer 1) on (seen through 13 Iyyar, Eve Omer 29);
 *  - the parasha, in magenta: on Shabbat the Shabbat's reading ("Sh'mini", "Tazria+M'tzora", "Acharei+K'doshim"), on a
 *    Monday or Thursday the first parasha of the next Shabbat's reading ("Tazria" on 13 and 16 Apr, "Acharei", "Emor");
 *  - "Rosh Chodesh", in magenta, on its own line (30 Nisan Fri, 1 Iyyar Shabbat under "Tazria+M'tzora");
 *  - at the bottom, a holiday day in magenta ("Pesach Day 1", "Pesach intermed. 1" … "Pesach Day 8"), or a day without
 *    its own reading in black ("Erev Pesach", "Yom HaShoah", "Israel Indep. Day").
 * The help page (HebrewCalendar-TT6.html) adds: Torah portions are shown in magenta; Open reading opens the Select
 * reading window with the portion of the clicked date selected.
 *
 * Observed again (reference msg 50692, shots/9n3): Sept. 2026 and Dec. 2026 in full. The fourth line, Rosh Chodesh's,
 * carries black notes on a Shabbat: "Slichot(A)" (23 Elul 5786, a week before Rosh Hashanah on Shabbat) and
 * "Shabbat Shuva" (8 Tishrei). Black "Erev Rosh Hashanah", "Erev Yom Kippur", "Erev Sukkot", "Erev Chanukah" at the
 * bottom; "Rosh Hashanah Day" carries no number; "Fast of Gedalia", "Fast of Tevet", "Yom Kippur", "Sukkot Day N",
 * "Sukkot intermed. N", "Chanukah Day N" in magenta; no Monday/Thursday parasha on those days.
 *
 * UNVERIFIED: holiday labels other than those seen (built the same way from the picker's names); the black
 * observances other than those seen (no Erev Shavuot, Shabbat HaGadol or the four parshiot), and the Israeli days'
 * moves off Friday/Shabbat/Sunday/Monday; Slichot(A) when Rosh Hashanah falls on Monday or Tuesday (we go back a week,
 * keeping at least four days) and any Sephardi slichot. Reference b60 (Israel months) is written up at the rules it added.
 */
import {
  absToGregorian, absToHebrew, dayOfWeek, gregorianMonthLength, gregorianToAbs, hebrewToAbs, monthName, SHABBAT,
  AV, ELUL, IYAR, KISLEV, NISAN, SIVAN, TISHREI,
} from './hebrew';
import { PARSHIOT, shabbatReading, type Locale } from './parsha';
import { buildSchedule, isRoshChodesh, type ScheduleEntry } from './schedule';
import { HOLIDAY_LABELS, vzotDate, type PickerRow } from './picker';

/** Gregorian months as the header abbreviates them: "Apr." is observed; the rest follow it (UNVERIFIED). */
const G_MONTHS = ['Jan.', 'Feb.', 'Mar.', 'Apr.', 'May', 'June', 'July', 'Aug.', 'Sept.', 'Oct.', 'Nov.', 'Dec.'];
/** Hebrew month spellings as the picker's Rosh Chodesh rows print them (observed: Iyyar, Shevat). */
const H_SPELL: Record<string, string> = { Iyar: 'Iyyar', "Sh'vat": 'Shevat' };
export const calMonthName = (y: number, m: number): string => { const n = monthName(y, m); return H_SPELL[n] ?? n; };

export type CalCell = {
  abs: number;
  /** Gregorian day of the month. */
  day: number;
  /** "14 Nisan". */
  hebrew: string;
  /** N of "Eve Omer N", or 0. */
  omer: number;
  /** The magenta parasha line, or "". */
  parsha: string;
  roshChodesh: boolean;
  /** A black note on the Rosh Chodesh line ("Slichot(A)", "Shabbat Shuva"), or "". */
  note: string;
  /** The bottom line, or "". */
  holiday: string;
  /** The bottom line is a reading (magenta), not an observance (black). */
  holidayReading: boolean;
};

export type MonthView = {
  /** "Apr. 2026". */
  title: string;
  /** "Nisan 5786/Iyyar 5786". */
  hebrewTitle: string;
  /** Empty cells before the 1st (0 = Sunday). */
  lead: number;
  cells: CalCell[];
};

export type YM = { y: number; m: number };
/** A Gregorian month moved by `delta` months (the Year arrows move by 12). */
export function shiftMonth({ y, m }: YM, delta: number): YM {
  const k = y * 12 + (m - 1) + delta;
  return { y: Math.floor(k / 12), m: (k % 12 + 12) % 12 + 1 };
}
export const monthOf = (abs: number): YM => { const g = absToGregorian(abs); return { y: g.y, m: g.m }; };

/** "Eve Omer N": the evening of the day starts the count's day N (15 Nisan → 1). R-CAL-OMER-50 (reference b60
 *  6-cal-may2026-israel.png, 7-cal-may2029-israel.png): the original runs on to "Eve Omer 50" on 5 Sivan, the eve of
 *  Shavuot, and shows none from 6 Sivan. 0 outside. */
export function eveOmer(abs: number): number {
  const h = absToHebrew(abs);
  const n = abs - hebrewToAbs({ y: h.y, m: NISAN, d: 15 }) + 1;
  return h.m >= NISAN && h.m < TISHREI && n >= 1 && n <= 50 ? n : 0;
}

/** A holiday entry's text for one of its days: the picker's label, with "Day N" or "intermed. N" from the day's option
 *  ("Diaspora - Intermed. Day 1 (on Shabbat)" → "Pesach intermed. 1"; observed for Pesach, Sukkot and Chanukah). */
function holidayDayLabel(e: ScheduleEntry, abs: number): string {
  const label = HOLIDAY_LABELS[e.label] ?? e.label;
  if (label === 'Rosh Hashanah') return 'Rosh Hashanah Day'; // observed on both days, without a number
  const opt = e.days.find((d) => d.abs === abs)?.option ?? '';
  // R-CAL-ONE-DAY-NUMBER (reference b60 6-cal-may2026-israel.png, 7-cal-may2029-israel.png): a one-day holiday keeps its
  // option's "Day N" too: Israel's Shavuot is "Shavuot Day 1" (its option "Day 1").
  if (e.days.length < 2 && !/\bDay \d/.test(opt)) return label;
  const im = /Intermed\. Day (\d)/.exec(opt);
  if (im) return `${label} intermed. ${im[1]}`;
  const dm = /\bDay (\d)/.exec(opt);
  return dm ? `${label} Day ${dm[1]}` : label;
}

/** Days without a reading of their own, printed in black (observed in 2026, none moved; the moves are UNVERIFIED).
 *  Reference b60 (Israel, 6-cal-*.png, 7-cal-*.png) adds 14 Iyyar "Pesach Sheni" (1-May-2026, 29-Apr-2029), 18 Iyyar
 *  'Lag B"Omer' (5-May-2026, 3-May-2029) and 15 Av "Tu B'Av" (27-Jul-2029), none moved off Shabbat or Friday there;
 *  Diaspora UNVERIFIED (assumed the same, as Yom HaShoah). R-CAL-ISRU-CHAG-ISRAEL: in Israel the day after Pesach Day 7,
 *  Shavuot and Sh'mini Atzeret is "Isru chag" (7-Apr-2029 under Sh'mini, 23-May-2026, 21-May-2029, 4-Oct-2026); the
 *  Diaspora shows none (j9w April 2026: 10-Apr, after Pesach Day 8, is blank). */
function observance(abs: number, locale: Locale): string {
  const h = absToHebrew(abs);
  if (h.m === IYAR && h.d === 14) return 'Pesach Sheni';
  if (h.m === IYAR && h.d === 18) return 'Lag B"Omer';
  if (h.m === AV && h.d === 15) return "Tu B'Av";
  if (locale === 'israel' && ((h.m === NISAN && h.d === 22) || (h.m === SIVAN && h.d === 7) || (h.m === TISHREI && h.d === 23))) return 'Isru chag';
  if (h.m === NISAN && h.d === 14) return 'Erev Pesach';
  if (h.m === ELUL && h.d === 29) return 'Erev Rosh Hashanah';
  if (h.m === TISHREI && h.d === 9) return 'Erev Yom Kippur';
  if (h.m === TISHREI && h.d === 14) return 'Erev Sukkot';
  if (h.m === KISLEV && h.d === 24) return 'Erev Chanukah';
  const shoah = hebrewToAbs({ y: h.y, m: NISAN, d: 27 });
  const sw = dayOfWeek(shoah);
  if (abs === (sw === 5 ? shoah - 1 : sw === 0 ? shoah + 1 : shoah)) return 'Yom HaShoah';
  const indep = hebrewToAbs({ y: h.y, m: IYAR, d: 5 });
  const iw = dayOfWeek(indep);
  if (abs === (iw === 5 ? indep - 1 : iw === SHABBAT ? indep - 2 : iw === 1 ? indep + 1 : indep)) return 'Israel Indep. Day';
  return '';
}

/** The black note on a Shabbat's fourth line: Slichot(A) on the last Shabbat at least four days before Rosh Hashanah
 *  (observed with Rosh Hashanah on Shabbat only), Shabbat Shuva between Rosh Hashanah and Yom Kippur. */
function shabbatNote(abs: number): string {
  if (dayOfWeek(abs) !== SHABBAT) return '';
  const h = absToHebrew(abs);
  if (h.m === TISHREI && h.d >= 3 && h.d <= 9) return 'Shabbat Shuva';
  // R-CAL-CHAZON-NACHAMU (reference b60 7-cal-jul2029-israel.png): the Shabbat on or before 9 Av is "Shabbat Chazon"
  // (21-Jul-2029, 9 Av itself, under D'varim), the Shabbat after it "Shabbat Nachamu" (28-Jul-2029, under Va'etchanan)
  if (h.m === AV && h.d >= 3 && h.d <= 9) return 'Shabbat Chazon';
  if (h.m === AV && h.d >= 10 && h.d <= 16) return 'Shabbat Nachamu';
  const rh = hebrewToAbs({ y: h.y + 1, m: TISHREI, d: 1 });
  const gap = rh - abs;
  return gap >= 4 && gap < 11 ? 'Slichot(A)' : '';
}

/** The parasha read on the next Shabbat after `abs` that reads one (its first parasha's name), with that Shabbat. */
function nextShabbatParsha(abs: number, locale: Locale): { name: string; reading: string; shabbat: number } | null {
  let s = abs + 1 + ((SHABBAT - dayOfWeek(abs + 1) + 7) % 7);
  for (let i = 0; i < 4; i++, s += 7) {
    const r = shabbatReading(s, locale);
    if (r.kind === 'parsha') return { name: PARSHIOT[r.parshiot[0]], reading: r.reading, shabbat: s };
  }
  return null;
}

/**
 * What a day opens (Open reading, a double-click): the picker row (sedrot READING and the row's first date, i.e. the
 * key pickerRows gives it), and the day itself, on which Select reading's range is centred. The row gets its
 * preselected option line, as a click on it does (observed: Mon 6-Apr-2026, Pesach intermed. 3, selects "Diaspora -
 * Day 1 (Weekday)", shots/9n3/9n3-3b-after-open.png). The first reading of the day wins: the Shabbat's parasha, then a
 * holiday, then Rosh Chodesh, then the Monday/Thursday parasha. null when the day has no reading.
 */
export type DayTarget = { reading: string; rowAbs: number; day: number };

type DayInfo = { cell: CalCell; target: DayTarget | null };

function dayInfo(abs: number, locale: Locale, entries: ScheduleEntry[]): DayInfo {
  const g = absToGregorian(abs);
  const h = absToHebrew(abs);
  const w = dayOfWeek(abs);
  const on = entries.filter((e) => e.days.some((d) => d.abs === abs));
  const hol = on.find((e) => e.kind === 'holiday');
  const rc = on.find((e) => e.kind === 'roshChodesh');
  let parsha = '';
  let target: DayTarget | null = null;
  if (w === SHABBAT) {
    const r = shabbatReading(abs, locale);
    if (r.kind === 'parsha') { parsha = r.reading; target = { reading: r.reading, rowAbs: abs, day: abs }; }
  }
  if (!target && hol) target = { reading: hol.reading, rowAbs: hol.days[0].abs, day: abs };
  if (!target && rc) target = { reading: rc.reading, rowAbs: rc.days[0].abs, day: abs };
  if (!target && (w === 1 || w === 4)) {
    const vz = vzotDate(h.y);
    const sukkot = hebrewToAbs({ y: h.y, m: TISHREI, d: 15 });
    if (vz !== null && abs >= vz && abs < sukkot) {
      parsha = "V'zot Hab'rachah";
      target = { reading: "V'zot Hab'rachah", rowAbs: vz, day: abs };
    } else {
      const n = nextShabbatParsha(abs, locale);
      if (n) { parsha = n.name; target = { reading: n.reading, rowAbs: n.shabbat, day: abs }; }
    }
  }
  const holiday = hol ? holidayDayLabel(hol, abs) : observance(abs, locale);
  return {
    cell: {
      abs, day: g.d, hebrew: `${h.d} ${calMonthName(h.y, h.m)}`, omer: eveOmer(abs), parsha, roshChodesh: isRoshChodesh(h),
      note: shabbatNote(abs), holiday, holidayReading: !!hol,
    },
    target,
  };
}

const scheduleAround = (from: number, to: number, locale: Locale) =>
  buildSchedule(from - 10, to + 10, locale, { tehillim: false });

/** The month grid for Gregorian month `ym`. */
export function monthView(ym: YM, locale: Locale): MonthView {
  const first = gregorianToAbs({ y: ym.y, m: ym.m, d: 1 });
  const n = gregorianMonthLength(ym.y, ym.m);
  const last = first + n - 1;
  const entries = scheduleAround(first, last, locale);
  const cells: CalCell[] = [];
  for (let a = first; a <= last; a++) cells.push(dayInfo(a, locale, entries).cell);
  const h0 = absToHebrew(first), h1 = absToHebrew(last);
  const heb = (h: { y: number; m: number }) => `${calMonthName(h.y, h.m)} ${h.y}`;
  const hebrewTitle = h0.y === h1.y && h0.m === h1.m ? heb(h0) : `${heb(h0)}/${heb(h1)}`;
  return { title: `${G_MONTHS[ym.m - 1]} ${ym.y}`, hebrewTitle, lead: dayOfWeek(first), cells };
}

/** What a day opens, or null (see DayTarget). */
export function dayTarget(abs: number, locale: Locale): DayTarget | null {
  return dayInfo(abs, locale, scheduleAround(abs, abs, locale)).target;
}

/** Arrow keys on the grid: ±1 day, ±7 days (the month follows the selection). */
export function arrowDay(key: string, abs: number): number | null {
  switch (key) {
    case 'ArrowLeft': return abs - 1;
    case 'ArrowRight': return abs + 1;
    case 'ArrowUp': return abs - 7;
    case 'ArrowDown': return abs + 7;
    default: return null;
  }
}

// ------------------------------------------------------------------------------ into Select reading ----

/** The index of a day's row in the picker's list, or -1 (the row's key is "<READING>|<first date>"). */
export const targetRow = (rows: PickerRow[], t: DayTarget): number => rows.findIndex((r) => r.key === `${t.reading}|${t.rowAbs}`);
