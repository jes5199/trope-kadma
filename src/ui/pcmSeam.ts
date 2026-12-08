// Seamless chunk joins. The browser resamples each 11025 Hz AudioBuffer on its own (Chrome: linear interpolation),
// so the last output frames of a chunk, which lie between its last sample and the next chunk's first, cannot see
// that next sample and fall towards 0: a faint tick at every seam (~68 µs, up to about -25 dBFS, ~2.4 per second).
// Fix: hold each chunk until the next one arrives and append the next chunk's first sample as a guard; the source
// plays only `length` samples (`start(when, 0, length / rate)`), so the guard is heard only through the
// interpolation, exactly as one continuous buffer would be. The last chunk of a call has no guard.

/** A chunk ready to schedule: its PCM, and the next chunk's first sample (null for the last chunk of a call). */
export type SeamChunk = { pcm: Int16Array; guard: number | null; startSample: number; length: number };

/** Int16 PCM → float samples, with `guard` (the next chunk's first Int16 sample) appended when given. */
export function seamSamples(pcm: Int16Array, guard: number | null): Float32Array<ArrayBuffer> {
  const f = new Float32Array(pcm.length + (guard === null ? 0 : 1));
  for (let i = 0; i < pcm.length; i++) f[i] = pcm[i] / 32768;
  if (guard !== null) f[pcm.length] = guard / 32768;
  return f;
}

/** Holds one chunk back so it can carry the next chunk's first sample. */
export class SeamJoiner {
  private held: { pcm: Int16Array; startSample: number } | null = null;

  /** The next chunk (contiguous, in order) arrived: returns the previous one, now with its guard, or null. */
  push(pcm: Int16Array, startSample: number): SeamChunk | null {
    if (!pcm.length) return null;
    const prev = this.held;
    this.held = { pcm, startSample };
    return prev ? { pcm: prev.pcm, guard: pcm[0], startSample: prev.startSample, length: prev.pcm.length } : null;
  }

  /** The call ended: the held chunk, without a guard (nothing follows it), or null. */
  flush(): SeamChunk | null {
    const prev = this.held;
    this.held = null;
    return prev ? { pcm: prev.pcm, guard: null, startSample: prev.startSample, length: prev.pcm.length } : null;
  }

  /** Samples held back (the chunk waiting for its successor), 0 if none. */
  get heldLength(): number { return this.held?.pcm.length ?? 0; }

  reset() { this.held = null; }
}
