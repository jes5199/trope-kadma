// The mobile reader's calendar readings (src/mobile/week.ts R-CAL-STEPS) on the real catalogue and calendar: today's own
// reading (the front page's and the Readings index's "Today: …"), the index's row that today falls in shown unfolded
// (readingsList.ts R-INDEX-UNFOLD), and the reader's ‹ › bar's step order (reading.ts stepNear, locateStep).
import { describe, expect, it } from 'vitest';
import { parseSedrot } from '../../src/core/catalog/sedrot';
import { absFromIso, isoDate } from '../../src/core/calendar/hebrew';
import type { Locale } from '../../src/core/calendar/parsha';
import { locateStep, stepNear, stepRef, thisWeek } from '../../src/mobile/reading';
import { calendarSteps, onDate, onQuery, shortDate, stepFrom, stepOn, todayStep } from '../../src/mobile/week';
import { calendarSections } from '../../src/mobile/readingsList';
import { encodeReadingId, type CatalogRef } from '../../src/mobile/profile';
import type { CalPart } from '../../src/mobile/calLines';
import { readData } from '../helpers/data';

const catalog = parseSedrot(readData('encodings/sedrot.xml'));
const d = absFromIso;
/** today's own reading: "name | the option it opens", or "none" */
function today(iso: string, locale: Locale = 'diaspora'): string {
  const s = todayStep(d(iso), locale);
  if (!s) return 'none';
  const ref = stepRef(s, catalog, locale);
  return `${s.name} | ${ref ? catalog.find((r) => r.name === ref.reading)!.options[ref.optionIdx].name : 'no ref'}`;
}
/** n calendar readings on from (dir +1) or back from (dir -1) a date's morning reading, by the bar's own steps: "iso
 *  name". `dates`: the dates' own (morning) steps only, the haftarah and Mincha steps (R-CAL-DAY-PARTS) left out. */
function walk(iso: string, dir: 1 | -1, n: number, locale: Locale = 'diaspora', dates = false): string[] {
  const out: string[] = [];
  let at: { abs: number; part: CalPart } = { abs: d(iso), part: 'torah' };
  for (let guard = 0; out.length < n && guard < 10 * n; guard++) {
    const s = stepNear(at, dir, catalog, locale);
    if (!s) break;
    if (!dates || s.step.part === 'torah') out.push(`${isoDate(s.step.abs)} ${s.step.name}`);
    at = s.step;
  }
  return out;
}

