// Staff drawing geometry: a laid-out System → a flat list of shapes the Staff component turns into SVG. Pure.
// Coordinates are SVG pixels inside one system's <svg>; x comes from the layout (src/core/staff/layout.ts), which
// already reserves the clef area at the left. Steps count diatonic steps from C4 (C4 = 0); the treble staff's lines are E4 G4 B4 D5 F5 = steps
// 2 4 6 8 10, so an even step sits on a line (or a ledger line) and an odd step in a space.
import type { Glyph, StaffItem, StaffNote } from '../core/staff/model';
import { DOUBLE_GAP, HYPHEN, TIME_SIG_SPACE, doubleX, type Placed, type System } from '../core/staff/layout';

/** One staff space (the distance between two staff lines), px. */
export const SP = 8;
/** A bar label ("[Free]") starts this far left of its double bar, its baseline this far above the top line (b19 2). */
export const BAR_LABEL_LEFT = 4;
export const BAR_LABEL_RISE = 5;
export const HALF = SP / 2;
export const TOP_LINE_STEP = 10; // F5
export const MIDDLE_STEP = 6; // B4
export const HEAD_RX = 4.7;
export const HEAD_RY = 3.5;
export const STEM_LEN = 3.5 * SP;
export const LYRIC_GAP = 16; // lowest ink → lyric baseline
export const FLAG_GAP = 6; // between stacked flags along the stem
export const MARKER_RISE = 19; // section marker baseline above the lyric baseline
/** "Show tropes on English transliteration" (tt-jdj, shots/6nr/6): each mark is drawn on a no-break space (so no dotted
 *  circle) in the Hebrew face, centred on its syllable. Its baseline sits TROPE_ABOVE_DY / TROPE_BELOW_DY from the lyric
 *  baseline (an above mark rises from its baseline, a below mark hangs from it); a system with above marks moves its
 *  lyric line down TROPE_ABOVE_ROOM, one with below marks grows TROPE_BELOW_ROOM. */
export const TROPE_ABOVE_DY = -2;
export const TROPE_BELOW_DY = 8;
export const TROPE_ABOVE_ROOM = 6;
export const TROPE_BELOW_ROOM = 9;
export const TROPE_BASE = '\u00A0';

/** y of a step relative to the top staff line (F5 = 0, growing downwards). */
export const stepY = (step: number): number => (TOP_LINE_STEP - step) * HALF;
/** Stems go up for notes below the middle line, down from the middle line upwards. */
export const stemUp = (step: number): boolean => step < MIDDLE_STEP;
export const onLine = (step: number): boolean => step % 2 === 0;
export const isOpen = (g: Glyph): boolean => g.base === 'w' || g.base === 'h';
export const hasStem = (g: Glyph): boolean => g.base !== 'w';

const FLAGS: Record<Glyph['base'], number> = { w: 0, h: 0, q: 0, e: 1, s: 2, t: 3, f: 4 };
export const flagCount = (g: Glyph): number => FLAGS[g.base];

/** The ledger lines a note at `step` needs: C4 and below (0, -2, …), A5 and above (12, 14, …). */
export function ledgerSteps(step: number): number[] {
  const out: number[] = [];
  for (let s = 0; s >= step; s -= 2) out.push(s);
  for (let s = 12; s <= step; s += 2) out.push(s);
  return out;
}

/** Stem length: 3.5 spaces, longer by a space for each flag past two so the flags fit. */
export const stemLength = (g: Glyph): number => STEM_LEN + Math.max(0, flagCount(g) - 2) * SP;

/** Augmentation dot: right of the head, in the space (a head on a line moves its dot up half a space). */
export function dotPos(cx: number, step: number): { x: number; y: number } {
  return { x: cx + HEAD_RX + 4, y: stepY(step) - (onLine(step) ? HALF : 0) };
}

