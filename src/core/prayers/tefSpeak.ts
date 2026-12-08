// A prayer → Tefillah Trainer 2.1's DECtalk speak() string. Pure. tt-co6.
//
// Evidence: the 95 strings 2.1 itself built (speak/tef21, reference capture 2026-12-04/05: the Demo prayers, Play svc, one
// setting changed per folder), gated byte for byte in tests/corpus/prayers-speak.test.ts. Read off those strings, not
// off any code. The shape (docs/PRAYERS.md §7):
// - header `[:phon arpa on] [:index start 150]  [:name <voice>] [:lang he] [:comma -40] [:period -140] [:volume att 80]
//   [:rate R][:mode reading off] [jh-]`; with Sing off the rate is the spoken one and `[:mode reading on]`;
// - marks count from 4096, one per Elem that sounds (notes and rests; with Sing off a rest keeps its number but writes
//   nothing);
// - a sung note: `[` onset phonemes each `<,hz>`, the vowel `<ms,hz>`, the coda phonemes each `<,hz>` (on the
//   syllable's last note), then `-]`, or `.]` on the last note of a word that ends a verse (`00`); a melisma's earlier
//   notes end `-] ` (a space) and its later notes carry no onset; a rest is `[JH<ms,>-]`;
// - a prayer without music (Kaddish Yatom), and every prayer with Sing off, is spoken: one mark per syllable,
//   `[` stress `'` onset vowel coda punctuation `-]`; in a sung string the switch `[, ][:rate S][:mode reading on]`
//   follows the header and `[ ]` follows each word;
// - a verse the congregation says and the reader does not (Chaz NO, Cong ALOUD) goes to the congregation's voice:
//   ` [:name <cong>] ` before it and ` [:name <reader>] ` after;
// - trailer `[JH]`.
import { analyzeWord } from '../syllables/syllabify';
import { endsVerse } from '../melody/units';
import type { HebChar } from '../syllables/vowelSound';
import { syllablePhonemes } from '../speak/generate';
import { accentVowel, accentByName, type AccentDef } from '../speak/accents';
import { prayerMelody, prayerVerses, syllableIndex } from './chant';
import type { Prayer, PrayerVerse } from './parse';

/** Voice (Child … Bass): the DECtalk speaker and the semitones added to the file's pitches (Baritone: Avot's first
 *  note `e` → 116 Hz). Read off voice-*: kit 233, betty 233, betty 165, dennis 165, paul 116, harry 82. */
export const TEF_VOICES = [
  { label: 'Child', name: 'kit', adj: 6, cong: 'harry' },
  { label: 'Soprano', name: 'betty', adj: 6, cong: 'harry' },
  { label: 'Alto', name: 'betty', adj: 0, cong: 'harry' },
  { label: 'Tenor', name: 'dennis', adj: 0, cong: 'betty' },
  { label: 'Baritone', name: 'paul', adj: -6, cong: 'betty' },
  { label: 'Bass', name: 'harry', adj: -12, cong: 'dennis' },
] as const;
export const TEF_DEFAULT_VOICE = 4;

/** Speed position (the reader's 14-position Speed, default 4) → note tempo, sung and spoken `[:rate]`. Positions 3, 4,
 *  5 are captured (speed-down1, default, speed-up1); the others are UNVERIFIED guesses. */
const SPEEDS: Record<number, { bpm: number; sung: number; spoken: number }> = {
  3: { bpm: 61, sung: 180, spoken: 120 },
  4: { bpm: 72, sung: 220, spoken: 160 },
  5: { bpm: 90, sung: 300, spoken: 200 },
};
export function tefSpeed(pos: number) {
  const p = Math.max(0, Math.min(13, Math.round(Number.isFinite(pos) ? pos : 4)));
  if (SPEEDS[p]) return SPEEDS[p];
  // UNVERIFIED: outside the three captured positions, the default scaled like the readings' tempo ladder
  const f = p < 4 ? (p + 1) / 5 : 1 + (p - 4) * 0.25;
  return { bpm: Math.round(72 * f), sung: Math.round(220 * f), spoken: Math.round(160 * f) };
}

