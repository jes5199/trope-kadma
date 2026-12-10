// Reader playback: one lazily created DECtalk worker (the DLL loads once, on first Play), PCM scheduled on an
// AudioContext with BufferedScheduler, and the sung word picked each frame from audioCtx.currentTime against the
// index marks' sample offsets (chant.ts `sungMarkAt`), with the mark itself.
// Stop does NOT restart the worker (unlike the playground): it cancels the utterance in the worker (the engine
// resets itself before the next one), silences scheduled sources and drops in-flight messages by id.
// M4 T1: the Instr. track. Each index mark (as it arrives) starts note event i on the instrument at the mark's audio
// time on the chunk timeline (t0 + sample / rate), so voice and instrument cannot drift; the note ends at the next
// mark (the original's own clock gives the same proportions: src/ui/midi.ts). It sounds the sung pitch's MIDI note +
// 12 semitones, one octave above the voice (s1.log). A mark is held until the chunk holding its sample is scheduled (a hold on an underrun re-anchors the timeline
// for chunks not yet scheduled, so a note started earlier would run ahead of the voice). Voice PCM → voice GainNode,
// instrument → instr GainNode → destination; levels apply live.
// tt-6v1: the emulator can generate slower than realtime under load, and a whole reading is one call (byte-gated:
// never split). BufferedScheduler holds the audio until a lead is buffered (sized from the measured generation rate
// and the chant's expected length); `buffering` reports it with the progress towards the lead (the indicator by Play).
// play-halts (jes: "deep into a long reading it sputters out and freezes; Stop and Play brings it back"):
// - only BufferedScheduler's horizon (20 s) is ever scheduled: a whole parasha (~47 min) generated ahead of the
//   playhead had put thousands of sources in the audio graph, and the render thread fell behind until the clock all
//   but stopped (scripts/pending-sources-exp.ts). `step` feeds the horizon from the frame loop AND a timer (frames
//   stop in a hidden tab or an occluded window), and on every worker message;
// - the AudioContext is never suspended on an underrun (the scheduler holds instead), so nothing depends on a
//   resume() the browser may refuse. If the browser itself stops the context (another app took the audio, Safari's
//   'interrupted'), `step` tries resume(); if that is refused the player says so (`blocked`) and `resumeFromGesture`
//   (a "Tap to continue" button) resumes inside the user's gesture. The playhead simply waits meanwhile;
// - a worker that goes silent mid-call is reported (WATCHDOG_MS), never waited on forever. Silence is counted only
//   across steps that ran on time: a page frozen by the browser (an iPhone app switch, a laptop asleep) freezes the
//   worker too, and on the thaw the overdue timer runs before the worker can post (play-halts-2);
// - iOS limitation: once Safari stops JS timers in the background (screen locked, another app in front) nothing feeds
//   the horizon, so at most the ~20 s already scheduled plays on; the call continues when the page comes back;
// - the end is "every received chunk played" (not the worker's reported total, which could disagree).
// tt-39d: the Instr. track plays a General MIDI SoundFont (TimGM6mb) on a synth in an AudioWorklet once the set is
// fetched (soundfont.ts: lazily, only when the accompaniment is wanted) and the synth is built on this AudioContext;
// until then, or if either fails, the additive timbres (instrument.ts). InstrRouter picks per note; the note timing
// above is the same for both. The synth's output goes into the Instr. bus (its level applies).
import { SAMPLE_RATE, workerName, type EngineKind, type FromWorker, type ToWorker } from '../dectalk/protocol';
import { BufferedScheduler, PlayheadRatchet, insertMark } from '../playground/scheduler';
import { sungMarkAt, type Chant, type ChantWord } from './chant';
import { NoteTracker } from './instrSchedule';
import { SeamJoiner, seamSamples, type SeamChunk } from './pcmSeam';
import { Instrument } from './instrument';
import { InstrRouter, SfInstrument } from './sfInstrument';
import { soundFont, type SoundFontState } from './soundfont';
import type { MidiEvent } from './midi';
import { instrHz } from './midi';
import { levelGain } from './volume';
import { ClipPlayer } from './clip';

export type PlayState = 'idle' | 'loading' | 'playing';

