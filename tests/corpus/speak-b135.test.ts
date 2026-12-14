// THE b135 GATE (reference batch 135, 2026-12-13: tt-handoff/shots/b135/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b135-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in "Ashkenazic -
// Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is Verified in Common
// Melody too. TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab ticked, toolbar Play
// from the first tab's w1 to the end, one speak call each, Diaspora.
// Every catalogue item is opened from the picker row and line *-picker.png shows (rowOptions, Details = our tabs, *-top.png =
// the tab row). On capture day 2026-12-13 (pinned, not the clock) the default range is 23-Nov.-2025..2-Jan.-2028 (items 1-3,
// 5); item 4 at +19 years (26-Nov.-2044..5-Jan.-2047) on "Triennial reading - year 2" (the row selected first, then the
// cycle), item 7 at -1 year (7-Dec.-2024..16-Jan.-2027). Item 6 as b64: Readings > Custom readings, type Torah, Rishon only
// (b135-6-dialog.png), unnamed, not saved, opened, toolbar Play from w1.
//   1  Bo 24-Jan-2026 "Shabbat afternoon (B'shalach)" (Exo 13:17-14:8 in three)                     31,427 B  marks 0..820
//   2  Chukkat+Balak 27-Jun-2026 "Haftarah" (Mic 5:6-6:8)                                           30,747 B  marks 0..799
//   3  Vayeitzei 29-Nov-2025 "Haftarah: Sephardim (HOS11:7-12:12)" (one section, Hos 11:7-12:14)    31,182 B  marks 0..801
//   4  P'kudei 10-Mar-2046 (+19 years) "Shabbat Triennial year 2" (Exo 39:22-40:38 in seven,
//      Maftir 40:34-38)                                                                              121,690 B  marks 0..3118
//   5  B'har+B'chukotai 9-May-2026 "Haftarah" (Jer 16:19-17:14)                                    32,773 B  marks 0..853
//   6  Custom Torah, Rishon = GEN1:3-1:3                                                                802 B  marks 0..16
//   7  Vayeilech 27-Sep-2025 (-1 year) "Shabbat" (Deut 31:1-30 in seven, Maftir 31:28-30)          100,008 B  marks 0..2590
// Item 4 found R-EOB-CARRY-FIRST (core/melody/units.ts): B2's END_OF_BOOK carried into the part after a book's end reaches
// that part's first unit only; the Maftir's Exo 40:34 sings its MERCHA carried and its TIPCHA plain (first differing mark
// 2902 before the rule).
// Results: docs/OBSERVED.md "reference batch 135".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType, typeLabel } from '../../src/core/melody/styles';
import { auxType } from '../../src/core/melody/auxMelody';
import { absFromIso } from '../../src/core/calendar/hebrew';
import { pickerRows, pickerRange, rangeLabel, rowOptions, openTarget, type Cycle } from '../../src/core/calendar/picker';
import type { Locale } from '../../src/core/calendar/parsha';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { customCatalog, openedName } from '../../src/core/custom/custom';
import { DEFAULT_PREFS, resolveSelection } from '../../src/ui/store';
import { playSpan, readerChant } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';
import { EOB_CARRY_FIRST } from '../../src/core/melody/units';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const CM = 'Ashkenazic - Common Melody', SPIRO = 'Ashkenazic - Spiro', BINDER = 'Ashkenazic - Binder';

