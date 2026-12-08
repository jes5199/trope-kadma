// The tutor's first-open dialog, after shots/tutor/m591/blessing-melody-dialog.png: opening a blessing lesson whose
// TYPE has no melody style chosen yet sets the TYPE's default and says so in an information box with one OK button
// (core/melody/styles.ts tutorFirstOpenDialog: the notice, a blank line, the hint). Enter or Escape closes it too.
// Modal as ManageSections: the rest of the app is inert, Tab stays inside, focus returns to the opener on close, and
// Escape stops here (capture phase, stopImmediatePropagation) so no other Escape handler also acts on it.
import { useEffect, useRef } from 'preact/hooks';
import './tutor.css';

export function StyleSetDialog({ paragraphs, onOk }: { paragraphs: string[]; onOk(): void }) {
  const ok = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const done = useRef(onOk);
  done.current = onOk;
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const app = document.querySelector<HTMLElement>('.app');
    const outside = app ? Array.from(app.children).filter((c) => !c.contains(box.current)) as HTMLElement[] : [];
    for (const el of outside) el.inert = true;
    ok.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); done.current(); return; }
      if (e.key === 'Tab' && box.current) {
        const f = Array.from(box.current.querySelectorAll<HTMLElement>('button')).filter((x) => !x.hasAttribute('disabled'));
        if (f.length) {
          const i = f.indexOf(document.activeElement as HTMLElement);
          const n = e.shiftKey ? (i <= 0 ? f.length - 1 : i - 1) : (i === f.length - 1 ? 0 : i + 1);
          e.preventDefault(); f[n].focus();
        }
      }
    };
    document.addEventListener('keydown', key, true);
    return () => {
      document.removeEventListener('keydown', key, true);
      for (const el of outside) el.inert = false;
      opener?.focus?.();
    };
  }, []);
  return (
    <div class="tt-dialog-wrap">
      <div class="tt-msgbox" ref={box} role="alertdialog" aria-modal="true" aria-label="Melody style"
        aria-describedby="tt-style-dlg-text">
        <span class="tt-msgbox-icon" aria-hidden="true">i</span>
        <div class="tt-msgbox-body">
          <div id="tt-style-dlg-text">{paragraphs.map((t, i) => <p key={i}>{t}</p>)}</div>
          <div class="tt-buttons"><button type="button" ref={ok} onClick={onOk}>OK</button></div>
        </div>
      </div>
    </div>
  );
}
