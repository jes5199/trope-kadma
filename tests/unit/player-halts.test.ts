// play-halts at the player level: ChantPlayer driven by a fake DECtalk worker and a fake AudioContext (Node has
// neither), on a fake clock. jes (desktop Chrome, M1): "deep into a long reading it sputters out and freezes, nothing
// in the console; it doesn't come back on its own, but Stop and Play works". Checked here: a long call never puts
// more than the horizon's sources in the graph (the measured cause: scripts/pending-sources-exp.ts); the player never
// suspends its AudioContext; a context the browser stops (suspended/'interrupted') is resumed or, if resume() is
// refused, reported for a "Tap to continue" gesture; a silent worker is reported, not waited on forever; a hidden tab
// (no animation frames) still plays to the end; seams carry the next chunk's first sample.
import { ChantPlayer, type PlayState } from '../../src/ui/player';
import type { Chant } from '../../src/ui/chant';

const RATE = 11025;
let wall = 0; // ms
let rafs: FrameRequestCallback[] = [];
let framesOn = true;

class FakeParam { value = 0; setValueAtTime() { return this; } linearRampToValueAtTime() { return this; } setTargetAtTime() { return this; } cancelScheduledValues() { return this; } }
class FakeNode { connect(n: unknown) { return n; } disconnect() {} }
class FakeGain extends FakeNode { gain = new FakeParam(); }
class FakeBuffer { data: Float32Array; constructor(readonly numberOfChannels: number, readonly length: number, readonly sampleRate: number) { this.data = new Float32Array(length); }
  copyToChannel(src: Float32Array, _ch: number, off = 0) { this.data.set(src, off); } }
class FakeSource extends FakeNode {
  buffer: FakeBuffer | null = null; onended: (() => void) | null = null;
  when = -1; offset = 0; duration: number | undefined; end = Infinity; stopped = false;
  constructor(private ac: FakeCtx) { super(); }
  start(when = 0, offset = 0, duration?: number) {
    this.when = when; this.offset = offset; this.duration = duration;
    this.end = when + (duration ?? this.buffer!.length / this.buffer!.sampleRate);
    this.ac.live.add(this);
  }
  stop(t?: number) { if (this.when < 0) throw new Error('not started'); if (t === undefined) { this.stopped = true; this.ac.live.delete(this); } else this.end = Math.min(this.end, t); }
}
/** An oscillator: no buffer, sounds from `when` until stop(t). Each note-on is recorded with the clock at the call. */
class FakeOsc extends FakeSource {
  type = 'sine'; frequency = new FakeParam(); setPeriodicWave() {}
  constructor(private octx: FakeCtx) { super(octx); }
  start(when = 0) { this.when = when; this.end = Infinity; this.octx.live.add(this); this.octx.oscStarts.push({ when, now: this.octx.time, osc: this }); }
  /** Web Audio: a later stop(t) replaces an earlier one (the last call applies) */
  stop(t?: number) { if (this.when < 0) throw new Error('not started'); this.end = t ?? this.octx.time; if (t === undefined) this.octx.live.delete(this); }
}
class FakeCtx {
  static all: FakeCtx[] = [];
  /** how resume() behaves: 'ok', 'reject' (Safari outside a gesture) */ static resumeMode: 'ok' | 'reject' = 'ok';
  state: string = 'running'; sampleRate = 48000; destination = new FakeNode(); onstatechange: (() => void) | null = null;
  time = 0; live = new Set<FakeSource>(); oscStarts: { when: number; now: number; osc: FakeOsc }[] = []; maxLive = 0; suspendCalls = 0; resumeCalls = 0; gesture = false;
  constructor() { FakeCtx.all.push(this); }
  get currentTime() { return this.time; }
  createGain() { return new FakeGain(); }
  createBuffer(ch: number, len: number, rate: number) { return new FakeBuffer(ch, len, rate); }
  createBufferSource() { return new FakeSource(this); }
  createOscillator() { return new FakeOsc(this); }
  createPeriodicWave() { return {}; }
  suspend() { this.suspendCalls++; this.set('suspended'); return Promise.resolve(); }
  resume() {
    this.resumeCalls++;
    if (FakeCtx.resumeMode === 'reject' && !this.gesture) return Promise.reject(new Error('NotAllowedError: resume() needs a user gesture'));
    this.set('running'); return Promise.resolve();
  }
  set(s: string) { if (this.state !== s) { this.state = s; this.onstatechange?.(); } }
  advance(dt: number) {
    if (this.state === 'running') this.time += dt;
    for (const s of [...this.live]) if (s.end <= this.time) { this.live.delete(s); s.onended?.(); }
  }
}

