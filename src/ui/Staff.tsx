// The staff pane: StaffItems → systems (core layout at the pane's width) → SVG, one <svg> per system.
// Geometry lives in staffGeometry.ts (pure, unit-tested); this file only maps shapes to elements.
//
// Performance: the systems' drawing depends on the layout only (memoised once per layout); the highlight (gray box,
// the sung note drawn darker) is an overlay computed per system by staffHighlights. SystemSvg and its static
// content are memoised, so a per-note update re-renders the staff and only the system(s) whose overlay changed.
import { memo } from 'preact/compat';
import { useCallback, useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { ReadingRow } from '../core/readings';
import type { StaffItem } from '../core/staff/model';
import { WORD_GAP, layoutSystems, type System } from '../core/staff/layout';
import { NO_DECOR, type StaffDecor } from '../core/staff/decor';
import { HEAD_RX, HEAD_RY, drawSystem, evShapes, staffHighlights, sylBox, type Box, type Head, type Hit, type Line, type SystemDraw, type Text, type WordRef } from './staffGeometry';
import { useMark, type MarkStore } from './markStore';

/** The original's staff lyrics are Arial 14px (m3a/m3c, tt-3k0): its spacing is measured with that face's widths. */
export const LYRIC_FONT = "14px Arial, 'Liberation Sans', Arimo, Helvetica, sans-serif";
/** The lyric face for Hebrew syllables ("Use Hebrew under music"); styles.css `.system .lyric.he` matches it. */
export const HEB_LYRIC_FONT = "17px 'Ezra SIL', serif";
const isHebrew = (text: string) => /[\u05D0-\u05EA]/.test(text);
const PAD_X = 12;

let ctx: CanvasRenderingContext2D | null = null;
let ctxFont = '';
const widths = new Map<string, number>();
/** Lyric text width in px, measured with the font the SVG uses; cached by (text, bold). */
export function measureLyric(text: string, bold: boolean): number {
  const k = (bold ? '1' : '0') + text;
  const hit = widths.get(k);
  if (hit !== undefined) return hit;
  ctx ??= document.createElement('canvas').getContext('2d');
  if (typeof window !== 'undefined' && window.__staffRenders) window.__staffRenders.measures++;
  let w: number;
  if (!ctx) w = text.length * 7;
  else {
    const font = (bold ? '700 ' : '') + (isHebrew(text) ? HEB_LYRIC_FONT : LYRIC_FONT);
    if (ctxFont !== font) { ctx.font = font; ctxFont = font; }
    w = ctx.measureText(text).width;
  }
  widths.set(k, w);
  return w;
}
/** Forget measured widths (the web font has loaded, so they change). */
export function resetLyricCache() { widths.clear(); ctxFont = ''; }

type Props = {
  items: StaffItem[];
  rows: ReadingRow[];
  /** barlines, end bar and section marker for this reading type (core/staff/decor.ts) */ decor?: StaffDecor;
  /** the selected word (boxed when not playing), or the sung word */ current: WordRef | null;
  /** the room after a word's lyric (core/staff/layout.ts wordGap; default WORD_GAP) */ wordGap?: number;
  /** the continuation mark ("-->" under Hebrew lyrics; default "__") */ extender?: string;
  /** the index mark being sung; read only while `playing` */ mark: MarkStore;
  playing: boolean;
  /** a click on a note or lyric; `shift`: Shift held (extends a range, tt-1j8) */
  onPick(verse: number, word: number, shift?: boolean): void;
  /** the words of a multi-word range, boxed as one span per system (tt-1j8) */
  range?: readonly WordRef[] | null;
  /** a double-click on a note or lyric: play that word (tt-1j8; m553-dbl-score) */
  onActivate?(verse: number, word: number): void;
  /** glyphs that, leading a lyric, are drawn apart in their own colour (the prayers' nusach symbols, teal: `.lyric .nsym`) */
  lyricMarks?: readonly string[];
  /** the selected syllable of `current`: when given (and nothing is sung), the box covers that syllable's notes only */
  currentSyl?: number | null;
  /** words ("verse.word") ending a phrase: a short raised red bar before the next phrase (the prayers' EOP, phraseBars) */
  phraseEnds?: ReadonlySet<string>;
  /** verses whose lyrics, hyphens and extenders are drawn in the alternate colour (`.alt`: the prayers' maroon verses,
   *  b19 2 Zochreinu; prayers/staff.ts altVerses) */
  altVerses?: ReadonlySet<number>;
  /** verses whose lyrics, hyphens and extenders are drawn teal (`.rep`: the regular text an option passage replaces,
   *  reference b33 4 Kaddish V10; prayers/staff.ts replacedVerses) */
  replacedVerses?: ReadonlySet<number>;
  /** changes on each tab click (App's jump counter): the next system brought into view goes to the pane's TOP
   *  (R-STAFF-TAB-TOP, reference b55/b56), not just into view */
  jumpN?: number;
};

/** How far to scroll the staff pane (px, + = down) to show the system at `sys` in the pane at `pane` (client rects).
 *  `top`: a tab click (R-STAFF-TAB-TOP): the system goes to the pane's top, 4px down, as the original puts the tab's
 *  first system (b55 e55-*-staff0, b56 e56-*-staff and 7-exo40-…-full: the Maftir's row at the top, the row above it
 *  cut off). Otherwise the least scroll that shows it (playback and clicks; the original's: UNVERIFIED). */
export function staffScroll(pane: { top: number; bottom: number }, sys: { top: number; bottom: number }, top = false): number {
  if (top || sys.top < pane.top) return sys.top - pane.top - 4;
  if (sys.bottom > pane.bottom) return Math.min(sys.bottom - pane.bottom + 4, sys.top - pane.top - 4);
  return 0;
}

/** The length of the lyric's leading mark (the longest of `marks` it starts with), 0 when none. */
export function leadingMark(text: string, marks: readonly string[] | undefined): number {
  let n = 0;
  for (const m of marks ?? []) if (m && m.length > n && text.startsWith(m) && text.length > m.length) n = m.length;
  return n;
}

/** Where the phrase bars go (phraseBars): `starts`, the words ("verse.word") that follow a phrase-ending word; `last`,
 *  a phrase-ending word with no word after it. */
export type PhraseBarKeys = { starts: ReadonlySet<string>; last: ReadonlySet<string> };
export function phraseBarKeys(items: readonly StaffItem[], ends: ReadonlySet<string> | undefined): PhraseBarKeys {
  const starts = new Set<string>(), last = new Set<string>();
  if (!ends?.size) return { starts, last };
  let prev: string | null = null;
  for (const it of items) {
    if (it.kind !== 'note') continue;
    const k = `${it.verse}.${it.word}`;
    if (k === prev) continue;
    if (prev !== null && ends.has(prev)) starts.add(k);
    prev = k;
  }
  if (prev !== null && ends.has(prev)) last.add(prev);
  return { starts, last };
}

/** The phrase bars of one system, raised on the lyric line (demo-shabbat-avot.png at 1:1: 17px tall, its foot 6px above
 *  the lyric baseline). Where (b7 7-phrasebar-*-2.5x.png, reference msg 51002): in the lyric row just left of the NEXT
 *  phrase's first syllable (its nusach symbol included), so after any rest (in 2.1 under the barline there); the last
 *  phrase's at the end, right of its last item (in 2.1 under the final double bar: our prayer staff draws no bar lines).
 *  A next phrase that starts a new system has its bar at that system's start (UNVERIFIED). */
export function phraseBars(d: SystemDraw, keys: PhraseBarKeys | undefined): Line[] {
  if (!keys || (!keys.starts.size && !keys.last.size)) return [];
  const first = new Map<string, Hit>(), end = new Map<string, Hit>();
  for (const h of d.hits) {
    const k = `${h.verse}.${h.word}`;
    if (keys.starts.has(k) && h.note) { const p = first.get(k); if (!p || h.x < p.x) first.set(k, h); }
    if (keys.last.has(k)) { const p = end.get(k); if (!p || h.x >= p.x) end.set(k, h); }
  }
  const bar = (x: number): Line => { const xx = Math.round(x) + 0.5; return { x1: xx, y1: d.lyricY - 23, x2: xx, y2: d.lyricY - 6 }; };
  return [...[...first.values()].map((h) => bar(h.bx1 - 2)), ...[...end.values()].map((h) => bar(h.x + h.width + 2))];
}

export function T({ t, cls, marks, alt, rep }: { t: Text; cls: string; marks?: readonly string[]; alt?: ReadonlySet<number>; rep?: ReadonlySet<number> }) {
  const c = `${cls}${t.bold ? ' b' : ''}${isHebrew(t.text) ? ' he' : ''}${t.verse !== undefined && alt?.has(t.verse) ? ' alt' : ''}${t.verse !== undefined && rep?.has(t.verse) ? ' rep' : ''}`;
  const n = leadingMark(t.text, marks);
  return <text class={c} x={t.x} y={t.y} text-anchor={t.anchor ?? 'start'}>
    {n ? <><tspan class="nsym">{t.text.slice(0, n)}</tspan>{t.text.slice(n)}</> : t.text}</text>;
}

export function HeadEl({ h, cls }: { h: Head; cls: string }) {
  if (h.unknown) {
    const r = HEAD_RY + 0.5;
    return (
      <g class={`${cls} x`} aria-label="unknown pitch">
        <title>unknown pitch (no PITCH in the melody data)</title>
        <line x1={h.cx - r} y1={h.cy - r} x2={h.cx + r} y2={h.cy + r} />
        <line x1={h.cx - r} y1={h.cy + r} x2={h.cx + r} y2={h.cy - r} />
      </g>
    );
  }
  return <ellipse class={`${cls}${h.open ? ' open' : ''}`} cx={h.cx} cy={h.cy}
    rx={h.open ? HEAD_RX - 0.6 : HEAD_RX} ry={h.open ? HEAD_RY - 0.6 : HEAD_RY} transform={`rotate(-20 ${h.cx} ${h.cy})`} />;
}

/** Everything that does not change with the highlight. Memoised: a highlight change never re-diffs it. (Also the
 *  mobile reader's staff strip: src/mobile/StaffView.tsx.) */
export const SystemStatic = memo(function SystemStatic({ d, onPick, onActivate, marks, ends, alt, rep }: { d: SystemDraw; onPick: Props['onPick']; onActivate: (v: number, w: number) => void;
  marks?: readonly string[]; ends?: PhraseBarKeys; alt?: ReadonlySet<number>; rep?: ReadonlySet<number> }) {
  return (
    <>
      <g class="staff-lines">{d.staffLines.map((l, i) => <line key={i} x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} />)}</g>
      <text class="clef" x={d.clef.x} y={d.clef.y}>{d.clef.text}</text>
      <g class="ledgers">{d.ledgers.map((l, i) => <line key={i} x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} />)}</g>
      {d.slurs.map((p, i) => <path key={i} class="slur" d={p} />)}
      {d.stems.map((l, i) => <line key={i} class="stem" x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} />)}
      {d.flags.map((f, i) => <path key={i} class="flag" d={f.d} />)}
      {d.heads.map((h) => <HeadEl key={h.ev} h={h} cls="head" />)}
      {d.dots.map((p, i) => <circle key={i} class="dot" cx={p.x} cy={p.y} r={1.4} />)}
      {d.accidentals.map((t, i) => <T key={i} t={t} cls="acc" />)}
      {d.quarterArrows.map((t, i) => <T key={i} t={t} cls="qtr" />)}
      {d.rests.map((t, i) => <T key={i} t={t} cls="rest" />)}
      <g class="bars">{d.barlines.map((l, i) => <line key={i} x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} />)}</g>
      {d.timeSigs.map((t, i) => <T key={i} t={t} cls="timesig" />)}
      {d.barLabels.map((t, i) => <T key={i} t={t} cls="barlabel" />)}
      {d.labels.map((t, i) => <T key={i} t={t} cls="vlabel" />)}
      {d.markers.map((t, i) => <T key={i} t={t} cls="vmarker" />)}
      {d.lyrics.map((t, i) => <T key={i} t={t} cls="lyric" marks={marks} alt={alt} rep={rep} />)}
      {phraseBars(d, ends).map((l, i) => <line key={`pb${i}`} class="phrase-bar" x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} />)}
      {d.hyphens.map((t, i) => <T key={i} t={t} cls="lyric" alt={alt} rep={rep} />)}
      {d.extenders.map((t, i) => <T key={i} t={t} cls="lyric" alt={alt} rep={rep} />)}
      {d.tropes.map((t, i) => <text key={i} class="trope" x={t.x} y={t.y} text-anchor="middle" aria-hidden="true">{t.text}</text>)}
      {d.hits.map((h) => (
        <rect key={h.ev} class="hit" x={h.x} y={0} width={h.width} height={d.height} data-word={`${h.verse}.${h.word}`}
          onClick={(e) => onPick(h.verse, h.word, e.shiftKey)} onDblClick={() => onActivate(h.verse, h.word)} />
      ))}
    </>
  );
});

