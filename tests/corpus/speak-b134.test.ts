// THE b134 GATE (reference batch 134, 2026-12-13: tt-handoff/shots/b134/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b134-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in "Ashkenazic -
// Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is Verified in Common
// Melody too. TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab ticked, toolbar Play
// from the first tab's w1 to the end, one speak call each, Diaspora.
// Every item is opened from the picker row and line *-picker.png shows (rowOptions, Details = our tabs, *-top.png = the tab
// row). On capture day 2026-12-13 (pinned, not the clock) the default range is 23-Nov.-2025..2-Jan.-2028 (items 1, 3-5);
// item 2 at -1 year (7-Dec.-2024..16-Jan.-2027), item 6 at -2 years (16-Dec.-2023..24-Jan.-2026).
//   1  B'shalach 31-Jan-2026 "Shabbat afternoon (Yitro)" (Exo 18:1-12 in three)                     27,672 B  marks 0..724
//   2  Vayeilech 27-Sep-2025 (-1 year) "Haftarah: Ashkenazim per Hertz:Between Rosh Hashanah and Yom Kippur"
//      (Hos 14:2-10, Mic 7:18-20, Joel 2:15-27)                                                       51,071 B  marks 0..1324
//   3  Sh'lach 13-Jun-2026 "Shabbat afternoon (Korach)" (Num 16:1-13 in three)                        28,512 B  marks 0..747
//   4  P'kudei 13-Mar-2027 "Haftarah: Ashkenazim" (1 Kgs 7:51-8:21, one section)                      52,433 B  marks 0..1344
//   5  Tol'dot 14-Nov-2026 "Shabbat afternoon (Vayeitzei)" (Gen 28:10-22 in three)                    30,381 B  marks 0..795
//   6  K'doshim 11-May-2024 (-2 years) "Shabbat" (Lev 19:1-20:27 in seven, Maftir 20:25-27)          143,721 B  marks 0..3693
// Results: docs/OBSERVED.md "reference batch 134".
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

const DAY = '2026-12-13';
const RANGES: Record<number, string> = { 0: '23-Nov.-2025..2-Jan.-2028', [-1]: '7-Dec.-2024..16-Jan.-2027', [-2]: '16-Dec.-2023..24-Jan.-2026' };
/** A picker shot: the row, its lines, and the left list's rows as far as the shot shows them (`around`, the row at `at`). */
type Row = { iso: string; label: string; cycle: Cycle; loc: Locale; offset: 0 | -1 | -2; shown: string[][]; around: string[]; at: number };
// b134-1-picker.png: Sh'mot to Vayakhel+P'kudei
const BSHALACH: Row = { iso: '2026-01-31', label: "B'shalach", cycle: 0, loc: 'diaspora', offset: 0,
  shown: [["Torah readings (B'shalach)", 'Shabbat', 'Shabbat afternoon (Yitro)', 'Weekday'],
    ["Haftarah readings (B'shalach)", 'Haftarah: Ashkenazim', 'Haftarah: Sephardim']],
  around: ["Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026", 'Rosh Chodesh Shevat 19-Jan-2026', 'Bo 24-Jan-2026', "B'shalach 31-Jan-2026",
    'Yitro 7-Feb-2026', 'Mishpatim 14-Feb-2026', 'Rosh Chodesh Adar 17-Feb-2026/18-Feb-2026', "T'rumah 21-Feb-2026", "T'tzaveh 28-Feb-2026",
    'Fast of Esther 2-Mar-2026', 'Purim 3-Mar-2026', 'Ki Tissa 7-Mar-2026', "Vayakhel+P'kudei 14-Mar-2026"], at: 4 };