class FakeWorker {
  static last: FakeWorker;
  onmessage: ((e: { data: unknown }) => void) | null = null; onerror: ((e: { message: string }) => void) | null = null;
  speaks: { id: number; text: string }[] = []; stops: number[] = [];
  constructor() { FakeWorker.last = this; }
  postMessage(m: { type: string; id: number; text?: string }) { if (m.type === 'speak') this.speaks.push({ id: m.id, text: m.text! }); else this.stops.push(m.id); }
  emit(d: unknown) { this.onmessage?.({ data: d }); }
}

const g = globalThis as unknown as Record<string, unknown>;
beforeEach(() => {
  wall = 0; rafs = []; framesOn = true; FakeCtx.all = []; FakeCtx.resumeMode = 'ok';
  g.window = globalThis;
  g.AudioContext = FakeCtx;
  g.Worker = FakeWorker;
  g.requestAnimationFrame = (cb: FrameRequestCallback) => { rafs.push(cb); return rafs.length; };
  g.cancelAnimationFrame = () => {};
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
  vi.spyOn(performance, 'now').mockImplementation(() => wall);
});
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

/** One note the length of the call, or (noteSec) a note every noteSec seconds. */
function chant(sec: number, noteSec?: number): Chant {
  const notes = noteSec ? Array.from({ length: Math.ceil(sec / noteSec) }, () => ({ kind: 'note', hz: 200, ms: noteSec * 1000 })) : [{ kind: 'note', hz: 200, ms: sec * 1000 }];
  return { text: 'x', marks: new Map(), notes } as unknown as Chant;
}

type Run = { player: ChantPlayer; states: PlayState[]; errors: string[]; blocked: boolean[]; buffering: [boolean, number][]; ctx: () => FakeCtx; w: () => FakeWorker };
function setup(): Run {
  const r = { states: [] as PlayState[], errors: [] as string[], blocked: [] as boolean[], buffering: [] as [boolean, number][] };
  const player = new ChantPlayer({
    state: (s) => r.states.push(s), sung: () => {}, error: (m) => r.errors.push(m),
    buffering: (on: boolean, pct?: number) => r.buffering.push([on, pct ?? -1]),
    blocked: (on: boolean) => r.blocked.push(on),
  } as ConstructorParameters<typeof ChantPlayer>[0]);
  return { player, ...r, ctx: () => FakeCtx.all[FakeCtx.all.length - 1], w: () => FakeWorker.last };
}

/** Runs the world for `ms` in 4 ms steps: the audio clock, frames (if on) every 16 ms, timers, and the producer. */
type Prod = { speed: number; total: number; pos: number; id: number; next: number; stallFrom?: number; stallTo?: number; doneTotal?: number; sentDone?: boolean;
  /** an index mark every this many samples (mark i at sample i·markEvery), posted after the chunk holding it */ markEvery?: number; marks?: number };
