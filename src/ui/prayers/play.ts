// A prayer's Play and Play svc (tt-co6): the window's settings → core/prayers/tefSpeak.ts (Tefillah Trainer 2.1's own
// string, gated byte for byte on the 95 Demo captures, tests/corpus/prayers-speak.test.ts) → a Chant for the reader's
// ChantPlayer (App.tsx: the same player, worker and DECtalk engine). Pure.
// - Voice, Pitch, Pronunciation, Speed, Sing, "Learning what part?" and "Praying on a special day?" are applied as the
//   captures show. Volume: 2.1's string has `[:volume att 80]` at its default volume; other positions are TT6's
//   attenuation ladder raised by 10 (UNVERIFIED).
// - Play speaks the prayer from the selected word to its end (b41B, b47 item 3: Demo Ashrei w1; tef21
//   play-selected-word-vhu.txt, the word alone, is kept for a double-click: R-TEF-PLAY-WORD); Play svc speaks the
//   selected prayer, then each prayer after it in the list, one string each (README.txt: Weekday Avot → Ashrei).
import { tefSpeech, TEF_FIRST_MARK, TEF_PRONUNCIATIONS, TEF_VOICES, TEF_DEFAULT_VOICE, type TefSpeakOpts } from '../../core/prayers/tefSpeak';
import type { Prayer } from '../../core/prayers/parse';
import { clampVoice, VOICE_ATT, DEFAULT_VOICE } from '../../core/speak/speed';
import { pitchSemitones } from '../../core/speak/hearOpts';
import type { Prefs } from '../store';
import type { Chant, ChantWord } from '../chant';
import type { ChantNote } from '../instrSchedule';
import { PARTS, SPECIAL_DAYS } from './options';

/** The prayer files whose 2014 text (the copy this app plays) gives exactly 2.1's captured strings, in all their
 *  variations: Avot ×2 and Ashrei (proved on the 2014 data in tests/corpus/prayers-speak.test.ts). */
export const GATED_PRAYERS: ReadonlySet<string> = new Set([
  '1.1.3.210.1.3a_Chol_Shach_Orth Eng_Avot_Pent Cons.xml',
  '1.1.3.422.1.4a_Chol_Shach_Orth_Ashrei 2_Study Minor.xml',
  '1.2.3.210.1.1b_Shab_Shach_Orth_Avot_HShMlch Avot.xml',
]);
/** The other two Demo prayers: gated on 2.1's own 2009 text, but the 2014 text played here differs. */
export const UNGATED_DEMO: Readonly<Record<string, string>> = {
  '1.2.3.470.3_Shab_Musaf_Orth_Ein Keiloheinu_Freudenthal.xml':
    "Captured from Tefillah Trainer 2.1 on its 2009 text; the 2014 text played here adds an opening verse, so this string is not the captured one",
  '1.2.3.480.1_Shab_Musaf_Orth_Kaddish Yatom_text.xml':
    "Captured from Tefillah Trainer 2.1 on its 2009 text; the 2014 text played here lacks V4's `]:` (no colon spoken), so this string is not the captured one",
};

/** The window's settings → tefSpeech's options. */
export function tefOpts(prefs: Prefs): TefSpeakOpts {
  const v = TEF_VOICES.findIndex((x) => x.label === prefs.voiceType);
  const lvl = clampVoice(prefs.voiceLevel);
  const att = lvl === DEFAULT_VOICE ? 80 : lvl === 0 ? 0 : Math.min(99, VOICE_ATT[lvl] + 10); // UNVERIFIED off the default
  const tf = prefs.tefillah;
  return {
    voice: v >= 0 ? v : TEF_DEFAULT_VOICE,
    pitch: pitchSemitones(prefs.pitch),
    speed: prefs.speed,
    att,
    sing: tf.sing,
    accent: (TEF_PRONUNCIATIONS as readonly string[]).includes(prefs.accent) ? prefs.accent : 'Sephardi',
    select: { part: Math.max(0, PARTS.indexOf(tf.part as never)), specialDay: Math.max(0, SPECIAL_DAYS.indexOf(tf.specialDay as never)) },
  };
}

/** `syl`: index mark → the syllable it sounds (`verse.word.syl`), for the highlight (a rest: absent). */
export type PrayerPlay = { chant: Chant; syl: Map<number, string> } | { error: string };

/** One prayer's string (`word`: that word only, a double-click; `from`: from that word to the end, Play and Play svc). */
export function prayerPlay(p: Prayer, prefs: Prefs, at: { word?: { verse: number; word: number }; from?: { verse: number; word: number } } = {}): PrayerPlay {
  if (p.justMelody) return { error: 'This file is a melody (mode) only: it has no words to sing.' };
  const s = tefSpeech(p, { ...tefOpts(prefs), ...at });
  if (!s.marks.size) return { error: 'Nothing to say: no verse of this prayer is chosen by the Prayer options.' };
  const marks = new Map<number, ChantWord>(), syl = new Map<number, string>();
  const notes: ChantNote[] = [];
  for (const [m, x] of s.marks) {
    marks.set(m, { verse: x.verse, word: x.word });
    if (x.kind === 'rest') notes[m] = { kind: 'rest', ms: x.ms };
    else {
      syl.set(m, `${x.verse}.${x.word}.${x.syl}`);
      notes[m] = x.kind === 'note' ? { kind: 'note', hz: x.hz, ms: x.ms } : { kind: 'rest', ms: 0 };
    }
  }
  return { chant: { text: s.text, marks, notes }, syl };
}
export { TEF_FIRST_MARK };
