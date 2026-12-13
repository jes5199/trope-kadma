// Word → syllables. Pure. Model: the executable's HebChar pipeline (GetPhonemes resolves each
// letter's VowelSound, then Syllabicate opens a syllable at every nucleus; sibling
// docs/NOTATION-GRAMMAR.md "Dynamic capture", docs/TROPE-TO-VOICE.md §10.1). The rules below were
// derived from, and are gated by, the golden DECtalk string (Gen 1:1–6:8, 4,513 syllables);
// each rule's id and evidence count: docs/M2-RESEARCH.md R-SYL.
import type { Token } from '../notation/tokenize';
import { BASE_SOUND, hebChars, isShureq, nextIn, prevIn, type HebChar } from './vowelSound';
import { stressedLetters, isSecondary, COMPANION, METEG, POSTPOSITIVE, PREPOSITIVE, type Trace } from './stress';

/** `empty`: a syllable with no phonemes (R-GAP-SYLLABLE: a word-initial `=`) */
export type SyllableKind = 'full' | 'shewa' | 'chatef' | 'furtive' | 'empty';
export type Syllable = {
  /** token index range [first, last] inclusive */ letters: [number, number];
  vowel: string; kind: SyllableKind; stressed: boolean;
  /** the accent code that stresses it */ accent?: string;
  morpheme: number; subword: number;
};
/**
 * `prayer`: the word comes from a prayer text (M9, docs/PRAYERS.md §Syllables). Prayer texts are pointed but most words
 * carry no te'amim; for such a word (no stress from the accent rules) the stress is the 35/95 letter's syllable, else
 * the last full vowel, and an unhinted qamats is gadol (the texts write qatan with the hint `]+`). UNVERIFIED: inferred
 * from the prayer files' own syllable counts (Lyr_Idx), not from a speak string.
 */
/** `psalm`: the word is from Psalms (the Tehillim reading rules: W6c, Q4). */
export type SylCtx = { lastWordOfVerse: boolean; prayer?: boolean; psalm?: boolean; /** a word of Eichah (W6e) */ eichah?: boolean };
/** A book's own syllable rules (W6c / Q4 for Psalms, W6e for Eichah). The ONE place a book picks them: the melody engine
 *  (units.ts) and every staff lyric (translit.ts, hebrewLyrics.ts, translitTropes.ts) take it from here, so the staff
 *  syllabifies as the engine sings (tt-g6v: W6e reached only the engine and Eichah's staff threw). */
// A prayer's rows (prayers/chant.ts PRAYER_BOOK 'PRAYER') take the prayer rules (M9) here too: the staff's lyrics
// syllabified as reading text gave Kaddish's B.:(FL:MF) "B'-ol-ma" + an empty 4th syllable where the engine (and
// 2.1's staff, reference b33 4a) have "B'-a-l'-ma".
export type BookSylCtx = { psalm?: true; eichah?: true; prayer?: true };
export const bookSylCtx = (book: string): BookSylCtx =>
  ({ ...(book === 'psa' ? { psalm: true as const } : {}), ...(book === 'lam' ? { eichah: true as const } : {}), ...(book === 'PRAYER' ? { prayer: true as const } : {}) });
/** `trace` receives the id of every rule that decides something (research/evidence counts). */
export type SylOpts = { trace?: Trace };

const GUTTURAL = new Set([')', 'H', 'X', '(']);
const BGDKPT = new Set(['B', 'G', 'D', 'K', 'P', 'T']);
/** R-QAMATS-BATIM (Q3t, reference b81 3): the switch the red test turns off. */
export const QAMATS_BATIM = { on: true };
/** R-QAMATS-NUN-MAQAF (Q1n, Ps 16:5 M:NFT-): the switch the red test turns off. */
export const QAMATS_NUN_MAQAF = { on: true };

/** `gap`: the token index of a word-initial `=` that is a syllable of its own (R-GAP-SYLLABLE) */
export type Analysis = { chars: HebChar[]; stress: Map<number, string>; gap?: number };

/**
 * R-GAP-SYLLABLE (reference b53 5c; was R-PSALM-EMPTY-SYL's glued half): a `=` written as a word's first character is read as
 * a letter with no sound and no vowel at the word's start, so, as a word-initial shewa (W1), it is a syllable of its
 * own: a note with no phonemes, an unstressed upbeat of the word, `[<0,hz><ms,hz><0,hz> ]`. Before a shureq vav it is
 * that vowel's onset instead (as any vowelless letter before a shureq, syllablesOf), and no syllable. The data has four
 * such words, all in Psalms: 68:36 =B.FR71W.K: (golden b36-3 / ps-book2 / b51-3 mark 1180 `[<0,147><326,147><0,147> ]`),
 * 127:1 =)IM-Y:HWF70H05 and =$F70W:]-)05 (ps-book5 10407, 10424), and the negative 78:31 =W./BAXW.R"73Y (ps-book3,
 * no such note). Reference b53 5c: Play to end of Verse from 127:1 w4 and 68:36 w11 starts WITH the note (b53-5c marks 14,
 * 1180), and the staff box of the word holds its bare "-" lyric: it is the word's own. A `=` after an accent run
 * (`11=`, the mugrash's) is no word start. Not this rule: the bare `=` of 146:1 and 72:1 (pinned, R-PSALM-EMPTY-SYL).
 */
const gapSyllable = (tokens: Token[], chars: HebChar[]): number | undefined => {
  const t = tokens[0];
  return t?.t === 'delim' && t.lead && chars.length > 0 && chars[0].kind !== 'shureq' ? 0 : undefined;
};

export function analyzeWord(tokens: Token[], ctx: SylCtx = { lastWordOfVerse: false }, opts: SylOpts = {}): Analysis {
  const { trace } = opts;
  const chars = hebChars(tokens);
  // 1. Sounds that need no context: full vowels, shureq, chatef.
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i];
    if (isShureq(chars, i)) { c.sound = 'U'; c.kind = 'shureq'; }
    else if (c.vowel.length === 2) { // chatef :A :E :F
      // V3b chatef qamats reads O1 under any letter (golden m5-2 Esther MFR:D.:FKAY: `DD O1`, full-length; 40+ marks)
      // V3c (R-CHATEF-SEGOL, reference b48): so does a chatef segol, E1 (golden ps-book5 144:15 $:E/Y:HWF71H `SH E1<326>`, ours
      // `SH AX<82>`). The general form of V3b: only the chatef patach under a non-guttural reads AX (55:19 MI/Q.:ARFB-L/I92Y
      // `KK AX<82>`). The data's only other non-guttural :E are 2Sa 6:5 C:E and the divine name Y:EHWIH (Gen 15:2, 15:8).
      if (GUTTURAL.has(c.ch) || c.vowel === ':F' || c.vowel === ':E') { c.sound = BASE_SOUND[c.vowel]; c.kind = 'chatef'; }
      else { c.sound = 'AX'; c.kind = 'shewa'; trace?.('V3 chatef under a non-guttural reads AX'); }
    } else if (c.vowel && c.vowel !== ':') { c.sound = BASE_SOUND[c.vowel]; c.kind = 'full'; }
    if (c.carry) c.carrySound = BASE_SOUND[c.carry] ?? ''; // Jerusalem's hiriq (R-SYL C1, tt-z46: m408 Mal 3:4, m5-6 Lam 1:7)
  }
  nameOfHashem(chars, trace, !!ctx.prayer);
  // 2. Stress (full vowels only).
  let stress = stressedLetters(chars, ctx, trace);
  if (ctx.prayer && stress.size === 0) stress = prayerStress(chars, trace);
  const plain = !!ctx.prayer;
  // 3. Bare shewa: vocal (AX) or silent ('').
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i];
    if (c.vowel !== ':' || c.kind) continue;
    const [vocal, rule] = shewa(chars, i, stress, plain, !!ctx.psalm, !!ctx.eichah);
    trace?.(rule);
    if (vocal) { c.sound = 'AX'; c.kind = 'shewa'; }
  }
  // 4. Qamats qatan.
  for (let i = 0; i < chars.length; i++) {
    if (chars[i].vowel !== 'F' || chars[i].kind !== 'full') continue;
    // PR3: …except in a closed syllable that ends a sub-word before a maqaf (Kaddish D:KFL-B."YT, read `CZO L` in Tefillah
    // Trainer 2.1's own speak string, speak/tef21 default/kaddish-yatom mark 4137)
    const n = chars[i + 1];
    if (plain && n && n.subword === chars[i].subword && n.subEnd && !n.vowel && n.subword < chars[chars.length - 1].subword) {
      chars[i].sound = 'O'; trace?.('PR3 prayer word: qamats closing a sub-word before a maqaf is qatan'); continue;
    }
    if (plain && chars[i].hint !== '+') { trace?.('PR2 prayer word: an unhinted qamats is gadol'); continue; }
    const [qatan, rule] = qamats(chars, i, stress, !!ctx.psalm);
    if (rule) trace?.(rule);
    if (qatan) chars[i].sound = 'O';
  }
  // 5. Furtive patach: a final guttural's patach after another vowel is its own syllable (W:/R74W.XA).
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i];
    if (!c.subEnd || c.vowel !== 'A' || !(c.ch === 'X' || c.ch === '(' || (c.ch === 'H' && c.dagesh))) continue;
    const before = soundBefore(chars, i);
    if (before && before !== 'AH') { c.kind = 'furtive'; trace?.('V4 furtive patach'); }
  }
  const gap = gapSyllable(tokens, chars);
  return gap === undefined ? { chars, stress } : { chars, stress, gap };
}

