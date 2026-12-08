// Bead tt-nhr: a parasha row whose preselected Torah line carries a date-specific Maftir (Shabbat Shekalim, Chanukah
// Day n, Shabbat Rosh Chodesh) opens with that Maftir, as the picker's Details shows it (docs/OBSERVED.md batch M7,
// shots/m7/r5-diaspora-rows/pg02-r06.png: Mishpatim 14-Feb-2026, "Maftir: EXO30:11-30:16"). The Selection carries the
// Maftir option's index (`maftirIdx`), it round-trips through the address, and old addresses still open.
import { parseSedrot, tabParts, type SedrotReading } from '../../src/core/catalog/sedrot';
import { absFromIso } from '../../src/core/calendar/hebrew';
import { openTarget, pickerRange, pickerRows, rowOptions, type PickerRow } from '../../src/core/calendar/picker';
import { decodeSelection, encodeSelection, hashRewrite, selectionFromHash, type Selection } from '../../src/ui/selection';
import { canonicalSelection, partRows, resolveSelection, ticksKey } from '../../src/ui/store';
import { parseReadings } from '../../src/core/readings';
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
/** What Open does on a row's preselected line. */
const openPreselected = (r: PickerRow) => {
  const o = rowOptions(r, byName.get(r.reading)!, 'diaspora');
  const [g, i] = o.preselected;
  return { item: o.groups[g].items[i], sel: openTarget(o.reading, o.groups[g].items[i]) };
};
const tabs = (s: Selection) => {
  const r = resolveSelection(sedrot, s);
  if (!r.ok) throw new Error(r.message);
  return tabParts(r.option).map((p) => `${p.label} ${p.raw}`);
};
const MISHPATIM_ALIYOT = ['Rishon EXO21:1-21:19', 'Sheini EXO21:20-22:3', 'Shlishi EXO22:4-22:26', "R'vi'i EXO22:27-23:5",
  'Chamishi EXO23:6-23:19', 'Shishi EXO23:20-23:25', "Sh'vi'i EXO23:26-24:18"];

describe('the catalog behind these tests (positive controls)', () => {
  it('Mishpatim: option 0 is the plain Shabbat Torah option, 2 the Standard Maftir, 15 the Shekalim Maftir', () => {
    const m = byName.get('Mishpatim')!.options;
    expect([m[0].type, m[0].name, m[0].cycle]).toEqual(['Torah', 'Shabbat', '0']);
    expect([m[2].type, m[2].name]).toEqual(['Maftir', 'Standard']);
    expect([m[15].type, m[15].name, m[15].parts[0].raw]).toEqual(['Maftir', 'Shabbat Shekalim', 'EXO30:11-30:16']);
    expect(rows.length).toBeGreaterThan(100);
  });
});

describe('Selection with a special Maftir: the address', () => {
  const s: Selection = { reading: 'Mishpatim', optionIdx: 0, partKey: 'KOHEN', maftirIdx: 15 };
  it('round-trips with a fourth component', () => {
    expect(encodeSelection(s)).toBe('#Mishpatim/0/KOHEN/15');
    expect(decodeSelection(encodeSelection(s))).toEqual(s);
    expect(selectionFromHash('#Mishpatim/0/MAFTIR/15')).toEqual({ sel: { ...s, partKey: 'MAFTIR' } });
  });
  it('an old three-part address has no maftirIdx at all (not even undefined)', () => {
    const d = decodeSelection('#Mishpatim/0/KOHEN')!;
    expect(d).toEqual({ reading: 'Mishpatim', optionIdx: 0, partKey: 'KOHEN' });
    expect('maftirIdx' in d).toBe(false);
    expect(encodeSelection(d)).toBe('#Mishpatim/0/KOHEN');
  });
  it.each(['#Mishpatim/0/KOHEN/x', '#Mishpatim/0/KOHEN/-1', '#Mishpatim/0/KOHEN/', '#Mishpatim/0/KOHEN/15/1',
    '#Mishpatim/0/KOHEN/1e3', '#Mishpatim/0/KOHEN/99999999999999999999', '#Mishpatim/99999999999999999999/KOHEN'])('rejects %j', (h) => {
    expect(decodeSelection(h)).toBeNull();
  });
  it.each([
    ['#Mishpatim/0/KOHEN/015', '#Mishpatim/0/KOHEN/15'],
    ['#Mishpatim/00/KOHEN', '#Mishpatim/0/KOHEN'],
    ['#Mishpatim/007/MAFTIR/0015', '#Mishpatim/7/MAFTIR/15'],
  ])('leading zeros: %j is rewritten to %j', (h, want) => {
    expect(hashRewrite(h)).toBe(want);
    expect(hashRewrite(want)).toBeNull(); // canonical: left alone
  });
  it('an unreadable hash is not rewritten (it keeps its notice)', () => {
    expect(hashRewrite('#a/b')).toBeNull();
  });
});

