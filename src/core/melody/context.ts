// Context selection: which CONTEXT of a TROPE plays for a unit. Pure. Plan Task 8.
// Precedence: the FIRST matching non-DEFAULT context in document order wins; with none, the (last) DEFAULT.
// This is the sibling's static trace of the selector at 022218fb (TROPE-TO-VOICE §11.2: "no specificity ranking
// or last-match replacement"). UNVERIFIED R-CTX (live check L4 pending). The golden range has no unit where
// document order and "most attributes" disagree (tests/corpus/melody-golden.test.ts lists every collision).
import type { Context, Style, TropeDef } from './tropedef';
import type { TropeUnit } from './units';

/** What a context predicate can see about a unit. */
export type UnitView = {
  name: string;
  prev?: string | null; next?: string | null; prev2?: string | null; next2?: string | null;
  groupHead?: string; outerHead?: string; onOneWord?: boolean; syllableCount?: number; stressSyl?: number; mileil?: boolean;
  endOfAliyah?: boolean; endOfBook?: boolean; endOfChapter?: boolean; eocCarry?: boolean; eobCarry?: boolean; startOfVerse?: boolean; beforePesik?: boolean; prevDisjunctive?: boolean;
  /** the unit before is on the same word */ prevOnWord?: boolean;
  attribs?: readonly string[];
};

export type Selection = {
  trope: string; context: Context; contextIndex: number;
  /** every non-DEFAULT context that matched (document order); >1 = precedence matters (L4) */ matched: number[];
  diag: string[];
};

const PASSAGE = new Set(['SONG_OF_MOSES', 'IN_CREATION_DAY', 'IN_JOURNEY', 'ATTRIB']);

/**
 * One attribute. Returns null for an attribute this engine does not know (the context then never matches and a
 * diagnostic is recorded). A value starting with `x` (`xTIPCHA`, `xxxDARGA`) never matches (UNVERIFIED: the
 * disabling convention is inferred).
 */
