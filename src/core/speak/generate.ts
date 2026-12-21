// Melody events + syllable letters → the app's DECtalk speak() command string. Pure. Plan Revision 1, Task 10b.
// Every rule below was learned from, and is gated byte for byte by, the original app's own speak() strings
// (tests/fixtures/golden/dectalk-speak-breisheet-rishon{,-207}.txt; docs/M2-SPEAK.md has the rule table and
// evidence counts). Shape:
//   header  [:phon arpa on] … [:mode reading on] [jh-]
//   body    per event i: `[:index mark i]` + one group
//           note  `[` onset? `'`? VOWEL`<ms,hz>` coda? term     (onset on a syllable's first note, coda on its last)
//           rest  `[JH<ms,>-]`
//           term  `-] ` (melisma: the next note is the same syllable) | `.]` (the verse's last note) | ` ]`
//   trailer `  [JH]`
// A consonant cluster (onset or coda) is its letters' phoneme strings concatenated with one `<0,hz>` after the
// last; a cluster that holds the alef glottal `JH<10,>` carries no `<0,hz>` at all (`R JH<10,>`, `JH<10,>T `).
import type { ReadingRow } from '../readings';
import type { Style } from '../melody/tropedef';
import { melodyForVerses, prepareVerses, type MelodyEvent, type MelodyOpts, type MelodyTrace, type NoteEvent } from '../melody/events';
import { endsVerse, phraseEndAt, type VerseIn, type VerseRef, type WordIn } from '../melody/units';
import { analyzeWord, nameReadingAt } from '../syllables/syllabify';
import { nextIn, type HebChar } from '../syllables/vowelSound';
import { accentVowel, type AccentDef } from './accents';

/**
 * Which written vowels count as "the same vowel" for the intervocalic glottal AL (rule G2). The two captures
 * differ only here (30 marks): the fresh-default capture (147 Hz) compares VowelSounds (qamats = patach = AH),
 * the 207 Hz capture compares written vowels with qamats grouped with holam (Ashkenazic qamats). The Accent selects
 * it: blank and the Ashkenazi accents and Galician are `written`; Sephardi, Sephardi Traditional and U.S. Sephardi are
 * `sound` (m428-accent-*; accents.ts). The fresh-default capture is Voice Baritone + Accent Sephardi, byte for byte
 * (tests/corpus/speak-hear.test.ts; docs/M5-ACCENTS.md).
 */
export type GlottalMode = 'sound' | 'written';

export type SpeakOpts = Omit<MelodyOpts, 'endOfAliyah' | 'endOfChapter' | 'endOfBook' | 'carryEndOfBook' | 'prevAssimilates' | 'attribs' | 'coda' | 'sungBefore'> & {
  /** The header's voice block: `true` = the Baritone block `[:name paul][:dv hs 105 gf 65]` (the fresh-default
   *  capture has it, the 207 one not); a string is inserted verbatim (VOICE_BLOCK in hearOpts.ts). */
  voiceBlock: boolean | string;
  glottal: GlottalMode;
  /** The header's `[:rate N]` (Speed, src/core/speak/speed.ts); default 97, the default position's. */
  rate?: number;
  /** The header's `[:volume att NN]` (Voice volume, speed.ts), two digits; default 70, the default position's. */
  att?: number;
  /** "Sing or Speak words" off: the header's ` [:volume att NN] ` becomes `[:Vol att 0]` (golden m428-sing-off-instr-on) */
  silent?: boolean;
  /** "Accent:" (accents.ts ACCENT_DEFS): its consonant table, vowel tokens, glottal test; absent = the default */
  accent?: AccentDef;
  /** Replace consonant phoneme strings (letter → [plain, with dagesh]). For red checks of the gate only. */
  consonants?: Readonly<Record<string, readonly [string, string]>>;
};
/** The two captured configurations (the 147 one = Voice Baritone + Accent Sephardi: hearOpts.ts, accents.ts). */
export const CAPTURE_207: SpeakOpts = { voiceAdj: 0, bpm: 46, voiceBlock: false, glottal: 'written' };
export const CAPTURE_147: SpeakOpts = { voiceAdj: -6, bpm: 46, voiceBlock: true, glottal: 'sound' };

