// THE b164 GATE (reference batch 164, reference #53450, 2026-12-16: tt-handoff/shots/b164/README.txt, SHA256SUMS verified (29 files);
// copies in tests/fixtures/golden/b164-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in
// "Ashkenazic - Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is
// Verified in Common Melody too. TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab
// ticked, toolbar Play from the first tab's w1 to the end, one speak call each. All readings, Diaspora, the default range
// 26-Nov.-2025..5-Jan.-2028. CAPTURE DAY 2026-12-16 (pinned, not the clock). Triennial items: the row selected first, then
// the cycle dropdown. Each item is opened from the picker row and line *-picker.png shows (rowOptions, Details = our tabs,
// *-top.png = the tab row).
//   1  Sh'mini 11-Apr-2026 (Triennial year 2) "Shabbat Triennial year 2" (Lev 10:12-11:32, Shvii and Maftir 11:29-32)
//                                                                                                    92,925 B  marks 0..2388
//   2  B'midbar 16-May-2026 (Triennial year 2) "Shabbat Triennial year 2" (Num 2:1-3:13, Maftir 3:11-13)
//                                                                                                    92,560 B  marks 0..2390
//   3  Vayigash 27-Dec-2025 (Triennial year 3) "Shabbat Triennial year 3" (Gen 46:28-47:27, Maftir 47:25-27)
//                                                                                                    93,774 B  marks 0..2409
//   4  Bo 24-Jan-2026 (Triennial year 1) "Shabbat Triennial year 1" (Exo 10:1-11:3, Shvii and Maftir 11:1-3)
//                                                                                                    93,203 B  marks 0..2406
// Results: docs/OBSERVED.md "reference batch 164".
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

const DAY = '2026-12-16';
const RANGE0 = '26-Nov.-2025..5-Jan.-2028';
/** A picker shot: the row and its cycle, its lines (`shown`), and the left list's rows (`around`, the row at `at`; book
 *  headers left out). */
type Row = { iso: string; label: string; cycle: Cycle; shown: string[][]; around: string[]; at: number };
// b164-1-picker.png: Pesach to Sh'lach 2026 (B'midbar's book header left out)
const SHMINI: Row = { iso: '2026-04-11', label: "Sh'mini", cycle: 2,
  shown: [["Torah readings (Sh'mini)", 'Shabbat Triennial year 2', 'Shabbat afternoon (Tazria)', 'Weekday'],
    ["Haftarah readings (Sh'mini)", 'Haftarah: Most Ashkenazim', 'Haftarah: Chabad and Sephardim']],
  around: ['Pesach 2-Apr-2026 > 9-Apr-2026', "Sh'mini 11-Apr-2026", 'Rosh Chodesh Iyyar 17-Apr-2026/18-Apr-2026', "Tazria+M'tzora 18-Apr-2026",
    "Acharei+K'doshim 25-Apr-2026", 'Emor 2-May-2026', "B'har+B'chukotai 9-May-2026", "B'midbar 16-May-2026", 'Rosh Chodesh Sivan 17-May-2026',
    'Shavuot 22-May-2026/23-May-2026', 'Nasso 30-May-2026', "B'ha'alotcha 6-Jun-2026", "Sh'lach 13-Jun-2026"], at: 1 };
// b164-2-picker.png: B'har+B'chukotai to Mattot+Masei 2026 (B'midbar's book header left out)
const BMIDBAR: Row = { iso: '2026-05-16', label: "B'midbar", cycle: 2,
  shown: [["Torah readings (B'midbar)", 'Shabbat Triennial year 2', 'Shabbat afternoon (Nasso: Num 4:21-4:33)', 'Shabbat afternoon (Nasso: Num 4:21-4:37)', 'Weekday'],
    ["Haftarah readings (B'midbar)", 'Haftarah: Shabbat Erev Rosh Chodesh']],
  around: ["B'har+B'chukotai 9-May-2026", "B'midbar 16-May-2026", 'Rosh Chodesh Sivan 17-May-2026', 'Shavuot 22-May-2026/23-May-2026', 'Nasso 30-May-2026',
    "B'ha'alotcha 6-Jun-2026", "Sh'lach 13-Jun-2026", 'Rosh Chodesh Tammuz 15-Jun-2026/16-Jun-2026', 'Korach 20-Jun-2026', 'Chukkat+Balak 27-Jun-2026',
    'Fast of Tammuz 2-Jul-2026', 'Pinchas 4-Jul-2026', 'Mattot+Masei 11-Jul-2026'], at: 1 };
