// The Readings picker (mobile-5, tt-ri6s.13; owner request): a full-screen sheet to open another reading. Two
// views, By calendar (the workalike's Select reading rows and filters, from this week) and By book (Biblical order, with
// verse ranges); a search over names, books and dates; each line with its validation badge in the melody it would play
// in. The lists are readingsList.ts's; App decides where a pick goes (keeping the profile).
import { Fragment } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { absFromIso, isoDate } from '../core/calendar/hebrew';
import { isDateParam } from './base';
import type { SedrotOption, SedrotReading } from '../core/catalog/sedrot';
import type { ReadingsDb } from '../core/readings';
import type { PickerFilter } from '../core/calendar/picker';
import type { Locale } from '../core/calendar/parsha';
import { anchorLabel, bookSections, calendarSections, searchBoth, weekStep, type PickEntry } from './readingsList';
import { BADGE_LABEL, readingBadge, type ValidationIndex } from './validation';
import type { PickerView } from './profile';
import { goToFor, VERSIFICATION_CREDIT, type GoToEntry } from './goTo';
import { phrased } from './Phrased';
import validationIndex from './generated/validation.json';
import './ReadingsPicker.css';

const VALIDATION = validationIndex as ValidationIndex;
const FILTERS: Array<[PickerFilter, string]> = [['all', 'All'], ['holidays', 'Holidays'], ['megillot', 'Megillot'], ['tehillim', 'Tehillim']];

type Props = {
  catalog: readonly SedrotReading[]; db: ReadingsDb; today: number; locale: Locale;
  view: PickerView; onView(v: PickerView): void;
  /** the style slug a reading of this option TYPE would play in (its badge's style), null: none */
  styleSlugFor(optionType: string): string | null;
  /** the open reading's id (profile.ts encodeReadingId), marked in the lists */ current: string | null;
  onPick(e: PickEntry): void; onClose(): void;
  /** a Go to line picked (a catalogue reading or a custom range, refparse.ts) */ onGo(e: GoToEntry): void;
  /** the search it opens with, and each change of it (the /readings page keeps it in its address) */
  initialQuery?: string; onQuery?(q: string): void;
  /** By calendar's anchor date it opens at (YYYY-MM-DD; absent or invalid: today), and each change of it (null: back
   *  to today); the /readings page keeps it in its address as `date=` */
  initialDate?: string; onDate?(iso: string | null): void;
};

/** How long the search text must rest before the Go to section reads it. */
export const GO_TO_DEBOUNCE_MS = 150;

