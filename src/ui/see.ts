// The "What you see" panel's choices (docs/OBSERVED.md batch 13; shots/m6/m6-whatyousee-panel.png, m6-customize-colors.png).
// Pure: labels, defaults, and the cleaning of stored values. What each one does: SeePanel.tsx and ReadingView.tsx.
import { COLOR_NAMES, COLOR_TABLE, DEFAULT_GROUP_COLORS, type GroupColors } from '../core/tropes/colors';

export type HebrewFont = 'tropes' | 'stam-left' | 'stam';
export type SeePrefs = {
  /** "Hebrew font:" radio: pointed text, STaM beside it (Tikkun), or STaM alone (ui/stam.ts) */ hebrewFont: HebrewFont;
  showEnglish: boolean;
  /** "Show Hebrew on left, English on right": swaps the two columns */ hebrewLeft: boolean;
  /** "Stack major trope groups onto separate lines": one phrase per line (ui/layout.ts stackLines) */ stackGroups: boolean;
  showMusic: boolean;
  /** "Highlight trope groups colors on Trope text" (the existing pref key) */ tropeColors: boolean;
  /** "… on STaM text": the group colours on the STaM words */ stamColors: boolean;
  pausalColors: boolean;
  underlineMelodies: boolean;
  /** "Put vowels under stems of Dalet and Resh" (tt-0id: unticked, the Tikkun's pointed column is centred: ReadingView dr-centred) */ vowelsUnderStems: boolean;
  /** "Preserve Torah text line formatting": the data's line breaks (the existing pref key) */ lineBreaks: boolean;
  /** "Show doubled accents once" (OURS, tt-woc, owner request): segol and telisha drawn once, as WLC; off (default): both
   *  copies, the positional one grey, as the original */ doubledOnce: boolean;
  hebrewSize: number;
  xlatSize: number;
  /** "Number of spaces to add between words in music": the staff's word gap (core/staff/layout.ts wordGap) */ musicSpaces: number;
  /** "Use Hebrew under music instead of English transliteration" (core/staff/hebrewLyrics.ts) */ hebrewUnderMusic: boolean;
  /** "Show tropes on English transliteration" (core/staff/translitTropes.ts; tt-jdj) */ tropesOnTranslit: boolean;
  /** "Don't auto-popup this or audio windows": the two panels open on a click only (dropPanel.ts) */ noAutoPopup: boolean;
  groupColors: GroupColors;
};

export const DEFAULT_SEE: SeePrefs = {
  hebrewFont: 'tropes', showEnglish: false, hebrewLeft: false, stackGroups: false, showMusic: true, tropeColors: false,
  stamColors: false, pausalColors: false, underlineMelodies: true, vowelsUnderStems: false, lineBreaks: true, doubledOnce: false,
  hebrewSize: 30, xlatSize: 15, musicSpaces: 1, hebrewUnderMusic: false, tropesOnTranslit: false, noAutoPopup: false,
  groupColors: { ...DEFAULT_GROUP_COLORS },
};

export const HEBREW_FONTS: { value: HebrewFont; label: string }[] = [
  { value: 'tropes', label: 'Vowels and Tropes' },
  { value: 'stam-left', label: 'STaM:Left<|>Tropes:Right' },
  { value: 'stam', label: 'Torah (STaM -- no vowels)' },
];
export const STACK_TIP = 'Click to set and reset "stacking" of text like poetry; line breaks are inserted after major trope pauses.';
export const PRESERVE_NOTE = 'Override Torah line breaks. Font size is then determined by the setting on this page, not by the width of the column. Affects both display and printing.';
export const HEBREW_SIZE_LABEL = 'Display Hebrew font size (Use for Haftarah texts. To enlarge Torah or Megillah texts, uncheck "Preserve Torah text line formatting") [Default size: 30] (Click Redraw screen to see change)';
export const XLAT_SIZE_LABEL = 'Display translation font size (set to < 1/2 Hebrew font size) [Default size: 15]';
export const SPACES_LABEL = 'Number of spaces to add between words in music';
export const DETAILS_TIP = 'Click to show or hide the section below where you can adjust the trope group highlight colors.';
export const NOT_YET = '(not yet)';
/** The option's tooltip, as the original's (reference batch 16, shots/b16/3-tooltip-full.png). */
export const VOWELS_UNDER_STEMS_TIP = 'When checked, vowels under Dalet and Resh are moved to the right, under the stem. '
  + 'When unchecked, the vowels are centered under the letter. Some find the unchecked option easier to read.';
