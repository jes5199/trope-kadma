import { DEFAULT_SELECTION, decodeSelection, encodeSelection, selectionFromHash, type Selection } from '../../src/ui/selection';

describe('selection hash', () => {
  const cases: Selection[] = [
    DEFAULT_SELECTION,
    { reading: "B'reisheet", optionIdx: 3, partKey: 'SHVII' },
    { reading: 'Demo - Megillat Esther', optionIdx: 0, partKey: 'R1' },
    { reading: "Rosh Hashanah / Day 1 (Ma'ariv) #2", optionIdx: 12, partKey: 'MAFTIR' },
  ];
  it.each(cases)('round-trips %j', (s) => {
    const h = encodeSelection(s);
    expect(h.startsWith('#')).toBe(true);
    expect(h.split('/')).toHaveLength(3);
    expect(decodeSelection(h)).toEqual(s);
  });
  it('uses the canonical readable form', () => {
    expect(encodeSelection(DEFAULT_SELECTION)).toBe("#B'reisheet/0/KOHEN");
    expect(encodeSelection({ reading: 'Demo - Haftarah', optionIdx: 0, partKey: 'R1' })).toBe('#Demo%20-%20Haftarah/0/R1');
  });
  it('accepts a hash without the leading #', () => {
    expect(decodeSelection("B'reisheet/0/KOHEN")).toEqual(DEFAULT_SELECTION);
  });
  it.each(['', '#', '#a/b', '#x/-1/KOHEN', '#x/1.5/KOHEN', '#x/0/', '#/0/KOHEN', '#a/0/K/extra', '#%E0%A4/0/K'])('rejects %j', (h) => {
    expect(decodeSelection(h)).toBeNull();
  });
});

describe('selectionFromHash', () => {
  it.each(['', '#'])('%j gives the default with no notice', (h) => {
    expect(selectionFromHash(h)).toEqual({ sel: DEFAULT_SELECTION });
  });
  it('decodes a valid hash', () => {
    expect(selectionFromHash("#Noach/4/KOHEN")).toEqual({ sel: { reading: 'Noach', optionIdx: 4, partKey: 'KOHEN' } });
  });
  it.each(['#%', '#%E0%A4/0/K', '#a/b', '#%zz', '#\ud800'])('malformed %j does not throw and yields default plus notice', (h) => {
    const r = selectionFromHash(h);
    expect(r.sel).toEqual(DEFAULT_SELECTION);
    expect(r.bad).toMatch(/^Ignored unreadable address ".*"\.$/);
    expect(r.bad).toContain(h);
  });
});
