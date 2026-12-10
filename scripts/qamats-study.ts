// A study (fix-qamats-psalms): every qamats our engine reads in a verse some golden captured mark for mark
// (scripts/validation-index.ts step 3, ctx.captured), with the qamats rule that decided it and its written context.
// Those verses match the original byte for byte, so our reading there IS the original's. Output TSV:
//   verse  styles  goldens  word  subword  rule  sound  maqaf(closes a sub-word before -)  next  nextSubFirst
//   nice -n 19 npx tsx scripts/qamats-study.ts /tmp/qamats.tsv
import fs from 'node:fs';
import { buildValidationIndex } from './validation-index';
import { tokenizeVerse } from '../src/core/notation/tokenize';
import { analyzeWord, bookSylCtx, qamats } from '../src/core/syllables/syllabify';

const OUT = process.argv[2] ?? '/tmp/qamats.tsv';
const r = await buildValidationIndex((s) => console.error(s));
const byVerse = new Map<string, { styles: Set<string>; goldens: Set<string> }>();
for (const c of r.ctx.captured) {
  const e = byVerse.get(c.occ.id) ?? { styles: new Set(), goldens: new Set() };
  e.styles.add(c.sk); e.goldens.add(c.golden); byVerse.set(c.occ.id, e);
}
const text = new Map<string, string>();
for (const v of r.ctx.db.verses) if (v.alt_idx === -1 || v.alt_idx === undefined) text.set(`${v.book} ${v.chapter}:${v.verse}`, v.text);
const rows: string[] = [];
for (const [id, e] of byVerse) {
  const t = text.get(id); if (!t) { console.error('no text', id); continue; }
  const book = id.split(' ')[0];
  const words = tokenizeVerse(t);
  const lastWord = words.map((w) => w.some((x) => x.t === 'letter')).lastIndexOf(true);
  words.forEach((w, wi) => {
    const a = analyzeWord(w, { lastWordOfVerse: wi === lastWord, ...bookSylCtx(book) });
    const word = a.chars.map((x) => (x.subStart && x.subword ? '-' : '') + x.ch + (x.dagesh ? '.' : '') + x.vowel + (x.hint ? ']' + x.hint : '') + x.accents.join('')).join('');
    a.chars.forEach((c, i) => {
      if (c.vowel !== 'F' || c.kind !== 'full') return;
      const n = a.chars[i + 1];
      const sub = a.chars.filter((x) => x.subword === c.subword).map((x) => x.ch + (x.dagesh ? '.' : '') + x.vowel).join('');
      const closesBeforeMaqaf = !!n && n.subword === c.subword && n.subEnd && !n.vowel && c.subword < a.chars[a.chars.length - 1].subword
        || (c.subEnd && c.subword < a.chars[a.chars.length - 1].subword);
      const nextSub = a.chars.find((x) => x.subword === c.subword + 1);
      rows.push([id, [...e.styles].join(','), [...e.goldens].join(','), word, sub, a.stress.has(i) ? `stress:${a.stress.get(i)}` : '-',
        c.hint || '-', c.accents.join('.') || '-', c.sound, closesBeforeMaqaf ? 'maqaf' : '-',
        n && n.subword === c.subword ? n.ch + (n.dagesh ? '.' : '') + (n.vowel || '0') + `/${n.kind || '-'}` : '#',
        nextSub ? nextSub.ch + (nextSub.dagesh ? '.' : '') + nextSub.vowel : '-', qamats(a.chars, i, a.stress, book === 'psa')[1] || '(stressed/open)'].join('\t'));
    });
  });
}
fs.writeFileSync(OUT, rows.join('\n') + '\n');
console.error(`${byVerse.size} verses, ${rows.length} qamats -> ${OUT}`);