export type TefSpeakOpts = {
  /** TEF_VOICES index */ voice?: number;
  /** "Pitch:" in semitones */ pitch?: number;
  /** Speed position (default 4) */ speed?: number;
  /** `[:volume att N]`: 80 at the default volume (UNVERIFIED for the other positions) */ att?: number;
  /** Sing (default on) */ sing?: boolean;
  /** Pronunciation (accents.ts name; default Sephardi) */ accent?: string;
  /** the Prayer options that choose the verses (default: both parts, no special day) */ select?: TefSelect;
  /** only this word (verse index, word index), its notes numbered from 4096, no rests (play-selected-word-vhu.txt: 2.1's
   *  toolbar Play, full program, V'hu Rachum w1; ours: a double-click; the toolbar Play plays on, b47 item 3). Spoken (a
   *  prayer without music, or Sing off): UNVERIFIED, the same rule */
  word?: { verse: number; word: number };
  /** Play svc from a word that is not the prayer's first (UsingTfTr.html: "from the currently selected word until the
   *  end of the prayer service"): marks before it are left out and the rest keep their numbers. UNVERIFIED: every
   *  capture starts at the prayer's first word */
  from?: { verse: number; word: number };
};

/** "Learning what part?" (0 both, 1 Reader's, 2 Congregant's) and "Praying on a special day?" (options.ts
 *  SPECIAL_DAYS index, 0 No). Season, "Praying with others?" and "You are" change none of the five Demo prayers'
 *  strings (season-*, others-*, youare-female are byte-identical to default) and are not modelled. */
export type TefSelect = { part?: number; specialDay?: number };
/** SPECIAL_DAYS index → the digit of the verse's O6/NO6 string that names it. Only "Btw Rosh Hashanah and Yom Kippur"
 *  (index 9 → 15) is captured: Avot V3 (Zochreinu, O6 digit 15) and Kaddish V11 (L'eila ul'eila, O6 15) are said then
 *  and only then, Kaddish V10 (NO6 15) is not said then. Rosh Chodesh changes none of the five prayers; the other
 *  days' digits are unknown (UNVERIFIED: a verse needing any O6 digit is left out on them). */
const DAY_DIGIT: Record<number, number> = { 9: 15 };
const digitOn = (bits: string | undefined, d: number | undefined) => d !== undefined && !!bits && bits[d] !== undefined && bits[d] !== '0';
/**
 * Is the verse said under these options? Read off part-reader, part-congregant and day-aseret-yemei-teshuvah:
 * - Reader's part: the verses whose Chaz is ALOUD, LOUD, PETICHA or CHATIMA (not NO, not empty: Avot V1, Kaddish V12);
 * - Congregant's part: every verse but those whose Cong is NO (Kaddish: only the responses and V12 remain);
 * - O6 not all zero: said only on a day whose digit it has; NO6: not said on a day whose digit it has.
 * The other O/NO strings (O4 on Avot V3 has a digit 4 at 0) are not understood and not applied (UNVERIFIED).
 */
export function tefVerseOn(v: Pick<PrayerVerse, 'chaz' | 'cong' | 'opts'>, sel: TefSelect = {}): boolean {
  if (sel.part === 1 && (!v.chaz.trim() || /^NO\b/.test(v.chaz))) return false;
  if (sel.part === 2 && /^NO\b/.test(v.cong)) return false;
  const d = DAY_DIGIT[sel.specialDay ?? 0];
  const o6 = v.opts.O6 ?? '';
  if (/[^0]/.test(o6) && !digitOn(o6, d)) return false;
  if (digitOn(v.opts.NO6, d)) return false;
  return true;
}

/** What an index mark sounds: a syllable (verse, word, syllable; `ms`/`hz` for the Instr. track when sung), or a rest
 *  (after word `word` of verse `verse`). */
export type TefMark = { kind: 'note' | 'spoken'; verse: number; word: number; syl: number; ms: number; hz: number }
  | { kind: 'rest'; verse: number; word: number; ms: number };
export type TefSpeech = { text: string; marks: Map<number, TefMark>; diag: string[] };

