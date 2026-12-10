// THE b65 GATE (reference batch 65, 2026-12-09: the test matrix's partial speech cells; tt-handoff/shots/b65/README.txt,
// SHA256SUMS verified; copies in tests/fixtures/golden/b65-*). TT6 6.0.422 under Wine, Diaspora, a fresh launch per
// capture, Common Melody unless named. Through the app's play path (readerChant, DEFAULT_PREFS) and, for the tutor
// pages, the exercise Play (exerciseChant):
//   1  Ki Tissa 7-Mar-2026 "Shabbat Parah" (the picker's line, Maftir Num 19), toolbar Play from Kohen    0–9565
//   2a custom chapter Eze 39 (Haftarah type), Play to end of Verse from 39:11 w1                           580–688
//   2b Korach 10-Jul-2027, "Haftarah" (1Sa 11:14-12:22), from 1Sa 12:3 w1                                 267–374
//   2c Megillat Esther, Ashkenazic - Chabad, Ch. 9 tab, from 9:27 w1                                         11239–11323
//   3  Esther Spiro, Ch. 10 tab, Play to end of Aliyah from 10:1 w1 (3x: the same in Jacobson)               12249–12423 (11714–11889)
//   4  Esther, "Ashkenazic - Esther Binder - JTS with Jacobson extras", every tab, Play from 1:1 w1          0–12258
//   4b Es18A (Esther Tutorial, Blessing before Megillah reading) in that melody, Exercise Play                0–170
//   5  Tehillim Tutorial "Melody of Oleh v'Yored", Sephardic - Syrian: base (= b40-4c), PROBE A (the OLEH name's
//      W: → Y:), PROBE B (its EH → AH), tropenames3.xml edited in the reference's data and restored                0–94
//   7  Tehillim by Chapter 98, 103, 144, 28, 34 (Syrian), Play to end of Verse from v1 w1
//   8  custom chapter Eze 36, from 36:4 w1                                                                   212–330
//   9  Yom Kippur 21-Sep-2026 "Minchah (Jonah)", from Jon 1:14 w1                                             835–921
// Rules (each seen red before it, each documented where its code is; docs/OBSERVED.md "reference batch 65"):
//   R-SILLUQ-METEG-AFTER (stress.ts, units.ts) and R-MUNACH-SECONDARY (stress.ts S4q): Ki Tissa's one-mark gap (tt-2vf2);
//   R-PASEQ-TK (allocate.ts): 2a-2c and 4; R-MELODY-KIND-DP (allocate.ts dpMain): 3, 3x and Es18A (b19-1b); R-NAME-MAQAF-H
//   (generate.ts): 5; R-PSALM-EMPTY-SYL (units.ts joinEmptyStich, playFrom.ts): 7; R-QAMATS-ANA (syllabify.ts Q3a): 9.
//   R-NAME-PREPOS-FIRST (syllabify.ts nameOfHashem N5, tt-58ly): 8. 7's 144:1 and 28:1 (the empty note before a TZINNORIT)
// exact since reference b65b (R-LENT-UNIT, allocate.ts K2; speak-b65b.test.ts), and 8's numbering (R-QAMATS-SHEWA-CONJ, Eze 36:2).
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { playbackOpts } from '../../src/core/speak/speed';
import { customCatalog, openedName } from '../../src/core/custom/custom';
import { absFromIso } from '../../src/core/calendar/hebrew';
import { openTarget, pickerRange, pickerRows, rowOptions } from '../../src/core/calendar/picker';
import { parseTraining, isWrapped, lessonVerse, type Lesson } from '../../src/core/tutor/training';
import { parseExercises } from '../../src/core/tutor/exercises';
import { loadHebNames } from '../../src/core/tutor/hebNames';
import { decodeText } from '../../src/core/tutor/decode';
import { tokenizeWord } from '../../src/core/notation/tokenize';
import { analyzeWord, syllabifyWord } from '../../src/core/syllables/syllabify';
import { DEFAULT_PREFS, resolveSelection, tabRows } from '../../src/ui/store';
import { hearSpeakOpts } from '../../src/ui/hear';
import { playSpan, readerChant, tabWords } from '../../src/ui/readerPlay';
import { exerciseChant, prepareLine } from '../../src/ui/tutor/exerciseChant';
import { dataDir, evidenceDir, readData } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const RAW = readData('readings.jsonl');
const db = parseReadings(RAW);
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const CM = 'Ashkenazic - Common Melody', CHABAD = 'Ashkenazic - Chabad', SPIRO = 'Ashkenazic - Spiro', JACOBSON = 'Ashkenazic - Jacobson';
const JTS = 'Ashkenazic - Esther Binder - JTS with Jacobson extras', BINDER = 'Ashkenazic - Binder: No detours ', SYRIAN = 'Sephardic - Syrian';
const opt = (reading: string, name: string): SedrotOption => sedrot.find((r) => r.name === reading)!.options.find((o) => o.name === name)!;
const EST = opt('Megillot', 'Megillat Esther');
/** A custom reading of type Haftarah whose Reading 1 is the whole chapter (the classic form's Open, unsaved). */
const chapter = (range: string): SedrotOption => customCatalog([openedName({ name: '', type: 'haftarah', slots: { R1: range } })], db)[0].options[0];
/** Ki Tissa 7-Mar-2026, the picker's "Shabbat Parah" line, opened (its date-specific Maftir, Num 19). */
const kiTissaParah = (): SedrotOption => {
  const { from, to } = pickerRange(absFromIso('2026-03-01'), 0);
  const r = pickerRows(from, to, 'diaspora', 'all').find((x) => x.label === 'Ki Tissa' && x.dates === '7-Mar-2026')!;
  const ro = rowOptions(r, sedrot.find((x) => x.name === r.reading)!, 'diaspora');
  const item = ro.groups[ro.preselected[0]].items[ro.preselected[1]];
  if (item.label !== 'Shabbat Parah') throw new Error(`preselected ${item.label}`);
  const res = resolveSelection(sedrot, openTarget(ro.reading, item)!);
  if (!res.ok) throw new Error(res.message);
  return res.option;
};
const styleOf = (o: SedrotOption, name?: string): Style => chosenStyle(styles, styleType(o.type), name)!;

