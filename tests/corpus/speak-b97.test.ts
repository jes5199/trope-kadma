// THE b97 GATE (reference batch 97, 2026-12-11: tt-handoff/shots/b97/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b97-*). The greedy verify plan (docs/verify-plan.md): two whole readings, each in the melody its
// *-style.png shows. TT6 6.0.422 under Wine, Diaspora, the default range, a fresh launch per capture, defaults (Accent
// blank), every tab ticked (*-top.png), toolbar Play from the first tab's w1 to the end. Each reading is opened from the
// picker row and line its *-picker.png shows (rowOptions, Details = our tabs), one speak call.
//   1  Tol'dot 22-Nov-2025 "Shabbat" (Gen 25:19-28:9 in seven, Maftir 28:7-9), Moroccan (Idelsohn)   203,828 B  marks 0..5118
//   2  T'tzaveh 20-Feb-2027 "Shabbat" (Exo 27:20-30:10 in seven, Maftir 30:8-10), Moroccan (Idelsohn) 209,691 B  marks 0..5270
// Item 1 differed from the request's call (0..5117, 203,790 B) at one word, Gen 26:32 WA/Y.O71)M:RW.: the holam case of
// b96's R-LONG-SHEWA-CONJ (syllabify.ts W6l), which makes it byte for byte (pinned below). Item 2 was byte for byte.
// Results: docs/OBSERVED.md "reference batch 97".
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
import { DEFAULT_PREFS, resolveSelection } from '../../src/ui/store';
import { playSpan, readerChant } from '../../src/ui/readerPlay';
import { LONG_SHEWA_CONJ, syllabifyWord, type Syllable } from '../../src/core/syllables/syllabify';
import { tokenizeWord } from '../../src/core/notation/tokenize';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const IDELSOHN = 'Sephardic - Moroccan - (Idelsohn)', CM = 'Ashkenazic - Common Melody';
const CAPTURE_DAY = absFromIso('2026-12-11');

/** The row `label` on `iso`, Diaspora, All readings, Annual cycle: its line labels. */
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

type Case = { k: string; f: string; style: string; bytes: number; last: number; ends: number; sha: string; tabs: string[];
  iso: string; label: string; text: string; /** the lines the shot shows */ rowLines: string[];
  neighbour: string };
const CASES: Case[] = [
  { k: '1-toldot-shabbat', f: 'b97-1-toldot-shabbat.txt', style: IDELSOHN, bytes: 203828, last: 5118, ends: 109, sha: 'd9e555f8dbb6c941550c7c08221ccc3a97ea12587d37523decd3afbc28f24227',
    tabs: ['KOHEN=GEN25:19-26:5', 'LEVI=GEN26:6-26:12', 'SHLISHI=GEN26:13-26:22', 'REVII=GEN26:23-26:29', 'CHAMISHI=GEN26:30-27:27',
      'SHISHI=GEN27:28-28:4', 'SHVII=GEN28:5-28:9', 'MAFTIR=GEN28:7-28:9'], iso: '2025-11-22', label: "Tol'dot", text: 'Shabbat',
    rowLines: ['Shabbat', 'Shabbat afternoon (Vayeitzei)', 'Weekday', 'Haftarah'], neighbour: 'Weekday' },
  { k: '2-ttzaveh-shabbat', f: 'b97-2-ttzaveh-shabbat.txt', style: IDELSOHN, bytes: 209691, last: 5270, ends: 104, sha: '93f0dd23685e9c917696ce455a1eaf1b12b73b0ce407f25e58d0465e69c19e84',
    tabs: ['KOHEN=EXO27:20-28:12', 'LEVI=EXO28:13-28:30', 'SHLISHI=EXO28:31-28:43', 'REVII=EXO29:1-29:18', 'CHAMISHI=EXO29:19-29:37',
      'SHISHI=EXO29:38-29:46', 'SHVII=EXO30:1-30:10', 'MAFTIR=EXO30:8-30:10'], iso: '2027-02-20', label: "T'tzaveh", text: 'Shabbat',
    rowLines: ['Shabbat', 'Shabbat afternoon (Ki Tissa)', 'Weekday', 'Haftarah'], neighbour: 'Weekday' },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => line(c.iso, c.label, c.text);
const styleOf = (o: SedrotOption, name: string): Style => chosenStyle(styles, styleType(o.type), name)!;
/** The toolbar's Play with nothing selected on the first tab, every tab ticked: the whole call. */
const run = (c: Case, o: SedrotOption = optOf(c), style: Style = styleOf(o, c.style)) => {
  const r = readerChant(db, o, tabParts(o)[0].key, {}, playSpan({ kind: 'play' }, null, [], 0), style, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
const verseEnds = (s: string) => (s.match(/\.\]/g) ?? []).length;
const body = (m: string) => m.replace(/^\[:index mark \d+\]/, '');

describe('b97: two whole readings, each in its melody (the greedy verify plan)', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k} opens the tabs its Details show, from a row listing exactly the lines its picker shot shows`, () => {
      expect(lines(c.iso, c.label).items.map((i) => i.label)).toEqual(c.rowLines);
      const o = optOf(c);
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
  it('the range and rows each pick was made in, from the capture day (pinned, not the clock)', () => {
    const r0 = pickerRange(CAPTURE_DAY, 0);
    expect(`${rangeLabel(r0.from)}..${rangeLabel(r0.to)}`).toBe('21-Nov.-2025..31-Dec.-2027');
    const rs = pickerRows(r0.from, r0.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`);
    const around = (row: string) => { const i = rs.indexOf(row); expect(i, row).toBeGreaterThan(0); return rs.slice(i - 1, i + 2); };
    expect(around("Tol'dot 22-Nov-2025")).toEqual(['Rosh Chodesh Kislev 21-Nov-2025', "Tol'dot 22-Nov-2025", 'Vayeitzei 29-Nov-2025']);
    expect(around("T'tzaveh 20-Feb-2027")).toEqual(["T'rumah 13-Feb-2027", "T'tzaveh 20-Feb-2027", 'Ki Tissa 27-Feb-2027']);
  });
  it('red: a golden against a neighbour melody or a neighbour line is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), other = c.style === CM ? 'Ashkenazic - Chabad' : CM, s = styleOf(o, other);
      expect(s.name.trim(), c.k).toBe(other);
      expect(run(c, o, s) === golden(c.f), `${c.k} vs ${other}`).toBe(false);
      const n = line(c.iso, c.label, c.neighbour);
      expect(run(c, n, styleOf(n, c.style)) === golden(c.f), `${c.k} vs ${c.neighbour}`).toBe(false);
    }
    // the gate's own comparison goes red on a one-byte change
    const c1 = caseOf('2-ttzaveh-shabbat'), call = run(c1), g1 = golden(c1.f), flipped = call.slice(0, 3000) + (call[3000] === 'A' ? 'B' : 'A') + call.slice(3001);
    expect(report(call, g1)).toBe('byte-identical');
    expect(report(flipped, g1)).not.toBe('byte-identical');
  });
}, 600000);


