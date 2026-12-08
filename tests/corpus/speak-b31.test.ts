// THE b31 GATE (reference batch 31, 2026-12-05: tt-handoff/shots/b31/README.txt 1–2, SHA256SUMS verified; copies in
// tests/fixtures/golden/b31-*). TT6 6.0.422, fresh launch, B'shalach (Shabbat) R'vi'i EXO14:26-15:26, Play (with options)
// > "Play to end of Aliyah" from 14:26 w1:
//   2a. "Ashkenazic - Common Melody": 65,141 B, marks 1966–3625.   2b. "Ashkenazic - Avery/Binder": 63,350 B, marks 1915–3521.
// R-SONG-VALUES (resolved): which SONG_OF_MOSES value a word takes is in no data file; the original applies a fixed per-word
// table, which the reference measured with a runtime probe (1a/1b: a copy of tropedef.xml where every NOTE of a CONTEXT
// SONG_OF_MOSES=X has a pitch unique to X; marks and timing identical to 2a/2b). Our transcription is
// src/data/song-of-moses.json ("reference b31 runtime probe"); the cross-check below derives the table again from the probe
// bytes, word by word, and must equal it.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle } from '../../src/core/melody/styles';
import { textOrdinals, verseKey } from '../../src/core/melody/passages';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { DEFAULT_PREFS, tabRows } from '../../src/ui/store';
import { playSpan, readerChant, tabWords } from '../../src/ui/readerPlay';
import songOfMoses from '../../src/data/song-of-moses.json';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const db = parseReadings(readData('readings.jsonl'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const option: SedrotOption = parseSedrot(readData('encodings/sedrot.xml')).find((r) => r.name === "B'shalach")!.options.find((o) => o.name === 'Shabbat')!;
const sha = (b: Buffer | string) => createHash('sha256').update(b).digest('hex');

type Table = Record<string, Array<[number, number, string]>>;
const CASES = [
  { file: 'b31-2a-common-bshalach-rvii-exo14_26-15_26-play-to-end-of-aliyah.txt', probe: 'b31-1a-common-PROBE-tagged-pitches.txt',
    style: 'Ashkenazic - Common Melody', table: 'Chabad', first: 1966, last: 3625, bytes: 65141,
    sha: '419c17f153a32d559c06a2613bcc7e333a9391734a065eaf791a06bef51d3290', probeSha: 'ad8ae7d9238d587822ab4fa2ac32d6973b1a3f42cad04d1c8b4f1d5601b28b55',
    pitches: { 466: 'EndOfBook', 415: 'SofPasuk', 349: 'ZakefKaton' } as Record<number, string>, prefix: 'ChabadSongOfMoses' },
  { file: 'b31-2b-avery-binder-bshalach-rvii-exo14_26-15_26-play-to-end-of-aliyah.txt', probe: 'b31-1b-avery-binder-PROBE-tagged-pitches.txt',
    style: 'Ashkenazic - Avery/Binder', table: 'Binder', first: 1915, last: 3521, bytes: 63350,
    sha: 'c2cea938bf352d5aa7c389a38108adf7385c26af1310ec71b574da7bbd3501d0', probeSha: '2d74ef4f3d06bc32e2842a8837f366f554a6ee79b6bae7827c34481036ec6504',
    pitches: { 466: 'EarlyZakefKaton', 415: 'LateZakefKaton', 370: 'LateZakefKaton2', 349: 'Etnachta', 311: 'SofPasuk', 293: 'ShortSofPasuk' } as Record<number, string>,
    prefix: 'BinderSongOfMoses' },
];
type Case = (typeof CASES)[number];
const tables = songOfMoses.tables as unknown as Record<string, { measuredIn: string; verses: Table }>;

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
/** the style with no SONG_OF_MOSES context (the Song sung plainly) */
const noSong = (s: Style): Style => ({ ...s, tropes: new Map([...s.tropes].map(([k, t]) => [k, { ...t, contexts: t.contexts.filter((x) => !x.attrs.SONG_OF_MOSES) }])) });
const pitches = (m: string) => [...m.matchAll(/<\d+,(\d+)>/g)].map((x) => Number(x[1]));
/** run `f` with the table's entry for `verse` replaced (restored after) */
const withEntry = <T>(table: string, verse: string, entry: Array<[number, number, string]> | undefined, f: () => T): T => {
  const v = tables[table].verses, was = v[verse];
  if (entry) v[verse] = entry; else delete v[verse];
  try { return f(); } finally { if (was) v[verse] = was; else delete v[verse]; }
};

describe('b31: the Song of Moses per-word values (R-SONG-VALUES, door b31 runtime probe)', () => {
  for (const c of CASES) {
    it(`positive control: ${c.file} and its probe are the door's bytes; marks ${c.first}–${c.last}; the probe changes only pitches`, () => {
      const g = golden(c.file), p = golden(c.probe);
      expect([sha(g), Buffer.byteLength(g), sha(p), Buffer.byteLength(p)]).toEqual([c.sha, c.bytes, c.probeSha, c.bytes]);
      const m = splitMarks(g).marks;
      expect([Number(/mark (\d+)/.exec(m[0])![1]), Number(/mark (\d+)/.exec(m.at(-1)!)![1]), m.length]).toEqual([c.first, c.last, c.last - c.first + 1]);
      expect(p.replace(/<(\d+),\d+>/g, '<$1,>')).toBe(g.replace(/<(\d+),\d+>/g, '<$1,>'));
      expect(styleOf(c).name).toBe(c.style);
    });
    it(`${c.style}, Exo 14:26–15:26, Play to end of Aliyah: BYTE FOR BYTE`, () => {
      expect(ours(c)).toBe(golden(c.file));
    });
    it(`cross-check: the ${c.table} table in song-of-moses.json is exactly what the probe shows, word by word`, () => {
      const r = run(c), g = splitMarks(golden(c.file)).marks, p = splitMarks(golden(c.probe)).marks;
      expect(r.chant.text).toBe(golden(c.file)); // the mark → word map is valid only on the golden's marks
      const seen = new Map<string, Map<number, Set<string>>>(); // verse → lettered word (1-based) → tags
      g.forEach((gm, i) => {
        const gp = pitches(gm), pp = pitches(p[i]);
        if (gp.join() === pp.join()) return;
        const tags = new Set(pp.map((x) => c.pitches[x]));
        expect([...tags].every(Boolean), `mark ${c.first + i}: probe pitches ${pp} are all tag pitches`).toBe(true);
        const w = r.chant.marks.get(c.first + i)!;
        const row = r.rowsOf[w.part ?? r.from][w.verse];
        const ord = textOrdinals(row.text)[w.word] + 1;
        const k = verseKey({ book: row.book, chapter: row.chapter, verse: row.verse });
        if (!seen.has(k)) seen.set(k, new Map());
        const s = seen.get(k)!.get(ord) ?? new Set<string>();
        tags.forEach((t) => s.add(c.prefix + t));
        seen.get(k)!.set(ord, s);
      });
      // each probed word carries exactly one tag; contiguous runs of a tag become [first, last, tag]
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
      // no gap: every word the README lists is seen by the probe (its trope has a context for the tag in the measured style)
      expect(derived).toEqual(tables[c.table].verses);
      expect(tables[c.table].measuredIn).toBe(c.style);
    });
    it(`red: ${c.style} with the Song sung plainly (no SONG_OF_MOSES context) is not the golden`, () => {
      expect(ours(c, noSong(styleOf(c)))).not.toBe(golden(c.file));
    });
  }
  it('red: the table matters word by word (Common Melody without 15:2\'s ZakefKaton entry, or with SofPasuk from w8, is not the golden)', () => {
    const c = CASES[0];
    expect(withEntry('Chabad', 'exo 15:2', [[9, 11, 'ChabadSongOfMosesSofPasuk']], () => ours(c))).not.toBe(golden(c.file));
    expect(withEntry('Chabad', 'exo 15:2', [[7, 7, 'ChabadSongOfMosesZakefKaton'], [8, 11, 'ChabadSongOfMosesSofPasuk']], () => ours(c))).not.toBe(golden(c.file));
  });
  // README caveat: the probe is blind to a word whose trope has no context for the tag. 15:2 w6 (זֶה) is such a word: giving
  // it ZakefKaton changes nothing, so the table's "none" there is "unseen", not a measured absence.
  it('inconclusive: Common Melody with ZakefKaton on 15:2 w6 too sings the same (the probe cannot see w6)', () => {
    const c = CASES[0];
    expect(withEntry('Chabad', 'exo 15:2', [[6, 8, 'ChabadSongOfMosesZakefKaton'], [9, 11, 'ChabadSongOfMosesSofPasuk']], () => ours(c))).toBe(golden(c.file));
  });
  it('the tables use only their styles\' tags; a style uses one table; TRUE-valued styles use none', () => {
    const songValues = (s: Style) => new Set([...s.tropes.values()].flatMap((t) => t.contexts.map((x) => x.attrs.SONG_OF_MOSES).filter(Boolean)));
    for (const [name, t] of Object.entries(tables)) {
      const tags = new Set(Object.values(t.verses).flat().map((x) => x[2]));
      expect([...tags].every((x) => x.startsWith(`${name}SongOfMoses`)), name).toBe(true);
      expect([...tags].every((x) => songValues(styleOf(CASES.find((c) => c.table === name)!)).has(x)), name).toBe(true);
    }
    for (const s of styles) {
      const v = [...songValues(s)];
      expect(v.includes('TRUE') && v.length > 1, s.name).toBe(false);
    }
  });
});

// b31 3a (README item 3, added later the same day): "Ashkenazic - Weisberg" (3-weisberg-style.png), B'ha'alotcha, fresh
// launch, Chamishi (Num 10:11–34), 10:15 w1 selected (status "[Chanted with 'Journeys' melody.]  KADMA with KATON",
// tests/unit/status-b31.test.ts), Play to end of Aliyah: 10:15–10:34, 32,354 B, marks 3505–4326.
// BYTE GATE since 2026-12-05 (R-JOURNEY-VALUES resolved): the IN_JOURNEY values come from the original's fixed per-word
// table, measured by the reference b35 runtime probe (src/data/journeys.json; tests/corpus/speak-b35.test.ts). Until then a
// ratchet (the Journeys verses and 10:17 differed); the values were never fitted to this capture (owner request), and the
// flip tests that tried value patterns on it are gone.
const W3A = { file: 'b31-3a-weisberg-num10_15-34-play-to-end-of-aliyah.txt', bytes: 32354, first: 3505, last: 4326,
  sha: 'e453fa3ac02cb4dc78ea4b3e328818210b43a35c342692d41ad626c225e522c8' };
const bhaalotcha = parseSedrot(readData('encodings/sedrot.xml')).find((r) => r.name === "B'ha'alotcha")!.options[0];
const weisberg = chosenStyle(styles, 'Torah', 'Ashkenazic - Weisberg')!;
const chant3a = (style: Style = weisberg) => {
  const t = tabParts(bhaalotcha).find((x) => x.key === 'CHAMISHI')!;
  const l = tabRows(t, db);
  if ('error' in l) throw new Error(l.error);
  const w = tabWords(l.rows, l.nMain, t.range.book);
  const at = `${l.rows.findIndex((r) => r.chapter === 10 && r.verse === 15)}.0`;
  const sp = playSpan({ kind: 'mode', mode: 'aliyah' }, { anchor: at, focus: at }, w.groups, l.nMain);
  const r = readerChant(db, bhaalotcha, 'CHAMISHI', {}, sp, style, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
/** the style with no IN_JOURNEY context (the Journeys sung plainly) */
const noJourney = (s: Style): Style => ({ ...s, tropes: new Map([...s.tropes].map(([k, t]) => [k, { ...t, contexts: t.contexts.filter((x) => !x.attrs.IN_JOURNEY) }])) });

describe('b31 3a: Weisberg Num 10:15–34 (the Journeys, R-JOURNEY-VALUES)', () => {
  it('positive control: the copy is the door\'s bytes, marks 3505–4326; ours starts at the same mark', () => {
    const g = golden(W3A.file), m = splitMarks(g).marks;
    expect([sha(g), Buffer.byteLength(g)]).toEqual([W3A.sha, W3A.bytes]);
    expect([Number(/mark (\d+)/.exec(m[0])![1]), Number(/mark (\d+)/.exec(m.at(-1)!)![1]), m.length]).toEqual([W3A.first, W3A.last, 822]);
    expect(/mark (\d+)/.exec(splitMarks(chant3a()).marks[0])![1]).toBe('3505');
  });
  it('BYTE GATE: Weisberg, Num 10:15–34, Play to end of Aliyah: byte for byte', () => {
    const t = chant3a(), d = firstDiff(t, golden(W3A.file));
    expect(d?.report ?? 'byte-identical').toBe('byte-identical');
    expect(t).toBe(golden(W3A.file));
  });
  it('red: Weisberg with the Journeys sung plainly (no IN_JOURNEY context) is not the golden', () => {
    expect(chant3a(noJourney(weisberg))).not.toBe(golden(W3A.file));
  });
});
