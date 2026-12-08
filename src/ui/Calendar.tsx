/**
 * The Jewish Calendar dialog (tt-9n3), opened by Select reading's Calendar button. Laid out after the original's
 * (shots/j9w/j9w-3-calendar.png, reference msg 50678): the Location radio, the Gregorian and Hebrew month header with its
 * Month / Year up and down arrows and Today, the Sunday..Shabbat grid, and Open reading / Help / Close. The month
 * model is core/calendar/month.ts; this file only draws it.
 *
 * Observed once: it opens on the month of the reading selected in Select reading (Pesach 2026), with that day selected.
 * Observed (shots/9n3, reference msg 50692): Select reading stays visible behind it; it opens on the month of the row
 * selected there (Vayeishev 5-Dec-2026), that day selected; Month ▼ selects the new month's 1st. Open reading (or a
 * double-click on a day) closes it and goes back to Select reading, its range centred on the day, the day's row
 * selected with the row's preselected option line; it does not open the reading. A day without a reading has
 * nothing to open (UNVERIFIED: what the original does then).
 *
 * Modal over Select reading: everything else is inert, focus starts on the grid, Tab cycles inside, Escape closes,
 * and focus returns to the Calendar button. Arrow keys move the selected day (the month follows); Enter opens it.
 */
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { arrowDay, dayTarget, monthOf, monthView, shiftMonth, type DayTarget } from '../core/calendar/month';
import type { Locale } from '../core/calendar/parsha';
import { HELP_TOPIC } from '../core/help/guide';
import { openHelp } from './help/bus';

/** `opener`: where focus goes back on close (the Calendar button); else whatever had focus when it opened. */
type Props = { opener?: HTMLElement | null; start: number; today: number; locale: Locale; onLocale(l: Locale): void; onOpen(t: DayTarget): void; onClose(): void;
  /** Prayers mode: VIEW-ONLY, as Tefillah Trainer 2.1's (b6 rpr/calendar, reference msg 50991: a click or double-click only
   *  selects a day, and the Prayer options are unchanged after Close). Only the button (OURS, port only: `label`,
   *  `title`) hands a day on, any day (a day with no reading too, its target's reading ''); a double-click and Enter
   *  do not. */
  anyDay?: { label: string; title?: string } };

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Shabbat'];
const FOCUSABLE = 'button, input, [tabindex="0"]';

