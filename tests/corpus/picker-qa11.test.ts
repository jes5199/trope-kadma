/**
 * Reference batch qa11 (2026-12-10: tt-handoff/shots/qa11/README.txt, SHA256SUMS verified; the shots read). TT6 6.0.422 under
 * Wine, clock 12/10/2026, Diaspora, All Readings, Annual, a fresh launch per item. Picker only, no audio.
 *
 * 0. (side observation) A fresh launch, "− year" ×3, nothing clicked (qa11-0, qa11-1-pre-top): 27-Aug.-2022..5-Oct.-2024,
 *    Rosh Hashanah 16-Sep-2023/17-Sep-2023 selected and scrolled into view, its Torah list ("Shabbat Rosh Hashanah Day
 *    1-Holiday Melody" first, highlighted) showing. qa6 press 03 already had the row and range.
 * 1. From there, Fast of Gedalia 28-Sep-2022 clicked (qa11-1-a): "Public Fast Day", "Haftarah for Public Fast Day -
 *    Minchah". "− year" (qa11-1-b): 20-Aug.-2020..29-Sept.-2022, Ha'azinu 18-Sep-2021 selected. We predicted Fast of
 *    Gedalia 9-Sep-2021 (picker-qa10); the range we predicted.
 * 2. A fresh launch, "− year" ×1 (20-Nov.-2024..30-Dec.-2026), Shavuot 2-Jun-2025/3-Jun-2025 (Mon/Tue) clicked
 *    (qa11-2-a, qa11-2-b the same after scrolling): "Day 1", "Day 2 (Weekday)", "Haftarah Day 1", "Haftarah Day 2",
 *    "Megillat Ruth". R-RKS-SHAVUOT-RUTH and R-AFTERNOON-DAY-N-SHABBAT on a Monday Shavuot.
 *
 * The rule (picker.ts stepYear, R-YEAR-AWE-AFTER-YK, widened): "− year" from a holiday row of the Ten Days of Repentance
 * (first day 1-10 Tishrei: Rosh Hashanah, the Fast of Gedalia, Yom Kippur) selects the parsha row on the first Shabbat
 * after Yom Kippur a year back when there is one; otherwise the same-label row. Parsha rows of the Ten Days keep the
 * parsha rule (b22): for Ha'azinu the two always agree (qa6's presses from the Ten-Days Ha'azinu 26-Sep-2020 and
 * 23-Sep-2017 among them), and no Vayeilech press has been captured, so the data cannot say.
 * (qa13 1 then captured it: the Ten-Days Vayeilech 1-Oct-2022 takes the rule; AWE_ROWS now holds every dated Ten-Days
 * row. See picker-qa13.test.ts.)
 */
