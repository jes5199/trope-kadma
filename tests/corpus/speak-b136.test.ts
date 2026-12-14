// THE b136 GATE (reference batch 136, 2026-12-13: tt-handoff/shots/b136/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b136-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in "Ashkenazic -
// Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is Verified in Common
// Melody too. TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab ticked, toolbar Play
// from the first tab's w1 to the end, one speak call each, Diaspora.
// Every catalogue item is opened from the picker row and line *-picker.png shows (rowOptions, Details = our tabs, *-top.png =
// the tab row). Capture day 2026-12-13 (pinned, not the clock): the default range 23-Nov.-2025..2-Jan.-2028 for all four;
// item 4 on "Triennial reading - year 2" (the row selected first, then the cycle). Items 1, 2 and 7 as b64: Readings >
// Custom readings, type Torah, Rishon only (*-dialog.png), unnamed, not saved, opened, toolbar Play from w1.
//   1  Custom Torah, Rishon = DEU30:3-30:3                                                             3,166 B  marks 0..83
//   2  Custom Torah, Rishon = DEU31:9-31:10                                                            5,065 B  marks 0..131
//   3  D'varim 18-Jul-2026 "Shabbat afternoon (Va'etchanan)" (Deut 3:23-4:8 in three); the list's
//      THIRD line, below "Shabbat - Sheni at v1:11" (b136-3-picker.png, as b83-1)                    39,685 B  marks 0..1045
//   4  Acharei 1-May-2027 "Shabbat Triennial year 2" (Lev 17:1-18:30 in seven, Maftir 18:26-30)    103,449 B  marks 0..2649
//   5  Shavuot 22/23-May-2026 "Day 2 (Shabbat)" (Deut 14:22-16:17 in seven, Maftir Num 28:26-31)  141,376 B  marks 0..3666
//   6  Pesach 2026 "Haftarah: Pesach Shabbat Chol HaMoed (Some - EZE36:37-37:14)" (two sections)     39,404 B  marks 0..1032
//   7  Custom Torah, Rishon = NUM29:31-29:32                                                           3,590 B  marks 0..94
// Results: docs/OBSERVED.md "reference batch 136".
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
/** The classic Custom readings form's Open, unnamed, type Torah, Rishon only (b136-1, -2, -7-dialog.png). */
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
const RANGE = '23-Nov.-2025..2-Jan.-2028';
/** A picker shot: the row, its lines (`shown`, or a scrolled run of the flattened list), and the left list's rows (`around`, the row at `at`). */
type Row = { iso: string; label: string; cycle: Cycle; loc: Locale; shown?: string[][]; scrolled?: string[]; around: string[]; at: number };
// b136-3-picker.png: Korach to Shoftim 2026
const DVARIM: Row = { iso: '2026-07-18', label: "D'varim", cycle: 0, loc: 'diaspora',
  shown: [["Torah readings (D'varim)", 'Shabbat', 'Shabbat - Sheni at v1:11', "Shabbat afternoon (Va'etchanan)", 'Weekday'],
    ["Haftarah readings (D'varim)", 'Haftarah - Eichah Melody', 'Haftarah - Standard melody']],
  around: ['Korach 20-Jun-2026', 'Chukkat+Balak 27-Jun-2026', 'Fast of Tammuz 2-Jul-2026', 'Pinchas 4-Jul-2026', 'Mattot+Masei 11-Jul-2026',
    'Rosh Chodesh Av 15-Jul-2026', "D'varim 18-Jul-2026", "Tisha B'Av 23-Jul-2026", "Va'etchanan 25-Jul-2026", 'Eikev 1-Aug-2026',
    "R'eh 8-Aug-2026", 'Rosh Chodesh Elul 13-Aug-2026/14-Aug-2026', 'Shoftim 15-Aug-2026'], at: 6 };
