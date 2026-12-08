// Task 6 gate: renderVerse() output vs public-domain WLC (OSHB morphhb, gitignored local/wlc/).
//   scripts/fetch-wlc.sh all && npm run check:wlc          (--write regenerates the committed counts)
//
// Per verse, both sides become comparable words: Kinnor's RenderedWords (P/S and the gap word
// dropped; the inverted nun kept as the word ׆) and WLC's <w> words (maqqef-joined; ketiv and
// qere separate; paseq → ׀, sof pasuq → ׃; reversednun → the word ׆). Strings are NFC, meteg
// U+05BD removed on both sides (placement differs between editions), WLC holam haser U+05BA
// read as holam U+05B9 (Kinnor has one holam), spaces removed. Large/small/suspended letters
// become {L}/{s}/{^} after the letter on both sides. Ketiv is compared by consonants only (WLC
// ketiv is unpointed; Kinnor's carries partial pointing). Words are aligned by consonant skeleton
// (scripts/lib/wlc.ts align) and every unequal or unaligned word is a diff, categorised by what
// differs.
//
// Gates (exit 1 on any):
//   1. local/wlc missing or too small (fewer than MIN_VERSES verses compared).
//   2. Sample passages (the plan's Gen 1, Exo 15, Est 1, Psa 150, Isa 42:5–43:10): the diff list
//      must equal data-rulings/known-data-issues.json#wlcDiffs.sample.diffs exactly (by ref, Kinnor
//      raw, both strings), and no entry may be classed `bug`.
//   3. Whole corpus: the per-category diff counts must equal wlcDiffs.corpus.byCategory, and no
//      category may be classed `bug` (nor be unclassified).
//   4. Whole corpus: every Kinnor accent code that draws a glyph must agree with the WLC mark on
//      the same letter in >= MIN_AGREE of skeleton-equal word pairs (a wrong mapping drops a code
//      to ~0%).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseReadings } from '../src/core/readings';
import { renderVerse, type RenderedWord } from '../src/core/notation/render';
import { ACCENTS } from '../src/core/notation/symbols';
import { tokenizeWord } from '../src/core/notation/tokenize';
import { align, loadWlc, type WWord } from './lib/wlc';

const MIN_VERSES = 12000;
const MIN_AGREE = 0.9;
const MIN_AGREE_N = 20; // codes rarer than this (53 occurs 4 times) are reported, not gated
const here = path.dirname(fileURLToPath(import.meta.url));
const dataDir = process.env.TT_DATA_DIR ?? '$TT_DATA_DIR';
const wlcDir = path.resolve(here, '../local/wlc');
const issuesPath = path.resolve(here, '../data-rulings/known-data-issues.json');
const WRITE = process.argv.includes('--write');
const exArg = process.argv.find((a) => a.startsWith('--examples='));
const EXAMPLES = exArg ? Number(exArg.split('=')[1]) : 0; // print N corpus examples per category

const SAMPLE: { book: string; ch: number; from: number; to: number }[] = [
  { book: 'gen', ch: 1, from: 1, to: 999 }, { book: 'exo', ch: 15, from: 1, to: 999 },
  { book: 'est', ch: 1, from: 1, to: 999 }, { book: 'psa', ch: 150, from: 1, to: 999 },
  { book: 'isa', ch: 42, from: 5, to: 999 }, { book: 'isa', ch: 43, from: 1, to: 10 },
];
const inSample = (b: string, c: number, v: number) => SAMPLE.some((s) => s.book === b && s.ch === c && v >= s.from && v <= s.to);

// ---------- comparable words ----------
type CW = { text: string; skel: string; raw: string; ketiv: boolean; n?: number };
const FINAL_TO_MEDIAL: Record<string, string> = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' };
const isBase = (c: string) => c >= 'א' && c <= 'ת';
const skelOf = (s: string) => [...s].filter(isBase).map((c) => FINAL_TO_MEDIAL[c] ?? c).join('');
const consonantsOnly = (s: string) => [...s].filter((c) => isBase(c) || c === '\u05BE' || c === '{' || c === '}' || /[Ls^]/.test(c)).join('');
const norm = (s: string) => s.normalize('NFC').replace(/[\u05BD ]/g, '').replace(/\u05BA/g, '\u05B9');
const FLAG = { large: '{L}', small: '{s}', susp: '{^}' };