type Mode = 'verse' | 'aliyah' | 'play';
type Case = { k: string; f: string; o: () => SedrotOption; tab: string; ch: number; v: number; mode: Mode; style?: string;
  bytes: number; first: number; last: number; ends?: number; sha: string };
const CASES: Case[] = [
  { k: '1-kitissa', f: 'b65-1-kitissa.txt', o: kiTissaParah, tab: 'KOHEN', ch: 30, v: 11, mode: 'play', bytes: 372583, first: 0, last: 9565, ends: 161,
    sha: '9b6bd3b4f58fc6452f941ada31bbcb9d164a6a8221643f41447a3ab04fbbbc5e' },
  { k: '2a-eze39_11', f: 'b65-2a-eze39_11.txt', o: () => chapter('EZE39:1-39:29'), tab: 'R1', ch: 39, v: 11, mode: 'verse', style: CM, bytes: 4325,
    first: 580, last: 688, sha: 'afdf91746f67d4c3604aa5306d53fa04e9e58df4768dca372678cd35432627be' },
  { k: '2b-1sa12_3', f: 'b65-2b-1sa12_3.txt', o: () => opt('Korach', 'Haftarah'), tab: 'R1', ch: 12, v: 3, mode: 'verse', bytes: 4219, first: 267, last: 374,
    sha: 'e851766d2ce774b31e12deed8f54956a2dd36b9c9e37b69758677d607416f57d' },
  { k: '2c-est9_27', f: 'b65-2c-est9_27.txt', o: () => EST, tab: 'R1.9', ch: 9, v: 27, mode: 'verse', style: CHABAD, bytes: 3635, first: 11239, last: 11323,
    sha: '3422eb138cdf2d4a5b21584c035c41d5941e734dfdbc7b7d68842063e87d8d5a' },
  { k: '3-est10-spiro', f: 'b65-3-est10-spiro.txt', o: () => EST, tab: 'R1.10', ch: 10, v: 1, mode: 'aliyah', style: SPIRO, bytes: 7323, first: 12249,
    last: 12423, ends: 3, sha: '05cccd0fe8884af967588c0e6545e642074ea060fed6fc84b83c73b3cacca8be' },
  { k: '3x-est10-jacobson', f: 'b65-3x-est10-jacobson.txt', o: () => EST, tab: 'R1.10', ch: 10, v: 1, mode: 'aliyah', style: JACOBSON, bytes: 7359,
    first: 11714, last: 11889, ends: 3, sha: '5171d6e728b246313beaaf2f2f699dcfa12fd160cc0e2145ed369a580868d742' },
  { k: '4-esther-binderjts', f: 'b65-4-esther-binderjts.txt', o: () => EST, tab: 'R1', ch: 1, v: 1, mode: 'play', style: JTS, bytes: 486573, first: 0,
    last: 12258, ends: 167, sha: '1931e75e6188f1d14c728198e051abfbc474183fe1af092bdc24bed8d6fefe81' },
  { k: '7-ps98', f: 'b65-7-ps98.txt', o: () => opt('Tehillim by Chapter', 'Tehillim Chapter 98'), tab: 'R1', ch: 98, v: 1, mode: 'verse', bytes: 1625,
    first: 0, last: 38, ends: 1, sha: '5e1e9e0ae5def931d1cc1d613014af48be86bf8b7ff7f7037a4b0e21eaa45306' },
  { k: '7-ps103', f: 'b65-7-ps103.txt', o: () => opt('Tehillim by Chapter', 'Tehillim Chapter 103'), tab: 'R1', ch: 103, v: 1, mode: 'verse', bytes: 1317,
    first: 0, last: 29, ends: 1, sha: '6fa274b683292fc0094c5e514d5eff9944813db1b97b7de7e4ca4b88b19f5009' },
  { k: '7-ps144', f: 'b65-7-ps144.txt', o: () => opt('Tehillim by Chapter', 'Tehillim Chapter 144'), tab: 'R1', ch: 144, v: 1, mode: 'verse', bytes: 1708,
    first: 0, last: 40, ends: 1, sha: '4187f812c558bea1c042e070abf582639556359537318ac27b89af16a9e03372' },
  { k: '7-ps28', f: 'b65-7-ps28.txt', o: () => opt('Tehillim by Chapter', 'Tehillim Chapter 28'), tab: 'R1', ch: 28, v: 1, mode: 'verse', bytes: 2351,
    first: 0, last: 58, ends: 1, sha: '902b786f991f1ccd883d31248932c39c58eb87aa200fc714bf72f5da57168d94' },
  { k: '7-ps34', f: 'b65-7-ps34.txt', o: () => opt('Tehillim by Chapter', 'Tehillim Chapter 34'), tab: 'R1', ch: 34, v: 1, mode: 'verse', bytes: 1440,
    first: 0, last: 33, ends: 1, sha: '67c2a454772167964ed5d2f8a444c4f1ffc11fa410fbcd422e4c675238ce52a3' },
  { k: '8-eze36_4', f: 'b65-8-eze36_4.txt', o: () => chapter('EZE36:1-36:38'), tab: 'R1', ch: 36, v: 4, mode: 'verse', style: CM, bytes: 4751, first: 212,
    last: 330, ends: 1, sha: '91caeae9c132ca9a92e32d4c852b2f99fa81fc57aa3a4882b79b919583d29b6f' },
  { k: '9-jon1_14', f: 'b65-9-jon1_14.txt', o: () => opt('Yom Kippur', 'Minchah (Jonah)'), tab: 'R1', ch: 1, v: 14, mode: 'verse', bytes: 3473, first: 835,
    last: 921, ends: 1, sha: 'c74a37b6c69768629b4ffafbeffd47bcd908188ba239b05824caf3c3df91ae01' },
];
const byK = (k: string) => CASES.find((c) => c.k === k)!;
// 7-ps144 and 7-ps28 since reference b65b (R-LENT-UNIT, tt-wseg)
const EXACT = ['1-kitissa', '2a-eze39_11', '2b-1sa12_3', '2c-est9_27', '3-est10-spiro', '3x-est10-jacobson', '4-esther-binderjts', '7-ps98', '7-ps103',
  '7-ps34', '7-ps144', '7-ps28', '8-eze36_4', '9-jon1_14'];

