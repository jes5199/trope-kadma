// THE b178 GATE (reference batch 178, reference #53518, 2026-12-18: tt-handoff/shots/b178/README.txt, SHA256SUMS verified (24 files);
// copies in tests/fixtures/golden/b178-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in
// "Ashkenazic - Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is
// Verified in Common Melody too. TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab
// ticked, toolbar Play from the first tab's w1 to the end, one speak call each. All readings, Diaspora, the default range
// 28-Nov.-2025..7-Jan.-2028. CAPTURE DAY 2026-12-18 (pinned, not the clock). Triennial items: the row selected first, then
// the cycle dropdown. Each is opened from the picker row and line *-picker.png shows (rowOptions, Details = our tabs,
// *-top.png = the tab row).
//   1  Pinchas 4-Jul-2026 (Triennial year 2) "Shabbat Triennial year 2" (Num 26:52-28:15, Shvii and Maftir 28:11-15)   124,429 B  marks 0..3217
//   2  Ki Teitzei 22-Aug-2026 (Triennial year 1) "Shabbat Triennial year 1" (Deu 21:10-23:7, Maftir 23:4-7)           126,863 B  marks 0..3286
//   3  Noach 17-Oct-2026 (Triennial year 2) "Shabbat Triennial year 2" (Gen 8:15-10:32, Maftir 10:26-32)              124,893 B  marks 0..3198
// Results: docs/OBSERVED.md "reference batch 178".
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
const CM = 'Ashkenazic - Common Melody', SPIRO = 'Ashkenazic - Spiro', BINDER = 'Ashkenazic - Binder', CHABAD = 'Ashkenazic - Chabad';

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

const DAY = '2026-12-18';
const RANGE0 = '28-Nov.-2025..7-Jan.-2028';
/** A picker shot: the location and range offset, the row and its cycle, its lines (`shown`), and the left list's rows
 *  (`around`, the row at `at`; book headers left out). */
type Row = { loc: Locale; offset: number; range: string; iso: string; label: string; cycle: Cycle; shown?: string[][]; scrolled?: string[]; around: string[]; at: number };
// b178-1-picker.png: Pinchas to Nitzavim+Vayeilech 2026 (D'varim's book header left out)
const PINCHAS: Row = { loc: 'diaspora', offset: 0, range: RANGE0, iso: '2026-07-04', label: 'Pinchas', cycle: 2,
  shown: [['Torah readings (Pinchas)', 'Shabbat Triennial year 2', 'Shabbat afternoon (Mattot)', 'Weekday'], ['Haftarah readings (Pinchas)', 'Haftarah: After 17th of Tammuz']],
  around: ['Pinchas 4-Jul-2026', 'Mattot+Masei 11-Jul-2026', 'Rosh Chodesh Av 15-Jul-2026', "D'varim 18-Jul-2026", "Tisha B'Av 23-Jul-2026",
    "Va'etchanan 25-Jul-2026", 'Eikev 1-Aug-2026', "R'eh 8-Aug-2026", 'Rosh Chodesh Elul 13-Aug-2026/14-Aug-2026', 'Shoftim 15-Aug-2026',
    'Ki Teitzei 22-Aug-2026', 'Ki Tavo 29-Aug-2026', 'Nitzavim+Vayeilech 5-Sep-2026'], at: 0 };
