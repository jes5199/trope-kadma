// THE b142 GATE (reference batch 142, reference #53121, 2026-12-14: tt-handoff/shots/b142/README.txt, SHA256SUMS verified (54 files);
// copies in tests/fixtures/golden/b142-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in
// "Ashkenazic - Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is
// Verified in Common Melody too. TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab
// ticked, toolbar Play from the first tab's w1 to the end, one speak call each, Diaspora.
// Items 1, 4, 5 are opened from the picker row and line *-picker.png shows (Details = our tabs, *-top.png = the tab row). On
// capture day 2026-12-14 (pinned, not the clock) the default range is 24-Nov.-2025..3-Jan.-2028 (item 5), item 4 at +1 year
// (19-Dec.-2026..27-Jan.-2029), item 1 at +2 years (4-Dec.-2027..12-Jan.-2030; range1.png, range4.png checked by the reference).
// Items 4-5: the row selected first, then the cycle. Items 2, 3, 6 as b64: Readings > Custom readings, type Torah, Rishon only
// (b142-N-dialog.png), unnamed, not saved, opened, toolbar Play from w1.
//   1  Pesach 31-Mar-2029 > 7-Apr-2029 (+2 years) "Diaspora - Day 1 (Shabbat)" (Exo 12:21-51 in seven, Maftir Num 28:16-25)
//                                                                                                       84,981 B  marks 0..2188
//   2  Custom Torah, Rishon = EXO12:47-12:48                                                              4,060 B  marks 0..105
//   3  Custom Torah, Rishon = EXO12:32-12:33                                                              3,321 B  marks 0..82
//   4  Tazria+M'tzora 29-Apr-2028 (+1 year, Triennial year 3) "Shabbat Triennial year 3" (Lev 14:33-15:33 in seven,
//      Maftir 15:31-33)                                                                                 127,254 B  marks 0..3262
//   5  Tazria 10-Apr-2027 (Triennial year 2) "Shabbat Triennial year 2" (Lev 13:29-59 in seven, Maftir 13:57-59)
//                                                                                                       80,255 B  marks 0..2094
//   6  Custom Torah, Rishon = LEV13:54-13:55                                                              5,572 B  marks 0..146
// Results: docs/OBSERVED.md "reference batch 142".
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
/** The classic Custom readings form's Open, unnamed, type Torah, Rishon only (b142-2/3/6-dialog.png). */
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
const RANGES: Record<number, string> = { 0: '24-Nov.-2025..3-Jan.-2028', 1: '19-Dec.-2026..27-Jan.-2029', 2: '4-Dec.-2027..12-Jan.-2030' };
/** A picker shot: the row, its lines (`shown`, or the run of the flattened list the shot shows, `scrolled`), and the left
 *  list's rows (`around`, the row at `at`). */
type Row = { iso: string; label: string; cycle: Cycle; loc: Locale; offset: number; shown?: string[][]; scrolled?: string[]; around: string[]; at: number };
// b142-1-picker.png (+2 years): Vayakhel+P'kudei to B'midbar 2029; the option list runs on past the shot's bottom edge
const PESACH: Row = { iso: '2029-03-31', label: 'Pesach', cycle: 0, loc: 'diaspora', offset: 2,
  scrolled: ['Torah readings (Pesach)', 'Diaspora - Day 1 (Shabbat)', 'Diaspora - Day 2', 'Diaspora - Intermed. Day 1 (except Shabbat)',
    'Diaspora - Intermed. Day 2 (except Sunday)', 'Diaspora - Intermed. Day 3 (exc. Mon. or Shab.)', 'Diaspora - Intermed. Day 4',
    'Diaspora - Day 7 (Weekday)', 'Diaspora - Day 8 (Shabbat)', "Shabbat afternoon (Sh'mini)", 'Haftarah readings (Pesach)',
    'Haftarah: Pesach Day 1', 'Haftarah: Pesach Day 2', 'Haftarah: Pesach Day 7 - Diaspora', 'Haftarah: Pesach Day 8'],
  around: ["Vayakhel+P'kudei 10-Mar-2029", 'Vayikra 17-Mar-2029', 'Tzav 24-Mar-2029', 'Pesach 31-Mar-2029 > 7-Apr-2029', "Sh'mini 14-Apr-2029",
    'Rosh Chodesh Iyyar 15-Apr-2029/16-Apr-2029', "Tazria+M'tzora 21-Apr-2029", "Acharei+K'doshim 28-Apr-2029", 'Emor 5-May-2029',
    "B'har+B'chukotai 12-May-2029", 'Rosh Chodesh Sivan 15-May-2029', "B'midbar 19-May-2029"], at: 3 };
