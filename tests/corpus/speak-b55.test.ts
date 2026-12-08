// THE b55 GATE (reference batch 55, 2026-12-08: tt-handoff/shots/b55/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b55-*). TT6 6.0.422, baseline profile, a fresh launch for each capture, default accent.
// B'har+B'chukotai (9-May-2026) > "Shabbat" (annual), the Maftir tab (sedrot.xml Standard MAFTIR="LEV27:32-27:34"),
// 27:32 w1 clicked, Play (with options) > Play to end of Aliyah: the end of Leviticus (END_OF_BOOK) in seven Torah
// melodies. The mark numbers continue from the reading's start (the call keeps absolute numbers: core/speak/playFrom.ts):
//   1 Ashkenazic - Binder Mod 2   6,277 B  marks 6875–7029     5 Ashkenazic - Chabad                   7,089 B  7214–7392
//   2 Ashkenazic - Weisberg       6,347 B  marks 7113–7269     6 Ashkenazic - Landau                   6,651 B  7169–7334
//   3 Ashkenazic - Spiro          6,449 B  marks 7115–7274     7 Sephardic - Syrian - Halab (Aleppo)   5,874 B  6082–6224
//   4 Ashkenazic - J.Jacobson     6,218 B  marks 6974–7126
// Each has 3 verse ends. Through the app's play path (playSpan → readerChant, DEFAULT_PREFS). Results (docs/OBSERVED.md
// "reference batch 55"): the six Ashkenazic byte for byte at the first run, no change. Halab was red: every mark of Lev
// 27:32–34 one number early (ours 6081–6222) and, renumbered, 27:34 B.:/HA73R (TIPCHA before the book's last silluq)
// sung with TROPE_GROUP="SOF_PASUK" `^c d4` where the reference sings DEFAULT `^e/ c8 d4` (one mark more; the same tipcha in
// Sh'vi'i's own 27:34, earlier in the reading, is the missing number). R-GROUP-BOOK (melody/context.ts) fixes both.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, melodyOptsFor, styleType } from '../../src/core/melody/styles';
import { melodyFor, type MelodyTrace } from '../../src/core/melody/events';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { DEFAULT_PREFS, tabRows } from '../../src/ui/store';
import { playSpan, readerChant, tabWords } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const O: SedrotOption = sedrot.find((r) => r.name === "B'har+B'chukotai")!.options.find((o) => o.type === 'Torah' && o.name === 'Shabbat')!;

