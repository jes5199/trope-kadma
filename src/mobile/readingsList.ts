// The Readings picker's lists (mobile-5, tt-ri6s.13; owner request). Two views of what the reader can open:
// - By calendar: the workalike's Select reading dialog's rows (core/calendar/picker.ts pickerRows, its filters, its
//   section headers, each row's options and preselected line). "This week" is the reading READ_HOME opens (week.ts
//   R-WEEK-COMING-SHABBAT: the coming Shabbat's); the rows follow from the dialog's own preselected row on.
// - By book: every catalogue option (core/catalog/browse.ts) under the book it starts in, in Biblical order (Torah,
//   Prophets, Writings), then by chapter and verse, with its verse range.
// Search matches names, book names and dates in either. Pure: no DOM.
import { browseCatalogue } from '../core/catalog/browse';
import { tabParts, type SedrotOption, type SedrotReading } from '../core/catalog/sedrot';
import { initialRow, openTarget, pickerRows, rangeAround, rowOptions, withHeaders, type OptionItem, type PickerFilter, type PickerRow } from '../core/calendar/picker';
import type { Locale } from '../core/calendar/parsha';
import { recentLabel } from '../ui/recent';
import { encodeReadingId, type CatalogRef } from './profile';
import { partItems } from './calLines';
import { comingShabbat, stepItem, thisWeekRow, todayStep, weekItem } from './week';
import { absToGregorian, dayOfWeek, formatPickerDate } from '../core/calendar/hebrew';

/** One line a reader can pick. `option`: what it opens (its TYPE picks the melody style; its tabs the badge's rows). */
export type PickEntry = {
  id: string; ref: CatalogRef; title: string; sub: string; option: SedrotOption;
  /** the row's other lines (By calendar: a holiday's haftarah, the triennial years, …) */ alts?: PickEntry[];
  /** normalised text the search matches */ hay: string;
  /** the calendar date it opens as (the reader's ‹ › bar starts there; week.ts R-CAL-STEPS) */ abs?: number;
  /** today's line in a row of several days that today falls in (R-INDEX-UNFOLD) */ today?: boolean;
  /** shown unfolded: today falls in this row's days (R-INDEX-UNFOLD) */ open?: boolean;
};
export type PickSection = { title: string; entries: PickEntry[]; /** By book: Torah, Prophets or Writings */ group?: string };

/** Biblical order (the Hebrew canon) with English names; the codes are readings.jsonl's book ids. */
export const BOOK_ORDER: ReadonlyArray<[string, string, 'Torah' | 'Prophets' | 'Writings']> = [
  ['gen', 'Genesis', 'Torah'], ['exo', 'Exodus', 'Torah'], ['lev', 'Leviticus', 'Torah'], ['num', 'Numbers', 'Torah'], ['deu', 'Deuteronomy', 'Torah'],
  ['jos', 'Joshua', 'Prophets'], ['jud', 'Judges', 'Prophets'], ['1sa', '1 Samuel', 'Prophets'], ['2sa', '2 Samuel', 'Prophets'],
  ['1ki', '1 Kings', 'Prophets'], ['2ki', '2 Kings', 'Prophets'], ['isa', 'Isaiah', 'Prophets'], ['jer', 'Jeremiah', 'Prophets'],
  ['eze', 'Ezekiel', 'Prophets'], ['hos', 'Hosea', 'Prophets'], ['joe', 'Joel', 'Prophets'], ['amo', 'Amos', 'Prophets'],
  ['oba', 'Obadiah', 'Prophets'], ['jon', 'Jonah', 'Prophets'], ['mic', 'Micah', 'Prophets'], ['nah', 'Nahum', 'Prophets'],
  ['hab', 'Habakkuk', 'Prophets'], ['zep', 'Zephaniah', 'Prophets'], ['hag', 'Haggai', 'Prophets'], ['zec', 'Zechariah', 'Prophets'],
  ['mal', 'Malachi', 'Prophets'],
  ['psa', 'Psalms (Tehillim)', 'Writings'], ['pro', 'Proverbs', 'Writings'], ['job', 'Job', 'Writings'],
  ['sos', 'Song of Songs (Shir Hashirim)', 'Writings'], ['rut', 'Ruth', 'Writings'], ['lam', 'Lamentations (Eichah)', 'Writings'],
  ['qoh', 'Ecclesiastes (Kohelet)', 'Writings'], ['est', 'Esther', 'Writings'], ['dan', 'Daniel', 'Writings'], ['ezr', 'Ezra', 'Writings'],
  ['neh', 'Nehemiah', 'Writings'], ['1ch', '1 Chronicles', 'Writings'], ['2ch', '2 Chronicles', 'Writings'],
];
const BOOK_RANK = new Map(BOOK_ORDER.map(([c], i) => [c, i]));
const bookName = (code: string) => BOOK_ORDER.find(([c]) => c === code)?.[1] ?? code.toUpperCase();

