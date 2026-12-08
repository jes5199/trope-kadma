// play-halts: "playing the music, occasionally it just halts"; "it sputters out and freezes, nothing in the console"
// (jes, desktop Chrome on an M1, deep into a long reading). Two root causes, each simulated here against the
// reader's BufferedScheduler with an AudioContext clock that runs with wall time unless the browser stops it:
// 1. Everything generated was scheduled at once. A whole parasha is ~47 min of audio, ~11,000 chunks; generated
//    faster than realtime, thousands of AudioBufferSourceNodes (and Instr. oscillators) wait in the graph, and the
//    render thread pulls every one of them every 128 frames. Measured in headless Chromium
//    (scripts/pending-sources-exp.ts): 500 pending sources: clock 1.00× realtime; 2,000: 0.52×; 6,000: 0.09×: the
//    audio sputters, then all but stops, with no error anywhere. Fix: only `horizon` seconds are ever scheduled.
// 2. An underrun suspended the AudioContext and relied on resume() to restart it. A resume() that is refused
//    (Safari/iOS outside a gesture) or a context the browser stops ('interrupted') stranded playback for good. Fix:
//    the clock is never suspended; on an underrun the scheduler holds the next chunks back and re-anchors the timeline
//    when enough is buffered (the playhead waits at the end of the audio already heard: it never moves back).
import { BufferedScheduler, PlayheadRatchet, type BufferAction } from '../../src/playground/scheduler';

const RATE = 11025;
const CHUNK = 2756; // ~0.25 s, the emulator's chunk size order

type Item = { startSample: number; length: number };
type Opts = {
  speed: number; totalSec: number; startupMs?: number;
  /** ms between frames (rAF); Infinity = no frames (a hidden tab) */ frameMs?: number;
  /** ms between timer-driven updates (none if absent) */ timerMs?: number;
  /** the browser stops the AudioContext clock at this wall ms for `clockStopMs` (an 'interrupted' context whose resume()
   *  is refused until the user taps "Tap to continue"): ctx time stands still meanwhile */ clockStopAtMs?: number; clockStopMs?: number;
  /** wall ms from which the producer stops for `stallMs` (the worker busy, or GC) */ stallAtMs?: number; stallMs?: number;
  expected?: boolean; maxWallMs?: number;
  /** the length the chant's notes promise (default: the real length); the real audio may run longer */ expectedSec?: number;
  /** report the generator's progress to the scheduler (`reached`) every this many expected seconds, as the player does
   *  on each index mark: the audio is the notes' expected timeline stretched to `totalSec` */ marksEverySec?: number;
};
type Sim = {
  finished: boolean; endWall: number; underruns: number;
  scheduled: { startSample: number; length: number; when: number; now: number }[];
  /** the most audio (s) ever scheduled ahead of the clock; the most sources ever pending (not yet ended) */ maxAhead: number; maxPending: number;
  heads: number[];
  /** the playhead ran ahead of the sound actually playing (samples, worst case) */ headOverSound: number;
  /** actions that asked the caller to suspend or resume its clock (the old design's pause/resume) */ clockRequests: number;
  /** the playhead (samples) when the clock stopped and when it restarted */ headAtStop: number | null; headAtRestart: number | null;
};

