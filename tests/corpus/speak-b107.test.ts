// THE b107 GATE (reference batch 107, 2026-12-11: tt-handoff/shots/b107/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b107-*). The greedy verify plan (docs/verify-plan.md): three whole readings, each in the melody its
// *-style.png shows. TT6 6.0.422 under Wine, Diaspora, the default range, a fresh launch per capture, defaults (Accent
// blank), every tab ticked (*-top.png), toolbar Play from the first tab's w1 to the end. Each reading is opened from the
// picker row and line its *-picker.png shows (rowOptions, Details = our tabs), one speak call.
//   1  Sh'lach 13-Jun-2026 "Haftarah" (Jos 2:1-24), Common Melody                                        63,073 B  marks 0..1626
//   2  Shavuot 22-May-2026/23-May-2026 "Haftarah Day 1" (Eze 1:1-28, 3:12), Common Melody                62,671 B  marks 0..1609
//   3  Noach 17-Oct-2026 "Shabbat" (Gen 6:9-11:32 in seven, Maftir 11:29-32), Moroccan (Idelsohn)         261,055 B  marks 0..6547
// Results: docs/OBSERVED.md "reference batch 107".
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
const IDELSOHN = 'Sephardic - Moroccan - (Idelsohn)', CM = 'Ashkenazic - Common Melody', VOGEL = 'Ashkenazic - Eliot Vogel';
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
  iso: string; label: string; text: string; /** the lines the shot shows */ rowLines: string[]; neighbour: string; other: string };
const CASES: Case[] = [
  { k: '1-shlach-haf', f: 'b107-1-shlach-haf.txt', style: CM, bytes: 63073, last: 1626, ends: 24,
    sha: 'fce185746007e196ddbdeac9d4ae2dd9b75a43ef369967b35e24674ff565fe6c', tabs: ['R1=JOS2:1-2:24'], iso: '2026-06-13', label: "Sh'lach",
    text: 'Haftarah', rowLines: ['Shabbat', 'Shabbat afternoon (Korach)', 'Weekday', 'Haftarah'], neighbour: 'Weekday', other: VOGEL },
  { k: '2-shavuot1-haf', f: 'b107-2-shavuot1-haf.txt', style: CM, bytes: 62671, last: 1609, ends: 29,
    sha: '6f15b92e5ef0f761d7e997a336c661608c51af3e27ffbe9b5ba5f4ae74a55fcd', tabs: ['R1=EZE1:1-1:28', 'R2=EZE3:12-3:12'], iso: '2026-05-22',
    label: 'Shavuot', text: 'Haftarah Day 1',
    rowLines: ['Day 1', 'Day 2 (Shabbat)', 'Shabbat afternoon Day 2 (Nasso: Num 4:21-4:33)', 'Shabbat afternoon Day 2 (Nasso: Num 4:21-4:37)',
      'Haftarah Day 1', 'Haftarah Day 2'], neighbour: 'Haftarah Day 2', other: VOGEL },
  { k: '3-noach-shabbat', f: 'b107-3-noach-shabbat.txt', style: IDELSOHN, bytes: 261055, last: 6547, ends: 157,
    sha: '3bae84bb1ebcb1a70a1c38bf1defdd02bd73ff0e870741ba0f5c0117267488d5',
    tabs: ['KOHEN=GEN6:9-6:22', 'LEVI=GEN7:1-7:16', 'SHLISHI=GEN7:17-8:14', 'REVII=GEN8:15-9:7', 'CHAMISHI=GEN9:8-9:17',
      'SHISHI=GEN9:18-10:32', 'SHVII=GEN11:1-11:32', 'MAFTIR=GEN11:29-11:32'], iso: '2026-10-17', label: 'Noach', text: 'Shabbat',
    rowLines: ['Shabbat', "Shabbat afternoon (Lech L'Cha)", 'Weekday', 'Haftarah: Most Ashkenazim', 'Haftarah: Sephardim and Chabad'],
    neighbour: 'Weekday', other: CM },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case, text = c.text) => line(c.iso, c.label, text);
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

describe('b107: three whole readings, each in its melody (the greedy verify plan)', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k} opens the tabs its Details show, from a row listing exactly the lines its picker shot shows`, () => {
      expect(lines(c.iso, c.label).items.map((i) => i.label)).toEqual(c.rowLines);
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
  it('positive control: the three goldens are three different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('the range and rows each pick was made in, from the capture day (pinned, not the clock)', () => {
    const r0 = pickerRange(CAPTURE_DAY, 0);
    expect(`${rangeLabel(r0.from)}..${rangeLabel(r0.to)}`).toBe('21-Nov.-2025..31-Dec.-2027');
    const rs = pickerRows(r0.from, r0.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`);
    const around = (row: string) => { const i = rs.indexOf(row); expect(i, row).toBeGreaterThan(0); return rs.slice(i - 1, i + 2); };
    expect(around("Sh'lach 13-Jun-2026")).toEqual(["B'ha'alotcha 6-Jun-2026", "Sh'lach 13-Jun-2026", 'Rosh Chodesh Tammuz 15-Jun-2026/16-Jun-2026']);
    expect(around('Shavuot 22-May-2026/23-May-2026')).toEqual(['Rosh Chodesh Sivan 17-May-2026', 'Shavuot 22-May-2026/23-May-2026', 'Nasso 30-May-2026']);
    expect(around('Noach 17-Oct-2026')).toEqual(['Rosh Chodesh Heshvan 11-Oct-2026/12-Oct-2026', 'Noach 17-Oct-2026', "Lech L'cha 24-Oct-2026"]);
  });
  it('red: a golden against a neighbour melody or a neighbour line is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), s = styleOf(o, c.other);
      expect(s.name.trim(), c.k).toBe(c.other);
      expect(run(c, o, s) === golden(c.f), `${c.k} vs ${c.other}`).toBe(false);
      const n = optOf(c, c.neighbour);
      expect(run(c, n, styleOf(n, c.style)) === golden(c.f), `${c.k} vs ${c.neighbour}`).toBe(false);
    }
    // the gate's own comparison goes red on a one-byte change
    const c1 = caseOf('1-shlach-haf'), call = run(c1), g1 = golden(c1.f), flipped = call.slice(0, 3000) + (call[3000] === 'A' ? 'B' : 'A') + call.slice(3001);
    expect(report(call, g1)).toBe('byte-identical');
    expect(report(flipped, g1)).not.toBe('byte-identical');
  });
}, 600000);

