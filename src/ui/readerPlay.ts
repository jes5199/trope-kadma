// The reader's play options (tt-1j8): word ranges, "Play (with options)", the hotkeys, repeat. Pure.
//
// Observed in the original (reference msg 50613: speak strings speak/m553/, gated byte for byte in
// tests/corpus/speak-range-play.test.ts; shots shots/m553/; B'reisheet Shabbat, every tab ticked, baseline prefs):
// - A range: click a word, then Shift+click another, or Shift+Left/Right (Left moves FORWARD in the Hebrew, i.e. to
//   the next word in reading order). Every word of the range gets its own grey box; the score greys the span.
// - Play (toolbar, F5, Space when stopped): a range of 2+ words plays the range ONCE (m553-play-range, -f5-range,
//   -space-afterF2: marks 5–16); one word selected plays from it to the end of every ticked tab (m553-f5-single
//   == -space-fresh: marks 5–7831); nothing selected plays the whole call (M4).
// - "Play (with options)" menu, in order: Repeat play selected words; Play to end of Aliyah (from the word to the
//   shown tab's last note: m553-menu-aliyah, marks 0–1830); Play to end of Verse (m553-menu-verse, 0–23); Play to end
//   of Trope Group (m553-menu-group, 0–9: b'reishit bara elohim, the group the etnachta closes); Play selected Word
//   (m553-menu-word, 0–3). The chosen item's icon goes onto the button, which then plays that item.
// - F2 Stop. F3 repeat the selection until Stop (a range: the range, m553-f3-range2; one word: its trope group,
//   m553-f3-repeat = the group string, 10 passes). F4 Play to end of Trope Group (m553-f4-rishon == -menu-group; NOT
//   end of aliyah as the user's guide says), whatever item the button holds. F5 Play. Space: Play, or Stop if playing.
// - Double-click a word (Hebrew, m553-dbl-hebrew: elohim, marks 7–9) or a lyric in the score (m553-dbl-score: bara,
//   marks 5–6): that word alone.
// - Every partial call keeps the index marks' absolute numbers (core/speak/playFrom.ts playCall `end`).
// UNVERIFIED: F3 with one word selected repeats from the word to its group's end (the capture started at the group's
//   first word, so "the whole group" would give the same bytes); "Play selected Word" with a range plays the range's
//   first word; the button's action before any item is chosen (fresh launch shows the verse and aliyah icons): here it
//   opens the menu; a ketiv-only word (not drawn on its own: it rides on its qere) plays its qere; Space on a
//   focused word outside the selection selects that word and plays from it.
// Observed (reference msg 50725, speak/jd2/, gated in tests/corpus/speak-jd2.test.ts): "Play to end of Aliyah" on a tab
//   carrying a folded repeat (Eichah Ch. 5, from 5:22) includes the repeat 5:21 (jd2-2-lam5-22-aliyah); on a Haftarah
//   it runs on through the following sections (HS-ALIYAH: Shabbat Rosh Chodesh, Section 1's 66:24 on through Section 2,
//   jd2-1-isa66-24-aliyah; CONFIRMED by reference msg 50729, Shavuot Haftarah Day 2, HAB 2:20 on through Section 2's
//   HAB 3:1-19, which is not a repeat: jd2-4-shavuot2-sec1-aliyah). A ketiv label is no click target (a double-click there played the tab's first word).
import type { ReadingsDb, ReadingRow } from '../core/readings';
import { tabParts, type SedrotOption } from '../core/catalog/sedrot';
import { playParts } from '../core/speak/sections';
import { colorGroups, type WordGroup } from '../core/tropes/colors';
import { melodyOptsFor } from '../core/melody/styles';
import { auxMelody } from '../core/melody/auxMelody';
import type { Style } from '../core/melody/tropedef';
import { playbackOpts } from '../core/speak/speed';
import { infoVerses, type InfoVerse } from './wordInfo';
import { boxHead } from './layout';
import { partFlagsFor, playChant, type Chant } from './chant';
import { hearSpeakOpts } from './hear';
import { partRows, type Prefs } from './store';
import { customPlayParts } from '../core/custom/custom';

