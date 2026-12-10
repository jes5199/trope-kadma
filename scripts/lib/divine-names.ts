// Divine-name coverage (jes, 2026-12-09): every divine-name occurrence in the readings data, found with the ENGINE's own
// parse (core/syllables analyzeWord → HebChar[], the same call generate.ts speakBody makes) and the engine's own conditions,
// never with regexes on the encoding. Two layers:
//   Layer 1, PRONUNCIATION: YHWH only (the one name with name-specific engine code: generate.ts divineName N1-N4,
//     syllabify.ts nameOfHashem). Its class is the combination of the conditions divineName decides on: read as Adonai or
//     Elohim; the AL onset (yes: word start / after a vowel; no: a vowelled prefix makes the yod silent, R-NAME-AL-CLOSED's
//     closed syllable, or the Elohim reading); the prefix bet sung plosive (R-DIVINE-PREFIX-BET). Each class is checked
//     against the engine's own phoneme output (syllablePhonemes): a class that disagrees with what the engine sings throws.
//   Layer 2, MELODY: (reading type, trope unit on the name) for YHWH, the Elohim family, El, Adonai written, Shaddai, Yah.
//     The trope is the engine's TropeUnit name (what the melody tables key on), for every unit whose owned syllables
//     include the name's.
// Not a validation-index input (scripts/validation-index.ts --list-inputs): nothing here feeds the badges.
// Used by scripts/divine-names.ts (report + reference request), scripts/test-matrix.ts (the "Divine names" section) and
// tests/unit/divine-names.test.ts.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { ReadingRow, ReadingsDb } from '../../src/core/readings';
import type { Style } from '../../src/core/melody/tropedef';
import { prepareVerses, endsVerse, tropeUnits, type VerseIn } from '../../src/core/melody/units';
import { analyzeWord, nameReadingAt } from '../../src/core/syllables/syllabify';
import type { HebChar } from '../../src/core/syllables/vowelSound';
import { CAPTURE_207, CONSONANT, speakReading, syllablePhonemes, type SpeakOpts } from '../../src/core/speak/generate';
import { ACCENT_DEFS, accentByName } from '../../src/core/speak/accents';
import { melodyOptsFor, defaultStyle, stylesOfType } from '../../src/core/melody/styles';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

// ───────────── reading types

/** The tropedef TYPE a book is read with (cls, the blessing rows, is not a reading). */
export const TORAH_BOOKS: ReadonlySet<string> = new Set(['gen', 'exo', 'lev', 'num', 'deu']);
export function readingType(book: string): string | null {
  if (TORAH_BOOKS.has(book)) return 'Torah';
  if (book === 'est') return 'Esther';
  if (book === 'lam') return 'Eichah';
  if (book === 'rut' || book === 'qoh' || book === 'sos') return 'Ruth-Koheles-ShirHashirim';
  if (book === 'psa') return 'Tehillim';
  if (book === 'cls') return null;
  return 'Haftarah'; // the prophets, and Nehemiah (Rosh Hashanah Day 1's alternative haftarah, sedrot.xml)
}
export const TYPES = ['Torah', 'Haftarah', 'Esther', 'Eichah', 'Ruth-Koheles-ShirHashirim', 'Tehillim'] as const;

// ───────────── Layer 1 classes

export type Reading = 'Adonai' | 'Elohim';
/** why the yod has (or has not) the AL onset (generate.ts divineName) */
export type Onset =
  | 'al-initial'      // AL: the yod opens its sub-word (Y:HWFH)
  | 'al-after-vowel'  // AL: a vowelled letter before the yod keeps it (golden b11 Lam 3:18 M"/Y:HWF75H `M EY | AL A1`)
  | 'prefix'          // no AL: a vowelled prefix, the yod silent (LA/YHWFH `L A1`; Elohim W:/L"/YHWIH `L EY | E1`)
  | 'closed'          // no AL: R-NAME-AL-CLOSED, a silent consonant closes the syllable before (golden b69-2 Deu 32:6)
  | 'elohim';         // no AL: read as Elohim with its own yod (golden m408 Hab 3:19 Y:HWIH `E1`)
