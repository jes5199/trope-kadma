// Staff layout: items → systems (lines of music). Pure. Plan: docs/superpowers/plans/2026-12-03-m3-staff.md.
// Spacing (bead tt-3k0) measured in the original's staffs, drawn at our scale (staff space 8px):
// m3a-breisheet-gen1_1-3-staff.png, m3c-psalm150-staff.png and shots/6nr/8-spaces-0/5.png; the measurements are in
// docs/OBSERVED.md (tt-3k0). Each item has a BODY (its note or rest, or its lyric when wider) centred on its head, then
// a TRAIL of room before the next item: a syllable's hyphen room, a word's gap, a rest's tail. Systems fill item by
// item, so a word may run on to the next system ("to -" / "hu" at Gen 1:2), as the original's do.
import type { ReadingRow } from '../readings';
import { verseStarts, type Glyph, type StaffItem, type VerseStart } from './model';
import type { Bar, StaffDecor } from './decor';

/** `trail`: the room after the item's body (its head is at x + (width - trail) / 2). */
export type Placed = { item: StaffItem; x: number; width: number; trail: number };
/** A barline at x (a double bar's first stroke is at x). */
export type BarAt = { x: number; kind: Bar };
export type System = {
  items: Placed[];
  /** `marker`: the red section label drawn over this verse label (the part's first verse only) */
  verseLabels: { x: number; label: string; marker?: string }[];
  bars: BarAt[];
  /** time signatures (StaffDecor.timeSigs): `x`, the left of their slot */
  timeSigs?: { x: number; num: number; den: number }[];
  /** labels above the staff (StaffDecor.barLabels): `x`, the bar's double's first stroke */
  barLabels?: { x: number; text: string }[];
  width: number;
  /** the room after a word's last lyric in this layout (wordGap: "Number of spaces to add between words in music") */
  wordGap?: number;
};

type Measure = (text: string, bold: boolean) => number;

/** Space for the treble clef at the start of every system (x of the first slot; m3a/m3c: the verse label 41px in). */
export const CLEF_WIDTH = 40;
/** A note's least body by glyph: m3a "e - lo - him" (eighths) and the extenders of "a - __ __ __ __" are 30–33px head
 *  to head, which is this plus HYPHEN_ROOM. A dot adds DOT_WIDTH, an accidental ACC_WIDTH. */
export const NOTE_MIN: Readonly<Record<Glyph['base'], number>> = { w: 15, h: 12, q: 12, e: 12, s: 12, t: 12, f: 13 };
/** A rest's body: a word's last lyric to the rest's centre is a word gap + about 10.5 (m3a "him" → rest 35px, "yim" 37,
 *  "retz" 38; at 0 and 5 spaces, shots/6nr/8, it moves with the gap). */
export const REST_MIN: Readonly<Record<Glyph['base'], number>> = { w: 21, h: 21, q: 21, e: 21, s: 21, t: 21, f: 21 };
/** The room after a rest: its centre to the next lyric's left is ~19.5px (m3a: "ba" 20, "eit" 19, "v'" 19, "1:2" 19). */
export const REST_TRAIL = 8;
export const DOT_WIDTH = 5;
/** Room for a ♯/♭ before the head. */
export const ACC_WIDTH = 9;
/** Room between two syllables of a word, the hyphen centred in it (m3a "ha - sha - ma - yim": 18–19px from lyric to
 *  lyric), and between the notes of a melisma. */
export const HYPHEN_ROOM = 18;
/** Room after a word's last syllable (and after its last extender) at the default of one space: m3a "ra | e" 22,
 *  "tah | to" 24, "__ | ha" 26; "shit | __" 22 and "__ | rest" 24. */
export const WORD_GAP = 22;
/** What one more (or one fewer) of the panel's "spaces" adds: in shots/6nr/8-spaces-0/5.png against m3a, Gen 1:1's
 *  "shit → __" and "__ → rest" grow 16px a space (31, 47, 111 head to head at 0, 1, 5). */
export const SPACE_WIDTH = 16;
/**
 * The room after a word's lyric for "Number of spaces to add between words in music" (0–9, default 1): the default
 * keeps WORD_GAP, each space more or less moves it by SPACE_WIDTH, and it never goes below 2px (the lyrics of two words
 * must not touch). Fitted to shots/6nr/8 (beads tt-6nr, tt-3k0).
 */
