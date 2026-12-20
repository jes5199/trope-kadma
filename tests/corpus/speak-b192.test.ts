// THE b192 GATE (reference batch 192, reference #53710, 2026-12-19: tt-handoff/shots/b192/README.txt, SHA256SUMS verified (26 files);
// copies in tests/fixtures/golden/b192-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in
// "Ashkenazic - Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is
// Verified in Common Melody too. TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab
// ticked, toolbar Play from the first tab's w1 to the end, one speak call each. All readings, Diaspora, the default range
// 29-Nov.-2025..8-Jan.-2028 (range-ref-default-19dec.png; range-b192-N.png pixel-identical before each pick). CAPTURE DAY
// 2026-12-19 (13:13-15:55 UTC; pinned, not the clock). Each item is opened from the picker row and line *-picker.png shows
// (rowOptions, Details = our tabs, *-top.png = the tab row). Item 3's Details pane wraps "Chamishi: NUM10:11-10:34" onto two
// lines (the pane's width; detailsText gives the one line). Item 3's Shishi opens at Num 10:35, the inverted nun of b180's
// R-INVNUN-LEAD (core/melody/units.ts joinInvertedNun): mid-call, so no nun is sung there (pinned below).
//   1  Noach 17-Oct-2026 (Annual) "Shabbat" (Gen 6:9-11:32, Maftir 11:29-32)                 296,127 B  marks 0..7580
//   2  Eikev 1-Aug-2026 (Annual) "Shabbat" (Deu 7:12-11:25, Shvii and Maftir both 11:22-25)  308,884 B  marks 0..7912
//   3  B'ha'alotcha 6-Jun-2026 (Annual) "Shabbat" (Num 8:1-12:16, Maftir 12:14-16)           308,268 B  marks 0..7924
// Results: docs/OBSERVED.md "reference batches 191 and 192".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType, typeLabel } from '../../src/core/melody/styles';
import { auxType, melodyRowTypes } from '../../src/core/melody/auxMelody';
import { INVNUN_LEAD } from '../../src/core/melody/units';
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
const TITLE = "b192: phase 2, three Annual readings whole in Common Melody (Noach 2026, Eikev 2026, B'ha'alotcha 2026)";
// b192-1-picker.png: Fast of Gedalia 2026 to Vayeira 2026 (the B'reisheet book header left out)
const NOACH: Row = { iso: '2026-10-17', label: 'Noach', cycle: 0,
  shown: [['Torah readings (Noach)', 'Shabbat', "Shabbat afternoon (Lech L'Cha)", 'Weekday'],
    ['Haftarah readings (Noach)', 'Haftarah: Most Ashkenazim', 'Haftarah: Sephardim and Chabad']],
  around: ['Fast of Gedalia 14-Sep-2026', "Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026', "V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026",
    'Sukkot 26-Sep-2026 > 1-Oct-2026', 'Hoshana Rabbah 2-Oct-2026', "Sh'mini Atzeret 3-Oct-2026", 'Simchat Torah 4-Oct-2026', "B'reisheet 10-Oct-2026",
    'Rosh Chodesh Heshvan 11-Oct-2026/12-Oct-2026', 'Noach 17-Oct-2026', "Lech L'cha 24-Oct-2026", 'Vayeira 31-Oct-2026'], at: 10 };
