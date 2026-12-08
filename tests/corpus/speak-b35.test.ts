// THE b35 GATE (reference batch 35, 2026-12-05: tt-handoff/shots/b35/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b35-*). TT6 6.0.422, fresh launch, Play (with options) > "Play to end of Aliyah" from each tab's
// first word, in "Ashkenazic - Weisberg" (wei-style.png) and "Ashkenazic - Binder" (bin-style.png):
//   bha5 B'ha'alotcha Chamishi Num 10:11–34, bha6 Shishi 10:35–11:29, mm4 Mattot+Masei R'vi'i 32:20–33:49.
// R-JOURNEY-VALUES (resolved): which IN_JOURNEY value ("1"/"2") a word takes is in no data file; the original applies a
// fixed per-word table, which the reference measured with the b31 runtime probe (a copy of tropedef.xml where every NOTE of a
// CONTEXT IN_JOURNEY="1" has pitch A and of "2" pitch E; output 466 = 1, 349 = 2; marks and timing identical to the base
// captures). Our transcription is src/data/journeys.json; the cross-check below derives the table again from the probe
// bytes, word by word, and must agree with it; and our engine run on the same probe tropedef must give the reference's probe
// bytes, which pins what the probe cannot see from the marks alone (10:17 etc. w1 ONLY: w2, an etnachta, is untagged).
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style, type Context } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle } from '../../src/core/melody/styles';
import { journeysAttribs, textOrdinals, verseKey } from '../../src/core/melody/passages';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { DEFAULT_PREFS, tabRows } from '../../src/ui/store';
import { playSpan, readerChant, tabWords } from '../../src/ui/readerPlay';
import journeys from '../../src/data/journeys.json';
import { readData, evidenceDir } from '../helpers/data';
import { perVerseSyllables, probeVerses } from '../helpers/probeListing';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const db = parseReadings(readData('readings.jsonl'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const option = (reading: string, name: string): SedrotOption => sedrot.find((r) => r.name === reading)!.options.find((o) => o.name === name)!;
const sha = (b: string) => createHash('sha256').update(b).digest('hex');
type Table = Record<string, Array<[number, number, string]>>;
const table = journeys.verses as unknown as Table;

const SPANS = {
  bha5: { o: option("B'ha'alotcha", 'Shabbat'), tab: 'CHAMISHI', span: 'num 10:11-10:34' },
  bha6: { o: option("B'ha'alotcha", 'Shabbat'), tab: 'SHISHI', span: 'num 10:35-11:29' },
  mm4: { o: option('Mattot+Masei', 'Shabbat'), tab: 'REVII', span: 'num 32:20-33:49' },
};
const STYLES = { wei: 'Ashkenazic - Weisberg', bin: 'Ashkenazic - Binder' };
type Case = { id: string; style: keyof typeof STYLES; span: keyof typeof SPANS; first: number; last: number; bytes: number; sha: string; probeSha: string };
const CASES: Case[] = [
  { id: 'wei-bha5', style: 'wei', span: 'bha5', first: 3319, last: 4326, bytes: 39620, sha: 'abf76b98b0767a2bb60afa565078a6c06ea743a23936166567ee41fc49eec463', probeSha: '2aeceef31dba2fa6cca643127cd02f234fead9f77a45a2285af03a73802ae01c' },
  { id: 'wei-bha6', style: 'wei', span: 'bha6', first: 4328, last: 6298, bytes: 77137, sha: 'fb1285e0c00479c5a789ba6767dc1f46d4e4de494a31251ce628bff1c7b48e17', probeSha: 'fb1285e0c00479c5a789ba6767dc1f46d4e4de494a31251ce628bff1c7b48e17' },
  { id: 'wei-mm4', style: 'wei', span: 'mm4', first: 4679, last: 7441, bytes: 108910, sha: '1010f12a4c68ffd12cca78e681444518e06b938038be97bcd1ef31806cd0c51d', probeSha: '9a3f1c74b7c0699e8fb94b106e020cc456ef99943a8ab507924eb4b625496a22' },
  { id: 'bin-bha5', style: 'bin', span: 'bha5', first: 3312, last: 4317, bytes: 39550, sha: '6160de9c393ee2adf2ca6715e6dd47df11c228e04b29d5e574cbf3f1f540a2bb', probeSha: '3a9166b90d1389ef7d6a986bdd7d094656b6ab5acbcc2d5e831bccde12d78315' },
  { id: 'bin-bha6', style: 'bin', span: 'bha6', first: 4319, last: 6289, bytes: 77133, sha: '020a59d1a84284e6d29740dccf600a0101bb1a131a44da8415e361262845a1da', probeSha: '020a59d1a84284e6d29740dccf600a0101bb1a131a44da8415e361262845a1da' },
  { id: 'bin-mm4', style: 'bin', span: 'mm4', first: 4672, last: 7431, bytes: 108806, sha: 'e6c4c2ccced599a407877fb1dd23950e69ba38c4618dedadfe3982912b0348f2', probeSha: '0bcf14ac1b157568d9a13e59353f213681d16e98a5fe24244e459f671e69938e' },
];
const base = (c: Case) => golden(`b35-${c.id}-base.txt`);
const probe = (c: Case) => golden(`b35-${c.id}-PROBE.txt`);
const styleOf = (c: Case) => chosenStyle(styles, 'Torah', STYLES[c.style])!;
const PITCH: Record<number, string> = { 466: '1', 349: '2' };

const run = (c: Case, style: Style = styleOf(c)) => {
  const s = SPANS[c.span];
  const t = tabParts(s.o).find((x) => x.key === s.tab)!;
  const l = tabRows(t, db);
  if ('error' in l) throw new Error(l.error);
  const w = tabWords(l.rows, l.nMain, t.range.book);
  const sp = playSpan({ kind: 'mode', mode: 'aliyah' }, { anchor: '0.0', focus: '0.0' }, w.groups, l.nMain);
  const r = readerChant(db, s.o, s.tab, {}, sp, style, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r;
};
const ours = (c: Case, style?: Style) => run(c, style).chant.text;
const mapContexts = (s: Style, f: (c: Context) => Context | null): Style => ({ ...s, tropes: new Map([...s.tropes].map(([k, t]) =>
  [k, { ...t, contexts: t.contexts.flatMap((x) => f(x) ?? []) }])) });
/** the style with no IN_JOURNEY context (the Journeys sung plainly) */
const noJourney = (s: Style) => mapContexts(s, (x) => (x.attrs.IN_JOURNEY ? null : x));
/** the reference's probe tropedef: every NOTE of an IN_JOURNEY="1" context pitch A, of "2" pitch E; durations untouched */
const probeStyle = (s: Style) => mapContexts(s, (x) => (x.attrs.IN_JOURNEY ? { ...x, notes: x.notes.map((n) => ({ ...n, pitch: x.attrs.IN_JOURNEY === '1' ? 'A' : 'E' })) } : x));
const pitches = (m: string) => [...m.matchAll(/<\d+,(\d+)>/g)].map((x) => Number(x[1]));
/** run `f` with the table's entry for `verse` replaced (restored after) */
const withEntry = <T>(verse: string, entry: Array<[number, number, string]> | undefined, f: () => T): T => {
  const was = table[verse];
  if (entry) table[verse] = entry; else delete table[verse];
  try { return f(); } finally { if (was) table[verse] = was; else delete table[verse]; }
};

describe('b35: the Journeys per-word values (R-JOURNEY-VALUES, door b35 runtime probe)', () => {
  for (const c of CASES) {
    it(`positive control: ${c.id} base and probe are the door's bytes; marks ${c.first}–${c.last}; the probe changes only pitches; the span and style are the described ones`, () => {
      const g = base(c), p = probe(c);
      expect([sha(g), Buffer.byteLength(g), sha(p), Buffer.byteLength(p)]).toEqual([c.sha, c.bytes, c.probeSha, c.bytes]);
      const m = splitMarks(g).marks;
      expect([Number(/mark (\d+)/.exec(m[0])![1]), Number(/mark (\d+)/.exec(m.at(-1)!)![1]), m.length]).toEqual([c.first, c.last, c.last - c.first + 1]);
      expect(p.replace(/<(\d+),\d+>/g, '<$1,>')).toBe(g.replace(/<(\d+),\d+>/g, '<$1,>'));
      expect(styleOf(c).name).toBe(STYLES[c.style]);
      const x = run(c), r = x.rowsOf[x.from];
      expect(`${r[0].book} ${r[0].chapter}:${r[0].verse}-${r.at(-1)!.chapter}:${r.at(-1)!.verse}`).toBe(SPANS[c.span].span);
    });
    it(`BYTE GATE: ${STYLES[c.style]}, ${SPANS[c.span].span}, Play to end of Aliyah: byte for byte`, () => {
      const t = ours(c), d = firstDiff(t, base(c));
      expect(d?.report ?? 'byte-identical').toBe('byte-identical');
      expect(t).toBe(base(c));
    });
    it(`probe reproduced: ${c.id} with the door's probe tropedef sings the door's probe bytes (every tagged and every untagged word)`, () => {
      const t = ours(c, probeStyle(styleOf(c))), d = firstDiff(t, probe(c));
      expect(d?.report ?? 'byte-identical').toBe('byte-identical');
    });
    it(`cross-check: ${c.id}: the table in journeys.json is what the probe bytes show, verse by verse and word by word`, () => {
      const r = run(c), g = splitMarks(base(c)).marks, p = splitMarks(probe(c)).marks;
      expect(r.chant.text).toBe(base(c)); // the mark → word map is valid only on the golden's marks
      const seen = new Map<string, Map<number, Set<string>>>(); // verse → lettered word (1-based) → values
      g.forEach((gm, i) => {
        const gp = pitches(gm), pp = pitches(p[i]);
        if (gp.join() === pp.join()) return;
        const vals = new Set(pp.map((x) => PITCH[x]));
        expect([...vals].every(Boolean), `mark ${c.first + i}: probe pitches ${pp} are all value pitches`).toBe(true);
        const w = r.chant.marks.get(c.first + i)!;
        const row = r.rowsOf[w.part ?? r.from][w.verse];
        const ord = textOrdinals(row.text)[w.word] + 1;
        const k = verseKey({ book: row.book, chapter: row.chapter, verse: row.verse });
        if (!seen.has(k)) seen.set(k, new Map());
        const s = seen.get(k)!.get(ord) ?? new Set<string>();
        vals.forEach((v) => s.add(v));
        seen.get(k)!.set(ord, s);
      });
      // derived: per verse, its one value and the words the probe saw changed
      const derived: Record<string, { value: string; words: number[] }> = {};
      for (const [k, words] of seen) {
        const vals = new Set([...words.values()].flatMap((s) => [...s]));
        expect(vals.size, `${k}: one value`).toBe(1);
        derived[k] = { value: [...vals][0], words: [...words.keys()].sort((a, b) => a - b) };
      }
      const rows = r.rowsOf[r.from], inSpan = Object.keys(table).filter((k) => rows.some((x) => verseKey(x) === k));
      // the table's verses in this span are exactly the probe's, with the same value; every seen word inside its entry
      expect(Object.keys(derived).sort()).toEqual(inSpan.sort());
      for (const [k, d] of Object.entries(derived)) {
        const e = table[k];
        expect(e.map((x) => x[2]), k).toEqual([d.value]);
        expect(d.words.every((n) => n >= e[0][0] && n <= e[0][1]), `${k}: words ${d.words} in ${e[0]}`).toBe(true);
        // a w1-only entry: the probe saw w1 changed (the next word, untagged, is pinned by the reproduction test)
        if (e[0][1] === 1) expect(d.words, k).toEqual([1]);
      }
      // the whole-verse entries end at the verse's last lettered word
      for (const k of inSpan) {
        const row = rows.find((x) => verseKey(x) === k)!, n = Math.max(...textOrdinals(row.text)) + 1;
        expect([1, n].includes(table[k][0][1]), `${k}: [1, 1] or [1, ${n}]`).toBe(true);
      }
    });
  }
  it('Weisberg and Binder: identical tags (the probe-vs-base diff marks are the same verses, words and values)', () => {
    const tagged = (c: Case) => {
      const g = splitMarks(base(c)).marks, p = splitMarks(probe(c)).marks;
      return g.flatMap((gm, i) => (pitches(gm).join() === pitches(p[i]).join() ? [] : [pitches(p[i]).map((x) => PITCH[x]).join('')])).length;
    };
    for (const sp of ['bha5', 'bha6', 'mm4'] as const) {
      const [w, b] = (['wei', 'bin'] as const).map((s) => CASES.find((c) => c.style === s && c.span === sp)!);
      expect(tagged(w) > 0 || sp === 'bha6', sp).toBe(true);
      expect(tagged(w), sp).toBe(tagged(b));
    }
  });
  // reds: each must go red without the thing it tests
  // bha6 has no tagged word: sung plainly it is the same call, bar its mark NUMBERS (they count the reading's notes from
  // its start, Chamishi's Journeys included)
  const bare = (t: string) => t.replace(/\[:index mark \d+\]/g, '');
  it('red: the Journeys sung plainly (no IN_JOURNEY context) is not the golden (bha5 and mm4, both styles); bha6 is the same but for its mark numbers', () => {
    for (const c of CASES) {
      const t = ours(c, noJourney(styleOf(c)));
      expect(t, c.id).not.toBe(base(c));
      expect(bare(t) === bare(base(c)), c.id).toBe(c.span === 'bha6');
    }
  });
  it('red: the table matters word by word (10:17 as a whole verse, or without its w1; 33:20 with value 1)', () => {
    const c = CASES[0], m = CASES[2];
    expect(withEntry('num 10:17', [[1, 13, '2']], () => ours(c))).not.toBe(base(c));
    expect(withEntry('num 10:17', undefined, () => ours(c))).not.toBe(base(c));
    expect(withEntry('num 33:20', [[1, 5, '1']], () => ours(m))).not.toBe(base(m));
  });
  it('red: the probe reproduction sees a w1-only entry made whole (10:17 to [1, 13] changes the probe bytes)', () => {
    const c = CASES[0];
    expect(withEntry('num 10:17', [[1, 13, '2']], () => ours(c, probeStyle(styleOf(c))))).not.toBe(probe(c));
  });
  it('the table applies in exactly the styles with IN_JOURNEY contexts (14: Weisberg, Binder and 12 uncaptured)', () => {
    const on = styles.filter((s) => journeysAttribs(s) !== null).map((s) => s.name);
    expect(on.length).toBe(14);
    expect(on).toEqual(expect.arrayContaining(Object.values(STYLES)));
    expect(journeys.measuredIn).toEqual(Object.values(STYLES));
    expect(styles.filter((s) => [...s.tropes.values()].some((t) => t.contexts.some((x) => x.attrs.IN_JOURNEY))).map((s) => s.name)).toEqual(on);
  });
});

// The reference's per-verse listing (tt-handoff/shots/b35/per-verse-syllables.txt, SHA256SUMS; copy b35-per-verse-syllables.txt),
// ungated until 2026-12-07: README "per-verse-syllables.txt lists every tagged verse syllable by syllable (Weisberg)".
// It is a summary of the base and probe bytes gated above, so the check is that the summary IS those bytes (format in
// tests/helpers/probeListing.ts) and that its verse numbers are the table's verses.
describe('b35: the door\'s per-verse syllable listing (b35-per-verse-syllables.txt)', () => {
  const LISTING_SHA = '16b8ae4cf33a9efc5789340faea192c2513b6875cdad849eeed6fd865aea4879';
  const door = () => golden('b35-per-verse-syllables.txt').replace(/\n$/, '').split('\n');
  const [w5, w6, wm] = CASES;
  const rebuilt = (c: Case) => perVerseSyllables(base(c), probe(c));
  it('the door\'s bytes; Weisberg bha5 (9 verses + its pitchsets line) then Weisberg mm4 (31 + 1), rebuilt line for line from the gated pairs', () => {
    expect(sha(golden('b35-per-verse-syllables.txt'))).toBe(LISTING_SHA);
    expect([w5.id, w6.id, wm.id]).toEqual(['wei-bha5', 'wei-bha6', 'wei-mm4']);
    expect([rebuilt(w5).length, rebuilt(wm).length]).toEqual([10, 32]);
    expect(door()).toEqual([...rebuilt(w5), ...rebuilt(wm)]);
    expect(rebuilt(w6)).toEqual(['pitchsets {} verses 31']); // bha6: nothing tagged (not in the listing)
  });
  it('its vN count from the tab\'s first verse, and the verses it lists are exactly journeys.json\'s in the span', () => {
    for (const c of [w5, wm]) {
      const r = run(c), rows = r.rowsOf[r.from];
      expect(probeVerses(base(c), probe(c)).length, c.id).toBe(rows.length);
      const listed = rebuilt(c).filter((l) => l.startsWith('v')).map((l) => verseKey(rows[Number(/^v(\d+)/.exec(l)![1])]));
      expect(listed.sort(), c.id).toEqual(Object.keys(table).filter((k) => rows.some((x) => verseKey(x) === k)).sort());
    }
    expect(door()[0].startsWith('v4  ')).toBe(true); // README: bha5 v0 = 10:11, so v4 = 10:15, the first value-1 verse
  });
  it('Binder: the same listing, line for line, in both spans (README: "Weisberg and Binder give IDENTICAL tags")', () => {
    const [b5, , bm] = CASES.filter((c) => c.style === 'bin');
    expect(rebuilt(b5)).toEqual(rebuilt(w5));
    expect(rebuilt(bm)).toEqual(rebuilt(wm));
  });
  it('red: the listing is not what the verses counted from 1 give', () => {
    const from1 = rebuilt(w5).map((l) => l.replace(/^v(\d+)/, (_m, n) => `v${Number(n) + 1}`));
    expect(from1).not.toEqual(door().slice(0, 10));
  });
});
