// THE b123 GATE (reference batch 123, 2026-12-12: tt-handoff/shots/b123/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b123-*). The greedy verify plan (docs/verify-plan.md): seven whole readings, each in the melody its
// *-style.png shows. TT6 6.0.422 under Wine, Diaspora, a fresh launch per capture, defaults (Accent blank), every tab
// ticked (*-top.png), toolbar Play from the first tab's w1 to the end. Each reading is opened from the picker row and line
// its *-picker.png shows (rowOptions, Details = our tabs), one speak call.
//   1  Nitzavim 20-Sep-2025 "Shabbat afternoon (Vayeilech)" (Deu 31:1-13 in three), the range one "-year" click back
//      (30-Nov.-2024..9-Jan.-2027), Ashkenazic - Propis                                             35,703 B  marks 0..928
//   2  B'har 22-May-2027 "Haftarah: Chabad" (Jer 32:6-22), the default range, Ashkenazic - Eliot Vogel  43,009 B  marks 0..1117
//   3  the same as 2, Ashkenazic - Chabad                                                            41,255 B  marks 0..1065
//   4  Nasso 30-May-2026 "Haftarah" (Jud 13:2-25), the default range, Ashkenazic - N.Schwartz          53,530 B  marks 0..1369
//   5  the same as 1, Ashkenazic - J.Jacobson                                                        36,204 B  marks 0..942
//   6  the same as 2, Ashkenazic - Propis                                                            43,393 B  marks 0..1128
//   7  Mattot+Masei 11-Jul-2026 "Shabbat afternoon (D'varim)" (Deu 1:1-11 in three), the default range,
//      Ashkenazic - Rosowsky                                                                         26,117 B  marks 0..680
// Nasso 2026's Torah group lists two Weekday lines (Num 4:21-4:33, Num 4:21-4:37): pinned.
// All seven picks were made on 2026-12-12 (the picker shots' range); each item pins that capture day, not the clock.
// Results: docs/OBSERVED.md "reference batch 123".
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
const CM = 'Ashkenazic - Common Melody', SCHUBERT = 'Ashkenazic - Schubert', PROPIS = 'Ashkenazic - Propis';
const VOGEL = 'Ashkenazic - Eliot Vogel', CHABAD = 'Ashkenazic - Chabad', SCHWARTZ = 'Ashkenazic - N.Schwartz';
const JACOBSON = 'Ashkenazic - J.Jacobson', ROSOWSKY = 'Ashkenazic - Rosowsky';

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
  /** every group the middle column shows: its heading, then its lines (in full; the shot may cut a long line short) */
  shown: string[][];
  neighbour: string; other: string;
  /** the local day of the pick, the range offset and the range it shows, the rows around it */
  day: string; offset: number; range: string; around: string[] };
const DEFAULT_RANGE = '22-Nov.-2025..1-Jan.-2028', MINUS_YEAR = '30-Nov.-2024..9-Jan.-2027';
const NITZAVIM = { iso: '2025-09-20', label: 'Nitzavim', text: 'Shabbat afternoon (Vayeilech)', cycle: 0 as Cycle, type: 'Torah' as const,
  tabs: ['KOHEN=DEU31:1-31:3', 'LEVI=DEU31:4-31:6', 'SHLISHI=DEU31:7-31:13'],
  shown: [['Torah readings (Nitzavim)', 'Shabbat', 'Shabbat afternoon (Vayeilech)', 'Weekday'], ['Haftarah readings (Nitzavim)', 'Haftarah']],
  neighbour: 'Weekday', day: '2026-12-12', offset: -1, range: MINUS_YEAR,
  // b123-1/5-picker.png show "Nitzavim+Vayeilech 13-Sep-2025" above it, the original's known calendar slip (m7,
  // tests/unit/m7-picker.test.ts; speak-b83 and speak-b121 the same); ours Ki Tavo
  around: ['Ki Tavo 13-Sep-2025', 'Nitzavim 20-Sep-2025', 'Rosh Hashanah 23-Sep-2025/24-Sep-2025'] };
const BHAR = { iso: '2027-05-22', label: "B'har", text: 'Haftarah: Chabad', cycle: 0 as Cycle, type: 'Haftarah' as const,
  tabs: ['R1=JER32:6-32:22'],
  shown: [["Torah readings (B'har)", 'Shabbat', "Shabbat afternoon (B'chukotai)", 'Weekday'],
    ["Haftarah readings (B'har)", 'Haftarah: Most Ashkenazim and Sephardim', 'Haftarah: Chabad']],
  neighbour: 'Haftarah: Most Ashkenazim and Sephardim', day: '2026-12-12', offset: 0, range: DEFAULT_RANGE,
  around: ['Emor 15-May-2027', "B'har 22-May-2027", "B'chukotai 29-May-2027"] };