/** Counters for the per-note check (scripts/staff-perf.ts sets window.__staffRenders and reads it): SystemSvg
 *  renders and uncached lyric measurements. */
declare global { interface Window { __staffRenders?: { systems: number; measures: number }; /** draw every system (no windowing) */ __staffAll?: boolean } }

type SysProps = { d: SystemDraw; onPick: Props['onPick']; onActivate: (v: number, w: number) => void; box: Box | null; ev: number | null; index: number;
  marks?: readonly string[]; ends?: PhraseBarKeys; alt?: ReadonlySet<number>; rep?: ReadonlySet<number> };
const SystemSvg = memo(function SystemSvg({ d, onPick, onActivate, box, ev, index, marks, ends, alt, rep }: SysProps) {
  if (typeof window !== 'undefined' && window.__staffRenders) window.__staffRenders.systems++;
  const cur = useMemo(() => (ev === null ? null : evShapes(d, ev)), [d, ev]);
  return (
    <svg class="system" data-sys={index} width={d.width} height={d.height} viewBox={`0 0 ${d.width} ${d.height}`} role="img">
      {box && <rect class="staff-box" x={box.x} y={box.y} width={box.w} height={box.h} rx={3} />}
      <SystemStatic d={d} onPick={onPick} onActivate={onActivate} marks={marks} ends={ends} alt={alt} rep={rep} />
      {cur && (
        <g class="cur-layer">
          {cur.stems.map((l, i) => <line key={i} class="stem cur" x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} />)}
          {cur.flags.map((f, i) => <path key={i} class="flag cur" d={f.d} />)}
          {cur.heads.map((h) => <HeadEl key={h.ev} h={h} cls="head cur" />)}
          {cur.dots.map((p, i) => <circle key={i} class="dot cur" cx={p.x} cy={p.y} r={1.4} />)}
          {cur.rests.map((t, i) => <T key={i} t={t} cls="rest cur" />)}
        </g>
      )}
    </svg>
  );
});

