// THE b131 GATE (reference batch 131, 2026-12-13: tt-handoff/shots/b131/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b131-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in "Ashkenazic -
// Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is Verified in Common
// Melody too. TT6 6.0.422 under Wine, Diaspora, a fresh launch per capture, defaults (Accent blank), every tab ticked,
// toolbar Play from the first tab's w1 to the end, one speak call each.
// Catalogue items are opened from the picker row and line *-picker.png shows (rowOptions, Details = our tabs). On capture
// day 2026-12-13 (pinned, not the clock) the default range is 23-Nov.-2025..2-Jan.-2028 (items 4, 5); item 2 in the range
// +1 year (19-Dec.-2026..27-Jan.-2029) on "Triennial reading - year 3", item 3 in the range -1 year
// (7-Dec.-2024..16-Jan.-2027) on "Triennial reading - year 1", the row selected first, then the cycle dropdown. Custom item 1
// as b64: Readings > Custom readings, type Torah, Rishon only (book, start chapter, start verse, To chapter, To verse),
// unnamed, not saved (*-dialog0.png before, *-dialog.png after Set), Open, one tab "Rishon" (*-opened.png).
//   1  Custom Torah, Rishon = NUM29:24-29:26                                                        5,719 B  marks 0..150
//   2  Chukkat 1-Jul-2028 (+1 year), Triennial year 3, "Shabbat Triennial year 3" (Num 19:1-20:21, Maftir 20:18-21) 110,874 B  marks 0..2852
//   3  Nitzavim 20-Sep-2025 (-1 year), Triennial year 1, "Shabbat Triennial year 1" (Deu 29:9-30:20)  112,347 B  marks 0..2912
//   4  Yom Kippur 21-Sep-2026 "Minchah-Standard Melody (Mishk. Hanefesh)" (Lev 16:29-34, 19:1-18, 19:32-37) 57,313 B  marks 0..1482
//   5  Vayakhel+P'kudei 14-Mar-2026 "Haftarah: Shabbat HaChodesh+Erev Rosh Chodesh: Most Ashkenazim"
//      (Eze 45:16-46:18, 1Sa 20:18, 1Sa 20:42)                                                     74,525 B  marks 0..1924
// Results: docs/OBSERVED.md "reference batch 131".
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
import { pickerRows, pickerRange, rangeLabel, rowOptions, openTarget, type Cycle } from '../../src/core/calendar/picker';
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

/** The row `label` on `iso`, Diaspora, All readings, the cycle dropdown on `cycle` (0 = Annual): its reading and groups. */
function rowOf(iso: string, label: string, cycle: Cycle = 0) {
  const c = absFromIso(iso);
  const row = pickerRows(c - 1200, c + 400, 'diaspora', 'all').find((x) => x.label === label && x.abs === c);
  if (!row) throw new Error(`no ${label} row on ${iso}`);
  const reading = sedrot.find((r) => r.name === row.reading)!;
  return { reading, groups: rowOptions(row, reading, 'diaspora', { cycle, annualMaftir: false }).groups };
}
function line(iso: string, label: string, text: string, cycle: Cycle = 0): SedrotOption {
  const r = rowOf(iso, label, cycle), it = r.groups.flatMap((g) => g.items).find((i) => i.label === text);
  if (!it) throw new Error(`no line ${text}`);
  const s = resolveSelection(sedrot, openTarget(r.reading, it)!);
  if (!s.ok) throw new Error(s.message);
  return s.option;
}
/** The classic Custom readings form's Open, unnamed, type Torah, Rishon only (b131-1-dialog.png). */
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

const DEFAULT_RANGE = '23-Nov.-2025..2-Jan.-2028', PLUS1_RANGE = '19-Dec.-2026..27-Jan.-2029', MINUS1_RANGE = '7-Dec.-2024..16-Jan.-2027';
const DAY = '2026-12-13';
type Row = { iso: string; label: string; cycle: Cycle; shown: string[][]; around: string[]; at: number; offset: -1 | 0 | 1 };
// b131-2-picker.png (+1 year, Triennial reading - year 3): Korach and Rosh Chodesh Tammuz above, Balak and Fast of Tammuz below
const CHUKKAT: Row = { iso: '2028-07-01', label: 'Chukkat', cycle: 3,
  shown: [['Torah readings (Chukkat)', 'Shabbat Triennial year 3', 'Shabbat afternoon (Balak)', 'Weekday'], ['Haftarah readings (Chukkat)', 'Haftarah']],
  around: ['Korach 24-Jun-2028', 'Rosh Chodesh Tammuz 24-Jun-2028/25-Jun-2028', 'Chukkat 1-Jul-2028', 'Balak 8-Jul-2028', 'Fast of Tammuz 11-Jul-2028'],
  at: 2, offset: 1 };
