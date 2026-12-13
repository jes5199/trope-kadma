// The staff's lyric line: a stand-in transliterator built on our syllabifier. Pure.
// VERIFIED for Gen 1:1–2:3 (R-LYR, bead tt-p6v, plan gate 3): every verse's printed lyrics (syllables, bold, extenders,
// word runs) match the original's, tests/corpus/staff-lyrics.test.ts vs tests/fixtures/golden/staff-lyrics-gen1_1-2_3.txt.
// Beyond that span the rules marked "guess" are still unverified. The syllable BOUNDARIES are never guessed:
// they are the syllabifier's (analyzeWord + syllablesOf, the same call prepareVerses makes for the melody engine).
// Screenshot reference (Gen 1:1, caps = bold): B' rei SHIT | ba RA | e lo HIM | EIT | ha sha MA yim | v' EIT | ha a(retz)
import type { ReadingRow } from '../readings';
import type { Token } from '../notation/tokenize';
import { analyzeWord, bookSylCtx, nameReadingAt, syllablesOf, type BookSylCtx, type Syllable } from '../syllables/syllabify';
import { ketivLeadShift, sungWords } from '../melody/units';
import type { HebChar } from '../syllables/vowelSound';
import type { LyricFn } from './model';

/** VowelSound → spelling. Vocal shewa (and a chatef under a non-guttural, which reads AX) is `'`. */
const VOWEL: Readonly<Record<string, string>> = {
  AH: 'a', A1: 'a', EH: 'e', E1: 'e', EY: 'ei', IY: 'i', O: 'o', O1: 'o', U: 'u', AX: "'",
};

/** MC consonant → spelling: [with dagesh, without]. Alef and ayin are silent. */
const CONS: Readonly<Record<string, readonly [string, string]>> = {
  ')': ['', ''], '(': ['', ''],
  B: ['b', 'v'], K: ['k', 'ch'], P: ['p', 'f'],
  G: ['g', 'g'], D: ['d', 'd'], H: ['h', 'h'], W: ['v', 'v'], Z: ['z', 'z'], X: ['ch', 'ch'], '+': ['t', 't'],
  Y: ['y', 'y'], L: ['l', 'l'], M: ['m', 'm'], N: ['n', 'n'], S: ['s', 's'], C: ['tz', 'tz'], Q: ['k', 'k'],
  R: ['r', 'r'], $: ['sh', 'sh'], '&': ['s', 's'], '#': ['sh', 'sh'], T: ['t', 't'],
};

/** A letter that is not sounded here: a mater lectionis or a final bare he. guess (R-LYR M1..M3). */
function silent(chars: HebChar[], i: number): boolean {
  const c = chars[i];
  if (c.sound || c.vowel || c.dagesh) return false;
  const p = i > 0 && chars[i - 1].subword === c.subword ? chars[i - 1] : undefined;
  const n = i + 1 < chars.length && chars[i + 1].subword === c.subword ? chars[i + 1] : undefined;
  // M1 final he without mappiq is silent, EXCEPT after qamats (gadol), where the original spells it `h`:
  // y'-TAH (Gen 1:2, observed, docs/OBSERVED.md batch 1).
  // Nor after patach or segol before a maqaf when its sub-word has no accent of its own (reference b40): "Mah-" (Qoh 1:3
  // MAH-Y.IT:RO73WN, 2-koh/3b-koh staff shots), "o-leh-" (the tutor's (OWLEH-W:YO60WR"71D, 4c-tut-teh-staff.png). Still
  // silent (lyric golden): after an accented segol, Gen 1:12 (O75&EH-P.:RI91Y "o se"; after tsere, Gen 1:31
  // W:/HIN."H-+OWB "v' hi nei". guess: these four words are all the evidence.
  if (c.ch === 'H') {
    if (!c.subEnd || (p?.vowel === 'F' && p.sound !== 'O')) return false;
    return !((p?.vowel === 'A' || p?.vowel === 'E') && proclitic(chars, c.subword));
  }
  if (c.ch === 'W') return p?.vowel === 'O'; // M2 holam male (MO74W(:ADI80YM)
  if (c.ch === 'Y') {
    // M3 hiriq-, tsere-, segol-yod; and the yod of -FYW ("-av")
    if (p && (p.vowel === 'I' || p.vowel === '"' || p.vowel === 'E')) return true;
    return !!(n && n.ch === 'W' && n.subEnd && !n.vowel && !n.dagesh);
  }
  return false;
}

/** A maqaf sub-word before the word's last one, with no accent on any of its letters. */
function proclitic(chars: HebChar[], sub: number): boolean {
  const mine = chars.filter((x) => x.subword === sub);
  return chars.some((x) => x.subword > sub) && mine.every((x) => x.accents.length === 0);
}

/** The divine name (read as its qere, syllabify.ts nameOfHashem): letter index → spelling override. */
function divineName(chars: HebChar[]): Map<number, string> {
  const out = new Map<number, string>();
  for (let j = 0; j + 3 < chars.length; j++) {
    const reading = nameReadingAt(chars, j);
    if (!reading) continue;
    if (chars[j].subword !== chars[j + 3].subword || !chars[j + 3].subEnd) continue;
    const elohim = reading === 'Elohim'; // a-do-nay (R-LYR-AY, reference b54/b55) or e-lo-him
    // R-NAME-PREPOS-FIRST (syllabify.ts N5): a name sung on its first syllable alone spells only that syllable
    const m = chars[j + 1].mute ? (_: string) => '' : (s: string) => s;
    out.set(j, '').set(j + 1, m(elohim ? 'l' : 'd')).set(j + 2, m(elohim ? 'h' : 'n')).set(j + 3, m(elohim ? 'm' : 'y'));
  }
  return out;
}

