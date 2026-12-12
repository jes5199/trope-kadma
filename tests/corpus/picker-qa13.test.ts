/**
 * Reference batch qa13 (2026-12-10: tt-handoff/shots/qa13/README.txt, SHA256SUMS verified; the shots read). TT6 6.0.422 under
 * Wine, clock 12/10/2026, All Readings, Annual, a fresh launch per item. Picker only, no audio.
 *
 * 1. Diaspora, "− year" ×3 (27-Aug.-2022..5-Oct.-2024), Vayeilech 1-Oct-2022 (6 Tishrei 5783) clicked (qa13-1-a): Torah
 *    "Shabbat", "Shabbat afternoon - Ashkenazim (Ha'azinu)", "Shabbat afternoon - Sephardim (Ha'azinu)", "Weekday"; four
 *    "Between Rosh Hashanah and Yom Kippur" haftarot, cut off at the list's right edge. "− year" (qa13-1-b):
 *    22-Aug.-2020..1-Oct.-2022, Ha'azinu 18-Sep-2021 selected. We predicted Vayeilech 11-Sep-2021 (the parsha rule,
 *    picker-qa11); the range we predicted. This settles tt-ebpm: R-YEAR-AWE-AFTER-YK covers parsha rows of the Ten Days.
 * 2. Diaspora, "− year" ×4 (6-Sept.-2021..16-Oct.-2023), Shavuot 5-Jun-2022/6-Jun-2022 (Sun/Mon) clicked (qa13-2-a, 2-b
 *    the same scrolled): "Day 1", "Day 2 (Weekday)", "Haftarah Day 1", "Haftarah Day 2", "Megillat Ruth".
 *    R-RKS-SHAVUOT-RUTH on a Sunday Shavuot.
 * 3. In Israel, "− year" ×3 (27-Aug.-2022..5-Oct.-2024). Nothing clicked (qa13-3-pre-top): the Torah list begins "Shabbat
 *    Rosh Hashanah Day 1-Holiday Melody", so the auto-selected row is Rosh Hashanah 16-Sep-2023 as in Diaspora (qa11 0).
 *    Rosh Hashanah 26-Sep-2022/27-Sep-2022 clicked (qa13-3-a): seven Torah and four haftarah lines. "− year" (qa13-3-b):
 *    18-Aug.-2020..27-Sept.-2022, In Israel, Ha'azinu 18-Sep-2021 selected. All as we predicted.
 *
 * The rule (picker.ts stepYear, R-YEAR-AWE-AFTER-YK, as qa13 leaves it): "− year" from any dated row whose first day is in
 * the Ten Days of Repentance (1-10 Tishrei) selects the parsha row on the first Shabbat after the Yom Kippur of the year
 * back when there is one; otherwise what the row's kind selects on its own (a parsha the parsha rule b22, any other row
 * its same-label row). The range keeps its kind's centre.
 */
import { parseSedrot, type SedrotReading } from '../../src/core/catalog/sedrot';
import { absFromIso, absToHebrew, dayOfWeek, TISHREI } from '../../src/core/calendar/hebrew';
import type { Locale } from '../../src/core/calendar/parsha';
import {
  AWE_ROWS, inTenDays, initialRow, pickerRange, pickerRows, rangeAround, rangeLabel, RKS_SHAVUOT_RUTH, rowOptions, stepYear,
  type PickerRow,
} from '../../src/core/calendar/picker';
import { readData } from '../helpers/data';

