// THE b162 GATE (reference batch 162, reference #53413, 2026-12-16: tt-handoff/shots/b162/README.txt, SHA256SUMS verified (22 files);
// copies in tests/fixtures/golden/b162-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in
// "Ashkenazic - Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is
// Verified in Common Melody too. TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab
// ticked, toolbar Play from the first tab's w1 to the end, one speak call each. All readings, Diaspora, the default range
// 26-Nov.-2025..5-Jan.-2028. CAPTURE DAY 2026-12-16 (pinned, not the clock). Triennial items: the row selected first, then
// the cycle dropdown. Each item is opened from the picker row and line *-picker.png shows (rowOptions, Details = our tabs,
// *-top.png = the tab row).
//   1  P'kudei 13-Mar-2027 "Shabbat" (Exo 38:21-40:38, Maftir 40:34-38)                            199,346 B  marks 0..5109
//   2  Tol'dot 14-Nov-2026 (Triennial year 2) "Shabbat Triennial year 2" (Gen 26:23-27:27, Shvii = Maftir 27:24-27)
//                                                                                                     86,819 B  marks 0..2256
//   3  Ki Tavo 29-Aug-2026 (Triennial year 1) "Shabbat Triennial year 1" (Deu 26:1-27:10, Maftir 27:7-10)
//                                                                                                     90,702 B  marks 0..2349
// Results: docs/OBSERVED.md "reference batch 162".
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

const DAY = '2026-12-16';
const RANGE0 = '26-Nov.-2025..5-Jan.-2028';
/** A picker shot: the location and range offset, the row and its cycle, its lines, and the left list's rows (`around`, the
 *  row at `at`; book headers left out). */
type Row = { loc: Locale; offset: number; range: string; iso: string; label: string; cycle: Cycle; shown: string[][]; around: string[]; at: number };
// b162-1-picker.png: Rosh Chodesh Adar I to Sh'mini 2027 (Vayakhel and P'kudei apart in the leap year)
const PKUDEI: Row = { loc: 'diaspora', offset: 0, range: RANGE0, iso: '2027-03-13', label: "P'kudei", cycle: 0,
  shown: [["Torah readings (P'kudei)", 'Shabbat', 'Shabbat afternoon (Vayikra)', 'Weekday'], ["Haftarah readings (P'kudei)", 'Haftarah: Ashkenazim', 'Haftarah: Sephardim']],
  around: ['Rosh Chodesh Adar I 7-Feb-2027/8-Feb-2027', "T'rumah 13-Feb-2027", "T'tzaveh 20-Feb-2027", 'Ki Tissa 27-Feb-2027', 'Vayakhel 6-Mar-2027',
    'Rosh Chodesh Adar II 9-Mar-2027/10-Mar-2027', "P'kudei 13-Mar-2027", 'Vayikra 20-Mar-2027', 'Fast of Esther 22-Mar-2027', 'Purim 23-Mar-2027',
    'Tzav 27-Mar-2027', "Sh'mini 3-Apr-2027"], at: 6 };
// b162-2-picker.png: B'reisheet to Mikeitz 2026, cycle on year 2
const TOLDOT: Row = { loc: 'diaspora', offset: 0, range: RANGE0, iso: '2026-11-14', label: "Tol'dot", cycle: 2,
  shown: [["Torah readings (Tol'dot)", 'Shabbat Triennial year 2', 'Shabbat afternoon (Vayeitzei)', 'Weekday'], ["Haftarah readings (Tol'dot)", 'Haftarah']],
  around: ["B'reisheet 10-Oct-2026", 'Rosh Chodesh Heshvan 11-Oct-2026/12-Oct-2026', 'Noach 17-Oct-2026', "Lech L'cha 24-Oct-2026", 'Vayeira 31-Oct-2026',
    'Chayei Sarah 7-Nov-2026', 'Rosh Chodesh Kislev 10-Nov-2026/11-Nov-2026', "Tol'dot 14-Nov-2026", 'Vayeitzei 21-Nov-2026', 'Vayishlach 28-Nov-2026',
    'Vayeishev 5-Dec-2026', 'Chanukah 5-Dec-2026 > 12-Dec-2026', 'Rosh Chodesh Tevet 10-Dec-2026/11-Dec-2026', 'Mikeitz 12-Dec-2026'], at: 7 };
