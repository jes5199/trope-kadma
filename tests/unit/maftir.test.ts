// Maftir tab (docs/OBSERVED.md batch 1): a Torah option's tabs are its aliyot + the Maftir of the TYPE="Maftir"
// option with the same CYCLE. Fixture: B'reisheet's OPTIONs exactly as in sedrot.xml.
import { parseSedrot, tabParts } from '../../src/core/catalog/sedrot';
import { canonicalSelection, resolveSelection } from '../../src/ui/store';

const XML = `<SEDROT><READING NAME="B'reisheet">
<OPTION TYPE="Torah" CYCLE="0" WRAPPED="TRUE" NAME="Shabbat" KOHEN="GEN1:1-2:3" LEVI="GEN2:4-2:19" SHLISHI="GEN2:20-3:21" REVII="GEN3:22-4:18" CHAMISHI="GEN4:19-4:22" SHISHI="GEN4:23-5:24" SHVII="GEN5:25-6:8"/>
<OPTION TYPE="Torah" CYCLE="0" WRAPPED="TRUE" NAME="Shabbat - Shishi at v5:1" KOHEN="GEN1:1-2:3" LEVI="GEN2:4-2:19" SHLISHI="GEN2:20-3:21" REVII="GEN3:22-4:18" CHAMISHI="GEN4:19-4:26" SHISHI="GEN5:1-5:24" SHVII="GEN5:25-6:8"/>
<OPTION TYPE="Torah" CYCLE="1" WRAPPED="TRUE" NAME="Shabbat Triennial year 1" KOHEN="GEN1:1-1:5" LEVI="GEN1:6-1:8" SHLISHI="GEN1:9-1:13" REVII="GEN1:14-1:19" CHAMISHI="GEN1:20-1:23" SHISHI="GEN1:24-1:31" SHVII="GEN2:1-2:3"/>
<OPTION TYPE="Torah" CYCLE="2" WRAPPED="TRUE" NAME="Shabbat Triennial year 2" KOHEN="GEN2:4-2:9" LEVI="GEN2:10-2:19" SHLISHI="GEN2:20-2:25" REVII="GEN3:1-3:21" CHAMISHI="GEN3:22-3:24" SHISHI="GEN4:1-4:18" SHVII="GEN4:19-4:26"/>
<OPTION TYPE="Torah" CYCLE="3" WRAPPED="TRUE" NAME="Shabbat Triennial year 3" KOHEN="GEN5:1-5:5" LEVI="GEN5:6-5:8" SHLISHI="GEN5:9-5:14" REVII="GEN5:15-5:20" CHAMISHI="GEN5:21-5:24" SHISHI="GEN5:25-5:31" SHVII="GEN5:32-6:8"/>
<OPTION TYPE="Maftir" CYCLE="3" WRAPPED="TRUE" NAME="Shabbat Triennial year 3" MAFTIR="GEN6:5-6:8"/>
<OPTION TYPE="Torah" CYCLE="4" WRAPPED="TRUE" NAME="Shabbat afternoon (Noach)" KOHEN="GEN6:9-6:16" LEVI="GEN6:17-6:19" SHLISHI="GEN6:20-6:22"/>
<OPTION TYPE="Torah" CYCLE="4" WRAPPED="TRUE" NAME="Weekday" KOHEN="GEN1:1-1:5" LEVI="GEN1:6-1:8" SHLISHI="GEN1:9-1:13"/>
<OPTION TYPE="Maftir" CYCLE="0" WRAPPED="TRUE" NAME="Standard" MAFTIR="GEN6:5-6:8"/>
<OPTION TYPE="Maftir" CYCLE="1" WRAPPED="TRUE" NAME="Shabbat Triennial year 1" MAFTIR="GEN2:1-2:3"/>
<OPTION TYPE="Maftir" CYCLE="2" WRAPPED="TRUE" NAME="Shabbat Triennial year 2" MAFTIR="GEN4:23-4:26"/>
<OPTION TYPE="Haftarah" WRAPPED="False" NAME="Most Ashkenazim" R1="ISA42:5-43:10"/>
</READING></SEDROT>`;
const cat = parseSedrot(XML);
const opts = cat[0].options;
const maftirOf = (name: string) => {
  const o = opts.find((x) => x.name === name && x.type === 'Torah')!;
  const m = o.maftir?.part.range;
  return m ? `${m.from.ch}:${m.from.v}-${m.to.ch}:${m.to.v}` : null;
};

