// A tutorial page's placeholders, filled in the HTML text before it is parsed and sanitised (ui/tutor/sanitize.ts). Pure.
//
//   %HEB_CHARS_X%  the Hebrew name of trope X, drawn (torah-1-etnachta-lesson.png: "called ETNACHTA, אֶתְנַחְתָּא")
//   %X%            the name of trope X in the current tradition (ETNACHTA, SOF PASUK …)
//   %NOTE_X%       nothing, in every style: the original never shows the tropedef LESSON_NOTES/NOTE prose (reference batch
//                  25 item 5: 3B blank in Common Melody and in J.Jacobson, which has the note; batch 28 item 3: 4B's two
//                  notes blank under Common Melody). The placeholder's paragraph stays, empty, as in the shots.
//                  tests/corpus/lesson-notes.test.ts.
// The pages set some runs in "TGBTfT", a legacy 8-bit trope font we do not have: ui/tutor/sanitize.ts draws them
// (class tt-tgbt) as Unicode Hebrew, decoded by core/tutor/tgbt.ts (R-TUTOR-TGBT).

import type { HebNames } from './hebNames';
import { traditionOf, type TropeNames } from '../tropes/names';
import type { Style } from '../melody/tropedef';
import { renderVerse } from '../notation/render';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export type PageNames = {
  /** display name of trope X (names.ts displayName in the tradition) */
  name(x: string): string;
  /** the Hebrew name of trope X, as Unicode text, or null when the data has none */
  hebChars(x: string): string | null;
};

export function fillPlaceholders(html: string, n: PageNames): string {
  html = html.replace(/%NOTE_[A-Z][A-Z0-9_]*%/g, ''); // the original shows nothing there (see above)
  // A "_" between two names of a phrase (2A.htm: %HEB_CHARS_ETNACHTA%_<span>%HEB_CHARS_MUNACH%</span>_…) is the gap
  // between its words (the original shows a space there): it becomes a space wide enough to read as one.
  html = html.replace(/(%|>)_(?=<|%)/g, '$1\u00A0 ');
  // One pass, so a filled-in name is never read as a placeholder again.
  return html.replace(/%(HEB_CHARS_)?([A-Z][A-Z0-9_-]*)%/g, (all, chars: string | undefined, x: string) => {
    if (!chars) return esc(n.name(x));
    const h = n.hebChars(x);
    return h === null ? all : `<span class="tt-heb" dir="rtl" lang="he">${esc(h)}</span>`;
  });
}

/** How the Tutor fills a lesson page in `style` (the user's style for the lesson's TYPE, ui/App.tsx tutorStyle). */
export function lessonPageNames(names: TropeNames, heb: HebNames, style: Style | null): PageNames {
  const trad = traditionOf(names, style?.encoding); // the lesson's melody style's ENCODING (tt-38p)
  return {
    name: (x) => names.displayName(trad, x),
    hebChars: (x) => { const h = heb.hebValue(trad, x); return h === null ? null : renderVerse(h).map((w) => w.hebrew).join(' '); },
  };
}
