// THE b130 GATE (reference batch 130, 2026-12-13: tt-handoff/shots/b130/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b130-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in "Ashkenazic -
// Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is Verified in Common
// Melody too. TT6 6.0.422 under Wine, Diaspora, a fresh launch per capture, defaults (Accent blank), every tab ticked,
// toolbar Play from the first tab's w1 to the end, one speak call each.
// Catalogue items are opened from the picker row and line *-picker.png shows (rowOptions, Details = our tabs), the default
// range 23-Nov.-2025..2-Jan.-2028 on capture day 2026-12-13 (pinned, not the clock). Custom items as b64/b127: Readings >
// Custom readings, unnamed, not saved (*-dialog0.png before, *-dialog.png after Set), Open (*-opened.png); item 1 type
// Torah, Rishon only (one tab "Rishon"); item 8 type Haftarah, Reading 1 only, book Ezekiel, start chapter 46 v1, To
// chapter 46 v24 (one tab "Section 1 / Eze. 46:1-46:24"). chapterlist-ezekiel*.png: the Haftarah-type Ezekiel starting
// chapter list, 01 03 20 22 28 29 36 37 38 39 43 44 45 46 (R-CUSTOM-READ-CHAPTER, pinned below).
//   1  Custom Torah, Rishon = NUM29:25-29:26                                                    3,692 B  marks 0..96
//   2  Mattot+Masei 11-Jul-2026 "Shabbat afternoon (D'varim)" (Deu 1:1-11 in three)             26,964 B  marks 0..706
//   3  Acharei+K'doshim 25-Apr-2026 "Shabbat afternoon (Emor)" (Lev 21:1-15 in three)           27,878 B  marks 0..729
//   4  Emor 2-May-2026 "Shabbat afternoon (B'har)" (Lev 25:1-13 in three)                       27,943 B  marks 0..730
//   5  Acharei 1-May-2027 "Haftarah: Sephardim" (Eze 22:1-16)                                   27,032 B  marks 0..701
//   6  B'midbar 16-May-2026 "Shabbat afternoon (Nasso: Num 4:21-4:33)" (in three)               30,224 B  marks 0..794
//   7  Sh'mini 11-Apr-2026 "Shabbat afternoon (Tazria)" (Lev 12:1-8, 13:1-5 in three)           31,992 B  marks 0..843
//   8  Custom Haftarah, Reading 1 = EZE46:1-46:24                                               60,659 B  marks 0..1562
// Results: docs/OBSERVED.md "reference batch 130".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType, typeLabel } from '../../src/core/melody/styles';
import { auxType } from '../../src/core/melody/auxMelody';
import { READ_CHAPTER, chapterLimit, chapterList, customCatalog, openedName, readChapters, verseList } from '../../src/core/custom/custom';
import { absFromIso } from '../../src/core/calendar/hebrew';
import { pickerRows, pickerRange, rangeLabel, rowOptions, openTarget } from '../../src/core/calendar/picker';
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
const off = <T>(flag: { on: boolean }, f: () => T): T => { flag.on = false; try { return f(); } finally { flag.on = true; } };

/** The row `label` on `iso`, Diaspora, All readings, Annual: its reading and groups. */
function rowOf(iso: string, label: string) {
  const c = absFromIso(iso);
  const row = pickerRows(c - 1200, c + 400, 'diaspora', 'all').find((x) => x.label === label && x.abs === c);
  if (!row) throw new Error(`no ${label} row on ${iso}`);
  const reading = sedrot.find((r) => r.name === row.reading)!;
  return { reading, groups: rowOptions(row, reading, 'diaspora', { cycle: 0, annualMaftir: false }).groups };
}
function line(iso: string, label: string, text: string): SedrotOption {
  const r = rowOf(iso, label), it = r.groups.flatMap((g) => g.items).find((i) => i.label === text);
  if (!it) throw new Error(`no line ${text}`);
  const s = resolveSelection(sedrot, openTarget(r.reading, it)!);
  if (!s.ok) throw new Error(s.message);
  return s.option;
}
/** The classic Custom readings form's Open, unnamed, the one slot given (b130-1/8-dialog.png). */
const custom = (type: 'torah' | 'haftarah', range: string): SedrotOption =>
  customCatalog([openedName({ name: '', type, slots: { [type === 'torah' ? 'KOHEN' : 'R1']: range } })], db)[0].options[0];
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