/** PR1: an unaccented prayer word's stress: the (last) 35/95 letter's vowel, else the last full vowel (a final
 *  guttural's patach after another vowel is furtive, not the stress). */
function prayerStress(chars: HebChar[], trace?: Trace): Map<number, string> {
  const out = new Map<number, string>();
  const full = (i: number) => chars[i].kind === 'full' || chars[i].kind === 'shureq';
  for (let i = chars.length - 1; i >= 0; i--) {
    const a = chars[i].accents.find((x) => x === '35' || x === '95');
    if (!a) continue;
    for (let j = i; j >= 0; j--) if (full(j)) { out.set(j, a); trace?.('PR1 prayer word: 35/95 marks the stress'); return out; }
  }
  for (let i = chars.length - 1; i >= 0; i--) {
    if (!full(i)) continue;
    const c = chars[i];
    if (c.subEnd && c.vowel === 'A' && (c.ch === 'X' || c.ch === '(' || (c.ch === 'H' && c.dagesh)) && soundBefore(chars, i)) continue;
    out.set(i, '');
    trace?.('PR1 prayer word: last full vowel stressed');
    return out;
  }
  return out;
}

function soundBefore(chars: HebChar[], i: number): string {
  for (let j = i - 1; j >= 0 && chars[j].subword === chars[i].subword; j--) if (chars[j].sound) return chars[j].sound;
  return '';
}

/**
 * The divine name is read as its qere (IsNameOfHashem, TROPE-TO-VOICE §10): YHWH pointed with
 * qamats → Adonai (A1 O AH), with hiriq → Elohim (E1 O IY). With a vowelled prefix and an unpointed
 * yod (LA/YHWFH) the prefix vowel is read A1/E1 and the yod is silent (golden Gen 4:3
 * LA75/YHWF75H00 → L A1 | D O | N 'AH Y). Every corpus spelling is in NAME_SPELLINGS (R-SYL N1).
 */
export const NAME_SPELLINGS: Readonly<Record<string, number>> = {
  // stem/prefix spelling (accents and layout stripped) → corpus count (readings.jsonl, maqaf parts)
  'Y:HWFH': 3144, 'LA/YHWFH': 391, 'Y:HWIH': 116, 'WA/YHWFH': 44, 'B.A/YHWFH': 40, 'Y:HOWFH': 24,
  'Y:HOWIH': 14, 'M"/Y:HWFH': 12, 'BA/YHWFH': 7, 'K.A/YHWFH': 4, 'LA/YHOWFH': 4, 'HAL:Y:HWFH': 1,
  'WA/YHOWFH': 1, 'HA/YHWFH': 1, 'W./BA/YHWFH': 1, 'W:/L"/YHWIH': 1, '$:E/Y:HWFH': 1, 'Y:EHWIH': 2,
};
/** R-NAME-PREFIX-MAQAF on/off (a test turns it off for its red). */
export const NAME_PREFIX_MAQAF = { on: true };
function nameOfHashem(chars: HebChar[], trace?: Trace, prayer = false): void {
  for (let j = 0; j + 3 < chars.length; j++) {
    const [y, h, w, h2] = chars.slice(j, j + 4);
    if (y.ch !== 'Y' || h.ch !== 'H' || w.ch !== 'W' || h2.ch !== 'H') continue;
    // the yod: a shewa, nothing (after a prefix), or chataf segol before the Elohim pointing (Gen 15:2 Y:EHWIH,
    // golden m524c mark 3441 `E1`), or (prayer texts only, like PR3) chataf patach, the prayer books' Adonai pointing
    // (2009 Ashrei $E/Y:AHWF71H, read `SH EH | AL A1 | D O | N AH Y` in Tefillah Trainer 2.1's own speak string)
    if (y.subword !== h2.subword || !h2.subEnd || h2.vowel !== '' || (y.vowel !== ':' && y.vowel !== '' && y.vowel !== ':E' && !(prayer && y.vowel === ':A'))) continue;
    if ((h.vowel !== '' && h.vowel !== 'O') || (w.vowel !== 'F' && w.vowel !== 'I')) continue;
    const first = w.vowel === 'I' ? 'E1' : 'A1'; // R-SYL N1, tt-z46: Elohim m408 Hab 3:19 Y:HWI70H; WA/ m5-5 Gen 21:1
    const p = prevIn(chars, j);
    // R-NAME-ELOHIM-PREFIX (reference b36 3, dn1; tt-6rq1): before a name read Elohim the vowelled prefix keeps its own vowel
    // and the (silent) yod carries the name's E1 as a syllable of its own: golden b36-3 Ps 68:21 W:/L"/YHWI71H
    // `V AX | L EY<245> | E1<245> | L O | H 'IY M` (marks 688-692), the same in all six other accents (dn1 items 4, 8, 12,
    // 16, 20, 24; Galician `l ah y | eh`). Before Adonai the prefix vowel is the name's A1 (LA/YHWFH `L A1`, 485 words).
    // The data's only Elohim-read name after a vowelled prefix (NAME_SPELLINGS).
    // R-NAME-PREFIX-MAQAF (reference b106 3): …but not when the prefixed name follows a maqaf (its prefix is not in the word's
    // first sub-word): the prefix keeps its own vowel and the yod carries the A1, with its AL onset after that vowel.
    // Golden b106-3 2Ki 5:17 K.I73Y )IM-LA/YHWF75H `IY M | L AH | AL A1 | D O | N 'AH` (marks 1447-1451; ours was
    // `L A1 | D O`, one mark short). The data's only prefixed name after a maqaf (docs/EXCEPTIONS.md E39).
    const afterMaqaf = !!p && p.subword > chars[0].subword && NAME_PREFIX_MAQAF.on;
    if (y.vowel === '' && p?.kind && w.vowel !== 'I' && !afterMaqaf) {
      p.sound = first; p.kind = 'chatef'; // the yod stays silent
      // R-NAME-SHUREQ-PREFIX (reference b65b 2, ps-book1): a shureq conjunction right before that prefix (W./BA/YHWFH) holds the
      // prefix and its A1 in its own syllable, one mark: golden b65b-2 and ps-book1 Ps 26:1 `[U <326,147>B A1<0,147> ]`,
      // then `D O` (the goldens' only mark with two vowels). Not a shureq ending the word before (m506-book4 Ps 98:4
      // HFRI79Y(W. LA/YHWFH `U | L A1`). The data's only shureq + prefix on the name (Ps 68:21 W:/L"/ is a vav with shewa).
      const q = chars[j - 2];
      if (q && chars[j - 1] === p && q.kind === 'shureq' && q.ch === 'W' && q.subStart && q.subword === p.subword) p.fold = true;
    } else { y.sound = first; y.kind = 'chatef'; }
    h.sound = 'O'; h.kind = 'full';
    w.sound = w.vowel === 'I' ? 'IY' : 'AH'; w.kind = 'full';
    trace?.(y.vowel === '' ? 'N1 divine name after a vowelled prefix' : 'N1 divine name');
    if (namePreposFirst(chars, j)) {
      h.sound = w.sound = ''; h.kind = w.kind = '';
      h.mute = w.mute = h2.mute = true;
      trace?.('N5 (R-NAME-PREPOS-FIRST) a prepositive with no companion on the yod: the name is its first syllable alone');
    }
  }
}

/**
 * N5 (R-NAME-PREPOS-FIRST, reference b65 8; tt-58ly): a prepositive accent that stresses its own letter (telisha gedola 14,
 * yetiv 10: S2 "no companion → its own (first) letter"), written on the name's yod with no companion in its sub-word,
 * puts the name on the yod's syllable alone (A1/E1, where the accent is written): the later letters are muted (no sound,
 * no phoneme), so the whole melody is sung on that one syllable, unmarked (a chatef: no golden marks one `'`; the stress
 * S2 would put on it finds no full vowel, stress.ts nucleusOf). Golden b65-8 Eze 36:4 14Y:HWIH (Common Melody)
 * `E1<326,165>-` five times then `E1<652,165> ]` (marks 243-248, the TELISHA_GEDOLA's six notes) and no LO-HIM (ours sang
 * `E1` as an upbeat, the melisma on `L 'O`, then `H IY M`). The data's only such name. Not the dechi (13): it does not
 * stress its own letter when the word offers another place (S2c, S2d, R-DECHI-METEG-OWN), and golden ps-book5 Ps 118:16
 * 13Y:HWFH sings the whole name `AL A1 | D O | N 'AH Y`, stressed on its last syllable (stress.ts R-DECHI-SHEWA-OWN). With a companion (Deu 1:8
 * 14Y:HWF44H) or on a later letter (a postpositive on the last he) the name is sung whole as before.
 */
