// Which melody style a reading is chanted with. Pure.
//
// A sedrot.xml reading option has a TYPE (Torah, Maftir, Haftarah, HiHoliday, Esther, Eichah,
// Ruth-Koheles-ShirHashirim, Tehillim); a tropedef style has a TYPE too. The styles live in three files:
//   tropedef.xml           Torah, Haftarah, HiHoliday, TorahBlessing, HaftarahBlessing
//   tropedef megillot.xml  Esther, Eichah, Ruth-Koheles-ShirHashirim
//   tropedef Tehillim.xml  Tehillim (one style, "Sephardic - Syrian")
// An option's style TYPE is its own TYPE, except Maftir, which is chanted with the Torah styles.
import type { Style } from './tropedef';
import type { MelodyOpts } from './events';

export const TROPEDEF_FILES = ['tropedef.xml', 'tropedef megillot.xml', 'tropedef Tehillim.xml'] as const;

/** The tropedef TYPE an option of sedrot TYPE `optionType` is chanted with. */
export function styleType(optionType: string): string {
  return optionType === 'Maftir' ? 'Torah' : optionType;
}

/**
 * Observed defaults (docs/OBSERVED.md batch 3: the first-open notice names them). Esther's name carries a
 * trailing space in the notice, and in `tropedef megillot.xml` too, so the exact match holds.
 */
export const OBSERVED_DEFAULTS: Readonly<Record<string, string>> = {
  Torah: 'Ashkenazic - Common Melody',
  Haftarah: 'Ashkenazic - Common Melody',
  Tehillim: 'Sephardic - Syrian',
  Esther: 'Ashkenazic - Binder: No detours ',
  // reference batch 17 (shots/b17/3-notice-eichah.png, 3-notice-ruth.png): Kohelet and Shir HaShirim share Ruth's TYPE
  Eichah: 'Ashkenazic - Spiro',
  'Ruth-Koheles-ShirHashirim': 'Ashkenazic - Spiro',
  // reference msg 50602, blessing-melody-dialog.png: the first blessing lesson opened
  TorahBlessing: 'Ashkenazic - Binder',
  // b5 hy8-1 (reference msg 50921): "You have not yet set a melody style for HaftarahBlessing. The "Ashkenazic - Schleifer"
  // style has been set for you." (also the file's first)
  HaftarahBlessing: 'Ashkenazic - Schleifer',
};

/** The styles of one TYPE, in file order (tropedef.xml, megillot, Tehillim; document order within each). */
export function stylesOfType(all: readonly Style[], type: string): Style[] {
  return all.filter((s) => s.type === type);
}

export type DefaultStyle = {
  style: Style;
  /** observed: the default named by the original's notice. unverified: the first style of the TYPE (R-DEFSTYLE). */
  basis: 'observed' | 'unverified';
  /** the observed name matched only after trimming whitespace (never so in the current data) */
  trimmed: boolean;
};

/**
 * The default style of a TYPE: the observed one, matched by exact name (then by trimmed name, recorded); for the
 * other TYPE (HiHoliday) the TYPE's first style.
 * UNVERIFIED (R-DEFSTYLE): the original's default for HiHoliday (bead tt-gey; demo mode has no holiday readings, b17).
 * Null when the TYPE has no style at all.
 */
export function defaultStyle(all: readonly Style[], type: string): DefaultStyle | null {
  const of = stylesOfType(all, type);
  const want = OBSERVED_DEFAULTS[type];
  if (want !== undefined) {
    const exact = of.find((s) => s.name === want);
    if (exact) return { style: exact, basis: 'observed', trimmed: false };
    const trim = of.find((s) => s.name.trim() === want.trim());
    if (trim) return { style: trim, basis: 'observed', trimmed: true };
  }
  return of[0] ? { style: of[0], basis: 'unverified', trimmed: false } : null;
}

/** The style named `name` of `type`, else the TYPE's default. */
export function chosenStyle(all: readonly Style[], type: string, name: string | undefined): Style | null {
  return (name !== undefined ? all.find((s) => s.type === type && s.name === name) : undefined) ?? defaultStyle(all, type)?.style ?? null;
}

/**
 * The reading type as the "What you hear" panel names it (ours: "Melody style for X"). The first-open notice does NOT use
 * this: it writes the raw TYPE (firstOpenNotice).
 */
export const TYPE_LABEL: Readonly<Record<string, string>> = {
  Torah: 'Torah',
  Haftarah: 'Haftarah',
  HiHoliday: 'High Holiday Torah',
  Esther: 'Megillat Esther',
  Eichah: 'Eichah',
  'Ruth-Koheles-ShirHashirim': 'Ruth, Kohelet and Shir HaShirim',
  Tehillim: 'Tehillim',
};
export const typeLabel = (type: string) => TYPE_LABEL[type] ?? type;

/**
 * The first-open notice, verbatim: X is the raw tropedef TYPE ("Torah", "Haftarah", "Esther", "Eichah",
 * "Ruth-Koheles-ShirHashirim", "Tehillim": reference batch 17, shots/b17/3-notice-*.png; "HiHoliday", "TorahBlessing",
 * "HaftarahBlessing" as seen earlier).
 */
export const firstOpenNotice = (type: string, styleName: string) =>
  `You have not yet set a melody style for ${type}. The "${styleName}" style has been set for you.`;

/**
 * The tutor's first-open dialog (an OK box), opening a lesson whose TYPE has no style chosen yet: the notice, a blank
 * line, then this hint. Verbatim from blessing-melody-dialog.png ("Blessing before Torah reading", reference msg 50602):
 * "You have not yet set a melody style for TorahBlessing. The "Ashkenazic - Binder" style has been set for you." The
 * TYPE is written raw (TorahBlessing), as for every TYPE. HaftarahBlessing's is the same (b5 hy8-1, reference msg
 * 50921, "… for HaftarahBlessing. The "Ashkenazic - Schleifer" style …").
 */
export const FIRST_OPEN_HINT = 'If this is not correct, change the "Melody" setting by moving your mouse cursor over the "What you hear" button.';
/**
 * The lesson TYPEs whose first open pops that dialog: the blessing TYPEs (TorahBlessing blessing-melody-dialog.png and
 * b5 hy8-4; HaftarahBlessing b5 hy8-1, the same dialog naming "Ashkenazic - Schleifer"). Other lessons pop nothing and
 * leave the TYPE's choice unset.
 */
export const FIRST_OPEN_DIALOG_TYPES: ReadonlySet<string> = new Set(['TorahBlessing', 'HaftarahBlessing']);
export const hasFirstOpenDialog = (type: string) => FIRST_OPEN_DIALOG_TYPES.has(type);
/**
 * The first-open dialog: an information box with one OK, the notice, a blank line, the hint. The same box for a reading
 * (reference batch 17: one per style group, over the picker as the reading opens) and for a blessing lesson.
 */
export const firstOpenDialog = (type: string, styleName: string): string[] => [firstOpenNotice(type, styleName), FIRST_OPEN_HINT];
export const tutorFirstOpenDialog = firstOpenDialog;

/** Melody options for an option TYPE: Psalms read code 82 as TZINNORIT (the `tehillim` flag). */
export function melodyOptsFor<T extends Partial<MelodyOpts>>(base: T, optionType: string): T {
  return optionType === 'Tehillim' ? { ...base, tehillim: true } : base;
}
