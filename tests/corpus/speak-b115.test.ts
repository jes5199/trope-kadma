// THE b115 GATE (reference batch 115, 2026-12-12: tt-handoff/shots/b115/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b115-*). The greedy verify plan (docs/verify-plan.md): two whole readings, each in the melody its
// *-style.png shows. TT6 6.0.422 under Wine, Diaspora, a fresh launch per capture, defaults (Accent blank), every tab
// ticked (*-top.png), toolbar Play from Rishon w1 to the end. Each reading is opened from the picker row and line its
// *-picker.png shows (rowOptions, Details = our tabs), one speak call.
//   1  Yom Kippur 30-Sep-2028 "Shabbat Yom Kippur-Shacharit-Holiday Melody" (Lev 16:1-34, Maftir Num 29:7-11), the range
//      +1 year (12-Dec.-2026..20-Jan.-2029), Annual, Ashkenazic - Binder Hi Holiday (Mod)          106,064 B  marks 0..2761
//   2  Vayeitzei 29-Nov-2025 "Shabbat Triennial year 2" (Gen 30:14-31:16, Maftir 31:14-16), the default range, the cycle
//      dropdown on "Triennial reading - year 2" (row selected first), Ashkenazic - Common Melody      109,409 B  marks 0..2831
// Both picks were made on 2026-12-12 (the picker shots' range); each item pins that capture day, not the clock.
// Results: docs/OBSERVED.md "reference batch 115".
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
const CM = 'Ashkenazic - Common Melody', BINDER_MOD = 'Ashkenazic - Binder Hi Holiday (Mod)';
const BINDER = 'Ashkenazic - Binder High Holiday', JACOBSON = 'Ashkenazic - Jacobson High Holiday';
const SPIRO_HH = 'Ashkenazic - Spiro High Holiday', CHABAD = 'Ashkenazic - Chabad High Holiday';
const SCHWARTZ = 'Ashkenazic - N.Schwartz High Holy Days high key';
/** The HiHoliday melody dropdown, in the order the list shows it (b89 README). */
const HH_MENU = [BINDER_MOD, JACOBSON, BINDER, CHABAD, SPIRO_HH, SCHWARTZ];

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
  iso: string; label: string; text: string; cycle: Cycle; /** the first group's heading and the lines in view */ group: string;
  shown: string[]; neighbour: string; other: string;
  /** the local day of the pick, the range offset and the range it shows, the rows around it */
  day: string; offset: number; range: string; around: string[] };