export type PlayMode = 'repeat' | 'aliyah' | 'verse' | 'group' | 'word';
/** The menu, in the original's order, with its labels. */
export const PLAY_OPTIONS: readonly { mode: PlayMode; label: string }[] = [
  { mode: 'repeat', label: 'Repeat play selected words' },
  { mode: 'aliyah', label: 'Play to end of Aliyah' },
  { mode: 'verse', label: 'Play to end of Verse' },
  { mode: 'group', label: 'Play to end of Trope Group' },
  { mode: 'word', label: 'Play selected Word' },
];

/** A word of the shown tab as ReadingView keys it: `${verse}.${word}` (verse indexes the tab's rows, then a folded
 *  repeat's at nMain + i). */
export type WordRef = { verse: number; word: number;
  /** the continuous reading (ui/doc.ts): the tab this word is in when it is not the tab the play starts on (a range
   *  that ends in a later tab); `verse` is then that tab's own */ tab?: string };
export const parseKey = (k: string): WordRef => { const [verse, word] = k.split('.').map(Number); return { verse, word }; };
export const keyOf = (w: WordRef) => `${w.verse}.${w.word}`;
const cmp = (a: WordRef, b: WordRef) => a.verse - b.verse || a.word - b.word;

// ------------------------------------------------------------------ the selection

/** The selection: the clicked word (`anchor`: the status bar's word) and the other end of a range (`focus`). */
export type RangeSel = { anchor: string; focus: string };
/** The selection's words in reading order, from `order` (every selectable word key of the tab, in reading order). */
export function rangeKeys(sel: RangeSel | null, order: readonly string[]): string[] {
  if (!sel) return [];
  const a = order.indexOf(sel.anchor), f = order.indexOf(sel.focus);
  if (a < 0 || f < 0) return a >= 0 ? [sel.anchor] : [];
  return order.slice(Math.min(a, f), Math.max(a, f) + 1);
}
/** The first and last word of the selection, in reading order. */
export function span(sel: RangeSel): { from: WordRef; to: WordRef } {
  const a = parseKey(sel.anchor), f = parseKey(sel.focus);
  return cmp(a, f) <= 0 ? { from: a, to: f } : { from: f, to: a };
}
export const isRange = (sel: RangeSel | null) => !!sel && sel.anchor !== sel.focus;
/** A plain click selects one word; a Shift+click extends from the anchor (or selects, with nothing selected). */
export function clickSel(sel: RangeSel | null, key: string, shift: boolean): RangeSel {
  return shift && sel ? { anchor: sel.anchor, focus: key } : { anchor: key, focus: key };
}
/**
 * An arrow key: `forward` = the next word in reading order (Left in the Hebrew, which reads right to left). With Shift
 * the focus moves and the anchor stays (a range); without, the caret moves (one word). Clamped at the tab's ends.
 */
export function arrowSel(sel: RangeSel | null, order: readonly string[], forward: boolean, shift: boolean): RangeSel | null {
  if (!order.length) return sel;
  if (!sel) return { anchor: order[0], focus: order[0] };
  // From the moving end (a plain arrow on a range collapses it to the word past that end).
  const i = order.indexOf(sel.focus);
  if (i < 0) return sel;
  const next = order[Math.max(0, Math.min(order.length - 1, i + (forward ? 1 : -1)))];
  return shift ? { anchor: sel.anchor, focus: next } : { anchor: next, focus: next };
}

/**
 * Space on a focused word (`focused`, its key; null: focus is elsewhere): the selection to play. A word inside the
 * selection keeps it (Shift+click leaves focus on the range's last word: Space plays the range, m553-space-afterF2);
 * any other word becomes the selection, so a keyboard user's Space acts on the word they Tabbed to.
 */
export function spaceSel(sel: RangeSel | null, order: readonly string[], focused: string | null): RangeSel | null {
  if (!focused || !order.includes(focused)) return sel;
  if (sel && rangeKeys(sel, order).includes(focused)) return sel;
  return { anchor: focused, focus: focused };
}