it("B'reisheet: each Torah option's Maftir as the original shows it", () => {
  expect(maftirOf('Shabbat')).toBe('6:5-6:8');
  expect(maftirOf('Shabbat - Shishi at v5:1')).toBe('6:5-6:8');
  expect(maftirOf('Shabbat Triennial year 1')).toBe('2:1-2:3');
  expect(maftirOf('Shabbat Triennial year 2')).toBe('4:23-4:26');
  expect(maftirOf('Shabbat Triennial year 3')).toBe('6:5-6:8');
  expect(maftirOf('Shabbat afternoon (Noach)')).toBeNull();
  expect(maftirOf('Weekday')).toBeNull();
});
it('tabs = the aliyot then Maftir; parts themselves are unchanged', () => {
  expect(tabParts(opts[0]).map((p) => p.label)).toEqual(['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir']);
  expect(opts[0].parts).toHaveLength(7);
  expect(opts[0].maftir!.from).toBe(8); // the cycle-0 Maftir option's index
  expect(tabParts(opts[6]).map((p) => p.key)).toEqual(['KOHEN', 'LEVI', 'SHLISHI']);
  expect(opts[11].maftir).toBeNull(); // haftarah
});
it('the MAFTIR tab resolves', () => {
  const r = resolveSelection(cat, { reading: "B'reisheet", optionIdx: 2, partKey: 'MAFTIR' });
  expect(r.ok && r.part.raw).toBe('GEN2:1-2:3');
});
it('an old address naming a Maftir option → the Torah option of its cycle, MAFTIR tab', () => {
  expect(canonicalSelection(cat, { reading: "B'reisheet", optionIdx: 8, partKey: 'MAFTIR' })).toEqual({ reading: "B'reisheet", optionIdx: 0, partKey: 'MAFTIR' });
  expect(canonicalSelection(cat, { reading: "B'reisheet", optionIdx: 9, partKey: 'MAFTIR' })).toEqual({ reading: "B'reisheet", optionIdx: 2, partKey: 'MAFTIR' });
  expect(canonicalSelection(cat, { reading: "B'reisheet", optionIdx: 5, partKey: 'MAFTIR' })).toEqual({ reading: "B'reisheet", optionIdx: 4, partKey: 'MAFTIR' });
  const s = { reading: "B'reisheet", optionIdx: 1, partKey: 'LEVI' };
  expect(canonicalSelection(cat, s)).toBe(s);
  const nope = { reading: 'Nowhere', optionIdx: 8, partKey: 'MAFTIR' };
  expect(canonicalSelection(cat, nope)).toBe(nope);
});
it('several Maftir options on one cycle: the first in document order', () => {
  const c = parseSedrot(`<SEDROT><READING NAME="X">
    <OPTION TYPE="Torah" CYCLE="0" NAME="T" KOHEN="GEN1:1-1:2"/>
    <OPTION TYPE="Maftir" CYCLE="0" NAME="A" MAFTIR="GEN1:3-1:4"/>
    <OPTION TYPE="Maftir" CYCLE="0" NAME="B" MAFTIR="GEN1:5-1:6"/>
    <OPTION TYPE="Maftir" NAME="no cycle" MAFTIR="GEN1:7-1:8"/>
    <OPTION TYPE="Torah" NAME="no cycle" KOHEN="GEN1:1-1:2"/>
    <OPTION TYPE="Torah" CYCLE="0" NAME="own maftir" KOHEN="GEN1:1-1:2" MAFTIR="GEN1:9-1:10"/>
  </READING></SEDROT>`)[0].options;
  expect(c[0].maftir!.part.raw).toBe('GEN1:3-1:4');
  expect(c[4].maftir).toBeNull(); // a cycle-less Torah option never takes a cycle-less (date-specific) Maftir
  expect(c[5].maftir).toBeNull(); // it has its own MAFTIR part
});
