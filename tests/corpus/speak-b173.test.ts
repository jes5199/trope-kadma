// THE b173 GATE (reference batch 173, reference #53487, 2026-12-17: tt-handoff/shots/b173/README.txt, SHA256SUMS verified (24 files);
// copies in tests/fixtures/golden/b173-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in
// "Ashkenazic - Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is
// Verified in Common Melody too. TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab
// ticked, toolbar Play from the first tab's w1 to the end, one speak call each. All readings, Diaspora. CAPTURE DAY 2026-12-17
// (pinned, not the clock). Item 1: "+ year" once from a fresh picker, 19-Dec.-2026..27-Jan.-2029 (range1.png AE 0 against
// range-ref-plus1y.png, itself AE 0 against b159's +1y crop); items 2-3 in the default range 27-Nov.-2025..6-Jan.-2028.
// Triennial items: the row selected first, then the cycle dropdown. Each is opened from the picker row and line
// *-picker.png shows (rowOptions, Details = our tabs, *-top.png = the tab row).
//   1  Balak 8-Jul-2028 (Annual, +1 year) "Shabbat" (Num 22:2-25:9, Maftir 25:7-9)                              230,024 B  marks 0..5891
//   2  Eikev 1-Aug-2026 (Triennial year 1) "Shabbat Triennial year 1" (Deu 7:12-9:3, Maftir 9:1-3)              107,617 B  marks 0..2779
//   3  Vayishlach 6-Dec-2025 (Triennial year 3) "Shabbat Triennial year 3" (Gen 35:16-36:43, Shvii and Maftir 36:40-43)
//                                                                                                             104,545 B  marks 0..2695
// Results: docs/OBSERVED.md "reference batch 173".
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

const DAY = '2026-12-17';
const RANGE0 = '27-Nov.-2025..6-Jan.-2028', RANGE_P1 = '19-Dec.-2026..27-Jan.-2029';
/** A picker shot: the range offset, the row and its cycle, its lines, and the left list's rows (`around`, the row at `at`;
 *  book headers left out). */
type Row = { offset: number; range: string; iso: string; label: string; cycle: Cycle; shown: string[][]; around: string[]; at: number };
// b173-1-picker.png: +1 year, Korach to R'eh 2028 (D'varim's book header left out), Annual
const BALAK: Row = { offset: 1, range: RANGE_P1, iso: '2028-07-08', label: 'Balak', cycle: 0,
  shown: [['Torah readings (Balak)', 'Shabbat', 'Shabbat afternoon (Pinchas)', 'Weekday'], ['Haftarah readings (Balak)', 'Haftarah']],
  around: ['Korach 24-Jun-2028', 'Rosh Chodesh Tammuz 24-Jun-2028/25-Jun-2028', 'Chukkat 1-Jul-2028', 'Balak 8-Jul-2028', 'Fast of Tammuz 11-Jul-2028',
    'Pinchas 15-Jul-2028', 'Mattot+Masei 22-Jul-2028', 'Rosh Chodesh Av 24-Jul-2028', "D'varim 29-Jul-2028", "Tisha B'Av 1-Aug-2028",
    "Va'etchanan 5-Aug-2028", 'Eikev 12-Aug-2028', "R'eh 19-Aug-2028"], at: 3 };
