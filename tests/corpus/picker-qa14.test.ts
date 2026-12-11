/**
 * Reference batch qa14 (2026-12-10: tt-handoff/shots/qa14/README.txt, SHA256SUMS verified; the shots read). TT6 6.0.422 under
 * Wine, Diaspora, All Readings, Annual, a fresh launch and "-year" once: range 20-Nov.-2024..30-Dec.-2026. Picker only,
 * no audio. Asked by tt-1plt: does T'rumah 1-Mar-2025, Shabbat Shekalim on Rosh Chodesh Adar, list a "Shabbat Rosh
 * Chodesh" haftarah?
 *
 * 1. T'rumah 1-Mar-2025 (qa14-1-a/b): Torah "Shabbat: Shlishi at Exodus 25:31 (Shvi'i:Rosh Chodesh): Shabbat Shek…"
 *    (selected; cut at the list edge; the Details title spells it whole: "… (Shvi'i:Rosh Chodesh): Shabbat Shekalim"),
 *    "Shabbat: Shlishi at Exodus 26:1 (Shvi'i:Rosh Chodesh): Shabbat Sheka…" (cut), "Shabbat afternoon (T'tazaveh)",
 *    "Weekday"; haftarot "Haftarah: Shabbat Shekalim: Most Ashkenazim", "…: Sephardim and Chabad" and no Shabbat Rosh
 *    Chodesh line.
 * 2. Rosh Chodesh Adar 28-Feb-2025/1-Mar-2025, the row just above (qa14-2-a/b): "Rosh Chodesh" alone (NUM28:1-15 in four
 *    aliyot), no haftarah section.
 *
 * One difference at the first run: ours joined the three-Torah option's Shekalim Maftir with a space ("… (Shvi'i:Rosh
 * Chodesh) Shabbat Shekalim"); the original puts a colon after the parenthesis. Rule R-THREE-TORAHS-COLON (picker.ts
 * torahLabel): a three-Torah option's name, then " (Shvi'i:Rosh Chodesh)", then ": " and the Maftir's name, as every
 * other "name: Maftir" label; only a Chanukah Maftir keeps the bare " Day n" (Mikeitz 20-Dec-2025, m7-picker).
 */
import { parseSedrot, type SedrotReading } from '../../src/core/catalog/sedrot';
import { absFromIso } from '../../src/core/calendar/hebrew';
import { detailsText, pickerRange, pickerRows, rangeLabel, rowOptions, torahLabel, type PickerRow } from '../../src/core/calendar/picker';
import { readData } from '../helpers/data';

const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const byName = new Map<string, SedrotReading>(sedrot.map((r) => [r.name, r]));
const DIA = 'diaspora' as const;
const RULE = '---------------------';
const range = pickerRange(absFromIso('2026-12-10'), -1, DIA);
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
const SH1 = "Shabbat: Shlishi at Exodus 25:31 (Shvi'i:Rosh Chodesh): Shabbat Shekalim";
const SH2 = "Shabbat: Shlishi at Exodus 26:1 (Shvi'i:Rosh Chodesh): Shabbat Shekalim";