// b162-3-picker.png: Va'etchanan to Sukkot 2026, cycle on year 1
const KITAVO: Row = { loc: 'diaspora', offset: 0, range: RANGE0, iso: '2026-08-29', label: 'Ki Tavo', cycle: 1,
  shown: [['Torah readings (Ki Tavo)', 'Shabbat Triennial year 1', 'Shabbat afternoon (Nitzavim)', 'Weekday'], ['Haftarah readings (Ki Tavo)', 'Haftarah']],
  around: ["Va'etchanan 25-Jul-2026", 'Eikev 1-Aug-2026', "R'eh 8-Aug-2026", 'Rosh Chodesh Elul 13-Aug-2026/14-Aug-2026', 'Shoftim 15-Aug-2026',
    'Ki Teitzei 22-Aug-2026', 'Ki Tavo 29-Aug-2026', 'Nitzavim+Vayeilech 5-Sep-2026', 'Rosh Hashanah 12-Sep-2026/13-Sep-2026', 'Fast of Gedalia 14-Sep-2026',
    "Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026', "V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026", 'Sukkot 26-Sep-2026 > 1-Oct-2026'], at: 6 };
const ROWS = [PKUDEI, TOLDOT, KITAVO];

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
const PKUDEI_R = ['EXO38:21-39:1', 'EXO39:2-39:21', 'EXO39:22-39:32', 'EXO39:33-39:43', 'EXO40:1-40:16', 'EXO40:17-40:27', 'EXO40:28-40:38', 'EXO40:34-40:38'];
const TOLDOT_R = ['GEN26:23-26:29', 'GEN26:30-26:33', 'GEN26:34-27:4', 'GEN27:5-27:13', 'GEN27:14-27:17', 'GEN27:18-27:23', 'GEN27:24-27:27', 'GEN27:24-27:27'];
const KITAVO_R = ['DEU26:1-26:3', 'DEU26:4-26:8', 'DEU26:9-26:11', 'DEU26:12-26:15', 'DEU26:16-26:19', 'DEU27:1-27:4', 'DEU27:5-27:10', 'DEU27:7-27:10'];
const CASES: Case[] = [
  { k: '1-pkudei-2027-shabbat', f: 'b162-1-pkudei-2027-shabbat-cm.txt', bytes: 199346, last: 5109, ends: 97,
    sha: 'a650e98d2b3115d9b10030141e42d89a52c15f3fde0455fc13c502951dc97775', tabs: tabs(PKUDEI_R), labels: SEVEN, top: top('Exo', PKUDEI_R),
    type: 'Torah', row: PKUDEI, text: 'Shabbat', details: det("P'kudei: Shabbat", PKUDEI_R),
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat Triennial year 3', cycle: 3 },
      { text: 'Shabbat Shekalim', iso: '2027-03-06', label: 'Vayakhel' }, { text: 'Shabbat Zachor', iso: '2027-03-20', label: 'Vayikra' }] },
  { k: '2-toldot-triennial-2', f: 'b162-2-toldot-triennial-2-cm.txt', bytes: 86819, last: 2256, ends: 44,
    sha: '1416ffa1eee9cae4eaa72c5f6d60bb41b897eaba2dc1ca53e1f8872d6797f3e0', tabs: tabs(TOLDOT_R), labels: SEVEN, top: top('Gen', TOLDOT_R),
    type: 'Torah', row: TOLDOT, text: 'Shabbat Triennial year 2', details: det("Tol'dot: Shabbat Triennial year 2", TOLDOT_R),
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 2', iso: '2026-11-07', label: 'Chayei Sarah' }, { text: 'Shabbat Triennial year 2', iso: '2026-11-21', label: 'Vayeitzei' }] },
  { k: '3-ki-tavo-triennial-1', f: 'b162-3-ki-tavo-triennial-1-cm.txt', bytes: 90702, last: 2349, ends: 33,
    sha: '36ecb41094d49bc7e975952426da9f1cfd0cf31e8642f6a17f0ba176fa439b39', tabs: tabs(KITAVO_R), labels: SEVEN, top: top('Deu', KITAVO_R),
    type: 'Torah', row: KITAVO, text: 'Shabbat Triennial year 1', details: det('Ki Tavo: Shabbat Triennial year 1', KITAVO_R),
    neighbours: [{ text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 1', iso: '2026-08-22', label: 'Ki Teitzei' }, { text: 'Shabbat Triennial year 1', iso: '2026-09-05', label: 'Nitzavim+Vayeilech' }] },
];
/** neighbour lines that are reference goldens themselves: ours sings each byte for byte (a second, independent anchor) */
const GOLDEN_NEIGHBOURS: [string, Other, string][] = [
  // P'kudei 2027 (a leap year, read apart from Vayakhel): its Triennial years 1 and 2 sing one string, year 3 another
  ['1-pkudei-2027-shabbat', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b73-2-pkudei-tri1.txt'],
  ['1-pkudei-2027-shabbat', { text: 'Shabbat Triennial year 2', cycle: 2 }, 'b73-2-pkudei-tri1.txt'],
  ['1-pkudei-2027-shabbat', { text: 'Shabbat Triennial year 3', cycle: 3 }, 'b135-4-pkudei-2046-triennial-2-cm.txt'],
  ['2-toldot-triennial-2', { text: 'Shabbat Triennial year 3', cycle: 3 }, 'b152-2-toldot-triennial-3-cm.txt'],
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => line(c.row.iso, c.row.label, c.text, c.row.cycle, c.row.loc);
const otherOf = (c: Case, n: Other) => line(n.iso ?? c.row.iso, n.label ?? c.row.label, n.text, n.cycle ?? c.row.cycle, n.loc ?? c.row.loc);
const rangeOn = (day: string, o: number, loc: Locale) => pickerRange(absFromIso(day), o, loc);
const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const rowsIn = (day: string, o: number, loc: Locale) => { const r = rangeOn(day, o, loc); return pickerRows(r.from, r.to, loc, 'all').map((x) => `${x.label} ${x.dates}`); };
const groupsOf = (row: Row, cy: Cycle = row.cycle) => rowOf(row.iso, row.label, cy, row.loc).groups.map((g) => [g.title, ...g.items.map((i) => i.label)]);
const linesOn = (row: Row, cy: Cycle) => rowOf(row.iso, row.label, cy, row.loc).groups[0].items.map((i) => i.label);

describe('b162: phase 2, three readings whole in Common Melody', () => {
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
  it('positive control: the three goldens are three different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('the ranges and rows each pick was made in, on capture day 2026-12-16 (pinned, not the clock): the default range, Diaspora', () => {
    for (const row of ROWS) {
      expect(lab(rangeOn(DAY, row.offset, row.loc)), `${row.label} at ${row.offset} ${row.loc}`).toBe(row.range);
      const rs = rowsIn(DAY, row.offset, row.loc), i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} ${row.iso}`).toEqual(row.around);
    }
    // red: the day before shows another default range; the neighbouring offsets are other ranges
    expect(lab(rangeOn('2026-12-15', 0, 'diaspora'))).toBe('25-Nov.-2025..4-Jan.-2028');
    for (const other of [-1, 1]) expect(lab(rangeOn(DAY, other, 'diaspora')), `offset ${other}`).not.toBe(RANGE0);
    // red: in 2027 (a leap year) Vayakhel and P'kudei are read apart; in 2026 they were read together
    expect(rowsIn(DAY, 0, 'diaspora')).not.toContain("Vayakhel+P'kudei 13-Mar-2027");
    expect(rowsIn(DAY, 0, 'diaspora')).toContain("Vayakhel+P'kudei 14-Mar-2026");
  });
  it('the cycle dropdown: each Triennial item\'s line exists only with its own year; item 1\'s row shows its Annual "Shabbat" only on Annual', () => {
    for (const c of CASES.filter((x) => x.row.cycle !== 0)) {
      expect(linesOn(c.row, c.row.cycle)).toContain(c.text);
      for (const cy of ([0, 1, 2, 3] as const).filter((x) => x !== c.row.cycle)) expect(linesOn(c.row, cy), `${c.k} cycle ${cy}`).not.toContain(c.text);
    }
    expect(linesOn(PKUDEI, 0)).toContain('Shabbat');
    for (const cy of [1, 2, 3] as const) {
      expect(linesOn(PKUDEI, cy), `cycle ${cy}`).not.toContain('Shabbat');
      expect(linesOn(PKUDEI, cy), `cycle ${cy}`).toContain(`Shabbat Triennial year ${cy}`);
    }
  });
  for (const [k, n, g] of GOLDEN_NEIGHBOURS) it(`pinned equal: ${k} neighbour ${JSON.stringify(n)} = ${g}`, () => {
      const c = caseOf(k);
      expect(c.neighbours, k).toContainEqual(n);
      expect(report(play(otherOf(c, n)), golden(g)), `${k} vs ${g}`).toBe('byte-identical');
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
  it('pinned equal: item 3\'s line in two other melodies is the door\'s golden of that melody (b101-2 Avery/Binder, b106a-1 Binder Mod 2)', () => {
    const c = caseOf('3-ki-tavo-triennial-1'), o = optOf(c), g = golden(c.f);
    for (const [st, f] of [['Ashkenazic - Avery/Binder', 'b101-2-kitavo-tri1-avery.txt'], ['Ashkenazic - Binder Mod 2', 'b106a-1-kitavo-tri1-binder2.txt']]) {
      const sty = styleOf(o, st), s = play(o, sty);
      expect(sty.name.trim()).toBe(st);
      expect(report(s, golden(f)), st).toBe('byte-identical');
      expect(s === g, st).toBe(false);
    }
  });
}, 600000);
