// THE b137 GATE (reference batch 137, 2026-12-14: tt-handoff/shots/b137/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b137-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in "Ashkenazic -
// Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is Verified in Common
// Melody too. TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab ticked, toolbar Play
// from the first tab's w1 to the end, one speak call each, Diaspora.
// Every catalogue item is opened from the picker row and line *-picker.png shows (rowOptions, Details = our tabs, *-top.png =
// the tab row). Capture day 2026-12-14 (pinned, not the clock): the default range 24-Nov.-2025..3-Jan.-2028 for all three
// (the reference: it moved one day with the date); item 9 on "Triennial reading - year 3" (the row selected first, then the
// cycle). Items 1-3 and 5-8 as b64: Readings > Custom readings, type Torah, Rishon only (*-dialog.png), unnamed, not saved,
// opened, toolbar Play from w1.
//   1  Custom Torah, Rishon = NUM29:22-29:23                                                           3,665 B  marks 0..96
//   2  Custom Torah, Rishon = LEV16:24-16:25                                                           3,878 B  marks 0..99
//   3  Custom Torah, Rishon = LEV16:26-16:26                                                           2,415 B  marks 0..59
//   4  Pesach 2026 "Haftarah: Pesach Shabbat Chol HaMoed (Some - EZE37:1-37:17)" (one section)        40,585 B  marks 0..1061
//   5  Custom Torah, Rishon = LEV18:25-18:26                                                           3,997 B  marks 0..101
//   6  Custom Torah, Rishon = LEV19:3-19:3                                                             1,603 B  marks 0..38
//   7  Custom Torah, Rishon = LEV18:21-18:22                                                           3,196 B  marks 0..82
//   8  Custom Torah, Rishon = NUM19:13-19:13                                                           4,436 B  marks 0..115
//   9  B'har+B'chukotai 9-May-2026 "Shabbat Triennial year 3" (Lev 27 in seven, Maftir 27:32-34)     78,685 B  marks 0..2039
//  10  Ki Teitzei 22-Aug-2026 "Shabbat afternoon (Ki Tavo)" (Deut 26:1-15 in three)                    44,723 B  marks 0..1175
// Results: docs/OBSERVED.md "reference batch 137".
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
/** The classic Custom readings form's Open, unnamed, type Torah, Rishon only (b137-1, -2, -3, -5, -6, -7, -8-dialog.png). */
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
const RANGE = '24-Nov.-2025..3-Jan.-2028';
const RANGE_B136 = '23-Nov.-2025..2-Jan.-2028';
/** A picker shot: the row, its lines (`shown`, or a scrolled run of the flattened list), and the left list's rows (`around`, the row at `at`). */
type Row = { iso: string; label: string; cycle: Cycle; loc: Locale; shown?: string[][]; scrolled?: string[]; around: string[]; at: number };
// b137-4-picker.png: Ki Tissa to B'har+B'chukotai 2026; the option list scrolled down to the haftarah lines
// The three "Some" lines' labels end in a space (the catalogue's text; the request's line has it too; a shot cannot show it)
const SOME = 'Haftarah: Pesach Shabbat Chol HaMoed (Some - EZE37:1-37:17) ';
const PESACH: Row = { iso: '2026-04-02', label: 'Pesach', cycle: 0, loc: 'diaspora',
  scrolled: ['Diaspora - Day 8 (Weekday)', "Shabbat afternoon (Sh'mini)", 'Haftarah readings (Pesach)', 'Haftarah: Pesach Day 1', 'Haftarah: Pesach Day 2',
    'Haftarah: Pesach Shabbat Chol HaMoed (Most congregations)', 'Haftarah: Pesach Shabbat Chol HaMoed (Some - EZE36:37-37:14) ',
    SOME, 'Haftarah: Pesach Shabbat Chol HaMoed (Some - EZE36:37-37:17) ',
    'Haftarah: Pesach Day 7 - Diaspora', 'Haftarah: Pesach Day 8', 'Megillah readings (Pesach)', 'Shir HaShirim'],
  around: ['Ki Tissa 7-Mar-2026', "Vayakhel+P'kudei 14-Mar-2026", 'Rosh Chodesh Nisan 19-Mar-2026', 'Vayikra 21-Mar-2026', 'Tzav 28-Mar-2026',
    'Pesach 2-Apr-2026 > 9-Apr-2026', "Sh'mini 11-Apr-2026", 'Rosh Chodesh Iyyar 17-Apr-2026/18-Apr-2026', "Tazria+M'tzora 18-Apr-2026",
    "Acharei+K'doshim 25-Apr-2026", 'Emor 2-May-2026', "B'har+B'chukotai 9-May-2026"], at: 5 };
