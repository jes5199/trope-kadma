// THE b141 GATE (reference batch 141, reference #53105, 2026-12-14: tt-handoff/shots/b141/README.txt, SHA256SUMS verified (40 files);
// copies in tests/fixtures/golden/b141-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in
// "Ashkenazic - Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is
// Verified in Common Melody too. TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab
// ticked, toolbar Play from the first tab's w1 to the end, one speak call each.
// Items 1-4 are opened from the picker row and line *-picker.png shows (rowOptions, Details = our tabs, *-top.png = the tab
// row). On capture day 2026-12-14 (pinned, not the clock) the default range is 24-Nov.-2025..3-Jan.-2028 (items 1, 2, 4),
// item 3 at -4 years (11-Dec.-2021..20-Jan.-2024, range3.png). Items 2-3: the row selected first, then the cycle; In Israel
// (set right after the picker opened). Items 1 and 4 Diaspora. Item 5 as b64: Readings > Custom readings, type Torah, Rishon
// only (b141-5-dialog.png), unnamed, not saved, opened, toolbar Play from w1.
//   1  Yom Kippur 21-Sep-2026 "Shacharit Reform  Alt.-Standard Melody" (double space as listed; Deut 29:9-30:20 in six)
//                                                                                                        70,929 B  marks 0..1847
//   2  In Israel: Balak 27-Jun-2026 "Shabbat Triennial year 2" (Num 22:39-23:26 in seven, Maftir 23:19-26)
//                                                                                                        68,050 B  marks 0..1752
//   3  In Israel, -4 years: Masei 30-Jul-2022 "Shabbat Triennial year 1" (Num 33:1-49 in seven, Maftir 33:47-49)
//                                                                                                        66,019 B  marks 0..1709
//   4  Sukkot 26-Sep-2026 > 1-Oct-2026 "Diaspora - Shabbat Day 1" (Lev 22:26-23:44 in seven, Maftir Num 29:12-16)
//                                                                                                       122,657 B  marks 0..3151
//   5  Custom Torah, Rishon = LEV22:33-23:1                                                               2,199 B  marks 0..52
// Results: docs/OBSERVED.md "reference batch 141".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType, typeLabel } from '../../src/core/melody/styles';
import { auxType } from '../../src/core/melody/auxMelody';
import { absFromIso } from '../../src/core/calendar/hebrew';
import { pickerRows, pickerRange, rangeLabel, rowOptions, openTarget, type Cycle } from '../../src/core/calendar/picker';
import type { Locale } from '../../src/core/calendar/parsha';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { customCatalog, openedName } from '../../src/core/custom/custom';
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
function line(iso: string, label: string, text: string, cycle: Cycle = 0, loc: Locale = 'diaspora'): SedrotOption {
  const r = rowOf(iso, label, cycle, loc), it = r.groups.flatMap((g) => g.items).find((i) => i.label === text);
  if (!it) throw new Error(`no line ${text}`);
  const s = resolveSelection(sedrot, openTarget(r.reading, it)!);
  if (!s.ok) throw new Error(s.message);
  return s.option;
}
/** The classic Custom readings form's Open, unnamed, type Torah, Rishon only (b141-5-dialog.png). */
const custom = (range: string): SedrotOption => customCatalog([openedName({ name: '', type: 'torah', slots: { KOHEN: range } })], db)[0].options[0];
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

const DAY = '2026-12-14';
const RANGES: Record<number, string> = { 0: '24-Nov.-2025..3-Jan.-2028', [-4]: '11-Dec.-2021..20-Jan.-2024' };
/** A picker shot: the row, its lines (`shown`, or a run of the flattened list from its first visible line), and the left
 *  list's rows (`around`, the row at `at`). */
type Row = { iso: string; label: string; cycle: Cycle; loc: Locale; offset: 0 | -4; shown?: string[][]; scrolled?: string[]; around: string[]; at: number };
// b141-1-picker.png and b141-4-picker.png: the Diaspora left list from Va'etchanan to Simchat Torah 2026 (two scrolls)
const DEU26 = ["Va'etchanan 25-Jul-2026", 'Eikev 1-Aug-2026', "R'eh 8-Aug-2026", 'Rosh Chodesh Elul 13-Aug-2026/14-Aug-2026', 'Shoftim 15-Aug-2026',
  'Ki Teitzei 22-Aug-2026', 'Ki Tavo 29-Aug-2026', 'Nitzavim+Vayeilech 5-Sep-2026', 'Rosh Hashanah 12-Sep-2026/13-Sep-2026',
  'Fast of Gedalia 14-Sep-2026', "Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026', "V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026",
  'Sukkot 26-Sep-2026 > 1-Oct-2026', 'Hoshana Rabbah 2-Oct-2026', "Sh'mini Atzeret 3-Oct-2026", 'Simchat Torah 4-Oct-2026'];
