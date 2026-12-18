// THE b175 GATE (reference batch 175, reference #53504, 2026-12-17: tt-handoff/shots/b175/README.txt, SHA256SUMS verified (22 files);
// copies in tests/fixtures/golden/b175-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in
// "Ashkenazic - Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is
// Verified in Common Melody too. TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab
// ticked, toolbar Play from the first tab's w1 to the end, one speak call each. All readings, Diaspora, the default range
// 27-Nov.-2025..6-Jan.-2028. CAPTURE DAY 2026-12-17 (pinned, not the clock). Triennial items: the row selected first, then
// the cycle dropdown. Each is opened from the picker row and line *-picker.png shows (rowOptions, Details = our tabs,
// *-top.png = the tab row).
//   1  Eikev 1-Aug-2026 (Triennial year 2) "Shabbat Triennial year 2" (Deu 9:4-10:11, Shvii and Maftir 10:9-11)        115,026 B  marks 0..2964
//   2  Vayishlach 6-Dec-2025 (Triennial year 1) "Shabbat Triennial year 1" (Gen 32:4-33:20, Maftir 33:18-20)          114,509 B  marks 0..2960
//   3  Yom Kippur 21-Sep-2026 "Haftarah: Minchah (Jonah)" (Jon 1:1-4:11 + Mic 7:18-20; the option list scrolled down)  109,662 B  marks 0..2812
// Results: docs/OBSERVED.md "reference batch 175".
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
  const t = auxType(o), aux = t ? chosenStyle(styles, t, style.name)! : null;
  const r = readerChant(db, o, tabParts(o)[0].key, {}, playSpan({ kind: 'play' }, null, [], 0), style, DEFAULT_PREFS, aux);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
const verseEnds = (s: string) => (s.match(/\.\]/g) ?? []).length;

const DAY = '2026-12-17';
const RANGE0 = '27-Nov.-2025..6-Jan.-2028';
/** A picker shot: the location and range offset, the row and its cycle, its lines (`shown`, or `scrolled`: the flattened
 *  list from its first visible line to its end), and the left list's rows (`around`, the row at `at`; book headers left out). */
