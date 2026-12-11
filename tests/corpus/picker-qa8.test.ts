/**
 * Reference batch qa8 (2026-12-10: tt-handoff/shots/qa8/README.txt, SHA256SUMS verified; the shots read). TT6 6.0.422 under
 * Wine, clock 12/10/2026, Diaspora, All Readings, Annual. Picker only, no audio. Settles tt-n3ht with qa7.
 *
 * 1. Fresh launch, "− year" ×2, Yom Kippur 12-Oct-2024 selected, "− year" (qa8-1-pre: 4-Sept.-2022..13-Oct.-2024, Yom Kippur
 *    25-Sep-2023 selected: qa7 again). That row clicked (qa8-1-a, "Shacharit-Holiday Melody"), "− year" once (qa8-1-b):
 *    14-Sept.-2021..24-Oct.-2023 (centre 4-Oct-2022, 9 Tishrei 5783), Ha'azinu 8-Oct-2022 selected ("Shabbat"), NOT
 *    Yom Kippur 5-Oct-2022.
 * 2. Fresh launch, "− year" ×4 (6-Sept.-2021..16-Oct.-2023), the row Pesach 16-Apr-2022 > 23-Apr-2022 clicked (qa8-2-a, a
 *    Shabbat, "Diaspora - Day 1 (Shabbat)"), "− year" once (qa8-2-b): 8-Mar.-2020..17-Apr.-2022 (centre 28-Mar-2021, the
 *    Pesach row's first day), Pesach 28-Mar-2021 > 4-Apr-2021 selected ("Diaspora - Day 1 (Weekday)").
 *
 * The rules (picker.ts stepYear), fitted with qa7 (Shabbat Yom Kippur keeps its label, centre on its eve), qa6 (Shabbat Rosh
 * Hashanah → Ha'azinu, centre on Rosh Hashanah), b60 (a Shabbat Rosh Hashanah whose year back is a Shabbat keeps it) and b17
 * (Chanukah keeps it, centre 25 Kislev):
 *  - R-YEAR-YK-EVE: a step landing on Yom Kippur centres on 9 Tishrei (both Yom Kippur presses); every other holiday on its
 *    first day (Pesach here, Rosh Hashanah, Chanukah).
 *  - R-YEAR-HOLIDAY-WEEK-PARSHA: "− year" from a holiday with no parsha row on its days selects the parsha of its week a year
 *    back: a Shabbat holiday's NEXT Shabbat parsha (Rosh Hashanah 5784 → Ha'azinu; Yom Kippur 5785's next Shabbat is Sukkot
 *    and Pesach 5782's is its eighth day: none, they keep their label); a holiday with no Shabbat among its days, the
 *    parsha of the Shabbat before it in the same Hebrew year (Yom Kippur 25-Sep-2023, a Monday → Ha'azinu 23-Sep-2023 →
 *    Ha'azinu 8-Oct-2022). qa9 replaced that branch: the parsha row on the Shabbat of the same-label row's week a year
 *    back (R-YEAR-WEEKDAY-HOLIDAY-NEXT-SHABBAT, picker-qa9.test.ts); qa8 1 holds under both. qa10 replaced both branches
 *    with R-YEAR-AWE-AFTER-YK (picker-qa10.test.ts): every observation here holds under it.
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
const fmt = (centre: number, row: PickerRow) => {
  const r = rangeAround(centre);
  return `${rangeLabel(r.from)}..${rangeLabel(r.to)} | ${row.label} ${row.dates}`;
};
/** One press from `row`: the range and the row the list selects. */
const press = (row: PickerRow, delta = -1) => {
  const s = stepYear(CLOCK, row, delta, 'diaspora');
  const r = rangeAround(s.centre), rows = pickerRows(r.from, r.to, 'diaspora', 'all');
  return fmt(s.centre, rows[initialRow(rows, s.select)]);
};
const lines = (r: PickerRow) => rowOptions(r, byName.get(r.reading)!, 'diaspora').groups.flatMap((g) => g.items.map((i) => i.label));
/** R-YEAR-AWE-AFTER-YK (picker-qa10, which replaced the two branches this file fitted) with one label taken out. */
const without = <T>(label: 'Rosh Hashanah' | 'Yom Kippur', f: () => T): T => {
  const has = AWE_ROWS.has;
  AWE_ROWS.has = (r) => r.label !== label && has(r);
  try { return f(); } finally { AWE_ROWS.has = has; }
};

