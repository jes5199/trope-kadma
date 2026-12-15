// THE b140 GATE (reference batch 140, reference #53076, 2026-12-14: tt-handoff/shots/b140/README.txt, SHA256SUMS verified (53 files);
// copies in tests/fixtures/golden/b140-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in
// "Ashkenazic - Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is
// Verified in Common Melody too. TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab
// ticked, toolbar Play from the first tab's w1 to the end, one speak call each.
// Items 1-6 are opened from the picker row and line *-picker.png shows (rowOptions, Details = our tabs, *-top.png = the tab
// row). On capture day 2026-12-14 (pinned, not the clock) the default range is 24-Nov.-2025..3-Jan.-2028 (items 1, 2, 4-6),
// item 3 at -1 year (7-Dec.-2024..16-Jan.-2027). Items 5-6: the row selected first, then the cycle; item 6 In Israel (set
// right after the picker opened), the rest Diaspora. Item 7 as b64: Readings > Custom readings, type Torah, Rishon only
// (b140-7-dialog.png), unnamed, not saved, opened, toolbar Play from w1.
//   1  Purim 3-Mar-2026 "Purim" (Exo 17:8-16 in three)                                                  18,911 B  marks 0..497
//   2  Rosh Hashanah 12-Sep-2026/13-Sep-2026 "Haftarah Rosh Hashanah Day 1 (Alt: Nehemiah 7:72)"
//      (Neh 7:72-8:3, Neh 8:9-10; two sections)                                                         18,883 B  marks 0..487
//   3  Vayeilech 27-Sep-2025 (-1 year) "Haftarah: Most Ashkenazim:Between Rosh Hashanah and Yom Kippur"
//      (Hos 14:2-10, Joel 2:11-27, Mic 7:18-20; three sections)                                         59,787 B  marks 0..1544
//   4  Va'etchanan 25-Jul-2026 "Shabbat afternoon (Eikev)" (Deut 7:12-8:10 in three)                    64,916 B  marks 0..1685
//   5  B'har 22-May-2027 "Shabbat Triennial year 2" (Lev 25:29-26:2 in seven, Maftir 25:55-26:2)       66,006 B  marks 0..1716
//   6  In Israel: B'har 22-May-2027 "Shabbat Triennial year 1" (Lev 25:1-28 in seven, Maftir 25:25-28) 66,882 B  marks 0..1742
//   7  Custom Torah, Rishon = LEV25:34-25:35                                                              3,550 B  marks 0..94
// Results: docs/OBSERVED.md "reference batch 140".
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
/** The classic Custom readings form's Open, unnamed, type Torah, Rishon only (b140-7-dialog.png). */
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

const DAY = '2026-12-14';
const RANGES: Record<number, string> = { 0: '24-Nov.-2025..3-Jan.-2028', [-1]: '7-Dec.-2024..16-Jan.-2027' };
/** A picker shot: the row, its lines (`shown`, or a scrolled run of the flattened list), and the left list's rows (`around`,
 *  the row at `at`). A line the shot cuts off at the list's edge ends in '…' and is pinned as a prefix. */
type Row = { iso: string; label: string; cycle: Cycle; loc: Locale; offset: 0 | -1; shown?: string[][]; scrolled?: string[]; around: string[]; at: number };
// b140-1-picker.png: Bo to Vayikra 2026
const PURIM: Row = { iso: '2026-03-03', label: 'Purim', cycle: 0, loc: 'diaspora', offset: 0,
  shown: [['Torah readings (Purim)', 'Purim'], ['Megillah readings (Purim)', 'Megillat Esther']],
  around: ['Bo 24-Jan-2026', "B'shalach 31-Jan-2026", 'Yitro 7-Feb-2026', 'Mishpatim 14-Feb-2026', 'Rosh Chodesh Adar 17-Feb-2026/18-Feb-2026',
    "T'rumah 21-Feb-2026", "T'tzaveh 28-Feb-2026", 'Fast of Esther 2-Mar-2026', 'Purim 3-Mar-2026', 'Ki Tissa 7-Mar-2026',
    "Vayakhel+P'kudei 14-Mar-2026", 'Rosh Chodesh Nisan 19-Mar-2026', 'Vayikra 21-Mar-2026'], at: 8 };