const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const byName = new Map<string, SedrotReading>(sedrot.map((r) => [r.name, r]));
const CLOCK = absFromIso('2026-12-10');
const show = (r: PickerRow | undefined) => (r ? `${r.label} ${r.dates}` : '-');
const rowAt = (iso: string, label: string, loc: Locale = 'diaspora') => {
  const c = absFromIso(iso);
  const r = pickerRows(c - 400, c + 400, loc, 'all').find((x) => x.label === label && x.abs === c);
  if (!r) throw new Error(`no ${label} row on ${iso}`);
  return r;
};
const range = (from: number, to: number) => `${rangeLabel(from)}..${rangeLabel(to)}`;
/** One "− year" press from `row`: the range and the row the list selects. */
const press = (row: PickerRow, loc: Locale = 'diaspora') => {
  const s = stepYear(CLOCK, row, -1, loc);
  const r = rangeAround(s.centre), rows = pickerRows(r.from, r.to, loc, 'all');
  return `${range(r.from, r.to)} | ${show(rows[initialRow(rows, s.select)])}`;
};
/** A fresh launch on CLOCK, then `n` "− year" presses with nothing clicked: the range and the row selected. */
const launch = (n: number, loc: Locale = 'diaspora') => {
  let centre = CLOCK, select = CLOCK;
  for (let k = 0; ; k++) {
    const r = rangeAround(centre), rows = pickerRows(r.from, r.to, loc, 'all'), row = rows[initialRow(rows, select)];
    if (k === n) return { text: `${range(r.from, r.to)} | ${show(row)}`, row, from: r.from, to: r.to };
    ({ centre, select } = stepYear(centre, row, -1, loc));
  }
};
const groups = (r: PickerRow, loc: Locale = 'diaspora') =>
  rowOptions(r, byName.get(r.reading)!, loc).groups.map((g) => [g.title, g.items.map((i) => i.label)]);
const lines = (r: PickerRow, loc: Locale = 'diaspora') => groups(r, loc).flatMap((g) => g[1] as string[]);
const listed = (from: string, to: string, loc: Locale = 'diaspora') => pickerRows(absFromIso(from), absFromIso(to) + 1, loc, 'all').map(show); // a window through `to` (R-RANGE-END-FIRST-DAY)
const swapped = <T>(has: (r: PickerRow) => boolean, f: () => T): T => {
  const old = AWE_ROWS.has;
  AWE_ROWS.has = has;
  try { return f(); } finally { AWE_ROWS.has = old; }
};
/** R-YEAR-AWE-AFTER-YK as qa11 left it: holiday rows of the Ten Days only (parsha rows kept the parsha rule). */
const AWE_HAS = AWE_ROWS.has;
const holidaysOnly = (r: PickerRow) => r.kind === 'holiday' && AWE_HAS(r);
/** Ha'azinu 18-Sep-2021 as qa13-1-b and qa13-3-b show it (the same in both locales). */
const HAAZINU_2021 = [["Torah readings (Ha'azinu)", ['Shabbat', "Shabbat afternoon (V'zot Hab'brachah)", 'Weekday - Ashkenazim', 'Weekday - Sephardim']],
  ["Haftarah readings (Ha'azinu)", ['Haftarah']]];

