/**
 * Bead tt-j9w: the Select reading cycle dropdown and "Use annual maftir (end of annual reading)", gated on the reference's
 * captures (reference msg 50635, shots/t80b/): Vayishlach 28-Nov-2026 and Vayeishev 5-Dec-2026 (Shabbat Chanukah Day 1),
 * Diaspora, each in the four cycles with the box unticked and ticked. Every gate checks the option list, the Details
 * text, and the tabs that Open gives (through the address and resolveSelection, the path the reader opens).
 */
import { parseSedrot, tabParts, type SedrotReading } from '../../src/core/catalog/sedrot';
import { absFromIso } from '../../src/core/calendar/hebrew';
import {
  CYCLE_LABELS, detailsText, openTarget, pickerRange, pickerRows, rowOptions, type Cycle, type PickerRow,
} from '../../src/core/calendar/picker';
import { decodeSelection, encodeSelection } from '../../src/ui/selection';
import { resolveSelection } from '../../src/ui/store';
import { readData } from '../helpers/data';

const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const byName = new Map<string, SedrotReading>(sedrot.map((r) => [r.name, r]));
const { from, to } = pickerRange(absFromIso('2026-12-04'), 0);
const rows = pickerRows(from, to, 'diaspora', 'all');
const row = (label: string, dates: string): PickerRow => {
  const r = rows.find((x) => x.label === label && x.dates === dates);
  if (!r) throw new Error(`no row ${label} ${dates}`);
  return r;
};

const ALIYOT = ['Kohen', 'Levi', 'Shlishi', 'Revii', 'Chamishi', 'Shishi', 'Shvii', 'Maftir'];
type Gate = { label: string; dates: string; option: (c: Cycle) => string; ranges: Record<Cycle, string[]>; annualMaftir: Record<Cycle, string> };

/** The reference's rows, verbatim ranges ("GEN32:4-32:13"); the last range is the Maftir. */
const GATES: Gate[] = [
  {
    label: 'Vayishlach', dates: '28-Nov-2026',
    option: (c) => (c ? `Shabbat Triennial year ${c}` : 'Shabbat'),
    ranges: {
      0: ['GEN32:4-32:13', 'GEN32:14-32:30', 'GEN32:31-33:5', 'GEN33:6-33:20', 'GEN33:21-35:11', 'GEN35:12-36:19', 'GEN36:20-36:43', 'GEN36:40-36:43'],
      1: ['GEN32:4-32:6', 'GEN32:7-32:9', 'GEN32:10-32:13', 'GEN32:14-32:22', 'GEN32:23-32:30', 'GEN32:31-33:5', 'GEN33:6-33:20', 'GEN33:18-33:20'],
      2: ['GEN34:1-34:4', 'GEN34:5-34:12', 'GEN34:13-34:17', 'GEN34:18-34:23', 'GEN34:24-34:31', 'GEN35:1-35:11', 'GEN35:12-35:15', 'GEN35:12-35:15'],
      3: ['GEN35:16-35:26', 'GEN35:27-35:29', 'GEN36:1-36:8', 'GEN36:9-36:19', 'GEN36:20-36:30', 'GEN36:31-36:39', 'GEN36:40-36:43', 'GEN36:40-36:43'],
    },
    // The box: years 1 and 2 take the annual Maftir; year 3 and Annual are unchanged.
    annualMaftir: { 0: 'GEN36:40-36:43', 1: 'GEN36:40-36:43', 2: 'GEN36:40-36:43', 3: 'GEN36:40-36:43' },
  },
  {
    label: 'Vayeishev', dates: '5-Dec-2026',
    option: (c) => (c ? `Shabbat Triennial year ${c}: Chanukah Day 1` : 'Shabbat: Chanukah Day 1'),
    ranges: {
      0: ['GEN37:1-37:11', 'GEN37:12-37:22', 'GEN37:23-37:36', 'GEN38:1-38:30', 'GEN39:1-39:6', 'GEN39:7-39:23', 'GEN40:1-40:23', 'NUM7:1-7:17'],
      1: ['GEN37:1-37:3', 'GEN37:4-37:7', 'GEN37:8-37:11', 'GEN37:12-37:17', 'GEN37:18-37:22', 'GEN37:23-37:28', 'GEN37:29-37:36', 'NUM7:1-7:17'],
      2: ['GEN38:1-38:5', 'GEN38:6-38:11', 'GEN38:12-38:14', 'GEN38:15-38:19', 'GEN38:20-38:23', 'GEN38:24-38:26', 'GEN38:27-38:30', 'NUM7:1-7:17'],
      3: ['GEN39:1-39:6', 'GEN39:7-39:10', 'GEN39:11-39:18', 'GEN39:19-39:23', 'GEN40:1-40:8', 'GEN40:9-40:15', 'GEN40:16-40:23', 'NUM7:1-7:17'],
    },
    // The Chanukah Maftir wins in every cycle; the box changes nothing.
    annualMaftir: { 0: 'NUM7:1-7:17', 1: 'NUM7:1-7:17', 2: 'NUM7:1-7:17', 3: 'NUM7:1-7:17' },
  },
];