/** Every word key of the tab in reading order: words with a trope group (paragraph markers and empty words have
 *  none) that are drawn (`drawn`, from tabWords: a ketiv-only word rides on its qere and is not a word of its own). */
export function wordOrder(groups: readonly (readonly (WordGroup | null)[])[], drawn?: (v: number, w: number) => boolean): string[] {
  return groups.flatMap((g, v) => g.flatMap((x, w) => (x && (!drawn || drawn(v, w)) ? [`${v}.${w}`] : [])));
}

/** Each word's trope group (core/tropes/colors.ts colorGroups: the group the next closer ends) for the tab's rows. */
export function tabGroups(rows: readonly ReadingRow[], book: string, showUnknown = false): (WordGroup | null)[][] {
  return colorGroups(infoVerses(rows, book, showUnknown), { tehillim: book === 'psa' });
}

/**
 * The shown tab's words as ReadingView keys them: its own rows (`nMain`), then a folded repeat's (tabRows: Eichah 5:21
 * after 5:22), each with its trope groups (colorGroups per block, as ReadingView draws them), and the words in reading
 * order (wordOrder, ketiv-only words left out: layout.ts puts a ketiv on its qere's piece; so is a two-word oleh ve-yored's
 * yored word, layout.ts boxHead).
 */
export function tabWords(rows: readonly ReadingRow[], nMain: number, book: string, showUnknown = false):
  { groups: (WordGroup | null)[][]; order: string[]; info: InfoVerse[] } {
  const info = infoVerses(rows, book, showUnknown);
  const t = { tehillim: book === 'psa' };
  const groups = [...colorGroups(info.slice(0, nMain), t), ...(rows.length > nMain ? colorGroups(info.slice(nMain), t) : [])];
  const drawn = (v: number, w: number) => {
    const segs = info[v]?.words?.[w]?.segments;
    // the yored word of a two-word oleh ve-yored is in the oleh's box, no stop of its own (layout.ts boxHead, b18 2c)
    if (info[v] && boxHead(info[v].tropes, w, t.tehillim) !== w) return false;
    return !segs || segs.some((x) => x.t !== 'break' && x.kq !== 'ketiv');
  };
  return { groups, order: wordOrder(groups, drawn), info };
}

/**
 * A read prefix before a maqaf and its ketiv (K1, `(AL-*CAW.F)RO/W` before the qere `**CAW.F)RF73/YW`, Gen 33:4): its
 * letters are drawn and it is a stop of its own when stepping word by word, but it has no notes (the qere sings them),
 * an empty trope name, and no box in the text or the staff (shots/b2/2-step-back-5.png; tt-1vl, docs/OBSERVED.md).
 */
export const isReadPrefix = (segs: readonly { t: string; kq?: string }[] | undefined): boolean => {
  if (!segs) return false;
  const k = segs.findIndex((s) => s.kq === 'ketiv' && s.t === 'letter');
  return k > 0 && segs.slice(0, k).some((s) => s.t === 'letter' && !s.kq);
};

// ------------------------------------------------------------------ what to play

/** What starts a play. 'play': the toolbar's Play / F5 / Space; a mode: the menu or F3/F4; 'dbl': a double-click. */
export type PlayRequest = { kind: 'play' } | { kind: 'mode'; mode: PlayMode } | { kind: 'dbl'; key: string };
/** From `start` (null: the tab's first word) up to and including `end` (null: the end of the call); `repeat` until Stop.
 *  `Infinity` as a word or verse means "to the last one". */
export type PlaySpan = { start: WordRef | null; end: WordRef | null; repeat: boolean };

/** The last word of `w`'s trope group (groups never cross a verse). A word with no group ends at itself. */
export function groupEnd(groups: readonly (readonly (WordGroup | null)[])[], w: WordRef): WordRef {
  const g = groups[w.verse];
  const id = g?.[w.word]?.id;
  if (!g || id === undefined) return w;
  let last = w.word;
  for (let i = w.word; i < g.length; i++) if (g[i]?.id === id) last = i;
  return { verse: w.verse, word: last };
}

