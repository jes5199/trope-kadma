/**
 * M7 picker golden gate (R5/R6): every row of the default range 14-Nov-2025..24-Dec-2027 as the original showed it when
 * clicked (label, date column, preselected option), in each mode. The fixtures were transcribed by hand from
 * shots/m7/r5-{diaspora,israel}-rows/pgNN-rMM.png (reference msg 50598); they are app output, not ours.
 * Also: the option lists and Details text that the shots show, for the rows that test the rules.
 */
import fs from 'node:fs';
import path from 'node:path';
import { parseSedrot, type SedrotReading } from '../../src/core/catalog/sedrot';
import { absFromIso } from '../../src/core/calendar/hebrew';
import {
  detailsText, FILTERS, pickerRange, pickerRows, rowOptions, tehillimDayName, type PickerRow,
} from '../../src/core/calendar/picker';
import { browseCatalogue } from '../../src/core/catalog/browse';
import type { Locale } from '../../src/core/calendar/parsha';
import { readData } from '../helpers/data';

const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const byName = new Map<string, SedrotReading>(sedrot.map((r) => [r.name, r]));
const TODAY = absFromIso('2026-12-04');
const { from, to } = pickerRange(TODAY, 0);

type Golden = { mode: Locale; range: { from: string; to: string; today: string }; rows: Array<{ label: string; date: string; option: string }> };
const golden = (mode: Locale): Golden =>
  JSON.parse(fs.readFileSync(path.join(__dirname, `../fixtures/m7-rows-${mode}.json`), 'utf8'));

/**
 * Rows where the original is wrong and we deliberately differ, as "label | date": none in the default range. (The one
 * calendar error seen, "Nitzavim+Vayeilech 13-Sep-2025" in place of Ki Tavo, is outside it; tests/unit/m7-picker.test.ts
 * pins our sequence there and docs/OBSERVED.md records it.)
 */
const DIVERGENCES: Record<Locale, string[]> = { diaspora: [], israel: [] };

const show = (r: PickerRow, mode: Locale) => {
  const o = rowOptions(r, byName.get(r.reading)!, mode);
  const [g, i] = o.preselected;
  return `${r.label} | ${r.dates} | ${o.groups[g]?.items[i]?.label}`;
};

describe.each(['diaspora', 'israel'] as const)('golden rows, %s', (mode) => {
  const g = golden(mode);
  const rows = pickerRows(from, to, mode, 'all');
  it('the fixture is the default range and is non-empty (positive control)', () => {
    expect(g.mode).toBe(mode);
    expect(g.range).toEqual({ from: '14-Nov-2025', to: '24-Dec-2027', today: '4-Dec-2026' });
    expect(g.rows.length).toBe(154);
  });
  it('every row in order: label, date column and preselected option', () => {
    const skip = new Set(DIVERGENCES[mode]);
    const want = g.rows.map((r) => `${r.label} | ${r.date} | ${r.option}`).filter((x) => !skip.has(x.split(' | ').slice(0, 2).join(' | ')));
    const ours = rows.map((r) => show(r, mode)).filter((x) => !skip.has(x.split(' | ').slice(0, 2).join(' | ')));
    expect(ours).toEqual(want);
  });
});

const row = (mode: Locale, label: string, date: string, filter: 'all' | 'tehillim' | 'megillot' = 'all') => {
  const r = pickerRows(from, to, mode, filter).find((x) => x.label === label && x.dates === date);
  if (!r) throw new Error(`no row ${label} ${date}`);
  return r;
};
const lists = (r: PickerRow, mode: Locale = 'diaspora') =>
  rowOptions(r, byName.get(r.reading)!, mode).groups.map((g) => [g.title, ...g.items.map((i) => i.label)]);
const details = (r: PickerRow, mode: Locale = 'diaspora', group = 0, item = 0) => {
  const o = rowOptions(r, byName.get(r.reading)!, mode);
  return detailsText(o.reading, o.groups[group].items[item]);
};

