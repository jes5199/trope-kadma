// THE b181 GATE (reference batch 181, reference #53536, 2026-12-18: tt-handoff/shots/b181/README.txt, SHA256SUMS verified (18 files);
// copies in tests/fixtures/golden/b181-*). Phase 2 of the verify plan (docs/verify-plan.md): readings played whole in
// "Ashkenazic - Common Melody" (*-style.png), so that every catalogue reading that sings those verses the same way is
// Verified in Common Melody too. TT6 6.0.422 under Wine, a fresh launch per capture, defaults (Accent blank), every tab
// ticked, toolbar Play from the first tab's w1 to the end, one speak call each. All Readings, Diaspora, captured 2026-12-18
// with "+ year" pressed once in a fresh picker before touching any row: 19-Dec.-2026..27-Jan.-2029 (range-b181-N.png, both
// AE 0 against range-ref-plus1y.png). Item 1 of the request (custom DEU1:27-1:28) was withdrawn and not captured; the reference's
// numbering is kept. Each item is opened from the picker row and line *-picker.png shows (rowOptions, Details = our tabs,
// *-top.png = the tab row). In the option list "RA opt 2" is listed first and "RA opt 1" second.
//   2  Sh'mini Atzeret 12-Oct-2028 "Weekday - Diaspora (RA opt 1)" (Deu 14:22-16:17 in five, Maftir Num 29:35-30:1)          141,141 B  marks 0..3657
//   3  Sh'mini Atzeret 12-Oct-2028 "Weekday - Diaspora - Most communities (RA opt 2)" (the same verses, other aliyah ends)  141,243 B  marks 0..3660
// The two sing the same 54 verses and differ in four only: the last verse of an aliyah takes Common Melody's aliyah-end cadence,
// and opt 1 ends Rishon and Sheini on Deu 14:29 and 15:18 where opt 2 ends Rishon and R'vi'i on 15:23 and 16:12 (+3 marks, +102 B).
// Results: docs/OBSERVED.md "reference batch 181".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType, typeLabel } from '../../src/core/melody/styles';
import { auxType, melodyRowTypes } from '../../src/core/melody/auxMelody';
import { absFromIso } from '../../src/core/calendar/hebrew';
import { detailsText, pickerRows, pickerRange, rangeLabel, rowOptions, openTarget, type Cycle } from '../../src/core/calendar/picker';
import type { Locale } from '../../src/core/calendar/parsha';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { rangeLabel as tabLabel } from '../../src/ui/AliyahTabs';
import { DEFAULT_PREFS, resolveSelection } from '../../src/ui/store';
import { playSpan, readerChant } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const CM = 'Ashkenazic - Common Melody', SPIRO = 'Ashkenazic - Spiro', BINDER = 'Ashkenazic - Binder', IDELSOHN = 'Sephardic - Moroccan - (Idelsohn)';

/** The row `label` on `iso` in `loc`, All readings, the cycle dropdown on `cycle` (0 = Annual): its reading and groups. */
function rowOf(iso: string, label: string, cycle: Cycle = 0, loc: Locale = 'diaspora') {
  const c = absFromIso(iso);
  const row = pickerRows(c - 1200, c + 400, loc, 'all').find((x) => x.label === label && x.abs === c);
  if (!row) throw new Error(`no ${label} row on ${iso} (${loc})`);
  const reading = sedrot.find((r) => r.name === row.reading)!;
  return { reading, groups: rowOptions(row, reading, loc, { cycle, annualMaftir: false }).groups };
}
function itemOf(iso: string, label: string, text: string, cycle: Cycle = 0, loc: Locale = 'diaspora') {
  const r = rowOf(iso, label, cycle, loc), it = r.groups.flatMap((g) => g.items).find((i) => i.label === text);
  if (!it) throw new Error(`no line ${text}`);
  return { reading: r.reading, it };
}
function line(iso: string, label: string, text: string, cycle: Cycle = 0, loc: Locale = 'diaspora'): SedrotOption {
  const { reading, it } = itemOf(iso, label, text, cycle, loc);
  const s = resolveSelection(sedrot, openTarget(reading, it)!);
  if (!s.ok) throw new Error(s.message);
  return s.option;
}
const styleOf = (o: SedrotOption, name = CM): Style => chosenStyle(styles, styleType(o.type), name)!;
/** The toolbar's Play with nothing selected on the first tab, every tab ticked: the whole call. */
const play = (o: SedrotOption, style: Style = styleOf(o)) => {
  const r = readerChant(db, o, tabParts(o)[0].key, {}, playSpan({ kind: 'play' }, null, [], 0), style, DEFAULT_PREFS, null);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
const verseEnds = (s: string) => (s.match(/\.\]/g) ?? []).length;
/** a call cut into its verses (each up to its closing `.]`) and the closing tail after the last one, the mark numbers blanked so
 *  verses compare across calls */
