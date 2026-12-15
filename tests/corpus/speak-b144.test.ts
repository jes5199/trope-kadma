// THE b144 GATE (reference batch 144, reference #53139, 2026-12-14: tt-handoff/shots/b144/README.txt, SHA256SUMS verified (52 files);
// copies in tests/fixtures/golden/b144-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in
// "Ashkenazic - Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is
// Verified in Common Melody too. TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab
// ticked, toolbar Play from the first tab's w1 to the end, one speak call each, Diaspora.
// Each item is opened from the picker row and line *-picker.png shows (Details = our tabs, *-top.png = the tab row). On
// capture day 2026-12-14 (pinned, not the clock) the default range is 24-Nov.-2025..3-Jan.-2028 (items 1, 2, 4, 6, 7), item 3
// at +1 year (19-Dec.-2026..27-Jan.-2029), item 5 at +8 years (26-Nov.-2033..5-Jan.-2036; range3.png, range5.png checked by
// the reference). Item 5: the row selected first, then the cycle ("Triennial reading - year 3").
//   1  Vayishlach 6-Dec-2025 "Haftarah: (Hosea 11:7-12:12-some Ashkenazim)" (HOS11:7-12:12)    28,208 B  marks 0..724
//   2  Yitro 7-Feb-2026 "Haftarah: Sephardim and Chabad" (ISA6:1-6:13)                         28,255 B  marks 0..738
//   3  B'reisheet 14-Oct-2028 (+1 year) "Haftarah: Sephardim, Chabad and Frankfurt a.M." (ISA42:5-42:21)
//                                                                                              28,708 B  marks 0..740
//   4  Vaychi 3-Jan-2026 "Haftarah" (1KI2:1-2:12)                                              32,219 B  marks 0..836
//   5  Vayakhel 3-Mar-2035 (+8 years, Triennial year 3) "Shabbat Triennial year 3" (Exo 36:20-38:20 in seven, Maftir
//      38:18-20)                                                                              148,688 B  marks 0..3825
//   6  Bo 24-Jan-2026 "Haftarah" (JER46:13-46:28)                                              35,002 B  marks 0..909
//   7  Vayeishev 13-Dec-2025 "Haftarah" (AMO2:6-3:8)                                           35,316 B  marks 0..910
// Results: docs/OBSERVED.md "reference batch 144".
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
const RANGES: Record<number, string> = { 0: '24-Nov.-2025..3-Jan.-2028', 1: '19-Dec.-2026..27-Jan.-2029', 8: '26-Nov.-2033..5-Jan.-2036' };
/** A picker shot: the row, its lines (`shown`), and the left list's rows (`around`, the row at `at`; book headers are not rows). */
type Row = { iso: string; label: string; cycle: Cycle; loc: Locale; offset: number; shown: string[][]; around: string[]; at: number };
// b144-1-, -4-, -7-picker.png (default range, the same scroll): Vayeitzei 2025 to B'shalach 2026
const GEN25 = ['Vayeitzei 29-Nov-2025', 'Vayishlach 6-Dec-2025', 'Vayeishev 13-Dec-2025', 'Chanukah 15-Dec-2025 > 22-Dec-2025', 'Mikeitz 20-Dec-2025',
  'Vayigash 27-Dec-2025', 'Fast of Tevet 30-Dec-2025', 'Vaychi 3-Jan-2026', "Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026",
  'Rosh Chodesh Shevat 19-Jan-2026', 'Bo 24-Jan-2026', "B'shalach 31-Jan-2026"];
// b144-2-, -6-picker.png (default range, the same scroll): Sh'mot to Vayakhel+P'kudei 2026
const EXO26 = ["Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026", 'Rosh Chodesh Shevat 19-Jan-2026', 'Bo 24-Jan-2026', "B'shalach 31-Jan-2026",
  'Yitro 7-Feb-2026', 'Mishpatim 14-Feb-2026', 'Rosh Chodesh Adar 17-Feb-2026/18-Feb-2026', "T'rumah 21-Feb-2026", "T'tzaveh 28-Feb-2026",
  'Fast of Esther 2-Mar-2026', 'Purim 3-Mar-2026', 'Ki Tissa 7-Mar-2026', "Vayakhel+P'kudei 14-Mar-2026"];
const VAYISHLACH: Row = { iso: '2025-12-06', label: 'Vayishlach', cycle: 0, loc: 'diaspora', offset: 0,
  shown: [['Torah readings (Vayishlach)', 'Shabbat', 'Shabbat afternoon (Vayeishev)', 'Weekday'],
    ['Haftarah readings (Vayishlach)', 'Haftarah: (Obadiah 1:1-1:21)', 'Haftarah: (Hosea 11:7-12:12-some Ashkenazim)']], around: GEN25, at: 1 };