/** Exposed as window.__chant for the Playwright check (scripts/reader-chant-e2e.ts). */
export interface ChantStats {
  engine: EngineKind | null; id: number; chunks: number; samples: number; marks: number; done: boolean;
  /** holds for lack of audio (each an audible gap) */ underruns: number; errors: string[];
  /** waiting for the lead buffer or held on an underrun; the progress towards the lead (0..100) */ buffering: boolean; bufferPct: number;
  /** the lead (s) last required before (re)starting; the generation rate (audio s per wall s) measured so far */ lead: number; genRate: number | null;
  /** the chant's expected length (s, from its notes) */ expectedSec: number | null;
  /** wall ms from Play to the first audio started */ startMs: number | null;
  /** times the highlight ratchet held back a backward step */ held: number;
  /** the first 300 characters of the last Play's speak() string (its header: rate, volume att …) */ head: string;
  /** the last Play's whole speak() string (a reference, not a copy: scripts/range-play-e2e.ts compares its bytes) */ text: string;
  /** every speak() call sent since the page loaded (wall ms, its length; the first 200): repeat play is one per pass */ calls: { t: number; bytes: number }[];
  /** the additive Instr. timbre family last set ("MIDI Instrument"; the fallback while the SoundFont is not ready), null before the audio context exists */ instrFamily: string | null;
  /** each change of the sung word, with the playhead (samples) when it was drawn and at the frame before (`prev`, null on
   *  the first frame): a change is on time when its mark's sample lies in (prev, t], however long the frame gap */ sung: { key: string; t: number; prev: number | null }[];
  /** the first DEBUG_MAX index marks as reported by the engine */ firstMarks: { mark: number; sample: number }[];
  /** the first DEBUG_MAX instrument note-ons (AudioContext seconds; a re-timed note replaces its entry) */ noteOns: { mark: number; when: number }[];
  /** the first DEBUG_MAX PCM chunks as scheduled (AudioContext seconds) */ chunkTimes: { startSample: number; length: number; when: number }[];
  /** the AudioContext's sample rate (its render quantum is 128 frames) */ ctxRate: number;
  /** the voice and instrument bus gains last set */ gains: { voice: number; instr: number };
  /** the chant's events by index mark: 'n' note, 'r' rest */ kinds: string;
  /** playback transitions (wall ms since Play): start, hold, release, done, end, stop, ctx state changes, resume outcomes */ log: { t: number; ev: string; d?: unknown }[];
  /** the AudioContext's state; frames drawn; voice sources in the graph now and at most during this play */ ctxState: string; ticks: number; liveSources: number; maxLiveSources: number;
  /** the browser stopped the audio and refused to restart it: waiting for a tap */ blocked: boolean;
  /** tt-39d: the SoundFont's state (soundfont.ts), whether the last Play's notes started on it, the wall ms the synth
   *  took to build, and the MIDI events handed to the synth since the last Play (the first 512) */
  sf: { state: SoundFontState; playing: boolean; buildMs: number | null; events: MidiEvent[] };
}
/** A live probe for the Playwright checks (scripts/play-halt-probe.ts): the clock and the buffer right now. */
export interface ChantProbe { ctxTime: number | null; ctxState: string; phase: string; ahead: number | null; head: number | null; receivedEnd: number; liveSources: number }
declare global { interface Window { __chant?: ChantStats; __chantProbe?: () => ChantProbe; /** tt-39d: the synth's output peak now */ __sfLevel?: () => number;
  /** the synth worklet's clock minus the AudioContext's (s), the offset its events are sent with, and the messages it was
   *  measured from (workletClock.ts) */ __sfClock?: () => { offset: number; observed: number } } }

const DEBUG_MAX = 512;
/** the frame loop's backup: a timer (Chrome runs it at most once a second in a hidden tab; the horizon is 20 s) */
const STEP_MS = 250;
/** a worker silent this long mid-call (after its first chunk) has stopped (counted across on-time steps only) */
const WATCHDOG_MS = 30_000;
/** a step this long after the previous one means the page was frozen (or a hidden tab throttled hard): not silence */
const FREEZE_MS = 3000;
/** a context not running this long while playing (and resume() did not help): ask for a tap */
const BLOCKED_MS = 1500;

