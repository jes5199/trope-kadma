// One tab's text, large: each word boxed in its trope group's colour (the workalike's groups and colour table:
// core/tropes/colors.ts colorGroups, groupColor; the palette is the profile's, settings.ts), the sung word ringed.
// Pausal colours (slice 3): the trope marks coloured as the workalike's "Color tropes to show pausal power", drawn the
// same way (ui/paint.ts inkLayers: the word whole and transparent, the ink in aria-hidden layers in the ink fonts).
// The English in the text (profile `enText`, default off; english.ts): under each verse its translation in the classic
// pane's phrases, the phrase of the sung or selected word marked; the data's English-only rows (ui/store.ts englishOnly)
// before the first verse / after the last, as the classic pane puts them. Not tappable: taps, the highlight and the
// scroll-follow are the Hebrew's.
import { Fragment } from 'preact';
import { useEffect, useMemo, useRef } from 'preact/hooks';
import type { Part } from '../core/catalog/sedrot';
import type { ReadingsDb } from '../core/readings';
import { renderVerse, type RenderedWord } from '../core/notation/render';
import { groupColor, type GroupColors, type Phrases } from '../core/tropes/colors';
import type { WordTrope } from '../core/tropes/dispatch';
import { tabRows, type EnglishOnly } from '../ui/store';
import { tabWords } from '../ui/readerPlay';
import { inkLayers } from '../ui/paint';
import { closedGroups, type Closing } from './closing';
import { bookNames } from './bookNames';
import { bookHeadEnglish, type MobileHeading } from './headings';
import { keepInBand } from './band';
import { phrasesOf } from './english';

type Props = {
  part: Part; db: ReadingsDb; /** how the tab closes (closing.ts) */ closing: Closing | undefined; colors: boolean; palette: GroupColors; pausal: boolean; px: number;
  /** the sung word's key `${verse}.${word}` (verse: the tab's rows, a folded repeat's after them) */ sung: string | null;
  /** the cursor (the word Play starts from) */ selected: string | null; onTap(key: string): void;
  /** the classic pane's headings for this tab (headings.ts tabHeadings) */ headings?: readonly MobileHeading[];
  /** show each verse's English under it */ english?: boolean;
  /** the data's English-only rows around this tab (ui/store.ts englishOnly) */ englishOnly?: { before: EnglishOnly[]; after: EnglishOnly[] };
};

type Verse = { chapter: number; verse: number; words: RenderedWord[]; tropes: (WordTrope | null)[]; lastTroped: number; xlat: string };

const enOnlyP = (e: EnglishOnly, at: string) => (
  <p key={`${at}${e.chapter}:${e.verse}`} class="m-en m-en-only" lang="en" dir="ltr" data-en-only={`${e.chapter}:${e.verse}`}>
    <span class="m-en-vn">{e.chapter}:{e.verse}</span> {e.text}</p>
);

