// owner request: on iPhone the reader must play through the ring/silent switch (src/mobile/audioSession.ts).
import { isIOS, preferPlayback, resetAudioSession, silentWavUri } from '../../src/mobile/audioSession';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Mobile/15E148 Safari/604.1';
const IPAD13 = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Safari/605.1.15';
const ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36';

const fakeAudio = () => {
  const made: { attrs: Record<string, string>; volume: number; muted: boolean; loop: boolean; src: string; played: number }[] = [];
  const make = () => {
    const a = { attrs: {} as Record<string, string>, volume: 1, muted: true, loop: true, src: '', played: 0,
      setAttribute(k: string, v: string) { a.attrs[k] = v; }, play() { a.played++; return Promise.resolve(); } };
    made.push(a);
    return a;
  };
  return { made, make };
};

describe('preferPlayback', () => {
  beforeEach(() => resetAudioSession());
  it('sets audioSession.type to playback when the API exists (and uses no fallback)', () => {
    const f = fakeAudio();
    const nav = { audioSession: { type: 'auto' }, userAgent: IPHONE, maxTouchPoints: 5 };
    expect(preferPlayback(nav, f.make)).toBe('session');
    expect(nav.audioSession.type).toBe('playback');
    expect(f.made).toHaveLength(0);
  });
  it('without the API on iOS: plays a silent, inline, unmuted audio element once', () => {
    const f = fakeAudio();
    const nav = { userAgent: IPHONE, maxTouchPoints: 5 };
    expect(preferPlayback(nav, f.make)).toBe('unlock');
    expect(preferPlayback(nav, f.make)).toBe('unlock');
    expect(f.made).toHaveLength(1);
    const a = f.made[0];
    expect([a.played, a.muted, a.loop, 'playsinline' in a.attrs, a.src.startsWith('data:audio/wav;base64,')]).toEqual([1, false, false, true, true]);
  });
  it('an iPad that says Macintosh counts as iOS; a desktop Mac and Android do not', () => {
    expect(isIOS(IPAD13, 5)).toBe(true);
    expect(isIOS(IPAD13, 0)).toBe(false);
    expect(isIOS(ANDROID, 5)).toBe(false);
    const f = fakeAudio();
    expect(preferPlayback({ userAgent: ANDROID, maxTouchPoints: 5 }, f.make)).toBe('none');
    expect(f.made).toHaveLength(0);
  });
  it('the silent WAV is a well-formed RIFF/WAVE of silence', () => {
    const bin = atob(silentWavUri().split(',')[1]);
    expect(bin.slice(0, 4) + bin.slice(8, 16)).toBe('RIFFWAVEfmt ');
    expect(bin.length).toBe(444);
    expect([...bin.slice(44)].every((c) => c.charCodeAt(0) === 0x80)).toBe(true);
  });
});
