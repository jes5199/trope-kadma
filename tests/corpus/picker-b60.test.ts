/**
 * Reference batch 60 part B (2026-12-08): the Select reading dialog and the calendar IN ISRAEL, against
 * $TT_HANDOFF/shots/b60/picker/ (README.txt items 4-9, SHA256SUMS verified, 67 shots, every one read).
 * "In Israel" was clicked before any row was picked. Every expectation below is transcribed from the shot it names.
 *
 * Rules the shots brought (src/core/calendar/picker.ts, month.ts): R-RC-FIRST-DAY-OPTION, R-DAY-N-SPAN,
 * R-RKS-NOT-LISTED, R-HOLIDAYS-ONLY-FIRST-DAY (now R-RANGE-END-OVERHANG, QA16), R-YEAR-NO-MATCH-TISHREI, R-CAL-ONE-DAY-NUMBER, R-CAL-ISRU-CHAG-ISRAEL,
 * R-CAL-CHAZON-NACHAMU and the black Pesach Sheni / Lag B"Omer / Tu B'Av; tt-hq3y (Sh'mini Atzeret's Details carry no
 * Maftir in the original) settled by R-MAFTIR-CYCLE4 (reference b65 6). Reference asks: tt-9ar1 (Holidays only past the range end), tt-j1d0 (the row on
 * 8-Dec-2026, israel-opened.png).
 */
import { parseSedrot, type SedrotReading } from '../../src/core/catalog/sedrot';
import { absFromIso } from '../../src/core/calendar/hebrew';
import {
  detailsText, initialRow, pickerRange, pickerRows, rangeAround, rangeLabel, rowOptions, stepYear, type CycleChoice, type PickerRow,
} from '../../src/core/calendar/picker';
import { monthView, type CalCell } from '../../src/core/calendar/month';
import type { Locale } from '../../src/core/calendar/parsha';
import { loadPickerPrefs, savePickerPrefs, DEFAULT_PICKER_PREFS } from '../../src/ui/pickerPrefs';
import { readData } from '../helpers/data';

const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const byName = new Map<string, SedrotReading>(sedrot.map((r) => [r.name, r]));
const IL: Locale = 'israel';

/** The row `label` starting on `iso`, from a list around it. */
const rowAt = (label: string, iso: string, loc: Locale = IL): PickerRow => {
  const c = absFromIso(iso);
  const r = pickerRows(c - 400, c + 400, loc, 'all').find((x) => x.label === label && x.abs === c);
  if (!r) throw new Error(`no row ${label} ${iso}`);
  return r;
};
/** The middle column as shown: group titles and option lines; the preselected line marked "*". */
const middle = (r: PickerRow, loc: Locale = IL, cyc?: CycleChoice) => {
  const o = rowOptions(r, byName.get(r.reading)!, loc, cyc);
  return o.groups.flatMap((g, gi) => [`# ${g.title}`, ...g.items.map((it, ii) => (gi === o.preselected[0] && ii === o.preselected[1] ? `*${it.label}` : it.label))]);
};
/** The Details pane of the option line `label`. */
const details = (r: PickerRow, label: string, loc: Locale = IL, cyc?: CycleChoice) => {
  const o = rowOptions(r, byName.get(r.reading)!, loc, cyc);
  const it = o.groups.flatMap((g) => g.items).find((i) => i.label === label);
  if (!it) throw new Error(`no option ${label}`);
  return detailsText(o.reading, it).split('\n');
};
const RULE = '---------------------';

