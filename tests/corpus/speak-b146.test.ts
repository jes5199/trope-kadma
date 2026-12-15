// THE b146 GATE (reference batch 146, reference #53163, 2026-12-14: tt-handoff/shots/b146/README.txt, SHA256SUMS verified (50 files);
// copies in tests/fixtures/golden/b146-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in
// "Ashkenazic - Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is
// Verified in Common Melody too. TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab
// ticked, toolbar Play from the first tab's w1 to the end, one speak call each, Diaspora.
// Each item is opened from the picker row and line *-picker.png shows (Details = our tabs, *-top.png = the tab row). On
// capture day 2026-12-14 (pinned, not the clock) the default range is 24-Nov.-2025..3-Jan.-2028 (all seven). Item 2: the
// Pesach option list scrolled down to reach "Pesach Day 8" (b146-2-picker.png shows its foot, b146-3-/-7-picker.png its
// head). Item 5: the row selected first, then the cycle ("Triennial reading - year 2").
//   1  Tisha B'Av 23-Jul-2026 "Tisha B'Av - Shacharit" (DEU4:25-4:40 in three)                   48,176 B  marks 0..1264
//   2  Pesach 2-Apr-2026 "Haftarah: Pesach Day 8" (ISA10:32-12:6)                                 45,563 B  marks 0..1169
//   3  Pesach 2-Apr-2026 "Haftarah: Pesach Day 2" (2KI23:1-23:9, 2KI23:21-23:25)                  48,414 B  marks 0..1245
//   4  Sh'mini 11-Apr-2026 "Haftarah: Chabad and Sephardim" (2SA6:1-6:19)                         46,739 B  marks 0..1209
//   5  Vaychi 3-Jan-2026 (Triennial year 2) "Shabbat Triennial year 2" (GEN49:1-49:26 in seven, Maftir 49:22-26)
//                                                                                                 48,758 B  marks 0..1266
//   6  Shoftim 15-Aug-2026 "Haftarah" (ISA51:12-52:12)                                            48,181 B  marks 0..1246
//   7  Pesach 2-Apr-2026 "Haftarah: Pesach Day 1" (JOS3:5-3:7, JOS5:2-5:15, JOS6:1, JOS6:27)      48,475 B  marks 0..1253
// Results: docs/OBSERVED.md "reference batch 146".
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
const RANGE = '24-Nov.-2025..3-Jan.-2028';
/** A picker shot: the row, its lines (`shown`), and the left list's rows (`around`, the row at `at`; book headers are not rows). */
type Row = { iso: string; label: string; cycle: Cycle; loc: Locale; shown: string[][]; around: string[]; at: number };
// b146-1-picker.png: D'varim to Ha'azinu 2026
const DEU26 = ["D'varim 18-Jul-2026", "Tisha B'Av 23-Jul-2026", "Va'etchanan 25-Jul-2026", 'Eikev 1-Aug-2026', "R'eh 8-Aug-2026",
  'Rosh Chodesh Elul 13-Aug-2026/14-Aug-2026', 'Shoftim 15-Aug-2026', 'Ki Teitzei 22-Aug-2026', 'Ki Tavo 29-Aug-2026',
  'Nitzavim+Vayeilech 5-Sep-2026', 'Rosh Hashanah 12-Sep-2026/13-Sep-2026', 'Fast of Gedalia 14-Sep-2026', "Ha'azinu 19-Sep-2026"];
// b146-6-picker.png: Va'etchanan to Sukkot 2026 (one scroll further)
const DEU26B = [...DEU26.slice(2), 'Yom Kippur 21-Sep-2026', "V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026", 'Sukkot 26-Sep-2026 > 1-Oct-2026'];
// b146-2-, -3-, -4-, -7-picker.png (the same scroll): Pesach to Sh'lach 2026
const LEV26 = ['Pesach 2-Apr-2026 > 9-Apr-2026', "Sh'mini 11-Apr-2026", 'Rosh Chodesh Iyyar 17-Apr-2026/18-Apr-2026', "Tazria+M'tzora 18-Apr-2026",
  "Acharei+K'doshim 25-Apr-2026", 'Emor 2-May-2026', "B'har+B'chukotai 9-May-2026", "B'midbar 16-May-2026", 'Rosh Chodesh Sivan 17-May-2026',
  'Shavuot 22-May-2026/23-May-2026', 'Nasso 30-May-2026', "B'ha'alotcha 6-Jun-2026", "Sh'lach 13-Jun-2026"];
