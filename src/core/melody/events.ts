// The melody engine: verses → an ordered event list, one event per golden index mark. Pure. Plan Task 10.
// syllabify → trope units → context selection → allocation → pitch (Hz) / duration (ms) → events.
import type { ReadingRow } from '../readings';
import type { Style } from './tropedef';
import type { Syllable } from '../syllables/syllabify';
import { tropeUnits, prepareVerses, isDisjunctive, type TropeUnit, type VerseIn, type VerseRef, type UnitOpts, type PhraseEnds } from './units';

export { prepareVerses } from './units';
import { selectContext, unitView } from './context';
import { allocate, type SylNote } from './allocate';
import { restAfter, shortRest, REST_AFTER_TEHILLIM } from './rests';
import { hz, pitchNumber, transposition } from './pitch';
import { dur2ms, DEFAULT_BPM } from './duration';
import { journeysAttribs, letteredOrdinals, melodyAttribs, melodyPassages, songOfMosesAttribs, verseKey } from './passages';
import { isMelodyCode, melodyBaseName, NOT_A_UNIT } from './tropeNames';

/** R-KETIV-GAP-A6-ALL-BOOKS on/off (a test turns it off for its red). */
export const KETIV_A6_ALL_BOOKS = { on: true };
/** R-K1-PREV on/off (a test turns it off for its red). */
export const K1_PREV = { on: true };

/**
 * One sung note. Events map one-to-one, in order, onto the golden string's `[:index mark N]` groups.
 * - `verse`, `word` (0-based index into the verse's space-separated words), `syl` (0-based syllable in the word,
 *   counting through maqaf), `vowel` (the syllable's DECtalk vowel: AH EY IY O EH AX U A1 E1 O1).
 * - `pitch` the tropedef PITCH token (`g`, `b-`, `C` …); `n` its note number (GetPitchNumber/256, fractional for
 *   quarter tones); `t` the transposition (AUDIOPITCHBEND + voiceAdj); `hz` = hz(n, t).
 * - `letter` the D letter (t t. s s. e e. q q.); `ms` = dur2ms(letter, bpm).
 * - `stressed`: the syllable is the word's stressed syllable (the golden marks every note of it with `'`).
 * - `continues`: the next event is a note on the SAME syllable (melisma; the golden group ends in `-`).
 * - `unit`/`trope`/`context`/`rule`: provenance (index into the unit list, tropedef TROPE, context index, A-rule).
 */
export type NoteEvent = {
  kind: 'note';
  verse: VerseRef; word: number; syl: number; vowel: string;
  pitch: string; n: number; t: number; hz: number;
  letter: string; ms: number;
  stressed: boolean; continues: boolean;
  unit: number; trope: string; context: number; rule: string;
  diag?: string[];
  /** K2: a syllable the read prefix lent the qere (units.ts joinKetivPrefixes). A Play from the qere starts after it,
   *  and the staff's box on the selected qere leaves it out (golden b2-2-qere-to-end-of-verse, Gen 33:4; tt-1vl). */
  lent?: true;
  /** R-PSALM-EMPTY-SYL (units.ts joinEmptyStich): the empty note of the bare `=` before the word, lent to it (`lent` set
   *  too). A Play from the `=` word itself starts with it (golden b53-5c 146:1 / 72:1 from the empty unit). */
  leadEmpty?: true;
  /** R-KETIV-MAQAF-LEAD (units.ts): a note of a word whose first syllable is the unread ketiv before it and whose own
   *  last syllable is not sung: the staff hyphenates it as the cut word it is (staff/model.ts) */
  ketivLead?: true;
  /** STAFF-AUX-BEND (reference b32 4): the PITCHBEND the note was melodised with, when it differs from the reading style's
   *  (auxRuns: 0 from the first aux verse on). The staff draws the note at this bend (core/staff/model.ts staffItems). */
  bend?: number;
};
/** A rest of `ms` (letter `letter`) after word `afterWord`; the golden writes it `[JH<ms,>-]`. */
/** `unit`: the melody unit the rest closes, or -1 for a rest that belongs to no unit (K3: an unread ketiv's own accent rest). */
export type RestEvent = { kind: 'rest'; ms: number; letter: string; verse: VerseRef; afterWord: number; unit: number };
export type MelodyEvent = NoteEvent | RestEvent;

export type MelodyOpts = {
  voiceAdj: 6 | 0 | -6 | -12;
  bpm?: number;
  /** the last row ends an aliyah (END_OF_ALIYAH on its closing phrase) */ endOfAliyah?: boolean;
  /** with endOfAliyah: the row before the last closes with END_OF_ALIYAH too (R-EOA-KQ-BACK) */ endOfAliyahPrev?: boolean;
  /** the last row ends its book (END_OF_BOOK instead of END_OF_ALIYAH on its closing phrase: B1) */ endOfBook?: boolean;
  /** the previous part of the call ended its book (B2: END_OF_BOOK carries into this part's opening clause) */ carryEndOfBook?: boolean;
  /** R-A6-PART: the previous part of the call ended on a unit that assimilates the next (A6): this part's first unit is
   *  assimilated as if that unit were before it */ prevAssimilates?: boolean;
  /** the rows end the book of Psalms: their last word is sung again as a verse of its own (P8, prepareVerses) */ coda?: boolean;
  /** passage attributes (IN_CREATION_DAY …) of word `word` (0-based) of a verse (B3) */ attribs?: (verse: VerseRef, word: number) => string[];
  /** R-JOURNEY-CARRY: the verse sung just before the first verse (the previous part's last), null when none */ sungBefore?: VerseRef | null;
  /** the last row ends its chapter (END_OF_CHAPTER on its closing phrase). Inside the rows, a verse followed by
   *  another chapter is a chapter end by itself. */ endOfChapter?: boolean;
  tehillim?: boolean;
  /**
   * Every row ends as a verse although it has no sof pasuq (00): the tutor's phrases (ui/tutor/exerciseChant.ts).
   * In a reading a row without 00 (the Decalogue's upper accentuation) takes no closing '.' (speakBody); golden
   * m591-* (tutor, '.' kept) against m553c-custom-torahfull and m663-4 (readings, none). Reference msg 50669.
   */
  phraseEnds?: PhraseEnds;
  /** the "Pitch:" choice in semitones ("+12 tones" … "-12 tones"; a tone is a semitone): added to T (golden m428-pitch-*) */
  pitch?: number;
  /** "Shorten trope pause between words" (golden m428-shorten-on): every rest but a paseq's is cut (shortRest) */
  shortenPauses?: boolean;
  /**
   * The verse the style's MELODY-kind passages see for every verse of the call, its words numbered on across them (the
   * tutor: the lesson's FORCEBOOK / FORCECHAPTER / FORCEVERSE, Es18B → EST 11:2). Absent (a reading): each verse
   * sings its own MELODY-kind entries, its words numbered within it (golden b29, Jacobson Est 1:22, 2:4).
   */
  passageVerse?: Pick<VerseRef, 'book' | 'chapter' | 'verse'>;
  /** with `passageVerse`: the words (that have letters) sung before these verses in the same call (speakReading sets
   *  it per part: the tutor's phrases are the call's parts, and golden b19-1b numbers Es18A's words 1–36 across its
   *  three phrases) */
  passageWordsBefore?: number;
  /** A second melody for some verses (a TYPEAUX="Eichah" haftarah: core/melody/auxMelody.ts). */
  aux?: AuxMelody;
  /** no END_OF_CHAPTER inside the rows (set on the runs of an `aux` call) */
  noChapterEnds?: boolean;
};

