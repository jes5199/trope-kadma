// Bead tt-j9w: the cycle dropdown and "Use annual maftir" on a small made-up sedrot file, for the rules the two
// reference gates (tests/corpus/m7-triennial.test.ts) do not reach: the address form, a parasha without triennial
// options, a year without STDMAFTIR, and a date-specific Maftir beating the box.
import { parseSedrot, tabParts } from '../../src/core/catalog/sedrot';
import { absFromIso } from '../../src/core/calendar/hebrew';
import { detailsText, openTarget, rowOptions, type CycleChoice, type PickerRow } from '../../src/core/calendar/picker';
import { decodeSelection, encodeSelection, selectionFromHash } from '../../src/ui/selection';
import { resolveSelection } from '../../src/ui/store';

const XML = `<SEDROT>
<READING NAME="Alef">
  <OPTION TYPE="Torah" CYCLE="0" NAME="Shabbat" KOHEN="GEN1:1-1:9" LEVI="GEN1:10-1:20"/>
  <OPTION TYPE="Maftir" CYCLE="0" NAME="Standard" MAFTIR="GEN1:18-1:20"/>
  <OPTION TYPE="Torah" CYCLE="1" NAME="Shabbat Triennial year 1" KOHEN="GEN1:1-1:3" LEVI="GEN1:4-1:6"/>
  <OPTION TYPE="Maftir" CYCLE="1" NAME="Shabbat Triennial year 1" MAFTIR="GEN1:5-1:6" STDMAFTIR="GEN1:19-1:20"/>
  <OPTION TYPE="Torah" CYCLE="3" NAME="Shabbat Triennial year 3" KOHEN="GEN1:14-1:16" LEVI="GEN1:17-1:20"/>
  <OPTION TYPE="Maftir" CYCLE="3" NAME="Shabbat Triennial year 3" MAFTIR="GEN1:18-1:20"/>
  <OPTION TYPE="Torah" CYCLE="4" NAME="Weekday" KOHEN="GEN1:1-1:2"/>
  <OPTION TYPE="Maftir" SPECIAL="Shabbat Shekalim" NAME="Shabbat Shekalim" MAFTIR="EXO30:11-30:16"/>
</READING>
<READING NAME="Bet">
  <OPTION TYPE="Torah" CYCLE="0" NAME="Shabbat" KOHEN="GEN2:1-2:3"/>
  <OPTION TYPE="Maftir" CYCLE="0" NAME="Standard" MAFTIR="GEN2:2-2:3"/>
</READING>
</SEDROT>`;
const sedrot = parseSedrot(XML);
const [alef, bet] = sedrot;
const rowOf = (reading: string, specials: string[] = []): PickerRow => ({
  key: reading, kind: 'parsha', label: reading, dates: '', red: false, section: '', reading, abs: absFromIso('2026-11-28'),
  entry: { specials } as unknown as PickerRow['entry'],
});
const first = (reading = alef, cyc: CycleChoice, specials: string[] = []) =>
  rowOptions(rowOf(reading.name, specials), reading, 'diaspora', cyc).groups[0].items[0];
const maftirLine = (reading = alef, cyc: CycleChoice, specials: string[] = []) =>
  detailsText(reading, first(reading, cyc, specials)).split('\n').at(-1);

describe('the address carries "Use annual maftir" as a fourth component, `annual`', () => {
  it('round-trips, and a date-specific Maftir index still reads as before', () => {
    const s = { reading: 'Alef', optionIdx: 2, partKey: 'LEVI', annualMaftir: true as const };
    expect(encodeSelection(s)).toBe('#Alef/2/LEVI/annual');
    expect(decodeSelection('#Alef/2/LEVI/annual')).toEqual(s);
    expect(decodeSelection('#Alef/2/LEVI/7')).toEqual({ reading: 'Alef', optionIdx: 2, partKey: 'LEVI', maftirIdx: 7 });
  });
  it('anything else in the fourth place is unreadable', () => {
    expect(decodeSelection('#Alef/2/LEVI/Annual')).toBeNull();
    expect(decodeSelection('#Alef/x/LEVI/annual')).toBeNull();
    expect(selectionFromHash('#Alef/2/LEVI/annualx').bad).toBeDefined();
  });
});

