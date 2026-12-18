// THE b171 GATE (reference batch 171, reference #53478, 2026-12-17: tt-handoff/shots/b171/README.txt, SHA256SUMS verified (32 files);
// copies in tests/fixtures/golden/b171-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in
// "Ashkenazic - Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is
// Verified in Common Melody too. TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab
// ticked, toolbar Play from the first tab's w1 to the end, one speak call each. All readings, Diaspora. Capture day
// 2026-12-17, the default range 27-Nov.-2025..6-Jan.-2028. Triennial items: the row selected first, then the cycle dropdown.
// Items 1, 2, 4 are opened from the picker row and line *-picker.png shows (rowOptions, Details = our tabs, *-top.png = the
// tab row). Item 3 as b64: Readings > Custom readings, type Torah, Rishon only (b171-3-dialog0.png / -dialog.png), unnamed,
// not saved, opened (b171-3-opened.png: "Customized reading", one tab Lev. 4:21-4:22), Play from w1.
//   1  Chayei Sarah 7-Nov-2026 (Triennial year 2) "Shabbat Triennial year 2" (Gen 24:10-52, Shvii and Maftir 24:50-52)  102,755 B  marks 0..2654
//   2  Vayikra 21-Mar-2026 (Triennial year 2) "Shabbat Triennial year 2" (Lev 3:1-4:26, Maftir 4:24-26)                 105,646 B  marks 0..2707
//   3  Custom Torah, Rishon = LEV4:21-4:22 (across item 2's Shishi/Sh'vi'i boundary)                                      5,038 B  marks 0..131
//   4  Korach 20-Jun-2026 (Annual) "Shabbat" (Num 16:1-18:32, Maftir 18:30-32)                                           234,841 B  marks 0..6025
// Results: docs/OBSERVED.md "reference batch 171".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType, typeLabel } from '../../src/core/melody/styles';
import { auxType, melodyRowTypes } from '../../src/core/melody/auxMelody';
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
const CM = 'Ashkenazic - Common Melody', SPIRO = 'Ashkenazic - Spiro', BINDER = 'Ashkenazic - Binder', IDELSOHN = 'Sephardic - Moroccan - (Idelsohn)';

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
/** The classic Custom readings form's Open, unnamed, type Torah, Rishon only (b171-3-dialog.png). */
const custom = (range: string): SedrotOption => customCatalog([openedName({ name: '', type: 'torah', slots: { KOHEN: range } })], db)[0].options[0];
const styleOf = (o: SedrotOption, name = CM): Style => chosenStyle(styles, styleType(o.type), name)!;
/** The toolbar's Play with nothing selected on the first tab, every tab ticked: the whole call. */
const play = (o: SedrotOption, style: Style = styleOf(o)) => {
  const r = readerChant(db, o, tabParts(o)[0].key, {}, playSpan({ kind: 'play' }, null, [], 0), style, DEFAULT_PREFS, null);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
const verseEnds = (s: string) => (s.match(/\.\]/g) ?? []).length;

const DAY = '2026-12-17';
const RANGE0 = '27-Nov.-2025..6-Jan.-2028';
/** A picker shot: the row and its cycle, its lines (`shown`), and the left list's rows (`around`, the row at `at`; book
 *  headers left out). */
type Row = { iso: string; label: string; cycle: Cycle; shown: string[][]; around: string[]; at: number };
// b171-1-picker.png: V'zot Hab'rachah to Tol'dot 2026 (the rows b150-5-picker.png showed; B'reisheet's header left out)
const CHAYEI: Row = { iso: '2026-11-07', label: 'Chayei Sarah', cycle: 2,
  shown: [['Torah readings (Chayei Sarah)', 'Shabbat Triennial year 2', "Shabbat afternoon (Tol'dot)", 'Weekday'], ['Haftarah readings (Chayei Sarah)', 'Haftarah']],
  around: ["V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026", 'Sukkot 26-Sep-2026 > 1-Oct-2026', 'Hoshana Rabbah 2-Oct-2026', "Sh'mini Atzeret 3-Oct-2026",
    'Simchat Torah 4-Oct-2026', "B'reisheet 10-Oct-2026", 'Rosh Chodesh Heshvan 11-Oct-2026/12-Oct-2026', 'Noach 17-Oct-2026', "Lech L'cha 24-Oct-2026",
    'Vayeira 31-Oct-2026', 'Chayei Sarah 7-Nov-2026', 'Rosh Chodesh Kislev 10-Nov-2026/11-Nov-2026', "Tol'dot 14-Nov-2026"], at: 10 };