/** `style`: the second melody's style (the Eichah TYPE's chosen one); `sings(ref)`: the verse is sung in it. */
export type AuxMelody = { style: Style; sings(ref: VerseRef): boolean };

export type MelodyTrace = { units: TropeUnit[]; selections: Array<ReturnType<typeof selectContext>>; diag: string[] };

/** allocate.ts A11b: the post-tonic vocal shewa syllables of a word not followed by a dagesh letter. R-A6-POSTCHATEF: a
 *  chatef (hataf) syllable counts as a vocal shewa does (docs/EXCEPTIONS.md E21): golden ps-book2 69:15 W./MI/M.A73(:AMAQ."Y, the tarcha's upbeats
 *  d4 on U and MI sing e. 489 (k 2 + the (:A after the stress = 3; marks 12910-12911), not q 652. */
function postShewa(w: VerseIn['words'][number], stress: number): number {
  const syls = w.syllables;
  let n = 0;
  for (let i = stress + 1; i < syls.length; i++) {
    if (syls[i].kind !== 'shewa' && syls[i].kind !== 'chatef') continue;
    const next = syls[i + 1];
    const t = next ? w.tokens[next.letters[0]] : undefined;
    if (!(t && t.t === 'letter' && t.marks.some((m) => m.kind === 'dagesh'))) n++;
  }
  return n;
}

export function melodyFor(rows: ReadingRow[], style: Style, opts: MelodyOpts, trace?: MelodyTrace): MelodyEvent[] {
  return melodyForVerses(prepareVerses(rows, { coda: opts.coda, phraseEnds: opts.phraseEnds }), style, opts, trace);
}

/**
 * AUX (TYPEAUX="Eichah", reference b25 3a/3c, gated byte for byte in tests/corpus/speak-b25-eichah.test.ts). The verses are
 * sung in runs: a run of standard verses in the reading's style, a run of `aux.sings` verses in the aux style's TROPEs
 * and contexts. Each run is melodised on its own (its units see no neighbour across the run's edge); the closing flags
 * go on the last run only (END_OF_ALIYAH on the haftarah's last verse), and no run has an END_OF_CHAPTER inside it
 * (b25 3c: Jer 8:23 → 9:1 sings plain; the haftarah styles have no END_OF_CHAPTER context, so the reading's own runs are
 * unchanged by it). Observed, with "Ashkenazic - Common Melody" (Haftarah) and "Ashkenazic - Spiro" (Eichah):
 *   - AUX-RHYTHM: the aux runs keep the READING style's flags: ASSIMILATE_RHYTHM="True" (A6) holds in them (3c Jer 8:13
 *     T.:)"NI74YM after a conjunctive: shewa `t` 82, where Spiro's own "False" gives `t.` 122).
 *   - AUX-PITCH (R-EICHAH-T, settled by reference b32 1 below): from the first aux verse to the end of the call every note (the aux
 *     runs AND the standard verses after them) is sung at T = the reading style's AUDIOPITCHBEND (+2), PITCHBEND 0: 3a
 *     Isa 1:2–26 and 3c Jer 8:13–9:21 (Spiro's own T would be +4) and the closing standard verses 3a Isa 1:27, 3c Jer
 *     9:22–23 (the standard T is −7 + 2 = −5, as Isa 1:1 still sings). One pair of styles cannot tell "the haftarah's
 *     AUDIOPITCHBEND" from "Spiro's PITCHBEND − 2": reference question (another Eichah or Haftarah style).
 *     Reference b32 1 settles the formula's first half: Rosen/JTS (PITCHBEND 0, not Spiro's +4) sings the same T +2 (byte for
 *     byte, speak-b32.test.ts), so the aux style's own PITCHBEND plays no part.
 *   - STAFF-AUX-BEND (reference b32 4, b25 3a): the staff draws those notes as they are sung, at PITCHBEND 0, not at the
 *     haftarah's −7 nor the aux style's own (Spiro +4): Isa 1:2 Shim-u is B♭3 E♭4 in Rosen/JTS and B♭4 B♭4 in Spiro.
 *     The events carry it as `bend`. The closing standard verse is drawn at 0 too, as it is sung (reference b32b 1,
 *     isa1_27w1-staff.png: Isa 1:27 Tzi-yon C5 D5, a fifth above 1:1's D4 A4 at −7; tests/corpus/staff-b32.test.ts).
 */
