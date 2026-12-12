// THE b99 GATE (reference batch 99, 2026-12-11: tt-handoff/shots/b99/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b99-*). The greedy verify plan (docs/verify-plan.md): four whole readings, each in the melody its
// *-style.png shows. TT6 6.0.422 under Wine, Diaspora, the default range, a fresh launch per capture, defaults (Accent
// blank), every tab ticked (*-top.png), toolbar Play from the first tab's w1 to the end. Each reading is opened from the
// picker row and line its *-picker.png shows (rowOptions, Details = our tabs), one speak call.
//   1  D'varim 18-Jul-2026 "Haftarah - Standard melody" (Isa 1:1-27), Common Melody                       48,041 B  marks 0..1242
//   2  Shoftim 15-Aug-2026 "Shabbat" (Deu 16:18-21:9 in seven, Maftir 21:7-9), Moroccan (Idelsohn)          216,356 B  marks 0..5455
//   3  Sh'mot 10-Jan-2026 "Haftarah: Ashkenazim" (Isa 27:6-28:13, 29:22-23), Common Melody                  48,725 B  marks 0..1262
//   4  Sukkot 26-Sep-2026 > 1-Oct-2026 "Haftarah: Sukkot Shabbat Chol Hamoed" (Eze 38:18-39:16), Common Melody 50,418 B  marks 0..1308
// Items 1 and 4 byte for byte at the first run. Items 2 and 3 differed from our call (b96's rules did not reach them):
// item 2 at one word, Deu 18:10 B.:N/O75W-W./BIT./O73W (R-MATER-VAV-BEFORE-VAV), item 3 at one word, Isa 27:8
// B.:/SA)S.:)F73H (R-SHEWA-DAGESH-ALEF). Results: docs/OBSERVED.md "reference batch 99".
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
import { SHEWA_DAGESH_ALEF, syllabifyWord, type Syllable } from '../../src/core/syllables/syllabify';
import { VAV_BEFORE_VAV } from '../../src/core/speak/generate';
import { tokenizeWord } from '../../src/core/notation/tokenize';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const IDELSOHN = 'Sephardic - Moroccan - (Idelsohn)', CM = 'Ashkenazic - Common Melody', CHABAD = 'Ashkenazic - Chabad';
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
  iso: string; label: string; text: string; /** the lines the shot shows */ rowLines: string[]; neighbour: string; other: string };
const CASES: Case[] = [
  { k: '1-dvarim-haf', f: 'b99-1-dvarim-haf.txt', style: CM, bytes: 48041, last: 1242, ends: 27,
    sha: 'f2ff55fe58887194a581d3e12515083991247e723327eda0223a8b5e2304466a', tabs: ['R1=ISA1:1-1:27'], iso: '2026-07-18', label: "D'varim",
    text: 'Haftarah - Standard melody',
    rowLines: ['Shabbat', 'Shabbat - Sheni at v1:11', "Shabbat afternoon (Va'etchanan)", 'Weekday', 'Haftarah - Eichah Melody', 'Haftarah - Standard melody'],
    // not 'Haftarah - Eichah Melody': the same Isa 1:1-27, so in the same melody it is the same string
    neighbour: 'Weekday', other: CHABAD },
  { k: '2-shoftim-shabbat', f: 'b99-2-shoftim-shabbat.txt', style: IDELSOHN, bytes: 216356, last: 5455, ends: 100,
    sha: '28ba35e149cb854fb02d9f203ae347186e8e2a9d9b43853438541c776a62d28e',
    tabs: ['KOHEN=DEU16:18-17:13', 'LEVI=DEU17:14-17:20', 'SHLISHI=DEU18:1-18:5', 'REVII=DEU18:6-18:13', 'CHAMISHI=DEU18:14-19:13',
      'SHISHI=DEU19:14-20:9', 'SHVII=DEU20:10-21:9', 'MAFTIR=DEU21:7-21:9'], iso: '2026-08-15', label: 'Shoftim', text: 'Shabbat',
    rowLines: ['Shabbat', 'Shabbat afternoon (Ki Teitzei)', 'Weekday', 'Haftarah'], neighbour: 'Weekday', other: CM },
  { k: '3-shmot-haf-ashk', f: 'b99-3-shmot-haf-ashk.txt', style: CM, bytes: 48725, last: 1262, ends: 23,
    sha: '77cf0b0ff3bdb99f1c6ab63fe30761c119eca3e7dc77046cf45325cf3a6e5f3e', tabs: ['R1=ISA27:6-28:13', 'R2=ISA29:22-29:23'], iso: '2026-01-10',
    label: "Sh'mot", text: 'Haftarah: Ashkenazim',
    rowLines: ['Shabbat', "Shabbat afternoon (Va'eira)", 'Weekday', 'Haftarah: Ashkenazim', 'Haftarah: Sephardim'],
    neighbour: 'Haftarah: Sephardim', other: CHABAD },
  { k: '4-sukkot-shcm-haf', f: 'b99-4-sukkot-shcm-haf.txt', style: CM, bytes: 50418, last: 1308, ends: 22,
    sha: '75ec00993eb52b0a45aa8b92f6537ac8ed6916ba7de615c5588427c6da201843', tabs: ['R1=EZE38:18-39:16'], iso: '2026-09-26', label: 'Sukkot',
    text: 'Haftarah: Sukkot Shabbat Chol Hamoed',
    rowLines: ['Diaspora - Shabbat Day 1', 'Diaspora - Day 2', 'Diaspora - Day 2 - Some Sephardim', 'Diaspora - Intermed. Day 1 - weekday',
      'Diaspora - Intermed. Day 2 - weekday', 'Diaspora - Intermed. Day 3 - weekday', 'Diaspora - Intermed. Day 4 - weekday',
      "Shabbat afternoon (V'zot Hab'rachah)", 'Haftarah: Sukkot Day 1', 'Haftarah: Sukkot Day 2', 'Haftarah: Sukkot Shabbat Chol Hamoed'],
    neighbour: 'Haftarah: Sukkot Day 2', other: CHABAD },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case, text = c.text) => line(c.iso, c.label, text);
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

