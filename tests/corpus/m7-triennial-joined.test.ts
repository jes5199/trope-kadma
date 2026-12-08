/**
 * Bead tt-clf: the triennial cycle on joined parashiot and on holiday rows, gated on the reference's captures (reference msgs
 * 50678/50679, $TT_HANDOFF/shots/j9w/, SHA256SUMS checked). Diaspora, the box unticked.
 * - Vayakhel+P'kudei 14-Mar-2026 (also Shabbat HaChodesh): j9w-1-vp-cyc0..3.png.
 * - Tazria+M'tzora 18-Apr-2026 (Shabbat Rosh Chodesh Iyyar): j9w-2-tazria-cyc0..3.png.
 * - The holiday rows do not change with the cycle: Pesach "Diaspora - Intermed. Day 1 (on Shabbat)" 4-Apr-2026
 *   (j9w-2-pesach-shabbat-cyc0..3.png) and Rosh Chodesh Iyyar 17-Apr-2026/18-Apr-2026 (j9w-2-rciyyar-cyc0..3.png).
 */
import { parseSedrot, tabParts, type SedrotReading } from '../../src/core/catalog/sedrot';
import { absFromIso } from '../../src/core/calendar/hebrew';
import { detailsText, openTarget, pickerRange, pickerRows, rowOptions, type Cycle, type PickerRow } from '../../src/core/calendar/picker';
import { resolveSelection } from '../../src/ui/store';
import { cycleYear, triennialVariant } from '../../src/core/calendar/parsha';
import { readData } from '../helpers/data';

const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const byName = new Map<string, SedrotReading>(sedrot.map((r) => [r.name, r]));
const { from, to } = pickerRange(absFromIso('2026-03-14'), 0);
const rows = pickerRows(from, to, 'diaspora', 'all');
const row = (label: string, dates: string): PickerRow => {
  const r = rows.find((x) => x.label === label && x.dates === dates);
  if (!r) throw new Error(`no row ${label} ${dates}`);
  return r;
};
const CYCLES: Cycle[] = [0, 1, 2, 3];
const ALIYOT = ['Kohen', 'Levi', 'Shlishi', 'Revii', 'Chamishi', 'Shishi', 'Shvii', 'Maftir'];
const opts = (r: PickerRow, c: Cycle) => rowOptions(r, byName.get(r.reading)!, 'diaspora', { cycle: c, annualMaftir: false });
const lists = (r: PickerRow, c: Cycle) => opts(r, c).groups.map((g) => [g.title, ...g.items.map((i) => i.label)]);
const selected = (r: PickerRow, c: Cycle) => {
  const o = opts(r, c);
  return { reading: o.reading, item: o.groups[o.preselected[0]].items[o.preselected[1]] };
};