const CASES: Case[] = [
  { k: '1-nitzavim-aft-vayeilech-propis', f: 'b123-1-nitzavim-aft-vayeilech-propis.txt', style: PROPIS, bytes: 35703, last: 928, ends: 13,
    sha: '8f4e1e80731d1476d61243d5682c117433f5199ec0dac7ecc22ddc748ae2b15b', ...NITZAVIM, other: JACOBSON },
  { k: '2-bhar-haft-chabad-vogel', f: 'b123-2-bhar-haft-chabad-vogel.txt', style: VOGEL, bytes: 43009, last: 1117, ends: 17,
    sha: '26d14c924d029928513564693bf5fc3374b918bef506c24e30b624c49c38b916', ...BHAR, other: CHABAD },
  { k: '3-bhar-haft-chabad-chabad', f: 'b123-3-bhar-haft-chabad-chabad.txt', style: CHABAD, bytes: 41255, last: 1065, ends: 17,
    sha: '972e62a5a0330b18267995cc5c6792e978cb18454283dfa015884d87783926a3', ...BHAR, other: PROPIS },
  { k: '4-nasso-haft-schwartz', f: 'b123-4-nasso-haft-schwartz.txt', style: SCHWARTZ, bytes: 53530, last: 1369, ends: 24,
    sha: '958ccf3c9639fca81ccde44005c2abacbc9140d2c7c29542b93f141277b4b4dc',
    tabs: ['R1=JUD13:2-13:25'],
    iso: '2026-05-30', label: 'Nasso', text: 'Haftarah', cycle: 0, type: 'Haftarah',
    shown: [['Torah readings (Nasso)', 'Shabbat', "Shabbat afternoon (B'ha'alotcha)", 'Weekday (Num 4:21-4:33)', 'Weekday (Num 4:21-4:37)'],
      ['Haftarah readings (Nasso)', 'Haftarah']],
    neighbour: '', other: CM,
    day: '2026-12-12', offset: 0, range: DEFAULT_RANGE, around: ['Shavuot 22-May-2026/23-May-2026', 'Nasso 30-May-2026', "B'ha'alotcha 6-Jun-2026"] },
  { k: '5-nitzavim-aft-vayeilech-jacobson', f: 'b123-5-nitzavim-aft-vayeilech-jacobson.txt', style: JACOBSON, bytes: 36204, last: 942, ends: 13,
    sha: '76fbf7c169461fd4327c82a337726b7ac06fe0b5e1cb9e703c515e780ea302d1', ...NITZAVIM, other: PROPIS },
  { k: '6-bhar-haft-chabad-propis', f: 'b123-6-bhar-haft-chabad-propis.txt', style: PROPIS, bytes: 43393, last: 1128, ends: 17,
    sha: '7e0434e4d8e2e5f712681b89575005b5178914626ce489eea916cfd02a17b236', ...BHAR, other: VOGEL },
  { k: '7-mattot-masei-aft-dvarim-rosowsky', f: 'b123-7-mattot-masei-aft-dvarim-rosowsky.txt', style: ROSOWSKY, bytes: 26117, last: 680, ends: 11,
    sha: '375a8a8aeadbb39c21e3fef320a938ca13c0b35585bec067171556264ca0a9e1',
    tabs: ['KOHEN=DEU1:1-1:3', 'LEVI=DEU1:4-1:7', 'SHLISHI=DEU1:8-1:11'],
    iso: '2026-07-11', label: 'Mattot+Masei', text: "Shabbat afternoon (D'varim)", cycle: 0, type: 'Torah',
    shown: [['Torah readings (Mattot+Masei)', 'Shabbat', "Shabbat afternoon (D'varim)", 'Weekday'],
      ['Haftarah readings (Mattot+Masei)', 'Haftarah: Most Ashkenazim', 'Haftarah: Sephardim']],
    neighbour: 'Weekday', other: SCHUBERT,
    day: '2026-12-12', offset: 0, range: DEFAULT_RANGE, around: ['Pinchas 4-Jul-2026', 'Mattot+Masei 11-Jul-2026', 'Rosh Chodesh Av 15-Jul-2026'] },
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

describe('b123: seven whole readings, each in its melody (the greedy verify plan)', () => {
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
  it('positive control: the seven goldens are seven different strings (1/5 and 2/3/6 are one reading in several melodies)', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('the range and rows each pick was made in, from its capture day and range offset (pinned, not the clock)', () => {
    for (const c of CASES) {
      const r = pickerRange(absFromIso(c.day), c.offset);
      expect(`${rangeLabel(r.from)}..${rangeLabel(r.to)}`, c.k).toBe(c.range);
      // the neighbours in the left column (b123-N-picker.png), in order
      const rs = pickerRows(r.from, r.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`), i = rs.indexOf(c.around[1]);
      expect(i, c.k).toBeGreaterThan(0);
      expect(rs.slice(i - 1, i + 2), c.k).toEqual(c.around);
    }
    // red: items 1 and 5's row is not in the default range (it needs the one "-year" click)
    const c1 = caseOf('1-nitzavim-aft-vayeilech-propis'), d = pickerRange(absFromIso(c1.day), 0);
    expect(pickerRows(d.from, d.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`)).not.toContain(c1.around[1]);
  });
  it('Nasso 2026: two Weekday lines (Num 4:21-4:33, Num 4:21-4:37) after the afternoon line, and one Haftarah line', () => {
    const c = caseOf('4-nasso-haft-schwartz'), [torah, haf] = rowOf(c.iso, c.label).groups;
    const t = torah.items.map((i) => i.label);
    expect(t.filter((l) => l.startsWith('Weekday')).length).toBe(2);
    // red: a single plain Weekday line is not ours
    expect(t).not.toContain('Weekday');
    expect(haf.items.map((i) => i.label)).toEqual(['Haftarah']);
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
    // item 4 against Nasso's other Haftarah-type reading: none; against Jud 13 in Common Melody done above. Item 7 against
    // the b122 capture of the same reading (Schubert): the two goldens differ
    expect(golden('b122-1-mattot-masei-aft-dvarim.txt') === golden(caseOf('7-mattot-masei-aft-dvarim-rosowsky').f)).toBe(false);
    // the gate's own comparison goes red on a one-byte change
    const c4 = caseOf('4-nasso-haft-schwartz'), call = run(c4), g4 = golden(c4.f);
    const flipped = call.slice(0, 30000) + (call[30000] === 'A' ? 'B' : 'A') + call.slice(30001);
    expect(report(call, g4)).toBe('byte-identical');
    expect(report(flipped, g4)).not.toBe('byte-identical');
  });
}, 600000);
