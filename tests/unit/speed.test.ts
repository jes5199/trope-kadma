// The Speed and Voice volume position tables (src/core/speak/speed.ts). The values are gated byte for byte against the
// original's captures in tests/corpus/speak-speed.test.ts; this pins the tables themselves and the clamping.
import { DEFAULT_SPEED, DEFAULT_VOICE, SPEED_BPM, SPEED_POSITIONS, SPEED_RATE, VOICE_ATT, VOICE_POSITIONS,
  clampSpeed, clampVoice, playbackOpts } from '../../src/core/speak/speed';
import { DEFAULT_BPM, dur2ms } from '../../src/core/melody/duration';
import { CAPTURE_207, speakHeader } from '../../src/core/speak/generate';

it('Speed: 14 positions, default 4 = bpm 46, rate 97 (the default capture)', () => {
  expect(SPEED_POSITIONS).toBe(14);
  expect(SPEED_BPM).toEqual([18, 22, 29, 38, 46, 54, 61, 78, 83, 90, 122, 155, 180, 216]);
  expect(SPEED_RATE).toEqual([90, 90, 90, 90, 97, 105, 120, 135, 145, 150, 150, 150, 150, 200]);
  expect(SPEED_BPM[DEFAULT_SPEED]).toBe(DEFAULT_BPM);
  expect(playbackOpts(DEFAULT_SPEED, DEFAULT_VOICE)).toEqual({ bpm: 46, rate: 97, att: 70 });
});
it('Speed: tempo strictly rises with the position; the rate never falls', () => {
  for (let i = 1; i < SPEED_POSITIONS; i++) {
    expect(SPEED_BPM[i]).toBeGreaterThan(SPEED_BPM[i - 1]);
    expect(SPEED_RATE[i]).toBeGreaterThanOrEqual(SPEED_RATE[i - 1]);
  }
});
it('Speed: the eighth note at each position is the capture\'s (833 … 69 ms)', () =>
  expect(SPEED_BPM.map((b) => dur2ms('e', b))).toEqual([833, 682, 517, 395, 326, 278, 246, 192, 181, 167, 123, 97, 83, 69]));
it('Voice volume: 7 positions, default 3 = att 70; att 00 … 99', () => {
  expect(VOICE_POSITIONS).toBe(7);
  expect(VOICE_ATT).toEqual([0, 50, 60, 70, 80, 90, 99]);
  expect(VOICE_ATT[DEFAULT_VOICE]).toBe(70);
});
it('positions clamp and round; a non-number is the default', () => {
  expect([clampSpeed(-1), clampSpeed(99), clampSpeed(2.4), clampSpeed(Number.NaN)]).toEqual([0, 13, 2, 4]);
  expect([clampVoice(-1), clampVoice(99), clampVoice(4.6), clampVoice(Number.NaN)]).toEqual([0, 6, 5, 3]);
  expect(playbackOpts(99, -5)).toEqual({ bpm: 216, rate: 200, att: 0 });
});
it('the header carries rate and a two-digit att; the defaults are the 207 capture\'s', () => {
  expect(speakHeader(CAPTURE_207)).toContain('[:volume att 70] [:rate 97]');
  expect(speakHeader({ ...CAPTURE_207, ...playbackOpts(0, 0) })).toContain('[:volume att 00] [:rate 90]');
  expect(speakHeader({ ...CAPTURE_207, ...playbackOpts(13, 6) })).toContain('[:volume att 99] [:rate 200]');
});