export type L1Class = { reading: Reading; onset: Onset; prefixBet: boolean };
export const classKey = (c: L1Class) => `${c.reading}|${c.onset}|${c.prefixBet ? 'bet' : '-'}`;
const ONSET_LABEL: Record<Onset, string> = {
  'al-initial': 'AL onset, word start', 'al-after-vowel': 'AL onset after a vowel (prefix keeps the yod\'s shewa)',
  prefix: 'no AL: vowelled prefix, yod silent (Elohim: the prefix keeps its vowel, R-NAME-ELOHIM-PREFIX)', closed: 'no AL: closed syllable before (R-NAME-AL-CLOSED)', elohim: 'no AL: Elohim, own yod',
};
export const classLabel = (c: L1Class) => `${c.reading}: ${ONSET_LABEL[c.onset]}${c.prefixBet ? ', prefix bet plosive (R-DIVINE-PREFIX-BET)' : ''}`;

/** generate.ts divineName's match (N1-N4), on chars already analysed (analyzeWord): the yod's index → its class. */
export function yhwhAt(chars: HebChar[]): Map<number, L1Class> {
  const out = new Map<number, L1Class>();
  for (let j = 0; j + 3 < chars.length; j++) {
    // the same test as divineName
    const reading = nameReadingAt(chars, j);
    if (!reading) continue;
    const y = chars[j];
    const elohim = reading === 'Elohim';
    const py = chars[j - 1];
    const closed = !!py && py.subword === y.subword && !py.sound && !py.kind;
    const al = !!y.sound && !elohim && !closed;
    const prefixBet = !!py && py.ch === 'B' && !py.dagesh && !y.sound && py.subword === y.subword;
    // a vowelled prefix: the yod silent; before Elohim it keeps its own vowel and the yod carries E1 (R-NAME-ELOHIM-PREFIX)
    const prefixed = !y.sound || (elohim && y.vowel === '' && !!py?.kind && py.subword === y.subword);
    const onset: Onset = prefixed ? 'prefix' : elohim ? 'elohim' : closed ? 'closed'
      : al && py && py.subword === y.subword ? 'al-after-vowel' : 'al-initial';
    out.set(j, { reading: elohim ? 'Elohim' : 'Adonai', onset, prefixBet });
  }
  return out;
}

// ───────────── the other names (Layer 2 only)

export type Form = 'YHWH' | 'Elohim family' | 'El' | 'Adonai written' | 'Shaddai' | 'Yah';
export const FORMS: readonly Form[] = ['YHWH', 'Elohim family', 'El', 'Adonai written', 'Shaddai', 'Yah'];

/** The other names on a word's analysed chars: [form, first char, last char]. HebChar fields only. */
export function otherNamesAt(chars: HebChar[]): Array<[Form, number, number]> {
  const out: Array<[Form, number, number]> = [];
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i], n1 = chars[i + 1], n2 = chars[i + 2], n3 = chars[i + 3];
    const same = (x?: HebChar) => !!x && x.subword === c.subword;
    // Elohim family: alef, lamed with holam (bare vav of holam male allowed), he: )E:LOHIYM, )ELOH"Y, L")LOHIYM, )ELOWAH.
    // Not )"LEH (segol), )FLFH (qamats).
    if (c.ch === ')' && same(n1) && n1.ch === 'L' && n1.vowel === 'O') {
      const hi = same(n2) && n2.ch === 'H' ? i + 2 : same(n2) && n2.ch === 'W' && !n2.vowel && same(n3) && n3.ch === 'H' ? i + 3 : -1;
      if (hi >= 0) { out.push(['Elohim family', i, hi]); continue; }
    }
    // El: alef with tsere opening its morpheme, lamed with no vowel closing the sub-word ()"L, HF/)"L, L:/)"L)
    if (c.ch === ')' && c.vowel === '"' && c.morphStart && same(n1) && n1.ch === 'L' && !n1.vowel && n1.subEnd) { out.push(['El', i, i + 1]); continue; }
    // Adonai written: alef, dalet with holam, nun with qamats, final bare yod ()ADONFY, LA)DONFY). Not )ADONAY (patach).
    if (c.ch === ')' && same(n1) && n1.ch === 'D' && n1.vowel === 'O' && same(n2) && n2.ch === 'N' && n2.vowel === 'F'
      && same(n3) && n3.ch === 'Y' && !n3.vowel && n3.subEnd) { out.push(['Adonai written', i, i + 3]); continue; }
    // Shaddai: shin with patach opening its morpheme, dalet with dagesh and patach or (pausal) qamats, final bare yod
    // ($AD.AY, $AD.F92Y). The personal names Tzurishaddai and Ammishaddai (CW.RI75Y$AD.F75Y) are no morpheme start.
    if (c.ch === '$' && c.vowel === 'A' && c.morphStart && same(n1) && n1.ch === 'D' && n1.dagesh && (n1.vowel === 'F' || n1.vowel === 'A')
      && same(n2) && n2.ch === 'Y' && !n2.vowel && n2.subEnd) { out.push(['Shaddai', i, i + 2]); continue; }
    // Yah: yod with qamats opening its morpheme, he with mappiq closing the sub-word (YFH., B.:/YFH., HA75L:LW.-YF75H.)
    if (c.ch === 'Y' && c.vowel === 'F' && c.morphStart && same(n1) && n1.ch === 'H' && n1.dagesh && n1.subEnd) { out.push(['Yah', i, i + 1]); continue; }
  }
  return out;
}

