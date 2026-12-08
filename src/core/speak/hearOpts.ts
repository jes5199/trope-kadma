// The "What you hear" panel's choices → what they change in the speak() string. Pure. Every value below is read off
// the original app's own speak() strings (reference msg 50515, docs/OBSERVED.md batch 12): B'reisheet, Common Melody, every
// tab ticked, Play from 1:1, default speed and volume, ONE option changed per capture (tests/fixtures/golden/m428-*.txt),
// gated byte for byte in tests/corpus/speak-hear.test.ts.
import type { SpeakOpts } from './generate';
import { accentByName } from './accents';

/** "Voice:" in the panel's order. */
export const VOICE_NAMES = ['Child', 'Soprano', 'Alto', 'Tenor', 'Baritone', 'Bass'] as const;

/**
 * The header block each voice inserts after `[:index start 250] `, verbatim with its spacing (m428-voice-1..6). Child
 * is a full `[:dv …]` set for `dennis`; the others are a built-in speaker with a head size and gain. Baritone's block
 * is the fresh-default capture's (dectalk-speak-breisheet-rishon.txt: that capture was made with Baritone chosen).
 */
export const VOICE_BLOCK: readonly string[] = [
  '[:name dennis] [:dv hs 100 sx 1 ap 208 as 100 b4 2048 b5 2048 bf 0 br 47 f4 2500 f5 2500 g1 69 g2 69 g3 52 g4 50 ' +
    'g5 81 gf 68 gh 70 gn 71 gv 65 hr 20 la 0 lx 75 nf 0 pr 210 qu 50 ri 40 sm 30 sr 22] ',
  ' [:name betty][:dv hs 105 gf 60] ',
  ' [:name betty][:dv hs 105 gf 60] ',
  ' [:name dennis][:dv hs 110 gf 68] ',
  ' [:name paul][:dv hs 105 gf 65] ',
  ' [:name paul] [:dv hs 115] ',
];
/**
 * Each voice's register: semitones added to every note (MelodyOpts.voiceAdj). Read off the per-note pitches: every one
 * of the 10 distinct default pitches (138 … 311 Hz, 11,328 notes) maps to exactly one value per voice, and that value is
 * hz(n, T + adj): Child and Soprano +6 (207 → 293), Alto and Tenor 0 (the body is the default's, byte for byte),
 * Baritone −6 (207 → 147, the fresh-default capture's pitches), Bass −12 (207 → 104). The "small per-note variation"
 * of the ratios is hz()'s rounding of equal-tempered frequencies, not a clamp: no note is clamped.
 */
export const VOICE_ADJ: readonly (6 | 0 | -6 | -12)[] = [6, 6, 0, 0, -6, -12];

/** "+12 tones" … "-12 tones" → semitones (a "tone" is a semitone: m428-pitch-plus12/-plus2/-minus3); '' → 0. */
export function pitchSemitones(label: string): number {
  const m = /^([+-]?\d+) tones$/.exec(label);
  return m ? Number(m[1]) : 0;
}

export type HearChoices = {
  singWords: boolean; voiceType: string; pitch: string; shortenPauses: boolean; accent: string;
};

/** What the panel's choices put into a speak() call (spread over CAPTURE_207 and the Speed/Voice volume opts). */
export function hearOpts(h: HearChoices): Partial<SpeakOpts> {
  const acc = accentByName(h.accent);
  const v = VOICE_NAMES.indexOf(h.voiceType as (typeof VOICE_NAMES)[number]);
  return {
    ...(!h.singWords && { silent: true }),
    ...(v >= 0 && { voiceBlock: VOICE_BLOCK[v], voiceAdj: VOICE_ADJ[v] }),
    ...(pitchSemitones(h.pitch) !== 0 && { pitch: pitchSemitones(h.pitch) }),
    ...(h.shortenPauses && { shortenPauses: true }),
    ...(acc && { accent: acc }),
  };
}
