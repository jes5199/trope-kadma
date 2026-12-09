// R-INSTR (tt-9a8): the instrument's MIDI stream against the original's ALSA trace (tt-handoff/midi/s1.log, reference msg
// 50648): B'reisheet F4 (Gen 1:1 marks 0–9), Common Melody, Pitch 0 and "+12 tones".
import { MidiSession, instrHz, instrNote, midiNote, noteEvents, type MidiEvent } from '../../src/ui/midi';
import type { ChantNote } from '../../src/ui/instrSchedule';
import { parseSpeak } from '../../src/core/speak/parse';
import { generatorChant, type TypeOpts } from '../../src/ui/chant';
import { commonMelody, gen } from '../helpers/melody';

// The reference's speak strings for the two runs (verbatim output data; tt-handoff/midi/speak-F4-pitch{0,12}.txt).
const SPEAK0 = "[:phon arpa on] [:volume set 99] [:index start 250] [:lang he] [:comma -40] [:period -140] [:volume att 70] [:rate 97][:mode reading on] [jh-][:index mark 0][B <0,207>AX<122,207> ][:index mark 1][R <0,207>EY<326,207>JH<10,> ][:index mark 2][SH<0,233>'IY<326,233>-] [:index mark 3]['IY<652,207>T <0,207> ][:index mark 4][JH<326,>-][:index mark 5][B <0,207>AH<326,207> ][:index mark 6][R <0,185>'AH<326,185>JH<10,> ][:index mark 7][JH<10,>E1<326,138> ][:index mark 8][L <0,138>O <326,138> ][:index mark 9][H <0,207>'IY<489,207>M <0,207> ]  [JH]";
const SPEAK12 = "[:phon arpa on] [:volume set 99] [:index start 250] [:lang he] [:comma -40] [:period -140] [:volume att 70] [:rate 97][:mode reading on] [jh-][:index mark 0][B <0,415>AX<122,415> ][:index mark 1][R <0,415>EY<326,415>JH<10,> ][:index mark 2][SH<0,466>'IY<326,466>-] [:index mark 3]['IY<652,415>T <0,415> ][:index mark 4][JH<326,>-][:index mark 5][B <0,415>AH<326,415> ][:index mark 6][R <0,370>'AH<326,370>JH<10,> ][:index mark 7][JH<10,>E1<326,277> ][:index mark 8][L <0,277>O <326,277> ][:index mark 9][H <0,415>'IY<489,415>M <0,415> ]  [JH]";
const notesOf = (s: string): ChantNote[] =>
  parseSpeak(s).map((m) => (m.kind === 'note' ? { kind: 'note', hz: m.hz, ms: m.ms } : { kind: 'rest', ms: m.ms }));

// The trace (s1.log), note-ons of the F4 runs, seconds from the first. Runs with all 9 notes: A1 (speech on),
// B1 (speech off), D2 (after a program change). D1/E/F dropped the 28 ms first note.
const TRACE_NOTES = [68, 68, 70, 68, 68, 66, 61, 61, 68];
const TRACE_NOTES_12 = [80, 80, 82, 80, 80, 78, 73, 73, 80]; // E/F: the 8 they kept are 80 82 80 80 78 73 73 80
const RUNS = [
  [0, 0.028, 0.143, 0.274, 0.545, 0.650, 0.785, 0.891, 0.995],
  [0, 0.026, 0.143, 0.256, 0.577, 0.684, 0.775, 0.856, 0.989],
  [0, 0.027, 0.163, 0.292, 0.570, 0.690, 0.788, 0.901, 0.991],
];
/** The last note's hold in the 3 runs (its on → its off). */
const LAST_HOLD = [0.481, 0.469, 0.484];
const MEAN = RUNS[0].map((_, i) => RUNS.reduce((a, r) => a + r[i], 0) / RUNS.length);
// Tolerance: a single run is up to 27 ms off the runs' mean (run-to-run jitter under Wine at 1 CPU), and the trace's
// own runs, each fitted by its best scale, miss by up to 38 ms. 40 ms (4% of the 1 s span) admits that jitter and
// nothing coarser: dropping the rest's time would move the last 5 onsets by ~106 ms.
const TOL = 0.04;