type Case = { k: string; f: string; style: string; bytes: number; first: number; last: number; sha: string };
const CASES: Case[] = [
  { k: 'bindermod2', f: 'b55-lev27-bindermod2.txt', style: 'Ashkenazic - Binder Mod 2', bytes: 6277, first: 6875, last: 7029, sha: '646d9e5ccc2d8c049a50e764c71431417c22ed86fa87d56eea45380fc3737161' },
  { k: 'weisberg', f: 'b55-lev27-weisberg.txt', style: 'Ashkenazic - Weisberg', bytes: 6347, first: 7113, last: 7269, sha: '04254e7fb7b1188b6e66159f5421f0e208445d9d222f11bf059c4582af3c7361' },
  { k: 'spiro', f: 'b55-lev27-spiro.txt', style: 'Ashkenazic - Spiro', bytes: 6449, first: 7115, last: 7274, sha: '6861832f2d189fd1e832547b42838e94a728bec6c1ca45f4c0a2bc7a7caf3777' },
  { k: 'jjacobson', f: 'b55-lev27-jjacobson.txt', style: 'Ashkenazic - J.Jacobson', bytes: 6218, first: 6974, last: 7126, sha: 'a9156dddd0866a755b76e00d10c59ce167814245a849312563b019b5fe36e6d0' },
  { k: 'chabad', f: 'b55-lev27-chabad.txt', style: 'Ashkenazic - Chabad', bytes: 7089, first: 7214, last: 7392, sha: 'd27d0473b02dbbcc4513af6dd6d260c0683280aa29b658cf1d300c9527f5e050' },
  { k: 'landau', f: 'b55-lev27-landau.txt', style: 'Ashkenazic - Landau', bytes: 6651, first: 7169, last: 7334, sha: '5a59252ab28b360268dd2f56622baab91ffef6f5398bb4a55445748d4911bdfd' },
  { k: 'halab', f: 'b55-lev27-halab.txt', style: 'Sephardic - Syrian - Halab (Aleppo)', bytes: 5874, first: 6082, last: 6224, sha: '864b3bf4ee42115fb9a90d27af63dcea701392289ac9f7c5d5c720b287dc4191' },
];
const file = (c: Case) => c.f;
const styleOf = (name: string) => chosenStyle(styles, styleType(O.type), name)!;
const tab = () => {
  const t = tabParts(O).find((x) => x.key === 'MAFTIR')!;
  const l = tabRows(t, db);
  if ('error' in l) throw new Error(l.error);
  return { t, l, ...tabWords(l.rows, l.nMain, t.range.book) };
};
const run = (style: Style) => {
  const w = tab();
  const sp = playSpan({ kind: 'mode', mode: 'aliyah' }, { anchor: '0.0', focus: '0.0' }, w.groups, w.l.nMain);
  const r = readerChant(db, O, 'MAFTIR', {}, sp, style, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const byMark = (s: string) => new Map(splitMarks(s).marks.map((m) => [markNo(m), m]));
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';

describe("b55: Lev 27:32–34 (B'har+B'chukotai Maftir), the end of Leviticus, in seven Torah melodies", () => {
  it('positive control: the tab is MAFTIR LEV27:32-27:34 (3 verses), the reading\'s last; its first word is 0.0', () => {
    expect(tabParts(O).map((t) => t.key)).toEqual(['KOHEN', 'LEVI', 'SHLISHI', 'REVII', 'CHAMISHI', 'SHISHI', 'SHVII', 'MAFTIR']);
    expect(tab().l.rows.map((x) => `${x.book} ${x.chapter}:${x.verse}`)).toEqual(['lev 27:32', 'lev 27:33', 'lev 27:34']);
  });
  for (const c of CASES) {
    it(`positive control: ${file(c)} is the door's file (${c.bytes} B, marks ${c.first}–${c.last}); the style is the one named`, () => {
      const g = golden(file(c)), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g)]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([c.first, c.last, c.last - c.first + 1]);
      expect(styleOf(c.style).name.trim()).toBe(c.style);
    });
  }
  it('positive control: the seven goldens are seven different strings', () => {
    expect(new Set(CASES.map((c) => golden(file(c)))).size).toBe(7);
  });
  for (const c of CASES) {
    it(`BYTE GATE: ${c.style}`, () => {
      const o = run(styleOf(c.style)), g = golden(file(c));
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
  }
  it('red: each golden against a neighbour style is not byte-identical (Binder Mod 2 ≠ Avery/Binder - Mod 2; Landau ≠ Schubert; Weisberg ≠ Spiro)', () => {
    const pairs: Array<[string, string]> = [['bindermod2', 'Ashkenazic - Avery/Binder - Mod 2'], ['landau', 'Ashkenazic - Schubert'],
      ['weisberg', 'Ashkenazic - Spiro'], ['halab', 'Sephardic - Moroccan - Casablanca'], ['jjacobson', 'Ashkenazic - Common Melody']];
    for (const [k, other] of pairs) expect(run(styleOf(other)) === golden(file(CASES.find((c) => c.k === k)!)), `${k} vs ${other}`).toBe(false);
  });
});

describe('b55 R-GROUP-BOOK: Halab, Lev 27:34 B.:/HA73R (TIPCHA before the book\'s last silluq)', () => {
  const H = CASES.find((c) => c.k === 'halab')!;
  it('the door sings TIPCHA DEFAULT `^e/ c8 d4` (3 marks), not TROPE_GROUP="SOF_PASUK" `^c d4` (2 marks, what ours sang)', () => {
    const g = byMark(golden(file(H)));
    expect([6209, 6210, 6211].map((n) => g.get(n))).toEqual([
      '[:index mark 6209][B <0,201>AX<122,201> ]', "[:index mark 6210][H <0,165>'AH<326,165>-] ", "[:index mark 6211]['AH<652,185>R <0,185> ]"]);
    // positive control: the earlier verses' tipchas before the silluq sing the SOF_PASUK context (the byte gate holds)
    const o = byMark(run(styleOf(H.style)));
    expect([6209, 6210, 6211].map((n) => o.get(n))).toEqual([6209, 6210, 6211].map((n) => g.get(n)));
  });
});

// Which END_OF_BOOK contexts the gate verified (the request: "check which fire").
describe('b55: the END_OF_BOOK contexts selected in Lev 27:34, as the byte gate verifies them', () => {
  const rows = [32, 33, 34].map((v) => db.verse('lev', 27, v)!);
  const sel = (name: string) => {
    const tr: MelodyTrace = { units: [], selections: [], diag: [] };
    melodyFor(rows, styleOf(name), { ...melodyOptsFor({ voiceAdj: 0 as const }, 'Torah'), endOfAliyah: true, endOfBook: true }, tr);
    return tr.units.flatMap((u, i) => (u.verse.verse === 34 && u.flags.endOfBook
      ? [`${u.name} ${Object.entries(tr.selections[i]?.context.attrs ?? {}).map(([a, v]) => `${a}=${v}`).join(' ')}`] : []));
  };
  const WANT: Record<string, string[]> = {
    'Ashkenazic - Binder Mod 2': ['TIPCHA END_OF_BOOK=TRUE', 'SILLUQ AFTER=TIPCHA END_OF_BOOK=TRUE'],
    'Ashkenazic - Weisberg': ['TIPCHA END_OF_BOOK=TRUE', 'SILLUQ END_OF_BOOK=TRUE'],
    'Ashkenazic - Spiro': ['TIPCHA END_OF_BOOK=TRUE', 'SILLUQ END_OF_BOOK=TRUE'],
    'Ashkenazic - J.Jacobson': ['TIPCHA END_OF_BOOK=TRUE', 'SILLUQ END_OF_BOOK=TRUE'],
    'Ashkenazic - Chabad': ['TIPCHA END_OF_BOOK=TRUE', 'SILLUQ END_OF_BOOK=TRUE'],
    'Ashkenazic - Landau': ['TIPCHA END_OF_BOOK=TRUE', 'SILLUQ AFTER=TIPCHA END_OF_BOOK=TRUE'],
    // Halab has END_OF_BOOK on SILLUQ only (its notes = its END_OF_ALIYAH's); its TIPCHA falls to DEFAULT (R-GROUP-BOOK)
    'Sephardic - Syrian - Halab (Aleppo)': ['TIPCHA DEFAULT=TRUE', 'SILLUQ END_OF_BOOK=TRUE'],
  };
  it.each(Object.keys(WANT))('%s', (name) => {
    const got = sel(name);
    console.log(`${name}: ${got.join('; ')}`);
    expect(got).toEqual(WANT[name]);
  });
});
