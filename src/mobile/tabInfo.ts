// What a section tab is (slice 4, owner request): tapping the already-selected tab opens a small bar under the tab strip
// with a short plain description and the tab's verses. Our own wording (not the original's). Pure.
// Every label a tab can carry (core/catalog/sedrot.ts LABELS, chapterTabs, sectionLabel; the custom readings' slots,
// core/custom/custom.ts, go through the same labels) has a description here; tests/unit/mobile-tab-info.test.ts walks
// the whole catalogue and every custom type and fails on any label without one.
import type { Part } from '../core/catalog/sedrot';
import type { VerseRange } from '../core/catalog/range';
import { bookAbbrev } from '../ui/books';
import { bookNames } from './bookNames';

const ORD = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh'] as const;
const ord = (n: number) => ORD[n - 1] ?? `number ${n}`;

/** The fixed labels' descriptions. */
export const FIXED: Readonly<Record<string, string>> = {
  Rishon: 'First aliyah: the first of the reading\'s portions, each read for one person called up to the Torah.',
  Sheini: 'Second aliyah: the second portion, read for the second person called up to the Torah.',
  Shlishi: 'Third aliyah: the third portion, read for the third person called up to the Torah.',
  "R'vi'i": 'Fourth aliyah: the fourth portion, read for the fourth person called up to the Torah.',
  Chamishi: 'Fifth aliyah: the fifth portion, read for the fifth person called up to the Torah.',
  Shishi: 'Sixth aliyah: the sixth portion, read for the sixth person called up to the Torah.',
  "Sh'vi'i": 'Seventh aliyah: the last of the seven main portions read on Shabbat.',
  Maftir: 'Concluding portion, read by the person who then reads the haftarah.',
  STDMAFTIR: 'Annual Maftir: the concluding portion as read in the yearly cycle, the last verses of the full weekly portion.',
  'Chatan HaTorah': 'Chatan HaTorah: the last verses of the Torah, read on Simchat Torah for the person honoured to complete the yearly cycle.',
  'Chatan Bereisheet Bara': 'Chatan Bereisheet: the opening of Genesis, read straight after, for the person honoured to begin the cycle again.',
};

/** The occasion each megillah is read on (for its chapter tabs). */
const MEGILLAH_DAY: Readonly<Record<string, string>> = {
  est: 'read from the scroll on Purim', lam: "read on Tisha B'Av", rut: 'read on Shavuot', sos: 'read on Pesach', qoh: 'read on Sukkot',
};

/** The description of a tab with label `label` whose verses are in `book` (a readings.jsonl id), or null when the
 *  label is not one we know. */
export function tabDescription(label: string, book: string): string | null {
  if (FIXED[label]) return FIXED[label];
  let m = /^Section (\d+)$/.exec(label);
  if (m) {
    const n = Number(m[1]);
    return n === 1
      ? 'Section 1 of the haftarah, the reading from the Prophets chanted after the Torah reading.'
      : `Section ${n} of the haftarah: the next passage of the same reading from the Prophets, chanted straight on after section ${n - 1}.`;
  }
  m = /^Reading (\d+)$/.exec(label);
  if (m) {
    const n = Number(m[1]);
    return n === 1 ? 'Reading 1: the first passage of this reading.' : `Reading ${n}: the ${ord(n)} passage of this reading, chanted after reading ${n - 1}.`;
  }
  m = /^Ch\. (\d+)$/.exec(label);
  if (m) {
    const en = bookNames(book)?.en;
    if (!en) return null;
    if (book === 'psa') return `Psalm ${m[1]}.`;
    const day = MEGILLAH_DAY[book];
    return `Chapter ${m[1]} of the Book of ${en}${day ? `, ${day}` : ''}.`;
  }
  return null;
}

/** "Gen. 37:1–11", "Deut. 33:27–34:12", "Ps. 150:3" (the workalike's book abbreviations). */
export function rangeLabel(r: VerseRange, book = true): string {
  const { from, to } = r;
  const v = from.ch === to.ch ? `${from.ch}:${from.v}${to.v !== from.v ? `–${to.v}` : ''}` : `${from.ch}:${from.v}–${to.ch}:${to.v}`;
  return book ? `${bookAbbrev(r.book)} ${v}` : v;
}

export type TabInfo = { label: string; text: string; range: string };
/** The bar's content for a tab; null for a label with no description (the tests keep that from happening). */
export function tabInfo(p: Part): TabInfo | null {
  const text = tabDescription(p.label, p.range.book);
  if (!text) return null;
  const again = p.again ? `, then ${rangeLabel(p.again.range, p.again.range.book !== p.range.book)} again` : '';
  return { label: p.label, text, range: rangeLabel(p.range) + again };
}