function namePreposFirst(chars: HebChar[], j: number): boolean {
  const y = chars[j];
  if (!y.sound || !y.accents.some((a) => PREPOSITIVE.has(a) && a !== '13')) return false;
  return !chars.some((c) => c.subword === y.subword && c.accents.some((a) => COMPANION.has(a)));
}

/**
 * The divine name's reading at yod index j (on analysed chars), or null: the one match of generate.ts divineName,
 * staff/translit.ts divineName and scripts/lib/divine-names.ts yhwhAt. A name sung on its first syllable alone
 * (R-NAME-PREPOS-FIRST) has its later letters muted; it reads by its written hiriq/qamats.
 */
export function nameReadingAt(chars: HebChar[], j: number): 'Adonai' | 'Elohim' | null {
  const [y, h, w, h2] = chars.slice(j, j + 4);
  if (!h2 || y.ch !== 'Y' || h.ch !== 'H' || w.ch !== 'W' || h2.ch !== 'H') return null;
  if (h.mute) return w.vowel === 'I' ? 'Elohim' : 'Adonai';
  if (h.sound !== 'O' || (w.sound !== 'AH' && w.sound !== 'IY')) return null;
  return w.sound === 'IY' ? 'Elohim' : 'Adonai';
}

/** [vocal, rule id] for the bare shewa at i. Rule ids are the R-SYL rows. */
/**
 * W6c (R-SHEWA-PSALM-CONJ): in Psalms W6 does not apply after a vowel stressed by a conjunctive illuy (64), munach (74)
 * or mercha (71); W7 decides (golden m506-book4 97:7 K.FL-(O64B:D"Y `'O | V AX<61> | D EY`, 98:7 W:/YO74$:B"Y
 * `Y 'O | SH AX | V EY`; m506-ps148 148:3 K.O71WK:B"Y). Psalms only: the same in Eichah moves the jd2 gate (Lam 5).
 * Widened to the mehuppakh (70) and galgal (93): golden ps-book3 77:18 ZO70R:MW. `ZZ 'O | R AX<61> | M U`, 84:4.
 * Its counter-case ps-book1 40:13 YFKO74L:T.IY (golden silent, `K 'O L`) is W6g's: a dagesh letter after the shewa.
 */
const W6_OFF_PSALM: ReadonlySet<string> = new Set(['64', '74', '71', '70', '93']);
/**
 * W6e (R-SHEWA-EICHAH-MUNACH): in Eichah W6 does not apply after a vowel stressed by a munach (74); W7 decides. Golden
 * m5-6-eichah-ch1 Lam 1:12 K.FL-(O74B:R"Y `'O | V AX<61> | R EY` (ours was `'O V | R EY`, one mark short; this was one
 * of the two R-PREFIX-LAM marks). The data hints the same word vocal at 2:15 K.FL-(O74B:]+R"Y. 2:20 (OWLA74L:T.F (patach)
 * stays silent by W7 (golden b12-2a, Ch. 2 alone: equal); 4:3 XF74L:CW. (qamats) is vocal by W6f below. Only the munach:
 * the whole W6c set (64 71 70 93) changes nothing captured either, and is left out (UNVERIFIED).
 */
const W6_OFF_EICHAH: ReadonlySet<string> = new Set(['74']);

/** A holam on chars[j] written full: a vav after it with no vowel of its own (the mater). */
const holamMale = (chars: HebChar[], j: number): boolean => {
  const w = chars[j + 1];
  return !!w && w.ch === 'W' && w.subword === chars[j].subword && !w.vowel && !w.dagesh;
};

