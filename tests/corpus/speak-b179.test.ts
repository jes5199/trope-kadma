// THE b179 GATE (reference batch 179, reference #53524, 2026-12-18: tt-handoff/shots/b179/README.txt, SHA256SUMS verified (24 files);
// copies in tests/fixtures/golden/b179-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in
// "Ashkenazic - Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is
// Verified in Common Melody too. TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab
// ticked, toolbar Play from the first tab's w1 to the end, one speak call each. All readings, Diaspora, the default range
// 28-Nov.-2025..7-Jan.-2028 (range0.png, pixel-identical to range-ref-default-18dec.png). CAPTURE DAY 2026-12-18 (pinned,
// not the clock). Triennial items: the row selected first, then the cycle dropdown. Each is opened from the picker row and
// line *-picker.png shows (rowOptions, Details = our tabs, *-top.png = the tab row).
//   1  B'midbar 16-May-2026 (Triennial year 3) "Shabbat Triennial year 3" (Num 3:14-4:20, Maftir 4:17-20)               128,584 B  marks 0..3301
//   2  Ki Tissa 27-Feb-2027 (Triennial year 2) "Shabbat Triennial year 2" (Exo 31:18-33:11, Maftir 33:9-11)              126,670 B  marks 0..3274
//   3  B'shalach 31-Jan-2026 (Triennial year 2) "Shabbat Triennial year 2" (Exo 14:15-16:10, Shvii and Maftir 16:8-10)   132,992 B  marks 0..3420
// Results: docs/OBSERVED.md "reference batch 179".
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
const CM = 'Ashkenazic - Common Melody', SPIRO = 'Ashkenazic - Spiro', BINDER = 'Ashkenazic - Binder', IDELSOHN = 'Sephardic - Moroccan - (Idelsohn)',
  HUNGARIAN = 'Ashkenazic - Hungarian';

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
/** A picker shot: the range offset, the row and its cycle, its lines, and the left list's rows (`around`, the row at `at`;
 *  book headers left out). */
type Row = { offset: number; range: string; iso: string; label: string; cycle: Cycle; shown: string[][]; around: string[]; at: number };
// b179-1-picker.png: B'har+B'chukotai to Mattot+Masei 2026 (the B'midbar/Numbers header left out)
const BMIDBAR: Row = { offset: 0, range: RANGE0, iso: '2026-05-16', label: "B'midbar", cycle: 3,
  shown: [["Torah readings (B'midbar)", 'Shabbat Triennial year 3', 'Shabbat afternoon (Nasso: Num 4:21-4:33)', 'Shabbat afternoon (Nasso: Num 4:21-4:37)', 'Weekday'],
    ["Haftarah readings (B'midbar)", 'Haftarah: Shabbat Erev Rosh Chodesh']],
  around: ["B'har+B'chukotai 9-May-2026", "B'midbar 16-May-2026", 'Rosh Chodesh Sivan 17-May-2026', 'Shavuot 22-May-2026/23-May-2026', 'Nasso 30-May-2026',
    "B'ha'alotcha 6-Jun-2026", "Sh'lach 13-Jun-2026", 'Rosh Chodesh Tammuz 15-Jun-2026/16-Jun-2026', 'Korach 20-Jun-2026', 'Chukkat+Balak 27-Jun-2026',
    'Fast of Tammuz 2-Jul-2026', 'Pinchas 4-Jul-2026', 'Mattot+Masei 11-Jul-2026'], at: 1 };
// b179-2-picker.png: Rosh Chodesh Adar I to Rosh Chodesh Nisan 2027 (the Vayikra/Leviticus header left out)
const KITISSA: Row = { offset: 0, range: RANGE0, iso: '2027-02-27', label: 'Ki Tissa', cycle: 2,
  shown: [['Torah readings (Ki Tissa)', 'Shabbat Triennial year 2', 'Shabbat afternoon (Vayakhel)', 'Weekday'],
    ['Haftarah readings (Ki Tissa)', 'Haftarah: Most Ashkenazim', 'Haftarah: Sephardim and Chabad']],
  around: ['Rosh Chodesh Adar I 7-Feb-2027/8-Feb-2027', "T'rumah 13-Feb-2027", "T'tzaveh 20-Feb-2027", 'Ki Tissa 27-Feb-2027', 'Vayakhel 6-Mar-2027',
    'Rosh Chodesh Adar II 9-Mar-2027/10-Mar-2027', "P'kudei 13-Mar-2027", 'Vayikra 20-Mar-2027', 'Fast of Esther 22-Mar-2027', 'Purim 23-Mar-2027',
    'Tzav 27-Mar-2027', "Sh'mini 3-Apr-2027"], at: 3 };
