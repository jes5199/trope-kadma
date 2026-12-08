// tt-6v1: the reader's playback clock with a producer slower than realtime. A simulated engine emits PCM chunks at
// a fraction of realtime; a simulated AudioContext clock advances with wall time (play-halts: the scheduler never asks
// for a suspend any more; it holds the next chunks back on an underrun: tests/unit/play-halts.test.ts). Checked: no
// gap unless the lead could not cover the call, no chunk is scheduled in the past, and the playhead and the mark
// under it never step backwards.
import { BufferedScheduler, ChunkScheduler, PlayheadRatchet, activeMarkIndex } from '../../src/playground/scheduler';

const RATE = 11025;
const CHUNK = 2756; // ~0.25 s, the emulator's chunk size order
const TICK = 16; // ms between frames

type Sim = {
  scheduled: { startSample: number; length: number; when: number; now: number }[];
  heads: number[]; // the playhead (samples) at each frame
  marks: number[]; // the mark index under the playhead at each frame (marks every 1000 samples)
  late: number; underruns: number; startWallMs: number | null; endWall: number;
  /** wall ms the scheduler spent held (phase 'paused') after the start: the clock ran on, the audio waited */ heldMs: number;
};

/** speed = audio seconds generated per wall second; startupMs = wall time before the first chunk. */
function simulate(opts: { speed: number; totalSec: number; startupMs?: number; stallAtMs?: number; stallMs?: number; expected?: boolean }): Sim {
  const { speed, totalSec, startupMs = 500, stallAtMs = -1, stallMs = 0, expected = true } = opts;
  const total = Math.round(totalSec * RATE);
  const s = new BufferedScheduler<{ startSample: number; length: number }>(expected ? totalSec : null, {}, RATE);
  const ratchet = new PlayheadRatchet();
  const markSamples = Array.from({ length: Math.ceil(total / 1000) }, (_, i) => ({ sample: i * 1000 }));
  const out: Sim = { scheduled: [], heads: [], marks: [], late: 0, underruns: 0, heldMs: 0, startWallMs: null, endWall: 0 };
  let ctx = 0; // AudioContext time (s): runs with wall time, never suspended
  let produced = 0;
  let nextChunkWall = startupMs + (Math.min(CHUNK, total) / RATE / speed) * 1000;
  const apply = (a: ReturnType<typeof s.update>, wall: number) => {
    for (const x of a.schedule) out.scheduled.push({ ...x.item, when: x.when, now: ctx });
    if (a.start && out.startWallMs === null) out.startWallMs = wall;
    // play-halts: the scheduler never asks for a suspend (the old `pause`/`resume` actions are gone)
    if ('pause' in a || 'resume' in a) throw new Error('BufferedScheduler asked to suspend/resume the clock');
  };
  for (let wall = 0; wall < 600_000; wall += TICK) {
    ctx += TICK / 1000;
    if (s.phase === 'paused') out.heldMs += TICK;
    const stalled = stallAtMs >= 0 && wall >= stallAtMs && wall < stallAtMs + stallMs; // the main thread is blocked
    while (!stalled && produced < total && wall >= nextChunkWall) {
      const len = Math.min(CHUNK, total - produced);
      s.receive({ startSample: produced, length: len }, produced, len, wall);
      produced += len;
      if (produced >= total) s.finish();
      apply(s.update(ctx, wall), wall);
      nextChunkWall += (Math.min(CHUNK, total - produced) / RATE / speed) * 1000;
    }
    if (stalled) continue; // no frames, no messages handled
    apply(s.update(ctx, wall), wall);
    const el = s.elapsedSamples(ctx);
    if (el !== -Infinity) {
      const head = ratchet.advance(el);
      out.heads.push(head);
      out.marks.push(activeMarkIndex(markSamples, head));
      if (s.done && head >= total) { out.endWall = wall; break; }
    }
  }
  out.underruns = s.underruns;
  return out;
}

const nonDecreasing = (xs: number[]) => xs.every((x, i) => i === 0 || x >= xs[i - 1]);
/** every chunk starts exactly where the previous one ended (one timeline, no gap, no overlap) */
const noOverlap = (c: Sim['scheduled']) => c.every((x, i) => i === 0 || x.when >= c[i - 1].when + c[i - 1].length / RATE - 1e-9);
const gapless = (c: Sim['scheduled']) => c.every((x, i) => i === 0 || Math.abs(x.when - (c[i - 1].when + c[i - 1].length / RATE)) < 1e-9);