// b137-9-picker.png (Triennial reading - year 3): B'har+B'chukotai to Mattot+Masei 2026
const BHAR: Row = { iso: '2026-05-09', label: "B'har+B'chukotai", cycle: 3, loc: 'diaspora',
  shown: [["Torah readings (B'har+B'chukotai)", 'Shabbat Triennial year 3', "Shabbat afternoon (B'midbar)", 'Weekday'],
    ["Haftarah readings (B'har+B'chukotai)", 'Haftarah']],
  around: ["B'har+B'chukotai 9-May-2026", "B'midbar 16-May-2026", 'Rosh Chodesh Sivan 17-May-2026', 'Shavuot 22-May-2026/23-May-2026',
    'Nasso 30-May-2026', "B'ha'alotcha 6-Jun-2026", "Sh'lach 13-Jun-2026", 'Rosh Chodesh Tammuz 15-Jun-2026/16-Jun-2026', 'Korach 20-Jun-2026',
    'Chukkat+Balak 27-Jun-2026', 'Fast of Tammuz 2-Jul-2026', 'Pinchas 4-Jul-2026', 'Mattot+Masei 11-Jul-2026'], at: 0 };
// b137-10-picker.png: Va'etchanan to Sukkot 2026
const KITEITZEI: Row = { iso: '2026-08-22', label: 'Ki Teitzei', cycle: 0, loc: 'diaspora',
  shown: [['Torah readings (Ki Teitzei)', 'Shabbat', 'Shabbat afternoon (Ki Tavo)', 'Weekday'],
    ['Haftarah readings (Ki Teitzei)', 'Haftarah', "Haftarah for 14th of Elul (with R'eh Haftarah - some congregations)"]],
  around: ["Va'etchanan 25-Jul-2026", 'Eikev 1-Aug-2026', "R'eh 8-Aug-2026", 'Rosh Chodesh Elul 13-Aug-2026/14-Aug-2026', 'Shoftim 15-Aug-2026',
    'Ki Teitzei 22-Aug-2026', 'Ki Tavo 29-Aug-2026', 'Nitzavim+Vayeilech 5-Sep-2026', 'Rosh Hashanah 12-Sep-2026/13-Sep-2026',
    'Fast of Gedalia 14-Sep-2026', "Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026', "V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026",
    'Sukkot 26-Sep-2026 > 1-Oct-2026'], at: 5 };
const ROWS = [PESACH, BHAR, KITEITZEI];

type Case = { k: string; f: string; bytes: number; last: number; ends: number; sha: string; tabs: string[]; labels: string[]; type: 'Torah' | 'Haftarah';
  /** a catalogue item: its row and line, and a line of the same row to sing instead */
  row?: Row; text?: string; neighbour?: string;
  /** a custom item: its Rishon range, and the range one verse longer */
  range?: string; longer?: string };
const THREE = ['Rishon', 'Sheini', 'Shlishi'], SEVEN = ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir'];
const cust = (k: string, f: string, bytes: number, last: number, ends: number, sha: string, range: string, longer: string): Case =>
  ({ k, f, bytes, last, ends, sha, tabs: [`KOHEN=${range}`], labels: ['Rishon'], type: 'Torah', range, longer });
