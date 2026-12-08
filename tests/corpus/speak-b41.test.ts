// THE b41 GATE (reference batch 41 part A, 2026-12-06: tt-handoff/shots/b41/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b41-*). TT6 6.0.422, a fresh launch for each capture, the Rishon (KOHEN) tab's first word, Play to
// end of Aliyah. Six Torah styles (J.Jacobson, Spiro, Avery/Binder, Weisberg, Syrian Halab, Chabad) x three readings:
//   gen       B'reisheet, Shabbat, Rishon: Gen 1:1–2:3 (the reading the app opens at launch)
//   deut      D'varim, Shabbat, Rishon: Deut 1:1–1:11 (A-deut-tabs.png)
//   tishabav  Tisha B'Av - Shacharit, Rishon: Deut 4:25–4:29 (A-tishabav-tabs.png)
//   exo       Sh'mot, Shabbat, Rishon: Exo 1:1–1:17 (A-exo-tabs.png; README "PART A continued": J.Jacobson, Spiro, Avery/Binder,
//             Weisberg only, the reference paused before Halab and Chabad)
// The first captures of most of these style families in these books. Through the app's play path (playSpan →
// readerChant, DEFAULT_PREFS), as speak-b44 / speak-m5-gates. All 22 byte for byte (the 4 exo with no change to src). Rule found here (docs/M5-GATES.md
// "b41"): R-GROUP-RANK4 (units.ts): a rank-4 head (PAZER, GERESH, TELISHA_GEDOLA …) has no outer head, so the
// conjunctives of its clause do not take TROPE_GROUP of the head after it (Halab Gen 1:21, 1:25, 1:30).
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
const option = (reading: string, name: string): SedrotOption => sedrot.find((r) => r.name === reading)!.options.find((o) => o.name === name)!;
const READING = {
  gen: { o: option("B'reisheet", 'Shabbat'), span: 'gen 1:1-2:3' },
  deut: { o: option("D'varim", 'Shabbat'), span: 'deu 1:1-1:11' },
  tishabav: { o: option("Tisha B'Av", "Tisha B'Av - Shacharit"), span: 'deu 4:25-4:29' },
  exo: { o: option("Sh'mot", 'Shabbat'), span: 'exo 1:1-1:17' },
} as const;
const STYLE = {
  jac: 'Ashkenazic - J.Jacobson', spiro: 'Ashkenazic - Spiro', avery: 'Ashkenazic - Avery/Binder', wei: 'Ashkenazic - Weisberg',
  halab: 'Sephardic - Syrian - Halab (Aleppo)', chabad: 'Ashkenazic - Chabad',
} as const;
type R = keyof typeof READING; type S = keyof typeof STYLE;
type Case = { f: string; r: R; s: S; bytes: number; last: number; sha: string };
// README.txt: bytes and marks 0..last; sha256 = SHA256SUMS
const CASES: Case[] = [
  { f: 'b41-gen-rishon-jac.txt', r: 'gen', s: 'jac', bytes: 69022, last: 1761, sha: '51355ef8249219e95064dda2d55710fe2f3ae29b253056094e3a75682d59619d' },
  { f: 'b41-gen-rishon-spiro.txt', r: 'gen', s: 'spiro', bytes: 70026, last: 1793, sha: '4375c92077238a61445ee32a373c29487237faf3e3afedecb762ebdb2ede43c0' },
  { f: 'b41-gen-rishon-avery.txt', r: 'gen', s: 'avery', bytes: 70291, last: 1801, sha: '1f2186bb57dbfc0b31a6ff5175b4db3989b6e07b3713f94b8577b4d8f306c36b' },
  { f: 'b41-gen-rishon-wei.txt', r: 'gen', s: 'wei', bytes: 70061, last: 1794, sha: '86ae737ef3d61819d809752c3ffb1e52f96f32f9164b2833fe7e3bbc770bcccd' },
  { f: 'b41-gen-rishon-halab.txt', r: 'gen', s: 'halab', bytes: 62273, last: 1564, sha: 'b4e0241a21c207ed4f02f5a3fdcb1545d9f9d35f376d8abc71f536300934c94a' },
  { f: 'b41-gen-rishon-chabad.txt', r: 'gen', s: 'chabad', bytes: 70557, last: 1809, sha: 'b08c07176ba68d80198307461c88dd77a9aeba4f802a4b4d75bffdd7ffba6a55' },
  { f: 'b41-deut-rishon-jac.txt', r: 'deut', s: 'jac', bytes: 26156, last: 680, sha: '25f74f2f5b7f5325c183cc4dae9327d85e5c511a4e0d63fcac5191aa63e494d4' },
  { f: 'b41-deut-rishon-spiro.txt', r: 'deut', s: 'spiro', bytes: 26254, last: 684, sha: '322675e6e9e5eb9fd031316e7b398103e0eb8b6b5e66d4662509ecaab82f84b1' },
  { f: 'b41-deut-rishon-avery.txt', r: 'deut', s: 'avery', bytes: 26286, last: 685, sha: 'eea7d381655eb763a376f1929fef46f73ae09034c2509f38674b93db362e798d' },
  { f: 'b41-deut-rishon-wei.txt', r: 'deut', s: 'wei', bytes: 26189, last: 682, sha: '2bf9f01e0eeb400ed27d5bbf23f4c1b2d14b8d4667cee452b174caab323aca4a' },
  { f: 'b41-deut-rishon-halab.txt', r: 'deut', s: 'halab', bytes: 23067, last: 587, sha: '0afe013176b58d5f1515d8d4a378ea1039cdc34d08bcc7d6fd878dd4b8e5f1b5' },
  { f: 'b41-deut-rishon-chabad.txt', r: 'deut', s: 'chabad', bytes: 26836, last: 702, sha: 'a24617105b4df6a56a6b383d55d287c1b5977dd8e3ef6ba8cd241506028887f0' },
  { f: 'b41-tishabav-rishon-jac.txt', r: 'tishabav', s: 'jac', bytes: 13945, last: 359, sha: 'e4d3fad7e43997ed63850d0c767038b257f78b714232ff0f68bf7bce7de07e8b' },
  { f: 'b41-tishabav-rishon-spiro.txt', r: 'tishabav', s: 'spiro', bytes: 14162, last: 366, sha: 'a17f0860095703aa18cdb12f539b03faabf7d1ce3006d1b0f5cdc93876223363' },
  { f: 'b41-tishabav-rishon-avery.txt', r: 'tishabav', s: 'avery', bytes: 14259, last: 369, sha: 'ee3cc17bbe618eb373832abb626598047fd9b57c1deff8ca2695242f35777c86' },
  { f: 'b41-tishabav-rishon-wei.txt', r: 'tishabav', s: 'wei', bytes: 14129, last: 365, sha: '6fa42c28dc12d83a6aec5c4550532db81aec8b5ab5219f6b178b1ce1c513b3a7' },
  { f: 'b41-tishabav-rishon-halab.txt', r: 'tishabav', s: 'halab', bytes: 12715, last: 322, sha: '712f9a1863d88b40af0e9ae7dba67a5fe7b73ee497ebbacbf3d37fb6d25aeb28' },
  { f: 'b41-tishabav-rishon-chabad.txt', r: 'tishabav', s: 'chabad', bytes: 14487, last: 376, sha: '817dd6b35dbde83ee8d4ee6a6d2d7eff6e95c3a9738e0768353f6dcc3993331d' },
  // README "PART A continued" (2026-12-06): Sh'mot Rishon (Exo 1:1–1:17, A-exo-tabs.png), four styles; Halab and Chabad
  // were not captured (the reference paused)
  { f: 'b41-exo-rishon-jac.txt', r: 'exo', s: 'jac', bytes: 27330, last: 705, sha: '8c607cd2f51f8c246e2f671a72f8d06c80b131c6f9ad9c6d5621f442dbb3e6c7' },
  { f: 'b41-exo-rishon-spiro.txt', r: 'exo', s: 'spiro', bytes: 27720, last: 718, sha: '33f506813944e39e3ab9f7cdcd1d618244e2fc32d815e408ab3eca0ad306f24f' },
  { f: 'b41-exo-rishon-avery.txt', r: 'exo', s: 'avery', bytes: 27718, last: 718, sha: '834742c01e5726e8878ca38f85f4a7b553aafd51144846583565784508ba1900' },
  { f: 'b41-exo-rishon-wei.txt', r: 'exo', s: 'wei', bytes: 27720, last: 718, sha: '8aaa4c2f46ef1c6e16367e7d4b83205322dd81d7a283f1db9e8391c156dea69f' },
];
const file = (c: Pick<Case, 'r' | 's'>) => CASES.find((x) => x.r === c.r && x.s === c.s)!.f;

