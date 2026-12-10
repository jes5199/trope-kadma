// The mobile reader's "this week's reading" (src/mobile/week.ts R-WEEK-COMING-SHABBAT): the coming Shabbat's reading,
// on the real catalogue and calendar. The classic picker's own preselection (picker.ts initialRow) is not this rule and
// is pinned unchanged in m7-picker.test.ts.
import { describe, expect, it } from 'vitest';
import { parseSedrot } from '../../src/core/catalog/sedrot';
import { absFromIso } from '../../src/core/calendar/hebrew';
import { initialRow, pickerRows, rangeAround } from '../../src/core/calendar/picker';
import type { Locale } from '../../src/core/calendar/parsha';
import { thisWeek } from '../../src/mobile/reading';
import { comingShabbat, thisWeekRow, weekItem } from '../../src/mobile/week';
import { calendarSections } from '../../src/mobile/readingsList';
import { encodeReadingId } from '../../src/mobile/profile';
import { readData } from '../helpers/data';

const catalog = parseSedrot(readData('encodings/sedrot.xml'));

/** today → "row label | Shabbat date | line", and the ref thisWeek opens is that line's option. */
function week(iso: string, locale: Locale): string {
  const w = thisWeekRow(absFromIso(iso), locale);
  if (!w) return 'none';
  const reading = catalog.find((r) => r.name === w.row.reading)!;
  const item = weekItem(w, reading, locale);
  const ref = thisWeek(catalog, absFromIso(iso), locale);
  expect(ref?.reading).toBe(reading.name);
  expect(ref?.optionIdx).toBe(item?.optionIdx);
  return `${w.row.label} | ${w.date} | ${item?.label}`;
}