// b134-2-picker.png (-1 year): Ki Teitzei to Simchat Torah; four Haftarah lines, cut off at the list's edge (Details prints the
// picked one whole). The row above Nitzavim is the original's known calendar slip (m7, tests/unit/m7-picker.test.ts, as b131-3):
// RH 5786 is a Tuesday, so 13-Sep-2025 is Ki Tavo, and ours lists Ki Tavo there (pinned below against the shot's row)
const SLIP = { shot: 'Nitzavim+Vayeilech 13-Sep-2025', ours: 'Ki Tavo 13-Sep-2025' };
const VAYEILECH: Row = { iso: '2025-09-27', label: 'Vayeilech', cycle: 0, loc: 'diaspora', offset: -1,
  shown: [['Torah readings (Vayeilech)', 'Shabbat', "Shabbat afternoon - Ashkenazim (Ha'azinu)", "Shabbat afternoon - Sephardim (Ha'azinu)", 'Weekday'],
    ['Haftarah readings (Vayeilech)', 'Haftarah: Most Ashkenazim:Between Rosh Hashanah and Yom Kippur',
      'Haftarah: Sephardim, Chabad and per Etz Hayim:Between Rosh Hashanah and Yom Kippur', 'Haftarah: Ashkenazim per Hertz:Between Rosh Hashanah and Yom Kippur',
      'Haftarah: Ashkenazim Hosea14:2-10;Micah7:18-20:Between Rosh Hashanah and Yom Kippur']],
  around: ['Ki Teitzei 6-Sep-2025', SLIP.ours, 'Nitzavim 20-Sep-2025', 'Rosh Hashanah 23-Sep-2025/24-Sep-2025', 'Fast of Gedalia 25-Sep-2025',
    'Vayeilech 27-Sep-2025', 'Yom Kippur 2-Oct-2025', "Ha'azinu 4-Oct-2025", "V'zot Hab'rachah Mon,Thu+Shab from 6-Oct-2025",
    'Sukkot 7-Oct-2025 > 12-Oct-2025', 'Hoshana Rabbah 13-Oct-2025', "Sh'mini Atzeret 14-Oct-2025", 'Simchat Torah 15-Oct-2025'], at: 5 };
// b134-3-picker.png: B'har+B'chukotai to Mattot+Masei
const SHLACH: Row = { iso: '2026-06-13', label: "Sh'lach", cycle: 0, loc: 'diaspora', offset: 0,
  shown: [["Torah readings (Sh'lach)", 'Shabbat', 'Shabbat afternoon (Korach)', 'Weekday'], ["Haftarah readings (Sh'lach)", 'Haftarah']],
  around: ["B'har+B'chukotai 9-May-2026", "B'midbar 16-May-2026", 'Rosh Chodesh Sivan 17-May-2026', 'Shavuot 22-May-2026/23-May-2026',
    'Nasso 30-May-2026', "B'ha'alotcha 6-Jun-2026", "Sh'lach 13-Jun-2026", 'Rosh Chodesh Tammuz 15-Jun-2026/16-Jun-2026', 'Korach 20-Jun-2026',
    'Chukkat+Balak 27-Jun-2026', 'Fast of Tammuz 2-Jul-2026', 'Pinchas 4-Jul-2026', 'Mattot+Masei 11-Jul-2026'], at: 6 };
// b134-4-picker.png: Ki Tissa to Pesach (a leap year: Vayakhel and P'kudei apart)
const PKUDEI: Row = { iso: '2027-03-13', label: "P'kudei", cycle: 0, loc: 'diaspora', offset: 0,
  shown: [["Torah readings (P'kudei)", 'Shabbat', 'Shabbat afternoon (Vayikra)', 'Weekday'],
    ["Haftarah readings (P'kudei)", 'Haftarah: Ashkenazim', 'Haftarah: Sephardim']],
  around: ['Ki Tissa 27-Feb-2027', 'Vayakhel 6-Mar-2027', 'Rosh Chodesh Adar II 9-Mar-2027/10-Mar-2027', "P'kudei 13-Mar-2027", 'Vayikra 20-Mar-2027',
    'Fast of Esther 22-Mar-2027', 'Purim 23-Mar-2027', 'Tzav 27-Mar-2027', "Sh'mini 3-Apr-2027", 'Rosh Chodesh Nisan 8-Apr-2027',
    'Tazria 10-Apr-2027', "M'tzora 17-Apr-2027", 'Pesach 22-Apr-2027 > 29-Apr-2027'], at: 3 };
// b134-5-picker.png: Sh'mini Atzeret to Vayeishev
const TOLDOT: Row = { iso: '2026-11-14', label: "Tol'dot", cycle: 0, loc: 'diaspora', offset: 0,
  shown: [["Torah readings (Tol'dot)", 'Shabbat', 'Shabbat afternoon (Vayeitzei)', 'Weekday'], ["Haftarah readings (Tol'dot)", 'Haftarah']],
  around: ["Sh'mini Atzeret 3-Oct-2026", 'Simchat Torah 4-Oct-2026', "B'reisheet 10-Oct-2026", 'Rosh Chodesh Heshvan 11-Oct-2026/12-Oct-2026',
    'Noach 17-Oct-2026', "Lech L'cha 24-Oct-2026", 'Vayeira 31-Oct-2026', 'Chayei Sarah 7-Nov-2026', 'Rosh Chodesh Kislev 10-Nov-2026/11-Nov-2026',
    "Tol'dot 14-Nov-2026", 'Vayeitzei 21-Nov-2026', 'Vayishlach 28-Nov-2026', 'Vayeishev 5-Dec-2026'], at: 9 };