/** The row `label` on `iso` in `loc`, All readings, the cycle dropdown on `cycle` (0 = Annual): its reading and groups. */
function rowOf(iso: string, label: string, cycle: Cycle = 0, loc: Locale = 'diaspora') {
  const c = absFromIso(iso);
  const row = pickerRows(c - 1200, c + 400, loc, 'all').find((x) => x.label === label && x.abs === c);
  if (!row) throw new Error(`no ${label} row on ${iso} (${loc})`);
  const reading = sedrot.find((r) => r.name === row.reading)!;
  return { reading, groups: rowOptions(row, reading, loc, { cycle, annualMaftir: false }).groups };
}
function line(iso: string, label: string, text: string, cycle: Cycle = 0, loc: Locale = 'diaspora'): SedrotOption {
  const r = rowOf(iso, label, cycle, loc), it = r.groups.flatMap((g) => g.items).find((i) => i.label === text);
  if (!it) throw new Error(`no line ${text}`);
  const s = resolveSelection(sedrot, openTarget(r.reading, it)!);
  if (!s.ok) throw new Error(s.message);
  return s.option;
}
/** The classic Custom readings form's Open, unnamed, type Torah, Rishon only (b135-6-dialog.png). */
const custom = (range: string): SedrotOption => customCatalog([openedName({ name: '', type: 'torah', slots: { KOHEN: range } })], db)[0].options[0];
const styleOf = (o: SedrotOption, name = CM): Style => chosenStyle(styles, styleType(o.type), name)!;
/** The toolbar's Play with nothing selected on the first tab, every tab ticked: the whole call. */
const play = (o: SedrotOption, style: Style = styleOf(o)) => {
  const t = auxType(o), aux = t ? chosenStyle(styles, t, style.name)! : null;
  const r = readerChant(db, o, tabParts(o)[0].key, {}, playSpan({ kind: 'play' }, null, [], 0), style, DEFAULT_PREFS, aux);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
const verseEnds = (s: string) => (s.match(/\.\]/g) ?? []).length;

const DAY = '2026-12-13';
const RANGES: Record<number, string> = { 0: '23-Nov.-2025..2-Jan.-2028', [-1]: '7-Dec.-2024..16-Jan.-2027', 19: '26-Nov.-2044..5-Jan.-2047' };
/** A picker shot: the row, its lines, and the left list's rows as far as the shot shows them (`around`, the row at `at`). */
type Row = { iso: string; label: string; cycle: Cycle; loc: Locale; offset: 0 | -1 | 19; shown: string[][]; around: string[]; at: number };
// b135-1-picker.png: Sh'mot to Ki Tissa
const BO: Row = { iso: '2026-01-24', label: 'Bo', cycle: 0, loc: 'diaspora', offset: 0,
  shown: [['Torah readings (Bo)', 'Shabbat', "Shabbat afternoon (B'shalach)", 'Weekday'], ['Haftarah readings (Bo)', 'Haftarah']],
  around: ["Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026", 'Rosh Chodesh Shevat 19-Jan-2026', 'Bo 24-Jan-2026', "B'shalach 31-Jan-2026",
    'Yitro 7-Feb-2026', 'Mishpatim 14-Feb-2026', 'Rosh Chodesh Adar 17-Feb-2026/18-Feb-2026', "T'rumah 21-Feb-2026", "T'tzaveh 28-Feb-2026",
    'Fast of Esther 2-Mar-2026', 'Purim 3-Mar-2026', 'Ki Tissa 7-Mar-2026'], at: 3 };
// b135-2-picker.png and b135-5-picker.png: B'har+B'chukotai to Pinchas (the same scroll)
const CB: Row = { iso: '2026-06-27', label: 'Chukkat+Balak', cycle: 0, loc: 'diaspora', offset: 0,
  shown: [['Torah readings (Chukkat+Balak)', 'Shabbat', 'Shabbat afternoon (Pinchas)', 'Weekday'], ['Haftarah readings (Chukkat+Balak)', 'Haftarah']],
  around: ["B'har+B'chukotai 9-May-2026", "B'midbar 16-May-2026", 'Rosh Chodesh Sivan 17-May-2026', 'Shavuot 22-May-2026/23-May-2026',
    'Nasso 30-May-2026', "B'ha'alotcha 6-Jun-2026", "Sh'lach 13-Jun-2026", 'Rosh Chodesh Tammuz 15-Jun-2026/16-Jun-2026', 'Korach 20-Jun-2026',
    'Chukkat+Balak 27-Jun-2026', 'Fast of Tammuz 2-Jul-2026', 'Pinchas 4-Jul-2026'], at: 9 };
const BB: Row = { ...CB, iso: '2026-05-09', label: "B'har+B'chukotai",
  shown: [["Torah readings (B'har+B'chukotai)", 'Shabbat', "Shabbat afternoon (B'midbar)", 'Weekday'], ["Haftarah readings (B'har+B'chukotai)", 'Haftarah']],
  at: 0 };
