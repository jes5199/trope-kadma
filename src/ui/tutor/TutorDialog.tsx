// "Select a training option" (the toolbar's Tutor button), after shots/tutor/list-*.png: the six tutorials as radio
// buttons in two columns, then the chosen tutorial's listed lessons (the OPTIONs without DISPLAY="FALSE") as radio
// buttons in two column-major columns; Open / Cancel / Help. A double-click on a lesson opens it. Help opens the user
// guide at "Opening a tutorial" (M10). Escape cancels.
// CONFIRMED (R-TUTOR-DLG-KEEP, reference msg 50739): reopened, it shows the last tutorial and lesson selected
// (shots/gea/dlg-reopen-same-session.png); the first open shows NOTHING selected and no lessons
// (0-tutor-dialog-on-open.png). CONFIRMED (b5, reference msg 50921, sml-4d): picking a tutorial selects its first lesson,
// "Tips". DELIBERATE DIFFERENCE: Open with nothing selected does nothing here; the original crashes
// (OutOfBoundsException, sml-4b).
import { useEffect, useRef, useState } from 'preact/hooks';
import { dialogColumns, listedIndices, type TrainingSet } from '../../core/tutor/training';
import { openHelp } from '../help/bus';
import { HELP_TOPIC } from '../../core/help/guide';

type Props = {
  sets: TrainingSet[];
  initial: { set: number; idx: number } | null;
  onOpen(set: number, idx: number): void;
  onCancel(): void;
};


export function TutorDialog({ sets, initial, onOpen, onCancel }: Props) {
  const [set, setSet] = useState<number | null>(initial?.set ?? null);
  const listed = set === null ? [] : listedIndices(sets[set]);
  // a hidden page (10C) reopens on the listed lesson it belongs to ("Segol Phrases", dlg-reopen-same-session.png)
  const [idx, setIdx] = useState<number | null>(() => {
    if (!initial) return null;
    const own = listed.filter((i) => i <= initial.idx).pop();
    return own ?? listed[0] ?? null;
  });
  const open = () => { if (set !== null && idx !== null) onOpen(set, idx); };
  const pickSet = (s: number) => { setSet(s); setIdx(listedIndices(sets[s])[0] ?? 0); };
  const box = useRef<HTMLDivElement>(null);
  const cancel = useRef(onCancel);
  cancel.current = onCancel;
  useEffect(() => {
    const app = document.querySelector<HTMLElement>('.app');
    const outside = app ? (Array.from(app.children).filter((c) => !c.contains(box.current)) as HTMLElement[]) : [];
    for (const el of outside) el.inert = true;
    box.current?.querySelector<HTMLInputElement>('input[name="tt-lesson"]:checked')?.focus();
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); cancel.current(); } };
    document.addEventListener('keydown', key);
    return () => { for (const el of outside) el.inert = false; document.removeEventListener('keydown', key); };
  }, []);

  const [setL, setR] = dialogColumns(sets.map((s, i) => ({ s, i })));
  const [lessL, lessR] = dialogColumns(listed);
  const lessonRadio = (i: number) => (
    <label key={i} class="tt-radio" onDblClick={() => onOpen(set!, i)}>
      <input type="radio" name="tt-lesson" checked={idx === i} onChange={() => setIdx(i)} /> {sets[set!].lessons[i].name}
    </label>
  );
  return (
    <div class="tt-dialog-wrap">
      <div class="tt-dialog" role="dialog" aria-modal="true" aria-label="Select a training option" ref={box}>
        <div class="tt-titlebar">Select a training option</div>
        <fieldset class="tt-group">
          <legend>Select a type of tutorial</legend>
          <div class="tt-cols">
            {[setL, setR].map((col, c) => (
              <div class="tt-col" key={c}>
                {col.map(({ s, i }) => (
                  <label key={i} class="tt-radio">
                    <input type="radio" name="tt-set" checked={set === i} onChange={() => pickSet(i)} /> {s.name}
                  </label>
                ))}
              </div>
            ))}
          </div>
        </fieldset>
        <fieldset class="tt-group tt-lessons">
          <legend>Select a lesson</legend>
          <div class="tt-cols">
            <div class="tt-col">{lessL.map(lessonRadio)}</div>
            <div class="tt-col">{lessR.map(lessonRadio)}</div>
          </div>
        </fieldset>
        <div class="tt-buttons">
          <button type="button" onClick={open}>Open</button>
          <button type="button" onClick={onCancel}>Cancel</button>
          <button type="button" onClick={() => openHelp(HELP_TOPIC.tutor)}>Help</button>
        </div>
      </div>
    </div>
  );
}
