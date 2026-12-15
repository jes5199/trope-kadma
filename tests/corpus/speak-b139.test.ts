// THE b139 GATE (reference batch 139, reference #53072, 2026-12-14: tt-handoff/shots/b139/README.txt, SHA256SUMS verified (37 files);
// copies in tests/fixtures/golden/b139-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in
// "Ashkenazic - Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is
// Verified in Common Melody too. TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab
// ticked, toolbar Play from the first tab's w1 to the end, one speak call each.
// Every item is opened from the picker row and line *-picker.png shows (rowOptions, Details = our tabs, *-top.png = the tab
// row). On capture day 2026-12-14 (pinned, not the clock) the default range is 24-Nov.-2025..3-Jan.-2028 (items 1-3); item 4
// at -1 year (7-Dec.-2024..16-Jan.-2027), item 5 at -25 years (2-Dec.-2000..11-Jan.-2003; the reference checked the header
// against range5.png first, a trial run having dropped one click and landed on the -24 years range). Items 3-5: the row
// selected first, then the cycle. Item 1 In Israel, the rest Diaspora.
//   1  In Israel: Sh'mini Atzeret 3-Oct-2026 "Haftarah: Haftarat Simchat Torah-Israel: Ashkenazim and Chabad"
//      (one section, Jos 1:1-18)                                                                     48,417 B  marks 0..1253
//   2  Mattot+Masei 11-Jul-2026 "Haftarah: Most Ashkenazim" (Jer 2:4-28, Jer 3:4; two sections)        53,821 B  marks 0..1395
//   3  Chukkat+Balak 27-Jun-2026 "Shabbat Triennial year 3" (Num 22:39-25:9 in seven, Maftir 25:7-9)  135,818 B  marks 0..3482
//   4  Chukkat 5-Jul-2025 (-1 year) "Shabbat Triennial year 2" (Num 20:22-22:1 in seven,
//      Maftir 21:34-22:1)                                                                             99,323 B  marks 0..2553
//   5  Chukkat 30-Jun-2001 (-25 years) "Shabbat Triennial year 2" (Num 21:11-22:1 in seven,
//      Maftir 21:34-22:1): the same option as item 4 in another year, with other verses               58,542 B  marks 0..1519
// Results: docs/OBSERVED.md "reference batch 139".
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

const DAY = '2026-12-14';
const RANGES: Record<number, string> = { 0: '24-Nov.-2025..3-Jan.-2028', [-1]: '7-Dec.-2024..16-Jan.-2027', [-25]: '2-Dec.-2000..11-Jan.-2003' };
/** A picker shot: the row, its lines (`shown`), and the left list's rows (`around`, the row at `at`). */
type Row = { iso: string; label: string; cycle: Cycle; loc: Locale; offset: 0 | -1 | -25; shown: string[][]; around: string[]; at: number };
// b139-1-picker.png (In Israel): Ki Teitzei to Rosh Chodesh Heshvan 2026 (no Simchat Torah row in Israel)
const SHMINI: Row = { iso: '2026-10-03', label: "Sh'mini Atzeret", cycle: 0, loc: 'israel', offset: 0,
  shown: [["Torah readings (Sh'mini Atzeret)", 'Israel (Simchat Torah)', "Israel Shabbat afternoon (B'reisheet)"],
    ["Haftarah readings (Sh'mini Atzeret)", 'Haftarah: Haftarat Simchat Torah-Israel: Ashkenazim and Chabad',
      'Haftarah: Haftarat Simchat Torah-Israel: Sephardim']],
  around: ['Ki Teitzei 22-Aug-2026', 'Ki Tavo 29-Aug-2026', 'Nitzavim+Vayeilech 5-Sep-2026', 'Rosh Hashanah 12-Sep-2026/13-Sep-2026',
    'Fast of Gedalia 14-Sep-2026', "Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026', "V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026",
    'Sukkot 26-Sep-2026 > 1-Oct-2026', 'Hoshana Rabbah 2-Oct-2026', "Sh'mini Atzeret 3-Oct-2026", "B'reisheet 10-Oct-2026",
    'Rosh Chodesh Heshvan 11-Oct-2026/12-Oct-2026'], at: 10 };