// b179-3-picker.png: Sh'mot to Vayakhel+P'kudei 2026
const BSHALACH: Row = { offset: 0, range: RANGE0, iso: '2026-01-31', label: "B'shalach", cycle: 2,
  shown: [["Torah readings (B'shalach)", 'Shabbat Triennial year 2', 'Shabbat afternoon (Yitro)', 'Weekday'],
    ["Haftarah readings (B'shalach)", 'Haftarah: Ashkenazim', 'Haftarah: Sephardim']],
  around: ["Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026", 'Rosh Chodesh Shevat 19-Jan-2026', 'Bo 24-Jan-2026', "B'shalach 31-Jan-2026", 'Yitro 7-Feb-2026',
    'Mishpatim 14-Feb-2026', 'Rosh Chodesh Adar 17-Feb-2026/18-Feb-2026', "T'rumah 21-Feb-2026", "T'tzaveh 28-Feb-2026", 'Fast of Esther 2-Mar-2026',
    'Purim 3-Mar-2026', 'Ki Tissa 7-Mar-2026', "Vayakhel+P'kudei 14-Mar-2026"], at: 4 };
const ROWS = [BMIDBAR, KITISSA, BSHALACH];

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
// the Details panes wrap long lines (b179-1 "B'midbar: Shabbat / Triennial year 3", b179-2 "Chamishi: / EXO32:25-32:29"): one line each here
const BMIDBAR_R = ['NUM3:14-3:20', 'NUM3:21-3:26', 'NUM3:27-3:39', 'NUM3:40-3:43', 'NUM3:44-3:51', 'NUM4:1-4:10', 'NUM4:11-4:20', 'NUM4:17-4:20'];
const KITISSA_R = ['EXO31:18-32:6', 'EXO32:7-32:11', 'EXO32:12-32:14', 'EXO32:15-32:24', 'EXO32:25-32:29', 'EXO32:30-33:6', 'EXO33:7-33:11', 'EXO33:9-33:11'];
// the request lists EXO16:8-16:10 twice: b179-3-picker.png (Shvii and Maftir) and b179-3-top.png (Sh'vi'i and Maftir) both show it
const BSHALACH_R = ['EXO14:15-14:20', 'EXO14:21-14:25', 'EXO14:26-15:21', 'EXO15:22-15:26', 'EXO15:27-16:3', 'EXO16:4-16:7', 'EXO16:8-16:10', 'EXO16:8-16:10'];
const CASES: Case[] = [
  { k: '1-bmidbar-triennial-3', f: 'b179-1-bmidbar-triennial-3-cm.txt', bytes: 128584, last: 3301, ends: 62,
    sha: 'b13eef151c9f1eb39e60546d42f352d4545f94ec88255e3593b60fee17ad0046', tabs: tabs(BMIDBAR_R), top: top('Num', BMIDBAR_R),
    details: det("B'midbar: Shabbat Triennial year 3", BMIDBAR_R), row: BMIDBAR, text: 'Shabbat Triennial year 3',
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 3', iso: '2026-05-09', label: "B'har+B'chukotai" }, { text: 'Shabbat Triennial year 3', iso: '2026-05-30', label: 'Nasso' }] },
  { k: '2-ki-tissa-triennial-2', f: 'b179-2-ki-tissa-triennial-2-cm.txt', bytes: 126670, last: 3274, ends: 50,
    sha: 'ead68d330be34e53e87d3c87326e221e0dc5d7f0c04e5aeaf25654c189acc6cf', tabs: tabs(KITISSA_R), top: top('Exo', KITISSA_R),
    details: det('Ki Tissa: Shabbat Triennial year 2', KITISSA_R), row: KITISSA, text: 'Shabbat Triennial year 2',
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 2', iso: '2027-02-20', label: "T'tzaveh" }, { text: 'Shabbat Triennial year 2: Shabbat Shekalim', iso: '2027-03-06', label: 'Vayakhel' }] },
  { k: '3-bshalach-triennial-2', f: 'b179-3-bshalach-triennial-2-cm.txt', bytes: 132992, last: 3420, ends: 57,
    sha: 'a32edf17bda7f19d78c4145711112ffa5aa8215ee0ea5eecc587362fba817582', tabs: tabs(BSHALACH_R), top: top('Exo', BSHALACH_R),
    details: det("B'shalach: Shabbat Triennial year 2", BSHALACH_R), row: BSHALACH, text: 'Shabbat Triennial year 2',
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 2', iso: '2026-01-24', label: 'Bo' }, { text: 'Shabbat Triennial year 2', iso: '2026-02-07', label: 'Yitro' }] },
];
/** neighbour lines that are reference goldens themselves: ours sings each byte for byte (a second, independent anchor) */
const GOLDEN_NEIGHBOURS: [string, Other, string, string?][] = [
  ['1-bmidbar-triennial-3', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b172-2-bmidbar-triennial-1-cm.txt'],
  ['1-bmidbar-triennial-3', { text: 'Shabbat Triennial year 2', cycle: 2 }, 'b164-2-bmidbar-triennial-2-cm.txt'],
  ['1-bmidbar-triennial-3', { text: 'Shabbat', cycle: 0 }, 'b108-3-bmidbar-shabbat.txt', IDELSOHN],
  ['1-bmidbar-triennial-3', { text: 'Shabbat Triennial year 3', iso: '2026-05-09', label: "B'har+B'chukotai" }, 'b137-9-bhar-bchukotai-triennial-3-cm.txt'],
  ['2-ki-tissa-triennial-2', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b165-4-kitissa-triennial-1-cm.txt'],
  ['2-ki-tissa-triennial-2', { text: 'Shabbat Triennial year 3', cycle: 3 }, 'b117-2-kitissa-tri3.txt'],
  ['3-bshalach-triennial-2', { text: 'Shabbat', cycle: 0 }, 'b85-3-bshalach.txt', IDELSOHN],
  ['3-bshalach-triennial-2', { text: 'Shabbat Triennial year 2', iso: '2026-01-24', label: 'Bo' }, 'b167-4-bo-triennial-2-cm.txt'],
  ['3-bshalach-triennial-2', { text: 'Shabbat Triennial year 2', iso: '2026-02-07', label: 'Yitro' }, 'b145-6-yitro-triennial-2-cm.txt'],
];
/** the same line in another melody is a reference golden too: b114-2 (Ki Tissa 27-Feb-2027 year 2 in Hungarian, 2026-12-12) */
const SAME_LINE_GOLDENS: [string, string, string][] = [['2-ki-tissa-triennial-2', HUNGARIAN, 'b114-2-kitissa-tri2.txt']];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => line(c.row.iso, c.row.label, c.text, c.row.cycle);
const otherOf = (c: Case, n: Other) => line(n.iso ?? c.row.iso, n.label ?? c.row.label, n.text, n.cycle ?? c.row.cycle, n.loc ?? 'diaspora');
const rangeOn = (day: string, o: number) => pickerRange(absFromIso(day), o, 'diaspora');
const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const rowsIn = (day: string, o: number) => { const r = rangeOn(day, o); return pickerRows(r.from, r.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`); };
const groupsOf = (row: Row, cy: Cycle = row.cycle) => rowOf(row.iso, row.label, cy).groups.map((g) => [g.title, ...g.items.map((i) => i.label)]);
const linesOn = (row: Row, cy: Cycle) => rowOf(row.iso, row.label, cy).groups[0].items.map((i) => i.label);

describe('b179: phase 2, three Triennial readings whole in Common Melody', () => {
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
      // What you hear (b179-*-style.png): one melody box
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
    // red: the neighbouring offsets are other ranges; the day before shows another default range
    for (const other of [-1, 1, 2, -2]) expect(lab(rangeOn(DAY, other)), `offset ${other}`).not.toBe(RANGE0);
    expect(lab(rangeOn('2026-12-17', 0))).toBe('27-Nov.-2025..6-Jan.-2028');
  });
  it('the cycle dropdown: each item\'s line exists only with its own cycle (Triennial year 3 for item 1, year 2 for items 2-3)', () => {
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
  it(`pinned equal: the same line in another melody that is a door golden (${SAME_LINE_GOLDENS.map((x) => x[2]).join(', ')}) is sung byte for byte`, () => {
    for (const [k, st, g] of SAME_LINE_GOLDENS) {
      const o = optOf(caseOf(k)), s = styleOf(o, st);
      expect(s.name.trim(), k).toBe(st);
      expect(report(play(o, s), golden(g)), `${k} in ${st} vs ${g}`).toBe('byte-identical');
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
