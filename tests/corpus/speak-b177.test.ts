// THE b177 GATE (reference batch 177, reference #53516, 2026-12-17/18: tt-handoff/shots/b177/README.txt, SHA256SUMS verified (32 files);
// copies in tests/fixtures/golden/b177-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in
// "Ashkenazic - Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is
// Verified in Common Melody too. TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab
// ticked, toolbar Play from the first tab's w1 to the end, one speak call each. All readings. Items 1-3 Diaspora, captured
// 2026-12-17 (default range 27-Nov.-2025..6-Jan.-2028); item 4 In Israel, captured just after midnight UTC on 2026-12-18
// (default range 28-Nov.-2025..7-Jan.-2028): each shot is pinned to its own day. Triennial items: the row selected first,
// then the cycle dropdown. Items 2-4 are opened from the picker row and line *-picker.png shows (rowOptions, Details = our
// tabs, *-top.png = the tab row). Item 1 as b171-3: Readings > Custom readings, type Torah, Rishon only (b177-1-dialog0.png
// / -dialog.png), unnamed, not saved, opened (b177-1-opened.png: "Customized reading", one tab Deu. 1:28-1:28), Play from w1.
//   1  Custom Torah, Rishon = DEU1:28-1:28                                                                                3,551 B  marks 0..93
//   2  Noach 17-Oct-2026 (Triennial year 1) "Shabbat Triennial year 1" (Gen 6:9-8:14, Maftir 8:12-14)                 119,878 B  marks 0..3103
//   3  Va'eira 17-Jan-2026 (Triennial year 3) "Shabbat Triennial year 3" (Exo 8:16-9:35, Maftir 9:33-35)               123,543 B  marks 0..3184
//   4  In Israel, Pesach 2-Apr-2026 > 8-Apr-2026 (Annual) "Israel - Intermed. Day 1" (Lev 22:26-23:44 in three, Num 28:19-25)  123,015 B  marks 0..3163
// Results: docs/OBSERVED.md "reference batch 177".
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
import { CUSTOM_TYPES, UNSAVED_TITLE, customCatalog, customType, openedName, rangeProblem, slotText } from '../../src/core/custom/custom';
import { rangeLabel as tabLabel } from '../../src/ui/AliyahTabs';
import { DEFAULT_PREFS, resolveSelection } from '../../src/ui/store';
import { playSpan, readerChant } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const CM = 'Ashkenazic - Common Melody', SPIRO = 'Ashkenazic - Spiro', BINDER = 'Ashkenazic - Binder', IDELSOHN = 'Sephardic - Moroccan - (Idelsohn)';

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
/** The classic Custom readings form's Open, unnamed, type Torah, Rishon only (b177-1-dialog.png). */
const custom = (range: string): SedrotOption => customCatalog([openedName({ name: '', type: 'torah', slots: { KOHEN: range } })], db)[0].options[0];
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

const DAY = '2026-12-17', DAY4 = '2026-12-18';
const RANGE0 = '27-Nov.-2025..6-Jan.-2028', RANGE4 = '28-Nov.-2025..7-Jan.-2028';
/** A picker shot: its capture day and location, the row and its cycle, its lines (`shown`, a prefix when the list
 *  scrolls), and the left list's rows (`around`, the row at `at`; book headers left out). */
type Row = { day: string; loc: Locale; iso: string; label: string; cycle: Cycle; shown: string[][]; around: string[]; at: number };
// b177-2-picker.png: Fast of Gedalia to Vayeira 2026 (D'varim's and B'reisheet's headers left out)
const NOACH: Row = { day: DAY, loc: 'diaspora', iso: '2026-10-17', label: 'Noach', cycle: 1,
  shown: [['Torah readings (Noach)', 'Shabbat Triennial year 1', "Shabbat afternoon (Lech L'Cha)", 'Weekday'], ['Haftarah readings (Noach)', 'Haftarah: Most Ashkenazim', 'Haftarah: Sephardim and Chabad']],
  around: ['Fast of Gedalia 14-Sep-2026', "Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026', "V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026", 'Sukkot 26-Sep-2026 > 1-Oct-2026',
    'Hoshana Rabbah 2-Oct-2026', "Sh'mini Atzeret 3-Oct-2026", 'Simchat Torah 4-Oct-2026', "B'reisheet 10-Oct-2026", 'Rosh Chodesh Heshvan 11-Oct-2026/12-Oct-2026',
    'Noach 17-Oct-2026', "Lech L'cha 24-Oct-2026", 'Vayeira 31-Oct-2026'], at: 10 };
