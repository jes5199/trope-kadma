/**
 * The dated list of readings the original's "Select reading" picker shows (docs/OBSERVED.md batch 1 and 3), for a date
 * range and Israel/Diaspora. Pure: no I/O; option names are resolved against a parsed sedrot.xml by `resolveEntry`.
 *
 * Every entry names its sedrot READING. Where the original's choice is not yet observed the entry carries an
 * `unverified` note; docs/M7-CALENDAR.md lists them as questions for the reference.
 */
import {
  absToHebrew, dayOfWeek, hebrewToAbs, monthLength, monthName, monthsOfYear, purimMonth, SHABBAT,
  AV, CHESHVAN, ELUL, KISLEV, NISAN, SIVAN, TAMMUZ, TEVET, TISHREI, type HDate,
} from './hebrew';
import { PARSHIOT, shabbatReading, type Locale } from './parsha';
import type { SedrotOption, SedrotReading } from '../catalog/sedrot';

export type EntryKind = 'parsha' | 'holiday' | 'roshChodesh' | 'tehillimMonth' | 'tehillimWeek';

export type EntryDay = {
  abs: number;
  /** The sedrot OPTION NAME this day selects (holidays, Rosh Chodesh, Tehillim). Parshiot resolve theirs from
   *  `specials` (resolveEntry). */
  option?: string;
};

export type ScheduleEntry = {
  kind: EntryKind;
  /** sedrot.xml READING NAME. */
  reading: string;
  /** Text the picker shows (observed: "B'reisheet", "Rosh Chodesh Heshvan", "Tehillim Day 23"). */
  label: string;
  /** Torah book header for parshiot ("Genesis" …), as the picker groups them (book names UNVERIFIED). */
  book?: string;
  days: EntryDay[];
  /** sedrot SPECIAL tags that apply on this date, most specific first (parshiot only). */
  specials: string[];
  /** Why this entry's mapping is not yet confirmed against the original (empty when observed). */
  unverified: string[];
};

const BOOKS: Array<[number, string]> = [[0, 'Genesis'], [12, 'Exodus'], [23, 'Leviticus'], [33, 'Numbers'], [43, 'Deuteronomy']];
const bookOf = (p: number): string => BOOKS.filter(([i]) => p >= i).at(-1)![1];

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Shabbat'];

/** The picker's date column: one or more dates joined by "/" (observed for two days: "12-Sep-2026/13-Sep-2026"). */
export const entryDates = (e: ScheduleEntry): number[] => e.days.map((d) => d.abs);

// ------------------------------------------------------------------------------------- date predicates ----

const isShabbat = (abs: number) => dayOfWeek(abs) === SHABBAT;

/** Rosh Chodesh days of month m in year y (Tishrei has none: it is Rosh Hashanah). */
export function roshChodeshDays(y: number, m: number): number[] {
  if (m === TISHREI) return [];
  const first = hebrewToAbs({ y, m, d: 1 });
  const prev = first - 1;
  const ph = absToHebrew(prev);
  return ph.d === 30 ? [prev, first] : [first];
}

export const isRoshChodesh = (h: HDate) => h.d === 30 || (h.d === 1 && h.m !== TISHREI);

/** Chanukah day (1–8) of a date, or 0. */
export function chanukahDay(abs: number): number {
  const h = absToHebrew(abs);
  if (h.m !== KISLEV && h.m !== TEVET) return 0;
  const n = abs - hebrewToAbs({ y: h.y, m: KISLEV, d: 25 }) + 1;
  return n >= 1 && n <= 8 ? n : 0;
}

