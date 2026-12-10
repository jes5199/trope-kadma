// The lines of a calendar date (week.ts R-CAL-STEPS) for the reader's ‹ › bar: which of a row's option lines are read on
// that date, in which order, which of them are alternatives of one another, and which one a user's chosen variant opens.
// Pure: the catalogue's reading and the picker's option lists (core/calendar/picker.ts rowOptions) only.
import { rowOptions, type OptionItem } from '../core/calendar/picker';
import { dayOfWeek, SHABBAT } from '../core/calendar/hebrew';
import type { Locale } from '../core/calendar/parsha';
import type { SedrotReading } from '../core/catalog/sedrot';
import { isWeekdayStep, stepItem, WEEKDAY_LINE, weekdayRowOn, type CalStep } from './week';

// R-CAL-DAY-PARTS: a date is read in up to five parts, in this order, each a step of the bar of its own:
//   'megillah' (R-CAL-MEGILLAH, below) → 'torah' (the morning Torah reading) → 'haftarah' → 'afternoon' (Shabbat afternoon / Mincha Torah) → 'afternoonHaftarah'
//   (a Mincha haftarah: a fast day's, Yom Kippur's Jonah). Then the next date.
// A line's part is from its type and label: a Haftarah-type line is a haftarah, any other a Torah line; a label naming
// the afternoon ("Shabbat afternoon (Vayigash)", "Mincha on Shabbat …", "Minchah-…", "… - Minchah") is the afternoon's.
// Which lines are a date's:
// - a parasha row (one Shabbat): every line, except its "Weekday" lines (Monday and Thursday's: week.ts R-CAL-WEEKDAY);
// - a parasha (or V'zot Hab'rachah) row on a Monday or Thursday (R-CAL-WEEKDAY): its Weekday lines, a Torah part alone;
// - a Monday or Thursday that has a weekday occasion's reading of its own (a Chanukah day, Rosh Chodesh, a fast, Purim):
//   its own lines, then the Weekday lines of the parasha R-CAL-WEEKDAY gives that date, as other versions of its Torah
//   part ("Mikeitz Weekday" on Chanukah Day 3, Mon 7-Dec-2026). These lines are another reading's (CalItem.of). A
//   festival's day has them too, labelled "(not read on …)" (jes); formerly none: no Weekday line is near
//   it (Chol HaMoed Sukkot would offer B'reisheet's, read only after Simchat Torah);
// - a holiday or Rosh Chodesh row of one day: every line;
// - a row of several days: the morning Torah lines that are the date's own option or its alternatives (R-CAL-VARIANT:
//   the same label once the variant is taken out, "Day 2 Weekday - Sephardim" beside "Day 2 Weekday - Ashkenazim");
//   a haftarah or afternoon line naming "Day N" (not "Intermed. Day N") on the row's Nth day only; one naming Shabbat
//   on its Shabbat days (a Shabbat that has a "Day N" line of that part takes that one: Pesach Day 1 on Shabbat reads
//   "Pesach Day 1", not "Pesach Shabbat Chol HaMoed"); any other line on no date.
// R-CAL-MEGILLAH: a holiday's megillah (its Esther, Eichah or Ruth-Koheles-ShirHashirim option) is a part of its own,
// the date's first, on the date it is read:
// - Esther on Purim and Eichah on Tisha B'Av (their rows' one day);
// - Ruth on Shavuot's last day (the Diaspora's Day 2, Israel's one day);
// - Shir HaShirim on Pesach's last Shabbat: Shabbat Chol HaMoed, else (Pesach Day 1 on Shabbat) Day 8 in the Diaspora
//   and Day 1 in Israel, the row's only Shabbat there;
// - Kohelet on Sukkot's Shabbat Chol HaMoed, else (Sukkot Day 1 on Shabbat) on Sh'mini Atzeret, then Shabbat too: the
//   Sukkot reading's line on the Sh'mini Atzeret row's date (CalItem.of).
// Each holiday's reading has one megillah option; the "Megillot" readings' are the same text, no other version.
// The first line of a part is its default: the Torah part's is the line the date opens on (week.ts stepItem), the
// others' the row's first. The rest are the part's "other versions" (the bar's menu).
export type CalPart = 'megillah' | 'torah' | 'haftarah' | 'afternoon' | 'afternoonHaftarah';
export const CAL_PARTS: readonly CalPart[] = ['megillah', 'torah', 'haftarah', 'afternoon', 'afternoonHaftarah'];
const PART_NAME: Record<CalPart, string> = { megillah: ' Megillah', torah: '', haftarah: ' Haftarah', afternoon: ' Mincha', afternoonHaftarah: ' Mincha Haftarah' };

