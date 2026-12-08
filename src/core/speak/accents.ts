// The "Accent:" choice → the phoneme layer of the speak() string. Pure. Every table below is read off the original
// app's own speak() strings (reference msg 50515, docs/OBSERVED.md batch 12; tests/fixtures/golden/m428-accent-1..6.txt:
// B'reisheet, Common Melody, every tab ticked, from 1:1, ONE accent chosen per capture, 7,832 marks each), aligned
// mark by mark with the default call. The header, the marks, the notes and the stress are the default's; only the
// letters → phonemes change. Evidence, token counts and the open questions: docs/M5-ACCENTS.md. Gated in
// tests/corpus/speak-hear.test.ts.
import type { HebChar } from '../syllables/vowelSound';
import { nextIn } from '../syllables/vowelSound';

/** letter → [plain, with dagesh] (the shape of generate.ts CONSONANT). */
export type ConsonantTable = Readonly<Record<string, readonly [string, string]>>;

/**
 * A vowel class: what the written vowel is, before the accent picks a token. `qamats` is qamats gadol (sounded AH),
 * `qatan` qamats qatan (O), `holam` any other O (holam, holam male, the divine name's), `u` shureq and qibbuts; the
 * rest by their default token.
 */
export type VowelClass = 'patach' | 'qamats' | 'qatan' | 'holam' | 'segol' | 'tsere' | 'hiriq' | 'u' | 'shewa' |
  'chatafPatach' | 'chatafSegol' | 'chatafQamats';

export type AccentDef = {
  name: string;
  /** G2's "same vowel" test for the intervocalic AL (generate.ts GlottalMode) */
  glottal: 'sound' | 'written';
  consonants: ConsonantTable;
  /** the vowel token on every note of the syllable (absent: the default token) */
  vowels?: Partial<Record<VowelClass, string>>;
  /** …on the syllable's LAST note only (a melisma's earlier notes take `vowels`) */
  lastVowels?: Partial<Record<VowelClass, string>>;
  /** a glide put before the coda on the syllable's last note */
  glide?: Partial<Record<VowelClass, string>>;
  /** Galician: qamats gadol is `closed` in a closed syllable (rule in qamatsClosed), else `open` */
  qamats?: { open: string; closed: string };
  /** ayin's phoneme in every position (Sephardi Traditional `NG`), instead of nothing / the intervocalic AL */
  ayin?: string;
  /** the intervocalic glottal and the divine name's AL (Galician `al`) */
  al?: string;
  /** the mappiq he in a coda (Galician `hhHHAL`) */
  mappiq?: string;
};

/** Ashkenazi Traditional and Ashkenazi Modern: sav, chaf, a spaced kaf `C `, tsadi `T S`, zayin `ZZ`, tav `T `. */
const ASHKENAZI: ConsonantTable = {
  B: ['V ', 'B '], G: ['G ', 'GG'], D: ['D ', 'DD'], H: ['H ', 'H '], W: ['V ', 'VV'], Z: ['ZZ', 'ZZ'],
  X: ['CH', 'CH'], '+': ['T ', 'TT'], Y: ['Y ', 'YY'], K: ['CH', 'C '], L: ['L ', 'L '], M: ['M ', 'MM'],
  N: ['N ', 'NN'], S: ['S ', 'SS'], P: ['F ', 'P '], C: ['T S', 'TTSS'], Q: ['K ', 'KK'], R: ['R ', 'R '],
  $: ['SH', 'SH'], '&': ['S ', 'SS'], '#': ['SH', 'SH'], T: ['S ', 'T '],
};
/** The default table (generate.ts CONSONANT) with zayin `ZZ` (Sephardi Traditional). */
const SEPHARDI_TRAD: ConsonantTable = {
  B: ['V ', 'B '], G: ['G ', 'GG'], D: ['D ', 'DD'], H: ['H ', 'H '], W: ['V ', 'VV'], Z: ['ZZ', 'ZZ'],
  X: ['CH', 'CH'], '+': ['T ', 'TT'], Y: ['Y ', 'YY'], K: ['CZ', 'K '], L: ['L ', 'L '], M: ['M ', 'MM'],
  N: ['N ', 'NN'], S: ['S ', 'SS'], P: ['F ', 'P '], C: ['T S ', 'TTSS'], Q: ['K ', 'KK'], R: ['R ', 'R '],
  $: ['SH', 'SH'], '&': ['S ', 'SS'], '#': ['SH', 'SH'], T: ['T ', 'T'],
};
/** U.S. Sephardi: no gemination (a dagesh only hardens B K P), `US_LL` for lamed, chaf, zayin `Z `, tav `T `. */
const US_SEPHARDI: ConsonantTable = {
  B: ['V ', 'B '], G: ['G ', 'G '], D: ['D ', 'D '], H: ['H ', 'H '], W: ['V ', 'V '], Z: ['Z ', 'Z '],
  X: ['CH', 'CH'], '+': ['T ', 'T '], Y: ['Y ', 'YY'], K: ['CH', 'K '], L: ['US_LL', 'US_LL'], M: ['M ', 'M '],
  N: ['N ', 'N '], S: ['S ', 'S '], P: ['F ', 'P '], C: ['T S ', 'T S '], Q: ['K ', 'K '], R: ['R ', 'R '],
  $: ['SH', 'SH'], '&': ['S ', 'S '], '#': ['SH', 'SH'], T: ['T ', 'T '],
};
/**
 * Galician: lower-case phonemes, no gemination, sav, chaf `ch`; chet stays `CH`, and so does a resh with dagesh `R `
 * (golden m524d Hab 3:13 R.O)$, mark 514 `R 'O`; the one dagesh resh captured under Galician).
 */
