// The continuous reading (tt-8hr, docs/CONTINUOUS.md): the original draws a reading as ONE document. A tab's text runs
// on into the following tabs (reference msg 50887, shots/b4/1a, 1c), and the tab boundaries show as headings and boxes
// (shots/gv/1c, 2c, 2d). Pure: the rows and word keys of the whole document, and the map between the document's word
// keys and a tab's own (the keys the staff, Play and the byte gates use).
import type { ReadingRow, ReadingsDb } from '../core/readings';
import { tabParts, type Part, type SedrotOption } from '../core/catalog/sedrot';
import { CONTINUES_EARLIER, tabHeading } from './layout';
import { tabRows } from './store';
import { keyOf, tabWords, type PlaySpan, type WordRef } from './readerPlay';
import type { WordGroup } from '../core/tropes/colors';
import type { InfoVerse } from './wordInfo';

/**
 * The tab's Hebrew aliyah name, boxed in maroon just before its first word (inline: mid-line before Shlishi's 2:20 in
 * b4/1c; at a line start it shortens the line, gv/1c, 2c). Seen: שלישי (b4/1c), שביעי (gv/2c), מפטיר (gv/1c, 2d, 3c).
 * The others by analogy (UNVERIFIED). Rishon has none: it starts the document (main-window shot).
 */
export const ALIYAH_BOX: Readonly<Record<string, string>> = {
  LEVI: 'שני', SHLISHI: 'שלישי', REVII: 'רביעי', CHAMISHI: 'חמישי', SHISHI: 'שישי', SHVII: 'שביעי', MAFTIR: 'מפטיר',
};

/**
 * R-SECTION-LABEL-INLINE (reference b57 item 3, 3-deu34-common-colours-full-a.png; OBSERVED batch 7): a Simchat Torah section
 * that is not an aliyah has its Hebrew name drawn INLINE, unboxed and horizontal, dark red, before the verse label of its
 * first verse: "[Genesis ]", then "חתן בראשית ברא (1) 1:" and Gen 1:1 after Deu 34:12. Not the aliyah's vertical box.
 * Seen: חתן בראשית ברא. UNVERIFIED: חתן התורה (by analogy; its first verse, 33:27, is in no b57 text shot: tt-y4kx).
 */
export const SECTION_LABEL: Readonly<Record<string, string>> = { CHATANHATORAH: 'חתן התורה', CHATANBEREISHEETBARA: 'חתן בראשית ברא' };

/** One tab of the document: its doc verses are [start, end), its own rows first (`nMain`), then a folded repeat. */
export type DocTab = { part: Part; key: string; book: string; start: number; nMain: number; end: number; box: string | null;
  /** the section's inline name (SECTION_LABEL), or null */ label?: string | null;
  /** its rows could not be read (a sedrot range typo): the message; it has no rows */ error?: string };
/** A stretch of doc verses laid out as one flow of lines: `heading` above it (a note, "(Reading continues …)"),
 *  `bookHead` the book named above it when the book changes; `tab` the tab it starts in. */
export type DocRun = { from: number; to: number; tab: string; heading: string | null; bookHead: string | null;
  /** a folded megillah repeat (Part.again): nothing runs on into it or out of it */ again?: true };
export type ReadingDoc = { rows: ReadingRow[]; tabs: DocTab[]; runs: DocRun[];
  /** doc verse → index into `tabs` */ tabOf: number[]; multi: boolean };

/**
 * The tabs the document draws: the ticked ones (Manage sections "hides" the unticked, OBSERVED batch 4), in tab order,
 * plus `opened` (the tab chosen by a click, an address or an open) if it is unticked: an unticked tab that is clicked
 * is drawn while it is the opened one (UNVERIFIED: what the original shows then).
 */
export function docParts(option: SedrotOption, ticked: Record<string, boolean>, opened: string | null): Part[] {
  return tabParts(option).filter((t) => (ticked[t.key] ?? true) || t.key === opened);
}

/**
 * The document of `parts` (docParts; one tab alone is the one-tab mode Print and the view tests use). `all`: the
 * option's tabs, against which a lone tab's heading is taken (as the one-tab view always did); with several tabs a
 * heading is taken against the drawn tab before it.
 */