// b140-2-, -4-picker.png: Va'etchanan to Sukkot 2026 (the same scroll); item 2's option list scrolled down to the haftarah lines
const DEU26 = ["Va'etchanan 25-Jul-2026", 'Eikev 1-Aug-2026', "R'eh 8-Aug-2026", 'Rosh Chodesh Elul 13-Aug-2026/14-Aug-2026', 'Shoftim 15-Aug-2026',
  'Ki Teitzei 22-Aug-2026', 'Ki Tavo 29-Aug-2026', 'Nitzavim+Vayeilech 5-Sep-2026', 'Rosh Hashanah 12-Sep-2026/13-Sep-2026',
  'Fast of Gedalia 14-Sep-2026', "Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026', "V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026",
  'Sukkot 26-Sep-2026 > 1-Oct-2026'];
const RH: Row = { iso: '2026-09-12', label: 'Rosh Hashanah', cycle: 0, loc: 'diaspora', offset: 0,
  scrolled: ['Shabbat Rosh Hashanah Day 1-Holiday Melody', 'Shabbat Rosh Hashanah Day 1-Standard Melody',
    "Rosh Hashanah-Holiday Melody (Reform Svc 2-B'reisheet)", "Rosh Hashanah-Standard Melody (Reform Svc 2-B'reisheet)",
    "Mincha on Shabbat - Ashkenazim (Ha'azinu)", "Mincha on Shabbat - Sephardim (Ha'azinu)", 'Rosh Hashanah Day 2-Holiday Melody',
    'Rosh Hashanah Day 2-Standard Melody', 'Rosh Hashanah Day 2-Sephardim (Standard Melody)', 'Haftarah readings (Rosh Hashanah)',
    'Haftarah Rosh Hashanah Day 1', 'Haftarah Rosh Hashanah Day 1 (Alt: Nehemiah 7:72)', 'Haftarah Rosh Hashanah Day 2',
    'Haftarah: Haftarh Rosh Hashanah Day 2 (Alt: Isaiah 55:6)'],
  around: DEU26, at: 8 };
const VAETCHANAN: Row = { iso: '2026-07-25', label: "Va'etchanan", cycle: 0, loc: 'diaspora', offset: 0,
  shown: [["Torah readings (Va'etchanan)", 'Shabbat', 'Shabbat afternoon (Eikev)', 'Weekday'], ["Haftarah readings (Va'etchanan)", 'Haftarah']],
  around: DEU26, at: 0 };
// b140-3-picker.png (-1 year): Ki Teitzei to Simchat Torah 2025; three haftarah lines cut off at the list's right edge. The shot's
// row above Nitzavim reads "Nitzavim+Vayeilech 13-Sep-2025", the original's known calendar slip (m7, as b131-3, b134-2, b138-5:
// RH 5786 is a Tuesday, so 13-Sep-2025 is Ki Tavo, and ours lists Ki Tavo there; picker, not sung)
const SLIP = { shot: 'Nitzavim+Vayeilech 13-Sep-2025', ours: 'Ki Tavo 13-Sep-2025' };
const VAYEILECH: Row = { iso: '2025-09-27', label: 'Vayeilech', cycle: 0, loc: 'diaspora', offset: -1,
  shown: [['Torah readings (Vayeilech)', 'Shabbat', "Shabbat afternoon - Ashkenazim (Ha'azinu)", "Shabbat afternoon - Sephardim (Ha'azinu)", 'Weekday'],
    ['Haftarah readings (Vayeilech)', 'Haftarah: Most Ashkenazim:Between Rosh Hashanah and Yom Kippur',
      'Haftarah: Sephardim, Chabad and per Etz Hayim:Between Rosh Hasha…', 'Haftarah: Ashkenazim per Hertz:Between Rosh Hashanah and Yom Kip…',
      'Haftarah: Ashkenazim Hosea14:2-10;Micah7:18-20:Between Rosh Hash…']],
  around: ['Ki Teitzei 6-Sep-2025', SLIP.ours, 'Nitzavim 20-Sep-2025', 'Rosh Hashanah 23-Sep-2025/24-Sep-2025',
    'Fast of Gedalia 25-Sep-2025', 'Vayeilech 27-Sep-2025', 'Yom Kippur 2-Oct-2025', "Ha'azinu 4-Oct-2025",
    "V'zot Hab'rachah Mon,Thu+Shab from 6-Oct-2025", 'Sukkot 7-Oct-2025 > 12-Oct-2025', 'Hoshana Rabbah 13-Oct-2025',
    "Sh'mini Atzeret 14-Oct-2025", 'Simchat Torah 15-Oct-2025'], at: 5 };
