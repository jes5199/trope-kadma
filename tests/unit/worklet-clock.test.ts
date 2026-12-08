// tt-sf-stop: the SoundFont synth's own clock (spessasynth_lib's worklet: initialTime + the blocks it has rendered) falls
// behind the AudioContext's while the worklet is busy (loading the 6 MB set took it ~1.6–2.3 s behind in headless
// Chromium, measured from the times on its own messages). A MIDI event stamped with the AudioContext's time then sounds
// that much late, and Stop's all-sound-off (stamped "now") is queued behind it: the synth played on for ~2 s after Stop.
// workletSink maps AudioContext time onto the worklet's clock with the offset its messages show.
import { WorkletClock, workletSink } from '../../src/ui/workletClock';

describe('WorkletClock: the offset from the worklet messages', () => {
  it('is 0 before any message', () => {
    expect(new WorkletClock().offset).toBe(0);
  });

  it('a worklet 2.1 s behind: the offset is -2.1, and a late-arriving message does not drag it further down', () => {
    const c = new WorkletClock();
    c.observe(10.0, 12.1);       // posted at worklet 10.0, received at ctx 12.1
    expect(c.offset).toBeCloseTo(-2.1, 9);
    c.observe(10.4, 12.55);      // 50 ms in the post: still the -2.1 seen within the window
    expect(c.offset).toBeCloseTo(-2.1, 9);
  });

  it('a new stall (the worklet falls further behind) is followed once the old samples leave the window', () => {
    const c = new WorkletClock();
    c.observe(10, 12.1);
    c.observe(10.3, 12.5);       // 100 ms in the post, within the window: still -2.1
    expect(c.offset).toBeCloseTo(-2.1, 9);
    c.observe(12, 15.1);         // 3.1 s behind now; the older samples are out of the window
    expect(c.offset).toBeCloseTo(-3.1, 9);
  });

  it('keeps the last estimate through a quiet spell (no messages)', () => {
    const c = new WorkletClock();
    c.observe(10, 12.1);
    expect(c.offset).toBeCloseTo(-2.1, 9);
    // nothing for a long time: still -2.1
    expect(c.offset).toBeCloseTo(-2.1, 9);
  });

  it('reads the times off the worklet\'s message batches (arrays of { type, currentTime })', () => {
    const c = new WorkletClock();
    c.onMessages([{ type: 'voiceCountChange', currentTime: 20 }, { type: 'x' }, null], 22.25);
    expect(c.offset).toBeCloseTo(-2.25, 9);
    c.onMessages('not a batch', 30);
    expect(c.offset).toBeCloseTo(-2.25, 9);
  });
});

describe('workletSink: AudioContext time -> the worklet\'s clock', () => {
  it('a note stamped at ctx 15.0 with the worklet 2.1 s behind goes out at worklet 12.9 (sounds on time)', () => {
    const sent: { msg: number[]; time: number }[] = [];
    const clock = new WorkletClock();
    clock.observe(10, 12.1);
    const sink = workletSink((msg, time) => sent.push({ msg, time }), clock);
    sink.send([0x91, 68, 72], 15.0);
    expect(sent[0].time).toBeCloseTo(12.9, 9);
  });

  it('Stop (all sound off stamped with the ctx\'s now) is not queued behind the notes already handed over', () => {
    // the regression: handed over notes on at ctx 30.1, Stop at ctx 30.0, the worklet's own time 27.9
    const clock = new WorkletClock();
    clock.observe(27.9, 30.0);
    const sent: { msg: number[]; time: number }[] = [];
    const sink = workletSink((msg, time) => sent.push({ msg, time }), clock);
    sink.send([0x91, 68, 72], 30.1);
    sink.send([0xb1, 120, 0], 30.0);
    const workletNow = 27.9;
    // the all-sound-off is due at the worklet's now (processed at once), the note 0.1 s after it
    expect(sent[1].time).toBeLessThanOrEqual(workletNow + 1e-9);
    expect(sent[0].time).toBeCloseTo(28.0, 9);
  });
});