function simulate(o: Opts): Sim {
  const { speed, totalSec, startupMs = 500, frameMs = 16, timerMs, clockStopAtMs = -1, clockStopMs = 0, stallAtMs = -1, stallMs = 0, expected = true, maxWallMs = 3_600_000 } = o;
  const total = Math.round(totalSec * RATE);
  const s = new BufferedScheduler<Item>(expected ? (o.expectedSec ?? totalSec) : null, {}, RATE);
  const ratchet = new PlayheadRatchet();
  const out: Sim = { finished: false, endWall: 0, underruns: 0, scheduled: [], maxAhead: 0, maxPending: 0, heads: [], headOverSound: 0, clockRequests: 0, headAtStop: null, headAtRestart: null };
  let ctx = 0, produced = 0, pendingFrom = 0;
  let nextChunkWall = startupMs + (Math.min(CHUNK, total) / RATE / speed) * 1000;
  let nextFrame = 0, nextTimer = timerMs ?? Infinity;
  const expSec = o.expectedSec ?? totalSec;
  let nextMarkAt = 0; // expected seconds of the next mark
  const apply = (a: BufferAction<Item>) => {
    for (const x of a.schedule) out.scheduled.push({ ...x.item, when: x.when, now: ctx });
    // the clock is the browser's alone: an action that asks to suspend or resume it is the old design coming back
    if (Object.keys(a).some((k) => !['schedule', 'start', 'hold', 'release'].includes(k))) out.clockRequests++;
  };
  /** the sample being heard at `ctx` (0 if none has started) */
  let soundIdx = 0, soundBest = 0; // ctx only moves forward: walk the scheduled chunks once
  const sounding = () => {
    while (soundIdx < out.scheduled.length && out.scheduled[soundIdx].when <= ctx) {
      const c = out.scheduled[soundIdx];
      if (c.when + c.length / RATE > ctx) break; // the current chunk: partly heard
      soundBest = Math.max(soundBest, c.startSample + c.length); soundIdx++;
    }
    const c = out.scheduled[soundIdx];
    return c && c.when <= ctx ? Math.max(soundBest, c.startSample + (ctx - c.when) * RATE) : soundBest;
  };
  const STEP = 4;
  for (let wall = 0; wall < maxWallMs; wall += STEP) {
    const clockStopped = clockStopAtMs >= 0 && wall >= clockStopAtMs && wall < clockStopAtMs + clockStopMs;
    if (!clockStopped) ctx += STEP / 1000;
    const stalled = stallAtMs >= 0 && wall >= stallAtMs && wall < stallAtMs + stallMs;
    while (!stalled && produced < total && wall >= nextChunkWall) {
      const len = Math.min(CHUNK, total - produced);
      s.receive({ startSample: produced, length: len }, produced, len, wall);
      produced += len;
      while (o.marksEverySec && nextMarkAt < expSec && Math.round(nextMarkAt * (totalSec / expSec) * RATE) < produced) {
        s.reached(Math.round(nextMarkAt * (totalSec / expSec) * RATE), nextMarkAt);
        nextMarkAt += o.marksEverySec;
      }
      if (produced >= total) s.finish();
      apply(s.update(ctx, wall)); // a worker message runs the state machine too
      nextChunkWall += (Math.min(CHUNK, total - produced) / RATE / speed) * 1000;
    }
    let ticked = false;
    if (wall >= nextFrame) { nextFrame += frameMs; ticked = true; }
    if (wall >= nextTimer) { nextTimer += timerMs!; ticked = true; }
    if (!ticked) continue;
    apply(s.update(ctx, wall));
    while (pendingFrom < out.scheduled.length && out.scheduled[pendingFrom].when + out.scheduled[pendingFrom].length / RATE <= ctx) pendingFrom++;
    out.maxPending = Math.max(out.maxPending, out.scheduled.length - pendingFrom);
    const last = out.scheduled[out.scheduled.length - 1];
    if (last) out.maxAhead = Math.max(out.maxAhead, last.when + last.length / RATE - ctx);
    const el = s.elapsedSamples(ctx);
    if (el === -Infinity) continue;
    const head = ratchet.advance(el);
    out.heads.push(head);
    if (clockStopped) out.headAtStop ??= head; else if (out.headAtStop !== null) out.headAtRestart ??= head;
    out.headOverSound = Math.max(out.headOverSound, head - sounding());
    if (s.done && head >= total) { out.finished = true; out.endWall = wall; break; }
  }
  out.underruns = s.underruns;
  return out;
}

const nonDecreasing = (xs: number[]) => xs.every((x, i) => i === 0 || x >= xs[i - 1]);
/** chunks in sample order, each starting at or after the previous one's end (no overlap), contiguous samples */
const inOrder = (c: Sim['scheduled']) => c.every((x, i) => i === 0 || (x.startSample === c[i - 1].startSample + c[i - 1].length && x.when >= c[i - 1].when + c[i - 1].length / RATE - 1e-9));
/** gaps in the timeline (s), each a hold on an underrun */
const gaps = (c: Sim['scheduled']) => c.slice(1).map((x, i) => x.when - (c[i].when + c[i].length / RATE)).filter((g) => g > 1e-9);

