// THE b138 GATE (reference batch 138, 2026-12-14: tt-handoff/shots/b138/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b138-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in "Ashkenazic -
// Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is Verified in Common
// Melody too. TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab ticked, toolbar Play
// from the first tab's w1 to the end, one speak call each, Diaspora.
// Every item is opened from the picker row and line *-picker.png shows (rowOptions, Details = our tabs, *-top.png = the tab
// row). On capture day 2026-12-14 (pinned, not the clock) the default range is 24-Nov.-2025..3-Jan.-2028 (items 1-4); item 5
// at -1 year (7-Dec.-2024..16-Jan.-2027), item 6 at -12 years (7-Dec.-2013..16-Jan.-2016) on "Triennial reading - year 1"
// (the row selected first, then the cycle). The reference's first capture of item 6 clicked the wrong row (Tzav 15-Mar-2014); it
// was set aside, not sent: only the shots folder's item 6 is used.
//   1  Eikev 1-Aug-2026 "Shabbat afternoon (R'eh)" (Deut 11:26-12:10 in three)                       45,483 B  marks 0..1182
//   2  R'eh 8-Aug-2026 "Shabbat afternoon (Shoftim)" (Deut 16:18-17:13 in three)                     46,652 B  marks 0..1225
//   3  Yom Kippur 21-Sep-2026 "Haftarah: Shacharit" (one section, Isa 57:14-58:14)                   47,685 B  marks 0..1225
//   4  Vayeitzei 29-Nov-2025 "Haftarah: Most Ashkenazim (HOS12:13-14:10)" (one section)              46,887 B  marks 0..1215
//   5  Nitzavim 20-Sep-2025 (-1 year) "Haftarah" (one section, Isa 61:10-63:9)                       48,517 B  marks 0..1256
//   6  Vayakhel 22-Feb-2014 (-12 years) "Shabbat Triennial year 1" (Exo 35:1-36:19 in seven,
//      Maftir 36:17-19)                                                                              128,191 B  marks 0..3299
// Results: docs/OBSERVED.md "reference batch 138".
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
const RANGES: Record<number, string> = { 0: '24-Nov.-2025..3-Jan.-2028', [-1]: '7-Dec.-2024..16-Jan.-2027', [-12]: '7-Dec.-2013..16-Jan.-2016' };
const RANGE_B137_DAY = '23-Nov.-2025..2-Jan.-2028';
/** A picker shot: the row, its lines (`shown`, or a scrolled run of the flattened list), and the left list's rows (`around`, the row at `at`). */
type Row = { iso: string; label: string; cycle: Cycle; loc: Locale; offset: 0 | -1 | -12; shown?: string[][]; scrolled?: string[]; around: string[]; at: number };
// b138-1-, -2-, -3-picker.png: Va'etchanan to Sukkot 2026 (the same scroll)
const DEUT26 = ["Va'etchanan 25-Jul-2026", 'Eikev 1-Aug-2026', "R'eh 8-Aug-2026", 'Rosh Chodesh Elul 13-Aug-2026/14-Aug-2026', 'Shoftim 15-Aug-2026',
  'Ki Teitzei 22-Aug-2026', 'Ki Tavo 29-Aug-2026', 'Nitzavim+Vayeilech 5-Sep-2026', 'Rosh Hashanah 12-Sep-2026/13-Sep-2026',
  'Fast of Gedalia 14-Sep-2026', "Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026', "V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026",
  'Sukkot 26-Sep-2026 > 1-Oct-2026'];
const EIKEV: Row = { iso: '2026-08-01', label: 'Eikev', cycle: 0, loc: 'diaspora', offset: 0,
  shown: [['Torah readings (Eikev)', 'Shabbat', "Shabbat afternoon (R'eh)", 'Weekday'], ['Haftarah readings (Eikev)', 'Haftarah']],
  around: DEUT26, at: 1 };
const REH: Row = { iso: '2026-08-08', label: "R'eh", cycle: 0, loc: 'diaspora', offset: 0,
  shown: [["Torah readings (R'eh)", 'Shabbat', 'Shabbat afternoon (Shoftim)', 'Weekday'], ["Haftarah readings (R'eh)", 'Haftarah']],
  around: DEUT26, at: 2 };
