// THE b27 GATE (reference batch 27, 2026-12-07: tt-handoff/shots/b27/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b27-*). TT6 6.0.422, a fresh launch for each capture, Play to end of Aliyah from the tab's first word:
//   1a  "Ashkenazic - Hungarian", Chayei Sarah Shabbat, Chamishi (Gen 24:53–67) from 24:53 w1: marks 3859–4538
//   1b  "Ashkenazic - Propis", the same: 3893–4580
//   2   "Sephardic - Moses Gaster(Spanish-Portuguese)", B'reisheet Shabbat, Maftir (Gen 6:5–8) from 6:5 w1: 7407–7594
// Asked to settle FILL (bead tt-9i4; docs/M5-GATES.md b24 follow-ups): does a syllable no note reaches (Gen 24:67
// HF/)O33H:EL/FH03's chataf HE, between the DOUBLE_PASHTA and its PASHTA) sing the NEXT note's pitch timed as a k = 0
// upbeat, or for the PREVIOUS note's length? Through the app's play path (playSpan → readerChant, DEFAULT_PREFS).
// Results (docs/OBSERVED.md "b27 and b46"):
//   1b and 2 exact. 1a was exact but the mark numbers (R-HUNG-MARK-OFFSET, bead tt-zur6): every mark's body the reference's,
//   ours numbered 3 early. Settled by reference b42 (2026-12-07): R-GROUP-REVIA (units.ts, a REVIA head has no outer head;
//   found in Rosowsky, speak-b42) makes ours sing the 3 missing marks in Gen 23:1–24:52, and 1a is byte for byte.
//   FILL: both separate the two readings, and both are the k = 0 upbeat (R-FILL-PAST-STRESS, allocate.ts):
//   Hungarian (DOUBLE_PASHTA ^f8 C8, PASHTA AFTER=DOUBLE_PASHTA a8) HE `<489,233>`, not the previous length 326;
//   Propis (^f8 C6, then C4) HE `<978,277>`, not 489.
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
const option = (reading: string, name: string): SedrotOption => sedrot.find((r) => r.name === reading)!.options.find((o) => o.name === name)!;
const BRE = option("B'reisheet", 'Shabbat'), CHAYEI = option('Chayei Sarah', 'Shabbat');

type Case = { f: string; o: SedrotOption; tab: string; ch: number; v: number; style: string;
  bytes: number; first: number; last: number; sha: string; span: string };
const C1A: Case = { f: 'b27-1a-hungarian-gen24_53-67-play-to-end-of-aliyah.txt', o: CHAYEI, tab: 'CHAMISHI', ch: 24, v: 53, style: 'Ashkenazic - Hungarian',
  bytes: 27222, first: 3859, last: 4538, sha: 'a14b928c0e4310dc94d432a0c7ce9f5efadd7bfbb12e0811b16dc63302372e16', span: 'gen 24:53-24:67' };
const C1B: Case = { f: 'b27-1b-propis-gen24_53-67-play-to-end-of-aliyah.txt', o: CHAYEI, tab: 'CHAMISHI', ch: 24, v: 53, style: 'Ashkenazic - Propis',
  bytes: 27498, first: 3893, last: 4580, sha: 'e21f13010cc06507dc356f040af3cfe874c3061493e268399570b49f84b7186c', span: 'gen 24:53-24:67' };