function auxRuns(verses: VerseIn[], style: Style, opts: MelodyOpts, trace?: MelodyTrace): MelodyEvent[] {
  const aux = opts.aux!;
  const runs: Array<{ aux: boolean; vs: VerseIn[] }> = [];
  for (const v of verses) {
    const a = aux.sings(v.ref);
    if (runs.length && runs[runs.length - 1].aux === a) runs[runs.length - 1].vs.push(v);
    else runs.push({ aux: a, vs: [v] });
  }
  const base: MelodyOpts = { ...opts, aux: undefined };
  if (!runs.some((r) => r.aux)) return melodyForVerses(verses, style, base, trace);
  const auxStyle: Style = { ...aux.style, flags: style.flags, pitchbend: 0, audiopitchbend: style.audiopitchbend };
  const after: Style = { ...style, pitchbend: 0 };
  const out: MelodyEvent[] = [];
  let started = false, units = 0;
  runs.forEach((r, k) => {
    if (r.aux) started = true;
    const last = k === runs.length - 1;
    const t: MelodyTrace = { units: [], selections: [], diag: [] };
    const ev = melodyForVerses(r.vs, r.aux ? auxStyle : started ? after : style, {
      ...base, noChapterEnds: true,
      endOfAliyah: last && opts.endOfAliyah, endOfAliyahPrev: last && opts.endOfAliyahPrev, endOfChapter: last && opts.endOfChapter, endOfBook: last && opts.endOfBook,
      carryEndOfBook: k === 0 && opts.carryEndOfBook, sungBefore: k === 0 ? opts.sungBefore : runs[k - 1].vs[runs[k - 1].vs.length - 1].ref }, t);
    const bend = (r.aux ? auxStyle : started ? after : style).pitchbend;
    out.push(...ev.map((e) => ({ ...e, unit: e.unit < 0 ? e.unit : e.unit + units,
      ...(e.kind === 'note' && bend !== style.pitchbend ? { bend } : {}) })));
    units += t.units.length;
    if (trace) { trace.units.push(...t.units); trace.selections.push(...t.selections); trace.diag.push(...t.diag); }
  });
  return out;
}