describe('qa8 item 1: "− year" from Yom Kippur 25-Sep-2023, a Monday', () => {
  const yk = rowAt('2023-09-25', 'Yom Kippur');
  it('positive control: the start state is qa7\'s press (qa8-1-pre), and the row is a Monday opening on "Shacharit-Holiday Melody" (qa8-1-a)', () => {
    expect(press(rowAt('2024-10-12', 'Yom Kippur'))).toBe('4-Sept.-2022..13-Oct.-2024 | Yom Kippur 25-Sep-2023');
    expect(dayOfWeek(yk.abs!)).toBe(1);
    expect(lines(yk)[0]).toBe('Shacharit-Holiday Melody');
  });
  it('the press: 14-Sept.-2021..24-Oct.-2023, Ha\'azinu 8-Oct-2022 selected (qa8-1-b)', () => {
    expect(press(yk)).toBe("14-Sept.-2021..24-Oct.-2023 | Ha'azinu 8-Oct-2022");
  });
  it('the rows the shot shows around the selection, and Ha\'azinu\'s list (qa8-1-b)', () => {
    const r = rangeAround(absFromIso('2022-10-04'));
    const rs = pickerRows(r.from, r.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`);
    const i = rs.indexOf("Ha'azinu 8-Oct-2022");
    expect(rs.slice(i - 4, i + 5)).toEqual(['Rosh Hashanah 26-Sep-2022/27-Sep-2022', 'Fast of Gedalia 28-Sep-2022', 'Vayeilech 1-Oct-2022',
      'Yom Kippur 5-Oct-2022', "Ha'azinu 8-Oct-2022", 'Sukkot 10-Oct-2022 > 15-Oct-2022', 'Hoshana Rabbah 16-Oct-2022',
      "Sh'mini Atzeret 17-Oct-2022", 'Simchat Torah 18-Oct-2022']);
    expect(lines(rowAt('2022-10-08', "Ha'azinu"))).toEqual(['Shabbat', "Shabbat afternoon (V'zot Hab'brachah)", 'Weekday - Ashkenazim',
      'Weekday - Sephardim', 'Haftarah']);
  });
  it('the feature: Yom Kippur 5784\'s week opens on Shabbat Ha\'azinu 23-Sep-2023, in the same Hebrew year', () => {
    const r = pickerRows(absFromIso('2023-09-16'), absFromIso('2023-09-25'), 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`);
    expect(r).toEqual(['Rosh Hashanah 16-Sep-2023/17-Sep-2023', 'Fast of Gedalia 18-Sep-2023', "Ha'azinu 23-Sep-2023", 'Yom Kippur 25-Sep-2023']);
  });
  it('red (R-YEAR-AWE-AFTER-YK without Yom Kippur; was the weekday branch): the same-label row, Yom Kippur 5-Oct-2022, as ours gave', () => {
    expect(without('Yom Kippur', () => press(yk))).toBe('14-Sept.-2021..24-Oct.-2023 | Yom Kippur 5-Oct-2022');
  });
  it('red (R-YEAR-YK-EVE): centred on the row instead, the range is a day late: 15-Sept.-2021..25-Oct.-2023', () => {
    const r = rangeAround(absFromIso('2022-10-05'));
    expect(`${rangeLabel(r.from)}..${rangeLabel(r.to)}`).toBe('15-Sept.-2021..25-Oct.-2023');
  });
});

