// THE b195 GATE (reference batch 195, reference #53819, 2026-12-19/20: tt-handoff/shots/b195/README.txt, SHA256SUMS verified (27 files);
// copies in tests/fixtures/golden/b195-*). The LAST Common Melody batch of phase 2 of the verify plan (docs/verify-plan.md):
// readings played whole in "Ashkenazic - Common Melody" (*-style.png), so that every catalogue reading that sings those verses
// the same way is Verified in Common Melody too. TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank),
// every tab ticked, toolbar Play from the first tab's w1 to the end, one speak call each. All readings, Diaspora.
// Items 2-3: CAPTURE DAY 2026-12-19 (22:08-00:27 UTC; each pick made before midnight), the default range 29-Nov.-2025..8-Jan.-2028
// (range-b195-2/3.png = range-ref-default-19dec.png, AE 0). Item 1: CAPTURE DAY 2026-12-20 (01:32-02:35 UTC), the range +1 year,
// which had rolled to 20-Dec.-2026..28-Jan.-2029 (range-b195-1.png = range-ref-plus1y-20dec.png, AE 0; a first try at 00:29 UTC was
// skipped, its range no longer the 19-Dec one), the row re-found that day. Pinned, not the clock. Each item is opened from the picker
// row and line *-picker.png shows (rowOptions, Details = our tabs, *-top.png = the tab row).
//   1  Tazria+M'tzora 29-Apr-2028 (Annual) "Shabbat" (Lev 12:1-15:33, Maftir 15:31-33)      367,740 B  marks 0..9441
//   2  Nasso 30-May-2026 (Annual) "Shabbat" (Num 4:21-7:89, Maftir 7:87-89)                 381,569 B  marks 0..9807
//   3  Chukkat+Balak 27-Jun-2026 (Annual) "Shabbat" (Num 19:1-25:9, Maftir 25:7-9)          428,452 B  marks 0..10928
// Results: docs/OBSERVED.md "reference batch 195".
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
const CM = 'Ashkenazic - Common Melody', SPIRO = 'Ashkenazic - Spiro', BINDER = 'Ashkenazic - Binder',
  IDELSOHN = 'Sephardic - Moroccan - (Idelsohn)';

/** The row `label` on `iso`, Diaspora, All readings, the cycle dropdown on `cycle` (0 = Annual): its reading and groups. */
function rowOf(iso: string, label: string, cycle: Cycle = 0, loc: Locale = 'diaspora') {
  const c = absFromIso(iso);
  const row = pickerRows(c - 1200, c + 400, loc, 'all').find((x) => x.label === label && x.abs === c);
  if (!row) throw new Error(`no ${label} row on ${iso} (${loc})`);
  const reading = sedrot.find((r) => r.name === row.reading)!;
  return { reading, groups: rowOptions(row, reading, loc, { cycle, annualMaftir: false }).groups };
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

/** CAPTURE DAYS (pinned, not the clock) and their ranges: items 2-3 on the default range of 2026-12-19
 *  (range-ref-default-19dec.png), item 1 on the range +1 year of 2026-12-20 (range-ref-plus1y-20dec.png) */
const DAY0 = '2026-12-19', RANGE0 = '29-Nov.-2025..8-Jan.-2028';
const DAY1 = '2026-12-20', RANGE1 = '20-Dec.-2026..28-Jan.-2029';
/** A picker shot: the row and its cycle, its lines (`shown`), and the left list's rows (`around`, the row at `at`; book
 *  headers left out), and the capture day and range offset the pick was made in. */
type Row = { iso: string; label: string; cycle: Cycle; shown: string[][]; around: string[]; at: number; day: string; off: number };
/** A line to sing instead: of the same row on another cycle, or of another row. */
type Other = { text: string; cycle?: Cycle; iso?: string; label?: string };
type Case = { k: string; f: string; bytes: number; last: number; ends: number; sha: string; tabs: string[]; labels: string[]; top: string[];
  row: Row; text: string; details: string[]; neighbours: Other[] };
const SEVEN = ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir'];
const RULE = '---------------------';
const det = (head: string, ranges: string[]) =>
  [...head.split('\n'), 'Torah', RULE, ...ranges.map((r, i) => `${['Kohen', 'Levi', 'Shlishi', 'Revii', 'Chamishi', 'Shishi', 'Shvii', 'Maftir'][i]}: ${r}`)];
const tabs = (rs: string[]) => rs.map((r, i) => `${['KOHEN', 'LEVI', 'SHLISHI', 'REVII', 'CHAMISHI', 'SHISHI', 'SHVII', 'MAFTIR'][i]}=${r}`);
const BOOK: Record<string, string> = { GEN: 'Gen', EXO: 'Exo', LEV: 'Lev', NUM: 'Num', DEU: 'Deu' };
const top = (rs: string[]) => rs.map((r) => { const [a, b] = r.slice(3).split('-'); return `${BOOK[r.slice(0, 3)]}. ${a}-${b}`; });
/** an Annual "Shabbat" item: the row's eight tabs, its Details, the other cycle years and the row's other lines as neighbours */
const shabbat = (k: string, f: string, row: Row, rs: string[], name: string, size: [number, number, number, string], more: Other[]): Case => ({
  k, f, bytes: size[0], last: size[1], ends: size[2], sha: size[3], tabs: tabs(rs), labels: SEVEN, top: top(rs), row, text: 'Shabbat',
  details: det(`${name}: Shabbat`, rs),
  neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat Triennial year 3', cycle: 3 },
    ...row.shown[0].slice(2).map((text) => ({ text })), ...more] });
