// What a profile's settings (profile.ts) mean, in the workalike's own terms (slice 3, tt-ri6s.11). Pure.
// The mobile reader plays through the workalike's path (ui/readerPlay.ts readerChant, which applies ui/hear.ts
// hearSpeakOpts to the Prefs it is handed), so a profile becomes the workalike's Prefs: the same options give the same
// speak() string, byte for byte (tests/corpus/speak-hear.test.ts gates those against the original's captures).
import { DEFAULT_PREFS, type Prefs } from '../ui/store';
import { GM_PROGRAMS, PITCHES } from '../ui/hear';
import { PALETTES, type GroupColors } from '../core/tropes/colors';
import { PALETTE_IDS, type LinkProfile, type PaletteId } from './profile';

/** Semitones → the workalike's "Pitch:" entry ("+3 tones", "-12 tones"); 0 → '' (blank, its default: the same string). */
export function pitchLabel(n: number): string {
  if (!Number.isInteger(n) || n === 0) return '';
  const l = `${n > 0 ? '+' : ''}${n} tones`;
  return PITCHES.includes(l) ? l : '';
}

/** The workalike's Prefs a Play of this profile uses: its defaults, with the profile's speed and "What you hear". */
export function profilePrefs(p: LinkProfile): Prefs {
  return {
    ...DEFAULT_PREFS,
    speed: p.speed,
    voiceLevel: p.vol,
    instrLevel: p.ivol,
    singWords: p.sing,
    playInstrument: p.instr,
    accent: p.accent,
    voiceType: p.voice,
    pitch: pitchLabel(p.pitch),
    midiInstrument: GM_PROGRAMS[p.midi] ?? GM_PROGRAMS[0],
    shortenPauses: p.shorten,
  };
}

/** The trope-group colours of a palette (the workalike's three buttons under "Customize highlight colors"). */
export const paletteColors = (id: PaletteId): GroupColors => PALETTES[PALETTE_IDS.indexOf(id)]?.colors ?? PALETTES[0].colors;

/** What the settings sheet calls each palette. */
export const PALETTE_LABEL: Record<PaletteId, string> = { v5: 'Original (Version 5)', five: 'Five colours', ten: 'Ten colours' };
