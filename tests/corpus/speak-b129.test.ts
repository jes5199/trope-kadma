// THE b129 GATE (reference batch 129, 2026-12-13: tt-handoff/shots/b129/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b129-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in "Ashkenazic -
// Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is Verified in Common
// Melody too. TT6 6.0.422 under Wine, Diaspora, a fresh launch per capture, defaults (Accent blank), every tab ticked,
// toolbar Play from the first tab's w1 to the end, one speak call each.
// Catalogue items are opened from the picker row and line *-picker.png shows (rowOptions, Details = our tabs), the default
// range 23-Nov.-2025..2-Jan.-2028 on capture day 2026-12-13 (pinned, not the clock); item 6 in the range +2 years
// (4-Dec.-2027..12-Jan.-2030), the row selected first, then the cycle dropdown on "Triennial reading - year 1". Custom
// items (1, 2) as b64: Readings > Custom readings, type Torah, Rishon only (book, start chapter, start verse, To chapter,
// To verse), unnamed, not saved (*-dialog0.png before, *-dialog.png after Set), Open, one tab "Rishon" (*-opened.png).
//   1  Custom Torah, Rishon = EXO33:18-33:19                                                       3,714 B  marks 0..95
//   2  Custom Torah, Rishon = DEU32:2-32:3                                                         2,858 B  marks 0..72
//   3  Ki Tissa 7-Mar-2026 "Haftarah: Shabbat Parah: Sephardim and Chabad" (Eze 36:16-36)        46,553 B  marks 0..1203
//   4  Ki Tissa 7-Mar-2026 "Haftarah: Shabbat Parah: Most Ashkenazim" (Eze 36:16-38)             51,480 B  marks 0..1329
//   5  Yom Kippur 21-Sep-2026 "Shacharit-Standard Melody" (Lev 16:1-34 in six, Maftir Num 29:7-11) 98,783 B  marks 0..2548
//   6  Balak 30-Jun-2029 (+2 years), Triennial year 1, "Shabbat Triennial year 1" (Num 22:2-38, Maftir 22:36-38) 101,093 B  marks 0..2607
//   7  Acharei 1-May-2027 "Shabbat afternoon (K'doshim)" (Lev 19:1-14 in three)                  23,793 B  marks 0..621
// Results: docs/OBSERVED.md "reference batch 129".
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
/** The classic Custom readings form's Open, unnamed, type Torah, Rishon only (b129-N-dialog.png). */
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

const DEFAULT_RANGE = '23-Nov.-2025..2-Jan.-2028', PLUS2_RANGE = '4-Dec.-2027..12-Jan.-2030', DAY = '2026-12-13';
type Row = { iso: string; label: string; cycle: Cycle; shown: string[][]; around: string[]; at: number; offset: number };
// b129-3/4-picker.png: Purim above, Vayakhel+P'kudei below; three Torah lines, two Haftarah
const KITISSA: Row = { iso: '2026-03-07', label: 'Ki Tissa', cycle: 0,
  shown: [['Torah readings (Ki Tissa)', 'Shabbat Parah', 'Shabbat afternoon (Vayakhel)', 'Weekday'],
    ['Haftarah readings (Ki Tissa)', 'Haftarah: Shabbat Parah: Most Ashkenazim', 'Haftarah: Shabbat Parah: Sephardim and Chabad']],
  around: ['Fast of Esther 2-Mar-2026', 'Purim 3-Mar-2026', 'Ki Tissa 7-Mar-2026', "Vayakhel+P'kudei 14-Mar-2026"], at: 2, offset: 0 };
// b129-5-picker.png: Ha'azinu above, V'zot Hab'rachah and Sukkot below; the Torah list scrolls, its first fourteen lines shown
const YK: Row = { iso: '2026-09-21', label: 'Yom Kippur', cycle: 0,
  shown: [['Torah readings (Yom Kippur)', 'Shacharit-Holiday Melody', 'Shacharit-Standard Melody', 'Shacharit-Some Sephardim-Standard Melody',
    'Shacharit Reform Alt.-Holiday Melody', 'Shacharit Reform  Alt.-Standard Melody', 'Minchah-Standard Melody (Many Congregations)',
    'Minchah-Standard Melody - Some Sephardim', 'Minchah-Holiday Melody (Some Congregations)',
    'Minchah-Standard Melody (Alt. Harlow Machzor and Lev Shalem)', 'Minchah-Standard Melody (Alt. Machzor Hadash)',
    'Minchah-Standard Melody (Mishk. Hanefesh)', 'Minchah-Standard Melody (Alt. Mishk. Hanefesh)',
    'Minchah (Alt. Gates of Rep. Std Melody)', 'Minchah (Alt. Gates of Rep. Holiday Melody)']],
  around: ['Fast of Gedalia 14-Sep-2026', "Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026', "V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026",
    'Sukkot 26-Sep-2026 > 1-Oct-2026'], at: 2, offset: 0 };