// b140-5-picker.png (Triennial reading - year 2) and b140-6-picker.png (In Israel, year 1): Rosh Chodesh Iyyar to Korach 2027
const BHAR_SHOWN = (y: number) => [["Torah readings (B'har)", `Shabbat Triennial year ${y}`, "Shabbat afternoon (B'chukotai)", 'Weekday'],
  ["Haftarah readings (B'har)", 'Haftarah: Most Ashkenazim and Sephardim', 'Haftarah: Chabad']];
const BHAR2: Row = { iso: '2027-05-22', label: "B'har", cycle: 2, loc: 'diaspora', offset: 0, shown: BHAR_SHOWN(2),
  around: ['Rosh Chodesh Iyyar 7-May-2027/8-May-2027', "K'doshim 8-May-2027", 'Emor 15-May-2027', "B'har 22-May-2027", "B'chukotai 29-May-2027",
    "B'midbar 5-Jun-2027", 'Rosh Chodesh Sivan 6-Jun-2027', 'Shavuot 11-Jun-2027/12-Jun-2027', 'Nasso 19-Jun-2027',
    "B'ha'alotcha 26-Jun-2027", "Sh'lach 3-Jul-2027", 'Rosh Chodesh Tammuz 5-Jul-2027/6-Jul-2027', 'Korach 10-Jul-2027'], at: 3 };
const BHAR1: Row = { iso: '2027-05-22', label: "B'har", cycle: 1, loc: 'israel', offset: 0, shown: BHAR_SHOWN(1),
  around: ['Rosh Chodesh Iyyar 7-May-2027/8-May-2027', "K'doshim 8-May-2027", 'Emor 15-May-2027', "B'har 22-May-2027", "B'chukotai 29-May-2027",
    "B'midbar 5-Jun-2027", 'Rosh Chodesh Sivan 6-Jun-2027', 'Shavuot 11-Jun-2027', 'Nasso 12-Jun-2027', "B'ha'alotcha 19-Jun-2027",
    "Sh'lach 26-Jun-2027", 'Korach 3-Jul-2027', 'Rosh Chodesh Tammuz 5-Jul-2027/6-Jul-2027'], at: 3 };
const ROWS = [PURIM, RH, VAETCHANAN, VAYEILECH, BHAR2, BHAR1];

type Case = { k: string; f: string; bytes: number; last: number; ends: number; sha: string; tabs: string[]; labels: string[]; type: 'Torah' | 'Haftarah';
  /** a catalogue item: its row and line, and a line of the same row to sing instead */
  row?: Row; text?: string; neighbour?: string;
  /** a custom item: its Rishon range, and the range one verse longer */
  range?: string; longer?: string };