export const TRAILER = '  [JH]';
/** The Baritone voice block (= VOICE_BLOCK[4]), what `voiceBlock: true` inserts. */
export const PAUL_BLOCK = ' [:name paul][:dv hs 105 gf 65] ';
export function speakHeader(o: Pick<SpeakOpts, 'voiceBlock' | 'rate' | 'att' | 'silent'>): string {
  const att = String(o.att ?? 70).padStart(2, '0'), rate = o.rate ?? 97;
  const block = o.voiceBlock === true ? PAUL_BLOCK : o.voiceBlock || '';
  // "Sing or Speak words" off: `[:Vol att 0]`, capital V, no spaces around it, whatever the Voice volume
  // (golden m428-sing-off-instr-on; the only byte that differs from the default call)
  const vol = o.silent ? '[:Vol att 0]' : ` [:volume att ${att}] `;
  return '[:phon arpa on] [:volume set 99] [:index start 250] ' + block +
    `[:lang he] [:comma -40] [:period -140]${vol}[:rate ${rate}][:mode reading on] [jh-]`;
}

/** One part of a speak() call: its verses, melodised as one unit (END_OF_ALIYAH on its last phrase when set). */
export type SpeakPart = {
  rows: ReadingRow[]; endOfAliyah?: boolean; endOfChapter?: boolean;
  /** with endOfAliyah: the verse before the last closes with END_OF_ALIYAH too (R-EOA-KQ-BACK, core/speak/sections.ts) */
  endOfAliyahPrev?: boolean;
  /** the part ends its book (B1); the next part of the call then opens with END_OF_BOOK carried over (B2) */ endOfBook?: boolean;
  /** passage attributes per word (B3, IN_CREATION_DAY on the Chatan Bereishit section) */ attribs?: MelodyOpts['attribs'];
  /** the part ends the book of Psalms: its last word again as a verse of its own (P8) */ coda?: boolean;
};
export type Speech = {
  /** the speak() command string */ text: string;
  /** event N is `[:index mark N]` */ events: MelodyEvent[];
  /** mark N → (verse, word, syllable) for highlighting */ marks: MarkRef[];
  /** the first event (= index mark) of each part; part k is events partStarts[k] … partStarts[k+1]−1 */ partStarts: number[];
};

/**
 * One speak() call for consecutive parts (the app speaks a whole reading, every aliyah plus maftir, as ONE call:
 * one header, marks numbered on across parts, one trailer; each part's melody is computed on its own).
 */
export function speakReading(parts: SpeakPart[], style: Style, opts: SpeakOpts): Speech {
  const verses: VerseIn[] = [], events: MelodyEvent[] = [], partStarts: number[] = [];
  let words = 0; // R-MELODY-KIND: the words (with letters) of the parts before, for `passageVerse` (golden b19-1b)
  // R-A6-PART (reference b40): A6 runs on across the parts of one call: the first unit of a part is assimilated when the
  // previous part ended on a unit that assimilates (a conjunctive, or a yored: R-A6-YORED). A reading's part ends on a
  // SILLUQ, so this shows only in the tutor, whose phrases are parts: golden b40-4c marks 12 and 50–52 (the phrase
  // after a names line that ends in OLEH-YORED).
  let prevAssimilates = false;
  parts.forEach((p, k) => {
    partStarts.push(events.length);
    const vs = prepareVerses(p.rows, { coda: p.coda, phraseEnds: opts.phraseEnds, callStart: k === 0 });
    verses.push(...vs);
    const t: MelodyTrace = { units: [], selections: [], diag: [] };
    events.push(...melodyForVerses(vs, style, { ...opts, endOfAliyah: p.endOfAliyah, endOfAliyahPrev: p.endOfAliyahPrev, endOfChapter: p.endOfChapter,
      endOfBook: p.endOfBook, carryEndOfBook: !!parts[k - 1]?.endOfBook, attribs: p.attribs, prevAssimilates,
      sungBefore: verses.length > vs.length ? verses[verses.length - vs.length - 1].ref : null,
      ...(opts.passageVerse ? { passageWordsBefore: words } : {}) }, t));
    const last = t.units[t.units.length - 1];
    prevAssimilates = !!last && (!last.disjunctive || last.rest === 'q');
    for (const v of vs) words += v.words.filter((w) => w.tokens.some((t) => t.t === 'letter')).length;
  });
  return { text: speakHeader(opts) + speakBody(events, verses, opts, partStarts) + TRAILER, events, marks: markMap(events), partStarts };
}

