// THE b78 GATE (reference batch 78, 2026-12-10: tt-handoff/shots/b78/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b78-*). Batch 2 of the greedy verify plan (docs/verify-plan.md): eight whole readings, each in the
// melody its *-style.png shows. TT6 6.0.422 under Wine, Diaspora, All Readings, a fresh launch per capture, defaults (Accent
// blank), every tab ticked (*-top.png), toolbar Play from the first tab's w1 to the end. Each is opened from the picker row
// and line its *-picker.png shows (rowOptions); the default range 20-Nov.-2025..30-Dec.-2027 but item 7.
//   1  Acharei+K'doshim 25-Apr-2026 "Haftarah: Sephardim and Italian" (Eze 20:2-20), Schubert   48,501 B  marks 0..1261  19 verse ends
//   2  Vayeitzei 29-Nov-2025 "Haftarah: Sephardim (HOS11:7-12:12)" (Hos 11:7-12:14), Moses Gaster
//                                                                                              35,124 B  marks 0..921   19
//   3  Vayeitzei 29-Nov-2025 "Shabbat afternoon (Vayishlach)" (Gen 32:4-13 in three), Common  23,860 B  marks 0..626   10
//   4  Pesach 2-Apr-2026 "Diaspora - Day 1 (Weekday)" (Exo 12:21-51, Num 28:16-25), Moroccan (Idelsohn)
//                                                                                              72,842 B  marks 0..1830  41
//   5  P'kudei 13-Mar-2027 "Haftarah: Ashkenazim" (1Ki 7:51-8:21), Propis                       54,501 B  marks 0..1405  22
//   6  Sh'lach 13-Jun-2026 "Shabbat afternoon (Korach)" (Num 16:1-13 in three), Hungarian      26,998 B  marks 0..701   13
//   7  Tzav 19-Mar-2022 "Haftarah: Chabad" (Jer 7:21-28, 9:22-23), Common Melody               24,577 B  marks 0..635   10
//      reached from a fresh launch (clock 10-Dec-2026) by four "− year" presses: 6-Sept.-2021..16-Oct.-2023 (qa6 press 04;
//      b78-7-picker.png: the row lists "Haftarah" and "Haftarah: Chabad")
//   8  Vayikra 21-Mar-2026 "Shabbat afternoon (Tzav)" (Lev 6:1-11 in three), Common Melody     25,518 B  marks 0..665   11
// All eight were byte for byte at the first run. Results: docs/OBSERVED.md "reference batch 78".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings, type ReadingsDb } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { absFromIso } from '../../src/core/calendar/hebrew';
import { pickerRows, pickerRange, rangeAround, rangeLabel, rowOptions, openTarget, initialRow, stepYear } from '../../src/core/calendar/picker';
import type { Locale } from '../../src/core/calendar/parsha';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { DEFAULT_PREFS, resolveSelection } from '../../src/ui/store';
import { playSpan, readerChant } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const RAW = readData('readings.jsonl');
const db = parseReadings(RAW);
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const GASTER = 'Sephardic - Moses Gaster(Spanish-Portuguese)', IDELSOHN = 'Sephardic - Moroccan - (Idelsohn)';
const CM = 'Ashkenazic - Common Melody', SCHUBERT = 'Ashkenazic - Schubert', PROPIS = 'Ashkenazic - Propis';
const HUNGARIAN = 'Ashkenazic - Hungarian';
const CAPTURE_DAY = absFromIso('2026-12-10');

/** The row `label` on `iso` in `locale`, All readings, Annual: its line labels and the option `text` opens. */
function lines(iso: string, label: string, locale: Locale) {
  const c = absFromIso(iso);
  const row = pickerRows(c - 1800, c + 400, locale, 'all').find((x) => x.label === label && x.abs === c);
  if (!row) throw new Error(`no ${label} row on ${iso}`);
  const reading = sedrot.find((r) => r.name === row.reading)!;
  return { reading, items: rowOptions(row, reading, locale).groups.flatMap((g) => g.items) };
}
function line(iso: string, label: string, text: string, locale: Locale): SedrotOption {
  const { reading, items } = lines(iso, label, locale);
  const it = items.find((i) => i.label === text);
  if (!it) throw new Error(`no line ${text}`);
  const r = resolveSelection(sedrot, openTarget(reading, it)!);
  if (!r.ok) throw new Error(r.message);
  return r.option;
}

type Case = { k: string; f: string; iso: string; label: string; text: string; style: string; bytes: number;
  last: number; ends: number; sha: string; tabs: string[]; rowLines: string[] };
