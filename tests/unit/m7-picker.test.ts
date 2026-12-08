/**
 * M7 picker: the range, the left list and the R8 spot checks, against the reference's captures of the original
 * (shots/m7/, reference msgs 50598 and 50599; docs/OBSERVED.md "M7 picker"). The R5/R6 golden rows (every row of the default
 * range with its preselected option) are gated in tests/corpus/m7-picker.test.ts, which needs sedrot.xml.
 */
import { absFromIso, formatPickerDate, isoDate } from '../../src/core/calendar/hebrew';
import {
  initialRow, listsRoshChodesh, pickerRange, pickerRows, rangeAround, rangeLabel, shiftHebrewYears, shownCycle, stepCentre, stepYear, torahCycleOf, vzotDate, withHeaders, type PickerFilter, type PickerRow,
} from '../../src/core/calendar/picker';
import type { Locale } from '../../src/core/calendar/parsha';
import { loadPickerPrefs, savePickerPrefs } from '../../src/ui/pickerPrefs';

const TODAY = absFromIso('2026-12-04'); // 24 Kislev 5787, the day of the reference's captures
const iso = (a: number) => isoDate(a);
const list = (offset: number, locale: Locale, filter: PickerFilter = 'all') => {
  const r = pickerRange(TODAY, offset);
  return pickerRows(r.from, r.to, locale, filter);
};
const text = (rows: PickerRow[]) => rows.map((r) => `${r.label} | ${r.dates}`);
/** The rows between two ISO dates (inclusive), as "label | dates". */
const between = (rows: PickerRow[], lo: string, hi: string) =>
  text(rows.filter((r) => iso(r.abs!) >= lo && iso(r.abs!) <= hi));

