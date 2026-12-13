// THE b124 GATE (reference batch 124, 2026-12-13: tt-handoff/shots/b124/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b124-*). The greedy verify plan (docs/verify-plan.md): five whole readings, each in the melody its
// *-style.png shows. TT6 6.0.422 under Wine, Diaspora, a fresh launch per capture, defaults (Accent blank), every tab
// ticked (*-top.png), toolbar Play from the first tab's w1 to the end. Each reading is opened from the picker row and line
// its *-picker.png shows (rowOptions, Details = our tabs), one speak call.
//   1  Vayeira 31-Oct-2026 "Shabbat" (Gen 18:1-22:24 in eight, Maftir 22:20-24), Ashkenazic - Kreinces   304,052 B  marks 0..7642
//   2  Mattot+Masei 11-Jul-2026 "Shabbat afternoon (D'varim)" (Deu 1:1-11 in three), Ashkenazic - Binder  26,084 B  marks 0..679
//   3  the same as 2, Ashkenazic - Binder/Mod 1                                                         26,051 B  marks 0..678
//   4  Sh'mot 10-Jan-2026 "Shabbat afternoon (Va'eira)" (Exo 6:2-13 in three), Ashkenazic - Landau      26,645 B  marks 0..685
//   5  the same as 4, Ashkenazic - Hungarian                                                            25,419 B  marks 0..648
// All five in the default range. The picks were made on 2026-12-13, a new day: the default range is now
// 23-Nov.-2025..2-Jan.-2028 (the picker shots), one day on from b123's. Each item pins that capture day, not the clock.
// Results: docs/OBSERVED.md "reference batch 124".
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
const CM = 'Ashkenazic - Common Melody', KREINCES = 'Ashkenazic - Kreinces', BINDER = 'Ashkenazic - Binder';
const BINDER_MOD1 = 'Ashkenazic - Binder/Mod 1', LANDAU = 'Ashkenazic - Landau', HUNGARIAN = 'Ashkenazic - Hungarian';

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
const VAYEIRA = { iso: '2026-10-31', label: 'Vayeira', text: 'Shabbat', cycle: 0 as Cycle, type: 'Torah' as const,
  tabs: [] as string[],
  shown: [['Torah readings (Vayeira)', 'Shabbat', 'Shabbat afternoon (Chayei Sarah)', 'Weekday'],
    ['Haftarah readings (Vayeira)', 'Haftarah: Most Ashkenazim', 'Haftarah: Sephardim and Frankfurt a.M.']],
  neighbour: 'Shabbat afternoon (Chayei Sarah)', day: DAY, offset: 0, range: DEFAULT_RANGE,
  around: ["Lech L'cha 24-Oct-2026", 'Vayeira 31-Oct-2026', 'Chayei Sarah 7-Nov-2026'], at: 1 };
const MATTOT = { iso: '2026-07-11', label: 'Mattot+Masei', text: "Shabbat afternoon (D'varim)", cycle: 0 as Cycle, type: 'Torah' as const,
  tabs: ['KOHEN=DEU1:1-1:3', 'LEVI=DEU1:4-1:7', 'SHLISHI=DEU1:8-1:11'],
  shown: [['Torah readings (Mattot+Masei)', 'Shabbat', "Shabbat afternoon (D'varim)", 'Weekday'],
    ['Haftarah readings (Mattot+Masei)', 'Haftarah: Most Ashkenazim', 'Haftarah: Sephardim']],
  neighbour: 'Weekday', day: DAY, offset: 0, range: DEFAULT_RANGE,
  around: ['Pinchas 4-Jul-2026', 'Mattot+Masei 11-Jul-2026', 'Rosh Chodesh Av 15-Jul-2026'], at: 1 };