/** The sedrot SPECIAL tags that apply to a parasha read on Shabbat `abs`, most specific first. */
export function shabbatSpecials(abs: number, parshiot: number[], locale: Locale): string[] {
  const h = absToHebrew(abs);
  const tags: string[] = [];
  const rc = isRoshChodesh(h);
  const pm = purimMonth(h.y);
  const ch = chanukahDay(abs);
  if (ch) {
    const firstShabbat = ch <= 7 && chanukahDay(abs - 7) === 0;
    if (rc) tags.push('Shabbat Chanukah + Rosh Chodesh', 'ThreeTorahs');
    tags.push(firstShabbat ? 'Shabbat Chanukah' : 'Shabbat Chanukah II', `Chanukah Day ${ch}`);
    if (!firstShabbat) tags.push('Shabbat Chanukah');
  }
  // The four parshiyot. Shekalim: the Shabbat on or before 1 Adar (Adar II in a leap year); HaChodesh: on or before
  // 1 Nisan; Zachor: the Shabbat before Purim; Parah: the Shabbat before HaChodesh.
  const adar1 = hebrewToAbs({ y: h.y, m: pm, d: 1 });
  const nisan1 = hebrewToAbs({ y: h.y, m: NISAN, d: 1 });
  const purim = hebrewToAbs({ y: h.y, m: pm, d: 14 });
  const inWeekBefore = (target: number) => abs <= target && abs > target - 7;
  const hachodesh = inWeekBefore(nisan1);
  if (inWeekBefore(adar1)) tags.push('Shabbat Shekalim');
  if (abs < purim && abs >= purim - 7) tags.push('Shabbat Zachor');
  if (inWeekBefore(nisan1 - 7) && !hachodesh) tags.push('Shabbat Parah');
  if (hachodesh) tags.push('Shabbat HaChodesh');
  if ((tags.includes('Shabbat Shekalim') || hachodesh) && rc) tags.push('ThreeTorahs');
  if (abs === purim + 1) tags.push('Shushan Purim');
  const pesach = hebrewToAbs({ y: h.y, m: NISAN, d: 15 });
  if (abs < pesach && abs >= pesach - 7) tags.push('Shabbat HaGadol');
  if (h.m === TISHREI && h.d >= 3 && h.d <= 9) tags.push('Between Rosh Hashanah and Yom Kippur');
  if (h.d === 30) tags.push('Shabbat Rosh Chodesh and Erev Rosh Chodesh');
  if (rc) tags.push('Shabbat Rosh Chodesh');
  if (h.d === 29 && h.m !== ELUL) tags.push('Shabbat Erev Rosh Chodesh');
  if (parshiot.includes(PARSHIOT.indexOf('Pinchas'))) {
    // The three haftarot of rebuke fill the three Shabbatot ending with Shabbat Chazon (D'varim).
    let chazon = 0;
    for (let s = abs + 7; s <= abs + 21 && !chazon; s += 7) if (shabbatReading(s, locale).reading === "D'varim") chazon = s;
    if (!chazon) throw new Error(`no D'varim within three weeks of Pinchas on day ${abs}`);
    tags.push(chazon - abs <= 14 ? 'After 17th of Tammuz' : 'Before 17th of Tammuz');
  }
  return tags;
}

// ------------------------------------------------------------------------------------ holiday options ----

const sh = (abs: number, yes: string, no: string) => (isShabbat(abs) ? yes : no);

function sukkotDays(y: number, locale: Locale): EntryDay[] {
  const out: EntryDay[] = [];
  for (let d = 15; d <= 20; d++) {
    const abs = hebrewToAbs({ y, m: TISHREI, d });
    let option: string;
    if (locale === 'diaspora') {
      if (d === 15) option = sh(abs, 'Diaspora - Shabbat Day 1', 'Diaspora - Day 1');
      else if (d === 16) option = sh(abs, 'Diaspora - Shabbat Day 2', 'Diaspora - Day 2');
      else option = `Diaspora - Intermed. Day ${d - 16} - ${isShabbat(abs) ? 'Shabbat' : 'weekday'}`;
    } else {
      if (d === 15) option = sh(abs, 'Israel - Shabbat Day 1', 'Israel - Day 1');
      else option = sh(abs, `Israel - Intermed. Day ${d - 15} - Shabbat`, `Israel - Intermed. Day ${d - 15} - weekday - (standard)`);
    }
    out.push({ abs, option });
  }
  return out;
}