describe('b99: four whole readings, each in its melody (the greedy verify plan)', () => {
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
  it('positive control: the four goldens are four different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('the range and rows each pick was made in, from the capture day (pinned, not the clock)', () => {
    const r0 = pickerRange(CAPTURE_DAY, 0);
    expect(`${rangeLabel(r0.from)}..${rangeLabel(r0.to)}`).toBe('21-Nov.-2025..31-Dec.-2027');
    const rs = pickerRows(r0.from, r0.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`);
    const around = (row: string) => { const i = rs.indexOf(row); expect(i, row).toBeGreaterThan(0); return rs.slice(i - 1, i + 2); };
    expect(around("D'varim 18-Jul-2026")).toEqual(['Rosh Chodesh Av 15-Jul-2026', "D'varim 18-Jul-2026", "Tisha B'Av 23-Jul-2026"]);
    expect(around('Shoftim 15-Aug-2026')).toEqual(['Rosh Chodesh Elul 13-Aug-2026/14-Aug-2026', 'Shoftim 15-Aug-2026', 'Ki Teitzei 22-Aug-2026']);
    expect(around("Sh'mot 10-Jan-2026")).toEqual(['Vaychi 3-Jan-2026', "Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026"]);
    expect(around('Sukkot 26-Sep-2026 > 1-Oct-2026')).toEqual(["V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026", 'Sukkot 26-Sep-2026 > 1-Oct-2026', 'Hoshana Rabbah 2-Oct-2026']);
  });
  it('red: a golden against a neighbour melody or a neighbour line is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), s = styleOf(o, c.other);
      expect(s.name.trim(), c.k).toBe(c.other);
      expect(run(c, o, s) === golden(c.f), `${c.k} vs ${c.other}`).toBe(false);
      const n = optOf(c, c.neighbour);
      expect(run(c, n, styleOf(n, c.style)) === golden(c.f), `${c.k} vs ${c.neighbour}`).toBe(false);
    }
    // the gate's own comparison goes red on a one-byte change
    const c1 = caseOf('1-dvarim-haf'), call = run(c1), g1 = golden(c1.f), flipped = call.slice(0, 3000) + (call[3000] === 'A' ? 'B' : 'A') + call.slice(3001);
    expect(report(call, g1)).toBe('byte-identical');
    expect(report(flipped, g1)).not.toBe('byte-identical');
  });
}, 600000);

// Items 2 and 3: the golden marks each rule decides, ours = golden with it on; with it off, only that word moves.
const marksAt = (s: string, ks: number[]) => { const m = splitMarks(s).marks; return ks.map((k) => m[k]); };
const off = <T>(flag: { on: boolean }, f: () => T): T => { flag.on = false; try { return f(); } finally { flag.on = true; } };
const syl = (w: string) =>
  syllabifyWord(tokenizeWord(w), { lastWordOfVerse: false }).map((x: Syllable) => `${x.stressed ? "'" : ''}${x.vowel}`).join(' ');
describe('b99 items 2 and 3: the rules that made them byte for byte', () => {
  it('R-MATER-VAV-BEFORE-VAV: Deu 18:10 B.:N/O75W-W./BIT./O73W sings its holam male\'s vav before the conjunction, `N O V | U | V IY`', () => {
    const c = caseOf('2-shoftim-shabbat'), g = marksAt(golden(c.f), [1909, 1910, 1911, 1912]);
    expect(g).toEqual(['[:index mark 1909][B <0,233>AX<82,233> ]', '[:index mark 1910][N <0,233>O <245,233>V <0,233> ]',
      '[:index mark 1911][U <245,233> ]', '[:index mark 1912][V <0,233>IY<245,233> ]']);
    expect(marksAt(run(c), [1909, 1910, 1911, 1912])).toEqual(g);
  });
  it('R-SHEWA-DAGESH-ALEF: Isa 27:8 B.:/SA)S.:)F73H reads the shewa under the doubled samekh vocal, `S AH JH | SS AX<82> | JH \'AH`', () => {
    const c = caseOf('3-shmot-haf-ashk'), g = marksAt(golden(c.f), [66, 67, 68, 69]);
    expect(g).toEqual(['[:index mark 66][B <0,196>AX<82,196> ]', '[:index mark 67][S <0,196>AH<326,196>JH<10,> ]',
      '[:index mark 68][SS<0,196>AX<82,196> ]', "[:index mark 69][JH<10,>'AH<489,220> ]"]);
    expect(marksAt(run(c), [66, 67, 68, 69])).toEqual(g);
    expect(syl('B.:/SA)S.:)F73H')).toBe("AX AH AX 'AH");
    expect(off(SHEWA_DAGESH_ALEF, () => syl('B.:/SA)S.:)F73H'))).toBe("AX AH 'AH");
    expect(syl('YI$:)FL')).toBe(off(SHEWA_DAGESH_ALEF, () => syl('YI$:)FL'))); // no alef between: W5 or W7 decides, unchanged
  });
  it('red: each rule off gives our old call, first differing at its own word, and only that word moves', () => {
    const c2 = caseOf('2-shoftim-shabbat'), c3 = caseOf('3-shmot-haf-ashk');
    const o2 = off(VAV_BEFORE_VAV, () => run(c2)), g2 = golden(c2.f), m2 = splitMarks(o2).marks, gm2 = splitMarks(g2).marks;
    expect([m2.length - 1, o2.length]).toEqual([5455, 216347]);
    expect(firstDiff(o2, g2)?.report.split('\n')[0]).toBe('first differing mark: 1910 (ours 5456 marks, golden 5456)');
    m2.forEach((m, k) => { if (k !== 1910) expect(m, `mark ${k}`).toBe(gm2[k]); });
    const o3 = off(SHEWA_DAGESH_ALEF, () => run(c3)), g3 = golden(c3.f), m3 = splitMarks(o3).marks, gm3 = splitMarks(g3).marks;
    expect([m3.length - 1, o3.length]).toEqual([1261, 48688]);
    expect(firstDiff(o3, g3)?.report.split('\n')[0]).toBe('first differing mark: 66 (ours 1262 marks, golden 1263)');
    expect(m3.slice(0, 66)).toEqual(gm3.slice(0, 66));
    expect(m3.slice(69).map(body)).toEqual(gm3.slice(70).map(body));
    // each rule reaches only its own item: off, the other items stay byte for byte
    expect(off(VAV_BEFORE_VAV, () => [run(c3), run(caseOf('1-dvarim-haf'))])).toEqual([g3, golden('b99-1-dvarim-haf.txt')]);
    expect(off(SHEWA_DAGESH_ALEF, () => [run(c2), run(caseOf('4-sukkot-shcm-haf'))])).toEqual([g2, golden('b99-4-sukkot-shcm-haf.txt')]);
  });
}, 600000);