function kinnorWords(words: RenderedWord[]): CW[] {
  const out: CW[] = [];
  for (const [n, w] of words.entries()) {
    if (w.para) continue;
    let text = '';
    let ketiv = false;
    for (const s of w.segments) {
      if (s.t === 'gap' || s.t === 'break' || s.t === 'unknown') continue;
      let t = s.text;
      if (s.kq === 'ketiv' && s.t === 'letter') { t = consonantsOnly(t); ketiv = true; }
      text += t;
      if (s.size === 'large') text += FLAG.large;
      if (s.size === 'small') text += FLAG.small;
      if (s.suspended) text += FLAG.susp;
    }
    if (!text) continue;
    out.push({ text: norm(text), skel: skelOf(text) || text, raw: w.raw, ketiv, n: n + 1 });
  }
  return out;
}

function wlcWords(words: WWord[]): CW[] {
  const out: CW[] = [];
  for (const w of words) {
    if (w.kind === 'P' || w.kind === 'S') continue;
    // Rebuild from text so final forms survive; letters[] (same order) carries the size flags.
    let text = '', li = -1;
    const flagOf = (i: number) => {
      const l = w.letters[i];
      return !l ? '' : (l.large ? FLAG.large : '') + (l.small ? FLAG.small : '') + (l.susp ? FLAG.susp : '');
    };
    for (const c of w.text) {
      if (isBase(c)) { if (li >= 0) text += flagOf(li); li++; }
      text += c;
    }
    if (li >= 0) text += flagOf(li);
    // Flags placed after the maqaf must move before it (they belong to the letter): handled since
    // the maqaf is a non-base char appended before the next base; move a trailing flag back.
    text = text.replace(/\u05BE(\{[Ls^]\})/g, '$1\u05BE');
    if (w.kind === 'ketiv') text = consonantsOnly(text);
    if (w.paseq) text += '\u05C0';
    if (w.sofPasuq) text += '\u05C3';
    out.push({ text: norm(text), skel: skelOf(text), raw: w.text, ketiv: w.kind === 'ketiv' });
    if (w.notes.includes('reversednun')) out.push({ text: '\u05C6', skel: '\u05C6', raw: '\u05C6', ketiv: false });
  }
  return out;
}

// ---------- diff categories ----------
type Cluster = { base: string; marks: string[]; flags: string };
function clusters(s: string): { cl: Cluster[]; tail: string } {
  const cl: Cluster[] = [];
  let tail = '';
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (isBase(c)) cl.push({ base: c, marks: [], flags: '' });
    else if (c === '{') { const j = s.indexOf('}', i); if (cl.length) cl[cl.length - 1].flags += s.slice(i, j + 1); i = j; }
    else if (c === '\u05BE' || c === '\u05C0' || c === '\u05C3' || c === '\u05C6') tail += c; // positions approx
    else if (cl.length) cl[cl.length - 1].marks.push(c);
  }
  return { cl, tail };
}
const isAccentMark = (c: string) => (c >= '\u0591' && c <= '\u05AF') || c === '\u05C4' || c === '\u05C5';

function categorize(k: CW | null, w: CW | null): string {
  if (!w) return 'kinnor-only word';
  if (!k) return 'wlc-only word';
  if (k.skel !== w.skel) return 'consonants';
  const a = clusters(k.text), b = clusters(w.text);
  const kinds = new Set<string>();
  const punct = (t: string, c: string) => t.includes(c);
  if (punct(a.tail, '\u05C3') !== punct(b.tail, '\u05C3')) kinds.add('sof-pasuq');
  if (punct(a.tail, '\u05C0') !== punct(b.tail, '\u05C0')) kinds.add('paseq');
  if ((a.tail.match(/\u05BE/g) ?? []).length !== (b.tail.match(/\u05BE/g) ?? []).length) kinds.add('maqaf');
  a.cl.forEach((x, i) => {
    const y = b.cl[i];
    if (x.base !== y.base) kinds.add('final-form');
    if (x.flags !== y.flags) kinds.add('letter-size');
    const ax = x.marks.filter(isAccentMark).sort().join(''), ay = y.marks.filter(isAccentMark).sort().join('');
    const px = x.marks.filter((m) => !isAccentMark(m)).sort().join(''), py = y.marks.filter((m) => !isAccentMark(m)).sort().join('');
    if (ax !== ay) kinds.add('accent');
    if (px !== py) kinds.add('vowel/point');
  });
  if (!kinds.size) kinds.add('mark-order'); // equal marks per letter but unequal strings
  return [...kinds].sort().join('+');
}

