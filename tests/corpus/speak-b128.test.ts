// THE b128 GATE (reference batch 128, 2026-12-13: tt-handoff/shots/b128/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b128-*). The first batch of phase 2 of the verify plan (docs/verify-plan.md): readings played whole
// in "Ashkenazic - Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is
// Verified in Common Melody too. TT6 6.0.422 under Wine, Diaspora, a fresh launch per capture, defaults (Accent blank),
// every tab ticked, toolbar Play from the first tab's w1 to the end, one speak call each.
// Catalogue items are opened from the picker row and line *-picker.png shows (rowOptions, Details = our tabs), the default
// range 23-Nov.-2025..2-Jan.-2028 on capture day 2026-12-13 (pinned, not the clock). Custom items (4, 6) as b64: Readings >
// Custom readings, type Torah, Rishon only (book, start chapter, start verse, To chapter, To verse), unnamed, not saved
// (*-dialog0.png before, *-dialog.png after Set), Open, one tab "Rishon" (*-opened.png).
//   1  Vayakhel+P'kudei 14-Mar-2026 "Haftarah: Shabbat HaChodesh: Most Ashkenazim" (Eze 45:16-46:18)          69,087 B  marks 0..1784
//   2  Vayakhel+P'kudei 14-Mar-2026 "Haftarah: Shabbat HaChodesh: Some Sephardim and Chabad (Ezekial 45:18-46:15)" 54,841 B  marks 0..1423
//   3  Sukkot 26-Sep-2026 > 1-Oct-2026 "Diaspora - Intermed. Day 4 - weekday" (Num 29:26-34 in four)          28,427 B  marks 0..757
//   4  Custom Torah, Rishon = EXO33:19-33:19                                                                      3,093 B  marks 0..79
//   5  Sukkot 26-Sep-2026 > 1-Oct-2026 "Diaspora - Intermed. Day 1 - weekday" (Num 29:17-25 in four)          29,904 B  marks 0..796
//   6  Custom Torah, Rishon = DEU32:3-32:3                                                                         1,135 B  marks 0..26
//   7  Mishpatim 14-Feb-2026 "Haftarah: Shabbat Shekalim: Sephardim and Chabad" (2Ki 11:17-12:17)              52,304 B  marks 0..1337
//   8  Mishpatim 14-Feb-2026 "Haftarah: Shabbat Shekalim+Rosh Chodesh: Most Ashkenazim" (2Ki 12:1-17, Isa 66:1, Isa 66:23) 44,489 B  marks 0..1142
// Results: docs/OBSERVED.md "reference batch 128".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType, typeLabel } from '../../src/core/melody/styles';
import { auxType } from '../../src/core/melody/auxMelody';
import { customCatalog, openedName } from '../../src/core/custom/custom';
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
const CM = 'Ashkenazic - Common Melody', SPIRO = 'Ashkenazic - Spiro', BINDER = 'Ashkenazic - Binder';

/** The row `label` on `iso`, Diaspora, All readings, Annual: its reading and groups. */
function rowOf(iso: string, label: string) {
  const c = absFromIso(iso);
  const row = pickerRows(c - 1200, c + 400, 'diaspora', 'all').find((x) => x.label === label && x.abs === c);
  if (!row) throw new Error(`no ${label} row on ${iso}`);
  const reading = sedrot.find((r) => r.name === row.reading)!;
  return { reading, groups: rowOptions(row, reading, 'diaspora', { cycle: 0, annualMaftir: false }).groups };
}
function line(iso: string, label: string, text: string): SedrotOption {
  const r = rowOf(iso, label), it = r.groups.flatMap((g) => g.items).find((i) => i.label === text);
  if (!it) throw new Error(`no line ${text}`);
  const s = resolveSelection(sedrot, openTarget(r.reading, it)!);
  if (!s.ok) throw new Error(s.message);
  return s.option;
}
/** The classic Custom readings form's Open, unnamed, type Torah, Rishon only (b128-N-dialog.png). */
const custom = (range: string): SedrotOption => customCatalog([openedName({ name: '', type: 'torah', slots: { KOHEN: range } })], db)[0].options[0];
const styleOf = (o: SedrotOption, name = CM): Style => chosenStyle(styles, styleType(o.type), name)!;
/** The toolbar's Play with nothing selected on the first tab, every tab ticked: the whole call. */
const play = (o: SedrotOption, style: Style = styleOf(o)) => {
  const t = auxType(o), aux = t ? chosenStyle(styles, t, style.name)! : null;
  const r = readerChant(db, o, tabParts(o)[0].key, {}, playSpan({ kind: 'play' }, null, [], 0), style, DEFAULT_PREFS, aux);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
const verseEnds = (s: string) => (s.match(/\.\]/g) ?? []).length;