describe('qa13 item 1: "− year" from the Ten-Days Vayeilech 1-Oct-2022 (Diaspora): R-YEAR-AWE-AFTER-YK covers parsha rows', () => {
  const v = rowAt('2022-10-01', 'Vayeilech');
  it('positive control: the three-press range 27-Aug.-2022..5-Oct.-2024 lists it, between the Fast of Gedalia and Yom Kippur (qa13-1-a)', () => {
    const l = launch(3);
    expect(range(l.from, l.to)).toBe('27-Aug.-2022..5-Oct.-2024');
    expect(pickerRows(l.from, l.to, 'diaspora', 'all').some((x) => x.key === v.key)).toBe(true);
    expect(listed('2022-08-27', '2022-10-17')).toEqual(["R'eh 27-Aug-2022", 'Rosh Chodesh Elul 27-Aug-2022/28-Aug-2022',
      'Shoftim 3-Sep-2022', 'Ki Teitzei 10-Sep-2022', 'Ki Tavo 17-Sep-2022', 'Nitzavim 24-Sep-2022',
      'Rosh Hashanah 26-Sep-2022/27-Sep-2022', 'Fast of Gedalia 28-Sep-2022', 'Vayeilech 1-Oct-2022', 'Yom Kippur 5-Oct-2022',
      "Ha'azinu 8-Oct-2022", 'Sukkot 10-Oct-2022 > 15-Oct-2022', 'Hoshana Rabbah 16-Oct-2022', "Sh'mini Atzeret 17-Oct-2022"]);
    expect(v.kind).toBe('parsha');
    expect(absToHebrew(v.abs!)).toMatchObject({ m: TISHREI, d: 6 });
    expect(inTenDays(v.abs!)).toBe(true);
  });
  it('its options (qa13-1-a): the Torah group whole; the four haftarot as far as the list shows them, and no more lines', () => {
    const g = groups(v);
    expect(g[0]).toEqual(['Torah readings (Vayeilech)', ['Shabbat', "Shabbat afternoon - Ashkenazim (Ha'azinu)",
      "Shabbat afternoon - Sephardim (Ha'azinu)", 'Weekday']]);
    expect(g[1][0]).toBe('Haftarah readings (Vayeilech)');
    const seen = ['Haftarah: Most Ashkenazim:Between Rosh Hashanah and Yom Kippur',
      'Haftarah: Sephardim, Chabad and per Etz Hayim:Between Rosh Hasha', 'Haftarah: Ashkenazim per Hertz:Between Rosh Hashanah and Yom Ki',
      'Haftarah: Ashkenazim Hosea14:2-10;Micah7:18-20:Between Rosh Hash'];
    const h = g[1][1] as string[];
    expect(h.length).toBe(4);
    h.forEach((line, i) => expect(line.startsWith(seen[i]), line).toBe(true));
    expect(g.length).toBe(2);
  });
  it('the press: 22-Aug.-2020..1-Oct.-2022, Ha\'azinu 18-Sep-2021 selected (qa13-1-b), its options as shown', () => {
    expect(press(v)).toBe("22-Aug.-2020..1-Oct.-2022 | Ha'azinu 18-Sep-2021");
    expect(stepYear(CLOCK, v, -1, 'diaspora').centre).toBe(absFromIso('2021-09-11'));
    expect(groups(rowAt('2021-09-18', "Ha'azinu"))).toEqual(HAAZINU_2021);
  });
  it('red (qa11\'s rule, holiday rows only): Vayeilech 11-Sep-2021, our prediction; the range unchanged', () => {
    expect(swapped(holidaysOnly, () => press(v))).toBe('22-Aug.-2020..1-Oct.-2022 | Vayeilech 11-Sep-2021');
  });
  it('the rows qa13-1-b shows (Rosh Hashanah 7-Sep-2021 .. Noach 9-Oct-2021)', () => {
    expect(listed('2021-09-07', '2021-10-09')).toEqual(['Rosh Hashanah 7-Sep-2021/8-Sep-2021', 'Fast of Gedalia 9-Sep-2021',
      'Vayeilech 11-Sep-2021', 'Yom Kippur 16-Sep-2021', "Ha'azinu 18-Sep-2021", "V'zot Hab'rachah Mon,Thu+Shab from 20-Sep-2021",
      'Sukkot 21-Sep-2021 > 26-Sep-2021', 'Hoshana Rabbah 27-Sep-2021', "Sh'mini Atzeret 28-Sep-2021", 'Simchat Torah 29-Sep-2021',
      "B'reisheet 2-Oct-2021", 'Rosh Chodesh Heshvan 6-Oct-2021/7-Oct-2021', 'Noach 9-Oct-2021']);
  });
});

describe('qa13 item 2: Shavuot 5-Jun-2022/6-Jun-2022, a Sunday (Diaspora, the "− year" ×4 range)', () => {
  const sh = rowAt('2022-06-05', 'Shavuot');
  it('positive control: 6-Sept.-2021..16-Oct.-2023 lists it, first under B\'midbar/Numbers in view (qa13-2-a)', () => {
    const r = pickerRange(CLOCK, -4);
    expect(range(r.from, r.to)).toBe('6-Sept.-2021..16-Oct.-2023');
    expect(launch(4).text.split(' | ')[0]).toBe('6-Sept.-2021..16-Oct.-2023');
    expect(pickerRows(r.from, r.to, 'diaspora', 'all').some((x) => x.key === sh.key)).toBe(true);
    expect(listed('2022-06-05', '2022-08-06')).toEqual(['Shavuot 5-Jun-2022/6-Jun-2022', 'Nasso 11-Jun-2022', "B'ha'alotcha 18-Jun-2022",
      "Sh'lach 25-Jun-2022", 'Rosh Chodesh Tammuz 29-Jun-2022/30-Jun-2022', 'Korach 2-Jul-2022', 'Chukkat 9-Jul-2022', 'Balak 16-Jul-2022',
      'Fast of Tammuz 17-Jul-2022', 'Pinchas 23-Jul-2022', 'Rosh Chodesh Av 29-Jul-2022', 'Mattot+Masei 30-Jul-2022', "D'varim 6-Aug-2022"]);
    expect([dayOfWeek(sh.abs!), dayOfWeek(sh.abs! + 1)]).toEqual([0, 1]);
  });
  it('the whole list, exactly (qa13-2-a, qa13-2-b): R-RKS-SHAVUOT-RUTH gives Megillat Ruth', () => {
    expect(groups(sh)).toEqual([['Torah readings (Shavuot)', ['Day 1', 'Day 2 (Weekday)']],
      ['Haftarah readings (Shavuot)', ['Haftarah Day 1', 'Haftarah Day 2']], ['Megillah readings (Shavuot)', ['Megillat Ruth']]]);
  });
  it('red (R-RKS-SHAVUOT-RUTH off): no Megillat Ruth', () => {
    RKS_SHAVUOT_RUTH.on = false;
    try { expect(lines(sh)).toEqual(['Day 1', 'Day 2 (Weekday)', 'Haftarah Day 1', 'Haftarah Day 2']); } finally { RKS_SHAVUOT_RUTH.on = true; }
  });
});