// b177-3-picker.png: Sh'mot to Vayakhel+P'kudei 2026 (Sh'mot's header left out)
const VAEIRA: Row = { day: DAY, loc: 'diaspora', iso: '2026-01-17', label: "Va'eira", cycle: 3,
  shown: [["Torah readings (Va'eira)", 'Shabbat Triennial year 3', 'Shabbat afternoon (Bo)', 'Weekday'], ["Haftarah readings (Va'eira)", 'Haftarah']],
  around: ["Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026", 'Rosh Chodesh Shevat 19-Jan-2026', 'Bo 24-Jan-2026', "B'shalach 31-Jan-2026", 'Yitro 7-Feb-2026',
    'Mishpatim 14-Feb-2026', 'Rosh Chodesh Adar 17-Feb-2026/18-Feb-2026', "T'rumah 21-Feb-2026", "T'tzaveh 28-Feb-2026", 'Fast of Esther 2-Mar-2026',
    'Purim 3-Mar-2026', 'Ki Tissa 7-Mar-2026', "Vayakhel+P'kudei 14-Mar-2026"], at: 1 };
// b177-4-picker.png, In Israel on 2026-12-18: Mishpatim to Sh'mini 2026 (Vayikra's header left out); the lines list
// scrolls, so its first fourteen lines are pinned (the shot shows that far)
const PESACH: Row = { day: DAY4, loc: 'israel', iso: '2026-04-02', label: 'Pesach', cycle: 0,
  shown: [['Torah readings (Pesach)', 'Israel - Day 1 (Weekday)', 'Israel - Intermed. Day 1', 'Israel - Intermed. Day 2 (on Shabbat)', 'Israel - Intermed. Day 3 (on Sunday)',
    'Israel - Intermed. Day 4 (on Monday)', 'Israel - Intermed. Day 5', 'Israel - Day 7 (Weekday)', "Shabbat afternoon (Sh'mini)"],
    ['Haftarah readings (Pesach)', 'Haftarah: Pesach Day 1', 'Haftarah: Pesach Day 2', 'Haftarah: Pesach Shabbat Chol HaMoed (Most congregations)',
      'Haftarah: Pesach Shabbat Chol HaMoed (Some - EZE36:37-37:14)', 'Haftarah: Pesach Shabbat Chol HaMoed (Some - EZE37:1-37:17)']],
  around: ['Mishpatim 14-Feb-2026', 'Rosh Chodesh Adar 17-Feb-2026/18-Feb-2026', "T'rumah 21-Feb-2026", "T'tzaveh 28-Feb-2026", 'Fast of Esther 2-Mar-2026',
    'Purim 3-Mar-2026', 'Ki Tissa 7-Mar-2026', "Vayakhel+P'kudei 14-Mar-2026", 'Rosh Chodesh Nisan 19-Mar-2026', 'Vayikra 21-Mar-2026', 'Tzav 28-Mar-2026',
    'Pesach 2-Apr-2026 > 8-Apr-2026', "Sh'mini 11-Apr-2026"], at: 11 };
const ROWS = [NOACH, VAEIRA, PESACH];

