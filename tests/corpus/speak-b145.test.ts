// THE b145 GATE (reference batch 145, reference #53157, 2026-12-14: tt-handoff/shots/b145/README.txt, SHA256SUMS verified (43 files);
// copies in tests/fixtures/golden/b145-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in
// "Ashkenazic - Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is
// Verified in Common Melody too. TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab
// ticked, toolbar Play from the first tab's w1 to the end, one speak call each. Diaspora, the default range (on capture
// day 2026-12-14, pinned, not the clock: 24-Nov.-2025..3-Jan.-2028).
// All six are opened from the picker row and line *-picker.png shows (rowOptions, Details = our tabs, *-top.png = the tab
// row). Item 6: the row selected first, then the cycle ("Triennial reading - year 2").
//   1  Sh'mini Atzeret 3-Oct-2026 "Haftarah: Haftarat Sh'mini Atzeret-Diaspora: Sephardim and Chabad" (1Ki 8:54-66)
//                                                                                                        36,727 B  marks 0..951
//   2  Ki Tissa 27-Feb-2027 "Haftarah: Most Ashkenazim" (1Ki 18:1-39)                                    98,530 B  marks 0..2521
//   3  Sh'mini Atzeret 3-Oct-2026 "Haftarah: Haftarat Sh'mini Atzeret-Diaspora: Most Ashkenazim" (1Ki 8:54-9:1)
//                                                                                                        38,776 B  marks 0..1002
//   4  Vayishlach 6-Dec-2025 "Haftarah: (Obadiah 1:1-1:21)" (Obad 1:1-21)                                41,841 B  marks 0..1085
//   5  B'har 22-May-2027 "Haftarah: Chabad" (Jer 32:6-22)                                                42,273 B  marks 0..1095
//   6  Yitro 7-Feb-2026 "Shabbat Triennial year 2" (Exo 19:1-20:23 in seven, Maftir 20:21-23)          114,400 B  marks 0..2940
// Results: docs/OBSERVED.md "reference batch 145".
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
function itemOf(iso: string, label: string, text: string, cycle: Cycle = 0) {
  const r = rowOf(iso, label, cycle), it = r.groups.flatMap((g) => g.items).find((i) => i.label === text);
  if (!it) throw new Error(`no line ${text}`);
  return { reading: r.reading, it };
}
function line(iso: string, label: string, text: string, cycle: Cycle = 0): SedrotOption {
  const { reading, it } = itemOf(iso, label, text, cycle);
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

const DAY = '2026-12-14';
const RANGE0 = '24-Nov.-2025..3-Jan.-2028';
/** A picker shot: the row, its lines, and the left list's rows (`around`, the row at `at`; book headers left out). */
type Row = { iso: string; label: string; cycle: Cycle; shown: string[][]; around: string[]; at: number };
const SA_A = "Haftarah: Haftarat Sh'mini Atzeret-Diaspora: Most Ashkenazim", SA_S = "Haftarah: Haftarat Sh'mini Atzeret-Diaspora: Sephardim and Chabad";
// b145-1-, -3-picker.png: Ki Tavo to Rosh Chodesh Heshvan 2026 (the same scroll)
const SHMINI_ATZERET: Row = { iso: '2026-10-03', label: "Sh'mini Atzeret", cycle: 0,
  shown: [["Torah readings (Sh'mini Atzeret)", 'Shabbat - Diaspora', "Shabbat afternoon - Diaspora (V'zot Hab'rachah)"],
    ["Haftarah readings (Sh'mini Atzeret)", SA_A, SA_S]],
  around: ['Ki Tavo 29-Aug-2026', 'Nitzavim+Vayeilech 5-Sep-2026', 'Rosh Hashanah 12-Sep-2026/13-Sep-2026', 'Fast of Gedalia 14-Sep-2026',
    "Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026', "V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026", 'Sukkot 26-Sep-2026 > 1-Oct-2026',
    'Hoshana Rabbah 2-Oct-2026', "Sh'mini Atzeret 3-Oct-2026", 'Simchat Torah 4-Oct-2026', "B'reisheet 10-Oct-2026",
    'Rosh Chodesh Heshvan 11-Oct-2026/12-Oct-2026'], at: 9 };
// b145-2-picker.png: B'shalach to Purim 2027 (5787 a leap year: Adar I and Adar II)
const KI_TISSA: Row = { iso: '2027-02-27', label: 'Ki Tissa', cycle: 0,
  shown: [['Torah readings (Ki Tissa)', 'Shabbat', 'Shabbat afternoon (Vayakhel)', 'Weekday'],
    ['Haftarah readings (Ki Tissa)', 'Haftarah: Most Ashkenazim', 'Haftarah: Sephardim and Chabad']],
  around: ["B'shalach 23-Jan-2027", 'Yitro 30-Jan-2027', 'Mishpatim 6-Feb-2027', 'Rosh Chodesh Adar I 7-Feb-2027/8-Feb-2027', "T'rumah 13-Feb-2027",
    "T'tzaveh 20-Feb-2027", 'Ki Tissa 27-Feb-2027', 'Vayakhel 6-Mar-2027', 'Rosh Chodesh Adar II 9-Mar-2027/10-Mar-2027', "P'kudei 13-Mar-2027",
    'Vayikra 20-Mar-2027', 'Fast of Esther 22-Mar-2027', 'Purim 23-Mar-2027'], at: 6 };
// b145-4-picker.png: Vayeitzei 2025 to B'shalach 2026 (the top of the default range)
const OBADIAH = 'Haftarah: (Obadiah 1:1-1:21)', HOSEA = 'Haftarah: (Hosea 11:7-12:12-some Ashkenazim)';
const VAYISHLACH: Row = { iso: '2025-12-06', label: 'Vayishlach', cycle: 0,
  shown: [['Torah readings (Vayishlach)', 'Shabbat', 'Shabbat afternoon (Vayeishev)', 'Weekday'], ['Haftarah readings (Vayishlach)', OBADIAH, HOSEA]],
  around: ['Vayeitzei 29-Nov-2025', 'Vayishlach 6-Dec-2025', 'Vayeishev 13-Dec-2025', 'Chanukah 15-Dec-2025 > 22-Dec-2025', 'Mikeitz 20-Dec-2025',
    'Vayigash 27-Dec-2025', 'Fast of Tevet 30-Dec-2025', 'Vaychi 3-Jan-2026', "Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026",
    'Rosh Chodesh Shevat 19-Jan-2026', 'Bo 24-Jan-2026', "B'shalach 31-Jan-2026"], at: 1 };
// b145-5-picker.png: Rosh Chodesh Iyyar to Korach 2027
const BHAR: Row = { iso: '2027-05-22', label: "B'har", cycle: 0,
  shown: [["Torah readings (B'har)", 'Shabbat', "Shabbat afternoon (B'chukotai)", 'Weekday'],
    ["Haftarah readings (B'har)", 'Haftarah: Most Ashkenazim and Sephardim', 'Haftarah: Chabad']],
  around: ['Rosh Chodesh Iyyar 7-May-2027/8-May-2027', "K'doshim 8-May-2027", 'Emor 15-May-2027', "B'har 22-May-2027", "B'chukotai 29-May-2027",
    "B'midbar 5-Jun-2027", 'Rosh Chodesh Sivan 6-Jun-2027', 'Shavuot 11-Jun-2027/12-Jun-2027', 'Nasso 19-Jun-2027', "B'ha'alotcha 26-Jun-2027",
    "Sh'lach 3-Jul-2027", 'Rosh Chodesh Tammuz 5-Jul-2027/6-Jul-2027', 'Korach 10-Jul-2027'], at: 3 };
// b145-6-picker.png: Triennial reading - year 2, Sh'mot to Vayakhel+P'kudei 2026
const YITRO: Row = { iso: '2026-02-07', label: 'Yitro', cycle: 2,
  shown: [['Torah readings (Yitro)', 'Shabbat Triennial year 2', 'Shabbat afternoon (Mishpatim)', 'Weekday'],
    ['Haftarah readings (Yitro)', 'Haftarah: Most Ashkenazim', 'Haftarah: Sephardim and Chabad']],
  around: ["Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026", 'Rosh Chodesh Shevat 19-Jan-2026', 'Bo 24-Jan-2026', "B'shalach 31-Jan-2026",
    'Yitro 7-Feb-2026', 'Mishpatim 14-Feb-2026', 'Rosh Chodesh Adar 17-Feb-2026/18-Feb-2026', "T'rumah 21-Feb-2026", "T'tzaveh 28-Feb-2026",
    'Fast of Esther 2-Mar-2026', 'Purim 3-Mar-2026', 'Ki Tissa 7-Mar-2026', "Vayakhel+P'kudei 14-Mar-2026"], at: 5 };
const ROWS = [SHMINI_ATZERET, KI_TISSA, VAYISHLACH, BHAR, YITRO];

type Case = { k: string; f: string; bytes: number; last: number; ends: number; sha: string; tabs: string[]; labels: string[];
  top: string[]; details: string[]; type: 'Torah' | 'Haftarah';
  /** its row and line, and a line of the same row to sing instead */
  row: Row; text: string; neighbour: string };
const SEVEN = ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir'];
const RULE = '---------------------';
const CASES: Case[] = [
  { k: '1-shmini-atzeret-haftarah-sephardim-chabad', f: 'b145-1-shmini-atzeret-haftarah-sephardim-chabad-cm.txt', bytes: 36727, last: 951, ends: 13,
    sha: '4b8fc72305d0ce49a0ac885932f47e95223e91bbf5daef05e5759464a566f3b0', tabs: ['R1=1KI8:54-8:66'], labels: ['Section 1'], top: ['1Ki. 8:54-8:66'], type: 'Haftarah',
    details: [SA_S, 'Haftarah', RULE, 'Reading section 1: 1KI8:54-8:66'],
    row: SHMINI_ATZERET, text: SA_S, neighbour: SA_A },
  { k: '2-ki-tissa-haftarah-ashkenazim', f: 'b145-2-ki-tissa-haftarah-ashkenazim-cm.txt', bytes: 98530, last: 2521, ends: 39,
    sha: 'c4fca47c831be5685189fcab03ac7de67137a704175d355acf86bdf778be5f09', tabs: ['R1=1KI18:1-18:39'], labels: ['Section 1'], top: ['1Ki. 18:1-18:39'], type: 'Haftarah',
    details: ['Ki Tissa: Haftarah: Most Ashkenazim', 'Haftarah', RULE, 'Reading section 1: 1KI18:1-18:39'],
    row: KI_TISSA, text: 'Haftarah: Most Ashkenazim', neighbour: 'Haftarah: Sephardim and Chabad' },
  { k: '3-shmini-atzeret-haftarah-ashkenazim', f: 'b145-3-shmini-atzeret-haftarah-ashkenazim-cm.txt', bytes: 38776, last: 1002, ends: 14,
    sha: 'c55d418fd43f6ba3f3f1a3e24a5e04df6f0f43c7df2c302cadbfe8f544447d18', tabs: ['R1=1KI8:54-9:1'], labels: ['Section 1'], top: ['1Ki. 8:54-9:1'], type: 'Haftarah',
    details: [SA_A, 'Haftarah', RULE, 'Reading section 1: 1KI8:54-9:1'],
    row: SHMINI_ATZERET, text: SA_A, neighbour: SA_S },
  { k: '4-vayishlach-haftarah-obadiah', f: 'b145-4-vayishlach-haftarah-obadiah-cm.txt', bytes: 41841, last: 1085, ends: 21,
    sha: 'e071d4b4bc66255e26966e4d09c3d93816b159875bb710486ee4c0b142c189ef', tabs: ['R1=OBA1:1-1:21'], labels: ['Section 1'], top: ['Oba. 1:1-1:21'], type: 'Haftarah',
    details: [`Vayishlach: ${OBADIAH}`, 'Haftarah', RULE, 'Reading section 1: OBA1:1-1:21'],
    row: VAYISHLACH, text: OBADIAH, neighbour: HOSEA },
  { k: '5-bhar-haftarah-chabad', f: 'b145-5-bhar-haftarah-chabad-cm.txt', bytes: 42273, last: 1095, ends: 17,
    sha: '854eae402103338baac37d1d5878c43130359ea5d26604a62b4be8c3a0eeeef9', tabs: ['R1=JER32:6-32:22'], labels: ['Section 1'], top: ['Jer. 32:6-32:22'], type: 'Haftarah',
    details: ["B'har: Haftarah: Chabad", 'Haftarah', RULE, 'Reading section 1: JER32:6-32:22'],
    row: BHAR, text: 'Haftarah: Chabad', neighbour: 'Haftarah: Most Ashkenazim and Sephardim' },
  { k: '6-yitro-triennial-2', f: 'b145-6-yitro-triennial-2-cm.txt', bytes: 114400, last: 2940, ends: 47,
    sha: '045ac072e3a82c7835f4b016124a47bbc7f959bbd36adf0e5a8bac595174ca2b', tabs: ['KOHEN=EXO19:1-19:6', 'LEVI=EXO19:7-19:9', 'SHLISHI=EXO19:10-19:13', 'REVII=EXO19:14-19:19', 'CHAMISHI=EXO19:20-20:14',
      'SHISHI=EXO20:15-20:18', 'SHVII=EXO20:19-20:23', 'MAFTIR=EXO20:21-20:23'], labels: SEVEN, type: 'Torah',
    top: ['Exo. 19:1-19:6', 'Exo. 19:7-19:9', 'Exo. 19:10-19:13', 'Exo. 19:14-19:19', 'Exo. 19:20-20:14', 'Exo. 20:15-20:18',
      'Exo. 20:19-20:23', 'Exo. 20:21-20:23'],
    details: ['Yitro: Shabbat Triennial year 2', 'Torah', RULE, 'Kohen: EXO19:1-19:6', 'Levi: EXO19:7-19:9', 'Shlishi: EXO19:10-19:13',
      'Revii: EXO19:14-19:19', 'Chamishi: EXO19:20-20:14', 'Shishi: EXO20:15-20:18', 'Shvii: EXO20:19-20:23', 'Maftir: EXO20:21-20:23'],
    row: YITRO, text: 'Shabbat Triennial year 2', neighbour: 'Shabbat afternoon (Mishpatim)' },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => line(c.row.iso, c.row.label, c.text, c.row.cycle);
const at = (o: number) => pickerRange(absFromIso(DAY), o, 'diaspora');
const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const rowsIn = (o: number) => { const r = at(o); return pickerRows(r.from, r.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`); };
const groupsOf = (row: Row) => rowOf(row.iso, row.label, row.cycle).groups.map((g) => [g.title, ...g.items.map((i) => i.label)]);
const linesOf = (row: Row, cycle: Cycle) => rowOf(row.iso, row.label, cycle).groups[0].items.map((i) => i.label);

describe('b145: phase 2, six readings whole in Common Melody', () => {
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
      const { reading, it: item } = itemOf(c.row.iso, c.row.label, c.text, c.row.cycle);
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
  it('positive control: the six goldens are six different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('the ranges and rows each pick was made in, from capture day 2026-12-14 (pinned, not the clock)', () => {
    expect(lab(at(0))).toBe(RANGE0);
    for (const row of ROWS) {
      const rs = rowsIn(0), i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} ${row.iso}`).toEqual(row.around);
    }
    // Vayishlach 6-Dec-2025 is the default range's second row (b145-4-picker.png: the list scrolled to its top)
    expect(rowsIn(0).slice(0, 2)).toEqual(VAYISHLACH.around.slice(0, 2));
    // red: the day before shows another default range
    expect(lab(pickerRange(absFromIso('2026-12-13'), 0))).not.toBe(RANGE0);
    // red: in 5786 (not a leap year) Vayakhel and P'kudei are joined; in 5787 (a leap year) apart, with Adar I and II
    expect(rowsIn(0)).not.toContain('Vayakhel 14-Mar-2026');
    expect(rowsIn(0)).not.toContain("Vayakhel+P'kudei 6-Mar-2027");
  });
  it("the cycle dropdown: item 6's line exists only with \"Triennial reading - year 2\" (Annual: \"Shabbat\"); year 3 reads the same verses", () => {
    for (const cy of [0, 1, 3] as const) expect(linesOf(YITRO, cy), `cycle ${cy}`).not.toContain('Shabbat Triennial year 2');
    expect(linesOf(YITRO, 0)).toContain('Shabbat');
    // year 3 reads the same tabs (sedrot.xml: years 2 and 3 both EXO19:1-20:23, the Ten Commandments) and so sings the golden
    // byte for byte (the request's "unlocks Yitro / Shabbat Triennial year 3"); Annual "Shabbat" and year 1 are red
    const g6 = golden(caseOf('6-yitro-triennial-2').f), y3 = line(YITRO.iso, YITRO.label, 'Shabbat Triennial year 3', 3);
    expect(tabParts(y3).map((t) => `${t.key}=${t.raw}`)).toEqual(caseOf('6-yitro-triennial-2').tabs);
    expect(play(y3)).toBe(g6);
    expect(play(line(YITRO.iso, YITRO.label, 'Shabbat', 0)) === g6).toBe(false);
    expect(play(line(YITRO.iso, YITRO.label, 'Shabbat Triennial year 1', 1)) === g6).toBe(false);
  });
  it('red: a golden against another melody or a neighbour line is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), g = golden(c.f);
      for (const other of [SPIRO, BINDER]) {
        const s = styleOf(o, other);
        expect(s.name.trim(), c.k).toBe(other);
        expect(play(o, s) === g, `${c.k} in ${other}`).toBe(false);
      }
      const n = line(c.row.iso, c.row.label, c.neighbour, c.row.cycle);
      expect(play(n) === g, `${c.k} vs ${c.neighbour}`).toBe(false);
    }
    // the gate's own comparison goes red on a one-byte change
    const c4 = caseOf('4-vayishlach-haftarah-obadiah'), call = play(optOf(c4)), g4 = golden(c4.f);
    const flipped = call.slice(0, 20000) + (call[20000] === 'A' ? 'B' : 'A') + call.slice(20001);
    expect(report(call, g4)).toBe('byte-identical');
    expect(report(flipped, g4)).not.toBe('byte-identical');
  });
}, 600000);