const TITLE = "b195: phase 2, three Annual readings whole in Common Melody (Tazria+M'tzora 2028, Nasso 2026, Chukkat+Balak 2026)";
// b195-1-picker.png: Pesach to Sh'lach 2028 on the range +1 year (the B'midbar book header left out)
const TAZMETZ: Row = { iso: '2028-04-29', label: "Tazria+M'tzora", cycle: 0, day: DAY1, off: 1,
  shown: [["Torah readings (Tazria+M'tzora)", 'Shabbat', 'Shabbat afternoon (Acharei)', 'Weekday'], ["Haftarah readings (Tazria+M'tzora)", 'Haftarah']],
  around: ['Pesach 11-Apr-2028 > 18-Apr-2028', "Sh'mini 22-Apr-2028", 'Rosh Chodesh Iyyar 26-Apr-2028/27-Apr-2028', "Tazria+M'tzora 29-Apr-2028",
    "Acharei+K'doshim 6-May-2028", 'Emor 13-May-2028', "B'har+B'chukotai 20-May-2028", 'Rosh Chodesh Sivan 26-May-2028', "B'midbar 27-May-2028",
    'Shavuot 31-May-2028/1-Jun-2028', 'Nasso 3-Jun-2028', "B'ha'alotcha 10-Jun-2028", "Sh'lach 17-Jun-2028"], at: 3 };
// b195-2-picker.png and b195-3-picker.png: the same rows, B'har+B'chukotai to Mattot+Masei 2026 (the B'midbar book header left out)
const AROUND23 = ["B'har+B'chukotai 9-May-2026", "B'midbar 16-May-2026", 'Rosh Chodesh Sivan 17-May-2026', 'Shavuot 22-May-2026/23-May-2026',
  'Nasso 30-May-2026', "B'ha'alotcha 6-Jun-2026", "Sh'lach 13-Jun-2026", 'Rosh Chodesh Tammuz 15-Jun-2026/16-Jun-2026', 'Korach 20-Jun-2026',
  'Chukkat+Balak 27-Jun-2026', 'Fast of Tammuz 2-Jul-2026', 'Pinchas 4-Jul-2026', 'Mattot+Masei 11-Jul-2026'];
const NASSO: Row = { iso: '2026-05-30', label: 'Nasso', cycle: 0, day: DAY0, off: 0,
  shown: [['Torah readings (Nasso)', 'Shabbat', "Shabbat afternoon (B'ha'alotcha)", 'Weekday (Num 4:21-4:33)', 'Weekday (Num 4:21-4:37)'],
    ['Haftarah readings (Nasso)', 'Haftarah']], around: AROUND23, at: 4 };