// b142-4-picker.png (+1 year, Triennial reading - year 3): Tzav to B'ha'alotcha 2028
const TAZRIA_MTZORA: Row = { iso: '2028-04-29', label: "Tazria+M'tzora", cycle: 3, loc: 'diaspora', offset: 1,
  shown: [["Torah readings (Tazria+M'tzora)", 'Shabbat Triennial year 3', 'Shabbat afternoon (Acharei)', 'Weekday'],
    ["Haftarah readings (Tazria+M'tzora)", 'Haftarah']],
  around: ['Tzav 8-Apr-2028', 'Pesach 11-Apr-2028 > 18-Apr-2028', "Sh'mini 22-Apr-2028", 'Rosh Chodesh Iyyar 26-Apr-2028/27-Apr-2028',
    "Tazria+M'tzora 29-Apr-2028", "Acharei+K'doshim 6-May-2028", 'Emor 13-May-2028', "B'har+B'chukotai 20-May-2028",
    'Rosh Chodesh Sivan 26-May-2028', "B'midbar 27-May-2028", 'Shavuot 31-May-2028/1-Jun-2028', 'Nasso 3-Jun-2028',
    "B'ha'alotcha 10-Jun-2028"], at: 4 };
// b142-5-picker.png (default range, Triennial reading - year 2): Fast of Esther to B'chukotai 2027
const TAZRIA: Row = { iso: '2027-04-10', label: 'Tazria', cycle: 2, loc: 'diaspora', offset: 0,
  shown: [['Torah readings (Tazria)', 'Shabbat Triennial year 2', "Shabbat afternoon (M'tzora)", 'Weekday'], ['Haftarah readings (Tazria)', 'Haftarah']],
  around: ['Fast of Esther 22-Mar-2027', 'Purim 23-Mar-2027', 'Tzav 27-Mar-2027', "Sh'mini 3-Apr-2027", 'Rosh Chodesh Nisan 8-Apr-2027',
    'Tazria 10-Apr-2027', "M'tzora 17-Apr-2027", 'Pesach 22-Apr-2027 > 29-Apr-2027', 'Acharei 1-May-2027',
    'Rosh Chodesh Iyyar 7-May-2027/8-May-2027', "K'doshim 8-May-2027", 'Emor 15-May-2027', "B'har 22-May-2027", "B'chukotai 29-May-2027"], at: 5 };
const ROWS = [PESACH, TAZRIA_MTZORA, TAZRIA];

type Case = { k: string; f: string; bytes: number; last: number; ends: number; sha: string; tabs: string[]; labels: string[];
  /** a catalogue item: its row and line, and a line of the same row to sing instead */
  row?: Row; text?: string; neighbour?: string;
  /** a custom item: its Rishon range, and the range one verse longer */
  range?: string; longer?: string };