/** `sung` reports the sung word and the index mark (= event index) under the playhead, on every change of either. */
type Callbacks = { state(s: PlayState): void; sung(w: ChantWord | null, mark: number | null): void; error(msg: string): void;
  /** waiting for audio (before the start, or held on an underrun), with the progress towards the lead (0..100) */ buffering?(on: boolean, pct: number): void;
  /** the browser stopped the audio and refused to restart it: offer "Tap to continue" (resumeFromGesture) */ blocked?(on: boolean): void;
  /** the call played to its end (not stopped, not failed): after state('idle'). Repeat play starts the next pass here. */ ended?(): void };

export class ChantPlayer {
  private worker: Worker | null = null;
  private ctx: AudioContext | null = null;
  private sched = new BufferedScheduler<SeamChunk>();
  private ratchet = new PlayheadRatchet();
  private notesMs: number[] = [];
  /** notesStartMs[k]: where the notes put mark k (ms from note 0); markBase: the mark this call's audio starts at */
  private notesStartMs: number[] = [];
  private markBase = 0;
  private playWall = 0;
  private sources = new Set<AudioBufferSourceNode>();
  private marks: { mark: number; sample: number }[] = [];
  private map = new Map<number, ChantWord>();
  private id = 0;
  private raf = 0;
  private timer: ReturnType<typeof setInterval> | null = null;
  private last: string | null = null;
  /** the playhead drawn at the previous frame (stats.sung's `prev`) */ private prevEl = -Infinity;
  private lastMark: number | null = null;
  private voiceBus: GainNode | null = null;
  private instrBus: GainNode | null = null;
  private instr: InstrRouter | null = null;
  private sfInstr: SfInstrument | null = null;
  /** "Play instrument accompaniment" is ticked: the set is wanted */ private sfWanted = false;
  private tracker = new NoteTracker([], SAMPLE_RATE);
  /** marks whose chunk is not scheduled yet (in arrival order) */ private pending: { mark: number; sample: number }[] = [];
  /** the sample just past the last scheduled chunk */ private scheduledEnd = 0;
  private levels = { voice: 10, instr: 0 };
  private program = 0;
  private seams = new SeamJoiner();
  private active = false;
  /** wall ms of worker silence, counted across on-time steps only (FREEZE_MS) */ private silentMs = 0;
  private lastStepWall = 0;
  /** the notes flushed so far that may still sound (AudioContext times), to start them late if the Instr. level is
   *  raised from 0 mid-call: notes are only made while it is above 0 */ private notes = new Map<number, { t0: number; t1: number; hz: number }>();
  private notRunningSince: number | null = null;
  private lastResumeTry = -Infinity;
  /** a recorded clip (Intro.mas; no longer offered in the Tutor, kept for an export intro: media.ts) on the voice bus; stop() and play() stop it */
  private clip = new ClipPlayer();
  readonly stats: ChantStats = { engine: null, id: 0, chunks: 0, samples: 0, marks: 0, done: false, underruns: 0, errors: [], sung: [], firstMarks: [],
    noteOns: [], chunkTimes: [], ctxRate: 0, gains: { voice: 0, instr: 0 }, kinds: '', buffering: false, bufferPct: 0, lead: 0, genRate: null,
    expectedSec: null, startMs: null, held: 0, instrFamily: null, head: '', text: '', calls: [], log: [], ctxState: 'none', ticks: 0, liveSources: 0, maxLiveSources: 0, blocked: false,
    sf: { state: 'idle', playing: false, buildMs: null, events: [] } };

  /** `ctx`: an AudioContext the caller already made and resumed inside a gesture (the info page's verse: its first tap
   *  comes before this module is loaded, so it cannot prime() in the gesture); the player builds its buses on it. */
  constructor(private cb: Callbacks, private readonly given: { ctx?: AudioContext } = {}) {
    window.__chant = this.stats;
    window.__chantProbe = () => {
      const t = this.ctx?.currentTime ?? null, sc = this.sched, el = t === null ? null : sc.elapsedSamples(t);
      return { ctxTime: t, ctxState: this.ctx?.state ?? 'none', phase: sc.phase, ahead: t === null ? null : sc.ahead(t),
        head: el === null || el === -Infinity ? null : el, receivedEnd: sc.receivedEnd, liveSources: this.sources.size };
    };
  }

