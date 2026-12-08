// The open/close behaviour of the toolbar's drop-down panels ("What you hear", "What you see"; HearPanel.tsx header).
// It opens from its toolbar button (pointer over it, or a click / Enter) and closes when the pointer leaves the
// button-plus-panel area, on a press outside it, or on Escape (focus then returns to the button). While a native
// drop-down list of the panel is open, leaving does not close the panel; the choice then closes it if the pointer is
// outside. Touch: a tap fires pointerleave after pointerup, so touch leaves are ignored; the button toggles the panel
// and a tap outside closes it.
// "Don't auto-popup this or audio windows" (the What you see panel; `hover` false): the pointer over the button does not
// open the panel and a click on the button toggles it; leaving the area still closes it, as do a press outside and
// Escape (reference shots shots/6nr/9a-9d, bead tt-6nr).
import { useEffect, useRef, useState } from 'preact/hooks';

/** Handlers that track whether a drop-down's native list is open. */
export type ListProps = { onPointerDown(): void; onBlur(): void; onKeyDown(e: KeyboardEvent): void; onChange(): void };

export function useDropPanel(disabled: boolean, hover = true) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  /** the (mouse/pen) pointer is over the button-plus-panel area */
  const inside = useRef(false);
  /** one of the panel's drop-downs has its native list open (it may hang outside the area) */
  const listOpen = useRef(false);
  /** the pointer type of the last press on the button: a touch tap toggles, a mouse click only opens */
  const btnPointer = useRef('');
  const closeIfOut = () => { if (!inside.current && !listOpen.current) setOpen(false); };
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      listOpen.current = false;
      setOpen(false);
      btn.current?.focus();
    };
    const down = (e: PointerEvent) => { if (!wrap.current?.contains(e.target as Node)) { listOpen.current = false; setOpen(false); } };
    document.addEventListener('keydown', key);
    document.addEventListener('pointerdown', down);
    return () => { document.removeEventListener('keydown', key); document.removeEventListener('pointerdown', down); };
  }, [open]);
  useEffect(() => { if (disabled) setOpen(false); }, [disabled]);

  const lp: ListProps = {
    onPointerDown: () => { listOpen.current = true; },
    onBlur: () => { listOpen.current = false; },
    onKeyDown: (e) => { if (e.key === 'Escape') listOpen.current = false; },
    // A choice from a list that was opened with the pointer: close if the pointer is no longer over the area. A
    // keyboard choice leaves the panel open (the pointer may be anywhere); leaving the area later closes it.
    onChange: () => {
      const wasOpen = listOpen.current;
      listOpen.current = false;
      if (wasOpen) setTimeout(closeIfOut, 0);
    },
  };
  const wrapProps = {
    ref: wrap,
    onPointerEnter: (e: PointerEvent) => { inside.current = true; if (hover && e.pointerType !== 'touch' && !disabled) setOpen(true); },
    onPointerLeave: (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      inside.current = false;
      closeIfOut();
    },
    onFocusOut: (e: FocusEvent) => {
      if (wrap.current?.contains(e.relatedTarget as Node | null)) return;
      listOpen.current = false;
      setTimeout(closeIfOut, 0);
    },
  };
  const btnProps = {
    ref: btn,
    onPointerDown: (e: PointerEvent) => { btnPointer.current = e.pointerType; },
    onClick: () => { setOpen(btnPointer.current === 'touch' || !hover ? !open : true); btnPointer.current = ''; },
  };
  return { open, setOpen, lp, wrapProps, btnProps };
}
