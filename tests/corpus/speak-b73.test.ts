// THE b73 GATE (reference batch 73, 2026-12-10: tt-handoff/shots/b73/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b73-*). The second batch of the greedy verify plan (docs/verify-plan.md) less its Psalm items:
// four whole readings, each in the melody its *-style.png shows. TT6 6.0.422 under Wine, Diaspora, All Readings, a fresh
// launch per capture, defaults (Accent blank), every tab ticked (*-top.png), toolbar Play from the first tab's w1 to the
// end. Each is opened from the picker row, cycle and line its *-picker.png shows (rowOptions).
//   1  Rosh Chodesh Kislev 21-Nov-2025 "Rosh Chodesh" (Num 28:1-15 in four), Moroccan (Idelsohn)
//                                                                         28,473 B  marks 0..734    16 verse ends
//   2  P'kudei 16-Mar-2024, cycle "Triennial reading - year 1", "Shabbat Triennial year 1" (Exo 38:21-39:21 in seven,
//      Maftir 39:19-21), Common Melody                                    86,299 B  marks 0..2238   35
//   3  Mattot+Masei 11-Jul-2026 "Shabbat afternoon (D'varim)" (Deu 1:1-11 in three), Binder Mod 2
//                                                                         25,752 B  marks 0..669    11
//   4  Chukkat+Balak 27-Jun-2026 "Shabbat afternoon (Pinchas)" (Num 25:10-26:4 in three), Common Melody
//                                                                         24,857 B  marks 0..644    13
// The picker ranges the shots show are pinned to an explicit "today" (2026-12-10, the capture day), never the clock: the
// default range 20-Nov.-2025..30-Dec.-2027 (Rosh Chodesh Kislev its first row); item 2's range 2-Nov.-2023..11-Dec.-2025
// is taken from its shot as dates (our pickerRange(10-Dec-2026, -2) gives 14-Sept.-2023..23-Oct.-2025, and the presses
// that reached the shot's range are not recorded: tt-6rrw). Results: docs/OBSERVED.md "reference batch 73".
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
  { k: '1-rc-kislev', f: 'b73-1-rc-kislev.txt', iso: '2025-11-21', label: 'Rosh Chodesh Kislev', cycle: 0, text: 'Rosh Chodesh',
    style: IDELSOHN, bytes: 28473, last: 734, ends: 16,
    sha: '65fba144aaeb29e26de4e6fb1af67743b4659ee78c24e837501da7b204afdeba',
    tabs: ['KOHEN=NUM28:1-28:3', 'LEVI=NUM28:3-28:5', 'SHLISHI=NUM28:6-28:10', 'REVII=NUM28:11-28:15'],
    rowLines: ['Rosh Chodesh'] },
  { k: '2-pkudei-tri1', f: 'b73-2-pkudei-tri1.txt', iso: '2024-03-16', label: "P'kudei", cycle: 1, text: 'Shabbat Triennial year 1',
    style: CM, bytes: 86299, last: 2238, ends: 35,
    sha: 'd1752bad0cc3275fa7fb8a5335cf9bf6727458095ebb8e69f9211ba751a389d4',
    tabs: ['KOHEN=EXO38:21-38:23', 'LEVI=EXO38:24-38:27', 'SHLISHI=EXO38:28-39:1', 'REVII=EXO39:2-39:7', 'CHAMISHI=EXO39:8-39:14',
      'SHISHI=EXO39:15-39:18', 'SHVII=EXO39:19-39:21', 'MAFTIR=EXO39:19-39:21'],
    rowLines: ['Shabbat Triennial year 1', 'Shabbat afternoon (Vayikra)', 'Weekday', 'Haftarah: Ashkenazim', 'Haftarah: Sephardim'] },
  { k: '3-mattot-masei-pm', f: 'b73-3-mattot-masei-pm.txt', iso: '2026-07-11', label: 'Mattot+Masei', cycle: 0,
    text: "Shabbat afternoon (D'varim)", style: BINDER2, bytes: 25752, last: 669, ends: 11,
    sha: '7652d4128838317d461e94c685724ff268c90db9dd22e3bda8c89908138557fd',
    tabs: ['KOHEN=DEU1:1-1:3', 'LEVI=DEU1:4-1:7', 'SHLISHI=DEU1:8-1:11'],
    rowLines: ['Shabbat', "Shabbat afternoon (D'varim)", 'Weekday', 'Haftarah: Most Ashkenazim', 'Haftarah: Sephardim'] },
  { k: '4-chukkat-balak-pm', f: 'b73-4-chukkat-balak-pm.txt', iso: '2026-06-27', label: 'Chukkat+Balak', cycle: 0,
    text: 'Shabbat afternoon (Pinchas)', style: CM, bytes: 24857, last: 644, ends: 13,
    sha: 'd1c2b5a7639134ee7b7f6c0a6a1240467ebef5b9e08186574011fcf64b48028f',
    tabs: ['KOHEN=NUM25:10-25:12', 'LEVI=NUM25:13-25:15', 'SHLISHI=NUM25:16-26:4'],
    rowLines: ['Shabbat', 'Shabbat afternoon (Pinchas)', 'Weekday', 'Haftarah'] },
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

