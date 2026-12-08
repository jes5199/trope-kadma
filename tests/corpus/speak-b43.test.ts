// THE b43 GATE (reference batch 43, 2026-12-07: tt-handoff/shots/b43/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b43-*). TT6 6.0.422, baseline profile, a fresh launch for each capture, Play to end of Verse from
// the verse's first word (4: from w12) through the app's play path (playSpan → readerChant, DEFAULT_PREFS).
//   2   "Ashkenazic - Spiro": Kohelet 7:10 (Ch. 7 tab) marks 6609–6668; Shir haShirim 3:4 (Ch. 3 tab) marks 1625–1701
//       (mahpakh before pashta on one word: S4n, and R-MAHPAKH-SHEWA-STRESS)
//   3   "Ashkenazic - Spiro", the chapter tab clicked, from its first word: Kohelet 2:1 marks 891–939, Ruth 3:1 3048–3098
//       (a chapter's first unit, fresh start: R-EOC-CARRY)
//   4   Esther 4:5 from w12 MAH-Z.E73H (the default "Ashkenazic - Binder: No detours "): marks 4867–4875 (no H+maqaf+W
//       word exists; both "mah-" spoken [M AH], no H)
// Results (docs/OBSERVED.md "b43"): all five byte for byte with no code change.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { tokenizeVerse } from '../../src/core/notation/tokenize';
import { DEFAULT_PREFS, tabRows } from '../../src/ui/store';
import { playSpan, readerChant, tabWords } from '../../src/ui/readerPlay';
import { melodyFor, mahpakhShewaStress, prepareVerses, type MelodyTrace } from '../../src/core/melody/events';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const megillot = parseSedrot(readData('encodings/sedrot.xml')).find((r) => r.name === 'Megillot')!;
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const option = (name: string): SedrotOption => megillot.options.find((o) => o.name === name)!;
const QOH = option('Kohelet (Ecclesiastes)'), SOS = option('Shir HaShirim (Song of Songs)'), RUT = option('Megillat Ruth'),
  EST = option('Megillat Esther');
const SPIRO = 'Ashkenazic - Spiro', BINDER = 'Ashkenazic - Binder: No detours ';

type Case = { f: string; o: SedrotOption; tab: string; book: string; ch: number; v: number; w: number; style: string;
  bytes: number; first: number; last: number; sha: string };
const C2K: Case = { f: 'b43-koh7_10-spiro.txt', o: QOH, tab: 'R1.7', book: 'qoh', ch: 7, v: 10, w: 0, style: SPIRO, bytes: 2453,
  first: 6609, last: 6668, sha: '734fe81161d4b5fb641416586095df059310ac7cd8106f3fe4d8fb9e4c6e27e3' };
const C2S: Case = { f: 'b43-sos3_4-spiro.txt', o: SOS, tab: 'R1.3', book: 'sos', ch: 3, v: 4, w: 0, style: SPIRO, bytes: 3160,
  first: 1625, last: 1701, sha: '5d0892488012f3627562523e45bb7b4eedfcab35c02ad4b4bbd341d1da28a0c3' };
const C3K: Case = { f: 'b43-koh2_1-spiro-fresh.txt', o: QOH, tab: 'R1.2', book: 'qoh', ch: 2, v: 1, w: 0, style: SPIRO, bytes: 1997,
  first: 891, last: 939, sha: 'a0fc97bafd5948f43a22c6dbae0c723b73ff65f7b58f8e0de0bc87933647d780' };
const C3R: Case = { f: 'b43-rut3_1-spiro-fresh.txt', o: RUT, tab: 'R1.3', book: 'rut', ch: 3, v: 1, w: 0, style: SPIRO, bytes: 2137,
  first: 3048, last: 3098, sha: 'c5e48df529b99ebf852a52bebda8ddfe64144e9586b6d3d4032570a375b3e5f7' };
const C4: Case = { f: 'b43-est4_5w12-verse.txt', o: EST, tab: 'R1.4', book: 'est', ch: 4, v: 5, w: 11, style: BINDER, bytes: 492,
  first: 4867, last: 4875, sha: '3ade8feacbc5683ab9bb46acb5e330fc2ce43f4b344b1ef77372d687e4af5786' };
const CASES = [C2K, C2S, C3K, C3R, C4];

