// THE b166 GATE (reference batch 166, reference #53462, 2026-12-16/17: tt-handoff/shots/b166/README.txt, SHA256SUMS verified (39 files);
// copies in tests/fixtures/golden/b166-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in
// "Ashkenazic - Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is
// Verified in Common Melody too. TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab
// ticked, toolbar Play from the first tab's w1 to the end, one speak call each. All readings, Diaspora. THE RUN CROSSED
// MIDNIGHT UTC: items 1-2 show the default range 26-Nov.-2025..5-Jan.-2028 (capture day 2026-12-16), items 3 and 5 show
// 27-Nov.-2025..6-Jan.-2028 (2026-12-17); each is pinned against its own day (not the clock); the rows did not move.
// Triennial items: the row selected first, then the cycle dropdown. Items 1, 2, 3, 5 are opened from the picker row and line
// *-picker.png shows (rowOptions, Details = our tabs, *-top.png = the tab row). Item 4 as b64: Readings > Custom readings,
// type Torah, Rishon only (b166-4-dialog0.png / -dialog.png), unnamed, not saved, opened (b166-4-opened.png: "Customized
// reading", one tab Lev. 5:19-5:20), Play from w1.
//   1  Vayeitzei 29-Nov-2025 (Triennial year 3) "Shabbat Triennial year 3" (Gen 31:17-32:3, Maftir 32:1-3)  95,299 B  marks 0..2452
//   2  T'tzaveh 20-Feb-2027 (Triennial year 3) "Shabbat Triennial year 3" (Exo 29:19-30:10, Maftir 30:8-10) 97,466 B  marks 0..2521
//   3  Vayikra 21-Mar-2026 (Triennial year 3) "Shabbat Triennial year 3" (Lev 4:27-5:26, Maftir 5:24-26)    98,210 B  marks 0..2542
//   4  Custom Torah, Rishon = LEV5:19-5:20 (across item 3's Shishi/Sh'vi'i boundary)                         1,407 B  marks 0..32
//   5  Tzav 28-Mar-2026 (Triennial year 3) "Shabbat Triennial year 3" (Lev 8:1-36, Maftir 8:33-36)           96,123 B  marks 0..2465
// Results: docs/OBSERVED.md "reference batch 166".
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
const CM = 'Ashkenazic - Common Melody', SPIRO = 'Ashkenazic - Spiro', BINDER = 'Ashkenazic - Binder', KREINCES = 'Ashkenazic - Kreinces';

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
/** The classic Custom readings form's Open, unnamed, type Torah, Rishon only (b166-4-dialog.png). */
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

const DAY1 = '2026-12-16', RANGE1 = '26-Nov.-2025..5-Jan.-2028';
const DAY2 = '2026-12-17', RANGE2 = '27-Nov.-2025..6-Jan.-2028';
/** A picker shot: its capture day and the default range it shows, the row and its cycle, its lines (`shown`), and the left
 *  list's rows (`around`, the row at `at`; book headers left out). */
type Row = { day: string; range: string; iso: string; label: string; cycle: Cycle; shown: string[][]; around: string[]; at: number };
// b166-1-picker.png: Vayeitzei to B'shalach 2025-26, the list scrolled to its top (Vayeitzei is the range's first row)
const VAYEITZEI: Row = { day: DAY1, range: RANGE1, iso: '2025-11-29', label: 'Vayeitzei', cycle: 3,
  shown: [['Torah readings (Vayeitzei)', 'Shabbat Triennial year 3', 'Shabbat afternoon (Vayishlach)', 'Weekday'],
    ['Haftarah readings (Vayeitzei)', 'Haftarah: Most Ashkenazim (HOS12:13-14:10)', 'Haftarah: Some Ashkenazim (HOS12:13-14:10;JOE2:26-27)',
      'Haftarah: Sephardim (HOS11:7-12:12)', 'Haftarah: Chabad (HOS11:7-12:14)']],
  around: ['Vayeitzei 29-Nov-2025', 'Vayishlach 6-Dec-2025', 'Vayeishev 13-Dec-2025', 'Chanukah 15-Dec-2025 > 22-Dec-2025', 'Mikeitz 20-Dec-2025',
    'Vayigash 27-Dec-2025', 'Fast of Tevet 30-Dec-2025', 'Vaychi 3-Jan-2026', "Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026", 'Rosh Chodesh Shevat 19-Jan-2026',
    'Bo 24-Jan-2026', "B'shalach 31-Jan-2026"], at: 0 };