describe('b73: four whole readings, each in its melody (the second batch of the verify plan)', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g)]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k}'s row lists the lines its picker shot shows and opens the tabs its top shot shows`, () => {
      expect(lines(c.iso, c.label, c.cycle).items.map((i) => i.label)).toEqual(c.rowLines);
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
  it('positive control: the four goldens are four different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('the picker ranges the shots show, from the capture day (pinned, not the clock)', () => {
    const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
    const def = pickerRange(CAPTURE_DAY, 0);
    expect(lab(def)).toBe('20-Nov.-2025..30-Dec.-2027');
    // b73-2-picker.png's range, as the shot prints it (the presses that reached it are not recorded: tt-6rrw)
    const back2 = { from: absFromIso('2023-11-02'), to: absFromIso('2025-12-11') };
    expect(lab(back2)).toBe('2-Nov.-2023..11-Dec.-2025');
    // b73-1-picker.png: Rosh Chodesh Kislev 21-Nov-2025 is the default range's first row, Tol'dot 22-Nov-2025 the next
    const rows = pickerRows(def.from, def.to, 'diaspora', 'all').slice(0, 3).map((r) => `${r.label} ${r.dates}`);
    expect(rows).toEqual(['Rosh Chodesh Kislev 21-Nov-2025', "Tol'dot 22-Nov-2025", 'Vayeitzei 29-Nov-2025']);
    // b73-2-picker.png: P'kudei 16-Mar-2024 is in the -2 range, between Rosh Chodesh Adar II and Fast of Esther
    const r2 = pickerRows(back2.from, back2.to, 'diaspora', 'all').map((r) => `${r.label} ${r.dates}`);
    const i = r2.indexOf("P'kudei 16-Mar-2024");
    expect(r2.slice(i - 2, i + 2)).toEqual(['Vayakhel 9-Mar-2024', 'Rosh Chodesh Adar II 10-Mar-2024/11-Mar-2024',
      "P'kudei 16-Mar-2024", 'Fast of Esther 21-Mar-2024']);
  });
  it('red: a golden against a neighbour style or a neighbour line is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), s = styleOf(o, GASTER);
      expect(s && s.name.trim(), `${GASTER} exists`).toBe(GASTER);
      expect(run(c, o, s) === golden(c.f), `${c.k} vs ${GASTER}`).toBe(false);
    }
    // the neighbour line: P'kudei's Annual "Shabbat" (Exo 38:21-40:38) in the same style
    const c2 = caseOf('2-pkudei-tri1');
    expect(run(c2, line(c2.iso, c2.label, 'Shabbat')) === golden(c2.f)).toBe(false);
    // the neighbour melody: Chukkat+Balak's afternoon in Binder Mod 2, Mattot+Masei's in Common Melody
    const c3 = caseOf('3-mattot-masei-pm'), c4 = caseOf('4-chukkat-balak-pm');
    expect(run(c3, optOf(c3), styleOf(optOf(c3), CM)) === golden(c3.f)).toBe(false);
    expect(run(c4, optOf(c4), styleOf(optOf(c4), BINDER2)) === golden(c4.f)).toBe(false);
  });
});
