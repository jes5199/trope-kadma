// THE b42 GATE (reference batch 42, 2026-12-07: tt-handoff/shots/b42/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b42-*). TT6, fresh launch, B'shalach (Shabbat) R'vi'i Exo 14:26–15:26, Play to end of Aliyah from
// 14:26 w1, in two SONG_OF_MOSES="TRUE" styles, "Ashkenazic - Spiro" and "Ashkenazic - Rosowsky": base, and a runtime
// PROBE (the b31 Song probe tropedef, and in addition every NOTE of a SONG_OF_MOSES="TRUE" CONTEXT pitched "A", 466 Hz).
// Each probe has the base's length (Spiro 63,596 B, marks 1923–3536; Rosowsky 63,528 B, 1911–3522). The reference's
// *-changed-marks.txt lists per verse the marks the probe changed (14:29, 14:31, 15:1–19, 15:21 only).
//   - Spiro base = b34's Spiro capture, byte for byte (same sha).
//   - Rosowsky (never captured in Torah before) was red at mark 1911 (ours 1920: 9 marks too many before the tab) and, the
//     numbers aside, at 14:28 w1 WA/Y.F$U74BW. (MUNACH before the REVIA HA/M.A81YIM, in a ZAKEF_KATON clause): we sang
//     MUNACH TROPE_GROUP="ZAKEF_KATON" `^C C10 a10 C10`, the original MUNACH BEFORE="REVIA" `^g C10 a6`. R-GROUP-REVIA
//     (units.ts): a REVIA head has no outer head. With it both captures are byte for byte, base and probe.
//   - R-SONG-TRUE-CLOSING (passages.ts, inferred from b34 Spiro base) is VERIFIED by the probe in both styles: the words
//     the probe changes are exactly the rule's words whose trope has a TRUE context (MERCHA, TIPCHA, SILLUQ), and the
//     probe needs both halves of the rule: the TIPs alone miss 14:29, 14:31 and 15:21; the Common table's closing words
//     alone miss the eleven verses it does not list (15:3 …).
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style, type Context } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle } from '../../src/core/melody/styles';
import { songOfMosesAttribs, textOrdinals, verseKey } from '../../src/core/melody/passages';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { DEFAULT_PREFS, tabRows } from '../../src/ui/store';
import { playSpan, readerChant, tabWords } from '../../src/ui/readerPlay';
import songOfMoses from '../../src/data/song-of-moses.json';
import { readData, evidenceDir } from '../helpers/data';
import { changedMarks } from '../helpers/probeListing';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const db = parseReadings(readData('readings.jsonl'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const option: SedrotOption = parseSedrot(readData('encodings/sedrot.xml')).find((r) => r.name === "B'shalach")!.options.find((o) => o.name === 'Shabbat')!;
const sha = (b: string) => createHash('sha256').update(b).digest('hex');
type Table = Record<string, Array<[number, number, string]>>;
const common = (songOfMoses.tables as unknown as Record<string, { verses: Table }>).Chabad.verses;

type Case = { id: string; style: string; first: number; last: number; bytes: number; files: [string, string, string]; shas: [string, string, string] };
const CASES: Case[] = [
  { id: 'spiro', style: 'Ashkenazic - Spiro', first: 1923, last: 3536, bytes: 63596,
    files: ['b42-spiro-bsh4-base.txt', 'b42-spiro-bsh4-PROBE.txt', 'b42-spiro-bsh4-changed-marks.txt'],
    shas: ['df0c661a2471d4878726b1fab375cf54a4e6af9431e1eaadf67074564a9abe85', 'eb514151c43f620b1613c07d35ba72d147435088028e18c01bbe9363df1a169d',
      'e9744a56d2ec804536f8d2a30af63440814f00628e866975d0891ff5c7998feb'] },
  { id: 'rosowsky', style: 'Ashkenazic - Rosowsky', first: 1911, last: 3522, bytes: 63528,
    files: ['b42-rosowsky-bsh4-base.txt', 'b42-rosowsky-bsh4-PROBE.txt', 'b42-rosowsky-bsh4-changed-marks.txt'],
    shas: ['8ec74e0227d507c77a4f6ddc309d987272edcb2afdafef4e729c5df04b3edefc', 'd4be0e5414b00e157367d4f08ac29cddd959e30441c2d294cbc530dd5d26f33f',
      '6bfdf5a964d12cf8c2a827d8759a1091ec8bc1e780e313987c270fcc11ce6d9d'] },
];
const base = (c: Case) => golden(c.files[0]);
const probe = (c: Case) => golden(c.files[1]);
const styleOf = (c: Case) => chosenStyle(styles, 'Torah', c.style)!;

const run = (style: Style) => {
  const t = tabParts(option).find((x) => x.key === 'REVII')!;
  const l = tabRows(t, db);
  if ('error' in l) throw new Error(l.error);
  const w = tabWords(l.rows, l.nMain, t.range.book);
  const sp = playSpan({ kind: 'mode', mode: 'aliyah' }, { anchor: '0.0', focus: '0.0' }, w.groups, l.nMain);
  const r = readerChant(db, option, 'REVII', {}, sp, style, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r;
};
const mapContexts = (s: Style, f: (c: Context) => Context | null): Style => ({ ...s, tropes: new Map([...s.tropes].map(([k, t]) =>
  [k, { ...t, contexts: t.contexts.flatMap((x) => f(x) ?? []) }])) });
const noSong = (s: Style) => mapContexts(s, (x) => (x.attrs.SONG_OF_MOSES ? null : x));
/** the reference's b42 probe tropedef: every NOTE of a SONG_OF_MOSES="TRUE" context sings A (466 Hz); durations untouched */
const probeStyle = (s: Style) => mapContexts(s, (x) => (x.attrs.SONG_OF_MOSES === 'TRUE' ? { ...x, notes: x.notes.map((n) => ({ ...n, pitch: 'A' })) } : x));
const hz = (m: string) => [...m.matchAll(/<\d+,(\d+)>/g)].map((x) => Number(x[1]));

/** the words (verse key → 1-based lettered words) whose marks differ between two speak strings of the span; the mark →
 *  word map is ours, so `b` must be our own output for the span */
const changedWords = (c: Case, a: string, b: string): Record<string, number[]> => {
  const r = run(styleOf(c));
  expect(r.chant.text).toBe(base(c)); // the map is valid only on the golden's marks
  const x = splitMarks(a).marks, y = splitMarks(b).marks;
  expect(x.length).toBe(y.length);
  const out: Record<string, number[]> = {};
  x.forEach((m, i) => {
    if (hz(m).join() === hz(y[i]).join()) return;
    const w = r.chant.marks.get(c.first + i)!;
    const row = r.rowsOf[w.part ?? r.from][w.verse];
    const k = verseKey(row), n = textOrdinals(row.text)[w.word] + 1;
    out[k] = [...new Set([...(out[k] ?? []), n])].sort((p, q) => p - q);
  });
  return out;
};
/** the words R-SONG-TRUE-CLOSING gives SONG_OF_MOSES in the span (style's TIPs ∪ the Common table's closing words) */
const ruleWords = (s: Style): Record<string, number[]> => {
  const f = songOfMosesAttribs(s)!, r = run(s), out: Record<string, number[]> = {};
  for (const row of r.rowsOf[r.from]) {
    const n = Math.max(...textOrdinals(row.text)) + 1;
    const ws = Array.from({ length: n }, (_, i) => i).filter((i) => f(row, i).includes('SONG_OF_MOSES')).map((i) => i + 1);
    if (ws.length) out[verseKey(row)] = ws;
  }
  return out;
};
const withCommon = <T>(edit: (v: Table) => void, f: () => T): T => {
  const was = JSON.stringify(common);
  edit(common);
  try { return f(); } finally { for (const k of Object.keys(common)) delete common[k]; Object.assign(common, JSON.parse(was)); }
};

// what the reference's pairs show, word by word (1-based lettered words, R-MELODY-WORDS): the words whose marks the probe changed
const MEASURED: Record<string, Record<string, number[]>> = {
  spiro: {
    'exo 14:29': [10, 11], 'exo 14:31': [14, 15], 'exo 15:1': [14, 16, 17], 'exo 15:2': [9, 11], 'exo 15:3': [4, 5], 'exo 15:4': [6, 8, 9],
    'exo 15:5': [3, 5], 'exo 15:6': [5, 7, 8], 'exo 15:7': [7, 8], 'exo 15:8': [8, 10], 'exo 15:9': [11, 12], 'exo 15:10': [7, 8],
    'exo 15:11': [8, 10, 11], 'exo 15:12': [3, 4], 'exo 15:13': [5, 7, 8], 'exo 15:14': [6, 7], 'exo 15:15': [10, 11, 12],
    'exo 15:16': [12, 13, 14], 'exo 15:17': [10, 11, 12], 'exo 15:18': [1, 3, 4], 'exo 15:19': [15, 17, 18], 'exo 15:21': [8, 10, 11],
  },
  // Rosowsky's probe sees every word the rule gives the Song in the span. Spiro's sees fewer: its TIPCHA AFTER="MERCHA"
  // context comes before its SONG_OF_MOSES="TRUE" one (Rosowsky's after), so a tipcha after a mercha sings plainly there
  // (Spiro 15:1 w15 W:/ROK:B/O73W after S71W.S, marks 2360–2365, unchanged), document order (context.ts)
  rosowsky: {
    'exo 14:29': [10, 11], 'exo 14:31': [14, 15], 'exo 15:1': [14, 15, 16, 17], 'exo 15:2': [9, 10, 11], 'exo 15:3': [4, 5], 'exo 15:4': [6, 7, 8, 9],
    'exo 15:5': [3, 4, 5], 'exo 15:6': [5, 6, 7, 8], 'exo 15:7': [7, 8], 'exo 15:8': [8, 9, 10], 'exo 15:9': [11, 12], 'exo 15:10': [7, 8],
    'exo 15:11': [8, 9, 10, 11], 'exo 15:12': [3, 4], 'exo 15:13': [5, 6, 7, 8], 'exo 15:14': [6, 7], 'exo 15:15': [10, 11, 12],
    'exo 15:16': [12, 13, 14], 'exo 15:17': [10, 11, 12], 'exo 15:18': [1, 2, 3, 4], 'exo 15:19': [15, 16, 17, 18], 'exo 15:21': [8, 9, 10, 11],
  },
};

describe('b42: the Song of Moses probe in Spiro and Rosowsky (R-SONG-TRUE-CLOSING)', () => {
  for (const c of CASES) {
    it(`positive control: ${c.id} base, probe and changed-marks are the door's bytes; marks ${c.first}–${c.last}; probe = base but pitches; the style is the described one`, () => {
      c.files.forEach((f, i) => expect([f, sha(golden(f))]).toEqual([f, c.shas[i]]));
      const g = base(c), p = probe(c);
      expect([Buffer.byteLength(g), Buffer.byteLength(p)]).toEqual([c.bytes, c.bytes]);
      const m = splitMarks(g).marks;
      expect([Number(/mark (\d+)/.exec(m[0])![1]), Number(/mark (\d+)/.exec(m.at(-1)!)![1]), m.length]).toEqual([c.first, c.last, c.last - c.first + 1]);
      expect(p.replace(/<(\d+),\d+>/g, '<$1,>')).toBe(g.replace(/<(\d+),\d+>/g, '<$1,>'));
      expect(p).not.toBe(g);
      expect(styleOf(c).name).toBe(c.style);
      expect([...styleOf(c).tropes.values()].some((t) => t.contexts.some((x) => x.attrs.SONG_OF_MOSES === 'TRUE'))).toBe(true);
      const r = run(styleOf(c)), rows = r.rowsOf[r.from];
      expect(`${rows[0].book} ${rows[0].chapter}:${rows[0].verse}-${rows.at(-1)!.chapter}:${rows.at(-1)!.verse}`).toBe('exo 14:26-15:26');
    });
    it(`BYTE GATE: ${c.style}, Exo 14:26–15:26, Play to end of Aliyah: byte for byte`, () => {
      const t = run(styleOf(c)).chant.text, d = firstDiff(t, base(c));
      expect(d?.report ?? 'byte-identical').toBe('byte-identical');
      expect(t).toBe(base(c));
    });
    it(`probe reproduced: ${c.id} with the door's probe tropedef (TRUE contexts at A) sings the door's probe bytes`, () => {
      const t = run(probeStyle(styleOf(c))).chant.text, d = firstDiff(t, probe(c));
      expect(d?.report ?? 'byte-identical').toBe('byte-identical');
    });
    it(`R-SONG-TRUE-CLOSING verified in ${c.id}: the probe's words are the rule's words that have a TRUE context, no more, no fewer`, () => {
      const s = styleOf(c);
      const measured = changedWords(c, base(c), probe(c));
      expect(measured).toEqual(MEASURED[c.id]);
      // ours: the rule's words, seen through the same probe
      expect(changedWords(c, run(s).chant.text, run(probeStyle(s)).chant.text)).toEqual(measured);
      // every measured word is a rule word
      const rule = ruleWords(s);
      for (const [k, ws] of Object.entries(measured)) expect([k, ws.filter((w) => !(rule[k] ?? []).includes(w))]).toEqual([k, []]);
      // the rule's verses with no measured word: none
      expect(Object.keys(rule).filter((k) => !(k in measured))).toEqual([]);
      // Rosowsky (TRUE contexts first in document order): the probe sees the rule's whole word set
      if (c.id === 'rosowsky') expect(measured).toEqual(rule);
    });
    it(`${c.id}: the probe needs both halves of the rule (TIPs alone miss 14:29, 14:31, 15:21; the closing words alone miss the verses the Common table does not list)`, () => {
      const s = styleOf(c), measured = MEASURED[c.id];
      const tips = new Set(s.melodies.filter((m) => /'Song of Moses'/.test(m.tip ?? '')).map((m) => m.loc));
      const notTip = Object.keys(measured).filter((k) => !tips.has(k.replace(/^exo (\d+):(\d+)$/, 'EXO$1:$2')));
      expect(notTip).toEqual(['exo 14:29', 'exo 14:31', 'exo 15:21']);
      const notCommon = Object.keys(measured).filter((k) => !(k in common));
      expect(notCommon).toEqual(['exo 15:3', 'exo 15:4', 'exo 15:5', 'exo 15:7', 'exo 15:8', 'exo 15:9', 'exo 15:10', 'exo 15:12', 'exo 15:14', 'exo 15:15']);
    });
    it(`the door's ${c.id} changed-marks listing, rebuilt line for line from the gated base and probe (verse labels from our rows)`, () => {
      const r = run(styleOf(c)), rows = r.rowsOf[r.from];
      const lines = changedMarks(base(c), probe(c), (n) => `${rows[n].chapter}:${rows[n].verse}`);
      expect(golden(c.files[2]).replace(/\n$/, '').split('\n')).toEqual(lines);
    });
    it(`red: ${c.style} with the Song sung plainly (no SONG_OF_MOSES context) is not the golden`, () => {
      expect(run(noSong(styleOf(c))).chant.text).not.toBe(base(c));
    });
    it(`red: ${c.id} without the closing words (14:29, 14:31, 15:21 out of the Common table) does not reproduce the probe; first diff at 14:29`, () => {
      const t = withCommon((v) => { delete v['exo 14:29']; delete v['exo 14:31']; delete v['exo 15:21']; }, () => run(probeStyle(styleOf(c))).chant.text);
      const d = firstDiff(t, probe(c));
      expect(d).not.toBeNull();
      const k = Number(/first differing mark: (\d+)/.exec(d!.report)![1]) + c.first;
      expect(/^14:29  marks \d+\.\.\d+  changed \d+: (\d+)/.exec(golden(c.files[2]))![1]).toBe(String(k));
    });
    it(`red: ${c.id} with the closing words and only the TIPs of the Common table's verses does not reproduce the probe; first diff at 15:3`, () => {
      // the TIPs kept only in the verses the Common table lists (with no TIP at all the style sings no Song: passages.ts)
      const s = styleOf(c), noTips = { ...s, melodies: s.melodies.filter((m) => !/'Song of Moses'/.test(m.tip ?? '')
        || m.loc.replace(/^EXO(\d+):(\d+)$/, 'exo $1:$2') in common) };
      const d = firstDiff(run(probeStyle(noTips)).chant.text, probe(c));
      expect(d).not.toBeNull();
      const k = Number(/first differing mark: (\d+)/.exec(d!.report)![1]) + c.first;
      expect(/\n15:3   marks \d+\.\.\d+  changed +\d+: (\d+)/.exec(golden(c.files[2]))![1]).toBe(String(k));
    });
  }
  it('the two styles\' TIPs are the same (so the probe verified one TIP shape), their Song changes differ (the TRUE contexts differ)', () => {
    const tipsOf = (c: Case) => styleOf(c).melodies.filter((m) => /'Song of Moses'/.test(m.tip ?? '')).map((m) => `${m.loc} ${m.startWord}-${m.endWord}`);
    expect(tipsOf(CASES[0])).toEqual(tipsOf(CASES[1]));
    expect(golden(CASES[0].files[2]).split('\n').map((l) => l.replace(/marks.*changed +(\d+).*/, '$1'))).not
      .toEqual(golden(CASES[1].files[2]).split('\n').map((l) => l.replace(/marks.*changed +(\d+).*/, '$1')));
  });
});

describe('b42: R-GROUP-REVIA (Rosowsky 14:28 w1)', () => {
  const c = CASES[1];
  // WA/Y.F$U74BW. HA/M.A81YIM … W:/)ET-HA/P.F74RF$I80YM: a MUNACH before a REVIA, the REVIA clause inside a ZAKEF_KATON one
  it('MUNACH sings BEFORE="REVIA" `^g C10 a6` (207 207 277 233 Hz), ours the same', () => {
    const want = ['[:index mark 2044][V <0,207>AH<326,207> ]', '[:index mark 2045][YY<0,207>AH<326,207> ]',
      "[:index mark 2046][SH<0,277>'U <326,277> ]", '[:index mark 2047][V <0,233>U <326,233> ]'];
    const at = (t: string) => splitMarks(t).marks.slice(2044 - c.first, 2048 - c.first);
    expect(at(base(c))).toEqual(want);
    expect(at(run(styleOf(c)).chant.text)).toEqual(want);
  });
  it('the style lists MUNACH TROPE_GROUP="ZAKEF_KATON" before BEFORE="REVIA" (so only the rule keeps it from this word)', () => {
    const ctx = styleOf(c).tropes.get('MUNACH')!.contexts.map((x) => JSON.stringify(x.attrs));
    const zk = ctx.indexOf(JSON.stringify({ TROPE_GROUP: 'ZAKEF_KATON' })), rv = ctx.indexOf(JSON.stringify({ BEFORE: 'REVIA' }));
    expect(zk >= 0 && rv > zk).toBe(true);
  });
});