// b138-3-picker.png: the option list scrolled down to the haftarah lines
const YK: Row = { iso: '2026-09-21', label: 'Yom Kippur', cycle: 0, loc: 'diaspora', offset: 0,
  scrolled: ['Minchah-Standard Melody (Many Congregations)', 'Minchah-Standard Melody - Some Sephardim', 'Minchah-Holiday Melody (Some Congregations)',
    'Minchah-Standard Melody (Alt. Harlow Machzor and Lev Shalem)', 'Minchah-Standard Melody (Alt. Machzor Hadash)',
    'Minchah-Standard Melody (Mishk. Hanefesh)', 'Minchah-Standard Melody (Alt. Mishk. Hanefesh)', 'Minchah (Alt. Gates of Rep. Std Melody)',
    'Minchah (Alt. Gates of Rep. Holiday Melody)', 'Haftarah readings (Yom Kippur)', 'Haftarah: Shacharit', 'Haftarah: Shacharit - Alternate',
    'Haftarah: Minchah (Jonah)'],
  around: DEUT26, at: 11 };
// b138-4-picker.png: Vayeitzei (the top of the range's Genesis rows) to B'shalach
const VAYEITZEI: Row = { iso: '2025-11-29', label: 'Vayeitzei', cycle: 0, loc: 'diaspora', offset: 0,
  shown: [['Torah readings (Vayeitzei)', 'Shabbat', 'Shabbat afternoon (Vayishlach)', 'Weekday'],
    ['Haftarah readings (Vayeitzei)', 'Haftarah: Most Ashkenazim (HOS12:13-14:10)', 'Haftarah: Some Ashkenazim (HOS12:13-14:10;JOE2:26-27)',
      'Haftarah: Sephardim (HOS11:7-12:12)', 'Haftarah: Chabad (HOS11:7-12:14)']],
  around: ['Vayeitzei 29-Nov-2025', 'Vayishlach 6-Dec-2025', 'Vayeishev 13-Dec-2025', 'Chanukah 15-Dec-2025 > 22-Dec-2025', 'Mikeitz 20-Dec-2025',
    'Vayigash 27-Dec-2025', 'Fast of Tevet 30-Dec-2025', 'Vaychi 3-Jan-2026', "Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026",
    'Rosh Chodesh Shevat 19-Jan-2026', 'Bo 24-Jan-2026', "B'shalach 31-Jan-2026"], at: 0 };
// b138-5-picker.png (-1 year): Ki Teitzei to Simchat Torah 2025, the rows of b134-2 and b135-7 (the original's known
// Nitzavim+Vayeilech 13-Sep-2025 slip, m7: RH 5786 is a Tuesday, so 13-Sep-2025 is Ki Tavo, and ours lists Ki Tavo there)
const SLIP = { shot: 'Nitzavim+Vayeilech 13-Sep-2025', ours: 'Ki Tavo 13-Sep-2025' };
const NITZAVIM: Row = { iso: '2025-09-20', label: 'Nitzavim', cycle: 0, loc: 'diaspora', offset: -1,
  shown: [['Torah readings (Nitzavim)', 'Shabbat', 'Shabbat afternoon (Vayeilech)', 'Weekday'], ['Haftarah readings (Nitzavim)', 'Haftarah']],
  around: ['Ki Teitzei 6-Sep-2025', SLIP.ours, 'Nitzavim 20-Sep-2025', 'Rosh Hashanah 23-Sep-2025/24-Sep-2025', 'Fast of Gedalia 25-Sep-2025',
    'Vayeilech 27-Sep-2025', 'Yom Kippur 2-Oct-2025', "Ha'azinu 4-Oct-2025", "V'zot Hab'rachah Mon,Thu+Shab from 6-Oct-2025",
    'Sukkot 7-Oct-2025 > 12-Oct-2025', 'Hoshana Rabbah 13-Oct-2025', "Sh'mini Atzeret 14-Oct-2025", 'Simchat Torah 15-Oct-2025'], at: 2 };