const GALICIAN: ConsonantTable = {
  B: ['v ', 'b '], G: ['g ', 'g '], D: ['d ', 'd '], H: ['h ', 'h '], W: ['v ', 'v '], Z: ['zz', 'zz'],
  X: ['CH', 'CH'], '+': ['t ', 't '], Y: ['y ', 'y '], K: ['ch', 'k '], L: ['l ', 'l '], M: ['m ', 'm '],
  N: ['n ', 'n '], S: ['s ', 's '], P: ['f ', 'p '], C: ['t s ', 't s '], Q: ['k ', 'k '], R: ['r ', 'R '],
  $: ['sh', 'sh'], '&': ['s ', 's '], '#': ['sh', 'sh'], T: ['s ', 't '],
};

/** In the panel's order: m428-accent-1 … -6. */
export const ACCENT_DEFS: readonly AccentDef[] = [
  { name: 'Ashkenazi Traditional', glottal: 'written', consonants: ASHKENAZI,
    vowels: { qamats: 'O2', holam: 'O2' }, glide: { holam: 'Y ' } }, // chataf qamats stays O1: b23-3 Isa 54:2, mark 70
  { name: 'Ashkenazi Modern', glottal: 'written', consonants: ASHKENAZI, vowels: { qamats: 'O2' } },
  { name: 'Sephardi', glottal: 'sound', consonants: { ...SEPHARDI_TRAD, Z: ['ZZ ', 'ZZ'] } }, // the default consonants
  { name: 'Sephardi Traditional', glottal: 'sound', consonants: SEPHARDI_TRAD, ayin: 'NG' },
  { name: 'U.S. Sephardi', glottal: 'sound', consonants: US_SEPHARDI, vowels: { segol: 'US_EH' } },
  { name: 'Galician', glottal: 'written', consonants: GALICIAN, al: 'al', mappiq: 'hhHHAL',
    vowels: { patach: 'ah', qatan: 'O ', holam: 'O ', segol: 'eh', tsere: 'ah', hiriq: 'iy', u: 'iy', shewa: 'ax',
      chatafPatach: 'ah', chatafSegol: 'eh', chatafQamats: 'u ' }, // chataf qamats `u`: m524d Hab 3:7 )FH:FL"Y, mark 283
    lastVowels: { holam: 'oy' }, glide: { tsere: 'y ' }, qamats: { open: 'u ', closed: 'O ' } },
];
export const accentByName = (name: string): AccentDef | undefined => ACCENT_DEFS.find((a) => a.name === name);

