// THE b53 ITEM 5 GATE (reference batch 53 item 5, the Psalm pins' comparison words, 2026-12-08: tt-handoff/shots/b53/README.txt,
// SHA256SUMS verified; copies in tests/fixtures/golden/b53-5*). TT6 6.0.422, a fresh launch for each reading, Play (with
// options) > Play to end of Verse from the selected word. Through the app's play path (playSpan → readerChant,
// DEFAULT_PREFS), the reading's default style (Torah/Haftarah: Ashkenazic - Common Melody; Tehillim: Sephardic - Syrian).
//   a  D'varim, Shabbat, Levi tab, Deu 1:12 from w1                      marks 708–734
//   b  Ki Tissa (Shabbat Parah row: the same Torah option), Shvii, Exo 34:27 from w1   7556–7638
//      Vayeira haftarah (Most Ashkenazim), 2Ki 4:15 from w2              855–874
//   c  Tehillim by Chapter 146 / 72: from the empty unit after w1 (one Left) and from w2; 127:1 from w4; 68:36 from w11
//   e  Ha'azinu, Shabbat, Shvii tab, Deu 32:46 from w1                   1857–1952
//   f  Pesach Day 8 haftarah, Isa 12:2 from w7                           999–1022
// (d, the status bar on Ps 119:61 / 119:109: tests/unit/status-b53.test.ts.) Results: docs/OBSERVED.md "reference batch 53 item 5".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { DEFAULT_PREFS, tabRows } from '../../src/ui/store';
import { playSpan, readerChant, tabWords } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const opt = (reading: string, name: string): SedrotOption => sedrot.find((r) => r.name === reading)!.options.find((o) => o.name === name)!;

/** `tok`: the 0-based whitespace token the call starts from (a bare `=` counts here; the reference's wN does not) */
type Case = { f: string; o: SedrotOption; tab: string; ch: number; v: number; tok: number; bytes: number; first: number; last: number; sha: string };
const C = (f: string, o: SedrotOption, tab: string, ch: number, v: number, tok: number, bytes: number, first: number, last: number, s: string): Case =>
  ({ f, o, tab, ch, v, tok, bytes, first, last, sha: s });
const ps = (n: number) => opt('Tehillim by Chapter', `Tehillim Chapter ${n}`);
const A = C('b53-5a-deu1_12.txt', opt("D'varim", 'Shabbat'), 'LEVI', 1, 12, 0, 1191, 708, 734, '097dd3f98ae6d7f854b26cb25699bfa8b771bd676a22e2600417561d8c89d57f');
const BX = C('b53-5b-exo34_27.txt', opt('Ki Tissa', 'Shabbat'), 'SHVII', 34, 27, 0, 3332, 7556, 7638, '6c2649f7638fbe38fe5c225949eeb0918a2970a7f7823e329a759e05a592e994');
const BK = C('b53-5b-2ki4_15w2.txt', opt('Vayeira', 'Most Ashkenazim'), 'R1', 4, 15, 1, 960, 855, 874, 'daf03cba327dca87a7980dbcb11637d40dc048c46e97a9ae710787d858082f9c');
const E = C('b53-5e-deu32_46.txt', opt("Ha'azinu", 'Shabbat'), 'SHVII', 32, 46, 0, 3909, 1857, 1952, '9ca6985f8157faeb10411f0d6cef139edb5f9ea11dd0794f6fb6ce86b0e9a709');
const F = C('b53-5f-isa12_2.txt', opt('Pesach', 'Pesach Day 8'), 'R1', 12, 2, 6, 1097, 999, 1022, 'bd40f27c452c361b1609a1be01b96de68a88ca100d0a95b4b95eb6e46fc9904b');
const P127 = C('b53-5c-ps127_1w4.txt', ps(127), 'R1', 127, 1, 3, 1975, 14, 60, '91b3256a1508f331713d870fb10e646895458e28f6309378dedb820e27cca18f');
const P68 = C('b53-5c-ps68_36w11.txt', ps(68), 'R1', 68, 36, 12, 415, 1180, 1185, '67c74b4a6f9c30cc09338ca1c163f4e83fff9c7c3eb60794d58202be4cba7bcf');
// 146:1 HA75L:LW.-YF83H.? = HAL:LI71Y …: tok 1 is the bare `=` (the reference's "one Left from w1"), tok 2 is w2
const P146U = C('b53-5c-ps146_1w2.txt', ps(146), 'R1', 146, 1, 1, 624, 6, 17, 'b18fd54221b2aac36697af28db0e60bd52cd5ff078285dce151770c72755279e');
const P146 = C('b53-5c-ps146_1w2b.txt', ps(146), 'R1', 146, 1, 2, 582, 7, 17, '7d49215a7af6d761deeed7f121a48d223d23adf81932fe1e9f255236af314dcc');
const P72U = C('b53-5c-ps72_1w2.txt', ps(72), 'R1', 72, 1, 1, 1304, 5, 34, '6e5d0af154464d5a74b8a01438265f905f5b4adaaf2df7b307a0830a852c5547');
const P72 = C('b53-5c-ps72_1w2b.txt', ps(72), 'R1', 72, 1, 2, 1262, 6, 34, '0d683ce48526154138fcd4807b9ed4a642b8520d1209ea6809d06e56af8d1a4a');
const CASES = [A, BX, BK, E, F, P127, P68, P146U, P146, P72U, P72];

