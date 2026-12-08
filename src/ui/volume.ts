// Toolbar volume levels (Voice, Instr.): 0..VOL_STEPS, shown as a bar of VOL_STEPS ticks with − / +. Pure.
// Observed (shots/m4/sliders-default.png, sl-m4-2-instrvol-{min,max}.png, voicevol-{min,max}.png): both rows draw 6
// bars, so 7 positions (0–6); both default to 3. Confirmed by reference batch 17 (shots/b17/2a..2e, tt-84i): Voice bars
// 0..6 → att 00/50/60/70/80/90/99 with [:volume set 99] unchanged, Instr. byte-identical (GATE b17 in
// tests/corpus/speak-speed.test.ts).
// Voice: the level goes INTO THE STRING as `[:volume att NN]` (src/core/speak/speed.ts VOICE_ATT, gated byte for
// byte), so DECtalk makes the PCM level exactly as in the original (att 00 = silence with unchanged timing). The voice's
// Web Audio bus stays at unity (VOICE_BUS_LEVEL): a gain on top would attenuate twice.
// Instr.: a Web Audio gain (it never enters the string: m4-2-instrvol-{min,max}.txt = the default call). Level 0 is
// exactly gain 0; otherwise a square-law curve (level/steps)². UNVERIFIED (R-VOL): the original's Instr. curve.
import { VOICE_POSITIONS } from '../core/speak/speed';
/** One source for the range: the Voice positions gated in speed.ts (7 positions → 6 steps). */
export const VOL_STEPS = VOICE_POSITIONS - 1;
export const DEFAULT_VOICE_LEVEL = 3;
export const DEFAULT_INSTR_LEVEL = 3;
/** The level handed to the player for the voice bus: unity gain (the voice level is in the speak() string). */
export const VOICE_BUS_LEVEL = VOL_STEPS;

export const clampLevel = (l: number): number => (Number.isFinite(l) ? Math.max(0, Math.min(VOL_STEPS, Math.round(l))) : 0);

export function levelGain(level: number): number {
  const l = clampLevel(level);
  return l === 0 ? 0 : (l / VOL_STEPS) ** 2;
}
