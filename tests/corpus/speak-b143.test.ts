// THE b143 GATE (reference batch 143, reference #53128, 2026-12-14: tt-handoff/shots/b143/README.txt, SHA256SUMS verified (69 files);
// copies in tests/fixtures/golden/b143-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in
// "Ashkenazic - Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is
// Verified in Common Melody too. TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab
// ticked, toolbar Play from the first tab's w1 to the end, one speak call each. Diaspora, the default range (on capture
// day 2026-12-14, pinned, not the clock: 24-Nov.-2025..3-Jan.-2028).
// Items 1, 5, 7 are opened from the picker row and line *-picker.png shows (rowOptions, Details = our tabs, *-top.png = the
// tab row). Item 5: the row selected first, then the cycle ("Triennial reading - year 1"). Items 2, 3, 4, 6 as b64: Readings >
// Custom readings, type Torah, Rishon only (*-dialog.png), unnamed, not saved, opened, toolbar Play from w1.
//   1  Tazria 10-Apr-2027 "Shabbat" (Lev 12:1-13:59 in seven, Maftir 13:57-59)                           164,689 B  marks 0..4265
//   2  Custom Torah, Rishon = LEV13:8-13:8                                                                  1,845 B  marks 0..45
//   3  Custom Torah, Rishon = LEV13:23-13:24                                                                4,254 B  marks 0..110
//   4  Custom Torah, Rishon = LEV13:28-13:29                                                                3,847 B  marks 0..99
//   5  B'chukotai 29-May-2027 "Shabbat Triennial year 1" (Lev 26:3-27:15 in seven, Maftir 27:12-15)       133,352 B  marks 0..3417
//   6  Custom Torah, Rishon = LEV25:50-25:51                                                                4,137 B  marks 0..107
//   7  Yom Kippur 21-Sep-2026 "Minchah-Standard Melody (Alt. Mishk. Hanefesh)" (Gen 50:14-26 in three)     40,569 B  marks 0..1059
//      A KNOWN DIFFERENCE, DELIBERATE (the original's data is malformed: sedrot.xml LEVI="GEN50:18-GEN50:21", the only range
//      end in sedrot.xml that carries a book code). The original's Sheini runs to 50:26 and its Shlishi sings 50:22-26 again;
//      ours reads Sheini as 50:18-21 (core/catalog/range.ts parseRange, the repeated book). Byte gate: our engine on the
//      line as the original reads it (LEVI 50:18-50:26) is the golden byte for byte; our own call is pinned below.
// Results: docs/OBSERVED.md "reference batch 143".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType, typeLabel } from '../../src/core/melody/styles';
import { auxType } from '../../src/core/melody/auxMelody';
import { absFromIso } from '../../src/core/calendar/hebrew';
import { detailsText, pickerRows, pickerRange, rangeLabel, rowOptions, openTarget, type Cycle } from '../../src/core/calendar/picker';
import type { Locale } from '../../src/core/calendar/parsha';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { customCatalog, openedName } from '../../src/core/custom/custom';
import { rangeLabel as tabLabel } from '../../src/ui/AliyahTabs';
import { DEFAULT_PREFS, resolveSelection } from '../../src/ui/store';
import { playSpan, readerChant } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const SEDROT_XML = readData('encodings/sedrot.xml');
const sedrot = parseSedrot(SEDROT_XML);
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const CM = 'Ashkenazic - Common Melody', SPIRO = 'Ashkenazic - Spiro', BINDER = 'Ashkenazic - Binder';