describe('qa13 item 3: In Israel, "− year" ×3, then "− year" from Rosh Hashanah 26-Sep-2022', () => {
  const rh = rowAt('2022-09-26', 'Rosh Hashanah', 'israel');
  it('nothing clicked (qa13-3-pre-top): 27-Aug.-2022..5-Oct.-2024, Rosh Hashanah 16-Sep-2023/17-Sep-2023 auto-selected, its list beginning "Shabbat Rosh Hashanah Day 1-Holiday Melody"', () => {
    const l = launch(3, 'israel');
    expect(l.text).toBe('27-Aug.-2022..5-Oct.-2024 | Rosh Hashanah 16-Sep-2023/17-Sep-2023');
    expect(lines(l.row, 'israel')[0]).toBe('Shabbat Rosh Hashanah Day 1-Holiday Melody');
    expect(range(pickerRange(CLOCK, -3, 'israel').from, pickerRange(CLOCK, -3, 'israel').to)).toBe('27-Aug.-2022..5-Oct.-2024');
  });
  it('the rows qa13-3-a shows In Israel (R\'eh 27-Aug-2022 .. Sh\'mini Atzeret 17-Oct-2022)', () => {
    expect(listed('2022-08-27', '2022-10-17', 'israel')).toEqual(["R'eh 27-Aug-2022", 'Rosh Chodesh Elul 27-Aug-2022/28-Aug-2022',
      'Shoftim 3-Sep-2022', 'Ki Teitzei 10-Sep-2022', 'Ki Tavo 17-Sep-2022', 'Nitzavim 24-Sep-2022',
      'Rosh Hashanah 26-Sep-2022/27-Sep-2022', 'Fast of Gedalia 28-Sep-2022', 'Vayeilech 1-Oct-2022', 'Yom Kippur 5-Oct-2022',
      "Ha'azinu 8-Oct-2022", 'Sukkot 10-Oct-2022 > 15-Oct-2022', 'Hoshana Rabbah 16-Oct-2022', "Sh'mini Atzeret 17-Oct-2022"]);
  });
  it('Rosh Hashanah 26-Sep-2022 In Israel, the whole list exactly (qa13-3-a): seven Torah lines, four haftarot', () => {
    expect(groups(rh, 'israel')).toEqual([['Torah readings (Rosh Hashanah)', ['Rosh Hashanah Day 1-Holiday Melody',
      'Rosh Hashanah Day 1-Standard Melody', "Rosh Hashanah-Holiday Melody (Reform Svc 2-B'reisheet)",
      "Rosh Hashanah-Standard Melody (Reform Svc 2-B'reisheet)", 'Rosh Hashanah Day 2-Holiday Melody', 'Rosh Hashanah Day 2-Standard Melody',
      'Rosh Hashanah Day 2-Sephardim (Standard Melody)']], ['Haftarah readings (Rosh Hashanah)', ['Haftarah Rosh Hashanah Day 1',
      'Haftarah Rosh Hashanah Day 1 (Alt: Nehemiah 7:72)', 'Haftarah Rosh Hashanah Day 2',
      'Haftarah: Haftarh Rosh Hashanah Day 2 (Alt: Isaiah 55:6)']]]);
  });
  it('the press: 18-Aug.-2020..27-Sept.-2022, Ha\'azinu 18-Sep-2021 selected, In Israel (qa13-3-b), its options as shown', () => {
    expect(press(rh, 'israel')).toBe("18-Aug.-2020..27-Sept.-2022 | Ha'azinu 18-Sep-2021");
    expect(groups(rowAt('2021-09-18', "Ha'azinu", 'israel'), 'israel')).toEqual(HAAZINU_2021);
  });
  it('red (Rosh Hashanah out of the rule): Rosh Hashanah 7-Sep-2021 In Israel; the range unchanged', () => {
    expect(swapped((r) => r.label !== 'Rosh Hashanah' && AWE_HAS(r), () => press(rh, 'israel')))
      .toBe('18-Aug.-2020..27-Sept.-2022 | Rosh Hashanah 7-Sep-2021/8-Sep-2021');
  });
  it('the rows qa13-3-b shows In Israel (Rosh Hashanah 7-Sep-2021 .. Lech L\'cha 16-Oct-2021: no Simchat Torah row)', () => {
    expect(listed('2021-09-07', '2021-10-16', 'israel')).toEqual(['Rosh Hashanah 7-Sep-2021/8-Sep-2021', 'Fast of Gedalia 9-Sep-2021',
      'Vayeilech 11-Sep-2021', 'Yom Kippur 16-Sep-2021', "Ha'azinu 18-Sep-2021", "V'zot Hab'rachah Mon,Thu+Shab from 20-Sep-2021",
      'Sukkot 21-Sep-2021 > 26-Sep-2021', 'Hoshana Rabbah 27-Sep-2021', "Sh'mini Atzeret 28-Sep-2021", "B'reisheet 2-Oct-2021",
      'Rosh Chodesh Heshvan 6-Oct-2021/7-Oct-2021', 'Noach 9-Oct-2021', "Lech L'cha 16-Oct-2021"]);
  });
});

