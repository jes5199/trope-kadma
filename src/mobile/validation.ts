// Validation badges (slice 2, tt-ri6s.6): how far a reading, in one melody style, has been checked against the original
// TropeTrainer 6. The index (generated/validation.json) is written by scripts/validation-index.ts, whose header states
// the rule; this file only reads it. Pure: no DOM.
import { tabParts, type SedrotOption } from '../core/catalog/sedrot';
import { MT_VERSES } from '../core/versification';
import { styleType } from '../core/melody/styles';

/** A test-matrix status code (scripts/lib/test-matrix-model.ts): EX exact, PA partial, KD known difference, IN inferred
 *  (rule-checked only), TD nothing yet, IG/NC instrument-only. */
export type MatrixCode = 'EX' | 'IG' | 'PA' | 'IN' | 'KD' | 'TD' | 'NC';

export type ValidationIndex = {
  v: 1;
  /** the generator's input and output hashes (scripts/validation-index.ts checkIndex) */ inputs?: string; output?: string;
  /** the readings the original offers (catalogue readings, not date variants, less src/core/catalog/unoffered.ts):
   *  `verified` of `total` are Verified in at least one melody (the info page); `catalogue`, the same over every
   *  catalogue reading */
  stats?: { verified: number; total: number; /** of `verified`, Verified in some melody by a capture of that very reading */ byCapture?: number;
    /** distinct verses (book, chapter, verse) matched mark for mark in some style at some position (the `verses` map;
     *  for a verse no custom range opens, i.e. Psalms, a reading that counts it: scripts/validation-index.ts matchedVerseIds) */ verses?: number;
    /** the readings data's Bible verses (real verse rows of the catalogue's books: not the 'cls' trope drills) */ verseTotal?: number;
    catalogue?: { verified: number; total: number; byCapture: number } };
  /** matrix row → the style slugs whose speech the matrix has a capture of the original for (EX, PA or KD) */
  checked: Record<string, string[]>;
  /** matrix row → the text table's "Trope and mark colours" status */
  text: Record<string, MatrixCode>;
  /** reading id (profile.ts encodeReadingId) → its verse count `m` and, per style slug with at least one, the verses
   *  matched mark for mark by a capture. A reading or style not listed has none. */
  readings: Record<string, { m: number; s: Record<string, number>;
    /** per style slug: how many of its `s` verses count only verse by verse (matched in a capture of another reading,
     *  our call singing them identically here), not in a capture laid over this reading. Absent: none. */ v?: Record<string, number> }>;
  /** Custom ranges (rangeBadge): `${styleType}|${style slug}` → `${book} ${chapter}` → one entry per verse, comma
   *  separated (verse 1 first), the positions in a range at which the verse's chant is matched mark for mark: o its only
   *  verse, f its first, l its last, i inside it. A style, chapter or verse not listed has none. */
  verses?: Record<string, Record<string, string>>;
  /** Ranges captured themselves (reference b64: the original's Custom readings, one slot): `${styleType}|${style slug}` →
   *  the range as the slot writes it (`GEN1:1-1:1`) → 'all' when the capture is our call for it mark for mark (every
   *  verse), else how many of its verses it matched. */
  ranges?: Record<string, Record<string, 'all' | number>>;
};

/** The test matrix's content row of a verse read as `optionType` (scripts/lib/test-matrix-model.ts ROWS). */
export function matrixRow(optionType: string, book: string, chapter: number): string | null {
  if (optionType === 'Haftarah') return 'haftarot';
  if (optionType === 'Torah' || optionType === 'Maftir' || optionType === 'HiHoliday')
    return ['gen', 'exo', 'lev', 'num', 'deu'].includes(book) ? book : null;
  if (optionType === 'Tehillim') return book !== 'psa' ? null : `psa${chapter <= 41 ? 1 : chapter <= 72 ? 2 : chapter <= 89 ? 3 : chapter <= 106 ? 4 : 5}`;
  const megillah: Record<string, string> = { est: 'esther', lam: 'eichah', rut: 'ruth', sos: 'shir', qoh: 'kohelet' };
  return megillah[book] ?? null;
}

/** The matrix rows an option's tabs read (each tab's first and last chapter). */
export function optionRows(option: SedrotOption): string[] {
  const rows = new Set<string>();
  for (const t of tabParts(option)) {
    for (const ch of [t.range.from.ch, t.range.to.ch]) {
      const r = matrixRow(option.type, t.range.book.toLowerCase(), ch);
      if (r) rows.add(r);
    }
  }
  return [...rows];
}

export type BadgeLevel = 'verified' | 'partial' | 'none';
export type Badge = {
  level: BadgeLevel;
  /** verses matched, of `m` (m 0: not known) */ n: number; m: number;
  /** the style's chant is checked against the original for every book the reading reads */ checked: boolean;
  /** the text colours' status (the worst of the reading's rows), null: no row */ text: MatrixCode | null;
  /** how the matched verses are known (null: none matched): every one in a capture of this very reading ('capture'), or
   *  some only verse by verse, from captures of other readings or of the verse at the same place in a range ('verses') */
  by: 'capture' | 'verses' | null;
};

const TEXT_ORDER: MatrixCode[] = ['TD', 'IN', 'KD', 'PA', 'IG', 'EX', 'NC'];