/** The speak() string for one part. */
export function speakString(rows: ReadingRow[], style: Style, opts: SpeakOpts & { endOfAliyah?: boolean }): string {
  return speakReading([{ rows, endOfAliyah: opts.endOfAliyah }], style, opts).text;
}

// ---- marks → (verse, word, syllable)

export type MarkRef =
  | { mark: number; kind: 'note'; verse: VerseRef; word: number; syl: number; first: boolean; last: boolean }
  | { mark: number; kind: 'rest'; verse: VerseRef; afterWord: number };
/**
 * Index mark N → what it sings. The app numbers marks 0, 1, 2 … in event order within one speak() call (notes and
 * rests alike), so `markMap(events)[N]` is the event of `[:index mark N]`. DECtalk's callback reports N unchanged
 * (`[:index start 250]` does not offset it; checked on the engine, tests/dectalk/speak-marks.test.ts).
 */
export function markMap(events: MelodyEvent[]): MarkRef[] {
  return events.map((e, i) => e.kind === 'rest'
    ? { mark: i, kind: 'rest', verse: e.verse, afterWord: e.afterWord }
    : { mark: i, kind: 'note', verse: e.verse, word: e.word, syl: e.syl,
      first: !(i > 0 && events[i - 1].kind === 'note' && (events[i - 1] as NoteEvent).continues), last: !e.continues });
}

// ---- body

const refKey = (r: VerseRef) => `${r.book} ${r.chapter}:${r.verse}${r.coda ? '+' : ''}`;
const pad2 = (s: string) => (s.length < 2 ? s + ' ' : s);