const verses = (s: string) => s.replace(/\[:index mark \d+\]/g, '[:index mark N]').split(/(?<=\.\])/).filter((v) => v.length);

const DAY = '2026-12-18', PLUS1 = 1;
const RANGE = '19-Dec.-2026..27-Jan.-2029';
const ISO = '2028-10-12', ROW = "Sh'mini Atzeret";
const RA1 = 'Weekday - Diaspora (RA opt 1)', RA2 = 'Weekday - Diaspora - Most communities (RA opt 2)';
// b181-2-picker.png / b181-3-picker.png (the same list, the other line selected)
const SHOWN = [["Torah readings (Sh'mini Atzeret)", RA2, RA1],
  ["Haftarah readings (Sh'mini Atzeret)", "Haftarah: Haftarat Sh'mini Atzeret-Diaspora: Most Ashkenazim", "Haftarah: Haftarat Sh'mini Atzeret-Diaspora: Sephardim and Chabad"]];
// the left list: Fast of Gedalia to Chayei Sarah 2028 (B'reisheet's header left out); the row at 5
const AROUND = ['Fast of Gedalia 24-Sep-2028', "V'zot Hab'rachah Mon,Thu+Shab from 25-Sep-2028", 'Yom Kippur 30-Sep-2028', 'Sukkot 5-Oct-2028 > 10-Oct-2028',
  'Hoshana Rabbah 11-Oct-2028', "Sh'mini Atzeret 12-Oct-2028", 'Simchat Torah 13-Oct-2028', "B'reisheet 14-Oct-2028", 'Rosh Chodesh Heshvan 20-Oct-2028/21-Oct-2028',
  'Noach 21-Oct-2028', "Lech L'cha 28-Oct-2028", 'Vayeira 4-Nov-2028', 'Chayei Sarah 11-Nov-2028'];
const AT = 5;

/** A line to sing instead: of the same row, or of another row or location. */
type Other = { text: string; iso?: string; label?: string; loc?: Locale };
type Case = { k: string; f: string; bytes: number; last: number; ends: number; sha: string; text: string; tabs: string[]; top: string[]; details: string[];
  /** neighbour lines that sing another string (red) */ neighbours: Other[] };
const SIX = ['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Maftir'];
const KEYS = ['KOHEN', 'LEVI', 'SHLISHI', 'REVII', 'CHAMISHI', 'MAFTIR'];
const NAMES = ['Kohen', 'Levi', 'Shlishi', 'Revii', 'Chamishi', 'Maftir'];
const RULE = '---------------------';
const det = (head: string, ranges: string[]) => [head, 'Torah', RULE, ...ranges.map((r, i) => `${NAMES[i]}: ${r}`)];
const tabs = (rs: string[]) => rs.map((r, i) => `${KEYS[i]}=${r}`);
const BOOK: Record<string, string> = { DEU: 'Deu', NUM: 'Num' };
const top = (rs: string[]) => rs.map((r) => { const [a, b] = r.slice(3).split('-'); return `${BOOK[r.slice(0, 3)]}. ${a}-${b}`; });
const RA1_R = ['DEU14:22-14:29', 'DEU15:1-15:18', 'DEU15:19-16:3', 'DEU16:4-16:8', 'DEU16:9-16:17', 'NUM29:35-30:1'];
const RA2_R = ['DEU14:22-15:23', 'DEU16:1-16:3', 'DEU16:4-16:8', 'DEU16:9-16:12', 'DEU16:13-16:17', 'NUM29:35-30:1'];
// the other Sh'mini Atzeret lines: Shabbat 3-Oct-2026 (seven aliyot over Deu 14:22-16:17), its Shabbat afternoon line, and In Israel
// (the Simchat Torah reading, V'zot Hab'rachah)
const OTHERS: Other[] = [{ text: 'Shabbat - Diaspora', iso: '2026-10-03' }, { text: "Shabbat afternoon - Diaspora (V'zot Hab'rachah)", iso: '2026-10-03' },
  { text: 'Israel (Simchat Torah)', loc: 'israel' }];