/** The app's Play: `play` = the toolbar Play on the tab (nothing selected, every tab ticked), else Play to end of
 *  Verse / Aliyah from the verse's w1. `db2`: other readings (the red tests' edited text). */
const run = (c: Case, style?: Style, d = db): string => {
  const o = c.o(), st = style ?? styleOf(o, c.style);
  const t = tabParts(o).find((x) => x.key === c.tab)!;
  const l = tabRows(t, d);
  if ('error' in l) throw new Error(l.error);
  const w = tabWords(l.rows, l.nMain, t.range.book);
  const vi = l.rows.findIndex((r) => r.chapter === c.ch && r.verse === c.v);
  const key = `${vi}.0`;
  const sp = c.mode === 'play' ? playSpan({ kind: 'play' }, null, [], 0) : playSpan({ kind: 'mode', mode: c.mode }, { anchor: key, focus: key }, w.groups, l.nMain);
  const r = readerChant(d, o, c.tab, {}, sp, st, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
/** readings.jsonl with one verse's text edited (`from` must occur in it). */
const edited = (book: string, ch: number, v: number, from: string, to: string) => {
  const head = `"book": "${book}", "chapter": ${ch}, "verse": ${v},`;
  const raw = RAW.split('\n').map((l) => (l.includes(head) ? l.replace(from, to) : l)).join('\n');
  expect(raw).not.toBe(RAW);
  return parseReadings(raw);
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const marksOf = (s: string) => splitMarks(s).marks;
const body = (m: string) => m.replace(/^\[:index mark \d+\]/, '');
const byMark = (s: string) => new Map(marksOf(s).map((m) => [markNo(m), body(m)]));
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
const verseEnds = (s: string) => (s.match(/\.\]/g) ?? []).length;

describe('b65: the captures', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks ${c.first}–${c.last}${c.ends ? `, ${c.ends} verse ends` : ''})`, () => {
      const g = golden(c.f), m = marksOf(g);
      expect([sha(g), Buffer.byteLength(g)]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([c.first, c.last, c.last - c.first + 1]);
      if (c.ends) expect(verseEnds(g)).toBe(c.ends);
    });
  }
  it('positive control: the rows open as the README says (tabs, styles)', () => {
    expect(tabParts(kiTissaParah()).map((t) => `${t.key} ${t.raw}`)).toEqual(['KOHEN EXO30:11-31:17', 'LEVI EXO31:18-33:11', 'SHLISHI EXO33:12-33:16',
      'REVII EXO33:17-33:23', 'CHAMISHI EXO34:1-34:9', 'SHISHI EXO34:10-34:26', 'SHVII EXO34:27-34:35', 'MAFTIR NUM19:1-19:22']);
    expect(tabParts(opt('Korach', 'Haftarah')).map((t) => t.raw)).toEqual(['1SA11:14-12:22']);
    expect(tabParts(opt('Yom Kippur', 'Minchah (Jonah)')).map((t) => t.raw)).toEqual(['JON1:1-4:11', 'MIC7:18-7:20']);
    expect(tabParts(chapter('EZE39:1-39:29')).map((t) => `${t.label} ${t.raw}`)).toEqual(['Section 1 EZE39:1-39:29']);
    for (const c of CASES) expect(styleOf(c.o(), c.style).name.trim(), c.k).toBe((c.style ?? (c.k.startsWith('7') ? SYRIAN : CM)).trim());
  });
  for (const k of EXACT) {
    it(`BYTE GATE: ${k}`, () => {
      const c = byK(k), o = run(c), g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o === g).toBe(true);
    });
  }
  it('red: a golden against a neighbour style is not byte-identical', () => {
    for (const [k, other] of [['2c-est9_27', JACOBSON], ['3-est10-spiro', JACOBSON], ['3x-est10-jacobson', SPIRO], ['4-esther-binderjts', BINDER],
      ['2b-1sa12_3', 'Ashkenazic - Binder']] as const) {
      const c = byK(k);
      expect(run(c, styleOf(c.o(), other)) === golden(c.f), `${k} vs ${other}`).toBe(false);
    }
  });
}, 300000);

// 1 (tt-2vf2): Ki Tissa was one mark short from Exo 32:17 (b53 5b's Exo 34:27 numbered 7555, the original 7556)
describe('b65 1: Ki Tissa, the one mark (R-SILLUQ-METEG-AFTER) and the one stress (R-MUNACH-SECONDARY)', () => {
  const g = byMark(golden('b65-1-kitissa.txt'));
  it('Exo 32:17 B.A75/M.AX:ANE35H00: the silluq is the 35 after the 75 (`N \'EH` then the melisma), marks 3471–3475', () => {
    expect([3471, 3472, 3473, 3474, 3475].map((m) => g.get(m))).toEqual(['[B <0,207>AH<326,207> ]', '[MM<0,207>AH<326,207> ]', '[CH<0,207>A1<326,207> ]',
      "[N <0,233>'EH<489,233>-] ", "['EH<652,185>.]"]);
    const syl = syllabifyWord(tokenizeWord('B.A75/M.AX:ANE35H00'), { lastWordOfVerse: true });
    expect(syl.map((s) => (s.stressed ? `'${s.vowel}` : s.vowel))).toEqual(['AH', 'AH', 'A1', "'EH"]);
  });
  it('red (R-SILLUQ-METEG-AFTER): with Exo 32:17\'s 35 taken out (the 75 the silluq again), the call is one mark short from 3471', () => {
    const d = firstDiff(run(byK('1-kitissa'), undefined, edited('exo', 32, 17, 'ANE35H00', 'ANEH00')), golden('b65-1-kitissa.txt'));
    expect(d?.mark).toBe(3471);
  });
  it('Exo 32:31 )F74N.F81): the munach before the revia is secondary (no `\'` on its three notes), marks 4303–4306', () => {
    expect([4303, 4304, 4305, 4306].map((m) => g.get(m))).toEqual(['[JH<10,>AH<245,207>-] ', '[AH<163,277>-] ', '[AH<326,233> ]', "[NN<0,207>'AH<978,207>-] "]);
    const a = analyzeWord(tokenizeWord(')F74N.F81)'));
    expect([...a.stress.values()]).toEqual(['81']);
    // the other S4 shapes stay secondary (Lam 4:9 $E74/H"70M, a zakef katon word), and a lone munach stays a stress
    expect([...analyzeWord(tokenizeWord('$E74/H"70M')).stress.values()]).toEqual(['70']);
    expect([...analyzeWord(tokenizeWord('W:/)F74MAR:T.F80')).stress.values()]).toEqual(['80']);
    expect([...analyzeWord(tokenizeWord('YA74(AN')).stress.values()]).toEqual(['74']);
  });
});

