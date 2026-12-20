// THE b190 GATE (reference batch 190, reference #53625, 2026-12-19: tt-handoff/shots/b190/README.txt, SHA256SUMS verified (26 files);
// copies in tests/fixtures/golden/b190-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in
// "Ashkenazic - Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is
// Verified in Common Melody too. TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab
// ticked, toolbar Play from the first tab's w1 to the end, one speak call each. All readings, Diaspora, the default range
// 29-Nov.-2025..8-Jan.-2028 (range-ref-default-19dec.png; range-b190-N.png pixel-identical before each pick). CAPTURE DAY
// 2026-12-19 (08:12-10:35 UTC; pinned, not the clock). Each item is opened from the picker row and line *-picker.png shows
// (rowOptions, Details = our tabs, *-top.png = the tab row).
//   1  Bo 24-Jan-2026 (Annual) "Shabbat" (Exo 10:1-13:16, Maftir 13:14-16)                 269,683 B  marks 0..6898
//   2  Lech L'cha 24-Oct-2026 (Annual) "Shabbat" (Gen 12:1-17:27, Maftir 17:24-27)          270,645 B  marks 0..6927
//   3  B'shalach 31-Jan-2026 (Annual) "Shabbat" (Exo 13:17-17:16, Maftir 17:14-16)          276,424 B  marks 0..7088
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
const TITLE = "b190: phase 2, three Annual readings whole in Common Melody (Bo 2026, Lech L'cha 2026, B'shalach 2026)";
// b190-1-picker.png and b190-3-picker.png: Sh'mot to Vayakhel+P'kudei 2026 (the Sh'mot book header left out)
const EXODUS_ROWS = ["Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026", 'Rosh Chodesh Shevat 19-Jan-2026', 'Bo 24-Jan-2026', "B'shalach 31-Jan-2026", 'Yitro 7-Feb-2026',
  'Mishpatim 14-Feb-2026', 'Rosh Chodesh Adar 17-Feb-2026/18-Feb-2026', "T'rumah 21-Feb-2026", "T'tzaveh 28-Feb-2026", 'Fast of Esther 2-Mar-2026',
  'Purim 3-Mar-2026', 'Ki Tissa 7-Mar-2026', "Vayakhel+P'kudei 14-Mar-2026"];
const BO: Row = { iso: '2026-01-24', label: 'Bo', cycle: 0,
  shown: [['Torah readings (Bo)', 'Shabbat', "Shabbat afternoon (B'shalach)", 'Weekday'], ['Haftarah readings (Bo)', 'Haftarah']],
  around: EXODUS_ROWS, at: 3 };
// b190-2-picker.png: V'zot Hab'rachah 2026 to Tol'dot 2026 (the B'reisheet book header left out)
const LECHLCHA: Row = { iso: '2026-10-24', label: "Lech L'cha", cycle: 0,
  shown: [["Torah readings (Lech L'cha)", 'Shabbat', 'Shabbat afternoon (Vayeira)', 'Weekday'], ["Haftarah readings (Lech L'cha)", 'Haftarah']],
  around: ["V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026", 'Sukkot 26-Sep-2026 > 1-Oct-2026', 'Hoshana Rabbah 2-Oct-2026', "Sh'mini Atzeret 3-Oct-2026",
    'Simchat Torah 4-Oct-2026', "B'reisheet 10-Oct-2026", 'Rosh Chodesh Heshvan 11-Oct-2026/12-Oct-2026', 'Noach 17-Oct-2026', "Lech L'cha 24-Oct-2026",
    'Vayeira 31-Oct-2026', 'Chayei Sarah 7-Nov-2026', 'Rosh Chodesh Kislev 10-Nov-2026/11-Nov-2026', "Tol'dot 14-Nov-2026"], at: 8 };
const BSHALACH: Row = { iso: '2026-01-31', label: "B'shalach", cycle: 0,
  shown: [["Torah readings (B'shalach)", 'Shabbat', 'Shabbat afternoon (Yitro)', 'Weekday'], ["Haftarah readings (B'shalach)", 'Haftarah: Ashkenazim', 'Haftarah: Sephardim']],
  around: EXODUS_ROWS, at: 4 };
const ROWS = [BO, LECHLCHA, BSHALACH];
const RANGE_EXTRA = (rs: string[]) => {
  expect(rs[0]).toBe('Vayeitzei 29-Nov-2025');
};

