// THE b76 GATE (reference batch 76, 2026-12-10: tt-handoff/shots/b76/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b76-*). Batch 3 of the greedy verify plan (docs/verify-plan.md): six whole readings, each in the
// melody its *-style.png shows. TT6 6.0.422 under Wine, Diaspora, All Readings, a fresh launch per capture, defaults
// (Accent blank), every tab ticked (*-top.png), toolbar Play from the first tab's w1 to the end. Each is opened from the
// picker row, cycle and line its *-picker.png shows (rowOptions). The reference's README calls all six a size match (marks and
// length); this gate holds each BYTE FOR BYTE.
//   1  Pesach 2-Apr-2026 "Haftarah: Pesach Shabbat Chol HaMoed (Some - EZE37:1-37:17) " (Eze 37:1-17), Moses Gaster
//                                                                         42,920 B  marks 0..1130   17 verse ends
//   2  Pinchas 4-Jul-2026 "Shabbat afternoon (Mattot)" (Num 30:2-17 in three), Common Melody
//                                                                         36,444 B  marks 0..950    16
//   3  M'tzora 17-Apr-2027, cycle "Triennial reading - year 1" (set by hand, checked in Details), "Shabbat Triennial year 1"
//      (Lev 14:1-32 in seven, Maftir 14:30-32), Moroccan (Idelsohn)        74,164 B  marks 0..1870   35
//   4  Mattot 19-Jul-2014 "Shabbat afternoon (Masei)" (Num 33:1-10 in three), Landau: reached by "− year" pressed 12 times
//      from the default range (7-Sept.-2013..17-Oct.-2015; ours since reference qa6, tt-ar8h closed); the
//      Julys after 2014 list Mattot+Masei combined
//                                                                         19,644 B  marks 0..514    10
//   5  Tazria+M'tzora 29-Apr-2028 "Haftarah" (2Ki 7:3-20), Common Melody, the range "+ year" once (12-Sept.-2026..21-Oct.-2028)
//                                                                         58,143 B  marks 0..1510   18
//   6  Vayeilech 27-Sep-2025 "Haftarah: Most Ashkenazim:Between Rosh Hashanah and Yom Kippur" (Hos 14:2-10, Joel 2:11-27,
//      Mic 7:18-20), Moses Gaster, the range "− year" once (20-Nov.-2024..30-Dec.-2026)
//                                                                         64,976 B  marks 0..1697   29
// The picker ranges are pinned to an explicit "today" (2026-12-10, the capture day), never the clock. Results:
// docs/OBSERVED.md "reference batch 76".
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
const CM = 'Ashkenazic - Common Melody', LANDAU = 'Ashkenazic - Landau';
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
  { k: '1-pesach-eze37', f: 'b76-1-pesach-eze37.txt', iso: '2026-04-02', label: 'Pesach', cycle: 0,
    text: 'Haftarah: Pesach Shabbat Chol HaMoed (Some - EZE37:1-37:17) ', style: GASTER, bytes: 42920, last: 1130, ends: 17,
    sha: '07d88c6f12ff66a346098e0904e5e6d66b5c40e60d0d7d410e9d24681cc32d67',
    tabs: ['R1=EZE37:1-37:17'],
    // the shot's list is scrolled: its visible tail, from Diaspora Day 8 to the megillah
    rowLines: ['Diaspora - Day 8 (Weekday)', "Shabbat afternoon (Sh'mini)", 'Haftarah: Pesach Day 1', 'Haftarah: Pesach Day 2',
      'Haftarah: Pesach Shabbat Chol HaMoed (Most congregations)', 'Haftarah: Pesach Shabbat Chol HaMoed (Some - EZE36:37-37:14)',
      'Haftarah: Pesach Shabbat Chol HaMoed (Some - EZE37:1-37:17)', 'Haftarah: Pesach Shabbat Chol HaMoed (Some - EZE36:37-37:17)',
      'Haftarah: Pesach Day 7 - Diaspora', 'Haftarah: Pesach Day 8', 'Shir HaShirim'] },
  { k: '2-pinchas-pm', f: 'b76-2-pinchas-pm.txt', iso: '2026-07-04', label: 'Pinchas', cycle: 0,
    text: 'Shabbat afternoon (Mattot)', style: CM, bytes: 36444, last: 950, ends: 16,
    sha: '54727a1c5ff688dd99a048d12a799d517df60489a7b51eb4b6a5083db7f6f81b',
    tabs: ['KOHEN=NUM30:2-30:9', 'LEVI=NUM30:10-30:13', 'SHLISHI=NUM30:14-30:17'],
    rowLines: ['Shabbat', 'Shabbat afternoon (Mattot)', 'Weekday', 'Haftarah: After 17th of Tammuz'] },
  { k: '3-mtzora-tri1', f: 'b76-3-mtzora-tri1.txt', iso: '2027-04-17', label: "M'tzora", cycle: 1,
    text: 'Shabbat Triennial year 1', style: IDELSOHN, bytes: 74164, last: 1870, ends: 35,
    sha: 'dd722c007c6435f9a507f403651d92404d1f56faabf7c7e2fd17b051a18858c5',
    tabs: ['KOHEN=LEV14:1-14:5', 'LEVI=LEV14:6-14:9', 'SHLISHI=LEV14:10-14:12', 'REVII=LEV14:13-14:15', 'CHAMISHI=LEV14:16-14:20',
      'SHISHI=LEV14:21-14:25', 'SHVII=LEV14:26-14:32', 'MAFTIR=LEV14:30-14:32'],
    rowLines: ['Shabbat Triennial year 1', 'Shabbat afternoon (Acharei)', 'Weekday', 'Haftarah: Shabbat HaGadol', 'Haftarah: Regular'] },
  { k: '4-mattot-pm', f: 'b76-4-mattot-pm.txt', iso: '2014-07-19', label: 'Mattot', cycle: 0,
    text: 'Shabbat afternoon (Masei)', style: LANDAU, bytes: 19644, last: 514, ends: 10,
    sha: 'ccb06eb82b3a43843a8e92a2a74d992bc826e8a47c69330744fa7043acae20cf',
    tabs: ['KOHEN=NUM33:1-33:3', 'LEVI=NUM33:4-33:6', 'SHLISHI=NUM33:7-33:10'],
    rowLines: ['Shabbat', 'Shabbat afternoon (Masei)', 'Weekday', 'Haftarah'] },
  { k: '5-tazria-mtzora-haf', f: 'b76-5-tazria-mtzora-haf.txt', iso: '2028-04-29', label: "Tazria+M'tzora", cycle: 0,
    text: 'Haftarah', style: CM, bytes: 58143, last: 1510, ends: 18,
    sha: '4a34934dad29d2db44448ef7a18f79813582f609074567867706c88f750a5212',
    tabs: ['R1=2KI7:3-7:20'],
    rowLines: ['Shabbat', 'Shabbat afternoon (Acharei)', 'Weekday', 'Haftarah'] },
  { k: '6-vayeilech-haf', f: 'b76-6-vayeilech-haf.txt', iso: '2025-09-27', label: 'Vayeilech', cycle: 0,
    text: 'Haftarah: Most Ashkenazim:Between Rosh Hashanah and Yom Kippur', style: GASTER, bytes: 64976, last: 1697, ends: 29,
    sha: 'a451cab5b18e09754b397220c546f9365a86802fccf6d75c984c56d1b1b76067',
    tabs: ['R1=HOS14:2-14:10', 'R2=JOE2:11-2:27', 'R3=MIC7:18-7:20'],
    rowLines: ['Shabbat', "Shabbat afternoon - Ashkenazim (Ha'azinu)", "Shabbat afternoon - Sephardim (Ha'azinu)", 'Weekday',
      'Haftarah: Most Ashkenazim:Between Rosh Hashanah and Yom Kippur', 'Haftarah: Sephardim, Chabad and per Etz Hayim:Between Rosh Hasha',
      'Haftarah: Ashkenazim per Hertz:Between Rosh Hashanah and Yom Kip', 'Haftarah: Ashkenazim Hosea14:2-10;Micah7:18-20:Between Rosh Hash'] },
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

