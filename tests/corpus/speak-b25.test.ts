// THE b25 GATE (reference batch 25, 2026-12-05: tt-handoff/shots/b25/README.txt 1–2, SHA256SUMS verified; copies in
// tests/fixtures/golden/b25-*). TT6 6.0.422, Diaspora, Annual, baseline prefs. Play (with options) > "Play to end of
// Aliyah" from the selected word, through the app's play path (playSpan → readerChant, every tab ticked, DEFAULT_PREFS).
// The captures run to the END OF THE ALIYAH:
//   1. B'shalach (Shabbat), R'vi'i EXO14:26-15:26, Common Melody, from 14:30 w1: 54,495 B, marks 2237–3625 (14:30–15:26):
//      the Song of Moses. Byte for byte since 2026-12-05 (R-SONG-VALUES resolved: the original's fixed per-word table,
//      measured by the reference b31 runtime probe, src/data/song-of-moses.json; tests/corpus/speak-b31.test.ts).
//   2. Mattot+Masei (Shabbat), R'vi'i NUM32:20-33:49, "Ashkenazic - J.Jacobson", from 33:1 w1: 60,839 B, marks
//      5798–7337 (33:1–33:49): the Journeys (Jacobson's MELODY ATTRIB JOURNEYS1/2 entries, NUM33:11–46; context.ts
//      R-ATTRIB-FIRST).
// BYTE GATE: both captures byte for byte. (A ratchet until 2026-12-05; its last entry, b25-1's Song of Moses values,
// closed with R-SONG-VALUES. A difference now prints the first differing mark and the verses that differ.)
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { selectContext } from '../../src/core/melody/context';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { DEFAULT_PREFS, tabRows } from '../../src/ui/store';
import { playSpan, readerChant, tabWords } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const option = (reading: string, name: string) => sedrot.find((r) => r.name === reading)!.options.find((o) => o.name === name)!;
const ALL: Record<string, boolean> = {};

function tab(o: SedrotOption, key: string) {
  const t = tabParts(o).find((x) => x.key === key)!;
  const l = tabRows(t, db);
  if ('error' in l) throw new Error(l.error);
  return { t, l, ...tabWords(l.rows, l.nMain, t.range.book) };
}

type Case = { file: string; o: SedrotOption; tab: string; style: string; from: [number, number]; marks: [number, number]; bytes: number; sha: string;
  verses: string[] };