const CASES: Case[] = [
  { k: '1-yk-shabbat-bindermod', f: 'b115-1-yk-shabbat-bindermod.txt', style: BINDER_MOD, bytes: 106064, last: 2761, ends: 39,
    sha: 'b1282a599bae238ba6ff93d62a8a08aff7f3d9f51562cdb926b04421dda583cf',
    tabs: ['KOHEN=LEV16:1-16:3', 'LEVI=LEV16:4-16:6', 'SHLISHI=LEV16:7-16:11', 'REVII=LEV16:12-16:17', 'CHAMISHI=LEV16:18-16:24',
      'SHISHI=LEV16:25-16:30', 'SHVII=LEV16:31-16:34', 'MAFTIR=NUM29:7-29:11'],
    iso: '2028-09-30', label: 'Yom Kippur', text: 'Shabbat Yom Kippur-Shacharit-Holiday Melody', cycle: 0,
    group: 'Torah readings (Yom Kippur)',
    shown: ['Shabbat Yom Kippur-Shacharit-Holiday Melody', 'Shabbat Yom Kippur-Shacharit-Standard Melody',
      'Shabbat Yom Kippur-Shacharit-Some Sephardim-Std. Melody', 'Shabbat Shacharit Reform-Holiday Melody',
      'Shabbat Shacharit Reform-Standard Melody', 'Minchah-Standard Melody (Many Congregations)',
      'Minchah-Standard Melody - Some Sephardim', 'Minchah-Holiday Melody (Some Congregations)',
      'Minchah-Standard Melody (Alt. Harlow Machzor and Lev Shalem)', 'Minchah-Standard Melody (Alt. Machzor Hadash)',
      'Minchah-Standard Melody (Mishk. Hanefesh)', 'Minchah-Standard Melody (Alt. Mishk. Hanefesh)',
      'Minchah (Alt. Gates of Rep. Std Melody)', 'Minchah (Alt. Gates of Rep. Holiday Melody)'],
    neighbour: 'Shabbat Shacharit Reform-Holiday Melody', other: BINDER,
    day: '2026-12-12', offset: 1, range: '12-Dec.-2026..20-Jan.-2029', around: ['Simchat Torah 13-Oct-2028', 'Yom Kippur 30-Sep-2028', 'Sukkot 5-Oct-2028 > 10-Oct-2028'] },
  { k: '2-vayeitzei-tri2', f: 'b115-2-vayeitzei-tri2.txt', style: CM, bytes: 109409, last: 2831, ends: 49,
    sha: '5917e97717eedfd65e5e2561b0109f4668235003ebcba431865fa80508bc650a',
    tabs: ['KOHEN=GEN30:14-30:16', 'LEVI=GEN30:17-30:21', 'SHLISHI=GEN30:22-30:27', 'REVII=GEN30:28-30:36', 'CHAMISHI=GEN30:37-30:43',
      'SHISHI=GEN31:1-31:9', 'SHVII=GEN31:10-31:16', 'MAFTIR=GEN31:14-31:16'],
    iso: '2025-11-29', label: 'Vayeitzei', text: 'Shabbat Triennial year 2', cycle: 2, group: 'Torah readings (Vayeitzei)',
    shown: ['Shabbat Triennial year 2', 'Shabbat afternoon (Vayishlach)', 'Weekday'],
    neighbour: 'Weekday', other: 'Ashkenazic - Binder',
    day: '2026-12-12', offset: 0, range: '22-Nov.-2025..1-Jan.-2028', around: ["Tol'dot 22-Nov-2025", 'Vayeitzei 29-Nov-2025', 'Vayishlach 6-Dec-2025'] },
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

describe('b115: two whole readings, each in its melody (the greedy verify plan)', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k} opens the tabs its Details show, from a row whose first group lists the lines its picker shot shows`, () => {
      const g0 = rowOf(c.iso, c.label, c.cycle).groups[0];
      expect(g0.items.map((i) => i.label).slice(0, c.shown.length)).toEqual(c.shown);
      const o = optOf(c);
      expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).toEqual(c.tabs);
      expect(styleOf(o, c.style).name.trim()).toBe(c.style.trim());
      expect(auxType(o), c.k).toBeNull();
    });
    it(`BYTE GATE: ${c.k}`, () => {
      const o = run(c), g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
  }
  it('positive control: the two goldens are two different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('the range and rows each pick was made in, from its own capture day and range offset (pinned, not the clock)', () => {
    for (const c of CASES) {
      const r = pickerRange(absFromIso(c.day), c.offset);
      expect(`${rangeLabel(r.from)}..${rangeLabel(r.to)}`, c.k).toBe(c.range);
      const rs = pickerRows(r.from, r.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`);
      expect(rs, c.k).toContain(c.around[1]);
    }
    // item 2's neighbours in the left column (b115-2-picker.png), in order
    const c2 = caseOf('2-vayeitzei-tri2'), r2 = pickerRange(absFromIso(c2.day), 0);
    const rs2 = pickerRows(r2.from, r2.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`), i = rs2.indexOf(c2.around[1]);
    expect(rs2.slice(i - 1, i + 2)).toEqual(c2.around);
    // red: item 1's row is not in the default range from the same day (the +1 year range is what the pick needed)
    const c1 = caseOf('1-yk-shabbat-bindermod'), r0 = pickerRange(absFromIso(c1.day), 0);
    expect(pickerRows(r0.from, r0.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`)).not.toContain(c1.around[1]);
  });
  it('MELODY MENU: item 1 opens as "High Holiday Torah" and What you hear offers exactly the six HiHoliday melodies; its Standard Melody neighbour opens as Torah, with none of them', () => {
    const c = caseOf('1-yk-shabbat-bindermod'), t = styleType(optOf(c).type);
    expect(typeLabel(t)).toBe('High Holiday Torah');
    expect(stylesOfType(styles, t).map((s) => s.name)).toEqual(HH_MENU);
    const s = styleType(line(c.iso, c.label, 'Shabbat Yom Kippur-Shacharit-Standard Melody').type), menu = stylesOfType(styles, s).map((x) => x.name);
    expect([s, typeLabel(s)]).toEqual(['Torah', 'Torah']);
    expect(menu.filter((n) => HH_MENU.includes(n))).toEqual([]);
    // item 2 is plain Torah, and Common Melody is on its menu
    const t2 = styleType(optOf(caseOf('2-vayeitzei-tri2')).type);
    expect(typeLabel(t2)).toBe('Torah');
    expect(stylesOfType(styles, t2).map((x) => x.name.trim())).toContain(CM);
  });
  it('the cycle dropdown: item 2\'s line exists only with "Triennial reading - year 2"; Annual offers the whole parashah', () => {
    const c = caseOf('2-vayeitzei-tri2');
    expect(rowOf(c.iso, c.label, 0).groups[0].items.map((i) => i.label)).not.toContain(c.text);
    expect(rowOf(c.iso, c.label, 1).groups[0].items.map((i) => i.label)).not.toContain(c.text);
  });
  it('red: a golden against a neighbour melody or a neighbour line is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), s = styleOf(o, c.other);
      expect(s.name.trim(), c.k).toBe(c.other);
      expect(run(c, o, s) === golden(c.f), `${c.k} vs ${c.other}`).toBe(false);
      const n = line(c.iso, c.label, c.neighbour, c.cycle);
      expect(run(c, n, styleOf(n, c.style)) === golden(c.f), `${c.k} vs ${c.neighbour}`).toBe(false);
    }
    // item 2 against triennial year 1 / year 3 (the same row, the other cycles)
    const c2 = caseOf('2-vayeitzei-tri2');
    for (const [cy, t] of [[1, 'Shabbat Triennial year 1'], [3, 'Shabbat Triennial year 3']] as const) {
      const n = line(c2.iso, c2.label, t, cy);
      expect(run(c2, n, styleOf(n, CM)) === golden(c2.f), t).toBe(false);
    }
    // the gate's own comparison goes red on a one-byte change
    const c1 = caseOf('1-yk-shabbat-bindermod'), call = run(c1), g1 = golden(c1.f);
    const flipped = call.slice(0, 30000) + (call[30000] === 'A' ? 'B' : 'A') + call.slice(30001);
    expect(report(call, g1)).toBe('byte-identical');
    expect(report(flipped, g1)).not.toBe('byte-identical');
  });
}, 600000);