describe('range and the ±year buttons (r8-*-range.png)', () => {
  it.each([
    [0, '2025-11-14', '2027-12-24'],
    [-1, '2024-11-23', '2027-01-02'], // Vayeishev 13-Dec-2025 (the old KNOWN GAP, closed by b17)
    [3, '2028-11-12', '2030-12-22'], // −1, then +4
    [9, '2034-12-06', '2037-01-14'], // then +6
  ])('offset %i → %s .. %s (observed, exact)', (k, from, to) => {
    const r = pickerRange(TODAY, k);
    expect([iso(r.from), iso(r.to)]).toEqual([from, to]);
  });
  /** One press of a ±year button, the list selecting its opening row first (as the dialog does). */
  const press = (c: number, d: number) => {
    const r = rangeAround(c);
    const rows = pickerRows(r.from, r.to, 'diaspora', 'all');
    return stepCentre(c, rows[initialRow(rows, c)], d, 'diaspora');
  };
  it('the r8 click path itself: −1, then +4 (12-Nov-2028), then +6 (6-Dec-2034)', () => {
    let c = press(TODAY, -1);
    expect(iso(rangeAround(c).from)).toBe('2024-11-23');
    for (let i = 0; i < 4; i++) c = press(c, 1);
    expect(iso(rangeAround(c).from)).toBe('2028-11-12');
    for (let i = 0; i < 6; i++) c = press(c, 1);
    expect([iso(rangeAround(c).from), iso(rangeAround(c).to)]).toEqual(['2034-12-06', '2037-01-14']);
  });
  it('the observed 3-Dec-2026 range (picker-breisheet-shabbat.png) is today ± 385 too', () => {
    const r = pickerRange(absFromIso('2026-12-03'), 0);
    expect([iso(r.from), iso(r.to)]).toEqual(['2025-11-13', '2027-12-23']);
  });
  // Reference batch 17 (shots/b17/1-range-*.png, README item 1): clock 5-Dec-2026, Chanukah selected; every range is centred
  // on Chanukah's first day (25 Kislev) of its year, and +3 from −3 gives back offset 0's labels exactly.
  it.each([
    [-3, '18-Nov.-2022', '27-Dec.-2024'],
    [-2, '7-Dec.-2023', '15-Jan.-2026'],
    [-1, '25-Nov.-2024', '4-Jan.-2027'],
    [0, '15-Nov.-2025', '25-Dec.-2027'],
    [1, '5-Dec.-2026', '13-Jan.-2029'],
    [2, '24-Nov.-2027', '2-Jan.-2030'],
  ])('b17, clock 5-Dec-2026: offset %i → From %s To %s', (k, from, to) => {
    const r = pickerRange(absFromIso('2026-12-05'), k);
    expect([rangeLabel(r.from), rangeLabel(r.to)]).toEqual([from, to]);
  });
  it('b17: "+ year" three times from −3 returns to offset 0', () => {
    let c = pickerRange(absFromIso('2026-12-05'), -3).centre;
    for (let i = 0; i < 3; i++) c = press(c, 1);
    expect(iso(c)).toBe('2026-12-05');
  });
  it('with no dated row the centre keeps its Hebrew date; Adar follows Purim (UNVERIFIED)', () => {
    expect(iso(shiftHebrewYears(absFromIso('2026-03-03'), 1))).toBe('2027-03-23'); // 14 Adar 5786 → 14 Adar II 5787
    expect(iso(shiftHebrewYears(absFromIso('2027-03-23'), 1))).toBe('2028-03-12'); // 14 Adar II 5787 → 14 Adar 5788
    expect(iso(stepCentre(absFromIso('2026-12-05'), undefined, -1, 'diaspora'))).toBe('2025-12-15'); // 25 Kislev
  });
  it('labels read "14-Nov.-2025"', () => {
    expect(rangeLabel(absFromIso('2025-11-14'))).toBe('14-Nov.-2025');
    expect(rangeLabel(absFromIso('2027-12-24'))).toBe('24-Dec.-2027');
    expect(rangeLabel(absFromIso('2026-07-01'))).toBe('1-July-2026'); // b10 1a
    expect(rangeLabel(absFromIso('2028-08-09'))).toBe('9-Aug.-2028'); // b10 1a
  });
  it('b14-1: May and June whole, September "Sept.", October "Oct." (shots/b14/1a, 1b)', () => {
    expect(rangeLabel(absFromIso('2026-05-21'))).toBe('21-May-2026'); // 1a, clock 10-Jun-2027
    expect(rangeLabel(absFromIso('2028-06-29'))).toBe('29-June-2028'); // 1a
    expect(rangeLabel(absFromIso('2026-09-20'))).toBe('20-Sept.-2026'); // 1b, clock 10-Oct-2027
    expect(rangeLabel(absFromIso('2028-10-29'))).toBe('29-Oct.-2028'); // 1b
    // every month seen so far (b10, b14): only January and February are not, and follow the same style (UNVERIFIED)
    const seen = ['2026-03-05', '2026-04-05', '2026-05-05', '2026-06-27', '2026-07-01', '2028-08-05', '2026-09-20', '2028-10-29', '2025-11-15', '2027-12-25'];
    expect(seen.map((d) => rangeLabel(absFromIso(d)).split('-')[1])).toEqual(['Mar.', 'Apr.', 'May', 'June', 'July', 'Aug.', 'Sept.', 'Oct.', 'Nov.', 'Dec.']);
  });
});

