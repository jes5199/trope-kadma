// "Play instrument accompaniment" as the original sends it over MIDI (reference msg 50648, tt-handoff/midi/s1.log: ALSA
// sequencer trace of B'reisheet F4, Common Melody; gated in tests/unit/midi.test.ts). Pure.
//
// Observed:
// - one note per pitched vowel (each sung note, melisma notes and repeats re-struck), channel 0, note-on velocity 72,
//   note-off velocity 64. Rests are silent. No controllers, pitch-bend or volume messages;
// - the note is the sung pitch + 12 semitones (one octave above the voice), so the Pitch setting moves it too;
// - into a note straight after a note: off(previous), off(new), on(new) at one instant. After a rest: the previous
//   note's off where the rest starts, then the bare on. After the last note: off(the note before it), off(last);
// - R-INSTR-END-REST (reference b63, tests/corpus/instr-b63.test.ts: nine tutor Plays, complete logs): those "last two" are
//   the last two ITEMS played, a rest an item with no note: a Play that ends on a rest (every tutor exercise) closes with
//   the last note's off alone, again (sent at the rest's start, then at its end); the closing never offs the note before;
// - Play repeats those two final offs of the previous Play first (transposed by the CURRENT Pitch: E-F4-pitch after a
//   pitch-0 Play sent off 73, off 80); b63's tutor session agrees in 2 Plays of 7, the others pinned (tt-muha);
// - the onsets are proportional to the speak string's ms (rests included); the last note is held for its full ms,
//   not scaled. Under Wine the scale was ~0.325 s per s of ms (an instrument ~3× ahead of nominal durations): trust
//   the proportions, not the tempo. The app plays the instrument on the voice's own timeline instead (scale 1/1000,
//   locked to the index marks: instrSchedule.ts), which is the same proportions (docs/OBSERVED.md, R-INSTR);
// - program 0 at startup; a new "MIDI Instrument" choice goes out at the NEXT Play only (just before its notes),
//   never at selection and not again on a later Play;
// - unticked: nothing at all is sent.
// Not modelled, and not to be (Wine artifacts, b47: tests/corpus/instr-b47.test.ts): the original under Wine with no
// audio device drops notes (a very short first note, 28 ms, in 3 runs of 6; an 82 ms one in b41B Isa 1:1; the first
// 14–15 notes of every b41B/b47 TT6 Play, R-INSTR-HEAD, a second Play in the same session included; single notes or
// lone offs mid-stream), plays the rest squeezed (~0.23–0.41 of the ms) into a burst, and holds the last note
// 0.64–0.88 s whatever its ms (the same Gen 1:1 last note 0.64–0.80 s in four Plays: R-INSTR-END). Those logs evidence
// the note SEQUENCE (every logged event is ours, in order, ending on our last note), not timing or completeness (b63
// again on 12 reader Plays; its tutor pages' Plays, Exercise Controls Play, came complete: every event ours). Pitches
// (+12 in every style, no bend), channel, velocities and the order match every log.
//
// Tefillah Trainer 2.1 (reference b41B, tests/corpus/instr-b41b.test.ts: Ashrei, toolbar Play and Play svc) sends the same
// notes (sung pitch + 12, channel 0, velocities 72/64, program 0 at startup), but its own way (flavour 'tef'):
// - into a note straight after a note: off(previous), on(new) (no off of the new note first);
// - a rest: the previous note's off where the rest starts, then the bare on (as TT6);
// - the last note of a prayer is never turned off (Play svc: Ashrei's last note 58 sounds on until the next prayer's
//   first note-on, 1.0 s later, with no off between).
import type { ChantNote } from './instrSchedule';

export const INSTR_TRANSPOSE = 12;
export const MIDI_CHANNEL = 0;
export const VELOCITY_ON = 72;
export const VELOCITY_OFF = 64;

export type MidiEvent =
  | { t: number; type: 'on' | 'off'; ch: number; note: number; vel: number }
  | { t: number; type: 'program'; ch: number; program: number };