const BO_R = ['EXO10:1-10:11', 'EXO10:12-10:23', 'EXO10:24-11:3', 'EXO11:4-12:20', 'EXO12:21-12:28', 'EXO12:29-12:51', 'EXO13:1-13:16', 'EXO13:14-13:16'];
const LECHLCHA_R = ['GEN12:1-12:13', 'GEN12:14-13:4', 'GEN13:5-13:18', 'GEN14:1-14:20', 'GEN14:21-15:6', 'GEN15:7-17:6', 'GEN17:7-17:27', 'GEN17:24-17:27'];
const BSHALACH_R = ['EXO13:17-14:8', 'EXO14:9-14:14', 'EXO14:15-14:25', 'EXO14:26-15:26', 'EXO15:27-16:10', 'EXO16:11-16:36', 'EXO17:1-17:16', 'EXO17:14-17:16'];
const CASES: Case[] = [
  shabbat('1-bo', 'b190-1-bo-cm.txt', BO, BO_R, 'Bo',
    [269683, 6898, 109, 'aedd4505ded26afd76bc70bbdd2d0fb3d6a43078e8536d9006dbf6ade5f3a931'],
    [{ text: 'Shabbat', iso: '2026-01-17', label: "Va'eira" }, { text: 'Shabbat', iso: '2026-01-31', label: "B'shalach" }]),
  shabbat('2-lech-lcha', 'b190-2-lech-lcha-cm.txt', LECHLCHA, LECHLCHA_R, "Lech L'cha",
    [270645, 6927, 130, 'c338b55913fc1b721d6a2bea9c51050112e0a4277b313b1a4612b97e49c20fce'],
    [{ text: 'Shabbat', iso: '2026-10-17', label: 'Noach' }, { text: 'Shabbat', iso: '2026-10-31', label: 'Vayeira' }]),
  shabbat('3-bshalach', 'b190-3-bshalach-cm.txt', BSHALACH, BSHALACH_R, "B'shalach",
    [276424, 7088, 119, 'a278a59ebe9f5d25f80a5a9732fbcca6d866b8f7ee50469dd81693e571429dd9'],
    [{ text: 'Shabbat', iso: '2026-01-24', label: 'Bo' }, { text: 'Shabbat', iso: '2026-02-07', label: 'Yitro' }]),
];
/** neighbour lines that are reference goldens themselves: ours sings each byte for byte in Common Melody (a second, independent anchor) */
const GOLDEN_NEIGHBOURS: [string, Other, string][] = [
  ['1-bo', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b164-4-bo-triennial-1-cm.txt'],
  ['1-bo', { text: 'Shabbat Triennial year 2', cycle: 2 }, 'b167-4-bo-triennial-2-cm.txt'],
  ['1-bo', { text: "Shabbat afternoon (B'shalach)" }, 'b135-1-bo-afternoon-bshalach-cm.txt'],
  ['1-bo', { text: 'Weekday' }, 'b80-7-vaeira-pm.txt'],
  ['1-bo', { text: 'Shabbat', iso: '2026-01-31', label: "B'shalach" }, 'b190-3-bshalach-cm.txt'],
  ['2-lech-lcha', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b159-4-lech-lcha-triennial-1-cm.txt'],
  ['2-lech-lcha', { text: 'Shabbat Triennial year 2', cycle: 2 }, 'b170-2-lech-lcha-triennial-2-cm.txt'],
  ['2-lech-lcha', { text: 'Shabbat Triennial year 3', cycle: 3 }, 'b169-3-lech-lcha-triennial-3-cm.txt'],
  ['2-lech-lcha', { text: 'Shabbat afternoon (Vayeira)' }, 'b79-9-lech-lcha-pm.txt'],
  ['2-lech-lcha', { text: 'Weekday' }, 'b79-6-noach-pm.txt'],
  ['3-bshalach', { text: 'Shabbat Triennial year 2', cycle: 2 }, 'b179-3-bshalach-triennial-2-cm.txt'],
  ['3-bshalach', { text: 'Shabbat Triennial year 3', cycle: 3 }, 'b184-2-bshalach-triennial-3-cm.txt'],
  ['3-bshalach', { text: 'Shabbat afternoon (Yitro)' }, 'b134-1-bshalach-afternoon-yitro-cm.txt'],
  ['3-bshalach', { text: 'Weekday' }, 'b135-1-bo-afternoon-bshalach-cm.txt'],
  ['3-bshalach', { text: 'Shabbat', iso: '2026-01-24', label: 'Bo' }, 'b190-1-bo-cm.txt'],
  ['3-bshalach', { text: 'Shabbat', iso: '2026-02-07', label: 'Yitro' }, 'b155-4-yitro-shabbat-cm.txt'],
];
/** the captured lines as reference goldens in another melody: ours sings each byte for byte there */
const STYLE_GOLDENS: [string, Other, string, string][] = [
  ['1-bo', { text: 'Shabbat' }, IDELSOHN, 'b102-1-bo-shabbat.txt'],
  ['2-lech-lcha', { text: 'Shabbat' }, IDELSOHN, 'b103-1-lechlecha-shabbat.txt'],
  ['3-bshalach', { text: 'Shabbat' }, IDELSOHN, 'b85-3-bshalach.txt'],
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
