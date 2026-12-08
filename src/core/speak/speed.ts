// The toolbar's Speed and Voice volume positions → what they change in the speak() string. Pure. Tables, not formulas:
// every value below is read off the original app's own speak() strings (reference msg 50425; B'reisheet Shabbat, every tab
// ticked from Rishon, 207 config; tests/fixtures/golden/m4-1-speed-*.txt, m4-2-voicevol-*.txt), gated byte for byte
// in tests/corpus/speak-speed.test.ts. Derivation and evidence: docs/M4-SPEED.md.

/** Speed: 14 positions (0 … 13 lit bars of 13), default 4. */
export const SPEED_POSITIONS = 14;
export const DEFAULT_SPEED = 4;
/** The melody tempo per position: every note and rest is dur2ms(letter, bpm) (multiplier 2). Integer bpm, ties up. */
export const SPEED_BPM: readonly number[] = [18, 22, 29, 38, 46, 54, 61, 78, 83, 90, 122, 155, 180, 216];
/** The header's `[:rate N]` per position (DECtalk's speaking rate; it times the consonants the string leaves open). */
export const SPEED_RATE: readonly number[] = [90, 90, 90, 90, 97, 105, 120, 135, 145, 150, 150, 150, 150, 200];

/** Voice volume: 7 positions (0 … 6 lit bars of 6), default 3. */
export const VOICE_POSITIONS = 7;
export const DEFAULT_VOICE = 3;
/** The header's `[:volume att NN]` per position. DECtalk applies it: 00 is silence with the same timing and marks
 *  (tests/dectalk/voice-att.test.ts); each step of 10 is about +3 dB. */
export const VOICE_ATT: readonly number[] = [0, 50, 60, 70, 80, 90, 99];

const clampTo = (n: number, p: number, dflt: number) => (Number.isFinite(p) ? Math.max(0, Math.min(n - 1, Math.round(p))) : dflt);
export const clampSpeed = (p: number): number => clampTo(SPEED_POSITIONS, p, DEFAULT_SPEED);
export const clampVoice = (p: number): number => clampTo(VOICE_POSITIONS, p, DEFAULT_VOICE);

/** What a Speed and a Voice volume position put into a speak() call (spread over CAPTURE_207). */
export function playbackOpts(speed: number, voice: number): { bpm: number; rate: number; att: number } {
  const s = clampSpeed(speed);
  return { bpm: SPEED_BPM[s], rate: SPEED_RATE[s], att: VOICE_ATT[clampVoice(voice)] };
}
