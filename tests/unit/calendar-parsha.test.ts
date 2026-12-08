import { absFromIso, absToGregorian, dayOfWeek, gregorianToAbs, isLeapYear, isoDate, roshHashanah, yearLength } from '../../src/core/calendar/hebrew';
import { cycleYear, PARSHIOT, shabbatReading, type Locale } from '../../src/core/calendar/parsha';

const at = (iso: string, loc: Locale = 'diaspora') => shabbatReading(absFromIso(iso), loc).reading;

/** Every Shabbat of a Gregorian year → reading, for one locale. */
function calendarYear(gy: number, loc: Locale): Array<[string, string]> {
  let a = gregorianToAbs({ y: gy, m: 1, d: 1 });
  while (dayOfWeek(a) !== 6) a++;
  const out: Array<[string, string]> = [];
  for (; absToGregorian(a).y === gy; a += 7) out.push([isoDate(a), shabbatReading(a, loc).reading]);
  return out;
}

it('observed in the original: B\'reisheet 10-Oct-2026, Noach 17-Oct-2026 (Diaspora)', () => {
  expect(at('2026-10-10')).toBe("B'reisheet");
  expect(at('2026-10-17')).toBe('Noach');
  expect(at('2026-10-03')).toBe("Sh'mini Atzeret");
});

// Derived by hand from the rules (docs/M7-CALENDAR.md §2), then checked against the module. 5786 is a regular common
// year starting Tuesday (Pesach Thursday 2 Apr; Shavuot day 2 is Shabbat 23 May), 5787 a complete leap year starting
// Shabbat (Pesach Thursday 22 Apr 2027; Shavuot day 2 is Shabbat 12 Jun 2027).
const DIASPORA_2026 = `
2026-01-03 Vaychi|2026-01-10 Sh'mot|2026-01-17 Va'eira|2026-01-24 Bo|2026-01-31 B'shalach|2026-02-07 Yitro|
2026-02-14 Mishpatim|2026-02-21 T'rumah|2026-02-28 T'tzaveh|2026-03-07 Ki Tissa|2026-03-14 Vayakhel+P'kudei|
2026-03-21 Vayikra|2026-03-28 Tzav|2026-04-04 Pesach|2026-04-11 Sh'mini|2026-04-18 Tazria+M'tzora|
2026-04-25 Acharei+K'doshim|2026-05-02 Emor|2026-05-09 B'har+B'chukotai|2026-05-16 B'midbar|2026-05-23 Shavuot|
2026-05-30 Nasso|2026-06-06 B'ha'alotcha|2026-06-13 Sh'lach|2026-06-20 Korach|2026-06-27 Chukkat+Balak|
2026-07-04 Pinchas|2026-07-11 Mattot+Masei|2026-07-18 D'varim|2026-07-25 Va'etchanan|2026-08-01 Eikev|
2026-08-08 R'eh|2026-08-15 Shoftim|2026-08-22 Ki Teitzei|2026-08-29 Ki Tavo|2026-09-05 Nitzavim+Vayeilech|
2026-09-12 Rosh Hashanah|2026-09-19 Ha'azinu|2026-09-26 Sukkot|2026-10-03 Sh'mini Atzeret|2026-10-10 B'reisheet|
2026-10-17 Noach|2026-10-24 Lech L'cha|2026-10-31 Vayeira|2026-11-07 Chayei Sarah|2026-11-14 Tol'dot|
2026-11-21 Vayeitzei|2026-11-28 Vayishlach|2026-12-05 Vayeishev|2026-12-12 Mikeitz|2026-12-19 Vayigash|2026-12-26 Vaychi`;
const ISRAEL_2026_DIFF = `
2026-05-23 Nasso|2026-05-30 B'ha'alotcha|2026-06-06 Sh'lach|2026-06-13 Korach|2026-06-20 Chukkat|2026-06-27 Balak`;

