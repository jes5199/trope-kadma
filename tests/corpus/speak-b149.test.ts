// THE b149 GATE (reference batch 149, reference #53178, 2026-12-15: tt-handoff/shots/b149/README.txt, SHA256SUMS verified (37 files);
// copies in tests/fixtures/golden/b149-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in
// "Ashkenazic - Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is
// Verified in Common Melody too. TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab
// ticked, toolbar Play from the first tab's w1 to the end, one speak call each. All readings, Annual.
// CAPTURE DAY 2026-12-15 (pinned, not the clock). Item 1 In Israel, "- year" 4 times (range1.png: 11-Dec.-2021..20-Jan.-2024);
// item 2 Diaspora, "- year" once (range2.png: 7-Dec.-2024..16-Jan.-2027). The reference: both shifted ranges were pixel-equal to
// shots of the same ranges taken on 2026-12-14, though the default range moved at midnight (24-Nov.-2025 -> 25-Nov.-2025).
// Ours agrees (pinned below): a "- year" range is centred on the row the step lands on, not on today.
// Items 1-2 are opened from the picker row and line *-picker.png shows (rowOptions, Details = our tabs, *-top.png = the tab
// row). Items 3-4 as b64: Readings > Custom readings, type Torah, Rishon only (*-dialog.png), unnamed, not saved, opened,
// toolbar Play from w1.
//   1  In Israel: Mattot 23-Jul-2022 "Shabbat" (Num 30:2-32:42 in seven, Maftir 32:40-42)                     242,718 B  marks 0..6204
//   2  Pesach 13-Apr-2025 > 20-Apr-2025 "Diaspora - Day 7 (Shabbat)" (Exo 13:17-15:26 in seven, Maftir Num 28:19-25)
//                                                                                                              153,887 B  marks 0..3957
//   3  Custom Torah, Rishon = EXO14:4-14:5                                                                       5,633 B  marks 0..144
//   4  Custom Torah, Rishon = EXO14:20-14:20                                                                     3,262 B  marks 0..84
// Results: docs/OBSERVED.md "reference batch 149".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType, typeLabel } from '../../src/core/melody/styles';
import { auxType } from '../../src/core/melody/auxMelody';
import { absFromIso } from '../../src/core/calendar/hebrew';
import { detailsText, pickerRows, pickerRange, rangeLabel, rowOptions, openTarget, type Cycle } from '../../src/core/calendar/picker';
import type { Locale } from '../../src/core/calendar/parsha';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { CUSTOM_TYPES, UNSAVED_TITLE, customCatalog, customType, openedName, rangeProblem, slotText } from '../../src/core/custom/custom';
import { rangeLabel as tabLabel } from '../../src/ui/AliyahTabs';
import { DEFAULT_PREFS, resolveSelection } from '../../src/ui/store';
import { playSpan, readerChant } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const CM = 'Ashkenazic - Common Melody', SPIRO = 'Ashkenazic - Spiro', BINDER = 'Ashkenazic - Binder';

/** The row `label` on `iso` in `loc`, All readings, the cycle dropdown on `cycle` (0 = Annual): its reading and groups. */
function rowOf(iso: string, label: string, cycle: Cycle = 0, loc: Locale = 'diaspora') {
  const c = absFromIso(iso);
  const row = pickerRows(c - 1200, c + 400, loc, 'all').find((x) => x.label === label && x.abs === c);
  if (!row) throw new Error(`no ${label} row on ${iso} (${loc})`);
  const reading = sedrot.find((r) => r.name === row.reading)!;
  return { reading, groups: rowOptions(row, reading, loc, { cycle, annualMaftir: false }).groups };
}
function itemOf(iso: string, label: string, text: string, loc: Locale = 'diaspora') {
  const r = rowOf(iso, label, 0, loc), it = r.groups.flatMap((g) => g.items).find((i) => i.label === text);
  if (!it) throw new Error(`no line ${text}`);
  return { reading: r.reading, it };
}
function line(iso: string, label: string, text: string, loc: Locale = 'diaspora'): SedrotOption {
  const { reading, it } = itemOf(iso, label, text, loc);
  const s = resolveSelection(sedrot, openTarget(reading, it)!);
  if (!s.ok) throw new Error(s.message);
  return s.option;
}
/** The classic Custom readings form's Open, unnamed, type Torah, Rishon only (b149-3-dialog.png, b149-4-dialog.png). */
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