function run(t: Run, ms: number, prod: Prod) {
  const end = wall + ms;
  while (wall < end) {
    wall += 4;
    t.ctx().advance(0.004);
    const stalled = prod.stallFrom !== undefined && wall >= prod.stallFrom && wall < (prod.stallTo ?? Infinity);
    while (!stalled && prod.pos < prod.total && wall >= prod.next) {
      const len = Math.min(2756, prod.total - prod.pos);
      const pcm = new Int16Array(len).map((_, i) => ((prod.pos + i) % 100) * 100);
      t.w().emit({ type: 'chunk', id: prod.id, pcm, startSample: prod.pos });
      prod.pos += len;
      prod.next += (len / RATE / prod.speed) * 1000;
      if (prod.markEvery) for (prod.marks ??= 0; prod.marks * prod.markEvery < prod.pos; prod.marks++) t.w().emit({ type: 'mark', id: prod.id, mark: prod.marks, sample: prod.marks * prod.markEvery });
      if (prod.markEvery) for (prod.marks ??= 0; prod.marks * prod.markEvery < prod.pos; prod.marks++) t.w().emit({ type: 'mark', id: prod.id, mark: prod.marks, sample: prod.marks * prod.markEvery });
    }
    if (!stalled && prod.pos >= prod.total && !prod.sentDone) { prod.sentDone = true; t.w().emit({ type: 'done', id: prod.id, totalSamples: prod.doneTotal ?? prod.total, synthMs: 0 }); }
    vi.advanceTimersByTime(4);
    if (framesOn && wall % 16 === 0) { const cbs = rafs; rafs = []; for (const cb of cbs) cb(wall); }
    if (t.states[t.states.length - 1] === 'idle' && prod.sentDone) return;
  }
}

function start(t: Run, sec: number, speed: number, extra: Partial<Prod> = {}) {
  t.player.play(chant(sec, extra.markEvery ? extra.markEvery / RATE : undefined));
  t.w().emit({ type: 'ready', engine: 'emulator' });
  const id = t.w().speaks[t.w().speaks.length - 1].id;
  return { speed, total: Math.round(sec * RATE), pos: 0, id, next: wall + 300, ...extra };
}

describe('ChantPlayer: a long call', () => {
  it('a 20-minute call generated at 3× keeps the audio graph small (≤ horizon of sources), and ends', () => {
    const t = setup();
    const p = start(t, 1200, 3);
    let maxLive = 0;
    const end = wall + 1_300_000;
    while (wall < end && t.states[t.states.length - 1] !== 'idle') { run(t, 1000, p); maxLive = Math.max(maxLive, t.ctx().live.size); }
    expect(t.states[t.states.length - 1]).toBe('idle');
    expect(maxLive).toBeLessThan(200); // ~80 chunks in 20 s; before: every chunk generated (thousands)
    expect(t.errors).toEqual([]);
  });

  it('never suspends its AudioContext, even on underruns (0.7× for 3 minutes)', () => {
    const t = setup();
    const p = start(t, 180, 0.7);
    run(t, 600_000, p);
    expect(t.ctx().suspendCalls).toBe(0);
    expect(t.states[t.states.length - 1]).toBe('idle');
  });

  it('a hidden tab (no animation frames) still plays to the end and goes idle', () => {
    const t = setup();
    const p = start(t, 120, 2);
    run(t, 5000, p);
    framesOn = false;
    run(t, 200_000, p);
    expect(t.states[t.states.length - 1]).toBe('idle');
  });

  it('the worker reports fewer samples than "done" says: playback still ends', () => {
    const t = setup();
    const p = start(t, 30, 2, { doneTotal: Math.round(31 * RATE) });
    run(t, 120_000, p);
    expect(t.states[t.states.length - 1]).toBe('idle');
  });
});

describe('ChantPlayer: a context the browser stops', () => {
  it('suspended mid-play (another tab, an interruption): resumed by the player itself', () => {
    const t = setup();
    const p = start(t, 60, 2);
    run(t, 20_000, p);
    t.ctx().set('suspended');
    run(t, 100_000, p);
    expect(t.states[t.states.length - 1]).toBe('idle');
  });

  it('interrupted and resume() refused: "Tap to continue" is offered, a gesture resumes, playback ends', () => {
    const t = setup();
    FakeCtx.resumeMode = 'reject';
    const p = start(t, 60, 2);
    run(t, 20_000, p);
    t.ctx().set('interrupted');
    run(t, 10_000, p);
    expect(t.blocked[t.blocked.length - 1]).toBe(true);
    expect(t.states[t.states.length - 1]).toBe('playing'); // held, not dead
    t.ctx().gesture = true;
    t.player.resumeFromGesture();
    run(t, 100_000, p);
    expect(t.blocked[t.blocked.length - 1]).toBe(false);
    expect(t.states[t.states.length - 1]).toBe('idle');
  });

  it('the worker goes silent mid-call: an error is shown and the player stops (no endless wait)', () => {
    const t = setup();
    const p = start(t, 60, 1.2, { stallFrom: 15_000 });
    run(t, 90_000, p);
    expect(t.errors.join(' ')).toMatch(/stopped responding/);
    expect(t.states[t.states.length - 1]).toBe('idle');
  });

  it('while it waits for audio, buffering reports progress towards the lead (0..100)', () => {
    const t = setup();
    const p = start(t, 60, 0.5);
    run(t, 3000, p);
    const pcts = t.buffering.filter(([on]) => on).map(([, pct]) => pct);
    expect(pcts.length).toBeGreaterThan(1);
    expect(pcts.every((x) => x >= 0 && x <= 100)).toBe(true);
    expect(new Set(pcts).size).toBeGreaterThan(1);
  });
});

