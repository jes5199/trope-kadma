/**
 * Reference batch qa9 (2026-12-10: tt-handoff/shots/qa9/README.txt, SHA256SUMS verified; the shots read). TT6 6.0.422 under
 * Wine, clock 12/10/2026, Diaspora, All Readings, Annual. Picker only, no audio. Tests the weekday branch of
 * R-YEAR-HOLIDAY-WEEK-PARSHA, which rested on qa8 item 1 alone (tt-08me).
 *
 * 1. Fresh launch, "− year" ×2, Yom Kippur 12-Oct-2024, "− year", Yom Kippur 25-Sep-2023, "− year" (qa9-1-pre:
 *    14-Sept.-2021..24-Oct.-2023, Ha'azinu 8-Oct-2022: qa8 1 again). Yom Kippur 5-Oct-2022 (a Wednesday) clicked (qa9-1-a),
 *    "− year" once (qa9-1-b): 26-Aug.-2020..5-Oct.-2022 (centre 15-Sep-2021, Yom Kippur 5782's eve), Ha'azinu 18-Sep-2021
 *    selected ("Shabbat"). Ours predicted Vayeilech 11-Sep-2021 (the parsha of the Shabbat before the source, a year back).
 * 2. Fresh launch, "− year" ×2 (2-Nov.-2023..11-Dec.-2025), Shavuot 12-Jun-2024/13-Jun-2024 (Wed/Thu) clicked (qa9-2-a),
 *    "− year" once (qa9-2-b): 6-May-2022..14-June-2024 (centre 26-May-2023, Shavuot's first day), Shavuot
 *    26-May-2023/27-May-2023 selected ("Day 1"): it keeps its label.
 *
 * The rule (picker.ts stepYear, R-YEAR-WEEKDAY-HOLIDAY-NEXT-SHABBAT, the weekday branch of R-YEAR-HOLIDAY-WEEK-PARSHA): a
 * holiday none of whose days is a Shabbat, "− year", selects the parsha row on the Shabbat of the SAME-LABEL ROW'S week a
 * year back (the first Shabbat on or after its first day), unless that Shabbat is one of that row's days (then the label
 * stays). It fits qa8 1 (Yom Kippur 5-Oct-2022 Wed → Ha'azinu 8-Oct-2022), qa9 1 (Yom Kippur 16-Sep-2021 Thu → Ha'azinu
 * 18-Sep-2021) and qa9 2 (Shavuot 26/27-May-2023, Fri/Sat: its Shabbat is its second day). Candidates ruled out by the
 * data: the source's Shabbat before (qa9 1, qa9 2), the source's Shabbat after (qa8 1: Sukkot; qa9 2: Nasso), the next
 * parsha row after the same-label row however far (qa9 2: Nasso 3-Jun-2023). The Shabbat branch (qa6, qa7, qa8 2, b60)
 * stays source-side: the target-side Shabbat would send qa6 to Vayeilech 1-Oct-2022.
 * qa10 refuted the rule's three predictions; R-YEAR-AWE-AFTER-YK (picker-qa10.test.ts) replaced it. Both qa9 items hold.
 */
import { parseSedrot, type SedrotReading } from '../../src/core/catalog/sedrot';
import { absFromIso, dayOfWeek, SHABBAT } from '../../src/core/calendar/hebrew';
import {
  initialRow, pickerRange, pickerRows, rangeAround, rangeLabel, rowOptions, stepYear, AWE_ROWS, type PickerRow,
} from '../../src/core/calendar/picker';
import { readData } from '../helpers/data';

