// THE b112 + b111b GATE (reference batches 112 and 111b, 2026-12-12: tt-handoff/shots/b112/README.txt and
// tt-handoff/shots/b111b/README.txt, SHA256SUMS verified; copies in tests/fixtures/golden/b112-* and b111b-*).
// b112, the greedy verify plan (docs/verify-plan.md): one whole reading in the melody its *-style.png shows. TT6 6.0.422
// under Wine, Diaspora, the default range (22-Nov-2025..1-Jan-2028), a fresh launch, defaults (Accent blank), every tab
// ticked (*-top.png), toolbar Play from Rishon w1 to the end, one speak call. Opened from the picker row and line its
// *-picker.png shows (rowOptions, Details = our tabs).
//   1  Nasso 30-May-2026 "Shabbat" (Num 4:21-7:89 in seven, Maftir 7:87-89), Moroccan (Idelsohn)   322,342 B  marks 0..8060
// b111b, follow-up to b109 1 (R-EXTRA-A11, docs/EXCEPTIONS.md E38, tt-qkpq): a custom reading (as b106b), type Torah,
// NUM11:26-11:26 in the Rishon slot (b111b-1-dialog.png), Open, "Sephardic - Moroccan - Casablanca" (b111b-1-style.png),
// toolbar Play, one speak call.
//   1  Custom NUM11:26-11:26 (HF/)O92H:EL/FH, ETNACHTA `^d ^c e-4 7-20 EXTRA`)                  4,363 B  marks 0..116
// Casablanca sings the chataf HE `E1<245,196>` then the EXTRA `E1<61,116>` (marks 98-102): R-EXTRA-A11 holds in
// Casablanca as in Idelsohn. E38 confirmed for Casablanca. Results: docs/OBSERVED.md "reference batch 112".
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
import { READ_CHAPTER, chapterLimit, chapterList, customCatalog, openedName, readChapters, verseList } from '../../src/core/custom/custom';
import { EXTRA_A11 } from '../../src/core/melody/allocate';
import { DEFAULT_PREFS, resolveSelection } from '../../src/ui/store';
import { playSpan, readerChant } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const IDELSOHN = 'Sephardic - Moroccan - (Idelsohn)', CASA = 'Sephardic - Moroccan - Casablanca', CM = 'Ashkenazic - Common Melody';

/** The row `label` on `iso`, Diaspora, All readings, Annual: its line labels. */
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
/** The classic Custom readings form's Open, unnamed, type Torah, only Rishon set (b111b-1-dialog.png). */
const custom = (range: string): SedrotOption =>
  customCatalog([openedName({ name: '', type: 'torah', slots: { KOHEN: range } })], db)[0].options[0];

type Case = { k: string; f: string; style: string; bytes: number; last: number; ends: number; sha: string; tabs: string[];
  open: () => SedrotOption; neighbour: () => SedrotOption; other: string };