describe('BufferedScheduler with a slow producer (tt-6v1)', () => {
  it('0.7× realtime, 60 s: no gap, nothing scheduled in the past, playhead and mark never step back', () => {
    const r = simulate({ speed: 0.7, totalSec: 60 });
    expect(r.scheduled.length).toBe(Math.ceil(60 * RATE / CHUNK));
    expect(gapless(r.scheduled)).toBe(true);
    expect(r.scheduled.every((x) => x.when >= x.now)).toBe(true);
    expect(r.underruns).toBe(0); // 60 s at 0.7× needs 60·0.3·1.25 = 22.5 s of lead (≤ maxLead 30)
    expect(nonDecreasing(r.heads)).toBe(true);
    expect(nonDecreasing(r.marks)).toBe(true);
    expect(r.marks[r.marks.length - 1]).toBe(Math.ceil(60 * RATE / 1000) - 1); // walked to the last mark
  });

  it('0.7× realtime with the length known: the lead is sized from the measured rate, capped at maxLead', () => {
    const r = simulate({ speed: 0.7, totalSec: 20 });
    // 20 s at 0.7× needs 20·0.3·1.25 = 7.5 s of lead: no pause at all.
    expect(r.underruns).toBe(0);
    expect(gapless(r.scheduled)).toBe(true);
  });

  it('0.7× realtime for a long call: holds on an underrun (counted) instead of skipping', () => {
    const r = simulate({ speed: 0.7, totalSec: 300 });
    expect(r.underruns).toBeGreaterThan(0);
    // each hold is exactly one gap in the timeline, and the gaps are the time held (+ startDelay 0.1 s each, ± a frame)
    const gaps = r.scheduled.slice(1).map((x, i) => x.when - (r.scheduled[i].when + r.scheduled[i].length / RATE)).filter((g) => g > 1e-9);
    expect(gaps.length).toBe(r.underruns);
    const sum = gaps.reduce((a, b) => a + b, 0);
    expect(r.heldMs).toBeGreaterThan(0);
    expect(Math.abs(sum - (r.heldMs / 1000 + 0.1 * r.underruns))).toBeLessThanOrEqual(0.04 * r.underruns);
    expect(noOverlap(r.scheduled)).toBe(true);
    expect(nonDecreasing(r.heads)).toBe(true);
  });

  it('length unknown: still no gap and no backward step', () => {
    const r = simulate({ speed: 0.7, totalSec: 60, expected: false });
    expect(noOverlap(r.scheduled)).toBe(true);
    expect(r.scheduled.every((x) => x.when >= x.now)).toBe(true);
    expect(nonDecreasing(r.marks)).toBe(true);
  });

  it('a slow start (6 s before the first chunk, then 1.3×) waits for the lead and never pauses', () => {
    const r = simulate({ speed: 1.3, totalSec: 40, startupMs: 6000 });
    expect(r.underruns).toBe(0);
    expect(r.startWallMs).toBeGreaterThan(6000);
  });

  it('faster than realtime: starts after the minimum lead (2 s of audio) and never pauses', () => {
    const r = simulate({ speed: 3, totalSec: 30 });
    expect(r.underruns).toBe(0);
    expect(r.startWallMs! - 500).toBeLessThan(1000); // 2 s of audio at 3× ≈ 0.67 s of generation
  });

  it('a short utterance that ends before the lead is reached starts on done', () => {
    const r = simulate({ speed: 0.7, totalSec: 0.6 });
    expect(r.startWallMs).not.toBeNull();
    expect(r.scheduled.length).toBe(3);
    expect(gapless(r.scheduled)).toBe(true);
  });

  it('if the main thread stalls past the buffer, the next chunks are held and re-anchored; the highlight never steps back', () => {
    const r = simulate({ speed: 0.7, totalSec: 120, stallAtMs: 60000, stallMs: 40000 }); // after the start (~43 s: a 30 s lead)
    expect(r.underruns).toBeGreaterThan(0);
    expect(noOverlap(r.scheduled)).toBe(true);
    expect(r.scheduled.every((x) => x.when >= x.now)).toBe(true);
    expect(nonDecreasing(r.heads)).toBe(true);
    expect(nonDecreasing(r.marks)).toBe(true);
  });
});

describe('the old ChunkScheduler under the same load (the failure tt-6v1 fixes)', () => {
  it('slides t0 on an underrun: the raw playhead steps back and the audio has a gap', () => {
    const s = new ChunkScheduler(0.08, 0.02, RATE);
    let ctx = 0, produced = 0, next = 500 + (CHUNK / RATE / 0.7) * 1000;
    const heads: number[] = [], whens: number[] = [];
    for (let wall = 0; wall < 30_000; wall += TICK) {
      ctx += TICK / 1000;
      while (wall >= next) { whens.push(s.schedule(produced, ctx)); produced += CHUNK; next += (CHUNK / RATE / 0.7) * 1000; }
      if (s.t0 !== null) heads.push(s.elapsedSamples(ctx));
    }
    expect(s.underruns).toBeGreaterThan(0);
    expect(nonDecreasing(heads)).toBe(false);
    expect(whens.every((w, i) => i === 0 || Math.abs(w - (whens[i - 1] + CHUNK / RATE)) < 1e-9)).toBe(false);
  });
});

describe('PlayheadRatchet', () => {
  it('never returns a smaller playhead', () => {
    const r = new PlayheadRatchet();
    expect([0, 1102, 0, 1102, 2205, 1500, 3000].map((x) => r.advance(x))).toEqual([0, 1102, 1102, 1102, 2205, 2205, 3000]);
  });
  it('refuses a lower mark than one already shown (0 → 1 → 0 stays at 1)', () => {
    const r = new PlayheadRatchet();
    expect([0, 1, 0, 1, 2, null, 1].map((m) => r.accept(m))).toEqual([true, true, false, true, true, true, false]);
  });
});