// Reference batch 22 item 1 (shots/b22/1a..1j, README): clock 7-Dec-2026, Diaspora. A row clicked, then ±year: the selection
// goes to the same parasha a year on or back, combined or split as read that year; the range centres on the row holding
// the first parasha, the list selects the row holding the last. Each step starts from the row the reference clicked.
describe('±year from a clicked parasha row (door batch 22 item 1)', () => {
  const g = (d: string) => absFromIso(d);
  /** Select `label` at `date` in the range around `centre`, press `deltas`, and record each range and selection. */
  const path = (centre: string, label: string, date: string, deltas: number[]) => {
    let c = g(centre);
    let rows = pickerRows(rangeAround(c).from, rangeAround(c).to, 'diaspora', 'all');
    let row = rows.find((r) => r.label === label && iso(r.abs!) === date)!;
    expect(row, `${label} ${date} in the range`).toBeTruthy();
    return deltas.map((d) => {
      const s = stepYear(c, row, d, 'diaspora');
      c = s.centre;
      const r = rangeAround(c);
      rows = pickerRows(r.from, r.to, 'diaspora', 'all');
      row = rows[initialRow(rows, s.select)];
      return [rangeLabel(r.from), rangeLabel(r.to), `${row.label} | ${row.dates}`];
    });
  };
  it('a) the default range is 17-Nov.-2025 .. 27-Dec.-2027 (1a)', () => {
    const r = pickerRange(g('2026-12-07'), 0);
    expect([rangeLabel(r.from), rangeLabel(r.to)]).toEqual(['17-Nov.-2025', '27-Dec.-2027']);
  });
  it("a) Vayakhel 6-Mar-2027 +year → Vayakhel+P'kudei 2028 (1c); −year → P'kudei 13-Mar-2027, not Vayakhel (1d)", () => {
    expect(path('2026-12-07', 'Vayakhel', '2027-03-06', [1, -1])).toEqual([
      ['6-Mar.-2027', '14-Apr.-2029', "Vayakhel+P'kudei | 25-Mar-2028"],
      ['14-Feb.-2026', '25-Mar.-2028', "P'kudei | 13-Mar-2027"],
    ]);
  });
  it("b) M'tzora 17-Apr-2027 +year → Tazria+M'tzora 2028 (1f); −year → M'tzora 17-Apr-2027 (1g)", () => {
    expect(path('2027-03-06', "M'tzora", '2027-04-17', [1, -1])).toEqual([
      ['10-Apr.-2027', '19-May-2029', "Tazria+M'tzora | 29-Apr-2028"],
      ['21-Mar.-2026', '29-Apr.-2028', "M'tzora | 17-Apr-2027"],
    ]);
  });
  it("c) Tazria+M'tzora 18-Apr-2026 +year → M'tzora 17-Apr-2027, the range unchanged (1i); +year → 2028 (1j)", () => {
    expect(path('2027-04-10', "Tazria+M'tzora", '2026-04-18', [1, 1])).toEqual([
      ['21-Mar.-2026', '29-Apr.-2028', "M'tzora | 17-Apr-2027"],
      ['10-Apr.-2027', '19-May-2029', "Tazria+M'tzora | 29-Apr-2028"],
    ]);
  });
});


