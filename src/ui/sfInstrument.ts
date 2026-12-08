// tt-39d: the Instr. track on a General MIDI synth (the SoundFont: soundfont.ts, sfSynth.ts), driven through the same
// interface as the additive Instrument (instrument.ts), so ChantPlayer's note timing is untouched: each note starts at
// its index mark's audio time and ends at the next mark (player.ts noteAt). What goes to the synth is what midi.ts
// models from the original's trace: one note per pitched vowel at the sung pitch's MIDI note + 12 (the player passes
// instrHz, whose midiNote round-trips exactly), note-on velocity 72, note-off velocity 64, and the program change from
// "MIDI Instrument" when the player sets it (at the next Play).
//
// Scheduling: the synth runs in an AudioWorklet and takes events stamped with the AudioContext time, but a stamped event
// cannot be taken back. A note's end moves when the next mark arrives (end()), and Stop must cut everything, so events
// are held here and handed over only LOOKAHEAD s before they are due (a PUMP_MS timer, and at every call). At one instant
// the note-offs go first (a repeated pitch: off(previous), then on(next)).
// Stop (silence): all sound off on the channel at once; the up-to-LOOKAHEAD of events already handed over on it are
// left to play into a muted channel (volume 0), each handed-over note-on getting its note-off (tt-m0g), and the next notes go out on the next melodic channel (never 9, drums),
// which is set to the current program first.
import { MIDI_CHANNEL, VELOCITY_OFF, VELOCITY_ON, midiNote, type MidiEvent } from './midi';

/** What ChantPlayer needs from an Instr. track sound (the additive Instrument has the same shape). */
export interface InstrumentLike {
  setProgram(program: number): void;
  readonly family: string;
  start(mark: number, t0: number, t1: number, hz: number): void;
  has(mark: number): boolean;
  end(mark: number, t1: number): void;
  silence(): void;
  onNoteOn: ((mark: number, when: number) => void) | null;
}

/** The synth: raw MIDI bytes at an AudioContext time (sfSynth.ts wraps spessasynth_lib). */
export interface MidiSink { send(msg: number[], time: number): void }
export interface Clock { readonly currentTime: number }
type Timers = { set(fn: () => void, ms: number): unknown; clear(h: unknown): void };
const realTimers: Timers = { set: (fn, ms) => setInterval(fn, ms), clear: (h) => clearInterval(h as ReturnType<typeof setInterval>) };

export const LOOKAHEAD = 0.2;
export const PUMP_MS = 25;
/** the melodic channels, in the order Stop moves through them (MIDI_CHANNEL first: the original's channel 0) */
export const CHANNELS = [MIDI_CHANNEL, 1, 2, 3, 4, 5, 6, 7, 8, 10, 11, 12, 13, 14, 15];
const CC_VOLUME = 7, CC_ALL_SOUND_OFF = 120;
const DEBUG_MAX = 512;

type Voice = { mark: number; note: number; t0: number; t1: number; onSent: boolean; offSent: boolean; ch: number };

export class SfInstrument implements InstrumentLike {
  private voices = new Map<number, Voice>();
  private chIdx = 0;
  private program = 0;
  private sentProgram = -1;
  private timer: unknown = null;
  onNoteOn: ((mark: number, when: number) => void) | null = null;
  /** The events handed to the synth (debug, the first DEBUG_MAX since the last clearLog): the E2E reads them. */
  log: MidiEvent[] = [];

  constructor(private clock: Clock, private sink: MidiSink, private timers: Timers = realTimers) {}

  get channel(): number { return CHANNELS[this.chIdx]; }
  get family(): string { return `GM ${this.program}`; }

  setProgram(program: number) {
    this.program = program;
    if (program !== this.sentProgram) this.sendProgram();
  }

  start(mark: number, t0: number, t1: number, hz: number) {
    this.kill(mark);
    const now = this.clock.currentTime;
    const at = Math.max(t0, now);
    this.voices.set(mark, { mark, note: midiNote(hz), t0: at, t1: Math.max(t1, at), onSent: false, offSent: false, ch: this.channel });
    this.onNoteOn?.(mark, at);
    this.pump();
    this.arm();
  }

  has(mark: number): boolean {
    const v = this.voices.get(mark);
    return !!v && !(v.offSent && v.t1 <= this.clock.currentTime);
  }

  end(mark: number, t1: number) {
    const v = this.voices.get(mark);
    if (!v || v.offSent) return; // already handed over: too late to move (it was due within LOOKAHEAD)
    v.t1 = Math.max(t1, v.t0);
    this.pump();
  }

