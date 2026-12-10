// A study (fix-psalms-shewa): every bare shewa (`:`, hinted or not, not word-final) in every verse of the text, with the
// shewa rule that decided it, our reading, its written context, and whether some golden captured the verse mark for mark
// (scripts/validation-index.ts step 3, ctx.captured). A captured verse matches the original byte for byte, so our reading
// there IS the original's. Output TSV (one row per shewa):
//   verse  captured(goldens|-)  word  i  rule  vocal  prevVowel(+accents)  prevStress  prevMorphStart  morphStart  dagesh
//   next(letter.dagesh.vowel)  nextAccents
//   nice -n 19 flock ~/.local/state/tt-heavy.lock npx tsx scripts/shewa-study.ts /tmp/shewa.tsv [book]
import fs from 'node:fs';
import { buildValidationIndex } from './validation-index';
import { tokenizeVerse } from '../src/core/notation/tokenize';
import { analyzeWord, bookSylCtx } from '../src/core/syllables/syllabify';

const OUT = process.argv[2] ?? '/tmp/shewa.tsv';
const ONLY = process.argv[3];
const r = await buildValidationIndex((s) => console.error(s));
const capturedBy = new Map<string, Set<string>>();
for (const c of r.ctx.captured) {
  const s = capturedBy.get(c.occ.id) ?? new Set<string>();
  s.add(c.golden); capturedBy.set(c.occ.id, s);
}
const rows: string[] = [];
const seen = new Set<string>();
for (const v of r.ctx.db.verses) {
  if (!(v.alt_idx === -1 || v.alt_idx === undefined)) continue;
  if (ONLY && v.book !== ONLY) continue;
  const id = `${v.book} ${v.chapter}:${v.verse}`;
  if (seen.has(id)) continue; seen.add(id);
  const words = tokenizeVerse(v.text);
  const lastWord = words.map((w) => w.some((x) => x.t === 'letter')).lastIndexOf(true);
  words.forEach((w, wi) => {
    const rules: string[] = [];
    const a = analyzeWord(w, { lastWordOfVerse: wi === lastWord, ...bookSylCtx(v.book) }, { trace: (x) => rules.push(x) });
    const word = a.chars.map((x) => (x.subStart && x.subword ? '-' : '') + (x.morphStart && !x.subStart ? '/' : '') + x.ch
      + (x.dagesh ? '.' : '') + x.vowel + (x.hint ? ']' + x.hint : '') + x.accents.join('')).join('');
    const shewaRules = rules.filter((x) => /^(H1|W\d)/.test(x));
    let k = 0;
    a.chars.forEach((c, i) => {
      if (c.vowel !== ':' || (c.kind && c.kind !== 'shewa')) return;
      const rule = shewaRules[k++] ?? '?';
      if (/^W2/.test(rule)) return;
      let pi = i - 1;
      while (pi >= 0 && a.chars[pi].subword === c.subword && !a.chars[pi].kind) pi--;
      const p = pi >= 0 && a.chars[pi].subword === c.subword ? a.chars[pi] : undefined;
      const n = a.chars[i + 1] && a.chars[i + 1].subword === c.subword ? a.chars[i + 1] : undefined;
      rows.push([id, [...(capturedBy.get(id) ?? [])].join(',') || '-', word, i, rule, c.kind === 'shewa' ? 'V' : 'S',
        p ? `${p.ch}${p.dagesh ? '.' : ''}${p.vowel || p.kind}${p.hint ? ']' + p.hint : ''}${p.accents.length ? '@' + p.accents.join('.') : ''}` : '#',
        p && a.stress.has(pi) ? a.stress.get(pi) : '-', p ? (p.morphStart ? 'pM' : '-') : '#', c.morphStart ? 'M' : '-', c.dagesh ? 'D' : '-',
        n ? `${n.ch}${n.dagesh ? '.' : ''}${n.vowel || '0'}` : '#', n?.accents.join('.') || '-'].join('\t'));
    });
  });
}
fs.writeFileSync(OUT, rows.join('\n') + '\n');
console.error(`${seen.size} verses, ${capturedBy.size} captured, ${rows.length} shewas -> ${OUT}`);
