// THE b56 GATE (reference batch 56, 2026-12-08: tt-handoff/shots/b56/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b56-*). TT6 6.0.422, baseline profile, a fresh launch for each capture, default accent. The
// melody was set on the launch reading (B'reisheet) first, then the reading opened from the picker.
// A. Numbers. No standalone Masei row in 2026/2027: Mattot+Masei (11-Jul-2026) > "Shabbat" (annual), the Maftir tab
//    (sedrot.xml Standard, Num 36:11-36:13), 36:11 w1, Play to end of Aliyah (3 verse ends each):
//      1 Ashkenazic - Spiro                              7,193 B  marks 11939–12113
//      1 Ashkenazic - Chabad                             7,818 B  marks 12172–12364
//      1 Sephardic - Moses Gaster(Spanish-Portuguese)    7,159 B  marks 11803–11976
//    4 Common Melody, the Shishi tab (Num 34:16-35:8), 35:5 w1, Play to end of Verse: 5,361 B, marks 9553–9686
//      (the Torah's only YERACH BEN YOMO + KARNEI PARAH pair, w4-w5).
// B. Exodus. P'kudei (13-Mar-2027) > "Shabbat", the Maftir tab (Exo 40:34-40:38), 40:34 w1, Play to end of Aliyah:
//    5 Sephardic - Yerushalmi                            10,057 B marks 5755–6012, 5 verse ends.
// The mark numbers continue from the reading's start (the call keeps absolute numbers: core/speak/playFrom.ts).
// Through the app's play path (playSpan → readerChant, DEFAULT_PREFS). Results: docs/OBSERVED.md "reference batch 56".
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
const opt = (row: string): SedrotOption => sedrot.find((r) => r.name === row)!.options.find((o) => o.type === 'Torah' && o.name === 'Shabbat')!;
const NUM = opt('Mattot+Masei'), EXO = opt("P'kudei");

type Case = {
  k: string; f: string; o: SedrotOption; tabKey: string; mode: 'aliyah' | 'verse'; row: number; style: string;
  bytes: number; first: number; last: number; ends: number; sha: string;
};
const CASES: Case[] = [
  { k: 'num36-spiro', f: 'b56-num36-spiro.txt', o: NUM, tabKey: 'MAFTIR', mode: 'aliyah', row: 0, style: 'Ashkenazic - Spiro', bytes: 7193, first: 11939, last: 12113, ends: 3, sha: 'e28d4dbf3f5cd98d1fc1c384a2b09de7a4ac4b97c531edb4f434fdede64d0d10' },
  { k: 'num36-chabad', f: 'b56-num36-chabad.txt', o: NUM, tabKey: 'MAFTIR', mode: 'aliyah', row: 0, style: 'Ashkenazic - Chabad', bytes: 7818, first: 12172, last: 12364, ends: 3, sha: 'c5ccec403084df8289d78549c0bb51bb92a3d54a3a69109df311ddf157beca3c' },
  { k: 'num36-gaster', f: 'b56-num36-gaster.txt', o: NUM, tabKey: 'MAFTIR', mode: 'aliyah', row: 0, style: 'Sephardic - Moses Gaster(Spanish-Portuguese)', bytes: 7159, first: 11803, last: 11976, ends: 3, sha: '735a864940f956ed921ee048d39963255f27de8b6f51e321e1047708de2eec7b' },
  // Shishi = Num 34:16-35:8: 34:16..29 are rows 0..13, 35:5 is row 18
  { k: 'num35_5-common', f: 'b56-num35_5-common.txt', o: NUM, tabKey: 'SHISHI', mode: 'verse', row: 18, style: 'Ashkenazic - Common Melody', bytes: 5361, first: 9553, last: 9686, ends: 1, sha: '0497fe4008ee1e73ecde587bbb5d04dba7503152ddfd11827502bad94e55cabf' },
  { k: 'exo40-yerushalmi', f: 'b56-exo40-yerushalmi.txt', o: EXO, tabKey: 'MAFTIR', mode: 'aliyah', row: 0, style: 'Sephardic - Yerushalmi', bytes: 10057, first: 5755, last: 6012, ends: 5, sha: 'b26ab389e384cba82b3b9f54c0845ebdb5546c972abc35ed07861a91df81a95a' },
];
const styleOf = (o: SedrotOption, name: string) => chosenStyle(styles, styleType(o.type), name)!;
const tab = (c: Case) => {
  const t = tabParts(c.o).find((x) => x.key === c.tabKey)!;
  const l = tabRows(t, db);
  if ('error' in l) throw new Error(l.error);
  return { t, l, ...tabWords(l.rows, l.nMain, t.range.book) };
};
const run = (c: Case, style: Style = styleOf(c.o, c.style)) => {
  const w = tab(c), at = `${c.row}.0`;
  const sp = playSpan({ kind: 'mode', mode: c.mode }, { anchor: at, focus: at }, w.groups, w.l.nMain);
  const r = readerChant(db, c.o, c.tabKey, {}, sp, style, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
const verseEnds = (s: string) => (s.match(/\d>\.\]/g) ?? []).length;

describe('b56: Num 36:11–13 (Mattot+Masei Maftir) and Exo 40:34–38 (P\'kudei Maftir), the ends of Numbers and Exodus', () => {
  it('positive control: the tabs hold the verses the README names', () => {
    const rows = (c: Case) => tab(c).l.rows.map((x) => `${x.book} ${x.chapter}:${x.verse}`);
    expect(rows(CASES[0])).toEqual(['num 36:11', 'num 36:12', 'num 36:13']);
    expect(rows(CASES[4])).toEqual(['exo 40:34', 'exo 40:35', 'exo 40:36', 'exo 40:37', 'exo 40:38']);
    const sh = rows(CASES[3]);
    expect([sh[0], sh[18], sh[sh.length - 1]]).toEqual(['num 34:16', 'num 35:5', 'num 35:8']);
  });
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks ${c.first}–${c.last}); the style is the one named`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g)]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([c.first, c.last, c.last - c.first + 1]);
      expect(verseEnds(g)).toBe(c.ends);
      expect(styleOf(c.o, c.style).name.trim()).toBe(c.style);
    });
  }
  it('positive control: the five goldens are five different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(5);
  });
  for (const c of CASES) {
    it(`BYTE GATE: ${c.k} (${c.style})`, () => {
      const o = run(c), g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
  }
  it('red: a golden against a neighbour style is not byte-identical', () => {
    const pairs: Array<[string, string]> = [['num36-spiro', 'Ashkenazic - Weisberg'], ['num36-chabad', 'Ashkenazic - Spiro'],
      ['num36-gaster', 'Sephardic - Yerushalmi'], ['exo40-yerushalmi', 'Sephardic - Moses Gaster(Spanish-Portuguese)'],
      ['num35_5-common', 'Ashkenazic - J.Jacobson']];
    for (const [k, other] of pairs) {
      const c = CASES.find((x) => x.k === k)!;
      expect(run(c, styleOf(c.o, other)) === golden(c.f), `${k} vs ${other}`).toBe(false);
    }
  });
});