describe('left list, default range (r1/r2)', () => {
  const dia = list(0, 'diaspora'), il = list(0, 'israel');
  it('starts with Chayei Sarah 15-Nov-2025 and ends with Vayishlach 18-Dec-2027', () => {
    for (const rows of [dia, il]) {
      expect(text(rows)[0]).toBe('Chayei Sarah | 15-Nov-2025');
      expect(text(rows).at(-1)).toBe('Vayishlach | 18-Dec-2027');
    }
  });
  it('book headers sit where the original puts them; holidays inside the current book', () => {
    const items = withHeaders(dia);
    const at = (label: string) => {
      const i = items.findIndex((x) => 'row' in x && `${x.row.label} | ${x.row.dates}` === label);
      const h = items.slice(0, i).reverse().find((x) => 'header' in x) as { header: string };
      return h.header;
    };
    expect('header' in items[0] && items[0].header).toBe("B'reisheet/Genesis");
    expect(at('Rosh Chodesh Nisan | 19-Mar-2026')).toBe("Sh'mot/Exodus");
    expect(at('Simchat Torah | 4-Oct-2026')).toBe("D'varim/Deuteronomy");
    expect(at("V'zot Hab'rachah | Mon,Thu+Shab from 24-Sep-2026")).toBe("D'varim/Deuteronomy");
    expect(at('Chanukah | 5-Dec-2026 > 12-Dec-2026')).toBe("B'reisheet/Genesis");
    expect(items.filter((x) => 'header' in x).map((x) => (x as { header: string }).header)).toEqual([
      "B'reisheet/Genesis", "Sh'mot/Exodus", 'Vayikra/Leviticus', "B'midbar/Numbers", "D'varim/Deuteronomy",
      "B'reisheet/Genesis", "Sh'mot/Exodus", 'Vayikra/Leviticus', "B'midbar/Numbers", "D'varim/Deuteronomy", "B'reisheet/Genesis",
    ]);
  });
  it('holidays and Rosh Chodesh are red; parshiot and V\'zot Hab\'rachah are not', () => {
    expect(dia.filter((r) => r.red).every((r) => r.kind === 'holiday' || r.kind === 'roshChodesh')).toBe(true);
    expect(dia.find((r) => r.kind === 'vzot')!.red).toBe(false);
  });
  it('Israel 2026: Pesach to 8-Apr, one-day Shavuot, Nasso 23-May, Chukkat and Balak apart, no Simchat Torah', () => {
    expect(between(il, '2026-04-01', '2026-04-10')).toEqual(['Pesach | 2-Apr-2026 > 8-Apr-2026']);
    expect(between(il, '2026-05-22', '2026-06-27')).toEqual([
      'Shavuot | 22-May-2026', 'Nasso | 23-May-2026', "B'ha'alotcha | 30-May-2026", "Sh'lach | 6-Jun-2026", 'Korach | 13-Jun-2026',
      'Rosh Chodesh Tammuz | 15-Jun-2026/16-Jun-2026', 'Chukkat | 20-Jun-2026', 'Balak | 27-Jun-2026',
    ]);
    expect(between(il, '2026-10-02', '2026-10-10')).toEqual([
      'Hoshana Rabbah | 2-Oct-2026', "Sh'mini Atzeret | 3-Oct-2026", "B'reisheet | 10-Oct-2026",
    ]);
  });
  it('both modes: "V\'zot Hab\'rachah | Mon,Thu+Shab from 24-Sep-2026"', () => {
    for (const rows of [dia, il]) expect(text(rows)).toContain("V'zot Hab'rachah | Mon,Thu+Shab from 24-Sep-2026");
  });
  it('the row selected on open: the first on or after the centre (Vayeishev 5-Dec-2026, before Chanukah)', () => {
    expect(text([dia[initialRow(dia, TODAY)]])).toEqual(['Vayeishev | 5-Dec-2026']);
    const hol = list(0, 'diaspora', 'holidays');
    expect(text([hol[initialRow(hol, TODAY)]])).toEqual(['Chanukah | 5-Dec-2026 > 12-Dec-2026']);
  });
  // The open reading no longer counts (b8 1a): gv/1d (Mishpatim as Shekalim) and b5 yhk-1b (Vayeitzei 21-Nov-2026),
  // both opened from the picker on 4-Dec-2026, reopen on Vayeishev 5-Dec-2026, which is step 2 of initialRow anyway.
});

describe("opening on TODAY's row (R-PICKER-REOPEN, b6 yhk-r1/r2, door msg 50991)", () => {
  // b6: clock 5-Dec-2026, B'reisheet opened from Recent at launch. The first open and the reopen after Cancel both
  // select "Chanukah 5-Dec-2026 > 12-Dec-2026" (not B'reisheet, not Vayeishev 5-Dec-2026, which sorts before it).
  const DAY = absFromIso('2026-12-05');
  const r = pickerRange(DAY, 0);
  const rows = pickerRows(r.from, r.to, 'diaspora', 'all');
  it('the range is 15-Nov-2025 .. 25-Dec-2027 (as yhk-r1)', () => {
    expect([iso(r.from), iso(r.to)]).toEqual(['2025-11-15', '2027-12-25']);
  });
  it('the Chanukah row', () => {
    expect(text([rows[initialRow(rows, DAY)]])).toEqual(['Chanukah | 5-Dec-2026 > 12-Dec-2026']);
  });
  it('a later day inside Chanukah with no other row opens on it (b8 1b shows "contains" for 10-Dec)', () => {
    expect(text([rows[initialRow(rows, absFromIso('2026-12-08'))]])).toEqual(['Chanukah | 5-Dec-2026 > 12-Dec-2026']);
  });
});