function pesachDays(y: number, locale: Locale): EntryDay[] {
  const out: EntryDay[] = [];
  const last = locale === 'diaspora' ? 22 : 21;
  const L = locale === 'diaspora' ? 'Diaspora' : 'Israel';
  const yomTov2 = locale === 'diaspora' ? 16 : 15; // last day of the first Yom Tov
  for (let d = 15; d <= last; d++) {
    const abs = hebrewToAbs({ y, m: NISAN, d });
    const wd = dayOfWeek(abs);
    let option: string;
    if (d === 15) option = `${L} - Day 1 (${isShabbat(abs) ? 'Shabbat' : 'Weekday'})`;
    else if (d === 16 && locale === 'diaspora') option = 'Diaspora - Day 2';
    else if (d === 21) option = `${L} - Day 7 (${isShabbat(abs) ? 'Shabbat' : 'Weekday'})`;
    else if (d === 22) option = `Diaspora - Day 8 (${isShabbat(abs) ? 'Shabbat' : 'Weekday'})`;
    else {
      const k = d - yomTov2; // intermediate day number
      // Which weekday variants exist depends on the day (sedrot: "(on Shabbat)", "(on Sunday)", "(on Monday)").
      const variants: Record<string, Array<[number, string]>> = {
        'Diaspora|1': [[SHABBAT, 'on Shabbat']], 'Diaspora|2': [[0, 'on Sunday']], 'Diaspora|3': [[1, 'on Monday'], [SHABBAT, 'on Shabbat']],
        'Israel|2': [[SHABBAT, 'on Shabbat']], 'Israel|3': [[0, 'on Sunday']], 'Israel|4': [[1, 'on Monday'], [SHABBAT, 'on Shabbat']],
      };
      const exceptLabel: Record<string, string> = {
        'Diaspora|1': 'except Shabbat', 'Diaspora|2': 'except Sunday', 'Diaspora|3': 'exc. Mon. or Shab.',
        'Israel|2': 'except Shabbat', 'Israel|3': 'except Sunday', 'Israel|4': 'exc. Mon. or Shab.',
      };
      const key = `${L}|${k}`;
      const v = variants[key];
      if (!v) option = `${L} - Intermed. Day ${k}`;
      else {
        const hit = v.find(([w]) => w === wd);
        option = `${L} - Intermed. Day ${k} (${hit ? hit[1] : exceptLabel[key]})`;
      }
    }
    out.push({ abs, option });
  }
  return out;
}

function chanukahDays(y: number, locale: Locale): EntryDay[] {
  const start = hebrewToAbs({ y, m: KISLEV, d: 25 });
  const out: EntryDay[] = [];
  for (let n = 1; n <= 8; n++) {
    const abs = start + n - 1;
    const rc = isRoshChodesh(absToHebrew(abs));
    let option: string;
    if (isShabbat(abs)) {
      const r = shabbatReading(abs, locale);
      option = `Day ${n} (Shabbat ${r.reading}${rc ? '+Rosh Chodesh' : ''})`;
    } else if (rc) option = `Day ${n} Weekday - Rosh Chodesh`;
    else option = n === 1 ? 'Day 1 Weekday' : `Day ${n} Weekday - Ashkenazim`;
    out.push({ abs, option });
  }
  return out;
}

/** A fast moved off Shabbat: 17 Tammuz and 9 Av to Sunday; the Fast of Esther back to Thursday; Gedaliah to Sunday. */
function fastDay(abs: number, back = false): number {
  if (!isShabbat(abs)) return abs;
  return back ? abs - 2 : abs + 1;
}

