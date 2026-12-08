// Reading sections (R1, R2 … in sedrot.xml) in one Play call: the closing flags per part, and the repeat section a
// played tab carries. Pure. Rules (docs/M5-GATES.md RP1, HS1), each from a capture of the original app (207 config):
//
// RP1 A REPEAT SECTION closes the reading. A section R<n> (n ≥ 2) whose range lies inside the part played just before
//   it repeats an earlier verse (Eichah R2 LAM5:21 after Ch. 5; Shabbat HaGadol R2 MAL3:23 after MAL3:4-3:24). The
//   reading's closing cadence moves to the repeat: the part before it loses its closing flags, and the repeat takes
//   them (END_OF_CHAPTER for Eichah, END_OF_ALIYAH for a Haftarah). The first time the verse is sung (inside R1) it is
//   plain. Evidence:
//   - m5-6-eichah-from-ch5.txt: 5:22 (golden marks 6367–6393) is the plain cadence (TIPCHA DEFAULT `L 'EY 326`), and
//     the repeated 5:21 (6394–6427) sings END_OF_CHAPTER: MERCHA `f q` (DD 'EY 652/220), TIPCHA `f C3 b-12 a-12 g12`
//     (M 'EY 978/329 245/293 245/261 245/247), SILLUQ AFTER=TIPCHA `f f4 e-3 d8 c2` (K 'EH 652 … D EH 978/165).
//   - m408-shabbat-hagadol-haftarah.txt: 3:24 (golden 1186–1231) is plain (MERCHA `D e … G e`, TIPCHA `D e … G q`
//     without END_OF_ALIYAH), and the repeated 3:23 (1232–1287) sings END_OF_ALIYAH on its last two phrases.
//   A Torah Maftir that repeats the end of Sh'vi'i is not a section (its key is MAFTIR), and keeps END_OF_ALIYAH on
//   both (m16-b Vaychi, gated).
// HS1 A HAFTARAH's sections are one reading: END_OF_ALIYAH only on the call's last part. Evidence:
//   m408-shavuot-haftarah-day2.txt, R1 HAB2:20 + R2 HAB3:1-19: 2:20 (golden 0–21) is plain (TIPCHA DEFAULT on
//   MI-PA-NAV, `JH<326,>` rest), 3:19 ends with END_OF_ALIYAH as the Noach haftarah does.
//   UNVERIFIED (R-HS-ALONE): Section 1 played alone (Section 2 unticked) is the call's last part and so closes with
//   END_OF_ALIYAH; not captured.
import type { Part, SedrotOption } from '../catalog/sedrot';
import type { VerseRange } from '../catalog/range';
import { CHAPTER_VERSES, chapterLength } from '../catalog/chapters';
import type { Style } from '../melody/tropedef';
import type { ReadingRow } from '../readings';
import { torahFlags, TORAH_FLAGS, type PartFlags } from './playFrom';

const MEGILLOT = new Set(['Esther', 'Eichah', 'Ruth-Koheles-ShirHashirim']);
const SECTION = /^R(\d+)$/;

const inside = (a: VerseRange, b: VerseRange): boolean => {
  const n = (x: { ch: number; v: number }) => x.ch * 1000 + x.v;
  return a.book === b.book && n(a.from) >= n(b.from) && n(a.to) <= n(b.to);
};

/** Is `tabs[i]` a repeat section (RP1): R<n>, n ≥ 2, inside the part played just before it? */
export const isRepeatAt = (tabs: readonly Part[], i: number): boolean => {
  const m = SECTION.exec(tabs[i]?.key ?? '');
  return !!m && Number(m[1]) >= 2 && i > 0 && inside(tabs[i].range, tabs[i - 1].range);
};

/** An option's repeat sections: R<n> (n ≥ 2) inside an earlier section of the option. */
export function repeatSections(o: SedrotOption): Part[] {
  return o.parts.filter((p, i) => {
    const m = SECTION.exec(p.key);
    return !!m && Number(m[1]) >= 2 && o.parts.slice(0, i).some((q) => inside(p.range, q.range));
  });
}

