// THE b193 GATE (reference batch 193, reference #53715, 2026-12-19: tt-handoff/shots/b193/README.txt, SHA256SUMS verified (26 files);
// copies in tests/fixtures/golden/b193-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in
// "Ashkenazic - Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is
// Verified in Common Melody too. TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab
// ticked, toolbar Play from the first tab's w1 to the end, one speak call each. All readings, Diaspora, the default range
// 29-Nov.-2025..8-Jan.-2028 (range-ref-default-19dec.png; range-b193-N.png pixel-identical before each pick). CAPTURE DAY
// 2026-12-19 (items 1-2 15:57-17:49 UTC; item 3 17:59-18:55 UTC from a fresh launch after a box-wide disk pause; pinned, not
// the clock). Each item is opened from the picker row and line *-picker.png shows (rowOptions, Details = our tabs, *-top.png =
// the tab row). Item 2's row is the range's second (Vayeitzei 29-Nov-2025 its first): pinned in range on the capture day.
//   1  B'midbar 16-May-2026 (Annual) "Shabbat" (Num 1:1-4:20, Maftir 4:17-20)               315,667 B  marks 0..8070
//   2  Vayishlach 6-Dec-2025 (Annual) "Shabbat" (Gen 32:4-36:43, Maftir 36:40-43)            315,213 B  marks 0..8084
//   3  Va'etchanan 25-Jul-2026 (Annual) "Shabbat" (Deu 3:23-7:11, Maftir 7:9-11)             329,247 B  marks 0..8472
// Results: docs/OBSERVED.md "reference batches 193 and 194".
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
  IDELSOHN = 'Sephardic - Moroccan - (Idelsohn)', KREINCES = 'Ashkenazic - Kreinces';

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

/** CAPTURE DAY (pinned, not the clock) and its default range (range-ref-default-19dec.png) */
const DAY = '2026-12-19';
const RANGE0 = '29-Nov.-2025..8-Jan.-2028';
/** A picker shot: the row and its cycle, its lines (`shown`), and the left list's rows (`around`, the row at `at`; book
 *  headers left out). */
type Row = { iso: string; label: string; cycle: Cycle; shown: string[][]; around: string[]; at: number };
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
const TITLE = "b193: phase 2, three Annual readings whole in Common Melody (B'midbar 2026, Vayishlach 2025, Va'etchanan 2026)";
// b193-1-picker.png: B'har+B'chukotai to Mattot+Masei 2026 (the B'midbar book header left out)
const BMIDBAR: Row = { iso: '2026-05-16', label: "B'midbar", cycle: 0,
  shown: [["Torah readings (B'midbar)", 'Shabbat', 'Shabbat afternoon (Nasso: Num 4:21-4:33)', 'Shabbat afternoon (Nasso: Num 4:21-4:37)', 'Weekday'],
    ["Haftarah readings (B'midbar)", 'Haftarah: Shabbat Erev Rosh Chodesh']],
  around: ["B'har+B'chukotai 9-May-2026", "B'midbar 16-May-2026", 'Rosh Chodesh Sivan 17-May-2026', 'Shavuot 22-May-2026/23-May-2026', 'Nasso 30-May-2026',
    "B'ha'alotcha 6-Jun-2026", "Sh'lach 13-Jun-2026", 'Rosh Chodesh Tammuz 15-Jun-2026/16-Jun-2026', 'Korach 20-Jun-2026', 'Chukkat+Balak 27-Jun-2026',
    'Fast of Tammuz 2-Jul-2026', 'Pinchas 4-Jul-2026', 'Mattot+Masei 11-Jul-2026'], at: 1 };
// b193-2-picker.png: Vayeitzei 2025 to B'shalach 2026 (the B'reisheet and Sh'mot book headers left out): the range's first rows
const VAYISHLACH: Row = { iso: '2025-12-06', label: 'Vayishlach', cycle: 0,
  shown: [['Torah readings (Vayishlach)', 'Shabbat', 'Shabbat afternoon (Vayeishev)', 'Weekday'],
    ['Haftarah readings (Vayishlach)', 'Haftarah: (Obadiah 1:1-1:21)', 'Haftarah: (Hosea 11:7-12:12-some Ashkenazim)']],
  around: ['Vayeitzei 29-Nov-2025', 'Vayishlach 6-Dec-2025', 'Vayeishev 13-Dec-2025', 'Chanukah 15-Dec-2025 > 22-Dec-2025', 'Mikeitz 20-Dec-2025',
    'Vayigash 27-Dec-2025', 'Fast of Tevet 30-Dec-2025', 'Vaychi 3-Jan-2026', "Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026", 'Rosh Chodesh Shevat 19-Jan-2026',
    'Bo 24-Jan-2026', "B'shalach 31-Jan-2026"], at: 1 };
