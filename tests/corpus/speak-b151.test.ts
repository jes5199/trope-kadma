// THE b151 GATE (reference batch 151, reference #53208, 2026-12-15: tt-handoff/shots/b151/README.txt, SHA256SUMS verified (29 files);
// copies in tests/fixtures/golden/b151-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in
// "Ashkenazic - Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is
// Verified in Common Melody too. TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab
// ticked, toolbar Play from the first tab's w1 to the end, one speak call each. All readings, Diaspora, the default range
// 25-Nov.-2025..4-Jan.-2028. CAPTURE DAY 2026-12-15 (pinned, not the clock). Triennial items: the row selected first,
// then the cycle dropdown. Each is opened from the picker row and line *-picker.png shows (rowOptions, Details = our tabs,
// *-top.png = the tab row).
//   1  B'reisheet 10-Oct-2026 (Triennial year 2) "Shabbat Triennial year 2" (Gen 2:4-4:26 in seven, Maftir 4:23-26)
//                                                                                                               160,781 B  marks 0..4131
//   2  Tzav 28-Mar-2026 (Triennial year 2) "Shabbat Triennial year 2" (Lev 7:11-38, Shvii = Maftir 7:35-38)    71,237 B  marks 0..1848
//   3  Yitro 7-Feb-2026 (Triennial year 1) "Shabbat Triennial year 1" (Exo 18:1-27, Shvii = Maftir 18:24-27)   70,885 B  marks 0..1837
//   4  T'tzaveh 20-Feb-2027 (Triennial year 2) "Shabbat Triennial year 2" (Exo 28:31-29:18, Shvii = Maftir 29:15-18)
//                                                                                                                72,531 B  marks 0..1865
// Results: docs/OBSERVED.md "reference batch 151".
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
  const t = auxType(o), aux = t ? chosenStyle(styles, t, style.name)! : null;
  const r = readerChant(db, o, tabParts(o)[0].key, {}, playSpan({ kind: 'play' }, null, [], 0), style, DEFAULT_PREFS, aux);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
const verseEnds = (s: string) => (s.match(/\.\]/g) ?? []).length;
const DAY = '2026-12-15';
const RANGE0 = '25-Nov.-2025..4-Jan.-2028';
/** A picker shot: the row and its cycle, its lines, and the left list's rows (`around`, the row at `at`; book headers left out). */
type Row = { iso: string; label: string; cycle: Cycle; shown: string[][]; around: string[]; at: number };
// b151-1-picker.png: V'zot Hab'rachah to Tol'dot 2026 (the rows b150-1-picker.png showed)
const GEN26 = ["V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026", 'Sukkot 26-Sep-2026 > 1-Oct-2026', 'Hoshana Rabbah 2-Oct-2026', "Sh'mini Atzeret 3-Oct-2026",
  'Simchat Torah 4-Oct-2026', "B'reisheet 10-Oct-2026", 'Rosh Chodesh Heshvan 11-Oct-2026/12-Oct-2026', 'Noach 17-Oct-2026', "Lech L'cha 24-Oct-2026",
  'Vayeira 31-Oct-2026', 'Chayei Sarah 7-Nov-2026', 'Rosh Chodesh Kislev 10-Nov-2026/11-Nov-2026', "Tol'dot 14-Nov-2026"];
const BREISHEET: Row = { iso: '2026-10-10', label: "B'reisheet", cycle: 2,
  shown: [["Torah readings (B'reisheet)", 'Shabbat Triennial year 2', 'Shabbat afternoon (Noach)', 'Weekday'],
    ["Haftarah readings (B'reisheet)", 'Haftarah: Shabbat Erev Rosh Chodesh']], around: GEN26, at: 5 };
// b151-2-picker.png: Ki Tissa to B'har+B'chukotai 2026
const TZAV: Row = { iso: '2026-03-28', label: 'Tzav', cycle: 2,
  shown: [['Torah readings (Tzav)', 'Shabbat Triennial year 2', "Shabbat afternoon (Sh'mini)", 'Weekday'],
    ['Haftarah readings (Tzav)', 'Haftarah: Shabbat HaGadol']],
  around: ['Ki Tissa 7-Mar-2026', "Vayakhel+P'kudei 14-Mar-2026", 'Rosh Chodesh Nisan 19-Mar-2026', 'Vayikra 21-Mar-2026', 'Tzav 28-Mar-2026',
    'Pesach 2-Apr-2026 > 9-Apr-2026', "Sh'mini 11-Apr-2026", 'Rosh Chodesh Iyyar 17-Apr-2026/18-Apr-2026', "Tazria+M'tzora 18-Apr-2026",
    "Acharei+K'doshim 25-Apr-2026", 'Emor 2-May-2026', "B'har+B'chukotai 9-May-2026"], at: 4 };
