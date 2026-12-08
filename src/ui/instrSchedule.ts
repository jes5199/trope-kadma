// The Instr. track's note schedule, locked to the voice: note event i sounds from index mark i (the sample offset the
// engine reports for it, on the same timeline the PCM chunks use) until the next mark, or for its ms when it is the
// last mark. Rests are silent. Melisma notes (same syllable) are separate notes. Pure; times are seconds from
// sample 0 of the utterance.
import type { MelodyEvent } from '../core/melody/events';

/** What the instrument needs of melody event i (= index mark i). */
export type ChantNote = { kind: 'note'; hz: number; ms: number } | { kind: 'rest'; ms: number };
export type ScheduledNote = { mark: number; t0: number; t1: number; hz: number };
type Mark = { mark: number; sample: number };

export const chantNotes = (events: readonly MelodyEvent[]): ChantNote[] =>
  events.map((e) => (e.kind === 'note' ? { kind: 'note', hz: e.hz, ms: e.ms } : { kind: 'rest', ms: e.ms }));

/**
 * Streaming form, for marks as they arrive (in sample order): each mark closes the note sounding before it (`end`,
 * with its final t1) and, if it is a note event, opens a note (`start`) whose t1 is tentative (t0 + ms) until the
 * next mark arrives.
 */
export class NoteTracker {
  private open: ScheduledNote | null = null;
  constructor(private notes: readonly ChantNote[], private rate: number) {}

  add(mark: number, sample: number): { end: ScheduledNote | null; start: ScheduledNote | null } {
    const t = sample / this.rate;
    const end = this.open && t >= this.open.t0 ? { ...this.open, t1: t } : null;
    if (end) this.open = null;
    const n = this.notes[mark];
    const start = n?.kind === 'note' ? { mark, t0: t, t1: t + n.ms / 1000, hz: n.hz } : null;
    if (start) this.open = start;
    return { end, start };
  }

  /** The audio ran dry at `t` (a hold): the note sounding then ends there, and the next mark (which comes after the
   *  gap, on a re-anchored timeline) does not end it again. Returns that note, ended, or null. */
  cut(t: number): ScheduledNote | null {
    const o = this.open;
    this.open = null;
    return o && t > o.t0 ? { ...o, t1: t } : null;
  }
}

/** The whole schedule for a set of marks: one entry per note event that has a mark, in sample order. */
export function noteSchedule(marks: readonly Mark[], notes: readonly ChantNote[], rate: number): ScheduledNote[] {
  const tr = new NoteTracker(notes, rate);
  const out: ScheduledNote[] = [];
  for (const m of [...marks].sort((a, b) => a.sample - b.sample)) {
    const { end, start } = tr.add(m.mark, m.sample);
    if (end) out[out.length - 1] = end;
    if (start) out.push(start);
  }
  return out;
}