describe('qa14: the Select reading dialog on 1-Mar-2025, T\'rumah on Shekalim and Rosh Chodesh Adar (Diaspora)', () => {
  it('the range 20-Nov.-2024..30-Dec.-2026 and the rows Mishpatim | Rosh Chodesh Adar | T\'rumah | T\'tzaveh | Fast of Esther | Purim (qa14-1-a)', () => {
    expect([rangeLabel(range.from), rangeLabel(range.to)]).toEqual(['20-Nov.-2024', '30-Dec.-2026']);
    const i = rows.findIndex((x) => x.label === "T'rumah" && x.dates === '1-Mar-2025');
    expect(rows.slice(i - 2, i + 4).map((x) => `${x.red ? '!' : ''}${x.label} | ${x.dates}`)).toEqual([
      'Mishpatim | 22-Feb-2025', '!Rosh Chodesh Adar | 28-Feb-2025/1-Mar-2025', "T'rumah | 1-Mar-2025", "T'tzaveh | 8-Mar-2025",
      '!Fast of Esther | 13-Mar-2025', '!Purim | 14-Mar-2025']);
  });
  it("T'rumah 1-Mar-2025: four Torah lines, the two Shekalim haftarot and no Shabbat Rosh Chodesh line (qa14-1-a, qa14-1-b)", () => {
    const r = rowAt("T'rumah", '2025-03-01');
    const l = lines(r);
    expect(l).toEqual(["# Torah readings (T'rumah)", SH1, SH2, "Shabbat afternoon (T'tazaveh)", 'Weekday',
      "# Haftarah readings (T'rumah)", 'Haftarah: Shabbat Shekalim: Most Ashkenazim', 'Haftarah: Shabbat Shekalim: Sephardim and Chabad']);
    // The two cut lines, up to the cut, as shot.
    expect(l[1].startsWith("Shabbat: Shlishi at Exodus 25:31 (Shvi'i:Rosh Chodesh): Shabbat Shek")).toBe(true);
    expect(l[2].startsWith("Shabbat: Shlishi at Exodus 26:1 (Shvi'i:Rosh Chodesh): Shabbat Sheka")).toBe(true);
    expect(l.some((x) => /Rosh Chodesh/.test(x) && x.startsWith('Haftarah'))).toBe(false);
    expect(selected(r)).toBe(SH1);
  });
  it("T'rumah 1-Mar-2025: option 1's Details, the title whole and the eight aliyot (qa14-1-a)", () => {
    expect(details(rowAt("T'rumah", '2025-03-01'), SH1)).toEqual([`T'rumah: ${SH1}`, 'Torah', RULE,
      'Kohen: EXO25:1-25:16', 'Levi: EXO25:17-25:30', 'Shlishi: EXO25:31-26:14', 'Revii: EXO26:15-26:30', 'Chamishi: EXO26:31-26:37',
      'Shishi: EXO27:1-27:19', 'Shvii: NUM28:9-28:15', 'Maftir: EXO30:11-30:16']);
  });
  it('control: T\'rumah has "Shabbat Rosh Chodesh" haftarot and the date carries a Rosh Chodesh tag, so only the Shekalim-keeps-its-own rule leaves them out', () => {
    const r = rowAt("T'rumah", '2025-03-01');
    expect(r.entry!.specials.some((t) => /Rosh Chodesh/.test(t))).toBe(true);
    expect(byName.get("T'rumah")!.options.some((o) => o.type === 'Haftarah' && /Rosh Chodesh/.test(o.attr('SPECIAL') ?? ''))).toBe(true);
  });
  it('Rosh Chodesh Adar 28-Feb-2025/1-Mar-2025: "Rosh Chodesh" alone in four aliyot, no haftarah section (qa14-2-a, qa14-2-b)', () => {
    const r = rowAt('Rosh Chodesh Adar', '2025-02-28');
    expect(lines(r)).toEqual(['# Torah readings (Rosh Chodesh)', 'Rosh Chodesh']);
    expect(details(r, 'Rosh Chodesh')).toEqual(['Rosh Chodesh', 'Torah', RULE,
      'Kohen: NUM28:1-28:3', 'Levi: NUM28:3-28:5', 'Shlishi: NUM28:6-28:10', 'Revii: NUM28:11-28:15']);
  });
  it('R-THREE-TORAHS-COLON keeps the Chanukah form: Mikeitz 20-Dec-2025 "Shabbat Mikeitz+Rosh Chodesh (Shvi\'i:Rosh Chodesh) Day 6" (m7-picker)', () => {
    const mk = byName.get('Mikeitz')!.options;
    const o = mk.find((x) => x.type === 'Torah' && x.cycle === '0' && x.attr('SPECIAL') === 'ThreeTorahs')!;
    const m = mk.find((x) => x.type === 'Maftir' && x.name === 'Chanukah Day 6')!;
    expect(torahLabel(o, m)).toBe("Shabbat Mikeitz+Rosh Chodesh (Shvi'i:Rosh Chodesh) Day 6");
  });
});
