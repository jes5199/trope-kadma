// THE b191 GATE (reference batch 191, reference #53640, 2026-12-19: tt-handoff/shots/b191/README.txt, SHA256SUMS verified (26 files);
// copies in tests/fixtures/golden/b191-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in
// "Ashkenazic - Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is
// Verified in Common Melody too. TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab
// ticked, toolbar Play from the first tab's w1 to the end, one speak call each. All readings, Diaspora, the default range
// 29-Nov.-2025..8-Jan.-2028 (range-ref-default-19dec.png; range-b191-N.png pixel-identical before each pick). CAPTURE DAY
// 2026-12-19 (10:37-13:10 UTC; pinned, not the clock). Each item is opened from the picker row and line *-picker.png shows
// (rowOptions, Details = our tabs, *-top.png = the tab row).
//   1  Va'eira 17-Jan-2026 (Annual) "Shabbat" (Exo 6:2-9:35, Maftir 9:33-35)                288,354 B  marks 0..7372
//   2  Sh'mot 10-Jan-2026 (Annual) "Shabbat" (Exo 1:1-6:1, Maftir 5:22-6:1)                  291,984 B  marks 0..7481
//   3  Ki Tavo 29-Aug-2026 (Annual) "Shabbat" (Deu 26:1-29:8, Maftir 29:6-8)                 298,090 B  marks 0..7652
// Results: docs/OBSERVED.md "reference batches 191 and 192".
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
const TITLE = "b191: phase 2, three Annual readings whole in Common Melody (Va'eira 2026, Sh'mot 2026, Ki Tavo 2026)";
// b191-1-picker.png and b191-2-picker.png: Sh'mot to Vayakhel+P'kudei 2026 (the Sh'mot book header left out)
const EXODUS_ROWS = ["Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026", 'Rosh Chodesh Shevat 19-Jan-2026', 'Bo 24-Jan-2026', "B'shalach 31-Jan-2026", 'Yitro 7-Feb-2026',
  'Mishpatim 14-Feb-2026', 'Rosh Chodesh Adar 17-Feb-2026/18-Feb-2026', "T'rumah 21-Feb-2026", "T'tzaveh 28-Feb-2026", 'Fast of Esther 2-Mar-2026',
  'Purim 3-Mar-2026', 'Ki Tissa 7-Mar-2026', "Vayakhel+P'kudei 14-Mar-2026"];
const VAEIRA: Row = { iso: '2026-01-17', label: "Va'eira", cycle: 0,
  shown: [["Torah readings (Va'eira)", 'Shabbat', 'Shabbat afternoon (Bo)', 'Weekday'], ["Haftarah readings (Va'eira)", 'Haftarah']],
  around: EXODUS_ROWS, at: 1 };
const SHMOT: Row = { iso: '2026-01-10', label: "Sh'mot", cycle: 0,
  shown: [["Torah readings (Sh'mot)", 'Shabbat', "Shabbat afternoon (Va'eira)", 'Weekday'], ["Haftarah readings (Sh'mot)", 'Haftarah: Ashkenazim', 'Haftarah: Sephardim']],
  around: EXODUS_ROWS, at: 0 };
