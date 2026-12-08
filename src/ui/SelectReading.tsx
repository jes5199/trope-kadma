/**
 * The "Select reading" dialog (M7), laid out as the original's (shots/picker-breisheet-shabbat.png, shots/m7/): the
 * range with its ±year buttons, Today, In Israel / In Diaspora, the left list with pinned book headers and red holiday
 * rows, the option list with its preselected line, the view-only Details pane, and the filter buttons along the bottom.
 * All the calendar rules live in core/calendar/picker.ts; this file only draws them.
 *
 * Keyboard (review of m7-picker): both lists are listboxes using aria-activedescendant. Arrow keys, Home/End and
 * PageUp/PageDown move the selection, and Enter opens the selected option. The dialog is modal, as ManageSections is:
 * the app behind it is inert, focus starts in the left list, Tab cycles inside the dialog, Escape closes it, and focus
 * goes back to the opener.
 *
 * PORT-ONLY: "Browse all readings…" shows the whole catalogue (core/catalog/browse.ts), so that the options our lists
 * never offer (demos, some date-less haftarot; tt-6xb) stay openable.
 *
 * The cycle dropdown and "Use annual maftir" (tt-j9w) change the parasha rows' Shabbat lines and Details
 * (core/calendar/picker.ts parshaOptions) and Chanukah's Shabbat lines (picker.ts withYear, reference batch 21); the selected
 * line stays put when they change (the item index is kept).
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { SedrotReading } from '../core/catalog/sedrot';
import { browseCatalogue } from '../core/catalog/browse';
import { absFromIso, gregorianToAbs } from '../core/calendar/hebrew';
import {
  CYCLE_LABELS, detailsText, shownCycle, torahCycleOf, initialRow, openTarget, pickerRows, rangeAround, rangeLabel, rowOptions, stepYear, tehillimDayName, withHeaders,
  type Cycle, type OptionItem, type PickerFilter, type PickerRow,
} from '../core/calendar/picker';
import type { Locale } from '../core/calendar/parsha';
import { targetRow, type DayTarget } from '../core/calendar/month';
import { Calendar } from './Calendar';
import { openHelp } from './help/bus';
import { HELP_TOPIC } from '../core/help/guide';
import { loadPickerPrefs, savePickerPrefs } from './pickerPrefs';
import type { Selection } from './selection';

/** `onCustom`: the "Custom readings" button opens the Custom readings form (M11). `onRecent`: "Reopen recent" closes
 *  this dialog and opens the Recent one (m704-1g). `calendar`: open with the Calendar already up (the Recent dialog's
 *  "Open calendar"; its Open reading comes back here, as from the Calendar button). */
type Props = {
  catalog: SedrotReading[]; current: Selection;
  onClose(): void; onPick(s: Selection): void; onCustom?(): void; onRecent?(): void;
  calendar?: boolean;
  /** The range kept for the session (App's): the dialog reopens on the range it was left at (reference batch 22 item 1). */
  session?: PickerSession;
};

/**
 * What the dialog keeps across Cancel and reopen in one session: its range's centre (reference batch 22 item 1: "the dialog
 * keeps its last date range when cancelled and reopened"). The row is chosen afresh on reopening (initialRow around the
 * kept centre, as on first opening: UNVERIFIED for a moved range). Kept across Open too (UNVERIFIED: only Cancel seen).
 */
export type PickerSession = { centre: number | null };

/** Today, or `?today=YYYY-MM-DD` (for tests and the E2E run, which must match the reference's 4-Dec-2026). */
export function todayAbs(): number {
  const q = new URLSearchParams(location.search).get('today');
  if (q && /^\d{4}-\d{2}-\d{2}$/.test(q)) return absFromIso(q);
  const d = new Date();
  return gregorianToAbs({ y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate() });
}

const FILTER_BUTTONS: Array<[PickerFilter, string]> = [
  ['all', 'All Readings'], ['holidays', 'Holidays only'], ['megillot', 'Megillot only'], ['tehillim', 'Tehillim'],
];
const MONTHLY = 'Daily Tehillim (complete each month)';
const PAGE = 10;
const FOCUSABLE = 'button, input, select, a[href], [tabindex="0"]';

/** The new index for a listbox navigation key, or null if the key is not one. */
export function navIndex(key: string, i: number, n: number): number | null {
  if (!n) return null;
  const clamp = (x: number) => Math.max(0, Math.min(n - 1, x));
  switch (key) {
    case 'ArrowDown': return clamp(i + 1);
    case 'ArrowUp': return clamp(i - 1);
    case 'Home': return 0;
    case 'End': return n - 1;
    case 'PageDown': return clamp(i + PAGE);
    case 'PageUp': return clamp(i - PAGE);
    default: return null;
  }
}