describe('today\'s own reading ("Today: …", R-CAL-STEPS)', () => {
  it('positive control: the catalogue is loaded and a Chanukah weekday has a reading', () => {
    expect(catalog.length).toBeGreaterThan(90);
    expect(stepOn(d('2026-12-09'), 'diaspora')).not.toBeNull();
  });

  it('Wed 9-Dec-2026: Chanukah Day 5, on its own weekday line (both locales)', () => {
    expect(today('2026-12-09')).toBe('Chanukah Day 5 | Day 5 Weekday - Ashkenazim');
    expect(today('2026-12-09', 'israel')).toBe('Chanukah Day 5 | Day 5 Weekday - Ashkenazim');
  });

  it('Rosh Chodesh: inside Chanukah the Chanukah row\'s day (its whole reading); alone, the Rosh Chodesh row', () => {
    expect(today('2026-12-10')).toBe('Chanukah Day 6 (Rosh Chodesh) | Day 6 Weekday - Rosh Chodesh');
    expect(today('2026-12-11')).toBe('Chanukah Day 7 (Rosh Chodesh) | Day 7 Weekday - Rosh Chodesh');
    expect(today('2026-11-10')).toBe('Rosh Chodesh Kislev Day 1 | Rosh Chodesh');
    expect(today('2026-11-11')).toBe('Rosh Chodesh Kislev Day 2 | Rosh Chodesh');
    expect(today('2027-04-08')).toBe('Rosh Chodesh Nisan | Rosh Chodesh');
  });

  it('an ordinary Tuesday or Wednesday has none (the button is absent); a Monday or Thursday its parasha\'s Weekday line', () => {
    expect(today('2026-12-15')).toBe('none'); // a Tuesday
    expect(today('2026-12-16')).toBe('none');
    expect(today('2026-12-15', 'israel')).toBe('none');
    // week.ts R-CAL-WEEKDAY (tests/unit/mobile-cal-steps.test.ts)
    expect(today('2026-12-14')).toBe('Vayigash Weekday | Weekday');
  });

  it('on Shabbat there is none: this week\'s reading is today\'s (one button)', () => {
    expect(today('2026-12-12')).toBe('none'); // Shabbat Mikeitz, Chanukah Day 8
    expect(today('2026-12-05')).toBe('none'); // Shabbat Vayeishev, Chanukah Day 1
    expect(today('2026-09-12')).toBe('none'); // Rosh Hashanah on Shabbat
  });

  it('fast days, Purim, Yom Kippur, Yom Tov', () => {
    expect(today('2026-12-20')).toBe('Fast of Tevet | Public Fast Day');
    expect(today('2026-09-14')).toBe('Fast of Gedalia | Public Fast Day');
    expect(today('2027-03-22')).toBe('Fast of Esther | Public Fast Day');
    expect(today('2027-03-23')).toBe('Purim | Purim');
    expect(today('2026-09-21')).toBe('Yom Kippur | Shacharit-Holiday Melody');
    expect(today('2026-09-13')).toBe('Rosh Hashanah Day 2 | Rosh Hashanah Day 2-Holiday Melody');
    expect(today('2027-04-22')).toBe('Pesach Day 1 | Diaspora - Day 1 (Weekday)');
  });

  it('Diaspora and Israel differ: Chol HaMoed, and Pesach Day 8 (abroad only)', () => {
    expect(today('2027-04-25')).toBe('Pesach Day 4 (Chol HaMoed) | Diaspora - Intermed. Day 2 (on Sunday)');
    expect(today('2027-04-25', 'israel')).toBe('Pesach Day 4 (Chol HaMoed) | Israel - Intermed. Day 3 (on Sunday)');
    expect(today('2027-04-23')).toBe('Pesach Day 2 | Diaspora - Day 2');
    expect(today('2027-04-23', 'israel')).toBe('Pesach Day 2 (Chol HaMoed) | Israel - Intermed. Day 1');
    expect(today('2027-04-29')).toBe('Pesach Day 8 | Diaspora - Day 8 (Weekday)');
    expect(today('2027-04-29', 'israel')).toBe('Acharei Weekday | Weekday'); // a Thursday after Pesach (R-CAL-WEEKDAY)
  });

  it('the front page\'s address for it: READ_HOME?on=<date>, read back', () => {
    expect(onQuery(d('2026-12-09'))).toBe('on=2026-12-09');
    expect(onDate('?on=2026-12-09')).toBe(d('2026-12-09'));
    expect(onDate('?on=9-Dec')).toBeNull();
    expect(onDate('')).toBeNull();
  });
});