export function attrHolds(key: string, value: string, u: UnitView): boolean | null {
  if (/^x/.test(value)) return false;
  const T = value.toUpperCase() === 'TRUE';
  switch (key) {
    // P4: BEFORE=PESIK holds for the unit a paseq follows, in Tehillim only (the caller sets beforePesik): golden m5-3
    // Psalm 150:1 YF63H.05 sings KADMA BEFORE=PESIK `^d d3 e4` (marks 3–4), but golden m5-4 Yerushalmi Gen 1:21
    // HA95/XAY.F74H05 (PAZER group) sings MUNACH DEFAULT although the style has MUNACH BEFORE=PESIK (mark 1141).
    // L1 (narrowed to the one captured pair, every style): MERCHA's BEFORE=MUNACH also holds before MUNACH_LEGARMEH. Golden m553c-custom-
    // torahfull-play.txt Ex 20:4 WA/):A$E71R before B.A/M.A74YIM05 (MUNACH_LEGARMEH) sings MERCHA BEFORE="MUNACH"
    // `^g g g` (marks 636–638, all 207 Hz), not the DEFAULT `^c g e` (the tropedef's own comment on that context:
    // "Should be Before MUNACH_LEGARMEH"). Not Torah-only: golden m663-2 (Haftarah style) 1SA20:21 sings the same pair
    // the same way (mark 160, reference msg 50669).
    // R-BEFORE-LEGARMEH-BASE (reference b85, widening L1): BEFORE compares the next unit's BASE name, so a munach legarmeh is
    // "MUNACH" there, and BEFORE="MUNACH_LEGARMEH" never holds. Golden b85-2-shmini-haf (N.Schwartz Haftarah, Sh'mini
    // Atzeret Sephardim and Chabad, 1Ki 8:54-66) sings 1Ki 8:65 MI/L.:/BO71W) before X:AMF74T05 (MUNACH_LEGARMEH, sung
    // as one: `^d d d e f d g`) with MERCHA DEFAULT `^d6 f10 d4` (`M IY<489,165> | L AX<163,165> | V 'O<326,196>-
    // 'O<652,165>`, marks 783-786), not the style's MERCHA BEFORE="MUNACH_LEGARMEH" `^d8 d4` (ours: one note, one mark
    // fewer). The data's 39 "Should be Before MUNACH_LEGARMEH" comments sit on MERCHA BEFORE="MUNACH" contexts written
    // MUNACH (consistent: a legarmeh is MUNACH to BEFORE). The data's other BEFORE="MUNACH_LEGARMEH" is Zemel's MERCHA (Torah;
    // no capture). Applies to every trope (L1 was MERCHA only). Reach (every style over its books): 22 merchas go to
    // their DEFAULT (9 N.Schwartz Haftarah, 13 Zemel Torah) and 3 Yerushalmi PASHTAs (Exo 29:22, 32:1, Lev 7:21)
    // newly take PASHTA BEFORE="MUNACH". UNVERIFIED for any trope but MERCHA (no capture), and for AFTER.
    case 'BEFORE': return (u.next === 'MUNACH_LEGARMEH' ? 'MUNACH' : u.next) === value
      || (value === 'PESIK' && !!u.beforePesik);
    // P6: AFTER=DISJUNCTIVE holds after any disjunctive (golden m5-3 Psalm 150:6 HA75L:LW.-YF75H.00 after the REVIA
    // YF81H.: SILLUQ AFTER=DISJUNCTIVE `^d e4`, marks 138–141)
    // R-MERCHA-MUGRASH: a mercha before the revia on its own word is the revia's mugrash (golden m506-book4 92:3
    // WE/):EM71W.NF]-T/:KF81 sings REVIA AFTER=MUGRASH `CZ 'AH<652,165> | 'AH<326,147>`, rest s; 22 such words in Psalms)
    // R-BRACKET3-REVIA (settled, reference b11): not when the revia's next unit is an OLEH. Then the 71 is a MERCHA and the
    // revia a revia katan (the original's status bar: "MERCHA with REVIA KATAN"), REVIA BEFORE=OLEH `^d d9 e9 f9 g4 f8`
    // (golden b11-psa22-26 M"71/)IT./:KF81]3 marks 671–679, b11-psa31-19 T."71)FLA81M:NFH]3 595–602; ps-book1 the same)
    case 'AFTER': return u.prev === value || (value === 'DISJUNCTIVE' && !!u.prevDisjunctive)
      || (value === 'MUGRASH' && u.prev === 'MERCHA' && !!u.prevOnWord && u.next !== 'OLEH');
    // Two positions away. R-BB-ZARKA-TWICE (reference b71): a zarqa written twice on its word (82 … 02) is one unit but two
    // positions (unitView next2/prev2). Golden b71-3 (Moroccan (Idelsohn), Nitzavim+Vayeilech whole) Deu 31:14
    // QF35R:B74W. before YFME82Y/KF02 LF/MW.T01 sings MUNACH DEFAULT `^f8 f8` (`K AH<326,174> | R AX<82,174> |
    // V 'U<326,174>`, marks 3341-3343), not MUNACH BEFORE_BEFORE="SEGOL" `^C4 C4` (ours was `<489,261>`): the munach's
    // second position on is the zarqa's own. Where the zarqa is written once (02 only) the context holds: Gen 1:7, 1:28,
    // Exo 34:18, Lev 16:21 w6 (b45, b70 goldens, mark for mark), the same MUNACH ZARKA SEGOL run. UNVERIFIED: whether the
    // other companions (31 of segolta, 44/24 of the telishas) count likewise (no BEFORE_BEFORE capture crosses one).
    case 'BEFORE_BEFORE': return u.next2 === value;
    case 'AFTER_AFTER': return u.prev2 === value;
    // R-TROPEGROUP-NONE (reference b58): the spelling TROPEGROUP (no underscore; 16 contexts in the data) is no condition: a
    // context with it matches as if it were absent. Golden b58-est4-chabad (Chabad, Esther Ch. 4, Play to end of Aliyah)
    // sings Est 4:1 &A73Q (sak, a TIPCHA before the ETNACHTA, in the EICHAH passage) with TIPCHA ATTRIB="EICHAH"
    // TROPEGROUP="SILLUQ" `^a- a- g f` (`S 'AH<326,293>- | 'AH<326,277>- | 'AH<326,247>K`: D Db B at PITCHBEND +6), not
    // the bare ATTRIB="EICHAH" `^e- e-` after it (read as TROPE_GROUP, it is not in the SILLUQ group: ours sang one note,
    // `<326,220>`); the shot b58-est4-chabad-staff.png draws sak D5 Db5 B4. Before, read as TROPE_GROUP and alike.
    // Holds on the gates of the other uses: Jacobson Esther MUNACH TROPEGROUP="TEVIR" (its last context, after every
    // BEFORE one) and the Binder-family MUNACH/ETNACHTA SONG_OF_MOSES=… TROPEGROUP="ZAKEF_KATON" (speak-b31 Avery/Binder).
    case 'TROPEGROUP': return true;
    case 'TROPE_GROUP': {
      // E1: the silluq's group is written SOF_PASUK; a disjunctive also belongs to the clause of the next head (TIPCHA
      // before SILLUQ is in SOF_PASUK: golden m5-2 Esther, every verse; docs/M5-HAFTARAH.md)
      // R-GROUP-PASSAGE (reference b44-3): TROPE_GROUP="END_OF_CHAPTER" (END_OF_ALIYAH, END_OF_BOOK) names the closing extent,
      // not a head: it holds where that flag holds. Golden b44-3 Song 1:17 **RAHIY+/"73NW. (Rosowsky/JTS, Play to end of
      // Aliyah = the chapter) sings TIPCHA END_OF_CHAPTER="TRUE" TROPE_GROUP="END_OF_CHAPTER" `^D D C#12 b12 a12 b12 C#8 b4`
      // (marks 638–646), not the DEFAULT `^f# a f#`. Not where END_OF_CHAPTER is only carried (R-EOC-CARRY): golden b40
      // extra Qoh 3:1 LA/K.O73L in Rosowsky/JTS sings the plain TIPCHA (marks 2453–).
      // R-GROUP-ALIYAH (reference b45-3): END_OF_ALIYAH and END_OF_BOOK are NOT passage names here: they are compared as head
      // names, like any group, so they never hold. Golden b45-3 (Moroccan (Idelsohn), B'reisheet Rishon, Play to end of
      // Aliyah) ends Gen 2:3 LA75/(:A&O75WT00 with SILLUQ DEFAULT `^g8 ^C8 a4` (`L AH<326,196> | AL A1<326,261> |
      // S 'O<652,220>T`, marks 1596–1598), not its TROPE_GROUP="END_OF_ALIYAH" `^a8 g2`, though that verse closes the
      // aliyah (END_OF_ALIYAH="TRUE" contexts hold there in every b41 Rishon style). The data's only TROPE_GROUP=
      // END_OF_ALIYAH/END_OF_BOOK contexts are this style's MERCHA, TIPCHA and SILLUQ; its MERCHA and TIPCHA ones have the
      // notes of their TROPE_GROUP="SOF_PASUK" context, so the SILLUQ is the only one a capture can tell. UNVERIFIED
      // whether END_OF_CHAPTER holds by this attribute or only by the END_OF_CHAPTER="TRUE" beside it (b44-3's one use).
      // R-GROUP-BOOK-EOC (reference b59, as R-GROUP-BOOK below): nor where the extent ends its BOOK (END_OF_BOOK). There
      // END_OF_CHAPTER="TRUE" still holds (a book's last verse ends its chapter: R-TUTOR-EOB-EOC), but the extent is not
      // in the END_OF_CHAPTER group. Golden b59-rks-m13b-rosowskyjts (RKS Tutorial "The melody of End of Chapter
      // phrases", each phrase `]B`, Rosowsky/JTS): MERCHA BEFORE="TIPCHA" END_OF_CHAPTER="TRUE" `^d f#8` holds (`CZ
      // 'AH<326,185>`, mark 1), and the TIPCHA sings its DEFAULT `^f# a f#` (`T IY<326,185> | CH 'AH<326,220> |
      // 'AH<326,185>`, marks 2–4), not this context's `^D D C#12 …`. UNVERIFIED at a reader's book end (no capture).
      if (value === 'END_OF_CHAPTER') return !!u.endOfChapter && !u.eocCarry && !u.endOfBook;
      // R-GROUP-BOOK-END (reference b75): unlike END_OF_ALIYAH, TROPE_GROUP="END_OF_BOOK" DOES name the closing extent of the
      // verse that ends its book (B1's extent), and holds there. Golden b75-5-bchukotai (Moroccan (Idelsohn), B'chukotai
      // "Shabbat", toolbar Play) sings Lev 27:34 B.:/HA90R SIYNF75Y00 at the end of Sh'vi'i AND of the Maftir with TIPCHA
      // TROPE_GROUP="END_OF_BOOK" `^f10 g8` and SILLUQ TROPE_GROUP="END_OF_BOOK" `^a8 g2` (`B AX<122,174> | H 'AH<326,196>R |
      // S IY<326,220> | N 'AH<1304,196>Y`, marks 3662-3666 and 3800-3804), not the DEFAULTs `^b-8 a8` and `^g8 ^C8 a4`
      // that the reading's other aliyah ends sing (R-GROUP-ALIYAH; Shishi's end 27:28, marks 3428-3430). This style holds
      // the data's only TROPE_GROUP="END_OF_BOOK" contexts (MERCHA, TIPCHA, SILLUQ), so the rule reaches the closing
      // extents of the five Torah book ends in Moroccan (Idelsohn); Lev 27:34 is the one captured. UNVERIFIED where
      // END_OF_BOOK is only carried (B2, Simchat Torah's Gen 1:1): left out there, as END_OF_CHAPTER is at R-EOC-CARRY.
      if (value === 'END_OF_BOOK') return !!u.endOfBook && !u.eobCarry;
      const want = value === 'SOF_PASUK' ? 'SILLUQ' : value;
      // R-GROUP-BOOK (reference b55): the closing extent of the verse that ends its book (END_OF_BOOK) is not in the SOF_PASUK
      // group. Golden b55-lev27-halab (Syrian Halab, B'har+B'chukotai Maftir, Play to end of Aliyah) sings Lev 27:34
      // B.:/HA73R (TIPCHA before the book's last silluq) with TIPCHA DEFAULT `^e/ c8 d4` (`B <0,201> | H 'AH<326,165> |
      // 'AH<652,185>R`, marks 6209–6211), not its TROPE_GROUP="SOF_PASUK" `^c d4`; the same style's END_OF_ALIYAH extent
      // keeps the group (golden b41-gen-rishon-halab Gen 2:3 ):ELOHI73YM sings TROPE_GROUP="SOF_PASUK"), and so does a
      // tipcha right after the etnachta (b41 Gen 1). UNVERIFIED where END_OF_BOOK is only carried (B2); and for any other
      // group name than SOF_PASUK in that extent (a book's last verse ends in a SOF_PASUK clause by construction).
      if (want === 'SILLUQ' && u.endOfBook) return false;
      // R-GROUP-GERESH (reference b44-1): a 61 heads its group as GERESH whether its melody is AZLA (milra) or GERESH; the
      // AZLA melody name is not a group name. Golden b44-1 Gen 2:7 Y:HWF63H before ):ELOHI61YM (Schubert): KADMA DEFAULT
      // `^g C6` (`AL A1<326,207> | D O<326,207> | N 'AH<489,277>Y`, marks 2009–2011), not KADMA BEFORE="AZLA"
      // TROPE_GROUP="AZLA" `c4 f4` (the data's only TROPE_GROUP="AZLA").
      const g = (h?: string) => (h === 'AZLA' ? 'GERESH' : h);
      return g(u.groupHead) === want || g(u.outerHead) === want;
    }
    case 'ON_ONE_WORD': return !!u.onOneWord === T;
    // C5: the stress is on the word's FIRST syllable (no pre-tonic syllable), so a two-syllable mileil word counts too
    // (golden m5-4 Yerushalmi Gen 1:6 B.:YN MA73YIM: TIPCHA AFTER=MERCHA MONOSYLLABIC `^g g e`, 1:20 $E73REC `^a a e`).
    // A word without stress information falls back to one syllable.
    case 'MONOSYLLABIC': return (u.stressSyl !== undefined ? u.stressSyl === 0 : u.syllableCount === 1) === T;
    // R-MONOSYLLABLE (reference m519, tt-handoff/speak/m519-casablanca-rising-on.txt): MONOSYLLABLE (the data's one use:
    // Casablanca SILLUQ, after its DEFAULT) is not MONOSYLLABIC: it is no condition, so that context sings every silluq.
    // Its notes d8 g8 e-3 are all main: Gen 1:1 ha'arets sings HA d (FILL), 'A d g, RETS e- (moved, A2), marks 19–22;
    // 1:3 y'hi-or (milra) HI d (FILL), 'OR d g e- (marks 97–100). Read as MONOSYLLABIC it matched no silluq of the
    // capture: the DEFAULT's ^d ^g sang (A8 truncated them to g on HA), 73 + 39 verses red.
    case 'MONOSYLLABLE': return true;
    case 'MILEIL': return !!u.mileil === T; // UNVERIFIED semantics
    case 'END_OF_ALIYAH': return !!u.endOfAliyah === T;
    case 'END_OF_BOOK': return !!u.endOfBook === T;
    case 'END_OF_CHAPTER': return !!u.endOfChapter === T;
    case 'START_OF_VERSE': return !!u.startOfVerse === T;
    // P2: IS / is names the context (Tehillim: IS="REVIA MUGRASH", is="Yored"); it is a label, not a condition
    // (golden m5-3 Psalm 150:1 11HA95L:L81W./HW. sings REVIA AFTER=MUGRASH IS="REVIA MUGRASH" `^f e4 d8`). UNVERIFIED
    // for the lowercase prose labels (is="not by itself and after …" sits on DEFAULT contexts only).
    case 'IS': case 'is': return true;
    default:
      if (PASSAGE.has(key)) return (u.attribs ?? []).includes(T ? key : value);
      return null;
  }
}

