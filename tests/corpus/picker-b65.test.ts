/**
 * Reference b65 item 6 (2026-12-09, tt-handoff/shots/b65/README.txt; screenshots only): which holiday options get the CYCLE 0
 * Maftir (tt-hq3y). R-MAFTIR-CYCLE4 (src/core/catalog/sedrot.ts attachMaftirs): a CYCLE 5 option takes the last CYCLE 0
 * Maftir before it; with none before, the first after it, unless the option right after it is CYCLE 4: then none
 * (R-MAFTIR-SPECIAL-DAY, reference b152 1: an option with a SPECIAL day is not stopped by the CYCLE 4).
 *   a  Sh'mini Atzeret 3-Oct-2026, Israel, "Israel (Simchat Torah)": no Maftir line, no Maftir tab (b65-6a-picker/-tabs.png)
 *   b  the same date, Diaspora, "Shabbat - Diaspora": Kohen..Shvii, no Maftir, the tabs end at Sh'vi'i (b65-6b-*.png)
 *   c  Sh'mini Atzeret 12-Oct-2028, Diaspora, "Weekday - … (RA opt 2)" and "(RA opt 1)": Maftir NUM29:35-30:1 (b65-6c-*.png)
 *   d  Shavuot 23-May-2026 "Day 2 (Shabbat)": Kohen DEU14:22-14:29 .. Shvii DEU16:13-16:17, Maftir NUM28:26-28:31 (b65-6d-*.png)
 *   e  Rosh Hashanah 13-Sep-2026, Day 2 Holiday / Standard / Sephardim: Maftir NUM29:1-29:6 (b65-6e-*.png)
 */
import { parseSedrot, tabParts, type SedrotReading } from '../../src/core/catalog/sedrot';
import { absFromIso } from '../../src/core/calendar/hebrew';
import { detailsText, pickerRows, rowOptions, type PickerRow } from '../../src/core/calendar/picker';
import type { Locale } from '../../src/core/calendar/parsha';
import { readData } from '../helpers/data';

const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const byName = new Map<string, SedrotReading>(sedrot.map((r) => [r.name, r]));
const rowAt = (label: string, iso: string, loc: Locale): PickerRow => {
  const c = absFromIso(iso);
  const r = pickerRows(c - 400, c + 400, loc, 'all').find((x) => x.label === label && x.abs !== undefined && x.abs <= c && c < x.abs + 3);
  if (!r) throw new Error(`no row ${label} ${iso}`);
  return r;
};
const item = (r: PickerRow, label: string, loc: Locale) => {
  const o = rowOptions(r, byName.get(r.reading)!, loc);
  const it = o.groups.flatMap((g) => g.items).find((i) => i.label === label);
  if (!it) throw new Error(`no option ${label}: ${o.groups.flatMap((g) => g.items.map((i) => i.label)).join(' | ')}`);
  return { o, it };
};
const details = (r: PickerRow, label: string, loc: Locale) => { const { o, it } = item(r, label, loc); return detailsText(o.reading, it).split('\n'); };
const opt = (reading: string, name: string) => byName.get(reading)!.options.find((o) => o.name === name)!;
const tabs = (reading: string, name: string) => tabParts(opt(reading, name)).map((t) => t.label);