const tab = (r: R) => {
  const t = tabParts(READING[r].o).find((x) => x.key === 'KOHEN')!;
  const l = tabRows(t, db);
  if ('error' in l) throw new Error(l.error);
  return { t, l, ...tabWords(l.rows, l.nMain, t.range.book) };
};
const styleOf = (r: R, s: S) => chosenStyle(styles, styleType(READING[r].o.type), STYLE[s])!;
const memo = new Map<string, string>();
/** Play to end of Aliyah from the Rishon tab's first word */
const run = (r: R, s: S) => {
  const k = `${r}|${s}`;
  if (!memo.has(k)) {
    const w = tab(r);
    const sp = playSpan({ kind: 'mode', mode: 'aliyah' }, { anchor: '0.0', focus: '0.0' }, w.groups, w.l.nMain);
    const res = readerChant(db, READING[r].o, 'KOHEN', {}, sp, styleOf(r, s), DEFAULT_PREFS);
    if ('error' in res) throw new Error(res.error);
    memo.set(k, res.chant.text);
  }
  return memo.get(k)!;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const byMark = (s: string) => new Map(splitMarks(s).marks.map((m) => [markNo(m), m]));

describe('b41: Rishon, six styles x three readings, byte for byte', () => {
  for (const c of CASES) {
    it(`positive control: ${file(c)} is the door's file (${c.bytes} B, marks 0–${c.last}); the tab, style and reading are the described ones`, () => {
      const g = golden(file(c)), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g)]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(styleOf(c.r, c.s).name).toBe(STYLE[c.s]);
      expect(READING[c.r].o.type).toBe('Torah');
      const rows = tab(c.r).l.rows;
      expect(`${rows[0].book} ${rows[0].chapter}:${rows[0].verse}-${rows.at(-1)!.chapter}:${rows.at(-1)!.verse}`).toBe(READING[c.r].span);
    });
    it(`BYTE GATE: ${STYLE[c.s]}, ${c.r} Rishon`, () => {
      const o = run(c.r, c.s), g = golden(file(c));
      expect(firstDiff(o, g)?.report ?? 'byte-identical').toBe('byte-identical');
      expect(o).toBe(g);
    });
  }
  it('red: each capture played in the next style of the list is not the golden (the gate depends on the style)', () => {
    const ss = Object.keys(STYLE) as S[];
    for (const c of CASES) {
      const other = ss[(ss.indexOf(c.s) + 1) % ss.length];
      expect(run(c.r, other) === golden(file(c)), file(c)).toBe(false);
    }
  });
});

