// THE b89 GATE (reference batch 89, 2026-12-11: tt-handoff/shots/b89/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b89-*). The High Holiday melodies (sedrot TYPE HiHoliday): one WHOLE reading per HiHoliday melody.
// TT6 6.0.422 under Wine, Diaspora, default range, a fresh launch per capture, defaults (Accent blank), every tab ticked
// (*-top.png), the melody set in What you hear (*-style.png: the reading opens as type High Holiday Torah and the list
// offers only the six HiHoliday melodies), toolbar Play from the first tab's w1 to the end. Each reading is opened from
// the picker row and line its *-picker.png shows (the row's Torah lines; Details = our tabs).
//   1  Rosh Hashanah 12-Sep-2026 "Shabbat Rosh Hashanah Day 1-Holiday Melody", Binder High Holiday     8 tabs  84,393 B  0..2196
//   2  Rosh Hashanah 12-Sep-2026 "Rosh Hashanah Day 2-Holiday Melody", Jacobson High Holiday           6 tabs  72,633 B  0..1887
//   3  Yom Kippur 21-Sep-2026 "Shacharit-Holiday Melody", Spiro High Holiday                           7 tabs 107,737 B  0..2811
//   4  Yom Kippur 21-Sep-2026 "Shacharit Reform Alt.-Holiday Melody", Chabad High Holiday              6 tabs  77,116 B  0..2028
//   5  Yom Kippur 21-Sep-2026 "Minchah-Holiday Melody (Some Congregations)", N.Schwartz High Holy Days high key (the first
//      capture of this melody)                                                                        3 tabs  50,984 B  0..1317
//   6  Rosh Hashanah 12-Sep-2026 "Rosh Hashanah-Holiday Melody (Reform Svc 2-B'reisheet)", Binder Hi Holiday (Mod)
//                                                                                                     6 tabs  89,929 B  0..2335
// Results: docs/OBSERVED.md "reference batch 89".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType, stylesOfType, typeLabel } from '../../src/core/melody/styles';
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
const CAPTURE_DAY = absFromIso('2026-12-11');
const BINDER = 'Ashkenazic - Binder High Holiday', JACOBSON = 'Ashkenazic - Jacobson High Holiday';
const SPIRO = 'Ashkenazic - Spiro High Holiday', CHABAD = 'Ashkenazic - Chabad High Holiday';
const SCHWARTZ = 'Ashkenazic - N.Schwartz High Holy Days high key', BINDER_MOD = 'Ashkenazic - Binder Hi Holiday (Mod)';
/** The HiHoliday melody dropdown, in the order the list shows it (README). */
const HH_MENU = [BINDER_MOD, JACOBSON, BINDER, CHABAD, SPIRO, SCHWARTZ];
const RH = '2026-09-12', YK = '2026-09-21';
/** The Torah lines each row's picker shot shows, top down (RH: the whole Torah group; YK: the lines in view). */
const RH_TORAH = ['Shabbat Rosh Hashanah Day 1-Holiday Melody', 'Shabbat Rosh Hashanah Day 1-Standard Melody',
  "Rosh Hashanah-Holiday Melody (Reform Svc 2-B'reisheet)", "Rosh Hashanah-Standard Melody (Reform Svc 2-B'reisheet)",
  "Mincha on Shabbat - Ashkenazim (Ha'azinu)", "Mincha on Shabbat - Sephardim (Ha'azinu)", 'Rosh Hashanah Day 2-Holiday Melody',
  'Rosh Hashanah Day 2-Standard Melody', 'Rosh Hashanah Day 2-Sephardim (Standard Melody)'];
const YK_TORAH_SHOWN = ['Shacharit-Holiday Melody', 'Shacharit-Standard Melody', 'Shacharit-Some Sephardim-Standard Melody',
  'Shacharit Reform Alt.-Holiday Melody', 'Shacharit Reform  Alt.-Standard Melody', 'Minchah-Standard Melody (Many Congregations)',
  'Minchah-Standard Melody - Some Sephardim', 'Minchah-Holiday Melody (Some Congregations)',
  'Minchah-Standard Melody (Alt. Harlow Machzor and Lev Shalem)', 'Minchah-Standard Melody (Alt. Machzor Hadash)',
  'Minchah-Standard Melody (Mishk. Hanefesh)', 'Minchah-Standard Melody (Alt. Mishk. Hanefesh)', 'Minchah (Alt. Gates of Rep. Std Melody)'];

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