describe('b60 item 4: option lists and Details in Israel', () => {
  it('Shavuot 22-May-2026: "Day 1" and "Haftarah Day 1" only (R-DAY-N-SPAN, R-RKS-NOT-LISTED; 4-shavuot-row.png, 4-shavuot-mid1/2.png)', () => {
    const r = rowAt('Shavuot', '2026-05-22');
    expect(r.dates).toBe('22-May-2026');
    expect(middle(r)).toEqual(['# Torah readings (Shavuot)', '*Day 1', '# Haftarah readings (Shavuot)', 'Haftarah Day 1']);
    expect(details(r, 'Day 1')).toEqual(['Shavuot: Day 1', 'Torah', RULE, 'Kohen: EXO19:1-19:6', 'Levi: EXO19:7-19:13',
      'Shlishi: EXO19:14-19:19', 'Revii: EXO19:20-20:14', 'Chamishi: EXO20:15-20:23', 'Maftir: NUM28:26-28:31']);
    expect(details(r, 'Haftarah Day 1')).toEqual(['Shavuot: Haftarah Day 1', 'Haftarah', RULE, 'Reading section 1: EZE1:1-1:28',
      'Reading section 2: EZE3:12-3:12']);
  });
  it('control: the two-day Diaspora Shavuot keeps Day 2, the afternoons and Haftarah Day 2, still no Ruth (m7 r5-diaspora-rows pg04-r04)', () => {
    expect(middle(rowAt('Shavuot', '2026-05-22', 'diaspora'), 'diaspora')).toEqual([
      '# Torah readings (Shavuot)', '*Day 1', 'Day 2 (Shabbat)', 'Shabbat afternoon Day 2 (Nasso: Num 4:21-4:33)',
      'Shabbat afternoon Day 2 (Nasso: Num 4:21-4:37)', '# Haftarah readings (Shavuot)', 'Haftarah Day 1', 'Haftarah Day 2',
    ]);
  });
  it('Nasso 23-May-2026: four Torah lines and the haftarah, Details per line (4-nasso-mid1.png, -y375, -y405, -y435, -y495)', () => {
    const r = rowAt('Nasso', '2026-05-23');
    expect(middle(r)).toEqual(['# Torah readings (Nasso)', '*Shabbat', "Shabbat afternoon (B'ha'alotcha)", 'Weekday (Num 4:21-4:33)',
      'Weekday (Num 4:21-4:37)', '# Haftarah readings (Nasso)', 'Haftarah']);
    expect(details(r, 'Shabbat')).toEqual(['Nasso: Shabbat', 'Torah', RULE, 'Kohen: NUM4:21-4:37', 'Levi: NUM4:38-4:49', 'Shlishi: NUM5:1-5:10',
      'Revii: NUM5:11-6:27', 'Chamishi: NUM7:1-7:41', 'Shishi: NUM7:42-7:71', 'Shvii: NUM7:72-7:89', 'Maftir: NUM7:87-7:89']);
    expect(details(r, "Shabbat afternoon (B'ha'alotcha)")).toEqual(["Nasso: Shabbat afternoon (B'ha'alotcha)", 'Torah', RULE,
      'Kohen: NUM8:1-8:4', 'Levi: NUM8:5-8:9', 'Shlishi: NUM8:10-8:14']);
    expect(details(r, 'Weekday (Num 4:21-4:33)')).toEqual(['Nasso: Weekday (Num 4:21-4:33)', 'Torah', RULE,
      'Kohen: NUM4:21-4:24', 'Levi: NUM4:25-4:28', 'Shlishi: NUM4:29-4:33']);
    expect(details(r, 'Weekday (Num 4:21-4:37)')).toEqual(['Nasso: Weekday (Num 4:21-4:37)', 'Torah', RULE,
      'Kohen: NUM4:21-4:24', 'Levi: NUM4:25-4:28', 'Shlishi: NUM4:29-4:37']);
    expect(details(r, 'Haftarah')).toEqual(['Nasso: Haftarah', 'Haftarah', RULE, 'Reading section 1: JUD13:2-13:25']);
  });
  it("Sh'mini Atzeret 3-Oct-2026: \"Israel (Simchat Torah)\" and its afternoon, two Israel haftarot (4-shmini-mid1.png, -y375, -y435, -y465)", () => {
    const r = rowAt("Sh'mini Atzeret", '2026-10-03');
    expect(middle(r)).toEqual(["# Torah readings (Sh'mini Atzeret)", '*Israel (Simchat Torah)', "Israel Shabbat afternoon (B'reisheet)",
      "# Haftarah readings (Sh'mini Atzeret)", 'Haftarah: Haftarat Simchat Torah-Israel: Ashkenazim and Chabad',
      'Haftarah: Haftarat Simchat Torah-Israel: Sephardim']);
    expect(details(r, "Israel Shabbat afternoon (B'reisheet)")).toEqual(["Sh'mini Atzeret: Israel Shabbat afternoon (B'reisheet)", 'Torah', RULE,
      'Kohen: GEN1:1-1:5', 'Levi: GEN1:6-1:8', 'Shlishi: GEN1:9-1:13']);
    expect(details(r, 'Haftarah: Haftarat Simchat Torah-Israel: Ashkenazim and Chabad').slice(-1)).toEqual(['Reading section 1: JOS1:1-1:18']);
    expect(details(r, 'Haftarah: Haftarat Simchat Torah-Israel: Sephardim').slice(-1)).toEqual(['Reading section 1: JOS1:1-1:9']);
    // the aliyot as shown; the Maftir line is the known difference below
    expect(details(r, 'Israel (Simchat Torah)').slice(0, 10)).toEqual(["Sh'mini Atzeret: Israel (Simchat Torah)", 'Torah', RULE,
      'Kohen: DEU33:1-33:7', 'Levi: DEU33:8-33:12', 'Shlishi: DEU33:13-33:17', 'Revii: DEU33:18-33:21', 'Chamishi: DEU33:22-33:26',
      'Chatan HaTorah: DEU33:27-34:12', 'Chatan Bereisheet Bara: GEN1:1-2:3']);
  });
  // tt-hq3y: the original's Details end at Chatan Bereisheet Bara (4-shmini-mid1.png; Diaspora "Shabbat - Diaspora" ends
  // at Shvii, m7 pg06-r09). R-MAFTIR-CYCLE4 (sedrot.ts attachMaftirs; reference b65 6, picker-b65.test.ts).
  it("Sh'mini Atzeret Details: no Maftir line (R-MAFTIR-CYCLE4, tt-hq3y, 4-shmini-mid1.png)", () => {
    expect(details(rowAt("Sh'mini Atzeret", '2026-10-03'), 'Israel (Simchat Torah)').at(-1)).toBe('Chatan Bereisheet Bara: GEN1:1-2:3');
  });
  it('Rosh Chodesh Tevet 10/11-Dec-2026: "Chanukah Day 6" alone, both locales (R-RC-FIRST-DAY-OPTION; israel-opened.png, 9-2026-12-10-a-opened.png, 9-2026-12-10-b-israel.png, 8-holidays-dialog.png)', () => {
    for (const loc of ['israel', 'diaspora'] as const) {
      const r = rowAt('Rosh Chodesh Tevet', '2026-12-10', loc);
      expect(middle(r, loc)).toEqual(['# Torah readings (Rosh Chodesh)', '*Chanukah Day 6']);
      expect(details(r, 'Chanukah Day 6', loc)).toEqual(['Rosh Chodesh: Chanukah Day 6', 'Torah', RULE, 'Kohen: NUM28:1-28:5',
        'Levi: NUM28:6-28:10', 'Shlishi: NUM28:11-28:15', 'Revii: NUM7:42-7:47']);
    }
  });
  it('Rosh Chodesh Adar II 9/10-Mar-2027: "Rosh Chodesh" alone (x-rcadar2-1-row-clicked.png)', () => {
    const r = rowAt('Rosh Chodesh Adar II', '2027-03-09');
    expect(middle(r)).toEqual(['# Torah readings (Rosh Chodesh)', '*Rosh Chodesh']);
    expect(details(r, 'Rosh Chodesh')).toEqual(['Rosh Chodesh', 'Torah', RULE, 'Kohen: NUM28:1-28:3', 'Levi: NUM28:3-28:5',
      'Shlishi: NUM28:6-28:10', 'Revii: NUM28:11-28:15']);
  });
});

