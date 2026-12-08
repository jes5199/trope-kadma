/**
 * The Jewish Calendar dialog's month grid (tt-9n3), against the reference's capture of the original:
 * shots/j9w/j9w-3-calendar.png (April 2026, Diaspora; reference msg 50678). Every expectation marked "shot" is transcribed
 * from that PNG; the rest pin our own choices (UNVERIFIED, see src/core/calendar/month.ts). September and December 2026
 * are transcribed in full from shots/9n3/9n3-2-sep2026.png and 9n3-1-from-dialog.png (reference msg 50692).
 */
import { absFromIso, isoDate } from '../../src/core/calendar/hebrew';
import { arrowDay, dayTarget, monthView, shiftMonth, type CalCell } from '../../src/core/calendar/month';

const APR = monthView({ y: 2026, m: 4 }, 'diaspora');
const cell = (d: number, v = APR): CalCell => v.cells[d - 1];

describe('April 2026, Diaspora (shot: j9w-3-calendar.png)', () => {
  it('header: "Apr. 2026" over "Nisan 5786/Iyyar 5786"', () => {
    expect([APR.title, APR.hebrewTitle]).toEqual(['Apr. 2026', 'Nisan 5786/Iyyar 5786']);
  });
  it('the 1st is a Wednesday (three empty cells), 30 days', () => {
    expect(APR.lead).toBe(3);
    expect(APR.cells.length).toBe(30);
  });
  it('Hebrew dates of a few cells', () => {
    expect([1, 2, 11, 17, 18, 19, 30].map((d) => cell(d).hebrew))
      .toEqual(['14 Nisan', '15 Nisan', '24 Nisan', '30 Nisan', '1 Iyyar', '2 Iyyar', '13 Iyyar']);
  });
  it('Eve Omer: none on 1 Apr, 1 on 2 Apr … 29 on 30 Apr', () => {
    expect(APR.cells.map((c) => c.omer)).toEqual([0, ...Array.from({ length: 29 }, (_, i) => i + 1)]);
  });
  it('every Shabbat: parasha line, Rosh Chodesh line and bottom line', () => {
    const sat = [4, 11, 18, 25].map((d) => { const c = cell(d); return [c.parsha, c.roshChodesh, c.holiday]; });
    expect(sat).toEqual([
      ['', false, 'Pesach intermed. 1'],
      ["Sh'mini", false, ''],
      ["Tazria+M'tzora", true, ''],
      ["Acharei+K'doshim", false, ''],
    ]);
  });
  it('the bottom line of every day that has one, magenta (reading) or black', () => {
    const bottom = APR.cells.filter((c) => c.holiday).map((c) => `${c.day} ${c.holiday}${c.holidayReading ? '' : ' (black)'}`);
    expect(bottom).toEqual([
      '1 Erev Pesach (black)', '2 Pesach Day 1', '3 Pesach Day 2', '4 Pesach intermed. 1', '5 Pesach intermed. 2',
      '6 Pesach intermed. 3', '7 Pesach intermed. 4', '8 Pesach Day 7', '9 Pesach Day 8', '14 Yom HaShoah (black)',
      '22 Israel Indep. Day (black)',
    ]);
  });
  it('the parasha line on weekdays: Monday and Thursday only, none on Pesach', () => {
    const wk = APR.cells.filter((c) => c.parsha && ![4, 11, 18, 25].includes(c.day)).map((c) => `${c.day} ${c.parsha}`);
    expect(wk).toEqual(['13 Tazria', '16 Tazria', '20 Acharei', '23 Acharei', '27 Emor', '30 Emor']);
  });
  it('Rosh Chodesh on 30 Nisan and 1 Iyyar only', () => {
    expect(APR.cells.filter((c) => c.roshChodesh).map((c) => c.day)).toEqual([17, 18]);
  });
});

