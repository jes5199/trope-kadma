// THE b159 GATE (reference batch 159, reference #53391, 2026-12-16: tt-handoff/shots/b159/README.txt, SHA256SUMS verified (32 files);
// copies in tests/fixtures/golden/b159-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in
// "Ashkenazic - Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is
// Verified in Common Melody too. TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab
// ticked, toolbar Play from the first tab's w1 to the end, one speak call each. All readings, Diaspora unless stated, the
// default range 26-Nov.-2025..5-Jan.-2028 (range-default.png; item 1: "+ year" once from a fresh picker before any row is
// selected, 19-Dec.-2026..27-Jan.-2029, range1.png, pixel-equal to the 14-Dec reference: a shifted range does not move
// daily). CAPTURE DAY 2026-12-16 (pinned, not the clock). Triennial items: the row selected first, then the cycle dropdown.
// Each item is opened from the picker row and line *-picker.png shows (rowOptions, Details = our tabs, *-top.png = the tab row).
//   1  Chukkat 1-Jul-2028 (+ year x1) "Haftarah" (Jud 11:1-33)                                      78,723 B  marks 0..2009
//   2  In Israel, Balak 27-Jun-2026 (Triennial year 3) "Shabbat Triennial year 3" (Num 23:27-25:9, Shvii = Maftir 25:7-9)
//                                                                                                     80,584 B  marks 0..2077
//   3  B'reisheet 10-Oct-2026 (Triennial year 3) "Shabbat Triennial year 3" (Gen 5:1-6:8, Maftir 6:5-8)
//                                                                                                     79,959 B  marks 0..2072
//   4  Lech L'cha 24-Oct-2026 (Triennial year 1) "Shabbat Triennial year 1" (Gen 12:1-13:18, Maftir 13:16-18)
//                                                                                                     83,529 B  marks 0..2148
// Results: docs/OBSERVED.md "reference batch 159".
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
import { rangeLabel as tabLabel } from '../../src/ui/AliyahTabs';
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
function itemOf(iso: string, label: string, text: string, cycle: Cycle = 0, loc: Locale = 'diaspora') {
  const r = rowOf(iso, label, cycle, loc), it = r.groups.flatMap((g) => g.items).find((i) => i.label === text);
  if (!it) throw new Error(`no line ${text}`);
  return { reading: r.reading, it };
}
function line(iso: string, label: string, text: string, cycle: Cycle = 0, loc: Locale = 'diaspora'): SedrotOption {
  const { reading, it } = itemOf(iso, label, text, cycle, loc);
  const s = resolveSelection(sedrot, openTarget(reading, it)!);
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

const DAY = '2026-12-16', B149_DAY = '2026-12-15';
const RANGE0 = '26-Nov.-2025..5-Jan.-2028', RANGE_P1 = '19-Dec.-2026..27-Jan.-2029';
/** A picker shot: the location and range offset, the row and its cycle, its lines, and the left list's rows (`around`, the
 *  row at `at`; book headers left out). */
type Row = { loc: Locale; offset: number; range: string; iso: string; label: string; cycle: Cycle; shown: string[][]; around: string[]; at: number };
// b159-1-picker.png: "+ year" once from a fresh picker, Korach to R'eh 2028
const CHUKKAT: Row = { loc: 'diaspora', offset: 1, range: RANGE_P1, iso: '2028-07-01', label: 'Chukkat', cycle: 0,
  shown: [['Torah readings (Chukkat)', 'Shabbat', 'Shabbat afternoon (Balak)', 'Weekday'], ['Haftarah readings (Chukkat)', 'Haftarah']],
  around: ['Korach 24-Jun-2028', 'Rosh Chodesh Tammuz 24-Jun-2028/25-Jun-2028', 'Chukkat 1-Jul-2028', 'Balak 8-Jul-2028', 'Fast of Tammuz 11-Jul-2028',
    'Pinchas 15-Jul-2028', 'Mattot+Masei 22-Jul-2028', 'Rosh Chodesh Av 24-Jul-2028', "D'varim 29-Jul-2028", "Tisha B'Av 1-Aug-2028",
    "Va'etchanan 5-Aug-2028", 'Eikev 12-Aug-2028', "R'eh 19-Aug-2028"], at: 2 };
// b159-2-picker.png: In Israel, Rosh Chodesh Sivan to Rosh Chodesh Av 2026 (Chukkat and Balak apart), cycle on year 3
const BALAK: Row = { loc: 'israel', offset: 0, range: RANGE0, iso: '2026-06-27', label: 'Balak', cycle: 3,
  shown: [['Torah readings (Balak)', 'Shabbat Triennial year 3', 'Shabbat afternoon (Pinchas)', 'Weekday'], ['Haftarah readings (Balak)', 'Haftarah']],
  around: ['Rosh Chodesh Sivan 17-May-2026', 'Shavuot 22-May-2026', 'Nasso 23-May-2026', "B'ha'alotcha 30-May-2026", "Sh'lach 6-Jun-2026",
    'Korach 13-Jun-2026', 'Rosh Chodesh Tammuz 15-Jun-2026/16-Jun-2026', 'Chukkat 20-Jun-2026', 'Balak 27-Jun-2026', 'Fast of Tammuz 2-Jul-2026',
    'Pinchas 4-Jul-2026', 'Mattot+Masei 11-Jul-2026', 'Rosh Chodesh Av 15-Jul-2026'], at: 8 };
// b159-3-picker.png and b159-4-picker.png: V'zot Hab'rachah to Tol'dot 2026
const FALL = ["V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026", 'Sukkot 26-Sep-2026 > 1-Oct-2026', 'Hoshana Rabbah 2-Oct-2026', "Sh'mini Atzeret 3-Oct-2026",
  'Simchat Torah 4-Oct-2026', "B'reisheet 10-Oct-2026", 'Rosh Chodesh Heshvan 11-Oct-2026/12-Oct-2026', 'Noach 17-Oct-2026', "Lech L'cha 24-Oct-2026",
  'Vayeira 31-Oct-2026', 'Chayei Sarah 7-Nov-2026', 'Rosh Chodesh Kislev 10-Nov-2026/11-Nov-2026', "Tol'dot 14-Nov-2026"];
const BREISHEET: Row = { loc: 'diaspora', offset: 0, range: RANGE0, iso: '2026-10-10', label: "B'reisheet", cycle: 3,
  shown: [["Torah readings (B'reisheet)", 'Shabbat Triennial year 3', 'Shabbat afternoon (Noach)', 'Weekday'],
    ["Haftarah readings (B'reisheet)", 'Haftarah: Shabbat Erev Rosh Chodesh']], around: FALL, at: 5 };
const LECH: Row = { loc: 'diaspora', offset: 0, range: RANGE0, iso: '2026-10-24', label: "Lech L'cha", cycle: 1,
  shown: [["Torah readings (Lech L'cha)", 'Shabbat Triennial year 1', 'Shabbat afternoon (Vayeira)', 'Weekday'], ["Haftarah readings (Lech L'cha)", 'Haftarah']],
  around: FALL, at: 8 };
const ROWS = [CHUKKAT, BALAK, BREISHEET, LECH];

/** A line to sing instead: of the same row on another cycle, or of another row (`loc` defaults to the case's). */
type Other = { text: string; cycle?: Cycle; iso?: string; label?: string; loc?: Locale };
type Case = { k: string; f: string; bytes: number; last: number; ends: number; sha: string; tabs: string[]; labels: string[]; top: string[];
  type: string; row: Row; text: string; details: string[]; neighbours: Other[] };
const SEVEN = ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir'];
const RULE = '---------------------';
const det = (head: string, ranges: string[], names = ['Kohen', 'Levi', 'Shlishi', 'Revii', 'Chamishi', 'Shishi', 'Shvii', 'Maftir']) =>
  [head, 'Torah', RULE, ...ranges.map((r, i) => `${names[i]}: ${r}`)];
const tabs = (rs: string[], keys = ['KOHEN', 'LEVI', 'SHLISHI', 'REVII', 'CHAMISHI', 'SHISHI', 'SHVII', 'MAFTIR']) => rs.map((r, i) => `${keys[i]}=${r}`);
const top = (book: string, rs: string[]) => rs.map((r) => { const [a, b] = r.replace(/^[A-Z]+/, '').split('-'); return `${book}. ${a}-${b}`; });
const BALAK_R = ['NUM23:27-23:30', 'NUM24:1-24:9', 'NUM24:10-24:13', 'NUM24:14-24:19', 'NUM24:20-24:25', 'NUM25:1-25:6', 'NUM25:7-25:9', 'NUM25:7-25:9'];
const BREISHEET_R = ['GEN5:1-5:5', 'GEN5:6-5:8', 'GEN5:9-5:14', 'GEN5:15-5:20', 'GEN5:21-5:24', 'GEN5:25-5:31', 'GEN5:32-6:8', 'GEN6:5-6:8'];
const LECH_R = ['GEN12:1-12:3', 'GEN12:4-12:9', 'GEN12:10-12:13', 'GEN12:14-12:20', 'GEN13:1-13:4', 'GEN13:5-13:11', 'GEN13:12-13:18', 'GEN13:16-13:18'];
const CASES: Case[] = [
  { k: '1-chukkat-2028-haftarah', f: 'b159-1-chukkat-2028-haftarah-cm.txt', bytes: 78723, last: 2009, ends: 33,
    sha: '1ca89e5b4685705827a9c1d7cf92bbff7dcfebb075d40111ed4eae762eb232b0', tabs: ['R1=JUD11:1-11:33'], labels: ['Section 1'], top: ['Jud. 11:1-11:33'],
    type: 'Haftarah', row: CHUKKAT, text: 'Haftarah', details: ['Chukkat: Haftarah', 'Haftarah', RULE, 'Reading section 1: JUD11:1-11:33'],
    neighbours: [{ text: 'Haftarah: Shabbat Rosh Chodesh', iso: '2028-06-24', label: 'Korach' }, { text: 'Haftarah', iso: '2028-07-08', label: 'Balak' },
      { text: 'Haftarah', iso: '2026-06-27', label: 'Chukkat+Balak', loc: 'diaspora' }] },
  { k: '2-balak-triennial-3-israel', f: 'b159-2-balak-triennial-3-israel-cm.txt', bytes: 80584, last: 2077, ends: 41,
    sha: '60897cc4a10790be845bef7c6917a634ef1b57fd2967834e8dff66d591c15dc0', tabs: tabs(BALAK_R), labels: SEVEN, top: top('Num', BALAK_R),
    type: 'Torah', row: BALAK, text: 'Shabbat Triennial year 3', details: det('Balak: Shabbat Triennial year 3', BALAK_R),
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 3', iso: '2026-06-20', label: 'Chukkat' }, { text: 'Shabbat Triennial year 3', iso: '2026-07-04', label: 'Pinchas' }] },
  { k: '3-breisheet-triennial-3', f: 'b159-3-breisheet-triennial-3-cm.txt', bytes: 79959, last: 2072, ends: 44,
    sha: '0a02189aabb2d4bcf98ec40589d5ce61c822369c7308362fd90baa51e8cda4c2', tabs: tabs(BREISHEET_R), labels: SEVEN, top: top('Gen', BREISHEET_R),
    type: 'Torah', row: BREISHEET, text: 'Shabbat Triennial year 3', details: det("B'reisheet: Shabbat Triennial year 3", BREISHEET_R),
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 3', iso: '2026-10-17', label: 'Noach' }] },
  { k: '4-lech-lcha-triennial-1', f: 'b159-4-lech-lcha-triennial-1-cm.txt', bytes: 83529, last: 2148, ends: 41,
    sha: '071c0832860c7a36f2c5c99c45f793a3a559c5ede5c6ba403771bb5c3895789e', tabs: tabs(LECH_R), labels: SEVEN, top: top('Gen', LECH_R),
    type: 'Torah', row: LECH, text: 'Shabbat Triennial year 1', details: det("Lech L'cha: Shabbat Triennial year 1", LECH_R),
    neighbours: [{ text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 1', iso: '2026-10-17', label: 'Noach' }, { text: 'Shabbat Triennial year 1', iso: '2026-10-31', label: 'Vayeira' }] },
];
/** neighbour lines that are reference goldens themselves: ours sings each byte for byte (a second, independent anchor) */
const GOLDEN_NEIGHBOURS: [string, Other, string][] = [
  ['2-balak-triennial-3-israel', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b129-6-balak-triennial-year1-cm.txt'],
  ['2-balak-triennial-3-israel', { text: 'Shabbat Triennial year 2', cycle: 2 }, 'b141-2-balak-triennial-2-israel-cm.txt'],
  ['3-breisheet-triennial-3', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b154-5-breisheet-triennial-1-cm.txt'],
  ['3-breisheet-triennial-3', { text: 'Shabbat Triennial year 2', cycle: 2 }, 'b151-1-breisheet-triennial-2-cm.txt'],
  ['3-breisheet-triennial-3', { text: 'Shabbat Triennial year 3', iso: '2026-10-17', label: 'Noach' }, 'b150-1-noach-triennial-3-cm.txt'],
  ['4-lech-lcha-triennial-1', { text: 'Shabbat Triennial year 1', iso: '2026-10-31', label: 'Vayeira' }, 'b111-2-vayeira-tri1.txt'],
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => line(c.row.iso, c.row.label, c.text, c.row.cycle, c.row.loc);
const otherOf = (c: Case, n: Other) => line(n.iso ?? c.row.iso, n.label ?? c.row.label, n.text, n.cycle ?? c.row.cycle, n.loc ?? c.row.loc);
const rangeOn = (day: string, o: number, loc: Locale) => pickerRange(absFromIso(day), o, loc);
const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const rowsIn = (day: string, o: number, loc: Locale) => { const r = rangeOn(day, o, loc); return pickerRows(r.from, r.to, loc, 'all').map((x) => `${x.label} ${x.dates}`); };
const groupsOf = (row: Row, cy: Cycle = row.cycle) => rowOf(row.iso, row.label, cy, row.loc).groups.map((g) => [g.title, ...g.items.map((i) => i.label)]);
const linesOn = (row: Row, cy: Cycle) => rowOf(row.iso, row.label, cy, row.loc).groups[0].items.map((i) => i.label);

describe('b159: phase 2, four readings whole in Common Melody', () => {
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
      expect(tabParts(o).map((t) => tabLabel(t.range))).toEqual(c.top);
      const { reading, it: item } = itemOf(c.row.iso, c.row.label, c.text, c.row.cycle, c.row.loc);
      expect(detailsText(reading, item).split('\n')).toEqual(c.details);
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
  it('positive control: the four goldens are four different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('the ranges and rows each pick was made in, on capture day 2026-12-16 (pinned, not the clock; item 1: + year x1 from a fresh picker, range1.png)', () => {
    for (const row of ROWS) {
      expect(lab(rangeOn(DAY, row.offset, row.loc)), `${row.label} at ${row.offset} ${row.loc}`).toBe(row.range);
      const rs = rowsIn(DAY, row.offset, row.loc), i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} ${row.iso}`).toEqual(row.around);
    }
    // range1.png is pixel-equal to the 14-Dec reference, and b149's day (2026-12-15) showed it too: the +1 range does not
    // move daily while the default range does (range-default.png)
    for (const d of [DAY, B149_DAY, '2026-12-14']) expect(lab(rangeOn(d, 1, 'diaspora')), d).toBe(RANGE_P1);
    expect(lab(rangeOn(B149_DAY, 0, 'diaspora'))).toBe('25-Nov.-2025..4-Jan.-2028');
    expect(lab(rangeOn(DAY, 0, 'israel'))).toBe(RANGE0);
    // red: the neighbouring offsets are other ranges; Chukkat 2028 is outside the default range
    for (const other of [-1, 0, 2]) expect(lab(rangeOn(DAY, other, 'diaspora')), `offset ${other}`).not.toBe(RANGE_P1);
    expect(rowsIn(DAY, 0, 'diaspora')).not.toContain('Chukkat 1-Jul-2028');
    // red: in Diaspora 2026 Chukkat and Balak are read together, so there is no Balak row on 27-Jun-2026
    expect(rowsIn(DAY, 0, 'diaspora')).not.toContain('Balak 27-Jun-2026');
    expect(rowsIn(DAY, 0, 'diaspora')).toContain('Chukkat+Balak 27-Jun-2026');
  });
  it('the cycle dropdown: each Triennial item\'s line exists only with its own year; item 1\'s row shows its Annual "Shabbat"', () => {
    for (const c of CASES.filter((x) => x.row.cycle !== 0)) {
      expect(linesOn(c.row, c.row.cycle)).toContain(c.text);
      for (const cy of ([0, 1, 2, 3] as const).filter((x) => x !== c.row.cycle)) expect(linesOn(c.row, cy), `${c.k} cycle ${cy}`).not.toContain(c.text);
    }
    expect(linesOn(CHUKKAT, 0)).toContain('Shabbat');
    for (const cy of [1, 2, 3] as const) expect(linesOn(CHUKKAT, cy), `cycle ${cy}`).not.toContain('Shabbat');
  });
  for (const [k, n, g] of GOLDEN_NEIGHBOURS) it(`pinned equal: ${k} neighbour ${JSON.stringify(n)} = ${g}`, () => {
      const c = caseOf(k);
      expect(c.neighbours, k).toContainEqual(n);
      expect(report(play(otherOf(c, n)), golden(g)), `${k} vs ${g}`).toBe('byte-identical');
  });
  it('pinned equal: item 1\'s "Haftarah" line sings the same string on its other rows (Diaspora 23-Jun-2029, In Israel 20-Jun-2026 and 1-Jul-2028)', () => {
    const g = golden(caseOf('1-chukkat-2028-haftarah').f);
    for (const [iso, loc] of [['2029-06-23', 'diaspora'], ['2026-06-20', 'israel'], ['2028-07-01', 'israel']] as const)
      expect(report(play(line(iso, 'Chukkat', 'Haftarah', 0, loc)), g), `${iso} ${loc}`).toBe('byte-identical');
  });
  it('red: a golden against another melody or a neighbour line (another cycle year or Annual, the row before or after) is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), g = golden(c.f);
      for (const other of [SPIRO, BINDER]) {
        const s = styleOf(o, other);
        expect(s.name.trim(), c.k).toBe(other);
        expect(play(o, s) === g, `${c.k} in ${other}`).toBe(false);
      }
      expect(c.neighbours.length, c.k).toBeGreaterThanOrEqual(2);
      for (const n of c.neighbours) expect(play(otherOf(c, n)) === g, `${c.k} vs ${JSON.stringify(n)}`).toBe(false);
    }
    // the gate's own comparison goes red on a one-byte change, for every golden
    for (const c of CASES) {
      const call = play(optOf(c)), g = golden(c.f);
      const flipped = call.slice(0, 2000) + (call[2000] === 'A' ? 'B' : 'A') + call.slice(2001);
      expect(report(call, g), c.k).toBe('byte-identical');
      expect(report(flipped, g), c.k).not.toBe('byte-identical');
    }
  });
}, 600000);