/** Does a non-DEFAULT context match? (all attributes other than DEFAULT must hold: C2 conjunction) */
export function contextMatches(c: Context, u: UnitView, diag?: string[]): boolean {
  for (const [k, v] of Object.entries(c.attrs)) {
    if (k === 'DEFAULT') continue;
    const r = attrHolds(k, v, u);
    if (r === null) { diag?.push(`unknown context attribute ${k}=${v}`); return false; }
    if (!r) return false;
  }
  return true;
}

const isDefault = (c: Context) => (c.attrs.DEFAULT ?? '').toUpperCase() === 'TRUE';

/** Context of one TROPE for a unit (document order; nested CONTEXTs are not evaluated, §11.2). */
export function selectIn(def: TropeDef, u: UnitView, eocStyle = true): { index: number; matched: number[]; diag: string[] } {
  const diag: string[] = [];
  const matched: number[] = [];
  let fallback = -1;
  // R-THEME-EOC (reference b11 + b12): a unit in a MELODY ATTRIB passage (Spiro's Eichah themes) that is also in its
  // chapter's closing phrase (END_OF_CHAPTER) matches only a context that names its ATTRIB and nothing else; else
  // DEFAULT. Golden Lam 3:66 (Theme C, the end of Ch. 3), alike in b11-lam-ch3-only-play (the call's end) and
  // b12-1-lam3-66-…-ch3+4-ticked (Ch. 4 follows): TIPCHA MI/T.A73XAT DEFAULT `^a- a- g f6` (not THEME C TROPE_GROUP=
  // SOF_PASUK AFTER=ZAKEF_KATON, not END_OF_CHAPTER), MERCHA $:M"71Y DEFAULT `^c a-4` (not THEME C …, END_OF_CHAPTER
  // BEFORE=SILLUQ, or even the plain BEFORE=SILLUQ), SILLUQ THEME C (the bare ATTRIB context). 3:36 (same accents,
  // Theme C, mid-chapter) keeps its theme contexts, and so do Gen 1:31's IN_CREATION_DAY words at their chapter end
  // (golden m16-c; a B3 passage key, not an ATTRIB value). UNVERIFIED in its mechanism.
  // R-THEME-EOC-STYLE (reference b58): only in a style that has END_OF_CHAPTER contexts (`eocStyle`; Spiro's Eichah has 5).
  // Est 3:15 w10-16 is an EICHAH passage of "Ashkenazic - Chabad" (no END_OF_CHAPTER context) at Ch. 3's end, and
  // b58-est4-chabad-staff.png (the run-on before 4:1) draws its v'-ha-IR as MERCHA ATTRIB="EICHAH" BEFORE="TIPCHA"
  // (A4 A4 D♮5 = ^e- a-4 at +6) and its shu-SHAN as the first TIPCHA context (D5 D5 Db5 B4), so the chapter end changed
  // nothing there; the 2 marks that SHAN's melisma adds are the 2 by which ours was short of the golden's first mark
  // (4307) in b58-est4-chabad. Spiro (no END_OF_CHAPTER context either) agrees: staff/e58-est4-spiro-staff.png draws
  // 3:15's IR C5 (the theme's `a-`, not R-THEME-EOC's `g`). In the data the rule moves nothing else: every megillah
  // chapter of every style without such a context melodises the same with the gate forced open, except Est 3:15 in
  // Chabad, Spiro and Jacobson (staff-b58 red tests). Spiro's Eichah, Rosen/JTS, Rosowsky/JTS, Esther Binder: No detours
  // and Esther Binder - JTS keep R-THEME-EOC. UNVERIFIED: "the style has END_OF_CHAPTER contexts" vs another split of the
  // same styles (bead tt-tul9).
  const attribs = u.attribs ?? [];
  const themed = eocStyle && !!u.endOfChapter && def.contexts.some((c) => c.attrs.ATTRIB !== undefined && attribs.includes(c.attrs.ATTRIB.toUpperCase()));
  const bareAttrib = (c: Context) => Object.keys(c.attrs).every((k) => k === 'ATTRIB' || k === 'IS' || k === 'is')
    && attribs.includes((c.attrs.ATTRIB ?? '').toUpperCase());
  def.contexts.forEach((c, i) => {
    if (isDefault(c)) { fallback = i; return; }
    if (themed ? bareAttrib(c) : contextMatches(c, u, diag)) matched.push(i);
  });
  // R-ATTRIB-FIRST (reference b25 2, golden b25-2 Mattot-Masei R'vi'i, "Ashkenazic - J.Jacobson"): a matching context that
  // names the word's MELODY ATTRIB passage (ATTRIB="JOURNEYS1" on a NUM33:15 word) wins over every other match, earlier
  // ones included. Num 33:15 B.:/MID:B.A71R (JOURNEYS1) sings MERCHA ATTRIB=JOURNEYS1 BEFORE=SILLUQ `^g8 g4` (#20), not
  // the plain BEFORE=SILLUQ `^g8 g4 e4` (#11); 33:16 MI/M.ID:B.A74R (JOURNEYS2) MUNACH ATTRIB=JOURNEYS2 BEFORE=ETNACHTA
  // `^C8 C4` (#27), not BEFORE=ETNACHTA (#19); the same at 33:17, 33:19, 33:20. In document order (first match) these
  // five words were the capture's only differences. The flip (doc order back): red.
  const own = matched.find((i) => { const a = def.contexts[i].attrs.ATTRIB; return a !== undefined && attribs.includes(a.toUpperCase()); });
  if (own !== undefined) return { index: own, matched, diag };
  // R-ATTRIB-ONLY (reference b33, golden b33-1 first marks and b30-6b; docs/M2-RESEARCH.md 2026-12-05 b33): a unit in an
  // ATTRIB passage whose trope HAS contexts for that ATTRIB, none of which matches, sings the DEFAULT, not a plain
  // context. Spiro's Esther MUNACH has ATTRIB=EICHAH BEFORE=ZAKEF_KATON only: its four EICHAH munachs before an
  // etnachta (1:7 w5, 2:6 w8, 7:4 w6, 8:6 w6) sing the DEFAULT `^f a- g`, one note more than the plain BEFORE=ETNACHTA
  // `^c f`, which is exactly the mark Spiro was short in each of Est 1:1-2:4, 2:5-5:14, 7:1-7:10 and 8:1-8:14 (none in
  // 6:1-6:14). A trope with no context for the passage keeps document order: the wider rule (any ATTRIB passage) is
  // red on the Song of Moses (b31), the Journeys (b31 3a) and Simchat Torah (m5) gates. UNVERIFIED: the pitches.
  const ownTrope = attribs.length > 0 && def.contexts.some((c) => c.attrs.ATTRIB !== undefined && attribs.includes(c.attrs.ATTRIB.toUpperCase()));
  if (ownTrope && matched.length && fallback >= 0) return { index: fallback, matched, diag };
  if (matched.length) return { index: matched[0], matched, diag };
  if (fallback >= 0) return { index: fallback, matched, diag };
  diag.push('no matching context and no DEFAULT: first context used');
  return { index: 0, matched, diag };
}

