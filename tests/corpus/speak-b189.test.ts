// THE b189 GATE (reference batch 189, reference #53617, 2026-12-19: tt-handoff/shots/b189/README.txt, SHA256SUMS verified (36 files);
// copies in tests/fixtures/golden/b189-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in
// "Ashkenazic - Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is
// Verified in Common Melody too. TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab
// ticked, toolbar Play from the first tab's w1 to the end, one speak call each. All readings, Diaspora, the default range
// 29-Nov.-2025..8-Jan.-2028 (range-ref-default-19dec.png; range-b189-N.png pixel-identical before each pick). CAPTURE DAY
// 2026-12-19 (05:39-08:06 UTC; pinned, not the clock). Items 1-3 are opened from the picker row and line *-picker.png shows
// (rowOptions, Details = our tabs, *-top.png = the tab row). Item 4 as b186-2: Readings > Custom readings, type Torah, Rishon
// only (b189-4-dialog0.png / -dialog.png), unnamed, not saved, opened (b189-4-opened.png: "Customized reading", one tab
// "Rishon Lev. 5:10-5:11"), Play from w1.
//   1  Sh'lach 13-Jun-2026 (Annual) "Shabbat" (Num 13:1-15:41, Maftir 15:37-41)             254,148 B  marks 0..6509
//   2  Emor 2-May-2026 (Annual) "Shabbat" (Lev 21:1-24:23, Maftir 24:21-23)                 259,466 B  marks 0..6640
//   3  Vayikra 21-Mar-2026 (Annual) "Shabbat" (Lev 1:1-5:26, Maftir 5:24-26)                270,790 B  marks 0..6929
//   4  Custom Torah, Rishon = LEV5:10-5:11                                                      6,943 B  marks 0..184
// Results: docs/OBSERVED.md "reference batches 189 and 190".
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
import { CUSTOM_TYPES, UNSAVED_TITLE, customCatalog, customType, openedName, rangeProblem, slotText } from '../../src/core/custom/custom';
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
const TITLE = "b189: phase 2, three Annual readings and one custom range whole in Common Melody (Sh'lach 2026, Emor 2026, Vayikra 2026, custom LEV5:10-5:11)";
// b189-1-picker.png: B'har+B'chukotai to Mattot+Masei 2026 (the B'midbar book header left out)
const SHLACH: Row = { iso: '2026-06-13', label: "Sh'lach", cycle: 0,
  shown: [["Torah readings (Sh'lach)", 'Shabbat', 'Shabbat afternoon (Korach)', 'Weekday'], ["Haftarah readings (Sh'lach)", 'Haftarah']],
  around: ["B'har+B'chukotai 9-May-2026", "B'midbar 16-May-2026", 'Rosh Chodesh Sivan 17-May-2026', 'Shavuot 22-May-2026/23-May-2026', 'Nasso 30-May-2026',
    "B'ha'alotcha 6-Jun-2026", "Sh'lach 13-Jun-2026", 'Rosh Chodesh Tammuz 15-Jun-2026/16-Jun-2026', 'Korach 20-Jun-2026', 'Chukkat+Balak 27-Jun-2026',
    'Fast of Tammuz 2-Jul-2026', 'Pinchas 4-Jul-2026', 'Mattot+Masei 11-Jul-2026'], at: 6 };
// b189-2-picker.png: Pesach to Sh'lach 2026 (the B'midbar book header left out)
const EMOR: Row = { iso: '2026-05-02', label: 'Emor', cycle: 0,
  shown: [['Torah readings (Emor)', 'Shabbat', "Shabbat afternoon (B'har)", 'Weekday'], ['Haftarah readings (Emor)', 'Haftarah']],
  around: ['Pesach 2-Apr-2026 > 9-Apr-2026', "Sh'mini 11-Apr-2026", 'Rosh Chodesh Iyyar 17-Apr-2026/18-Apr-2026', "Tazria+M'tzora 18-Apr-2026",
    "Acharei+K'doshim 25-Apr-2026", 'Emor 2-May-2026', "B'har+B'chukotai 9-May-2026", "B'midbar 16-May-2026", 'Rosh Chodesh Sivan 17-May-2026',
    'Shavuot 22-May-2026/23-May-2026', 'Nasso 30-May-2026', "B'ha'alotcha 6-Jun-2026", "Sh'lach 13-Jun-2026"], at: 5 };