  private ev(ev: string, d?: unknown) {
    const l = this.stats.log, t = Math.round(performance.now() - this.playWall);
    if (l.length < 4000) l.push(d === undefined ? { t, ev } : { t, ev, d });
  }

  private ensureWorker(): Worker {
    if (this.worker) return this.worker;
    const w = new Worker(new URL('../dectalk/worker.ts', import.meta.url), { type: 'module', name: workerName('auto') });
    w.onmessage = (e: MessageEvent<FromWorker>) => this.onMessage(e.data);
    w.onerror = (e) => this.fail(`DECtalk worker failed: ${e.message || 'could not load'}`);
    this.worker = w;
    return w;
  }

  private ensureCtx(): AudioContext {
    if (this.ctx) return this.ctx;
    const ac = this.given.ctx ?? new AudioContext();
    this.voiceBus = ac.createGain();
    this.instrBus = ac.createGain();
    this.voiceBus.connect(ac.destination);
    this.instrBus.connect(ac.destination);
    this.instr = new InstrRouter(new Instrument(ac, this.instrBus));
    this.instr.setProgram(0); // the original sends program 0 when its MIDI port opens
    this.instr.onNoteOn = this.recordNoteOn;
    ac.onstatechange = () => { this.stats.ctxState = ac.state; this.ev(`ctx:${ac.state}`, Math.round(ac.currentTime * 1000) / 1000); };
    this.stats.ctxState = ac.state;
    this.ctx = ac;
    this.stats.ctxRate = ac.sampleRate;
    this.stats.instrFamily = this.instr.fallback.family;
    this.applyLevels(true);
    this.buildSynth();
    return ac;
  }

  /** "Play instrument accompaniment" ticked (or a Play with it ticked): fetch the SoundFont if never fetched, and build
   *  the synth once both the set and the AudioContext are here. Unticking keeps a set already loaded. */
  wantSoundFont(on: boolean) {
    if (!on || this.sfWanted) return;
    this.sfWanted = true;
    soundFont.subscribe((st) => { this.stats.sf.state = st; this.buildSynth(); });
    this.stats.sf.state = soundFont.state;
    void soundFont.request();
    this.buildSynth();
  }

  private buildSynth() {
    const ac = this.ctx, bus = this.instrBus;
    if (!ac || !bus || !this.sfWanted || soundFont.state !== 'loaded') return;
    const bytes = soundFont.take();
    if (!bytes) return;
    const t0 = performance.now();
    import('./sfSynth').then(({ createSfSynth }) => createSfSynth(ac, bytes, bus)).then((synth) => {
      this.stats.sf.buildMs = Math.round(performance.now() - t0);
      this.sfInstr = new SfInstrument(ac, synth);
      window.__sfLevel = () => synth.level();
      window.__sfClock = () => synth.clock();
      this.instr!.attach(this.sfInstr, this.program);
      this.stats.sf.events = this.sfInstr.log;
      soundFont.started();
    }, (e: unknown) => { this.ev('sf:failed', String(e)); soundFont.fail(e); });
  }

  private recordNoteOn = (mark: number, when: number) => {
    const n = this.stats.noteOns, i = n.findIndex((x) => x.mark === mark);
    if (i >= 0) n[i] = { mark, when }; else if (n.length < DEBUG_MAX) n.push({ mark, when });
  };

  /** Call synchronously in the Play click (before any await): creates and resumes the AudioContext inside the user's
   *  gesture, as Safari/iOS require. */
  prime() {
    const ac = this.ensureCtx();
    if (ac.state !== 'running') this.tryResume('prime');
  }

  /** Start the DECtalk worker (it loads the engine at once) ahead of the first play(). */
  warm() { this.ensureWorker(); }

  /** "Tap to continue": resume the context inside the user's gesture after the browser stopped it. */
  resumeFromGesture() {
    if (!this.ctx) return;
    this.tryResume('gesture');
  }

  private tryResume(why: string) {
    const ac = this.ctx!;
    this.lastResumeTry = performance.now();
    let p: Promise<void>;
    try { p = ac.resume(); } catch (e) { this.ev('resume:threw', String(e)); return; }
    p.then(() => this.ev(`resume:ok(${why})`), (e) => this.ev(`resume:rejected(${why})`, String(e)));
  }