// 2 (R-PASEQ-TK): the data's three TELISHA_KETANA + paseq words, and the Esther whole book in Binder JTS
describe('b65 2 and 4: TELISHA_KETANA before a paseq (R-PASEQ-TK)', () => {
  it('the golden words: the upbeats one syllable less compressed, a falling last note not sung', () => {
    const a = byMark(golden('b65-2a-eze39_11.txt')), b = byMark(golden('b65-2b-1sa12_3.txt')), c = byMark(golden('b65-2c-est9_27.txt'));
    const j = byMark(golden('b65-4-esther-binderjts.txt'));
    expect([a.get(599), a.get(604)]).toEqual(['[L <0,220>AX<122,220> ]', "['O <652,196>G <0,196> ]"]); // L:/GOWG04=05: rising C4 sung
    expect([b.get(299), b.get(304)]).toEqual(['[JH<10,>EH<489,220>T <0,220> ]', "['O <652,196>R <0,196> ]"]); // )ET-$OWR04=05: D8 at k 0
    expect([11246, 11248, 11252, 11253].map((m) => c.get(m))).toEqual(['[H <0,247>AH<326,247> ]', '[H <0,247>U <326,247> ]',
      "['IY<326,247>M <0,247> ]", '[JH<326,>-]']); // Chabad: k 3 + A6 − 1; e-6 after f8 not sung
    expect([11584, 11592, 11593].map((m) => j.get(m))).toEqual(['[YY<0,155>AX<122,155> ]', "['IY<245,155>M <0,155> ]", '[JH<326,>-]']); // JTS: 2-6 not sung
  });
  it('red (R-PASEQ-TK): without Est 9:27\'s paseq, Chabad sings the last note and the upbeats compressed (not the golden)', () => {
    const d = firstDiff(run(byK('2c-est9_27'), undefined, edited('est', 9, 27, 'DIYM04=05', 'DIYM04')), golden('b65-2c-est9_27.txt'));
    expect(d?.mark).toBe(11246 - 11239);
  });
  it('red (R-PASEQ-TK): without 1Sa 12:3\'s paseq, the upbeat of )ET- is e 326 (k 1), not the golden\'s e. 489', () => {
    const o = byMark(run(byK('2b-1sa12_3'), undefined, edited('1sa', 12, 3, '$OWR04=05', '$OWR04')));
    expect(o.get(299)).toBe('[JH<10,>EH<326,220>T <0,220> ]');
  });
}, 300000);

