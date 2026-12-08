// A prayer's stored notes → our melody events → the DECtalk speak() string. Pure. M9 part 1.
//
// The prayer files carry their melody note by note (<Elem>), so there is no trope engine here: each Elem with a
// syllable becomes one NoteEvent, each rest one RestEvent, and the speak generator (core/speak/generate.ts speakBody)
// writes them exactly as it writes a reading's events. Units (docs/PRAYERS.md §Notes, inferred from the data):
// - Pitch is a tropedef-style pitch token (`a` = MIDI 69 …, upper case an octave up, `#` sharp; a flat is written
//   `b` after the letter in either case, `bb` = B flat) → pitchNumber → hz(n, T) as for the readings;
// - Dur is a D letter (w h q e s t notes, j k l m n the same lengths as rests; `.` dotted) → dur2ms(letter, bpm).
// UNVERIFIED: no speak string of a prayer has been captured yet (reference msg 50704). `prayerSpeech` is the function a
// byte gate will check; tests/unit/prayers-chant.test.ts pins its current output, marked not yet reference-verified.
import type { ReadingRow } from '../readings';
import { prepareVerses, type MelodyEvent, type NoteEvent, type RestEvent } from '../melody/events';
import type { VerseIn, VerseRef } from '../melody/units';
import { hz, pitchNumber } from '../melody/pitch';
import { dur2ms, DEFAULT_BPM } from '../melody/duration';
import { markMap, speakBody, speakHeader, TRAILER, CAPTURE_207, type MarkRef, type SpeakOpts } from '../speak/generate';
import type { Prayer, PrayerElem } from './parse';

export const PRAYER_BOOK = 'PRAYER';

/** Prayer pitch token → the tropedef spelling pitchNumber reads (`bb` → `b-`, `eb` → `e-`); null if not a pitch. */
export function normalizePitch(p: string): string | null {
  const m = /^([a-g1-7])b(.*)$/.exec(p);
  const tok = m ? `${m[1]}-${m[2]}` : p;
  return pitchNumber(tok) ? tok : null;
}

/** The prayer's verses as reading rows (book PRAYER, chapter 1, verse = position + 1: V is not relied on to be
 *  unique), syllabified in prayer mode (SylCtx.prayer). */
export function prayerRows(p: Prayer): ReadingRow[] {
  return p.verses.map((v, i) => ({ idx: i, book: PRAYER_BOOK, chapter: 1, verse: i + 1, alt_idx: null, alt_tag: null, length: 0, text: v.heb, xlat: v.eng }));
}
export const prayerVerses = (p: Prayer): VerseIn[] => prepareVerses(prayerRows(p), { prayer: true });

/** Syllable k of the whole prayer (Lyr_Idx) → its verse, word and syllable in our syllabification. */
export type SylRef = { verse: number; ref: VerseRef; word: number; syl: number };
export function syllableIndex(verses: VerseIn[]): SylRef[] {
  const out: SylRef[] = [];
  verses.forEach((v, vi) => v.words.forEach((w, wi) => w.syllables.forEach((_, si) => out.push({ verse: vi, ref: v.ref, word: wi, syl: si }))));
  return out;
}

export type PrayerOpts = {
  /** the voice's transposition (Voice: 0 = the 207 config, -6 Baritone …), as for readings */ voiceAdj: number;
  /** the "Pitch:" choice in semitones */ pitch?: number;
  /** tempo (Speed); default DEFAULT_BPM (46), as for readings. UNVERIFIED for prayers: the files' own BPM is ignored */ bpm?: number;
  /** the staff of a prayer with no music (reference b33 4, Kaddish Yatom): each syllable without music (an unset Elem) is a
   *  silent placeholder note (pitch `b`, a quarter, 0 ms), for its lyric under an empty staff. Never for speech. */
  silentUnset?: boolean;
};

export type PrayerMelody = {
  events: MelodyEvent[];
  verses: VerseIn[];
  /** event i came from Elem elems[i] */ elems: PrayerElem[];
  /** the music addresses this many syllables (max Lyr_Idx + 1); `textSyllables` is our count. They differ in 342 of
   *  1,922 files (docs/PRAYERS.md §Syllables): then notes past our last syllable sing it again (diag) */
  musicSyllables: number; textSyllables: number;
  diag: string[];
};