const range = (ch: number, a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => `${ch}:${a + i}`);
const CASES: Case[] = [
  { file: 'b25-1-bshalach-rvii-from-exo14_30-common.txt', o: option("B'shalach", 'Shabbat'), tab: 'REVII', style: 'Ashkenazic - Common Melody',
    from: [14, 30], marks: [2237, 3625], bytes: 54495, sha: '848778999f17c8df7212e0e05ae67986256a9e3b48e81ba4e965627ad759d819', verses: [...range(14, 30, 31), ...range(15, 1, 26)] },
  { file: 'b25-2-mattot-masei-rvii-from-num33_1-jjacobson.txt', o: option('Mattot+Masei', 'Shabbat'), tab: 'REVII', style: 'Ashkenazic - J.Jacobson',
    from: [33, 1], marks: [5798, 7337], bytes: 60839, sha: 'df0ce03ff8091ba9d52c0dcbe725c80b97ae0255efb6fd8358429b302f7d0702', verses: range(33, 1, 49) },
];
const styleOf = (c: Case) => chosenStyle(styles, styleType(c.o.type), c.style)!;
const ours = (c: Case, style: Style = styleOf(c)) => {
  const w = tab(c.o, c.tab);
  const at = `${w.l.rows.findIndex((r) => r.chapter === c.from[0] && r.verse === c.from[1])}.0`;
  const sp = playSpan({ kind: 'mode', mode: 'aliyah' }, { anchor: at, focus: at }, w.groups, w.l.nMain);
  const r = readerChant(db, c.o, c.tab, ALL, sp, style, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
/** the call's marks by verse (a verse ends with its `.` note and the rest after it), mark numbers kept */
const verses = (t: string) => {
  const m = splitMarks(t).marks;
  const out: string[][] = [];
  let cur: string[] = [];
  m.forEach((x, i) => { cur.push(x); if (i > 0 && m[i - 1].includes('.]')) { out.push(cur); cur = []; } });
  if (cur.length) out.push(cur);
  return out;
};
const bare = (v: string[]) => v.map((x) => x.replace(/^\[:index mark \d+\]/, '')).join('');
/** the verses whose marks differ (mark numbers aside: a verse that sings the same is equal after a shifted one) */
const differing = (c: Case, text: string) => {
  const o = verses(text).map(bare), g = verses(golden(c.file)).map(bare);
  expect(o.length, `${c.file}: verse count`).toBe(c.verses.length);
  return c.verses.filter((_, i) => o[i] !== g[i]);
};
const state = (c: Case, text = ours(c)) => {
  const g = golden(c.file), d = firstDiff(text, g);
  return d && { mark: d.mark, ours: splitMarks(text).marks.length, golden: splitMarks(g).marks.length, verses: differing(c, text) };
};
/** the style with its MELODY entries filtered */
const withMelodies = (s: Style, keep: (m: Style['melodies'][number]) => boolean, add: Style['melodies'] = []): Style =>
  ({ ...s, melodies: [...s.melodies.filter(keep), ...add] });

it('positive control: the copies are the door\'s bytes; the tabs, styles and first words are the described ones; the goldens are the described spans', () => {
  for (const c of CASES) {
    const buf = fs.readFileSync(path.join(evidenceDir, c.file));
    expect([createHash('sha256').update(buf).digest('hex'), buf.length], c.file).toEqual([c.sha, c.bytes]);
    const m = splitMarks(golden(c.file)).marks;
    expect([Number(/mark (\d+)/.exec(m[0])![1]), Number(/mark (\d+)/.exec(m[m.length - 1])![1]), m.length], c.file).toEqual([c.marks[0], c.marks[1], c.marks[1] - c.marks[0] + 1]);
    expect(verses(golden(c.file)).length, c.file).toBe(c.verses.length);
  }
  const span = (c: Case) => { const r = tab(c.o, c.tab).l.rows; return `${r[0].book} ${r[0].chapter}:${r[0].verse}-${r.at(-1)!.chapter}:${r.at(-1)!.verse}`; };
  expect(CASES.map(span)).toEqual(['exo 14:26-15:26', 'num 32:20-33:49']);
  expect(CASES.map((c) => styleOf(c).name)).toEqual(['Ashkenazic - Common Melody', 'Ashkenazic - J.Jacobson']);
  // Common Melody is the Torah default (no style chosen); J.Jacobson was chosen (2-style.png)
  expect(chosenStyle(styles, 'Torah', undefined)!.name).toBe('Ashkenazic - Common Melody');
  // ours from 14:30 numbers its first mark 2237 as the original does: the Song's 14:29 w10–11 before it (R-SONG-VALUES)
  expect(CASES.map((c) => /mark (\d+)/.exec(splitMarks(ours(c)).marks[0])![1])).toEqual(['2237', '5798']);
});

describe('BYTE GATE: b25', () => {
  for (const c of CASES) it(`${c.file}: byte for byte`, () => {
    const text = ours(c), got = state(c, text);
    expect(got, got ? `${firstDiff(text, golden(c.file))!.report}; verses ${got.verses.join(' ')}` : 'byte-identical').toBeNull();
    expect(text).toBe(golden(c.file));
  });
});

describe('b25 2: the Journeys in J.Jacobson (R-ATTRIB-FIRST; the flip tests)', () => {
  const c = CASES[1], jj = styleOf(c);
  const journeys = (m: Style['melodies'][number]) => m.type.toUpperCase() === 'ATTRIB' && /^JOURNEYS[12]$/i.test(m.value);
  it('the data: Jacobson\'s JOURNEYS1/2 ATTRIB entries cover Num 33:11–46 (none in 33:1–10, so no note at 33:5); its TIPs none in Num', () => {
    const locs = jj.melodies.filter(journeys).map((m) => Number(/^NUM33:(\d+)$/.exec(m.loc)![1])).sort((a, b) => a - b);
    expect([locs[0], locs.at(-1), locs.length]).toEqual([11, 46, 32]);
    expect(jj.melodies.filter((m) => m.type.toUpperCase() === 'TIP' && /^NUM/.test(m.loc))).toEqual([]);
  });
  it('red: without the JOURNEYS entries (the flip "no journeys") Num 33:11 on differs', () => {
    const d = differing(c, ours(c, withMelodies(jj, (m) => !journeys(m))));
    expect(d[0]).toBe('33:11');
    expect(d.length).toBeGreaterThan(20);
  });
  // IN_JOURNEY="1"/"2" (202 contexts in 14 styles; Jacobson: MUNACH, KADMA, ZAKEF_KATON) has no producer in the data.
  // The flips give the words IN_JOURNEY's value as a passage attribute (a MELODY ATTRIB VALUE="1"/"2").
  const asInJourney = (m: Style['melodies'][number]) => ({ ...m, value: m.value.slice(-1) });
  it('red: IN_JOURNEY in place of JOURNEYS1/2 (33:11–46) is not what the original sings', () => {
    expect(differing(c, ours(c, withMelodies(jj, (m) => !journeys(m), jj.melodies.filter(journeys).map(asInJourney)))).length).toBeGreaterThan(0);
  });
  it('red: IN_JOURNEY on Num 33:1–10 and 47–49 (outside the ATTRIB entries): those verses differ, so it is not sung there', () => {
    const extra = [...range(33, 1, 10), ...range(33, 47, 49)].map((v) => ({ loc: `NUM${v}`, type: 'ATTRIB', value: '1', startWord: 1, endWord: 99 }));
    const d = differing(c, ours(c, withMelodies(jj, () => true, extra)));
    expect(d.length).toBeGreaterThan(0);
    expect(d.every((v) => !c.verses.slice(10, 46).includes(v))).toBe(true);
  });
  it('inconclusive: IN_JOURNEY besides JOURNEYS1/2 on 33:11–46 changes nothing (no word there where only an IN_JOURNEY context matches)', () => {
    expect(differing(c, ours(c, withMelodies(jj, () => true, jj.melodies.filter(journeys).map(asInJourney))))).toEqual([]);
  });
  it('R-ATTRIB-FIRST decides: in document order (first match) 33:15 B.:/MID:B.A71R would sing MERCHA #11 BEFORE=SILLUQ', () => {
    const u = { name: 'MERCHA', prev: 'TIPCHA', next: 'SILLUQ', attribs: ['JOURNEYS1'] };
    const s = selectContext(jj, u)!;
    expect([s.contextIndex, s.matched[0], s.context.notes.map((n) => n.pitch + n.duration).join(' ')]).toEqual([20, 11, 'g8 g4']);
  });
});
