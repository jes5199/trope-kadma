/**
 * Reference QA16 (2026-12-11: tt-handoff/shots/qa16/README.txt, SHA256SUMS verified; the shots read). TT6 6.0.422 under Wine,
 * All Readings, Annual. Picker only, no audio. Settles tt-9ar1 and tt-zybq.
 *
 * Items 1-4: the clock shifted to the given date, fresh launch, the left list scrolled to its end (qa16-1-c-bottom,
 * qa16-2-c-bottom, qa16-3-c-bottom, qa16-4-c-bottom; item 4 also qa16-4-a-opened, qa16-4-b-after-plus-year).
 *  1  6-Dec-2026, Diaspora        16-Nov-2025..26-Dec-2027  ends Vayeishev 25-Dec-2027; NO Chanukah 25-Dec-2027 > 1-Jan-2028
 *  2  27-Sep-2026, Diaspora       7-Sep-2025..17-Oct-2027   ends V'zot Hab'rachah, Sukkot 16-Oct-2027 > 21-Oct-2027
 *  3  3-Apr-2026, Israel          14-Mar-2025..23-Apr-2027  ends M'tzora 17-Apr-2027, Pesach 22-Apr-2027 > 28-Apr-2027
 *  4  7-Nov-2026, Diaspora, +year 7-Nov-2026..16-Dec-2028   ends Vayeishev 9-Dec-2028, Chanukah 13-Dec-2028 > 20-Dec-2028
 *     (as opened 18-Oct-2025..27-Nov-2027 on Chayei Sarah 7-Nov-2026; after the press Chayei Sarah 27-Nov-2027 selected)
 * R-RANGE-END-OVERHANG (picker.ts pickerRows): a row running past 'to' is listed iff its last day is at most 'to'+5, in
 * All readings and Holidays only alike (QA16 1: +6 not listed; 2: +4, 3: +5, 4: +4 listed). The old code wanted every
 * day in the range for All readings (red on 2, 3, 4) and only the first day for Holidays only.
 *
 * Item 5 (real clock, "− year" once, 20-Nov-2024..30-Dec-2026, Diaspora), Mattot+Masei 26-Jul-2025: Torah "Shabbat Rosh
 * Chodesh", "Shabbat afternoon (D'varim)", "Weekday"; four haftarah lines, none with a "Haftarah: " prefix
 * (qa16-5-mattot-masei-2025).
 * R-HAFTARAH-WORD (picker.ts haftarahLabel): no prefix when the name contains the word "Haftarah" anywhere. The old rule
 * (prefix unless the name STARTS with "Haftarah") prefixed the three Mattot+Masei lines and K'doshim's fourth line.
 *
 * Item 6: no Demo row found (Holidays only paged whole, Megillot, Tehillim): no shot. Side note: the Holidays only list
 * of 21-Nov-2025..31-Dec-2027 lists "Chanukah 25-Dec-2027 > 1-Jan-2028" (qa16-6-holidays-p7) and ends Rosh Chodesh Tevet.
 */
import { describe, expect, it } from 'vitest';
import { parseSedrot, type SedrotReading } from '../../src/core/catalog/sedrot';
import { absFromIso } from '../../src/core/calendar/hebrew';
import type { Locale } from '../../src/core/calendar/parsha';
import {
  initialRow, pickerRange, pickerRows, rangeAround, rangeLabel, rowOptions, stepYear, type PickerFilter, type PickerRow,
} from '../../src/core/calendar/picker';
import { readData } from '../helpers/data';

const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const byName = new Map<string, SedrotReading>(sedrot.map((r) => [r.name, r]));
const show = (r: PickerRow | undefined) => (r ? `${r.label} ${r.dates}` : '-');
const rangeText = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const list = (r: { from: number; to: number }, locale: Locale, filter: PickerFilter = 'all') =>
  pickerRows(r.from, r.to, locale, filter).map(show);

