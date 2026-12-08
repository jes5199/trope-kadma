// A date → the Prayer options' season and special day (tt-co6). Pure. OURS: Tefillah Trainer 2.1's Calendar button
// shows a Hebrew calendar (UsingTfTr.html); whether it sets the Prayer options is UNVERIFIED (Demo mode, no capture).
// The rules are the calendar's (halacha), read off the drop-down labels (shots/tef21 dd-season.png, dd-specialday.png):
// - season: Summer from Pesach Day 1 (15 Nisan) to Sh'mini Atzeret (22 Tishrei); Early Winter from Sh'mini Atzeret to
//   Dec 4 (Dec 5 when the next civil year is a leap year); Late Winter from that evening to Pesach;
// - special days: Rosh Chodesh (30th, and the 1st except Tishrei), Chanukah (25 Kislev, 8 days), Purim (14 Adar; Adar II
//   in a leap year), Pesach (15–22 Nisan), Sukkot (15–21 Tishrei), Tisha b'Av (9 Av, the 10th when the 9th is
//   Shabbat), 17 Tammuz (the 18th likewise), Fast of Gedalia (3 Tishrei, the 4th likewise), Rosh Hashanah to Yom Kippur
//   (1–10 Tishrei). Indexes are options.ts SPECIAL_DAYS / SEASONS.
import { absToGregorian, absToHebrew, dayOfWeek, gregorianToAbs, hebrewToAbs, isGregorianLeap, isLeapYear,
  SHABBAT, NISAN, TAMMUZ, AV, TISHREI, KISLEV, ADAR, ADAR_II } from '../calendar/hebrew';

export const SEASON_EARLY_WINTER = 0, SEASON_LATE_WINTER = 1, SEASON_SUMMER = 2;
export const DAY_NONE = 0, DAY_ROSH_CHODESH = 1, DAY_CHANUKAH = 2, DAY_PURIM = 3, DAY_PESACH = 4, DAY_SUKKOT = 5,
  DAY_TISHA_BAV = 6, DAY_17_TAMMUZ = 7, DAY_GEDALIA = 8, DAY_AYT = 9;

/** The day tal u'matar starts (the evening of Dec 4, or Dec 5 before a civil leap year) in civil year `y`. */
function lateWinterStart(y: number): number {
  return gregorianToAbs({ y, m: 12, d: isGregorianLeap(y + 1) ? 5 : 4 });
}

export function seasonOn(abs: number): number {
  const h = absToHebrew(abs);
  const pesach = hebrewToAbs({ y: h.y, m: NISAN, d: 15 });
  const shmini = hebrewToAbs({ y: h.y, m: TISHREI, d: 22 });
  // the Hebrew year starts in Tishrei: Tishrei..Adar are before Pesach of the same year
  if (abs >= pesach) return SEASON_SUMMER; // Nisan .. Elul
  if (abs < shmini) return SEASON_SUMMER; // 1–21 Tishrei
  const g = absToGregorian(abs);
  const start = lateWinterStart(g.m >= 10 ? g.y : g.y - 1);
  return abs >= start ? SEASON_LATE_WINTER : SEASON_EARLY_WINTER;
}

/** A fast moved off Shabbat to Sunday. */
const fast = (y: number, m: number, d: number) => { const a = hebrewToAbs({ y, m, d }); return dayOfWeek(a) === SHABBAT ? a + 1 : a; };

export function specialDayOn(abs: number): number {
  const h = absToHebrew(abs);
  if (h.m === TISHREI && h.d <= 10) return abs === fast(h.y, TISHREI, 3) ? DAY_GEDALIA : DAY_AYT;
  if (h.m === TISHREI && h.d >= 15 && h.d <= 21) return DAY_SUKKOT;
  if (h.m === NISAN && h.d >= 15 && h.d <= 22) return DAY_PESACH;
  const ch = hebrewToAbs({ y: h.y, m: KISLEV, d: 25 });
  if (abs >= ch && abs < ch + 8) return DAY_CHANUKAH;
  if (h.d === 14 && h.m === (isLeapYear(h.y) ? ADAR_II : ADAR)) return DAY_PURIM;
  if (abs === fast(h.y, AV, 9)) return DAY_TISHA_BAV;
  if (abs === fast(h.y, TAMMUZ, 17)) return DAY_17_TAMMUZ;
  if (h.d === 30 || (h.d === 1 && h.m !== TISHREI)) return DAY_ROSH_CHODESH;
  return DAY_NONE;
}