const C2: Case = { f: 'b27-2-gaster-gen-maftir-from6_5-play-to-end-of-aliyah.txt', o: BRE, tab: 'MAFTIR', ch: 6, v: 5, style: 'Sephardic - Moses Gaster(Spanish-Portuguese)',
  bytes: 7529, first: 7407, last: 7594, sha: 'efdbfde458dc1a946fdc33d4f38f4f2467f2f0809f1daebc8a2fc00dc5c1f5f6', span: 'gen 6:5-6:8' };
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
  const sp = playSpan({ kind: 'mode', mode: 'aliyah' }, { anchor: k, focus: k }, w.groups, w.l.nMain);
  const r = readerChant(db, c.o, c.tab, {}, sp, style, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const marksOf = (s: string) => splitMarks(s).marks;
const byMark = (s: string) => new Map(marksOf(s).map((m) => [markNo(m), m]));
const renumber = (s: string, d: number) => s.replace(/\[:index mark (\d+)\]/g, (_, n) => `[:index mark ${Number(n) + d}]`);
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';

describe('b27: the three captures', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks ${c.first}–${c.last}); the tab, style and first word are the described ones`, () => {
      const g = golden(c.f), m = marksOf(g);
      expect([sha(g), Buffer.byteLength(g)]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([c.first, c.last, c.last - c.first + 1]);
      expect(styleOf(c).name).toBe(c.style);
      const r = tab(c).l.rows;
      expect(`${r[0].book} ${r[0].chapter}:${r[0].verse}-${r.at(-1)!.chapter}:${r.at(-1)!.verse}`).toBe(c.span);
      expect(at(c)).toBe('0.0');
    });
  }
  for (const c of CASES) {
    it(`BYTE GATE: ${c.style}, ${c.f.replace(/^b27-|\.txt$/g, '')}`, () => {
      const o = run(c), g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
  }
  it('red: each byte-gated capture played in a neighbour style, or from a later verse, is not the golden', () => {
    expect(run(C1B, chosenStyle(styles, 'Torah', 'Ashkenazic - Hungarian')!) === golden(C1B.f)).toBe(false);
    expect(run(C1A, chosenStyle(styles, 'Torah', 'Ashkenazic - Hungarian - Mod 1')!) === golden(C1A.f)).toBe(false);
    expect(run(C2, chosenStyle(styles, 'Torah', 'Sephardic - Moroccan - Casablanca')!) === golden(C2.f)).toBe(false);
    expect(firstDiff(run(C2, styleOf(C2), 6), golden(C2.f))?.mark).toBe(0);
  });
  it('b27 2 contains b44 2a and 2b (Gaster, Play to end of Verse from 6:5 and 6:7) mark for mark (the call\'s closing spaces aside)', () => {
    const g = byMark(golden(C2.f));
    for (const f of ['b44-2a-gaster-gen6_5-play-to-end-of-verse.txt', 'b44-2b-gaster-gen6_7-play-to-end-of-verse.txt']) {
      const v = marksOf(golden(f)).map((m) => m.replace(/\s*\[JH\]\s*$/, '').trimEnd());
      expect(v.map((m) => g.get(markNo(m))?.trimEnd())).toEqual(v);
    }
  });
}, 120000);

describe('b27 FILL (tt-9i4): Gen 24:67 HF/)O33H:EL/FH03, the chataf HE between the DOUBLE_PASHTA and its PASHTA', () => {
  // [golden mark of HE, the golden HE, what "the previous note's length" would sing]
  const FILL: Array<[Case, number, string, string]> = [
    [C1A, 4484, '[:index mark 4484][H <0,233>E1<489,233> ]', '[:index mark 4484][H <0,233>E1<326,233> ]'],
    [C1B, 4524, '[:index mark 4524][H <0,277>E1<978,277> ]', '[:index mark 4524][H <0,277>E1<489,277> ]'],
  ];
  it('the door sings the NEXT note (PASHTA AFTER=DOUBLE_PASHTA a8 / C4) timed as a k = 0 upbeat (Round(d × 4/5): 8 → 6 e., 4 → 3 q.), not the previous note\'s length (C8 326, C6 489)', () => {
    for (const [c, m, gold, prevLen] of FILL) {
      const g = byMark(golden(c.f));
      expect(g.get(m)).toBe(gold);
      expect(g.get(m)).not.toBe(prevLen);
      // the previous syllable 'O sings the length the alternative would copy
      expect(g.get(m - 1)).toMatch(c === C1A ? /'O <326,277>/ : /'O <489,277>/);
    }
  });
  it('ours sings both as the door', () => {
    const h = byMark(run(C1A)), p = byMark(run(C1B));
    expect(h.get(4484)).toBe(FILL[0][2]);
    expect(p.get(4524)).toBe(FILL[1][2]);
  });
});

// R-HUNG-MARK-OFFSET (pinned here until 2026-12-07 as a RATCHET, ours renumbered by +3, and an it.fails byte gate) is
// settled by R-GROUP-REVIA (reference b42, speak-b42): with that rule out, ours is again numbered 3 early (first mark 3856).
