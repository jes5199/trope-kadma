/**
 * tt-sfbi: the calendar proofs behind src/core/catalog/unoffered.ts's group 'A' entries. Each claims a date never
 * occurs: a parasha never falls on some special Shabbat, Sukkot day 1 is never a Friday, Rosh Chodesh Tevet never starts
 * on Chanukah day 7. Hebrew years 5600-6000 hold all 14 year types (keviot), and a year's Shabbat readings and special
 * Shabbatot depend only on its type, so a date that occurs in none of them occurs in no year. The positive controls: the
 * same instrument finds the dates of the 'C' entries (which occur; the original lists other lines there).
 */
import {
  absToHebrew, dayOfWeek, hebrewToAbs, KISLEV, monthLength, NISAN, purimMonth, roshHashanah, TEVET, yearLength,
} from '../../src/core/calendar/hebrew';
import { shabbatReading, type Locale } from '../../src/core/calendar/parsha';
import { optionKey, UNOFFERED } from '../../src/core/catalog/unoffered';
import { parseSedrot } from '../../src/core/catalog/sedrot';
import { absFromIso, formatPickerDate } from '../../src/core/calendar/hebrew';
import { detailsText, pickerRange, pickerRows, rowOptions } from '../../src/core/calendar/picker';
import { readData } from '../helpers/data';

const Y0 = 5600, Y1 = 6000;
const h = (a: number) => absToHebrew(a);
const shabbatOnOrBefore = (a: number) => a - ((dayOfWeek(a) - 6 + 7) % 7);
const hachodeshOf = (y: number) => shabbatOnOrBefore(hebrewToAbs({ y, m: NISAN, d: 1 }));
type P = (a: number) => boolean;
const roshChodesh: P = (a) => [30, 1].includes(h(a).d);
const erevRoshChodesh: P = (a) => [30, 1].includes(h(a + 1).d);
const haGadol: P = (a) => h(a).m === NISAN && h(a).d >= 8 && h(a).d <= 14;
const hachodesh: P = (a) => hachodeshOf(h(a).y) === a;
const parah: P = (a) => hachodeshOf(h(a).y) - 7 === a;
const shekalim: P = (a) => { const y = h(a).y; return shabbatOnOrBefore(hebrewToAbs({ y, m: purimMonth(y), d: 1 })) === a; };
const chanukah: P = (a) => { const s = hebrewToAbs({ y: h(a).y, m: KISLEV, d: 25 }); return a >= s && a < s + 8; };
const any: P = () => true;

/** every 'A' entry that says "in no year": the Shabbat reading and the date it would need */
const NEVER: Record<string, [string, P]> = {
  [optionKey("Acharei+K'doshim", 12)]: ["Acharei+K'doshim", erevRoshChodesh],
  [optionKey("Acharei+K'doshim", 13)]: ["Acharei+K'doshim", haGadol],
  [optionKey("M'tzora", 15)]: ["M'tzora", roshChodesh],
  [optionKey("P'kudei", 30)]: ["P'kudei", parah],
  [optionKey("P'kudei", 31)]: ["P'kudei", parah],
  [optionKey('Tazria', 21)]: ['Tazria', (a) => roshChodesh(a) && !hachodesh(a)],
  [optionKey("Tazria+M'tzora", 14)]: ["Tazria+M'tzora", haGadol],
  [optionKey('Vayakhel', 32)]: ['Vayakhel', hachodesh],
  [optionKey('Vayakhel', 33)]: ['Vayakhel', hachodesh],
  [optionKey('Vayakhel', 34)]: ['Vayakhel', hachodesh],
  [optionKey("Vayakhel+P'kudei", 9)]: ["Vayakhel+P'kudei", (a) => !shekalim(a) && !parah(a) && !hachodesh(a)],
  [optionKey("Vayakhel+P'kudei", 10)]: ["Vayakhel+P'kudei", (a) => !shekalim(a) && !parah(a) && !hachodesh(a)],
  [optionKey("Vayakhel+P'kudei", 12)]: ["Vayakhel+P'kudei", shekalim],
  [optionKey("Vayakhel+P'kudei", 13)]: ["Vayakhel+P'kudei", shekalim],
};
/** the 'C' entries' dates, and two 'A' dates' halves, which do occur (positive controls of the instrument) */
const OCCURS: Record<string, [string, P]> = {
  "Acharei+K'doshim Regular": ["Acharei+K'doshim", any], "Tazria+M'tzora Regular": ["Tazria+M'tzora", any],
  'Mikeitz on Chanukah': ['Mikeitz', chanukah], 'Vayeishev on Chanukah': ['Vayeishev', chanukah],
  'Vayakhel on Shekalim': ['Vayakhel', shekalim], 'Tazria on 1 Nisan': ['Tazria', roshChodesh],
  "Vayakhel+P'kudei on Parah or HaChodesh": ["Vayakhel+P'kudei", (a) => parah(a) || hachodesh(a)],
};

