// What Play speaks (M4 T3/T4). Pure.
//
// Observed in the original (reference captures m4-3-play-from-*.txt, B'reisheet Shabbat, 207 config, gated byte for byte
// in tests/corpus/speak-play-from.test.ts):
//   - Play speaks the shown tab and every following TICKED tab as ONE speak() call (one header, marks numbered on
//     across the parts, one trailer); each part is melodised on its own with END_OF_ALIYAH at its end. On Rishon
//     with every tab ticked that is the whole 7,832-mark call (Gen 1:1–6:8 + maftir 6:5–8).
//   - Play with a word selected speaks the same header, then the same call from the selected word's first index mark
//     to the end, byte for byte: the marks are NOT renumbered (Va-yar 1:4 starts at `[:index mark 94]`).
//   - With only Rishon ticked the call is Rishon alone (Va-yar → marks 94–1831, ends at 2:3; capture
//     m4-3-play-from-vayar-1_4-rishon-only.txt).
// UNVERIFIED (R-PLAY-TICKED-GAP): an unticked tab BETWEEN ticked ones is skipped and the call goes on with the next
//   ticked tab (not captured: only "all ticked" and "only Rishon ticked" are).
// UNVERIFIED (R-PLAY-LATER-TAB): Play on a later tab starts the call (mark 0) at that tab, and the shown tab is
//   played even when its own box is unticked. Only Rishon has been captured.
//
// Partial plays (tt-1j8; reference msg 50613, captures m553-*.txt, gated in tests/corpus/speak-range-play.test.ts): the
// "Play (with options)" items, a multi-word range, a double-clicked word. The call is the same header, then the same
// call from the first word's first index mark to the LAST NOTE of the last word (a rest after it is not sung; rests
// inside the span are), then the call's closing `  [JH]`. Marks keep their absolute numbers from the reading start
// (bara...ha-shamayim = marks 5-16; "Play to end of Aliyah" from Gen 1:1 = marks 0-1830, without Rishon's closing rest 1831).
import type { ReadingRow } from '../readings';
import type { Style } from '../melody/tropedef';
import type { MelodyEvent, NoteEvent } from '../melody/events';
import { speakReading, type SpeakOpts, type SpeakPart } from './generate';
import { endsBook } from '../catalog/chapters';
import { creationDayAttribs, CHATAN_BEREISHIT } from '../melody/passages';

/** Where to start: `part` indexes the parts given, `verse` its rows, `word` the verse's space-separated words. */
export type PlayStart = { part: number; verse: number; word: number };
/** What event (= index mark) N sings: part index, verse index in that part's rows, word, and N within its part. */
export type PlayAt = { part: number; verse: number; word: number; local: number };
export type PlayCall = {
  /** the speak() string */ text: string;
  /** the first index mark in `text` (0 without a start) */ first: number;
  /** the last index mark in `text` (the call's last mark without an `end`) */ last: number;
  /** every event of the call from its first part, by mark (also those before `first`) */ events: MelodyEvent[];
  /** `at[N]` for every mark N of the call */ at: PlayAt[];
};

/** Per-part closing flags. Default (Torah, Haftarah: gated) is END_OF_ALIYAH on every part and no END_OF_CHAPTER. */
export type PartFlags = (i: number, rows: ReadingRow[]) => Omit<SpeakPart, 'rows'>;
const lastEndsBook = (rows: ReadingRow[]) => { const r = rows[rows.length - 1]; return !!r && endsBook(r.book, r.chapter, r.verse); };
/**
 * Torah: END_OF_ALIYAH on every part, except that a part whose last verse ends its book gets END_OF_BOOK instead (B1,
 * golden m16-b Vaychi Sh'vi'i and Maftir at Gen 50:26, m16-c Chatan HaTorah at Deut 34:12; docs/M5-GATES.md).
 */
export const TORAH_FLAGS: PartFlags = (_i, rows) => ({ endOfAliyah: true, ...(lastEndsBook(rows) && { endOfBook: true }) });
/**
 * TORAH_FLAGS plus the passage attributes of a tab by its sedrot key: the Chatan Bereishit section (Simchat Torah)
 * sings the creation days festively (B3, IN_CREATION_DAY; golden m16-c Gen 1:5 … 1:31). `keys[i]` is part i's key.
 */
export function torahFlags(keys: readonly string[], style: Style): PartFlags {
  const festive = creationDayAttribs(style);
  return (i, rows) => ({ ...TORAH_FLAGS(i, rows), ...(keys[i] === CHATAN_BEREISHIT && festive && { attribs: festive }) });
}

/** `a` is before `b` in the call (part, then verse, then word). */
const before = (a: PlayStart, b: PlayStart) => a.part !== b.part ? a.part < b.part : a.verse !== b.verse ? a.verse < b.verse : a.word < b.word;

/**
 * The speak() call for `parts` (the shown tab first, then the following ticked tabs), from `start` if given, up to and
 * including the word `end` if given (its last note: `word` may be past the verse's last word, e.g. Infinity, for "to the
 * end of the verse"; `verse` likewise for "to the end of the part").
 */
