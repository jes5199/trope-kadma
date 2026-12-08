// The "What you hear" panel's choices (docs/OBSERVED.md batch 6; shots/m5/m5-7-whatyouhear-menu.png and the
// m5-7-dropdown-*.png lists). Pure: the lists, the defaults, and what each choice does to a Play.
//
// Effect on the speak() string (src/core/speak/hearOpts.ts; gated byte for byte against the original's captures,
// tests/corpus/speak-hear.test.ts, reference msg 50515):
//  - "Sing or Speak words" off → the header's ` [:volume att 70] ` becomes `[:Vol att 0]`. The original still calls
//    speak() with the full string (so the highlight and the instrument still follow); its audio is digital silence.
//  - Voice → a header voice block and a register shift; Pitch → semitones added to every note; "Shorten trope pause
//    between words" → shorter rests; Accent → the letters' phonemes (core/speak/accents.ts).
//  - "Put rising last note …" and "Play instrument accompaniment": the same string as the default for the captured
//    call. UNVERIFIED (R-RISING, bead): where the rising-note rule triggers.
// "Play instrument accompaniment" (default off) gates the Instr. track; "MIDI Instrument" picks its timbre
// (instrument.ts).
import { hearOpts, VOICE_NAMES } from '../core/speak/hearOpts';
import type { SpeakOpts } from '../core/speak/generate';

/** "Accent:" (blank by default), in the original's order (m5-7-dropdown-accent.png). */
export const ACCENTS = ['Ashkenazi Traditional', 'Ashkenazi Modern', 'Sephardi', 'Sephardi Traditional', 'U.S. Sephardi', 'Galician'] as const;
/** "Voice:" (blank by default; m5-7-dropdown-voice.png). */
export const VOICES = VOICE_NAMES;
/** "Pitch:" (blank by default): "+12 tones" down to "-12 tones", "+0 tones" in the middle, 25 entries
 *  (m5-7-dropdown-pitch.png, read off the open list). */
export const PITCHES: readonly string[] = Array.from({ length: 25 }, (_, i) => `${12 - i >= 0 ? '+' : ''}${12 - i} tones`);

/**
 * "MIDI Instrument:": the 128 General MIDI programs in the original's short style. Entries 1–30 are read off
 * m5-7-dropdown-midi.png (Acoustic Grand … Overdriven Guitar, with "Acoustic Guitar(nylon)" spelled without a space);
 * 31–128 are the standard GM Level 1 names in the same style: UNVERIFIED spelling (the list scrolls past the shot).
 */
export const GM_PROGRAMS: readonly string[] = [
  'Acoustic Grand', 'Bright Acoustic', 'Electric Grand', 'Honky-Tonk', 'Electric Piano 1', 'Electric Piano 2', 'Harpsichord', 'Clav',
  'Celesta', 'Glockenspiel', 'Music Box', 'Vibraphone', 'Marimba', 'Xylophone', 'Tubular Bells', 'Dulcimer',
  'Drawbar Organ', 'Percussive Organ', 'Rock Organ', 'Church Organ', 'Reed Organ', 'Accordion', 'Harmonica', 'Tango Accordion',
  'Acoustic Guitar(nylon)', 'Acoustic Guitar(steel)', 'Electric Guitar(jazz)', 'Electric Guitar(clean)', 'Electric Guitar(muted)',
  'Overdriven Guitar', 'Distortion Guitar', 'Guitar Harmonics',
  'Acoustic Bass', 'Electric Bass(finger)', 'Electric Bass(pick)', 'Fretless Bass', 'Slap Bass 1', 'Slap Bass 2', 'Synth Bass 1', 'Synth Bass 2',
  'Violin', 'Viola', 'Cello', 'Contrabass', 'Tremolo Strings', 'Pizzicato Strings', 'Orchestral Strings', 'Timpani',
  'String Ensemble 1', 'String Ensemble 2', 'SynthStrings 1', 'SynthStrings 2', 'Choir Aahs', 'Voice Oohs', 'Synth Voice', 'Orchestra Hit',
  'Trumpet', 'Trombone', 'Tuba', 'Muted Trumpet', 'French Horn', 'Brass Section', 'SynthBrass 1', 'SynthBrass 2',
  'Soprano Sax', 'Alto Sax', 'Tenor Sax', 'Baritone Sax', 'Oboe', 'English Horn', 'Bassoon', 'Clarinet',
  'Piccolo', 'Flute', 'Recorder', 'Pan Flute', 'Blown Bottle', 'Shakuhachi', 'Whistle', 'Ocarina',
  'Lead 1 (square)', 'Lead 2 (sawtooth)', 'Lead 3 (calliope)', 'Lead 4 (chiff)', 'Lead 5 (charang)', 'Lead 6 (voice)', 'Lead 7 (fifths)', 'Lead 8 (bass+lead)',
  'Pad 1 (new age)', 'Pad 2 (warm)', 'Pad 3 (polysynth)', 'Pad 4 (choir)', 'Pad 5 (bowed)', 'Pad 6 (metallic)', 'Pad 7 (halo)', 'Pad 8 (sweep)',
  'FX 1 (rain)', 'FX 2 (soundtrack)', 'FX 3 (crystal)', 'FX 4 (atmosphere)', 'FX 5 (brightness)', 'FX 6 (goblins)', 'FX 7 (echoes)', 'FX 8 (sci-fi)',
  'Sitar', 'Banjo', 'Shamisen', 'Koto', 'Kalimba', 'Bagpipe', 'Fiddle', 'Shanai',
  'Tinkle Bell', 'Agogo', 'Steel Drums', 'Woodblock', 'Taiko Drum', 'Melodic Tom', 'Synth Drum', 'Reverse Cymbal',
  'Guitar Fret Noise', 'Breath Noise', 'Seashore', 'Bird Tweet', 'Telephone Ring', 'Helicopter', 'Applause', 'Gunshot',
];
export const DEFAULT_MIDI = 'Acoustic Grand';

