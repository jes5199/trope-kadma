// Verse words → trope units (one per trope accent, reading order), with groups and passage flags. Pure.
// Plan Task 7; evidence: the golden DECtalk string (docs/M2-RESEARCH.md R-UNIT, R-CTX).
import { MUGRASH_PAIRED, mugrashLetter, tokenizeVerse, type Token } from '../notation/tokenize';
import type { ReadingRow } from '../readings';
import { bookSylCtx, syllabifyWord, type Syllable } from '../syllables/syllabify';
import { NOT_A_UNIT, melodyBaseName, legarmehName, isMelodyCode, melodyCodeRest } from './tropeNames';
import { PREPOSITIVE, POSTPOSITIVE, silluqByMeteg } from '../syllables/stress';

/** `coda`: the verse's closing word sung again as a verse of its own (P8, the end of the book of Psalms). */
export type VerseRef = { book: string; chapter: number; verse: number; coda?: true };
/** One word of a verse, already syllabified (syllabifyWord with lastWordOfVerse for the verse's last word). */
export type WordIn = { raw: string; tokens: Token[]; syllables: Syllable[];
  /** K2: syllables at the word's start lent by a ketiv's read prefix (joinKetivPrefixes) */ lent?: number;
  /** a prayer text's word (SylCtx.prayer, M9): the speak generator must analyse it the same way */ prayer?: true;
  /** a word of Psalms (SylCtx.psalm): likewise */ psalm?: true;
  /** a word of Eichah (SylCtx.eichah): likewise */ eichah?: true;
  /** R-PSALM-EMPTY-SYL: the word's first syllable is the bare `=` before it (joinEmptyStich), lent as K2's are */ leadEmpty?: true;
  /** R-KETIV-MAQAF-LEAD: the word's first syllable is the unread ketiv before it, and its own last syllable is not sung */ ketivLead?: true };
export type VerseIn = { ref: VerseRef; words: WordIn[] };

/**
 * P8 (R-PSALM-CODA, UNVERIFIED): the coda of the book of Psalms. Golden m5-3 Psalm 150 (Sephardic - Syrian): after 150:6
 * the closing HA75L:LW.-YF75H. is chanted again as a 7th verse segment (marks 143–147: H AH 326/165, L AX 82/165, L U
 * 326/174, Y 'AH 652/147 `.`, rest 1304), on the staff but not in the text. Sung as a verse by itself its SILLUQ takes
 * the DEFAULT context (e8 e8 f8 | d4; in 150:6 it was AFTER=DISJUNCTIVE: 147 147 147 165). Golden m461 Psalm 146, which
 * also ends in HA75L:LW.-YF75H., has none. The data: readings.jsonl has one empty row in Psalms, psa 150:7, the
 * book's end-of-book row (every book has one: gen 51:1, deu 34:13, lam 5:23 …). Rule: the last verse of the book of
 * Psalms is followed by its last word as a verse of its own. The coda's events carry the verse's ref with `coda`
 * and the last word's index, so it highlights that word.
 */
export function codaVerse(v: VerseIn): VerseIn {
  const last = v.words.map((w) => w.syllables.length > 0).lastIndexOf(true);
  return { ref: { ...v.ref, coda: true }, words: v.words.map((w, i) => (i === last ? w : { raw: w.raw, tokens: [], syllables: [] })) };
}

/** Reading rows → syllabified words (word index = index in text.split(' ').filter(Boolean)); with `coda`, the last
 *  verse's closing word follows as a verse of its own (P8). */
export function prepareVerses(rows: ReadingRow[], o: { coda?: boolean; phraseEnds?: PhraseEnds; prayer?: boolean;
  /** the rows open a speak() call (R-PSALM-EMPTY-SYL: its first verse) */ callStart?: boolean } = {}): VerseIn[] {
  const vs = prepareRows(rows, o.phraseEnds, !!o.prayer, !!o.callStart);
  return o.coda && vs.length ? [...vs, codaVerse(vs[vs.length - 1])] : vs;
}

/**
 * The tutor's phrases end as verses (`phraseEnds`): every row (true), or the rows a predicate picks. A tutor phrase that
 * is not closed by `P?` does not (golden gea-10C-7box: the 10C 7-box item's names line has no P?, and its last note
 * takes ` ]`, not `.]`; reference msg 50739).
 */
export type PhraseEnds = boolean | ((ref: VerseRef) => boolean);
export const phraseEndAt = (pe: PhraseEnds | undefined, ref: VerseRef): boolean => (typeof pe === 'function' ? pe(ref) : !!pe);

/** S5: the verse ends (its last word has the silluq) only with a sof pasuq (00), or with `phraseEnds` (tutor phrases). */
export const endsVerse = (toks: Token[][], phraseEnds = false): boolean =>
  phraseEnds || toks.some((w) => w.some((t) => t.t === 'letter' && t.marks.some((m) => m.kind === 'accent' && m.code === '00')));

function prepareRows(rows: ReadingRow[], pe: PhraseEnds | undefined, prayer = false, callStart = false): VerseIn[] {
  return rows.map((row, ri) => {
    const phraseEnds = phraseEndAt(pe, { book: row.book, chapter: row.chapter, verse: row.verse });
    const own = tokenizeVerse(row.text);
    const { words: tk0, joined, ketivLead } = joinMaqafWords(joinKetivPrefixes(own));
    const stich = callStart && ri === 0 && row.book === 'psa' ? joinEmptyStich(tk0) : tk0;
    const toks = callStart && ri === 0 && INVNUN_LEAD.on ? joinInvertedNun(stich) : stich;
    const leadEmpty = toks !== stich ? 1 : stich !== tk0 ? 2 : -1;
    const raw = row.text.split(' ').filter(Boolean);
    const lastWord = endsVerse(toks, phraseEnds) ? toks.map((w) => w.some((t) => t.t === 'letter')).lastIndexOf(true) : -1;
    return {
      ref: { book: row.book, chapter: row.chapter, verse: row.verse },
      words: toks.map((tokens, i) => {
        const pr = { ...(prayer ? { prayer: true as const } : {}), ...bookSylCtx(row.book) };
        let syllables = syllabifyWord(tokens, { lastWordOfVerse: i === lastWord, ...pr });
        // R-MAQAF-SPACE: the joined word keeps its own stress, on its last syllable
        if (joined.has(i)) {
          const last = syllables.map((x) => x.subword === 0).lastIndexOf(true);
          syllables = syllables.map((x, k) => (k === last ? { ...x, stressed: true } : x));
        }
        // R-PSALM-EMPTY-SYL / R-INVNUN-LEAD: the lead's empty syllable is a word of its own, so stressed (the `'` of the golden note)
        if (i === leadEmpty) {
          syllables = syllables.map((x, k) => (k === 0 ? { ...x, stressed: true } : x));
          return { raw: raw[i] ?? '', tokens, syllables, leadEmpty: true as const, ...pr };
        }
        // R-KETIV-MAQAF-LEAD: the unread ketiv's empty syllable takes the word's first slot, stressed as a word of its own;
        // the word keeps its own number of syllables, so its last one is not sung
        if (ketivLead.has(i) && syllables.length > 1) {
          syllables = ketivLeadShift(syllables.slice(1), syllables[0]).map((x, k) => (k === 0 ? { ...x, stressed: true } : x));
          return { raw: raw[i] ?? '', tokens, syllables, leadEmpty: true as const, ketivLead: true as const, ...pr };
        }
        if (tokens.length === own[i].length) return { raw: raw[i] ?? '', tokens, syllables, ...pr };
        const lent = syllables.length - syllabifyWord(own[i], { lastWordOfVerse: i === lastWord, ...pr }).length;
        return { raw: raw[i] ?? '', tokens, syllables, lent, ...pr };
      }),
    };
  });
}