describe('ChantPlayer: chunk seams', () => {
  it('chunks play back to back (each starts where the previous ends), each buffer ends with the next chunk\'s first sample; the last has no guard', () => {
    const t = setup();
    const p = start(t, 3, 4);
    run(t, 10_000, p);
    const all = sources;
    const total = Math.round(3 * RATE), CH = 2756; // the producer's chunks, independent of what the player reports
    expect(all.length).toBe(Math.ceil(total / CH));
    let startSample = 0;
    for (let i = 0; i < all.length - 1; i++) {
      const s = all[i], n = all[i + 1];
      expect(s.buffer!.length).toBe(CH + 1); // its own samples and one guard
      expect(s.src.duration).toBeCloseTo(CH / RATE, 9); // plays only its own samples
      expect(n.src.when).toBeCloseTo(s.src.when + CH / RATE, 9); // contiguity: no gap, no overlap
      expect(s.buffer!.data[CH]).toBe(n.buffer!.data[0]); // the guard is the next chunk's first sample
      expect(s.buffer!.data[CH]).toBe((((startSample + CH) % 100) * 100) / 32768); // ... which is sample startSample + CH
      startSample += CH;
    }
    const last = all[all.length - 1];
    expect(last.buffer!.length).toBe(total - startSample);
  });
});

describe('ChantPlayer: a page freeze (iPhone app switch, laptop sleep)', () => {
  it('40 s with no timers, frames or messages, then the page thaws: no "stopped responding", the call plays on to the end', () => {
    const t = setup();
    const p = start(t, 60, 2);
    run(t, 15_000, p);
    expect(t.states[t.states.length - 1]).toBe('playing');
    wall += 40_000; // frozen: the clock jumps, nothing ran (the audio clock stopped too)
    p.next = wall + 300; // the thawed worker posts its next chunk a moment later; the overdue timer runs first
    run(t, 120_000, p);
    expect(t.errors).toEqual([]);
    expect(t.player.stats.done).toBe(true);
    expect(t.states[t.states.length - 1]).toBe('idle');
    expect(t.player.stats.log.some((x) => x.ev === 'end')).toBe(true);
  });

  it('the watchdog still fires for a worker that goes silent after a thaw', () => {
    const t = setup();
    const p = start(t, 60, 2, { stallFrom: 15_000 });
    run(t, 14_000, p);
    wall += 40_000; p.stallFrom = 0;
    run(t, 60_000, p);
    expect(t.errors.join(' ')).toMatch(/stopped responding/);
  });
});

