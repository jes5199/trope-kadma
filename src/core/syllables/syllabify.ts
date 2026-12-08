// Word → syllables. Pure. Model: the executable's HebChar pipeline (GetPhonemes resolves each
// letter's VowelSound, then Syllabicate opens a syllable at every nucleus; sibling
// docs/NOTATION-GRAMMAR.md "Dynamic capture", docs/TROPE-TO-VOICE.md §10.1). The rules below were
// derived from, and are gated by, the golden DECtalk string (Gen 1:1–6:8, 4,513 syllables);
// each rule's id and evidence count: docs/M2-RESEARCH.md R-SYL.
import type { Token } from '../notation/tokenize';
import { BASE_SOUND, hebChars, isShureq, nextIn, prevIn, type HebChar } from './vowelSound';
import { stressedLetters, isSecondary, METEG, POSTPOSITIVE, PREPOSITIVE, type Trace } from './stress';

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
    if (y.vowel === '' && p?.kind) { p.sound = first; p.kind = 'chatef'; } // the yod stays silent
    else { y.sound = first; y.kind = 'chatef'; }
    h.sound = 'O'; h.kind = 'full';
    w.sound = w.vowel === 'I' ? 'IY' : 'AH'; w.kind = 'full';
    trace?.(y.vowel === '' ? 'N1 divine name after a vowelled prefix' : 'N1 divine name');
  }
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
  if (c.ch === 'M' && !c.dagesh && p.ch === 'H' && p.vowel === 'A' && article && n && n.vowel && !n.vowel.startsWith(':')) {
    const d = nextIn(chars, i + 1);
    if (d && d.dagesh && d.vowel === '"') return [true, 'W9 article + mem before a doubled tsere syllable → vocal'];
  }
  // W6b: not when that stress was put there by a pre/postpositive accent's companion (the word's own stress is
  // elsewhere): golden m5-2 Esther 6:13 WA/Y.O24)M:RW.04 → `YO | M AX | RU` (mark 7576)
  const sp = stress.get(pi);
  // W6s (R-SHEWA-SUFFIX, reference b36, Psalms): after a stressed shureq, a shewa whose next letter opens a new `/` morpheme
  // (the data writes the suffix's shewa after the slash, W.N/:KF) is vocal. Golden b36-2 Ps 63:4 Y:$AB.:X75W.N/:KF
  // `CH 'U<652> | N AX<82> | CZ AH` (marks 122–124) and m506-book4 91:12 YI&.F)92W.N/:KF `'U | N AX<82> | CZ AH`. Only
  // the shureq: after a stressed qamats the suffix's shewa stays silent (W6: m506-book4 103:3 T.AX:ALW.)F75Y/:KIY, 103:5
  // N:(W.RF75Y/:KIY, 105:19; ps-psalm119 119:50 XIY.F75T/:NIY, all red with any long vowel).
  if (sp !== undefined && psalm && chars[pi].kind === 'shureq' && n?.morphStart && n.subword === c.subword) return [true, 'W6s after a stressed shureq, before a suffix morpheme → vocal'];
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
  if (n && n.dagesh && n.subword === c.subword && !BGDKPT.has(n.ch) && (n.kind || nextIn(chars, i + 1)?.kind === 'shureq')
    && !stress.has(i) && !hasMeteg(chars, i))
    return [true, 'Q3 before a doubled letter → qatan'];
  if (stress.has(i) || hasMeteg(chars, i) || !n || n.kind) return [false, ''];
  if (n.vowel === '' && (n.ch === ')' || n.ch === 'Y' || (n.ch === 'H' && n.subEnd && !n.dagesh)))
    return [false, 'Q2 before a quiescent ) Y or final H → gadol'];
  // Q2h (golden b31-3a Num 10:23 B.EN-P.:DFHC75W.R `D AH H`): a vowelless H without mappiq inside a word is quiescent
  // too (the fused name פְּדָהצוּר is the only such word in the readings: Num 1:10, 2:20, 7:54, 7:59, 10:23)
  if (n.vowel === '' && n.ch === 'H' && !n.dagesh && nextIn(chars, i + 1)?.kind !== 'shureq')
    return [false, 'Q2h before a quiescent H inside a word → gadol'];
  if (n.vowel === '' && nextIn(chars, i + 1)?.kind === 'shureq') return [false, 'Q2 before a shureq onset → gadol'];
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
    if (!c.sound) return;
    let at = i;
    const p = prevIn(chars, i);
    if (c.kind === 'shureq' && p && !p.sound && !(starts.length && starts[starts.length - 1].at === i - 1)) at = i - 1;
    if (!starts.some((s) => chars[s.at].subword === c.subword)) while (at > 0 && chars[at - 1].subword === c.subword) at--;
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
