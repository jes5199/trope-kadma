// THE b155 GATE (reference batch 155, reference #53230, 2026-12-15: tt-handoff/shots/b155/README.txt, SHA256SUMS verified (34 files);
// copies in tests/fixtures/golden/b155-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in
// "Ashkenazic - Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is
// Verified in Common Melody too. TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab
// ticked, toolbar Play from the first tab's w1 to the end, one speak call each. All readings, Diaspora, the default range
// 25-Nov.-2025..4-Jan.-2028 (item 3: "+ year" 8 times from a fresh picker before any row is selected, 26-Nov.-2033..5-Jan.-2036,
// range3.png). CAPTURE DAY 2026-12-15 (pinned, not the clock). Triennial items: the row selected first, then the cycle
// dropdown. Items 1, 3, 4 are opened from the picker row and line *-picker.png shows (rowOptions, Details = our tabs,
// *-top.png = the tab row). Item 2 as b64: Readings > Custom readings, type Torah, Rishon only (b155-2-dialog0.png /
// -dialog.png), unnamed, not saved, opened (b155-2-opened.png: "Customized reading", one tab Lev. 2:13-2:14), Play from w1.
//   1  Vayikra 21-Mar-2026 (Triennial year 1) "Shabbat Triennial year 1" (Lev 1:1-2:16, Shvii = Maftir 2:14-16)
//                                                                                                             77,444 B  marks 0..1990
//   2  Custom Torah, Rishon = LEV2:13-2:14                                                                      5,171 B  marks 0..132
//   3  Vayakhel 3-Mar-2035 (+ year x8, Triennial year 2) "Shabbat Triennial year 2" (Exo 37:17-38:20, Maftir 38:18-20)
//                                                                                                             78,655 B  marks 0..2042
//   4  Yitro 7-Feb-2026 "Shabbat" (Exo 18:1-20:23, Maftir 20:19-23)                                           182,805 B  marks 0..4692
// Results: docs/OBSERVED.md "reference batch 155".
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
import { CUSTOM_TYPES, UNSAVED_TITLE, customCatalog, customType, openedName, rangeProblem, slotText } from '../../src/core/custom/custom';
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
/** The classic Custom readings form's Open, unnamed, type Torah, Rishon only (b150-3-dialog.png). */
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

const DAY = '2026-12-15';
const RANGE0 = '25-Nov.-2025..4-Jan.-2028', RANGE_P8 = '26-Nov.-2033..5-Jan.-2036';
/** A picker shot: the location and range offset, the row and its cycle, its lines, and the left list's rows (`around`, the
 *  row at `at`; book headers left out). */
type Row = { loc: Locale; offset: number; range: string; iso: string; label: string; cycle: Cycle; shown: string[][]; around: string[]; at: number };
// b155-1-picker.png: Ki Tissa to B'har+B'chukotai 2026
const VAYIKRA: Row = { loc: 'diaspora', offset: 0, range: RANGE0, iso: '2026-03-21', label: 'Vayikra', cycle: 1,
  shown: [['Torah readings (Vayikra)', 'Shabbat Triennial year 1', 'Shabbat afternoon (Tzav)', 'Weekday'], ['Haftarah readings (Vayikra)', 'Haftarah']],
  around: ['Ki Tissa 7-Mar-2026', "Vayakhel+P'kudei 14-Mar-2026", 'Rosh Chodesh Nisan 19-Mar-2026', 'Vayikra 21-Mar-2026', 'Tzav 28-Mar-2026',
    'Pesach 2-Apr-2026 > 9-Apr-2026', "Sh'mini 11-Apr-2026", 'Rosh Chodesh Iyyar 17-Apr-2026/18-Apr-2026', "Tazria+M'tzora 18-Apr-2026",
    "Acharei+K'doshim 25-Apr-2026", 'Emor 2-May-2026', "B'har+B'chukotai 9-May-2026"], at: 3 };
// b155-3-picker.png: "+ year" 8 times from a fresh picker, T'rumah to Rosh Chodesh Nisan 2035 (the data's "Most Ashkenzim" as written)
const VAYAKHEL: Row = { loc: 'diaspora', offset: 8, range: RANGE_P8, iso: '2035-03-03', label: 'Vayakhel', cycle: 2,
  shown: [['Torah readings (Vayakhel)', 'Shabbat Triennial year 2', "Shabbat afternoon (P'kudei)", 'Weekday'],
    ['Haftarah readings (Vayakhel)', 'Haftarah: Most Ashkenzim', 'Haftarah: Sephardim and Chabad']],
  around: ["T'rumah 10-Feb-2035", "T'tzaveh 17-Feb-2035", 'Ki Tissa 24-Feb-2035', 'Vayakhel 3-Mar-2035', "P'kudei 10-Mar-2035",
    'Rosh Chodesh Adar II 11-Mar-2035/12-Mar-2035', 'Vayikra 17-Mar-2035', 'Fast of Esther 22-Mar-2035', 'Tzav 24-Mar-2035', 'Purim 25-Mar-2035',
    "Sh'mini 31-Mar-2035", 'Tazria 7-Apr-2035', 'Rosh Chodesh Nisan 10-Apr-2035'], at: 3 };
