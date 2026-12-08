import { recentLabel } from './recent';
import { Fragment, type VNode } from 'preact';
import { memo } from 'preact/compat';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { ReadingsDb } from '../core/readings';
import { tabParts, type Part, type SedrotOption, type SedrotReading } from '../core/catalog/sedrot';
import { renderVerse, type RenderedWord, type Segment } from '../core/notation/render';
import type { WordTrope } from '../core/tropes/dispatch';
import { MAFTIR_LABEL, drawnLineBreaks, englishLabel, englishRows, flowLines, layoutLines, pairedWrap, paragraphLayout, paragraphMargins, stackLines, stichographic,
  verseLines, verseTropes, boxHead, visualLines, startsMidLine, type EnRef, type LaidVerse, type Piece } from './layout';
import { stamSegments } from './stam';
import { hebrewPx } from './see';
import { COLUMN_EM, ColumnFit, FALLBACK_PX, anchorOf, restoreAnchor, scaled, type Anchor } from './fitWidth';
import { colorGroups, letterCount, versePhrases, type Phrases, type WordGroup } from '../core/tropes/colors';
import type { VerseRef } from '../core/melody/units';
import { inkLayers, markColors, markRgb, wordBackground } from './paint';
import { englishOnly, type EnglishOnly, type Prefs } from './store';
import { readingDoc, tabAt } from './doc';
import { SAT_MID, tintBg } from './print';
import { bookCode, bookHeading, bookName } from './books';

import { wordInfo, type WordInfo } from './wordInfo';
import { isReadPrefix } from './readerPlay';
export type { WordInfo } from './wordInfo';

/** Counters for the Tikkun pairing and the fit to the column width (tests/unit/tikkun-view.test.ts, fit-width.test.ts
 *  read them: `__hebrewFits` the measurements, `__hebrewSolves` the solves); `__hebrewFit` is the last fit (the base
 *  size, which rule set it), for the E2E. `__ttFitDebug` (E2E --break only): another column em, no anchor. */
declare global {
  interface Window {
    __enFlowMeasures?: number; __tikkunFlows?: number; __hebrewFits?: number; __hebrewSolves?: number; __hebrewSolveMs?: number; __hebrewFit?: { px: number; by: string } | null;
    __ttFitDebug?: { columnEm?: number; noAnchor?: boolean; /** the fit samples every line at both sizes (fitWidth.ts BIG_COLUMN off) */ exact?: boolean };
  }
}
/** The pane that scrolls the text (its nearest scrolling ancestor). */
function scrollerOf(el: Element | null): HTMLElement | null {
  for (let e = el?.parentElement ?? null; e; e = e.parentElement) {
    const o = getComputedStyle(e).overflowY;
    if (o === 'auto' || o === 'scroll') return e;
  }
  return null;
}
/** Resizes are solved once the width has settled (trailing, ms): about four frames of a drag standing still. 150 ms
 *  until tt-8hr Stage 3 (a whole reading's resize: 600 ms with 150, the browser's own relayout at the new width is
 *  the most of the rest). */
const RESIZE_DEBOUNCE_MS = 60;

type Props = {
  db: ReadingsDb;
  reading: SedrotReading;
  option: SedrotOption;
  part: Part;
  prefs: Prefs;
  selected: WordInfo | null;
  /** a click on a word; `shift`: Shift held (extends a range, tt-1j8) */
  onSelect(w: WordInfo, shift?: boolean): void;
  /** the words of a multi-word range (keys), each boxed like the selected word (tt-1j8; null: none) */
  range?: ReadonlySet<string> | null;
  /** a double-click on a word: play that word (tt-1j8) */
  onActivate?(w: WordInfo): void;
  /** Key (`verse.word`) of the word being chanted, highlighted and scrolled into view. */
  sung?: string | null;
  /** Reports the chanted word's info (ref, trope) for the status bar. */
  onSung?(w: WordInfo | null): void;
  /** How the part closes (ui/chant partFlagsFor): its last trope group is End of Aliyah / End of Book. */
  closing?: { endOfAliyah?: boolean; endOfBook?: boolean };
  /** The melody style's special-melody words (core/melody/passages melodyTips), underlined. */
  tips?: ((v: VerseRef, word: number) => string | null) | null;
  /** The printout's trope group background saturation (ui/print.ts tintBg; default: as shown). */
  bgSat?: number;
  /** The continuous reading (tt-8hr, ui/doc.ts docParts): the tabs drawn as ONE document, `part` among them. Absent:
   *  `part` alone (the one-tab mode: Print's sections, the view tests). Word keys are the document's (`${verse}.${word}`,
   *  verse over the whole document). */
  parts?: Part[];
  /** How each drawn tab closes (by tab key); `closing` is `part`'s when this is absent or says nothing. */
  closingOf?: (key: string) => { endOfAliyah?: boolean; endOfBook?: boolean } | undefined;
  /** Scroll tab `key`'s start to the top; again whenever `n` changes (a tab click, an open). */
  jump?: { key: string; n: number } | null;
};

// The `~yN` rows of readings.jsonl (est 10:4, hab 3:20, mal 3:25, rut 4:23) are NOT drawn (bead tt-kwx): the original
// ends Ruth at 4:22 in text and chant (docs/OBSERVED.md batch 9), and Esther's chant ends at 10:3.
type Verse = LaidVerse & { book: string; xlat: string; tropes: (WordTrope | null)[]; error?: string };

function segClass(s: Segment): string {
  const c = [`s-${s.t}`];
  if (s.size) c.push(s.size === 'large' ? 'big' : 'small');
  if (s.suspended) c.push('susp');
  if (s.kq) c.push(s.kq);
  return c.join(' ');
}

/** One segment; `wrap`: always its own span (the layers of a coloured word compare and colour them one by one). A plain
 *  function, not a component: a reading is tens of thousands of segments (tt-8hr), and a component per segment costs
 *  an instance each (and, in dev, @prefresh's per-component vnode list, quadratic in their number). */