type Gate = {
  label: string; dates: string; shots: string; afternoon: string; option: Record<Cycle, string>; haft: string[];
  ranges: Record<Cycle, string[]>;
};
const GATES: Gate[] = [
  {
    label: "Vayakhel+P'kudei", dates: '14-Mar-2026', shots: 'j9w-1-vp-cyc0..3.png', afternoon: 'Shabbat afternoon (Vayikra)',
    option: {
      0: 'Shabbat HaChodesh', 1: 'Shabbat Triennial year 1: Shabbat HaChodesh', 2: 'Shabbat Triennial year 2: Shabbat HaChodesh',
      3: 'Shabbat Triennial year 3: Shabbat HaChodesh',
    },
    haft: [
      'Haftarah: Shabbat HaChodesh: Most Ashkenazim', 'Haftarah: Shabbat HaChodesh+Erev Rosh Chodesh: Most Ashkenazim',
      'Haftarah: Shabbat HaChodesh: Most Sephardim (Ezekial 45:16-46:15)',
    ],
    ranges: {
      // j9w-1-vp-cyc0.png
      0: ['EXO35:1-35:29', 'EXO35:30-37:16', 'EXO37:17-37:29', 'EXO38:1-39:1', 'EXO39:2-39:21', 'EXO39:22-39:43', 'EXO40:1-40:38', 'EXO12:1-12:20'],
      // reference msg 50679, verbatim; j9w-1-vp-cyc1.png
      1: ['EXO35:1-35:10', 'EXO35:11-35:20', 'EXO35:21-35:29', 'EXO35:30-36:7', 'EXO36:8-36:19', 'EXO36:20-36:38', 'EXO37:1-37:16', 'EXO12:1-12:20'],
      // j9w-1-vp-cyc2.png
      2: ['EXO37:17-37:24', 'EXO37:25-37:29', 'EXO38:1-38:8', 'EXO38:9-38:20', 'EXO38:21-39:1', 'EXO39:2-39:7', 'EXO39:8-39:21', 'EXO12:1-12:20'],
      // j9w-1-vp-cyc3.png
      3: ['EXO39:22-39:26', 'EXO39:27-39:32', 'EXO39:33-39:43', 'EXO40:1-40:8', 'EXO40:9-40:16', 'EXO40:17-40:27', 'EXO40:28-40:38', 'EXO12:1-12:20'],
    },
  },
  {
    label: "Tazria+M'tzora", dates: '18-Apr-2026', shots: 'j9w-2-tazria-cyc0..3.png', afternoon: 'Shabbat afternoon (Acharei)',
    option: {
      0: 'Shabbat Rosh Chodesh', 1: 'Shabbat Triennial year 1: Shabbat Rosh Chodesh',
      2: 'Shabbat Triennial year 2: Shabbat Rosh Chodesh', 3: 'Shabbat Triennial year 3: Shabbat Rosh Chodesh',
    },
    haft: ['Haftarah: Shabbat Rosh Chodesh'],
    ranges: {
      0: ['LEV12:1-13:23', 'LEV13:24-13:39', 'LEV13:40-13:54', 'LEV13:55-14:20', 'LEV14:21-14:32', 'LEV14:33-15:15', 'LEV15:16-15:33', 'NUM28:9-28:15'],
      1: ['LEV12:1-12:4', 'LEV12:5-12:8', 'LEV13:1-13:5', 'LEV13:6-13:17', 'LEV13:18-13:23', 'LEV13:24-13:28', 'LEV13:29-13:39', 'NUM28:9-28:15'],
      2: ['LEV13:40-13:46', 'LEV13:47-13:54', 'LEV13:55-13:59', 'LEV14:1-14:5', 'LEV14:6-14:12', 'LEV14:13-14:20', 'LEV14:21-14:32', 'NUM28:9-28:15'],
      3: ['LEV14:33-14:38', 'LEV14:39-14:47', 'LEV14:48-14:53', 'LEV14:54-15:7', 'LEV15:8-15:15', 'LEV15:16-15:28', 'LEV15:29-15:33', 'NUM28:9-28:15'],
    },
  },
];

describe.each(GATES)('$label $dates ($shots)', (g) => {
  const r = row(g.label, g.dates);
  it('positive control: a parasha row', () => expect(r.kind).toBe('parsha'));

  describe.each(CYCLES)('cycle %i', (c) => {
    const { reading, item } = selected(r, c);
    it('one Torah option for the year, then the afternoon and Weekday lines; the haftarot do not change', () => {
      const [torah, haft] = lists(r, c);
      expect(torah).toEqual([`Torah readings (${g.label})`, g.option[c], g.afternoon, 'Weekday']);
      expect(haft.slice(1, 1 + g.haft.length)).toEqual(g.haft);
      expect(haft).toEqual(lists(r, 0)[1]);
      expect(item.label).toBe(g.option[c]);
    });
    it('Details: that year\'s aliyot in order, then the special Maftir', () => {
      const lines = detailsText(reading, item).split('\n');
      expect(lines.slice(0, 2)).toEqual([`${g.label}: ${g.option[c]}`, 'Torah']);
      expect(lines.slice(3)).toEqual(g.ranges[c].map((x, i) => `${ALIYOT[i]}: ${x}`));
    });
    it('Open gives the same tabs', () => {
      const res = resolveSelection(sedrot, openTarget(reading, item)!);
      if (!res.ok) throw new Error(res.message);
      expect(tabParts(res.option).map((p) => p.raw)).toEqual(g.ranges[c]);
    });
  });
});

