// THE b120 GATE (reference batch 120, 2026-12-12: tt-handoff/shots/b120/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b120-*). The greedy verify plan (docs/verify-plan.md): two whole readings, each in the melody its
// *-style.png shows. TT6 6.0.422 under Wine, Diaspora, the default range (22-Nov-2025..1-Jan-2028), a fresh launch per
// capture, defaults (Accent blank), every tab ticked (*-top.png), toolbar Play from Rishon w1 to the end, one speak call.
// Each reading is opened from the picker row and line its *-picker.png shows (item 1: the row, then the cycle dropdown on
// "Triennial reading - year 2"); Details = our tabs.
//   1  Vayeira 31-Oct-2026 "Shabbat Triennial year 2" (Gen 19:1-20:18 in seven, Maftir 20:15-18), Binder Mod 2
//                                                                                         131,927 B  marks 0..3368
//      Planned at 0..3366: the two extra marks are Gen 20:17 W:/)AM:HOTF73Y/W's shewa (Sh'vi'i and the Maftir), the
//      second golden of R-SHEWA-PATACH-HE-HOLAM (syllabify.ts, E41) after b118 2 (Rosowsky).
//   2  Ki Tavo 29-Aug-2026 "Shabbat" (Deu 26:1-29:8 in seven, Maftir 29:6-8), Sephardic - Yerushalmi
//                                                                                         340,312 B  marks 0..8891
// Both picks were made on 2026-12-12 (the picker shots' range); each item pins that capture day, not the clock.
// Results: docs/OBSERVED.md "reference batch 120".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType, stylesOfType, typeLabel } from '../../src/core/melody/styles';
import { auxType } from '../../src/core/melody/auxMelody';
import { SHEWA_PATACH_HE_HOLAM } from '../../src/core/syllables/syllabify';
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
const BMOD2 = 'Ashkenazic - Binder Mod 2', YERUSHALMI = 'Sephardic - Yerushalmi', CM = 'Ashkenazic - Common Melody';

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
  iso: string; label: string; text: string; cycle: Cycle; group: string; shown: string[]; haftarah: string[];
  neighbour: string; other: string; day: string; range: string; around: string[] };
