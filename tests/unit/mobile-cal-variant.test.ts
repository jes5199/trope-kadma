// The reader's ‹ › bar follows the user's variant (src/mobile/calLines.ts R-CAL-VARIANT) and steps through a date's
// parts (R-CAL-DAY-PARTS: morning Torah, haftarah, Mincha, Mincha haftarah), on the real catalogue and calendar.
import { describe, expect, it } from 'vitest';
import { parseSedrot } from '../../src/core/catalog/sedrot';
import { absFromIso, isoDate } from '../../src/core/calendar/hebrew';
import type { Locale } from '../../src/core/calendar/parsha';
import { linesOn, locateStep, openItem, stepNear } from '../../src/mobile/reading';
import { chooseVariant, userVariant, variantBase, variantOf, type CalLine, type Variant } from '../../src/mobile/calLines';
import { stepOn } from '../../src/mobile/week';
import type { CatalogRef } from '../../src/mobile/profile';
import { readData } from '../helpers/data';

const catalog = parseSedrot(readData('encodings/sedrot.xml'));
const d = absFromIso;
const optName = (r: CatalogRef) => catalog.find((x) => x.name === r.reading)!.options[r.optionIdx].name;
/** the step on a date's part */
const lineAt = (iso: string, part: CalLine['part'] = 'torah', locale: Locale = 'diaspora') =>
  linesOn(stepOn(d(iso), locale)!, catalog, locale).find((l) => l.part === part)!;
/** n steps on from a line with a variant: "iso name | the option it opens" */
function walk(from: CalLine, n: number, want: Variant, dir: 1 | -1 = 1, locale: Locale = 'diaspora'): string[] {
  const out: string[] = [];
  let at: Pick<CalLine, 'abs' | 'part'> = from;
  for (let i = 0; i < n; i++) {
    const s = stepNear(at, dir, catalog, locale, want);
    if (!s) break;
    out.push(`${isoDate(s.step.abs)} ${s.step.name} | ${optName(s.ref)}`);
    at = s.step;
  }
  return out;
}

describe('a label\'s variant (R-CAL-VARIANT)', () => {
  it('communities, triennial year, melody, place', () => {
    expect(variantOf('Day 2 Weekday - Sephardim')).toEqual({ trad: 'sephardim' });
    expect(variantOf('Day 2 Weekday - Ashkenazim')).toEqual({ trad: 'ashkenazim' });
    expect(variantOf('Shabbat Shekalim: Sephardim and Chabad')).toEqual({ trad: 'sephardim+chabad' });
    expect(variantOf('Israel - Intermed. Day 2 - weekday - (some Chabad)')).toEqual({ trad: 'chabad', place: 'israel' });
    expect(variantOf('Shabbat Triennial year 2')).toEqual({ year: '2' });
    expect(variantOf('Day 6 (Shabbat Mikeitz+Rosh Chodesh-Cycle 3)')).toEqual({ year: '3' });
    expect(variantOf('Rosh Hashanah Day 2-Sephardim (Standard Melody)')).toEqual({ trad: 'sephardim', melody: 'standard' });
    expect(variantOf('Shabbat Yom Kippur-Shacharit-Some Sephardim-Std. Melody')).toEqual({ trad: 'sephardim', melody: 'standard' });
    expect(variantOf('Shabbat')).toEqual({});
    expect(variantOf('Day 5 Weekday - Rosh Chodesh')).toEqual({});
  });

  it('a label without its variant: one day\'s alternatives agree, other days do not', () => {
    expect(variantBase('Day 2 Weekday - Sephardim')).toBe(variantBase('Day 2 Weekday - Ashkenazim'));
    expect(variantBase('Day 2 Weekday - Sephardim')).not.toBe(variantBase('Day 3 Weekday - Sephardim'));
    expect(variantBase('Diaspora - Day 2 - Some Sephardim')).toBe(variantBase('Diaspora - Day 2'));
    expect(variantBase('Rosh Hashanah Day 2-Sephardim (Standard Melody)')).toBe(variantBase('Rosh Hashanah Day 2-Holiday Melody'));
  });
});

