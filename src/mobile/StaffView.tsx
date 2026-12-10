// The mobile reader's music staff (slice 4, tt-ri6s.12; owner request): the shown tab's staff (ui/tabStaff.ts: the
// notes, rests and lyrics the workalike draws for this reading, melody and tab) as one horizontal strip that scrolls
// sideways INSIDE its own box (touch-action pan-x, overscroll contained), never the page. The sung note is boxed and
// drawn in the accent, and kept in view; with nothing sung, the cursor's word is boxed. A tap on a note is a tap on its
// word (as in the text). The drawing is the workalike's (ui/Staff.tsx SystemStatic, memoised:
// a note change re-renders only the highlight overlay).
// The English (profile `enStaff`, default on; english.ts): under each system, below its lyrics and transliteration, each
// phrase's translation under its own notes (the classic pane's phrases), the sung or selected word's phrase marked.
import { useCallback, useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { StaffItem } from '../core/staff/model';
import type { StaffDecor } from '../core/staff/decor';
import type { ReadingRow } from '../core/readings';
import { HeadEl, SystemStatic, T, measureLyric, resetLyricCache } from '../ui/Staff';
import { evShapes, itemBox, systemOfEv, wordBox, type Box } from '../ui/staffGeometry';
import { evStripX, stripDraws, stripScroll, sungEv, type SungAt } from './staffStrip';
import { rowPhrases, staffPhrases } from './english';
import './staff.css';

/** The sung position, updated on every note: only the staff subscribes (the text re-renders per word). */
export type SungStore = { get(): SungAt | null; set(v: SungAt | null): void; subscribe(fn: () => void): () => void };
export function createSungStore(): SungStore {
  let v: SungAt | null = null;
  const subs = new Set<() => void>();
  return {
    get: () => v,
    set(n) {
      if (n === v || (n && v && n.tab === v.tab && n.offset === v.offset && n.local === v.local)) return;
      v = n; for (const f of [...subs]) f();
    },
    subscribe(fn) { subs.add(fn); return () => { subs.delete(fn); }; },
  };
}
function useSung(store: SungStore): SungAt | null {
  const [v, setV] = useState(store.get());
  useEffect(() => { setV(store.get()); return store.subscribe(() => setV(store.get())); }, [store]);
  return v;
}

type Props = {
  tab: string; items: StaffItem[]; rows: ReadingRow[]; decor: StaffDecor; againEv: number;
  sung: SungStore;
  /** the cursor's word key `${verse}.${word}` (TextView's keys) */ selected: string | null;
  /** a tap on a note: its word, as a tap on the word in the text (App onTap) */ onTap(key: string): void;
  /** the drawing's scale (the strip is larger when it is the whole view) */ scale: number;
  /** each phrase's English under its notes */ english?: boolean; /** the tab's book (its tropes, for the phrases) */ book?: string;
};

const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export function StaffView({ tab, items, rows, decor, againEv, sung, selected, onTap, scale, english = false, book = '' }: Props) {
  // lyrics are measured with the real font: lay out again once it has loaded
  const [fontsReady, setFontsReady] = useState(false);
  useEffect(() => { void document.fonts?.ready.then(() => { resetLyricCache(); setFontsReady(true); }); }, []);
  const draws = useMemo(() => {
    try { return stripDraws(items, rows, decor, measureLyric); } catch { return null; }
  }, [items, rows, decor, fontsReady]);
  const notes = useMemo(() => items.filter((it) => it.kind === 'note' && !it.silent).length, [items]);

  const at = useSung(sung);
  const ev = sungEv(at, tab, againEv);
  const sel = useMemo(() => {
    if (!selected) return null;
    const [v, w] = selected.split('.').map(Number);
    return { verse: v, word: w };
  }, [selected]);
  const hl = useMemo(() => {
    const boxes: (Box | null)[] = [], evs: (number | null)[] = [];
    if (!draws) return { boxes, evs };
    const s = systemOfEv(draws, ev);
    draws.forEach((d, i) => {
      evs[i] = i === s ? ev : null;
      boxes[i] = ev !== null ? (i === s ? itemBox(d, ev) : null) : wordBox(d, sel);
    });
    return { boxes, evs };
  }, [draws, ev, sel]);

  // the English: each system's phrases under their notes, plain (jes: no phrase lit while singing or on a selection)
  const phrases = useMemo(() => (english ? rowPhrases(rows, book) : null), [english, rows, book]);
  const enOf = useMemo(() => (phrases && draws ? draws.map((d) => staffPhrases(d, phrases)) : null), [phrases, draws]);

  const pickRef = useRef(onTap);
  pickRef.current = onTap;
  const pick = useCallback((v: number, w: number) => pickRef.current(`${v}.${w}`), []);
  const none = useCallback(() => {}, []);

  // a new tab: back to the start; then keep the sung note (else the selected word) in view
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { box.current?.scrollTo?.({ left: 0 }); }, [items]);
  useEffect(() => {
    const el = box.current;
    if (!el || !draws) return;
    let x = evStripX(draws, ev);
    if (x === null && ev === null && sel) {
      const first = items.find((it) => it.kind === 'note' && it.verse === sel.verse && it.word === sel.word);
      x = first ? evStripX(draws, first.ev) : null;
    }
    if (x === null) return;
    const left = stripScroll({ left: el.scrollLeft, width: el.clientWidth }, x * scale);
    if (left !== null) el.scrollTo({ left, behavior: ev !== null && !reduced() ? 'smooth' : 'auto' });
  }, [draws, ev, sel, scale]);

  if (!draws) return <p class="m-error" role="alert">The staff could not be laid out.</p>;
  return (
    <div class="m-staff" ref={box} role="region" aria-label="Music staff" tabIndex={0} data-notes={notes} data-sung-ev={ev ?? ''}>
      <div class="m-staff-row">
        {draws.map((d, i) => {
          const cur = hl.evs[i] != null ? evShapes(d, hl.evs[i]) : null;
          const b = hl.boxes[i];
          const en = enOf?.[i];
          return (
            <div key={i} class="m-sys">
              <svg class="system" data-sys={i} width={d.width * scale} height={d.height * scale} viewBox={`0 0 ${d.width} ${d.height}`} role="img"
                aria-label={i === 0 ? 'Staff notation' : undefined}>
                {b && <rect class="staff-box" x={b.x} y={b.y} width={b.w} height={b.h} rx={3} />}
                <SystemStatic d={d} onPick={pick} onActivate={none} />
                {cur && (
                  <g class="cur-layer">
                    {cur.stems.map((l, k) => <line key={k} class="stem cur" x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} />)}
                    {cur.flags.map((f, k) => <path key={k} class="flag cur" d={f.d} />)}
                    {cur.heads.map((h) => <HeadEl key={h.ev} h={h} cls="head cur" />)}
                    {cur.dots.map((p, k) => <circle key={k} class="dot cur" cx={p.x} cy={p.y} r={1.4} />)}
                    {cur.rests.map((t, k) => <T key={k} t={t} cls="rest cur" />)}
                  </g>
                )}
              </svg>
              {en && en.length > 0 && (
                <div class="m-staff-en" lang="en" dir="ltr" style={{ paddingLeft: `${en[0].x * scale}px` }}>
                  {en.map((p) => (
                    <span key={p.key} class="m-staff-en-ph" data-ph={p.key} style={{ width: `${p.width * scale}px` }}>{p.text}</span>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