// ───────────── occurrences

export type Occurrence = {
  book: string; chapter: number; verse: number;
  /** word index in the verse (VerseIn.words, = MarkRef.word) */ word: number;
  raw: string; form: Form;
  /** YHWH only */ l1?: L1Class;
  type: string;
  /** the trope units sung on the name's syllables (TropeUnit.name, in order) */ tropes: string[];
};
/** a YHWH skeleton (Y H W H in one sub-word) that divineName does not read as the name */
export type Unread = { book: string; chapter: number; verse: number; word: number; raw: string };

/** The analysed chars of word `wi`, as generate.ts speakBody analyses it (lastWordOfVerse, prayer, psalm, eichah). */
export function wordChars(v: VerseIn, wi: number): HebChar[] {
  const w = v.words[wi];
  const last = endsVerse(v.words.map((x) => x.tokens)) ? v.words.map((x) => x.tokens.some((t) => t.t === 'letter')).lastIndexOf(true) : -1;
  return analyzeWord(w.tokens, { lastWordOfVerse: wi === last, prayer: w.prayer, psalm: w.psalm, eichah: w.eichah }).chars;
}

/** The syllable indices holding chars [a, b] (by token). */
function sylRange(v: VerseIn, wi: number, chars: HebChar[], a: number, b: number): [number, number] {
  const syls = v.words[wi].syllables;
  const lo = chars[a].tok, hi = chars[b].tok;
  const idx = syls.map((s, k) => (s.letters[1] >= lo && s.letters[0] <= hi ? k : -1)).filter((k) => k >= 0);
  return idx.length ? [idx[0], idx[idx.length - 1]] : [-1, -1];
}

/**
 * The engine's own phonemes agree with the class (a round trip through syllablePhonemes, default consonants): the
 * yod's syllable starts with AL iff the class has it, and a prefix bet sings `B ` iff R-DIVINE-PREFIX-BET applies.
 */
function checkClass(v: VerseIn, wi: number, chars: HebChar[], j: number, c: L1Class): string | null {
  const syls = v.words[wi].syllables;
  const ytok = chars[j].tok;
  const s = syls.findIndex((x) => ytok >= x.letters[0] && ytok <= x.letters[1]);
  if (s < 0) return 'no syllable holds the yod';
  const p = syllablePhonemes(chars, syls[s].letters, 'written', CONSONANT);
  const hasAl = p.onset.includes('AL');
  const wantAl = c.onset === 'al-initial' || c.onset === 'al-after-vowel';
  if (hasAl !== wantAl) return `AL onset ${hasAl} but class ${classKey(c)}`;
  if (c.prefixBet) {
    const btok = chars[j - 1].tok;
    const bs = syls.findIndex((x) => btok >= x.letters[0] && btok <= x.letters[1]);
    const bp = syllablePhonemes(chars, syls[bs].letters, 'written', CONSONANT);
    // a bet folded into the shureq conjunction's syllable (R-NAME-SHUREQ-PREFIX, Ps 26:1) opens its coda
    const b = chars[j - 1].fold ? bp.coda[0] : bp.onset[0];
    if (b !== 'B ') return `prefix bet sings ${JSON.stringify(b)}, not plosive`;
  }
  return null;
}

export type Scan = { occurrences: Occurrence[]; unread: Unread[]; verses: number };

/**
 * Every divine-name occurrence in `rows` (verse rows; `cls` and non-verse rows skipped). `tropesOf(type)` gives the trope
 * names known to the type's styles (legarmeh names: units.ts legarmehName needs them).
 */
