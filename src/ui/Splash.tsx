// The start-up About box (b7 1-splash-masked.png, reference msg 51002). Observed: on 3 cold launches the original shows a
// window "TropeTrainer(tm) software: About" (its About box) 3.4-4.9 s after the exe starts, gone 6-7 s later when the
// main window and the Recently-opened dialog appear; a click, Escape or Return sent to it do not dismiss it.
// Ours, an UNVERIFIED adaptation for a web page: our own About box's content (AboutCredits: no serial, no "registered
// to", no vendor branding), shown at start and closed at the later of SPLASH_MIN_MS and the content being loaded
// (`ready`), never by input. It does not block the page: clicks go through it (pointer-events: none), and it takes no
// focus. "Show the About box at start" (What you see, on by default; OURS) turns it off.
import { useEffect, useRef, useState } from 'preact/hooks';
import { AboutCredits } from './AboutBox';
import type { Prefs } from './store';
import './tutor/tutor.css';

/** How long it stays at least (the original's ~7 s). */
export const SPLASH_MIN_MS = 7000;

/** Whether to show it: the pref; never with `?nosplash`; not under automation (E2E scripts: navigator.webdriver)
 *  unless `?splash` asks for it. */
export function splashWanted(prefs: Pick<Prefs, 'showSplash'>, search: string, automated: boolean): boolean {
  const q = new URLSearchParams(search);
  if (!prefs.showSplash || q.has('nosplash')) return false;
  return !automated || q.has('splash');
}

export function Splash({ ready, onDone }: { ready: boolean; onDone(): void }) {
  const [timeUp, setTimeUp] = useState(false);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => { const t = setTimeout(() => setTimeUp(true), SPLASH_MIN_MS); return () => clearTimeout(t); }, []);
  useEffect(() => { if (timeUp && ready) done.current(); }, [timeUp, ready]);
  return (
    <div class="tt-dialog-wrap tt-splash-wrap" style={{ pointerEvents: 'none', background: 'none' }} aria-hidden="true">
      <div class="tt-melhelp tt-about tt-splash">
        <div class="tt-titlebar">About</div>
        <div class="tt-melhelp-list"><AboutCredits /></div>
      </div>
    </div>
  );
}
