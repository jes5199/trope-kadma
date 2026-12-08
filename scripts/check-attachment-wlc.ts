// Task 4 gate: do the tokenizer's prepositive accents land on the right letter?
//   scripts/fetch-wlc.sh all && npx tsx scripts/check-attachment-wlc.ts
// Aligns tokenizeWord() output against public-domain WLC (OSHB morphhb, gitignored local/wlc/) per
// verse by consonant skeleton (same aligner as scripts/align-wlc.ts). For skeleton-equal word pairs,
// letters pair 1:1. For each prepositive code (10 11 13 14) on a Kinnor letter, three counts:
//   wrong-letter: WLC has that accent's Unicode on ANOTHER letter of the word but not this one
//                 (a true attachment error; this is the gate, <= MAX_WRONG);
//   no-accent:    the WLC letter at this position has no accent mark at all (Task 3's metric:
//                 527 with word-start-only attachment, 7 for 11/13/14 with per-sub-word attachment;
//                 gated at <= MAX_NO_ACCENT);
//   any-mismatch: WLC letter lacks this exact Unicode (includes edition/encoding differences on the
//                 right letter, e.g. WLC U+059C for mugrash; informational).
// Exits 1 when a gate is exceeded, or when the WLC corpus is missing/too small to be meaningful.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseReadings } from '../src/core/readings';
import { tokenizeWord, type Token } from '../src/core/notation/tokenize';
import { ACCENTS, CONSONANTS } from '../src/core/notation/symbols';
import { align, loadWlc, wSkel } from './lib/wlc';

const MAX_WRONG = 3;
const MAX_NO_ACCENT = 10;
const MIN_VERSES = 12000; // Task 3 aligned 12,011 verses
const PREPOSITIVE = ['10', '11', '13', '14'];

const here = path.dirname(fileURLToPath(import.meta.url));
const dataDir = process.env.TT_DATA_DIR ?? '$TT_DATA_DIR';
const wlcDir = path.resolve(here, '../local/wlc');
const db = parseReadings(fs.readFileSync(path.join(dataDir, 'readings.jsonl'), 'utf8'));
const wlc = loadWlc(wlcDir);

type KW = { raw: string; toks: Token[]; letters: Extract<Token, { t: 'letter' }>[]; para?: 'P' | 'S' };
const kWord = (raw: string): KW => {
  const toks = tokenizeWord(raw);
  const para = toks.find((t) => t.t === 'para') as { kind: 'P' | 'S' } | undefined;
  return { raw, toks, letters: toks.filter((t): t is Extract<Token, { t: 'letter' }> => t.t === 'letter'), para: para?.kind };
};
const kSkel = (w: KW) => w.letters.map((l) => CONSONANTS[l.ch]).join('');

let verses = 0, exactPairs = 0;
const total = new Map<string, number>(), miss = new Map<string, number>();
const wrong = new Map<string, number>(), noAcc = new Map<string, number>();
const bump = (m: Map<string, number>, k: string) => m.set(k, (m.get(k) ?? 0) + 1);
const isAccentish = (c: string) => (c >= '\u0591' && c <= '\u05AF') || c === '\u05BD' || c === '\u05C4' || c === '\u05C5';
const examples: string[] = [];
for (const row of db.verses) {
  const ww = wlc.get(`${row.book}|${row.chapter}|${row.verse}`);
  if (!ww) continue;
  verses++;
  const kw = row.text.split(' ').filter(Boolean).map(kWord);
  const pairs = align(kw, ww, (k, w) => (k.para ? k.para === w.kind : kSkel(k) === wSkel(w)));
  for (const [ki, wi] of pairs) {
    const k = kw[ki], w = ww[wi];
    if (k.para || w.kind === 'P' || w.kind === 'S' || kSkel(k) !== wSkel(w) || !k.letters.length) continue;
    exactPairs++;
    k.letters.forEach((l, li) => {
      for (const m of l.marks) {
        if (m.kind !== 'accent' || !PREPOSITIVE.includes(m.code)) continue;
        bump(total, m.code);
        const u = ACCENTS[m.code].unicode!;
        const here = w.letters[li].marks;
        if (here.includes(u)) continue;
        bump(miss, m.code);
        const elsewhere = w.letters.some((x, xi) => xi !== li && x.marks.includes(u));
        if (elsewhere) bump(wrong, m.code);
        if (!here.some(isAccentish)) bump(noAcc, m.code);
        if (examples.length < 30)
          examples.push(`${elsewhere ? 'WRONG-LETTER ' : ''}${row.book} ${row.chapter}:${row.verse} w${ki + 1} \`${k.raw}\` letter ${li + 1} ↔ ${w.text}`);
      }
    });
  }
}

const sum = (m: Map<string, number>) => [...m.values()].reduce((a, b) => a + b, 0);
console.log(`verses aligned: ${verses}; skeleton-equal word pairs: ${exactPairs}`);
console.log('code  total  wrong-letter  no-accent  any-mismatch');
for (const c of PREPOSITIVE)
  console.log(`  ${c}  ${String(total.get(c) ?? 0).padStart(5)}  ${String(wrong.get(c) ?? 0).padStart(12)}  ${String(noAcc.get(c) ?? 0).padStart(9)}  ${String(miss.get(c) ?? 0).padStart(12)}`);
console.log(`all   ${String(sum(total)).padStart(5)}  ${String(sum(wrong)).padStart(12)}  ${String(sum(noAcc)).padStart(9)}  ${String(sum(miss)).padStart(12)}`);
for (const e of examples) console.log(`  - ${e}`);
const fail: string[] = [];
if (verses < MIN_VERSES || sum(total) === 0)
  fail.push(`only ${verses} verses aligned (need >= ${MIN_VERSES}); is local/wlc fetched? (scripts/fetch-wlc.sh all)`);
if (sum(wrong) > MAX_WRONG) fail.push(`wrong-letter ${sum(wrong)} > ${MAX_WRONG}`);
if (sum(noAcc) > MAX_NO_ACCENT) fail.push(`no-accent ${sum(noAcc)} > ${MAX_NO_ACCENT}`);
if (fail.length) {
  for (const f of fail) console.error(`FAIL: ${f}`);
  process.exit(1);
}
console.log(`OK (gates: wrong-letter <= ${MAX_WRONG}, no-accent <= ${MAX_NO_ACCENT})`);