/** Noto Music (U+1D11E clef, rests U+1D13B…U+1D141; ♯ ♭ from Miscellaneous Symbols). */
export const CLEF = '\u{1D11E}';
export const REST: Record<Glyph['base'], string> = {
  w: '\u{1D13B}', h: '\u{1D13C}', q: '\u{1D13D}', e: '\u{1D13E}', s: '\u{1D13F}', t: '\u{1D140}', f: '\u{1D141}',
};
export const ACC: Record<'#' | 'b', string> = { '#': '♯', b: '♭' };
export const NATURAL = '♮';
/** R-QUARTER-ACC (reference b54, b54-noach-halab-staff.png): a quarter-tone note on an unaltered letter draws its quarter
 *  tone as the accidental, in the accidental's slot, with no arrow. The Haftarah Syrian - Halab (Aleppo) `fx` (Isa 54:1
 *  "sh'mei-mah __", 54:2 "mish-k'-no-ta- __") is an F4 head with a half sharp (one upright, two rising strokes; Noto
 *  Music U+1D132), on each such note (no carry, as ♭ is redrawn on every B♭ in the same shot). Quarter-flat (`e/` `b/`,
 *  only the Torah Halab style, PITCHBEND 4) U+1D133 by analogy: UNVERIFIED. */
export const QUARTER_ACC: Record<1 | -1, string> = { 1: '\u{1D132}', [-1]: '\u{1D133}' };
/** The accidental drawn before a note's head, or null: ♯/♭, a quarter-tone sign (R-QUARTER-ACC), or ♮. */
export function accidentalText(n: Pick<StaffNote, 'acc' | 'natural' | 'quarter'>): string | null {
  if (n.acc) return ACC[n.acc];
  if (n.quarter) return QUARTER_ACC[n.quarter];
  return n.natural ? NATURAL : null;
}
/** A quarter tone on an altered note (only Torah Halab's bent `e/` `b/`, never captured) still gets the arrow:
 *  UNVERIFIED (reference b55 9 has a Torah Halab staff). */
const quarterArrow = (n: Pick<StaffNote, 'acc' | 'quarter'>) => !!n.quarter && !!n.acc;

type Measure = (text: string, bold: boolean) => number;
/** The head's centre x: the middle of its body (its slot less the trailing hyphen room / word gap / rest tail the
 *  layout left after it), so the lyric centres under it. */
export const headX = (p: Placed): number => p.x + Math.max(p.width - p.trail, 0) / 2;

/** A flag (one of `n` on a stem): a filled curl from the stem end outwards to the right, mirrored for stem down. */
export function flagPath(x: number, yEnd: number, up: boolean, i: number): string {
  const d = up ? 1 : -1; // direction away from the stem end, towards the head
  const y = yEnd + d * i * FLAG_GAP;
  return `M${x} ${y} c0.6 ${d * 4} 7 ${d * 6} 6.4 ${d * 12.5} c-0.4 ${d * -5} -3.5 ${d * -7} -6.4 ${d * -8.5} z`;
}

/**
 * One slur over a whole melisma run (bead tt-3k0; m3b-pazer-gen1_21.png: PAZER "ha-ro-me __ __ __ __ __" has five
 * extenders under ONE slur, where we used to draw an arc per pair of notes). `heads` are the run's heads in order
 * (first = the syllable's note, last = its last continuation). The slur bends away from the stems: under the run when
 * the first note's stem is up, over it when it is down (C5 "hi __" in Est 1:1 and B'reisheet's "Va-yar" are slurred
 * above, D4 "yah __" in Ps 150:1 below). It clears every head of the run.
 */