describe("b65 6: which holiday options get the CYCLE 0 Maftir (R-MAFTIR-CYCLE4, tt-hq3y)", () => {
  it("positive control: Sh'mini Atzeret's options as the data lists them (two CYCLE 5 options before a CYCLE 4, the Maftir after)", () => {
    expect(byName.get("Sh'mini Atzeret")!.options.map((o) => `${o.type} ${o.cycle ?? '-'} ${o.name}`).slice(0, 7)).toEqual([
      'Torah 5 Weekday - Diaspora - Most communities (RA opt 2)', 'Torah 5 Weekday - Diaspora (RA opt 1)', 'Torah 5 Shabbat - Diaspora',
      "Torah 4 Shabbat afternoon - Diaspora (V'zot Hab'rachah)", 'Torah 5 Israel (Simchat Torah)', "Torah 4 Israel Shabbat afternoon (B'reisheet)",
      'Maftir 0 Standard']);
  });
  it('a: Israel, "Israel (Simchat Torah)": Details end at Chatan Bereisheet Bara, no Maftir tab (b65-6a)', () => {
    const d = details(rowAt("Sh'mini Atzeret", '2026-10-03', 'israel'), 'Israel (Simchat Torah)', 'israel');
    expect(d.at(-1)).toBe('Chatan Bereisheet Bara: GEN1:1-2:3');
    expect(d.some((l) => l.startsWith('Maftir'))).toBe(false);
    expect(tabs("Sh'mini Atzeret", 'Israel (Simchat Torah)')).toEqual(['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Chatan HaTorah', 'Chatan Bereisheet Bara']);
  });
  it('b: Diaspora, "Shabbat - Diaspora": Details Kohen..Shvii, no Maftir; the tabs end at Sh\'vi\'i (b65-6b)', () => {
    const d = details(rowAt("Sh'mini Atzeret", '2026-10-03', 'diaspora'), 'Shabbat - Diaspora', 'diaspora');
    expect(d.at(-1)).toMatch(/^Shvii: /);
    expect(d.some((l) => l.startsWith('Maftir'))).toBe(false);
    expect(tabs("Sh'mini Atzeret", 'Shabbat - Diaspora').at(-1)).toBe("Sh'vi'i");
  });
  it('c: 12-Oct-2028, Diaspora, the two weekday options (followed by CYCLE 5): Maftir NUM29:35-30:1 (b65-6c)', () => {
    const r = rowAt("Sh'mini Atzeret", '2028-10-12', 'diaspora');
    for (const l of ['Weekday - Diaspora - Most communities (RA opt 2)', 'Weekday - Diaspora (RA opt 1)']) {
      expect(details(r, l, 'diaspora').at(-1), l).toBe('Maftir: NUM29:35-30:1');
      expect(tabs("Sh'mini Atzeret", l).at(-1), l).toBe('Maftir');
    }
  });
  it('d: Shavuot "Day 2 (Shabbat)", followed by CYCLE 4 but after the "Both Days" Maftir: Maftir NUM28:26-28:31 (b65-6d)', () => {
    const d = details(rowAt('Shavuot', '2026-05-23', 'diaspora'), 'Day 2 (Shabbat)', 'diaspora');
    expect(d.at(-2)).toBe('Shvii: DEU16:13-16:17');
    expect(d.at(-1)).toBe('Maftir: NUM28:26-28:31');
    expect(d[3]).toBe('Kohen: DEU14:22-14:29');
  });
  it('e: Rosh Hashanah Day 2, Holiday / Standard / Sephardim: Maftir NUM29:1-29:6 (b65-6e)', () => {
    const r = rowAt('Rosh Hashanah', '2026-09-13', 'diaspora');
    for (const l of ['Rosh Hashanah Day 2-Holiday Melody', 'Rosh Hashanah Day 2-Standard Melody', 'Rosh Hashanah Day 2-Sephardim (Standard Melody)']) {
      expect(details(r, l, 'diaspora').at(-1), l).toBe('Maftir: NUM29:1-29:6');
    }
  });
  // Rosh Hashanah "Standard Melody (Reform Svc 2-B'reisheet)" was a third until reference b152 1 showed its Maftir (R-MAFTIR-SPECIAL-DAY)
  it('the rule over the whole data: of the readings with a CYCLE 0 Maftir, the CYCLE 5 options with none are exactly a and b', () => {
    const none = sedrot.filter((r) => r.options.some((m) => m.type === 'Maftir' && m.cycle === '0')).flatMap((r) => r.options.filter((o) => (o.type === 'Torah' || o.type === 'HiHoliday') && o.cycle === '5' && !o.maftir
      && !o.parts.some((p) => p.key === 'MAFTIR')).map((o) => `${r.name}: ${o.name}`));
    expect(none.sort()).toEqual(["Sh'mini Atzeret: Israel (Simchat Torah)", "Sh'mini Atzeret: Shabbat - Diaspora"]);
  });
});