const CASES: Case[] = [
  { k: '1-vayeira-tri2-bindermod2', f: 'b120-1-vayeira-tri2-bindermod2.txt', style: BMOD2, bytes: 131927, last: 3368, ends: 60,
    sha: '4570cdd5db23f0328ceab34401bb4ad659ac6b66ee249a2d2c7fa5e3fd8dfdcf',
    tabs: ['KOHEN=GEN19:1-19:11', 'LEVI=GEN19:12-19:20', 'SHLISHI=GEN19:21-19:29', 'REVII=GEN19:30-19:38', 'CHAMISHI=GEN20:1-20:8',
      'SHISHI=GEN20:9-20:14', 'SHVII=GEN20:15-20:18', 'MAFTIR=GEN20:15-20:18'],
    iso: '2026-10-31', label: 'Vayeira', text: 'Shabbat Triennial year 2', cycle: 2, group: 'Torah readings (Vayeira)',
    shown: ['Shabbat Triennial year 2', 'Shabbat afternoon (Chayei Sarah)', 'Weekday'],
    haftarah: ['Haftarah: Most Ashkenazim', 'Haftarah: Sephardim and Frankfurt a.M.'], neighbour: 'Weekday', other: CM,
    day: '2026-12-12', range: '22-Nov.-2025..1-Jan.-2028', around: ["Lech L'cha 24-Oct-2026", 'Vayeira 31-Oct-2026', 'Chayei Sarah 7-Nov-2026'] },
  { k: '2-kitavo-shabbat', f: 'b120-2-kitavo-shabbat.txt', style: YERUSHALMI, bytes: 340312, last: 8891, ends: 125,
    sha: 'c4c9da4869a9ce12f75f1e62723bad95caa085b2d5511de806407298fa6a0ce8',
    tabs: ['KOHEN=DEU26:1-26:11', 'LEVI=DEU26:12-26:15', 'SHLISHI=DEU26:16-26:19', 'REVII=DEU27:1-27:10', 'CHAMISHI=DEU27:11-28:6',
      'SHISHI=DEU28:7-28:69', 'SHVII=DEU29:1-29:8', 'MAFTIR=DEU29:6-29:8'],
    iso: '2026-08-29', label: 'Ki Tavo', text: 'Shabbat', cycle: 0, group: 'Torah readings (Ki Tavo)',
    shown: ['Shabbat', 'Shabbat afternoon (Nitzavim)', 'Weekday'], haftarah: ['Haftarah'], neighbour: 'Weekday', other: CM,
    day: '2026-12-12', range: '22-Nov.-2025..1-Jan.-2028', around: ['Ki Teitzei 22-Aug-2026', 'Ki Tavo 29-Aug-2026', 'Nitzavim+Vayeilech 5-Sep-2026'] },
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


describe('b120: two whole readings, each in its melody (the greedy verify plan)', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k} opens the tabs its Details show, from a row listing the lines its picker shot shows`, () => {
      const gs = rowOf(c.iso, c.label, c.cycle).groups;
      expect(gs[0].title).toBe(c.group);
      expect(gs[0].items.map((i) => i.label)).toEqual(c.shown);
      expect(gs[1].items.map((i) => i.label)).toEqual(c.haftarah);
      const o = optOf(c);
      expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).toEqual(c.tabs);
      expect(styleOf(o, c.style).name.trim()).toBe(c.style);
      expect(typeLabel(styleType(o.type))).toBe('Torah');
      expect(stylesOfType(styles, styleType(o.type)).map((s) => s.name.trim())).toContain(c.style);
      expect(auxType(o)).toBeNull();
    });
    it(`BYTE GATE: ${c.k}`, () => {
      const o = run(c), g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
  }
  it('the range and rows each pick was made in, from its capture day (pinned, not the clock)', () => {
    for (const c of CASES) {
      const r0 = pickerRange(absFromIso(c.day), 0);
      expect(`${rangeLabel(r0.from)}..${rangeLabel(r0.to)}`, c.k).toBe(c.range);
      const rs = pickerRows(r0.from, r0.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`), i = rs.indexOf(c.around[1]);
      expect(i, c.k).toBeGreaterThan(0);
      expect(rs.slice(i - 1, i + 2), c.k).toEqual(c.around);
    }
  });
  it('the cycle dropdown: item 1\'s line exists only with "Triennial reading - year 2"', () => {
    const c = caseOf('1-vayeira-tri2-bindermod2');
    for (const cy of [0, 1, 3] as const) expect(rowOf(c.iso, c.label, cy).groups[0].items.map((i) => i.label), `cycle ${cy}`).not.toContain(c.text);
  });
  it('R-SHEWA-PATACH-HE-HOLAM: item 1 sings Gen 20:17 W:/)AM:HOTF73Y/W `JH AH | M AX | H O` twice, as golden; off, it is one mark short twice', () => {
    const c = caseOf('1-vayeira-tri2-bindermod2'), g = golden(c.f);
    // `JH AH | M AX | H O`: the patach's mark, then the vocal shewa's own mark
    const at = [...g.matchAll(/\[:index mark (\d+)\]\[JH<10,>AH<\d+,\d+> \]\[:index mark \d+\]\[M <0,\d+>AX<\d+,\d+> \]\[:index mark \d+\]\[H <0,\d+>O </g)].map((m) => Number(m[1]));
    expect(at).toEqual([3128, 3315]);
    SHEWA_PATACH_HE_HOLAM.on = false;
    let off: string;
    try { off = run(c); } finally { SHEWA_PATACH_HE_HOLAM.on = true; }
    expect(firstDiff(off, g)?.mark).toBe(at[0]);
    expect(splitMarks(g).marks.length - splitMarks(off).marks.length).toBe(2);
    expect(report(run(c), g)).toBe('byte-identical');
  });
  it('red: each golden against a neighbour melody and a neighbour line, and a one-byte change, is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), s = styleOf(o, c.other);
      expect(s.name.trim(), c.k).toBe(c.other);
      expect(run(c, o, s) === golden(c.f), `${c.k} vs ${c.other}`).toBe(false);
      const n = line(c.iso, c.label, c.neighbour, c.cycle);
      expect(run(c, n, styleOf(n, c.style)) === golden(c.f), `${c.k} vs ${c.neighbour}`).toBe(false);
    }
    const c1 = caseOf('1-vayeira-tri2-bindermod2'), call = run(c1), g1 = golden(c1.f);
    const flipped = call.slice(0, 30000) + (call[30000] === 'A' ? 'B' : 'A') + call.slice(30001);
    expect(report(call, g1)).toBe('byte-identical');
    expect(report(flipped, g1)).not.toBe('byte-identical');
  });
}, 900000);
