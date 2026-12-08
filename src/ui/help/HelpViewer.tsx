// The built-in "Installation and User's Guide" (M10 Help), after shots/melodyhelp/panel-help-button-opens-users-guide.png:
// a title bar; a toolbar of three tabs (Contents, Index, Search) then Back, Forward, Home and Print; on the left the
// tab's pane (Contents: a tree of book-icon chapters with + / −, page-icon pages, the open page highlighted), on the
// right the page; under the left pane ▲ ▼ (previous / next topic), A A (smaller / larger text) and expand / collapse all.
// Pages are the original's HTML, sanitised (ui/tutor/sanitize.ts sanitizeHelpHtml); a link between pages is a
// span[data-help-page=N] that opens TOC page N here.
// NON-MODAL (reference batch 17 item 4, shots/b17/4b): the original's guide is a separate window (908x626 at 76,58); with it
// open, word clicks, Play and Stop work in the main window, and it stays open. Ours: a floating window over the app,
// nothing made inert; drag it by its title bar. It may open over the Manage sections or Tutor dialog, so the keys
// pressed INSIDE it stay with it (a capture listener on window, stopImmediatePropagation; Tab cycles within it, Escape
// closes it); keys pressed elsewhere go to the app as usual.
// Observed (b17 item 5): Index is an alphabetical keyword list; Search a text box and a button over an empty list.
// Observed (b22 items 5, 6): a fresh window opened from What you see > Help has only "Viewing and Hearing readings"
// expanded and "Adjusting Viewing options" selected (no remembered state); Home collapses every book and selects
// nothing in the tree.
// UNVERIFIED (R-HELP-VIEWER, tt-fqj): the page Home shows (the original's page pane is blank under Wine; ours shows the
// first page, "Installing TropeTrainer software") and the bottom buttons' behaviour; Print is shown but not implemented
// (the original's Print with no page shown does nothing visible).
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { HELP_TITLE, pageOf, type HelpToc } from '../../core/help/guide';
import { loadHelpPage, type HelpData } from './data';
import type { HelpOpener } from './bus';
import './help.css';

type Props = { data: HelpData; start: string | null; onClose(): void;
  /** where focus goes on close (captured when Help was pressed); default: whatever had focus when the viewer opened */
  returnFocus?: HelpOpener };

type Tab = 'contents' | 'index' | 'search';
type Row = { kind: 'ch'; c: number } | { kind: 'pg'; p: number };
const rowKey = (r: Row) => (r.kind === 'ch' ? `c${r.c}` : `p${r.p}`);

const ZOOMS = [0.8, 0.9, 1, 1.15, 1.3, 1.5];

// Icons, drawn after the shot's (blue books, white pages, grey arrows).
const BookClosed = () => (
  <svg class="hv-ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3.5 10 1l4 2.5-7 3z" fill="#5a7fd0" stroke="#1d3c8f" stroke-width=".8" />
    <path d="M3 3.5l4 3v8l-4-3z" fill="#1d3c8f" /><path d="M7 6.5l7-3v8l-7 3z" fill="#2f5bc4" stroke="#1d3c8f" stroke-width=".8" /></svg>
);
const BookOpen = () => (
  <svg class="hv-ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M1.5 3.5c2.2-.8 4.3-.6 6.5.8v10c-2.2-1.4-4.3-1.6-6.5-.8z" fill="#fff" stroke="#1d3c8f" />
    <path d="M14.5 3.5c-2.2-.8-4.3-.6-6.5.8v10c2.2-1.4 4.3-1.6 6.5-.8z" fill="#dbe5fb" stroke="#1d3c8f" /></svg>
);
const PageIco = () => (
  <svg class="hv-ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 1.5h6l3 3v10h-9z" fill="#fff" stroke="#6b6b6b" />
    <path d="M5.5 6.5h5M5.5 8.5h5M5.5 10.5h5M5.5 12.5h3" stroke="#9a9a9a" /></svg>
);
const TabIco = ({ t }: { t: Tab }) => (
  t === 'contents' ? <BookClosed />
    : t === 'index' ? <svg class="hv-ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 1.5h11v13h-11z" fill="#fff" stroke="#555" /><path d="M4.5 4.5h7M4.5 7h7M4.5 9.5h7M4.5 12h4" stroke="#555" /></svg>
      : <svg class="hv-ico" viewBox="0 0 16 16" aria-hidden="true"><circle cx="6.5" cy="6.5" r="4" fill="#e8f0ff" stroke="#355" stroke-width="1.5" /><path d="M9.5 9.5l5 5" stroke="#355" stroke-width="2.2" /></svg>
);
const TAB_LABEL: Record<Tab, string> = { contents: 'Contents', index: 'Index', search: 'Search' };

