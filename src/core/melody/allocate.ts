// Context notes × a unit's syllables → per-syllable notes with adjusted DURATION integers. Pure. Plan Task 9.
// Every rule is golden-derived (docs/M2-RESEARCH.md R-ALLOC); the rule ids are recorded on each note (`rule`).
import type { Note } from './tropedef';
import type { Syllable } from '../syllables/syllabify';
import { roundHalfEven, pitchNumber } from './pitch';
import { durationToken } from './duration';

export type Role = 'upbeat' | 'stressed' | 'posttonic';
export type SylNote = {
  pitch: string;
  /** XML DURATION as written */ code: string;
  /** adjusted integer fed to the 02268066 converter */ dur: number;
  /** D letter */ letter: string;
  role: Role;
  /** a copy of a note that also sounds on an earlier syllable (A3) */ copy: boolean;
  rule: string;
  diag?: string;
};

export type AllocUnit = {
  /** the word's syllables */ syllables: Syllable[];
  /** syllables this unit owns [first, last] */ owned: [number, number];
  stressSyl: number;
  /** this is the word's last unit (it owns the post-tonic syllables) */ last: boolean;
  /**
   * A6 (ASSIMILATE_RHYTHM): the upbeats are compressed as if there were one more pre-tonic syllable (k + 1). Set by
   * the engine when the style has ASSIMILATE_RHYTHM="True" and the previous unit is not a disjunctive (a conjunctive
   * runs on into this word). Golden: m5-1 haftarah, docs/M5-HAFTARAH.md H2.
   */
  assimilate?: boolean;
  /**
   * K2: pre-tonic syllables lent by a ketiv's read prefix (units.ts joinKetivPrefixes). When the qere has no pre-tonic
   * syllable of its own (its upbeats would have been dropped), the upbeats sung on the lent syllables are compressed
   * as k = 0: golden m663-2 1SA20:38 )ET-*HA/X"CIY **HA74/XIC.I80YM, MUNACH's upbeat a8 on )ET sings e. 489 (mark
   * 1251), where k = 1 gives e 326. Only a ONE-syllable lent prefix: golden m671-1 Ex 21:8 )A$ER-*LO) **L/OW (two lent
   * syllables) sings the normal count, 326 (marks 351-352, reference msg 50672). With pre-tonic syllables of its own the count
   * is all of them (K1, golden m461 Deut 33:9, k = 3).
   * R-LENT-UNIT (reference b65b 2): only when the unit is NOT its word's last (another accent follows on the word), and the
   * Psalm opening's empty `=` syllable (R-PSALM-EMPTY-SYL, events.ts) is such a lent syllable too. k = 0: 1Sa 20:38
   * (MUNACH before the word's 80), golden b65-7 Ps 144:1 B.F82R70W.K: and 28:1 )"82LE70Y/KF (TZINNORIT before the word's
   * mehuppakh: the empty note `'<489,147>`, mark 5; tt-wseg). The word's last unit counts the lent syllable (k = 1):
   * golden b65-7 98:1 $I70YRW. `'<326,147>` (its one unit), and ps-book1 21:2 MAH- **Y.F71GEL `M AH<326,147>` (was the
   * pinned R-KETIV-UPBEAT, K2's one counter-case). b65b 2: Ps 26:1 and 35:1 (units with syllables of their own, k = 2)
   * hold 326, Ps 14:1 (a two-word first stich) has no empty note.
   */ lent?: number;
  /**
   * B-S3: a blessing melody code sung after the word's stress (B-S1: on its own letter's syllable): the stressed
   * syllable. The upbeats still go on the syllables before the code's, but they are compressed as k = the syllables
   * before the STRESS. Golden b5-hy8-H18P (tt-hy8): ME95LEK:V05 ^b-9 on ME sings e. 489 (mark 15, k = 0),
   * W:LA(:AL95W.BATV57 ^g10 s. 245 (marks 177-180, k = 3, not 4), D.:BFRE95YKFVl29 the shewa t. 122 (mark 99, k = 2).
   */
  tonic?: number;
  /**
   * A11b (R-A6-POSTSHEWA): the word's post-tonic vocal shewa syllables (owned by this unit) that are NOT followed by a
   * dagesh letter. Each one adds 1 to the upbeat compression count, as A6 does. Golden b25 3c/3d Jer 9:12
   * W:/LO)-HF71L:]+KW. (MERCHA after a TIPCHA: W: `t` 82, LO `e` 326 = k 3 for 2 pre-tonic syllables, in the Common
   * Melody haftarah and in the Eichah runs alike), and it clears two known Tehillim diffs of the same shape (ps-book1
   * 18:39 W:/LO)-YU74K:]+LW. after a DECHI, m506 148:11 W:/KFL-$O71P:+"Y after a REVIA MUGRASH: were R-A6-LO-MAQAF and
   * R-A6-MUGRASH). ps-book1 36:13 W:/LO)-YF71K:LW. stays a known diff (R-A6-LO-MAQAF). The dagesh
   * clause: ps-book1 40:13 W:/LO)-YFKO74L:T.IY (L: before T.) compresses as k (LO `e`); counting it gave `s.`.
   */
  postShewa?: number;
  /**
   * R-PASEQ-TK (reference b65 2, 4): a TELISHA_KETANA before its word's paseq (`04=05`; the data's three: 1Sa 12:3
   * )ET-$OWR04=05, Eze 39:11 L:/GOWG04=05, Est 9:27 HA/Y.:HW.DIYM04=05). Two things, each seen in every capture of it:
   * (1) its upbeats are compressed one syllable less (k − 1; A6 still adds 1): golden b65-2b 1Sa 12:3 `JH<10,>EH<489,220>T`
   * (mark 299: D8 at k 0, e.; ours e 326 at k 1, after a REVIA, no A6), b65-2c Chabad Est 9:27 HA, HU `<326,247>` (11246,
   * 11248: k 3 + A6 − 1, e; ours s. 245 at 4), b65-4 Binder JTS (no A6) the shewa Y: `AX<122>` (11584: k 2, t.; ours t 82
   * at 3), m5-2 Binder: No detours the same; b65-2a Eze 39:11's shewa L: `AX<122>` is t. at k 1 + A6 and at k 1 + A6 − 1
   * alike; (2) a FALLING last note is not sung (as R-PASHTA-PAST-STRESS's: no post-tonic syllable to move to), the note
   * before it closing the word: every Esther style's TK falls (Chabad e-6 after f8, b65-2c 11252 `'IY<326,247>M`; Binder:
   * No detours b-4 after C8, m5-2 Est 9:27; Binder JTS 2-6 after e-12, b65-4 11592), the Haftarah Common Melody's rises
   * (C4 after b8) and is sung (b65-2a 604 `'O <652,196>G`, b65-2b 304 `'O <652,196>R`). Captures cannot tell "falling"
   * from "in Esther": the data's three words are two Haftarah (rising) and one Esther (falling in every style).
   */
  paseqTk?: boolean;
  /**
   * R-MELODY-KIND-DP (references b19 1b, b65 3): a passage word with two accents, a 33 (on the true stress) and its 03 (the
   * passage's singer, R-MELODY-KIND-UNITS): the 33's syllable. When the context's upbeats fill the syllables before the
   * 03's stress one each (u = k), that syllable sings the first main note too, after its upbeat, timed as an upbeat with
   * the B-S3 count (the syllables before the true stress): golden b19-1b Es18A QID.:$F33NW.03 (ctx 8 `^d10 ^d10 ^g8 g10`,
   * $F `'AH<245,247>` g10 at k 2, s., mark 31) and $EHEX:EYF33NW.03 (ctx 32 `^d10 ^d10 ^d10 ^g6 d4`, YF `'AH<489,185>` d4 at
   * k 3, e., mark 144); b65-3 Spiro and b65-3x Jacobson Est 10:2 (AL-S"33PER03 (ctx 12 `^f10 ^C8 C4`, S" `'EY<652>` C4 at
   * k 1, q, marks 12337 / 11803). Not when the first upbeat is repeated (u < k): Es18A ):ELOH"33YNW.03 (ctx 4, 16, 29
   * `^g10 ^C8|6 C8` on three syllables) sings no such note (marks of all three words as ours).
   */
  dpMain?: number;
  /**
   * R-LENT-SPLIT (reference b96 3): the syllables a ketiv's read prefix lent the qere (K2) when an EARLIER unit of the word
   * sings them and this is the word's last unit: they count in this unit's compression too. See LENT_SPLIT.
   */
  lentBefore?: number;
  /** A8: the style has TRUNCATE_EXTRA_UPBEATS="TRUE" (upbeats beyond the pre-tonic syllables are dropped) */
  truncate?: boolean;
  /** A9: the style has ADJUST_HIGH_MILEIL_LAST_NOTE="FALSE" (a rising last note moves to the post-tonic syllable) */
  noRisingCopy?: boolean;
  /**
   * R-PASHTA-PAST-STRESS / R-FILL-PAST-STRESS: the unit is the 03 after its word's 33 (events.ts), so it sings past
   * the stress the 33 marks: DOUBLE_PASHTA on the stress, PASHTA on the last syllable. Its last note still "moves to
   * the post-tonic syllable" (A2) and there is none left: a falling last note is not sung; a fill before it is k = 0.
   */
  pastStress?: boolean;
};

