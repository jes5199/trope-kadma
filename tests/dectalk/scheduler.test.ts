import { ChunkScheduler, activeMarkIndex, insertMark } from '../../src/playground/scheduler';

describe('ChunkScheduler', () => {
  it('anchors t0 at the first chunk and plays chunks back to back', () => {
    const s = new ChunkScheduler(0.1, 0.02, 11025);
    expect(s.schedule(0, 5)).toBeCloseTo(5.1);
    expect(s.t0).toBeCloseTo(5.1);
    expect(s.schedule(5513, 5.01)).toBeCloseTo(5.1 + 5513 / 11025);
    expect(s.schedule(11026, 5.3)).toBeCloseTo(5.1 + 11026 / 11025);
    expect(s.underruns).toBe(0);
  });

  it('slides the timeline when a chunk arrives late, keeping marks in sync', () => {
    const s = new ChunkScheduler(0.1, 0.02, 11025);
    s.schedule(0, 0); // t0 = 0.1; chunk 2 due at 0.6
    const when = s.schedule(5513, 1.0); // arrives 0.4 s late
    expect(when).toBeCloseTo(1.02);
    expect(s.underruns).toBe(1);
    expect(s.t0! + 5513 / 11025).toBeCloseTo(when); // timeline moved with it
    expect(s.elapsedSamples(1.02)).toBeCloseTo(5513);
  });

  it('reports elapsed samples relative to t0', () => {
    const s = new ChunkScheduler(0.1);
    expect(s.elapsedSamples(3)).toBe(-Infinity);
    s.schedule(0, 2);
    expect(s.elapsedSamples(2.1)).toBeCloseTo(0);
    expect(s.elapsedSamples(3.1)).toBeCloseTo(11025);
  });
});

describe('mark highlight selection', () => {
  const marks = [{ sample: 0 }, { sample: 100 }, { sample: 100 }, { sample: 5000 }];
  it('picks the last mark at or before the playhead', () => {
    expect(activeMarkIndex(marks, -1)).toBe(-1);
    expect(activeMarkIndex(marks, 0)).toBe(0);
    expect(activeMarkIndex(marks, 99.9)).toBe(0);
    expect(activeMarkIndex(marks, 100)).toBe(2);
    expect(activeMarkIndex(marks, 4999)).toBe(2);
    expect(activeMarkIndex(marks, 1e9)).toBe(3);
    expect(activeMarkIndex([], 10)).toBe(-1);
  });
  it('highlight threshold matches ctx.currentTime - t0 >= sample/11025', () => {
    const s = new ChunkScheduler(0.1);
    s.schedule(0, 0);
    const m = [{ sample: 11025 }];
    expect(activeMarkIndex(m, s.elapsedSamples(1.0999))).toBe(-1);
    expect(activeMarkIndex(m, s.elapsedSamples(1.1001))).toBe(0);
  });
  it('insertMark keeps samples sorted and is stable', () => {
    let l: { sample: number; id: string }[] = [];
    for (const [sample, id] of [[50, 'a'], [10, 'b'], [50, 'c'], [0, 'd']] as const) l = insertMark(l, { sample, id });
    expect(l.map((x) => x.id)).toEqual(['d', 'b', 'a', 'c']);
  });
});
