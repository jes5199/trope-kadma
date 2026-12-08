// THE b36 GATE (reference batch 36, Psalms residuals, bead tt-6at; tt-handoff/shots/b36/README.txt, SHA256SUMS verified; copies
// in tests/fixtures/golden/b36-*). TT6 6.0.422, a fresh launch for each capture. Through the app's play path
// (playSpan → readerChant, DEFAULT_PREFS).
//   1-3  Tehillim by Chapter, Chapter 49 / 63 / 68, the default "Sephardic - Syrian", toolbar Play from 1:1 w1 (the whole
//        chapter): Ps 49 marks 0–542, Ps 63 0–340, Ps 68 0–1186
//   4    Lech L'cha "Haftarah" (Isa 40:27–41:16, the default "Ashkenazic - Common Melody"), Play to end of Aliyah from 40:27
//        w1: marks 0–917
// (item 5, the status bar on Ps 35:14: tests/unit/status-b36.test.ts)
// Results: docs/OBSERVED.md "reference batch 36". 1, 2 and 4 are byte for byte; 3 is byte for byte but for two verses, pinned
// below (68:21 R-DIVINE-PREFIX-DOUBLE; 68:36 was R-PSALM-EMPTY-SYL's until R-GAP-SYLLABLE, reference b53 5c) with the exact
// diffs and an it.fails.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { firstDiff, splitMarks, verseSegments } from '../../src/core/speak/golden';
import { parseSpeak } from '../../src/core/speak/parse';
import { tokenizeVerse, mugrashLetter } from '../../src/core/notation/tokenize';
import { joinMaqafWords } from '../../src/core/melody/units';
import { DEFAULT_PREFS, tabRows } from '../../src/ui/store';
import { playSpan, readerChant, tabWords, type PlayRequest } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const options = sedrot.flatMap((r) => r.options);
const psalm = (n: number) => options.find((o) => o.type === 'Tehillim' && o.name === `Tehillim Chapter ${n}`)!;
const LECH = sedrot.find((r) => r.name === "Lech L'cha")!.options.find((o) => o.type === 'Haftarah')!;

type Case = { f: string; o: SedrotOption; req: PlayRequest; style: string; bytes: number; last: number; ends: number; sha: string; span: string };
const PLAY: PlayRequest = { kind: 'play' }, ALIYAH: PlayRequest = { kind: 'mode', mode: 'aliyah' };
const SYR = 'Sephardic - Syrian';
const C1: Case = { f: 'b36-1-ps49-chapter.txt', o: psalm(49), req: PLAY, style: SYR, bytes: 21342, last: 542, ends: 21,
  sha: '3ea7bd05e40092e484e1641936ea0306007ca3efbedfd81409a1b7834dd957cb', span: 'psa 49:1-49:21' };
const C2: Case = { f: 'b36-2-ps63-chapter.txt', o: psalm(63), req: PLAY, style: SYR, bytes: 13287, last: 340, ends: 12,
  sha: 'ac676ad6adfd86e9da5f5c91829f2b241d2d5e8b2f21da4826dbc93da7621f27', span: 'psa 63:1-63:12' };
const C3: Case = { f: 'b36-3-ps68-chapter.txt', o: psalm(68), req: PLAY, style: SYR, bytes: 46611, last: 1186, ends: 36,
  sha: 'ba8969cbbfd3ea5775c1f96d94fb24a09992fd79fcf3cd2fba4ee1abe2d9d327', span: 'psa 68:1-68:36' };
const C4: Case = { f: 'b36-4-lechlecha-haftarah-play-to-end-of-aliyah.txt', o: LECH, req: ALIYAH, style: 'Ashkenazic - Common Melody',
  bytes: 35680, last: 917, ends: 21, sha: 'ec335a310e9ee031570b9e5664aaae5bf8016acf9108ef9e3301a972bb93b92b', span: 'isa 40:27-41:16' };
const CASES = [C1, C2, C3, C4];