/** 2.1's first index mark. */
export const TEF_FIRST_MARK = 4096;
const START = TEF_FIRST_MARK;
/**
 * 2.1's pronunciations: TT6's (accents.ts) with what 2.1's own strings change, read off pron-* against default
 * (every differing mark of the three prayers each, tallied by phoneme). The chet is `CZ` in all four non-Sephardi
 * choices (Galician `cz`; the chaf stays `CH` in both Ashkenazi, `CZ` in U.S. Sephardi), and a tsere is `US_EY` on the
 * syllable's last note but `EH` on a melisma's earlier notes (Galician keeps TT6's `ah` + glide).
 */
const ASHK = (a: AccentDef) => ({ ...a.consonants, X: ['CZ', 'CZ'] as const, L: ['L ', 'LL'] as const, Z: ['Z ', 'ZZ'] as const });
const tef = (name: string, f: (a: AccentDef) => Partial<AccentDef>): AccentDef => { const a = accentByName(name)!; return { ...a, ...f(a) }; };
export const TEF_ACCENTS: readonly AccentDef[] = [
  // lamed with dagesh `LL`, zayin `Z `, qamats (gadol and qatan) `AO`, holam `OY` on the last note (`O ` before it) and no glide, the mappiq `HH`
  tef('Ashkenazi Traditional', (a) => ({ consonants: ASHK(a),
    vowels: { qamats: 'AO', qatan: 'AO', holam: 'O ', tsere: 'EH' }, lastVowels: { holam: 'OY', tsere: 'US_EY' }, glide: undefined, mappiq: 'HH' })),
  tef('Ashkenazi Modern', (a) => ({ consonants: ASHK(a),
    vowels: { qamats: 'AO', qatan: 'AO', tsere: 'EH' }, lastVowels: { tsere: 'US_EY' }, mappiq: 'HH' })),
  // lamed with dagesh `LL`, zayin `Z ` (Avot T.:HIL.FTE35KF mark 4111, Z:KOR), the mappiq `HH` (Kaddish $:M"H.)
  tef('Sephardi', (a) => ({ consonants: { ...a.consonants, L: ['L ', 'LL'], Z: ['Z ', 'ZZ'] }, mappiq: 'HH' })),
  // the mappiq `H ` (Kaddish $:M"H. → `'M US_EYH -`)
  tef('U.S. Sephardi', (a) => ({ consonants: { ...a.consonants, K: ['CZ', 'K '], X: ['CZ', 'CZ'] },
    vowels: { ...a.vowels, tsere: 'EH' }, lastVowels: { tsere: 'US_EY' }, mappiq: 'H ' })),
  // chet too is `cz`, zayin `z `, every qamats `u ` (TT6: `O ` when closed), the qatan `u `, the mappiq `hh`
  tef('Galician', (a) => ({ consonants: { ...a.consonants, K: ['cz', 'k '], X: ['cz', 'cz'], Z: ['z ', 'z '] },
    vowels: { ...a.vowels, qatan: 'u ' }, qamats: { open: 'u ', closed: 'u ' }, mappiq: 'hh' })),
];
export const TEF_PRONUNCIATIONS = TEF_ACCENTS.map((a) => a.name);
const pad2 = (s: string) => (s.length < 2 ? s + ' ' : s);
const GLOTTAL = 'JH<10,>';
// the spoken punctuation: the layout codes `],` `].` `]:` `]^` (Kaddish M:BFRAK:]^ → `'R AHCZ^-`); `];` `]!` UNVERIFIED
const PUNCT: Record<string, string> = { ',': ',', '.': '.', ':': ':', ';': ';', '!': '!', '^': '^' };