/** The rows the Contents tree shows: every chapter, and the pages of the expanded ones. */
function visibleRows(toc: HelpToc, open: Set<number>): Row[] {
  const out: Row[] = [];
  toc.chapters.forEach((ch, c) => {
    out.push({ kind: 'ch', c });
    if (open.has(c)) for (const p of ch.pages) out.push({ kind: 'pg', p });
  });
  return out;
}

/** Every page's text, for Search (loaded on the first search). A failure is not cached: the next search retries. */
let pageTexts: Promise<string[]> | null = null;
function loadTexts(toc: HelpToc): Promise<string[]> {
  pageTexts ??= Promise.all(toc.pages.map((_, i) => loadHelpPage(toc, i).then(
    (h) => (new DOMParser().parseFromString(`<body>${h}</body>`, 'text/html').body.textContent ?? '').replace(/\s+/g, ' '),
  ))).catch((e: Error) => { pageTexts = null; throw e; });
  return pageTexts;
}

export function HelpViewer({ data, start, onClose, returnFocus }: Props) {
  const { toc, index } = data;
  const first = (() => { const p = start ? pageOf(toc, start) : -1; return p >= 0 ? p : 0; })();
  const [tab, setTab] = useState<Tab>('contents');
  const [hist, setHist] = useState<{ list: number[]; at: number }>({ list: [first], at: 0 });
  const page = hist.list[hist.at];
  const [open, setOpen] = useState<Set<number>>(() => new Set([toc.pages[first]?.chapter ?? 0]));
  const [cursor, setCursor] = useState<string>(`p${first}`);
  /** After Home (b22 item 6): every book closed and no topic selected, until a topic is shown again. */
  const [homed, setHomed] = useState(false);
  /** The next page change is Home's: it does not open the page's book. */
  const quiet = useRef(false);
  const [zoom, setZoom] = useState(2);
  const [html, setHtml] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [draft, setDraft] = useState('');
  const [searchN, setSearchN] = useState(0);
  const [texts, setTexts] = useState<string[] | null>(null);
  const [searchErr, setSearchErr] = useState<string | null>(null);
  /** The window's top-left (px); dragged by the title bar. The original opens at 76,58. */
  // Ours opens below the toolbar, so the transport (Play / Stop) is never under it.
  const [pos, setPos] = useState<{ x: number; y: number }>(() => {
    const bar = Math.round(document.querySelector('.toolbar')?.getBoundingClientRect().bottom ?? 0);
    return { x: Math.max(0, Math.min(76, (window.innerWidth || 1024) - 908)), y: Math.max(0, Math.max(58, bar + 2)) };
  });

  const rows = useMemo(() => visibleRows(toc, open), [toc, open]);
  // The tree's tabbable row: the cursor's, or (hidden by a collapse) its chapter's, else the first chapter.
  const cursorRow = rows.some((r) => rowKey(r) === cursor) ? cursor
    : cursor.startsWith('p') && toc.pages[Number(cursor.slice(1))] ? `c${toc.pages[Number(cursor.slice(1))].chapter}` : 'c0';
  const box = useRef<HTMLDivElement>(null);
  const pane = useRef<HTMLDivElement>(null);
  const tree = useRef<HTMLDivElement>(null);
  const done = useRef(onClose);
  done.current = onClose;

  const go = (p: number) => {
    if (p < 0 || p >= toc.pages.length) return;
    setHomed(false);
    setOpen((o) => (o.has(toc.pages[p].chapter) ? o : new Set([...o, toc.pages[p].chapter])));
    setCursor(`p${p}`);
    if (p === page) return;
    setHist((h) => ({ list: [...h.list.slice(0, h.at + 1), p], at: h.at + 1 }));
  };
  /** Home (b22 item 6, shots/b22/6a): collapse every book and select nothing; the page shown is the first. */
  const home = () => {
    setOpen(new Set());
    setHomed(true);
    setCursor('c0');
    if (page === 0) return;
    quiet.current = true;
    setHist((h) => ({ list: [...h.list.slice(0, h.at + 1), 0], at: h.at + 1 }));
  };
  const toggle = (c: number, to?: boolean) => setOpen((o) => {
    const n = new Set(o);
    if (to ?? !n.has(c)) n.add(c); else n.delete(c);
    return n;
  });

  useEffect(() => {
    let live = true;
    // Back / Forward too: the shown page's chapter opens and the tree's cursor moves to it (not after Home).
    if (quiet.current) quiet.current = false;
    else {
      setHomed(false);
      setOpen((o) => (o.has(toc.pages[page].chapter) ? o : new Set([...o, toc.pages[page].chapter])));
      setCursor(`p${page}`);
    }
    setErr(null);
    loadHelpPage(toc, page).then((h) => { if (live) { setHtml(h); pane.current?.scrollTo?.(0, 0); } },
      (e: Error) => { if (live) { setHtml(null); setErr(`This page could not be loaded: ${e.message}`); } });
    return () => { live = false; };
  }, [page]);

  useEffect(() => {
    if (tab !== 'search' || !query.trim() || texts) return;
    void searchN;
    let live = true;
    setSearchErr(null);
    loadTexts(toc).then((t) => { if (live) setTexts(t); },
      (e: Error) => { if (live) setSearchErr(`The guide's pages could not be searched: ${e.message}`); });
    return () => { live = false; };
  }, [tab, query, searchN]);

  // The keys pressed inside the window, and the focus (see the header comment).
  const state = useRef({ rows, cursor: cursorRow, go, toggle, open });
  state.current = { rows, cursor: cursorRow, go, toggle, open };
  useEffect(() => {
    const opener = returnFocus ?? { el: document.activeElement as HTMLElement | null, fallback: null };
    tree.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.focus();
    /** What Tab cycles through (only what is rendered exists: the tabs' panes are rendered conditionally). */
    const focusables = () => Array.from(box.current?.querySelectorAll<HTMLElement>('button, input, [tabindex="0"]') ?? [])
      .filter((x) => !x.hasAttribute('disabled'));
    const key = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (!box.current || !t || !box.current.contains(t)) return; // non-modal: a key elsewhere is the app's
      e.stopImmediatePropagation(); // the app's and the Manage sections dialog's keys do not see it
      if (e.key === 'Escape') { e.preventDefault(); done.current(); return; }
      if (e.key === 'Tab') {
        const f = focusables();
        if (f.length) {
          const i = f.indexOf(t);
          e.preventDefault();
          f[e.shiftKey ? (i <= 0 ? f.length - 1 : i - 1) : (i === f.length - 1 ? 0 : i + 1)].focus();
        }
        return;
      }
      const link = t.closest<HTMLElement>('[data-help-page]');
      if (link && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); state.current.go(Number(link.dataset.helpPage)); return; }
      if (!t.closest('.hv-tree')) return;
      const s = state.current;
      const i = s.rows.findIndex((r) => rowKey(r) === s.cursor);
      const r = s.rows[i];
      const move = (j: number) => {
        const to = s.rows[Math.max(0, Math.min(s.rows.length - 1, j))];
        setCursor(rowKey(to));
        requestAnimationFrame(() => tree.current?.querySelector<HTMLElement>(`[data-row="${rowKey(to)}"]`)?.focus());
      };
      if (e.key === 'ArrowDown') { e.preventDefault(); move(i + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); move(i - 1); }
      else if (!r) return;
      else if (e.key === 'ArrowRight' && r.kind === 'ch') { e.preventDefault(); s.toggle(r.c, true); }
      else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (r.kind === 'ch') s.toggle(r.c, false);
        else move(s.rows.findIndex((x) => x.kind === 'ch' && x.c === data.toc.pages[r.p].chapter));
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (r.kind === 'ch') s.toggle(r.c); else s.go(r.p);
      }
    };
    window.addEventListener('keydown', key, true);
    return () => {
      window.removeEventListener('keydown', key, true);
      // The opener may be gone (a Help button inside a drop-down panel that closed): its panel's toolbar button then.
      const to = opener.el?.isConnected ? opener.el : opener.fallback?.isConnected ? opener.fallback : null;
      to?.focus?.();
    };
  }, []);

  /** Drag the window by its title bar (not by its Close button). */
  const drag = (e: PointerEvent) => {
    if ((e.target as HTMLElement).closest('button') || e.button !== 0) return;
    e.preventDefault();
    const sx = e.clientX - pos.x, sy = e.clientY - pos.y;
    const move = (m: PointerEvent) => setPos({
      x: Math.max(-800, Math.min(window.innerWidth - 60, m.clientX - sx)), y: Math.max(0, Math.min(window.innerHeight - 30, m.clientY - sy)) });
    const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };

  const onPageClick = (e: MouseEvent) => {
    const link = (e.target as HTMLElement).closest<HTMLElement>('[data-help-page]');
    if (link) { e.preventDefault(); go(Number(link.dataset.helpPage)); }
  };

  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const found = texts && words.length ? toc.pages.map((_, i) => i).filter((i) => {
    const t = `${toc.pages[i].name} ${texts[i]}`.toLowerCase();
    return words.every((w) => t.includes(w));
  }) : [];
  const pageLink = (p: number, label = toc.pages[p].name) => (
    <button type="button" class={`hv-item${p === page ? ' sel' : ''}`} onClick={() => go(p)}>{label}</button>
  );

  return (
    <div class="hv-wrap">
      <div class="hv" role="dialog" aria-modal="false" aria-label={HELP_TITLE} ref={box} style={{ left: `${pos.x}px`, top: `${pos.y}px` }}>
        <div class="hv-titlebar" onPointerDown={drag}>
          <span>{HELP_TITLE}</span>
          <button type="button" class="hv-close" aria-label="Close" title="Close" onClick={onClose}>×</button>
        </div>
        <div class="hv-body">
          <div class="hv-side">
          <div class="hv-toolbar">
            <div class="hv-tabs" role="tablist">
              {(['contents', 'index', 'search'] as Tab[]).map((t) => (
                <button key={t} type="button" role="tab" class={`hv-tab${tab === t ? ' on' : ''}`} aria-selected={tab === t}
                  aria-label={TAB_LABEL[t]} title={TAB_LABEL[t]} onClick={() => setTab(t)}><TabIco t={t} /></button>
              ))}
            </div>
            <button type="button" class="hv-tool" aria-label="Back" title="Back" disabled={hist.at === 0}
              onClick={() => setHist((h) => ({ ...h, at: h.at - 1 }))}>◁</button>
            <button type="button" class="hv-tool" aria-label="Forward" title="Forward" disabled={hist.at >= hist.list.length - 1}
              onClick={() => setHist((h) => ({ ...h, at: h.at + 1 }))}>▷</button>
            <button type="button" class="hv-tool" aria-label="Home" title="Home" onClick={home}>⌂</button>
            <button type="button" class="hv-tool" aria-label="Print" title="Printing the guide is not available yet" disabled>⎙</button>
          </div>
          <div class="hv-left">
            {tab === 'contents' && (
              <div class="hv-tree" role="tree" aria-label="Contents" ref={tree}>
                {rows.map((r) => {
                  const k = rowKey(r);
                  if (r.kind === 'ch') {
                    const isOpen = open.has(r.c);
                    return (
                      <div key={k} class="hv-row hv-ch" role="treeitem" aria-expanded={isOpen} aria-selected={false} data-row={k}
                        tabIndex={cursorRow === k ? 0 : -1} onClick={() => { setCursor(k); toggle(r.c); }}>
                        <span class="hv-pm" aria-hidden="true">{isOpen ? '−' : '+'}</span>
                        {isOpen ? <BookOpen /> : <BookClosed />}
                        <span class="hv-label" title={toc.chapters[r.c].name}>{toc.chapters[r.c].name}</span>
                      </div>
                    );
                  }
                  return (
                    <div key={k} class={`hv-row hv-pg${r.p === page && !homed ? ' sel' : ''}`} role="treeitem" aria-selected={r.p === page && !homed} data-row={k}
                      tabIndex={cursorRow === k ? 0 : -1} title={toc.pages[r.p].desc} onClick={() => go(r.p)}>
                      <PageIco /><span class="hv-label">{toc.pages[r.p].name}</span>
                    </div>
                  );
                })}
              </div>
            )}
            {tab === 'index' && (
              <ul class="hv-list" aria-label="Index">
                {index.map((r, i) => <li key={i}>{pageLink(r.target, r.name)}</li>)}
              </ul>
            )}
            {tab === 'search' && (
              <div class="hv-search">
                {/* b17 5-help-search-tab.png: a text box and a search button over an empty list; the search runs on the
                    button (or Enter), not as you type */}
                <form class="hv-search-row" onSubmit={(e) => { e.preventDefault(); setQuery(draft); setSearchN((n) => n + 1); }}>
                  <input type="search" aria-label="Search the guide" value={draft}
                    onInput={(e) => setDraft((e.target as HTMLInputElement).value)} />
                  <button type="submit" class="hv-search-go" aria-label="Search" title="Search"><TabIco t="search" /></button>
                </form>
                {searchErr && <p class="hv-err" role="alert">{searchErr}</p>}
                {words.length > 0 && !texts && !searchErr && <p class="hv-note">Searching…</p>}
                {texts && words.length > 0 && !found.length && <p class="hv-note">No topics found.</p>}
                <ul class="hv-list">{found.map((p) => <li key={p}>{pageLink(p)}</li>)}</ul>
              </div>
            )}
          </div>
          </div>
          <div class="hv-page" ref={pane} tabIndex={0} aria-label={toc.pages[page]?.name} onClick={onPageClick}
            style={{ zoom: ZOOMS[zoom] }}>
            {err ? <p class="hv-err" role="alert">{err}</p>
              : html !== null ? <div class="hv-doc" data-page={toc.pages[page].source} dangerouslySetInnerHTML={{ __html: html }} />
                : <p class="hv-note">Loading…</p>}
          </div>
        </div>
        <div class="hv-bottom">
          <span class="hv-grp">
            <button type="button" class="hv-sm" aria-label="Previous topic" title="Previous topic" disabled={page <= 0} onClick={() => go(page - 1)}>▲</button>
            <button type="button" class="hv-sm" aria-label="Next topic" title="Next topic" disabled={page >= toc.pages.length - 1} onClick={() => go(page + 1)}>▼</button>
          </span>
          <span class="hv-grp">
            <button type="button" class="hv-sm hv-a1" aria-label="Smaller text" title="Smaller text" disabled={zoom <= 0} onClick={() => setZoom(zoom - 1)}>A</button>
            <button type="button" class="hv-sm hv-a2" aria-label="Larger text" title="Larger text" disabled={zoom >= ZOOMS.length - 1} onClick={() => setZoom(zoom + 1)}>A</button>
          </span>
          <span class="hv-grp">
            <button type="button" class="hv-sm" aria-label="Expand all" title="Expand all" onClick={() => setOpen(new Set(toc.chapters.map((_, c) => c)))}>⊞</button>
            <button type="button" class="hv-sm" aria-label="Collapse all" title="Collapse all" onClick={() => setOpen(new Set())}>⊟</button>
          </span>
        </div>
      </div>
    </div>
  );
}
