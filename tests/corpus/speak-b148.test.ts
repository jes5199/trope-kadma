// THE b148 GATE (reference batch 148, reference #53172, 2026-12-15: tt-handoff/shots/b148/README.txt, SHA256SUMS verified (46 files);
// copies in tests/fixtures/golden/b148-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in
// "Ashkenazic - Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is
// Verified in Common Melody too. TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab
// ticked, toolbar Play from the first tab's w1 to the end, one speak call each, Diaspora.
// Items 1-5 are opened from the picker row and line *-picker.png shows (Details = our tabs, *-top.png = the tab row). On
// capture day 2026-12-15 (pinned, not the clock) the default range is 25-Nov.-2025..4-Jan.-2028 (all six). Items 3 and 5:
// the row selected first, then the cycle. Item 6: the Custom reading dialog, type Torah, only the Rishon field set (via
// Edit), unnamed, not saved (b148-6-dialog0.png / -dialog.png), opened (b148-6-opened.png), toolbar Play from w1.
//   1  B'har 22-May-2027 "Haftarah: Most Ashkenazim and Sephardim" (JER32:6-32:27)               54,498 B  marks 0..1409
//   2  Nasso 30-May-2026 "Haftarah" (JUD13:2-13:25)                                                54,135 B  marks 0..1388
//   3  Vayigash 27-Dec-2025 (Triennial year 2) "Shabbat Triennial year 2" (GEN45:28-46:27 in seven, Maftir 46:23-27)
//                                                                                                  58,294 B  marks 0..1505
//   4  Vayikra 21-Mar-2026 "Haftarah" (ISA43:21-44:23)                                             57,902 B  marks 0..1487
//   5  T'rumah 21-Feb-2026 (Triennial year 3) "Shabbat Triennial year 3" (EXO26:31-27:19 in seven, Maftir 27:17-19)
//                                                                                                  62,984 B  marks 0..1636
//   6  Custom Torah, Rishon = EXO27:16-27:17                                                         4,906 B  marks 0..126
// Results: docs/OBSERVED.md "reference batch 148".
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
import { customCatalog, openedName } from '../../src/core/custom/custom';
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
function rowOf(iso: string, label: string, cycle: Cycle = 0, loc: Locale = 'diaspora', cat = sedrot) {
  const c = absFromIso(iso);
  const row = pickerRows(c - 1200, c + 400, loc, 'all').find((x) => x.label === label && x.abs === c);
  if (!row) throw new Error(`no ${label} row on ${iso} (${loc})`);
  const reading = cat.find((r) => r.name === row.reading)!;
  return { reading, groups: rowOptions(row, reading, loc, { cycle, annualMaftir: false }).groups };
}
function itemOf(iso: string, label: string, text: string, cycle: Cycle = 0, loc: Locale = 'diaspora', cat = sedrot) {
  const r = rowOf(iso, label, cycle, loc, cat), it = r.groups.flatMap((g) => g.items).find((i) => i.label === text);
  if (!it) throw new Error(`no line ${text}`);
  return { reading: r.reading, it };
}
function line(iso: string, label: string, text: string, cycle: Cycle = 0, loc: Locale = 'diaspora', cat = sedrot): SedrotOption {
  const { reading, it } = itemOf(iso, label, text, cycle, loc, cat);
  const s = resolveSelection(cat, openTarget(reading, it)!);
  if (!s.ok) throw new Error(s.message);
  return s.option;
}
/** The classic Custom readings form's Open, unnamed, type Torah, Rishon only (b148-6-dialog.png). */
const custom = (range: string): SedrotOption => customCatalog([openedName({ name: '', type: 'torah', slots: { KOHEN: range } })], db)[0].options[0];
const styleOf = (o: SedrotOption, name = CM): Style => chosenStyle(styles, styleType(o.type), name)!;
/** The toolbar's Play with nothing selected on the first tab (`ticked`: absent = ticked): the whole call. */
const play = (o: SedrotOption, style: Style = styleOf(o), ticked: Record<string, boolean> = {}) => {
  const t = auxType(o), aux = t ? chosenStyle(styles, t, style.name)! : null;
  const r = readerChant(db, o, tabParts(o)[0].key, ticked, playSpan({ kind: 'play' }, null, [], 0), style, DEFAULT_PREFS, aux);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
const verseEnds = (s: string) => (s.match(/\.\]/g) ?? []).length;