  /** The Instr. track's GM program (0-based, "MIDI Instrument"). As in the original (s1.log, src/ui/midi.ts) it takes
   *  effect at the NEXT Play, not at selection. */
  setProgram(program: number) {
    this.program = program;
  }

  /** Voice and Instr. levels (0..VOL_STEPS); applied at once, also mid-chant. */
  setLevels(voice: number, instr: number) {
    const was = this.levels.instr;
    this.levels = { voice, instr };
    this.applyLevels(false);
    if (was <= 0 && instr > 0) this.reissueNotes();
  }

  /** The Instr. level rose from 0 (the accompaniment turned on, or its row raised) mid-call: no oscillator was made for
   *  the marks already flushed (up to the 20 s horizon ahead), so start those still to sound; one sounding now begins
   *  now. Level 0 makes no notes (the original's cost saving with accompaniment off). */
  private reissueNotes() {
    const ac = this.ctx;
    if (!ac || !this.active || !this.instr) return;
    const now = ac.currentTime;
    for (const [mark, n] of this.notes) {
      if (n.t1 <= now) { this.notes.delete(mark); continue; }
      if (!this.instr.has(mark)) this.instr.start(mark, n.t0, n.t1, n.hz);
    }
  }

  private applyLevels(immediate: boolean) {
    const ac = this.ctx;
    if (!ac || !this.voiceBus || !this.instrBus) return;
    const g = { voice: levelGain(this.levels.voice), instr: levelGain(this.levels.instr) };
    for (const [bus, v] of [[this.voiceBus, g.voice], [this.instrBus, g.instr]] as const) {
      const now = ac.currentTime;
      bus.gain.cancelScheduledValues(now);
      if (immediate) { bus.gain.value = v; continue; }
      // a 20 ms linear ramp (no click) that ends exactly on the target, so 0 is true silence
      bus.gain.setValueAtTime(bus.gain.value, now);
      bus.gain.linearRampToValueAtTime(v, now + 0.02);
    }
    this.stats.gains = g;
  }

  play(chant: Chant) {
    // the synth's log starts with this Play's Stop: it moves to a fresh channel and sets the program there
    this.sfInstr?.clearLog();
    if (this.sfInstr) this.stats.sf.events = this.sfInstr.log;
    this.stop();
    const ac = this.ensureCtx();
    if (ac.state !== 'running') this.tryResume('play');
    const id = ++this.id;
    this.instr!.setProgram(this.program);
    this.stats.instrFamily = this.instr!.fallback.family; // the additive timbre (the fallback); sf.playing says which sounds
    this.stats.sf.playing = this.instr!.usingSoundFont;
    this.notesMs = chant.notes.map((n) => n.ms);
    this.notesStartMs = [0];
    for (const ms of this.notesMs) this.notesStartMs.push(this.notesStartMs[this.notesStartMs.length - 1] + ms);
    this.markBase = 0;
    const expectedSec = this.notesMs.reduce((a, b) => a + b, 0) / 1000 || null;
    this.sched = new BufferedScheduler<SeamChunk>(expectedSec);
    this.ratchet = new PlayheadRatchet();
    this.playWall = performance.now();
    this.silentMs = 0; this.lastStepWall = this.playWall;
    this.notes.clear();
    this.setBuffering(false, 0);
    this.setBlocked(false);
    this.notRunningSince = null;
    this.tracker = new NoteTracker(chant.notes, SAMPLE_RATE);
    this.pending = []; this.scheduledEnd = 0; this.seams.reset();
    this.marks = []; this.map = chant.marks; this.last = null; this.lastMark = null; this.prevEl = -Infinity;
    Object.assign(this.stats, { id, chunks: 0, samples: 0, marks: 0, done: false, underruns: 0, sung: [], firstMarks: [], noteOns: [], chunkTimes: [],
      lead: 0, genRate: null, expectedSec, startMs: null, held: 0, head: chant.text.slice(0, 300), text: chant.text, log: [], ticks: 0, maxLiveSources: 0,
      kinds: chant.notes.map((n) => (n.kind === 'note' ? 'n' : 'r')).join('') });
    this.active = true;
    this.cb.state('loading');
    if (this.stats.calls.length < 200) this.stats.calls.push({ t: Math.round(performance.now()), bytes: chant.text.length });
    this.ensureWorker().postMessage({ type: 'speak', id, text: chant.text } satisfies ToWorker);
    this.timer = setInterval(this.step, STEP_MS);
  }

