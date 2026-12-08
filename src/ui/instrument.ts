// tt-39d: now the FALLBACK sound (until the General MIDI SoundFont is ready, or if it fails: sfInstrument.ts).
// The Instr. track's sound: one oscillator per note, scheduled on the AudioContext at the times the player computes
// from the index marks (instrSchedule.ts). A note's end is re-timed when the next mark arrives. `silence()` cuts
// everything at once (Stop).
//
// The original's Instr. track is MIDI, default "Acoustic Grand" (docs/OBSERVED.md batch 6), off by default ("Play
// instrument accompaniment"). Its messages are known (s1.log; the note numbers, +12 semitones, ordering and program
// timing are modelled and gated in midi.ts); its SOUND is whatever GM synth the PC had. We have no GM synth: each GM
// family maps to a Web Audio timbre (timbreFor), a deliberate difference (docs/OBSERVED.md, R-INSTR). The pitch
// played is the MIDI note's equal-tempered frequency (midi.ts instrHz), not the sung hz.
// UNVERIFIED: the peak level relative to the voice (a MIDI trace carries only velocity 72, not loudness). Distinct timbres: pianos (the default: a decaying stack of partials), chromatic percussion,
// organs, guitars and basses (plucked), strings and ensembles, brass, reeds, pipes, synth leads; the rest (pads, FX,
// ethnic, percussive, sound effects) fall back to the soft triangle the track used before.

/** One family's sound: harmonic partial amplitudes (1 = the fundamental), attack, and the decay time constant while
 *  the note is held (Infinity = sustained), down to `floor` of the peak. */
export type Timbre = { family: string; partials: readonly number[]; attack: number; decay: number; floor: number; peak: number };

const T = (family: string, partials: number[], attack: number, decay: number, floor: number, peak = 0.3): Timbre =>
  ({ family, partials, attack, decay, floor, peak });
/** By GM program group of 8 (program 0–127 >> 3). */
const FAMILIES: readonly Timbre[] = [
  T('piano', [1, 0.55, 0.32, 0.2, 0.12, 0.07, 0.04], 0.006, 0.45, 0.12, 0.34),
  T('chromatic percussion', [1, 0, 0, 0.35, 0, 0, 0, 0, 0.15], 0.003, 0.25, 0.02, 0.32),
  T('organ', [1, 0.8, 0.55, 0.4, 0, 0.3, 0, 0.25], 0.02, Infinity, 1, 0.22),
  T('guitar', [1, 0.7, 0.45, 0.35, 0.22, 0.15, 0.1, 0.06], 0.004, 0.3, 0.05),
  T('bass', [1, 0.5, 0.2, 0.1], 0.006, 0.5, 0.1, 0.36),
  T('strings', [1, 0.5, 0.33, 0.25, 0.2, 0.16, 0.14, 0.12], 0.08, Infinity, 1, 0.2),
  T('ensemble', [1, 0.5, 0.33, 0.25, 0.2, 0.16, 0.14, 0.12], 0.1, Infinity, 1, 0.2),
  T('brass', [1, 0.85, 0.7, 0.55, 0.4, 0.3, 0.2, 0.12], 0.035, Infinity, 1, 0.2),
  T('reed', [1, 0.05, 0.5, 0.05, 0.3, 0.05, 0.18], 0.03, Infinity, 1, 0.22),
  T('pipe', [1, 0.12, 0.04], 0.04, Infinity, 1, 0.3),
  T('synth lead', [1, 0, 0.33, 0, 0.2, 0, 0.14, 0, 0.11], 0.01, Infinity, 1, 0.18),
];
const FALLBACK = T('triangle (fallback)', [1, 0, 1 / 9, 0, 1 / 25, 0, 1 / 49], 0.01, Infinity, 1, 0.3);
export const RELEASE = 0.03;

/** The timbre for GM program `program` (0-based). */
export function timbreFor(program: number): Timbre {
  return FAMILIES[Math.floor(program / 8)] ?? FALLBACK;
}

type Voice = { osc: OscillatorNode; env: GainNode; mark: number; t0: number; t1: number; hz: number; tb: Timbre };

