// Pure timing math for the playground: chunk scheduling against an AudioContext clock, and which
// index mark is "current".
import { SAMPLE_RATE } from '../dectalk/protocol';

/**
 * Schedules contiguous PCM chunks back to back on one timeline: chunk at `startSample` plays at
 * `t0 + startSample / rate`. `t0` is fixed by the first chunk (now + lead). If a chunk arrives too
 * late to play on time, the whole timeline (t0) slides later by the deficit, which is an audible
 * gap; marks keep following t0, so they stay in sync with the sound.
 */
export class ChunkScheduler {
  t0: number | null = null;
  underruns = 0;
  constructor(readonly lead = 0.08, readonly margin = 0.02, readonly rate = SAMPLE_RATE) {}

  /** Returns the AudioContext time at which to start the chunk. */
  schedule(startSample: number, now: number): number {
    if (this.t0 === null) this.t0 = now + this.lead - startSample / this.rate;
    let when = this.t0 + startSample / this.rate;
    if (when < now + this.margin) {
      this.t0 += now + this.margin - when;
      when = now + this.margin;
      this.underruns++;
    }
    return when;
  }

  /** Samples played so far (may be negative before t0, or past the end). */
  elapsedSamples(now: number): number {
    return this.t0 === null ? -Infinity : (now - this.t0) * this.rate;
  }
}

/** Index of the last mark whose sample is ≤ elapsed (marks sorted by sample), or -1. */
export function activeMarkIndex(marks: readonly { sample: number }[], elapsedSamples: number): number {
  let lo = 0;
  let hi = marks.length - 1;
  let ans = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (marks[mid].sample <= elapsedSamples) { ans = mid; lo = mid + 1; } else hi = mid - 1;
  }
  return ans;
}

/** Inserts keeping the list sorted by sample (stable for equal samples). */
export function insertMark<T extends { sample: number }>(marks: T[], m: T): T[] {
  let i = marks.length;
  while (i > 0 && marks[i - 1].sample > m.sample) i--;
  return [...marks.slice(0, i), m, ...marks.slice(i)];
}

// ---- Reader playback (tt-6v1, play-halts): a lead buffer before the start, a bounded horizon, a hold on an underrun. ----

/** Tuning for BufferedScheduler; all in seconds of audio unless stated. */
export interface BufferPolicy {
  /** minimum audio buffered before the first chunk is started */ startLead: number;
  /** cap on any lead or rebuffer target (the listener waits at most this much audio's worth of generation) */ maxLead: number;
  /** minimum audio buffered before a hold on an underrun ends */ resumeLead: number;
  /** the first chunk (and the first after a hold) starts this far after `now` */ startDelay: number;
  /** a chunk due closer than this to `now` is not scheduled: the audio has run dry (an underrun) */ margin: number;
  /** multiplier on the computed no-underrun lead */ safety: number;
  /** wall ms of generation to observe before trusting the measured rate */ minMeasureMs: number;
  /** at most this much audio is scheduled ahead of the clock; the rest waits here (play-halts: a long call scheduled
   *  at once put thousands of sources in the audio graph and the render thread fell behind: sputter, then silence) */ horizon: number;
}
export const DEFAULT_POLICY: BufferPolicy = {
  startLead: 2, maxLead: 30, resumeLead: 3, startDelay: 0.1, margin: 0.02, safety: 1.25, minMeasureMs: 600, horizon: 20,
};

export type BufferPhase = 'waiting' | 'running' | 'paused';
/** `hold`: an underrun began (the audio ran dry); `release`: the hold ended (the timeline was re-anchored). */
export type BufferAction<T> = { schedule: { item: T; when: number }[]; start: boolean; hold: boolean; release: boolean };