export function shewa(chars: HebChar[], i: number, stress: Map<number, string>, plain = false, psalm = false, eichah = false): [boolean, string] {
  const c = chars[i], p = prevIn(chars, i), n = nextIn(chars, i);
  if (c.hint) return [c.hint === '+', `H1 hint ]${c.hint}`];
  if (!p) return [true, 'W1 sub-word initial → vocal'];
  let later = false; // a vowel still follows in the sub-word
  for (let j = i + 1; j < chars.length && chars[j].subword === c.subword; j++) if (chars[j].kind) later = true;
  if (!later) return [false, 'W2 no vowel follows (final) → silent'];
  if (p.vowel === ':') return [p.sound === '', p.sound === '' ? 'W3 second of two → vocal' : 'W3 after a vocal shewa → silent'];
  if (n?.vowel === ':') return [false, 'W4 first of two → silent'];
  // The vowel before, skipping quiescent letters (M:LA)K:T./OW, T.O75)K:AL/E80N.FH).
  let pi = i - 1;
  while (pi >= 0 && chars[pi].subword === c.subword && !chars[pi].kind) pi--;
  if (pi < 0 || chars[pi].subword !== c.subword) return [true, 'W1 no vowel before → vocal'];
  if (c.dagesh && pi === i - 1) return [true, 'W5 dagesh forte (after a vowel) → vocal'];
  // W5a (R-SHEWA-DAGESH-ALEF, reference b99 3): W5 also with a quiescent alef between the vowel and the dagesh letter (no
  // lene can follow a vowel sound, so the dagesh is forte). Golden b99-3 (Sh'mot haftarah, Common Melody) Isa 27:8
  // B.:/SA)S.:)F73H `B AX | S AH JH | SS AX<82> | JH 'AH` (marks 66-69); ours closed `S AH JH SS`, one mark short.
  if (SHEWA_DAGESH_ALEF.on && c.dagesh && pi < i - 1 && chars.slice(pi + 1, i).every((x) => x.ch === ')' && !x.kind))
    return [true, 'W5a dagesh forte after a vowel and a quiescent alef → vocal (R-SHEWA-DAGESH-ALEF)'];
  // W8: under the first of two identical letters the shewa is vocal, also after the stressed vowel (golden m5-3
  // Psalm 150: HA71L:LW. `H 'AH | L AX | L U` mark 1, HA75L:LW.-)"71L `L AX<82>` mark 7; docs/M5-GATES.md P1)
  if (n && n.ch === c.ch && n.subword === c.subword) return [true, 'W8 before the same letter → vocal'];
  // W9 (R-SHEWA-ARTICLE): an undoubled mem after the article's patach (HA/M:, the sub-word's first letter H) is vocal
  // when the next syllable is closed by a doubled letter with tsere (the piel participle HA/M:CAC."C): golden
  // b5-hy8-H18P marks 55-56 HAM:DAB."R `H AH | M AX | D AH`, m506-book4 94:10 HA75/M:LAM."73D and 104:10 HA75/M:$AL."74XA
  // (`H AH | M AX`). Silent where nothing is doubled (Est 1:10 HA/M:$F74R:TI80YM, 103:4 HA75/M:(AT:R/"81KIY), where the
  // doubled letter has a shewa (ps-book1 18:33 HA/M:)AZ.:R/"74NIY) or a segol (b3-vayishlach Gen 35:17
  // HA/M:YAL.E33DET `H AH M`, mark 5447). Not Y: (88:12 HA/Y:SUP.A74R, 94:20). UNVERIFIED: tsere as the condition (the
  // segol case could as well be told apart by its Y); other vowels (tutor HAM:$UB.FX); other letters after the article.
  // The article may follow the conjunction W: with no `/` between them, as the tutor files write it (golden b13-5
  // Es18B W:HAM:$AL."M `V AX | H AH | M AX | SH AH | L EY M`); the readings write W:/HA/M: (H at a sub-word start).
  const pp = p.subStart ? undefined : prevIn(chars, i - 1);
  const article = p.subStart || (pp?.ch === 'W' && pp.vowel === ':' && pp.subStart && prevIn(chars, i) === chars[i - 1]);
  // W9p (R-SHEWA-ARTICLE widened, ps-book2 59:1): the prepositions that hold the article (LA/ BA/ KA/: a patach before an
  // undoubled letter) count as the article. Golden ps-book2 59:1 LA/M:NAC."74XA `L AH | M AX<82> | N AH` (marks
  // 7839-7841; ours was `L AH M`, one mark short and every later mark of the book numbered off). The other 54
  // LA/M:NAC."XA of Psalms (and Hab 3:19) all write `M:]-` (silent), a hint the data needs only if the unhinted word reads
  // vocal. Silent where nothing is doubled: Jer 9:16 LA/M:QOWN:NO73WT (b25-3c/3d), Mal 3:5 W./BA/M:NF74):API80YM (m408),
  // Ps 69:21 W:11/LA/M:NAX:AMI81YM. Reach: 59:1 alone (docs/EXCEPTIONS.md E13).
  const prep = p.ch === 'H' ? 'article' : (p.ch === 'L' || p.ch === 'B' || p.ch === 'K') && c.morphStart ? 'preposition' : '';
  if (c.ch === 'M' && !c.dagesh && prep && p.vowel === 'A' && article && n && n.vowel && !n.vowel.startsWith(':')) {
    const d = nextIn(chars, i + 1);
    if (d && d.dagesh && d.vowel === '"') return [true, prep === 'article' ? 'W9 article + mem before a doubled tsere syllable → vocal'
      : 'W9p preposition with the article + mem before a doubled tsere syllable → vocal (R-SHEWA-ARTICLE)'];
  }
  // W6m (R-SHEWA-MUGRASH, ps-book1 39:5): a shewa on the letter right after the one whose vowel carries the mugrash (11,
  // Psalms) closes that syllable: silent, whatever the vowel. Golden ps-book1 39:5 )"11D:(]+F81H `JH EY D | 'O` (marks
  // 17662-17663; ours was `JH EY | D AX`, W7's tsere). The data writes `]+` on every other such shewa that is vocal: 5
  // after a tsere (55:12 M"11/R:]+, 81:13 Y"11L:]+K81W., 89:52, 119:99, 132:12), 7 after a holam haser (7:2, 18:1, 18:4,
  // 35:4, 105:5, 110:1, 119:53), 17 after a qamats; 78:19 11$UL:XF81N `SH U L` is silent. Not with a letter between (a
  // holam male: 8:2 and 45:4 HO11WD:/KF81, 31:16, 35:25, 78:53, all captured, vocal), not with the mugrash on another
  // letter (119:125 W:11/)"D:(F81H, captured, vocal), not a meteg (Gen 42:34 W:/)"75D:(F81H, vocal). Reach: 39:5 alone
  // (docs/EXCEPTIONS.md E12).
  if (p === chars[i - 1] && p.accents.includes('11')) return [false, `W6m after the mugrash's own letter (${lengthKey(chars, i - 1)}${p.hint === '+' ? ' qatan' : ''}) → silent (R-SHEWA-MUGRASH)`];
  // W6b: not when that stress was put there by a pre/postpositive accent's companion (the word's own stress is
  // elsewhere): golden m5-2 Esther 6:13 WA/Y.O24)M:RW.04 → `YO | M AX | RU` (mark 7576)
  const sp = stress.get(pi);
  // W6s (R-SHEWA-SUFFIX, reference b36, Psalms): after a stressed shureq, a shewa whose next letter opens a new `/` morpheme
  // (the data writes the suffix's shewa after the slash, W.N/:KF) is vocal. Golden b36-2 Ps 63:4 Y:$AB.:X75W.N/:KF
  // `CH 'U<652> | N AX<82> | CZ AH` (marks 122–124) and m506-book4 91:12 YI&.F)92W.N/:KF `'U | N AX<82> | CZ AH`. Only
  // the shureq: after a stressed qamats the suffix's shewa stays silent (W6: m506-book4 103:3 T.AX:ALW.)F75Y/:KIY, 103:5
  // N:(W.RF75Y/:KIY, 105:19; ps-psalm119 119:50 XIY.F75T/:NIY, all red with any long vowel).
  if (sp !== undefined && psalm && chars[pi].kind === 'shureq' && n?.morphStart && n.subword === c.subword) return [true, 'W6s after a stressed shureq, before a suffix morpheme → vocal'];
  // W6q (R-QAMATS-SHEWA-CONJ, reference b65b 1): outside Psalms (W6d decides there), a qamats stressed by a conjunctive
  // (munach 74, mercha 71, galgal 93: W6d's set) is gadol, and the bare shewa after it is vocal before a plain letter with
  // a full vowel (R-QAMATS-SHEWA's next-letter conditions, qamatsShewaNext). See the note at qamatsShewaNext.
  if (!psalm && sp !== undefined && QAMATS_CONJ.has(sp) && pi === i - 1 && chars[pi].vowel === 'F' && chars[pi].kind === 'full'
    && !chars[pi].hint && qamatsShewaNext(chars, i)) return [true, 'W6q qamats stressed by a munach, mercha or galgal, before a plain letter → vocal (R-QAMATS-SHEWA-CONJ)'];
  // W6u (R-SHUREQ-SHEWA-CONJ, reference b77 4): the same for a stem shureq stressed by a conjunctive outside Psalms (a long
  // vowel, as W6q's gadol qamats): golden b77-4 Jer 1:19 W:/LO)-Y74W.K:LW. `L O JH | Y 'U | CZ AX<61> | L U` (marks
  // 1085-1088; ours `Y 'U CZ | L U`, one mark short, every later mark numbered off; the upbeat W:/ then compresses one
  // more step, `V AX<82>`, as golden). Not the conjunction W./ (short). Psalms' W6c already reads it vocal. docs/EXCEPTIONS.md E22.
  if (!psalm && sp !== undefined && QAMATS_CONJ.has(sp) && pi === i - 1 && chars[pi].kind === 'shureq'
    && !(chars[pi].morphStart && chars[pi].subStart) && qamatsShewaNext(chars, i))
    return [true, 'W6u shureq stressed by a munach, mercha or galgal, before a plain letter → vocal (R-SHUREQ-SHEWA-CONJ)'];
  // W6l (R-LONG-SHEWA-CONJ, reference b96 4): the rest of W6q/W6u's family. Outside Psalms, after a hiriq-yod, holam or tsere
  // (W7's long vowels; a quiescent mater may stand between) stressed by a conjunctive (74 71 93), the bare shewa before a
  // plain letter (qamatsShewaNext) is vocal, as Psalms' W6c reads every such word (ps 37:22 YI74YR:$W., 24:1 W:/YO74$:B"Y,
  // 45:9 H"71YK:L"Y; Eichah's W6e Lam 1:12 K.FL-(O74B:R"Y). Golden b96-4 (Ki Tavo haftarah, Common Melody) Isa 60:21
  // YI74YR:$W. `Y 'IY | R AX<61> | SH U` (marks 1070-1072; ours `Y 'IY R | SH U`, one mark short, every later mark
  // numbered off). The holam too: golden b97-1 (Tol'dot "Shabbat", Idelsohn) Gen 26:32 WA/Y.O71)M:RW. `YY 'O | M AX<61> |
  // R U` (marks 2218-2220; ours `YY 'O M | R U`, one mark short). Reach: 14 words outside Psalms, Isa 60:21 and Gen 26:32
  // captured; the others (Gen 19:5, Hab 2:8, 2:17, Isa 29:20, 51:7, Jer 17:19 (tsere), 46:8, 46:9, Eze 22:27, 36:14,
  // Amo 9:5, Mic 6:11) are UNVERIFIED. docs/EXCEPTIONS.md E30.
  if (LONG_SHEWA_CONJ.on && !psalm && sp !== undefined && QAMATS_CONJ.has(sp) && chars[pi].kind === 'full'
    && ['I', 'O', '"'].includes(chars[pi].vowel) && isLong(chars, pi) && qamatsShewaNext(chars, i))
    return [true, 'W6l hiriq-yod, holam or tsere stressed by a munach, mercha or galgal, before a plain letter → vocal (R-LONG-SHEWA-CONJ)'];
  if (sp !== undefined &&!(POSTPOSITIVE.has(sp) || PREPOSITIVE.has(sp)) && !(psalm && W6_OFF_PSALM.has(sp))
    && !(eichah && W6_OFF_EICHAH.has(sp))) return [false, 'W6 after the stressed vowel → silent'];
  // W6d (R-SHEWA-PSALM-QAMATS): in Psalms a qamats stressed by a conjunctive is gadol (long), so the shewa after it is
  // vocal (golden ps-book1 18:45 YI$.F74M:(W. `SH 'AH | M AX<61> | U`, 14:4 )F74K:LW., 26:10 MF74L:)FH `L AX<82>`, 31:5
  // +F74M:NW.; ps-book3 83:3 NF74&:)W., 84:4 MF93C:)FH `T S AX<61>`). The mercha too since W6g (below): 28:7 and
  // 77:3, which went red with 71 in, have a dagesh letter after the shewa.
  // W6g (R-SHEWA-PSALM-DAGESH): …but a shewa before a letter with dagesh (lene: the next syllable starts plosive) closes
  // the stressed syllable, whatever the vowel: silent. Golden ps-book1 40:13 W:/LO)-YFKO74L:T.IY `K 'O L | T IY` (W7 said
  // vocal after the holam), ps-book1 28:7 W:75/NE60(:EZF71R:T.IY `ZZ 'AH R`, ps-book3 77:3 D.F60RF71$:T.IY (both stay
  // silent now that W6d takes the mercha). Over all of Psalms W6g and the 71 in W6d change 7 words: 36:13, 40:13, 72:17
  // (captured, all three now golden) and 44:4, 69:36, 129:2, 140:6 (Book 2/5, not captured). A dagesh after a silent shewa
  // is the grammar's own sign that the shewa closed the syllable (dagesh lene), so this is read from the data.
  if (psalm && W6_OFF_PSALM.has(sp ?? '') && n?.dagesh) return [false, 'W6g before a dagesh letter (Psalms) → silent'];
  // W6d widened to the mercha (71): golden m506-ps72 72:17 W:/YIT:B.F71R:KW. `B 'AH | R AX<61> | CZ U`, ps-book1 36:13
  // W:/LO)-YF71K:LW. `Y 'AH | CZ AX<61> | L U` (with A11b the vocal shewa also gives the upbeats one more compression
  // step: `Y IY<245>`, `V AX<82>`, as golden). The two yored cases that once kept 71 out (28:7, 77:3) are W6g's.
  if (psalm && (sp === '74' || sp === '93' || sp === '71') && chars[pi].vowel === 'F') return [true, 'W6d qamats stressed by a munach, galgal or mercha (Psalms) → vocal'];
  // W6f (R-PREFIX-LAM, reference b12): the same for Eichah's munach: golden b12-2b (Ch. 4 alone) Lam 4:3 XF74L:CW.
  // `CH 'AH | L AX<61> | T S U` (marks 104–108; ours was `'AH L | T S U`, one mark short: R-PREFIX-LAM's last mark).
  if (eichah && sp === '74' && chars[pi].vowel === 'F') return [true, 'W6f qamats stressed by a munach (Eichah) → vocal'];
  if (!plain && !stress.has(pi) && qamatsShewa(chars, pi, i)) return [true, 'W7q after an unhinted qamats, before a plain letter → vocal (R-QAMATS-SHEWA)'];
  // W7t (R-PREPOS-75, reference b98 1): outside Psalms, in a word whose stress a prepositive's companion places (the telisha
  // gedola 14 + 44: the prose books' only prepositive with a companion), a 75 on the vowel before the shewa closes that
  // syllable, as a stress would (W6): the shewa is silent. Golden b98-1 (Moroccan (Idelsohn)) Gen 45:23 14NO75&:)O44T
  // `N O S | JH 'O` (mark 1853; ours `N O | S AX`, one mark and 32 characters too many, every later mark numbered off).
  // Only the 75: the same verse's NO35&:)I73YM (a 35, tipcha) is vocal in the same golden, `N O | S AX | JH 'IY`, and so
  // are the telisha words with a 35 (W7, Lev 4:15 14W:/SF35M:K44W. golden b86-5 `S AH | M AX | CZ 'U`, marks 3232-3234).
  // Not in Psalms: a dechi (13) with its companion keeps the vowel long there (golden m506-ps106 106:30 13P.I75YN:XF25S
  // `P IY | N AX | CH 'AH S`, marks 757-759). Not every 75: Gen 42:34 W:/)"75D:(F81H (revia) is vocal (golden b2-1
  // marks 4906-4908). Reach: Gen 45:23 alone (docs/EXCEPTIONS.md E32).
  // The telisha, not the holam (reference b106b): Gen 37:25 NO75&:)I81YM and Deu 31:25 NO75&:)"91Y (a 75 on the same holam,
  // no prepositive) are vocal, `N O | S AX` (goldens b106b-1 marks 62-63, b106b-2 marks 14-15, Common Melody).
  if (PREPOS_75.on && !psalm && !stress.has(pi) && chars[pi].accents.includes('75')
    && (PREPOS_75.anyWord || [...stress].some(([j, a]) => j > pi && PREPOSITIVE.has(a)))) return [false, 'W7t a 75 before the shewa, in a word stressed by a prepositive\'s companion → silent (R-PREPOS-75)'];
  // W7a (R-SHEWA-ALEF-CLOSED, reference b104 2): with a quiescent alef between the vowel and the shewa'd letter, the alef
  // closes the syllable: silent, whatever the vowel's length, except a holam (O)M: is a holam male, W7 vocal: 168
  // captured WA/Y.O)M:RW. and kin). Golden b104-2 (Ki Teitzei "Shabbat Triennial year 3", Common Melody) Deu 25:17
  // B.:/C"35)T/:KE71M `B AX<122> | T S EY JH T | CZ 'EH M` (marks 1415-1417, twice: Sh'vi'i and the Maftir; ours was
  // `B AX<82> | T S EY JH | T AX | CZ 'EH M`, W7's tsere, one mark more each). The data's own hints agree: the other
  // tsere/qamats + alef + shewa words all write `]+` (vocal: 11 words), needed only if the app reads them silent unhinted
  // (Deu 16:3 C"75)T:]+/KF, 23:5 B.:/C"35)T:]+/KE74M, Gen 32:7 LI/Q:RF75)T:]+/KF80, ...). Reach: Deu 25:17 (captured) and
  // the unhinted 1Ki 2:37, 2:42, Mic 7:15 C")T/:KF (UNVERIFIED). docs/EXCEPTIONS.md E36.
  if (SHEWA_ALEF_CLOSED.on && pi < i - 1 && chars[pi].vowel !== 'O' && chars.slice(pi + 1, i).every((x) => x.ch === ')' && !x.kind))
    return [false, `W7a after ${lengthKey(chars, pi)} and a quiescent alef → silent (R-SHEWA-ALEF-CLOSED)`];
  // W7h (R-SHEWA-PATACH-HE-HOLAM, reference b118 2 and b118a): a bare shewa right after an unstressed patach, on the letter
  // before a He with a holam haser (no vav after it), is vocal. Golden b118-2 (Vayeira "Shabbat Triennial year 2", Rosowsky) Gen 20:17
  // W:/)AM:HOTF73Y/W `V AX | JH AH<245> | M AX<82> | H O<245>` (marks 3211-3213 and 3405-3407, Sh'vi'i and the Maftir;
  // ours was `JH AH M | H O`, W7's short patach, one mark short each). Only the patach: after a hiriq it stays silent before
  // a He with holam (golden b118a-1 Deu 28:28 W./B:/TIM:HOWN `T IYM | H 'O`, b118a-2 Jer 46:9 W:/HIT:HOL:LW. `H IYT | H O`),
  // and after a patach before a He with another vowel (Exo 35:1 WA/Y.AQ:H"L `YY AH K | H 'EY L`, captured). Reach (every
  // word, rule on vs off): Gen 20:17 and Neh 7:67 W:/)AM:HO75T"Y/HEM03 (in no catalogue reading), the plural of )FMFH.
  // The holam haser: golden b113-3 (Sh'mini haftarah, Rosowsky) 2Sa 6:20 )AM:HO74WT, a holam male, is silent, `JH AH M |
  // H 'O` (mark 1377). That word also differs by its stress (the munach on the He's holam) and by having no W:/ prefix;
  // every reading that keeps 2Sa 6:20 silent and Gen 20:17 vocal agrees on the catalogue (Neh 7:67 alone could tell the
  // stress reading apart). docs/EXCEPTIONS.md E41.
  if (SHEWA_PATACH_HE_HOLAM.on && pi === i - 1 && chars[pi].vowel === 'A' && !stress.has(pi) && n && n.ch === 'H' && n.vowel === 'O'
    && n.subword === c.subword && (SHEWA_PATACH_HE_HOLAM.male || !holamMale(chars, chars.indexOf(n)))) return [true, 'W7h after a patach, before a He with holam → vocal (R-SHEWA-PATACH-HE-HOLAM)'];
  return isLong(chars, pi, plain) ? [true, `W7 after long ${lengthKey(chars, pi)} → vocal`] : [false, `W7 after short ${lengthKey(chars, pi)} → silent`];
}