// 3 (R-MELODY-KIND-DP): the 33 + 03 word of a special-melody passage sings its main note on the 33's syllable too
describe('b65 3: Est 10:2 (AL-S"33PER03 in Spiro and Jacobson (R-MELODY-KIND-DP)', () => {
  it('the golden: after S"\'s upbeat the main note again, `\'EY<652>`, then PER (12336–12338 Spiro, 11802–11804 Jacobson)', () => {
    const s = byMark(golden('b65-3-est10-spiro.txt')), j = byMark(golden('b65-3x-est10-jacobson.txt'));
    expect([12336, 12337, 12338].map((m) => s.get(m))).toEqual(["[S <0,329>'EY<326,329>-] ", "['EY<652,329> ]", '[F <0,329>EH<652,329>R <0,329> ]']);
    expect([11802, 11803, 11804].map((m) => j.get(m))).toEqual(["[S <0,311>'EY<326,311>-] ", "['EY<652,311> ]", '[F <0,311>EH<652,311>R <0,311> ]']);
  });
  it('red (R-MELODY-KIND-DP): with the passage context\'s upbeats short of the syllables (u < k), no such note (one mark short)', () => {
    const st = styleOf(EST, SPIRO);
    const tropes = new Map(st.tropes), t = tropes.get('EST10:2')!;
    tropes.set('EST10:2', { ...t, contexts: t.contexts.map((x) => (x.attrs.ATTRIB === '12' ? { ...x, notes: x.notes.slice(1) } : x)) });
    const o = run(byK('3-est10-spiro'), { ...st, tropes });
    expect(marksOf(o).length).toBe(marksOf(golden('b65-3-est10-spiro.txt')).length - 1);
  });
}, 300000);

