// THE b46 GATE (reference batch 46, 2026-12-07: tt-handoff/shots/b46/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b46-*). TT6 6.0.422, a fresh launch for each capture:
//   1a  "Ashkenazic - J.Jacobson", B'reisheet Shabbat, Play to end of Verse from Gen 3:21 w1: marks 4061–4100
//   1b  the same from Gen 4:3 w1: 4407–4446
//   2   "Sephardic - Moroccan - Casablanca", B'reisheet Shabbat, Rishon (Gen 1:1–2:3), Play to end of Aliyah from 1:1 w1: 0–1917
// Asked to test R-GROUP-RANK4 (units.ts: a rank-4 head has no outer head) beyond Halab (reference b41). Through the app's
// play path (playSpan → readerChant, DEFAULT_PREFS). All three byte for byte on arrival (docs/OBSERVED.md "b27 and b46"):
//   2: R-GROUP-RANK4 holds in a second Sephardic style: the conjunctives of a rank-4 clause inside a REVIA clause sing
//      MUNACH DEFAULT (e-, 196 Hz), not TROPE_GROUP="REVIA" (Gen 1:21 marks 987–994, 1:25 1212–1214, 1:30 1656–1659);
//      R-GROUP-RANK4 out: red at mark 987. Its Rishon is m519's (every tab, Play from 1:1) mark for mark.
//   1a/1b do NOT test R-GROUP-RANK4: J.Jacobson's TROPE_GROUP="TEVIR" KADMA context also needs BEFORE="MERCHA", and the
//      KADMA at 3:21 is before an AZLA (BEFORE="AZLA" sings), at 4:3 before a GERESH (DEFAULT sings). Both captures are
//      green with R-GROUP-RANK4 taken out. 3:21 closes Shlishi: it gates END_OF_ALIYAH under Play to end of Verse.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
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
const BRE = sedrot.find((r) => r.name === "B'reisheet")!.options.find((o) => o.name === 'Shabbat')!;
const JAC = 'Ashkenazic - J.Jacobson', CASA = 'Sephardic - Moroccan - Casablanca';

type Case = { f: string; o: SedrotOption; tab: string; ch: number; v: number; mode: 'verse' | 'aliyah'; style: string;
  bytes: number; first: number; last: number; sha: string; span: string };
const C1A: Case = { f: 'b46-1a-jacobson-gen3_21-play-to-end-of-verse.txt', o: BRE, tab: 'SHLISHI', ch: 3, v: 21, mode: 'verse', style: JAC,
  bytes: 1730, first: 4061, last: 4100, sha: 'c4447af0dff65d443d0c17877113397a5fe04c3529f896cc620f2bbb139422bb', span: 'gen 2:20-3:21' };
const C1B: Case = { f: 'b46-1b-jacobson-gen4_3-play-to-end-of-verse.txt', o: BRE, tab: 'REVII', ch: 4, v: 3, mode: 'verse', style: JAC,
  bytes: 1716, first: 4407, last: 4446, sha: '2e7d7591166a15f0b1103081116885f94ce90ff2871f988271bb47cabfb55bfd', span: 'gen 3:22-4:18' };
const C2: Case = { f: 'b46-2-casablanca-gen-rishon-play-to-end-of-aliyah.txt', o: BRE, tab: 'KOHEN', ch: 1, v: 1, mode: 'aliyah', style: CASA,
  bytes: 74239, first: 0, last: 1917, sha: '44c28156f264320bda5dee0297a7df9be341435db1d0a6c6e6db37450db31a6f', span: 'gen 1:1-2:3' };
const CASES = [C1A, C1B, C2];