/** The body (marks 0…) for events produced from `verses` (each event's verse must be among them). */
export function speakBody(events: MelodyEvent[], verses: VerseIn[], opts: Pick<SpeakOpts, 'glottal' | 'consonants' | 'accent' | 'phraseEnds'>,
  partStarts: readonly number[] = []): string {
  const acc = opts.accent;
  const byRef = new Map(verses.map((v) => [refKey(v.ref), v]));
  const analyses = new Map<WordIn, HebChar[]>();
  const charsOf = (v: VerseIn, wi: number): HebChar[] => {
    const w = v.words[wi];
    let a = analyses.get(w);
    if (!a) {
      const last = endsVerse(v.words.map((x) => x.tokens), phraseEndAt(opts.phraseEnds, v.ref)) ? v.words.map((x) => x.tokens.some((t) => t.t === 'letter')).lastIndexOf(true) : -1;
      a = analyzeWord(w.tokens, { lastWordOfVerse: wi === last, prayer: w.prayer, psalm: w.psalm, eichah: w.eichah }).chars;
      analyses.set(w, a);
    }
    return a;
  };
  // The sof pasuq '.': on the last note of a word that has the sof pasuq (00), and on nothing else. Golden
  // m553c-custom-torahfull-play.txt (a custom reading whose Rishon GEN1:1-1:5 and Sheini GEN1:5-1:7 overlap): 1:5 is
  // sung twice and both singings end with '.' (mark 179, at the end of Rishon). S5 (reference msg 50669):
  // - a verse with NO 00 takes no '.', whatever its last trope: the Decalogue's upper accentuation, golden
  //   m553c-custom-torahfull Ex 20:2, 20:3, 20:4 (REVIA; marks 550, 577, 657) and m663-4 Deut 5:9 (92, mark 4497), 5:13
  //   and 5:14 (01, marks 4654, 4792);
  // - a 00 inside a row (the lower accentuation's verse ends, written `00]L`) takes it: m663-4 Deut 5:17 T.,IR:CF75X00]L
  //   sings SILLUQ with '.' and its rest (marks 4997–5000), and so do T.I,N:)F75P00]L and T.,IG:NO75B00]L.
  // The tutor's phrases have no 00 but each ends as a verse (`phraseEnds`, golden m591-*: blessing-before mark 10, the
  // chart lines): there the verse's last note takes it.
  const has00 = (w: WordIn) => endsVerse([w.tokens]);
  const starts = new Set(partStarts);
  const period = new Set<number>();
  for (let i = 0; i < events.length; i++) {
    const e = events[i];
    if (e.kind !== 'note') continue;
    let j = i + 1;
    while (j < events.length && !starts.has(j) && events[j].kind === 'rest' && refKey(events[j].verse) === refKey(e.verse)) j++;
    const verseEnd = j >= events.length || starts.has(j) || refKey(events[j].verse) !== refKey(e.verse);
    const wordEnd = verseEnd || (events[j] as NoteEvent).word !== e.word;
    const v = byRef.get(refKey(e.verse));
    if ((wordEnd && v && has00(v.words[e.word])) || (verseEnd && phraseEndAt(opts.phraseEnds, e.verse))) period.add(i);
  }
  let out = '';
  for (let i = 0; i < events.length; i++) {
    const e = events[i];
    out += `[:index mark ${i}]`;
    if (e.kind === 'rest') { out += `[JH<${e.ms},>-]`; continue; }
    const v = byRef.get(refKey(e.verse));
    if (!v) throw new Error(`event ${i}: verse ${refKey(e.verse)} not among the given verses`);
    const first = !(i > 0 && events[i - 1].kind === 'note' && (events[i - 1] as NoteEvent).continues);
    const syls = v.words[e.word].syllables;
    // R-GAP-SYLLABLE (syllabify.ts): a syllable with no phonemes, golden b36-3 Ps 68:36 mark 1180 `[<0,147><326,147><0,147> ]`
    if (syls[e.syl].kind === 'empty') {
      const end = e.continues ? '-] ' : period.has(i) ? '.]' : ' ]';
      // R-INVNUN-LEAD (units.ts joinInvertedNun): the inverted nun's empty syllable closes on its N, `'<326,138>N <0,138>`
      const tok = v.words[e.word].tokens[syls[e.syl].letters[0]];
      const coda = tok?.t === 'delim' && tok.nun ? cluster(['N '], e.hz) : `<0,${e.hz}>`;
      out += `[${first ? `<0,${e.hz}>` : ''}${e.stressed ? "'" : ''}<${e.ms},${e.hz}>${e.continues ? '' : coda}${end}`;
      continue;
    }
    // the carried vowel's syllable shares its first letter with the syllable before it (Jerusalem's hiriq, `LA_IM`)
    const carry = e.syl > 0 && syls[e.syl - 1].letters[1] === syls[e.syl].letters[0];
    const chars = charsOf(v, e.word);
    const p = syllablePhonemes(chars, syls[e.syl].letters, acc?.glottal ?? opts.glottal, opts.consonants ?? acc?.consonants, carry, acc);
    const av = acc ? accentVowel(acc, chars, p.nuc, e.vowel, carry, !e.continues) : { vowel: e.vowel, glide: '' };
    const onset = first ? cluster(p.onset, e.hz) : '';
    const coda = e.continues ? '' : cluster(av.glide ? [av.glide, ...p.coda] : p.coda, e.hz);
    const term = e.continues ? '-] ' : period.has(i) ? '.]' : ' ]';
    out += `[${onset}${e.stressed ? "'" : ''}${pad2(av.vowel)}<${e.ms},${e.hz}>${coda}${term}`;
  }
  return out;
}

const GLOTTAL = 'JH<10,>';
/** Phoneme strings → the cluster text: one `<0,hz>` after the last, none when the alef glottal is present. */
function cluster(ph: string[], hz: number): string {
  if (!ph.length) return '';
  if (ph.includes(GLOTTAL)) return ph.join('');
  return ph.join('') + `<0,${hz}>`;
}

// ---- letters → phonemes

