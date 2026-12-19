// THE b180 GATE (reference batch 180, reference #53529, 2026-12-18: tt-handoff/shots/b180/README.txt, SHA256SUMS verified (32 files);
// copies in tests/fixtures/golden/b180-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in
// "Ashkenazic - Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is
// Verified in Common Melody too. TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab
// ticked, toolbar Play from the first tab's w1 to the end, one speak call each. All readings, Diaspora, the default range
// 28-Nov.-2025..7-Jan.-2028 (b180-range0.png, AE 0 against range-ref-default-18dec.png). CAPTURE DAY 2026-12-18 (pinned,
// not the clock). Triennial items: the row selected first, then the cycle dropdown. Each is opened from the picker row
// and line *-picker.png shows (rowOptions, Details = our tabs, *-top.png = the tab row).
//   1  B'ha'alotcha 6-Jun-2026 (Triennial year 3) "Shabbat Triennial year 3" (Num 10:35-12:16, Shvii and Maftir both 12:14-16)  131,860 B  marks 0..3409
//   2  Vayeitzei 29-Nov-2025 (Triennial year 1) "Shabbat Triennial year 1" (Gen 28:10-30:13, Maftir 30:9-13)                    130,592 B  marks 0..3371
//   3  Vayeira 31-Oct-2026 (Triennial year 2) "Shabbat Triennial year 2" (Gen 19:1-20:18, Shvii and Maftir both 20:15-18)        138,268 B  marks 0..3555
// Item 1 DIFFERED from our call (0..3408, 131,813 B): mark 0 of the original is the inverted nun before Num 10:35,
// `[<0,138>'<326,138>N <0,138> ]`, then WA/Y:HI91Y at mark 1 and everything after one mark on. The reference recaptured it
// from a fresh launch (b180r-1): byte-identical. Now R-INVNUN-LEAD (core/melody/units.ts joinInvertedNun). Results:
// docs/OBSERVED.md "reference batch 180".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType, typeLabel } from '../../src/core/melody/styles';
import { auxType, melodyRowTypes } from '../../src/core/melody/auxMelody';
import { INVNUN_LEAD, joinInvertedNun } from '../../src/core/melody/units';
import { tokenizeVerse } from '../../src/core/notation/tokenize';
import { absFromIso } from '../../src/core/calendar/hebrew';
import { detailsText, pickerRows, pickerRange, rangeLabel, rowOptions, openTarget, type Cycle } from '../../src/core/calendar/picker';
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
const IDELSOHN = 'Sephardic - Moroccan - (Idelsohn)', KREINCES = 'Ashkenazic - Kreinces', ROSOWSKY = 'Ashkenazic - Rosowsky', BMOD2 = 'Ashkenazic - Binder Mod 2';

