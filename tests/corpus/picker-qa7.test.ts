/**
 * Reference batch qa7 (2026-12-10: tt-handoff/shots/qa7/README.txt, SHA256SUMS verified; both shots read). TT6 6.0.422 under
 * Wine, clock 12/10/2026, Diaspora, All Readings, Annual. Picker only, no audio. Settles tt-n3ht.
 *
 * A fresh launch, "− year" twice (2-Nov.-2023..11-Dec.-2025, qa6 press 02), the row Yom Kippur 12-Oct-2024 (a Shabbat)
 * clicked: its list opens on "Shabbat Yom Kippur-Shacharit-Holiday Melody" (qa7-1-a). "− year" once more (qa7-1-b):
 * 4-Sept.-2022..13-Oct.-2024, Yom Kippur 25-Sep-2023 selected ("Shacharit-Holiday Melody").
 *
 * R-YEAR-SHABBAT-HOLIDAY (qa6) predicted B'reisheet 14-Oct-2023 (the parsha rule from B'reisheet 26-Oct-2024, the first
 * parsha after). R-YEAR-HOLIDAY-WEEK-PARSHA (qa8, picker.ts stepYear) replaces it: a Shabbat holiday's step goes to the
 * parsha read on the NEXT Shabbat, and Yom Kippur 12-Oct-2024's next Shabbat is Sukkot, so it keeps its label.
 * R-YEAR-YK-EVE (qa8): the range centres on 24-Sep-2023, Yom Kippur's eve, a day before the row (was the known diff, tt-n3ht);
 * qa8 item 1 shows the same eve centre from a weekday Yom Kippur (picker-qa8.test.ts).
 *
 * Also reference b78 (README and the batch note): in a session whose last click was P'kudei 13-Mar-2027, four "− year" presses
 * gave 26-Feb.-2022..6-Apr.-2024, not the fresh launch's 6-Sept.-2021..16-Oct.-2023: the step follows the selected row.
 */
import { parseSedrot, type SedrotReading } from '../../src/core/catalog/sedrot';
import { absFromIso, dayOfWeek, SHABBAT } from '../../src/core/calendar/hebrew';
import {
  EVE_CENTRED, initialRow, pickerRows, rangeAround, rangeLabel, rowOptions, stepYear, type PickerRow,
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
/** From `row` selected in the range around `centre`, the presses: each state as "From..To | row dates". */
const presses = (centre: number, row: PickerRow, deltas: number[]) => deltas.map((d) => {
  const s = stepYear(centre, row, d, 'diaspora');
  centre = s.centre;
  const r = rangeAround(centre), rows = pickerRows(r.from, r.to, 'diaspora', 'all');
  row = rows[initialRow(rows, s.select)];
  return `${rangeLabel(r.from)}..${rangeLabel(r.to)} | ${row.label} ${row.dates}`;
});
const lines = (r: PickerRow) => rowOptions(r, byName.get(r.reading)!, 'diaspora').groups.flatMap((g) => g.items.map((i) => i.label));
/** A line that names the coming parsha's Shabbat afternoon: "Shabbat afternoon (X)" or "Mincha on Shabbat - … (X)". */
const parshaMincha = (r: PickerRow) => lines(r).some((l) => /^(Shabbat afternoon|Mincha on Shabbat)\b.*\([^)]*\)$/.test(l));