/**
 * Schedules contiguous PCM chunks on an AudioContext timeline: the chunk at `startSample` plays at
 * `t0 + startSample / rate`. The AudioContext is never suspended (a refused or ignored resume() would strand playback:
 * Safari outside a gesture, an 'interrupted' context); only the scheduler waits:
 * - `waiting`: chunks are held until a lead is buffered: `startLead`, or more if the measured generation rate
 *   (audio seconds per wall second since the first chunk) says the whole utterance (`expectedSec`) would underrun,
 *   lead = remaining·(1 − rate)·safety, capped at `maxLead`. Then t0 is fixed.
 * - `running`: chunks are scheduled at their fixed times, but only `horizon` seconds ahead of the clock (call `update`
 *   from a frame loop and a timer as well as on every chunk). When the next chunk would be due in the past (the audio
 *   ran dry before it came) the scheduler holds (`paused`, `underruns`++): nothing more is scheduled.
 * - `paused`: once the rebuffer lead is buffered beyond the end of the audio already scheduled (or the utterance is
 *   done) t0 is re-anchored so that this audio continues `startDelay` from now, and scheduling resumes.
 * The playhead (`elapsedSamples`) never runs past the audio scheduled and never moves back: during a hold it waits at
 * the end of what was heard. The class is pure: `now` is the AudioContext time, `wallMs` any monotonic wall clock.
 */
export class BufferedScheduler<T> {
  t0: number | null = null;
  phase: BufferPhase = 'waiting';
  /** holds for lack of audio (each an audible gap) */ underruns = 0;
  done = false;
  /** the lead (s) last required before (re)starting */ target = 0;
  private held: { item: T; startSample: number; length: number }[] = [];
  private next = 0; // index of the first held chunk not yet scheduled
  /** samples received (the end of the contiguous PCM) */ receivedEnd = 0;
  /** samples scheduled (the end of the audio handed to the AudioContext) */ scheduledEnd = 0;
  private firstWall: number | null = null;
  private firstEnd = 0;
  private lastWall = 0;
  private hi = -Infinity;
  readonly policy: BufferPolicy;

  constructor(public expectedSec: number | null = null, policy: Partial<BufferPolicy> = {}, readonly rate = SAMPLE_RATE) {
    this.policy = { ...DEFAULT_POLICY, ...policy };
  }

  get buffering(): boolean { return this.phase !== 'running'; }

  /** A chunk arrived (in order, contiguous). Call `update` afterwards. */
  receive(item: T, startSample: number, length: number, wallMs: number) {
    if (this.firstWall === null) { this.firstWall = wallMs; this.firstEnd = startSample + length; this.scheduledEnd = startSample; }
    this.lastWall = wallMs;
    this.receivedEnd = Math.max(this.receivedEnd, startSample + length);
    this.held.push({ item, startSample, length });
  }

  /** The generator's progress (tt-3nd (3)): the furthest index mark so far, `sample` where it fell and `expectedAtSec`
   *  where the notes put it (seconds from this call's start, the `expectedSec` timeline). Null before any mark. */
  reach: { sample: number; expectedAtSec: number } | null = null;

  /** An index mark arrived: the generator reached the note the notes' durations put at `expectedAtSec`, at `sample`. */
  reached(sample: number, expectedAtSec: number) {
    if (this.reach === null || sample > this.reach.sample) this.reach = { sample, expectedAtSec };
  }

  /** Audio seconds still to play after `playedSec`: the notes' expected remaining, or more when the marks show the
   *  audio running longer than the notes (they underestimate it): the audio up to the last mark, plus the notes still
   *  ahead of it stretched by how far the audio has overrun the notes so far (1..2×, trusted from 5 expected s on). */
  remainingSec(playedSec: number): number {
    const notes = this.expectedSec === null ? 0 : Math.max(0, this.expectedSec - playedSec);
    const r = this.reach;
    if (r === null || this.expectedSec === null) return notes;
    const at = r.sample / this.rate;
    const stretch = r.expectedAtSec >= 5 ? Math.min(2, Math.max(1, at / r.expectedAtSec)) : 1;
    return Math.max(notes, Math.max(0, at - playedSec) + Math.max(0, this.expectedSec - r.expectedAtSec) * stretch);
  }

  /** The engine finished: no more chunks. Call `update` afterwards. */
  finish() { this.done = true; }

  /** Generation rate (audio s per wall s) since the first chunk, or null before `minMeasureMs`. */
  measuredRate(wallMs: number): number | null {
    if (this.firstWall === null) return null;
    const dt = (Math.max(wallMs, this.lastWall) - this.firstWall) / 1000;
    if (dt * 1000 < this.policy.minMeasureMs) return null;
    return (this.receivedEnd - this.firstEnd) / this.rate / dt;
  }

