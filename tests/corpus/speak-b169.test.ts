// THE b169 GATE (reference batch 169, reference #53472, 2026-12-17: tt-handoff/shots/b169/README.txt, SHA256SUMS verified (29 files);
// copies in tests/fixtures/golden/b169-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in
// "Ashkenazic - Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is
// Verified in Common Melody too. TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab
// ticked, toolbar Play from the first tab's w1 to the end, one speak call each. All readings, Diaspora, the default range
// 27-Nov.-2025..6-Jan.-2028. CAPTURE DAY 2026-12-17 (pinned, not the clock). Triennial items: the row selected first, then
// the cycle dropdown. Each item is opened from the picker row and line *-picker.png shows (rowOptions, Details = our tabs,
// *-top.png = the tab row).
//   1  Sh'mot 10-Jan-2026 (Triennial year 1) "Shabbat Triennial year 1" (Exo 1:1-2:25, Maftir 2:23-25)
//                                                                                                    97,779 B  marks 0..2505
//   2  Korach 20-Jun-2026 (Triennial year 2) "Shabbat Triennial year 2" (Num 16:20-17:24, Shvii and Maftir 17:21-24)
//                                                                                                    99,161 B  marks 0..2555
//   3  Lech L'cha 24-Oct-2026 (Triennial year 3) "Shabbat Triennial year 3" (Gen 16:1-17:27, Shvii and Maftir 17:24-27)
//                                                                                                    98,854 B  marks 0..2554
//   4  Eikev 1-Aug-2026 (Triennial year 3) "Shabbat Triennial year 3" (Deu 10:12-11:25, Shvii and Maftir 11:22-25)
//                                                                                                   102,151 B  marks 0..2624
// Results: docs/OBSERVED.md "reference batch 169".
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
  const r = readerChant(db, o, tabParts(o)[0].key, {}, playSpan({ kind: 'play' }, null, [], 0), style, DEFAULT_PREFS, null);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
const verseEnds = (s: string) => (s.match(/\.\]/g) ?? []).length;

const DAY = '2026-12-17';
const RANGE0 = '27-Nov.-2025..6-Jan.-2028';
/** A picker shot: the row and its cycle, its lines (`shown`), and the left list's rows (`around`, the row at `at`; book
 *  headers left out). */
type Row = { iso: string; label: string; cycle: Cycle; shown: string[][]; around: string[]; at: number };
// b169-1-picker.png: Sh'mot to Vayakhel+P'kudei 2026
const SHMOT: Row = { iso: '2026-01-10', label: "Sh'mot", cycle: 1,
  shown: [["Torah readings (Sh'mot)", 'Shabbat Triennial year 1', "Shabbat afternoon (Va'eira)", 'Weekday'],
    ["Haftarah readings (Sh'mot)", 'Haftarah: Ashkenazim', 'Haftarah: Sephardim']],
  around: ["Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026", 'Rosh Chodesh Shevat 19-Jan-2026', 'Bo 24-Jan-2026', "B'shalach 31-Jan-2026", 'Yitro 7-Feb-2026',
    'Mishpatim 14-Feb-2026', 'Rosh Chodesh Adar 17-Feb-2026/18-Feb-2026', "T'rumah 21-Feb-2026", "T'tzaveh 28-Feb-2026", 'Fast of Esther 2-Mar-2026',
    'Purim 3-Mar-2026', 'Ki Tissa 7-Mar-2026', "Vayakhel+P'kudei 14-Mar-2026"], at: 0 };