/** The row `label` on `iso` in `loc`, All readings, the cycle dropdown on `cycle` (0 = Annual): its reading and groups. */
function rowOf(iso: string, label: string, cycle: Cycle = 0, loc: Locale = 'diaspora', cat = sedrot) {
  const c = absFromIso(iso);
  const row = pickerRows(c - 1200, c + 400, loc, 'all').find((x) => x.label === label && x.abs === c);
  if (!row) throw new Error(`no ${label} row on ${iso} (${loc})`);
  const reading = cat.find((r) => r.name === row.reading)!;
  return { reading, groups: rowOptions(row, reading, loc, { cycle, annualMaftir: false }).groups };
}
function itemOf(iso: string, label: string, text: string, cycle: Cycle = 0, loc: Locale = 'diaspora', cat = sedrot) {
  const r = rowOf(iso, label, cycle, loc, cat), it = r.groups.flatMap((g) => g.items).find((i) => i.label === text);
  if (!it) throw new Error(`no line ${text}`);
  return { reading: r.reading, it };
}
function line(iso: string, label: string, text: string, cycle: Cycle = 0, loc: Locale = 'diaspora', cat = sedrot): SedrotOption {
  const { reading, it } = itemOf(iso, label, text, cycle, loc, cat);
  const s = resolveSelection(cat, openTarget(reading, it)!);
  if (!s.ok) throw new Error(s.message);
  return s.option;
}
/** The classic Custom readings form's Open, unnamed, type Torah, Rishon only (b143-2-dialog.png). */
const custom = (range: string): SedrotOption => customCatalog([openedName({ name: '', type: 'torah', slots: { KOHEN: range } })], db)[0].options[0];
const styleOf = (o: SedrotOption, name = CM): Style => chosenStyle(styles, styleType(o.type), name)!;
/** The toolbar's Play with nothing selected on the first tab (`ticked`: absent = ticked): the whole call. */
const play = (o: SedrotOption, style: Style = styleOf(o), ticked: Record<string, boolean> = {}) => {
  const t = auxType(o), aux = t ? chosenStyle(styles, t, style.name)! : null;
  const r = readerChant(db, o, tabParts(o)[0].key, ticked, playSpan({ kind: 'play' }, null, [], 0), style, DEFAULT_PREFS, aux);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
const verseEnds = (s: string) => (s.match(/\.\]/g) ?? []).length;
/** mark number -> its text (from its "[:index mark N]" to the next one) */
const byMark = (s: string) => new Map(splitMarks(s).marks.map((m) => [markNo(m), m] as const));

const DAY = '2026-12-14';
const RANGE0 = '24-Nov.-2025..3-Jan.-2028';
/** A picker shot: the row, its lines (`shown`, or a run of the flattened list from its first visible line), and the left
 *  list's rows (`around`, the row at `at`). */
type Row = { iso: string; label: string; cycle: Cycle; shown?: string[][]; scrolled?: string[]; around: string[]; at: number };
// b143-1-picker.png: Annual, Fast of Esther to B'chukotai 2027 (5787 is a leap year: Tazria, M'tzora, Acharei, K'doshim apart)
const TAZRIA: Row = { iso: '2027-04-10', label: 'Tazria', cycle: 0,
  shown: [['Torah readings (Tazria)', 'Shabbat', "Shabbat afternoon (M'tzora)", 'Weekday'], ['Haftarah readings (Tazria)', 'Haftarah']],
  around: ['Fast of Esther 22-Mar-2027', 'Purim 23-Mar-2027', 'Tzav 27-Mar-2027', "Sh'mini 3-Apr-2027", 'Rosh Chodesh Nisan 8-Apr-2027',
    'Tazria 10-Apr-2027', "M'tzora 17-Apr-2027", 'Pesach 22-Apr-2027 > 29-Apr-2027', 'Acharei 1-May-2027', 'Rosh Chodesh Iyyar 7-May-2027/8-May-2027',
    "K'doshim 8-May-2027", 'Emor 15-May-2027', "B'har 22-May-2027", "B'chukotai 29-May-2027"], at: 5 };
// b143-5-picker.png: Triennial reading - year 1, Rosh Chodesh Iyyar to Korach 2027 (B'har and B'chukotai apart)
const BCHUKOTAI: Row = { iso: '2027-05-29', label: "B'chukotai", cycle: 1,
  shown: [["Torah readings (B'chukotai)", 'Shabbat Triennial year 1', "Shabbat afternoon (B'midbar)", 'Weekday'], ["Haftarah readings (B'chukotai)", 'Haftarah']],
  around: ['Rosh Chodesh Iyyar 7-May-2027/8-May-2027', "K'doshim 8-May-2027", 'Emor 15-May-2027', "B'har 22-May-2027", "B'chukotai 29-May-2027",
    "B'midbar 5-Jun-2027", 'Rosh Chodesh Sivan 6-Jun-2027', 'Shavuot 11-Jun-2027/12-Jun-2027', 'Nasso 19-Jun-2027', "B'ha'alotcha 26-Jun-2027",
    "Sh'lach 3-Jul-2027", 'Rosh Chodesh Tammuz 5-Jul-2027/6-Jul-2027', 'Korach 10-Jul-2027'], at: 4 };