export function melodyForVerses(verses: VerseIn[], style: Style, opts: MelodyOpts, trace?: MelodyTrace): MelodyEvent[] {
  if (opts.aux) return auxRuns(verses, style, opts, trace);
  const bpm = opts.bpm ?? DEFAULT_BPM;
  const T = transposition(style, opts.voiceAdj, opts.pitch ?? 0);
  // B4: the style's own MELODY ATTRIB passages, with the caller's (B3)
  // R-SONG-VALUES and R-JOURNEY-VALUES: the original's fixed per-word tables (passages.ts)
  // R-JOURNEY-CARRY: the journey table's carry entries hold only after the verse before them is sung (passages.ts)
  const jf = journeysAttribs(style);
  const sungBefore = (v: number): VerseRef | null => (v > 0 ? verses[v - 1].ref : opts.sungBefore ?? null);
  const parts: Array<(r: VerseRef, w: number, v: number) => string[]> = [melodyAttribs(style), songOfMosesAttribs(style)]
    .filter((f) => f !== null).map((f) => (r: VerseRef, w: number) => f(r, w));
  if (jf) parts.push((r, w, v) => jf(r, w, sungBefore(v)));
  const own = parts.length ? (r: VerseRef, w: number, v: number) => parts.flatMap((f) => f(r, w, v)) : null;
  const given = opts.attribs;
  const attribs: ((r: VerseRef, w: number, v: number) => string[]) | undefined = own && given
    ? (r, w, v) => [...given(r, w), ...own(r, w, v)] : own ?? given;
  const ords: number[][] = [];
  const unitOpts: UnitOpts = {
    styleTropes: new Set(style.tropes.keys()),
    endOfAliyahVerse: opts.endOfAliyah ? verses.length - 1 : undefined,
    endOfAliyahPrevVerse: opts.endOfAliyah && opts.endOfAliyahPrev && verses.length > 1 ? verses.length - 2 : undefined,
    endOfBookVerse: opts.endOfBook ? verses.length - 1 : undefined, carryEndOfBook: opts.carryEndOfBook,
    tehillim: opts.tehillim, phraseEnds: opts.phraseEnds,
    // R-MELODY-WORDS: the passage functions take the word's number among the verse's lettered words (passages.ts)
    attribs: attribs && ((v, word) => {
      const ord = (ords[v] ??= letteredOrdinals(verses[v].words.map((w) => w.tokens)))[word];
      return ord < 0 ? [] : attribs(verses[v].ref, ord, v);
    }),
    chapterStartVerses: new Set(opts.noChapterEnds ? [] : verses.map((v, k) => k).filter((k) => verses[k].ref.verse === 1 && verses[k].ref.chapter > 1 && !verses[k].ref.coda)),
    endOfChapterVerses: new Set(verses.map((v, k) => k).filter((k) => {
      const n = verses[k + 1];
      return n ? !opts.noChapterEnds && (n.ref.chapter !== verses[k].ref.chapter || n.ref.book !== verses[k].ref.book) : !!opts.endOfChapter;
    })),
  };
  const units = tropeUnits(verses, unitOpts);
  const assimilateRhythm = /^true$/i.test(style.flags.ASSIMILATE_RHYTHM ?? '');
  const truncate = /^true$/i.test(style.flags.TRUNCATE_EXTRA_UPBEATS ?? '');
  const noRisingCopy = /^false$/i.test(style.flags.ADJUST_HIGH_MILEIL_LAST_NOTE ?? '');
  const sylCount = (u: TropeUnit) => verses[u.v].words[u.word].syllables.length;
  const diag: string[] = [];
  // per (verse, word): syllable → notes
  const perWord = new Map<string, Array<Array<SylNote & { unit: number; trope: string; context: number }>>>();
  const lastUnitOfWord = new Map<string, number>();
  // R-MELODY-KIND (passages.ts melodyPassages): the words a MELODY-kind passage sings, (verse|word) → its TROPE and
  // context ATTRIB. In a call that has a `passageVerse` (the tutor: the lesson's verse), its words numbered on across
  // every verse of the call. In a reading, each verse's own entry, its words numbered within the verse (golden b29,
  // fresh launch: Jacobson Est 1:22 and 2:4; b19-1c, which sang Est 1:22 plainly, was taken after the Es18A tutorial
  // and is TAINTED: docs/M2-RESEARCH.md). A word whose TROPE has no context for its number keeps its own melody
  // (diagnostic).
  const passages = melodyPassages(style);
  const passageOf = new Map<string, { trope: string; attrib: string }>();
  if (passages) {
    const pv = opts.passageVerse;
    let n = opts.passageWordsBefore ?? 0;
    verses.forEach((vin, v) => {
      // R-MELODY-KIND-READING (golden b29, fresh launch): in a reading each verse is its own passage verse, its words
      // numbered from 1 (b29 1: Jacobson Est 1:22 w11–17, b29 2: Est 2:4 w1–14, byte for byte)
      const vk = verseKey(pv ?? vin.ref);
      if (!pv) n = 0;
      vin.words.forEach((w, wi) => {
        if (!w.tokens.some((t) => t.t === 'letter')) return;
        const trope = passages(vk, ++n);
        if (!trope) return;
        const attrib = String(n);
        if (style.tropes.get(trope)!.contexts.some((c) => c.attrs.ATTRIB === attrib)) passageOf.set(`${v}|${wi}`, { trope, attrib });
        else diag.push(`${vk} word ${attrib}: TROPE ${trope} has no context ATTRIB="${attrib}" (own melody sung)`);
      });
    });
  }
  const lastOn = new Map<string, number>();
  units.forEach((u, i) => lastOn.set(`${u.v}|${u.word}`, i));
  units.forEach((u, i) => {
    const key = `${u.v}|${u.word}`;
    lastUnitOfWord.set(key, i);
    const passage = passageOf.get(key);
    // UNVERIFIED (R-MELODY-KIND-UNITS): a passage word with more than one accent is sung once, by its last unit, over
    // all the syllables its units own (no capture has such a word: the tutor's blessings have one code per word)
    if (passage && lastOn.get(key) !== i) { trace?.selections.push(null); return; }
    // R-KETIV-GAP (Tehillim): an unread ketiv word between the unit and the one before it hides that one's disjunctive:
    // the qere's SILLUQ after a REVIA sings DEFAULT `^e8 ^f8 d4`, not AFTER=DISJUNCTIVE (golden m506-ps148 148:2
    // HA75L:L81W./HW. K.FL-*C:BF)/OW **C:BF)F75Y/W `K O<165> | TS AX<165> | V AH<174> | AL 'AH<147>`, m506-book4 105:28)
    const pu0 = units[i - 1];
    const ketivGap = !!opts.tehillim && !!pu0 && pu0.v === u.v && pu0.word < u.word - 1
      && verses[u.v].words.slice(pu0.word + 1, u.word).some((w) => w.tokens.some((t) => t.t === 'kq' && t.kind === 'ketiv'))
      // …only when the qere took the ketiv's read prefix (K1): the prefix is what stands between, as for R-K1-NEXT. A
      // ketiv with no read prefix hides nothing: golden ps-book1 30:4 XIY.IYT/A81NIY *MI/Y.OWR:D/IY-BOWR
      // **MI/Y.F75R:D/IY-BO75WR00 sings SILLUQ AFTER=DISJUNCTIVE (`M IY<245,147>`), where 148:2 and 105:28 (K.FL-, )ET-) sing DEFAULT.
      && !!verses[u.v].words[u.word].lent;
    // R-KETIV-GAP-A6: the same gap hides the previous unit from A6 (ASSIMILATE_RHYTHM): a conjunctive before the ketiv
    // does not run on into the qere, whose upbeats are compressed for its own pre-tonic syllables, the lent prefix's
    // included, and no more. Golden b69-6 and ps-book3 Ps 77:1 LA/M:]-NAC."71XA (A75L-*Y:DIYTW.N **Y:DW.T81W.N (REVIA
    // f8 upbeat over k = 3: (AL, Y:, DU after the MERCHA): `'AH<326>`, `Y AX<82>`, `D U<326>` (marks 4-6), k = 3 (f8 at
    // k 3 is 11, e; the shewa 34, t); with A6 (k + 1 = 4) all three were 13 s. 245 and the shewa 38 (t). The data's only
    // Psalm qere with a lent prefix after a conjunctive: 21:2, 66:7, 92:16, 105:28, 126:4, 148:2 follow a disjunctive (no A6
    // either way). Not "a stressed lent prefix is no upbeat" (92:16's stressed W:75 sings its shewa at k 3, `V 'AX<82>`).
    // R-K1-NEXT: when the next unit is on a qere word that took its ketiv's read prefix (K1, units.ts joinKetivPrefixes),
    // the unit has no next: BEFORE=X matches nothing. Golden m5-6-eichah-ch1 Lam 1:18 $IM:(W.-NF74) KFL-*(AM.IYM
    // **HF75/(AM.I81YM: the MUNACH sings DEFAULT `^f8 a-8 g8` (`SH IY<220> | U<220> | N 'AH<261>-'AH<247>`), not
    // BEFORE=REVIA. Without a read prefix the next is kept: golden m5-2 Esther 1:16 WA/Y.O74)MER *MW.M:KFN
    // **M:MW.KF81N sings BEFORE=REVIA (red when widened to every ketiv gap, as were Shavuot Day 2, Lech L'cha, Psalms).
    // Every other captured K1 pair (gen 33:4, deu 2:33, 33:9, psa 21:2, 77:1, 92:16, 105:28, 126:4, 148:2) is unchanged.
    // R-KETIV-GAP-A6-ALL-BOOKS (reference b80 8; widens R-KETIV-GAP-A6 past Tehillim): the gap hides the unit before from A6 in
    // every book, still only when the qere took the ketiv's read prefix (K1, `lent`). Golden b80-8 (Ha'azinu haftarah,
    // Common Melody) 2Sa 22:23 K.I71Y KFL-*MI$:P.F+OW **MI$:P.F+F73Y/W: the TIPCHA's upbeats over KOL, MISH, PA sing k = 3
    // (`O <326>`, `IY<326>`, `AH<326>`, marks 684-686), not A6's k + 1 after the MERCHA (245). A ketiv with no read prefix
    // hides nothing: golden b69-7 (Gaster) Jer 2:15 (FRF71Y/W *NIC.:TFH **NIC.:T73W. sings A6 (`N IY<245>`, mark 706).
    const ketivA6 = ketivGap || (!!pu0 && pu0.v === u.v && pu0.word < u.word - 1
      && verses[u.v].words.slice(pu0.word + 1, u.word).some((w) => w.tokens.some((t) => t.t === 'kq' && t.kind === 'ketiv'))
      && !!verses[u.v].words[u.word].lent && KETIV_A6_ALL_BOOKS.on);
    // R-K1-PREV (reference b93 1; the mirror of R-K1-NEXT, every book): a unit on a qere word that took its ketiv's read
    // prefix (K1), with the unread ketiv between it and the unit before, has no previous unit: AFTER=X matches nothing.
    // Golden b93-1 (Moroccan (Idelsohn), Sh'mini "Shabbat") Lev 9:22 )AH:ARO94N )ET-*YFDOW **YFDF91Y/W: the TEVIR sings
    // DEFAULT `^g4 f8 g8 a4` (`JH EH<652,196>T | Y AH<652,196> | D 'AH<326,174>- 'AH<326,196>- 'AH<652,220>V`, marks
    // 995-999), not AFTER="DARGA" `^f4 a8 g11 a11 b-8` (ours was 174 upbeats and four notes, one mark more). The DARGA
    // before it already sang DEFAULT, not BEFORE="TEVIR" (R-K1-NEXT), so the ketiv hides the pair from both sides.
    const k1Prev = K1_PREV.on && !!pu0 && pu0.v === u.v && pu0.word < u.word - 1
      && verses[u.v].words.slice(pu0.word + 1, u.word).some((w) => w.tokens.some((t) => t.t === 'kq' && t.kind === 'ketiv'))
      && !!verses[u.v].words[u.word].lent;
    const nu0 = units[i + 1];
    const k1Next = !!nu0 && nu0.v === u.v && nu0.word > u.word + 1 && !!verses[u.v].words[nu0.word].lent;
    // R-PESIK-NEXT (Tehillim): a paseq word's next is the paseq, not the word after it: a MUNACH + paseq before an
    // ETNACHTA sings TROPE_GROUP=ETNACHTA `^d8 f8`, not BEFORE=ETNACHTA `^f8 f8` (golden ps-book1 35:21 HE)F74X05
    // HE)F92X `H EH<326,147>`, ps-book3 74:18 X"R"74P05 Y:HWF92H `CH EY<326,147>`); BEFORE=PESIK still holds.
    const view = unitView(units, i, sylCount);
    const sel = passage
      ? selectContext(style, { ...view, name: passage.trope, attribs: [...(view.attribs ?? []), passage.attrib] })
      : selectContext(style, { ...view, beforePesik: !!opts.tehillim && u.beforePesik,
        ...(opts.tehillim && u.beforePesik ? { next: 'PESIK' } : {}),
        ...(ketivGap ? { prevDisjunctive: false } : {}), ...(k1Prev ? { prev: null } : {}),
        ...(k1Next ? { next: null } : {}) });
    trace?.selections.push(sel);
    const syls = verses[u.v].words[u.word].syllables;
    if (!perWord.has(key)) perWord.set(key, syls.map(() => []));
    // a MUGRASH marker (P3: it owns no syllable) is not sung, so its missing TROPE is expected, not a gap (tt-0gw)
    if (!sel) { if (!(u.code === '11' && u.syllables[1] < u.syllables[0])) diag.push(`${ref(u)} w${u.word}: no TROPE ${u.name} in style ${style.name}`); return; }
    if (sel.diag.length) diag.push(...sel.diag.map((d) => `${ref(u)} w${u.word} ${u.name}: ${d}`));
    const next = units[i + 1];
    // A6 looks past a MUGRASH marker (it owns no syllable, P3) to the unit before it (golden m5-3 Psalm 150:1: the
    // REVIA after it compresses as k, `L AX<122>`)
    // R-A6-OLEH-SHALSHELET (below): an empty yored (its word's one syllable is the oleh's: 68:20 60YO71WM) is not looked
    // past; it is the unit that assimilates the next (R-A6-YORED), not the oleh before it.
    let pj = i - 1;
    while (pj >= 0 && units[pj].syllables[1] < units[pj].syllables[0] && units[pj].rest !== 'q') pj--;
    const prev = units[pj];
    // R-A6-YORED (reference b40): a yored (the MERCHA of an oleh ve-yored, R-OLEH-YORED: a group head with a q rest)
    // assimilates the unit after it, as the MERCHA it is: golden b40-4c (Tehillim Tutorial "Melody of Oleh v'Yored", Sephardic
    // - Syrian) after the names line `… (OWLEH-W:YO60WR"71D P?`, Y:$W.(O93WT's upbeat shewa sings `Y AX<82>` (k + 1, mark 12)
    // and WA75/Y.IG.FLW.02 `V AH | YY IY | GG AH` s. 245 (k + 1, marks 50–52). In the readings (ps-book1/3, m506) no
    // captured word after a yored tells k from k + 1: they are unchanged either way.
    // R-A6-OLEH-SHALSHELET (docs/EXCEPTIONS.md E16): in Tehillim an OLEH and a SHALSHELET without paseq, sung as
    // conjunctives (no rest, no group: units.ts TEHILLIM_CONJUNCTIVE), do not assimilate the next unit: they are
    // disjunctives for A6, as the ZARKA is. Golden ps-book2 50:23 Y:75KA60B.:DF71N/:NIY, the yored's upbeat shewa
    // `B AX<122,174>` (mark 4567; k 1 + A11b 1, ours with A6 `<82>`), and ps-book5 137:9 W:/NIP."64C after $E/Y.O)X"65Z
    // `V AX<122,147>` (mark 13445; k 2). The other two prose-disjunctive conjunctives do assimilate: the tarcha (220
    // captured units tell it) and the ILLUY (23). No captured unit after an OLEH or a SHALSHELET sings A6.
    // R-A6-SILLUQ-WORD (E17): nor does a conjunctive on the SILLUQ's own word assimilate the SILLUQ. Golden m506-book4
    // and m506-ps106 106:39 B.:/MA71(AL:L"Y/HE75M `AL AH<326> | L AX<82> | L EY<326>` (marks 8451-8453; k 3), where the
    // same word's ETNACHTA in 106:29 sings A6 (`AL AH<245>`), as do the 224 captured SILLUQs after a conjunctive on the
    // word before and the 25 other units after a MERCHA on their own word.
    const noA6 = (x: TropeUnit) => (!!opts.tehillim && (x.name === 'OLEH' || x.name === 'SHALSHELET') && !x.disjunctive)
      || (u.name === 'SILLUQ' && x.v === u.v && x.word === u.word);
    const assimilates = (x: TropeUnit | undefined) => !!x && (!x.disjunctive || x.rest === 'q') && !noA6(x);
    // R-A6-MAHPAKH (reference b40: a mahpakh on the unit's own word does not assimilate it) is retired by reference b50: the
    // mahpakh assimilates as every conjunctive does, and Qoh 1:7's k = 3 in Spiro is k = 2 (R-MAHPAKH-SHEWA-STRESS) + 1.
    const msStress = mahpakhShewaStress(syls, u, units[i - 1]);
    const owned: [number, number] = passage
      ? [Math.min(...units.filter((x) => x.v === u.v && x.word === u.word).map((x) => x.syllables[0])), u.syllables[1]] : u.syllables;
    // R-MELODY-KIND A6: a passage word's written-out notes are not assimilated (ASSIMILATE_RHYTHM): golden b13-5, after
    // a conjunctive V01, G.:MW.L's shewa upbeat 10 sings t. 122 (k = 1), )AT.FH's 10 e 326, CFR"YHEM's 9 e 326 (k = 2);
    // with A6 they would be t 82, s. 245, s. 245.
    // R-MELODY-KIND A9: a passage word's RISING last note moves to the post-tonic syllable too (no copy, as under
    // ADJUST_HIGH_MILEIL_LAST_NOTE="FALSE"): golden b29-2, Jacobson Est 2:4 w7 T.A74XAT, EST2:4 ATTRIB="7" `g6 a6`:
    // `T'AH<489,233>` then `CH AH T<326,261>` (mark 1705–1706); the copy (A3) would sing a6 on TA as well.
    const alloc = allocate(sel.context.notes, { syllables: syls, owned, stressSyl: u.stressSyl,
      last: !next || next.v !== u.v || next.word !== u.word, paseqTk: u.code === '04' && u.beforePesik, assimilate: !passage && assimilateRhythm && !ketivA6 && (pj < 0 ? i === 0 && !!opts.prevAssimilates : assimilates(prev)), truncate,
      noRisingCopy: noRisingCopy || !!passage, postShewa: postShewa(verses[u.v].words[u.word], u.stressSyl),
      // K2 / R-LENT-UNIT: the Psalm opening's empty `=` syllable counts as a one-syllable lent prefix (allocate.ts)
      lent: u.syllables[0] === 0 ? verses[u.v].words[u.word].lent ?? (verses[u.v].words[u.word].leadEmpty ? 1 : undefined) : undefined,
      // R-LENT-SPLIT (allocate.ts): the word's last unit counts the lent syllables an earlier unit of the word sings
      ...(u.syllables[0] > 0 && (verses[u.v].words[u.word].lent ?? 0) > 0 && (!next || next.v !== u.v || next.word !== u.word)
        && units.some((x) => x.v === u.v && x.word === u.word && x.syllables[0] === 0)
        ? { lentBefore: verses[u.v].words[u.word].lent } : {}),
      // R-PASHTA-PAST-STRESS / R-FILL-PAST-STRESS: the 03 after its word's 33 (the 33 marks the stress). Not "after the
      // syllabifier's stressed syllable": a meteg-stressed word (Lev 21:3 HF35Y:TF73H) then lost its TIPCHA's g (b18-5 red)
      // R-MAHPAKH-SHEWA-STRESS (below) sets both for a PASHTA after its word's own mahpakh (b53: not a KADMA)
      pastStress: !!units[i - 1] && units[i - 1].code === '33' && units[i - 1].v === u.v && units[i - 1].word === u.word,
      ...((isMelodyCode(u.code) || !!passage) && syls.some((x) => x.stressed) ? { tonic: syls.findIndex((x) => x.stressed) } : {}),
      // R-MELODY-KIND-DP: a passage word's 33 (allocate.ts dpMain)
      ...(passage && u.code === '03' && units[i - 1]?.code === '33' && units[i - 1].v === u.v && units[i - 1].word === u.word
        ? { dpMain: units[i - 1].stressSyl } : {}),
      ...(msStress !== null ? { tonic: msStress, pastStress: true } : {}) });
    const slot = perWord.get(key)!;
    alloc.forEach((ns, si) => slot[si].push(...ns.map((n) => ({ ...n, unit: i, trope: sel.trope, context: sel.contextIndex }))));
  });

  const out: MelodyEvent[] = [];
  verses.forEach((vin, v) => {
    vin.words.forEach((w, wi) => {
      const slot = perWord.get(`${v}|${wi}`);
      if (!slot) {
        // K3: a ketiv that carries an accent of its own (4 in the data: 1SA20:24 *(AL-HA/L.E73XEM, EZE37:22, PSA105:28,
        // QOH11:9) is not read, but its accent's rest is kept where it stands: golden m663-2 1SA20:24 mark 341
        // `[JH<326,>-]` (TIPCHA's e) before the qere **)EL-HA/L.E73XEM. UNVERIFIED (one case): a conjunctive there
        // (no rest), and whether the ketiv's accent is a unit for its neighbours' contexts (here it changes nothing).
        const code = w.syllables.length ? undefined : ketivAccent(w.tokens);
        const base = code && melodyBaseName(code, { onLastSyllable: true, tehillim: opts.tehillim });
        const r = base ? restAfter({ name: base, disjunctive: isDisjunctive(base), beforePesik: false }) : null;
        const rl = r && opts.shortenPauses ? shortRest(r) : r;
        if (rl) out.push({ kind: 'rest', ms: dur2ms(rl, bpm), letter: rl, verse: vin.ref, afterWord: wi, unit: -1 });
        return;
      }
      w.syllables.forEach((s, si) => {
        let ns = slot[si];
        if (!ns.length) {
          // R-ALLOC FILL: a syllable no unit gives a note (between a DOUBLE_PASHTA and its PASHTA, which has no
          // upbeat: gen 24:67 HF/)O33H:EL/FH03, the only one in the Torah) sings the NEXT syllable's first pitch for
          // the PREVIOUS syllable's last duration. Golden b24-4 (Chayei Sarah Chamishi, Common Melody) mark 4853
          // `H <0,233>E1<489,233>`: a (PASHTA AFTER=DOUBLE_PASHTA's a8 on LAH) for 489 ms (DOUBLE_PASHTA's C6 on 'O);
          // copying the previous note whole sang C 277. UNVERIFIED (one case): a8 compressed as an upbeat with k = 0
          // (Round(8 × 4/5) = 6, e.) also gives 489; a style whose notes around a fill differ would separate them.
          // With no previous (next) note, the other one is used whole. Diagnostic recorded.
          const prev = slot.slice(0, si).reverse().find((x) => x.length);
          const nextS = slot.slice(si + 1).find((x) => x.length);
          const p = prev?.[prev.length - 1], q = nextS?.[0];
          const src = p && q ? { ...p, pitch: q.pitch } : p ?? q;
          diag.push(`${vin.ref.chapter}:${vin.ref.verse} w${wi} syllable ${si}: no note${src ? ' (filled)' : ''}`);
          if (src) ns = slot[si] = [{ ...src, rule: 'FILL', copy: true }];
        } else if (ns[0].rule === 'FILL') {
          // R-FILL-UPBEAT (allocate.ts): a pre-tonic syllable of a unit without upbeats, timed there
          diag.push(`${vin.ref.chapter}:${vin.ref.verse} w${wi} syllable ${si}: no note (filled)`);
        }
        ns.forEach((n, j) => {
          const p = pitchNumber(n.pitch);
          const nn = p ? p.base + p.frac / 256 : NaN;
          const where = `${vin.ref.chapter}:${vin.ref.verse} w${wi}.${si} ${n.trope}`;
          if (!p) diag.push(`${where}: PITCH ${JSON.stringify(n.pitch)} is not a note (hz 0)`);
          if (n.diag) diag.push(`${where}: ${n.diag}`);
          out.push({
            kind: 'note', verse: vin.ref, word: wi, syl: si, vowel: s.vowel,
            pitch: n.pitch, n: nn, t: T, hz: p ? hz(nn, T) : 0,
            letter: n.letter, ms: n.letter ? dur2ms(n.letter, bpm) : 0,
            stressed: s.stressed, continues: j < ns.length - 1,
            unit: n.unit, trope: n.trope, context: n.context, rule: n.rule, ...(si < (w.lent ?? 0) ? { lent: true as const } : {}),
            ...(w.leadEmpty && si === 0 ? { lent: true as const, leadEmpty: true as const } : {}),
            ...(w.ketivLead ? { ketivLead: true as const } : {}),
          });
        });
      });
      const lu = lastUnitOfWord.get(`${v}|${wi}`);
      if (lu === undefined) return;
      const d: string[] = [];
      const pu = units[lu - 1];
      // R-MELODY-KIND A10: a passage word takes its own accent's rest but not a paseq's: golden b30-6b, Spiro Est 8:15
      // w2 YFCF74)05 (munach + paseq, EST8:15 ATTRIB="2") is followed at once by w3 (mark 9728), no `[JH<326,>-]`.
      const lu0 = passageOf.has(`${v}|${wi}`) && units[lu].beforePesik ? { ...units[lu], beforePesik: false, disjunctive: isDisjunctive(units[lu].name.replace(/_LEGARMEH$/, '')) } : units[lu];
      const r = lu0.rest ?? restAfter(lu0, d, opts.tehillim ? { table: REST_AFTER_TEHILLIM,
        key: units[lu].name === 'REVIA' && pu?.word === units[lu].word && pu.v === units[lu].v && (pu.code === '11' || pu.code === '71') ? 'REVIA_MUGRASH'
          : units[lu].name === 'REVIA' && oleHNext(units, lu) ? 'REVIA_KATON'
          : units[lu].name === 'PAZER' && (!pu || pu.v !== units[lu].v) ? 'PAZER_START' : undefined } : undefined);
      diag.push(...d);
      const rl = r && opts.shortenPauses && !lu0.beforePesik ? shortRest(r) : r;
      if (rl) out.push({ kind: 'rest', ms: dur2ms(rl, bpm), letter: rl, verse: vin.ref, afterWord: wi, unit: lu });
    });
  });
  if (trace) { trace.units.push(...units); trace.diag.push(...diag); }
  return out;
}