// b192-2-picker.png: Va'etchanan to Sukkot 2026 (the D'varim book header left out)
const EIKEV: Row = { iso: '2026-08-01', label: 'Eikev', cycle: 0,
  shown: [['Torah readings (Eikev)', 'Shabbat', "Shabbat afternoon (R'eh)", 'Weekday'], ['Haftarah readings (Eikev)', 'Haftarah']],
  around: ["Va'etchanan 25-Jul-2026", 'Eikev 1-Aug-2026', "R'eh 8-Aug-2026", 'Rosh Chodesh Elul 13-Aug-2026/14-Aug-2026', 'Shoftim 15-Aug-2026',
    'Ki Teitzei 22-Aug-2026', 'Ki Tavo 29-Aug-2026', 'Nitzavim+Vayeilech 5-Sep-2026', 'Rosh Hashanah 12-Sep-2026/13-Sep-2026', 'Fast of Gedalia 14-Sep-2026',
    "Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026', "V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026", 'Sukkot 26-Sep-2026 > 1-Oct-2026'], at: 1 };
// b192-3-picker.png: B'har+B'chukotai to Mattot+Masei 2026 (the B'midbar book header left out)
const BHAALOTCHA: Row = { iso: '2026-06-06', label: "B'ha'alotcha", cycle: 0,
  shown: [["Torah readings (B'ha'alotcha)", 'Shabbat', "Shabbat afternoon (Sh'lach)", 'Weekday'], ["Haftarah readings (B'ha'alotcha)", 'Haftarah']],
  around: ["B'har+B'chukotai 9-May-2026", "B'midbar 16-May-2026", 'Rosh Chodesh Sivan 17-May-2026', 'Shavuot 22-May-2026/23-May-2026', 'Nasso 30-May-2026',
    "B'ha'alotcha 6-Jun-2026", "Sh'lach 13-Jun-2026", 'Rosh Chodesh Tammuz 15-Jun-2026/16-Jun-2026', 'Korach 20-Jun-2026', 'Chukkat+Balak 27-Jun-2026',
    'Fast of Tammuz 2-Jul-2026', 'Pinchas 4-Jul-2026', 'Mattot+Masei 11-Jul-2026'], at: 5 };
const ROWS = [NOACH, EIKEV, BHAALOTCHA];
const RANGE_EXTRA = (rs: string[]) => {
  expect(rs[0]).toBe('Vayeitzei 29-Nov-2025');
};

const NOACH_R = ['GEN6:9-6:22', 'GEN7:1-7:16', 'GEN7:17-8:14', 'GEN8:15-9:7', 'GEN9:8-9:17', 'GEN9:18-10:32', 'GEN11:1-11:32', 'GEN11:29-11:32'];
/** Shvii and Maftir are both DEU11:22-11:25 (b192-2-top.png, the Details pane): the call sings those four verses twice */
const EIKEV_R = ['DEU7:12-8:10', 'DEU8:11-9:3', 'DEU9:4-9:29', 'DEU10:1-10:11', 'DEU10:12-11:9', 'DEU11:10-11:21', 'DEU11:22-11:25', 'DEU11:22-11:25'];
const BHAALOTCHA_R = ['NUM8:1-8:14', 'NUM8:15-8:26', 'NUM9:1-9:14', 'NUM9:15-10:10', 'NUM10:11-10:34', 'NUM10:35-11:29', 'NUM11:30-12:16', 'NUM12:14-12:16'];
const CASES: Case[] = [
  shabbat('1-noach', 'b192-1-noach-cm.txt', NOACH, NOACH_R, 'Noach',
    [296127, 7580, 157, '00cae089ffab9beedfec718e448e39f3c1f6e7dcc11878c0bafaba8a4dcfbc89'],
    [{ text: 'Shabbat', iso: '2026-10-10', label: "B'reisheet" }, { text: 'Shabbat', iso: '2026-10-24', label: "Lech L'cha" }]),
  shabbat('2-eikev', 'b192-2-eikev-cm.txt', EIKEV, EIKEV_R, 'Eikev',
    [308884, 7912, 115, 'fbaa990188e969f9aafe0d81e6aea5e6492ea283e41f5dd0ba8a27e567426287'],
    [{ text: 'Shabbat', iso: '2026-07-25', label: "Va'etchanan" }, { text: 'Shabbat', iso: '2026-08-08', label: "R'eh" }]),
  shabbat('3-bhaalotcha', 'b192-3-bhaalotcha-cm.txt', BHAALOTCHA, BHAALOTCHA_R, "B'ha'alotcha",
    [308268, 7924, 139, '5a28f049ad5632029e5206d9d3b4755f491285f974ebb1c36b85149cdc9a1a86'],
    [{ text: 'Shabbat', iso: '2026-05-30', label: 'Nasso' }, { text: 'Shabbat', iso: '2026-06-13', label: "Sh'lach" }]),
];
/** neighbour lines that are reference goldens themselves: ours sings each byte for byte in Common Melody (a second, independent anchor).
 *  B'reisheet "Shabbat" in the default melody (Common Melody) is the m4 / m428 captures' string. Eikev's rows before and after
 *  (Va'etchanan, R'eh "Shabbat") and B'ha'alotcha's row before (Nasso "Shabbat") have no golden yet: reds only. */
const GOLDEN_NEIGHBOURS: [string, Other, string][] = [
  ['1-noach', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b177-2-noach-triennial-1-cm.txt'],
  ['1-noach', { text: 'Shabbat Triennial year 2', cycle: 2 }, 'b178-3-noach-triennial-2-cm.txt'],
  ['1-noach', { text: 'Shabbat Triennial year 3', cycle: 3 }, 'b150-1-noach-triennial-3-cm.txt'],
  ['1-noach', { text: "Shabbat afternoon (Lech L'Cha)" }, 'b79-6-noach-pm.txt'],
  ['1-noach', { text: 'Weekday' }, 'b80-3-breisheet-pm.txt'],
  ['1-noach', { text: 'Shabbat', iso: '2026-10-10', label: "B'reisheet" }, 'm4-1-speed-bars04-default.txt'],
  ['1-noach', { text: 'Shabbat', iso: '2026-10-24', label: "Lech L'cha" }, 'b190-2-lech-lcha-cm.txt'],
  ['2-eikev', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b173-2-eikev-triennial-1-cm.txt'],
  ['2-eikev', { text: 'Shabbat Triennial year 2', cycle: 2 }, 'b175-1-eikev-triennial-2-cm.txt'],
  ['2-eikev', { text: 'Shabbat Triennial year 3', cycle: 3 }, 'b169-4-eikev-triennial-3-cm.txt'],
  ['2-eikev', { text: "Shabbat afternoon (R'eh)" }, 'b138-1-eikev-afternoon-reh-cm.txt'],
  ['2-eikev', { text: 'Weekday' }, 'b140-4-vaetchanan-afternoon-eikev-cm.txt'],
  ['3-bhaalotcha', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b168-4-bhaalotcha-triennial-1-cm.txt'],
  ['3-bhaalotcha', { text: 'Shabbat Triennial year 2', cycle: 2 }, 'b163-3-behaalotcha-triennial-2-cm.txt'],
  ['3-bhaalotcha', { text: 'Shabbat Triennial year 3', cycle: 3 }, 'b180-1-bhaalotcha-triennial-3-cm.txt'],
  ['3-bhaalotcha', { text: "Shabbat afternoon (Sh'lach)" }, 'b80-1-bhaalotcha-pm.txt'],
  ['3-bhaalotcha', { text: 'Weekday' }, 'b133-6-nasso-afternoon-bhaalotcha-cm.txt'],
  ['3-bhaalotcha', { text: 'Shabbat', iso: '2026-06-13', label: "Sh'lach" }, 'b189-1-shlach-cm.txt'],
];
/** the captured lines as reference goldens in another melody: ours sings each byte for byte there */
const STYLE_GOLDENS: [string, Other, string, string][] = [
  ['1-noach', { text: 'Shabbat' }, IDELSOHN, 'b107-3-noach-shabbat.txt'],
  ['2-eikev', { text: 'Shabbat' }, IDELSOHN, 'b109-2-eikev-shabbat.txt'],
  ['3-bhaalotcha', { text: 'Shabbat' }, IDELSOHN, 'b109-1-bhaalotcha-shabbat.txt'],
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
  // b180's R-INVNUN-LEAD (core/melody/units.ts joinInvertedNun) sings the inverted nun before Num 10:35 only in a call's first
  // verse (b180-1: B'ha'alotcha year 3, which opens there). b192-3 is the Annual line, whose Shishi opens at Num 10:35 mid-call
  const NUN_NOTES = /\[<0,\d+>'<\d+,\d+>N <0,\d+> \]/g;
  const withoutNun = <T,>(f: () => T): T => { INVNUN_LEAD.on = false; try { return f(); } finally { INVNUN_LEAD.on = true; } };
  it("R-INVNUN-LEAD agrees with b192-3 at Shishi's start (Num 10:35, mid-call): no nun is sung there, nor anywhere in the call; the rule's red (b180-1 with it off) still fails", () => {
    const c = caseOf('3-bhaalotcha'), o = optOf(c), g = golden(c.f), gm = splitMarks(g).marks;
    // positive control on the referent: the Shishi tab opens at NUM10:35, after 80 verses (Rishon to Chamishi, Num 8:1-10:34)
    const parts = tabParts(o);
    expect([parts[5].key, parts[5].raw]).toEqual(['SHISHI', 'NUM10:35-11:29']);
    let ends = 0, pause = -1;
    for (let i = 0; i < gm.length && pause < 0; i++) { if (ends === 80) pause = i; ends += (gm[i].match(/\.\]/g) ?? []).length; }
    // after Chamishi's last verse (Num 10:34), the pause mark every verse end has (no note), then Num 10:35's first word VAY:HI91Y
    expect(gm[pause], 'the pause after Num 10:34').toBe(`[:index mark ${pause}][JH<978,>-]`);
    const at = pause + 1;
    expect(gm[at].startsWith(`[:index mark ${at}][V `), gm[at].slice(0, 60)).toBe(true);
    // the golden: no nun note at the tab's start, nor anywhere (Num 10:36's closing nun is not sung either)
    expect(g.match(NUN_NOTES)).toBeNull();
    // ours with the rule on is the golden; with it off, the same string (the rule never fires mid-call)
    const on = play(o), off = withoutNun(() => play(o));
    expect(report(on, g)).toBe('byte-identical');
    expect(off).toBe(on);
    // red: a nun note sung at Shishi's start (the rule applied at a later tab's start) is not the golden, first differing there
    const nun = "[<0,138>'<326,138>N <0,138> ]", k = g.indexOf(gm[at]) + `[:index mark ${at}]`.length;
    const sab = g.slice(0, k) + nun + g.slice(k);
    expect(report(sab, g)).not.toBe('byte-identical');
    expect(firstDiff(sab, g)?.mark).toBe(at);
    // the rule's own red still fails: b180-1 (year 3, the call opening at Num 10:35) needs the nun at mark 0
    const y3 = otherOf(c, { text: 'Shabbat Triennial year 3', cycle: 3 }), g3 = golden('b180-1-bhaalotcha-triennial-3-cm.txt');
    expect(report(play(y3), g3)).toBe('byte-identical');
    expect(firstDiff(withoutNun(() => play(y3)), g3)?.mark).toBe(0);
  });
}, 900000);
