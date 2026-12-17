// THE b158 GATE (reference batch 158, reference #53313, 2026-12-15/16: tt-handoff/shots/b158/README.txt, SHA256SUMS verified (29 files);
// copies in tests/fixtures/golden/b158-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in
// "Ashkenazic - Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is
// Verified in Common Melody too. TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab
// ticked, toolbar Play from the first tab's w1 to the end, one speak call each. All readings, Diaspora. Triennial items: the
// row selected first, then the cycle dropdown. All four are opened from the picker row and line *-picker.png shows (rowOptions,
// Details = our tabs, *-top.png = the tab row).
// CAPTURE DAY (pinned, not the clock): the reference's run crossed midnight into 2026-12-16, but every picker shot shows the default
// range 25-Nov.-2025..4-Jan.-2028, the default range of 2026-12-15 (2026-12-16's is a day later at both ends): each shot is
// pinned against the range it shows, on the day that range implies, 2026-12-15.
//   1  Sh'lach 13-Jun-2026 (Triennial year 1) "Shabbat Triennial year 1" (Num 13:1-14:7, Maftir 14:5-7)       79,846 B  marks 0..2055
//   2  Mattot+Masei 11-Jul-2026 (Triennial year 3) "Shabbat Triennial year 3" (Num 33:50-36:13, Maftir 36:10-13)
//                                                                                                            187,266 B  marks 0..4809
//   3  D'varim 18-Jul-2026 (Triennial year 3) "Shabbat Triennial year 3" (Deu 2:31-3:22, Maftir 3:20-22)       82,854 B  marks 0..2148
//   4  T'tzaveh 20-Feb-2027 (Triennial year 1) "Shabbat Triennial year 1" (Exo 27:20-28:30, Maftir 28:28-30)   84,860 B  marks 0..2201
// Results: docs/OBSERVED.md "reference batch 158".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption, type SedrotReading } from '../../src/core/catalog/sedrot';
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
function rowOf(iso: string, label: string, cycle: Cycle = 0, loc: Locale = 'diaspora', cat: SedrotReading[] = sedrot) {
  const c = absFromIso(iso);
  const row = pickerRows(c - 1200, c + 400, loc, 'all').find((x) => x.label === label && x.abs === c);
  if (!row) throw new Error(`no ${label} row on ${iso} (${loc})`);
  const reading = cat.find((r) => r.name === row.reading)!;
  return { reading, groups: rowOptions(row, reading, loc, { cycle, annualMaftir: false }).groups };
}
function itemOf(iso: string, label: string, text: string, cycle: Cycle = 0, loc: Locale = 'diaspora', cat: SedrotReading[] = sedrot) {
  const r = rowOf(iso, label, cycle, loc, cat), it = r.groups.flatMap((g) => g.items).find((i) => i.label === text);
  if (!it) throw new Error(`no line ${text}`);
  return { reading: r.reading, it };
}
function line(iso: string, label: string, text: string, cycle: Cycle = 0, loc: Locale = 'diaspora', cat: SedrotReading[] = sedrot): SedrotOption {
  const { reading, it } = itemOf(iso, label, text, cycle, loc, cat);
  const s = resolveSelection(cat, openTarget(reading, it)!);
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

const DAY = '2026-12-15', DAY_AFTER = '2026-12-16';
const RANGE0 = '25-Nov.-2025..4-Jan.-2028';
/** A picker shot: the location and range offset, the row and its cycle, its lines as shown, and the left list's rows (`around`,
 *  the row at `at`; book headers left out). */
type Row = { loc: Locale; offset: number; range: string; iso: string; label: string; cycle: Cycle; shown: string[][]; around: string[]; at: number };
// b158-1-picker.png: B'har+B'chukotai to Mattot+Masei 2026 (the B'midbar/Numbers header left out)
const NUM26 = ["B'har+B'chukotai 9-May-2026", "B'midbar 16-May-2026", 'Rosh Chodesh Sivan 17-May-2026', 'Shavuot 22-May-2026/23-May-2026', 'Nasso 30-May-2026',
  "B'ha'alotcha 6-Jun-2026", "Sh'lach 13-Jun-2026", 'Rosh Chodesh Tammuz 15-Jun-2026/16-Jun-2026', 'Korach 20-Jun-2026', 'Chukkat+Balak 27-Jun-2026',
  'Fast of Tammuz 2-Jul-2026', 'Pinchas 4-Jul-2026', 'Mattot+Masei 11-Jul-2026'];
const SHLACH: Row = { loc: 'diaspora', offset: 0, range: RANGE0, iso: '2026-06-13', label: "Sh'lach", cycle: 1,
  shown: [["Torah readings (Sh'lach)", 'Shabbat Triennial year 1', 'Shabbat afternoon (Korach)', 'Weekday'], ["Haftarah readings (Sh'lach)", 'Haftarah']],
  around: NUM26, at: 6 };
// b158-2-picker.png: B'ha'alotcha to Eikev 2026 (the D'varim/Deuteronomy header left out)
const MATTOT: Row = { loc: 'diaspora', offset: 0, range: RANGE0, iso: '2026-07-11', label: 'Mattot+Masei', cycle: 3,
  shown: [['Torah readings (Mattot+Masei)', 'Shabbat Triennial year 3', "Shabbat afternoon (D'varim)", 'Weekday'],
    ['Haftarah readings (Mattot+Masei)', 'Haftarah: Most Ashkenazim', 'Haftarah: Sephardim']],
  around: [...NUM26.slice(5), 'Rosh Chodesh Av 15-Jul-2026', "D'varim 18-Jul-2026", "Tisha B'Av 23-Jul-2026", "Va'etchanan 25-Jul-2026", 'Eikev 1-Aug-2026'], at: 7 };
// b158-3-picker.png: D'varim to Ha'azinu 2026 (D'varim the first row under its book header, as b153-5-picker.png showed it)
const DVARIM: Row = { loc: 'diaspora', offset: 0, range: RANGE0, iso: '2026-07-18', label: "D'varim", cycle: 3,
  shown: [["Torah readings (D'varim)", 'Shabbat Triennial year 3', "Shabbat afternoon (Va'etchanan)", 'Weekday'],
    ["Haftarah readings (D'varim)", 'Haftarah - Eichah Melody', 'Haftarah - Standard melody']],
  around: ["D'varim 18-Jul-2026", "Tisha B'Av 23-Jul-2026", "Va'etchanan 25-Jul-2026", 'Eikev 1-Aug-2026', "R'eh 8-Aug-2026", 'Rosh Chodesh Elul 13-Aug-2026/14-Aug-2026',
    'Shoftim 15-Aug-2026', 'Ki Teitzei 22-Aug-2026', 'Ki Tavo 29-Aug-2026', 'Nitzavim+Vayeilech 5-Sep-2026', 'Rosh Hashanah 12-Sep-2026/13-Sep-2026',
    'Fast of Gedalia 14-Sep-2026', "Ha'azinu 19-Sep-2026"], at: 0 };
// b158-4-picker.png: B'shalach 2027 to Purim 2027 (the Vayikra/Leviticus header left out)
const TTZAVEH: Row = { loc: 'diaspora', offset: 0, range: RANGE0, iso: '2027-02-20', label: "T'tzaveh", cycle: 1,
  shown: [["Torah readings (T'tzaveh)", 'Shabbat Triennial year 1', 'Shabbat afternoon (Ki Tissa)', 'Weekday'], ["Haftarah readings (T'tzaveh)", 'Haftarah']],
  around: ["B'shalach 23-Jan-2027", 'Yitro 30-Jan-2027', 'Mishpatim 6-Feb-2027', 'Rosh Chodesh Adar I 7-Feb-2027/8-Feb-2027', "T'rumah 13-Feb-2027",
    "T'tzaveh 20-Feb-2027", 'Ki Tissa 27-Feb-2027', 'Vayakhel 6-Mar-2027', 'Rosh Chodesh Adar II 9-Mar-2027/10-Mar-2027', "P'kudei 13-Mar-2027",
    'Vayikra 20-Mar-2027', 'Fast of Esther 22-Mar-2027', 'Purim 23-Mar-2027'], at: 5 };
const ROWS = [SHLACH, MATTOT, DVARIM, TTZAVEH];

/** A line to sing instead: of the same row on another cycle, or of another row. */
type Other = { text: string; cycle?: Cycle; iso?: string; label?: string };
type Case = { k: string; f: string; bytes: number; last: number; ends: number; sha: string; tabs: string[]; top: string[];
  row: Row; text: string; details: string[]; neighbours: Other[] };
const SEVEN = ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir'];
const RULE = '---------------------';
const det = (head: string, ranges: string[], names = ['Kohen', 'Levi', 'Shlishi', 'Revii', 'Chamishi', 'Shishi', 'Shvii', 'Maftir']) =>
  [head, 'Torah', RULE, ...ranges.map((r, i) => `${names[i]}: ${r}`)];
const tabs = (rs: string[], keys = ['KOHEN', 'LEVI', 'SHLISHI', 'REVII', 'CHAMISHI', 'SHISHI', 'SHVII', 'MAFTIR']) => rs.map((r, i) => `${keys[i]}=${r}`);
const top = (book: string, rs: string[]) => rs.map((r) => { const [a, b] = r.replace(/^[A-Z]+/, '').split('-'); return `${book}. ${a}-${b}`; });
const SHLACH_R = ['NUM13:1-13:3', 'NUM13:4-13:16', 'NUM13:17-13:20', 'NUM13:21-13:24', 'NUM13:25-13:30', 'NUM13:31-13:33', 'NUM14:1-14:7', 'NUM14:5-14:7'];
const MATTOT_R = ['NUM33:50-34:15', 'NUM34:16-34:29', 'NUM35:1-35:8', 'NUM35:9-35:15', 'NUM35:16-35:29', 'NUM35:30-35:34', 'NUM36:1-36:13', 'NUM36:10-36:13'];
const DVARIM_R = ['DEU2:31-2:34', 'DEU2:35-2:37', 'DEU3:1-3:3', 'DEU3:4-3:7', 'DEU3:8-3:11', 'DEU3:12-3:14', 'DEU3:15-3:22', 'DEU3:20-3:22'];
const TTZAVEH_R = ['EXO27:20-28:5', 'EXO28:6-28:9', 'EXO28:10-28:12', 'EXO28:13-28:17', 'EXO28:18-28:21', 'EXO28:22-28:25', 'EXO28:26-28:30', 'EXO28:28-28:30'];
const CASES: Case[] = [
  { k: '1-shlach-triennial-1', f: 'b158-1-shlach-triennial-1-cm.txt', bytes: 79846, last: 2055, ends: 43,
    sha: '5c21095524f494da6cfd0f07d452469176366f46d6fbeab2db191d787e40b2ea', tabs: tabs(SHLACH_R), top: top('Num', SHLACH_R),
    details: det("Sh'lach: Shabbat Triennial year 1", SHLACH_R), row: SHLACH, text: 'Shabbat Triennial year 1',
    neighbours: [{ text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 1', iso: '2026-06-06', label: "B'ha'alotcha" }, { text: 'Shabbat Triennial year 1', iso: '2026-06-20', label: 'Korach' }] },
  { k: '2-mattot-masei-triennial-3', f: 'b158-2-mattot-masei-triennial-3-cm.txt', bytes: 187266, last: 4809, ends: 87,
    sha: '1604f205c4400455718eb27ee5a0f9237f7d5cbd8392bd0865f577bf8aa48060', tabs: tabs(MATTOT_R), top: top('Num', MATTOT_R),
    details: det('Mattot+Masei: Shabbat Triennial year 3', MATTOT_R), row: MATTOT, text: 'Shabbat Triennial year 3',
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 3', iso: '2026-07-04', label: 'Pinchas' }, { text: 'Shabbat Triennial year 3', iso: '2026-07-18', label: "D'varim" }] },
  { k: '3-dvarim-triennial-3', f: 'b158-3-dvarim-triennial-3-cm.txt', bytes: 82854, last: 2148, ends: 32,
    sha: 'cab7a5565ede080245d63f515be6758576abbb47a976f49516a39387a76c351e', tabs: tabs(DVARIM_R), top: top('Deu', DVARIM_R),
    details: det("D'varim: Shabbat Triennial year 3", DVARIM_R), row: DVARIM, text: 'Shabbat Triennial year 3',
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 3', iso: '2026-07-11', label: 'Mattot+Masei' }, { text: 'Shabbat Triennial year 3', iso: '2026-07-25', label: "Va'etchanan" }] },
  { k: '4-ttzaveh-triennial-1', f: 'b158-4-ttzaveh-triennial-1-cm.txt', bytes: 84860, last: 2201, ends: 35,
    sha: '66e65c8841380ac9311fec14104c95322d8ae01d6cacdcbd7a49f6f50d900757', tabs: tabs(TTZAVEH_R), top: top('Exo', TTZAVEH_R),
    details: det("T'tzaveh: Shabbat Triennial year 1", TTZAVEH_R), row: TTZAVEH, text: 'Shabbat Triennial year 1',
    neighbours: [{ text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 1', iso: '2027-02-13', label: "T'rumah" }, { text: 'Shabbat Triennial year 1', iso: '2027-02-27', label: 'Ki Tissa' }] },
];
/** neighbour lines that are reference goldens themselves: ours sings each byte for byte (a second, independent anchor) */
const GOLDEN_NEIGHBOURS: [string, Other, string][] = [
  ['1-shlach-triennial-1', { text: 'Shabbat Triennial year 3', cycle: 3 }, 'b157-3-shlach-triennial-3-cm.txt'],
  ['3-dvarim-triennial-3', { text: 'Shabbat Triennial year 2', cycle: 2 }, 'b153-5-dvarim-triennial-2-cm.txt'],
  ['4-ttzaveh-triennial-1', { text: 'Shabbat Triennial year 2', cycle: 2 }, 'b151-4-ttzaveh-triennial-2-cm.txt'],
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => line(c.row.iso, c.row.label, c.text, c.row.cycle, c.row.loc);
const otherOf = (c: Case, n: Other) => line(n.iso ?? c.row.iso, n.label ?? c.row.label, n.text, n.cycle ?? c.row.cycle, c.row.loc);
const rangeOn = (day: string, o: number, loc: Locale) => pickerRange(absFromIso(day), o, loc);
const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const rowsIn = (day: string, o: number, loc: Locale) => { const r = rangeOn(day, o, loc); return pickerRows(r.from, r.to, loc, 'all').map((x) => `${x.label} ${x.dates}`); };
const groupsOf = (row: Row, cy: Cycle = row.cycle) => rowOf(row.iso, row.label, cy, row.loc).groups.map((g) => [g.title, ...g.items.map((i) => i.label)]);
const linesOn = (row: Row, cy: Cycle) => rowOf(row.iso, row.label, cy, row.loc).groups[0].items.map((i) => i.label);

describe('b158: phase 2, four Triennial readings whole in Common Melody', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last})`, () => {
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
      const { reading, it: item } = itemOf(c.row.iso, c.row.label, c.text, c.row.cycle, c.row.loc);
      expect(detailsText(reading, item).split('\n')).toEqual(c.details);
      expect(styleOf(o).name.trim()).toBe(CM);
      expect(typeLabel(styleType(o.type)), c.k).toBe('Torah');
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
  it('the ranges and rows each pick was made in, on the capture day the shots\' range implies, 2026-12-15 (pinned, not the clock)', () => {
    for (const row of ROWS) {
      expect(lab(rangeOn(DAY, row.offset, row.loc)), `${row.label} at ${row.offset} ${row.loc}`).toBe(row.range);
      const rs = rowsIn(DAY, row.offset, row.loc), i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} ${row.iso}`).toEqual(row.around);
    }
    // the run crossed midnight, but no shot shows 2026-12-16's default range: it is a day later at both ends (red for every shot)
    const d15 = rangeOn(DAY, 0, 'diaspora'), d16 = rangeOn(DAY_AFTER, 0, 'diaspora');
    expect([d16.from - d15.from, d16.to - d15.to]).toEqual([1, 1]);
    expect(lab(d16)).toBe('26-Nov.-2025..5-Jan.-2028');
    for (const row of ROWS) expect(lab(d16), row.label).not.toBe(row.range);
    // red: the neighbouring offsets are other ranges; the day before shows another default range
    for (const other of [-1, 1]) expect(lab(rangeOn(DAY, other, 'diaspora')), `offset ${other}`).not.toBe(RANGE0);
    expect(lab(rangeOn('2026-12-14', 0, 'diaspora'))).toBe('24-Nov.-2025..3-Jan.-2028');
  });
  it('the cycle dropdown: each item\'s Triennial line exists only with its own year', () => {
    for (const c of CASES) {
      expect(linesOn(c.row, c.row.cycle)).toContain(c.text);
      for (const cy of ([0, 1, 2, 3] as const).filter((x) => x !== c.row.cycle)) expect(linesOn(c.row, cy), `${c.k} cycle ${cy}`).not.toContain(c.text);
    }
  });
  it('pinned equal: neighbour lines that are door goldens (b157-3 Sh\'lach year 3, b153-5 D\'varim year 2, b151-4 T\'tzaveh 2027 year 2) are sung byte for byte', () => {
    for (const [k, n, g] of GOLDEN_NEIGHBOURS) {
      const c = caseOf(k);
      expect(c.neighbours, k).toContainEqual(n);
      expect(report(play(otherOf(c, n)), golden(g)), `${k} vs ${g}`).toBe('byte-identical');
    }
  });
  it('red: a golden against another melody or a neighbour line (another cycle year or Annual, the same year on the row before or after) is not byte-identical', () => {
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
}, 600000);