describe('picker → Open → the reading pane (Mishpatim 14-Feb-2026, pg02-r06)', () => {
  const { item, sel } = openPreselected(row('Mishpatim', '14-Feb-2026'));
  it('the preselected line is "Shabbat Shekalim" and Open carries its Maftir', () => {
    expect(item.label).toBe('Shabbat Shekalim');
    expect(sel).toEqual({ reading: 'Mishpatim', optionIdx: 0, partKey: 'KOHEN', maftirIdx: 15 });
  });
  it('through the address and canonicalSelection unchanged (the same object)', () => {
    const back = decodeSelection(encodeSelection(sel!))!;
    expect(back).toEqual(sel);
    expect(canonicalSelection(sedrot, back)).toBe(back);
  });
  it('the tabs: the seven aliyot, then the Shekalim Maftir (as Details shows)', () => {
    expect(tabs(sel!)).toEqual([...MISHPATIM_ALIYOT, 'Maftir EXO30:11-30:16']);
  });
  it('the title names the line, and the Maftir tab resolves to Exodus 30:11-16', () => {
    const r = resolveSelection(sedrot, { ...sel!, partKey: 'MAFTIR' });
    expect(r.ok && r.option.name).toBe('Shabbat Shekalim');
    expect(r.ok && r.optionIdx).toBe(0);
    expect(r.ok && r.part.raw).toBe('EXO30:11-30:16');
    const got = r.ok ? partRows(r.part, parseReadings(readData('readings.jsonl'))) : { error: 'unresolved' };
    expect('rows' in got && got.rows.map((x) => `${x.chapter}:${x.verse}`)).toEqual(['30:11', '30:12', '30:13', '30:14', '30:15', '30:16']);
  });
  it('the catalog option itself is not changed', () => {
    expect(tabs({ reading: 'Mishpatim', optionIdx: 0, partKey: 'KOHEN' })).toEqual([...MISHPATIM_ALIYOT, 'Maftir EXO24:16-24:18']);
  });
  it('a Shekalim haftarah line opens that haftarah, with no Maftir override', () => {
    const o = rowOptions(row('Mishpatim', '14-Feb-2026'), byName.get('Mishpatim')!, 'diaspora');
    const h = o.groups[1].items[0];
    expect(h.label).toBe('Haftarah: Shabbat Shekalim: Most Ashkenazim');
    const s = openTarget(o.reading, h)!;
    expect(s).toEqual({ reading: 'Mishpatim', optionIdx: 18, partKey: 'R1' });
    expect(tabs(s)).toEqual(['Section 1 2KI12:1-12:17']);
  });
});

