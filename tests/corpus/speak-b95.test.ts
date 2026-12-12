// THE b95 GATE (reference batch 95, 2026-12-11: tt-handoff/shots/b95/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b95-*). The greedy verify plan (docs/verify-plan.md): three whole readings, each in the melody its
// *-style.png shows. TT6 6.0.422 under Wine, Diaspora, the default range, a fresh launch per capture, defaults (Accent
// blank), every tab ticked (*-top.png), toolbar Play from the first tab's w1 to the end. Each reading is opened from the
// picker row and line its *-picker.png shows (rowOptions, Details = our tabs), one speak call.
//   1  Va'etchanan 25-Jul-2026 "Haftarah" (Isa 40:1-26), Common Melody                      42,649 B  marks 0..1102
//   2  Korach 20-Jun-2026 "Shabbat" (Num 16:1-18:32 in seven, Maftir 18:30-32), Moroccan (Idelsohn)  205,143 B  marks 0..5149
//   3  Tzav 28-Mar-2026 "Shabbat" (Lev 6:1-8:36 in seven, Maftir 8:33-36), Moroccan (Idelsohn)       196,129 B  marks 0..4896
// The reference says item 3 is byte-identical to the Tzav it captured by mistake in b86. That capture, first said to be
// discarded, is now in the handoff (shots/b86/control/b86-5-tzav.txt, reference #52512, listed in b86's SHA256SUMS): a
// separate session's run of the same reading, same melody, same method. Its sha256 is pinned below (B86_TZAV_SHA,
// copied from b86's SHA256SUMS; the test does not read the handoff): the repeatability control.
// Results: docs/OBSERVED.md "reference batch 95".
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
  iso: string; label: string; text: string; /** the lines the shot shows, from the list's top (item 2's is scrolled: a prefix) */ rowLines: string[];
  neighbour: string };
const CASES: Case[] = [
  { k: '1-vaetchanan-haf', f: 'b95-1-vaetchanan-haf.txt', style: CM, bytes: 42649, last: 1102, ends: 26, sha: '3a8bdd2e98b999a74dfd71af5c92b5129a73d2cac50aabd2c6b592194b98c479',
    tabs: ['R1=ISA40:1-40:26'], iso: '2026-07-25', label: "Va'etchanan", text: 'Haftarah',
    rowLines: ['Shabbat', 'Shabbat afternoon (Eikev)', 'Weekday', 'Haftarah'], neighbour: 'Weekday' },
  { k: '2-korach-shabbat', f: 'b95-2-korach-shabbat.txt', style: IDELSOHN, bytes: 205143, last: 5149, ends: 98, sha: '677f6a97c79e3da80488ca775fe9458d198d9a8dff635a9efcb3696a57bfc5e3',
    tabs: ['KOHEN=NUM16:1-16:13', 'LEVI=NUM16:14-16:19', 'SHLISHI=NUM16:20-17:8', 'REVII=NUM17:9-17:15', 'CHAMISHI=NUM17:16-17:24',
      'SHISHI=NUM17:25-18:20', 'SHVII=NUM18:21-18:32', 'MAFTIR=NUM18:30-18:32'], iso: '2026-06-20', label: 'Korach', text: 'Shabbat',
    rowLines: ['Shabbat', 'Shabbat afternoon (Chukkat)', 'Weekday', 'Haftarah'], neighbour: 'Weekday' },
  { k: '3-tzav-shabbat', f: 'b95-3-tzav-shabbat.txt', style: IDELSOHN, bytes: 196129, last: 4896, ends: 101, sha: 'ba602fc1da16b312ff3f82aba27a6d7045509a00860b0521b9465c5d4bc38d5d',
    tabs: ['KOHEN=LEV6:1-6:11', 'LEVI=LEV6:12-7:10', 'SHLISHI=LEV7:11-7:38', 'REVII=LEV8:1-8:13', 'CHAMISHI=LEV8:14-8:21',
      'SHISHI=LEV8:22-8:29', 'SHVII=LEV8:30-8:36', 'MAFTIR=LEV8:33-8:36'], iso: '2026-03-28', label: 'Tzav', text: 'Shabbat',
    rowLines: ['Shabbat', "Shabbat afternoon (Sh'mini)", 'Weekday', 'Haftarah: Shabbat HaGadol'], neighbour: 'Weekday' },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
/** sha256 of shots/b86/control/b86-5-tzav.txt (0..4896, 196,129 chars), the b86 session's Tzav 28-Mar-2026 "Shabbat" in
 *  Moroccan (Idelsohn), from tt-handoff/shots/b86/SHA256SUMS (`./control/b86-5-tzav.txt`), checked 2026-12-11. */
const B86_TZAV_SHA = 'ba602fc1da16b312ff3f82aba27a6d7045509a00860b0521b9465c5d4bc38d5d';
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

describe('b95: three whole readings, each in its melody (the greedy verify plan)', () => {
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
  it('repeatability: item 3 has the sha of the b86 session\'s separate capture of the same reading (B86_TZAV_SHA), and our call matches both', () => {
    const c = caseOf('3-tzav-shabbat'), g = golden(c.f);
    expect(sha(g)).toBe(B86_TZAV_SHA);
    expect(sha(run(c))).toBe(B86_TZAV_SHA);
    // red: the control is no constant every capture meets: the other two goldens and a one-byte change miss it
    expect(CASES.filter((x) => x !== c).map((x) => sha(golden(x.f)) === B86_TZAV_SHA)).toEqual([false, false]);
    expect(sha(g.slice(0, 100) + (g[100] === 'A' ? 'B' : 'A') + g.slice(101))).not.toBe(B86_TZAV_SHA);
  });
  it('positive control: the three goldens are three different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('the range and rows each pick was made in, from the capture day (pinned, not the clock)', () => {
    const r0 = pickerRange(CAPTURE_DAY, 0);
    expect(`${rangeLabel(r0.from)}..${rangeLabel(r0.to)}`).toBe('21-Nov.-2025..31-Dec.-2027');
    const rs = pickerRows(r0.from, r0.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`);
    const around = (row: string) => { const i = rs.indexOf(row); expect(i, row).toBeGreaterThan(0); return rs.slice(i - 1, i + 2); };
    expect(around("Va'etchanan 25-Jul-2026")).toEqual(["Tisha B'Av 23-Jul-2026", "Va'etchanan 25-Jul-2026", 'Eikev 1-Aug-2026']);
    expect(around('Korach 20-Jun-2026')).toEqual(['Rosh Chodesh Tammuz 15-Jun-2026/16-Jun-2026', 'Korach 20-Jun-2026', 'Chukkat+Balak 27-Jun-2026']);
    expect(around('Tzav 28-Mar-2026')).toEqual(['Vayikra 21-Mar-2026', 'Tzav 28-Mar-2026', 'Pesach 2-Apr-2026 > 9-Apr-2026']);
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
    const c1 = caseOf('1-vaetchanan-haf'), call = run(c1), g1 = golden(c1.f), flipped = call.slice(0, 3000) + (call[3000] === 'A' ? 'B' : 'A') + call.slice(3001);
    expect(report(call, g1)).toBe('byte-identical');
    expect(report(flipped, g1)).not.toBe('byte-identical');
  });
}, 600000);

