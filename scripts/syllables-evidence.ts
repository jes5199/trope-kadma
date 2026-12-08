// Research (M2 Task 6): how often each syllabifier rule decides something, in the golden range
// (Gen 1:1–6:8, every word checked against the DECtalk string by tests/corpus/syllables-golden.test.ts)
// and in the whole corpus (where the rule is untested). Feeds the R-SYL table in docs/M2-RESEARCH.md.
//   npx tsx scripts/syllables-evidence.ts
// Verse text: TT_DATA_DIR readings.jsonl.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseReadings } from '../src/core/readings';
import { tokenizeVerse } from '../src/core/notation/tokenize';
import { syllabifyWord } from '../src/core/syllables/syllabify';

const here = path.dirname(fileURLToPath(import.meta.url));
const dataDir = process.env.TT_DATA_DIR ?? '$TT_DATA_DIR';
const db = parseReadings(fs.readFileSync(path.join(dataDir, 'readings.jsonl'), 'utf8'));

const golden = new Map<string, number>(), corpus = new Map<string, number>();
const bump = (m: Map<string, number>, k: string) => m.set(k, (m.get(k) ?? 0) + 1);
for (const r of db.verses) {
  const inGolden = r.book === 'gen' && (r.chapter < 6 || (r.chapter === 6 && r.verse <= 8));
  const words = tokenizeVerse(r.text);
  const lastWord = words.map((w) => w.some((t) => t.t === 'letter')).lastIndexOf(true);
  words.forEach((w, i) => syllabifyWord(w, { lastWordOfVerse: i === lastWord }, {
    trace: (rule) => { bump(corpus, rule); if (inGolden) bump(golden, rule); },
  }));
}
console.log('| Rule (trace id) | Gen 1:1–6:8 (golden-checked) | whole corpus |\n|---|---:|---:|');
for (const k of [...corpus.keys()].sort()) console.log(`| ${k} | ${golden.get(k) ?? 0} | ${corpus.get(k)} |`);