// b138-6-picker.png (-12 years, Triennial reading - year 1): Vayakhel to Pesach 2014 (a leap year: Adar II); the shot's
// "Most Ashkenzim" is the catalogue's spelling (as b127)
const VAYAKHEL: Row = { iso: '2014-02-22', label: 'Vayakhel', cycle: 1, loc: 'diaspora', offset: -12,
  shown: [['Torah readings (Vayakhel)', 'Shabbat Triennial year 1', "Shabbat afternoon (P'kudei)", 'Weekday'],
    ['Haftarah readings (Vayakhel)', 'Haftarah: Most Ashkenzim', 'Haftarah: Sephardim and Chabad']],
  around: ['Vayakhel 22-Feb-2014', "P'kudei 1-Mar-2014", 'Rosh Chodesh Adar II 2-Mar-2014/3-Mar-2014', 'Vayikra 8-Mar-2014', 'Fast of Esther 13-Mar-2014',
    'Tzav 15-Mar-2014', 'Purim 16-Mar-2014', "Sh'mini 22-Mar-2014", 'Tazria 29-Mar-2014', 'Rosh Chodesh Nisan 1-Apr-2014', "M'tzora 5-Apr-2014",
    'Acharei 12-Apr-2014', 'Pesach 15-Apr-2014 > 22-Apr-2014'], at: 0 };
const ROWS = [EIKEV, REH, YK, VAYEITZEI, NITZAVIM, VAYAKHEL];

type Case = { k: string; f: string; bytes: number; last: number; ends: number; sha: string; tabs: string[]; labels: string[]; type: 'Torah' | 'Haftarah';
  row: Row; text: string; /** a line of the same row to sing instead */ neighbour: string };