/**
 * R-LENT-SPLIT (reference b96 3; widens K2 / R-LENT-UNIT): a qere with a read prefix lent by its ketiv (K1/K2) and two units.
 * (1) The first unit, not the word's last, compresses its upbeats as k = 0 when every pre-tonic syllable it owns is lent,
 * whatever the number of lent syllables (it was one lent syllable only: 1Sa 20:38 )ET-). (2) The word's last unit, which
 * does not own the lent syllables, counts them in its compression as well (k + lent, then A6). Golden b96-3 (T'tzaveh
 * haftarah, Common Melody) Eze 43:11 W:/KFL-*CW.RFTOW **C63W.ROTF70/YW, KADMA on CU then MAHPAKH on TF: the KADMA's
 * upbeats on the lent W:/KFL- sing `V AX<163>`, `CZ O<489>L` (k 0; ours k 2: 122, 326), and the MAHPAKH's one upbeat on
 * RO sings `R O<245>` (k 1 + 2 lent + A6 = 4, s.; ours k 1 + A6, e 326), marks 143-147. Ex 21:8 )A$ER-*LO) **L/OW
 * (two lent syllables, ONE unit, the word's last) keeps the normal count, as before: (1) is for a unit that is not last.
 * docs/EXCEPTIONS.md E31.
 */