  silence() {
    const ch = this.channel, now = this.clock.currentTime;
    const owed = [...this.voices.values()].filter((v) => v.onSent && !v.offSent);
    this.voices.clear();
    this.disarm();
    this.sink.send([0xb0 | ch, CC_ALL_SOUND_OFF, 0], now);
    this.sink.send([0xb0 | ch, CC_VOLUME, 0], now); // what was handed over still plays, into silence
    // tt-m0g: a note-on handed over but not yet due starts after the all sound off, on the muted channel; its note-off
    // was still held here, so without one the voice would hold (silent) until the channel came round again. Every
    // note-on handed over gets its off now, at the later of now and its start (the synth's queue is time-sorted and
    // stable, so an off at its on's own time still comes after it).
    for (const v of owed) this.emit({ t: Math.max(now, v.t0), type: 'off', ch: v.ch, note: v.note, vel: VELOCITY_OFF });
    this.chIdx = (this.chIdx + 1) % CHANNELS.length;
    const n = this.channel;
    this.sink.send([0xb0 | n, CC_ALL_SOUND_OFF, 0], now);
    this.sink.send([0xb0 | n, CC_VOLUME, 100], now); // the GM default
    this.sendProgram();
  }

  clearLog() { this.log = []; }

  /** Hands over every event due within LOOKAHEAD: at one instant offs first, then ons. */
  pump = () => {
    const horizon = this.clock.currentTime + LOOKAHEAD;
    const due: { t: number; off: boolean; v: Voice }[] = [];
    for (const v of this.voices.values()) {
      if (!v.onSent && v.t0 <= horizon) due.push({ t: v.t0, off: false, v });
      if (!v.offSent && v.t1 <= horizon) due.push({ t: v.t1, off: true, v });
    }
    due.sort((a, b) => a.t - b.t || Number(b.off) - Number(a.off) || (a.off ? 0 : a.v.t0 - b.v.t0));
    for (const d of due) {
      const { v } = d;
      if (d.off) {
        if (!v.onSent) { v.onSent = true; this.emit({ t: v.t0, type: 'on', ch: v.ch, note: v.note, vel: VELOCITY_ON }); } // a zero-length note
        v.offSent = true;
        this.emit({ t: v.t1, type: 'off', ch: v.ch, note: v.note, vel: VELOCITY_OFF });
      } else {
        v.onSent = true;
        this.emit({ t: v.t0, type: 'on', ch: v.ch, note: v.note, vel: VELOCITY_ON });
      }
    }
    const now = this.clock.currentTime;
    for (const [k, v] of this.voices) if (v.offSent && v.t1 <= now) this.voices.delete(k);
    if (!this.voices.size) this.disarm();
  };

  /** Re-starting a mark (a level raised from 0): its note off now, the new one replaces it. */
  private kill(mark: number) {
    const v = this.voices.get(mark);
    if (!v) return;
    this.voices.delete(mark);
    if (v.onSent && !v.offSent) this.emit({ t: this.clock.currentTime, type: 'off', ch: v.ch, note: v.note, vel: VELOCITY_OFF });
  }

  private sendProgram() {
    this.sentProgram = this.program;
    this.emit({ t: this.clock.currentTime, type: 'program', ch: this.channel, program: this.program });
  }

  private emit(e: MidiEvent) {
    if (e.type === 'program') this.sink.send([0xc0 | e.ch, e.program], e.t);
    else this.sink.send([(e.type === 'on' ? 0x90 : 0x80) | e.ch, e.note, e.vel], e.t);
    if (this.log.length < DEBUG_MAX) this.log.push(e);
  }

  private arm() { if (this.timer === null && this.voices.size) this.timer = this.timers.set(this.pump, PUMP_MS); }
  private disarm() { if (this.timer !== null) { this.timers.clear(this.timer); this.timer = null; } }
}

/**
 * The Instr. track as ChantPlayer sees it: the SoundFont synth once it is ready, else the additive timbres. Chosen per
 * note at its start (a set that becomes ready mid-call takes the following notes); a note ends on the sound that
 * started it, and Stop and the program reach both.
 */
export class InstrRouter implements InstrumentLike {
  private sf: InstrumentLike | null = null;
  private owner = new Map<number, InstrumentLike>();
  onNoteOn: ((mark: number, when: number) => void) | null = null;

  constructor(readonly fallback: InstrumentLike) {
    fallback.onNoteOn = (m, w) => this.onNoteOn?.(m, w);
  }

  /** The synth is ready (sfSynth.ts): later notes play on it. */
  attach(sf: InstrumentLike, program: number) {
    this.sf = sf;
    sf.onNoteOn = (m, w) => this.onNoteOn?.(m, w);
    sf.setProgram(program);
  }

  get usingSoundFont(): boolean { return this.sf !== null; }
  get active(): InstrumentLike { return this.sf ?? this.fallback; }
  get family(): string { return this.active.family; }

  setProgram(program: number) { this.fallback.setProgram(program); this.sf?.setProgram(program); }

  start(mark: number, t0: number, t1: number, hz: number) {
    const to = this.active; // a mark re-started (only when not sounding: player.ts reissueNotes) may change sound
    this.owner.set(mark, to);
    to.start(mark, t0, t1, hz);
    if (this.owner.size > 1024) for (const [k, i] of this.owner) if (!i.has(k)) this.owner.delete(k);
  }

  has(mark: number): boolean { return this.owner.get(mark)?.has(mark) ?? false; }
  end(mark: number, t1: number) { this.owner.get(mark)?.end(mark, t1); }
  silence() { this.fallback.silence(); this.sf?.silence(); this.owner.clear(); }
}
