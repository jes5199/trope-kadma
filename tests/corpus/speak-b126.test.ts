// THE b126 GATE (reference batch 126, 2026-12-13: tt-handoff/shots/b126/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b126-*). The greedy verify plan (docs/verify-plan.md): six whole readings, each in the melody its
// *-style.png shows. TT6 6.0.422 under Wine, Diaspora, a fresh launch per capture, defaults (Accent blank), every tab
// ticked (*-top.png), toolbar Play from the first tab's w1 to the end. Each reading is opened from the picker row and line
// its *-picker.png shows (rowOptions, Details = our tabs), one speak call.
//   1  Sh'mot 10-Jan-2026 "Shabbat afternoon (Va'eira)" (Exo 6:2-13 in three), Ashkenazic - Propis                 25,791 B  marks 0..659
//   2  Mattot+Masei 11-Jul-2026 "Shabbat afternoon (D'varim)" (Deu 1:1-11 in three), Sephardic - Moroccan - Casablanca 27,478 B  marks 0..721
//   3  R'eh 23-Aug-2025 (range -1 year) "Haftarah R'eh with first & last Shabbat Erev Rosh Chodesh verses"
//      (Isa 54:11-55:5, 1Sa 20:18, 1Sa 20:42), Ashkenazic - Weisberg                                                 30,456 B  marks 0..799
//   4  Vayakhel+P'kudei 14-Mar-2026 "Haftarah: Shabbat HaChodesh+Erev Rosh Chodesh: Some Sephardim and Chabad
//      (Ezekial 45:18-46:15)" (Eze 45:18-46:15, 1Sa 20:18, 1Sa 20:42), Ashkenazic - Spiro                            62,898 B  marks 0..1640
//   5  Nitzavim 20-Sep-2025 (range -1 year) "Shabbat afternoon (Vayeilech)" (Deu 31:1-13 in three), Ashkenazic - Chabad 37,516 B marks 0..983
//   6  Chayei Sarah 7-Nov-2026 "Haftarah" (1Ki 1:1-31), Ashkenazic - Binder                                          77,411 B  marks 0..2019
// Capture day 2026-12-13 (the same as b124/b125): the default range 23-Nov.-2025..2-Jan.-2028, and for items 3 and 5 the
// range one "-year" click back, 7-Dec.-2024..16-Jan.-2027 (the picker shots). Each item pins that capture day, not the clock.
// The reference's first tries at items 4 and 6 opened the wrong option and were discarded unsent (README); the goldens here are
// the retries, from the lines the picker shots show.
// Results: docs/OBSERVED.md "reference batch 126".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType, stylesOfType, typeLabel } from '../../src/core/melody/styles';
import { auxType } from '../../src/core/melody/auxMelody';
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
const CM = 'Ashkenazic - Common Melody', LANDAU = 'Ashkenazic - Landau', PROPIS = 'Ashkenazic - Propis', WEISBERG = 'Ashkenazic - Weisberg';
const SPIRO = 'Ashkenazic - Spiro', CHABAD = 'Ashkenazic - Chabad', BINDER = 'Ashkenazic - Binder';
const CASABLANCA = 'Sephardic - Moroccan - Casablanca', IDELSOHN = 'Sephardic - Moroccan - (Idelsohn)';

/** The row `label` on `iso`, Diaspora, All readings, the cycle dropdown on `cycle`: its groups. */
function rowOf(iso: string, label: string, cycle: Cycle = 0) {
  const c = absFromIso(iso);
  const row = pickerRows(c - 1200, c + 400, 'diaspora', 'all').find((x) => x.label === label && x.abs === c);
  if (!row) throw new Error(`no ${label} row on ${iso}`);
  const reading = sedrot.find((r) => r.name === row.reading)!;
  return { reading, groups: rowOptions(row, reading, 'diaspora', { cycle, annualMaftir: false }).groups };
}
function line(iso: string, label: string, text: string, cycle: Cycle = 0): SedrotOption {
  const r = rowOf(iso, label, cycle), it = r.groups.flatMap((g) => g.items).find((i) => i.label === text);
  if (!it) throw new Error(`no line ${text}`);
  const s = resolveSelection(sedrot, openTarget(r.reading, it)!);
  if (!s.ok) throw new Error(s.message);
  return s.option;
}

