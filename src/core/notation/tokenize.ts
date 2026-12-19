// Kinnor/MC word string → Token[]. Pure; applies no display rulings (that is render.ts's job).
// Rulings: data-rulings/notation-rulings.json, docs/NOTATION-RULINGS.md (Task 3).
import { ACCENTS, CONSONANTS, VOWELS } from './symbols';

export type MarkKind = 'vowel' | 'dagesh' | 'rafe' | 'accent' | 'carry';
/**
 * A point on a letter, in source order.
 * - `vowel`: code is a VOWELS key (`:A` etc. are one mark).
 * - `dagesh` `.` / `rafe` `,`.
 * - `accent`: code is any ACCENTS key (2 digits), including the invisible companions 24/25/31/44
 *   and the puncta 52/53; the renderer and trope dispatch consult ACCENTS for what to draw.
 * - `carry` `_`: the marks after it belong to a vowel with no consonant of its own (Jerusalem's
 *   hiriq); they stay on this letter.
 * Shin vs sin is carried by the letter's `ch` (`$`, `&`, `#`), not by a mark.
 */
export type Mark = { kind: MarkKind; code: string };

/**
 * Token union. Non-letter tokens never end mark attachment; only `maqaf` starts a new sub-word.
 * - letter: MC consonant with its marks (prepositive accents are moved onto it, first).
 * - maqaf `-`; sep `/` (morpheme separator, invisible); linebreak `?` (display row break; may
 *   occur inside a maqaf compound); colbreak `!` (Torah-scroll column break, not drawn);
 *   segstart `@` (fixed Tikkun segment start, not drawn); delim `=` inside a word (invisible;
 *   ends a digit run only).
 * - kq: `*` ketiv / `**` qere start (whole word or sub-word after maqaf).
 * - bracket: `]` + one char, raw code (renderer applies BRACKETS rulings, e.g. ]5 enlarges the
 *   nearest preceding consonant; ]3 ]N ]L are unknown-hidden).
 * - para: whole word `P`/`S` (petucha/setuma). gap: whole word `=` (stichographic gap).
 *   invertedNun: whole word `N]8` (U+05C6).
 * - unknown: anything unrecognised, kept verbatim; never dropped.
 */
export type Token =
  | { t: 'letter'; ch: string; marks: Mark[] }
  | { t: 'maqaf' } | { t: 'sep' } | { t: 'linebreak' } | { t: 'colbreak' } | { t: 'segstart' }
  /** `lead`: the `=` is the word's first character (R-GAP-SYLLABLE, core/syllables/syllabify.ts); `nun`: the lead stands
   *  for an inverted nun sung as the word's first syllable (R-INVNUN-LEAD, core/melody/units.ts joinInvertedNun) */
  | { t: 'delim'; lead?: true; nun?: true }
  | { t: 'kq'; kind: 'ketiv' | 'qere' }
  | { t: 'bracket'; code: string }
  | { t: 'para'; kind: 'P' | 'S' } | { t: 'gap' } | { t: 'invertedNun' }
  | { t: 'unknown'; raw: string };

type LetterTok = Extract<Token, { t: 'letter' }>;

const SIMPLE: Record<string, Token> = {
  '-': { t: 'maqaf' }, '/': { t: 'sep' }, '?': { t: 'linebreak' }, '!': { t: 'colbreak' },
  '@': { t: 'segstart' }, '=': { t: 'delim' },
};
/** Layout chars that may decorate a whole-word special (`P?`, `=?`, `S?!`). */
const DECOR = /[?!@]/g;
const WORD_SPECIALS: Record<string, Token> = {
  P: { t: 'para', kind: 'P' }, S: { t: 'para', kind: 'S' }, '=': { t: 'gap' }, 'N]8': { t: 'invertedNun' },
};

function wholeWord(word: string): Token[] | null {
  const core = word.replace(DECOR, '');
  const special = WORD_SPECIALS[core];
  if (!special) return null;
  const out: Token[] = [];
  let placed = false;
  for (const c of word) {
    if (c === '?' || c === '!' || c === '@') out.push({ ...SIMPLE[c] });
    else if (!placed) { out.push({ ...special }); placed = true; }
  }
  return out;
}

const isDigit = (c: string | undefined) => c !== undefined && c >= '0' && c <= '9';

/**
 * A blessing's melody code (the tutorials' blessing lines, T18A.TXT `B.F]-R:]+KW.V01 … HAM.:BORFK:V:04`; tt-6jb):
 * `V`, then `:` or `l` or nothing, then digits. It names a TROPE of the blessing styles (TorahBlessing "V01", "V:04",
 * "Vl15" …) and is kept as an `accent` mark with that code (ACCENTS has none of them, so it draws nothing). Its
 * meaning in the melody: core/melody/tropeNames.ts isMelodyCode.
 */
const MELODY_CODE = /^V[:l]?\d+/;

