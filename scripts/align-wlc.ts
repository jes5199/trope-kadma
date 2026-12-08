// Research script (Task 3): align Kinnor notation against public-domain WLC (OSHB morphhb) to see
// what each Kinnor symbol corresponds to in WLC Unicode.
//   scripts/fetch-wlc.sh all && npx tsx scripts/align-wlc.ts > local/WLC-ALIGNMENT.md
// Output quotes Kinnor words, so it goes under gitignored local/.
//
// Method: per verse, build "space words" on both sides (WLC <w> joined by maqqef; ketiv/qere as
// separate words; pe/samekh as words P/S), align them by consonant skeleton (Needleman-Wunsch),
// then, for word pairs whose skeletons match exactly, pair letters 1:1 and record which WLC
// combining marks sit on the letter that carries each Kinnor code.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseReadings } from '../src/core/readings';

const here = path.dirname(fileURLToPath(import.meta.url));
const dataDir = process.env.TT_DATA_DIR ?? '$TT_DATA_DIR';
const wlcDir = path.resolve(here, '../local/wlc');
if (!fs.existsSync(wlcDir)) {
  console.error('align-wlc: local/wlc missing; run scripts/fetch-wlc.sh all');
  process.exit(1);
}
const db = parseReadings(fs.readFileSync(path.join(dataDir, 'readings.jsonl'), 'utf8'));

import { align, loadWlc, wSkel } from './lib/wlc';
const wlc = loadWlc(wlcDir);

// ---------- Kinnor side ----------
const KCONS: Record<string, string> = {
  ')': 'א', B: 'ב', G: 'ג', D: 'ד', H: 'ה', W: 'ו', Z: 'ז', X: 'ח', '+': 'ט', Y: 'י', K: 'כ', L: 'ל', M: 'מ',
  N: 'נ', S: 'ס', '(': 'ע', P: 'פ', C: 'צ', Q: 'ק', R: 'ר', $: 'ש', '&': 'ש', '#': 'ש', T: 'ת',
};
type KLetter = { ch: string; codes: string[] }; // codes: marks/digits/specials in source order
type KWord = { raw: string; letters: KLetter[]; pre: string[]; post: string[]; kind: 'word' | 'ketiv' | 'qere' | 'P' | 'S' };
function kTokenize(raw: string): KWord {
  let s = raw;
  let kind: KWord['kind'] = 'word';
  if (s.replace(/[?!@]/g, '') === 'P') kind = 'P';
  if (s.replace(/[?!@]/g, '') === 'S') kind = 'S';
  const letters: KLetter[] = [];
  const pre: string[] = []; // codes before first letter (only kept when the word has no letters)
  // Digit runs with no letter yet in the current maqaf sub-word (word start, or right after '-',
  // possibly with '?', '*', '@', '=' in between) are prepositive: they attach to the NEXT letter.
  let pending: string[] = pre;
  let atSubStart = true;
  for (let i = 0; i < s.length; ) {
    const c = s[i];
    const target = () => (atSubStart || !letters.length ? pending : letters[letters.length - 1].codes);
    if (c === '*') {
      const n = s[i + 1] === '*' ? 2 : 1;
      kind = n === 2 ? 'qere' : 'ketiv';
      target().push(n === 2 ? '**' : '*');
      i += n;
    } else if (c === ']') {
      target().push(']' + (s[i + 1] ?? ''));
      i += 2;
    } else if (/[0-9]/.test(c)) {
      let j = i;
      while (j < s.length && /[0-9]/.test(s[j])) j++;
      const run = s.slice(i, j);
      for (let k = 0; k < run.length; k += 2) target().push(run.slice(k, k + 2));
      i = j;
    } else if (c === ':' && /[AFE]/.test(s[i + 1] ?? '')) {
      target().push(':' + s[i + 1]);
      i += 2;
    } else if (KCONS[c]) {
      letters.push({ ch: c, codes: pending.slice() });
      pending.length = 0;
      pending = [];
      atSubStart = false;
      i++;
    } else if (c === '-') {
      if (letters.length) letters[letters.length - 1].codes.push('-');
      pending = [];
      atSubStart = true;
      i++;
    } else {
      target().push(c);
      i++;
    }
  }
  if (kind === 'P' || kind === 'S') return { raw, letters: [], pre, post: [], kind };
  return { raw, letters, pre, post: [], kind };
}
const kSkel = (w: KWord) => w.letters.map((l) => KCONS[l.ch]).join('');


const hex = (c: string) => 'U+' + c.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0');
const isAccentish = (c: string) => (c >= '֑' && c <= '֯') || c === 'ֽ' || c === 'ׄ' || c === 'ׅ';

// Tallies
const codeAcc = new Map<string, Map<string, number>>(); // single-code letters: code -> WLC accent set
const codeAccAll = new Map<string, Map<string, number>>();
const symWlc = new Map<string, { n: number; ex: string[] }>(); // special symbol -> examples with WLC word
const bracketNotes = new Map<string, Map<string, number>>();
const bracketEx = new Map<string, string[]>();
const noneEx = new Map<string, string[]>(); // digit code on a letter where WLC has no accent mark
let versesAligned = 0, wordPairs = 0, wordExact = 0, kWords = 0;
const bump = (m: Map<string, Map<string, number>>, k: string, v: string) => {
  if (!m.has(k)) m.set(k, new Map());
  const mm = m.get(k)!;
  mm.set(v, (mm.get(v) ?? 0) + 1);
};
const SPECIALS = ['=', '!', '_', '@', '#', ',', '?', '/', '-', '*', '**'];
const DIGIT = /^\d\d$/;

