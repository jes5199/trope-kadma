// THE b86 GATE (reference batch 86, 2026-12-11: tt-handoff/shots/b86/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b86-*). Batch 6 of the greedy verify plan (docs/verify-plan.md): five whole readings, each in the
// melody its *-style.png shows. TT6 6.0.422 under Wine, Diaspora, a fresh launch per capture, defaults (Accent blank),
// every tab ticked (*-top.png), toolbar Play from the first tab's w1 to the end, each opened from the picker row and line
// its *-picker.png shows (rowOptions, Details = our tabs).
//   1  Rosh Hashanah 21-Sep-2028 "Rosh Hashanah Day 1-Standard Melody" (range +1 year: 12-Sept.-2026..21-Oct.-2028;
//      Gen 21:1-34 in five, Maftir Num 29:1-6), Moroccan (Idelsohn)                               68,074 B  marks 0..1716
//   2  Va'etchanan 25-Jul-2026 "Shabbat afternoon (Eikev)" (Deu 7:12-8:10 in three), Landau          63,401 B  marks 0..1640
//   3  Tehillim > Tehillim by Chapter > "Tehillim Chapter 28" (Ps 28:1-9, one tab), Syrian           13,606 B  marks 0..351
//   4  Rosh Hashanah 12-Sep-2026 "Haftarah Rosh Hashanah Day 1 (Alt: Nehemiah 7:72)" (Neh 7:72-8:3, 8:9-10, two tabs),
//      Weisberg                                                                                       20,695 B  marks 0..542
//   5  Vayikra 21-Mar-2026 "Shabbat" (Lev 1:1-5:26 in seven, Maftir 5:24-26), Moroccan (Idelsohn)   237,926 B  marks 0..5959
//      (the reference's recapture: its first run opened Tzav and was discarded; b86-5-picker.png shows the Vayikra row)
// Results: docs/OBSERVED.md "reference batch 86".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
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
const IDELSOHN = 'Sephardic - Moroccan - (Idelsohn)', SYRIAN = 'Sephardic - Syrian', LANDAU = 'Ashkenazic - Landau';
const WEISBERG = 'Ashkenazic - Weisberg';
const CM = 'Ashkenazic - Common Melody';
const CAPTURE_DAY = absFromIso('2026-12-11');

