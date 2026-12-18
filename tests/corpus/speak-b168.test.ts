// THE b168 GATE (reference batch 168, reference #53470, 2026-12-17: tt-handoff/shots/b168/README.txt, SHA256SUMS verified (29 files);
// copies in tests/fixtures/golden/b168-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in
// "Ashkenazic - Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is
// Verified in Common Melody too. TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab
// ticked, toolbar Play from the first tab's w1 to the end, one speak call each. All Readings, Diaspora, capture day 2026-12-17,
// the default range 27-Nov.-2025..6-Jan.-2028. Triennial items: the row selected first, then the cycle dropdown. Each item is
// opened from the picker row and line *-picker.png shows (rowOptions, Details = our tabs, *-top.png = the tab row).
//   1  Sh'mini 11-Apr-2026 (Triennial year 3) "Shabbat Triennial year 3" (Lev 11:1-47, Maftir 11:45-47)              96,091 B  marks 0..2454
//   2  Va'eira 17-Jan-2026 (Triennial year 2) "Shabbat Triennial year 2" (Exo 7:8-8:15, Shvii and Maftir 8:12-15)     97,849 B  marks 0..2509
//   3  Emor 2-May-2026 (Triennial year 3) "Shabbat Triennial year 3" (Lev 23:23-24:23, Maftir 24:21-23)              96,657 B  marks 0..2488
//   4  B'ha'alotcha 6-Jun-2026 (Triennial year 1) "Shabbat Triennial year 1" (Num 8:1-9:14, Maftir 9:12-14)           99,025 B  marks 0..2537
// Results: docs/OBSERVED.md "reference batch 168".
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
const CM = 'Ashkenazic - Common Melody', SPIRO = 'Ashkenazic - Spiro', BINDER = 'Ashkenazic - Binder', AVERY = 'Ashkenazic - Avery/Binder';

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


const DAY = '2026-12-17';
const RANGE0 = '27-Nov.-2025..6-Jan.-2028';
/** A picker shot: the row and its cycle, its lines (`shown`), and the left list's rows (`around`, the row at `at`; book headers
 *  left out). All in the default range, Diaspora. */
type Row = { iso: string; label: string; cycle: Cycle; shown: string[][]; around: string[]; at: number };
// b168-1-picker.png and b168-3-picker.png: Pesach to Sh'lach 2026 (B'midbar's header left out)
const PESACH_SHLACH = ['Pesach 2-Apr-2026 > 9-Apr-2026', "Sh'mini 11-Apr-2026", 'Rosh Chodesh Iyyar 17-Apr-2026/18-Apr-2026', "Tazria+M'tzora 18-Apr-2026",
  "Acharei+K'doshim 25-Apr-2026", 'Emor 2-May-2026', "B'har+B'chukotai 9-May-2026", "B'midbar 16-May-2026", 'Rosh Chodesh Sivan 17-May-2026',
  'Shavuot 22-May-2026/23-May-2026', 'Nasso 30-May-2026', "B'ha'alotcha 6-Jun-2026", "Sh'lach 13-Jun-2026"];
const SHMINI: Row = { iso: '2026-04-11', label: "Sh'mini", cycle: 3,
  shown: [["Torah readings (Sh'mini)", 'Shabbat Triennial year 3', 'Shabbat afternoon (Tazria)', 'Weekday'],
    ["Haftarah readings (Sh'mini)", 'Haftarah: Most Ashkenazim', 'Haftarah: Chabad and Sephardim']],
  around: PESACH_SHLACH, at: 1 };