describe("this week's reading is the coming Shabbat's (R-WEEK-COMING-SHABBAT)", () => {
  it('positive control: the catalogue is loaded and the coming Shabbat is computed', () => {
    expect(catalog.length).toBeGreaterThan(90);
    expect(comingShabbat(absFromIso('2026-12-09'))).toBe(absFromIso('2026-12-12'));
    expect(comingShabbat(absFromIso('2026-12-12'))).toBe(absFromIso('2026-12-12'));
    expect(comingShabbat(absFromIso('2026-12-13'))).toBe(absFromIso('2026-12-19'));
  });

  it('Wed 9-Dec-2026, in Chanukah: Mikeitz, Shabbat: Chanukah Day 8 (not last Shabbat\'s Chanukah Day 1)', () => {
    expect(week('2026-12-09', 'diaspora')).toBe('Mikeitz | 12-Dec-2026 | Shabbat: Chanukah Day 8');
    expect(week('2026-12-09', 'israel')).toBe('Mikeitz | 12-Dec-2026 | Shabbat: Chanukah Day 8');
    // the classic dialog still preselects the Chanukah row there (the original's behaviour, unchanged)
    const t = absFromIso('2026-12-09');
    const r = rangeAround(t);
    const rows = pickerRows(r.from, r.to, 'diaspora', 'all');
    expect(rows[initialRow(rows, t)].label).toBe('Chanukah');
  });

  it('READ_HOME on Wed 9-Dec-2026 opens Mikeitz with the Chanukah Day 8 Maftir', () => {
    const ref = thisWeek(catalog, absFromIso('2026-12-09'), 'diaspora')!;
    const reading = catalog.find((r) => r.name === ref.reading);
    expect([ref.reading, ref.maftirIdx !== undefined && reading?.options[ref.maftirIdx].name]).toEqual(['Mikeitz', 'Chanukah Day 8']);
  });

  it('a plain week: Mon 14-Dec-2026 → Vayigash', () => {
    expect(week('2026-12-14', 'diaspora')).toBe('Vayigash | 19-Dec-2026 | Shabbat');
  });

  it('on Shabbat itself, that day\'s reading', () => {
    expect(week('2026-12-12', 'diaspora')).toBe('Mikeitz | 12-Dec-2026 | Shabbat: Chanukah Day 8');
    expect(week('2026-12-05', 'diaspora')).toBe('Vayeishev | 5-Dec-2026 | Shabbat: Chanukah Day 1');
    expect(week('2026-12-04', 'diaspora')).toBe('Vayeishev | 5-Dec-2026 | Shabbat: Chanukah Day 1');
  });

  it('Shabbat Chol HaMoed: the holiday row, on that date\'s option', () => {
    expect(week('2027-04-20', 'diaspora')).toBe('Pesach | 24-Apr-2027 | Diaspora - Intermed. Day 1 (on Shabbat)');
    expect(week('2027-04-20', 'israel')).toBe('Pesach | 24-Apr-2027 | Israel - Intermed. Day 2 (on Shabbat)');
  });

  it('a Yom Tov on Shabbat: Sukkot Day 1 2026, Pesach Day 1 2029', () => {
    expect(week('2026-09-23', 'diaspora')).toBe('Sukkot | 26-Sep-2026 | Diaspora - Shabbat Day 1');
    expect(week('2026-09-23', 'israel')).toBe('Sukkot | 26-Sep-2026 | Israel - Shabbat Day 1');
    expect(week('2029-03-28', 'diaspora')).toBe('Pesach | 31-Mar-2029 | Diaspora - Day 1 (Shabbat)');
  });

  it('Rosh Chodesh on Shabbat: the parasha row (Shabbat Rosh Chodesh), not the Rosh Chodesh row', () => {
    expect(week('2026-04-15', 'diaspora')).toBe("Tazria+M'tzora | 18-Apr-2026 | Shabbat Rosh Chodesh");
  });

  it('Diaspora and Israel differ: 7-Apr-2029 is Pesach Day 8 abroad, Sh\'mini in Israel; the parshiyot then diverge', () => {
    expect(week('2029-04-02', 'diaspora')).toBe('Pesach | 7-Apr-2029 | Diaspora - Day 8 (Shabbat)');
    expect(week('2029-04-02', 'israel')).toBe("Sh'mini | 7-Apr-2029 | Shabbat");
    expect(week('2029-04-09', 'diaspora')).toBe("Sh'mini | 14-Apr-2029 | Shabbat");
    expect(week('2029-04-09', 'israel')).toBe("Tazria+M'tzora | 14-Apr-2029 | Shabbat");
  });

  it("year end: Sh'mini Atzeret on Shabbat 3-Oct-2026, then B'reisheet from Simchat Torah on", () => {
    expect(week('2026-09-30', 'diaspora')).toBe("Sh'mini Atzeret | 3-Oct-2026 | Shabbat - Diaspora");
    expect(week('2026-09-30', 'israel')).toBe("Sh'mini Atzeret | 3-Oct-2026 | Israel (Simchat Torah)");
    expect(week('2026-10-04', 'diaspora')).toBe("B'reisheet | 10-Oct-2026 | Shabbat");
    expect(week('2026-10-04', 'israel')).toBe("B'reisheet | 10-Oct-2026 | Shabbat");
  });

  it('the Readings picker\'s "This week" is the same reading; the dialog\'s current rows follow it', () => {
    const t = absFromIso('2026-12-09');
    const cal = calendarSections(catalog, t, 'diaspora', 'all');
    expect(cal[0].title).toBe('This week');
    // (9-Dec-2026 is Chanukah Day 5: "Today: …" leads This week, the week's reading second)
    expect(cal[0].entries[1].title).toBe('Mikeitz');
    expect(cal[0].entries[1].sub).toBe('12-Dec-2026');
    expect(cal[0].entries[1].id).toBe(encodeReadingId(thisWeek(catalog, t, 'diaspora')!));
    const next = cal.slice(1).flatMap((s) => s.entries).map((e) => e.title);
    expect(next.slice(0, 3)).toEqual(['Chanukah', 'Rosh Chodesh Tevet', 'Vayigash']);
    const c2 = calendarSections(catalog, absFromIso('2027-04-20'), 'diaspora', 'all');
    expect(c2[0].entries[0].title).toBe('Pesach');
    expect(c2[0].entries[0].id).toBe(encodeReadingId(thisWeek(catalog, absFromIso('2027-04-20'), 'diaspora')!));
  });
});