const tab = (c: Case) => {
  const t = tabParts(c.o)[0];
  const l = tabRows(t, db);
  if ('error' in l) throw new Error(l.error);
  return { t, l, ...tabWords(l.rows, l.nMain, t.range.book) };
};
const styleOf = (c: Case) => chosenStyle(styles, styleType(c.o.type), undefined)!;
const run = (c: Case, style: Style = styleOf(c)) => {
  const w = tab(c);
  const sp = playSpan(c.req, { anchor: '0.0', focus: '0.0' }, w.groups, w.l.nMain);
  const r = readerChant(db, c.o, w.t.key, {}, sp, style, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const marksOf = (s: string) => splitMarks(s).marks;
const body = (m: string | undefined) => (m ?? '—').replace(/^\[:index mark \d+\]/, '');
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
/** ours and the golden verse by verse (the golden's sof-pasuq segments, ours by the chant's mark → verse map): each verse
 *  that differs, with the first differing position and both marks there */
function verseDiffs(c: Case) {
  const r = run(c), o = marksOf(r.chant.text), g = marksOf(golden(c.f));
  const segs = verseSegments(parseSpeak(golden(c.f))), rows = r.rowsOf.flat();
  const runs: { ref: string; idx: number[] }[] = [];
  o.forEach((_, k) => {
    const cw = r.chant.marks.get(k), ref = cw ? `${rows[cw.verse].chapter}:${rows[cw.verse].verse}` : runs.at(-1)!.ref;
    const last = runs.at(-1);
    if (last?.ref === ref) last.idx.push(k); else runs.push({ ref, idx: [k] });
  });
  const out: string[] = [];
  for (let k = 0; k < Math.max(segs.length, runs.length); k++) {
    const s = segs[k], rn = runs[k], n = s.last - s.first + 1;
    let at = -1, d = 0;
    for (let q = 0; q < Math.max(n, rn.idx.length); q++) {
      if (q >= n || body(o[rn.idx[q]]) !== body(g[s.first + q])) { d++; if (at < 0) at = q; }
    }
    if (d) out.push(`${rn.ref} golden ${s.first}–${s.last} ours ${rn.idx.length} marks; first at golden ${s.first + at}: ours ${body(o[rn.idx[at]])} golden ${body(g[s.first + at])}; ${d} differ`);
  }
  return out;
}

describe('b36: the four captures', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends); the tab and style are the described ones`, () => {
      const g = golden(c.f), m = marksOf(g);
      expect([sha(g), Buffer.byteLength(g)]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(m.filter((x) => x.includes('.]')).length).toBe(c.ends);
      expect(styleOf(c).name).toBe(c.style);
      const r = tab(c).l.rows;
      expect(`${r[0].book} ${r[0].chapter}:${r[0].verse}-${r.at(-1)!.chapter}:${r.at(-1)!.verse}`).toBe(c.span);
    });
  }
  for (const c of [C1, C2, C4]) {
    it(`BYTE GATE: ${c.style}, ${c.f.replace(/^b36-|\.txt$/g, '')}`, () => {
      const o = run(c).chant.text, g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
  }
  it('PINNED: Ps 68 is byte for byte but for 68:21 (R-DIVINE-PREFIX-DOUBLE); 68:36 exact (R-GAP-SYLLABLE, b53 5c)', () => {
    expect(verseDiffs(C3)).toEqual([
      // W:/L"/YHWI71H: the golden keeps the prefix's tsere (`L EY`) and sings the name's E1 as a syllable of its own; we
      // read the prefix vowel as the name's E1 (N1), one syllable fewer
      '68:21 golden 674–706 ours 32 marks; first at golden 689: ours [L <0,147>E1<245,147> ] golden [L <0,147>EY<245,147> ]; 18 differ',
    ]);
  });
  it.fails('BYTE FOR BYTE (fails: R-DIVINE-PREFIX-DOUBLE 68:21): Ps 68', () => {
    expect(run(C3).chant.text).toBe(golden(C3.f));
  });
  it('red: Play to end of Verse (not the chapter), or the haftarah in another style, is not the golden', () => {
    expect(run({ ...C1, req: { kind: 'mode', mode: 'verse' } }).chant.text === golden(C1.f)).toBe(false);
    expect(run({ ...C2, req: { kind: 'mode', mode: 'verse' } }).chant.text === golden(C2.f)).toBe(false);
    expect(run(C4, chosenStyle(styles, 'Haftarah', 'Ashkenazic - Rosowsky')!).chant.text === golden(C4.f)).toBe(false);
  });
}, 120000);

// The marks each new rule decides (ours = golden after it; each rule was shown red on the real code: docs/OBSERVED.md)
const at = (c: Case, ks: number[]) => { const o = marksOf(run(c).chant.text), g = marksOf(golden(c.f)); return [ks.map((k) => o[k]), ks.map((k) => g[k])]; };
describe('b36: the rules', () => {
  it('R-G2-MAQAF: Isa 41:10 (IM./:KF-)F80NIY and Ps 49:20 YIR:)W.-)O75WR sing the alef after the maqaf `AL`', () => {
    const [o4, g4] = at(C4, [593]);
    expect(g4).toEqual(["[:index mark 593][AL<0,247>'AH<489,247> ]"]);
    expect(o4).toEqual(g4);
    const [o1, g1] = at(C1, [517]);
    expect(g1).toEqual(["[:index mark 517][AL<0,147>'O <652,147>R <0,147>.]"]);
    expect(o1).toEqual(g1);
  });
  it('R-SHEWA-SUFFIX (W6s): Ps 63:4 Y:$AB.:X75W.N/:KF sings the suffix\'s shewa after the stressed shureq (`N AX<82>`)', () => {
    const [o, g] = at(C2, [122, 123, 124]);
    expect(g).toEqual(["[:index mark 122][CH<0,147>'U <652,147> ]", '[:index mark 123][N <0,147>AX<82,147> ]', '[:index mark 124][CZ<0,147>AH<652,147>.]']);
    expect(o).toEqual(g);
  });
  it('R-QAMATS-BGDKPT (Q3b): Ps 49:12 B.FT."63Y/MOW05 sings the qamats before the dagesh tav `AH`, not qatan', () => {
    const [o, g] = at(C1, [252]);
    expect(g).toEqual(['[:index mark 252][B <0,147>AH<326,147> ]']);
    expect(o).toEqual(g);
  });
  it('R-SILLUQ-95 (S3b): Ps 68:10 KO75WNAN:T./F95H.00 is stressed on the 95, the 75 a meteg', () => {
    const [o, g] = at(C3, [348, 349, 350]);
    expect(g).toEqual(['[:index mark 348][CZ<0,165>O <326,165> ]', '[:index mark 349][N <0,174>AH<326,174>N <0,174> ]',
      "[:index mark 350][T<0,147>'AH<652,147>HHHHAL<0,147>.]"]);
    expect(o).toEqual(g);
  });
  it('R-PESIK-CONJ: Ps 68:21 HF70/)"74L05 (mehuppakh + munach + paseq) takes no rest', () => {
    const [o, g] = at(C3, [674, 675, 676]);
    expect(g).toEqual(['[:index mark 674][H <0,147>AH<326,147> ]', "[:index mark 675][JH<10,>'EY<652,165>L <0,165> ]", "[:index mark 676][L <0,196>'AH<652,196>-] "]);
    expect(o).toEqual(g);
  });
  it('R-MAQAF-SPACE: Ps 68:13 W./N:WAT- (a maqaf, then a space) is sung as upbeats of 11=B.A81YIT, stressed on its own', () => {
    const [o, g] = at(C3, [413, 414, 415, 416]);
    expect(g).toEqual(['[:index mark 413][JH<652,>-]', '[:index mark 414][U <326,174>N <0,174> ]', "[:index mark 415][V <0,174>'AH<326,174>T <0,174> ]",
      "[:index mark 416][B <0,165>'AH<652,165> ]"]);
    expect(o).toEqual(g);
  });
  it('the reach: R-MAQAF-SPACE joins one word in Psalms (68:13); R-MUGRASH-LETTER marks three (35:14, 58:9; 119:61 11+71, b53 5d)', () => {
    const joins: string[] = [], mug: string[] = [];
    for (const r of db.verses.filter((x) => x.book === 'psa')) {
      const ws = tokenizeVerse(r.text), raw = r.text.split(' ').filter(Boolean);
      joinMaqafWords(ws).joined.forEach((i) => joins.push(`${r.chapter}:${r.verse} ${raw[i - 1]} ${raw[i]}`));
      ws.forEach((w, i) => { if (mugrashLetter(w) >= 0) mug.push(`${r.chapter}:${r.verse} ${raw[i]}`); });
    }
    expect(joins).toEqual(['68:13 W./N:WAT- 11=B.A81YIT']);
    expect(mug).toEqual(['35:14 K.A/):ABEL-11)"81M', '58:9 11)"81$ET', '119:61 11T.O71WRF]-T/:KF81']);
  });
});

// Reference b51 item 3 (tt-handoff/shots/b51/README.txt, SHA256SUMS verified): Ps 68 alone (Tehillim by Chapter, Syrian, fresh
// launch), Play to end of Verse from 68:36 w1 N.OWRF70)71 (status "M'HUPACH with MERCHA"): 2,119 B, marks 1137–1185, the
// chapter's own numbers. It sings R-PSALM-EMPTY-SYL's note too (mark 1180 `[<0,147><326,147><0,147> ]` before =B.FR71W.K:),
// so the note is no artefact of a whole-chapter call. The reference's extra start from w2 (2,029 B, marks 1139–1185) is the w1
// string from 1139 on, byte for byte. The staff draws the empty note with a bare "-" lyric before "ba-ruch"
// (ps68_36w1-staff.png). Ours since R-GAP-SYLLABLE (reference b53 5c: a word-initial `=` is a syllable with no phonemes).
// R-MUGRASH-LETTER at 58:9 (b51 1): tests/unit/status-b51.test.ts (status) and speak-m5-gates (ps-book2, 58:9 exact).
describe('b51 3: Play to end of Verse from Ps 68:36 w1', () => {
  const W1 = 'b51-3-ps68_36-verse-from-w1.txt', W2 = 'b51-3-ps68_36-verse-from-w2.txt';
  const verse = (w: number) => {
    const t = tab(C3);
    const key = `35.${w}`;
    const sp = playSpan({ kind: 'mode', mode: 'verse' }, { anchor: key, focus: key }, t.groups, t.l.nMain);
    const r = readerChant(db, C3.o, t.t.key, {}, sp, styleOf(C3), DEFAULT_PREFS);
    if ('error' in r) throw new Error(r.error);
    return r.chant.text;
  };
  it('positive control: the door\'s files (sha256, bytes, marks); w2 = w1 from mark 1139 on; = b36-3 from 1137', () => {
    const g1 = golden(W1), g2 = golden(W2), m1 = marksOf(g1), m2 = marksOf(g2);
    expect([sha(g1), Buffer.byteLength(g1), sha(g2), Buffer.byteLength(g2)]).toEqual([
      'a84cdc58fa701b8b46a1cc400b66f5d45d073159da5a5c1e5a94b2dcefffe07b', 2119, 'aea110cabc018d42b3e744c5cff54578011e95046d5a70f32ac2b10b66cdbaa6', 2029]);
    expect([markNo(m1[0]), markNo(m1.at(-1)!), markNo(m2[0]), markNo(m2.at(-1)!)]).toEqual([1137, 1185, 1139, 1185]);
    expect(g2.slice(g2.indexOf('[:index mark 1139]'))).toBe(g1.slice(g1.indexOf('[:index mark 1139]')));
    // the chapter's marks from 1137 on (the verse call ends on the '.' mark, then `  [JH]`, with no closing rest)
    expect(g1.endsWith('.]  [JH]')).toBe(true);
    expect(m1.map((m) => body(m).replace(/ {2}\[JH\]$/, ''))).toEqual(marksOf(golden(C3.f)).slice(1137, 1186).map(body));
    expect(body(m1[1180 - 1137])).toBe('[<0,147><326,147><0,147> ]');
  });
  // Ours numbers from 1136: our Ps 68 is one mark short before 68:36 (the pinned 68:21, R-DIVINE-PREFIX-DOUBLE)
  it('R-GAP-SYLLABLE: ours from w1 is the golden from 1137, empty note at 1180 included, but numbered one lower', () => {
    const o = marksOf(verse(0)), g = marksOf(golden(W1));
    expect([markNo(o[0]), o.length, g.length]).toEqual([1136, 49, 49]);
    expect(o.map(body)).toEqual(g.map(body));
  });
  it('from w2: ours is ours from w1 from its third mark on (as the door\'s two strings)', () => {
    const a = verse(0), b = verse(1);
    expect(b.slice(b.indexOf('[:index mark 1138]'))).toBe(a.slice(a.indexOf('[:index mark 1138]')));
  });
  it.fails('BYTE FOR BYTE (fails: R-DIVINE-PREFIX-DOUBLE numbering): Play to end of Verse from 68:36 w1', () => {
    expect(verse(0)).toBe(golden(W1));
  });
});
