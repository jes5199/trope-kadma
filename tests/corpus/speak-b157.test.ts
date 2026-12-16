// THE b157 GATE (reference batch 157, reference #53267, 2026-12-15: tt-handoff/shots/b157/README.txt, SHA256SUMS verified (22 files);
// copies in tests/fixtures/golden/b157-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in
// "Ashkenazic - Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is
// Verified in Common Melody too. TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab
// ticked, toolbar Play from the first tab's w1 to the end, one speak call each. All readings, Diaspora, the default range
// 25-Nov.-2025..4-Jan.-2028. CAPTURE DAY 2026-12-15 (pinned, not the clock). Item 3: the row selected first, then the cycle
// dropdown. Each item is opened from the picker row and line *-picker.png shows (rowOptions, Details = our tabs, *-top.png =
// the tab row).
//   1  Tisha B'Av 23-Jul-2026 "Haftarah: Haftarat Tisha B'Av-Shacharit-Eichah Melody" (Jer 8:13-9:23), "Melody" Common
//      Melody, "Eichah Melody" left on its default Spiro (b157-1-style.png: TWO melody boxes)      80,183 B  marks 0..2101
//   2  B'har+B'chukotai 9-May-2026 "Shabbat" (Lev 25:1-27:34, Maftir 27:32-34)                 291,366 B  marks 0..7467
//   3  Sh'lach 13-Jun-2026 (Triennial year 3) "Shabbat Triennial year 3" (Num 15:8-41, Shvii = Maftir 15:37-41)
//                                                                                                 81,089 B  marks 0..2092
// Results: docs/OBSERVED.md "reference batch 157".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType, stylesOfType, typeLabel } from '../../src/core/melody/styles';
import { auxLabel, auxType, melodyRowTypes } from '../../src/core/melody/auxMelody';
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
const CM = 'Ashkenazic - Common Melody', SPIRO = 'Ashkenazic - Spiro', BINDER = 'Ashkenazic - Binder', ROSEN = 'Ashkenazic - Rosen/JTS';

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
/** The option's second ("Eichah Melody") box on its default (b157-1-style.png: Spiro), or none. */
const auxDefault = (o: SedrotOption): Style | null => { const t = auxType(o); return t ? chosenStyle(styles, t, undefined)! : null; };
/** The toolbar's Play with nothing selected on the first tab, every tab ticked: the whole call. */
const play = (o: SedrotOption, style: Style = styleOf(o), aux: Style | null = auxDefault(o)) => {
  const r = readerChant(db, o, tabParts(o)[0].key, {}, playSpan({ kind: 'play' }, null, [], 0), style, DEFAULT_PREFS, aux);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
const verseEnds = (s: string) => (s.match(/\.\]/g) ?? []).length;
/** The string cut into verses: each verse is its marks up to and including the one carrying its end ('.]'); the
 *  toolbar Play's closing mark after the last verse end goes with the last verse. */
const verses = (s: string) => {
  const out: string[] = []; let cur = '';
  for (const m of splitMarks(s).marks) { cur += m; if (m.includes('.]')) { out.push(cur); cur = ''; } }
  if (cur) out[out.length - 1] += cur;
  return out;
};

