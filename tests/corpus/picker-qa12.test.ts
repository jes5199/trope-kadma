/**
 * Reference batch qa12 (2026-12-10: tt-handoff/shots/qa12/README.txt, SHA256SUMS verified; the four shots read). TT6 6.0.422
 * under Wine, Diaspora, All Readings, Annual, the default range 20-Nov.-2025..30-Dec.-2027. Picker only, no audio. Asked by
 * tt-4gnr: the verify-plan reachability filter (scripts/lib/verify-plan-captured.ts offeredPaths, CONTROL (e)) found
 * "Vayeishev / Shabbat Chanukah" in no row of ours, though Vayeishev 5-Dec-2026 is Chanukah's first day.
 *
 * 1. Vayeishev 5-Dec-2026 (qa12-1-a/b): "Shabbat: Chanukah Day 1" (selected; Details Kohen GEN37:1-37:11 … Shvii
 *    GEN40:1-40:23, Maftir NUM7:1-7:17), "Shabbat afternoon (Mikeitz)", "Weekday"; haftarah "Haftarah" alone.
 * 2. Chanukah 5-Dec-2026 > 12-Dec-2026 (qa12-2-a/b): one row for the eight days; "Day 1 (Shabbat Vayeishev)" (selected,
 *    the same aliyot and Maftir), Days 2-5 Ashkenazim/Sephardim, Days 6-7 "Weekday - Rosh Chodesh", "Day 8 (Shabbat
 *    Mikeitz)"; haftarot "Haftarah: Shabbat Chanukah", "Haftarah: Shabbat Chanukah II".
 * Rows: Vayeishev | Chanukah | Rosh Chodesh Tevet 10-Dec-2026/11-Dec-2026 | Mikeitz 12-Dec-2026.
 *
 * Every line matched at the first run; no rule added. The catalogue reading "Vayeishev / Shabbat Chanukah" is Vayeishev's
 * HAFTARAH #13 (SPECIAL "Shabbat Chanukah", ZEC2:14-4:7). The original lists only the plain "Haftarah" on the one date
 * it could apply to (qa12 1, as Mikeitz 2025 and 2026, b61), so it is in no list of the original: m7-picker's UNREACHABLE
 * already had it ("Vayeishev #13"). The filter is right to drop it; the same verses are offered, as the Chanukah row's
 * "Haftarah: Shabbat Chanukah" (Chanukah's own haftarah, a different reading id).
 */
import { parseSedrot, type SedrotReading } from '../../src/core/catalog/sedrot';
import { absFromIso } from '../../src/core/calendar/hebrew';
import { detailsText, pickerRange, pickerRows, rangeLabel, rowOptions, type PickerRow } from '../../src/core/calendar/picker';
import { offeredPaths } from '../../scripts/lib/verify-plan-captured';
import { encodeReadingId } from '../../src/mobile/profile';
import { readData } from '../helpers/data';

const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const byName = new Map<string, SedrotReading>(sedrot.map((r) => [r.name, r]));
const DIA = 'diaspora' as const;
const RULE = '---------------------';
const range = pickerRange(absFromIso('2026-12-10'), 0, DIA);
const rows = pickerRows(range.from, range.to, DIA, 'all');
const rowAt = (label: string, iso: string): PickerRow => {
  const r = rows.find((x) => x.label === label && x.abs === absFromIso(iso));
  if (!r) throw new Error(`no row ${label} ${iso}`);
  return r;
};
const lines = (r: PickerRow) => rowOptions(r, byName.get(r.reading)!, DIA).groups.flatMap((g) => [`# ${g.title}`, ...g.items.map((it) => it.label)]);
const selected = (r: PickerRow) => {
  const o = rowOptions(r, byName.get(r.reading)!, DIA);
  return o.groups[o.preselected[0]].items[o.preselected[1]].label;
};
const details = (r: PickerRow, label: string) => {
  const o = rowOptions(r, byName.get(r.reading)!, DIA);
  const it = o.groups.flatMap((g) => g.items).find((i) => i.label === label);
  if (!it) throw new Error(`no option ${label}`);
  return detailsText(o.reading, it).split('\n');
};
const ALIYOT = ['Kohen: GEN37:1-37:11', 'Levi: GEN37:12-37:22', 'Shlishi: GEN37:23-37:36', 'Revii: GEN38:1-38:30', 'Chamishi: GEN39:1-39:6',
  'Shishi: GEN39:7-39:23', 'Shvii: GEN40:1-40:23', 'Maftir: NUM7:1-7:17'];