/**
 * K1: a word whose ketiv follows a maqaf (`W:/)ET-*B.:N/OW`) gives its read prefix (`W:/)ET-`) to the qere word after
 * it (`**B.FNF73Y/W`): the two are sung as one word, the prefix as pre-tonic syllables of the qere's trope. The ketiv
 * word keeps only its unread part (no syllables). Golden m461 Deut 33:9 (marks 414–418): `V AX<82> | AL EH T | B AH |
 * N 'AH … V`, the TIPCHA upbeat compressed for k = 3 (shewa 82 ms) and the intervocalic AL across the maqaf. Word
 * indices are unchanged, so the prefix's notes belong to the qere word. One case (docs/M5-GATES.md K1).
 */
export function joinKetivPrefixes(words: Token[][]): Token[][] {
  const out = words.map((w) => [...w]);
  for (let i = 0; i + 1 < out.length; i++) {
    const w = out[i];
    const k = w.findIndex((t) => t.t === 'kq' && t.kind === 'ketiv');
    if (k <= 0 || !w.slice(0, k).some((t) => t.t === 'letter')) continue;
    const next = out[i + 1];
    if (!(next[0]?.t === 'kq' && next[0].kind === 'qere')) continue;
    out[i + 1] = [...w.slice(0, k), ...next];
    out[i] = w.slice(k);
  }
  return out;
}

/**
 * R-PSALM-EMPTY-SYL (references b53 5c, b65 7): in the first verse of a speak() call, a first stich of ONE word (the verse's
 * second word a bare `=`) is followed by a note with no phonemes, stressed: `[<0,hz>'<ms,hz><0,hz> ]` right after the
 * stich's rest. The `=` is sung as the next word's first syllable (R-GAP-SYLLABLE's glued `=`, an upbeat of its first
 * unit: k + 1), and lent to it as K1's read prefix is (K2): a Play from the next word starts after it, still counting
 * it (golden b53-5c 146:1 from w2: `L AX<82>`), a Play from the `=` starts with it. Golden b65-7 Syrian, Play to end of
 * Verse from v1 w1: 98:1 MIZ:MO83WR? = (mark 4 `'<326,147>`), 103:1 and 144:1 L:/DFWI63D05? = (5, `'<326>`, `'<489>`), 28:1
 * L:/DFWI83D = (5, `'<489>`), 34:1 L:/DFWI81D = (8, `'<245>`), with no `?`; b53-5c 146:1 and 72:1 (marks 6, 5), the
 * chapter Plays m461-psalm146 and m506-ps72. Not mid-call: the whole-book calls sing no such note at 146:1 (ps-book5),
 * 72:1 (ps-book2), 98:1 and 103:1 (m506-book4). Not after a longer first stich: 1:1, 65:1, 106:1, 148:1, 150:1 (a bare
 * `=` as word 3) open their calls with no such note (ps-book1, b53-4, m506-ps106, m506-ps148, m5-3). 34 verses of Psalms
 * have the one-word stich. Word indices are unchanged (the `=` word keeps no tokens), as in K1.
 */
export function joinEmptyStich(words: Token[][]): Token[][] {
  const bare = (w: Token[] | undefined) => !!w && w.length === 1 && w[0].t === 'gap'; // a bare `=` word (tokenize: gap)
  const letters = (w: Token[] | undefined) => !!w && w.some((t) => t.t === 'letter');
  if (!letters(words[0]) || !bare(words[1]) || !letters(words[2]) || words[2][0]?.t === 'delim') return words;
  const out = words.map((w) => [...w]);
  out[2] = [{ t: 'delim', lead: true } as Token, ...out[2]];
  out[1] = [];
  return out;
}

/**
 * R-INVNUN-LEAD (reference b180 1, golden b180-1-bhaalotcha-triennial-3-cm): in the first verse of a speak() call (the
 * reading's first verse: readerChant builds the call from every part, as R-PSALM-EMPTY-SYL's), an inverted nun written
 * as the verse's first word (`N]8`, Num 10:35, the data's only one there) is sung: a note of its own with no vowel and
 * the coda N, stressed as a word of its own, `[<0,hz>'<ms,hz>N <0,hz> ]`. It is the next word's first syllable, an
 * upbeat of its first unit, and lent to it as R-PSALM-EMPTY-SYL's bare `=` is (word indices unchanged; the nun word
 * keeps no tokens). Golden b180-1 (B'ha'alotcha "Shabbat Triennial year 3", Common Melody, Rishon NUM10:35-11:9, Play
 * from w1): mark 0 `[<0,138>'<326,138>N <0,138> ]`, then WA/Y:HI91Y `V AH<326,138>Y | H 'IY<245,185>-` …, every later
 * mark one on (3410 marks, 47 B more than without it). Not mid-call: Num 10:35 inside a call sings nothing for it
 * (b109-1 Annual Shabbat, b168-4 Triennial year 1, both Plays from w1 of the reading's first tab), nor at the start
 * of a later tab of the call (b2-3, Annual Shishi NUM10:35-11:29, marks from 4512). Not after the verse's last word:
 * Num 10:36's closing `N]8` (after the sof pasuq, no word after it) sings nothing, also in b180-1. UNVERIFIED: a Play
 * from a word of the reading's first verse (lent as R-PSALM-EMPTY-SYL's; no capture starts there).
 */
export const INVNUN_LEAD = { on: true };
export function joinInvertedNun(words: Token[][]): Token[][] {
  const nun = (w: Token[] | undefined) => !!w && w.length === 1 && w[0].t === 'invertedNun';
  if (!nun(words[0]) || !words[1]?.some((t) => t.t === 'letter') || words[1][0]?.t === 'delim') return words;
  const out = words.map((w) => [...w]);
  out[1] = [{ t: 'delim', lead: true, nun: true } as Token, ...out[1]];
  out[0] = [];
  return out;
}

/**
 * R-MAQAF-SPACE (reference b36): a word written with a maqaf and then a space (Ps 68:13 W./N:WAT- 11=B.A81YIT; in the
 * readings only this one and 2Ki 5:18 YIS:LAX-, which a ketiv follows and no golden sings) is sung as the next word's
 * first sub-word, its syllables that word's upbeats, but stressed as a word of its own on its last syllable: golden
 * b36-3 Ps 68:13 `U<326,174> N | V 'AH<326,174> T | B 'AH<652,165>` (marks 414–416; we sang nothing for it, two marks
 * short). Word indices are unchanged (the joined word keeps none of its tokens), as in K1. One case.
 */
/**
 * R-KETIV-MAQAF-LEAD (references b106 3, b111c; tt-1t1x): a ketiv with no qere, written with a maqaf and then a space (2Ki
 * 5:18 YIS:LAX- *NF)- Y:HWF71H, the data's only one; the text pane draws it small, red and raised), is joined to the
 * next word as R-MAQAF-SPACE joins a read word: it is that word's first syllable, stressed as a word of its own. It is
 * not read, so the syllable has no phonemes (`[<0,hz>'<ms,hz><0,hz> ]`, the note R-PSALM-EMPTY-SYL's bare `=` sings),
 * and it brings no syllable of its own to the count: the joined word keeps the next word's OWN number of syllables, the
 * empty syllable takes the first place, the word's syllables move one place on and its last one is not sung. The
 * word's accent then sings on the last syllable left. Goldens (the same word in four calls): b106-3 (Tazria haftarah,
 * Common Melody, marks 1542-1545) `'<326,165> | AL A1<326,165> | D O<326,196>- | O<489,165>`, the MERCHA's two notes on
 * DO and no `N 'AH Y`; b111c-1 and -3 (the verse alone and after 5:17, the reading's last verse, Common Melody)
 * `'<326,220> | AL A1 | D O<326,293>`; b111c-2 (Spiro) `'<326,185> | AL A1 | D O<652,247>`. The next word's upbeats are
 * then compressed after the MERCHA as after any conjunctive (A6: `L AX<82> | AH<245>V | DD AX<82>`; we sang no MERCHA
 * and 326). The word before the ketiv, YIS:LAX- (a maqaf, a space, no accent), is sung by no golden: it is followed by a
 * ketiv, so R-MAQAF-SPACE does not join it, and it has no unit of its own. Ruth 3:12 *)IM, the data's other ketiv with
 * no qere, has no maqaf and sings nothing (golden m5-6-ruth). Word indices are unchanged (the ketiv word keeps its
 * tokens and no syllables). UNVERIFIED (one word): a ketiv of more than one syllable, a next word that is not the
 * divine name, and a Play from the word (the empty note is lent as R-PSALM-EMPTY-SYL's is). docs/EXCEPTIONS.md E40.
 */