const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const byName = new Map<string, SedrotReading>(sedrot.map((r) => [r.name, r]));
const CLOCK = absFromIso('2026-12-10');
const rowAt = (iso: string, label: string) => {
  const c = absFromIso(iso);
  const r = pickerRows(c - 400, c + 400, 'diaspora', 'all').find((x) => x.label === label && x.abs === c);
  if (!r) throw new Error(`no ${label} row on ${iso}`);
  return r;
};
const press = (row: PickerRow, delta = -1) => {
  const s = stepYear(CLOCK, row, delta, 'diaspora');
  const r = rangeAround(s.centre), rows = pickerRows(r.from, r.to, 'diaspora', 'all'), sel = rows[initialRow(rows, s.select)];
  return `${rangeLabel(r.from)}..${rangeLabel(r.to)} | ${sel.label} ${sel.dates}`;
};
const lines = (r: PickerRow) => rowOptions(r, byName.get(r.reading)!, 'diaspora').groups.flatMap((g) => g.items.map((i) => i.label));
const listed = (from: string, to: string) =>
  pickerRows(absFromIso(from), absFromIso(to) + 1, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`); // through `to`
/** R-YEAR-AWE-AFTER-YK (picker-qa10, which replaced the weekday branch this file fitted) without Yom Kippur. */
const withoutWeekday = <T>(f: () => T): T => {
  const has = AWE_ROWS.has;
  AWE_ROWS.has = (r) => r.label !== 'Yom Kippur' && has(r);
  try { return f(); } finally { AWE_ROWS.has = has; }
};

describe('qa9 item 1: "− year" from Yom Kippur 5-Oct-2022, a Wednesday', () => {
  const yk = rowAt('2022-10-05', 'Yom Kippur');
  it('positive control: the start state is qa8 1\'s press (qa9-1-pre), and the row is a Wednesday (qa9-1-a)', () => {
    expect(press(rowAt('2023-09-25', 'Yom Kippur'))).toBe("14-Sept.-2021..24-Oct.-2023 | Ha'azinu 8-Oct-2022");
    expect(dayOfWeek(yk.abs!)).toBe(3);
    expect(lines(yk)[0]).toBe('Shacharit-Holiday Melody');
  });
  it('the press: 26-Aug.-2020..5-Oct.-2022, Ha\'azinu 18-Sep-2021 selected (qa9-1-b)', () => {
    expect(press(yk)).toBe("26-Aug.-2020..5-Oct.-2022 | Ha'azinu 18-Sep-2021");
  });
  it('the rows qa9-1-b shows (Rosh Hashanah 5782 .. Noach), and Ha\'azinu\'s list', () => {
    expect(listed('2021-09-07', '2021-10-09')).toEqual(['Rosh Hashanah 7-Sep-2021/8-Sep-2021', 'Fast of Gedalia 9-Sep-2021',
      'Vayeilech 11-Sep-2021', 'Yom Kippur 16-Sep-2021', "Ha'azinu 18-Sep-2021", "V'zot Hab'rachah Mon,Thu+Shab from 20-Sep-2021",
      'Sukkot 21-Sep-2021 > 26-Sep-2021', 'Hoshana Rabbah 27-Sep-2021', "Sh'mini Atzeret 28-Sep-2021", 'Simchat Torah 29-Sep-2021',
      "B'reisheet 2-Oct-2021", 'Rosh Chodesh Heshvan 6-Oct-2021/7-Oct-2021', 'Noach 9-Oct-2021']);
    expect(lines(rowAt('2021-09-18', "Ha'azinu"))).toEqual(['Shabbat', "Shabbat afternoon (V'zot Hab'brachah)", 'Weekday - Ashkenazim',
      'Weekday - Sephardim', 'Haftarah']);
  });
  it('the feature: Yom Kippur 5782 (16-Sep-2021) is a Thursday; the Shabbat of its week, 18-Sep-2021, is Ha\'azinu', () => {
    expect(dayOfWeek(absFromIso('2021-09-16'))).toBe(4);
    expect(listed('2021-09-18', '2021-09-18')).toEqual(["Ha'azinu 18-Sep-2021"]);
  });
  it('red (the rule as qa8 left it: the Shabbat before the source, a year back): Vayeilech 11-Sep-2021', () => {
    // the source's Shabbat before is Vayeilech 1-Oct-2022; the parsha rule (b22) alone takes it to Vayeilech 11-Sep-2021
    // (qa13 put Ten-Days parsha rows under R-YEAR-AWE-AFTER-YK, so the parsha rule is taken here without it)
    const v = rowAt('2022-10-01', 'Vayeilech');
    const has = AWE_ROWS.has;
    AWE_ROWS.has = (x) => x.kind !== 'parsha' && has(x);
    const s = (() => { try { return stepYear(CLOCK, v, -1, 'diaspora'); } finally { AWE_ROWS.has = has; } })();
    const r = rangeAround(s.centre), rows = pickerRows(r.from, r.to, 'diaspora', 'all');
    expect(`${rows[initialRow(rows, s.select)].label} ${rows[initialRow(rows, s.select)].dates}`).toBe('Vayeilech 11-Sep-2021');
  });
  it('red (the weekday branch out): the same-label row, Yom Kippur 16-Sep-2021', () => {
    expect(withoutWeekday(() => press(yk))).toBe('26-Aug.-2020..5-Oct.-2022 | Yom Kippur 16-Sep-2021');
  });
});

describe('qa9 item 2: "− year" from Shavuot 12-Jun-2024, a Wednesday', () => {
  const sh = rowAt('2024-06-12', 'Shavuot');
  it('positive control: two presses from a fresh launch list it (2-Nov.-2023..11-Dec.-2025); a Wed/Thu row (qa9-2-a)', () => {
    const r = pickerRange(CLOCK, -2);
    expect(`${rangeLabel(r.from)}..${rangeLabel(r.to)}`).toBe('2-Nov.-2023..11-Dec.-2025');
    expect(pickerRows(r.from, r.to, 'diaspora', 'all').some((x) => x.key === sh.key)).toBe(true);
    expect(sh.dates).toBe('12-Jun-2024/13-Jun-2024');
    expect([dayOfWeek(sh.abs!), dayOfWeek(sh.abs! + 1)]).toEqual([3, 4]);
  });
  it('the press: 6-May-2022..14-June-2024, Shavuot 26-May-2023/27-May-2023 selected, its list as qa9-2-b shows', () => {
    expect(press(sh)).toBe('6-May-2022..14-June-2024 | Shavuot 26-May-2023/27-May-2023');
    expect(lines(rowAt('2023-05-26', 'Shavuot'))).toEqual(['Day 1', 'Day 2 (Shabbat)', 'Shabbat afternoon Day 2 (Nasso: Num 4:21-4:33)',
      'Shabbat afternoon Day 2 (Nasso: Num 4:21-4:37)', 'Haftarah Day 1', 'Haftarah Day 2']);
  });
  it('the rows qa9-2-b shows around the selection', () => {
    expect(listed('2023-05-13', '2023-06-10')).toEqual(["B'har+B'chukotai 13-May-2023", "B'midbar 20-May-2023",
      'Rosh Chodesh Sivan 21-May-2023', 'Shavuot 26-May-2023/27-May-2023', 'Nasso 3-Jun-2023', "B'ha'alotcha 10-Jun-2023"]);
  });
  it('the feature: Shavuot 5783\'s week Shabbat is its own second day (Diaspora); the source\'s Shabbats were B\'midbar and Nasso', () => {
    expect(dayOfWeek(absFromIso('2023-05-27'))).toBe(SHABBAT);
    expect(listed('2024-06-08', '2024-06-15').filter((x) => !/^Shavuot/.test(x))).toEqual(["B'midbar 8-Jun-2024", 'Nasso 15-Jun-2024']);
  });
  it('red (the rule as qa8 left it): B\'midbar 20-May-2023, the Shabbat before the source a year back', () => {
    const b = rowAt('2024-06-08', "B'midbar");
    const s = stepYear(CLOCK, b, -1, 'diaspora'), r = rangeAround(s.centre), rows = pickerRows(r.from, r.to, 'diaspora', 'all');
    expect(`${rows[initialRow(rows, s.select)].label} ${rows[initialRow(rows, s.select)].dates}`).toBe("B'midbar 20-May-2023");
  });
});

describe('qa9: one weekday-branch rule over every -year picker observation', () => {
  it('qa8 1 (Yom Kippur 25-Sep-2023, Mon → Ha\'azinu 8-Oct-2022) still holds, and is the target side too (Yom Kippur 5-Oct-2022\'s Shabbat)', () => {
    expect(press(rowAt('2023-09-25', 'Yom Kippur'))).toBe("14-Sept.-2021..24-Oct.-2023 | Ha'azinu 8-Oct-2022");
    expect(withoutWeekday(() => press(rowAt('2023-09-25', 'Yom Kippur')))).toBe('14-Sept.-2021..24-Oct.-2023 | Yom Kippur 5-Oct-2022');
  });
  it('the Shabbat branch is unchanged: qa6, qa7, qa8 2, b60, b17', () => {
    expect(press(rowAt('2023-09-16', 'Rosh Hashanah'))).toBe("6-Sept.-2021..16-Oct.-2023 | Ha'azinu 8-Oct-2022");
    expect(press(rowAt('2024-10-12', 'Yom Kippur'))).toBe('4-Sept.-2022..13-Oct.-2024 | Yom Kippur 25-Sep-2023');
    expect(press(rowAt('2022-04-16', 'Pesach'))).toBe('8-Mar.-2020..17-Apr.-2022 | Pesach 28-Mar-2021 > 4-Apr-2021');
    expect(press(rowAt('2027-10-02', 'Rosh Hashanah'))).toMatch(/\| Rosh Hashanah 12-Sep-2026\//);
    expect(press(rowAt('2026-12-05', 'Chanukah'))).toMatch(/\| Chanukah 15-Dec-2025/);
  });
  it('its three predictions were refuted by qa10 (picker-qa10.test.ts, R-YEAR-AWE-AFTER-YK): Rosh Hashanah 26-Sep-2022 → Ha\'azinu 18-Sep-2021, Purim and Shavuot in Israel keep their label', () => {
    expect(press(rowAt('2022-09-26', 'Rosh Hashanah'))).toMatch(/\| Ha'azinu 18-Sep-2021$/);
    expect(press(rowAt('2024-03-24', 'Purim'))).toMatch(/\| Purim 7-Mar-2023$/);
    const c = absFromIso('2024-06-12');
    const shI = pickerRows(c - 10, c + 10, 'israel', 'all').find((x) => x.label === 'Shavuot')!;
    const s = stepYear(CLOCK, shI, -1, 'israel'), r = rangeAround(s.centre), rows = pickerRows(r.from, r.to, 'israel', 'all');
    expect(`${rows[initialRow(rows, s.select)].label} ${rows[initialRow(rows, s.select)].dates}`).toBe('Shavuot 26-May-2023');
  });
});
