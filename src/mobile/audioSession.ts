// iOS Safari's Web Audio follows the ring/silent switch (owner request: the reader was silent until Do Not Disturb / the
// silent switch was turned off) unless the page asks for playback. Called inside the Play gesture, before any audio:
// - Safari 17+: navigator.audioSession.type = 'playback' (the Audio Session API).
// - Older iOS/iPadOS (no audioSession): the known "silent audio unlock": an <audio> element playing a tiny silent WAV in
//   the same gesture moves the page's session to the playback category, which Web Audio then shares.
// Elsewhere nothing is done. UNVERIFIED on a real device here (the silent switch cannot be emulated).

/** A 0.05 s, 8 kHz, 8-bit mono WAV of silence (400 samples at 0x80). */
export function silentWavUri(): string {
  const n = 400;
  const b = new Uint8Array(44 + n);
  const dv = new DataView(b.buffer);
  const str = (o: number, s: string) => { for (let i = 0; i < s.length; i++) b[o + i] = s.charCodeAt(i); };
  str(0, 'RIFF'); dv.setUint32(4, 36 + n, true); str(8, 'WAVE'); str(12, 'fmt ');
  dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true); dv.setUint32(24, 8000, true);
  dv.setUint32(28, 8000, true); dv.setUint16(32, 1, true); dv.setUint16(34, 8, true); str(36, 'data'); dv.setUint32(40, n, true);
  b.fill(0x80, 44);
  let bin = '';
  for (const x of b) bin += String.fromCharCode(x);
  return `data:audio/wav;base64,${btoa(bin)}`;
}

/** iPhone, iPod, or an iPad (iPadOS 13+ says "Macintosh" but has touch). */
export function isIOS(ua: string, maxTouchPoints: number): boolean {
  return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && maxTouchPoints > 1);
}

type Nav = { audioSession?: { type: string }; userAgent: string; maxTouchPoints?: number };
type AudioLike = { play(): Promise<void> | void; setAttribute(k: string, v: string): void; volume: number; muted: boolean; loop: boolean; src: string };

let unlocked = false;
/** For tests: forget that the fallback ran. */
export const resetAudioSession = () => { unlocked = false; };

/** Ask for the playback audio session (see the head of this file). Returns what it did. */
export function preferPlayback(nav: Nav = navigator as unknown as Nav, makeAudio: () => AudioLike = () => new Audio() as unknown as AudioLike):
  'session' | 'unlock' | 'none' {
  if (nav.audioSession) {
    try { nav.audioSession.type = 'playback'; } catch { /* refused: nothing more to do */ }
    return 'session';
  }
  if (!isIOS(nav.userAgent, nav.maxTouchPoints ?? 0)) return 'none';
  if (unlocked) return 'unlock';
  unlocked = true;
  try {
    const a = makeAudio();
    a.setAttribute('playsinline', '');
    a.loop = false;
    a.muted = false;
    a.volume = 0.01;
    a.src = silentWavUri();
    const p = a.play();
    if (p && typeof p.catch === 'function') p.catch(() => { unlocked = false; });
  } catch { unlocked = false; }
  return 'unlock';
}