export const KETIV_MAQAF_LEAD = { on: true };
/** R-KETIV-MAQAF-LEAD: is words[i] such a ketiv (a `*` word with no accent that ends in a maqaf, no qere after it)? */
const ketivLeadAt = (words: Token[][], i: number): boolean => {
  const w = words[i], next = words[i + 1];
  if (!KETIV_MAQAF_LEAD.on || !next || !(w[0]?.t === 'kq' && w[0].kind === 'ketiv')) return false;
  if (w[w.length - 1]?.t !== 'maqaf' || w[w.length - 2]?.t !== 'letter') return false;
  if (!next.some((t) => t.t === 'letter') || next[0]?.t === 'kq') return false;
  return !w.some((t) => t.t === 'letter' && t.marks.some((m) => m.kind === 'accent'));
};
/**
 * A verse's words as the melody engine sings them (prepareVerses' joins, without the call-start R-PSALM-EMPTY-SYL that
 * only speak() applies), for the staff's lyric functions (translit, Hebrew under music, tropes on the transliteration):
 * K1's read prefix, R-MAQAF-SPACE's word joined to the next (the joined-away word keeps no tokens, the next one has its
 * syllables first: tt-nsl4, Ps 68:13 threw "translit: no syllable 2 of word 6"), and the words R-KETIV-MAQAF-LEAD
 * leads with an empty syllable (`ketivLead`; their tokens here are their own, without the engine's lead delim, so the
 * caller shifts the word's own syllables with ketivLeadShift).
 */
export function sungWords(text: string): { words: Token[][]; ketivLead: Set<number> } {
  const own = joinKetivPrefixes(tokenizeVerse(text));
  const { words, ketivLead } = joinMaqafWords(own);
  return { words: words.map((w, i) => (ketivLead.has(i) ? own[i] : w)), ketivLead };
}
/** A word's own per-syllable values as R-KETIV-MAQAF-LEAD sings them: `empty` first, the word's own moved one place
 *  on, its last left out (the count stays the word's own). */
export const ketivLeadShift = <T,>(own: T[], empty: T): T[] => (own.length ? [empty, ...own.slice(0, -1)] : own);
export function joinMaqafWords(words: Token[][]): { words: Token[][]; joined: Set<number>; ketivLead: Set<number> } {
  const out = words.map((w) => [...w]);
  const joined = new Set<number>(), ketivLead = new Set<number>();
  for (let i = 0; i + 1 < out.length; i++) {
    const w = out[i];
    if (w[w.length - 1]?.t !== 'maqaf' || w[w.length - 2]?.t !== 'letter') continue;
    if (!out[i + 1].some((t) => t.t === 'letter') || out[i + 1][0]?.t === 'kq') continue;
    if (w.some((t) => t.t === 'letter' && t.marks.some((m) => m.kind === 'accent'))) continue;
    if (ketivLeadAt(out, i)) {
      out[i + 1] = [{ t: 'delim', lead: true } as Token, ...out[i + 1]];
      ketivLead.add(i + 1);
      continue;
    }
    out[i + 1] = [...w, ...out[i + 1]];
    out[i] = [];
    joined.add(i + 1);
  }
  return { words: out, joined, ketivLead };
}

export type UnitFlags ={ endOfAliyah: boolean; endOfBook: boolean; endOfChapter: boolean; attribs: string[];
  /** END_OF_CHAPTER only by R-EOC-CARRY (a chapter's first unit), not in a chapter's closing extent */ eocCarry?: boolean;
  /** END_OF_BOOK only by B2's carry (the next part's opening clause), not in the book's closing extent */ eobCarry?: boolean };
export type TropeUnit = {
  /** index into the verse list given to tropeUnits */ v: number;
  verse: VerseRef; word: number; tok: number; code: string;
  /** tropedef trope name (melody look-up) */ name: string;
  /** index into the word's syllables of the syllable that carries the unit's melody */ stressSyl: number;
  /** [first, last] syllables of the word this unit owns */ syllables: [number, number];
  disjunctive: boolean; beforePesik: boolean;
  /** the governing disjunctive's name (the next disjunctive at or after the unit, in the verse) */ groupHead: string;
  /** the enclosing clause: the next disjunctive after the unit's group head ('' at the verse end). TROPE_GROUP matches
   *  groupHead or outerHead: TIPCHA before SILLUQ is in SOF_PASUK; a MUNACH in a PASHTA clause before ZAKEF_KATON is
   *  in ZAKEF_KATON (E1, golden m5-2 Esther; docs/M5-HAFTARAH.md). */
  outerHead: string;
  group: number;
  /** other units on the same word */ onOneWord: boolean;
  /** a rest after this conjunctive unit (R-TARCHA: the MUNACH between a Tehillim tarcha and the SILLUQ); '' = none */ rest?: string;
  /** R-PESIK-WORD: a paseq that is no unit's follows this conjunctive: the units on either side see PESIK, not each other */ pesik?: true;
  /** R-BB-ZARKA-TWICE: a zarqa written twice on its word (82 … 02): one unit, but two positions for BEFORE_BEFORE and
   *  AFTER_AFTER (context.ts unitView) */ twice?: true;
  /** R-PESIK-AFTER (Tehillim): this unit is a legarmeh; the next unit sees PESIK, not its name nor a disjunctive */ pesikAfter?: true;
  flags: UnitFlags;
};

/**
 * Disjunctive (group-heading, rest-taking) melody names. UNVERIFIED (R-CTX GRP): the app's iTropeGroup is untraced;
 * this is the grammatical set. TELISHA_KETANA and DOUBLE_PASHTA are not heads (golden: no rest after them; the
 * PASHTA after a DOUBLE_PASHTA on the same word heads the group).
 */
export const DISJUNCTIVE: ReadonlySet<string> = new Set([
  'SILLUQ', 'ETNACHTA', 'SEGOL', 'SHALSHELET', 'ZAKEF_KATON', 'ZAKEF_GADOL', 'TIPCHA', 'REVIA', 'ZARKA', 'PASHTA',
  'YETIV', 'TEVIR', 'GERESH', 'AZLA', 'GERSHAYIM', 'PAZER', 'KARNEI_FARAH', 'TELISHA_GEDOLA', 'DECHI', 'OLEH', 'ILLUY',
]);

/**
 * Tehillim: names that are disjunctive in the prose accents but sung as conjunctives (no rest, head no group).
 * TIPCHA is the tarcha (R-TARCHA). R-ILLUY: 64 (illuy). R-SHALSHELET-PSALM: 65 without a paseq (shalshelet ketannah;
 * with a paseq the unit is a disjunctive by beforePesik). OLEH: the oleh of oleh ve-yored (R-OLEH-YORED: the yored
 * after it is the disjunctive). Golden m506 (Sephardic - Syrian): no rest after 64 (93:5 NE)EM:N64W., 94:22, 148:4,
 * 148:13 …), after 72:3 HFRI65YM, or after an oleh on its own word (97:10 &IN:)60W. RF71(, 102:3 CA60R L/I71Y).
 * ZARKA (02, tsinnor) is NOT here: it takes no rest (rests.ts) but stays a disjunctive for A6 (90:1 L:/MO$E93H after
 * T.:PIL.FH02 sings `L AX<122>`, uncompressed).
 */
const TEHILLIM_CONJUNCTIVE: ReadonlySet<string> = new Set(['TIPCHA', 'ILLUY', 'SHALSHELET', 'OLEH']);

/** A disjunctive melody name, or a blessing melody code followed by a rest (tropeNames.ts melodyCodeRest). */
export const isDisjunctive = (name: string): boolean => DISJUNCTIVE.has(name) || (isMelodyCode(name) && melodyCodeRest(name) !== null);

