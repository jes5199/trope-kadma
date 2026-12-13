// THE b119 GATE (reference batch 119, 2026-12-12: tt-handoff/shots/b119/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b119-*). The greedy verify plan (docs/verify-plan.md): two whole readings, each in the melody its
// *-style.png shows. TT6 6.0.422 under Wine, Diaspora, a fresh launch per capture, defaults (Accent blank), every tab
// ticked (*-top.png), toolbar Play from the first tab's w1 to the end. Each reading is opened from the picker row and line
// its *-picker.png shows (rowOptions, Details = our tabs), one speak call.
//   1  Yom Kippur 21-Sep-2026 "Shacharit Reform Alt.-Holiday Melody" (Deu 29:9-30:20 in six), the default range,
//      Ashkenazic - Binder Hi Holiday (Mod)                                                        75,528 B  marks 0..1982
//      Every tab carries "Deu." (b119-1-top.png); the original plays the whole line to DEU 30:20 (b119-1-after-*.png),
//      where b111 1's line (book-less tabs) stops after tab 3.
//   2  Sukkot 5-Oct-2028 > 10-Oct-2028 "Kohelet/Ecclesiastes" (Qoh 1:1-12:14 in twelve chapter tabs, then 12:13 again),
//      the range +1 year, Ashkenazic - Spiro                                                      478,985 B  marks 0..12299
//      Details: "Reading section 1: QOH1:1-12:14, Reading section 2: QOH12:13-12:13" (the custom of repeating 12:13).
// Both picks were made on 2026-12-12 (the picker shots' range); each item pins that capture day, not the clock.
// Results: docs/OBSERVED.md "reference batch 119".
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

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'latin1');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const BINDER_HH_MOD = 'Ashkenazic - Binder Hi Holiday (Mod)', SPIRO = 'Ashkenazic - Spiro';
const DAY = '2026-12-12';

type Case = { k: string; f: string; style: string; bytes: number; last: number; ends: number; sha: string; tabs: string[];
  iso: string; label: RegExp; text: string; /** the range offset the pick was made in, the range it shows, the rows around */
  offset: number; range: string; around: string[];
  /** the row's groups and their lines, as the picker shot shows them */ groups: [string, string[]][];
  /** the reading type's menu label and its melodies, in order */ type: string; menu: string[]; other: string };