const DEFAULT_RANGE = '23-Nov.-2025..2-Jan.-2028', DAY = '2026-12-13';
type Row = { iso: string; label: string; shown: string[][]; around: string[]; at: number };
// b128-1/2-picker.png (as b126-4): Ki Tissa above, Rosh Chodesh Nisan below; six Haftarah lines
const VP: Row = { iso: '2026-03-14', label: "Vayakhel+P'kudei",
  shown: [["Torah readings (Vayakhel+P'kudei)", 'Shabbat HaChodesh', 'Shabbat afternoon (Vayikra)', 'Weekday'],
    ["Haftarah readings (Vayakhel+P'kudei)", 'Haftarah: Shabbat HaChodesh: Most Ashkenazim',
      'Haftarah: Shabbat HaChodesh+Erev Rosh Chodesh: Most Ashkenazim',
      'Haftarah: Shabbat HaChodesh: Most Sephardim (Ezekial 45:16-46:15)',
      'Haftarah: Shabbat HaChodesh+Erev Rosh Chodesh: Most Sephardim (Ezekial 45:16-46:15)',
      'Haftarah: Shabbat HaChodesh: Some Sephardim and Chabad (Ezekial 45:18-46:15)',
      'Haftarah: Shabbat HaChodesh+Erev Rosh Chodesh: Some Sephardim and Chabad (Ezekial 45:18-46:15)']],
  around: ['Ki Tissa 7-Mar-2026', "Vayakhel+P'kudei 14-Mar-2026", 'Rosh Chodesh Nisan 19-Mar-2026'], at: 1 };
// b128-3/5-picker.png: V'zot Hab'rachah above, Hoshana Rabbah, Sh'mini Atzeret, Simchat Torah below; eight Torah lines, three Haftarah
const SUKKOT: Row = { iso: '2026-09-26', label: 'Sukkot',
  shown: [['Torah readings (Sukkot)', 'Diaspora - Shabbat Day 1', 'Diaspora - Day 2', 'Diaspora - Day 2 - Some Sephardim',
    'Diaspora - Intermed. Day 1 - weekday', 'Diaspora - Intermed. Day 2 - weekday', 'Diaspora - Intermed. Day 3 - weekday',
    'Diaspora - Intermed. Day 4 - weekday', "Shabbat afternoon (V'zot Hab'rachah)"],
  ['Haftarah readings (Sukkot)', 'Haftarah: Sukkot Day 1', 'Haftarah: Sukkot Day 2', 'Haftarah: Sukkot Shabbat Chol Hamoed']],
  around: ["V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026", 'Sukkot 26-Sep-2026 > 1-Oct-2026', 'Hoshana Rabbah 2-Oct-2026',
    "Sh'mini Atzeret 3-Oct-2026", 'Simchat Torah 4-Oct-2026'], at: 1 };
// b128-7/8-picker.png: Yitro above, Rosh Chodesh Adar and T'rumah below; six Shekalim Haftarah lines
const MISHPATIM: Row = { iso: '2026-02-14', label: 'Mishpatim',
  shown: [['Torah readings (Mishpatim)', 'Shabbat Shekalim', "Shabbat afternoon (T'rumah)", 'Weekday'],
    ['Haftarah readings (Mishpatim)', 'Haftarah: Shabbat Shekalim: Most Ashkenazim', 'Haftarah: Shabbat Shekalim+Rosh Chodesh: Most Ashkenazim',
      'Haftarah: Shabbat Shekalim+Erev Rosh Chodesh: Most Ashkenazim', 'Haftarah: Shabbat Shekalim: Sephardim and Chabad',
      'Haftarah: Shabbat Shekalim+Rosh Chodesh: Sephardim and Chabad', 'Haftarah: Shabbat Shekalim+Erev Rosh Chodesh: Sephardim and Chabad']],
  around: ['Yitro 7-Feb-2026', 'Mishpatim 14-Feb-2026', 'Rosh Chodesh Adar 17-Feb-2026/18-Feb-2026', "T'rumah 21-Feb-2026"], at: 1 };