// b164-3-picker.png: Vayeitzei 2025 to B'shalach 2026 (Sh'mot's book header left out)
const VAYIGASH: Row = { iso: '2025-12-27', label: 'Vayigash', cycle: 3,
  shown: [['Torah readings (Vayigash)', 'Shabbat Triennial year 3', 'Shabbat afternoon (Vaychi)', 'Weekday'], ['Haftarah readings (Vayigash)', 'Haftarah']],
  around: ['Vayeitzei 29-Nov-2025', 'Vayishlach 6-Dec-2025', 'Vayeishev 13-Dec-2025', 'Chanukah 15-Dec-2025 > 22-Dec-2025', 'Mikeitz 20-Dec-2025',
    'Vayigash 27-Dec-2025', 'Fast of Tevet 30-Dec-2025', 'Vaychi 3-Jan-2026', "Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026",
    'Rosh Chodesh Shevat 19-Jan-2026', 'Bo 24-Jan-2026', "B'shalach 31-Jan-2026"], at: 5 };
// b164-4-picker.png: Sh'mot to Vayakhel+P'kudei 2026
const BO: Row = { iso: '2026-01-24', label: 'Bo', cycle: 1,
  shown: [['Torah readings (Bo)', 'Shabbat Triennial year 1', "Shabbat afternoon (B'shalach)", 'Weekday'], ['Haftarah readings (Bo)', 'Haftarah']],
  around: ["Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026", 'Rosh Chodesh Shevat 19-Jan-2026', 'Bo 24-Jan-2026', "B'shalach 31-Jan-2026", 'Yitro 7-Feb-2026',
    'Mishpatim 14-Feb-2026', 'Rosh Chodesh Adar 17-Feb-2026/18-Feb-2026', "T'rumah 21-Feb-2026", "T'tzaveh 28-Feb-2026", 'Fast of Esther 2-Mar-2026',
    'Purim 3-Mar-2026', 'Ki Tissa 7-Mar-2026', "Vayakhel+P'kudei 14-Mar-2026"], at: 3 };