describe('month changes', () => {
  it('across the Hebrew year boundary: Aug. → Sept. 2026 gives "Elul 5786/Tishrei 5787"', () => {
    const ym = shiftMonth({ y: 2026, m: 8 }, 1);
    expect(ym).toEqual({ y: 2026, m: 9 });
    const v = monthView(ym, 'diaspora');
    expect([v.title, v.hebrewTitle]).toEqual(['Sept. 2026', 'Elul 5786/Tishrei 5787']);
    expect([cell(11, v).hebrew, cell(12, v).hebrew, cell(12, v).holiday, cell(13, v).holiday])
      .toEqual(['29 Elul', '1 Tishrei', 'Rosh Hashanah Day', 'Rosh Hashanah Day']);
  });
  it('the Year arrows move 12 months and cross the Gregorian year', () => {
    expect(shiftMonth({ y: 2026, m: 4 }, 12)).toEqual({ y: 2027, m: 4 });
    expect(shiftMonth({ y: 2026, m: 1 }, -1)).toEqual({ y: 2025, m: 12 });
    expect(shiftMonth({ y: 2026, m: 12 }, 1)).toEqual({ y: 2027, m: 1 });
  });
  it('arrow keys move the day by 1 and 7', () => {
    const a = absFromIso('2026-04-30');
    expect(['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'x'].map((k) => { const n = arrowDay(k, a); return n === null ? null : isoDate(n); }))
      .toEqual(['2026-05-01', '2026-04-29', '2026-05-07', '2026-04-23', null]);
  });
});

/** A cell as the PNG shows it, top to bottom: "day hebrew | parasha | line 4 | bottom"; "(b)" marks black text on a
 *  line that is otherwise magenta, i.e. a note on line 4 or an observance on the bottom line. */
const shown = (c: CalCell): string => {
  const l4 = c.roshChodesh ? 'Rosh Chodesh' : c.note ? `${c.note}(b)` : '';
  const bottom = c.holiday && !c.holidayReading ? `${c.holiday}(b)` : c.holiday;
  return `${c.day} ${c.hebrew}${c.omer ? ` Eve Omer ${c.omer}` : ''} | ${c.parsha} | ${l4} | ${bottom}`;
};

describe('September 2026, Diaspora (shot: 9n3-2-sep2026.png)', () => {
  const SEP = monthView({ y: 2026, m: 9 }, 'diaspora');
  it('header and lead', () => {
    expect([SEP.title, SEP.hebrewTitle, SEP.lead]).toEqual(['Sept. 2026', 'Elul 5786/Tishrei 5787', 2]);
  });
  it('every cell', () => {
    expect(SEP.cells.map(shown)).toEqual([
      '1 19 Elul |  |  | ', '2 20 Elul |  |  | ', '3 21 Elul | Nitzavim |  | ', '4 22 Elul |  |  | ',
      '5 23 Elul | Nitzavim+Vayeilech | Slichot(A)(b) | ',
      '6 24 Elul |  |  | ', "7 25 Elul | Ha'azinu |  | ", '8 26 Elul |  |  | ', '9 27 Elul |  |  | ',
      "10 28 Elul | Ha'azinu |  | ", '11 29 Elul |  |  | Erev Rosh Hashanah(b)', '12 1 Tishrei |  |  | Rosh Hashanah Day',
      '13 2 Tishrei |  |  | Rosh Hashanah Day', '14 3 Tishrei |  |  | Fast of Gedalia', '15 4 Tishrei |  |  | ',
      '16 5 Tishrei |  |  | ', "17 6 Tishrei | Ha'azinu |  | ", '18 7 Tishrei |  |  | ',
      "19 8 Tishrei | Ha'azinu | Shabbat Shuva(b) | ", '20 9 Tishrei |  |  | Erev Yom Kippur(b)',
      '21 10 Tishrei |  |  | Yom Kippur', '22 11 Tishrei |  |  | ', '23 12 Tishrei |  |  | ',
      "24 13 Tishrei | V'zot Hab'rachah |  | ", '25 14 Tishrei |  |  | Erev Sukkot(b)', '26 15 Tishrei |  |  | Sukkot Day 1',
      '27 16 Tishrei |  |  | Sukkot Day 2', '28 17 Tishrei |  |  | Sukkot intermed. 1',
      '29 18 Tishrei |  |  | Sukkot intermed. 2', '30 19 Tishrei |  |  | Sukkot intermed. 3',
    ]);
  });
});

describe('December 2026, Diaspora (shot: 9n3-1-from-dialog.png)', () => {
  const DEC = monthView({ y: 2026, m: 12 }, 'diaspora');
  it('header and lead', () => {
    expect([DEC.title, DEC.hebrewTitle, DEC.lead]).toEqual(['Dec. 2026', 'Kislev 5787/Tevet 5787', 2]);
  });
  it('every cell', () => {
    expect(DEC.cells.map(shown)).toEqual([
      '1 21 Kislev |  |  | ', '2 22 Kislev |  |  | ', '3 23 Kislev | Vayeishev |  | ', '4 24 Kislev |  |  | Erev Chanukah(b)',
      '5 25 Kislev | Vayeishev |  | Chanukah Day 1', '6 26 Kislev |  |  | Chanukah Day 2', '7 27 Kislev |  |  | Chanukah Day 3',
      '8 28 Kislev |  |  | Chanukah Day 4', '9 29 Kislev |  |  | Chanukah Day 5',
      '10 30 Kislev |  | Rosh Chodesh | Chanukah Day 6', '11 1 Tevet |  | Rosh Chodesh | Chanukah Day 7',
      '12 2 Tevet | Mikeitz |  | Chanukah Day 8', '13 3 Tevet |  |  | ', '14 4 Tevet | Vayigash |  | ', '15 5 Tevet |  |  | ',
      '16 6 Tevet |  |  | ', '17 7 Tevet | Vayigash |  | ', '18 8 Tevet |  |  | ', '19 9 Tevet | Vayigash |  | ',
      '20 10 Tevet |  |  | Fast of Tevet', '21 11 Tevet | Vaychi |  | ', '22 12 Tevet |  |  | ', '23 13 Tevet |  |  | ',
      '24 14 Tevet | Vaychi |  | ', '25 15 Tevet |  |  | ', '26 16 Tevet | Vaychi |  | ', '27 17 Tevet |  |  | ',
      "28 18 Tevet | Sh'mot |  | ", '29 19 Tevet |  |  | ', '30 20 Tevet |  |  | ', "31 21 Tevet | Sh'mot |  | ",
    ]);
  });
});

describe('Slichot(A) and Shabbat Shuva by our rules (UNVERIFIED beyond Rosh Hashanah on Shabbat, 5787)', () => {
  const notes = (y: number, m: number) => monthView({ y, m }, 'diaspora').cells.filter((c) => c.note).map((c) => `${c.day} ${c.note}`);
  it('Rosh Hashanah 5786 on Tuesday 23-Sep-2025: Slichot the Shabbat 10 days before (13 Sept), Shabbat Shuva 27 Sept', () => {
    expect(notes(2025, 9)).toEqual(['13 Slichot(A)', '27 Shabbat Shuva']);
  });
  it('Rosh Hashanah 5789 on Thursday 21-Sep-2028: Slichot on 16 Sept (5 days before), Shabbat Shuva 23 Sept', () => {
    expect(notes(2028, 9)).toEqual(['16 Slichot(A)', '23 Shabbat Shuva']);
  });
  it('Rosh Hashanah 5790 on Monday 10-Sep-2029: Slichot on 1 Sept (9 days before), Shabbat Shuva 15 Sept', () => {
    expect(notes(2029, 9)).toEqual(['1 Slichot(A)', '15 Shabbat Shuva']);
  });
});

describe('Israel vs Diaspora (UNVERIFIED: Israel not captured)', () => {
  const IL = monthView({ y: 2026, m: 4 }, 'israel');
  it('Shabbat 4-Apr-2026 is the second intermediate day in Israel, the first in the Diaspora', () => {
    expect([cell(4).holiday, cell(4, IL).holiday]).toEqual(['Pesach intermed. 1', 'Pesach intermed. 2']);
  });
  it('9-Apr-2026 (22 Nisan) is Pesach Day 8 in the Diaspora only; in Israel a Thursday with the next parasha and "Isru chag" (b60)', () => {
    expect([cell(9).holiday, cell(9).parsha]).toEqual(['Pesach Day 8', '']);
    // R-CAL-ISRU-CHAG-ISRAEL (reference b60 7-cal-apr2029-israel.png: 22 Nisan 5789 "Isru chag", black)
    expect([cell(9, IL).holiday, cell(9, IL).holidayReading, cell(9, IL).parsha]).toEqual(['Isru chag', false, "Sh'mini"]);
  });
});

describe('what a day opens: the row (the option line is the row\'s preselected one, 9n3-3b-after-open.png)', () => {
  const t = (iso: string, loc: 'diaspora' | 'israel' = 'diaspora') => {
    const x = dayTarget(absFromIso(iso), loc);
    return x && { ...x, rowAbs: isoDate(x.rowAbs), day: isoDate(x.day) };
  };
  it('a holiday day opens the holiday row (shot: Mon 6-Apr-2026 opens Pesach 2-Apr-2026 > 9-Apr-2026)', () => {
    expect(t('2026-04-06')).toEqual({ reading: 'Pesach', rowAbs: '2026-04-02', day: '2026-04-06' });
  });
  it('a Shabbat parasha (with Rosh Chodesh) opens the parasha row', () => {
    expect(t('2026-04-18')).toEqual({ reading: "Tazria+M'tzora", rowAbs: '2026-04-18', day: '2026-04-18' });
  });
  it('Rosh Chodesh on Friday opens the Rosh Chodesh row', () => {
    expect(t('2026-04-17')).toEqual({ reading: 'Rosh Chodesh', rowAbs: '2026-04-17', day: '2026-04-17' });
  });
  it('a Monday opens the next Shabbat\'s parasha row (weekday)', () => {
    expect(t('2026-04-13')).toEqual({ reading: "Tazria+M'tzora", rowAbs: '2026-04-18', day: '2026-04-13' });
  });
  it('a day without a reading opens nothing', () => {
    expect([t('2026-04-14'), t('2026-04-01'), t('2026-04-15')]).toEqual([null, null, null]);
  });
});