const YITRO: Row = { iso: '2026-02-07', label: 'Yitro', cycle: 0, loc: 'diaspora', offset: 0,
  shown: [['Torah readings (Yitro)', 'Shabbat', 'Shabbat afternoon (Mishpatim)', 'Weekday'],
    ['Haftarah readings (Yitro)', 'Haftarah: Most Ashkenazim', 'Haftarah: Sephardim and Chabad']], around: EXO26, at: 5 };
// b144-3-picker.png (+1 year): Sukkot to Vayeitzei 2028
const BREISHEET: Row = { iso: '2028-10-14', label: "B'reisheet", cycle: 0, loc: 'diaspora', offset: 1,
  shown: [["Torah readings (B'reisheet)", 'Shabbat', 'Shabbat - Shishi at v5:1', 'Shabbat afternoon (Noach)', 'Weekday'],
    ["Haftarah readings (B'reisheet)", 'Haftarah: Most Ashkenazim', 'Haftarah: Sephardim, Chabad and Frankfurt a.M.']],
  around: ['Sukkot 5-Oct-2028 > 10-Oct-2028', 'Hoshana Rabbah 11-Oct-2028', "Sh'mini Atzeret 12-Oct-2028", 'Simchat Torah 13-Oct-2028',
    "B'reisheet 14-Oct-2028", 'Rosh Chodesh Heshvan 20-Oct-2028/21-Oct-2028', 'Noach 21-Oct-2028', "Lech L'cha 28-Oct-2028", 'Vayeira 4-Nov-2028',
    'Chayei Sarah 11-Nov-2028', "Tol'dot 18-Nov-2028", 'Rosh Chodesh Kislev 19-Nov-2028', 'Vayeitzei 25-Nov-2028'], at: 4 };
const VAYCHI: Row = { iso: '2026-01-03', label: 'Vaychi', cycle: 0, loc: 'diaspora', offset: 0,
  shown: [['Torah readings (Vaychi)', 'Shabbat', "Shabbat afternoon (Sh'mot)", 'Weekday'], ['Haftarah readings (Vaychi)', 'Haftarah']], around: GEN25, at: 7 };
// b144-5-picker.png (+8 years, Triennial reading - year 3): Yitro to Purim 2035
const VAYAKHEL: Row = { iso: '2035-03-03', label: 'Vayakhel', cycle: 3, loc: 'diaspora', offset: 8,
  // the original's own spelling "Ashkenzim" on this line (the shot shows it; the catalogue's text, kept as shown)
  shown: [['Torah readings (Vayakhel)', 'Shabbat Triennial year 3', "Shabbat afternoon (P'kudei)", 'Weekday'],
    ['Haftarah readings (Vayakhel)', 'Haftarah: Most Ashkenzim', 'Haftarah: Sephardim and Chabad']],
  around: ['Yitro 27-Jan-2035', 'Mishpatim 3-Feb-2035', 'Rosh Chodesh Adar I 9-Feb-2035/10-Feb-2035', "T'rumah 10-Feb-2035", "T'tzaveh 17-Feb-2035",
    'Ki Tissa 24-Feb-2035', 'Vayakhel 3-Mar-2035', "P'kudei 10-Mar-2035", 'Rosh Chodesh Adar II 11-Mar-2035/12-Mar-2035', 'Vayikra 17-Mar-2035',
    'Fast of Esther 22-Mar-2035', 'Tzav 24-Mar-2035', 'Purim 25-Mar-2035'], at: 6 };
const BO: Row = { iso: '2026-01-24', label: 'Bo', cycle: 0, loc: 'diaspora', offset: 0,
  shown: [['Torah readings (Bo)', 'Shabbat', "Shabbat afternoon (B'shalach)", 'Weekday'], ['Haftarah readings (Bo)', 'Haftarah']], around: EXO26, at: 3 };
const VAYEISHEV: Row = { iso: '2025-12-13', label: 'Vayeishev', cycle: 0, loc: 'diaspora', offset: 0,
  shown: [['Torah readings (Vayeishev)', 'Shabbat', 'Shabbat afternoon (Mikeitz)', 'Weekday'], ['Haftarah readings (Vayeishev)', 'Haftarah']],
  around: GEN25, at: 2 };