describe('play-halts 1: a long call never floods the audio graph', () => {
  it('a 40-minute call generated at 3× realtime keeps at most horizon seconds scheduled ahead', () => {
    const r = simulate({ speed: 3, totalSec: 2400, frameMs: 16 });
    expect(r.finished).toBe(true);
    expect(r.maxAhead).toBeLessThanOrEqual(21); // horizon 20 s + one chunk
    expect(r.maxPending).toBeLessThan(100); // vs ~9,600 sources at once before
    expect(r.underruns).toBe(0);
    expect(inOrder(r.scheduled)).toBe(true);
    expect(gaps(r.scheduled)).toEqual([]);
  });

  it('a hidden tab (no frames, timers at 1/s) keeps the horizon fed: no underrun', () => {
    const r = simulate({ speed: 3, totalSec: 600, frameMs: Infinity, timerMs: 1000 });
    expect(r.finished).toBe(true);
    expect(r.underruns).toBe(0);
    expect(r.maxAhead).toBeLessThanOrEqual(21);
  });

  it('intensive throttling (no frames, timers once a minute): holds, then finishes, never halts', () => {
    const r = simulate({ speed: 3, totalSec: 300, frameMs: Infinity, timerMs: 60_000 });
    expect(r.finished).toBe(true);
    expect(nonDecreasing(r.heads)).toBe(true);
    expect(r.headOverSound).toBeLessThanOrEqual(1);
  });
});

