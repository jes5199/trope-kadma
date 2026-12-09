// The phone's media controls (the lock screen, Control Center, headphone and AirPods buttons) drive the chant, through
// the Media Session API (jes 2026-12-08: "respect media pause play events from the phone in the browser").
//   play          -> resume: Play from the cursor (a pause leaves the cursor on the word being sung)
//   pause         -> stop, the cursor on the word being sung, so play resumes there
//   stop          -> stop
//   previoustrack -> the previous verse (in the shown tab; from its first verse, the previous tab's last verse)
//   nexttrack     -> the next verse (from the tab's last verse, the next tab's first); playing, the chant goes on there
// seekbackward / seekforward / seekto are not offered: the chant is spoken in one call with no timeline to seek in (the
// player knows words, not seconds), and the verse steps already move through it.
// The pure parts (the verse steps, the playback state) are tested in tests/unit/mobile-media-session.test.ts; App.tsx
// wires them to the player.

export const MEDIA_ACTIONS = ['play', 'pause', 'stop', 'previoustrack', 'nexttrack'] as const;
export type MediaAction = (typeof MEDIA_ACTIONS)[number];

/** A place in the reading: a tab and a word key `${verse}.${word}` in it (null: the tab's start). */
export type Spot = { tab: string; key: string | null };

const verseOf = (key: string) => Number(key.split('.')[0]);

/** The first word of each verse of a tab's word order (tabWords' `order`, reading order), in order. */
export function verseStarts(order: readonly string[]): string[] {
  const out: string[] = [];
  let last = NaN;
  for (const k of order) { const v = verseOf(k); if (v !== last) { out.push(k); last = v; } }
  return out;
}

/** The verse step a track button makes from `at` (the sung word, else the cursor, else the tab's start) through the
 *  tabs `tabKeys` (in order), each tab's words given by `orderOf`. Next: the next verse's first word; from the tab's last
 *  verse, the next tab's first; null at the reading's end. Previous: the previous verse's first word; from the tab's first
 *  verse, the previous tab's last verse; at the reading's first verse, its start again. */
export function stepVerse(dir: 1 | -1, at: Spot, tabKeys: readonly string[], orderOf: (tab: string) => readonly string[]): Spot | null {
  const starts = verseStarts(orderOf(at.tab));
  const cur = at.key !== null ? verseOf(at.key) : (starts.length ? verseOf(starts[0]) : 0);
  const ti = tabKeys.indexOf(at.tab);
  if (dir === 1) {
    const next = starts.find((k) => verseOf(k) > cur);
    if (next) return { tab: at.tab, key: next };
    const nt = ti >= 0 ? tabKeys[ti + 1] : undefined;
    return nt === undefined ? null : { tab: nt, key: verseStarts(orderOf(nt))[0] ?? null };
  }
  const prev = starts.filter((k) => verseOf(k) < cur).pop();
  if (prev) return { tab: at.tab, key: prev };
  const pt = ti > 0 ? tabKeys[ti - 1] : undefined;
  if (pt === undefined) return { tab: at.tab, key: starts[0] ?? null };
  return { tab: pt, key: verseStarts(orderOf(pt)).pop() ?? null };
}

/** navigator.mediaSession.playbackState for the player: chanting (or about to), 'playing'; stopped by a pause, 'paused'
 *  (the lock screen keeps its play button); otherwise 'none'. */
export function playbackStateFor(play: string, paused: boolean): MediaSessionPlaybackState {
  return play !== 'idle' ? 'playing' : paused ? 'paused' : 'none';
}

/** The Now Playing artwork: the app's icons (scripts/render-icons.ts). */
export const ARTWORK: MediaImage[] = [96, 192, 512].map((px) => ({ src: `/img/icon-${px}.png`, sizes: `${px}x${px}`, type: 'image/png' }));

type Session = Pick<MediaSession, 'setActionHandler'>;

/** Set a handler for each action (some browsers refuse some actions: each is tried alone). Returns the actions set and
 *  a function that clears them. */
export function setHandlers(ms: Session, handlers: Partial<Record<MediaAction, () => void>>): { set: MediaAction[]; clear: () => void } {
  const set: MediaAction[] = [];
  for (const a of MEDIA_ACTIONS) {
    const h = handlers[a];
    if (!h) continue;
    try { ms.setActionHandler(a, () => h()); set.push(a); } catch { /* not supported here */ }
  }
  return { set, clear: () => { for (const a of set) { try { ms.setActionHandler(a, null); } catch { /* ignore */ } } } };
}

/** A 1 s, 8 kHz, 8-bit mono WAV of silence, as a data: URI. */
export function silentLoopUri(seconds = 1): string {
  const n = Math.round(8000 * seconds);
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

type MediaEl = Pick<HTMLAudioElement, 'play' | 'pause' | 'setAttribute' | 'loop' | 'src' | 'paused'>;

/**
 * Why a silent <audio> plays alongside the chant: the chant is Web Audio (the DECtalk worker's samples through an
 * AudioContext), and iOS Safari shows a page in Now Playing (the lock screen, Control Center) and routes the headphone /
 * AirPods buttons to its Media Session only while an HTMLMediaElement is playing; Web Audio alone is not "media
 * playback" there. The common workaround: loop a silent clip in an <audio> element while the chant plays, and pause it
 * with the chant. It is played inside the Play gesture (start(): iOS lets an element play only from a gesture the first
 * time). It does not change the silent-switch fix (audioSession.ts preferPlayback): a media element plays in the playback
 * category anyway, the same one preferPlayback asks for. Elsewhere it is harmless (it is silence).
 */
export function nowPlayingKeeper(make: () => MediaEl = () => new Audio()): { play(): void; pause(): void } {
  let el: MediaEl | null = null;
  return {
    play() {
      try {
        if (!el) { el = make(); el.setAttribute('playsinline', ''); el.loop = true; el.src = silentLoopUri(); }
        if (!el.paused) return;
        const p = el.play();
        if (p && typeof p.catch === 'function') p.catch(() => { /* refused or interrupted (a pause before it started) */ });
      } catch { /* no media element here */ }
    },
    pause() { try { if (el && !el.paused) el.pause(); } catch { /* ignore */ } },
  };
}