// ---------- run ----------
if (!fs.existsSync(wlcDir)) {
  console.error('FAIL: local/wlc is missing; run scripts/fetch-wlc.sh all');
  process.exit(1);
}
const db = parseReadings(fs.readFileSync(path.join(dataDir, 'readings.jsonl'), 'utf8'));
const wlc = loadWlc(wlcDir);

type Diff = { ref: string; kinnor: string; kinnorText: string; wlcText: string; category: string };
const sampleDiffs: Diff[] = [];
const byCategory: Record<string, number> = {};
const examples: Record<string, string[]> = {};
let verses = 0, kWordsN = 0, wWordsN = 0, equalWords = 0, sampleVerses = 0, sampleWords = 0, sampleEqual = 0;
// accent agreement: Kinnor code with a glyph → WLC letter has that glyph
const agree = new Map<string, [number, number]>();

for (const row of db.verses) {
  const ww = wlc.get(`${row.book}|${row.chapter}|${row.verse}`);
  if (!ww) continue;
  verses++;
  const rendered = renderVerse(row.text, { book: row.book, doubledOnce: true }); // WLC's rendering: each doubled accent once (tt-woc)
  const kw = kinnorWords(rendered), wl = wlcWords(ww);
  kWordsN += kw.length; wWordsN += wl.length;
  const sample = inSample(row.book, row.chapter, row.verse);
  if (sample) { sampleVerses++; sampleWords += kw.length; }
  const pairs = align(kw, wl, (x, y) => x.skel === y.skel);
  const ref = `${row.book} ${row.chapter}:${row.verse}`;
  const record = (k: CW | null, w: CW | null, ki: number) => {
    const category = categorize(k, w);
    byCategory[category] = (byCategory[category] ?? 0) + 1;
    const ex = (examples[category] ??= []);
    if (ex.length < EXAMPLES) ex.push(`${k ? `${ref} w${k.n}` : ref} \`${k?.raw ?? ''}\` ${k?.text ?? '∅'} ≠ WLC ${w?.text ?? '∅'}`);
    if (sample) sampleDiffs.push({ ref: k ? `${ref} w${k.n}` : ref, kinnor: k?.raw ?? '', kinnorText: k?.text ?? '', wlcText: w?.text ?? '', category });
  };
  let i = 0, j = 0;
  for (const [ki, wi] of [...pairs, [kw.length, wl.length] as [number, number]]) {
    while (i < ki) { record(kw[i], null, i); i++; }
    while (j < wi) { record(null, wl[j], i); j++; }
    if (ki < kw.length) {
      const k = kw[ki], w = wl[wi];
      if (k.text === w.text) { equalWords++; if (sample) sampleEqual++; }
      else record(k, w, ki);
      // accent agreement on skeleton-equal, non-ketiv pairs
      if (k.skel === w.skel && !k.ketiv) {
        const rw = rendered.filter((r) => !r.para).find((r) => r.raw === k.raw);
        const letters = rw ? tokenizeWord(rw.raw).filter((t): t is Extract<typeof t, { t: 'letter' }> => t.t === 'letter') : [];
        const wc = clusters(w.text).cl;
        if (letters.length === wc.length)
          letters.forEach((l, li) => {
            for (const m of l.marks) {
              if (m.kind !== 'accent') continue;
              const a = ACCENTS[m.code];
              const g = a.ruling === 'psalms-only' ? (row.book === 'psa' ? a.unicode : null) : a.unicode;
              if (!g || g === '\u05BD' || g === '\u05C3' || g === '\u05C0') continue;
              const s = agree.get(m.code) ?? [0, 0];
              s[1]++;
              if (wc[li].marks.includes(g)) s[0]++;
              agree.set(m.code, s);
            }
          });
      }
    }
    i = ki + 1; j = wi + 1;
  }
}