describe('b60 item 5: Nasso 23-May-2026, triennial years 1-3 with "Use annual maftir" off and on (5-nasso-tri*.png)', () => {
  const ALIYOT: Record<1 | 2 | 3, string[]> = {
    1: ['Kohen: NUM4:21-4:24', 'Levi: NUM4:25-4:28', 'Shlishi: NUM4:29-4:33', 'Revii: NUM4:34-4:37', 'Chamishi: NUM4:38-4:49',
      'Shishi: NUM5:1-5:4', 'Shvii: NUM5:5-5:10'],
    2: ['Kohen: NUM5:11-5:15', 'Levi: NUM5:16-5:26', 'Shlishi: NUM5:27-6:4', 'Revii: NUM6:5-6:8', 'Chamishi: NUM6:9-6:15',
      'Shishi: NUM6:16-6:21', 'Shvii: NUM6:22-6:27'],
    3: ['Kohen: NUM7:1-7:11', 'Levi: NUM7:12-7:23', 'Shlishi: NUM7:24-7:35', 'Revii: NUM7:36-7:47', 'Chamishi: NUM7:48-7:59',
      'Shishi: NUM7:60-7:71', 'Shvii: NUM7:72-7:89'],
  };
  const MAFTIR: Array<[1 | 2 | 3, boolean, string, string]> = [
    [1, false, 'NUM5:8-5:10', '5-nasso-tri1-maftir-off.png'], [1, true, 'NUM7:87-7:89', '5-nasso-tri1-maftir-on.png'],
    [2, false, 'NUM6:22-6:27', '5-nasso-tri2-maftir-off.png'], [2, true, 'NUM7:87-7:89', '5-nasso-tri2-maftir-on.png'],
    [3, false, 'NUM7:87-7:89', '5-nasso-tri3-maftir-off.png'], [3, true, 'NUM7:87-7:89', '5-nasso-tri3-maftir-on.png'],
  ];
  it.each(MAFTIR)('year %i, annual maftir %s: Maftir %s (%s)', (y, am, maftir) => {
    const r = rowAt('Nasso', '2026-05-23');
    const cyc = { cycle: y, annualMaftir: am };
    expect(middle(r, IL, cyc)).toEqual(['# Torah readings (Nasso)', `*Shabbat Triennial year ${y}`, "Shabbat afternoon (B'ha'alotcha)",
      'Weekday (Num 4:21-4:33)', 'Weekday (Num 4:21-4:37)', '# Haftarah readings (Nasso)', 'Haftarah']);
    expect(details(r, `Shabbat Triennial year ${y}`, IL, cyc)).toEqual([`Nasso: Shabbat Triennial year ${y}`, 'Torah', RULE, ...ALIYOT[y], `Maftir: ${maftir}`]);
  });
});

/** A cell as the PNG shows it (as tests/unit/calendar-month.test.ts): "day hebrew | parasha | line 4 | bottom"; "(b)"
 *  marks black text (a note on line 4, an observance on the bottom line). */
const shown = (c: CalCell): string => {
  const l4 = c.roshChodesh ? 'Rosh Chodesh' : c.note ? `${c.note}(b)` : '';
  const bottom = c.holiday && !c.holidayReading ? `${c.holiday}(b)` : c.holiday;
  return `${c.day} ${c.hebrew}${c.omer ? ` Eve Omer ${c.omer}` : ''} | ${c.parsha} | ${l4} | ${bottom}`;
};
/** Only the cells with a line besides the dates (the blank ones are the rest of each grid). */
const busy = (y: number, m: number) => monthView({ y, m }, IL).cells.filter((c) => shown(c) !== `${c.day} ${c.hebrew} |  |  | `).map(shown);