// b155-4-picker.png: Sh'mot to Vayakhel+P'kudei 2026 (the rows b154-3-picker.png showed)
const YITRO: Row = { loc: 'diaspora', offset: 0, range: RANGE0, iso: '2026-02-07', label: 'Yitro', cycle: 0,
  shown: [['Torah readings (Yitro)', 'Shabbat', 'Shabbat afternoon (Mishpatim)', 'Weekday'],
    ['Haftarah readings (Yitro)', 'Haftarah: Most Ashkenazim', 'Haftarah: Sephardim and Chabad']],
  around: ["Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026", 'Rosh Chodesh Shevat 19-Jan-2026', 'Bo 24-Jan-2026', "B'shalach 31-Jan-2026", 'Yitro 7-Feb-2026',
    'Mishpatim 14-Feb-2026', 'Rosh Chodesh Adar 17-Feb-2026/18-Feb-2026', "T'rumah 21-Feb-2026", "T'tzaveh 28-Feb-2026", 'Fast of Esther 2-Mar-2026',
    'Purim 3-Mar-2026', 'Ki Tissa 7-Mar-2026', "Vayakhel+P'kudei 14-Mar-2026"], at: 5 };
const ROWS = [VAYIKRA, VAYAKHEL, YITRO];

/** A line to sing instead: of the same row on another cycle, or of another row. */
type Other = { text: string; cycle?: Cycle; iso?: string; label?: string };
type Case = { k: string; f: string; bytes: number; last: number; ends: number; sha: string; tabs: string[]; labels: string[]; top: string[];
  /** a catalogue item: its row and line, its Details pane, and neighbour lines that sing another string (red) */
  row?: Row; text?: string; details?: string[]; neighbours?: Other[];
  /** a custom item: its Rishon range (book, chapter, verse to chapter, verse), and ranges a verse longer or shorter (red) */
  range?: [string, number, number, number, number]; others?: string[] };
const SEVEN = ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir'];
const RULE = '---------------------';
const det = (head: string, ranges: string[], names = ['Kohen', 'Levi', 'Shlishi', 'Revii', 'Chamishi', 'Shishi', 'Shvii', 'Maftir']) =>
  [head, 'Torah', RULE, ...ranges.map((r, i) => `${names[i]}: ${r}`)];
