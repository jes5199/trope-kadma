// THE b67 GATE (reference batch 67, 2026-12-09: tt-handoff/shots/b67/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b67-*). This week's reading fully verified: Shabbat Mikeitz / Chanukah Day 8, 12-Dec-2026.
// TT6 6.0.422 under Wine, Diaspora, a fresh launch per capture, defaults, every tab ticked, "Ashkenazic - Common Melody"
// set in What you hear (*-style.png), toolbar Play from the first tab's w1 to the end:
//   1  Custom TORAH, Reading 1 (Rishon) GEN43:29-43:29                 3,505 B  marks 0..91    1 verse end
//   2  Custom TORAH, Reading 1 (Rishon) NUM8:4-8:4                     2,834 B  marks 0..71    1
//   3  Custom HAFTARAH, Reading 1 ZEC4:7-4:7 (chapter/verse fields)     2,363 B  marks 0..59    1
//   4  Mikeitz 12-Dec-2026 "Haftarah" (1Ki 3:15-4:1, one tab)          34,062 B  marks 0..879  15
//   5  Mikeitz 12-Dec-2026 "Shabbat afternoon (Vayigash)" (44:18-30)   24,189 B  marks 0..635  13
//   7  Mikeitz 12-Dec-2026 "Weekday" (41:1-4, 5-7, 8-14)               29,805 B  marks 0..780  14
// (Item 6 is a picker observation, no speech: tt-vvwf.) Custom ranges through the classic form's Open (customCatalog, as
// speak-b64); picker lines found from the row, then the line (rowOptions), as speak-b66. All six byte for byte at the
// first run, no engine change. Results: docs/OBSERVED.md "reference batch 67".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { absFromIso } from '../../src/core/calendar/hebrew';
import { pickerRows, rowOptions } from '../../src/core/calendar/picker';
import { customCatalog, openedName } from '../../src/core/custom/custom';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { DEFAULT_PREFS, resolveSelection } from '../../src/ui/store';
import { playSpan, readerChant } from '../../src/ui/readerPlay';
import { openRef } from '../../src/mobile/reading';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const CM = 'Ashkenazic - Common Melody';

/** The option the Mikeitz 12-Dec-2026 row's line `line` opens (Diaspora, annual, All readings). */
function mikeitz(line: string): SedrotOption {
  const c = absFromIso('2026-12-12');
  const row = pickerRows(c - 400, c + 400, 'diaspora', 'all').find((x) => x.label === 'Mikeitz' && x.abs === c);
  if (!row) throw new Error('no Mikeitz row');
  const reading = sedrot.find((r) => r.name === row.reading)!;
  const it = rowOptions(row, reading, 'diaspora').groups.flatMap((g) => g.items).find((i) => i.label === line);
  if (!it) throw new Error(`no line ${line}`);
  const maftirIdx = it.maftir ? reading.options.indexOf(it.maftir) : undefined;
  const first = tabParts(reading.options[it.optionIdx])[0].key;
  const r = resolveSelection(sedrot, { reading: reading.name, optionIdx: it.optionIdx, partKey: first, ...(maftirIdx !== undefined && { maftirIdx }) });
  if (!r.ok) throw new Error(r.message);
  return r.option;
}
/** The classic Custom readings form's Open, unnamed, only Reading 1 set (Rishon for Torah, R1 for Haftarah). */
const custom = (type: 'torah' | 'haftarah', range: string): SedrotOption =>
  customCatalog([openedName({ name: '', type, slots: { [type === 'torah' ? 'KOHEN' : 'R1']: range } })], db)[0].options[0];

