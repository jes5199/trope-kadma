// THE b39 GATE (reference batch 39, 2026-12-06: tt-handoff/shots/b39/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b39-*). TT6 6.0.422, base + PROBE as b35 (the probe tropedef: every NOTE of an IN_JOURNEY="1"
// context pitch A = 466, of "2" pitch E = 349), fresh launch, Play to end of Aliyah from each tab's first word:
//   1. "Ashkenazic - N.Schwartz", Mattot+Masei R'vi'i (Num 32:20–33:49): PROBE == base. Its IN_JOURNEY contexts are on
//      KADMA and ZAKEF_KATON only, and the journeys verses carry neither: nothing can fire (neither confirms nor
//      contradicts the table).
//   2. "Ashkenazic - J.Jacobson", B'ha'alotcha Chamishi (Num 10:11–34): the b35 verses and values; fewer words change
//      (IN_JOURNEY on MUNACH/KADMA/ZAKEF_KATON only) and 10:17 w1 (a tipcha) does not.
//   3. "Ashkenazic - Avery/Binder", Num 10:11–34: identical to b35 Weisberg/Binder, syllable for syllable.
// R-JOURNEY-VALUES-OTHER-STYLES: src/data/journeys.json (measured in Weisberg and Binder) applied in these three styles.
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
import journeys from '../../src/data/journeys.json';
import { readData, evidenceDir } from '../helpers/data';
import { verseRuns } from '../helpers/probeListing';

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
  mm4: { o: option('Mattot+Masei', 'Shabbat'), tab: 'REVII', span: 'num 32:20-33:49' },
};
const STYLES = { sch: 'Ashkenazic - N.Schwartz', jac: 'Ashkenazic - J.Jacobson', avery: 'Ashkenazic - Avery/Binder' };
type Case = { id: string; style: keyof typeof STYLES; span: keyof typeof SPANS; first: number; last: number; bytes: number; sha: string; probeSha: string;
  /** the README's IN_JOURNEY tropes for the style (the probe sees only words with one of these) */ tropes: string[];
  /** the table's verses in the span the probe cannot see in this style, with why */ unseen: Record<string, string> };
const CASES: Case[] = [
  { id: 'sch-mm4', style: 'sch', span: 'mm4', first: 4669, last: 7427, bytes: 108787, tropes: ['KADMA', 'ZAKEF_KATON'],
    sha: '3aee72b8492b7e0e2c139eb1c5384861078b567f90bcc44c033ab23147d9cabc', probeSha: '3aee72b8492b7e0e2c139eb1c5384861078b567f90bcc44c033ab23147d9cabc',
    unseen: Object.fromEntries(Object.keys(table).filter((k) => k.startsWith('num 33:')).map((k) => [k, 'no kadma or zakef katon in the verse'])) },
  { id: 'jac-bha5', style: 'jac', span: 'bha5', first: 3283, last: 4273, bytes: 39100, tropes: ['MUNACH', 'KADMA', 'ZAKEF_KATON'],
    sha: '79cbb893601a0dbba5349f5ffc838068fa8efd21437f3bed18930b2bdb412018', probeSha: '9f52e8dbd68829c3d42c5cfc693a26a7549c69bb70e274988106162bbc3e5afb',
    unseen: { 'num 10:17': 'its entry is w1 only, a tipcha: J.Jacobson has no TIPCHA IN_JOURNEY context' } },
  { id: 'avery-bha5', style: 'avery', span: 'bha5', first: 3341, last: 4348, bytes: 39618, tropes: [],
    sha: '0c0e702188156af2a95a2041954e4f92a618ac3c76ff2fbc00e484098d04950f', probeSha: '3cc73529cdc118d750d9eefc535958f39269b6d79620571e6cdaddaf01e15b9f', unseen: {} },
];
const base = (c: Case) => golden(`b39-${c.id}-base.txt`);
const probe = (c: Case) => golden(`b39-${c.id}-PROBE.txt`);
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
const noJourney = (s: Style) => mapContexts(s, (x) => (x.attrs.IN_JOURNEY ? null : x));
const probeStyle = (s: Style) => mapContexts(s, (x) => (x.attrs.IN_JOURNEY ? { ...x, notes: x.notes.map((n) => ({ ...n, pitch: x.attrs.IN_JOURNEY === '1' ? 'A' : 'E' })) } : x));
const pitches = (m: string) => [...m.matchAll(/<\d+,(\d+)>/g)].map((x) => Number(x[1]));
const journeyTropes = (s: Style) => [...s.tropes].filter(([, t]) => t.contexts.some((x) => x.attrs.IN_JOURNEY)).map(([k]) => k).sort();
const withEntry = <T>(verse: string, entry: Array<[number, number, string]> | undefined, f: () => T): T => {
  const was = table[verse];
  if (entry) table[verse] = entry; else delete table[verse];
  try { return f(); } finally { if (was) table[verse] = was; else delete table[verse]; }
};

