// "TropeTrainer(tm) Recently opened readings and tutorials" (tt-ymn, tt-h5l; reference msg 50706, shots/m704/1a, 1b, 1g):
// the toolbar's Recent button, Select reading's "Reopen recent", and startup open it. Open new reading / Open new
// tutorial / Open calendar along the top; the two lists ("Open recent reading", "Open recent tutorial"), each with Open
// and Delete (greyed until an entry is selected); Cancel and Help at the bottom. Modal as ManageSections is.
// UNVERIFIED (R-RECENT-KEYS): a double-click or Enter on an entry opens it; Open with nothing selected does nothing (the
// shots show Open enabled on an empty list).
import { useEffect, useRef, useState } from 'preact/hooks';
import { openHelp } from './help/bus';
import { HELP_TOPIC } from '../core/help/guide';
import type { RecentLists } from './recent';

type Props = {
  lists: RecentLists;
  onNewReading(): void; onNewTutorial(): void; onCalendar(): void;
  onOpenReading(i: number): void; onOpenTutorial(i: number): void;
  onDeleteReading(i: number): void; onDeleteTutorial(i: number): void;
  onCancel(): void;
};

const FOCUSABLE = 'button, [tabindex="0"]';

function RecentList({ id, caption, labels, onOpen, onDelete }: {
  id: string; caption: string; labels: string[]; onOpen(i: number): void; onDelete(i: number): void;
}) {
  const [at, setAt] = useState(-1);
  const sel = at >= 0 && at < labels.length ? at : -1;
  const open = () => { if (sel >= 0) onOpen(sel); };
  const del = () => { if (sel < 0) return; onDelete(sel); setAt(-1); };
  const keys = (e: KeyboardEvent) => {
    if (e.key === 'Enter') { e.preventDefault(); open(); return; }
    if (!labels.length) return;
    const n = e.key === 'ArrowDown' ? Math.min(labels.length - 1, sel + 1) : e.key === 'ArrowUp' ? Math.max(0, sel - 1)
      : e.key === 'Home' ? 0 : e.key === 'End' ? labels.length - 1 : null;
    if (n === null) return;
    e.preventDefault(); e.stopPropagation(); setAt(n);
  };
  return (
    <div class="rc-group" data-list={id}>
      <div class="rc-cap" id={`rc-cap-${id}`}>{caption}</div>
      <div class="rc-row">
        <div class="rc-list" role="listbox" tabIndex={0} aria-labelledby={`rc-cap-${id}`}
          aria-activedescendant={sel >= 0 ? `rc-${id}-${sel}` : undefined} onKeyDown={keys}>
          {labels.map((l, i) => (
            <div key={`${i}:${l}`} id={`rc-${id}-${i}`} role="option" aria-selected={i === sel} class={`rc-item${i === sel ? ' on' : ''}`}
              onClick={() => setAt(i)} onDblClick={() => onOpen(i)}>{l}</div>
          ))}
        </div>
        <div class="rc-side">
          <button type="button" class="rc-btn rc-open" onClick={open}>Open</button>
          <button type="button" class="rc-btn rc-delete" disabled={sel < 0} onClick={del}>Delete</button>
        </div>
      </div>
    </div>
  );
}

export function RecentDialog({ lists, onNewReading, onNewTutorial, onCalendar, onOpenReading, onOpenTutorial,
  onDeleteReading, onDeleteTutorial, onCancel }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const cancel = useRef(onCancel);
  cancel.current = onCancel;
  useEffect(() => {
    // Modal (the ManageSections pattern): the rest of the app inert, Tab kept inside, Escape cancels, focus back to the opener.
    const opener = document.activeElement as HTMLElement | null;
    const app = document.querySelector<HTMLElement>('.app');
    const outside = app ? Array.from(app.children).filter((c) => !c.contains(box.current)) as HTMLElement[] : [];
    for (const el of outside) el.inert = true;
    box.current?.querySelector<HTMLElement>('.rc-list')?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); cancel.current(); return; }
      if (e.key === 'Tab' && box.current) {
        const f = Array.from(box.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((x) => !x.hasAttribute('disabled'));
        if (f.length) {
          const i = f.indexOf(document.activeElement as HTMLElement);
          const n = e.shiftKey ? (i <= 0 ? f.length - 1 : i - 1) : (i === f.length - 1 ? 0 : i + 1);
          e.preventDefault(); f[n].focus();
        }
      }
    };
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('keydown', key);
      for (const el of outside) el.inert = false;
      if (opener && document.contains(opener)) opener.focus?.();
    };
  }, []);

  return (
    <div class="scrim rc-scrim">
      <div class="rc" ref={box} role="dialog" aria-modal="true" aria-labelledby="rc-title">
        <div class="rc-title" id="rc-title">TropeTrainer(tm) Recently opened readings and tutorials</div>
        <div class="rc-body">
          <div class="rc-top">
            <button type="button" class="rc-btn" onClick={onNewReading}>Open new reading</button>
            <button type="button" class="rc-btn" onClick={onNewTutorial}>Open new tutorial</button>
            <button type="button" class="rc-btn" onClick={onCalendar}>Open calendar</button>
          </div>
          <RecentList id="reading" caption="Open recent reading" labels={lists.readings.map((r) => r.label)}
            onOpen={onOpenReading} onDelete={onDeleteReading} />
          <RecentList id="tutorial" caption="Open recent tutorial" labels={lists.tutorials.map((t) => t.label)}
            onOpen={onOpenTutorial} onDelete={onDeleteTutorial} />
          <div class="rc-bottom">
            <button type="button" class="rc-btn" onClick={onCancel}>Cancel</button>
            <button type="button" class="rc-btn" onClick={() => openHelp(HELP_TOPIC.recent)}>Help</button>
          </div>
        </div>
      </div>
    </div>
  );
}