// b169-2-picker.png: B'har+B'chukotai to Mattot+Masei 2026 (B'midbar's book header left out)
const KORACH: Row = { iso: '2026-06-20', label: 'Korach', cycle: 2,
  shown: [['Torah readings (Korach)', 'Shabbat Triennial year 2', 'Shabbat afternoon (Chukkat)', 'Weekday'], ['Haftarah readings (Korach)', 'Haftarah']],
  around: ["B'har+B'chukotai 9-May-2026", "B'midbar 16-May-2026", 'Rosh Chodesh Sivan 17-May-2026', 'Shavuot 22-May-2026/23-May-2026', 'Nasso 30-May-2026',
    "B'ha'alotcha 6-Jun-2026", "Sh'lach 13-Jun-2026", 'Rosh Chodesh Tammuz 15-Jun-2026/16-Jun-2026', 'Korach 20-Jun-2026', 'Chukkat+Balak 27-Jun-2026',
    'Fast of Tammuz 2-Jul-2026', 'Pinchas 4-Jul-2026', 'Mattot+Masei 11-Jul-2026'], at: 8 };
// b169-3-picker.png: V'zot Hab'rachah to Tol'dot 2026 (B'reisheet's book header left out)
const LECH: Row = { iso: '2026-10-24', label: "Lech L'cha", cycle: 3,
  shown: [["Torah readings (Lech L'cha)", 'Shabbat Triennial year 3', 'Shabbat afternoon (Vayeira)', 'Weekday'], ["Haftarah readings (Lech L'cha)", 'Haftarah']],
  around: ["V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026", 'Sukkot 26-Sep-2026 > 1-Oct-2026', 'Hoshana Rabbah 2-Oct-2026', "Sh'mini Atzeret 3-Oct-2026",
    'Simchat Torah 4-Oct-2026', "B'reisheet 10-Oct-2026", 'Rosh Chodesh Heshvan 11-Oct-2026/12-Oct-2026', 'Noach 17-Oct-2026', "Lech L'cha 24-Oct-2026",
    'Vayeira 31-Oct-2026', 'Chayei Sarah 7-Nov-2026', 'Rosh Chodesh Kislev 10-Nov-2026/11-Nov-2026', "Tol'dot 14-Nov-2026"], at: 8 };
