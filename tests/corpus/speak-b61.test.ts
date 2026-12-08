// THE b61 GATE (reference batch 61, 2026-12-08: tt-handoff/shots/b61/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b61-*). Hanukkah 5787 readings, never captured before (owner request). TT6 6.0.422,
// baseline profile, Diaspora, a fresh launch per capture, "Ashkenazic - Common Melody" in every capture (*-style.png),
// every tab ticked (*-tabs.png). Each reading is opened from the picker line the reference chose (*-picker.png), so the
// option here is found the same way: the picker row, then its line (rowOptions), never by sedrot name alone.
//   1 Chanukah 5-Dec-2026 > 12-Dec-2026, "Haftarah: Shabbat Chanukah II" (1KI 7:40-7:50, one tab "Section 1"),
//     toolbar Play from the first word:                         27,039 B  marks 0..697     11 verse ends
//   2 same row, "Day 2 Weekday - Ashkenazim" (Num 7:18-20 / 21-23 / 24-29), toolbar Play:
//                                                               22,090 B  marks 0..582     12 verse ends
//   3 same row, "Day 4 Weekday - Ashkenazim" (Num 7:30-32 / 33-35 / 36-41), toolbar Play:
//                                                               22,342 B  marks 0..590     12 verse ends
//   4 Mikeitz 12-Dec-2026, "Shabbat: Chanukah Day 8", the Maftir tab (Num 7:54-8:4), Play to end of Aliyah from 7:54 w1:
//                                                               85,771 B  marks 8326..10520 40 verse ends
//   5 Chanukah row, "Day 7 Weekday - Rosh Chodesh" (Num 28:1-5 / 6-10 / 11-15, R'vi'i Num 7:48-53), toolbar Play:
//                                                               42,211 B  marks 0..1115    21 verse ends
// The mark numbers continue from the reading's start (item 4: the call keeps absolute numbers, core/speak/playFrom.ts).
// Through the app's play path (playSpan → readerChant, every tab ticked, DEFAULT_PREFS). All five byte-identical at the
// first run, no engine change. Results: docs/OBSERVED.md "reference batch 61".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { absFromIso } from '../../src/core/calendar/hebrew';
import { pickerRows, rowOptions } from '../../src/core/calendar/picker';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { DEFAULT_PREFS, resolveSelection } from '../../src/ui/store';
import { playSpan, readerChant } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const CM = 'Ashkenazic - Common Melody';

/** The option a picker line opens (Diaspora, annual): the row `label` on `iso`, the line `line`. */
function opened(label: string, iso: string, line: string): SedrotOption {
  const c = absFromIso(iso);
  const row = pickerRows(c - 400, c + 400, 'diaspora', 'all').find((x) => x.label === label && x.abs === c);
  if (!row) throw new Error(`no row ${label} ${iso}`);
  const reading = sedrot.find((r) => r.name === row.reading)!;
  const it = rowOptions(row, reading, 'diaspora').groups.flatMap((g) => g.items).find((i) => i.label === line);
  if (!it) throw new Error(`no line ${line}`);
  const maftirIdx = it.maftir ? reading.options.indexOf(it.maftir) : undefined;
  const first = tabParts(reading.options[it.optionIdx])[0].key;
  const r = resolveSelection(sedrot, { reading: reading.name, optionIdx: it.optionIdx, partKey: first, ...(maftirIdx !== undefined && { maftirIdx }) });
  if (!r.ok) throw new Error(r.message);
  return r.option;
}

type Case = { k: string; f: string; row: [string, string]; line: string; tab: 'first' | 'MAFTIR'; bytes: number; first: number; last: number; ends: number;
  sha: string; tabs: string[] };