describe('ChantPlayer: the Instr. track', () => {
  it('raised from 0 mid-call: the first note sounds within 0.5 s (not after the 20 s already scheduled)', () => {
    const t = setup();
    t.player.setLevels(10, 0);
    const p = start(t, 60, 3, { markEvery: RATE / 4 });
    run(t, 10_000, p);
    expect(t.ctx().oscStarts).toEqual([]); // accompaniment off: no oscillator made at all
    const at = t.ctx().time;
    t.player.setLevels(10, 5);
    run(t, 1000, p);
    const first = t.ctx().oscStarts.find((o) => o.when >= at);
    expect(first, 'a note started after the raise').toBeDefined();
    expect(first!.when - at).toBeLessThanOrEqual(0.5);
    run(t, 120_000, p);
    expect(t.errors).toEqual([]);
  });

  it('note-ons equal the voice time of their mark\'s sample, also after an underrun re-anchored the timeline', () => {
    const t = setup();
    t.player.setLevels(10, 5);
    const every = Math.round(RATE / 2);
    const p = start(t, 60, 2, { markEvery: every, stallFrom: 10_000, stallTo: 35_000 });
    run(t, 150_000, p);
    expect(t.errors).toEqual([]);
    expect(t.player.stats.underruns).toBeGreaterThan(0);
    // the voice timeline from the fake's own record: sources in start order, contiguous samples
    const segs: { s0: number; len: number; when: number }[] = [];
    let s0 = 0;
    for (const v of sources) { segs.push({ s0, len: v.length, when: v.src.when }); s0 += v.length; }
    const voiceAt = (sample: number) => { const g = segs.find((x) => sample >= x.s0 && sample < x.s0 + x.len)!; return g.when + (sample - g.s0) / RATE; };
    const ons = t.player.stats.noteOns;
    expect(ons.length).toBe(Math.ceil((60 * RATE) / every));
    expect(t.ctx().oscStarts.length).toBe(ons.length); // one oscillator per note-on, none re-issued
    const gapAt = segs.findIndex((x, i) => i > 0 && x.when - (segs[i - 1].when + segs[i - 1].len / RATE) > 0.05);
    expect(gapAt).toBeGreaterThan(0); // the hold left a gap in the voice
    expect(ons.filter((o) => o.mark * every >= segs[gapAt].s0).length).toBeGreaterThan(10); // notes after the restart
    for (const o of ons) expect(o.when, `mark ${o.mark}`).toBeCloseTo(voiceAt(o.mark * every), 6);
  });
});

describe('ChantPlayer: the Instr. track across a hold (tt-3nd)', () => {
  // a long gap (the note's own tentative end falls in it), and a short one with long notes (the next mark, after the
  // release, would move the end past the gap)
  it.each([
    { every: RATE * 2, speed: 2, stallFrom: 10_000, stallTo: 35_000 },
    { every: RATE * 12, speed: 1.2, stallFrom: 8_000, stallTo: 15_000 },
  ])('a note sounding when the audio runs dry ends with the voice, not after the gap (%o)', ({ every, speed, stallFrom, stallTo }) => {
    const t = setup();
    t.player.setLevels(10, 5);
    const p = start(t, 60, speed, { markEvery: every, stallFrom, stallTo });
    run(t, 150_000, p);
    expect(t.errors).toEqual([]);
    expect(t.player.stats.underruns).toBeGreaterThan(0);
    const segs: { s0: number; len: number; when: number }[] = [];
    let s0 = 0;
    for (const v of sources) { segs.push({ s0, len: v.length, when: v.src.when }); s0 += v.length; }
    const gapAt = segs.findIndex((x, i) => i > 0 && x.when - (segs[i - 1].when + segs[i - 1].len / RATE) > 0.05);
    expect(gapAt).toBeGreaterThan(0);
    const voiceEnd = segs[gapAt - 1].when + segs[gapAt - 1].len / RATE; // the voice stops here, resumes at segs[gapAt].when
    const across = t.ctx().oscStarts.filter((o) => o.when < voiceEnd && o.osc.end > voiceEnd - 2);
    expect(across.length, 'a note was sounding when the voice ran dry').toBeGreaterThan(0);
    for (const o of across) expect(o.osc.end, `note from ${o.when.toFixed(2)}`).toBeLessThanOrEqual(voiceEnd + 0.01);
    // and the notes after the restart still sound (the cut note is not re-ended, the next one starts on time)
    expect(t.ctx().oscStarts.filter((o) => o.when >= segs[gapAt].when).length).toBeGreaterThan(1);
  });
});

describe('ChantPlayer: the buffering indicator', () => {
  it('counts the chunk the seam joiner holds back: after the first chunk the progress is above 0', () => {
    const t = setup();
    const p = start(t, 60, 0.5);
    run(t, 300 + 200, p); // exactly one chunk received (the next is due 0.5 s later)
    expect(t.player.stats.chunks).toBe(1);
    expect(t.buffering[t.buffering.length - 1][0]).toBe(true);
    expect(t.buffering[t.buffering.length - 1][1]).toBeGreaterThan(0);
  });
});