describe('b60 items 6-7: the calendar in Israel, every cell (6-cal-*.png, 7-cal-*.png; cal-open-half.png)', () => {
  it('May 2026 (6-cal-may2026-israel.png): Pesach Sheni, Lag B"Omer, Shavuot Day 1, Isru chag', () => {
    const v = monthView({ y: 2026, m: 5 }, IL);
    expect([v.title, v.hebrewTitle, v.lead, v.cells.length]).toEqual(['May 2026', 'Iyyar 5786/Sivan 5786', 5, 31]);
    expect(v.cells.map((c) => c.hebrew)[0]).toBe('14 Iyyar');
    expect(v.cells.map((c) => c.hebrew)[30]).toBe('15 Sivan');
    expect(busy(2026, 5)).toEqual([
      '1 14 Iyyar Eve Omer 30 |  |  | Pesach Sheni(b)', "2 15 Iyyar Eve Omer 31 | Emor |  | ", '3 16 Iyyar Eve Omer 32 |  |  | ',
      "4 17 Iyyar Eve Omer 33 | B'har |  | ", '5 18 Iyyar Eve Omer 34 |  |  | Lag B"Omer(b)', '6 19 Iyyar Eve Omer 35 |  |  | ',
      "7 20 Iyyar Eve Omer 36 | B'har |  | ", '8 21 Iyyar Eve Omer 37 |  |  | ', "9 22 Iyyar Eve Omer 38 | B'har+B'chukotai |  | ",
      '10 23 Iyyar Eve Omer 39 |  |  | ', "11 24 Iyyar Eve Omer 40 | B'midbar |  | ", '12 25 Iyyar Eve Omer 41 |  |  | ',
      '13 26 Iyyar Eve Omer 42 |  |  | ', "14 27 Iyyar Eve Omer 43 | B'midbar |  | ", '15 28 Iyyar Eve Omer 44 |  |  | ',
      "16 29 Iyyar Eve Omer 45 | B'midbar |  | ", '17 1 Sivan Eve Omer 46 |  | Rosh Chodesh | ', '18 2 Sivan Eve Omer 47 | Nasso |  | ',
      '19 3 Sivan Eve Omer 48 |  |  | ', '20 4 Sivan Eve Omer 49 |  |  | ', '21 5 Sivan Eve Omer 50 | Nasso |  | ',
      '22 6 Sivan |  |  | Shavuot Day 1', '23 7 Sivan | Nasso |  | Isru chag(b)', "25 9 Sivan | B'ha'alotcha |  | ",
      "28 12 Sivan | B'ha'alotcha |  | ", "30 14 Sivan | B'ha'alotcha |  | ",
    ]);
  });
  it("Oct 2026 (6-cal-oct2026-israel.png): Sukkot intermed. 5, Hoshana Rabbah, Sh'mini Atzeret, Isru chag", () => {
    const v = monthView({ y: 2026, m: 10 }, IL);
    expect([v.title, v.hebrewTitle, v.lead, v.cells.length]).toEqual(['Oct. 2026', 'Tishrei 5787/Heshvan 5787', 4, 31]);
    expect(busy(2026, 10)).toEqual([
      '1 20 Tishrei |  |  | Sukkot intermed. 5', '2 21 Tishrei |  |  | Hoshana Rabbah', "3 22 Tishrei |  |  | Sh'mini Atzeret",
      '4 23 Tishrei |  |  | Isru chag(b)', "5 24 Tishrei | B'reisheet |  | ", "8 27 Tishrei | B'reisheet |  | ", "10 29 Tishrei | B'reisheet |  | ",
      '11 30 Tishrei |  | Rosh Chodesh | ', '12 1 Heshvan |  | Rosh Chodesh | ', '15 4 Heshvan | Noach |  | ', '17 6 Heshvan | Noach |  | ',
      "19 8 Heshvan | Lech L'cha |  | ", "22 11 Heshvan | Lech L'cha |  | ", "24 13 Heshvan | Lech L'cha |  | ",
      '26 15 Heshvan | Vayeira |  | ', '29 18 Heshvan | Vayeira |  | ', '31 20 Heshvan | Vayeira |  | ',
    ]);
  });
  it("Apr 2029 (7-cal-apr2029-israel.png): Pesach Day 7 on Friday, Sh'mini and Isru chag on Shabbat 7-Apr", () => {
    const v = monthView({ y: 2029, m: 4 }, IL);
    expect([v.title, v.hebrewTitle, v.lead]).toEqual(['Apr. 2029', 'Nisan 5789/Iyyar 5789', 0]);
    expect(busy(2029, 4)).toEqual([
      '1 16 Nisan Eve Omer 2 |  |  | Pesach intermed. 1', '2 17 Nisan Eve Omer 3 |  |  | Pesach intermed. 2',
      '3 18 Nisan Eve Omer 4 |  |  | Pesach intermed. 3', '4 19 Nisan Eve Omer 5 |  |  | Pesach intermed. 4',
      '5 20 Nisan Eve Omer 6 |  |  | Pesach intermed. 5', '6 21 Nisan Eve Omer 7 |  |  | Pesach Day 7',
      "7 22 Nisan Eve Omer 8 | Sh'mini |  | Isru chag(b)", '8 23 Nisan Eve Omer 9 |  |  | ', '9 24 Nisan Eve Omer 10 | Tazria |  | ',
      '10 25 Nisan Eve Omer 11 |  |  | ', '11 26 Nisan Eve Omer 12 |  |  | ', '12 27 Nisan Eve Omer 13 | Tazria |  | Yom HaShoah(b)',
      '13 28 Nisan Eve Omer 14 |  |  | ', "14 29 Nisan Eve Omer 15 | Tazria+M'tzora |  | ", '15 30 Nisan Eve Omer 16 |  | Rosh Chodesh | ',
      '16 1 Iyyar Eve Omer 17 |  | Rosh Chodesh | ', '17 2 Iyyar Eve Omer 18 |  |  | ', '18 3 Iyyar Eve Omer 19 |  |  | ',
      '19 4 Iyyar Eve Omer 20 | Acharei |  | Israel Indep. Day(b)', '20 5 Iyyar Eve Omer 21 |  |  | ', "21 6 Iyyar Eve Omer 22 | Acharei+K'doshim |  | ",
      '22 7 Iyyar Eve Omer 23 |  |  | ', '23 8 Iyyar Eve Omer 24 | Emor |  | ', '24 9 Iyyar Eve Omer 25 |  |  | ', '25 10 Iyyar Eve Omer 26 |  |  | ',
      '26 11 Iyyar Eve Omer 27 | Emor |  | ', '27 12 Iyyar Eve Omer 28 |  |  | ', '28 13 Iyyar Eve Omer 29 | Emor |  | ',
      '29 14 Iyyar Eve Omer 30 |  |  | Pesach Sheni(b)', "30 15 Iyyar Eve Omer 31 | B'har |  | ",
    ]);
  });
  it("May 2029 (7-cal-may2029-israel.png): B'har 5-May and B'chukotai 12-May apart; Shavuot Day 1, Isru chag", () => {
    const v = monthView({ y: 2029, m: 5 }, IL);
    expect([v.title, v.hebrewTitle, v.lead]).toEqual(['May 2029', 'Iyyar 5789/Sivan 5789', 2]);
    expect(busy(2029, 5).filter((s) => !/Eve Omer \d+ \|  \|  \| $/.test(s))).toEqual([
      "3 18 Iyyar Eve Omer 34 | B'har |  | Lag B\"Omer(b)", "5 20 Iyyar Eve Omer 36 | B'har |  | ", "7 22 Iyyar Eve Omer 38 | B'chukotai |  | ",
      "10 25 Iyyar Eve Omer 41 | B'chukotai |  | ", "12 27 Iyyar Eve Omer 43 | B'chukotai |  | ", "14 29 Iyyar Eve Omer 45 | B'midbar |  | ",
      '15 1 Sivan Eve Omer 46 |  | Rosh Chodesh | ', "17 3 Sivan Eve Omer 48 | B'midbar |  | ", "19 5 Sivan Eve Omer 50 | B'midbar |  | ",
      '20 6 Sivan |  |  | Shavuot Day 1', '21 7 Sivan | Nasso |  | Isru chag(b)', '24 10 Sivan | Nasso |  | ', '26 12 Sivan | Nasso |  | ',
      "28 14 Sivan | B'ha'alotcha |  | ", "31 17 Sivan | B'ha'alotcha |  | ",
    ]);
    // the Omer on every day from 1 to 19 May (Eve Omer 32 .. 50 on 5 Sivan, R-CAL-OMER-50), none after
    expect(v.cells.map((c) => c.omer)).toEqual([...Array.from({ length: 19 }, (_, i) => 32 + i), ...new Array(12).fill(0)]);
  });
  it('June 2029 (7-cal-jun2029-israel.png)', () => {
    const v = monthView({ y: 2029, m: 6 }, IL);
    expect([v.title, v.hebrewTitle, v.lead]).toEqual(['June 2029', 'Sivan 5789/Tammuz 5789', 5]);
    expect(busy(2029, 6)).toEqual([
      "2 19 Sivan | B'ha'alotcha |  | ", "4 21 Sivan | Sh'lach |  | ", "7 24 Sivan | Sh'lach |  | ", "9 26 Sivan | Sh'lach |  | ",
      '11 28 Sivan | Korach |  | ', '13 30 Sivan |  | Rosh Chodesh | ', '14 1 Tammuz |  | Rosh Chodesh | ', '16 3 Tammuz | Korach |  | ',
      '18 5 Tammuz | Chukkat |  | ', '21 8 Tammuz | Chukkat |  | ', '23 10 Tammuz | Chukkat |  | ', '25 12 Tammuz | Balak |  | ',
      '28 15 Tammuz | Balak |  | ', '30 17 Tammuz | Balak |  | ',
    ]);
  });
  it("July 2029 (7-cal-jul2029-israel.png): Shabbat Chazon on 9 Av, Tisha B'Av on Sunday, Tu B'Av, Shabbat Nachamu", () => {
    const v = monthView({ y: 2029, m: 7 }, IL);
    expect([v.title, v.hebrewTitle, v.lead]).toEqual(['July 2029', 'Tammuz 5789/Av 5789', 0]);
    expect(busy(2029, 7)).toEqual([
      '1 18 Tammuz |  |  | Fast of Tammuz', '2 19 Tammuz | Pinchas |  | ', '5 22 Tammuz | Pinchas |  | ', '7 24 Tammuz | Pinchas |  | ',
      '9 26 Tammuz | Mattot |  | ', '12 29 Tammuz | Mattot |  | ', '13 1 Av |  | Rosh Chodesh | ', '14 2 Av | Mattot+Masei |  | ',
      "16 4 Av | D'varim |  | ", "19 7 Av | D'varim |  | ", "21 9 Av | D'varim | Shabbat Chazon(b) | ", "22 10 Av |  |  | Tisha B'Av",
      "23 11 Av | Va'etchanan |  | ", "26 14 Av | Va'etchanan |  | ", "27 15 Av |  |  | Tu B'Av(b)", "28 16 Av | Va'etchanan | Shabbat Nachamu(b) | ",
      '30 18 Av | Eikev |  | ',
    ]);
  });
  it('July 2022 (7-cal-jul2022-israel.png): Mattot 23-Jul and Masei 30-Jul apart', () => {
    const v = monthView({ y: 2022, m: 7 }, IL);
    expect([v.title, v.hebrewTitle, v.lead]).toEqual(['July 2022', 'Tammuz 5782/Av 5782', 5]);
    expect(busy(2022, 7)).toEqual([
      '2 3 Tammuz | Chukkat |  | ', '4 5 Tammuz | Balak |  | ', '7 8 Tammuz | Balak |  | ', '9 10 Tammuz | Balak |  | ',
      '11 12 Tammuz | Pinchas |  | ', '14 15 Tammuz | Pinchas |  | ', '16 17 Tammuz | Pinchas |  | ', '17 18 Tammuz |  |  | Fast of Tammuz',
      '18 19 Tammuz | Mattot |  | ', '21 22 Tammuz | Mattot |  | ', '23 24 Tammuz | Mattot |  | ', '25 26 Tammuz | Masei |  | ',
      '28 29 Tammuz | Masei |  | ', '29 1 Av |  | Rosh Chodesh | ', '30 2 Av | Masei |  | ',
    ]);
  });
  it('control: the Diaspora shows no Isru chag (j9w April 2026: 10-Apr blank) and its two-day Shavuot keeps "Shavuot Day 1/2"', () => {
    const apr = monthView({ y: 2026, m: 4 }, 'diaspora');
    expect(apr.cells[9].holiday).toBe('');
    const may = monthView({ y: 2026, m: 5 }, 'diaspora');
    expect([may.cells[21].holiday, may.cells[22].holiday]).toEqual(['Shavuot Day 1', 'Shavuot Day 2']);
  });
});