const DAY = '2026-12-15';
const RANGE0 = '25-Nov.-2025..4-Jan.-2028';
/** A picker shot: the row and its cycle, its groups, and the left list's rows (`around`, the row at `at`; book headers left out). */
type Row = { iso: string; label: string; cycle: Cycle; shown: string[][]; around: string[]; at: number };
const TB = "Haftarah: Haftarat Tisha B'Av-";
// b157-1-picker.png: D'varim to Ha'azinu 2026
const TISHA: Row = { iso: '2026-07-23', label: "Tisha B'Av", cycle: 0,
  shown: [["Torah readings (Tisha B'Av)", "Tisha B'Av - Shacharit", "Tisha B'Av - Minchah"],
    ["Haftarah readings (Tisha B'Av)", `${TB}Shacharit-Standard Melody`, `${TB}Shacharit-Eichah Melody`, `${TB}Minchah-Ashkenazim`, `${TB}Minchah-Sephardim`],
    ["Megillah readings (Tisha B'Av)", 'Eichah/Lamentations']],
  around: ["D'varim 18-Jul-2026", "Tisha B'Av 23-Jul-2026", "Va'etchanan 25-Jul-2026", 'Eikev 1-Aug-2026', "R'eh 8-Aug-2026",
    'Rosh Chodesh Elul 13-Aug-2026/14-Aug-2026', 'Shoftim 15-Aug-2026', 'Ki Teitzei 22-Aug-2026', 'Ki Tavo 29-Aug-2026',
    'Nitzavim+Vayeilech 5-Sep-2026', 'Rosh Hashanah 12-Sep-2026/13-Sep-2026', 'Fast of Gedalia 14-Sep-2026', "Ha'azinu 19-Sep-2026"], at: 1 };
// b157-2-picker.png: Pesach to Sh'lach 2026
const BHAR: Row = { iso: '2026-05-09', label: "B'har+B'chukotai", cycle: 0,
  shown: [["Torah readings (B'har+B'chukotai)", 'Shabbat', "Shabbat afternoon (B'midbar)", 'Weekday'], ["Haftarah readings (B'har+B'chukotai)", 'Haftarah']],
  around: ['Pesach 2-Apr-2026 > 9-Apr-2026', "Sh'mini 11-Apr-2026", 'Rosh Chodesh Iyyar 17-Apr-2026/18-Apr-2026', "Tazria+M'tzora 18-Apr-2026",
    "Acharei+K'doshim 25-Apr-2026", 'Emor 2-May-2026', "B'har+B'chukotai 9-May-2026", "B'midbar 16-May-2026", 'Rosh Chodesh Sivan 17-May-2026',
    'Shavuot 22-May-2026/23-May-2026', 'Nasso 30-May-2026', "B'ha'alotcha 6-Jun-2026", "Sh'lach 13-Jun-2026"], at: 6 };
// b157-3-picker.png: B'har+B'chukotai to Mattot+Masei 2026, the cycle dropdown on "Triennial reading - year 3"
const SHLACH: Row = { iso: '2026-06-13', label: "Sh'lach", cycle: 3,
  shown: [["Torah readings (Sh'lach)", 'Shabbat Triennial year 3', 'Shabbat afternoon (Korach)', 'Weekday'], ["Haftarah readings (Sh'lach)", 'Haftarah']],
  around: ["B'har+B'chukotai 9-May-2026", "B'midbar 16-May-2026", 'Rosh Chodesh Sivan 17-May-2026', 'Shavuot 22-May-2026/23-May-2026',
    'Nasso 30-May-2026', "B'ha'alotcha 6-Jun-2026", "Sh'lach 13-Jun-2026", 'Rosh Chodesh Tammuz 15-Jun-2026/16-Jun-2026', 'Korach 20-Jun-2026',
    'Chukkat+Balak 27-Jun-2026', 'Fast of Tammuz 2-Jul-2026', 'Pinchas 4-Jul-2026', 'Mattot+Masei 11-Jul-2026'], at: 6 };
const ROWS = [TISHA, BHAR, SHLACH];

/** A line to sing instead: of the same row on another cycle, or of another row. */
type Other = { text: string; cycle?: Cycle; iso?: string; label?: string };
type Case = { k: string; f: string; bytes: number; last: number; ends: number; sha: string; tabs: string[]; labels: string[]; top: string[];
  type: string; row: Row; text: string; details: string[]; neighbours: Other[] };