const CASES: Case[] = [
  { k: '1-yk-reform-alt-holiday', f: 'b119-1-yk-reform-alt-holiday.txt', style: BINDER_HH_MOD, bytes: 75528, last: 1982, ends: 26,
    sha: '13c3f7d8aae5800ff6a51f4cbc78aee4308254869ade903dc0774b5717ab55c8',
    tabs: ['KOHEN=DEU29:9-29:14', 'LEVI=DEU30:1-30:4', 'SHLISHI=DEU30:5-30:7', 'REVII=DEU30:8-30:10', 'CHAMISHI=DEU30:11-30:16',
      'SHISHI=DEU30:17-30:20'],
    iso: '2026-09-21', label: /^Yom Kippur$/, text: 'Shacharit Reform Alt.-Holiday Melody',
    offset: 0, range: '22-Nov.-2025..1-Jan.-2028', around: ["Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026', "V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026"],
    groups: [
      ['Torah readings (Yom Kippur)', ['Shacharit-Holiday Melody', 'Shacharit-Standard Melody', 'Shacharit-Some Sephardim-Standard Melody',
        'Shacharit Reform Alt.-Holiday Melody', 'Shacharit Reform  Alt.-Standard Melody', 'Minchah-Standard Melody (Many Congregations)',
        'Minchah-Standard Melody - Some Sephardim', 'Minchah-Holiday Melody (Some Congregations)',
        'Minchah-Standard Melody (Alt. Harlow Machzor and Lev Shalem)', 'Minchah-Standard Melody (Alt. Machzor Hadash)',
        'Minchah-Standard Melody (Mishk. Hanefesh)', 'Minchah-Standard Melody (Alt. Mishk. Hanefesh)', 'Minchah (Alt. Gates of Rep. Std Melody)',
        'Minchah (Alt. Gates of Rep. Holiday Melody)']],
      ['Haftarah readings (Yom Kippur)', ['Haftarah: Shacharit', 'Haftarah: Shacharit - Alternate', 'Haftarah: Minchah (Jonah)']]],
    type: 'High Holiday Torah', menu: [BINDER_HH_MOD, 'Ashkenazic - Jacobson High Holiday', 'Ashkenazic - Binder High Holiday',
      'Ashkenazic - Chabad High Holiday', 'Ashkenazic - Spiro High Holiday', 'Ashkenazic - N.Schwartz High Holy Days high key'],
    other: 'Ashkenazic - Binder High Holiday' },
  { k: '2-kohelet-spiro', f: 'b119-2-kohelet-spiro.txt', style: SPIRO, bytes: 478985, last: 12299, ends: 223,
    sha: 'b3400d6cd9296b4ed78a27b51d65027c5c7f95b4266422afac7a94cd65bc3d28',
    tabs: ['R1', 'R1.2', 'R1.3', 'R1.4', 'R1.5', 'R1.6', 'R1.7', 'R1.8', 'R1.9', 'R1.10', 'R1.11', 'R1.12'].map((k) => `${k}=QOH1:1-12:14`),
    iso: '2028-10-05', label: /^Sukkot$/, text: 'Kohelet/Ecclesiastes',
    offset: 1, range: '12-Dec.-2026..20-Jan.-2029', around: ['Yom Kippur 30-Sep-2028', 'Sukkot 5-Oct-2028 > 10-Oct-2028', 'Hoshana Rabbah 11-Oct-2028'],
    groups: [
      ['Torah readings (Sukkot)', ['Diaspora - Day 1', 'Diaspora - Day 1 - Some Sephardim', 'Diaspora - Day 2', 'Diaspora - Day 2 - Some Sephardim',
        'Diaspora - Intermed. Day 1 - Shabbat', 'Diaspora - Intermed. Day 2 - weekday', 'Diaspora - Intermed. Day 3 - weekday',
        'Diaspora - Intermed. Day 4 - weekday', "Shabbat afternoon (V'zot Hab'rachah)"]],
      ['Haftarah readings (Sukkot)', ['Haftarah: Sukkot Day 1', 'Haftarah: Sukkot Day 2', 'Haftarah: Sukkot Shabbat Chol Hamoed']],
      ['Megillah readings (Sukkot)', ['Kohelet/Ecclesiastes']]],
    type: 'Ruth, Kohelet and Shir HaShirim', menu: [SPIRO, 'Ashkenazic - Rosowsky/JTS'], other: 'Ashkenazic - Rosowsky/JTS' },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;

/** The row `label` on `iso` in the range `offset` years on from the capture day, Diaspora, All readings: its groups. */
function rowOf(c: Pick<Case, 'iso' | 'label' | 'offset'>, cat = sedrot) {
  const r = pickerRange(absFromIso(DAY), c.offset), abs = absFromIso(c.iso);
  const row = pickerRows(r.from, r.to, 'diaspora', 'all').find((x) => c.label.test(x.label) && x.abs === abs);
  if (!row) throw new Error(`no ${c.label} row on ${c.iso}`);
  const reading = cat.find((x) => x.name === row.reading)!;
  return { reading, groups: rowOptions(row, reading, 'diaspora', { cycle: 0, annualMaftir: false }).groups };
}
function line(c: Pick<Case, 'iso' | 'label' | 'offset'>, text: string, cat = sedrot): SedrotOption {
  const r = rowOf(c, cat), it = r.groups.flatMap((g) => g.items).find((i) => i.label === text);
  if (!it) throw new Error(`no line ${text}`);
  const s = resolveSelection(cat, openTarget(r.reading, it)!);
  if (!s.ok) throw new Error(s.message);
  return s.option;
}
const optOf = (c: Case) => line(c, c.text);
const styleOf = (o: SedrotOption, name: string): Style => chosenStyle(styles, styleType(o.type), name)!;
/** The toolbar's Play with nothing selected on the first tab, `ticked` (default every tab): one call. */
const run = (c: Case, o: SedrotOption = optOf(c), style: Style = styleOf(o, c.style), ticked: Record<string, boolean> = {}) => {
  const t = auxType(o), aux = t ? chosenStyle(styles, t, style.name)! : null;
  const r = readerChant(db, o, tabParts(o)[0].key, ticked, playSpan({ kind: 'play' }, null, [], 0), style, DEFAULT_PREFS, aux);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
const verseEnds = (s: string) => (s.match(/\.\]/g) ?? []).length;
/** the string cut after each verse end, index marks taken out */
const verses = (s: string) => s.split(/(?<=\.\])/).map((v) => v.replace(/\[:index mark \d+\]/g, ''));

describe('b119: two whole readings, each in its melody (the greedy verify plan)', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k} opens the tabs its Details show, from a row whose groups list the lines its picker shot shows`, () => {
      expect(rowOf(c).groups.map((g) => [g.title, g.items.map((i) => i.label)])).toEqual(c.groups);
      const o = optOf(c);
      expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).toEqual(c.tabs);
      expect(typeLabel(styleType(o.type)), c.k).toBe(c.type);
      expect(stylesOfType(styles, styleType(o.type)).map((s) => s.name.trim()), c.k).toEqual(c.menu);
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
  it('the range and rows each pick was made in, from its capture day and range offset (pinned, not the clock)', () => {
    for (const c of CASES) {
      const r = pickerRange(absFromIso(DAY), c.offset);
      expect(`${rangeLabel(r.from)}..${rangeLabel(r.to)}`, c.k).toBe(c.range);
      const rs = pickerRows(r.from, r.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`), i = rs.indexOf(c.around[1]);
      expect(i, c.k).toBeGreaterThan(0);
      expect(rs.slice(i - 1, i + 2), c.k).toEqual(c.around);
    }
    // item 2's row is in the +1 year range only: the default range ends 1-Jan.-2028
    const c2 = caseOf('2-kohelet-spiro');
    expect(() => rowOf({ ...c2, offset: 0 })).toThrow(/no .*Sukkot/);
  });
  it('item 1: every tab carries its book (DEU), and the call reaches Deu 30:20 (26 verse ends: 29:9-14 and 30:1-20)', () => {
    const c = caseOf('1-yk-reform-alt-holiday'), o = optOf(c);
    expect(tabParts(o).map((t) => `${t.range.book} ${t.raw.startsWith('DEU')}`)).toEqual(Array(6).fill('deu true'));
    expect(verseEnds(run(c))).toBe(6 + 20);
  });
  it('item 1 and b111 1: our b111 line (book-less tabs, a 7-way split of Deu 29:9-30:20) sings Deu 29:12-30:20 as this golden', () => {
    // b111 1's original stopped after tab 3 (its book-less R'vi'i..Shv'i'i); ours plays all seven (jes ruled). Its tabs
    // from DEU30:1 on end where this line's do, so verse for verse (marks aside) ours sings Deu 30:5-30:20 on that line as
    // the original sings them here. The one verse that differs is Deu 29:11, the end of b111's KOHEN (29:9-11), where
    // ours closes a tab (this line's first tab runs on to 29:14): a tab end, not a difference in a sung verse.
    const b111 = line({ iso: '2028-09-30', label: /Yom Kippur/, offset: 1 }, 'Shabbat Shacharit Reform-Holiday Melody');
    expect(tabParts(b111).map((t) => t.raw)).toEqual(['DEU29:9-29:11', 'DEU29:12-29:14', 'DEU30:1-30:4', '30:5-30:7', '30:8-30:10',
      '30:11-30:16', '30:17-30:20']);
    const c = caseOf('1-yk-reform-alt-holiday'), ours = verses(run(c, b111, styleOf(b111, BINDER_HH_MOD))), g = verses(golden(c.f));
    expect([ours.length, g.length]).toEqual([27, 27]); // 26 verses and the closing tail
    expect(ours.map((v, i) => (v === g[i] ? null : i)).filter((i) => i !== null)).toEqual([2]); // Deu 29:11 alone
    expect(report(run(c, b111, styleOf(b111, BINDER_HH_MOD)), golden(c.f))).toMatch(/^first differing mark: 175 /);
  });
  it('item 2: sedrot.xml\'s R2 repeats Qoh 12:13 after 12:14, and the call sings it again with the closing cadence (223 = 222 + 1)', () => {
    const c = caseOf('2-kohelet-spiro'), o = optOf(c);
    expect([o.attr('R1'), o.attr('R2')]).toEqual(['QOH1:1-12:14', 'QOH12:13-12:13']);
    expect(db.lastVerse('qoh', 12)).toBe(14);
    const v = verses(run(c));
    expect(v.length - 1).toBe(223); // the last piece is the closing tail
    // verse 221 (12:13) and verse 223 (its repeat) are the same words; the repeat ends in the reading's closing cadence
    const [a, b] = [v[220], v[222]], at = [...a].findIndex((ch, i) => ch !== b[i]);
    expect(at).toBeGreaterThan(700);
    expect(a.slice(0, at)).toBe(b.slice(0, at));
    expect(b.length).toBeGreaterThan(a.length);
  });
  it('red: a golden against a neighbour melody or a neighbour line is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), s = styleOf(o, c.other);
      expect(s.name.trim(), c.k).toBe(c.other);
      expect(run(c, o, s) === golden(c.f), `${c.k} vs ${c.other}`).toBe(false);
    }
    // item 1 against the row's Reform Alt.-Standard Melody line: the same six ranges, TYPE Torah (Common Melody)
    const c1 = caseOf('1-yk-reform-alt-holiday'), n = line(c1, 'Shacharit Reform  Alt.-Standard Melody');
    expect(tabParts(n).map((t) => `${t.key}=${t.raw}`)).toEqual(c1.tabs);
    expect(run(c1, n, styleOf(n, c1.style)) === golden(c1.f)).toBe(false);
    // item 1 with the last tab unticked stops at Deu 30:16
    expect(verseEnds(run(c1, undefined, undefined, { SHISHI: false }))).toBe(22);
    // item 2 without sedrot.xml's R2 (no repeat of 12:13): 222 verse ends, not the golden
    const c2 = caseOf('2-kohelet-spiro');
    const noR2 = parseSedrot(readData('encodings/sedrot.xml').replace(/ R2="QOH12:13-12:13"/g, ''));
    const o2 = line(c2, c2.text, noR2), call2 = run(c2, o2);
    expect(o2.attr('R2') ?? null).toBeNull();
    expect(verseEnds(call2)).toBe(222);
    expect(call2 === golden(c2.f)).toBe(false);
    // the gate's own comparison goes red on a one-byte change
    const call = run(c1), g1 = golden(c1.f), flipped = call.slice(0, 30000) + (call[30000] === 'A' ? 'B' : 'A') + call.slice(30001);
    expect(report(call, g1)).toBe('byte-identical');
    expect(report(flipped, g1)).not.toBe('byte-identical');
  });
}, 600000);