describe('tie-breaks (R-PICKER-REOPEN, b8 1a/1b, shots/b8): the next Shabbat; the later of two rows', () => {
  it("3-Dec-2026 (Thursday, no row contains it), B'reisheet opened from Recent: the next Shabbat, Vayeishev 5-Dec-2026, NOT B'reisheet (1a)", () => {
    const DAY = absFromIso('2026-12-03');
    const r = pickerRange(DAY, 0);
    const rows = pickerRows(r.from, r.to, 'diaspora', 'all');
    expect(text([rows[initialRow(rows, DAY)]])).toEqual(['Vayeishev | 5-Dec-2026']);
  });
  it('10-Dec-2026 (Chanukah and Rosh Chodesh Tevet both contain it): the later row, Rosh Chodesh Tevet (1b)', () => {
    const DAY = absFromIso('2026-12-10');
    const r = pickerRange(DAY, 0);
    const rows = pickerRows(r.from, r.to, 'diaspora', 'all');
    expect(text([rows[initialRow(rows, DAY)]])).toEqual(['Rosh Chodesh Tevet | 10-Dec-2026/11-Dec-2026']);
  });
});

describe('Holidays only (r3, with the door\'s correction msg 50599: it follows the mode)', () => {
  const dia = list(0, 'diaspora', 'holidays'), il = list(0, 'israel', 'holidays');
  it('one section "Holidays", no parshiot, no V\'zot Hab\'rachah', () => {
    for (const rows of [dia, il]) {
      expect(new Set(rows.map((r) => r.section))).toEqual(new Set(['Holidays']));
      expect(rows.every((r) => r.kind === 'holiday' || r.kind === 'roshChodesh')).toBe(true);
    }
  });
  it('Diaspora rows as observed', () => {
    expect(text(dia).slice(0, 8)).toEqual([
      'Rosh Chodesh Kislev | 21-Nov-2025', 'Chanukah | 15-Dec-2025 > 22-Dec-2025', 'Fast of Tevet | 30-Dec-2025',
      'Rosh Chodesh Shevat | 19-Jan-2026', 'Rosh Chodesh Adar | 17-Feb-2026/18-Feb-2026', 'Fast of Esther | 2-Mar-2026',
      'Purim | 3-Mar-2026', 'Rosh Chodesh Nisan | 19-Mar-2026',
    ]);
    expect(text(dia)).toContain('Shavuot | 22-May-2026/23-May-2026');
    expect(text(dia)).toContain('Simchat Torah | 4-Oct-2026');
    expect(text(dia).at(-1)).toBe('Rosh Chodesh Kislev | 30-Nov-2027/1-Dec-2027');
  });
  it('Israel: Pesach 2-Apr > 8-Apr and 22-Apr > 28-Apr, Shavuot one day, no Simchat Torah, Sukkot as in Diaspora', () => {
    const t = text(il);
    expect(t).toContain('Pesach | 2-Apr-2026 > 8-Apr-2026');
    expect(t).toContain('Pesach | 22-Apr-2027 > 28-Apr-2027');
    expect(t).toContain('Shavuot | 22-May-2026');
    expect(t).toContain('Shavuot | 11-Jun-2027');
    expect(t.some((x) => x.startsWith('Simchat Torah'))).toBe(false);
    const sa = t.indexOf("Sh'mini Atzeret | 3-Oct-2026");
    expect(t[sa + 1]).toBe('Rosh Chodesh Heshvan | 11-Oct-2026/12-Oct-2026');
    expect(t).toContain('Sukkot | 26-Sep-2026 > 1-Oct-2026');
    expect(text(dia)).toContain('Sukkot | 26-Sep-2026 > 1-Oct-2026');
  });
});

describe('undated filters (r4, r7)', () => {
  it('Tehillim: four rows, no dates', () => {
    expect(text(list(0, 'israel', 'tehillim'))).toEqual([
      'Daily Tehillim (complete each month) | ', 'Daily Tehillim (complete each week) | ', 'Tehillim by Chapter | ', 'Tehillim by Book | ',
    ]);
  });
  it('Megillot: one row "Megillot", no date', () => {
    expect(text(list(0, 'diaspora', 'megillot'))).toEqual(['Megillot | ']);
  });
});

