// The mobile Readings picker's lists (mobile-5, tt-ri6s.13): src/mobile/readingsList.ts on the real catalogue, and the
// picker's view in the profile (profile.ts `view`, storage.ts defaults).
import { describe, expect, it } from 'vitest';
import { parseSedrot } from '../../src/core/catalog/sedrot';
import { absFromIso } from '../../src/core/calendar/hebrew';
import { BOOK_ORDER, bookSections, calendarSections, norm, searchBoth, searchSections } from '../../src/mobile/readingsList';
import { thisWeek } from '../../src/mobile/reading';
import { decodeProfile, encodeProfile, encodeReadingId, DEFAULT_PROFILE } from '../../src/mobile/profile';
import { cleanDefaults, defaultsWith, profileFromDefaults, DEFAULT_DEFAULTS } from '../../src/mobile/storage';
import { readData } from '../helpers/data';

const catalog = parseSedrot(readData('encodings/sedrot.xml'));
const today = absFromIso('2026-12-04');
const books = bookSections(catalog);
const cal = calendarSections(catalog, today, 'diaspora', 'all');
const ids = (s: { entries: { id: string }[] }[]) => s.flatMap((x) => x.entries.map((e) => e.id));

describe('By book', () => {
  it('lists the books in Biblical order: Torah, then Prophets (… Malachi), then Writings (Psalms first)', () => {
    const titles = books.map((s) => s.title);
    const rank = (t: string) => titles.indexOf(t);
    for (const t of ['Genesis', 'Exodus', 'Deuteronomy', 'Joshua', 'Isaiah', 'Amos', 'Malachi', 'Psalms (Tehillim)', 'Esther']) expect(rank(t), t).toBeGreaterThanOrEqual(0);
    expect(rank('Genesis')).toBe(0);
    expect(rank('Genesis')).toBeLessThan(rank('Exodus'));
    expect(rank('Deuteronomy')).toBeLessThan(rank('Joshua'));
    expect(rank('Isaiah')).toBeLessThan(rank('Amos'));
    expect(rank('Amos')).toBeLessThan(rank('Malachi'));
    expect(rank('Malachi')).toBeLessThan(rank('Psalms (Tehillim)'));
    expect(rank('Psalms (Tehillim)')).toBeLessThan(rank('Esther'));
    // and every section's book is in BOOK_ORDER's order
    const order = books.map((s) => BOOK_ORDER.findIndex(([, name]) => name === s.title));
    expect(order.every((x) => x >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(books.map((s) => s.group)).toEqual([...books.map((s) => s.group)].sort((a, b) => ['Torah', 'Prophets', 'Writings'].indexOf(a!) - ['Torah', 'Prophets', 'Writings'].indexOf(b!)));
  });

  it('puts a haftarah under its prophet with its verse range, Psalms under Psalms, a megillah under its book', () => {
    const sec = (t: string) => books.find((s) => s.title === t)!;
    const vayeishev = sec('Amos').entries.find((e) => e.title === 'Vayeishev: Haftarah');
    expect(vayeishev?.sub).toBe('Amos 2:6–3:8');
    expect(books.filter((s) => s.title !== 'Amos').some((s) => s.entries.some((e) => e.title === 'Vayeishev: Haftarah'))).toBe(false);
    expect(sec('Psalms (Tehillim)').entries.length).toBeGreaterThan(100);
    expect(sec('Psalms (Tehillim)').entries.every((e) => e.option.type === 'Tehillim' || e.sub.startsWith('Psalms'))).toBe(true);
    expect(sec('Esther').entries.some((e) => e.title === 'Megillat Esther' && e.sub === 'Esther 1:1–10:3')).toBe(true);
  });

  it('orders a book by chapter and verse', () => {
    const g = books[0].entries;
    expect(g[0].sub.startsWith('Genesis 1:1')).toBe(true);
    const at = g.map((e) => /(\d+):(\d+)/.exec(e.sub)!.slice(1).map(Number));
    for (let i = 1; i < at.length; i++) expect(at[i][0] * 1000 + at[i][1]).toBeGreaterThanOrEqual(at[i - 1][0] * 1000 + at[i - 1][1]);
  });
});

describe('By calendar', () => {
  it("starts at this week's row: the reading READ_HOME opens", () => {
    expect(cal[0].title).toBe('This week');
    const e = cal[0].entries[0];
    expect(e.title).toBe('Vayeishev');
    expect(e.sub).toBe('5-Dec-2026');
    expect(e.id).toBe(encodeReadingId(thisWeek(catalog, today, 'diaspora')!));
    expect(e.alts!.some((a) => /Haftarah/.test(a.title))).toBe(true);
  });

  it("lists the next rows by date under the dialog's headers", () => {
    const next = cal.slice(1).flatMap((s) => s.entries);
    expect(next.slice(0, 3).map((e) => e.title)).toEqual(['Chanukah', 'Rosh Chodesh Tevet', 'Mikeitz']);
    expect(cal[1].title).toBe("B'reisheet/Genesis");
    expect(cal.some((s) => s.title === "Sh'mot/Exodus")).toBe(true);
  });

  it('filters as the dialog does', () => {
    const hol = calendarSections(catalog, today, 'diaspora', 'holidays');
    expect(hol.map((s) => s.title)).toEqual(['Holidays']);
    expect(hol[0].entries.some((e) => e.title === 'Purim')).toBe(true);
    expect(hol[0].entries.some((e) => e.title === 'Vayeishev')).toBe(false);
    expect(calendarSections(catalog, today, 'diaspora', 'tehillim')[0].entries.map((e) => e.title)).toContain('Tehillim by Chapter');
    expect(calendarSections(catalog, today, 'diaspora', 'megillot')[0].entries[0].alts!.length).toBeGreaterThan(0);
  });
});

describe('search', () => {
  it('normalises apostrophes and case', () => {
    expect(norm("B'reisheet")).toBe('breisheet');
    expect(ids(searchSections(books, 'breisheet')).some((id) => id.startsWith("B'reisheet"))).toBe(true);
  });

  it('finds a reading by name in either view (the calendar view adds the catalogue matches)', () => {
    const inCal = searchBoth(cal, books, 'Noach', false);
    expect(ids(inCal)).toContain('Noach');
    expect(inCal.at(-1)!.title).toBe('More readings');
    expect(ids(searchBoth(books, books, 'noach', true))).toContain('Noach');
  });

  it('finds by book name and by date', () => {
    expect(searchSections(books, 'amos').flatMap((s) => s.entries).some((e) => e.title === 'Vayeishev: Haftarah')).toBe(true);
    expect(searchSections(cal, '12-dec-2026').flatMap((s) => s.entries).map((e) => e.title)).toContain('Mikeitz');
    expect(searchSections(books, 'zzzz nothing')).toEqual([]);
  });

  it('an empty query keeps everything', () => {
    expect(searchSections(books, '  ')).toBe(books);
  });
});

describe('the view in the profile', () => {
  it('is written only when By book, and read back', () => {
    expect(encodeProfile(DEFAULT_PROFILE)).not.toMatch(/view/);
    const s = encodeProfile({ ...DEFAULT_PROFILE, view: 'book' });
    expect(s).toMatch(/&view=book$/);
    expect(decodeProfile(new URLSearchParams(s)).view).toBe('book');
    expect(decodeProfile(new URLSearchParams('v=1&view=junk')).view).toBeUndefined();
  });

  it('is saved in the defaults', () => {
    const d = defaultsWith(DEFAULT_DEFAULTS, 'Torah', { ...DEFAULT_PROFILE, view: 'book' });
    expect(cleanDefaults(JSON.parse(JSON.stringify(d))).view).toBe('book');
    expect(profileFromDefaults(d, 'Torah').view).toBe('book');
    expect(cleanDefaults({ view: 'other' }).view).toBeUndefined();
  });
});