export function scanNames(rows: readonly ReadingRow[], styleTropes: (type: string) => ReadonlySet<string>): Scan {
  const occurrences: Occurrence[] = [], unread: Unread[] = [];
  let verses = 0;
  for (const row of rows) {
    const type = readingType(row.book);
    if (!type || !row.text.trim() || /^~y\d+$/.test(row.text) || (row.alt_idx ?? -1) !== -1) continue;
    verses++;
    const [v] = prepareVerses([row]);
    let units: ReturnType<typeof tropeUnits> | null = null;
    const unitsOf = () => (units ??= tropeUnits([v], { styleTropes: styleTropes(type), tehillim: type === 'Tehillim' }));
    v.words.forEach((w, wi) => {
      if (!w.syllables.length) return;
      const chars = wordChars(v, wi);
      const found: Array<[Form, number, number, L1Class?]> = [];
      for (const [j, c] of yhwhAt(chars)) {
        const bad = checkClass(v, wi, chars, j, c);
        if (bad) throw new Error(`${row.book} ${row.chapter}:${row.verse} w${wi} ${w.raw}: ${bad}`);
        found.push(['YHWH', j, j + 3, c]);
      }
      // a YHWH skeleton the engine does not read as the name
      for (let j = 0; j + 3 < chars.length; j++) {
        const [y, h, ww, h2] = chars.slice(j, j + 4);
        if (y.ch === 'Y' && h.ch === 'H' && ww.ch === 'W' && h2.ch === 'H' && y.subword === h2.subword && !found.some((f) => f[1] === j))
          unread.push({ book: row.book, chapter: row.chapter, verse: row.verse, word: wi, raw: w.raw });
      }
      for (const [form, a, b] of otherNamesAt(chars)) found.push([form, a, b]);
      for (const [form, a, b, l1] of found) {
        const [s0, s1] = sylRange(v, wi, chars, a, b);
        const tropes = unitsOf().filter((u) => u.word === wi && u.syllables[1] >= s0 && u.syllables[0] <= s1).map((u) => u.name);
        occurrences.push({ book: row.book, chapter: row.chapter, verse: row.verse, word: wi, raw: w.raw, form, ...(l1 ? { l1 } : {}), type, tropes });
      }
    });
  }
  return { occurrences, unread, verses };
}

// ───────────── data loading (scripts and tests)

export const DATA = () => process.env.TT_DATA_DIR ?? '$TT_DATA_DIR';
export function readRows(): ReadingRow[] {
  return fs.readFileSync(path.join(DATA(), 'readings.jsonl'), 'utf8').split('\n').filter((l) => l.trim()).map((l) => JSON.parse(l) as ReadingRow);
}
/** the union of the type's styles' trope names */
export function tropeSets(styles: readonly Style[]): (type: string) => ReadonlySet<string> {
  const m = new Map<string, Set<string>>();
  return (type) => {
    let s = m.get(type);
    if (!s) { s = new Set(stylesOfType(styles, type).flatMap((x) => [...x.tropes.keys()])); m.set(type, s); }
    return s;
  };
}
/** The melody styles of a type, distinct names in file order (the What you hear list). */
export function melodiesOf(styles: readonly Style[], type: string): Style[] {
  const seen = new Set<string>();
  return stylesOfType(styles, type).filter((s) => (seen.has(s.name) ? false : (seen.add(s.name), true)));
}

/** distinct verses ("book ch:v") of a set of occurrences */
export const verseSet = (os: readonly Occurrence[]) => new Set(os.map((o) => `${o.book} ${o.chapter}:${o.verse}`));

/** The Layer 1 classes present, with counts and the shortest verse holding each (by row length). */
export function l1Classes(occ: readonly Occurrence[], db: ReadingsDb): Array<{ key: string; cls: L1Class; n: number; verses: number; shortest: Occurrence }> {
  const by = new Map<string, Occurrence[]>();
  for (const o of occ) if (o.l1) by.set(classKey(o.l1), [...(by.get(classKey(o.l1)) ?? []), o]);
  const len = (o: Occurrence) => db.verse(o.book, o.chapter, o.verse)?.text.length ?? 1e9;
  return [...by].map(([key, os]) => ({ key, cls: os[0].l1!, n: os.length, verses: verseSet(os).size,
    shortest: os.reduce((a, b) => (len(b) < len(a) ? b : a)) })).sort((a, b) => b.n - a.n);
}

