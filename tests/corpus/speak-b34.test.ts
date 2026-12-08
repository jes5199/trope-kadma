// THE b34 GATE (reference batch 34, 2026-12-06: tt-handoff/shots/b34/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b34-*). TT6 6.0.422, fresh launch, B'shalach (Shabbat) R'vi'i Exo 14:26–15:26, Play (with options)
// > "Play to end of Aliyah" from the tab's first word:
//   1. "Ashkenazic - Weisberg" (Binder tags) and "Ashkenazic - Chabad" (Chabad tags): base + PROBE, the b31 runtime probe
//      again (a copy of tropedef.xml where every NOTE of a CONTEXT SONG_OF_MOSES=X has a pitch unique to X: Chabad tags
//      466 EndOfBook, 415 SofPasuk, 349 ZakefKaton; Binder tags 466 EarlyZK, 415 LateZK, 370 LateZK2, 349 Etnachta,
//      311 SofPasuk, 293 ShortSofPasuk). R-SONG-VALUES-OTHER-STYLES: Weisberg takes the b31 Avery/Binder table ("Binder"),
//      Chabad the b31 Common Melody table ("Chabad"), word for word.
//   2. "Ashkenazic - Spiro" (SONG_OF_MOSES="TRUE"): plain capture, 63,596 B, marks 1923–3536 (R-SONG-TRUE,
//      R-SONG-TRUE-CLOSING in src/core/melody/passages.ts).
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style, type Context } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle } from '../../src/core/melody/styles';
import { textOrdinals, verseKey } from '../../src/core/melody/passages';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { DEFAULT_PREFS, tabRows } from '../../src/ui/store';
import { playSpan, readerChant, tabWords } from '../../src/ui/readerPlay';
import songOfMoses from '../../src/data/song-of-moses.json';
import { readData, evidenceDir } from '../helpers/data';
import { verseRuns } from '../helpers/probeListing';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const db = parseReadings(readData('readings.jsonl'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const option: SedrotOption = parseSedrot(readData('encodings/sedrot.xml')).find((r) => r.name === "B'shalach")!.options.find((o) => o.name === 'Shabbat')!;
const sha = (b: string) => createHash('sha256').update(b).digest('hex');
type Table = Record<string, Array<[number, number, string]>>;
const tables = songOfMoses.tables as unknown as Record<string, { measuredIn: string; verses: Table }>;

/** the probe's pitch per tag, as the reference's README gives it (Hz in the speak string) and as a tropedef PITCH (the b35
 *  probe's A = 466, E = 349 in these styles; the rest a semitone scale from there) */
const PROBE = {
  Chabad: { 466: ['EndOfBook', 'A'], 415: ['SofPasuk', 'G'], 349: ['ZakefKaton', 'E'] },
  Binder: { 466: ['EarlyZakefKaton', 'A'], 415: ['LateZakefKaton', 'G'], 370: ['LateZakefKaton2', 'F'], 349: ['Etnachta', 'E'], 311: ['SofPasuk', 'D'], 293: ['ShortSofPasuk', 'C#'] },
} as Record<string, Record<number, [string, string]>>;
type Case = { id: string; style: string; table: string | null; first: number; last: number; bytes: number; sha: string; probeSha?: string };
const CASES: Case[] = [
  { id: 'wei', style: 'Ashkenazic - Weisberg', table: 'Binder', first: 1917, last: 3507, bytes: 62813,
    sha: 'a6fadcc083e7529cbd865bc0553e9622d883634522d0917ffee664fb4e7bce3f', probeSha: '84f343460f6872f3afe259c4bf32ae6193b5a4c0df72e8636669f09b2a301fec' },
  { id: 'chabad', style: 'Ashkenazic - Chabad', table: 'Chabad', first: 1937, last: 3578, bytes: 64538,
    sha: '71f80b1b3f7f06e13524d0e52cef93db13748a6624aa0abd2e0c03cd0f854815', probeSha: '94166f3d4835a648b9d9915c25bd5e6326b56282643c9ae2289c14fc919cee2b' },
  { id: 'spiro', style: 'Ashkenazic - Spiro', table: null, first: 1923, last: 3536, bytes: 63596,
    sha: 'df0c661a2471d4878726b1fab375cf54a4e6af9431e1eaadf67074564a9abe85' },
];
const base = (c: Case) => golden(`b34-${c.id}-bsh4-base.txt`);
const probe = (c: Case) => golden(`b34-${c.id}-bsh4-PROBE.txt`);
const styleOf = (c: Case) => chosenStyle(styles, 'Torah', c.style)!;

const run = (c: Case, style: Style = styleOf(c)) => {
  const t = tabParts(option).find((x) => x.key === 'REVII')!;
  const l = tabRows(t, db);
  if ('error' in l) throw new Error(l.error);
  const w = tabWords(l.rows, l.nMain, t.range.book);
  const sp = playSpan({ kind: 'mode', mode: 'aliyah' }, { anchor: '0.0', focus: '0.0' }, w.groups, l.nMain);
  const r = readerChant(db, option, 'REVII', {}, sp, style, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r;
};
const ours = (c: Case, style?: Style) => run(c, style).chant.text;
const mapContexts = (s: Style, f: (c: Context) => Context | null): Style => ({ ...s, tropes: new Map([...s.tropes].map(([k, t]) =>
  [k, { ...t, contexts: t.contexts.flatMap((x) => f(x) ?? []) }])) });
/** the style with no SONG_OF_MOSES context (the Song sung plainly) */
const noSong = (s: Style) => mapContexts(s, (x) => (x.attrs.SONG_OF_MOSES ? null : x));
/** the reference's probe tropedef: every NOTE of a SONG_OF_MOSES=X context gets X's probe pitch; durations untouched */
const probeStyle = (s: Style, table: string) => {
  const pitchOf = new Map(Object.values(PROBE[table]).map(([tag, p]) => [`${table}SongOfMoses${tag}`, p]));
  return mapContexts(s, (x) => (x.attrs.SONG_OF_MOSES ? { ...x, notes: x.notes.map((n) => ({ ...n, pitch: pitchOf.get(x.attrs.SONG_OF_MOSES)! })) } : x));
};
const pitches = (m: string) => [...m.matchAll(/<\d+,(\d+)>/g)].map((x) => Number(x[1]));
const withEntry = <T>(table: string, verse: string, entry: Array<[number, number, string]> | undefined, f: () => T): T => {
  const v = tables[table].verses, was = v[verse];
  if (entry) v[verse] = entry; else delete v[verse];
  try { return f(); } finally { if (was) v[verse] = was; else delete v[verse]; }
};

describe('b34: the Song of Moses in Weisberg, Chabad and Spiro (R-SONG-VALUES-OTHER-STYLES, R-SONG-TRUE)', () => {
  for (const c of CASES) {
    it(`positive control: ${c.id} base${c.probeSha ? ' and probe are' : ' is'} the door's bytes; marks ${c.first}–${c.last}; the style is the described one`, () => {
      const g = base(c);
      expect([sha(g), Buffer.byteLength(g)]).toEqual([c.sha, c.bytes]);
      const m = splitMarks(g).marks;
      expect([Number(/mark (\d+)/.exec(m[0])![1]), Number(/mark (\d+)/.exec(m.at(-1)!)![1]), m.length]).toEqual([c.first, c.last, c.last - c.first + 1]);
      expect(styleOf(c).name).toBe(c.style);
      if (c.probeSha) {
        const p = probe(c);
        expect([sha(p), Buffer.byteLength(p)]).toEqual([c.probeSha, c.bytes]);
        expect(p.replace(/<(\d+),\d+>/g, '<$1,>')).toBe(g.replace(/<(\d+),\d+>/g, '<$1,>'));
      }
      const x = run(c), r = x.rowsOf[x.from];
      expect(`${r[0].book} ${r[0].chapter}:${r[0].verse}-${r.at(-1)!.chapter}:${r.at(-1)!.verse}`).toBe('exo 14:26-15:26');
    });
    it(`BYTE GATE: ${c.style}, Exo 14:26–15:26, Play to end of Aliyah: byte for byte`, () => {
      const t = ours(c), d = firstDiff(t, base(c));
      expect(d?.report ?? 'byte-identical').toBe('byte-identical');
      expect(t).toBe(base(c));
    });
    it(`red: ${c.style} with the Song sung plainly (no SONG_OF_MOSES context) is not the golden`, () => {
      expect(ours(c, noSong(styleOf(c)))).not.toBe(base(c));
    });
  }
  for (const c of CASES.filter((x) => x.table)) {
    const table = c.table!;
    it(`the ${c.style} style uses the ${table} tags, so the ${table} table (measured in ${tables[table].measuredIn})`, () => {
      const used = new Set([...styleOf(c).tropes.values()].flatMap((t) => t.contexts.map((x) => x.attrs.SONG_OF_MOSES).filter(Boolean)));
      expect([...used].sort()).toEqual(Object.values(PROBE[table]).map(([t]) => `${table}SongOfMoses${t}`).filter((t) => used.has(t)).sort());
      expect(used.size > 0).toBe(true);
    });
    it(`probe reproduced: ${c.id} with the door's probe tropedef sings the door's probe bytes`, () => {
      const t = ours(c, probeStyle(styleOf(c), table)), d = firstDiff(t, probe(c));
      expect(d?.report ?? 'byte-identical').toBe('byte-identical');
    });
    it(`cross-check: the ${table} table is exactly what the ${c.id} probe shows, word by word`, () => {
      const r = run(c), g = splitMarks(base(c)).marks, p = splitMarks(probe(c)).marks;
      expect(r.chant.text).toBe(base(c)); // the mark → word map is valid only on the golden's marks
      const seen = new Map<string, Map<number, Set<string>>>();
      g.forEach((gm, i) => {
        const gp = pitches(gm), pp = pitches(p[i]);
        if (gp.join() === pp.join()) return;
        const tags = new Set(pp.map((x) => PROBE[table][x]?.[0]));
        expect([...tags].every(Boolean), `mark ${c.first + i}: probe pitches ${pp} are all tag pitches`).toBe(true);
        const w = r.chant.marks.get(c.first + i)!;
        const row = r.rowsOf[w.part ?? r.from][w.verse];
        const ord = textOrdinals(row.text)[w.word] + 1;
        const k = verseKey({ book: row.book, chapter: row.chapter, verse: row.verse });
        if (!seen.has(k)) seen.set(k, new Map());
        const s = seen.get(k)!.get(ord) ?? new Set<string>();
        tags.forEach((t) => s.add(`${table}SongOfMoses${t}`));
        seen.get(k)!.set(ord, s);
      });
      const derived: Table = {};
      for (const [k, words] of seen) {
        const runs: Array<[number, number, string]> = [];
        for (const [n, s] of [...words].sort((a, b) => a[0] - b[0])) {
          expect(s.size, `${k} w${n}: one tag`).toBe(1);
          const tag = [...s][0], last = runs.at(-1);
          if (last && last[2] === tag && last[1] === n - 1) last[1] = n; else runs.push([n, n, tag]);
        }
        derived[k] = runs;
      }
      expect(derived).toEqual(tables[table].verses);
    });
  }
  it('red: the probe reproduction sees the table (Weisberg with 15:2 w7-8 LateZK2 dropped; Chabad with 15:2 ZakefKaton dropped)', () => {
    const [w, ch] = CASES;
    expect(withEntry('Binder', 'exo 15:2', [[1, 3, 'BinderSongOfMosesEarlyZakefKaton'], [4, 5, 'BinderSongOfMosesEtnachta'], [9, 11, 'BinderSongOfMosesSofPasuk']],
      () => ours(w, probeStyle(styleOf(w), 'Binder')))).not.toBe(probe(w));
    expect(withEntry('Chabad', 'exo 15:2', [[9, 11, 'ChabadSongOfMosesSofPasuk']], () => ours(ch, probeStyle(styleOf(ch), 'Chabad')))).not.toBe(probe(ch));
  });
  // Spiro has no MELODY TIP on 14:29, 14:31 or 15:21, yet the original sings the Song there: R-SONG-TRUE-CLOSING (the
  // Common table's SofPasuk/EndOfBook words also carry SONG_OF_MOSES in a TRUE style). Without it the bytes move at
  // 14:29 w10. (The table's ZakefKaton words, excluded, change nothing in Spiro either way: docs/M2-RESEARCH.md.)
  it('red: Spiro without the Common table\'s closing words (14:29, 14:31, 15:21 dropped from it) is not the golden', () => {
    const s = CASES[2];
    const t = withEntry('Chabad', 'exo 14:29', undefined, () => withEntry('Chabad', 'exo 14:31', undefined, () =>
      withEntry('Chabad', 'exo 15:21', undefined, () => ours(s))));
    expect(t).not.toBe(base(s));
    const d = firstDiff(t, base(s))!;
    expect(d.report).toMatch(/first differing mark: 240 /); // mark 2163 = 14:29 w10, the first closing word without a TIP
  });
  it('Spiro: inside the Song its TIPs start exactly where the Common table\'s SofPasuk run starts (the data agree: 9 of 9)', () => {
    const spiro = styleOf(CASES[2]);
    const tips = new Map(spiro.melodies.filter((m) => /'Song of Moses'/.test(m.tip ?? '')).map((m) => {
      const r = /^EXO(\d+):(\d+)$/.exec(m.loc)!; return [`exo ${r[1]}:${r[2]}`, m.startWord];
    }));
    const sof = Object.entries(tables.Chabad.verses).flatMap(([k, rs]) => rs.filter((x) => x[2].endsWith('SofPasuk')).map((x) => [k, x[0]] as const));
    const both = sof.filter(([k]) => tips.has(k));
    expect(both.length).toBe(9);
    for (const [k, a] of both) expect(tips.get(k), k).toBe(a);
    expect(sof.filter(([k]) => !tips.has(k)).map(([k]) => k)).toEqual(['exo 15:21']);
  });
});

// The reference's per-verse runs (README 1: "*-verse-runs.txt: per verse v (v0 = 14:26), pitch x syllables, '-' = unchanged";
// tt-handoff/shots/b34/, SHA256SUMS; copies b34-*-bsh4-verse-runs.txt), ungated until 2026-12-07: a summary of the
// base and probe bytes gated above, rebuilt from them (tests/helpers/probeListing.ts), its verse numbers checked.
describe('b34: the door\'s verse runs (b34-{wei,chabad}-bsh4-verse-runs.txt)', () => {
  const RUNS = {
    wei: ['b34-wei-bsh4-verse-runs.txt', 'bb026f6b41092ca73c7631424ef02c46eab28e476cf58b7d6192ab4f4d49fec5'],
    chabad: ['b34-chabad-bsh4-verse-runs.txt', '50090117617a2197d554d79b8986ed35fdef0032b8011b72ca7befea651574b1'],
  } as const;
  const door = (id: keyof typeof RUNS) => golden(RUNS[id][0]).replace(/\n$/, '').split('\n');
  for (const id of ['wei', 'chabad'] as const) {
    const c = CASES.find((x) => x.id === id)!;
    it(`${id}: the door's bytes, rebuilt line for line from the gated base and probe; v0 = 14:26 and the verses it lists are the table's`, () => {
      expect(sha(golden(RUNS[id][0]))).toBe(RUNS[id][1]);
      const runs = verseRuns(base(c), probe(c));
      expect(door(id)).toEqual(runs);
      const r = run(c), rows = r.rowsOf[r.from];
      expect(`${rows[0].chapter}:${rows[0].verse}`).toBe('14:26');
      const listed = runs.map((l) => verseKey(rows[Number(/^v(\d+)/.exec(l)![1])]));
      const t = tables[c.table!].verses;
      expect(listed.every((k) => k in t), listed.filter((k) => !(k in t)).join()).toBe(true);
    });
  }
  it('red: the Weisberg runs are not the Chabad pair\'s (different tags)', () => {
    const [w, ch] = CASES;
    expect(verseRuns(base(ch), probe(ch))).not.toEqual(door('wei'));
    expect(verseRuns(base(w), probe(w))).not.toEqual(door('chabad'));
  });
});