// b178-2-picker.png: Va'etchanan to Sukkot 2026
const KI_TEITZEI: Row = { loc: 'diaspora', offset: 0, range: RANGE0, iso: '2026-08-22', label: 'Ki Teitzei', cycle: 1,
  shown: [['Torah readings (Ki Teitzei)', 'Shabbat Triennial year 1', 'Shabbat afternoon (Ki Tavo)', 'Weekday'],
    ['Haftarah readings (Ki Teitzei)', 'Haftarah', "Haftarah for 14th of Elul (with R'eh Haftarah - some congregations)"]],
  around: ["Va'etchanan 25-Jul-2026", 'Eikev 1-Aug-2026', "R'eh 8-Aug-2026", 'Rosh Chodesh Elul 13-Aug-2026/14-Aug-2026', 'Shoftim 15-Aug-2026',
    'Ki Teitzei 22-Aug-2026', 'Ki Tavo 29-Aug-2026', 'Nitzavim+Vayeilech 5-Sep-2026', 'Rosh Hashanah 12-Sep-2026/13-Sep-2026', 'Fast of Gedalia 14-Sep-2026',
    "Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026', "V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026", 'Sukkot 26-Sep-2026 > 1-Oct-2026'], at: 5 };
// b178-3-picker.png: Fast of Gedalia to Vayeira 2026 (B'reisheet's book header left out)
const NOACH: Row = { loc: 'diaspora', offset: 0, range: RANGE0, iso: '2026-10-17', label: 'Noach', cycle: 2,
  shown: [['Torah readings (Noach)', 'Shabbat Triennial year 2', "Shabbat afternoon (Lech L'Cha)", 'Weekday'],
    ['Haftarah readings (Noach)', 'Haftarah: Most Ashkenazim', 'Haftarah: Sephardim and Chabad']],
  around: ['Fast of Gedalia 14-Sep-2026', "Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026', "V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026",
    'Sukkot 26-Sep-2026 > 1-Oct-2026', 'Hoshana Rabbah 2-Oct-2026', "Sh'mini Atzeret 3-Oct-2026", 'Simchat Torah 4-Oct-2026', "B'reisheet 10-Oct-2026",
    'Rosh Chodesh Heshvan 11-Oct-2026/12-Oct-2026', 'Noach 17-Oct-2026', "Lech L'cha 24-Oct-2026", 'Vayeira 31-Oct-2026'], at: 10 };
const ROWS = [PINCHAS, KI_TEITZEI, NOACH];

/** A line to sing instead: of the same row on another cycle, or of another row. */
type Other = { text: string; cycle?: Cycle; iso?: string; label?: string };
type Case = { k: string; f: string; bytes: number; last: number; ends: number; sha: string; tabs: string[]; labels: string[]; top: string[];
  details: string[]; type: 'Torah' | 'Haftarah'; row: Row; text: string;
  /** neighbour lines that sing another string (red) */
  neighbours: Other[] };
const SEVEN = ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir'];
const RULE = '---------------------';
const det = (head: string, ranges: string[], names = ['Kohen', 'Levi', 'Shlishi', 'Revii', 'Chamishi', 'Shishi', 'Shvii', 'Maftir']) =>
  [head, 'Torah', RULE, ...ranges.map((r, i) => `${names[i]}: ${r}`)];
const tabs = (rs: string[], keys = ['KOHEN', 'LEVI', 'SHLISHI', 'REVII', 'CHAMISHI', 'SHISHI', 'SHVII', 'MAFTIR']) => rs.map((r, i) => `${keys[i]}=${r}`);
const top = (book: string, rs: string[]) => rs.map((r) => { const [a, b] = r.replace(/^[A-Z0-9]{3}/, '').split('-'); return `${book}. ${a}-${b}`; });
const PINCHAS_R = ['NUM26:52-26:56', 'NUM26:57-26:62', 'NUM26:63-27:5', 'NUM27:6-27:14', 'NUM27:15-27:23', 'NUM28:1-28:10', 'NUM28:11-28:15', 'NUM28:11-28:15'];
const KI_TEITZEI_R = ['DEU21:10-21:14', 'DEU21:15-21:17', 'DEU21:18-21:21', 'DEU21:22-22:7', 'DEU22:8-22:12', 'DEU22:13-22:29', 'DEU23:1-23:7', 'DEU23:4-23:7'];
const NOACH_R = ['GEN8:15-8:22', 'GEN9:1-9:7', 'GEN9:8-9:17', 'GEN9:18-9:29', 'GEN10:1-10:14', 'GEN10:15-10:20', 'GEN10:21-10:32', 'GEN10:26-10:32'];
const CASES: Case[] = [
  { k: '1-pinchas-triennial-2', f: 'b178-1-pinchas-triennial-2-cm.txt', bytes: 124429, last: 3217, ends: 57,
    sha: '48388cc8c73a939987b1fcca9dcf90177d91d55fa6e20a29e375b8af997c5f40', tabs: tabs(PINCHAS_R), labels: SEVEN, top: top('Num', PINCHAS_R),
    details: det('Pinchas: Shabbat Triennial year 2', PINCHAS_R), type: 'Torah', row: PINCHAS, text: 'Shabbat Triennial year 2',
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat afternoon (Mattot)' },
      { text: 'Shabbat Triennial year 2', iso: '2026-06-27', label: 'Chukkat+Balak' }, { text: 'Shabbat Triennial year 2', iso: '2026-07-11', label: 'Mattot+Masei' }] },
  { k: '2-ki-teitzei-triennial-1', f: 'b178-2-ki-teitzei-triennial-1-cm.txt', bytes: 126863, last: 3286, ends: 54,
    sha: 'b4a88d4d8e154f5b4ec964d3bb57d848582fec211183c3ad3d9b5954f892c042', tabs: tabs(KI_TEITZEI_R), labels: SEVEN, top: top('Deu', KI_TEITZEI_R),
    details: det('Ki Teitzei: Shabbat Triennial year 1', KI_TEITZEI_R), type: 'Torah', row: KI_TEITZEI, text: 'Shabbat Triennial year 1',
    neighbours: [{ text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat afternoon (Ki Tavo)' },
      { text: 'Shabbat Triennial year 1', iso: '2026-08-15', label: 'Shoftim' }, { text: 'Shabbat Triennial year 1', iso: '2026-08-29', label: 'Ki Tavo' }] },
  { k: '3-noach-triennial-2', f: 'b178-3-noach-triennial-2-cm.txt', bytes: 124893, last: 3198, ends: 76,
    sha: '344edcb900903ffcb98c9c8fbb9760c38870bd401e82bbc1aaa15be088045871', tabs: tabs(NOACH_R), labels: SEVEN, top: top('Gen', NOACH_R),
    details: det('Noach: Shabbat Triennial year 2', NOACH_R), type: 'Torah', row: NOACH, text: 'Shabbat Triennial year 2',
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat', cycle: 0 },
      { text: "Shabbat afternoon (Lech L'Cha)" },
      { text: 'Shabbat Triennial year 2', iso: '2026-10-10', label: "B'reisheet" }, { text: 'Shabbat Triennial year 2', iso: '2026-10-24', label: "Lech L'cha" }] },
];
/** neighbour lines that are reference goldens themselves: ours sings each byte for byte (a second, independent anchor) */
const GOLDEN_NEIGHBOURS: [string, Other, string][] = [
  ['1-pinchas-triennial-2', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b176-2-pinchas-triennial-1-cm.txt'],
  ['1-pinchas-triennial-2', { text: 'Shabbat afternoon (Mattot)' }, 'b76-2-pinchas-pm.txt'],
  ['2-ki-teitzei-triennial-1', { text: 'Shabbat Triennial year 2', cycle: 2 }, 'b153-3-ki-teitzei-triennial-2-cm.txt'],
  ['2-ki-teitzei-triennial-1', { text: 'Shabbat afternoon (Ki Tavo)' }, 'b137-10-ki-teitzei-afternoon-kitavo-cm.txt'],
  ['3-noach-triennial-2', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b177-2-noach-triennial-1-cm.txt'],
  ['3-noach-triennial-2', { text: 'Shabbat Triennial year 3', cycle: 3 }, 'b150-1-noach-triennial-3-cm.txt'],
  ['3-noach-triennial-2', { text: "Shabbat afternoon (Lech L'Cha)" }, 'b79-6-noach-pm.txt'],
  ['3-noach-triennial-2', { text: 'Shabbat Triennial year 2', iso: '2026-10-24', label: "Lech L'cha" }, 'b170-2-lech-lcha-triennial-2-cm.txt'],
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => line(c.row.iso, c.row.label, c.text, c.row.cycle, c.row.loc);
const otherOf = (c: Case, n: Other) => line(n.iso ?? c.row.iso, n.label ?? c.row.label, n.text, n.cycle ?? c.row.cycle, c.row.loc);
const rangeOn = (day: string, o: number, loc: Locale) => pickerRange(absFromIso(day), o, loc);
const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const rowsIn = (day: string, o: number, loc: Locale) => {
  const r = rangeOn(day, o, loc);
  return pickerRows(r.from, r.to, loc, 'all').map((x) => `${x.label} ${x.dates}`);
};
const groupsOf = (row: Row, cy: Cycle = row.cycle) => rowOf(row.iso, row.label, cy, row.loc).groups.map((g) => [g.title, ...g.items.map((i) => i.label)]);
const linesOn = (row: Row, cy: Cycle) => rowOf(row.iso, row.label, cy, row.loc).groups[0].items.map((i) => i.label);

describe('b178: phase 2, three Triennial readings whole in Common Melody', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k} opens the tabs its Details and tab row show, from a row whose groups list the lines its picker shot shows`, () => {
      if (c.row.shown) expect(groupsOf(c.row)).toEqual(c.row.shown);
      if (c.row.scrolled) {
        const flat = groupsOf(c.row).flat(), i = flat.indexOf(c.row.scrolled[0]);
        expect(i, c.k).toBeGreaterThan(0);
        // the shot's list runs to its last line
        expect(flat.slice(i), c.k).toEqual(c.row.scrolled);
      }
      const o = optOf(c);
      expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).toEqual(c.tabs);
      expect(tabParts(o).map((t) => t.label)).toEqual(c.labels);
      expect(tabParts(o).map((t) => tabLabel(t.range))).toEqual(c.top);
      const { reading, it: item } = itemOf(c.row.iso, c.row.label, c.text, c.row.cycle, c.row.loc);
      expect(detailsText(reading, item).split('\n')).toEqual(c.details);
      expect(styleOf(o).name.trim()).toBe(CM);
      expect(typeLabel(styleType(o.type)), c.k).toBe(c.type);
      // What you hear (b172-*-style.png): one melody box
      expect(melodyRowTypes(o), c.k).toEqual({ melody: c.type, aux: null });
      expect(auxType(o), c.k).toBeNull();
    });
    it(`BYTE GATE: ${c.k}`, () => {
      const o = play(optOf(c)), g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
  }
  it('positive control: the three goldens are three different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('the ranges and rows each pick was made in, on capture day 2026-12-18 (pinned, not the clock)', () => {
    for (const row of ROWS) {
      expect(lab(rangeOn(DAY, row.offset, row.loc)), `${row.label} at ${row.offset} ${row.loc}`).toBe(row.range);
      const rs = rowsIn(DAY, row.offset, row.loc), i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} ${row.iso}`).toEqual(row.around);
    }
    // red: the neighbouring offsets are other ranges; the day before shows another default range
    for (const other of [-1, 1]) expect(lab(rangeOn(DAY, other, 'diaspora')), `offset ${other}`).not.toBe(RANGE0);
    expect(lab(rangeOn('2026-12-17', 0, 'diaspora'))).toBe('27-Nov.-2025..6-Jan.-2028');
  });
  it('the cycle dropdown: each Triennial item\'s line exists only with its own year', () => {
    for (const c of CASES.filter((x) => x.row.cycle !== 0)) {
      expect(linesOn(c.row, c.row.cycle)).toContain(c.text);
      for (const cy of ([0, 1, 2, 3] as const).filter((x) => x !== c.row.cycle)) expect(linesOn(c.row, cy), `${c.k} cycle ${cy}`).not.toContain(c.text);
    }
  });
  it('pinned equal: neighbour lines that are door goldens (b176-2, b76-2, b153-3, b137-10, b177-2, b150-1, b79-6, b170-2) are sung byte for byte', () => {
    for (const [k, n, g] of GOLDEN_NEIGHBOURS) {
      const c = caseOf(k);
      expect(c.neighbours, k).toContainEqual(n);
      expect(report(play(otherOf(c, n)), golden(g)), `${k} vs ${g}`).toBe('byte-identical');
    }
  });
  it('pinned equal: item 2 in Chabad is the door\'s b114-3 (the same line, Chabad), byte for byte; and not this golden', () => {
    const o = optOf(caseOf('2-ki-teitzei-triennial-1')), s = styleOf(o, CHABAD);
    expect(s.name.trim()).toBe(CHABAD);
    const call = play(o, s);
    expect(report(call, golden('b114-3-kiteitzei-tri1.txt'))).toBe('byte-identical');
    expect(call === golden('b178-2-ki-teitzei-triennial-1-cm.txt')).toBe(false);
  });
  it('red: a golden against another melody or a neighbour line (another cycle year or Annual, the row before or after, the afternoon line of the row) is not byte-identical', () => {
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