// every voice source started (FakeSource with a buffer), in start order
const sources: { buffer: FakeBuffer | null; length: number; src: FakeSource }[] = [];
const origStart = FakeSource.prototype.start;
FakeSource.prototype.start = function (this: FakeSource, when?: number, offset?: number, duration?: number) {
  if (this.buffer) sources.push({ buffer: this.buffer, length: duration !== undefined ? Math.round(duration * RATE) : this.buffer.length, src: this });
  return origStart.call(this, when, offset, duration);
};
beforeEach(() => { sources.length = 0; });

// tt-1j8 repeat play: App starts the next pass from `ended`, so it must fire on a call that played out, once, and never
// on Stop (F2) or on a new play() replacing the call.
describe('ChantPlayer: ended (repeat play)', () => {
  const withEnded = () => {
    const t = setup();
    let ended = 0;
    (t.player as unknown as { cb: { ended?: () => void } }).cb.ended = () => { ended++; };
    return { t, n: () => ended };
  };
  it('a call that plays out: ended once, after the state went idle', () => {
    const { t, n } = withEnded();
    const p = start(t, 5, 3);
    run(t, 60_000, p);
    expect(t.states[t.states.length - 1]).toBe('idle');
    expect(n()).toBe(1);
  });
  it('Stop mid-call: no ended', () => {
    const { t, n } = withEnded();
    const p = start(t, 30, 3);
    run(t, 3000, p);
    t.player.stop();
    run(t, 2000, { ...p, pos: p.total, sentDone: true });
    expect(t.states[t.states.length - 1]).toBe('idle');
    expect(n()).toBe(0);
  });
  it('a new play() replacing a running call: no ended for the old one', () => {
    const { t, n } = withEnded();
    const p = start(t, 30, 3);
    run(t, 3000, p);
    const q = start(t, 5, 3);
    run(t, 60_000, q);
    expect(n()).toBe(1); // only the second call's end
  });
});

describe('ChantPlayer: tt-3nd (3) the rebuffer lead near the end of a slow call', () => {
  /** notes promise `expectedSec` (1 s notes) while the audio runs `audioSec`, one index mark per note (stretched) */
  function slowCall(expectedSec: number, audioSec: number, speed: number) {
    const t = setup();
    t.player.play(chant(expectedSec, 1));
    t.w().emit({ type: 'ready', engine: 'emulator' });
    const id = t.w().speaks[t.w().speaks.length - 1].id;
    const p: Prod = { speed, total: Math.round(audioSec * RATE), pos: 0, id, next: wall + 300, markEvery: Math.round((audioSec / expectedSec) * RATE) };
    run(t, 1_000_000, p);
    return t;
  }

  it('each mark tells the scheduler where the generator is, on the notes\' timeline from the call\'s first mark', () => {
    const t = setup();
    t.player.play(chant(10, 1));
    t.w().emit({ type: 'ready', engine: 'emulator' });
    const id = t.w().speaks[t.w().speaks.length - 1].id;
    t.w().emit({ type: 'chunk', id, pcm: new Int16Array(5 * RATE), startSample: 0 });
    t.w().emit({ type: 'mark', id, mark: 4, sample: 0 }); // played from note 4
    t.w().emit({ type: 'mark', id, mark: 6, sample: 3 * RATE });
    const sched = (t.player as unknown as { sched: { reach: unknown; expectedSec: number } }).sched;
    expect(sched.expectedSec).toBe(6);
    expect(sched.reach).toEqual({ sample: 3 * RATE, expectedAtSec: 2 });
  });

  it('audio 25% longer than its notes at 0.6x: no more holds than a call whose notes are right', () => {
    const right = slowCall(100, 100, 0.6);
    const under = slowCall(80, 100, 0.6);
    for (const t of [right, under]) { expect(t.errors).toEqual([]); expect(t.states[t.states.length - 1]).toBe('idle'); }
    expect(under.player.stats.underruns, `right ${right.player.stats.underruns}, under ${under.player.stats.underruns}`).toBeLessThanOrEqual(right.player.stats.underruns + 1);
  });
});
