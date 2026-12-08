// THE b50 GATE (reference batch 50, 2026-12-07: tt-handoff/shots/b50/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b50-*). TT6 6.0.422, a fresh launch for each capture. Through the app's play path
// (playSpan → readerChant, DEFAULT_PREFS).
//   1 (extra)  "Ashkenazic - Hungarian", Chayei Sarah Shabbat, Play to end of Aliyah from the tab's first word:
//              Rishon (Gen 23:1–16) marks 0–780, Sheini (Gen 23:17–24:9) marks 782–1520
//   2          "Ashkenazic - Rosowsky/JTS", Kohelet Ch. 1 tab, Play to end of Verse from Qoh 1:7 w1: base, marks 210–278,
//              and a runtime PROBE (a tropedef megillot.xml in which only this style's PASHTA DEFAULT notes were re-pitched,
//              upbeat f# → c, C# → e, b → g; durations unchanged): marks 210–279
// Results: docs/OBSERVED.md "b50".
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
import { melodyFor, mahpakhShewaStress, prepareVerses, type MelodyTrace } from '../../src/core/melody/events';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const option = (reading: string, name: string): SedrotOption => sedrot.find((r) => r.name === reading)!.options.find((o) => o.name === name)!;
const QOH = option('Megillot', 'Kohelet (Ecclesiastes)'), CHAYEI = option('Chayei Sarah', 'Shabbat');
const ROS = 'Ashkenazic - Rosowsky/JTS', HUNG = 'Ashkenazic - Hungarian';

type Case = { f: string; o: SedrotOption; tab: string; ch: number; v: number; mode: 'verse' | 'aliyah'; style: string;
  bytes: number; first: number; last: number; sha: string; span: string };
const C1R: Case = { f: 'b50-1-extra-hungarian-chayei-rishon-play-to-end-of-aliyah.txt', o: CHAYEI, tab: 'KOHEN', ch: 23, v: 1, mode: 'aliyah',
  style: HUNG, bytes: 30194, first: 0, last: 780, sha: 'e0d835ad347a113707ebc6cd94738279fae2ac1b9bb502db55be40c770ac3d68', span: 'gen 23:1-23:16' };
const C1S: Case = { f: 'b50-1-extra-hungarian-chayei-sheini-play-to-end-of-aliyah.txt', o: CHAYEI, tab: 'LEVI', ch: 23, v: 17, mode: 'aliyah',
  style: HUNG, bytes: 29106, first: 782, last: 1520, sha: 'c3395bd06453acf43b59c741a221ec2b49a9860176300b08c10230d50a8550a4', span: 'gen 23:17-24:9' };
const C2: Case = { f: 'b50-2-rosowsky-jts-koh1_7-base-play-to-end-of-verse.txt', o: QOH, tab: 'R1', ch: 1, v: 7, mode: 'verse',
  style: ROS, bytes: 2777, first: 210, last: 278, sha: '6696dd98c6aaa1c688c6dff614a5c4af3094c19a62628fc99d413ba794243d9a', span: 'qoh 1:1-1:18' };
const C2P: Case = { ...C2, f: 'b50-2-rosowsky-jts-koh1_7-PROBE-play-to-end-of-verse.txt', bytes: 2810, last: 279,
  sha: '63043aa54f0daa33eb00c0ac2b3a164ae5081f59fcf4b9708c826b3d9332f889' };
const CASES = [C1R, C1S, C2, C2P];

const tab = (c: Case) => {
  const t = tabParts(c.o).find((x) => x.key === c.tab)!;
  const l = tabRows(t, db);
  if ('error' in l) throw new Error(l.error);
  return { t, l, ...tabWords(l.rows, l.nMain, t.range.book) };
};
const at = (c: Case) => `${tab(c).l.rows.findIndex((r) => r.chapter === c.ch && r.verse === c.v)}.0`;
const styleOf = (c: Case) => chosenStyle(styles, styleType(c.o.type), c.style)!;
/** the reference's b50 probe tropedef: the style's PASHTA DEFAULT context re-pitched f# → c, C# → e, b → g (durations kept) */
const REPITCH: Record<string, string> = { 'f#': 'c', 'C#': 'e', b: 'g' };
const probeStyle = (s: Style): Style => ({ ...s, tropes: new Map([...s.tropes].map(([n, t]) => [n, n !== 'PASHTA' ? t
  : { ...t, contexts: t.contexts.map((x) => (x.attrs.DEFAULT === 'TRUE' ? { ...x, notes: x.notes.map((m) => ({ ...m, pitch: REPITCH[m.pitch] ?? m.pitch })) } : x)) }])) });