describe('holiday rows do not change with the cycle', () => {
  it('Pesach 2-Apr-2026 > 9-Apr-2026: Intermed. Day 1 (on Shabbat) (j9w-2-pesach-shabbat-cyc0..3.png)', () => {
    const r = row('Pesach', '2-Apr-2026 > 9-Apr-2026');
    const want = ['Kohen: EXO33:12-33:16', 'Levi: EXO33:17-33:19', 'Shlishi: EXO33:20-33:23', 'Revii: EXO34:1-34:3',
      'Chamishi: EXO34:4-34:10', 'Shishi: EXO34:11-34:17', 'Shvii: EXO34:18-34:26', 'Maftir: NUM28:19-28:25'];
    for (const c of CYCLES) {
      expect(lists(r, c)).toEqual(lists(r, 0));
      expect(lists(r, c)[0].slice(1, 10)).toEqual([
        'Diaspora - Day 1 (Weekday)', 'Diaspora - Day 2', 'Diaspora - Intermed. Day 1 (on Shabbat)',
        'Diaspora - Intermed. Day 2 (on Sunday)', 'Diaspora - Intermed. Day 3 (on Monday)', 'Diaspora - Intermed. Day 4',
        'Diaspora - Day 7 (Weekday)', 'Diaspora - Day 8 (Weekday)', "Shabbat afternoon (Sh'mini)",
      ]);
      const o = opts(r, c);
      const item = o.groups[0].items.find((i) => i.label === 'Diaspora - Intermed. Day 1 (on Shabbat)')!;
      expect(detailsText(o.reading, item).split('\n').slice(3)).toEqual(want);
    }
  });
  it('Rosh Chodesh Iyyar 17-Apr-2026/18-Apr-2026 (j9w-2-rciyyar-cyc0..3.png)', () => {
    const r = row('Rosh Chodesh Iyyar', '17-Apr-2026/18-Apr-2026');
    for (const c of CYCLES) {
      expect(lists(r, c)[0]).toEqual(['Torah readings (Rosh Chodesh)', 'Rosh Chodesh']);
      const { reading, item } = selected(r, c);
      expect(detailsText(reading, item).split('\n')).toEqual([
        'Rosh Chodesh', 'Torah', '---------------------',
        'Kohen: NUM28:1-28:3', 'Levi: NUM28:3-28:5', 'Shlishi: NUM28:6-28:10', 'Revii: NUM28:11-28:15',
      ]);
    }
  });
});

/**
 * A parasha of a pair read on its own (UNVERIFIED rule, src/core/calendar/parsha.ts triennialVariant): the variant's
 * letters are the pair's Separate/Together state in years 1..3 of the cycle that the chosen year implies.
 */