type NoteEv = Extract<MidiEvent, { note: number }>;
const ons = (ev: MidiEvent[]): NoteEv[] => ev.filter((e): e is NoteEv => e.type === 'on');
/** Least-squares scale through the origin, ours → trace. */
const fit = (ours: number[], trace: number[]) =>
  ours.reduce((a, o, i) => a + o * trace[i], 0) / ours.reduce((a, o) => a + o * o, 0);

describe('instrument MIDI stream (R-INSTR, s1.log)', () => {
  it('the door strings are what our generator sings for Gen 1:1 marks 0–9 (Pitch 0 and +12)', () => {
    for (const [pitch, s] of [[0, SPEAK0], [12, SPEAK12]] as const) {
      const ours = generatorChant([gen(1, 1)], commonMelody(), { pitch } as TypeOpts).notes.slice(0, 10);
      expect(ours, `pitch ${pitch}`).toEqual(notesOf(s));
    }
  });

  it('note numbers: sung pitch + 12 semitones (207 Hz = G#3 56 → 68), exactly the trace, Pitch 0 and +12', () => {
    expect(midiNote(207)).toBe(56);
    expect(instrNote(207)).toBe(68);
    expect(instrHz(207)).toBeCloseTo(415.3, 1);
    expect(ons(noteEvents(notesOf(SPEAK0)).events).map((e) => e.note)).toEqual(TRACE_NOTES);
    expect(ons(noteEvents(notesOf(SPEAK12)).events).map((e) => e.note)).toEqual(TRACE_NOTES_12);
  });

  it('channel 0, on velocity 72, off 64; only note messages', () => {
    const ev = noteEvents(notesOf(SPEAK0)).events;
    expect(ev.length).toBeGreaterThan(20);
    for (const e of ev) {
      expect(e.ch).toBe(0);
      if (e.type === 'on') expect(e.vel).toBe(72);
      else if (e.type === 'off') expect(e.vel).toBe(64);
      else throw new Error(`unexpected ${e.type}`);
    }
  });

  it('ordering: off(prev), off(new), on(new) between notes; a rest ends the note bare; the end offs the last two', () => {
    const ev = noteEvents(notesOf(SPEAK0)).events;
    const line = ev.map((e) => (e.type === 'program' ? 'p' : `${e.type} ${e.note}`)).join(', ');
    // As s1.log A1 / B1 / D2 (A1 at 363.677–365.153).
    expect(line).toBe([
      'on 68', 'off 68', 'off 68', 'on 68', 'off 68', 'off 70', 'on 70', 'off 70', 'off 68', 'on 68',
      'off 68', // the rest (mark 4)
      'on 68', 'off 68', 'off 66', 'on 66', 'off 66', 'off 61', 'on 61', 'off 61', 'off 61', 'on 61',
      'off 61', 'off 68', 'on 68',
      'off 61', 'off 68',
    ].join(', '));
    for (let i = 1; i < ev.length; i++) expect(ev[i].t).toBeGreaterThanOrEqual(ev[i - 1].t);
  });

  it('onsets proportional to the speak string ms (rests included), within the trace jitter; the last note held its full ms', () => {
    const on = ons(noteEvents(notesOf(SPEAK0)).events).map((e) => e.t);
    const k = fit(on, MEAN);
    expect(k).toBeGreaterThan(0.3); expect(k).toBeLessThan(0.35); // the trace's tempo: ~0.325 s per s of ms
    on.forEach((t, i) => expect(Math.abs(k * t - MEAN[i]), `onset ${i}`).toBeLessThan(TOL));
    // +12: the same onsets (the trace's E/F runs time like the pitch-0 runs)
    expect(ons(noteEvents(notesOf(SPEAK12)).events).map((e) => e.t)).toEqual(on);
    // the rest: note 4 ends at k × 652 ms (trace: 0.179 / 0.201 / 0.169 s after its on)
    const ev = noteEvents(notesOf(SPEAK0), k / 1000).events;
    const restOff = ev[10];
    expect(restOff).toMatchObject({ type: 'off', note: 68 });
    expect(Math.abs(restOff.t - ev[9].t - (0.179 + 0.201 + 0.169) / 3)).toBeLessThan(TOL);
    // the last note: held 489 ms unscaled (0.47 s in the trace), not k × 489 ms (0.16 s)
    const lastOn = ons(ev)[ons(ev).length - 1];
    const mean = LAST_HOLD.reduce((a, b) => a + b) / LAST_HOLD.length;
    expect(Math.abs(ev[ev.length - 1].t - lastOn.t - mean)).toBeLessThan(TOL);
  });

  it('session: program 0 at startup; a new choice only at the NEXT Play, before its notes, and not again', () => {
    const s = new MidiSession();
    const n = notesOf(SPEAK0);
    expect(s.startup()).toEqual([{ t: 0, type: 'program', ch: 0, program: 0 }]);
    expect(s.play(n, { enabled: true }).filter((e) => e.type === 'program')).toEqual([]); // still 0: nothing
    s.select(3);
    s.select(19);
    const first = s.play(n, { enabled: true });
    const p = first.findIndex((e) => e.type === 'program');
    expect(first.filter((e) => e.type === 'program')).toEqual([{ t: 0, type: 'program', ch: 0, program: 19 }]);
    expect(p).toBeLessThan(first.findIndex((e) => e.type === 'on'));
    expect(s.play(n, { enabled: true }).some((e) => e.type === 'program')).toBe(false);
  });

  it('session: a Play first repeats the previous Play\'s final offs, transposed by the current Pitch', () => {
    const s = new MidiSession();
    s.startup();
    expect(s.play(notesOf(SPEAK0), { enabled: true })[0]).toMatchObject({ type: 'on', note: 68 }); // nothing before
    const e = s.play(notesOf(SPEAK12), { enabled: true, pitch: 12 });
    expect(e.slice(0, 3).map((x) => (x.type === 'program' ? 'p' : `${x.type} ${x.note}`))).toEqual(['off 73', 'off 80', 'on 80']);
  });

  // R-INSTR-END-REST (reference b63, tests/corpus/instr-b63.test.ts: the nine tutor Plays, complete logs): TT6 remembers the
  // last two ITEMS played, a rest an item with no note. A Play ending on a rest (every tutor exercise) closes with the last
  // note's off alone, again, when the rest ends; the next Play repeats that one off.
  it('R-INSTR-END-REST: a Play that ends on a rest closes with one off, the last note\'s, at the rest\'s end', () => {
    const n: ChantNote[] = [{ kind: 'note', hz: 220, ms: 100 }, { kind: 'note', hz: 330, ms: 200 }, { kind: 'rest', ms: 300 }];
    const ev = noteEvents(n).events;
    const line = ev.map((e) => (e.type === 'program' ? 'p' : `${e.type} ${e.note}`));
    const [a, b] = [instrNote(220), instrNote(330)];
    expect(line).toEqual([`on ${a}`, `off ${a}`, `off ${b}`, `on ${b}`, `off ${b}`, `off ${b}`]); // not off a, off b
    expect(ev.at(-2)!.t).toBeCloseTo(0.3, 9); // the rest's off where the rest starts
    expect(ev.at(-1)!.t).toBeCloseTo(0.6, 9); // the closing off when the rest ends
    // ending on a note (s1.log): off the note before, off the last, both at the last note's end
    expect(noteEvents(n.slice(0, 2)).events.slice(-2).map((e) => (e.type === 'off' ? e.note : -1))).toEqual([a, b]);
    // the next Play repeats the one closing off
    const s = new MidiSession();
    s.startup();
    s.play(n, { enabled: true });
    expect(s.play(n, { enabled: true }).slice(0, 2).map((e) => (e.type === 'program' ? 'p' : `${e.type} ${e.note}`))).toEqual([`off ${b}`, `on ${a}`]);
  });

  it('unticked: nothing at all; a pending program waits for a ticked Play (assumed: the trace has no unticked change)', () => {
    const s = new MidiSession();
    s.startup();
    s.select(5);
    expect(s.play(notesOf(SPEAK0), { enabled: false })).toEqual([]);
    expect(s.play(notesOf(SPEAK0), { enabled: true }).filter((e) => e.type === 'program')).toHaveLength(1);
  });
});

