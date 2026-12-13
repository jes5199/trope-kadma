// THE b121 GATE (reference batch 121, 2026-12-12: tt-handoff/shots/b121/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b121-*). The greedy verify plan (docs/verify-plan.md): three whole readings, each in the melody its
// *-style.png shows. TT6 6.0.422 under Wine, Diaspora, a fresh launch per capture, defaults (Accent blank), every tab
// ticked (*-top.png), toolbar Play from Rishon w1 to the end. Each reading is opened from the picker row and line its
// *-picker.png shows (rowOptions, Details = our tabs), one speak call.
//   1  Vayeitzei 29-Nov-2025 "Shabbat Triennial year 1" (Gen 28:10-30:13 in seven, Maftir 30:9-13), the default range,
//      the cycle dropdown on "Triennial reading - year 1" (row selected first), Ashkenazic - Kreinces  119,505 B  marks 0..3044
//   2  Nitzavim 20-Sep-2025 "Shabbat afternoon (Vayeilech)" (Deu 31:1-13 in three), the range one "-year" click back
//      (30-Nov.-2024..9-Jan.-2027), Annual, Sephardic - Moses Gaster(Spanish-Portuguese)             35,938 B  marks 0..935
//   3  Va'etchanan 25-Jul-2026 "Shabbat" (Deu 3:23-7:11 in seven, Maftir 7:9-11), the default range, Annual,
//      Sephardic - Moroccan - (Idelsohn)                                                            282,800 B  marks 0..7102
// All three picks were made on 2026-12-12 (the picker shots' range); each item pins that capture day, not the clock.
// Results: docs/OBSERVED.md "reference batch 121".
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
const CM = 'Ashkenazic - Common Melody', KREINCES = 'Ashkenazic - Kreinces';
const GASTER = 'Sephardic - Moses Gaster(Spanish-Portuguese)', IDELSOHN = 'Sephardic - Moroccan - (Idelsohn)';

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
  iso: string; label: string; text: string; cycle: Cycle;
  /** every group the middle column shows: its heading, then its lines */ shown: string[][];
  neighbour: string; other: string;
  /** the local day of the pick, the range offset and the range it shows, the rows around it */
  day: string; offset: number; range: string; around: string[] };
