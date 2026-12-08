// Oracle report (M2 Task 1): decode the original app's DECtalk speak() string for B'reisheet.
//   npx tsx scripts/golden-report.ts
// Writes docs/M2-GOLDEN.md and tests/fixtures/golden/gen1-1-5.json (marks 0–181). The fixture's
// hand labels (verse, word, syl on every note mark) are PRESERVED across regenerations: they are
// read back from the existing fixture by mark number. If a regenerated mark no longer matches
// the labelled one (raw group differs), the script aborts rather than carry a stale label over.
// Evidence: TT_EVIDENCE_DIR (default tests/fixtures/golden, byte-identical copies of the sibling's
// feasibility-branch docs/evidence files). Verse text: TT_DATA_DIR readings.jsonl.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseSpeak, type Mark, type NoteMark } from '../src/core/speak/parse';
import { syllables, verseSegments, counts, markRange, type Counts } from '../src/core/speak/golden';
import { parseReadings } from '../src/core/readings';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const evidenceDir = process.env.TT_EVIDENCE_DIR ?? path.join(root, 'tests/fixtures/golden');
const dataDir = process.env.TT_DATA_DIR ?? '$TT_DATA_DIR';
const F207 = 'dectalk-speak-breisheet-rishon-207.txt';
const F147 = 'dectalk-speak-breisheet-rishon.txt';
const FIXTURE = path.join(root, 'tests/fixtures/golden/gen1-1-5.json');

function must(p: string): string {
  if (!fs.existsSync(p)) { console.error(`golden-report: missing ${p}`); process.exit(1); }
  return fs.readFileSync(p, 'utf8');
}
const lastLine = (t: string) => t.split('\n').filter((l) => l.trim() !== '').pop() as string;
const s207 = lastLine(must(path.join(evidenceDir, F207)));
const s147 = lastLine(must(path.join(evidenceDir, F147)));
const g207 = parseSpeak(s207);
const g147 = parseSpeak(s147);

/** Raw group text per mark (the bracket body after `[:index mark N]`). */
function rawGroups(s: string): string[] {
  const out: string[] = [];
  for (const m of s.matchAll(/\[:index mark (\d+)\]\s*\[([^\]]*)\]/g)) out[Number(m[1])] = m[2];
  return out;
}
const raw207 = rawGroups(s207);

// --- verse refs: segments 1–146 = Gen 1:1–6:8 in readings order, 147–150 = maftir 6:5–6:8 ---
const db = parseReadings(must(path.join(dataDir, 'readings.jsonl')));
const genRows = db.verses.filter((r) => r.book === 'gen' && (r.chapter < 6 || (r.chapter === 6 && r.verse <= 8)));
const segs = verseSegments(g207);
const refs = [...genRows.map((r) => `${r.chapter}:${r.verse}`), '6:5', '6:6', '6:7', '6:8'];
if (refs.length !== segs.length) throw new Error(`refs ${refs.length} vs segments ${segs.length}`);

// --- pitch / duration math (inversions only; the engine's own math is Task 4/5) ---
/** P = Round(13.75 · 2^((x − 9)/12)) \ 2 (VB integer division). Returns every x giving hz. */
const pOf = (x: number) => Math.floor(Math.round(13.75 * 2 ** ((x - 9) / 12)) / 2);
function invertHz(hz: number): number {
  const xs = [...Array(128).keys()].filter((x) => pOf(x) === hz);
  if (xs.length !== 1) throw new Error(`hz ${hz}: ${xs.length} inversions`);
  return xs[0];
}
const NAMES = ['c', 'c#', 'd', 'e-', 'e', 'f', 'f#', 'g', 'g#', 'a', 'b-', 'b'];
/** Common-Melody spelling: c..b = 60..71, C..B = 72..83 (Task 1 only meets 60–74). */
function noteName(midi: number): string {
  const nm = NAMES[midi % 12];
  if (midi >= 60 && midi < 72) return nm;
  if (midi >= 72 && midi < 84) return nm[0].toUpperCase() + nm.slice(1);
  return `n${midi}`;
}
const AUDIOPITCHBEND = 1; // Common Melody (Ashkenazic - Common Melody / Torah), tropedef.xml
const nameOfHz = (hz: number) => noteName(invertHz(hz) - AUDIOPITCHBEND);
/** Dur2ms: Round(60/bpm · D · mult · 1000), bpm 46, mult 2. */
const LETTERS: [string, number][] = [['t', 1 / 32], ['t.', 3 / 64], ['s', 1 / 16], ['s.', 3 / 32],
  ['e', 1 / 8], ['e.', 3 / 16], ['q', 1 / 4], ['q.', 3 / 8], ['h', 1 / 2], ['h.', 3 / 4]];