/** A line to sing instead: of the same row on another cycle or location, or of another row. */
type Other = { text: string; cycle?: Cycle; iso?: string; label?: string; loc?: Locale };
type Case = { k: string; f: string; bytes: number; last: number; ends: number; sha: string; tabs: string[]; labels: string[]; top: string[];
  /** a catalogue item: its row and line, its Details pane, and neighbour lines that sing another string (red) */
  row?: Row; text?: string; details?: string[]; neighbours?: Other[];
  /** a custom item: its Rishon range (book, chapter, verse to chapter, verse), and ranges a verse longer or shorter (red) */
  range?: [string, number, number, number, number]; others?: string[] };
const SEVEN = ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir'];
const RULE = '---------------------';
const det = (head: string, ranges: string[], names = ['Kohen', 'Levi', 'Shlishi', 'Revii', 'Chamishi', 'Shishi', 'Shvii', 'Maftir']) =>
  [head, 'Torah', RULE, ...ranges.map((r, i) => `${names[i]}: ${r}`)];
const tabs = (rs: string[], keys = ['KOHEN', 'LEVI', 'SHLISHI', 'REVII', 'CHAMISHI', 'SHISHI', 'SHVII', 'MAFTIR']) => rs.map((r, i) => `${keys[i]}=${r}`);
const BOOK: Record<string, string> = { GEN: 'Gen', EXO: 'Exo', LEV: 'Lev', NUM: 'Num', DEU: 'Deu' };
const top = (rs: string[]) => rs.map((r) => { const [a, b] = r.slice(3).split('-'); return `${BOOK[r.slice(0, 3)]}. ${a}-${b}`; });
const NOACH_R = ['GEN6:9-6:16', 'GEN6:17-6:19', 'GEN6:20-6:22', 'GEN7:1-7:9', 'GEN7:10-7:16', 'GEN7:17-7:24', 'GEN8:1-8:14', 'GEN8:12-8:14'];
const VAEIRA_R = ['EXO8:16-8:23', 'EXO8:24-8:28', 'EXO9:1-9:7', 'EXO9:8-9:16', 'EXO9:17-9:21', 'EXO9:22-9:26', 'EXO9:27-9:35', 'EXO9:33-9:35'];
const PESACH_R = ['LEV22:26-23:8', 'LEV23:9-23:14', 'LEV23:15-23:44', 'NUM28:19-28:25'];
const FOUR = ['KOHEN', 'LEVI', 'SHLISHI', 'MAFTIR'];
const CASES: Case[] = [
  { k: '1-custom-deu1_28', f: 'b177-1-custom-deu1_28-cm.txt', bytes: 3551, last: 93, ends: 1,
    sha: '63f5e06b55a56a1a7fef12337f810e761a301c56a09d45e9c9532ead4358d6df', tabs: ['KOHEN=DEU1:28-1:28'], labels: ['Rishon'], top: ['Deu. 1:28-1:28'],
    range: ['DEU', 1, 28, 1, 28], others: ['DEU1:28-1:29', 'DEU1:27-1:28', 'DEU1:27-1:27', 'DEU1:29-1:29'] },
  { k: '2-noach-triennial-1', f: 'b177-2-noach-triennial-1-cm.txt', bytes: 119878, last: 3103, ends: 55,
    sha: '638a1d30b0170cbff59ee9b82b007193718ba80670254feb267158f1d570b964', tabs: tabs(NOACH_R), labels: SEVEN, top: top(NOACH_R),
    row: NOACH, text: 'Shabbat Triennial year 1', details: det('Noach: Shabbat Triennial year 1', NOACH_R),
    neighbours: [{ text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat Triennial year 3', cycle: 3 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 1', iso: '2026-10-10', label: "B'reisheet" }, { text: 'Shabbat Triennial year 1', iso: '2026-10-24', label: "Lech L'cha" }] },
  { k: '3-vaeira-triennial-3', f: 'b177-3-vaeira-triennial-3-cm.txt', bytes: 123543, last: 3184, ends: 51,
    sha: '0fc9a5e2804b0bb501ac9b3c5c6913e047a9447a09a7421fb031705b73333a82', tabs: tabs(VAEIRA_R), labels: SEVEN, top: top(VAEIRA_R),
    row: VAEIRA, text: 'Shabbat Triennial year 3', details: det("Va'eira: Shabbat Triennial year 3", VAEIRA_R),
    neighbours: [{ text: 'Shabbat Triennial year 1', cycle: 1 }, { text: 'Shabbat Triennial year 2', cycle: 2 }, { text: 'Shabbat', cycle: 0 },
      { text: 'Shabbat Triennial year 3', iso: '2026-01-10', label: "Sh'mot" }, { text: 'Shabbat Triennial year 3', iso: '2026-01-24', label: 'Bo' }] },
  { k: '4-pesach-israel-intermed-day1', f: 'b177-4-pesach-israel-intermed-day1-cm.txt', bytes: 123015, last: 3163, ends: 59,
    sha: '472a5d2c545caf70db1a6d568d9244c762423f95a57c7b3dcd72beabf1f1c3b1', tabs: tabs(PESACH_R, FOUR), labels: ['Rishon', 'Sheini', 'Shlishi', 'Maftir'],
    top: top(PESACH_R), row: PESACH, text: 'Israel - Intermed. Day 1', details: det('Pesach: Israel - Intermed. Day 1', PESACH_R, ['Kohen', 'Levi', 'Shlishi', 'Maftir']),
    // the Israel lines either side, and the Diaspora lines with the same verses (Day 2: Lev 22:26-23:44 in five) or the same place in the week, and
    // the Diaspora Intermed. Day 4 that b84-3 captured
    neighbours: [{ text: 'Israel - Day 1 (Weekday)' }, { text: 'Israel - Intermed. Day 2 (on Shabbat)' }, { text: 'Israel - Intermed. Day 3 (on Sunday)' },
      { text: 'Diaspora - Day 2', loc: 'diaspora' }, { text: 'Diaspora - Intermed. Day 1 (on Shabbat)', loc: 'diaspora' }, { text: 'Diaspora - Intermed. Day 2 (on Sunday)', loc: 'diaspora' },
      { text: 'Diaspora - Intermed. Day 4', loc: 'diaspora' }] },
];
/** neighbour lines that are reference goldens themselves: ours sings each byte for byte (a second, independent anchor) */
const GOLDEN_NEIGHBOURS: [string, Other, string, string?][] = [
  ['2-noach-triennial-1', { text: 'Shabbat Triennial year 3', cycle: 3 }, 'b150-1-noach-triennial-3-cm.txt'],
  ['2-noach-triennial-1', { text: 'Shabbat Triennial year 1', iso: '2026-10-10', label: "B'reisheet" }, 'b154-5-breisheet-triennial-1-cm.txt'],
  ['2-noach-triennial-1', { text: 'Shabbat Triennial year 1', iso: '2026-10-24', label: "Lech L'cha" }, 'b159-4-lech-lcha-triennial-1-cm.txt'],
  // the same row's Annual line in Idelsohn (b107-3)
  ['2-noach-triennial-1', { text: 'Shabbat', cycle: 0 }, 'b107-3-noach-shabbat.txt', IDELSOHN],
  ['3-vaeira-triennial-3', { text: 'Shabbat Triennial year 1', cycle: 1 }, 'b156-5-vaeira-triennial-1-cm.txt'],
  ['3-vaeira-triennial-3', { text: 'Shabbat Triennial year 2', cycle: 2 }, 'b168-2-vaeira-triennial-2-cm.txt'],
  ['3-vaeira-triennial-3', { text: 'Shabbat Triennial year 3', iso: '2026-01-10', label: "Sh'mot" }, 'b165-1-shmot-triennial-3-cm.txt'],
  // the same row's Annual line in Idelsohn (b105-3)
  ['3-vaeira-triennial-3', { text: 'Shabbat', cycle: 0 }, 'b105-3-vaeira-shabbat.txt', IDELSOHN],
  // the same row's Diaspora "Intermed. Day 4" (b84-3)
  ['4-pesach-israel-intermed-day1', { text: 'Diaspora - Intermed. Day 4', loc: 'diaspora' }, 'b84-3-pesach-int4.txt'],
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const rangeOf = (c: Case) => slotText(...c.range!);
const optOf = (c: Case) => (c.range ? custom(rangeOf(c)) : line(c.row!.iso, c.row!.label, c.text!, c.row!.cycle, c.row!.loc));
const otherOf = (c: Case, n: Other) => line(n.iso ?? c.row!.iso, n.label ?? c.row!.label, n.text, n.cycle ?? c.row!.cycle, n.loc ?? c.row!.loc);
const rangeOn = (day: string, o = 0, loc: Locale = 'diaspora') => pickerRange(absFromIso(day), o, loc);
const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const rowsIn = (day: string, loc: Locale) => { const r = rangeOn(day, 0, loc); return pickerRows(r.from, r.to, loc, 'all').map((x) => `${x.label} ${x.dates}`); };
const groupsOf = (row: Row) => rowOf(row.iso, row.label, row.cycle, row.loc).groups.map((g) => [g.title, ...g.items.map((i) => i.label.trim())]);
const linesOn = (row: Row, cy: Cycle, loc: Locale = row.loc) => rowOf(row.iso, row.label, cy, loc).groups[0].items.map((i) => i.label);
/** the shot's lines: whole groups, the last one a prefix where the list scrolls */
const shownIn = (row: Row) => groupsOf(row).slice(0, row.shown.length).map((g, i) => g.slice(0, row.shown[i].length));

describe('b177: phase 2, four readings whole in Common Melody', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k} opens the tabs its ${c.row ? 'Details and ' : ''}tab row show${c.row ? ', from a row whose groups list the lines its picker shot shows' : ''}`, () => {
      if (c.row) expect(shownIn(c.row)).toEqual(c.row.shown);
      const o = optOf(c);
      expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).toEqual(c.tabs);
      expect(tabParts(o).map((t) => t.label)).toEqual(c.labels);
      expect(tabParts(o).map((t) => tabLabel(t.range))).toEqual(c.top);
      if (c.row) {
        const { reading, it: item } = itemOf(c.row.iso, c.row.label, c.text!, c.row.cycle, c.row.loc);
        expect(detailsText(reading, item).split('\n')).toEqual(c.details);
      }
      expect(styleOf(o).name.trim()).toBe(CM);
      expect(typeLabel(styleType(o.type)), c.k).toBe('Torah');
      // What you hear (b177-*-style.png): one melody box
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
  it('the custom dialog (b177-1-dialog.png): type Torah, the eight slots, Rishon set by Edit and nothing else; opened as "Customized reading"', () => {
    expect(CUSTOM_TYPES.map((t) => t.label)).toEqual(['Torah', 'Haftarah', 'Megillah', 'High Holidays Torah']);
    expect(customType('torah').slots.map((s) => s.label)).toEqual(['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', 'Shvii', 'Maftir']);
    const c = caseOf('1-custom-deu1_28');
    expect(rangeOf(c)).toBe('DEU1:28-1:28');
    expect(rangeProblem(db, 'torah', rangeOf(c))).toBeNull();
    expect(openedName({ name: '', type: 'torah', slots: { KOHEN: rangeOf(c) } }).name).toBe(UNSAVED_TITLE);
    expect(UNSAVED_TITLE).toBe('Customized reading');
  });
  it('the range and rows each pick was made in, on its own capture day (2026-12-17 for items 2-3 Diaspora, 2026-12-18 for item 4 In Israel; pinned, not the clock)', () => {
    expect(lab(rangeOn(DAY))).toBe(RANGE0);
    expect(lab(rangeOn(DAY4, 0, 'israel'))).toBe(RANGE4);
    for (const row of ROWS) {
      const rs = rowsIn(row.day, row.loc), i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} ${row.iso}`).toEqual(row.around);
    }
    // red: each day shows another default range than the other, and so do the day before and the neighbouring offsets
    expect(lab(rangeOn(DAY, 0, 'israel'))).toBe(RANGE0);
    expect(lab(rangeOn(DAY4))).toBe(RANGE4);
    expect(lab(rangeOn('2026-12-16'))).toBe('26-Nov.-2025..5-Jan.-2028');
    for (const other of [-1, 1]) {
      expect(lab(rangeOn(DAY, other)), `offset ${other}`).not.toBe(RANGE0);
      expect(lab(rangeOn(DAY4, other, 'israel')), `offset ${other}`).not.toBe(RANGE4);
    }
    // red: the Pesach row reads 2-Apr > 8-Apr In Israel only (Diaspora: to 9-Apr), and its Israel lines are not Diaspora's
    expect(rowsIn(DAY4, 'diaspora')).not.toContain(PESACH.around[PESACH.at]);
    expect(rowsIn(DAY4, 'diaspora')).toContain('Pesach 2-Apr-2026 > 9-Apr-2026');
    expect(linesOn(PESACH, 0, 'diaspora')).not.toContain(caseOf('4-pesach-israel-intermed-day1').text);
  });
  it("the cycle dropdown: each Triennial item's line exists only with its own cycle year (year 1 for item 2, year 3 for item 3); item 4's holiday line on every cycle", () => {
    for (const c of CASES.filter((x) => x.row)) {
      expect(linesOn(c.row!, c.row!.cycle)).toContain(c.text);
      for (const cy of ([0, 1, 2, 3] as const).filter((x) => x !== c.row!.cycle)) {
        if (c.row === PESACH) expect(linesOn(c.row!, cy), `${c.k} cycle ${cy}`).toContain(c.text);
        else expect(linesOn(c.row!, cy), `${c.k} cycle ${cy}`).not.toContain(c.text);
      }
    }
  });
  it('pinned equal: neighbour lines that are door goldens (b150-1, b154-5, b159-4, b156-5, b168-2, b165-1, b84-3; b107-3 and b105-3 in Idelsohn) are sung byte for byte', () => {
    for (const [k, n, g, st] of GOLDEN_NEIGHBOURS) {
      const c = caseOf(k), o = otherOf(c, n);
      expect(c.neighbours, k).toContainEqual(n);
      expect(report(play(o, st ? styleOf(o, st) : styleOf(o)), golden(g)), `${k} vs ${g}`).toBe('byte-identical');
    }
  });
  it('red: a golden against another melody, a neighbour line (another cycle year or Annual, the row before or after, another Pesach line In Israel or in the Diaspora) or a custom range a verse longer or shorter is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), g = golden(c.f);
      for (const other of [SPIRO, BINDER]) {
        const s = styleOf(o, other);
        expect(s.name.trim(), c.k).toBe(other);
        expect(play(o, s) === g, `${c.k} in ${other}`).toBe(false);
      }
      const ns = c.range ? c.others!.map((r) => custom(r)) : c.neighbours!.map((n) => otherOf(c, n));
      expect(ns.length, c.k).toBeGreaterThanOrEqual(3);
      for (const [j, n] of ns.entries()) expect(play(n) === g, `${c.k} vs ${c.others?.[j] ?? JSON.stringify(c.neighbours![j])}`).toBe(false);
    }
    // the gate's own comparison goes red on a one-byte change, for every golden
    for (const c of CASES) {
      const call = play(optOf(c)), g = golden(c.f), at = Math.min(2000, call.length >> 1);
      const flipped = call.slice(0, at) + (call[at] === 'A' ? 'B' : 'A') + call.slice(at + 1);
      expect(report(call, g), c.k).toBe('byte-identical');
      expect(report(flipped, g), c.k).not.toBe('byte-identical');
    }
  });
}, 600000);