describe('the Readings index: "Today: …" in This week, and the row today falls in unfolded (R-INDEX-UNFOLD)', () => {
  it('9-Dec-2026: This week leads with "Today: Chanukah Day 5", then Mikeitz; Today opens that day\'s line', () => {
    const cal = calendarSections(catalog, d('2026-12-09'), 'diaspora', 'all');
    expect(cal[0].title).toBe('This week');
    expect(cal[0].entries.map((e) => [e.title, e.sub])).toEqual([['Today: Chanukah Day 5', '9-Dec-2026'], ['Mikeitz', '12-Dec-2026']]);
    const t = cal[0].entries[0];
    expect(t.option.name).toBe('Day 5 Weekday - Ashkenazim');
    expect(t.abs).toBe(d('2026-12-09'));
    expect(t.alts ?? []).toEqual([]);
    expect(cal[0].entries[1].abs).toBe(d('2026-12-12'));
  });

  it('an ordinary weekday and a Shabbat: This week alone', () => {
    for (const iso of ['2026-12-15', '2026-12-12', '2026-12-19']) {
      const cal = calendarSections(catalog, d(iso), 'diaspora', 'all');
      expect(cal[0].title).toBe('This week');
      expect(cal[0].entries.map((e) => e.title).filter((x) => x.startsWith('Today'))).toEqual([]);
    }
  });

  it('9-Dec-2026: the Chanukah row is unfolded, today\'s line (Day 5) marked; no other row is', () => {
    const cal = calendarSections(catalog, d('2026-12-09'), 'diaspora', 'all');
    const rows = cal.slice(1).flatMap((s) => s.entries);
    const chanukah = rows.find((e) => e.title === 'Chanukah')!;
    expect(chanukah.open).toBe(true);
    expect(chanukah.alts!.length).toBe(13);
    const marked = [chanukah, ...chanukah.alts!].filter((e) => e.today);
    // every variant of today's line is marked (R-CAL-VARIANT parity): Ashkenazim and Sephardim alike
    expect(marked.map((e) => e.title)).toEqual(['Day 5 Weekday - Ashkenazim', 'Day 5 Weekday - Sephardim']);
    expect(marked.map((e) => e.abs)).toEqual([d('2026-12-09'), d('2026-12-09')]);
    expect(rows.filter((e) => e.open).map((e) => e.title)).toEqual(['Chanukah']);
    expect(rows.flatMap((e) => [e, ...(e.alts ?? [])]).filter((e) => e.today)).toHaveLength(2);
  });

  it('Chol HaMoed Pesach (25-Apr-2027): the Pesach row unfolded on its day; outside a row, nothing unfolds', () => {
    const cal = calendarSections(catalog, d('2027-04-25'), 'diaspora', 'all');
    const rows = cal.flatMap((s) => s.entries);
    const pesach = rows.find((e) => e.title === 'Pesach' && e.open)!;
    expect([pesach, ...pesach.alts!].filter((e) => e.today).map((e) => e.title)).toEqual(['Diaspora - Intermed. Day 2 (on Sunday)']);
    expect(calendarSections(catalog, d('2026-12-15'), 'diaspora', 'all').flatMap((s) => s.entries).filter((e) => e.open)).toEqual([]);
  });

  it('the Holidays filter unfolds the row too', () => {
    const rows = calendarSections(catalog, d('2026-12-09'), 'diaspora', 'holidays').flatMap((s) => s.entries);
    expect(rows.find((e) => e.title === 'Chanukah')?.open).toBe(true);
  });
});

