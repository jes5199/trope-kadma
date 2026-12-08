/**
 * Reference batch 61 (2026-12-08): the Select reading dialog as the reference opened each Hanukkah 5787 reading, Diaspora, annual,
 * "Use annual maftir" off, against $TT_HANDOFF/shots/b61/b61-*-picker.png (SHA256SUMS verified, five shots, every
 * one read). Each expectation is transcribed from the shot it names. All matched at the first run, no rule added.
 *  - range 18-Nov.-2025 .. 28-Dec.-2027 (the dialog opened on 8-Dec-2026, the reference's clock);
 *  - the left column Tol'dot .. Bo, the Chanukah, Rosh Chodesh Tevet and Fast of Tevet rows red;
 *  - Chanukah 5-Dec-2026 > 12-Dec-2026: twelve Torah lines (no Day 1 Weekday: Day 1 is Shabbat Vayeishev; no Day 6/7
 *    Ashkenazim/Sephardim: those days are Rosh Chodesh Tevet) and two haftarot, "Shabbat Chanukah" and "... II";
 *  - Mikeitz 12-Dec-2026: "Shabbat: Chanukah Day 8" (the date-specific Maftir NUM7:54-8:4 in its Details), the afternoon,
 *    Weekday, and only the plain "Haftarah" (the Shabbat Chanukah haftarot are never chosen by date, as Mikeitz 2025).
 */
import { parseSedrot, type SedrotReading } from '../../src/core/catalog/sedrot';
import { absFromIso } from '../../src/core/calendar/hebrew';
import { detailsText, pickerRange, pickerRows, rangeLabel, rowOptions, type PickerRow } from '../../src/core/calendar/picker';
import { readData } from '../helpers/data';

const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const byName = new Map<string, SedrotReading>(sedrot.map((r) => [r.name, r]));
const DIA = 'diaspora' as const;
const RULE = '---------------------';
const range = pickerRange(absFromIso('2026-12-08'), 0, DIA);
const rows = pickerRows(range.from, range.to, DIA, 'all');
const rowAt = (label: string, iso: string): PickerRow => {
  const r = rows.find((x) => x.label === label && x.abs === absFromIso(iso));
  if (!r) throw new Error(`no row ${label} ${iso}`);
  return r;
};
const lines = (r: PickerRow) => rowOptions(r, byName.get(r.reading)!, DIA).groups.flatMap((g) => [`# ${g.title}`, ...g.items.map((it) => it.label)]);
const details = (r: PickerRow, label: string) => {
  const o = rowOptions(r, byName.get(r.reading)!, DIA);
  const it = o.groups.flatMap((g) => g.items).find((i) => i.label === label);
  if (!it) throw new Error(`no option ${label}`);
  return detailsText(o.reading, it).split('\n');
};
const CHANUKAH_LINES = ['# Torah readings (Chanukah)', 'Day 1 (Shabbat Vayeishev)', 'Day 2 Weekday - Ashkenazim', 'Day 2 Weekday - Sephardim',
  'Day 3 Weekday - Ashkenazim', 'Day 3 Weekday - Sephardim', 'Day 4 Weekday - Ashkenazim', 'Day 4 Weekday - Sephardim', 'Day 5 Weekday - Ashkenazim',
  'Day 5 Weekday - Sephardim', 'Day 6 Weekday - Rosh Chodesh', 'Day 7 Weekday - Rosh Chodesh', 'Day 8 (Shabbat Mikeitz)',
  '# Haftarah readings (Chanukah)', 'Haftarah: Shabbat Chanukah', 'Haftarah: Shabbat Chanukah II'];