for (const row of db.verses) {
  const ww = wlc.get(`${row.book}|${row.chapter}|${row.verse}`);
  if (!ww) continue;
  versesAligned++;
  const kw = row.text.split(' ').filter((x) => x).map(kTokenize);
  kWords += kw.length;
  const pairs = align(kw, ww, (k, w) => (k.kind === 'P' || k.kind === 'S' ? k.kind === w.kind : kSkel(k) === wSkel(w)));
  wordPairs += pairs.length;
  for (const [ki, wi] of pairs) {
    const k = kw[ki], w = ww[wi];
    if (k.kind !== 'word' || w.kind !== 'word') bump(codeAccAll, `word kind ${k.kind}`, `WLC ${w.kind}${kSkel(k) === wSkel(w) || k.kind === 'P' || k.kind === 'S' ? '' : ' (skeleton differs)'}`);
    if (k.kind === 'P' || k.kind === 'S') continue;
    if (kSkel(k) !== wSkel(w)) continue;
    wordExact++;
    const loc = `${row.book} ${row.chapter}:${row.verse} w${ki + 1}`;
    // brackets vs WLC notes
    const allCodes = [...k.pre, ...k.letters.flatMap((l) => l.codes)];
    for (const c of allCodes)
      if (c.startsWith(']')) {
        const flags = w.letters.flatMap((l, i) => [l.large ? `large@${i}` : '', l.small ? `small@${i}` : '', l.susp ? `susp@${i}` : '']).filter(Boolean);
        const v = [...w.notes.map((n) => `note:${n}`), ...flags].join(',') || '(none)';
        bump(bracketNotes, c, v);
        const ex = bracketEx.get(c) ?? [];
        if (ex.length < 12) ex.push(`${loc} ${'`'}${k.raw}${'`'} ↔ ${w.text} [${v}]`);
        bracketEx.set(c, ex);
      }
    for (const s of SPECIALS)
      if (allCodes.includes(s) && s !== '/' && s !== '-' && s !== '?') {
        const e = symWlc.get(s) ?? { n: 0, ex: [] };
        e.n++;
        if (e.ex.length < 15) e.ex.push(`${loc} ${'`'}${k.raw}${'`'} ↔ ${w.text} (${w.letters.map((l) => l.marks.map(hex).join('+')).join(' | ')})`);
        symWlc.set(s, e);
      }
    // letter-level
    k.letters.forEach((kl, li) => {
      const wl = w.letters[li];
      const codes = [...(li === 0 ? k.pre : []), ...kl.codes];
      const digits = codes.filter((c) => DIGIT.test(c));
      const acc = wl.marks.filter(isAccentish).map(hex).sort().join('+') || '(none)';
      for (const d of digits) {
        bump(codeAccAll, d, acc);
        if (acc === '(none)') {
          const ex = noneEx.get(d) ?? [];
          if (ex.length < 6) ex.push(`${loc} ${'`'}${k.raw}${'`'} letter ${li + 1} ↔ ${w.text} (${w.letters.map((l) => l.marks.filter(isAccentish).map(hex).join('+')).join(' | ')})`);
          noneEx.set(d, ex);
        }
      }
      if (digits.length === 1) bump(codeAcc, digits[0], acc);
      for (const c of codes) if (c === ',' || c === '_' || c === '=' || c === '#') bump(codeAccAll, `char ${c}`, wl.marks.map(hex).sort().join('+') || '(none)');
      if (kl.ch === '#') bump(codeAccAll, 'consonant #', wl.marks.map(hex).sort().join('+') || '(none)');
    });
    // whole-word: paseq and sof pasuq
    const hasPaseqCode = allCodes.includes('05');
    bump(codeAccAll, 'word-level 05 vs WLC paseq seg', `${hasPaseqCode ? 'has05' : 'no05'}/${w.paseq ? 'wlcPaseq' : 'noWlcPaseq'}`);
    if (allCodes.includes('=')) bump(codeAccAll, 'word-level = vs WLC paseq seg', w.paseq ? 'wlcPaseq' : 'noWlcPaseq');
  }
}

const md: string[] = [];
const top = (m: Map<string, number>, n = 6) => [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `${k} ×${v}`).join('; ');
md.push('# Kinnor ↔ WLC alignment (LOCAL ONLY)', '');
md.push(`Verses with WLC: ${versesAligned}. Kinnor words: ${kWords}. Aligned word pairs: ${wordPairs}; skeleton-equal pairs used for letter evidence: ${wordExact}.`, '');
md.push('## Digit codes: WLC accent marks on the same letter', '', 'Single = letters carrying exactly one Kinnor code.', '');
md.push('| code | single-code letters | all occurrences |', '|---|---|---|');
for (const k of [...new Set([...codeAcc.keys(), ...codeAccAll.keys()])].sort()) {
  const s = codeAcc.get(k), a = codeAccAll.get(k)!;
  md.push(`| ${k} | ${s ? top(s) : ''} | ${top(a)} |`);
}
md.push('', '### Samples where WLC has no accent on the letter carrying the code', '');
for (const [k, ex] of [...noneEx.entries()].sort()) {
  md.push(`- **${k}**`);
  for (const e of ex) md.push(`  - ${e}`);
}
md.push('', '## `]x` codes vs WLC notes / large-small-suspended segs on the same word', '');
for (const [k, m] of [...bracketNotes.entries()].sort()) {
  md.push(`### ${'`'}${k}${'`'}: ${top(m, 10)}`, '');
  for (const e of bracketEx.get(k)!) md.push(`- ${e}`);
  md.push('');
}
md.push('## Special symbols with the aligned WLC word (marks per letter)', '');
for (const [k, e] of symWlc) {
  md.push(`### ${'`'}${k}${'`'} — ${e.n} aligned`, '');
  for (const x of e.ex) md.push(`- ${x}`);
  md.push('');
}
process.stdout.write(md.join('\n') + '\n');
