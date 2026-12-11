// THE b75 GATE (reference batch 75, 2026-12-10: tt-handoff/shots/b75/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b75-*). Batch 2 of the greedy verify plan (docs/verify-plan.md, the planner's b76): five whole
// readings, each in the melody its *-style.png shows. TT6 6.0.422 under Wine, Diaspora, All Readings, the default range,
// a fresh launch per capture, defaults (Accent blank), every tab ticked (*-top.png), toolbar Play from the first tab's w1
// to the end. Each is opened from the picker row, cycle and line its *-picker.png shows (rowOptions).
//   1  Acharei 1-May-2027, cycle "Triennial reading - year 2" (set by hand, checked in Details), "Shabbat Triennial year 2"
//      (Lev 17:1-18:30 in seven, Maftir 18:26-30), Moroccan (Idelsohn)    90,337 B  marks 0..2263   51 verse ends
//   2  Vayakhel+P'kudei 14-Mar-2026 "Shabbat afternoon (Vayikra)" (Lev 1:1-13 in three), Common Melody
//                                                                         29,099 B  marks 0..758    13
//   3  Tzav 28-Mar-2026 "Shabbat afternoon (Sh'mini)" (Lev 9:1-16 in three), Common Melody
//                                                                         33,196 B  marks 0..860    16
//   4  Ki Tissa 7-Mar-2026 "Shabbat afternoon (Vayakhel)" (Exo 35:1-20 in three), Common Melody
//                                                                         34,058 B  marks 0..880    20
//   5  B'chukotai 29-May-2027 "Shabbat" (Lev 26:3-27:34 in seven, Maftir 27:32-34), Moroccan (Idelsohn)
//                                                                        151,626 B  marks 0..3805   81
// The picker range the shots show (the default, 20-Nov.-2025..30-Dec.-2027) is pinned to an explicit "today"
// (2026-12-10, the capture day), never the clock. Results: docs/OBSERVED.md "reference batch 75".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { absFromIso } from '../../src/core/calendar/hebrew';
import { pickerRows, pickerRange, rangeLabel, rowOptions, openTarget, type Cycle } from '../../src/core/calendar/picker';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { DEFAULT_PREFS, resolveSelection } from '../../src/ui/store';
import { playSpan, readerChant } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const GASTER = 'Sephardic - Moses Gaster(Spanish-Portuguese)', IDELSOHN = 'Sephardic - Moroccan - (Idelsohn)';
const CM = 'Ashkenazic - Common Melody', BINDER2 = 'Ashkenazic - Binder Mod 2';
const CAPTURE_DAY = absFromIso('2026-12-10');

/** The row `label` on `iso`, Diaspora, All readings, the cycle dropdown on `cycle`: its line labels and the option `text` opens. */
function lines(iso: string, label: string, cycle: Cycle = 0) {
  const c = absFromIso(iso);
  const row = pickerRows(c - 1200, c + 400, 'diaspora', 'all').find((x) => x.label === label && x.abs === c);
  if (!row) throw new Error(`no ${label} row on ${iso}`);
  const reading = sedrot.find((r) => r.name === row.reading)!;
  return { reading, items: rowOptions(row, reading, 'diaspora', { cycle, annualMaftir: false }).groups.flatMap((g) => g.items) };
}
function line(iso: string, label: string, text: string, cycle: Cycle = 0): SedrotOption {
  const { reading, items } = lines(iso, label, cycle);
  const it = items.find((i) => i.label === text);
  if (!it) throw new Error(`no line ${text}`);
  const r = resolveSelection(sedrot, openTarget(reading, it)!);
  if (!r.ok) throw new Error(r.message);
  return r.option;
}

type Case = { k: string; f: string; iso: string; label: string; cycle: Cycle; text: string; style: string; bytes: number;
  last: number; ends: number; sha: string; tabs: string[]; rowLines: string[] };