const msOf = (d: number) => Math.round((60 / 46) * d * 2 * 1000);
const letterOf = (ms: number) => LETTERS.find(([, d]) => msOf(d) === ms)?.[0] ?? '?';

// --- tallies ---
const tally = <T,>(xs: T[]) => {
  const m = new Map<T, number>();
  for (const x of xs) m.set(x, (m.get(x) ?? 0) + 1);
  return [...m.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1));
};
const notes = (ms: Mark[]) => ms.filter((m): m is NoteMark => m.kind === 'note');
const rests = (ms: Mark[]) => ms.filter((m) => m.kind === 'rest');

// --- 147 vs 207 ---
const pairs = new Map<string, number>();
let structural = 0, durDiff = 0, phonMarks = 0;
const phonDiffs = new Map<string, number>();
const phStr = (m: Mark) => (m.kind === 'rest' ? `rest` : m.phons.map((p) => (p.stressed ? "'" : '') + p.ph + (p.ms ? `<${p.ms}>` : '')).join(' '));
for (let i = 0; i < g207.length; i++) {
  const a = g207[i], b = g147[i];
  if (a.kind !== b.kind) { structural++; continue; }
  if (a.ms !== b.ms) durDiff++;
  if (a.kind === 'note' && b.kind === 'note') {
    if (a.continues !== b.continues || a.period !== b.period || a.stressed !== b.stressed || a.vowel !== b.vowel) structural++;
    const k = `${b.hz}↔${a.hz}`;
    pairs.set(k, (pairs.get(k) ?? 0) + 1);
    if (phStr(a) !== phStr(b)) {
      phonMarks++;
      const d = `${phStr(b)} → ${phStr(a)}`;
      phonDiffs.set(d, (phonDiffs.get(d) ?? 0) + 1);
    }
  }
}
// Token-level differences: count phoneme positions that differ (aligned; lengths compared too).
let tokenDiffs = 0;
for (let i = 0; i < g207.length; i++) {
  const a = g207[i], b = g147[i];
  if (a.kind !== 'note' || b.kind !== 'note') continue;
  const n = Math.max(a.phons.length, b.phons.length);
  for (let j = 0; j < n; j++) {
    const x = a.phons[j], y = b.phons[j];
    if (!x || !y || x.ph !== y.ph || x.ms !== y.ms || x.stressed !== y.stressed) tokenDiffs++;
  }
}

// --- output ---
const L: string[] = [];
const row = (...c: (string | number)[]) => L.push(`| ${c.join(' | ')} |`);
L.push('# M2 Golden — the original\'s DECtalk speak() string for B\'reisheet', '');
L.push('Generated by `npx tsx scripts/golden-report.ts`. Do not edit by hand.', '');
L.push(`Source: \`${F207}\` (last line, ${s207.length.toLocaleString('en-US')} bytes) and \`${F147}\` ` +
  '(147 Hz, fresh-default config). Committed byte-identical copies in `tests/fixtures/golden/` ' +
  '(git blob ids pinned in `tests/unit/speak.test.ts`); originals on the sibling\'s `feasibility` branch, `docs/evidence/`.', '');
L.push('Parser: `src/core/speak/parse.ts`. Oracle helpers: `src/core/speak/golden.ts`. Gates: `tests/unit/speak.test.ts`.', '');