const tab = (c: Case) => {
  const t = tabParts(c.o).find((x) => x.key === c.tab)!;
  const l = tabRows(t, db);
  if ('error' in l) throw new Error(l.error);
  return { t, l, ...tabWords(l.rows, l.nMain, t.range.book) };
};
const at = (c: Case) => `${tab(c).l.rows.findIndex((r) => r.chapter === c.ch && r.verse === c.v)}.${c.w}`;
/** the style the baseline profile chants the option in (its TYPE's default), and the one asked for */
const styleOf = (c: Case, name: string | undefined = undefined) => chosenStyle(styles, styleType(c.o.type), name)!;
const run = (c: Case, style: Style = styleOf(c)) => {
  const w = tab(c), k = at(c);
  const sp = playSpan({ kind: 'mode', mode: 'verse' }, { anchor: k, focus: k }, w.groups, w.l.nMain);
  const r = readerChant(db, c.o, c.tab, {}, sp, style, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const marksOf = (s: string) => splitMarks(s).marks;
const byMark = (s: string) => new Map(marksOf(s).map((m) => [markNo(m), m]));
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';

describe('b43: the five captures', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks ${c.first}–${c.last}); the tab, default style and first word are the described ones`, () => {
      const g = golden(c.f), m = marksOf(g);
      expect([sha(g), Buffer.byteLength(g)]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([c.first, c.last, c.last - c.first + 1]);
      expect(styleOf(c).name).toBe(c.style); // the baseline profile: the TYPE's default style
      const r = tab(c).l.rows;
      expect(r.some((x) => x.book === c.book && x.chapter === c.ch && x.verse === c.v)).toBe(true);
      expect(tokenizeVerse(db.verse(c.book, c.ch, c.v)!.text).length).toBeGreaterThan(c.w);
    });
  }
  it('positive control: 4 starts at w12 MAH-Z.E73H (0-based 11), as the status bar (EST 4:5, TIPCHA) and the first mark `[M … AH …]` say', () => {
    const t = db.verse('est', 4, 5)!.text.trim().split(/\s+/);
    expect(t[11]).toBe('MAH-Z.E73H');
    expect(marksOf(golden(C4.f))[0]).toBe('[:index mark 4867][M <0,247>AH<326,247> ]');
  });
  for (const c of CASES) {
    it(`BYTE GATE: ${c.style}, ${c.f.replace(/^b43-|\.txt$/g, '')}`, () => {
      const o = run(c), g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
  }
  it('red: each capture in a neighbour style, or 4 from another word, is not the golden', () => {
    for (const c of [C2K, C2S, C3K, C3R]) expect(run(c, styleOf(c, 'Ashkenazic - Rosowsky/JTS')) === golden(c.f)).toBe(false);
    expect(run(C4, styleOf(C4, 'Ashkenazic - Spiro: No Detours')) === golden(C4.f)).toBe(false);
    expect(run({ ...C4, w: 10 }) === golden(C4.f)).toBe(false);
  });
}, 120000);

// ─────────────────────────── 2: mahpakh before pashta on one word, Spiro
describe('b43 2: S4n and R-MAHPAKH-SHEWA-STRESS (events.ts) on Qoh 7:10 $E70/HA/Y.FMIYM03 and Song 3:4 (AD-$E70/H:AB"Y)TIY/W03', () => {
  it('S4n: the mahpakh\'s SHE is unstressed (`SH EH`, no `\'`), its three notes then the pashta\'s; ours the same', () => {
    const W = { [C2K.f]: [6621, 6622, 6623, 6624, 6625, 6626], [C2S.f]: [1674, 1675, 1676, 1677, 1678, 1679] };
    const gk = byMark(golden(C2K.f)), gs = byMark(golden(C2S.f));
    expect(W[C2K.f].map((m) => gk.get(m))).toEqual(['[:index mark 6621][SH<0,247>EH<326,247>-] ', '[:index mark 6622][EH<326,220>-] ',
      '[:index mark 6623][EH<652,207> ]', '[:index mark 6624][H <0,207>AH<326,207> ]', '[:index mark 6625][YY<0,207>AH<326,207> ]',
      "[:index mark 6626][M <0,311>'IY<489,311>M <0,311> ]"]);
    expect(W[C2S.f].map((m) => gs.get(m))).toEqual(['[:index mark 1674][SH<0,247>EH<326,247>-] ', '[:index mark 1675][EH<326,220>-] ',
      '[:index mark 1676][EH<652,207> ]', '[:index mark 1677][H <0,207>A1<326,207> ]', '[:index mark 1678][V <0,207>EY<326,207>JH<10,> ]',
      "[:index mark 1679][T <0,311>'IY<489,311>Y V <0,311> ]"]);
    for (const c of [C2K, C2S]) {
      const o = byMark(run(c)), g = byMark(golden(c.f));
      expect(W[c.f].map((m) => o.get(m))).toEqual(W[c.f].map((m) => g.get(m)));
    }
  });
  // Neither word decides the rule. Counting the chataf as a shewa would fire it on 3:4 (stress TI → VEY), yet the
  // string stays byte-identical (tried by hand, 2026-12-07): in Spiro both readings sing the same notes there. 7:10 has
  // no shewa at all. The rule still rests on Qoh 1:7 w8 alone (and the b50 probe of it).
  it('R-MAHPAKH-SHEWA-STRESS does not fire on either word (no vocal shewa before the pashta\'s stress: 7:10 none, 3:4 a chataf HA1): consistent, not a second deciding word', () => {
    const fired: string[] = [], seen: string[] = [];
    for (const [b, ch, v] of [['qoh', 7, 10], ['sos', 3, 4]] as const) {
      const rows = [db.verse(b, ch, v)!];
      const tr: MelodyTrace = { units: [], selections: [], diag: [] };
      melodyFor(rows, styleOf(C2K), { voiceAdj: 0 }, tr);
      const vs = prepareVerses(rows);
      tr.units.forEach((u, i) => {
        const p = tr.units[i - 1];
        if (!p || p.code !== '70' || p.word !== u.word) return;
        const syls = vs[u.v].words[u.word].syllables;
        seen.push(`${b} ${ch}:${v} w${u.word + 1} ${u.name} ${syls.slice(u.syllables[0], u.stressSyl).map((s) => s.kind).join(',')}`);
        if (mahpakhShewaStress(syls, u, p) !== null) fired.push(`${b} ${ch}:${v} w${u.word + 1}`);
      });
    }
    expect(seen).toEqual(['qoh 7:10 w4 PASHTA full,full', 'sos 3:4 w12 PASHTA chatef,full']);
    expect(fired).toEqual([]);
  });
});