export function seg(key: number, s: Segment, o: { text?: string; color?: string | null; wrap?: boolean } = {}): string | VNode {
  const cls = segClass(s), text = o.text ?? s.text;
  if (cls === 's-letter' && !o.color && !o.wrap) return text; // bare text: no Fragment (prefresh counts each, see above)
  return <span key={key} class={cls} style={o.color ? { color: o.color } : undefined}>{text}</span>;
}
export function Seg({ s, text = s.text, color, wrap }: { s: Segment; text?: string; color?: string | null; wrap?: boolean }) {
  return seg(0, s, { text, color, wrap });
}

/** One line of the text (and its English row): drawn again only when `sig` changes (ReadingView lineSig). */
const LineUnit = memo(function LineUnit({ render }: { sig: string; render: () => VNode[] }) {
  return render() as unknown as VNode; // an array of siblings: the line and its English row stay the column's children
}, (a, b) => a.sig === b.sig);

/** Memoised: re-renders when the selected or sung WORD changes, never per sung note (App passes stable callbacks). */
export const ReadingView = memo(function ReadingView({ db, reading, option, part, prefs, selected, onSelect, range = null, onActivate, sung = null, onSung,
  closing, tips, bgSat = SAT_MID, parts, closingOf, jump = null }: Props) {
  // The document (ui/doc.ts): each drawn tab's rows, then its megillah repeat (Part.again, e.g. Eichah 5:21 on the
  // Ch. 5 tab), laid out in runs (a heading or a book change starts one; lines run on across the other tab ends).
  // (with `parts`, not rebuilt when only the shown tab changes: the tab follows the selection and the chant)
  const doc = useMemo(() => readingDoc(parts ?? [part], db, tabParts(option)), [parts ?? part, db, option]);
  // tt-39v (b25/3a-banner.png): a section note on the reading's first run is drawn on the book line, before "[Book]"
  // ("(Sing first & last verses …)  [Isaiah]"), not above the text; a note on a later tab keeps its own line (m408).
  const r0 = doc.runs[0], t0 = doc.tabs[0];
  const leadNote = r0 && t0 && r0.from === 0 && r0.tab === t0.key && !r0.again && !r0.bookHead && t0.part.note && r0.heading === `(${t0.part.note})`
    ? r0.heading : null;
  const book = doc.tabs[0]?.book ?? part.range.book;
  const tehillim = book === 'psa';
  const closeOf = (k: string) => closingOf?.(k) ?? (k === part.key ? closing : undefined);

  const verses = useMemo<Verse[]>(() => doc.rows.map((row, i) => {
    const vb = tabAt(doc, i)?.book ?? book;
    let words: RenderedWord[] = [];
    let error: string | undefined;
    try {
      words = renderVerse(row.text, { book: vb, showUnknown: prefs.showUnknown, doubledOnce: prefs.doubledOnce });
    } catch (e) {
      error = `${bookCode(vb)} ${row.chapter}:${row.verse} could not be rendered: ${(e as Error).message}`;
    }
    return { chapter: row.chapter, verse: row.verse, book: vb, words, xlat: row.xlat, tropes: verseTropes(words, tehillim), error };
  }), [doc, book, tehillim, prefs.showUnknown, prefs.doubledOnce]);

  // M6 part 2, the Hebrew font: 'tropes' (pointed), 'stam-left' (Tikkun: STaM column left, pointed right, the lines
  // paired; no English, as the user's guide says), 'stam' (the STaM text alone). ui/stam.ts makes the STaM text.
  const tikkun = prefs.hebrewFont === 'stam-left';
  const stamOnly = prefs.hebrewFont === 'stam';
  const stacked = prefs.stackGroups;
  const para = paragraphLayout(option);
  const breaks = drawnLineBreaks(option, prefs.lineBreaks);
  // Rows of lines: the data's line breaks, the stacked phrases, or (Tikkun without the data's breaks) one verse a row.
  const lined = breaks || stacked || tikkun;
  const phrases = useMemo<Phrases[]>(() => verses.map((v) =>
    versePhrases(v.words.map((w, i) => ({ letters: letterCount(w.hebrew), trope: v.tropes[i] })), v.xlat, tehillim)), [verses, tehillim]);
  const lay = (vs: Verse[], offset: number) => stacked ? stackLines(vs, (v, w) => phrases[v]?.ofWord[w] ?? -1, offset)
    : breaks ? layoutLines(vs, true, offset) : tikkun ? verseLines(vs, offset) : layoutLines(vs, false, offset);
  // Each run's lines; a tab's first word carries its box (doc.ts ALIYAH_BOX) and its tab key (the scroll target).
  const runRows = useMemo(() => doc.runs.map((r) => {
    const ls = lay(verses.slice(r.from, r.to), r.from);
    for (const t of doc.tabs) {
      if (t.nMain === 0 || t.start < r.from || t.start >= r.to) continue;
      const p = ls.flat().find((x) => x.verse === t.start);
      if (p) { p.tabStart = t.key; if (t.box) p.box = t.box; if (t.label) p.label = t.label; }
    }
    // R-RUN-TAIL (layout.ts startsMidLine): a heading's run that starts mid scroll line draws that line at its end
    if (breaks && !stacked && r.heading !== null && ls[0]?.length) {
      const row = doc.rows[r.from];
      const pv = row.verse > 1 ? row.verse - 1 : db.lastVerse(row.book, row.chapter - 1);
      const prev = pv === undefined ? undefined : db.verse(row.book, row.verse > 1 ? row.chapter : row.chapter - 1, pv);
      let words: RenderedWord[] | null = null;
      try { words = prev ? renderVerse(prev.text, { book: verses[r.from]?.book ?? book }) : null; } catch { words = null; }
      if (startsMidLine(words)) ls[0][0].tail = true;
    }
    return ls;
  }), [doc, verses, breaks, stacked, tikkun, phrases, db]);
  // Tikkun without the data's breaks (tt-9ab, shots/6nr/4b): the verse rows are drawn once, their words measured in both
  // columns (tikFlowMeasure below), then re-cut into paired lines that flow across the verses (layout.ts pairedWrap).
  const tikFlow = tikkun && !breaks && !stacked;
  /** per run, the index of each paired line's first word */
  const [flowStarts, setFlowStarts] = useState<number[][] | null>(null);
  const runLines = useMemo(() => (tikFlow && flowStarts ? runRows.map((l, i) => flowLines(l, flowStarts[i] ?? [0])) : runRows), [tikFlow, flowStarts, runRows]);
  // End of Book (tt-2ct; shots/en6/4b, Gen 50:26): a rule across the column above the reading's last line. Seen on
  // Genesis only; drawn at every End of Book (the Torah books' last verses: core/catalog/chapters.ts BOOK_END).
  // R-EOB-RULE-HIGHLIGHT (reference b55 item 8): only with "Highlight trope groups colors on Trope text" on. en6/4b had it on
  // (Vaychi Maftir 50:26, the gray End of Book group under the rule); b55 8-lev27-maftir-trope-colours-full-scrolled.png
  // (B'har+B'chukotai Maftir, the same place in Leviticus: the reading's end) has it off, pausal colours on, and draws no
  // rule above 27:34's last line, nothing after it. UNVERIFIED: the STaM highlight's own tick (tikkun).
  const eobRun = (ri: number): boolean => {
    if (!prefs.tropeColors) return false;
    const r = doc.runs[ri], t = tabAt(doc, r.to - 1);
    return !!t && t.end === r.to && !!closeOf(t.key)?.endOfBook;
  };
  const closeSig = doc.tabs.map((t) => { const c = closeOf(t.key); return `${c?.endOfAliyah ? 1 : 0}${c?.endOfBook ? 1 : 0}`; }).join();

  // M6: trope groups (each tab's last group closes it: End of Aliyah / Book; a folded repeat closes in its place) and
  // phrases (selection box, English spans). Per tab, so the document's groups are each tab's as it showed alone.
  const groups = useMemo<(WordGroup | null)[][]>(() => doc.tabs.flatMap((t) => {
    const main = verses.slice(t.start, t.start + t.nMain), again = verses.slice(t.start + t.nMain, t.end);
    const c = closeOf(t.key);
    const close = { endOfAliyah: !!c?.endOfAliyah, endOfBook: !!c?.endOfBook };
    return [...colorGroups(main, { tehillim, ...(again.length ? {} : close) }), ...(again.length ? colorGroups(again, { tehillim, ...close }) : [])];
  }), [verses, doc, tehillim, closeSig]);
  const english = prefs.showEnglish && !tikkun;
  /** each run's first line index in the whole column */
  const runAt = useMemo(() => { let n = 0; return runLines.map((l) => { const a = n; n += l.length; return a; }); }, [runLines]);
  const allLines = useMemo(() => runLines.flat(), [runLines]);
  const enRows = useMemo(() => (english ? englishRows(allLines, (v, w) => phrases[v]?.ofWord[w] ?? -1) : []), [english, allLines, phrases]);

  // The box follows the sung word during playback, else the selected word.
  const cur = sung ?? selected?.key ?? null;
  const statN = useRef(0);
  const [curV, curW] = cur ? cur.split('.').map(Number) : [-1, -1];
  const curPh = curV >= 0 ? (phrases[curV]?.ofWord[curW] ?? -1) : -1;

  // A two-word oleh ve-yored is one box (layout.ts boxHead, reference b18 2c): its yored word selects, and is boxed with, the
  // oleh's word.
  const head = (vi: number, wi: number) => (verses[vi] ? boxHead(verses[vi].tropes, wi, tehillim) : wi);
  const boxKey = (p: Piece) => `${p.verse}.${head(p.verse, p.word)}`;
  const info = (vi: number, wi: number): WordInfo | null => wordInfo(book, verses, vi, wi, tips);
  const pick = (vi: number, wi: number, shift = false) => { const w = info(vi, wi); if (w) onSelect(w, shift); };
  const activate = (vi: number, wi: number) => { const w = info(vi, wi); if (w) onActivate?.(w); };
  // tt-1j8: a range boxes each of its words (not while chanting: the box follows the sung word).
  const inRange = (k: string) => !sung && !!range?.has(k);

  const heb = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!sung) { onSung?.(null); return; }
    const [vi, wi] = sung.split('.').map(Number);
    onSung?.(info(vi, wi));
    const el = heb.current?.querySelector(`[data-key="${sung}"]`);
    el?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    // again once laid out: the lines skipped over (content-visibility: auto) had estimated heights, and the ones now
    // drawn move the word (tt-8hr: the chant crossing into the next tab left the sung word below the view)
    if (!el || typeof requestAnimationFrame === 'undefined') return;
    const raf = requestAnimationFrame(() => { if (el.isConnected) el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); });
    return () => cancelAnimationFrame(raf);
  }, [sung, verses]);

  const lastTroped = useMemo(() => verses.map((v) => v.tropes.map((t) => !!t).lastIndexOf(true)), [verses]);
  const tipOf = (p: Piece): string | null => {
    if (!prefs.underlineMelodies || !tips) return null;
    const v = verses[p.verse];
    return v ? tips({ book: v.book, chapter: v.chapter, verse: v.verse }, p.word) : null;
  };

  // `stam`: the word in the STaM column (ui/stam.ts): bare letters, the STaM colours; no marks to colour. A STaM word
  // with no letters (a qere whose ketiv rides on the word before) draws nothing.
  const word = (p: Piece, stam = false) => {
    const v = verses[p.verse];
    const rw = v?.words[p.word];
    // A read prefix's stop (tt-1vl) is selectable but never boxed.
    const isCur = (cur === p.key || (!sung && cur === boxKey(p)) || inRange(boxKey(p))) && !isReadPrefix(rw?.segments);
    if (stam) return stamWord(p, isCur);
    const bg = tintBg(wordBackground({ colorsOn: prefs.tropeColors, group: groups[p.verse]?.[p.word]?.key ?? null, colors: prefs.groupColors,
      selected: isCur, inPhrase: curPh >= 0 && p.verse === curV && phrases[p.verse]?.ofWord[p.word] === curPh, english }), bgSat);
    const mw = rw ? { segments: p.segments, accents: rw.accents, trope: v.tropes[p.word] ?? null, last: p.word === lastTroped[p.verse] } : null;
    const mo = { tehillim, pausal: prefs.pausalColors, doubledOnce: prefs.doubledOnce };
    // Coloured marks (docs/UNICODE-DISPLAY.md G2; paint.ts inkLayers): the word itself stays whole and selectable, drawn
    // transparent; the ink is in aria-hidden layers in the same box, coloured per cluster.
    const inks = mw ? inkLayers(mw, mo) : null;
    const segColor = mw && !inks ? markColors(mw, mo).seg : null;
    return (
      <span
        class={`w${selected?.key === boxKey(p) ? ' sel' : ''}${inRange(boxKey(p)) ? ' in-range' : ''}${sung === p.key ? ' sung' : ''}${inks ? ' layered' : ''}`}
        style={bg ? { background: bg } : undefined}
        data-key={p.key}
        role="button"
        tabIndex={0}
        onClick={(e) => pick(p.verse, p.word, e.shiftKey)}
        onDblClick={() => activate(p.verse, p.word)}
        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); pick(p.verse, p.word); } }}
      >
        {inks ? (
          <>
            <span class="tx">{p.segments.map((s, i) => seg(i, s, { wrap: true }))}</span>
            {inks.map((ink) => (
              <span key={ink.kind} class={`ink ink-${ink.kind}`} aria-hidden="true">
                {ink.segs.map((g, i) => seg(i, p.segments[i], { text: g.text, color: g.color, wrap: true }))}
              </span>
            ))}
          </>
        ) : p.segments.map((s, i) => { const c = segColor?.(i); return seg(i, s, { color: c ? markRgb(c) : null }); })}
      </span>
    );
  };

  const stamWord = (p: Piece, isCur: boolean) => {
    const segs = stamSegments(p.segments, p.ketiv);
    const bg = tintBg(wordBackground({ colorsOn: prefs.stamColors, group: groups[p.verse]?.[p.word]?.key ?? null, colors: prefs.groupColors,
      selected: isCur, inPhrase: curPh >= 0 && p.verse === curV && phrases[p.verse]?.ofWord[p.word] === curPh, english }), bgSat);
    // The selected STaM word's hint (user's guide, image067: hovering the selected word pops up the word with its vowels
    // and tropes): a CSS ::after of `data-hint`, so it is never part of a selection or copy.
    const pointed = p.segments.map((x) => x.text).join('');
    const hint = selected?.key === p.key ? pointed : undefined;
    // In the Tikkun the STaM column repeats the pointed one: it is aria-hidden and its words are not Tab stops (a click
    // still selects). Alone (Torah STaM) the words are the buttons, and a screen reader also gets the pointed form.
    const own = !tikkun;
    return (
      <span class={`w stam-w${selected?.key === p.key ? ' sel' : ''}${inRange(p.key) ? ' in-range' : ''}${sung === p.key ? ' sung' : ''}`}
        style={bg ? { background: bg } : undefined} data-key={p.key} data-hint={hint} onClick={(e) => pick(p.verse, p.word, e.shiftKey)}
        onDblClick={() => activate(p.verse, p.word)}
        {...(own ? { role: 'button', tabIndex: 0, 'aria-description': pointed,
          onKeyDown: (e: KeyboardEvent) => { if (e.key === 'Enter') { e.preventDefault(); pick(p.verse, p.word); } } } : {})}>
        {segs.map((x, i) => seg(i, x))}
      </span>
    );
  };

  const cell = (p: Piece, li: number, tip: string | null, stam = false) => (
    <span class={`cell${tip ? ' tip' : ''}`} key={`${p.key}@${li}`} title={tip ?? undefined} data-tab-start={p.tabStart}>
      {/* the name is drawn by CSS (::before of data-box), so it is never part of a copy of the text */}
      {!stam && p.box && <span class="section-box" data-box={p.box} role="img" aria-label={p.box === MAFTIR_LABEL ? 'Maftir' : `Aliyah ${p.box}`} />}
      {!stam && p.label && <span class="section-label" data-label={p.label} role="note" aria-label={p.label} />}
      {!stam && p.vn && <sup class="vn" dir="ltr">{p.vn}</sup>}
      {!stam && p.ketiv && <span class="kt" title="Ketiv (as written)">{p.ketiv.map((s, i) => seg(i, s))}</span>}
      {word(p, stam)}
      {!stam && stacked && p.pmark && <span class="pmark" aria-label={p.pmark === 'P' ? 'Petucha' : 'Setuma'}>{p.pmark === 'P' ? 'פ' : 'ס'}</span>}
    </span>
  );

  // Words are separated by gap elements (a space, so copying keeps the words apart); in the line layout the gaps are
  // the flexible spacers that justify the line. Special melodies: each word of one is underlined, and so is the gap
  // between two words of the same one, so the line is continuous across the spaces (m6-gen-0-default); nothing wraps
  // the run, so the line still breaks and justifies as usual.
  // `stam`: the STaM column's line (its words with no letters left out).
  const renderLine = (all: Piece[], li: number, last: boolean, stam = false, eob = false) => {
    const line = stam ? all.filter((p) => stamSegments(p.segments, p.ketiv).length > 0) : all;
    const tipsOf = line.map(tipOf);
    return (
      <div class={`line${all.at(-1)?.paraEnd ? ' para-end' : ''}${last ? ' last' : ''}${eob ? ' eob' : ''}${all[0]?.tail ? ' tail' : ''}`} key={li} data-li={li}>
        {/* flat (flatMap): a nested array is a Fragment vnode each, and @prefresh's dev hooks are quadratic in those */}
        {line.flatMap((p, i) => [
          ...(i > 0 ? [<span class={`gap${tipsOf[i] && tipsOf[i] === tipsOf[i - 1] ? ' tip' : ''}`} key={`g${p.key}@${li}`}> </span>] : []),
          cell(p, li, tipsOf[i], stam),
        ])}
      </div>
    );
  };

  const enCol = useRef<HTMLDivElement>(null);
  const [flowRows, setFlowRows] = useState<{ top: number; refs: EnRef[] }[]>([]);
  const flowSig = useRef('');
  const measureFlow = () => {
    const h = heb.current;
    if (!h || !english || lined) { if (flowSig.current) { flowSig.current = ''; setFlowRows([]); } return; }
    if (typeof window !== 'undefined') window.__enFlowMeasures = (window.__enFlowMeasures ?? 0) + 1;
    const top0 = h.getBoundingClientRect().top;
    const ws = [...h.querySelectorAll<HTMLElement>('.w[data-key]')].map((e) => {
      const r = e.getBoundingClientRect();
      const [verse, word] = (e.dataset.key ?? '').split('.').map(Number);
      return { verse, word, top: r.top - top0, height: r.height };
    });
    const vl = visualLines(ws);
    const refs = englishRows(vl.map((l) => l.words), (v, w) => phrases[v]?.ofWord[w] ?? -1);
    const rows = vl.map((l, i) => ({ top: Math.round(l.top), refs: refs[i] })).filter((r) => r.refs.length);
    const sig = JSON.stringify(rows);
    if (sig !== flowSig.current) { flowSig.current = sig; setFlowRows(rows); }
  };
  useLayoutEffect(measureFlow, [english, lined, runLines, phrases, prefs.hebrewSize, prefs.hebrewFont, prefs.hebrewLeft, prefs.xlatSize, doc]);
  useEffect(() => {
    const h = heb.current;
    if (!english || lined || !h || typeof ResizeObserver === 'undefined') return;
    let raf = 0;
    const ro = new ResizeObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(measureFlow); });
    ro.observe(h);
    const fonts = typeof document !== 'undefined' ? document.fonts : undefined;
    const again = () => measureFlow();
    fonts?.addEventListener?.('loadingdone', again);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); fonts?.removeEventListener?.('loadingdone', again); };
  }, [english, lined, phrases]);
  // the paragraphs' margins, once they are drawn: clear all, read all, write all (one forced layout). Again when the
  // English column's width changes (the paragraphs wrap again, their heights change, the Hebrew lines may not).
  const placeParas = () => {
    const col = enCol.current;
    if (!col) return;
    const ps = [...col.querySelectorAll<HTMLElement>(':scope > .en-para')];
    for (const p of ps) p.style.marginTop = '';
    const base = col.getBoundingClientRect().top;
    const start = ps[0] ? ps[0].getBoundingClientRect().top - base : 0;
    const ms = paragraphMargins(ps.map((p) => Number(p.dataset.top)), ps.map((p) => p.getBoundingClientRect().height), start);
    ps.forEach((p, i) => { p.style.marginTop = `${ms[i]}px`; });
  };
  useLayoutEffect(placeParas, [flowRows, prefs.xlatSize]);
  useEffect(() => {
    const col = enCol.current;
    if (!col || typeof ResizeObserver === 'undefined') return;
    let width = col.clientWidth, raf = 0;
    const ro = new ResizeObserver(() => {
      if (col.clientWidth === width) return; // our own margins change only the height
      width = col.clientWidth;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(placeParas);
    });
    ro.observe(col);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, [english, lined]);

  // tt-b16: the data's English-only rows (store.ts englishOnly), inline, before the first verse's English or after the
  // last verse's; no phrase of their own, so never highlighted (v6 lights 18's third span for 66:23's word: not copied).
  // In the continuous reading each drawn tab brings its own (the rows after the tab before it, before its first verse);
  // the reading's last tab, the rows after it, after the document's last verse.
  const enOnly = useMemo(() => {
    const before = new Map<number, EnglishOnly[]>();
    let after: EnglishOnly[] = [];
    if (!english) return { before, after };
    for (const t of doc.tabs) {
      const e = englishOnly(option, t.part, db);
      if (e.before.length && t.nMain > 0) before.set(t.start, e.before);
      if (t === doc.tabs.at(-1)) after = e.after;
    }
    return { before, after };
  }, [english, option, doc, db]);
  const runStarts = useMemo(() => new Set(doc.runs.map((r) => r.from)), [doc]);
  const lastPhrase = verses.length ? Math.max(0, (phrases[verses.length - 1]?.chunks.length ?? 1) - 1) : -1;
  const enOnlySpan = (e: EnglishOnly, first: boolean) => (
    <Fragment key={`only${e.chapter}:${e.verse}`}>
      <span class="en-only"><span class="evn">{englishLabel(e, first)}</span> {e.text}</span>{' '}
    </Fragment>
  );
  const enPhrase = (r: { verse: number; phrase: number }) => {
    const v = verses[r.verse];
    const text = (phrases[r.verse]?.chunks[r.phrase] ?? []).join(' ');
    const isCur = r.verse === curV && r.phrase === curPh;
    const opening = r.phrase === 0 ? enOnly.before.get(r.verse) ?? [] : [];
    const opens = opening.length > 0;
    return (
      <Fragment key={`${r.verse}.${r.phrase}`}>
        {/* the opener's own label is "first" only at the document's start (b4/4b: "18: For I know …" mid-reading) */}
        {opening.map((e, i) => enOnlySpan(e, i === 0 && r.verse === 0))}
        <span class={`en-ph${isCur ? ' cur' : ''}`} data-ph={`${r.verse}.${r.phrase}`}>
          {r.phrase === 0 && <span class="evn">{englishLabel(v, runStarts.has(r.verse) && !opens)}</span>}
          {r.phrase === 0 && ' '}{text}
        </span>{' '}
        {r.verse === verses.length - 1 && r.phrase === lastPhrase && enOnly.after.map((e) => enOnlySpan(e, false))}
      </Fragment>
    );
  };
  // Line layout: a row per Hebrew line (the phrases that begin on it), a grid row beside the line.
  const enRow = (li: number) => (
    <div class="en-row" lang="en" dir="ltr" key={`en${li}`} style={{ fontSize: `${prefs.xlatSize}px` }}>{(enRows[li] ?? []).map(enPhrase)}</div>
  );
  // Flow layouts (haftarot, Eichah/Ruth, Torah with "Preserve Torah text line formatting" off; tt-5ny, shots/5ny): a
  // left column of English paragraphs, one per Hebrew line as the browser wrapped it, holding the phrases that begin
  // on that line (the line layout's rule), each paragraph level with its line (paragraphMargins). The lines are measured
  // (measureFlow) when the Hebrew is laid out again, never per selected or sung word.
  const enFlow = () => (
    <div class="english en-flow" lang="en" dir="ltr" ref={enCol} style={{ fontSize: `${prefs.xlatSize}px` }}>
      {flowRows.map((r, i) => <div class="en-row en-para" key={i} data-top={r.top}>{r.refs.map(enPhrase)}</div>)}
    </div>
  );
  // The Hebrew size: in the line layout with the data's breaks ("Preserve Torah text line formatting", the Tikkun too),
  // fitted to the column width (ui/fitWidth.ts) and scaled by the user's size (30 = the fit; the original ignores the
  // size there: our deliberate difference, for enlarging the text); else the user's size (see.ts hebrewPx).
  const fitting = breaks && !stacked;
  const [fitted, setFitted] = useState<number | null>(null);
  const sized = { fontSize: `${fitting ? (fitted === null ? FALLBACK_PX : scaled(fitted, prefs.hebrewSize)) : hebrewPx(prefs.hebrewSize, para ? 'para' : 'free')}px` };
  // The reader's place across a change of size: taken here, before the DOM changes (the sung or selected word if in
  // view, else the first word in view), and restored once the new size is laid out (the layout effect below).
  const art = useRef<HTMLElement>(null);
  const applied = useRef<string | null>(null);
  const anchor = useRef<Anchor | null>(null);
  if (typeof window !== 'undefined' && applied.current !== null && applied.current !== sized.fontSize && !window.__ttFitDebug?.noAnchor)
    anchor.current = anchorOf(heb.current, scrollerOf(art.current), sung ?? selected?.key ?? null);
  const paraCls = para && !lined;
  const stich = stichographic(book, breaks) && !stacked;
  const hebCls = (extra: string) => `hebrew${lined ? ' lined' : ' flow'}${paraCls ? ' para' : ''}${stich ? ' stich' : ''}${stacked ? ' stack' : ''}${tikFlow ? ' tik-flow' : ''}${extra}`;
  // "Put vowels under stems of Dalet and Resh" (tt-0id; reference batch 15): it moves vowels only in the pointed column of the
  // "STaM:Left<|>Tropes:Right" font. Unticked, that column is set in the centred faces (dr-centred, styles.css); ticked,
  // and in every other font, Ezra SIL's own anchors (under the stem).
  const drCls = prefs.vowelsUnderStems ? '' : ' dr-centred';
  // One Hebrew column: its lines, with an English row after each when the English pane is beside the lines.
  // Each line (and its English row) is a memoised unit (tt-8hr: a whole reading is thousands of words): it renders
  // again only when what it draws changes. `stat` changes with anything every line depends on; `lineSig` adds what a
  // selection, a range or the sung word changes on that line alone.
  const stat = useMemo(() => ++statN.current, [prefs, groups, phrases, verses, tips, bgSat, english, lastTroped, enOnly, runStarts, runLines, closeSig, doc]);
  const lineInfo = useMemo(() => allLines.map((l) => ({ keys: new Set(l.map((p) => p.key)), verses: new Set(l.map((p) => p.verse)) })), [allLines]);
  const lineSig = (gl: number): string => {
    const L = lineInfo[gl];
    if (!L) return `${stat}`;
    let d = `${stat}|`;
    for (const k of [selected?.key, sung, cur]) if (k && L.keys.has(k)) d += `${k},`;
    if (curV >= 0 && L.verses.has(curV)) d += `p${curV}.${curPh}`;
    if (range) { let r = ''; for (const k of L.keys) if (range.has(k)) r += `${k},`; if (r) d += `r${sung ? 1 : 0}${r}`; }
    return d;
  };
  const column = (stam: boolean, en: boolean) => (
    <>
      {doc.runs.map((r, ri) => {
        const lines = runLines[ri] ?? [], at = runAt[ri] ?? 0;
        // a tab click scrolls to the run's first heading when the tab starts the run
        const target = doc.tabs.find((t) => t.start === r.from && t.key === r.tab && !r.again) ? r.tab : undefined;
        return (
          <Fragment key={`run${ri}`}>
            {/* the headings are drawn by CSS (::before of data-text), so a copy of the text never holds them (a STaM
                copy is letters and spaces only: m6-part2-e2e; the aliyah box likewise) */}
            {r.bookHead && <div class={`continues book-head${ri > 0 ? ' again' : ''}`} lang="en" dir="ltr" data-tab-start={target}>
              <span class="book" role="note" aria-label={bookHeading(r.bookHead)} data-text={bookHeading(r.bookHead)} /></div>}
            {r.heading && !(ri === 0 && leadNote) && <div class={`continues${ri > 0 && !r.bookHead ? ' again' : ''}`} lang="en" dir="ltr" role="note" aria-label={r.heading}
              data-text={r.heading} data-tab-start={r.bookHead ? undefined : target} />}
            {lines.map((line, li) => (
              <LineUnit key={`l${at + li}`} sig={lineSig(at + li)} render={() => [renderLine(line, at + li, li === lines.length - 1, stam,
                eobRun(ri) && li === lines.length - 1 && li > 0), ...(en ? [enRow(at + li)] : [])]} />
            ))}
          </Fragment>
        );
      })}
    </>
  );

  // Tikkun: the two columns' line i side by side, each pair as tall as the taller one (a line can wrap in one column
  // only): each column spans the Tikkun's rows, one row per heading or line (tikRows), and shares them (styles.css
  // .tikkun, subgrid). Nothing is measured for it (tt-vvg: it was a forced layout of every line of both columns).
  const tik = useRef<HTMLDivElement>(null);
  /** each column's children: what column() draws, a heading or a line a row */
  const tikRows = tikkun ? doc.runs.reduce((n, r, ri) => n + (r.bookHead ? 1 : 0) + (r.heading && !(ri === 0 && leadNote) ? 1 : 0)
    + (runLines[ri]?.length ?? 0), 0) : 0;
  const tikSized = { ...sized, gridRow: `1 / span ${Math.max(1, tikRows)}` };
  // The fit to the column width (ui/fitWidth.ts ColumnFit). Measured (copies of the columns at two trial sizes, never
  // the live columns) when the lines, the columns (English pane, Hebrew left, the Hebrew font) or the fonts change;
  // on a resize only solved again, from the live width, once the width has settled. Never per selected or sung word
  // (window.__hebrewFits / __hebrewSolves count the passes for the test).
  const fitter = useRef<ColumnFit | null>(null);
  const solveNow = () => {
    const f = fitter.current;
    if (!f || !f.cols.every((c) => c.isConnected)) return;
    window.__hebrewSolves = (window.__hebrewSolves ?? 0) + 1;
    const t0 = performance.now();
    const r = f.solve(window.__ttFitDebug?.columnEm ?? COLUMN_EM);
    window.__hebrewSolveMs = performance.now() - t0;
    window.__hebrewFit = r;
    if (r) setFitted(r.px);
  };
  const refit = () => {
    const root = art.current;
    if (!fitting || !root || typeof window === 'undefined') { fitter.current = null; return; }
    window.__hebrewFits = (window.__hebrewFits ?? 0) + 1;
    fitter.current = new ColumnFit([...root.querySelectorAll<HTMLElement>('.hebrew.lined:not(.fit-copy)')], root).build();
    fitFonts.current = typeof document !== 'undefined' ? document.fonts?.status ?? null : null;
    solveNow();
  };
  /** the fonts' status at the last measurement: fonts.ready need not measure again if they were loaded already (a
   *  measurement lays out the whole reading twice: tt-8hr) */
  const fitFonts = useRef<string | null>(null);
  useLayoutEffect(refit, [fitting, runLines, english, prefs.hebrewLeft, prefs.hebrewFont, stich]);
  useEffect(() => {
    const root = art.current;
    if (!fitting || !root) return;
    let width = root.clientWidth;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => {
      if (root.clientWidth === width) return;
      width = root.clientWidth;
      clearTimeout(timer);
      timer = setTimeout(solveNow, RESIZE_DEBOUNCE_MS);
    });
    ro?.observe(root);
    // a web font that finishes loading changes every width: measure again (and once the fonts are ready, in case they
    // finished between the first measurement and this subscription)
    const fonts = typeof document !== 'undefined' ? document.fonts : undefined;
    let live = true;
    const loaded = () => { if (live) refit(); };
    fonts?.addEventListener?.('loadingdone', loaded);
    fonts?.ready?.then(() => { if (fitFonts.current !== 'loaded') loaded(); });
    return () => { live = false; clearTimeout(timer); ro?.disconnect(); fonts?.removeEventListener?.('loadingdone', loaded); };
  }, [fitting, runLines, english, prefs.hebrewLeft, prefs.hebrewFont, stich]);
  // The paired flow (tt-9ab): each word's width in each column, measured from the drawn cells (a cell's width does not
  // depend on the line it is on: only the gaps stretch), when the words, the size or the fonts change; on a resize the
  // same widths are wrapped again to the new column widths. Never per selected or sung word (window.__tikkunFlows).
  const flowWidths = useRef<{ cols: { widths: number[]; gap: number }[]; bounds: number[] } | null>(null);
  const tikSig = useRef('');
  const tikFlowMeasure = () => {
    const root = tik.current;
    if (!tikFlow || !root) { flowWidths.current = null; return; }
    if (typeof window !== 'undefined') window.__tikkunFlows = (window.__tikkunFlows ?? 0) + 1;
    const keys = runRows.flat(2).map((p) => p.key);
    tikFonts.current = typeof document !== 'undefined' ? document.fonts?.status ?? null : null;
    // the lines off screen are not laid out (content-visibility: auto): every one is, while the cells are read
    root.classList.add('tik-measure');
    const cols = [...root.children].map((col) => {
      const w = new Map<string, number>();
      for (const c of col.querySelectorAll<HTMLElement>('.cell')) {
        const k = c.querySelector<HTMLElement>('.w[data-key]')?.dataset.key;
        if (k) w.set(k, (w.get(k) ?? 0) + c.getBoundingClientRect().width);
      }
      // a tab's box rides in its first word's cell, so the cell's width counts it
      return { widths: keys.map((k) => w.get(k) ?? 0), gap: 0.3 * parseFloat(getComputedStyle(col).fontSize) };
    });
    root.classList.remove('tik-measure');
    let n = 0;
    flowWidths.current = { cols, bounds: [0, ...runRows.map((l) => (n += l.flat().length))] };
    tikFlowWrap();
  };
  const tikFlowWrap = () => {
    const root = tik.current, m = flowWidths.current;
    if (!tikFlow || !root || !m) return;
    const inner = [...root.children].map((col) => {
      const cs = getComputedStyle(col);
      // the exact width (clientWidth rounds), less 1px so a sum of fractional widths never wraps in the browser
      return col.getBoundingClientRect().width - parseFloat(cs.paddingLeft || '0') - parseFloat(cs.paddingRight || '0')
        - parseFloat(cs.borderLeftWidth || '0') - parseFloat(cs.borderRightWidth || '0') - 1;
    });
    const wrap = (from: number, to: number) =>
      pairedWrap(m.cols.map((c, k) => ({ widths: c.widths.slice(from, to), gap: c.gap, width: inner[k] })));
    const next = m.bounds.slice(1).map((to, i) => wrap(m.bounds[i], to));
    const sig = JSON.stringify(next);
    if (sig !== tikSig.current) { tikSig.current = sig; setFlowStarts(next); }
  };
  useLayoutEffect(() => { if (!tikFlow) { tikSig.current = ''; setFlowStarts(null); } }, [tikFlow]);
  useLayoutEffect(tikFlowMeasure, [tikFlow, runRows, sized.fontSize]);
  /** the fonts' status at the last measurement of the paired flow: fonts.ready need not measure again if they were
   *  loaded already (a measurement lays out every line of both columns: tt-vvg) */
  const tikFonts = useRef<string | null>(null);
  // The pairs' heights need nothing here: the columns share the Tikkun's grid rows (styles.css .tikkun, subgrid). The
  // paired flow is wrapped again on a resize, and measured again when a web font finishes loading.
  useEffect(() => {
    const root = tik.current;
    if (!tikFlow || !root) return;
    let width = root.clientWidth;
    const ro = typeof ResizeObserver === 'undefined' ? null
      : new ResizeObserver(() => { if (root.clientWidth !== width) { width = root.clientWidth; tikFlowWrap(); } });
    ro?.observe(root);
    const fonts = typeof document !== 'undefined' ? document.fonts : undefined;
    let live = true;
    const loaded = () => { if (live) tikFlowMeasure(); };
    fonts?.addEventListener?.('loadingdone', loaded);
    fonts?.ready?.then(() => { if (tikFonts.current !== 'loaded') loaded(); });
    return () => { live = false; ro?.disconnect(); fonts?.removeEventListener?.('loadingdone', loaded); };
  }, [tikFlow, runRows]);

  // after the Tikkun's paired flow (declared above it, so it runs first): the lines are final here
  useLayoutEffect(() => {
    const a = anchor.current, sc = scrollerOf(art.current);
    const changed = applied.current !== null && applied.current !== sized.fontSize;
    anchor.current = null;
    applied.current = sized.fontSize;
    if (!changed) return;
    restoreAnchor(a, sc);
    // again once laid out: the lines skipped over (content-visibility: auto) kept estimated heights until drawn, and the
    // ones drawn now move the anchor (tt-8hr: fit-width-e2e I, Psalm 119 half way, 5px after a 1px resize)
    // Which lines are near the view is decided after a frame's callbacks: restore on each of the next three frames.
    if (typeof requestAnimationFrame === 'undefined') return;
    let raf = 0, n = 0;
    const again = () => { restoreAnchor(a, sc); if (++n < 3) raf = requestAnimationFrame(again); };
    raf = requestAnimationFrame(again);
    return () => cancelAnimationFrame(raf);
  }, [sized.fontSize]);
  // A tab click (and the first draw): the tab's start at the top (its heading, else its first word's line); the
  // document's first tab, the very top (title and book). Scrolling never changes the tab (docs/CONTINUOUS.md).
  const toTab = () => {
    const sc = scrollerOf(art.current);
    if (!jump || !sc) return;
    if (doc.tabs[0]?.key === jump.key) { sc.scrollTop = 0; return; }
    const el = heb.current?.querySelector<HTMLElement>(`[data-tab-start="${jump.key.replace(/["\\]/g, '\\$&')}"]`);
    if (!el) return;
    const box = (el.closest('.line') ?? el) as HTMLElement;
    sc.scrollTop += box.getBoundingClientRect().top - sc.getBoundingClientRect().top;
  };
  // The Tikkun's paired flow re-cuts the verse rows into paired lines after the first draw: the jump is made again once,
  // on the re-cut lines (it was made on the verse rows, which are not where the lines are)
  const jumpAgain = useRef<number | null>(null);
  useLayoutEffect(() => {
    if (jumpAgain.current === null || jump?.n !== jumpAgain.current) return;
    jumpAgain.current = null;
    toTab();
    // and on the next frames: the lines drawn near the view then (content-visibility: auto) replace their estimated heights
    if (typeof requestAnimationFrame === 'undefined') return;
    let raf = 0, n = 0;
    const again = () => { toTab(); if (++n < 3) raf = requestAnimationFrame(again); };
    raf = requestAnimationFrame(again);
    return () => cancelAnimationFrame(raf);
  }, [runLines]);
  useLayoutEffect(() => { jumpAgain.current = tikFlow && jump ? jump.n : null; toTab(); }, [jump?.n, jump?.key]);
  return (
    <article class={`reading${fitting ? ' fit' : ''}`} ref={art}>
      <h1 class="title">{recentLabel(reading, option)}</h1>
      <div class="book-row">
        {leadNote && <span class="book-note" lang="en" role="note" aria-label={leadNote} data-text={leadNote} />}
        <span class="book" title={`${bookName(book)} ${part.raw}`}>{bookHeading(book)}</span>
      </div>
      {doc.tabs.filter((t) => t.error).map((t) => <p class="range-error" role="alert" key={`err${t.key}`}>This part's verse range could not be read. {t.error}</p>)}
      {verses.filter((v) => v.error).map((v) => <p class="range-error" role="alert">{v.error}</p>)}
      {tikkun ? (
        <div class="tikkun" ref={tik}>
          <div class={hebCls(' stam stam-col')} dir="rtl" lang="he" style={tikSized} aria-hidden="true">{column(true, false)}</div>
          <div ref={heb} class={hebCls(` trope-col${drCls}`)} dir="rtl" lang="he" style={tikSized}>{column(false, false)}</div>
        </div>
      ) : (
        <div class={`cols${english ? ' with-en' : ''}${english && !lined ? ' en-col' : ''}${prefs.hebrewLeft ? ' heb-left' : ''}`}>
          {english && !lined && enFlow()}
          <div ref={heb} class={hebCls(`${stamOnly ? ' stam' : ''}${english && lined ? ' en' : ''}${english && lined && prefs.hebrewLeft ? ' heb-left' : ''}`)}
            dir="rtl" lang="he" style={sized}>
            {column(stamOnly, english && lined)}
          </div>
        </div>
      )}
    </article>
  );
});