describe('option lists as the shots show them', () => {
  it('Mishpatim 14-Feb-2026: "Shabbat Shekalim" and six Shekalim haftarot (pg02-r06)', () => {
    expect(lists(row('diaspora', 'Mishpatim', '14-Feb-2026'))).toEqual([
      ['Torah readings (Mishpatim)', 'Shabbat Shekalim', "Shabbat afternoon (T'rumah)", 'Weekday'],
      ['Haftarah readings (Mishpatim)',
        'Haftarah: Shabbat Shekalim: Most Ashkenazim', 'Haftarah: Shabbat Shekalim+Rosh Chodesh: Most Ashkenazim',
        'Haftarah: Shabbat Shekalim+Erev Rosh Chodesh: Most Ashkenazim', 'Haftarah: Shabbat Shekalim: Sephardim and Chabad',
        'Haftarah: Shabbat Shekalim+Rosh Chodesh: Sephardim and Chabad', 'Haftarah: Shabbat Shekalim+Erev Rosh Chodesh: Sephardim and Chabad'],
    ]);
  });
  it('Mikeitz 20-Dec-2025: the three-Torah option with the Chanukah Day 6 Maftir, plain haftarah (pg01-r07)', () => {
    expect(lists(row('diaspora', 'Mikeitz', '20-Dec-2025'))).toEqual([
      ['Torah readings (Mikeitz)', "Shabbat Mikeitz+Rosh Chodesh (Shvi'i:Rosh Chodesh) Day 6", 'Shabbat afternoon (Vayigash)', 'Weekday'],
      ['Haftarah readings (Mikeitz)', 'Haftarah'],
    ]);
  });
  it("Ha'azinu 19-Sep-2026 (Shabbat Shuva): four haftarot between Rosh Hashanah and Yom Kippur (pg06-r04)", () => {
    expect(lists(row('diaspora', "Ha'azinu", '19-Sep-2026'))[1]).toEqual([
      "Haftarah readings (Ha'azinu)",
      'Haftarah: Most Ashkenazim :Between Rosh Hashanah and Yom Kippur', 'Haftarah: Sephardim and Chabad:Between Rosh Hashanah and Yom Kippur',
      'Haftarah: Ashkenazim per Etz Hayim:Between Rosh Hashanah and Yom Kippur', 'Haftarah: Ashkenazim per Hertz:Between Rosh Hashanah and Yom Kippur',
    ]);
  });
  it('Rosh Hashanah 12-Sep-2026 (Shabbat): the Torah list (pg06-r02)', () => {
    expect(lists(row('diaspora', 'Rosh Hashanah', '12-Sep-2026/13-Sep-2026'))[0]).toEqual([
      'Torah readings (Rosh Hashanah)',
      'Shabbat Rosh Hashanah Day 1-Holiday Melody', 'Shabbat Rosh Hashanah Day 1-Standard Melody',
      "Rosh Hashanah-Holiday Melody (Reform Svc 2-B'reisheet)", "Rosh Hashanah-Standard Melody (Reform Svc 2-B'reisheet)",
      "Mincha on Shabbat - Ashkenazim (Ha'azinu)", "Mincha on Shabbat - Sephardim (Ha'azinu)",
      'Rosh Hashanah Day 2-Holiday Melody', 'Rosh Hashanah Day 2-Standard Melody', 'Rosh Hashanah Day 2-Sephardim (Standard Melody)',
    ]);
  });
  it('Pesach 2026 (Diaspora): one option per day, then the afternoon of the next parasha (pg03-r06)', () => {
    expect(lists(row('diaspora', 'Pesach', '2-Apr-2026 > 9-Apr-2026'))[0]).toEqual([
      'Torah readings (Pesach)', 'Diaspora - Day 1 (Weekday)', 'Diaspora - Day 2', 'Diaspora - Intermed. Day 1 (on Shabbat)',
      'Diaspora - Intermed. Day 2 (on Sunday)', 'Diaspora - Intermed. Day 3 (on Monday)', 'Diaspora - Intermed. Day 4',
      'Diaspora - Day 7 (Weekday)', 'Diaspora - Day 8 (Weekday)', "Shabbat afternoon (Sh'mini)",
    ]);
  });
  it('Sukkot 2026 and Sh\'mini Atzeret 2026 (Diaspora) (pg06-r07, pg06-r09)', () => {
    expect(lists(row('diaspora', 'Sukkot', '26-Sep-2026 > 1-Oct-2026')).slice(0, 2)).toEqual([
      ['Torah readings (Sukkot)', 'Diaspora - Shabbat Day 1', 'Diaspora - Day 2', 'Diaspora - Day 2 - Some Sephardim',
        'Diaspora - Intermed. Day 1 - weekday', 'Diaspora - Intermed. Day 2 - weekday', 'Diaspora - Intermed. Day 3 - weekday',
        'Diaspora - Intermed. Day 4 - weekday', "Shabbat afternoon (V'zot Hab'rachah)"],
      ['Haftarah readings (Sukkot)', 'Haftarah: Sukkot Day 1', 'Haftarah: Sukkot Day 2', 'Haftarah: Sukkot Shabbat Chol Hamoed'],
    ]);
    expect(lists(row('diaspora', "Sh'mini Atzeret", '3-Oct-2026'))).toEqual([
      ["Torah readings (Sh'mini Atzeret)", 'Shabbat - Diaspora', "Shabbat afternoon - Diaspora (V'zot Hab'rachah)"],
      ["Haftarah readings (Sh'mini Atzeret)", "Haftarah: Haftarat Sh'mini Atzeret-Diaspora: Most Ashkenazim",
        "Haftarah: Haftarat Sh'mini Atzeret-Diaspora: Sephardim and Chabad"],
    ]);
  });
  it('Chanukah 2026 opens on "Day 1 (Shabbat Vayeishev)" and lists the week\'s days (pg07-r11)', () => {
    const l = lists(row('diaspora', 'Chanukah', '5-Dec-2026 > 12-Dec-2026'))[0];
    expect(l.slice(0, 4)).toEqual(['Torah readings (Chanukah)', 'Day 1 (Shabbat Vayeishev)', 'Day 2 Weekday - Ashkenazim', 'Day 2 Weekday - Sephardim']);
    expect(l.slice(-3)).toEqual(['Day 6 Weekday - Rosh Chodesh', 'Day 7 Weekday - Rosh Chodesh', 'Day 8 (Shabbat Mikeitz)']);
  });
  it('Tisha B\'Av 2026: Torah, four haftarot, and Eichah under "Megillah readings" (pg12-r03)', () => {
    expect(lists(row('diaspora', "Tisha B'Av", '23-Jul-2026')).map((g) => g[0])).toEqual([
      "Torah readings (Tisha B'Av)", "Haftarah readings (Tisha B'Av)", "Megillah readings (Tisha B'Av)",
    ]);
  });
  it('Tehillim (r4): Day 1 … Day 30 with day 29 of 29 and of 30; weekly Sunday … Shabbat', () => {
    const month = lists(row('israel', 'Daily Tehillim (complete each month)', '', 'tehillim'), 'israel')[0];
    expect(month[0]).toBe('Tehillim - Psalms (Daily Tehillim (complete each month))');
    expect(month.slice(28)).toEqual(['Tehillim Day 28', 'Tehillim Day 29 (of 29)', 'Tehillim Day 29 (of 30)', 'Tehillim Day 30']);
    expect(lists(row('israel', 'Daily Tehillim (complete each week)', '', 'tehillim'), 'israel')[0]).toEqual([
      'Tehillim - Psalms (Daily Tehillim (complete each week))', 'Tehillim Sunday', 'Tehillim Monday', 'Tehillim Tuesday',
      'Tehillim Wednesday', 'Tehillim Thursday', 'Tehillim Friday', 'Tehillim Shabbat',
    ]);
    expect(lists(row('israel', 'Tehillim by Chapter', '', 'tehillim'), 'israel')[0]).toHaveLength(151);
    expect(lists(row('israel', 'Tehillim by Book', '', 'tehillim'), 'israel')[0]).toHaveLength(6);
    expect(tehillimDayName(TODAY)).toBe('Tehillim Day 24'); // preselected on first open (reference msg 50598)
  });
  it('Megillot (r7): five megillot', () => {
    expect(lists(row('diaspora', 'Megillot', '', 'megillot'))).toEqual([[
      'Megillah readings (Megillot)', 'Megillat Esther', 'Megillat Ruth', 'Shir HaShirim (Song of Songs)', 'Kohelet (Ecclesiastes)',
      'Eichah (Lamentations)',
    ]]);
  });
});