// b146-5-picker.png: Vayeitzei 2025 to B'shalach 2026
const GEN25 = ['Vayeitzei 29-Nov-2025', 'Vayishlach 6-Dec-2025', 'Vayeishev 13-Dec-2025', 'Chanukah 15-Dec-2025 > 22-Dec-2025', 'Mikeitz 20-Dec-2025',
  'Vayigash 27-Dec-2025', 'Fast of Tevet 30-Dec-2025', 'Vaychi 3-Jan-2026', "Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026",
  'Rosh Chodesh Shevat 19-Jan-2026', 'Bo 24-Jan-2026', "B'shalach 31-Jan-2026"];
const TISHA: Row = { iso: '2026-07-23', label: "Tisha B'Av", cycle: 0, loc: 'diaspora',
  shown: [["Torah readings (Tisha B'Av)", "Tisha B'Av - Shacharit", "Tisha B'Av - Minchah"],
    ["Haftarah readings (Tisha B'Av)", "Haftarah: Haftarat Tisha B'Av-Shacharit-Standard Melody", "Haftarah: Haftarat Tisha B'Av-Shacharit-Eichah Melody",
      "Haftarah: Haftarat Tisha B'Av-Minchah-Ashkenazim", "Haftarah: Haftarat Tisha B'Av-Minchah-Sephardim"],
    ["Megillah readings (Tisha B'Av)", 'Eichah/Lamentations']], around: DEU26, at: 1 };
// the Pesach lists: b146-3-/-7-picker.png show the head (the Torah group from its first line), b146-2-picker.png the foot;
// the three "(Some - EZE...)" lines end in a space in the catalogue's own text (sedrot.xml), invisible in the shot, kept as is
const PESACH: Row = { iso: '2026-04-02', label: 'Pesach', cycle: 0, loc: 'diaspora',
  shown: [['Torah readings (Pesach)', 'Diaspora - Day 1 (Weekday)', 'Diaspora - Day 2', 'Diaspora - Intermed. Day 1 (on Shabbat)',
    'Diaspora - Intermed. Day 2 (on Sunday)', 'Diaspora - Intermed. Day 3 (on Monday)', 'Diaspora - Intermed. Day 4', 'Diaspora - Day 7 (Weekday)',
    'Diaspora - Day 8 (Weekday)', "Shabbat afternoon (Sh'mini)"],
    ['Haftarah readings (Pesach)', 'Haftarah: Pesach Day 1', 'Haftarah: Pesach Day 2', 'Haftarah: Pesach Shabbat Chol HaMoed (Most congregations)',
      'Haftarah: Pesach Shabbat Chol HaMoed (Some - EZE36:37-37:14) ', 'Haftarah: Pesach Shabbat Chol HaMoed (Some - EZE37:1-37:17) ',
      'Haftarah: Pesach Shabbat Chol HaMoed (Some - EZE36:37-37:17) ', 'Haftarah: Pesach Day 7 - Diaspora', 'Haftarah: Pesach Day 8'],
    ['Megillah readings (Pesach)', 'Shir HaShirim']], around: LEV26, at: 0 };
const SHMINI: Row = { iso: '2026-04-11', label: "Sh'mini", cycle: 0, loc: 'diaspora',
  shown: [["Torah readings (Sh'mini)", 'Shabbat', 'Shabbat afternoon (Tazria)', 'Weekday'],
    ["Haftarah readings (Sh'mini)", 'Haftarah: Most Ashkenazim', 'Haftarah: Chabad and Sephardim']], around: LEV26, at: 1 };
const VAYCHI: Row = { iso: '2026-01-03', label: 'Vaychi', cycle: 2, loc: 'diaspora',
  shown: [['Torah readings (Vaychi)', 'Shabbat Triennial year 2', "Shabbat afternoon (Sh'mot)", 'Weekday'], ['Haftarah readings (Vaychi)', 'Haftarah']],
  around: GEN25, at: 7 };
const SHOFTIM: Row = { iso: '2026-08-15', label: 'Shoftim', cycle: 0, loc: 'diaspora',
  shown: [['Torah readings (Shoftim)', 'Shabbat', 'Shabbat afternoon (Ki Teitzei)', 'Weekday'], ['Haftarah readings (Shoftim)', 'Haftarah']],
  around: DEU26B, at: 4 };