// b135-3-picker.png: Vayeitzei (the top of the range's Genesis rows) to B'shalach
const VAYEITZEI: Row = { iso: '2025-11-29', label: 'Vayeitzei', cycle: 0, loc: 'diaspora', offset: 0,
  shown: [['Torah readings (Vayeitzei)', 'Shabbat', 'Shabbat afternoon (Vayishlach)', 'Weekday'],
    ['Haftarah readings (Vayeitzei)', 'Haftarah: Most Ashkenazim (HOS12:13-14:10)', 'Haftarah: Some Ashkenazim (HOS12:13-14:10;JOE2:26-27)',
      'Haftarah: Sephardim (HOS11:7-12:12)', 'Haftarah: Chabad (HOS11:7-12:14)']],
  around: ['Vayeitzei 29-Nov-2025', 'Vayishlach 6-Dec-2025', 'Vayeishev 13-Dec-2025', 'Chanukah 15-Dec-2025 > 22-Dec-2025', 'Mikeitz 20-Dec-2025',
    'Vayigash 27-Dec-2025', 'Fast of Tevet 30-Dec-2025', 'Vaychi 3-Jan-2026', "Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026",
    'Rosh Chodesh Shevat 19-Jan-2026', 'Bo 24-Jan-2026', "B'shalach 31-Jan-2026"], at: 0 };
// b135-4-picker.png (+19 years, Triennial reading - year 2): Yitro 2046 to Tzav (a leap year: Adar I and Adar II)
const PKUDEI46: Row = { iso: '2046-03-10', label: "P'kudei", cycle: 2, loc: 'diaspora', offset: 19,
  shown: [["Torah readings (P'kudei)", 'Shabbat Triennial year 2', 'Shabbat afternoon (Vayikra)', 'Weekday'],
    ["Haftarah readings (P'kudei)", 'Haftarah: Ashkenazim', 'Haftarah: Sephardim']],
  around: ['Yitro 27-Jan-2046', 'Mishpatim 3-Feb-2046', 'Rosh Chodesh Adar I 6-Feb-2046/7-Feb-2046', "T'rumah 10-Feb-2046", "T'tzaveh 17-Feb-2046",
    'Ki Tissa 24-Feb-2046', 'Vayakhel 3-Mar-2046', 'Rosh Chodesh Adar II 8-Mar-2046/9-Mar-2046', "P'kudei 10-Mar-2046", 'Vayikra 17-Mar-2046',
    'Fast of Esther 21-Mar-2046', 'Purim 22-Mar-2046', 'Tzav 24-Mar-2046'], at: 8 };
// b135-7-picker.png (-1 year): Ki Teitzei to Simchat Torah, the same rows as b134-2 (the original's known Nitzavim+Vayeilech
// 13-Sep-2025 slip, m7: RH 5786 is a Tuesday, so 13-Sep-2025 is Ki Tavo, and ours lists Ki Tavo there)
const SLIP = { shot: 'Nitzavim+Vayeilech 13-Sep-2025', ours: 'Ki Tavo 13-Sep-2025' };
const VAYEILECH: Row = { iso: '2025-09-27', label: 'Vayeilech', cycle: 0, loc: 'diaspora', offset: -1,
  shown: [['Torah readings (Vayeilech)', 'Shabbat', "Shabbat afternoon - Ashkenazim (Ha'azinu)", "Shabbat afternoon - Sephardim (Ha'azinu)", 'Weekday'],
    ['Haftarah readings (Vayeilech)', 'Haftarah: Most Ashkenazim:Between Rosh Hashanah and Yom Kippur',
      'Haftarah: Sephardim, Chabad and per Etz Hayim:Between Rosh Hashanah and Yom Kippur', 'Haftarah: Ashkenazim per Hertz:Between Rosh Hashanah and Yom Kippur',
      'Haftarah: Ashkenazim Hosea14:2-10;Micah7:18-20:Between Rosh Hashanah and Yom Kippur']],
  around: ['Ki Teitzei 6-Sep-2025', SLIP.ours, 'Nitzavim 20-Sep-2025', 'Rosh Hashanah 23-Sep-2025/24-Sep-2025', 'Fast of Gedalia 25-Sep-2025',
    'Vayeilech 27-Sep-2025', 'Yom Kippur 2-Oct-2025', "Ha'azinu 4-Oct-2025", "V'zot Hab'rachah Mon,Thu+Shab from 6-Oct-2025",
    'Sukkot 7-Oct-2025 > 12-Oct-2025', 'Hoshana Rabbah 13-Oct-2025', "Sh'mini Atzeret 14-Oct-2025", 'Simchat Torah 15-Oct-2025'], at: 5 };
