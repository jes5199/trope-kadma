// tt-39d: the General MIDI SoundFont for the Instr. track. The lazy-load state machine (soundfont.ts), the events the
// synth receives (sfInstrument.ts SfInstrument: midi.ts's notes, velocities and program, locked to the player's times)
// and the routing between the synth and the additive fallback (InstrRouter). The set itself: its licence ships with it.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { SOUNDFONT_BYTES, SOUNDFONT_FILE, SoundFontLoader, sfBusy, type SoundFontState } from '../../src/ui/soundfont';
import { CHANNELS, InstrRouter, LOOKAHEAD, PUMP_MS, SfInstrument, type InstrumentLike } from '../../src/ui/sfInstrument';
import { instrHz, noteEvents, type MidiEvent } from '../../src/ui/midi';
import type { ChantNote } from '../../src/ui/instrSchedule';
import { parseSpeak } from '../../src/core/speak/parse';

const SPEAK0 = "[:phon arpa on] [:volume set 99] [:index start 250] [:lang he] [:comma -40] [:period -140] [:volume att 70] [:rate 97][:mode reading on] [jh-][:index mark 0][B <0,207>AX<122,207> ][:index mark 1][R <0,207>EY<326,207>JH<10,> ][:index mark 2][SH<0,233>'IY<326,233>-] [:index mark 3]['IY<652,207>T <0,207> ][:index mark 4][JH<326,>-][:index mark 5][B <0,207>AH<326,207> ][:index mark 6][R <0,185>'AH<326,185>JH<10,> ][:index mark 7][JH<10,>E1<326,138> ][:index mark 8][L <0,138>O <326,138> ][:index mark 9][H <0,207>'IY<489,207>M <0,207> ]  [JH]";

const sf2 = (n = 64): ArrayBuffer => {
  const b = new Uint8Array(n);
  b.set(new TextEncoder().encode('RIFF'), 0);
  b.set(new TextEncoder().encode('sfbk'), 8);
  return b.buffer;
};
const deferred = <T,>() => {
  let resolve!: (v: T) => void, reject!: (e: unknown) => void;
  const p = new Promise<T>((a, b) => { resolve = a; reject = b; });
  return { p, resolve, reject };
};