/**
 * R-REVIA-KATON (widened): the words between unit `i` (a REVIA) and the next word with an OLEH have only a MERCHA or
 * a ZARKA (02, tsinnor) each. Golden ps-book1 15:5 (AL-NFQI81Y LO71) LF60QF71X, 35:10 Y:HWF81H MI71Y KF60MO71W/KF;
 * ps-book3 74:9 )O75WTOT"81Y/NW. LO71) RF60)I71YNW. (a MERCHA between); 5:11 ):E35LOHI81YM YIP.:LW.02
 * MI75/M.O(:ACO93WT"60Y/HE71M, m506 106:47 ):ELOH"81Y/NW. W:/QAB.:C/"25NW.02 MIN-HA/G.O60WYI71M (a ZARKA between; was
 * R-REST-REVIA-ZARKA): rest s (163). A galgal word between keeps e. (1:3 K.:/("C02 $FT93W.L (A75L-P.AL:G"60Y, 14:2,
 * 28:1, 30:8, 96:13, 98:9, 100:3 …: 14 verses went red when any conjunctive was let through). R-REVIA-KATON-GALGAL
 * (reference b48, below) is that galgal clause on the oleh's own word (one case, 44:4).
 */
function oleHNext(units: TropeUnit[], i: number): boolean {
  const v = units[i].v;
  const onWord = (w: number) => units.filter((u) => u.v === v && u.word === w);
  for (let j = i + 1; j < units.length && units[j].v === v; j++) {
    const word = onWord(units[j].word);
    if (word.some((u) => u.name === 'OLEH')) {
      // R-REVIA-KATON-GALGAL (reference b48): …not when a galgal on the oleh's own word keeps the stress (S4i: a 93 before the
      // 60 and no yored after it on the word): golden ps-book2 44:4 )F81REC? W./Z:ROW(/FM02 LO)-HOW$I93Y(F60H rests e.
      // (489). With a yored on the word the galgal is secondary and the rest stays s (5:11 MI75/M.O(:ACO93WT"60Y/HE71M).
      const o = word.findIndex((u) => u.name === 'OLEH');
      return !(word.some((u, k) => k < o && u.code === '93') && !word.some((u, k) => k > o && u.name === 'MERCHA'));
    }
    if (!word.every((u) => u.name === 'MERCHA' || u.name === 'ZARKA')) return false;
    j = units.indexOf(word[word.length - 1]);
  }
  return false;
}