/** A line of a step: an option line of the step's row's reading, or (`of`) of another reading's (R-CAL-WEEKDAY's
 *  Weekday line on a holiday's date, R-CAL-MEGILLAH's Kohelet on Sh'mini Atzeret). */
export type CalItem = OptionItem & { of?: SedrotReading };
/** One step of the bar: a date's part (R-CAL-DAY-PARTS), its lines (the default first), and what it is called
 *  ("Shabbat Mikeitz Haftarah"). */
export type CalLine = Omit<CalStep, 'name'> & { name: string; occasion: string; part: CalPart; items: CalItem[] };

const AFTERNOON = /\bafternoon\b|\bMinchah?\b/i;
const DAY_N = /(?<!Intermed\. )\bDay (\d)/;
const isHaftarah = (reading: SedrotReading, it: OptionItem) => reading.options[it.optionIdx].type === 'Haftarah';
const TORAH_TYPES = new Set(['Torah', 'HiHoliday']);
const nameOf = (reading: SedrotReading, it: CalItem) => (it.of ?? reading).options[it.optionIdx].name;
const itemKey = (it: CalItem) => `${it.of ? `${it.of.name}:` : ''}${it.optionIdx}/${it.maftir?.name ?? ''}/${it.annualMaftir ? 'a' : ''}`;

/** Every line the row lists for the date's dates, in all four cycles (annual and triennial years 1-3), once each. */
function allItems(s: Pick<CalStep, 'row'>, reading: SedrotReading, locale: Locale): OptionItem[] {
  const seen = new Set<string>();
  const out: OptionItem[] = [];
  for (const cycle of [0, 1, 2, 3] as const) {
    for (const g of rowOptions(s.row, reading, locale, { cycle, annualMaftir: false }).groups) {
      for (const it of g.items) {
        const t = reading.options[it.optionIdx].type;
        if (t !== 'Haftarah' && !TORAH_TYPES.has(t)) continue; // megillot and Tehillim: no part of the bar
        const k = itemKey(it);
        if (!seen.has(k)) { seen.add(k); out.push(it); }
      }
    }
  }
  return out;
}

const partOf = (reading: SedrotReading, it: OptionItem): CalPart => {
  const aft = AFTERNOON.test(nameOf(reading, it));
  return isHaftarah(reading, it) ? (aft ? 'afternoonHaftarah' : 'haftarah') : aft ? 'afternoon' : 'torah';
};

const MEGILLAH_TYPES = new Set(['Esther', 'Eichah', 'Ruth-Koheles-ShirHashirim']);

/** A date's megillah lines (R-CAL-MEGILLAH); [] when no megillah is read on it. */
function megillahItems(s: Pick<CalStep, 'row' | 'abs'>, reading: SedrotReading, catalog: readonly SedrotReading[]): CalItem[] {
  const of = (r: SedrotReading | undefined, other: boolean): CalItem[] => (r ? r.options.flatMap((o, i) =>
    (MEGILLAH_TYPES.has(o.type) ? [{ optionIdx: i, label: o.name, ...(other && { of: r }) }] : [])) : []);
  const days = s.row.entry?.days ?? [];
  const shab = dayOfWeek(s.abs) === SHABBAT;
  const option = days.find((d) => d.abs === s.abs)?.option ?? '';
  if (s.row.kind !== 'holiday' || !days.some((d) => d.abs === s.abs)) return [];
  switch (s.row.reading) {
    case 'Purim': case "Tisha B'Av": return of(reading, false);
    case 'Shavuot': return s.abs === days.at(-1)!.abs ? of(reading, false) : [];
    case 'Pesach': return s.abs === days.filter((d) => dayOfWeek(d.abs) === SHABBAT).at(-1)?.abs ? of(reading, false) : [];
    case 'Sukkot': return shab && /Intermed/.test(option) ? of(reading, false) : [];
    case "Sh'mini Atzeret": return shab ? of(catalog.find((r) => r.name === 'Sukkot'), true) : [];
    default: return [];
  }
}

/** The Weekday lines a Monday or Thursday with a reading of its own replaces, as its other versions (R-CAL-WEEKDAY),
 *  festivals included (jes): the parasha's lines, labelled with it and the day that replaces them ("Mikeitz Weekday (not
 *  read on Chanukah)", "B'reisheet Weekday (not read on Chol HaMoed Sukkot)"). */
