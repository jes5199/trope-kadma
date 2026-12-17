// THE b165 GATE (reference batch 165, reference #53458, 2026-12-16: tt-handoff/shots/b165/README.txt, SHA256SUMS verified (29 files);
// copies in tests/fixtures/golden/b165-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in
// "Ashkenazic - Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is
// Verified in Common Melody too. TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab
// ticked, toolbar Play from the first tab's w1 to the end, one speak call each. All readings, Diaspora, the default range
// 26-Nov.-2025..5-Jan.-2028. CAPTURE DAY 2026-12-16 (pinned, not the clock). Triennial items: the row selected first, then
// the cycle dropdown. Each item is opened from the picker row and line *-picker.png shows (rowOptions, Details = our tabs,
// *-top.png = the tab row).
//   1  Sh'mot 10-Jan-2026 (Triennial year 3) "Shabbat Triennial year 3" (Exo 4:18-6:1, Maftir 5:22-6:1)
//                                                                                                    92,924 B  marks 0..2399
//   2  Emor 2-May-2026 (Triennial year 2) "Shabbat Triennial year 2" (Lev 22:17-23:22, Maftir 23:19-22)
//                                                                                                    94,093 B  marks 0..2424
//   3  Shoftim 15-Aug-2026 (Triennial year 3) "Shabbat Triennial year 3" (Deu 19:14-21:9, Shvii and Maftir 21:7-9)
//                                                                                                    95,139 B  marks 0..2473
//   4  Ki Tissa 27-Feb-2027 (Triennial year 1) "Shabbat Triennial year 1" (Exo 30:11-31:17, Maftir 31:15-17)
//                                                                                                    95,747 B  marks 0..2467
// Results: docs/OBSERVED.md "reference batch 165".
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
  const r = readerChant(db, o, tabParts(o)[0].key, {}, playSpan({ kind: 'play' }, null, [], 0), style, DEFAULT_PREFS, null);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
const verseEnds = (s: string) => (s.match(/\.\]/g) ?? []).length;

const DAY = '2026-12-16';
const RANGE0 = '26-Nov.-2025..5-Jan.-2028';
/** A picker shot: the row and its cycle, its lines (`shown`), and the left list's rows (`around`, the row at `at`; book
 *  headers left out). */
type Row = { iso: string; label: string; cycle: Cycle; shown: string[][]; around: string[]; at: number };
// b165-1-picker.png: Sh'mot to Vayakhel+P'kudei 2026
const SHMOT: Row = { iso: '2026-01-10', label: "Sh'mot", cycle: 3,
  shown: [["Torah readings (Sh'mot)", 'Shabbat Triennial year 3', "Shabbat afternoon (Va'eira)", 'Weekday'],
    ["Haftarah readings (Sh'mot)", 'Haftarah: Ashkenazim', 'Haftarah: Sephardim']],
  around: ["Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026", 'Rosh Chodesh Shevat 19-Jan-2026', 'Bo 24-Jan-2026', "B'shalach 31-Jan-2026", 'Yitro 7-Feb-2026',
    'Mishpatim 14-Feb-2026', 'Rosh Chodesh Adar 17-Feb-2026/18-Feb-2026', "T'rumah 21-Feb-2026", "T'tzaveh 28-Feb-2026", 'Fast of Esther 2-Mar-2026',
    'Purim 3-Mar-2026', 'Ki Tissa 7-Mar-2026', "Vayakhel+P'kudei 14-Mar-2026"], at: 0 };
// b165-2-picker.png: Pesach to Sh'lach 2026 (B'midbar's book header left out)
const EMOR: Row = { iso: '2026-05-02', label: 'Emor', cycle: 2,
  shown: [['Torah readings (Emor)', 'Shabbat Triennial year 2', "Shabbat afternoon (B'har)", 'Weekday'], ['Haftarah readings (Emor)', 'Haftarah']],
  around: ['Pesach 2-Apr-2026 > 9-Apr-2026', "Sh'mini 11-Apr-2026", 'Rosh Chodesh Iyyar 17-Apr-2026/18-Apr-2026', "Tazria+M'tzora 18-Apr-2026",
    "Acharei+K'doshim 25-Apr-2026", 'Emor 2-May-2026', "B'har+B'chukotai 9-May-2026", "B'midbar 16-May-2026", 'Rosh Chodesh Sivan 17-May-2026',
    'Shavuot 22-May-2026/23-May-2026', 'Nasso 30-May-2026', "B'ha'alotcha 6-Jun-2026", "Sh'lach 13-Jun-2026"], at: 5 };