/** Holiday entries whose first day lies in Hebrew year y. */
function holidaysOfYear(y: number, locale: Locale): ScheduleEntry[] {
  const D = (m: number, d: number) => hebrewToAbs({ y, m, d });
  const out: ScheduleEntry[] = [];
  const add = (reading: string, days: EntryDay[], unverified: string[] = [], label = reading) =>
    out.push({ kind: 'holiday', reading, label, days, specials: [], unverified });
  const diaspora = locale === 'diaspora';
  const UNV_OPT = 'default option (holiday vs standard melody, custom) not observed';

  const rh1 = D(TISHREI, 1);
  add('Rosh Hashanah', [
    { abs: rh1, option: sh(rh1, 'Shabbat Rosh Hashanah Day 1-Holiday Melody', 'Rosh Hashanah Day 1-Holiday Melody') },
    { abs: rh1 + 1, option: 'Rosh Hashanah Day 2-Holiday Melody' },
  ], [UNV_OPT]);
  add('Fast of Gedalia', [{ abs: fastDay(D(TISHREI, 3)), option: 'Public Fast Day' }]);
  const yk = D(TISHREI, 10);
  add('Yom Kippur', [{ abs: yk, option: sh(yk, 'Shabbat Yom Kippur-Shacharit-Holiday Melody', 'Shacharit-Holiday Melody') }], [UNV_OPT]);
  add('Sukkot', sukkotDays(y, locale), ['one entry for all of Sukkot and Chol HaMoed, with every date, is a guess']);
  add('Hoshana Rabbah', [{ abs: D(TISHREI, 21), option: diaspora ? 'Hoshana Rabbah - Diaspora' : 'Hoshana Rabbah - Israel (Standard)' }]);
  const sa = D(TISHREI, 22);
  if (diaspora) {
    add("Sh'mini Atzeret", [{ abs: sa, option: sh(sa, 'Shabbat - Diaspora', 'Weekday - Diaspora - Most communities (RA opt 2)') }]);
    add('Simchat Torah', [{ abs: sa + 1, option: 'Ashkenazim and some Sephardim' }]);
  } else {
    add("Sh'mini Atzeret", [{ abs: sa, option: 'Israel (Simchat Torah)' }],
      ['in Israel: is a separate "Simchat Torah" entry listed on 22 Tishrei too?']);
  }
  add('Chanukah', chanukahDays(y, locale), ['one entry with eight dates is a guess']);
  add('Tenth of Tevet', [{ abs: D(TEVET, 10), option: 'Public Fast Day' }]);
  const pm = purimMonth(y);
  add('Fast of Esther', [{ abs: fastDay(D(pm, 13), true), option: 'Public Fast Day' }]);
  add('Purim', [{ abs: D(pm, 14), option: 'Purim' }]);
  add('Pesach', pesachDays(y, locale), ['one entry for all of Pesach, with every date, is a guess']);
  const shav = D(SIVAN, 6);
  add('Shavuot', diaspora
    ? [{ abs: shav, option: 'Day 1' }, { abs: shav + 1, option: sh(shav + 1, 'Day 2 (Shabbat)', 'Day 2 (Weekday)') }]
    : [{ abs: shav, option: 'Day 1' }]);
  add('Seventeenth of Tammuz', [{ abs: fastDay(D(TAMMUZ, 17)), option: 'Public Fast Day' }]);
  add("Tisha B'Av", [{ abs: fastDay(D(AV, 9)), option: "Tisha B'Av - Shacharit" }]);
  return out;
}

function roshChodeshOfYear(y: number): ScheduleEntry[] {
  const out: ScheduleEntry[] = [];
  for (const m of monthsOfYear(y)) {
    const days = roshChodeshDays(y, m);
    if (!days.length) continue;
    const unverified: string[] = [];
    const entryDays: EntryDay[] = days.map((abs) => {
      const ch = chanukahDay(abs);
      if (ch) return { abs, option: `Chanukah Day ${ch}` };
      return { abs, option: 'Rosh Chodesh' };
    });
    if (m !== CHESHVAN) unverified.push(`month spelling "${monthName(y, m)}"`);
    if (days.some(isShabbat)) unverified.push('listed (and which option) when Rosh Chodesh is on Shabbat');
    out.push({ kind: 'roshChodesh', reading: 'Rosh Chodesh', label: `Rosh Chodesh ${monthName(y, m)}`, days: entryDays, specials: [], unverified });
  }
  return out;
}