// ───────────── Layer 1 exactness: the goldens that sing a class in an accent

/** The accent columns: '' (the panel's blank default) and the six of accents.ts, in the panel's order. */
export const ACCENTS: readonly string[] = ['', ...ACCENT_DEFS.map((a) => a.name)];
export const accentLabel = (a: string) => a || 'Default (blank)';

/**
 * The goldens captured with an accent other than the blank default, as their tests set it (every other golden is the
 * default). Each entry cites its gate; tests/unit/divine-names.test.ts checks the cited file names the golden and the
 * accent.
 */
export const GOLDEN_ACCENT: ReadonlyArray<{ f: string; accent: string; test: string }> = [
  ...ACCENT_DEFS.map((a, k) => ({ f: `m428-accent-${k + 1}.txt`, accent: a.name, test: 'tests/corpus/speak-hear.test.ts' })),
  // the fresh-default "147 config" is Voice Baritone + Accent Sephardi byte for byte (docs/M5-ACCENTS.md; speak-golden's CAPTURE_147)
  { f: 'dectalk-speak-breisheet-rishon.txt', accent: 'Sephardi', test: 'tests/corpus/speak-golden.test.ts' },
  { f: 'm524c-lechlecha-ashk-trad.txt', accent: 'Ashkenazi Traditional', test: 'tests/corpus/speak-hear.test.ts' },
  { f: 'm524d-hab-shavuot2-galician.txt', accent: 'Galician', test: 'tests/corpus/speak-hear.test.ts' },
  { f: 'b23-1-hagadol-galician.txt', accent: 'Galician', test: 'tests/corpus/speak-b23.test.ts' },
  { f: 'b23-2a-shavuot2-ashkmodern.txt', accent: 'Ashkenazi Modern', test: 'tests/corpus/speak-b23.test.ts' },
  { f: 'b23-2b-shavuot2-ussephardi.txt', accent: 'U.S. Sephardi', test: 'tests/corpus/speak-b23.test.ts' },
  { f: 'b23-3-noach-haftarah-ashktrad.txt', accent: 'Ashkenazi Traditional', test: 'tests/corpus/speak-b23.test.ts' },
  { f: 'b23-4a-gen-rishon-sephardi.txt', accent: 'Sephardi', test: 'tests/corpus/speak-b23.test.ts' },
  { f: 'b23-4b-gen-rishon-sephtrad.txt', accent: 'Sephardi Traditional', test: 'tests/corpus/speak-b23.test.ts' },
  { f: 'b23b-hab-ashkmodern.txt', accent: 'Ashkenazi Modern', test: 'tests/corpus/speak-b23b.test.ts' },
  { f: 'b23b-hab-sephardi.txt', accent: 'Sephardi', test: 'tests/corpus/speak-b23b.test.ts' },
  { f: 'b23b-hab-sephtrad.txt', accent: 'Sephardi Traditional', test: 'tests/corpus/speak-b23b.test.ts' },
  { f: 'b23b-hab-ussephardi.txt', accent: 'U.S. Sephardi', test: 'tests/corpus/speak-b23b.test.ts' },
  // reference dn1 (Divine names Layer 1): Gen 18:14, Deu 32:6, Num 21:7, Ps 68:21 in each of the six accents
  ...([['ashktrad', 'Ashkenazi Traditional'], ['ashkmodern', 'Ashkenazi Modern'], ['sephardi', 'Sephardi'],
    ['sephtrad', 'Sephardi Traditional'], ['ussephardi', 'U.S. Sephardi'], ['galician', 'Galician']] as const).flatMap(([a, accent], i) =>
    ['gen18_14', 'deu32_6', 'num21_7', 'ps68_21'].map((v, j) => ({ f: `dn1-${4 * i + j + 1}-${v}-${a}.txt`, accent, test: 'tests/corpus/speak-dn1.test.ts' }))),
];

/** The speak line of a golden file (comment lines `#` dropped). */
export function speakLineOf(text: string): string {
  return text.split('\n').filter((l) => l.startsWith('[:phon')).join('');
}

/**
 * A speak string → its syllables' pitch-free signatures, `onset|vowel|coda`: the first note's onset, the last note's
 * vowel and coda (a melisma's earlier notes repeat the vowel, Galician's with another token), stress marks, timings and
 * rests dropped. Lower-case phonemes (Galician) kept as they are.
 */
