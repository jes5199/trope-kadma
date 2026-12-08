// The printout (tt-10f): a print-only layout of the sections ticked in Manage sections, laid out off screen at the
// page's printable width, then window.print(). @media print (styles.css) shows only this; its @page rule carries the
// margins and orientation. Print Hebrew: each section as the reading pane draws it (the See prefs, English if shown),
// scaled by the print font size, the trope group backgrounds at the dialog's saturation. Print Music: each section's
// staff. "Whatever display mode you select will appear in the printout" (user's guide, Printing-TT6.html).
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { ReadingsDb, ReadingRow } from '../core/readings';
import type { Part, SedrotOption, SedrotReading } from '../core/catalog/sedrot';
import type { StaffItem } from '../core/staff/model';
import type { StaffDecor } from '../core/staff/decor';
import { ReadingView } from './ReadingView';
import { Staff } from './Staff';
import type { MarkStore } from './markStore';
import type { Prefs } from './store';
import { DEFAULT_PRINT, MUSIC_PAGE, measureKeeps, pageCss, paginate, printArea, printSee, wantsBlank } from './print';
import type { PrintKind } from './PrintOptions';
import { wordGap } from '../core/staff/layout';

export type PrintStaff = { items: StaffItem[]; rows: ReadingRow[]; decor: StaffDecor } | { error: string } | null;

declare global {
  interface Window { __printJob?: { kind: PrintKind; sections: string[]; pages: number; blank: boolean; width: number } }
}

type Props = {
  kind: PrintKind;
  parts: Part[];
  db: ReadingsDb;
  reading: SedrotReading;
  option: SedrotOption;
  prefs: Prefs;
  staffOf(p: Part): PrintStaff;
  mark: MarkStore;
  onDone(): void;
};

const noop = () => {};
/** Layout settles: the fonts, the column fit (layout effects, then a refit when the fonts are ready), the staff's width. */
const settle = async () => {
  await document.fonts?.ready;
  for (let i = 0; i < 3; i++) await new Promise((r) => requestAnimationFrame(() => r(null)));
  await new Promise((r) => setTimeout(r, 200));
};

export function PrintView({ kind, parts, db, reading, option, prefs, staffOf, mark, onDone }: Props) {
  const pp = kind === 'hebrew' ? prefs.print : DEFAULT_PRINT;
  const area = printArea(pp);
  const see = printSee(prefs, kind === 'hebrew' ? prefs.print.fontScale : 1);
  const root = useRef<HTMLDivElement>(null);
  const [blank, setBlank] = useState<boolean | null>(null);
  const done = useRef(onDone);
  done.current = onDone;

  useLayoutEffect(() => {
    document.body.classList.add('printing');
    return () => document.body.classList.remove('printing');
  }, []);
  useEffect(() => {
    let live = true;
    void settle().then(() => {
      if (!live || !root.current) return;
      // Measured (tt-6cy): the staff systems are kept whole (styles.css), so they are paginated as laid out.
      const keeps = kind === 'music' ? measureKeeps(root.current, '.system') : [];
      const pages = paginate(root.current.scrollHeight, area.h, keeps);
      const b = wantsBlank(prefs.print, pages);
      window.__printJob = { kind, sections: parts.map((p) => p.key), pages, blank: b, width: area.w };
      setBlank(b);
    });
    return () => { live = false; };
  }, []);
  useEffect(() => {
    if (blank === null) return;
    const after = () => done.current();
    window.addEventListener('afterprint', after, { once: true });
    window.print();
    return () => window.removeEventListener('afterprint', after);
  }, [blank]);

  return (
    <div class={`print-root print-${kind}`} ref={root} style={{ width: `${area.w}px` }} aria-hidden="true">
      <style>{kind === 'hebrew' ? pageCss(prefs.print) : MUSIC_PAGE}</style>
      {parts.map((p) => {
        if (kind === 'hebrew') {
          return (
            <section class="print-section" key={p.key} data-section={p.key}>
              <ReadingView db={db} reading={reading} option={option} part={p} prefs={see} selected={null} onSelect={noop}
                bgSat={prefs.print.saturation} />
            </section>
          );
        }
        const s = staffOf(p);
        return (
          <section class="print-section" key={p.key} data-section={p.key}>
            <h2 class="print-label">{reading.title ?? `${reading.name}: ${option.name}`}: {p.label}</h2>
            {!s && <p>The melody is not loaded.</p>}
            {s && 'error' in s && <p>The staff could not be built: {s.error}</p>}
            {s && 'items' in s && <Staff items={s.items} rows={s.rows} decor={s.decor} current={null} mark={mark} playing={false}
              wordGap={wordGap(prefs.musicSpaces)} onPick={noop} />}
          </section>
        );
      })}
      {blank && <div class="print-blank" data-blank="1" />}
    </div>
  );
}