// b131-3-picker.png (-1 year, Triennial reading - year 1): Ki Teitzei and "Nitzavim+Vayeilech 13-Sep-2025" above, Rosh
// Hashanah, Fast of Gedalia and Vayeilech below. The row above Nitzavim is the original's known calendar slip (m7,
// tests/unit/m7-picker.test.ts, as b83-4, b121-2, b123-1/5, b126-5): RH 5786 is a Tuesday, so 13-Sep-2025 is Ki Tavo, and
// ours lists Ki Tavo there (pinned below against the shot's row)
const SLIP = { shot: 'Nitzavim+Vayeilech 13-Sep-2025', ours: 'Ki Tavo 13-Sep-2025' };
const NITZAVIM: Row = { iso: '2025-09-20', label: 'Nitzavim', cycle: 1,
  shown: [['Torah readings (Nitzavim)', 'Shabbat Triennial year 1', 'Shabbat afternoon (Vayeilech)', 'Weekday'], ['Haftarah readings (Nitzavim)', 'Haftarah']],
  around: ['Ki Teitzei 6-Sep-2025', SLIP.ours, 'Nitzavim 20-Sep-2025', 'Rosh Hashanah 23-Sep-2025/24-Sep-2025',
    'Fast of Gedalia 25-Sep-2025', 'Vayeilech 27-Sep-2025'], at: 2, offset: -1 };
// b131-4-picker.png (as b129-5): Ha'azinu above, V'zot Hab'rachah and Sukkot below; the Torah list scrolls, its first lines shown
const YK: Row = { iso: '2026-09-21', label: 'Yom Kippur', cycle: 0,
  shown: [['Torah readings (Yom Kippur)', 'Shacharit-Holiday Melody', 'Shacharit-Standard Melody', 'Shacharit-Some Sephardim-Standard Melody',
    'Shacharit Reform Alt.-Holiday Melody', 'Shacharit Reform  Alt.-Standard Melody', 'Minchah-Standard Melody (Many Congregations)',
    'Minchah-Standard Melody - Some Sephardim', 'Minchah-Holiday Melody (Some Congregations)',
    'Minchah-Standard Melody (Alt. Harlow Machzor and Lev Shalem)', 'Minchah-Standard Melody (Alt. Machzor Hadash)',
    'Minchah-Standard Melody (Mishk. Hanefesh)', 'Minchah-Standard Melody (Alt. Mishk. Hanefesh)',
    'Minchah (Alt. Gates of Rep. Std Melody)', 'Minchah (Alt. Gates of Rep. Holiday Melody)']],
  around: ['Fast of Gedalia 14-Sep-2026', "Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026', "V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026",
    'Sukkot 26-Sep-2026 > 1-Oct-2026'], at: 2, offset: 0 };
// b131-5-picker.png (as b128-1): Purim and Ki Tissa above, Rosh Chodesh Nisan and Vayikra below; six Haftarah lines
const VP: Row = { iso: '2026-03-14', label: "Vayakhel+P'kudei", cycle: 0,
  shown: [["Torah readings (Vayakhel+P'kudei)", 'Shabbat HaChodesh', 'Shabbat afternoon (Vayikra)', 'Weekday'],
    ["Haftarah readings (Vayakhel+P'kudei)", 'Haftarah: Shabbat HaChodesh: Most Ashkenazim',
      'Haftarah: Shabbat HaChodesh+Erev Rosh Chodesh: Most Ashkenazim',
      'Haftarah: Shabbat HaChodesh: Most Sephardim (Ezekial 45:16-46:15)',
      'Haftarah: Shabbat HaChodesh+Erev Rosh Chodesh: Most Sephardim (Ezekial 45:16-46:15)',
      'Haftarah: Shabbat HaChodesh: Some Sephardim and Chabad (Ezekial 45:18-46:15)',
      'Haftarah: Shabbat HaChodesh+Erev Rosh Chodesh: Some Sephardim and Chabad (Ezekial 45:18-46:15)']],
  around: ['Purim 3-Mar-2026', 'Ki Tissa 7-Mar-2026', "Vayakhel+P'kudei 14-Mar-2026", 'Rosh Chodesh Nisan 19-Mar-2026', 'Vayikra 21-Mar-2026'],
  at: 2, offset: 0 };