const lengthKey = (chars: HebChar[], i: number) =>
  chars[i].kind === 'shureq' ? (chars[i].morphStart && chars[i].subStart ? 'W./ prefix' : 'W.') : `${chars[i].vowel}${hasMeteg(chars, i) ? '+meteg' : ''}`;

/**
 * Vowel length before a shewa (R-SYL W7). Long: qamats gadol (meteg, or hint `]-`), tsere, holam,
 * stem shureq, hiriq-yod. Short: patach and hiriq (even with meteg: WA75/Y:HIY, YI75H:YEH), segol (even with meteg),
 * qibbuts (even with meteg), qamats without meteg (= qatan), the conjunction W./.
 */
function isLong(chars: HebChar[], i: number, plain = false): boolean {
  const c = chars[i];
  if (c.kind === 'shureq') return !(c.morphStart && c.subStart);
  switch (c.vowel) {
    // tsere and holam, also without meteg (tt-z46: b3 Gen 34:21 W:/Y"$:B70W., m461 Deut 33:16 $OK:N/I73Y)
    case '"': case 'O': return true;
    // qamats: `]-` is gadol (tt-z46: ps-book1 17:10 S.F]-G:R92W.)
    case 'F': return c.hint === '-' || (c.hint !== '+' && (plain || hasMeteg(chars, i)));
    // qibbuts: short, with or without a meteg (tt-z46: m663-2 1Sa 20:34 HA/$.UL:XF73N; ps-book3 78:19 11$UL:XF81N, golden
    // `SH U L`: the corpus's only qibbuts under a meteg-like accent before a shewa, once taken as long)
    case 'U': return false;
    // hiriq-yod long, a plain hiriq short even with meteg (tt-z46: m461 Deut 33:9 W./B:RI75YT/:KF73)
    case 'I': return nextIn(chars, i)?.ch === 'Y' && chars[i + 1].vowel === '';
    default: return false;
  }
}