describe('b39: the Journeys table in N.Schwartz, J.Jacobson and Avery/Binder (R-JOURNEY-VALUES-OTHER-STYLES)', () => {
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
    if (c.tropes.length) it(`data: ${STYLES[c.style]}'s IN_JOURNEY contexts are on ${c.tropes.join('/')} only (README)`, () => {
      expect(journeyTropes(styleOf(c))).toEqual([...c.tropes].sort());
    });
    it(`BYTE GATE: ${STYLES[c.style]}, ${SPANS[c.span].span}, Play to end of Aliyah: byte for byte`, () => {
      const t = ours(c), d = firstDiff(t, base(c));
      expect(d?.report ?? 'byte-identical').toBe('byte-identical');
      expect(t).toBe(base(c));
    });
    it(`probe reproduced: ${c.id} with the door's probe tropedef sings the door's probe bytes`, () => {
      const t = ours(c, probeStyle(styleOf(c))), d = firstDiff(t, probe(c));
      expect(d?.report ?? 'byte-identical').toBe('byte-identical');
    });
    it(`cross-check: ${c.id}: the table in journeys.json agrees with what the probe bytes show (verses, values, words)`, () => {
      const r = run(c), g = splitMarks(base(c)).marks, p = splitMarks(probe(c)).marks;
      expect(r.chant.text).toBe(base(c));
      const seen = new Map<string, Map<number, Set<string>>>();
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
      const rows = r.rowsOf[r.from], inSpan = Object.keys(table).filter((k) => rows.some((x) => verseKey(x) === k));
      // the probe's verses are the table's in this span, less the ones this style cannot show (each with its reason)
      expect([...seen.keys()].sort()).toEqual(inSpan.filter((k) => !(k in c.unseen)).sort());
      expect(Object.keys(c.unseen).every((k) => inSpan.includes(k))).toBe(true);
      for (const [k, words] of seen) {
        const vals = new Set([...words.values()].flatMap((s) => [...s]));
        expect([...vals], k).toEqual(table[k].map((x) => x[2]));
        expect([...words.keys()].every((n) => n >= table[k][0][0] && n <= table[k][0][1]), k).toBe(true);
      }
    });
  }
  // accents are Michigan-Claremont codes in the row text (63 kadma, 80 zakef katon, 73 tipcha; core/melody/tropeNames.ts)
  const codes = (text: string) => new Set(text.split(' ').flatMap((w) => [...w.matchAll(/\d\d/g)].map((m) => m[0])));
  /** the table entry's words of a row (1-based lettered words, R-MELODY-WORDS) */
  const entryWords = (text: string, k: string) => {
    const ord = textOrdinals(text);
    return text.split(' ').filter((_, i) => table[k].some(([a, b]) => ord[i] + 1 >= a && ord[i] + 1 <= b));
  };
  it('N.Schwartz: no word the table tags in Num 32:20-33:49 has a kadma (63) or zakef katon (80), so nothing could fire', () => {
    const c = CASES[0], r = run(c), rows = r.rowsOf[r.from];
    const tagged = rows.filter((x) => verseKey(x) in table);
    expect(tagged.length).toBe(Object.keys(c.unseen).length);
    const all = new Set(tagged.flatMap((x) => entryWords(x.text, verseKey(x)).flatMap((w) => [...codes(w)])));
    expect(['63', '80'].filter((x) => all.has(x))).toEqual([]);
    // README: "only tipcha, etnachta, silluq, munach, mercha + one 91" (+ meteg 35/95, sof pasuq 00, paseq 05). Its verses
    // were the whole-verse ones (33:11-36, 41-46); 33:37's entry is w1 only, a tipcha (the verse has a zakef, untagged)
    expect([...all].filter((x) => !['73', '92', '75', '74', '71', '91', '35', '95', '00', '05'].includes(x))).toEqual([]);
    expect(table['num 33:37']).toEqual([[1, 1, '2']]);
    expect(codes(rows.find((x) => verseKey(x) === 'num 33:37')!.text).has('80')).toBe(true);
    // positive control: the instrument sees a kadma and a zakef where there is one (Jacobson's changed 10:15)
    const j = run(CASES[1]), v = j.rowsOf[j.from].find((x) => verseKey(x) === 'num 10:15')!;
    expect(['63', '80'].every((x) => codes(v.text).has(x))).toBe(true);
    // and the probe tropedef changes nothing in our engine either
    expect(ours(c, probeStyle(styleOf(c)))).toBe(base(c));
  });
  it('J.Jacobson: 10:17 w1 (the table\'s only 10:17 word) is a tipcha (73), a trope with no IN_JOURNEY context in the style', () => {
    const c = CASES[1], r = run(c), row = r.rowsOf[r.from].find((x) => verseKey(x) === 'num 10:17')!;
    const words = row.text.split(' '), ord = textOrdinals(row.text);
    expect(table['num 10:17']).toEqual([[1, 1, '2']]);
    expect([...codes(words[ord.indexOf(0)])]).toEqual(['73']);
    expect(journeyTropes(styleOf(c))).not.toContain('TIPCHA');
  });
  it('Avery/Binder: syllable for syllable the same changes as b35 Weisberg/Binder (probe-vs-base pitch runs per verse)', () => {
    const runs = (b: string, p: string) => splitMarks(b).marks.map((m, i) => (pitches(m).join() === pitches(splitMarks(p).marks[i]).join() ? '-' : pitches(splitMarks(p).marks[i]).join()));
    const a = CASES[2];
    const w = runs(golden('b35-wei-bha5-base.txt'), golden('b35-wei-bha5-PROBE.txt')).filter((x) => x !== '-');
    expect(runs(base(a), probe(a)).filter((x) => x !== '-')).toEqual(w);
  });
  // reds
  it('red: the Journeys sung plainly (no IN_JOURNEY context) is not the golden (J.Jacobson, Avery/Binder); N.Schwartz the same (nothing fires)', () => {
    for (const c of CASES) expect(ours(c, noJourney(styleOf(c))) === base(c), c.id).toBe(c.style === 'sch');
  });
  it('red: the table matters (10:16 as value 1 in J.Jacobson; 10:17 whole-verse in Avery/Binder)', () => {
    const [, j, a] = CASES;
    expect(withEntry('num 10:16', [[1, table['num 10:16'][0][1], '1']], () => ours(j))).not.toBe(base(j));
    expect(withEntry('num 10:17', [[1, 13, '2']], () => ours(a, probeStyle(styleOf(a))))).not.toBe(probe(a));
  });
});

