// THE b161 GATE (reference batch 161, reference #53401, 2026-12-16: tt-handoff/shots/b161/README.txt, SHA256SUMS verified (29 files);
// copies in tests/fixtures/golden/b161-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in
// "Ashkenazic - Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is
// Verified in Common Melody too. TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab
// ticked, toolbar Play from the first tab's w1 to the end, one speak call each. All readings, Diaspora, the default range
// 26-Nov.-2025..5-Jan.-2028 (every *-picker.png). CAPTURE DAY 2026-12-16 (pinned, not the clock). Triennial items: the row
// selected first, then the cycle dropdown. Each item is opened from the picker row and line *-picker.png shows (rowOptions,
// Details = our tabs, *-top.png = the tab row).
//   1  Vaychi 3-Jan-2026 (Triennial year 3) "Shabbat Triennial year 3" (Gen 49:27-50:26, Maftir 50:23-26)
//                                                                                                     86,110 B  marks 0..2224
//   2  Vayeira 31-Oct-2026 "Haftarah: Most Ashkenazim" (2Ki 4:1-37)                                   80,663 B  marks 0..2055
//   3  Nasso 30-May-2026 (Triennial year 1) "Shabbat Triennial year 1" (Num 4:21-5:10, Maftir 5:8-10)
//                                                                                                     87,256 B  marks 0..2253
//   4  Emor 2-May-2026 (Triennial year 1) "Shabbat Triennial year 1" (Lev 21:1-22:16, Shvii = Maftir 22:13-16)
//                                                                                                     86,448 B  marks 0..2229
// Results: docs/OBSERVED.md "reference batch 161".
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
// b161-1-picker.png: Vayeitzei 2025 to B'shalach 2026, cycle on year 3
const VAYCHI: Row = { loc: 'diaspora', offset: 0, range: RANGE0, iso: '2026-01-03', label: 'Vaychi', cycle: 3,
  shown: [['Torah readings (Vaychi)', 'Shabbat Triennial year 3', "Shabbat afternoon (Sh'mot)", 'Weekday'], ['Haftarah readings (Vaychi)', 'Haftarah']],
  around: ['Vayeitzei 29-Nov-2025', 'Vayishlach 6-Dec-2025', 'Vayeishev 13-Dec-2025', 'Chanukah 15-Dec-2025 > 22-Dec-2025', 'Mikeitz 20-Dec-2025',
    'Vayigash 27-Dec-2025', 'Fast of Tevet 30-Dec-2025', 'Vaychi 3-Jan-2026', "Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026", 'Rosh Chodesh Shevat 19-Jan-2026',
    'Bo 24-Jan-2026', "B'shalach 31-Jan-2026"], at: 7 };
// b161-2-picker.png: V'zot Hab'rachah to Tol'dot 2026, cycle on Annual
const VAYEIRA: Row = { loc: 'diaspora', offset: 0, range: RANGE0, iso: '2026-10-31', label: 'Vayeira', cycle: 0,
  shown: [['Torah readings (Vayeira)', 'Shabbat', 'Shabbat afternoon (Chayei Sarah)', 'Weekday'],
    ['Haftarah readings (Vayeira)', 'Haftarah: Most Ashkenazim', 'Haftarah: Sephardim and Frankfurt a.M.']],
  around: ["V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026", 'Sukkot 26-Sep-2026 > 1-Oct-2026', 'Hoshana Rabbah 2-Oct-2026', "Sh'mini Atzeret 3-Oct-2026",
    'Simchat Torah 4-Oct-2026', "B'reisheet 10-Oct-2026", 'Rosh Chodesh Heshvan 11-Oct-2026/12-Oct-2026', 'Noach 17-Oct-2026', "Lech L'cha 24-Oct-2026",
    'Vayeira 31-Oct-2026', 'Chayei Sarah 7-Nov-2026', 'Rosh Chodesh Kislev 10-Nov-2026/11-Nov-2026', "Tol'dot 14-Nov-2026"], at: 9 };
// b161-3-picker.png: B'har+B'chukotai to Mattot+Masei 2026, cycle on year 1
const NASSO: Row = { loc: 'diaspora', offset: 0, range: RANGE0, iso: '2026-05-30', label: 'Nasso', cycle: 1,
  shown: [['Torah readings (Nasso)', 'Shabbat Triennial year 1', "Shabbat afternoon (B'ha'alotcha)", 'Weekday (Num 4:21-4:33)', 'Weekday (Num 4:21-4:37)'],
    ['Haftarah readings (Nasso)', 'Haftarah']],
  around: ["B'har+B'chukotai 9-May-2026", "B'midbar 16-May-2026", 'Rosh Chodesh Sivan 17-May-2026', 'Shavuot 22-May-2026/23-May-2026', 'Nasso 30-May-2026',
    "B'ha'alotcha 6-Jun-2026", "Sh'lach 13-Jun-2026", 'Rosh Chodesh Tammuz 15-Jun-2026/16-Jun-2026', 'Korach 20-Jun-2026', 'Chukkat+Balak 27-Jun-2026',
    'Fast of Tammuz 2-Jul-2026', 'Pinchas 4-Jul-2026', 'Mattot+Masei 11-Jul-2026'], at: 4 };