const tab = (c: Case) => {
  const t = tabParts(c.o).find((x) => x.key === c.tab)!;
  const l = tabRows(t, db);
  if ('error' in l) throw new Error(l.error);
  return { t, l, ...tabWords(l.rows, l.nMain, t.range.book) };
};
const at = (c: Case, v = c.v) => `${tab(c).l.rows.findIndex((r) => r.chapter === c.ch && r.verse === v)}.0`;
const styleOf = (c: Case) => chosenStyle(styles, styleType(c.o.type), c.style)!;
const run = (c: Case, style: Style = styleOf(c), v = c.v) => {
  const w = tab(c), k = at(c, v);
  const sp = playSpan({ kind: 'mode', mode: c.mode }, { anchor: k, focus: k }, w.groups, w.l.nMain);
  const r = readerChant(db, c.o, c.tab, {}, sp, style, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const marksOf = (s: string) => splitMarks(s).marks;
const byMark = (s: string) => new Map(marksOf(s).map((m) => [markNo(m), m]));
const hzOf = (m: string) => [...m.matchAll(/<\d+,(\d+)>/g)].map((x) => Number(x[1]));
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

describe('b46: the three captures, byte for byte', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks ${c.first}–${c.last}); the tab, style and first word are the described ones`, () => {
      const g = golden(c.f), m = marksOf(g);
      expect([sha(g), Buffer.byteLength(g)]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([c.first, c.last, c.last - c.first + 1]);
      expect(styleOf(c).name).toBe(c.style);
      const r = tab(c).l.rows;
      expect(`${r[0].book} ${r[0].chapter}:${r[0].verse}-${r.at(-1)!.chapter}:${r.at(-1)!.verse}`).toBe(c.span);
      expect(Number(at(c).split('.')[0])).toBeGreaterThanOrEqual(0);
    });
    it(`BYTE GATE: ${c.style}, ${c.f.replace(/^b46-|\.txt$/g, '')}`, () => {
      const o = run(c), g = golden(c.f);
      expect(firstDiff(o, g)?.report ?? 'byte-identical').toBe('byte-identical');
      expect(o).toBe(g);
    });
  }
  it('red: the wrong verse, or a neighbour style, is not the golden', () => {
    expect(firstDiff(run(C1A, styleOf(C1A), 20), golden(C1A.f))?.mark).toBe(0);
    expect(firstDiff(run(C1B, styleOf(C1B), 4), golden(C1B.f))?.mark).toBe(0);
    expect(run(C1A, chosenStyle(styles, 'Torah', 'Ashkenazic - Jacobson')!) === golden(C1A.f)).toBe(false);
    expect(run(C2, chosenStyle(styles, 'Torah', 'Sephardic - Syrian - Halab (Aleppo)')!) === golden(C2.f)).toBe(false);
  });
}, 120000);

describe('b46 2: R-GROUP-RANK4 in Moroccan Casablanca (as Halab, door b41)', () => {
  // the conjunctives of a rank-4 clause (PAZER 1:21, GERESH 1:25, TELISHA_GEDOLA 1:30) inside a REVIA clause
  const PLAIN = [...range(987, 994), ...range(1212, 1214), ...range(1656, 1659)];
  it('they sing MUNACH DEFAULT (every note e-, 196 Hz), not TROPE_GROUP="REVIA" (its first note 147 Hz, as 1:30 RO/MEYS, a munach of the REVIA clause itself, marks 1696–1697)', () => {
    const g = byMark(golden(C2.f));
    for (const m of PLAIN) expect([m, hzOf(g.get(m)!).every((h) => h === 196)]).toEqual([m, true]);
    expect(g.get(1696)).toBe('[:index mark 1696][R <0,147>O <326,147> ]');
    expect(g.get(1697)).toBe("[:index mark 1697][M <0,196>'EY<326,196>S <0,196> ]");
    const o = byMark(run(C2));
    expect([...PLAIN, 1696, 1697].map((m) => o.get(m))).toEqual([...PLAIN, 1696, 1697].map((m) => g.get(m)));
  });
  it('the style has both contexts (MUNACH TROPE_GROUP="REVIA" before the DEFAULT\'s use, so only the rule keeps it from these words)', () => {
    const ctx = styleOf(C2).tropes.get('MUNACH')!.contexts.map((c) => c.attrs);
    expect(ctx.some((a) => a.TROPE_GROUP === 'REVIA')).toBe(true);
    expect(ctx.some((a) => a.DEFAULT === 'TRUE')).toBe(true);
  });
  it('Rishon is m519\'s (Casablanca, every tab ticked, Play from 1:1) mark for mark, header included: two captures, one string', () => {
    const g = golden(C2.f), m = golden('m519-casablanca-rising-on.txt');
    expect(g.slice(0, g.indexOf('[:index mark 0]'))).toBe(m.slice(0, m.indexOf('[:index mark 0]')));
    const gm = marksOf(g).map((x) => x.replace(/\s*\[JH\]\s*$/, '').trimEnd());
    expect(marksOf(m).slice(0, gm.length).map((x) => x.trimEnd())).toEqual(gm);
  });
});

describe('b46 1: J.Jacobson Gen 3:21 and 4:3 (R-GROUP-RANK4 not reached)', () => {
  it('the style\'s TROPE_GROUP="TEVIR" KADMA context also needs BEFORE="MERCHA": neither KADMA here is before a MERCHA', () => {
    const k = styleOf(C1A).tropes.get('KADMA')!.contexts.map((c) => c.attrs);
    expect(k.filter((a) => a.TROPE_GROUP === 'TEVIR')).toEqual([{ TROPE_GROUP: 'TEVIR', BEFORE: 'MERCHA' }]);
  });
  it('3:21 YHWH63 before the AZLA ):ELOHI61YM sings KADMA BEFORE="AZLA" `^c8 f4`; 4:3 before the GERESH sings KADMA DEFAULT `^f8 a4`', () => {
    const a = byMark(golden(C1A.f)), b = byMark(golden(C1B.f));
    expect([4067, 4068, 4069].map((m) => a.get(m))).toEqual(['[:index mark 4067][AL<0,138>A1<326,138> ]', '[:index mark 4068][D <0,138>O <326,138> ]',
      "[:index mark 4069][N <0,185>'AH<652,185>Y <0,185> ]"]);
    expect([4417, 4418, 4419].map((m) => b.get(m))).toEqual(['[:index mark 4417][V <0,185>AH<326,185> ]', '[:index mark 4418][YY<0,185>AH<326,185> ]',
      "[:index mark 4419][V <0,233>'EY<652,233>JH<10,> ]"]);
    const oa = byMark(run(C1A)), ob = byMark(run(C1B));
    expect([4067, 4068, 4069].map((m) => oa.get(m))).toEqual([4067, 4068, 4069].map((m) => a.get(m)));
    expect([4417, 4418, 4419].map((m) => ob.get(m))).toEqual([4417, 4418, 4419].map((m) => b.get(m)));
  });
});