// b139-2-, -3-picker.png: Korach to Shoftim 2026 (the same scroll)
const NUM26 = ['Korach 20-Jun-2026', 'Chukkat+Balak 27-Jun-2026', 'Fast of Tammuz 2-Jul-2026', 'Pinchas 4-Jul-2026', 'Mattot+Masei 11-Jul-2026',
  'Rosh Chodesh Av 15-Jul-2026', "D'varim 18-Jul-2026", "Tisha B'Av 23-Jul-2026", "Va'etchanan 25-Jul-2026", 'Eikev 1-Aug-2026',
  "R'eh 8-Aug-2026", 'Rosh Chodesh Elul 13-Aug-2026/14-Aug-2026', 'Shoftim 15-Aug-2026'];
const MATTOT: Row = { iso: '2026-07-11', label: 'Mattot+Masei', cycle: 0, loc: 'diaspora', offset: 0,
  shown: [['Torah readings (Mattot+Masei)', 'Shabbat', "Shabbat afternoon (D'varim)", 'Weekday'],
    ['Haftarah readings (Mattot+Masei)', 'Haftarah: Most Ashkenazim', 'Haftarah: Sephardim']],
  around: NUM26, at: 4 };
const CHUKKAT_BALAK: Row = { iso: '2026-06-27', label: 'Chukkat+Balak', cycle: 3, loc: 'diaspora', offset: 0,
  shown: [['Torah readings (Chukkat+Balak)', 'Shabbat Triennial year 3', 'Shabbat afternoon (Pinchas)', 'Weekday'],
    ['Haftarah readings (Chukkat+Balak)', 'Haftarah']],
  around: NUM26, at: 1 };
// b139-4-picker.png (-1 year) and b139-5-picker.png (-25 years): Nasso to Va'etchanan, Chukkat and Balak apart
const CHUKKAT_SHOWN = [['Torah readings (Chukkat)', 'Shabbat Triennial year 2', 'Shabbat afternoon (Balak)', 'Weekday'], ['Haftarah readings (Chukkat)', 'Haftarah']];
const CHUKKAT25: Row = { iso: '2025-07-05', label: 'Chukkat', cycle: 2, loc: 'diaspora', offset: -1, shown: CHUKKAT_SHOWN,
  around: ['Nasso 7-Jun-2025', "B'ha'alotcha 14-Jun-2025", "Sh'lach 21-Jun-2025", 'Rosh Chodesh Tammuz 26-Jun-2025/27-Jun-2025', 'Korach 28-Jun-2025',
    'Chukkat 5-Jul-2025', 'Balak 12-Jul-2025', 'Fast of Tammuz 13-Jul-2025', 'Pinchas 19-Jul-2025', 'Mattot+Masei 26-Jul-2025',
    "D'varim 2-Aug-2025", "Tisha B'Av 3-Aug-2025", "Va'etchanan 9-Aug-2025"], at: 5 };
const CHUKKAT01: Row = { iso: '2001-06-30', label: 'Chukkat', cycle: 2, loc: 'diaspora', offset: -25, shown: CHUKKAT_SHOWN,
  around: ['Nasso 2-Jun-2001', "B'ha'alotcha 9-Jun-2001", "Sh'lach 16-Jun-2001", 'Rosh Chodesh Tammuz 21-Jun-2001/22-Jun-2001', 'Korach 23-Jun-2001',
    'Chukkat 30-Jun-2001', 'Balak 7-Jul-2001', 'Fast of Tammuz 8-Jul-2001', 'Pinchas 14-Jul-2001', 'Mattot+Masei 21-Jul-2001',
    "D'varim 28-Jul-2001", "Tisha B'Av 29-Jul-2001", "Va'etchanan 4-Aug-2001"], at: 5 };
const ROWS = [SHMINI, MATTOT, CHUKKAT_BALAK, CHUKKAT25, CHUKKAT01];

type Case = { k: string; f: string; bytes: number; last: number; ends: number; sha: string; tabs: string[]; labels: string[]; type: 'Torah' | 'Haftarah';
  row: Row; text: string; /** a line of the same row to sing instead */ neighbour: string };