/** C1: plain / with dagesh. Begadkefat and gemination are both just "dagesh" here (the app does not tell them apart). */
export const CONSONANT: Readonly<Record<string, readonly [string, string]>> = {
  B: ['V ', 'B '], G: ['G ', 'GG'], D: ['D ', 'DD'], H: ['H ', 'H '], W: ['V ', 'VV'], Z: ['ZZ ', 'ZZ'],
  X: ['CH', 'CH'], '+': ['T ', 'TT'], Y: ['Y ', 'YY'], K: ['CZ', 'K '], L: ['L ', 'L '], M: ['M ', 'MM'],
  N: ['N ', 'NN'], S: ['S ', 'SS'], P: ['F ', 'P '], C: ['T S ', 'TTSS'], Q: ['K ', 'KK'], R: ['R ', 'R '],
  $: ['SH', 'SH'], '&': ['S ', 'SS'], '#': ['SH', 'SH'], T: ['T ', 'T'],
};

export type SylPhonemes = {
  onset: string[]; coda: string[]; /** the nucleus's index in chars */ nuc: number;
};

/** The onset/coda phoneme strings of the syllable whose letters are tokens [a, b]. */
export function syllablePhonemes(chars: HebChar[], [a, b]: [number, number], glottal: GlottalMode,
  table: Readonly<Record<string, readonly [string, string]>> = CONSONANT, carry = false, acc?: AccentDef): SylPhonemes {
  const idx: number[] = [];
  chars.forEach((c, i) => { if (c.tok >= a && c.tok <= b) idx.push(i); });
  const name = divineName(chars, table, acc?.al);
  const nuc = idx.find((i) => chars[i].sound) ?? idx[0];
  const n = chars[nuc];
  const shureq = n.kind === 'shureq', furtive = n.kind === 'furtive';
  // C2b: the carried vowel's syllable has no onset: its letter was the onset of the syllable before (golden m408
  // Mal 3:4 WI/YR75W.$FLF92_IM, mark 21 `L 'AH`, mark 22 `IY M`; m5-6 Lam 1:7 the same; docs/M5-GATES.md C2b)
  const onsetIdx = idx.filter((i) => i < nuc || (i === nuc && !shureq && !furtive && !carry));
  const codaIdx = idx.filter((i) => i > nuc || (i === nuc && furtive));
  const ph = (i: number, role: 'onset' | 'coda'): string => {
    if (name.has(i)) return name.get(i)!;
    return letter(chars, i, nuc, role, glottal, table, acc);
  };
  // R-NAME-SHUREQ-PREFIX (syllabify.ts nameOfHashem): a folded letter sings its consonant and then its vowel in the coda,
  // one `<0,hz>` after both (golden Ps 26:1 `[U <326,147>B A1<0,147> ]`); the vowel takes the accent's rules (UNVERIFIED
  // outside the default accent: the one case is captured in Syrian only)
  const folded = (i: number): string[] => [ph(i, 'coda'), acc ? accentVowel(acc, chars, i, chars[i].sound, false, false).vowel : chars[i].sound];
  return { onset: onsetIdx.map((i) => ph(i, 'onset')).filter(Boolean),
    coda: codaIdx.flatMap((i) => (chars[i].fold ? folded(i) : [ph(i, 'coda')])).filter(Boolean), nuc };
}