// 7 (R-PSALM-EMPTY-SYL): the call's first verse, a one-word first stich, the bare `=` sung as an empty stressed note
describe('b65 7: Psalm openings in Syrian (R-PSALM-EMPTY-SYL)', () => {
  const EMPTY: Record<string, [number, string]> = { '7-ps98': [4, "[<0,147>'<326,147><0,147> ]"], '7-ps103': [5, "[<0,147>'<326,147><0,147> ]"],
    '7-ps144': [5, "[<0,147>'<489,147><0,147> ]"], '7-ps28': [5, "[<0,147>'<489,147><0,147> ]"], '7-ps34': [8, "[<0,147>'<245,147><0,147> ]"] };
  it('every golden has the empty stressed note right after the first stich\'s rest', () => {
    for (const [k, [m, b]] of Object.entries(EMPTY)) {
      const g = byMark(golden(byK(k).f));
      expect([g.get(m - 1)?.startsWith('[JH<'), g.get(m)], k).toEqual([true, b]);
    }
  });
  // 144:1 and 28:1 (the empty note `'<489>` before a TZINNORIT, the first of its word's two units): R-LENT-UNIT, reference
  // b65b; byte gates above, its red/green in speak-b65b.test.ts.
  // mid-call (not the call's first verse) the bare `=` is not sung: gated by the whole-book captures, ps-book5 146:1,
  // ps-book2 72:1, m506-book4 98:1 and 103:1 (speak-m5-gates).
}, 300000);