/** A part of the call. `shownAs`: a folded repeat (Part.again) that the text pane shows on that tab, after its rows. */
export type PlayPart = Part & { shownAs?: string };

/**
 * The parts Play speaks for `playing` (the shown tab, then the following ticked tabs): each tab, and right after a tab
 * that carries a folded repeat (`Part.again`, sedrot.ts foldRepeats: Eichah's Ch. 5 tab carries R2 LAM5:21) that repeat
 * as a part of its own, `shownAs` the tab. The original has no tab for the repeat; it is sung after 5:22 (golden
 * m5-6-eichah-from-ch5.txt, docs/OBSERVED.md batch 10). A repeat that is a tab of its own (Shabbat HaGadol's Section 2)
 * is already in `playing`.
 */
export function playParts(playing: readonly Part[]): PlayPart[] {
  return playing.flatMap((t): PlayPart[] => {
    if (!t.again) return [t];
    const { again, ...tab } = t;
    return [tab, { ...again, shownAs: t.key }];
  });
}

/** The rows end with the last verse of the book of Psalms (150:6, the verse before readings.jsonl's empty psa 150:7). */
export const endsPsalms = (rows: readonly ReadingRow[]): boolean => {
  const r = rows[rows.length - 1], ps = CHAPTER_VERSES.psa;
  return !!r && r.book === 'psa' && r.chapter === ps.length && r.verse === ps[ps.length - 1];
};

const CLOSING = ['endOfAliyah', 'endOfChapter', 'endOfBook'] as const;
const closingOf = (f: ReturnType<PartFlags>) => Object.fromEntries(CLOSING.map((k) => [k, f[k] ?? false]));

/**
 * Closing flags per played part, by reading type, for the parts as played (playParts). Esther (gated,
 * tests/corpus/speak-esther.test.ts): no END_OF_ALIYAH, END_OF_CHAPTER on a tab that ends its chapter; the other
 * megillot follow Esther (Eichah gated at the end of Ch. 5). Torah/Haftarah: END_OF_ALIYAH on every part, END_OF_BOOK
 * at a book's end (B1/B2), the creation days festive in the Chatan Bereishit section (B3, with `style`). Then RP1 and
 * HS1 above. Tehillim: as Torah.
 */
export function readingFlags(optionType: string, tabs: readonly Part[], style?: Style): PartFlags {
  const base: PartFlags = MEGILLOT.has(optionType)
    ? (i) => {
      const r = tabs[i].range;
      return { endOfAliyah: false, endOfChapter: r.to.v === chapterLength(r.book, r.to.ch) };
    }
    : style ? torahFlags(tabs.map((t) => t.key), style) : TORAH_FLAGS;
  const last = tabs.length - 1;
  const seen = new Map<number, ReadingRow[]>(); // parts are melodised in order: part i − 1's rows are known at part i
  return (i, rows) => {
    seen.set(i, rows);
    let f = base(i, rows);
    // RP1: the part before a repeat is plain (also a tab that carries a folded repeat when it is drawn alone, the staff:
    // so staff == chant); the repeat closes with what that part would have closed with
    if (isRepeatAt(tabs, i + 1) || tabs[i].again) f = { ...f, endOfAliyah: false, endOfChapter: false, endOfBook: false };
    if (isRepeatAt(tabs, i)) f = { ...f, ...closingOf(base(i - 1, seen.get(i - 1) ?? [])) };
    // HS1
    if (optionType === 'Haftarah' && i !== last) f = { ...f, endOfAliyah: false };
    // P8 (units.ts codaVerse): the part that ends the book of Psalms sings its last word again
    if (optionType === 'Tehillim' && endsPsalms(rows)) f = { ...f, coda: true };
    return f;
  };
}