/** The picker shots cut long haftarah labels at the list's edge (and trim a trailing space): a shown line is the label or its start. */
const shownAs = (ours: string[], shot: string[]) =>
  ours.length === shot.length && ours.every((l, i) => l.trimEnd() === shot[i] || l.startsWith(shot[i]));
/** A scrolled list: the shot's lines are our list's last lines. */
const shownTail = (ours: string[], shot: string[]) => shownAs(ours.slice(-shot.length), shot);

describe('b76: six whole readings, each in its melody (batch 3 of the verify plan)', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g)]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k}'s row lists the lines its picker shot shows and opens the tabs its Details show`, () => {
      const ours = lines(c.iso, c.label, c.cycle).items.map((i) => i.label);
      const ok = c.k === '1-pesach-eze37' ? shownTail(ours, c.rowLines) : shownAs(ours, c.rowLines);
      expect(ok, ours.join(' | ')).toBe(true);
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
  it('positive control: the six goldens are six different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('positive control: the shown-line checks fail on a wrong or missing line', () => {
    expect(shownAs(['Shabbat', 'Weekday'], ['Shabbat', 'Weekda'])).toBe(true);
    expect(shownAs(['Shabbat', 'Weekday'], ['Shabbat', 'Haftarah'])).toBe(false);
    expect(shownAs(['Shabbat', 'Weekday'], ['Shabbat'])).toBe(false);
    expect(shownTail(['Shabbat', 'Weekday', 'Haftarah'], ['Weekday', 'Haftarah'])).toBe(true);
    expect(shownTail(['Shabbat', 'Weekday', 'Haftarah'], ['Shabbat', 'Weekday'])).toBe(false);
  });
  it('the picker ranges the shots show, from the capture day (pinned, not the clock), and the rows around each pick', () => {
    const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
    const rowsIn = (k: number) => pickerRows(pickerRange(CAPTURE_DAY, k).from, pickerRange(CAPTURE_DAY, k).to, 'diaspora', 'all')
      .map((r) => `${r.label} ${r.dates}`);
    const around = (rows: string[], row: string) => { const i = rows.indexOf(row); expect(i, row).toBeGreaterThan(0); return rows.slice(i - 1, i + 2); };
    // b76-1/2/3-picker.png: the default range
    expect(lab(pickerRange(CAPTURE_DAY, 0))).toBe('20-Nov.-2025..30-Dec.-2027');
    const def = rowsIn(0);
    expect(around(def, 'Pesach 2-Apr-2026 > 9-Apr-2026')).toEqual(['Tzav 28-Mar-2026', 'Pesach 2-Apr-2026 > 9-Apr-2026', "Sh'mini 11-Apr-2026"]);
    expect(around(def, 'Pinchas 4-Jul-2026')).toEqual(['Fast of Tammuz 2-Jul-2026', 'Pinchas 4-Jul-2026', 'Mattot+Masei 11-Jul-2026']);
    expect(around(def, "M'tzora 17-Apr-2027")).toEqual(['Tazria 10-Apr-2027', "M'tzora 17-Apr-2027", 'Pesach 22-Apr-2027 > 29-Apr-2027']);
    // b76-4-picker.png: "− year" pressed 12 times shows 7-Sept.-2013..17-Oct.-2015 (the tt-ar8h test below); the rows
    // inside the range the shot shows
    const back12 = pickerRows(absFromIso('2013-09-07'), absFromIso('2015-10-17'), 'diaspora', 'all').map((r) => `${r.label} ${r.dates}`);
    expect(around(back12, 'Mattot 19-Jul-2014')).toEqual(['Fast of Tammuz 15-Jul-2014', 'Mattot 19-Jul-2014', 'Masei 26-Jul-2014']);
    expect(back12.filter((r) => /^Mattot/.test(r))).toEqual(['Mattot 19-Jul-2014', 'Mattot+Masei 18-Jul-2015']);
    // b76-5-picker.png: "+ year" once
    expect(lab(pickerRange(CAPTURE_DAY, 1))).toBe('12-Sept.-2026..21-Oct.-2028');
    expect(around(rowsIn(1), "Tazria+M'tzora 29-Apr-2028")).toEqual(['Rosh Chodesh Iyyar 26-Apr-2028/27-Apr-2028',
      "Tazria+M'tzora 29-Apr-2028", "Acharei+K'doshim 6-May-2028"]);
    // b76-6-picker.png: "− year" once
    expect(lab(pickerRange(CAPTURE_DAY, -1))).toBe('20-Nov.-2024..30-Dec.-2026');
    expect(around(rowsIn(-1), 'Vayeilech 27-Sep-2025')).toEqual(['Fast of Gedalia 25-Sep-2025', 'Vayeilech 27-Sep-2025', 'Yom Kippur 2-Oct-2025']);
    // the default range has no row for items 4 to 6 (so the presses were needed)
    expect(def.filter((r) => ['Mattot 19-Jul-2014', "Tazria+M'tzora 29-Apr-2028", 'Vayeilech 27-Sep-2025'].includes(r))).toEqual([]);
  });
  // tt-ar8h (closed by reference qa6 item 1, tests/corpus/picker-qa6.test.ts): every press of the trail, R-YEAR-RC-NO-DATE and
  // R-YEAR-SHABBAT-HOLIDAY. Was an it.fails pin (ours 23-Oct.-2013..2-Dec.-2015, Rosh Chodesh Kislev at every press).
  it('tt-ar8h: twelve "− year" presses from 10-Dec-2026 give the range b76-4-picker.png shows, holding Mattot 19-Jul-2014', () => {
    const r = pickerRange(CAPTURE_DAY, -12);
    expect(`${rangeLabel(r.from)}..${rangeLabel(r.to)}`).toBe('7-Sept.-2013..17-Oct.-2015');
    expect(pickerRows(r.from, r.to, 'diaspora', 'all').some((x) => `${x.label} ${x.dates}` === 'Mattot 19-Jul-2014')).toBe(true);
  });
  it('red: a golden against a neighbour style or a neighbour line is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), other = c.style === GASTER ? CM : GASTER, s = styleOf(o, other);
      expect(s && s.name.trim(), `${other} exists`).toBe(other);
      expect(run(c, o, s) === golden(c.f), `${c.k} vs ${other}`).toBe(false);
    }
    // the neighbour line: Pesach's "(Some - EZE36:37-37:17)", Vayeilech's Hertz haftarah, M'tzora's Annual "Shabbat"
    const c1 = caseOf('1-pesach-eze37');
    expect(run(c1, line(c1.iso, c1.label, 'Haftarah: Pesach Shabbat Chol HaMoed (Some - EZE36:37-37:17) ')) === golden(c1.f)).toBe(false);
    const c6 = caseOf('6-vayeilech-haf');
    expect(run(c6, line(c6.iso, c6.label, 'Haftarah: Ashkenazim per Hertz:Between Rosh Hashanah and Yom Kippur')) === golden(c6.f)).toBe(false);
    const c3 = caseOf('3-mtzora-tri1');
    expect(run(c3, line(c3.iso, c3.label, 'Shabbat', 0)) === golden(c3.f)).toBe(false); // Annual (year 2 reads the same verses)
  });
});