export function Calendar({ opener: back, start, today, locale, onLocale, onOpen, onClose, anyDay }: Props) {
  const [sel, setSel] = useState(start);
  const [ym, setYm] = useState(() => monthOf(start));
  const view = useMemo(() => monthView(ym, locale), [ym, locale]);
  const targetOf = (abs: number): DayTarget | null => dayTarget(abs, locale) ?? (anyDay ? { reading: '', rowAbs: abs, day: abs } : null);
  const target = useMemo(() => targetOf(sel), [sel, locale, !!anyDay]);
  const box = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;

  /** Select a day; the shown month follows it. */
  const pick = (abs: number) => { setSel(abs); setYm(monthOf(abs)); };
  /** The arrows move the month and select its 1st (observed for Month ▼, shots/9n3/9n3-2-sep2026.png; the Year
   *  arrows do the same, UNVERIFIED). */
  const move = (delta: number) => {
    const n = shiftMonth(ym, delta);
    setYm(n); setSel(monthView(n, locale).cells[0].abs);
  };
  const open = () => { if (target) onOpen(target); };

  useEffect(() => {
    const opener = back ?? (document.activeElement as HTMLElement | null);
    // Inert every sibling on the way up to the app (Select reading included), restoring only what we changed.
    const changed: HTMLElement[] = [];
    for (let n: HTMLElement | null = box.current; n && !n.classList.contains('app') && n.parentElement; n = n.parentElement) {
      for (const s of Array.from(n.parentElement.children) as HTMLElement[]) {
        if (s !== n && !s.inert) { s.inert = true; changed.push(s); }
      }
    }
    grid.current?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close.current(); return; }
      if (e.key === 'Tab' && box.current) {
        const f = Array.from(box.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((x) => !x.hasAttribute('disabled'));
        if (f.length) {
          const i = f.indexOf(document.activeElement as HTMLElement);
          const n = e.shiftKey ? (i <= 0 ? f.length - 1 : i - 1) : (i === f.length - 1 ? 0 : i + 1);
          e.preventDefault(); e.stopImmediatePropagation(); f[n].focus();
        }
      }
    };
    // Capture phase, so Select reading's own Escape/Tab handler (on the same document) never sees these keys.
    document.addEventListener('keydown', key, true);
    return () => {
      document.removeEventListener('keydown', key, true);
      for (const el of changed) el.inert = false;
      opener?.focus?.();
    };
  }, []);

  const gridKeys = (e: KeyboardEvent) => {
    if (e.key === 'Enter') { e.preventDefault(); if (!anyDay) open(); return; }
    const n = arrowDay(e.key, sel);
    if (n === null) return;
    e.preventDefault(); e.stopPropagation();
    pick(n);
  };

  const arrow = (delta: number, up: boolean, what: string) => (
    <button type="button" class="cal-arrow" aria-label={`${up ? 'Next' : 'Previous'} ${what.toLowerCase()}`} onClick={() => move(delta)}>
      <span aria-hidden="true">{up ? '▲' : '▼'}</span>{what}
    </button>
  );

  return (
    <div class="scrim cal-scrim">
      <div class="cal" ref={box} role="dialog" aria-modal="true" aria-label="Jewish Calendar">
        <div class="cal-top">
          <fieldset class="cal-loc">
            <legend>Location</legend>
            {(['diaspora', 'israel'] as Locale[]).map((l) => (
              <label key={l}><input type="radio" name="cal-locale" checked={locale === l} onChange={() => onLocale(l)} />
                {l === 'israel' ? 'Israel' : 'Diaspora'}</label>
            ))}
          </fieldset>
          <div class="cal-head" aria-live="polite">
            <div data-testid="cal-title">{view.title}</div>
            <div data-testid="cal-hebrew">{view.hebrewTitle}</div>
          </div>
          <div class="cal-arrows">
            {arrow(1, true, 'Month')}{arrow(12, true, 'Year')}
            {arrow(-1, false, 'Month')}{arrow(-12, false, 'Year')}
          </div>
          <button type="button" class="cal-today" onClick={() => pick(today)}><span class="sr-ico">⌖</span>Today</button>
        </div>
        <div class="cal-days" aria-hidden="true">{DAYS.map((d) => <div key={d}>{d}</div>)}</div>
        <div
          class="cal-grid" ref={grid} role="grid" tabIndex={0} aria-label={`${view.title} ${view.hebrewTitle}`}
          aria-activedescendant={`cal-d${sel}`} onKeyDown={gridKeys}
        >
          {Array.from({ length: view.lead }, (_, i) => <div key={`e${i}`} class="cal-empty" role="presentation" />)}
          {view.cells.map((c) => (
            <div
              key={c.abs} id={`cal-d${c.abs}`} role="gridcell" aria-selected={c.abs === sel} data-day={c.day}
              class={`cal-cell${c.abs === sel ? ' on' : ''}`}
              onClick={() => setSel(c.abs)} onDblClick={() => { setSel(c.abs); const t = targetOf(c.abs); if (t && !anyDay) onOpen(t); }}
            >
              <div class="cal-l1"><b>{c.hebrew}</b><span class="cal-g">{c.day}</span></div>
              <div class="cal-omer">{c.omer ? `Eve Omer ${c.omer}` : ''}</div>
              <div class="cal-r">{c.parsha}</div>
              <div class={`cal-l4${c.roshChodesh ? ' cal-r' : ''}`}>{c.roshChodesh ? 'Rosh Chodesh' : c.note}</div>
              <div class={`cal-bottom${c.holidayReading ? ' cal-r' : ''}`}>{c.holiday}</div>
            </div>
          ))}
        </div>
        <div class="cal-actions">
          <button type="button" class={`cal-act${anyDay ? ' ours' : ''}`} onClick={open} disabled={!target} title={anyDay?.title}>{anyDay?.label ?? 'Open reading'}</button>
          <button type="button" class="cal-act" onClick={() => openHelp(HELP_TOPIC.calendar)}>Help</button>
          <button type="button" class="cal-act" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}
