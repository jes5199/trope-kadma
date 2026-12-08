import { absFromIso, formatPickerDate, hebrewToAbs, isoDate, ADAR, ADAR_II, AV, TAMMUZ, TISHREI } from '../../src/core/calendar/hebrew';
import { buildSchedule, chanukahDay, roshChodeshDays, shabbatSpecials, type ScheduleEntry } from '../../src/core/calendar/schedule';

const range = (from: string, to: string, loc: 'israel' | 'diaspora' = 'diaspora') =>
  buildSchedule(absFromIso(from), absFromIso(to), loc, { tehillim: false });
const dates = (e: ScheduleEntry) => e.days.map((d) => formatPickerDate(d.abs)).join('/');
const find = (es: ScheduleEntry[], label: string) => {
  const hits = es.filter((e) => e.label === label);
  expect(hits, label).toHaveLength(1);
  return hits[0];
};

describe('what the original\'s picker showed (docs/OBSERVED.md batch 1, 3)', () => {
  const es = range('2026-09-01', '2026-10-31');
  it.each([
    ["B'reisheet", '10-Oct-2026'],
    ['Noach', '17-Oct-2026'],
    ['Rosh Chodesh Heshvan', '11-Oct-2026/12-Oct-2026'],
    ["Sh'mini Atzeret", '3-Oct-2026'],
    ['Simchat Torah', '4-Oct-2026'],
    ['Rosh Hashanah', '12-Sep-2026/13-Sep-2026'],
  ])('%s %s', (label, want) => {
    expect(dates(find(es, label))).toBe(want);
  });
  it('B\'reisheet 2026 is Shabbat Erev Rosh Chodesh, under Genesis', () => {
    const e = find(es, "B'reisheet");
    expect(e.book).toBe('Genesis');
    expect(e.specials).toEqual(['Shabbat Erev Rosh Chodesh']);
    expect(e.unverified).toEqual([]);
  });
  it('Rosh Chodesh Heshvan maps to the READING "Rosh Chodesh"', () => {
    expect(find(es, 'Rosh Chodesh Heshvan').reading).toBe('Rosh Chodesh');
  });
  it('today 3-Dec-2026 is "Tehillim Day 23" (monthly) and "Tehillim Thursday" (weekly)', () => {
    const t = buildSchedule(absFromIso('2026-12-03'), absFromIso('2026-12-03'), 'diaspora').filter((e) => e.kind.startsWith('tehillim'));
    expect(t.map((e) => [e.reading, e.label, e.days[0].option])).toEqual([
      ['Daily Tehillim (complete each month)', 'Tehillim Day 23', 'Tehillim Day 23'],
      ['Daily Tehillim (complete each week)', 'Tehillim Thursday', 'Tehillim Thursday'],
    ]);
  });
});

describe('Tehillim day 29/30', () => {
  const opt = (iso: string) => buildSchedule(absFromIso(iso), absFromIso(iso), 'diaspora').find((e) => e.kind === 'tehillimMonth')!.days[0].option;
  it('29 of a 29-day month, 29 and 30 of a 30-day month', () => {
    expect(opt(isoDate(hebrewToAbs({ y: 5787, m: ADAR_II, d: 29 })))).toBe('Tehillim Day 29 (of 29)');
    expect(opt(isoDate(hebrewToAbs({ y: 5787, m: TISHREI, d: 29 })))).toBe('Tehillim Day 29 (of 30)');
    expect(opt(isoDate(hebrewToAbs({ y: 5787, m: TISHREI, d: 30 })))).toBe('Tehillim Day 30');
  });
});

describe('Israel', () => {
  const es = range('2026-09-01', '2026-10-31', 'israel');
  it('no Simchat Torah entry on 23 Tishrei; Sh\'mini Atzeret carries the Israel Simchat Torah option', () => {
    expect(es.filter((e) => e.reading === 'Simchat Torah')).toEqual([]);
    expect(find(es, "Sh'mini Atzeret").days[0].option).toBe('Israel (Simchat Torah)');
  });
  it('Sukkot has one Yom Tov day and five of Chol HaMoed', () => {
    expect(find(es, 'Sukkot').days.map((d) => d.option)).toEqual([
      'Israel - Shabbat Day 1',
      ...[1, 2, 3, 4, 5].map((k) => `Israel - Intermed. Day ${k} - weekday - (standard)`),
    ]);
  });
});

