// M6 "What you see": how one word is painted: its box colour (trope groups, selection, phrase) and its marks split
// into layers by colour. Pure; ReadingView draws it. Evidence: docs/OBSERVED.md batch 13.
import type { Segment } from '../core/notation/render';
import type { WordTrope } from '../core/tropes/dispatch';
import {
  MARK_RGB, PHRASE_GREY, SEL_GREY, darker, groupColor, markColor, paseqColor, rgb, type GroupColors, type MarkColor,
} from '../core/tropes/colors';

const WHITE = [255, 255, 255] as const;

/**
 * The word box's background (null: none).
 * - Colours off: the selected word 200,200,200; the rest of its phrase 229,229,229, only with English shown (every
 *   m6 shot with English off boxes the word alone).
 * - Colours on: the group colour; the selected word that colour × 3/4; a White word of the selected phrase 229 (with
 *   English shown), other words of the phrase keep their colour.
 */
export function wordBackground(o: { colorsOn: boolean; group: string | null; colors: GroupColors; selected: boolean; inPhrase: boolean;
  english: boolean }): string | null {
  if (o.colorsOn && o.group) {
    const c = groupColor(o.group, o.colors);
    if (o.selected) return rgb(darker(c));
    const white = c.every((x, i) => x === WHITE[i]);
    if (white && o.inPhrase && o.english) return rgb(PHRASE_GREY);
    return rgb(c);
  }
  if (o.selected) return rgb(SEL_GREY);
  if (o.inPhrase && o.english) return rgb(PHRASE_GREY);
  return null;
}

export type MarkWord = { segments: readonly Segment[]; accents: readonly string[]; trope: WordTrope | null; last: boolean };
/** A colour per accent run (by segment index, run index), and the colours used. The silluq is the last 75 of the
 *  verse's last word; every other 75 is a meteg. */
export function markColors(w: MarkWord, opts: { tehillim: boolean; pausal: boolean; doubledOnce?: boolean }):
  { of: (si: number, ri: number) => MarkColor | null; used: MarkColor[]; seg: (si: number) => MarkColor | null } {
  const map = new Map<string, MarkColor>();
  let lastSilluq = -1;
  if (w.last) w.segments.forEach((s, si) => s.runs?.forEach((r, ri) => { if (r.acc === '75') lastSilluq = si * 1000 + ri; }));
  const base = { codes: w.accents, trope: w.trope, tehillim: opts.tehillim, pausal: opts.pausal, doubledOnce: !!opts.doubledOnce };
  const used = new Set<MarkColor>();
  w.segments.forEach((s, si) => s.runs?.forEach((r, ri) => {
    if (!r.acc) return;
    const c = markColor(r.acc, { ...base, silluq: si * 1000 + ri === lastSilluq });
    if (c) { map.set(`${si}.${ri}`, c); used.add(c); }
  }));
  const segColor = (si: number): MarkColor | null => {
    const s = w.segments[si];
    if (s.t === 'sofPasuq') return opts.pausal ? 'red' : null;
    if (s.t === 'paseq') return paseqColor(base);
    return null;
  };
  return { of: (si, ri) => map.get(`${si}.${ri}`) ?? null, used: [...used], seg: segColor };
}

export const markRgb = (c: MarkColor): string => rgb(MARK_RGB[c]);

/** One drawn segment of an ink layer: its text and its colour ('transparent': not drawn; null: the text's own colour). */
export type InkSeg = { text: string; color: string | null };
/** The kind names the ink font the layer is set in (styles.css `.ink-*`; scripts/build-ink-fonts.py). */
export type Ink = { kind: 'letters' | 'marks' | 'meteg'; segs: InkSeg[] };
const METEG = 'ֽ';
/**
 * The ink of a word whose marks are coloured (null: none is; draw the word plainly). The selectable, readable copy of
 * the word is the caller's top layer: the COMPLETE word, unchanged, drawn transparent. All ink is in aria-hidden layers
 * in the same box, and EVERY layer is the complete word, set in a font that is Ezra SIL with some glyph outlines left
 * out (public/fonts/TTInk*.ttf, whose shaping tables are Ezra's byte for byte). So each layer shapes, spaces and places
 * every glyph exactly where the top layer has it, at any size; only which glyphs leave ink differs. Stacked, later on top:
 * - 'letters' (TT Ink Letters: all but the accents and meteg): every cluster in the text colour; a sof pasuq or paseq
 *   in its own colour;
 * - 'marks' (TT Ink Marks: the accents and meteg only): each cluster (letter + its marks; one segment) in the colour of
 *   its accent, or of its meteg when that is its only accent (a silluq); else the text colour;
 * - 'meteg' (TT Ink Meteg: meteg only), only when a cluster's meteg is coloured apart from its other accent (131 of the
 *   Torah's, Esther's and Psalms' 92,337 coloured clusters, pausal colours on): those clusters in the meteg's colour.
 * A colour per CLUSTER, never per mark: a span around one mark is drawn in its base letter's colour by Chromium and
 * moved by WebKit (docs/UNICODE-DISPLAY.md G2). The fonts split the accents from the rest; the spans colour clusters.
 * (Until tt-1wg a 'letters' layer was the word with its coloured marks left out; Ezra SIL sets a vowel and an accent
 * below side by side, and spaces a letter for some marks, so that layer's vowels and clusters sat up to 0.24em off.)
 */
export function inkLayers(w: MarkWord, opts: { tehillim: boolean; pausal: boolean; doubledOnce?: boolean }): Ink[] | null {
  const mc = markColors(w, opts);
  if (!mc.used.length) return null;
  const rgbOf = (c: MarkColor | null) => (c ? markRgb(c) : null);
  let metegLayer = false;
  const cl = w.segments.map((s, si) => {
    const runs = (s.runs ?? []).flatMap((r, ri) => (r.acc ? [{ meteg: r.text.includes(METEG), c: mc.of(si, ri) }] : []));
    const acc = runs.filter((r) => !r.meteg), met = runs.filter((r) => r.meteg);
    const first = (rs: typeof runs) => rs.find((r) => r.c)?.c ?? null;
    const marks = acc.length ? first(acc) : first(met);
    const meteg = met.length ? first(met) : marks;
    if (meteg !== marks) metegLayer = true;
    return { marks: rgbOf(marks), meteg: meteg !== marks ? rgbOf(meteg) : 'transparent' };
  });
  const layer = (kind: Ink['kind'], color: (si: number) => string | null): Ink => ({ kind, segs: w.segments.map((s, si) => ({ text: s.text, color: color(si) })) });
  return [
    layer('letters', (si) => rgbOf(mc.seg(si))),
    layer('marks', (si) => cl[si].marks),
    ...(metegLayer ? [layer('meteg', (si) => cl[si].meteg)] : []),
  ];
}