/** Scroll `el` inside `list`: centred, or just into view (below any sticky header). */
function scrollToItem(list: HTMLElement, el: HTMLElement, centre: boolean) {
  const top = el.offsetTop, bottom = top + el.offsetHeight;
  if (centre) { list.scrollTop = Math.max(0, top - (list.clientHeight - el.offsetHeight) / 2); return; }
  const head = list.querySelector<HTMLElement>('.sr-head')?.offsetHeight ?? 0;
  if (top - head < list.scrollTop) list.scrollTop = Math.max(0, top - head);
  else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight;
}

export function SelectReading({ catalog, current, onClose, onPick, onCustom, onRecent, calendar: startCalendar = false, session }: Props) {
  const today = useMemo(todayAbs, []);
  const byName = useMemo(() => new Map(catalog.map((r) => [r.name, r])), [catalog]);
  const [prefs, setPrefs] = useState(loadPickerPrefs);
  const { locale, filter, cycle: chosenCycle, annualMaftir, cycleFrom } = prefs;
  /** The cycle a row shows: the chosen year moved to the row's Torah cycle (picker.ts shownCycle, tt-v3k1, reference batch 53). */
  const cycleFor = (r: PickerRow | undefined) => ({ cycle: shownCycle(chosenCycle, cycleFrom ?? null, r?.abs, locale), annualMaftir });
  /**
   * The range's centre: today, or the day the Calendar opened (shots/9n3/9n3-3b-after-open.png); each ±year press moves
   * it to the selected row's reading in the year before or after (picker.ts stepYear, reference batches 17 and 22). Kept in
   * `session` for the next opening.
   */
  const [centre, setCentreState] = useState(() => session?.centre ?? today);
  const setCentre = (c: number) => { if (session) session.centre = c; setCentreState(c); };
  const [recentre, setRecentre] = useState(0);
  /** After a ±year press: the day whose row the list selects (stepYear's `select`), else the centre. */
  const selectDay = useRef<number | null>(null);
  const range = useMemo(() => rangeAround(centre), [centre]);
  const rows = useMemo(() => pickerRows(range.from, range.to, locale, filter), [range, locale, filter]);
  const [rowIdx, setRowIdx] = useState(-1);
  const [pick, setPick] = useState<[number, number]>([0, 0]);
  /** Bumped with every selection that should scroll: `centre` when the list itself chose the row. */
  const [scrollReq, setScrollReq] = useState({ n: 0, centre: true });
  const [browsing, setBrowsing] = useState(false);
  const [calendar, setCalendar] = useState(startCalendar);
  const calBtn = useRef<HTMLButtonElement>(null);
  /** A day chosen in the Calendar, to select once its list is built (tt-9n3). */
  const pending = useRef<DayTarget | null>(null);
  // The monthly Tehillim opens on today's day the first time only; clicking its row again gives Day 1 (reference msg 50598).
  const firstTehillim = useRef(true);
  const listRef = useRef<HTMLDivElement>(null);
  const optsRef = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;

  const update = (p: Partial<typeof prefs>) => setPrefs((old) => { const n = { ...old, ...p }; savePickerPrefs(n); return n; });

  const row = rows[rowIdx];
  const reading = row ? byName.get(row.reading) : undefined;
  const cycle = shownCycle(chosenCycle, cycleFrom ?? null, row?.abs, locale);
  const cyc = useMemo(() => ({ cycle, annualMaftir }), [cycle, annualMaftir]);
  const options = useMemo(() => (row && reading ? rowOptions(row, reading, locale, cyc) : null), [row, reading, locale, cyc]);
  /** The option list's items in display order, as [group, item]. */
  const flat = useMemo(() => options?.groups.flatMap((g, gi) => g.items.map((_, ii) => [gi, ii] as [number, number])) ?? [], [options]);
  const flatAt = flat.findIndex(([g, i]) => g === pick[0] && i === pick[1]);

  const selectRow = (i: number, how: 'list' | 'user') => {
    setRowIdx(i);
    setScrollReq((s) => ({ n: s.n + 1, centre: how === 'list' }));
    const r = rows[i];
    const rd = r && byName.get(r.reading);
    if (!r || !rd) return;
    const o = rowOptions(r, rd, locale, cycleFor(r));
    let pre = o.preselected;
    if (how === 'list' && r.reading === MONTHLY && firstTehillim.current) {
      firstTehillim.current = false;
      const at = o.groups[0].items.findIndex((it) => it.label === tehillimDayName(today));
      if (at >= 0) pre = [0, at];
    }
    setPick(pre);
  };

  // A new list (filter, mode or range), or Today: select its opening row (picker.ts initialRow, R-PICKER-REOPEN):
  // today's row (the later of two, b6/b8), else the next row after the centre (b8 1a, r8), whatever reading is open.
  // The Calendar's Open reading (pending) wins.
  useEffect(() => {
    const t = pending.current;
    const at = t ? targetRow(rows, t) : -1;
    if (t && at >= 0) {
      pending.current = null;
      selectRow(at, 'list'); // with its preselected option line, as a click on the row (9n3-3b-after-open.png)
      return;
    }
    if (t && filter === 'all') pending.current = null; // no such row: fall back to the usual opening row
    const day = selectDay.current ?? range.centre;
    selectDay.current = null;
    selectRow(initialRow(rows, day), 'list');
  }, [rows, recentre]);

  // ±year (reference batch 22 item 1): the range moves to the row holding the selected row's first parasha a year on or back,
  // and the list selects the one holding its last; the selection moves even when the range stays (b22 1i).
  const year = (delta: number) => {
    const s = stepYear(centre, row, delta, locale);
    selectDay.current = s.select;
    setCentre(s.centre);
    setRecentre((n) => n + 1);
  };

  // The Calendar's Open reading (tt-9n3): back here with the day's row selected (help page HebrewCalendar-TT6.html).
  // The range is centred on the day (observed: 6-Apr-2026 gives 17-Mar-2025 .. 26-Apr-2027, 9n3-3b-after-open.png);
  // the ± year buttons then move from there (UNVERIFIED). The filter goes to All Readings when needed (UNVERIFIED).
  const fromCalendar = (t: DayTarget) => {
    setCalendar(false);
    pending.current = t;
    if (filter !== 'all') update({ filter: 'all' });
    setCentre(t.day);
    setRecentre((n) => n + 1);
  };

  // After the render that shows the new selection: centre it (the list chose it) or bring it into view (the user did).
  const rowKey = row?.key;
  useLayoutEffect(() => {
    const list = listRef.current, on = list?.querySelector<HTMLElement>('.sr-row.on');
    if (list && on) scrollToItem(list, on, scrollReq.centre);
  }, [rowKey, scrollReq]);
  useLayoutEffect(() => {
    const list = optsRef.current, on = list?.querySelector<HTMLElement>('.sr-row.on');
    if (list && on) scrollToItem(list, on, false);
  }, [rowKey, pick[0], pick[1]]);

  // Modal: the app inert behind, focus in the left list, Tab kept inside, Escape closes, focus back to the opener.
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const app = document.querySelector<HTMLElement>('.app');
    const outside = app ? Array.from(app.children).filter((c) => !c.contains(box.current)) as HTMLElement[] : [];
    for (const el of outside) el.inert = true;
    listRef.current?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close.current(); return; }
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
      opener?.focus?.();
    };
  }, []);

  const item = options?.groups[pick[0]]?.items[pick[1]];
  // The line's date-specific Maftir (Shabbat Shekalim, Chanukah Day n …) goes with it (bead tt-nhr).
  const openItem = (it: OptionItem) => {
    const s = options ? openTarget(options.reading, it) : null;
    if (s) onPick(s);
  };
  const open = () => { if (item) openItem(item); };

  const rowKeys = (e: KeyboardEvent) => {
    if (e.key === 'Enter') { e.preventDefault(); open(); return; }
    const n = navIndex(e.key, rowIdx, rows.length);
    if (n === null) return;
    e.preventDefault(); e.stopPropagation();
    if (n !== rowIdx) selectRow(n, 'user');
  };
  const optKeys = (e: KeyboardEvent) => {
    if (e.key === 'Enter') { e.preventDefault(); open(); return; }
    const n = navIndex(e.key, Math.max(0, flatAt), flat.length);
    if (n === null) return;
    e.preventDefault(); e.stopPropagation();
    setPick(flat[n]);
  };

  return (
    <div class="scrim sr-scrim" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div class="sr" ref={box} role="dialog" aria-modal="true" aria-labelledby="sr-title">
        <div class="sr-title" id="sr-title">Select reading</div>
        {browsing
          ? <BrowseAll catalog={catalog} current={current} onPick={onPick} onBack={() => setBrowsing(false)} />
          : (
            <>
              <div class="sr-top">
                <button type="button" class="sr-btn sr-year" aria-label="Previous year" onClick={() => year(-1)}>
                  <span class="sr-minus">−</span>year
                </button>
                <div class="sr-range" aria-label="Date range">
                  <small>From:</small><b data-testid="range-from">{rangeLabel(range.from)}</b>
                  <small>To:</small><b data-testid="range-to">{rangeLabel(range.to)}</b>
                </div>
                <button type="button" class="sr-btn sr-year" aria-label="Next year" onClick={() => year(1)}>
                  <span class="sr-plus">+</span>year
                </button>
                <span class="sr-sep" />
                <button type="button" class="sr-btn" onClick={() => { setCentre(today); setRecentre((n) => n + 1); }}>
                  <span class="sr-ico">⌖</span>Today
                </button>
                <button type="button" class="sr-btn" ref={calBtn} onClick={() => setCalendar(true)}><span class="sr-ico">▦</span>Calendar</button>
                <span class="sr-sep" />
                <div class="sr-locale" role="radiogroup" aria-label="Israel or Diaspora">
                  {(['israel', 'diaspora'] as Locale[]).map((l) => (
                    <label key={l}><input type="radio" name="sr-locale" checked={locale === l} onChange={() => update({ locale: l })} />
                      {l === 'israel' ? 'In Israel' : 'In Diaspora'}</label>
                  ))}
                </div>
                <span class="sr-sep" />
                <div class="sr-cycle">
                  <select aria-label="Reading cycle" value={String(cycle)} onChange={(e) => update({ cycle: Number(e.currentTarget.value) as Cycle, cycleFrom: row?.abs === undefined ? undefined : torahCycleOf(row.abs, locale) })}>
                    {CYCLE_LABELS.map(([c, label]) => <option key={c} value={String(c)}>{label}</option>)}
                  </select>
                  <label><input type="checkbox" checked={annualMaftir} onChange={(e) => update({ annualMaftir: e.currentTarget.checked })} /> Use annual maftir (end of annual reading)</label>
                </div>
              </div>
              <div class="sr-cols">
                <div class="sr-col">
                  <p class="sr-cap" id="sr-cap-rows">Select a reading from the left column.</p>
                  <div
                    class="sr-list" ref={listRef} role="listbox" tabIndex={0} aria-labelledby="sr-cap-rows"
                    aria-activedescendant={row ? `sr-row-${rowIdx}` : undefined} onKeyDown={rowKeys}
                  >
                    {withHeaders(rows).map((it, k) => ('header' in it
                      ? <div class="sr-head" role="presentation" key={`h${k}`}>{it.header}</div>
                      : (
                        <div
                          key={it.row.key}
                          id={`sr-row-${it.index}`}
                          role="option"
                          aria-selected={it.index === rowIdx}
                          class={`sr-row${it.index === rowIdx ? ' on' : ''}${it.row.red ? ' red' : ''}`}
                          onClick={() => selectRow(it.index, 'user')}
                        >
                          <span class="sr-label">{it.row.label}</span><span class="sr-date">{it.row.dates}</span>
                        </div>
                      )))}
                  </div>
                </div>
                <div class="sr-col">
                  <p class="sr-cap" id="sr-cap-opts">To see reading details: Click option line in list below.<br />
                    <b>To open: Doubleclick option line or click “Open” button.</b></p>
                  <div
                    class="sr-list sr-opts" ref={optsRef} role="listbox" tabIndex={0} aria-labelledby="sr-cap-opts"
                    aria-activedescendant={item ? `sr-opt-${pick[0]}-${pick[1]}` : undefined} onKeyDown={optKeys}
                  >
                    {options?.groups.map((g, gi) => [
                      <div class="sr-head" role="presentation" key={`g${gi}`}>{g.title}</div>,
                      ...g.items.map((o, ii) => (
                        <div
                          key={`${gi}.${ii}`}
                          id={`sr-opt-${gi}-${ii}`}
                          role="option"
                          aria-selected={gi === pick[0] && ii === pick[1]}
                          class={`sr-row${gi === pick[0] && ii === pick[1] ? ' on' : ''}`}
                          onClick={() => setPick([gi, ii])}
                          onDblClick={() => { setPick([gi, ii]); openItem(o); }}
                        >
                          <span class="sr-label">{o.label}</span>
                        </div>
                      )),
                    ])}
                  </div>
                </div>
                <div class="sr-col sr-details-col">
                  <p class="sr-cap">Details <span>(view only)</span></p>
                  <pre class="sr-details" data-testid="details">{options && item ? detailsText(options.reading, item) : ''}</pre>
                </div>
              </div>
              <div class="sr-bottom">
                <div class="sr-filters" role="radiogroup" aria-label="Filter">
                  {FILTER_BUTTONS.map(([f, label]) => (
                    <label key={f} class={`sr-tab${filter === f ? ' on' : ''}`}>
                      <input type="radio" name="sr-filter" checked={filter === f} onChange={() => update({ filter: f })} />{label}
                    </label>
                  ))}
                  <label class="sr-tab"><input type="radio" name="sr-filter" checked={false} disabled={!onCustom} onClick={(e) => { e.preventDefault(); onCustom?.(); }} />Custom readings</label>
                  <button type="button" class="sr-tab sr-recent" disabled={!onRecent} onClick={() => onRecent?.()}>Reopen recent ▾</button>
                </div>
                <div class="sr-actions">
                  <button type="button" class="sr-act" onClick={() => openHelp(HELP_TOPIC.select)}>Help</button>
                  <button type="button" class="sr-act" onClick={open} disabled={!item}>Open</button>
                  <button type="button" class="sr-act" onClick={onClose}>Cancel</button>
                </div>
              </div>
              <div class="sr-port">
                <button type="button" class="sr-browse" onClick={() => setBrowsing(true)}>Browse all readings…</button>
                <span>Not in the original: every option in the catalogue, including those the controls above cannot reach yet
                  (demos, haftarot for other weeks).</span>
              </div>
            </>
          )}
      </div>
      {calendar && (
        <Calendar
          opener={calBtn.current} start={row?.abs ?? today} today={today} locale={locale} onLocale={(l) => update({ locale: l })}
          onOpen={fromCalendar} onClose={() => setCalendar(false)}
        />
      )}
    </div>
  );
}

