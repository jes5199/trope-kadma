/**
 * Reference batch qa15 (2026-12-10: tt-handoff/shots/qa15/README.txt, SHA256SUMS verified; the shots read). TT6 6.0.422 under
 * Wine, clock 12/10/2026, Diaspora, All Readings, Annual. Picker only, no audio. Settles tt-418h (1).
 *
 * 1. Fresh launch, "− year" ×4 (6-Sept.-2021..16-Oct.-2023), list scrolled to the top (qa15-1-before-select), Rosh Hashanah
 *    7-Sep-2021/8-Sep-2021 clicked (qa15-1-selected), "+ year" once (qa15-1-after-plus-year, the same bytes at 8 s and 28 s):
 *    the range UNCHANGED, 6-Sept.-2021..16-Oct.-2023; Ha'azinu 8-Oct-2022 selected ("Torah readings (Ha'azinu)", Shabbat,
 *    Details DEU32:1-32:6 ...), the list scrolled to the 2022 Tishrei rows. Its top and bottom (list-top, list-bottom) are
 *    Rosh Hashanah 7-Sep-2021 and B'reisheet 14-Oct-2023, Rosh Chodesh Heshvan 15-Oct-2023/16-Oct-2023.
 *
 * (a) R-YEAR-AWE-PLUS (picker.ts stepYear): R-YEAR-AWE-AFTER-YK applies to "+ year" too. We predicted Rosh Hashanah
 *     26-Sep-2022 (the rule "− year" only): red below.
 * (b) The range: the press centres on the same-label row a year on, Rosh Hashanah 26-Sep-2022, which is exactly the
 *     centre of the "− year" ×4 range (that range came from R-YEAR-AWE-AFTER-YK's "− year" off Rosh Hashanah 16-Sep-2023,
 *     centred on the same row). So the range "does not change" under the existing rule; no "keep the range when the target
 *     is already listed" rule is needed, and the data refutes one: every "− year" from a fresh launch selects a row inside
 *     the old range and still re-centres (qa3 2, qa6, qa13 below).
 */
import { parseSedrot, type SedrotReading } from '../../src/core/catalog/sedrot';
import { absFromIso } from '../../src/core/calendar/hebrew';
import {
  AWE_PLUS, initialRow, pickerRange, pickerRows, rangeAround, rangeLabel, rowOptions, stepYear, type PickerRow,
} from '../../src/core/calendar/picker';
import { readData } from '../helpers/data';

const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const byName = new Map<string, SedrotReading>(sedrot.map((r) => [r.name, r]));
const CLOCK = absFromIso('2026-12-10');
const show = (r: PickerRow | undefined) => (r ? `${r.label} ${r.dates}` : '-');
const range = (from: number, to: number) => `${rangeLabel(from)}..${rangeLabel(to)}`;
const rowAt = (iso: string, label: string) => {
  const c = absFromIso(iso);
  const r = pickerRows(c - 400, c + 400, 'diaspora', 'all').find((x) => x.label === label && x.abs === c);
  if (!r) throw new Error(`no ${label} row on ${iso}`);
  return r;
};
/** One press of `delta` from `row`: the range and the row the list selects. */
const press = (row: PickerRow, delta: number) => {
  const s = stepYear(CLOCK, row, delta, 'diaspora');
  const r = rangeAround(s.centre), rows = pickerRows(r.from, r.to, 'diaspora', 'all');
  return `${range(r.from, r.to)} | ${show(rows[initialRow(rows, s.select)])}`;
};
const plusOff = <T>(f: () => T): T => { AWE_PLUS.on = false; try { return f(); } finally { AWE_PLUS.on = true; } };
const groups = (r: PickerRow) => rowOptions(r, byName.get(r.reading)!, 'diaspora').groups.map((g) => [g.title, g.items.map((i) => i.label)]);