// b141-1: Yom Kippur's Torah list, from its top to the last line the shot shows (the list goes on below)
const YOM_KIPPUR: Row = { iso: '2026-09-21', label: 'Yom Kippur', cycle: 0, loc: 'diaspora', offset: 0,
  scrolled: ['Torah readings (Yom Kippur)', 'Shacharit-Holiday Melody', 'Shacharit-Standard Melody', 'Shacharit-Some Sephardim-Standard Melody',
    'Shacharit Reform Alt.-Holiday Melody', 'Shacharit Reform  Alt.-Standard Melody', 'Minchah-Standard Melody (Many Congregations)',
    'Minchah-Standard Melody - Some Sephardim', 'Minchah-Holiday Melody (Some Congregations)',
    'Minchah-Standard Melody (Alt. Harlow Machzor and Lev Shalem)', 'Minchah-Standard Melody (Alt. Machzor Hadash)',
    'Minchah-Standard Melody (Mishk. Hanefesh)', 'Minchah-Standard Melody (Alt. Mishk. Hanefesh)', 'Minchah (Alt. Gates of Rep. Std Melody)',
    'Minchah (Alt. Gates of Rep. Holiday Melody)'],
  around: DEU26.slice(0, 14), at: 11 };
// b141-2-picker.png: In Israel, Triennial reading - year 2, B'ha'alotcha to Va'etchanan 2026 (Balak alone: Diaspora reads Chukkat+Balak)
const BALAK: Row = { iso: '2026-06-27', label: 'Balak', cycle: 2, loc: 'israel', offset: 0,
  shown: [['Torah readings (Balak)', 'Shabbat Triennial year 2', 'Shabbat afternoon (Pinchas)', 'Weekday'], ['Haftarah readings (Balak)', 'Haftarah']],
  around: ["B'ha'alotcha 30-May-2026", "Sh'lach 6-Jun-2026", 'Korach 13-Jun-2026', 'Rosh Chodesh Tammuz 15-Jun-2026/16-Jun-2026', 'Chukkat 20-Jun-2026',
    'Balak 27-Jun-2026', 'Fast of Tammuz 2-Jul-2026', 'Pinchas 4-Jul-2026', 'Mattot+Masei 11-Jul-2026', 'Rosh Chodesh Av 15-Jul-2026',
    "D'varim 18-Jul-2026", "Tisha B'Av 23-Jul-2026", "Va'etchanan 25-Jul-2026"], at: 5 };
// b141-3-picker.png: In Israel, -4 years, Triennial reading - year 1, Sh'lach to Va'etchanan 2022 (Mattot and Masei apart in Israel)
const MASEI: Row = { iso: '2022-07-30', label: 'Masei', cycle: 1, loc: 'israel', offset: -4,
  shown: [['Torah readings (Masei)', 'Shabbat Triennial year 1', "Shabbat afternoon (D'varim)", 'Weekday', 'Weekday (Chabad)'],
    ['Haftarah readings (Masei)', 'Haftarah: Most Ashkenazim', 'Haftarah: Sephardim and Chabad']],
  around: ["Sh'lach 18-Jun-2022", 'Korach 25-Jun-2022', 'Rosh Chodesh Tammuz 29-Jun-2022/30-Jun-2022', 'Chukkat 2-Jul-2022', 'Balak 9-Jul-2022',
    'Pinchas 16-Jul-2022', 'Fast of Tammuz 17-Jul-2022', 'Mattot 23-Jul-2022', 'Rosh Chodesh Av 29-Jul-2022', 'Masei 30-Jul-2022',
    "D'varim 6-Aug-2022", "Tisha B'Av 7-Aug-2022", "Va'etchanan 13-Aug-2022"], at: 9 };
// b141-4-picker.png: Sukkot 2026 (first day a Shabbat), its whole option list
const SUKKOT: Row = { iso: '2026-09-26', label: 'Sukkot', cycle: 0, loc: 'diaspora', offset: 0,
  shown: [['Torah readings (Sukkot)', 'Diaspora - Shabbat Day 1', 'Diaspora - Day 2', 'Diaspora - Day 2 - Some Sephardim',
    'Diaspora - Intermed. Day 1 - weekday', 'Diaspora - Intermed. Day 2 - weekday', 'Diaspora - Intermed. Day 3 - weekday',
    'Diaspora - Intermed. Day 4 - weekday', "Shabbat afternoon (V'zot Hab'rachah)"],
    ['Haftarah readings (Sukkot)', 'Haftarah: Sukkot Day 1', 'Haftarah: Sukkot Day 2', 'Haftarah: Sukkot Shabbat Chol Hamoed']],
  around: DEU26.slice(3), at: 10 };