/** The range around a clock day, its rows and the row it opens on. */
const opened = (iso: string, loc: Locale) => {
  const d = absFromIso(iso);
  const r = pickerRange(d, 0, loc);
  const rows = pickerRows(r.from, r.to, loc, 'all');
  const row = rows[initialRow(rows, d)];
  return { range: [rangeLabel(r.from), rangeLabel(r.to)], row: `${row.label} | ${row.dates}`, r: row };
};

describe('b60 item 8: "Holidays only" in Israel, the whole default range (8-holidays-dialog.png, 8-holidays-list-01..06.png)', () => {
  const r = pickerRange(absFromIso('2026-12-08'), 0, IL);
  const hol = pickerRows(r.from, r.to, IL, 'holidays').map((x) => `${x.label} | ${x.dates}`);
  it('the range is 18-Nov.-2025 .. 28-Dec.-2027 (clock 8-Dec-2026)', () => {
    expect([rangeLabel(r.from), rangeLabel(r.to)]).toEqual(['18-Nov.-2025', '28-Dec.-2027']);
  });
  it('every row, top to bottom; the last runs past the range end (R-RANGE-END-OVERHANG: last day to+4; tt-9ar1)', () => {
    expect(hol).toEqual([
      'Rosh Chodesh Kislev | 21-Nov-2025', 'Chanukah | 15-Dec-2025 > 22-Dec-2025', 'Fast of Tevet | 30-Dec-2025',
      'Rosh Chodesh Shevat | 19-Jan-2026', 'Rosh Chodesh Adar | 17-Feb-2026/18-Feb-2026', 'Fast of Esther | 2-Mar-2026', 'Purim | 3-Mar-2026',
      'Rosh Chodesh Nisan | 19-Mar-2026', 'Pesach | 2-Apr-2026 > 8-Apr-2026', 'Rosh Chodesh Iyyar | 17-Apr-2026/18-Apr-2026',
      'Rosh Chodesh Sivan | 17-May-2026', 'Shavuot | 22-May-2026', 'Rosh Chodesh Tammuz | 15-Jun-2026/16-Jun-2026', 'Fast of Tammuz | 2-Jul-2026',
      'Rosh Chodesh Av | 15-Jul-2026', "Tisha B'Av | 23-Jul-2026", 'Rosh Chodesh Elul | 13-Aug-2026/14-Aug-2026',
      'Rosh Hashanah | 12-Sep-2026/13-Sep-2026', 'Fast of Gedalia | 14-Sep-2026', 'Yom Kippur | 21-Sep-2026', 'Sukkot | 26-Sep-2026 > 1-Oct-2026',
      'Hoshana Rabbah | 2-Oct-2026', "Sh'mini Atzeret | 3-Oct-2026", 'Rosh Chodesh Heshvan | 11-Oct-2026/12-Oct-2026',
      'Rosh Chodesh Kislev | 10-Nov-2026/11-Nov-2026', 'Chanukah | 5-Dec-2026 > 12-Dec-2026', 'Rosh Chodesh Tevet | 10-Dec-2026/11-Dec-2026',
      'Fast of Tevet | 20-Dec-2026', 'Rosh Chodesh Adar I | 7-Feb-2027/8-Feb-2027', 'Rosh Chodesh Adar II | 9-Mar-2027/10-Mar-2027',
      'Fast of Esther | 22-Mar-2027', 'Purim | 23-Mar-2027', 'Rosh Chodesh Nisan | 8-Apr-2027', 'Pesach | 22-Apr-2027 > 28-Apr-2027',
      'Rosh Chodesh Iyyar | 7-May-2027/8-May-2027', 'Rosh Chodesh Sivan | 6-Jun-2027', 'Shavuot | 11-Jun-2027',
      'Rosh Chodesh Tammuz | 5-Jul-2027/6-Jul-2027', 'Fast of Tammuz | 22-Jul-2027', 'Rosh Chodesh Av | 4-Aug-2027', "Tisha B'Av | 12-Aug-2027",
      'Rosh Chodesh Elul | 2-Sep-2027/3-Sep-2027', 'Rosh Hashanah | 2-Oct-2027/3-Oct-2027', 'Fast of Gedalia | 4-Oct-2027',
      'Yom Kippur | 11-Oct-2027', 'Sukkot | 16-Oct-2027 > 21-Oct-2027', 'Hoshana Rabbah | 22-Oct-2027', "Sh'mini Atzeret | 23-Oct-2027",
      'Rosh Chodesh Heshvan | 31-Oct-2027/1-Nov-2027', 'Rosh Chodesh Kislev | 30-Nov-2027/1-Dec-2027', 'Chanukah | 25-Dec-2027 > 1-Jan-2028',
    ]);
  });
  it('control: All readings still wants every day in range (r8: no Chanukah 21-Dec-2030 in a range ending 22-Dec-2030)', () => {
    const r8 = pickerRange(absFromIso('2026-12-04'), 3, 'diaspora');
    expect(pickerRows(r8.from, r8.to, 'diaspora', 'all').some((x) => x.label === 'Chanukah' && x.dates.startsWith('21-Dec-2030'))).toBe(false);
  });
});