export function tokenizeWord(word: string): Token[] {
  const special = wholeWord(word);
  if (special) return special;

  const out: Token[] = [];
  let cur: LetterTok | null = null; // last consonant of the current maqaf sub-word
  let pending: Mark[] = []; // prepositive marks waiting for the sub-word's first consonant
  const flushPending = () => {
    for (const m of pending) out.push({ t: 'unknown', raw: m.code });
    pending = [];
  };
  // Non-accent points need a consonant already present in the sub-word.
  const point = (m: Mark) => (cur ? cur.marks.push(m) : out.push({ t: 'unknown', raw: m.code }));

  for (let i = 0; i < word.length; ) {
    const c = word[i];
    if (c === ']') {
      const code = word[i + 1];
      out.push(code === undefined ? { t: 'unknown', raw: ']' } : { t: 'bracket', code });
      i += 2;
    } else if (isDigit(c)) {
      let j = i;
      while (isDigit(word[j])) j++;
      for (let k = i; k < j; k += 2) {
        const code = word.slice(k, Math.min(k + 2, j));
        if (!ACCENTS[code]) out.push({ t: 'unknown', raw: code });
        else (cur ? cur.marks : pending).push({ kind: 'accent', code });
      }
      i = j;
    } else if (c === 'V' && MELODY_CODE.test(word.slice(i))) {
      const code = MELODY_CODE.exec(word.slice(i))![0];
      (cur ? cur.marks : pending).push({ kind: 'accent', code });
      i += code.length;
    } else if (CONSONANTS[c]) {
      cur = { t: 'letter', ch: c, marks: pending };
      pending = [];
      out.push(cur);
      i++;
    } else if (c === ':' && (word[i + 1] === 'A' || word[i + 1] === 'F' || word[i + 1] === 'E')) {
      point({ kind: 'vowel', code: c + word[i + 1] });
      i += 2;
    } else if (VOWELS[c]) {
      point({ kind: 'vowel', code: c });
      i++;
    } else if (c === '.' || c === ',' || c === '_') {
      point({ kind: c === '.' ? 'dagesh' : c === ',' ? 'rafe' : 'carry', code: c });
      i++;
    } else if (c === '*') {
      const qere = word[i + 1] === '*';
      out.push({ t: 'kq', kind: qere ? 'qere' : 'ketiv' });
      i += qere ? 2 : 1;
    } else if (SIMPLE[c]) {
      if (c === '-') {
        flushPending();
        cur = null;
      }
      out.push(c === '=' && i === 0 ? { t: 'delim', lead: true } : { ...SIMPLE[c] });
      i++;
    } else {
      out.push({ t: 'unknown', raw: c });
      i++;
    }
  }
  flushPending();
  return out;
}

/** Tokenize a verse's text: split on spaces (empty words from trailing spaces are skipped). */
export function tokenizeVerse(text: string): Token[][] {
  return text.split(' ').filter(Boolean).map(tokenizeWord);
}

/**
 * R-MUGRASH-LETTER (reference b36): the token index of a letter that carries both a mugrash (11) and a revia (81) with no `=`
 * before it, or -1. The data writes a mugrash on the revia's own letter as `11=` (`11=B.A81YIT`, 120 words); written
 * without the `=` (Ps 35:14 K.A/):ABEL-11)"81M and Ps 58:9 11)"81$ET, the only two) the original reads the word as a
 * MUNACH: its status bar names Ps 35:14 w4 "MUNACH" (b36 5, ps35-14-w4-status.png) and it sings the Syrian MUNACH
 * DEFAULT `^d8 e4` there, with no rest (golden ps-book1 35:14 marks 15045–15048 `K AH | AL A1 | V EH L` at 147 Hz,
 * `JH 'EY<652,165> M`). The same as `6305` on one letter (R-KADMA-PESIK-LETTER: two codes on one letter, a MUNACH).
 * UNVERIFIED for 58:9 (asked: tt-handoff/requests).
 */
// Widened (reference b53 5d) to a mugrash and a MERCHA (71) on one letter: Ps 119:61 w4 11T.O71WRF]-T/:KF81, the data's only
// such letter, is "(PSA 119:61) Trope: MUNACH with REVIA GADOL" (5d-ps119_61w4-sel-status.png) and sings so (golden
// ps-psalm119 and ps-book5: `T O<652,165>` and the plain REVIA, rest e.); 119:109 w4 11W:/TO71WRF]-T/:KF81, the 11 on
// another letter, stays "MERCHA with REVIA MUGRASH" (5d-ps119_109w4-sel-status.png), as 40:9.
export const MUGRASH_PAIRED: ReadonlySet<string> = new Set(['81', '71']);
export function mugrashLetter(tokens: Token[]): number {
  return tokens.findIndex((t, i) => t.t === 'letter' && tokens[i - 1]?.t !== 'delim'
    && t.marks.some((m) => m.kind === 'accent' && m.code === '11') && t.marks.some((m) => m.kind === 'accent' && MUGRASH_PAIRED.has(m.code)));
}
/** The code that shares mugrashLetter's letter with the 11 (81 or 71), or null. */
export function mugrashPaired(tokens: Token[]): string | null {
  const t = tokens[mugrashLetter(tokens)];
  return t?.t === 'letter' ? t.marks.find((m) => m.kind === 'accent' && MUGRASH_PAIRED.has(m.code))!.code : null;
}