const DEFAULT_RANGE = '23-Nov.-2025..2-Jan.-2028', DAY = '2026-12-13';
// the picker's left column in the default range, as the shots show it (b130-3/4/7-picker.png: Ki Tissa .. B'har+B'chukotai;
// b130-6: B'har+B'chukotai .. Mattot+Masei; b130-2: Korach .. Shoftim; b130-5: M'tzora 2027 .. B'ha'alotcha 2027)
const SPRING_2026 = ['Ki Tissa 7-Mar-2026', "Vayakhel+P'kudei 14-Mar-2026", 'Rosh Chodesh Nisan 19-Mar-2026', 'Vayikra 21-Mar-2026',
  'Tzav 28-Mar-2026', 'Pesach 2-Apr-2026 > 9-Apr-2026', "Sh'mini 11-Apr-2026", 'Rosh Chodesh Iyyar 17-Apr-2026/18-Apr-2026',
  "Tazria+M'tzora 18-Apr-2026", "Acharei+K'doshim 25-Apr-2026", 'Emor 2-May-2026', "B'har+B'chukotai 9-May-2026"];
const SUMMER_2026 = ["B'har+B'chukotai 9-May-2026", "B'midbar 16-May-2026", 'Rosh Chodesh Sivan 17-May-2026', 'Shavuot 22-May-2026/23-May-2026',
  'Nasso 30-May-2026', "B'ha'alotcha 6-Jun-2026", "Sh'lach 13-Jun-2026", 'Rosh Chodesh Tammuz 15-Jun-2026/16-Jun-2026', 'Korach 20-Jun-2026',
  'Chukkat+Balak 27-Jun-2026', 'Fast of Tammuz 2-Jul-2026', 'Pinchas 4-Jul-2026', 'Mattot+Masei 11-Jul-2026', 'Rosh Chodesh Av 15-Jul-2026',
  "D'varim 18-Jul-2026", "Tisha B'Av 23-Jul-2026", "Va'etchanan 25-Jul-2026", 'Eikev 1-Aug-2026', "R'eh 8-Aug-2026",
  'Rosh Chodesh Elul 13-Aug-2026/14-Aug-2026', 'Shoftim 15-Aug-2026'];
const SPRING_2027 = ["M'tzora 17-Apr-2027", 'Pesach 22-Apr-2027 > 29-Apr-2027', 'Acharei 1-May-2027', 'Rosh Chodesh Iyyar 7-May-2027/8-May-2027',
  "K'doshim 8-May-2027", 'Emor 15-May-2027', "B'har 22-May-2027", "B'chukotai 29-May-2027", "B'midbar 5-Jun-2027",
  'Rosh Chodesh Sivan 6-Jun-2027', 'Shavuot 11-Jun-2027/12-Jun-2027', 'Nasso 19-Jun-2027', "B'ha'alotcha 26-Jun-2027"];
type Row = { iso: string; label: string; shown: string[][]; column: string[] };
const ROWS: Record<string, Row> = {
  MATTOT: { iso: '2026-07-11', label: 'Mattot+Masei', column: SUMMER_2026.slice(8),
    shown: [['Torah readings (Mattot+Masei)', 'Shabbat', "Shabbat afternoon (D'varim)", 'Weekday'], ['Haftarah readings (Mattot+Masei)', 'Haftarah: Most Ashkenazim', 'Haftarah: Sephardim']] },
  ACHAREI_KDOSHIM: { iso: '2026-04-25', label: "Acharei+K'doshim", column: SPRING_2026,
    shown: [["Torah readings (Acharei+K'doshim)", 'Shabbat', 'Shabbat afternoon (Emor)', 'Weekday'], ["Haftarah readings (Acharei+K'doshim)", 'Haftarah: Ashkenazim', 'Haftarah: Sephardim and Italian']] },
  EMOR: { iso: '2026-05-02', label: 'Emor', column: SPRING_2026,
    shown: [['Torah readings (Emor)', 'Shabbat', "Shabbat afternoon (B'har)", 'Weekday'], ['Haftarah readings (Emor)', 'Haftarah']] },
  ACHAREI: { iso: '2027-05-01', label: 'Acharei', column: SPRING_2027,
    shown: [['Torah readings (Acharei)', 'Shabbat', "Shabbat afternoon (K'doshim)", 'Weekday'], ['Haftarah readings (Acharei)', 'Haftarah: Ashkenazim', 'Haftarah: Sephardim']] },
  // the reference's note: the row also offers "Shabbat afternoon (Nasso: Num 4:21-4:37)", not captured; ours lists both
  BMIDBAR: { iso: '2026-05-16', label: "B'midbar", column: SUMMER_2026.slice(0, 13),
    shown: [["Torah readings (B'midbar)", 'Shabbat', 'Shabbat afternoon (Nasso: Num 4:21-4:33)', 'Shabbat afternoon (Nasso: Num 4:21-4:37)', 'Weekday'],
      ["Haftarah readings (B'midbar)", 'Haftarah: Shabbat Erev Rosh Chodesh']] },
  SHMINI: { iso: '2026-04-11', label: "Sh'mini", column: SPRING_2026,
    shown: [["Torah readings (Sh'mini)", 'Shabbat', 'Shabbat afternoon (Tazria)', 'Weekday'], ["Haftarah readings (Sh'mini)", 'Haftarah: Most Ashkenazim', 'Haftarah: Chabad and Sephardim']] },
};