// b168-2-picker.png: Sh'mot to Vayakhel+P'kudei 2026 (the rows b167-4-picker.png showed)
const VAEIRA: Row = { iso: '2026-01-17', label: "Va'eira", cycle: 2,
  shown: [["Torah readings (Va'eira)", 'Shabbat Triennial year 2', 'Shabbat afternoon (Bo)', 'Weekday'], ["Haftarah readings (Va'eira)", 'Haftarah']],
  around: ["Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026", 'Rosh Chodesh Shevat 19-Jan-2026', 'Bo 24-Jan-2026', "B'shalach 31-Jan-2026", 'Yitro 7-Feb-2026',
    'Mishpatim 14-Feb-2026', 'Rosh Chodesh Adar 17-Feb-2026/18-Feb-2026', "T'rumah 21-Feb-2026", "T'tzaveh 28-Feb-2026", 'Fast of Esther 2-Mar-2026',
    'Purim 3-Mar-2026', 'Ki Tissa 7-Mar-2026', "Vayakhel+P'kudei 14-Mar-2026"], at: 1 };
const EMOR: Row = { iso: '2026-05-02', label: 'Emor', cycle: 3,
  shown: [['Torah readings (Emor)', 'Shabbat Triennial year 3', "Shabbat afternoon (B'har)", 'Weekday'], ['Haftarah readings (Emor)', 'Haftarah']],
  around: PESACH_SHLACH, at: 5 };
// b168-4-picker.png: B'har+B'chukotai to Mattot+Masei 2026 (the rows b167-5-picker.png showed; B'midbar's header left out)
const BHAALOTCHA: Row = { iso: '2026-06-06', label: "B'ha'alotcha", cycle: 1,
  shown: [["Torah readings (B'ha'alotcha)", 'Shabbat Triennial year 1', "Shabbat afternoon (Sh'lach)", 'Weekday'], ["Haftarah readings (B'ha'alotcha)", 'Haftarah']],
  around: ["B'har+B'chukotai 9-May-2026", "B'midbar 16-May-2026", 'Rosh Chodesh Sivan 17-May-2026', 'Shavuot 22-May-2026/23-May-2026', 'Nasso 30-May-2026',
    "B'ha'alotcha 6-Jun-2026", "Sh'lach 13-Jun-2026", 'Rosh Chodesh Tammuz 15-Jun-2026/16-Jun-2026', 'Korach 20-Jun-2026', 'Chukkat+Balak 27-Jun-2026',
    'Fast of Tammuz 2-Jul-2026', 'Pinchas 4-Jul-2026', 'Mattot+Masei 11-Jul-2026'], at: 5 };