const CASES: Case[] = [
  { k: '2-shmini-atzeret-diaspora-ra1', f: 'b181-2-shmini-atzeret-diaspora-ra1-cm.txt', bytes: 141141, last: 3657, ends: 54,
    sha: '6c52a3a34757c87c47d47a445a038c34e8cc741e019c21b18db8b7beec285a78', text: RA1, tabs: tabs(RA1_R), top: top(RA1_R),
    details: det(`Sh'mini Atzeret: ${RA1}`, RA1_R), neighbours: [{ text: RA2 }, ...OTHERS] },
  { k: '3-shmini-atzeret-diaspora-ra2', f: 'b181-3-shmini-atzeret-diaspora-ra2-cm.txt', bytes: 141243, last: 3660, ends: 54,
    sha: '9211357f0759ff11ead4db4da6f79b22fb66cf08c612d141fa6fc1729e80b760', text: RA2, tabs: tabs(RA2_R), top: top(RA2_R),
    details: det(`Sh'mini Atzeret: ${RA2}`, RA2_R), neighbours: [{ text: RA1 }, ...OTHERS] },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case, cycle: Cycle = 0) => line(ISO, ROW, c.text, cycle);
const otherOf = (n: Other) => line(n.iso ?? ISO, n.label ?? ROW, n.text, 0, n.loc ?? 'diaspora');
const rangeOn = (day: string, o = PLUS1, loc: Locale = 'diaspora') => pickerRange(absFromIso(day), o, loc);
const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
const rowsIn = (day: string, o = PLUS1) => { const r = rangeOn(day, o); return pickerRows(r.from, r.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`); };
const groupsOf = (cycle: Cycle = 0) => rowOf(ISO, ROW, cycle).groups.map((g) => [g.title, ...g.items.map((i) => i.label.trim())]);
// the verses of Deu 14:22-16:17 and Num 29:35-30:1 in call order, by index (the verse-end count)
const VERSES = [...[22, 23, 24, 25, 26, 27, 28, 29].map((v) => `DEU14:${v}`), ...Array.from({ length: 23 }, (_, i) => `DEU15:${i + 1}`),
  ...Array.from({ length: 17 }, (_, i) => `DEU16:${i + 1}`), ...[35, 36, 37, 38, 39].map((v) => `NUM29:${v}`), 'NUM30:1'];

describe('b181: phase 2, the two Diaspora weekday lines of Sh\'mini Atzeret whole in Common Melody', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
      expect(verses(g).length).toBe(VERSES.length + 1);
    });
    it(`positive control: ${c.k} opens the tabs its Details and tab row show, from a row whose groups list the lines its picker shot shows`, () => {
      expect(groupsOf()).toEqual(SHOWN);
      const o = optOf(c);
      expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).toEqual(c.tabs);
      expect(tabParts(o).map((t) => t.label)).toEqual(SIX);
      expect(tabParts(o).map((t) => tabLabel(t.range))).toEqual(c.top);
      const { reading, it: item } = itemOf(ISO, ROW, c.text);
      expect(detailsText(reading, item).split('\n')).toEqual(c.details);
      expect(styleOf(o).name.trim()).toBe(CM);
      expect(typeLabel(styleType(o.type)), c.k).toBe('Torah');
      // What you hear (b181-*-style.png): one melody box
      expect(melodyRowTypes(o), c.k).toEqual({ melody: 'Torah', aux: null });
      expect(auxType(o), c.k).toBeNull();
    });
    it(`BYTE GATE: ${c.k}`, () => {
      const o = play(optOf(c)), g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
  }
  it('positive control: the two goldens are two different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('what differs: the same 54 verses, four sung otherwise (the aliyah ends opt 1 has and opt 2 has not: Deu 14:29, 15:18; and back: 15:23, 16:12), +3 marks, +102 B', () => {
    const a = verses(golden(caseOf('2-shmini-atzeret-diaspora-ra1').f)), b = verses(golden(caseOf('3-shmini-atzeret-diaspora-ra2').f));
    expect([a.length, b.length]).toEqual([55, 55]);
    expect(a[54]).toBe(b[54]);
    const diff = VERSES.filter((_, i) => a[i] !== b[i]);
    expect(diff).toEqual(['DEU14:29', 'DEU15:18', 'DEU15:23', 'DEU16:12']);
    // each differing verse closes an aliyah in exactly one of the two lines (the tab ends, Maftir aside)
    const ends = (rs: string[]) => rs.slice(0, 5).map((r) => r.replace(/^(DEU)\d+:\d+-(\d+:\d+)$/, '$1$2'));
    const e1 = ends(RA1_R), e2 = ends(RA2_R);
    expect(diff.filter((v) => e1.includes(v) !== e2.includes(v))).toEqual(diff);
    expect(e1.filter((v) => e2.includes(v))).toEqual(['DEU16:3', 'DEU16:8', 'DEU16:17']);
    expect(golden(caseOf('3-shmini-atzeret-diaspora-ra2').f).length - golden(caseOf('2-shmini-atzeret-diaspora-ra1').f).length).toBe(102);
  });
  it('the range and rows the picks were made in, on the capture day 2026-12-18 with "+ year" pressed once (pinned, not the clock)', () => {
    expect(lab(rangeOn(DAY))).toBe(RANGE);
    const rs = rowsIn(DAY), i = rs.indexOf(AROUND[AT]);
    expect(i).toBeGreaterThanOrEqual(AT);
    expect(rs.slice(i - AT, i - AT + AROUND.length)).toEqual(AROUND);
    // the day before steps to the same range ("+ year" steps from the row it selects): range-ref-plus1y.png, taken 2026-12-17,
    // is AE 0 against both items' headers taken 2026-12-18
    expect(lab(rangeOn('2026-12-17'))).toBe(RANGE);
    // red: the default range, "- year" and "+ year" twice show other ranges, and the 2028 row is not in the default range
    expect(lab(rangeOn(DAY, 0))).not.toBe(RANGE);
    expect(lab(rangeOn(DAY, -1))).not.toBe(RANGE);
    expect(lab(rangeOn(DAY, 2))).not.toBe(RANGE);
    expect(rowsIn(DAY, 0)).not.toContain(AROUND[AT]);
  });
  it('the cycle dropdown: both holiday lines on every cycle, opening the same tabs and singing the same string', () => {
    for (const c of CASES) {
      const g = golden(c.f);
      for (const cy of [1, 2, 3] as const) {
        expect(groupsOf(cy), `${c.k} cycle ${cy}`).toEqual(SHOWN);
        const o = optOf(c, cy);
        expect(tabParts(o).map((t) => `${t.key}=${t.raw}`), `${c.k} cycle ${cy}`).toEqual(c.tabs);
        expect(play(o) === g, `${c.k} cycle ${cy}`).toBe(true);
      }
    }
  });
  it('pinned equal: in Moroccan (Idelsohn) both lines sing the door golden b82-4 (RA opt 2 in Idelsohn, range +1 year) byte for byte: there the aliyah ends do not change the chant', () => {
    for (const c of CASES) {
      const o = optOf(c);
      expect(report(play(o, styleOf(o, IDELSOHN)), golden('b82-4-shmini-ra2.txt')), c.k).toBe('byte-identical');
    }
  });
  it('red: a golden against another melody, the other RA option, Shabbat 2026\'s two lines, or the In Israel line is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), g = golden(c.f);
      for (const other of [SPIRO, BINDER, IDELSOHN]) {
        const s = styleOf(o, other);
        expect(s.name.trim(), c.k).toBe(other);
        expect(play(o, s) === g, `${c.k} in ${other}`).toBe(false);
      }
      expect(c.neighbours.length, c.k).toBe(4);
      for (const n of c.neighbours) expect(play(otherOf(n)) === g, `${c.k} vs ${JSON.stringify(n)}`).toBe(false);
    }
    // the gate's own comparison goes red on a one-byte change, for every golden
    for (const c of CASES) {
      const call = play(optOf(c)), g = golden(c.f), at = Math.min(2000, call.length >> 1);
      const flipped = call.slice(0, at) + (call[at] === 'A' ? 'B' : 'A') + call.slice(at + 1);
      expect(report(call, g), c.k).toBe('byte-identical');
      expect(report(flipped, g), c.k).not.toBe('byte-identical');
    }
  });
}, 600000);