describe('the reader\'s ‹ › bar: the step order (R-CAL-STEPS)', () => {
  it('on from Chanukah Day 5: Day 6 and 7 (Rosh Chodesh), Shabbat Mikeitz, Monday and Thursday, Shabbat Vayigash, the Fast of Tevet, …', () => {
    expect(walk('2026-12-09', 1, 9, 'diaspora', true)).toEqual([
      '2026-12-10 Chanukah Day 6 (Rosh Chodesh)', '2026-12-11 Chanukah Day 7 (Rosh Chodesh)', '2026-12-12 Shabbat Mikeitz',
      '2026-12-14 Vayigash Weekday', '2026-12-17 Vayigash Weekday', // R-CAL-WEEKDAY
      '2026-12-19 Shabbat Vayigash', '2026-12-20 Fast of Tevet', '2026-12-21 Vaychi Weekday', '2026-12-24 Vaychi Weekday',
    ]);
    // every step (R-CAL-DAY-PARTS): a Shabbat's haftarah and Mincha after its morning reading, a fast's Mincha haftarah
    expect(walk('2026-12-09', 1, 10)).toEqual([
      '2026-12-10 Chanukah Day 6 (Rosh Chodesh)', '2026-12-11 Chanukah Day 7 (Rosh Chodesh)', '2026-12-12 Shabbat Mikeitz',
      '2026-12-12 Shabbat Mikeitz Haftarah', '2026-12-12 Shabbat Mikeitz Mincha', '2026-12-14 Vayigash Weekday', '2026-12-17 Vayigash Weekday',
      '2026-12-19 Shabbat Vayigash', '2026-12-19 Shabbat Vayigash Haftarah', '2026-12-19 Shabbat Vayigash Mincha',
    ]);
  });

  it('back from Chanukah Day 5: Day 4, 3, 2, then Shabbat Vayeishev (Chanukah Day 1), its week\'s Thursday and Monday, the Shabbat before', () => {
    expect(walk('2026-12-09', -1, 7, 'diaspora', true)).toEqual([
      '2026-12-08 Chanukah Day 4', '2026-12-07 Chanukah Day 3', '2026-12-06 Chanukah Day 2', '2026-12-05 Shabbat Vayeishev',
      '2026-12-03 Vayeishev Weekday', '2026-11-30 Vayeishev Weekday', '2026-11-28 Shabbat Vayishlach',
    ]);
  });

  it('Shabbat Mikeitz opens with the Chanukah Day 8 Maftir, the same reading as this week\'s', () => {
    const s = stepOn(d('2026-12-12'), 'diaspora')!;
    expect(encodeReadingId(stepRef(s, catalog, 'diaspora')!)).toBe(encodeReadingId(thisWeek(catalog, d('2026-12-09'), 'diaspora')!));
  });

  it('across the Hebrew year: Nitzavim+Vayeilech, Rosh Hashanah (Day 1 on Shabbat), the Fast of Gedalia, Yom Kippur, Sukkot', () => {
    // the Mondays and Thursdays (R-CAL-WEEKDAY): before Rosh Hashanah on Shabbat, Ha'azinu's; before Sukkot, V'zot Hab'rachah's
    expect(walk('2026-09-05', 1, 11, 'diaspora', true)).toEqual([
      "2026-09-07 Ha'azinu Weekday", "2026-09-10 Ha'azinu Weekday", '2026-09-12 Rosh Hashanah Day 1', '2026-09-13 Rosh Hashanah Day 2',
      '2026-09-14 Fast of Gedalia', "2026-09-17 Ha'azinu Weekday", "2026-09-19 Shabbat Ha'azinu", '2026-09-21 Yom Kippur',
      "2026-09-24 V'zot Hab'rachah Weekday", '2026-09-26 Sukkot Day 1', '2026-09-27 Sukkot Day 2',
    ]);
  });

  it('each step is undone by the step back (the order is one sequence both ways)', () => {
    // over Sukkot and Purim: the Monday and Thursday steps (R-CAL-WEEKDAY) and the megillot's (calLines.ts R-CAL-MEGILLAH)
    for (const [from, n] of [['2026-08-01', 120], ['2027-02-27', 40]] as const) {
      const steps: Array<{ abs: number; part: CalPart; name: string }> = [];
      let at: { abs: number; part: CalPart } = { abs: d(from), part: 'torah' };
      for (let i = 0; i < n; i++) { const s = stepNear(at, 1, catalog, 'diaspora')!; steps.push(s.step); at = s.step; }
      const back: string[] = [];
      for (let i = 0; i < n - 1; i++) { const s = stepNear(at, -1, catalog, 'diaspora')!; back.push(`${isoDate(s.step.abs)} ${s.step.name}`); at = s.step; }
      expect(back.reverse()).toEqual(steps.slice(0, n - 1).map((s) => `${isoDate(s.abs)} ${s.name}`));
      expect(steps.some((s) => s.part === 'megillah')).toBe(true);
    }
  });

  it('calendarSteps lists the same order (one reading per date, Shabbat to Shabbat with the holiday days between)', () => {
    const steps = calendarSteps(d('2026-12-05'), d('2026-12-20'), 'diaspora').map((s) => `${isoDate(s.abs)} ${s.name}`);
    expect(steps).toEqual(['2026-12-05 Shabbat Vayeishev', ...walk('2026-12-05', 1, 11, 'diaspora', true)]);
    expect(stepFrom(d('2026-12-15'), -1, 'diaspora')?.name).toBe('Vayigash Weekday'); // Mon 14-Dec (R-CAL-WEEKDAY)
    expect(stepFrom(d('2026-12-14'), -1, 'diaspora')?.name).toBe('Shabbat Mikeitz');
    expect(stepFrom(d('2026-12-15'), 1, 'diaspora')?.name).toBe('Vayigash Weekday'); // Thu 17-Dec (R-CAL-WEEKDAY)
  });

  it('Diaspora and Israel step differently through Pesach 2027', () => {
    expect(walk('2027-04-27', 1, 3, 'diaspora', true)).toEqual(['2027-04-28 Pesach Day 7', '2027-04-29 Pesach Day 8', '2027-05-01 Shabbat Acharei']);
    // Thu 29-Apr is Pesach Day 8 abroad; in Israel a weekday after Pesach, Acharei's Weekday line (R-CAL-WEEKDAY)
    expect(walk('2027-04-27', 1, 3, 'israel', true)).toEqual(['2027-04-28 Pesach Day 7', '2027-04-29 Acharei Weekday', '2027-05-01 Shabbat Acharei']);
  });

  it('the bar\'s date: "Wed 9 Dec", the year only when not this year', () => {
    expect(shortDate(d('2026-12-09'), d('2026-12-09'))).toBe('Wed 9 Dec');
    expect(shortDate(d('2027-01-02'), d('2026-12-09'))).toBe('Sat 2 Jan 2027');
  });
});