/** A meteg (or secondary munach) on the syllable: on its vowel letter, or for a shureq on its onset. */
function hasMeteg(chars: HebChar[], i: number): boolean {
  const m = (j: number) => j >= 0 && chars[j].accents.some((a) => METEG.has(a) || isSecondary(chars, j, a));
  return m(i) || (chars[i].kind === 'shureq' && m(i - 1));
}

/**
 * R-QAMATS-SHEWA (reference b66 6): a bare shewa right after an unhinted, unstressed qamats with no meteg is VOCAL (the app
 * takes such a qamats as long for the shewa, W7) when the next letter has no dagesh and a FULL vowel (or is a shureq's
 * onset); not under a guttural. The qamats itself still reads qatan, `O` (Q1q), but gadol when the word ends in -u
 * (Q1u, R-QAMATS-SHEWA-U). Golden b66-6 1Sa 15:14 B.:/)FZ:NF92Y `B AX | JH O | ZZ AX | N 'AH Y` (marks 810-813; ours was
 * `JH O ZZ`, one mark short). Psalms 141:6 W:/$FM:(71W. (golden ps-book5 and b71-1 `V AX<82> | SH AH | M AX<82> | 'U`)
 * reads the shewa vocal too, and its qamats gadol (Q1u; the same word in qa1-1 Isa 29:18, Common Melody). Silent stays silent: b65-1 Exo 30:18 L:/RFX:CF92H `R O CH | T S 'AH` (a
 * guttural shewa), b53-5a Deu 1:12 +FR:X/:AKE71M `T O R | CH A1` (a chatef next), m524c Gen 13:17 L:/)FR:K./F73H.
 * `JH O R` and m5-2 MFR:D.:FKAY (a dagesh next: lene, the grammar's sign of a closed syllable), )FZ:N/:KF (W4, first
 * of two). The data's own hints agree: 593 words write a SILENT hint on the shewa after a qamats (XFK:]-MFH,
 * MFT:]-NF92Y/W), needed only if the app reads that shewa vocal unhinted; and every other such Psalms word but 141:6 is
 * hinted. Not in prayer words (PR2: their unhinted qamats is gadol, long anyway).
 */
export const qamatsShewa = (chars: HebChar[], pi: number, i: number): boolean => {
  const q = chars[pi];
  return pi === i - 1 && q.vowel === 'F' && q.kind === 'full' && !q.hint && !hasMeteg(chars, pi) && qamatsShewaNext(chars, i);
};

/**
 * R-QAMATS-SHEWA's conditions on the shewa at i and the letter after it: a bare unhinted shewa, not under a guttural,
 * before a letter with no dagesh (not W8's same letter) and a FULL vowel, or a shureq's onset.
 * R-QAMATS-SHEWA-CONJ (reference b65b 1, shewa W6q) uses them after a qamats STRESSED by a conjunctive (74 71 93) outside
 * Psalms: golden b65b-1 Eze 36:2 HF71Y:TFH L./F75NW.00 `H 'AH<326> | Y AX<61> | T AH | L 'AH` (marks 100-102; ours
 * `H 'AH Y | T AH`, one mark short, so b65 8's Eze 36:4 numbered from 211, the original 212: tt-58ly). Psalms' W6d is
 * the same reading ("a qamats stressed by a conjunctive is gadol"); Eichah's W6f (74) agrees. The data's other such
 * words outside Psalms (1Ki 2:15, Isa 29:2, Jer 33:9 HF7xY:TFH; Isa 41:20 (F74&:TFH, Jer 31:25 (F71R:BFH) are not
 * captured: UNVERIFIED. A disjunctive's stressed qamats keeps W6 (silent): 45 atnach and 17 silluq words of that shape
 * (LF92Y:LFH, )F75R:C/FH) read pausal `L 'AH Y | L AH`. The mehuppakh (70, Jer 32:31) is left out, as in W6d.
 */
const qamatsShewaNext = (chars: HebChar[], i: number): boolean => {
  const c = chars[i], n = nextIn(chars, i);
  if (!(c.vowel === ':' && !c.hint && !GUTTURAL.has(c.ch) && n && !n.dagesh && n.ch !== c.ch)) return false; // n.ch: W8's
  return n.kind === 'full' || n.kind === 'shureq' || (!n.vowel && nextIn(chars, i + 1)?.kind === 'shureq');
};
const QAMATS_CONJ: ReadonlySet<string> = new Set(['74', '71', '93']);
/** R-LONG-SHEWA-CONJ's switch (shewa W6l); a test turns it off for its red. */
export const LONG_SHEWA_CONJ = { on: true };
/** R-QAMATS-SHEWA-W8's switch (qamats Q1w); a test turns it off for its red. */
export const QAMATS_SHEWA_W8 = { on: true };
/** R-SHEWA-DAGESH-ALEF's switch (shewa W5a); a test turns it off for its red. */
export const SHEWA_DAGESH_ALEF = { on: true };
/** R-PREPOS-75's switch (shewa W7t); a test turns it off for its red. `anyWord` (test only, never on in the app) drops
 *  the prepositive condition: the "holam, not telisha" reading reference b106b refuted (speak-b106b's red). */
export const PREPOS_75 = { on: true, anyWord: false };
/** R-SHEWA-ALEF-CLOSED's switch (shewa W7a); a test turns it off for its red. */
export const SHEWA_ALEF_CLOSED = { on: true };
/** R-SHEWA-PATACH-HE-HOLAM's switch (shewa W7h); a test turns it off for its red, or `male` on (the holam male too:
 *  2Sa 6:20 )AM:HO74WT, golden silent) for the red of its holam haser condition. */
export const SHEWA_PATACH_HE_HOLAM = { on: true, male: false };

/**
 * R-BARE-ALEF-SHUREQ (reference b77 2): a letter with no vowel sign at all (not even a shewa) that is not a mater or guttural
 * ()HWY), right before a vowelless alef and its shureq, opens that shureq's syllable with the alef, as a vocal shewa
 * would: the text leaves the shewa out of re'uveni, רֽאוּבֵנִי. The qamats before it is then in an open syllable: gadol
 * (Q2r). Golden b77-2 Jos 1:12 W:/LF/R75)W.B"NIY03 `V AX | L AH | R JH U | V EY | N 'IY` (marks 796-800; ours `L O R |
 * JH U`). The data's other such words are the same gentilic: Num 26:7 and 34:14 HF/R)W.B"NIY, Deu 3:12, 3:16 and 29:7
 * LF/R)W.B"NIY, Deu 4:43 (UNVERIFIED: not captured). docs/EXCEPTIONS.md E23.
 */
const bareBeforeAlefShureq = (chars: HebChar[], j: number): boolean => {
  const c = chars[j], a = chars[j + 1], u = chars[j + 2];
  return !!c && !!a && !!u && c.vowel === '' && !c.kind && !c.dagesh && !')HWY'.includes(c.ch) && a.ch === ')' && a.vowel === ''
    && !a.kind && u.kind === 'shureq' && c.subword === a.subword && a.subword === u.subword && chars[j - 1]?.subword === c.subword;
};

/** R-QAMATS-SHEWA-U: the letter after the shewa at s is bare and the next is a shureq W. that is the word's last letter. */
const endsInShureqAfter = (chars: HebChar[], s: number): boolean =>
  s + 3 === chars.length && chars[s + 1].vowel === '' && chars[s + 2].kind === 'shureq' && chars[s + 2].subword === chars[s].subword;