// ---------- report ----------
const issues = JSON.parse(fs.readFileSync(issuesPath, 'utf8'));
const committed = issues.wlcDiffs ?? {};
const pct = (a: number, b: number) => `${((100 * a) / b).toFixed(2)}%`;
const totalDiffs = Object.values(byCategory).reduce((a, b) => a + b, 0);
console.log(`verses compared: ${verses}; Kinnor words: ${kWordsN}; WLC words: ${wWordsN}`);
console.log(`identical words: ${equalWords} (${pct(equalWords, kWordsN)} of Kinnor words); diffs: ${totalDiffs}`);
console.log(`sample: ${sampleVerses} verses, ${sampleWords} words, ${sampleEqual} identical, ${sampleDiffs.length} diffs`);
console.log('corpus diffs by category:');
for (const [c, n] of Object.entries(byCategory).sort((a, b) => b[1] - a[1]))
{
  console.log(`  ${String(n).padStart(6)}  ${c}  [${committed.corpus?.classes?.[c] ?? 'UNCLASSIFIED'}]`);
  for (const e of examples[c] ?? []) console.log(`            ${e}`);
}
console.log('accent agreement (glyph-drawing codes, skeleton-equal pairs):');
const lowAgree: string[] = [];
for (const [c, [ok, n]] of [...agree].sort()) {
  const low = n >= MIN_AGREE_N && ok / n < MIN_AGREE;
  if (low) lowAgree.push(`${c} ${ok}/${n}`);
  console.log(`  ${c} ${ACCENTS[c].unicode ? 'U+' + ACCENTS[c].unicode!.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0') : ''} ${ok}/${n} ${pct(ok, n)}${low ? '  LOW' : ''}`);
}

if (WRITE) {
  const old = new Map<string, { class: string; note: string }>(
    (committed.sample?.diffs ?? []).map((d: Diff & { class: string; note: string }) => [`${d.ref}|${d.kinnor}|${d.kinnorText}|${d.wlcText}`, d]));
  issues.wlcDiffs = {
    about: committed.about ?? '',
    sample: {
      passages: 'gen 1, exo 15, est 1, psa 150, isa 42:5-43:10',
      diffs: sampleDiffs.map((d) => {
        const o = old.get(`${d.ref}|${d.kinnor}|${d.kinnorText}|${d.wlcText}`);
        return { ...d, class: o?.class ?? 'UNCLASSIFIED', note: o?.note ?? '' };
      }),
    },
    corpus: {
      verses, kinnorWords: kWordsN, wlcWords: wWordsN, identicalWords: equalWords, byCategory,
      classes: Object.fromEntries(Object.keys(byCategory).sort().map((c) => [c, committed.corpus?.classes?.[c] ?? 'UNCLASSIFIED'])),
      notes: committed.corpus?.notes ?? {},
    },
  };
  fs.writeFileSync(issuesPath, JSON.stringify(issues, null, 2) + '\n');
  console.log(`wrote ${issuesPath}`);
}

const fail: string[] = [];
if (verses < MIN_VERSES) fail.push(`only ${verses} verses compared (need >= ${MIN_VERSES}); run scripts/fetch-wlc.sh all`);
const key = (d: Diff) => `${d.ref}|${d.kinnor}|${d.kinnorText}|${d.wlcText}`;
const want = new Map<string, { class: string }>((committed.sample?.diffs ?? []).map((d: Diff & { class: string }) => [key(d), d]));
const got = new Set(sampleDiffs.map(key));
const unexpected = sampleDiffs.filter((d) => !want.has(key(d)));
const vanished = [...want.keys()].filter((k) => !got.has(k));
for (const d of unexpected) console.error(`  NEW sample diff: ${d.ref} \`${d.kinnor}\` ${d.kinnorText} ≠ WLC ${d.wlcText} [${d.category}]`);
for (const k of vanished) console.error(`  GONE sample diff: ${k}`);
if (unexpected.length || vanished.length) fail.push(`sample diffs differ from known-data-issues.json (${unexpected.length} new, ${vanished.length} gone)`);
const sampleBad = [...want.values()].filter((d) => d.class !== 'edition');
if (sampleBad.length) fail.push(`${sampleBad.length} sample diffs are not classed 'edition' (bug or unclassified)`);
const cc = committed.corpus?.byCategory ?? {};
const catKeys = new Set([...Object.keys(cc), ...Object.keys(byCategory)]);
const catChanged = [...catKeys].filter((c) => cc[c] !== byCategory[c]);
for (const c of catChanged) console.error(`  corpus category changed: ${c}: committed ${cc[c] ?? 0}, now ${byCategory[c] ?? 0}`);
if (catChanged.length) fail.push(`corpus diff counts differ from known-data-issues.json in ${catChanged.length} categories`);
const badCats = Object.keys(byCategory).filter((c) => committed.corpus?.classes?.[c] !== 'edition');
if (badCats.length) fail.push(`corpus categories not classed 'edition': ${badCats.join(', ')}`);
if (lowAgree.length) fail.push(`accent agreement below ${MIN_AGREE * 100}%: ${lowAgree.join(', ')}`);
if (fail.length) {
  for (const f of fail) console.error(`FAIL: ${f}`);
  process.exit(1);
}
console.log('OK: every diff is a classified edition difference; zero bugs');