export function slurPath(heads: { cx: number; cy: number }[], above: boolean): string {
  const a = heads[0], b = heads[heads.length - 1];
  const s = above ? -1 : 1;
  const off = HEAD_RY + 2;
  const ya = a.cy + s * off, yb = b.cy + s * off;
  const depth = Math.min(12, 3 + (b.cx - a.cx) / 10);
  // the control point: past the furthest head of the run on the slur's side, plus the depth
  const edge = heads.reduce((m, h) => (above ? Math.min(m, h.cy - off) : Math.max(m, h.cy + off)), above ? Math.min(ya, yb) : Math.max(ya, yb));
  const yc = edge + s * depth;
  return `M${a.cx + 1} ${ya} Q${(a.cx + b.cx) / 2} ${yc} ${b.cx - 1} ${yb}`;
}

export type WordRef = { verse: number; word: number };
export type Head = { cx: number; cy: number; open: boolean; ev: number; /** PITCH="": an 'x' head */ unknown?: boolean };
export type Line = { x1: number; y1: number; x2: number; y2: number };
export type Text = { x: number; y: number; text: string; bold?: boolean; anchor?: 'start' | 'middle' | 'end';
  /** a lyric's (hyphen's, extender's) verse: the prayers colour a verse's lyrics (Staff altVerses) */ verse?: number };
/** A click target per item; [bx1, bx2] is the item's box extent (its head and its syllable, less the hyphen gap). */
export type Hit = WordRef & { x: number; width: number; ev: number; note: boolean; bx1: number; bx2: number;
  /** a syllable the read prefix lent the qere (StaffNote.lent) */ lent?: boolean };
export type Box = { x: number; y: number; w: number; h: number };
/** The static drawing of one system: it does not depend on what is selected or sung, so it is built once per
 *  layout. The highlight (gray box, the sung note drawn darker) is an overlay: `wordBox` / `itemBox` / `evShapes`. */
export type SystemDraw = {
  /** y of the top staff line inside the svg; everything else is already offset by it */ top: number;
  height: number; width: number; lyricY: number;
  staffLines: Line[]; clef: Text;
  heads: Head[]; stems: (Line & { ev: number })[]; flags: { d: string; ev: number }[];
  dots: { x: number; y: number; ev: number }[]; ledgers: Line[];
  accidentals: Text[]; quarterArrows: Text[]; rests: (Text & { ev: number })[]; slurs: string[];
  lyrics: Text[]; hyphens: Text[]; extenders: Text[]; labels: Text[];
  /** the syllables' trope marks (tt-jdj; only with "Show tropes on English transliteration") */ tropes: Text[];
  /** barline strokes, top to bottom staff line (a double bar is two; a `phrase` bar, the 2nd line to the 4th) */ barlines: Line[];
  /** labels over a bar, above the staff ("[Free]", b19 2) */ barLabels: Text[];
  /** a time signature's two numbers, the upper over the staff's top half, the lower over its bottom half (b14 2a) */
  timeSigs: Text[];
  /** the red section marker over the part's first verse label ("R1", "Sheini") */ markers: Text[];
  /** click targets: one per item, covering its slot from the top of the svg to the lyric line */ hits: Hit[];
  /** the first and last event index drawn in this system (-1, -1 when empty) */ evs: [number, number];
};

export type DrawOpts = {
  measure: Measure;
  /** draw the staff lines at least this wide (the pane's width) */ width?: number;
  /** the continuation mark under a melisma's later notes: "__" (default), "-->" under Hebrew lyrics (shots/6nr/7) */ extender?: string;
};

export const wordOf = (it: StaffItem): WordRef =>
  it.kind === 'note' ? { verse: it.verse, word: it.word } : { verse: it.verse, word: it.afterWord };
const same = (a: WordRef | null, b: WordRef) => !!a && a.verse === b.verse && a.word === b.word;

/** Room a slur takes past a head's half-height, on the slur's side. */
export const SLUR_ROOM = 14;

/** A melisma run drawn under one slur: items `from`..`to` (at least two notes), slurred above or below. */
export type SlurRun = { from: number; to: number; above: boolean };