describe('b60 item 9: the opening row in Israel, and "In Israel" kept on reopen (9-DATE-{a,b,c}*.png)', () => {
  // a: as opened (Diaspora), b: after clicking In Israel, c: Cancel and Readings again. b and c differ only in the focus
  // rectangle around "In Israel" (pixel diff bbox 513,34-583,50 in all seven pairs), so b's expectations hold for c.
  const CASES: Array<[string, string, string, string, string]> = [
    ['2026-12-03', '13-Nov.-2025', '23-Dec.-2027', 'Vayeishev | 5-Dec-2026', 'Vayeishev | 5-Dec-2026'],
    ['2026-12-10', '20-Nov.-2025', '30-Dec.-2027', 'Rosh Chodesh Tevet | 10-Dec-2026/11-Dec-2026', 'Rosh Chodesh Tevet | 10-Dec-2026/11-Dec-2026'],
    ['2027-07-17', '27-June-2026', '5-Aug.-2028', 'Chukkat+Balak | 17-Jul-2027', 'Balak | 17-Jul-2027'],
    ['2027-07-18', '28-June-2026', '6-Aug.-2028', 'Fast of Tammuz | 22-Jul-2027', 'Fast of Tammuz | 22-Jul-2027'],
    ['2027-07-19', '29-June-2026', '7-Aug.-2028', 'Fast of Tammuz | 22-Jul-2027', 'Fast of Tammuz | 22-Jul-2027'],
    ['2027-07-21', '1-July-2026', '9-Aug.-2028', 'Fast of Tammuz | 22-Jul-2027', 'Fast of Tammuz | 22-Jul-2027'],
    ['2027-07-25', '5-July-2026', '13-Aug.-2028', 'Mattot+Masei | 31-Jul-2027', 'Mattot+Masei | 31-Jul-2027'],
  ];
  it.each(CASES)('clock %s: range %s .. %s; Diaspora %s (a), Israel %s (b, c)', (iso, from, to, dia, il) => {
    expect(opened(iso, 'diaspora')).toMatchObject({ range: [from, to], row: dia });
    expect(opened(iso, IL)).toMatchObject({ range: [from, to], row: il });
  });
  it('the opened rows\' option lists and Details (9-2026-12-03-b, 9-2027-07-17-a/b, 9-2027-07-18-b, 9-2027-07-25-a/b)', () => {
    const vay = opened('2026-12-03', IL).r;
    expect(middle(vay)).toEqual(['# Torah readings (Vayeishev)', '*Shabbat: Chanukah Day 1', 'Shabbat afternoon (Mikeitz)', 'Weekday',
      '# Haftarah readings (Vayeishev)', 'Haftarah']);
    expect(details(vay, 'Shabbat: Chanukah Day 1')).toEqual(['Vayeishev: Shabbat: Chanukah Day 1', 'Torah', RULE, 'Kohen: GEN37:1-37:11',
      'Levi: GEN37:12-37:22', 'Shlishi: GEN37:23-37:36', 'Revii: GEN38:1-38:30', 'Chamishi: GEN39:1-39:6', 'Shishi: GEN39:7-39:23',
      'Shvii: GEN40:1-40:23', 'Maftir: NUM7:1-7:17']);
    const cb = opened('2027-07-17', 'diaspora').r;
    expect(middle(cb, 'diaspora')).toEqual(['# Torah readings (Chukkat+Balak)', '*Shabbat', 'Shabbat afternoon (Pinchas)', 'Weekday',
      '# Haftarah readings (Chukkat+Balak)', 'Haftarah']);
    expect(details(cb, 'Shabbat', 'diaspora')).toEqual(['Chukkat+Balak: Shabbat', 'Torah', RULE, 'Kohen: NUM19:1-20:6', 'Levi: NUM20:7-20:21',
      'Shlishi: NUM20:22-21:20', 'Revii: NUM21:21-22:12', 'Chamishi: NUM22:13-22:38', 'Shishi: NUM22:39-23:26', 'Shvii: NUM23:27-25:9',
      'Maftir: NUM25:7-25:9']);
    const balak = opened('2027-07-17', IL).r;
    expect(middle(balak)).toEqual(['# Torah readings (Balak)', '*Shabbat', 'Shabbat afternoon (Pinchas)', 'Weekday', '# Haftarah readings (Balak)', 'Haftarah']);
    expect(details(balak, 'Shabbat')).toEqual(['Balak: Shabbat', 'Torah', RULE, 'Kohen: NUM22:2-22:12', 'Levi: NUM22:13-22:20',
      'Shlishi: NUM22:21-22:38', 'Revii: NUM22:39-23:12', 'Chamishi: NUM23:13-23:26', 'Shishi: NUM23:27-24:13', 'Shvii: NUM24:14-25:9',
      'Maftir: NUM25:7-25:9']);
    for (const loc of ['diaspora', 'israel'] as const) {
      const fast = opened('2027-07-18', loc).r;
      expect(middle(fast, loc)).toEqual(['# Torah readings (Seventeenth of Tammuz)', '*Public Fast Day',
        '# Haftarah readings (Seventeenth of Tammuz)', 'Haftarah: Haftarat Public Fast Day - Minchah']);
      expect(details(fast, 'Public Fast Day', loc)).toEqual(['Seventeenth of Tammuz: Public Fast Day', 'Torah', RULE, 'Kohen: EXO32:11-32:14',
        'Levi: EXO34:1-34:3', 'Shlishi: EXO34:4-34:10']);
      const mm = opened('2027-07-25', loc).r;
      expect(middle(mm, loc)).toEqual(['# Torah readings (Mattot+Masei)', '*Shabbat', "Shabbat afternoon (D'varim)", 'Weekday',
        '# Haftarah readings (Mattot+Masei)', 'Haftarah: Most Ashkenazim', 'Haftarah: Sephardim']);
      expect(details(mm, 'Shabbat', loc)).toEqual(['Mattot+Masei: Shabbat', 'Torah', RULE, 'Kohen: NUM30:2-31:12', 'Levi: NUM31:13-31:54',
        'Shlishi: NUM32:1-32:19', 'Revii: NUM32:20-33:49', 'Chamishi: NUM33:50-34:15', 'Shishi: NUM34:16-35:8', 'Shvii: NUM35:9-36:13',
        'Maftir: NUM36:11-36:13']);
    }
  });
  it('"In Israel" is kept when the dialog reopens: the mode is a remembered pref (9-*-c-reopened.png)', () => {
    const m = new Map<string, string>();
    const s = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
    savePickerPrefs({ ...DEFAULT_PICKER_PREFS, locale: 'israel' }, s);
    expect(loadPickerPrefs(s).locale).toBe('israel');
  });
  // tt-j1d0 (reference ask): israel-opened.png, clock 8-Dec-2026 (range 18-Nov.-2025 .. 28-Dec.-2027), shows Rosh Chodesh
  // Tevet selected; ours opens on Chanukah, the row containing the day. Not a rule change until the reference says whether
  // that shot is the opening row. This records ours.
  it('clock 8-Dec-2026 (israel-opened.png): range as shown; ours opens on Chanukah (tt-j1d0, unresolved)', () => {
    expect(opened('2026-12-08', IL)).toMatchObject({ range: ['18-Nov.-2025', '28-Dec.-2027'], row: 'Chanukah | 5-Dec-2026 > 12-Dec-2026' });
  });
});