describe('the bar follows the user\'s variant (R-CAL-VARIANT)', () => {
  it('positive control: Chanukah Day 2 has an Ashkenazim and a Sephardim line, the Ashkenazim one the default', () => {
    expect(lineAt('2026-12-06').items.map((it) => it.label)).toEqual(['Day 2 Weekday - Ashkenazim', 'Day 2 Weekday - Sephardim']);
  });

  it('Sephardim stays Sephardim across Chanukah, through the Rosh Chodesh days that have no such line', () => {
    expect(walk(lineAt('2026-12-06'), 6, { trad: 'sephardim' })).toEqual([
      '2026-12-07 Chanukah Day 3 | Day 3 Weekday - Sephardim', '2026-12-08 Chanukah Day 4 | Day 4 Weekday - Sephardim',
      '2026-12-09 Chanukah Day 5 | Day 5 Weekday - Sephardim', '2026-12-10 Chanukah Day 6 (Rosh Chodesh) | Day 6 Weekday - Rosh Chodesh',
      '2026-12-11 Chanukah Day 7 (Rosh Chodesh) | Day 7 Weekday - Rosh Chodesh', '2026-12-12 Shabbat Mikeitz | Shabbat',
    ]);
    // and back: ‹ from Day 5 Sephardim is Day 4 Sephardim
    expect(walk(lineAt('2026-12-09'), 1, { trad: 'sephardim' }, -1)).toEqual(['2026-12-08 Chanukah Day 4 | Day 4 Weekday - Sephardim']);
  });

  it('with no variant, the default lines (the Ashkenazim ones)', () => {
    expect(walk(lineAt('2026-12-06'), 2, {})).toEqual(['2026-12-07 Chanukah Day 3 | Day 3 Weekday - Ashkenazim', '2026-12-08 Chanukah Day 4 | Day 4 Weekday - Ashkenazim']);
  });

  it('a triennial year carries from Shabbat to Shabbat, past the haftarah and Mincha between', () => {
    expect(walk(lineAt('2026-12-19'), 7, { year: '1' })).toEqual([
      '2026-12-19 Shabbat Vayigash Haftarah | Haftarah', '2026-12-19 Shabbat Vayigash Mincha | Shabbat afternoon (Vaychi)',
      '2026-12-20 Fast of Tevet | Public Fast Day', '2026-12-20 Fast of Tevet Mincha Haftarah | Haftarat Public Fast Day - Minchah',
      '2026-12-21 Vaychi Weekday | Weekday', '2026-12-24 Vaychi Weekday | Weekday', // R-CAL-WEEKDAY: the year carries past them
      '2026-12-26 Shabbat Vaychi | Shabbat Triennial year 1',
    ]);
    // Chanukah's weekdays between Vayeishev and Mikeitz: year 2 holds to Mikeitz, with its Chanukah Day 8 Maftir
    const toMikeitz = stepNear({ abs: d('2026-12-11'), part: 'torah' }, 1, catalog, 'diaspora', { year: '2' })!;
    expect([toMikeitz.step.name, optName(toMikeitz.ref), toMikeitz.ref.maftirIdx !== undefined]).toEqual(['Shabbat Mikeitz', 'Shabbat Triennial year 2', true]);
  });

  it('the fallback: a variant no line of the next step has opens the default line', () => {
    // Chabad: Chanukah has no Chabad line, so Day 3's default; a year the step has no line for: the annual line
    expect(walk(lineAt('2026-12-06'), 1, { trad: 'chabad' })).toEqual(['2026-12-07 Chanukah Day 3 | Day 3 Weekday - Ashkenazim']);
    expect(walk(lineAt('2026-12-10'), 1, { year: '1' })).toEqual(['2026-12-11 Chanukah Day 7 (Rosh Chodesh) | Day 7 Weekday - Rosh Chodesh']);
    // a community in common is enough: Chabad opens "Sephardim and Chabad" (Noach's haftarah)
    expect(walk(lineAt('2026-10-17'), 1, { trad: 'chabad' })).toEqual(['2026-10-17 Shabbat Noach Haftarah | Sephardim and Chabad']);
  });

  it('the user\'s variant: the kept one, else an open line\'s own unless it is the default', () => {
    const l = lineAt('2026-12-09');
    const reading = catalog.find((r) => r.name === 'Chanukah')!;
    expect(userVariant(null, l, l.items[1], reading)).toEqual({ trad: 'sephardim' });
    expect(userVariant(null, l, l.items[0], reading)).toEqual({});
    expect(userVariant({ year: '2' }, l, l.items[1], reading)).toEqual({ year: '2' });
  });

  it('choosing another version: the dimensions the step\'s lines differ in are the chosen line\'s, the rest kept', () => {
    const chanukah = catalog.find((r) => r.name === 'Chanukah')!, mikeitz = catalog.find((r) => r.name === 'Mikeitz')!;
    const day5 = lineAt('2026-12-09'), mik = lineAt('2026-12-12');
    expect(chooseVariant({ year: '1' }, day5, day5.items[1], chanukah)).toEqual({ year: '1', trad: 'sephardim' });
    expect(chooseVariant({ trad: 'sephardim' }, day5, day5.items[0], chanukah)).toEqual({});
    expect(chooseVariant({ trad: 'sephardim' }, mik, mik.items[2], mikeitz)).toEqual({ trad: 'sephardim', year: '2' });
    expect(chooseVariant({ year: '2' }, mik, mik.items[0], mikeitz)).toEqual({});
  });
});

