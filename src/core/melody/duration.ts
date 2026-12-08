// Duration math. Source: TROPE-TO-VOICE §5 (Dur2ms 0183bf08, D at 0185a78b).

/** D(letter): fraction of a whole note. Dotted = x1.5 (dot presence, not count, so "s.." == "s."). */
export const D: Record<string, number> = {
  w: 1, i: 1, h: 0.5, j: 0.5, q: 0.25, k: 0.25, e: 0.125, l: 0.125, s: 0.0625, m: 0.0625, t: 0.03125, n: 0.03125, f: 0.015625, o: 0.015625,
};

/**
 * duration_ms = Round((60 / bpm) * D * multiplier * 1000); multiplier is 2 in the analysed caller.
 * Round takes an exact half UP: the speed captures hold three exact ties and all three go up (bpm 18 t. 312.5 → 313,
 * bpm 90 t. 62.5 → 63, bpm 180 s. 62.5 → 63; docs/M4-SPEED.md). Half-to-even would give 312, 62, 62. At bpm 46 no
 * duration is a tie, so the default-speed gates cannot tell the two apart.
 */
export function dur2ms(letter: string, bpm: number, mult = 2): number {
  const base = D[letter.charAt(0).toLowerCase()];
  if (base === undefined) throw new Error(`UnknownDuration: letter ${JSON.stringify(letter)}`);
  const d = letter.includes('.') ? base * 1.5 : base;
  return Math.floor((60 / bpm) * d * mult * 1000 + 0.5);
}

/** The default Speed position's tempo (src/core/speak/speed.ts SPEED_BPM[4]; gated with all 14 positions). */
export const DEFAULT_BPM = 46;

export type NotePos = 'pretonic' | 'stressed' | 'posttonic';

export class UnknownDuration extends Error {
  constructor(public code: string) {
    super(`UnknownDuration: XML DURATION ${JSON.stringify(code)} has no evidence-backed letter (R-DUR)`);
    this.name = 'UnknownDuration';
  }
}

// DISAGREEMENT with the sibling's feasibility:docs/DURATION-PITCH-PIPELINE.md §A.2 (settled in favour of the golden):
// that document reads the XML number as 32nd-note units (8 -> quarter, 4 -> eighth, 16 -> half, 32 -> whole) with
// bpm 92 and multiplier 2. It is PROVEN only for the single value 8, whose result (326 ms) is the same in both
// readings (q at bpm 92 == e at bpm 46). For every other code the readings differ by a factor that is not constant:
// the golden speak string (the app's actual output, decoded in the plan's "Golden-string analysis" table) has
// DURATION 4 at 652 ms (sibling: 163), 6 at 489 (sibling: 245), 16 at 163 (sibling: 652), 32 at 82 (sibling: 978).
// So the number behaves like a note denominator (4 = quarter, 8 = eighth, 16 = sixteenth, 32 = thirty-second;
// 3/6/12 = dotted forms) played at bpm 46 x 2, and the letter table below is derived from the golden, not from the
// sibling. The sibling's "clean values" argument (2^k and 1.5*2^k) is consistent with both; only the golden decides.
const D1: Record<string, string> = {
  '3': 'q.', '4': 'q', '6': 'e.', '8': 'e', '12': 's.', '16': 's', '32': 't', '10': 'e', '11': 'e', '5': 'q',
};
// (UNVERIFIED H-D2) a post-tonic final note is shortened one table step for codes 5 and 6.
const POSTTONIC: Record<string, string> = { '5': 'e.', '6': 'e' };

/**
 * XML NOTE DURATION code -> D letter, for a note on a syllable in position `pos`. Codes without observed evidence
 * (2 7 9 14 17 18 20 24 64 "") throw UnknownDuration; the engine catches it, substitutes `e` and records a diagnostic.
 * Position only changes the result for post-tonic notes (H-D2); pretonic behaves like stressed.
 */
export function xmlDurationLetter(code: string, pos: NotePos): string {
  if (pos === 'posttonic' && code in POSTTONIC) return POSTTONIC[code];
  const l = D1[code];
  if (l === undefined) throw new UnknownDuration(code);
  return l;
}

/**
 * The converter at 02268066 (sibling TROPE-TO-VOICE §11.3, static trace): the adjusted DURATION integer → one D
 * letter. 1 w · 2 h · 3 q. · 4–5 q · 6–7 e. · 8–11 e · 12–15 s. · 16–22 s · 23–31 t. · 32–47 t · ≥48 f. · ≤0 ''.
 * For the unadjusted codes it reproduces D1 exactly (3 4 5 6 8 10 11 12 16 32); the melody engine feeds it the
 * integer after the allocation adjustments (allocate.ts: upbeat compression, shewa ×3, post-tonic).
 */
export function durationToken(n: number): string {
  if (n <= 0) return '';
  if (n === 1) return 'w';
  if (n === 2) return 'h';
  if (n === 3) return 'q.';
  if (n <= 5) return 'q';
  if (n <= 7) return 'e.';
  if (n <= 11) return 'e';
  if (n <= 15) return 's.';
  if (n <= 22) return 's';
  if (n <= 31) return 't.';
  if (n <= 47) return 't';
  return 'f.';
}