/** A row clicked, then ±year presses, as b22 in Diaspora (tests/unit/m7-picker.test.ts), here in Israel. */
const path = (centre: string, label: string, date: string, deltas: number[]) => {
  let c = absFromIso(centre);
  let rows = pickerRows(rangeAround(c).from, rangeAround(c).to, IL, 'all');
  let row = rows.find((r) => r.label === label && r.abs === absFromIso(date))!;
  expect(row, `${label} ${date} in the range`).toBeTruthy();
  return deltas.map((d) => {
    const s = stepYear(c, row, d, IL);
    c = s.centre;
    const r = rangeAround(c);
    rows = pickerRows(r.from, r.to, IL, 'all');
    row = rows[initialRow(rows, s.select)];
    return [rangeLabel(r.from), rangeLabel(r.to), `${row.label} | ${row.dates}`];
  });
};

describe('b60 item 9: the b22 ±year sequences in Israel (9b22-*.png), and a Rosh Chodesh Adar II row (x-rcadar2-*.png)', () => {
  it("a) Vayakhel 6-Mar-2027 +year → Vayakhel+P'kudei 25-Mar-2028; −year → P'kudei 13-Mar-2027 (9b22-a1/a2/a3)", () => {
    expect(path('2026-12-08', 'Vayakhel', '2027-03-06', [1, -1])).toEqual([
      ['6-Mar.-2027', '14-Apr.-2029', "Vayakhel+P'kudei | 25-Mar-2028"], ['14-Feb.-2026', '25-Mar.-2028', "P'kudei | 13-Mar-2027"],
    ]);
  });
  it("b) M'tzora 17-Apr-2027 +year → Tazria+M'tzora 29-Apr-2028; −year → M'tzora 17-Apr-2027 (9b22-b1/b2/b3)", () => {
    expect(path('2027-03-06', "M'tzora", '2027-04-17', [1, -1])).toEqual([
      ['10-Apr.-2027', '19-May-2029', "Tazria+M'tzora | 29-Apr-2028"], ['21-Mar.-2026', '29-Apr.-2028', "M'tzora | 17-Apr-2027"],
    ]);
  });
  it("c) Tazria+M'tzora 18-Apr-2026 +year → M'tzora 17-Apr-2027, range unchanged; +year → 29-Apr-2028 (9b22-c1/c2/c3)", () => {
    expect(path('2027-04-10', "Tazria+M'tzora", '2026-04-18', [1, 1])).toEqual([
      ['21-Mar.-2026', '29-Apr.-2028', "M'tzora | 17-Apr-2027"], ['10-Apr.-2027', '19-May-2029', "Tazria+M'tzora | 29-Apr-2028"],
    ]);
  });
  it("the sequences' option lists and Details (9b22-a1..c3)", () => {
    const v = rowAt('Vayakhel', '2027-03-06');
    expect(middle(v)).toEqual(['# Torah readings (Vayakhel)', '*Shabbat Shekalim', "Shabbat afternoon (P'kudei)", 'Weekday',
      '# Haftarah readings (Vayakhel)', 'Haftarah: Shabbat Shekalim: Ashkenazim', 'Haftarah: Shabbat Shekalim: Sephardim and Chabad']);
    expect(details(v, 'Shabbat Shekalim')).toEqual(['Vayakhel: Shabbat Shekalim', 'Torah', RULE, 'Kohen: EXO35:1-35:20', 'Levi: EXO35:21-35:29',
      'Shlishi: EXO35:30-36:7', 'Revii: EXO36:8-36:19', 'Chamishi: EXO36:20-37:16', 'Shishi: EXO37:17-37:29', 'Shvii: EXO38:1-38:20',
      'Maftir: EXO30:11-30:16']);
    const vp = rowAt("Vayakhel+P'kudei", '2028-03-25');
    expect(middle(vp).slice(0, 6)).toEqual(["# Torah readings (Vayakhel+P'kudei)", '*Shabbat HaChodesh', 'Shabbat afternoon (Vayikra)', 'Weekday',
      "# Haftarah readings (Vayakhel+P'kudei)", 'Haftarah: Shabbat HaChodesh: Most Ashkenazim']);
    expect(middle(vp).length).toBe(11); // six HaChodesh haftarot, the four "Sephardim" lines cut at the pane edge in the shot
    expect(details(vp, 'Shabbat HaChodesh')).toEqual(["Vayakhel+P'kudei: Shabbat HaChodesh", 'Torah', RULE, 'Kohen: EXO35:1-35:29',
      'Levi: EXO35:30-37:16', 'Shlishi: EXO37:17-37:29', 'Revii: EXO38:1-39:1', 'Chamishi: EXO39:2-39:21', 'Shishi: EXO39:22-39:43',
      'Shvii: EXO40:1-40:38', 'Maftir: EXO12:1-12:20']);
    const p = rowAt("P'kudei", '2027-03-13');
    expect(middle(p)).toEqual(["# Torah readings (P'kudei)", '*Shabbat', 'Shabbat afternoon (Vayikra)', 'Weekday',
      "# Haftarah readings (P'kudei)", 'Haftarah: Ashkenazim', 'Haftarah: Sephardim']);
    expect(details(p, 'Shabbat').slice(3)).toEqual(['Kohen: EXO38:21-39:1', 'Levi: EXO39:2-39:21', 'Shlishi: EXO39:22-39:32',
      'Revii: EXO39:33-39:43', 'Chamishi: EXO40:1-40:16', 'Shishi: EXO40:17-40:27', 'Shvii: EXO40:28-40:38', 'Maftir: EXO40:34-40:38']);
    const m = rowAt("M'tzora", '2027-04-17');
    expect(middle(m)).toEqual(["# Torah readings (M'tzora)", '*Shabbat', 'Shabbat afternoon (Acharei)', 'Weekday',
      "# Haftarah readings (M'tzora)", 'Haftarah: Shabbat HaGadol', 'Haftarah: Regular']);
    expect(details(m, 'Shabbat').slice(3)).toEqual(['Kohen: LEV14:1-14:12', 'Levi: LEV14:13-14:20', 'Shlishi: LEV14:21-14:32',
      'Revii: LEV14:33-14:53', 'Chamishi: LEV14:54-15:15', 'Shishi: LEV15:16-15:28', 'Shvii: LEV15:29-15:33', 'Maftir: LEV15:31-15:33']);
    const tm28 = rowAt("Tazria+M'tzora", '2028-04-29');
    expect(middle(tm28)).toEqual(["# Torah readings (Tazria+M'tzora)", '*Shabbat', 'Shabbat afternoon (Acharei)', 'Weekday',
      "# Haftarah readings (Tazria+M'tzora)", 'Haftarah']);
    expect(details(tm28, 'Shabbat').at(-1)).toBe('Maftir: LEV15:31-15:33');
    const tm26 = rowAt("Tazria+M'tzora", '2026-04-18');
    expect(middle(tm26)).toEqual(["# Torah readings (Tazria+M'tzora)", '*Shabbat Rosh Chodesh', 'Shabbat afternoon (Acharei)', 'Weekday',
      "# Haftarah readings (Tazria+M'tzora)", 'Haftarah: Shabbat Rosh Chodesh']);
    expect(details(tm26, 'Shabbat Rosh Chodesh')).toEqual(["Tazria+M'tzora: Shabbat Rosh Chodesh", 'Torah', RULE, 'Kohen: LEV12:1-13:23',
      'Levi: LEV13:24-13:39', 'Shlishi: LEV13:40-13:54', 'Revii: LEV13:55-14:20', 'Chamishi: LEV14:21-14:32', 'Shishi: LEV14:33-15:15',
      'Shvii: LEV15:16-15:33', 'Maftir: NUM28:9-28:15']);
  });
  it('Rosh Chodesh Adar II 9-Mar-2027 +year → range 12-Sept.-2026 .. 21-Oct.-2028, Rosh Hashanah 2-Oct-2027; −year → 23-Aug.-2025 .. 2-Oct.-2027, Rosh Hashanah 12-Sep-2026 (R-YEAR-NO-MATCH-TISHREI; x-rcadar2-1/2/3)', () => {
    expect(path('2026-12-08', 'Rosh Chodesh Adar II', '2027-03-09', [1, -1])).toEqual([
      ['12-Sept.-2026', '21-Oct.-2028', 'Rosh Hashanah | 2-Oct-2027/3-Oct-2027'],
      ['23-Aug.-2025', '2-Oct.-2027', 'Rosh Hashanah | 12-Sep-2026/13-Sep-2026'],
    ]);
    const rh = rowAt('Rosh Hashanah', '2027-10-02');
    expect(middle(rh).slice(0, 11)).toEqual(['# Torah readings (Rosh Hashanah)', '*Shabbat Rosh Hashanah Day 1-Holiday Melody',
      'Shabbat Rosh Hashanah Day 1-Standard Melody', "Rosh Hashanah-Holiday Melody (Reform Svc 2-B'reisheet)",
      "Rosh Hashanah-Standard Melody (Reform Svc 2-B'reisheet)", "Mincha on Shabbat - Ashkenazim (Ha'azinu)",
      "Mincha on Shabbat - Sephardim (Ha'azinu)", 'Rosh Hashanah Day 2-Holiday Melody', 'Rosh Hashanah Day 2-Standard Melody',
      'Rosh Hashanah Day 2-Sephardim (Standard Melody)', '# Haftarah readings (Rosh Hashanah)']);
    expect(details(rh, 'Shabbat Rosh Hashanah Day 1-Holiday Melody')).toEqual(['Shabbat Rosh Hashanah Day 1-Holiday Melody', 'HiHoliday', RULE,
      'Kohen: GEN21:1-21:4', 'Levi: GEN21:5-21:8', 'Shlishi: GEN21:9-21:12', 'Revii: GEN21:13-21:17', 'Chamishi: GEN21:18-21:21',
      'Shishi: GEN21:22-21:27', 'Shvii: GEN21:28-21:34', 'Maftir: NUM29:1-29:6']);
  });
});