/** Accent rank for the clause hierarchy (1 emperor … 4 count). UNVERIFIED beyond the m5-2 Esther cases (E1). */
const RANK: Readonly<Record<string, number>> = {
  SILLUQ: 1, ETNACHTA: 1, SEGOL: 2, SHALSHELET: 2, ZAKEF_KATON: 2, ZAKEF_GADOL: 2, TIPCHA: 2,
  REVIA: 3, ZARKA: 3, PASHTA: 3, YETIV: 3, TEVIR: 3, DECHI: 3, OLEH: 2, ILLUY: 3,
  GERESH: 4, AZLA: 4, GERSHAYIM: 4, PAZER: 4, KARNEI_FARAH: 4, TELISHA_GEDOLA: 4,
};

/**
 * R-GROUP-NEXT-HEAD (reference b111 4): a head's outer head (TROPE_GROUP's second chance, E1) is a later head of a higher
 * rank only if no head of its OWN rank comes first: a second rank-3 head in between closes the search, with no outer
 * head. Golden b111-4 (Rosh Hashanah Day 1 haftarah, "Ashkenazic - Schubert") 1Sa 1:22 (A74D YIG.FM"70L HA/N.A33(AR03
 * WA/H:ABI)OTI81Y/W W:/NIR:)FH03 ... Y:HWF80H: the MUNACH on (AD, in the PASHTA clause of HA/N.A(AR, sings MUNACH DEFAULT
 * `^g8 g8 f10 g10 a8 g4` (`'AH<326,220> <326,196> <326,220> <326,247> <652,220>D`, marks 1333-1337), not MUNACH
 * TROPE_GROUP="ZAKEF_KATON" `^g8 g12 f12 g12 a12 g12` (ours `<245>` x 5): a REVIA and a PASHTA stand between that PASHTA
 * and the ZAKEF_KATON. E1's evidence (Esther: a PASHTA right before its ZAKEF_KATON) keeps its outer head. Lower-rank
 * heads in between (rank 4) do not close the search (UNVERIFIED: no capture has one there). Reach (every verse, every
 * style, single-verse calls, rule on vs off: 2026-12-12): 651 verses change an outer head, 16 change a sung note (1Sa 1:22,
 * Gen 11:6, 20:6, Exo 11:1, Num 22:5, Deu 12:11, Jdg 4:14, 2Ki 4:13, 7:13, Jer 9:11, 31:14, 31:31, Eze 28:2, 36:7, Qoh
 * 3:22, 9:11), most of them in about 15 styles.
 */
export const OUTER_NEXT_HEAD = { on: true };
/**
 * R-GROUP-NEXT-SAME (reference b118 2): R-GROUP-NEXT-HEAD's closing head must be a DIFFERENT accent of the same rank. The same
 * accent repeated (a PASHTA clause, then another PASHTA, then the ZAKEF_KATON) does not close the search: the first
 * PASHTA's outer head is still the ZAKEF_KATON. Golden b118-2 (Vayeira "Shabbat Triennial year 2", "Ashkenazic -
 * Rosowsky") Gen 20:6 G.A74M )FNOKI70Y YFDA33(:T.IY03 K.I70Y B:/TFM-L:BF35B/:KF03 ... Z.O80)T: the MUNACH on G.A74M sings
 * MUNACH TROPE_GROUP="ZAKEF_KATON" `^C8 C10 a10 C10` (`GG 'AH<326,277> | 'AH<326,233> | 'AH<326,277>M`, marks 2487-2489),
 * not MUNACH DEFAULT `^f8 a8 g8` (ours `<326,233> | <326,207>`, one mark short). 1Sa 1:22 (b111 4), where the head in
 * between is a REVIA, keeps R-GROUP-NEXT-HEAD. Reach (a units scan of every verse outside Psalms): exactly the 15
 * PASHTA-PASHTA verses of R-GROUP-NEXT-HEAD's sung reach (Gen 11:6, 20:6, Exo 11:1, Num 22:5, Deu 12:11, Jdg 4:14, 2Ki
 * 4:13, 7:13, Jer 9:11, 31:14, 31:31, Eze 28:2, 36:7, Qoh 3:22, 9:11) go back to the outer head; a "two heads close"
 * variant would also move 26 verses with one YETIV, ZARKA or TEVIR in between (not taken: no capture asks for it).
 */
export const OUTER_NEXT_SAME = { on: true };

/** R-PESIK-CONJ-ALL-BOOKS on/off (a test turns it off for its red). */
export const PESIK_CONJ_ALL_BOOKS = { on: true };
/**
 * R-EOB-CARRY-FIRST (reference b135-4, golden b135-4-pkudei-2046-triennial-2): B2's carried END_OF_BOOK reaches only the first
 * unit of the part after a book's end. P'kudei "Shabbat Triennial year 2" (Common Melody) ends Sh'vi'i at Exo 40:38 and
 * opens the Maftir at 40:34 WA/Y:KA71S HE/(FNF73N: the MERCHA sings END_OF_BOOK (V AH 174 | CZ 'AH 207, one note; Sh'vi'i's
 * plain 40:34 sings 138 | 207 174), the TIPCHA after it sings plain (N 'AH 233 | 'AH 207, marks 2902-2903), not the
 * END_OF_BOOK TIPCHA 207 233 207 174 185 174 138 that B2's old extent (up to the first disjunctive other than TIPCHA/
 * SILLUQ) gave it: 5 marks and 170 bytes more. m16-c's Gen 1:1 B.:]5/R")$I73YT, B2's evidence, is a first unit (a TIPCHA),
 * so it keeps the carry. UNVERIFIED: a part opening with two conjunctives before its first disjunctive (only the first
 * would carry; the same reading of the original, the carry spent on the first word, fits both captures).
 */
export const EOB_CARRY_FIRST = { on: true };

export type UnitOpts = {
  styleTropes: ReadonlySet<string>;
  /** index (into verses) of the verse that ends the part: its final phrase gets END_OF_ALIYAH */ endOfAliyahVerse?: number;
  /** R-EOA-KQ-BACK (core/speak/sections.ts): another verse whose final phrase gets END_OF_ALIYAH (the one before) */ endOfAliyahPrevVerse?: number;
  /**
   * index (into verses) of the verse that ends its book: its final phrase (the END_OF_ALIYAH extent) gets END_OF_BOOK
   * INSTEAD of END_OF_ALIYAH (B1, golden m16-b Vaychi Gen 50:26 and m16-c Simchat Torah Deut 34:12; docs/M5-GATES.md)
   */ endOfBookVerse?: number;
  /**
   * the part before this one ended its book: END_OF_BOOK stays on for this part's first verse up to (not including)
   * its first disjunctive other than TIPCHA/SILLUQ (B2, golden m16-c Gen 1:1 B'reisheet after Deut 34:12).
   * UNVERIFIED (R-EOB-CARRY): a Simchat-Torah-only "festive opening" rule would fit m16-c as well; b135-4 (a Maftir after
   * the end of Exodus) is the second case. R-EOB-CARRY-FIRST (reference b135-4): the carry reaches the part's FIRST unit only.
   */ carryEndOfBook?: boolean;
  /** indices (into verses) of verses that end their chapter: END_OF_CHAPTER on the same extent as END_OF_ALIYAH
   *  (E2, golden m5-2 Esther, docs/M5-HAFTARAH.md) */ endOfChapterVerses?: ReadonlySet<number>;
  /** indices (into verses) of verses that open a chapter after the book's first (R-EOC-CARRY): END_OF_CHAPTER carries
   *  onto their first unit */ chapterStartVerses?: ReadonlySet<number>;
  tehillim?: boolean;
  /** events.ts MelodyOpts.phraseEnds: a row without sof pasuq (00) still has a silluq (the tutor's phrases) */ phraseEnds?: PhraseEnds;
  /** MELODY ATTRIB overrides, already resolved to (verse index, 0-based word) → attrib names */ attribs?: (v: number, word: number) => string[];
};