describe('Details pane as the shots show it', () => {
  it('Mishpatim 14-Feb-2026: the Shekalim Maftir replaces the Standard one', () => {
    expect(details(row('diaspora', 'Mishpatim', '14-Feb-2026'))).toBe([
      'Mishpatim: Shabbat Shekalim', 'Torah', '---------------------',
      'Kohen: EXO21:1-21:19', 'Levi: EXO21:20-22:3', 'Shlishi: EXO22:4-22:26', 'Revii: EXO22:27-23:5', 'Chamishi: EXO23:6-23:19',
      'Shishi: EXO23:20-23:25', 'Shvii: EXO23:26-24:18', 'Maftir: EXO30:11-30:16',
    ].join('\n'));
  });
  it('Mikeitz 20-Dec-2025: Shvii from the three-Torah option, Maftir Chanukah Day 6, no reading prefix', () => {
    expect(details(row('diaspora', 'Mikeitz', '20-Dec-2025'))).toBe([
      "Shabbat Mikeitz+Rosh Chodesh (Shvi'i:Rosh Chodesh) Day 6", 'Torah', '---------------------',
      'Kohen: GEN41:1-41:14', 'Levi: GEN41:15-41:38', 'Shlishi: GEN41:39-41:52', 'Revii: GEN41:53-42:18', 'Chamishi: GEN42:19-43:15',
      'Shishi: GEN43:16-44:17', 'Shvii: NUM28:9-28:15', 'Maftir: NUM7:42-7:47',
    ].join('\n'));
  });
  it('Va\'eira 17-Jan-2026, Rosh Chodesh, Rosh Hashanah, Tehillim and Esther headers', () => {
    expect(details(row('diaspora', "Va'eira", '17-Jan-2026')).split('\n').slice(0, 4)).toEqual([
      "Va'eira: Shabbat", 'Torah', '---------------------', 'Kohen: EXO6:2-6:13']);
    expect(details(row('diaspora', "Va'eira", '17-Jan-2026')).split('\n').at(-1)).toBe('Maftir: EXO9:33-9:35');
    expect(details(row('diaspora', 'Rosh Chodesh Shevat', '19-Jan-2026')).split('\n').slice(0, 4)).toEqual([
      'Rosh Chodesh', 'Torah', '---------------------', 'Kohen: NUM28:1-28:3']);
    // the row's only line (R-RC-FIRST-DAY-OPTION, pg07-r12 and reference b60): item 0, no plain "Rosh Chodesh" before it
    expect(details(row('diaspora', 'Rosh Chodesh Tevet', '10-Dec-2026/11-Dec-2026'), 'diaspora', 0, 0).split('\n')[0]).toBe('Rosh Chodesh: Chanukah Day 6');
    expect(details(row('diaspora', 'Rosh Hashanah', '12-Sep-2026/13-Sep-2026')).split('\n').slice(0, 2)).toEqual([
      'Shabbat Rosh Hashanah Day 1-Holiday Melody', 'HiHoliday']);
    expect(details(row('israel', 'Daily Tehillim (complete each week)', '', 'tehillim'), 'israel')).toBe(
      'Daily Tehillim (complete each week): Tehillim Sunday\nTehillim\n---------------------\nReading section 1: PSA1:1-29:11');
    expect(details(row('diaspora', 'Megillot', '', 'megillot'))).toBe(
      'Megillot: Megillat Esther\nEsther\n---------------------\nReading section 1: EST1:1-10:3');
  });
});