type Case = { k: string; f: string; style: string; bytes: number; last: number; ends: number; sha: string; tabs: string[];
  iso: string; label: string; text: string; cycle: Cycle; type: 'Torah' | 'Haftarah';
  /** every group the middle column shows: its heading, then its lines (in full; the shot cuts a long line short) */
  shown: string[][];
  /** a line of the same row to sing instead ('' = none other of the same kind) */
  neighbour: string; other: string;
  /** the local day of the pick, the range offset and the range it shows, the rows around it (the pick at `at`) */
  day: string; offset: number; range: string; around: string[]; at: number };
const DEFAULT_RANGE = '23-Nov.-2025..2-Jan.-2028', MINUS_YEAR = '7-Dec.-2024..16-Jan.-2027', DAY = '2026-12-13';
// b126-1-picker.png (as b124-4/5, b125-3): Sh'mot is the first row under the Sh'mot/Exodus heading
const SHMOT = { iso: '2026-01-10', label: "Sh'mot", text: "Shabbat afternoon (Va'eira)", cycle: 0 as Cycle, type: 'Torah' as const,
  tabs: ['KOHEN=EXO6:2-6:5', 'LEVI=EXO6:6-6:9', 'SHLISHI=EXO6:10-6:13'],
  shown: [["Torah readings (Sh'mot)", 'Shabbat', "Shabbat afternoon (Va'eira)", 'Weekday'],
    ["Haftarah readings (Sh'mot)", 'Haftarah: Ashkenazim', 'Haftarah: Sephardim']],
  neighbour: 'Weekday', day: DAY, offset: 0, range: DEFAULT_RANGE,
  around: ["Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026", 'Rosh Chodesh Shevat 19-Jan-2026', 'Bo 24-Jan-2026'], at: 0 };
// b126-2-picker.png (as b124-2/3, b125-1/2)
const MATTOT = { iso: '2026-07-11', label: 'Mattot+Masei', text: "Shabbat afternoon (D'varim)", cycle: 0 as Cycle, type: 'Torah' as const,
  tabs: ['KOHEN=DEU1:1-1:3', 'LEVI=DEU1:4-1:7', 'SHLISHI=DEU1:8-1:11'],
  shown: [['Torah readings (Mattot+Masei)', 'Shabbat', "Shabbat afternoon (D'varim)", 'Weekday'],
    ['Haftarah readings (Mattot+Masei)', 'Haftarah: Most Ashkenazim', 'Haftarah: Sephardim']],
  neighbour: 'Weekday', day: DAY, offset: 0, range: DEFAULT_RANGE,
  around: ['Pinchas 4-Jul-2026', 'Mattot+Masei 11-Jul-2026', 'Rosh Chodesh Av 15-Jul-2026'], at: 1 };
// b126-3-picker.png: R'eh 2025 (the range one year back), Eikev above it, Rosh Chodesh Elul and Shoftim below; three Haftarah lines
const REEH_HAFT = { iso: '2025-08-23', label: "R'eh", text: "Haftarah R'eh with first & last Shabbat Erev Rosh Chodesh verses", cycle: 0 as Cycle,
  type: 'Haftarah' as const,
  tabs: ['R1=ISA54:11-55:5', 'R2=1SA20:18-20:18', 'R3=1SA20:42-20:42'],
  shown: [["Torah readings (R'eh)", 'Shabbat', 'Shabbat afternoon (Shoftim)', 'Weekday'],
    ["Haftarah readings (R'eh)", 'Haftarah Shabbat Erev Rosh Chodesh', "Haftarah R'eh with first & last Shabbat Erev Rosh Chodesh verses",
      "Haftarah R'eh with first & last Shabbat Erev Rosh Chodesh verses-Chabad"]],
  neighbour: 'Haftarah Shabbat Erev Rosh Chodesh', day: DAY, offset: -1, range: MINUS_YEAR,
  around: ['Eikev 16-Aug-2025', "R'eh 23-Aug-2025", 'Rosh Chodesh Elul 24-Aug-2025/25-Aug-2025', 'Shoftim 30-Aug-2025'], at: 1 };
