// THE b111 GATE (reference batches 111 and 111a, 2026-12-12: tt-handoff/shots/b111/README.txt, shots/b111a/README.txt,
// SHA256SUMS verified; copies in tests/fixtures/golden/b111-*, b111a-*).
// b111 (the greedy verify plan, docs/verify-plan.md), items 2-4: three whole readings, each in the melody its *-style.png
// shows. TT6 6.0.422 under Wine, Diaspora, the default range (22-Nov.-2025..1-Jan.-2028), a fresh launch per capture,
// defaults (Accent blank), every tab ticked (*-top.png), toolbar Play from the first tab's w1 to the end. Each reading is
// opened from the picker row and line its *-picker.png shows (cycle dropdown as shown; Details = our tabs), one speak call.
//   2  Vayeira 31-Oct-2026 "Shabbat Triennial year 1" (Gen 18:1-33 in seven, Maftir 18:31-33), Common Melody  79,205 B  marks 0..2046
//   3  Vayeitzei 29-Nov-2025 "Shabbat Triennial year 3" (Gen 31:17-32:3, Maftir 32:1-3), Kreinces            87,551 B  marks 0..2223
//   4  Rosh Hashanah 12-Sep-2026 "Haftarah Rosh Hashanah Day 1" (1Sa 1:1-2:10), Schubert                       85,536 B  marks 0..2220
// (Item 1, Yom Kippur's Reform-Holiday line, is gated elsewhere.) Items 2 and 3 were byte for byte at the first run; item 4
// differed at marks 1333-1337 (1Sa 1:22 (A74D: five notes `<245>` where the original sings `326 326 326 326 652`), fixed by
// R-GROUP-NEXT-HEAD (units.ts OUTER_NEXT_HEAD): the MUNACH's PASHTA clause has no outer head when a REVIA and another
// PASHTA stand before the ZAKEF_KATON, so it sings MUNACH DEFAULT, not TROPE_GROUP="ZAKEF_KATON".
// b111a: R-QAMATS-SHEWA-W8 (docs/EXCEPTIONS.md E37) on the other word of its reach, Isa 10:31 NFD:DF73H. A custom reading
// (as b108a): type Haftarah, ISA10:31-10:31 in the Reading 1 slot (b111a-1-dialog.png), Open, "Ashkenazic - Common Melody"
// (b111a-1-style.png), toolbar Play, one speak call: 1,006 B, marks 0..23. The original sings `N O | D AX | D 'AH`: the
// qamats is qatan, as the rule predicts. E37 confirmed. Results: docs/OBSERVED.md "reference batches 111 and 111a".
// All picks were made on 2026-12-12 (the picker shots' range); each item pins that capture day, not the clock.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { absFromIso } from '../../src/core/calendar/hebrew';
import { pickerRows, pickerRange, rangeLabel, rowOptions, openTarget, type Cycle } from '../../src/core/calendar/picker';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { customCatalog, openedName } from '../../src/core/custom/custom';
import { QAMATS_SHEWA_W8 } from '../../src/core/syllables/syllabify';
import { OUTER_NEXT_HEAD } from '../../src/core/melody/units';
import { DEFAULT_PREFS, resolveSelection } from '../../src/ui/store';
import { playSpan, readerChant } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const CM = 'Ashkenazic - Common Melody', KREINCES = 'Ashkenazic - Kreinces', SCHUBERT = 'Ashkenazic - Schubert';
const CHABAD = 'Ashkenazic - Chabad';

/** The row `label` on `iso`, Diaspora, All readings, the cycle dropdown on `cycle`: its line labels. */
function lines(iso: string, label: string, cycle: Cycle = 0) {
  const c = absFromIso(iso);
  const row = pickerRows(c - 1200, c + 400, 'diaspora', 'all').find((x) => x.label === label && x.abs === c);
  if (!row) throw new Error(`no ${label} row on ${iso}`);
  const reading = sedrot.find((r) => r.name === row.reading)!;
  return { reading, items: rowOptions(row, reading, 'diaspora', { cycle, annualMaftir: false }).groups.flatMap((g) => g.items) };
}
function line(iso: string, label: string, text: string, cycle: Cycle = 0): SedrotOption {
  const l = lines(iso, label, cycle), it = l.items.find((i) => i.label === text);
  if (!it) throw new Error(`no line ${text}`);
  const r = resolveSelection(sedrot, openTarget(l.reading, it)!);
  if (!r.ok) throw new Error(r.message);
  return r.option;
}
/** The classic Custom readings form's Open, unnamed, type Haftarah, only Reading 1 set (b111a-1-dialog.png). */
const custom = (range: string): SedrotOption =>
  customCatalog([openedName({ name: '', type: 'haftarah', slots: { R1: range } })], db)[0].options[0];