/** The nearest MIDI note to `hz` (A4 = 440 Hz = 69). */
export const midiNote = (hz: number): number => Math.round(69 + 12 * Math.log2(hz / 440));
/** The instrument's MIDI note for a sung pitch. */
export const instrNote = (hz: number): number => midiNote(hz) + INSTR_TRANSPOSE;
/** Equal-tempered frequency of MIDI note `n`. */
export const noteHz = (n: number): number => 440 * 2 ** ((n - 69) / 12);
/** What the Web Audio instrument sounds for a sung pitch: its MIDI note's frequency. */
export const instrHz = (hz: number): number => noteHz(instrNote(hz));

const on = (t: number, note: number): MidiEvent => ({ t, type: 'on', ch: MIDI_CHANNEL, note, vel: VELOCITY_ON });
const off = (t: number, note: number): MidiEvent => ({ t, type: 'off', ch: MIDI_CHANNEL, note, vel: VELOCITY_OFF });

/** Whose MIDI writer: TropeTrainer 6 (the reader) or Tefillah Trainer 2.1 (the prayers). */
export type MidiFlavour = 'tt6' | 'tef';

/**
 * One Play's notes as MIDI events (seconds from the first event). `scale` is seconds per ms of the chant (1/1000: the
 * speak string's own durations). `tail` is the last two notes played (for the next Play's leading offs).
 */
export function noteEvents(notes: readonly ChantNote[], scale = 1 / 1000, flavour: MidiFlavour = 'tt6'): { events: MidiEvent[]; tail: number[] } {
  const ev: MidiEvent[] = [];
  let t = 0;
  let sounding: number | null = null;
  // R-INSTR-END-REST: the last two ITEMS played, a rest an item with no note (null)
  let played: (number | null)[] = [];
  let end = 0;
  let lastNote = -1;
  notes.forEach((n, i) => { if (n.kind === 'note') lastNote = i; });
  notes.forEach((n, i) => {
    if (n.kind === 'rest') {
      if (sounding !== null) ev.push(off(t, sounding));
      sounding = null;
      played = [...played.slice(-1), null];
      if (i > lastNote) end = t + n.ms * scale; // a Play that ends on a rest closes when the rest ends
    } else {
      const k = instrNote(n.hz);
      if (sounding !== null) ev.push(...(flavour === 'tef' ? [off(t, sounding)] : [off(t, sounding), off(t, k)]));
      ev.push(on(t, k));
      sounding = k;
      played = [...played.slice(-1), k];
      if (i === lastNote) end = t + n.ms / 1000; // held for its full ms
    }
    t += n.ms * scale;
  });
  if (flavour === 'tef') return { events: ev, tail: [] };
  const closing = played.filter((k): k is number => k !== null);
  for (const k of closing) ev.push(off(end, k));
  return { events: ev, tail: closing };
}

/** What the original sends over a session: program 0 at startup, the choice at the next Play, offs-then-notes. */
export class MidiSession {
  private sent = 0;
  private chosen = 0;
  private tail: number[] = [];
  private tailPitch = 0;

  /** The port opens (app start). */
  startup(): MidiEvent[] { this.sent = 0; return [{ t: 0, type: 'program', ch: MIDI_CHANNEL, program: 0 }]; }

  /** "MIDI Instrument:" changed: nothing is sent now. */
  select(program: number) { this.chosen = program; }

  /** A Play. `pitch` is the Pitch setting in semitones (already in the notes' hz); `enabled` = "Play instrument
   *  accompaniment". */
  play(notes: readonly ChantNote[], { enabled, pitch = 0, scale }: { enabled: boolean; pitch?: number; scale?: number }): MidiEvent[] {
    if (!enabled) return [];
    const out: MidiEvent[] = this.tail.map((k) => off(0, k - this.tailPitch + pitch));
    if (this.chosen !== this.sent) {
      out.push({ t: 0, type: 'program', ch: MIDI_CHANNEL, program: this.chosen });
      this.sent = this.chosen;
    }
    const { events, tail } = noteEvents(notes, scale);
    if (tail.length) { this.tail = tail; this.tailPitch = pitch; }
    return [...out, ...events];
  }
}