L.push('## Counts', '');
row('Range', 'Segments', 'Marks', 'Notes', 'Rests', 'Syllables', 'Stressed syllables');
L.push('|---|---|---:|---:|---:|---:|---:|');
const rng = (label: string, a: number, b: number) => {
  const c: Counts = counts(markRange(g207, segs[a].first, segs[b].last));
  row(label, `${a + 1}–${b + 1}`, c.marks, c.notes, c.rests, c.syllables, c.stressedStarts);
};
rng(`Gen 1:1 (marks 0–${segs[0].last})`, 0, 0);
rng(`Gen 1:1–1:5 (marks 0–${segs[4].last})`, 0, 4);
rng(`Gen 1:1–2:3 (marks 0–${segs[33].last})`, 0, 33);
rng(`Gen 1:1–6:8 (marks 0–${segs[145].last})`, 0, 145);
rng(`whole string incl. maftir repeat (marks 0–${segs[149].last})`, 0, 149);
L.push('');
L.push('"Stressed syllables" = syllables whose notes carry `\'` (every note of the stressed syllable carries it).', '');
L.push(`Verse segments: ${segs.length}. Each ends with a \`.\` note and its rest. 1–146 = Gen 1:1–6:8, ` +
  '147–150 = maftir 6:5–6:8 (byte-identical to 143–146 apart from mark numbers).', '');

L.push('## Duration inventory', '');
L.push('D letter from `Round(60/46 · D · 2 · 1000)` (bpm 46, multiplier 2).', '');
row('ms', 'D', 'Notes', 'Rests');
L.push('|---:|---|---:|---:|');
const nd = new Map(tally(notes(g207).map((m) => m.ms))), rd = new Map(tally(rests(g207).map((m) => m.ms)));
for (const ms of [...new Set([...nd.keys(), ...rd.keys()])].sort((a, b) => a - b))
  row(ms, letterOf(ms), nd.get(ms) ?? 0, rd.get(ms) ?? 0);
L.push('');

L.push('## Pitch inventory (207 config)', '');
L.push('N+T inverts `P = Round(13.75·2^((N+T−9)/12)) \\ 2`. Note = N+T − 1 (Common Melody AUDIOPITCHBEND 1), ' +
  'spelled c..b = 60..71, C.. = 72...', '');
row('Hz', 'N+T', 'Note', 'Notes');
L.push('|---:|---:|---|---:|');
for (const [hz, n] of tally(notes(g207).map((m) => m.hz))) row(hz, invertHz(hz), nameOfHz(hz), n);
L.push('');

L.push('## 147 ↔ 207 comparison', '');
L.push(`- Marks: ${g147.length} vs ${g207.length}. Kind/continues/period/stress/vowel mismatches: **${structural}**. ` +
  `Duration mismatches: **${durDiff}**.`);
L.push(`- Pitch pairs (147 ↔ 207), every one checked |12·log2(h207/h147) − 6| < 0.1 in the tests:`, '');
row('147 Hz', '207 Hz', 'N+T (147)', 'N+T (207)', 'Semitones', 'Notes');
L.push('|---:|---:|---:|---:|---:|---:|');
for (const [k, n] of [...pairs.entries()].sort((a, b) => Number(a[0].split('↔')[0]) - Number(b[0].split('↔')[0]))) {
  const [lo, hi] = k.split('↔').map(Number);
  row(lo, hi, invertHz(lo), invertHz(hi), (12 * Math.log2(hi / lo)).toFixed(3), n);
}
L.push('');
L.push(`- Phoneme differences: ${phonMarks} note marks, ${tokenDiffs} aligned phoneme tokens. Patterns (147 → 207):`, '');
row('147', '207', 'Marks');
L.push('|---|---|---:|');
for (const [d, n] of [...phonDiffs.entries()].sort((a, b) => b[1] - a[1])) {
  const [x, y] = d.split(' → ');
  row(`\`${x}\``, `\`${y}\``, n);
}
L.push('');