// b129-6-picker.png (+2 years, Triennial reading - year 1): Chukkat above, Fast of Tammuz and Pinchas below
const BALAK: Row = { iso: '2029-06-30', label: 'Balak', cycle: 1,
  shown: [['Torah readings (Balak)', 'Shabbat Triennial year 1', 'Shabbat afternoon (Pinchas)', 'Weekday'], ['Haftarah readings (Balak)', 'Haftarah']],
  around: ['Korach 16-Jun-2029', 'Chukkat 23-Jun-2029', 'Balak 30-Jun-2029', 'Fast of Tammuz 1-Jul-2029', 'Pinchas 7-Jul-2029'], at: 2, offset: 2 };
// b129-7-picker.png: Pesach above, Rosh Chodesh Iyyar and K'doshim below
const ACHAREI: Row = { iso: '2027-05-01', label: 'Acharei', cycle: 0,
  shown: [['Torah readings (Acharei)', 'Shabbat', "Shabbat afternoon (K'doshim)", 'Weekday'], ['Haftarah readings (Acharei)', 'Haftarah: Ashkenazim', 'Haftarah: Sephardim']],
  around: ["M'tzora 17-Apr-2027", 'Pesach 22-Apr-2027 > 29-Apr-2027', 'Acharei 1-May-2027', 'Rosh Chodesh Iyyar 7-May-2027/8-May-2027', "K'doshim 8-May-2027"], at: 2, offset: 0 };

type Case = { k: string; f: string; bytes: number; last: number; ends: number; sha: string; tabs: string[]; type: 'Torah' | 'Haftarah';
  /** a catalogue item: its row and line, and a line of the same row of the same kind to sing instead */
  row?: Row; text?: string; neighbour?: string;
  /** a custom item: its Rishon range, and the range one verse longer */
  range?: string; longer?: string };