export function ReadingsPicker({ catalog, db, today, locale, view, onView, styleSlugFor, current, onPick, onGo, onClose, initialQuery = '', onQuery, initialDate, onDate }: Props) {
  const [q, setQState] = useState(initialQuery);
  const setQ = (v: string) => { setQState(v); onQuery?.(v); };
  const [goQ, setGoQ] = useState(initialQuery);
  useEffect(() => {
    if (q === goQ) return;
    const t = setTimeout(() => setGoQ(q), GO_TO_DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [q, goQ]);
  const goTo = useMemo(() => goToFor(goQ, catalog, db), [goQ, catalog, db]);
  const [filter, setFilter] = useState<PickerFilter>('all');
  // By calendar's anchor (the date bar): the list starts at it; ‹ › step a Shabbat week, the date field picks any day
  const [anchor, setAnchorState] = useState(() => (initialDate && isDateParam(initialDate) ? absFromIso(initialDate) : today));
  const listRef = useRef<HTMLDivElement>(null);
  const dateRef = useRef<HTMLInputElement>(null);
  const setAnchor = (abs: number) => {
    setAnchorState(abs);
    onDate?.(abs === today ? null : isoDate(abs));
    if (listRef.current) listRef.current.scrollTop = 0;
  };
  const cal = useMemo(() => calendarSections(catalog, today, locale, filter, anchor), [catalog, today, locale, filter, anchor]);
  const books = useMemo(() => bookSections(catalog), [catalog]);
  const shown = useMemo(() => searchBoth(view === 'book' ? books : cal, books, q, view === 'book'), [view, cal, books, q]);
  // Escape is App's (one handler for every overlay, owner request): it closes the picker, after a search field's own clear

  const badge = (e: { id: string; option: SedrotOption; kind?: string }) => {
    const slug = styleSlugFor(e.option.type);
    if (!slug) return null;
    const b = readingBadge(VALIDATION, e.id, e.option, slug, e.kind === 'range');
    return <span class={`m-rp-badge ${b.level}`}><span class="m-dot" aria-hidden="true" />{BADGE_LABEL[b.level]}</span>;
  };
  const item = (e: PickEntry, alt = false) => (
    <li key={e.id + e.title + e.sub}>
      <button class={`m-rp-item${alt ? ' alt' : ''}${e.id === current ? ' on' : ''}${e.today ? ' today' : ''}`} data-id={e.id} aria-current={e.id === current ? 'true' : undefined}
        onClick={() => onPick(e)}>
        <span class="m-rp-title">{phrased(e.title)}{e.today && <em class="m-rp-today">Today</em>}</span>
        {e.sub && <small class="m-rp-sub">{e.sub}</small>}
        {badge(e)}
      </button>
    </li>
  );

  let group: string | undefined;
  return (
    <div class="m-rp" role="dialog" aria-modal="true" aria-label="Readings">
      <div class="m-rp-top">
        <div class="m-rp-head">
          <h2>Readings</h2>
          <button class="m-rp-close" onClick={onClose} aria-label="Close">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>
        <div class="m-seg m-rp-views" role="group" aria-label="View">
          <button class={view === 'calendar' ? 'on' : ''} aria-pressed={view === 'calendar'} onClick={() => onView('calendar')}>By calendar</button>
          <button class={view === 'book' ? 'on' : ''} aria-pressed={view === 'book'} onClick={() => onView('book')}>By book</button>
        </div>
        <input class="m-rp-search" type="search" value={q} placeholder="Search: Noach, Isaiah, Purim, 12-Dec…" aria-label="Search readings"
          onInput={(e) => setQ((e.target as HTMLInputElement).value)} />
        {view === 'calendar' && (
          <div class="m-rp-filters" role="group" aria-label="Show">
            {FILTERS.map(([f, label]) => (
              <button key={f} class={`m-chip${filter === f ? ' on' : ''}`} aria-pressed={filter === f} onClick={() => setFilter(f)}>{label}</button>
            ))}
          </div>
        )}
        {view === 'calendar' && (
          <div class="m-rp-date" role="group" aria-label="Date">
            <button class="m-rp-step" data-step="prev" aria-label="Previous week" onClick={() => setAnchor(weekStep(anchor, -1))}>‹</button>
            <label class="m-rp-when">
              <span class="m-rp-anchor">{anchorLabel(anchor)}</span>
              <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M9 3v4M15 3v4" /></svg>
              <input ref={dateRef} class="m-rp-datein" type="date" value={isoDate(anchor)} min="1800-01-01" max="2299-12-31" aria-label="Go to date"
                onClick={() => { try { dateRef.current?.showPicker?.(); } catch { /* not allowed here: the field's own picker */ } }}
                onChange={(e) => { const v = (e.target as HTMLInputElement).value; if (isDateParam(v)) setAnchor(absFromIso(v)); }} />
            </label>
            <button class="m-rp-step" data-step="next" aria-label="Next week" onClick={() => setAnchor(weekStep(anchor, 1))}>›</button>
            <button class="m-chip m-rp-todaybtn" disabled={anchor === today} onClick={() => setAnchor(today)}>Today</button>
          </div>
        )}
      </div>
      <div class="m-rp-list" ref={listRef}>
        {goTo && (
          <section class="m-rp-goto" aria-label="Go to">
            <h4>Go to</h4>
            {goTo.notes.map((n) => <p key={n} class="m-rp-gonote">{n}</p>)}
            {goTo.problems.map((p) => <p key={p} class="m-note m-rp-goproblem">{p}</p>)}
            <ul>
              {goTo.entries.map((e) => (
                <li key={`go:${e.kind}:${e.id}`}>
                  <button class={`m-rp-item m-rp-go${e.id === current ? ' on' : ''}`} data-go={e.kind} data-id={e.id} onClick={() => onGo(e)}>
                    <span class="m-rp-title">{phrased(e.title)}</span>
                    {e.sub && <small class="m-rp-sub">{e.sub}</small>}
                    {badge(e)}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
        {shown.map((s, i) => {
          const head = s.group && s.group !== group ? <h3 class="m-rp-group">{s.group}</h3> : null;
          group = s.group;
          return (
            <section key={`${i}:${s.title}`} class="m-rp-sec">
              {head}
              <h4>{s.title}</h4>
              <ul>
                {s.entries.map((e) => (
                  <Fragment key={e.id + e.title + e.sub}>
                    {item(e)}
                    {e.alts && e.alts.length > 0 && (
                      <li key={`${e.id}+`} class="m-rp-more">
                        {/* every option inline, never folded (jes): the row's other lines under it */}
                        <ul aria-label={`More for ${e.title}`}>{e.alts.map((a) => item(a, true))}</ul>
                      </li>
                    )}
                  </Fragment>
                ))}
              </ul>
            </section>
          );
        })}
        {!shown.length && !goTo?.entries.length && <p class="m-note m-rp-none">No reading matches “{q}”.</p>}
        <p class="m-rp-credit">
          <a href={VERSIFICATION_CREDIT.source} target="_blank" rel="noopener">{VERSIFICATION_CREDIT.name}</a>
          {', '}<a href={VERSIFICATION_CREDIT.licence} target="_blank" rel="noopener">{VERSIFICATION_CREDIT.licenceName}</a>
        </p>
      </div>
    </div>
  );
}