const ROWS = [SHMINI, BMIDBAR, VAYIGASH, BO];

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
const SHM_R = ['LEV10:12-10:15', 'LEV10:16-10:20', 'LEV11:1-11:8', 'LEV11:9-11:12', 'LEV11:13-11:19', 'LEV11:20-11:28', 'LEV11:29-11:32', 'LEV11:29-11:32'];
const BMI_R = ['NUM2:1-2:9', 'NUM2:10-2:16', 'NUM2:17-2:24', 'NUM2:25-2:31', 'NUM2:32-2:34', 'NUM3:1-3:4', 'NUM3:5-3:13', 'NUM3:11-3:13'];
const VAY_R = ['GEN46:28-46:30', 'GEN46:31-46:34', 'GEN47:1-47:6', 'GEN47:7-47:10', 'GEN47:11-47:19', 'GEN47:20-47:22', 'GEN47:23-47:27', 'GEN47:25-47:27'];
const BO_R = ['EXO10:1-10:3', 'EXO10:4-10:6', 'EXO10:7-10:11', 'EXO10:12-10:15', 'EXO10:16-10:23', 'EXO10:24-10:29', 'EXO11:1-11:3', 'EXO11:1-11:3'];
const CASES: Case[] = [
  { k: '1-shmini-triennial-2', f: 'b164-1-shmini-triennial-2-cm.txt', bytes: 92925, last: 2388, ends: 45,
    sha: '51cc2214411bbc66e186d695a57271d08c4e55cb18bc7785b046ca91d9fea4f6', tabs: tabs(SHM_R), labels: SEVEN, top: top('Lev', SHM_R),
    row: SHMINI, text: 'Shabbat Triennial year 2', details: det("Sh'mini: Shabbat Triennial year 2", SHM_R),
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 2', iso: '2026-03-28', label: 'Tzav' }, { text: 'Shabbat Triennial year 2: Shabbat Rosh Chodesh', iso: '2026-04-18', label: "Tazria+M'tzora" }] },
  { k: '2-bmidbar-triennial-2', f: 'b164-2-bmidbar-triennial-2-cm.txt', bytes: 92560, last: 2390, ends: 50,
    sha: 'f84b0c16c1b0fb4254d038f5a5d5171f80c9a3fb97ce5a7dbee2d458d31d2c45', tabs: tabs(BMI_R), labels: SEVEN, top: top('Num', BMI_R),
    row: BMIDBAR, text: 'Shabbat Triennial year 2', details: det("B'midbar: Shabbat Triennial year 2", BMI_R),
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 2', iso: '2026-05-09', label: "B'har+B'chukotai" }, { text: 'Shabbat Triennial year 2', iso: '2026-05-30', label: 'Nasso' }] },
  { k: '3-vayigash-triennial-3', f: 'b164-3-vayigash-triennial-3-cm.txt', bytes: 93774, last: 2409, ends: 37,
    sha: '588c15500d2bffc0f1f9e329f52453cfef108af8022482e144a04de75bf90487', tabs: tabs(VAY_R), labels: SEVEN, top: top('Gen', VAY_R),
    row: VAYIGASH, text: 'Shabbat Triennial year 3', details: det('Vayigash: Shabbat Triennial year 3', VAY_R),
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat', cycle: 0 },
      { text: '(Shabbat Mikeitz+Rosh Chodesh-Cycle 3) (Shvi\'i:Rosh Chodesh) Day 6', iso: '2025-12-20', label: 'Mikeitz' }, { text: 'Shabbat Triennial year 3', iso: '2026-01-03', label: 'Vaychi' }] },
  { k: '4-bo-triennial-1', f: 'b164-4-bo-triennial-1-cm.txt', bytes: 93203, last: 2406, ends: 35,
    sha: 'f12b319449133ac927bf656b49f3a25a471b5205a3e4be34bbe8e96ae745d040', tabs: tabs(BO_R), labels: SEVEN, top: top('Exo', BO_R),
    row: BO, text: 'Shabbat Triennial year 1', details: det('Bo: Shabbat Triennial year 1', BO_R),
    neighbours: [{ text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 1', iso: '2026-01-17', label: "Va'eira" }, { text: 'Shabbat Triennial year 1', iso: '2026-01-31', label: "B'shalach" }] },
];
/** neighbour lines that are reference goldens themselves: ours sings each byte for byte (a second, independent anchor) */
const GOLDEN_NEIGHBOURS: [string, Other, string][] = [
  ['1-shmini-triennial-2', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b160-4-shmini-triennial-1-cm.txt'],
  ['3-vayigash-triennial-3', { text: 'Shabbat Triennial year 2', cycle: 2 }, 'b148-3-vayigash-triennial-2-cm.txt'],
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => line(c.row.iso, c.row.label, c.text, c.row.cycle);
const otherOf = (c: Case, n: Other) => line(n.iso ?? c.row.iso, n.label ?? c.row.label, n.text, n.cycle ?? c.row.cycle);
const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const rowsIn = (day: string) => { const r = pickerRange(absFromIso(day), 0, 'diaspora'); return pickerRows(r.from, r.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`); };
const groupsOf = (row: Row, cy: Cycle = row.cycle) => rowOf(row.iso, row.label, cy).groups.map((g) => [g.title, ...g.items.map((i) => i.label)]);
const linesOn = (row: Row, cy: Cycle) => rowOf(row.iso, row.label, cy).groups[0].items.map((i) => i.label);

describe('b164: phase 2, four readings whole in Common Melody', () => {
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
      // What you hear (b164-*-style.png): one melody box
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
  it('the range and rows each pick was made in, on capture day 2026-12-16 (pinned, not the clock)', () => {
    expect(lab(pickerRange(absFromIso(DAY), 0, 'diaspora'))).toBe(RANGE0);
    const rs = rowsIn(DAY);
    for (const row of ROWS) {
      const i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} ${row.iso}`).toEqual(row.around);
    }
    // red: the day before shows another default range
    expect(lab(pickerRange(absFromIso('2026-12-15'), 0, 'diaspora'))).toBe('25-Nov.-2025..4-Jan.-2028');
  });
  it('the cycle dropdown: each item\'s Triennial line exists only with its own year', () => {
    for (const c of CASES) {
      expect(linesOn(c.row, c.row.cycle)).toContain(c.text);
      for (const cy of ([0, 1, 2, 3] as const).filter((x) => x !== c.row.cycle)) expect(linesOn(c.row, cy), `${c.k} cycle ${cy}`).not.toContain(c.text);
    }
  });
  it('pinned equal: neighbour lines that are door goldens (b160-4, b148-3) are sung byte for byte', () => {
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