const SEVEN = ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir'];
const CASES: Case[] = [
  { k: '1-shmini-atzeret-haftarah-israel', f: 'b139-1-shmini-atzeret-haftarah-israel-cm.txt', bytes: 48417, last: 1253, ends: 18,
    sha: '03804a183493136ca69cd33bb09b955c0d6556c57fc28f9f837186007e481baf',
    tabs: ['R1=JOS1:1-1:18'], labels: ['Section 1'], type: 'Haftarah',
    row: SHMINI, text: 'Haftarah: Haftarat Simchat Torah-Israel: Ashkenazim and Chabad', neighbour: 'Haftarah: Haftarat Simchat Torah-Israel: Sephardim' },
  { k: '2-mattot-masei-haftarah-most-ashkenazim', f: 'b139-2-mattot-masei-haftarah-most-ashkenazim-cm.txt', bytes: 53821, last: 1395, ends: 26,
    sha: '0d6ead35db2ed221dcdc3426ae122893986d9859e54e0631e74e8a8a21a4f5d0',
    tabs: ['R1=JER2:4-2:28', 'R2=JER3:4-3:4'], labels: ['Section 1', 'Section 2'], type: 'Haftarah',
    row: MATTOT, text: 'Haftarah: Most Ashkenazim', neighbour: 'Haftarah: Sephardim' },
  { k: '3-chukkat-balak-triennial-3', f: 'b139-3-chukkat-balak-triennial-3-cm.txt', bytes: 135818, last: 3482, ends: 70,
    sha: 'ad908c0febd0970ab3cd2c87fdc0e7bdb92e01b2b35d43706166a987e2ae51dc',
    tabs: ['KOHEN=NUM22:39-23:5', 'LEVI=NUM23:6-23:12', 'SHLISHI=NUM23:13-23:26', 'REVII=NUM23:27-23:30', 'CHAMISHI=NUM24:1-24:13',
      'SHISHI=NUM24:14-24:25', 'SHVII=NUM25:1-25:9', 'MAFTIR=NUM25:7-25:9'], labels: SEVEN, type: 'Torah',
    row: CHUKKAT_BALAK, text: 'Shabbat Triennial year 3', neighbour: 'Shabbat afternoon (Pinchas)' },
  { k: '4-chukkat-triennial-2-2025', f: 'b139-4-chukkat-triennial-2-2025-cm.txt', bytes: 99323, last: 2553, ends: 47,
    sha: '85a4526a33015af6561b4b70f48766a8c863cd54f8035131df5464855bf90ab4',
    tabs: ['KOHEN=NUM20:22-21:3', 'LEVI=NUM21:4-21:10', 'SHLISHI=NUM21:11-21:16', 'REVII=NUM21:17-21:20', 'CHAMISHI=NUM21:21-21:25',
      'SHISHI=NUM21:26-21:33', 'SHVII=NUM21:34-22:1', 'MAFTIR=NUM21:34-22:1'], labels: SEVEN, type: 'Torah',
    row: CHUKKAT25, text: 'Shabbat Triennial year 2', neighbour: 'Shabbat afternoon (Balak)' },
  { k: '5-chukkat-triennial-2-2001', f: 'b139-5-chukkat-triennial-2-2001-cm.txt', bytes: 58542, last: 1519, ends: 29,
    sha: '2f26ba3ee089e1a0791af44d5305c61d531f8212b41875ef1de6b75dc8aa8f60',
    tabs: ['KOHEN=NUM21:11-21:13', 'LEVI=NUM21:14-21:16', 'SHLISHI=NUM21:17-21:20', 'REVII=NUM21:21-21:25', 'CHAMISHI=NUM21:26-21:28',
      'SHISHI=NUM21:29-21:33', 'SHVII=NUM21:34-22:1', 'MAFTIR=NUM21:34-22:1'], labels: SEVEN, type: 'Torah',
    row: CHUKKAT01, text: 'Shabbat Triennial year 2', neighbour: 'Shabbat afternoon (Balak)' },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => line(c.row.iso, c.row.label, c.text, c.row.cycle, c.row.loc);
const at = (o: number) => pickerRange(absFromIso(DAY), o);
const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const rowsIn = (o: number, loc: Locale = 'diaspora') => { const r = at(o); return pickerRows(r.from, r.to, loc, 'all').map((x) => `${x.label} ${x.dates}`); };
const groupsOf = (row: Row) => rowOf(row.iso, row.label, row.cycle, row.loc).groups.map((g) => [g.title, ...g.items.map((i) => i.label)]);

describe('b139: phase 2, five readings whole in Common Melody', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k} opens the tabs its Details and tab row show, from a row whose groups list the lines its picker shot shows`, () => {
      expect(groupsOf(c.row)).toEqual(c.row.shown);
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
  it('positive control: the five goldens are five different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('the ranges and rows each pick was made in, from capture day 2026-12-14 (pinned, not the clock); item 4 at -1 year, item 5 at -25 years', () => {
    // the picker shots print these ranges (-25: the reference's report, b139-5-picker.png and range5.png)
    for (const o of [0, -1, -25]) expect(lab(at(o)), `offset ${o}`).toBe(RANGES[o]);
    for (const row of ROWS) {
      const rs = rowsIn(row.offset, row.loc), i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} ${row.iso}`).toEqual(row.around);
    }
    // red: the trial run's -24 years range (2001..2004) does not hold Chukkat 30-Jun-2001; nor do -1, 0 or -26 hold it as
    // the -25 range does (-26 overlaps -25 and holds it); the -24 and -26 ranges are not the -25 range
    expect(lab(at(-24))).toMatch(/-2001\.\..*-2004$/);
    for (const o of [0, -1, -24]) expect(rowsIn(o), `offset ${o}`).not.toContain('Chukkat 30-Jun-2001');
    for (const o of [-24, -26]) expect(lab(at(o)), `offset ${o}`).not.toBe(RANGES[-25]);
    // red: Chukkat 5-Jul-2025 is not in the default range; the day before shows another default range
    expect(rowsIn(0)).not.toContain('Chukkat 5-Jul-2025');
    expect(lab(pickerRange(absFromIso('2026-12-13'), 0))).not.toBe(RANGES[0]);
    // red: In Diaspora, Sh'mini Atzeret 3-Oct-2026 has no Israel haftarah line
    expect(() => line(SHMINI.iso, SHMINI.label, caseOf('1-shmini-atzeret-haftarah-israel').text, 0, 'diaspora')).toThrow();
  });
  it('the cycle dropdown: item 3\'s line exists only with "Triennial reading - year 3", items 4 and 5\'s only with year 2', () => {
    for (const cy of [0, 1, 2] as const) {
      expect(rowOf(CHUKKAT_BALAK.iso, CHUKKAT_BALAK.label, cy).groups[0].items.map((i) => i.label), `cycle ${cy}`).not.toContain('Shabbat Triennial year 3');
    }
    for (const r of [CHUKKAT25, CHUKKAT01]) for (const cy of [0, 1, 3] as const) {
      expect(rowOf(r.iso, r.label, cy).groups[0].items.map((i) => i.label), `${r.iso} cycle ${cy}`).not.toContain('Shabbat Triennial year 2');
    }
  });
  it('items 4 and 5: the same option in two years sings other verses, and each golden is red against the other year\'s call', () => {
    const c4 = caseOf('4-chukkat-triennial-2-2025'), c5 = caseOf('5-chukkat-triennial-2-2001');
    const o4 = optOf(c4), o5 = optOf(c5);
    expect(o4.name).toBe(o5.name);
    expect(tabParts(o4).map((t) => t.raw)).not.toEqual(tabParts(o5).map((t) => t.raw));
    const p4 = play(o4), p5 = play(o5);
    expect(report(p4, golden(c4.f))).toBe('byte-identical');
    expect(report(p5, golden(c5.f))).toBe('byte-identical');
    expect(report(p5, golden(c4.f))).not.toBe('byte-identical');
    expect(report(p4, golden(c5.f))).not.toBe('byte-identical');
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
    const c3 = caseOf('3-chukkat-balak-triennial-3'), call = play(optOf(c3)), g3 = golden(c3.f);
    const flipped = call.slice(0, 100000) + (call[100000] === 'A' ? 'B' : 'A') + call.slice(100001);
    expect(report(call, g3)).toBe('byte-identical');
    expect(report(flipped, g3)).not.toBe('byte-identical');
  });
}, 600000);