const CASES: Case[] = [
  { k: '1-vayeitzei-tri1', f: 'b121-1-vayeitzei-tri1.txt', style: KREINCES, bytes: 119505, last: 3044, ends: 66,
    sha: 'f1b6e6cd97e38bb6cb745f769c78cdfd448a170e2c1aef42e74bd267fa9fe5f4',
    tabs: ['KOHEN=GEN28:10-28:12', 'LEVI=GEN28:13-28:17', 'SHLISHI=GEN28:18-28:22', 'REVII=GEN29:1-29:8', 'CHAMISHI=GEN29:9-29:17',
      'SHISHI=GEN29:18-29:33', 'SHVII=GEN29:34-30:13', 'MAFTIR=GEN30:9-30:13'],
    iso: '2025-11-29', label: 'Vayeitzei', text: 'Shabbat Triennial year 1', cycle: 1,
    shown: [['Torah readings (Vayeitzei)', 'Shabbat Triennial year 1', 'Shabbat afternoon (Vayishlach)', 'Weekday'],
      ['Haftarah readings (Vayeitzei)', 'Haftarah: Most Ashkenazim (HOS12:13-14:10)', 'Haftarah: Some Ashkenazim (HOS12:13-14:10;JOE2:26-27)',
        'Haftarah: Sephardim (HOS11:7-12:12)', 'Haftarah: Chabad (HOS11:7-12:14)']],
    neighbour: 'Weekday', other: CM,
    day: '2026-12-12', offset: 0, range: '22-Nov.-2025..1-Jan.-2028', around: ["Tol'dot 22-Nov-2025", 'Vayeitzei 29-Nov-2025', 'Vayishlach 6-Dec-2025'] },
  { k: '2-nitzavim-aft-vayeilech', f: 'b121-2-nitzavim-aft-vayeilech.txt', style: GASTER, bytes: 35938, last: 935, ends: 13,
    sha: 'f4bf5a075df908505e2f2962a04d4aaaf84d12ff86bd9f39470072d16a03e0c7',
    tabs: ['KOHEN=DEU31:1-31:3', 'LEVI=DEU31:4-31:6', 'SHLISHI=DEU31:7-31:13'],
    iso: '2025-09-20', label: 'Nitzavim', text: 'Shabbat afternoon (Vayeilech)', cycle: 0,
    shown: [['Torah readings (Nitzavim)', 'Shabbat', 'Shabbat afternoon (Vayeilech)', 'Weekday'], ['Haftarah readings (Nitzavim)', 'Haftarah']],
    neighbour: 'Weekday', other: 'Sephardic - Yerushalmi',
    day: '2026-12-12', offset: -1, range: '30-Nov.-2024..9-Jan.-2027',
    // b121-2-picker.png shows "Nitzavim+Vayeilech 13-Sep-2025" above it, the original's known calendar slip (m7,
    // tests/unit/m7-picker.test.ts; speak-b83 the same); ours Ki Tavo
    around: ['Ki Tavo 13-Sep-2025', 'Nitzavim 20-Sep-2025', 'Rosh Hashanah 23-Sep-2025/24-Sep-2025'] },
  { k: '3-vaetchanan-shabbat', f: 'b121-3-vaetchanan-shabbat.txt', style: IDELSOHN, bytes: 282800, last: 7102, ends: 121,
    sha: 'b24a02426f4707022607588292dfa3be84ffda4d73a2f3ea5870fa60031259ed',
    tabs: ['KOHEN=DEU3:23-4:4', 'LEVI=DEU4:5-4:40', 'SHLISHI=DEU4:41-4:49', 'REVII=DEU5:1-5:18', 'CHAMISHI=DEU5:19-6:3',
      'SHISHI=DEU6:4-6:25', 'SHVII=DEU7:1-7:11', 'MAFTIR=DEU7:9-7:11'],
    iso: '2026-07-25', label: "Va'etchanan", text: 'Shabbat', cycle: 0,
    shown: [["Torah readings (Va'etchanan)", 'Shabbat', 'Shabbat afternoon (Eikev)', 'Weekday'], ["Haftarah readings (Va'etchanan)", 'Haftarah']],
    neighbour: 'Shabbat afternoon (Eikev)', other: 'Sephardic - Moroccan - Casablanca',
    day: '2026-12-12', offset: 0, range: '22-Nov.-2025..1-Jan.-2028', around: ["Tisha B'Av 23-Jul-2026", "Va'etchanan 25-Jul-2026", 'Eikev 1-Aug-2026'] },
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

describe('b121: three whole readings, each in its melody (the greedy verify plan)', () => {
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
      expect(typeLabel(styleType(o.type)), c.k).toBe('Torah');
      expect(stylesOfType(styles, styleType(o.type)).map((s) => s.name.trim()), c.k).toContain(c.style);
      expect(auxType(o), c.k).toBeNull();
    });
    it(`BYTE GATE: ${c.k}`, () => {
      const o = run(c), g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
  }
  it('positive control: the three goldens are three different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('the range and rows each pick was made in, from its capture day and range offset (pinned, not the clock)', () => {
    for (const c of CASES) {
      const r = pickerRange(absFromIso(c.day), c.offset);
      expect(`${rangeLabel(r.from)}..${rangeLabel(r.to)}`, c.k).toBe(c.range);
      // the neighbours in the left column (b121-N-picker.png), in order
      const rs = pickerRows(r.from, r.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`), i = rs.indexOf(c.around[1]);
      expect(i, c.k).toBeGreaterThan(0);
      expect(rs.slice(i - 1, i + 2), c.k).toEqual(c.around);
    }
    // red: item 2's row is not in the default range (it needs the one "-year" click)
    const c2 = caseOf('2-nitzavim-aft-vayeilech'), d = pickerRange(absFromIso(c2.day), 0);
    expect(pickerRows(d.from, d.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`)).not.toContain(c2.around[1]);
  });
  it('the cycle dropdown: item 1\'s line exists only with "Triennial reading - year 1"; Annual and the other years do not offer it', () => {
    const c = caseOf('1-vayeitzei-tri1');
    for (const cy of [0, 2, 3] as const) expect(rowOf(c.iso, c.label, cy).groups[0].items.map((i) => i.label), `cycle ${cy}`).not.toContain(c.text);
  });
  it('red: a golden against a neighbour melody or a neighbour line is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), s = styleOf(o, c.other);
      expect(s.name.trim(), c.k).toBe(c.other);
      expect(run(c, o, s) === golden(c.f), `${c.k} vs ${c.other}`).toBe(false);
      const n = line(c.iso, c.label, c.neighbour, c.cycle);
      expect(run(c, n, styleOf(n, c.style)) === golden(c.f), `${c.k} vs ${c.neighbour}`).toBe(false);
    }
    // item 1 against triennial year 2 / year 3 and the Annual Shabbat (the same row, the other cycles)
    const c1 = caseOf('1-vayeitzei-tri1');
    for (const [cy, t] of [[2, 'Shabbat Triennial year 2'], [3, 'Shabbat Triennial year 3'], [0, 'Shabbat']] as const) {
      const n = line(c1.iso, c1.label, t, cy);
      expect(run(c1, n, styleOf(n, KREINCES)) === golden(c1.f), t).toBe(false);
    }
    // item 2 against the whole Nitzavim "Shabbat" line
    const c2 = caseOf('2-nitzavim-aft-vayeilech'), n2 = line(c2.iso, c2.label, 'Shabbat');
    expect(run(c2, n2, styleOf(n2, GASTER)) === golden(c2.f)).toBe(false);
    // the gate's own comparison goes red on a one-byte change
    const c3 = caseOf('3-vaetchanan-shabbat'), call = run(c3), g3 = golden(c3.f);
    const flipped = call.slice(0, 30000) + (call[30000] === 'A' ? 'B' : 'A') + call.slice(30001);
    expect(report(call, g3)).toBe('byte-identical');
    expect(report(flipped, g3)).not.toBe('byte-identical');
  });
}, 600000);
