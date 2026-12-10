// THE b68 GATE (reference batch 68, 2026-12-09: tt-handoff/shots/b68/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b68-*). The Chanukah row: the Mikeitz / Chanukah Day 8 triennial aliyah ends (b67's item 8) and
// the rest of the Chanukah lines. TT6 6.0.422 under Wine, Diaspora, a fresh launch per capture, defaults, every tab
// ticked, "Ashkenazic - Common Melody" set in What you hear (*-style.png), toolbar Play from the first tab's w1 to the end.
// Part 1: twelve Custom TORAH, Reading 1 (Rishon) one-verse ranges, the triennial years' aliyah ends never captured alone:
//   GEN41:24, 41:43 | 41:57, 42:5, 42:28, 42:38, 43:7 | 43:18, 43:25, 43:34, 44:6, 44:10      marks 0..25..127, 1 end each
// Part 2 (the row opened is the one the reference's *-picker.png shows, with its cycle dropdown):
//   1  Vayeishev 9-Dec-2023 "Shabbat: Chanukah Day 2" (annual; Gen 37:1-40:23 + Num 7:18-23)   259,869 B  0..6685  118
//   2  Vayeishev 9-Dec-2023 "Shabbat Triennial year 1: Chanukah Day 2" (Gen 37 + Num 7:18-23)   91,614 B  0..2371   42
//   3  Vayeishev 5-Dec-2026 "Shabbat Triennial year 2: Chanukah Day 1" (Gen 38 + Num 7:1-17)    99,435 B  0..2571   47
//   4  Vayeishev 9-Dec-2023 "Shabbat Triennial year 3: Chanukah Day 2" (Gen 39-40 + Num 7:18-23) 114,772 B 0..2964  52
//   5  Chanukah 8-Dec-2023 "Day 1 Weekday" (Num 7:1-11, 12-14, 15-17)                          35,884 B  0..938    17
//   6  Chanukah 8-Dec-2023 "Day 7 Weekday - Ashkenazim" (Num 7:48-50, 51-53, 54-59)             22,303 B  0..589    12
//   7  Custom TORAH, Reading 1 NUM7:26-7:26 / 8 NUM7:38-7:38 (byte-identical: the princes' text)  1,017 B  0..23  1
//   9  Custom HAFTARAH, Reading 1 ZEC4:7-4:8                                                     2,963 B  0..74     2
//   x  extras (picked by mistake, clean data): Vayeishev 9-Dec-2023 "Shabbat Triennial year 2: Chanukah Day 2"
//      (Gen 38 + Num 7:18-23; 73,945 B, 0..1922, 36) and Chanukah 2023 "Day 7 Weekday - Sephardim" (Num 7:48-50, 51-53,
//      48-53; 22,316 B, 0..591, 12).
// Custom ranges through the classic form's Open (customCatalog, as speak-b64/b67); picker lines found from the row, the
// cycle and the line (rowOptions), as speak-b66/b67. Results: docs/OBSERVED.md "reference batch 68".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { absFromIso } from '../../src/core/calendar/hebrew';
import { pickerRows, rowOptions, openTarget, type Cycle } from '../../src/core/calendar/picker';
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

/** The option the row `rowLabel` on `iso` opens from its line `line`, with the cycle dropdown on `cycle` (Diaspora, All
 *  readings): the line's label must be exactly the one the reference's picker shot shows. */
function line(iso: string, rowLabel: string, text: string, cycle: Cycle = 0): SedrotOption {
  const c = absFromIso(iso);
  const row = pickerRows(c - 400, c + 400, 'diaspora', 'all').find((x) => x.label === rowLabel && x.abs === c);
  if (!row) throw new Error(`no ${rowLabel} row on ${iso}`);
  const reading = sedrot.find((r) => r.name === row.reading)!;
  const it = rowOptions(row, reading, 'diaspora', { cycle, annualMaftir: false }).groups.flatMap((g) => g.items).find((i) => i.label === text);
  if (!it) throw new Error(`no line ${text}`);
  const t = openTarget(reading, it)!;
  const r = resolveSelection(sedrot, t);
  if (!r.ok) throw new Error(r.message);
  return r.option;
}
/** The classic Custom readings form's Open, unnamed, only Reading 1 set (Rishon for Torah, R1 for Haftarah). */
const custom = (type: 'torah' | 'haftarah', range: string): SedrotOption =>
  customCatalog([openedName({ name: '', type, slots: { [type === 'torah' ? 'KOHEN' : 'R1']: range } })], db)[0].options[0];