// b151-3-picker.png: Sh'mot to Vayakhel+P'kudei 2026
const YITRO: Row = { iso: '2026-02-07', label: 'Yitro', cycle: 1,
  shown: [['Torah readings (Yitro)', 'Shabbat Triennial year 1', 'Shabbat afternoon (Mishpatim)', 'Weekday'],
    ['Haftarah readings (Yitro)', 'Haftarah: Most Ashkenazim', 'Haftarah: Sephardim and Chabad']],
  around: ["Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026", 'Rosh Chodesh Shevat 19-Jan-2026', 'Bo 24-Jan-2026', "B'shalach 31-Jan-2026", 'Yitro 7-Feb-2026',
    'Mishpatim 14-Feb-2026', 'Rosh Chodesh Adar 17-Feb-2026/18-Feb-2026', "T'rumah 21-Feb-2026", "T'tzaveh 28-Feb-2026", 'Fast of Esther 2-Mar-2026',
    'Purim 3-Mar-2026', 'Ki Tissa 7-Mar-2026', "Vayakhel+P'kudei 14-Mar-2026"], at: 5 };
// b151-4-picker.png: B'shalach to Purim 2027
const TTZAVEH: Row = { iso: '2027-02-20', label: "T'tzaveh", cycle: 2,
  shown: [["Torah readings (T'tzaveh)", 'Shabbat Triennial year 2', 'Shabbat afternoon (Ki Tissa)', 'Weekday'], ["Haftarah readings (T'tzaveh)", 'Haftarah']],
  around: ["B'shalach 23-Jan-2027", 'Yitro 30-Jan-2027', 'Mishpatim 6-Feb-2027', 'Rosh Chodesh Adar I 7-Feb-2027/8-Feb-2027', "T'rumah 13-Feb-2027",
    "T'tzaveh 20-Feb-2027", 'Ki Tissa 27-Feb-2027', 'Vayakhel 6-Mar-2027', 'Rosh Chodesh Adar II 9-Mar-2027/10-Mar-2027', "P'kudei 13-Mar-2027",
    'Vayikra 20-Mar-2027', 'Fast of Esther 22-Mar-2027', 'Purim 23-Mar-2027'], at: 5 };
const ROWS = [BREISHEET, TZAV, YITRO, TTZAVEH];

/** A line to sing instead: of the same row on another cycle, or of another row. */
type Other = { text: string; cycle?: Cycle; iso?: string; label?: string };
type Case = { k: string; f: string; bytes: number; last: number; ends: number; sha: string; tabs: string[]; top: string[]; details: string[];
  row: Row; text: string;
  /** neighbour lines that sing another string (red; no other cycle year sings any of these four strings) */
  neighbours: Other[] };
const SEVEN = ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir'];
const RULE = '---------------------';
const det = (head: string, ranges: string[], names = ['Kohen', 'Levi', 'Shlishi', 'Revii', 'Chamishi', 'Shishi', 'Shvii', 'Maftir']) =>
  [head, 'Torah', RULE, ...ranges.map((r, i) => `${names[i]}: ${r}`)];