/** The row `label` on `iso`, Diaspora, All readings, the cycle dropdown on `cycle` (0 = Annual): its reading and groups. */
function rowOf(iso: string, label: string, cycle: Cycle = 0) {
  const c = absFromIso(iso);
  const row = pickerRows(c - 1200, c + 400, 'diaspora', 'all').find((x) => x.label === label && x.abs === c);
  if (!row) throw new Error(`no ${label} row on ${iso}`);
  const reading = sedrot.find((r) => r.name === row.reading)!;
  return { reading, groups: rowOptions(row, reading, 'diaspora', { cycle, annualMaftir: false }).groups };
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
/** The toolbar's Play with nothing selected on tab `tab` (default the first), every tab ticked: the whole call. */
const play = (o: SedrotOption, style: Style = styleOf(o), tab = tabParts(o)[0].key) => {
  const r = readerChant(db, o, tab, {}, playSpan({ kind: 'play' }, null, [], 0), style, DEFAULT_PREFS, null);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
const verseEnds = (s: string) => (s.match(/\.\]/g) ?? []).length;
/** the inverted nun's note: an empty vowel, stressed, closing on N */
const NUN_NOTES = /\[<0,\d+>'<\d+,\d+>N <0,\d+> \]/g;

const DAY = '2026-12-18';
const RANGE0 = '28-Nov.-2025..7-Jan.-2028';
/** A picker shot: the row and its cycle, its lines (`shown`), and the left list's rows (`around`, the row at `at`; book
 *  headers left out). */
type Row = { iso: string; label: string; cycle: Cycle; shown: string[][]; around: string[]; at: number };
// b180-1-picker.png: B'har+B'chukotai to Mattot+Masei 2026 (Vayikra's and B'midbar's headers left out)
const BHAALOTCHA: Row = { iso: '2026-06-06', label: "B'ha'alotcha", cycle: 3,
  shown: [["Torah readings (B'ha'alotcha)", 'Shabbat Triennial year 3', "Shabbat afternoon (Sh'lach)", 'Weekday'], ["Haftarah readings (B'ha'alotcha)", 'Haftarah']],
  around: ["B'har+B'chukotai 9-May-2026", "B'midbar 16-May-2026", 'Rosh Chodesh Sivan 17-May-2026', 'Shavuot 22-May-2026/23-May-2026', 'Nasso 30-May-2026',
    "B'ha'alotcha 6-Jun-2026", "Sh'lach 13-Jun-2026", 'Rosh Chodesh Tammuz 15-Jun-2026/16-Jun-2026', 'Korach 20-Jun-2026', 'Chukkat+Balak 27-Jun-2026',
    'Fast of Tammuz 2-Jul-2026', 'Pinchas 4-Jul-2026', 'Mattot+Masei 11-Jul-2026'], at: 5 };
// b180-2-picker.png: the range's first row, Vayeitzei, to B'shalach 2026 (B'reisheet's and Sh'mot's headers left out)
const VAYEITZEI: Row = { iso: '2025-11-29', label: 'Vayeitzei', cycle: 1,
  shown: [['Torah readings (Vayeitzei)', 'Shabbat Triennial year 1', 'Shabbat afternoon (Vayishlach)', 'Weekday'],
    ['Haftarah readings (Vayeitzei)', 'Haftarah: Most Ashkenazim (HOS12:13-14:10)', 'Haftarah: Some Ashkenazim (HOS12:13-14:10;JOE2:26-27)',
      'Haftarah: Sephardim (HOS11:7-12:12)', 'Haftarah: Chabad (HOS11:7-12:14)']],
  around: ['Vayeitzei 29-Nov-2025', 'Vayishlach 6-Dec-2025', 'Vayeishev 13-Dec-2025', 'Chanukah 15-Dec-2025 > 22-Dec-2025', 'Mikeitz 20-Dec-2025',
    'Vayigash 27-Dec-2025', 'Fast of Tevet 30-Dec-2025', 'Vaychi 3-Jan-2026', "Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026", 'Rosh Chodesh Shevat 19-Jan-2026',
    'Bo 24-Jan-2026', "B'shalach 31-Jan-2026"], at: 0 };
// b180-3-picker.png: V'zot Hab'rachah to Tol'dot 2026 (D'varim's and B'reisheet's headers left out)
const VAYEIRA: Row = { iso: '2026-10-31', label: 'Vayeira', cycle: 2,
  shown: [['Torah readings (Vayeira)', 'Shabbat Triennial year 2', 'Shabbat afternoon (Chayei Sarah)', 'Weekday'],
    ['Haftarah readings (Vayeira)', 'Haftarah: Most Ashkenazim', 'Haftarah: Sephardim and Frankfurt a.M.']],
  around: ["V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026", 'Sukkot 26-Sep-2026 > 1-Oct-2026', 'Hoshana Rabbah 2-Oct-2026', "Sh'mini Atzeret 3-Oct-2026",
    'Simchat Torah 4-Oct-2026', "B'reisheet 10-Oct-2026", 'Rosh Chodesh Heshvan 11-Oct-2026/12-Oct-2026', 'Noach 17-Oct-2026', "Lech L'cha 24-Oct-2026",
    'Vayeira 31-Oct-2026', 'Chayei Sarah 7-Nov-2026', 'Rosh Chodesh Kislev 10-Nov-2026/11-Nov-2026', "Tol'dot 14-Nov-2026"], at: 9 };
const ROWS = [BHAALOTCHA, VAYEITZEI, VAYEIRA];

/** A line to sing instead: of the same row on another cycle, or of another row. */
type Other = { text: string; cycle?: Cycle; iso?: string; label?: string };
type Case = { k: string; f: string; bytes: number; last: number; ends: number; sha: string; tabs: string[]; top: string[];
  row: Row; text: string; details: string[]; neighbours: Other[] };
const SEVEN = ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir'];
const RULE = '---------------------';
const det = (head: string, ranges: string[]) =>
  [head, 'Torah', RULE, ...ranges.map((r, i) => `${['Kohen', 'Levi', 'Shlishi', 'Revii', 'Chamishi', 'Shishi', 'Shvii', 'Maftir'][i]}: ${r}`)];
const tabs = (rs: string[]) => rs.map((r, i) => `${['KOHEN', 'LEVI', 'SHLISHI', 'REVII', 'CHAMISHI', 'SHISHI', 'SHVII', 'MAFTIR'][i]}=${r}`);
const BOOK: Record<string, string> = { GEN: 'Gen', NUM: 'Num' };
const top = (rs: string[]) => rs.map((r) => { const [a, b] = r.slice(3).split('-'); return `${BOOK[r.slice(0, 3)]}. ${a}-${b}`; });
const BHAALOTCHA_R = ['NUM10:35-11:9', 'NUM11:10-11:18', 'NUM11:19-11:22', 'NUM11:23-11:29', 'NUM11:30-11:35', 'NUM12:1-12:13', 'NUM12:14-12:16', 'NUM12:14-12:16'];
const VAYEITZEI_R = ['GEN28:10-28:12', 'GEN28:13-28:17', 'GEN28:18-28:22', 'GEN29:1-29:8', 'GEN29:9-29:17', 'GEN29:18-29:33', 'GEN29:34-30:13', 'GEN30:9-30:13'];
const VAYEIRA_R = ['GEN19:1-19:11', 'GEN19:12-19:20', 'GEN19:21-19:29', 'GEN19:30-19:38', 'GEN20:1-20:8', 'GEN20:9-20:14', 'GEN20:15-20:18', 'GEN20:15-20:18'];
const CASES: Case[] = [
  { k: '1-bhaalotcha-triennial-3', f: 'b180-1-bhaalotcha-triennial-3-cm.txt', bytes: 131860, last: 3409, ends: 56,
    sha: 'cf7be8a3281d8140f9e806245b76dfaec8e43674663d5a70b245b587ccb43de9', tabs: tabs(BHAALOTCHA_R), top: top(BHAALOTCHA_R),
    row: BHAALOTCHA, text: 'Shabbat Triennial year 3', details: det("B'ha'alotcha: Shabbat Triennial year 3", BHAALOTCHA_R),
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 3', iso: '2026-05-30', label: 'Nasso' }, { text: 'Shabbat Triennial year 3', iso: '2026-06-13', label: "Sh'lach" }] },
  { k: '2-vayeitzei-triennial-1', f: 'b180-2-vayeitzei-triennial-1-cm.txt', bytes: 130592, last: 3371, ends: 66,
    sha: '0330fdb9760257ed71040ce150207ec2bf581c335aa0d96d7173dd7b899cec2a', tabs: tabs(VAYEITZEI_R), top: top(VAYEITZEI_R),
    row: VAYEITZEI, text: 'Shabbat Triennial year 1', details: det('Vayeitzei: Shabbat Triennial year 1', VAYEITZEI_R),
    neighbours: [{ text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 1', iso: '2025-11-22', label: "Tol'dot" }, { text: 'Shabbat Triennial year 1', iso: '2025-12-06', label: 'Vayishlach' }] },
  { k: '3-vayeira-triennial-2', f: 'b180-3-vayeira-triennial-2-cm.txt', bytes: 138268, last: 3555, ends: 60,
    sha: '3e3bb7942dd2fcd1c99be5e24f61cfaf9ce40e3c92e37cd7c4649a422037834a', tabs: tabs(VAYEIRA_R), top: top(VAYEIRA_R),
    row: VAYEIRA, text: 'Shabbat Triennial year 2', details: det('Vayeira: Shabbat Triennial year 2', VAYEIRA_R),
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 2', iso: '2026-10-24', label: "Lech L'cha" }, { text: 'Shabbat Triennial year 2', iso: '2026-11-07', label: 'Chayei Sarah' }] },
];
/** neighbour lines (or the item's own line in another melody) that are reference goldens themselves: ours sings each byte for
 *  byte (a second, independent anchor) */
const GOLDEN_NEIGHBOURS: [string, Other, string, string?][] = [
  ['1-bhaalotcha-triennial-3', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b168-4-bhaalotcha-triennial-1-cm.txt'],
  ['1-bhaalotcha-triennial-3', { text: 'Shabbat Triennial year 2', cycle: 2 }, 'b163-3-behaalotcha-triennial-2-cm.txt'],
  // the Annual line, whose call sings Num 10:35 mid-call (no nun), in Idelsohn (b109-1)
  ['1-bhaalotcha-triennial-3', { text: 'Shabbat', cycle: 0 }, 'b109-1-bhaalotcha-shabbat.txt', IDELSOHN],
  ['1-bhaalotcha-triennial-3', { text: 'Shabbat Triennial year 3', iso: '2026-06-13', label: "Sh'lach" }, 'b157-3-shlach-triennial-3-cm.txt'],
  ['2-vayeitzei-triennial-1', { text: 'Shabbat Triennial year 2', cycle: 2 }, 'b115-2-vayeitzei-tri2.txt'],
  ['2-vayeitzei-triennial-1', { text: 'Shabbat Triennial year 3', cycle: 3 }, 'b166-1-vayeitzei-triennial-3-cm.txt'],
  ['2-vayeitzei-triennial-1', { text: 'Shabbat', cycle: 0 }, 'm663-1-vayeitzei-shabbat.txt'],
  ['2-vayeitzei-triennial-1', { text: 'Shabbat Triennial year 1', iso: '2025-11-22', label: "Tol'dot" }, 'b163-2-toldot-triennial-1-cm.txt'],
  ['2-vayeitzei-triennial-1', { text: 'Shabbat Triennial year 1', iso: '2025-12-06', label: 'Vayishlach' }, 'b175-2-vayishlach-triennial-1-cm.txt'],
  ['3-vayeira-triennial-2', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b111-2-vayeira-tri1.txt'],
  ['3-vayeira-triennial-2', { text: 'Shabbat Triennial year 3', cycle: 3 }, 'b156-2-vayeira-triennial-3-cm.txt'],
  ['3-vayeira-triennial-2', { text: 'Shabbat Triennial year 2', iso: '2026-10-24', label: "Lech L'cha" }, 'b170-2-lech-lcha-triennial-2-cm.txt'],
  ['3-vayeira-triennial-2', { text: 'Shabbat Triennial year 2', iso: '2026-11-07', label: 'Chayei Sarah' }, 'b171-1-chayei-sarah-triennial-2-cm.txt'],
];
/** the item's own line in another melody, a reference golden (b121-1 Kreinces; b118-2 Rosowsky, b120-1 Binder Mod 2) */
const SAME_LINE_OTHER_STYLE: [string, string, string][] = [
  ['2-vayeitzei-triennial-1', 'b121-1-vayeitzei-tri1.txt', KREINCES],
  ['3-vayeira-triennial-2', 'b118-2-vayeira-tri2.txt', ROSOWSKY],
  ['3-vayeira-triennial-2', 'b120-1-vayeira-tri2-bindermod2.txt', BMOD2],
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => line(c.row.iso, c.row.label, c.text, c.row.cycle);
const otherOf = (c: Case, n: Other) => line(n.iso ?? c.row.iso, n.label ?? c.row.label, n.text, n.cycle ?? c.row.cycle);
const rangeOn = (day: string, o = 0) => pickerRange(absFromIso(day), o, 'diaspora');
const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const rowsIn = (day: string) => { const r = rangeOn(day); return pickerRows(r.from, r.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`); };
const groupsOf = (row: Row) => rowOf(row.iso, row.label, row.cycle).groups.map((g) => [g.title, ...g.items.map((i) => i.label.trim())]);
const linesOn = (row: Row, cy: Cycle) => rowOf(row.iso, row.label, cy).groups[0].items.map((i) => i.label);
/** with R-INVNUN-LEAD switched off (the red) */
const withoutNun = <T,>(f: () => T): T => { INVNUN_LEAD.on = false; try { return f(); } finally { INVNUN_LEAD.on = true; } };

describe('b180: phase 2, three readings whole in Common Melody', () => {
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
      // What you hear (b180-*-style.png): one melody box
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
  it('R-INVNUN-LEAD: b180-1 opens with the inverted nun of Num 10:35 (mark 0, its only such note); off, the first difference is mark 0 and the call is one mark and 47 B short (the door\'s finding)', () => {
    const c = caseOf('1-bhaalotcha-triennial-3'), g = golden(c.f), m = splitMarks(g).marks;
    expect(m[0]).toBe("[:index mark 0][<0,138>'<326,138>N <0,138> ]");
    expect(m[1]).toBe('[:index mark 1][V <0,138>AH<326,138>Y <0,138> ]');
    expect(g.match(NUN_NOTES)).toEqual(["[<0,138>'<326,138>N <0,138> ]"]);
    // the red: what we sang before the rule, the reference's call (0..3408, 131,813 B)
    const off = withoutNun(() => play(optOf(c)));
    expect(firstDiff(off, g)?.mark).toBe(0);
    expect([splitMarks(off).marks.length, off.length]).toEqual([3409, 131813]);
    expect(off.match(NUN_NOTES)).toBeNull();
    // the rest is the same string, every mark one on
    const strip = (s: string) => splitMarks(s).marks.map((x) => x.replace(/^\[:index mark \d+\]/, ''));
    expect(strip(off)).toEqual(strip(g).slice(1));
    // the data: Num 10:35 opens with the nun as a word of its own, 10:36 closes with one after the sof pasuq (not joined)
    const v = (n: number) => tokenizeVerse(db.verse('num', 10, n)!.text);
    expect(v(35)[0]).toEqual([{ t: 'invertedNun' }]);
    expect(joinInvertedNun(v(35))[1][0]).toEqual({ t: 'delim', lead: true, nun: true });
    const v36 = v(36);
    expect(v36.findIndex((w) => w.length === 1 && w[0].t === 'invertedNun')).toBeGreaterThan(0);
    expect(joinInvertedNun(v36)).toBe(v36);
  });
  it('R-INVNUN-LEAD only at the call\'s start: Num 10:35 at the start of a later tab (b2-3, Annual Shishi) and mid-call (b109-1, Annual Shabbat in Idelsohn) sing no nun, with the rule on', () => {
    const annual = line(BHAALOTCHA.iso, BHAALOTCHA.label, 'Shabbat', 0);
    const shishi = play(annual, chosenStyle(styles, styleType(annual.type), undefined)!, 'SHISHI');
    expect(report(shishi, golden('b2-3-bhaalotcha-shishi.txt'))).toBe('byte-identical');
    expect(shishi.match(NUN_NOTES)).toBeNull();
    const whole = play(annual, styleOf(annual, IDELSOHN));
    expect(report(whole, golden('b109-1-bhaalotcha-shabbat.txt'))).toBe('byte-identical');
    expect(whole.match(NUN_NOTES)).toBeNull();
  });
  it('the range and rows each pick was made in, on the capture day 2026-12-18 (pinned, not the clock)', () => {
    expect(lab(rangeOn(DAY))).toBe(RANGE0);
    for (const row of ROWS) {
      const rs = rowsIn(DAY), i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} ${row.iso}`).toEqual(row.around);
    }
    // Vayeitzei 29-Nov-2025 is the range's first row (b180-2-picker.png: nothing above it)
    expect(rowsIn(DAY)[0]).toBe(VAYEITZEI.around[0]);
    // red: the day before shows another range, whose first row is still Vayeitzei, and so do the neighbouring offsets
    expect(lab(rangeOn('2026-12-17'))).toBe('27-Nov.-2025..6-Jan.-2028');
    for (const other of [-1, 1]) expect(lab(rangeOn(DAY, other)), `offset ${other}`).not.toBe(RANGE0);
    expect(rowsIn('2026-12-24')).not.toContain(VAYEITZEI.around[0]);
  });
  it("the cycle dropdown: each item's line exists only with its own cycle year (year 3 for item 1, year 1 for item 2, year 2 for item 3)", () => {
    for (const c of CASES) {
      expect(linesOn(c.row, c.row.cycle)).toContain(c.text);
      for (const cy of ([0, 1, 2, 3] as const).filter((x) => x !== c.row.cycle)) expect(linesOn(c.row, cy), `${c.k} cycle ${cy}`).not.toContain(c.text);
    }
  });
  it('pinned equal: neighbour lines that are door goldens (b168-4, b163-3, b157-3, b115-2, b166-1, m663-1, b163-2, b175-2, b111-2, b156-2, b170-2, b171-1; b109-1 in Idelsohn) and the items\' own lines in other melodies (b121-1 Kreinces, b118-2 Rosowsky, b120-1 Binder Mod 2) are sung byte for byte', () => {
    for (const [k, n, g, st] of GOLDEN_NEIGHBOURS) {
      const c = caseOf(k), o = otherOf(c, n);
      expect(c.neighbours, k).toContainEqual(n);
      expect(report(play(o, st ? styleOf(o, st) : styleOf(o)), golden(g)), `${k} vs ${g}`).toBe('byte-identical');
    }
    for (const [k, g, st] of SAME_LINE_OTHER_STYLE) {
      const o = optOf(caseOf(k)), s = styleOf(o, st);
      expect(s.name.trim(), k).toBe(st);
      expect(report(play(o, s), golden(g)), `${k} in ${st} vs ${g}`).toBe('byte-identical');
    }
  });
  it('red: a golden against another melody or a neighbour line (another cycle year or Annual, the row before or after) is not byte-identical, nor a one-byte change of it', () => {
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
      const call = play(optOf(c)), g = golden(c.f), at = Math.min(2000, call.length >> 1);
      const flipped = call.slice(0, at) + (call[at] === 'A' ? 'B' : 'A') + call.slice(at + 1);
      expect(report(call, g), c.k).toBe('byte-identical');
      expect(report(flipped, g), c.k).not.toBe('byte-identical');
    }
  });
}, 600000);