type Case = { k: string; f: string; style: string; bytes: number; last: number; ends: number; sha: string; tabs: string[];
  iso: string; label: string; text: string; cycle: Cycle; /** the lines the shot shows, in order (item 4's list is scrolled: a window) */
  rowLines: string[]; window?: boolean;
  neighbour: string; other: string; /** the local day of the pick, the range it shows, the rows around it */ day: string; range: string; around: string[]; /** the pick's place in `around` (default 1; item 4's row is the list's top) */ at?: number };
const CASES: Case[] = [
  { k: '2-vayeira-tri1', f: 'b111-2-vayeira-tri1.txt', style: CM, bytes: 79205, last: 2046, ends: 36,
    sha: '920495dfcf95c910300e83a908077c2eaa6d46220590ff9154e7ca24b66279fe',
    tabs: ['KOHEN=GEN18:1-18:5', 'LEVI=GEN18:6-18:8', 'SHLISHI=GEN18:9-18:14', 'REVII=GEN18:15-18:21', 'CHAMISHI=GEN18:22-18:26',
      'SHISHI=GEN18:27-18:30', 'SHVII=GEN18:31-18:33', 'MAFTIR=GEN18:31-18:33'],
    iso: '2026-10-31', label: 'Vayeira', text: 'Shabbat Triennial year 1', cycle: 1,
    rowLines: ['Shabbat Triennial year 1', 'Shabbat afternoon (Chayei Sarah)', 'Weekday', 'Haftarah: Most Ashkenazim',
      'Haftarah: Sephardim and Frankfurt a.M.'],
    neighbour: 'Weekday', other: KREINCES,
    day: '2026-12-12', range: '22-Nov.-2025..1-Jan.-2028', around: ['Lech L\'cha 24-Oct-2026', 'Vayeira 31-Oct-2026', 'Chayei Sarah 7-Nov-2026'] },
  { k: '3-vayeitzei-tri3', f: 'b111-3-vayeitzei-tri3.txt', style: KREINCES, bytes: 87551, last: 2223, ends: 44,
    sha: '2bc6483734b91c80b038c3b7f64da021f2787a58a2a4951aafe190208c18c0be',
    tabs: ['KOHEN=GEN31:17-31:21', 'LEVI=GEN31:22-31:24', 'SHLISHI=GEN31:25-31:35', 'REVII=GEN31:36-31:42', 'CHAMISHI=GEN31:43-31:45',
      'SHISHI=GEN31:46-31:50', 'SHVII=GEN31:51-32:3', 'MAFTIR=GEN32:1-32:3'],
    iso: '2025-11-29', label: 'Vayeitzei', text: 'Shabbat Triennial year 3', cycle: 3,
    rowLines: ['Shabbat Triennial year 3', 'Shabbat afternoon (Vayishlach)', 'Weekday', 'Haftarah: Most Ashkenazim (HOS12:13-14:10)',
      'Haftarah: Some Ashkenazim (HOS12:13-14:10;JOE2:26-27)', 'Haftarah: Sephardim (HOS11:7-12:12)', 'Haftarah: Chabad (HOS11:7-12:14)'],
    neighbour: 'Weekday', other: CM,
    day: '2026-12-12', range: '22-Nov.-2025..1-Jan.-2028', around: ['Tol\'dot 22-Nov-2025', 'Vayeitzei 29-Nov-2025', 'Vayishlach 6-Dec-2025'] },
  { k: '4-rh1-haftarah', f: 'b111-4-rh1-haftarah.txt', style: SCHUBERT, bytes: 85536, last: 2220, ends: 38,
    sha: '0ea79487148c2e5afb76e69b3d4a3d012ef49fd4458e7904b6fff287db17642d', tabs: ['R1=1SA1:1-2:10'],
    iso: '2026-09-12', label: 'Rosh Hashanah', text: 'Haftarah Rosh Hashanah Day 1', cycle: 0, window: true,
    rowLines: ['Shabbat Rosh Hashanah Day 1-Holiday Melody', 'Shabbat Rosh Hashanah Day 1-Standard Melody',
      'Rosh Hashanah-Holiday Melody (Reform Svc 2-B\'reisheet)', 'Rosh Hashanah-Standard Melody (Reform Svc 2-B\'reisheet)',
      'Mincha on Shabbat - Ashkenazim (Ha\'azinu)', 'Mincha on Shabbat - Sephardim (Ha\'azinu)', 'Rosh Hashanah Day 2-Holiday Melody',
      'Rosh Hashanah Day 2-Standard Melody', 'Rosh Hashanah Day 2-Sephardim (Standard Melody)', 'Haftarah Rosh Hashanah Day 1',
      'Haftarah Rosh Hashanah Day 1 (Alt: Nehemiah 7:72)', 'Haftarah Rosh Hashanah Day 2', 'Haftarah: Haftarh Rosh Hashanah Day 2 (Alt: Isaiah 55:6)'],
    neighbour: 'Haftarah Rosh Hashanah Day 2', other: CM,
    day: '2026-12-12', range: '22-Nov.-2025..1-Jan.-2028', around: ['Rosh Hashanah 12-Sep-2026/13-Sep-2026', 'Fast of Gedalia 14-Sep-2026', "Ha'azinu 19-Sep-2026"], at: 0 },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => line(c.iso, c.label, c.text, c.cycle);
const styleOf = (o: SedrotOption, name: string): Style => chosenStyle(styles, styleType(o.type), name)!;
/** The toolbar's Play with nothing selected on the first tab, every tab ticked: the whole call. */
const play = (o: SedrotOption, style: Style) => {
  const r = readerChant(db, o, tabParts(o)[0].key, {}, playSpan({ kind: 'play' }, null, [], 0), style, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const run = (c: Case, o: SedrotOption = optOf(c), style: Style = styleOf(o, c.style)) => play(o, style);
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
const verseEnds = (s: string) => (s.match(/\.\]/g) ?? []).length;
const marksAt = (s: string, ns: number[]) => { const m = splitMarks(s).marks; return ns.map((n) => m[n]); };

describe('b111 items 2-4: three whole readings, each in its melody (the greedy verify plan)', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k} opens the tabs its Details show, from a row listing the lines its picker shot shows`, () => {
      const got = lines(c.iso, c.label, c.cycle).items.map((i) => i.label);
      if (c.window) {
        const i = got.indexOf(c.rowLines[0]);
        expect(i).toBeGreaterThanOrEqual(0);
        expect(got.slice(i, i + c.rowLines.length)).toEqual(c.rowLines);
      } else expect(got).toEqual(c.rowLines);
      const o = optOf(c);
      expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).toEqual(c.tabs);
      expect(styleOf(o, c.style).name.trim()).toBe(c.style.trim());
    });
    it(`BYTE GATE: ${c.k}`, () => {
      const o = run(c), g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
  }
  it('positive control: the three goldens are three different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('the range and rows each pick was made in, from its own capture day (pinned, not the clock)', () => {
    for (const c of CASES) {
      const r0 = pickerRange(absFromIso(c.day), 0);
      expect(`${rangeLabel(r0.from)}..${rangeLabel(r0.to)}`, c.k).toBe(c.range);
      const rs = pickerRows(r0.from, r0.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`);
      const at = c.at ?? 1, i = rs.indexOf(c.around[at]);
      expect(i, c.k).toBeGreaterThanOrEqual(at);
      expect(rs.slice(i - at, i - at + c.around.length), c.k).toEqual(c.around);
    }
  });
  it('item 4: 1Sa 1:22 (A74D sings MUNACH DEFAULT `^g8 g8 f10 g10 a8 g4` (326 x 4, 652), in the golden and in ours', () => {
    const c = caseOf('4-rh1-haftarah'), ns = [1333, 1334, 1335, 1336, 1337], g = marksAt(golden(c.f), ns);
    expect(g).toEqual(["[:index mark 1333]['AH<326,220>-] ", "[:index mark 1334]['AH<326,196>-] ", "[:index mark 1335]['AH<326,220>-] ",
      "[:index mark 1336]['AH<326,247>-] ", "[:index mark 1337]['AH<652,220>D <0,220> ]"]);
    expect(marksAt(run(c), ns)).toEqual(g);
  });
  it('red: R-GROUP-NEXT-HEAD off (TROPE_GROUP="ZAKEF_KATON" `^g8 g12 f12 g12 a12 g12`) breaks item 4 at mark 1333, and only there', () => {
    OUTER_NEXT_HEAD.on = false;
    let o: string[];
    try { o = CASES.map((c) => run(c)); } finally { OUTER_NEXT_HEAD.on = true; }
    const c4 = caseOf('4-rh1-haftarah'), i4 = CASES.indexOf(c4), g4 = golden(c4.f);
    expect(firstDiff(o[i4], g4)?.mark).toBe(1333);
    expect(marksAt(o[i4], [1333, 1337])).toEqual(["[:index mark 1333]['AH<245,220>-] ", "[:index mark 1337]['AH<245,220>D <0,220> ]"]);
    // the five marks differ and nothing else
    const om = splitMarks(o[i4]).marks, gm = splitMarks(g4).marks;
    expect(om.length).toBe(gm.length);
    expect(om.map((m, i) => m === gm[i] ? -1 : i).filter((i) => i >= 0)).toEqual([1333, 1334, 1335, 1336, 1337]);
    // off, items 2 and 3 stay byte for byte (outside the rule's reach)
    CASES.forEach((c, i) => { if (c !== c4) expect(report(o[i], golden(c.f)), c.k).toBe('byte-identical'); });
    expect(OUTER_NEXT_HEAD).toEqual({ on: true });
  });
  it('red: a golden against a neighbour melody or a neighbour line is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), s = styleOf(o, c.other);
      expect(s.name.trim(), c.k).toBe(c.other);
      expect(run(c, o, s) === golden(c.f), `${c.k} vs ${c.other}`).toBe(false);
      const n = line(c.iso, c.label, c.neighbour, c.cycle);
      expect(run(c, n, styleOf(n, c.style)) === golden(c.f), `${c.k} vs ${c.neighbour}`).toBe(false);
    }
    // the gate's own comparison goes red on a one-byte change
    const c1 = caseOf('2-vayeira-tri1'), call = run(c1), g1 = golden(c1.f), flipped = call.slice(0, 3000) + (call[3000] === 'A' ? 'B' : 'A') + call.slice(3001);
    expect(report(call, g1)).toBe('byte-identical');
    expect(report(flipped, g1)).not.toBe('byte-identical');
  });
}, 600000);