// 8 (R-NAME-PREPOS-FIRST, syllabify.ts nameOfHashem N5; tt-58ly): Eze 36:4 w9 14Y:HWIH (telisha gedola, no companion,
// read Elohim). Byte gate above (EXACT).
describe('b65 8: Eze 36:4, R-NAME-PREPOS-FIRST (the name with a telisha gedola and no companion is its first syllable alone)', () => {
  // The golden sings the whole TELISHA_GEDOLA on the name's first syllable `E1` (six notes, no stress mark) and no LO-HIM.
  // Before the rule ours sang `E1` (upbeat), the melisma on `L 'O`, then `H IY M` (seven marks, one more than the golden).
  const G = ['[E1<326,165>-] ', '[E1<326,185>-] ', '[E1<326,196>-] ', '[E1<326,185>-] ', '[E1<326,196>-] ', '[E1<652,165> ]'];
  const OLD = ['[E1<326,220> ]', "[L <0,165>'O <326,165>-] ", "['O <326,185>-] ", "['O <326,196>-] ", "['O <326,185>-] ", "['O <326,196> ]", '[H <0,165>IY<652,165>M <0,165> ]'];
  it('green: w9 is the golden\'s six notes on `E1` (marks 243-248), the verse 212-330', () => {
    const o = marksOf(run(byK('8-eze36_4'))), g = marksOf(golden('b65-8-eze36_4.txt'));
    expect([markNo(o[0]), markNo(o.at(-1)!), markNo(g[0])]).toEqual([212, 330, 212]);
    expect(g.slice(31, 37).map(body)).toEqual(G);
    expect(o.slice(31, 37).map(body)).toEqual(G);
    expect(o.slice(31, 38).map(body)).not.toEqual(OLD);
  });
  it('the word: one syllable, E1, unstressed; with its companion (14Y:HWI44H) the name is whole again (E1 | O | IY)', () => {
    const syl = (w: string) => syllabifyWord(tokenizeWord(w)).map((x) => `${x.vowel}${x.stressed ? "'" : ''}`);
    expect(syl('14Y:HWIH')).toEqual(['E1']);
    expect(syl('14Y:HWI44H')).toEqual(['E1', 'O', "IY'"]);
    expect(syl('Y:HWI70H')).toEqual(['E1', 'O', "IY'"]); // Hab 3:19 (golden m408), a conjunctive on the he: whole
  });
  it('red: the companion written in (an edited text, 14Y:HWI44H) sings the whole name, not the golden', () => {
    const o = run(byK('8-eze36_4'), undefined, edited('eze', 36, 4, '14Y:HWIH', '14Y:HWI44H'));
    const m = marksOf(o).map(body);
    expect(o === golden('b65-8-eze36_4.txt')).toBe(false);
    expect(m.some((x) => x.startsWith('[L <0,')) && m.some((x) => x.includes('IY<') && x.includes('M <0,'))).toBe(true);
    expect(m.length).toBeGreaterThan(marksOf(golden('b65-8-eze36_4.txt')).length);
  });
}, 300000);

// 9 (R-QAMATS-ANA): ana is gadol in Jonah as in Psalms
describe('b65 9: Jon 1:14 )FN.F70H (R-QAMATS-ANA, every book)', () => {
  it('the golden reads `JH AH` (mark 858); the word rule reads ana gadol, another Q3 word stays qatan', () => {
    expect(byMark(golden('b65-9-jon1_14.txt')).get(858)).toBe('[JH<10,>AH<326,220> ]');
    expect(syllabifyWord(tokenizeWord(')FN.F70H'))[0].vowel).toBe('AH');
    expect(syllabifyWord(tokenizeWord(')FN./F74H'))[0].vowel).toBe('AH');
    expect(syllabifyWord(tokenizeWord('XFN./"92NIY'))[0].vowel).toBe('O'); // Q3, golden m506-ps41 41:5
    expect(syllabifyWord(tokenizeWord('K.I75Y-(FZ./I70Y'))[1].vowel).toBe('O'); // Q3, golden b53-5f Isa 12:2
  });
});