/**
 * The slurred runs of a system. A run starts at a slurred note the previous item does not slur into (the syllable's
 * note, or a continuation at the start of the system) and ends at the first note that does not slur on (a rest ends it
 * too). Its side is set by its FIRST note's stem (slurPath): above when that stem is down. A slurred note with no note
 * after it draws no slur, and neither does a run cut by a system break (b8 8: no slur on either side, the next row
 * starts with the continuation under "__"; inside a row melismas stay slurred).
 */
export function slurRuns(items: readonly StaffItem[]): SlurRun[] {
  const out: SlurRun[] = [];
  items.forEach((it, i) => {
    const prev = items[i - 1];
    if (it.kind !== 'note' || !it.slurToNext || (prev?.kind === 'note' && prev.slurToNext)) return;
    let j = i;
    while (j + 1 < items.length) {
      const q = items[j + 1];
      if (q.kind !== 'note') break;
      j++;
      if (!q.slurToNext) break;
    }
    // cut by a system break (b8 8, Gen 1:5 "yom __", Gen 1:6 "y'-hi __"): the run began on the previous row (its first
    // note is a continuation) or goes on to the next (its last note still slurs on): no slur on either side
    const cut = it.extender || (items[j].kind === 'note' && (items[j] as StaffNote).slurToNext);
    if (j > i && !cut) out.push({ from: i, to: j, above: !stemUp(it.step) });
  });
  return out;
}

/** Vertical extent of a note's ink relative to the top staff line: [above, below]. `slur`: the side of the slur
 *  over the run this note belongs to (every note of the run, the last included), or null. */
function noteExtent(n: StaffNote, slur: 'above' | 'below' | null): [number, number] {
  const y = stepY(n.step);
  let lo = y - HEAD_RY, hi = y + HEAD_RY;
  if (hasStem(n.glyph)) {
    if (stemUp(n.step)) lo = Math.min(lo, y - stemLength(n.glyph));
    else hi = Math.max(hi, y + stemLength(n.glyph));
  }
  if (slur === 'below') hi = Math.max(hi, y + HEAD_RY + SLUR_ROOM);
  if (slur === 'above') lo = Math.min(lo, y - HEAD_RY - SLUR_ROOM);
  if (quarterArrow(n)) lo = Math.min(lo, y - 3 * SP);
  return [lo, hi];
}