const CHANUKAH: [string, string] = ['Chanukah', '2026-12-05'];
const CASES: Case[] = [
  { k: '1kgs7-chanukah2', f: 'b61-1kgs7-chanukah2.txt', row: CHANUKAH, line: 'Haftarah: Shabbat Chanukah II', tab: 'first', bytes: 27039, first: 0, last: 697, ends: 11,
    sha: 'c13a2242ac6daf3a8162319151ff4100b0928a35033bed67546467e328f68314', tabs: ['R1=1KI7:40-7:50'] },
  { k: 'num7-day2', f: 'b61-num7-day2.txt', row: CHANUKAH, line: 'Day 2 Weekday - Ashkenazim', tab: 'first', bytes: 22090, first: 0, last: 582, ends: 12,
    sha: 'd933742b86a55d6a1cc27e786f66f811e170aef386968305611cf52933baa9b2', tabs: ['KOHEN=NUM7:18-7:20', 'LEVI=NUM7:21-7:23', 'SHLISHI=NUM7:24-7:29'] },
  { k: 'num7-day4', f: 'b61-num7-day4.txt', row: CHANUKAH, line: 'Day 4 Weekday - Ashkenazim', tab: 'first', bytes: 22342, first: 0, last: 590, ends: 12,
    sha: '2ed1a2009e89c2d3b896a42dbe17f78b0baae3f867f67d2d2e631c57299cb5ab', tabs: ['KOHEN=NUM7:30-7:32', 'LEVI=NUM7:33-7:35', 'SHLISHI=NUM7:36-7:41'] },
  { k: 'mikeitz-maftir-day8', f: 'b61-mikeitz-maftir-day8.txt', row: ['Mikeitz', '2026-12-12'], line: 'Shabbat: Chanukah Day 8', tab: 'MAFTIR', bytes: 85771, first: 8326, last: 10520, ends: 40,
    sha: '3bfa6ca95cce69ab83e16ced4fcb210f06737871e79dc780c3cc9bc478c2fe6a',
    tabs: ['KOHEN=GEN41:1-41:14', 'LEVI=GEN41:15-41:38', 'SHLISHI=GEN41:39-41:52', 'REVII=GEN41:53-42:18', 'CHAMISHI=GEN42:19-43:15', 'SHISHI=GEN43:16-43:29',
      'SHVII=GEN43:30-44:17', 'MAFTIR=NUM7:54-8:4'] },
  { k: 'day7-rc', f: 'b61-day7-rc.txt', row: CHANUKAH, line: 'Day 7 Weekday - Rosh Chodesh', tab: 'first', bytes: 42211, first: 0, last: 1115, ends: 21,
    sha: 'b9b419ea2b58b01eedd98f5a6f7f201ba0650b5dcadcce46985d1436d8369eb7', tabs: ['KOHEN=NUM28:1-28:5', 'LEVI=NUM28:6-28:10', 'SHLISHI=NUM28:11-28:15', 'REVII=NUM7:48-7:53'] },
];
const optionOf = (c: Case) => opened(c.row[0], c.row[1], c.line);
const styleOf = (o: SedrotOption, name: string) => chosenStyle(styles, styleType(o.type), name)!;
/** Items 1-3, 5: the toolbar's Play with nothing selected on the first tab (the whole call); item 4: Play to end of
 *  Aliyah from the Maftir tab's first word. */
const run = (c: Case, style?: Style, o: SedrotOption = optionOf(c)) => {
  const tab = c.tab === 'first' ? tabParts(o)[0].key : c.tab;
  const sp = c.tab === 'first' ? playSpan({ kind: 'play' }, null, [], 0) : playSpan({ kind: 'mode', mode: 'aliyah' }, { anchor: '0.0', focus: '0.0' }, [], 0);
  const r = readerChant(db, o, tab, {}, sp, style ?? styleOf(o, CM), DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
const verseEnds = (s: string) => (s.match(/\.\]/g) ?? []).length;

describe('b61: the Hanukkah 5787 readings in Common Melody (Diaspora)', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks ${c.first}–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g)]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([c.first, c.last, c.last - c.first + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: the picker line "${c.line}" opens the tabs the shot shows; the style is ${CM}`, () => {
      const o = optionOf(c);
      expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).toEqual(c.tabs);
      expect(styleOf(o, CM).name.trim()).toBe(CM);
    });
  }
  it('positive control: the five goldens are five different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(5);
  });
  for (const c of CASES) {
    it(`BYTE GATE: ${c.k}`, () => {
      const o = run(c), g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
  }
  it('red: a golden against a neighbour style is not byte-identical', () => {
    for (const [k, other] of [['num7-day2', 'Ashkenazic - Spiro'], ['1kgs7-chanukah2', 'Ashkenazic - Binder'], ['mikeitz-maftir-day8', 'Ashkenazic - Weisberg']] as const) {
      const c = CASES.find((x) => x.k === k)!, o = optionOf(c);
      expect(run(c, styleOf(o, other)) === golden(c.f), `${k} vs ${other}`).toBe(false);
    }
  });
  it('red: a neighbour line of the same row is not the capture (Day 2 Sephardim, Day 4 Sephardim, Day 6 Rosh Chodesh)', () => {
    const swap = (k: string, line: string) => { const c = CASES.find((x) => x.k === k)!; return run(c, undefined, opened(c.row[0], c.row[1], line)) === golden(c.f); };
    expect(swap('num7-day2', 'Day 2 Weekday - Sephardim')).toBe(false);
    expect(swap('num7-day4', 'Day 4 Weekday - Sephardim')).toBe(false);
    expect(swap('day7-rc', 'Day 6 Weekday - Rosh Chodesh')).toBe(false);
  });
});