const NASSO = { iso: '2026-05-30', label: 'Nasso' };
const CASES: Case[] = [
  { k: 'b112-1-nasso-shabbat', f: 'b112-1-nasso-shabbat.txt', style: IDELSOHN, bytes: 322342, last: 8060, ends: 179,
    sha: '45331fdfd4887bb876af0ae080562c10626355cab274c9317f2b83266e2bcd71',
    tabs: ['KOHEN=NUM4:21-4:37', 'LEVI=NUM4:38-4:49', 'SHLISHI=NUM5:1-5:10', 'REVII=NUM5:11-6:27', 'CHAMISHI=NUM7:1-7:41',
      'SHISHI=NUM7:42-7:71', 'SHVII=NUM7:72-7:89', 'MAFTIR=NUM7:87-7:89'],
    open: () => line(NASSO.iso, NASSO.label, 'Shabbat'), neighbour: () => line(NASSO.iso, NASSO.label, 'Weekday (Num 4:21-4:37)'), other: CM },
  { k: 'b111b-1-custom-num11', f: 'b111b-1-custom-num11.txt', style: CASA, bytes: 4363, last: 116, ends: 1,
    sha: 'dbb7d2221c076e24afa0fdf76a8cb7e11d6b4ae2eff671095beb11549719b29a', tabs: ['KOHEN=NUM11:26-11:26'],
    open: () => custom('NUM11:26-11:26'), neighbour: () => custom('NUM11:27-11:27'), other: IDELSOHN },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const styleOf = (o: SedrotOption, name: string): Style => chosenStyle(styles, styleType(o.type), name)!;
/** The toolbar's Play with nothing selected on the first tab, every tab ticked: the whole call. */
const run = (c: Case, o: SedrotOption = c.open(), style: Style = styleOf(o, c.style)) => {
  const r = readerChant(db, o, tabParts(o)[0].key, {}, playSpan({ kind: 'play' }, null, [], 0), style, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
const off = <T>(flag: { on: boolean }, f: () => T): T => { flag.on = false; try { return f(); } finally { flag.on = true; } };
const bare = (ms: string[]) => ms.map((x) => x.replace(/^\[:index mark \d+\]/, ''));

describe('b112 + b111b: Nasso Shabbat in Idelsohn, Num 11:26 custom in Casablanca (R-EXTRA-A11, E38)', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect((g.match(/\.\]/g) ?? []).length).toBe(c.ends);
    });
    it(`positive control: ${c.k} opens the tabs its Details/dialog show, in ${c.style}`, () => {
      const o = c.open();
      expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).toEqual(c.tabs);
      expect(styleOf(o, c.style).name.trim()).toBe(c.style.trim());
    });
    it(`BYTE GATE: ${c.k}`, () => {
      const o = run(c), g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
  }
  it('b112 1: the Nasso row lists exactly the lines its picker shot shows', () => {
    expect(lines(NASSO.iso, NASSO.label).items.map((i) => i.label)).toEqual(
      ['Shabbat', "Shabbat afternoon (B'ha'alotcha)", 'Weekday (Num 4:21-4:33)', 'Weekday (Num 4:21-4:37)', 'Haftarah']);
  });
  it('b112 1: the range and rows the pick was made in, from its capture day (pinned, not the clock)', () => {
    const r0 = pickerRange(absFromIso('2026-12-12'), 0);
    expect(`${rangeLabel(r0.from)}..${rangeLabel(r0.to)}`).toBe('22-Nov.-2025..1-Jan.-2028');
    const rs = pickerRows(r0.from, r0.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`);
    const i = rs.indexOf('Nasso 30-May-2026');
    expect(i).toBeGreaterThan(0);
    expect(rs.slice(i - 1, i + 2)).toEqual(['Shavuot 22-May-2026/23-May-2026', 'Nasso 30-May-2026', "B'ha'alotcha 6-Jun-2026"]);
  });
  it('b111b 1: Casablanca sings HF/)O92H:EL/FH\'s chataf HE with the EXTRA note after it (R-EXTRA-A11), golden and ours', () => {
    const c = caseOf('b111b-1-custom-num11'), g = golden(c.f);
    const want = ["[AL<0,196>'O <652,196> ]", '[H <0,196>E1<245,196>-] ', '[E1<61,116> ]', '[L <0,196>AH<652,196>-] ', '[AH<122,116> ]'];
    expect(bare(splitMarks(g).marks.slice(98, 103))).toEqual(want);
    expect(bare(splitMarks(run(c)).marks.slice(98, 103))).toEqual(want);
  });
  it('red: R-EXTRA-A11 off breaks b111b 1 at the chataf HE, one mark and 31 characters short; b112 1 is out of its reach', () => {
    const c = caseOf('b111b-1-custom-num11'), g = golden(c.f), o = off(EXTRA_A11, () => run(c));
    expect(report(o, g)).toMatch(/^first differing mark: 99 \(ours 116 marks, golden 117\)/);
    expect(g.length - o.length).toBe(31); // b109-1 lost 32: there the added mark number had four digits
    expect(bare(splitMarks(o).marks.slice(99, 101))).toEqual(['[H <0,196>E1<245,196> ]', '[L <0,196>AH<652,196>-] ']);
    expect(EXTRA_A11).toEqual({ on: true });
    // the rule reaches no word of Nasso (E38's reach: one word, in B'ha'alotcha): off, b112 1 stays byte for byte
    const c1 = caseOf('b112-1-nasso-shabbat');
    expect(off(EXTRA_A11, () => run(c1))).toBe(golden(c1.f));
  });
  // The reference (with b111b): the custom dialog's Haftarah type offers per book only the chapters with haftarah text, and
  // each chapter's verse list is the whole chapter. Ours, for the two books it named, is the same list.
  it('the custom Haftarah chapter lists of 2 Kings and Isaiah are the original\'s; each verse list is the whole chapter', () => {
    const pad = (cs: number[]) => cs.map((c) => String(c).padStart(2, '0')).join(' ');
    expect(pad(chapterList(db, '2KI'))).toBe('04 05 07 11 12 23');
    expect(pad(chapterList(db, 'ISA'))).toBe('01 06 07 09 10 11 12 27 28 29 40 41 42 43 44 49 50 51 52 54 55 56 57 58 60 61 62 63 66');
    // whole chapters: 2Ki 4 has all 44 verses though its haftarah reads 4:1-37 only. (Isa 66 lists 01-24, as the original
    // does: its placeholder row 66:25 "PPP" is no verse, R-PPP-ROW; pinned in speak-b111-yk.)
    const v = verseList(db, '2KI', 4);
    expect([v.length, v.every((x, i) => x === i + 1)]).toEqual([44, true]);
    // red: a Torah book is not limited (Genesis has all 50)
    expect(chapterList(db, 'GEN').length).toBe(50);
  });
  // Reference b118a: Jeremiah lists 01 02 03 04 07 08 09 16 17 31 32 33 34 46, not 48. R-CUSTOM-READ-CHAPTER (tt-l1x3): a chapter
  // no sedrot.xml reading reads is not offered. Jeremiah 48's only rows are a stray fragment (idx 6359, Jer 48:8 = the last
  // two words of Eze 45:23) and the book block's empty end row; Ezekiel 47 and Judges 15 have the same shape (the rule's
  // whole reach: every other list is the same with it off).
  it('R-CUSTOM-READ-CHAPTER: the Haftarah lists of Jeremiah (b118a), Ezekiel, Judges (tt-l1x3), 2 Kings and Isaiah are the original\'s; red with it off', () => {
    const pad = (cs: number[]) => cs.map((c) => String(c).padStart(2, '0')).join(' ');
    const read = readChapters(sedrot);
    const list = (code: string) => pad(chapterList(db, code, chapterLimit('haftarah', read)));
    const JER = '01 02 03 04 07 08 09 16 17 31 32 33 34 46';
    // EZE and JUD: reference tt-l1x3 (tt-handoff/shots/tt-l1x3-chlists, SHA256SUMS checked; End on Ezekiel shows 46 last)
    const EZE = '01 03 20 22 28 29 36 37 38 39 43 44 45 46', JUD = '04 05 11 13';
    const want = { JER, EZE, JUD, '2KI': '04 05 07 11 12 23', ISA: '01 06 07 09 10 11 12 27 28 29 40 41 42 43 44 49 50 51 52 54 55 56 57 58 60 61 62 63 66' };
    for (const [code, w] of Object.entries(want)) expect(list(code), code).toBe(w);
    // the reach is exactly JER 48, EZE 47, JUD 15: every other book of every type lists what it listed before
    const changed: string[] = [];
    for (const code of Object.keys(read)) {
      const before = chapterList(db, code), after = chapterList(db, code, chapterLimit('torah', read));
      for (const c of before) if (!after.includes(c)) changed.push(`${code}${c}`);
      expect(after.every((c) => before.includes(c)), code).toBe(true);
    }
    expect(changed.sort()).toEqual(['EZE47', 'JER48', 'JUD15']);
    // red: with the rule off, Jeremiah lists 48 (and Ezekiel 47, Judges 15)
    expect(off(READ_CHAPTER, () => [list('JER'), list('EZE'), list('JUD')])).toEqual([`${JER} 48`, `${EZE} 47`, `${JUD} 15`]);
    // High Holidays Torah keeps its observed table either way
    expect(chapterList(db, 'GEN', chapterLimit('hh-torah', read)).length).toBe(8);
  });
  it('red: each golden against a neighbour melody, a neighbour line or verse, and a one-byte change is not byte-identical', () => {
    for (const c of CASES) {
      const o = c.open(), s = styleOf(o, c.other);
      expect(s.name.trim(), c.k).toBe(c.other.trim());
      expect(run(c, o, s) === golden(c.f), `${c.k} vs ${c.other}`).toBe(false);
      const n = c.neighbour();
      expect(run(c, n, styleOf(n, c.style)) === golden(c.f), `${c.k} vs its neighbour`).toBe(false);
    }
    const c1 = caseOf('b111b-1-custom-num11'), call = run(c1), g1 = golden(c1.f), flipped = call.slice(0, 1000) + (call[1000] === 'A' ? 'B' : 'A') + call.slice(1001);
    expect(report(call, g1)).toBe('byte-identical');
    expect(report(flipped, g1)).not.toBe('byte-identical');
  });
}, 600000);