export function drawSystem(sys: System, o: DrawOpts): SystemDraw {
  const staffH = 4 * SP;
  let lo = -2 * SP, hi = staffH + SP; // the clef reaches about this far
  const runs = slurRuns(sys.items.map((p) => p.item));
  const runAt = new Map(runs.map((r) => [r.from, r]));
  const side: ('above' | 'below' | undefined)[] = [];
  for (const r of runs) for (let k = r.from; k <= r.to; k++) side[k] = r.above ? 'above' : 'below';
  sys.items.forEach((p, i) => {
    if (p.item.kind !== 'note') return;
    const [a, b] = noteExtent(p.item, side[i] ?? null);
    lo = Math.min(lo, a); hi = Math.max(hi, b);
  });
  const top = Math.ceil(-lo) + 6;
  const marks = sys.items.map((p) => (p.item.kind === 'note' ? p.item.lyric?.marks : undefined));
  const above = marks.some((m) => m?.above), below = marks.some((m) => m?.below);
  const lyricY = top + hi + LYRIC_GAP + (above ? TROPE_ABOVE_ROOM : 0);
  const height = lyricY + 10 + (below ? TROPE_BELOW_ROOM : 0);
  const width = Math.max(sys.width, o.width ?? 0);
  const Y = (step: number) => top + stepY(step);

  const d: SystemDraw = {
    top, height, width, lyricY,
    staffLines: [0, 1, 2, 3, 4].map((i) => ({ x1: 0, x2: width, y1: top + i * SP, y2: top + i * SP })),
    clef: { x: 3, y: Y(4), text: CLEF },
    heads: [], stems: [], flags: [], dots: [], ledgers: [], accidentals: [], quarterArrows: [], rests: [], slurs: [],
    lyrics: [], hyphens: [], extenders: [], labels: [], tropes: [], barlines: [], barLabels: [], timeSigs: [], markers: [], hits: [],
    evs: sys.items.length ? [sys.items[0].item.ev, sys.items[sys.items.length - 1].item.ev] : [-1, -1],
  };

  sys.items.forEach((p, i) => {
    const it = p.item;
    const cx = headX(p);
    const w = wordOf(it);
    const ev = it.ev;
    d.hits.push({ ...w, x: p.x, width: p.width, ev, note: it.kind === 'note', ...(it.kind === 'note' && it.lent ? { lent: true } : {}), bx1: p.x - 2, bx2: p.x + p.width - p.trail + 2 });
    if (it.kind === 'rest') {
      d.rests.push({ x: cx, y: Y(6), text: REST[it.glyph.base], anchor: 'middle', ev });
      if (it.glyph.dots) d.dots.push({ x: cx + 7, y: Y(7), ev });
      return;
    }
    const cy = Y(it.step);
    // a silent syllable (StaffNote.silent, reference b33 4): its lyric and hyphen only
    if (!it.silent) {
      d.heads.push({ cx, cy, open: isOpen(it.glyph), ev, ...(it.unknown ? { unknown: true } : {}) });
      for (const s of ledgerSteps(it.step)) d.ledgers.push({ x1: cx - HEAD_RX - 3, x2: cx + HEAD_RX + 3, y1: Y(s), y2: Y(s) });
      if (hasStem(it.glyph)) {
        const up = stemUp(it.step), len = stemLength(it.glyph);
        const sx = up ? cx + HEAD_RX - 0.6 : cx - HEAD_RX + 0.6;
        const yEnd = up ? cy - len : cy + len;
        d.stems.push({ x1: sx, x2: sx, y1: cy, y2: yEnd, ev });
        for (let k = 0; k < flagCount(it.glyph); k++) d.flags.push({ d: flagPath(sx, yEnd, up, k), ev });
      }
      if (it.glyph.dots) { const dp = dotPos(cx, it.step); d.dots.push({ x: dp.x, y: top + dp.y, ev }); }
      const acc = accidentalText(it);
      if (acc) d.accidentals.push({ x: cx - HEAD_RX - 3, y: cy, text: acc, anchor: 'end' });
      if (quarterArrow(it)) d.quarterArrows.push({ x: cx - HEAD_RX - 6, y: cy - 2.2 * SP, text: it.quarter > 0 ? '↑' : '↓', anchor: 'middle' });
      const run = runAt.get(i);
      if (run) {
        const heads = sys.items.slice(run.from, run.to + 1).map((q) => ({ cx: headX(q), cy: Y((q.item as StaffNote).step) }));
        d.slurs.push(slurPath(heads, run.above));
      }
    }
    if (it.lyric) {
      d.lyrics.push({ x: cx, y: lyricY, text: it.lyric.text, bold: it.lyric.bold, anchor: 'middle', verse: it.verse });
      const m = it.lyric.marks;
      // a verse-end colon (translitTropes.ts withVerseColon) is not part of the syllable: centre the marks on the rest
      const mx = it.lyric.text.endsWith(':') ? cx - o.measure(':', it.lyric.bold) / 2 : cx;
      if (m?.above) d.tropes.push({ x: mx, y: lyricY + TROPE_ABOVE_DY, text: TROPE_BASE + m.above, anchor: 'middle' });
      if (m?.below) d.tropes.push({ x: mx, y: lyricY + TROPE_BELOW_DY, text: TROPE_BASE + m.below, anchor: 'middle' });
      if (it.lyric.hyphenAfter) {
        const a = cx + o.measure(it.lyric.text, it.lyric.bold) / 2;
        // the word's next syllable, if it is on this system
        const k = sys.items.findIndex((q, j) => j > i && q.item.kind === 'note' && !!q.item.lyric);
        const nx = k >= 0 && same(w, wordOf(sys.items[k].item)) ? sys.items[k] : undefined;
        const melisma = sys.items.slice(i + 1, k < 0 ? undefined : k).some((q) => q.item.kind === 'note' && q.item.extender);
        // Midway between the two syllables; right after the syllable when a melisma's extenders follow it ("ru - __ __
        // ach", as the original prints it) or the word runs on to the next system (m3a: "to -" ends a system and "hu"
        // starts the next).
        const x = nx && nx.item.kind === 'note' && nx.item.lyric && !melisma
          ? (a + headX(nx) - o.measure(nx.item.lyric.text, nx.item.lyric.bold) / 2) / 2
          : a + o.measure(HYPHEN, false) / 2;
        d.hyphens.push({ x, y: lyricY, text: '-', anchor: 'middle', verse: it.verse });
      }
    }
    if (it.extender) d.extenders.push({ x: cx, y: lyricY, text: o.extender ?? '__', anchor: 'middle', verse: it.verse });
  });
  for (const l of sys.verseLabels) {
    d.labels.push({ x: l.x, y: lyricY, text: l.label, anchor: 'start' });
    // m3c/m3d/m3e: "R1" sits one lyric line above "150:1" / "1:1" / "54:1", left-aligned with it
    if (l.marker) d.markers.push({ x: l.x, y: lyricY - MARKER_RISE, text: l.marker, anchor: 'start' });
  }
  for (const t of sys.timeSigs ?? []) {
    const cx = t.x + TIME_SIG_SPACE / 2;
    d.timeSigs.push({ x: cx, y: top + 2 * SP - 0.5, text: String(t.num), bold: true, anchor: 'middle' });
    d.timeSigs.push({ x: cx, y: top + 4 * SP - 0.5, text: String(t.den), bold: true, anchor: 'middle' });
  }
  for (const b of sys.bars ?? []) {
    if (b.kind === 'phrase' || b.kind === 'phrase-double') d.barlines.push({ x1: b.x, x2: b.x, y1: top + SP, y2: top + 3 * SP });
    const dx = doubleX(b);
    const xs = b.kind === 'double' || b.kind === 'phrase-double' ? [dx, dx + DOUBLE_GAP] : b.kind === 'single' ? [b.x] : [];
    for (const x of xs) d.barlines.push({ x1: x, x2: x, y1: top, y2: top + staffH });
  }
  // b19 2-free-label-zoom.png: "[Free]" small, its left a little before the double bar, its foot just over the top line
  for (const l of sys.barLabels ?? []) d.barLabels.push({ x: l.x - BAR_LABEL_LEFT, y: top - BAR_LABEL_RISE, text: l.text, anchor: 'start' });
  return d;
}