// b143-7-picker.png: Yom Kippur's Torah list, from its top to the last line the shot shows; Va'etchanan to Sukkot 2026
const ALT_MISHK = 'Minchah-Standard Melody (Alt. Mishk. Hanefesh)';
const YOM_KIPPUR: Row = { iso: '2026-09-21', label: 'Yom Kippur', cycle: 0,
  scrolled: ['Torah readings (Yom Kippur)', 'Shacharit-Holiday Melody', 'Shacharit-Standard Melody', 'Shacharit-Some Sephardim-Standard Melody',
    'Shacharit Reform Alt.-Holiday Melody', 'Shacharit Reform  Alt.-Standard Melody', 'Minchah-Standard Melody (Many Congregations)',
    'Minchah-Standard Melody - Some Sephardim', 'Minchah-Holiday Melody (Some Congregations)',
    'Minchah-Standard Melody (Alt. Harlow Machzor and Lev Shalem)', 'Minchah-Standard Melody (Alt. Machzor Hadash)',
    'Minchah-Standard Melody (Mishk. Hanefesh)', ALT_MISHK, 'Minchah (Alt. Gates of Rep. Std Melody)',
    'Minchah (Alt. Gates of Rep. Holiday Melody)'],
  around: ["Va'etchanan 25-Jul-2026", 'Eikev 1-Aug-2026', "R'eh 8-Aug-2026", 'Rosh Chodesh Elul 13-Aug-2026/14-Aug-2026', 'Shoftim 15-Aug-2026',
    'Ki Teitzei 22-Aug-2026', 'Ki Tavo 29-Aug-2026', 'Nitzavim+Vayeilech 5-Sep-2026', 'Rosh Hashanah 12-Sep-2026/13-Sep-2026',
    'Fast of Gedalia 14-Sep-2026', "Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026', "V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026",
    'Sukkot 26-Sep-2026 > 1-Oct-2026'], at: 11 };
const ROWS = [TAZRIA, BCHUKOTAI, YOM_KIPPUR];

type Case = { k: string; f: string; bytes: number; last: number; ends: number; sha: string; tabs: string[]; labels: string[];
  /** a catalogue item: its row and line, and a line of the same row to sing instead */
  row?: Row; text?: string; neighbour?: string;
  /** a custom item: its Rishon range, and the range one verse longer */
  range?: string; longer?: string };