describe('holidays and fasts', () => {
  it('Diaspora Pesach 5786: eight days with the weekday-dependent Chol HaMoed options', () => {
    const p = find(range('2026-04-01', '2026-04-10'), 'Pesach');
    expect(dates(p)).toBe('2-Apr-2026/3-Apr-2026/4-Apr-2026/5-Apr-2026/6-Apr-2026/7-Apr-2026/8-Apr-2026/9-Apr-2026');
    expect(p.days.map((d) => d.option)).toEqual([
      'Diaspora - Day 1 (Weekday)', 'Diaspora - Day 2', 'Diaspora - Intermed. Day 1 (on Shabbat)',
      'Diaspora - Intermed. Day 2 (on Sunday)', 'Diaspora - Intermed. Day 3 (on Monday)', 'Diaspora - Intermed. Day 4',
      'Diaspora - Day 7 (Weekday)', 'Diaspora - Day 8 (Weekday)',
    ]);
  });
  it('fasts that fall on Shabbat move (Esther back to Thursday; the others to Sunday)', () => {
    // 5785: 13 Adar was Thursday already; find years where each falls on Shabbat and check the move.
    let checked = 0;
    for (let y = 5780; y <= 5800; y++) {
      const es = buildSchedule(hebrewToAbs({ y, m: TISHREI, d: 1 }), hebrewToAbs({ y: y + 1, m: TISHREI, d: 1 }) - 1, 'diaspora', { tehillim: false });
      const day = (r: string) => es.find((e) => e.reading === r)!.days[0].abs;
      const pm = y % 19 === 0 || [3, 6, 8, 11, 14, 17].includes(y % 19) ? ADAR_II : ADAR;
      for (const [r, m, d, delta] of [['Fast of Esther', pm, 13, -2], ['Seventeenth of Tammuz', TAMMUZ, 17, 1], ["Tisha B'Av", AV, 9, 1], ['Fast of Gedalia', TISHREI, 3, 1]] as const) {
        const nominal = hebrewToAbs({ y, m, d });
        const sat = (((nominal % 7) + 7) % 7) === 6;
        expect(day(r)).toBe(sat ? nominal + delta : nominal);
        if (sat) checked++;
      }
    }
    expect(checked).toBeGreaterThan(5);
  });
  it('Chanukah 5787: day 1 is Shabbat Vayeishev; Rosh Chodesh Tevet is days 6–7', () => {
    const es = range('2026-12-01', '2026-12-31');
    const c = find(es, 'Chanukah');
    expect(c.days.map((d) => d.option)).toEqual([
      'Day 1 (Shabbat Vayeishev)', 'Day 2 Weekday - Ashkenazim', 'Day 3 Weekday - Ashkenazim', 'Day 4 Weekday - Ashkenazim',
      'Day 5 Weekday - Ashkenazim', 'Day 6 Weekday - Rosh Chodesh', 'Day 7 Weekday - Rosh Chodesh', 'Day 8 (Shabbat Mikeitz)',
    ]);
    expect(find(es, 'Rosh Chodesh Tevet').days.map((d) => d.option)).toEqual(['Chanukah Day 6', 'Chanukah Day 7']);
    expect(chanukahDay(absFromIso('2026-12-12'))).toBe(8);
  });
});

describe('Shabbat specials', () => {
  const sp = (iso: string) => find(range(iso, iso), range(iso, iso).find((e) => e.kind === 'parsha')!.label).specials;
  it.each([
    ['2026-02-14', ['Shabbat Shekalim']],
    ['2026-02-28', ['Shabbat Zachor']],
    ['2026-03-07', ['Shabbat Parah']],
    ['2026-03-14', ['Shabbat HaChodesh']],
    ['2026-03-28', ['Shabbat HaGadol']],
    ['2026-04-18', ['Shabbat Rosh Chodesh']], // 1 Iyar (day 2 of Rosh Chodesh)
    ['2026-07-04', ['After 17th of Tammuz']], // Pinchas after the fast (Mattot+Masei together)
    ['2026-09-19', ['Between Rosh Hashanah and Yom Kippur']],
    ['2026-12-05', ['Shabbat Chanukah', 'Chanukah Day 1']],
    ['2026-12-12', ['Shabbat Chanukah II', 'Chanukah Day 8', 'Shabbat Chanukah']],
    ['2025-12-20', ['Shabbat Chanukah + Rosh Chodesh', 'ThreeTorahs', 'Shabbat Chanukah', 'Chanukah Day 6',
      'Shabbat Rosh Chodesh and Erev Rosh Chodesh', 'Shabbat Rosh Chodesh']],
    ['2027-07-24', ['After 17th of Tammuz']],
  ])('%s → %j', (iso, want) => {
    expect(sp(iso)).toEqual(want);
  });
  it('Pinchas before the fast when Mattot and Masei are apart (5771: leap year from Thursday)', () => {
    const p = range('2011-07-01', '2011-07-31').find((e) => e.label === 'Pinchas')!;
    expect(shabbatSpecials(p.days[0].abs, [40], 'diaspora')).toContain('Before 17th of Tammuz');
  });
});

describe('Rosh Chodesh', () => {
  it('two days after a 30-day month, one after a 29-day month, none for Tishrei', () => {
    expect(roshChodeshDays(5787, 8).map(isoDate)).toEqual(['2026-10-11', '2026-10-12']);
    expect(roshChodeshDays(5787, TISHREI)).toEqual([]);
    expect(roshChodeshDays(5787, 9 /* Kislev; Heshvan 5787 has 30 days */)).toHaveLength(2);
    expect(roshChodeshDays(5786, 9 /* Heshvan 5786 has 29 days */)).toHaveLength(1);
  });
});

describe('range', () => {
  it('keeps multi-day entries that straddle an edge, with all their dates, sorted by first date', () => {
    const es = range('2026-09-13', '2026-09-13');
    expect(es.map((e) => [e.label, dates(e)])).toEqual([['Rosh Hashanah', '12-Sep-2026/13-Sep-2026']]);
    const all = range('2025-11-13', '2027-12-23');
    const firsts = all.map((e) => e.days[0].abs);
    expect([...firsts].sort((a, b) => a - b)).toEqual(firsts);
  });
});