// b134-6-picker.png (-2 years): Sh'mini to B'midbar 2024 (a leap year: Acharei and K'doshim apart); four Haftarah lines
const KDOSHIM: Row = { iso: '2024-05-11', label: "K'doshim", cycle: 0, loc: 'diaspora', offset: -2,
  shown: [["Torah readings (K'doshim)", 'Shabbat', 'Shabbat afternoon (Emor)', 'Weekday'],
    ["Haftarah readings (K'doshim)", 'Haftarah: Ashkenazim (EZE22:1-16)', 'Haftarah: Some Ashkenazim (EZE22:1-19)',
      'Haftarah: Sephardim,Chabad,Italian(EZE20:2-20:20)', 'Ashkenazim (when Special Haftarah read for Acharei: AMO9:7-15)']],
  around: ["Sh'mini 6-Apr-2024", 'Rosh Chodesh Nisan 9-Apr-2024', 'Tazria 13-Apr-2024', "M'tzora 20-Apr-2024", 'Pesach 23-Apr-2024 > 30-Apr-2024',
    'Acharei 4-May-2024', 'Rosh Chodesh Iyyar 8-May-2024/9-May-2024', "K'doshim 11-May-2024", 'Emor 18-May-2024', "B'har 25-May-2024",
    "B'chukotai 1-Jun-2024", 'Rosh Chodesh Sivan 7-Jun-2024', "B'midbar 8-Jun-2024"], at: 7 };
const ROWS = [BSHALACH, VAYEILECH, SHLACH, PKUDEI, TOLDOT, KDOSHIM];

type Case = { k: string; f: string; bytes: number; last: number; ends: number; sha: string; tabs: string[]; labels: string[];
  type: 'Torah' | 'Haftarah'; row: Row; text: string; /** a line of the same row, of the same kind, to sing instead */ neighbour: string };