type Case = { k: string; f: string; bytes: number; last: number; ends: number; sha: string; tabs: string[]; type: 'Torah' | 'Haftarah';
  /** a catalogue item: its row and line, and a line of the same row of the same kind to sing instead */
  row?: Row; text?: string; neighbour?: string;
  /** a custom item: its Rishon range, and the range one verse longer */
  range?: string; longer?: string };
const CASES: Case[] = [
  { k: '1-vp-haftarah-hachodesh-most-ashkenazim', f: 'b128-1-vp-haftarah-hachodesh-most-ashkenazim-cm.txt', bytes: 69087, last: 1784, ends: 28,
    sha: '1d511bd16aba4820aaa8dece38c78fffc72336a57c8f2ad6285cb867fb06f83a', tabs: ['R1=EZE45:16-46:18'], type: 'Haftarah',
    row: VP, text: 'Haftarah: Shabbat HaChodesh: Most Ashkenazim', neighbour: 'Haftarah: Shabbat HaChodesh: Most Sephardim (Ezekial 45:16-46:15)' },
  { k: '2-vp-haftarah-hachodesh-some-sephardim-chabad', f: 'b128-2-vp-haftarah-hachodesh-some-sephardim-chabad-cm.txt', bytes: 54841, last: 1423, ends: 23,
    sha: '2e67a492e667a9547e212c021640865ab2fb5025f17a842cf8c78e3091aa0593', tabs: ['R1=EZE45:18-46:15'], type: 'Haftarah',
    row: VP, text: 'Haftarah: Shabbat HaChodesh: Some Sephardim and Chabad (Ezekial 45:18-46:15)',
    neighbour: 'Haftarah: Shabbat HaChodesh+Erev Rosh Chodesh: Some Sephardim and Chabad (Ezekial 45:18-46:15)' },
  { k: '3-sukkot-intermed-day4-weekday', f: 'b128-3-sukkot-intermed-day4-weekday-cm.txt', bytes: 28427, last: 757, ends: 15,
    sha: 'd154875405469b1e9321ac6f7638cfce52560245cd27ada41397733c8c965c23',
    tabs: ['KOHEN=NUM29:26-29:28', 'LEVI=NUM29:29-29:31', 'SHLISHI=NUM29:32-29:34', 'REVII=NUM29:26-29:31'], type: 'Torah',
    row: SUKKOT, text: 'Diaspora - Intermed. Day 4 - weekday', neighbour: 'Diaspora - Intermed. Day 3 - weekday' },
  { k: '4-custom-exo33_19', f: 'b128-4-custom-exo33_19-cm.txt', bytes: 3093, last: 79, ends: 1,
    sha: '3f7a7550c993554418ed9ba27e2b60d58eb7c8d7f1df07b51cf7a79e7e32e70b', tabs: ['KOHEN=EXO33:19-33:19'], type: 'Torah',
    range: 'EXO33:19-33:19', longer: 'EXO33:19-33:20' },
  { k: '5-sukkot-intermed-day1-weekday', f: 'b128-5-sukkot-intermed-day1-weekday-cm.txt', bytes: 29904, last: 796, ends: 15,
    sha: '5038eeb9afdb8206c0582b64a82a00bd52abc19b8941cf55c4993a782556b205',
    tabs: ['KOHEN=NUM29:17-29:19', 'LEVI=NUM29:20-29:22', 'SHLISHI=NUM29:23-29:25', 'REVII=NUM29:17-29:22'], type: 'Torah',
    row: SUKKOT, text: 'Diaspora - Intermed. Day 1 - weekday', neighbour: 'Diaspora - Intermed. Day 2 - weekday' },
  { k: '6-custom-deu32_3', f: 'b128-6-custom-deu32_3-cm.txt', bytes: 1135, last: 26, ends: 1,
    sha: '85908d907efc882f6ced4f40508c6057bbf331595983a402da5280794ee3a8b5', tabs: ['KOHEN=DEU32:3-32:3'], type: 'Torah',
    range: 'DEU32:3-32:3', longer: 'DEU32:3-32:4' },
  { k: '7-mishpatim-haftarah-shekalim-sephardim-chabad', f: 'b128-7-mishpatim-haftarah-shekalim-sephardim-chabad-cm.txt', bytes: 52304, last: 1337, ends: 21,
    sha: '88d8b651cbe3b21d6b765a67dec63150f06e8d7d292ad9c07e72d7c6d8620303', tabs: ['R1=2KI11:17-12:17'], type: 'Haftarah',
    row: MISHPATIM, text: 'Haftarah: Shabbat Shekalim: Sephardim and Chabad', neighbour: 'Haftarah: Shabbat Shekalim: Most Ashkenazim' },
  { k: '8-mishpatim-haftarah-shekalim-rc-most-ashkenazim', f: 'b128-8-mishpatim-haftarah-shekalim-rc-most-ashkenazim-cm.txt', bytes: 44489, last: 1142, ends: 19,
    sha: 'cb7ecc57e798d1f89bf790388e6b2a92dcbcd3d5c2a5461305f7990a4c3802ff', tabs: ['R1=2KI12:1-12:17', 'R2=ISA66:1-66:1', 'R3=ISA66:23-66:23'], type: 'Haftarah',
    row: MISHPATIM, text: 'Haftarah: Shabbat Shekalim+Rosh Chodesh: Most Ashkenazim', neighbour: 'Haftarah: Shabbat Shekalim+Erev Rosh Chodesh: Most Ashkenazim' },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => (c.range ? custom(c.range) : line(c.row!.iso, c.row!.label, c.text!));

describe('b128: phase 2, eight readings whole in Common Melody', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k} opens the tabs its ${c.range ? 'dialog shot' : 'Details'} shows${c.row ? ', from a row whose groups list the lines its picker shot shows' : ''}`, () => {
      if (c.row) expect(rowOf(c.row.iso, c.row.label).groups.map((g) => [g.title, ...g.items.map((i) => i.label)])).toEqual(c.row.shown);
      const o = optOf(c);
      expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).toEqual(c.tabs);
      if (c.range) expect(tabParts(o).map((t) => t.label)).toEqual(['Rishon']);
      expect(styleOf(o).name.trim()).toBe(CM);
      expect(typeLabel(styleType(o.type)), c.k).toBe(c.type);
      expect(auxType(o), c.k).toBeNull();
    });
    it(`BYTE GATE: ${c.k}`, () => {
      const o = play(optOf(c)), g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
  }
  it('positive control: the eight goldens are eight different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('the range and rows each pick was made in, from capture day 2026-12-13 (pinned, not the clock)', () => {
    const r = pickerRange(absFromIso(DAY), 0);
    expect(`${rangeLabel(r.from)}..${rangeLabel(r.to)}`).toBe(DEFAULT_RANGE);
    const rs = pickerRows(r.from, r.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`);
    for (const row of [VP, SUKKOT, MISHPATIM]) {
      const i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), row.label).toEqual(row.around);
    }
    // red: the capture day matters; the day before shows another range
    const prev = pickerRange(absFromIso('2026-12-12'), 0);
    expect(`${rangeLabel(prev.from)}..${rangeLabel(prev.to)}`).not.toBe(DEFAULT_RANGE);
  });
  it('red: a golden against another melody or a neighbour line (or a range one verse longer) is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), g = golden(c.f);
      for (const other of [SPIRO, BINDER]) {
        const s = styleOf(o, other);
        expect(s.name.trim(), c.k).toBe(other);
        expect(play(o, s) === g, `${c.k} in ${other}`).toBe(false);
      }
      const n = c.range ? custom(c.longer!) : line(c.row!.iso, c.row!.label, c.neighbour!);
      expect(play(n) === g, `${c.k} vs ${c.neighbour ?? c.longer}`).toBe(false);
    }
    // the gate's own comparison goes red on a one-byte change
    const c1 = caseOf('1-vp-haftarah-hachodesh-most-ashkenazim'), call = play(optOf(c1)), g1 = golden(c1.f);
    const flipped = call.slice(0, 40000) + (call[40000] === 'A' ? 'B' : 'A') + call.slice(40001);
    expect(report(call, g1)).toBe('byte-identical');
    expect(report(flipped, g1)).not.toBe('byte-identical');
  });
  it('red: item 8 with the two Isaiah sections left out (2KI12:1-12:17 alone) is not the golden, and stops where the golden goes on', () => {
    const c = caseOf('8-mishpatim-haftarah-shekalim-rc-most-ashkenazim'), g = golden(c.f);
    const alone = line(MISHPATIM.iso, MISHPATIM.label, 'Haftarah: Shabbat Shekalim: Most Ashkenazim');
    expect(tabParts(alone).map((t) => `${t.key}=${t.raw}`)).toEqual(['R1=2KI12:1-12:17']);
    const call = play(alone);
    expect(call === g).toBe(false);
    expect(splitMarks(call).marks.length).toBeLessThan(splitMarks(g).marks.length);
  });
}, 600000);
