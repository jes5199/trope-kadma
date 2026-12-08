// M10 Print (tt-10f): the "Print options" dialog's settings and what they do to the printout. Pure.
// Evidence: reference msg 50706 item 4, shots/m704/m704-4-print-dialog.png; the user's guide "Print texts or music"
// (help/Printing-TT6.html). Observed defaults: margins 0.5 in, Portrait, saturation thumb mid-scale, font size 1.0x,
// Copies 1, Print all, "All selected pages", extra blank page off. The printer settings are captioned "(Affects Hebrew
// and translation printing only)", so Print Music ignores them (MUSIC_PAGE below).
// OUR CHOICES (docs/OBSERVED.md, Print): the paper is US Letter; copies and the page range are hints only (the
// browser's print dialog sets them; window.print() takes no arguments); the extra blank page is added from the page count
// of the laid-out printout, paginated with its kept-whole blocks measured (paginate; tt-6cy).
import { tabParts, type Part, type SedrotOption } from '../core/catalog/sedrot';
import type { Ticks } from './sections';
import type { SeePrefs } from './see';

export type PrintPrefs = {
  /** "Left and right margins", inches */ lrMargin: number;
  /** "Top and bottom margins", inches */ tbMargin: number;
  /** "Page alignment": Landscape (else Portrait) */ landscape: boolean;
  /** "Trope group background color saturation", 0 (Pale) .. SAT_STEPS (Dark); SAT_MID leaves the colours as shown */
  saturation: number;
  /** "Print font size", FONT_MIN .. FONT_MAX (x) */ fontScale: number;
  copies: number;
  /** "Print all" (else "Print from … through …") */ allPages: boolean;
  fromPage: number | null;
  throughPage: number | null;
  /** "Emit extra blank page (for multi-copy 2-sided printing of printouts with odd number of pages)" */ extraBlank: boolean;
};

export const SAT_STEPS = 10;
export const SAT_MID = 5;
export const FONT_MIN = 0.5;
export const FONT_MAX = 2;
export const FONT_STEP = 0.1;
export const MARGIN_MAX = 3;

export const DEFAULT_PRINT: PrintPrefs = {
  lrMargin: 0.5, tbMargin: 0.5, landscape: false, saturation: SAT_MID, fontScale: 1, copies: 1,
  allPages: true, fromPage: null, throughPage: null, extraBlank: false,
};

const num = (v: unknown, lo: number, hi: number, d: number) =>
  (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);
const page = (v: unknown) => (typeof v === 'number' && Number.isInteger(v) && v >= 1 ? v : null);

/** Stored print settings over the defaults; anything missing, mistyped or out of range falls back or is clamped. */
export function cleanPrint(raw: unknown): PrintPrefs {
  const o = (raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}) as Record<string, unknown>;
  const d = DEFAULT_PRINT;
  return {
    lrMargin: num(o.lrMargin, 0, MARGIN_MAX, d.lrMargin),
    tbMargin: num(o.tbMargin, 0, MARGIN_MAX, d.tbMargin),
    landscape: typeof o.landscape === 'boolean' ? o.landscape : d.landscape,
    saturation: Math.round(num(o.saturation, 0, SAT_STEPS, d.saturation)),
    fontScale: Math.round(num(o.fontScale, FONT_MIN, FONT_MAX, d.fontScale) * 10) / 10,
    copies: Math.round(num(o.copies, 1, 999, d.copies)),
    allPages: typeof o.allPages === 'boolean' ? o.allPages : d.allPages,
    fromPage: page(o.fromPage),
    throughPage: page(o.throughPage),
    extraBlank: typeof o.extraBlank === 'boolean' ? o.extraBlank : d.extraBlank,
  };
}

/** A typed margin in inches, or null (the field keeps the text; nothing changes). */
export function parseMargin(text: string): number | null {
  const t = text.trim();
  const n = Number(t);
  return t !== '' && Number.isFinite(n) && n >= 0 && n <= MARGIN_MAX ? n : null;
}

/** US Letter, inches. */
export const PAPER = { w: 8.5, h: 11 } as const;
const CSS_PX_PER_IN = 96;

/** The page rule for the Hebrew printout: size and orientation, margins (top/bottom, then left/right). */
export function pageCss(p: PrintPrefs): string {
  return `@page { size: letter ${p.landscape ? 'landscape' : 'portrait'}; margin: ${p.tbMargin}in ${p.lrMargin}in; }`;
}
/** Print Music: the printer settings do not apply (observed caption); the defaults' page. */
export const MUSIC_PAGE = pageCss(DEFAULT_PRINT);