import { parseSedrot, type SedrotReading } from '../../src/core/catalog/sedrot';
import { absFromIso, absToHebrew, dayOfWeek, TISHREI } from '../../src/core/calendar/hebrew';
import type { Locale } from '../../src/core/calendar/parsha';
import {
  AFTERNOON_DAY_N_SHABBAT, AFTERNOON_NEEDS_SHABBAT, AWE_ROWS, inTenDays, initialRow, pickerRange, pickerRows, rangeAround, rangeLabel, RKS_SHAVUOT_RUTH,
  rowOptions, stepYear, type PickerRow,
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
const launch = (n: number) => {
  let centre = CLOCK, select = CLOCK;
  for (let k = 0; ; k++) {
    const r = rangeAround(centre), rows = pickerRows(r.from, r.to, 'diaspora', 'all'), row = rows[initialRow(rows, select)];
    if (k === n) return { text: `${range(r.from, r.to)} | ${show(row)}`, row };
    ({ centre, select } = stepYear(centre, row, -1, 'diaspora'));
  }
};
const lines = (r: PickerRow, loc: Locale = 'diaspora') =>
  rowOptions(r, byName.get(r.reading)!, loc).groups.flatMap((g) => g.items.map((i) => i.label));
const groups = (r: PickerRow, loc: Locale = 'diaspora') =>
  rowOptions(r, byName.get(r.reading)!, loc).groups.map((g) => [g.title, g.items.map((i) => i.label)]);
const listed = (from: string, to: string) => pickerRows(absFromIso(from), absFromIso(to) + 1, 'diaspora', 'all').map(show); // a window through `to` (R-RANGE-END-FIRST-DAY)
const swapped = <T>(has: (r: PickerRow) => boolean, f: () => T): T => {
  const old = AWE_ROWS.has;
  AWE_ROWS.has = has;
  try { return f(); } finally { AWE_ROWS.has = old; }
};
/** "− year" from a parsha row as if R-YEAR-AWE-AFTER-YK covered it: centred on the same-label row, the parsha after Yom Kippur selected. */
const widenedPress = (r: PickerRow) => swapped((x) => x.key === r.key || AWE_ROWS.has(x), () => press({ ...r, kind: 'holiday' }));
const OLD_LABELS = new Set(['Rosh Hashanah', 'Yom Kippur']);
/** R-YEAR-AWE-AFTER-YK as qa10 left it: the Rosh Hashanah/Yom Kippur label set. */
const oldSet = (r: PickerRow) => r.kind === 'holiday' && OLD_LABELS.has(r.label);

describe('qa11 item 0: a fresh launch and three "− year" presses, nothing clicked', () => {
  it('Rosh Hashanah 16-Sep-2023/17-Sep-2023 selected in 27-Aug.-2022..5-Oct.-2024 (qa11-0; qa6 press 03)', () => {
    expect(launch(3).text).toBe('27-Aug.-2022..5-Oct.-2024 | Rosh Hashanah 16-Sep-2023/17-Sep-2023');
    const r = pickerRange(CLOCK, -3);
    expect(range(r.from, r.to)).toBe('27-Aug.-2022..5-Oct.-2024');
  });
  it('its options as qa11-0 shows them (the Torah group whole, the Haftarah group as far as the crop shows)', () => {
    const g = groups(launch(3).row);
    expect(g[0]).toEqual(['Torah readings (Rosh Hashanah)', ['Shabbat Rosh Hashanah Day 1-Holiday Melody',
      'Shabbat Rosh Hashanah Day 1-Standard Melody', "Rosh Hashanah-Holiday Melody (Reform Svc 2-B'reisheet)",
      "Rosh Hashanah-Standard Melody (Reform Svc 2-B'reisheet)", "Mincha on Shabbat - Ashkenazim (Ha'azinu)",
      "Mincha on Shabbat - Sephardim (Ha'azinu)", 'Rosh Hashanah Day 2-Holiday Melody', 'Rosh Hashanah Day 2-Standard Melody',
      'Rosh Hashanah Day 2-Sephardim (Standard Melody)']]);
    expect(g[1][0]).toBe('Haftarah readings (Rosh Hashanah)');
    expect((g[1][1] as string[]).slice(0, 4)).toEqual(['Haftarah Rosh Hashanah Day 1', 'Haftarah Rosh Hashanah Day 1 (Alt: Nehemiah 7:72)',
      'Haftarah Rosh Hashanah Day 2', 'Haftarah: Haftarh Rosh Hashanah Day 2 (Alt: Isaiah 55:6)']);
  });
  it('the rows qa11-0 shows around it (Shoftim 19-Aug-2023 .. Simchat Torah 8-Oct-2023)', () => {
    expect(listed('2023-08-19', '2023-10-08')).toEqual(['Shoftim 19-Aug-2023', 'Ki Teitzei 26-Aug-2023', 'Ki Tavo 2-Sep-2023',
      'Nitzavim+Vayeilech 9-Sep-2023', 'Rosh Hashanah 16-Sep-2023/17-Sep-2023', 'Fast of Gedalia 18-Sep-2023',
      "Ha'azinu 23-Sep-2023", 'Yom Kippur 25-Sep-2023', "V'zot Hab'rachah Mon,Thu+Shab from 28-Sep-2023",
      'Sukkot 30-Sep-2023 > 5-Oct-2023', 'Hoshana Rabbah 6-Oct-2023', "Sh'mini Atzeret 7-Oct-2023", 'Simchat Torah 8-Oct-2023']);
  });
});

describe('qa11 item 1: "− year" from the Fast of Gedalia 28-Sep-2022 (Diaspora): R-YEAR-AWE-AFTER-YK over the Ten Days', () => {
  const g = rowAt('2022-09-28', 'Fast of Gedalia');
  it('positive control: the row is listed in the three-press range, between Rosh Hashanah and Vayeilech (qa11-1-a, qa11-1-pre-top)', () => {
    const r = pickerRange(CLOCK, -3);
    expect(pickerRows(r.from, r.to, 'diaspora', 'all').some((x) => x.key === g.key)).toBe(true);
    expect(listed('2022-08-27', '2022-10-17')).toEqual(["R'eh 27-Aug-2022", 'Rosh Chodesh Elul 27-Aug-2022/28-Aug-2022',
      'Shoftim 3-Sep-2022', 'Ki Teitzei 10-Sep-2022', 'Ki Tavo 17-Sep-2022', 'Nitzavim 24-Sep-2022',
      'Rosh Hashanah 26-Sep-2022/27-Sep-2022', 'Fast of Gedalia 28-Sep-2022', 'Vayeilech 1-Oct-2022', 'Yom Kippur 5-Oct-2022',
      "Ha'azinu 8-Oct-2022", 'Sukkot 10-Oct-2022 > 15-Oct-2022', 'Hoshana Rabbah 16-Oct-2022', "Sh'mini Atzeret 17-Oct-2022"]);
    expect(dayOfWeek(g.abs!)).toBe(3);
    expect(absToHebrew(g.abs!)).toMatchObject({ m: TISHREI, d: 3 });
  });
  it('its options (qa11-1-a): Torah "Public Fast Day", Haftarah "Haftarah for Public Fast Day - Minchah"', () => {
    expect(groups(g)).toEqual([['Torah readings (Fast of Gedalia)', ['Public Fast Day']],
      ['Haftarah readings (Fast of Gedalia)', ['Haftarah for Public Fast Day - Minchah']]]);
  });
  it('the press: 20-Aug.-2020..29-Sept.-2022, Ha\'azinu 18-Sep-2021 selected (qa11-1-b); the range is the one we predicted', () => {
    expect(press(g)).toBe("20-Aug.-2020..29-Sept.-2022 | Ha'azinu 18-Sep-2021");
    expect(stepYear(CLOCK, g, -1, 'diaspora').centre).toBe(absFromIso('2021-09-09'));
  });
  it('red (qa10\'s label set, Rosh Hashanah and Yom Kippur): Fast of Gedalia 9-Sep-2021, our prediction, the range unchanged', () => {
    expect(swapped(oldSet, () => press(g))).toBe('20-Aug.-2020..29-Sept.-2022 | Fast of Gedalia 9-Sep-2021');
  });
  it('the Ten-Days Vayeilech 1-Oct-2022 selects Ha\'azinu 18-Sep-2021 (qa13 settled it for the widened rule, picker-qa13); the parsha rule alone gave Vayeilech 11-Sep-2021', () => {
    const v = rowAt('2022-10-01', 'Vayeilech');
    expect(inTenDays(v.abs!)).toBe(true);
    expect(press(v)).toBe("22-Aug.-2020..1-Oct.-2022 | Ha'azinu 18-Sep-2021");
    expect(widenedPress(v)).toBe("22-Aug.-2020..1-Oct.-2022 | Ha'azinu 18-Sep-2021");
    const has = AWE_ROWS.has;
    expect(swapped((x) => x.kind === 'holiday' && has(x), () => press(v))).toBe('22-Aug.-2020..1-Oct.-2022 | Vayeilech 11-Sep-2021');
  });
});

describe('qa11: the Ten Days set, over every "− year" observation', () => {
  /** [id, row date, label, the row selected] (Diaspora; qa10's list plus qa11 1). */
  const OBS: Array<[string, string, string, string]> = [
    ['qa6', '2023-09-16', 'Rosh Hashanah', "Ha'azinu 8-Oct-2022"],
    ['qa7', '2024-10-12', 'Yom Kippur', 'Yom Kippur 25-Sep-2023'],
    ['qa8 1', '2023-09-25', 'Yom Kippur', "Ha'azinu 8-Oct-2022"],
    ['qa9 1', '2022-10-05', 'Yom Kippur', "Ha'azinu 18-Sep-2021"],
    ['qa10 1', '2022-09-26', 'Rosh Hashanah', "Ha'azinu 18-Sep-2021"],
    ['qa11 1', '2022-09-28', 'Fast of Gedalia', "Ha'azinu 18-Sep-2021"],
    ['qa10 2', '2024-03-24', 'Purim', 'Purim 7-Mar-2023'],
    ['qa9 2', '2024-06-12', 'Shavuot', 'Shavuot 26-May-2023/27-May-2023'],
    ['qa8 2', '2022-04-16', 'Pesach', 'Pesach 28-Mar-2021 > 4-Apr-2021'],
    ['b17', '2026-12-05', 'Chanukah', 'Chanukah 15-Dec-2025 > 22-Dec-2025'],
  ];
  const sel = (iso: string, label: string) => press(rowAt(iso, label)).split(' | ')[1];
  it('the Ten Days rule fits all; the Rosh Hashanah/Yom Kippur set misses qa11 1 alone', () => {
    expect(OBS.filter(([, iso, l, want]) => sel(iso, l) !== want).map(([id]) => id)).toEqual([]);
    expect(swapped(oldSet, () => OBS.filter(([, iso, l, want]) => sel(iso, l) !== want).map(([id]) => id))).toEqual(['qa11 1']);
  });
  it('the holiday rows of the Ten Days, 1990-2060 in both locales, are Rosh Hashanah, the Fast of Gedalia and Yom Kippur (and a postponed Fast of Gedalia, 4 Tishrei, is one)', () => {
    const labels = new Set<string>(), days = new Set<number>();
    for (const loc of ['diaspora', 'israel'] as const) {
      for (const r of pickerRows(absFromIso('1990-01-01'), absFromIso('2060-12-31'), loc, 'all')) {
        if (r.kind === 'holiday' && r.abs !== undefined && AWE_ROWS.has(r)) { labels.add(r.label); if (r.label === 'Fast of Gedalia') days.add(absToHebrew(r.abs).d); }
      }
    }
    expect([...labels].sort()).toEqual(['Fast of Gedalia', 'Rosh Hashanah', 'Yom Kippur']);
    expect([...days].sort()).toEqual([3, 4]);
  });
  it('a Ten-Days Ha\'azinu: the parsha rule and the widened rule always agree (1990-2060), so qa6\'s Ha\'azinu presses cannot tell them apart', () => {
    let n = 0;
    for (const r of pickerRows(absFromIso('1991-01-01'), absFromIso('2060-12-31'), 'diaspora', 'all')) {
      if (r.label !== "Ha'azinu" || !inTenDays(r.abs!)) continue;
      n++;
      const parsha = press(r);
      const widened = widenedPress(r);
      expect(widened, r.dates).toBe(parsha);
    }
    expect(n).toBeGreaterThan(20);
    for (const iso of ['2020-09-26', '2017-09-23']) expect(inTenDays(absFromIso(iso)), iso).toBe(true);
  });
});

describe('qa11 item 2: Shavuot 2-Jun-2025/3-Jun-2025, a Monday (Diaspora, the "− year" ×1 range)', () => {
  const sh = rowAt('2025-06-02', 'Shavuot');
  it('positive control: the range 20-Nov.-2024..30-Dec.-2026 lists it, between B\'midbar and Nasso (qa11-2-a)', () => {
    const r = pickerRange(CLOCK, -1);
    expect(range(r.from, r.to)).toBe('20-Nov.-2024..30-Dec.-2026');
    expect(pickerRows(r.from, r.to, 'diaspora', 'all').some((x) => x.key === sh.key)).toBe(true);
    expect(listed('2025-05-31', '2025-07-26')).toEqual(["B'midbar 31-May-2025", 'Shavuot 2-Jun-2025/3-Jun-2025', 'Nasso 7-Jun-2025',
      "B'ha'alotcha 14-Jun-2025", "Sh'lach 21-Jun-2025", 'Rosh Chodesh Tammuz 26-Jun-2025/27-Jun-2025', 'Korach 28-Jun-2025',
      'Chukkat 5-Jul-2025', 'Balak 12-Jul-2025', 'Fast of Tammuz 13-Jul-2025', 'Pinchas 19-Jul-2025', 'Mattot+Masei 26-Jul-2025']);
    expect([dayOfWeek(sh.abs!), dayOfWeek(sh.abs! + 1)]).toEqual([1, 2]);
  });
  it('the whole list, exactly (qa11-2-a, qa11-2-b): Ruth, and no Shabbat afternoon lines', () => {
    expect(groups(sh)).toEqual([['Torah readings (Shavuot)', ['Day 1', 'Day 2 (Weekday)']],
      ['Haftarah readings (Shavuot)', ['Haftarah Day 1', 'Haftarah Day 2']], ['Megillah readings (Shavuot)', ['Megillat Ruth']]]);
  });
  it('red (R-RKS-SHAVUOT-RUTH off): no Megillat Ruth', () => {
    RKS_SHAVUOT_RUTH.on = false;
    try { expect(lines(sh)).toEqual(['Day 1', 'Day 2 (Weekday)', 'Haftarah Day 1', 'Haftarah Day 2']); } finally { RKS_SHAVUOT_RUTH.on = true; }
  });
  // b82's R-AFTERNOON-NEEDS-SHABBAT also drops them on a Mon/Tue row (no Shabbat among its days), so the red turns both off
  it('red (R-AFTERNOON-DAY-N-SHABBAT off, with R-AFTERNOON-NEEDS-SHABBAT): Shabbat afternoon lines appear', () => {
    AFTERNOON_DAY_N_SHABBAT.on = false;
    AFTERNOON_NEEDS_SHABBAT.on = false;
    try { expect(lines(sh).filter((l) => l.startsWith('Shabbat afternoon')).length).toBeGreaterThan(0); } finally { AFTERNOON_DAY_N_SHABBAT.on = true; AFTERNOON_NEEDS_SHABBAT.on = true; }
  });
});
