// MC/Kinnor notation tables (data only). Written by hand from data-rulings/notation-rulings.json;
// tests/corpus/notation.test.ts checks that these tables and the rulings agree key-for-key.

/** MC consonants → Hebrew base letter (non-final form). `$`/`&` add the shin/sin dot; `#` has none. */
export const CONSONANTS: Readonly<Record<string, string>> = {
  ')': 'א', B: 'ב', G: 'ג', D: 'ד', H: 'ה', W: 'ו', Z: 'ז', X: 'ח', '+': 'ט', Y: 'י', K: 'כ', L: 'ל',
  M: 'מ', N: 'נ', S: 'ס', '(': 'ע', P: 'פ', C: 'צ', Q: 'ק', R: 'ר', $: 'ש', '&': 'ש', '#': 'ש', T: 'ת',
};

/** Vowel mark codes → Unicode. Chatef vowels are the two-char codes `:A :F :E` (one mark). */
export const VOWELS: Readonly<Record<string, string>> = {
  A: 'ַ', F: 'ָ', E: 'ֶ', '"': 'ֵ', I: 'ִ', O: 'ֹ', U: 'ֻ',
  ':': 'ְ', ':A': 'ֲ', ':F': 'ֳ', ':E': 'ֱ',
};

export type AccentRuling = 'accent' | 'mark' | 'invisible' | 'psalms-only';
/**
 * Every known 2-digit code. `unicode` is null for invisible codes. `82` is U+0598 in Psalms only
 * and invisible elsewhere (the renderer decides; see NOTATION-RULINGS.md).
 */
export const ACCENTS: Readonly<Record<string, { ruling: AccentRuling; unicode: string | null }>> = {
  '00': { ruling: 'accent', unicode: '׃' }, '01': { ruling: 'accent', unicode: '֒' },
  '02': { ruling: 'accent', unicode: '֮' }, '03': { ruling: 'accent', unicode: '֙' },
  '04': { ruling: 'accent', unicode: '֩' }, '05': { ruling: 'accent', unicode: '׀' },
  '10': { ruling: 'accent', unicode: '֚' }, '11': { ruling: 'accent', unicode: '֝' },
  '13': { ruling: 'accent', unicode: '֭' }, '14': { ruling: 'accent', unicode: '֠' },
  '24': { ruling: 'invisible', unicode: null }, '25': { ruling: 'invisible', unicode: null },
  '31': { ruling: 'invisible', unicode: null }, '33': { ruling: 'accent', unicode: '֨' },
  '35': { ruling: 'accent', unicode: 'ֽ' }, '44': { ruling: 'invisible', unicode: null },
  '52': { ruling: 'mark', unicode: 'ׄ' }, '53': { ruling: 'mark', unicode: 'ׅ' },
  '60': { ruling: 'accent', unicode: '֫' }, '61': { ruling: 'accent', unicode: '֜' },
  '62': { ruling: 'accent', unicode: '֞' }, '63': { ruling: 'accent', unicode: '֨' },
  '64': { ruling: 'accent', unicode: '֬' }, '65': { ruling: 'accent', unicode: '֓' },
  '70': { ruling: 'accent', unicode: '֤' }, '71': { ruling: 'accent', unicode: '֥' },
  '72': { ruling: 'accent', unicode: '֦' }, '73': { ruling: 'accent', unicode: '֖' },
  '74': { ruling: 'accent', unicode: '֣' }, '75': { ruling: 'accent', unicode: 'ֽ' },
  '80': { ruling: 'accent', unicode: '֔' }, '81': { ruling: 'accent', unicode: '֗' },
  '82': { ruling: 'psalms-only', unicode: '֘' }, '83': { ruling: 'accent', unicode: '֡' },
  '84': { ruling: 'accent', unicode: '֟' }, '85': { ruling: 'accent', unicode: '֕' },
  '91': { ruling: 'accent', unicode: '֛' }, '92': { ruling: 'accent', unicode: '֑' },
  '93': { ruling: 'accent', unicode: '֪' }, '94': { ruling: 'accent', unicode: '֧' },
  '95': { ruling: 'accent', unicode: 'ֽ' },
};

export type BracketRuling =
  | 'enlarged-letter' | 'small-letter' | 'suspended-letter' | 'inverted-nun' | 'invisible' | 'unknown-hidden' | 'comma';
/** `]x` codes: the single char after `]`. */
export const BRACKETS: Readonly<Record<string, BracketRuling>> = {
  '5': 'enlarged-letter', '6': 'small-letter', '7': 'suspended-letter', '8': 'inverted-nun',
  '1': 'invisible', '2': 'invisible', '4': 'invisible', '9': 'invisible', q: 'invisible', a: 'invisible',
  y: 'invisible', m: 'invisible', '+': 'invisible', '-': 'invisible',
  '3': 'unknown-hidden', N: 'unknown-hidden', L: 'unknown-hidden',
};

/**
 * `]x` codes of the tutorials' exercise lines only (not in readings.jsonl, so not in notation-rulings.json, which
 * tests/corpus/notation.test.ts keeps equal to the readings' corpus). The renderer looks here after BRACKETS.
 * - `],` (409 times, all in the 13 H18*.TXT HaftarahBlessing files, after a melody code: `Y:HOWFHVl03],`): a comma
 *   after the word (b5 hy8-2, reference msg 50921: "יְהוָה,"); the chant reads nothing for it (no rest: b5-hy8-H18P, gated).
 * - `].` (twice, H18SA.TXT and H18Sb.TXT line 4 `B:YFM"95YNW.V:61].?`, where H18P has `V:61?`): drawn as nothing in
 *   the text (b6 hy8-text-sb-top-vs-p-bottom.png, reference msg 50991), but the staff lyric gets "." ("nu.", translit.ts).
 * Both put their mark after the word's last lyric syllable (translit.ts withPunct; "a-do-nay," in the same shot).
 */
export const TUTORIAL_BRACKETS: Readonly<Record<string, BracketRuling>> = { ',': 'comma', '.': 'invisible' };

/** Single non-letter, non-digit chars the tokenizer understands (besides vowels and `]`). */
export const MARK_CHARS = { '.': 'dagesh', ',': 'rafe', _: 'carry' } as const;

/**
 * The doubled accents' stress copies (tt-woc; owner request, "both like the original"): codes 31, 24, 44 are the
 * stress-position companions of segol 01, telisha ketana 04 and telisha gedola 14. WLC shows only the positional copy,
 * so their ruling stays 'invisible' (ACCENTS, the WLC check). The display draws them by default, as the original does
 * (Gen 1:7 את־הרקיע: a grey segol over the last letter, a black one over the stressed ק; docs/OBSERVED.md batch 11);
 * "Show doubled accents once" (RenderOptions.doubledOnce) keeps the WLC rendering. The positional code each one doubles
 * is drawn grey beside it (core/tropes/colors.ts markColor). Telisha's doubles seen too (b7 4-woc-*, reference msg 51002:
 * Gen 2:7 vayyitzer 24+04, the grey copy at the left end; Gen 1:30 ha'aretz 14+44, the grey copy at the right start).
 */
export const DOUBLED_STRESS: Readonly<Record<string, { unicode: string; positional: string }>> = {
  '31': { unicode: '\u0592', positional: '01' },
  '24': { unicode: '\u05A9', positional: '04' },
  '44': { unicode: '\u05A0', positional: '14' },
};