type Case = { k: string; f: string; o: () => SedrotOption; bytes: number; last: number; ends: number; sha: string; tabs: string[]; range?: string };
const one = (f: string, range: string, bytes: number, last: number, s: string, type: 'torah' | 'haftarah' = 'torah', ends = 1): Case =>
  ({ k: f.slice(4, -4), f, o: () => custom(type, range), range, bytes, last, ends, sha: s, tabs: [`${type === 'torah' ? 'KOHEN' : 'R1'}=${range}`] });
const VAY23 = '2023-12-09', CHAN23 = '2023-12-08';
const ANNUAL7 = ['KOHEN=GEN37:1-37:11', 'LEVI=GEN37:12-37:22', 'SHLISHI=GEN37:23-37:36', 'REVII=GEN38:1-38:30', 'CHAMISHI=GEN39:1-39:6',
  'SHISHI=GEN39:7-39:23', 'SHVII=GEN40:1-40:23', 'MAFTIR=NUM7:18-7:23'];
const TRI1 = ['KOHEN=GEN37:1-37:3', 'LEVI=GEN37:4-37:7', 'SHLISHI=GEN37:8-37:11', 'REVII=GEN37:12-37:17', 'CHAMISHI=GEN37:18-37:22',
  'SHISHI=GEN37:23-37:28', 'SHVII=GEN37:29-37:36'];
const TRI2 = ['KOHEN=GEN38:1-38:5', 'LEVI=GEN38:6-38:11', 'SHLISHI=GEN38:12-38:14', 'REVII=GEN38:15-38:19', 'CHAMISHI=GEN38:20-38:23',
  'SHISHI=GEN38:24-38:26', 'SHVII=GEN38:27-38:30'];
const TRI3 = ['KOHEN=GEN39:1-39:6', 'LEVI=GEN39:7-39:10', 'SHLISHI=GEN39:11-39:18', 'REVII=GEN39:19-39:23', 'CHAMISHI=GEN40:1-40:8',
  'SHISHI=GEN40:9-40:15', 'SHVII=GEN40:16-40:23'];