export const LENT_SPLIT = { on: true };

/**
 * R-EXTRA-A11 (reference b109 1): with two or more post-tonic syllables, a post-tonic syllable before the last (A11: it
 * passes the moved or copied last note on, short) sings the EXTRA notes (R-EXTRA) after it as well, each timed the A11
 * way, Round(d × 5/4) × 3 (× 3 on a vocal shewa: UNVERIFIED, as A11). The last post-tonic syllable sings them as before.
 * Golden b109-1 B'ha'alotcha in "Sephardic - Moroccan - (Idelsohn)", Num 11:26 HF/)O92H:EL/FH, ETNACHTA
 * `^a8 a4 c20 EXTRA`: 'O `a` 652, the chataf HE `E1<245,220>` (a: 5 × 3 = 15, s.) then `E1<61,131>` (c: 25 × 3 = 75, f.),
 * LAH `a` 652 then `c` 122 (marks 5387-5391). Without it the HE sang the `a` alone: one mark fewer, 32 characters. The
 * corpus's EXTRA notes: Idelsohn ETNACHTA, MUNACH_LEGARMEH, YETIV and Casablanca ETNACHTA (Torah). docs/EXCEPTIONS.md E38.
 */
export const EXTRA_A11 = { on: true };

/**
 * R-A11-ROUND (reference b201 6 and 9): A11's short note (a post-tonic syllable before the last passes the moved or copied note
 * on) is ONE rounding of d × 15/4, a half rounded up: Round(d × 5/4 × 3), where it was Round(d × 5/4) × 3. The two agree
 * on every code but 1 and 3 (and the ties 6 → 23, where half-even would give 22). Golden b201-6 (Yitro Triennial year 1,
 * Binder) Exo 18:7 HF/)O75HEL/FH and b201-9 (Ki Tissa, Binder) Exo 33:8 HF/)O75HEL/FH, SILLUQ DEFAULT `^g8 f8 c3`: the
 * chataf HE sings `H E1<326,138>` (c3: 11.25 → 11, e; marks 368 and 4921), LAH `c` 652 (A2, 4, q). Round(3 × 5/4) × 3 =
 * 12 sang s. 245 (red). Common Melody's `^g8 a6 f5` keeps s 163 (18.75 → 19; b151-3, b155-4), b2-3's code 6 t. 122
 * (22.5 → 23). The × 3 of a vocal shewa (A4) follows. docs/EXCEPTIONS.md E42.
 */
