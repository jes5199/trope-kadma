// The mobile e2e's "Not verified" example (scripts/mobile-e2e.ts step 8): a one-verse custom range of the Torah that
// the shipped validation index says nothing matches in Common Melody. Chosen from the index, never hard-coded: fixed
// examples went stale three times as captures landed (1 Kgs 7:40-50 in b61, Gen 1:1 alone in b64, and "the first
// Lev/Num/Exo chapter with no Common Melody verse" once b183+b184 covered every Torah chapter).
//
// The rule is per verse, as the badge counts a custom range (src/mobile/validation.ts rangeBadge): a range of one verse
// is matched only where the index marks that verse 'o' (matched as a range's only verse) or the range itself was
// captured ('ranges'). A verse sung inside a reading ('f', 'i', 'l') does not make it Verified alone, so candidates stay
// plentiful (thousands) however far reading coverage grows; the index would need every Torah verse captured on its own.
import { MT_VERSES } from '../../src/core/versification';

export type ValidationIndexLike = {
  verses?: Record<string, Record<string, string>>;
  ranges?: Record<string, Record<string, unknown>>;
};

/** Torah books in search order: [index code, range code, URL slug]. */
const TORAH: readonly [string, string, string][] = [
  ['lev', 'LEV', 'leviticus'], ['num', 'NUM', 'numbers'], ['exo', 'EXO', 'exodus'], ['deu', 'DEU', 'deuteronomy'], ['gen', 'GEN', 'genesis'],
];

export const UNCAPTURED_STYLE = 'Torah|ashkenazic-common-melody';

/** Every Torah verse a one-verse range of which the index has no match for in Common Melody, in search order. */
export function uncapturedVerses(idx: ValidationIndexLike): { book: string; slug: string; ch: number; v: number }[] {
  const cover = idx.verses?.[UNCAPTURED_STYLE] ?? {};
  const ranges = idx.ranges?.[UNCAPTURED_STYLE] ?? {};
  const out: { book: string; slug: string; ch: number; v: number }[] = [];
  for (const [code, up, slug] of TORAH) {
    const lens = MT_VERSES[code];
    if (!lens) throw new Error(`uncaptured example: no versification for ${code}`);
    lens.forEach((n, i) => {
      const ch = i + 1, marks = cover[`${code} ${ch}`]?.split(',') ?? [];
      for (let v = 1; v <= n; v++)
        if (!(marks[v - 1] ?? '').includes('o') && !(`${up}${ch}:${v}-${ch}:${v}` in ranges)) out.push({ book: code, slug, ch, v });
    });
  }
  return out;
}

/** The first uncaptured verse as the e2e opens it (URL under READ_PREFIX) and the title it must show. */
export function uncapturedExample(idx: ValidationIndexLike): { url: string; title: RegExp } {
  const first = uncapturedVerses(idx)[0];
  if (!first) throw new Error(`no uncaptured example left: every Torah verse alone is matched in ${UNCAPTURED_STYLE} `
    + '(validation.json verses "o" or ranges). The Not-verified badge check needs another style or reading type.');
  return { url: `${first.slug}/${first.ch}:${first.v}`, title: new RegExp(`${first.slug} ${first.ch}:${first.v}\\b`, 'i') };
}