const DAY14 = '2026-12-14', DAY15 = '2026-12-15';
const RANGE0_14 = '24-Nov.-2025..3-Jan.-2028', RANGE0_15 = '25-Nov.-2025..4-Jan.-2028';
const RANGE_M4 = '11-Dec.-2021..20-Jan.-2024', RANGE_M1 = '7-Dec.-2024..16-Jan.-2027';
/** A picker shot: the location and range offset, the row, its lines (`shown` whole, or `scrolled`: a run of the flattened
 *  list from its top), and the left list's rows (`around`, the row at `at`; book headers left out). */
type Row = { loc: Locale; offset: number; range: string; iso: string; label: string; shown?: string[][]; scrolled?: string[]; around: string[]; at: number };
// b149-1-picker.png: In Israel, "- year" 4 times, Sh'lach to Va'etchanan 2022 (Mattot and Masei apart in Israel)
const MATTOT: Row = { loc: 'israel', offset: -4, range: RANGE_M4, iso: '2022-07-23', label: 'Mattot',
  shown: [['Torah readings (Mattot)', 'Shabbat', 'Shabbat afternoon (Masei)', 'Weekday'], ['Haftarah readings (Mattot)', 'Haftarah']],
  around: ["Sh'lach 18-Jun-2022", 'Korach 25-Jun-2022', 'Rosh Chodesh Tammuz 29-Jun-2022/30-Jun-2022', 'Chukkat 2-Jul-2022', 'Balak 9-Jul-2022',
    'Pinchas 16-Jul-2022', 'Fast of Tammuz 17-Jul-2022', 'Mattot 23-Jul-2022', 'Rosh Chodesh Av 29-Jul-2022', 'Masei 30-Jul-2022',
    "D'varim 6-Aug-2022", "Tisha B'Av 7-Aug-2022", "Va'etchanan 13-Aug-2022"], at: 7 };
// b149-2-picker.png: Diaspora, "- year" once, Rosh Chodesh Nisan to B'midbar 2025; Pesach's list from its top to the last line shown
const D7 = 'Diaspora - Day 7 (Shabbat)';
const PESACH: Row = { loc: 'diaspora', offset: -1, range: RANGE_M1, iso: '2025-04-13', label: 'Pesach',
  scrolled: ['Torah readings (Pesach)', 'Diaspora - Day 1 (Weekday)', 'Diaspora - Day 2', 'Diaspora - Intermed. Day 1 (except Shabbat)',
    'Diaspora - Intermed. Day 2 (except Sunday)', 'Diaspora - Intermed. Day 3 (exc. Mon. or Shab.)', 'Diaspora - Intermed. Day 4', D7,
    'Diaspora - Day 8 (Weekday)', "Shabbat afternoon (Sh'mini)", 'Haftarah readings (Pesach)', 'Haftarah: Pesach Day 1', 'Haftarah: Pesach Day 2',
    'Haftarah: Pesach Day 7 - Diaspora', 'Haftarah: Pesach Day 8'],
  around: ['Rosh Chodesh Nisan 30-Mar-2025', 'Vayikra 5-Apr-2025', 'Tzav 12-Apr-2025', 'Pesach 13-Apr-2025 > 20-Apr-2025', "Sh'mini 26-Apr-2025",
    'Rosh Chodesh Iyyar 28-Apr-2025/29-Apr-2025', "Tazria+M'tzora 3-May-2025", "Acharei+K'doshim 10-May-2025", 'Emor 17-May-2025',
    "B'har+B'chukotai 24-May-2025", 'Rosh Chodesh Sivan 28-May-2025', "B'midbar 31-May-2025"], at: 3 };
const ROWS = [MATTOT, PESACH];