type Case = { k: string; f: string; bytes: number; last: number; ends: number; sha: string; tabs: string[]; type: 'Torah' | 'Haftarah';
  /** a catalogue item: its row and line, and a line of the same row of the same kind to sing instead */
  row?: Row; text?: string; neighbour?: string;
  /** a custom item: its Rishon range, and the range one verse longer */
  range?: string; longer?: string };
const CASES: Case[] = [
  { k: '1-custom-num29_24-26', f: 'b131-1-custom-num29_24-26-cm.txt', bytes: 5719, last: 150, ends: 3,
    sha: 'ffa0fd1b025110a09744f4ed87dc0d3735296651be10229a14d85fc289f8d945', tabs: ['KOHEN=NUM29:24-29:26'], type: 'Torah',
    range: 'NUM29:24-29:26', longer: 'NUM29:24-29:27' },
  { k: '2-chukkat-triennial-year3', f: 'b131-2-chukkat-triennial-year3-cm.txt', bytes: 110874, last: 2852, ends: 47,
    sha: '111a0f9679e659902c802e6d7afc5e4fddd29a5cf182e3add8fc4e481cd6059c',
    tabs: ['KOHEN=NUM19:1-19:6', 'LEVI=NUM19:7-19:9', 'SHLISHI=NUM19:10-19:17', 'REVII=NUM19:18-19:22', 'CHAMISHI=NUM20:1-20:6',
      'SHISHI=NUM20:7-20:13', 'SHVII=NUM20:14-20:21', 'MAFTIR=NUM20:18-20:21'], type: 'Torah',
    row: CHUKKAT, text: 'Shabbat Triennial year 3', neighbour: 'Shabbat afternoon (Balak)' },
  { k: '3-nitzavim-triennial-year1', f: 'b131-3-nitzavim-triennial-year1-cm.txt', bytes: 112347, last: 2912, ends: 40,
    sha: 'c129c856a37f889eb55b686952c7f34a3d42629e7c428a3d15c8ae1c084fd5b5',
    tabs: ['KOHEN=DEU29:9-29:11', 'LEVI=DEU29:12-29:14', 'SHLISHI=DEU29:15-29:28', 'REVII=DEU30:1-30:6', 'CHAMISHI=DEU30:7-30:10',
      'SHISHI=DEU30:11-30:14', 'SHVII=DEU30:15-30:20'], type: 'Torah',
    row: NITZAVIM, text: 'Shabbat Triennial year 1', neighbour: 'Shabbat afternoon (Vayeilech)' },
  { k: '4-yk-minchah-mishk-hanefesh', f: 'b131-4-yk-minchah-mishk-hanefesh-cm.txt', bytes: 57313, last: 1482, ends: 30,
    sha: '5859a15356cd5481f84840ff36f885e1e9d477b92cefe7f013ffc5e4530995df',
    tabs: ['KOHEN=LEV16:29-16:34', 'LEVI=LEV19:1-19:18', 'SHLISHI=LEV19:32-19:37'], type: 'Torah',
    row: YK, text: 'Minchah-Standard Melody (Mishk. Hanefesh)', neighbour: 'Minchah-Standard Melody (Alt. Mishk. Hanefesh)' },
  { k: '5-vp-haftarah-hachodesh-erev-rc-most-ashkenazim', f: 'b131-5-vp-haftarah-hachodesh-erev-rc-most-ashkenazim-cm.txt', bytes: 74525, last: 1924, ends: 30,
    sha: 'e7c6daaf0a402154ffd6b522b0543aeb0b74068400cf7a5332746ba350100ec1',
    tabs: ['R1=EZE45:16-46:18', 'R2=1SA20:18-20:18', 'R3=1SA20:42-20:42'], type: 'Haftarah',
    row: VP, text: 'Haftarah: Shabbat HaChodesh+Erev Rosh Chodesh: Most Ashkenazim', neighbour: 'Haftarah: Shabbat HaChodesh: Most Ashkenazim' },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => (c.range ? custom(c.range) : line(c.row!.iso, c.row!.label, c.text!, c.row!.cycle));

describe('b131: phase 2, five readings whole in Common Melody', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k} opens the tabs its ${c.range ? 'dialog shot' : 'Details'} shows${c.row ? ', from a row whose groups list the lines its picker shot shows' : ''}`, () => {
      if (c.row) {
        const gs = rowOf(c.row.iso, c.row.label, c.row.cycle).groups.map((g) => [g.title, ...g.items.map((i) => i.label)]);
        // the Yom Kippur list scrolls: the shot shows its first lines
        expect(c.row === YK ? [gs[0].slice(0, c.row.shown[0].length)] : gs).toEqual(c.row.shown);
      }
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
  it('positive control: the five goldens are five different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('the ranges and rows each pick was made in, from capture day 2026-12-13 (pinned, not the clock); item 2 at +1 year, item 3 at -1 year', () => {
    const at = (o: number) => pickerRange(absFromIso(DAY), o);
    const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
    expect(lab(at(0))).toBe(DEFAULT_RANGE);
    // b131-2-picker.png and b131-3-picker.png print these, and README.txt says so
    expect(lab(at(1))).toBe(PLUS1_RANGE);
    expect(lab(at(-1))).toBe(MINUS1_RANGE);
    const rowsIn = (o: number) => { const r = at(o); return pickerRows(r.from, r.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`); };
    for (const row of [CHUKKAT, NITZAVIM, YK, VP]) {
      const rs = rowsIn(row.offset), i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), row.label).toEqual(row.around);
    }
    // the known slip: the shot's row above Nitzavim is not ours, and is the only row of the six that differs
    const shot = NITZAVIM.around.map((x) => (x === SLIP.ours ? SLIP.shot : x));
    expect(shot.filter((x, i) => x !== NITZAVIM.around[i])).toEqual([SLIP.shot]);
    expect(rowsIn(-1)).not.toContain(SLIP.shot);
    // red: Chukkat 1-Jul-2028 and Nitzavim 20-Sep-2025 are not in the default range; Chukkat is not at -1, Nitzavim not at +1
    const rs0 = rowsIn(0);
    expect(rs0).not.toContain('Chukkat 1-Jul-2028');
    expect(rs0).not.toContain('Nitzavim 20-Sep-2025');
    expect(rowsIn(-1)).not.toContain('Chukkat 1-Jul-2028');
    expect(rowsIn(1)).not.toContain('Nitzavim 20-Sep-2025');
    // red: the day before shows another default range
    expect(lab(pickerRange(absFromIso('2026-12-12'), 0))).not.toBe(DEFAULT_RANGE);
  });
  it('the cycle dropdown: item 2\'s line exists only with year 3, item 3\'s only with year 1', () => {
    for (const cy of [0, 1, 2] as const) expect(rowOf(CHUKKAT.iso, CHUKKAT.label, cy).groups[0].items.map((i) => i.label), `Chukkat cycle ${cy}`).not.toContain('Shabbat Triennial year 3');
    for (const cy of [0, 2, 3] as const) expect(rowOf(NITZAVIM.iso, NITZAVIM.label, cy).groups[0].items.map((i) => i.label), `Nitzavim cycle ${cy}`).not.toContain('Shabbat Triennial year 1');
  });
  it('red: a golden against another melody or a neighbour line (or a range one verse longer) is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), g = golden(c.f);
      for (const other of [SPIRO, BINDER]) {
        const s = styleOf(o, other);
        expect(s.name.trim(), c.k).toBe(other);
        expect(play(o, s) === g, `${c.k} in ${other}`).toBe(false);
      }
      const n = c.range ? custom(c.longer!) : line(c.row!.iso, c.row!.label, c.neighbour!, c.row!.cycle);
      expect(play(n) === g, `${c.k} vs ${c.neighbour ?? c.longer}`).toBe(false);
    }
    // the gate's own comparison goes red on a one-byte change
    const c2 = caseOf('2-chukkat-triennial-year3'), call = play(optOf(c2)), g2 = golden(c2.f);
    const flipped = call.slice(0, 60000) + (call[60000] === 'A' ? 'B' : 'A') + call.slice(60001);
    expect(report(call, g2)).toBe('byte-identical');
    expect(report(flipped, g2)).not.toBe('byte-identical');
  });
  it('red: item 5 (HaChodesh+Erev Rosh Chodesh) sings b128-1\'s Eze 45:16-46:18 marks first, then goes on to 1Sa 20:18 and 20:42', () => {
    const g5 = splitMarks(golden(caseOf('5-vp-haftarah-hachodesh-erev-rc-most-ashkenazim').f)).marks;
    const g1 = splitMarks(golden('b128-1-vp-haftarah-hachodesh-most-ashkenazim-cm.txt')).marks;
    expect(g1.length).toBeLessThan(g5.length);
    expect(g5.slice(0, 1700)).toEqual(g1.slice(0, 1700));
  });
}, 600000);