type Case = { k: string; f: string; o: () => SedrotOption; bytes: number; last: number; ends: number; sha: string; tabs: string[]; range?: string };
const CASES: Case[] = [
  { k: '1-gen43_29', f: 'b67-1-gen43_29.txt', o: () => custom('torah', 'GEN43:29-43:29'), range: 'GEN43:29-43:29', bytes: 3505, last: 91, ends: 1,
    sha: '36c898bf90505c39a9d54d462e671a5a93cb548d22860f0eab4aa0c6d4e3e626', tabs: ['KOHEN=GEN43:29-43:29'] },
  { k: '2-num8_4', f: 'b67-2-num8_4.txt', o: () => custom('torah', 'NUM8:4-8:4'), range: 'NUM8:4-8:4', bytes: 2834, last: 71, ends: 1,
    sha: '9a31b3b6119e7d063cd1b17097ef44248e8c51144a5da7ab1fe5d11f4e76429f', tabs: ['KOHEN=NUM8:4-8:4'] },
  { k: '3-zec4_7', f: 'b67-3-zec4_7.txt', o: () => custom('haftarah', 'ZEC4:7-4:7'), range: 'ZEC4:7-4:7', bytes: 2363, last: 59, ends: 1,
    sha: '09790a7cca8d484809c44056b157b536b1e27c755f5b46907ca79cf69fe5a856', tabs: ['R1=ZEC4:7-4:7'] },
  { k: '4-mikeitz-haftarah', f: 'b67-4-mikeitz-haftarah.txt', o: () => mikeitz('Haftarah'), bytes: 34062, last: 879, ends: 15,
    sha: '41c1d841ba7a8623c4faf3483d33f8ca1876253a8ce760681f2ffb848feec89a', tabs: ['R1=1KI3:15-4:1'] },
  { k: '5-mikeitz-afternoon-vayigash', f: 'b67-5-mikeitz-afternoon-vayigash.txt', o: () => mikeitz('Shabbat afternoon (Vayigash)'), bytes: 24189, last: 635, ends: 13,
    sha: 'f0f198474a62ce4ba3b7952bf55142ff1f252bf29882e440a0097bfe8d11ef36', tabs: ['KOHEN=GEN44:18-44:20', 'LEVI=GEN44:21-44:24', 'SHLISHI=GEN44:25-44:30'] },
  { k: '7-mikeitz-weekday', f: 'b67-7-mikeitz-weekday.txt', o: () => mikeitz('Weekday'), bytes: 29805, last: 780, ends: 14,
    sha: '6e093b512d4ca74bdd60ef33506a50ab743cb2d78f26e05f8666f236560c538e', tabs: ['KOHEN=GEN41:1-41:4', 'LEVI=GEN41:5-41:7', 'SHLISHI=GEN41:8-41:14'] },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const styleOf = (o: SedrotOption, name = CM): Style => chosenStyle(styles, styleType(o.type), name)!;
/** The toolbar's Play with nothing selected on the first tab, every tab ticked: the whole call. */
const run = (o: SedrotOption, style: Style = styleOf(o)) => {
  const r = readerChant(db, o, tabParts(o)[0].key, {}, playSpan({ kind: 'play' }, null, [], 0), style, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
const verseEnds = (s: string) => (s.match(/\.\]/g) ?? []).length;

describe('b67: Shabbat Mikeitz / Chanukah Day 8, 12-Dec-2026, in Common Melody', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g)]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k} opens the tabs the door's shots show`, () => {
      expect(tabParts(c.o()).map((t) => `${t.key}=${t.raw}`)).toEqual(c.tabs);
    });
  }
  it('positive control: the six goldens are six different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  for (const c of CASES) {
    it(`BYTE GATE: ${c.k}`, () => {
      const o = run(c.o()), g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
  }
  it('the custom ranges open the same through the mobile range address (openRef), as the validation index lays them', () => {
    for (const c of CASES.filter((x) => x.range)) {
      const m = /^([A-Z0-9]+?)(\d+):(\d+)-(\d+):(\d+)$/.exec(c.range!)!;
      const op = openRef({ kind: 'range', code: m[1], from: { ch: +m[2], v: +m[3] }, to: { ch: +m[4], v: +m[5] } }, sedrot, db);
      if ('error' in op) throw new Error(op.error);
      expect(run(op.option), c.k).toBe(golden(c.f));
    }
  });
  it('red: a golden against a neighbour style or a neighbour range is not byte-identical', () => {
    const h = caseOf('4-mikeitz-haftarah'), o = h.o();
    expect(run(o, styleOf(o, 'Ashkenazic - Binder')) === golden(h.f)).toBe(false);
    const a = caseOf('1-gen43_29');
    expect(run(custom('torah', 'GEN43:28-43:29')) === golden(a.f)).toBe(false);
    // 43:29 not last: it no longer closes the range (END_OF_ALIYAH), so the call differs
    expect(run(custom('torah', 'GEN43:29-43:30')) === golden(a.f)).toBe(false);
  });
});