describe('QA16 items 1-4: the list end (R-RANGE-END-OVERHANG)', () => {
  it("1: clock 6-Dec-2026, Diaspora: 16-Nov.-2025..26-Dec.-2027 ends Vayeishev 25-Dec-2027, no Chanukah (last day 'to'+6)", () => {
    const r = pickerRange(absFromIso('2026-12-06'), 0, 'diaspora');
    expect(rangeText(r)).toBe('16-Nov.-2025..26-Dec.-2027');
    const rows = list(r, 'diaspora');
    expect(rows.slice(-2)).toEqual(['Vayishlach 18-Dec-2027', 'Vayeishev 25-Dec-2027']);
    expect(rows).not.toContain('Chanukah 25-Dec-2027 > 1-Jan-2028');
  });
  it("2: clock 27-Sep-2026, Diaspora: 7-Sept.-2025..17-Oct.-2027 ends V'zot Hab'rachah, Sukkot 16-Oct-2027 > 21-Oct-2027 ('to'+4)", () => {
    const r = pickerRange(absFromIso('2026-09-27'), 0, 'diaspora');
    expect(rangeText(r)).toBe('7-Sept.-2025..17-Oct.-2027');
    expect(list(r, 'diaspora').slice(-4)).toEqual([
      "Ha'azinu 9-Oct-2027", 'Yom Kippur 11-Oct-2027', "V'zot Hab'rachah Mon,Thu+Shab from 14-Oct-2027", 'Sukkot 16-Oct-2027 > 21-Oct-2027']);
  });
  it("3: clock 3-Apr-2026, Israel: 14-Mar.-2025..23-Apr.-2027 ends M'tzora 17-Apr-2027, Pesach 22-Apr-2027 > 28-Apr-2027 ('to'+5)", () => {
    const r = pickerRange(absFromIso('2026-04-03'), 0, 'israel');
    expect(rangeText(r)).toBe('14-Mar.-2025..23-Apr.-2027');
    expect(list(r, 'israel').slice(-3)).toEqual(['Tazria 10-Apr-2027', "M'tzora 17-Apr-2027", 'Pesach 22-Apr-2027 > 28-Apr-2027']);
  });
  it('4: clock 7-Nov-2026, Diaspora: opens 18-Oct.-2025..27-Nov.-2027 on Chayei Sarah 7-Nov-2026; +year: 7-Nov.-2026..16-Dec.-2028 on Chayei Sarah 27-Nov-2027', () => {
    const clock = absFromIso('2026-11-07');
    const r0 = rangeAround(clock), rows0 = pickerRows(r0.from, r0.to, 'diaspora', 'all');
    expect(rangeText(r0)).toBe('18-Oct.-2025..27-Nov.-2027');
    const open = rows0[initialRow(rows0, clock)];
    expect(show(open)).toBe('Chayei Sarah 7-Nov-2026');
    const s = stepYear(clock, open, 1, 'diaspora');
    const r1 = rangeAround(s.centre), rows1 = pickerRows(r1.from, r1.to, 'diaspora', 'all');
    expect(rangeText(r1)).toBe('7-Nov.-2026..16-Dec.-2028');
    expect(rangeText(pickerRange(clock, 1, 'diaspora'))).toBe('7-Nov.-2026..16-Dec.-2028');
    expect(show(rows1[initialRow(rows1, s.select)])).toBe('Chayei Sarah 27-Nov-2027');
  });
  it("4: the +year list ends Vayeishev 9-Dec-2028, Chanukah 13-Dec-2028 > 20-Dec-2028 ('to'+4)", () => {
    const r = pickerRange(absFromIso('2026-11-07'), 1, 'diaspora');
    expect(list(r, 'diaspora').slice(-3)).toEqual(['Vayishlach 2-Dec-2028', 'Vayeishev 9-Dec-2028', 'Chanukah 13-Dec-2028 > 20-Dec-2028']);
  });
});

