// THE b133 GATE (reference batch 133, 2026-12-13: tt-handoff/shots/b133/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b133-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in "Ashkenazic -
// Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is Verified in Common
// Melody too. TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab ticked, toolbar Play
// from the first tab's w1 to the end, one speak call each.
// Every item is opened from the picker row and line *-picker.png shows (rowOptions, Details = our tabs, *-top.png = the tab
// row). On capture day 2026-12-13 (pinned, not the clock) the default range is 23-Nov.-2025..2-Jan.-2028, every item; item 4
// In Israel, the rest in the Diaspora; item 8 the row selected first, then the cycle dropdown on "Triennial reading - year 1".
//   1  T'tzaveh 28-Feb-2026 "Shabbat afternoon (Ki Tissa)" (Exo 30:11-21 in three)                  24,265 B  marks 0..635
//   2  Acharei+K'doshim 25-Apr-2026 "Haftarah: Sephardim and Italian" (Eze 20:2-20)                 45,851 B  marks 0..1183
//   3  Sh'mot 10-Jan-2026 "Haftarah: Sephardim" (Jer 1:1-2:3)                                       46,891 B  marks 0..1213
//   4  Sh'mini Atzeret 3-Oct-2026, In Israel, "Haftarah: Haftarat Simchat Torah-Israel: Sephardim" (Jos 1:1-9)
//                                                                                                  23,186 B  marks 0..602
//   5  Mishpatim 14-Feb-2026 "Shabbat afternoon (T'rumah)" (Exo 25:1-16 in three)                   23,851 B  marks 0..626
//   6  Nasso 30-May-2026 "Shabbat afternoon (B'ha'alotcha)" (Num 8:1-14 in three)                    26,168 B  marks 0..676
//   7  Sh'mot 10-Jan-2026 "Shabbat afternoon (Va'eira)" (Exo 6:2-13 in three)                        26,843 B  marks 0..691
//   8  Mishpatim 6-Feb-2027, Triennial year 1, "Shabbat Triennial year 1" (Exo 21:1-22:3, Maftir 21:37-22:3)
//                                                                                                  78,186 B  marks 0..2032
// Results: docs/OBSERVED.md "reference batch 133".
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
const RANGE = '23-Nov.-2025..2-Jan.-2028';
/** A picker shot: the row, its lines, and the left list's rows as far as the shot shows them (`around`, the row at `at`). */
type Row = { iso: string; label: string; cycle: Cycle; loc: Locale; shown: string[][]; around: string[]; at: number };
// b133-1/3/5/7-picker.png: the list from Sh'mot to Vayakhel+P'kudei (the 2026 Exodus rows)
const EXODUS26 = ["Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026", 'Rosh Chodesh Shevat 19-Jan-2026', 'Bo 24-Jan-2026', "B'shalach 31-Jan-2026",
  'Yitro 7-Feb-2026', 'Mishpatim 14-Feb-2026', 'Rosh Chodesh Adar 17-Feb-2026/18-Feb-2026', "T'rumah 21-Feb-2026", "T'tzaveh 28-Feb-2026",
  'Fast of Esther 2-Mar-2026', 'Purim 3-Mar-2026', 'Ki Tissa 7-Mar-2026', "Vayakhel+P'kudei 14-Mar-2026"];
// b133-1-picker.png: Shabbat Zachor
const TTZAVEH: Row = { iso: '2026-02-28', label: "T'tzaveh", cycle: 0, loc: 'diaspora',
  shown: [["Torah readings (T'tzaveh)", 'Shabbat Zachor', 'Shabbat afternoon (Ki Tissa)', 'Weekday'],
    ["Haftarah readings (T'tzaveh)", 'Haftarah: Shabbat Zachor: Ashkenazim', 'Haftarah: Shabbat Zachor: Sephardim']],
  around: EXODUS26, at: 9 };