/**
 * Reference batch 21 (tt-6xb; $TT_HANDOFF/shots/b21/, README.txt, SHA256SUMS): how the original reaches the options
 * the re-run found unreachable. Diaspora, "Use annual maftir" unticked. Rows outside the default range are found in the
 * range around their own date (the ±year buttons reach them; b21 plus3years.png for R'eh 2029).
 */
describe('door batch 21: the lists that reach the rest (shots/b21)', () => {
  const at = (label: string, iso: string, mode: Locale = 'diaspora') => {
    const c = absFromIso(iso);
    const r = pickerRows(c - 400, c + 400, mode, 'all').find((x) => x.label === label && x.abs === c);
    if (!r) throw new Error(`no row ${label} ${iso}`);
    return r;
  };
  const opts = (r: PickerRow, cycle: 0 | 1 | 2 | 3 = 0) => rowOptions(r, byName.get(r.reading)!, 'diaspora', { cycle, annualMaftir: false });
  const cyc = (r: PickerRow, cycle: 0 | 1 | 2 | 3) => opts(r, cycle).groups.map((g) => [g.title, ...g.items.map((i) => i.label)]);
  const detail = (r: PickerRow, label: string, cycle: 0 | 1 | 2 | 3 = 0) => {
    const o = opts(r, cycle);
    const item = o.groups.flatMap((g) => g.items).find((i) => i.label === label);
    if (!item) throw new Error(`no option ${label}`);
    return detailsText(o.reading, item).split('\n');
  };
  const WEEKDAYS = ['Day 2 Weekday - Ashkenazim', 'Day 2 Weekday - Sephardim', 'Day 3 Weekday - Ashkenazim', 'Day 3 Weekday - Sephardim',
    'Day 4 Weekday - Ashkenazim', 'Day 4 Weekday - Sephardim', 'Day 5 Weekday - Ashkenazim', 'Day 5 Weekday - Sephardim'];

  it('Hoshana Rabbah 2-Oct-2026: a "Tehillim - Psalms" section with Book 1-5 under the Torah reading (hoshana-rabbah.png)', () => {
    expect(lists(at('Hoshana Rabbah', '2026-10-02'))).toEqual([
      ['Torah readings (Hoshana Rabbah)', 'Hoshana Rabbah - Diaspora'],
      ['Tehillim - Psalms (Hoshana Rabbah)', 'Tehillim Book 1', 'Tehillim Book 2', 'Tehillim Book 3', 'Tehillim Book 4', 'Tehillim Book 5'],
    ]);
    expect(opts(at('Hoshana Rabbah', '2026-10-02')).preselected).toEqual([0, 0]); // the Torah reading stays selected
  });
  it('Tehillim by Book: Book 1 Details "PSA1:1-40:18" (tehillim-bybook.png)', () => {
    expect(details(row('diaspora', 'Tehillim by Book', '', 'tehillim')).split('\n').at(-1)).toBe('Reading section 1: PSA1:1-40:18');
  });
  it('Chanukah 15-Dec-2025: "Day 6 (Shabbat Mikeitz+Rosh Chodesh-Cycle N)" in triennial year N, one haftarah (chanukah-cycle0..3.png)', () => {
    const r = at('Chanukah', '2025-12-15');
    for (const c of [0, 1, 2, 3] as const) {
      const day6 = c ? `Day 6 (Shabbat Mikeitz+Rosh Chodesh-Cycle ${c})` : 'Day 6 (Shabbat Mikeitz+Rosh Chodesh)';
      expect(cyc(r, c)).toEqual([
        ['Torah readings (Chanukah)', 'Day 1 Weekday', ...WEEKDAYS, day6, 'Day 7 Weekday - Rosh Chodesh', 'Day 8 Weekday - Ashkenazim', 'Day 8 Weekday - Sephardim'],
        ['Haftarah readings (Chanukah)', 'Haftarah: Shabbat Chanukah+Rosh Chodesh+Erev Rosh Chodesh'], // chanukah2025-tri1-scrolled.png
      ]);
      expect(opts(r, c).preselected).toEqual([0, 0]); // Day 1 Weekday
    }
  });
  it('Chanukah 5-Dec-2026, triennial year 2: Day 1 and Day 8 take the year\'s options; Shabbat Chanukah I and II (chanukah2026-tri1*.png)', () => {
    const r = at('Chanukah', '2026-12-05');
    expect(cyc(r, 2)).toEqual([
      ['Torah readings (Chanukah)', 'Day 1 (Shabbat Vayeishev Triennial year 2)', ...WEEKDAYS, 'Day 6 Weekday - Rosh Chodesh',
        'Day 7 Weekday - Rosh Chodesh', 'Day 8 (Shabbat Mikeitz Cycle 2)'],
      ['Haftarah readings (Chanukah)', 'Haftarah: Shabbat Chanukah', 'Haftarah: Shabbat Chanukah II'],
    ]);
    expect(opts(r, 2).preselected).toEqual([0, 0]);
    expect(detail(r, 'Day 1 (Shabbat Vayeishev Triennial year 2)', 2)).toEqual([
      'Chanukah: Day 1 (Shabbat Vayeishev Triennial year 2)', 'Torah', '---------------------',
      'Kohen: GEN38:1-38:5', 'Levi: GEN38:6-38:11', 'Shlishi: GEN38:12-38:14', 'Revii: GEN38:15-38:19', 'Chamishi: GEN38:20-38:23',
      'Shishi: GEN38:24-38:26', 'Shvii: GEN38:27-38:30', 'Maftir: NUM7:1-7:17',
    ]);
    // Annual: the CYCLE="0" lines, as before (pg07-r11).
    expect(cyc(r, 0)[0][1]).toBe('Day 1 (Shabbat Vayeishev)');
    expect(cyc(r, 0)[0].at(-1)).toBe('Day 8 (Shabbat Mikeitz)');
  });
  it('Vayakhel 6-Mar-2027 (read alone): "Shabbat Shekalim" and the two Shekalim haftarot; no "Maftir Parashas Shekalim" (vayakhel2027-annual.png)', () => {
    const r = at('Vayakhel', '2027-03-06');
    expect(lists(r)).toEqual([
      ['Torah readings (Vayakhel)', 'Shabbat Shekalim', "Shabbat afternoon (P'kudei)", 'Weekday'],
      ['Haftarah readings (Vayakhel)', 'Haftarah: Shabbat Shekalim: Ashkenazim', 'Haftarah: Shabbat Shekalim: Sephardim and Chabad'],
    ]);
    expect(detail(r, 'Shabbat Shekalim').at(-1)).toBe('Maftir: EXO30:11-30:16');
  });
  it("R'eh 8-Aug-2026 and 28-Aug-2027: the ordinary lists (reeh2026-annual.png, reeh2027-annual.png)", () => {
    for (const iso of ['2026-08-08', '2027-08-28']) {
      expect(lists(at("R'eh", iso))).toEqual([
        ["Torah readings (R'eh)", 'Shabbat', 'Shabbat afternoon (Shoftim)', 'Weekday'], ["Haftarah readings (R'eh)", 'Haftarah'],
      ]);
    }
  });
  it("R'eh 11-Aug-2029 (Rosh Chodesh Elul 11/12-Aug): \"Shabbat Rosh Chodesh\" and four haftarot (reeh2029-*.png)", () => {
    const r = at("R'eh", '2029-08-11');
    expect(lists(r)).toEqual([
      ["Torah readings (R'eh)", 'Shabbat Rosh Chodesh', 'Shabbat afternoon (Shoftim)', 'Weekday'],
      ["Haftarah readings (R'eh)", 'Haftarah Shabbat Rosh Chodesh', 'Haftarah Shabbat Rosh Chodesh and Erev Rosh Chodesh',
        "Haftarah R'eh with first & last Shabbat Rosh Chodesh verses",
        "Haftarah R'eh with first & last Shabbat Rosh Chodesh & Erev Rosh Chodesh verses"],
    ]);
    expect(detail(r, 'Shabbat Rosh Chodesh').at(-1)).toBe('Maftir: NUM28:9-28:15');
    const ranges = (label: string) => detail(r, label).slice(3).map((l) => l.replace(/^Reading section \d+: /, ''));
    expect(ranges('Haftarah Shabbat Rosh Chodesh')).toEqual(['ISA66:1-66:24', 'ISA66:23-66:23']);
    expect(ranges('Haftarah Shabbat Rosh Chodesh and Erev Rosh Chodesh')).toEqual(['ISA66:1-66:24', 'ISA66:23-66:23', '1SA20:18-20:18', '1SA20:42-20:42']);
    // README "match #16 by range": this line is R'eh option #16.
    expect(detail(r, "Haftarah R'eh with first & last Shabbat Rosh Chodesh verses")).toEqual([
      "Haftarah R'eh with first & last Shabbat Rosh Chodesh verses", 'Haftarah', '---------------------',
      'Reading section 1: ISA54:11-55:5', 'Reading section 2: ISA66:1-66:1', 'Reading section 3: ISA66:23-66:24', 'Reading section 4: ISA66:23-66:23',
    ]);
    const o = opts(r);
    expect(o.groups[1].items.find((i) => i.label === "Haftarah R'eh with first & last Shabbat Rosh Chodesh verses")!.optionIdx).toBe(16);
    expect(ranges("Haftarah R'eh with first & last Shabbat Rosh Chodesh & Erev Rosh Chodesh verses")).toEqual([
      'ISA54:11-55:5', 'ISA66:1-66:1', 'ISA66:23-66:24', 'ISA66:23-66:23', '1SA20:18-20:18', '1SA20:42-20:42']);
  });
});