  /**
   * Plays a recorded clip (WAV bytes, still arriving) on the voice bus at `gain` (src/ui/media.ts introGain: the
   * clip's own gain, as the voice bus stays at unity). Call prime() first, inside the click. Stops a chant or clip
   * already playing; the toolbar's Stop (stop()) stops it, and the state is 'playing' until it ends.
   */
  playClip(bytes: Promise<ArrayBuffer>, gain: number, cb: { ended(): void; error(msg: string): void }) {
    this.stop();
    const ac = this.ensureCtx();
    if (ac.state !== 'running') this.tryResume('clip');
    this.cb.state('playing');
    this.clip.play({ ctx: ac, bus: this.voiceBus! }, bytes, gain, {
      ended: () => { this.cb.state('idle'); cb.ended(); },
      error: (m) => cb.error(m),
    });
  }

  /** Stops only a clip (a page change in the Tutor), never a chant. */
  stopClip() { this.clip.stop(); }

  stop() {
    this.clip.stop();
    if (this.active) this.ev('stop');
    this.active = false;
    if (this.worker && this.stats.id === this.id && !this.stats.done) this.worker.postMessage({ type: 'stop', id: this.id } satisfies ToWorker);
    this.id++; // drop anything still in flight
    cancelAnimationFrame(this.raf);
    if (this.timer !== null) { clearInterval(this.timer); this.timer = null; }
    for (const s of this.sources) { s.onended = null; try { s.stop(); } catch { /* never started */ } s.disconnect(); }
    this.sources.clear();
    this.stats.liveSources = 0;
    this.instr?.silence();
    this.pending = [];
    this.notes.clear();
    this.seams.reset();
    this.setBuffering(false, 0);
    this.setBlocked(false);
    if (this.last !== null || this.lastMark !== null) { this.last = null; this.lastMark = null; this.cb.sung(null, null); }
    this.cb.state('idle');
  }

  private fail(msg: string) {
    this.stats.errors.push(msg);
    this.cb.error(msg);
    this.stop();
  }

  private onMessage(m: FromWorker) {
    if (m.type === 'ready') { this.stats.engine = m.engine; if (m.engine === 'mock') this.cb.error('The DECtalk emulator did not start; only the MOCK engine is available.'); return; }
    if (m.type === 'log') { if (m.level === 'error' && (m.id === undefined || m.id === this.id)) this.fail(`DECtalk: ${m.msg}`); return; }
    if (m.id !== this.id) return; // a stopped utterance
    const s = this.stats;
    this.silentMs = 0;
    switch (m.type) {
      case 'chunk': {
        // held one chunk back to carry the next chunk's first sample (pcmSeam.ts: no tick at the seams)
        const c = this.seams.push(m.pcm, m.startSample);
        s.chunks++; s.samples += m.pcm.length;
        if (c) this.sched.receive(c, c.startSample, c.length, performance.now());
        this.sched.unreleased = this.seams.heldLength; // counted as buffered (the progress, the start and release)
        this.pump();
        if (s.chunks === 1) this.tick();
        break;
      }
      case 'mark':
        if (s.marks === 0 && m.mark > 0 && m.mark < this.notesMs.length) {
          this.sched.expectedSec = this.notesMs.slice(m.mark).reduce((a, b) => a + b, 0) / 1000 || null;
          s.expectedSec = this.sched.expectedSec;
          this.markBase = m.mark;
        }
        // the generator's progress: the rebuffer lead follows it where the notes underestimate the audio (tt-3nd (3))
        if (m.mark >= this.markBase && m.mark < this.notesStartMs.length) {
          this.sched.reached(m.sample, (this.notesStartMs[m.mark] - this.notesStartMs[this.markBase]) / 1000);
        }
        this.marks = insertMark(this.marks, { mark: m.mark, sample: m.sample });
        s.marks++;
        if (s.firstMarks.length < DEBUG_MAX) s.firstMarks.push({ mark: m.mark, sample: m.sample });
        this.pending.push({ mark: m.mark, sample: m.sample });
        this.flushMarks(false);
        break;
      case 'done': {
        s.done = true; this.ev('done', { total: m.totalSamples, streamed: s.samples, synthMs: Math.round(m.synthMs ?? 0) });
        if (!s.chunks) { this.stop(); break; }
        const c = this.seams.flush();
        if (c) this.sched.receive(c, c.startSample, c.length, performance.now());
        this.sched.unreleased = 0;
        this.sched.finish();
        this.pump(); // starts a short utterance that never reached the lead
        break;
      }
      case 'error':
        this.fail(`DECtalk error: ${m.message}`);
        break;
    }
  }

