// The toolbar's "Tutor" button and the What you hear panel's "Melody Help ▾" ask App to open their windows through
// this bus, so Toolbar.tsx and HearPanel.tsx need one line each (they are being reworked on another branch).
type Kind = 'tutor' | 'melodyHelp';
const listeners = new Set<(k: Kind) => void>();

export const openTutor = () => listeners.forEach((f) => f('tutor'));
export const openMelodyHelp = () => listeners.forEach((f) => f('melodyHelp'));

/** Subscribe (App); returns the unsubscribe. */
export function onOpen(f: (k: Kind) => void): () => void {
  listeners.add(f);
  return () => { listeners.delete(f); };
}
