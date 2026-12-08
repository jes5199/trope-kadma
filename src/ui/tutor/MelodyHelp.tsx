// "Melody descriptions" (the What you hear panel's "Melody Help ▾"), after shots/melodyhelp/*.png: one scrolling text
// box with an entry per melody of the current reading type ("NAME: description", core/melody/melodyHelp.ts), and a
// Close button. Escape closes it too.
import { useEffect, useRef } from 'preact/hooks';
import type { MelodyHelpEntry } from '../../core/melody/melodyHelp';
import './tutor.css';

export function MelodyHelp({ entries, onClose }: { entries: MelodyHelpEntry[]; onClose(): void }) {
  const close = useRef<HTMLButtonElement>(null);
  const done = useRef(onClose);
  done.current = onClose;
  useEffect(() => {
    close.current?.focus();
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); done.current(); } };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, []);
  return (
    <div class="tt-dialog-wrap">
      <div class="tt-melhelp" role="dialog" aria-modal="true" aria-label="Melody descriptions">
        <div class="tt-titlebar">Melody descriptions</div>
        <div class="tt-melhelp-list" tabIndex={0}>
          {entries.map((e, i) => <p key={i} class="tt-melhelp-entry">{e.text}</p>)}
        </div>
        <div class="tt-buttons">
          <button type="button" ref={close} onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}