type Case = { k: string; f: string; style: string; bytes: number; last: number; ends: number; sha: string; tabs: string[];
  iso: string; label: string; text: string };
const CASES: Case[] = [
  { k: '1-rh1-binderhh', f: 'b89-1-rh1-binderhh.txt', style: BINDER, bytes: 84393, last: 2196, ends: 40,
    sha: '68ce08ab4dde03845f2962d096171f78da3e2799e16bc5ce8ee0e664dccf1179', iso: RH, label: 'Rosh Hashanah',
    text: 'Shabbat Rosh Hashanah Day 1-Holiday Melody', tabs: ['KOHEN=GEN21:1-21:4',  'LEVI=GEN21:5-21:8',  'SHLISHI=GEN21:9-21:12',  'REVII=GEN21:13-21:17',  'CHAMISHI=GEN21:18-21:21',  'SHISHI=GEN21:22-21:27',  'SHVII=GEN21:28-21:34',  'MAFTIR=NUM29:1-29:6'] },
  { k: '2-rh2-jacobsonhh', f: 'b89-2-rh2-jacobsonhh.txt', style: JACOBSON, bytes: 72633, last: 1887, ends: 30,
    sha: 'b1610ff919b752b690e5c8b9ac2c8ceb0d88d58c6bf00197b9d0cb9472e443ad', iso: RH, label: 'Rosh Hashanah',
    text: 'Rosh Hashanah Day 2-Holiday Melody', tabs: ['KOHEN=GEN22:1-22:3',  'LEVI=GEN22:4-22:8',  'SHLISHI=GEN22:9-22:14',  'REVII=GEN22:15-22:19',  'CHAMISHI=GEN22:20-22:24',  'MAFTIR=NUM29:1-29:6'] },
  { k: '3-yk-spirohh', f: 'b89-3-yk-spirohh.txt', style: SPIRO, bytes: 107737, last: 2811, ends: 39,
    sha: '71bc04fd4c07017faac07f68d08f007eeff723d9fefc21bb7fab3ccad8987c46', iso: YK, label: 'Yom Kippur',
    text: 'Shacharit-Holiday Melody', tabs: ['KOHEN=LEV16:1-16:6',  'LEVI=LEV16:7-16:11',  'SHLISHI=LEV16:12-16:17',  'REVII=LEV16:18-16:24',  'CHAMISHI=LEV16:25-16:30',  'SHISHI=LEV16:31-16:34',  'MAFTIR=NUM29:7-29:11'] },
  { k: '4-ykreform-chabadhh', f: 'b89-4-ykreform-chabadhh.txt', style: CHABAD, bytes: 77116, last: 2028, ends: 26,
    sha: '8d759421ee5e9e1f1e23198f5bd5560b1fa31d3b6617e761c0423126866dee00', iso: YK, label: 'Yom Kippur',
    text: 'Shacharit Reform Alt.-Holiday Melody', tabs: ['KOHEN=DEU29:9-29:14',  'LEVI=DEU30:1-30:4',  'SHLISHI=DEU30:5-30:7',  'REVII=DEU30:8-30:10',  'CHAMISHI=DEU30:11-30:16',  'SHISHI=DEU30:17-30:20'] },
  { k: '5-ykminchah-schwartzhh', f: 'b89-5-ykminchah-schwartzhh.txt', style: SCHWARTZ, bytes: 50984, last: 1317, ends: 30,
    sha: '7b279e08bd58505660786d5f8116ced94947f39434d261ea2c4c97b026ec8606', iso: YK, label: 'Yom Kippur',
    text: 'Minchah-Holiday Melody (Some Congregations)', tabs: ['KOHEN=LEV18:1-18:5',  'LEVI=LEV18:6-18:21',  'SHLISHI=LEV18:22-18:30'] },
  { k: '6-rhreform-bindermod', f: 'b89-6-rhreform-bindermod.txt', style: BINDER_MOD, bytes: 89929, last: 2335, ends: 40,
    sha: '972c528bcf0358d58e5702d90fbbe4734ab27e1da7e085abfc9d554ec2db3f05', iso: RH, label: 'Rosh Hashanah',
    text: "Rosh Hashanah-Holiday Melody (Reform Svc 2-B'reisheet)", tabs: ['KOHEN=GEN1:1-1:8',  'LEVI=GEN1:9-1:13',  'SHLISHI=GEN1:14-1:19',  'REVII=GEN1:20-1:25',  'CHAMISHI=GEN1:26-2:3',  'MAFTIR=NUM29:1-29:6'] },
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

describe('b89: one whole reading per High Holiday melody, byte for byte', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k} opens as type HiHoliday with the tabs its picker Details show, in ${c.style}`, () => {
      const o = optOf(c);
      expect(o.type).toBe('HiHoliday');
      expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).toEqual(c.tabs);
      expect(styleOf(o, c.style).name).toBe(c.style);
    });
    it(`BYTE GATE: ${c.k} (${c.style})`, () => {
      const o = run(c), g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
  }
  it('positive control: the six goldens are six different strings, one per HiHoliday melody', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(6);
    expect(CASES.map((c) => c.style).sort()).toEqual([...HH_MENU].sort());
  });
  it('the picker rows (*-picker.png): Rosh Hashanah 12-Sep-2026/13-Sep-2026 lists exactly its nine Torah lines; Yom Kippur 21-Sep-2026 begins with the thirteen in view', () => {
    const rh = rowOf(RH, 'Rosh Hashanah'), yk = rowOf(YK, 'Yom Kippur');
    expect(rh.groups[0].items.map((i) => i.label)).toEqual(RH_TORAH);
    expect(yk.groups[0].items.map((i) => i.label).slice(0, YK_TORAH_SHOWN.length)).toEqual(YK_TORAH_SHOWN);
    const r0 = pickerRange(CAPTURE_DAY, 0);
    expect(`${rangeLabel(r0.from)}..${rangeLabel(r0.to)}`).toBe('21-Nov.-2025..31-Dec.-2027');
    const rs = pickerRows(r0.from, r0.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`);
    expect(rs).toContain('Rosh Hashanah 12-Sep-2026/13-Sep-2026');
    expect(rs).toContain('Yom Kippur 21-Sep-2026');
  });
  it('MELODY MENU: each of these lines opens as "High Holiday Torah" and What you hear offers exactly the six HiHoliday melodies, in the list\'s order', () => {
    for (const c of CASES) {
      const t = styleType(optOf(c).type);
      expect(typeLabel(t), c.k).toBe('High Holiday Torah');
      expect(stylesOfType(styles, t).map((s) => s.name), c.k).toEqual(HH_MENU);
    }
  });
  it('MELODY MENU red: the same rows\' Standard Melody lines open as Torah, whose menu holds none of the six', () => {
    for (const [iso, label, text] of [[RH, 'Rosh Hashanah', 'Shabbat Rosh Hashanah Day 1-Standard Melody'],
      [YK, 'Yom Kippur', 'Shacharit-Standard Melody']] as const) {
      const t = styleType(line(iso, label, text).type), menu = stylesOfType(styles, t).map((s) => s.name);
      expect([t, typeLabel(t)]).toEqual(['Torah', 'Torah']);
      expect(menu).not.toEqual(HH_MENU);
      expect(menu.filter((n) => HH_MENU.includes(n))).toEqual([]);
    }
  });
  it('red: each golden against the next HiHoliday melody, or against a neighbour HiHoliday line, is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), other = HH_MENU[(HH_MENU.indexOf(c.style) + 1) % HH_MENU.length];
      expect(run(c, o, styleOf(o, other)) === golden(c.f), `${c.k} vs ${other}`).toBe(false);
    }
    for (const [k, text] of [['1-rh1-binderhh', 'Rosh Hashanah Day 2-Holiday Melody'], ['2-rh2-jacobsonhh', 'Shabbat Rosh Hashanah Day 1-Holiday Melody'],
      ['3-yk-spirohh', 'Shacharit Reform Alt.-Holiday Melody'], ['4-ykreform-chabadhh', 'Shacharit-Holiday Melody'],
      ['5-ykminchah-schwartzhh', 'Shacharit-Holiday Melody'], ['6-rhreform-bindermod', 'Shabbat Rosh Hashanah Day 1-Holiday Melody']] as const) {
      const c = caseOf(k), o = line(c.iso, c.label, text);
      expect(run(c, o, styleOf(o, c.style)) === golden(c.f), `${k} vs ${text}`).toBe(false);
    }
    // the gate's own comparison goes red on a one-byte change
    const c5 = caseOf('5-ykminchah-schwartzhh'), call = run(c5), g5 = golden(c5.f);
    const flipped = call.slice(0, 30000) + (call[30000] === 'A' ? 'B' : 'A') + call.slice(30001);
    expect(report(call, g5)).toBe('byte-identical');
    expect(report(flipped, g5)).not.toBe('byte-identical');
  });
}, 600000);