export function syllableSigs(speak: string): string[] {
  const out: string[] = [];
  let onset: string | null = null;
  const clean = (s: string) => s.replace(/<[^>]*>/g, ' ').replace(/'/g, '').replace(/\s+/g, ' ').trim();
  for (const m of speak.matchAll(/\[([^\]]*)\]/g)) {
    const body = m[1];
    if (body.startsWith(':') || /^JH<\d+,>-$/.test(body) || body === 'jh-' || body === 'JH') continue;
    let s = body.replace(/\s+$/, '');
    const cont = s.endsWith('-');
    if (cont || s.endsWith('.')) s = s.slice(0, -1);
    // the vowel: the phoneme right before the first pitched timing with ms > 0
    const t = [...s.matchAll(/<(\d+),(\d+)>/g)].find((x) => Number(x[1]) > 0);
    let on = '', vow = '', coda = '';
    if (t) {
      const before = s.slice(0, t.index);
      const k = Math.max(before.lastIndexOf('>'), -1);
      on = clean(before.slice(0, k + 1)); vow = clean(before.slice(k + 1)); coda = clean(s.slice(t.index! + t[0].length));
    } else vow = clean(s);
    if (onset === null) onset = on;
    if (!cont) { out.push(`${onset}|${vow}|${coda}`); onset = null; }
  }
  return out;
}

/** Our speak string for one verse row in `accent` ('' = blank), in the type's default melody, syllables per word. */
export function verseWordSigs(row: ReadingRow, type: string, styles: readonly Style[], accent: string): string[][] | null {
  const style = defaultStyle(styles, type)?.style;
  if (!style) return null;
  const acc = accentByName(accent);
  const opts: SpeakOpts = melodyOptsFor({ ...CAPTURE_207, ...(acc ? { accent: acc } : {}) }, type);
  let sp;
  try { sp = speakReading([{ rows: [row] }], style, opts); } catch { return null; }
  const sigs = syllableSigs(sp.text);
  // marks → syllables: a syllable ends at a note mark that does not continue
  const words: string[][] = [];
  let k = 0;
  for (const mk of sp.marks) {
    if (mk.kind !== 'note' || !mk.last) continue;
    (words[mk.word] ??= []).push(sigs[k++]);
  }
  if (k !== sigs.length) return null;
  return words;
}

export type GoldenSet = { files: Array<{ f: string; accent: string }>; gated: (f: string) => boolean;
  /** the golden's text (default: tests/fixtures/golden/<f>); tests give a forged one */ read?: (f: string) => string };

/** The gated goldens: tests/fixtures/golden/*.txt whose name a tests/corpus file names. */
export function gatedGoldens(): GoldenSet {
  const gdir = path.join(ROOT, 'tests/fixtures/golden'), cdir = path.join(ROOT, 'tests/corpus');
  const corpus = fs.readdirSync(cdir).filter((f) => f.endsWith('.ts')).map((f) => fs.readFileSync(path.join(cdir, f), 'utf8')).join('\n');
  const acc = new Map(GOLDEN_ACCENT.map((g) => [g.f, g.accent]));
  const all = fs.readdirSync(gdir).filter((f) => f.endsWith('.txt'));
  const gated = (f: string) => corpus.includes(f) || corpus.includes(f.replace(/\.txt$/, ''));
  return { files: all.filter(gated).map((f) => ({ f, accent: acc.get(f) ?? '' })), gated };
}

/** `diff`: no golden sings the class as we do, but one sings the occurrence's neighbours with the name between them sung
 *  otherwise: a known difference (the matrix's KD), e.g. Ps 68:21 W:/L"/YHWIH before R-NAME-ELOHIM-PREFIX (tt-6rq1). */
export type L1Cell = { key: string; accent: string; exact: boolean; goldens: string[]; example?: Occurrence;
  diff?: { golden: string; o: Occurrence; ours: string; theirs: string } };

/**
 * Layer 1 exactness: a (class, accent) cell is EXACT when a gated golden captured in that accent sings, phoneme for
 * phoneme, the name word of an occurrence of the class with its neighbours (up to 2 words either side, the same verse),
 * as our call renders them in that accent. The window ties the hit to the occurrence (and so to its class); pitch and
 * rhythm are not compared (Layer 2's business).
 */