const CYCLES: Cycle[] = [0, 1, 2, 3];
const want = (g: Gate, c: Cycle, box: boolean) => {
  const r = g.ranges[c].slice();
  if (box) r[7] = g.annualMaftir[c];
  return r;
};

it('the dropdown lists the four cycles in the original\'s order, Annual first (the default)', () => {
  expect(CYCLE_LABELS.map(([, l]) => l)).toEqual([
    'Annual (Complete) reading', 'Triennial reading - year 1', 'Triennial reading - year 2', 'Triennial reading - year 3',
  ]);
});

describe.each(GATES)('$label $dates', (g) => {
  const r = row(g.label, g.dates);
  const reading = byName.get(r.reading)!;
  const annualList = rowOptions(r, reading, 'diaspora').groups.map((x) => x.items.map((i) => i.label));

  it('positive control: the row is a parasha row with a non-empty option list', () => {
    expect(r.kind).toBe('parsha');
    expect(annualList[0].length).toBeGreaterThan(1);
  });

  describe.each(CYCLES.flatMap((c) => [false, true].map((box) => ({ c, box }))))('cycle $c, annual maftir $box', ({ c, box }) => {
    const o = rowOptions(r, reading, 'diaspora', { cycle: c, annualMaftir: box });
    const [pg, pi] = o.preselected;
    const item = o.groups[pg].items[pi];

    it('only the Shabbat line is renamed, and it stays preselected', () => {
      const list = o.groups.map((x) => x.items.map((i) => i.label));
      const expected = annualList.map((x) => x.slice());
      expected[0][0] = g.option(c);
      expect(list).toEqual(expected);
      expect(item.label).toBe(g.option(c));
    });

    it('Details: the header, the type and that year\'s third', () => {
      const lines = detailsText(reading, item).split('\n');
      expect(lines.slice(0, 2)).toEqual([`${g.label}: ${g.option(c)}`, 'Torah']);
      expect(lines.slice(3)).toEqual(want(g, c, box).map((x, i) => `${ALIYOT[i]}: ${x}`));
    });

    it('Open: the address round-trips and the tabs are the same ranges', () => {
      const sel = openTarget(reading, item)!;
      const back = decodeSelection(encodeSelection(sel));
      expect(back).toEqual(sel);
      const res = resolveSelection(sedrot, back!);
      if (!res.ok) throw new Error(res.message);
      expect(tabParts(res.option).map((p) => p.raw)).toEqual(want(g, c, box));
      expect(res.option.type).toBe('Torah');
      expect(reading.options[sel.optionIdx].cycle).toBe(String(c));
    });
  });
});