// b133-2-picker.png: Ki Tissa to B'har+B'chukotai
const ACHAREI: Row = { iso: '2026-04-25', label: "Acharei+K'doshim", cycle: 0, loc: 'diaspora',
  shown: [["Torah readings (Acharei+K'doshim)", 'Shabbat', 'Shabbat afternoon (Emor)', 'Weekday'],
    ["Haftarah readings (Acharei+K'doshim)", 'Haftarah: Ashkenazim', 'Haftarah: Sephardim and Italian']],
  around: ['Ki Tissa 7-Mar-2026', "Vayakhel+P'kudei 14-Mar-2026", 'Rosh Chodesh Nisan 19-Mar-2026', 'Vayikra 21-Mar-2026', 'Tzav 28-Mar-2026',
    'Pesach 2-Apr-2026 > 9-Apr-2026', "Sh'mini 11-Apr-2026", 'Rosh Chodesh Iyyar 17-Apr-2026/18-Apr-2026', "Tazria+M'tzora 18-Apr-2026",
    "Acharei+K'doshim 25-Apr-2026", 'Emor 2-May-2026', "B'har+B'chukotai 9-May-2026"], at: 9 };
// b133-3-picker.png and b133-7-picker.png: the same row, two lines
const SHMOT: Row = { iso: '2026-01-10', label: "Sh'mot", cycle: 0, loc: 'diaspora',
  shown: [["Torah readings (Sh'mot)", 'Shabbat', "Shabbat afternoon (Va'eira)", 'Weekday'],
    ["Haftarah readings (Sh'mot)", 'Haftarah: Ashkenazim', 'Haftarah: Sephardim']],
  around: EXODUS26, at: 0 };
// b133-4-picker.png (In Israel): Ki Teitzei to Rosh Chodesh Heshvan; no Simchat Torah row in Israel
const SHMINI_ATZERET: Row = { iso: '2026-10-03', label: "Sh'mini Atzeret", cycle: 0, loc: 'israel',
  shown: [["Torah readings (Sh'mini Atzeret)", 'Israel (Simchat Torah)', "Israel Shabbat afternoon (B'reisheet)"],
    ["Haftarah readings (Sh'mini Atzeret)", 'Haftarah: Haftarat Simchat Torah-Israel: Ashkenazim and Chabad',
      'Haftarah: Haftarat Simchat Torah-Israel: Sephardim']],
  around: ['Ki Teitzei 22-Aug-2026', 'Ki Tavo 29-Aug-2026', 'Nitzavim+Vayeilech 5-Sep-2026', 'Rosh Hashanah 12-Sep-2026/13-Sep-2026',
    'Fast of Gedalia 14-Sep-2026', "Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026', "V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026",
    'Sukkot 26-Sep-2026 > 1-Oct-2026', 'Hoshana Rabbah 2-Oct-2026', "Sh'mini Atzeret 3-Oct-2026", "B'reisheet 10-Oct-2026",
    'Rosh Chodesh Heshvan 11-Oct-2026/12-Oct-2026'], at: 10 };
// b133-5-picker.png: Shabbat Shekalim, six Haftarah lines (the last cut off at the list's edge)
const MISHPATIM26: Row = { iso: '2026-02-14', label: 'Mishpatim', cycle: 0, loc: 'diaspora',
  shown: [['Torah readings (Mishpatim)', 'Shabbat Shekalim', "Shabbat afternoon (T'rumah)", 'Weekday'],
    ['Haftarah readings (Mishpatim)', 'Haftarah: Shabbat Shekalim: Most Ashkenazim', 'Haftarah: Shabbat Shekalim+Rosh Chodesh: Most Ashkenazim',
      'Haftarah: Shabbat Shekalim+Erev Rosh Chodesh: Most Ashkenazim', 'Haftarah: Shabbat Shekalim: Sephardim and Chabad',
      'Haftarah: Shabbat Shekalim+Rosh Chodesh: Sephardim and Chabad', 'Haftarah: Shabbat Shekalim+Erev Rosh Chodesh: Sephardim and Chabad']],
  around: EXODUS26, at: 6 };
