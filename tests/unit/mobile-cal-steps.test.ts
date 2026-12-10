// The reader's ‹ › bar's Monday/Thursday and megillah steps on the real catalogue and calendar: week.ts R-CAL-WEEKDAY
// (a parasha's "Weekday" line on the Monday and Thursday before its Shabbat) and calLines.ts R-CAL-MEGILLAH (a
// holiday's megillah, the first step of the date it is read on).
import { describe, expect, it } from 'vitest';
import { parseSedrot } from '../../src/core/catalog/sedrot';
import { absFromIso, dayOfWeek, isoDate } from '../../src/core/calendar/hebrew';
import type { Locale } from '../../src/core/calendar/parsha';
import { lineRef, linesOn, locateStep, openItem, stepNear, stepRef } from '../../src/mobile/reading';
import type { CalLine } from '../../src/mobile/calLines';
import { calendarSteps, stepOn, todayStep } from '../../src/mobile/week';
import type { CatalogRef } from '../../src/mobile/profile';
import { readData } from '../helpers/data';

const catalog = parseSedrot(readData('encodings/sedrot.xml'));
const d = absFromIso;
const optName = (r: CatalogRef) => `${r.reading}: ${catalog.find((x) => x.name === r.reading)!.options[r.optionIdx].name}`;
/** a date's steps: "name | the line each opens (its other versions after a slash)" */
function day(iso: string, locale: Locale = 'diaspora'): string[] {
  const s = stepOn(d(iso), locale);
  if (!s) return [];
  const reading = catalog.find((r) => r.name === s.row.reading)!;
  return linesOn(s, catalog, locale).map((l) => `${l.name} | ${l.items.map((it) => optName(lineRef(reading, it)!)).join(' / ')}`);
}
/** n steps on (or back) from a date's part: "iso name | the line it opens" */
function walk(iso: string, part: CalLine['part'], n: number, dir: 1 | -1 = 1, locale: Locale = 'diaspora'): string[] {
  const out: string[] = [];
  let at: Pick<CalLine, 'abs' | 'part'> = { abs: d(iso), part };
  for (let i = 0; i < n; i++) {
    const s = stepNear(at, dir, catalog, locale);
    if (!s) break;
    out.push(`${isoDate(s.step.abs)} ${s.step.name} | ${optName(s.ref)}`);
    at = s.step;
  }
  return out;
}
const refOf = (reading: string, option: string): CatalogRef => {
  const r = catalog.find((x) => x.name === reading)!;
  const i = r.options.findIndex((o) => o.name === option);
  expect(i, `${reading}: ${option}`).toBeGreaterThanOrEqual(0);
  return { kind: 'catalog', reading, optionIdx: i };
};

