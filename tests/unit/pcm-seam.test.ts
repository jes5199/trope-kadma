// Chunk seams (pcmSeam.ts): each chunk's buffer carries the next chunk's first sample, so the browser's per-buffer
// resampler interpolates across the seam as it would inside one buffer (no tick); the last chunk has no guard.
import { SeamJoiner, seamSamples } from '../../src/ui/pcmSeam';

describe('seam guard samples', () => {
  it('seamSamples scales Int16 to [-1, 1) and appends the guard', () => {
    const f = seamSamples(new Int16Array([0, 16384, -32768]), 8192);
    expect(Array.from(f)).toEqual([0, 0.5, -1, 0.25]);
    expect(seamSamples(new Int16Array([16384]), null).length).toBe(1);
  });

  it('SeamJoiner holds one chunk back, gives it the next chunk\'s first sample, and flushes the last without one', () => {
    const j = new SeamJoiner();
    const a = new Int16Array([1, 2, 3]), b = new Int16Array([40, 50]), c = new Int16Array([600]);
    expect(j.push(a, 0)).toBeNull();
    expect(j.push(b, 3)).toEqual({ pcm: a, guard: 40, startSample: 0, length: 3 });
    expect(j.push(c, 5)).toEqual({ pcm: b, guard: 600, startSample: 3, length: 2 });
    expect(j.flush()).toEqual({ pcm: c, guard: null, startSample: 5, length: 1 });
    expect(j.flush()).toBeNull();
  });

  it('joined buffers, each played to its length, reproduce the PCM exactly; the guards are the following samples', () => {
    const pcm = Int16Array.from({ length: 1000 }, (_, i) => Math.round(Math.sin(i / 7) * 20000));
    const j = new SeamJoiner(), out: number[] = [];
    const take = (c: ReturnType<SeamJoiner['flush']>) => {
      if (!c) return;
      const f = seamSamples(c.pcm, c.guard);
      out.push(...f.subarray(0, c.length));
      if (c.guard !== null) expect(f[c.length]).toBe(pcm[c.startSample + c.length] / 32768);
    };
    for (let s = 0; s < 1000; s += 137) take(j.push(pcm.subarray(s, Math.min(1000, s + 137)), s));
    take(j.flush());
    expect(out).toEqual(Array.from(pcm, (x) => x / 32768));
  });

  it('an empty chunk is ignored', () => {
    const j = new SeamJoiner();
    j.push(new Int16Array([5]), 0);
    expect(j.push(new Int16Array(0), 1)).toBeNull();
    expect(j.flush()?.guard).toBeNull();
  });
});
