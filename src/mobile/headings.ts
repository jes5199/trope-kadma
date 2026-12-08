// The headings over the mobile reader's text (owner request: "the headings from classic view"): the same heading items
// the workalike's text pane draws, from its own builder (ui/doc.ts readingDoc, the continuous reading of every tab), cut
// to the tab shown. Pure. Nothing here authors a heading's text:
// - `book`: the book head (ui/books.ts bookHeading: "[Genesis ]", R-BOOK-HEAD-MEGILLOT "[Shir HaShirim]"). The classic
//   pane draws it at the top of what it shows (its book row) and again where the book changes (a run's bookHead:
//   Simchat Torah's Deu 34:12 → Gen 1:1). The mobile reader shows one tab at a time, so its top is always one of
//   those two places: each tab opens with its book head. A tab is one range, so no book changes inside one.
//   The mobile draws this item as the pointed Hebrew name with the classic English (bookNames.ts, TextView).
// - `note`: a run's heading, English, verbatim: the section's sedrot note "(…)" or "(Reading continues with an
//   earlier verse:)" / later (ui/layout.ts tabHeading, CONTINUES_EARLIER), where the classic run starts.
// - `label`: R-SECTION-LABEL-INLINE, a Simchat Torah section's Hebrew name before its first verse (doc.ts SECTION_LABEL).
// - `box`: the tab's boxed Hebrew aliyah name before its first word (doc.ts ALIYAH_BOX: שני … מפטיר).
import type { ReadingsDb } from '../core/readings';
import type { Part } from '../core/catalog/sedrot';
import { readingDoc } from '../ui/doc';
import { bookHeading } from '../ui/books';

export type HeadingKind = 'book' | 'note' | 'label' | 'box';
/** `at`: the verse (an index into the tab's rows, its folded repeat's after them) the heading stands before. */
export type MobileHeading = { at: number; kind: HeadingKind; text: string; /** a book head's book id */ book?: string };

/** The headings of tab `key` among `tabs` (the option's tabs, in order), in drawing order. */
export function tabHeadings(tabs: readonly Part[], key: string, db: ReadingsDb): MobileHeading[] {
  const doc = readingDoc(tabs, db, tabs);
  const t = doc.tabs.find((x) => x.key === key);
  if (!t) return [];
  const out: MobileHeading[] = [{ at: 0, kind: 'book', text: bookHeading(t.book), book: t.book }];
  for (const r of doc.runs) {
    if (r.tab !== key || r.from < t.start || r.from >= t.end) continue;
    // a run's own bookHead is this tab's book head (above), never a second one
    if (r.heading) out.push({ at: r.from - t.start, kind: 'note', text: r.heading });
  }
  if (t.label) out.push({ at: 0, kind: 'label', text: t.label });
  if (t.box) out.push({ at: 0, kind: 'box', text: t.box });
  return out.sort((a, b) => a.at - b.at);
}

/** The English of a book head as the classic pane prints it, without its brackets: "[Genesis ]" → "Genesis". */
export const bookHeadEnglish = (text: string): string => text.replace(/^\[|\]$/g, '').trim();
