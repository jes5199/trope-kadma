/**
 * Reference batch qa10 (2026-12-10: tt-handoff/shots/qa10/README.txt, SHA256SUMS verified; the shots read). TT6 6.0.422 under
 * Wine, clock 12/10/2026, All Readings, Annual, a fresh launch per item. Picker only, no audio. The three settling captures
 * tt-ebpm asked for; all three refuted R-YEAR-WEEKDAY-HOLIDAY-NEXT-SHABBAT's predictions (picker-qa9).
 *
 * 1. Diaspora, "− year" ×3 (27-Aug.-2022..5-Oct.-2024), Rosh Hashanah 26-Sep-2022/27-Sep-2022 (Mon/Tue) clicked (qa10-1-a),
 *    "− year" (qa10-1-b): 18-Aug.-2020..27-Sept.-2022 (centre 7-Sep-2021, Rosh Hashanah 5782's first day), Ha'azinu
 *    18-Sep-2021 selected ("Shabbat"). Predicted Vayeilech 11-Sep-2021, the Shabbat of Rosh Hashanah 5782's own week.
 * 2. Diaspora, "− year" ×2 (2-Nov.-2023..11-Dec.-2025), Purim 24-Mar-2024 (Sun) clicked (qa10-2-a), "− year" (qa10-2-b):
 *    15-Feb.-2022..26-Mar.-2024 (centre 7-Mar-2023, Purim 5783, a Tuesday), Purim 7-Mar-2023 selected. Predicted Ki Tissa
 *    11-Mar-2023.
 * 3. "− year" ×2, In Israel, Shavuot 12-Jun-2024 (one day, Wed) clicked (qa10-3-a), "− year" (qa10-3-b):
 *    6-May-2022..14-June-2024 (centre 26-May-2023, a Friday), still In Israel, Shavuot 26-May-2023 selected ("Day 1").
 *    Predicted Nasso 27-May-2023 (the next day, a Shabbat).
 *
 * The rule (picker.ts stepYear, R-YEAR-AWE-AFTER-YK, replacing R-YEAR-HOLIDAY-WEEK-PARSHA and both its branches): "− year"
 * from Rosh Hashanah or Yom Kippur (since qa11, picker-qa11: any holiday row of the Ten Days, the Fast of Gedalia too) selects the parsha row on the first Shabbat after Yom Kippur a year back when there is
 * one (Ha'azinu, in a year whose Rosh Hashanah is a Monday or Tuesday); every other case keeps the same-label row. The
 * range centres on the same-label row (R-YEAR-YK-EVE for Yom Kippur): qa10's three ranges were already ours.
 * It is the only candidate of those computed below that fits every "− year" holiday observation (qa6, qa7, qa8 1-2, qa9
 * 1-2, qa10 1-3, b60, b17).
 */