// The reference's per-verse runs (README 2: "Runs per verse: jac-bha5-verse-runs.txt (pitch x number of syllables, '-' =
// unchanged), against b35 Weisberg in the comparison file"; tt-handoff/shots/b39/, SHA256SUMS; copies b39-*verse-runs*),
// ungated until 2026-12-07: summaries of the gated base and probe bytes (b39 J.Jacobson, b35 Weisberg), rebuilt from them.
describe('b39: the door\'s verse runs (J.Jacobson, and b35 Weisberg for comparison)', () => {
  const lines = (f: string) => golden(f).replace(/\n$/, '').split('\n');
  const j = CASES.find((c) => c.id === 'jac-bha5')!;
  it('the door\'s bytes; each rebuilt line for line from its gated pair', () => {
    expect(sha(golden('b39-jac-bha5-verse-runs.txt'))).toBe('577478e13b12a4845cd04a0dfbdbe28e9b1218b8be62c43f727572e0979226d2');
    expect(sha(golden('b39-b35-weisberg-bha5-verse-runs-for-comparison.txt'))).toBe('8c40bc30282037f4b2ea25fc1f7ecdb0d7a451fdfe0233304fc497be00053225');
    expect(lines('b39-jac-bha5-verse-runs.txt')).toEqual(verseRuns(base(j), probe(j)));
    expect(lines('b39-b35-weisberg-bha5-verse-runs-for-comparison.txt')).toEqual(verseRuns(golden('b35-wei-bha5-base.txt'), golden('b35-wei-bha5-PROBE.txt')));
  });
  it('README 2: the same verses as b35 Weisberg but 10:17 (its w1 tipcha does not change in J.Jacobson), and fewer syllables changed in each', () => {
    const vs = (ls: string[]) => ls.map((l) => l.split(' ')[0]);
    const jac = lines('b39-jac-bha5-verse-runs.txt'), wei = lines('b39-b35-weisberg-bha5-verse-runs-for-comparison.txt');
    expect(vs(wei).filter((v) => v !== 'v6')).toEqual(vs(jac)); // v6 = 10:17 (v0 = 10:11)
    const r = run(j), rows = r.rowsOf[r.from];
    expect(`${rows[6].chapter}:${rows[6].verse}`).toBe('10:17');
    const changed = (l: string) => [...l.matchAll(/(\d+)x(\d+)/g)].reduce((a, m) => a + Number(m[2]), 0);
    for (const l of jac) expect(changed(l), l).toBeLessThan(changed(wei.find((x) => x.split(' ')[0] === l.split(' ')[0])!));
  });
  it('red: the J.Jacobson runs are not the Avery/Binder pair\'s', () => {
    const a = CASES.find((c) => c.id === 'avery-bha5')!;
    expect(verseRuns(base(a), probe(a))).not.toEqual(lines('b39-jac-bha5-verse-runs.txt'));
  });
});
