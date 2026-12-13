// THE b125 GATE (reference batch 125, 2026-12-13: tt-handoff/shots/b125/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b125-*). The greedy verify plan (docs/verify-plan.md): four whole readings, each in the melody its
// *-style.png shows. TT6 6.0.422 under Wine, Diaspora, a fresh launch per capture, defaults (Accent blank), every tab
// ticked (*-top.png), toolbar Play from the first tab's w1 to the end. Each reading is opened from the picker row and line
// its *-picker.png shows (rowOptions, Details = our tabs), one speak call.
//   1  Mattot+Masei 11-Jul-2026 "Shabbat afternoon (D'varim)" (Deu 1:1-11 in three), Ashkenazic - Landau      26,709 B  marks 0..698
//   2  the same as 1, Ashkenazic - Hungarian                                                                 25,679 B  marks 0..667
//   3  Sh'mot 10-Jan-2026 "Shabbat afternoon (Va'eira)" (Exo 6:2-13 in three), Ashkenazic - Schubert         26,742 B  marks 0..688
//   4  R'eh 8-Aug-2026 "Shabbat" (Deu 11:26-16:17 in eight, Maftir 16:13-17), Ashkenazic - Rosowsky          330,279 B marks 0..8458
// All four in the default range of the capture day 2026-12-13, 23-Nov.-2025..2-Jan.-2028 (the picker shots), the same day
// as b124. Each item pins that capture day, not the clock.
// Results: docs/OBSERVED.md "reference batch 125".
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
const CM = 'Ashkenazic - Common Melody', SCHUBERT = 'Ashkenazic - Schubert', ROSOWSKY = 'Ashkenazic - Rosowsky';
const LANDAU = 'Ashkenazic - Landau', HUNGARIAN = 'Ashkenazic - Hungarian';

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
  /** every group the middle column shows: its heading, then its lines */
  shown: string[][];
  neighbour: string; other: string;
  /** the local day of the pick, the range offset and the range it shows, the rows around it (the pick at `at`) */
  day: string; offset: number; range: string; around: string[]; at: number };
const DEFAULT_RANGE = '23-Nov.-2025..2-Jan.-2028', DAY = '2026-12-13';
// b125-4-picker.png: R'eh, with Eikev above it and Rosh Chodesh Elul and Shoftim below
const REEH = { iso: '2026-08-08', label: "R'eh", text: 'Shabbat', cycle: 0 as Cycle, type: 'Torah' as const,
  tabs: ['KOHEN=DEU11:26-12:10', 'LEVI=DEU12:11-12:28', 'SHLISHI=DEU12:29-13:19', 'REVII=DEU14:1-14:21', 'CHAMISHI=DEU14:22-14:29',
    'SHISHI=DEU15:1-15:18', 'SHVII=DEU15:19-16:17', 'MAFTIR=DEU16:13-16:17'],
  shown: [["Torah readings (R'eh)", 'Shabbat', 'Shabbat afternoon (Shoftim)', 'Weekday'], ["Haftarah readings (R'eh)", 'Haftarah']],
  neighbour: 'Shabbat afternoon (Shoftim)', day: DAY, offset: 0, range: DEFAULT_RANGE,
  around: ['Eikev 1-Aug-2026', "R'eh 8-Aug-2026", 'Rosh Chodesh Elul 13-Aug-2026/14-Aug-2026', 'Shoftim 15-Aug-2026'], at: 1 };
const MATTOT = { iso: '2026-07-11', label: 'Mattot+Masei', text: "Shabbat afternoon (D'varim)", cycle: 0 as Cycle, type: 'Torah' as const,
  tabs: ['KOHEN=DEU1:1-1:3', 'LEVI=DEU1:4-1:7', 'SHLISHI=DEU1:8-1:11'],
  shown: [['Torah readings (Mattot+Masei)', 'Shabbat', "Shabbat afternoon (D'varim)", 'Weekday'],
    ['Haftarah readings (Mattot+Masei)', 'Haftarah: Most Ashkenazim', 'Haftarah: Sephardim']],
  neighbour: 'Weekday', day: DAY, offset: 0, range: DEFAULT_RANGE,
  around: ['Pinchas 4-Jul-2026', 'Mattot+Masei 11-Jul-2026', 'Rosh Chodesh Av 15-Jul-2026'], at: 1 };
// b125-3-picker.png (as b124-4/5): Sh'mot is the first row under the Sh'mot/Exodus heading, so only the rows below it show
const SHMOT = { iso: '2026-01-10', label: "Sh'mot", text: "Shabbat afternoon (Va'eira)", cycle: 0 as Cycle, type: 'Torah' as const,
  tabs: ['KOHEN=EXO6:2-6:5', 'LEVI=EXO6:6-6:9', 'SHLISHI=EXO6:10-6:13'],
  shown: [["Torah readings (Sh'mot)", 'Shabbat', "Shabbat afternoon (Va'eira)", 'Weekday'],
    ["Haftarah readings (Sh'mot)", 'Haftarah: Ashkenazim', 'Haftarah: Sephardim']],
  neighbour: 'Weekday', day: DAY, offset: 0, range: DEFAULT_RANGE,
  around: ["Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026", 'Rosh Chodesh Shevat 19-Jan-2026', 'Bo 24-Jan-2026'], at: 0 };