// b171-2-picker.png: Ki Tissa to B'har+B'chukotai 2026 (the rows b166-3-picker.png showed; Vayikra's header left out)
const VAYIKRA: Row = { iso: '2026-03-21', label: 'Vayikra', cycle: 2,
  shown: [['Torah readings (Vayikra)', 'Shabbat Triennial year 2', 'Shabbat afternoon (Tzav)', 'Weekday'], ['Haftarah readings (Vayikra)', 'Haftarah']],
  around: ['Ki Tissa 7-Mar-2026', "Vayakhel+P'kudei 14-Mar-2026", 'Rosh Chodesh Nisan 19-Mar-2026', 'Vayikra 21-Mar-2026', 'Tzav 28-Mar-2026',
    'Pesach 2-Apr-2026 > 9-Apr-2026', "Sh'mini 11-Apr-2026", 'Rosh Chodesh Iyyar 17-Apr-2026/18-Apr-2026', "Tazria+M'tzora 18-Apr-2026",
    "Acharei+K'doshim 25-Apr-2026", 'Emor 2-May-2026', "B'har+B'chukotai 9-May-2026"], at: 3 };
// b171-4-picker.png: B'har+B'chukotai to Mattot+Masei 2026 (the rows b167-5-picker.png showed; B'midbar's header left out), Annual
const KORACH: Row = { iso: '2026-06-20', label: 'Korach', cycle: 0,
  shown: [['Torah readings (Korach)', 'Shabbat', 'Shabbat afternoon (Chukkat)', 'Weekday'], ['Haftarah readings (Korach)', 'Haftarah']],
  around: ["B'har+B'chukotai 9-May-2026", "B'midbar 16-May-2026", 'Rosh Chodesh Sivan 17-May-2026', 'Shavuot 22-May-2026/23-May-2026', 'Nasso 30-May-2026',
    "B'ha'alotcha 6-Jun-2026", "Sh'lach 13-Jun-2026", 'Rosh Chodesh Tammuz 15-Jun-2026/16-Jun-2026', 'Korach 20-Jun-2026', 'Chukkat+Balak 27-Jun-2026',
    'Fast of Tammuz 2-Jul-2026', 'Pinchas 4-Jul-2026', 'Mattot+Masei 11-Jul-2026'], at: 8 };