export const A11_ROUND = { on: true };
/** A11's short note: Round(d × 15/4), a half up (R-A11-ROUND), else the older Round(d × 5/4) × 3 */
export function a11Dur(code: string): number {
  return A11_ROUND.on ? Math.floor((int(code) * 15) / 4 + 0.5) : posttonicDur(code) * 3;
}

/** The DURATION integer (Val). A non-numeric code ("", "False") is not guessed silently: allocate() substitutes 8 and
 * marks the note with a diagnostic. */
const int = (code: string): number => {
  const n = Number(code);
  if (!Number.isFinite(n) || code.trim() === '') throw new Error(`UnknownDuration: XML DURATION ${JSON.stringify(code)}`);
  return n;
};
const safe = (code: string): { code: string; diag?: string } =>
  Number.isFinite(Number(code)) && code.trim() !== '' ? { code } : { code: '8', diag: `UnknownDuration ${JSON.stringify(code)}: 8 (e) used` };

/**
 * A1/A4/A5 upbeat compression: an upbeat note repeated on k pre-tonic syllables gets
 * Round(d × (1 + (k−1)/5)), and on a vocal shewa d × 3 first. The converter then gives
 * k=1: 8→e, shewa 24→t. · k=2: 10→e, shewa 29→t. · k=3: 11→e, shewa 34→t · k=4: 13→s., shewa 38→t · k=5: 14→s.
 * This is the `Round(d·(1+(k−1)/5))` and "×3" arithmetic the sibling found after the DURATION read at 0223289e
 * (TROPE-TO-VOICE §11.3); here k is the number of pre-tonic syllables. Golden: every upbeat in Gen 1:1–2:3.
 */
export function upbeatDur(code: string, k: number, shewa: boolean): number {
  const d = int(code) * (shewa ? 3 : 1);
  return roundHalfEven(d * (1 + (k - 1) / 5));
}

/**
 * A2/A3 post-tonic note: Round(d × 5/4), a half rounded UP. The golden bounds the factor to [1.25, 1.29): 4→5 q,
 * 5→6 e., 6→7.5→8 e, 8→10 e, 10→12.5→13 s., 12→15 s. (DARGA 1:22). A10: the tie 2→2.5 decides it: golden m5-6 Eichah,
 * the repeated 5:21 K:/QE75DEM, SILLUQ END_OF_CHAPTER's last note c2 moved to DEM sings 978 ms (q., 3), not 1304 (h, 2)
 * as half-to-even would give (docs/M5-GATES.md A10). UNVERIFIED (R-DUR PT): a factor a little above 1.25 fits too.
 */
export function posttonicDur(code: string): number {
  return Math.floor((int(code) * 5) / 4 + 0.5);
}

/**
 * Does the last note move to the post-tonic syllable (A2, true) or stay on the stressed syllable and sound again
 * on the post-tonic one (A3, false)? A melody that ends FALLING moves its last note (TIPCHA a→g, REVIA e→d,
 * PAZER, GERESH, DARGA …); one that ends RISING keeps it and copies it (TEVIR f→g, TELISHA_KETANA f→g, MAPACH
 * d→g, MUNACH before ZAKEF g→a, MUNACH_LEGARMEH f→g). A single main note is copied (KADMA, ETNACHTA, MUNACH).
 * R-ALLOC A2=, VERIFIED (reference b24, tt-9i4): a repeated pitch (last == previous) is taken as falling (moves). Golden
 * b24-1 Lev 16:1 WA/Y.FMU75TW.00, "Ashkenazic - Binder Hi Holiday (Mod)" SILLUQ DEFAULT `… c8 c4`: `'U <326,207>` then
 * `T U <652,207>` (marks 51–52); copying it would sing c8 c4 on MU and c again on TU (red under the flip).
 */