// b191-3-picker.png: Va'etchanan to Sukkot 2026 (the D'varim book header left out)
const DEVARIM_ROWS = ["Va'etchanan 25-Jul-2026", 'Eikev 1-Aug-2026', "R'eh 8-Aug-2026", 'Rosh Chodesh Elul 13-Aug-2026/14-Aug-2026', 'Shoftim 15-Aug-2026',
  'Ki Teitzei 22-Aug-2026', 'Ki Tavo 29-Aug-2026', 'Nitzavim+Vayeilech 5-Sep-2026', 'Rosh Hashanah 12-Sep-2026/13-Sep-2026', 'Fast of Gedalia 14-Sep-2026',
  "Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026', "V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026", 'Sukkot 26-Sep-2026 > 1-Oct-2026'];
const KITAVO: Row = { iso: '2026-08-29', label: 'Ki Tavo', cycle: 0,
  shown: [['Torah readings (Ki Tavo)', 'Shabbat', 'Shabbat afternoon (Nitzavim)', 'Weekday'], ['Haftarah readings (Ki Tavo)', 'Haftarah']],
  around: DEVARIM_ROWS, at: 6 };
const ROWS = [VAEIRA, SHMOT, KITAVO];
/** Sh'mot's row is the range's ninth (Vayeitzei 29-Nov-2025 its first, as on every capture day of this range) */
const RANGE_EXTRA = (rs: string[]) => {
  expect(rs[0]).toBe('Vayeitzei 29-Nov-2025');
  expect(rs.indexOf("Sh'mot 10-Jan-2026")).toBe(8);
};

const VAEIRA_R = ['EXO6:2-6:13', 'EXO6:14-6:28', 'EXO6:29-7:7', 'EXO7:8-8:6', 'EXO8:7-8:18', 'EXO8:19-9:16', 'EXO9:17-9:35', 'EXO9:33-9:35'];
const SHMOT_R = ['EXO1:1-1:17', 'EXO1:18-2:10', 'EXO2:11-2:25', 'EXO3:1-3:15', 'EXO3:16-4:17', 'EXO4:18-4:31', 'EXO5:1-6:1', 'EXO5:22-6:1'];
const KITAVO_R = ['DEU26:1-26:11', 'DEU26:12-26:15', 'DEU26:16-26:19', 'DEU27:1-27:10', 'DEU27:11-28:6', 'DEU28:7-28:69', 'DEU29:1-29:8', 'DEU29:6-29:8'];
const CASES: Case[] = [
  shabbat('1-vaeira', 'b191-1-vaeira-cm.txt', VAEIRA, VAEIRA_R, "Va'eira",
    [288354, 7372, 124, '12aeafcd0466934af52eca8a7246619d7d27169bc1133bf2c1b4536f10b8e35a'],
    [{ text: 'Shabbat', iso: '2026-01-10', label: "Sh'mot" }, { text: 'Shabbat', iso: '2026-01-24', label: 'Bo' }]),
  shabbat('2-shmot', 'b191-2-shmot-cm.txt', SHMOT, SHMOT_R, "Sh'mot",
    [291984, 7481, 127, 'a56251e3291b1671f052d2534ad1e20588979323722f95aac23289d8d71861c5'],
    [{ text: 'Shabbat', iso: '2026-01-03', label: 'Vaychi' }, { text: 'Shabbat', iso: '2026-01-17', label: "Va'eira" }]),
  shabbat('3-ki-tavo', 'b191-3-ki-tavo-cm.txt', KITAVO, KITAVO_R, 'Ki Tavo',
    [298090, 7652, 125, '27ab23810054e60ebfe46357631151c486f611ca56f1279b6e306dbe14a0abe8'],
    [{ text: 'Shabbat', iso: '2026-08-22', label: 'Ki Teitzei' }, { text: 'Shabbat', iso: '2026-09-05', label: 'Nitzavim+Vayeilech' }]),
];
/** neighbour lines that are reference goldens themselves: ours sings each byte for byte in Common Melody (a second, independent anchor).
 *  Ki Tavo's afternoon line (Nitzavim) has no golden yet: a red only. */
const GOLDEN_NEIGHBOURS: [string, Other, string][] = [
  ['1-vaeira', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b156-5-vaeira-triennial-1-cm.txt'],
  ['1-vaeira', { text: 'Shabbat Triennial year 2', cycle: 2 }, 'b168-2-vaeira-triennial-2-cm.txt'],
  ['1-vaeira', { text: 'Shabbat Triennial year 3', cycle: 3 }, 'b177-3-vaeira-triennial-3-cm.txt'],
  ['1-vaeira', { text: 'Shabbat afternoon (Bo)' }, 'b80-7-vaeira-pm.txt'],
  ['1-vaeira', { text: 'Weekday' }, 'b133-7-shmot-afternoon-vaeira-cm.txt'],
  ['1-vaeira', { text: 'Shabbat', iso: '2026-01-10', label: "Sh'mot" }, 'b191-2-shmot-cm.txt'],
  ['1-vaeira', { text: 'Shabbat', iso: '2026-01-24', label: 'Bo' }, 'b190-1-bo-cm.txt'],
  ['2-shmot', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b169-1-shmot-triennial-1-cm.txt'],
  ['2-shmot', { text: 'Shabbat Triennial year 2', cycle: 2 }, 'b174-3-shmot-triennial-2-cm.txt'],
  ['2-shmot', { text: 'Shabbat Triennial year 3', cycle: 3 }, 'b165-1-shmot-triennial-3-cm.txt'],
  ['2-shmot', { text: "Shabbat afternoon (Va'eira)" }, 'b133-7-shmot-afternoon-vaeira-cm.txt'],
  ['2-shmot', { text: 'Weekday' }, 'b80-2-vaychi-pm.txt'],
  ['2-shmot', { text: 'Shabbat', iso: '2026-01-03', label: 'Vaychi' }, 'b184-1-vaychi-cm.txt'],
  ['2-shmot', { text: 'Shabbat', iso: '2026-01-17', label: "Va'eira" }, 'b191-1-vaeira-cm.txt'],
  ['3-ki-tavo', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b162-3-ki-tavo-triennial-1-cm.txt'],
  ['3-ki-tavo', { text: 'Shabbat Triennial year 2', cycle: 2 }, 'b167-3-ki-tavo-triennial-2-cm.txt'],
  ['3-ki-tavo', { text: 'Shabbat Triennial year 3', cycle: 3 }, 'b186-5-ki-tavo-triennial-3-cm.txt'],
  ['3-ki-tavo', { text: 'Weekday' }, 'b137-10-ki-teitzei-afternoon-kitavo-cm.txt'],
  ['3-ki-tavo', { text: 'Shabbat', iso: '2026-08-22', label: 'Ki Teitzei' }, 'b188-4-ki-teitzei-cm.txt'],
  ['3-ki-tavo', { text: 'Shabbat', iso: '2026-09-05', label: 'Nitzavim+Vayeilech' }, 'b186-4-nitzavim-vayeilech-cm.txt'],
];
/** the captured lines as reference goldens in another melody: ours sings each byte for byte there (Ki Tavo "Shabbat" has none) */
const STYLE_GOLDENS: [string, Other, string, string][] = [
  ['1-vaeira', { text: 'Shabbat' }, IDELSOHN, 'b105-3-vaeira-shabbat.txt'],
  ['2-shmot', { text: 'Shabbat' }, IDELSOHN, 'b106-4-shmot-shabbat.txt'],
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