const run = (c: Case, style: Style = c === C2P ? probeStyle(styleOf(C2)) : styleOf(c)) => {
  const w = tab(c), k = at(c);
  const sp = playSpan({ kind: 'mode', mode: c.mode }, { anchor: k, focus: k }, w.groups, w.l.nMain);
  const r = readerChant(db, c.o, c.tab, {}, sp, style, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const marksOf = (s: string) => splitMarks(s).marks;
const byMark = (s: string) => new Map(marksOf(s).map((m) => [markNo(m), m]));
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';

describe('b50: the four captures', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks ${c.first}–${c.last}); the tab, style and first word are the described ones`, () => {
      const g = golden(c.f), m = marksOf(g);
      expect([sha(g), Buffer.byteLength(g)]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([c.first, c.last, c.last - c.first + 1]);
      expect(styleOf(c).name).toBe(c.style);
      const r = tab(c).l.rows;
      expect(`${r[0].book} ${r[0].chapter}:${r[0].verse}-${r.at(-1)!.chapter}:${r.at(-1)!.verse}`).toBe(c.span);
      expect(at(c)).toBe(c === C2 || c === C2P ? '6.0' : '0.0');
    });
  }
  it('positive control: the probe tropedef changes only PASHTA DEFAULT\'s three pitches (the style\'s 3 notes ^f#8 C#8 b4 → ^c8 e8 g4)', () => {
    const s = styleOf(C2), p = probeStyle(s);
    const notes = (x: Style) => x.tropes.get('PASHTA')!.contexts.find((y) => y.attrs.DEFAULT === 'TRUE')!.notes.map((n) => `${n.upbeat ? '^' : ''}${n.pitch}${n.duration}`);
    expect([notes(s), notes(p)]).toEqual([['^f#8', 'C#8', 'b4'], ['^c8', 'e8', 'g4']]);
    const others = (x: Style) => JSON.stringify([...x.tropes].map(([n, t]) => [n, n === 'PASHTA' ? t.contexts.filter((y) => y.attrs.DEFAULT !== 'TRUE') : t]));
    expect(others(p)).toBe(others(s));
  });
  it('positive control: base and probe differ only in pitch, but for the one extra segment of Qoh 1:7 w8 (probe mark 257)', () => {
    const b = marksOf(golden(C2.f)), p = marksOf(golden(C2P.f));
    const strip = (m: string) => m.replace(/^\[:index mark \d+\]/, '').replace(/<(\d+),\d*>/g, '<$1>');
    expect(p.slice(0, 46).map(strip)).toEqual(b.slice(0, 46).map(strip));
    expect(p.slice(48).map(strip)).toEqual(b.slice(47).map(strip));
    expect([strip(b[46]), strip(p[46]), strip(p[47])]).toEqual(["[L <0>'IY<326>M <0> ]", "[L <0>'IY<326>-] ", "['IY<652>M <0> ]"]);
  });
  for (const c of CASES) {
    it(`BYTE GATE: ${c.style}, ${c.f.replace(/^b50-|\.txt$/g, '')}`, () => {
      const o = run(c), g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
  }
  it('red: each capture in a neighbour style, or from another first word, is not the golden', () => {
    expect(run(C1R, chosenStyle(styles, 'Torah', 'Ashkenazic - Hungarian - Mod 1')!) === golden(C1R.f)).toBe(false);
    expect(run(C1S, chosenStyle(styles, 'Torah', 'Ashkenazic - Propis')!) === golden(C1S.f)).toBe(false);
    expect(run(C2, chosenStyle(styles, 'Ruth-Koheles-ShirHashirim', 'Ashkenazic - Spiro')!) === golden(C2.f)).toBe(false);
    expect(run(C2) === golden(C2P.f)).toBe(false);
    expect(run(C2P) === golden(C2.f)).toBe(false);
  });
}, 120000);

// R-MAHPAKH-SHEWA-STRESS (events.ts): Qoh 1:7 w8 $E70/HA/N.:XFLIYM03, base marks 251–256, probe 251–257
describe('b50 2: R-MAHPAKH-SHEWA-STRESS (tt-zlsq; retires R-ROS-PASHTA-MAHPAKH and R-A6-MAHPAKH)', () => {
  const W8 = [251, 252, 253, 254, 255, 256];
  it('base: the PASHTA\'s upbeats on HA NA CHA at k = 2 (`NN AX<122>`), then the C# alone on the stress; ours the same', () => {
    const g = byMark(golden(C2.f)), o = byMark(run(C2));
    expect(W8.map((m) => g.get(m))).toEqual(['[:index mark 251][SH<0,247>EH<326,247>-] ', '[:index mark 252][EH<652,185> ]',
      '[:index mark 253][H <0,185>AH<326,185> ]', '[:index mark 254][NN<0,185>AX<122,185> ]', '[:index mark 255][CH<0,185>AH<326,185> ]',
      "[:index mark 256][L <0,277>'IY<326,277>M <0,277> ]"]);
    expect(W8.map((m) => o.get(m))).toEqual(W8.map((m) => g.get(m)));
  });
  it('probe: the same word with the notes RISING (e → g) sings the third note too (probe marks 256–257); ours the same', () => {
    const g = byMark(golden(C2P.f)), o = byMark(run(C2P));
    expect([256, 257].map((m) => g.get(m))).toEqual(["[:index mark 256][L <0,165>'IY<326,165>-] ", "[:index mark 257]['IY<652,196>M <0,196> ]"]);
    expect([253, 254, 255, 256, 257].map((m) => o.get(m))).toEqual([253, 254, 255, 256, 257].map((m) => g.get(m)));
  });
  it('w1 K.FL-HA/N.:XFLIYM03 (the pashta alone on the same letters) sings k = 4 (`NN AX<82>`) and both notes, base and probe; ours the same', () => {
    const W1 = [210, 211, 212, 213, 214, 215];
    for (const c of [C2, C2P]) {
      const g = byMark(golden(c.f)), o = byMark(run(c));
      expect(g.get(212)).toMatch(/^\[:index mark 212\]\[NN<0,\d+>AX<82,/);
      expect(g.get(215)).toMatch(/^\[:index mark 215\]\['IY<652,/);
      expect(W1.map((m) => o.get(m))).toEqual(W1.map((m) => g.get(m)));
    }
  });
  it('the rule\'s reach in Kohelet 1, Shir 1 (Song 1:7: no vocal shewa; Song 1:12: after 33) and Psalm 65: one unit (b53: PASHTA only)', () => {
    const hits: string[] = [];
    for (const [b, ch] of [['qoh', 1], ['sos', 1], ['psa', 65]] as const) {
      const rows = db.chapterVerses(b, ch);
      const tr: MelodyTrace = { units: [], selections: [], diag: [] };
      melodyFor(rows, styleOf(C2), { voiceAdj: 0 }, tr);
      const vs = prepareVerses(rows);
      tr.units.forEach((u, i) => {
        const s = mahpakhShewaStress(vs[u.v].words[u.word].syllables, u, tr.units[i - 1]);
        if (s !== null) hits.push(`${b} ${u.verse.chapter}:${u.verse.verse} w${u.word + 1} ${u.name} stress ${u.stressSyl} → ${s}`);
      });
    }
    expect(hits).toEqual(['qoh 1:7 w8 PASHTA stress 4 → 3']); // Ps 65:9 w1 KADMA: not a PASHTA (reference b53, speak-b53)
  });
});
