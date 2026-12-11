// THE b83 GATE (reference batch 83, 2026-12-10: tt-handoff/shots/b83/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b83-*). Batch 3 of the greedy verify plan (docs/verify-plan.md): seven whole readings, each in the
// melody its *-style.png shows. TT6 6.0.422 under Wine, Diaspora, a fresh launch per capture, defaults (Accent blank),
// every tab ticked (*-top.png), toolbar Play from the first tab's w1 to the end. Each catalogue reading is opened from the
// picker row, range and line its *-picker.png shows (rowOptions, Details = our tabs); item 6 from the Custom reading dialog.
//   1  D'varim 18-Jul-2026 "Shabbat afternoon (Va'etchanan)" (Deu 3:23-4:8 in three), Kreinces     35,434 B  marks 0..917   15 verse ends
//      (the list's THIRD line: D'varim also offers "Shabbat - Sheni at v1:11" above it)
//   2  Ki Teitzei 22-Aug-2026 "Shabbat afternoon (Ki Tavo)" (Deu 26:1-15 in three), N.Schwartz       42,451 B  marks 0..1108  15
//   3  Shavuot 22-May-2026/23-May-2026 "Day 1" (Exo 19:1-20:23 in five, Maftir Num 28:26-31), Moroccan (Idelsohn)
//                                                                                                  103,008 B  marks 0..2590  50
//      (9 B longer than our call before R-G2-SHUREQ-ONSET: Exo 20:15 WA/Y.FNU80(W. mark 1941 `AL<0,220>U`, ours `U`)
//   4  Nitzavim 20-Sep-2025, range -1 year (20-Nov.-2024..30-Dec.-2026), "Haftarah" (Isa 61:10-63:9), Binder
//                                                                                                   52,164 B  marks 0..1364  23
//   5  R'eh 8-Aug-2026 "Shabbat afternoon (Shoftim)" (Deu 16:18-17:13 in three), Rosowsky            44,151 B  marks 0..1151  18
//   6  Custom reading, type Torah, Rishon = EXO23:25-23:26, nothing else (b83-6-dialog.png), Common Melody
//                                                                                                    3,616 B  marks 0..92     2
//   7  Eikev 1-Aug-2026 "Shabbat afternoon (R'eh)" (Deu 11:26-12:10 in three), Moses Gaster          43,186 B  marks 0..1114  17
// Results: docs/OBSERVED.md "reference batch 83".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { absFromIso } from '../../src/core/calendar/hebrew';
import { pickerRows, pickerRange, rangeLabel, rowOptions, openTarget } from '../../src/core/calendar/picker';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { G2_SHUREQ_ONSET } from '../../src/core/speak/generate';
import { customCatalog, openedName } from '../../src/core/custom/custom';
import { DEFAULT_PREFS, resolveSelection } from '../../src/ui/store';
import { playSpan, readerChant } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const RAW = readData('readings.jsonl');
const db = parseReadings(RAW);
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const GASTER = 'Sephardic - Moses Gaster(Spanish-Portuguese)', IDELSOHN = 'Sephardic - Moroccan - (Idelsohn)';
const CM = 'Ashkenazic - Common Melody', KREINCES = 'Ashkenazic - Kreinces', SCHWARTZ = 'Ashkenazic - N.Schwartz';
const BINDER = 'Ashkenazic - Binder', ROSOWSKY = 'Ashkenazic - Rosowsky';
const CAPTURE_DAY = absFromIso('2026-12-10');

/** The row `label` on `iso`, Diaspora, All readings, Annual: its line labels and the option `text` opens. */
function lines(iso: string, label: string) {
  const c = absFromIso(iso);
  const row = pickerRows(c - 1200, c + 400, 'diaspora', 'all').find((x) => x.label === label && x.abs === c);
  if (!row) throw new Error(`no ${label} row on ${iso}`);
  const reading = sedrot.find((r) => r.name === row.reading)!;
  return { reading, items: rowOptions(row, reading, 'diaspora', { cycle: 0, annualMaftir: false }).groups.flatMap((g) => g.items) };
}
function line(iso: string, label: string, text: string): SedrotOption {
  const { reading, items } = lines(iso, label);
  const it = items.find((i) => i.label === text);
  if (!it) throw new Error(`no line ${text}`);
  const r = resolveSelection(sedrot, openTarget(reading, it)!);
  if (!r.ok) throw new Error(r.message);
  return r.option;
}
/** The classic Custom readings form's Open, unnamed, type Torah, only Rishon set (b83-6-dialog.png). */
const custom = (range: string): SedrotOption =>
  customCatalog([openedName({ name: '', type: 'torah', slots: { KOHEN: range } })], db)[0].options[0];