// b161-4-picker.png: Pesach to Sh'lach 2026, cycle on year 1
const EMOR: Row = { loc: 'diaspora', offset: 0, range: RANGE0, iso: '2026-05-02', label: 'Emor', cycle: 1,
  shown: [['Torah readings (Emor)', 'Shabbat Triennial year 1', "Shabbat afternoon (B'har)", 'Weekday'], ['Haftarah readings (Emor)', 'Haftarah']],
  around: ['Pesach 2-Apr-2026 > 9-Apr-2026', "Sh'mini 11-Apr-2026", 'Rosh Chodesh Iyyar 17-Apr-2026/18-Apr-2026', "Tazria+M'tzora 18-Apr-2026",
    "Acharei+K'doshim 25-Apr-2026", 'Emor 2-May-2026', "B'har+B'chukotai 9-May-2026", "B'midbar 16-May-2026", 'Rosh Chodesh Sivan 17-May-2026',
    'Shavuot 22-May-2026/23-May-2026', 'Nasso 30-May-2026', "B'ha'alotcha 6-Jun-2026", "Sh'lach 13-Jun-2026"], at: 5 };
const ROWS = [VAYCHI, VAYEIRA, NASSO, EMOR];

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
const VAYCHI_R = ['GEN49:27-49:30', 'GEN49:31-49:33', 'GEN50:1-50:6', 'GEN50:7-50:9', 'GEN50:10-50:14', 'GEN50:15-50:20', 'GEN50:21-50:26', 'GEN50:23-50:26'];
const NASSO_R = ['NUM4:21-4:24', 'NUM4:25-4:28', 'NUM4:29-4:33', 'NUM4:34-4:37', 'NUM4:38-4:49', 'NUM5:1-5:4', 'NUM5:5-5:10', 'NUM5:8-5:10'];
const EMOR_R = ['LEV21:1-21:6', 'LEV21:7-21:12', 'LEV21:13-21:15', 'LEV21:16-21:24', 'LEV22:1-22:9', 'LEV22:10-22:12', 'LEV22:13-22:16', 'LEV22:13-22:16'];
const CASES: Case[] = [
  { k: '1-vaychi-triennial-3', f: 'b161-1-vaychi-triennial-3-cm.txt', bytes: 86110, last: 2224, ends: 37,
    sha: '79517febb18917f487c58af9f63685c0fe3997ffd894a9683348e1ff11ba23aa', tabs: tabs(VAYCHI_R), labels: SEVEN, top: top('Gen', VAYCHI_R),
    type: 'Torah', row: VAYCHI, text: 'Shabbat Triennial year 3', details: det('Vaychi: Shabbat Triennial year 3', VAYCHI_R),
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 3', iso: '2025-12-27', label: 'Vayigash' }, { text: 'Shabbat Triennial year 3', iso: '2026-01-10', label: "Sh'mot" }] },
  { k: '2-vayeira-haftarah-ashkenazim', f: 'b161-2-vayeira-haftarah-ashkenazim-cm.txt', bytes: 80663, last: 2055, ends: 37,
    sha: 'badbf18feddc4558287198cf054c0d4cc8f7add724d265bd61c815051f102229', tabs: ['R1=2KI4:1-4:37'], labels: ['Section 1'], top: ['2Ki. 4:1-4:37'],
    type: 'Haftarah', row: VAYEIRA, text: 'Haftarah: Most Ashkenazim', details: ['Vayeira: Haftarah: Most Ashkenazim', 'Haftarah', RULE, 'Reading section 1: 2KI4:1-4:37'],
    neighbours: [{ text: 'Haftarah: Sephardim and Frankfurt a.M.' }, { text: 'Haftarah', iso: '2026-10-24', label: "Lech L'cha" },
      { text: 'Haftarah', iso: '2026-11-07', label: 'Chayei Sarah' }] },
  { k: '3-nasso-triennial-1', f: 'b161-3-nasso-triennial-1-cm.txt', bytes: 87256, last: 2253, ends: 42,
    sha: '416a866e6ace86f9d9c6abb53327c1c7660dc0c916a4639a0ef6f403ecf64533', tabs: tabs(NASSO_R), labels: SEVEN, top: top('Num', NASSO_R),
    type: 'Torah', row: NASSO, text: 'Shabbat Triennial year 1', details: det('Nasso: Shabbat Triennial year 1', NASSO_R),
    neighbours: [{ text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 1', iso: '2026-05-16', label: "B'midbar" }, { text: 'Shabbat Triennial year 1', iso: '2026-06-06', label: "B'ha'alotcha" }] },
  { k: '4-emor-triennial-1', f: 'b161-4-emor-triennial-1-cm.txt', bytes: 86448, last: 2229, ends: 44,
    sha: 'fc19d8e2e4128185f7619d9a919d489b8ebc9d7ebcbfe7fdb9479af3e7a4b5c5', tabs: tabs(EMOR_R), labels: SEVEN, top: top('Lev', EMOR_R),
    type: 'Torah', row: EMOR, text: 'Shabbat Triennial year 1', details: det('Emor: Shabbat Triennial year 1', EMOR_R),
    neighbours: [{ text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 1', iso: '2026-04-25', label: "Acharei+K'doshim" }, { text: 'Shabbat Triennial year 1', iso: '2026-05-09', label: "B'har+B'chukotai" }] },
];
/** neighbour lines that are reference goldens themselves: ours sings each byte for byte (a second, independent anchor) */
const GOLDEN_NEIGHBOURS: [string, Other, string][] = [
  ['1-vaychi-triennial-3', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b152-3-vaychi-triennial-1-cm.txt'],
  ['1-vaychi-triennial-3', { text: 'Shabbat Triennial year 2', cycle: 2 }, 'b146-5-vaychi-triennial-2-cm.txt'],
  ['2-vayeira-haftarah-ashkenazim', { text: 'Haftarah: Sephardim and Frankfurt a.M.' }, 'b147-3-vayeira-haftarah-sephardim-cm.txt'],
  ['2-vayeira-haftarah-ashkenazim', { text: 'Haftarah', iso: '2026-11-07', label: 'Chayei Sarah' }, 'b153-4-chayei-sarah-haftarah-cm.txt'],
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => line(c.row.iso, c.row.label, c.text, c.row.cycle, c.row.loc);
const otherOf = (c: Case, n: Other) => line(n.iso ?? c.row.iso, n.label ?? c.row.label, n.text, n.cycle ?? c.row.cycle, n.loc ?? c.row.loc);
const rangeOn = (day: string, o: number, loc: Locale) => pickerRange(absFromIso(day), o, loc);
const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const rowsIn = (day: string, o: number, loc: Locale) => { const r = rangeOn(day, o, loc); return pickerRows(r.from, r.to, loc, 'all').map((x) => `${x.label} ${x.dates}`); };
const groupsOf = (row: Row, cy: Cycle = row.cycle) => rowOf(row.iso, row.label, cy, row.loc).groups.map((g) => [g.title, ...g.items.map((i) => i.label)]);
const linesOn = (row: Row, cy: Cycle) => rowOf(row.iso, row.label, cy, row.loc).groups[0].items.map((i) => i.label);

describe('b161: phase 2, four readings whole in Common Melody', () => {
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
  it('positive control: the four goldens are four different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('the range and rows each pick was made in, on capture day 2026-12-16 (pinned, not the clock)', () => {
    for (const row of ROWS) {
      expect(lab(rangeOn(DAY, row.offset, row.loc)), `${row.label} at ${row.offset} ${row.loc}`).toBe(row.range);
      const rs = rowsIn(DAY, row.offset, row.loc), i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} ${row.iso}`).toEqual(row.around);
    }
    // red: the neighbouring offsets are other ranges; the day before shows another default range
    for (const other of [-1, 1]) expect(lab(rangeOn(DAY, other, 'diaspora')), `offset ${other}`).not.toBe(RANGE0);
    expect(lab(rangeOn('2026-12-15', 0, 'diaspora'))).not.toBe(RANGE0);
    // red: In Israel, Nasso is read on 23-May-2026 (Shavuot is one day), not 30-May
    expect(rowsIn(DAY, 0, 'israel')).not.toContain('Nasso 30-May-2026');
  });
  it('the cycle dropdown: each Triennial item\'s line exists only with its own year; item 2\'s row shows its Annual "Shabbat"', () => {
    for (const c of CASES.filter((x) => x.row.cycle !== 0)) {
      expect(linesOn(c.row, c.row.cycle)).toContain(c.text);
      for (const cy of ([0, 1, 2, 3] as const).filter((x) => x !== c.row.cycle)) expect(linesOn(c.row, cy), `${c.k} cycle ${cy}`).not.toContain(c.text);
    }
    expect(linesOn(VAYEIRA, 0)).toContain('Shabbat');
    for (const cy of [1, 2, 3] as const) expect(linesOn(VAYEIRA, cy), `cycle ${cy}`).not.toContain('Shabbat');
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
}, 600000);