  /** The lead to buffer now: `base`, or what the remaining audio needs at the measured rate; ≤ maxLead. Never capped
   *  by the expected remaining length: the notes' durations underestimate the audio, and a lead cut to "what is left"
   *  played out before the end and held again, a fraction of a second at a time (a sputter). `done` ends any hold.
   *  The remaining length follows the generator's marks (`remainingSec`): past the expected length the notes say 0 is
   *  left, and every hold waited only `base` and ran dry again (tt-3nd (3)). */
  leadFor(base: number, playedSec: number, wallMs: number): number {
    const p = this.policy, r = this.measuredRate(wallMs);
    let lead = base;
    if (r !== null && r < 1 && this.expectedSec !== null) {
      lead = Math.max(lead, this.remainingSec(playedSec) * (1 - r) * p.safety);
    }
    return Math.min(lead, p.maxLead);
  }

  /** Samples the caller has received but not handed over yet (the player's seam joiner holds one chunk back until the
   *  next arrives): counted as buffered, so the progress and the start/release decisions see them. Set by the caller. */
  unreleased = 0;

  /** Audio seconds received but not yet scheduled (what the start or a hold waits on), the caller's unreleased included. */
  buffered(): number { return (this.receivedEnd + this.unreleased - this.scheduledEnd) / this.rate; }

  /** Audio seconds received ahead of the playhead. */
  ahead(now: number): number {
    const el = this.elapsedSamples(now);
    return (this.receivedEnd + this.unreleased - (el === -Infinity ? this.scheduledEnd : el)) / this.rate;
  }

  /** While buffering: how far towards the lead (0..1); 1 when running. */
  progress(): number {
    if (this.phase === 'running') return 1;
    return this.target > 0 ? Math.max(0, Math.min(1, this.buffered() / this.target)) : 0;
  }

  /** Advance the state machine; the caller schedules what it returns (it never needs to suspend its clock). */
  update(now: number, wallMs: number): BufferAction<T> {
    const a: BufferAction<T> = { schedule: [], start: false, hold: false, release: false };
    const p = this.policy;
    if (this.phase === 'running' && this.next < this.held.length && this.t0! + this.scheduledEnd / this.rate < now + p.margin) {
      this.phase = 'paused'; this.underruns++; a.hold = true; // the audio ran dry before the next chunk came
    } else if (this.phase === 'running' && !this.done && this.next >= this.held.length && this.t0! + this.scheduledEnd / this.rate < now) {
      this.phase = 'paused'; this.underruns++; a.hold = true; // ran dry with nothing to schedule: say so now (the indicator)
    }
    if (this.phase !== 'running') {
      const playedSec = this.t0 === null ? 0 : this.scheduledEnd / this.rate;
      this.target = this.leadFor(this.phase === 'waiting' ? p.startLead : p.resumeLead, playedSec, wallMs);
      if (this.next >= this.held.length) return a;
      if (!this.done && this.buffered() < this.target) return a;
      // (re)anchor: the first unscheduled sample plays startDelay from now
      this.t0 = now + p.startDelay - this.scheduledEnd / this.rate;
      if (this.phase === 'waiting') a.start = true; else a.release = true;
      this.phase = 'running';
    }
    while (this.next < this.held.length) {
      const h = this.held[this.next];
      const when = this.t0! + h.startSample / this.rate;
      if (when > now + p.horizon) break;
      a.schedule.push({ item: h.item, when });
      this.scheduledEnd = h.startSample + h.length;
      this.next++;
    }
    if (this.next > 256) { this.held = this.held.slice(this.next); this.next = 0; } // drop what was handed over
    return a;
  }

  /** Samples played so far: never past the audio scheduled, never backwards (-Infinity before the start). */
  elapsedSamples(now: number): number {
    if (this.t0 === null) return -Infinity;
    const raw = Math.min((now - this.t0) * this.rate, this.scheduledEnd);
    if (raw > this.hi) this.hi = raw;
    return this.hi;
  }
}

/**
 * The highlight's safety net: within one play, the playhead and the mark it shows only move forward. `advance`
 * takes the raw playhead and returns the one to draw (never less than before); `accept` says whether a mark may
 * replace the shown one (a lower mark number than one already shown is refused).
 */
export class PlayheadRatchet {
  private hi = -Infinity;
  private markHi = -Infinity;
  advance(elapsed: number): number { if (elapsed > this.hi) this.hi = elapsed; return this.hi; }
  accept(mark: number | null): boolean {
    if (mark === null) return true;
    if (mark < this.markHi) return false;
    this.markHi = mark;
    return true;
  }
}