// b133-6-picker.png: B'har+B'chukotai to Mattot+Masei
const NASSO: Row = { iso: '2026-05-30', label: 'Nasso', cycle: 0, loc: 'diaspora',
  shown: [['Torah readings (Nasso)', 'Shabbat', "Shabbat afternoon (B'ha'alotcha)", 'Weekday (Num 4:21-4:33)', 'Weekday (Num 4:21-4:37)'],
    ['Haftarah readings (Nasso)', 'Haftarah']],
  around: ["B'har+B'chukotai 9-May-2026", "B'midbar 16-May-2026", 'Rosh Chodesh Sivan 17-May-2026', 'Shavuot 22-May-2026/23-May-2026',
    'Nasso 30-May-2026', "B'ha'alotcha 6-Jun-2026", "Sh'lach 13-Jun-2026", 'Rosh Chodesh Tammuz 15-Jun-2026/16-Jun-2026', 'Korach 20-Jun-2026',
    'Chukkat+Balak 27-Jun-2026', 'Fast of Tammuz 2-Jul-2026', 'Pinchas 4-Jul-2026', 'Mattot+Masei 11-Jul-2026'], at: 4 };
// b133-8-picker.png (Triennial reading - year 1): Sh'mot 2027 to P'kudei (a leap year: Adar I and Adar II)
const MISHPATIM27: Row = { iso: '2027-02-06', label: 'Mishpatim', cycle: 1, loc: 'diaspora',
  shown: [['Torah readings (Mishpatim)', 'Shabbat Triennial year 1', "Shabbat afternoon (T'rumah)", 'Weekday'],
    ['Haftarah readings (Mishpatim)', 'Haftarah: Shabbat Erev Rosh Chodesh']],
  around: ["Sh'mot 2-Jan-2027", "Va'eira 9-Jan-2027", 'Bo 16-Jan-2027', "B'shalach 23-Jan-2027", 'Yitro 30-Jan-2027', 'Mishpatim 6-Feb-2027',
    'Rosh Chodesh Adar I 7-Feb-2027/8-Feb-2027', "T'rumah 13-Feb-2027", "T'tzaveh 20-Feb-2027", 'Ki Tissa 27-Feb-2027', 'Vayakhel 6-Mar-2027',
    'Rosh Chodesh Adar II 9-Mar-2027/10-Mar-2027', "P'kudei 13-Mar-2027"], at: 5 };
const ROWS = [TTZAVEH, ACHAREI, SHMOT, SHMINI_ATZERET, MISHPATIM26, NASSO, MISHPATIM27];

type Case = { k: string; f: string; bytes: number; last: number; ends: number; sha: string; tabs: string[]; labels: string[];
  type: 'Torah' | 'Haftarah'; row: Row; text: string; /** a line of the same row, of the same kind, to sing instead */ neighbour: string };