function weekdayAlts(s: Pick<CalStep, 'row' | 'abs'>, locale: Locale, catalog: readonly SedrotReading[]): CalItem[] {
  const row = weekdayRowOn(s.abs, locale);
  const r = row && catalog.find((x) => x.name === row.reading);
  if (!row || !r) return [];
  const option = s.row.entry?.days.find((d) => d.abs === s.abs)?.option ?? '';
  const on = /Intermed/.test(option) ? `Chol HaMoed ${s.row.label}` : /^Fast of\b/.test(s.row.label) ? `the ${s.row.label}` : s.row.label;
  return partItems({ row, abs: s.abs }, 'torah', r, locale).map((it) => ({ ...it, of: r, label: `${row.label} ${it.label} (not read on ${on})` }));
}

/** The lines of one part of a date (R-CAL-DAY-PARTS), the default first; [] when the date has no such part. With the
 *  catalogue, the lines of other readings too: the megillah (R-CAL-MEGILLAH), a holiday Monday's Weekday lines
 *  (R-CAL-WEEKDAY). */
export function partItems(s: Pick<CalStep, 'row' | 'abs'>, part: CalPart, reading: SedrotReading, locale: Locale,
  catalog?: readonly SedrotReading[]): CalItem[] {
  if (part === 'megillah') return catalog ? megillahItems(s, reading, catalog) : [];
  const all = allItems(s, reading, locale).filter((it) => partOf(reading, it) === part);
  const days = s.row.entry?.days ?? [];
  const parsha = s.row.kind === 'parsha' || s.row.kind === 'vzot';
  if (isWeekdayStep(s)) {
    if (part !== 'torah') return [];
    const def = stepItem(s, reading, locale);
    return def ? [def, ...all.filter((it) => WEEKDAY_LINE.test(nameOf(reading, it)) && itemKey(it) !== itemKey(def))] : [];
  }
  if (part === 'torah') {
    const def = stepItem(s, reading, locale);
    if (!def) return [];
    let alts = parsha ? all.filter((it) => !WEEKDAY_LINE.test(nameOf(reading, it))) : all;
    if (!parsha && days.length > 1) { const b = variantBase(nameOf(reading, def)); alts = alts.filter((it) => variantBase(nameOf(reading, it)) === b); }
    const weekday = !parsha && catalog && dayOfWeek(s.abs) !== SHABBAT ? weekdayAlts(s, locale, catalog) : [];
    return [def, ...alts.filter((it) => itemKey(it) !== itemKey(def)), ...weekday];
  }
  if (parsha || days.length <= 1) return all;
  const shab = dayOfWeek(s.abs) === SHABBAT;
  const fits = all.filter((it) => {
    const n = nameOf(reading, it);
    const m = DAY_N.exec(n);
    if (/Shabbat/i.test(n) && !shab) return false;
    if (m) return days[Number(m[1]) - 1]?.abs === s.abs;
    return /Shabbat/i.test(n);
  });
  const named = fits.filter((it) => DAY_N.test(nameOf(reading, it)));
  return named.length ? named : fits;
}

/** A date's steps (R-CAL-DAY-PARTS): its parts that have lines, in order. */
export function dayLines(s: CalStep, reading: SedrotReading, locale: Locale, catalog?: readonly SedrotReading[]): CalLine[] {
  return CAL_PARTS.flatMap((part) => {
    const items = partItems(s, part, reading, locale, catalog);
    return items.length ? [{ ...s, occasion: s.name, name: `${s.name}${PART_NAME[part]}`, part, items }] : [];
  });
}

// R-CAL-VARIANT: ‹ and › follow the user's chosen variant. A line's variant is what its label says beyond the day and
// the reading, in four dimensions, read from the label alone:
// - trad: the communities it names (Ashkenazim, Sephardim, Chabad, Italian, Reform), as a set: "Day 2 Weekday -
//   Sephardim" {sephardim}, "Shabbat Shekalim: Sephardim and Chabad" {sephardim, chabad}, "… - (some Chabad)" {chabad};
// - year: the triennial year, "Shabbat Triennial year 2", "Day 8 (Shabbat Mikeitz Cycle 2)", "…-Cycle 2": 2;
// - melody: "Holiday Melody", "Standard Melody" / "Std. Melody", "Eichah Melody";
// - place: "Israel" or "Diaspora" (one of them alone).
// The variant the bar follows is the user's: the one they chose (an "Other versions" line, kept in the history entry
// as the bar steps on, so a year chosen on one Shabbat survives the haftarah, Mincha and weekday steps between), else,
// for a line opened from elsewhere (the Readings index, a link), the open line's own variant when it is not its
// step's default line; the default line is no choice and follows nothing.
// A step's line for the variant: among its lines (the default first), the first that agrees on every dimension both
// it and the variant name (trad: at least one community in common) and agrees on at least one; else the default line.
export type Variant = { trad?: string; year?: string; melody?: string; place?: string };
const DIMS = ['trad', 'year', 'melody', 'place'] as const;
const TRAD: Array<[RegExp, string]> = [[/\bAshken[a-z]*zim\b/i, 'ashkenazim'], [/\bSephardim\b/i, 'sephardim'], [/\bChabad\b/i, 'chabad'],
  [/\bItalian\b/i, 'italian'], [/\bReform\b/i, 'reform']];