describe('SoundFont lazy loading (soundfont.ts)', () => {
  it('nothing is fetched until requested; then loading → loaded → starting (take) → ready, each state announced', async () => {
    const d = deferred<ArrayBuffer>();
    const fetcher = vi.fn(() => d.p);
    const l = new SoundFontLoader('/x.sf2', fetcher);
    const seen: SoundFontState[] = [];
    l.subscribe((s) => seen.push(s));
    expect(l.state).toBe('idle');
    expect(fetcher).not.toHaveBeenCalled();
    expect(l.take()).toBeNull(); // nothing to take before it loaded
    const p = l.request();
    expect(l.state).toBe('loading');
    expect(sfBusy(l.state)).toBe(true);
    void l.request(); // a second tick / Play while loading: no second fetch
    expect(fetcher).toHaveBeenCalledTimes(1);
    d.resolve(sf2(100));
    await p;
    expect(l.state).toBe('loaded');
    expect(l.size).toBe(100);
    const b = l.take();
    expect(b?.byteLength).toBe(100);
    expect(l.state).toBe('starting');
    expect(l.take()).toBeNull(); // once only: the synth owns the bytes
    l.started();
    expect(l.state).toBe('ready');
    expect(sfBusy(l.state)).toBe(false);
    await l.request();
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(seen).toEqual(['loading', 'loaded', 'starting', 'ready']);
  });

  it('a failed fetch → failed (sticky: no refetch on the next tick or Play), with the reason', async () => {
    const fetcher = vi.fn(() => Promise.reject(new Error('HTTP 404')));
    const l = new SoundFontLoader('/x.sf2', fetcher);
    await l.request();
    expect(l.state).toBe('failed');
    expect(l.error).toMatch(/404/);
    await l.request();
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(l.take()).toBeNull();
  });

  it('a file that is not a SoundFont 2 bank fails (an HTML error page served with 200)', async () => {
    const l = new SoundFontLoader('/x.sf2', () => Promise.resolve(new TextEncoder().encode('<!DOCTYPE html><html>').buffer));
    await l.request();
    expect(l.state).toBe('failed');
  });

  it('the synth failing to start → failed (the fallback stays)', async () => {
    const l = new SoundFontLoader('/x.sf2', () => Promise.resolve(sf2()));
    await l.request();
    l.take();
    l.fail(new Error('addModule refused'));
    expect(l.state).toBe('failed');
    l.started(); // a late success report does not revive it
    expect(l.state).toBe('failed');
  });

  it('the shipped set is the recorded file, a SoundFont 2 bank, with its licence beside it (positive control: it exists)', () => {
    const f = join(__dirname, '../../public', SOUNDFONT_FILE);
    expect(existsSync(f)).toBe(true);
    expect(statSync(f).size).toBe(SOUNDFONT_BYTES);
    const head = readFileSync(f).subarray(0, 12).toString('latin1');
    expect(head.slice(0, 4) + head.slice(8)).toBe('RIFFsfbk');
    const lic = readFileSync(join(__dirname, '../../public/soundfont/LICENSE-TimGM6mb.txt'), 'utf8');
    expect(lic).toMatch(/GNU GENERAL PUBLIC LICENSE\s+Version 2/);
    expect(lic).toMatch(/Tim Brechbill/);
    expect(readFileSync(join(__dirname, '../../docs/THIRD-PARTY.md'), 'utf8')).toMatch(/TimGM6mb[\s\S]*GPL-2[\s\S]*spessasynth_lib[\s\S]*Apache-2\.0/);
  });
});

/** A fake clock, sink and interval timer. */
function rig() {
  const clock = { currentTime: 10 };
  const sent: { msg: number[]; time: number }[] = [];
  let tick: (() => void) | null = null;
  const timers = { set: (fn: () => void) => { tick = fn; return 1; }, clear: () => { tick = null; } };
  const sf = new SfInstrument(clock, { send: (msg, time) => sent.push({ msg: [...msg], time }) }, timers);
  /** Advance the clock in PUMP_MS steps, running the timer. */
  const advance = (s: number) => {
    const end = clock.currentTime + s;
    while (clock.currentTime < end - 1e-9) { clock.currentTime = Math.min(end, clock.currentTime + PUMP_MS / 1000); tick?.(); }
  };
  const notesOnly = () => sent.filter((e) => (e.msg[0] & 0xe0) === 0x80); // 0x8n / 0x9n
  return { clock, sent, sf, advance, notesOnly, armed: () => tick !== null };
}