const tabs = (rs: string[], keys = ['KOHEN', 'LEVI', 'SHLISHI', 'REVII', 'CHAMISHI', 'SHISHI', 'SHVII', 'MAFTIR']) => rs.map((r, i) => `${keys[i]}=${r}`);
const top = (book: string, rs: string[]) => rs.map((r) => { const [a, b] = r.replace(/^[A-Z]+/, '').split('-'); return `${book}. ${a}-${b}`; });
const BREISHEET_R = ['GEN2:4-2:9', 'GEN2:10-2:19', 'GEN2:20-2:25', 'GEN3:1-3:21', 'GEN3:22-3:24', 'GEN4:1-4:18', 'GEN4:19-4:26', 'GEN4:23-4:26'];
const TZAV_R = ['LEV7:11-7:15', 'LEV7:16-7:18', 'LEV7:19-7:21', 'LEV7:22-7:27', 'LEV7:28-7:31', 'LEV7:32-7:34', 'LEV7:35-7:38', 'LEV7:35-7:38'];
const YITRO_R = ['EXO18:1-18:4', 'EXO18:5-18:8', 'EXO18:9-18:12', 'EXO18:13-18:16', 'EXO18:17-18:19', 'EXO18:20-18:23', 'EXO18:24-18:27', 'EXO18:24-18:27'];
const TTZAVEH_R = ['EXO28:31-28:35', 'EXO28:36-28:38', 'EXO28:39-28:43', 'EXO29:1-29:4', 'EXO29:5-29:9', 'EXO29:10-29:14', 'EXO29:15-29:18', 'EXO29:15-29:18'];
const CASES: Case[] = [
  { k: '1-breisheet-triennial-2', f: 'b151-1-breisheet-triennial-2-cm.txt', bytes: 160781, last: 4131, ends: 76,
    sha: 'fb5aae27af859ccf81fa488ce34607586efd1a35be4308237163536679dce928', tabs: tabs(BREISHEET_R), top: top('Gen', BREISHEET_R),
    details: det("B'reisheet: Shabbat Triennial year 2", BREISHEET_R), row: BREISHEET, text: 'Shabbat Triennial year 2',
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 2', iso: '2026-10-17', label: 'Noach' }] },
  { k: '2-tzav-triennial-2', f: 'b151-2-tzav-triennial-2-cm.txt', bytes: 71237, last: 1848, ends: 32,
    sha: 'c5d64ba7a6e29fbd6a10c84224ac94af0bf1acad46513bde71073986cb82ee3c', tabs: tabs(TZAV_R), top: top('Lev', TZAV_R),
    details: det('Tzav: Shabbat Triennial year 2', TZAV_R), row: TZAV, text: 'Shabbat Triennial year 2',
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 2', iso: '2026-03-21', label: 'Vayikra' }] },
  { k: '3-yitro-triennial-1', f: 'b151-3-yitro-triennial-1-cm.txt', bytes: 70885, last: 1837, ends: 31,
    sha: 'cfa904bb0f0cd3b52b07cf99c2ef1515467d2f456db8ed2c946299ef2f0cc583', tabs: tabs(YITRO_R), top: top('Exo', YITRO_R),
    details: det('Yitro: Shabbat Triennial year 1', YITRO_R), row: YITRO, text: 'Shabbat Triennial year 1',
    neighbours: [{ text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 1', iso: '2026-01-31', label: "B'shalach" }] },
  { k: '4-ttzaveh-triennial-2', f: 'b151-4-ttzaveh-triennial-2-cm.txt', bytes: 72531, last: 1865, ends: 35,
    sha: '6a91fcb2ab537c37ea1afea9c5f2ba20b5dba974e2245f79bb45521c4c5f1111', tabs: tabs(TTZAVEH_R), top: top('Exo', TTZAVEH_R),
    details: det("T'tzaveh: Shabbat Triennial year 2", TTZAVEH_R), row: TTZAVEH, text: 'Shabbat Triennial year 2',
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 2', iso: '2027-02-13', label: "T'rumah" }] },
];
const optOf = (c: Case) => line(c.row.iso, c.row.label, c.text, c.row.cycle);
const otherOf = (c: Case, n: Other) => line(n.iso ?? c.row.iso, n.label ?? c.row.label, n.text, n.cycle ?? c.row.cycle);
const rangeOn = (day: string, o: number) => pickerRange(absFromIso(day), o, 'diaspora');
const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const rowsIn = (day: string, o: number) => { const r = rangeOn(day, o); return pickerRows(r.from, r.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`); };
const groupsOf = (row: Row, cy: Cycle = row.cycle) => rowOf(row.iso, row.label, cy).groups.map((g) => [g.title, ...g.items.map((i) => i.label)]);
const linesOn = (row: Row, cy: Cycle) => rowOf(row.iso, row.label, cy).groups[0].items.map((i) => i.label);

describe('b151: phase 2, four Triennial readings whole in Common Melody', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last})`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k} opens the tabs its Details and tab row show, from a row whose groups list the lines its picker shot shows`, () => {
      expect(groupsOf(c.row)).toEqual(c.row.shown);
      const o = optOf(c);
      expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).toEqual(c.tabs);
      expect(tabParts(o).map((t) => t.label)).toEqual(SEVEN);
      expect(tabParts(o).map((t) => tabLabel(t.range))).toEqual(c.top);
      const { reading, it: item } = itemOf(c.row.iso, c.row.label, c.text, c.row.cycle);
      expect(detailsText(reading, item).split('\n')).toEqual(c.details);
      expect(styleOf(o).name.trim()).toBe(CM);
      expect(typeLabel(styleType(o.type)), c.k).toBe('Torah');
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
  it('the range and rows each pick was made in, on capture day 2026-12-15 (pinned, not the clock)', () => {
    expect(lab(rangeOn(DAY, 0))).toBe(RANGE0);
    const rs = rowsIn(DAY, 0);
    for (const row of ROWS) {
      const i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} ${row.iso}`).toEqual(row.around);
    }
    // red: the neighbouring offsets are other ranges; the day before shows another default range
    for (const other of [-1, 1]) expect(lab(rangeOn(DAY, other)), `offset ${other}`).not.toBe(RANGE0);
    expect(lab(rangeOn('2026-12-14', 0))).toBe('24-Nov.-2025..3-Jan.-2028');
  });
  it('the cycle dropdown: each item\'s Triennial line exists only with its own year', () => {
    for (const c of CASES) {
      expect(linesOn(c.row, c.row.cycle)).toContain(c.text);
      for (const cy of ([0, 1, 2, 3] as const).filter((x) => x !== c.row.cycle)) expect(linesOn(c.row, cy), `${c.k} cycle ${cy}`).not.toContain(c.text);
    }
  });
  it('red: a golden against another melody, the other cycle years, Annual, or the same year of the row before or after is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), g = golden(c.f);
      for (const other of [SPIRO, BINDER]) {
        const s = styleOf(o, other);
        expect(s.name.trim(), c.k).toBe(other);
        expect(play(o, s) === g, `${c.k} in ${other}`).toBe(false);
      }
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