const ROWS = [YOM_KIPPUR, BALAK, MASEI, SUKKOT];

type Case = { k: string; f: string; bytes: number; last: number; ends: number; sha: string; tabs: string[]; labels: string[]; type: 'Torah' | 'Haftarah';
  /** a catalogue item: its row and line, and a line of the same row to sing instead */
  row?: Row; text?: string; neighbour?: string;
  /** a custom item: its Rishon range, and the range one verse longer */
  range?: string; longer?: string };
const SIX = ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi'];
const SEVEN = [...SIX, "Sh'vi'i", 'Maftir'];
const CASES: Case[] = [
  { k: '1-yom-kippur-reform-alt-standard', f: 'b141-1-yom-kippur-reform-alt-standard-cm.txt', bytes: 70929, last: 1847, ends: 26,
    sha: '0fb836f4a572855098fd3a797fd4a3ebb0f8a85c76399eba804080502fb38783',
    tabs: ['KOHEN=DEU29:9-29:14', 'LEVI=DEU30:1-30:4', 'SHLISHI=DEU30:5-30:7', 'REVII=DEU30:8-30:10', 'CHAMISHI=DEU30:11-30:16', 'SHISHI=DEU30:17-30:20'],
    labels: SIX, type: 'Torah', row: YOM_KIPPUR, text: 'Shacharit Reform  Alt.-Standard Melody', neighbour: 'Shacharit-Standard Melody' },
  { k: '2-balak-triennial-2-israel', f: 'b141-2-balak-triennial-2-israel-cm.txt', bytes: 68050, last: 1752, ends: 37,
    sha: '31bb8e6e0fb665c1dbafa7fd2203cfd2bf66f72d5f7ed2e0b72e102dc4dde257',
    tabs: ['KOHEN=NUM22:39-22:41', 'LEVI=NUM23:1-23:3', 'SHLISHI=NUM23:4-23:6', 'REVII=NUM23:7-23:12', 'CHAMISHI=NUM23:13-23:15',
      'SHISHI=NUM23:16-23:18', 'SHVII=NUM23:19-23:26', 'MAFTIR=NUM23:19-23:26'], labels: SEVEN, type: 'Torah',
    row: BALAK, text: 'Shabbat Triennial year 2', neighbour: 'Shabbat afternoon (Pinchas)' },
  { k: '3-masei-triennial-1-israel-2022', f: 'b141-3-masei-triennial-1-israel-2022-cm.txt', bytes: 66019, last: 1709, ends: 52,
    sha: '37015958652e371e41089adbec7f1c30b1e5b1704e4a17c9a26ed77025e7e9f4',
    tabs: ['KOHEN=NUM33:1-33:3', 'LEVI=NUM33:4-33:6', 'SHLISHI=NUM33:7-33:10', 'REVII=NUM33:11-33:23', 'CHAMISHI=NUM33:24-33:36',
      'SHISHI=NUM33:37-33:43', 'SHVII=NUM33:44-33:49', 'MAFTIR=NUM33:47-33:49'], labels: SEVEN, type: 'Torah',
    row: MASEI, text: 'Shabbat Triennial year 1', neighbour: "Shabbat afternoon (D'varim)" },
  { k: '4-sukkot-shabbat-day1', f: 'b141-4-sukkot-shabbat-day1-cm.txt', bytes: 122657, last: 3151, ends: 57,
    sha: 'bff6d91f59d4bc2c6182e26964533a5bc2efbc1e3d8ed1932caf6cb7e1a87865',
    tabs: ['KOHEN=LEV22:26-22:33', 'LEVI=LEV23:1-23:3', 'SHLISHI=LEV23:4-23:8', 'REVII=LEV23:9-23:14', 'CHAMISHI=LEV23:15-23:22',
      'SHISHI=LEV23:23-23:32', 'SHVII=LEV23:33-23:44', 'MAFTIR=NUM29:12-29:16'], labels: SEVEN, type: 'Torah',
    row: SUKKOT, text: 'Diaspora - Shabbat Day 1', neighbour: 'Diaspora - Day 2' },
  { k: '5-custom-lev22_33-23_1', f: 'b141-5-custom-lev22_33-23_1-cm.txt', bytes: 2199, last: 52, ends: 2,
    sha: 'a4b0b34d5a4a9ea403510f8dbbaad7e6d84fead4073eba22f103774de1b92649',
    tabs: ['KOHEN=LEV22:33-23:1'], labels: ['Rishon'], type: 'Torah', range: 'LEV22:33-23:1', longer: 'LEV22:33-23:2' },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => (c.range ? custom(c.range) : line(c.row!.iso, c.row!.label, c.text!, c.row!.cycle, c.row!.loc));
const at = (o: number, loc: Locale = 'diaspora') => pickerRange(absFromIso(DAY), o, loc);
const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const rowsIn = (o: number, loc: Locale = 'diaspora') => { const r = at(o, loc); return pickerRows(r.from, r.to, loc, 'all').map((x) => `${x.label} ${x.dates}`); };
const groupsOf = (row: Row) => rowOf(row.iso, row.label, row.cycle, row.loc).groups.map((g) => [g.title, ...g.items.map((i) => i.label)]);
const linesOf = (row: Row, cycle: Cycle) => rowOf(row.iso, row.label, cycle, row.loc).groups[0].items.map((i) => i.label);

describe('b141: phase 2, five readings whole in Common Melody', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k} opens the tabs its Details and tab row show${c.row ? ', from a row whose groups list the lines its picker shot shows' : ''}`, () => {
      if (c.row?.shown) expect(groupsOf(c.row)).toEqual(c.row.shown);
      if (c.row?.scrolled) {
        const flat = groupsOf(c.row).flat(), i = flat.indexOf(c.row.scrolled[0]);
        expect(i, c.k).toBeGreaterThanOrEqual(0);
        expect(flat.slice(i, i + c.row.scrolled.length)).toEqual(c.row.scrolled);
      }
      const o = optOf(c);
      expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).toEqual(c.tabs);
      expect(tabParts(o).map((t) => t.label)).toEqual(c.labels);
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
  it('positive control: the five goldens are five different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('item 1: the line is listed with its double space, and the single-spaced name is no line of the row', () => {
    const flat = groupsOf(YOM_KIPPUR).flat();
    expect(flat).toContain('Shacharit Reform  Alt.-Standard Melody');
    expect(flat).not.toContain('Shacharit Reform Alt.-Standard Melody');
  });
  it('the ranges and rows each pick was made in, from capture day 2026-12-14 (pinned, not the clock); item 3 at -4 years', () => {
    expect(lab(at(0)), 'offset 0').toBe(RANGES[0]);
    expect(lab(at(0, 'israel')), 'offset 0 israel').toBe(RANGES[0]);
    expect(lab(at(-4, 'israel')), 'offset -4 israel').toBe(RANGES[-4]);
    for (const row of ROWS) {
      const rs = rowsIn(row.offset, row.loc), i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} ${row.iso} ${row.loc}`).toEqual(row.around);
    }
    // red: Masei 30-Jul-2022 is not in the default range; the day before shows another default range
    expect(rowsIn(0, 'israel')).not.toContain('Masei 30-Jul-2022');
    expect(lab(pickerRange(absFromIso('2026-12-13'), 0))).not.toBe(RANGES[0]);
    // red: In Diaspora these rows are read together (Chukkat+Balak 27-Jun-2026, Mattot+Masei 30-Jul-2022), so neither In Israel row is there
    expect(rowsIn(0, 'diaspora')).not.toContain('Balak 27-Jun-2026');
    expect(rowsIn(0, 'diaspora')).toContain('Chukkat+Balak 27-Jun-2026');
    expect(rowsIn(-4, 'diaspora')).not.toContain('Masei 30-Jul-2022');
    expect(rowsIn(-4, 'diaspora')).toContain('Mattot+Masei 30-Jul-2022');
  });
  it("the cycle dropdown: item 2's line exists only with \"Triennial reading - year 2\", item 3's only with year 1", () => {
    for (const cy of [0, 1, 3] as const) expect(linesOf(BALAK, cy), `cycle ${cy}`).not.toContain('Shabbat Triennial year 2');
    for (const cy of [0, 2, 3] as const) expect(linesOf(MASEI, cy), `cycle ${cy}`).not.toContain('Shabbat Triennial year 1');
  });
  it('red: a golden against another melody or a neighbour line (or a range one verse longer) is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), g = golden(c.f);
      for (const other of [SPIRO, BINDER]) {
        const s = styleOf(o, other);
        expect(s.name.trim(), c.k).toBe(other);
        expect(play(o, s) === g, `${c.k} in ${other}`).toBe(false);
      }
      const n = c.range ? custom(c.longer!) : line(c.row!.iso, c.row!.label, c.neighbour!, c.row!.cycle, c.row!.loc);
      expect(play(n) === g, `${c.k} vs ${c.neighbour ?? c.longer}`).toBe(false);
    }
    // the gate's own comparison goes red on a one-byte change
    const c2 = caseOf('2-balak-triennial-2-israel'), call = play(optOf(c2)), g2 = golden(c2.f);
    const flipped = call.slice(0, 40000) + (call[40000] === 'A' ? 'B' : 'A') + call.slice(40001);
    expect(report(call, g2)).toBe('byte-identical');
    expect(report(flipped, g2)).not.toBe('byte-identical');
  });
}, 600000);