describe('qa15 item 1: "+ year" from Rosh Hashanah 7-Sep-2021 in the "− year" ×4 range (Diaspora)', () => {
  const rh = rowAt('2021-09-07', 'Rosh Hashanah');
  const r4 = pickerRange(CLOCK, -4);
  const rows4 = pickerRows(r4.from, r4.to, 'diaspora', 'all').map(show);
  it('positive control: the range 6-Sept.-2021..16-Oct.-2023, first row Rosh Hashanah 7-Sep-2021, last B\'reisheet 14-Oct-2023 and Rosh Chodesh Heshvan (qa15-1-before-select, list-bottom)', () => {
    expect(range(r4.from, r4.to)).toBe('6-Sept.-2021..16-Oct.-2023');
    expect(rows4[0]).toBe('Rosh Hashanah 7-Sep-2021/8-Sep-2021');
    expect(rows4.slice(-2)).toEqual(["B'reisheet 14-Oct-2023", 'Rosh Chodesh Heshvan 15-Oct-2023/16-Oct-2023']);
    expect(show(rh)).toBe(rows4[0]);
  });
  it('the press: 6-Sept.-2021..16-Oct.-2023 unchanged, Ha\'azinu 8-Oct-2022 selected (qa15-1-after-plus-year)', () => {
    expect(press(rh, 1)).toBe("6-Sept.-2021..16-Oct.-2023 | Ha'azinu 8-Oct-2022");
    expect(stepYear(CLOCK, rh, 1, 'diaspora')).toEqual({ centre: absFromIso('2022-09-26'), select: absFromIso('2022-10-08') });
    expect(r4.centre).toBe(absFromIso('2022-09-26'));
  });
  it('Ha\'azinu 8-Oct-2022\'s options as shown, and the rows in view (Rosh Hashanah 26-Sep-2022 .. Lech L\'cha 5-Nov-2022)', () => {
    expect(groups(rowAt('2022-10-08', "Ha'azinu"))).toEqual([["Torah readings (Ha'azinu)", ['Shabbat', "Shabbat afternoon (V'zot Hab'brachah)",
      'Weekday - Ashkenazim', 'Weekday - Sephardim']], ["Haftarah readings (Ha'azinu)", ['Haftarah']]]);
    const i = rows4.indexOf('Rosh Hashanah 26-Sep-2022/27-Sep-2022');
    expect(rows4.slice(i, i + 14)).toEqual(['Rosh Hashanah 26-Sep-2022/27-Sep-2022', 'Fast of Gedalia 28-Sep-2022', 'Vayeilech 1-Oct-2022',
      'Yom Kippur 5-Oct-2022', "Ha'azinu 8-Oct-2022", 'Sukkot 10-Oct-2022 > 15-Oct-2022', 'Hoshana Rabbah 16-Oct-2022',
      "Sh'mini Atzeret 17-Oct-2022", 'Simchat Torah 18-Oct-2022', "B'reisheet 22-Oct-2022", 'Rosh Chodesh Heshvan 25-Oct-2022/26-Oct-2022',
      'Noach 29-Oct-2022', "Lech L'cha 5-Nov-2022", expect.any(String)]);
  });
  it('red (R-YEAR-AWE-PLUS off, our prediction): Rosh Hashanah 26-Sep-2022 selected; the range the same', () => {
    expect(plusOff(() => press(rh, 1))).toBe('6-Sept.-2021..16-Oct.-2023 | Rosh Hashanah 26-Sep-2022/27-Sep-2022');
  });
  it('control: "+ year" into a year whose Shabbat after Yom Kippur is Sukkot keeps the label (qa3 f: Rosh Hashanah 2-Oct-2027 -> 21-Sep-2028)', () => {
    expect(press(rowAt('2027-10-02', 'Rosh Hashanah'), 1)).toBe('2-Sept.-2027..11-Oct.-2029 | Rosh Hashanah 21-Sep-2028/22-Sep-2028');
    expect(plusOff(() => press(rowAt('2027-10-02', 'Rosh Hashanah'), 1))).toBe('2-Sept.-2027..11-Oct.-2029 | Rosh Hashanah 21-Sep-2028/22-Sep-2028');
  });
});

describe('qa15 (b): no "keep the range when the target is already listed" rule', () => {
  it('"− year" from a fresh launch (presses 1-6, all observed: qa3 2, qa6, qa13): five select a row inside the old range, and every one re-centres', () => {
    let centre = CLOCK, select = CLOCK;
    const inside: boolean[] = [], seen: string[] = [];
    for (let k = 0; k < 6; k++) {
      const r = rangeAround(centre), rows = pickerRows(r.from, r.to, 'diaspora', 'all');
      ({ centre, select } = stepYear(centre, rows[initialRow(rows, select)], -1, 'diaspora'));
      const n = rangeAround(centre);
      inside.push(select >= r.from && select <= r.to);
      expect(range(n.from, n.to), `press ${k + 1}: re-centred`).not.toBe(range(r.from, r.to));
      seen.push(range(n.from, n.to));
    }
    // press 3 (Rosh Chodesh Kislev 1-Dec-2024 -> Rosh Hashanah 16-Sep-2023, R-YEAR-RC-NO-DATE) is the one that leaves the range
    expect(inside).toEqual([true, true, false, true, true, true]);
    expect(seen).toEqual(['20-Nov.-2024..30-Dec.-2026', '2-Nov.-2023..11-Dec.-2025', '27-Aug.-2022..5-Oct.-2024', '6-Sept.-2021..16-Oct.-2023',
      '29-Aug.-2020..8-Oct.-2022', '7-Sept.-2019..16-Oct.-2021']);
  });
});