const hits = new Map<string, number>();
const keviot = new Set<string>();
const sukkotDay1 = new Set<number>(), rcTevetFirst = new Set<number>();
for (let y = Y0; y <= Y1; y++) {
  keviot.add(`${dayOfWeek(roshHashanah(y))}/${yearLength(y)}`);
  sukkotDay1.add(dayOfWeek(roshHashanah(y) + 14));
  const c1 = hebrewToAbs({ y, m: KISLEV, d: 25 });
  rcTevetFirst.add((monthLength(y, KISLEV) === 30 ? hebrewToAbs({ y, m: KISLEV, d: 30 }) : hebrewToAbs({ y, m: TEVET, d: 1 })) - c1 + 1);
  for (const loc of ['diaspora', 'israel'] as Locale[]) {
    for (let a = shabbatOnOrBefore(roshHashanah(y) + 6); a < roshHashanah(y + 1); a += 7) {
      const r = shabbatReading(a, loc).reading;
      for (const [k, [rd, p]] of [...Object.entries(NEVER), ...Object.entries(OCCURS)]) if (r === rd && p(a)) hits.set(k, (hits.get(k) ?? 0) + 1);
    }
  }
}

describe('unoffered.ts group A: the dates never occur (tt-sfbi)', () => {
  it('the years scanned hold all 14 year types (positive control)', () => {
    expect(keviot.size).toBe(14);
  });
  it('the instrument finds the dates that do occur (positive control)', () => {
    expect(Object.keys(OCCURS).filter((k) => !hits.get(k))).toEqual([]);
  });
  it('every A entry that says "in no year" has a check here, and none of the dates occurs', () => {
    const claimed = UNOFFERED.filter((u) => u.group === 'A' && u.reason.includes('in no year')).map((u) => optionKey(u.reading, u.idx));
    expect(claimed.sort()).toEqual(Object.keys(NEVER).sort());
    expect(Object.keys(NEVER).filter((k) => hits.get(k))).toEqual([]);
  });
  it('Sukkot #3: Sukkot day 1 is never a Friday (lo ADU), so its day 2 is never Shabbat', () => {
    expect([...sukkotDay1].sort()).toEqual([1, 2, 4, 6]);
  });
  it('Rosh Chodesh #2: Rosh Chodesh Tevet always starts on Chanukah day 6, never day 7', () => {
    expect([...rcTevetFirst]).toEqual([6]);
  });
});

/**
 * Reference batch 128a (shots/b128a, picker only, SHA256SUMS checked, TT6 6.0.422, captured 13-Dec-2026): a second row of the
 * original for each 'C' entry, every list whole on screen. Each row's lists as the shot shows them, and our picker's
 * lists for the same row equal them, without the unoffered lines.
 */