const boxOf = (d: SystemDraw, x1: number, x2: number): Box | null =>
  x1 < x2 ? { x: x1, y: 2, w: x2 - x1, h: d.lyricY + 5 - 2 } : null;

/** The gray box around a word's notes and lyrics (not the rest after it), or null when the word is not here. A qere's
 *  box leaves out the syllables its read prefix lent it (shots/b2/2-qere-selected.png, Gen 33:4: "al - tza - va - rav",
 *  the box from "tza"; tt-1vl). The prefix's own stop has no notes, so no box. */
export function wordBox(d: SystemDraw, ref: WordRef | null): Box | null {
  if (!ref) return null;
  let x1 = Infinity, x2 = -Infinity;
  for (const h of d.hits) if (h.note && !h.lent && same(ref, h)) { x1 = Math.min(x1, h.bx1); x2 = Math.max(x2, h.bx2); }
  return boxOf(d, x1, x2);
}

/** The gray box around one syllable of a word (the prayers' staff: demo-shabbat-avot.png boxes the selected syllable,
 *  "A" of "A-do-nai", not the whole word): its notes, as `isSyl(ev)` picks them. Null when none is here. */
export function sylBox(d: SystemDraw, ref: WordRef | null, isSyl: (ev: number) => boolean): Box | null {
  if (!ref) return null;
  let x1 = Infinity, x2 = -Infinity;
  for (const h of d.hits) if (h.note && !h.lent && same(ref, h) && isSyl(h.ev)) { x1 = Math.min(x1, h.bx1); x2 = Math.max(x2, h.bx2); }
  return boxOf(d, x1, x2);
}