describe('the option list and Details', () => {
  it('a year renames the Shabbat line; the box swaps in that year\'s STDMAFTIR', () => {
    expect(first(alef, { cycle: 1, annualMaftir: false }).label).toBe('Shabbat Triennial year 1');
    expect(maftirLine(alef, { cycle: 1, annualMaftir: false })).toBe('Maftir: GEN1:5-1:6');
    expect(maftirLine(alef, { cycle: 1, annualMaftir: true })).toBe('Maftir: GEN1:19-1:20');
  });
  it('a year without STDMAFTIR, and Annual, ignore the box', () => {
    expect(maftirLine(alef, { cycle: 3, annualMaftir: true })).toBe('Maftir: GEN1:18-1:20');
    expect(maftirLine(alef, { cycle: 0, annualMaftir: true })).toBe('Maftir: GEN1:18-1:20');
    expect(first(alef, { cycle: 3, annualMaftir: true }).annualMaftir).toBeUndefined();
  });
  it('a date-specific Maftir wins over the year and the box', () => {
    const it1 = first(alef, { cycle: 1, annualMaftir: true }, ['Shabbat Shekalim']);
    expect(it1.label).toBe('Shabbat Triennial year 1: Shabbat Shekalim');
    expect(it1.annualMaftir).toBeUndefined();
    expect(maftirLine(alef, { cycle: 1, annualMaftir: true }, ['Shabbat Shekalim'])).toBe('Maftir: EXO30:11-30:16');
    expect(openTarget(alef, it1)).toEqual({ reading: 'Alef', optionIdx: 2, partKey: 'KOHEN', maftirIdx: 7 });
  });
  it('UNVERIFIED: a parasha with no options for the year keeps its annual line (year 2 here; Bet in every year)', () => {
    expect(first(alef, { cycle: 2, annualMaftir: true }).label).toBe('Shabbat');
    expect(first(bet, { cycle: 1, annualMaftir: true }).label).toBe('Shabbat');
    expect(maftirLine(bet, { cycle: 1, annualMaftir: true })).toBe('Maftir: GEN2:2-2:3');
  });
});

describe('opening', () => {
  it('a triennial option with the box opens with the annual Maftir tab, the catalog option unchanged', () => {
    const sel = openTarget(alef, first(alef, { cycle: 1, annualMaftir: true }))!;
    expect(sel).toEqual({ reading: 'Alef', optionIdx: 2, partKey: 'KOHEN', annualMaftir: true });
    const r = resolveSelection(sedrot, { ...sel, partKey: 'MAFTIR' });
    if (!r.ok) throw new Error(r.message);
    expect(tabParts(r.option).map((p) => `${p.key} ${p.raw}`)).toEqual(['KOHEN GEN1:1-1:3', 'LEVI GEN1:4-1:6', 'MAFTIR GEN1:19-1:20']);
    expect(r.part.raw).toBe('GEN1:19-1:20');
    expect(tabParts(alef.options[2]).at(-1)!.raw).toBe('GEN1:5-1:6');
  });
  it('`annual` on an option without an annual Maftir is refused with a message', () => {
    const r = resolveSelection(sedrot, { reading: 'Alef', optionIdx: 4, partKey: 'KOHEN', annualMaftir: true });
    expect(r).toEqual({ ok: false, message: '"Alef: Shabbat Triennial year 3" has no annual Maftir.' });
    expect(resolveSelection(sedrot, { reading: 'Bet', optionIdx: 0, partKey: 'KOHEN', annualMaftir: true }).ok).toBe(false);
  });
});