function letter(chars: HebChar[], i: number, nuc: number, role: 'onset' | 'coda', glottal: GlottalMode,
  table: Readonly<Record<string, readonly [string, string]>>, acc?: AccentDef): string {
  const c = chars[i];
  if (c.ch === '(' && acc?.ayin) return acc.ayin; // Sephardi Traditional: ayin is NG everywhere (m428-accent-4)
  if (c.ch === ')' || c.ch === '(') {
    if (role === 'onset' && intervocalic(chars, i, glottal)) return acc?.al ?? 'AL';
    return c.ch === ')' ? GLOTTAL : '';
  }
  if (role === 'coda') {
    const mappiq = acc?.mappiq ?? 'HHHHAL';
    // mappiq he / silent final he. A quiescent H inside a word is spoken (golden b31-3a Num 10:23 B.EN-P.:DFHC75W.R,
    // mark 3796 `D AH H`: the fused name פְּדָהצוּר, the only such word in the readings)
    // R-NAME-MAQAF-H (reference b65 5): …but a he after a segol, closing a sub-word whose maqaf joins a W: (vav + shewa), is
    // spoken: the Tehillim tutor's OLEH name (OWLEH-W:YO60WR"71D `L EH<…>H` (golden b40-4c marks 7, 45, 80). The reference's
    // data probes take either half away and the H goes: W: → Y: (b65-5-oleh-probeA) and EH → AH (probeB) both sing
    // `[L <0,165>EH|AH<…> ]`. The readings' other maqaf he's are silent: Gen 1:12 (O75&EH-P.:RIY (segol, then P.), Est 4:5
    // MAH- (patach); no reading word has H-W: at all, so the rule reaches the names line alone.
    if (c.ch === 'H' && !c.vowel && !c.dagesh && c.subEnd && i === nuc + 1 && chars[nuc].sound === 'EH'
      && chars[i + 1]?.ch === 'W' && chars[i + 1].vowel === ':' && chars[i + 1].subword === c.subword + 1) {
      // spoken as an H coda (falls through to the consonant table)
    } else if (c.ch === 'H' && !c.vowel && (c.dagesh || c.subEnd)) return c.dagesh ? mappiq : '';
    // …also under a furtive patach (golden m5-2 Esther 5:14 G.FBO74H.A, mark 6580: `AH HHHHAL`)
    if (c.ch === 'H' && c.dagesh && c.kind === 'furtive') return mappiq;
    const after = i === nuc + 1 ? chars[nuc].sound : '';
    const next = nextIn(chars, i);
    // M2 holam male OW, and the ketiv HIW) (read hi): a bare vav right after O / IY is silent; also with a bare
    // (quiescent) alef between (M4: Isa 54:3 &:MO)WL, golden m5-1 haftarah mark 128 `M 'O JH<10,>L`)
    const afterAlef = i === nuc + 2 && chars[nuc + 1].ch === ')' && !chars[nuc + 1].vowel ? chars[nuc].sound : '';
    // R-HIRIQ-VAV (reference b96 5): after a hiriq the bare vav is silent only before an alef, the perpetual qere hi' written
    // HIW) (200 words, every one before its alef). Elsewhere it is the consonant: the month name Ziv, 1Ki 6:1 ZI81W
    // (golden b96-5 T'rumah haftarah, Common Melody, mark 459 `'IY<652,165>V <0,165>`; ours had no V) and 1Ki 6:37
    // ZI75W00, the data's only two such words (docs/EXCEPTIONS.md E29).
    const hiw = after === 'IY' && (!HIRIQ_VAV.on || chars[i + 1]?.ch === ')');
    // R-MATER-VAV-BEFORE-VAV (reference b99 2): …but a vav mater right before another vav is the consonant: Deut 18:10
    // B.:N/O75W-W./BIT./O73W, the holam male closing a maqaf sub-word before the conjunction W. (golden b99-2 Shoftim,
    // Moroccan (Idelsohn), mark 1910 `N <0,233>O <245,233>V <0,233>`; ours had no V). The data's only such word
    // (docs/EXCEPTIONS.md E33).
    const vv = VAV_BEFORE_VAV.on && chars[i + 1]?.ch === 'W';
    if (c.ch === 'W' && !c.vowel && !c.dagesh && !vv && (after === 'O' || hiw || afterAlef === 'O')) return '';
    if (c.ch === 'Y' && !c.vowel && after) {
      // M3 the suffix -FYW (read -av) drops the yod; M1 a yod mater after IY EY EH is silent, except before vav
      // (-IYW, read -iyv: `IY Y V`)
      if (next?.ch === 'W' && !next.vowel) { if (after === 'AH') return ''; }
      // M1b …and before a vowelled vav after IY (golden m5-2 Esther 8:9 SIYWF81N, mark 9179: `S IY Y`)
      else if (next?.ch === 'W' && after === 'IY') { /* sounded */ }
      else if (after === 'IY' || after === 'EY' || after === 'EH') return '';
    }
  }
  const m = table[c.ch] ?? CONSONANT[c.ch];
  if (!m) throw new Error(`no phoneme for letter ${JSON.stringify(c.ch)}`);
  return m[c.dagesh ? 1 : 0];
}