type Row = { loc: Locale; offset: number; range: string; iso: string; label: string; cycle: Cycle; shown?: string[][]; scrolled?: string[]; around: string[]; at: number };
// b175-1-picker.png and b175-3-picker.png: Va'etchanan to Sukkot 2026 (D'varim's book header left out)
const DEUT26 = ["Va'etchanan 25-Jul-2026", 'Eikev 1-Aug-2026', "R'eh 8-Aug-2026", 'Rosh Chodesh Elul 13-Aug-2026/14-Aug-2026', 'Shoftim 15-Aug-2026',
  'Ki Teitzei 22-Aug-2026', 'Ki Tavo 29-Aug-2026', 'Nitzavim+Vayeilech 5-Sep-2026', 'Rosh Hashanah 12-Sep-2026/13-Sep-2026', 'Fast of Gedalia 14-Sep-2026',
  "Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026', "V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026", 'Sukkot 26-Sep-2026 > 1-Oct-2026'];
const EIKEV: Row = { loc: 'diaspora', offset: 0, range: RANGE0, iso: '2026-08-01', label: 'Eikev', cycle: 2,
  shown: [['Torah readings (Eikev)', 'Shabbat Triennial year 2', "Shabbat afternoon (R'eh)", 'Weekday'], ['Haftarah readings (Eikev)', 'Haftarah']],
  around: DEUT26, at: 1 };
// b175-2-picker.png: Vayeitzei (the range's first row) to B'shalach 2025-26 (B'reisheet's and Sh'mot's book headers left out)
const VAYISHLACH: Row = { loc: 'diaspora', offset: 0, range: RANGE0, iso: '2025-12-06', label: 'Vayishlach', cycle: 1,
  shown: [['Torah readings (Vayishlach)', 'Shabbat Triennial year 1', 'Shabbat afternoon (Vayeishev)', 'Weekday'],
    ['Haftarah readings (Vayishlach)', 'Haftarah: (Obadiah 1:1-1:21)', 'Haftarah: (Hosea 11:7-12:12-some Ashkenazim)']],
  around: ['Vayeitzei 29-Nov-2025', 'Vayishlach 6-Dec-2025', 'Vayeishev 13-Dec-2025', 'Chanukah 15-Dec-2025 > 22-Dec-2025', 'Mikeitz 20-Dec-2025',
    'Vayigash 27-Dec-2025', 'Fast of Tevet 30-Dec-2025', 'Vaychi 3-Jan-2026', "Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026",
    'Rosh Chodesh Shevat 19-Jan-2026', 'Bo 24-Jan-2026', "B'shalach 31-Jan-2026"], at: 1 };
// b175-3-picker.png: Yom Kippur's option list scrolled down to its haftarah lines (Annual, the cycle dropdown's default)
const YK: Row = { loc: 'diaspora', offset: 0, range: RANGE0, iso: '2026-09-21', label: 'Yom Kippur', cycle: 0,
  scrolled: ['Minchah-Standard Melody (Many Congregations)', 'Minchah-Standard Melody - Some Sephardim', 'Minchah-Holiday Melody (Some Congregations)',
    'Minchah-Standard Melody (Alt. Harlow Machzor and Lev Shalem)', 'Minchah-Standard Melody (Alt. Machzor Hadash)',
    'Minchah-Standard Melody (Mishk. Hanefesh)', 'Minchah-Standard Melody (Alt. Mishk. Hanefesh)', 'Minchah (Alt. Gates of Rep. Std Melody)',
    'Minchah (Alt. Gates of Rep. Holiday Melody)', 'Haftarah readings (Yom Kippur)', 'Haftarah: Shacharit', 'Haftarah: Shacharit - Alternate',
    'Haftarah: Minchah (Jonah)'],
  around: DEUT26, at: 11 };
const ROWS = [EIKEV, VAYISHLACH, YK];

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
const EIKEV_R = ['DEU9:4-9:10', 'DEU9:11-9:14', 'DEU9:15-9:21', 'DEU9:22-9:29', 'DEU10:1-10:5', 'DEU10:6-10:8', 'DEU10:9-10:11', 'DEU10:9-10:11'];
const VAYISHLACH_R = ['GEN32:4-32:6', 'GEN32:7-32:9', 'GEN32:10-32:13', 'GEN32:14-32:22', 'GEN32:23-32:30', 'GEN32:31-33:5', 'GEN33:6-33:20', 'GEN33:18-33:20'];
const CASES: Case[] = [
  { k: '1-eikev-triennial-2', f: 'b175-1-eikev-triennial-2-cm.txt', bytes: 115026, last: 2964, ends: 40,
    sha: '4aab074cb9a88fda7921b7146fc627aa4072c739653eb951508e1dcba9371b85', tabs: tabs(EIKEV_R), labels: SEVEN, top: top('Deu', EIKEV_R),
    details: det('Eikev: Shabbat Triennial year 2', EIKEV_R), type: 'Torah', row: EIKEV, text: 'Shabbat Triennial year 2',
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat', cycle: 0 },
      { text: "Shabbat afternoon (R'eh)" },
      { text: 'Shabbat Triennial year 2', iso: '2026-07-25', label: "Va'etchanan" }, { text: 'Shabbat Triennial year 2', iso: '2026-08-08', label: "R'eh" }] },
  { k: '2-vayishlach-triennial-1', f: 'b175-2-vayishlach-triennial-1-cm.txt', bytes: 114509, last: 2960, ends: 53,
    sha: 'a7602af0dcb79f262c71c058a3d63add2a774ddc44f804ff89ebff0c510b583e', tabs: tabs(VAYISHLACH_R), labels: SEVEN, top: top('Gen', VAYISHLACH_R),
    details: det('Vayishlach: Shabbat Triennial year 1', VAYISHLACH_R), type: 'Torah', row: VAYISHLACH, text: 'Shabbat Triennial year 1',
    neighbours: [{ text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat afternoon (Vayeishev)' },
      { text: 'Shabbat Triennial year 1', iso: '2025-11-29', label: 'Vayeitzei' }, { text: 'Shabbat Triennial year 1', iso: '2025-12-13', label: 'Vayeishev' }] },
  { k: '3-yom-kippur-minchah-jonah', f: 'b175-3-yom-kippur-minchah-jonah-cm.txt', bytes: 109662, last: 2812, ends: 51,
    sha: 'bb7282b23fb1ac40300bbbe56600b27c3badfea8088a436766dd59cec696b13e', tabs: ['R1=JON1:1-4:11', 'R2=MIC7:18-7:20'], labels: ['Section 1', 'Section 2'],
    top: ['Jon. 1:1-4:11', 'Mic. 7:18-7:20'],
    details: ['Yom Kippur: Haftarah: Minchah (Jonah)', 'Haftarah', RULE, 'Reading section 1: JON1:1-4:11', 'Reading section 2: MIC7:18-7:20'],
    type: 'Haftarah', row: YK, text: 'Haftarah: Minchah (Jonah)',
    neighbours: [{ text: 'Haftarah: Shacharit' }, { text: 'Haftarah: Shacharit - Alternate' }, { text: 'Minchah-Standard Melody (Many Congregations)' }] },
];
/** neighbour lines (or the same line in another melody) that are reference goldens themselves: ours sings each byte for byte (a
 *  second, independent anchor) */
const GOLDEN_NEIGHBOURS: [string, Other, string][] = [
  ['1-eikev-triennial-2', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b173-2-eikev-triennial-1-cm.txt'],
  ['1-eikev-triennial-2', { text: 'Shabbat Triennial year 3', cycle: 3 }, 'b169-4-eikev-triennial-3-cm.txt'],
  ['1-eikev-triennial-2', { text: "Shabbat afternoon (R'eh)" }, 'b138-1-eikev-afternoon-reh-cm.txt'],
  ['2-vayishlach-triennial-1', { text: 'Shabbat Triennial year 2', cycle: 2 }, 'b174-1-vayishlach-triennial-2-cm.txt'],
  ['2-vayishlach-triennial-1', { text: 'Shabbat Triennial year 3', cycle: 3 }, 'b173-3-vayishlach-triennial-3-cm.txt'],
  ['3-yom-kippur-minchah-jonah', { text: 'Haftarah: Shacharit' }, 'b138-3-yom-kippur-haftarah-shacharit-cm.txt'],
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

describe('b175: phase 2, three readings whole in Common Melody (two Triennial, one haftarah)', () => {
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
  it('the ranges and rows each pick was made in, on capture day 2026-12-17 (pinned, not the clock)', () => {
    for (const row of ROWS) {
      expect(lab(rangeOn(DAY, row.offset, row.loc)), `${row.label} at ${row.offset} ${row.loc}`).toBe(row.range);
      const rs = rowsIn(DAY, row.offset, row.loc), i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} ${row.iso}`).toEqual(row.around);
    }
    // red: the neighbouring offsets are other ranges; the day before shows another default range
    for (const other of [-1, 1]) expect(lab(rangeOn(DAY, other, 'diaspora')), `offset ${other}`).not.toBe(RANGE0);
    expect(lab(rangeOn('2026-12-16', 0, 'diaspora'))).toBe('26-Nov.-2025..5-Jan.-2028');
  });
  it('the cycle dropdown: each Triennial item\'s line exists only with its own year', () => {
    for (const c of CASES.filter((x) => x.row.cycle !== 0)) {
      expect(linesOn(c.row, c.row.cycle)).toContain(c.text);
      for (const cy of ([0, 1, 2, 3] as const).filter((x) => x !== c.row.cycle)) expect(linesOn(c.row, cy), `${c.k} cycle ${cy}`).not.toContain(c.text);
    }
  });
  it('pinned equal: neighbour lines that are door goldens (b173-2, b169-4, b138-1, b174-1, b173-3, b138-3) are sung byte for byte', () => {
    for (const [k, n, g] of GOLDEN_NEIGHBOURS) {
      const c = caseOf(k);
      expect(c.neighbours, k).toContainEqual(n);
      expect(report(play(otherOf(c, n)), golden(g)), `${k} vs ${g}`).toBe('byte-identical');
    }
  });
  it('pinned equal: item 3 in Binder is the door\'s b113-2 (the same line, Binder), byte for byte; and not this golden', () => {
    const o = optOf(caseOf('3-yom-kippur-minchah-jonah')), s = styleOf(o, BINDER);
    expect(s.name.trim()).toBe(BINDER);
    const call = play(o, s);
    expect(report(call, golden('b113-2-yk-haf-jonah.txt'))).toBe('byte-identical');
    expect(call === golden('b175-3-yom-kippur-minchah-jonah-cm.txt')).toBe(false);
  });
  it('red: a golden against another melody or a neighbour line (another cycle year or Annual, the row before or after, the afternoon line of the row; Yom Kippur\'s other haftarah lines and a Minchah Torah line) is not byte-identical', () => {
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