describe('the other specials', () => {
  it('Mikeitz 20-Dec-2025: the three-Torah option with Shvii Rosh Chodesh and Maftir Chanukah Day 6 (pg01-r07)', () => {
    const { item, sel } = openPreselected(row('Mikeitz', '20-Dec-2025'));
    expect(item.label).toBe("Shabbat Mikeitz+Rosh Chodesh (Shvi'i:Rosh Chodesh) Day 6");
    expect(sel?.maftirIdx).toBe(18);
    expect(tabs(sel!).slice(-2)).toEqual(["Sh'vi'i NUM28:9-28:15", 'Maftir NUM7:42-7:47']);
  });
  it('a Shabbat of Chanukah: Maftir from Numbers 7', () => {
    const r = rows.find((x) => x.kind === 'parsha' && /^Shabbat: Chanukah Day \d$/.test(openPreselected(x).item.label));
    expect(r).toBeDefined();
    const { sel } = openPreselected(r!);
    expect(tabs(sel!).at(-1)).toMatch(/^Maftir NUM7:/);
  });
  it('Shabbat Rosh Chodesh: Maftir Numbers 28:9-15', () => {
    const r = rows.find((x) => x.kind === 'parsha' && openPreselected(x).item.label === 'Shabbat Rosh Chodesh');
    expect(r).toBeDefined();
    const { sel } = openPreselected(r!);
    expect(sel?.maftirIdx).toBeDefined();
    expect(tabs(sel!).at(-1)).toBe('Maftir NUM28:9-28:15');
  });
  it("a plain week (Va'eira 17-Jan-2026) opens with no override", () => {
    const { sel } = openPreselected(row("Va'eira", '17-Jan-2026'));
    expect(sel && 'maftirIdx' in sel).toBe(false);
  });
});

describe('ticks (our choice, docs/OBSERVED.md)', () => {
  it('the plain option and the same option with a special Maftir share one tick map, with the same tab keys', () => {
    const plain = resolveSelection(sedrot, { reading: 'Mishpatim', optionIdx: 0, partKey: 'KOHEN' });
    const special = resolveSelection(sedrot, { reading: 'Mishpatim', optionIdx: 0, partKey: 'KOHEN', maftirIdx: 15 });
    if (!plain.ok || !special.ok) throw new Error('unresolved');
    expect(ticksKey(special)).toBe(ticksKey(plain));
    expect(ticksKey(plain)).toBe('Mishpatim/0');
    expect(tabParts(special.option).map((p) => p.key)).toEqual(tabParts(plain.option).map((p) => p.key));
    // another option keeps its own
    const three = resolveSelection(sedrot, { reading: 'Mishpatim', optionIdx: 1, partKey: 'KOHEN' });
    expect(three.ok && ticksKey(three)).toBe('Mishpatim/1');
  });
});

describe('old selections still open (migration)', () => {
  it('an old address naming the Shekalim Maftir option alone → Shabbat with that Maftir, on the Maftir tab', () => {
    expect(canonicalSelection(sedrot, { reading: 'Mishpatim', optionIdx: 15, partKey: 'MAFTIR' }))
      .toEqual({ reading: 'Mishpatim', optionIdx: 0, partKey: 'MAFTIR', maftirIdx: 15 });
  });
  it('an old address naming the Standard (cycle) Maftir keeps the old mapping, no override', () => {
    expect(canonicalSelection(sedrot, { reading: 'Mishpatim', optionIdx: 2, partKey: 'MAFTIR' }))
      .toEqual({ reading: 'Mishpatim', optionIdx: 0, partKey: 'MAFTIR' });
  });
  it('an old plain address is unchanged and opens with the Standard Maftir', () => {
    const s = { reading: 'Mishpatim', optionIdx: 0, partKey: 'MAFTIR' };
    expect(canonicalSelection(sedrot, s)).toBe(s);
    expect(tabs(s).at(-1)).toBe('Maftir EXO24:16-24:18');
  });
  it.each([
    [14, /no date-specific Maftir 14/], // the plain haftarah
    [2, /no date-specific Maftir 2/], // a cycle Maftir, not date-specific
    [99, /no date-specific Maftir 99/],
  ])('maftirIdx %i is refused with a message', (m, msg) => {
    const r = resolveSelection(sedrot, { reading: 'Mishpatim', optionIdx: 0, partKey: 'KOHEN', maftirIdx: m });
    expect(r.ok ? 'ok' : r.message).toMatch(msg);
  });
  it('a Maftir override on a haftarah option is refused', () => {
    const r = resolveSelection(sedrot, { reading: 'Mishpatim', optionIdx: 14, partKey: 'R1', maftirIdx: 15 });
    expect(r.ok ? 'ok' : r.message).toMatch(/does not take a Maftir/);
  });
});