const CASES: Case[] = [
  { k: '1-custom-exo33_18-19', f: 'b129-1-custom-exo33_18-19-cm.txt', bytes: 3714, last: 95, ends: 2,
    sha: 'cad63d137605d32efd3c5559ff5945ddceda974b83a34b5ca4e026ebd20a2e2d', tabs: ['KOHEN=EXO33:18-33:19'], type: 'Torah',
    range: 'EXO33:18-33:19', longer: 'EXO33:18-33:20' },
  { k: '2-custom-deu32_2-3', f: 'b129-2-custom-deu32_2-3-cm.txt', bytes: 2858, last: 72, ends: 2,
    sha: '3633ba88b04d434235ae3cc80e3e45829f173199ce08d3ee2d99446029ede8bf', tabs: ['KOHEN=DEU32:2-32:3'], type: 'Torah',
    range: 'DEU32:2-32:3', longer: 'DEU32:2-32:4' },
  { k: '3-kitissa-haftarah-parah-sephardim-chabad', f: 'b129-3-kitissa-haftarah-parah-sephardim-chabad-cm.txt', bytes: 46553, last: 1203, ends: 21,
    sha: '8b7a49a21a36416cd1363f21b876c559d609921a88db5016d999c4d2eb5d4900', tabs: ['R1=EZE36:16-36:36'], type: 'Haftarah',
    row: KITISSA, text: 'Haftarah: Shabbat Parah: Sephardim and Chabad', neighbour: 'Haftarah: Shabbat Parah: Most Ashkenazim' },
  { k: '4-kitissa-haftarah-parah-most-ashkenazim', f: 'b129-4-kitissa-haftarah-parah-most-ashkenazim-cm.txt', bytes: 51480, last: 1329, ends: 23,
    sha: 'b77f40cedb761e21eccc05a43192a680f9b66cf555378fc97632202299b6f57c', tabs: ['R1=EZE36:16-36:38'], type: 'Haftarah',
    row: KITISSA, text: 'Haftarah: Shabbat Parah: Most Ashkenazim', neighbour: 'Haftarah: Shabbat Parah: Sephardim and Chabad' },
  { k: '5-yk-shacharit-standard', f: 'b129-5-yk-shacharit-standard-cm.txt', bytes: 98783, last: 2548, ends: 39,
    sha: '98969ca0b642f34c67f8a69d672f1ab147e30018dcef784c96243388b220455c',
    tabs: ['KOHEN=LEV16:1-16:6', 'LEVI=LEV16:7-16:11', 'SHLISHI=LEV16:12-16:17', 'REVII=LEV16:18-16:24', 'CHAMISHI=LEV16:25-16:30',
      'SHISHI=LEV16:31-16:34', 'MAFTIR=NUM29:7-29:11'], type: 'Torah',
    row: YK, text: 'Shacharit-Standard Melody', neighbour: 'Shacharit-Some Sephardim-Standard Melody' },
  { k: '6-balak-triennial-year1', f: 'b129-6-balak-triennial-year1-cm.txt', bytes: 101093, last: 2607, ends: 40,
    sha: '821c3cbce1a880f531d9ac37a6c9a690e730fb8fc1ba73d78c4b29f37e69c4c0',
    tabs: ['KOHEN=NUM22:2-22:4', 'LEVI=NUM22:5-22:7', 'SHLISHI=NUM22:8-22:12', 'REVII=NUM22:13-22:20', 'CHAMISHI=NUM22:21-22:27',
      'SHISHI=NUM22:28-22:30', 'SHVII=NUM22:31-22:38', 'MAFTIR=NUM22:36-22:38'], type: 'Torah',
    row: BALAK, text: 'Shabbat Triennial year 1', neighbour: 'Shabbat afternoon (Pinchas)' },
  { k: '7-acharei-afternoon-kdoshim', f: 'b129-7-acharei-afternoon-kdoshim-cm.txt', bytes: 23793, last: 621, ends: 14,
    sha: 'ae5a55f3d7e4e087975bdef701a800eaa7bfd52dab419718ddd2783dadf226a1',
    tabs: ['KOHEN=LEV19:1-19:4', 'LEVI=LEV19:5-19:10', 'SHLISHI=LEV19:11-19:14'], type: 'Torah',
    row: ACHAREI, text: "Shabbat afternoon (K'doshim)", neighbour: 'Weekday' },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => (c.range ? custom(c.range) : line(c.row!.iso, c.row!.label, c.text!, c.row!.cycle));

describe('b129: phase 2, seven readings whole in Common Melody', () => {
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
  it('positive control: the seven goldens are seven different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('the ranges and rows each pick was made in, from capture day 2026-12-13 (pinned, not the clock); item 6 at +2 years', () => {
    const r0 = pickerRange(absFromIso(DAY), 0), r2 = pickerRange(absFromIso(DAY), 2);
    expect(`${rangeLabel(r0.from)}..${rangeLabel(r0.to)}`).toBe(DEFAULT_RANGE);
    expect(`${rangeLabel(r2.from)}..${rangeLabel(r2.to)}`).toBe(PLUS2_RANGE);
    for (const row of [KITISSA, YK, BALAK, ACHAREI]) {
      const r = row.offset ? r2 : r0;
      const rs = pickerRows(r.from, r.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`);
      const i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), row.label).toEqual(row.around);
    }
    // red: Balak 30-Jun-2029 is not in the default range, and the day before shows another range
    const rs0 = pickerRows(r0.from, r0.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`);
    expect(rs0).not.toContain('Balak 30-Jun-2029');
    const prev = pickerRange(absFromIso('2026-12-12'), 0);
    expect(`${rangeLabel(prev.from)}..${rangeLabel(prev.to)}`).not.toBe(DEFAULT_RANGE);
  });
  it('the cycle dropdown: item 6\'s line exists only with "Triennial reading - year 1"', () => {
    for (const cy of [0, 2, 3] as const) expect(rowOf(BALAK.iso, BALAK.label, cy).groups[0].items.map((i) => i.label), `cycle ${cy}`).not.toContain('Shabbat Triennial year 1');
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
    const c5 = caseOf('5-yk-shacharit-standard'), call = play(optOf(c5)), g5 = golden(c5.f);
    const flipped = call.slice(0, 60000) + (call[60000] === 'A' ? 'B' : 'A') + call.slice(60001);
    expect(report(call, g5)).toBe('byte-identical');
    expect(report(flipped, g5)).not.toBe('byte-identical');
  });
  it('red: item 4 (Eze 36:16-38) and item 3 (36:16-36) share their first 36:16-36 marks, and item 3 stops where item 4 goes on', () => {
    const g3 = splitMarks(golden(caseOf('3-kitissa-haftarah-parah-sephardim-chabad').f)).marks;
    const g4 = splitMarks(golden(caseOf('4-kitissa-haftarah-parah-most-ashkenazim').f)).marks;
    expect(g3.length).toBeLessThan(g4.length);
    expect(g4.slice(0, 1000)).toEqual(g3.slice(0, 1000));
  });
}, 600000);