/** The rising-last-note checkbox's text, verbatim (OBSERVED batch 6 and the screenshot). */
export const RISING_LABEL = 'Put rising last note on next-to-last (accented) AND last (unaccented) syllable:';
export const RISING_TEXT = '(On words accented on their next-to-last syllable, when the last two notes of the trope melody are rising in pitch, '
  + 'chant the last note on both the accented syllable and repeat it on the final syllable. [This is the default.] Uncheck this box to '
  + 'chant the final note only on the unaccented final syllable.)';
/** The screenshot reads "pauses" (OBSERVED batch 6's summary wrote "pause"). */
export const SHORTEN_LABEL = 'Shorten trope pauses between words';

export type HearPrefs = {
  singWords: boolean; playInstrument: boolean; accent: string; voiceType: string; pitch: string; midiInstrument: string;
  shortenPauses: boolean; risingLast: boolean;
};
export const DEFAULT_HEAR: HearPrefs = {
  singWords: true, playInstrument: false, accent: '', voiceType: '', pitch: '', midiInstrument: DEFAULT_MIDI,
  shortenPauses: false, risingLast: true,
};

/** A stored choice that is not (or no longer) in its list falls back to the default. */
export function cleanHear(h: HearPrefs): HearPrefs {
  const pick = (v: string, list: readonly string[], d: string) => (v === '' || list.includes(v) ? v : d);
  return {
    ...h,
    accent: pick(h.accent, ACCENTS, ''), voiceType: pick(h.voiceType, VOICES, ''), pitch: pick(h.pitch, PITCHES, ''),
    midiInstrument: GM_PROGRAMS.includes(h.midiInstrument) ? h.midiInstrument : DEFAULT_MIDI,
  };
}

/** What the panel changes in a Play's speak() options (over the Speed and Voice volume opts). */
export function hearSpeakOpts<T extends { att: number }>(h: HearPrefs, opts: T): T & Partial<SpeakOpts> {
  return { ...opts, ...hearOpts(h) };
}

/** The Instr. bus level a Play gets: the Instr. volume row, or 0 when "Play instrument accompaniment" is off. */
export const instrLevelFor = (h: Pick<HearPrefs, 'playInstrument'>, level: number): number => (h.playInstrument ? level : 0);

/** The Melody field shows a style name trimmed (esther-melody-field.png: "Ashkenazic - Binder: No detours", whose NAME
 *  ends in a space; Melody Help keeps it: core/melody/melodyHelp.ts). */
export const melodyLabel = (name: string) => name.trim();