describe('qa7: "− year" from Yom Kippur 12-Oct-2024, a Shabbat (R-YEAR-HOLIDAY-WEEK-PARSHA, R-YEAR-YK-EVE)', () => {
  const yk = rowAt('2024-10-12', 'Yom Kippur');
  it('positive control: the start state, qa6 press 02 (2-Nov.-2023..11-Dec.-2025), lists Yom Kippur 12-Oct-2024, a Shabbat with no parsha row', () => {
    const r = rangeAround(absFromIso('2024-11-21'));
    expect(`${rangeLabel(r.from)}..${rangeLabel(r.to)}`).toBe('2-Nov.-2023..11-Dec.-2025');
    const rows = pickerRows(r.from, r.to, 'diaspora', 'all');
    expect(rows.some((x) => x.key === yk.key)).toBe(true);
    expect(dayOfWeek(yk.abs!)).toBe(SHABBAT);
    expect(rows.filter((x) => x.abs === yk.abs).map((x) => x.label)).toEqual(['Yom Kippur']);
    expect(lines(yk)[0]).toBe('Shabbat Yom Kippur-Shacharit-Holiday Melody'); // qa7-1-a, the first line, selected
  });
  // the fourteen lines each shot shows (the list scrolls on: the haftarot follow)
  const MINCHAH = ['Minchah-Standard Melody (Many Congregations)', 'Minchah-Standard Melody - Some Sephardim',
    'Minchah-Holiday Melody (Some Congregations)', 'Minchah-Standard Melody (Alt. Harlow Machzor and Lev Shalem)',
    'Minchah-Standard Melody (Alt. Machzor Hadash)', 'Minchah-Standard Melody (Mishk. Hanefesh)', 'Minchah-Standard Melody (Alt. Mishk. Hanefesh)',
    'Minchah (Alt. Gates of Rep. Std Melody)', 'Minchah (Alt. Gates of Rep. Holiday Melody)'];
  it('R-SHABBAT-FORM-REPLACES: Yom Kippur 12-Oct-2024 (Shabbat) lists the Shabbat forms, not the plain morning lines (qa7-1-a)', () => {
    expect(lines(yk).slice(0, 14)).toEqual(['Shabbat Yom Kippur-Shacharit-Holiday Melody', 'Shabbat Yom Kippur-Shacharit-Standard Melody',
      'Shabbat Yom Kippur-Shacharit-Some Sephardim-Std. Melody', 'Shabbat Shacharit Reform-Holiday Melody', 'Shabbat Shacharit Reform-Standard Melody',
      ...MINCHAH]);
  });
  it('control: Yom Kippur 25-Sep-2023 (a Monday) lists the plain morning lines and no Shabbat form (qa7-1-b)', () => {
    expect(lines(rowAt('2023-09-25', 'Yom Kippur')).slice(0, 14)).toEqual(['Shacharit-Holiday Melody', 'Shacharit-Standard Melody',
      'Shacharit-Some Sephardim-Standard Melody', 'Shacharit Reform Alt.-Holiday Melody', 'Shacharit Reform  Alt.-Standard Melody', ...MINCHAH]);
  });
  it('the press: Yom Kippur 25-Sep-2023 selected, as qa7-1-b shows', () => {
    expect(presses(absFromIso('2024-11-21'), yk, [-1])[0].split(' | ')[1]).toBe('Yom Kippur 25-Sep-2023');
    expect(dayOfWeek(absFromIso('2023-09-25'))).not.toBe(SHABBAT);
  });
  it('R-YEAR-YK-EVE (tt-n3ht): the shot\'s range 4-Sept.-2022..13-Oct.-2024, centred on 24-Sep-2023 (9 Tishrei 5784)', () => {
    expect(presses(absFromIso('2024-11-21'), yk, [-1])).toEqual(['4-Sept.-2022..13-Oct.-2024 | Yom Kippur 25-Sep-2023']);
  });
  it('red (R-YEAR-YK-EVE): with Yom Kippur out of EVE_CENTRED the range centres on the row, a day late (the old known diff)', () => {
    const set = EVE_CENTRED as Set<string>;
    set.delete('Yom Kippur');
    try {
      expect(presses(absFromIso('2024-11-21'), yk, [-1])).toEqual(['5-Sept.-2022..14-Oct.-2024 | Yom Kippur 25-Sep-2023']);
    } finally { set.add('Yom Kippur'); }
  });
  it('the shot\'s range lists the same rows as ours', () => {
    const list = (from: string, to: string) => pickerRows(absFromIso(from), absFromIso(to), 'diaspora', 'all').map((x) => x.key);
    expect(list('2022-09-04', '2024-10-13')).toEqual(list('2022-09-05', '2024-10-14'));
  });
  it('the feature: Rosh Hashanah 16-Sep-2023 lists a parsha\'s Shabbat afternoon (Ha\'azinu), Yom Kippur 12-Oct-2024 none', () => {
    const rh = rowAt('2023-09-16', 'Rosh Hashanah');
    expect(lines(rh).filter((l) => /\(Ha'azinu\)/.test(l))).toEqual(["Mincha on Shabbat - Ashkenazim (Ha'azinu)", "Mincha on Shabbat - Sephardim (Ha'azinu)"]);
    expect(parshaMincha(rh)).toBe(true);
    expect(parshaMincha(yk)).toBe(false);
  });
  it('the feature, from the calendar: over 2016–2036 a Shabbat Rosh Hashanah\'s next Shabbat always reads a parsha (Ha\'azinu), a Shabbat Yom Kippur\'s never (Sukkot)', () => {
    const rows = pickerRows(absFromIso('2016-01-01'), absFromIso('2036-12-31'), 'diaspora', 'all');
    const parshaOn = new Map(rows.filter((r) => r.kind === 'parsha').map((r) => [r.abs!, r.label]));
    const sat = (l: string) => rows.filter((r) => r.label === l && dayOfWeek(r.abs!) === SHABBAT);
    expect(sat('Rosh Hashanah').length).toBeGreaterThan(2);
    expect(sat('Yom Kippur').length).toBeGreaterThan(2); // positive control: both kinds occur
    for (const r of sat('Rosh Hashanah')) expect(parshaOn.get(r.abs! + 7), r.dates).toBe("Ha'azinu");
    for (const r of sat('Yom Kippur')) expect(parshaOn.get(r.abs! + 7), r.dates).toBeUndefined();
  });
  it('the qa6 step still holds: Rosh Hashanah 16-Sep-2023 −year → Ha\'azinu 8-Oct-2022, centred on Rosh Hashanah 26-Sep-2022', () => {
    expect(presses(absFromIso('2023-09-16'), rowAt('2023-09-16', 'Rosh Hashanah'), [-1]))
      .toEqual(["6-Sept.-2021..16-Oct.-2023 | Ha'azinu 8-Oct-2022"]);
  });
});

describe('b78: the year step follows the selected row (P\'kudei 13-Mar-2027, four "− year" presses)', () => {
  it('ours: 26-Feb.-2022..6-Apr.-2024, as the door saw; a fresh launch\'s four presses give 6-Sept.-2021..16-Oct.-2023 (b78 item 7, qa6)', () => {
    const trail = presses(CLOCK, rowAt('2027-03-13', "P'kudei"), [-1, -1, -1, -1]);
    expect(trail.map((t) => t.split(' | ')[0])).toEqual(['22-Feb.-2025..3-Apr.-2027', '2-Mar.-2024..11-Apr.-2026',
      '25-Feb.-2023..5-Apr.-2025', '26-Feb.-2022..6-Apr.-2024']);
    // the selected rows (not reported by the reference; the parsha rule, b22): P'kudei a year back each time, as read that year
    expect(trail.map((t) => t.split(' | ')[1])).toEqual(["Vayakhel+P'kudei 14-Mar-2026", "P'kudei 29-Mar-2025", "P'kudei 16-Mar-2024",
      "Vayakhel+P'kudei 18-Mar-2023"]);
  });
  it('red: the range from the clock (the old centre) instead of the selected row is the fresh launch\'s, not the door\'s', () => {
    let centre = CLOCK, select = CLOCK;
    for (let k = 0; k < 4; k++) {
      const r = rangeAround(centre), rows = pickerRows(r.from, r.to, 'diaspora', 'all');
      ({ centre, select } = stepYear(centre, rows[initialRow(rows, select)], -1, 'diaspora'));
    }
    const r = rangeAround(centre);
    expect(`${rangeLabel(r.from)}..${rangeLabel(r.to)}`).toBe('6-Sept.-2021..16-Oct.-2023');
  });
});