const THREE = ['Rishon', 'Sheini', 'Shlishi'], ONE = ['Section 1'];
const CASES: Case[] = [
  { k: '1-ttzaveh-afternoon-ki-tissa', f: 'b133-1-ttzaveh-afternoon-ki-tissa-cm.txt', bytes: 24265, last: 635, ends: 11,
    sha: 'd13fc704fb743d0e0172ec307ee9ea5507e3aa3cf3d94216c5145e03e646c024',
    tabs: ['KOHEN=EXO30:11-30:13', 'LEVI=EXO30:14-30:16', 'SHLISHI=EXO30:17-30:21'], labels: THREE, type: 'Torah',
    row: TTZAVEH, text: 'Shabbat afternoon (Ki Tissa)', neighbour: 'Weekday' },
  { k: '2-acharei-kdoshim-haftarah-sephardim-italian', f: 'b133-2-acharei-kdoshim-haftarah-sephardim-italian-cm.txt', bytes: 45851, last: 1183, ends: 19,
    sha: 'd73e5210ab565d390bd7ecf835d362d92f13639601821e6ffb0957b95814a5e8',
    tabs: ['R1=EZE20:2-20:20'], labels: ONE, type: 'Haftarah',
    row: ACHAREI, text: 'Haftarah: Sephardim and Italian', neighbour: 'Haftarah: Ashkenazim' },
  { k: '3-shmot-haftarah-sephardim', f: 'b133-3-shmot-haftarah-sephardim-cm.txt', bytes: 46891, last: 1213, ends: 22,
    sha: 'a9dc4882d3eb45ba98a2bd3bbb6a764b8045bc77d872ad925abfb189f6fc9edf',
    tabs: ['R1=JER1:1-2:3'], labels: ONE, type: 'Haftarah',
    row: SHMOT, text: 'Haftarah: Sephardim', neighbour: 'Haftarah: Ashkenazim' },
  { k: '4-shmini-atzeret-haftarah-simchat-torah-israel-sephardim', f: 'b133-4-shmini-atzeret-haftarah-simchat-torah-israel-sephardim-cm.txt',
    bytes: 23186, last: 602, ends: 9, sha: 'd4e76aa34378290fd67cb2a4f2e125f435ed35c4b4cb9a8ba30f1bb78882af1c',
    tabs: ['R1=JOS1:1-1:9'], labels: ONE, type: 'Haftarah',
    row: SHMINI_ATZERET, text: 'Haftarah: Haftarat Simchat Torah-Israel: Sephardim',
    neighbour: 'Haftarah: Haftarat Simchat Torah-Israel: Ashkenazim and Chabad' },
  { k: '5-mishpatim-afternoon-trumah', f: 'b133-5-mishpatim-afternoon-trumah-cm.txt', bytes: 23851, last: 626, ends: 16,
    sha: '38a7e98ed36714a07d76249db0c026f8cd780a048e883ad811bd4e245c1f6e35',
    tabs: ['KOHEN=EXO25:1-25:5', 'LEVI=EXO25:6-25:9', 'SHLISHI=EXO25:10-25:16'], labels: THREE, type: 'Torah',
    row: MISHPATIM26, text: "Shabbat afternoon (T'rumah)", neighbour: 'Weekday' },
  { k: '6-nasso-afternoon-bhaalotcha', f: 'b133-6-nasso-afternoon-bhaalotcha-cm.txt', bytes: 26168, last: 676, ends: 14,
    sha: 'c76c39d621ee099e756ae545797088ff74374c5d76e18586fd8752f425d0ed67',
    tabs: ['KOHEN=NUM8:1-8:4', 'LEVI=NUM8:5-8:9', 'SHLISHI=NUM8:10-8:14'], labels: THREE, type: 'Torah',
    row: NASSO, text: "Shabbat afternoon (B'ha'alotcha)", neighbour: 'Weekday (Num 4:21-4:33)' },
  { k: '7-shmot-afternoon-vaeira', f: 'b133-7-shmot-afternoon-vaeira-cm.txt', bytes: 26843, last: 691, ends: 12,
    sha: 'fdb8ddd3fdf047782b52ca1ae40b0547306391a2eafb2738ba61370402658399',
    tabs: ['KOHEN=EXO6:2-6:5', 'LEVI=EXO6:6-6:9', 'SHLISHI=EXO6:10-6:13'], labels: THREE, type: 'Torah',
    row: SHMOT, text: "Shabbat afternoon (Va'eira)", neighbour: 'Weekday' },
  { k: '8-mishpatim-triennial-year1', f: 'b133-8-mishpatim-triennial-year1-cm.txt', bytes: 78186, last: 2032, ends: 44,
    sha: '54e8706806dcc644581ef88e06e6ba100f98148573d2ee9b9150f0f09eeab11d',
    tabs: ['KOHEN=EXO21:1-21:6', 'LEVI=EXO21:7-21:11', 'SHLISHI=EXO21:12-21:19', 'REVII=EXO21:20-21:27', 'CHAMISHI=EXO21:28-21:32',
      'SHISHI=EXO21:33-21:36', 'SHVII=EXO21:37-22:3', 'MAFTIR=EXO21:37-22:3'],
    labels: ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir'], type: 'Torah',
    row: MISHPATIM27, text: 'Shabbat Triennial year 1', neighbour: 'Weekday' },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => line(c.row.iso, c.row.label, c.text, c.row.cycle, c.row.loc);
const at = (o: number) => pickerRange(absFromIso(DAY), o);
const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const rowsIn = (o: number, loc: Locale) => { const r = at(o); return pickerRows(r.from, r.to, loc, 'all').map((x) => `${x.label} ${x.dates}`); };

describe('b133: phase 2, eight readings whole in Common Melody', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k} opens the tabs its Details and tab row show, from a row whose groups list the lines its picker shot shows`, () => {
      const gs = rowOf(c.row.iso, c.row.label, c.row.cycle, c.row.loc).groups.map((g) => [g.title, ...g.items.map((i) => i.label)]);
      expect(gs).toEqual(c.row.shown);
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
  it('positive control: the eight goldens are eight different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('the range and rows each pick was made in, from capture day 2026-12-13 (pinned, not the clock); item 4 In Israel', () => {
    // the picker shots print this range
    expect(lab(at(0))).toBe(RANGE);
    for (const row of ROWS) {
      const rs = rowsIn(0, row.loc), i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} ${row.iso}`).toEqual(row.around);
    }
    // red: In Israel there is no Simchat Torah row after Sh'mini Atzeret 3-Oct-2026; the Diaspora has one
    expect(rowsIn(0, 'israel').some((r) => r.startsWith('Simchat Torah 4-Oct-2026'))).toBe(false);
    expect(rowsIn(0, 'diaspora')).toContain('Simchat Torah 4-Oct-2026');
    // red: the day before shows another default range
    expect(lab(pickerRange(absFromIso('2026-12-12'), 0))).not.toBe(RANGE);
  });
  it('red: item 4\'s line is an Israel line only (the Diaspora Sh\'mini Atzeret row has no Simchat Torah-Israel Haftarah)', () => {
    const d = rowOf(SHMINI_ATZERET.iso, SHMINI_ATZERET.label, 0, 'diaspora').groups.flatMap((g) => g.items.map((i) => i.label));
    expect(d).not.toContain('Haftarah: Haftarat Simchat Torah-Israel: Sephardim');
  });
  it('the cycle dropdown: item 8\'s line exists only with "Triennial reading - year 1"', () => {
    for (const cy of [0, 2, 3] as const) expect(rowOf(MISHPATIM27.iso, MISHPATIM27.label, cy).groups[0].items.map((i) => i.label), `cycle ${cy}`).not.toContain('Shabbat Triennial year 1');
  });
  it('red: a golden against another melody or a neighbour line is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), g = golden(c.f);
      for (const other of [SPIRO, BINDER]) {
        const s = styleOf(o, other);
        expect(s.name.trim(), c.k).toBe(other);
        expect(play(o, s) === g, `${c.k} in ${other}`).toBe(false);
      }
      const n = line(c.row.iso, c.row.label, c.neighbour, c.row.cycle, c.row.loc);
      expect(play(n) === g, `${c.k} vs ${c.neighbour}`).toBe(false);
    }
    // the gate's own comparison goes red on a one-byte change
    const c8 = caseOf('8-mishpatim-triennial-year1'), call = play(optOf(c8)), g8 = golden(c8.f);
    const flipped = call.slice(0, 60000) + (call[60000] === 'A' ? 'B' : 'A') + call.slice(60001);
    expect(report(call, g8)).toBe('byte-identical');
    expect(report(flipped, g8)).not.toBe('byte-identical');
  });
  it('the same verses from another row sing the golden too: Mishpatim 2027\'s afternoon (T\'rumah) is item 5', () => {
    const c5 = caseOf('5-mishpatim-afternoon-trumah');
    const o = line(MISHPATIM27.iso, MISHPATIM27.label, "Shabbat afternoon (T'rumah)", 1, 'diaspora');
    expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).toEqual(c5.tabs);
    expect(play(o)).toBe(golden(c5.f));
  });
}, 600000);