type Case = { k: string; f: string; style: string; bytes: number; last: number; ends: number; sha: string; tabs: string[];
  pick?: { iso: string; label: string; text: string; rowLines: string[] }; range?: string };
const PM = (x: string, haf = ['Haftarah']) => ['Shabbat', `Shabbat afternoon (${x})`, 'Weekday', ...haf];
const CASES: Case[] = [
  { k: '1-dvarim-pm', f: 'b83-1-dvarim-pm.txt', style: KREINCES, bytes: 35434, last: 917, ends: 15,
    sha: '74f4fe34b64351268f368e62de098dae0330750b2be4dbbe3d0e762faf9c28bb',
    tabs: ['KOHEN=DEU3:23-3:25', 'LEVI=DEU3:26-4:4', 'SHLISHI=DEU4:5-4:8'],
    pick: { iso: '2026-07-18', label: "D'varim", text: "Shabbat afternoon (Va'etchanan)",
      rowLines: ['Shabbat', 'Shabbat - Sheni at v1:11', "Shabbat afternoon (Va'etchanan)", 'Weekday', 'Haftarah - Eichah Melody', 'Haftarah - Standard melody'] } },
  { k: '2-kiteitzei-pm', f: 'b83-2-kiteitzei-pm.txt', style: SCHWARTZ, bytes: 42451, last: 1108, ends: 15,
    sha: 'd92d93517021ec74fdacd12a2728f75751cd8227f4defb04ed24b96341402f4b',
    tabs: ['KOHEN=DEU26:1-26:3', 'LEVI=DEU26:4-26:11', 'SHLISHI=DEU26:12-26:15'],
    pick: { iso: '2026-08-22', label: 'Ki Teitzei', text: 'Shabbat afternoon (Ki Tavo)',
      rowLines: PM('Ki Tavo', ['Haftarah', "Haftarah for 14th of Elul (with R'eh Haftarah - some congregations)"]) } },
  { k: '3-shavuot-d1', f: 'b83-3-shavuot-d1.txt', style: IDELSOHN, bytes: 103008, last: 2590, ends: 50,
    sha: 'c117f190fcd15af5cc9ae70dc5d49b54807cec661fa042acf980e5249c0be912',
    tabs: ['KOHEN=EXO19:1-19:6', 'LEVI=EXO19:7-19:13', 'SHLISHI=EXO19:14-19:19', 'REVII=EXO19:20-20:14', 'CHAMISHI=EXO20:15-20:23', 'MAFTIR=NUM28:26-28:31'],
    pick: { iso: '2026-05-22', label: 'Shavuot', text: 'Day 1',
      rowLines: ['Day 1', 'Day 2 (Shabbat)', 'Shabbat afternoon Day 2 (Nasso: Num 4:21-4:33)', 'Shabbat afternoon Day 2 (Nasso: Num 4:21-4:37)',
        'Haftarah Day 1', 'Haftarah Day 2'] } },
  { k: '4-nitzavim-haf', f: 'b83-4-nitzavim-haf.txt', style: BINDER, bytes: 52164, last: 1364, ends: 23,
    sha: '9d7590eb3ac58a51f8be4813313e281f4b675ce665368d5e3f995b8fbe9426c0',
    tabs: ['R1=ISA61:10-63:9'],
    pick: { iso: '2025-09-20', label: 'Nitzavim', text: 'Haftarah', rowLines: PM('Vayeilech') } },
  { k: '5-reh-pm', f: 'b83-5-reh-pm.txt', style: ROSOWSKY, bytes: 44151, last: 1151, ends: 18,
    sha: 'e639b04c254b7a5c5cde1d891b55f0a54d6e8b4319c875e3852656bac39b6f51',
    tabs: ['KOHEN=DEU16:18-16:20', 'LEVI=DEU16:21-17:10', 'SHLISHI=DEU17:11-17:13'],
    pick: { iso: '2026-08-08', label: "R'eh", text: 'Shabbat afternoon (Shoftim)', rowLines: PM('Shoftim') } },
  { k: '6-custom-exo23', f: 'b83-6-custom-exo23.txt', style: CM, bytes: 3616, last: 92, ends: 2,
    sha: 'de95995dc5e7554f0ef3668fc931c7d071889ba80832905fa26b13a21dd2cd9a',
    tabs: ['KOHEN=EXO23:25-23:26'], range: 'EXO23:25-23:26' },
  { k: '7-eikev-pm', f: 'b83-7-eikev-pm.txt', style: GASTER, bytes: 43186, last: 1114, ends: 17,
    sha: '9499a81ce959766a0bea61b367c8aa27b911bad45f325f7a0fc493cb4ea5fbe6',
    tabs: ['KOHEN=DEU11:26-11:31', 'LEVI=DEU11:32-12:5', 'SHLISHI=DEU12:6-12:10'],
    pick: { iso: '2026-08-01', label: 'Eikev', text: "Shabbat afternoon (R'eh)", rowLines: PM("R'eh") } },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => (c.pick ? line(c.pick.iso, c.pick.label, c.pick.text) : custom(c.range!));
const styleOf = (o: SedrotOption, name: string): Style => chosenStyle(styles, styleType(o.type), name)!;
/** The toolbar's Play with nothing selected on the first tab, every tab ticked: the whole call. */
const run = (c: Case, o: SedrotOption = optOf(c), style: Style = styleOf(o, c.style), d = db) => {
  const r = readerChant(d, o, tabParts(o)[0].key, {}, playSpan({ kind: 'play' }, null, [], 0), style, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const body = (m: string) => m.replace(/^\[:index mark \d+\]/, '');
const byMark = (s: string) => new Map(splitMarks(s).marks.map((m) => [markNo(m), body(m)] as const));
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
const verseEnds = (s: string) => (s.match(/\.\]/g) ?? []).length;

describe('b83: seven whole readings, each in its melody (batch 3 of the verify plan)', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k} opens the tabs its Details show${c.pick ? ', from a row listing exactly the lines its picker shot shows' : ''}`, () => {
      if (c.pick) expect(lines(c.pick.iso, c.pick.label).items.map((i) => i.label)).toEqual(c.pick.rowLines);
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
  it('positive control: the seven goldens are seven different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it("item 1: D'varim's afternoon line is the THIRD (b83-1-picker.png), below \"Shabbat - Sheni at v1:11\", which opens something else", () => {
    const ls = lines('2026-07-18', "D'varim").items.map((i) => i.label);
    expect(ls.indexOf("Shabbat afternoon (Va'etchanan)")).toBe(2);
    const c = caseOf('1-dvarim-pm'), s = styleOf(optOf(c), KREINCES);
    expect(run(c, line('2026-07-18', "D'varim", 'Shabbat - Sheni at v1:11'), s) === golden(c.f)).toBe(false);
  });
  it('the ranges and rows each pick was made in, from the capture day (pinned, not the clock)', () => {
    const lab = (off: number) => { const r = pickerRange(CAPTURE_DAY, off); return `${rangeLabel(r.from)}..${rangeLabel(r.to)}`; };
    expect([lab(0), lab(-1)]).toEqual(['20-Nov.-2025..30-Dec.-2027', '20-Nov.-2024..30-Dec.-2026']);
    const rowsAt = (off: number) => { const r = pickerRange(CAPTURE_DAY, off); return pickerRows(r.from, r.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`); };
    const around = (off: number, row: string) => { const rs = rowsAt(off), i = rs.indexOf(row); expect(i, row).toBeGreaterThan(0); return rs.slice(i - 1, i + 2); };
    expect(around(0, "D'varim 18-Jul-2026")).toEqual(['Rosh Chodesh Av 15-Jul-2026', "D'varim 18-Jul-2026", "Tisha B'Av 23-Jul-2026"]);
    expect(around(0, 'Ki Teitzei 22-Aug-2026')).toEqual(['Shoftim 15-Aug-2026', 'Ki Teitzei 22-Aug-2026', 'Ki Tavo 29-Aug-2026']);
    expect(around(0, 'Shavuot 22-May-2026/23-May-2026')).toEqual(['Rosh Chodesh Sivan 17-May-2026', 'Shavuot 22-May-2026/23-May-2026', 'Nasso 30-May-2026']);
    // b83-4-picker.png shows "Nitzavim+Vayeilech 13-Sep-2025" above it, the original's known calendar slip (m7, tests/unit/m7-picker.test.ts); ours Ki Tavo
    expect(around(-1, 'Nitzavim 20-Sep-2025')).toEqual(['Ki Tavo 13-Sep-2025', 'Nitzavim 20-Sep-2025', 'Rosh Hashanah 23-Sep-2025/24-Sep-2025']);
    expect(around(0, "R'eh 8-Aug-2026")).toEqual(['Eikev 1-Aug-2026', "R'eh 8-Aug-2026", 'Rosh Chodesh Elul 13-Aug-2026/14-Aug-2026']);
    expect(around(0, 'Eikev 1-Aug-2026')).toEqual(["Va'etchanan 25-Jul-2026", 'Eikev 1-Aug-2026', "R'eh 8-Aug-2026"]);
  });
  it('red: a golden against a neighbour style or a neighbour line is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), other = c.style === CM ? GASTER : CM, s = styleOf(o, other);
      expect(s && s.name.trim(), `${other} exists`).toBe(other);
      expect(run(c, o, s) === golden(c.f), `${c.k} vs ${other}`).toBe(false);
    }
    for (const [k, iso, label, text] of [['2-kiteitzei-pm', '2026-08-22', 'Ki Teitzei', 'Weekday'], ['3-shavuot-d1', '2026-05-22', 'Shavuot', 'Day 2 (Shabbat)'],
      ['4-nitzavim-haf', '2025-09-20', 'Nitzavim', 'Shabbat afternoon (Vayeilech)'], ['5-reh-pm', '2026-08-08', "R'eh", 'Weekday'],
      ['7-eikev-pm', '2026-08-01', 'Eikev', 'Weekday']] as const) {
      const c = caseOf(k);
      expect(run(c, line(iso, label, text), styleOf(optOf(c), c.style)) === golden(c.f), `${k} vs ${text}`).toBe(false);
    }
    const c6 = caseOf('6-custom-exo23');
    expect(run(c6, custom('EXO23:25-23:27'), styleOf(optOf(c6), CM)) === golden(c6.f)).toBe(false);
  });
}, 600000);

