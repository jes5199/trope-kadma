import { parseSedrot, type SedrotReading } from '../../src/core/catalog/sedrot';
import { absFromIso, formatPickerDate } from '../../src/core/calendar/hebrew';
import { buildSchedule, resolveEntry, type ScheduleEntry } from '../../src/core/calendar/schedule';
import { readData } from '../helpers/data';

// The original's picker range (docs/OBSERVED.md batch 1): From 13-Nov-2025 To 23-Dec-2027.
const FROM = absFromIso('2025-11-13'), TO = absFromIso('2027-12-23');
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const byName = new Map<string, SedrotReading>(sedrot.map((r) => [r.name, r]));
const LOCALES = ['diaspora', 'israel'] as const;
const schedules = Object.fromEntries(LOCALES.map((l) => [l, buildSchedule(FROM, TO, l)])) as Record<(typeof LOCALES)[number], ScheduleEntry[]>;

/** Everything that fails to map, as readable strings; [] when the whole schedule lands on sedrot. */
function unmapped(es: ScheduleEntry[]): string[] {
  const out: string[] = [];
  for (const e of es) {
    const r = resolveEntry(e, byName);
    const when = formatPickerDate(e.days[0].abs);
    if (!r.reading) { out.push(`${when} ${e.label}: no READING "${e.reading}"`); continue; }
    r.torah.forEach((t, i) => { if (!t) out.push(`${when} ${e.label}: no option "${e.days[i].option ?? 'Torah'}"`); });
    if (e.kind === 'parsha') {
      if (!r.haftarah) out.push(`${when} ${e.label}: no haftarah`);
      if (!r.maftir) out.push(`${when} ${e.label}: no maftir`);
    }
  }
  return out;
}

it('the corpus is there (positive control: sedrot has its 95 READINGs)', () => {
  expect(sedrot).toHaveLength(95);
});

describe.each(LOCALES)('%s, 13-Nov-2025 .. 23-Dec-2027', (loc) => {
  const es = schedules[loc];
  it('entry counts by kind', () => {
    const counts: Record<string, number> = {};
    for (const e of es) counts[e.kind] = (counts[e.kind] ?? 0) + 1;
    expect(counts).toEqual(loc === 'diaspora'
      ? { parsha: 100, holiday: 30, roshChodesh: 24, tehillimMonth: 771, tehillimWeek: 771 }
      : { parsha: 102, holiday: 28, roshChodesh: 24, tehillimMonth: 771, tehillimWeek: 771 });
  });
  it('every entry maps to an existing sedrot READING and option (pinned list of the unmapped: none)', () => {
    expect(unmapped(es)).toEqual([]);
  });
  it('every SPECIAL that applies has an option in its READING (pinned list of gaps: none)', () => {
    const gaps = es.flatMap((e) => resolveEntry(e, byName).unmatchedSpecials.map((t) => `${formatPickerDate(e.days[0].abs)} ${e.label}: ${t}`));
    expect(gaps).toEqual([]);
  });
});

it('negative control: a reading or option that is not in sedrot is reported', () => {
  const e = schedules.diaspora.find((x) => x.reading === 'Purim')!;
  expect(unmapped([{ ...e, reading: 'Purim Katan' }])).toEqual(['3-Mar-2026 Purim: no READING "Purim Katan"']);
  expect(unmapped([{ ...e, days: [{ abs: e.days[0].abs, option: 'Purim Katan' }] }])).toEqual(['3-Mar-2026 Purim: no option "Purim Katan"']);
});

it('observed: B\'reisheet 10-Oct-2026 opens the "Shabbat Erev Rosh Chodesh" haftarah, 1SA 20:18-42', () => {
  const e = schedules.diaspora.find((x) => x.label === "B'reisheet" && formatPickerDate(x.days[0].abs) === '10-Oct-2026')!;
  const r = resolveEntry(e, byName);
  expect([r.torah[0]?.name, r.haftarah?.name, r.haftarah?.attrs.R1, r.maftir?.name]).toEqual(['Shabbat', 'Shabbat Erev Rosh Chodesh', '1SA20:18-20:42', 'Standard']);
});

