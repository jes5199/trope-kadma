/**
 * Reference batch qa6 (2026-12-10: tt-handoff/shots/qa6/README.txt, SHA256SUMS verified; the shots read). TT6 6.0.422 under
 * Wine, clock 12/10/2026, Diaspora, All Readings, Annual. Picker only, no audio.
 *
 * Item 1: a fresh launch, then "− year" pressed 12 times (qa6-1-press00..12.png): each range and selected row below is
 * transcribed from its shot. The trail (src/core/calendar/picker.ts stepYear):
 *   00 → 02  R-YEAR-RC (qa3): the calendar year back from a Rosh Chodesh row, the nearest Rosh Chodesh selected;
 *   02 → 03  R-YEAR-RC-NO-DATE: Rosh Chodesh Kislev 1-Dec-2024/2-Dec-2024 opens on 30 Cheshvan 5785, a date 5784 lacks
 *            (Cheshvan of 29 days): R-YEAR-NO-MATCH-TISHREI, Rosh Hashanah 16-Sep-2023;
 *   03 → 04  R-YEAR-SHABBAT-HOLIDAY: that Rosh Hashanah is a Shabbat: the range centres on Rosh Hashanah 26-Sep-2022 and
 *            the list selects Ha'azinu 8-Oct-2022, the parsha rule from Ha'azinu 23-Sep-2023, the parsha after it;
 *   04 → 12  the parsha rule (reference b22): Ha'azinu a year back each time, centred on it.
 * Our trail had stayed on Rosh Chodesh Kislev and ended at 23-Oct.-2013..2-Dec.-2015 (tt-ar8h, from b76 item 4).
 *
 * Item 2: the Megillah lines of Sukkot 2025 and Pesach 2025 (qa6-2-*.png): R-RKS-LATER-SHABBAT (picker.ts rowOptions); the
 * Pesach 2025 list also showed no "Pesach Shabbat Chol HaMoed" haftarah (R-CHM-HAFTARAH-SHABBAT).
 */
import { parseSedrot, type SedrotReading } from '../../src/core/catalog/sedrot';
import { absFromIso, dayOfWeek, SHABBAT, CHESHVAN, KISLEV, ADAR, ADAR_II } from '../../src/core/calendar/hebrew';
import {
  hebrewDateExists, initialRow, pickerRange, pickerRows, rangeAround, rangeLabel, rowOptions, stepYear, AWE_ROWS, type PickerRow,
} from '../../src/core/calendar/picker';
import type { Locale } from '../../src/core/calendar/parsha';
import { readData } from '../helpers/data';

const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const byName = new Map<string, SedrotReading>(sedrot.map((r) => [r.name, r]));
const CLOCK = absFromIso('2026-12-10');

/** A fresh launch on CLOCK, then the presses: each state as "From..To | row dates". */
const session = (deltas: number[], start = CLOCK) => {
  let centre = start, select = start;
  const out: string[] = [];
  for (let k = 0; ; k++) {
    const r = rangeAround(centre);
    const rows = pickerRows(r.from, r.to, 'diaspora', 'all');
    const row = rows[initialRow(rows, select)];
    out.push(`${rangeLabel(r.from)}..${rangeLabel(r.to)} | ${row.label} ${row.dates}`);
    if (k === deltas.length) return out;
    ({ centre, select } = stepYear(centre, row, deltas[k], 'diaspora'));
  }
};
const rowAt = (iso: string, label: string, locale: Locale = 'diaspora') => {
  const c = absFromIso(iso);
  const r = pickerRows(c - 400, c + 400, locale, 'all').find((x) => x.label === label && x.abs === c);
  if (!r) throw new Error(`no ${label} row on ${iso}`);
  return r;
};

// The shots' range labels ("6-Sept.-2021"; the README writes them without the dot) and selected rows, press by press.
const SHOTS = [
  "20-Nov.-2025..30-Dec.-2027 | Rosh Chodesh Tevet 10-Dec-2026/11-Dec-2026",
  "20-Nov.-2024..30-Dec.-2026 | Rosh Chodesh Kislev 21-Nov-2025",
  "2-Nov.-2023..11-Dec.-2025 | Rosh Chodesh Kislev 1-Dec-2024/2-Dec-2024",
  "27-Aug.-2022..5-Oct.-2024 | Rosh Hashanah 16-Sep-2023/17-Sep-2023",
  "6-Sept.-2021..16-Oct.-2023 | Ha'azinu 8-Oct-2022",
  "29-Aug.-2020..8-Oct.-2022 | Ha'azinu 18-Sep-2021",
  "7-Sept.-2019..16-Oct.-2021 | Ha'azinu 26-Sep-2020",
  "22-Sept.-2018..31-Oct.-2020 | Ha'azinu 12-Oct-2019",
  "2-Sept.-2017..12-Oct.-2019 | Ha'azinu 22-Sep-2018",
  "3-Sept.-2016..13-Oct.-2018 | Ha'azinu 23-Sep-2017",
  "26-Sept.-2015..4-Nov.-2017 | Ha'azinu 15-Oct-2016",
  "6-Sept.-2014..15-Oct.-2016 | Ha'azinu 26-Sep-2015",
  "7-Sept.-2013..17-Oct.-2015 | Ha'azinu 27-Sep-2014",
];