const CHUKBAL: Row = { iso: '2026-06-27', label: 'Chukkat+Balak', cycle: 0, day: DAY0, off: 0,
  shown: [['Torah readings (Chukkat+Balak)', 'Shabbat', 'Shabbat afternoon (Pinchas)', 'Weekday'], ['Haftarah readings (Chukkat+Balak)', 'Haftarah']],
  around: AROUND23, at: 9 };
const ROWS = [TAZMETZ, NASSO, CHUKBAL];

const TAZMETZ_R = ['LEV12:1-13:23', 'LEV13:24-13:39', 'LEV13:40-13:54', 'LEV13:55-14:20', 'LEV14:21-14:32', 'LEV14:33-15:15', 'LEV15:16-15:33', 'LEV15:31-15:33'];
const NASSO_R = ['NUM4:21-4:37', 'NUM4:38-4:49', 'NUM5:1-5:10', 'NUM5:11-6:27', 'NUM7:1-7:41', 'NUM7:42-7:71', 'NUM7:72-7:89', 'NUM7:87-7:89'];
const CHUKBAL_R = ['NUM19:1-20:6', 'NUM20:7-20:21', 'NUM20:22-21:20', 'NUM21:21-22:12', 'NUM22:13-22:38', 'NUM22:39-23:26', 'NUM23:27-25:9', 'NUM25:7-25:9'];
const CASES: Case[] = [
  shabbat('1-tazria-mtzora', 'b195-1-tazria-mtzora-2028-cm.txt', TAZMETZ, TAZMETZ_R, "Tazria+M'tzora",
    [367740, 9441, 160, '2846ba2e97a7278f1c292abc4738dfb2e90e8e5c5f0db82067658c02553dc4a6'],
    [{ text: 'Shabbat', iso: '2028-04-22', label: "Sh'mini" }, { text: 'Shabbat', iso: '2028-05-06', label: "Acharei+K'doshim" }]),
  shabbat('2-nasso', 'b195-2-nasso-cm.txt', NASSO, NASSO_R, 'Nasso',
    [381569, 9807, 179, '3a63e10eb8b7ec27ff0f976640ba07b57c62158b04c34a09275381ae686130ae'],
    [{ text: 'Shabbat', iso: '2026-05-16', label: "B'midbar" }, { text: 'Shabbat', iso: '2026-06-06', label: "B'ha'alotcha" }]),
  shabbat('3-chukkat-balak', 'b195-3-chukkat-balak-cm.txt', CHUKBAL, CHUKBAL_R, 'Chukkat+Balak',
    [428452, 10928, 194, 'f6314d81eb7097b1955d9ffa273b476df33e3e38f3bad67f0958f19e393d5785'],
    [{ text: 'Shabbat', iso: '2026-06-20', label: 'Korach' }, { text: 'Shabbat', iso: '2026-07-04', label: 'Pinchas' }]),
];
/** neighbour lines that are reference goldens themselves: ours sings each byte for byte in Common Melody (a second, independent anchor).
 *  No golden yet (reds only): Tazria+M'tzora's years 1 and 2 and its afternoon line (Acharei); Chukkat+Balak's years 1 and 2 and
 *  its Weekday line */