const ROWS = [VAYISHLACH, YITRO, BREISHEET, VAYCHI, VAYAKHEL, BO, VAYEISHEV];

/** A line to sing instead: of the same row, or of a neighbouring row (`row`). */
type Other = { text: string; row?: Row };
type Case = { k: string; f: string; bytes: number; last: number; ends: number; sha: string; tabs: string[]; labels: string[];
  type: 'Torah' | 'Haftarah'; row: Row; text: string; neighbour: Other };
const SEC1 = ['Section 1'];
const SEVEN = ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir'];
// neighbouring rows for the reds of the single-line haftarot (the rows next to them in the shots)
const VAYIGASH: Row = { ...VAYCHI, iso: '2025-12-27', label: 'Vayigash' };
const VAEIRA: Row = { ...BO, iso: '2026-01-17', label: "Va'eira" };
const CASES: Case[] = [
  { k: '1-vayishlach-haftarah-hosea-some-ashkenazim', f: 'b144-1-vayishlach-haftarah-hosea-some-ashkenazim-cm.txt', bytes: 28208, last: 724, ends: 17,
    sha: 'fe9d6bb79d70ac3f222432d3aa9be743f258b50d64dcc6eb3f8db8c6a979375d', tabs: ['R1=HOS11:7-12:12'], labels: SEC1, type: 'Haftarah',
    row: VAYISHLACH, text: 'Haftarah: (Hosea 11:7-12:12-some Ashkenazim)', neighbour: { text: 'Haftarah: (Obadiah 1:1-1:21)' } },
  { k: '2-yitro-haftarah-sephardim-chabad', f: 'b144-2-yitro-haftarah-sephardim-chabad-cm.txt', bytes: 28255, last: 738, ends: 13,
    sha: '155c9ae3ddfcb34360ec3377bce42d4d3014521c23b64049c6213aee85f53670', tabs: ['R1=ISA6:1-6:13'], labels: SEC1, type: 'Haftarah',
    row: YITRO, text: 'Haftarah: Sephardim and Chabad', neighbour: { text: 'Haftarah: Most Ashkenazim' } },
  { k: '3-breisheet-haftarah-sephardim-chabad-frankfurt-2028', f: 'b144-3-breisheet-haftarah-sephardim-chabad-frankfurt-2028-cm.txt', bytes: 28708,
    last: 740, ends: 17, sha: 'c0692b2167cb8689592537462c84ccec9fa78ba32e32de5a093f26c3d78ac8b2', tabs: ['R1=ISA42:5-42:21'], labels: SEC1,
    type: 'Haftarah', row: BREISHEET, text: 'Haftarah: Sephardim, Chabad and Frankfurt a.M.', neighbour: { text: 'Haftarah: Most Ashkenazim' } },
  { k: '4-vaychi-haftarah', f: 'b144-4-vaychi-haftarah-cm.txt', bytes: 32219, last: 836, ends: 12,
    sha: 'bc35c6384b02865f38914b657bf0216da71414c98eb2df26d3cc4df79cb09534', tabs: ['R1=1KI2:1-2:12'], labels: SEC1, type: 'Haftarah',
    row: VAYCHI, text: 'Haftarah', neighbour: { text: 'Haftarah', row: VAYIGASH } },
  { k: '5-vayakhel-triennial-3-2035', f: 'b144-5-vayakhel-triennial-3-2035-cm.txt', bytes: 148688, last: 3825, ends: 71,
    sha: '7e19b69925adb5950aff33114ece488deb7c0f5de7d484386824fe3a573d40b6',
    tabs: ['KOHEN=EXO36:20-36:30', 'LEVI=EXO36:31-36:38', 'SHLISHI=EXO37:1-37:16', 'REVII=EXO37:17-37:24', 'CHAMISHI=EXO37:25-37:29',
      'SHISHI=EXO38:1-38:8', 'SHVII=EXO38:9-38:20', 'MAFTIR=EXO38:18-38:20'], labels: SEVEN, type: 'Torah',
    row: VAYAKHEL, text: 'Shabbat Triennial year 3', neighbour: { text: "Shabbat afternoon (P'kudei)" } },
  { k: '6-bo-haftarah', f: 'b144-6-bo-haftarah-cm.txt', bytes: 35002, last: 909, ends: 16,
    sha: '28166bef1e8f2873bcd3770c988eee21e54109466afc101da7c6cb1d1ca3cee2', tabs: ['R1=JER46:13-46:28'], labels: SEC1, type: 'Haftarah',
    row: BO, text: 'Haftarah', neighbour: { text: 'Haftarah', row: VAEIRA } },
  { k: '7-vayeishev-haftarah', f: 'b144-7-vayeishev-haftarah-cm.txt', bytes: 35316, last: 910, ends: 19,
    sha: '8d478fa6c4b1a5b6af57f47665caf67a2927104728b8dd99dcddc536fb2ddac2', tabs: ['R1=AMO2:6-3:8'], labels: SEC1, type: 'Haftarah',
    row: VAYEISHEV, text: 'Haftarah', neighbour: { text: 'Haftarah: (Obadiah 1:1-1:21)', row: VAYISHLACH } },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => line(c.row.iso, c.row.label, c.text, c.row.cycle, c.row.loc);
const otherOf = (c: Case) => { const r = c.neighbour.row ?? c.row; return line(r.iso, r.label, c.neighbour.text, r.cycle, r.loc); };
const at = (o: number, day = DAY) => pickerRange(absFromIso(day), o);
const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const rowsIn = (o: number, loc: Locale = 'diaspora') => { const r = at(o); return pickerRows(r.from, r.to, loc, 'all').map((x) => `${x.label} ${x.dates}`); };
const groupsOf = (row: Row) => rowOf(row.iso, row.label, row.cycle, row.loc).groups.map((g) => [g.title, ...g.items.map((i) => i.label)]);
const linesOn = (row: Row, cy: Cycle) => rowOf(row.iso, row.label, cy, row.loc).groups[0].items.map((i) => i.label);

describe('b144: phase 2, seven readings whole in Common Melody', () => {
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
  it('positive control: the seven goldens are seven different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('the ranges and rows each pick was made in, from capture day 2026-12-14 (pinned, not the clock); item 3 at +1 year, item 5 at +8 years', () => {
    for (const o of [0, 1, 8]) expect(lab(at(o)), `offset ${o}`).toBe(RANGES[o]);
    for (const row of ROWS) {
      const rs = rowsIn(row.offset, row.loc), i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} ${row.iso} ${row.loc}`).toEqual(row.around);
    }
    // red: the neighbouring offsets are other ranges, and the rows picked at +1 and +8 are not in the range a year nearer
    for (const [o, other] of [[1, 0], [1, 2], [8, 7], [8, 9]]) expect(lab(at(other)), `${other} vs ${o}`).not.toBe(RANGES[o]);
    expect(rowsIn(0)).not.toContain(BREISHEET.around[BREISHEET.at]);
    expect(rowsIn(7)).not.toContain(VAYAKHEL.around[VAYAKHEL.at]);
    // red: the ranges follow the capture day: the day before shows another default range, and at each offset some day within
    // five weeks of capture day shows another range
    expect(lab(at(0, '2026-12-13'))).not.toBe(RANGES[0]);
    const near = (n: number) => new Date(Date.UTC(2026, 11, 14 + n)).toISOString().slice(0, 10);
    for (const o of [0, 1, 8]) {
      const days = Array.from({ length: 71 }, (_, i) => near(i - 35));
      expect(days.some((d) => lab(at(o, d)) !== RANGES[o]), `offset ${o}`).toBe(true);
    }
  });
  it("the cycle dropdown: item 5's line exists only with \"Triennial reading - year 3\"", () => {
    expect(linesOn(VAYAKHEL, 3)).toContain('Shabbat Triennial year 3');
    for (const cy of [0, 1, 2] as const) expect(linesOn(VAYAKHEL, cy), `cycle ${cy}`).not.toContain('Shabbat Triennial year 3');
  });
  it('red: a golden against another melody or a neighbour line (of the same row or the next one) is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), g = golden(c.f);
      for (const other of [SPIRO, BINDER]) {
        const s = styleOf(o, other);
        expect(s.name.trim(), c.k).toBe(other);
        expect(play(o, s) === g, `${c.k} in ${other}`).toBe(false);
      }
      expect(play(otherOf(c)) === g, `${c.k} vs ${c.neighbour.row?.label ?? c.row.label} ${c.neighbour.text}`).toBe(false);
    }
    // the gate's own comparison goes red on a one-byte change
    const c5 = caseOf('5-vayakhel-triennial-3-2035'), call = play(optOf(c5)), g5 = golden(c5.f);
    const flipped = call.slice(0, 40000) + (call[40000] === 'A' ? 'B' : 'A') + call.slice(40001);
    expect(report(call, g5)).toBe('byte-identical');
    expect(report(flipped, g5)).not.toBe('byte-identical');
  });
}, 600000);