// 4b and 5: the tutor pages
const sets = parseTraining(readData('encodings/training.xml'));
const lessonOf = (set: string, name: string): Lesson => sets.find((s) => s.name === set)!.lessons.find((x) => x.name === name)!;
const readR1 = (n: string) => {
  const f = fs.readdirSync(path.join(dataDir, 'tutorials')).find((x) => x.toLowerCase() === `${n.toLowerCase()}.txt`)!;
  return decodeText(new Uint8Array(fs.readFileSync(path.join(dataDir, 'tutorials', f))));
};
const appOpts = () => hearSpeakOpts(DEFAULT_PREFS, playbackOpts(DEFAULT_PREFS.speed, DEFAULT_PREFS.voiceLevel));
const TN3 = readData('encodings/tropenames3.xml');
const OLEH = '(OWLEH-W:YO60WR&#34;71D';
const tutor = (l: Lesson, st: Style, names = TN3) => {
  const ex = parseExercises(readR1(l.exercises!), l.twoLine, isWrapped(l))[0];
  const p = prepareLine(ex.reveal ?? ex.show, loadHebNames(names), st.encoding, l.type, lessonVerse(l));
  return exerciseChant(p, st, l.type, appOpts()).text;
};
type Tut = { f: string; set: string; lesson: string; style: string; bytes: number; last: number; sha: string; names?: string };
const TUT: Tut[] = [
  { f: 'b65-4b-es18a.txt', set: 'Esther Tutorial', lesson: 'Blessing before Megillah reading', style: JTS, bytes: 6525, last: 170,
    sha: '45725117d30d2cee450f000c6897828595d3606249d0cb13d2a3c56f5dffc33c' },
  { f: 'b65-5-oleh-base.txt', set: 'Tehillim Tutorial', lesson: "Melody of Oleh v'Yored", style: SYRIAN, bytes: 3609, last: 94,
    sha: '6b95504a4881f8d41c0a64b2ff68b1a7867a2250321abd7a5b5f9714765bba0d' },
  { f: 'b65-5-oleh-probeA.txt', set: 'Tehillim Tutorial', lesson: "Melody of Oleh v'Yored", style: SYRIAN, bytes: 3582, last: 94,
    sha: '0c37982f0d7fc9fb5556ca3aaf92f98a11461884c743db6a0f8c6c436403c5b0', names: '(OWLEH-Y:YO60WR&#34;71D' },
  { f: 'b65-5-oleh-probeB.txt', set: 'Tehillim Tutorial', lesson: "Melody of Oleh v'Yored", style: SYRIAN, bytes: 3582, last: 94,
    sha: '0c4686540c52f3d66404169bb7040ee64a141b1ccae93da3b667c6da44b81a4f', names: '(OWLAH-W:YO60WR&#34;71D' },
];
/** tropenames3.xml as the reference's probe edited it: the three OLEH names replaced (restored after the capture). */
const probeNames = (to: string) => {
  const n = TN3.split(OLEH).length - 1;
  expect(n).toBe(3);
  return TN3.split(OLEH).join(to);
};
describe('b65 4b and 5: Es18A in Binder JTS; the Oleh v\'Yored probes (R-NAME-MAQAF-H)', () => {
  for (const t of TUT) {
    it(`positive control: ${t.f} is the door's file (${t.bytes} B, marks 0–${t.last})`, () => {
      const g = golden(t.f), m = marksOf(g);
      expect([sha(g), Buffer.byteLength(g)]).toEqual([t.sha, t.bytes]);
      expect([markNo(m[0]), markNo(m.at(-1)!), m.length]).toEqual([0, t.last, t.last + 1]);
    });
    it(`BYTE GATE: ${t.f.replace(/^b65-|\.txt$/g, '')}`, () => {
      const l = lessonOf(t.set, t.lesson), st = chosenStyle(styles, styleType(l.type), t.style)!;
      expect(st.name.trim()).toBe(t.style.trim());
      const o = tutor(l, st, t.names ? probeNames(t.names) : TN3);
      expect(report(o, golden(t.f))).toBe('byte-identical');
      expect(o === golden(t.f)).toBe(true);
    });
  }
  it('5: the base is b40-4c byte for byte; each probe loses the H at marks 7, 45, 80 (A: and sings W: as Y:, the next mark)', () => {
    expect(golden('b65-5-oleh-base.txt')).toBe(golden('b40-4c-tut-tehillim-oleh-veyored-examples.txt'));
    const base = marksOf(golden('b65-5-oleh-base.txt')).map(body);
    for (const [f, v, at] of [['b65-5-oleh-probeA.txt', 'EH', [7, 8, 45, 46, 80, 81]], ['b65-5-oleh-probeB.txt', 'AH', [7, 45, 80]]] as const) {
      const p = marksOf(golden(f)).map(body);
      expect(p.flatMap((m, i) => (m === base[i] ? [] : [i])), f).toEqual(at);
      for (const i of [7, 45, 80]) expect(p[i], f).toBe(base[i].replace('EH<', `${v}<`).replace('H <0,165> ]', ' ]'));
      if (at.length > 3) for (const i of [8, 46, 81]) expect(p[i], f).toBe(base[i].replace('[V <', '[Y <'));
    }
  });
  it('red (R-NAME-MAQAF-H): the probes\' data under the base golden, and the base data under a probe\'s, are not byte-identical', () => {
    const l = lessonOf('Tehillim Tutorial', "Melody of Oleh v'Yored"), st = chosenStyle(styles, styleType(l.type), SYRIAN)!;
    expect(tutor(l, st, probeNames('(OWLEH-Y:YO60WR&#34;71D')) === golden('b65-5-oleh-base.txt')).toBe(false);
    expect(tutor(l, st) === golden('b65-5-oleh-probeA.txt')).toBe(false);
  });
  it('red: Es18A in Binder: No detours is not the JTS golden', () => {
    const l = lessonOf('Esther Tutorial', 'Blessing before Megillah reading');
    expect(tutor(l, chosenStyle(styles, styleType(l.type), BINDER)!) === golden('b65-4b-es18a.txt')).toBe(false);
  });
});
