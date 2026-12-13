// Corpus gate for the tokenizer: every word of every real verse tokenizes; the symbols the
// tokenizer sees equal the ruling table's keys (no unruled symbol, no stale ruling), with the same
// counts; unknown tokens equal the 'unknown' rulings; symbols.ts agrees with the rulings.
import fs from 'node:fs';
import path from 'node:path';
import { parseReadings } from '../../src/core/readings';
import { tokenizeWord, type Token } from '../../src/core/notation/tokenize';
import { ACCENTS, BRACKETS, CONSONANTS, VOWELS } from '../../src/core/notation/symbols';
import { readData } from '../helpers/data';

type Entry = { ruling: string; count?: number; unicode?: string };
type Rulings = Record<'chars' | 'bracket' | 'accents' | 'words', Record<string, Entry>>;
const rulings: Rulings = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, '../../data-rulings/notation-rulings.json'), 'utf8'));
const SECTIONS = ['chars', 'bracket', 'accents', 'words'] as const;

const db = parseReadings(readData('readings.jsonl'));

// Observed symbol counts, keyed like the rulings sections.
const seen: Record<(typeof SECTIONS)[number], Map<string, number>> = {
  chars: new Map(), bracket: new Map(), accents: new Map(), words: new Map(),
};
const unknown = new Map<string, string[]>();
const bump = (sec: (typeof SECTIONS)[number], k: string) => seen[sec].set(k, (seen[sec].get(k) ?? 0) + 1);
const CHAR_OF: Partial<Record<Token['t'], string>> = {
  maqaf: '-', sep: '/', linebreak: '?', colbreak: '!', segstart: '@', delim: '=',
};
let words = 0;
let failures: string[] = [];
for (const v of db.verses) {
  v.text.split(' ').filter(Boolean).forEach((w, wi) => {
    words++;
    let toks: Token[];
    try { toks = tokenizeWord(w); } catch (e) { failures.push(`${v.book} ${v.chapter}:${v.verse} w${wi + 1}: ${e}`); return; }
    for (const t of toks) {
      switch (t.t) {
        case 'letter':
          bump('chars', t.ch);
          for (const m of t.marks) {
            if (m.kind === 'accent') bump('accents', m.code);
            else for (const c of m.code) bump('chars', c); // ':A' counts ':' and 'A'
          }
          break;
        case 'kq': bump('chars', '*'); if (t.kind === 'qere') bump('chars', '*'); break;
        case 'bracket': bump('chars', ']'); bump('bracket', t.code); break;
        case 'para': bump('words', t.kind); bump('chars', t.kind); break; // rulings count P/S words in chars too
        case 'gap': bump('words', '='); bump('chars', '='); break;
        case 'invertedNun': bump('words', 'N]8'); bump('chars', 'N'); bump('chars', ']'); bump('bracket', '8'); break;
        case 'unknown': {
          const ex = unknown.get(t.raw) ?? [];
          if (ex.length < 3) ex.push(`${v.book} ${v.chapter}:${v.verse} w${wi + 1} ${w}`);
          unknown.set(t.raw, ex);
          break;
        }
        default: bump('chars', CHAR_OF[t.t]!);
      }
    }
  });
}

// R-PPP-ROW: Isa 66:25 ("PPP ", the data's placeholder marker) is not a verse, so it is not counted here.
it('positive control: the corpus is the full 12,143 verses / 137,358 words', () => {
  expect(db.verses).toHaveLength(12143);
  expect(words).toBe(137358);
});

it('every word of every verse tokenizes without throwing', () => {
  expect(failures).toEqual([]);
});

it('the set of unknown raws equals the rulings marked unknown', () => {
  const ruledUnknown = SECTIONS.flatMap((s) =>
    Object.entries(rulings[s]).filter(([, e]) => e.ruling === 'unknown').map(([k]) => k)).sort();
  expect(Object.fromEntries(unknown)).toEqual(Object.fromEntries(ruledUnknown.map((k) => [k, expect.anything()])));
});

for (const sec of SECTIONS) {
  it(`${sec}: observed symbols equal ruling keys (nothing unruled, nothing stale)`, () => {
    const observed = [...seen[sec].keys()].sort();
    const ruled = Object.keys(rulings[sec]).sort();
    expect({ unruled: observed.filter((k) => !ruled.includes(k)), stale: ruled.filter((k) => !observed.includes(k)) })
      .toEqual({ unruled: [], stale: [] });
  });
  it(`${sec}: observed counts equal the ruling counts`, () => {
    const diff = Object.entries(rulings[sec])
      .filter(([k, e]) => e.count !== undefined && e.count !== (seen[sec].get(k) ?? 0))
      .map(([k, e]) => `${k}: ruled ${e.count}, seen ${seen[sec].get(k) ?? 0}`);
    expect(diff).toEqual([]);
  });
}

it('symbols.ts agrees with the rulings', () => {
  const by = (sec: keyof Rulings, r: string) => Object.entries(rulings[sec]).filter(([, e]) => e.ruling === r).map(([k]) => k).sort();
  expect(Object.keys(CONSONANTS).sort()).toEqual(by('chars', 'consonant'));
  expect(Object.keys(VOWELS).filter((k) => k.length === 1).sort()).toEqual(by('chars', 'vowel'));
  expect(Object.keys(ACCENTS).sort()).toEqual(Object.keys(rulings.accents).sort());
  for (const [k, a] of Object.entries(ACCENTS)) {
    const e = rulings.accents[k];
    const ruled = e.ruling === 'invisible' ? 'invisible' : e.ruling === 'mark' ? 'mark' : /Psalms only/.test(e.unicode ?? '') ? 'psalms-only' : 'accent';
    expect([k, a.ruling]).toEqual([k, ruled]);
    if (a.unicode) expect([k, 'U+' + a.unicode.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')]).toEqual([k, e.unicode!.split(' ')[0]]);
  }
  expect(Object.fromEntries(Object.entries(BRACKETS).sort())).toEqual(
    Object.fromEntries(Object.entries(rulings.bracket).map(([k, e]) => [k, e.ruling]).sort()));
});