type Raw = { word: number; tok: number; code: string; syl: number; /** R-BB-ZARKA-TWICE: its 82 companion was dropped */ twice?: true };

const letterAccents = (tokens: Token[]): Array<{ tok: number; code: string }> => {
  const out: Array<{ tok: number; code: string }> = [];
  tokens.forEach((t, i) => { if (t.t === 'letter') for (const m of t.marks) if (m.kind === 'accent') out.push({ tok: i, code: m.code }); });
  return out;
};
const sylOfTok = (syls: Syllable[], tok: number): number => {
  for (let i = 0; i < syls.length; i++) if (tok >= syls[i].letters[0] && tok <= syls[i].letters[1]) return i;
  // a letter before the first syllable's range cannot happen (leading letters join syllable 0); after the last → last
  return tok < (syls[0]?.letters[0] ?? 0) ? 0 : syls.length - 1;
};

/**
 * The trope accents of one word, each with the syllable that carries its melody (R-UNIT):
 * - meteg/companions/puncta/sof pasuq/paseq are not units (NOT_A_UNIT); `75` only as the verse's silluq (the last
 *   75 of the verse-final word, S3); `82` before `02` is zarqa's companion.
 * - a pre/postpositive accent takes the syllable the syllabifier stressed for it (its companion's, or the last
 *   vowel). Exception: `03` after `33` (double pashta) sits on its own letter's syllable: DOUBLE_PASHTA on 33's
 *   syllable, then PASHTA on the last (golden 1:2 TO33HW.03: C on TO, a on HU).
 * - every other accent takes the syllable holding its letter, including the secondary munach of 74…80 (S4; golden
 *   W./L:/MO74W(:ADI80YM: munach's f g a on MO, zakef's on DI).
 */
export function wordUnits(w: WordIn, word: number, isLastWord: boolean): { units: Raw[]; beforePesik: boolean; legarmehHint?: '+' | '-' } {
  // R-KADMA-PESIK-LETTER: `6305` written with no separator (63 and 05 on one letter; only Ps 32:8 )A&:K.I75YL/:KF6305
  // and 36:7 CID:QF75T/:KF6305]3 in the data) is a MUNACH and no paseq. Golden ps-book1 32:8 and 36:7, and the b9
  // Play-to-end-of-Verse capture of 32:8 (marks 284–316): `AH S | K IY | L AX | CZ 'AH<652,165>`, the Syrian MUNACH
  // DEFAULT `^d8 e4`, and no rest; the original's status bar names the word "MUNACH" (b9 README). `63=05` and `63W05`
  // stay KADMA + paseq (BEFORE=PESIK, rest e: 74:2, 75:2, 77:19, 79:13).
  const kpl = /6305/.test(w.raw), mgl = mugrashLetter(w.tokens);
  const acc = letterAccents(w.tokens).flatMap((a, k, all) => (!kpl ? [a]
    : a.code === '63' && all[k + 1]?.code === '05' && all[k + 1].tok === a.tok ? [{ ...a, code: '74' }]
    : a.code === '05' && all[k - 1]?.code === '63' && all[k - 1].tok === a.tok ? [] : [a]))
    // R-MUGRASH-LETTER (tokenize.ts mugrashLetter): 11 and 81 (or 71, b53 5d) on one letter without `=`: a MUNACH
    .flatMap((a) => (a.tok !== mgl ? [a] : MUGRASH_PAIRED.has(a.code) ? [{ ...a, code: '74' }] : a.code === '11' ? [] : [a]));
  const codes = acc.map((a) => a.code);
  const beforePesik = codes.includes('05');
  // S3 (stress.ts silluqIndex): with no 75 in the verse-final word, its last 95/35 is the silluq. Golden m506 Ps 95:9
  // PF(:FL/I95Y00 and Ps 148:12 (IM-N:(FRI95YM00: the word is sung (as SILLUQ, closing rest) rather than dropped.
  // A blessing line's word (melody codes, tt-6jb) has no silluq: its 35/95 is the stress companion (stress.ts).
  const silluqAt = !isLastWord || codes.some(isMelodyCode) ? -1 : codes.includes('75') ? Math.max(codes.lastIndexOf('75'), codes.lastIndexOf('95'), codes.lastIndexOf('35')) // S3b: a 95 (R-SILLUQ-METEG-AFTER: or 35) after the 75
    : !silluqByMeteg(codes) ? -1 : Math.max(codes.lastIndexOf('95'), codes.lastIndexOf('35')); // R-SILLUQ-35-ALONE
  const units: Raw[] = [];
  const used = new Set<number>();
  acc.forEach((a, k) => {
    if (k === silluqAt && a.code !== '75') { units.push({ word, tok: a.tok, code: '75', syl: sylOfTok(w.syllables, a.tok) }); used.add(units[units.length - 1].syl); return; }
    if (NOT_A_UNIT.has(a.code)) return;
    if (a.code === '75' && k !== silluqAt) return;
    if (a.code === '82' && codes.includes('02')) return;
    // R-DOUBLE-PASHTA-THIRD (reference b40, UNVERIFIED: one word): the 03 of a double pashta (33 … 03) on a word that has a
    // unit before the 33 is not a unit: the DOUBLE_PASHTA is the word's last unit (it owns the post-tonic syllables, a
    // single main note copied, A3) and, not a disjunctive, takes no rest. Golden b40-1 Song 1:12 (AD-$E70/HA/M.E33LEK:03
    // `M 'EH<489,311> | L EH<326,311> CZ` and no rest (marks 508–509); with the 03 sung (PASHTA AFTER=DOUBLE_PASHTA b6)
    // it was `L EH<489>` and JH<245>. A plain 33 … 03 word sings both (b40-2 Qoh 1:8 (A33YIN03 `Y IY<489,311>N`, rest
    // JH<245>, marks 315–317). Song 1:12 is the data's only 33 + 03 word with another accent (readings.jsonl).
    if (a.code === '03' && codes.includes('33') && units.some((u) => u.code !== '33' && u.tok < acc[codes.indexOf('33')].tok)) return;
    let syl = sylOfTok(w.syllables, a.tok);
    // A blessing melody code sings on its own letter's syllable even where the stress (`'`) is elsewhere (B-S1, golden
    // m591-torah-blessing-before mark 72–73 W:NF35TANV21: V21's upbeat d on V: and N 'AH, its f on TAN).
    // B-S2: a phrase-final code (V:nn) sings on the stressed syllable (35/95, PR1) and the syllables after it are
    // post-tonic (A2: a falling last note moves there, Round(d × 5/4)). Golden b5-hy8-H18P marks 74-75 WFCE95DEQV:22
    // `T S 'EH<326,185>` `D EH<652,155>K` (V:22 ^e8 f8 d3), 138-139 )F95T.FHV:42, 194-195 B:YFM"95YNW.V:61, 214-215
    // B.:BFNE95YHFV:67 (tt-hy8). Not for the codes without `:` (ME95LEK:V05 sings its b- on LEK in the same capture).
    if (a.code.startsWith('V:')) {
      const s = w.syllables.findIndex((x) => x.stressed);
      if (s >= 0) syl = s;
    }
    const prepost = PREPOSITIVE.has(a.code) || POSTPOSITIVE.has(a.code);
    if (prepost && !(a.code === '03' && codes.includes('33'))) {
      const s = w.syllables.findIndex((x, i) => x.stressed && x.accent === a.code && !used.has(i));
      if (s >= 0) syl = s;
    }
    used.add(syl);
    units.push({ word, tok: a.tok, code: a.code, syl, ...(a.code === '02' && codes.includes('82') ? { twice: true as const } : {}) });
  });
  // Two units on one syllable: a prepositive accent (written on the first letter) is sung after the other one.
  // Golden 5:29 14ZE62H (telisha gedola + gershayim on a monosyllable): GERSHAYIM's notes, then TELISHA_GEDOLA's.
  // UNVERIFIED (R-UNIT ORD): 1 case.
  const pre = (c: string) => (PREPOSITIVE.has(c) ? 1 : 0);
  units.sort((x, y) => x.syl - y.syl || pre(x.code) - pre(y.code) || x.tok - y.tok);
  // R-LEGARMEH-HINT (tropeNames.ts legarmehName): the data's `]+` or `]-` written after the paseq
  const hint = beforePesik ? /05\](\+|-)/.exec(w.raw)?.[1] as '+' | '-' | undefined : undefined;
  return { units, beforePesik, ...(hint ? { legarmehHint: hint } : {}) };
}