const SEVEN = ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir'];
const RULE = '---------------------';
const det = (head: string, ranges: string[], names = ['Kohen', 'Levi', 'Shlishi', 'Revii', 'Chamishi', 'Shishi', 'Shvii', 'Maftir']) =>
  [head, 'Torah', RULE, ...ranges.map((r, i) => `${names[i]}: ${r}`)];
const tabs = (rs: string[], keys = ['KOHEN', 'LEVI', 'SHLISHI', 'REVII', 'CHAMISHI', 'SHISHI', 'SHVII', 'MAFTIR']) => rs.map((r, i) => `${keys[i]}=${r}`);
const top = (book: string, rs: string[]) => rs.map((r) => { const [a, b] = r.replace(/^[A-Z]+/, '').split('-'); return `${book}. ${a}-${b}`; });
const BHAR_R = ['LEV25:1-25:18', 'LEV25:19-25:28', 'LEV25:29-25:38', 'LEV25:39-26:9', 'LEV26:10-26:46', 'LEV27:1-27:15', 'LEV27:16-27:34', 'LEV27:32-27:34'];
const SHLACH_R = ['NUM15:8-15:10', 'NUM15:11-15:16', 'NUM15:17-15:21', 'NUM15:22-15:26', 'NUM15:27-15:31', 'NUM15:32-15:36', 'NUM15:37-15:41', 'NUM15:37-15:41'];
const CASES: Case[] = [
  { k: '1-tishabav-haf-eichah', f: 'b157-1-tishabav-haf-eichah-cm.txt', bytes: 80183, last: 2101, ends: 34,
    sha: '7fa3985ae235b7784c6afc59bb1b53a7a06303ed958eed0ad9aa96f9f7ac400e', tabs: ['R1=JER8:13-9:23'], labels: ['Section 1'], top: ['Jer. 8:13-9:23'],
    type: 'Haftarah', row: TISHA, text: `${TB}Shacharit-Eichah Melody`,
    details: [`${TB}Shacharit-Eichah Melody`, 'Haftarah', RULE, 'Reading section 1: JER8:13-9:23'],
    neighbours: [{ text: `${TB}Shacharit-Standard Melody` }, { text: `${TB}Minchah-Ashkenazim` },
      { text: 'Haftarah - Eichah Melody', iso: '2026-07-18', label: "D'varim" }] },
  { k: '2-bhar-bchukotai-shabbat', f: 'b157-2-bhar-bchukotai-shabbat-cm.txt', bytes: 291366, last: 7467, ends: 138,
    sha: 'e1f37d5ff8f8dd9ca5feb56133cf11caa32d39cf60b88769058597c404e05d96', tabs: tabs(BHAR_R), labels: SEVEN, top: top('Lev', BHAR_R),
    type: 'Torah', row: BHAR, text: 'Shabbat', details: det("B'har+B'chukotai: Shabbat", BHAR_R),
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat Triennial year 3', cycle: 3 },
      { text: 'Shabbat', iso: '2026-05-02', label: 'Emor' }, { text: 'Shabbat', iso: '2026-05-16', label: "B'midbar" }] },
  { k: '3-shlach-triennial-3', f: 'b157-3-shlach-triennial-3-cm.txt', bytes: 81089, last: 2092, ends: 39,
    sha: 'c5079ef034f6c5caa0cec132bdfa5500800a7765d19f096f60fbdb1ff9933b88', tabs: tabs(SHLACH_R), labels: SEVEN, top: top('Num', SHLACH_R),
    type: 'Torah', row: SHLACH, text: 'Shabbat Triennial year 3', details: det("Sh'lach: Shabbat Triennial year 3", SHLACH_R),
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 3', iso: '2026-06-06', label: "B'ha'alotcha" }, { text: 'Shabbat Triennial year 3', iso: '2026-06-20', label: 'Korach' }] },
];
/** neighbour lines that are reference goldens themselves: ours sings each byte for byte (a second, independent anchor) */
const GOLDEN_NEIGHBOURS: [string, Other, string][] = [
  ['2-bhar-bchukotai-shabbat', { text: 'Shabbat Triennial year 3', cycle: 3 }, 'b137-9-bhar-bchukotai-triennial-3-cm.txt'],
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => line(c.row.iso, c.row.label, c.text, c.row.cycle);
const otherOf = (c: Case, n: Other) => line(n.iso ?? c.row.iso, n.label ?? c.row.label, n.text, n.cycle ?? c.row.cycle);
const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const rowsIn = (day: string) => { const r = pickerRange(absFromIso(day), 0, 'diaspora'); return pickerRows(r.from, r.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`); };
const groupsOf = (row: Row, cy: Cycle = row.cycle) => rowOf(row.iso, row.label, cy).groups.map((g) => [g.title, ...g.items.map((i) => i.label)]);
const linesOn = (row: Row, cy: Cycle) => rowOf(row.iso, row.label, cy).groups[0].items.map((i) => i.label);

describe('b157: phase 2, three readings whole in Common Melody', () => {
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
      expect(typeLabel(styleType(o.type)), c.k).toBe(c.type);
    });
    it(`BYTE GATE: ${c.k}`, () => {
      const o = play(optOf(c)), g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
  }
  it('positive control: the three goldens are three different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('What you hear (b157-1-style.png): item 1 shows TWO melody boxes, "Melody" (Haftarah styles) and "Eichah Melody" on its default Spiro; items 2, 3 one box (b157-2/3-style.png)', () => {
    const o1 = optOf(caseOf('1-tishabav-haf-eichah'));
    expect(melodyRowTypes(o1)).toEqual({ melody: 'Haftarah', aux: 'Eichah' });
    expect(auxLabel(auxType(o1)!)).toBe('Eichah Melody:');
    // HearPanel.tsx shows the second label as "Eichah" over "Melody:", as the shot does
    expect(auxLabel(auxType(o1)!).replace(/ Melody:$/, '')).toBe('Eichah');
    expect(auxDefault(o1)!.name.trim()).toBe(SPIRO);
    expect(stylesOfType(styles, 'Haftarah').map((s) => s.name.trim())).toContain(CM);
    expect(stylesOfType(styles, 'Eichah').map((s) => s.name.trim())).toContain(SPIRO);
    for (const k of ['2-bhar-bchukotai-shabbat', '3-shlach-triennial-3']) expect(melodyRowTypes(optOf(caseOf(k))), k).toEqual({ melody: 'Torah', aux: null });
  });
  // The reference asked which verses the "Eichah Melody" box governs: Jer 8:13-9:21 (32 verses) in Spiro, the last two (9:22-23)
  // in the "Melody" box's Common Melody (auxMelody.ts STANDARD_ENDS 'JER8:13-9:23', b110 1's split, here in Common Melody).
  // Those two keep Common Melody's notes and lengths but not its pitch: AUX-PITCH (events.ts, R-EICHAH-T) sings every note
  // from the first aux verse to the end of the call at the reading style's T, so 9:22-23 are Common Melody a fifth higher
  // (220 -> 329) than the all-Common-Melody call sings them. (b110 1 in Weisberg compared equal with the pitch in.)
  it('item 1: the "Eichah Melody" box governs Jer 8:13-9:21 (Spiro); 9:22-23 are the "Melody" box\'s Common Melody, at the AUX-PITCH T', () => {
    const c = caseOf('1-tishabav-haf-eichah'), o = optOf(c), g = golden(c.f);
    expect(auxType(o)).toBe('Eichah');
    const nm = (x: string) => x.replace(/\[:index mark \d+\]/g, '');
    const tune = (x: string) => nm(x).replace(/<(\d+),\d*>/g, '<$1>'); // phonemes and lengths, the pitch left out
    const gv = verses(g), plain = verses(play(o, styleOf(o), null));
    expect([gv.length, plain.length]).toEqual([c.ends, c.ends]);
    const last2 = gv.map((_, i) => i >= gv.length - 2);
    expect(gv.map((v, i) => tune(v) === tune(plain[i]))).toEqual(last2);
    // the pitch: no verse is the all-Common-Melody call's with the pitch in; 9:22 starts at 329 where that call has 220
    expect(gv.map((v, i) => nm(v) === nm(plain[i]))).toEqual(gv.map(() => false));
    expect([/\[K <0,(\d+)>/.exec(gv[32])![1], /\[K <0,(\d+)>/.exec(plain[32])![1]]).toEqual(['329', '220']);
    // positive control: the comparison can say yes
    expect(plain.every((v, i) => tune(v) === tune(plain[i]))).toBe(true);
    // red: without the second melody (all Common Melody, as the "Standard Melody" line sings it) it is not the golden
    expect(play(o, styleOf(o), null) === g).toBe(false);
    // red: the Eichah box on Rosen/JTS changes 8:13-9:21 and leaves 9:22-23 alone (byte for byte: the same T)
    const alt = chosenStyle(styles, 'Eichah', ROSEN)!;
    expect(alt.name.trim()).toBe(ROSEN);
    const av = verses(play(o, styleOf(o), alt));
    expect(av.map((v, i) => nm(v) === nm(gv[i]))).toEqual(last2);
  });
  it('item 1 against b25-3c (the same line in the default Haftarah melody, Spiro aux, an aliyah-mode Play): equal up to the last verse end, the toolbar Play adds its closing mark', () => {
    const g = golden('b157-1-tishabav-haf-eichah-cm.txt'), b25 = golden('b25-3c-tishabav-shacharit-haftarah-eichah-melody.txt');
    expect(chosenStyle(styles, 'Haftarah', undefined)!.name.trim()).toBe(CM);
    const cut = g.lastIndexOf('.]') + 2;
    expect(b25.endsWith('.]  [JH]')).toBe(true);
    expect(g.slice(0, cut)).toBe(b25.slice(0, -'  [JH]'.length));
    expect(g.slice(cut)).toBe('[:index mark 2101][JH<978,>-]  [JH]');
  });
  it('the range and rows each pick was made in, on capture day 2026-12-15 (pinned, not the clock)', () => {
    expect(lab(pickerRange(absFromIso(DAY), 0, 'diaspora'))).toBe(RANGE0);
    const rs = rowsIn(DAY);
    for (const row of ROWS) {
      const i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} ${row.iso}`).toEqual(row.around);
    }
    // red: the day before shows another default range
    expect(lab(pickerRange(absFromIso('2026-12-14'), 0, 'diaspora'))).toBe('24-Nov.-2025..3-Jan.-2028');
  });
  it('the cycle dropdown: item 3\'s line exists only with year 3; item 2\'s Annual "Shabbat" only on Annual', () => {
    expect(linesOn(SHLACH, 3)).toContain('Shabbat Triennial year 3');
    for (const cy of [0, 1, 2] as const) expect(linesOn(SHLACH, cy), `cycle ${cy}`).not.toContain('Shabbat Triennial year 3');
    expect(linesOn(BHAR, 0)).toContain('Shabbat');
    for (const cy of [1, 2, 3] as const) expect(linesOn(BHAR, cy), `cycle ${cy}`).not.toContain('Shabbat');
  });
  it('pinned equal: neighbour lines that are door goldens (b137-9) are sung byte for byte', () => {
    for (const [k, n, g] of GOLDEN_NEIGHBOURS) {
      const c = caseOf(k);
      expect(c.neighbours, k).toContainEqual(n);
      expect(report(play(otherOf(c, n)), golden(g)), `${k} vs ${g}`).toBe('byte-identical');
    }
  });
  it('red: a golden against another melody or a neighbour line (another cycle year or Annual, the row before or after, the other Eichah-melody haftarah) is not byte-identical', () => {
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