/**
 * The span a request plays. `groups` are the shown tab's (tabGroups); `nMain` its own rows (a folded repeat's words
 * come after). No selection: the menu items start at the tab's first word (UNVERIFIED: the capture had the first word
 * selected); Play plays the whole call.
 */
export function playSpan(req: PlayRequest, sel: RangeSel | null, groups: readonly (readonly (WordGroup | null)[])[], nMain: number): PlaySpan {
  if (req.kind === 'dbl') { const w = parseKey(req.key); return { start: w, end: w, repeat: false }; }
  const s = sel ? span(sel) : null;
  const from = s?.from ?? { verse: 0, word: 0 };
  const range = isRange(sel);
  // To the end of the tab: its last verse, or (a tab carrying a folded repeat, shown on it) the repeat's last verse:
  // readerChant resolves verse Infinity (on a Haftarah: the end of the call, HS-ALIYAH). Eichah Ch. 5: golden jd2-2.
  const ofTab = (_w: WordRef): WordRef => ({ verse: Infinity, word: Infinity });
  if (req.kind === 'play') return range ? { start: s!.from, end: s!.to, repeat: false } : { start: s?.from ?? null, end: null, repeat: false };
  switch (req.mode) {
    case 'repeat': return { start: from, end: range ? s!.to : groupEnd(groups, from), repeat: true };
    case 'aliyah': return { start: from, end: ofTab(from), repeat: false };
    case 'verse': return { start: from, end: { verse: from.verse, word: Infinity }, repeat: false };
    case 'group': return { start: from, end: groupEnd(groups, from), repeat: false };
    case 'word': return { start: from, end: from, repeat: false };
  }
}

/** The parts the shown tab's Play speaks (the tab, then the following ticked tabs; a folded repeat its own part), their
 *  rows, and where a display key's verse is in them (part 0, or part 1 for a folded repeat's verse). */
/** `from`: the call's part the shown tab is (the call starts at the first ticked tab) */
export type ReaderChant = { chant: Chant & { first: number; last: number }; playing: ReturnType<typeof playParts>; rowsOf: ReadingRow[][]; from: number };

/**
 * THE play path (App.onPlay and the byte gates call this): the chant for `span` on tab `partKey` of `option`, with the
 * user's prefs (Speed, Voice, What you hear). `ticked`: tab key → ticked (absent = ticked). `auxStyle`: the style of the
 * option's TYPEAUX TYPE (its chosen one), for a haftarah sung partly in the Eichah melody; ignored without TYPEAUX.
 */