export function lastNoteMoves(main: Note[]): boolean {
  if (main.length < 2) return false;
  const a = pitchNumber(main[main.length - 2].pitch), b = pitchNumber(main[main.length - 1].pitch);
  if (!a || !b) return true;
  return b.base + b.frac / 256 <= a.base + a.frac / 256;
}

export function allocate(notes: Note[], u: AllocUnit): SylNote[][] {
  const out: SylNote[][] = u.syllables.map(() => []);
  const [a, b] = u.owned;
  const s = u.stressSyl;
  const pre: number[] = [];
  for (let i = a; i < s; i++) pre.push(i);
  const post: number[] = [];
  if (u.last) for (let i = s + 1; i <= b; i++) post.push(i);
  // R-UPBEAT-COUNT (reference b57, golden b57-yk-maftir-jacobsonhh marks 2425-2426): the UPBEAT flags COUNT the upbeats;
  // the upbeats are the context's first that many notes, wherever the flags stand. The corpus's one context with a flag
  // after a main note, "Ashkenazic - Jacobson High Holiday" ZAKEF_KATON DEFAULT `^g8 g4 ^g8 f#8 g8 d3`, sings Num 29:7
  // LFKEM (k = 1, TRUNCATE_EXTRA_UPBEATS): `L AH<652>` (g4, the first g8 dropped), then `CZ 'EH<326>` g8, f#8, g8, d3.
  // Taking the flagged notes (g8, g8) as the upbeats sang `L AH<326>`, `CZ 'EH<652>` (red). In every other context the
  // flagged notes lead, and the two readings agree. UNVERIFIED: "all notes before the LAST flag" fits this case as well.
  const nUp = notes.filter((n) => n.upbeat).length;
  const up = notes.slice(0, nUp), rest = notes.slice(nUp);
  // R-EXTRA (reference m519): a NOTE with EXTRA="TRUE" is not one of the main notes (A2/A3 decide without it); it is sung
  // after them, on the word's last syllable (see the end of this function).
  const isExtra = (n: Note) => /^true$/i.test(n.extra ?? '');
  const extras = rest.filter(isExtra);
  const main = rest.filter((n) => !isExtra(n));
  const mk = (n: Note, dur: number, role: Role, rule: string, copy = false): SylNote => {
    const d = safe(n.duration).diag;
    return { pitch: n.pitch, code: n.duration, dur, letter: durationToken(dur), role, copy, rule, ...(d ? { diag: d } : {}) };
  };
  const c = (n: Note) => safe(n.duration).code;

  // A1 upbeats → pre-tonic syllables; none when there is no pre-tonic syllable.
  const k = pre.length;
  const kt = u.tonic !== undefined && u.tonic < s ? Math.max(0, u.tonic - a) : k; // B-S3
  const lentAll = LENT_SPLIT.on ? (u.lent ?? 0) >= 1 : u.lent === 1;
  const kc = Math.max(0, (lentAll && k <= u.lent! && !u.last ? 0 : kt) + (u.assimilate ? 1 : 0) + (u.last ? u.postShewa ?? 0 : 0)
    + (LENT_SPLIT.on ? u.lentBefore ?? 0 : 0) - (u.paseqTk ? 1 : 0)); // A6, A11b: the compression count (K2, R-LENT-SPLIT); R-PASEQ-TK: one less
  if (k && up.length) {
    // u ≤ k: the upbeats aligned right, the first repeated on the extra syllables (UNVERIFIED R-UPB for u > 1).
    // A7 u > k: the LAST pre-tonic syllable sings the last u − k + 1 upbeats as a melisma, the ones before it one
    // each (golden m5-1 haftarah marks 130–131, Isa 54:3 T.IP:RO92CIY: ETNACHTA ^a8 ^C8 on the one syllable TIF;
    // k ≥ 2: golden m16-b Gen 50:26 B.:/MIC:RF75YIM, SILLUQ END_OF_BOOK ^c8 ^C6 ^C8 ^C8 → B' c | MITS C C C, and
    // m16-c Deut 34:12 K.FL-YI&:RF)"75L → KOL c | YIS C | RA C C; docs/M5-GATES.md A7b).
    // A8 TRUNCATE_EXTRA_UPBEATS="TRUE": u > k drops the first u − k upbeats; the last k go one per syllable (golden
    // m5-4 Yerushalmi; docs/M5-GATES.md).
    const extra = Math.max(0, up.length - k);
    pre.forEach((si, j) => {
      const ns = extra ? (u.truncate ? [up[j + extra]] : j === k - 1 ? up.slice(j) : [up[j]]) : [up[Math.max(0, j - (k - up.length))]];
      for (const n of ns) out[si].push(mk(n, upbeatDur(c(n), kc, u.syllables[si].kind === 'shewa'), 'upbeat', u.assimilate ? 'A6' : 'A1'));
    });
    // R-MELODY-KIND-DP (dpMain above): u = k, the 33's syllable sings the first main note after its upbeat
    const m0 = rest.find((n) => !isExtra(n));
    if (u.dpMain !== undefined && up.length === k && pre.includes(u.dpMain) && m0)
      out[u.dpMain].push(mk(m0, upbeatDur(c(m0), kc, u.syllables[u.dpMain].kind === 'shewa'), 'upbeat', 'DP'));
  } else if (k && main.length) {
    // R-ALLOC FILL (R-FILL-UPBEAT, references b40 and b44): a context with no upbeat leaves its pre-tonic syllables to FILL:
    // each sings the stressed syllable's first note (the next pitch) timed as an upbeat (A4/A5: × 3 on a vocal shewa,
    // compressed by kc). Golden: b40 3a-sos-1_1-rosowsky-staff.png and b44-3 (Rosowsky/JTS MUNACH BEFORE=ZAKEF_KATON,
    // f#8, no upbeat): Song 1:2 MI/N.:$IYQO74WT `mi e · n' t` (k = 3: 11, shewa 34; b44-3 mark 21 `NN AX<82>`), 1:3
    // $:MFNE74Y/KF `sh' t.` (k = 2: shewa 29; mark 47 `SH AX<122>`), 1:5 K.:/)FH:FL"74Y mark 176 `K AX<82>`, 1:7
    // K.:/(O74+:YF80H mark 332 and 1:9 B.:/RIK:B"74Y mark 425 `AX<122>`. The whole next note (the old FILL) sang 326.
    // R-FILL-PAST-STRESS (reference b44-4): a unit past the word's stress (the PASHTA of HF/)O33H:EL/FH03, Gen 24:67) has no
    // pre-tonic syllable before the stress: its fill (the chataf HE, after the DOUBLE_PASHTA's 'O) is compressed as
    // k = 0, Round(d × 4/5), and A6 does not add to it. Golden b44-4 (Binder, PASHTA AFTER=DOUBLE_PASHTA C6) mark 4686
    // `H E1<652,277>` (6 → 5, q); b24-4 (Common Melody, a8) mark 4853 `H E1<489,233>` (8 → 6, e.). The previous
    // note's duration (C10 in Binder: 245 under A6) and the next note whole (326) are both red in b44-4.
    const kf = u.pastStress ? 0 : kc;
    for (const si of pre) out[si].push(mk(main[0], upbeatDur(c(main[0]), kf, u.syllables[si].kind === 'shewa'), 'upbeat', 'FILL', true));
  }
  // A2 main notes → the stressed syllable; with a post-tonic syllable the last note moves there (A2) or is copied (A3).
  if (!main.length) return out;
  // A9: a style with ADJUST_HIGH_MILEIL_LAST_NOTE="FALSE" moves a RISING last note too (no copy on the accented
  // syllable). Golden m5-4 Yerushalmi Gen 1:2 W:/BO80HW. ZAKEF_KATON …g f# g: `'O … 196` then `H U 207`.
  const moves = post.length > 0 && (lastNoteMoves(main) || (u.noRisingCopy === true && main.length > 1));
  // R-PASHTA-PAST-STRESS (reference b44, Moses Gaster PASHTA AFTER=DOUBLE_PASHTA `^a9 D9 C9 a9 g6`): Gen 6:5
  // W:/KFL-Y"33CER03 sings `T S EH<326,311> | EH<326,277> | EH<326,233>R` and the rest (marks 7440–7443), 6:7
  // B.FRF33)TIY03 `T IY<326,311> | IY<326,277> | IY<326,233>` (marks 7520–7523): D C a, no g e. (489). Every earlier
  // 33 … 03 capture has a one-note PASHTA there (b24-4 Gen 24:67, b40-2 Qoh 1:8), which A2 never moves.
  const dropped = !post.length && u.last && (u.pastStress === true || u.paseqTk === true) && lastNoteMoves(main); // R-PASEQ-TK (2)
  const onStress = moves || dropped ? main.slice(0, -1) : main;
  // A4s: a stressed vocal shewa (only stress.ts S2c puts one there: G.:75BW.L-13&AM:T.F) takes the shewa factor × 3 too
  // (golden m506-book4 104:9 DECHI's f5 → `GG 'AX<245>` s., where a vowel sings q).
  const sf = u.syllables[s]?.kind === 'shewa' ? 3 : 1;
  for (const n of onStress) out[s].push(mk(n, int(c(n)) * sf, 'stressed', 'A2'));
  const lastN = main[main.length - 1];
  post.forEach((si, j) => {
    // A11: with two or more post-tonic syllables only the LAST sings the (moved or copied) note in full; the ones
    // before it pass it on short, d × 3, × 3 again on a vocal shewa (the upbeat shewa factor, A4). Golden: m5-3 Psalm
    // 150:1 HA71L:LW. (MERCHA e8 copied: L: 61 ms f., LU 326), m5-6 Lam 5:8 MF71$:LW., 1:2, 1:16 (the same, 61 ms),
    // m5-2 Esther 6:13 WA/Y.O24)M:RW. (b-4 moved: M: 82 ms t, RU q 652), m461 Deut 33:28 YA71(AR:PW. (e8 copied: (AR
    // 122 ms t., PU 326). R-PT-SHORT, settled: the factor is the post-tonic Round(d × 5/4) (posttonicDur), × 3 (× 3):
    // golden b2-3-bhaalotcha-shishi Num 11:26 HF/)O92H:EL/FH (code 6, e. on 'O; the chataf HE sings 122 ms t., i.e.
    // 8 × 3 = 24, where 6 × 3 = 18 would give s 163). The four captures above fit both.
    if (j < post.length - 1) {
      const sh = u.syllables[si].kind === 'shewa' ? 3 : 1;
      out[si].push(mk(lastN, a11Dur(c(lastN)) * sh, 'posttonic', 'A11', true)); // R-A11-ROUND
      // R-EXTRA-A11 (EXTRA_A11 above): the EXTRA notes pass on short too, after the main note
      if (EXTRA_A11.on) for (const n of extras) out[si].push(mk(n, a11Dur(c(n)) * sh, 'posttonic', 'EXTRA-A11', true));
      return;
    }
    const copy = !moves;
    out[si].push(mk(lastN, posttonicDur(c(lastN)), 'posttonic', copy ? 'A3' : 'A2', copy));
  });
  // R-EXTRA: the EXTRA notes follow, on the last post-tonic syllable timed as a post-tonic note, else on the stressed
  // syllable as written. Golden m519 (Casablanca ETNACHTA `^d ^c e-4 7-20 EXTRA`): Gen 1:5 laylah sings 'LAY e- 652,
  // then LAH e- 652 (the single main note copied, A3) and 7- 122 (20 → 25, t.), marks 166–168; the milra
  // 1:1 elohim 'HIM e- 652 then 7- 163 (20, s), marks 8–9 (alike either way). Taken as a main note, A2 moved the 7- and nothing
  // was copied: 34 verses red.
  for (const n of extras) {
    const si = post.length ? post[post.length - 1] : s;
    out[si].push(post.length ? mk(n, posttonicDur(c(n)), 'posttonic', 'EXTRA') : mk(n, int(c(n)), 'stressed', 'EXTRA'));
  }
  return out;
}
