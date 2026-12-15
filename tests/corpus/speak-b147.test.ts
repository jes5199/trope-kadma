// THE b147 GATE (reference batch 147, reference #53169, 2026-12-14/15: tt-handoff/shots/b147/README.txt, SHA256SUMS verified (31 files);
// copies in tests/fixtures/golden/b147-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in
// "Ashkenazic - Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is
// Verified in Common Melody too. TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab
// ticked, toolbar Play from the first tab's w1 to the end, one speak call each. Diaspora, All Readings, Annual.
// CAPTURE DAYS (pinned, not the clock): the reference's clock passed midnight during the run. Items 1-3 were captured on
// 2026-12-14, item 4 on 2026-12-15. Item 1 in the range "- year" once from 2026-12-14 (range1.png: 7-Dec.-2024..16-Jan.-2027),
// item 2 "+ year" once (range2.png: 19-Dec.-2026..27-Jan.-2029), item 3 the default range of 2026-12-14
// (24-Nov.-2025..3-Jan.-2028), item 4 the default range of 2026-12-15 (25-Nov.-2025..4-Jan.-2028: a day later).
// All four are opened from the picker row and line *-picker.png shows (rowOptions, Details = our tabs, *-top.png = the tab row).
//   1  Mishpatim 22-Feb-2025 "Haftarah" (Jer 34:8-22, Jer 33:25-26)                       49,779 B  marks 0..1286
//   2  Chukkat 1-Jul-2028 "Shabbat" (Num 19:1-22:1 in seven, Maftir 21:34-22:1)         203,681 B  marks 0..5218
//   3  Vayeira 31-Oct-2026 "Haftarah: Sephardim and Frankfurt a.M." (2Ki 4:1-23)          48,105 B  marks 0..1242
//   4  Yitro 7-Feb-2026 "Haftarah: Most Ashkenazim" (Isa 6:1-7:6, Isa 9:5-6)              50,745 B  marks 0..1320
// Results: docs/OBSERVED.md "reference batch 147".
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

const DAY14 = '2026-12-14', DAY15 = '2026-12-15';
const RANGE0_14 = '24-Nov.-2025..3-Jan.-2028', RANGE0_15 = '25-Nov.-2025..4-Jan.-2028';
const RANGE_M1 = '7-Dec.-2024..16-Jan.-2027', RANGE_P1 = '19-Dec.-2026..27-Jan.-2029';
/** A picker shot: the capture day and range offset, the row, its lines, and the left list's rows (`around`, the row at `at`; book headers left out). */
type Row = { day: string; offset: number; range: string; iso: string; label: string; shown: string[][]; around: string[]; at: number };
// b147-1-picker.png: "- year" once, Bo to Rosh Chodesh Nisan 2025
const MISHPATIM: Row = { day: DAY14, offset: -1, range: RANGE_M1, iso: '2025-02-22', label: 'Mishpatim',
  shown: [['Torah readings (Mishpatim)', 'Shabbat', "Shabbat afternoon (T'rumah)", 'Weekday'], ['Haftarah readings (Mishpatim)', 'Haftarah']],
  around: ['Bo 1-Feb-2025', "B'shalach 8-Feb-2025", 'Yitro 15-Feb-2025', 'Mishpatim 22-Feb-2025', 'Rosh Chodesh Adar 28-Feb-2025/1-Mar-2025',
    "T'rumah 1-Mar-2025", "T'tzaveh 8-Mar-2025", 'Fast of Esther 13-Mar-2025', 'Purim 14-Mar-2025', 'Ki Tissa 15-Mar-2025',
    'Vayakhel 22-Mar-2025', "P'kudei 29-Mar-2025", 'Rosh Chodesh Nisan 30-Mar-2025'], at: 3 };
// b147-2-picker.png: "+ year" once, Korach to R'eh 2028
const CHUKKAT: Row = { day: DAY14, offset: 1, range: RANGE_P1, iso: '2028-07-01', label: 'Chukkat',
  shown: [['Torah readings (Chukkat)', 'Shabbat', 'Shabbat afternoon (Balak)', 'Weekday'], ['Haftarah readings (Chukkat)', 'Haftarah']],
  around: ['Korach 24-Jun-2028', 'Rosh Chodesh Tammuz 24-Jun-2028/25-Jun-2028', 'Chukkat 1-Jul-2028', 'Balak 8-Jul-2028', 'Fast of Tammuz 11-Jul-2028',
    'Pinchas 15-Jul-2028', 'Mattot+Masei 22-Jul-2028', 'Rosh Chodesh Av 24-Jul-2028', "D'varim 29-Jul-2028", "Tisha B'Av 1-Aug-2028",
    "Va'etchanan 5-Aug-2028", 'Eikev 12-Aug-2028', "R'eh 19-Aug-2028"], at: 2 };