export class Instrument {
  private voices = new Map<number, Voice>();
  private timbre: Timbre = timbreFor(0);
  private waves = new Map<Timbre, PeriodicWave>();
  /** Debug hook: called with the AudioContext start time of each note-on (a re-timed note calls it again). */
  onNoteOn: ((mark: number, when: number) => void) | null = null;

  constructor(private ctx: AudioContext, private out: AudioNode) {}

  /** The GM program (0-based) for the notes started from now on. */
  setProgram(program: number) { this.timbre = timbreFor(program); }
  get family(): string { return this.timbre.family; }

  private wave(tb: Timbre): PeriodicWave {
    let w = this.waves.get(tb);
    if (!w) {
      const real = new Float32Array(tb.partials.length + 1);
      const imag = new Float32Array(tb.partials.length + 1);
      tb.partials.forEach((a, i) => { imag[i + 1] = a; });
      w = this.ctx.createPeriodicWave(real, imag);
      this.waves.set(tb, w);
    }
    return w;
  }

  /** Plays note `mark` from t0 to t1 (AudioContext seconds); a start already past begins now. */
  start(mark: number, t0: number, t1: number, hz: number) {
    this.kill(mark);
    const tb = this.timbre;
    const now = this.ctx.currentTime;
    const at = Math.max(t0, now);
    const osc = this.ctx.createOscillator();
    osc.setPeriodicWave(this.wave(tb));
    osc.frequency.value = hz;
    const env = this.ctx.createGain();
    env.gain.value = 0;
    osc.connect(env).connect(this.out);
    const v: Voice = { osc, env, mark, t0: at, t1: Math.max(t1, at + tb.attack), hz, tb };
    env.gain.setValueAtTime(0, at);
    env.gain.linearRampToValueAtTime(tb.peak, at + tb.attack);
    osc.start(at); // before envelopeEnd: stop() on an unstarted source throws
    this.envelopeEnd(v);
    osc.onended = () => { if (this.voices.get(mark) === v) this.voices.delete(mark); env.disconnect(); };
    this.voices.set(mark, v);
    this.onNoteOn?.(mark, at);
  }

  /** Whether note `mark` has an oscillator (started and not yet ended). */
  has(mark: number): boolean { return this.voices.has(mark); }

  /** Moves note `mark`'s end to t1 (the next mark has arrived). */
  end(mark: number, t1: number) {
    const v = this.voices.get(mark);
    if (!v) return;
    v.t1 = Math.max(t1, v.t0 + v.tb.attack);
    v.env.gain.cancelScheduledValues(v.t0 + v.tb.attack + 1e-6); // keeps the attack ramp
    this.envelopeEnd(v);
  }

  /** Stop: every note off now. */
  silence() {
    for (const v of this.voices.values()) {
      try { v.osc.stop(); } catch { /* never started */ }
      v.osc.disconnect(); v.env.disconnect();
    }
    this.voices.clear();
  }

  private kill(mark: number) {
    const v = this.voices.get(mark);
    if (!v) return;
    this.voices.delete(mark);
    try { v.osc.stop(); } catch { /* never started */ }
    v.osc.disconnect(); v.env.disconnect();
  }

  /** The held part (a decay towards floor × peak for a percussive timbre) and the release to 0 at t1. */
  private envelopeEnd(v: Voice) {
    const { attack, decay, floor, peak } = v.tb;
    const top = v.t0 + attack + 1e-6;
    const rel = Math.max(top, v.t1 - RELEASE);
    const level = heldLevel(v.tb, rel - top);
    if (Number.isFinite(decay)) v.env.gain.setTargetAtTime(peak * floor, top, decay / 3);
    v.env.gain.setValueAtTime(level, rel);
    v.env.gain.linearRampToValueAtTime(0, v.t1);
    v.osc.stop(v.t1 + 0.005);
  }
}

/** The envelope level `held` seconds after the attack's peak (setTargetAtTime with time constant decay/3). */
export function heldLevel(tb: Timbre, held: number): number {
  if (!Number.isFinite(tb.decay)) return tb.peak;
  const f = tb.peak * tb.floor;
  return f + (tb.peak - f) * Math.exp(-Math.max(0, held) / (tb.decay / 3));
}
