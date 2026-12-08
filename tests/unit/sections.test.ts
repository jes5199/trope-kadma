// tt-nhw: the "Manage sections" dialog's state (src/ui/sections.ts) against the original's observed dialog
// (docs/OBSERVED.md batch 4, shots/m4/m4-manage-sections-dialog.png).
import { parseSedrot } from '../../src/core/catalog/sedrot';
import { checkAll, clearAll, copyText, firstSection, initialChecks, sectionRows, toggle, treeHeading } from '../../src/ui/sections';

const XML = `<SEDROT><READING NAME="B'reisheet">
<OPTION TYPE="Torah" CYCLE="0" WRAPPED="TRUE" NAME="Shabbat" KOHEN="GEN1:1-2:3" LEVI="GEN2:4-2:19" SHLISHI="GEN2:20-3:21" REVII="GEN3:22-4:18" CHAMISHI="GEN4:19-4:22" SHISHI="GEN4:23-5:24" SHVII="GEN5:25-6:8"/>
<OPTION TYPE="Maftir" CYCLE="0" WRAPPED="TRUE" NAME="Standard" MAFTIR="GEN6:5-6:8"/>
<OPTION TYPE="Haftarah" WRAPPED="False" NAME="Most Ashkenazim" R1="ISA42:5-43:10"/>
</READING><READING NAME="Megillat Esther">
<OPTION TYPE="Esther" WRAPPED="TRUE" NAME="Purim" R1="EST1:1-3:15"/>
</READING></SEDROT>`;
const cat = parseSedrot(XML);
const shabbat = cat[0].options[0];

describe('Manage sections rows', () => {
  it("B'reisheet / Shabbat: exactly the original's tree", () => {
    expect(treeHeading("B'reisheet", shabbat.name)).toBe("B'reisheet: Shabbat:");
    expect(sectionRows(shabbat).map((r) => r.label)).toEqual([
      'Kohen: GEN1:1-2:3', 'Levi: GEN2:4-2:19', 'Shlishi: GEN2:20-3:21', 'Revii: GEN3:22-4:18',
      'Chamishi: GEN4:19-4:22', 'Shishi: GEN4:23-5:24', 'Shvii: GEN5:25-6:8', 'Maftir: GEN6:5-6:8',
    ]);
    expect(sectionRows(shabbat).map((r) => r.key)).toEqual(['KOHEN', 'LEVI', 'SHLISHI', 'REVII', 'CHAMISHI', 'SHISHI', 'SHVII', 'MAFTIR']);
  });
  it('a haftarah section keeps its attribute name (R1) and raw range', () => {
    expect(sectionRows(cat[0].options[2]).map((r) => r.label)).toEqual(['R1: ISA42:5-43:10']);
  });
  it('chapter tabs (Esther) list one row per tab, keyed like the tabs (UNVERIFIED labels)', () => {
    const rows = sectionRows(cat[1].options[0]);
    expect(rows.map((r) => r.key)).toEqual(['R1', 'R1.2', 'R1.3']);
    expect(rows.map((r) => r.label)).toEqual(['Ch. 1: EST1:1-1:22', 'Ch. 2: EST2:1-2:23', 'Ch. 3: EST3:1-3:15']);
  });
  it('a reading with an unnamed option heads the tree with the reading alone', () => {
    expect(treeHeading('Demo', '')).toBe('Demo:');
  });
});

describe('Manage sections state', () => {
  const rows = sectionRows(shabbat);
  it('starts from App ticks, absent = ticked', () => {
    const c = initialChecks(rows, { LEVI: false });
    expect(Object.keys(c)).toEqual(rows.map((r) => r.key));
    expect(Object.entries(c).filter(([, v]) => !v).map(([k]) => k)).toEqual(['LEVI']);
  });
  it('toggle, check all, clear all, without touching the input', () => {
    const c0 = initialChecks(rows, {});
    const c1 = toggle(c0, 'SHVII');
    expect(c1.SHVII).toBe(false);
    expect(c0.SHVII).toBe(true);
    expect(toggle(c1, 'SHVII').SHVII).toBe(true);
    expect(Object.values(clearAll(c1)).every((v) => !v)).toBe(true);
    expect(Object.values(checkAll(clearAll(c1))).every((v) => v)).toBe(true);
    expect(Object.keys(clearAll(c1))).toEqual(rows.map((r) => r.key));
  });
  it('Cancel discards: the working copy never aliases the App ticks', () => {
    const app = { LEVI: false };
    const c = clearAll(initialChecks(rows, app));
    expect(app).toEqual({ LEVI: false });
    expect(c.KOHEN).toBe(false);
  });
  it('OK goes back to the first section', () => {
    expect(firstSection(rows)).toBe('KOHEN');
    expect(firstSection([])).toBeNull();
  });
  it('Ctrl-C copies the list as text', () => {
    const t = copyText("B'reisheet: Shabbat:", rows.slice(0, 3), { KOHEN: true, LEVI: false, SHLISHI: true });
    expect(t).toBe("B'reisheet: Shabbat:\n  [x] Kohen: GEN1:1-2:3\n  [ ] Levi: GEN2:4-2:19\n  [x] Shlishi: GEN2:20-3:21\n");
  });
});
