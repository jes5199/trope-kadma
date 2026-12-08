/**
 * The Jewish Calendar's Open reading (tt-9n3): a day → its Select reading row and option line, against sedrot.xml.
 * Observed (shots/9n3/9n3-3a/3b, reference msg 50692): Mon 6-Apr-2026 (Pesach intermed. 3) gives the range
 * 17-Mar-2025 .. 26-Apr-2027, i.e. pickerRange centred on the day, and the Pesach row with its FIRST option line
 * selected, as a click on the row does, not the day's own option. The other days' lines follow the same rule
 * (UNVERIFIED for a weekday, a Shabbat and Rosh Chodesh).
 */
import { parseSedrot, type SedrotReading } from '../../src/core/catalog/sedrot';
import { absFromIso, isoDate } from '../../src/core/calendar/hebrew';
import { dayTarget, targetRow } from '../../src/core/calendar/month';
import { pickerRange, pickerRows, rangeLabel, rowOptions } from '../../src/core/calendar/picker';
import type { Locale } from '../../src/core/calendar/parsha';
import { readData } from '../helpers/data';

const byName = new Map<string, SedrotReading>(parseSedrot(readData('encodings/sedrot.xml')).map((r) => [r.name, r]));
/** "row label | row dates | option label" for a day, through the same steps as the dialog. */
function opens(iso: string, locale: Locale = 'diaspora'): string | null {
  const t = dayTarget(absFromIso(iso), locale);
  if (!t) return null;
  const r = pickerRange(t.day, 0);
  const rows = pickerRows(r.from, r.to, locale, 'all');
  const i = targetRow(rows, t);
  if (i < 0) return `no row ${t.reading} ${isoDate(t.rowAbs)}`;
  const o = rowOptions(rows[i], byName.get(rows[i].reading)!, locale);
  const [g, k] = o.preselected;
  return `${rows[i].label} | ${rows[i].dates} | ${o.groups[g].items[k].label}`;
}

describe('a calendar day → its Select reading row and option', () => {
  it.each([
    ['2026-04-02', 'Pesach | 2-Apr-2026 > 9-Apr-2026 | Diaspora - Day 1 (Weekday)'],
    ['2026-04-04', 'Pesach | 2-Apr-2026 > 9-Apr-2026 | Diaspora - Day 1 (Weekday)'],
    ['2026-04-06', 'Pesach | 2-Apr-2026 > 9-Apr-2026 | Diaspora - Day 1 (Weekday)'],
    ['2026-04-11', "Sh'mini | 11-Apr-2026 | Shabbat"],
    ['2026-04-13', "Tazria+M'tzora | 18-Apr-2026 | Shabbat Rosh Chodesh"], // UNVERIFIED: a Monday gets the row's preselected line too
    ['2026-04-17', 'Rosh Chodesh Iyyar | 17-Apr-2026/18-Apr-2026 | Rosh Chodesh'],
    ['2026-04-18', "Tazria+M'tzora | 18-Apr-2026 | Shabbat Rosh Chodesh"],
  ])('%s → %s', (iso, want) => {
    expect(opens(iso)).toBe(want);
  });
  it('a day outside today\'s range moves the range: Pesach 5790 (18-Apr-2030)', () => {
    expect(opens('2030-04-18')).toMatch(/^Pesach \| 18-Apr-2030 > /);
  });
  it('the range is centred on the day (shot 9n3-3b: 6-Apr-2026 → 17-Mar.-2025 .. 26-Apr.-2027)', () => {
    const r = pickerRange(dayTarget(absFromIso('2026-04-06'), 'diaspora')!.day, 0);
    expect([rangeLabel(r.from), rangeLabel(r.to)]).toEqual(['17-Mar.-2025', '26-Apr.-2027']);
  });
  it('a day without a reading opens nothing', () => {
    expect(opens('2026-04-14')).toBeNull();
  });
});
