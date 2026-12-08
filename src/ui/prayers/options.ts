// Tefillah Trainer 2.1's settings (tt-co6), as its screens show them (shots/tef21, the user's guide UsingTfTr.html and
// Preferences.html in data-tef21-help). Pure. Every list below is copied from a shot; the defaults are what the shots
// show on a fresh Demo-mode start (main-default.png), except where marked GUESS.
// What the "Prayer options" choose (the verses chanted: the O1..O7 / NO1..NO7 bit strings of the prayer files, GUESS)
// is NOT applied yet: they are stored only, until the Demo-mode speak captures show what each one skips. UNVERIFIED.
import { EDITION_2009_BOOK, EDITION_2009_DAY } from '../../core/prayers/edition2009';

/** "Learning what part?" (dd-part.png) */
export const PARTS = ["Hear Reader's and Congregant's parts", "Hear Reader's parts", "Hear Congregant's parts"] as const;
/** "Praying on a special day?" (dd-specialday.png) */
export const SPECIAL_DAYS = ['No', 'Rosh Chodesh', 'Chanukah', 'Purim', 'Pesach', 'Sukkot', "Tisha b'Av", '17th (Fast) of Tammuz',
  'Fast of Gedalia', 'Btw Rosh Hashanah and Yom Kippur'] as const;
/** "Praying in which season?" (dd-season.png). The shots' default is Summer; GUESS: whether 2.1 picks it from the date. */
export const SEASONS = ["Early Winter: Sh'mini Atzeret - Dec 4/5", 'Late Winter: Eve Dec 4 - Pesach Day 1', "Summer: Pesach Day 1 - Sh'mini Atzeret"] as const;
/** "Praying with others?" (dd-others.png) */
export const OTHERS = ['Alone', 'With 3-9', 'With minyan (10 or more)'] as const;
/** "You are:" (dd-youare.png) */
export const YOU_ARE = ['Male', 'Female'] as const;
/** The prayer book choice (nusach-list.png, the first-run selector; also Preferences → Prayer preferences). */
export const NUSACHS = ['Traditional Nusach Ashkenaz (Orthodox)', 'Artscroll Nusach Ashkenaz (Orthodox)', 'Birenbaum Siddur (Conservative)',
  'Nusach Ari (Orthodox-Chabad)', 'Siddur Sim Shalom (Conservative)', 'Siddur Hadash (Conservative)', 'Silverman Siddur (Conservative)',
  'Mishkan Tefillah (Reform)', 'Gates of Prayer (Reform)', 'All', EDITION_2009_BOOK] as const;
/** The transport row's drop-downs (dd-voice.png, dd-pitch.png, dd-pron.png): Voice and Pitch are the reader's lists
 *  (core/speak/hearOpts.ts VOICE_NAMES, ui/hear.ts PITCHES); Pronunciation lists five of the reader's six accents. */
export const TF_VOICES = ['Child', 'Soprano', 'Alto', 'Tenor', 'Baritone', 'Bass'] as const;
export const TF_PRONUNCIATIONS = ['Ashkenazi Traditional', 'Ashkenazi Modern', 'Sephardi', 'U.S. Sephardi', 'Galician'] as const;
/** What the drop-downs show when the shared pref is '' (the reader's "not chosen"): main-default.png. */
export const TF_DEFAULT_VOICE = 'Baritone';
export const TF_DEFAULT_PITCH = '+0 tones';
export const TF_DEFAULT_PRON = 'Sephardi';

export type TefillahPrefs = {
  part: string; specialDay: string; season: string; others: string; youAre: string;
  /** the prayer book (filters the prayer lists) */ nusach: string;
  /** Preferences tab (PreferencesTabSplit.jpg): Show translation; Show nusach symbols on Hebrew texts; Add extra line
   *  breaks to "stack" text phrases; Display Hebrew / translation font size; spaces between words in music */
  showTranslation: boolean; showSymbols: boolean; stack: boolean; hebSize: number; engSize: number; musicSpaces: number;
  /** the Sing button (on: sing; off: speak each word, UsingTfTr.html). UNVERIFIED: not applied to the chant yet */
  sing: boolean;
};

export const DEFAULT_TEFILLAH: TefillahPrefs = {
  part: PARTS[0], specialDay: SPECIAL_DAYS[0], season: SEASONS[2], others: OTHERS[2], youAre: YOU_ARE[0],
  // GUESS: the first-run selector starts empty and recommends Traditional Nusach Ashkenaz (FirstTimeConfig.html)
  nusach: NUSACHS[0],
  showTranslation: true, showSymbols: true, stack: true, hebSize: 24, engSize: 12, musicSpaces: 1, sing: true,
};

const pick = (v: unknown, list: readonly string[], d: string) => (typeof v === 'string' && list.includes(v) ? v : d);
const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d);
const int = (v: unknown, lo: number, hi: number, d: number) => (typeof v === 'number' && Number.isInteger(v) && v >= lo && v <= hi ? v : d);

/** A stored value that is not (or no longer) valid falls back to its default. */
export function cleanTefillah(raw: unknown): TefillahPrefs {
  const o = (raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}) as Record<string, unknown>;
  const d = DEFAULT_TEFILLAH;
  return {
    part: pick(o.part, PARTS, d.part), specialDay: pick(o.specialDay, SPECIAL_DAYS, d.specialDay), season: pick(o.season, SEASONS, d.season),
    others: pick(o.others, OTHERS, d.others), youAre: pick(o.youAre, YOU_ARE, d.youAre), nusach: pick(o.nusach, NUSACHS, d.nusach),
    showTranslation: bool(o.showTranslation, d.showTranslation), showSymbols: bool(o.showSymbols, d.showSymbols), stack: bool(o.stack, d.stack),
    hebSize: int(o.hebSize, 8, 72, d.hebSize), engSize: int(o.engSize, 6, 36, d.engSize), musicSpaces: int(o.musicSpaces, 0, 9, d.musicSpaces),
    sing: bool(o.sing, d.sing),
  };
}

/**
 * The services a prayer book lists in the "<Select a prayer list>" drop-down. Observed (prayer-lists.png, the 2009
 * data's 28 services): six Orthodox Nusach Ashkenaz services, no Demo service. GUESS for every other book: its
 * denomination (Service_Denomination), all its siddurim alike; "All": every service, the Demo ones too (GUESS).
 */
const DENOMINATION_OF: Record<string, string | null> = {
  'Traditional Nusach Ashkenaz (Orthodox)': 'Orthodox', 'Artscroll Nusach Ashkenaz (Orthodox)': 'Orthodox',
  'Birenbaum Siddur (Conservative)': 'Conservative', 'Siddur Sim Shalom (Conservative)': 'Conservative',
  'Siddur Hadash (Conservative)': 'Conservative', 'Silverman Siddur (Conservative)': 'Conservative',
  'Nusach Ari (Orthodox-Chabad)': 'Chabad', 'Mishkan Tefillah (Reform)': 'Reform', 'Gates of Prayer (Reform)': 'Reform', All: null,
  [EDITION_2009_BOOK]: EDITION_2009_DAY,
};
export function listedFor(nusach: string, s: { denomination: string; day: string }): boolean {
  const den = DENOMINATION_OF[nusach];
  if (den === undefined) return false;
  if (den === null) return true;
  // OURS (UNVERIFIED): the 2009-only prayers' one list (core/prayers/edition2009.ts), under its own book only
  if (den === EDITION_2009_DAY || s.day === EDITION_2009_DAY) return den === EDITION_2009_DAY && s.day === EDITION_2009_DAY;
  return s.day !== 'Demo' && s.denomination === den;
}