/** The last accent code of a word's ketiv part (after its `*`), if any. */
function ketivAccent(tokens: VerseIn['words'][number]['tokens']): string | undefined {
  const k = tokens.findIndex((t) => t.t === 'kq' && t.kind === 'ketiv');
  if (k < 0) return undefined;
  let code: string | undefined;
  for (const t of tokens.slice(k + 1)) if (t.t === 'letter') for (const m of t.marks) if (m.kind === 'accent' && !NOT_A_UNIT.has(m.code)) code = m.code;
  return code;
}

/**
 * R-MAHPAKH-SHEWA-STRESS (reference b50, runtime probe; tt-zlsq): the unit after its word's own mahpakh (70) takes as its word's
 * stress the syllable that lies as many syllables before its own as its pre-tonic syllables hold vocal shewas (the
 * stress counted as if the shewas were no syllables). Its upbeats still go on every syllable before its own, compressed
 * as k = the syllables before that stress (B-S3's tonic), and it sings past the stress (R-PASHTA-PAST-STRESS): a falling
 * last note is not sung. Returns that syllable, or null (no 70 before the unit on its word, or no vocal shewa).
 * Golden b50-2 Qoh 1:7 $E70/HA/N.:XFLIYM03 (Rosowsky/JTS PASHTA ^f#8 C#8 b4): HA NA CHA sing f# as k = 2 (`NN AX<122>`, not
 * k = 3's 82), then `L 'IY<326,277>M` and no b (marks 253–256); the reference's probe (the same notes re-pitched ^c8 e8 g4,
 * RISING) sings the g on the stress as well (`'IY<652,196>M`, probe mark 257): the drop is A2's falling last note with no
 * post-tonic syllable to move to. Spiro (b40-2, ASSIMILATE_RHYTHM, PASHTA ^e8 b6): k = 2 + A6 1 = 3 (`NN AX<82>`), which
 * R-A6-MAHPAKH used to read as k = 3 without A6. Song 1:7 $E70/)FH:ABFH03 (b40-1, b44-3: no shewa, chataf HA1) sings both
 * notes; the pashta alone on the same letters (Qoh 1:7 w1 K.FL-HA/N.:XFLIYM03) sings k = 4 and both. The rule reaches two
 * words in readings.jsonl: Qoh 1:7 and Ps 65:9 WA/Y.I70YR:)63W.05. Widened to every unit after another on its word (63,
 * 74, 11 …) it is red in 213 gate tests: the rule is the mahpakh's.
 * SCOPED TO PASHTA (reference b53 item 4, runtime probe): the reference re-pitched Syrian KADMA BEFORE=PESIK `^d8 d3 e4` to end
 * FALLING (c4). At Ps 65:9 the KADMA after its word's mahpakh SINGS the c, as its own mark (b53 mark 218 `'U <652,131>`),
 * just as the controls with no mahpakh do (65:6 mark 137, 65:14 mark 380): the drop is contradicted for a KADMA. The
 * rule is split in what the evidence says: (1) the drop (pastStress) has only ever been seen on a PASHTA (R-PASHTA-PAST-
 * STRESS, Gen 6:5, 6:7; Qoh 1:7) and is contradicted on a KADMA; (2) the stress recount (k) is seen only on Qoh 1:7's
 * PASHTA; Ps 65:9 is silent on it (the recount lands on the shewa R: itself, the KADMA's one pre-tonic syllable, and both
 * counts sing `R AX<122>`). So both parts are kept to the PASHTA. Equally consistent, and equal on every word of
 * readings.jsonl: recount for any unit with the drop alone PASHTA's; or no recount when it lands on a vocal shewa.
 * UNVERIFIED in mechanism: one word (Qoh 1:7) decides it.
 */
export function mahpakhShewaStress(syls: Syllable[], u: TropeUnit, prev: TropeUnit | undefined): number | null {
  if (u.name !== 'PASHTA') return null;
  if (!prev || prev.code !== '70' || prev.v !== u.v || prev.word !== u.word) return null;
  const n = syls.slice(u.syllables[0], u.stressSyl).filter((x) => x.kind === 'shewa').length;
  return n ? u.stressSyl - n : null;
}

const ref = (u: TropeUnit) => `${u.verse.book} ${u.verse.chapter}:${u.verse.verse}`;