describe('R-RANGE-END-OVERHANG: the earlier list ends, both filters', () => {
  it("b21 all-bottom (All, 17-Nov-2025..27-Dec-2027): ends Chanukah 25-Dec-2027 > 1-Jan-2028 ('to'+5)", () => {
    expect(list({ from: absFromIso('2025-11-17'), to: absFromIso('2027-12-27') }, 'diaspora').slice(-2))
      .toEqual(['Vayeishev 25-Dec-2027', 'Chanukah 25-Dec-2027 > 1-Jan-2028']);
  });
  it("m7 r8 (All, 12-Nov-2028..22-Dec-2030, Diaspora and Israel): no Chanukah 21-Dec-2030 > 28-Dec ('to'+6)", () => {
    for (const loc of ['diaspora', 'israel'] as const) {
      const rows = list({ from: absFromIso('2028-11-12'), to: absFromIso('2030-12-22') }, loc);
      expect(rows.at(-1)).toBe('Vayeishev 21-Dec-2030');
      expect(rows.some((x) => x.startsWith('Chanukah 21-Dec-2030'))).toBe(false);
    }
  });
  it("b60 (Holidays only, Israel, 18-Nov-2025..28-Dec-2027): ends Chanukah 25-Dec-2027 > 1-Jan-2028 ('to'+4)", () => {
    expect(list({ from: absFromIso('2025-11-18'), to: absFromIso('2027-12-28') }, 'israel', 'holidays').at(-1))
      .toBe('Chanukah 25-Dec-2027 > 1-Jan-2028');
  });
  it("QA16 side note (Holidays only, 21-Nov-2025..31-Dec-2027): Chanukah 25-Dec-2027 > 1-Jan-2028 ('to'+1), then Rosh Chodesh Tevet", () => {
    expect(list({ from: absFromIso('2025-11-21'), to: absFromIso('2027-12-31') }, 'diaspora', 'holidays').slice(-2))
      .toEqual(['Chanukah 25-Dec-2027 > 1-Jan-2028', 'Rosh Chodesh Tevet 30-Dec-2027/31-Dec-2027']);
  });
  it("the rule is the same in Holidays only (rule, not observed): QA16 1's range lists no Chanukah 25-Dec-2027 ('to'+6) there either", () => {
    const rows = list(pickerRange(absFromIso('2026-12-06'), 0, 'diaspora'), 'diaspora', 'holidays');
    expect(rows.at(-1)).toBe('Rosh Chodesh Kislev 30-Nov-2027/1-Dec-2027');
  });
});

describe('QA16 item 5: Mattot+Masei 26-Jul-2025 (R-HAFTARAH-WORD)', () => {
  const r = pickerRange(absFromIso('2026-12-11'), -1, 'diaspora');
  const row = pickerRows(r.from, r.to, 'diaspora', 'all').find((x) => show(x) === 'Mattot+Masei 26-Jul-2025');
  it('the range 20-Nov.-2024..30-Dec.-2026 lists the row', () => {
    expect(rangeText(r)).toBe('20-Nov.-2024..30-Dec.-2026');
    expect(row).toBeDefined();
  });
  it('Torah "Shabbat Rosh Chodesh", "Shabbat afternoon (D\'varim)", "Weekday"; the four haftarah lines with no "Haftarah: " prefix', () => {
    const groups = rowOptions(row!, byName.get(row!.reading)!, 'diaspora').groups.map((g) => [g.title, g.items.map((i) => i.label)]);
    expect(groups).toEqual([
      ['Torah readings (Mattot+Masei)', ['Shabbat Rosh Chodesh', "Shabbat afternoon (D'varim)", 'Weekday']],
      ['Haftarah readings (Mattot+Masei)', [
        'Mattot+Haftarah with first + last Rosh Chodesh verses - Ashkenazim',
        // The shot cuts this one at the list's right edge after "Sephardi".
        'Mattot+Masei Haftarah with first + last Rosh Chodesh verses - Sephardim',
        'Mattot+Masei Haftarah with first + last Rosh Chodesh verses - Chabad',
        'Haftarah Shabbat Rosh Chodesh (some congregations)',
      ]],
    ]);
  });
});

describe("R-HAFTARAH-WORD: K'doshim's fourth line (b70, b80, b91)", () => {
  it('"Ashkenazim (when Special Haftarah read for Acharei: AMO9:7-15)" has no prefix; the lines above keep it', () => {
    const a = absFromIso('2024-05-11');
    const row = pickerRows(a - 7, a + 7, 'diaspora', 'all').find((x) => x.reading === "K'doshim" && x.abs === a)!;
    const haft = rowOptions(row, byName.get("K'doshim")!, 'diaspora').groups.find((g) => g.title.startsWith('Haftarah'))!.items.map((i) => i.label);
    expect(haft).toContain('Ashkenazim (when Special Haftarah read for Acharei: AMO9:7-15)');
    expect(haft.filter((l) => l !== 'Ashkenazim (when Special Haftarah read for Acharei: AMO9:7-15)').every((l) => l.startsWith('Haftarah: '))).toBe(true);
  });
});