// R-RKS-LATER-SHABBAT (picker.ts rowOptions; b76-1-picker.png; reference qa6 item 2, tests/corpus/picker-qa6.test.ts): Pesach
// 2-Apr-2026 > 9-Apr-2026 lists "Megillah readings (Pesach)" "Shir HaShirim" below its haftarot.
describe('b76 1: the Pesach row lists Shir HaShirim (R-RKS-LATER-SHABBAT)', () => {
  const rowOf = (iso: string, label: string) => {
    const c = absFromIso(iso);
    return pickerRows(c - 400, c + 400, 'diaspora', 'all').find((x) => x.label === label && x.abs === c)!;
  };
  const megillot = (row: ReturnType<typeof rowOf>) => rowOptions(row, sedrot.find((r) => r.name === row.reading)!, 'diaspora')
    .groups.filter((g) => g.title.startsWith('Megillah')).flatMap((g) => g.items.map((i) => i.label));
  it('Pesach 2026 (Shabbat 4-Apr-2026 is an intermediate day): the last group is "Megillah readings (Pesach)" "Shir HaShirim"', () => {
    const row = rowOf('2026-04-02', 'Pesach');
    expect(row.entry!.days.find((d) => d.abs === absFromIso('2026-04-04'))!.option).toBe('Diaspora - Intermed. Day 1 (on Shabbat)');
    expect(megillot(row)).toEqual(['Shir HaShirim']);
  });
  it('controls: Shavuot 2026 lists no Ruth, Sukkot 2026 (Shabbat its first day) no Kohelet (door b60, m7 r5)', () => {
    expect(megillot(rowOf('2026-05-22', 'Shavuot'))).toEqual([]);
    expect(megillot(rowOf('2026-09-26', 'Sukkot'))).toEqual([]);
  });
  it('confirmed by door qa6 item 2 (was the UNVERIFIED prediction): Sukkot 2025, Shabbat 11-Oct-2025 an intermediate day, lists Kohelet', () => {
    expect(megillot(rowOf('2025-10-07', 'Sukkot'))).toEqual(['Kohelet/Ecclesiastes']);
  });
  it('red: the same Pesach row without its Shabbat intermediate day lists no Shir HaShirim', () => {
    const row = rowOf('2026-04-02', 'Pesach');
    const cut = { ...row, entry: { ...row.entry!, days: row.entry!.days.filter((d) => d.abs !== absFromIso('2026-04-04')) } };
    expect(megillot(cut)).toEqual([]);
  });
});