type Case = { k: string; f: string; bytes: number; last: number; ends: number; sha: string; tabs: string[]; type: 'Torah' | 'Haftarah';
  /** a catalogue item: its row and line, and a line of the same row of the same kind to sing instead */
  row?: Row; text?: string; neighbour?: string;
  /** a custom item: its type, its one range, and the range one verse longer or shorter */
  custom?: 'torah' | 'haftarah'; range?: string; other?: string; label?: string };
const CASES: Case[] = [
  { k: '1-custom-num29_25-26', f: 'b130-1-custom-num29_25-26-cm.txt', bytes: 3692, last: 96, ends: 2,
    sha: 'fe2cce6577ba7c2df560d0b012587fea312b12aa1c50494faea6f9c20b19c2ab', tabs: ['KOHEN=NUM29:25-29:26'], type: 'Torah',
    custom: 'torah', range: 'NUM29:25-29:26', other: 'NUM29:25-29:27', label: 'Rishon' },
  { k: '2-mattot-masei-afternoon-dvarim', f: 'b130-2-mattot-masei-afternoon-dvarim-cm.txt', bytes: 26964, last: 706, ends: 11,
    sha: 'f34ec04178bd61aeb47c6b6d29b498babcd73433b86cb5168299d066e7498f36', tabs: ['KOHEN=DEU1:1-1:3', 'LEVI=DEU1:4-1:7', 'SHLISHI=DEU1:8-1:11'], type: 'Torah',
    row: ROWS.MATTOT, text: "Shabbat afternoon (D'varim)", neighbour: 'Weekday' },
  { k: '3-acharei-kdoshim-afternoon-emor', f: 'b130-3-acharei-kdoshim-afternoon-emor-cm.txt', bytes: 27878, last: 729, ends: 15,
    sha: '7a9558388086f815504a831c16542c61c71bcc35627dbbf969064bf0678504b2', tabs: ['KOHEN=LEV21:1-21:6', 'LEVI=LEV21:7-21:12', 'SHLISHI=LEV21:13-21:15'], type: 'Torah',
    row: ROWS.ACHAREI_KDOSHIM, text: 'Shabbat afternoon (Emor)', neighbour: 'Weekday' },
  { k: '4-emor-afternoon-bhar', f: 'b130-4-emor-afternoon-bhar-cm.txt', bytes: 27943, last: 730, ends: 13,
    sha: '48e07df4729623122b4b848afc27d6bdd06424f856983cde10bed9797dc8de26', tabs: ['KOHEN=LEV25:1-25:3', 'LEVI=LEV25:4-25:7', 'SHLISHI=LEV25:8-25:13'], type: 'Torah',
    row: ROWS.EMOR, text: "Shabbat afternoon (B'har)", neighbour: 'Weekday' },
  { k: '5-acharei-haftarah-sephardim', f: 'b130-5-acharei-haftarah-sephardim-cm.txt', bytes: 27032, last: 701, ends: 16,
    sha: '2f461d0533bb77e812f93911846c586e623829ddb420a27fb72251d9e768c8ae', tabs: ['R1=EZE22:1-22:16'], type: 'Haftarah',
    row: ROWS.ACHAREI, text: 'Haftarah: Sephardim', neighbour: 'Haftarah: Ashkenazim' },
  { k: '6-bmidbar-afternoon-nasso-4_21-33', f: 'b130-6-bmidbar-afternoon-nasso-4_21-33-cm.txt', bytes: 30224, last: 794, ends: 13,
    sha: 'eb148b61efae038be35fc526b91229f923df3967f166c6f555b932399c595eaf', tabs: ['KOHEN=NUM4:21-4:24', 'LEVI=NUM4:25-4:28', 'SHLISHI=NUM4:29-4:33'], type: 'Torah',
    row: ROWS.BMIDBAR, text: 'Shabbat afternoon (Nasso: Num 4:21-4:33)', neighbour: 'Shabbat afternoon (Nasso: Num 4:21-4:37)' },
  { k: '7-shmini-afternoon-tazria', f: 'b130-7-shmini-afternoon-tazria-cm.txt', bytes: 31992, last: 843, ends: 13,
    sha: '277970049168af826c8d73a1bfca4703347f26d59591bf6059dc6f30f58df229', tabs: ['KOHEN=LEV12:1-12:4', 'LEVI=LEV12:5-12:8', 'SHLISHI=LEV13:1-13:5'], type: 'Torah',
    row: ROWS.SHMINI, text: 'Shabbat afternoon (Tazria)', neighbour: 'Weekday' },
  { k: '8-custom-eze46_1-24', f: 'b130-8-custom-eze46_1-24-cm.txt', bytes: 60659, last: 1562, ends: 24,
    sha: '382a9daca858c6f2d23311fa9cb113c5e90b408fa8c0dd9bb3c63cc530fbb144', tabs: ['R1=EZE46:1-46:24'], type: 'Haftarah',
    custom: 'haftarah', range: 'EZE46:1-46:24', other: 'EZE46:1-46:23', label: 'Section 1' },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => (c.custom ? custom(c.custom, c.range!) : line(c.row!.iso, c.row!.label, c.text!));

describe('b130: phase 2, eight readings whole in Common Melody', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k} opens the tabs its ${c.custom ? 'dialog shot' : 'Details'} shows${c.row ? ', from a row whose groups list the lines its picker shot shows' : ''}`, () => {
      if (c.row) expect(rowOf(c.row.iso, c.row.label).groups.map((g) => [g.title, ...g.items.map((i) => i.label)])).toEqual(c.row.shown);
      const o = optOf(c);
      expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).toEqual(c.tabs);
      if (c.custom) expect(tabParts(o).map((t) => t.label)).toEqual([c.label]);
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
  it('positive control: the eight goldens are eight different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('the range and rows each pick was made in, from capture day 2026-12-13 (pinned, not the clock)', () => {
    const r0 = pickerRange(absFromIso(DAY), 0);
    expect(`${rangeLabel(r0.from)}..${rangeLabel(r0.to)}`).toBe(DEFAULT_RANGE);
    const rs = pickerRows(r0.from, r0.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`);
    for (const row of Object.values(ROWS)) {
      const i = rs.indexOf(row.column[0]);
      expect(i, row.label).toBeGreaterThanOrEqual(0);
      expect(rs.slice(i, i + row.column.length), row.label).toEqual(row.column);
    }
    // red: the day before shows another range
    const prev = pickerRange(absFromIso('2026-12-12'), 0);
    expect(`${rangeLabel(prev.from)}..${rangeLabel(prev.to)}`).not.toBe(DEFAULT_RANGE);
  });
  // chapterlist-ezekiel.png and chapterlist-ezekiel-end.png: the Haftarah-type Ezekiel Starting chapter list, 46 last
  it('R-CUSTOM-READ-CHAPTER: the Haftarah-type Ezekiel chapter list is the shot\'s, 46 last; EZE 46 lists verses 1-24; red with the rule off', () => {
    const pad = (cs: number[]) => cs.map((x) => String(x).padStart(2, '0')).join(' ');
    const read = readChapters(sedrot), EZE = '01 03 20 22 28 29 36 37 38 39 43 44 45 46';
    expect(pad(chapterList(db, 'EZE', chapterLimit('haftarah', read)))).toBe(EZE);
    expect(verseList(db, 'EZE', 46)).toEqual(Array.from({ length: 24 }, (_, i) => i + 1));
    expect(off(READ_CHAPTER, () => pad(chapterList(db, 'EZE', chapterLimit('haftarah', read))))).toBe(`${EZE} 47`);
  });
  it('red: a golden against another melody or a neighbour line (or the custom range a verse longer or shorter) is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), g = golden(c.f);
      for (const other of [SPIRO, BINDER]) {
        const s = styleOf(o, other);
        expect(s.name.trim(), c.k).toBe(other);
        expect(play(o, s) === g, `${c.k} in ${other}`).toBe(false);
      }
      const n = c.custom ? custom(c.custom, c.other!) : line(c.row!.iso, c.row!.label, c.neighbour!);
      expect(play(n) === g, `${c.k} vs ${c.neighbour ?? c.other}`).toBe(false);
    }
    // the gate's own comparison goes red on a one-byte change
    const c8 = caseOf('8-custom-eze46_1-24'), call = play(optOf(c8)), g8 = golden(c8.f);
    const flipped = call.slice(0, 30000) + (call[30000] === 'A' ? 'B' : 'A') + call.slice(30001);
    expect(report(call, g8)).toBe('byte-identical');
    expect(report(flipped, g8)).not.toBe('byte-identical');
  });
  it('red: item 6 (Num 4:21-33) and its row\'s 4:21-37 line share the first tabs, and item 6 stops where the longer line goes on', () => {
    const c = caseOf('6-bmidbar-afternoon-nasso-4_21-33'), g = splitMarks(golden(c.f)).marks;
    const longer = splitMarks(play(line(c.row!.iso, c.row!.label, c.neighbour!))).marks;
    expect(g.length).toBeLessThan(longer.length);
  });
}, 600000);
