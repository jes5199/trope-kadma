import {
  absFromIso, absToGregorian, absToHebrew, dayOfWeek, formatPickerDate, gregorianToAbs, hebrewToAbs, isLeapYear,
  isoDate, monthLength, monthName, monthsOfYear, roshHashanah, yearKind, yearLength,
  ADAR, ADAR_II, CHESHVAN, KISLEV, NISAN, TISHREI,
} from '../../src/core/calendar/hebrew';

const iso = (y: number, m: number, d: number) => isoDate(hebrewToAbs({ y, m, d }));

describe('fixed points', () => {
  it('Rosh Hashanah 5786, 5787, 5788', () => {
    expect(isoDate(roshHashanah(5786))).toBe('2025-09-23');
    expect(isoDate(roshHashanah(5787))).toBe('2026-09-12');
    expect(isoDate(roshHashanah(5788))).toBe('2027-10-02');
  });
  it('Pesach (15 Nisan) 5786 and 5787', () => {
    expect(iso(5786, NISAN, 15)).toBe('2026-04-02');
    expect(iso(5787, NISAN, 15)).toBe('2027-04-22');
  });
  it('2 Apr 2027 is NOT Pesach 5787 (the brief\'s date): 15 Nisan is always 163 days before the next Rosh Hashanah', () => {
    // Nisan 30 + Iyar 29 + Sivan 30 + Tammuz 29 + Av 30 + Elul 29 = 177 days from 1 Nisan to 1 Tishrei.
    expect(roshHashanah(5788) - hebrewToAbs({ y: 5787, m: NISAN, d: 15 })).toBe(163);
    expect(absToHebrew(absFromIso('2027-04-02'))).toEqual({ y: 5787, m: ADAR_II, d: 24 });
  });
  it('picker dates observed in the original (docs/OBSERVED.md batch 1, 3)', () => {
    expect(absToHebrew(absFromIso('2026-10-10'))).toEqual({ y: 5787, m: TISHREI, d: 29 }); // B'reisheet, Erev RC
    expect(absToHebrew(absFromIso('2026-10-11'))).toEqual({ y: 5787, m: TISHREI, d: 30 }); // RC Heshvan day 1
    expect(absToHebrew(absFromIso('2026-12-03'))).toEqual({ y: 5787, m: KISLEV, d: 23 }); // "Tehillim Day 23" = today
    expect(dayOfWeek(absFromIso('2026-10-10'))).toBe(6);
  });
  it('year types of 5786/5787', () => {
    expect([yearLength(5786), isLeapYear(5786), yearKind(5786)]).toEqual([354, false, 'regular']);
    expect([yearLength(5787), isLeapYear(5787), yearKind(5787)]).toEqual([385, true, 'complete']);
    expect(monthLength(5787, CHESHVAN)).toBe(30);
    expect(monthLength(5787, ADAR)).toBe(30);
    expect(monthName(5787, ADAR)).toBe('Adar I');
    expect(monthName(5786, ADAR)).toBe('Adar');
    expect(monthName(5787, CHESHVAN)).toBe('Heshvan');
  });
});

describe('Gregorian', () => {
  it('agrees with the platform Date (an independent implementation) every day 1800–2200', () => {
    const start = gregorianToAbs({ y: 1800, m: 1, d: 1 });
    const end = gregorianToAbs({ y: 2200, m: 12, d: 31 });
    const t0 = Date.UTC(1800, 0, 1);
    let checked = 0;
    for (let a = start; a <= end; a++) {
      const dt = new Date(t0 + (a - start) * 86400000);
      const g = absToGregorian(a);
      if (g.y !== dt.getUTCFullYear() || g.m !== dt.getUTCMonth() + 1 || g.d !== dt.getUTCDate()) throw new Error(`day ${a}: ${JSON.stringify(g)} vs ${dt.toISOString()}`);
      if (dayOfWeek(a) !== dt.getUTCDay()) throw new Error(`weekday of ${a}`);
      if (gregorianToAbs(g) !== a) throw new Error(`round trip ${a}`);
      checked++;
    }
    expect(checked).toBe(146462);
  });
  it('formats like the picker', () => {
    expect(formatPickerDate(absFromIso('2026-10-03'))).toBe('3-Oct-2026');
    expect(formatPickerDate(absFromIso('2025-11-13'))).toBe('13-Nov-2025');
    expect(formatPickerDate(absFromIso('2027-12-23'))).toBe('23-Dec-2027');
  });
});

describe('internal consistency', () => {
  const Y0 = 5500, Y1 = 6100;
  it('year lengths are only 353–355 / 383–385, and leap years are the long ones', () => {
    const seen = new Set<number>();
    for (let y = Y0; y <= Y1; y++) {
      const len = yearLength(y);
      seen.add(len);
      expect(isLeapYear(y) ? [383, 384, 385] : [353, 354, 355]).toContain(len);
      expect(monthsOfYear(y).reduce((s, m) => s + monthLength(y, m), 0)).toBe(len);
    }
    expect([...seen].sort()).toEqual([353, 354, 355, 383, 384, 385]);
  });
  it('Rosh Hashanah is never on Sunday, Wednesday or Friday', () => {
    const days = new Set<number>();
    for (let y = Y0; y <= Y1; y++) days.add(dayOfWeek(roshHashanah(y)));
    expect([...days].sort()).toEqual([1, 2, 4, 6]);
  });
  it('7 leap years in every 19, in cycle positions 3, 6, 8, 11, 14, 17, 19', () => {
    const pos = [];
    for (let y = 5776; y < 5776 + 19; y++) if (isLeapYear(y)) pos.push(((y - 1) % 19) + 1);
    expect(pos.sort((a, b) => a - b)).toEqual([3, 6, 8, 11, 14, 17, 19]);
  });
  it('all 14 year types (leap × weekday × length) occur, and no others', () => {
    const types = new Set<string>();
    for (let y = Y0; y <= Y1; y++) types.add(`${dayOfWeek(roshHashanah(y))}/${yearLength(y)}`);
    expect([...types].sort()).toEqual([
      '1/353', '1/355', '1/383', '1/385', '2/354', '2/384', '4/354', '4/355', '4/383', '4/385', '6/353', '6/355', '6/383', '6/385',
    ]);
  });
  it('Hebrew ↔ fixed day round trips every day for 120 years (1950–2070)', () => {
    const start = absFromIso('1950-01-01'), end = absFromIso('2070-12-31');
    let prev = absToHebrew(start - 1);
    for (let a = start; a <= end; a++) {
      const h = absToHebrew(a);
      if (hebrewToAbs(h) !== a) throw new Error(`round trip ${a}`);
      // consecutive: either the next day of the month, or day 1 of the next month
      const ok = (h.y === prev.y && h.m === prev.m && h.d === prev.d + 1) || (h.d === 1 && prev.d === monthLength(prev.y, prev.m));
      if (!ok) throw new Error(`discontinuity at ${isoDate(a)}`);
      prev = h;
    }
    expect(end - start).toBeGreaterThan(44000);
  });
});