// b126-4-picker.png: Vayakhel+P'kudei 2026 (Shabbat HaChodesh), Ki Tissa above it, Rosh Chodesh Nisan below; six Haftarah lines.
// The neighbour line is the one the reference's discarded first try opened (EZE45:18-46:15 alone).
const VP_HAFT = { iso: '2026-03-14', label: "Vayakhel+P'kudei",
  text: 'Haftarah: Shabbat HaChodesh+Erev Rosh Chodesh: Some Sephardim and Chabad (Ezekial 45:18-46:15)', cycle: 0 as Cycle,
  type: 'Haftarah' as const,
  tabs: ['R1=EZE45:18-46:15', 'R2=1SA20:18-20:18', 'R3=1SA20:42-20:42'],
  shown: [["Torah readings (Vayakhel+P'kudei)", 'Shabbat HaChodesh', 'Shabbat afternoon (Vayikra)', 'Weekday'],
    ["Haftarah readings (Vayakhel+P'kudei)", 'Haftarah: Shabbat HaChodesh: Most Ashkenazim',
      'Haftarah: Shabbat HaChodesh+Erev Rosh Chodesh: Most Ashkenazim',
      'Haftarah: Shabbat HaChodesh: Most Sephardim (Ezekial 45:16-46:15)',
      'Haftarah: Shabbat HaChodesh+Erev Rosh Chodesh: Most Sephardim (Ezekial 45:16-46:15)',
      'Haftarah: Shabbat HaChodesh: Some Sephardim and Chabad (Ezekial 45:18-46:15)',
      'Haftarah: Shabbat HaChodesh+Erev Rosh Chodesh: Some Sephardim and Chabad (Ezekial 45:18-46:15)']],
  neighbour: 'Haftarah: Shabbat HaChodesh: Some Sephardim and Chabad (Ezekial 45:18-46:15)', day: DAY, offset: 0, range: DEFAULT_RANGE,
  around: ['Ki Tissa 7-Mar-2026', "Vayakhel+P'kudei 14-Mar-2026", 'Rosh Chodesh Nisan 19-Mar-2026'], at: 1 };
// b126-5-picker.png (as b123-1/5, a year on): the row above Nitzavim 2025 shows "Nitzavim+Vayeilech 13-Sep-2025", the
// original's known calendar slip (m7, tests/unit/m7-picker.test.ts; ours Ki Tavo), so the rows pinned start at the pick
const NITZAVIM = { iso: '2025-09-20', label: 'Nitzavim', text: 'Shabbat afternoon (Vayeilech)', cycle: 0 as Cycle, type: 'Torah' as const,
  tabs: ['KOHEN=DEU31:1-31:3', 'LEVI=DEU31:4-31:6', 'SHLISHI=DEU31:7-31:13'],
  shown: [['Torah readings (Nitzavim)', 'Shabbat', 'Shabbat afternoon (Vayeilech)', 'Weekday'], ['Haftarah readings (Nitzavim)', 'Haftarah']],
  neighbour: 'Weekday', day: DAY, offset: -1, range: MINUS_YEAR,
  around: ['Nitzavim 20-Sep-2025', 'Rosh Hashanah 23-Sep-2025/24-Sep-2025', 'Fast of Gedalia 25-Sep-2025', 'Vayeilech 27-Sep-2025'], at: 0 };
// b126-6-picker.png: Chayei Sarah 2026, Vayeira above it, Rosh Chodesh Kislev and Tol'dot below; one Haftarah line
const CHAYEI_HAFT = { iso: '2026-11-07', label: 'Chayei Sarah', text: 'Haftarah', cycle: 0 as Cycle, type: 'Haftarah' as const,
  tabs: ['R1=1KI1:1-1:31'],
  shown: [['Torah readings (Chayei Sarah)', 'Shabbat', "Shabbat afternoon (Tol'dot)", 'Weekday'], ['Haftarah readings (Chayei Sarah)', 'Haftarah']],
  neighbour: '', day: DAY, offset: 0, range: DEFAULT_RANGE,
  around: ['Vayeira 31-Oct-2026', 'Chayei Sarah 7-Nov-2026', 'Rosh Chodesh Kislev 10-Nov-2026/11-Nov-2026', "Tol'dot 14-Nov-2026"], at: 1 };