/** The badge of a reading (its id and matrix rows) in a style (its slug):
 *  verified: the style is checked for every row AND every verse is matched; partial: some verse is matched;
 *  none: no verse of it is matched in this style. */
export function badgeFor(index: ValidationIndex, readingId: string | null, rows: readonly string[], styleSlug: string): Badge {
  const r = readingId ? index.readings[readingId] : undefined;
  const n = r?.s[styleSlug] ?? 0;
  const m = r?.m ?? 0;
  const checked = rows.length > 0 && rows.every((row) => index.checked[row]?.includes(styleSlug));
  const codes = rows.map((row) => index.text[row]).filter((c): c is MatrixCode => !!c);
  const text = codes.length ? codes.reduce((a, b) => (TEXT_ORDER.indexOf(b) < TEXT_ORDER.indexOf(a) ? b : a)) : null;
  const level: BadgeLevel = n === 0 ? 'none' : checked && n === m ? 'verified' : 'partial';
  return { level, n, m, checked, text, by: n === 0 ? null : r?.v?.[styleSlug] ? 'verses' : 'capture' };
}

/** A verse's position in a one-tab range: its only verse, first, last or inside. */
export type RangePos = 'o' | 'f' | 'l' | 'i';

/**
 * The badge of a custom range (an option of one tab, mobile/reading.ts openRef) in a style: as badgeFor, its verses
 * counted from the index's `verses` (a verse counts when it is matched at its own position in the range), by 'verses';
 * a range captured whole (the index's `ranges`: 'all') has every verse counted, by 'capture'.
 */
export function rangeBadge(index: ValidationIndex, option: SedrotOption, styleSlug: string): Badge {
  const cover = index.verses?.[`${styleType(option.type)}|${styleSlug}`] ?? {};
  const tabs = tabParts(option);
  const whole = tabs.length === 1 && index.ranges?.[`${styleType(option.type)}|${styleSlug}`]?.[tabs[0].raw] === 'all';
  let n = 0, m = 0;
  for (const t of tabs) {
    const { book: B, from, to } = t.range;
    const book = B.toLowerCase(), lens = MT_VERSES[book];
    if (!lens) continue;
    const all: { ch: number; v: number }[] = [];
    for (let ch = from.ch; ch <= Math.min(to.ch, lens.length); ch++)
      for (let v = ch === from.ch ? from.v : 1; v <= (ch === to.ch ? Math.min(to.v, lens[ch - 1]) : lens[ch - 1]); v++) all.push({ ch, v });
    all.forEach((x, k) => {
      const pos: RangePos = all.length === 1 ? 'o' : k === 0 ? 'f' : k === all.length - 1 ? 'l' : 'i';
      m++;
      if (whole || (cover[`${book} ${x.ch}`]?.split(',')[x.v - 1] ?? '').includes(pos)) n++;
    });
  }
  const rows = optionRows(option);
  const checked = rows.length > 0 && rows.every((row) => index.checked[row]?.includes(styleSlug));
  const codes = rows.map((row) => index.text[row]).filter((c): c is MatrixCode => !!c);
  const text = codes.length ? codes.reduce((a, b) => (TEXT_ORDER.indexOf(b) < TEXT_ORDER.indexOf(a) ? b : a)) : null;
  const level: BadgeLevel = n === 0 ? 'none' : checked && n === m ? 'verified' : 'partial';
  return { level, n, m, checked, text, by: n === 0 ? null : whole ? 'capture' : 'verses' };
}

/** The badge of what an address opens: a custom range (rangeBadge) or a catalogue reading (badgeFor, by its id). */
export function readingBadge(index: ValidationIndex, readingId: string | null, option: SedrotOption, styleSlug: string, range: boolean): Badge {
  return range ? rangeBadge(index, option, styleSlug) : badgeFor(index, readingId, optionRows(option), styleSlug);
}

export const BADGE_LABEL: Record<BadgeLevel, string> = { verified: 'Verified', partial: 'Partly verified', none: 'Not verified' };

/** The sheet's lines for a badge, in plain words (no matrix codes). */
export function badgeDetail(b: Badge, custom: boolean): { chant: string; text: string } {
  const verseByVerse = b.by === 'verses' ? (custom ? ', verse by verse, each where it stands in this range' : ', some verse by verse in other readings that sing them the same')
    : custom && b.by === 'capture' ? ', recorded from TropeTrainer 6 as this very range' : '';
  const all = b.m === 1 ? 'its one verse' : `all ${b.m} verses`;
  const chant = custom && b.m === 0 ? 'Custom ranges are not checked yet: only the readings in the calendar are.'
    : b.level === 'verified' ? `Chant checked for ${all}${verseByVerse}.`
      : b.level === 'partial' && b.n === b.m ? `Chant checked for ${all}, but this melody is not yet checked for the whole book.`
      : b.level === 'partial' ? `Chant checked for ${b.n} of ${b.m} verses${verseByVerse}.`
        : 'Chant not checked yet in this melody.';
  const text = b.text === 'EX' ? 'Text colours: checked against the original.'
    : b.text === 'PA' || b.text === 'KD' ? 'Text colours: partly checked against the original.'
      : b.text === 'IN' ? 'Text colours: follow the original’s rules, not yet compared with it.'
        : 'Text colours: not checked yet.';
  return { chant, text };
}