describe('unoffered.ts group C: door b128a, a second row of the original each', () => {
  const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
  const byName = new Map(sedrot.map((r) => [r.name, r]));
  const TODAY = absFromIso('2026-12-13');
  const rowOf = (locale: Locale, offset: number, label: string, date: string) => {
    const rg = pickerRange(TODAY, offset, locale);
    const row = pickerRows(rg.from, rg.to, locale, 'all').find((r) => r.label === label && r.dates === date);
    if (!row) throw new Error(`no row ${label} ${date}`);
    return { rg, o: rowOptions(row, byName.get(row.reading)!, locale) };
  };
  const SHOTS: Array<[string, Locale, number, string, string, string[][], string[]]> = [
    ['b128a-1-mikeitz.png', 'diaspora', 0, 'Mikeitz', '12-Dec-2026',
      [['Torah readings (Mikeitz)', 'Shabbat: Chanukah Day 8', 'Shabbat afternoon (Vayigash)', 'Weekday'], ['Haftarah readings (Mikeitz)', 'Haftarah']],
      ['Mikeitz #21', 'Mikeitz #22', 'Mikeitz #23', 'Mikeitz #24']],
    ['b128a-2-vayeishev.png', 'diaspora', 0, 'Vayeishev', '5-Dec-2026',
      [['Torah readings (Vayeishev)', 'Shabbat: Chanukah Day 1', 'Shabbat afternoon (Mikeitz)', 'Weekday'], ['Haftarah readings (Vayeishev)', 'Haftarah']],
      ['Vayeishev #13']],
    ['b128a-3-israel-acharei-kdoshim.png', 'israel', 0, "Acharei+K'doshim", '25-Apr-2026',
      [["Torah readings (Acharei+K'doshim)", 'Shabbat', 'Shabbat afternoon (Emor)', 'Weekday'],
        ["Haftarah readings (Acharei+K'doshim)", 'Haftarah: Ashkenazim', 'Haftarah: Sephardim and Italian']],
      ["Acharei+K'doshim #14", "Acharei+K'doshim #15"]],
    ['b128a-4-israel-tazria-mtzora.png', 'israel', 0, "Tazria+M'tzora", '18-Apr-2026',
      [["Torah readings (Tazria+M'tzora)", 'Shabbat Rosh Chodesh', 'Shabbat afternoon (Acharei)', 'Weekday'],
        ["Haftarah readings (Tazria+M'tzora)", 'Haftarah: Shabbat Rosh Chodesh']],
      ["Tazria+M'tzora #15"]],
    ['b128a-5-vayakhel-2030.png', 'diaspora', 3, 'Vayakhel', '2-Mar-2030',
      [['Torah readings (Vayakhel)', 'Shabbat Shekalim', "Shabbat afternoon (P'kudei)", 'Weekday'],
        ['Haftarah readings (Vayakhel)', 'Haftarah: Shabbat Shekalim: Ashkenazim', 'Haftarah: Shabbat Shekalim: Sephardim and Chabad']],
      ['Vayakhel #22']],
  ];
  it('the door\'s ranges: launch 1 the default 23-Nov-2025..2-Jan-2028, launch 2 +year x3 25-Nov-2028..4-Jan-2031', () => {
    const r0 = pickerRange(TODAY, 0, 'israel'), r3 = pickerRange(TODAY, 3, 'diaspora');
    expect([formatPickerDate(r0.from), formatPickerDate(r0.to)]).toEqual(['23-Nov-2025', '2-Jan-2028']);
    expect([formatPickerDate(r3.from), formatPickerDate(r3.to)]).toEqual(['25-Nov-2028', '4-Jan-2031']);
  });
  it.each(SHOTS)('%s: %s %s, our lists are the shot\'s, without the unoffered lines', (_shot, locale, off, label, date, want, absent) => {
    const { o } = rowOf(locale, off, label, date);
    expect(o.groups.map((g) => [g.title, ...g.items.map((i) => i.label)])).toEqual(want);
    const offered = o.groups.flatMap((g) => g.items.map((i) => optionKey(o.reading.name, i.optionIdx)));
    expect(absent.filter((k) => offered.includes(k))).toEqual([]);
    expect(absent.every((k) => UNOFFERED.some((u) => optionKey(u.reading, u.idx) === k && u.group === 'C'))).toBe(true);
  });
  it('Vayakhel 2-Mar-2030: "Shabbat Shekalim" carries the Maftir EXO30:11-30:16 that "Maftir Parashas Shekalim" would read', () => {
    const { o } = rowOf('diaspora', 3, 'Vayakhel', '2-Mar-2030');
    expect(detailsText(o.reading, o.groups[0].items[0]).split('\n').at(-1)).toBe('Maftir: EXO30:11-30:16');
  });
});