describe('qa8 item 2: "− year" from Pesach 16-Apr-2022, a Shabbat', () => {
  const pesach = rowAt('2022-04-16', 'Pesach');
  it('positive control: four presses from a fresh launch list it (6-Sept.-2021..16-Oct.-2023); a Shabbat opening on "Diaspora - Day 1 (Shabbat)" (qa8-2-a)', () => {
    const r = pickerRange(CLOCK, -4);
    expect(`${rangeLabel(r.from)}..${rangeLabel(r.to)}`).toBe('6-Sept.-2021..16-Oct.-2023');
    expect(pickerRows(r.from, r.to, 'diaspora', 'all').some((x) => x.key === pesach.key)).toBe(true);
    expect(pesach.dates).toBe('16-Apr-2022 > 23-Apr-2022');
    expect(dayOfWeek(pesach.abs!)).toBe(SHABBAT);
    expect(lines(pesach)[0]).toBe('Diaspora - Day 1 (Shabbat)');
  });
  it('the press: 8-Mar.-2020..17-Apr.-2022, Pesach 28-Mar-2021 > 4-Apr-2021 selected (qa8-2-b)', () => {
    expect(press(pesach)).toBe('8-Mar.-2020..17-Apr.-2022 | Pesach 28-Mar-2021 > 4-Apr-2021');
  });
  it('the list qa8-2-b shows for Pesach 2021 (its first thirteen lines; it scrolls on)', () => {
    expect(lines(rowAt('2021-03-28', 'Pesach')).slice(0, 13)).toEqual(['Diaspora - Day 1 (Weekday)', 'Diaspora - Day 2',
      'Diaspora - Intermed. Day 1 (except Shabbat)', 'Diaspora - Intermed. Day 2 (except Sunday)', 'Diaspora - Intermed. Day 3 (exc. Mon. or Shab.)',
      'Diaspora - Intermed. Day 4', 'Diaspora - Day 7 (Shabbat)', 'Diaspora - Day 8 (Weekday)', "Shabbat afternoon (Sh'mini)",
      'Haftarah: Pesach Day 1', 'Haftarah: Pesach Day 2', 'Haftarah: Pesach Day 7 - Diaspora', 'Haftarah: Pesach Day 8']);
  });
  it('the feature: Pesach 5782\'s next Shabbat, 23-Apr-2022, is its own eighth day (no parsha row), though its list names the coming parsha', () => {
    expect(pickerRows(absFromIso('2022-04-23'), absFromIso('2022-04-23'), 'diaspora', 'all').filter((r) => r.kind === 'parsha')).toEqual([]);
    expect(lines(pesach)).toContain('Shabbat afternoon (Acharei)');
  });
  it('red: R-YEAR-SHABBAT-HOLIDAY as it stood (the first parsha row after the holiday) (Acharei 30-Apr-2022) gives Acharei+K\'doshim 24-Apr-2021, ours before qa8', () => {
    const r = pickerRows(pesach.abs!, pesach.abs! + 30, 'diaspora', 'all').find((x) => x.kind === 'parsha')!;
    expect(`${r.label} ${r.dates}`).toBe('Acharei 30-Apr-2022');
    const s = stepYear(CLOCK, r, -1, 'diaspora'), g = rangeAround(s.centre), rows = pickerRows(g.from, g.to, 'diaspora', 'all');
    expect(`${rows[initialRow(rows, s.select)].label} ${rows[initialRow(rows, s.select)].dates}`).toBe("Acharei+K'doshim 24-Apr-2021");
  });
});

describe('qa8: the older picker observations under the new rules', () => {
  it('qa6: Rosh Hashanah 16-Sep-2023 → Ha\'azinu 8-Oct-2022, centred on Rosh Hashanah 26-Sep-2022 (no eve)', () => {
    expect(press(rowAt('2023-09-16', 'Rosh Hashanah'))).toBe("6-Sept.-2021..16-Oct.-2023 | Ha'azinu 8-Oct-2022");
  });
  it('red (R-YEAR-AWE-AFTER-YK without Rosh Hashanah; was the Shabbat branch): qa6 selects Rosh Hashanah 26-Sep-2022', () => {
    expect(without('Rosh Hashanah', () => press(rowAt('2023-09-16', 'Rosh Hashanah')))).toBe('6-Sept.-2021..16-Oct.-2023 | Rosh Hashanah 26-Sep-2022/27-Sep-2022');
  });
  it('b60 (a Shabbat Rosh Hashanah whose year back is a Shabbat) and b17 (Chanukah, with Vayeishev on its Shabbat) keep their label', () => {
    expect(press(rowAt('2027-10-02', 'Rosh Hashanah'))).toMatch(/\| Rosh Hashanah 12-Sep-2026\//);
    expect(press(rowAt('2026-12-05', 'Chanukah'))).toMatch(/\| Chanukah 15-Dec-2025/);
  });
  it('qa9 answered the questions this file asked: Yom Kippur 5-Oct-2022 −year selects Ha\'azinu 18-Sep-2021 (picker-qa9; the weekday branch now reads the same-label row\'s week a year back)', () => {
    expect(press(rowAt('2022-10-05', 'Yom Kippur'))).toBe("26-Aug.-2020..5-Oct.-2022 | Ha'azinu 18-Sep-2021");
  });
});
