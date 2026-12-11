/**
 * Reference batch qa3 item 2 (2026-12-10: tt-handoff/shots/qa3/README.txt, SHA256SUMS verified; shots qa3-2-a..f read).
 * The ±year buttons from a fresh launch on a pinned clock: host, container and Wine 10-Dec-2026 (05:48 UTC), Diaspora,
 * All Readings, Annual. Session 1: open, −year, −year. Session 2: open, +year, +year. Each line below is transcribed
 * from its shot: the range the dialog prints, the highlighted left-list row and the highlighted option line.
 *
 * Rule (src/core/calendar/picker.ts stepYear): R-YEAR-RC. A Rosh Chodesh row has no counterpart a year on or back:
 *   + year goes to 1 Tishrei of the row's Hebrew year + 1 (R-YEAR-NO-MATCH-TISHREI): Rosh Chodesh Tevet 10-Dec-2026 +1
 *     → Rosh Hashanah 2-Oct-2027, though Rosh Chodesh Tevet 30-Dec-2027 is listed;
 *   − year centres the range on the row's day one calendar year back and selects the Rosh Chodesh row nearest that day:
 *     Rosh Chodesh Tevet 10-Dec-2026 −1 → centre 10-Dec-2025, Rosh Chodesh Kislev 21-Nov-2025 (Tevet 5786 lies inside
 *     Chanukah on a Sat/Sun and is not listed); Rosh Chodesh Kislev 21-Nov-2025 −1 → centre 21-Nov-2024, Rosh Chodesh
 *     Kislev 1-Dec-2024 (not on the selected row: the range is not re-centred on it).
 * Closes tt-6rrw (b73-2's 2-Nov.-2023..11-Dec.-2025 is this −2).
 */
import { parseSedrot, type SedrotReading } from '../../src/core/catalog/sedrot';
import { absFromIso } from '../../src/core/calendar/hebrew';
import { initialRow, pickerRange, pickerRows, rangeAround, rangeLabel, rowOptions, stepYear, type PickerRow } from '../../src/core/calendar/picker';
import { readData } from '../helpers/data';

const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const byName = new Map<string, SedrotReading>(sedrot.map((r) => [r.name, r]));
const CLOCK = absFromIso('2026-12-10');

/** The preselected option line of a row (the highlighted line in the middle column). */
const option = (r: PickerRow) => {
  const o = rowOptions(r, byName.get(r.reading)!, 'diaspora');
  return o.groups[o.preselected[0]].items[o.preselected[1]].label;
};
/** A fresh launch on CLOCK, then the presses: each state as [From, To, row | dates, option]. */
const session = (deltas: number[]) => {
  let centre = CLOCK, select = CLOCK;
  const out: string[][] = [];
  for (let k = 0; ; k++) {
    const r = rangeAround(centre);
    const rows = pickerRows(r.from, r.to, 'diaspora', 'all');
    const row = rows[initialRow(rows, select)];
    out.push([rangeLabel(r.from), rangeLabel(r.to), `${row.label} | ${row.dates}`, option(row)]);
    if (k === deltas.length) return out;
    ({ centre, select } = stepYear(centre, row, deltas[k], 'diaspora'));
  }
};

const OPEN = ['20-Nov.-2025', '30-Dec.-2027', 'Rosh Chodesh Tevet | 10-Dec-2026/11-Dec-2026', 'Chanukah Day 6'];

describe('qa3 item 2: the ±year buttons from 10-Dec-2026 (R-YEAR-RC)', () => {
  it('session 1: open (qa3-2-a), −year (b), −year (c)', () => {
    expect(session([-1, -1])).toEqual([
      OPEN,
      ['20-Nov.-2024', '30-Dec.-2026', 'Rosh Chodesh Kislev | 21-Nov-2025', 'Rosh Chodesh'],
      ['2-Nov.-2023', '11-Dec.-2025', 'Rosh Chodesh Kislev | 1-Dec-2024/2-Dec-2024', 'Rosh Chodesh'],
    ]);
  });
  it('session 2: a fresh relaunch opens as before (qa3-2-d), +year (e), +year (f)', () => {
    expect(session([1, 1])).toEqual([
      OPEN,
      ['12-Sept.-2026', '21-Oct.-2028', 'Rosh Hashanah | 2-Oct-2027/3-Oct-2027', 'Shabbat Rosh Hashanah Day 1-Holiday Melody'],
      ['2-Sept.-2027', '11-Oct.-2029', 'Rosh Hashanah | 21-Sep-2028/22-Sep-2028', 'Rosh Hashanah Day 1-Holiday Melody'],
    ]);
  });
  it('pickerRange(10-Dec-2026, k) for k = −2..2 gives the five ranges', () => {
    const lab = (k: number) => { const r = pickerRange(CLOCK, k); return `${rangeLabel(r.from)}..${rangeLabel(r.to)}`; };
    expect([-2, -1, 0, 1, 2].map(lab)).toEqual(['2-Nov.-2023..11-Dec.-2025', '20-Nov.-2024..30-Dec.-2026',
      '20-Nov.-2025..30-Dec.-2027', '12-Sept.-2026..21-Oct.-2028', '2-Sept.-2027..11-Oct.-2029']);
  });
  it('control: Rosh Chodesh Tevet 5788 is listed (30-Dec-2027, a Thursday), so + year passes over a same-label row', () => {
    const r = rangeAround(absFromIso('2027-10-02'));
    expect(pickerRows(r.from, r.to, 'diaspora', 'all').some((x) => x.label === 'Rosh Chodesh Tevet' && x.dates === '30-Dec-2027/31-Dec-2027')).toBe(true);
  });
});