describe('qa13: R-YEAR-AWE-AFTER-YK over every Ten-Days "− year" observation', () => {
  /** [id, locale, row date, label, the row selected]. */
  const OBS: Array<[string, Locale, string, string, string]> = [
    ['qa6', 'diaspora', '2023-09-16', 'Rosh Hashanah', "Ha'azinu 8-Oct-2022"],
    ['qa6 press 07', 'diaspora', '2020-09-26', "Ha'azinu", "Ha'azinu 12-Oct-2019"],
    ['qa6 press 10', 'diaspora', '2017-09-23', "Ha'azinu", "Ha'azinu 15-Oct-2016"],
    ['qa7', 'diaspora', '2024-10-12', 'Yom Kippur', 'Yom Kippur 25-Sep-2023'],
    ['qa8 1', 'diaspora', '2023-09-25', 'Yom Kippur', "Ha'azinu 8-Oct-2022"],
    ['qa9 1', 'diaspora', '2022-10-05', 'Yom Kippur', "Ha'azinu 18-Sep-2021"],
    ['qa10 1', 'diaspora', '2022-09-26', 'Rosh Hashanah', "Ha'azinu 18-Sep-2021"],
    ['qa11 1', 'diaspora', '2022-09-28', 'Fast of Gedalia', "Ha'azinu 18-Sep-2021"],
    ['qa13 1', 'diaspora', '2022-10-01', 'Vayeilech', "Ha'azinu 18-Sep-2021"],
    ['qa13 3', 'israel', '2022-09-26', 'Rosh Hashanah', "Ha'azinu 18-Sep-2021"],
  ];
  const misses = () => OBS.filter(([, loc, iso, l, want]) => press(rowAt(iso, l, loc), loc).split(' | ')[1] !== want).map(([id]) => id);
  it('the rule fits all; qa11\'s holiday-only set misses qa13 1 alone', () => {
    expect(misses()).toEqual([]);
    expect(swapped(holidaysOnly, misses)).toEqual(['qa13 1']);
  });
  it('the dated rows of the Ten Days, 1990-2060 in both locales: Rosh Hashanah, the Fast of Gedalia, Yom Kippur, Vayeilech, Ha\'azinu and (unseen in a press) V\'zot Hab\'rachah', () => {
    const kinds = new Set<string>();
    for (const loc of ['diaspora', 'israel'] as const) {
      for (const r of pickerRows(absFromIso('1990-01-01'), absFromIso('2060-12-31'), loc, 'all')) if (AWE_ROWS.has(r)) kinds.add(`${r.kind} ${r.label}`);
    }
    expect([...kinds].sort()).toEqual(['holiday Fast of Gedalia', 'holiday Rosh Hashanah', 'holiday Yom Kippur', "parsha Ha'azinu",
      'parsha Vayeilech', "vzot V'zot Hab'rachah"]);
  });
});
