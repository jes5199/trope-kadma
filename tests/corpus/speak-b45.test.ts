// THE b45 GATE (reference batch 45, 2026-12-07: tt-handoff/shots/b45/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b45-*). TT6 6.0.422, a fresh launch for each capture, Play to end of Aliyah from the tab's first word:
//   1a  "Ashkenazic - Rosowsky/JTS", Kohelet, Ch. 1 tab from 1:1 w1: marks 0–871
//   1b  the same, Ch. 2 tab from 2:1 w1: marks 873–2451 (mark 872 is in neither string)
//   2   "Ashkenazic - Avery/Binder", Chayei Sarah Shabbat, Chamishi (Gen 24:53–67) from 24:53 w1: 4040–4761
//   3   "Sephardic - Moroccan - (Idelsohn)", B'reisheet Shabbat, Rishon (Gen 1:1–2:3) from 1:1 w1: 0–1598
// Through the app's play path (playSpan → readerChant, DEFAULT_PREFS). Results (docs/OBSERVED.md "b45"):
//   2 exact: R-FILL-PAST-STRESS holds in a second style (24:67 HF/)O33H:EL/FH03's chataf HE: q 652, mark 4707).
//   3 exact with R-GROUP-ALIYAH (context.ts): TROPE_GROUP="END_OF_ALIYAH" does not hold at the aliyah's end.
//   1a/1b were PINNED (RATCHET) on one word, Qoh 1:7 $E70/HA/N.:XFLIYM03 (mahpakh + pashta on one word): ours sang
//   the PASHTA's upbeats at k = 3 and both its main notes C# b; the reference's at k = 2 (`NN AX<122>`) and only the C#.
//   Settled by reference b50's runtime probe (speak-b50): R-MAHPAKH-SHEWA-STRESS (events.ts). Both are now byte for byte.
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
const QOH = option('Megillot', 'Kohelet (Ecclesiastes)'), CHAYEI = option('Chayei Sarah', 'Shabbat'), BRE = option("B'reisheet", 'Shabbat');
const ROS = 'Ashkenazic - Rosowsky/JTS', IDEL = 'Sephardic - Moroccan - (Idelsohn)';

type Case = { f: string; o: SedrotOption; tab: string; ch: number; v: number; style: string;
  bytes: number; first: number; last: number; sha: string; span: string };
const C1A: Case = { f: 'b45-1a-rosowsky-jts-koh-ch1-play-to-end-of-aliyah.txt', o: QOH, tab: 'R1', ch: 1, v: 1, style: ROS,
  bytes: 33212, first: 0, last: 871, sha: '4d7639c6fb808710f86010c9fa1353291b1489936de2d153b4ebde9fc6cc6109', span: 'qoh 1:1-1:18' };
const C1B: Case = { f: 'b45-1b-rosowsky-jts-koh-ch2-play-to-end-of-aliyah.txt', o: QOH, tab: 'R1.2', ch: 2, v: 1, style: ROS,
  bytes: 61146, first: 873, last: 2451, sha: '281c44d2ca458a705df7bade099a90ca8878f28c46ce29732e82ee7fc1a387e2', span: 'qoh 2:1-2:26' };
const C2: Case = { f: 'b45-2-avery-binder-gen24_53-67-play-to-end-of-aliyah.txt', o: CHAYEI, tab: 'CHAMISHI', ch: 24, v: 53, style: 'Ashkenazic - Avery/Binder',
  bytes: 28654, first: 4040, last: 4761, sha: 'ebc89582ce8010d1a45b7d0eb1604c02c4e23b02e18368bc0b117ab252f23bcd', span: 'gen 24:53-24:67' };
const C3: Case = { f: 'b45-3-moroccan-idelsohn-gen-rishon-play-to-end-of-aliyah.txt', o: BRE, tab: 'KOHEN', ch: 1, v: 1, style: IDEL,
  bytes: 63382, first: 0, last: 1598, sha: 'ad5ddc37f111739437ba3959f405e9b23f2e903b75fcfc29724496210f0fc6f8', span: 'gen 1:1-2:3' };
const CASES = [C1A, C1B, C2, C3];