/** All trope units of the verses, in reading order, with names, groups and flags. */
export function tropeUnits(verses: VerseIn[], opts: UnitOpts): TropeUnit[] {
  const out: TropeUnit[] = [];
  let groupBase = 0;
  const disj = (name: string) => isDisjunctive(name) && !(opts.tehillim && TEHILLIM_CONJUNCTIVE.has(name));
  verses.forEach((vin, v) => {
    // S5: in a reading, a verse with no sof pasuq (00) has no silluq: its last word's 75 is not a unit (the Decalogue's
    // upper accentuation; golden m663-4 Deut 5:9 L:/&O75N:)/F92Y sings REVIA alone, its upbeats on L: SO N:, marks
    // 4494–4497 at 138 Hz, SO unstressed and N: vocal; reference msg 50669). The tutor's phrases (phraseEnds) keep it.
    const lastWord = endsVerse(vin.words.map((w) => w.tokens), phraseEndAt(opts.phraseEnds, vin.ref)) ? vin.words.map((w) => w.syllables.length > 0).lastIndexOf(true) : -1;
    type Pre = Raw & { beforePesik: boolean; legarmehHint?: '+' | '-'; owned: [number, number]; base: string | null; nOnWord: number };
    const pre: Pre[] = [];
    vin.words.forEach((w, wi) => {
      if (!w.syllables.length) return;
      // S5: a word with a sof pasuq inside the row (the lower accentuation's `00]L`) has its silluq too (golden m663-4
      // Deut 5:17 T.,IR:CF75X00]L, marks 4997–5000)
      const { units, beforePesik, legarmehHint } = wordUnits(w, wi, wi === lastWord || endsVerse([w.tokens]));
      // P3: MUGRASH (11, Psalms) has no melody of its own: it owns no syllable, and the unit after it on the word owns
      // from where it would have started (golden m5-3 Psalm 150:1 11HA95L:L81W./HW.: REVIA AFTER=MUGRASH sings its
      // upbeat on HA and L:, `H AH<326> | L AX<122> | L 'U<652> | H U<326>`).
      const marker = (k: number) => units[k].code === '11' && k < units.length - 1;
      let from = 0;
      units.forEach((u, k) => {
        const first = from;
        from = marker(k) ? first : u.syl + 1;
        const last = marker(k) ? first - 1 : k === units.length - 1 ? w.syllables.length - 1 : u.syl;
        const base = melodyBaseName(u.code, { onLastSyllable: u.syl === w.syllables.length - 1, tehillim: opts.tehillim });
        const last1 = k === units.length - 1;
        pre.push({ ...u, beforePesik: beforePesik && last1, legarmehHint: last1 ? legarmehHint : undefined, owned: [first, last], base, nOnWord: units.length });
      });
    });
    // R-TARCHA (Tehillim): 73 is tarcha, a conjunctive (disj above: no rest of its own, heads no group). Before
    // MUNACH + SILLUQ the MUNACH closes the tarcha's group with an s rest (163), though it stays a conjunctive for its
    // neighbours (the SILLUQ after it sings AFTER=MUNACH AFTER_AFTER=TIPCHA, not AFTER=DISJUNCTIVE); the tarcha, out of
    // SILLUQ's group, sings DEFAULT `^d8 d8`. Before MERCHA + SILLUQ there is no rest and the tarcha is in the SOF_PASUK
    // group (`^d4 d4`). Golden m461-psalm146 146:2, 146:6, 146:9 (73 74 75) and 146:3 (73 71 75); m506 41:7, 91:4 ….
    // On ONE word (73 then 74: 72:4 WI73/YDAK."74), 93:2 M"73/(OWLF74M, 94:6, 104:23, 105:9) the MUNACH still closes
    // the tarcha's group (DEFAULT `^d8 d8`, golden `M EY<326>`) but takes no rest (golden m506-ps72, m506-book4).
    const tarchaMunach = new Set(pre.flatMap((p, i) => (opts.tehillim && p.base === 'MUNACH' && pre[i - 1]?.base === 'TIPCHA'
      && pre[i + 1]?.base === 'SILLUQ' ? [i] : [])));
    // R-OLEH-YORED (Tehillim): oleh ve-yored, an OLEH (60) and then a MERCHA (71, the style's MERCHA AFTER=OLEH is="Yored"),
    // on one word or on two, is one disjunctive: the yored heads the group and its word rests q (652). Golden m506-book4
    // 90:1 )I75Y$-HF/):ELO60HI71YM `L O<326,174> | H 'IY<652,147> M`, then `[JH<652,>-]`; 72:19, 92:12, 101:1 …; on two
    // words 97:10 &IN:)60W. RF71( (no rest after the oleh, `R 'AH<652>` then q), 102:3 CA60R L/I71Y.
    const yored = new Set(pre.flatMap((p, i) => (opts.tehillim && p.base === 'MERCHA' && pre[i - 1]?.base === 'OLEH' ? [i] : [])));
    // R-PESIK-WORD (Tehillim): a paseq word with two accents. An azla legarmeh after a conjunctive on its word (70/71 +
    // 63 + 05) rests s (163), not e (golden ps-book1 2:2 YI71T:]+YAC.:B63W.05, 5:11, 9:17 NO70WDA63(05, 18:16, 31:12;
    // ps-book3 87:5; m506 106:48), and the word heads its own group: the MERCHA before the KADMA sings DEFAULT
    // `^d8 e8`, not TROPE_GROUP=REVIA (2:2 `Y IY<326,165>`, 5:11, 87:5). A tzinnorit + mercha with a paseq (82 + 71 +
    // 05, amen v'amen) is a conjunctive and a paseq that is no unit's: no rest, the MERCHA sings DEFAULT (the paseq,
    // not the SILLUQ, is next), and the SILLUQ after it DEFAULT with A6 (golden 41:14, 72:19, 89:53 )F82M"71N05
    // W:/)FM"75N00, 5:7 Y:TF82("71B05, 10:3, 40:16 HE82)F71X05). 64 + 63 + 05 (4 in Psalms) is not captured.
    const pesikWord = (i: number) => !!opts.tehillim && pre[i].beforePesik && pre[i].nOnWord > 1;
    // R-PESIK-CONJ (reference b36): so is a mehuppakh + munach with a paseq (70 + 74 + 05): golden b36-3 Ps 68:21
    // HF70/)"74L05 `H AH | JH 'EY<652> L` and no rest (marks 674–676; ours rested e). Every paseq word whose last unit is
    // a MERCHA or MUNACH after another unit on the word: 82 + 71 (above) and 70 + 74 (68:21, the data's only one).
    // R-PESIK-CONJ-ALL-BOOKS (reference b93 1; widens R-PESIK-CONJ past Tehillim): the same in every book. Golden b93-1
    // (Moroccan (Idelsohn), Sh'mini "Shabbat") Lev 10:12 W:/)EL-)I63YTFMF71R05? B.FNFY/W02 (kadma + mercha + paseq):
    // `M 'AH<326,233>- 'AH<326,220>R` and straight on to `B AH<326,220>` (marks 1790-1792), no rest (ours rested e).
    // The prose data's only other such word is Neh 8:7 W:/$"R"71B:YF74H05]3 (in no catalogue reading).
    const pesikConj = (i: number) => (pesikWord(i) || (PESIK_CONJ_ALL_BOOKS.on && pre[i].beforePesik && pre[i].nOnWord > 1))
      && (pre[i].base === 'MERCHA' || pre[i].base === 'MUNACH') && pre[i - 1]?.word === pre[i].word;
    // R-AZLA-LEGARMEH (reference b48; R-PESIK-WORD widened): an azla legarmeh heads its group alone on its word too (63 … 05):
    // the MERCHA before it sings DEFAULT `^d8 e8`, not TROPE_GROUP=REVIA. Golden ps-book5 117:2 K.I71Y GF82BA70R
    // (FL"63Y/NW.05 and 143:3 K.I71Y RF82DA70P )OWY"63B05 `K 'IY<326,165>`, 137:1 (A71L NAH:ARO63WT05 `'AH<326,165> L`.
    // Every legarmeh widened (a MUNACH … 05 heading too) is red in 7 verses of Books 1, 3 and 5 (5:2, 20:7, 35:21, 74:18,
    // 86:8, 119:52, 143:9): the azla's only.
    const azlaLegarmeh = (i: number) => !!opts.tehillim && pre[i].beforePesik && pre[i].base === 'KADMA' && !pesikConj(i);
    // R-TZINNORIT-HEAD (reference b48; was R-GROUP-PSALM, pinned): a tzinnorit (82) alone on its word heads a group (it stays a
    // conjunctive for rests and A6): a MERCHA before it sings DEFAULT `^d8 e8`, not TROPE_GROUP=REVIA. Golden ps-book1
    // 31:22 K.I71Y HIP:LI82Y) `K 'IY<326,165>` and ps-book2 66:20 ):A$E71R LO75)-H"SI82YR `SH 'EH<326,165> R`.
    const loneTzinnorit = (i: number) => !!opts.tehillim && pre[i].base === 'TZINNORIT' && pre[i].nOnWord === 1;
    const isHead = (i: number) => (pre[i].base !== null && disj(pre[i].base!)) || tarchaMunach.has(i) || yored.has(i)
      || (pesikWord(i) && !pesikConj(i)) || azlaLegarmeh(i) || loneTzinnorit(i);
    // Groups: a unit belongs to the group of the next disjunctive at or after it (webapp-live-checks #5).
    const heads: string[] = new Array(pre.length).fill('');
    const groups: number[] = new Array(pre.length).fill(0);
    const nHeads = pre.filter((p, i) => isHead(i)).length;
    let head = '', seen = 0;
    for (let i = pre.length - 1; i >= 0; i--) {
      const p = pre[i];
      if (isHead(i)) { head = p.base ?? ''; seen++; }
      heads[i] = head;
      groups[i] = groupBase + nHeads - seen;
    }
    // R-MUNACH-DECHI-WORD (Tehillim): a MUNACH before the DECHI of its own word (13WA/Y.O74)M:R25W.) is in the group of
    // the head AFTER that DECHI, so it sings TROPE_GROUP=ETNACHTA `^d8 f8`, not BEFORE=DECHI; the DECHI still sings
    // AFTER=MUNACH (golden m506-book4 94:7 `V AH<147> | YY O<174> | M AX<122,174> | R 'U<652,174>`, 98:6, 106:28).
    // R-MUNACH-DECHI-LEGARMEH (docs/EXCEPTIONS.md E18): not when the unit after the DECHI is a legarmeh (a unit before
    // a paseq, which its neighbours see as PESIK: R-PESIK-NEXT): there is no group to take there, and the MUNACH sings
    // BEFORE=DECHI `^d8 ^e8 f8` (TRUNCATE_EXTRA_UPBEATS drops the d8 on a one-syllable run). Golden ps-book5 137:7
    // 13HF/)O74M:RI25YM (F70RW.05 `H AH<326,165> | AL O<326,174>` (mark 13384), where TROPE_GROUP=ETNACHTA sang `H AH<147>`.
    // The data's only MUNACH-DECHI word before a legarmeh; the six before a MUNACH (94:7, 98:6, 106:28 …) are unchanged.
    pre.forEach((p, i) => {
      if (opts.tehillim && p.base === 'MUNACH' && pre[i + 1]?.base === 'DECHI' && pre[i + 1].word === p.word
        && !pre[i + 2]?.beforePesik) heads[i] = heads[i + 2] ?? '';
    });
    // R-GROUP-PAST-YORED (docs/EXCEPTIONS.md E19): the units of an oleh ve-yored's group before the oleh (the conjunctive
    // right before it) take their TROPE_GROUP from the head after the yored: the yored heads its group for rests and
    // for its own context (R-OLEH-YORED), not for the conjunctive before it. Golden ps-book2 42:5 (AD-B."71YT before
    // ):ELO60HI71YM, then B.:/QOWL-RIN.F71H W:/TOWDF81H: MERCHA TROPE_GROUP=REVIA `B 'EY<326,147>` (mark 602; DEFAULT sang
    // 165). Every other MERCHA before an oleh (15:5, 35:10, 74:9: the head after the yored an ETNACHTA or a DECHI, for
    // which MERCHA has no TROPE_GROUP context) stays DEFAULT; the 189 YERACH_BEN-YOMO and MAPACH before an oleh have no
    // TROPE_GROUP context at all.
    if (opts.tehillim) pre.forEach((p, i) => {
      if (yored.has(i)) return;
      let h = i;
      while (h < pre.length && !isHead(h)) h++;
      if (h < pre.length && yored.has(h)) heads[i] = heads[h + 1] ?? '';
    });
    // R-TARCHA-NEAR (docs/EXCEPTIONS.md E20): a tarcha (73) sings in the SILLUQ's SOF_PASUK group (`^d4 d4`) only with the
    // SILLUQ next or one conjunctive on (146:3 73 71 75); further from it, it sings DEFAULT `^d8 d8`. Golden ps-book5
    // 125:3 LO)-YI$:L:X73W. HA/C.AD.IYQI63YM B.:/(AW:LF64TFH Y:D"Y/HE75M00 `L O<326> | Y IY<326> | L AX<82> | CH 'U<326>`
    // (marks 10123-10126). The data's only tarcha with two units between it and the SILLUQ.
    if (opts.tehillim) pre.forEach((p, i) => {
      if (p.base === 'TIPCHA' && heads[i] === 'SILLUQ' && pre.findIndex((x, j) => j > i && x.base === 'SILLUQ') > i + 2) heads[i] = '';
    });
    groupBase += nHeads + 1;
    // END_OF_ALIYAH extent (C3, UNVERIFIED R-CTX EOA): in the part's last verse, the units after the last
    // disjunctive that is neither TIPCHA nor SILLUQ (the closing tipcha + silluq clauses).
    let eoaFrom = Infinity;
    if (opts.endOfAliyahVerse === v || opts.endOfAliyahPrevVerse === v) {
      eoaFrom = 0;
      pre.forEach((p, i) => { if (p.base && disj(p.base) && p.base !== 'TIPCHA' && p.base !== 'SILLUQ') eoaFrom = i + 1; });
    }
    // the index of each unit's group head (itself for a disjunctive); its outer head is the next head after that
    const headAt: number[] = new Array(pre.length).fill(pre.length);
    for (let i = pre.length - 1, h = pre.length; i >= 0; i--) {
      if (isHead(i)) h = i;
      headAt[i] = h;
    }
    // a head's outer head: the next head after it of a higher rank. Kings other than TIPCHA (SEGOL, ZAKEF …) and
    // the emperors have none (golden m5-2 Esther 2:9, 5:14: a MUNACH in a SEGOL clause does not take ETNACHTA's group).
    // R-GROUP-PSALM: in Tehillim no head has one (TROPE_GROUP is the unit's own group head only). R-MUNACH-DECHI
    // (DECHI); a tarcha in a REVIA clause before the SILLUQ sings DEFAULT `^d8 d8`, not TROPE_GROUP=SOF_PASUK (golden
    // m506-book4 92:12 B.A/Q.FMI73YM `B AH<326>`, 102:24 (IN.F73H); a MERCHA whose REVIA clause is
    // inside another sings DEFAULT `^d8 e8`, not TROPE_GROUP=REVIA (90:10 B/FHE71M `H 'EH<326,165>`, 106:38
    // WA/Y.I71$:P.:K63W. `YY IY<326,165>`; 93:1 and 99:8 turned exact too).
    // R-GROUP-RANK4 (reference b41): a rank-4 head (GERESH, PAZER, TELISHA_GEDOLA …) has none either. Syrian Halab Gen 1:21
    // W:/)"74T K.FL-NE74PE$ HA95/XAY.F74H05 before the PAZER HF75/ROME83&ET (a REVIA clause) sing MUNACH DEFAULT `^c8 c4`
    // (golden b41-gen-rishon-halab marks 814–821, all 165 Hz), not MUNACH TROPE_GROUP=REVIA `^e/8 e/6`; the same in the
    // GERESH clause of 1:25 (992–994) and the TELISHA_GEDOLA clause of 1:30 (1345–1348).
    // R-GROUP-REVIA (reference b42): a REVIA head has none either. Rosowsky Exo 14:28 w1 WA/Y.F$U74BW. (a MUNACH before the
    // REVIA HA/M.A81YIM, in a ZAKEF_KATON clause) sings MUNACH BEFORE="REVIA" `^g C10 a6` (golden b42-rosowsky-bsh4-base
    // marks 2044–2047: 207 207 277 233 Hz), not the earlier MUNACH TROPE_GROUP="ZAKEF_KATON" `^C C10 a10 C10`; with it
    // Rosowsky's 9 + 6 extra marks and Hungarian's 3 missing ones (b27 1a, R-HUNG-MARK-OFFSET) come right.
    const outer: string[] = pre.map((p, h) => {
      const r = RANK[p.base ?? ''] ?? 0;
      if (!disj(p.base ?? '') || r <= 1 || (r === 2 && p.base !== 'TIPCHA') || r >= 4 || p.base === 'REVIA' || opts.tehillim) return '';
      for (let j = h + 1; j < pre.length; j++) {
        const b = pre[j].base;
        if (b === null || !disj(b)) continue;
        const rb = RANK[b] ?? 9;
        if (rb < r) return b;
        if (OUTER_NEXT_HEAD.on && rb === r && !(OUTER_NEXT_SAME.on && b === p.base)) return ''; // R-GROUP-NEXT-HEAD, R-GROUP-NEXT-SAME
      }
      return '';
    });
    let eocFrom = Infinity;
    if (opts.endOfChapterVerses?.has(v)) {
      eocFrom = 0;
      pre.forEach((p, i) => { if (p.base && disj(p.base) && p.base !== 'TIPCHA' && p.base !== 'SILLUQ') eocFrom = i + 1; });
    }
    // R-EOC-CARRY (reference b40, UNVERIFIED in its mechanism): END_OF_CHAPTER carries onto the FIRST unit of a chapter's first
    // verse (not the book's first chapter), whether or not the previous chapter was played. Golden b40 extra Qoh ch. 3
    // (Spiro, Play to end of Aliyah from 3:1 w1, a fresh launch) sings 3:1 LA/K.O73L with TIPCHA END_OF_CHAPTER
    // `^g8 C12 b12 a12 g12 a12 b12 a6` (marks 2480–2487: `L AH<326,247> | K 'O<245,329> … <489,277>`), Z:MF92N after it
    // the plain ETNACHTA. The first unit only: golden m5-6-ruth-default Ruth 3:1 WA/T.O71)MER L/F73H. (a whole-book Play)
    // sings its TIPCHA, the second unit, plain (the clause-wide extent of B2 was red there, 5 marks); the MERCHA's
    // END_OF_CHAPTER BEFORE=TIPCHA context has the DEFAULT's notes. B2's own evidence (Gen 1:1 after Deut 34:12) is a
    // first-unit TIPCHA too.
    const eocTo = opts.chapterStartVerses?.has(v) ? 1 : -1;
    // B1: the same extent in the verse that ends the book is END_OF_BOOK, and not END_OF_ALIYAH (golden m16-b Gen 50:26:
    // the MERCHA before TIPCHA sings END_OF_BOOK's `^e g`, though MERCHA's END_OF_ALIYAH context comes first)
    let eobFrom = Infinity, eobTo = -1;
    if (opts.endOfBookVerse === v) {
      eobFrom = 0; eobTo = pre.length;
      pre.forEach((p, i) => { if (p.base && disj(p.base) && p.base !== 'TIPCHA' && p.base !== 'SILLUQ') eobFrom = i + 1; });
    }
    // R-GROUP-BOOK-END: the units that are END_OF_BOOK only by B2's carry (not in the book's closing extent)
    const eobOwn = [eobFrom, eobTo] as const;
    // B2: carried over from the previous part, up to the first disjunctive other than TIPCHA/SILLUQ
    if (opts.carryEndOfBook && v === 0) {
      eobFrom = 0;
      eobTo = pre.findIndex((p) => p.base !== null && disj(p.base) && p.base !== 'TIPCHA' && p.base !== 'SILLUQ');
      if (eobTo < 0) eobTo = pre.length;
      // R-EOB-CARRY-FIRST: the carry alone reaches the first unit; a verse that also ends its book itself (the tutor's ]B
      // phrases after a ]B phrase, golden m591-torah-16B-endofbook) keeps the whole extent
      if (EOB_CARRY_FIRST.on && opts.endOfBookVerse !== v) eobTo = Math.min(eobTo, 1);
    }
    pre.forEach((p, i) => {
      const name = p.base === null ? `?${p.code}` : legarmehName(p.base, { beforePesik: p.beforePesik, legarmehHint: p.legarmehHint, groupHead: heads[i], styleTropes: opts.styleTropes });
      const eob = i >= eobFrom && i < eobTo, eobCarry = eob && !(i >= eobOwn[0] && i < eobOwn[1]);
      const eoa = i >= eoaFrom && !eob;
      out.push({
        v, verse: vin.ref, word: p.word, tok: p.tok, code: p.code, name, stressSyl: p.syl, syllables: p.owned,
        disjunctive: (p.base !== null && disj(p.base)) || (p.beforePesik && !pesikConj(i)),
        beforePesik: p.beforePesik, groupHead: heads[i], group: groups[i],
        outerHead: outer[headAt[i]] ?? '',
        onOneWord: p.nOnWord > 1,
        ...(p.twice ? { twice: true as const } : {}),
        // R-PESIK-AFTER (reference b48): in Tehillim the unit after a legarmeh sees PESIK (unitView), neither the legarmeh's
        // name nor AFTER=DISJUNCTIVE: the SILLUQ after a MUNACH … 05 sings DEFAULT `^e8 ^f8 d4`, not AFTER=DISJUNCTIVE
        // `^d8 e4` (golden ps-book2 58:7 N:TO74C05 Y:HWF75H00 `AL A1<326,165> | D O<326,174> | N 'AH<652,147>Y`, 61:9
        // YO74WM05 YO75WM00 `Y 'O<652,147>M`), nor AFTER=MUNACH AFTER_AFTER=TIPCHA (66:18 LO73) YI$:MA74(05
        // ):ADONF75Y00). As at R-PESIK-WORD's paseq that is no unit's. Every legarmeh: only MUNACH ones decide it.
        ...(opts.tehillim && p.beforePesik && !pesikConj(i) ? { pesikAfter: true as const } : {}),
        // …and its rest is the paseq's e (326), not R-TARCHA's s (66:18 `[JH<326,>-]`; restAfter: a paseq's rest first)
        ...(tarchaMunach.has(i) && pre[i - 1].word !== p.word && !p.beforePesik ? { rest: 's' } : yored.has(i) ? { rest: 'q' }
          : pesikConj(i) ? { rest: '', pesik: true as const } : pesikWord(i) && p.base === 'KADMA' ? { rest: 's' } : {}),
        flags: { endOfAliyah: eoa, endOfBook: eob, endOfChapter: i >= eocFrom || i < eocTo, ...(i < eocTo && i < eocFrom ? { eocCarry: true } : {}),
          ...(eobCarry ? { eobCarry: true } : {}),
          attribs: opts.attribs?.(v, p.word) ?? [] },
      });
    });
  });
  return out;
}