// b136-4-picker.png (Triennial reading - year 2): M'tzora to B'ha'alotcha 2027
const ACHAREI: Row = { iso: '2027-05-01', label: 'Acharei', cycle: 2, loc: 'diaspora',
  shown: [['Torah readings (Acharei)', 'Shabbat Triennial year 2', "Shabbat afternoon (K'doshim)", 'Weekday'],
    ['Haftarah readings (Acharei)', 'Haftarah: Ashkenazim', 'Haftarah: Sephardim']],
  around: ["M'tzora 17-Apr-2027", 'Pesach 22-Apr-2027 > 29-Apr-2027', 'Acharei 1-May-2027', 'Rosh Chodesh Iyyar 7-May-2027/8-May-2027',
    "K'doshim 8-May-2027", 'Emor 15-May-2027', "B'har 22-May-2027", "B'chukotai 29-May-2027", "B'midbar 5-Jun-2027",
    'Rosh Chodesh Sivan 6-Jun-2027', 'Shavuot 11-Jun-2027/12-Jun-2027', 'Nasso 19-Jun-2027', "B'ha'alotcha 26-Jun-2027"], at: 2 };
// b136-5-picker.png: B'har+B'chukotai to Mattot+Masei 2026
const SHAVUOT: Row = { iso: '2026-05-22', label: 'Shavuot', cycle: 0, loc: 'diaspora',
  shown: [['Torah readings (Shavuot)', 'Day 1', 'Day 2 (Shabbat)', 'Shabbat afternoon Day 2 (Nasso: Num 4:21-4:33)', 'Shabbat afternoon Day 2 (Nasso: Num 4:21-4:37)'],
    ['Haftarah readings (Shavuot)', 'Haftarah Day 1', 'Haftarah Day 2']],
  around: ["B'har+B'chukotai 9-May-2026", "B'midbar 16-May-2026", 'Rosh Chodesh Sivan 17-May-2026', 'Shavuot 22-May-2026/23-May-2026',
    'Nasso 30-May-2026', "B'ha'alotcha 6-Jun-2026", "Sh'lach 13-Jun-2026", 'Rosh Chodesh Tammuz 15-Jun-2026/16-Jun-2026', 'Korach 20-Jun-2026',
    'Chukkat+Balak 27-Jun-2026', 'Fast of Tammuz 2-Jul-2026', 'Pinchas 4-Jul-2026', 'Mattot+Masei 11-Jul-2026'], at: 3 };
// b136-6-picker.png: Ki Tissa to B'har+B'chukotai 2026; the option list scrolled down to the haftarah lines
// The three "Some" lines' labels end in a space (the catalogue's text; the request's line has it too; a shot cannot show it)
const SOME = 'Haftarah: Pesach Shabbat Chol HaMoed (Some - EZE36:37-37:14) ';
const PESACH: Row = { iso: '2026-04-02', label: 'Pesach', cycle: 0, loc: 'diaspora',
  scrolled: ['Diaspora - Day 8 (Weekday)', "Shabbat afternoon (Sh'mini)", 'Haftarah readings (Pesach)', 'Haftarah: Pesach Day 1', 'Haftarah: Pesach Day 2',
    'Haftarah: Pesach Shabbat Chol HaMoed (Most congregations)', SOME,
    'Haftarah: Pesach Shabbat Chol HaMoed (Some - EZE37:1-37:17) ', 'Haftarah: Pesach Shabbat Chol HaMoed (Some - EZE36:37-37:17) ',
    'Haftarah: Pesach Day 7 - Diaspora', 'Haftarah: Pesach Day 8', 'Megillah readings (Pesach)', 'Shir HaShirim'],
  around: ['Ki Tissa 7-Mar-2026', "Vayakhel+P'kudei 14-Mar-2026", 'Rosh Chodesh Nisan 19-Mar-2026', 'Vayikra 21-Mar-2026', 'Tzav 28-Mar-2026',
    'Pesach 2-Apr-2026 > 9-Apr-2026', "Sh'mini 11-Apr-2026", 'Rosh Chodesh Iyyar 17-Apr-2026/18-Apr-2026', "Tazria+M'tzora 18-Apr-2026",
    "Acharei+K'doshim 25-Apr-2026", 'Emor 2-May-2026', "B'har+B'chukotai 9-May-2026"], at: 5 };
const ROWS = [DVARIM, ACHAREI, SHAVUOT, PESACH];