/**
 * The prayer's Elems → events. A note sings syllable Lyr_Idx; consecutive notes on one syllable are a melisma
 * (`continues`). A rest follows the last sung word. Skipped (each with a diag line, none silently): syllables with
 * no music (Dur and Pitch empty: 281 files hold some), placeholders (`""`), notes without a syllable (Lyr_Idx < 0:
 * the motif files), rests before any note.
 */
export function prayerMelody(p: Prayer, o: PrayerOpts): PrayerMelody {
  const verses = prayerVerses(p);
  const syls = syllableIndex(verses);
  const t = o.voiceAdj + (o.pitch ?? 0);
  const bpm = o.bpm ?? DEFAULT_BPM;
  const events: MelodyEvent[] = [], elems: PrayerElem[] = [], diag: string[] = [];
  const counts = { unset: 0, placeholder: 0, unbound: 0, clamped: 0 };
  let last: SylRef | null = null;
  const music = p.elems.reduce((m, e) => Math.max(m, e.lyr + 1), 0);
  if (music !== syls.length) diag.push(`syllables: music ${music}, text ${syls.length}`);
  for (const e of p.elems) {
    if (e.kind === 'unset' && !(o.silentUnset && e.lyr >= 0)) { counts.unset++; continue; }
    if (e.kind === 'placeholder') { counts.placeholder++; continue; }
    if (e.kind === 'rest') {
      if (!last) { diag.push(`elem ${e.idx}: rest before any note skipped`); continue; }
      let ms: number;
      try { ms = dur2ms(e.dur, bpm); } catch { diag.push(`elem ${e.idx}: rest Dur ${JSON.stringify(e.dur)} skipped`); continue; }
      const r: RestEvent = { kind: 'rest', ms, letter: e.dur, verse: last.ref, afterWord: last.word, unit: -1 };
      events.push(r); elems.push(e);
      continue;
    }
    if (e.lyr < 0) { counts.unbound++; continue; }
    if (!syls.length) { diag.push('no syllables in the text'); break; }
    let k = e.lyr;
    if (k >= syls.length) { counts.clamped++; k = syls.length - 1; }
    const s = syls[k];
    const tok = e.kind === 'unset' ? 'b' : normalizePitch(e.pitch);
    if (!tok) throw new Error(`elem ${e.idx}: pitch ${JSON.stringify(e.pitch)} is not a pitch`);
    const pn = pitchNumber(tok)!;
    const n = pn.base + pn.frac / 256;
    const syl = verses[s.verse].words[s.word].syllables[s.syl];
    const ev: NoteEvent = {
      kind: 'note', verse: s.ref, word: s.word, syl: s.syl, vowel: syl.vowel, pitch: tok, n, t, hz: hz(n, t),
      letter: e.kind === 'unset' ? 'q' : e.dur, ms: e.kind === 'unset' ? 0 : dur2ms(e.dur, bpm), stressed: syl.stressed, continues: false,
      unit: -1, trope: '', context: -1, rule: 'prayer',
    };
    // the previous note sang the same syllable: it continues into this one (melisma)
    const prev = events[events.length - 1];
    if (prev?.kind === 'note' && prev.verse === ev.verse && prev.word === ev.word && prev.syl === ev.syl) prev.continues = true;
    events.push(ev); elems.push(e);
    last = s;
  }
  if (counts.unset) diag.push(`${counts.unset} syllable(s) without music skipped`);
  if (counts.placeholder) diag.push(`${counts.placeholder} placeholder elem(s) skipped`);
  if (counts.unbound) diag.push(`${counts.unbound} note(s) without a syllable skipped`);
  if (counts.clamped) diag.push(`${counts.clamped} note(s) past the text's last syllable sing it`);
  return { events, verses, elems, musicSyllables: music, textSyllables: syls.length, diag };
}

export type PrayerSpeech = PrayerMelody & { text: string; marks: MarkRef[] };

/** The defaults: the readings' 207 config (voiceAdj 0, bpm 46, no voice block, written-vowel glottal rule). */
export const PRAYER_SPEAK: SpeakOpts = { ...CAPTURE_207 };

/** One speak() call for the whole prayer: header, `[:index mark i]` per event, trailer, as for a reading. */
export function prayerSpeech(p: Prayer, opts: SpeakOpts = PRAYER_SPEAK): PrayerSpeech {
  const m = prayerMelody(p, { voiceAdj: opts.voiceAdj, pitch: opts.pitch, bpm: opts.bpm });
  const text = speakHeader(opts) + speakBody(m.events, m.verses, opts) + TRAILER;
  return { ...m, text, marks: markMap(m.events) };
}