// b166-2-picker.png: Rosh Chodesh Adar I to Rosh Chodesh Nisan 2027 (the rows b165-4-picker.png showed; Vayikra's book header left out)
const TTZAVEH: Row = { day: DAY1, range: RANGE1, iso: '2027-02-20', label: "T'tzaveh", cycle: 3,
  shown: [["Torah readings (T'tzaveh)", 'Shabbat Triennial year 3', 'Shabbat afternoon (Ki Tissa)', 'Weekday'], ["Haftarah readings (T'tzaveh)", 'Haftarah']],
  around: ['Rosh Chodesh Adar I 7-Feb-2027/8-Feb-2027', "T'rumah 13-Feb-2027", "T'tzaveh 20-Feb-2027", 'Ki Tissa 27-Feb-2027', 'Vayakhel 6-Mar-2027',
    'Rosh Chodesh Adar II 9-Mar-2027/10-Mar-2027', "P'kudei 13-Mar-2027", 'Vayikra 20-Mar-2027', 'Fast of Esther 22-Mar-2027', 'Purim 23-Mar-2027',
    'Tzav 27-Mar-2027', "Sh'mini 3-Apr-2027", 'Rosh Chodesh Nisan 8-Apr-2027'], at: 2 };
// b166-3-picker.png, b166-5-picker.png: Ki Tissa to B'har+B'chukotai 2026 (Vayikra's book header left out), on 2026-12-17
const LEV26 = ['Ki Tissa 7-Mar-2026', "Vayakhel+P'kudei 14-Mar-2026", 'Rosh Chodesh Nisan 19-Mar-2026', 'Vayikra 21-Mar-2026', 'Tzav 28-Mar-2026',
  'Pesach 2-Apr-2026 > 9-Apr-2026', "Sh'mini 11-Apr-2026", 'Rosh Chodesh Iyyar 17-Apr-2026/18-Apr-2026', "Tazria+M'tzora 18-Apr-2026",
  "Acharei+K'doshim 25-Apr-2026", 'Emor 2-May-2026', "B'har+B'chukotai 9-May-2026"];
const VAYIKRA: Row = { day: DAY2, range: RANGE2, iso: '2026-03-21', label: 'Vayikra', cycle: 3,
  shown: [['Torah readings (Vayikra)', 'Shabbat Triennial year 3', 'Shabbat afternoon (Tzav)', 'Weekday'], ['Haftarah readings (Vayikra)', 'Haftarah']],
  around: LEV26, at: 3 };
const TZAV: Row = { day: DAY2, range: RANGE2, iso: '2026-03-28', label: 'Tzav', cycle: 3,
  shown: [['Torah readings (Tzav)', 'Shabbat Triennial year 3', "Shabbat afternoon (Sh'mini)", 'Weekday'], ['Haftarah readings (Tzav)', 'Haftarah: Shabbat HaGadol']],
  around: LEV26, at: 4 };
