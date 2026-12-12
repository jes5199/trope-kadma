// R-RANGE-END-FIRST-DAY (tt-well): the picker lists no row whose first day is the range's last day ('to'); 'from' is
// inclusive, and a row ENDING on 'to' is listed. Every list end the shots show (a scan of 513 Select-reading dialog
// shots for a left-list scrollbar at its top or bottom, plus the m7 r8 whole-list strips) is pinned here.
import { describe, expect, it } from 'vitest';
import { pickerRows, type PickerFilter } from '../../src/core/calendar/picker';
import { absFromIso } from '../../src/core/calendar/hebrew';
import type { Locale } from '../../src/core/calendar/parsha';

const rows = (from: string, to: string, filter: PickerFilter = 'all', locale: Locale = 'diaspora') =>
  pickerRows(absFromIso(from), absFromIso(to), locale, filter).map((r) => `${r.label} ${r.dates}`);

describe("R-RANGE-END-FIRST-DAY: the 'to' day starts no row", () => {
  it('b66 3, b90 3, b82 4, b86 1 (12-Sept-2026..21-Oct-2028, All): ends at Rosh Chodesh Heshvan, no Noach 21-Oct-2028', () => {
    for (const locale of ['diaspora', 'israel'] as const) {
      expect(rows('2026-09-12', '2028-10-21', 'all', locale).slice(-2))
        .toEqual(["B'reisheet 14-Oct-2028", 'Rosh Chodesh Heshvan 20-Oct-2028/21-Oct-2028']);
    }
  });
  it('b65 6c (same range, Holidays only): ends at Rosh Chodesh Heshvan', () => {
    expect(rows('2026-09-12', '2028-10-21', 'holidays').slice(-2))
      .toEqual(['Simchat Torah 13-Oct-2028', 'Rosh Chodesh Heshvan 20-Oct-2028/21-Oct-2028']);
  });
  it('m7 r8 strip 16-Sept-2023..25-Oct-2025: a plain Shabbat on the last day (Noach 25-Oct-2025) is not listed', () => {
    expect(rows('2023-09-16', '2025-10-25').slice(-2))
      .toEqual(["B'reisheet 18-Oct-2025", 'Rosh Chodesh Heshvan 22-Oct-2025/23-Oct-2025']);
  });
  it("m7 r8 strips 23-Nov-2024..2-Jan-2027 (Diaspora and Israel): Sh'mot 2-Jan-2027 is not listed", () => {
    for (const locale of ['diaspora', 'israel'] as const) {
      expect(rows('2024-11-23', '2027-01-02', 'all', locale).slice(-3))
        .toEqual(['Vayigash 19-Dec-2026', 'Fast of Tevet 20-Dec-2026', 'Vaychi 26-Dec-2026']);
    }
  });
  it('b21 holidays-bottom (21-Aug-2028..30-Sept-2030, Holidays only): a holiday on the last day (Fast of Gedalia) is not listed', () => {
    expect(rows('2028-08-21', '2030-09-30', 'holidays').slice(-2))
      .toEqual(['Rosh Chodesh Elul 29-Aug-2030/30-Aug-2030', 'Rosh Hashanah 28-Sep-2030/29-Sep-2030']);
  });
  it('qa15 bottom (6-Sept-2021..16-Oct-2023): a row ENDING on the last day is listed', () => {
    expect(rows('2021-09-06', '2023-10-16').slice(-2))
      .toEqual(["B'reisheet 14-Oct-2023", 'Rosh Chodesh Heshvan 15-Oct-2023/16-Oct-2023']);
  });
});

describe("the 'from' day is inclusive (controls)", () => {
  it("qa11 / qa13 tops (27-Aug-2022..5-Oct-2024, Diaspora and Israel): R'eh and Rosh Chodesh Elul on the first day", () => {
    for (const locale of ['diaspora', 'israel'] as const) {
      expect(rows('2022-08-27', '2024-10-05', 'all', locale).slice(0, 3))
        .toEqual(["R'eh 27-Aug-2022", 'Rosh Chodesh Elul 27-Aug-2022/28-Aug-2022', 'Shoftim 3-Sep-2022']);
    }
  });
  it('b22 / b60 tops (21-Mar-2026..29-Apr-2028): Vayikra on the first day', () => {
    expect(rows('2026-03-21', '2028-04-29').slice(0, 2)).toEqual(['Vayikra 21-Mar-2026', 'Tzav 28-Mar-2026']);
  });
  it('m7 r8 strips: Rosh Hashanah 16-Sep-2023 and Chayei Sarah 23-Nov-2024 open their lists', () => {
    expect(rows('2023-09-16', '2025-10-25')[0]).toBe('Rosh Hashanah 16-Sep-2023/17-Sep-2023');
    expect(rows('2024-11-23', '2027-01-02')[0]).toBe('Chayei Sarah 23-Nov-2024');
  });
});
