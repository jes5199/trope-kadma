// Megillah repeat sections folded onto the tab of the chapter they repeat (src/core/catalog/sedrot.ts foldRepeats,
// docs/OBSERVED.md batch 10), and the old addresses that named them (src/ui/store.ts canonicalSelection).
import { parseSedrot, tabParts } from '../../src/core/catalog/sedrot';
import { canonicalSelection, resolveSelection } from '../../src/ui/store';

const xml = (opts: string) => `<SEDROT><READING NAME="Megillot">${opts}</READING></SEDROT>`;
const EICHAH = '<OPTION TYPE="Eichah" WRAPPED="FALSE" NAME="Eichah/Lamentations" R1="LAM1:1-5:22" R2="LAM5:21-5:21"/>';
const tabsOf = (opt: string) => tabParts(parseSedrot(xml(opt))[0].options[0]).map((t) => `${t.key}:${t.raw}${t.again ? `+${t.again.key}` : ''}`);

describe('foldRepeats: only a section that repeats verses of the previous section folds', () => {
  it('Eichah R2=LAM5:21 (inside R1, its last chapter) rides on Ch. 5', () => {
    expect(tabsOf(EICHAH).at(-1)).toBe('R1.5:LAM1:1-5:22+R2');
  });
  it('a later section ending at the previous section\'s end folds; one reaching past it does not', () => {
    expect(tabsOf('<OPTION TYPE="Eichah" WRAPPED="FALSE" NAME="x" R1="LAM5:1-5:22" R2="LAM5:22-5:22"/>')).toEqual(['R1:LAM5:1-5:22+R2']);
    expect(tabsOf('<OPTION TYPE="Eichah" WRAPPED="FALSE" NAME="x" R1="LAM5:1-5:20" R2="LAM5:20-5:22"/>')).toEqual(['R1:LAM5:1-5:20', 'R2:LAM5:20-5:22']);
  });
  it('a section in the same chapter but before the previous section\'s start repeats nothing: it keeps its own tab', () => {
    expect(tabsOf('<OPTION TYPE="Eichah" WRAPPED="FALSE" NAME="x" R1="LAM5:10-5:22" R2="LAM5:1-5:3"/>')).toEqual(['R1:LAM5:10-5:22', 'R2:LAM5:1-5:3']);
    expect(tabsOf('<OPTION TYPE="Eichah" WRAPPED="FALSE" NAME="x" R1="LAM4:5-5:22" R2="LAM5:1-5:2"/>')).toEqual(
      ['R1:LAM4:5-5:22', 'R1.5:LAM4:5-5:22+R2']); // spans all of Ch. 5 from its first verse: 5:1-2 are repeated
  });
  it('a section in a different chapter, or a different book, keeps its own tab', () => {
    expect(tabsOf('<OPTION TYPE="Eichah" WRAPPED="FALSE" NAME="x" R1="LAM5:1-5:22" R2="LAM4:1-4:1"/>')).toEqual(['R1:LAM5:1-5:22', 'R2:LAM4:1-4:1']);
    expect(tabsOf('<OPTION TYPE="Ruth-Koheles-ShirHashirim" WRAPPED="FALSE" NAME="x" R1="RUT4:1-4:22" R2="QOH4:1-4:1"/>')).toEqual(['R1:RUT4:1-4:22', 'R2:QOH4:1-4:1']);
  });
});

describe('canonicalSelection: the old Eichah R2 address', () => {
  const cat = parseSedrot(xml(EICHAH));
  it('rewrites R2 to the Ch. 5 tab that carries it, and that resolves', () => {
    const c = canonicalSelection(cat, { reading: 'Megillot', optionIdx: 0, partKey: 'R2' });
    expect(c).toEqual({ reading: 'Megillot', optionIdx: 0, partKey: 'R1.5' });
    const r = resolveSelection(cat, c);
    expect(r.ok && r.part.again?.key).toBe('R2');
  });
  it('leaves a real tab key, and an unknown key, unchanged (the same object)', () => {
    for (const partKey of ['R1', 'R1.5', 'R9']) {
      const s = { reading: 'Megillot', optionIdx: 0, partKey };
      expect(canonicalSelection(cat, s)).toBe(s);
    }
  });
});