const DIASPORA_2027 = `
2027-01-02 Sh'mot|2027-01-09 Va'eira|2027-01-16 Bo|2027-01-23 B'shalach|2027-01-30 Yitro|2027-02-06 Mishpatim|
2027-02-13 T'rumah|2027-02-20 T'tzaveh|2027-02-27 Ki Tissa|2027-03-06 Vayakhel|2027-03-13 P'kudei|2027-03-20 Vayikra|
2027-03-27 Tzav|2027-04-03 Sh'mini|2027-04-10 Tazria|2027-04-17 M'tzora|2027-04-24 Pesach|2027-05-01 Acharei|
2027-05-08 K'doshim|2027-05-15 Emor|2027-05-22 B'har|2027-05-29 B'chukotai|2027-06-05 B'midbar|2027-06-12 Shavuot|
2027-06-19 Nasso|2027-06-26 B'ha'alotcha|2027-07-03 Sh'lach|2027-07-10 Korach|2027-07-17 Chukkat+Balak|
2027-07-24 Pinchas|2027-07-31 Mattot+Masei|2027-08-07 D'varim|2027-08-14 Va'etchanan|2027-08-21 Eikev|
2027-08-28 R'eh|2027-09-04 Shoftim|2027-09-11 Ki Teitzei|2027-09-18 Ki Tavo|2027-09-25 Nitzavim+Vayeilech|
2027-10-02 Rosh Hashanah|2027-10-09 Ha'azinu|2027-10-16 Sukkot|2027-10-23 Sh'mini Atzeret|2027-10-30 B'reisheet|
2027-11-06 Noach|2027-11-13 Lech L'cha|2027-11-20 Vayeira|2027-11-27 Chayei Sarah|2027-12-04 Tol'dot|
2027-12-11 Vayeitzei|2027-12-18 Vayishlach|2027-12-25 Vayeishev`;
const ISRAEL_2027_DIFF = `
2027-06-12 Nasso|2027-06-19 B'ha'alotcha|2027-06-26 Sh'lach|2027-07-03 Korach|2027-07-10 Chukkat|2027-07-17 Balak`;

const parse = (s: string): Array<[string, string]> =>
  s.replace(/\n/g, '').split('|').map((x) => x.trim()).filter(Boolean).map((x) => [x.slice(0, 10), x.slice(11)]);

describe.each([[2026, DIASPORA_2026, ISRAEL_2026_DIFF], [2027, DIASPORA_2027, ISRAEL_2027_DIFF]])('%i', (gy, dia, ilDiff) => {
  it('Diaspora, every Shabbat', () => {
    expect(calendarYear(gy, 'diaspora')).toEqual(parse(dia));
  });
  it('Israel differs only after Shavuot day 2 on Shabbat, until Diaspora reads Chukkat+Balak together', () => {
    const il = new Map(calendarYear(gy, 'israel'));
    const want = new Map(parse(dia));
    for (const [d, r] of parse(ilDiff)) want.set(d, r);
    expect(il).toEqual(want);
    expect(parse(ilDiff)).toHaveLength(6);
  });
});