describe('a separately read parasha of a pair takes the <N><S|T>x3 variant', () => {
  // The data has no variant for these patterns, so the row keeps the annual lines (the fallback). Israel separates
  // B'har/B'chukotai (and Mattot/Masei) in years the Diaspora joins them, which the file never provides for; an
  // all-separate Vayakhel/P'kudei cycle (SSS) is rare and also absent.
  const NO_VARIANT = [
    "diaspora P'kudei 1SSS", "diaspora P'kudei 2SSS", "diaspora P'kudei 3SSS",
    'diaspora Vayakhel 1SSS', 'diaspora Vayakhel 2SSS', 'diaspora Vayakhel 3SSS',
    "israel B'chukotai 1SSS", "israel B'chukotai 1SST", "israel B'chukotai 2SSS", "israel B'chukotai 2SST",
    "israel B'chukotai 2TSS", "israel B'chukotai 3SSS", "israel B'chukotai 3TSS",
    "israel B'har 1SSS", "israel B'har 1SST", "israel B'har 2SSS", "israel B'har 2SST", "israel B'har 2TSS",
    "israel B'har 3SSS", "israel B'har 3TSS",
    'israel Masei 1STS', 'israel Masei 3STS', 'israel Mattot 1STS', 'israel Mattot 3STS',
    "israel P'kudei 1SSS", "israel P'kudei 2SSS", "israel P'kudei 3SSS",
    'israel Vayakhel 1SSS', 'israel Vayakhel 2SSS', 'israel Vayakhel 3SSS',
  ];
  it('every separate reading in 5600-6100, both locales, each year: the data has its variant, except the known gaps', () => {
    const missing = new Set<string>();
    let checked = 0;
    for (const locale of ['israel', 'diaspora'] as const) {
      for (let y = 5600; y <= 6100; y++) {
        for (const [abs, r] of cycleYear(y, locale).readings) {
          if (r.kind !== 'parsha' || r.parshiot.length !== 1) continue;
          const reading = byName.get(r.reading)!;
          for (const n of [1, 2, 3] as const) {
            if (reading.options.some((o) => o.type === 'Torah' && o.cycle === String(n))) continue;
            const v = triennialVariant(abs, r.reading, n, locale);
            if (!v) continue;
            checked++;
            if (!reading.options.some((o) => o.type === 'Torah' && o.cycle === v)) missing.add(`${locale} ${r.reading} ${v}`);
          }
        }
      }
    }
    expect(checked).toBeGreaterThan(1000);
    expect([...missing].sort()).toEqual(NO_VARIANT);
  });

  it('Vayakhel 6-Mar-2027 (5787 leap: apart; 5786 and 5788 together; Shabbat Shekalim), year 2 is 2TST', () => {
    const range = pickerRange(absFromIso('2027-03-06'), 0);
    const r = pickerRows(range.from, range.to, 'diaspora', 'all').find((x) => x.label === 'Vayakhel' && x.dates === '6-Mar-2027')!;
    expect(r?.kind).toBe('parsha');
    expect(triennialVariant(r.abs!, 'Vayakhel', 2, 'diaspora')).toBe('2TST');
    expect(triennialVariant(r.abs!, 'Vayakhel', 1, 'diaspora')).toBe('1STT');
    expect(triennialVariant(r.abs!, 'Vayakhel', 3, 'diaspora')).toBe('3STS'); // 5785 (2025) read them apart too
    expect(triennialVariant(r.abs!, 'Emor', 1, 'diaspora')).toBeNull();
    const o = rowOptions(r, byName.get('Vayakhel')!, 'diaspora', { cycle: 2, annualMaftir: false });
    const item = o.groups[0].items[0];
    expect(o.reading.options[item.optionIdx].cycle).toBe('2TST');
    expect(detailsText(o.reading, item).split('\n')).toEqual([
      'Vayakhel: Shabbat Triennial year 2: Shabbat Shekalim', 'Torah', '---------------------',
      'Kohen: EXO37:17-37:19', 'Levi: EXO37:20-37:24', 'Shlishi: EXO37:25-37:29', 'Revii: EXO38:1-38:3',
      'Chamishi: EXO38:4-38:8', 'Shishi: EXO38:9-38:15', 'Shvii: EXO38:16-38:20', 'Maftir: EXO30:11-30:16',
    ]);
  });

  // Reference msg 50688 (shots/clf/clf-vayakhel-cyc{1,2,3,0}.png): Vayakhel alone, 6-Mar-2027, Diaspora, all three years.
  it('Vayakhel 6-Mar-2027 matches the door in years 1, 2 and 3 (1STT, 2TST, 3STS)', () => {
    const range = pickerRange(absFromIso('2027-03-06'), 0);
    const r = pickerRows(range.from, range.to, 'diaspora', 'all').find((x) => x.label === 'Vayakhel' && x.dates === '6-Mar-2027')!;
    const door: Record<number, string[]> = {
      1: ['EXO35:1-35:10', 'EXO35:11-35:20', 'EXO35:21-35:29', 'EXO35:30-36:7', 'EXO36:8-36:19', 'EXO36:20-36:38', 'EXO37:1-37:16'],
      2: ['EXO37:17-37:19', 'EXO37:20-37:24', 'EXO37:25-37:29', 'EXO38:1-38:3', 'EXO38:4-38:8', 'EXO38:9-38:15', 'EXO38:16-38:20'],
      3: ['EXO36:20-36:30', 'EXO36:31-36:38', 'EXO37:1-37:16', 'EXO37:17-37:24', 'EXO37:25-37:29', 'EXO38:1-38:8', 'EXO38:9-38:20'],
    };
    const names = ['Kohen', 'Levi', 'Shlishi', 'Revii', 'Chamishi', 'Shishi', 'Shvii'];
    for (const n of [1, 2, 3] as const) {
      const o = rowOptions(r, byName.get('Vayakhel')!, 'diaspora', { cycle: n, annualMaftir: false });
      const item = o.groups[0].items[0];
      expect(detailsText(o.reading, item).split('\n'), `year ${n}`).toEqual([
        `Vayakhel: Shabbat Triennial year ${n}: Shabbat Shekalim`, 'Torah', '---------------------',
        ...door[n].map((x, i) => `${names[i]}: ${x}`), 'Maftir: EXO30:11-30:16',
      ]);
    }
  });
});