export function readingDoc(parts: readonly Part[], db: ReadingsDb, all: readonly Part[] = parts): ReadingDoc {
  const multi = parts.length > 1;
  const rows: ReadingRow[] = [];
  const tabs: DocTab[] = [];
  const runs: DocRun[] = [];
  const tabOf: number[] = [];
  parts.forEach((p, i) => {
    const r = tabRows(p, db);
    const start = rows.length;
    const got = 'rows' in r ? r : { rows: [] as ReadingRow[], nMain: 0 };
    rows.push(...got.rows);
    const box = ALIYAH_BOX[p.key] && (p.key === 'MAFTIR' || (multi && i > 0)) ? ALIYAH_BOX[p.key] : null;
    const label = SECTION_LABEL[p.key] && multi && i > 0 ? SECTION_LABEL[p.key] : null;
    tabs.push({ part: p, key: p.key, book: p.range.book, start, nMain: got.nMain, end: rows.length, box, label, ...('error' in r && { error: r.error }) });
    for (let v = start; v < rows.length; v++) tabOf.push(i);
    const heading = multi ? tabHeading(parts, p.key) : tabHeading(all, p.key);
    const prevBook = i > 0 ? parts[i - 1].range.book : null;
    const bookHead = prevBook !== null && prevBook !== p.range.book ? p.range.book : null;
    const last = runs.at(-1);
    if (!last || last.again || heading !== null || bookHead !== null || last.to !== start) runs.push({ from: start, to: start + got.nMain, tab: p.key, heading, bookHead });
    else last.to = start + got.nMain;
    if (got.rows.length > got.nMain) runs.push({ from: start + got.nMain, to: rows.length, tab: p.key, heading: CONTINUES_EARLIER, bookHead: null, again: true });
  });
  return { rows, tabs, runs: runs.filter((r) => r.to > r.from), tabOf, multi };
}

/** The tab doc verse `v` is in. */
export const tabAt = (doc: ReadingDoc, v: number): DocTab | undefined => doc.tabs[doc.tabOf[v]];
export const docTab = (doc: ReadingDoc, key: string): DocTab | undefined => doc.tabs.find((t) => t.key === key);

/** A doc word key → its tab and the tab's own key (`${verse - start}.${word}`; a folded repeat's at nMain + i). */
export function toLocal(doc: ReadingDoc, key: string): { tab: string; key: string; verse: number; word: number } | null {
  const [v, w] = key.split('.').map(Number);
  const t = Number.isInteger(v) ? tabAt(doc, v) : undefined;
  if (!t || !Number.isInteger(w)) return null;
  return { tab: t.key, key: `${v - t.start}.${w}`, verse: v - t.start, word: w };
}
/** A tab's own key → the doc key (null: the tab is not drawn, or the verse is past it). */
export function toDoc(doc: ReadingDoc, tab: string, local: string): string | null {
  const t = docTab(doc, tab);
  const [v, w] = local.split('.').map(Number);
  if (!t || !Number.isInteger(v) || v < 0 || t.start + v >= t.end) return null;
  return `${t.start + v}.${w}`;
}

/**
 * The document's words as ReadingView keys them (readerPlay.ts tabWords, tab by tab): each verse's trope groups (per
 * tab, its folded repeat a block of its own, as each tab drew them alone), every selectable word in reading order (the
 * arrows step across the tabs), and the InfoVerses (each with its tab's book: the status bar's reference).
 */
export function docWords(doc: ReadingDoc, showUnknown = false): { groups: (WordGroup | null)[][]; order: string[]; info: InfoVerse[] } {
  const groups: (WordGroup | null)[][] = [];
  const info: InfoVerse[] = [];
  const order: string[] = [];
  for (const t of doc.tabs) {
    const w = tabWords(doc.rows.slice(t.start, t.end), t.nMain, t.book, showUnknown);
    groups.push(...w.groups);
    info.push(...w.info.map((v) => ({ ...v, book: t.book })));
    for (const k of w.order) { const [v, x] = k.split('.').map(Number); order.push(`${v + t.start}.${x}`); }
  }
  return { groups, order, info };
}

/**
 * A play span in doc keys (readerPlay.ts playSpan over docWords' groups) → the tab it starts on (`shown` when it has no
 * start) and the span in that tab's own keys, what readerChant and the byte gates take. An end in a later tab carries
 * that tab (WordRef.tab); `Infinity` stays (the start tab's end; the end of a verse). Null: a key not in the document.
 */
export function localSpan(doc: ReadingDoc, sp: PlaySpan, shown: string): { tab: string; span: PlaySpan } | null {
  const loc = (w: WordRef) => toLocal(doc, keyOf({ verse: w.verse, word: Number.isFinite(w.word) ? w.word : 0 }));
  const s = sp.start ? loc(sp.start) : null;
  if (sp.start && !s) return null;
  const tab = s?.tab ?? shown;
  let end: WordRef | null = null;
  if (sp.end) {
    if (!Number.isFinite(sp.end.verse)) end = sp.end;
    else {
      const e = loc(sp.end);
      if (!e) return null;
      end = { verse: e.verse, word: sp.end.word, ...(e.tab !== tab && { tab: e.tab }) };
    }
  }
  return { tab, span: { start: s && { verse: s.verse, word: s.word }, end, repeat: sp.repeat } };
}