describe('b111a: Isa 10:31 as a custom Haftarah range in Common Melody (R-QAMATS-SHEWA-W8, E37)', () => {
  const F = 'b111a-1-custom-isa10.txt', RANGE = 'ISA10:31-10:31';
  const runA = (o: SedrotOption = custom(RANGE), name = CM) => play(o, styleOf(o, name));
  it(`positive control: ${F} is the door's file (1006 B, marks 0–23, one verse end)`, () => {
    const g = golden(F), m = splitMarks(g).marks;
    expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual(['640721ca905b0787b11bc06ada2fec5b65ca0953a2b75ac054272ad2b0947f27', 1006]);
    expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, 23, 24]);
    expect(verseEnds(g)).toBe(1);
  });
  it(`positive control: the custom reading opens one tab, R1=${RANGE}, in Common Melody`, () => {
    const o = custom(RANGE);
    expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).toEqual([`R1=${RANGE}`]);
    expect(styleOf(o, CM).name.trim()).toBe(CM);
  });
  it('BYTE GATE: 1-custom-isa10', () => {
    expect(report(runA(), golden(F))).toBe('byte-identical');
  });
  it('NFD:DF73H sings its qamats qatan, `N O | D AX | D \'AH`, in the golden and in ours', () => {
    const g = marksAt(golden(F), [0, 1, 2]);
    expect(g).toEqual(['[:index mark 0][N <0,196>O <326,196> ]', '[:index mark 1][D <0,196>AX<122,196> ]', "[:index mark 2][D <0,220>'AH<489,220> ]"]);
    expect(marksAt(runA(), [0, 1, 2])).toEqual(g);
  });
  it('red: R-QAMATS-SHEWA-W8 off (the qamats gadol) breaks the golden at mark 0, `N AH`', () => {
    QAMATS_SHEWA_W8.on = false;
    let o: string;
    try { o = runA(); } finally { QAMATS_SHEWA_W8.on = true; }
    const g = golden(F);
    expect(firstDiff(o, g)?.mark).toBe(0);
    expect(marksAt(o, [0])[0]).toMatch(/^\[:index mark 0\]\[N <0,196>AH</);
    expect(o === g).toBe(false);
    expect(QAMATS_SHEWA_W8).toEqual({ on: true });
    // positive control: back on, byte-identical again
    expect(report(runA(), g)).toBe('byte-identical');
  });
  it('red: the golden against a neighbour verse, another melody, and a one-byte change is not byte-identical', () => {
    const g = golden(F), n = custom('ISA10:32-10:32');
    expect(runA(n) === g).toBe(false);
    expect(styleOf(custom(RANGE), CHABAD).name.trim()).toBe(CHABAD);
    expect(runA(custom(RANGE), CHABAD) === g).toBe(false);
    const call = runA(), flipped = call.slice(0, 500) + (call[500] === 'A' ? 'B' : 'A') + call.slice(501);
    expect(report(call, g)).toBe('byte-identical');
    expect(report(flipped, g)).not.toBe('byte-identical');
  });
}, 600000);