/**
 * tt-6xb: the options the original's controls do not open in our dialog, so "Browse all readings…" stays. 65 on
 * 2026-12-05; 37 after reference batch 21 (2026-12-07: Chanukah's triennial Shabbat lines, Hoshana Rabbah's Tehillim books,
 * R'eh #12/#16 on Shabbat Rosh Chodesh and Erev Rosh Chodesh are now listed). This list may only shrink.
 * docs/OBSERVED.md "2026-12-07 reference batch 21" says why each group is left.
 */
const UNREACHABLE = [
  // Demo 8: not offered anywhere in the original's activated install (b21 item 1); our port has no demo mode.
  "Demo - Haftarah #0", "Demo - Megillat Eichah #0", "Demo - Megillat Esther #0", "Demo - Megillat Kohelet #0", "Demo - Megillat Ruth #0", "Demo - Megillat Shir HaShirim #0", "Demo - Tehillim #0", "Demo - Torah #0",
  // Haftarah 22: no date the original was seen to list them on (Mikeitz/Vayeishev's Shabbat Chanukah haftarot: the
  // observed lists show only "Haftarah"; their ranges are Chanukah #43-#45). The other 17 (Acharei+K'doshim #12-#15,
  // M'tzora #15, P'kudei #30/#31, Tazria #21, Tazria+M'tzora #14/#15, Vayakhel #32-#34, Vayakhel+P'kudei #9/#10/#12/#13):
  // VERIFIED AT NEAR MISSES (reference batch 53 item 3, tests/corpus/m7-b53-haftarot.test.ts): the original offers none of
  // them at the nearest dates either, in either locale. Data the app defines and never offers there; not proven
  // unreachable on every date.
  "Acharei+K'doshim #12", "Acharei+K'doshim #13", "Acharei+K'doshim #14", "Acharei+K'doshim #15", "M'tzora #15", "Mikeitz #21", "Mikeitz #22", "Mikeitz #23", "Mikeitz #24", "P'kudei #30", "P'kudei #31", "Tazria #21", "Tazria+M'tzora #14", "Tazria+M'tzora #15", "Vayakhel #32", "Vayakhel #33", "Vayakhel #34", "Vayakhel+P'kudei #9", "Vayakhel+P'kudei #10", "Vayakhel+P'kudei #12", "Vayakhel+P'kudei #13", "Vayeishev #13",
  // Megillot 5: the original's "Megillot only" opens the "Megillot" reading (Details "Megillot: Megillat Esther",
  // b21 meg-esther.png), whose five options have these readings' ranges; the separate READINGs are not listed.
  "Megillat Eichah (Lamentations) #0", "Megillat Esther #0", "Megillat Kohelet (Ecclesiastes) #0", "Megillat Ruth #0", "Megillat Shir HaShirim (Song of Songs) #0",
  // Torah 2: Sukkot #3 "Diaspora - Shabbat Day 2" (Sukkot day 1 is never a Friday); Vayakhel #22 "Maftir Parashas
  // Shekalim" (Vayakhel 6-Mar-2027, Shabbat Shekalim, lists "Shabbat Shekalim" with that Maftir instead, b21 item 4).
  "Sukkot #3", "Vayakhel #22",
  // Reference batch 60 (2026-12-08): the original's holiday lists, re-read, offer these nowhere (the list grew by evidence,
  // not by a lost control: our lists had shown lines the original does not). Shavuot's "Megillat Ruth" (#8), left here
  // by R-RKS-NOT-LISTED (b60 4-shavuot-*.png and m7 r5 pg04-r04, Friday Shavuot), is listed again on a Wednesday Shavuot
  // (reference qa10 3-a, qa9 2-a: R-RKS-SHAVUOT-RUTH) and left the list. Sukkot's "Kohelet/Ecclesiastes" and Pesach's "Shir HaShirim" are listed in a year with a Shabbat among the
  // intermediate days or a later Yom Tov (R-RKS-LATER-SHABBAT, reference b76 b76-1-picker.png: Pesach 2026; qa6 item 2). Rosh Chodesh 1, R-RC-FIRST-DAY-OPTION: "Chanukah Day 7" (Rosh Chodesh Tevet always starts on Chanukah's
  // sixth day; m7 pg07-r12, b60 israel-opened.png show "Chanukah Day 6" alone).
  "Rosh Chodesh #2",
];