const DAY = '2026-12-15';
const RANGE = '25-Nov.-2025..4-Jan.-2028';
/** A picker shot: the row, its lines (`shown`), and the left list's rows (`around`, the row at `at`; book headers are not rows). */
type Row = { iso: string; label: string; cycle: Cycle; shown: string[][]; around: string[]; at: number };
// b148-1-picker.png: Rosh Chodesh Iyyar to Korach 2027
const LEV27 = ['Rosh Chodesh Iyyar 7-May-2027/8-May-2027', "K'doshim 8-May-2027", 'Emor 15-May-2027', "B'har 22-May-2027", "B'chukotai 29-May-2027",
  "B'midbar 5-Jun-2027", 'Rosh Chodesh Sivan 6-Jun-2027', 'Shavuot 11-Jun-2027/12-Jun-2027', 'Nasso 19-Jun-2027', "B'ha'alotcha 26-Jun-2027",
  "Sh'lach 3-Jul-2027", 'Rosh Chodesh Tammuz 5-Jul-2027/6-Jul-2027', 'Korach 10-Jul-2027'];
// b148-2-picker.png: Pesach to Sh'lach 2026
const LEV26 = ['Pesach 2-Apr-2026 > 9-Apr-2026', "Sh'mini 11-Apr-2026", 'Rosh Chodesh Iyyar 17-Apr-2026/18-Apr-2026', "Tazria+M'tzora 18-Apr-2026",
  "Acharei+K'doshim 25-Apr-2026", 'Emor 2-May-2026', "B'har+B'chukotai 9-May-2026", "B'midbar 16-May-2026", 'Rosh Chodesh Sivan 17-May-2026',
  'Shavuot 22-May-2026/23-May-2026', 'Nasso 30-May-2026', "B'ha'alotcha 6-Jun-2026", "Sh'lach 13-Jun-2026"];
// b148-3-picker.png: Vayeitzei 2025 to B'shalach 2026
const GEN25 = ['Vayeitzei 29-Nov-2025', 'Vayishlach 6-Dec-2025', 'Vayeishev 13-Dec-2025', 'Chanukah 15-Dec-2025 > 22-Dec-2025', 'Mikeitz 20-Dec-2025',
  'Vayigash 27-Dec-2025', 'Fast of Tevet 30-Dec-2025', 'Vaychi 3-Jan-2026', "Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026",
  'Rosh Chodesh Shevat 19-Jan-2026', 'Bo 24-Jan-2026', "B'shalach 31-Jan-2026"];
// b148-4-picker.png: Ki Tissa to B'har+B'chukotai 2026
const EXO26B = ['Ki Tissa 7-Mar-2026', "Vayakhel+P'kudei 14-Mar-2026", 'Rosh Chodesh Nisan 19-Mar-2026', 'Vayikra 21-Mar-2026', 'Tzav 28-Mar-2026',
  'Pesach 2-Apr-2026 > 9-Apr-2026', "Sh'mini 11-Apr-2026", 'Rosh Chodesh Iyyar 17-Apr-2026/18-Apr-2026', "Tazria+M'tzora 18-Apr-2026",
  "Acharei+K'doshim 25-Apr-2026", 'Emor 2-May-2026', "B'har+B'chukotai 9-May-2026"];
// b148-5-picker.png: Sh'mot to Vayakhel+P'kudei 2026
const EXO26 = ["Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026", 'Rosh Chodesh Shevat 19-Jan-2026', 'Bo 24-Jan-2026', "B'shalach 31-Jan-2026",
  'Yitro 7-Feb-2026', 'Mishpatim 14-Feb-2026', 'Rosh Chodesh Adar 17-Feb-2026/18-Feb-2026', "T'rumah 21-Feb-2026", "T'tzaveh 28-Feb-2026",
  'Fast of Esther 2-Mar-2026', 'Purim 3-Mar-2026', 'Ki Tissa 7-Mar-2026', "Vayakhel+P'kudei 14-Mar-2026"];
const BHAR: Row = { iso: '2027-05-22', label: "B'har", cycle: 0,
  shown: [["Torah readings (B'har)", 'Shabbat', "Shabbat afternoon (B'chukotai)", 'Weekday'],
    ["Haftarah readings (B'har)", 'Haftarah: Most Ashkenazim and Sephardim', 'Haftarah: Chabad']], around: LEV27, at: 3 };
