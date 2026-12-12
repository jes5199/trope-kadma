// THE b100 GATE (reference batch 100, 2026-12-11: tt-handoff/shots/b100/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b100-*). The greedy verify plan (docs/verify-plan.md): two whole readings, each in the melody its
// *-style.png shows. TT6 6.0.422 under Wine, Diaspora, the default range, a fresh launch per capture, defaults (Accent
// blank), every tab ticked (*-top.png), toolbar Play from the first tab's w1 to the end. Each reading is opened from the
// picker row and line its *-picker.png shows (rowOptions, Details = our tabs), one speak call.
//   1  Sh'lach 13-Jun-2026 "Shabbat" (Num 13:1-15:41 in seven, Maftir 15:37-41), Moroccan (Idelsohn)  221,266 B  marks 0..5540
//   2  Emor 2-May-2026 "Shabbat" (Lev 21:1-24:23 in seven, Maftir 24:21-23), Moroccan (Idelsohn)       225,658 B  marks 0..5644
// Results: docs/OBSERVED.md "reference batch 100".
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
  iso: string; label: string; text: string; /** the lines the shot shows */ rowLines: string[];
  neighbour: string };
const CASES: Case[] = [
  { k: '1-shlach-shabbat', f: 'b100-1-shlach-shabbat.txt', style: IDELSOHN, bytes: 221266, last: 5540, ends: 124, sha: '1481dec634dea2a5e191613ace3f6a1b12d15f31c60077cd93a9234d5539c39d',
    tabs: ['KOHEN=NUM13:1-13:20', 'LEVI=NUM13:21-14:7', 'SHLISHI=NUM14:8-14:25', 'REVII=NUM14:26-15:7', 'CHAMISHI=NUM15:8-15:16',
      'SHISHI=NUM15:17-15:26', 'SHVII=NUM15:27-15:41', 'MAFTIR=NUM15:37-15:41'], iso: '2026-06-13', label: "Sh'lach", text: 'Shabbat',
    rowLines: ['Shabbat', 'Shabbat afternoon (Korach)', 'Weekday', 'Haftarah'], neighbour: 'Weekday' },
  { k: '2-emor-shabbat', f: 'b100-2-emor-shabbat.txt', style: IDELSOHN, bytes: 225658, last: 5644, ends: 127, sha: '146b613abf79e7e377ab2826a7780c7d158db010722197070e72fe3c7816d4a7',
    tabs: ['KOHEN=LEV21:1-21:15', 'LEVI=LEV21:16-22:16', 'SHLISHI=LEV22:17-22:33', 'REVII=LEV23:1-23:22', 'CHAMISHI=LEV23:23-23:32',
      'SHISHI=LEV23:33-23:44', 'SHVII=LEV24:1-24:23', 'MAFTIR=LEV24:21-24:23'], iso: '2026-05-02', label: 'Emor', text: 'Shabbat',
    rowLines: ['Shabbat', "Shabbat afternoon (B'har)", 'Weekday', 'Haftarah'], neighbour: 'Weekday' },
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

describe('b100: two whole readings, each in its melody (the greedy verify plan)', () => {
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
  it('positive control: the two goldens are two different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('the range and rows each pick was made in, from the capture day (pinned, not the clock)', () => {
    const r0 = pickerRange(CAPTURE_DAY, 0);
    expect(`${rangeLabel(r0.from)}..${rangeLabel(r0.to)}`).toBe('21-Nov.-2025..31-Dec.-2027');
    const rs = pickerRows(r0.from, r0.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`);
    const around = (row: string) => { const i = rs.indexOf(row); expect(i, row).toBeGreaterThan(0); return rs.slice(i - 1, i + 2); };
    expect(around("Sh'lach 13-Jun-2026")).toEqual(["B'ha'alotcha 6-Jun-2026", "Sh'lach 13-Jun-2026", 'Rosh Chodesh Tammuz 15-Jun-2026/16-Jun-2026']);
    expect(around('Emor 2-May-2026')).toEqual(["Acharei+K'doshim 25-Apr-2026", 'Emor 2-May-2026', "B'har+B'chukotai 9-May-2026"]);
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
    const c1 = caseOf('2-emor-shabbat'), call = run(c1), g1 = golden(c1.f), flipped = call.slice(0, 3000) + (call[3000] === 'A' ? 'B' : 'A') + call.slice(3001);
    expect(report(call, g1)).toBe('byte-identical');
    expect(report(flipped, g1)).not.toBe('byte-identical');
  });
}, 600000);