// b189-3-picker.png: Ki Tissa to B'har+B'chukotai 2026 (the Vayikra book header left out)
const VAYIKRA: Row = { iso: '2026-03-21', label: 'Vayikra', cycle: 0,
  shown: [['Torah readings (Vayikra)', 'Shabbat', 'Shabbat afternoon (Tzav)', 'Weekday'], ['Haftarah readings (Vayikra)', 'Haftarah']],
  around: ['Ki Tissa 7-Mar-2026', "Vayakhel+P'kudei 14-Mar-2026", 'Rosh Chodesh Nisan 19-Mar-2026', 'Vayikra 21-Mar-2026', 'Tzav 28-Mar-2026',
    'Pesach 2-Apr-2026 > 9-Apr-2026', "Sh'mini 11-Apr-2026", 'Rosh Chodesh Iyyar 17-Apr-2026/18-Apr-2026', "Tazria+M'tzora 18-Apr-2026",
    "Acharei+K'doshim 25-Apr-2026", 'Emor 2-May-2026', "B'har+B'chukotai 9-May-2026"], at: 3 };
const ROWS = [SHLACH, EMOR, VAYIKRA];
const RANGE_EXTRA = (rs: string[]) => {
  expect(rs[0]).toBe('Vayeitzei 29-Nov-2025');
};

const SHLACH_R = ['NUM13:1-13:20', 'NUM13:21-14:7', 'NUM14:8-14:25', 'NUM14:26-15:7', 'NUM15:8-15:16', 'NUM15:17-15:26', 'NUM15:27-15:41', 'NUM15:37-15:41'];
const EMOR_R = ['LEV21:1-21:15', 'LEV21:16-22:16', 'LEV22:17-22:33', 'LEV23:1-23:22', 'LEV23:23-23:32', 'LEV23:33-23:44', 'LEV24:1-24:23', 'LEV24:21-24:23'];
const VAYIKRA_R = ['LEV1:1-1:13', 'LEV1:14-2:6', 'LEV2:7-2:16', 'LEV3:1-3:17', 'LEV4:1-4:26', 'LEV4:27-5:10', 'LEV5:11-5:26', 'LEV5:24-5:26'];
const CASES: Case[] = [
  shabbat('1-shlach', 'b189-1-shlach-cm.txt', SHLACH, SHLACH_R, "Sh'lach",
    [254148, 6509, 124, '7625ffb098e59d16521e43af306dae0df8ce53c72030d922664d871c85f4aa03'],
    [{ text: 'Shabbat', iso: '2026-06-06', label: "B'ha'alotcha" }, { text: 'Shabbat', iso: '2026-06-20', label: 'Korach' }]),
  shabbat('2-emor', 'b189-2-emor-cm.txt', EMOR, EMOR_R, 'Emor',
    [259466, 6640, 127, '0d0bd457190cde092985147944e7dae7ae326651e7bd3dac5d4bcf2e796fb0cd'],
    [{ text: 'Shabbat', iso: '2026-04-25', label: "Acharei+K'doshim" }, { text: 'Shabbat', iso: '2026-05-09', label: "B'har+B'chukotai" }]),
  shabbat('3-vayikra', 'b189-3-vayikra-cm.txt', VAYIKRA, VAYIKRA_R, 'Vayikra',
    [270790, 6929, 114, 'e906f935c4af13f29bbca84c3e8b2e41f891ca9d4246ba3d8ec0c544215ad433'],
    [{ text: 'Shabbat HaChodesh', iso: '2026-03-14', label: "Vayakhel+P'kudei" }, { text: 'Shabbat', iso: '2026-03-28', label: 'Tzav' }]),
];
/** item 4, the custom range: Rishon LEV5:10-5:11 (b189-4-dialog.png), which joins two verses Vayikra's captured line (item 3) splits
 *  at a tab end (Shishi LEV4:27-5:10 | Shvii LEV5:11-5:26); red: ranges a verse longer or shorter */