/** The monthly Tehillim option for a date: "Tehillim Day N", day 29 "(of 29)"/"(of 30)" by the month's length. */
export function tehillimDayName(abs: number): string {
  const h = absToHebrew(abs);
  if (h.d < 29) return `Tehillim Day ${h.d}`;
  if (h.d === 29) return `Tehillim Day 29 (of ${monthLength(h.y, h.m)})`;
  return 'Tehillim Day 30';
}

function tehillimFor(abs: number): ScheduleEntry[] {
  const h = absToHebrew(abs);
  const day = tehillimDayName(abs);
  const week = `Tehillim ${WEEKDAYS[dayOfWeek(abs)]}`;
  return [
    { kind: 'tehillimMonth', reading: 'Daily Tehillim (complete each month)', label: day, days: [{ abs, option: day }], specials: [],
      unverified: h.d >= 29 ? ['label of day 29/30 (option name used)'] : [] },
    { kind: 'tehillimWeek', reading: 'Daily Tehillim (complete each week)', label: week, days: [{ abs, option: week }], specials: [],
      unverified: ['weekly-cycle entries are listed per day (not observed)'] },
  ];
}

// ------------------------------------------------------------------------------------------- schedule ----

export type ScheduleOptions = { tehillim?: boolean };

/**
 * Every dated reading with at least one date in [from, to] (fixed day numbers, inclusive), sorted by first date then
 * kind. Multi-day entries keep all their dates.
 */
export function buildSchedule(from: number, to: number, locale: Locale, opts: ScheduleOptions = {}): ScheduleEntry[] {
  const out: ScheduleEntry[] = [];
  const inRange = (e: ScheduleEntry) => e.days.some((d) => d.abs >= from && d.abs <= to);

  // Parshiot: every Shabbat in range that is not a holiday.
  let s = from + ((SHABBAT - dayOfWeek(from) + 7) % 7);
  for (; s <= to; s += 7) {
    const r = shabbatReading(s, locale);
    if (r.kind !== 'parsha') continue;
    const specials = shabbatSpecials(s, r.parshiot, locale);
    // Observed: B'reisheet 10-Oct-2026 opens with the "Shabbat Erev Rosh Chodesh" haftarah. Other specials UNVERIFIED.
    const unverified = specials.filter((t) => t !== 'Shabbat Erev Rosh Chodesh' && t !== 'ThreeTorahs')
      .map((t) => `option chosen for SPECIAL "${t}"`);
    out.push({ kind: 'parsha', reading: r.reading, label: r.reading, book: bookOf(r.parshiot[0]), days: [{ abs: s }], specials, unverified });
  }

  // Holidays and Rosh Chodesh of every Hebrew year touching the range.
  const y0 = absToHebrew(from).y, y1 = absToHebrew(to).y;
  for (let y = y0; y <= y1; y++) {
    for (const e of [...holidaysOfYear(y, locale), ...roshChodeshOfYear(y)]) if (inRange(e)) out.push(e);
  }

  if (opts.tehillim !== false) for (let a = from; a <= to; a++) out.push(...tehillimFor(a));

  const rank: Record<EntryKind, number> = { holiday: 0, roshChodesh: 1, parsha: 2, tehillimMonth: 3, tehillimWeek: 4 };
  return out.sort((a, b) => a.days[0].abs - b.days[0].abs || rank[a.kind] - rank[b.kind]);
}

// ------------------------------------------------------------------------------- resolve against sedrot ----

export type Resolved = {
  reading: SedrotReading | undefined;
  /** Per day for holiday/RC/Tehillim entries; one element for parshiot. */
  torah: Array<SedrotOption | undefined>;
  haftarah?: SedrotOption;
  maftir?: SedrotOption;
  /** SPECIAL tags that applied but that this READING has no option for. */
  unmatchedSpecials: string[];
};