/** The class of the vowel the nucleus `c` sings (`sound` is the syllable's default token). */
export function vowelClass(c: HebChar, sound: string): VowelClass | null {
  const written = c.vowel;
  switch (sound.trim()) {
    case 'AH': return written === 'F' ? 'qamats' : 'patach';
    case 'O': return written === 'F' ? 'qatan' : 'holam';
    case 'EH': return 'segol';
    case 'EY': return 'tsere';
    case 'IY': return 'hiriq';
    case 'U': return 'u';
    case 'AX': return 'shewa';
    case 'A1': return 'chatafPatach';
    case 'E1': return 'chatafSegol';
    case 'O1': return 'chatafQamats';
    default: return null;
  }
}

/**
 * Galician qamats gadol: `O` when the syllable is closed, `u` when open. Closed: the next letter of the sub-word has no
 * full vowel of its own (a shewa, silent or vocal, or a chataf patach or segol, or nothing), or is a yod (MF75YIM
 * `m O | y iy m`), or is a final he with mappiq (L:/MIYN/F80H. `n 'O … hhHHAL`). Open: the next letter is a quiescent
 * alef or a silent final he (B.FRF74) `r 'u JH`, Y:HWF71H `n 'u y`), or the onset of a shureq (T.FM75W.T `t u | m U T`),
 * or carries a chataf qamats (golden m524d Hab 3:7 )FH:FL"Y `JH u | h u`; HF/):ADFMFH, chataf patach, stays `O`), or the
 * letter carries Jerusalem's hiriq (golden b23-1 Mal 3:4 $FLF92_IM, marks 20–22 `sh u | l 'u | iy m`).
 * Fitted on Gen 1:1–6:8 + maftir (1,508 qamats gadol notes, all reproduced) and the Shavuot Day 2 haftarah (m524d);
 * since confirmed unchanged on a third reading, the Shabbat HaGadol haftarah (b23-1, Mal 3:4–24: 154 open + 51 closed
 * notes, all the capture's). R-GAL-QAMATS stays a fitted rule: its reach to other books is UNVERIFIED.
 */
export function qamatsClosed(chars: HebChar[], nuc: number): boolean {
  // the letter carries a second vowel (Jerusalem's hiriq, LF_IM): the next syllable is that vowel, so this one is open
  // (golden b23-1 Mal 3:4, mark 21 `l 'u`; without this line it is `'O` and b23-1 fails at mark 21)
  if (chars[nuc].carry) return false;
  const n = nextIn(chars, nuc);
  if (!n) return false;
  if (n.ch === ')' && !n.vowel) return false;
  if (n.ch === 'H' && n.subEnd && !n.vowel) return n.dagesh;
  if (n.ch === 'Y') return true;
  if (n.vowel === ':F') return false;
  if (!n.vowel && nextIn(chars, nuc + 1)?.kind === 'shureq') return false;
  return n.kind !== 'full' && n.kind !== 'shureq' && n.kind !== 'furtive';
}

/**
 * The vowel token and the glide for a note of syllable nucleus `nuc` under accent `a`; `coda` is the syllable's coda
 * phonemes. Every vowel takes the accent's rules, the divine name read as Elohim included (golden m524d Galician Hab 3:19
 * `eh | l oy | h 'iy | 'iy m`). Jerusalem's carried hiriq (`carry`) is a hiriq like any other (golden b23-1 Galician
 * Mal 3:4, mark 22 `iy m`; captured under Galician only: the other accents have no hiriq token of their own, so they
 * sing the default `IY`, UNVERIFIED). The glide stays before a coda
 * that is already a yod (golden m524c Gen 12:2 G.O73Y, mark 65 `'O2<326,233>Y Y <0,233>`).
 */
export function accentVowel(a: AccentDef, chars: HebChar[], nuc: number, sound: string, carry: boolean, last: boolean):
  { vowel: string; glide: string } {
  const k = carry ? 'hiriq' : vowelClass(chars[nuc], sound);
  if (!k) return { vowel: sound, glide: '' };
  let vowel = (last && a.lastVowels?.[k]) || a.vowels?.[k] || sound;
  if (k === 'qamats' && a.qamats) vowel = qamatsClosed(chars, nuc) ? a.qamats.closed : a.qamats.open;
  return { vowel, glide: (last && a.glide?.[k]) || '' };
}