const run = (c: Case) => {
  const t = tabParts(c.o).find((x) => x.key === c.tab)!;
  const l = tabRows(t, db);
  if ('error' in l) throw new Error(l.error);
  const w = tabWords(l.rows, l.nMain, t.range.book);
  const vi = l.rows.findIndex((r) => r.chapter === c.ch && r.verse === c.v);
  const key = `${vi}.${c.tok}`;
  const sp = playSpan({ kind: 'mode', mode: 'verse' }, { anchor: key, focus: key }, w.groups, l.nMain);
  const r = readerChant(db, c.o, c.tab, {}, sp, chosenStyle(styles, styleType(c.o.type), undefined)!, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const marksOf = (s: string) => splitMarks(s).marks;
const body = (m: string) => m.replace(/^\[:index mark \d+\]/, '');
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
const renumber = (s: string, by: number) => s.replace(/\[:index mark (\d+)\]/g, (_, n) => `[:index mark ${Number(n) + by}]`);

describe('b53 5: the captures', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks ${c.first}–${c.last})`, () => {
      const g = golden(c.f), m = marksOf(g);
      expect([sha(g), Buffer.byteLength(g)]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([c.first, c.last, c.last - c.first + 1]);
    });
  }
  // a (R-QAMATS-GUTTURAL ruled out outside Psalms), b (R-QAMATS-MAQAF's two candidates ruled out outside Psalms),
  // e (R-SHEWA-HINT's "the hint silences the shewa before it" ruled out for a word-initial shewa): ours already;
  // f: R-Q3-ALL-BOOKS (red before: Q3 in Psalms only sang `AH` at mark 1000); c: R-GAP-SYLLABLE (127:1 red before: no
  // empty note at mark 14, two marks short)
  for (const c of [A, BK, E, F, P127]) {
    it(`BYTE GATE: ${c.f.replace(/^b53-|\.txt$/g, '')}`, () => {
      const o = run(c), g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
  }
  it('the comparison words, as the README cites them', () => {
    const g = (c: Case, ks: number[]) => { const m = new Map(marksOf(golden(c.f)).map((x) => [markNo(x), body(x)])); return ks.map((k) => m.get(k)); };
    expect(g(A, [719, 720])).toEqual(['[T <0,138>O <326,138>R <0,138> ]', '[CH<0,138>A1<326,138> ]']); // +FR:X/:AKE71M
    expect(g(BX, [7571, 7572])).toEqual(['[K <0,207>AX<82,207> ]', '[T <0,207>O <326,207>V <0,207> ]']); // K.:TFB-L/:KF73
    expect(g(BK, [855, 856])).toEqual(['[K <0,165>AX<122,165> ]', '[R <0,196>AH<326,196>JH<10,> ]']); // Q:RF)-L/F92H.
    expect(g(E, [1876, 1877])).toEqual(['[L <0,185>AX<122,185> ]', '[CZ<0,220>O <489,220>L <0,220> ]']); // L:/K]+F63L-
    expect(g(F, [999, 1000, 1001])).toEqual(['[K <0,220>IY<326,220> ]', '[O <326,220> ]', "[ZZ<0,220>'IY<326,220>-] "]); // K.I75Y-(FZ./I70Y
    expect(g(P127, [14, 15])).toEqual(['[<0,147><245,147><0,147> ]', '[JH<10,>IY<245,147>M <0,147> ]']); // =)IM-
    expect(g(P68, [1180, 1181])).toEqual(['[<0,147><326,147><0,147> ]', '[B <0,147>AH<326,147> ]']); // =B.FR71W.K:
  });
  // Exo 34:27: the verse is ours byte for byte, but our marks start one lower (7555): one mark of Exo 30:11–34:26 (the
  // Kohen to Shishi tabs, never captured) is not ours. Pinned (bead filed); the comparison word decides nothing about it.
  it('PINNED (one mark short before Exo 34:27, uncaptured): Exo 34:27 is ours, renumbered +1', () => {
    const o = run(BX);
    expect(markNo(marksOf(o)[0])).toBe(7555);
    expect(renumber(o, 1)).toBe(golden(BX.f));
  });
  it.fails('BYTE FOR BYTE (fails: the mark origin, one short): Exo 34:27', () => expect(run(BX)).toBe(golden(BX.f)));
  // 68:36 from w11: ours is the golden byte for byte but one mark lower (68:21 R-DIVINE-PREFIX-DOUBLE, pinned, one short)
  it('68:36 from w11 (R-GAP-SYLLABLE): starts with the empty note, ours renumbered +1 (the pinned 68:21) = golden', () => {
    expect(renumber(run(P68), 1)).toBe(golden(P68.f));
  });
  it.fails('BYTE FOR BYTE (fails: R-DIVINE-PREFIX-DOUBLE numbering): 68:36 from w11', () => expect(run(P68)).toBe(golden(P68.f)));
  it('red: with the leading `=` of 127:1 =)IM- and =$F70W:]-)05 taken out of the text, the call is not the golden', () => {
    const raw = readData('readings.jsonl').split('\n').map((l) => (/"book": "psa", "chapter": 127, "verse": 1,/.test(l) ? l.replace(/ =\)IM-/, ' )IM-').replace(/ =\$F70W/, ' $F70W') : l)).join('\n');
    expect(raw).not.toBe(readData('readings.jsonl'));
    const db2 = parseReadings(raw);
    const t = tabParts(P127.o)[0], l = tabRows(t, db2);
    if ('error' in l) throw new Error(l.error);
    const w = tabWords(l.rows, l.nMain, t.range.book);
    const sp = playSpan({ kind: 'mode', mode: 'verse' }, { anchor: '0.3', focus: '0.3' }, w.groups, l.nMain);
    const r = readerChant(db2, P127.o, 'R1', {}, sp, chosenStyle(styles, 'Tehillim', undefined)!, DEFAULT_PREFS);
    if ('error' in r) throw new Error(r.error);
    expect(marksOf(r.chant.text).length).toBe(marksOf(golden(P127.f)).length - 2);
    expect(report(r.chant.text, golden(P127.f))).not.toBe('byte-identical');
  });
});

// c, the bare `=` of 146:1 and 72:1 (R-PSALM-EMPTY-SYL, still pinned): the reference's empty unit is selectable on its own,
// with no trope in the status bar ("(PSA 146:1) Trope:"), and playing from it sings the note; from w2 the note is not
// sung. Ours has no such unit: from tok 1 we start with w2; our marks are one lower (no note before them).
describe('b53 5c: 146:1 and 72:1, the bare `=` (pinned)', () => {
  it('PINNED: from w2, ours = the golden renumbered, but for 146:1 w2\'s pre-tonic shewa (golden 82, ours 122)', () => {
    expect(renumber(run(P72), 1)).toBe(golden(P72.f));
    const o = marksOf(renumber(run(P146), 1)).map(body), g = marksOf(golden(P146.f)).map(body);
    expect(o.map((x, i) => (x === g[i] ? null : `${x} | ${g[i]}`)).filter(Boolean)).toEqual(['[L <0,147>AX<122,147> ] | [L <0,147>AX<82,147> ]']);
  });
  it('PINNED: from the empty unit the golden is the w2 string after one note `[<0,hz>\'<326,hz><0,hz> ]` (stressed)', () => {
    for (const [u, w, hz] of [[P146U, P146, 147], [P72U, P72, 174]] as const) {
      const gu = golden(u.f), gw = golden(w.f);
      expect(body(marksOf(gu)[0])).toBe(`[<0,${hz}>'<326,${hz}><0,${hz}> ]`);
      expect(gu.slice(gu.indexOf(`[:index mark ${w.first}]`))).toBe(gw.slice(gw.indexOf(`[:index mark ${w.first}]`)));
    }
  });
  it.fails('BYTE FOR BYTE (fails: R-PSALM-EMPTY-SYL): 146:1 and 72:1 from the empty unit', () => {
    expect([run(P146U), run(P72U)]).toEqual([golden(P146U.f), golden(P72U.f)]);
  });
});