const CASES: Case[] = [
  { k: '1-acharei-kdoshim-sephardim', f: 'b78-1-acharei-kdoshim-sephardim-haf.txt', iso: '2026-04-25', label: "Acharei+K'doshim",
    text: 'Haftarah: Sephardim and Italian', style: SCHUBERT, bytes: 48501, last: 1261, ends: 19,
    sha: '80cea728d3b1eedc98d530ab0ac1cf8c70bca47d15d10dbbbb9406d5b806d051',
    tabs: ['R1=EZE20:2-20:20'],
    rowLines: ['Shabbat', 'Shabbat afternoon (Emor)', 'Weekday', 'Haftarah: Ashkenazim', 'Haftarah: Sephardim and Italian'] },
  { k: '2-vayeitzei-sephardim', f: 'b78-2-vayeitzei-sephardim-haf.txt', iso: '2025-11-29', label: 'Vayeitzei',
    text: 'Haftarah: Sephardim (HOS11:7-12:12)', style: GASTER, bytes: 35124, last: 921, ends: 19,
    sha: 'f121b435edf0e99d857a1792889936fce464bf1a1dc9b0f05ed3dc7b2764ada8',
    tabs: ['R1=HOS11:7-12:14'],
    rowLines: ['Shabbat', 'Shabbat afternoon (Vayishlach)', 'Weekday', 'Haftarah: Most Ashkenazim (HOS12:13-14:10)',
      'Haftarah: Some Ashkenazim (HOS12:13-14:10;JOE2:26-27)', 'Haftarah: Sephardim (HOS11:7-12:12)', 'Haftarah: Chabad (HOS11:7-12:14)'] },
  { k: '3-vayeitzei-pm', f: 'b78-3-vayeitzei-pm.txt', iso: '2025-11-29', label: 'Vayeitzei',
    text: 'Shabbat afternoon (Vayishlach)', style: CM, bytes: 23860, last: 626, ends: 10,
    sha: '9ebe512202d634fc7cb57ba7ca714c2ca1f3d5329abf870edb705f3db2527449',
    tabs: ['KOHEN=GEN32:4-32:6', 'LEVI=GEN32:7-32:9', 'SHLISHI=GEN32:10-32:13'],
    rowLines: ['Shabbat', 'Shabbat afternoon (Vayishlach)', 'Weekday', 'Haftarah: Most Ashkenazim (HOS12:13-14:10)',
      'Haftarah: Some Ashkenazim (HOS12:13-14:10;JOE2:26-27)', 'Haftarah: Sephardim (HOS11:7-12:12)', 'Haftarah: Chabad (HOS11:7-12:14)'] },
  { k: '4-pesach-day1', f: 'b78-4-pesach-day1-weekday.txt', iso: '2026-04-02', label: 'Pesach',
    text: 'Diaspora - Day 1 (Weekday)', style: IDELSOHN, bytes: 72842, last: 1830, ends: 41,
    sha: 'c0a6bbc129d28449c339a7aebcdaa524430d18d8ecb21d7f8a3357d57104a543',
    tabs: ['KOHEN=EXO12:21-12:24', 'LEVI=EXO12:25-12:28', 'SHLISHI=EXO12:29-12:36', 'REVII=EXO12:37-12:42', 'CHAMISHI=EXO12:43-12:51',
      'MAFTIR=NUM28:16-28:25'],
    // the shot shows the list's first 13 lines (it scrolls): a prefix
    rowLines: ['Diaspora - Day 1 (Weekday)', 'Diaspora - Day 2', 'Diaspora - Intermed. Day 1 (on Shabbat)', 'Diaspora - Intermed. Day 2 (on Sunday)',
      'Diaspora - Intermed. Day 3 (on Monday)', 'Diaspora - Intermed. Day 4', 'Diaspora - Day 7 (Weekday)', 'Diaspora - Day 8 (Weekday)',
      "Shabbat afternoon (Sh'mini)", 'Haftarah: Pesach Day 1', 'Haftarah: Pesach Day 2', 'Haftarah: Pesach Shabbat Chol HaMoed (Most congregations)',
      'Haftarah: Pesach Shabbat Chol HaMoed (Some - EZE36:37-37:14)'] },
  { k: '5-pkudei-ashkenazim', f: 'b78-5-pkudei-ashkenazim-haf.txt', iso: '2027-03-13', label: "P'kudei",
    text: 'Haftarah: Ashkenazim', style: PROPIS, bytes: 54501, last: 1405, ends: 22,
    sha: '6a8152a47a3cbd2fa670f7fde140187bec1113a777b4c88e85ee865992d6b8e9',
    tabs: ['R1=1KI7:51-8:21'],
    rowLines: ['Shabbat', 'Shabbat afternoon (Vayikra)', 'Weekday', 'Haftarah: Ashkenazim', 'Haftarah: Sephardim'] },
  { k: '6-shlach-pm', f: 'b78-6-shlach-pm.txt', iso: '2026-06-13', label: "Sh'lach",
    text: 'Shabbat afternoon (Korach)', style: HUNGARIAN, bytes: 26998, last: 701, ends: 13,
    sha: 'faf80557604d671f8a2f22f66dc8d043bb79dec8a9b4fe7b4d3240d2cdd63964',
    tabs: ['KOHEN=NUM16:1-16:3', 'LEVI=NUM16:4-16:7', 'SHLISHI=NUM16:8-16:13'],
    rowLines: ['Shabbat', 'Shabbat afternoon (Korach)', 'Weekday', 'Haftarah'] },
  { k: '7-tzav-chabad', f: 'b78-7-tzav-chabad-haf.txt', iso: '2022-03-19', label: 'Tzav',
    text: 'Haftarah: Chabad', style: CM, bytes: 24577, last: 635, ends: 10,
    sha: '6b3b44cd03524ca91943425716969576c34146436d449ab1bf8936c9f010a86d',
    tabs: ['R1=JER7:21-7:28', 'R2=JER9:22-9:23'],
    rowLines: ['Shabbat', "Shabbat afternoon (Sh'mini)", 'Weekday', 'Haftarah', 'Haftarah: Chabad'] },
  { k: '8-vayikra-pm', f: 'b78-8-vayikra-pm.txt', iso: '2026-03-21', label: 'Vayikra',
    text: 'Shabbat afternoon (Tzav)', style: CM, bytes: 25518, last: 665, ends: 11,
    sha: '3958137aa30ddeea4ed9ba4bf9303af57a68c7dddc7d5f63e28a1f24d710a012',
    tabs: ['KOHEN=LEV6:1-6:3', 'LEVI=LEV6:4-6:6', 'SHLISHI=LEV6:7-6:11'],
    rowLines: ['Shabbat', 'Shabbat afternoon (Tzav)', 'Weekday', 'Haftarah'] },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => line(c.iso, c.label, c.text, 'diaspora');
const styleOf = (o: SedrotOption, name: string): Style => chosenStyle(styles, styleType(o.type), name)!;
/** The toolbar's Play with nothing selected on the first tab, every tab ticked: the whole call. */
const run = (c: Case, o: SedrotOption = optOf(c), style: Style = styleOf(o, c.style), d: ReadingsDb = db) => {
  const r = readerChant(d, o, tabParts(o)[0].key, {}, playSpan({ kind: 'play' }, null, [], 0), style, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const marksOf = (s: string) => splitMarks(s).marks;
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
const verseEnds = (s: string) => (s.match(/\.\]/g) ?? []).length;
/** The picker shots cut long labels at the list's edge (and trim a trailing space): a shown line is the label or its start. */
const shownAs = (ours: string[], shot: string[]) =>
  ours.length === shot.length && ours.every((l, i) => l.trimEnd() === shot[i] || l.startsWith(shot[i]));

describe('b78: eight whole readings, each in its melody (batch 2 of the verify plan)', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = marksOf(g);
      expect([sha(g), Buffer.byteLength(g)]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k}'s row lists the lines its picker shot shows and opens the tabs its Details show`, () => {
      const ours = lines(c.iso, c.label, 'diaspora').items.map((i) => i.label);
      const shown = c.k === '4-pesach-day1' ? ours.slice(0, c.rowLines.length) : ours;
      expect(shownAs(shown, c.rowLines), ours.join(' | ')).toBe(true);
      const o = optOf(c);
      expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).toEqual(c.tabs);
      expect(styleOf(o, c.style).name.trim()).toBe(c.style.trim());
    });
    it(`BYTE GATE: ${c.k}`, () => {
      const o = run(c), g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
  }
  it('positive control: the eight goldens are eight different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('the rows around each pick in the default range from the capture day (pinned, not the clock)', () => {
    const r0 = pickerRange(CAPTURE_DAY, 0);
    expect(`${rangeLabel(r0.from)}..${rangeLabel(r0.to)}`).toBe('20-Nov.-2025..30-Dec.-2027');
    const rs = pickerRows(r0.from, r0.to, 'diaspora', 'all').map((r) => `${r.label} ${r.dates}`);
    const around = (row: string) => { const i = rs.indexOf(row); expect(i, row).toBeGreaterThan(0); return rs.slice(i - 1, i + 2); };
    expect(around("Acharei+K'doshim 25-Apr-2026")).toEqual(["Tazria+M'tzora 18-Apr-2026", "Acharei+K'doshim 25-Apr-2026", 'Emor 2-May-2026']);
    expect(around('Vayeitzei 29-Nov-2025')).toEqual(["Tol'dot 22-Nov-2025", 'Vayeitzei 29-Nov-2025', 'Vayishlach 6-Dec-2025']);
    expect(around('Pesach 2-Apr-2026 > 9-Apr-2026')).toEqual(['Tzav 28-Mar-2026', 'Pesach 2-Apr-2026 > 9-Apr-2026', "Sh'mini 11-Apr-2026"]);
    expect(around("P'kudei 13-Mar-2027")).toEqual(['Rosh Chodesh Adar II 9-Mar-2027/10-Mar-2027', "P'kudei 13-Mar-2027", 'Vayikra 20-Mar-2027']);
    expect(around("Sh'lach 13-Jun-2026")).toEqual(["B'ha'alotcha 6-Jun-2026", "Sh'lach 13-Jun-2026", 'Rosh Chodesh Tammuz 15-Jun-2026/16-Jun-2026']);
    // the row before Vayikra sits above b78-8-picker.png's first line (ours, not read off a shot)
    expect(around('Vayikra 21-Mar-2026')).toEqual(['Rosh Chodesh Nisan 19-Mar-2026', 'Vayikra 21-Mar-2026', 'Tzav 28-Mar-2026']);
  });
  it('item 7: four "− year" presses from a fresh launch on 10-Dec-2026 give 6-Sept.-2021..16-Oct.-2023, which lists Tzav 19-Mar-2022', () => {
    let centre = CAPTURE_DAY, select = CAPTURE_DAY;
    for (let k = 0; k < 4; k++) {
      const r = rangeAround(centre), rows = pickerRows(r.from, r.to, 'diaspora', 'all');
      ({ centre, select } = stepYear(centre, rows[initialRow(rows, select)], -1, 'diaspora'));
    }
    const r = rangeAround(centre);
    expect(`${rangeLabel(r.from)}..${rangeLabel(r.to)}`).toBe('6-Sept.-2021..16-Oct.-2023');
    const rs = pickerRows(r.from, r.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`);
    const i = rs.indexOf('Tzav 19-Mar-2022');
    expect(rs.slice(i - 3, i + 3)).toEqual(['Vayikra 12-Mar-2022', 'Fast of Esther 16-Mar-2022', 'Purim 17-Mar-2022', 'Tzav 19-Mar-2022',
      "Sh'mini 26-Mar-2022", 'Tazria 2-Apr-2022']);
    // control: no Tzav row in the default range lists "Haftarah: Chabad", which is why the plan found no row near today
    const r0 = pickerRange(CAPTURE_DAY, 0);
    const tzav = pickerRows(r0.from, r0.to, 'diaspora', 'all').filter((x) => x.label === 'Tzav');
    expect(tzav.length).toBeGreaterThan(0);
    for (const t of tzav) {
      const items = rowOptions(t, sedrot.find((s) => s.name === t.reading)!, 'diaspora').groups.flatMap((g) => g.items).map((x) => x.label);
      expect(items, t.dates).not.toContain('Haftarah: Chabad');
    }
  });
  it('red: a golden against a neighbour style or a neighbour line is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), other = c.style === GASTER ? CM : GASTER, s = styleOf(o, other);
      expect(s && s.name.trim(), `${other} exists`).toBe(other);
      expect(run(c, o, s) === golden(c.f), `${c.k} vs ${other}`).toBe(false);
    }
    const c2 = caseOf('2-vayeitzei-sephardim');
    expect(run(c2, line(c2.iso, c2.label, 'Haftarah: Most Ashkenazim (HOS12:13-14:10)', 'diaspora')) === golden(c2.f)).toBe(false);
    // not a red: the Sephardim line opens HOS11:7-12:14 (its Details, b78-2-picker.png), the Chabad line's verses, so the
    // whole call is the same string and the capture verifies "Chabad (HOS11:7-12:14)" too
    expect(run(c2, line(c2.iso, c2.label, 'Haftarah: Chabad (HOS11:7-12:14)', 'diaspora')) === golden(c2.f)).toBe(true);
    const c1 = caseOf('1-acharei-kdoshim-sephardim');
    expect(run(c1, line(c1.iso, c1.label, 'Haftarah: Ashkenazim', 'diaspora')) === golden(c1.f)).toBe(false);
    const c5 = caseOf('5-pkudei-ashkenazim');
    expect(run(c5, line(c5.iso, c5.label, 'Haftarah: Sephardim', 'diaspora')) === golden(c5.f)).toBe(false);
    const c7 = caseOf('7-tzav-chabad');
    expect(run(c7, line(c7.iso, c7.label, 'Haftarah', 'diaspora')) === golden(c7.f)).toBe(false);
  });
}, 300000);