describe('b41: R-GROUP-RANK4, mark by mark', () => {
  // the three rank-4 clauses inside a REVIA clause in Halab Gen 1:1–2:3; each sings MUNACH DEFAULT `^c8 c4` (c = 165 Hz),
  // not MUNACH TROPE_GROUP=REVIA `^e/8 e/6` (201 Hz, the stressed note 489)
  const SITES: Array<[string, number[], string[]]> = [
    ['1:21 W:/)"74T K.FL-NE74PE$ HA95/XAY.F74H05 before the PAZER HF75/ROME83&ET', [814, 815, 816, 817, 818, 819, 820, 821], [
      '[:index mark 814][V <0,165>AX<122,165> ]', '[:index mark 815][JH<10,>\'EY<652,165>T <0,165> ]',
      '[:index mark 816][K <0,165>O <326,165>L <0,165> ]', '[:index mark 817][N <0,165>\'EH<652,165> ]',
      '[:index mark 818][F <0,165>EH<652,165>SH<0,165> ]', '[:index mark 819][H <0,165>AH<326,165> ]',
      '[:index mark 820][CH<0,165>AH<326,165> ]', '[:index mark 821][YY<0,165>\'AH<652,165> ]']],
    ['1:25 WA/Y.A74(A& in the GERESH clause of HF/)F61REC', [992, 993, 994], [
      '[:index mark 992][V <0,165>AH<326,165> ]', '[:index mark 993][YY<0,165>\'AH<652,165> ]', '[:index mark 994][AL<0,165>AH<652,165>S <0,165> ]']],
    ['1:30 W.95/L:/KFL-XAY.A74T before the TELISHA_GEDOLA 14HF/)F44REC', [1345, 1346, 1347, 1348], [
      '[:index mark 1345][U <326,165>L <0,165> ]', '[:index mark 1346][CZ<0,165>O <326,165>L <0,165> ]',
      '[:index mark 1347][CH<0,165>AH<326,165> ]', '[:index mark 1348][YY<0,165>\'AH<652,165>T <0,165> ]']],
  ];
  for (const [what, ms, want] of SITES) it(`Halab Gen ${what}: MUNACH DEFAULT (165 Hz), not TROPE_GROUP=REVIA`, () => {
    const g = byMark(golden(file({ r: 'gen', s: 'halab' }))), o = byMark(run('gen', 'halab'));
    expect(ms.map((m) => g.get(m))).toEqual(want);
    expect(ms.map((m) => o.get(m))).toEqual(want);
  });
});