export const wordGap = (spaces: number): number => Math.max(2, WORD_GAP + (spaces - 1) * SPACE_WIDTH);
/** The hyphen drawn between syllables of a word. */
export const HYPHEN = ' - ';
/** A verse label's slot: from the label's left to the first item's body, 67px (m3a "1:1" and "1:2", m3c "150:1" and
 *  "150:2" alike, whatever the label's width); a label wider than that keeps LABEL_GAP after it (UNVERIFIED). */
export const LABEL_SLOT = 67;
export const LABEL_GAP = 10;
export const labelWidth = (label: string, measure: Measure): number => Math.max(LABEL_SLOT, measure(label, false) + LABEL_GAP);
/** Room a barline takes before the item it precedes; the stroke sits BAR_INSET into it (m3c: a bar is 13–14px before
 *  the next item's body or label, 17–23px after a rest's centre; 4–5px after the clef area on a system's start). */
export const BAR_SPACE = 18;
export const BAR_INSET = 5;
/** The end bar: two thin strokes DOUBLE_GAP apart (m3c 1315, 1319), the first END_BAR_SHIFT from the end of the last
 *  item's trail (m3c: the closing half rest's centre is 4.5px before it, inside the rest's trail); END_BAR_SPACE in
 *  all after the last item. */
export const DOUBLE_GAP = 4;
/** A `phrase-double` bar: the short phrase stroke, then the double bar this far right of it (b19 2: ~10px at 2.1's
 *  scale); it takes this much more room than a single bar. */
export const PHRASE_DOUBLE_GAP = 10;
/** Where a bar's double (its first stroke) is, from the bar's x. */
export const doubleX = (b: BarAt): number => (b.kind === 'phrase-double' ? b.x + PHRASE_DOUBLE_GAP : b.x);
/** The room a bar takes before its item. */
const barSpace = (b: Bar): number => BAR_SPACE + (b === 'phrase-double' ? PHRASE_DOUBLE_GAP : 0);
/** A time signature's slot (b14 2a: "4/4" between the clef and the first note). */
export const TIME_SIG_SPACE = 20;
export const END_BAR_SHIFT = -14;
export const END_BAR_SPACE = 2;

/** An item's body: its glyph's least room (+ dot, + accidental), or its lyric (or continuation mark) when wider. */
export function itemBody(item: StaffItem, measure: Measure, extender = '__'): number {
  if (item.kind === 'rest') return REST_MIN[item.glyph.base]; // a dotted rest takes no more room (m3a: "hu 𝄿. va" as "him 𝄽 eit")
  const min = NOTE_MIN[item.glyph.base] + item.glyph.dots * DOT_WIDTH + (item.acc || item.natural || item.quarter ? ACC_WIDTH : 0);
  if (item.lyric) return Math.max(min, measure(item.lyric.text, item.lyric.bold));
  return item.extender ? Math.max(min, measure(extender, false)) : min;
}

const sameWordNote = (a: StaffItem, b: StaffItem | undefined) =>
  !!b && a.kind === 'note' && b.kind === 'note' && a.verse === b.verse && a.word === b.word;

/**
 * The room after items[i]: a rest's tail; a syllable's hyphen room, or the word gap when it ends its word. A melisma's
 * note (no syllable) takes what its syllable took: the hyphen room inside a word ("ru - __ __ ach", m3a: 33px apart),
 * the word gap after the word's last syllable ("yar __ __ __", "him __ __", "deil __ __": 40px apart in m3a and m3c);
 * the word's last note before a rest or the next word takes the word gap.
 */
export function itemTrail(items: readonly StaffItem[], i: number, gap = WORD_GAP): number {
  const item = items[i];
  if (item.kind === 'rest') return REST_TRAIL;
  if (item.lyric) return item.lyric.hyphenAfter ? HYPHEN_ROOM : gap;
  if (!sameWordNote(item, items[i + 1])) return gap;
  for (let k = i - 1; k >= 0 && sameWordNote(items[k], item); k--) {
    const s = items[k];
    if (s.kind === 'note' && s.lyric) return s.lyric.hyphenAfter ? HYPHEN_ROOM : gap;
  }
  return HYPHEN_ROOM; // a system of the word's melisma alone: no syllable to go by
}

/** Width of items[i]: its body and its trail. */
export function itemWidth(items: readonly StaffItem[], i: number, measure: Measure, gap = WORD_GAP, extender?: string): number {
  return itemBody(items[i], measure, extender) + itemTrail(items, i, gap);
}