/** G2: an alef/ayin right after the previous syllable's vowel letter, with the same vowel, is `AL<0,hz>`. */
function intervocalic(chars: HebChar[], i: number, mode: GlottalMode): boolean {
  const c = chars[i];
  // G2m (R-G2-MAQAF, reference b36): G2 and G2v run on across a maqaf: the previous sub-word's last letter is the vowel letter
  // before an alef that opens the next sub-word. Golden b36-4 Isa 41:10 (IM./:KF-)F80NIY `AL<0,247>'AH` (mark 593),
  // ps-psalm119 119:125 (AB:D./:KF-)F71NIY `AL 'AH` (qamats, qamats), b36-1 Ps 49:20 YIR:)W.-)O75WR `AL 'O` (G2v: shureq,
  // holam). Before this G2 stopped at the maqaf (`JH<10,>`).
  // Not after a vav mater ending the sub-word (G2v's holam male): ps-book1 11:2 B.:MOW-11=)O81PEL `JH<10,>'O`.
  const p = chars[i - 1] && (chars[i - 1].subword === c.subword || (c.subStart && chars[i - 1].subEnd && chars[i - 1].sound))
    ? { ...chars[i - 1], subword: c.subword } : chars[i - 1];
  // G2v (R-G2-VAV): an alef between two vowels written with a vav (shureq W., or holam male OW before; holam or shureq
  // after) is AL, whatever the vowel classes. Golden ps-book3 73:18 L:/MA$.W.)O75WT `AL 'O`, m461 Deut 33:14 T.:BW.)O74T
  // `AL 'O`, m506-book4 104:19 M:BOW)/O75W `AL 'O` (the vav mater between holam and alef). Not with another vowel after the
  // alef: m506-book4 99:6 W./$:MW.)"25L `JH`, ps-book1 35:8 $OW)FH02, ps-book3 83:7 MOW)F71B `JH` (qamats); not an ayin:
  // ps-book1 37:17 Z:ROW(O74WT (nothing). These are the only 3 captured of the corpus's 11 such words.
  if (p && c.ch === ')' && p.subword === c.subword && (c.vowel === 'O' || c.kind === 'shureq')
    && (p.kind === 'shureq' || (p.ch === 'W' && !p.vowel && !p.sound && chars[i - 2]?.vowel === 'O'))) return true;
  // R-G2-SHUREQ-ONSET (reference b83 3): a vowelless alef/ayin opening a shureq syllable (the next letter is its W. in the same
  // sub-word) takes that shureq's U as its vowel, so G2 holds after a written u vowel (qubuts): golden b83-3 Exo 20:15
  // WA/Y.FNU80(W. mark 1941 `AL<0,220>U` (ours had `U`). Not after a shureq vav: that is G2v's case, an ayin keeps
  // nothing there (ps-book5 Ps 107:27 YFN25W.(W. mark 640 and 109:10 YFN74W.(W. mark 1606 `U`, as Z:ROW(O74WT above).
  // The corpus's other two such words, Isa 6:4 WA/Y.FNU33(W.03 and Qoh 12:3 $E/Y.FZU33(W.03, are UNVERIFIED.
  const n = chars[i + 1];
  if (G2_SHUREQ_ONSET.on && p && p.subword === c.subword && !c.vowel && !c.sound && n?.kind === 'shureq' && n.subword === c.subword
    && p.kind === 'full' && !HATAF.has(p.vowel)) return (mode === 'sound' ? SOUND_CLASS : WRITTEN_CLASS)(p) === 'u';
  if (!p || p.subword !== c.subword || !p.sound || !c.sound) return false;
  // G3: not after a hataf (the previous syllable is a reduced vowel): golden m663-1 Gen 28:22 ):A(A&.:R/E71N.W., mark
  // 789 `JH<10,>A1` then mark 790 `AH`, no AL for the ayin (reference msg 50669); a hataf AFTER a full vowel keeps it (the
  // same capture, Gen 28:15 )E95(:EZFB/:]-KF80 mark 376 `AL<0,233>E1`). UNVERIFIED beyond this one case.
  if (HATAF.has(p.vowel)) return false;
  const k = mode === 'sound' ? SOUND_CLASS : WRITTEN_CLASS;
  const kp = k(p), kc = k(c);
  return kp !== '' && kp === kc;
}
const HATAF: ReadonlySet<string> = new Set([':A', ':E', ':F']);
/** R-HIRIQ-VAV's switch (letter); a test turns it off for its red. */
export const HIRIQ_VAV = { on: true };
/** R-MATER-VAV-BEFORE-VAV's switch (letter); a test turns it off for its red. */
export const VAV_BEFORE_VAV = { on: true };
/** R-G2-SHUREQ-ONSET's switch (intervocalic); a test turns it off for its red. */
export const G2_SHUREQ_ONSET = { on: true };
const SOUND_CLASS = (c: HebChar): string => ({ AH: 'a', A1: 'a', EH: 'e', E1: 'e', AX: 'e', EY: 'ey', IY: 'i', O: 'o', O1: 'o', U: 'u' } as Record<string, string>)[c.sound] ?? '';
const WRITTEN_CLASS = (c: HebChar): string => {
  if (c.kind === 'shureq') return 'u';
  return ({ A: 'a', ':A': 'a', F: 'o', ':F': 'o', O: 'o', E: 'e', ':E': 'e', ':': 'e', '"': 'ey', I: 'i', U: 'u' } as Record<string, string>)[c.vowel] ?? '';
};

