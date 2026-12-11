// THE b84 GATE (reference batch 84, 2026-12-11: tt-handoff/shots/b84/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b84-*). Batch 4 of the greedy verify plan (docs/verify-plan.md): seven whole readings, each in the
// melody its *-style.png shows. TT6 6.0.422 under Wine, Diaspora, a fresh launch per capture, defaults (Accent blank),
// every tab ticked (*-top.png), toolbar Play from the first tab's w1 to the end. Each catalogue reading is opened from the
// picker row, range, cycle and line its *-picker.png shows (rowOptions, Details = our tabs); item 7 from the Custom reading
// dialog.
//   1  Tazria+M'tzora 29-Apr-2028, range +1 year (12-Sept.-2026..21-Oct.-2028), cycle "Triennial reading - year 3",
//      "Shabbat Triennial year 3" (Lev 14:33-15:33 in seven, Maftir 15:31-33), Moroccan (Idelsohn)
//                                                                                                 111,006 B  marks 0..2782  61 verse ends
//   2  Chayei Sarah 7-Nov-2026 "Shabbat afternoon (Tol'dot)" (Gen 25:19-26:5 in three), Common Melody 43,378 B  marks 0..1128  21
//   3  Pesach 2-Apr-2026 > 9-Apr-2026 "Diaspora - Intermed. Day 4" (Num 9:1-14 in three, Num 28:19-25), Common Melody
//                                                                                                  46,143 B  marks 0..1206  21
//   4  Rosh Hashanah 12-Sep-2026/13-Sep-2026 "Rosh Hashanah Day 2-Standard Melody" (Gen 22 in five, Maftir Num 29:1-6),
//      Moroccan (Idelsohn)                                                                         60,044 B  marks 0..1518  30
//      (Day 1 is a Shabbat: the list opens with two "Shabbat Rosh Hashanah Day 1-..." lines and has two "Mincha on Shabbat"
//      lines; Day 2-Standard is the EIGHTH line)
//   5  Yom Kippur 21-Sep-2026 "Haftarah: Shacharit" (Isa 57:14-58:14), Syrian - Halab (Aleppo)     45,907 B  marks 0..1172  22
//   6  Tehillim > Tehillim by Chapter > "Tehillim Chapter 138" (Ps 138:1-8, one tab), Syrian      10,495 B  marks 0..267   8
//   7  Custom reading, type Torah, Rishon = EXO23:24-23:26, nothing else (b84-7-dialog.png), Common Melody
//                                                                                                   6,201 B  marks 0..159   3
// Results: docs/OBSERVED.md "reference batch 84".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { absFromIso } from '../../src/core/calendar/hebrew';
import { pickerRows, pickerRange, rangeLabel, rowOptions, openTarget, type Cycle } from '../../src/core/calendar/picker';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { customCatalog, openedName } from '../../src/core/custom/custom';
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
const CM = 'Ashkenazic - Common Melody', SYRIAN = 'Sephardic - Syrian', ALEPPO = 'Sephardic - Syrian - Halab (Aleppo)';
const CAPTURE_DAY = absFromIso('2026-12-11');

