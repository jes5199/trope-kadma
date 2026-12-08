// The original's media files (bead tt-34f; tt-handoff/data/media/, its README.txt): the Tutor icon
// (TropeTrainer6 Resources/Tutorial.bmp, 16x16, black on white, with a mask that is the same picture), the Tutor's
// control bitmaps (media/controls/, tutor/controls.ts; bead tt-drx) and Wav/Intro.mas (a plain RIFF WAV under a .mas
// extension: PCM 16-bit mono 11025 Hz, 23.64 s of speech). The repo is private: these are the original's content.
// Served under /content/media/ by lower-case name (dev: tools/content-plugin.ts caseFold; build:
// tools/static-assets-plugin.ts copies exactly these files).

import { VOICE_ATT, clampVoice } from '../core/speak/speed';

/** The toolbar's Tutor icon: shots/main-window-default-size-breisheet.png and shots/tutor/torah-1-etnachta-lesson.png
 *  show Tutorial.bmp (a teacher with a pointer and a board) on the Tutor button. */
export const TUTOR_ICON_URL = '/content/media/tutor-icons/tutorial.bmp';
// TutorialNote.bmp / TutorialNoteMasky.bmp (the teacher pointing at a note) are NOT shipped: the original never opens
// them (reference msg 50739, a Wine file trace of startup and the Tutor; bead tt-drx).

/** The spoken introduction. The original never opens it at startup or in the Tutor (reference msg 50739, Wine file trace;
 *  torah-introduction.png: the Introduction lesson is text only). Its folder's WavReadMe.txt says "needed for iTunes
 *  exports", but the original's export tree has no Intro track (b7 6-4lj-*: "Exporting 146 tracks" for B'reisheet:
 *  Shabbat, the verse count). The Export dialog's "Add intro (port only)" puts it first in a download: OURS (tt-4lj). */
export const INTRO_URL = '/content/media/intro.mas';

/** Every media URL the app asks for, or keeps for the export (the build test checks each exists in dist). */
export const MEDIA_URLS = [TUTOR_ICON_URL, INTRO_URL] as const;

/** Intro.mas as bytes (decoded by the AudioContext, so its .mas extension and served type do not matter). Start the
 *  fetch inside the click, with ChantPlayer.prime(); ChantPlayer.playClip plays it (src/ui/clip.ts). */
export async function fetchIntro(fetcher: typeof fetch = fetch): Promise<ArrayBuffer> {
  let r: Response;
  try { r = await fetcher(INTRO_URL); } catch (e) { throw new Error(`Could not reach ${INTRO_URL}: ${(e as Error).message}`); }
  if (!r.ok) throw new Error(`${INTRO_URL} returned ${r.status} ${r.statusText}`);
  return r.arrayBuffer();
}

/**
 * The intro's gain for the toolbar's Voice position (0..6). The voice bus is at unity (volume.ts: the chant's Voice
 * level is DECtalk's `[:volume att NN]` in the string), so the clip takes the same attenuation as its own gain:
 * att 0 is silence, each 10 below 99 about -3 dB (core/speak/speed.ts VOICE_ATT). UNVERIFIED: whether the original
 * applies the Voice row to this file at all.
 */
export function introGain(voicePosition: number): number {
  const att = VOICE_ATT[clampVoice(voicePosition)];
  return att === 0 ? 0 : 10 ** (((att - 99) * 0.3) / 20);
}