/**
 * N1: the divine name YHWH read as Adonai (`AL A1 | D O | N 'AH Y`; after a vowelled prefix the yod is silent:
 * `L A1 | D O | N 'AH Y`), or as Elohim (`E1 | L O | H IY M`, the yod silent: golden m408 Hab 3:19). Char index → phoneme
 * string. Both readings take the accent's consonant table (Adonai: m428; Elohim: golden m524d Galician Hab 3:19,
 * marks 774–777 `eh | l oy | h 'iy | 'iy m`), and the accent's vowel rules apply to their vowels like any word's.
 */
function divineName(chars: HebChar[], table: Readonly<Record<string, readonly [string, string]>> = CONSONANT, al = 'AL'):
  Map<number, string> {
  const name = new Map<number, string>();
  for (let j = 0; j + 3 < chars.length; j++) {
    const reading = nameReadingAt(chars, j);
    if (!reading) continue;
    const y = chars[j], h = chars[j + 1];
    const elohim = reading === 'Elohim';
    // N5 (R-NAME-PREPOS-FIRST, syllabify.ts): muted, the name's later letters sing nothing (golden b65-8 Eze 36:4 `E1`)
    const t = (ch: string) => (h.mute ? '' : (table[ch] ?? CONSONANT[ch])[0]);
    // N2: read as Elohim the yod is silent and has no glottal onset (golden m408 Hab 3:19 Y:EHWIH, mark 774 `E1<326>`)
    // N4 (R-NAME-AL-CLOSED, reference b69 2): no AL onset either when the letter before the yod, in the same sub-word, is a
    // silent consonant closing the syllable before: golden b69-2 Deu 32:6 H]5A=L:]-Y:HWFH `H AH L | A1 | D O | N 'AH`
    // (mark 160; ours was `AL A1`, the corpus's one such spelling). After a vowel the AL stays: golden b11 Lam 3:18
    // M"/Y:HWF75H `M EY | AL A1`.
    const py = chars[j - 1];
    const closed = !!py && py.subword === y.subword && !py.sound && !py.kind;
    name.set(j, y.sound && !elohim && !closed ? al : '');
    name.set(j + 1, t(elohim ? 'L' : 'D'));
    name.set(j + 2, t(elohim ? 'H' : 'N'));
    name.set(j + 3, t(elohim ? 'M' : 'Y'));
    // N3 (R-DIVINE-PREFIX-BET): the prefix bet right before the name is sung plosive, `B`, though written without dagesh
    // after a vowel: golden ps-book1 32:11 &IM:X64W. BA75/YHWF74H `B A1` and 26:1 W./BA/YHWF71H `U B A1` (both captured
    // cases; the corpus has 6 such words). The prefix letter is the one before the yod (the name's yod has no vowel then).
    const pb = chars[j - 1];
    if (pb && pb.ch === 'B' && !pb.dagesh && !y.sound && pb.subword === y.subword) name.set(j - 1, (table.B ?? CONSONANT.B)[1]);
  }
  return name;
}