export const NOT_YET_NOTE = 'Stored; not drawn yet.';

/**
 * The Hebrew text size in px for the user's "Display Hebrew font size" (default 30). Our px are the user's number
 * scaled by the layout's own base, so the user's size stays relative to ours: 30 gives 30px in the flow and stacked
 * layouts and the paragraph layout's 28px (tt-9rc: the original's paragraph text is a fixed size, not fitted to
 * the column: the same 62px line pitch and 13.5px letter body at a 1560px column (b4/3, b4/1b) and a 1010px one beside
 * the English (5ny/b1); 0.48 of Esther's fitted size at full width, which is 28px in our calibration), and it follows
 * the setting linearly (b7 3-9rc-*: line pitch 42 / 62 / 83 px at 20 / 30 / 40, Eichah and a haftarah alike; the title
 * does not change): size x 28/30 px, unrounded (37.33px at 40: pitch 82.1). The original's number is a point size in its own (Windows GDI) units; ours is
 * CSS px. In the line layout with "Preserve Torah text line formatting" on, the original ignores the setting (the
 * panel's note: the size comes from the width of the column); ReadingView fits the size to the column and, our
 * deliberate difference, scales the fit by the setting / 30 (ui/fitWidth.ts scaled, bead tt-bt1); 'lined' here is the
 * 30px it starts from before the column is measured.
 */
export function hebrewPx(size: number, layout: 'lined' | 'para' | 'free'): number {
  if (layout === 'lined') return 30;
  return layout === 'para' ? Math.round((size * 2800) / 30) / 100 : size;
}
/** "Number of spaces to add between words in music": a whole number 0–9, or null (empty or anything else is ignored). */
export function parseSpaces(text: string): number | null {
  const t = text.trim();
  return /^\d$/.test(t) ? Number(t) : null;
}
/** A typed size, or null when it is not a whole number in range (the field keeps the text; nothing changes). */
export function parseSize(text: string, lo: number, hi: number): number | null {
  const n = Number(text.trim());
  return text.trim() !== '' && Number.isFinite(n) && n >= lo && n <= hi ? Math.round(n) : null;
}

const clampInt = (n: number, lo: number, hi: number, d: number) => (Number.isFinite(n) ? Math.min(hi, Math.max(lo, Math.round(n))) : d);
/** The stored See prefs with anything out of range reset (font sizes 8–96 and 6–48, spaces 0–9; colours by name). */
export function cleanSee<T extends SeePrefs>(p: T): T {
  const colors = { ...DEFAULT_GROUP_COLORS };
  const raw = p.groupColors as unknown;
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    for (const e of COLOR_TABLE) {
      const v = (raw as Record<string, unknown>)[e.key];
      if (typeof v === 'string' && COLOR_NAMES[v]) colors[e.key] = v;
    }
  }
  return {
    ...p,
    hebrewFont: HEBREW_FONTS.some((f) => f.value === p.hebrewFont) ? p.hebrewFont : 'tropes',
    hebrewSize: clampInt(p.hebrewSize, 8, 96, 30),
    xlatSize: clampInt(p.xlatSize, 6, 48, 15),
    musicSpaces: clampInt(p.musicSpaces, 0, 9, 1),
    groupColors: colors,
  };
}