const CUSTOM = { k: '4-custom-lev5_10-11', f: 'b189-4-custom-lev5_10-11-cm.txt', bytes: 6943, last: 184, ends: 2,
  sha: 'b2904bd50b8e1fbdf12c14063d867be105bcb51ef4120a2ef39dd67e7a575d77', range: ['LEV', 5, 10, 5, 11] as [string, number, number, number, number],
  others: ['LEV5:10-5:12', 'LEV5:9-5:11', 'LEV5:10-5:10', 'LEV5:11-5:11'] };
/** The classic Custom readings form's Open, unnamed, type Torah, Rishon only (b189-4-dialog.png). */
const custom = (range: string): SedrotOption => customCatalog([openedName({ name: '', type: 'torah', slots: { KOHEN: range } })], db)[0].options[0];
/** neighbour lines that are reference goldens themselves: ours sings each byte for byte in Common Melody (a second, independent anchor) */
const GOLDEN_NEIGHBOURS: [string, Other, string][] = [
  ['1-shlach', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b158-1-shlach-triennial-1-cm.txt'],
  ['1-shlach', { text: 'Shabbat Triennial year 2', cycle: 2 }, 'b172-3-shlach-triennial-2-cm.txt'],
  ['1-shlach', { text: 'Shabbat Triennial year 3', cycle: 3 }, 'b157-3-shlach-triennial-3-cm.txt'],
  ['1-shlach', { text: 'Shabbat afternoon (Korach)' }, 'b134-3-shlach-afternoon-korach-cm.txt'],
  ['1-shlach', { text: 'Weekday' }, 'b80-1-bhaalotcha-pm.txt'],
  ['1-shlach', { text: 'Shabbat', iso: '2026-06-20', label: 'Korach' }, 'b171-4-korach-shabbat-cm.txt'],
  ['2-emor', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b161-4-emor-triennial-1-cm.txt'],
  ['2-emor', { text: 'Shabbat Triennial year 2', cycle: 2 }, 'b165-2-emor-triennial-2-cm.txt'],
  ['2-emor', { text: 'Shabbat Triennial year 3', cycle: 3 }, 'b168-3-emor-triennial-3-cm.txt'],
  ['2-emor', { text: "Shabbat afternoon (B'har)" }, 'b130-4-emor-afternoon-bhar-cm.txt'],
  ['2-emor', { text: 'Weekday' }, 'b130-3-acharei-kdoshim-afternoon-emor-cm.txt'],
  ['2-emor', { text: 'Shabbat', iso: '2026-04-25', label: "Acharei+K'doshim" }, 'b182-2-acharei-kdoshim-cm.txt'],
  ['2-emor', { text: 'Shabbat', iso: '2026-05-09', label: "B'har+B'chukotai" }, 'b157-2-bhar-bchukotai-shabbat-cm.txt'],
  ['3-vayikra', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b155-1-vayikra-triennial-1-cm.txt'],
  ['3-vayikra', { text: 'Shabbat Triennial year 2', cycle: 2 }, 'b171-2-vayikra-triennial-2-cm.txt'],
  ['3-vayikra', { text: 'Shabbat Triennial year 3', cycle: 3 }, 'b166-3-vayikra-triennial-3-cm.txt'],
  ['3-vayikra', { text: 'Shabbat afternoon (Tzav)' }, 'b78-8-vayikra-pm.txt'],
  ['3-vayikra', { text: 'Weekday' }, 'b75-2-vayakhel-pkudei-pm.txt'],
  ['3-vayikra', { text: 'Shabbat', iso: '2026-03-28', label: 'Tzav' }, 'b186-6-tzav-cm.txt'],
];
/** the captured lines as reference goldens in another melody: ours sings each byte for byte there */
const STYLE_GOLDENS: [string, Other, string, string][] = [
  ['1-shlach', { text: 'Shabbat' }, IDELSOHN, 'b100-1-shlach-shabbat.txt'],
  ['2-emor', { text: 'Shabbat' }, IDELSOHN, 'b100-2-emor-shabbat.txt'],
  ['3-vayikra', { text: 'Shabbat' }, IDELSOHN, 'b86-5-vayikra.txt'],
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
describe(`${TITLE}: the custom range`, () => {
  const c = CUSTOM, range = slotText(...c.range);
  it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
    const g = golden(c.f), m = splitMarks(g).marks;
    expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
    expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
    expect(verseEnds(g)).toBe(c.ends);
  });
  it('the custom dialog (b189-4-dialog.png): type Torah, the eight slots, Rishon LEV5:10-5:11 and nothing else; opened as "Customized reading" with one tab (b189-4-opened.png)', () => {
    expect(CUSTOM_TYPES.map((t) => t.label)).toEqual(['Torah', 'Haftarah', 'Megillah', 'High Holidays Torah']);
    expect(customType('torah').slots.map((s) => s.label)).toEqual(['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', 'Shvii', 'Maftir']);
    expect(range).toBe('LEV5:10-5:11');
    expect(rangeProblem(db, 'torah', range)).toBeNull();
    expect(openedName({ name: '', type: 'torah', slots: { KOHEN: range } }).name).toBe(UNSAVED_TITLE);
    expect(UNSAVED_TITLE).toBe('Customized reading');
    const o = custom(range);
    expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).toEqual(['KOHEN=LEV5:10-5:11']);
    expect(tabParts(o).map((t) => t.label)).toEqual(['Rishon']);
    expect(tabParts(o).map((t) => tabLabel(t.range))).toEqual(['Lev. 5:10-5:11']);
    expect(styleOf(o).name.trim()).toBe(CM);
    expect(melodyRowTypes(o)).toEqual({ melody: 'Torah', aux: null });
    // the range is the one Vayikra's captured line splits at a tab end: Shishi ends at 5:10, Shvii starts at 5:11
    expect(VAYIKRA_R[5].endsWith('-5:10') && VAYIKRA_R[6].startsWith('LEV5:11-')).toBe(true);
  });
  it(`BYTE GATE: ${c.k}`, () => {
    const o = play(custom(range)), g = golden(c.f);
    expect(report(o, g)).toBe('byte-identical');
    expect(o).toBe(g);
  });
  it('red: the custom golden against another melody, or a range a verse longer or shorter, is not byte-identical; and a one-byte change goes red', () => {
    const o = custom(range), g = golden(c.f);
    for (const other of [SPIRO, BINDER]) {
      const s = styleOf(o, other);
      expect(s.name.trim()).toBe(other);
      expect(play(o, s) === g, other).toBe(false);
    }
    for (const r of c.others) expect(play(custom(r)) === g, r).toBe(false);
    const call = play(o), at = call.length >> 1;
    const flipped = call.slice(0, at) + (call[at] === 'A' ? 'B' : 'A') + call.slice(at + 1);
    expect(report(call, g)).toBe('byte-identical');
    expect(report(flipped, g)).not.toBe('byte-identical');
  });
  it('positive control: the custom golden is no older golden and none of the Annual goldens', () => {
    const g = golden(c.f);
    for (const x of CASES) expect(golden(x.f) === g).toBe(false);
    for (const f of fs.readdirSync(evidenceDir).filter((x) => x.endsWith('.txt') && x !== c.f)) {
      if (fs.statSync(path.join(evidenceDir, f)).size !== c.bytes) continue;
      expect(golden(f) === g, f).toBe(false);
    }
  });
}, 600000);
