// THE b94 GATE (reference batch 94, 2026-12-11: tt-handoff/shots/b94/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b94-*). The greedy verify plan (docs/verify-plan.md): four whole readings, each in the melody its
// *-style.png shows. TT6 6.0.422 under Wine, Diaspora, the default range, a fresh launch per capture, defaults (Accent
// blank), every tab ticked (*-top.png), toolbar Play from the first tab's w1 to the end. Each reading is opened from the
// picker row and line its *-picker.png shows (rowOptions, Details = our tabs), one speak call.
//   1  Vayeira 31-Oct-2026 "Haftarah: Most Ashkenazim" (2Ki 4:1-37), Moses Gaster                       87,628 B  marks 0..2261
//   2  Rosh Hashanah 12-Sep-2026/13-Sep-2026 "Haftarah Rosh Hashanah Day 2" (Jer 31:1-19), Common       42,387 B  marks 0..1103
//   3  B'shalach 31-Jan-2026 "Haftarah: Ashkenazim" (Jud 4:4-5:31), Common Melody                       115,083 B  marks 0..2944
//   4  Chayei Sarah 7-Nov-2026 "Shabbat" (Gen 23:1-25:18 in seven, Maftir 25:16-18), Moroccan (Idelsohn) 200,810 B  marks 0..5039
// Results: docs/OBSERVED.md "reference batch 94".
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
const IDELSOHN = 'Sephardic - Moroccan - (Idelsohn)', CM = 'Ashkenazic - Common Melody';
const GASTER = 'Sephardic - Moses Gaster(Spanish-Portuguese)';
const CAPTURE_DAY = absFromIso('2026-12-11');

/** The row `label` on `iso`, Diaspora, All readings, Annual cycle: its line labels. */
function lines(iso: string, label: string) {
  const c = absFromIso(iso);
  const row = pickerRows(c - 1200, c + 400, 'diaspora', 'all').find((x) => x.label === label && x.abs === c);
  if (!row) throw new Error(`no ${label} row on ${iso}`);
  const reading = sedrot.find((r) => r.name === row.reading)!;
  return { reading, items: rowOptions(row, reading, 'diaspora', { cycle: 0, annualMaftir: false }).groups.flatMap((g) => g.items) };
}
function line(iso: string, label: string, text: string): SedrotOption {
  const l = lines(iso, label), it = l.items.find((i) => i.label === text);
  if (!it) throw new Error(`no line ${text}`);
  const r = resolveSelection(sedrot, openTarget(l.reading, it)!);
  if (!r.ok) throw new Error(r.message);
  return r.option;
}

type Case = { k: string; f: string; style: string; bytes: number; last: number; ends: number; sha: string; tabs: string[];
  iso: string; label: string; text: string; /** the lines the shot shows, from the list's top (item 2's is scrolled: a prefix) */ rowLines: string[];
  neighbour: string };