describe('a date\'s parts are steps of their own (R-CAL-DAY-PARTS)', () => {
  it('Shabbat Mikeitz: morning Torah → haftarah → Mincha → the next date (Monday, week.ts R-CAL-WEEKDAY)', () => {
    expect(walk(lineAt('2026-12-11'), 6, {})).toEqual([
      '2026-12-12 Shabbat Mikeitz | Shabbat', '2026-12-12 Shabbat Mikeitz Haftarah | Haftarah',
      '2026-12-12 Shabbat Mikeitz Mincha | Shabbat afternoon (Vayigash)', '2026-12-14 Vayigash Weekday | Weekday',
      '2026-12-17 Vayigash Weekday | Weekday', '2026-12-19 Shabbat Vayigash | Shabbat',
    ]);
    // and back, in the reverse order
    expect(walk(lineAt('2026-12-19'), 6, {}, -1)).toEqual([
      '2026-12-17 Vayigash Weekday | Weekday', '2026-12-14 Vayigash Weekday | Weekday',
      '2026-12-12 Shabbat Mikeitz Mincha | Shabbat afternoon (Vayigash)', '2026-12-12 Shabbat Mikeitz Haftarah | Haftarah',
      '2026-12-12 Shabbat Mikeitz | Shabbat', '2026-12-11 Chanukah Day 7 (Rosh Chodesh) | Day 7 Weekday - Rosh Chodesh',
    ]);
  });

  it('the Weekday (Monday/Thursday) line is no part of Shabbat: it is the week\'s Monday\'s and Thursday\'s (R-CAL-WEEKDAY)', () => {
    const names = linesOn(stepOn(d('2026-12-12'), 'diaspora')!, catalog, 'diaspora').flatMap((l) => l.items.map((it) => it.label));
    expect(names).not.toContain('Weekday');
    expect(names).toContain('Shabbat afternoon (Vayigash)');
  });

  it('holidays: Yom Kippur\'s four parts; a several-day row\'s haftarah by its day; Shabbat Chol HaMoed\'s by Shabbat', () => {
    expect(linesOn(stepOn(d('2026-09-21'), 'diaspora')!, catalog, 'diaspora').map((l) => `${l.name}: ${l.items[0].label}`)).toEqual([
      'Yom Kippur: Shacharit-Holiday Melody', 'Yom Kippur Haftarah: Haftarah: Shacharit',
      'Yom Kippur Mincha: Minchah-Standard Melody (Many Congregations)', 'Yom Kippur Mincha Haftarah: Haftarah: Minchah (Jonah)',
    ]);
    const days = (iso: string) => linesOn(stepOn(d(iso), 'diaspora')!, catalog, 'diaspora').map((l) => `${l.name}: ${l.items.map((it) => it.label).join(' / ')}`);
    expect(days('2026-09-27')).toEqual(['Sukkot Day 2: Diaspora - Day 2 / Diaspora - Day 2 - Some Sephardim', 'Sukkot Day 2 Haftarah: Haftarah: Sukkot Day 2']);
    // a Monday of Chol HaMoed also offers the Weekday line it replaces, labelled (calLines.ts R-CAL-WEEKDAY)
    expect(days('2026-09-28')).toEqual(["Sukkot Day 3 (Chol HaMoed): Diaspora - Intermed. Day 1 - weekday / B'reisheet Weekday (not read on Chol HaMoed Sukkot)"]);
    // its megillah first (calLines.ts R-CAL-MEGILLAH)
    expect(days('2027-04-24')[0]).toBe('Pesach Day 3 (Chol HaMoed) Megillah: Shir HaShirim');
    expect(days('2027-04-24')[2]).toMatch(/^Pesach Day 3 \(Chol HaMoed\) Haftarah: Haftarah: Pesach Shabbat Chol HaMoed \(Most congregations\) \/ /);
    expect(days('2027-04-24')[3]).toBe('Pesach Day 3 (Chol HaMoed) Mincha: Shabbat afternoon (Acharei)');
  });
});

describe('where an open line stands (locateStep) and which line is open', () => {
  const t = d('2026-12-09');
  it('a Sephardim line now has a bar: its date\'s step, the line marked open', () => {
    const chanukah = catalog.find((r) => r.name === 'Chanukah')!;
    const seph = chanukah.options.findIndex((o) => o.name === 'Day 5 Weekday - Sephardim');
    const ref: CatalogRef = { kind: 'catalog', reading: 'Chanukah', optionIdx: seph };
    const l = locateStep(ref, catalog, 'diaspora', t, null)!;
    expect([isoDate(l.abs), l.name]).toEqual(['2026-12-09', 'Chanukah Day 5']);
    expect(openItem(l, ref, catalog)?.label).toBe('Day 5 Weekday - Sephardim');
  });

  it('a haftarah opened from its Shabbat stands at that Shabbat\'s Haftarah step', () => {
    const s = stepNear({ abs: d('2026-12-12'), part: 'torah' }, 1, catalog, 'diaspora')!;
    const l = locateStep(s.ref, catalog, 'diaspora', t, d('2026-12-12'))!;
    expect(l.name).toBe('Shabbat Mikeitz Haftarah');
  });
});