const CASES: Case[] = [
  one('b68-gen41_24.txt', 'GEN41:24-41:24', 2234, 55, '5ba58e94cc112570a1edba2732ae9c66096c38da72a6a5cbe056b7261d11ea1c'),
  one('b68-gen41_43.txt', 'GEN41:43-41:43', 2441, 60, '2abfd7188dd410614e7547c6f03ba38cc2772e867249ac89bc0d3f4e29081e97'),
  one('b68-gen41_57.txt', 'GEN41:57-41:57', 1559, 35, '9a0eec6442a729501a1909d97bb6bda4067ba408da3e714ea11d44e2e42741ef'),
  one('b68-gen42_5.txt', 'GEN42:5-42:5', 1630, 38, '5c859181f80172d04f03ffa81adfb3948e4fe7abf848c615b67b9010fbf37486'),
  one('b68-gen42_28.txt', 'GEN42:28-42:28', 3127, 80, '504354c75d75e84f36caa0855011d1062e1f108fd3e5680443095fcdc2d3d779'),
  one('b68-gen42_38.txt', 'GEN42:38-42:38', 3697, 96, 'a61ceaf11a2f057b17508ccce46e60be43c8f1612336063abce1e75cb52463db'),
  one('b68-gen43_7.txt', 'GEN43:7-43:7', 4168, 109, '6843d08f00ecdba5058a11a1cf5ae1a6920551302c3074e5ac8dd396d2d73a67'),
  one('b68-gen43_18.txt', 'GEN43:18-43:18', 4840, 127, '29d4b6f0c372d6b3897dbd9d5cb477b418f1823a0291a84e491eeb1b2184659b'),
  one('b68-gen43_25.txt', 'GEN43:25-43:25', 1711, 41, '83bdbc4dcbda888c0bb65d7ee8a02424b8497691c834b319dd03550194fb5176'),
  one('b68-gen43_34.txt', 'GEN43:34-43:34', 2816, 71, '93fab8cefb6a6ad61a22e84bbef57b71c1b7aa39d968ec7cf3dbd1dd10bfc57f'),
  one('b68-gen44_6.txt', 'GEN44:6-44:6', 1128, 25, '7f86d0a331e6d27ef2d0f7236580d2cb0a28b38b92732873777985eec7bd9f62'),
  one('b68-gen44_10.txt', 'GEN44:10-44:10', 2064, 50, '883747f1d430bc3d13f9e19755e25b70f4b5890a7513b54ce0ff6d4b938272cf'),
  { k: 'vay-0-d2', f: 'b68-vay-0-d2.txt', o: () => line(VAY23, 'Vayeishev', 'Shabbat: Chanukah Day 2'), bytes: 259869, last: 6685, ends: 118,
    sha: '74a024103f0272700884a765188cb640d9b940be252559feabee306cf31c790f', tabs: ANNUAL7 },
  { k: 'vay-tri1-d2', f: 'b68-vay-tri1-d2.txt', o: () => line(VAY23, 'Vayeishev', 'Shabbat Triennial year 1: Chanukah Day 2', 1), bytes: 91614, last: 2371, ends: 42,
    sha: 'a155d225707874cd683a0f24b51c37cff1c72d8f07b5dc22cf13ca651b87f6cf', tabs: [...TRI1, 'MAFTIR=NUM7:18-7:23'] },
  { k: 'vay-tri2-d1', f: 'b68-vay-tri2-d1.txt', o: () => line('2026-12-05', 'Vayeishev', 'Shabbat Triennial year 2: Chanukah Day 1', 2), bytes: 99435, last: 2571, ends: 47,
    sha: '76bfdcb68cdd586c4938ce5fed1373d2b1b3f378bfcff520e8a3e697084e7eae', tabs: [...TRI2, 'MAFTIR=NUM7:1-7:17'] },
  { k: 'vay-tri3-d2', f: 'b68-vay-tri3-d2.txt', o: () => line(VAY23, 'Vayeishev', 'Shabbat Triennial year 3: Chanukah Day 2', 3), bytes: 114772, last: 2964, ends: 52,
    sha: '460ae5251ef840d0258ca468076b26edf4548d898385030c3bb8aaa4af6b7820', tabs: [...TRI3, 'MAFTIR=NUM7:18-7:23'] },
  { k: 'chan-d1-wk', f: 'b68-chan-d1-wk.txt', o: () => line(CHAN23, 'Chanukah', 'Day 1 Weekday'), bytes: 35884, last: 938, ends: 17,
    sha: '72f0b735833c41940b0d010846aabc4fbf075794272502e8b73bce9e68ae5513', tabs: ['KOHEN=NUM7:1-7:11', 'LEVI=NUM7:12-7:14', 'SHLISHI=NUM7:15-7:17'] },
  { k: 'chan-d7-ash', f: 'b68-chan-d7-ash.txt', o: () => line(CHAN23, 'Chanukah', 'Day 7 Weekday - Ashkenazim'), bytes: 22303, last: 589, ends: 12,
    sha: 'a14f3943bda32112636275dfa9d7bb375e81b3e9a854efb269cfe753e9e66ac0', tabs: ['KOHEN=NUM7:48-7:50', 'LEVI=NUM7:51-7:53', 'SHLISHI=NUM7:54-7:59'] },
  one('b68-num7_26.txt', 'NUM7:26-7:26', 1017, 23, '572c6c02ccb23f761d4d6b466c5c85b02c4a92983bbf456cd51f552aabc1bf1c'),
  one('b68-num7_38.txt', 'NUM7:38-7:38', 1017, 23, '572c6c02ccb23f761d4d6b466c5c85b02c4a92983bbf456cd51f552aabc1bf1c'),
  one('b68-zec4_7-8.txt', 'ZEC4:7-4:8', 2963, 74, 'aab9e6f1a7b4de42adc4a5c5c2d82b4162d040ccf82f5324479c0d92dd93092c', 'haftarah', 2),
  { k: 'x-vay-tri2-d2', f: 'b68-x-vay-tri2-d2.txt', o: () => line(VAY23, 'Vayeishev', 'Shabbat Triennial year 2: Chanukah Day 2', 2), bytes: 73945, last: 1922, ends: 36,
    sha: 'cd372088ed6591bd89b17abbc68eb90544196cc8134769b99008ff8cabf9c2b8', tabs: [...TRI2, 'MAFTIR=NUM7:18-7:23'] },
  { k: 'x-chan-d7-seph', f: 'b68-x-chan-d7-seph.txt', o: () => line(CHAN23, 'Chanukah', 'Day 7 Weekday - Sephardim'), bytes: 22316, last: 591, ends: 12,
    sha: '354827735de66eca3ac56811b269464e8d7cb7a25186082ca53b3ee255552b54', tabs: ['KOHEN=NUM7:48-7:50', 'LEVI=NUM7:51-7:53', 'SHLISHI=NUM7:48-7:53'] },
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

describe('b68: the Chanukah row (Mikeitz triennial aliyah ends, Vayeishev / Chanukah lines) in Common Melody', () => {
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
  it('positive control: the goldens are all different strings but NUM7:26 and NUM7:38 (the same words, two princes)', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length - 1);
    expect(golden('b68-num7_26.txt')).toBe(golden('b68-num7_38.txt'));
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
  it('red: a golden against a neighbour style, a neighbour range or a neighbour line is not byte-identical', () => {
    const d = caseOf('chan-d7-ash'), o = d.o();
    expect(run(o, styleOf(o, 'Ashkenazic - Binder')) === golden(d.f)).toBe(false);
    expect(run(caseOf('x-chan-d7-seph').o()) === golden(d.f)).toBe(false);
    const a = caseOf('gen44_10');
    expect(run(custom('torah', 'GEN44:9-44:10')) === golden(a.f)).toBe(false);
    // 44:10 not last: it no longer closes the range (END_OF_ALIYAH), so the call differs
    expect(run(custom('torah', 'GEN44:10-44:11')) === golden(a.f)).toBe(false);
    // the Day 2 maftir (Num 7:18-23) for the Day 1 one: year 2's two lines differ
    expect(run(caseOf('x-vay-tri2-d2').o()) === golden('b68-vay-tri2-d1.txt')).toBe(false);
  });
});

// The mark the new rule decides (ours = golden after it; shown red on the real code: docs/OBSERVED.md "reference batch 68")
const marksAt = (s: string, ks: number[]) => { const m = splitMarks(s).marks; return ks.map((k) => m[k]); };
describe('b68: the rule', () => {
  it('R-Q3-MAQAF (syllabify.ts Q3m): Gen 40:14 W:/(F&I75YTF-N.F71) reads the qamats before the maqaf and the doubled nun qatan `T O`', () => {
    for (const [k, at] of [['vay-tri3-d2', 2149], ['vay-0-d2', 5869]] as const) {
      const c = caseOf(k), ks = [at - 1, at, at + 1];
      const g = marksAt(golden(c.f), ks);
      expect(g).toEqual([`[:index mark ${at - 1}][S <0,138>IY<245,138> ]`, `[:index mark ${at}][T <0,138>O <245,138> ]`,
        `[:index mark ${at + 1}][NN<0,207>'AH<326,207>-] `]);
      expect(marksAt(run(c.o()), ks)).toEqual(g);
    }
  });
});