export function l1Exactness(occ: readonly Occurrence[], rows: readonly ReadingRow[], styles: readonly Style[],
  goldens: GoldenSet = gatedGoldens()): L1Cell[] {
  const gdir = path.join(ROOT, 'tests/fixtures/golden');
  const rowOf = new Map(rows.map((r) => [`${r.book} ${r.chapter}:${r.verse}`, r]));
  const y = occ.filter((o) => o.l1);
  const byVerse = new Map<string, Occurrence[]>();
  for (const o of y) { const k = `${o.book} ${o.chapter}:${o.verse}`; byVerse.set(k, [...(byVerse.get(k) ?? []), o]); }
  const cells = new Map<string, L1Cell>();
  for (const accent of ACCENTS) {
    const files = goldens.files.filter((g) => g.accent === accent);
    // windows: [before sigs, name sigs, after sigs] per occurrence
    type Win = { o: Occurrence; key: string; pre: string[]; name: string[]; post: string[] };
    const wins: Win[] = [];
    for (const [vk, os] of byVerse) {
      const row = rowOf.get(vk)!;
      const ws = verseWordSigs(row, os[0].type, styles, accent);
      if (!ws) continue;
      // the two sung words either side (a word with no syllables, a paseq's, is skipped)
      const sung = ws.map((w, i) => (w?.length ? i : -1)).filter((i) => i >= 0);
      for (const o of os) {
        const name = ws[o.word] ?? [];
        if (name.length < 2) continue;
        const at = sung.indexOf(o.word);
        const pre = sung.slice(Math.max(0, at - 2), at).flatMap((i) => ws[i]);
        const post = sung.slice(at + 1, at + 3).flatMap((i) => ws[i]);
        wins.push({ o, key: name.join('§'), pre, name, post });
      }
    }
    const want = new Set(wins.flatMap((w) => [w.name.slice(0, 2).join('§'), ...(w.pre.length >= 2 ? [w.pre.slice(0, 2).join('§')] : [])]));
    const diffs = new Map<string, L1Cell['diff']>();
    for (const g of files) {
      const sigs = syllableSigs(speakLineOf(goldens.read ? goldens.read(g.f) : fs.readFileSync(path.join(gdir, g.f), 'latin1')));
      const at = new Map<string, number[]>();
      for (let i = 0; i + 1 < sigs.length; i++) {
        const k = `${sigs[i]}§${sigs[i + 1]}`;
        if (want.has(k)) at.set(k, [...(at.get(k) ?? []), i]);
      }
      for (const w of wins) {
        const ps = at.get(w.name.slice(0, 2).join('§')) ?? [];
        const hit = ps.some((p) => w.name.every((s, k) => sigs[p + k] === s) && w.pre.every((s, k) => sigs[p - w.pre.length + k] === s)
          && w.post.every((s, k) => sigs[p + w.name.length + k] === s));
        if (!hit) {
          // a known difference: the 2 words before and after as ours, the name between them otherwise (up to 2 syllables
          // more or fewer)
          const ck = `${classKey(w.o.l1!)}\t${accent}`;
          if (diffs.has(ck) || w.pre.length < 3 || w.post.length < 3) continue;
          for (const p of at.get(w.pre.slice(0, 2).join('§')) ?? []) {
            if (!w.pre.every((s, k) => sigs[p + k] === s)) continue;
            const n0 = p + w.pre.length;
            const d = [0, 1, -1, 2, -2].find((d) => w.post.every((s, k) => sigs[n0 + w.name.length + d + k] === s));
            if (d === undefined) continue;
            const theirs = sigs.slice(n0, n0 + w.name.length + d);
            if (theirs.join('§') === w.name.join('§')) continue;
            diffs.set(ck, { golden: g.f, o: w.o, ours: w.name.join(' | '), theirs: theirs.join(' | ') });
            break;
          }
          continue;
        }
        const ck = `${classKey(w.o.l1!)}\t${accent}`;
        const c = cells.get(ck) ?? { key: classKey(w.o.l1!), accent, exact: true, goldens: [], example: w.o };
        if (!c.goldens.includes(g.f)) c.goldens.push(g.f);
        cells.set(ck, c);
      }
    }
    for (const [ck, d] of diffs) if (!cells.has(ck)) {
      const [key] = ck.split('\t');
      cells.set(ck, { key, accent, exact: false, goldens: [d!.golden], diff: d });
    }
  }
  const keys = [...new Set(y.map((o) => classKey(o.l1!)))];
  return keys.flatMap((key) => ACCENTS.map((accent) => cells.get(`${key}\t${accent}`) ?? { key, accent, exact: false, goldens: [] }));
}