const CASES: Case[] = [
  { k: '1-acharei-tri2', f: 'b75-1-acharei-tri2.txt', iso: '2027-05-01', label: 'Acharei', cycle: 2,
    text: 'Shabbat Triennial year 2', style: IDELSOHN, bytes: 90337, last: 2263, ends: 51,
    sha: '94fbb3ec57013dd12c910d9bc906f2b532fb56a1eb7e621a99c3a123cd54599f',
    tabs: ['KOHEN=LEV17:1-17:7', 'LEVI=LEV17:8-17:12', 'SHLISHI=LEV17:13-17:16', 'REVII=LEV18:1-18:5', 'CHAMISHI=LEV18:6-18:21',
      'SHISHI=LEV18:22-18:25', 'SHVII=LEV18:26-18:30', 'MAFTIR=LEV18:26-18:30'],
    rowLines: ['Shabbat Triennial year 2', "Shabbat afternoon (K'doshim)", 'Weekday', 'Haftarah: Ashkenazim', 'Haftarah: Sephardim'] },
  { k: '2-vayakhel-pkudei-pm', f: 'b75-2-vayakhel-pkudei-pm.txt', iso: '2026-03-14', label: "Vayakhel+P'kudei", cycle: 0,
    text: 'Shabbat afternoon (Vayikra)', style: CM, bytes: 29099, last: 758, ends: 13,
    sha: '19bfe186a1b6893ad6c88d774dc7f329e3aee59a6689d4504a4b70d9bafb1ee5',
    tabs: ['KOHEN=LEV1:1-1:4', 'LEVI=LEV1:5-1:9', 'SHLISHI=LEV1:10-1:13'],
    rowLines: ['Shabbat HaChodesh', 'Shabbat afternoon (Vayikra)', 'Weekday', 'Haftarah: Shabbat HaChodesh: Most Ashkenazim',
      'Haftarah: Shabbat HaChodesh+Erev Rosh Chodesh: Most Ashkenazim', 'Haftarah: Shabbat HaChodesh: Most Sephardim (Ezekial 45:16-46:15)',
      'Haftarah: Shabbat HaChodesh+Erev Rosh Chodesh: Most Sephardim (', 'Haftarah: Shabbat HaChodesh: Some Sephardim and Chabad (Ezekial',
      'Haftarah: Shabbat HaChodesh+Erev Rosh Chodesh: Some Sephardim'] },
  { k: '3-tzav-pm', f: 'b75-3-tzav-pm.txt', iso: '2026-03-28', label: 'Tzav', cycle: 0,
    text: "Shabbat afternoon (Sh'mini)", style: CM, bytes: 33196, last: 860, ends: 16,
    sha: 'ac45e3bca4d4b895e80e151ff109594b3878c7c3898d247538877582c2f86422',
    tabs: ['KOHEN=LEV9:1-9:6', 'LEVI=LEV9:7-9:10', 'SHLISHI=LEV9:11-9:16'],
    rowLines: ['Shabbat', "Shabbat afternoon (Sh'mini)", 'Weekday', 'Haftarah: Shabbat HaGadol'] },
  { k: '4-ki-tissa-pm', f: 'b75-4-ki-tissa-pm.txt', iso: '2026-03-07', label: 'Ki Tissa', cycle: 0,
    text: 'Shabbat afternoon (Vayakhel)', style: CM, bytes: 34058, last: 880, ends: 20,
    sha: '1e4ea8135234b19c8e4e85c16703e17e1d932bd689895aa02083889e1eacc8ad',
    tabs: ['KOHEN=EXO35:1-35:3', 'LEVI=EXO35:4-35:10', 'SHLISHI=EXO35:11-35:20'],
    rowLines: ['Shabbat Parah', 'Shabbat afternoon (Vayakhel)', 'Weekday', 'Haftarah: Shabbat Parah: Most Ashkenazim',
      'Haftarah: Shabbat Parah: Sephardim and Chabad'] },
  { k: '5-bchukotai', f: 'b75-5-bchukotai.txt', iso: '2027-05-29', label: "B'chukotai", cycle: 0, text: 'Shabbat',
    style: IDELSOHN, bytes: 151626, last: 3805, ends: 81,
    sha: '60950588c2d24eb8e1de4b5ddfdaf8e1e6c3c33cfe582c673e7e85e83dea6180',
    tabs: ['KOHEN=LEV26:3-26:5', 'LEVI=LEV26:6-26:9', 'SHLISHI=LEV26:10-26:46', 'REVII=LEV27:1-27:15', 'CHAMISHI=LEV27:16-27:21',
      'SHISHI=LEV27:22-27:28', 'SHVII=LEV27:29-27:34', 'MAFTIR=LEV27:32-27:34'],
    rowLines: ['Shabbat', "Shabbat afternoon (B'midbar)", 'Weekday', 'Haftarah'] },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => line(c.iso, c.label, c.text, c.cycle);
const styleOf = (o: SedrotOption, name: string): Style => chosenStyle(styles, styleType(o.type), name)!;
/** The toolbar's Play with nothing selected on the first tab, every tab ticked: the whole call. */
const run = (c: Case, o: SedrotOption = optOf(c), style: Style = styleOf(o, c.style)) => {
  const r = readerChant(db, o, tabParts(o)[0].key, {}, playSpan({ kind: 'play' }, null, [], 0), style, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
const verseEnds = (s: string) => (s.match(/\.\]/g) ?? []).length;

/** The picker shots cut long haftarah labels at the list's edge: a shown line is the whole label or its start. */
const shownAs = (ours: string[], shot: string[]) => ours.length === shot.length && ours.every((l, i) => l === shot[i] || l.startsWith(shot[i]));

describe('b75: five whole readings, each in its melody (batch 2 of the verify plan)', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g)]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k}'s row lists the lines its picker shot shows and opens the tabs its top shot shows`, () => {
      const ours = lines(c.iso, c.label, c.cycle).items.map((i) => i.label);
      expect(shownAs(ours, c.rowLines), ours.join(' | ')).toBe(true);
      const o = optOf(c);
      expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).toEqual(c.tabs);
      expect(styleOf(o, c.style).name.trim()).toBe(c.style.trim());
    });
    it(`BYTE GATE: ${c.k}`, () => {
      const o = run(c), g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
  }
  it('positive control: the five goldens are five different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('positive control: the shown-line check fails on a wrong or missing line', () => {
    expect(shownAs(['Shabbat', 'Weekday'], ['Shabbat', 'Weekday'])).toBe(true);
    expect(shownAs(['Shabbat', 'Weekday'], ['Shabbat', 'Weekda'])).toBe(true);
    expect(shownAs(['Shabbat', 'Weekday'], ['Shabbat', 'Haftarah'])).toBe(false);
    expect(shownAs(['Shabbat', 'Weekday'], ['Shabbat'])).toBe(false);
  });
  it('the picker range the shots show, from the capture day (pinned, not the clock), and the rows around each pick', () => {
    const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
    const def = pickerRange(CAPTURE_DAY, 0);
    expect(lab(def)).toBe('20-Nov.-2025..30-Dec.-2027');
    const rows = pickerRows(def.from, def.to, 'diaspora', 'all').map((r) => `${r.label} ${r.dates}`);
    const around = (row: string) => { const i = rows.indexOf(row); expect(i, row).toBeGreaterThan(0); return rows.slice(i - 1, i + 2); };
    // b75-1-picker.png / b75-5-picker.png (the 2027 Vayikra/Leviticus block)
    expect(around('Acharei 1-May-2027')).toEqual(['Pesach 22-Apr-2027 > 29-Apr-2027', 'Acharei 1-May-2027',
      'Rosh Chodesh Iyyar 7-May-2027/8-May-2027']);
    expect(around("B'chukotai 29-May-2027")).toEqual(["B'har 22-May-2027", "B'chukotai 29-May-2027", "B'midbar 5-Jun-2027"]);
    // b75-2-picker.png / b75-4-picker.png (the 2026 Sh'mot/Exodus block)
    expect(around('Ki Tissa 7-Mar-2026')).toEqual(['Purim 3-Mar-2026', 'Ki Tissa 7-Mar-2026', "Vayakhel+P'kudei 14-Mar-2026"]);
    expect(around("Vayakhel+P'kudei 14-Mar-2026")).toEqual(['Ki Tissa 7-Mar-2026', "Vayakhel+P'kudei 14-Mar-2026",
      'Rosh Chodesh Nisan 19-Mar-2026']);
    // b75-3-picker.png
    expect(around('Tzav 28-Mar-2026')).toEqual(['Vayikra 21-Mar-2026', 'Tzav 28-Mar-2026', 'Pesach 2-Apr-2026 > 9-Apr-2026']);
  });
  it('red: a golden against a neighbour style or a neighbour line is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), s = styleOf(o, GASTER);
      expect(s && s.name.trim(), `${GASTER} exists`).toBe(GASTER);
      expect(run(c, o, s) === golden(c.f), `${c.k} vs ${GASTER}`).toBe(false);
    }
    // the neighbour cycle: Acharei's "Shabbat Triennial year 3" and Annual "Shabbat" in the same style
    const c1 = caseOf('1-acharei-tri2');
    expect(run(c1, line(c1.iso, c1.label, 'Shabbat Triennial year 3', 3)) === golden(c1.f)).toBe(false);
    expect(run(c1, line(c1.iso, c1.label, 'Shabbat', 0)) === golden(c1.f)).toBe(false);
    // the neighbour melody: the three afternoons in Binder Mod 2, B'chukotai in Common Melody
    for (const k of ['2-vayakhel-pkudei-pm', '3-tzav-pm', '4-ki-tissa-pm']) {
      const c = caseOf(k);
      expect(run(c, optOf(c), styleOf(optOf(c), BINDER2)) === golden(c.f), k).toBe(false);
    }
    const c5 = caseOf('5-bchukotai');
    expect(run(c5, optOf(c5), styleOf(optOf(c5), CM)) === golden(c5.f)).toBe(false);
  });
});