const tab = (c: Case) => {
  const t = tabParts(c.o).find((x) => x.key === c.tab)!;
  const l = tabRows(t, db);
  if ('error' in l) throw new Error(l.error);
  return { t, l, ...tabWords(l.rows, l.nMain, t.range.book) };
};
const at = (c: Case) => `${tab(c).l.rows.findIndex((r) => r.chapter === c.ch && r.verse === c.v)}.0`;
const styleOf = (c: Case) => chosenStyle(styles, styleType(c.o.type), c.style)!;
const run = (c: Case, style: Style = styleOf(c)) => {
  const w = tab(c), k = at(c);
  const sp = playSpan({ kind: 'mode', mode: 'aliyah' }, { anchor: k, focus: k }, w.groups, w.l.nMain);
  const r = readerChant(db, c.o, c.tab, {}, sp, style, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const marksOf = (s: string) => splitMarks(s).marks;
const byMark = (s: string) => new Map(marksOf(s).map((m) => [markNo(m), m]));
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';

describe('b45: the four captures', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks ${c.first}–${c.last}); the tab, style and first word are the described ones`, () => {
      const g = golden(c.f), m = marksOf(g);
      expect([sha(g), Buffer.byteLength(g)]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([c.first, c.last, c.last - c.first + 1]);
      expect(styleOf(c).name).toBe(c.style);
      const r = tab(c).l.rows;
      expect(`${r[0].book} ${r[0].chapter}:${r[0].verse}-${r.at(-1)!.chapter}:${r.at(-1)!.verse}`).toBe(c.span);
      expect(at(c)).toBe(c === C2 ? `${r.findIndex((x) => x.verse === 53)}.0` : '0.0');
    });
  }
  for (const c of [C2, C3]) {
    it(`BYTE GATE: ${c.style}, ${c.f.replace(/^b45-|\.txt$/g, '')}`, () => {
      const o = run(c), g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
  }
  it('red: each byte-gated capture played in the other\'s neighbour style is not the golden (Avery/Binder as Binder, Idelsohn as Moroccan - Casablanca)', () => {
    expect(run(C2, chosenStyle(styles, 'Torah', 'Ashkenazic - Binder')!) === golden(C2.f)).toBe(false);
    expect(run(C3, chosenStyle(styles, 'Torah', 'Sephardic - Moroccan - Casablanca')!) === golden(C3.f)).toBe(false);
  });
}, 120000);

describe('b45 2: R-FILL-PAST-STRESS in Avery/Binder', () => {
  it('Gen 24:67 HF/)O33H:EL/FH03: the chataf HE sings PASHTA AFTER=DOUBLE_PASHTA C6 as a k = 0 fill, q 652 (as Binder at b44-4)', () => {
    const g = byMark(golden(C2.f)), o = byMark(run(C2));
    expect([4706, 4707, 4708].map((m) => g.get(m))).toEqual([
      "[:index mark 4706][AL<0,277>'O <326,277> ]", '[:index mark 4707][H <0,277>E1<652,277> ]', '[:index mark 4708][L <0,277>AH<489,277> ]']);
    expect([4706, 4707, 4708].map((m) => o.get(m))).toEqual([4706, 4707, 4708].map((m) => g.get(m)));
  });
});

describe('b45 3: R-GROUP-ALIYAH (Moroccan (Idelsohn), the end of Rishon)', () => {
  const END = [1596, 1597, 1598];
  it('Gen 2:3 LA75/(:A&O75WT00 sings SILLUQ DEFAULT `^g8 ^C8 a4`, not TROPE_GROUP="END_OF_ALIYAH" `^a8 g2`', () => {
    const g = byMark(golden(C3.f));
    expect(END.map((m) => g.get(m))).toEqual(['[:index mark 1596][L <0,196>AH<326,196> ]', '[:index mark 1597][AL<0,261>A1<326,261> ]',
      "[:index mark 1598][S <0,220>'O <652,220>T <0,220>.]  [JH]"]);
    const o = byMark(run(C3));
    expect(END.map((m) => o.get(m))).toEqual(END.map((m) => g.get(m)));
  });
  it('red (R-GROUP-ALIYAH out): with the style\'s TROPE_GROUP="END_OF_ALIYAH" contexts written END_OF_ALIYAH="TRUE" (what R-GROUP-PASSAGE read them as), red at mark 1596', () => {
    const s = styleOf(C3);
    const tropes = new Map([...s.tropes].map(([n, t]) => [n, { ...t, contexts: t.contexts.map((x) => (x.attrs.TROPE_GROUP === 'END_OF_ALIYAH'
      ? { ...x, attrs: { END_OF_ALIYAH: 'TRUE' } } : x)) }]));
    const o = run(C3, { ...s, tropes });
    expect(firstDiff(o, golden(C3.f))?.mark).toBe(1596 - C3.first);
    expect(byMark(o).get(1598)).toBe("[:index mark 1598][S <0,196>'O <1304,196>T <0,196>.]  [JH]");
  });
});

// Qoh 1:7 $E70/HA/N.:XFLIYM03 (the verse's 8th word): the reference's marks 254–256. R-MAHPAKH-SHEWA-STRESS (reference b50, events.ts):
// the PASHTA after the word's own mahpakh compresses its upbeats as k = 2 (`NN AX<122>`) and does not sing its falling b.
const QOH17_GOLD = ['[:index mark 254][NN<0,185>AX<122,185> ]', '[:index mark 255][CH<0,185>AH<326,185> ]',
  "[:index mark 256][L <0,277>'IY<326,277>M <0,277> ]"];

describe('b45 1: Rosowsky/JTS Kohelet chs. 1 and 2 (R-ROS-PASHTA-MAHPAKH settled by door b50: R-MAHPAKH-SHEWA-STRESS)', () => {
  it('both sides leave one mark number unused between the tabs (872)', () => {
    const a = marksOf(run(C1A)), b = marksOf(run(C1B));
    expect([markNo(a.at(-1)!), markNo(b[0])]).toEqual([871, 873]);
    expect([C1A.last, C1B.first]).toEqual([871, 873]);
  });
  for (const c of [C1A, C1B]) {
    it(`BYTE GATE: ${c.style}, ${c.f.replace(/^b45-|\.txt$/g, '')}`, () => {
      const o = run(c), g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
  }
  it('Qoh 1:7 w8 sings the door\'s marks 254–256 (one note fewer than the pashta alone on w1)', () => {
    const o = marksOf(run(C1A)), g = marksOf(golden(C1A.f));
    expect(g.slice(254, 257)).toEqual(QOH17_GOLD);
    expect(o.slice(254, 257)).toEqual(QOH17_GOLD);
  });
  it('red: Ch. 2 in Spiro is not the golden', () => {
    expect(run(C1B, chosenStyle(styles, 'Ruth-Koheles-ShirHashirim', 'Ashkenazic - Spiro')!) === golden(C1B.f)).toBe(false);
  });
}, 120000);