const ROWS = [CHAYEI, VAYIKRA, KORACH];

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
const CHAYEI_R = ['GEN24:10-24:14', 'GEN24:15-24:20', 'GEN24:21-24:26', 'GEN24:27-24:33', 'GEN24:34-24:41', 'GEN24:42-24:49', 'GEN24:50-24:52', 'GEN24:50-24:52'];
const VAYIKRA_R = ['LEV3:1-3:5', 'LEV3:6-3:11', 'LEV3:12-3:17', 'LEV4:1-4:7', 'LEV4:8-4:12', 'LEV4:13-4:21', 'LEV4:22-4:26', 'LEV4:24-4:26'];
const KORACH_R = ['NUM16:1-16:13', 'NUM16:14-16:19', 'NUM16:20-17:8', 'NUM17:9-17:15', 'NUM17:16-17:24', 'NUM17:25-18:20', 'NUM18:21-18:32', 'NUM18:30-18:32'];
const CASES: Case[] = [
  { k: '1-chayei-sarah-triennial-2', f: 'b171-1-chayei-sarah-triennial-2-cm.txt', bytes: 102755, last: 2654, ends: 46,
    sha: '5e331a0c935f1d0af37cfb2bc4c4bb8d22fc6843ac2d1432ddddec116ed8a6d8', tabs: tabs(CHAYEI_R), labels: SEVEN, top: top('Gen', CHAYEI_R),
    row: CHAYEI, text: 'Shabbat Triennial year 2', details: det('Chayei Sarah: Shabbat Triennial year 2', CHAYEI_R),
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 2', iso: '2026-10-31', label: 'Vayeira' }, { text: 'Shabbat Triennial year 2', iso: '2026-11-14', label: "Tol'dot" }] },
  { k: '2-vayikra-triennial-2', f: 'b171-2-vayikra-triennial-2-cm.txt', bytes: 105646, last: 2707, ends: 46,
    sha: '8c6b336adc3795e19aff7d843189739e71627704c9d1e5d7e4ea4e3d93173afd', tabs: tabs(VAYIKRA_R), labels: SEVEN, top: top('Lev', VAYIKRA_R),
    row: VAYIKRA, text: 'Shabbat Triennial year 2', details: det('Vayikra: Shabbat Triennial year 2', VAYIKRA_R),
    // the row before (Vayakhel+P'kudei 14-Mar-2026) is Shabbat HaChodesh, with no plain year-2 line: the row after only
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 2', iso: '2026-03-28', label: 'Tzav' }] },
  { k: '3-custom-lev4_21-22', f: 'b171-3-custom-lev4_21-22-cm.txt', bytes: 5038, last: 131, ends: 2,
    sha: 'c603da3bddcf2948c687a542cce652a46da4503816e31ab58855bf090871a54a', tabs: ['KOHEN=LEV4:21-4:22'], labels: ['Rishon'], top: ['Lev. 4:21-4:22'],
    range: ['LEV', 4, 21, 4, 22], others: ['LEV4:21-4:23', 'LEV4:20-4:22', 'LEV4:21-4:21', 'LEV4:22-4:22'] },
  { k: '4-korach-shabbat', f: 'b171-4-korach-shabbat-cm.txt', bytes: 234841, last: 6025, ends: 98,
    sha: 'b5fa1e288e057a12312a726b6564d0d9830358dbd52c0e7d8e6049707c6db31a', tabs: tabs(KORACH_R), labels: SEVEN, top: top('Num', KORACH_R),
    row: KORACH, text: 'Shabbat', details: det('Korach: Shabbat', KORACH_R),
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat Triennial year 3', cycle: 3 },
      { text: 'Shabbat', iso: '2026-06-13', label: "Sh'lach" }, { text: 'Shabbat', iso: '2026-06-27', label: 'Chukkat+Balak' }] },
];
/** neighbour lines that are reference goldens themselves: ours sings each byte for byte (a second, independent anchor) */
const GOLDEN_NEIGHBOURS: [string, Other, string, string?][] = [
  ['1-chayei-sarah-triennial-2', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b154-1-chayei-sarah-triennial-1-cm.txt'],
  ['1-chayei-sarah-triennial-2', { text: 'Shabbat Triennial year 3', cycle: 3 }, 'b150-5-chayei-sarah-triennial-3-cm.txt'],
  ['1-chayei-sarah-triennial-2', { text: 'Shabbat Triennial year 2', iso: '2026-11-14', label: "Tol'dot" }, 'b162-2-toldot-triennial-2-cm.txt'],
  // the same row's Annual line in Idelsohn (b94-4)
  ['1-chayei-sarah-triennial-2', { text: 'Shabbat', cycle: 0 }, 'b94-4-chayeisarah-shabbat.txt', IDELSOHN],
  ['2-vayikra-triennial-2', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b155-1-vayikra-triennial-1-cm.txt'],
  ['2-vayikra-triennial-2', { text: 'Shabbat Triennial year 3', cycle: 3 }, 'b166-3-vayikra-triennial-3-cm.txt'],
  ['2-vayikra-triennial-2', { text: 'Shabbat Triennial year 2', iso: '2026-03-28', label: 'Tzav' }, 'b151-2-tzav-triennial-2-cm.txt'],
  ['4-korach-shabbat', { text: 'Shabbat Triennial year 2', cycle: 2 }, 'b169-2-korach-triennial-2-cm.txt'],
  ['4-korach-shabbat', { text: 'Shabbat Triennial year 3', cycle: 3 }, 'b167-5-korach-triennial-3-cm.txt'],
  // item 4's own line in Idelsohn (b95-2), and the row before's in Idelsohn (b100-1)
  ['4-korach-shabbat', { text: 'Shabbat' }, 'b95-2-korach-shabbat.txt', IDELSOHN],
  ['4-korach-shabbat', { text: 'Shabbat', iso: '2026-06-13', label: "Sh'lach" }, 'b100-1-shlach-shabbat.txt', IDELSOHN],
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const rangeOf = (c: Case) => slotText(...c.range!);
const optOf = (c: Case) => (c.range ? custom(rangeOf(c)) : line(c.row!.iso, c.row!.label, c.text!, c.row!.cycle));
const otherOf = (c: Case, n: Other) => line(n.iso ?? c.row!.iso, n.label ?? c.row!.label, n.text, n.cycle ?? c.row!.cycle);
const rangeOn = (day: string, o = 0) => pickerRange(absFromIso(day), o, 'diaspora');
const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const rowsIn = (day: string) => { const r = rangeOn(day); return pickerRows(r.from, r.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`); };
const groupsOf = (row: Row, cy: Cycle = row.cycle) => rowOf(row.iso, row.label, cy).groups.map((g) => [g.title, ...g.items.map((i) => i.label)]);
const linesOn = (row: Row, cy: Cycle) => rowOf(row.iso, row.label, cy).groups[0].items.map((i) => i.label);

describe('b171: phase 2, four readings whole in Common Melody', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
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
        const { reading, it: item } = itemOf(c.row.iso, c.row.label, c.text!, c.row.cycle);
        expect(detailsText(reading, item).split('\n')).toEqual(c.details);
      }
      expect(styleOf(o).name.trim()).toBe(CM);
      expect(typeLabel(styleType(o.type)), c.k).toBe('Torah');
      // What you hear (b171-*-style.png): one melody box
      expect(melodyRowTypes(o), c.k).toEqual({ melody: 'Torah', aux: null });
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
  it('the custom dialog (b171-3-dialog.png): type Torah, the eight slots, Rishon set by Edit and nothing else; opened as "Customized reading"', () => {
    expect(CUSTOM_TYPES.map((t) => t.label)).toEqual(['Torah', 'Haftarah', 'Megillah', 'High Holidays Torah']);
    expect(customType('torah').slots.map((s) => s.label)).toEqual(['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', 'Shvii', 'Maftir']);
    const c = caseOf('3-custom-lev4_21-22');
    expect(rangeOf(c)).toBe('LEV4:21-4:22');
    expect(rangeProblem(db, 'torah', rangeOf(c))).toBeNull();
    expect(openedName({ name: '', type: 'torah', slots: { KOHEN: rangeOf(c) } }).name).toBe(UNSAVED_TITLE);
    expect(UNSAVED_TITLE).toBe('Customized reading');
  });
  it("item 3 straddles item 2's aliyah boundary: Vayikra year 2's Shishi ends on 4:21 and its Sh'vi'i starts on 4:22", () => {
    expect(VAYIKRA_R.slice(5, 7)).toEqual(['LEV4:13-4:21', 'LEV4:22-4:26']);
  });
  it('the range and rows each pick was made in, on capture day 2026-12-17 (pinned, not the clock)', () => {
    expect(lab(rangeOn(DAY))).toBe(RANGE0);
    for (const row of ROWS) {
      const rs = rowsIn(DAY), i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} ${row.iso}`).toEqual(row.around);
    }
    // red: the day before shows another default range, and so do the neighbouring offsets
    expect(lab(rangeOn('2026-12-16'))).toBe('26-Nov.-2025..5-Jan.-2028');
    for (const other of [-1, 1]) expect(lab(rangeOn(DAY, other)), `offset ${other}`).not.toBe(RANGE0);
  });
  it('the cycle dropdown: each item\'s line exists only with its own cycle (Triennial year 2 for items 1-2, Annual for item 4)', () => {
    for (const c of CASES.filter((x) => x.row)) {
      expect(linesOn(c.row!, c.row!.cycle)).toContain(c.text);
      for (const cy of ([0, 1, 2, 3] as const).filter((x) => x !== c.row!.cycle)) expect(linesOn(c.row!, cy), `${c.k} cycle ${cy}`).not.toContain(c.text);
    }
  });
  it('pinned equal: neighbour lines that are door goldens (b154-1, b150-5, b162-2, b155-1, b166-3, b151-2, b169-2, b167-5; b94-4, b95-2 and b100-1 in Idelsohn) are sung byte for byte', () => {
    for (const [k, n, g, st] of GOLDEN_NEIGHBOURS) {
      const c = caseOf(k), o = otherOf(c, n);
      if (n.text !== c.text || (n.cycle ?? c.row!.cycle) !== c.row!.cycle || n.iso) expect(c.neighbours, k).toContainEqual(n);
      expect(report(play(o, st ? styleOf(o, st) : styleOf(o)), golden(g)), `${k} vs ${g}`).toBe('byte-identical');
    }
    // item 4's own line in Idelsohn is b95-2 byte for byte, and is not item 4's golden (the melody is what differs)
    const c = caseOf('4-korach-shabbat'), o = optOf(c);
    expect(play(o, styleOf(o, IDELSOHN)) === golden(c.f)).toBe(false);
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
      expect(ns.length, c.k).toBeGreaterThanOrEqual(3);
      for (const [j, n] of ns.entries()) expect(play(n) === g, `${c.k} vs ${c.others?.[j] ?? JSON.stringify(c.neighbours![j])}`).toBe(false);
    }
    // the gate's own comparison goes red on a one-byte change, for every golden
    for (const c of CASES) {
      const call = play(optOf(c)), g = golden(c.f), at = Math.min(2000, call.length >> 1);
      const flipped = call.slice(0, at) + (call[at] === 'A' ? 'B' : 'A') + call.slice(at + 1);
      expect(report(call, g), c.k).toBe('byte-identical');
      expect(report(flipped, g), c.k).not.toBe('byte-identical');
    }
  });
}, 600000);