const CASES: Case[] = [
  { k: '1-mattot-masei-aft-dvarim-landau', f: 'b125-1-mattot-masei-aft-dvarim-landau.txt', style: LANDAU, bytes: 26709, last: 698, ends: 11,
    sha: '89b11777c4c12b1d5e45348b1aab9e122d56d1415621d776d1c0a3313eefed60', ...MATTOT, other: HUNGARIAN },
  { k: '2-mattot-masei-aft-dvarim-hungarian', f: 'b125-2-mattot-masei-aft-dvarim-hungarian.txt', style: HUNGARIAN, bytes: 25679, last: 667, ends: 11,
    sha: '7fb197df5de732e3413fde9dc05b44620bf3f621aa05e5eddeb222c1403362cf', ...MATTOT, other: LANDAU },
  { k: '3-shmot-aft-vaeira-schubert', f: 'b125-3-shmot-aft-vaeira-schubert.txt', style: SCHUBERT, bytes: 26742, last: 688, ends: 12,
    sha: '8c2cfbcb93bf5444c1ecfdb1b42a3d5f6078e6d9f1ec8beb39a86ec608a689b8', ...SHMOT, other: LANDAU },
  { k: '4-reeh-shabbat-rosowsky', f: 'b125-4-reeh-shabbat-rosowsky.txt', style: ROSOWSKY, bytes: 330279, last: 8458, ends: 131,
    sha: '32760d9cf6d0ad7379693cdfe962232a6b6d9aa4708167b5ee4a76e979af4b1b', ...REEH, other: CM },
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

describe('b125: four whole readings, each in its melody (the greedy verify plan)', () => {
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
  it('positive control: the four goldens are four different strings (1/2 are one reading in two melodies)', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('the range and rows each pick was made in, from its capture day 2026-12-13 (pinned, not the clock)', () => {
    for (const c of CASES) {
      const r = pickerRange(absFromIso(c.day), c.offset);
      expect(`${rangeLabel(r.from)}..${rangeLabel(r.to)}`, c.k).toBe(c.range);
      // the neighbours in the left column (b125-N-picker.png), in order
      const rs = pickerRows(r.from, r.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`), i = rs.indexOf(c.around[c.at]);
      expect(i, c.k).toBeGreaterThanOrEqual(c.at);
      expect(rs.slice(i - c.at, i - c.at + c.around.length), c.k).toEqual(c.around);
    }
    // red: the capture day matters; b123's day (2026-12-12) shows a range one day earlier, not this capture's
    const prev = pickerRange(absFromIso('2026-12-12'), 0);
    expect(`${rangeLabel(prev.from)}..${rangeLabel(prev.to)}`).not.toBe(DEFAULT_RANGE);
  });
  it('red: a golden against a neighbour melody or a neighbour line is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), s = styleOf(o, c.other);
      expect(s.name.trim(), c.k).toBe(c.other);
      expect(run(c, o, s) === golden(c.f), `${c.k} vs ${c.other}`).toBe(false);
      const n = line(c.iso, c.label, c.neighbour, c.cycle);
      expect(run(c, n, styleOf(n, c.style)) === golden(c.f), `${c.k} vs ${c.neighbour}`).toBe(false);
    }
    // items 1 and 2 against the four earlier captures of the same reading (Schubert, Rosowsky, Binder, Binder/Mod 1): all six differ
    const mm = ['b122-1-mattot-masei-aft-dvarim.txt', 'b123-7-mattot-masei-aft-dvarim-rosowsky.txt', 'b124-2-mattot-masei-aft-dvarim-binder.txt',
      'b124-3-mattot-masei-aft-dvarim-binder-mod1.txt', CASES[0].f, CASES[1].f].map(golden);
    expect(new Set(mm).size).toBe(6);
    // item 3 against the b124 captures of the same reading (Landau, Hungarian): all three differ
    const sm = ['b124-4-shmot-aft-vaeira-landau.txt', 'b124-5-shmot-aft-vaeira-hungarian.txt', CASES[2].f].map(golden);
    expect(new Set(sm).size).toBe(3);
    // the gate's own comparison goes red on a one-byte change
    const c4 = caseOf('3-shmot-aft-vaeira-schubert'), call = run(c4), g4 = golden(c4.f);
    const flipped = call.slice(0, 20000) + (call[20000] === 'A' ? 'B' : 'A') + call.slice(20001);
    expect(report(call, g4)).toBe('byte-identical');
    expect(report(flipped, g4)).not.toBe('byte-identical');
  });
}, 600000);