describe('qa12: the Select reading dialog on 5-Dec-2026, Vayeishev and Chanukah day 1 (Diaspora)', () => {
  it('the range 20-Nov.-2025..30-Dec.-2027 and the rows Vayeishev | Chanukah (one row) | Rosh Chodesh Tevet | Mikeitz (all four shots)', () => {
    expect([rangeLabel(range.from), rangeLabel(range.to)]).toEqual(['20-Nov.-2025', '30-Dec.-2027']);
    const i = rows.findIndex((x) => x.label === 'Vayeishev' && x.dates === '5-Dec-2026');
    expect(rows.slice(i, i + 4).map((x) => `${x.red ? '!' : ''}${x.label} | ${x.dates}`)).toEqual([
      'Vayeishev | 5-Dec-2026', '!Chanukah | 5-Dec-2026 > 12-Dec-2026', '!Rosh Chodesh Tevet | 10-Dec-2026/11-Dec-2026', 'Mikeitz | 12-Dec-2026']);
    expect(rows.filter((x) => x.label === 'Chanukah' && x.abs! >= absFromIso('2026-12-05') && x.abs! <= absFromIso('2026-12-12'))).toHaveLength(1);
  });
  it('Vayeishev 5-Dec-2026: three Torah lines, the plain "Haftarah" alone (qa12-1-a, qa12-1-b)', () => {
    const r = rowAt('Vayeishev', '2026-12-05');
    expect(lines(r)).toEqual(['# Torah readings (Vayeishev)', 'Shabbat: Chanukah Day 1', 'Shabbat afternoon (Mikeitz)', 'Weekday',
      '# Haftarah readings (Vayeishev)', 'Haftarah']);
    expect(selected(r)).toBe('Shabbat: Chanukah Day 1');
    expect(details(r, 'Shabbat: Chanukah Day 1')).toEqual(['Vayeishev: Shabbat: Chanukah Day 1', 'Torah', RULE, ...ALIYOT]);
  });
  it('control: the date carries the "Shabbat Chanukah" tag and Vayeishev has a haftarah with that SPECIAL, so only the never-by-date rule keeps it out', () => {
    const r = rowAt('Vayeishev', '2026-12-05');
    expect(r.entry!.specials).toContain('Shabbat Chanukah');
    const h = byName.get('Vayeishev')!.options[13];
    expect([h.element, h.name, h.attr('SPECIAL'), h.parts.map((p) => p.raw)]).toEqual(['HAFTARAH', 'Shabbat Chanukah', 'Shabbat Chanukah', ['ZEC2:14-4:7']]);
  });
  it('Chanukah 5-Dec-2026 > 12-Dec-2026: twelve Torah lines, two haftarot, Day 1 selected with the Vayeishev aliyot (qa12-2-a, qa12-2-b)', () => {
    const r = rowAt('Chanukah', '2026-12-05');
    expect(lines(r)).toEqual(['# Torah readings (Chanukah)', 'Day 1 (Shabbat Vayeishev)', 'Day 2 Weekday - Ashkenazim', 'Day 2 Weekday - Sephardim',
      'Day 3 Weekday - Ashkenazim', 'Day 3 Weekday - Sephardim', 'Day 4 Weekday - Ashkenazim', 'Day 4 Weekday - Sephardim',
      'Day 5 Weekday - Ashkenazim', 'Day 5 Weekday - Sephardim', 'Day 6 Weekday - Rosh Chodesh', 'Day 7 Weekday - Rosh Chodesh',
      'Day 8 (Shabbat Mikeitz)', '# Haftarah readings (Chanukah)', 'Haftarah: Shabbat Chanukah', 'Haftarah: Shabbat Chanukah II']);
    expect(selected(r)).toBe('Day 1 (Shabbat Vayeishev)');
    expect(details(r, 'Day 1 (Shabbat Vayeishev)')).toEqual(['Chanukah: Day 1 (Shabbat Vayeishev)', 'Torah', RULE, ...ALIYOT]);
  });
});

describe('qa12 / tt-4gnr: the reachability filter on "Vayeishev / Shabbat Chanukah"', () => {
  const offered = offeredPaths(sedrot, absFromIso('2026-12-09'));
  const id = (reading: string, optionIdx: number, maftirIdx?: number) =>
    encodeReadingId({ kind: 'catalog', reading, optionIdx, ...(maftirIdx !== undefined && { maftirIdx }) });
  it('positive control: the Vayeishev line "Shabbat: Chanukah Day 1" (Maftir #11) and Chanukah\'s own "Shabbat Chanukah" are offered', () => {
    const vay = byName.get('Vayeishev')!.options, ch = byName.get('Chanukah')!.options;
    expect(vay[11].name).toBe('Chanukah Day 1');
    expect(offered.get(id('Vayeishev', 0, 11))).toMatchObject({ row: 'Vayeishev', line: 'Shabbat: Chanukah Day 1' });
    const chi = ch.findIndex((o) => o.type === 'Haftarah' && o.name === 'Shabbat Chanukah');
    expect(ch[chi].parts.map((p) => p.raw)).toEqual(['ZEC2:14-4:7']);
    expect(offered.get(id('Chanukah', chi))).toMatchObject({ row: 'Chanukah', line: 'Haftarah: Shabbat Chanukah' });
  });
  it('Vayeishev #13, the haftarah "Shabbat Chanukah", is offered by no row: the original lists only "Haftarah" (qa12 1)', () => {
    expect(offered.has(id('Vayeishev', 13))).toBe(false);
  });
});
