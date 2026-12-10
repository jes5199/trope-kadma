// Per-letter records (the executable's HebChar, sibling docs/TROPE-TO-VOICE.md §10.1) and the
// VowelSound vocabulary. Pure. A letter is a syllable nucleus iff its resolved `sound` is non-empty
// (NOTATION-GRAMMAR "Dynamic capture", live-confirmed). syllabify.ts fills `sound` and `kind`.
import type { Token } from '../notation/tokenize';

/** VowelSound of each written vowel before any contextual decision (= the DECtalk vowel token). */
export const BASE_SOUND: Readonly<Record<string, string>> = {
  A: 'AH', F: 'AH', E: 'EH', '"': 'EY', I: 'IY', O: 'O', U: 'U',
  ':A': 'A1', ':E': 'E1', ':F': 'O1', ':': 'AX', // ':F' → O1: golden m5-1 haftarah mark 70 (Isa 54:2 )FH:FL/"81K: → `H O1`; docs/M5-HAFTARAH.md H4)
};

export type CharKind = '' | 'full' | 'shureq' | 'chatef' | 'shewa' | 'furtive';

export type HebChar = {
  /** index into the word's Token[] */ tok: number;
  ch: string;
  /** the written vowel mark ('' = none; `:` = bare shewa; `:A` `:E` `:F` chatef) */ vowel: string;
  /** a second vowel after `_` (Jerusalem's hiriq): its own nucleus after this letter's */ carry: string;
  dagesh: boolean;
  accents: string[];
  /** `]+` / `]-` right after the letter: the notation's syllabifier hint (NOTATION-RULINGS:
   * after `:` vocal/silent shewa, after `F` qamats qatan/gadol) */ hint: '' | '+' | '-';
  subword: number; morpheme: number;
  /** first letter of its maqaf sub-word / of its `/` morpheme; last letter of its sub-word */
  subStart: boolean; morphStart: boolean; subEnd: boolean;
  /** a letter of a read prefix lent to the qere after it (K1, units.ts joinKetivPrefixes): R-KETIV-STRESS */ lent?: true;
  /** resolved VowelSound ('' = no nucleus) */ sound: string;
  carrySound: string;
  kind: CharKind;
  /** R-NAME-SHUREQ-PREFIX (syllabify.ts nameOfHashem): this letter's vowel opens no syllable; it is sung in the coda of
   *  the syllable before, in the same mark (golden Ps 26:1 W./BA/YHWF71H `U B A1<0>`) */ fold?: true;
  /** R-NAME-PREPOS-FIRST (syllabify.ts nameOfHashem): a letter of the divine name after its yod that is not sung (no
   *  sound, no phoneme): the name is sung on its first syllable alone (golden b65-8 Eze 36:4 14Y:HWIH `E1`) */ mute?: true;
};

/**
 * Token[] → HebChar[] (letters only, in order). The whole word is one unit, prefixes included: the
 * HebChar capture's Deut 33:1 words (`LI/P:N"Y`, `HA/B.:RFKFH`) are dumped as one array each, with
 * the prefix at index 0. Ketiv (`*`) material is not read aloud: from a ketiv marker to the end of
 * the word nothing is emitted (the qere follows as its own `**` word).
 * Verified (tt-z46, R-SYL K1): m663-2 1Sa 20:24 *(AL-HA/L.E73XEM, a ketiv with an accent of its own, is not read; its qere is.
 */
export function hebChars(tokens: Token[]): HebChar[] {
  const out: HebChar[] = [];
  let subword = 0, morpheme = 0, newSub = true, newMorph = true;
  const qere = tokens.findIndex((t) => t.t === 'kq' && t.kind === 'qere');
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t.t === 'kq' && t.kind === 'ketiv') break;
    if (t.t === 'maqaf') {
      if (out.length && !newSub) { subword++; morpheme++; }
      newSub = newMorph = true;
      continue;
    }
    if (t.t === 'sep') {
      if (out.length && !newMorph) morpheme++;
      newMorph = true;
      continue;
    }
    if (t.t === 'bracket' && (t.code === '+' || t.code === '-')) {
      if (out.length) out[out.length - 1].hint = t.code;
      continue;
    }
    if (t.t !== 'letter') continue;
    // W9: `#` (the dotless shin of Yissachar, YI&.F#KFR) is not read: no phoneme and it does not close the syllable
    // (golden m461 Deut 33:18 W:/YI&.F#KF73R, mark 856 `SS AH`, not `SS O SH`; docs/M5-GATES.md W9)
    if (t.ch === '#') continue;
    let vowel = '', carry = '', dagesh = false, carried = false;
    const accents: string[] = [];
    for (const m of t.marks) {
      if (m.kind === 'carry') carried = true;
      else if (m.kind === 'vowel') {
        if (carried) carry ||= m.code;
        else vowel ||= m.code;
      } else if (m.kind === 'dagesh') dagesh = true;
      else if (m.kind === 'accent') accents.push(m.code);
    }
    out.push({ tok: i, ch: t.ch, vowel, carry, dagesh, accents, hint: '', subword, morpheme,
      subStart: newSub, morphStart: newMorph, subEnd: false, sound: '', carrySound: '', kind: '', ...(i < qere ? { lent: true as const } : {}) });
    newSub = newMorph = false;
  }
  for (let i = 0; i < out.length; i++) out[i].subEnd = i === out.length - 1 || out[i + 1].subword !== out[i].subword;
  return out;
}

/** Previous letter in the same maqaf sub-word. */
export const prevIn = (chars: HebChar[], i: number): HebChar | undefined =>
  i > 0 && chars[i - 1].subword === chars[i].subword ? chars[i - 1] : undefined;
/** Next letter in the same maqaf sub-word. */
export const nextIn = (chars: HebChar[], i: number): HebChar | undefined =>
  i + 1 < chars.length && chars[i + 1].subword === chars[i].subword ? chars[i + 1] : undefined;

/** Vav with dagesh and no vowel after a letter with no vowel (or at sub-word start): the vowel u. */
export function isShureq(chars: HebChar[], i: number): boolean {
  const c = chars[i], p = prevIn(chars, i);
  return c.ch === 'W' && c.dagesh && c.vowel === '' && (!p || p.vowel === '' || p.vowel === ':');
}