const THREE = ['Rishon', 'Sheini', 'Shlishi'], SECTIONS = (n: number) => Array.from({ length: n }, (_, i) => `Section ${i + 1}`);
const CASES: Case[] = [
  { k: '1-bshalach-afternoon-yitro', f: 'b134-1-bshalach-afternoon-yitro-cm.txt', bytes: 27672, last: 724, ends: 12,
    sha: '9f7cba33265041c8eed27325c1b3fe5c26689e61fbdae6196c5e8c818a643ebe',
    tabs: ['KOHEN=EXO18:1-18:4', 'LEVI=EXO18:5-18:8', 'SHLISHI=EXO18:9-18:12'], labels: THREE, type: 'Torah',
    row: BSHALACH, text: 'Shabbat afternoon (Yitro)', neighbour: 'Weekday' },
  { k: '2-vayeilech-haftarah-hertz-rh-yk', f: 'b134-2-vayeilech-haftarah-hertz-rh-yk-cm.txt', bytes: 51071, last: 1324, ends: 25,
    sha: 'a3528a586001abbcfdb2d9ae586bcfc9d8c6c8dfe17bd89b0d60f45871e319a6',
    tabs: ['R1=HOS14:2-14:10', 'R2=MIC7:18-7:20', 'R3=JOE2:15-2:27'], labels: SECTIONS(3), type: 'Haftarah',
    row: VAYEILECH, text: 'Haftarah: Ashkenazim per Hertz:Between Rosh Hashanah and Yom Kippur', neighbour: 'Haftarah: Ashkenazim Hosea14:2-10;Micah7:18-20:Between Rosh Hashanah and Yom Kippur' },
  { k: '3-shlach-afternoon-korach', f: 'b134-3-shlach-afternoon-korach-cm.txt', bytes: 28512, last: 747, ends: 13,
    sha: '4b07eba4276825da0f6daa1cef365e66872649192e8af7cf398729582a4c0109',
    tabs: ['KOHEN=NUM16:1-16:3', 'LEVI=NUM16:4-16:7', 'SHLISHI=NUM16:8-16:13'], labels: THREE, type: 'Torah',
    row: SHLACH, text: 'Shabbat afternoon (Korach)', neighbour: 'Weekday' },
  { k: '4-pkudei-haftarah-ashkenazim', f: 'b134-4-pkudei-haftarah-ashkenazim-cm.txt', bytes: 52433, last: 1344, ends: 22,
    sha: '62cb8b757e3ef335bb1533e0f37b3adca10915b5f2e24b0623a91703fda6aca3',
    tabs: ['R1=1KI7:51-8:21'], labels: SECTIONS(1), type: 'Haftarah',
    row: PKUDEI, text: 'Haftarah: Ashkenazim', neighbour: 'Haftarah: Sephardim' },
  { k: '5-toldot-afternoon-vayeitzei', f: 'b134-5-toldot-afternoon-vayeitzei-cm.txt', bytes: 30381, last: 795, ends: 13,
    sha: 'ec23dbd9f83ce42a382a26e4fdca1a64729c89b7f540ab8b1d3d20cb983a250c',
    tabs: ['KOHEN=GEN28:10-28:12', 'LEVI=GEN28:13-28:17', 'SHLISHI=GEN28:18-28:22'], labels: THREE, type: 'Torah',
    row: TOLDOT, text: 'Shabbat afternoon (Vayeitzei)', neighbour: 'Weekday' },
  { k: '6-kdoshim-shabbat-2024', f: 'b134-6-kdoshim-shabbat-2024-cm.txt', bytes: 143721, last: 3693, ends: 67,
    sha: '267af764dc6a2ce992d6264d5d48cf285f67f0975d2cc3fa75dafd8dd4dad03f',
    tabs: ['KOHEN=LEV19:1-19:14', 'LEVI=LEV19:15-19:22', 'SHLISHI=LEV19:23-19:32', 'REVII=LEV19:33-19:37', 'CHAMISHI=LEV20:1-20:7',
      'SHISHI=LEV20:8-20:22', 'SHVII=LEV20:23-20:27', 'MAFTIR=LEV20:25-20:27'],
    labels: ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir'], type: 'Torah',
    row: KDOSHIM, text: 'Shabbat', neighbour: 'Shabbat afternoon (Emor)' },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => line(c.row.iso, c.row.label, c.text, c.row.cycle, c.row.loc);
const at = (o: number) => pickerRange(absFromIso(DAY), o);
const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const rowsIn = (o: number, loc: Locale = 'diaspora') => { const r = at(o); return pickerRows(r.from, r.to, loc, 'all').map((x) => `${x.label} ${x.dates}`); };

describe('b134: phase 2, six readings whole in Common Melody', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k} opens the tabs its Details and tab row show, from a row whose groups list the lines its picker shot shows`, () => {
      const gs = rowOf(c.row.iso, c.row.label, c.row.cycle, c.row.loc).groups.map((g) => [g.title, ...g.items.map((i) => i.label)]);
      expect(gs).toEqual(c.row.shown);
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
  it('positive control: the six goldens are six different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('the ranges and rows each pick was made in, from capture day 2026-12-13 (pinned, not the clock); item 2 at -1 year, item 6 at -2 years', () => {
    // the picker shots print these ranges
    for (const o of [0, -1, -2]) expect(lab(at(o)), `offset ${o}`).toBe(RANGES[o]);
    for (const row of ROWS) {
      const rs = rowsIn(row.offset, row.loc), i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} ${row.iso}`).toEqual(row.around);
    }
    // the known slip: the shot's row above Nitzavim is not ours, and is the only row of item 2's shot that differs
    const shot = VAYEILECH.around.map((x) => (x === SLIP.ours ? SLIP.shot : x));
    expect(shot.filter((x, i) => x !== VAYEILECH.around[i])).toEqual([SLIP.shot]);
    expect(rowsIn(-1)).not.toContain(SLIP.shot);
    // red: K'doshim 11-May-2024 is not in the default or -1 year ranges; Vayeilech 27-Sep-2025 not in the default range
    for (const o of [0, -1]) expect(rowsIn(o), `offset ${o}`).not.toContain("K'doshim 11-May-2024");
    expect(rowsIn(0)).not.toContain('Vayeilech 27-Sep-2025');
    // red: the day before shows other ranges
    expect(lab(pickerRange(absFromIso('2026-12-12'), 0))).not.toBe(RANGES[0]);
    expect(lab(pickerRange(absFromIso('2026-12-12'), -2))).not.toBe(RANGES[-2]);
  });
  it('red: a golden against another melody or a neighbour line is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), g = golden(c.f);
      for (const other of [SPIRO, BINDER]) {
        const s = styleOf(o, other);
        expect(s.name.trim(), c.k).toBe(other);
        expect(play(o, s) === g, `${c.k} in ${other}`).toBe(false);
      }
      const n = line(c.row.iso, c.row.label, c.neighbour, c.row.cycle, c.row.loc);
      expect(play(n) === g, `${c.k} vs ${c.neighbour}`).toBe(false);
    }
    // the gate's own comparison goes red on a one-byte change
    const c6 = caseOf('6-kdoshim-shabbat-2024'), call = play(optOf(c6)), g6 = golden(c6.f);
    const flipped = call.slice(0, 100000) + (call[100000] === 'A' ? 'B' : 'A') + call.slice(100001);
    expect(report(call, g6)).toBe('byte-identical');
    expect(report(flipped, g6)).not.toBe('byte-identical');
  });
}, 600000);
