// M4 T1: the Instr. track's note schedule (locked to the index marks) and the volume level → gain mapping.
import { NoteTracker, chantNotes, noteSchedule, type ChantNote } from '../../src/ui/instrSchedule';
import { VOL_STEPS, VOICE_BUS_LEVEL, clampLevel, levelGain } from '../../src/ui/volume';
import { generatorChant } from '../../src/ui/chant';
import { melodyFor } from '../../src/core/melody/events';
import { CHANT_OPTS } from '../../src/ui/chant';
import { DEFAULT_PREFS, loadPrefs, savePrefs } from '../../src/ui/store';
import { commonMelody, gen } from '../helpers/melody';

const RATE = 11025;

describe('note schedule from index marks', () => {
  const notes: ChantNote[] = [
    { kind: 'note', hz: 196, ms: 300 },
    { kind: 'note', hz: 220, ms: 150 }, // melisma: same syllable, still its own note
    { kind: 'rest', ms: 200 },
    { kind: 'note', hz: 247, ms: 400 },
  ];
  const marks = [{ mark: 0, sample: 1000 }, { mark: 1, sample: 4000 }, { mark: 2, sample: 5600 }, { mark: 3, sample: 8000 }];

  it('one note per note event, at its mark, ending at the next mark (or after ms when last); rests are silent', () => {
    expect(noteSchedule(marks, notes, RATE)).toEqual([
      { mark: 0, t0: 1000 / RATE, t1: 4000 / RATE, hz: 196 },
      { mark: 1, t0: 4000 / RATE, t1: 5600 / RATE, hz: 220 },
      { mark: 3, t0: 8000 / RATE, t1: 8000 / RATE + 0.4, hz: 247 },
    ]);
  });

  it('marks out of order are sorted by sample first', () => {
    expect(noteSchedule([...marks].reverse(), notes, RATE)).toEqual(noteSchedule(marks, notes, RATE));
  });

  it('the streaming tracker starts each note at its mark with a tentative end, then closes it at the next mark', () => {
    const tr = new NoteTracker(notes, RATE);
    const a = tr.add(0, 1000);
    expect(a.end).toBeNull();
    expect(a.start).toEqual({ mark: 0, t0: 1000 / RATE, t1: 1000 / RATE + 0.3, hz: 196 });
    const b = tr.add(1, 4000);
    expect(b.end).toEqual({ mark: 0, t0: 1000 / RATE, t1: 4000 / RATE, hz: 196 });
    const c = tr.add(2, 5600);
    expect(c.end?.mark).toBe(1);
    expect(c.start).toBeNull(); // rest
    const d = tr.add(3, 8000);
    expect(d.end).toBeNull(); // nothing was sounding during the rest
    expect(d.start?.mark).toBe(3);
  });

  it("Gen 1:1–1:5 from the generator: every note event gets exactly one note at its mark's time", () => {
    const rows = [1, 2, 3, 4, 5].map((v) => gen(1, v));
    const chant = generatorChant(rows, commonMelody());
    const events = melodyFor(rows, commonMelody(), CHANT_OPTS);
    expect(chant.notes).toEqual(chantNotes(events));
    // Synthetic marks: each event's start = the running sum of the ms before it (in samples).
    let s = 0;
    const ms = events.map((e) => { const m = { mark: 0, sample: Math.round(s) }; s += (e.ms / 1000) * RATE; return m; });
    ms.forEach((m, i) => { m.mark = i; });
    const sched = noteSchedule(ms, chant.notes, RATE);
    const noteIdx = events.flatMap((e, i) => (e.kind === 'note' ? [i] : []));
    expect(noteIdx.length).toBeGreaterThan(100); // the count is non-zero (a positive control)
    expect(events.some((e) => e.kind === 'rest')).toBe(true);
    expect(events.some((e) => e.kind === 'note' && e.continues)).toBe(true); // melismas are in the range
    expect(sched.map((n) => n.mark)).toEqual(noteIdx);
    sched.forEach((n) => {
      const e = events[n.mark];
      expect(e.kind).toBe('note');
      expect(n.t0).toBe(ms[n.mark].sample / RATE);
      expect(n.hz).toBe(e.kind === 'note' ? e.hz : NaN);
      expect(n.t1).toBeGreaterThan(n.t0);
    });
  });
});

describe('volume level → gain', () => {
  it('0 is silent (exactly 0), the top step is unity, and it rises monotonically', () => {
    expect(levelGain(0)).toBe(0);
    expect(levelGain(VOL_STEPS)).toBe(1);
    for (let l = 1; l <= VOL_STEPS; l++) expect(levelGain(l)).toBeGreaterThan(levelGain(l - 1));
  });
  it('levels clamp to 0..VOL_STEPS and round', () => {
    expect(VOL_STEPS).toBe(6); // 6 drawn bars, 7 positions (shots/m4/sliders-default.png)
    expect(levelGain(VOICE_BUS_LEVEL)).toBe(1); // the voice bus is at unity: its level is [:volume att NN]
    expect(clampLevel(-3)).toBe(0);
    expect(clampLevel(99)).toBe(VOL_STEPS);
    expect(clampLevel(4.4)).toBe(4);
    expect(levelGain(-1)).toBe(0);
    expect(levelGain(Number.NaN)).toBe(0);
  });
});

describe('volume prefs', () => {
  const mem = (init: Record<string, string> = {}) => {
    const m = new Map(Object.entries(init));
    return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, m };
  };
  it("defaults: the original's (sliders-default.png): Speed 4, Voice 3, Instr. 3", () => {
    expect(loadPrefs(mem())).toEqual(DEFAULT_PREFS);
    expect(DEFAULT_PREFS).toMatchObject({ speed: 4, voiceLevel: 3, instrLevel: 3 });
  });
  it('round-trips, clamps stored levels and ignores corrupt or mistyped entries', () => {
    const s = mem();
    savePrefs({ ...DEFAULT_PREFS, voiceLevel: 1, instrLevel: 5, speed: 12 }, s);
    expect(s.m.size).toBe(1);
    expect(loadPrefs(s)).toMatchObject({ voiceLevel: 1, instrLevel: 5, speed: 12 });
    expect(loadPrefs(mem({ 'tt.prefs': '{"voiceLevel":42,"instrLevel":"x","speed":99}' }))).toMatchObject({ voiceLevel: VOL_STEPS, instrLevel: 3, speed: 13 });
    expect(loadPrefs(mem({ 'tt.prefs': '{"speed":-2}' }))).toMatchObject({ speed: 0 });
    expect(loadPrefs(mem({ 'tt.prefs': '{not json' }))).toEqual(DEFAULT_PREFS);
  });
});

describe('pre-M4 saved prefs (0..10 scale, no speed key)', () => {
  it('reset Voice and Instr. to the defaults instead of clamping 10 → max', () => {
    const store = { getItem: () => JSON.stringify({ lineBreaks: true, showUnknown: false, tropeColors: false, voiceLevel: 10, instrLevel: 0 }) };
    const p = loadPrefs(store);
    expect([p.voiceLevel, p.instrLevel, p.speed]).toEqual([DEFAULT_PREFS.voiceLevel, DEFAULT_PREFS.instrLevel, DEFAULT_PREFS.speed]);
    expect(p.lineBreaks).toBe(true); // other prefs survive
  });
  it('M4+ prefs (with speed) keep their levels', () => {
    const store = { getItem: () => JSON.stringify({ voiceLevel: 6, instrLevel: 0, speed: 9 }) };
    const p = loadPrefs(store);
    expect([p.voiceLevel, p.instrLevel, p.speed]).toEqual([6, 0, 9]);
  });
});
