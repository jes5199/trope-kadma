// The Readings picker's lists (mobile-5, tt-ri6s.13; owner request). Two views of what the reader can open:
// - By calendar: the workalike's Select reading dialog's rows (core/calendar/picker.ts pickerRows, its filters, its
//   section headers, each row's options and preselected line), starting at this week's row (the one READ_HOME opens).
// - By book: every catalogue option (core/catalog/browse.ts) under the book it starts in, in Biblical order (Torah,
//   Prophets, Writings), then by chapter and verse, with its verse range.
// Search matches names, book names and dates in either. Pure: no DOM.
import { browseCatalogue } from '../core/catalog/browse';
import { tabParts, type SedrotOption, type SedrotReading } from '../core/catalog/sedrot';
import { initialRow, openTarget, pickerRows, rangeAround, rowOptions, withHeaders, type OptionItem, type PickerFilter, type PickerRow } from '../core/calendar/picker';
import type { Locale } from '../core/calendar/parsha';
import { recentLabel } from '../ui/recent';
import { encodeReadingId, type CatalogRef } from './profile';

/** One line a reader can pick. `option`: what it opens (its TYPE picks the melody style; its tabs the badge's rows). */
export type PickEntry = {
  id: string; ref: CatalogRef; title: string; sub: string; option: SedrotOption;
  /** the row's other lines (By calendar: a holiday's haftarah, the triennial years, …) */ alts?: PickEntry[];
  /** normalised text the search matches */ hay: string;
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

/** By calendar: the dialog's rows for `filter` around `today`, from this week's row on (undated lists whole). The first
 *  dated row is its own "This week" section; the rest sit under the dialog's headers. */
export function calendarSections(catalog: readonly SedrotReading[], today: number, locale: Locale, filter: PickerFilter): PickSection[] {
  const range = rangeAround(today);
  let rows = pickerRows(range.from, range.to, locale, filter);
  const dated = rows.length > 0 && rows[0].abs !== undefined;
  if (dated) rows = rows.slice(Math.max(0, initialRow(rows, today)));
  const byName = new Map(catalog.map((r) => [r.name, r]));
  const rowEntry = (row: PickerRow): PickEntry | null => {
    const reading = byName.get(row.reading);
    if (!reading) return null;
    const opts = rowOptions(row, reading, locale);
    const items = opts.groups.flatMap((g) => g.items);
    const pre = opts.groups[opts.preselected[0]]?.items[opts.preselected[1]] ?? items[0];
    if (!pre) return null;
    const main = entry(reading, pre, row.label, row.dates || reading.options[pre.optionIdx].name);
    if (!main) return null;
    const alts = items.filter((i) => i !== pre).map((i) => entry(reading, i, i.label, optionRange(reading.options[i.optionIdx])?.text ?? ''))
      .filter((e): e is PickEntry => !!e);
    return { ...main, alts, hay: norm([main.hay, ...alts.map((a) => a.hay)].join(' ')) };
  };
  const out: PickSection[] = [];
  let at = 0;
  if (dated && filter === 'all' && rows.length) {
    const e = rowEntry(rows[0]);
    if (e) out.push({ title: 'This week', entries: [e] });
    at = 1;
  }
  for (const it of withHeaders(rows.slice(at))) {
    if ('header' in it) { out.push({ title: it.header, entries: [] }); continue; }
    const e = rowEntry(it.row);
    if (e) out[out.length - 1].entries.push(e);
  }
  return out.filter((s) => s.entries.length);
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