describe('Rosh Chodesh rows the original leaves out', () => {
  it('a one-day Rosh Chodesh on Shabbat (Shevat 9-Jan-2027) is not listed', () => {
    expect(between(list(0, 'diaspora'), '2027-01-02', '2027-01-16')).toEqual(["Sh'mot | 2-Jan-2027", "Va'eira | 9-Jan-2027", 'Bo | 16-Jan-2027']);
  });
  // Rosh Chodesh Tevet across eight years (r1, r8-2025, r8-2029, r8-2035): listed only with a Monday or Thursday.
  it.each([
    ['2024-12-31', '2025-01-01', false], ['2025-12-20', '2025-12-21', false], ['2026-12-10', '2026-12-11', true],
    ['2028-12-18', '2028-12-19', true], ['2029-12-07', null, false], ['2034-12-12', '2034-12-13', false],
    ['2035-12-31', '2036-01-01', true], ['2036-12-19', null, false],
  ])('Rosh Chodesh Tevet %s %s: listed %s', (a, b, want) => {
    expect(listsRoshChodesh([a, b].filter((x): x is string => !!x).map(absFromIso))).toBe(want);
  });
});

describe("V'zot Hab'rachah row: the first Mon/Thu after Ha'azinu, before Sukkot, not Yom Kippur (r1, r8)", () => {
  it.each([
    [5786, '2025-10-06'], [5787, '2026-09-24'], [5788, '2027-10-14'], [5790, null], [5791, '2030-10-10'],
    [5796, '2035-10-08'], [5797, null],
  ])('%i → %s', (y, want) => {
    const a = vzotDate(y);
    expect(a === null ? null : iso(a)).toBe(want);
  });
});