const GOLDEN_NEIGHBOURS: [string, Other, string][] = [
  ['1-tazria-mtzora', { text: 'Shabbat Triennial year 3', cycle: 3 }, 'b142-4-tazria-mtzora-triennial-3-2028-cm.txt'],
  ['1-tazria-mtzora', { text: 'Weekday' }, 'b130-7-shmini-afternoon-tazria-cm.txt'],
  ['1-tazria-mtzora', { text: 'Shabbat', iso: '2028-04-22', label: "Sh'mini" }, 'b185-2-shmini-cm.txt'],
  ['1-tazria-mtzora', { text: 'Shabbat', iso: '2028-05-06', label: "Acharei+K'doshim" }, 'b182-2-acharei-kdoshim-cm.txt'],
  ['2-nasso', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b161-3-nasso-triennial-1-cm.txt'],
  ['2-nasso', { text: 'Shabbat Triennial year 2', cycle: 2 }, 'b174-2-nasso-triennial-2-cm.txt'],
  ['2-nasso', { text: 'Shabbat Triennial year 3', cycle: 3 }, 'b183-2-nasso-triennial-3-cm.txt'],
  ['2-nasso', { text: "Shabbat afternoon (B'ha'alotcha)" }, 'b133-6-nasso-afternoon-bhaalotcha-cm.txt'],
  ['2-nasso', { text: 'Weekday (Num 4:21-4:33)' }, 'b130-6-bmidbar-afternoon-nasso-4_21-33-cm.txt'],
  ['2-nasso', { text: 'Weekday (Num 4:21-4:37)' }, 'b132-1-bmidbar-afternoon-nasso-4_21-37-cm.txt'],
  ['2-nasso', { text: 'Shabbat', iso: '2026-05-16', label: "B'midbar" }, 'b193-1-bmidbar-cm.txt'],
  ['2-nasso', { text: 'Shabbat', iso: '2026-06-06', label: "B'ha'alotcha" }, 'b192-3-bhaalotcha-cm.txt'],
  ['3-chukkat-balak', { text: 'Shabbat Triennial year 3', cycle: 3 }, 'b139-3-chukkat-balak-triennial-3-cm.txt'],
  ['3-chukkat-balak', { text: 'Shabbat afternoon (Pinchas)' }, 'b73-4-chukkat-balak-pm.txt'],
  ['3-chukkat-balak', { text: 'Shabbat', iso: '2026-06-20', label: 'Korach' }, 'b171-4-korach-shabbat-cm.txt'],
  ['3-chukkat-balak', { text: 'Shabbat', iso: '2026-07-04', label: 'Pinchas' }, 'b194-3-pinchas-cm.txt'],
];
/** the captured lines as reference goldens in another melody: ours sings each byte for byte there (Tazria+M'tzora "Shabbat" has none) */
const STYLE_GOLDENS: [string, Other, string, string][] = [
  ['2-nasso', { text: 'Shabbat' }, IDELSOHN, 'b112-1-nasso-shabbat.txt'],
  ['3-chukkat-balak', { text: 'Shabbat' }, IDELSOHN, 'b72-2-chukkat-balak.txt'],
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => line(c.row.iso, c.row.label, c.text, c.row.cycle);
const otherOf = (c: Case, n: Other) => line(n.iso ?? c.row.iso, n.label ?? c.row.label, n.text, n.cycle ?? c.row.cycle);
const rangeOn = (day: string, o = 0) => pickerRange(absFromIso(day), o, 'diaspora');
const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const rowsIn = (day: string, o = 0) => { const r = rangeOn(day, o); return pickerRows(r.from, r.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`); };
const groupsOf = (row: Row) => rowOf(row.iso, row.label, row.cycle).groups.map((g) => [g.title, ...g.items.map((i) => i.label)]);
const linesOn = (row: Row, cy: Cycle) => rowOf(row.iso, row.label, cy).groups[0].items.map((i) => i.label);


describe(TITLE, () => {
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
      // What you hear (*-style.png): one melody box
      expect(melodyRowTypes(o), c.k).toEqual({ melody: 'Torah', aux: null });
      expect(auxType(o), c.k).toBeNull();
    });
    it(`BYTE GATE: ${c.k}`, () => {
      const o = play(optOf(c)), g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
  }
  it('positive control: the goldens are different strings, and none is an older golden', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
    const mine = new Set(CASES.map((c) => c.f)), olds = new Set(CASES.map((c) => c.bytes));
    for (const f of fs.readdirSync(evidenceDir).filter((x) => x.endsWith('.txt') && !mine.has(x))) {
      if (!olds.has(fs.statSync(path.join(evidenceDir, f)).size)) continue;
      const g = golden(f);
      for (const c of CASES) expect(g === golden(c.f), `${c.f} vs ${f}`).toBe(false);
    }
  });
  it(`the range and rows each pick was made in, on capture days ${DAY0} (default range) and ${DAY1} (range +1 year), pinned, not the clock`, () => {
    expect(lab(rangeOn(DAY0))).toBe(RANGE0);
    expect(lab(rangeOn(DAY1, 1))).toBe(RANGE1);
    for (const row of ROWS) {
      const rs = rowsIn(row.day, row.off), i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} ${row.iso}`).toEqual(row.around);
    }
    // red: the neighbouring offsets are other ranges; the day before shows another default range
    for (const other of [-1, 1]) expect(lab(rangeOn(DAY0, other)), `offset ${other}`).not.toBe(RANGE0);
    expect(lab(rangeOn('2026-12-18'))).toBe('28-Nov.-2025..7-Jan.-2028');
    // red (README): on 2026-12-19 the range +1 year was another range, so the first try at item 1 (00:29 UTC 20-Dec) was skipped
    for (const other of [0, 2]) expect(lab(rangeOn(DAY1, other)), `offset ${other}`).not.toBe(RANGE1);
    expect(lab(rangeOn(DAY0, 1))).not.toBe(RANGE1);
    // item 1's row is in no default range of these days (it needs the +1 year range)
    for (const day of [DAY0, DAY1]) expect(rowsIn(day), day).not.toContain(TAZMETZ.around[TAZMETZ.at]);
    // the range's first row on 2026-12-19
    expect(rowsIn(DAY0)[0]).toBe('Vayeitzei 29-Nov-2025');
  });
  it('the cycle dropdown: each line "Shabbat" is on Annual only; each Triennial line only on its own cycle year', () => {
    for (const c of CASES) {
      expect(linesOn(c.row, c.row.cycle)).toContain(c.text);
      for (const cy of ([0, 1, 2, 3] as const).filter((x) => x !== c.row.cycle)) expect(linesOn(c.row, cy), `${c.k} cycle ${cy}`).not.toContain(c.text);
      for (const cy of [1, 2, 3] as const) {
        const t = `Shabbat Triennial year ${cy}`;
        for (const other of ([0, 1, 2, 3] as const)) expect(linesOn(c.row, other).includes(t), `${c.k} ${t} on cycle ${other}`).toBe(other === cy);
      }
    }
  });
  it(`pinned equal: neighbour lines that are door goldens (${GOLDEN_NEIGHBOURS.map((x) => x[2].split('-').slice(0, 2).join('-')).join(', ')}) are sung byte for byte`, () => {
    for (const [k, n, g] of GOLDEN_NEIGHBOURS) {
      const c = caseOf(k);
      expect(c.neighbours, k).toContainEqual(n);
      expect(report(play(otherOf(c, n)), golden(g)), `${k} vs ${g}`).toBe('byte-identical');
    }
  });
  it(`pinned equal: these lines in another melody (${STYLE_GOLDENS.map((x) => x[3].split('-').slice(0, 2).join('-')).join(', ')}) are sung byte for byte; and none is a new golden`, () => {
    const news = new Set(CASES.map((c) => golden(c.f)));
    for (const [k, n, name, g] of STYLE_GOLDENS) {
      const c = caseOf(k), o = otherOf(c, n), s = styleOf(o, name);
      expect(s.name.trim(), k).toBe(name);
      const call = play(o, s);
      expect(report(call, golden(g)), `${k} vs ${g}`).toBe('byte-identical');
      expect(news.has(call), `${k} ${name}`).toBe(false);
    }
  });
  it('red: a golden against another melody, or a neighbour line (the other cycle years, the other lines of the row, the rows before and after) is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), g = golden(c.f);
      for (const other of [SPIRO, BINDER]) {
        const s = styleOf(o, other);
        expect(s.name.trim(), c.k).toBe(other);
        expect(play(o, s) === g, `${c.k} in ${other}`).toBe(false);
      }
      expect(c.neighbours.length, c.k).toBeGreaterThanOrEqual(7);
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
}, 900000);