// b173-2-picker.png: Va'etchanan to Sukkot 2026
const EIKEV: Row = { offset: 0, range: RANGE0, iso: '2026-08-01', label: 'Eikev', cycle: 1,
  shown: [['Torah readings (Eikev)', 'Shabbat Triennial year 1', "Shabbat afternoon (R'eh)", 'Weekday'], ['Haftarah readings (Eikev)', 'Haftarah']],
  around: ["Va'etchanan 25-Jul-2026", 'Eikev 1-Aug-2026', "R'eh 8-Aug-2026", 'Rosh Chodesh Elul 13-Aug-2026/14-Aug-2026', 'Shoftim 15-Aug-2026',
    'Ki Teitzei 22-Aug-2026', 'Ki Tavo 29-Aug-2026', 'Nitzavim+Vayeilech 5-Sep-2026', 'Rosh Hashanah 12-Sep-2026/13-Sep-2026', 'Fast of Gedalia 14-Sep-2026',
    "Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026', "V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026", 'Sukkot 26-Sep-2026 > 1-Oct-2026'], at: 1 };
// b173-3-picker.png: Vayeitzei 2025 to B'shalach 2026 (Sh'mot's book header left out; the rows b170-3-picker.png showed)
const VAYISHLACH: Row = { offset: 0, range: RANGE0, iso: '2025-12-06', label: 'Vayishlach', cycle: 3,
  shown: [['Torah readings (Vayishlach)', 'Shabbat Triennial year 3', 'Shabbat afternoon (Vayeishev)', 'Weekday'],
    ['Haftarah readings (Vayishlach)', 'Haftarah: (Obadiah 1:1-1:21)', 'Haftarah: (Hosea 11:7-12:12-some Ashkenazim)']],
  around: ['Vayeitzei 29-Nov-2025', 'Vayishlach 6-Dec-2025', 'Vayeishev 13-Dec-2025', 'Chanukah 15-Dec-2025 > 22-Dec-2025', 'Mikeitz 20-Dec-2025',
    'Vayigash 27-Dec-2025', 'Fast of Tevet 30-Dec-2025', 'Vaychi 3-Jan-2026', "Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026", 'Rosh Chodesh Shevat 19-Jan-2026',
    'Bo 24-Jan-2026', "B'shalach 31-Jan-2026"], at: 1 };
const ROWS = [BALAK, EIKEV, VAYISHLACH];

/** A line to sing instead: of the same row on another cycle, or of another row (in another location). */
type Other = { text: string; cycle?: Cycle; iso?: string; label?: string; loc?: Locale };
type Case = { k: string; f: string; bytes: number; last: number; ends: number; sha: string; tabs: string[]; top: string[];
  details: string[]; row: Row; text: string;
  /** neighbour lines that sing another string (red) */
  neighbours: Other[] };
const SEVEN = ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir'];
const RULE = '---------------------';
const det = (head: string, ranges: string[], names = ['Kohen', 'Levi', 'Shlishi', 'Revii', 'Chamishi', 'Shishi', 'Shvii', 'Maftir']) =>
  [head, 'Torah', RULE, ...ranges.map((r, i) => `${names[i]}: ${r}`)];
const tabs = (rs: string[], keys = ['KOHEN', 'LEVI', 'SHLISHI', 'REVII', 'CHAMISHI', 'SHISHI', 'SHVII', 'MAFTIR']) => rs.map((r, i) => `${keys[i]}=${r}`);
const top = (book: string, rs: string[]) => rs.map((r) => { const [a, b] = r.replace(/^[A-Z0-9]{3}/, '').split('-'); return `${book}. ${a}-${b}`; });
const BALAK_R = ['NUM22:2-22:12', 'NUM22:13-22:20', 'NUM22:21-22:38', 'NUM22:39-23:12', 'NUM23:13-23:26', 'NUM23:27-24:13', 'NUM24:14-25:9', 'NUM25:7-25:9'];
const EIKEV_R = ['DEU7:12-7:16', 'DEU7:17-7:21', 'DEU7:22-7:26', 'DEU8:1-8:3', 'DEU8:4-8:10', 'DEU8:11-8:18', 'DEU8:19-9:3', 'DEU9:1-9:3'];
const VAYISHLACH_R = ['GEN35:16-35:26', 'GEN35:27-35:29', 'GEN36:1-36:8', 'GEN36:9-36:19', 'GEN36:20-36:30', 'GEN36:31-36:39', 'GEN36:40-36:43', 'GEN36:40-36:43'];
const CASES: Case[] = [
  { k: '1-balak-shabbat', f: 'b173-1-balak-shabbat-cm.txt', bytes: 230024, last: 5891, ends: 107,
    sha: '29843892f40a9e51bdc188f57fb4a4fd3f9a2e3af4ffbb155b49219dbba97c81', tabs: tabs(BALAK_R), top: top('Num', BALAK_R),
    details: det('Balak: Shabbat', BALAK_R), row: BALAK, text: 'Shabbat',
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat Triennial year 3', cycle: 3 },
      { text: 'Shabbat', iso: '2028-07-01', label: 'Chukkat' }, { text: 'Shabbat', iso: '2028-07-15', label: 'Pinchas' }] },
  { k: '2-eikev-triennial-1', f: 'b173-2-eikev-triennial-1-cm.txt', bytes: 107617, last: 2779, ends: 41,
    sha: 'ead8f7ab81b91bd98db59c801fe31867e1dfee77f1b2943ac2c2dd86cfe28de7', tabs: tabs(EIKEV_R), top: top('Deu', EIKEV_R),
    details: det('Eikev: Shabbat Triennial year 1', EIKEV_R), row: EIKEV, text: 'Shabbat Triennial year 1',
    neighbours: [{ text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 1', iso: '2026-07-25', label: "Va'etchanan" }, { text: 'Shabbat Triennial year 1', iso: '2026-08-08', label: "R'eh" }] },
  { k: '3-vayishlach-triennial-3', f: 'b173-3-vayishlach-triennial-3-cm.txt', bytes: 104545, last: 2695, ends: 61,
    sha: '0596539f30680aa9097717da4f7e89ee0a1edcb6b76734207f3ee7316d7a7a84', tabs: tabs(VAYISHLACH_R), top: top('Gen', VAYISHLACH_R),
    details: det('Vayishlach: Shabbat Triennial year 3', VAYISHLACH_R), row: VAYISHLACH, text: 'Shabbat Triennial year 3',
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 3', iso: '2025-11-29', label: 'Vayeitzei' }, { text: 'Shabbat Triennial year 3', iso: '2025-12-13', label: 'Vayeishev' }] },
];
/** neighbour lines that are reference goldens themselves: ours sings each byte for byte (a second, independent anchor) */
const GOLDEN_NEIGHBOURS: [string, Other, string, string?][] = [
  ['1-balak-shabbat', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b129-6-balak-triennial-year1-cm.txt'],
  ['1-balak-shabbat', { text: 'Shabbat', iso: '2028-07-01', label: 'Chukkat' }, 'b147-2-chukkat-2028-shabbat-cm.txt'],
  ['1-balak-shabbat', { text: 'Shabbat', iso: '2028-07-15', label: 'Pinchas' }, 'b116-1-pinchas-shabbat.txt', IDELSOHN],
  ['2-eikev-triennial-1', { text: 'Shabbat Triennial year 3', cycle: 3 }, 'b169-4-eikev-triennial-3-cm.txt'],
  ['2-eikev-triennial-1', { text: 'Shabbat', cycle: 0 }, 'b109-2-eikev-shabbat.txt', IDELSOHN],
  ['2-eikev-triennial-1', { text: 'Shabbat Triennial year 1', iso: '2026-08-08', label: "R'eh" }, 'b172-1-reh-triennial-1-cm.txt'],
  ['3-vayishlach-triennial-3', { text: 'Shabbat', cycle: 0 }, 'b110-2-vayishlach-shabbat.txt', IDELSOHN],
  ['3-vayishlach-triennial-3', { text: 'Shabbat Triennial year 3', iso: '2025-11-29', label: 'Vayeitzei' }, 'b166-1-vayeitzei-triennial-3-cm.txt'],
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => line(c.row.iso, c.row.label, c.text, c.row.cycle);
const otherOf = (c: Case, n: Other) => line(n.iso ?? c.row.iso, n.label ?? c.row.label, n.text, n.cycle ?? c.row.cycle, n.loc ?? 'diaspora');
const rangeOn = (day: string, o: number) => pickerRange(absFromIso(day), o, 'diaspora');
const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const rowsIn = (day: string, o: number) => { const r = rangeOn(day, o); return pickerRows(r.from, r.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`); };
const groupsOf = (row: Row, cy: Cycle = row.cycle) => rowOf(row.iso, row.label, cy).groups.map((g) => [g.title, ...g.items.map((i) => i.label)]);
const linesOn = (row: Row, cy: Cycle) => rowOf(row.iso, row.label, cy).groups[0].items.map((i) => i.label);

describe('b173: phase 2, three readings whole in Common Melody', () => {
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
      expect(tabParts(o).map((t) => t.label)).toEqual(SEVEN);
      expect(tabParts(o).map((t) => tabLabel(t.range))).toEqual(c.top);
      const { reading, it: item } = itemOf(c.row.iso, c.row.label, c.text, c.row.cycle);
      expect(detailsText(reading, item).split('\n')).toEqual(c.details);
      expect(styleOf(o).name.trim()).toBe(CM);
      expect(typeLabel(styleType(o.type)), c.k).toBe('Torah');
      // What you hear (b173-*-style.png): one melody box
      expect(melodyRowTypes(o), c.k).toEqual({ melody: 'Torah', aux: null });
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
  it('the ranges and rows each pick was made in, on capture day 2026-12-17 (pinned, not the clock)', () => {
    for (const row of ROWS) {
      expect(lab(rangeOn(DAY, row.offset)), `${row.label} at ${row.offset}`).toBe(row.range);
      const rs = rowsIn(DAY, row.offset), i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} ${row.iso}`).toEqual(row.around);
    }
    // red: the neighbouring offsets are other ranges (range1.png, after 1 press, equals range-ref-plus1y.png from a fresh
    // picker; AE 456 against the -2y crop); the day before shows another default range
    for (const other of [-1, 1]) expect(lab(rangeOn(DAY, other)), `offset ${other}`).not.toBe(RANGE0);
    for (const other of [0, 2, -2]) expect(lab(rangeOn(DAY, other)), `offset ${other}`).not.toBe(RANGE_P1);
    expect(lab(rangeOn('2026-12-16', 0))).toBe('26-Nov.-2025..5-Jan.-2028');
    // red: item 1's row is outside the default range (the year step was needed)
    expect(rowsIn(DAY, 0)).not.toContain(BALAK.around[BALAK.at]);
  });
  it('the cycle dropdown: each item\'s line exists only with its own cycle (Annual for item 1, Triennial year 1 and 3 for items 2-3)', () => {
    for (const c of CASES) {
      expect(linesOn(c.row, c.row.cycle)).toContain(c.text);
      for (const cy of ([0, 1, 2, 3] as const).filter((x) => x !== c.row.cycle)) expect(linesOn(c.row, cy), `${c.k} cycle ${cy}`).not.toContain(c.text);
    }
  });
  it(`pinned equal: neighbour lines that are door goldens (${GOLDEN_NEIGHBOURS.map((x) => x[2].split('-').slice(0, 2).join('-')).join(', ')}) are sung byte for byte`, () => {
    for (const [k, n, g, st] of GOLDEN_NEIGHBOURS) {
      const c = caseOf(k), o = otherOf(c, n);
      expect(c.neighbours, k).toContainEqual(n);
      expect(report(play(o, st ? styleOf(o, st) : styleOf(o)), golden(g)), `${k} vs ${g}`).toBe('byte-identical');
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