describe('where a reading stands in the calendar (locateStep: the bar, or none)', () => {
  const t = d('2026-12-09');
  const ref = (iso: string) => stepRef(stepOn(d(iso), 'diaspora')!, catalog, 'diaspora')!;
  const at = (r: CatalogRef | Parameters<typeof locateStep>[0], hint: number | null = null) => {
    const s = locateStep(r, catalog, 'diaspora', t, hint);
    return s ? `${isoDate(s.abs)} ${s.name}` : 'none';
  };

  it('a calendar reading is found at its date; a recurring one at its date nearest today', () => {
    expect(at(ref('2026-12-09'))).toBe('2026-12-09 Chanukah Day 5');
    expect(at(ref('2026-12-12'))).toBe('2026-12-12 Shabbat Mikeitz');
    expect(at(ref('2026-12-19'))).toBe('2026-12-19 Shabbat Vayigash');
    expect(at(ref('2026-11-10'))).toBe('2026-11-11 Rosh Chodesh Kislev Day 2');
  });

  it('the date the bar stepped to wins (the history entry\'s), when it opens that reading', () => {
    expect(at(ref('2026-11-10'), d('2026-11-10'))).toBe('2026-11-10 Rosh Chodesh Kislev Day 1');
    expect(at(ref('2026-12-19'), d('2026-12-09'))).toBe('2026-12-19 Shabbat Vayigash'); // a hint that does not open it
  });

  it('a reading opened from no calendar place has no bar: a custom range, a haftarah no date reads', () => {
    expect(at({ kind: 'range', code: 'GEN', from: { ch: 1, v: 1 }, to: { ch: 2, v: 3 } })).toBe('none');
    const chanukah = catalog.find((r) => r.name === 'Chanukah')!;
    // a Sephardim line is another version of its date's reading (calLines.ts R-CAL-VARIANT): it has the bar now
    const seph = chanukah.options.findIndex((o) => o.name === 'Day 5 Weekday - Sephardim');
    expect(seph).toBeGreaterThan(0);
    expect(at({ kind: 'catalog', reading: 'Chanukah', optionIdx: seph })).toBe('2026-12-09 Chanukah Day 5');
    // the Chanukah row's own haftarah ("Shabbat Chanukah"): Chanukah's Shabbatot are their parasha's steps, so no date
    // reads it from the Chanukah row (R-CAL-DAY-PARTS)
    const haft = chanukah.options.findIndex((o) => o.type === 'Haftarah');
    expect(at({ kind: 'catalog', reading: 'Chanukah', optionIdx: haft })).toBe('none');
  });
});
