// A prayer → the Chant the player takes (text + index mark → word + the Instr. track's notes). M9 part 1; no UI yet.
// The speak string is UNVERIFIED (reference msg 50704): see core/prayers/chant.ts.
import { prayerSpeech, PRAYER_SPEAK } from '../core/prayers/chant';
import type { Prayer } from '../core/prayers/parse';
import type { SpeakOpts } from '../core/speak/generate';
import type { Chant, ChantWord } from './chant';
import { chantNotes } from './instrSchedule';

/** `marks` maps index mark i to the prayer verse (0-based position in prayer.verses) and word it sings (a rest: the
 *  word it follows), the same shape as a reading's Chant. */
export function prayerChant(p: Prayer, opts: SpeakOpts = PRAYER_SPEAK): Chant & { diag: string[] } {
  const s = prayerSpeech(p, opts);
  const marks = new Map<number, ChantWord>();
  s.events.forEach((e, i) => marks.set(i, { verse: e.verse.verse - 1, word: e.kind === 'note' ? e.word : e.afterWord }));
  return { text: s.text, marks, notes: chantNotes(s.events), diag: s.diag };
}