const CASES: Case[] = [
  { k: '1-shmot-aft-vaeira-propis', f: 'b126-1-shmot-aft-vaeira-propis.txt', style: PROPIS, bytes: 25791, last: 659, ends: 12,
    sha: '01b6f33b75147bd6397f510191b454c819a6082d01ed825f3dbb520d92e7f365', ...SHMOT, other: LANDAU },
  { k: '2-mattot-masei-aft-dvarim-casablanca', f: 'b126-2-mattot-masei-aft-dvarim-casablanca.txt', style: CASABLANCA, bytes: 27478, last: 721, ends: 11,
    sha: '17e8826036a6f5871edc081463d459578dab3ccbf0e28b6860b818a3d7917ced', ...MATTOT, other: IDELSOHN },
  { k: '3-reeh-haftarah-erev-rc-weisberg', f: 'b126-3-reeh-haftarah-erev-rc-weisberg.txt', style: WEISBERG, bytes: 30456, last: 799, ends: 14,
    sha: 'bb33d5ac3227797c153432f8b80ae3ad67d9ac5dbc75dc041cd1224a061a06e4', ...REEH_HAFT, other: CM },
  { k: '4-vayakhel-pkudei-haftarah-hachodesh-erev-rc-spiro', f: 'b126-4-vayakhel-pkudei-haftarah-hachodesh-erev-rc-spiro.txt', style: SPIRO,
    bytes: 62898, last: 1640, ends: 25, sha: '9f9d7124f356813dea96cc5fbc6afb37a7bd4ab244f021bb04f98afaa6b57cf7', ...VP_HAFT, other: CM },
  { k: '5-nitzavim-aft-vayeilech-chabad', f: 'b126-5-nitzavim-aft-vayeilech-chabad.txt', style: CHABAD, bytes: 37516, last: 983, ends: 13,
    sha: 'c7b437f5df7290a3de44a979b1047b7b250be48224ce1efbfa897d7c2c76ca8f', ...NITZAVIM, other: PROPIS },
  { k: '6-chayei-sarah-haftarah-binder', f: 'b126-6-chayei-sarah-haftarah-binder.txt', style: BINDER, bytes: 77411, last: 2019, ends: 31,
    sha: '7b0990dc41837a95f172b2684d8f351439d1f3f776ac01f5018d3de70b1f3a83', ...CHAYEI_HAFT, other: CM },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => line(c.iso, c.label, c.text, c.cycle);
const styleOf = (o: SedrotOption, name: string): Style => chosenStyle(styles, styleType(o.type), name)!;
/** The toolbar's Play with nothing selected on the first tab, every tab ticked: the whole call. */
const run = (c: Case, o: SedrotOption = optOf(c), style: Style = styleOf(o, c.style)) => {
  const t = auxType(o), aux = t ? chosenStyle(styles, t, style.name)! : null;
  const r = readerChant(db, o, tabParts(o)[0].key, {}, playSpan({ kind: 'play' }, null, [], 0), style, DEFAULT_PREFS, aux);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
const verseEnds = (s: string) => (s.match(/\.\]/g) ?? []).length;

describe('b126: six whole readings, each in its melody (the greedy verify plan)', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k} opens the tabs its Details show, from a row whose groups list the lines its picker shot shows`, () => {
      expect(rowOf(c.iso, c.label, c.cycle).groups.map((g) => [g.title, ...g.items.map((i) => i.label)])).toEqual(c.shown);
      const o = optOf(c);
      expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).toEqual(c.tabs);
      expect(styleOf(o, c.style).name.trim()).toBe(c.style.trim());
      expect(typeLabel(styleType(o.type)), c.k).toBe(c.type);
      expect(stylesOfType(styles, styleType(o.type)).map((s) => s.name.trim()), c.k).toContain(c.style);
      expect(auxType(o), c.k).toBeNull();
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
  it('the range and rows each pick was made in, from its capture day 2026-12-13 and range offset (pinned, not the clock)', () => {
    for (const c of CASES) {
      const r = pickerRange(absFromIso(c.day), c.offset);
      expect(`${rangeLabel(r.from)}..${rangeLabel(r.to)}`, c.k).toBe(c.range);
      // the neighbours in the left column (b126-N-picker.png), in order
      const rs = pickerRows(r.from, r.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`), i = rs.indexOf(c.around[c.at]);
      expect(i, c.k).toBeGreaterThanOrEqual(c.at);
      expect(rs.slice(i - c.at, i - c.at + c.around.length), c.k).toEqual(c.around);
    }
    // red: items 3 and 5's rows are not in the default range (each needs the one "-year" click)
    const d = pickerRange(absFromIso(DAY), 0), def = pickerRows(d.from, d.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`);
    for (const k of ['3-reeh-haftarah-erev-rc-weisberg', '5-nitzavim-aft-vayeilech-chabad']) {
      const c = caseOf(k);
      expect(def, k).not.toContain(c.around[c.at]);
    }
    // red: the capture day matters; b123's day (2026-12-12) shows ranges one day earlier, not this capture's
    for (const [off, want] of [[0, DEFAULT_RANGE], [-1, MINUS_YEAR]] as const) {
      const prev = pickerRange(absFromIso('2026-12-12'), off);
      expect(`${rangeLabel(prev.from)}..${rangeLabel(prev.to)}`).not.toBe(want);
    }
  });
  it('red: a golden against a neighbour melody or a neighbour line is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), s = styleOf(o, c.other);
      expect(s.name.trim(), c.k).toBe(c.other);
      expect(run(c, o, s) === golden(c.f), `${c.k} vs ${c.other}`).toBe(false);
      if (!c.neighbour) continue;
      const n = line(c.iso, c.label, c.neighbour, c.cycle);
      expect(run(c, n, styleOf(n, c.style)) === golden(c.f), `${c.k} vs ${c.neighbour}`).toBe(false);
    }
    // item 4's neighbour is the line the reference's discarded first try opened: EZE45:18-46:15 alone, no 1Sa sections
    const c4 = caseOf('4-vayakhel-pkudei-haftarah-hachodesh-erev-rc-spiro'), n4 = line(c4.iso, c4.label, c4.neighbour);
    expect(tabParts(n4).map((t) => `${t.key}=${t.raw}`)).toEqual(['R1=EZE45:18-46:15']);
    // item 1 against the earlier captures of the same reading (b124 Landau and Hungarian, b125 Schubert): all four differ
    const sm = ['b124-4-shmot-aft-vaeira-landau.txt', 'b124-5-shmot-aft-vaeira-hungarian.txt', 'b125-3-shmot-aft-vaeira-schubert.txt', CASES[0].f].map(golden);
    expect(new Set(sm).size).toBe(4);
    // item 2 against the six earlier captures of the same reading: all seven differ
    const mm = ['b122-1-mattot-masei-aft-dvarim.txt', 'b123-7-mattot-masei-aft-dvarim-rosowsky.txt', 'b124-2-mattot-masei-aft-dvarim-binder.txt',
      'b124-3-mattot-masei-aft-dvarim-binder-mod1.txt', 'b125-1-mattot-masei-aft-dvarim-landau.txt', 'b125-2-mattot-masei-aft-dvarim-hungarian.txt',
      CASES[1].f].map(golden);
    expect(new Set(mm).size).toBe(7);
    // item 5 against the b123 captures of the same reading (Propis, J.Jacobson): all three differ
    const nz = ['b123-1-nitzavim-aft-vayeilech-propis.txt', 'b123-5-nitzavim-aft-vayeilech-jacobson.txt', CASES[4].f].map(golden);
    expect(new Set(nz).size).toBe(3);
    // the gate's own comparison goes red on a one-byte change
    const c6 = caseOf('6-chayei-sarah-haftarah-binder'), call = run(c6), g6 = golden(c6.f);
    const flipped = call.slice(0, 40000) + (call[40000] === 'A' ? 'B' : 'A') + call.slice(40001);
    expect(report(call, g6)).toBe('byte-identical');
    expect(report(flipped, g6)).not.toBe('byte-identical');
  });
}, 600000);