it('the dated parshiot and holidays (both locales) cover these sedrot READINGs; the rest are undated', () => {
  const dated = new Set([...schedules.diaspora, ...schedules.israel].map((e) => e.reading));
  const undated = sedrot.map((r) => r.name).filter((n) => !dated.has(n));
  expect(dated.size).toBe(74);
  expect(undated).toEqual([
    'Demo - Torah', 'Demo - Haftarah', 'Demo - Megillat Esther', 'Demo - Megillat Eichah', 'Demo - Megillat Ruth',
    'Demo - Megillat Kohelet', 'Demo - Megillat Shir HaShirim', 'Demo - Tehillim',
    'Mattot', 'Masei', // read apart only in leap years from Thursday (Israel: also after Pesach-on-Shabbat leap years)
    'Nitzavim', 'Vayeilech', // read apart only when Rosh Hashanah is on Monday/Tuesday: not in 5786–5788's ends
    "V'zot Hab'rachah", // read on Simchat Torah, never on a Shabbat
    'Tehillim by Book', 'Tehillim by Chapter',
    'Megillot', 'Megillat Esther', 'Megillat Ruth', 'Megillat Shir HaShirim (Song of Songs)', 'Megillat Kohelet (Ecclesiastes)',
    'Megillat Eichah (Lamentations)',
  ]);
});

it('UNVERIFIED mapping choices, pinned (docs/M7-CALENDAR.md lists them as door questions)', () => {
  const reasons = new Map<string, number>();
  for (const e of [...schedules.diaspora, ...schedules.israel]) for (const u of e.unverified) reasons.set(`${e.kind}: ${u}`, (reasons.get(`${e.kind}: ${u}`) ?? 0) + 1);
  expect(Object.fromEntries([...reasons].sort())).toMatchInlineSnapshot(`
    {
      "holiday: default option (holiday vs standard melody, custom) not observed": 8,
      "holiday: in Israel: is a separate "Simchat Torah" entry listed on 22 Tishrei too?": 2,
      "holiday: one entry for all of Pesach, with every date, is a guess": 4,
      "holiday: one entry for all of Sukkot and Chol HaMoed, with every date, is a guess": 4,
      "holiday: one entry with eight dates is a guess": 4,
      "parsha: option chosen for SPECIAL "After 17th of Tammuz"": 4,
      "parsha: option chosen for SPECIAL "Between Rosh Hashanah and Yom Kippur"": 4,
      "parsha: option chosen for SPECIAL "Chanukah Day 1"": 2,
      "parsha: option chosen for SPECIAL "Chanukah Day 6"": 2,
      "parsha: option chosen for SPECIAL "Chanukah Day 8"": 2,
      "parsha: option chosen for SPECIAL "Shabbat Chanukah + Rosh Chodesh"": 2,
      "parsha: option chosen for SPECIAL "Shabbat Chanukah II"": 2,
      "parsha: option chosen for SPECIAL "Shabbat Chanukah"": 6,
      "parsha: option chosen for SPECIAL "Shabbat HaChodesh"": 4,
      "parsha: option chosen for SPECIAL "Shabbat HaGadol"": 4,
      "parsha: option chosen for SPECIAL "Shabbat Parah"": 4,
      "parsha: option chosen for SPECIAL "Shabbat Rosh Chodesh and Erev Rosh Chodesh"": 2,
      "parsha: option chosen for SPECIAL "Shabbat Rosh Chodesh"": 8,
      "parsha: option chosen for SPECIAL "Shabbat Shekalim"": 4,
      "parsha: option chosen for SPECIAL "Shabbat Zachor"": 4,
      "roshChodesh: listed (and which option) when Rosh Chodesh is on Shabbat": 8,
      "roshChodesh: month spelling "Adar I"": 2,
      "roshChodesh: month spelling "Adar II"": 2,
      "roshChodesh: month spelling "Adar"": 2,
      "roshChodesh: month spelling "Av"": 4,
      "roshChodesh: month spelling "Elul"": 4,
      "roshChodesh: month spelling "Iyar"": 4,
      "roshChodesh: month spelling "Kislev"": 6,
      "roshChodesh: month spelling "Nisan"": 4,
      "roshChodesh: month spelling "Sh'vat"": 4,
      "roshChodesh: month spelling "Sivan"": 4,
      "roshChodesh: month spelling "Tammuz"": 4,
      "roshChodesh: month spelling "Tevet"": 4,
      "tehillimMonth: label of day 29/30 (option name used)": 82,
      "tehillimWeek: weekly-cycle entries are listed per day (not observed)": 1542,
    }
  `);
});