// b165-3-picker.png: Va'etchanan to Sukkot 2026
const SHOFTIM: Row = { iso: '2026-08-15', label: 'Shoftim', cycle: 3,
  shown: [['Torah readings (Shoftim)', 'Shabbat Triennial year 3', 'Shabbat afternoon (Ki Teitzei)', 'Weekday'], ['Haftarah readings (Shoftim)', 'Haftarah']],
  around: ["Va'etchanan 25-Jul-2026", 'Eikev 1-Aug-2026', "R'eh 8-Aug-2026", 'Rosh Chodesh Elul 13-Aug-2026/14-Aug-2026', 'Shoftim 15-Aug-2026',
    'Ki Teitzei 22-Aug-2026', 'Ki Tavo 29-Aug-2026', 'Nitzavim+Vayeilech 5-Sep-2026', 'Rosh Hashanah 12-Sep-2026/13-Sep-2026', 'Fast of Gedalia 14-Sep-2026',
    "Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026', "V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026", 'Sukkot 26-Sep-2026 > 1-Oct-2026'], at: 4 };
// b165-4-picker.png: Rosh Chodesh Adar I to Rosh Chodesh Nisan 2027 (Vayikra's book header left out)
const KITISSA: Row = { iso: '2027-02-27', label: 'Ki Tissa', cycle: 1,
  shown: [['Torah readings (Ki Tissa)', 'Shabbat Triennial year 1', 'Shabbat afternoon (Vayakhel)', 'Weekday'],
    ['Haftarah readings (Ki Tissa)', 'Haftarah: Most Ashkenazim', 'Haftarah: Sephardim and Chabad']],
  around: ['Rosh Chodesh Adar I 7-Feb-2027/8-Feb-2027', "T'rumah 13-Feb-2027", "T'tzaveh 20-Feb-2027", 'Ki Tissa 27-Feb-2027', 'Vayakhel 6-Mar-2027',
    'Rosh Chodesh Adar II 9-Mar-2027/10-Mar-2027', "P'kudei 13-Mar-2027", 'Vayikra 20-Mar-2027', 'Fast of Esther 22-Mar-2027', 'Purim 23-Mar-2027',
    'Tzav 27-Mar-2027', "Sh'mini 3-Apr-2027", 'Rosh Chodesh Nisan 8-Apr-2027'], at: 3 };
const ROWS = [SHMOT, EMOR, SHOFTIM, KITISSA];

/** A line to sing instead: of the same row on another cycle, or of another row. */
type Other = { text: string; cycle?: Cycle; iso?: string; label?: string };
type Case = { k: string; f: string; bytes: number; last: number; ends: number; sha: string; tabs: string[]; labels: string[]; top: string[];
  row: Row; text: string; details: string[]; neighbours: Other[] };
const SEVEN = ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir'];
const RULE = '---------------------';
const det = (head: string, ranges: string[], names = ['Kohen', 'Levi', 'Shlishi', 'Revii', 'Chamishi', 'Shishi', 'Shvii', 'Maftir']) =>
  [head, 'Torah', RULE, ...ranges.map((r, i) => `${names[i]}: ${r}`)];
const tabs = (rs: string[], keys = ['KOHEN', 'LEVI', 'SHLISHI', 'REVII', 'CHAMISHI', 'SHISHI', 'SHVII', 'MAFTIR']) => rs.map((r, i) => `${keys[i]}=${r}`);
const top = (book: string, rs: string[]) => rs.map((r) => { const [a, b] = r.replace(/^[A-Z]+/, '').split('-'); return `${book}. ${a}-${b}`; });
const SHM_R = ['EXO4:18-4:20', 'EXO4:21-4:26', 'EXO4:27-4:31', 'EXO5:1-5:5', 'EXO5:6-5:9', 'EXO5:10-5:14', 'EXO5:15-6:1', 'EXO5:22-6:1'];
const EMO_R = ['LEV22:17-22:20', 'LEV22:21-22:25', 'LEV22:26-22:33', 'LEV23:1-23:3', 'LEV23:4-23:8', 'LEV23:9-23:14', 'LEV23:15-23:22', 'LEV23:19-23:22'];
const SHO_R = ['DEU19:14-19:21', 'DEU20:1-20:4', 'DEU20:5-20:9', 'DEU20:10-20:14', 'DEU20:15-20:20', 'DEU21:1-21:6', 'DEU21:7-21:9', 'DEU21:7-21:9'];
const KIT_R = ['EXO30:11-30:13', 'EXO30:14-30:16', 'EXO30:17-30:21', 'EXO30:22-30:33', 'EXO30:34-30:38', 'EXO31:1-31:11', 'EXO31:12-31:17', 'EXO31:15-31:17'];
const CASES: Case[] = [
  { k: '1-shmot-triennial-3', f: 'b165-1-shmot-triennial-3-cm.txt', bytes: 92924, last: 2399, ends: 41,
    sha: 'f4b806663e127b6ba95546d5a1b940b27816f749103cb2f4d308b2fbdfde1698', tabs: tabs(SHM_R), labels: SEVEN, top: top('Exo', SHM_R),
    row: SHMOT, text: 'Shabbat Triennial year 3', details: det("Sh'mot: Shabbat Triennial year 3", SHM_R),
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 3', iso: '2026-01-03', label: 'Vaychi' }, { text: 'Shabbat Triennial year 3', iso: '2026-01-17', label: "Va'eira" }] },
  { k: '2-emor-triennial-2', f: 'b165-2-emor-triennial-2-cm.txt', bytes: 94093, last: 2424, ends: 43,
    sha: 'ec03d9650dbb4060ebdb3c2e7b2f36999a549051ed00f39cec8e8b40d89ef79b', tabs: tabs(EMO_R), labels: SEVEN, top: top('Lev', EMO_R),
    row: EMOR, text: 'Shabbat Triennial year 2', details: det('Emor: Shabbat Triennial year 2', EMO_R),
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 2', iso: '2026-04-25', label: "Acharei+K'doshim" }, { text: 'Shabbat Triennial year 2', iso: '2026-05-09', label: "B'har+B'chukotai" }] },
  { k: '3-shoftim-triennial-3', f: 'b165-3-shoftim-triennial-3-cm.txt', bytes: 95139, last: 2473, ends: 40,
    sha: '7b33d3df1ed943fb85c17835cc332b99201e8820c3e0c0db68a7872963b15e7b', tabs: tabs(SHO_R), labels: SEVEN, top: top('Deu', SHO_R),
    row: SHOFTIM, text: 'Shabbat Triennial year 3', details: det('Shoftim: Shabbat Triennial year 3', SHO_R),
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 3', iso: '2026-08-08', label: "R'eh" }, { text: 'Shabbat Triennial year 3', iso: '2026-08-22', label: 'Ki Teitzei' }] },
  { k: '4-kitissa-triennial-1', f: 'b165-4-kitissa-triennial-1-cm.txt', bytes: 95747, last: 2467, ends: 48,
    sha: '9b0b23547e2934ee0307951db22dac43e8fbec588d18cfba44a7ccdfda543f6b', tabs: tabs(KIT_R), labels: SEVEN, top: top('Exo', KIT_R),
    row: KITISSA, text: 'Shabbat Triennial year 1', details: det('Ki Tissa: Shabbat Triennial year 1', KIT_R),
    neighbours: [{ text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 1', iso: '2027-02-20', label: "T'tzaveh" }, { text: 'Shabbat Triennial year 1: Shabbat Shekalim', iso: '2027-03-06', label: 'Vayakhel' }] },
];
/** neighbour lines that are reference goldens themselves: ours sings each byte for byte (a second, independent anchor) */
const GOLDEN_NEIGHBOURS: [string, Other, string][] = [
  ['1-shmot-triennial-3', { text: 'Shabbat Triennial year 3', iso: '2026-01-03', label: 'Vaychi' }, 'b161-1-vaychi-triennial-3-cm.txt'],
  ['2-emor-triennial-2', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b161-4-emor-triennial-1-cm.txt'],
  ['3-shoftim-triennial-3', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b160-3-shoftim-triennial-1-cm.txt'],
  ['3-shoftim-triennial-3', { text: 'Shabbat Triennial year 2', cycle: 2 }, 'b154-2-shoftim-triennial-2-cm.txt'],
  ['3-shoftim-triennial-3', { text: 'Shabbat Triennial year 3', iso: '2026-08-22', label: 'Ki Teitzei' }, 'b104-2-kiteitzei-tri3.txt'],
  ['4-kitissa-triennial-1', { text: 'Shabbat Triennial year 3', cycle: 3 }, 'b117-2-kitissa-tri3.txt'],
  ['4-kitissa-triennial-1', { text: 'Shabbat Triennial year 1', iso: '2027-02-20', label: "T'tzaveh" }, 'b158-4-ttzaveh-triennial-1-cm.txt'],
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => line(c.row.iso, c.row.label, c.text, c.row.cycle);
const otherOf = (c: Case, n: Other) => line(n.iso ?? c.row.iso, n.label ?? c.row.label, n.text, n.cycle ?? c.row.cycle);
const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const rowsIn = (day: string) => { const r = pickerRange(absFromIso(day), 0, 'diaspora'); return pickerRows(r.from, r.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`); };
const groupsOf = (row: Row, cy: Cycle = row.cycle) => rowOf(row.iso, row.label, cy).groups.map((g) => [g.title, ...g.items.map((i) => i.label)]);
const linesOn = (row: Row, cy: Cycle) => rowOf(row.iso, row.label, cy).groups[0].items.map((i) => i.label);

describe('b165: phase 2, four readings whole in Common Melody', () => {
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
      expect(typeLabel(styleType(o.type)), c.k).toBe('Torah');
      // What you hear (b165-*-style.png): one melody box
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
  it('the range and rows each pick was made in, on capture day 2026-12-16 (pinned, not the clock)', () => {
    expect(lab(pickerRange(absFromIso(DAY), 0, 'diaspora'))).toBe(RANGE0);
    const rs = rowsIn(DAY);
    for (const row of ROWS) {
      const i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} ${row.iso}`).toEqual(row.around);
    }
    // red: the day before shows another default range
    expect(lab(pickerRange(absFromIso('2026-12-15'), 0, 'diaspora'))).toBe('25-Nov.-2025..4-Jan.-2028');
  });
  it('the cycle dropdown: each item\'s Triennial line exists only with its own year', () => {
    for (const c of CASES) {
      expect(linesOn(c.row, c.row.cycle)).toContain(c.text);
      for (const cy of ([0, 1, 2, 3] as const).filter((x) => x !== c.row.cycle)) expect(linesOn(c.row, cy), `${c.k} cycle ${cy}`).not.toContain(c.text);
    }
  });
  it('pinned equal: neighbour lines that are door goldens (b161-1, b161-4, b160-3, b154-2, b104-2, b117-2, b158-4) are sung byte for byte', () => {
    for (const [k, n, g] of GOLDEN_NEIGHBOURS) {
      const c = caseOf(k);
      expect(c.neighbours, k).toContainEqual(n);
      expect(report(play(otherOf(c, n)), golden(g)), `${k} vs ${g}`).toBe('byte-identical');
    }
  });
  it('red: a golden against another melody or a neighbour line (another cycle year or Annual, the row before or after) is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), g = golden(c.f);
      for (const other of [SPIRO, BINDER]) {
        const s = styleOf(o, other);
        expect(s.name.trim(), c.k).toBe(other);
        expect(play(o, s) === g, `${c.k} in ${other}`).toBe(false);
      }
      expect(c.neighbours.length, c.k).toBeGreaterThanOrEqual(3);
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