type Case = { k: string; f: string; bytes: number; last: number; ends: number; sha: string; tabs: string[]; labels: string[]; type: 'Torah' | 'Haftarah';
  /** a catalogue item: its row and line, and a line of the same row to sing instead */
  row?: Row; text?: string; neighbour?: string;
  /** a custom item: its Rishon range, and the range one verse longer */
  range?: string; longer?: string };
const THREE = ['Rishon', 'Sheini', 'Shlishi'], SEVEN = ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir'];
const CASES: Case[] = [
  { k: '1-custom-deu30_3', f: 'b136-1-custom-deu30_3-cm.txt', bytes: 3166, last: 83, ends: 1,
    sha: '1be787d2b11bb471dc5317dc4cf5a646b3edaa79709824dc6cc4bbe1fc5a81f6',
    tabs: ['KOHEN=DEU30:3-30:3'], labels: ['Rishon'], type: 'Torah', range: 'DEU30:3-30:3', longer: 'DEU30:3-30:4' },
  { k: '2-custom-deu31_9-10', f: 'b136-2-custom-deu31_9-10-cm.txt', bytes: 5065, last: 131, ends: 2,
    sha: '982c8e129b65cf9d58d931543321dd04e09b8f548230520c821c9668660f8152',
    tabs: ['KOHEN=DEU31:9-31:10'], labels: ['Rishon'], type: 'Torah', range: 'DEU31:9-31:10', longer: 'DEU31:9-31:11' },
  { k: '3-dvarim-afternoon-vaetchanan', f: 'b136-3-dvarim-afternoon-vaetchanan-cm.txt', bytes: 39685, last: 1045, ends: 15,
    sha: 'c1356c27f601f2458ab22932069a87be04d6a93dcda942901b098b44509039d6',
    tabs: ['KOHEN=DEU3:23-3:25', 'LEVI=DEU3:26-4:4', 'SHLISHI=DEU4:5-4:8'], labels: THREE, type: 'Torah',
    row: DVARIM, text: "Shabbat afternoon (Va'etchanan)", neighbour: 'Shabbat - Sheni at v1:11' },
  { k: '4-acharei-2027-triennial-2', f: 'b136-4-acharei-2027-triennial-2-cm.txt', bytes: 103449, last: 2649, ends: 51,
    sha: '82bf2e0497de2a55fcdd105c4151dc2081f0a2a694a7b6d5f7950e3abb8ef092',
    tabs: ['KOHEN=LEV17:1-17:7', 'LEVI=LEV17:8-17:12', 'SHLISHI=LEV17:13-17:16', 'REVII=LEV18:1-18:5', 'CHAMISHI=LEV18:6-18:21',
      'SHISHI=LEV18:22-18:25', 'SHVII=LEV18:26-18:30', 'MAFTIR=LEV18:26-18:30'], labels: SEVEN, type: 'Torah',
    row: ACHAREI, text: 'Shabbat Triennial year 2', neighbour: "Shabbat afternoon (K'doshim)" },
  { k: '5-shavuot-day2-shabbat', f: 'b136-5-shavuot-day2-shabbat-cm.txt', bytes: 141376, last: 3666, ends: 54,
    sha: '2c9bd7979240a5860c910136274c503150fbfae04a65858862b0156dcf364ed5',
    tabs: ['KOHEN=DEU14:22-14:29', 'LEVI=DEU15:1-15:18', 'SHLISHI=DEU15:19-15:23', 'REVII=DEU16:1-16:3', 'CHAMISHI=DEU16:4-16:8',
      'SHISHI=DEU16:9-16:12', 'SHVII=DEU16:13-16:17', 'MAFTIR=NUM28:26-28:31'], labels: SEVEN, type: 'Torah',
    row: SHAVUOT, text: 'Day 2 (Shabbat)', neighbour: 'Day 1' },
  { k: '6-pesach-haftarah-chm-some', f: 'b136-6-pesach-haftarah-chm-some-cm.txt', bytes: 39404, last: 1032, ends: 16,
    sha: 'cf3f1947a36deb049eb5b0736a0dcb7b9395834e5ced27645b1714b135f7cf66',
    tabs: ['R1=EZE36:37-36:38', 'R2=EZE37:1-37:14'], labels: ['Section 1', 'Section 2'], type: 'Haftarah',
    row: PESACH, text: SOME, neighbour: 'Haftarah: Pesach Shabbat Chol HaMoed (Some - EZE36:37-37:17) ' },
  { k: '7-custom-num29_31-32', f: 'b136-7-custom-num29_31-32-cm.txt', bytes: 3590, last: 94, ends: 2,
    sha: 'c89f856853f0820ee66558af4ebfe51e94842616b54a0808e36d40c61ece4dd5',
    tabs: ['KOHEN=NUM29:31-29:32'], labels: ['Rishon'], type: 'Torah', range: 'NUM29:31-29:32', longer: 'NUM29:31-29:33' },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => (c.range ? custom(c.range) : line(c.row!.iso, c.row!.label, c.text!, c.row!.cycle, c.row!.loc));
const at = (o: number) => pickerRange(absFromIso(DAY), o);
const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const rowsIn = (o: number, loc: Locale = 'diaspora') => { const r = at(o); return pickerRows(r.from, r.to, loc, 'all').map((x) => `${x.label} ${x.dates}`); };
const groupsOf = (row: Row) => rowOf(row.iso, row.label, row.cycle, row.loc).groups.map((g) => [g.title, ...g.items.map((i) => i.label)]);

describe('b136: phase 2, seven readings whole in Common Melody', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k} opens the tabs its Details and tab row show${c.row ? ', from a row whose groups list the lines its picker shot shows' : ''}`, () => {
      if (c.row?.shown) expect(groupsOf(c.row)).toEqual(c.row.shown);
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
  it('the range and rows each pick was made in, from capture day 2026-12-13 (pinned, not the clock)', () => {
    expect(lab(at(0))).toBe(RANGE);
    const rs = rowsIn(0);
    for (const row of ROWS) {
      const i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} ${row.iso}`).toEqual(row.around);
    }
    // red: the day before shows another range
    expect(lab(pickerRange(absFromIso('2026-12-12'), 0))).not.toBe(RANGE);
  });
  it("item 3: D'varim's list is Shabbat, \"Shabbat - Sheni at v1:11\", the afternoon, Weekday (b136-3-picker.png); the second line opens something else", () => {
    const torah = groupsOf(DVARIM)[0];
    expect(torah.indexOf("Shabbat afternoon (Va'etchanan)")).toBe(3);
    expect(torah.indexOf('Shabbat - Sheni at v1:11')).toBe(2);
    // red: the list without the extra line, or with it after the afternoon, is not the shot's
    expect(torah).not.toEqual(["Torah readings (D'varim)", 'Shabbat', "Shabbat afternoon (Va'etchanan)", 'Weekday']);
    expect(torah).not.toEqual(["Torah readings (D'varim)", 'Shabbat', "Shabbat afternoon (Va'etchanan)", 'Shabbat - Sheni at v1:11', 'Weekday']);
    // the extra line is the only difference from its neighbour rows' lists (Va'etchanan has no such line)
    expect(groupsOf({ ...DVARIM, iso: '2026-07-25', label: "Va'etchanan" })[0]).not.toContain('Shabbat - Sheni at v1:11');
    const sheni = line(DVARIM.iso, DVARIM.label, 'Shabbat - Sheni at v1:11');
    expect(tabParts(sheni)[0].raw.startsWith('DEU1:1-')).toBe(true);
  });
  it('the cycle dropdown: item 4\'s line exists only with "Triennial reading - year 2"', () => {
    for (const cy of [0, 1, 3] as const) {
      expect(rowOf(ACHAREI.iso, ACHAREI.label, cy).groups[0].items.map((i) => i.label), `cycle ${cy}`).not.toContain('Shabbat Triennial year 2');
    }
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
    const c5 = caseOf('5-shavuot-day2-shabbat'), call = play(optOf(c5)), g5 = golden(c5.f);
    const flipped = call.slice(0, 60000) + (call[60000] === 'A' ? 'B' : 'A') + call.slice(60001);
    expect(report(call, g5)).toBe('byte-identical');
    expect(report(flipped, g5)).not.toBe('byte-identical');
  });
}, 600000);
