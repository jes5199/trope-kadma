// The "Manage sections" modal (tt-nhw), opened by any tab's checkbox. Layout after the original's
// (shots/m4/m4-manage-sections-dialog.png): a caption, a tree of the option's sections with checkboxes, OK / Cancel /
// Help and the hint text on the right, "Check all boxes" / "Clear all boxes" under the tree. Double-click a section
// to jump to it; OK applies the ticks, Cancel (or Escape) discards them; Ctrl-C / Command-C copies the list.
import { useEffect, useRef, useState } from 'preact/hooks';
import { openHelp } from './help/bus';
import { HELP_TOPIC } from '../core/help/guide';
import { checkAll, clearAll, copyText, initialChecks, toggle, treeHeading, type SectionRow, type Ticks } from './sections';

type Props = {
  reading: string; option: string; rows: SectionRow[]; ticked: Ticks;
  onOk(t: Ticks): void; onCancel(): void; onJump(key: string): void;
};

export function ManageSections({ reading, option, rows, ticked, onOk, onCancel, onJump }: Props) {
  const [checks, setChecks] = useState<Ticks>(() => initialChecks(rows, ticked));
  const [open, setOpen] = useState(true);
  const heading = treeHeading(reading, option);
  const text = useRef('');
  text.current = copyText(heading, rows, checks);
  const okRef = useRef<HTMLButtonElement>(null);
  const cancel = useRef(onCancel);
  cancel.current = onCancel;

  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Modal (review of m4-controls): the rest of the app is inert while open, Tab cycles inside, and focus returns
    // to whatever opened the dialog when it closes.
    const opener = document.activeElement as HTMLElement | null;
    const app = document.querySelector<HTMLElement>('.app');
    const outside = app ? Array.from(app.children).filter((c) => !c.contains(box.current)) as HTMLElement[] : [];
    for (const el of outside) el.inert = true;
    okRef.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); cancel.current(); return; }
      if (e.key === 'Tab' && box.current) {
        const f = Array.from(box.current.querySelectorAll<HTMLElement>('button, input')).filter((x) => !x.hasAttribute('disabled'));
        if (f.length) {
          const i = f.indexOf(document.activeElement as HTMLElement);
          const n = e.shiftKey ? (i <= 0 ? f.length - 1 : i - 1) : (i === f.length - 1 ? 0 : i + 1);
          e.preventDefault(); f[n].focus();
        }
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c' && !String(window.getSelection() ?? '')) {
        e.preventDefault();
        void navigator.clipboard?.writeText(text.current).catch(() => {});
      }
    };
    const copy = (e: ClipboardEvent) => {
      if (String(window.getSelection() ?? '')) return;
      e.clipboardData?.setData('text/plain', text.current);
      e.preventDefault();
    };
    document.addEventListener('keydown', key);
    document.addEventListener('copy', copy);
    return () => {
      document.removeEventListener('keydown', key); document.removeEventListener('copy', copy);
      for (const el of outside) el.inert = false;
      opener?.focus?.();
    };
  }, []);

  return (
    <div class="scrim ms-scrim">
      <div class="ms" ref={box} role="dialog" aria-modal="true" aria-labelledby="ms-title">
        <div class="ms-title" id="ms-title">Manage sections</div>
        <div class="ms-body">
          <div class="ms-left">
            <div class="ms-caption">Doubleclick to jump to a section:</div>
            <div class="ms-tree" role="tree" aria-label={heading}>
              <div class="ms-root" role="treeitem" aria-expanded={open}>
                <button type="button" class="ms-twisty" aria-label={open ? 'Collapse' : 'Expand'} onClick={() => setOpen(!open)}>{open ? '−' : '+'}</button>
                <span class="ms-folder" aria-hidden="true" />
                <span class="ms-head">{heading}</span>
              </div>
              {open && (
                <ul class="ms-list" role="group">
                  {rows.map((r) => (
                    <li key={r.key} role="treeitem" aria-selected={false} class="ms-item" data-key={r.key} onDblClick={() => onJump(r.key)}>
                      <label>
                        <input type="checkbox" checked={checks[r.key]} onChange={() => setChecks((c) => toggle(c, r.key))} />
                        <span>{r.label}</span>
                      </label>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div class="ms-bottom">
              <button type="button" class="ms-btn" onClick={() => setChecks(checkAll)}>Check all boxes</button>
              <button type="button" class="ms-btn" onClick={() => setChecks(clearAll)}>Clear all boxes</button>
            </div>
          </div>
          <div class="ms-right">
            <button type="button" class="ms-btn" ref={okRef} onClick={() => onOk(checks)}>OK</button>
            <button type="button" class="ms-btn" onClick={onCancel}>Cancel</button>
            <button type="button" class="ms-btn" onClick={() => openHelp(HELP_TOPIC.manage)}>Help</button>
            <p>Hide sections by unchecking the box next to the section you want to hide.</p>
            <p>Use this to hide sections you don't want printed.</p>
            <p>Press Ctrl-C or Command-C to copy list to clipboard.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