/** R-QAMATS-ANA: letter `i` is the alef of the word ana: the sub-word is exactly ) F N. F and a final ) or H. */
const isAna = (chars: HebChar[], i: number): boolean => {
  const sub = chars.filter((x) => x.subword === chars[i].subword);
  return sub.length === 3 && sub[0] === chars[i] && sub[0].ch === ')' && sub[0].vowel === 'F' && sub[1].ch === 'N' && sub[1].dagesh
    && sub[1].vowel === 'F' && (sub[2].ch === ')' || sub[2].ch === 'H') && sub[2].vowel === '';
};

/** [qatan, rule id]: qamats in an unstressed closed syllable without meteg is qatan (K.FL- → K O L). */
export function qamats(chars: HebChar[], i: number, stress: Map<number, string>, psalm = false): [boolean, string] {
  const c = chars[i], n = nextIn(chars, i);
  if (c.hint) return [c.hint === '+', `H2 qamats hint ]${c.hint}`];
  // Q4 (Psalms): the qamats under a dechi's letter is gadol though S2c moved the stress to an earlier 75 (golden
  // m506-book4 105:27 &F75MW.-13B/FM `V AH M`)
  if (psalm && c.accents.includes('13')) return [false, 'Q4 qamats under a dechi → gadol'];
  // Q3 (R-QAMATS-DAGESH): an unstressed qamats (no meteg) before a letter with dagesh (forte) and a vowel closes
  // its syllable by the doubling: qatan (golden m506-ps41 41:5 and 41:11 XFN./"92NIY `CH O`, m506-ps72 72:20 K.FL.71W.
  // `K O`). In every book (reference b53 5f, R-Q3-ALL-BOOKS): golden b53-5f Isa 12:2 w7 K.I75Y-(FZ./I70Y `O` (mark 1000; with
  // Q3 in Psalms only we read `AH`), so )FN.F (R-QAMATS-ANA, pinned) is the exception, not Q3 the Psalms' own rule.
  // Q3b (R-QAMATS-BGDKPT, reference b36): not before a begadkefat letter, whose dagesh the app reads as lene (the syllable is
  // open): golden b36-1 Ps 49:12 B.FT."63Y/MOW05 `B AH` (mark 252; ours was `B O`).
  // Q3a (R-QAMATS-ANA, reference b65 9: every book): the word ana, )FN.F / )FN./F (alef, qamats, doubled nun, qamats, a final
  // alef or he), is the exception: gadol. Golden ps-book5 116:4 )FN.F71H, 116:16 )FN./F74H, 118:25 )FN./F74) and
  // )FN./F71), and b65-9 Jon 1:14 )FN.F70H `JH<10,>AH<326,220>` (mark 858; ours `O` by Q3). The data's other ana words
  // are Jon 4:2 (the same word, uncaptured) and Exo 32:31 / Gen 50:17 )F74N.F8x), whose munach makes the alef's syllable
  // secondary (S4q, gadol by its meteg role) anyway. The other 26 Q3 words (XFN./"NIY, K.FL.W., (FZ./IY …) stay qatan:
  // not an alef rule (Exo 39:34 HA/M:]-)FD.FMI80YM, me'oddamim, is a qamats qatan in the grammar), a word rule.
  // Q3t (R-QAMATS-BATIM, reference b81 3, narrows Q3b): the begadkefat exception is the word batim alone, B + qamats + T.
  // (B.FT."Y, BFT.IYM, HA/B.FT.IYM …: all 53 such words of the data; 24 captured mark for mark in 21 verses, every one `B AH`); before any other
  // doubled begadkefat Q3 holds. Golden b81-3 Exo 39:34 HA/M:]-)FD.FMI80YM `H AH M | JH O | DD AH` (mark 7903; ours `JH AH`):
  // me'oddamim, whose other five spellings carry the qatan hint M:)F]+D.FMI. Reach: 39:34 alone (docs/EXCEPTIONS.md E25).
  // QAMATS_BATIM.on = false restores Q3b (every begadkefat).
  const lene = (x: HebChar) => BGDKPT.has(x.ch) && (!QAMATS_BATIM.on || (c.ch === 'B' && x.ch === 'T'));
  if (isAna(chars, i)) return [false, 'Q3a ana )FN.F → gadol'];
  if (n && n.dagesh && n.subword === c.subword && !lene(n) && (n.kind || nextIn(chars, i + 1)?.kind === 'shureq')
    && !stress.has(i) && !hasMeteg(chars, i))
    return [true, 'Q3 before a doubled letter → qatan'];
  // Q3m (R-Q3-MAQAF, reference b68): Q3 across a maqaf. An unstressed qamats (no meteg) closing a sub-word before a maqaf,
  // when the next sub-word opens with a doubled letter (dagesh, not begadkefat) and a vowel, is qatan as Q3's: golden
  // b68-vay-tri3-d2 Gen 40:14 W:/(F&I75YTF-N.F71) `S IY | T O | NN 'AH` (mark 2149; b68-vay-0-d2 mark 5869; ours `T AH`).
  // Without the doubling it stays gadol: golden b36 Isa 41:10 (IM./:KF-)F80NIY `CZ AH | AL 'AH` (mark 592). The data's
  // other such words, Gen 24:42 YE$/:KF-N.F)03 and Num 23:13 L/:KF-N.F63), follow (UNVERIFIED: not captured).
  const m = !n ? chars[i + 1] : undefined;
  if (m && c.subEnd && m.subword === c.subword + 1 && m.dagesh && !BGDKPT.has(m.ch) && (m.kind || nextIn(chars, i + 1)?.kind === 'shureq')
    && !stress.has(i) && !hasMeteg(chars, i))
    return [true, 'Q3m before a doubled letter across a maqaf → qatan'];
  // Q1u (R-QAMATS-SHEWA-U, reference qa1 1; was R-QAMATS-SHEWA-PSALM, a Psalms-only guess): that qamats is gadol, in every
  // book, when the word ENDS in the shureq right after the shewa'd letter (a bare letter, then W. as the word's last
  // letter: the verb's -u ending, CFC:CW.). Goldens ps-book5 141:6 W:/$FM:(71W. `V AX<82> | SH AH | M AX<82> | 'U` (mark
  // 14984; b71-1 mark 206) and qa1-1 Isa 29:18 W:/$FM:(94W. `SH AH` (mark 1, Haftarah, Common Melody); against 1Sa 15:14
  // B.:/)FZ:NF92Y `JH O` (b66-6 811), whose shewa'd zayin is followed by N with its own qamats: no -u ending, Q1q.
  // tests/corpus/syllables-qamats-psalms.test.ts pins the reach over the data.
  if (n && n.kind === 'shewa' && !stress.has(i) && qamatsShewa(chars, i, i + 1))
    return endsInShureqAfter(chars, i + 1) ? [false, 'Q1u before a vocal shewa (R-QAMATS-SHEWA), the word ends in -u → gadol']
      : [true, 'Q1q before a vocal shewa (R-QAMATS-SHEWA) → qatan'];
  // Q1w (R-QAMATS-SHEWA-W8, reference b105 2): Q1q and Q1u hold too when the vocal shewa is W8's, under the first of two
  // identical letters (qamatsShewaNext leaves W8's shape out): an unhinted, unstressed qamats with no meteg before it is
  // qatan, gadol when the word ends in -u. Golden b105-2 Song 7:3 $FR:R/"K:03 `SH O | R AX | R 'EY CZ` (mark 4395; ours
  // `SH AH`: the shewa's syllable left the qamats open). The -u words keep gadol (Q1u): Eze 28:19 $FM:M73W., Isa 52:14
  // $FM:M70W., Jos 6:15 SFB:B71W. Reach (every word of the data, rule on vs off): Song 7:3 and Isa 10:31 NFD:DF73H
  // (UNVERIFIED: not captured); every other such qamats carries a meteg. docs/EXCEPTIONS.md E37.
  if (QAMATS_SHEWA_W8.on && n && n === chars[i + 1] && n.kind === 'shewa' && !stress.has(i) && !hasMeteg(chars, i) && !n.hint) {
    const t = nextIn(chars, i + 1);
    if (t && t.ch === n.ch && t.subword === n.subword && n.subword === c.subword && (t.kind === 'full' || (!t.vowel && nextIn(chars, i + 2)?.kind === 'shureq')))
      return endsInShureqAfter(chars, i + 1) ? [false, 'Q1wu before W8\'s vocal shewa (R-QAMATS-SHEWA-W8), the word ends in -u → gadol']
        : [true, 'Q1w before W8\'s vocal shewa (R-QAMATS-SHEWA-W8) → qatan'];
  }
  if (stress.has(i) || hasMeteg(chars, i) || !n || n.kind) return [false, ''];
  const p = chars[i - 1]?.subword === c.subword ? chars[i - 1] : undefined;
  const beforeMaqaf = n.subEnd && n.subword === c.subword && c.subword < chars[chars.length - 1].subword;
  // Q2m (R-QAMATS-ALEF-MAQAF): in Psalms a quiescent alef closing a sub-word before a maqaf, after a VOCAL shewa, closes
  // the syllable as any letter (Q1, qatan). Golden ps-book2 51:12 B.:RF)-L/I74Y `B AX | R O<326,174>` (mark 4878; ours
  // was `R AH` by Q2). After a silent shewa it stays gadol: ps-book2 50:1 WA/Y.IQ:RF)-)F92REC `Q R AH` (the word of every
  // MIQ:RF)- / WAY.IQ:RF)- in the Torah captures). Outside Psalms the vocal-shewa form is gadol: golden b53-5b 2Ki 4:15
  // Q:RF)-L/F92H. `R AH` (mark 856; Haftarah). In the data Q2m reads 51:12 alone.
  if (psalm && n.ch === ')' && n.vowel === '' && beforeMaqaf && p?.vowel === ':' && p.kind === 'shewa')
    return [true, 'Q2m before a quiescent ) closing a sub-word before a maqaf, after a vocal shewa (Psalms) → qatan'];
  if (n.vowel === '' && (n.ch === ')' || n.ch === 'Y' || (n.ch === 'H' && n.subEnd && !n.dagesh)))
    return [false, 'Q2 before a quiescent ) Y or final H → gadol'];
  // Q1c (R-QAMATS-CHATEF-MAQAF): a qamats right after a chatef patach under a non-guttural (V3 reads it AX), closed by a
  // bare letter (no vowel sign) that ends the sub-word before a maqaf, is gadol: golden ps-book2 55:19 MI/Q.:ARFB-L/I92Y
  // and 55:22 W.95/Q:ARFB-LI60B./O71W `KK AX<82> | R AH V` (marks 6468, 6571; ours `R O V` by Q1). The chatef is the
  // text's own sign: after a plain shewa the same shape is qatan (25:7, 74:18, 89:48 Z:KFR-; 145:8 W./G:DFL-), and so is
  // 74:5 B.I75/S:ABFK:-("1181C, the data's one other non-guttural chatef + closed qamats + maqaf, whose closing final
  // kaf carries a shewa sign. In the data Q1c reads 55:19 and 55:22 alone.
  if (n.vowel === '' && beforeMaqaf && p?.vowel === ':A' && !GUTTURAL.has(p.ch))
    return [false, 'Q1c after a non-guttural chatef patach, closed by a bare letter before a maqaf → gadol'];
  // Q1n (R-QAMATS-NUN-MAQAF, tt-6xne): a qamats under a NUN, closed by a bare letter that ends the sub-word before a
  // maqaf, is gadol: golden ps-book1 16:5 M:NFT-XEL:Q/I71Y `N AH T` (mark 5095; ours `N O T` by Q1). The same shape
  // under other letters stays qatan, captured: 25:7, 74:18, 89:48 Z:KFR-, 145:8 W./G:DFL-, 37:37 $:MFR-, 37:3 $:KFN-,
  // and 1Sa 11:1 K.:RFT- (qa1-2: so not the closing tav). In the whole data the only qamats under a nun closed by a
  // non-quiescent letter before a maqaf is 16:5's (the others, T.:NFH- NF)- …, end in a quiescent H or alef: Q2).
  // A letter rule written for its one word (docs/EXCEPTIONS.md E1); its reach is pinned in syllables-qamats-psalms.
  if (QAMATS_NUN_MAQAF.on && n.vowel === '' && beforeMaqaf && c.ch === 'N')
    return [false, 'Q1n under a nun, closed by a bare letter before a maqaf → gadol (R-QAMATS-NUN-MAQAF)'];
  // Q2h (golden b31-3a Num 10:23 B.EN-P.:DFHC75W.R `D AH H`): a vowelless H without mappiq inside a word is quiescent
  // too (the fused name פְּדָהצוּר is the only such word in the readings: Num 1:10, 2:20, 7:54, 7:59, 10:23)
  if (n.vowel === '' && n.ch === 'H' && !n.dagesh && nextIn(chars, i + 1)?.kind !== 'shureq')
    return [false, 'Q2h before a quiescent H inside a word → gadol'];
  if (n.vowel === '' && nextIn(chars, i + 1)?.kind === 'shureq') return [false, 'Q2 before a shureq onset → gadol'];
  if (bareBeforeAlefShureq(chars, i + 1)) return [false, 'Q2r before a bare letter that opens an alef-shureq syllable → gadol (R-BARE-ALEF-SHUREQ)'];
  return [true, 'Q1 unstressed closed syllable → qatan'];
}

