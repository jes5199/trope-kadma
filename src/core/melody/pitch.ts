// Pitch math. Source: TROPE-TO-VOICE §4 (GetPitchNumber 018444ae; transposition 0183fc39..; Round 0183fedc;
// integer divide 0183ff21). Verified against the golden speak string: with T = +1 the 10 pitches of the Common
// Melody style come out as 138 155 174 185 207 233 247 261 277 311 Hz (207 config); T = -5 gives the 147 config.
import type { Style } from './tropedef';

const BASE: Record<string, number> = {
  C: 72, D: 74, E: 76, F: 77, G: 79, A: 81, B: 83,
  c: 60, d: 62, e: 64, f: 65, g: 67, a: 69, b: 71,
  '3': 48, '4': 50, '5': 52, '6': 53, '7': 55, '1': 57, '2': 59,
};

/**
 * GetPitchNumber. The original returns base*256 + frac; here {base, frac} are kept apart.
 * Grammar: letter/numeral, optional accidental (`#` sharp, `-` flat; a flat may also be written `b` after an
 * UPPERCASE letter, e.g. `Bb`), optional suffix (`/` or `,` -> frac -128; `x` or `+` -> frac +128; `%` -> frac 0).
 * Returns null for anything else (`False`, `""`): the caller decides what that means, never a silent note.
 * UNVERIFIED (R-PITCH): `-` as a flat spelling (`b-`, `2-`) is normalised to base-1; `b-` = 70 is confirmed by the
 * golden (b- -> 247 Hz), the others follow the same rule. Whether the original keeps the quarter-tone fraction
 * fractional after "/256" is unknown (§4 says it divides by 256 first); hz() accepts a fractional n.
 */
export function pitchNumber(token: string): { base: number; frac: number } | null {
  const m = /^([A-Ga-g1-7])([#-]|(?<=[A-G])b)?([/,x+%])?$/.exec(token);
  if (!m) return null;
  let base = BASE[m[1]];
  if (m[2] === '#') base += 1;
  else if (m[2]) base -= 1;
  let frac = 0;
  if (m[3] === '/' || m[3] === ',') frac = -128;
  else if (m[3] === 'x' || m[3] === '+') frac = 128;
  return { base, frac };
}

/** VB-style Round: half to even (decimal rounding of exact halves goes to the even neighbour). */
export function roundHalfEven(x: number): number {
  const f = Math.floor(x);
  const d = x - f;
  if (d < 0.5) return f;
  if (d > 0.5) return f + 1;
  return f % 2 === 0 ? f : f + 1;
}

const f32 = Math.fround;
/**
 * P = trunc(Round(13.75 * 2^((N + T - 9) / 12)) / 2). The runtime makes single-precision stores between the steps
 * (§4), mirrored here with Math.fround after the exponent division, the power and the product.
 * Round is taken as half-to-even (VB6 Round). UNVERIFIED which tie rule 0183fedc uses; no golden value sits on a tie.
 */
export function hz(n: number, t: number): number {
  const e = f32(f32(n + t - 9) / 12);
  const p = f32(2 ** e);
  const v = f32(f32(13.75) * p);
  return Math.trunc(roundHalfEven(v) / 2);
}

/** T = selection adjustment + pitch control + the style's AUDIOPITCHBEND (absent -> 0). KEY does not enter (spelling only). */
export function transposition(style: Pick<Style, 'audiopitchbend' | 'pitchbend'>, voiceAdj: 6 | 0 | -6 | -12, pitchControl = 0): number {
  return voiceAdj + pitchControl + style.pitchbend + style.audiopitchbend;
}