const THREE = ['Rishon', 'Sheini', 'Shlishi'], SEVEN = ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir'];
const SHUVA = 'Haftarah: Most Ashkenazim:Between Rosh Hashanah and Yom Kippur', HERTZ = 'Haftarah: Ashkenazim per Hertz:Between Rosh Hashanah and Yom Kippur';
const CASES: Case[] = [
  { k: '1-purim', f: 'b140-1-purim-cm.txt', bytes: 18911, last: 497, ends: 9,
    sha: '3f53bd0b420121c918ff3040ee3f9735fe7ad9c42e321a3c37a2dd8a87e6544b',
    tabs: ['KOHEN=EXO17:8-17:10', 'LEVI=EXO17:11-17:13', 'SHLISHI=EXO17:14-17:16'], labels: THREE, type: 'Torah',
    row: PURIM, text: 'Purim', neighbour: 'Megillat Esther' },
  { k: '2-rh-day1-haftarah-nehemiah', f: 'b140-2-rh-day1-haftarah-nehemiah-cm.txt', bytes: 18883, last: 487, ends: 6,
    sha: '8d85b8fc44ea8a03694d94da5910bb30d2e54b6a25a965d4687ac182947cb782',
    tabs: ['R1=NEH7:72-8:3', 'R2=NEH8:9-8:10'], labels: ['Section 1', 'Section 2'], type: 'Haftarah',
    row: RH, text: 'Haftarah Rosh Hashanah Day 1 (Alt: Nehemiah 7:72)', neighbour: 'Haftarah Rosh Hashanah Day 1' },
  { k: '3-vayeilech-haftarah-shuva-2025', f: 'b140-3-vayeilech-haftarah-shuva-2025-cm.txt', bytes: 59787, last: 1544, ends: 29,
    sha: 'f363a16bf1b81369cb0f5a98aa55313b70017b54008aa35b6184796bce191e88',
    tabs: ['R1=HOS14:2-14:10', 'R2=JOE2:11-2:27', 'R3=MIC7:18-7:20'], labels: ['Section 1', 'Section 2', 'Section 3'], type: 'Haftarah',
    row: VAYEILECH, text: SHUVA, neighbour: HERTZ },
  { k: '4-vaetchanan-afternoon-eikev', f: 'b140-4-vaetchanan-afternoon-eikev-cm.txt', bytes: 64916, last: 1685, ends: 25,
    sha: 'd5d955ac26e4a3ae5e67291a86c3f4c87ca832fe62212d70c2c32ee53a8c5033',
    tabs: ['KOHEN=DEU7:12-7:21', 'LEVI=DEU7:22-8:3', 'SHLISHI=DEU8:4-8:10'], labels: THREE, type: 'Torah',
    row: VAETCHANAN, text: 'Shabbat afternoon (Eikev)', neighbour: 'Weekday' },
  { k: '5-bhar-triennial-2', f: 'b140-5-bhar-triennial-2-cm.txt', bytes: 66006, last: 1716, ends: 32,
    sha: 'ee3675ece036dc49b901042b02cdbf18558301a39ace2f908f5bcdc26e6750af',
    tabs: ['KOHEN=LEV25:29-25:34', 'LEVI=LEV25:35-25:38', 'SHLISHI=LEV25:39-25:43', 'REVII=LEV25:44-25:46', 'CHAMISHI=LEV25:47-25:50',
      'SHISHI=LEV25:51-25:54', 'SHVII=LEV25:55-26:2', 'MAFTIR=LEV25:55-26:2'], labels: SEVEN, type: 'Torah',
    row: BHAR2, text: 'Shabbat Triennial year 2', neighbour: "Shabbat afternoon (B'chukotai)" },
  { k: '6-bhar-triennial-1-israel', f: 'b140-6-bhar-triennial-1-israel-cm.txt', bytes: 66882, last: 1742, ends: 32,
    sha: '7a17773dccc94070df8a97ac1b290e9c17b376bf90c93a1dfc69aaf07d03a541',
    tabs: ['KOHEN=LEV25:1-25:3', 'LEVI=LEV25:4-25:7', 'SHLISHI=LEV25:8-25:10', 'REVII=LEV25:11-25:13', 'CHAMISHI=LEV25:14-25:18',
      'SHISHI=LEV25:19-25:24', 'SHVII=LEV25:25-25:28', 'MAFTIR=LEV25:25-25:28'], labels: SEVEN, type: 'Torah',
    row: BHAR1, text: 'Shabbat Triennial year 1', neighbour: "Shabbat afternoon (B'chukotai)" },
  { k: '7-custom-lev25_34-35', f: 'b140-7-custom-lev25_34-35-cm.txt', bytes: 3550, last: 94, ends: 2,
    sha: '9699036831ef57fb03021ce19435a2306f1b53bead7b69379a76bb63affe5172',
    tabs: ['KOHEN=LEV25:34-25:35'], labels: ['Rishon'], type: 'Torah', range: 'LEV25:34-25:35', longer: 'LEV25:34-25:36' },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => (c.range ? custom(c.range) : line(c.row!.iso, c.row!.label, c.text!, c.row!.cycle, c.row!.loc));
const at = (o: number) => pickerRange(absFromIso(DAY), o);
const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const rowsIn = (o: number, loc: Locale = 'diaspora') => { const r = at(o); return pickerRows(r.from, r.to, loc, 'all').map((x) => `${x.label} ${x.dates}`); };
const groupsOf = (row: Row) => rowOf(row.iso, row.label, row.cycle, row.loc).groups.map((g) => [g.title, ...g.items.map((i) => i.label)]);
/** a line as a shot shows it: whole, or (ending in '…') cut off at the list's edge */
const asShown = (ours: string, shot: string) => (shot.endsWith('…') && ours.startsWith(shot.slice(0, -1)) && ours.length > shot.length - 1 ? shot : ours);
const shownOf = (row: Row, gs: string[][]) => gs.map((g, i) => g.map((l, j) => asShown(l, row.shown?.[i]?.[j] ?? '')));

describe('b140: phase 2, seven readings whole in Common Melody', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k} opens the tabs its Details and tab row show${c.row ? ', from a row whose groups list the lines its picker shot shows' : ''}`, () => {
      if (c.row?.shown) expect(shownOf(c.row, groupsOf(c.row))).toEqual(c.row.shown);
      if (c.row?.scrolled) {
        const flat = groupsOf(c.row).flat(), i = flat.indexOf(c.row.scrolled[0]);
        expect(i, c.k).toBeGreaterThanOrEqual(0);
        expect(flat.slice(i, i + c.row.scrolled.length)).toEqual(c.row.scrolled);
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
  it('the cut-off pin is not blind: a wrong prefix or a whole line does not pass as a cut-off one', () => {
    expect(asShown('Haftarah: Ashkenazim per Hertz:Between', 'Haftarah: Ashkenazim per H…')).toBe('Haftarah: Ashkenazim per H…');
    expect(asShown('Haftarah: Sephardim', 'Haftarah: Ashkenazim…')).toBe('Haftarah: Sephardim');
    expect(asShown('Haftarah', 'Haftarah…')).toBe('Haftarah');
  });
  it('the ranges and rows each pick was made in, from capture day 2026-12-14 (pinned, not the clock); item 3 at -1 year', () => {
    for (const o of [0, -1]) expect(lab(at(o)), `offset ${o}`).toBe(RANGES[o]);
    for (const row of ROWS) {
      const rs = rowsIn(row.offset, row.loc), i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} ${row.iso} ${row.loc}`).toEqual(row.around);
    }
    // the known slip: the shot's row above Nitzavim is not ours, and is the only row of item 3's shot that differs
    const shot = VAYEILECH.around.map((x) => (x === SLIP.ours ? SLIP.shot : x));
    expect(shot.filter((x, i) => x !== VAYEILECH.around[i])).toEqual([SLIP.shot]);
    expect(rowsIn(-1)).not.toContain(SLIP.shot);
    // red: Vayeilech 27-Sep-2025 is not in the default range; the day before shows another default range
    expect(rowsIn(0)).not.toContain('Vayeilech 27-Sep-2025');
    expect(lab(pickerRange(absFromIso('2026-12-13'), 0))).not.toBe(RANGES[0]);
    // red: In Israel the left list after Shavuot 2027 is not Diaspora's (Nasso a week earlier)
    expect(rowsIn(0, 'israel')).not.toContain('Nasso 19-Jun-2027');
    expect(rowsIn(0, 'diaspora')).not.toContain('Nasso 12-Jun-2027');
  });
  it("the cycle dropdown: item 5's line exists only with \"Triennial reading - year 2\", item 6's only with year 1", () => {
    for (const cy of [0, 1, 3] as const) {
      expect(rowOf(BHAR2.iso, BHAR2.label, cy).groups[0].items.map((i) => i.label), `cycle ${cy}`).not.toContain('Shabbat Triennial year 2');
    }
    for (const cy of [0, 2, 3] as const) {
      expect(rowOf(BHAR1.iso, BHAR1.label, cy, 'israel').groups[0].items.map((i) => i.label), `cycle ${cy}`).not.toContain('Shabbat Triennial year 1');
    }
  });
  it('items 5 and 6: the same row on two cycles sings other verses, and each golden is red against the other\'s call', () => {
    const c5 = caseOf('5-bhar-triennial-2'), c6 = caseOf('6-bhar-triennial-1-israel');
    const p5 = play(optOf(c5)), p6 = play(optOf(c6));
    expect(report(p5, golden(c5.f))).toBe('byte-identical');
    expect(report(p6, golden(c6.f))).toBe('byte-identical');
    expect(report(p6, golden(c5.f))).not.toBe('byte-identical');
    expect(report(p5, golden(c6.f))).not.toBe('byte-identical');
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
    const c6 = caseOf('6-bhar-triennial-1-israel'), call = play(optOf(c6)), g6 = golden(c6.f);
    const flipped = call.slice(0, 40000) + (call[40000] === 'A' ? 'B' : 'A') + call.slice(40001);
    expect(report(call, g6)).toBe('byte-identical');
    expect(report(flipped, g6)).not.toBe('byte-identical');
  });
}, 600000);