// Item 1's rule: the golden marks it decides, ours = golden with it on; with it off, only that word moves.
const marksAt = (s: string, ks: number[]) => { const m = splitMarks(s).marks; return ks.map((k) => m[k]); };
const off = <T>(flag: { on: boolean }, f: () => T): T => { flag.on = false; try { return f(); } finally { flag.on = true; } };
const syl = (w: string, psalm = false) =>
  syllabifyWord(tokenizeWord(w), { lastWordOfVerse: false, ...(psalm ? { psalm: true } : {}) }).map((x: Syllable) => `${x.stressed ? "'" : ''}${x.vowel}`).join(' ');
describe('b97 item 1: Gen 26:32 WA/Y.O71)M:RW. (R-LONG-SHEWA-CONJ, the holam)', () => {
  const c = caseOf('1-toldot-shabbat');
  it('the golden: `V AH | YY \'O | M AX<61> | R U | L \'O` (marks 2217-2221), and ours is the same', () => {
    const g = marksAt(golden(c.f), [2217, 2218, 2219, 2220, 2221]);
    expect(g).toEqual(['[:index mark 2217][V <0,174>AH<326,174> ]', "[:index mark 2218][YY<0,174>'O <326,174>JH<10,> ]",
      '[:index mark 2219][M <0,174>AX<61,174> ]', '[:index mark 2220][R <0,174>U <326,174> ]', "[:index mark 2221][L <0,196>'O <326,196> ]"]);
    expect(marksAt(run(c), [2217, 2218, 2219, 2220, 2221])).toEqual(g);
  });
  it('the rule: a holam stressed by 74, 71 or 93 before a shewa and a plain letter is followed by a vocal shewa (outside Psalms)', () => {
    expect(syl('WA/Y.O71)M:RW.')).toBe("AH 'O AX U");
    expect(syl('WA/Y.O74)M:RW.')).toBe("AH 'O AX U"); // Gen 19:5, not captured
    expect(syl('W:/YO71$:B"Y')).toBe("AX 'O AX EY"); // Jer 46:8
    expect(syl('W:/YO74$:B"Y', true)).toBe("AX 'O AX EY"); // Psalms 98:7: W6c, golden, unchanged
    expect(syl('WA/Y.O75)M:R74W.')).toBe("AH O AX 'U"); // the common vayomru (meteg, stress on -ru): vocal already, by W7
    expect(syl('WA/Y.O92)M:RW.')).toBe("AH 'O U"); // a disjunctive: W6, silent
    expect(syl('YO74$:B.IY')).toBe("'O IY"); // before a dagesh letter: not a plain letter
  });
  it('red: with the rule off, our call is the old one (0..5117, 203,790 B), first differing at mark 2218, and only that word moves', () => {
    expect(off(LONG_SHEWA_CONJ, () => syl('WA/Y.O71)M:RW.'))).toBe("AH 'O U");
    const old = off(LONG_SHEWA_CONJ, () => run(c)), g = golden(c.f), om = splitMarks(old).marks, gm = splitMarks(g).marks;
    expect([om.length - 1, old.length]).toEqual([5117, 203790]);
    expect(firstDiff(old, g)?.report.split('\n')[0]).toBe('first differing mark: 2218 (ours 5118 marks, golden 5119)');
    expect(om.slice(0, 2218)).toEqual(gm.slice(0, 2218));
    expect(om.slice(2219).map(body)).toEqual(gm.slice(2220).map(body));
  });
}, 600000);
