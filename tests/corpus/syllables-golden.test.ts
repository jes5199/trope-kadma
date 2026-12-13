// Syllabifier vs the golden DECtalk string, verse by verse (segment k = verse k of Gen 1:1–6:8).
// Blocking: Gen 1:1–1:5 (no allowlist). Ratchet: Gen 1:1–2:3 and 2:4–6:8 against
// tests/fixtures/golden/m2-known-diffs.json#syllables (a new diff fails, a fixed one must be deleted).
import fs from 'node:fs'; import path from 'node:path';
import { parseSpeak } from '../../src/core/speak/parse';
import { syllables, verseSegments } from '../../src/core/speak/golden';
import { parseReadings } from '../../src/core/readings';
import { tokenizeVerse } from '../../src/core/notation/tokenize';
import { syllabifyWord, sig, type Syllable } from '../../src/core/syllables/syllabify';
import { readData, readEvidence } from '../helpers/data';

type Diff = { ref: string; ours: string; golden: string; words?: string[]; reason?: string; hypothesis?: string };
type VerseResult = { ref: string; k: number; ours: string[]; golden: string[]; words: string[][] };

const KNOWN = path.resolve(__dirname, '../fixtures/golden/m2-known-diffs.json');
let cache: VerseResult[] | null = null;
function results(): VerseResult[] {
  if (cache) return cache;
  const text = readEvidence('dectalk-speak-breisheet-rishon-207.txt').split('\n').filter((l) => l.trim()).pop()!;
  const segs = verseSegments(parseSpeak(text));
  const db = parseReadings(readData('readings.jsonl'));
  const refs = [1, 2, 3, 4, 5, 6].flatMap((c) => db.chapterVerses('gen', c)).filter((r) => r.chapter < 6 || r.verse <= 8);
  if (refs.length !== 146 || segs.length !== 150) throw new Error(`corpus shape: ${refs.length} verses, ${segs.length} segments`);
  cache = refs.map((row, k) => {
    const words = tokenizeVerse(row.text);
    const lastWord = words.map((w) => w.some((t) => t.t === 'letter')).lastIndexOf(true);
    const per: Syllable[][] = words.map((w, i) => syllabifyWord(w, { lastWordOfVerse: i === lastWord }));
    return {
      ref: `gen ${row.chapter}:${row.verse}`, k,
      ours: per.flat().map((s) => s.vowel + (s.stressed ? "'" : '')),
      golden: syllables(segs[k].marks).map((s) => s.vowel + (s.stressed ? "'" : '')),
      words: per.map((s, i) => [row.text.split(' ').filter(Boolean)[i], sig(s)]),
    };
  });
  return cache;
}
const diffsOf = (rs: VerseResult[]): Diff[] =>
  rs.filter((r) => r.ours.join(' ') !== r.golden.join(' '))
    .map((r) => ({ ref: r.ref, ours: r.ours.join(' '), golden: r.golden.join(' ') }));
const show = (ds: Diff[], rs: VerseResult[]) => ds.map((d) => {
  const r = rs.find((x) => x.ref === d.ref)!;
  return `${d.ref}: ours ${r.ours.length} syllables, golden ${r.golden.length}\n  ours   ${d.ours}\n  golden ${d.golden}\n  words  ${r.words.map((w) => `${w[0]}=[${w[1]}]`).join(' ')}`;
}).join('\n');

it('positive control: 146 verses, 1,120 golden syllables in 1:1–2:3 and 4,513 in 1:1–6:8', () => {
  const rs = results();
  expect(rs.slice(0, 34).reduce((a, r) => a + r.golden.length, 0)).toBe(1120);
  expect(rs.reduce((a, r) => a + r.golden.length, 0)).toBe(4513);
  expect(rs[0].ours.length).toBeGreaterThan(0);
});

it('BLOCKING: Gen 1:1–1:5, all 118 syllables match (count, vowel, stress)', () => {
  const rs = results().slice(0, 5);
  expect(rs.reduce((a, r) => a + r.golden.length, 0)).toBe(118);
  const ds = diffsOf(rs);
  expect(ds, show(ds, rs)).toEqual([]);
});

describe('ratchet vs m2-known-diffs.json#syllables', () => {
  const known = (JSON.parse(fs.readFileSync(KNOWN, 'utf8')) as { syllables: Diff[] }).syllables;
  it('every known entry is documented', () => {
    for (const d of known) expect(d.reason && d.hypothesis?.startsWith('R-SYL'), `${d.ref} needs reason + R-SYL hypothesis`).toBeTruthy();
  });
  for (const [name, a, b] of [['Gen 1:1–2:3', 0, 34], ['Gen 2:4–6:8', 34, 146]] as const) {
    it(`${name}: mismatches equal the known list`, () => {
      const rs = results().slice(a, b);
      const refs = new Set(rs.map((r) => r.ref));
      const got = diffsOf(rs);
      const want = known.filter((d) => refs.has(d.ref));
      const key = (d: Diff) => `${d.ref}|${d.ours}|${d.golden}`;
      const fresh = got.filter((d) => !want.some((w) => key(w) === key(d)));
      const fixed = want.filter((w) => !got.some((d) => key(w) === key(d)));
      expect(fresh, `NEW syllable mismatches (fix them, or list them with a reason + R-SYL hypothesis):\n${show(fresh, rs)}`).toEqual([]);
      expect(fixed.map((d) => d.ref), 'FIXED: delete these entries from m2-known-diffs.json#syllables').toEqual([]);
    });
  }
});

it('smoke: every read word in the whole corpus syllabifies, with a stressed syllable unless it is a maqaf proclitic', () => {
  const db = parseReadings(readData('readings.jsonl'));
  let words = 0;
  const empty: string[] = [], unstressed: string[] = [];
  for (const r of db.verses) {
    const toks = tokenizeVerse(r.text);
    toks.forEach((w, i) => {
      if (!w.some((t) => t.t === 'letter') || w[0].t === 'kq' && w[0].kind === 'ketiv') return;
      words++;
      const s = syllabifyWord(w, { lastWordOfVerse: i === toks.length - 1 });
      const raw = r.text.split(' ').filter(Boolean)[i];
      if (!s.length) empty.push(`${r.book} ${r.chapter}:${r.verse} ${raw}`);
      else if (!s.some((x) => x.stressed) && !w.some((t) => t.t === 'maqaf')) unstressed.push(`${r.book} ${r.chapter}:${r.verse} ${raw}`);
    });
  }
  expect(words).toBeGreaterThan(130000);
  // Known oddities in the source text (not syllabifier rules): two words whose
  // only accent is a meteg (they are joined to the next word without a maqaf). And one rule's word: the divine name sung
  // on its first syllable alone (R-NAME-PREPOS-FIRST, syllabify.ts N5): one chatef syllable, unstressed, as the golden
  // sings it (b65-8 `E1`, no `'`).
  expect(empty).toEqual([]); // Isa 66:25's unpointed `PPP` is a placeholder row, not a verse (R-PPP-ROW, tt-qmqe)
  expect(unstressed.sort()).toEqual(['2ki 5:27 W.75/B:/ZAR:(/:AKF', 'eze 36:4 14Y:HWIH?', 'hab 2:8 K.I75Y']);
}, 30_000); // whole-corpus sweep: 7.1 s at nice 19, load 13 (bead tt-mlb)