describe('SfInstrument: the events the synth receives', () => {
  it('note-on velocity 72 at its start, note-off velocity 64 at its end, the MIDI note of the hz the player passes', () => {
    const { sf, sent, advance } = rig();
    sf.start(0, 10.05, 10.4, instrHz(207)); // a sung 207 Hz: MIDI 56, + 12 = 68 (s1.log's first note)
    expect(sent).toEqual([{ msg: [0x90, 68, 72], time: 10.05 }]); // within LOOKAHEAD: handed over at once
    advance(0.3);
    expect(sent.at(-1)).toEqual({ msg: [0x80, 68, 64], time: 10.4 });
  });

  it('events are handed over only LOOKAHEAD before they are due, so a moved end is honoured', () => {
    const { sf, sent, advance } = rig();
    sf.start(0, 11, 12, 440);
    expect(sent).toEqual([]); // 1 s ahead: held here
    advance(1 - LOOKAHEAD + 0.01);
    expect(sent).toEqual([{ msg: [0x90, 69, 72], time: 11 }]);
    sf.end(0, 11.5); // the next mark arrived: the end moves earlier (the tentative one, 12, was never handed over)
    advance(0.6);
    expect(sent.map((e) => e.time)).toEqual([11, 11.5]);
    expect(sent[1].msg).toEqual([0x80, 69, 64]);
  });

  it('at one instant the previous note-off goes before the next note-on (a repeated pitch is re-struck)', () => {
    const { sf, sent, advance } = rig();
    sf.start(0, 11, 11.5, 440); // both due later: handed over by one pump
    sf.end(0, 11.2);
    sf.start(1, 11.2, 11.5, 440);
    expect(sent).toEqual([]);
    advance(1.1);
    const at = sent.filter((e) => e.time === 11.2).map((e) => e.msg[0] & 0xf0);
    expect(at).toEqual([0x80, 0x90]);
  });

  it('the program change goes out when set, on the channel in use', () => {
    const { sf, sent } = rig();
    sf.setProgram(40);
    expect(sent).toEqual([{ msg: [0xc0, 40], time: 10 }]);
    sf.setProgram(40); // unchanged: nothing
    expect(sent).toHaveLength(1);
  });

  it('Stop: all sound off and the channel muted at once, nothing more handed over, later notes on the next channel with the program', () => {
    const { sf, sent, advance, notesOnly, armed } = rig();
    sf.setProgram(19);
    sf.start(0, 10.05, 10.5, 440);
    sf.start(1, 10.5, 11, 494);
    expect(armed()).toBe(true);
    sent.length = 0;
    sf.silence();
    expect(armed()).toBe(false);
    const ch = CHANNELS[1];
    expect(sent).toEqual([
      { msg: [0xb0, 120, 0], time: 10 }, { msg: [0xb0, 7, 0], time: 10 },
      { msg: [0x80, 69, 64], time: 10.05 }, // tt-m0g: mark 0's on was handed over; its off goes too (mark 1's on never was)
      { msg: [0xb0 | ch, 120, 0], time: 10 }, { msg: [0xb0 | ch, 7, 100], time: 10 }, { msg: [0xc0 | ch, 19], time: 10 },
    ]);
    sent.length = 0;
    advance(2);
    expect(notesOnly()).toEqual([]);
    sf.start(2, 12.05, 12.1, 440);
    expect(notesOnly()[0].msg[0]).toBe(0x90 | ch);
    expect(sf.has(2)).toBe(true);
  });

  it('tt-m0g: a note handed over before Stop but due after it gets its note-off on the old channel (no held voice)', () => {
    const { sf, sent, advance } = rig();
    sf.start(0, 10.15, 11, 440); // on handed over (within LOOKAHEAD), off held (beyond it)
    sf.start(1, 9.9, 10.6, 494); // sounding already: all sound off cuts it; its off is owed too
    expect(sent.map((e) => e.msg[0] & 0xf0)).toEqual([0x90, 0x90]);
    sent.length = 0;
    sf.silence();
    advance(3);
    const ch0 = CHANNELS[0];
    const offs = sent.filter((e) => e.msg[0] === (0x80 | ch0));
    // every note-on the old channel got has its note-off, never before the on (stamped at the later of now and t0)
    expect(offs).toEqual([{ msg: [0x80 | ch0, 69, 64], time: 10.15 }, { msg: [0x80 | ch0, 71, 64], time: 10 }]);
    // and nothing else is handed over afterwards
    expect(sent.filter((e) => (e.msg[0] & 0xf0) === 0x90)).toEqual([]);
  });

  it('the channel rotation never uses channel 9 (GM drums) and wraps', () => {
    expect(CHANNELS).not.toContain(9);
    expect(new Set(CHANNELS).size).toBe(15);
    const { sf } = rig();
    for (let i = 0; i < CHANNELS.length; i++) sf.silence();
    expect(sf.channel).toBe(CHANNELS[0]);
  });

  it('Gen 1:1 (s1.log): the notes the player starts reach the synth as midi.ts models them, in order', () => {
    // the reference's speak string for B'reisheet F4 marks 0–9 (verbatim output data, as tests/unit/midi.test.ts SPEAK0)
    const notes: ChantNote[] = parseSpeak(SPEAK0).map((m) => (m.kind === 'note' ? { kind: 'note', hz: m.hz, ms: m.ms } : { kind: 'rest', ms: m.ms }));
    const { sf, advance } = rig();
    sf.setProgram(73);
    let t = 10.1;
    notes.forEach((n, i) => {
      if (n.kind === 'note') sf.start(i, t, t + n.ms / 1000, instrHz(n.hz));
      t += n.ms / 1000;
    });
    advance(5);
    const want = noteEvents(notes).events.filter((e): e is Extract<MidiEvent, { note: number }> => e.type === 'on').map((e) => [e.note, e.vel]);
    const got = sf.log.filter((e) => e.type === 'on').map((e) => [(e as { note: number }).note, (e as { vel: number }).vel]);
    expect(got).toEqual(want);
    expect(got.map(([n]) => n)).toEqual([68, 68, 70, 68, 68, 66, 61, 61, 68]); // the trace's note-ons
    expect(sf.log[0]).toMatchObject({ type: 'program', program: 73 });
    expect(sf.log.filter((e) => e.type === 'off')).toHaveLength(9);
  });
});