/** The row `label` on `iso`, Diaspora, All readings, Annual: its line labels and the option `text` opens. */
function lines(iso: string, label: string) {
  const c = absFromIso(iso);
  const row = pickerRows(c - 1200, c + 400, 'diaspora', 'all').find((x) => x.label === label && x.abs === c);
  if (!row) throw new Error(`no ${label} row on ${iso}`);
  const reading = sedrot.find((r) => r.name === row.reading)!;
  return { reading, items: rowOptions(row, reading, 'diaspora', { cycle: 0, annualMaftir: false }).groups.flatMap((g) => g.items) };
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
const line = (iso: string, label: string, text: string) => open(lines(iso, label), text);
const psalm = (text: string) => open(tLines('Tehillim by Chapter'), text);

type Case = { k: string; f: string; style: string; bytes: number; last: number; ends: number; sha: string; tabs: string[];
  pick?: { iso: string; label: string; text: string; rowLines: string[] }; psalm?: string; offset?: number };
const RH_2028_LINES = ['Rosh Hashanah Day 1-Holiday Melody', 'Rosh Hashanah Day 1-Standard Melody',
  "Rosh Hashanah-Holiday Melody (Reform Svc 2-B'reisheet)", "Rosh Hashanah-Standard Melody (Reform Svc 2-B'reisheet)",
  'Rosh Hashanah Day 2-Holiday Melody', 'Rosh Hashanah Day 2-Standard Melody', 'Rosh Hashanah Day 2-Sephardim (Standard Melody)',
  'Haftarah Rosh Hashanah Day 1', 'Haftarah Rosh Hashanah Day 1 (Alt: Nehemiah 7:72)', 'Haftarah Rosh Hashanah Day 2',
  'Haftarah: Haftarh Rosh Hashanah Day 2 (Alt: Isaiah 55:6)'];
const RH_2026_LINES = ['Shabbat Rosh Hashanah Day 1-Holiday Melody', 'Shabbat Rosh Hashanah Day 1-Standard Melody',
  "Rosh Hashanah-Holiday Melody (Reform Svc 2-B'reisheet)", "Rosh Hashanah-Standard Melody (Reform Svc 2-B'reisheet)",
  'Mincha on Shabbat - Ashkenazim (Ha\'azinu)', 'Mincha on Shabbat - Sephardim (Ha\'azinu)',
  'Rosh Hashanah Day 2-Holiday Melody', 'Rosh Hashanah Day 2-Standard Melody', 'Rosh Hashanah Day 2-Sephardim (Standard Melody)',
  'Haftarah Rosh Hashanah Day 1', 'Haftarah Rosh Hashanah Day 1 (Alt: Nehemiah 7:72)', 'Haftarah Rosh Hashanah Day 2',
  'Haftarah: Haftarh Rosh Hashanah Day 2 (Alt: Isaiah 55:6)'];
const NEH = 'Haftarah Rosh Hashanah Day 1 (Alt: Nehemiah 7:72)';
const CASES: Case[] = [
  { k: '1-rh2028', f: 'b86-1-rh2028.txt', style: IDELSOHN, bytes: 68074, last: 1716, ends: 40,
    sha: '299d44c9ec03e25fb9035b45948e5b2d67daf6bb4775b704092b41dcb48d889a',
    tabs: ['KOHEN=GEN21:1-21:4', 'LEVI=GEN21:5-21:12', 'SHLISHI=GEN21:13-21:21', 'REVII=GEN21:22-21:27', 'CHAMISHI=GEN21:28-21:34',
      'MAFTIR=NUM29:1-29:6'],
    pick: { iso: '2028-09-21', label: 'Rosh Hashanah', text: 'Rosh Hashanah Day 1-Standard Melody', rowLines: RH_2028_LINES } },
  { k: '2-eikev-mincha', f: 'b86-2-eikev-mincha.txt', style: LANDAU, bytes: 63401, last: 1640, ends: 25,
    sha: 'ef7df5a272f6f91e79bc6cc8de8572d5cb82d4903422ae54fc81fecceb00f2b5',
    tabs: ['KOHEN=DEU7:12-7:21', 'LEVI=DEU7:22-8:3', 'SHLISHI=DEU8:4-8:10'],
    pick: { iso: '2026-07-25', label: "Va'etchanan", text: 'Shabbat afternoon (Eikev)',
      rowLines: ['Shabbat', 'Shabbat afternoon (Eikev)', 'Weekday', 'Haftarah'] } },
  { k: '3-ps28', f: 'b86-3-ps28.txt', style: SYRIAN, bytes: 13606, last: 351, ends: 9,
    sha: 'f20054fb22d4f634c8e6195463e13c4829986413bdd4d5a548dde923f67ae2a8',
    tabs: ['R1=PSA28:1-28:9'], psalm: 'Tehillim Chapter 28' },
  { k: '4-rh-neh', f: 'b86-4-rh-neh.txt', style: WEISBERG, bytes: 20695, last: 542, ends: 6,
    sha: '430b7b862753aef072492314e41f7790c9818d15cb7007540819e7aa75ccc0bf',
    tabs: ['R1=NEH7:72-8:3', 'R2=NEH8:9-8:10'],
    pick: { iso: '2026-09-12', label: 'Rosh Hashanah', text: NEH, rowLines: RH_2026_LINES } },
  { k: '5-vayikra', f: 'b86-5-vayikra.txt', style: IDELSOHN, bytes: 237926, last: 5959, ends: 114,
    sha: 'bd1286def6b13a096c613ca1f71729d073003ddbd7ae09c16ad201ace9ccecf6',
    tabs: ['KOHEN=LEV1:1-1:13', 'LEVI=LEV1:14-2:6', 'SHLISHI=LEV2:7-2:16', 'REVII=LEV3:1-3:17', 'CHAMISHI=LEV4:1-4:26',
      'SHISHI=LEV4:27-5:10', 'SHVII=LEV5:11-5:26', 'MAFTIR=LEV5:24-5:26'],
    pick: { iso: '2026-03-21', label: 'Vayikra', text: 'Shabbat',
      rowLines: ['Shabbat', 'Shabbat afternoon (Tzav)', 'Weekday', 'Haftarah'] } },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => (c.pick ? line(c.pick.iso, c.pick.label, c.pick.text) : psalm(c.psalm!));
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

describe('b86: five whole readings, each in its melody (batch 6 of the verify plan)', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k} opens the tabs its Details show${c.pick ? ', from a row listing exactly the lines its picker shot shows' : ''}`, () => {
      if (c.pick) expect(lines(c.pick.iso, c.pick.label).items.map((i) => i.label)).toEqual(c.pick.rowLines);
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
  it('positive control: the five goldens are five different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('item 3: Tehillim by Chapter lists Chapters 28..41 in order (b86-3-picker.png)', () => {
    const ls = tLines('Tehillim by Chapter').items.map((i) => i.label);
    const i = ls.indexOf('Tehillim Chapter 28');
    expect(ls.slice(i, i + 14)).toEqual(Array.from({ length: 14 }, (_, k) => `Tehillim Chapter ${28 + k}`));
  });
  it('the range and rows each pick was made in, from the capture day (pinned, not the clock)', () => {
    const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
    const r0 = pickerRange(CAPTURE_DAY, 0), r1 = pickerRange(CAPTURE_DAY, 1);
    expect(lab(r0)).toBe('21-Nov.-2025..31-Dec.-2027');
    expect(lab(r1)).toBe('12-Sept.-2026..21-Oct.-2028');
    const rowsOf = (r: { from: number; to: number }) => pickerRows(r.from, r.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`);
    const around = (rs: string[], row: string) => { const i = rs.indexOf(row); expect(i, row).toBeGreaterThan(0); return rs.slice(i - 1, i + 2); };
    const rs0 = rowsOf(r0), rs1 = rowsOf(r1);
    expect(around(rs1, 'Rosh Hashanah 21-Sep-2028/22-Sep-2028')).toEqual(['Nitzavim+Vayeilech 16-Sep-2028', 'Rosh Hashanah 21-Sep-2028/22-Sep-2028', 'Ha\'azinu 23-Sep-2028']);
    expect(around(rs0, "Va'etchanan 25-Jul-2026")).toEqual(['Tisha B\'Av 23-Jul-2026', "Va'etchanan 25-Jul-2026", 'Eikev 1-Aug-2026']);
    expect(around(rs0, 'Rosh Hashanah 12-Sep-2026/13-Sep-2026')).toEqual(['Nitzavim+Vayeilech 5-Sep-2026', 'Rosh Hashanah 12-Sep-2026/13-Sep-2026', 'Fast of Gedalia 14-Sep-2026']);
    expect(around(rs0, 'Vayikra 21-Mar-2026')).toEqual(['Rosh Chodesh Nisan 19-Mar-2026', 'Vayikra 21-Mar-2026', 'Tzav 28-Mar-2026']);
  });
  it('red: a golden against a neighbour melody or a neighbour line is not byte-identical', () => {
    for (const c of CASES) {
      if (c.psalm) continue;
      const o = optOf(c), s = styleOf(o, CM);
      expect(s && s.name.trim(), `${CM} exists`).toBe(CM);
      expect(run(c, o, s) === golden(c.f), `${c.k} vs ${CM}`).toBe(false);
    }
    const neighbours: Array<[string, string, string, string]> = [
      ['1-rh2028', '2028-09-21', 'Rosh Hashanah', 'Rosh Hashanah Day 2-Standard Melody'],
      ['2-eikev-mincha', '2026-07-25', "Va'etchanan", 'Weekday'],
      ['4-rh-neh', '2026-09-12', 'Rosh Hashanah', 'Haftarah Rosh Hashanah Day 1'],
      ['5-vayikra', '2026-03-21', 'Vayikra', 'Weekday'],
    ];
    for (const [k, iso, label, text] of neighbours) {
      const c = caseOf(k);
      expect(run(c, line(iso, label, text), styleOf(optOf(c), c.style)) === golden(c.f), `${k} vs ${text}`).toBe(false);
    }
    // the Day 1-Holiday line reads the same tabs and differs only in its default melody: in Moroccan its call IS item 1's
    const c1 = caseOf('1-rh2028');
    expect(run(c1, line('2028-09-21', 'Rosh Hashanah', 'Rosh Hashanah Day 1-Holiday Melody'), styleOf(optOf(c1), IDELSOHN)) === golden(c1.f)).toBe(true);
    const c3 = caseOf('3-ps28'), o27 = psalm('Tehillim Chapter 27');
    expect(run(c3, o27, styleOf(o27, SYRIAN)) === golden(c3.f)).toBe(false);
  });
}, 600000);