describe('R8 spot checks', () => {
  it('Mar 2025 (Diaspora): Vayakhel 22-Mar and P\'kudei 29-Mar apart', () => {
    expect(between(list(-1, 'diaspora'), '2025-03-15', '2025-03-30')).toEqual([
      'Ki Tissa | 15-Mar-2025', 'Vayakhel | 22-Mar-2025', "P'kudei | 29-Mar-2025", 'Rosh Chodesh Nisan | 30-Mar-2025',
    ]);
  });
  // DIVERGENCE (docs/OBSERVED.md "M7 picker", original's calendar error): the original lists "Nitzavim+Vayeilech
  // 13-Sep-2025" where Ki Tavo belongs, in both modes. We list the real sequence. RH 5786 is a Tuesday, so Nitzavim and
  // Vayeilech are read apart (Vayeilech on Shabbat Shuva).
  const ORIGINAL_SEP_2025 = [
    'Ki Teitzei | 6-Sep-2025', 'Nitzavim+Vayeilech | 13-Sep-2025', 'Nitzavim | 20-Sep-2025', 'Rosh Hashanah | 23-Sep-2025/24-Sep-2025',
    'Fast of Gedalia | 25-Sep-2025', 'Vayeilech | 27-Sep-2025', 'Yom Kippur | 2-Oct-2025', "Ha'azinu | 4-Oct-2025",
  ];
  it.each(['diaspora', 'israel'] as const)('Sep 2025 (%s): Ki Tavo 13-Sep, not the original\'s Nitzavim+Vayeilech', (loc) => {
    const ours = between(list(-1, loc), '2025-09-06', '2025-10-04');
    expect(ours).toEqual([
      'Ki Teitzei | 6-Sep-2025', 'Ki Tavo | 13-Sep-2025', 'Nitzavim | 20-Sep-2025', 'Rosh Hashanah | 23-Sep-2025/24-Sep-2025',
      'Fast of Gedalia | 25-Sep-2025', 'Vayeilech | 27-Sep-2025', 'Yom Kippur | 2-Oct-2025', "Ha'azinu | 4-Oct-2025",
    ]);
    // The only difference from the original is that one row.
    expect(ours.filter((x, i) => x !== ORIGINAL_SEP_2025[i])).toEqual(['Ki Tavo | 13-Sep-2025']);
  });
  it('2029 Israel: Pesach 31-Mar > 6-Apr, B\'har 5-May and B\'chukotai 12-May apart; Diaspora reads them together', () => {
    const il = list(3, 'israel'), dia = list(3, 'diaspora');
    expect(text(il)).toContain('Pesach | 31-Mar-2029 > 6-Apr-2029');
    expect(text(dia)).toContain('Pesach | 31-Mar-2029 > 7-Apr-2029');
    expect(between(il, '2029-05-05', '2029-05-12')).toEqual(["B'har | 5-May-2029", "B'chukotai | 12-May-2029"]);
    expect(between(dia, '2029-05-05', '2029-05-12')).toEqual(["Emor | 5-May-2029", "B'har+B'chukotai | 12-May-2029"]);
  });
  it('2035 Diaspora: Nasso 9-Jun, Shavuot 13/14-Jun, Mattot 28-Jul and Masei 4-Aug apart', () => {
    const dia = list(9, 'diaspora');
    expect(between(dia, '2035-06-02', '2035-06-16')).toEqual([
      "B'midbar | 2-Jun-2035", 'Rosh Chodesh Sivan | 8-Jun-2035', 'Nasso | 9-Jun-2035', 'Shavuot | 13-Jun-2035/14-Jun-2035',
      "B'ha'alotcha | 16-Jun-2035",
    ]);
    expect(between(dia, '2035-07-24', '2035-08-06')).toEqual([
      'Fast of Tammuz | 24-Jul-2035', 'Mattot | 28-Jul-2035', 'Masei | 4-Aug-2035', 'Rosh Chodesh Av | 6-Aug-2035',
    ]);
  });
  it('a holiday running past the end of the range is not listed (Chanukah 21-Dec-2030, range ends 22-Dec-2030)', () => {
    const dia = list(3, 'diaspora');
    expect(text(dia).at(-1)).toBe('Vayeishev | 21-Dec-2030');
    expect(text(dia).some((x) => x.startsWith('Chanukah | 21-Dec-2030'))).toBe(false);
  });
  it('the 2034-37 range opens on Chanukah 7-Dec-2034 under B\'reisheet/Genesis and selects Chanukah 26-Dec-2035', () => {
    const r = pickerRange(TODAY, 9);
    const rows = list(9, 'diaspora');
    expect(withHeaders(rows).slice(0, 2)).toEqual([{ header: "B'reisheet/Genesis" }, expect.objectContaining({ index: 0 })]);
    expect(text(rows)[0]).toBe('Chanukah | 7-Dec-2034 > 14-Dec-2034');
    expect(text([rows[initialRow(rows, r.centre)]])).toEqual(['Chanukah | 26-Dec-2035 > 2-Jan-2036']);
    expect(formatPickerDate(r.centre)).toBe('26-Dec-2035');
  });
});

describe('picker prefs (mode, filter, cycle and annual-maftir box persist; bad values fall back)', () => {
  const mem = () => {
    const m = new Map<string, string>();
    return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
  };
  it('round-trips', () => {
    const s = mem();
    savePickerPrefs({ locale: 'israel', filter: 'tehillim', cycle: 2, annualMaftir: true }, s);
    expect(loadPickerPrefs(s)).toEqual({ locale: 'israel', filter: 'tehillim', cycle: 2, annualMaftir: true });
    savePickerPrefs({ locale: 'diaspora', filter: 'all', cycle: 1, annualMaftir: false, cycleFrom: 5786 }, s);
    expect(loadPickerPrefs(s)).toEqual({ locale: 'diaspora', filter: 'all', cycle: 1, annualMaftir: false, cycleFrom: 5786 });
  });
  it('defaults on missing, corrupt or unknown values', () => {
    const s = mem();
    expect(loadPickerPrefs(s)).toEqual({ locale: 'diaspora', filter: 'all', cycle: 0, annualMaftir: false });
    s.setItem('tt.picker', '{not json');
    expect(loadPickerPrefs(s)).toEqual({ locale: 'diaspora', filter: 'all', cycle: 0, annualMaftir: false });
    s.setItem('tt.picker', JSON.stringify({ locale: 'mars', filter: 'custom', cycle: 4, annualMaftir: 'yes' }));
    expect(loadPickerPrefs(s)).toEqual({ locale: 'diaspora', filter: 'all', cycle: 0, annualMaftir: false });
    s.setItem('tt.picker', JSON.stringify({ locale: 'israel', filter: 'megillot' }));
    expect(loadPickerPrefs(s)).toEqual({ locale: 'israel', filter: 'megillot', cycle: 0, annualMaftir: false });
  });
});