/** PORT-ONLY: the whole catalogue as category / reading / option columns of buttons (the old reading picker). */
function BrowseAll({ catalog, current, onPick, onBack }: {
  catalog: SedrotReading[]; current: Selection; onPick(s: Selection): void; onBack(): void;
}) {
  const cats = useMemo(() => browseCatalogue(catalog), [catalog]);
  const startCat = cats.findIndex((c) => c.readings.some((r) => r.reading === current.reading && r.options.some((o) => o.optionIdx === current.optionIdx)));
  const [ci, setCi] = useState(Math.max(0, startCat));
  const cat = cats[ci];
  const [name, setName] = useState<string | null>(startCat >= 0 ? current.reading : null);
  const reading = cat?.readings.find((r) => r.reading === name) ?? null;
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => { first.current?.focus(); }, []);
  const byName = useMemo(() => new Map(catalog.map((r) => [r.name, r])), [catalog]);

  return (
    <div class="sr-browse-view">
      <div class="sr-browse-head">
        <button type="button" class="sr-act" ref={first} onClick={onBack}>← Back to Select reading</button>
        <b>Browse all readings</b> <span>(not in the original)</span>
      </div>
      <div class="sr-browse-cols">
        <ul class="sr-bcol" aria-label="Categories">
          {cats.map((c, i) => (
            <li key={c.category}><button type="button" aria-pressed={i === ci} class={i === ci ? 'on' : undefined}
              onClick={() => { setCi(i); setName(null); }}>{c.category}</button></li>
          ))}
        </ul>
        <ul class="sr-bcol" aria-label="Readings">
          {cat?.readings.map((r) => (
            <li key={r.reading}><button type="button" aria-pressed={r.reading === name} class={r.reading === name ? 'on' : undefined}
              onClick={() => setName(r.reading)}>{r.reading}</button></li>
          ))}
        </ul>
        <ul class="sr-bcol" aria-label="Options">
          {!reading && <li class="hint">Pick a reading to see its options.</li>}
          {reading?.options.map((o) => (
            <li key={o.optionIdx}>
              <button
                type="button" disabled={!o.openable}
                class={reading.reading === current.reading && o.optionIdx === current.optionIdx ? 'on' : undefined}
                onClick={() => onPick({ reading: reading.reading, optionIdx: o.optionIdx, partKey: byName.get(reading.reading)!.options[o.optionIdx].parts[0].key })}
              >
                {o.label}<small>{o.detail}</small>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
