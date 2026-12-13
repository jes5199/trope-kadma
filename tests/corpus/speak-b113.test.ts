// THE b113 GATE (reference batch 113, 2026-12-12: tt-handoff/shots/b113/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b113-*). The greedy verify plan (docs/verify-plan.md): three whole readings, each in the melody its
// *-style.png shows. TT6 6.0.422 under Wine, Diaspora, a fresh launch per capture, defaults (Accent blank), every tab
// ticked (*-top.png), toolbar Play from the first tab's w1 to the end, one speak call. Each reading is opened from the
// picker row and line its *-picker.png shows (rowOptions, Details = our tabs).
//   1  Rosh Hashanah 21-Sep-2028/22-Sep-2028 "Rosh Hashanah Day 1-Holiday Melody" (range +1 year: 12-Dec.-2026..
//      20-Jan.-2029), Binder Hi Holiday (Mod); the line opens as High Holiday Torah (the b89 menu)   84,668 B  marks 0..2204
//   2  Yom Kippur 21-Sep-2026 "Haftarah: Minchah (Jonah)" (Jon 1:1-4:11 + Mic 7:18-20), Binder      118,479 B  marks 0..3072
//   3  Sh'mini 11-Apr-2026 "Haftarah: Most Ashkenazim" (2 Sam 6:1-7:17), Rosowsky                   101,275 B  marks 0..2614
// All three picks were made on 2026-12-12 (the picker shots' ranges); each item pins that capture day, not the clock.
// Results: docs/OBSERVED.md "reference batch 113".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType, stylesOfType, typeLabel } from '../../src/core/melody/styles';
import { auxType } from '../../src/core/melody/auxMelody';
import { absFromIso } from '../../src/core/calendar/hebrew';
import { pickerRows, pickerRange, rangeLabel, rowOptions, openTarget } from '../../src/core/calendar/picker';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { DEFAULT_PREFS, resolveSelection } from '../../src/ui/store';
import { playSpan, readerChant } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const BINDER = 'Ashkenazic - Binder', ROSOWSKY = 'Ashkenazic - Rosowsky', CM = 'Ashkenazic - Common Melody';
const BINDER_MOD = 'Ashkenazic - Binder Hi Holiday (Mod)', JACOBSON = 'Ashkenazic - Jacobson High Holiday';
/** The HiHoliday melody dropdown, in the order the list shows it (b89 README). */
const HH_MENU = [BINDER_MOD, JACOBSON, 'Ashkenazic - Binder High Holiday', 'Ashkenazic - Chabad High Holiday',
  'Ashkenazic - Spiro High Holiday', 'Ashkenazic - N.Schwartz High Holy Days high key'];

/** The row `label` on `iso`, Diaspora, All readings, Annual: its groups. */
function rowOf(iso: string, label: string) {
  const c = absFromIso(iso);
  const row = pickerRows(c - 1200, c + 400, 'diaspora', 'all').find((x) => x.label === label && x.abs === c);
  if (!row) throw new Error(`no ${label} row on ${iso}`);
  const reading = sedrot.find((r) => r.name === row.reading)!;
  return { reading, groups: rowOptions(row, reading, 'diaspora', { cycle: 0, annualMaftir: false }).groups };
}
const items = (r: ReturnType<typeof rowOf>) => r.groups.flatMap((g) => g.items);
function line(iso: string, label: string, text: string): SedrotOption {
  const r = rowOf(iso, label), it = items(r).find((i) => i.label === text);
  if (!it) throw new Error(`no line ${text}`);
  const s = resolveSelection(sedrot, openTarget(r.reading, it)!);
  if (!s.ok) throw new Error(s.message);
  return s.option;
}

const RH28 = '2028-09-21', YK26 = '2026-09-21', SHMINI26 = '2026-04-11';
type Case = { k: string; f: string; style: string; bytes: number; last: number; ends: number; sha: string; tabs: string[];
  iso: string; label: string; text: string; type: string;
  /** the lines the picker shot shows (a contiguous slice of the row's list when `whole` is false) */ rowLines: string[]; whole: boolean;
  neighbour: string; other: string;
  /** the capture day, the year steps (+1 year: 1), the range the shot shows, the rows around the pick */
  day: string; offset: number; range: string; around: string[] };