import { parseSedrot, type SedrotReading } from '../../src/core/catalog/sedrot';
import { absFromIso, dayOfWeek, SHABBAT } from '../../src/core/calendar/hebrew';
import type { Locale } from '../../src/core/calendar/parsha';
import {
  AWE_ROWS, AFTERNOON_DAY_N_SHABBAT, AFTERNOON_NEEDS_SHABBAT, initialRow, RKS_SHAVUOT_RUTH, pickerRange, pickerRows, rangeAround, rangeLabel, rowOptions, shiftCalendarYears, shiftHebrewYears,
  stepYear, type PickerRow,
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
/** One "− year" press from `row`: the range and the row the list selects. */
const press = (row: PickerRow, loc: Locale = 'diaspora') => {
  const s = stepYear(CLOCK, row, -1, loc);
  const r = rangeAround(s.centre), rows = pickerRows(r.from, r.to, loc, 'all');
  return `${rangeLabel(r.from)}..${rangeLabel(r.to)} | ${show(rows[initialRow(rows, s.select)])}`;
};
const lines = (r: PickerRow, loc: Locale = 'diaspora') =>
  rowOptions(r, byName.get(r.reading)!, loc).groups.flatMap((g) => g.items.map((i) => i.label));
const listed = (from: string, to: string, loc: Locale = 'diaspora') => pickerRows(absFromIso(from), absFromIso(to) + 1, loc, 'all').map(show); // a window through `to` (R-RANGE-END-FIRST-DAY)
const without = <T>(label: string, f: () => T): T => {
  const has = AWE_ROWS.has;
  AWE_ROWS.has = (r) => r.label !== label && has(r);
  try { return f(); } finally { AWE_ROWS.has = has; }
};
const near = (t: number, loc: Locale) => pickerRows(t - 60, t + 60, loc, 'all').filter((r) => r.abs !== undefined);
const parshaOn = (d: number, loc: Locale) => pickerRows(d, d + 1, loc, 'all').find((r) => r.kind === 'parsha' && r.abs === d);
const lastDay = (r: PickerRow) => (r.entry ? r.entry.days[r.entry.days.length - 1].abs : r.abs!);
/** The same-label row nearest the same Hebrew date a year back (b17). */
const sameBack = (row: PickerRow, loc: Locale) => {
  const t = shiftHebrewYears(row.abs!, -1);
  return near(t, loc).filter((r) => r.label === row.label).sort((a, b) => Math.abs(a.abs! - t) - Math.abs(b.abs! - t))[0];
};
/** R-YEAR-WEEKDAY-HOLIDAY-NEXT-SHABBAT as qa9 left it: the parsha on the Shabbat of the same-label row's week. */
const oldWeekRule = (row: PickerRow, loc: Locale) => {
  const s = sameBack(row, loc);
  const sh = s.abs! + ((SHABBAT - dayOfWeek(s.abs!) + 7) % 7);
  return sh <= lastDay(s) ? s : parshaOn(sh, loc) ?? s;
};

describe('qa10 item 1: "− year" from Rosh Hashanah 26-Sep-2022, a Monday (Diaspora)', () => {
  const rh = rowAt('2022-09-26', 'Rosh Hashanah');
  it('positive control: three presses from a fresh launch list it (27-Aug.-2022..5-Oct.-2024, qa10-1-a); a Mon/Tue row', () => {
    const r = pickerRange(CLOCK, -3);
    expect(`${rangeLabel(r.from)}..${rangeLabel(r.to)}`).toBe('27-Aug.-2022..5-Oct.-2024');
    expect(pickerRows(r.from, r.to, 'diaspora', 'all').some((x) => x.key === rh.key)).toBe(true);
    expect(rh.dates).toBe('26-Sep-2022/27-Sep-2022');
    expect([dayOfWeek(rh.abs!), dayOfWeek(rh.abs! + 1)]).toEqual([1, 2]);
  });
  it('the press: 18-Aug.-2020..27-Sept.-2022, Ha\'azinu 18-Sep-2021 selected (qa10-1-b)', () => {
    expect(press(rh)).toBe("18-Aug.-2020..27-Sept.-2022 | Ha'azinu 18-Sep-2021");
  });
  it('the rows qa10-1-b shows (Rosh Hashanah 5782 .. Noach), and Ha\'azinu\'s list', () => {
    expect(listed('2021-09-07', '2021-10-09')).toEqual(['Rosh Hashanah 7-Sep-2021/8-Sep-2021', 'Fast of Gedalia 9-Sep-2021',
      'Vayeilech 11-Sep-2021', 'Yom Kippur 16-Sep-2021', "Ha'azinu 18-Sep-2021", "V'zot Hab'rachah Mon,Thu+Shab from 20-Sep-2021",
      'Sukkot 21-Sep-2021 > 26-Sep-2021', 'Hoshana Rabbah 27-Sep-2021', "Sh'mini Atzeret 28-Sep-2021", 'Simchat Torah 29-Sep-2021',
      "B'reisheet 2-Oct-2021", 'Rosh Chodesh Heshvan 6-Oct-2021/7-Oct-2021', 'Noach 9-Oct-2021']);
    expect(lines(rowAt('2021-09-18', "Ha'azinu"))).toEqual(['Shabbat', "Shabbat afternoon (V'zot Hab'brachah)", 'Weekday - Ashkenazim',
      'Weekday - Sephardim', 'Haftarah']);
  });
  it('the feature: Ha\'azinu 18-Sep-2021 is the Shabbat after Yom Kippur 5782; Vayeilech 11-Sep-2021 is the Shabbat of Rosh Hashanah 5782\'s week', () => {
    expect(dayOfWeek(absFromIso('2021-09-16'))).toBe(4);
    expect(show(parshaOn(absFromIso('2021-09-18'), 'diaspora'))).toBe("Ha'azinu 18-Sep-2021");
    expect(show(oldWeekRule(rh, 'diaspora'))).toBe('Vayeilech 11-Sep-2021');
  });
  it('red (Rosh Hashanah out of R-YEAR-AWE-AFTER-YK): Rosh Hashanah 7-Sep-2021, the range unchanged', () => {
    expect(without('Rosh Hashanah', () => press(rh))).toBe('18-Aug.-2020..27-Sept.-2022 | Rosh Hashanah 7-Sep-2021/8-Sep-2021');
  });
  it('red (R-YEAR-YK-EVE\'s eve centring taken for Rosh Hashanah): the range a day early, 17-Aug.-2020..26-Sept.-2022', () => {
    const r = rangeAround(absFromIso('2021-09-06'));
    expect(`${rangeLabel(r.from)}..${rangeLabel(r.to)}`).toBe('17-Aug.-2020..26-Sept.-2022');
  });
});

describe('qa10 item 2: "− year" from Purim 24-Mar-2024, a Sunday (Diaspora)', () => {
  const purim = rowAt('2024-03-24', 'Purim');
  it('positive control: two presses list it (2-Nov.-2023..11-Dec.-2025, qa10-2-a); a Sunday', () => {
    const r = pickerRange(CLOCK, -2);
    expect(`${rangeLabel(r.from)}..${rangeLabel(r.to)}`).toBe('2-Nov.-2023..11-Dec.-2025');
    expect(pickerRows(r.from, r.to, 'diaspora', 'all').some((x) => x.key === purim.key)).toBe(true);
    expect(purim.dates).toBe('24-Mar-2024');
    expect(dayOfWeek(purim.abs!)).toBe(0);
  });
  it('the press: 15-Feb.-2022..26-Mar.-2024, Purim 7-Mar-2023 selected (qa10-2-b)', () => {
    expect(press(purim)).toBe('15-Feb.-2022..26-Mar.-2024 | Purim 7-Mar-2023');
  });
  it('the rows qa10-2-b shows, and Purim\'s list', () => {
    expect(listed('2023-02-21', '2023-04-22').filter((x) => !x.startsWith('Tazria'))).toEqual(['Rosh Chodesh Adar 21-Feb-2023/22-Feb-2023', "T'rumah 25-Feb-2023",
      "T'tzaveh 4-Mar-2023", 'Fast of Esther 6-Mar-2023', 'Purim 7-Mar-2023', 'Ki Tissa 11-Mar-2023', "Vayakhel+P'kudei 18-Mar-2023",
      'Rosh Chodesh Nisan 23-Mar-2023', 'Vayikra 25-Mar-2023', 'Tzav 1-Apr-2023', 'Pesach 6-Apr-2023 > 13-Apr-2023',
      "Sh'mini 15-Apr-2023", 'Rosh Chodesh Iyyar 21-Apr-2023/22-Apr-2023']);
    expect(lines(rowAt('2023-03-07', 'Purim'))).toEqual(['Purim', 'Megillat Esther']);
  });
  it('red (the refuted R-YEAR-WEEKDAY-HOLIDAY-NEXT-SHABBAT): Purim 7-Mar-2023 is a Tuesday whose Shabbat is Ki Tissa 11-Mar-2023', () => {
    expect(dayOfWeek(absFromIso('2023-03-07'))).toBe(2);
    expect(show(oldWeekRule(purim, 'diaspora'))).toBe('Ki Tissa 11-Mar-2023');
  });
  it('red (Purim put into R-YEAR-AWE-AFTER-YK): it has no Yom Kippur to follow, so the label stays either way: the rule is the label set, not the weekday', () => {
    const has = AWE_ROWS.has;
    AWE_ROWS.has = (r) => r.label === 'Purim' || has(r);
    try { expect(press(purim)).toBe('15-Feb.-2022..26-Mar.-2024 | Purim 7-Mar-2023'); } finally { AWE_ROWS.has = has; }
  });
});

describe('qa10 item 3: "− year" from Shavuot 12-Jun-2024 In Israel, a Wednesday', () => {
  const sh = rowAt('2024-06-12', 'Shavuot', 'israel');
  it('positive control: the range of two presses (2-Nov.-2023..11-Dec.-2025) In Israel lists the one-day row and the rows qa10-3-a shows', () => {
    const r = pickerRange(CLOCK, -2);
    expect(`${rangeLabel(r.from)}..${rangeLabel(r.to)}`).toBe('2-Nov.-2023..11-Dec.-2025');
    expect(sh.dates).toBe('12-Jun-2024');
    expect(dayOfWeek(sh.abs!)).toBe(3);
    expect(listed('2024-05-11', '2024-07-13', 'israel')).toEqual(["K'doshim 11-May-2024", 'Emor 18-May-2024', "B'har 25-May-2024",
      "B'chukotai 1-Jun-2024", 'Rosh Chodesh Sivan 7-Jun-2024', "B'midbar 8-Jun-2024", 'Shavuot 12-Jun-2024', 'Nasso 15-Jun-2024',
      "B'ha'alotcha 22-Jun-2024", "Sh'lach 29-Jun-2024", 'Korach 6-Jul-2024', 'Rosh Chodesh Tammuz 6-Jul-2024/7-Jul-2024',
      'Chukkat 13-Jul-2024']);
  });
  it('the press: 6-May-2022..14-June-2024, Shavuot 26-May-2023 selected (qa10-3-b)', () => {
    expect(press(sh, 'israel')).toBe('6-May-2022..14-June-2024 | Shavuot 26-May-2023');
  });
  it('the rows qa10-3-b shows, and Shavuot 2023\'s list (no Megillah: Shavuot is a Friday)', () => {
    expect(listed('2023-05-13', '2023-07-08', 'israel')).toEqual(["B'har+B'chukotai 13-May-2023", "B'midbar 20-May-2023",
      'Rosh Chodesh Sivan 21-May-2023', 'Shavuot 26-May-2023', 'Nasso 27-May-2023', "B'ha'alotcha 3-Jun-2023", "Sh'lach 10-Jun-2023",
      'Korach 17-Jun-2023', 'Rosh Chodesh Tammuz 19-Jun-2023/20-Jun-2023', 'Chukkat 24-Jun-2023', 'Balak 1-Jul-2023',
      'Fast of Tammuz 6-Jul-2023', 'Pinchas 8-Jul-2023']);
    expect(lines(rowAt('2023-05-26', 'Shavuot', 'israel'), 'israel')).toEqual(['Day 1', 'Haftarah Day 1']);
  });
  it('red (the refuted R-YEAR-WEEKDAY-HOLIDAY-NEXT-SHABBAT): the Shabbat after the one-day Shavuot 5783 is Nasso 27-May-2023', () => {
    expect(show(oldWeekRule(sh, 'israel'))).toBe('Nasso 27-May-2023');
  });
});

/** Every "− year" press from a holiday row the reference has captured: [id, row date, label, locale, the row selected]. */
const OBS: Array<[string, string, string, Locale, string]> = [
  ['qa6', '2023-09-16', 'Rosh Hashanah', 'diaspora', "Ha'azinu 8-Oct-2022"],
  ['qa7', '2024-10-12', 'Yom Kippur', 'diaspora', 'Yom Kippur 25-Sep-2023'],
  ['qa8 1', '2023-09-25', 'Yom Kippur', 'diaspora', "Ha'azinu 8-Oct-2022"],
  ['qa8 2', '2022-04-16', 'Pesach', 'diaspora', 'Pesach 28-Mar-2021 > 4-Apr-2021'],
  ['qa9 1', '2022-10-05', 'Yom Kippur', 'diaspora', "Ha'azinu 18-Sep-2021"],
  ['qa9 2', '2024-06-12', 'Shavuot', 'diaspora', 'Shavuot 26-May-2023/27-May-2023'],
  ['qa10 1', '2022-09-26', 'Rosh Hashanah', 'diaspora', "Ha'azinu 18-Sep-2021"],
  ['qa10 2', '2024-03-24', 'Purim', 'diaspora', 'Purim 7-Mar-2023'],
  ['qa10 3', '2024-06-12', 'Shavuot', 'israel', 'Shavuot 26-May-2023'],
  ['b60', '2027-10-02', 'Rosh Hashanah', 'israel', 'Rosh Hashanah 12-Sep-2026/13-Sep-2026'],
  ['b17', '2026-12-05', 'Chanukah', 'diaspora', 'Chanukah 15-Dec-2025 > 22-Dec-2025'],
];
const selected = (row: PickerRow, loc: Locale) => {
  const s = stepYear(CLOCK, row, -1, loc), g = rangeAround(s.centre), rows = pickerRows(g.from, g.to, loc, 'all');
  return rows[initialRow(rows, s.select)];
};
/** The parsha rule (reference b22) from a parsha row, alone (qa13 put Ten-Days parsha rows under R-YEAR-AWE-AFTER-YK). */
const parshaBack = (p: PickerRow | undefined, loc: Locale) => {
  if (!p) return undefined;
  const has = AWE_ROWS.has;
  AWE_ROWS.has = (r) => r.kind !== 'parsha' && has(r);
  try { return selected(p, loc); } finally { AWE_ROWS.has = has; }
};
const nextShabbat = (d: number) => d + ((SHABBAT - dayOfWeek(d) + 7) % 7 || 7);
/** The candidates tried; each but R-YEAR-AWE-AFTER-YK misses some observation (the ids it misses). */
const CANDIDATES: Array<[string, (row: PickerRow, loc: Locale) => PickerRow | undefined, string[]]> = [
  ['the same label always (b17)', sameBack, ['qa6', 'qa8 1', 'qa9 1', 'qa10 1']],
  ['R-YEAR-WEEKDAY-HOLIDAY-NEXT-SHABBAT for every holiday (the target week\'s Shabbat parsha)', oldWeekRule,
    ['qa6', 'qa10 1', 'qa10 2', 'qa10 3']],
  ['the source\'s next Shabbat parsha, a year back by the parsha rule', (row, loc) => {
    const p = parshaOn(nextShabbat(lastDay(row)), loc);
    return p ? parshaBack(p, loc) : sameBack(row, loc);
  }, ['qa8 1', 'qa8 2', 'qa9 2', 'qa10 1', 'qa10 2', 'qa10 3', 'b60', 'b17']],
  ['the row nearest the calendar date a year back', (row, loc) => {
    const t = shiftCalendarYears(row.abs!, -1);
    return near(t, loc).sort((a, b) => Math.abs(a.abs! - t) - Math.abs(b.abs! - t))[0];
  }, OBS.map(([id]) => id)],
  ['the parsha row on or before the calendar date a year back', (row, loc) => {
    const t = shiftCalendarYears(row.abs!, -1);
    return near(t, loc).filter((r) => r.kind === 'parsha' && r.abs! <= t).at(-1);
  }, ['qa6', 'qa7', 'qa8 1', 'qa8 2', 'qa9 1', 'qa9 2', 'qa10 2', 'qa10 3', 'b60', 'b17']],
  ['the parsha named by the source row\'s Shabbat afternoon line, nearest a year back', (row, loc) => {
    const m = lines(row, loc).map((l) => /^Shabbat afternoon[^(]*\(([^:)]+)/.exec(l)?.[1]).find(Boolean);
    if (!m) return sameBack(row, loc);
    const t = shiftHebrewYears(row.abs!, -1);
    return near(t, loc).filter((r) => r.kind === 'parsha' && r.label.split('+').includes(m))
      .sort((a, b) => Math.abs(a.abs! - t) - Math.abs(b.abs! - t))[0];
  }, ['qa6', 'qa8 1', 'qa8 2', 'qa9 1', 'qa10 1']],
  ['R-YEAR-AWE-AFTER-YK (picker.ts)', selected, []],
];

describe('qa10 3-a and qa9 2-a: Megillat Ruth on a Wednesday Shavuot (R-RKS-SHAVUOT-RUTH), and no Shabbat afternoon lines (R-AFTERNOON-DAY-N-SHABBAT)', () => {
  const sh24i = rowAt('2024-06-12', 'Shavuot', 'israel'), sh24d = rowAt('2024-06-12', 'Shavuot');
  it('Shavuot 12-Jun-2024 lists Megillat Ruth In Israel (qa10-3-a) and in the Diaspora (qa9-2-a)', () => {
    expect(lines(sh24i, 'israel')).toEqual(['Day 1', 'Haftarah Day 1', 'Megillat Ruth']);
    expect(lines(sh24d)).toEqual(['Day 1', 'Day 2 (Weekday)', 'Haftarah Day 1', 'Haftarah Day 2', 'Megillat Ruth']);
  });
  // b82's R-AFTERNOON-NEEDS-SHABBAT (no Shabbat among the row's days) also drops them on a Wed/Thu row, so the red turns
  // both off; R-AFTERNOON-DAY-N-SHABBAT alone decides a Sat/Sun row (a Shabbat, but not day 2)
  it('red (R-AFTERNOON-DAY-N-SHABBAT off, with R-AFTERNOON-NEEDS-SHABBAT): the Diaspora Wed/Thu row lists both "Shabbat afternoon Day 2 (Nasso …)" lines, as ours before; the Fri/Sat row lists them either way', () => {
    AFTERNOON_DAY_N_SHABBAT.on = false;
    AFTERNOON_NEEDS_SHABBAT.on = false;
    try {
      expect(lines(sh24d).filter((l) => l.startsWith('Shabbat afternoon'))).toHaveLength(2);
    } finally { AFTERNOON_DAY_N_SHABBAT.on = true; AFTERNOON_NEEDS_SHABBAT.on = true; }
    expect(lines(rowAt('2023-05-26', 'Shavuot')).filter((l) => l.startsWith('Shabbat afternoon'))).toHaveLength(2);
  });
  it('a Friday Shavuot lists none: 26-May-2023 In Israel (qa10-3-b, one day, no Shabbat among its days) and in the Diaspora (qa9-2-b), 22-May-2026 (b60)', () => {
    for (const [iso, loc] of [['2023-05-26', 'israel'], ['2023-05-26', 'diaspora'], ['2026-05-22', 'israel'], ['2026-05-22', 'diaspora']] as const) {
      expect(dayOfWeek(absFromIso(iso))).toBe(5);
      expect(lines(rowAt(iso, 'Shavuot', loc), loc)).not.toContain('Megillat Ruth');
    }
  });
  it('red (R-RKS-SHAVUOT-RUTH off: R-RKS-LATER-SHABBAT alone): no Ruth on 12-Jun-2024 in either locale, as ours before', () => {
    RKS_SHAVUOT_RUTH.on = false;
    try {
      expect(lines(sh24i, 'israel')).toEqual(['Day 1', 'Haftarah Day 1']);
      expect(lines(sh24d)).not.toContain('Megillat Ruth');
    } finally { RKS_SHAVUOT_RUTH.on = true; }
  });
});

describe('qa10: one rule over every "− year" holiday observation', () => {
  it.each(CANDIDATES)('%s: misses exactly the listed observations', (_name, f, misses) => {
    const got = OBS.filter(([, iso, label, loc, want]) => show(f(rowAt(iso, label, loc), loc)) !== want).map(([id]) => id);
    expect(got).toEqual(misses);
  });
  it('the feature that splits Rosh Hashanah and Yom Kippur: Ha\'azinu after Yom Kippur a year back (5782, 5783) or before it (5784, 5787)', () => {
    const after = (ykIso: string, loc: Locale) => show(parshaOn(nextShabbat(absFromIso(ykIso)), loc));
    expect(after('2021-09-16', 'diaspora')).toBe("Ha'azinu 18-Sep-2021");
    expect(after('2022-10-05', 'diaspora')).toBe("Ha'azinu 8-Oct-2022");
    expect(after('2023-09-25', 'diaspora')).toBe('-'); // Sukkot 30-Sep-2023
    expect(after('2026-09-21', 'israel')).toBe('-'); // Sukkot 26-Sep-2026
  });
  it('red (Yom Kippur out of R-YEAR-AWE-AFTER-YK): qa8 1 and qa9 1 keep Yom Kippur', () => {
    without('Yom Kippur', () => {
      expect(show(selected(rowAt('2023-09-25', 'Yom Kippur'), 'diaspora'))).toBe('Yom Kippur 5-Oct-2022');
      expect(show(selected(rowAt('2022-10-05', 'Yom Kippur'), 'diaspora'))).toBe('Yom Kippur 16-Sep-2021');
    });
  });
  it('red (the first parsha row after Yom Kippur however far, not the Shabbat right after): qa7 would select B\'reisheet', () => {
    const yk = absFromIso('2023-09-25');
    const first = pickerRows(yk + 1, yk + 30, 'diaspora', 'all').find((r) => r.kind === 'parsha');
    expect(show(first)).toBe("B'reisheet 14-Oct-2023"); // yet qa7 kept Yom Kippur 25-Sep-2023
  });
  it('the settling capture in tt-ebpm, made in qa11 (picker-qa11): Fast of Gedalia 28-Sep-2022 selects Ha\'azinu 18-Sep-2021, so the set is the Ten Days; Fast of Gedalia 9-Sep-2021 with it out (the Rosh Hashanah/Yom Kippur set, our prediction here)', () => {
    const g = rowAt('2022-09-28', 'Fast of Gedalia');
    const r = pickerRange(CLOCK, -3);
    expect(pickerRows(r.from, r.to, 'diaspora', 'all').some((x) => x.key === g.key)).toBe(true);
    expect(press(g)).toBe("20-Aug.-2020..29-Sept.-2022 | Ha'azinu 18-Sep-2021");
    expect(without('Fast of Gedalia', () => press(g))).toBe('20-Aug.-2020..29-Sept.-2022 | Fast of Gedalia 9-Sep-2021');
  });
  it('"+ year" is untouched (qa3 f): Rosh Hashanah 2-Oct-2027 → Rosh Hashanah 21-Sep-2028', () => {
    const s = stepYear(CLOCK, rowAt('2027-10-02', 'Rosh Hashanah'), 1, 'diaspora');
    expect([s.centre, s.select]).toEqual([absFromIso('2028-09-21'), absFromIso('2028-09-21')]);
  });
});