export function syllabifyWord(tokens: Token[], ctx: SylCtx = { lastWordOfVerse: false }, opts: SylOpts = {}): Syllable[] {
  return syllablesOf(analyzeWord(tokens, ctx, opts));
}

/**
 * Syllables from resolved chars. Each nucleus opens a syllable at its onset: the nucleus letter
 * itself, or for a shureq a vowelless letter right before it (TOHW. → TO | HW.), or for a furtive
 * patach the guttural (RW.XA → RW. | XA). Letters before the first onset of a sub-word join the
 * first syllable; letters after a nucleus are its coda.
 */
export function syllablesOf(a: Analysis): Syllable[] {
  const s = lettered(a);
  return a.gap === undefined ? s
    : [{ letters: [a.gap, a.gap], vowel: '', kind: 'empty', stressed: false, morpheme: a.chars[0].morpheme, subword: 0 }, ...s];
}

function lettered({ chars, stress }: Analysis): Syllable[] {
  type Start = { at: number; nucleus: number; carry: boolean };
  const starts: Start[] = [];
  chars.forEach((c, i) => {
    if (!c.sound || c.fold) return; // R-NAME-SHUREQ-PREFIX: a folded vowel is the coda of the syllable before
    let at = i;
    const p = prevIn(chars, i);
    if (c.kind === 'shureq' && p && !p.sound && !(starts.length && starts[starts.length - 1].at === i - 1)) at = i - 1;
    if (c.kind === 'shureq' && at === i - 1 && bareBeforeAlefShureq(chars, i - 2)) at = i - 2; // R-BARE-ALEF-SHUREQ
    if (!starts.some((s) => chars[s.at].subword === c.subword)) while (at > 0 && chars[at - 1].subword === c.subword) at--;
    // R-SHEWA-OPEN (ps-book1 34:10; restated by reference qa3): a vocal shewa's syllable does not close on a sounded
    // consonant. The vowelless letters between it and the next nucleus open that nucleus's syllable, from the first
    // letter that is not a quiescent alef: golden Y:R74)W. `Y AX<122,147> | R JH 'U` (marks 14300-14301; ours was
    // `Y AX R | JH 'U`, the resh a coda, and the munach's 174 Hz on the upbeat). A quiescent alef right after the shewa
    // stays in its syllable: golden qa3-1 Gen 45:14 (AL-CAW.:)R"71Y `VV AX JH | R 'EY` (marks 11-12; the first form of
    // this rule moved the alef too, `V AX | JH R 'EY`). Apart from that alef no AX mark of any golden has a coda. It
    // moves a letter in two words of the data: 34:10 and 1Sa 12:24 Y:R)W. (the resh). Gen 45:14 and Jud 5:30 CAW.:)R"Y
    // keep the alef with the shewa.
    else {
      const prev = starts[starts.length - 1];
      if (prev && !prev.carry && chars[prev.nucleus].kind === 'shewa' && chars[prev.nucleus].subword === c.subword) {
        let j = prev.nucleus + 1;
        while (j < at && chars[j].ch === ')' && !chars[j].kind) j++;
        at = Math.min(at, j);
      }
    }
    starts.push({ at, nucleus: i, carry: false });
    if (c.carrySound) starts.push({ at: i, nucleus: i, carry: true });
  });
  return starts.map((s, k) => {
    const c = chars[s.nucleus];
    const next = starts[k + 1];
    let last: number;
    if (next && chars[next.at].subword === c.subword) last = next.carry ? s.nucleus : next.at - 1;
    else for (last = s.nucleus; last + 1 < chars.length && chars[last + 1].subword === c.subword; ) last++;
    const kind: SyllableKind = s.carry ? 'full' : c.kind === 'shureq' ? 'full' : (c.kind as SyllableKind);
    const stressed = !s.carry && stress.has(s.nucleus);
    return { letters: [chars[s.at].tok, chars[last].tok], vowel: s.carry ? c.carrySound : c.sound, kind, stressed,
      ...(stressed ? { accent: stress.get(s.nucleus) } : {}), morpheme: c.morpheme, subword: c.subword };
  });
}

/** Signature used in tests and diffs: the vowels, `'` after a stressed one. */
export const sig = (s: Syllable[]): string => s.map((x) => x.vowel + (x.stressed ? "'" : '')).join(' ');