const CASES: Case[] = [
  { k: '1-vayeira-haf-gaster', f: 'b94-1-vayeira-haf-gaster.txt', style: GASTER, bytes: 87628, last: 2261, ends: 37, sha: '3e53753d491c15adb6668e07a21b4f65d3291597b8a572976798e15afa31749c',
    tabs: ['R1=2KI4:1-4:37'], iso: '2026-10-31', label: 'Vayeira', text: 'Haftarah: Most Ashkenazim',
    rowLines: ['Shabbat', 'Shabbat afternoon (Chayei Sarah)', 'Weekday', 'Haftarah: Most Ashkenazim', 'Haftarah: Sephardim and Frankfurt a.M.'],
    neighbour: 'Haftarah: Sephardim and Frankfurt a.M.' },
  { k: '2-rh2-haf', f: 'b94-2-rh2-haf.txt', style: CM, bytes: 42387, last: 1103, ends: 19, sha: 'c2ace1f0827623e92751b88208994a6133c9fc45bfdecd11d025e0d67e43cac3',
    tabs: ['R1=JER31:1-31:19'], iso: '2026-09-12', label: 'Rosh Hashanah', text: 'Haftarah Rosh Hashanah Day 2',
    rowLines: ['Shabbat Rosh Hashanah Day 1-Holiday Melody', 'Shabbat Rosh Hashanah Day 1-Standard Melody',
      "Rosh Hashanah-Holiday Melody (Reform Svc 2-B'reisheet)", "Rosh Hashanah-Standard Melody (Reform Svc 2-B'reisheet)",
      "Mincha on Shabbat - Ashkenazim (Ha'azinu)", "Mincha on Shabbat - Sephardim (Ha'azinu)", 'Rosh Hashanah Day 2-Holiday Melody',
      'Rosh Hashanah Day 2-Standard Melody', 'Rosh Hashanah Day 2-Sephardim (Standard Melody)', 'Haftarah Rosh Hashanah Day 1',
      'Haftarah Rosh Hashanah Day 1 (Alt: Nehemiah 7:72)', 'Haftarah Rosh Hashanah Day 2'],
    neighbour: 'Haftarah Rosh Hashanah Day 1' },
  { k: '3-bshalach-haf-ashk', f: 'b94-3-bshalach-haf-ashk.txt', style: CM, bytes: 115083, last: 2944, ends: 52, sha: '246286e41455a993caf7d0e11d99e5c76f40a01e533dc13093432526c40be961',
    tabs: ['R1=JUD4:4-5:31'], iso: '2026-01-31', label: "B'shalach", text: 'Haftarah: Ashkenazim',
    rowLines: ['Shabbat', 'Shabbat afternoon (Yitro)', 'Weekday', 'Haftarah: Ashkenazim', 'Haftarah: Sephardim'], neighbour: 'Haftarah: Sephardim' },
  { k: '4-chayeisarah-shabbat', f: 'b94-4-chayeisarah-shabbat.txt', style: IDELSOHN, bytes: 200810, last: 5039, ends: 108, sha: '18b9bd6da0c068b75c3f9852e196391aff2536bda030621e078ffcd591c1f3d0',
    tabs: ['KOHEN=GEN23:1-23:16', 'LEVI=GEN23:17-24:9', 'SHLISHI=GEN24:10-24:26', 'REVII=GEN24:27-24:52', 'CHAMISHI=GEN24:53-24:67',
      'SHISHI=GEN25:1-25:11', 'SHVII=GEN25:12-25:18', 'MAFTIR=GEN25:16-25:18'], iso: '2026-11-07', label: 'Chayei Sarah', text: 'Shabbat',
    rowLines: ['Shabbat', "Shabbat afternoon (Tol'dot)", 'Weekday', 'Haftarah'], neighbour: 'Weekday' },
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
const body = (m: string) => m.replace(/^\[:index mark \d+\]/, '');

describe('b94: four whole readings, each in its melody (the greedy verify plan)', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k} opens the tabs its Details show, from a row listing the lines its picker shot shows`, () => {
      expect(lines(c.iso, c.label).items.map((i) => i.label).slice(0, c.rowLines.length)).toEqual(c.rowLines);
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
  it("items 1, 3 and 4: the Vayeira, B'shalach and Chayei Sarah lists are exactly the lines their shots show", () => {
    for (const k of ['1-vayeira-haf-gaster', '3-bshalach-haf-ashk', '4-chayeisarah-shabbat']) {
      const c = caseOf(k);
      expect(lines(c.iso, c.label).items.map((i) => i.label), k).toEqual(c.rowLines);
    }
  });
  it('positive control: the four goldens are four different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('the range and rows each pick was made in, from the capture day (pinned, not the clock)', () => {
    const r0 = pickerRange(CAPTURE_DAY, 0);
    expect(`${rangeLabel(r0.from)}..${rangeLabel(r0.to)}`).toBe('21-Nov.-2025..31-Dec.-2027');
    const rs = pickerRows(r0.from, r0.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`);
    const around = (row: string) => { const i = rs.indexOf(row); expect(i, row).toBeGreaterThan(0); return rs.slice(i - 1, i + 2); };
    expect(around('Vayeira 31-Oct-2026')).toEqual(["Lech L'cha 24-Oct-2026", 'Vayeira 31-Oct-2026', 'Chayei Sarah 7-Nov-2026']);
    expect(around('Rosh Hashanah 12-Sep-2026/13-Sep-2026')).toEqual(['Nitzavim+Vayeilech 5-Sep-2026', 'Rosh Hashanah 12-Sep-2026/13-Sep-2026', 'Fast of Gedalia 14-Sep-2026']);
    expect(around("B'shalach 31-Jan-2026")).toEqual(['Bo 24-Jan-2026', "B'shalach 31-Jan-2026", 'Yitro 7-Feb-2026']);
    expect(around('Chayei Sarah 7-Nov-2026')).toEqual(['Vayeira 31-Oct-2026', 'Chayei Sarah 7-Nov-2026', 'Rosh Chodesh Kislev 10-Nov-2026/11-Nov-2026']);
  });
  it('red: a golden against a neighbour melody or a neighbour line is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), other = c.style === CM ? 'Ashkenazic - Chabad' : CM, s = styleOf(o, other);
      expect(s.name.trim(), c.k).toBe(other);
      expect(run(c, o, s) === golden(c.f), `${c.k} vs ${other}`).toBe(false);
      const n = line(c.iso, c.label, c.neighbour);
      expect(run(c, n, styleOf(n, c.style)) === golden(c.f), `${c.k} vs ${c.neighbour}`).toBe(false);
    }
    // the gate's own comparison goes red on a one-byte change
    const c2 = caseOf('2-rh2-haf'), call = run(c2), g2 = golden(c2.f), flipped = call.slice(0, 3000) + (call[3000] === 'A' ? 'B' : 'A') + call.slice(3001);
    expect(report(call, g2)).toBe('byte-identical');
    expect(report(flipped, g2)).not.toBe('byte-identical');
  });
}, 600000);

