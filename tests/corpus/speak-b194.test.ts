// THE b194 GATE (reference batch 194, reference #53721, 2026-12-19: tt-handoff/shots/b194/README.txt, SHA256SUMS verified (26 files);
// copies in tests/fixtures/golden/b194-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in
// "Ashkenazic - Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is
// Verified in Common Melody too. TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab
// ticked, toolbar Play from the first tab's w1 to the end, one speak call each. All readings, Diaspora, the default range
// 29-Nov.-2025..8-Jan.-2028 (range-ref-default-19dec.png; range-b194-N.png pixel-identical before each pick). CAPTURE DAY
// 2026-12-19 (item 1 18:58-19:58 UTC; items 2-3 20:05-22:06 UTC from fresh launches after a box-wide disk pause; pinned, not
// the clock). Each item is opened from the picker row and line *-picker.png shows (rowOptions, Details = our tabs, *-top.png =
// the tab row).
//   1  R'eh 8-Aug-2026 (Annual) "Shabbat" (Deu 11:26-16:17, Maftir 16:13-17)                 343,295 B  marks 0..8843
//   2  Vayeira 31-Oct-2026 (Annual) "Shabbat" (Gen 18:1-22:24, Maftir 22:20-24)              337,057 B  marks 0..8616
//   3  Pinchas 4-Jul-2026 (Annual) "Shabbat" (Num 25:10-30:1, Maftir 29:35-30:1)             345,361 B  marks 0..8886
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
  IDELSOHN = 'Sephardic - Moroccan - (Idelsohn)', KREINCES = 'Ashkenazic - Kreinces', ROSOWSKY = 'Ashkenazic - Rosowsky';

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
const TITLE = "b194: phase 2, three Annual readings whole in Common Melody (R'eh 2026, Vayeira 2026, Pinchas 2026)";
// b194-1-picker.png: Va'etchanan to Sukkot 2026 (the D'varim book header left out)
const REH: Row = { iso: '2026-08-08', label: "R'eh", cycle: 0,
  shown: [["Torah readings (R'eh)", 'Shabbat', 'Shabbat afternoon (Shoftim)', 'Weekday'], ["Haftarah readings (R'eh)", 'Haftarah']],
  around: ["Va'etchanan 25-Jul-2026", 'Eikev 1-Aug-2026', "R'eh 8-Aug-2026", 'Rosh Chodesh Elul 13-Aug-2026/14-Aug-2026', 'Shoftim 15-Aug-2026',
    'Ki Teitzei 22-Aug-2026', 'Ki Tavo 29-Aug-2026', 'Nitzavim+Vayeilech 5-Sep-2026', 'Rosh Hashanah 12-Sep-2026/13-Sep-2026', 'Fast of Gedalia 14-Sep-2026',
    "Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026', "V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026", 'Sukkot 26-Sep-2026 > 1-Oct-2026'], at: 2 };
// b194-2-picker.png: V'zot Hab'rachah to Tol'dot 2026 (the B'reisheet book header left out)
const VAYEIRA: Row = { iso: '2026-10-31', label: 'Vayeira', cycle: 0,
  shown: [['Torah readings (Vayeira)', 'Shabbat', 'Shabbat afternoon (Chayei Sarah)', 'Weekday'],
    ['Haftarah readings (Vayeira)', 'Haftarah: Most Ashkenazim', 'Haftarah: Sephardim and Frankfurt a.M.']],
  around: ["V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026", 'Sukkot 26-Sep-2026 > 1-Oct-2026', 'Hoshana Rabbah 2-Oct-2026', "Sh'mini Atzeret 3-Oct-2026",
    'Simchat Torah 4-Oct-2026', "B'reisheet 10-Oct-2026", 'Rosh Chodesh Heshvan 11-Oct-2026/12-Oct-2026', 'Noach 17-Oct-2026', "Lech L'cha 24-Oct-2026",
    'Vayeira 31-Oct-2026', 'Chayei Sarah 7-Nov-2026', 'Rosh Chodesh Kislev 10-Nov-2026/11-Nov-2026', "Tol'dot 14-Nov-2026"], at: 9 };
// b194-3-picker.png: Pinchas to Nitzavim+Vayeilech 2026 (the D'varim book header left out)
const PINCHAS: Row = { iso: '2026-07-04', label: 'Pinchas', cycle: 0,
  shown: [['Torah readings (Pinchas)', 'Shabbat', 'Shabbat afternoon (Mattot)', 'Weekday'], ['Haftarah readings (Pinchas)', 'Haftarah: After 17th of Tammuz']],
  around: ['Pinchas 4-Jul-2026', 'Mattot+Masei 11-Jul-2026', 'Rosh Chodesh Av 15-Jul-2026', "D'varim 18-Jul-2026", "Tisha B'Av 23-Jul-2026",
    "Va'etchanan 25-Jul-2026", 'Eikev 1-Aug-2026', "R'eh 8-Aug-2026", 'Rosh Chodesh Elul 13-Aug-2026/14-Aug-2026', 'Shoftim 15-Aug-2026',
    'Ki Teitzei 22-Aug-2026', 'Ki Tavo 29-Aug-2026', 'Nitzavim+Vayeilech 5-Sep-2026'], at: 0 };
const ROWS = [REH, VAYEIRA, PINCHAS];
/** the range's first row is Vayeitzei 29-Nov-2025, as on every capture day of this range */
const RANGE_EXTRA = (rs: string[]) => {
  expect(rs[0]).toBe('Vayeitzei 29-Nov-2025');
};

const REH_R = ['DEU11:26-12:10', 'DEU12:11-12:28', 'DEU12:29-13:19', 'DEU14:1-14:21', 'DEU14:22-14:29', 'DEU15:1-15:18', 'DEU15:19-16:17', 'DEU16:13-16:17'];
const VAYEIRA_R = ['GEN18:1-18:14', 'GEN18:15-18:33', 'GEN19:1-19:20', 'GEN19:21-21:4', 'GEN21:5-21:21', 'GEN21:22-21:34', 'GEN22:1-22:24', 'GEN22:20-22:24'];
const PINCHAS_R = ['NUM25:10-26:4', 'NUM26:5-26:51', 'NUM26:52-27:5', 'NUM27:6-27:23', 'NUM28:1-28:15', 'NUM28:16-29:11', 'NUM29:12-30:1', 'NUM29:35-30:1'];
const CASES: Case[] = [
  shabbat('1-reh', 'b194-1-reh-cm.txt', REH, REH_R, "R'eh",
    [343295, 8843, 131, '5741424bae1bf06348e99e0d8529fc0e6effd1971f5fbf7f2aa6a52c1013319d'],
    [{ text: 'Shabbat', iso: '2026-08-01', label: 'Eikev' }, { text: 'Shabbat', iso: '2026-08-15', label: 'Shoftim' }]),
  shabbat('2-vayeira', 'b194-2-vayeira-cm.txt', VAYEIRA, VAYEIRA_R, 'Vayeira',
    [337057, 8616, 152, 'cb933c898bd3c8f3cacf7e88e512da54bdb1c892d68a1cb5dc87e43fb5b2cc95'],
    [{ text: 'Shabbat', iso: '2026-10-24', label: "Lech L'cha" }, { text: 'Shabbat', iso: '2026-11-07', label: 'Chayei Sarah' }]),
  shabbat('3-pinchas', 'b194-3-pinchas-cm.txt', PINCHAS, PINCHAS_R, 'Pinchas',
    [345361, 8886, 174, '96ac7876e0722c59736b1aea27ef2bf167b1c28ab8d713d0615066f7559d56bb'],
    [{ text: 'Shabbat', iso: '2026-06-27', label: 'Chukkat+Balak' }, { text: 'Shabbat', iso: '2026-07-11', label: 'Mattot+Masei' }]),
];
/** neighbour lines that are reference goldens themselves: ours sings each byte for byte in Common Melody (a second, independent anchor).
 *  Pinchas's year 3 and row before (Chukkat+Balak "Shabbat") have no golden yet: reds only */
const GOLDEN_NEIGHBOURS: [string, Other, string][] = [
  ['1-reh', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b172-1-reh-triennial-1-cm.txt'],
  ['1-reh', { text: 'Shabbat Triennial year 2', cycle: 2 }, 'b182-1-reeh-triennial-2-cm.txt'],
  ['1-reh', { text: 'Shabbat Triennial year 3', cycle: 3 }, 'b176-1-reh-triennial-3-cm.txt'],
  ['1-reh', { text: 'Shabbat afternoon (Shoftim)' }, 'b138-2-reh-afternoon-shoftim-cm.txt'],
  ['1-reh', { text: 'Weekday' }, 'b138-1-eikev-afternoon-reh-cm.txt'],
  ['1-reh', { text: 'Shabbat', iso: '2026-08-01', label: 'Eikev' }, 'b192-2-eikev-cm.txt'],
  ['1-reh', { text: 'Shabbat', iso: '2026-08-15', label: 'Shoftim' }, 'b188-3-shoftim-cm.txt'],
  ['2-vayeira', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b111-2-vayeira-tri1.txt'],
  ['2-vayeira', { text: 'Shabbat Triennial year 2', cycle: 2 }, 'b180-3-vayeira-triennial-2-cm.txt'],
  ['2-vayeira', { text: 'Shabbat Triennial year 3', cycle: 3 }, 'b156-2-vayeira-triennial-3-cm.txt'],
  ['2-vayeira', { text: 'Shabbat afternoon (Chayei Sarah)' }, 'b81-2-vayeira-pm.txt'],
  ['2-vayeira', { text: 'Weekday' }, 'b79-9-lech-lcha-pm.txt'],
  ['2-vayeira', { text: 'Shabbat', iso: '2026-10-24', label: "Lech L'cha" }, 'b190-2-lech-lcha-cm.txt'],
  ['2-vayeira', { text: 'Shabbat', iso: '2026-11-07', label: 'Chayei Sarah' }, 'b187-1-chayei-sarah-cm.txt'],
  ['3-pinchas', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b176-2-pinchas-triennial-1-cm.txt'],
  ['3-pinchas', { text: 'Shabbat Triennial year 2', cycle: 2 }, 'b178-1-pinchas-triennial-2-cm.txt'],
  ['3-pinchas', { text: 'Shabbat afternoon (Mattot)' }, 'b76-2-pinchas-pm.txt'],
  ['3-pinchas', { text: 'Weekday' }, 'b73-4-chukkat-balak-pm.txt'],
  ['3-pinchas', { text: 'Shabbat', iso: '2026-07-11', label: 'Mattot+Masei' }, 'b187-2-mattot-masei-cm.txt'],
];
/** the captured lines as reference goldens in another melody: ours sings each byte for byte there */
const STYLE_GOLDENS: [string, Other, string, string][] = [
  ['1-reh', { text: 'Shabbat' }, ROSOWSKY, 'b125-4-reeh-shabbat-rosowsky.txt'],
  ['2-vayeira', { text: 'Shabbat' }, KREINCES, 'b124-1-vayeira-shabbat-kreinces.txt'],
  ['3-pinchas', { text: 'Shabbat' }, IDELSOHN, 'b116-1-pinchas-shabbat.txt'],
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
