// THE b103 GATE (reference batch 103, 2026-12-11: tt-handoff/shots/b103/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b103-*). The greedy verify plan (docs/verify-plan.md): three whole readings, each in the melody its
// *-style.png shows. TT6 6.0.422 under Wine, Diaspora, the default range, a fresh launch per capture, defaults (Accent
// blank), every tab ticked (*-top.png), toolbar Play from the first tab's w1 to the end. Each reading is opened from the
// picker row and line its *-picker.png shows (rowOptions, Details = our tabs), one speak call.
//   1  Lech L'cha 24-Oct-2026 "Shabbat" (Gen 12:1-17:27 in seven, Maftir 17:24-27), Moroccan (Idelsohn)    234,527 B  marks 0..5864
//   2  Vayikra 21-Mar-2026 "Haftarah" (Isa 43:21-44:23), Eliot Vogel                                      59,689 B  marks 0..1540
//   3  Sukkot 26-Sep-2026 > 1-Oct-2026 "Haftarah: Sukkot Day 1" (Zec 14:1-21), Common Melody             56,255 B  marks 0..1451
// Results: docs/OBSERVED.md "reference batch 103".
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
const IDELSOHN = 'Sephardic - Moroccan - (Idelsohn)', CM = 'Ashkenazic - Common Melody', CHABAD = 'Ashkenazic - Chabad';
const VOGEL = 'Ashkenazic - Eliot Vogel';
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
  { k: '1-lechlecha-shabbat', f: 'b103-1-lechlecha-shabbat.txt', style: IDELSOHN, bytes: 234527, last: 5864, ends: 130,
    sha: 'e3348cf860b9075d896a6d46a056ec149ed2a392e08e890013b64d01f657c0e5',
    tabs: ['KOHEN=GEN12:1-12:13', 'LEVI=GEN12:14-13:4', 'SHLISHI=GEN13:5-13:18', 'REVII=GEN14:1-14:20', 'CHAMISHI=GEN14:21-15:6',
      'SHISHI=GEN15:7-17:6', 'SHVII=GEN17:7-17:27', 'MAFTIR=GEN17:24-17:27'], iso: '2026-10-24', label: "Lech L'cha", text: 'Shabbat',
    rowLines: ['Shabbat', 'Shabbat afternoon (Vayeira)', 'Weekday', 'Haftarah'], neighbour: 'Weekday', other: CM },
  { k: '2-vayikra-haf', f: 'b103-2-vayikra-haf.txt', style: VOGEL, bytes: 59689, last: 1540, ends: 31,
    sha: 'bd2ce2e0ba5b7b4d0e8a224a1e0d7aeef25b120828a1e152c0115615bb93afcf', tabs: ['R1=ISA43:21-44:23'], iso: '2026-03-21', label: 'Vayikra',
    text: 'Haftarah', rowLines: ['Shabbat', 'Shabbat afternoon (Tzav)', 'Weekday', 'Haftarah'], neighbour: 'Weekday', other: CM },
  { k: '3-sukkot1-haf', f: 'b103-3-sukkot1-haf.txt', style: CM, bytes: 56255, last: 1451, ends: 21,
    sha: 'e6753da5fa3b9e3c7f3f1a9ae6b7d74e2ca1c1bf2a9ac118d38ba0d75aa3442d', tabs: ['R1=ZEC14:1-14:21'], iso: '2026-09-26', label: 'Sukkot',
    text: 'Haftarah: Sukkot Day 1',
    rowLines: ['Diaspora - Shabbat Day 1', 'Diaspora - Day 2', 'Diaspora - Day 2 - Some Sephardim', 'Diaspora - Intermed. Day 1 - weekday',
      'Diaspora - Intermed. Day 2 - weekday', 'Diaspora - Intermed. Day 3 - weekday', 'Diaspora - Intermed. Day 4 - weekday',
      "Shabbat afternoon (V'zot Hab'rachah)", 'Haftarah: Sukkot Day 1', 'Haftarah: Sukkot Day 2', 'Haftarah: Sukkot Shabbat Chol Hamoed'],
    neighbour: 'Haftarah: Sukkot Day 2', other: CHABAD },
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

describe('b103: three whole readings, each in its melody (the greedy verify plan)', () => {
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
    expect(around("Lech L'cha 24-Oct-2026")).toEqual(['Noach 17-Oct-2026', "Lech L'cha 24-Oct-2026", 'Vayeira 31-Oct-2026']);
    expect(around('Vayikra 21-Mar-2026')).toEqual(['Rosh Chodesh Nisan 19-Mar-2026', 'Vayikra 21-Mar-2026', 'Tzav 28-Mar-2026']);
    expect(around('Sukkot 26-Sep-2026 > 1-Oct-2026')).toEqual(["V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026", 'Sukkot 26-Sep-2026 > 1-Oct-2026', 'Hoshana Rabbah 2-Oct-2026']);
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
    const c1 = caseOf('2-vayikra-haf'), call = run(c1), g1 = golden(c1.f), flipped = call.slice(0, 3000) + (call[3000] === 'A' ? 'B' : 'A') + call.slice(3001);
    expect(report(call, g1)).toBe('byte-identical');
    expect(report(flipped, g1)).not.toBe('byte-identical');
  });
}, 600000);