/** The row `label` on `iso`, Diaspora, All readings, the cycle dropdown on `cycle`: its line labels and the option `text` opens. */
function lines(iso: string, label: string, cycle: Cycle = 0) {
  const c = absFromIso(iso);
  const row = pickerRows(c - 1200, c + 400, 'diaspora', 'all').find((x) => x.label === label && x.abs === c);
  if (!row) throw new Error(`no ${label} row on ${iso}`);
  const reading = sedrot.find((r) => r.name === row.reading)!;
  return { reading, items: rowOptions(row, reading, 'diaspora', { cycle, annualMaftir: false }).groups.flatMap((g) => g.items) };
}
/** Tehillim only: the row `label`, its lines. */
function tLines(label: string) {
  const row = pickerRows(CAPTURE_DAY - 400, CAPTURE_DAY + 400, 'diaspora', 'tehillim').find((x) => x.label === label);
  if (!row) throw new Error(`no ${label} row`);
  const reading = sedrot.find((r) => r.name === row.reading)!;
  return { reading, items: rowOptions(row, reading, 'diaspora', { cycle: 0, annualMaftir: false }).groups.flatMap((g) => g.items) };
}
function open(l: ReturnType<typeof lines>, text: string): SedrotOption {
  const it = l.items.find((i) => i.label === text);
  if (!it) throw new Error(`no line ${text}`);
  const r = resolveSelection(sedrot, openTarget(l.reading, it)!);
  if (!r.ok) throw new Error(r.message);
  return r.option;
}
const line = (iso: string, label: string, text: string, cycle: Cycle = 0) => open(lines(iso, label, cycle), text);
const psalm = (text: string) => open(tLines('Tehillim by Chapter'), text);
/** The classic Custom readings form's Open, unnamed, type Torah, only Rishon set (b84-7-dialog.png). */
const custom = (range: string): SedrotOption =>
  customCatalog([openedName({ name: '', type: 'torah', slots: { KOHEN: range } })], db)[0].options[0];

/** rowLines: the lines the shot shows, from `from` (0 unless the list is scrolled), a cut line matching its start. */
type Case = { k: string; f: string; style: string; bytes: number; last: number; ends: number; sha: string; tabs: string[];
  pick?: { iso: string; label: string; text: string; cycle: Cycle; rowLines: string[]; from?: number; more?: boolean }; psalm?: string; range?: string };