type Case = { k: string; f: string; bytes: number; last: number; ends: number; sha: string; tabs: string[]; labels: string[]; top: string[];
  /** a catalogue item: its row and line, its Details pane, and a line of the same row to sing instead */
  row?: Row; text?: string; details?: string[]; neighbour?: string;
  /** a custom item: its Rishon range (book, chapter, verse to chapter, verse), and the range one verse longer */
  range?: [string, number, number, number, number]; longer?: string };
const SEVEN = ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir'];
const RULE = '---------------------';
const CASES: Case[] = [
  { k: '1-mattot-2022-shabbat-israel', f: 'b149-1-mattot-2022-shabbat-israel-cm.txt', bytes: 242718, last: 6204, ends: 115,
    sha: '7ca98f5944cf1a56a7d9dd7b34ce86e6e2211da0c97610b69c7af4ba2c583d31',
    tabs: ['KOHEN=NUM30:2-30:17', 'LEVI=NUM31:1-31:12', 'SHLISHI=NUM31:13-31:24', 'REVII=NUM31:25-31:41', 'CHAMISHI=NUM31:42-31:54',
      'SHISHI=NUM32:1-32:19', 'SHVII=NUM32:20-32:42', 'MAFTIR=NUM32:40-32:42'], labels: SEVEN,
    top: ['Num. 30:2-30:17', 'Num. 31:1-31:12', 'Num. 31:13-31:24', 'Num. 31:25-31:41', 'Num. 31:42-31:54', 'Num. 32:1-32:19',
      'Num. 32:20-32:42', 'Num. 32:40-32:42'],
    details: ['Mattot: Shabbat', 'Torah', RULE, 'Kohen: NUM30:2-30:17', 'Levi: NUM31:1-31:12', 'Shlishi: NUM31:13-31:24', 'Revii: NUM31:25-31:41',
      'Chamishi: NUM31:42-31:54', 'Shishi: NUM32:1-32:19', 'Shvii: NUM32:20-32:42', 'Maftir: NUM32:40-32:42'],
    row: MATTOT, text: 'Shabbat', neighbour: 'Shabbat afternoon (Masei)' },
  { k: '2-pesach-2025-day7-shabbat', f: 'b149-2-pesach-2025-day7-shabbat-cm.txt', bytes: 153887, last: 3957, ends: 70,
    sha: '7351b6c613ece9b2f5a9500aacd30a7f7a7b6574cdf5a8c10fdec4a07e7c9b68',
    tabs: ['KOHEN=EXO13:17-13:19', 'LEVI=EXO13:20-13:22', 'SHLISHI=EXO14:1-14:4', 'REVII=EXO14:5-14:8', 'CHAMISHI=EXO14:9-14:14',
      'SHISHI=EXO14:15-14:25', 'SHVII=EXO14:26-15:26', 'MAFTIR=NUM28:19-28:25'], labels: SEVEN,
    top: ['Exo. 13:17-13:19', 'Exo. 13:20-13:22', 'Exo. 14:1-14:4', 'Exo. 14:5-14:8', 'Exo. 14:9-14:14', 'Exo. 14:15-14:25', 'Exo. 14:26-15:26',
      'Num. 28:19-28:25'],
    details: [`Pesach: ${D7}`, 'Torah', RULE, 'Kohen: EXO13:17-13:19', 'Levi: EXO13:20-13:22', 'Shlishi: EXO14:1-14:4', 'Revii: EXO14:5-14:8',
      'Chamishi: EXO14:9-14:14', 'Shishi: EXO14:15-14:25', 'Shvii: EXO14:26-15:26', 'Maftir: NUM28:19-28:25'],
    row: PESACH, text: D7, neighbour: 'Diaspora - Day 8 (Weekday)' },
  { k: '3-custom-exo14_4-5', f: 'b149-3-custom-exo14_4-5-cm.txt', bytes: 5633, last: 144, ends: 2,
    sha: 'f10c5b9eeb7bd59d007325d27134e556716c04edd60892051699cbf74e1343a4',
    tabs: ['KOHEN=EXO14:4-14:5'], labels: ['Rishon'], top: ['Exo. 14:4-14:5'], range: ['EXO', 14, 4, 14, 5], longer: 'EXO14:4-14:6' },
  { k: '4-custom-exo14_20', f: 'b149-4-custom-exo14_20-cm.txt', bytes: 3262, last: 84, ends: 1,
    sha: 'a2e4c8b97a44b4fb712051c5066b904a5fa38a00bc5e2a0923776c8c55a7989c',
    tabs: ['KOHEN=EXO14:20-14:20'], labels: ['Rishon'], top: ['Exo. 14:20-14:20'], range: ['EXO', 14, 20, 14, 20], longer: 'EXO14:20-14:21' },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const rangeOf = (c: Case) => slotText(...c.range!);
const optOf = (c: Case) => (c.range ? custom(rangeOf(c)) : line(c.row!.iso, c.row!.label, c.text!, c.row!.loc));
const rangeOn = (day: string, o: number, loc: Locale) => pickerRange(absFromIso(day), o, loc);
const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const rowsIn = (day: string, o: number, loc: Locale) => { const r = rangeOn(day, o, loc); return pickerRows(r.from, r.to, loc, 'all').map((x) => `${x.label} ${x.dates}`); };
const groupsOf = (row: Row) => rowOf(row.iso, row.label, 0, row.loc).groups.map((g) => [g.title, ...g.items.map((i) => i.label)]);

describe('b149: phase 2, four readings whole in Common Melody', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last})`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k} opens the tabs its ${c.row ? 'Details and ' : ''}tab row show${c.row ? ', from a row whose groups list the lines its picker shot shows' : ''}`, () => {
      if (c.row?.shown) expect(groupsOf(c.row)).toEqual(c.row.shown);
      if (c.row?.scrolled) expect(groupsOf(c.row).flat().slice(0, c.row.scrolled.length)).toEqual(c.row.scrolled);
      const o = optOf(c);
      expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).toEqual(c.tabs);
      expect(tabParts(o).map((t) => t.label)).toEqual(c.labels);
      expect(tabParts(o).map((t) => tabLabel(t.range))).toEqual(c.top);
      if (c.row) {
        const { reading, it: item } = itemOf(c.row.iso, c.row.label, c.text!, c.row.loc);
        expect(detailsText(reading, item).split('\n')).toEqual(c.details);
      }
      expect(styleOf(o).name.trim()).toBe(CM);
      expect(typeLabel(styleType(o.type)), c.k).toBe('Torah');
      expect(auxType(o), c.k).toBeNull();
    });
    it(`BYTE GATE: ${c.k}`, () => {
      const o = play(optOf(c)), g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
  }
  it('positive control: the four goldens are four different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('the custom dialog (b149-3-dialog.png, b149-4-dialog.png): type Torah, the eight slots, Rishon set by Edit and nothing else; opened as "Customized reading"', () => {
    expect(CUSTOM_TYPES.map((t) => t.label)).toEqual(['Torah', 'Haftarah', 'Megillah', 'High Holidays Torah']);
    expect(customType('torah').slots.map((s) => s.label)).toEqual(['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', 'Shvii', 'Maftir']);
    expect(CASES.filter((c) => c.range).map(rangeOf)).toEqual(['EXO14:4-14:5', 'EXO14:20-14:20']);
    for (const c of CASES.filter((x) => x.range)) {
      expect(rangeProblem(db, 'torah', rangeOf(c)), c.k).toBeNull();
      expect(openedName({ name: '', type: 'torah', slots: { KOHEN: rangeOf(c) } }).name).toBe(UNSAVED_TITLE);
    }
    expect(UNSAVED_TITLE).toBe('Customized reading');
  });
  it('the ranges and rows each pick was made in, on capture day 2026-12-15 (pinned, not the clock)', () => {
    for (const row of ROWS) {
      expect(lab(rangeOn(DAY15, row.offset, row.loc)), `${row.label} at ${row.offset} ${row.loc}`).toBe(row.range);
      const rs = rowsIn(DAY15, row.offset, row.loc), i = rs.indexOf(row.around[row.at]);
      expect(i, row.label).toBeGreaterThanOrEqual(row.at);
      expect(rs.slice(i - row.at, i - row.at + row.around.length), `${row.label} ${row.iso}`).toEqual(row.around);
    }
    // red: both rows are outside the default range (the year steps were needed)
    expect(rowsIn(DAY15, 0, 'israel')).not.toContain(MATTOT.around[MATTOT.at]);
    expect(rowsIn(DAY15, 0, 'diaspora')).not.toContain(PESACH.around[PESACH.at]);
    // red: In Diaspora, 2022 read Mattot and Masei together a week later (Mattot+Masei 30-Jul-2022), so no Mattot 23-Jul-2022 row
    expect(rowsIn(DAY15, -4, 'diaspora')).not.toContain('Mattot 23-Jul-2022');
    expect(rowsIn(DAY15, -4, 'diaspora')).toContain('Mattot+Masei 30-Jul-2022');
    // red: In Israel Pesach lists no Diaspora line
    expect(rowOf(PESACH.iso, 'Pesach', 0, 'israel').groups.flatMap((g) => g.items.map((i) => i.label))).not.toContain(D7);
  });
  it('the door\'s rollover: the "- year" ranges are the same on 2026-12-14 and 2026-12-15; the default range moves a day', () => {
    // the reference: range1.png and range2.png pixel-equal to shots of the same ranges taken on 14-Dec (b142's gate: +1y the same 13-Dec and 14-Dec)
    for (const loc of ['israel', 'diaspora'] as const) {
      expect(lab(rangeOn(DAY14, -4, loc)), loc).toBe(RANGE_M4);
      expect(lab(rangeOn(DAY15, -4, loc)), loc).toBe(RANGE_M4);
      expect(lab(rangeOn(DAY14, -1, loc)), loc).toBe(RANGE_M1);
      expect(lab(rangeOn(DAY15, -1, loc)), loc).toBe(RANGE_M1);
      // red: the default range is not the same on the two days (one day later at both ends)
      const d14 = rangeOn(DAY14, 0, loc), d15 = rangeOn(DAY15, 0, loc);
      expect([lab(d14), lab(d15)], loc).toEqual([RANGE0_14, RANGE0_15]);
      expect([d15.from - d14.from, d15.to - d14.to], loc).toEqual([1, 1]);
    }
  });
  it('red: a golden against another melody, a neighbour line or a range one verse longer is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), g = golden(c.f);
      for (const other of [SPIRO, BINDER]) {
        const s = styleOf(o, other);
        expect(s.name.trim(), c.k).toBe(other);
        expect(play(o, s) === g, `${c.k} in ${other}`).toBe(false);
      }
      const n = c.range ? custom(c.longer!) : line(c.row!.iso, c.row!.label, c.neighbour!, c.row!.loc);
      expect(play(n) === g, `${c.k} vs ${c.neighbour ?? c.longer}`).toBe(false);
    }
    // not a red but a pin: item 2's In Israel counterpart (Pesach / Israel - Day 7 (Shabbat), the same eight ranges) sings the
    // Diaspora call byte for byte, which is why the index credits it too; the In Israel vs Diaspora red for these items is
    // the picker's (above: Israel lists no Diaspora line; Diaspora 2022 has no Mattot 23-Jul-2022 row)
    const israel = line(PESACH.iso, 'Pesach', 'Israel - Day 7 (Shabbat)', 'israel');
    expect(tabParts(israel).map((t) => `${t.key}=${t.raw}`)).toEqual(caseOf('2-pesach-2025-day7-shabbat').tabs);
    expect(play(israel)).toBe(golden(caseOf('2-pesach-2025-day7-shabbat').f));
    // the gate's own comparison goes red on a one-byte change
    const c4 = caseOf('4-custom-exo14_20'), call = play(optOf(c4)), g4 = golden(c4.f);
    const flipped = call.slice(0, 2000) + (call[2000] === 'A' ? 'B' : 'A') + call.slice(2001);
    expect(report(call, g4)).toBe('byte-identical');
    expect(report(flipped, g4)).not.toBe('byte-identical');
  });
}, 600000);