describe('reachability: every option the old picker could open, the dialog can open', () => {
  const key = (reading: string, i: number) => `${reading} #${i}`;
  const all = new Set<string>();
  for (const r of sedrot) r.options.forEach((o, i) => { if (o.type !== 'Maftir' && o.parts.length) all.add(key(r.name, i)); });
  it('the corpus is non-empty (positive control)', () => {
    expect(all.size).toBeGreaterThan(1000);
  });
  /** Everything the original's own controls open: the calendar lists at every year offset (the ±year buttons; the
   *  Calendar picks a day inside the same lists), both modes, every filter, every cycle (Annual, Triennial years 1-3;
   *  "Use annual maftir" changes no option). The set stops growing by offset −30..+60 (checked out to −150..+250). */
  const viaControls = new Set<string>();
  for (let offset = -30; offset <= 60; offset++) {
    const r0 = pickerRange(TODAY, offset);
    for (const mode of ['diaspora', 'israel'] as const) for (const f of FILTERS) for (const r of pickerRows(r0.from, r0.to, mode, f)) {
      for (const cycle of [0, 1, 2, 3] as const) {
        for (const g of rowOptions(r, byName.get(r.reading)!, mode, { cycle, annualMaftir: false }).groups) for (const it of g.items) viaControls.add(key(r.reading, it.optionIdx));
      }
    }
  }
  it('the original\'s controls (no "Browse all readings…") leave exactly UNREACHABLE unopened (tt-6xb)', () => {
    expect(viaControls.size).toBeGreaterThan(1000); // the lists were built (positive control)
    expect(viaControls.has(key('Chanukah', 0))).toBe(true); // a holiday line
    expect([...viaControls].some((k) => k.startsWith('Vayakhel+P\'kudei #') && all.has(k) && byName.get('Vayakhel+P\'kudei')!.options[Number(k.split('#')[1])].cycle === '2')).toBe(true); // a triennial year
    expect([...all].filter((x) => !viaControls.has(x)).sort()).toEqual([...UNREACHABLE].sort());
  });
  it('"Browse all readings…" opens every one of them, so nothing is out of reach', () => {
    const browse = new Set<string>();
    for (const c of browseCatalogue(sedrot)) for (const r of c.readings) for (const o of r.options) if (o.openable) browse.add(key(r.reading, o.optionIdx));
    expect(UNREACHABLE.filter((x) => !browse.has(x))).toEqual([]);
    expect([...all].filter((x) => !viaControls.has(x) && !browse.has(x))).toEqual([]);
  });
});