const NASSO: Row = { iso: '2026-05-30', label: 'Nasso', cycle: 0,
  shown: [['Torah readings (Nasso)', 'Shabbat', "Shabbat afternoon (B'ha'alotcha)", 'Weekday (Num 4:21-4:33)', 'Weekday (Num 4:21-4:37)'],
    ['Haftarah readings (Nasso)', 'Haftarah']], around: LEV26, at: 10 };
const VAYIGASH: Row = { iso: '2025-12-27', label: 'Vayigash', cycle: 2,
  shown: [['Torah readings (Vayigash)', 'Shabbat Triennial year 2', 'Shabbat afternoon (Vaychi)', 'Weekday'], ['Haftarah readings (Vayigash)', 'Haftarah']],
  around: GEN25, at: 5 };
const VAYIKRA: Row = { iso: '2026-03-21', label: 'Vayikra', cycle: 0,
  shown: [['Torah readings (Vayikra)', 'Shabbat', 'Shabbat afternoon (Tzav)', 'Weekday'], ['Haftarah readings (Vayikra)', 'Haftarah']],
  around: EXO26B, at: 3 };
const TRUMAH: Row = { iso: '2026-02-21', label: "T'rumah", cycle: 3,
  shown: [["Torah readings (T'rumah)", 'Shabbat Triennial year 3', "Shabbat afternoon (T'tazaveh)", 'Weekday'], ["Haftarah readings (T'rumah)", 'Haftarah']],
  around: EXO26, at: 8 };
const ROWS = [BHAR, NASSO, VAYIGASH, VAYIKRA, TRUMAH];

/** A line to sing instead: of the same row, or of a neighbouring row (`row`). */
type Other = { text: string; row?: Row };
type Case = { k: string; f: string; bytes: number; last: number; ends: number; sha: string; tabs: string[]; labels: string[]; top: string[];
  type: 'Torah' | 'Haftarah';
  /** a catalogue item: its row and line, and a neighbour line to sing instead */
  row?: Row; text?: string; neighbour?: Other;
  /** a custom item: its Rishon range, and the range one verse longer */
  range?: string; longer?: string };