const SEVEN = ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir'];
const CASES: Case[] = [
  { k: '1-tazria', f: 'b143-1-tazria-cm.txt', bytes: 164689, last: 4265, ends: 70,
    sha: '7b2b5f4feb879d8b1d1f9793e31f8d22252ca0c78d00bc3f9a7c5ba73bf91009',
    tabs: ['KOHEN=LEV12:1-13:5', 'LEVI=LEV13:6-13:17', 'SHLISHI=LEV13:18-13:23', 'REVII=LEV13:24-13:28', 'CHAMISHI=LEV13:29-13:39',
      'SHISHI=LEV13:40-13:54', 'SHVII=LEV13:55-13:59', 'MAFTIR=LEV13:57-13:59'], labels: SEVEN,
    row: TAZRIA, text: 'Shabbat', neighbour: "Shabbat afternoon (M'tzora)" },
  { k: '2-custom-lev13_8', f: 'b143-2-custom-lev13_8-cm.txt', bytes: 1845, last: 45, ends: 1,
    sha: '5ff62f4c50f703105bd7719966c04c5f2471abafe8895daa80f05523e2df2a47',
    tabs: ['KOHEN=LEV13:8-13:8'], labels: ['Rishon'], range: 'LEV13:8-13:8', longer: 'LEV13:8-13:9' },
  { k: '3-custom-lev13_23-24', f: 'b143-3-custom-lev13_23-24-cm.txt', bytes: 4254, last: 110, ends: 2,
    sha: 'fc3b9f4091f284c71f9426d98c1466e74fffbc3ded4e529e20ff06c7d6ebc0b2',
    tabs: ['KOHEN=LEV13:23-13:24'], labels: ['Rishon'], range: 'LEV13:23-13:24', longer: 'LEV13:23-13:25' },
  { k: '4-custom-lev13_28-29', f: 'b143-4-custom-lev13_28-29-cm.txt', bytes: 3847, last: 99, ends: 2,
    sha: '254da8387f5a64338548bd0f43b25cb8c72fad16e754e26e0bdc697b6cb0f723',
    tabs: ['KOHEN=LEV13:28-13:29'], labels: ['Rishon'], range: 'LEV13:28-13:29', longer: 'LEV13:28-13:30' },
  { k: '5-bchukotai-triennial-1', f: 'b143-5-bchukotai-triennial-1-cm.txt', bytes: 133352, last: 3417, ends: 63,
    sha: 'a3b158a6255d30a96dab1d1594260be0ee1d7455e8f6fec60c33d8563e0e93c0',
    tabs: ['KOHEN=LEV26:3-26:5', 'LEVI=LEV26:6-26:9', 'SHLISHI=LEV26:10-26:46', 'REVII=LEV27:1-27:4', 'CHAMISHI=LEV27:5-27:8',
      'SHISHI=LEV27:9-27:11', 'SHVII=LEV27:12-27:15', 'MAFTIR=LEV27:12-27:15'], labels: SEVEN,
    row: BCHUKOTAI, text: 'Shabbat Triennial year 1', neighbour: "Shabbat afternoon (B'midbar)" },
  { k: '6-custom-lev25_50-51', f: 'b143-6-custom-lev25_50-51-cm.txt', bytes: 4137, last: 107, ends: 2,
    sha: '7fa596f16a54686f9b87e078e842a4d4991fc2d1cf545ef65dd5d6568b2cd0cf',
    tabs: ['KOHEN=LEV25:50-25:51'], labels: ['Rishon'], range: 'LEV25:50-25:51', longer: 'LEV25:50-25:52' },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => (c.range ? custom(c.range) : line(c.row!.iso, c.row!.label, c.text!, c.row!.cycle));
const at = (o: number) => pickerRange(absFromIso(DAY), o, 'diaspora');
const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const rowsIn = (o: number) => { const r = at(o); return pickerRows(r.from, r.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`); };
const groupsOf = (row: Row) => rowOf(row.iso, row.label, row.cycle).groups.map((g) => [g.title, ...g.items.map((i) => i.label)]);
const linesOf = (row: Row, cycle: Cycle) => rowOf(row.iso, row.label, cycle).groups[0].items.map((i) => i.label);

// item 7
const F7 = 'b143-7-yom-kippur-minchah-alt-mishk-hanefesh-cm.txt';
const SHA7 = 'd3f4dba1efb337d64f4dd4bc80cc57e904064c825003ab1218c0045a208efc03';
const LEVI_AS_WRITTEN = 'LEVI="GEN50:18-GEN50:21"';
/** The catalogue with this line's Sheini rewritten (`levi`), everything else as sedrot.xml writes it. */
const withLevi = (levi: string) => {
  expect(SEDROT_XML.split(LEVI_AS_WRITTEN).length).toBe(2); // the attribute is there, once
  return parseSedrot(SEDROT_XML.replace(LEVI_AS_WRITTEN, `LEVI="${levi}"`));
};
const yk = (cat = sedrot) => line(YOM_KIPPUR.iso, YOM_KIPPUR.label, ALT_MISHK, 0, 'diaspora', cat);
/** The line as the original reads its data (observed: its Sheini runs to 50:26, the end of Genesis) */
const ykAsOriginal = () => yk(withLevi('GEN50:18-50:26'));

describe('b143: phase 2, seven readings whole in Common Melody', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k} opens the tabs its Details and tab row show${c.row ? ', from a row whose groups list the lines its picker shot shows' : ''}`, () => {
      if (c.row?.shown) expect(groupsOf(c.row)).toEqual(c.row.shown);
      const o = optOf(c);
      expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).toEqual(c.tabs);
      expect(tabParts(o).map((t) => t.label)).toEqual(c.labels);
      expect(styleOf(o).name.trim()).toBe(CM);
      expect(typeLabel(styleType(o.type)), c.k).toBe('Torah');
      expect(auxType(o), c.k).toBeNull();
    });
    it(`BYTE GATE: ${c.k}`, () => {
      const o = play(optOf(c)), g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
  }
  it('positive control: the seven goldens are seven different strings', () => {
    expect(new Set([...CASES.map((c) => golden(c.f)), golden(F7)]).size).toBe(CASES.length + 1);
  });
  it('the tab rows the top shots show (b143-1-top.png, b143-5-top.png)', () => {
    expect(tabParts(optOf(caseOf('1-tazria'))).map((t) => tabLabel(t.range))).toEqual(['Lev. 12:1-13:5', 'Lev. 13:6-13:17', 'Lev. 13:18-13:23',
      'Lev. 13:24-13:28', 'Lev. 13:29-13:39', 'Lev. 13:40-13:54', 'Lev. 13:55-13:59', 'Lev. 13:57-13:59']);
    expect(tabParts(optOf(caseOf('5-bchukotai-triennial-1'))).map((t) => tabLabel(t.range))).toEqual(['Lev. 26:3-26:5', 'Lev. 26:6-26:9',
      'Lev. 26:10-26:46', 'Lev. 27:1-27:4', 'Lev. 27:5-27:8', 'Lev. 27:9-27:11', 'Lev. 27:12-27:15', 'Lev. 27:12-27:15']);
  });
  it('the Details panes the picker shots show (items 1, 5, 7)', () => {
    const det = (iso: string, label: string, text: string, cycle: Cycle = 0) => { const { reading, it } = itemOf(iso, label, text, cycle); return detailsText(reading, it).split('\n'); };
    expect(det('2027-04-10', 'Tazria', 'Shabbat')).toEqual(['Tazria: Shabbat', 'Torah', '---------------------', 'Kohen: LEV12:1-13:5',
      'Levi: LEV13:6-13:17', 'Shlishi: LEV13:18-13:23', 'Revii: LEV13:24-13:28', 'Chamishi: LEV13:29-13:39', 'Shishi: LEV13:40-13:54',
      'Shvii: LEV13:55-13:59', 'Maftir: LEV13:57-13:59']);
    expect(det('2027-05-29', "B'chukotai", 'Shabbat Triennial year 1', 1)).toEqual(["B'chukotai: Shabbat Triennial year 1", 'Torah', '---------------------',
      'Kohen: LEV26:3-26:5', 'Levi: LEV26:6-26:9', 'Shlishi: LEV26:10-26:46', 'Revii: LEV27:1-27:4', 'Chamishi: LEV27:5-27:8', 'Shishi: LEV27:9-27:11',
      'Shvii: LEV27:12-27:15', 'Maftir: LEV27:12-27:15']);
    // item 7: the malformed Sheini range, verbatim (as the original's Details prints it)
    expect(det(YOM_KIPPUR.iso, 'Yom Kippur', ALT_MISHK)).toEqual([`Yom Kippur: ${ALT_MISHK}`, 'Torah', '---------------------',
      'Kohen: GEN50:14-50:17', 'Levi: GEN50:18-GEN50:21', 'Shlishi: GEN50:22-50:26']);
  });
  it('the ranges and rows each pick was made in, from capture day 2026-12-14 (pinned, not the clock)', () => {
    expect(lab(at(0))).toBe(RANGE0);
    for (const row of ROWS) {
      const rs = rowsIn(0), i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} ${row.iso}`).toEqual(row.around);
    }
    // Yom Kippur's Torah list, from its top to the last line b143-7-picker.png shows (the list goes on below)
    const flat = groupsOf(YOM_KIPPUR).flat();
    expect(flat.slice(0, YOM_KIPPUR.scrolled!.length)).toEqual(YOM_KIPPUR.scrolled);
    // red: the day before shows another default range
    expect(lab(pickerRange(absFromIso('2026-12-13'), 0))).not.toBe(RANGE0);
    // red: In 5787 (a leap year) Tazria and B'chukotai stand alone; the joined rows are not in the list
    expect(rowsIn(0)).not.toContain('Tazria+M\'tzora 10-Apr-2027');
    expect(rowsIn(0)).not.toContain("B'har+B'chukotai 29-May-2027");
  });
  it("the cycle dropdown: item 5's line exists only with \"Triennial reading - year 1\" (Annual: \"Shabbat\")", () => {
    for (const cy of [0, 2, 3] as const) expect(linesOf(BCHUKOTAI, cy), `cycle ${cy}`).not.toContain('Shabbat Triennial year 1');
    expect(linesOf(BCHUKOTAI, 0)).toContain('Shabbat');
  });
  it('red: a golden against another melody or a neighbour line (or a range one verse longer) is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), g = golden(c.f);
      for (const other of [SPIRO, BINDER]) {
        const s = styleOf(o, other);
        expect(s.name.trim(), c.k).toBe(other);
        expect(play(o, s) === g, `${c.k} in ${other}`).toBe(false);
      }
      const n = c.range ? custom(c.longer!) : line(c.row!.iso, c.row!.label, c.neighbour!, c.row!.cycle);
      expect(play(n) === g, `${c.k} vs ${c.neighbour ?? c.longer}`).toBe(false);
    }
    // the gate's own comparison goes red on a one-byte change
    const c4 = caseOf('4-custom-lev13_28-29'), call = play(optOf(c4)), g4 = golden(c4.f);
    const flipped = call.slice(0, 2000) + (call[2000] === 'A' ? 'B' : 'A') + call.slice(2001);
    expect(report(call, g4)).toBe('byte-identical');
    expect(report(flipped, g4)).not.toBe('byte-identical');
  });
}, 600000);

describe('b143 7: Yom Kippur "Minchah-Standard Melody (Alt. Mishk. Hanefesh)": the original\'s malformed Sheini (deliberate known diff)', () => {
  it(`positive control: ${F7} is the door's file (40,569 B, marks 0–1059, 18 verse ends, two tab-break JH)`, () => {
    const g = golden(F7), m = splitMarks(g).marks;
    expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([SHA7, 40569]);
    expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, 1059, 1060]);
    expect(verseEnds(g)).toBe(18);
    // README: sentence ends at these marks; a tab-break JH at 756, the final one at 1059
    const ends = splitMarks(g).marks.filter((x) => x.includes('.]')).map(markNo);
    expect(ends).toEqual([46, 117, 153, 249, 291, 334, 400, 452, 493, 548, 651, 703, 755, 796, 851, 954, 1006, 1058]);
    expect(byMark(g).get(756)).toBe('[:index mark 756][JH<978,>-]');
    expect(g.endsWith('[:index mark 1059][JH<978,>-]  [JH]')).toBe(true);
  });
  it('the data: LEVI="GEN50:18-GEN50:21" is the only range end in sedrot.xml that carries a book code', () => {
    const ranges = [...SEDROT_XML.matchAll(/="([0-9]?[A-Z]+)?\d+:\d+-([0-9]?[A-Z]+)?\d+:\d+"/g)];
    expect(ranges.length).toBeGreaterThan(3800); // the corpus is the whole file (positive control)
    expect(ranges.filter((m) => m[2]).map((m) => m[0])).toEqual(['="GEN50:18-GEN50:21"']);
  });
  it('positive control: the line opens the three tabs the Details pane and tab row show, in Common Melody (the default)', () => {
    const o = yk();
    expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).toEqual(['KOHEN=GEN50:14-50:17', 'LEVI=GEN50:18-GEN50:21', 'SHLISHI=GEN50:22-50:26']);
    expect(tabParts(o).map((t) => t.label)).toEqual(['Rishon', 'Sheini', 'Shlishi']);
    expect(styleOf(o).name.trim()).toBe(CM);
    expect(auxType(o)).toBeNull();
  });
  it('BYTE GATE: b143-7 as the original reads its data (Sheini GEN50:18-50:26): our engine sings the golden byte for byte', () => {
    const o = play(ykAsOriginal()), g = golden(F7);
    expect(report(o, g)).toBe('byte-identical');
    expect(o).toBe(g);
  });
  it('known diff: ours reads Sheini as 50:18-21 (deliberate; the original runs it to 50:26 and sings 50:22-26 twice)', () => {
    const ours = play(yk()), g = golden(F7), om = byMark(ours), gm = byMark(g);
    // ours: one pass of Gen 50:14-26 (the three tabs continue each other, so no tab break, as Tazria's tabs 1-7 above), 13
    // verse ends, the single closing JH at 756
    expect(verseEnds(ours)).toBe(13);
    expect([Math.max(...om.keys()), ours.length]).toEqual([756, 28865]);
    expect(ours.endsWith('[:index mark 756][JH<978,>-]  [JH]')).toBe(true);
    // the same header and marks 0..755, but for 50:21's last words (marks 446-452), which ours closes as the end of
    // Sheini (an aliyah end) and the original sings mid-tab
    expect(ours.slice(0, ours.indexOf('[:index mark 0]'))).toBe(g.slice(0, g.indexOf('[:index mark 0]')));
    const differ = [...om.keys()].filter((n) => om.get(n) !== gm.get(n));
    expect(differ).toEqual([446, 447, 449, 450, 451, 452, 756]);
    expect(report(ours, g)).toMatch(/first differing mark: 446/);
    // the original's 50:22-26 twice: marks 454..755 and 757..1058 (302 each; 453 and 756 the JH before each) are the
    // same text once the marks are removed
    const strip = (s: string) => s.replace(/\[:index mark \d+\]/g, '');
    const pass = (lo: number, hi: number) => strip([...gm.entries()].filter(([n]) => n >= lo && n <= hi).map(([, t]) => t).join(''));
    expect(pass(454, 755)).toBe(pass(757, 1058));
    expect(pass(454, 755).length).toBe(6482);
  });
  it("ours, tab by tab: Sheini alone plays 50:18-21 (4 verses), Shlishi alone 50:22-26 (5); the original's Sheini (as it reads it) runs to 50:26", () => {
    const o = yk(), only = (k: string) => {
      // the tab shown and the only one ticked, toolbar Play
      const r = readerChant(db, o, k, Object.fromEntries(tabParts(o).map((t) => [t.key, t.key === k])), playSpan({ kind: 'play' }, null, [], 0), styleOf(o), DEFAULT_PREFS);
      if ('error' in r) throw new Error(r.error);
      return r.chant.text;
    };
    expect(verseEnds(only('LEVI'))).toBe(4);
    expect(verseEnds(only('SHLISHI'))).toBe(5);
    expect(tabParts(o).map((t) => `${t.range.from.ch}:${t.range.from.v}-${t.range.to.ch}:${t.range.to.v}`)).toEqual(['50:14-50:17', '50:18-50:21', '50:22-50:26']);
    const a = ykAsOriginal();
    expect(tabParts(a).map((t) => `${t.range.from.ch}:${t.range.from.v}-${t.range.to.ch}:${t.range.to.v}`)).toEqual(['50:14-50:17', '50:18-50:26', '50:22-50:26']);
  });
  it('the tab row: ours prints Sheini as "Gen. 50:18-50:21" (the original prints "Gen. 50:18-GEN50:21", b143-7-top.png; a text diff)', () => {
    expect(tabParts(yk()).map((t) => tabLabel(t.range))).toEqual(['Gen. 50:14-50:17', 'Gen. 50:18-50:21', 'Gen. 50:22-50:26']);
  });
  it('red: the original\'s golden against our own call, the corrected range, a neighbour line, another melody, a one-byte change', () => {
    const g = golden(F7);
    expect(play(yk()) === g).toBe(false);
    expect(play(yk(withLevi('GEN50:18-50:21'))) === g).toBe(false);
    expect(play(yk(withLevi('GEN50:18-50:21')))).toBe(play(yk())); // the repeated book reads as the plain range
    const n = line(YOM_KIPPUR.iso, 'Yom Kippur', 'Minchah-Standard Melody (Mishk. Hanefesh)');
    expect(play(n) === g).toBe(false);
    const a = ykAsOriginal();
    for (const other of [SPIRO, BINDER]) expect(play(a, styleOf(a, other)) === g, other).toBe(false);
    const call = play(a), flipped = call.slice(0, 30000) + (call[30000] === 'A' ? 'B' : 'A') + call.slice(30001);
    expect(report(flipped, g)).not.toBe('byte-identical');
  });
}, 600000);