const ROWS = [VAYEITZEI, TTZAVEH, VAYIKRA, TZAV];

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
const VAY_R = ['GEN31:17-31:21', 'GEN31:22-31:24', 'GEN31:25-31:35', 'GEN31:36-31:42', 'GEN31:43-31:45', 'GEN31:46-31:50', 'GEN31:51-32:3', 'GEN32:1-32:3'];
const TTZ_R = ['EXO29:19-29:21', 'EXO29:22-29:25', 'EXO29:26-29:30', 'EXO29:31-29:34', 'EXO29:35-29:37', 'EXO29:38-29:46', 'EXO30:1-30:10', 'EXO30:8-30:10'];
const VAYIKRA_R = ['LEV4:27-4:31', 'LEV4:32-4:35', 'LEV5:1-5:10', 'LEV5:11-5:13', 'LEV5:14-5:16', 'LEV5:17-5:19', 'LEV5:20-5:26', 'LEV5:24-5:26'];
const TZAV_R = ['LEV8:1-8:5', 'LEV8:6-8:9', 'LEV8:10-8:13', 'LEV8:14-8:17', 'LEV8:18-8:21', 'LEV8:22-8:29', 'LEV8:30-8:36', 'LEV8:33-8:36'];
const CASES: Case[] = [
  { k: '1-vayeitzei-triennial-3', f: 'b166-1-vayeitzei-triennial-3-cm.txt', bytes: 95299, last: 2452, ends: 44,
    sha: '16f45a6a97f82850960f876ac2babd3837294fc6a77f6dca0392ab4fb868fd72', tabs: tabs(VAY_R), labels: SEVEN, top: top('Gen', VAY_R),
    row: VAYEITZEI, text: 'Shabbat Triennial year 3', details: det('Vayeitzei: Shabbat Triennial year 3', VAY_R),
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 3', iso: '2025-11-22', label: "Tol'dot" }, { text: 'Shabbat Triennial year 3', iso: '2025-12-06', label: 'Vayishlach' }] },
  { k: '2-ttzaveh-triennial-3', f: 'b166-2-ttzaveh-triennial-3-cm.txt', bytes: 97466, last: 2521, ends: 41,
    sha: 'ef66da0af991b030ddb6f557b4fa7afff0eb3b99a0aaaa3a5a5d8a0e031b82a1', tabs: tabs(TTZ_R), labels: SEVEN, top: top('Exo', TTZ_R),
    row: TTZAVEH, text: 'Shabbat Triennial year 3', details: det("T'tzaveh: Shabbat Triennial year 3", TTZ_R),
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 3', iso: '2027-02-13', label: "T'rumah" }, { text: 'Shabbat Triennial year 3', iso: '2027-02-27', label: 'Ki Tissa' }] },
  { k: '3-vayikra-triennial-3', f: 'b166-3-vayikra-triennial-3-cm.txt', bytes: 98210, last: 2542, ends: 38,
    sha: '9f38e66233442d623ed142b2bce236682bbb016e5e0da2c5eb8b483001a35cda', tabs: tabs(VAYIKRA_R), labels: SEVEN, top: top('Lev', VAYIKRA_R),
    row: VAYIKRA, text: 'Shabbat Triennial year 3', details: det('Vayikra: Shabbat Triennial year 3', VAYIKRA_R),
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 3', iso: '2026-03-28', label: 'Tzav' }] },
  { k: '4-custom-lev5_19-20', f: 'b166-4-custom-lev5_19-20-cm.txt', bytes: 1407, last: 32, ends: 2,
    sha: 'f61c1a63a4ba9f36f9214aa892f463eee43568eb55323d009ecce4fb367c0c31', tabs: ['KOHEN=LEV5:19-5:20'], labels: ['Rishon'], top: ['Lev. 5:19-5:20'],
    range: ['LEV', 5, 19, 5, 20], others: ['LEV5:19-5:21', 'LEV5:18-5:20', 'LEV5:19-5:19', 'LEV5:20-5:20'] },
  { k: '5-tzav-triennial-3', f: 'b166-5-tzav-triennial-3-cm.txt', bytes: 96123, last: 2465, ends: 40,
    sha: 'c9405d92cdf15c42cc345ec9385ca1e86f97e8bd37c5ba74bca8ff3600e91f0c', tabs: tabs(TZAV_R), labels: SEVEN, top: top('Lev', TZAV_R),
    row: TZAV, text: 'Shabbat Triennial year 3', details: det('Tzav: Shabbat Triennial year 3', TZAV_R),
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 3', iso: '2026-03-21', label: 'Vayikra' }, { text: 'Shabbat Triennial year 3', iso: '2026-04-11', label: "Sh'mini" }] },
];
/** neighbour lines that are reference goldens themselves: ours sings each byte for byte (a second, independent anchor) */
const GOLDEN_NEIGHBOURS: [string, Other, string, string?][] = [
  ['1-vayeitzei-triennial-3', { text: 'Shabbat Triennial year 2', cycle: 2 }, 'b115-2-vayeitzei-tri2.txt'],
  ['1-vayeitzei-triennial-3', { text: 'Shabbat', cycle: 0 }, 'm663-1-vayeitzei-shabbat.txt'],
  // the same row's year 1 and year 3 lines in Kreinces (b121-1, b111-3): item 1's own line, sung in another melody
  ['1-vayeitzei-triennial-3', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b121-1-vayeitzei-tri1.txt', KREINCES],
  ['1-vayeitzei-triennial-3', { text: 'Shabbat Triennial year 3' }, 'b111-3-vayeitzei-tri3.txt', KREINCES],
  ['3-vayikra-triennial-3', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b155-1-vayikra-triennial-1-cm.txt'],
  ['2-ttzaveh-triennial-3', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b158-4-ttzaveh-triennial-1-cm.txt'],
  ['2-ttzaveh-triennial-3', { text: 'Shabbat Triennial year 2', cycle: 2 }, 'b151-4-ttzaveh-triennial-2-cm.txt'],
  ['5-tzav-triennial-3', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b153-1-tzav-triennial-1-cm.txt'],
  ['5-tzav-triennial-3', { text: 'Shabbat Triennial year 2', cycle: 2 }, 'b151-2-tzav-triennial-2-cm.txt'],
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const rangeOf = (c: Case) => slotText(...c.range!);
const optOf = (c: Case) => (c.range ? custom(rangeOf(c)) : line(c.row!.iso, c.row!.label, c.text!, c.row!.cycle));
const otherOf = (c: Case, n: Other) => line(n.iso ?? c.row!.iso, n.label ?? c.row!.label, n.text, n.cycle ?? c.row!.cycle);
const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const rowsIn = (day: string) => { const r = pickerRange(absFromIso(day), 0, 'diaspora'); return pickerRows(r.from, r.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`); };
const groupsOf = (row: Row, cy: Cycle = row.cycle) => rowOf(row.iso, row.label, cy).groups.map((g) => [g.title, ...g.items.map((i) => i.label)]);
const linesOn = (row: Row, cy: Cycle) => rowOf(row.iso, row.label, cy).groups[0].items.map((i) => i.label);

describe('b166: phase 2, five readings whole in Common Melody', () => {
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
      // What you hear (b166-*-style.png): one melody box
      expect(melodyRowTypes(o), c.k).toEqual({ melody: 'Torah', aux: null });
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
  it('the custom dialog (b166-4-dialog.png): type Torah, the eight slots, Rishon set by Edit and nothing else; opened as "Customized reading"', () => {
    expect(CUSTOM_TYPES.map((t) => t.label)).toEqual(['Torah', 'Haftarah', 'Megillah', 'High Holidays Torah']);
    expect(customType('torah').slots.map((s) => s.label)).toEqual(['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', 'Shvii', 'Maftir']);
    const c = caseOf('4-custom-lev5_19-20');
    expect(rangeOf(c)).toBe('LEV5:19-5:20');
    expect(rangeProblem(db, 'torah', rangeOf(c))).toBeNull();
    expect(openedName({ name: '', type: 'torah', slots: { KOHEN: rangeOf(c) } }).name).toBe(UNSAVED_TITLE);
    expect(UNSAVED_TITLE).toBe('Customized reading');
  });
  it("item 4 straddles item 3's aliyah boundary: Vayikra year 3's Shishi ends on 5:19 and its Sh'vi'i starts on 5:20", () => {
    expect(VAYIKRA_R.slice(5, 7)).toEqual(['LEV5:17-5:19', 'LEV5:20-5:26']);
  });
  it('the ranges and rows each pick was made in, on its own capture day (items 1-2 on 2026-12-16, 3 and 5 on 2026-12-17; pinned, not the clock)', () => {
    for (const row of ROWS) {
      expect(lab(pickerRange(absFromIso(row.day), 0, 'diaspora')), `${row.label} on ${row.day}`).toBe(row.range);
      const rs = rowsIn(row.day), i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} ${row.iso}`).toEqual(row.around);
    }
    // item 1's row is the first of the range (the shot's list at its top)
    expect(rowsIn(DAY1)[0]).toBe('Vayeitzei 29-Nov-2025');
    // red: the two days show different ranges; the day before shows another one again
    expect(RANGE1).not.toBe(RANGE2);
    expect(lab(pickerRange(absFromIso('2026-12-15'), 0, 'diaspora'))).toBe('25-Nov.-2025..4-Jan.-2028');
  });
  it('the cycle dropdown: each Triennial item\'s line exists only with its own year', () => {
    for (const c of CASES.filter((x) => x.row)) {
      expect(linesOn(c.row!, c.row!.cycle)).toContain(c.text);
      for (const cy of ([0, 1, 2, 3] as const).filter((x) => x !== c.row!.cycle)) expect(linesOn(c.row!, cy), `${c.k} cycle ${cy}`).not.toContain(c.text);
    }
  });
  it('pinned equal: neighbour lines that are door goldens (b115-2, m663-1, b155-1, b158-4, b151-4, b153-1, b151-2; b121-1 and b111-3 in Kreinces) are sung byte for byte', () => {
    for (const [k, n, g, st] of GOLDEN_NEIGHBOURS) {
      const c = caseOf(k), o = otherOf(c, n);
      if (n.text !== c.text || (n.cycle ?? c.row!.cycle) !== c.row!.cycle) expect(c.neighbours, k).toContainEqual(n);
      expect(report(play(o, st ? styleOf(o, st) : styleOf(o)), golden(g)), `${k} vs ${g}`).toBe('byte-identical');
    }
    // item 1's own line in Kreinces is b111-3 byte for byte, and is not item 1's golden (the melody is what differs)
    const c = caseOf('1-vayeitzei-triennial-3'), o = optOf(c);
    expect(play(o, styleOf(o, KREINCES)) === golden(c.f)).toBe(false);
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
    // the gate's own comparison goes red on a one-byte change, for every golden (item 4 is 1,407 B: flipped at its middle)
    for (const c of CASES) {
      const call = play(optOf(c)), g = golden(c.f), at = Math.min(2000, call.length >> 1);
      const flipped = call.slice(0, at) + (call[at] === 'A' ? 'B' : 'A') + call.slice(at + 1);
      expect(report(call, g), c.k).toBe('byte-identical');
      expect(report(flipped, g), c.k).not.toBe('byte-identical');
    }
  });
}, 600000);