  /** Runs the buffer state machine: schedules what is due within the horizon, starts, holds or releases. */
  private pump() {
    const ac = this.ctx;
    if (!ac || !this.active) return;
    const audioEnd = this.sched.t0 === null ? null : this.sched.t0 + this.scheduledEnd / SAMPLE_RATE; // before a re-anchor
    const a = this.sched.update(ac.currentTime, performance.now());
    const s = this.stats;
    if (a.hold && audioEnd !== null) this.cutNoteAtHold(audioEnd); // before this update's chunks (a release in the same update)
    for (const { item, when } of a.schedule) {
      const data = seamSamples(item.pcm, item.guard);
      const buf = ac.createBuffer(1, data.length, SAMPLE_RATE);
      buf.copyToChannel(data, 0);
      const src = ac.createBufferSource();
      src.buffer = buf;
      src.connect(this.voiceBus!);
      src.start(when, 0, item.length / SAMPLE_RATE); // the guard sample (if any) is not played, only interpolated towards
      src.onended = () => { this.sources.delete(src); src.disconnect(); };
      this.sources.add(src);
      if (s.chunkTimes.length < DEBUG_MAX) s.chunkTimes.push({ startSample: item.startSample, length: item.length, when });
      this.scheduledEnd = item.startSample + item.length;
    }
    s.liveSources = this.sources.size;
    if (s.liveSources > s.maxLiveSources) s.maxLiveSources = s.liveSources;
    if (a.hold) this.ev('hold', { target: +this.sched.target.toFixed(2), buffered: +this.sched.buffered().toFixed(2) });
    if (a.release) this.ev('release', { buffered: +this.sched.buffered().toFixed(2) });
    if (a.start) this.ev('start', { lead: +this.sched.target.toFixed(2), rate: this.sched.measuredRate(performance.now()) });
    if (a.schedule.length) this.flushMarks(this.sched.done && this.sched.buffered() === 0); // all: a mark at the very end of the PCM
    s.underruns = this.sched.underruns; s.lead = this.sched.target;
    s.genRate = this.sched.measuredRate(performance.now());
    if (a.start) { s.startMs = Math.round(performance.now() - this.playWall); this.cb.state('playing'); }
    this.setBuffering(this.sched.buffering && s.chunks > 0, Math.floor(this.sched.progress() * 100));
  }

  /** The housekeeping of a playing call, from the frame loop and from the timer (frames stop in a hidden tab):
   *  feed the horizon, watch the context and the worker, and end the call when all of it has played. */
  private step = () => {
    const ac = this.ctx;
    if (!ac || !this.active) return;
    this.pump();
    if (!this.active) return;
    const wall = performance.now();
    // a long gap since the last step: the page was frozen (the worker with it) or throttled; it is not the worker's
    // silence, and a context state seen before it is stale
    const dt = wall - this.lastStepWall;
    this.lastStepWall = wall;
    if (dt > FREEZE_MS) { this.ev('thaw', Math.round(dt)); this.notRunningSince = null; } else this.silentMs += dt;
    // the browser stopped the context (not us: we never suspend): try to resume; if that does not help, ask for a tap
    if (ac.state !== 'running' && this.sched.t0 !== null) {
      this.notRunningSince ??= wall;
      if (wall - this.lastResumeTry >= 1000) this.tryResume('auto');
      if (wall - this.notRunningSince >= BLOCKED_MS) this.setBlocked(true);
    } else {
      this.notRunningSince = null;
      this.setBlocked(false);
    }
    if (!this.stats.done && this.stats.chunks > 0 && this.silentMs > WATCHDOG_MS) {
      this.fail('The voice engine stopped responding. Press Play to try again.');
      return;
    }
    const s = this.sched;
    if (s.done && s.phase === 'running' && s.buffered() === 0 && s.elapsedSamples(ac.currentTime) >= s.scheduledEnd) {
      this.ev('end'); this.stop(); this.cb.ended?.();
    }
  };