// b193-3-picker.png: Va'etchanan to Sukkot 2026 (the D'varim book header left out)
const VAETCHANAN: Row = { iso: '2026-07-25', label: "Va'etchanan", cycle: 0,
  shown: [["Torah readings (Va'etchanan)", 'Shabbat', 'Shabbat afternoon (Eikev)', 'Weekday'], ["Haftarah readings (Va'etchanan)", 'Haftarah']],
  around: ["Va'etchanan 25-Jul-2026", 'Eikev 1-Aug-2026', "R'eh 8-Aug-2026", 'Rosh Chodesh Elul 13-Aug-2026/14-Aug-2026', 'Shoftim 15-Aug-2026',
    'Ki Teitzei 22-Aug-2026', 'Ki Tavo 29-Aug-2026', 'Nitzavim+Vayeilech 5-Sep-2026', 'Rosh Hashanah 12-Sep-2026/13-Sep-2026', 'Fast of Gedalia 14-Sep-2026',
    "Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026', "V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026", 'Sukkot 26-Sep-2026 > 1-Oct-2026'], at: 0 };
const ROWS = [BMIDBAR, VAYISHLACH, VAETCHANAN];
/** Vayishlach 6-Dec-2025 is the range's second row on 2026-12-19 (Vayeitzei 29-Nov-2025 its first): near the start, so pinned in
 *  range on the capture day, and out of it once the default range starts after it (red) */
const RANGE_EXTRA = (rs: string[]) => {
  expect(rs[0]).toBe('Vayeitzei 29-Nov-2025');
  expect(rs.indexOf('Vayishlach 6-Dec-2025')).toBe(1);
  expect(rangeOn(DAY).from).toBeLessThanOrEqual(absFromIso('2025-12-06'));
  // the default range starts 6-Dec.-2025 on 2026-12-26, the last day the row is in; red: from 2026-12-27 (7-Dec.-2025) it is gone
  expect(rowsIn('2026-12-26')).toContain('Vayishlach 6-Dec-2025');
  expect([lab(rangeOn('2026-12-26')).split('..')[0], lab(rangeOn('2026-12-27')).split('..')[0]]).toEqual(['6-Dec.-2025', '7-Dec.-2025']);
  expect(rowsIn('2026-12-27')).not.toContain('Vayishlach 6-Dec-2025');
};

const BMIDBAR_R = ['NUM1:1-1:19', 'NUM1:20-1:54', 'NUM2:1-2:34', 'NUM3:1-3:13', 'NUM3:14-3:39', 'NUM3:40-3:51', 'NUM4:1-4:20', 'NUM4:17-4:20'];
const VAYISHLACH_R = ['GEN32:4-32:13', 'GEN32:14-32:30', 'GEN32:31-33:5', 'GEN33:6-33:20', 'GEN33:21-35:11', 'GEN35:12-36:19', 'GEN36:20-36:43', 'GEN36:40-36:43'];
const VAETCHANAN_R = ['DEU3:23-4:4', 'DEU4:5-4:40', 'DEU4:41-4:49', 'DEU5:1-5:18', 'DEU5:19-6:3', 'DEU6:4-6:25', 'DEU7:1-7:11', 'DEU7:9-7:11'];
const CASES: Case[] = [
  shabbat('1-bmidbar', 'b193-1-bmidbar-cm.txt', BMIDBAR, BMIDBAR_R, "B'midbar",
    [315667, 8070, 163, 'c2f76f6952edfef79f101d05508607b1320c78c28f221d136fab626a540dd015'],
    [{ text: 'Shabbat', iso: '2026-05-09', label: "B'har+B'chukotai" }, { text: 'Shabbat', iso: '2026-05-30', label: 'Nasso' }]),
  shabbat('2-vayishlach', 'b193-2-vayishlach-cm.txt', VAYISHLACH, VAYISHLACH_R, 'Vayishlach',
    [315213, 8084, 157, 'a0780f77dad264fd728bcd117489f2800fcdba98c800174477b7f50782c0f8cb'],
    [{ text: 'Shabbat', iso: '2025-11-29', label: 'Vayeitzei' }, { text: 'Shabbat', iso: '2025-12-13', label: 'Vayeishev' }]),
  shabbat('3-vaetchanan', 'b193-3-vaetchanan-cm.txt', VAETCHANAN, VAETCHANAN_R, "Va'etchanan",
    [329247, 8472, 121, '2f251ea4405579bf79a3e32f5507018a72afb1474dcd5bc18a7216733ad0db74'],
    [{ text: 'Shabbat', iso: '2026-07-18', label: "D'varim" }, { text: 'Shabbat', iso: '2026-08-01', label: 'Eikev' }]),
];
/** neighbour lines that are reference goldens themselves: ours sings each byte for byte in Common Melody (a second, independent anchor).
 *  B'midbar's row after (Nasso "Shabbat"), Vayishlach's afternoon line (Vayeishev) and row after (Vayeishev "Shabbat"), Va'etchanan's
 *  year 3 and row before (D'varim "Shabbat") have no golden yet: reds only */
const GOLDEN_NEIGHBOURS: [string, Other, string][] = [
  ['1-bmidbar', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b172-2-bmidbar-triennial-1-cm.txt'],
  ['1-bmidbar', { text: 'Shabbat Triennial year 2', cycle: 2 }, 'b164-2-bmidbar-triennial-2-cm.txt'],
  ['1-bmidbar', { text: 'Shabbat Triennial year 3', cycle: 3 }, 'b179-1-bmidbar-triennial-3-cm.txt'],
  ['1-bmidbar', { text: 'Shabbat afternoon (Nasso: Num 4:21-4:33)' }, 'b130-6-bmidbar-afternoon-nasso-4_21-33-cm.txt'],
  ['1-bmidbar', { text: 'Shabbat afternoon (Nasso: Num 4:21-4:37)' }, 'b132-1-bmidbar-afternoon-nasso-4_21-37-cm.txt'],
  ['1-bmidbar', { text: 'Weekday' }, 'b74-5-bhar-bchukotai-pm.txt'],
  ['1-bmidbar', { text: 'Shabbat', iso: '2026-05-09', label: "B'har+B'chukotai" }, 'b157-2-bhar-bchukotai-shabbat-cm.txt'],
  ['2-vayishlach', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b175-2-vayishlach-triennial-1-cm.txt'],
  ['2-vayishlach', { text: 'Shabbat Triennial year 2', cycle: 2 }, 'b174-1-vayishlach-triennial-2-cm.txt'],
  ['2-vayishlach', { text: 'Shabbat Triennial year 3', cycle: 3 }, 'b173-3-vayishlach-triennial-3-cm.txt'],
  ['2-vayishlach', { text: 'Weekday' }, 'b78-3-vayeitzei-pm.txt'],
  ['2-vayishlach', { text: 'Shabbat', iso: '2025-11-29', label: 'Vayeitzei' }, 'm663-1-vayeitzei-shabbat.txt'],
  ['3-vaetchanan', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b185-1-vaetchanan-triennial-1-cm.txt'],
  ['3-vaetchanan', { text: 'Shabbat Triennial year 2', cycle: 2 }, 'b102-2-vaetchanan-tri2.txt'],
  ['3-vaetchanan', { text: 'Shabbat afternoon (Eikev)' }, 'b140-4-vaetchanan-afternoon-eikev-cm.txt'],
  ['3-vaetchanan', { text: 'Weekday' }, 'b136-3-dvarim-afternoon-vaetchanan-cm.txt'],
  ['3-vaetchanan', { text: 'Shabbat', iso: '2026-08-01', label: 'Eikev' }, 'b192-2-eikev-cm.txt'],
];
/** the captured lines as reference goldens in another melody: ours sings each byte for byte there */
const STYLE_GOLDENS: [string, Other, string, string][] = [
  ['1-bmidbar', { text: 'Shabbat' }, IDELSOHN, 'b108-3-bmidbar-shabbat.txt'],
  ['2-vayishlach', { text: 'Shabbat' }, IDELSOHN, 'b110-2-vayishlach-shabbat.txt'],
  ['3-vaetchanan', { text: 'Shabbat' }, IDELSOHN, 'b121-3-vaetchanan-shabbat.txt'],
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => line(c.row.iso, c.row.label, c.text, c.row.cycle);
const otherOf = (c: Case, n: Other) => line(n.iso ?? c.row.iso, n.label ?? c.row.label, n.text, n.cycle ?? c.row.cycle);
const rangeOn = (day: string, o = 0) => pickerRange(absFromIso(day), o, 'diaspora');
const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const rowsIn = (day: string) => { const r = rangeOn(day); return pickerRows(r.from, r.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`); };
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
  it(`the range and rows each pick was made in, on capture day ${DAY} (pinned, not the clock)`, () => {
    expect(lab(rangeOn(DAY))).toBe(RANGE0);
    const rs = rowsIn(DAY);
    for (const row of ROWS) {
      const i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} ${row.iso}`).toEqual(row.around);
    }
    // red: the neighbouring offsets are other ranges; the day before shows another default range
    for (const other of [-1, 1]) expect(lab(rangeOn(DAY, other)), `offset ${other}`).not.toBe(RANGE0);
    expect(lab(rangeOn('2026-12-18'))).toBe('28-Nov.-2025..7-Jan.-2028');
    RANGE_EXTRA(rs);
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