const CASES: Case[] = [
  cust('1-custom-num29_22-23', 'b137-1-custom-num29_22-23-cm.txt', 3665, 96, 2,
    'da7cb9c45097bfe4eb0fd0939de6c27413f5456f2ed67406a60c9cc929a8f5cc', 'NUM29:22-29:23', 'NUM29:22-29:24'),
  cust('2-custom-lev16_24-25', 'b137-2-custom-lev16_24-25-cm.txt', 3878, 99, 2,
    'd4e7c60165670e9c86456561ab280493640aa89365aa5abe797bd4e9af11d618', 'LEV16:24-16:25', 'LEV16:24-16:26'),
  cust('3-custom-lev16_26', 'b137-3-custom-lev16_26-cm.txt', 2415, 59, 1,
    'b91c85aa79292d4d0a3bc2a4c7bf3ef5c927d7a457bfb7b654a46f30183c13e2', 'LEV16:26-16:26', 'LEV16:26-16:27'),
  { k: '4-pesach-haftarah-chm-some-eze37', f: 'b137-4-pesach-haftarah-chm-some-eze37-cm.txt', bytes: 40585, last: 1061, ends: 17,
    sha: '8d838346223b957e7a504b4f4f449537b3874edfb4c3794cf3b2f0e8345178ad',
    tabs: ['R1=EZE37:1-37:17'], labels: ['Section 1'], type: 'Haftarah',
    row: PESACH, text: SOME, neighbour: 'Haftarah: Pesach Shabbat Chol HaMoed (Some - EZE36:37-37:17) ' },
  cust('5-custom-lev18_25-26', 'b137-5-custom-lev18_25-26-cm.txt', 3997, 101, 2,
    '24563e1739e920950d8f1dd0c35fd315b61d1c8a3e33d5b69805023f9cc867d5', 'LEV18:25-18:26', 'LEV18:25-18:27'),
  cust('6-custom-lev19_3', 'b137-6-custom-lev19_3-cm.txt', 1603, 38, 1,
    '379366ca72d3165868f0627ce93542de22d26de3e78a5146710982237ab48b59', 'LEV19:3-19:3', 'LEV19:3-19:4'),
  cust('7-custom-lev18_21-22', 'b137-7-custom-lev18_21-22-cm.txt', 3196, 82, 2,
    '6e15f8e4d20ecab38433e4424fef576bd53e88608a0b3fd404301c1d203a998a', 'LEV18:21-18:22', 'LEV18:21-18:23'),
  cust('8-custom-num19_13', 'b137-8-custom-num19_13-cm.txt', 4436, 115, 1,
    '732abed1b8d933d6800d4e6032302bb4948e4403cba5fcc28199f3b2c1aad373', 'NUM19:13-19:13', 'NUM19:13-19:14'),
  { k: '9-bhar-bchukotai-triennial-3', f: 'b137-9-bhar-bchukotai-triennial-3-cm.txt', bytes: 78685, last: 2039, ends: 37,
    sha: '23a93238b520985371c28f3d00d9600d0fadf442526d18b13b365de2cfb80938',
    tabs: ['KOHEN=LEV27:1-27:4', 'LEVI=LEV27:5-27:8', 'SHLISHI=LEV27:9-27:15', 'REVII=LEV27:16-27:21', 'CHAMISHI=LEV27:22-27:25',
      'SHISHI=LEV27:26-27:28', 'SHVII=LEV27:29-27:34', 'MAFTIR=LEV27:32-27:34'], labels: SEVEN, type: 'Torah',
    row: BHAR, text: 'Shabbat Triennial year 3', neighbour: "Shabbat afternoon (B'midbar)" },
  { k: '10-ki-teitzei-afternoon-kitavo', f: 'b137-10-ki-teitzei-afternoon-kitavo-cm.txt', bytes: 44723, last: 1175, ends: 15,
    sha: 'ecd5c397fbc664de7e8b0c437b958179e589000e505288c28782cff65296be3d',
    tabs: ['KOHEN=DEU26:1-26:3', 'LEVI=DEU26:4-26:11', 'SHLISHI=DEU26:12-26:15'], labels: THREE, type: 'Torah',
    row: KITEITZEI, text: 'Shabbat afternoon (Ki Tavo)', neighbour: 'Weekday' },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => (c.range ? custom(c.range) : line(c.row!.iso, c.row!.label, c.text!, c.row!.cycle, c.row!.loc));
const at = (o: number) => pickerRange(absFromIso(DAY), o);
const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const rowsIn = (o: number, loc: Locale = 'diaspora') => { const r = at(o); return pickerRows(r.from, r.to, loc, 'all').map((x) => `${x.label} ${x.dates}`); };
const groupsOf = (row: Row) => rowOf(row.iso, row.label, row.cycle, row.loc).groups.map((g) => [g.title, ...g.items.map((i) => i.label)]);

describe('b137: phase 2, ten readings whole in Common Melody', () => {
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
  it('positive control: the ten goldens are ten different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('the range and rows each pick was made in, from capture day 2026-12-14 (pinned, not the clock): 24-Nov.-2025..3-Jan.-2028', () => {
    expect(lab(at(0))).toBe(RANGE);
    const rs = rowsIn(0);
    for (const row of ROWS) {
      const i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} ${row.iso}`).toEqual(row.around);
    }
    // the reference: the range moved one day with the date. Red: the day before (b136's capture day) shows b136's range, not this one
    expect(lab(pickerRange(absFromIso('2026-12-13'), 0))).toBe(RANGE_B136);
    expect(RANGE_B136).not.toBe(RANGE);
    expect(lab(pickerRange(absFromIso('2026-12-15'), 0))).not.toBe(RANGE);
  });
  it('the cycle dropdown: item 9\'s line exists only with "Triennial reading - year 3"', () => {
    for (const cy of [0, 1, 2] as const) {
      expect(rowOf(BHAR.iso, BHAR.label, cy).groups[0].items.map((i) => i.label), `cycle ${cy}`).not.toContain('Shabbat Triennial year 3');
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
    const c9 = caseOf('9-bhar-bchukotai-triennial-3'), call = play(optOf(c9)), g9 = golden(c9.f);
    const flipped = call.slice(0, 40000) + (call[40000] === 'A' ? 'B' : 'A') + call.slice(40001);
    expect(report(call, g9)).toBe('byte-identical');
    expect(report(flipped, g9)).not.toBe('byte-identical');
  });
}, 600000);