/** The printable area in CSS px (the print layout is laid out at this width so the column fit matches the page). */
export function printArea(p: PrintPrefs): { w: number; h: number } {
  const [w, h] = p.landscape ? [PAPER.h, PAPER.w] : [PAPER.w, PAPER.h];
  return { w: Math.round((w - 2 * p.lrMargin) * CSS_PX_PER_IN), h: Math.round((h - 2 * p.tbMargin) * CSS_PX_PER_IN) };
}

/** The sections that print: the option's tabs ticked in Manage sections (absent = ticked), in tab order. */
export function printedParts(option: SedrotOption, ticks: Ticks): Part[] {
  return tabParts(option).filter((p) => ticks[p.key] ?? true);
}

/**
 * The See prefs the Hebrew printout is drawn with. The font scale multiplies both text sizes; above 1x the Torah line
 * formatting is overridden (the dialog's note), so the text flows at the scaled size. At 1x or below the lined layout
 * keeps its fit to the column, scaled by the size (ui/fitWidth.ts scaled).
 */
export function printSee<T extends SeePrefs>(prefs: T, scale: number): T {
  if (scale === 1) return prefs;
  return { ...prefs, hebrewSize: Math.round(prefs.hebrewSize * scale), xlatSize: Math.round(prefs.xlatSize * scale),
    lineBreaks: scale > 1 ? false : prefs.lineBreaks };
}

/**
 * A word box's background at a saturation: SAT_MID leaves it; toward Pale each channel moves toward white (to 15% of
 * its distance at 0), toward Dark away from it (twice the distance at SAT_STEPS, clamped). null stays null.
 */
export function tintBg(css: string | null, level: number): string | null {
  if (css === null || level === SAT_MID) return css;
  const m = /^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/.exec(css);
  if (!m) return css;
  const k = level < SAT_MID ? 0.15 + (0.85 * level) / SAT_MID : 1 + (level - SAT_MID) / (SAT_STEPS - SAT_MID);
  const ch = (c: number) => Math.max(0, Math.min(255, Math.round(255 - (255 - c) * k)));
  return `rgb(${ch(+m[1])}, ${ch(+m[2])}, ${ch(+m[3])})`;
}

/** The estimated page count of a printout `heightPx` tall (CSS px) in a printable area `pageH` tall. */
export const estimatePages = (heightPx: number, pageH: number): number => Math.max(1, Math.ceil(heightPx / pageH - 0.01));

/** A block the browser keeps whole across pages (`break-inside: avoid`), measured in the laid-out printout: its top
 * from the printout's top and its height, CSS px. */
export type Keep = { top: number; h: number };
const EPS = 1; // px: scrollHeight is rounded

/**
 * The page count of a printout `heightPx` tall whose `keeps` are kept whole (tt-6cy): pages of `pageH` are filled in
 * order; a kept block that would cross a page's end (and fits on a page) moves to the next page's top, pushing all that
 * follows down by the space it leaves. A block taller than a page is split like any other content. With no keeps this
 * is estimatePages. The staff systems are such blocks, which is why the plain estimate came up short (11 vs 13).
 */
export function paginate(heightPx: number, pageH: number, keeps: readonly Keep[]): number {
  let start = 0, shift = 0, pages = 1;
  const next = () => { start += pageH; pages++; };
  for (const k of [...keeps].sort((a, b) => a.top - b.top)) {
    const top = k.top + shift;
    while (top >= start + pageH - EPS) next();
    if (k.h <= pageH && top + k.h > start + pageH + EPS && top > start + EPS) {
      shift += start + pageH - top;
      next();
    }
  }
  while (heightPx + shift > start + pageH + EPS) next();
  return pages;
}

/** The keeps of a laid-out printout: the elements matching `selector`, measured against `root`. */
export function measureKeeps(root: Element, selector: string): Keep[] {
  const r0 = root.getBoundingClientRect().top;
  return [...root.querySelectorAll(selector)].map((e) => {
    const r = e.getBoundingClientRect();
    return { top: r.top - r0, h: r.height };
  });
}

/** "Emit extra blank page": one blank page when the printout's page count is odd. */
export const wantsBlank = (p: PrintPrefs, pages: number): boolean => p.extraBlank && pages % 2 === 1;

/** What the browser's print dialog must be told (copies and the page range are its job), or null. */
export function browserHints(p: PrintPrefs): string | null {
  const parts: string[] = [];
  if (p.copies > 1) parts.push(`Copies: ${p.copies}`);
  if (!p.allPages && (p.fromPage || p.throughPage)) parts.push(`Pages: ${p.fromPage ?? 1}–${p.throughPage ?? ''}`.replace(/–$/, '–end'));
  return parts.length ? `Set these in the browser's print dialog: ${parts.join('; ')}.` : null;
}