const ROWS = [SHMINI, VAEIRA, EMOR, BHAALOTCHA];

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
const SHMINI_R = ['LEV11:1-11:8', 'LEV11:9-11:12', 'LEV11:13-11:19', 'LEV11:20-11:28', 'LEV11:29-11:32', 'LEV11:33-11:38', 'LEV11:39-11:47', 'LEV11:45-11:47'];
const VAEIRA_R = ['EXO7:8-7:13', 'EXO7:14-7:18', 'EXO7:19-7:25', 'EXO7:26-7:29', 'EXO8:1-8:6', 'EXO8:7-8:11', 'EXO8:12-8:15', 'EXO8:12-8:15'];
const EMOR_R = ['LEV23:23-23:25', 'LEV23:26-23:32', 'LEV23:33-23:44', 'LEV24:1-24:4', 'LEV24:5-24:9', 'LEV24:10-24:12', 'LEV24:13-24:23', 'LEV24:21-24:23'];
const BHAALOTCHA_R = ['NUM8:1-8:4', 'NUM8:5-8:9', 'NUM8:10-8:14', 'NUM8:15-8:22', 'NUM8:23-8:26', 'NUM9:1-9:8', 'NUM9:9-9:14', 'NUM9:12-9:14'];
const CASES: Case[] = [
  { k: '1-shmini-triennial-3', f: 'b168-1-shmini-triennial-3-cm.txt', bytes: 96091, last: 2454, ends: 50,
    sha: 'd1987bd63b79bbfc31d5455e02f019629ddf545059c5384a1a26b70366adde19', tabs: tabs(SHMINI_R), labels: SEVEN, top: top('Lev', SHMINI_R),
    row: SHMINI, text: 'Shabbat Triennial year 3', details: det("Sh'mini: Shabbat Triennial year 3", SHMINI_R),
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 3', iso: '2026-03-28', label: 'Tzav' }, { text: 'Shabbat Triennial year 3: Shabbat Rosh Chodesh', iso: '2026-04-18', label: "Tazria+M'tzora" }] },
  { k: '2-vaeira-triennial-2', f: 'b168-2-vaeira-triennial-2-cm.txt', bytes: 97849, last: 2509, ends: 41,
    sha: '694edda78d87a3461d839123ae3ce4cf0b935bb579be970687396d1ef8e2820e', tabs: tabs(VAEIRA_R), labels: SEVEN, top: top('Exo', VAEIRA_R),
    row: VAEIRA, text: 'Shabbat Triennial year 2', details: det("Va'eira: Shabbat Triennial year 2", VAEIRA_R),
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 2', iso: '2026-01-10', label: "Sh'mot" }, { text: 'Shabbat Triennial year 2', iso: '2026-01-24', label: 'Bo' }] },
  { k: '3-emor-triennial-3', f: 'b168-3-emor-triennial-3-cm.txt', bytes: 96657, last: 2488, ends: 48,
    sha: '34a896a6e63ef8245e94100c632e1031baac8663fdb7eedb57b02773bd5031a7', tabs: tabs(EMOR_R), labels: SEVEN, top: top('Lev', EMOR_R),
    row: EMOR, text: 'Shabbat Triennial year 3', details: det('Emor: Shabbat Triennial year 3', EMOR_R),
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 3', iso: '2026-04-25', label: "Acharei+K'doshim" }, { text: 'Shabbat Triennial year 3', iso: '2026-05-09', label: "B'har+B'chukotai" }] },
  { k: '4-bhaalotcha-triennial-1', f: 'b168-4-bhaalotcha-triennial-1-cm.txt', bytes: 99025, last: 2537, ends: 43,
    sha: '33adbf2520c549dbb175b30f55fb28c792c13122387b0b0608ee8ffc59df728f', tabs: tabs(BHAALOTCHA_R), labels: SEVEN, top: top('Num', BHAALOTCHA_R),
    row: BHAALOTCHA, text: 'Shabbat Triennial year 1', details: det("B'ha'alotcha: Shabbat Triennial year 1", BHAALOTCHA_R),
    neighbours: [{ text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 1', iso: '2026-05-30', label: 'Nasso' }, { text: 'Shabbat Triennial year 1', iso: '2026-06-13', label: "Sh'lach" }] },
];
/** neighbour lines that are reference goldens themselves: ours sings each byte for byte (a second, independent anchor) */
const GOLDEN_NEIGHBOURS: [string, Other, string, string?][] = [
  ['1-shmini-triennial-3', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b160-4-shmini-triennial-1-cm.txt'],
  ['1-shmini-triennial-3', { text: 'Shabbat Triennial year 2', cycle: 2 }, 'b164-1-shmini-triennial-2-cm.txt'],
  ['1-shmini-triennial-3', { text: 'Shabbat Triennial year 3', iso: '2026-03-28', label: 'Tzav' }, 'b166-5-tzav-triennial-3-cm.txt'],
  ['2-vaeira-triennial-2', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b156-5-vaeira-triennial-1-cm.txt'],
  ['2-vaeira-triennial-2', { text: 'Shabbat Triennial year 2', iso: '2026-01-24', label: 'Bo' }, 'b167-4-bo-triennial-2-cm.txt'],
  ['3-emor-triennial-3', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b161-4-emor-triennial-1-cm.txt'],
  ['3-emor-triennial-3', { text: 'Shabbat Triennial year 2', cycle: 2 }, 'b165-2-emor-triennial-2-cm.txt'],
  ['3-emor-triennial-3', { text: 'Shabbat Triennial year 3', iso: '2026-05-09', label: "B'har+B'chukotai" }, 'b137-9-bhar-bchukotai-triennial-3-cm.txt'],
  ['4-bhaalotcha-triennial-1', { text: 'Shabbat Triennial year 2', cycle: 2 }, 'b163-3-behaalotcha-triennial-2-cm.txt'],
  ['4-bhaalotcha-triennial-1', { text: 'Shabbat Triennial year 1', iso: '2026-05-30', label: 'Nasso' }, 'b161-3-nasso-triennial-1-cm.txt'],
  ['4-bhaalotcha-triennial-1', { text: 'Shabbat Triennial year 1', iso: '2026-06-13', label: "Sh'lach" }, 'b158-1-shlach-triennial-1-cm.txt'],
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => line(c.row.iso, c.row.label, c.text, c.row.cycle);
const otherOf = (c: Case, n: Other) => line(n.iso ?? c.row.iso, n.label ?? c.row.label, n.text, n.cycle ?? c.row.cycle);
const rangeOn = (day: string, o: number, loc: Locale) => pickerRange(absFromIso(day), o, loc);
const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const rowsIn = (day: string, o: number, loc: Locale) => {
  const r = rangeOn(day, o, loc);
  return pickerRows(r.from, r.to, loc, 'all').map((x) => `${x.label} ${x.dates}`);
};
const groupsOf = (row: Row, cy: Cycle = row.cycle) => rowOf(row.iso, row.label, cy).groups.map((g) => [g.title, ...g.items.map((i) => i.label)]);
const linesOn = (row: Row, cy: Cycle) => rowOf(row.iso, row.label, cy).groups[0].items.map((i) => i.label);

describe('b168: phase 2, four Triennial readings whole in Common Melody', () => {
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
      // What you hear (b168-*-style.png): one melody box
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
  it('the range and rows each pick was made in, on capture day 2026-12-17 (pinned, not the clock)', () => {
    expect(lab(rangeOn(DAY, 0, 'diaspora'))).toBe(RANGE0);
    for (const row of ROWS) {
      const rs = rowsIn(DAY, 0, 'diaspora'), i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} ${row.iso}`).toEqual(row.around);
    }
    // red: the neighbouring offsets are other ranges; the day before shows another default range
    for (const other of [-1, 1]) expect(lab(rangeOn(DAY, other, 'diaspora')), `offset ${other}`).not.toBe(RANGE0);
    expect(lab(rangeOn('2026-12-16', 0, 'diaspora'))).toBe('26-Nov.-2025..5-Jan.-2028');
  });
  it('the cycle dropdown: each item\'s line exists only with its own year', () => {
    for (const c of CASES) {
      expect(linesOn(c.row, c.row.cycle)).toContain(c.text);
      for (const cy of ([0, 1, 2, 3] as const).filter((x) => x !== c.row.cycle)) expect(linesOn(c.row, cy), `${c.k} cycle ${cy}`).not.toContain(c.text);
    }
  });
  it('pinned equal: neighbour lines that are door goldens (b160-4, b164-1, b166-5, b156-5, b167-4, b161-4, b165-2, b137-9, b163-3, b161-3, b158-1) are sung byte for byte', () => {
    expect(GOLDEN_NEIGHBOURS.length).toBe(11);
    for (const [k, n, g, st] of GOLDEN_NEIGHBOURS) {
      const c = caseOf(k), o = otherOf(c, n);
      if (n.text !== c.text || (n.cycle ?? c.row.cycle) !== c.row.cycle || n.iso) expect(c.neighbours, k).toContainEqual(n);
      expect(report(play(o, st ? styleOf(o, st) : styleOf(o)), golden(g)), `${k} vs ${g}`).toBe('byte-identical');
    }
  });
  it('red: a golden against another melody or a neighbour line (another cycle year or Annual, the row before or after) is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), g = golden(c.f);
      for (const other of [SPIRO, BINDER, AVERY]) {
        const s = styleOf(o, other);
        expect(s.name.trim(), c.k).toBe(other);
        expect(play(o, s) === g, `${c.k} in ${other}`).toBe(false);
      }
      expect(c.neighbours.length, c.k).toBe(5);
      for (const n of c.neighbours) expect(play(otherOf(c, n)) === g, `${c.k} vs ${JSON.stringify(n)}`).toBe(false);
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