// b124-4/5-picker.png: Sh'mot is the first row under the Sh'mot/Exodus heading, so only the rows below it show
const SHMOT = { iso: '2026-01-10', label: "Sh'mot", text: "Shabbat afternoon (Va'eira)", cycle: 0 as Cycle, type: 'Torah' as const,
  tabs: ['KOHEN=EXO6:2-6:5', 'LEVI=EXO6:6-6:9', 'SHLISHI=EXO6:10-6:13'],
  shown: [["Torah readings (Sh'mot)", 'Shabbat', "Shabbat afternoon (Va'eira)", 'Weekday'],
    ["Haftarah readings (Sh'mot)", 'Haftarah: Ashkenazim', 'Haftarah: Sephardim']],
  neighbour: 'Weekday', day: DAY, offset: 0, range: DEFAULT_RANGE,
  around: ["Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026", 'Rosh Chodesh Shevat 19-Jan-2026', 'Bo 24-Jan-2026'], at: 0 };
const CASES: Case[] = [
  { k: '1-vayeira-shabbat-kreinces', f: 'b124-1-vayeira-shabbat-kreinces.txt', style: KREINCES, bytes: 304052, last: 7642, ends: 152,
    sha: 'adc70066cc59b1154a9fe4935b0ecde024eb2840861b0b803074c762a882c9cb', ...VAYEIRA,
    tabs: ['KOHEN=GEN18:1-18:14', 'LEVI=GEN18:15-18:33', 'SHLISHI=GEN19:1-19:20', 'REVII=GEN19:21-21:4', 'CHAMISHI=GEN21:5-21:21',
      'SHISHI=GEN21:22-21:34', 'SHVII=GEN22:1-22:24', 'MAFTIR=GEN22:20-22:24'], other: CM },
  { k: '2-mattot-masei-aft-dvarim-binder', f: 'b124-2-mattot-masei-aft-dvarim-binder.txt', style: BINDER, bytes: 26084, last: 679, ends: 11,
    sha: '654c80c0d9399a5fa897dcb33d49176e5a47bd85a3dd312f24a264b6e8d557d3', ...MATTOT, other: BINDER_MOD1 },
  { k: '3-mattot-masei-aft-dvarim-binder-mod1', f: 'b124-3-mattot-masei-aft-dvarim-binder-mod1.txt', style: BINDER_MOD1, bytes: 26051, last: 678, ends: 11,
    sha: 'd5e60a787d2264c96db58fb552760d95f90d0d3ea39e41f6df0516fad060ccd3', ...MATTOT, other: BINDER },
  { k: '4-shmot-aft-vaeira-landau', f: 'b124-4-shmot-aft-vaeira-landau.txt', style: LANDAU, bytes: 26645, last: 685, ends: 12,
    sha: 'd686427c218e8082e53e52be6b8e814872c5ff393737babcf153ef3931d069fb', ...SHMOT, other: HUNGARIAN },
  { k: '5-shmot-aft-vaeira-hungarian', f: 'b124-5-shmot-aft-vaeira-hungarian.txt', style: HUNGARIAN, bytes: 25419, last: 648, ends: 12,
    sha: '826d6c482bbb08e3d914598d60805953606eb27ce2d500568596184fbe44c255', ...SHMOT, other: LANDAU },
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

describe('b124: five whole readings, each in its melody (the greedy verify plan)', () => {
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
  it('positive control: the five goldens are five different strings (2/3 and 4/5 are one reading in two melodies)', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('the range and rows each pick was made in, from its capture day 2026-12-13 (pinned, not the clock)', () => {
    for (const c of CASES) {
      const r = pickerRange(absFromIso(c.day), c.offset);
      expect(`${rangeLabel(r.from)}..${rangeLabel(r.to)}`, c.k).toBe(c.range);
      // the neighbours in the left column (b124-N-picker.png), in order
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
    // items 2 and 3 against the b122 and b123 captures of the same reading (Schubert, Rosowsky): all four differ
    const mm = ['b122-1-mattot-masei-aft-dvarim.txt', 'b123-7-mattot-masei-aft-dvarim-rosowsky.txt', CASES[1].f, CASES[2].f].map(golden);
    expect(new Set(mm).size).toBe(4);
    // the gate's own comparison goes red on a one-byte change
    const c4 = caseOf('4-shmot-aft-vaeira-landau'), call = run(c4), g4 = golden(c4.f);
    const flipped = call.slice(0, 20000) + (call[20000] === 'A' ? 'B' : 'A') + call.slice(20001);
    expect(report(call, g4)).toBe('byte-identical');
    expect(report(flipped, g4)).not.toBe('byte-identical');
  });
}, 600000);