const EOC_STYLE = new WeakMap<Style['tropes'], boolean>();
/** R-THEME-EOC-STYLE: the style has a context naming END_OF_CHAPTER (attribute or TROPE_GROUP value). */
function hasEocContexts(style: Style): boolean {
  let v = EOC_STYLE.get(style.tropes);
  if (v === undefined) {
    v = [...style.tropes.values()].some((t) => t.contexts.some((c) => 'END_OF_CHAPTER' in c.attrs
      || Object.values(c.attrs).some((x) => x.toUpperCase() === 'END_OF_CHAPTER')));
    EOC_STYLE.set(style.tropes, v);
  }
  return v;
}

/**
 * Trope look-up with name fallback: `*_LEGARMEH` → base name. A missing trope is a diagnostic, never silence: the
 * caller gets null and must report it.
 */
export function selectContext(style: Style, u: UnitView): Selection | null {
  let trope = u.name;
  const diag: string[] = [];
  let def = style.tropes.get(trope);
  if (!def && trope.endsWith('_LEGARMEH')) {
    trope = trope.slice(0, -'_LEGARMEH'.length);
    def = style.tropes.get(trope);
    diag.push(`no ${u.name} in style: ${trope} used`);
  }
  if (!def || !def.contexts.length) return null;
  const r = selectIn(def, u, hasEocContexts(style));
  return { trope, context: def.contexts[r.index], contextIndex: r.index, matched: r.matched, diag: [...diag, ...r.diag] };
}