export function TextView({ part, db, closing, colors, palette, pausal, px, sung, selected, onTap, headings = [], english = false, englishOnly }: Props) {
  const book = part.range.book;
  const data = useMemo(() => {
    const tr = tabRows(part, db);
    if ('error' in tr) return { error: tr.error };
    const { order, info } = tabWords(tr.rows, tr.nMain, book);
    const groups = closedGroups(info, tr.nMain, book === 'psa', closing);
    const verses: Verse[] = tr.rows.map((row, vi) => {
      let words: RenderedWord[] = [];
      try { words = renderVerse(row.text, { book }); } catch { /* unrenderable verse: no words */ }
      const tropes = info[vi]?.tropes ?? [];
      return { chapter: row.chapter, verse: row.verse, words, tropes, lastTroped: tropes.map((t) => !!t).lastIndexOf(true), xlat: row.xlat };
    });
    return { verses, groups, order: new Set(order) };
  }, [part, db, book, closing?.endOfAliyah, closing?.endOfBook]);

  // the pausal ink of each word, once per text (not per sung word)
  const inksOf = useMemo(() => ('error' in data || !pausal ? null : data.verses.map((v) => v.words.map((w, wi) =>
    (w.para || !w.hebrew ? null : inkLayers({ segments: w.segments, accents: w.accents, trope: v.tropes[wi] ?? null, last: wi === v.lastTroped },
      { tehillim: book === 'psa', pausal }))))), [data, pausal, book]);

  // the English phrases of each verse (english.ts), once per text; plain (jes: no phrase lit while singing or on a selection)
  const phrases = useMemo<(Phrases | null)[] | null>(() => ('error' in data || !english ? null
    : data.verses.map((v) => phrasesOf(v.words, v.tropes, v.xlat, book === 'psa'))), [data, english, book]);

  // The page scrolls, not the text (owner request): a new tab shows from the top (the title, the tab's first line); then the
  // sung word is kept in the band between the sticky tab strip and the dock (band.ts). The tab first, so a chant moving on
  // to the next tab lands on its sung word.
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { window.scrollTo?.({ top: 0 }); }, [part]);
  useEffect(() => {
    if (!sung) return;
    const el = box.current?.querySelector(`[data-key="${sung}"]`);
    if (el) keepInBand(el, !matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  }, [sung]);

  if ('error' in data) return <p class="m-error" role="alert">This section cannot be shown: {data.error}</p>;
  return (
    <div class="m-text" dir="rtl" lang="he" ref={box}
      onMouseDown={(e) => { if (e.detail > 1) e.preventDefault(); /* a double-click selects no text (owner request) */ }} style={{ '--heb': `${px}px` }}>
      {english && englishOnly?.before.map((e) => enOnlyP(e, 'b'))}
      {data.verses.map((v, vi) => (
        <Fragment key={vi}>
        {headings.filter((h) => h.at === vi && (h.kind === 'book' || h.kind === 'note')).map((h, hi) => h.kind === 'book'
          // the classic book head (owner request, 21998): the book's pointed Hebrew name with the classic English
          ? <h2 key={`h${hi}`} class="m-book m-head" data-book={h.book} data-text={h.text}>
            {bookNames(h.book!) && <><span class="m-book-he" lang="he">{bookNames(h.book!)!.he}</span><span class="m-book-sep" aria-hidden="true"> · </span></>}
            <span class="m-book-en" lang="en" dir="ltr">{bookHeadEnglish(h.text)}</span></h2>
          : <p key={`h${hi}`} class="m-note-head m-head" lang="en" dir="ltr" data-text={h.text}>{h.text}</p>)}
        <p class="m-verse">
          {headings.filter((h) => h.at === vi && h.kind === 'label').map((h) => <span class="m-section-label m-head" data-text={h.text}>{h.text}</span>)}
          <span class="m-vnum" dir="ltr" aria-label={`${v.chapter}:${v.verse}`}>{v.verse === 1 || vi === 0 ? `${v.chapter}:${v.verse}` : v.verse}</span>
          {headings.filter((h) => h.at === vi && h.kind === 'box').map((h) => <span class="m-abox m-head" data-text={h.text}>{h.text}</span>)}
          {v.words.map((w, wi) => {
            if (w.para || !w.hebrew) return null;
            const key = `${vi}.${wi}`;
            const g = data.groups[vi]?.[wi];
            const c = colors && g ? groupColor(g.key, palette) : null;
            const inks = inksOf?.[vi]?.[wi] ?? null;
            const white = !c || c.every((x) => x === 255);
            const ketiv = w.segments.length > 0 && w.segments.every((s) => s.t === 'break' || s.kq === 'ketiv');
            const tappable = data.order.has(key);
            return (
              <Fragment key={key}>
                <span data-key={key}
                  class={`m-w${sung === key ? ' sung' : ''}${selected === key ? ' sel' : ''}${ketiv ? ' ketiv' : ''}${white ? '' : ' tinted'}${inks ? ' layered' : ''}`}
                  style={white ? undefined : { '--g': `rgb(${c![0]}, ${c![1]}, ${c![2]})` }}
                  {...(tappable ? { role: 'button', tabIndex: 0, onClick: () => onTap(key),
                    onKeyDown: (e: KeyboardEvent) => { if (e.key === 'Enter') { e.preventDefault(); onTap(key); } } } : {})}
                >{inks ? (
                  <>
                    <span class="tx">{w.hebrew}</span>
                    {inks.map((ink) => (
                      <span key={ink.kind} class={`ink ink-${ink.kind}`} aria-hidden="true">
                        {ink.segs.map((g, i) => <span key={i} style={g.color ? { color: g.color } : undefined}>{g.text}</span>)}
                      </span>
                    ))}
                  </>
                ) : w.hebrew}</span>{' '}
              </Fragment>
            );
          })}
        </p>
        {phrases?.[vi] && (
          <p class="m-en" lang="en" dir="ltr" data-verse={`${v.chapter}:${v.verse}`}>
            {phrases[vi]!.chunks.map((c, pi) => (
              <Fragment key={pi}>{pi > 0 && ' '}<span class="m-en-ph">{c.join(' ')}</span></Fragment>
            ))}
          </p>
        )}
        </Fragment>
      ))}
      {english && englishOnly?.after.map((e) => enOnlyP(e, 'a'))}
    </div>
  );
}