/**
 * Items → systems of at most `width` (x from the system's left edge; the clef takes [0, CLEF_WIDTH)).
 * Systems fill item by item, as the original's do (m3a: "to -" ends a system and "hu" starts the next; a rest may start
 * one): an item goes on the current system while its slot (with its trail) still fits, else it starts the next. A verse
 * label slot ("1:1") comes right before the verse's first item and travels with it, so a label never ends a system. An
 * item wider than an empty system is placed alone (overflowing). System.width = the x where its last item ends.
 * Decorations (core/staff/decor.ts): a bar before item i takes BAR_SPACE before it (and before its verse label); at the
 * start of a system it follows the clef (the original draws a row's closing bar there when the row ends a system). The
 * end bar takes END_BAR_SPACE after the last item, with it. The marker rides on the first verse label. A break (a folded
 * repeat, tt-p91) starts a new system at its item, its marker over that verse label; a marker (a later tab's start,
 * tt-8hr) rides on its item's verse label without a break. With restWithNext (prayers), a rest goes to the next system
 * unless the item after it (with its bar) fits too, so no system but the last ends on a rest (2.1: clef, rest, barline
 * at a phrase's line start, b8 7; no line of Avot or Ashrei ends on a rest, a comma's rest included, b10 4). A time
 * signature (prayers, b14 2a) takes TIME_SIG_SPACE after its item's bar.
 */
export function layoutSystems(items: StaffItem[], rows: ReadingRow[], width: number, measure: Measure,
  decor?: Pick<StaffDecor, 'bars' | 'end' | 'marker' | 'breaks' | 'markers' | 'labels' | 'restWithNext' | 'timeSigs' | 'barLabels'>, gap = WORD_GAP, extender?: string): System[] {
  const labels = decor?.labels === false ? new Map<number, VerseStart>() : verseStarts(items, rows);
  const bars = decor?.bars ?? new Map<number, Bar>();
  const systems: System[] = [];
  let cur: System | null = null;
  let x = 0;
  items.forEach((it, a) => {
    const label = labels.get(a);
    const bar = bars.get(a);
    const brk = decor?.breaks?.get(a);
    const end = a === items.length - 1 && decor?.end ? decor.end : null;
    const labelW = label ? labelWidth(label.label, measure) : 0;
    const trail = itemTrail(items, a, gap);
    const w = itemBody(it, measure, extender) + trail;
    const sig = decor?.timeSigs?.get(a);
    const unitW = (bar ? barSpace(bar) : 0) + (sig ? TIME_SIG_SPACE : 0) + labelW + w + (end ? END_BAR_SPACE : 0);
    // restWithNext: the rest must fit with the item after it (that item's bar, label and trail included)
    const next = a + 1 < items.length && it.kind === 'rest' && decor?.restWithNext ? a + 1 : -1;
    const nb = next < 0 ? undefined : bars.get(next);
    const nextW = next < 0 ? 0 : (nb ? barSpace(nb) : 0) + (labels.get(next) ? labelWidth(labels.get(next)!.label, measure) : 0)
      + itemBody(items[next], measure, extender) + itemTrail(items, next, gap);
    if (!cur || (cur.items.length > 0 && (x + unitW + nextW > width || brk !== undefined))) {
      cur = { items: [], verseLabels: [], bars: [], width: CLEF_WIDTH, ...(gap !== WORD_GAP && { wordGap: gap }) };
      systems.push(cur);
      x = CLEF_WIDTH;
    }
    if (bar) {
      const b: BarAt = { x: x + BAR_INSET, kind: bar };
      cur.bars.push(b);
      const text = decor?.barLabels?.get(a);
      if (text) (cur.barLabels ??= []).push({ x: doubleX(b), text });
      x += barSpace(bar);
    }
    if (sig) { (cur.timeSigs ??= []).push({ x, num: sig[0], den: sig[1] }); x += TIME_SIG_SPACE; }
    if (label) {
      const marker = a === 0 && decor?.marker ? decor.marker : brk ?? decor?.markers?.get(a);
      cur.verseLabels.push({ x, label: label.label, ...(marker ? { marker } : {}) });
      x += labelW;
    }
    cur.items.push({ item: it, x, width: w, trail });
    x += w;
    if (end) { cur.bars.push({ x: x + END_BAR_SHIFT, kind: end }); x += END_BAR_SPACE; }
    cur.width = x;
  });
  return systems;
}
