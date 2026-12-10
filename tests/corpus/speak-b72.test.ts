// THE b72 GATE (reference batch 72, 2026-12-09: tt-handoff/shots/b72/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b72-*). The first batch of the greedy verify plan (docs/verify-plan.md) less its Psalm items:
// two whole readings in Moroccan (Idelsohn). TT6 6.0.422 under Wine, Diaspora, Annual, the default range, a fresh launch
// per capture, defaults, every tab ticked (*-top.png), the melody set in What you hear (*-style.png), toolbar Play from
// the first tab's w1 to the end. Both are opened from the picker row and line their *-picker.png shows (rowOptions).
//   1  Tazria 10-Apr-2027 "Shabbat" (Lev 12:1-13:59 in seven, Maftir 13:57-59: the plain annual tabs; 5787 is a leap
//      year, so Tazria has its own row)                                   143,541 B  marks 0..3642   70 verse ends
//   2  Chukkat+Balak 27-Jun-2026 "Shabbat" (Num 19:1-25:9 in seven, Maftir 25:7-9)
//                                                                        373,814 B  marks 0..9346  194
// The request had asked item 1 as an 8-tab Rosh Chodesh form (a NUM28 tab) the app does not offer for this row; the
// reference captured the plain annual line, and this gate holds that line. Results: docs/OBSERVED.md "reference batch 72".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { absFromIso } from '../../src/core/calendar/hebrew';
import { pickerRows, rowOptions, openTarget } from '../../src/core/calendar/picker';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { DEFAULT_PREFS, resolveSelection } from '../../src/ui/store';
import { playSpan, readerChant } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const GASTER = 'Sephardic - Moses Gaster(Spanish-Portuguese)', IDELSOHN = 'Sephardic - Moroccan - (Idelsohn)';

/** The row `label` on `iso`, Diaspora, All readings, Annual: the line labels it lists and the option `text` opens. */
function lines(iso: string, label: string) {
  const c = absFromIso(iso);
  const row = pickerRows(c - 1200, c + 400, 'diaspora', 'all').find((x) => x.label === label && x.abs === c);
  if (!row) throw new Error(`no ${label} row on ${iso}`);
  const reading = sedrot.find((r) => r.name === row.reading)!;
  return { reading, items: rowOptions(row, reading, 'diaspora', { cycle: 0, annualMaftir: false }).groups.flatMap((g) => g.items) };
}
function line(iso: string, label: string, text: string): SedrotOption {
  const { reading, items } = lines(iso, label);
  const it = items.find((i) => i.label === text);
  if (!it) throw new Error(`no line ${text}`);
  const r = resolveSelection(sedrot, openTarget(reading, it)!);
  if (!r.ok) throw new Error(r.message);
  return r.option;
}

type Case = { k: string; f: string; iso: string; label: string; o: () => SedrotOption; style: string; bytes: number; last: number;
  ends: number; sha: string; tabs: string[]; rowLines: string[] };
const CASES: Case[] = [
  { k: '1-tazria', f: 'b72-1-tazria.txt', iso: '2027-04-10', label: 'Tazria', style: IDELSOHN, bytes: 143541, last: 3642, ends: 70,
    o: () => line('2027-04-10', 'Tazria', 'Shabbat'),
    sha: '78d1cd982b3fdd51882c51c8b33142d3112ff2a22f0353ed3e9580a19cfe37b7',
    tabs: ['KOHEN=LEV12:1-13:5', 'LEVI=LEV13:6-13:17', 'SHLISHI=LEV13:18-13:23', 'REVII=LEV13:24-13:28', 'CHAMISHI=LEV13:29-13:39',
      'SHISHI=LEV13:40-13:54', 'SHVII=LEV13:55-13:59', 'MAFTIR=LEV13:57-13:59'],
    rowLines: ['Shabbat', "Shabbat afternoon (M'tzora)", 'Weekday', 'Haftarah'] },
  { k: '2-chukkat-balak', f: 'b72-2-chukkat-balak.txt', iso: '2026-06-27', label: 'Chukkat+Balak', style: IDELSOHN, bytes: 373814,
    last: 9346, ends: 194, o: () => line('2026-06-27', 'Chukkat+Balak', 'Shabbat'),
    sha: '184e1ac476d9e339b69059db72b74fc40b25e9cc22f69b1527bde8715ac0ca41',
    tabs: ['KOHEN=NUM19:1-20:6', 'LEVI=NUM20:7-20:21', 'SHLISHI=NUM20:22-21:20', 'REVII=NUM21:21-22:12', 'CHAMISHI=NUM22:13-22:38',
      'SHISHI=NUM22:39-23:26', 'SHVII=NUM23:27-25:9', 'MAFTIR=NUM25:7-25:9'],
    rowLines: ['Shabbat', 'Shabbat afternoon (Pinchas)', 'Weekday', 'Haftarah'] },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const styleOf = (o: SedrotOption, name: string): Style => chosenStyle(styles, styleType(o.type), name)!;
/** The toolbar's Play with nothing selected on the first tab, every tab ticked: the whole call. */
const run = (c: Case, o: SedrotOption = c.o(), style: Style = styleOf(o, c.style)) => {
  const r = readerChant(db, o, tabParts(o)[0].key, {}, playSpan({ kind: 'play' }, null, [], 0), style, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
const verseEnds = (s: string) => (s.match(/\.\]/g) ?? []).length;

describe('b72: two whole readings in Moroccan (Idelsohn) (the first batch of the verify plan)', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g)]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k}'s row lists the lines its picker shot shows and opens the tabs its top shot shows`, () => {
      expect(lines(c.iso, c.label).items.map((i) => i.label)).toEqual(c.rowLines);
      const o = c.o();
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
  it('red: a golden against a neighbour style or a neighbour line is not byte-identical', () => {
    for (const c of CASES) {
      const o = c.o(), s = styleOf(o, GASTER);
      expect(s && s.name.trim(), `${GASTER} exists`).toBe(GASTER);
      expect(run(c, o, s) === golden(c.f), `${c.k} vs ${GASTER}`).toBe(false);
    }
    // the neighbour line: Tazria's weekday reading (Lev 12:1-13:23) in the same style
    const c1 = caseOf('1-tazria');
    expect(run(c1, line(c1.iso, c1.label, 'Weekday')) === golden(c1.f)).toBe(false);
  });
});