export function readerChant(db: ReadingsDb, option: SedrotOption, partKey: string, ticked: Record<string, boolean>, sp: PlaySpan,
  style: Style, prefs: Prefs, auxStyle: Style | null = null): ReaderChant | { error: string } {
  const tabs = tabParts(option);
  if (!tabs.some((t) => t.key === partKey)) return { error: `no tab ${partKey}` };
  // ONE call of every ticked tab from the first (the shown tab plays even if unticked; an unticked tab between ticked
  // ones is skipped, UNVERIFIED R-PLAY-TICKED-GAP), started at the shown tab, marks not renumbered. A custom reading
  // (M11, golden m553c-custom-*: Rishon, Shishi, Maftir) and an ordinary one alike (golden m663-4 Va'etchanan, Play
  // from the R'vi'i tab: marks 3939–8472, R-PLAY-LATER-TAB; reference msg 50669). A tab carrying a folded repeat
  // (Part.again) is followed by it as a part of the call (core/speak/sections.ts).
  const playing = playParts(customPlayParts(tabs, partKey, ticked).parts);
  const from = Math.max(0, playing.findIndex((t) => t.key === partKey));
  const rowsOf: ReadingRow[][] = [];
  for (const t of playing) {
    // Vayishlach's Chamishi GEN33:21-35:11 (Gen 33 has 20 verses) reads 34:1-35:11 (core/catalog/range.ts clampRange,
    // tt-0h6). A range that still does not expand fails the whole call: none in sedrot.xml (catalog.test.ts).
    const l = partRows(t, db);
    if ('error' in l) return { error: l.error };
    rowsOf.push(l.rows);
  }
  const nMain = rowsOf[from].length;
  // A display key → the call's part: the tab's rows are part 0; a word of its folded repeat (verse nMain + i) is in
  // part 1 when that part is the repeat shown on this tab.
  const repeatHere = playing[from + 1]?.shownAs === playing[from].key && !!rowsOf[from + 1];
  const inCall = (w: WordRef | null): { part: number; verse: number; word: number } | null => {
    if (!w) return null;
    if (w.tab !== undefined && w.tab !== partKey) {
      // a later tab of the call (a range across tabs, tt-8hr), or its folded repeat (verse nMain + i of that tab)
      const i = playing.findIndex((t) => t.key === w.tab && !t.shownAs);
      if (i < 0) return null;
      const n = rowsOf[i].length;
      if (w.verse < n) return { part: i, verse: w.verse, word: w.word };
      return playing[i + 1]?.shownAs === w.tab && w.verse - n < rowsOf[i + 1].length ? { part: i + 1, verse: w.verse - n, word: w.word } : null;
    }
    if (w.verse < nMain) return { part: from, verse: w.verse, word: w.word };
    if (repeatHere && (w.verse === Infinity || w.verse - nMain < rowsOf[from + 1].length))
      return { part: from + 1, verse: w.verse === Infinity ? Infinity : w.verse - nMain, word: w.word };
    if (w.verse === Infinity) return { part: from, ...w }; // the tab's end
    return null;
  };
  const start = inCall(sp.start) ?? (from ? { part: from, verse: 0, word: 0 } : null);
  // HS-ALIYAH (docs/OBSERVED.md): a Haftarah's sections are one aliyah (as HS1 closes them: END_OF_ALIYAH only on the
  // last), so "to the end of the tab" (verse Infinity: Play to end of Aliyah) on a Haftarah runs to the end of the call
  // (golden jd2-1-isa66-24-aliyah: Section 1's 66:24 on through Section 2's repeated 66:23). CONFIRMED (reference 50729,
  // golden jd2-4-shavuot2-sec1-aliyah): Shavuot Day 2's Section 2 (HAB 3:1-19) is no repeat and still joins.
  // Cut at the last part's last word, as a partial play (its trailing rest dropped, as m553-menu-aliyah's).
  const haftarahToEnd = option.type === 'Haftarah' && sp.end?.verse === Infinity;
  const end = haftarahToEnd ? { part: playing.length - 1, verse: Infinity, word: Infinity } : inCall(sp.end);
  if (sp.end && !end) return { error: 'the selected words are not in this tab' };
  // The call is always built from EVERY part and cut at the span: a part's closing flags depend on the parts after it
  // (END_OF_CHAPTER on Eichah 5:22 only when no repeat follows; Haftarah sections), so a call of fewer parts would
  // sing the span's last verse differently (gated in tests/corpus/speak-range-flags.test.ts).
  const type = option.type;
  const pb = hearSpeakOpts(prefs, playbackOpts(prefs.speed, prefs.voiceLevel));
  // TYPEAUX (core/melody/auxMelody.ts): the verses H19 gives the second melody are sung in `auxStyle` (reference b25 3a/3c)
  const aux = auxMelody(option, db, auxStyle);
  const chant = playChant(rowsOf, start, style, { ...melodyOptsFor({}, type), ...pb, ...(aux && { aux }) }, partFlagsFor(type, playing, style), end);
  return { chant, playing, rowsOf, from };
}

// ------------------------------------------------------------------ one play, start to finish

/** Play generations: each play and each Stop takes a new one; a play whose load finishes after another play or a Stop
 *  is stale and does nothing (a Stop during the first load, which fetches the engine and styles, is not lost). */