function fakeInstr(name: string) {
  const calls: string[] = [];
  const live = new Set<number>();
  const i: InstrumentLike = {
    family: name, onNoteOn: null,
    setProgram: (p) => calls.push(`program ${p}`),
    start: (m) => { calls.push(`start ${m}`); live.add(m); i.onNoteOn?.(m, 0); },
    has: (m) => live.has(m),
    end: (m, t1) => calls.push(`end ${m} ${t1}`),
    silence: () => { calls.push('silence'); live.clear(); },
  };
  return { i, calls };
}

describe('InstrRouter: the SoundFont once ready, the additive timbres until then', () => {
  it('before the synth is attached every note plays on the fallback; after, new notes play on the synth', () => {
    const add = fakeInstr('piano'), syn = fakeInstr('GM 0');
    const r = new InstrRouter(add.i);
    const ons: number[] = [];
    r.onNoteOn = (m) => ons.push(m);
    r.start(0, 0, 1, 440);
    expect(r.usingSoundFont).toBe(false);
    expect(r.family).toBe('piano');
    r.attach(syn.i, 56);
    expect(syn.calls).toEqual(['program 56']);
    r.start(1, 1, 2, 440);
    expect(add.calls).toEqual(['start 0']);
    expect(syn.calls).toEqual(['program 56', 'start 1']);
    expect(ons).toEqual([0, 1]); // the debug hook sees both
    expect(r.usingSoundFont).toBe(true);
  });

  it("a note ends on the sound that started it; has() asks that one; Stop and the program reach both", () => {
    const add = fakeInstr('piano'), syn = fakeInstr('GM 0');
    const r = new InstrRouter(add.i);
    r.start(0, 0, 1, 440);
    r.attach(syn.i, 0);
    r.start(1, 1, 2, 440);
    r.end(0, 0.9);
    r.end(1, 1.8);
    expect(add.calls).toContain('end 0 0.9');
    expect(syn.calls).toContain('end 1 1.8');
    expect(add.calls.some((c) => c.startsWith('end 1'))).toBe(false);
    expect(r.has(0) && r.has(1)).toBe(true);
    r.setProgram(73);
    r.silence();
    expect(add.calls.slice(-2)).toEqual(['program 73', 'silence']);
    expect(syn.calls.slice(-2)).toEqual(['program 73', 'silence']);
    expect(r.has(0) || r.has(1)).toBe(false);
  });
});