const ROWS = [BO, CB, VAYEITZEI, PKUDEI46, BB, VAYEILECH];

type Case = { k: string; f: string; bytes: number; last: number; ends: number; sha: string; tabs: string[]; labels: string[]; type: 'Torah' | 'Haftarah';
  /** a catalogue item: its row and line, and a line of the same row to sing instead */
  row?: Row; text?: string; neighbour?: string;
  /** a custom item: its Rishon range, and the range one verse longer */
  range?: string; longer?: string };
const THREE = ['Rishon', 'Sheini', 'Shlishi'], SEVEN = ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir'];
const CASES: Case[] = [
  { k: '1-bo-afternoon-bshalach', f: 'b135-1-bo-afternoon-bshalach-cm.txt', bytes: 31427, last: 820, ends: 14,
    sha: '38964b578127bc1c4487a26b189b1cfe55904346f8e2650b3cc1affdb3d57acf',
    tabs: ['KOHEN=EXO13:17-13:22', 'LEVI=EXO14:1-14:4', 'SHLISHI=EXO14:5-14:8'], labels: THREE, type: 'Torah',
    row: BO, text: "Shabbat afternoon (B'shalach)", neighbour: 'Weekday' },
  { k: '2-chukkat-balak-haftarah', f: 'b135-2-chukkat-balak-haftarah-cm.txt', bytes: 30747, last: 799, ends: 17,
    sha: 'ef3581e38fb138c0bb1e5010c81f29ce473ce35abc47102c5b7136d8de84dba3',
    tabs: ['R1=MIC5:6-6:8'], labels: ['Section 1'], type: 'Haftarah',
    row: CB, text: 'Haftarah', neighbour: 'Shabbat afternoon (Pinchas)' },
  { k: '3-vayeitzei-haftarah-sephardim', f: 'b135-3-vayeitzei-haftarah-sephardim-cm.txt', bytes: 31182, last: 801, ends: 19,
    sha: 'c16ea468d6f1d5095f395af837304f460050a5ad1ef3b962b42aa04d26aa3e33',
    tabs: ['R1=HOS11:7-12:14'], labels: ['Section 1'], type: 'Haftarah',
    row: VAYEITZEI, text: 'Haftarah: Sephardim (HOS11:7-12:12)', neighbour: 'Haftarah: Most Ashkenazim (HOS12:13-14:10)' },
  { k: '4-pkudei-2046-triennial-2', f: 'b135-4-pkudei-2046-triennial-2-cm.txt', bytes: 121690, last: 3118, ends: 65,
    sha: '648b238638b9390dd81107e7452ac62820392940274fbebdfc8791f3fa5b5d5e',
    tabs: ['KOHEN=EXO39:22-39:26', 'LEVI=EXO39:27-39:32', 'SHLISHI=EXO39:33-39:43', 'REVII=EXO40:1-40:8', 'CHAMISHI=EXO40:9-40:16',
      'SHISHI=EXO40:17-40:27', 'SHVII=EXO40:28-40:38', 'MAFTIR=EXO40:34-40:38'], labels: SEVEN, type: 'Torah',
    row: PKUDEI46, text: 'Shabbat Triennial year 2', neighbour: 'Weekday' },
  { k: '5-bhar-bchukotai-haftarah', f: 'b135-5-bhar-bchukotai-haftarah-cm.txt', bytes: 32773, last: 853, ends: 17,
    sha: '29abf479f9595a351646ffd508f277bb3db75ee8a2fd944a8bef39834f3a6072',
    tabs: ['R1=JER16:19-17:14'], labels: ['Section 1'], type: 'Haftarah',
    row: BB, text: 'Haftarah', neighbour: "Shabbat afternoon (B'midbar)" },
  { k: '6-custom-gen1_3', f: 'b135-6-custom-gen1_3-cm.txt', bytes: 802, last: 16, ends: 1,
    sha: 'daa26510668621124f2297f25edd2e98dfc025dc7562e1c3871381c1645fc55c',
    tabs: ['KOHEN=GEN1:3-1:3'], labels: ['Rishon'], type: 'Torah', range: 'GEN1:3-1:3', longer: 'GEN1:3-1:4' },
  { k: '7-vayeilech-shabbat-2025', f: 'b135-7-vayeilech-shabbat-2025-cm.txt', bytes: 100008, last: 2590, ends: 33,
    sha: 'f8f1900ba27e6fa30612b68a70d5864fe75e15b816652973f7684bf9504ca7a8',
    tabs: ['KOHEN=DEU31:1-31:3', 'LEVI=DEU31:4-31:6', 'SHLISHI=DEU31:7-31:9', 'REVII=DEU31:10-31:13', 'CHAMISHI=DEU31:14-31:19',
      'SHISHI=DEU31:20-31:24', 'SHVII=DEU31:25-31:30', 'MAFTIR=DEU31:28-31:30'], labels: SEVEN, type: 'Torah',
    row: VAYEILECH, text: 'Shabbat', neighbour: "Shabbat afternoon - Ashkenazim (Ha'azinu)" },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => (c.range ? custom(c.range) : line(c.row!.iso, c.row!.label, c.text!, c.row!.cycle, c.row!.loc));
const at = (o: number) => pickerRange(absFromIso(DAY), o);
const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const rowsIn = (o: number, loc: Locale = 'diaspora') => { const r = at(o); return pickerRows(r.from, r.to, loc, 'all').map((x) => `${x.label} ${x.dates}`); };

describe('b135: phase 2, seven readings whole in Common Melody', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k} opens the tabs its Details and tab row show${c.row ? ', from a row whose groups list the lines its picker shot shows' : ''}`, () => {
      if (c.row) {
        const gs = rowOf(c.row.iso, c.row.label, c.row.cycle, c.row.loc).groups.map((g) => [g.title, ...g.items.map((i) => i.label)]);
        expect(gs).toEqual(c.row.shown);
      }
      const o = optOf(c);
      expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).toEqual(c.tabs);
      expect(tabParts(o).map((t) => t.label)).toEqual(c.labels);
      expect(styleOf(o).name.trim()).toBe(CM);
      expect(typeLabel(styleType(o.type)), c.k).toBe(c.type);
      expect(auxType(o), c.k).toBeNull();
    });
    it(`BYTE GATE: ${c.k}`, () => {
      const o = play(optOf(c)), g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
  }
  it('positive control: the seven goldens are seven different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('the ranges and rows each pick was made in, from capture day 2026-12-13 (pinned, not the clock); item 4 at +19 years, item 7 at -1 year', () => {
    // the picker shots print these ranges
    for (const o of [0, -1, 19]) expect(lab(at(o)), `offset ${o}`).toBe(RANGES[o]);
    for (const row of ROWS) {
      const rs = rowsIn(row.offset, row.loc), i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} ${row.iso}`).toEqual(row.around);
    }
    // the known slip: the shot's row above Nitzavim is not ours, and is the only row of item 7's shot that differs
    const shot = VAYEILECH.around.map((x) => (x === SLIP.ours ? SLIP.shot : x));
    expect(shot.filter((x, i) => x !== VAYEILECH.around[i])).toEqual([SLIP.shot]);
    expect(rowsIn(-1)).not.toContain(SLIP.shot);
    // red: P'kudei 10-Mar-2046 is in no range short of +19 years (+18 ends before it); Vayeilech 27-Sep-2025 not in the default range
    for (const o of [0, 18]) expect(rowsIn(o), `offset ${o}`).not.toContain("P'kudei 10-Mar-2046");
    expect(rowsIn(0)).not.toContain('Vayeilech 27-Sep-2025');
    // red: the day before shows other ranges
    expect(lab(pickerRange(absFromIso('2026-12-12'), 0))).not.toBe(RANGES[0]);
    expect(lab(pickerRange(absFromIso('2026-12-12'), 19))).not.toBe(RANGES[19]);
  });
  it('the cycle dropdown: item 4\'s line exists only with "Triennial reading - year 2"', () => {
    for (const cy of [0, 1, 3] as const) {
      expect(rowOf(PKUDEI46.iso, PKUDEI46.label, cy).groups[0].items.map((i) => i.label), `cycle ${cy}`).not.toContain('Shabbat Triennial year 2');
    }
  });
  it('item 3: the Sephardim line (HOS11:7-12:12) opens Hos 11:7-12:14, the same section as the Chabad line, so both sing the golden', () => {
    const chabad = line(VAYEITZEI.iso, VAYEITZEI.label, 'Haftarah: Chabad (HOS11:7-12:14)');
    expect(tabParts(chabad).map((t) => `${t.key}=${t.raw}`)).toEqual(['R1=HOS11:7-12:14']);
    expect(play(chabad)).toBe(golden(caseOf('3-vayeitzei-haftarah-sephardim').f));
  });
  it('red: a golden against another melody or a neighbour line (or a range one verse longer) is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), g = golden(c.f);
      for (const other of [SPIRO, BINDER]) {
        const s = styleOf(o, other);
        expect(s.name.trim(), c.k).toBe(other);
        expect(play(o, s) === g, `${c.k} in ${other}`).toBe(false);
      }
      const n = c.range ? custom(c.longer!) : line(c.row!.iso, c.row!.label, c.neighbour!, c.row!.cycle, c.row!.loc);
      expect(play(n) === g, `${c.k} vs ${c.neighbour ?? c.longer}`).toBe(false);
    }
    // the gate's own comparison goes red on a one-byte change
    const c7 = caseOf('7-vayeilech-shabbat-2025'), call = play(optOf(c7)), g7 = golden(c7.f);
    const flipped = call.slice(0, 60000) + (call[60000] === 'A' ? 'B' : 'A') + call.slice(60001);
    expect(report(call, g7)).toBe('byte-identical');
    expect(report(flipped, g7)).not.toBe('byte-identical');
  });
  it("R-EOB-CARRY-FIRST red/green: with B2's old extent item 4 sings the carried END_OF_BOOK TIPCHA on Exo 40:34 in the Maftir (mark 2902)", () => {
    const c = caseOf('4-pkudei-2046-triennial-2'), o = optOf(c), g = golden(c.f);
    const off = (() => { EOB_CARRY_FIRST.on = false; try { return play(o); } finally { EOB_CARRY_FIRST.on = true; } })();
    // red: the old call, 5 marks and 170 bytes more, first differing at mark 2902 (HE/(FNF73N, Maftir 40:34)
    expect([off.length, splitMarks(off).marks.length]).toEqual([121860, 3124]);
    expect(firstDiff(off, g)!.mark).toBe(2902);
    // the carry itself is the original's: the Maftir's first word (the MERCHA) sings END_OF_BOOK, not Sh'vi'i's plain 40:34
    const m = splitMarks(g).marks;
    expect(m[2898]).toBe('[:index mark 2898][V <0,174>AH<326,174>Y <0,174> ]');
    expect(m[2899]).toBe("[:index mark 2899][CZ<0,207>'AH<326,207>S <0,207> ]");
    expect(m[2676]).toBe('[:index mark 2676][V <0,138>AH<326,138>Y <0,138> ]'); // Sh'vi'i's 40:34, plain
    expect(m[2677]).toBe("[:index mark 2677][CZ<0,207>'AH<326,207>-] ");
    // and its TIPCHA HE/(FNF73N is the plain one in both parts (Sh'vi'i marks 2681-2682, the Maftir's 2902-2903)
    expect(m.slice(2902, 2904).map((x) => x.replace(/^\[:index mark \d+\]/, ''))).toEqual(m.slice(2681, 2683).map((x) => x.replace(/^\[:index mark \d+\]/, '')));
    // green
    expect(play(o)).toBe(g);
  });
}, 600000);