export function tefSpeech(p: Prayer, o: TefSpeakOpts = {}): TefSpeech {
  const voice = TEF_VOICES[o.voice ?? TEF_DEFAULT_VOICE] ?? TEF_VOICES[TEF_DEFAULT_VOICE];
  const sp = tefSpeed(o.speed ?? 4);
  const sing = o.sing ?? true;
  const acc = TEF_ACCENTS.find((a) => a.name === (o.accent || 'Sephardi')) ?? TEF_ACCENTS[2];
  const verses = prayerVerses(p);
  const on = p.verses.map((v) => tefVerseOn(v, o.select));
  const before = (vi: number, wi: number) => !!o.from && (vi < o.from.verse || (vi === o.from.verse && wi < o.from.word));
  const keep = (vi: number) => on[vi];
  const m = prayerMelody(p, { voiceAdj: voice.adj, pitch: o.pitch ?? 0, bpm: sp.bpm });
  const spokenPrayer = !m.events.length;
  const head = `[:phon arpa on] [:index start 150]  [:name ${voice.name}] [:lang he] [:comma -40] [:period -140] ` +
    `[:volume att ${o.att ?? 80}] ` + (sing ? `[:rate ${sp.sung}][:mode reading off] [jh-]` : `[:rate ${sp.spoken}][:mode reading on] [jh-]`);

  // the letters of each word, analysed once
  const chars = new Map<string, HebChar[]>();
  const charsOf = (vi: number, wi: number): HebChar[] => {
    const k = `${vi}.${wi}`;
    let a = chars.get(k);
    if (!a) {
      const v = verses[vi];
      const last = endsVerse(v.words.map((x) => x.tokens)) ? v.words.map((x) => x.tokens.some((t) => t.t === 'letter')).lastIndexOf(true) : -1;
      a = analyzeWord(v.words[wi].tokens, { lastWordOfVerse: wi === last, prayer: true }).chars;
      chars.set(k, a);
    }
    return a;
  };
  const table = acc.consonants;
  const phon = (vi: number, wi: number, si: number) => {
    const syls = verses[vi].words[wi].syllables;
    const carry = si > 0 && syls[si - 1].letters[1] === syls[si].letters[0];
    const ch = charsOf(vi, wi);
    const ph = syllablePhonemes(ch, syls[si].letters, acc.glottal, table, carry, acc);
    const strip = (xs: string[]) => xs.filter((x) => x !== GLOTTAL);
    return { onset: strip(ph.onset), coda: strip(ph.coda), ch, nuc: ph.nuc, carry };
  };
  const vowelOf = (x: ReturnType<typeof phon>, sound: string, last: boolean) =>
    accentVowel(acc, x.ch, x.nuc, sound, x.carry, last);
  const wordPunct = (vi: number, wi: number) => {
    let s = '';
    for (const mm of p.verses[vi].heb.split(' ').filter(Boolean)[wi]?.matchAll(/\](.)/g) ?? []) s += PUNCT[mm[1]] ?? '';
    return s;
  };
  // the sof pasuq '.': on the last note of a word with 00 when that note is the syllable's only one; a melisma's last
  // note takes none (Ashrei: 10 of 24 verse ends, exactly those whose last syllable is one note; Avot V2, the last
  // verses of Avot and Ein Keiloheinu end in a melisma: `-]`)
  const has00 = (vi: number, wi: number) => endsVerse([verses[vi].words[wi].tokens]);
  const congOnly = (vi: number) => /^NO\b/.test(p.verses[vi].chaz) && /^(ALOUD|LOUD)\b/.test(p.verses[vi].cong);

  let out = head;
  const marks = new Map<number, TefMark>();
  let curName: string = voice.name;
  const setVoice = (vi: number, sep: string) => {
    // a verse marked neither way (Chaz and Cong empty: Kaddish V12) keeps the voice before it (part-congregant: V12
    // follows V9's congregation voice without a switch; default: it follows the reader's V10). UNVERIFIED alternative:
    // the Congregant's part says everything in the congregation's voice; no capture tells the two apart
    const v = p.verses[vi];
    if (!v.chaz.trim() && !v.cong.trim()) return;
    const want = congOnly(vi) ? voice.cong : voice.name;
    if (want !== curName) { out += `${sep}[:name ${want}] `; curName = want; }
  };

  if (spokenPrayer || !sing) {
    // spoken: one mark per syllable (Kaddish), or per sounding Elem of a sung prayer with Sing off
    // the first verse's voice comes before the switch to speech (part-congregant: `[jh-] [:name betty] [, ]…`)
    const firstOn = on.indexOf(true);
    if (firstOn >= 0) setVoice(firstOn, ' ');
    if (spokenPrayer) out += sing ? `[, ][:rate ${sp.spoken}][:mode reading on]` : '';
    const sylls = syllableIndex(verses);
    const sayAt = (k: number, mark: number) => {
      const s = sylls[k];
      if (!keep(s.verse) || before(s.verse, s.word)) return;
      setVoice(s.verse, ' ');
      const syl = verses[s.verse].words[s.word].syllables[s.syl];
      const x = phon(s.verse, s.word, s.syl);
      const lastSyl = s.syl === verses[s.verse].words[s.word].syllables.length - 1;
      const av = vowelOf(x, syl.vowel, true);
      const coda = (av.glide ? [av.glide, ...x.coda] : x.coda).join('');
      out += `[:index mark ${mark}][${syl.stressed ? "'" : ''}${x.onset.join('')}${pad2(av.vowel)}${coda}${lastSyl ? wordPunct(s.verse, s.word) : ''}-]`;
      if (lastSyl && spokenPrayer && sing) out += '[ ]';
      marks.set(mark, { kind: 'spoken', verse: s.verse, word: s.word, syl: s.syl, ms: 0, hz: 0 });
    };
    const inWord = (vi: number, wi: number) => !o.word || (o.word.verse === vi && o.word.word === wi);
    if (spokenPrayer) {
      let n = 0;
      sylls.forEach((x, k) => { if (inWord(x.verse, x.word)) sayAt(k, START + (o.word ? n++ : k)); });
    }
    else {
      const sylls2 = syllableIndex(verses);
      let prevKey = '';
      m.events.forEach((e, i) => {
        if (e.kind !== 'note') return;
        const key = `${e.verse.verse}.${e.word}.${e.syl}`;
        if (key === prevKey) return;
        prevKey = key;
        if (!inWord(e.verse.verse - 1, e.word)) return;
        const k = sylls2.findIndex((s) => s.ref.verse === e.verse.verse && s.word === e.word && s.syl === e.syl);
        sayAt(k, START + i);
      });
    }
  } else {
    const ev = o.word ? m.events.filter((e) => e.kind === 'note' && e.verse.verse - 1 === o.word!.verse && e.word === o.word!.word) : m.events;
    let prevVi = -1;
    ev.forEach((e, i) => {
      const vi = e.verse.verse - 1;
      // a verse left out loses its notes but not its rests (Avot without Zochreinu: marks 4229, 4241, 4252 are its
      // rests, alone, at their own numbers)
      if (before(vi, e.kind === 'rest' ? e.afterWord : e.word)) return;
      if (e.kind === 'rest') {
        out += `[:index mark ${START + i}][JH<${e.ms},>-]`;
        marks.set(START + i, { kind: 'rest', verse: vi, word: e.afterWord, ms: e.ms });
        return;
      }
      if (!keep(vi)) return;
      if (vi !== prevVi) { setVoice(vi, ' '); prevVi = vi; }
      out += `[:index mark ${START + i}]`;
      marks.set(START + i, { kind: 'note', verse: vi, word: e.word, syl: e.syl, ms: e.ms, hz: e.hz });
      const first = !(i > 0 && ev[i - 1].kind === 'note' && (ev[i - 1] as typeof e).continues);
      const x = phon(vi, e.word, e.syl);
      const av = vowelOf(x, e.vowel, !e.continues);
      const hz = e.hz;
      const onset = first ? x.onset.map((c) => `${c}<,${hz}>`).join('') : '';
      // a glide shares the first coda phoneme's pitch: `ah<…>y n <,138>` (Galician tsere); alone, `y <,hz>`
      const cl = av.glide ? (x.coda.length ? [av.glide + x.coda[0], ...x.coda.slice(1)] : [av.glide]) : x.coda;
      const coda = e.continues ? '' : cl.map((c) => `${c}<,${hz}>`).join('');
      const words = verses[vi].words;
      const wordEnd = !e.continues;
      const lastSylOfWord = e.syl === words[e.word].syllables.length - 1;
      const term = e.continues ? '-] ' : first && wordEnd && lastSylOfWord && has00(vi, e.word) ? '.]' : '-]';
      out += `[${onset}${pad2(av.vowel)}<${e.ms},${hz}>${coda}${term}`;
    });
  }
  // a string that ends in the congregation's voice stays there (Kaddish's last Amen: no switch back before `[JH]`)
  return { text: out + '[JH]', marks, diag: m.diag };
}