const CASES: Case[] = [
  { k: '1-rh1-bindermod', f: 'b113-1-rh1-bindermod.txt', style: BINDER_MOD, bytes: 84668, last: 2204, ends: 40,
    sha: '19946ca999c6fa2a3ecc2a02ef4d26634ef635f5800226338b1019db14a127cd', type: 'HiHoliday',
    tabs: ['KOHEN=GEN21:1-21:4', 'LEVI=GEN21:5-21:12', 'SHLISHI=GEN21:13-21:21', 'REVII=GEN21:22-21:27', 'CHAMISHI=GEN21:28-21:34', 'MAFTIR=NUM29:1-29:6'],
    iso: RH28, label: 'Rosh Hashanah', text: 'Rosh Hashanah Day 1-Holiday Melody', whole: true,
    rowLines: ['Rosh Hashanah Day 1-Holiday Melody', 'Rosh Hashanah Day 1-Standard Melody',
      "Rosh Hashanah-Holiday Melody (Reform Svc 2-B'reisheet)", "Rosh Hashanah-Standard Melody (Reform Svc 2-B'reisheet)",
      'Rosh Hashanah Day 2-Holiday Melody', 'Rosh Hashanah Day 2-Standard Melody', 'Rosh Hashanah Day 2-Sephardim (Standard Melody)',
      'Haftarah Rosh Hashanah Day 1', 'Haftarah Rosh Hashanah Day 1 (Alt: Nehemiah 7:72)', 'Haftarah Rosh Hashanah Day 2',
      'Haftarah: Haftarh Rosh Hashanah Day 2 (Alt: Isaiah 55:6)'],
    neighbour: 'Rosh Hashanah Day 2-Holiday Melody', other: JACOBSON,
    day: '2026-12-12', offset: 1, range: '12-Dec.-2026..20-Jan.-2029',
    around: ['Nitzavim+Vayeilech 16-Sep-2028', 'Rosh Hashanah 21-Sep-2028/22-Sep-2028', "Ha'azinu 23-Sep-2028"] },
  { k: '2-yk-haf-jonah', f: 'b113-2-yk-haf-jonah.txt', style: BINDER, bytes: 118479, last: 3072, ends: 51,
    sha: '39df19d677c764c128e082039515b45e4be10237e032c4c94be0292f2b77a2bd', type: 'Haftarah',
    tabs: ['R1=JON1:1-4:11', 'R2=MIC7:18-7:20'], iso: YK26, label: 'Yom Kippur', text: 'Haftarah: Minchah (Jonah)', whole: false,
    rowLines: ['Minchah-Standard Melody (Many Congregations)', 'Minchah-Standard Melody - Some Sephardim',
      'Minchah-Holiday Melody (Some Congregations)', 'Minchah-Standard Melody (Alt. Harlow Machzor and Lev Shalem)',
      'Minchah-Standard Melody (Alt. Machzor Hadash)', 'Minchah-Standard Melody (Mishk. Hanefesh)',
      'Minchah-Standard Melody (Alt. Mishk. Hanefesh)', 'Minchah (Alt. Gates of Rep. Std Melody)',
      'Minchah (Alt. Gates of Rep. Holiday Melody)', 'Haftarah: Shacharit', 'Haftarah: Shacharit - Alternate', 'Haftarah: Minchah (Jonah)'],
    neighbour: 'Haftarah: Shacharit', other: CM,
    day: '2026-12-12', offset: 0, range: '22-Nov.-2025..1-Jan.-2028',
    around: ["Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026', "V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026"] },
  { k: '3-shmini-haf-ashk', f: 'b113-3-shmini-haf-ashk.txt', style: ROSOWSKY, bytes: 101275, last: 2614, ends: 40,
    sha: '6edde7d93496d41a014674785a6a7dc84f9432d0e592afdba9e8ecca8bf60964', type: 'Haftarah',
    tabs: ['R1=2SA6:1-7:17'], iso: SHMINI26, label: "Sh'mini", text: 'Haftarah: Most Ashkenazim', whole: true,
    rowLines: ['Shabbat', 'Shabbat afternoon (Tazria)', 'Weekday', 'Haftarah: Most Ashkenazim', 'Haftarah: Chabad and Sephardim'],
    neighbour: 'Haftarah: Chabad and Sephardim', other: CM,
    day: '2026-12-12', offset: 0, range: '22-Nov.-2025..1-Jan.-2028',
    around: ['Pesach 2-Apr-2026 > 9-Apr-2026', "Sh'mini 11-Apr-2026", 'Rosh Chodesh Iyyar 17-Apr-2026/18-Apr-2026'] },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => line(c.iso, c.label, c.text);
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
const isSlice = (all: string[], part: string[]) => {
  const i = all.indexOf(part[0]);
  return i >= 0 && part.every((x, j) => all[i + j] === x);
};

describe('b113: three whole readings, each in its melody (the greedy verify plan)', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k} opens as type ${c.type} with the tabs its Details show, from a row listing the lines its picker shot shows`, () => {
      const all = items(rowOf(c.iso, c.label)).map((i) => i.label);
      if (c.whole) expect(all).toEqual(c.rowLines);
      else expect(isSlice(all, c.rowLines), all.join(' | ')).toBe(true);
      const o = optOf(c);
      expect(o.type).toBe(c.type);
      expect(auxType(o)).toBeNull();
      expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).toEqual(c.tabs);
      expect(styleOf(o, c.style).name.trim()).toBe(c.style.trim());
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
  it('the range and rows each pick was made in, from its own capture day (pinned, not the clock)', () => {
    for (const c of CASES) {
      const r0 = pickerRange(absFromIso(c.day), c.offset);
      expect(`${rangeLabel(r0.from)}..${rangeLabel(r0.to)}`, c.k).toBe(c.range);
      const rs = pickerRows(r0.from, r0.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`);
      const i = rs.indexOf(c.around[1]);
      expect(i, c.k).toBeGreaterThan(0);
      expect(rs.slice(i - 1, i + 2), c.k).toEqual(c.around);
    }
    // red: the default range of that day does not reach Rosh Hashanah 2028 (item 1 needed the +1 year step)
    const r0 = pickerRange(absFromIso('2026-12-12'), 0);
    expect(pickerRows(r0.from, r0.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`)).not.toContain(caseOf('1-rh1-bindermod').around[1]);
  });
  it('MELODY MENU (item 1, as b89): the line opens as "High Holiday Torah" and What you hear offers exactly the six HiHoliday melodies', () => {
    const t = styleType(optOf(caseOf('1-rh1-bindermod')).type);
    expect(typeLabel(t)).toBe('High Holiday Torah');
    expect(stylesOfType(styles, t).map((s) => s.name)).toEqual(HH_MENU);
  });
  it('MELODY MENU red: the row\'s "Rosh Hashanah Day 1-Standard Melody" opens as Torah, whose menu holds none of the six', () => {
    const t = styleType(line(RH28, 'Rosh Hashanah', 'Rosh Hashanah Day 1-Standard Melody').type), menu = stylesOfType(styles, t).map((s) => s.name);
    expect([t, typeLabel(t)]).toEqual(['Torah', 'Torah']);
    expect(menu.filter((n) => HH_MENU.includes(n))).toEqual([]);
    expect(menu).toContain(BINDER);
  });
  it('red: a golden against a neighbour melody or a neighbour line is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), s = styleOf(o, c.other);
      expect(s.name.trim(), c.k).toBe(c.other);
      expect(run(c, o, s) === golden(c.f), `${c.k} vs ${c.other}`).toBe(false);
      const n = line(c.iso, c.label, c.neighbour);
      expect(run(c, n, styleOf(n, c.style)) === golden(c.f), `${c.k} vs ${c.neighbour}`).toBe(false);
    }
    // the gate's own comparison goes red on a one-byte change
    const c3 = caseOf('3-shmini-haf-ashk'), call = run(c3), g3 = golden(c3.f);
    const flipped = call.slice(0, 3000) + (call[3000] === 'A' ? 'B' : 'A') + call.slice(3001);
    expect(report(call, g3)).toBe('byte-identical');
    expect(report(flipped, g3)).not.toBe('byte-identical');
  });
}, 600000);