describe('Monday and Thursday read the coming Shabbat\'s Weekday line (R-CAL-WEEKDAY)', () => {
  it('positive control: Shabbat Vayigash is Sat 19-Dec-2026, and its row has a Weekday line', () => {
    expect(stepOn(d('2026-12-19'), 'diaspora')?.name).toBe('Shabbat Vayigash');
    expect(catalog.find((r) => r.name === 'Vayigash')!.options.some((o) => o.name === 'Weekday')).toBe(true);
  });

  it('an ordinary week: Mon 14 and Thu 17-Dec-2026 read Vayigash\'s Weekday line; Tue, Wed and Fri nothing', () => {
    expect(day('2026-12-14')).toEqual(['Vayigash Weekday | Vayigash: Weekday']);
    expect(day('2026-12-17')).toEqual(['Vayigash Weekday | Vayigash: Weekday']);
    expect(day('2026-12-17', 'israel')).toEqual(['Vayigash Weekday | Vayigash: Weekday']);
    for (const iso of ['2026-12-15', '2026-12-16', '2026-12-18']) expect(stepOn(d(iso), 'diaspora'), iso).toBeNull();
    expect(stepOn(d('2026-12-14'), 'diaspora')?.kind).toBe('weekday');
    // the front page's "Today: …" and the reader's ?on= open it too
    const t = todayStep(d('2026-12-14'), 'diaspora')!;
    expect([t.name, optName(stepRef(t, catalog, 'diaspora')!)]).toEqual(['Vayigash Weekday', 'Vayigash: Weekday']);
  });

  it('› from Shabbat Mikeitz\'s Mincha: Mon 14, Thu 17, then Shabbat Vayigash; ‹ back the same way', () => {
    expect(walk('2026-12-12', 'torah', 6)).toEqual([
      '2026-12-12 Shabbat Mikeitz Haftarah | Mikeitz: Haftarah', '2026-12-12 Shabbat Mikeitz Mincha | Mikeitz: Shabbat afternoon (Vayigash)',
      '2026-12-14 Vayigash Weekday | Vayigash: Weekday', '2026-12-17 Vayigash Weekday | Vayigash: Weekday',
      '2026-12-19 Shabbat Vayigash | Vayigash: Shabbat', '2026-12-19 Shabbat Vayigash Haftarah | Vayigash: Haftarah',
    ]);
    expect(walk('2026-12-19', 'torah', 3, -1)).toEqual([
      '2026-12-17 Vayigash Weekday | Vayigash: Weekday', '2026-12-14 Vayigash Weekday | Vayigash: Weekday',
      '2026-12-12 Shabbat Mikeitz Mincha | Mikeitz: Shabbat afternoon (Vayigash)',
    ]);
  });

  it('Chanukah 2026: Mon 7 and Thu 10-Dec stay Chanukah steps; Mikeitz\'s Weekday line is one of their other versions', () => {
    expect(day('2026-12-07')[0]).toBe('Chanukah Day 3 | Chanukah: Day 3 Weekday - Ashkenazim / Chanukah: Day 3 Weekday - Sephardim / Mikeitz: Weekday');
    expect(day('2026-12-10')[0]).toBe('Chanukah Day 6 (Rosh Chodesh) | Chanukah: Day 6 Weekday - Rosh Chodesh / Mikeitz: Weekday');
    const l = linesOn(stepOn(d('2026-12-10'), 'diaspora')!, catalog, 'diaspora')[0];
    expect(l.items.map((it) => it.label)).toEqual(['Day 6 Weekday - Rosh Chodesh', 'Mikeitz Weekday (not read on Chanukah)']);
    // a Tuesday of Chanukah has none (no Monday or Thursday)
    expect(day('2026-12-08')[0]).not.toMatch(/Mikeitz/);
    // opened from the menu, it stands at its date (the hint), else at the nearest date that offers it
    const ref = refOf('Mikeitz', 'Weekday');
    const at = locateStep(ref, catalog, 'diaspora', d('2026-12-09'), d('2026-12-07'))!;
    expect([isoDate(at.abs), at.name, openItem(at, ref, catalog)?.label]).toEqual(['2026-12-07', 'Chanukah Day 3', 'Mikeitz Weekday (not read on Chanukah)']);
    const near = locateStep(ref, catalog, 'diaspora', d('2026-12-09'), null)!;
    expect([isoDate(near.abs), near.name]).toEqual(['2026-12-10', 'Chanukah Day 6 (Rosh Chodesh)']);
    // and the bar steps on from it as from its date: › Chanukah Day 7
    expect(stepNear(near, 1, catalog, 'diaspora')?.step.name).toBe('Chanukah Day 7 (Rosh Chodesh)');
  });

  it('a fast and Purim keep their steps, the Weekday line among their other versions; a festival\'s day offers it too, labelled', () => {
    expect(day('2027-03-22')[0]).toBe('Fast of Esther | Fast of Esther: Public Fast Day / Tzav: Weekday');
    expect(day('2027-08-12')[1]).toBe("Tisha B'Av | Tisha B'Av: Tisha B'Av - Shacharit / Va'etchanan: Weekday");
    // every replaced Weekday line is offered, labelled with the day that replaces it (jes), festivals included
    const alt = (iso: string) => linesOn(stepOn(d(iso), 'diaspora')!, catalog, 'diaspora').flatMap((l) => l.items.map((it) => it.label)).filter((x) => /Weekday \(not read/.test(x));
    expect(alt('2027-03-22')).toEqual(['Tzav Weekday (not read on the Fast of Esther)']);
    expect(alt('2026-09-21')).toEqual(["V'zot Hab'rachah Weekday (not read on Yom Kippur)"]);
    expect(alt('2026-09-28')).toEqual(["B'reisheet Weekday (not read on Chol HaMoed Sukkot)"]);
    expect(alt('2027-04-26')).toEqual(['Acharei Weekday (not read on Chol HaMoed Pesach)']);
    expect(alt('2027-08-12')).toEqual(["Va'etchanan Weekday (not read on Tisha B'Av)"]);
  });

  it('a week before a holiday Shabbat reads the next parasha\'s Weekday line', () => {
    // Shabbat 24-Apr-2027 is Chol HaMoed Pesach: Mon 19 reads Acharei's (the Mincha before named it)
    expect(day('2027-04-19')).toEqual(['Acharei Weekday | Acharei: Weekday']);
    expect(day('2027-04-19', 'israel')).toEqual(['Acharei Weekday | Acharei: Weekday']);
    expect(day('2027-04-17').at(-1)).toBe('Shabbat M\'tzora Mincha | M\'tzora: Shabbat afternoon (Acharei)');
    // Shabbat 12-Jun-2027 is Shavuot Day 2 abroad: Mon 7 and Thu 10 read Nasso's (its two Weekday lines)
    expect(day('2027-06-07')).toEqual(['Nasso Weekday | Nasso: Weekday (Num 4:21-4:33) / Nasso: Weekday (Num 4:21-4:37)']);
    expect(day('2027-06-10')).toEqual(['Nasso Weekday | Nasso: Weekday (Num 4:21-4:33) / Nasso: Weekday (Num 4:21-4:37)']);
    // Rosh Hashanah on Shabbat 12-Sep-2026: the week before reads Ha'azinu's
    expect(day('2026-09-07')).toEqual(["Ha'azinu Weekday | Ha'azinu: Weekday - Ashkenazim / Ha'azinu: Weekday - Sephardim"]);
    // between Ha'azinu and Sukkot (Sukkot Day 1 on Shabbat 26-Sep-2026): V'zot Hab'rachah's
    expect(day('2026-09-24')).toEqual(["V'zot Hab'rachah Weekday | V'zot Hab'rachah: Weekday"]);
    // after Simchat Torah: B'reisheet's
    expect(day('2026-10-05')).toEqual(["B'reisheet Weekday | B'reisheet: Weekday"]);
  });

  it('a combined parasha\'s row: Vayakhel+P\'kudei (14-Mar-2026)', () => {
    expect(stepOn(d('2026-03-14'), 'diaspora')?.name).toBe("Shabbat Vayakhel+P'kudei");
    expect(day('2026-03-09')).toEqual(["Vayakhel+P'kudei Weekday | Vayakhel+P'kudei: Weekday"]);
  });

  /** a parasha's name without its spelling's vowels and case (the labels spell "T'tzaveh" and "T'tazaveh") */
  const skel = (name: string) => name.toLowerCase().replace(/[^a-z]|[aeiou]/g, '');
  it('over a year in both locales: every plain Monday and Thursday is a step, of the parasha the Shabbat before\'s Mincha opened', () => {
    for (const locale of ['diaspora', 'israel'] as const) {
      const steps = calendarSteps(d('2026-08-01'), d('2027-08-31'), locale);
      const at = new Map(steps.map((s) => [s.abs, s]));
      let n = 0;
      for (let a = d('2026-08-03'); a <= d('2027-08-31'); a++) {
        if (dayOfWeek(a) !== 1 && dayOfWeek(a) !== 4) continue;
        const s = at.get(a);
        expect(s, `${isoDate(a)} ${locale}`).toBeDefined();
        if (s!.kind !== 'weekday') continue;
        n++;
        // the Shabbat before: its Mincha's "Shabbat afternoon (X)" names the parasha (a combined row by its first)
        const sh = a - ((dayOfWeek(a) + 1) % 7);
        const mincha = linesOn(at.get(sh)!, catalog, locale).find((l) => l.part === 'afternoon');
        const named = mincha && /\(([^()]+)\)\s*$/.exec(mincha.items[0].label)?.[1];
        // Sh'mini Atzeret's Mincha reads V'zot Hab'rachah; Simchat Torah reads it whole, so the week after is B'reisheet's
        if (named && named !== "V'zot Hab'rachah" && s!.row.kind === 'parsha') expect(skel(s!.row.label.split('+')[0]), `${isoDate(a)} ${locale}`).toBe(skel(named.split(':')[0].split('+')[0]));
      }
      expect(n).toBeGreaterThan(60);
    }
  });
});

describe('a holiday\'s megillah is the first step of the date it is read on (R-CAL-MEGILLAH)', () => {
  it('Purim 2027 (Tue 23-Mar): Esther, then Purim\'s Torah reading; around it the fast and Thursday\'s Tzav', () => {
    expect(day('2027-03-23')).toEqual(['Purim Megillah | Purim: Megillat Esther', 'Purim | Purim: Purim']);
    expect(walk('2027-03-20', 'afternoon', 6)).toEqual([
      '2027-03-22 Fast of Esther | Fast of Esther: Public Fast Day',
      '2027-03-22 Fast of Esther Mincha Haftarah | Fast of Esther: Haftarat Public Fast Day - Minchah',
      '2027-03-23 Purim Megillah | Purim: Megillat Esther', '2027-03-23 Purim | Purim: Purim',
      '2027-03-25 Tzav Weekday | Tzav: Weekday', '2027-03-27 Shabbat Tzav | Tzav: Shabbat',
    ]);
    expect(walk('2027-03-23', 'torah', 1, -1)).toEqual(['2027-03-23 Purim Megillah | Purim: Megillat Esther']);
  });

  it('Shir HaShirim on Pesach\'s Shabbat: Chol HaMoed (2027), Day 7 (2025); Day 8 abroad, Day 1 in Israel when Pesach starts on Shabbat (2029)', () => {
    for (const locale of ['diaspora', 'israel'] as const) {
      expect(day('2027-04-24', locale)[0], locale).toBe('Pesach Day 3 (Chol HaMoed) Megillah | Pesach: Shir HaShirim');
      expect(day('2027-04-22', locale).join(), locale).not.toMatch(/Shir HaShirim/);
    }
    for (const locale of ['diaspora', 'israel'] as const) expect(day('2025-04-19', locale)[0], locale).toBe('Pesach Day 7 Megillah | Pesach: Shir HaShirim');
    expect(day('2029-04-07')[0]).toBe('Pesach Day 8 Megillah | Pesach: Shir HaShirim');
    expect(day('2029-03-31').join()).not.toMatch(/Shir HaShirim/);
    expect(day('2029-03-31', 'israel')[0]).toBe('Pesach Day 1 Megillah | Pesach: Shir HaShirim');
  });

  it('Ruth on Shavuot\'s last day: Day 2 abroad, the one day in Israel', () => {
    expect(day('2027-06-12')[0]).toBe('Shavuot Day 2 Megillah | Shavuot: Megillat Ruth');
    expect(day('2027-06-11').join()).not.toMatch(/Ruth/);
    expect(day('2027-06-11', 'israel')[0]).toBe('Shavuot Megillah | Shavuot: Megillat Ruth');
  });

  it('Eichah on Tisha B\'Av', () => {
    expect(day('2027-08-12')[0]).toBe("Tisha B'Av Megillah | Tisha B'Av: Eichah/Lamentations");
  });

  it('Kohelet on Shabbat Chol HaMoed Sukkot (2025), else on Sh\'mini Atzeret on Shabbat (2026), the Sukkot reading\'s line', () => {
    for (const locale of ['diaspora', 'israel'] as const) {
      expect(day('2025-10-11', locale)[0], locale).toMatch(/^Sukkot Day 5 \(Chol HaMoed\) Megillah \| Sukkot: Kohelet\/Ecclesiastes$/);
      expect(day('2026-10-03', locale)[0], locale).toBe("Sh'mini Atzeret Megillah | Sukkot: Kohelet/Ecclesiastes");
      expect(day('2026-09-26', locale).join(), locale).not.toMatch(/Kohelet/);
    }
    // opened (a link, the Readings index), it stands at that date
    const at = locateStep(refOf('Sukkot', 'Kohelet/Ecclesiastes'), catalog, 'diaspora', d('2026-12-09'), null)!;
    expect([isoDate(at.abs), at.name]).toEqual(['2026-10-03', "Sh'mini Atzeret Megillah"]);
  });

  it('no other date has a megillah step', () => {
    const megs = calendarSteps(d('2026-08-01'), d('2027-08-31'), 'diaspora')
      .flatMap((s) => linesOn(s, catalog, 'diaspora').filter((l) => l.part === 'megillah').map((l) => `${isoDate(l.abs)} ${l.name}`));
    expect(megs).toEqual(["2026-10-03 Sh'mini Atzeret Megillah", '2027-03-23 Purim Megillah', '2027-04-24 Pesach Day 3 (Chol HaMoed) Megillah',
      '2027-06-12 Shavuot Day 2 Megillah', "2027-08-12 Tisha B'Av Megillah"]);
  });
});