// ───────────── Layer 2 exactness: (type, trope) × melody

export type Validation = { verses: Record<string, Record<string, string>>; readings: Record<string, { m: number; s?: Record<string, number> }> };
export function readValidation(): Validation {
  return JSON.parse(fs.readFileSync(path.join(ROOT, 'src/mobile/generated/validation.json'), 'utf8'));
}

/** Is verse (book ch:v) matched in melody `slug` of `type`? Tehillim: by whole chapters of "Tehillim by Chapter". */
export function matchedIn(val: Validation, type: string, slug: string, book: string, ch: number, v: number): boolean {
  if (type === 'Tehillim') {
    const r = val.readings[`Tehillim by Chapter${ch === 1 ? '' : `~${ch - 1}`}`];
    return !!r && r.s?.[slug] === r.m;
  }
  const list = val.verses[`${type}|${slug}`]?.[`${book} ${ch}`];
  if (!list) return false;
  return !!list.split(',')[v - 1];
}

export type L2Row = { type: string; trope: string; n: number; verses: number;
  cells: Array<{ melody: string; slug: string; exact: boolean; example?: Occurrence }> };

export function l2Grid(occ: readonly Occurrence[], styles: readonly Style[], val: Validation, slugify: (s: string) => string): L2Row[] {
  const rows = new Map<string, { type: string; trope: string; os: Occurrence[] }>();
  for (const o of occ) for (const t of new Set(o.tropes)) {
    const k = `${o.type}\t${t}`;
    const r = rows.get(k) ?? { type: o.type, trope: t, os: [] };
    r.os.push(o);
    rows.set(k, r);
  }
  const out: L2Row[] = [];
  for (const type of TYPES) {
    const ms = melodiesOf(styles, type);
    for (const r of [...rows.values()].filter((x) => x.type === type).sort((a, b) => b.os.length - a.os.length || a.trope.localeCompare(b.trope))) {
      out.push({ type, trope: r.trope, n: r.os.length, verses: verseSet(r.os).size, cells: ms.map((m) => {
        const slug = slugify(m.name);
        const ex = r.os.find((o) => matchedIn(val, type, slug, o.book, o.chapter, o.verse));
        return { melody: m.name, slug, exact: !!ex, ...(ex ? { example: ex } : {}) };
      }) });
    }
  }
  return out;
}

// ───────────── everything at once (scripts/test-matrix.ts's "Divine names" section)

export type Report = {
  scan: Scan; classes: ReturnType<typeof l1Classes>; grid: L1Cell[]; l2: L2Row[];
  /** the trope's display name in the type's default melody's tradition (tropenames3.xml), else its internal name */
  display: (type: string, name: string) => string;
};
export async function divineNamesReport(): Promise<Report> {
  const { DOMParser } = await import('@xmldom/xmldom');
  const { setDomParser } = await import('../../src/core/xml');
  const { parseTropedefs } = await import('../../src/core/melody/tropedef');
  const { TROPEDEF_FILES } = await import('../../src/core/melody/styles');
  const { parseReadings } = await import('../../src/core/readings');
  const { loadTropeNames, traditionOf } = await import('../../src/core/tropes/names');
  const { slugify } = await import('../../src/mobile/profile');
  setDomParser(new DOMParser() as never);
  const rd = (rel: string) => fs.readFileSync(path.join(DATA(), rel), 'utf8');
  const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(rd(`encodings/${f}`), f));
  const rows = readRows();
  const db = parseReadings(rd('readings.jsonl'));
  const scan = scanNames(rows, tropeSets(styles));
  const names = loadTropeNames(rd('encodings/tropenames3.xml'));
  const display = (type: string, name: string) => {
    const d = names.displayName(traditionOf(names, defaultStyle(styles, type)?.style.encoding), name);
    if (!d || d === name) return name;
    return d.replace(/ /g, '_') === name ? d : `${d} (${name})`; // REVII (REVIA), PASHTA (DOUBLE_PASHTA)
  };
  return { scan, classes: l1Classes(scan.occurrences, db), grid: l1Exactness(scan.occurrences, rows, styles),
    l2: l2Grid(scan.occurrences, styles, readValidation(), slugify), display };
}