export function playCall(parts: ReadingRow[][], start: PlayStart | null, style: Style, opts: SpeakOpts, flags: PartFlags = TORAH_FLAGS,
  end: PlayStart | null = null): PlayCall {
  if (!parts.length) throw new Error('playCall: no parts');
  const sp = speakReading(parts.map((rows, i) => ({ rows, ...flags(i, rows) })), style, opts);
  const verseIdx = parts.map((rows) => new Map(rows.map((r, i) => [`${r.chapter}:${r.verse}`, i])));
  const at: PlayAt[] = [];
  let part = 0;
  sp.events.forEach((e, i) => {
    while (part + 1 < sp.partStarts.length && i >= sp.partStarts[part + 1]) part++;
    const verse = verseIdx[part].get(`${e.verse.chapter}:${e.verse.verse}`);
    if (verse === undefined) throw new Error(`event ${i}: verse ${e.verse.chapter}:${e.verse.verse} is not in part ${part}`);
    at.push({ part, verse, word: e.kind === 'note' ? e.word : e.afterWord, local: i - sp.partStarts[part] });
  });
  const lastAll = at.length - 1;
  if (!start && !end) return { text: sp.text, first: 0, last: lastAll, events: sp.events, at };
  // The selected word's first mark (its first note: a rest belongs to the word before it).
  let first = 0;
  if (start) {
    first = at.findIndex((a, i) => a.part === start.part && sp.events[i].kind === 'note' &&
      (a.verse > start.verse || (a.verse === start.verse && a.word >= start.word)));
    if (first < 0) throw new Error(`playCall: nothing to sing at or after part ${start.part} verse ${start.verse} word ${start.word}`);
    // K2 read prefixes (tt-1vl, golden b2-2, Gen 33:4 (AL-*CAW.F)RO/W **CAW.F)RF73/YW). From the qere, the syllables
    // the prefix lent it are left out (b2-2-qere-to-end-of-verse: mark 1948 TSA, not 1947 AL). From the prefix's own
    // stop (no notes), the play starts at the word before it (b2-2-blank-trope-step-to-end-of-verse: 1943 VAYIPOL), in
    // the same verse: a prefix that is its verse's first word starts at its own lent syllables (golden b18-5, Lev 21:5
    // LO75)-*YIQ:R:XFH **YIQ:R:X70W., Play to end of Verse from w1: mark 159 `L 'O`, not 21:4's last word at 152).
    const e0 = sp.events[first];
    // R-PSALM-EMPTY-SYL: from the bare `=` word (no notes of its own) the play starts with its empty note, lent to the
    // word after it (golden b53-5c 146:1 / 72:1 from the empty unit, marks 6 / 5); from that word, after it (K2's rule)
    const fromGap = e0.kind === 'note' && !!e0.leadEmpty && !(at[first].verse === start.verse && at[first].word === start.word);
    if (e0.kind === 'note' && e0.lent && !fromGap) {
      if (at[first].verse === start.verse && at[first].word === start.word) {
        while (first < at.length && (sp.events[first] as NoteEvent).lent && at[first].word === start.word) first++;
      } else {
        let p = first - 1;
        while (p >= 0 && sp.events[p].kind !== 'note') p--;
        if (p >= 0 && at[p].part === start.part && at[p].verse === start.verse) {
          const w = at[p];
          while (p > 0 && sp.events[p - 1].kind === 'note' && at[p - 1].part === w.part && at[p - 1].verse === w.verse && at[p - 1].word === w.word) p--;
          first = p;
        }
      }
    }
  }
  const m0 = sp.text.indexOf('[:index mark 0]'), mf = sp.text.indexOf(`[:index mark ${first}]`);
  if (!end) return { text: sp.text.slice(0, m0) + sp.text.slice(mf), first, last: lastAll, events: sp.events, at };
  // A word with no notes of its own (a ketiv: its qere, the next word, sings it; layout.ts draws the ketiv on the
  // qere's piece) ends at the word that sings it. Eichah 5 has 6, Esther 1:16 one.
  const isNote = (i: number) => sp.events[i].kind === 'note';
  const e0 = end;
  if (Number.isFinite(e0.verse) && Number.isFinite(e0.word)
    && !at.some((a, i) => isNote(i) && a.part === e0.part && a.verse === e0.verse && a.word === e0.word)) {
    const j = at.findIndex((a, i) => isNote(i) && before(e0, a));
    if (j >= 0) end = { part: at[j].part, verse: at[j].verse, word: at[j].word };
  }
  // The end word's last note: the last note at or before it.
  let last = -1;
  for (let i = lastAll; i >= first; i--) if (sp.events[i].kind === 'note' && !before(end, at[i])) { last = i; break; }
  if (last < 0) throw new Error(`playCall: nothing to sing from mark ${first} to part ${end.part} verse ${end.verse} word ${end.word}`);
  const tail = /\s*\[JH\]\s*$/.exec(sp.text);
  if (!tail) throw new Error('playCall: the call has no closing [JH]');
  const next = last < lastAll ? sp.text.indexOf(`[:index mark ${last + 1}]`) : tail.index;
  const body = sp.text.slice(mf, next).replace(/\s+$/, '');
  return { text: sp.text.slice(0, m0) + body + tail[0], first, last, events: sp.events, at };
}