// ─────────────────────────── 3: a chapter's first unit from a fresh start
describe('b43 3: a chapter\'s first verse from a fresh start (R-EOC-CARRY)', () => {
  it('Ruth 3:1 from the Ch. 3 tab sings exactly what the whole-book Play (golden m5-6-ruth-default) sang there: no fresh-start effect', () => {
    const fresh = marksOf(golden(C3R.f)), book = byMark(golden('m5-6-ruth-default.txt'));
    expect(fresh.slice(0, -1)).toEqual(fresh.slice(0, -1).map((m) => book.get(markNo(m))));
    // the last mark differs only in what follows it (the string's end)
    expect(fresh.at(-1)!.startsWith(book.get(C3R.last)!.trimEnd())).toBe(true);
  });
});

// ─────────────────────────── 4: H before a maqaf
describe('b43 4: H before a maqaf', () => {
  it('no reading word has an H before a maqaf followed by a W sub-word (positive controls: maqaf + W, and H + maqaf, both exist)', () => {
    let hw = 0, xw = 0, h = 0;
    for (const r of db.verses) for (const w of tokenizeVerse(r.text)) {
      w.forEach((t, i) => {
        if (t.t !== 'maqaf') return;
        const before = w.slice(0, i).filter((x) => x.t === 'letter').at(-1);
        const after = w.slice(i + 1).find((x) => x.t === 'letter');
        if (!before || !after) return;
        if (before.t === 'letter' && before.ch === 'H') h++;
        if (after.t === 'letter' && after.ch === 'W') { xw++; if (before.t === 'letter' && before.ch === 'H') hw++; }
      });
    }
    expect(hw).toBe(0);
    expect(xw).toBeGreaterThan(10);
    expect(h).toBeGreaterThan(100);
  });
  it('Est 4:5 MAH-Z.E73H and W:/(AL-MAH-Z.E75H00: both "mah-" are [M AH] with no H, ours the same (marks 4867, 4873)', () => {
    const g = byMark(golden(C4.f)), o = byMark(run(C4));
    expect([g.get(4867), g.get(4873)]).toEqual(['[:index mark 4867][M <0,247>AH<326,247> ]', '[:index mark 4873][M <0,261>AH<326,261> ]']);
    expect([o.get(4867), o.get(4873)]).toEqual([g.get(4867), g.get(4873)]);
  });
});