/** Lower case, no accents, apostrophes or punctuation: "B'reisheet" and "breisheet" match. */
export const norm = (s: string): string =>
  s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/['’‘`]/g, '').replace(/[^a-z0-9:]+/g, ' ').trim();

/** The verse range an option reads: its first tab's start to its last tab's end, e.g. "Isaiah 54:1–55:5". */
export function optionRange(o: SedrotOption): { book: string; ch: number; v: number; text: string } | null {
  const tabs = tabParts(o);
  if (!tabs.length) return null;
  const a = tabs[0].range, z = tabs[tabs.length - 1].range;
  const book = a.book.toLowerCase();
  const end = z.book.toLowerCase() !== book ? ` … ${bookName(z.book.toLowerCase())} ${z.to.ch}:${z.to.v}`
    : z.to.ch === a.from.ch ? `–${z.to.v}` : `–${z.to.ch}:${z.to.v}`;
  return { book, ch: a.from.ch, v: a.from.v, text: `${bookName(book)} ${a.from.ch}:${a.from.v}${end}` };
}

function entry(reading: SedrotReading, item: OptionItem, title: string, sub: string, extra = ''): PickEntry | null {
  const t = openTarget(reading, item);
  if (!t) return null;
  const ref: CatalogRef = { kind: 'catalog', reading: t.reading, optionIdx: t.optionIdx,
    ...(t.maftirIdx !== undefined && { maftirIdx: t.maftirIdx }), ...(t.annualMaftir && { annualMaftir: true as const }) };
  const option = reading.options[t.optionIdx];
  const range = optionRange(option)?.text ?? '';
  return { id: encodeReadingId(ref), ref, title, sub, option, hay: norm([title, sub, reading.name, range, extra].join(' ')) };
}

/** By calendar: the dialog's rows for `filter` around `anchor` (default today), from its preselected row on (undated
 *  lists whole), under the dialog's headers. With every reading listed, the anchor's week's reading (week.ts) leads as
 *  its own section, "This week" in today's week, else "Week of 19-Dec-2026" (its Shabbat), and is not repeated below;
 *  its "Today: …" line shows only when the anchor is today. The rows are re-centred on the anchor (rangeAround covers
 *  about a year either side of its centre), so a date far from today lists its own readings. */
export function calendarSections(catalog: readonly SedrotReading[], today: number, locale: Locale, filter: PickerFilter, anchor: number = today): PickSection[] {
  const range = rangeAround(anchor);
  let rows = pickerRows(range.from, range.to, locale, filter);
  const dated = rows.length > 0 && rows[0].abs !== undefined;
  if (dated) rows = rows.slice(Math.max(0, initialRow(rows, anchor)));
  const byName = new Map(catalog.map((r) => [r.name, r]));
  const same = (a: OptionItem, b: OptionItem | null | undefined) => !!b && a.optionIdx === b.optionIdx && a.label === b.label;
  const rowEntry = (row: PickerRow, week?: { item: OptionItem | null; date: string; abs: number; title?: string }): PickEntry | null => {
    const reading = byName.get(row.reading);
    if (!reading) return null;
    const opts = rowOptions(row, reading, locale);
    const items = opts.groups.flatMap((g) => g.items);
    const chosen = week ? items.find((i) => same(i, week.item)) : undefined;
    const pre = chosen ?? opts.groups[opts.preselected[0]]?.items[opts.preselected[1]] ?? items[0];
    if (!pre) return null;
    const main = entry(reading, pre, week?.title ?? row.label, week?.date ?? (row.dates || reading.options[pre.optionIdx].name));
    if (!main) return null;
    if (week) main.abs = week.abs;
    if (week?.title) return main; // "Today: …": the day's own line alone (its row is listed below)
    // R-INDEX-UNFOLD: a row of several days that today falls in is shown unfolded, today's line marked
    const inside = !week && row.entry && row.entry.days.length > 1 && row.entry.days.some((d) => d.abs === today);
    // every variant of today's line is today's (Ashkenazim and Sephardim alike: calLines partItems, R-CAL-VARIANT)
    const todays = inside ? partItems({ row, abs: today }, 'torah', reading, locale) : [];
    const isToday = (i: OptionItem) => todays.some((t) => same(i, t));
    const alts = items.filter((i) => i !== pre).map((i) => {
      const e = entry(reading, i, i.label, optionRange(reading.options[i.optionIdx])?.text ?? '');
      if (e && isToday(i)) { e.today = true; e.abs = today; }
      return e;
    }).filter((e): e is PickEntry => !!e);
    if (isToday(pre)) { main.today = true; main.abs = today; }
    return { ...main, alts, hay: norm([main.hay, ...alts.map((a) => a.hay)].join(' ')), ...(inside && { open: true }) };
  };
  const out: PickSection[] = [];
  const w = dated && filter === 'all' ? thisWeekRow(anchor, locale) : null;
  const wReading = w && byName.get(w.row.reading);
  if (w && wReading) {
    const e = rowEntry(w.row, { item: weekItem(w, wReading, locale), date: w.date, abs: w.shabbat });
    // "Today: Chanukah Day 5" before it on a day with a reading of its own (week.ts todayStep; not on Shabbat)
    const t = anchor === today ? todayStep(today, locale) : null;
    const tReading = t && byName.get(t.row.reading);
    const te = t && tReading ? rowEntry(t.row, { item: stepItem(t, tReading, locale), date: formatPickerDate(today), abs: today, title: `Today: ${t.name}` }) : null;
    if (e) out.push({ title: weekTitle(anchor, today), entries: te ? [te, e] : [e] });
    rows = rows.filter((r) => r.key !== w.row.key);
  }
  for (const it of withHeaders(rows)) {
    if ('header' in it) { out.push({ title: it.header, entries: [] }); continue; }
    const e = rowEntry(it.row);
    if (e) out[out.length - 1].entries.push(e);
  }
  return out.filter((s) => s.entries.length);
}

/** The anchor's week's section title: "This week" when it is today's week (the same coming Shabbat), else "Week of
 *  19-Dec-2026" (its Shabbat, as the picker prints dates). */
export const weekTitle = (anchor: number, today: number): string =>
  comingShabbat(anchor) === comingShabbat(today) ? 'This week' : `Week of ${formatPickerDate(comingShabbat(anchor))}`;

/** The By calendar date bar's ‹ › step: the previous (-1) or next (+1) week's Shabbat, counted from the anchor's coming
 *  Shabbat (Wed 9-Dec-2026: › Sat 19-Dec, ‹ Sat 5-Dec). */
export const weekStep = (anchor: number, dir: -1 | 1): number => comingShabbat(anchor) + 7 * dir;

const WEEKDAY_ABBR = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_ABBR = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** The date bar's label for its anchor: "Sat 19 Dec 2026". */
export function anchorLabel(abs: number): string {
  const g = absToGregorian(abs);
  return `${WEEKDAY_ABBR[dayOfWeek(abs)]} ${g.d} ${MONTH_ABBR[g.m - 1]} ${g.y}`;
}

/** By book: every openable catalogue option under the book its first tab reads, Biblical order, then chapter:verse. */
export function bookSections(catalog: readonly SedrotReading[]): PickSection[] {
  const byName = new Map(catalog.map((r) => [r.name, r]));
  const found: Array<{ e: PickEntry; book: string; ch: number; v: number }> = [];
  for (const cat of browseCatalogue(catalog as SedrotReading[])) {
    for (const br of cat.readings) {
      const reading = byName.get(br.reading)!;
      for (const o of br.options) {
        if (!o.openable) continue;
        const option = reading.options[o.optionIdx];
        const r = optionRange(option);
        if (!r) continue;
        const sub = [r.text, o.detail.includes('cycle') ? o.detail.replace(/^.*?(cycle .*)$/, '$1') : ''].filter(Boolean).join(' · ');
        const e = entry(reading, { optionIdx: o.optionIdx, label: o.label }, recentLabel(reading, option), sub, bookName(r.book));
        if (e) found.push({ e, book: r.book, ch: r.ch, v: r.v });
      }
    }
  }
  const rank = (b: string) => BOOK_RANK.get(b) ?? 999;
  found.sort((a, b) => rank(a.book) - rank(b.book) || a.ch - b.ch || a.v - b.v || a.e.title.localeCompare(b.e.title));
  const out: PickSection[] = [];
  for (const f of found) {
    const title = bookName(f.book);
    if (out.at(-1)?.title !== title) out.push({ title, entries: [], group: BOOK_ORDER.find(([c]) => c === f.book)?.[2] });
    out.at(-1)!.entries.push(f.e);
  }
  return out;
}

/** The sections cut to the entries matching every word of `q` (an empty query: all). */
export function searchSections(sections: readonly PickSection[], q: string): PickSection[] {
  const words = norm(q).split(' ').filter(Boolean);
  if (!words.length) return sections as PickSection[];
  const hit = (e: PickEntry) => words.every((w) => e.hay.includes(w));
  return sections.map((s) => ({ ...s, entries: s.entries.filter(hit) })).filter((s) => s.entries.length);
}

/** A search's results for a view: its own matches, then (By calendar) the catalogue's other matches as "More readings",
 *  so a search finds every reading whichever view is shown. */
export function searchBoth(view: readonly PickSection[], books: readonly PickSection[], q: string, isBookView: boolean): PickSection[] {
  const own = searchSections(view, q);
  if (isBookView || !norm(q)) return own;
  const seen = new Set(own.flatMap((s) => s.entries.flatMap((e) => [e.id, ...(e.alts ?? []).map((a) => a.id)])));
  const more = searchSections(books, q).flatMap((s) => s.entries).filter((e) => !seen.has(e.id));
  return more.length ? [...own, { title: 'More readings', entries: more }] : own;
}