describe('rules across 600 years (5500–6100)', () => {
  const Y0 = 5500, Y1 = 6100;
  it('every cycle lays out, every parasha is read exactly once in order, both locales', () => {
    let years = 0;
    for (let y = Y0; y <= Y1; y++) for (const loc of ['diaspora', 'israel'] as const) {
      const c = cycleYear(y, loc);
      const seq = [...c.readings.entries()].sort((a, b) => a[0] - b[0]).flatMap(([, r]) => (r.kind === 'parsha' ? r.parshiot : []));
      // B'reisheet … Nitzavim (and Vayeilech when read together with it): the rest fall after Rosh Hashanah.
      const lastIdx = PARSHIOT.indexOf(c.combined.includes(PARSHIOT.indexOf('Nitzavim')) ? 'Vayeilech' : 'Nitzavim');
      expect(seq).toEqual([...Array(lastIdx + 1).keys()]);
      years++;
    }
    expect(years).toBe(2 * (Y1 - Y0 + 1));
  });

  it('pairs read together, by year type (leap, Rosh Hashanah weekday, length) — the 14 types × 2 locales', () => {
    const table = new Map<string, Set<string>>();
    for (let y = Y0; y <= Y1; y++) for (const loc of ['diaspora', 'israel'] as const) {
      const k = `${loc} ${dayOfWeek(roshHashanah(y))}/${yearLength(y)}`;
      const v = cycleYear(y, loc).combined.map((i) => PARSHIOT[i]).join(',');
      if (!table.has(k)) table.set(k, new Set());
      table.get(k)!.add(v);
    }
    const flat = Object.fromEntries([...table].sort().map(([k, v]) => [k, [...v].sort().join(' OR ')]));
    // Nitzavim+Vayeilech depends on the NEXT year's Rosh Hashanah, hence the two variants for some types.
    expect(flat).toMatchInlineSnapshot(`
      {
        "diaspora 1/353": "Vayakhel,Tazria,Acharei,B'har,Mattot,Nitzavim",
        "diaspora 1/355": "Vayakhel,Tazria,Acharei,B'har,Chukkat,Mattot,Nitzavim",
        "diaspora 1/383": "Chukkat,Mattot,Nitzavim",
        "diaspora 1/385": "Mattot",
        "diaspora 2/354": "Vayakhel,Tazria,Acharei,B'har,Chukkat,Mattot,Nitzavim",
        "diaspora 2/384": "Mattot",
        "diaspora 4/354": "Vayakhel,Tazria,Acharei,B'har,Mattot",
        "diaspora 4/355": "Tazria,Acharei,B'har,Mattot",
        "diaspora 4/383": "",
        "diaspora 4/385": "Nitzavim",
        "diaspora 6/353": "Vayakhel,Tazria,Acharei,B'har,Mattot",
        "diaspora 6/355": "Vayakhel,Tazria,Acharei,B'har,Mattot,Nitzavim",
        "diaspora 6/383": "Mattot,Nitzavim",
        "diaspora 6/385": "Chukkat,Mattot,Nitzavim",
        "israel 1/353": "Vayakhel,Tazria,Acharei,B'har,Mattot,Nitzavim",
        "israel 1/355": "Vayakhel,Tazria,Acharei,B'har,Mattot,Nitzavim",
        "israel 1/383": "Mattot,Nitzavim",
        "israel 1/385": "",
        "israel 2/354": "Vayakhel,Tazria,Acharei,B'har,Mattot,Nitzavim",
        "israel 2/384": "",
        "israel 4/354": "Vayakhel,Tazria,Acharei,Mattot",
        "israel 4/355": "Tazria,Acharei,B'har,Mattot",
        "israel 4/383": "",
        "israel 4/385": "Nitzavim",
        "israel 6/353": "Vayakhel,Tazria,Acharei,B'har,Mattot",
        "israel 6/355": "Vayakhel,Tazria,Acharei,B'har,Mattot,Nitzavim",
        "israel 6/383": "Mattot,Nitzavim",
        "israel 6/385": "Mattot,Nitzavim",
      }
    `);
  });

  // Leap years from Thursday: all pairs apart, so B'midbar falls two Shabbatot before Shavuot (both locales). Israel
  // after an 8th day of Pesach on Shabbat in a leap year (from Monday 385 / Tuesday 384): one Shabbat ahead until
  // Mattot–Masei.
  it('only the B\'midbar anchor ever gives way, and only where the rules say', () => {
    const runPast = new Set<string>();
    for (let y = Y0; y <= Y1; y++) for (const loc of ['diaspora', 'israel'] as const) {
      const c = cycleYear(y, loc);
      if (c.runPast.length) runPast.add(`${loc} ${isLeapYear(y) ? 'leap' : 'common'} ${dayOfWeek(roshHashanah(y))}/${yearLength(y)}: ${c.runPast.join(',')}`);
    }
    expect([...runPast].sort()).toEqual([
      "diaspora leap 4/383: B'midbar",
      "diaspora leap 4/385: B'midbar",
      "israel leap 1/385: B'midbar",
      "israel leap 2/384: B'midbar",
      "israel leap 4/383: B'midbar",
      "israel leap 4/385: B'midbar",
    ]);
  });
});

describe('well-known years', () => {
  it('5785: Vayakhel and P\'kudei apart (common year from Thursday, 355 days); Tzav on Shabbat HaGadol', () => {
    expect([at('2025-03-22'), at('2025-03-29'), at('2025-04-12')]).toEqual(['Vayakhel', "P'kudei", 'Tzav']);
  });
  it('5778: 8th day of Pesach on Shabbat; Israel reads Sh\'mini, then B\'har and B\'chukotai apart', () => {
    expect([at('2018-04-07'), at('2018-04-07', 'israel')]).toEqual(['Pesach', "Sh'mini"]);
    expect([at('2018-05-05', 'israel'), at('2018-05-12', 'israel'), at('2018-05-12')]).toEqual(["B'har", "B'chukotai", "B'har+B'chukotai"]);
  });
  it('5779 and 5782 (leap): Israel ahead from Pesach until Mattot and Masei', () => {
    for (const [mattot, masei] of [['2019-07-27', '2019-08-03'], ['2022-07-23', '2022-07-30']]) {
      expect([at(mattot, 'israel'), at(masei, 'israel'), at(masei)]).toEqual(['Mattot', 'Masei', 'Mattot+Masei']);
    }
  });
  it('Rosh Hashanah on Monday/Tuesday: Nitzavim and Vayeilech apart, Ha\'azinu after Yom Kippur (5786)', () => {
    expect([at('2025-09-20'), at('2025-09-27'), at('2025-10-04')]).toEqual(['Nitzavim', 'Vayeilech', "Ha'azinu"]);
  });
});

it('a weekday is rejected', () => {
  expect(() => shabbatReading(absFromIso('2026-10-11'), 'diaspora')).toThrow(/not a Shabbat/);
});