const SEVEN = ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir'];
// neighbouring rows for the reds (the rows next to them in the shots: Tzav 2026 is Shabbat HaGadol, its one haftarah line;
// years 1 and 2 on the cycle dropdown)
const BHAALOTCHA: Row = { ...NASSO, iso: '2026-06-06', label: "B'ha'alotcha" };
const TZAV: Row = { ...VAYIKRA, iso: '2026-03-28', label: 'Tzav' };
const VAYIGASH1: Row = { ...VAYIGASH, cycle: 1 };
const TRUMAH2: Row = { ...TRUMAH, cycle: 2 };
const CASES: Case[] = [
  { k: '1-bhar-haftarah-most-ashkenazim-sephardim', f: 'b148-1-bhar-haftarah-most-ashkenazim-sephardim-cm.txt', bytes: 54498, last: 1409, ends: 22,
    sha: 'fba81055a5edd19061115dd1282fead65f5482b363d6c838e505dfbc08e98dfa', tabs: ['R1=JER32:6-32:27'], labels: ['Section 1'], top: ['Jer. 32:6-32:27'],
    type: 'Haftarah', row: BHAR, text: 'Haftarah: Most Ashkenazim and Sephardim', neighbour: { text: 'Haftarah: Chabad' } },
  { k: '2-nasso-haftarah', f: 'b148-2-nasso-haftarah-cm.txt', bytes: 54135, last: 1388, ends: 24,
    sha: '02fb97221055bc45d4f6f3a46b39fde0d0258351447e1e3dd153b93904c8b52d', tabs: ['R1=JUD13:2-13:25'], labels: ['Section 1'], top: ['Jud. 13:2-13:25'],
    type: 'Haftarah', row: NASSO, text: 'Haftarah', neighbour: { text: 'Haftarah', row: BHAALOTCHA } },
  { k: '3-vayigash-triennial-2', f: 'b148-3-vayigash-triennial-2-cm.txt', bytes: 58294, last: 1505, ends: 33,
    sha: '9aeb05f456ec3ca3fa722f17dd678e11b7039a30bcd0c20130adcea70868a569',
    tabs: ['KOHEN=GEN45:28-46:4', 'LEVI=GEN46:5-46:7', 'SHLISHI=GEN46:8-46:11', 'REVII=GEN46:12-46:15', 'CHAMISHI=GEN46:16-46:18',
      'SHISHI=GEN46:19-46:22', 'SHVII=GEN46:23-46:27', 'MAFTIR=GEN46:23-46:27'], labels: SEVEN,
    top: ['Gen. 45:28-46:4', 'Gen. 46:5-46:7', 'Gen. 46:8-46:11', 'Gen. 46:12-46:15', 'Gen. 46:16-46:18', 'Gen. 46:19-46:22', 'Gen. 46:23-46:27', 'Gen. 46:23-46:27'],
    type: 'Torah', row: VAYIGASH, text: 'Shabbat Triennial year 2', neighbour: { text: 'Shabbat Triennial year 1', row: VAYIGASH1 } },
  { k: '4-vayikra-haftarah', f: 'b148-4-vayikra-haftarah-cm.txt', bytes: 57902, last: 1487, ends: 31,
    sha: 'ae714f2557e2ec66e13d34db6595f3bd29c3a7055473a4365549f9bd97ffa778', tabs: ['R1=ISA43:21-44:23'], labels: ['Section 1'], top: ['Isa. 43:21-44:23'],
    type: 'Haftarah', row: VAYIKRA, text: 'Haftarah', neighbour: { text: 'Haftarah: Shabbat HaGadol', row: TZAV } },
  { k: '5-trumah-triennial-3', f: 'b148-5-trumah-triennial-3-cm.txt', bytes: 62984, last: 1636, ends: 29,
    sha: '00aee2113ec0b37afcaa569be4927f87c275c18b2747b3e00138ac94f0e8724c',
    tabs: ['KOHEN=EXO26:31-26:33', 'LEVI=EXO26:34-26:37', 'SHLISHI=EXO27:1-27:3', 'REVII=EXO27:4-27:8', 'CHAMISHI=EXO27:9-27:12',
      'SHISHI=EXO27:13-27:16', 'SHVII=EXO27:17-27:19', 'MAFTIR=EXO27:17-27:19'], labels: SEVEN,
    top: ['Exo. 26:31-26:33', 'Exo. 26:34-26:37', 'Exo. 27:1-27:3', 'Exo. 27:4-27:8', 'Exo. 27:9-27:12', 'Exo. 27:13-27:16', 'Exo. 27:17-27:19', 'Exo. 27:17-27:19'],
    type: 'Torah', row: TRUMAH, text: 'Shabbat Triennial year 3', neighbour: { text: 'Shabbat Triennial year 2', row: TRUMAH2 } },
  { k: '6-custom-exo27_16-17', f: 'b148-6-custom-exo27_16-17-cm.txt', bytes: 4906, last: 126, ends: 2,
    sha: '62af67147fa37c6adb390ac49280db81329d0e0236a7fe3d14c6497b026e6545', tabs: ['KOHEN=EXO27:16-27:17'], labels: ['Rishon'], top: ['Exo. 27:16-27:17'],
    type: 'Torah', range: 'EXO27:16-27:17', longer: 'EXO27:16-27:18' },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => (c.range ? custom(c.range) : line(c.row!.iso, c.row!.label, c.text!, c.row!.cycle));
const otherOf = (c: Case) => {
  if (c.range) return custom(c.longer!);
  const r = c.neighbour!.row ?? c.row!;
  return line(r.iso, r.label, c.neighbour!.text, r.cycle);
};
const at = (o: number, day = DAY) => pickerRange(absFromIso(day), o);
const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const rowsIn = (o: number) => { const r = at(o); return pickerRows(r.from, r.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`); };
const groupsOf = (row: Row) => rowOf(row.iso, row.label, row.cycle).groups.map((g) => [g.title, ...g.items.map((i) => i.label)]);
const linesOn = (row: Row, cy: Cycle) => rowOf(row.iso, row.label, cy).groups[0].items.map((i) => i.label);

describe('b148: phase 2, six readings whole in Common Melody', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k} opens the tabs its Details and tab row show${c.row ? ', from a row whose groups list the lines its picker shot shows' : ''}`, () => {
      if (c.row) expect(groupsOf(c.row)).toEqual(c.row.shown);
      const o = optOf(c);
      expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).toEqual(c.tabs);
      expect(tabParts(o).map((t) => t.label)).toEqual(c.labels);
      expect(tabParts(o).map((t) => tabLabel(t.range)), `${c.k} tab row`).toEqual(c.top);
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
  it('the Details panes the picker shots show (items 1-5)', () => {
    const det = (row: Row, text: string) => { const { reading, it } = itemOf(row.iso, row.label, text, row.cycle); return detailsText(reading, it).split('\n'); };
    expect(det(BHAR, 'Haftarah: Most Ashkenazim and Sephardim')).toEqual(["B'har: Haftarah: Most Ashkenazim and Sephardim", 'Haftarah', '---------------------',
      'Reading section 1: JER32:6-32:27']);
    expect(det(NASSO, 'Haftarah')).toEqual(['Nasso: Haftarah', 'Haftarah', '---------------------', 'Reading section 1: JUD13:2-13:25']);
    expect(det(VAYIGASH, 'Shabbat Triennial year 2')).toEqual(['Vayigash: Shabbat Triennial year 2', 'Torah', '---------------------',
      'Kohen: GEN45:28-46:4', 'Levi: GEN46:5-46:7', 'Shlishi: GEN46:8-46:11', 'Revii: GEN46:12-46:15', 'Chamishi: GEN46:16-46:18',
      'Shishi: GEN46:19-46:22', 'Shvii: GEN46:23-46:27', 'Maftir: GEN46:23-46:27']);
    expect(det(VAYIKRA, 'Haftarah')).toEqual(['Vayikra: Haftarah', 'Haftarah', '---------------------', 'Reading section 1: ISA43:21-44:23']);
    expect(det(TRUMAH, 'Shabbat Triennial year 3')).toEqual(["T'rumah: Shabbat Triennial year 3", 'Torah', '---------------------',
      'Kohen: EXO26:31-26:33', 'Levi: EXO26:34-26:37', 'Shlishi: EXO27:1-27:3', 'Revii: EXO27:4-27:8', 'Chamishi: EXO27:9-27:12',
      'Shishi: EXO27:13-27:16', 'Shvii: EXO27:17-27:19', 'Maftir: EXO27:17-27:19']);
  });
  it('the range and rows each pick was made in, from capture day 2026-12-15 (pinned, not the clock)', () => {
    expect(lab(at(0))).toBe(RANGE);
    for (const row of ROWS) {
      const rs = rowsIn(0), i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} ${row.iso}`).toEqual(row.around);
    }
    // red: the neighbouring offsets are other ranges; the day before shows another default range (b146's)
    for (const other of [-1, 1]) expect(lab(at(other)), `offset ${other}`).not.toBe(RANGE);
    expect(lab(at(0, '2026-12-14'))).toBe('24-Nov.-2025..3-Jan.-2028');
    // red: in 5787 (a leap year) B'har stands alone; the joined row is not in the list
    expect(rowsIn(0)).not.toContain("B'har+B'chukotai 22-May-2027");
  });
  it('the cycle dropdown: item 3\'s line exists only with "Triennial reading - year 2", item 5\'s only with "- year 3"', () => {
    expect(linesOn(VAYIGASH, 2)).toContain('Shabbat Triennial year 2');
    for (const cy of [0, 1, 3] as const) expect(linesOn(VAYIGASH, cy), `Vayigash cycle ${cy}`).not.toContain('Shabbat Triennial year 2');
    expect(linesOn(TRUMAH, 3)).toContain('Shabbat Triennial year 3');
    for (const cy of [0, 1, 2] as const) expect(linesOn(TRUMAH, cy), `T'rumah cycle ${cy}`).not.toContain('Shabbat Triennial year 3');
  });
  it('red: a golden against another melody or a neighbour line (of the same row, the next row or the next cycle; or a range one verse longer) is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), g = golden(c.f);
      for (const other of [SPIRO, BINDER]) {
        const s = styleOf(o, other);
        expect(s.name.trim(), c.k).toBe(other);
        expect(play(o, s) === g, `${c.k} in ${other}`).toBe(false);
      }
      expect(play(otherOf(c)) === g, `${c.k} vs ${c.longer ?? `${c.neighbour!.row?.label ?? c.row!.label} ${c.neighbour!.text}`}`).toBe(false);
    }
    // the gate's own comparison goes red on a one-byte change
    const c6 = caseOf('6-custom-exo27_16-17'), call = play(optOf(c6)), g6 = golden(c6.f);
    const flipped = call.slice(0, 2000) + (call[2000] === 'A' ? 'B' : 'A') + call.slice(2001);
    expect(report(call, g6)).toBe('byte-identical');
    expect(report(flipped, g6)).not.toBe('byte-identical');
  });
}, 600000);