const SEVEN = ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir'];
const CASES: Case[] = [
  { k: '1-pesach-day1-shabbat-2029', f: 'b142-1-pesach-day1-shabbat-2029-cm.txt', bytes: 84981, last: 2188, ends: 41,
    sha: '917b4975a171686262fbc1366d4b8ba36a4ccc71c2a16f44ba6acf76ab7426f9',
    tabs: ['KOHEN=EXO12:21-12:24', 'LEVI=EXO12:25-12:28', 'SHLISHI=EXO12:29-12:32', 'REVII=EXO12:33-12:36', 'CHAMISHI=EXO12:37-12:42',
      'SHISHI=EXO12:43-12:47', 'SHVII=EXO12:48-12:51', 'MAFTIR=NUM28:16-28:25'], labels: SEVEN,
    row: PESACH, text: 'Diaspora - Day 1 (Shabbat)', neighbour: 'Diaspora - Day 2' },
  { k: '2-custom-exo12_47-48', f: 'b142-2-custom-exo12_47-48-cm.txt', bytes: 4060, last: 105, ends: 2,
    sha: '180c4474504a4289e590b243bd01375ec319e27ecd2022033f9ca3e6744353d1',
    tabs: ['KOHEN=EXO12:47-12:48'], labels: ['Rishon'], range: 'EXO12:47-12:48', longer: 'EXO12:47-12:49' },
  { k: '3-custom-exo12_32-33', f: 'b142-3-custom-exo12_32-33-cm.txt', bytes: 3321, last: 82, ends: 2,
    sha: 'cb1fec57106a54198cc15091bbbcda2eaaa486b0e6be872f2355339549d77b5a',
    tabs: ['KOHEN=EXO12:32-12:33'], labels: ['Rishon'], range: 'EXO12:32-12:33', longer: 'EXO12:32-12:34' },
  { k: '4-tazria-mtzora-triennial-3-2028', f: 'b142-4-tazria-mtzora-triennial-3-2028-cm.txt', bytes: 127254, last: 3262, ends: 61,
    sha: 'a49c338717f67024b7cb1ec7b1ca630db1f5734434ce9ce2e348a40b6fc56215',
    tabs: ['KOHEN=LEV14:33-14:38', 'LEVI=LEV14:39-14:47', 'SHLISHI=LEV14:48-14:53', 'REVII=LEV14:54-15:7', 'CHAMISHI=LEV15:8-15:15',
      'SHISHI=LEV15:16-15:28', 'SHVII=LEV15:29-15:33', 'MAFTIR=LEV15:31-15:33'], labels: SEVEN,
    row: TAZRIA_MTZORA, text: 'Shabbat Triennial year 3', neighbour: 'Weekday' },
  { k: '5-tazria-triennial-2', f: 'b142-5-tazria-triennial-2-cm.txt', bytes: 80255, last: 2094, ends: 34,
    sha: '3ba3b20cf5838329396130a5499f7dfdcce21357c927f1aa371c45c97defe3a7',
    tabs: ['KOHEN=LEV13:29-13:34', 'LEVI=LEV13:35-13:39', 'SHLISHI=LEV13:40-13:42', 'REVII=LEV13:43-13:46', 'CHAMISHI=LEV13:47-13:50',
      'SHISHI=LEV13:51-13:54', 'SHVII=LEV13:55-13:59', 'MAFTIR=LEV13:57-13:59'], labels: SEVEN,
    row: TAZRIA, text: 'Shabbat Triennial year 2', neighbour: "Shabbat afternoon (M'tzora)" },
  { k: '6-custom-lev13_54-55', f: 'b142-6-custom-lev13_54-55-cm.txt', bytes: 5572, last: 146, ends: 2,
    sha: 'daea02d10753cfa80d331ad9d023511beabab1bb19e025eee4fe287b918b2ab1',
    tabs: ['KOHEN=LEV13:54-13:55'], labels: ['Rishon'], range: 'LEV13:54-13:55', longer: 'LEV13:54-13:56' },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => (c.range ? custom(c.range) : line(c.row!.iso, c.row!.label, c.text!, c.row!.cycle, c.row!.loc));
const at = (o: number, day = DAY) => pickerRange(absFromIso(day), o);
const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const rowsIn = (o: number, loc: Locale = 'diaspora') => { const r = at(o); return pickerRows(r.from, r.to, loc, 'all').map((x) => `${x.label} ${x.dates}`); };
const groupsOf = (row: Row) => rowOf(row.iso, row.label, row.cycle, row.loc).groups.map((g) => [g.title, ...g.items.map((i) => i.label)]);
const linesOn = (row: Row, cy: Cycle) => rowOf(row.iso, row.label, cy, row.loc).groups[0].items.map((i) => i.label);

describe('b142: phase 2, six readings whole in Common Melody', () => {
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
        expect(i, c.k).toBe(0);
        expect(flat.slice(i, i + c.row.scrolled.length)).toEqual(c.row.scrolled);
      }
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
  it('positive control: the six goldens are six different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('the ranges and rows each pick was made in, from capture day 2026-12-14 (pinned, not the clock); item 4 at +1 year, item 1 at +2 years', () => {
    for (const o of [0, 1, 2]) expect(lab(at(o)), `offset ${o}`).toBe(RANGES[o]);
    for (const row of ROWS) {
      const rs = rowsIn(row.offset, row.loc), i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} ${row.iso} ${row.loc}`).toEqual(row.around);
    }
    // red: the neighbouring years are other ranges, and the rows picked at +1 and +2 are not in the range a year nearer
    for (const [o, other] of [[1, 0], [1, 2], [2, 1], [2, 3]]) expect(lab(at(other)), `${other} vs ${o}`).not.toBe(RANGES[o]);
    expect(rowsIn(1)).not.toContain(PESACH.around[PESACH.at]);
    expect(rowsIn(0)).not.toContain(TAZRIA_MTZORA.around[TAZRIA_MTZORA.at]);
    // red: the ranges follow the capture day: the day before shows another default range, and at each offset some day within
    // five weeks of capture day shows another range (the +1 range is the same on 2026-12-13, so the window, not one day)
    expect(lab(at(0, '2026-12-13'))).not.toBe(RANGES[0]);
    const near = (n: number) => new Date(Date.UTC(2026, 11, 14 + n)).toISOString().slice(0, 10);
    for (const o of [0, 1, 2]) {
      const days = Array.from({ length: 71 }, (_, i) => near(i - 35));
      expect(days.some((d) => lab(at(o, d)) !== RANGES[o]), `offset ${o}`).toBe(true);
    }
  });
  it("the cycle dropdown: item 4's line exists only with \"Triennial reading - year 3\", item 5's only with year 2", () => {
    expect(linesOn(TAZRIA_MTZORA, 3)).toContain('Shabbat Triennial year 3');
    expect(linesOn(TAZRIA, 2)).toContain('Shabbat Triennial year 2');
    for (const cy of [0, 1, 2] as const) expect(linesOn(TAZRIA_MTZORA, cy), `cycle ${cy}`).not.toContain('Shabbat Triennial year 3');
    for (const cy of [0, 1, 3] as const) expect(linesOn(TAZRIA, cy), `cycle ${cy}`).not.toContain('Shabbat Triennial year 2');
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
    const c5 = caseOf('5-tazria-triennial-2'), call = play(optOf(c5)), g5 = golden(c5.f);
    const flipped = call.slice(0, 40000) + (call[40000] === 'A' ? 'B' : 'A') + call.slice(40001);
    expect(report(call, g5)).toBe('byte-identical');
    expect(report(flipped, g5)).not.toBe('byte-identical');
  });
}, 600000);