/** A width change re-lays the staff out this long after the width last changed (ms). */
const STAFF_RESIZE_MS = 250;

export function Staff({ items, rows, decor = NO_DECOR, current, wordGap = WORD_GAP, extender, mark, playing, onPick, range = null, onActivate,
  lyricMarks, phraseEnds, currentSyl = null, altVerses, replacedVerses, jumpN }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    // A width change lays the staff out again once the width has settled, after the text's own fit (ReadingView,
    // 60 ms): a whole reading's staff took ~140 ms of every resize frame ahead of the text (tt-8hr Stage 3).
    let timer: ReturnType<typeof setTimeout> | undefined;
    const ro = new ResizeObserver(() => { clearTimeout(timer); timer = setTimeout(() => setWidth(el.clientWidth), STAFF_RESIZE_MS); });
    ro.observe(el);
    setWidth(el.clientWidth);
    return () => { clearTimeout(timer); ro.disconnect(); };
  }, []);
  // Lyrics are measured with the real font: lay out again once it has loaded.
  const [fontsReady, setFontsReady] = useState(false);
  useEffect(() => { void document.fonts.ready.then(() => { resetLyricCache(); setFontsReady(true); }); }, []);

  // A stable click handler, so the memoised systems never re-render because App re-rendered.
  const pickRef = useRef(onPick);
  pickRef.current = onPick;
  const pick = useCallback((v: number, w: number, shift?: boolean) => pickRef.current(v, w, shift), []);
  const activateRef = useRef(onActivate);
  activateRef.current = onActivate;
  const activate = useCallback((v: number, w: number) => activateRef.current?.(v, w), []);

  const inner = Math.max(240, width - 2 * PAD_X - 4);
  const layout = useMemo<{ systems: System[] } | { error: string }>(() => {
    if (!width) return { systems: [] };
    try { return { systems: layoutSystems(items, rows, inner, measureLyric, decor, wordGap, extender) }; } catch (e) { return { error: (e as Error).message }; }
  }, [items, rows, decor, inner, width, fontsReady, wordGap, extender]);
  // Per-system geometry: depends on the layout only, never on the highlight.
  const draws = useMemo(() => 'systems' in layout
    ? layout.systems.map((s) => drawSystem(s, { measure: measureLyric, width: inner, extender }))
    : [], [layout]);
  const barKeys = useMemo(() => (phraseEnds?.size ? phraseBarKeys(items, phraseEnds) : undefined), [items, phraseEnds]);

  const sungEv = useMark(mark);
  const hl = useMemo(() => {
    const h = staffHighlights(draws, playing ? sungEv : null, current, range);
    if (currentSyl === null || (playing && sungEv !== null) || (range && range.length > 1)) return h;
    const sylOf = new Map<number, number>();
    for (const it of items) if (it.kind === 'note') sylOf.set(it.ev, it.syl);
    const boxes = draws.map((d) => sylBox(d, current, (ev) => sylOf.get(ev) === currentSyl) ?? undefined);
    return boxes.some(Boolean) ? { ...h, boxes } : h;
  }, [draws, playing, sungEv, current?.verse, current?.word, range, currentSyl, items]);

  // New items (another part): back to the top. Then keep the highlighted system in view.
  useEffect(() => { const pane = box.current?.parentElement; if (pane) pane.scrollTop = 0; }, [items]);
  // A tab click (jumpN changed): the next focus goes to the top (R-STAFF-TAB-TOP).
  const toTop = useRef(false);
  const lastJump = useRef(jumpN);
  if (jumpN !== lastJump.current) { lastJump.current = jumpN; toTop.current = jumpN !== undefined; }
  useEffect(() => {
    const pane = box.current?.parentElement;
    const el = hl.focus >= 0 ? box.current?.querySelector<SVGSVGElement>(`svg[data-sys="${hl.focus}"]`) : null;
    if (!pane || !el) return;
    const dy = staffScroll(pane.getBoundingClientRect(), el.getBoundingClientRect(), toTop.current);
    toTop.current = false;
    if (dy) pane.scrollTop += dy;
  }, [draws, hl.focus]);

  // The continuous reading's staff is the whole reading (tt-8hr: B'reisheet 156 systems, Tehillim Book 5 several
  // hundred): only the systems near the pane's view are drawn; the others are blank blocks of the same height (the
  // scroll range is unchanged). The highlighted system is always drawn. No layout (happy-dom): every system is drawn;
  // window.__staffAll draws every system (the E2E scripts that read the whole staff).
  const [view, setView] = useState<{ top: number; h: number }>({ top: 0, h: 0 });
  useEffect(() => {
    const pane = box.current?.parentElement;
    if (!pane) return;
    let raf = 0;
    const read = () => { raf = 0; setView((v) => (v.top === pane.scrollTop && v.h === pane.clientHeight ? v : { top: pane.scrollTop, h: pane.clientHeight })); };
    const later = () => { if (!raf) raf = requestAnimationFrame(read); };
    pane.addEventListener('scroll', later, { passive: true });
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(later);
    ro?.observe(pane);
    read();
    return () => { pane.removeEventListener('scroll', later); ro?.disconnect(); if (raf) cancelAnimationFrame(raf); };
  }, []);
  const all = !view.h || (typeof window !== 'undefined' && !!window.__staffAll);
  let y = 0;
  return (
    <div ref={box} class="staff-view">
      {'error' in layout && <p class="staff-msg" role="alert">The staff could not be laid out: {layout.error}</p>}
      {draws.map((d, i) => {
        const y0 = y;
        y += d.height;
        const near = all || i === hl.focus || (y > view.top - 2 * view.h && y0 < view.top + 3 * view.h);
        return near
          ? <SystemSvg key={i} index={i} d={d} onPick={pick} onActivate={activate} box={hl.boxes[i] ?? null} ev={hl.evs[i] ?? null}
            marks={lyricMarks} ends={barKeys} alt={altVerses} rep={replacedVerses} />
          : <div key={`p${i}`} class="system-ph" data-sys={i} style={{ height: `${d.height}px` }} />;
      })}
    </div>
  );
}