// R-G2-SHUREQ-ONSET (generate.ts intervocalic): item 3's one difference
describe('b83 item 3: R-G2-SHUREQ-ONSET (Exo 20:15 WA/Y.FNU80(W.)', () => {
  const c = caseOf('3-shavuot-d1');
  const off = <T>(f: () => T): T => { G2_SHUREQ_ONSET.on = false; try { return f(); } finally { G2_SHUREQ_ONSET.on = true; } };
  it('positive control: the data word and the golden\'s marks 1938-1942 (V AH | YY AH | N \'U | AL U | the pashta pause)', () => {
    const ln = RAW.split('\n').find((l) => l.includes('"book": "exo", "chapter": 20, "verse": 15,'))!;
    expect((JSON.parse(ln) as { text: string }).text.split(/\s+/)).toContain('WA/Y.FNU80(W.');
    const g = byMark(golden(c.f));
    expect([1938, 1939, 1940, 1941].map((m) => g.get(m))).toEqual(['[V <0,220>AH<326,220> ]', '[YY<0,261>AH<652,261> ]', "[N <0,220>'U <652,220> ]",
      '[AL<0,220>U <652,220> ]']);
  });
  it('the rule sings the ayin as AL there; the call is byte for byte', () => {
    expect(byMark(run(c)).get(1941)).toBe('[AL<0,220>U <652,220> ]');
  });
  it('red (the rule off): ours is red at mark 1941 alone, 9 B short (`U`, the 102,999 B the plan predicted)', () => {
    const o = off(() => run(c));
    expect(firstDiff(o, golden(c.f))?.mark).toBe(1941);
    expect(byMark(o).get(1941)).toBe('[U <652,220> ]');
    expect(o.length).toBe(102999);
    expect(o.replace('[:index mark 1941][U ', '[:index mark 1941][AL<0,220>U ')).toBe(golden(c.f));
  });
  it('control: after a shureq VAV the ayin stays silent (G2v\'s ayin case): ps-book5 Ps 107:27 YFN25W.(W. and 109:10 YFN74W.(W. sing `U`', () => {
    const g = byMark(golden('ps-book5.txt'));
    expect([g.get(638), g.get(639), g.get(640)]).toEqual(['[Y <0,174>AH<326,174> ]', "[N <0,174>'U <652,174> ]", '[U <489,174> ]']);
    expect([g.get(1604), g.get(1605), g.get(1606)]).toEqual(['[Y <0,147>AH<326,147> ]', "[N <0,174>'U <326,174> ]", '[U <326,174> ]']);
    const words = RAW.split('\n').filter((l) => /"book": "psa", "chapter": (107, "verse": 27|109, "verse": 10),/.test(l))
      .map((l) => (JSON.parse(l) as { text: string }).text.split(/\s+/).find((w) => /W\.\(W\./.test(w)));
    expect(words).toEqual(['13W:/YFN25W.(W.', 'YFN74W.(W.']);
  });
});