export class PlayGen {
  private n = 0;
  begin(): number { return ++this.n; }
  cancel(): void { this.n++; }
  live(t: number): boolean { return t === this.n; }
}
export type PlayRun<T> = {
  gen: PlayGen;
  /** the async part (the chant source and the styles; slow on the first Play) */ load(): Promise<T>;
  /** the chant, after the load (null: nothing to do, e.g. the tab changed meanwhile) */
  build(v: T): { chant: Chant; repeat: boolean } | { error: string } | null;
  play(c: Chant): void;
  /** the chant a pass's end starts again (repeat), or null */ setRepeat(c: Chant | null): void;
  /** back to idle, with a message for the user if any */ idle(msg?: string): void;
};
/** One play (App.onPlay): load, then, unless a Stop or another play came meanwhile, build and play it. */
export async function runPlay<T>(r: PlayRun<T>): Promise<void> {
  const tok = r.gen.begin();
  r.setRepeat(null);
  let v: T;
  try { v = await r.load(); } catch (e) { if (r.gen.live(tok)) r.idle(`Cannot chant: ${(e as Error).message}`); return; }
  if (!r.gen.live(tok)) return;
  try {
    const b = r.build(v);
    if (!b) { r.idle(); return; }
    if ('error' in b) { r.idle(`Cannot chant: ${b.error}`); return; }
    if (b.repeat) r.setRepeat(b.chant);
    r.play(b.chant);
  } catch (e) { r.idle(`Cannot chant: ${(e as Error).message}`); }
}

// ------------------------------------------------------------------ hotkeys

/** The play a hotkey starts: F5 and Space are Play; F3 repeats; F4 is always "to end of Trope Group" (not the
 *  button's item). Null: not a play key. */
export function requestFor(a: HotkeyAction): PlayRequest | null {
  if (a === 'play' || a === 'toggle') return { kind: 'play' };
  if (a === 'repeat') return { kind: 'mode', mode: 'repeat' };
  if (a === 'group') return { kind: 'mode', mode: 'group' };
  return null;
}

export type HotkeyAction = 'stop' | 'repeat' | 'group' | 'play' | 'toggle' | 'next' | 'prev' | 'extendNext' | 'extendPrev';
/** Where the key went: an editable field or a native control (Space activates it) takes the key itself. */
export type KeyTarget = { tag: string; editable: boolean; role?: string | null };
/**
 * The reader's hotkeys: F2 Stop, F3 repeat, F4 to the end of the trope group, F5 Play, Space Play/Stop, Left/Right a
 * word forward/back (Left = forward in the Hebrew), with Shift extending the range. None while a modal dialog is open
 * or while typing (input, textarea, select, contenteditable); Space and the arrows also not on a native control (a
 * button, a link, a checkbox: Space and the arrows are its own). Modifiers other than Shift: none.
 */
export function hotkey(e: { key: string; shiftKey: boolean; ctrlKey: boolean; altKey: boolean; metaKey: boolean; repeat?: boolean },
  target: KeyTarget, modalOpen: boolean): HotkeyAction | null {
  if (modalOpen || e.ctrlKey || e.altKey || e.metaKey) return null;
  const tag = target.tag.toLowerCase();
  if (target.editable || tag === 'input' || tag === 'textarea' || tag === 'select') return null;
  const native = tag === 'button' || tag === 'a' || tag === 'summary';
  switch (e.key) {
    // A held F key auto-repeats: only its first press counts (a held F3 must not restart the repeat on every tick).
    case 'F2': return e.shiftKey || e.repeat ? null : 'stop';
    case 'F3': return e.shiftKey || e.repeat ? null : 'repeat';
    case 'F4': return e.shiftKey || e.repeat ? null : 'group';
    case 'F5': return e.shiftKey || e.repeat ? null : 'play';
    case ' ': case 'Spacebar': return native || e.shiftKey || e.repeat ? null : 'toggle';
    case 'ArrowLeft': return native ? null : e.shiftKey ? 'extendNext' : 'next';
    case 'ArrowRight': return native ? null : e.shiftKey ? 'extendPrev' : 'prev';
    default: return null;
  }
}