const YEAR = /\b(?:Triennial year|Cycle)[ -]?(\d)/i;
const MELODY = /\b(Holiday|Standard|Std\.?|Eichah) Melody\b/i;

/** A label's variant (R-CAL-VARIANT). */
export function variantOf(label: string): Variant {
  const v: Variant = {};
  const trad = TRAD.filter(([re]) => re.test(label)).map(([, t]) => t);
  if (trad.length) v.trad = trad.join('+');
  const y = YEAR.exec(label);
  if (y) v.year = y[1];
  const m = MELODY.exec(label);
  if (m) v.melody = /^std/i.test(m[1]) ? 'standard' : m[1].toLowerCase();
  const il = /\bIsrael\b/.test(label), dia = /\bDiaspora\b/.test(label);
  if (il !== dia) v.place = il ? 'israel' : 'diaspora';
  return v;
}

/** A label with its variant taken out, to compare lines of one day: "Day 2 Weekday - Sephardim" and "Day 2 Weekday -
 *  Ashkenazim" are both "day 2 weekday"; "Diaspora - Day 2 - Some Sephardim" is "Diaspora - Day 2"'s. */
export function variantBase(label: string): string {
  return label
    .replace(/\b(?:Triennial year|Cycle)[ -]?\d/gi, ' ')
    .replace(/\b(?:Holiday|Standard|Std\.?|Eichah) Melody\b/gi, ' ')
    .replace(/\b(?:Israel|Diaspora)\b/g, ' ')
    .replace(/\b(?:Some|Most|Many|and|per|Alt\.?|standard)\b/gi, ' ')
    .replace(new RegExp(TRAD.map(([re]) => re.source).join('|'), 'gi'), ' ')
    .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

const isEmpty = (v: Variant) => DIMS.every((d) => !v[d]);

/** How a line's variant agrees with the user's: null when it disagrees on a dimension both name, else the count of
 *  dimensions both name. */
function agreement(want: Variant, line: Variant): number | null {
  let n = 0;
  for (const d of DIMS) {
    const a = want[d], b = line[d];
    if (!a || !b) continue;
    const ok = d === 'trad' ? a.split('+').some((t) => b.split('+').includes(t)) : a === b;
    if (!ok) return null;
    n++;
  }
  return n;
}

/** The step's line for the user's variant (R-CAL-VARIANT): the first that agrees, else the default (items[0]). */
export function pickLine(items: CalItem[], reading: SedrotReading, want: Variant): CalItem {
  if (!isEmpty(want)) {
    for (const it of items) { const n = agreement(want, variantOf(nameOf(reading, it))); if (n) return it; }
  }
  return items[0];
}

/** The variant the user stands on (R-CAL-VARIANT): the chosen one kept in the history entry, else the open line's
 *  own when it is not its step's default. */
export function userVariant(kept: Variant | null, line: CalLine | null, open: CalItem | null, reading: SedrotReading | null): Variant {
  if (kept) return kept;
  if (!line || !open || !reading || itemKey(open) === itemKey(line.items[0])) return {};
  return variantOf(nameOf(reading, open));
}

/** The variant after the user chooses `chosen` among a step's lines from the "Other versions" menu (R-CAL-VARIANT):
 *  the dimensions those lines differ in are the chosen line's now (the default line: none of them), the others kept. */
export function chooseVariant(kept: Variant, line: CalLine, chosen: CalItem, reading: SedrotReading): Variant {
  const vs = line.items.map((it) => variantOf(nameOf(reading, it)));
  const mine = itemKey(chosen) === itemKey(line.items[0]) ? {} : variantOf(nameOf(reading, chosen));
  const out: Variant = { ...kept };
  for (const d of DIMS) {
    if (new Set(vs.map((v) => v[d] ?? '')).size > 1 || mine[d]) { if (mine[d]) out[d] = mine[d]; else delete out[d]; }
  }
  return out;
}

/** Whether two lines open the same thing. */
export const sameItem = (a: CalItem, b: CalItem) => itemKey(a) === itemKey(b);
