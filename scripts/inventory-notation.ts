// Research script (Task 3): inventory every symbol in readings.jsonl's Kinnor notation.
//   npx tsx scripts/inventory-notation.ts > local/NOTATION-INVENTORY.md
// The output QUOTES Kinnor verse text, so it must go under gitignored local/, never docs/.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseReadings, type ReadingRow } from '../src/core/readings';

const here = path.dirname(fileURLToPath(import.meta.url));
const dataDir = process.env.TT_DATA_DIR ?? '$TT_DATA_DIR';
const file = path.join(dataDir, 'readings.jsonl');
if (!fs.existsSync(file)) {
  console.error(`inventory-notation: missing ${file}`);
  process.exit(1);
}
const db = parseReadings(fs.readFileSync(file, 'utf8'));

type Hit = { loc: string; word: string; row: ReadingRow };
class Tally {
  count = 0;
  examples: Hit[] = [];
  constructor(private keep: number) {}
  add(h: Hit) {
    this.count++;
    if (this.examples.length < this.keep && !this.examples.some((e) => e.word === h.word)) this.examples.push(h);
  }
}
const tally = (m: Map<string, Tally>, k: string, keep: number) => {
  let t = m.get(k);
  if (!t) m.set(k, (t = new Tally(keep)));
  return t;
};

const chars = new Map<string, Tally>();
const digitRuns = new Map<string, Tally>(); // key: run + following char ('' = word end)
const runLengths = new Map<number, number>();
const brackets = new Map<string, Tally>();
const kq = new Map<string, Tally>();
const lower = new Map<string, Tally>();
const special = new Map<string, Tally>(); // = ! _ @ # ~ , and lowercase: full-verse examples
const SPECIAL = new Set(['=', '!', '_', '@', '#', '~', ',']);
const wordStartRuns = new Map<string, Tally>();
let words = 0;

for (const row of db.verses) {
  const ws = row.text.split(' ').filter((w) => w !== '');
  ws.forEach((word, wi) => {
    words++;
    const loc = `${row.book} ${row.chapter}:${row.verse} w${wi + 1}`;
    const hit = { loc, word, row };
    for (let i = 0; i < word.length; i++) {
      const ch = word[i];
      if (/[0-9]/.test(ch)) {
        if (i > 0 && /[0-9]/.test(word[i - 1])) continue;
        let j = i;
        while (j < word.length && /[0-9]/.test(word[j])) j++;
        const run = word.slice(i, j);
        // A digit right after ']' is a bracket code, reported separately.
        if (i > 0 && word[i - 1] === ']') {
          if (run.length > 1) tally(digitRuns, `]${run[0]} then ${run.slice(1)}`, 3).add(hit);
          continue;
        }
        runLengths.set(run.length, (runLengths.get(run.length) ?? 0) + 1);
        tally(digitRuns, `${run} · next ${JSON.stringify(word[j] ?? '<end>')}`, 3).add(hit);
        if (i === 0) tally(wordStartRuns, run, 3).add(hit);
        continue;
      }
      tally(chars, ch, 5).add(hit);
      if (ch === ']') tally(brackets, `]${word[i + 1] ?? '<end>'}`, 8).add(hit);
      if (ch === '*') {
        const n = word[i + 1] === '*' ? '**' : '*';
        if (i > 0 && word[i - 1] === '*') continue;
        tally(kq, `${n} at ${i === 0 ? 'word start' : 'word middle/end'}`, 8).add(hit);
      }
      if (/[a-z]/.test(ch)) tally(lower, `${word[i - 1] ?? '^'}${ch}${word[i + 1] ?? '$'}`, 5).add(hit);
      if (SPECIAL.has(ch) || /[a-z]/.test(ch)) tally(special, ch, 4).add(hit);
    }
  });
}

const md: string[] = [];
const esc = (s: string) => s.replace(/\|/g, '\\|').replace(/`/g, 'ˋ');
const code = (s: string) => '`' + esc(s) + '`';
const sorted = (m: Map<string, Tally>) => [...m.entries()].sort((a, b) => b[1].count - a[1].count);

md.push('# Notation inventory (LOCAL ONLY: quotes Kinnor verse text, never commit)', '');
md.push(`Source: ${file}`, `Verses: ${db.verses.length} (placeholders skipped: ${db.placeholders.length}). Words: ${words}.`, '');

md.push('## (a) Non-digit characters', '', '| char | count | examples |', '|---|---|---|');
for (const [k, t] of sorted(chars))
  md.push(`| ${code(k === ' ' ? '␠' : k)} | ${t.count} | ${t.examples.map((e) => `${code(e.word)} (${e.loc})`).join(', ')} |`);

md.push('', '## (b) Digit runs (run · following char)', '');
md.push('Run lengths: ' + [...runLengths.entries()].sort().map(([l, n]) => `${l} digits ×${n}`).join(', '), '');
md.push('| run · next | count | examples |', '|---|---|---|');
for (const [k, t] of sorted(digitRuns))
  md.push(`| ${code(k)} | ${t.count} | ${t.examples.map((e) => `${code(e.word)} (${e.loc})`).join(', ')} |`);
md.push('', '### Digit runs at word start', '', '| run | count | examples |', '|---|---|---|');
for (const [k, t] of sorted(wordStartRuns))
  md.push(`| ${code(k)} | ${t.count} | ${t.examples.map((e) => `${code(e.word)} (${e.loc})`).join(', ')} |`);

md.push('', '## (c) `]x` bigrams', '', '| bigram | count | examples |', '|---|---|---|');
for (const [k, t] of sorted(brackets))
  md.push(`| ${code(k)} | ${t.count} | ${t.examples.map((e) => `${code(e.word)} (${e.loc})`).join(', ')} |`);
md.push('', '### `*` / `**` contexts', '', '| form | count | examples |', '|---|---|---|');
for (const [k, t] of sorted(kq))
  md.push(`| ${code(k)} | ${t.count} | ${t.examples.map((e) => `${code(e.word)} (${e.loc})`).join(', ')} |`);
md.push('', '### Lowercase-letter contexts (prev · char · next)', '', '| context | count | examples |', '|---|---|---|');
for (const [k, t] of sorted(lower))
  md.push(`| ${code(k)} | ${t.count} | ${t.examples.map((e) => `${code(e.word)} (${e.loc})`).join(', ')} |`);

md.push('', '## (d) Special symbols with full-verse examples', '');
for (const [k, t] of sorted(special)) {
  md.push(`### ${code(k)} — ${t.count}`, '');
  for (const e of t.examples) md.push(`- ${e.loc} — word ${code(e.word)}`, `  - verse: ${code(e.row.text.trim())}`);
  md.push('');
}
process.stdout.write(md.join('\n') + '\n');