L.push('## Per-verse decode, Gen 1:1–2:3', '');
L.push('`mark:syllable=note/ms`, a melisma continuation joined with `~`, rests `‖ms‖`. Syllable = the ' +
  'phonemes of the group (`\'` = stressed, `.` = sof pasuq). Note names as in the pitch inventory.', '');
const compact = (m: NoteMark) => m.phons.map((p) => (p.stressed ? "'" : '') + p.ph).join('') + (m.period ? '.' : '');
for (let k = 0; k <= 33; k++) {
  const seg = segs[k];
  const parts: string[] = [];
  for (const syl of syllables(seg.marks.filter((m) => m.kind === 'note'))) {
    parts.push(syl.marks.map((m) => `${m.n}:${compact(m)}=${nameOfHz(m.hz)}/${m.ms}`).join('~'));
  }
  // interleave rests in mark order
  const items: [number, string][] = parts.map((p) => [Number(p.split(':')[0]), p]);
  for (const r of rests(seg.marks)) items.push([r.n, `‖${r.ms}‖`]);
  items.sort((a, b) => a[0] - b[0]);
  L.push(`**${refs[k]}** (marks ${seg.first}–${seg.last})`, '', items.map((x) => x[1]).join(' '), '');
}
fs.writeFileSync(path.join(root, 'docs/M2-GOLDEN.md'), L.join('\n'));

// --- fixture: marks 0–181 (Gen 1:1–1:5), hand labels preserved ---
type Label = { verse: number; word: number; syl: number };
type FixMark = { n: number; raw: string; kind: 'note' | 'rest'; ms: number; hz?: number; vowel?: string;
  stressed?: boolean; continues?: boolean; period?: boolean; note?: string } & Partial<Label>;
const old = new Map<number, FixMark>();
if (fs.existsSync(FIXTURE)) for (const m of JSON.parse(fs.readFileSync(FIXTURE, 'utf8')).marks as FixMark[]) old.set(m.n, m);
const fixMarks: FixMark[] = markRange(g207, 0, segs[4].last).map((m) => {
  const base: FixMark = m.kind === 'rest'
    ? { n: m.n, raw: raw207[m.n], kind: 'rest', ms: m.ms }
    : { n: m.n, raw: raw207[m.n], kind: 'note', ms: m.ms, hz: m.hz, note: nameOfHz(m.hz), vowel: m.vowel,
      stressed: m.stressed, continues: m.continues, period: m.period };
  const o = old.get(m.n);
  if (o && o.raw !== base.raw) throw new Error(`fixture mark ${m.n}: raw changed (${o.raw} → ${base.raw}); relabel by hand`);
  if (o && m.kind === 'note' && o.verse !== undefined) Object.assign(base, { verse: o.verse, word: o.word, syl: o.syl });
  return base;
});
const verses = genRows.slice(0, 5).map((r) => ({ verse: r.verse, words: r.text.split(' ').filter(Boolean) }));
const fixture = {
  about: 'Gen 1:1–1:5, golden marks 0–181 decoded from ' + F207 + ' (scripts/golden-report.ts). ' +
    'verse/word/syl on note marks are HAND LABELS (word = 0-based index into text.split(" ").filter(Boolean), ' +
    'syl = 0-based syllable in that word, counting through maqaf). The script preserves them.',
  book: 'gen', chapter: 1, verses, marks: fixMarks,
};
const json = JSON.stringify(fixture, null, 0)
  .replace(/^\{/, '{\n').replace(/,"marks":\[/, ',\n"marks":[\n').replace(/\},\{"n"/g, '},\n{"n"').replace(/\]\}$/, '\n]}\n')
  .replace(/,"verses":\[/, ',\n"verses":[\n').replace(/\]\},\{"verse"/g, ']},\n{"verse"');
JSON.parse(json);
fs.writeFileSync(FIXTURE, json);
const unlabelled = fixMarks.filter((m) => m.kind === 'note' && m.verse === undefined).length;
console.log(`wrote docs/M2-GOLDEN.md and ${path.relative(root, FIXTURE)} (${fixMarks.length} marks, ${unlabelled} note marks unlabelled)`);