// b169-4-picker.png: Va'etchanan to Sukkot 2026
const EIKEV: Row = { iso: '2026-08-01', label: 'Eikev', cycle: 3,
  shown: [['Torah readings (Eikev)', 'Shabbat Triennial year 3', "Shabbat afternoon (R'eh)", 'Weekday'], ['Haftarah readings (Eikev)', 'Haftarah']],
  around: ["Va'etchanan 25-Jul-2026", 'Eikev 1-Aug-2026', "R'eh 8-Aug-2026", 'Rosh Chodesh Elul 13-Aug-2026/14-Aug-2026', 'Shoftim 15-Aug-2026',
    'Ki Teitzei 22-Aug-2026', 'Ki Tavo 29-Aug-2026', 'Nitzavim+Vayeilech 5-Sep-2026', 'Rosh Hashanah 12-Sep-2026/13-Sep-2026', 'Fast of Gedalia 14-Sep-2026',
    "Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026', "V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026", 'Sukkot 26-Sep-2026 > 1-Oct-2026'], at: 1 };
const ROWS = [SHMOT, KORACH, LECH, EIKEV];

/** A line to sing instead: of the same row on another cycle, or of another row. */
type Other = { text: string; cycle?: Cycle; iso?: string; label?: string };
type Case = { k: string; f: string; bytes: number; last: number; ends: number; sha: string; tabs: string[]; labels: string[]; top: string[];
  row: Row; text: string; details: string[]; neighbours: Other[] };
const SEVEN = ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir'];
const RULE = '---------------------';
const det = (head: string, ranges: string[], names = ['Kohen', 'Levi', 'Shlishi', 'Revii', 'Chamishi', 'Shishi', 'Shvii', 'Maftir']) =>
  [head, 'Torah', RULE, ...ranges.map((r, i) => `${names[i]}: ${r}`)];
const tabs = (rs: string[], keys = ['KOHEN', 'LEVI', 'SHLISHI', 'REVII', 'CHAMISHI', 'SHISHI', 'SHVII', 'MAFTIR']) => rs.map((r, i) => `${keys[i]}=${r}`);
const top = (book: string, rs: string[]) => rs.map((r) => { const [a, b] = r.replace(/^[A-Z]+/, '').split('-'); return `${book}. ${a}-${b}`; });
const SHM_R = ['EXO1:1-1:7', 'EXO1:8-1:12', 'EXO1:13-1:17', 'EXO1:18-1:22', 'EXO2:1-2:10', 'EXO2:11-2:15', 'EXO2:16-2:25', 'EXO2:23-2:25'];
const KOR_R = ['NUM16:20-16:27', 'NUM16:28-16:35', 'NUM17:1-17:5', 'NUM17:6-17:8', 'NUM17:9-17:15', 'NUM17:16-17:20', 'NUM17:21-17:24', 'NUM17:21-17:24'];
const LEC_R = ['GEN16:1-16:6', 'GEN16:7-16:9', 'GEN16:10-16:16', 'GEN17:1-17:6', 'GEN17:7-17:17', 'GEN17:18-17:23', 'GEN17:24-17:27', 'GEN17:24-17:27'];
const EIK_R = ['DEU10:12-10:15', 'DEU10:16-10:22', 'DEU11:1-11:9', 'DEU11:10-11:12', 'DEU11:13-11:15', 'DEU11:16-11:21', 'DEU11:22-11:25', 'DEU11:22-11:25'];
const CASES: Case[] = [
  { k: '1-shmot-triennial-1', f: 'b169-1-shmot-triennial-1-cm.txt', bytes: 97779, last: 2505, ends: 50,
    sha: 'a16f769326ed2afb765f2575cf826ba6d4645b256f7410370412ff24fb193b1f', tabs: tabs(SHM_R), labels: SEVEN, top: top('Exo', SHM_R),
    row: SHMOT, text: 'Shabbat Triennial year 1', details: det("Sh'mot: Shabbat Triennial year 1", SHM_R),
    neighbours: [{ text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 1', iso: '2026-01-03', label: 'Vaychi' }, { text: 'Shabbat Triennial year 1', iso: '2026-01-17', label: "Va'eira" }] },
  { k: '2-korach-triennial-2', f: 'b169-2-korach-triennial-2-cm.txt', bytes: 99161, last: 2555, ends: 44,
    sha: 'c261fe38a8bf413b86f51e4005630803eb8e88ac7c21a7acff2e79f56a2eb1c3', tabs: tabs(KOR_R), labels: SEVEN, top: top('Num', KOR_R),
    row: KORACH, text: 'Shabbat Triennial year 2', details: det('Korach: Shabbat Triennial year 2', KOR_R),
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 2', iso: '2026-06-13', label: "Sh'lach" }, { text: 'Shabbat Triennial year 2', iso: '2026-06-27', label: 'Chukkat+Balak' }] },
  { k: '3-lech-lcha-triennial-3', f: 'b169-3-lech-lcha-triennial-3-cm.txt', bytes: 98854, last: 2554, ends: 47,
    sha: '2cd82d236214d39a1d93bd6ff5da44a9d6c037b69a9b5bf9910a9e75e4f1726b', tabs: tabs(LEC_R), labels: SEVEN, top: top('Gen', LEC_R),
    row: LECH, text: 'Shabbat Triennial year 3', details: det("Lech L'cha: Shabbat Triennial year 3", LEC_R),
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 3', iso: '2026-10-17', label: 'Noach' }, { text: 'Shabbat Triennial year 3', iso: '2026-10-31', label: 'Vayeira' }] },
  { k: '4-eikev-triennial-3', f: 'b169-4-eikev-triennial-3-cm.txt', bytes: 102151, last: 2624, ends: 40,
    sha: 'dca50933c6e8ee3bc354f65e52d02866915ba5c67e207613d3c535dbbee4d9ee', tabs: tabs(EIK_R), labels: SEVEN, top: top('Deu', EIK_R),
    row: EIKEV, text: 'Shabbat Triennial year 3', details: det('Eikev: Shabbat Triennial year 3', EIK_R),
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 3', iso: '2026-07-25', label: "Va'etchanan" }, { text: 'Shabbat Triennial year 3', iso: '2026-08-08', label: "R'eh" }] },
];
/** neighbour lines that are reference goldens themselves: ours sings each byte for byte (a second, independent anchor) */
const GOLDEN_NEIGHBOURS: [string, Other, string][] = [
  ['1-shmot-triennial-1', { text: 'Shabbat Triennial year 3', cycle: 3 }, 'b165-1-shmot-triennial-3-cm.txt'],
  ['1-shmot-triennial-1', { text: 'Shabbat Triennial year 1', iso: '2026-01-03', label: 'Vaychi' }, 'b152-3-vaychi-triennial-1-cm.txt'],
  ['1-shmot-triennial-1', { text: 'Shabbat Triennial year 1', iso: '2026-01-17', label: "Va'eira" }, 'b156-5-vaeira-triennial-1-cm.txt'],
  ['2-korach-triennial-2', { text: 'Shabbat Triennial year 3', cycle: 3 }, 'b167-5-korach-triennial-3-cm.txt'],
  ['3-lech-lcha-triennial-3', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b159-4-lech-lcha-triennial-1-cm.txt'],
  ['3-lech-lcha-triennial-3', { text: 'Shabbat Triennial year 3', iso: '2026-10-17', label: 'Noach' }, 'b150-1-noach-triennial-3-cm.txt'],
  ['3-lech-lcha-triennial-3', { text: 'Shabbat Triennial year 3', iso: '2026-10-31', label: 'Vayeira' }, 'b156-2-vayeira-triennial-3-cm.txt'],
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => line(c.row.iso, c.row.label, c.text, c.row.cycle);
const otherOf = (c: Case, n: Other) => line(n.iso ?? c.row.iso, n.label ?? c.row.label, n.text, n.cycle ?? c.row.cycle);
const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const rowsIn = (day: string) => { const r = pickerRange(absFromIso(day), 0, 'diaspora'); return pickerRows(r.from, r.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`); };
const groupsOf = (row: Row, cy: Cycle = row.cycle) => rowOf(row.iso, row.label, cy).groups.map((g) => [g.title, ...g.items.map((i) => i.label)]);
const linesOn = (row: Row, cy: Cycle) => rowOf(row.iso, row.label, cy).groups[0].items.map((i) => i.label);

describe('b169: phase 2, four Triennial readings whole in Common Melody', () => {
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
      // What you hear (b169-*-style.png): one melody box
      expect(melodyRowTypes(o), c.k).toEqual({ melody: 'Torah', aux: null });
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
  it('the range and rows each pick was made in, on capture day 2026-12-17 (pinned, not the clock)', () => {
    expect(lab(pickerRange(absFromIso(DAY), 0, 'diaspora'))).toBe(RANGE0);
    const rs = rowsIn(DAY);
    for (const row of ROWS) {
      const i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} ${row.iso}`).toEqual(row.around);
    }
    // red: the day before shows another default range
    expect(lab(pickerRange(absFromIso('2026-12-16'), 0, 'diaspora'))).toBe('26-Nov.-2025..5-Jan.-2028');
  });
  it('the cycle dropdown: each item\'s Triennial line exists only with its own year', () => {
    for (const c of CASES) {
      expect(linesOn(c.row, c.row.cycle)).toContain(c.text);
      for (const cy of ([0, 1, 2, 3] as const).filter((x) => x !== c.row.cycle)) expect(linesOn(c.row, cy), `${c.k} cycle ${cy}`).not.toContain(c.text);
    }
  });
  it('pinned equal: neighbour lines that are door goldens (b165-1, b152-3, b156-5, b167-5, b159-4, b150-1, b156-2) are sung byte for byte', () => {
    for (const [k, n, g] of GOLDEN_NEIGHBOURS) {
      const c = caseOf(k);
      expect(c.neighbours, k).toContainEqual(n);
      expect(report(play(otherOf(c, n)), golden(g)), `${k} vs ${g}`).toBe('byte-identical');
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