/** The gray box around a range of words (tt-1j8; m553-range-sel.png: one box over the span in each system it reaches,
 *  the rests between its words included), or null when none of them is here. */
export function wordsBox(d: SystemDraw, refs: readonly WordRef[]): Box | null {
  const keys = new Set(refs.map((r) => `${r.verse}.${r.word}`));
  let x1 = Infinity, x2 = -Infinity;
  for (const h of d.hits) if (h.note && keys.has(`${h.verse}.${h.word}`)) { x1 = Math.min(x1, h.bx1); x2 = Math.max(x2, h.bx2); }
  return boxOf(d, x1, x2);
}

/** The gray box around one item (a note's head and its syllable, or a rest), or null when it is not here. */
export function itemBox(d: SystemDraw, ev: number | null): Box | null {
  if (ev === null || ev < d.evs[0] || ev > d.evs[1]) return null;
  const h = d.hits.find((x) => x.ev === ev);
  return h ? boxOf(d, h.bx1, h.bx2) : null;
}

/** The shapes of one event (head, stem, flags, dot, rest), redrawn darker on top while it is sung. */
export function evShapes(d: SystemDraw, ev: number | null) {
  const none = ev === null || ev < d.evs[0] || ev > d.evs[1];
  const pick = <T extends { ev: number }>(xs: T[]) => (none ? [] : xs.filter((x) => x.ev === ev));
  return { heads: pick(d.heads), stems: pick(d.stems), flags: pick(d.flags), dots: pick(d.dots), rests: pick(d.rests) };
}

/** Which system holds event `ev` (binary search on the systems' event spans), or -1. */
export function systemOfEv(draws: readonly SystemDraw[], ev: number | null): number {
  if (ev === null) return -1;
  let lo = 0, hi = draws.length - 1;
  while (lo <= hi) {
    const m = (lo + hi) >> 1, [a, b] = draws[m].evs;
    if (ev < a) hi = m - 1; else if (ev > b) lo = m + 1; else return m;
  }
  return -1;
}

/** What to highlight, per system index: `boxes[i]` / `evs[i]` are set only for the system(s) concerned (the rest
 *  stay undefined, so their memoised SVG is untouched), `focus` = the system to keep in view, or -1. */
export type Highlights = { boxes: (Box | undefined)[]; evs: (number | undefined)[]; focus: number };

/**
 * During playback (`sungEv` not null) the box sits on the sung NOTE (its head and syllable; a rest's slot during a
 * rest) and that note is drawn darker: observed in the original, docs/OBSERVED.md batch 1. Otherwise the selected
 * word (`word`) is boxed.
 */
export function staffHighlights(draws: readonly SystemDraw[], sungEv: number | null, word: WordRef | null,
  range: readonly WordRef[] | null = null): Highlights {
  const out: Highlights = { boxes: [], evs: [], focus: -1 };
  if (sungEv !== null) {
    const s = systemOfEv(draws, sungEv);
    if (s >= 0) { out.boxes[s] = itemBox(draws[s], sungEv) ?? undefined; out.evs[s] = sungEv; out.focus = s; }
    return out;
  }
  for (let s = 0; s < draws.length; s++) {
    const b = range && range.length > 1 ? wordsBox(draws[s], range) : wordBox(draws[s], word);
    if (b) { out.boxes[s] = b; if (out.focus < 0) out.focus = s; }
  }
  return out;
}