// Item 5's two book ends. Lev 27:34 closes Sh'vi'i (marks 3654-3667) and again the Maftir (3792-3805); its closing
// extent (after the etnachta on YI&:RF):"91L) is B.:/HA90R (TIPCHA) SIYNF75Y00 (SILLUQ). The reference sings both alike:
// TIPCHA `^f10 g8` and SILLUQ `^a8 g2`, Moroccan (Idelsohn)'s TROPE_GROUP="END_OF_BOOK" contexts, not the DEFAULTs
// `^b-8 a8` and `^g8 ^C8 a4` that every other verse end of the reading sings (Shishi's end 27:28, marks 3428-3430).
const marksMap = (s: string) => new Map(splitMarks(s).marks.map((m) => [markNo(m), m] as const));
const EOB_GOLD = (b: number) => [
  `[:index mark ${b}][B <0,174>AX<122,174> ]`, `[:index mark ${b + 1}][H <0,196>'AH<326,196>R <0,196> ]`, `[:index mark ${b + 2}][JH<326,>-]`,
  `[:index mark ${b + 3}][S <0,220>IY<326,220> ]`, `[:index mark ${b + 4}][N <0,196>'AH<1304,196>Y <0,196>.]`];
describe('b75 5: R-GROUP-BOOK-END (Moroccan (Idelsohn), Lev 27:34 at the end of Sh\'vi\'i and of the Maftir)', () => {
  const c5 = caseOf('5-bchukotai');
  const at = (s: string, b: number) => { const m = marksMap(s); return [0, 1, 2, 3, 4].map((k) => m.get(b + k)); };
  it('positive control: the golden sings the TROPE_GROUP="END_OF_BOOK" notes at both book ends (marks 3662-3666, 3800-3804)', () => {
    const g = golden(c5.f);
    expect(at(g, 3662)).toEqual(EOB_GOLD(3662));
    expect(at(g, 3800)).toEqual(EOB_GOLD(3800));
  });
  it('ours sings them too, at both ends', () => {
    const o = run(c5);
    expect(at(o, 3662)).toEqual(EOB_GOLD(3662));
    expect(at(o, 3800)).toEqual(EOB_GOLD(3800));
  });
  it('red (R-GROUP-BOOK-END out): with the style\'s TROPE_GROUP="END_OF_BOOK" contexts removed, red at mark 3662 with the DEFAULTs', () => {
    const o5 = optOf(c5), s = styleOf(o5, IDELSOHN);
    const tropes = new Map([...s.tropes].map(([n, t]) => [n, { ...t, contexts: t.contexts.filter((x) => x.attrs.TROPE_GROUP !== 'END_OF_BOOK') }]));
    const o = run(c5, o5, { ...s, tropes });
    expect(firstDiff(o, golden(c5.f))?.mark).toBe(3662);
    expect(at(o, 3662)[0]).toBe('[:index mark 3662][B <0,233>AX<122,233> ]');
  });
});