describe('b61: the Select reading dialog for the Hanukkah 5787 readings (Diaspora)', () => {
  it('the range 18-Nov.-2025 .. 28-Dec.-2027 and the left column Tol\'dot .. Bo, red where the shot is red (all five shots)', () => {
    expect([rangeLabel(range.from), rangeLabel(range.to)]).toEqual(['18-Nov.-2025', '28-Dec.-2027']);
    const i = rows.findIndex((x) => x.label === "Tol'dot" && x.dates === '14-Nov-2026');
    expect(rows.slice(i, i + 13).map((x) => `${x.red ? '!' : ''}${x.label} | ${x.dates} | ${x.section}`)).toEqual([
      "Tol'dot | 14-Nov-2026 | B'reisheet/Genesis", 'Vayeitzei | 21-Nov-2026 | B\'reisheet/Genesis', "Vayishlach | 28-Nov-2026 | B'reisheet/Genesis",
      "Vayeishev | 5-Dec-2026 | B'reisheet/Genesis", "!Chanukah | 5-Dec-2026 > 12-Dec-2026 | B'reisheet/Genesis",
      "!Rosh Chodesh Tevet | 10-Dec-2026/11-Dec-2026 | B'reisheet/Genesis", "Mikeitz | 12-Dec-2026 | B'reisheet/Genesis",
      "Vayigash | 19-Dec-2026 | B'reisheet/Genesis", "!Fast of Tevet | 20-Dec-2026 | B'reisheet/Genesis", "Vaychi | 26-Dec-2026 | B'reisheet/Genesis",
      "Sh'mot | 2-Jan-2027 | Sh'mot/Exodus", "Va'eira | 9-Jan-2027 | Sh'mot/Exodus", "Bo | 16-Jan-2027 | Sh'mot/Exodus",
    ]);
  });
  it('Chanukah 5-Dec-2026 > 12-Dec-2026: the middle column (b61-num7-day2/-day4/-day7-rc-picker.png top, b61-1kgs7-chanukah2-picker.png bottom)', () => {
    expect(lines(rowAt('Chanukah', '2026-12-05'))).toEqual(CHANUKAH_LINES);
  });
  it('Details: "Day 2 Weekday - Ashkenazim" (b61-num7-day2-picker.png)', () => {
    expect(details(rowAt('Chanukah', '2026-12-05'), 'Day 2 Weekday - Ashkenazim')).toEqual(['Chanukah: Day 2 Weekday - Ashkenazim', 'Torah', RULE,
      'Kohen: NUM7:18-7:20', 'Levi: NUM7:21-7:23', 'Shlishi: NUM7:24-7:29']);
  });
  it('Details: "Day 4 Weekday - Ashkenazim" (b61-num7-day4-picker.png)', () => {
    expect(details(rowAt('Chanukah', '2026-12-05'), 'Day 4 Weekday - Ashkenazim')).toEqual(['Chanukah: Day 4 Weekday - Ashkenazim', 'Torah', RULE,
      'Kohen: NUM7:30-7:32', 'Levi: NUM7:33-7:35', 'Shlishi: NUM7:36-7:41']);
  });
  it('Details: "Day 7 Weekday - Rosh Chodesh" (b61-day7-rc-picker.png)', () => {
    expect(details(rowAt('Chanukah', '2026-12-05'), 'Day 7 Weekday - Rosh Chodesh')).toEqual(['Chanukah: Day 7 Weekday - Rosh Chodesh', 'Torah', RULE,
      'Kohen: NUM28:1-28:5', 'Levi: NUM28:6-28:10', 'Shlishi: NUM28:11-28:15', 'Revii: NUM7:48-7:53']);
  });
  it('Details: "Haftarah: Shabbat Chanukah II" (b61-1kgs7-chanukah2-picker.png): the line names the reading, so no "Chanukah: " prefix', () => {
    expect(details(rowAt('Chanukah', '2026-12-05'), 'Haftarah: Shabbat Chanukah II')).toEqual(['Haftarah: Shabbat Chanukah II', 'Haftarah', RULE,
      'Reading section 1: 1KI7:40-7:50']);
  });
  it('Mikeitz 12-Dec-2026: four lines and Details of "Shabbat: Chanukah Day 8" (b61-mikeitz-maftir-day8-picker.png)', () => {
    const r = rowAt('Mikeitz', '2026-12-12');
    expect(lines(r)).toEqual(['# Torah readings (Mikeitz)', 'Shabbat: Chanukah Day 8', 'Shabbat afternoon (Vayigash)', 'Weekday',
      '# Haftarah readings (Mikeitz)', 'Haftarah']);
    // the pane wraps the head line after "Shabbat:" (its width), one line of text
    expect(details(r, 'Shabbat: Chanukah Day 8')).toEqual(['Mikeitz: Shabbat: Chanukah Day 8', 'Torah', RULE, 'Kohen: GEN41:1-41:14', 'Levi: GEN41:15-41:38',
      'Shlishi: GEN41:39-41:52', 'Revii: GEN41:53-42:18', 'Chamishi: GEN42:19-43:15', 'Shishi: GEN43:16-43:29', 'Shvii: GEN43:30-44:17', 'Maftir: NUM7:54-8:4']);
  });
  it('red: another year\'s Chanukah (15-Dec-2025, Day 6 on Shabbat) lists other lines', () => {
    expect(lines(rows.find((x) => x.label === 'Chanukah' && x.abs === absFromIso('2025-12-15'))!)).not.toEqual(CHANUKAH_LINES);
  });
});