  private setBuffering(on: boolean, pct: number) {
    if (this.stats.buffering === on && (!on || this.stats.bufferPct === pct)) return;
    this.stats.buffering = on; this.stats.bufferPct = on ? pct : 0;
    this.cb.buffering?.(on, this.stats.bufferPct);
  }

  private setBlocked(on: boolean) {
    if (this.stats.blocked === on) return;
    this.stats.blocked = on;
    this.ev(on ? 'blocked' : 'unblocked');
    this.cb.blocked?.(on);
  }

  /** tt-3nd: a hold began. The note sounding now would end at the next mark, which is flushed only after the timeline
   *  is re-anchored (after the gap): end it with the voice, at the end of the audio scheduled (`audioEnd`, on the
   *  timeline before the re-anchor). */
  private cutNoteAtHold(audioEnd: number) {
    const cut = this.tracker.cut(this.scheduledEnd / SAMPLE_RATE);
    if (!cut) return;
    this.instr!.end(cut.mark, audioEnd);
    const n = this.notes.get(cut.mark);
    if (n) n.t1 = audioEnd;
  }

  /** Plays the pending marks whose chunk is scheduled (all of them once the utterance is done). */
  private flushMarks(all: boolean) {
    let i = 0;
    while (i < this.pending.length && (all || this.pending[i].sample < this.scheduledEnd)) i++;
    for (const k of this.pending.splice(0, i)) this.noteAt(k.mark, k.sample);
  }

  /** Index mark `mark` at `sample`: end the instrument's sounding note there, start note event `mark` (if a note).
   *  With the Instr. track silent (its level 0: accompaniment off) no oscillator is made, but the note is kept
   *  (`notes`) so that raising the level mid-call starts it (reissueNotes). */
  private noteAt(mark: number, sample: number) {
    const { end, start } = this.tracker.add(mark, sample);
    const base = this.sched.t0!;
    if (end) {
      this.instr!.end(end.mark, base + end.t1);
      const n = this.notes.get(end.mark);
      if (n) n.t1 = base + end.t1;
    }
    if (start) {
      const n = { t0: base + start.t0, t1: base + start.t1, hz: instrHz(start.hz) }; // its MIDI note, an octave up
      this.notes.set(start.mark, n);
      if (this.levels.instr > 0) this.instr!.start(start.mark, n.t0, n.t1, n.hz);
    }
    if (this.notes.size > 256) { // keep only what may still sound
      const now = this.ctx!.currentTime;
      for (const [k, x] of this.notes) if (x.t1 <= now) this.notes.delete(k);
    }
  }

  private tick = () => {
    const ac = this.ctx;
    if (!ac || !this.active) return;
    this.step();
    if (!this.active) return;
    this.stats.ticks++;
    const raw = this.sched.elapsedSamples(ac.currentTime);
    if (raw === -Infinity) { this.raf = requestAnimationFrame(this.tick); return; } // still buffering the lead
    const el = this.ratchet.advance(raw);
    if (el > raw) this.stats.held++;
    let at = sungMarkAt(this.marks, el, this.map);
    const prev = this.prevEl;
    this.prevEl = el;
    if (at && !this.ratchet.accept(at.mark)) { at = null; this.stats.held++; this.raf = requestAnimationFrame(this.tick); return; }
    const w = at?.word ?? null, mark = at?.mark ?? null;
    const key = w ? `${w.verse}.${w.word}` : null;
    if (key !== this.last || mark !== this.lastMark) {
      if (key !== this.last && key) this.stats.sung.push({ key, t: Math.round(el), prev: prev === -Infinity ? null : Math.floor(prev) });
      this.last = key; this.lastMark = mark;
      this.cb.sung(w, mark);
    }
    this.raf = requestAnimationFrame(this.tick);
  };
}