describe('R-CYCLE-FOLLOWS-ROW: the cycle dropdown\'s year follows the row\'s Torah cycle (tt-v3k1, door batch 53 item 2)', () => {
  // shots/b53/2-cycle: fresh launch, All Readings, In Diaspora, "Use annual maftir" unticked; s0c: "Triennial reading -
  // year 1" chosen on Chanukah 15-Dec-2025; then only row clicks. The request's column H (Hebrew cycle year from
  // Simchat Torah) at every step; G (Gregorian year), H' (Hebrew year from Rosh Hashanah), S (running count) and N (no
  // change, our old behaviour) each fail at least one step.
  const from = torahCycleOf(absFromIso('2025-12-15'), 'diaspora');
  const STEPS: Array<[string, string, number]> = [
    ['s0c-year1-chosen.png', '2025-12-15', 1],
    ['s1-shmot-2026.png', '2026-01-10', 1],
    ['s2-reeh-2026.png', '2026-08-08', 1],
    ['s3-haazinu-2026.png', '2026-09-19', 1], // 8 Tishrei 5787: before Simchat Torah, still the 5786 cycle
    ['s4-breisheet-2026.png', '2026-10-10', 2],
    ['s5-chanukah-2026.png', '2026-12-05', 2],
    ['s6-shmot-2027.png', '2027-01-02', 2],
    ['s7-chanukah-2025.png', '2025-12-15', 1], // back to 1: a function of the row, not a running count
    ['s8a-reeh-2026.png', '2026-08-08', 1],
    ['s8b-reeh-2027.png', '2027-08-28', 2],
  ];
  it.each(STEPS)('%s: %s shows year %i', (_shot, day, year) => {
    expect(shownCycle(1, from, absFromIso(day), 'diaspora')).toBe(year);
  });
  it('the cycle starts on Simchat Torah (23 Tishrei Diaspora, 22 Israel), not Rosh Hashanah', () => {
    expect(torahCycleOf(absFromIso('2026-09-19'), 'diaspora')).toBe(5786); // Ha'azinu, 8 Tishrei 5787
    expect(torahCycleOf(absFromIso('2026-10-03'), 'diaspora')).toBe(5786); // Sh'mini Atzeret, 22 Tishrei
    expect(torahCycleOf(absFromIso('2026-10-04'), 'diaspora')).toBe(5787); // Simchat Torah, 23 Tishrei
    expect(torahCycleOf(absFromIso('2026-10-03'), 'israel')).toBe(5787); // Simchat Torah in Israel, 22 Tishrei
  });
  it('Annual stays Annual; no anchor or no date keeps the chosen year; wraps 3 -> 1 (UNVERIFIED)', () => {
    expect(shownCycle(0, from, absFromIso('2027-01-02'), 'diaspora')).toBe(0);
    expect(shownCycle(2, null, absFromIso('2027-01-02'), 'diaspora')).toBe(2);
    expect(shownCycle(2, from, undefined, 'diaspora')).toBe(2);
    expect(shownCycle(3, from, absFromIso('2027-01-02'), 'diaspora')).toBe(1);
    expect(shownCycle(1, from, absFromIso('2024-12-28'), 'diaspora')).toBe(3);
  });
});