const tabs = (rs: string[], keys = ['KOHEN', 'LEVI', 'SHLISHI', 'REVII', 'CHAMISHI', 'SHISHI', 'SHVII', 'MAFTIR']) => rs.map((r, i) => `${keys[i]}=${r}`);
const top = (book: string, rs: string[]) => rs.map((r) => { const [a, b] = r.replace(/^[A-Z]+/, '').split('-'); return `${book}. ${a}-${b}`; });
const VAYIKRA_R = ['LEV1:1-1:4', 'LEV1:5-1:9', 'LEV1:10-1:13', 'LEV1:14-1:17', 'LEV2:1-2:6', 'LEV2:7-2:13', 'LEV2:14-2:16', 'LEV2:14-2:16'];
const VAYAKHEL_R = ['EXO37:17-37:19', 'EXO37:20-37:24', 'EXO37:25-37:29', 'EXO38:1-38:3', 'EXO38:4-38:8', 'EXO38:9-38:15', 'EXO38:16-38:20', 'EXO38:18-38:20'];
const YITRO_R = ['EXO18:1-18:12', 'EXO18:13-18:23', 'EXO18:24-18:27', 'EXO19:1-19:6', 'EXO19:7-19:19', 'EXO19:20-20:14', 'EXO20:15-20:23', 'EXO20:19-20:23'];
const CASES: Case[] = [
  { k: '1-vayikra-triennial-1', f: 'b155-1-vayikra-triennial-1-cm.txt', bytes: 77444, last: 1990, ends: 36,
    sha: 'dbc40fde3d24d630bfc5c53863d5f39157d813d8e66db54e3491588afecce47e', tabs: tabs(VAYIKRA_R), labels: SEVEN, top: top('Lev', VAYIKRA_R),
    details: det('Vayikra: Shabbat Triennial year 1', VAYIKRA_R), row: VAYIKRA, text: 'Shabbat Triennial year 1',
    neighbours: [{ text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 1', iso: '2026-03-28', label: 'Tzav' }] },
  { k: '2-custom-lev2_13-14', f: 'b155-2-custom-lev2_13-14-cm.txt', bytes: 5171, last: 132, ends: 2,
    sha: '078be9e2b10d3866e6ac3001d9a94fab7e6d98ad79640cb81e72123b454c5889', tabs: ['KOHEN=LEV2:13-2:14'], labels: ['Rishon'], top: ['Lev. 2:13-2:14'],
    range: ['LEV', 2, 13, 2, 14], others: ['LEV2:13-2:15', 'LEV2:12-2:14', 'LEV2:13-2:13'] },
  { k: '3-vayakhel-2035-triennial-2', f: 'b155-3-vayakhel-2035-triennial-2-cm.txt', bytes: 78655, last: 2042, ends: 36,
    sha: '7962144cc8f76a795ba02a055788e0ce0b5950a6a982cb8a180e9d4089f2616d', tabs: tabs(VAYAKHEL_R), labels: SEVEN, top: top('Exo', VAYAKHEL_R),
    details: det('Vayakhel: Shabbat Triennial year 2', VAYAKHEL_R), row: VAYAKHEL, text: 'Shabbat Triennial year 2',
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 2', iso: '2035-02-24', label: 'Ki Tissa' }, { text: 'Shabbat Triennial year 2: Shabbat Shekalim', iso: '2035-03-10', label: "P'kudei" }] },
  { k: '4-yitro-shabbat', f: 'b155-4-yitro-shabbat-cm.txt', bytes: 182805, last: 4692, ends: 76,
    sha: 'a723c45f51c23161cd9bb58c358d64c80220cf9b6ce75b5444ff80a89bbd584f', tabs: tabs(YITRO_R), labels: SEVEN, top: top('Exo', YITRO_R),
    details: det('Yitro: Shabbat', YITRO_R), row: YITRO, text: 'Shabbat',
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat Triennial year 3', cycle: 3 },
      { text: 'Shabbat', iso: '2026-01-31', label: "B'shalach" }, { text: 'Shabbat Shekalim', iso: '2026-02-14', label: 'Mishpatim' }] },
];
/** neighbour lines that are reference goldens themselves: ours sings each byte for byte (a second, independent anchor) */
const GOLDEN_NEIGHBOURS: [string, Other, string][] = [
  ['1-vayikra-triennial-1', { text: 'Shabbat Triennial year 1', iso: '2026-03-28', label: 'Tzav' }, 'b153-1-tzav-triennial-1-cm.txt'],
  ['3-vayakhel-2035-triennial-2', { text: 'Shabbat Triennial year 3', cycle: 3 }, 'b144-5-vayakhel-triennial-3-2035-cm.txt'],
  ['3-vayakhel-2035-triennial-2', { text: 'Shabbat', cycle: 0 }, 'b152-4-vayakhel-2035-cm.txt'],
  ['4-yitro-shabbat', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b151-3-yitro-triennial-1-cm.txt'],
  ['4-yitro-shabbat', { text: 'Shabbat Triennial year 2', cycle: 2 }, 'b145-6-yitro-triennial-2-cm.txt'],
  ['4-yitro-shabbat', { text: 'Shabbat Triennial year 3', cycle: 3 }, 'b145-6-yitro-triennial-2-cm.txt'],
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const rangeOf = (c: Case) => slotText(...c.range!);
const optOf = (c: Case) => (c.range ? custom(rangeOf(c)) : line(c.row!.iso, c.row!.label, c.text!, c.row!.cycle, c.row!.loc));
const otherOf = (c: Case, n: Other) => line(n.iso ?? c.row!.iso, n.label ?? c.row!.label, n.text, n.cycle ?? c.row!.cycle, c.row!.loc);
const rangeOn = (day: string, o: number, loc: Locale) => pickerRange(absFromIso(day), o, loc);
const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const rowsIn = (day: string, o: number, loc: Locale) => { const r = rangeOn(day, o, loc); return pickerRows(r.from, r.to, loc, 'all').map((x) => `${x.label} ${x.dates}`); };
const groupsOf = (row: Row, cy: Cycle = row.cycle) => rowOf(row.iso, row.label, cy, row.loc).groups.map((g) => [g.title, ...g.items.map((i) => i.label)]);
const linesOn = (row: Row, cy: Cycle) => rowOf(row.iso, row.label, cy, row.loc).groups[0].items.map((i) => i.label);

describe('b155: phase 2, four readings whole in Common Melody', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last})`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k} opens the tabs its ${c.row ? 'Details and ' : ''}tab row show${c.row ? ', from a row whose groups list the lines its picker shot shows' : ''}`, () => {
      if (c.row) expect(groupsOf(c.row)).toEqual(c.row.shown);
      const o = optOf(c);
      expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).toEqual(c.tabs);
      expect(tabParts(o).map((t) => t.label)).toEqual(c.labels);
      expect(tabParts(o).map((t) => tabLabel(t.range))).toEqual(c.top);
      if (c.row) {
        const { reading, it: item } = itemOf(c.row.iso, c.row.label, c.text!, c.row.cycle, c.row.loc);
        expect(detailsText(reading, item).split('\n')).toEqual(c.details);
      }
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
  it('positive control: the four goldens are four different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('the custom dialog (b155-2-dialog.png): type Torah, the eight slots, Rishon set by Edit and nothing else; opened as "Customized reading"', () => {
    expect(CUSTOM_TYPES.map((t) => t.label)).toEqual(['Torah', 'Haftarah', 'Megillah', 'High Holidays Torah']);
    expect(customType('torah').slots.map((s) => s.label)).toEqual(['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', 'Shvii', 'Maftir']);
    const c = caseOf('2-custom-lev2_13-14');
    expect(rangeOf(c)).toBe('LEV2:13-2:14');
    expect(rangeProblem(db, 'torah', rangeOf(c))).toBeNull();
    expect(openedName({ name: '', type: 'torah', slots: { KOHEN: rangeOf(c) } }).name).toBe(UNSAVED_TITLE);
    expect(UNSAVED_TITLE).toBe('Customized reading');
  });
  it('item 2 straddles item 1\'s Shishi/Sh\'vi\'i boundary: Vayikra year 1\'s Shishi ends on 2:13 and its Sh\'vi\'i starts on 2:14', () => {
    expect(VAYIKRA_R.slice(5, 7)).toEqual(['LEV2:7-2:13', 'LEV2:14-2:16']);
  });
  it('the ranges and rows each pick was made in, on capture day 2026-12-15 (pinned, not the clock; item 3: + year x8 from a fresh picker, range3.png)', () => {
    for (const row of ROWS) {
      expect(lab(rangeOn(DAY, row.offset, row.loc)), `${row.label} at ${row.offset} ${row.loc}`).toBe(row.range);
      const rs = rowsIn(DAY, row.offset, row.loc), i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} ${row.iso}`).toEqual(row.around);
    }
    // red: the neighbouring offsets are other ranges; the day before shows another default range; Vayakhel 2035 is outside the default range
    for (const other of [-1, 1, 7, 9]) {
      expect(lab(rangeOn(DAY, other, 'diaspora')), `offset ${other}`).not.toBe(RANGE0);
      expect(lab(rangeOn(DAY, other, 'diaspora')), `offset ${other}`).not.toBe(RANGE_P8);
    }
    expect(lab(rangeOn('2026-12-14', 0, 'diaspora'))).toBe('24-Nov.-2025..3-Jan.-2028');
    expect(rowsIn(DAY, 0, 'diaspora')).not.toContain('Vayakhel 3-Mar-2035');
    expect(rowsIn(DAY, 7, 'diaspora')).not.toContain('Vayakhel 3-Mar-2035');
  });
  it('the cycle dropdown: each Triennial item\'s line exists only with its own year; Yitro\'s Annual "Shabbat" only on Annual', () => {
    for (const c of CASES.filter((x) => x.row)) {
      expect(linesOn(c.row!, c.row!.cycle)).toContain(c.text);
      for (const cy of ([0, 1, 2, 3] as const).filter((x) => x !== c.row!.cycle)) expect(linesOn(c.row!, cy), `${c.k} cycle ${cy}`).not.toContain(c.text);
    }
  });
  it('pinned equal: neighbour lines that are door goldens (b153-1, b144-5, b152-4, b151-3, b145-6 twice) are sung byte for byte', () => {
    for (const [k, n, g] of GOLDEN_NEIGHBOURS) {
      const c = caseOf(k);
      expect(c.neighbours, k).toContainEqual(n);
      expect(report(play(otherOf(c, n)), golden(g)), `${k} vs ${g}`).toBe('byte-identical');
    }
  });
  it('red: a golden against another melody, a neighbour line (another cycle year or Annual, the row before or after) or a custom range a verse longer or shorter is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), g = golden(c.f);
      for (const other of [SPIRO, BINDER]) {
        const s = styleOf(o, other);
        expect(s.name.trim(), c.k).toBe(other);
        expect(play(o, s) === g, `${c.k} in ${other}`).toBe(false);
      }
      const ns = c.range ? c.others!.map((r) => custom(r)) : c.neighbours!.map((n) => otherOf(c, n));
      expect(ns.length, c.k).toBeGreaterThanOrEqual(2);
      for (const [j, n] of ns.entries()) expect(play(n) === g, `${c.k} vs ${c.others?.[j] ?? JSON.stringify(c.neighbours![j])}`).toBe(false);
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