// b147-3-picker.png: the default range of 2026-12-14, V'zot Hab'rachah to Tol'dot 2026
const VS = 'Haftarah: Sephardim and Frankfurt a.M.', VA = 'Haftarah: Most Ashkenazim';
const VAYEIRA: Row = { day: DAY14, offset: 0, range: RANGE0_14, iso: '2026-10-31', label: 'Vayeira',
  shown: [['Torah readings (Vayeira)', 'Shabbat', 'Shabbat afternoon (Chayei Sarah)', 'Weekday'], ['Haftarah readings (Vayeira)', VA, VS]],
  around: ["V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026", 'Sukkot 26-Sep-2026 > 1-Oct-2026', 'Hoshana Rabbah 2-Oct-2026',
    "Sh'mini Atzeret 3-Oct-2026", 'Simchat Torah 4-Oct-2026', "B'reisheet 10-Oct-2026", 'Rosh Chodesh Heshvan 11-Oct-2026/12-Oct-2026',
    'Noach 17-Oct-2026', "Lech L'cha 24-Oct-2026", 'Vayeira 31-Oct-2026', 'Chayei Sarah 7-Nov-2026', 'Rosh Chodesh Kislev 10-Nov-2026/11-Nov-2026',
    "Tol'dot 14-Nov-2026"], at: 9 };
// b147-4-picker.png: the default range of 2026-12-15, Sh'mot to Vayakhel+P'kudei 2026
const YITRO: Row = { day: DAY15, offset: 0, range: RANGE0_15, iso: '2026-02-07', label: 'Yitro',
  shown: [['Torah readings (Yitro)', 'Shabbat', 'Shabbat afternoon (Mishpatim)', 'Weekday'],
    ['Haftarah readings (Yitro)', 'Haftarah: Most Ashkenazim', 'Haftarah: Sephardim and Chabad']],
  around: ["Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026", 'Rosh Chodesh Shevat 19-Jan-2026', 'Bo 24-Jan-2026', "B'shalach 31-Jan-2026",
    'Yitro 7-Feb-2026', 'Mishpatim 14-Feb-2026', 'Rosh Chodesh Adar 17-Feb-2026/18-Feb-2026', "T'rumah 21-Feb-2026", "T'tzaveh 28-Feb-2026",
    'Fast of Esther 2-Mar-2026', 'Purim 3-Mar-2026', 'Ki Tissa 7-Mar-2026', "Vayakhel+P'kudei 14-Mar-2026"], at: 5 };
const ROWS = [MISHPATIM, CHUKKAT, VAYEIRA, YITRO];

type Case = { k: string; f: string; bytes: number; last: number; ends: number; sha: string; tabs: string[]; labels: string[];
  top: string[]; details: string[]; type: 'Torah' | 'Haftarah';
  /** its row and line, and a line of the same row to sing instead */
  row: Row; text: string; neighbour: string };