describe('qa6 item 1: twelve "− year" presses from 10-Dec-2026 (R-YEAR-RC, R-YEAR-RC-NO-DATE, R-YEAR-SHABBAT-HOLIDAY)', () => {
  const ours = session(Array(12).fill(-1));
  for (let k = 0; k <= 12; k++) {
    it(`press ${String(k).padStart(2, '0')}: ${SHOTS[k]}`, () => { expect(ours[k]).toBe(SHOTS[k]); });
  }
  it('pickerRange(10-Dec-2026, −k) gives each shot\'s range (the path b76 item 4 and speak-b73 take)', () => {
    for (let k = 0; k <= 12; k++) {
      const r = pickerRange(CLOCK, -k);
      expect(`${rangeLabel(r.from)}..${rangeLabel(r.to)}`, `press ${k}`).toBe(SHOTS[k].split(' | ')[0]);
    }
  });
  it('positive control: the 13 shots are 13 different states, and the ranges span 770 days each', () => {
    expect(new Set(SHOTS).size).toBe(13);
    for (let k = 0; k <= 12; k++) { const r = pickerRange(CLOCK, -k); expect(r.to - r.from).toBe(770); }
  });
  it('R-YEAR-RC-NO-DATE: the Hebrew dates the three Rosh Chodesh presses start from, a year back', () => {
    expect(hebrewDateExists(5786, KISLEV, 30)).toBe(true); // press 0→1: 30 Kislev 5787 (Rosh Chodesh Tevet)
    expect(hebrewDateExists(5785, KISLEV, 1)).toBe(true); // press 1→2: 1 Kislev 5786
    expect(hebrewDateExists(5784, CHESHVAN, 30)).toBe(false); // press 2→3: 30 Cheshvan 5785 → Tishrei
    expect(hebrewDateExists(5785, CHESHVAN, 30)).toBe(true);
    expect(hebrewDateExists(5788, ADAR_II, 1)).toBe(false); // b60's Rosh Chodesh Adar II +year, the same failure
    expect(hebrewDateExists(5787, ADAR, 30)).toBe(true); // Adar I of a leap year has 30 days
  });
  it('red (R-YEAR-RC-NO-DATE): a Rosh Chodesh row on a date that exists a year back keeps R-YEAR-RC (calendar year, nearest RC)', () => {
    // 1 Kislev 5786 (21-Nov-2025) → centre 21-Nov-2024, Rosh Chodesh Kislev 1-Dec-2024 (press 1→2), not Rosh Hashanah 5785
    const s = stepYear(CLOCK, rowAt('2025-11-21', 'Rosh Chodesh Kislev'), -1, 'diaspora');
    expect([s.centre, s.select]).toEqual([absFromIso('2024-11-21'), absFromIso('2024-12-01')]);
    // and + year from any Rosh Chodesh row is Tishrei, as before (qa3 e)
    const p = stepYear(CLOCK, rowAt('2025-11-21', 'Rosh Chodesh Kislev'), 1, 'diaspora');
    expect(p).toEqual({ centre: absFromIso('2026-09-12'), select: absFromIso('2026-09-12') });
  });
  it('R-YEAR-SHABBAT-HOLIDAY: Rosh Hashanah 16-Sep-2023 is a Shabbat; Rosh Hashanah 26-Sep-2022 is not', () => {
    expect(dayOfWeek(absFromIso('2023-09-16'))).toBe(SHABBAT);
    expect(dayOfWeek(absFromIso('2022-09-26'))).not.toBe(SHABBAT);
    const s = stepYear(CLOCK, rowAt('2023-09-16', 'Rosh Hashanah'), -1, 'diaspora');
    expect([s.centre, s.select]).toEqual([absFromIso('2022-09-26'), absFromIso('2022-10-08')]);
  });
  it('red (R-YEAR-SHABBAT-HOLIDAY): its conditions. A Shabbat Rosh Hashanah whose year back is a Shabbat (b60 x-rcadar2-3) and Chanukah on a Shabbat (b17) keep their label', () => {
    const b60 = stepYear(CLOCK, rowAt('2027-10-02', 'Rosh Hashanah'), -1, 'diaspora');
    expect([b60.centre, b60.select]).toEqual([absFromIso('2026-09-12'), absFromIso('2026-09-12')]);
    expect(dayOfWeek(absFromIso('2026-12-05'))).toBe(SHABBAT); // Chanukah 5787's first day; Vayeishev has its own row that day
    const ch = stepYear(CLOCK, rowAt('2026-12-05', 'Chanukah'), -1, 'diaspora');
    expect(ch.select).toBe(ch.centre);
    expect(ch.centre).toBe(absFromIso('2025-12-15'));
  });
  it('a weekday Rosh Hashanah −year selects Ha\'azinu (qa10 1; Rosh Hashanah with the rule out), and a Shabbat Rosh Hashanah +year (qa3 f) selects Rosh Hashanah', () => {
    // a weekday Rosh Hashanah (qa10 1, R-YEAR-AWE-AFTER-YK): centred on Rosh Hashanah 5782, Ha'azinu 18-Sep-2021 (the
    // Shabbat after Yom Kippur 5782) selected; with Rosh Hashanah out of the rule, Rosh Hashanah itself
    const wk = stepYear(CLOCK, rowAt('2022-09-26', 'Rosh Hashanah'), -1, 'diaspora');
    expect([wk.centre, wk.select]).toEqual([absFromIso('2021-09-07'), absFromIso('2021-09-18')]);
    const has = AWE_ROWS.has;
    AWE_ROWS.has = (r) => r.label !== 'Rosh Hashanah' && has(r);
    try {
      const w0 = stepYear(CLOCK, rowAt('2022-09-26', 'Rosh Hashanah'), -1, 'diaspora');
      expect([w0.centre, w0.select]).toEqual([absFromIso('2021-09-07'), absFromIso('2021-09-07')]);
    } finally { AWE_ROWS.has = has; }
    expect(session([1], absFromIso('2027-10-02'))[1]).toBe('2-Sept.-2027..11-Oct.-2029 | Rosh Hashanah 21-Sep-2028/22-Sep-2028');
  });
  it('the b76 item 4 row: Mattot 19-Jul-2014 is in the twelfth range, Mattot+Masei 18-Jul-2015 the July after', () => {
    const r = pickerRange(CLOCK, -12);
    const rows = pickerRows(r.from, r.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`);
    expect(rows.filter((x) => /^Mattot/.test(x))).toEqual(['Mattot 19-Jul-2014', 'Mattot+Masei 18-Jul-2015']);
  });
});

describe('qa6 item 2: the Megillah lines of Sukkot 2025 and Pesach 2025 (R-RKS-LATER-SHABBAT)', () => {
  const list = (r: PickerRow, l: Locale = 'diaspora') => rowOptions(r, byName.get(r.reading)!, l).groups
    .map((g) => `${g.title}: ${g.items.map((i) => i.label).join('; ')}`);
  const megillot = (r: PickerRow, l: Locale = 'diaspora') => rowOptions(r, byName.get(r.reading)!, l)
    .groups.filter((g) => g.title.startsWith('Megillah')).flatMap((g) => g.items.map((i) => i.label));
  const shabbatDays = (r: PickerRow) => r.entry!.days.flatMap((d, i) => (dayOfWeek(d.abs) === SHABBAT ? [`day ${i + 1} ${d.option}`] : []));
  it('Sukkot 7-Oct-2025 > 12-Oct-2025: the whole list qa6-2-sukkot2025-a/b/c.png shows, Kohelet last', () => {
    const r = rowAt('2025-10-07', 'Sukkot');
    expect(r.dates).toBe('7-Oct-2025 > 12-Oct-2025');
    expect(list(r)).toEqual([
      "Torah readings (Sukkot): Diaspora - Day 1; Diaspora - Day 1 - Some Sephardim; Diaspora - Day 2; Diaspora - Day 2 - Some Sephardim; Diaspora - Intermed. Day 1 - weekday; Diaspora - Intermed. Day 2 - weekday; Diaspora - Intermed. Day 3 - Shabbat; Diaspora - Intermed. Day 4 - weekday; Shabbat afternoon (V'zot Hab'rachah)",
      'Haftarah readings (Sukkot): Haftarah: Sukkot Day 1; Haftarah: Sukkot Day 2; Haftarah: Sukkot Shabbat Chol Hamoed',
      'Megillah readings (Sukkot): Kohelet/Ecclesiastes',
    ]);
    expect(shabbatDays(r)).toEqual(['day 5 Diaspora - Intermed. Day 3 - Shabbat']);
  });
  it('Pesach 13-Apr-2025 > 20-Apr-2025: the whole list qa6-2-pesach2025-a/b/c.png shows, Shir HaShirim last, its only Shabbat the seventh day', () => {
    const r = rowAt('2025-04-13', 'Pesach');
    expect(r.dates).toBe('13-Apr-2025 > 20-Apr-2025');
    expect(list(r)).toEqual([
      "Torah readings (Pesach): Diaspora - Day 1 (Weekday); Diaspora - Day 2; Diaspora - Intermed. Day 1 (except Shabbat); Diaspora - Intermed. Day 2 (except Sunday); Diaspora - Intermed. Day 3 (exc. Mon. or Shab.); Diaspora - Intermed. Day 4; Diaspora - Day 7 (Shabbat); Diaspora - Day 8 (Weekday); Shabbat afternoon (Sh'mini)",
      'Haftarah readings (Pesach): Haftarah: Pesach Day 1; Haftarah: Pesach Day 2; Haftarah: Pesach Day 7 - Diaspora; Haftarah: Pesach Day 8',
      'Megillah readings (Pesach): Shir HaShirim',
    ]);
    expect(shabbatDays(r)).toEqual(['day 7 Diaspora - Day 7 (Shabbat)']);
  });
  it('the earlier observations hold: Pesach 2026 lists Shir HaShirim; Sukkot 2026 (Shabbat its first day) and Shavuot 2026 (Shabbat its second) nothing', () => {
    expect(megillot(rowAt('2026-04-02', 'Pesach'))).toEqual(['Shir HaShirim']);
    expect(megillot(rowAt('2026-09-26', 'Sukkot'))).toEqual([]);
    expect(shabbatDays(rowAt('2026-09-26', 'Sukkot'))).toEqual([`day 1 ${rowAt('2026-09-26', 'Sukkot').entry!.days[0].option}`]);
    expect(megillot(rowAt('2026-05-22', 'Shavuot'))).toEqual([]);
    expect(shabbatDays(rowAt('2026-05-22', 'Shavuot')).map((d) => d.slice(0, 5))).toEqual(['day 2']);
  });
  it('red: the refuted rules. A Shabbat Chol HaMoed only (R-RKS-SHABBAT-CHM) misses Pesach 2025; "Pesach always, the others never" misses Sukkot 2025', () => {
    const chmOnly = (r: PickerRow) => r.entry!.days.some((d) => dayOfWeek(d.abs) === SHABBAT && /Intermed\./.test(d.option ?? ''));
    expect(chmOnly(rowAt('2025-04-13', 'Pesach'))).toBe(false); // yet the shot lists Shir HaShirim
    expect(megillot(rowAt('2025-10-07', 'Sukkot'))).toEqual(['Kohelet/Ecclesiastes']); // yet "others never" lists none
  });
  it('R-CHM-HAFTARAH-SHABBAT: Pesach 2025 (no Shabbat Chol HaMoed) lists none of the four "Pesach Shabbat Chol HaMoed" haftarot, Pesach 2026 all four; Sukkot\'s "Chol Hamoed" one either way', () => {
    const haft = (r: PickerRow) => list(r).find((g) => g.startsWith('Haftarah'))!;
    expect(haft(rowAt('2025-04-13', 'Pesach'))).not.toMatch(/Chol HaMoed/);
    expect((haft(rowAt('2026-04-02', 'Pesach')).match(/Pesach Shabbat Chol HaMoed/g) ?? []).length).toBe(4);
    expect(haft(rowAt('2026-09-26', 'Sukkot'))).toMatch(/Sukkot Shabbat Chol Hamoed/); // m7 pg06-r07, no Shabbat Chol HaMoed
    expect(haft(rowAt('2025-10-07', 'Sukkot'))).toMatch(/Sukkot Shabbat Chol Hamoed/);
  });
  it('red: the Pesach 2025 row without its seventh day lists no Shir HaShirim', () => {
    const r = rowAt('2025-04-13', 'Pesach');
    const cut = { ...r, entry: { ...r.entry!, days: r.entry!.days.filter((d) => d.abs !== absFromIso('2025-04-19')) } };
    expect(megillot(cut)).toEqual([]);
  });
});