const ROWS = [TISHA, PESACH, SHMINI, VAYCHI, SHOFTIM];

/** A line to sing instead: of the same row, or of a neighbouring row (`row`). */
type Other = { text: string; row?: Row };
type Case = { k: string; f: string; bytes: number; last: number; ends: number; sha: string; tabs: string[]; labels: string[];
  type: 'Torah' | 'Haftarah'; row: Row; text: string; neighbour: Other };
const SEVEN = ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir'];
// neighbouring rows for the reds (the rows next to them in the shots; Vaychi's year 1 on the cycle dropdown)
const REEH: Row = { ...SHOFTIM, iso: '2026-08-08', label: "R'eh" };
const VAYCHI1: Row = { ...VAYCHI, cycle: 1 };
const CASES: Case[] = [
  { k: '1-tisha-bav-shacharit', f: 'b146-1-tisha-bav-shacharit-cm.txt', bytes: 48176, last: 1264, ends: 16,
    sha: '310b9ee7face6f2083149d1c5772187395cd4dd0adf0b2dc7f99643c156ae095', tabs: ['KOHEN=DEU4:25-4:29', 'LEVI=DEU4:30-4:35', 'SHLISHI=DEU4:36-4:40'], labels: ['Rishon', 'Sheini', 'Shlishi'],
    type: 'Torah', row: TISHA, text: "Tisha B'Av - Shacharit", neighbour: { text: "Tisha B'Av - Minchah" } },
  { k: '2-pesach-day-8-haftarah', f: 'b146-2-pesach-day-8-haftarah-cm.txt', bytes: 45563, last: 1169, ends: 25,
    sha: '05c8488742b18d2bdf4b9f9e895a4227602d83dd9b300b237fba608d81136590', tabs: ['R1=ISA10:32-12:6'], labels: ['Section 1'],
    type: 'Haftarah', row: PESACH, text: 'Haftarah: Pesach Day 8', neighbour: { text: 'Haftarah: Pesach Day 7 - Diaspora' } },
  { k: '3-pesach-day-2-haftarah', f: 'b146-3-pesach-day-2-haftarah-cm.txt', bytes: 48414, last: 1245, ends: 14,
    sha: '3157a0fc3efbaebd531bfd8a56c3992cc454a66e28ab3986794908ea9f33ed06', tabs: ['R1=2KI23:1-23:9', 'R2=2KI23:21-23:25'],
    labels: ['Section 1', 'Section 2'], type: 'Haftarah', row: PESACH, text: 'Haftarah: Pesach Day 2', neighbour: { text: 'Haftarah: Pesach Day 1' } },
  { k: '4-shmini-haftarah-chabad-sephardim', f: 'b146-4-shmini-haftarah-chabad-sephardim-cm.txt', bytes: 46739, last: 1209, ends: 19,
    sha: '15df6764c2340f42f3e61ed6db7ece71df6849fc5d52e9572ff8d3a51c25e7be', tabs: ['R1=2SA6:1-6:19'], labels: ['Section 1'],
    type: 'Haftarah', row: SHMINI, text: 'Haftarah: Chabad and Sephardim', neighbour: { text: 'Haftarah: Most Ashkenazim' } },
  { k: '5-vaychi-triennial-2', f: 'b146-5-vaychi-triennial-2-cm.txt', bytes: 48758, last: 1266, ends: 31,
    sha: '4e3cd29d708359da29e337cf300232203f746552265ac9cda6f823d131fceb20',
    tabs: ['KOHEN=GEN49:1-49:4', 'LEVI=GEN49:5-49:7', 'SHLISHI=GEN49:8-49:12', 'REVII=GEN49:13-49:15', 'CHAMISHI=GEN49:16-49:18',
      'SHISHI=GEN49:19-49:21', 'SHVII=GEN49:22-49:26', 'MAFTIR=GEN49:22-49:26'], labels: SEVEN, type: 'Torah',
    row: VAYCHI, text: 'Shabbat Triennial year 2', neighbour: { text: 'Shabbat Triennial year 1', row: VAYCHI1 } },
  { k: '6-shoftim-haftarah', f: 'b146-6-shoftim-haftarah-cm.txt', bytes: 48181, last: 1246, ends: 24,
    sha: 'cd58be258e2a720795cf50fca804c228d71a61469b56b1cfa59c582c3e70c43a', tabs: ['R1=ISA51:12-52:12'], labels: ['Section 1'],
    type: 'Haftarah', row: SHOFTIM, text: 'Haftarah', neighbour: { text: 'Haftarah', row: REEH } },
  { k: '7-pesach-day-1-haftarah', f: 'b146-7-pesach-day-1-haftarah-cm.txt', bytes: 48475, last: 1253, ends: 19,
    sha: '8f0c56641c55d0f4537b1369d51a1c902aa40c7e75aa8aad1bef820e851af68b',
    tabs: ['R1=JOS3:5-3:7', 'R2=JOS5:2-5:15', 'R3=JOS6:1-6:1', 'R4=JOS6:27-6:27'], labels: ['Section 1', 'Section 2', 'Section 3', 'Section 4'],
    type: 'Haftarah', row: PESACH, text: 'Haftarah: Pesach Day 1', neighbour: { text: 'Haftarah: Pesach Day 2' } },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => line(c.row.iso, c.row.label, c.text, c.row.cycle, c.row.loc);
const otherOf = (c: Case) => { const r = c.neighbour.row ?? c.row; return line(r.iso, r.label, c.neighbour.text, r.cycle, r.loc); };
const at = (o: number, day = DAY) => pickerRange(absFromIso(day), o);
const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const rowsIn = (o: number, loc: Locale = 'diaspora') => { const r = at(o); return pickerRows(r.from, r.to, loc, 'all').map((x) => `${x.label} ${x.dates}`); };
const groupsOf = (row: Row) => rowOf(row.iso, row.label, row.cycle, row.loc).groups.map((g) => [g.title, ...g.items.map((i) => i.label)]);
const linesOn = (row: Row, cy: Cycle) => rowOf(row.iso, row.label, cy, row.loc).groups[0].items.map((i) => i.label);

describe('b146: phase 2, seven readings whole in Common Melody', () => {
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
  it('positive control: the seven goldens are seven different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('the range and rows each pick was made in, from capture day 2026-12-14 (pinned, not the clock)', () => {
    expect(lab(at(0))).toBe(RANGE);
    for (const row of ROWS) {
      const rs = rowsIn(0, row.loc), i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} ${row.iso} ${row.loc}`).toEqual(row.around);
    }
    // red: the neighbouring offsets are other ranges; the day before shows another default range, and some day within five
    // weeks of capture day shows another range
    for (const other of [-1, 1]) expect(lab(at(other)), `offset ${other}`).not.toBe(RANGE);
    expect(lab(at(0, '2026-12-13'))).not.toBe(RANGE);
    const near = (n: number) => new Date(Date.UTC(2026, 11, 14 + n)).toISOString().slice(0, 10);
    expect(Array.from({ length: 71 }, (_, i) => near(i - 35)).some((d) => lab(at(0, d)) !== RANGE)).toBe(true);
  });
  it("the cycle dropdown: item 5's line exists only with \"Triennial reading - year 2\"", () => {
    expect(linesOn(VAYCHI, 2)).toContain('Shabbat Triennial year 2');
    for (const cy of [0, 1, 3] as const) expect(linesOn(VAYCHI, cy), `cycle ${cy}`).not.toContain('Shabbat Triennial year 2');
  });
  it('red: a golden against another melody or a neighbour line (of the same row, the next row or the next cycle) is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), g = golden(c.f);
      for (const other of [SPIRO, BINDER]) {
        const s = styleOf(o, other);
        expect(s.name.trim(), c.k).toBe(other);
        expect(play(o, s) === g, `${c.k} in ${other}`).toBe(false);
      }
      expect(play(otherOf(c)) === g, `${c.k} vs ${c.neighbour.row?.label ?? c.row.label} ${c.neighbour.text}`).toBe(false);
    }
    // the gate's own comparison goes red on a one-byte change
    const c7 = caseOf('7-pesach-day-1-haftarah'), call = play(optOf(c7)), g7 = golden(c7.f);
    const flipped = call.slice(0, 30000) + (call[30000] === 'A' ? 'B' : 'A') + call.slice(30001);
    expect(report(call, g7)).toBe('byte-identical');
    expect(report(flipped, g7)).not.toBe('byte-identical');
  });
}, 600000);