/** Prefer an option whose "+Rosh Chodesh" / "+Erev Rosh Chodesh" suffixes match the day; ties keep file order. */
export function bestBySuffix(opts: SedrotOption[], rc: boolean, erev: boolean): SedrotOption | undefined {
  const score = (o: SedrotOption) => {
    const hasRc = /\+\s*Rosh Chodesh/.test(o.name), hasErev = /\+\s*Erev Rosh Chodesh/.test(o.name);
    return (hasRc === rc ? 2 : 0) + (hasErev === erev ? 1 : 0);
  };
  let best: SedrotOption | undefined, bestScore = -1;
  for (const o of opts) { const sc = score(o); if (sc > bestScore) { best = o; bestScore = sc; } }
  return best;
}

const special = (o: SedrotOption) => o.attr('SPECIAL');

/** A matched SPECIAL that already accounts for these tags (its options carry the Rosh Chodesh variants in their
 *  names), so their absence from the READING is not a gap. */
const RC_TAGS = ['Shabbat Rosh Chodesh', 'Shabbat Rosh Chodesh and Erev Rosh Chodesh', 'Shabbat Erev Rosh Chodesh'];
const COVERS: Record<string, string[]> = {
  'Shabbat Chanukah + Rosh Chodesh': RC_TAGS,
  'Shabbat Chanukah II': ['Shabbat Chanukah'],
  'Shabbat Shekalim': RC_TAGS,
  'Shabbat HaChodesh': RC_TAGS,
  'Shabbat Rosh Chodesh': ['Shabbat Rosh Chodesh and Erev Rosh Chodesh'],
};
const isHaftarah = (o: SedrotOption) => o.type === 'Haftarah';

/** Pick the sedrot options an entry stands for. Selection rules for parshiot are UNVERIFIED except where observed. */
export function resolveEntry(e: ScheduleEntry, byName: Map<string, SedrotReading>): Resolved {
  const reading = byName.get(e.reading);
  if (!reading) return { reading, torah: e.days.map(() => undefined), unmatchedSpecials: [] };
  if (e.kind !== 'parsha') {
    return { reading, torah: e.days.map((d) => reading.options.find((o) => o.name === d.option)), unmatchedSpecials: [] };
  }
  const h = absToHebrew(e.days[0].abs);
  const rc = isRoshChodesh(h);
  const erev = h.d === 29 || h.d === 30; // Sunday is Rosh Chodesh
  const tags = e.specials;
  const pick = (pred: (o: SedrotOption) => boolean): { o?: SedrotOption; tag?: string } => {
    for (const t of tags) {
      const hits = reading.options.filter((o) => pred(o) && special(o) === t);
      if (hits.length) return { o: bestBySuffix(hits, rc, erev), tag: t };
    }
    return {};
  };
  const hp = pick(isHaftarah);
  const haftarah = hp.o ?? reading.options.find((o) => isHaftarah(o) && !special(o));
  const mp = pick((o) => o.type === 'Maftir');
  const maftir = mp.o ?? reading.options.find((o) => o.type === 'Maftir' && o.cycle === '0' && !special(o));
  const cycle0 = reading.options.filter((o) => o.type === 'Torah' && o.cycle === '0');
  const torah = (tags.includes('ThreeTorahs') ? cycle0.find((o) => special(o) === 'ThreeTorahs') : undefined)
    ?? cycle0.find((o) => !special(o));
  const used = new Set(reading.options.map(special).filter((x): x is string => !!x));
  const covered = new Set(tags.filter((t) => used.has(t)).flatMap((t) => COVERS[t] ?? []));
  const unmatchedSpecials = tags.filter((t) => !used.has(t) && !covered.has(t));
  return { reading, torah: [torah], haftarah, maftir, unmatchedSpecials };
}