const SEVEN = ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir'];
const RULE = '---------------------';
const CASES: Case[] = [
  { k: '1-mishpatim-2025-haftarah', f: 'b147-1-mishpatim-2025-haftarah-cm.txt', bytes: 49779, last: 1286, ends: 17,
    sha: '152b02f289acfd7e306ef1a9544bc800de5fdfcb313de4c9e0a52acd6a6188e6', tabs: ['R1=JER34:8-34:22', 'R2=JER33:25-33:26'],
    labels: ['Section 1', 'Section 2'], top: ['Jer. 34:8-34:22', 'Jer. 33:25-33:26'], type: 'Haftarah',
    details: ['Mishpatim: Haftarah', 'Haftarah', RULE, 'Reading section 1: JER34:8-34:22', 'Reading section 2: JER33:25-33:26'],
    row: MISHPATIM, text: 'Haftarah', neighbour: "Shabbat afternoon (T'rumah)" },
  { k: '2-chukkat-2028-shabbat', f: 'b147-2-chukkat-2028-shabbat-cm.txt', bytes: 203681, last: 5218, ends: 90,
    sha: 'b405439d88490a73dc34fb93d34c2457994f07239884911d639148f717b512e8', tabs: ['KOHEN=NUM19:1-19:17', 'LEVI=NUM19:18-20:6', 'SHLISHI=NUM20:7-20:13',
      'REVII=NUM20:14-20:21', 'CHAMISHI=NUM20:22-21:9', 'SHISHI=NUM21:10-21:20', 'SHVII=NUM21:21-22:1', 'MAFTIR=NUM21:34-22:1'], labels: SEVEN, type: 'Torah',
    top: ['Num. 19:1-19:17', 'Num. 19:18-20:6', 'Num. 20:7-20:13', 'Num. 20:14-20:21', 'Num. 20:22-21:9', 'Num. 21:10-21:20',
      'Num. 21:21-22:1', 'Num. 21:34-22:1'],
    details: ['Chukkat: Shabbat', 'Torah', RULE, 'Kohen: NUM19:1-19:17', 'Levi: NUM19:18-20:6', 'Shlishi: NUM20:7-20:13',
      'Revii: NUM20:14-20:21', 'Chamishi: NUM20:22-21:9', 'Shishi: NUM21:10-21:20', 'Shvii: NUM21:21-22:1', 'Maftir: NUM21:34-22:1'],
    row: CHUKKAT, text: 'Shabbat', neighbour: 'Shabbat afternoon (Balak)' },
  { k: '3-vayeira-haftarah-sephardim', f: 'b147-3-vayeira-haftarah-sephardim-cm.txt', bytes: 48105, last: 1242, ends: 23,
    sha: 'ffbee52ce81ecfa6465e320259131d4483487de71fb98d1eae75a9548b6c7ca9', tabs: ['R1=2KI4:1-4:23'], labels: ['Section 1'], top: ['2Ki. 4:1-4:23'], type: 'Haftarah',
    details: [`Vayeira: ${VS}`, 'Haftarah', RULE, 'Reading section 1: 2KI4:1-4:23'],
    row: VAYEIRA, text: VS, neighbour: VA },
  { k: '4-yitro-haftarah-ashkenazim', f: 'b147-4-yitro-haftarah-ashkenazim-cm.txt', bytes: 50745, last: 1320, ends: 21,
    sha: '4cd7a29089f33f342c36d2643d168f783fb83666a1a49c4302e425938585bf7d', tabs: ['R1=ISA6:1-7:6', 'R2=ISA9:5-9:6'],
    labels: ['Section 1', 'Section 2'], top: ['Isa. 6:1-7:6', 'Isa. 9:5-9:6'], type: 'Haftarah',
    details: ['Yitro: Haftarah: Most Ashkenazim', 'Haftarah', RULE, 'Reading section 1: ISA6:1-7:6', 'Reading section 2: ISA9:5-9:6'],
    row: YITRO, text: 'Haftarah: Most Ashkenazim', neighbour: 'Haftarah: Sephardim and Chabad' },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => line(c.row.iso, c.row.label, c.text);
const rangeOn = (day: string, o: number) => pickerRange(absFromIso(day), o, 'diaspora');
const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const rowsIn = (day: string, o: number) => { const r = rangeOn(day, o); return pickerRows(r.from, r.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`); };
const groupsOf = (row: Row) => rowOf(row.iso, row.label).groups.map((g) => [g.title, ...g.items.map((i) => i.label)]);

describe('b147: phase 2, four readings whole in Common Melody', () => {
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
      const { reading, it: item } = itemOf(c.row.iso, c.row.label, c.text);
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
  it('the ranges and rows each pick was made in, each from its own capture day (pinned, not the clock)', () => {
    for (const row of ROWS) {
      expect(lab(rangeOn(row.day, row.offset)), `${row.label} on ${row.day} at ${row.offset}`).toBe(row.range);
      const rs = rowsIn(row.day, row.offset), i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} ${row.iso}`).toEqual(row.around);
    }
    // the default range follows today's date: 2026-12-15 shows it one day later than 2026-12-14, at both ends
    const d14 = rangeOn(DAY14, 0), d15 = rangeOn(DAY15, 0);
    expect(lab(d14)).toBe(RANGE0_14);
    expect(lab(d15)).toBe(RANGE0_15);
    expect([d15.from - d14.from, d15.to - d14.to]).toEqual([1, 1]);
    // red: the day before each capture day shows another default range
    expect(lab(rangeOn('2026-12-13', 0))).not.toBe(RANGE0_14);
    expect(lab(rangeOn(DAY14, 0))).not.toBe(RANGE0_15);
    // red: the year steps are not the default range, and not each other
    expect(new Set([RANGE_M1, RANGE_P1, RANGE0_14]).size).toBe(3);
    // red: Mishpatim 22-Feb-2025 and Chukkat 1-Jul-2028 are outside the default range (the year steps were needed)
    expect(rowsIn(DAY14, 0)).not.toContain(MISHPATIM.around[MISHPATIM.at]);
    expect(rowsIn(DAY14, 0)).not.toContain(CHUKKAT.around[CHUKKAT.at]);
  });
  it('red: a golden against another melody or a neighbour line is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), g = golden(c.f);
      for (const other of [SPIRO, BINDER]) {
        const s = styleOf(o, other);
        expect(s.name.trim(), c.k).toBe(other);
        expect(play(o, s) === g, `${c.k} in ${other}`).toBe(false);
      }
      const n = line(c.row.iso, c.row.label, c.neighbour);
      expect(play(n) === g, `${c.k} vs ${c.neighbour}`).toBe(false);
    }
    // the gate's own comparison goes red on a one-byte change
    const c3 = caseOf('3-vayeira-haftarah-sephardim'), call = play(optOf(c3)), g3 = golden(c3.f);
    const flipped = call.slice(0, 20000) + (call[20000] === 'A' ? 'B' : 'A') + call.slice(20001);
    expect(report(call, g3)).toBe('byte-identical');
    expect(report(flipped, g3)).not.toBe('byte-identical');
  });
}, 600000);