/** The view of units[i] that context predicates see. */
export function unitView(units: TropeUnit[], i: number, sylCount: (u: TropeUnit) => number): UnitView {
  const u = units[i];
  const at = (j: number) => (j >= 0 && j < units.length && units[j].v === u.v ? units[j].name : null);
  const n = sylCount(u);
  return {
    // R-PESIK-WORD (units.ts): a paseq that is no unit's stands between a unit with `pesik` and the next one; R-PESIK-AFTER:
    // so does a legarmeh's paseq (`pesikAfter`) for the unit after it
    name: u.name, prev: units[i - 1]?.pesik || (units[i - 1]?.pesikAfter && units[i - 1].v === u.v) ? 'PESIK' : at(i - 1), next: u.pesik ? 'PESIK' : at(i + 1), prev2: units[i - 1]?.twice ? at(i - 1) : at(i - 2), next2: units[i + 1]?.twice ? at(i + 1) : at(i + 2), groupHead: u.groupHead, outerHead: u.outerHead,
    onOneWord: u.onOneWord, syllableCount: n, stressSyl: u.stressSyl, mileil: u.stressSyl < n - 1,
    endOfAliyah: u.flags.endOfAliyah, endOfBook: u.flags.endOfBook, endOfChapter: u.flags.endOfChapter, eocCarry: u.flags.eocCarry, eobCarry: u.flags.eobCarry,
    startOfVerse: i === 0 || units[i - 1].v !== u.v, attribs: u.flags.attribs,
    prevDisjunctive: i > 0 && units[i - 1].v === u.v && units[i - 1].disjunctive && !units[i - 1].pesikAfter,
    prevOnWord: i > 0 && units[i - 1].v === u.v && units[i - 1].word === u.word,
  };
}