/** `coda`: the letter comes after its syllable's nucleus (it closes the syllable). */
function consonant(chars: HebChar[], i: number, names: Map<number, string>, coda = false): string {
  const o = names.get(i);
  if (o !== undefined) return o;
  const c = chars[i];
  if (silent(chars, i)) return '';
  // A bare yod CLOSING a syllable after patach/qamats is the diphthong, spelled "y" (R-LYR-AY, reference b55): Lev 27:34
  // "a-do-nay" and "si-nay" (b55 staff-end/e55-weisberg-staff5.png, every style), Isa 54:1 "a-do-nay" (b54 *-staff.png,
  // which staff-b54 had transcribed as ours, "nai"), the blessing's "a-do-nay," (b6 hy8). A bare yod that OPENS its
  // syllable (its nucleus is the next letter, a shureq) is the consonant: v'-ha-YU (Gen 1:14, 1:15, lyric golden).
  if (c.ch === 'Y' && !c.vowel && !c.sound && coda) {
    const p = i > 0 && chars[i - 1].subword === c.subword ? chars[i - 1] : undefined;
    if (p && (p.vowel === 'A' || p.vowel === 'F')) return 'y';
  }
  const pair = CONS[c.ch];
  if (!pair) throw new Error(`translit: unknown consonant ${JSON.stringify(c.ch)}`);
  return c.dagesh ? pair[0] : pair[1]; // a doubling dagesh is not doubled
}

function vowel(sound: string): string {
  const v = VOWEL[sound];
  if (v === undefined) throw new Error(`translit: unknown vowel sound ${JSON.stringify(sound)}`);
  return v;
}

/** One word's tokens → its syllables' spellings, aligned one-to-one with syllablesOf(analyzeWord(...)). */
export function translitWord(tokens: Token[], lastWordOfVerse: boolean, book: BookSylCtx = {}): { syllables: Syllable[]; text: string[] } {
  const an = analyzeWord(tokens, { lastWordOfVerse, ...book });
  const syllables = syllablesOf(an);
  const { chars } = an;
  const names = divineName(chars);
  const byTok = new Map(chars.map((c, i) => [c.tok, i]));
  const text = syllables.map((s, k) => {
    // a carried vowel (Jerusalem's hiriq) shares its letter with the previous syllable: only its vowel is new
    const carried = k > 0 && syllables[k - 1].letters[1] === s.letters[0];
    let out = '';
    let nucleusDone = false;
    for (let t = s.letters[0]; t <= s.letters[1]; t++) {
      const i = byTok.get(t);
      if (i === undefined) continue; // non-letter token
      const c = chars[i];
      if (carried && t === s.letters[0]) { out += vowel(s.vowel); nucleusDone = true; continue; }
      const isNucleus = !nucleusDone && !!c.sound && c.sound === s.vowel;
      if (!isNucleus) { out += consonant(chars, i, names, nucleusDone); continue; }
      nucleusDone = true;
      const v = vowel(c.sound);
      if (c.kind === 'shureq') out += v; // the vav is the vowel
      else if (c.kind === 'furtive') out += v + consonant(chars, i, names); // ru-ach
      else out += consonant(chars, i, names) + v;
    }
    return out;
  });
  return { syllables, text };
}

/**
 * The tutorials' `],` and `].` (TUTORIAL_BRACKETS; only in the HaftarahBlessing files) put a "," / "." after the
 * word's last syllable in the lyrics, though `].` draws nothing in the text (tt-hy8, b6 hy8-staff-sb-top-vs-p-bottom.png:
 * H18Sb "b'-ya-mei-nu." vs H18P "nu"; "a-do-nay," in both).
 */
const LYRIC_PUNCT: Readonly<Record<string, string>> = { ',': ',', '.': '.' };
export function withPunct(tokens: Token[], text: string[]): string[] {
  const p = tokens.flatMap((t) => (t.t === 'bracket' && LYRIC_PUNCT[t.code] ? [LYRIC_PUNCT[t.code]] : [])).join('');
  if (!p || !text.length) return text;
  return [...text.slice(0, -1), text[text.length - 1] + p];
}

/**
 * Rows → a LyricFn for staffItems: (row index, word index as ReadingView's, syllable) → the syllable's spelling.
 * guess (R-LYR CAP): the first syllable of a verse is capitalised ("B'" in the screenshot).
 * Throws for a syllable the syllabifier does not produce (a staff/engine mismatch must be loud).
 */
export function translitLyrics(rows: ReadingRow[]): LyricFn {
  const verses = rows.map((row) => {
    const { words: toks, ketivLead: lead } = sungWords(row.text); // the words the melody engine sings (units.ts K1, R-MAQAF-SPACE)
    const lastWord = toks.map((w) => w.some((t) => t.t === 'letter')).lastIndexOf(true);
    // R-KETIV-MAQAF-LEAD (`lead`): "" for the ketiv's note, then the word without its last syllable
    const words = toks.map((tokens, i) => withPunct(tokens, translitWord(tokens, i === lastWord, bookSylCtx(row.book)).text))
      .map((w, i) => (lead.has(i) ? ketivLeadShift(w, '') : w));
    const first = words.findIndex((w) => w.length > 0);
    if (first >= 0) words[first][0] = words[first][0].charAt(0).toUpperCase() + words[first][0].slice(1);
    return words;
  });
  return (r, w, s) => {
    const t = verses[r]?.[w]?.[s];
    if (t === undefined) throw new Error(`translit: no syllable ${s} of word ${w} in row ${r}`);
    return t;
  };
}