const THREE = ['Rishon', 'Sheini', 'Shlishi'], SEVEN = ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir'];
const CASES: Case[] = [
  { k: '1-eikev-afternoon-reh', f: 'b138-1-eikev-afternoon-reh-cm.txt', bytes: 45483, last: 1182, ends: 17,
    sha: '0c0569643ebe7ccb8de99d5d097a8d6c4557eb2ed96f92a1d87a855f54c8c6d1',
    tabs: ['KOHEN=DEU11:26-11:31', 'LEVI=DEU11:32-12:5', 'SHLISHI=DEU12:6-12:10'], labels: THREE, type: 'Torah',
    row: EIKEV, text: "Shabbat afternoon (R'eh)", neighbour: 'Weekday' },
  { k: '2-reh-afternoon-shoftim', f: 'b138-2-reh-afternoon-shoftim-cm.txt', bytes: 46652, last: 1225, ends: 18,
    sha: '245417e1eb95080cba05da9bd703ab8c57b26edf526a26ed624c15d83aa50219',
    tabs: ['KOHEN=DEU16:18-16:20', 'LEVI=DEU16:21-17:10', 'SHLISHI=DEU17:11-17:13'], labels: THREE, type: 'Torah',
    row: REH, text: 'Shabbat afternoon (Shoftim)', neighbour: 'Weekday' },
  { k: '3-yom-kippur-haftarah-shacharit', f: 'b138-3-yom-kippur-haftarah-shacharit-cm.txt', bytes: 47685, last: 1225, ends: 22,
    sha: 'fe86a92ace08f19a5dc2f3a4f7ea73cbb0f8b25440fefba9298e1725b0c9b583',
    tabs: ['R1=ISA57:14-58:14'], labels: ['Section 1'], type: 'Haftarah',
    row: YK, text: 'Haftarah: Shacharit', neighbour: 'Haftarah: Minchah (Jonah)' },
  { k: '4-vayeitzei-haftarah-most-ashkenazim', f: 'b138-4-vayeitzei-haftarah-most-ashkenazim-cm.txt', bytes: 46887, last: 1215, ends: 28,
    sha: '051cce0a6331ab221a3a82b2d0a187ed2033c8e659b302d04c965bc623fc3572',
    tabs: ['R1=HOS12:13-14:10'], labels: ['Section 1'], type: 'Haftarah',
    row: VAYEITZEI, text: 'Haftarah: Most Ashkenazim (HOS12:13-14:10)', neighbour: 'Haftarah: Some Ashkenazim (HOS12:13-14:10;JOE2:26-27)' },
  { k: '5-nitzavim-haftarah-2025', f: 'b138-5-nitzavim-haftarah-2025-cm.txt', bytes: 48517, last: 1256, ends: 23,
    sha: '12e95abf1e3c4fe98bb3cea070dd90e7a484fe8db342b9cd50c096bcf8227e3c',
    tabs: ['R1=ISA61:10-63:9'], labels: ['Section 1'], type: 'Haftarah',
    row: NITZAVIM, text: 'Haftarah', neighbour: 'Shabbat afternoon (Vayeilech)' },
  { k: '6-vayakhel-triennial-1-2014', f: 'b138-6-vayakhel-triennial-1-2014-cm.txt', bytes: 128191, last: 3299, ends: 57,
    sha: '77d7fcb52a9d9e1dd7a3fe693dacc5d3d26f93e704e14093ddcade8fbb4e44c5',
    tabs: ['KOHEN=EXO35:1-35:3', 'LEVI=EXO35:4-35:10', 'SHLISHI=EXO35:11-35:20', 'REVII=EXO35:21-35:29', 'CHAMISHI=EXO35:30-35:35',
      'SHISHI=EXO36:1-36:7', 'SHVII=EXO36:8-36:19', 'MAFTIR=EXO36:17-36:19'], labels: SEVEN, type: 'Torah',
    row: VAYAKHEL, text: 'Shabbat Triennial year 1', neighbour: "Shabbat afternoon (P'kudei)" },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => line(c.row.iso, c.row.label, c.text, c.row.cycle, c.row.loc);
const at = (o: number) => pickerRange(absFromIso(DAY), o);
const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const rowsIn = (o: number, loc: Locale = 'diaspora') => { const r = at(o); return pickerRows(r.from, r.to, loc, 'all').map((x) => `${x.label} ${x.dates}`); };
const groupsOf = (row: Row) => rowOf(row.iso, row.label, row.cycle, row.loc).groups.map((g) => [g.title, ...g.items.map((i) => i.label)]);

describe('b138: phase 2, six readings whole in Common Melody', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k} opens the tabs its Details and tab row show, from a row whose groups list the lines its picker shot shows`, () => {
      if (c.row.shown) expect(groupsOf(c.row)).toEqual(c.row.shown);
      if (c.row.scrolled) {
        const flat = groupsOf(c.row).flat(), i = flat.indexOf(c.row.scrolled[0]);
        expect(i, c.k).toBeGreaterThanOrEqual(0);
        // the shot's list runs to its last line
        expect(flat.slice(i)).toEqual(c.row.scrolled);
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
  it('positive control: the six goldens are six different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('the ranges and rows each pick was made in, from capture day 2026-12-14 (pinned, not the clock); item 5 at -1 year, item 6 at -12 years', () => {
    // the picker shots print these ranges (-12: the reference's report and b138-6-picker.png)
    for (const o of [0, -1, -12]) expect(lab(at(o)), `offset ${o}`).toBe(RANGES[o]);
    for (const row of ROWS) {
      const rs = rowsIn(row.offset, row.loc), i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} ${row.iso}`).toEqual(row.around);
    }
    // the known slip: the shot's row above Nitzavim is not ours, and is the only row of item 5's shot that differs
    const shot = NITZAVIM.around.map((x) => (x === SLIP.ours ? SLIP.shot : x));
    expect(shot.filter((x, i) => x !== NITZAVIM.around[i])).toEqual([SLIP.shot]);
    expect(rowsIn(-1)).not.toContain(SLIP.shot);
    // red: Vayakhel 22-Feb-2014 is not in the default, -1 or -11 years ranges (-13 overlaps -12 and holds it too); Nitzavim 20-Sep-2025 not in the default range
    for (const o of [0, -1, -11]) expect(rowsIn(o), `offset ${o}`).not.toContain('Vayakhel 22-Feb-2014');
    expect(rowsIn(0)).not.toContain('Nitzavim 20-Sep-2025');
    // red: the day before (b137's capture day) shows b137's default range, not this one
    expect(lab(pickerRange(absFromIso('2026-12-13'), 0))).toBe(RANGE_B137_DAY);
    expect(RANGE_B137_DAY).not.toBe(RANGES[0]);
    for (const o of [-11, -13]) expect(lab(at(o)), `offset ${o}`).not.toBe(RANGES[-12]);
  });
  it('the cycle dropdown: item 6\'s line exists only with "Triennial reading - year 1"', () => {
    for (const cy of [0, 2, 3] as const) {
      expect(rowOf(VAYAKHEL.iso, VAYAKHEL.label, cy).groups[0].items.map((i) => i.label), `cycle ${cy}`).not.toContain('Shabbat Triennial year 1');
    }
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
    const c6 = caseOf('6-vayakhel-triennial-1-2014'), call = play(optOf(c6)), g6 = golden(c6.f);
    const flipped = call.slice(0, 100000) + (call[100000] === 'A' ? 'B' : 'A') + call.slice(100001);
    expect(report(call, g6)).toBe('byte-identical');
    expect(report(flipped, g6)).not.toBe('byte-identical');
  });
}, 600000);