describe('play-halts 2: an underrun never depends on AudioContext.resume()', () => {
  it('0.7× for 5 minutes with holds: no action ever asks the caller to suspend or resume the AudioContext', () => {
    const r = simulate({ speed: 0.7, totalSec: 300, maxWallMs: 1_200_000 });
    expect(r.finished).toBe(true);
    expect(r.underruns).toBeGreaterThan(0); // holds happened, and none of them touched the clock
    expect(r.clockRequests).toBe(0);
  });

  it('the browser stops the clock and refuses resume() for 40 s (until a tap): the scheduler waits on the clock (no hold, no flood, no gap, the playhead stands still) and finishes after it', () => {
    // the player reports this case as `blocked` and offers "Tap to continue" (tests/unit/player-halts.test.ts)
    const r = simulate({ speed: 3, totalSec: 300, clockStopAtMs: 30_000, clockStopMs: 40_000 });
    expect(r.finished).toBe(true);
    expect(r.underruns).toBe(0);
    expect(gaps(r.scheduled)).toEqual([]);
    expect(r.maxAhead).toBeLessThanOrEqual(21); // the producer ran on for 40 s (120 s of audio): still only the horizon
    expect(r.headAtStop).not.toBeNull();
    expect(r.headAtRestart! - r.headAtStop!).toBeLessThan(0.01 * RATE); // nothing played while the clock stood
    expect(r.clockRequests).toBe(0);
  });

  it('0.7× for 5 minutes: holds on underruns (gaps only there), never overlaps, the playhead never moves back nor past the sound', () => {
    const r = simulate({ speed: 0.7, totalSec: 300 });
    expect(r.finished).toBe(true);
    expect(r.underruns).toBeGreaterThan(0);
    expect(inOrder(r.scheduled)).toBe(true);
    expect(r.scheduled.every((x) => x.when >= x.now)).toBe(true);
    expect(gaps(r.scheduled).length).toBe(r.underruns);
    expect(nonDecreasing(r.heads)).toBe(true);
    expect(r.headOverSound).toBeLessThanOrEqual(1);
  });

  it('the producer stalls for 40 s mid-call (frames go on): a hold, then it finishes; the playhead waits at the sound', () => {
    const r = simulate({ speed: 1.5, totalSec: 120, stallAtMs: 20_000, stallMs: 40_000 });
    expect(r.finished).toBe(true);
    expect(r.underruns).toBe(1);
    expect(nonDecreasing(r.heads)).toBe(true);
    expect(r.headOverSound).toBeLessThanOrEqual(1);
  });

  it('a chunk arriving while held is queued; end of stream with less than the lead buffered releases the hold at once', () => {
    const s = new BufferedScheduler<number>(10, { startLead: 1, resumeLead: 3 }, RATE);
    s.receive(0, 0, RATE, 0); // 1 s
    let a = s.update(0, 0);
    expect(a.start).toBe(true);
    expect(a.schedule.map((x) => x.item)).toEqual([0]);
    a = s.update(1.2, 1200); // the second ran dry: a hold
    expect(s.phase).toBe('paused');
    expect(s.underruns).toBe(1);
    s.receive(1, RATE, RATE / 2, 1300); // 0.5 s < resumeLead: still held
    a = s.update(1.3, 1300);
    expect(a.schedule).toEqual([]);
    expect(s.phase).toBe('paused');
    expect(s.elapsedSamples(1.3)).toBe(RATE); // the playhead waits at the end of the sound
    s.finish();
    a = s.update(1.4, 1400);
    expect(s.phase).toBe('running');
    expect(a.schedule.map((x) => x.item)).toEqual([1]);
    expect(a.schedule[0].when).toBeGreaterThanOrEqual(1.4);
    expect(s.elapsedSamples(1.4)).toBe(RATE); // and does not step back when the timeline is re-anchored
  });

  it('the lead never exceeds maxLead', () => {
    const long = new BufferedScheduler<number>(3000, { maxLead: 30 }, RATE);
    long.receive(0, 0, RATE, 0);
    long.receive(1, RATE, RATE, 5000); // 0.2× realtime
    expect(long.leadFor(2, 0, 5000)).toBe(30);
  });

  it('no sputter: after every hold at least the rebuffer lead plays before the next one, also at the end of a call', () => {
    // the e2e at 8× throttle showed holds 0.1–0.8 s apart near the end: the lead had been capped by the expected
    // remaining length, which the real audio overran
    for (const [speed, totalSec, expectedSec] of [[0.9, 120, 110], [0.6, 90, 80], [0.9, 120, 120]] as const) {
      const r = simulate({ speed, totalSec, expectedSec });
      expect(r.finished).toBe(true);
      const c = r.scheduled;
      const holdsAt: number[] = []; // sample where each gap begins
      for (let i = 1; i < c.length; i++) if (c[i].when - (c[i - 1].when + c[i - 1].length / RATE) > 1e-9) holdsAt.push(c[i].startSample);
      const runs = holdsAt.slice(1).map((x, i) => (x - holdsAt[i]) / RATE);
      expect(runs.every((sec) => sec >= 2.9), `speed ${speed}: audio between holds ${runs.map((x) => x.toFixed(1))}`).toBe(true);
    }
  });

  it('tt-3nd (3): past the expected length of a slow call the rebuffer lead follows the generator (marks), not resumeLead', () => {
    // the notes' ms underestimate the audio: once the playhead passed the expected length the remaining was taken as 0
    // and every hold waited only resumeLead (3 s), then ran dry again 3 s later, to the end of the call
    for (const [speed, totalSec, expectedSec] of [[0.8, 120, 90], [0.6, 100, 80], [0.9, 150, 120]] as const) {
      const r = simulate({ speed, totalSec, expectedSec, marksEverySec: 1 });
      expect(r.finished).toBe(true);
      const c = r.scheduled;
      const late: number[] = []; // holds that begin past the expected length
      for (let i = 1; i < c.length; i++) {
        if (c[i].when - (c[i - 1].when + c[i - 1].length / RATE) > 1e-9 && c[i].startSample > expectedSec * RATE) late.push(c[i].startSample / RATE);
      }
      expect(late.length, `speed ${speed}, ${expectedSec} s expected of ${totalSec} s: holds at ${late.map((x) => x.toFixed(1))}`).toBeLessThanOrEqual(1);
    }
  });

  it('tt-3nd (3): marks that agree with the notes (or none at all) leave the lead as it was', () => {
    const s = new BufferedScheduler<number>(100, {}, RATE);
    s.receive(0, 0, RATE, 0);
    s.receive(1, RATE, 4 * RATE, 5000); // 0.8 s of audio per wall s
    const before = s.leadFor(3, 0, 5000);
    s.reached(5 * RATE, 5); // on time
    expect(s.leadFor(3, 0, 5000)).toBeCloseTo(before, 9);
    s.reached(10 * RATE, 5); // the audio runs at twice the notes' length: more remains than the notes say
    expect(s.leadFor(3, 0, 5000)).toBeGreaterThan(before);
  });
});