const CASES: Case[] = [
  { k: '1-tazria-mtzora-tri3', f: 'b84-1-tazria-mtzora-tri3.txt', style: IDELSOHN, bytes: 111006, last: 2782, ends: 61,
    sha: '16725bbf75e96d077745be537c813eeedb6c6c4215f191d39dadd7068814d0d5',
    tabs: ['KOHEN=LEV14:33-14:38', 'LEVI=LEV14:39-14:47', 'SHLISHI=LEV14:48-14:53', 'REVII=LEV14:54-15:7', 'CHAMISHI=LEV15:8-15:15',
      'SHISHI=LEV15:16-15:28', 'SHVII=LEV15:29-15:33', 'MAFTIR=LEV15:31-15:33'],
    pick: { iso: '2028-04-29', label: "Tazria+M'tzora", text: 'Shabbat Triennial year 3', cycle: 3,
      rowLines: ['Shabbat Triennial year 3', 'Shabbat afternoon (Acharei)', 'Weekday', 'Haftarah'] } },
  { k: '2-chayei-pm', f: 'b84-2-chayei-pm.txt', style: CM, bytes: 43378, last: 1128, ends: 21,
    sha: 'b897a4eac4c416425794954478e6957146bb7d30d1d2e71fbc65bf03f8a6e032',
    tabs: ['KOHEN=GEN25:19-25:22', 'LEVI=GEN25:23-25:26', 'SHLISHI=GEN25:27-26:5'],
    pick: { iso: '2026-11-07', label: 'Chayei Sarah', text: "Shabbat afternoon (Tol'dot)", cycle: 0,
      rowLines: ['Shabbat', "Shabbat afternoon (Tol'dot)", 'Weekday', 'Haftarah'] } },
  { k: '3-pesach-int4', f: 'b84-3-pesach-int4.txt', style: CM, bytes: 46143, last: 1206, ends: 21,
    sha: '4ac16e69144678d4c389e2b75c5fc045cc9266ff66f6d16ce594dd1edd1b276f',
    tabs: ['KOHEN=NUM9:1-9:5', 'LEVI=NUM9:6-9:8', 'SHLISHI=NUM9:9-9:14', 'REVII=NUM28:19-28:25'],
    pick: { iso: '2026-04-02', label: 'Pesach', text: 'Diaspora - Intermed. Day 4', cycle: 0, more: true,
      rowLines: ['Diaspora - Day 1 (Weekday)', 'Diaspora - Day 2', 'Diaspora - Intermed. Day 1 (on Shabbat)', 'Diaspora - Intermed. Day 2 (on Sunday)',
        'Diaspora - Intermed. Day 3 (on Monday)', 'Diaspora - Intermed. Day 4', 'Diaspora - Day 7 (Weekday)', 'Diaspora - Day 8 (Weekday)',
        "Shabbat afternoon (Sh'mini)", 'Haftarah: Pesach Day 1', 'Haftarah: Pesach Day 2', 'Haftarah: Pesach Shabbat Chol HaMoed (Most congregations)',
        'Haftarah: Pesach Shabbat Chol HaMoed (Some - EZE36:37-37:14)'] } },
  { k: '4-rh-d2', f: 'b84-4-rh-d2.txt', style: IDELSOHN, bytes: 60044, last: 1518, ends: 30,
    sha: '267cf8247a5d1c891dfa4ab39d175e991f5cca333a56701d4bfbab99c1f29798',
    tabs: ['KOHEN=GEN22:1-22:3', 'LEVI=GEN22:4-22:8', 'SHLISHI=GEN22:9-22:14', 'REVII=GEN22:15-22:19', 'CHAMISHI=GEN22:20-22:24', 'MAFTIR=NUM29:1-29:6'],
    pick: { iso: '2026-09-12', label: 'Rosh Hashanah', text: 'Rosh Hashanah Day 2-Standard Melody', cycle: 0, more: true,
      rowLines: ['Shabbat Rosh Hashanah Day 1-Holiday Melody', 'Shabbat Rosh Hashanah Day 1-Standard Melody',
        "Rosh Hashanah-Holiday Melody (Reform Svc 2-B'reisheet)", "Rosh Hashanah-Standard Melody (Reform Svc 2-B'reisheet)",
        "Mincha on Shabbat - Ashkenazim (Ha'azinu)", "Mincha on Shabbat - Sephardim (Ha'azinu)",
        'Rosh Hashanah Day 2-Holiday Melody', 'Rosh Hashanah Day 2-Standard Melody', 'Rosh Hashanah Day 2-Sephardim (Standard Melody)',
        'Haftarah Rosh Hashanah Day 1', 'Haftarah Rosh Hashanah Day 1 (Alt: Nehemiah 7:72)', 'Haftarah Rosh Hashanah Day 2',
        'Haftarah: Haftarh Rosh Hashanah Day 2 (Alt: Isaiah 55:6)'] } },
  { k: '5-yk-haf', f: 'b84-5-yk-haf.txt', style: ALEPPO, bytes: 45907, last: 1172, ends: 22,
    sha: '7fdc997b458399ceac44cae73296c3ec0a703b53dd67774208f202b6db515816',
    tabs: ['R1=ISA57:14-58:14'],
    // the list is scrolled to its end: the shot shows its last twelve lines
    pick: { iso: '2026-09-21', label: 'Yom Kippur', text: 'Haftarah: Shacharit', cycle: 0, from: -12,
      rowLines: ['Minchah-Standard Melody (Many Congregations)', 'Minchah-Standard Melody - Some Sephardim', 'Minchah-Holiday Melody (Some Congregations)',
        'Minchah-Standard Melody (Alt. Harlow Machzor and Lev Shalem)', 'Minchah-Standard Melody (Alt. Machzor Hadash)',
        'Minchah-Standard Melody (Mishk. Hanefesh)', 'Minchah-Standard Melody (Alt. Mishk. Hanefesh)', 'Minchah (Alt. Gates of Rep. Std Melody)',
        'Minchah (Alt. Gates of Rep. Holiday Melody)', 'Haftarah: Shacharit', 'Haftarah: Shacharit - Alternate', 'Haftarah: Minchah (Jonah)'] } },
  { k: '6-ps138', f: 'b84-6-ps138.txt', style: SYRIAN, bytes: 10495, last: 267, ends: 8,
    sha: 'b60aa87a98ca85c7ef926a8197870a977be8c16a5a63576c12751680f68b6927',
    tabs: ['R1=PSA138:1-138:8'], psalm: 'Tehillim Chapter 138' },
  { k: '7-custom-exo23', f: 'b84-7-custom-exo23.txt', style: CM, bytes: 6201, last: 159, ends: 3,
    sha: 'd026b384d3a33b4e4fcefe12f606c1b30c886c052a18daf1e5b4c310b9c4e88a',
    tabs: ['KOHEN=EXO23:24-23:26'], range: 'EXO23:24-23:26' },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => (c.pick ? line(c.pick.iso, c.pick.label, c.pick.text, c.pick.cycle) : c.psalm ? psalm(c.psalm) : custom(c.range!));
const styleOf = (o: SedrotOption, name: string): Style => chosenStyle(styles, styleType(o.type), name)!;
/** The toolbar's Play with nothing selected on the first tab, every tab ticked: the whole call. */
const run = (c: Case, o: SedrotOption = optOf(c), style: Style = styleOf(o, c.style), d = db) => {
  const r = readerChant(d, o, tabParts(o)[0].key, {}, playSpan({ kind: 'play' }, null, [], 0), style, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
const verseEnds = (s: string) => (s.match(/\.\]/g) ?? []).length;
/** The lines a shot shows: ours from `from` (negative: from the end), the shot's count of them (all, unless `more`). */
function shown(ours: string[], p: NonNullable<Case['pick']>) {
  const from = p.from ?? 0, part = ours.slice(from < 0 ? ours.length + from : from);
  if (!p.more && part.length !== p.rowLines.length) return false;
  return p.rowLines.every((l, i) => part[i] === l || (part[i] ?? '').startsWith(l));
}

describe('b84: seven whole readings, each in its melody (batch 4 of the verify plan)', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k} opens the tabs its Details show${c.pick ? ', from a row listing the lines its picker shot shows' : ''}`, () => {
      if (c.pick) {
        const ours = lines(c.pick.iso, c.pick.label, c.pick.cycle).items.map((i) => i.label);
        expect(shown(ours, c.pick), ours.join(' | ')).toBe(true);
      }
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
  it('positive control: the seven goldens are seven different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('item 4: Rosh Hashanah 2026 (Day 1 a Shabbat) lists nine Torah lines exactly as b84-4-picker.png, Day 2-Standard the EIGHTH', () => {
    const ls = lines('2026-09-12', 'Rosh Hashanah').items.map((i) => i.label);
    expect(ls.slice(0, 9)).toEqual(caseOf('4-rh-d2').pick!.rowLines.slice(0, 9));
    expect(ls.indexOf('Rosh Hashanah Day 2-Standard Melody')).toBe(7);
    expect(ls.filter((l) => /^Mincha on Shabbat/.test(l))).toHaveLength(2);
  });
  it('item 4 control: Rosh Hashanah 2022 (Mon/Tue) lists no Shabbat line, and its Day 2-Standard is the same call; red: Day 1-Standard (Gen 21) is not', () => {
    const ls = lines('2022-09-26', 'Rosh Hashanah').items.map((i) => i.label);
    expect(ls.filter((l) => /Shabbat/.test(l))).toEqual([]);
    const c = caseOf('4-rh-d2'), s = styleOf(optOf(c), IDELSOHN);
    expect(run(c, line('2022-09-26', 'Rosh Hashanah', 'Rosh Hashanah Day 2-Standard Melody'), s) === golden(c.f)).toBe(true);
    expect(run(c, line('2026-09-12', 'Rosh Hashanah', 'Shabbat Rosh Hashanah Day 1-Standard Melody'), s) === golden(c.f)).toBe(false);
  });
  it('item 6: Tehillim by Chapter lists Chapter 138 after 137 (b84-6-picker.png)', () => {
    const ls = tLines('Tehillim by Chapter').items.map((i) => i.label), i = ls.indexOf('Tehillim Chapter 138');
    expect(ls.slice(i - 2, i + 12)).toEqual(Array.from({ length: 14 }, (_, k) => `Tehillim Chapter ${136 + k}`));
  });
  it('the ranges and rows each pick was made in, from the capture day (pinned, not the clock)', () => {
    const lab = (off: number) => { const r = pickerRange(CAPTURE_DAY, off); return `${rangeLabel(r.from)}..${rangeLabel(r.to)}`; };
    expect([lab(0), lab(1)]).toEqual(['21-Nov.-2025..31-Dec.-2027', '12-Sept.-2026..21-Oct.-2028']);
    const rowsAt = (off: number) => { const r = pickerRange(CAPTURE_DAY, off); return pickerRows(r.from, r.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`); };
    const around = (off: number, row: string) => { const rs = rowsAt(off), i = rs.indexOf(row); expect(i, row).toBeGreaterThan(0); return rs.slice(i - 1, i + 2); };
    expect(around(1, "Tazria+M'tzora 29-Apr-2028")).toEqual(['Rosh Chodesh Iyyar 26-Apr-2028/27-Apr-2028', "Tazria+M'tzora 29-Apr-2028", "Acharei+K'doshim 6-May-2028"]);
    expect(around(0, 'Chayei Sarah 7-Nov-2026')).toEqual(['Vayeira 31-Oct-2026', 'Chayei Sarah 7-Nov-2026', 'Rosh Chodesh Kislev 10-Nov-2026/11-Nov-2026']);
    expect(around(0, 'Pesach 2-Apr-2026 > 9-Apr-2026')).toEqual(['Tzav 28-Mar-2026', 'Pesach 2-Apr-2026 > 9-Apr-2026', "Sh'mini 11-Apr-2026"]);
    expect(around(0, 'Rosh Hashanah 12-Sep-2026/13-Sep-2026')).toEqual(['Nitzavim+Vayeilech 5-Sep-2026', 'Rosh Hashanah 12-Sep-2026/13-Sep-2026', 'Fast of Gedalia 14-Sep-2026']);
    expect(around(0, 'Yom Kippur 21-Sep-2026')).toEqual(["Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026', "V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026"]);
  });
  it('red: a golden against a neighbour style or a neighbour line is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), other = c.style === CM ? GASTER : c.psalm ? null : CM;
      if (!other) continue;
      const s = styleOf(o, other);
      expect(s && s.name.trim(), `${other} exists`).toBe(other);
      expect(run(c, o, s) === golden(c.f), `${c.k} vs ${other}`).toBe(false);
    }
    const c1 = caseOf('1-tazria-mtzora-tri3');
    expect(run(c1, line('2028-04-29', "Tazria+M'tzora", 'Shabbat Triennial year 2', 2), styleOf(optOf(c1), IDELSOHN)) === golden(c1.f)).toBe(false);
    for (const [k, iso, label, text] of [['2-chayei-pm', '2026-11-07', 'Chayei Sarah', 'Weekday'], ['3-pesach-int4', '2026-04-02', 'Pesach', 'Diaspora - Intermed. Day 3 (on Monday)'],
      ['5-yk-haf', '2026-09-21', 'Yom Kippur', 'Haftarah: Shacharit - Alternate']] as const) {
      const c = caseOf(k);
      expect(run(c, line(iso, label, text), styleOf(optOf(c), c.style)) === golden(c.f), `${k} vs ${text}`).toBe(false);
    }
    const c6 = caseOf('6-ps138'), o137 = psalm('Tehillim Chapter 137');
    expect(run(c6, o137, styleOf(o137, SYRIAN)) === golden(c6.f)).toBe(false);
    const c7 = caseOf('7-custom-exo23');
    expect(run(c7, custom('EXO23:25-23:26'), styleOf(optOf(c7), CM)) === golden(c7.f)).toBe(false);
  });
}, 600000);
