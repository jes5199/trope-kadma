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
const TORAH_TYPE = (t: string) => !MEGILLOT.has(t) && t !== 'Haftarah' && t !== 'Tehillim';

/**
 * R-EOA-KQ-BACK (reference b101 2, Ki Tavo "Shabbat Triennial year 1" in Avery/Binder; docs/EXCEPTIONS.md): a Torah part
 * whose last verse has a ketiv/qere and after which the call does NOT go on to the next verse (it jumps back, as Sh'vi'i
 * DEU27:5-27:10 to the Maftir DEU27:7-27:10, or the call ends there, as that Maftir) closes its verse before the last
 * with END_OF_ALIYAH too. Golden b101-2 sings Deut 27:9 LA/YHWF73H ):ELOHE75Y/KF with TIPCHA END_OF_ALIYAH `^d10 C8 a8`
 * and SILLUQ END_OF_ALIYAH `^a10 g8 d3` (marks 1964-1972 and 2166-2173: 155 155 277 233 | 233 233 207 155 Hz) in both
 * parts, as it does 27:10. Not when the call goes on to the next verse: golden b101-4 (Binder Mod 2, Chamishi
 * DEU27:6-27:10 then Shishi from 27:11) sings 27:9 plain, and b91 4 (Mishpatim year 2, R'vi'i ending on the ketiv/qere
 * verse Exo 22:26, then 22:27) plain too. Reference b106a swapped the melodies (year 1 in Binder Mod 2: 27:9 END_OF_ALIYAH;
 * year 2 in Avery/Binder: plain), so it is the layout, not the style. The ketiv/qere as the trigger is UNVERIFIED: it
 * is the one feature of 27:10 we found that no other gated part end shares (every gated Sh'vi'i before a Maftir, and every end of a call, closes on
 * its last verse only). Reach, whole readings: Ki Tavo year 1's Sh'vi'i and Maftir only; a call ending on another tab
 * with a ketiv/qere last verse (played alone, Play to end of Aliyah) takes it too, UNVERIFIED (EXCEPTIONS E35).
 */
/** `on`: the rule; `layout`: its condition that the call does not go on (off: every ketiv/qere part end, the red of b101 4) */
export const EOA_KQ_BACK = { on: true, layout: true };
export function eoaKqBack(rows: readonly ReadingRow[], next: Part | undefined): boolean {
  const r = rows[rows.length - 1];
  if (!EOA_KQ_BACK.on || !r || rows.length < 2 || !r.text.includes('*')) return false;
  if (!next || !EOA_KQ_BACK.layout) return true;
  // the next verse: the same chapter's next, or the next chapter's first (Torah chapter lengths are not in CHAPTER_VERSES)
  const n = next.range;
  return !(n.book === r.book && ((n.from.ch === r.chapter && n.from.v === r.verse + 1) || (n.from.ch === r.chapter + 1 && n.from.v === 1)));
}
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
    // R-EOA-KQ-BACK (reference b101 2): see eoaKqBack
    if (TORAH_TYPE(optionType) && f.endOfAliyah && !f.endOfBook && eoaKqBack(rows, tabs[i + 1])) f = { ...f, endOfAliyahPrev: true };
    return f;
  };
}
