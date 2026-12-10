// The Readings index's date bar (By calendar re-anchored on a chosen date): readingsList.ts calendarSections with an
// anchor, weekTitle, weekStep, anchorLabel, and the /readings address's `date=` (base.ts readingsUrl/readingsParams).
import { describe, expect, it } from 'vitest';
import { parseSedrot } from '../../src/core/catalog/sedrot';
import { absFromIso, isoDate } from '../../src/core/calendar/hebrew';
import { anchorLabel, calendarSections, weekStep, weekTitle } from '../../src/mobile/readingsList';
import { isDateParam, readingsParams, readingsUrl } from '../../src/mobile/base';
import { readData } from '../helpers/data';

const catalog = parseSedrot(readData('encodings/sedrot.xml'));
const today = absFromIso('2026-12-09'); // Wednesday, Chanukah Day 5
const at = (iso: string, filter: 'all' | 'holidays' = 'all') => calendarSections(catalog, today, 'diaspora', filter, absFromIso(iso));
const head = (s: ReturnType<typeof at>) => s[0].entries.map((e) => `${e.title} | ${e.sub}`);

describe('calendarSections with an anchor', () => {
  it('the anchor today is the list as before: This week, Today: first', () => {
    const s = at('2026-12-09');
    expect(s).toEqual(calendarSections(catalog, today, 'diaspora', 'all'));
    expect(s[0].title).toBe('This week');
    expect(head(s)).toEqual(['Today: Chanukah Day 5 | 9-Dec-2026', 'Mikeitz | 12-Dec-2026']);
  });

  it('another day of this week keeps "This week" but has no Today line', () => {
    const s = at('2026-12-10');
    expect(s[0].title).toBe('This week');
    expect(s[0].entries.map((e) => e.title)).toEqual(['Mikeitz']);
  });

  it('next week: "Week of 19-Dec-2026" leads with Vayigash, then the rows from there on (no Today, no Mikeitz)', () => {
    const s = at('2026-12-19');
    expect(s[0].title).toBe('Week of 19-Dec-2026');
    expect(head(s)).toEqual(['Vayigash | 19-Dec-2026']);
    expect(s[1].entries[0].title).toBe('Fast of Tevet');
    const titles = s.flatMap((x) => x.entries.map((e) => e.title));
    expect(titles.some((t) => t.startsWith('Today'))).toBe(false);
    const subs = s.flatMap((x) => x.entries.map((e) => e.sub));
    expect(subs).not.toContain('12-Dec-2026'); // this week's Mikeitz is behind the anchor (next year's is listed)
    expect(s.some((x) => x.title === 'This week')).toBe(false);
  });

  it('Pesach 2027 (Tue 20-Apr): its week is the Pesach row; the next rows follow from there', () => {
    const s = at('2027-04-20');
    expect(s[0].title).toBe('Week of 24-Apr-2027');
    expect(head(s)).toEqual(['Pesach | 24-Apr-2027']);
    expect(s[1].entries[0].title).toBe('Acharei');
    const h = at('2027-04-20', 'holidays');
    expect(h[0].entries[0].title).toBe('Pesach');
    expect(h[0].entries[0].sub).toBe('22-Apr-2027 > 29-Apr-2027');
  });

  it('dates far from today are re-centred: 2025-09-01 and 1850-03-01 list their own readings', () => {
    const s = at('2025-09-01');
    expect(s[0].title).toBe('Week of 6-Sep-2025');
    expect(head(s)).toEqual(['Ki Teitzei | 6-Sep-2025']);
    expect(s[1].entries.map((e) => e.title).slice(0, 3)).toEqual(['Ki Tavo', 'Nitzavim', 'Rosh Hashanah']);
    const old = at('1850-03-01');
    expect(old[0].title).toBe('Week of 2-Mar-1850');
    expect(head(old)).toEqual(['Ki Tissa | 2-Mar-1850']);
  });
});

describe('the date bar', () => {
  it('weekTitle: This week for any day up to the coming Shabbat, else Week of <its Shabbat>', () => {
    expect(weekTitle(today, today)).toBe('This week');
    expect(weekTitle(absFromIso('2026-12-12'), today)).toBe('This week');
    expect(weekTitle(absFromIso('2026-12-13'), today)).toBe('Week of 19-Dec-2026');
    expect(weekTitle(absFromIso('2026-12-05'), today)).toBe('Week of 5-Dec-2026');
  });

  it('weekStep: › and ‹ go to the next and previous Shabbat from the anchor\'s coming Shabbat', () => {
    expect(isoDate(weekStep(today, 1))).toBe('2026-12-19');
    expect(isoDate(weekStep(today, -1))).toBe('2026-12-05');
    const sat = absFromIso('2026-12-19');
    expect(isoDate(weekStep(sat, 1))).toBe('2026-12-26');
    expect(isoDate(weekStep(sat, -1))).toBe('2026-12-12');
    expect(weekStep(weekStep(today, 1), -1)).toBe(absFromIso('2026-12-12'));
  });

  it('anchorLabel: "Wed 9 Dec 2026"', () => {
    expect(anchorLabel(today)).toBe('Wed 9 Dec 2026');
    expect(anchorLabel(absFromIso('2027-04-20'))).toBe('Tue 20 Apr 2027');
  });
});

describe('/readings?date=', () => {
  it('formats the date, keeps the test clock, and leaves an invalid date out', () => {
    expect(readingsUrl({ date: '2027-04-20' })).toBe('/readings?date=2027-04-20');
    expect(readingsUrl({ view: 'book', q: 'Noach', date: '2027-04-20', today: '2026-12-09' })).toBe('/readings?view=book&q=Noach&date=2027-04-20&today=2026-12-09');
    expect(readingsUrl({ date: '2027-02-30' })).toBe('/readings');
    expect(readingsUrl({})).toBe('/readings');
  });

  it('parses a real date and drops anything else (today)', () => {
    expect(readingsParams('?date=2027-04-20')).toEqual({ q: '', date: '2027-04-20' });
    expect(readingsParams('?date=2025-09-01&q=Ki')).toEqual({ q: 'Ki', date: '2025-09-01' });
    for (const bad of ['?date=2027-02-30', '?date=2027-13-01', '?date=20-Dec-2026', '?date=', '?date=99999-01-01', '?date=0001-01-01', '?date=2027-4-20'])
      expect(readingsParams(bad), bad).toEqual({ q: '' });
    expect(isDateParam('2024-02-29')).toBe(true);
    expect(isDateParam('2025-02-29')).toBe(false);
  });

  it('round-trips', () => {
    for (const d of ['2026-12-19', '2027-04-20', '2025-09-01', '1850-03-01'])
      expect(readingsParams(readingsUrl({ date: d }).split('?')[1]).date).toBe(d);
  });
});
