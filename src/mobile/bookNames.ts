// The book heading over the mobile reader's text (slice 4, owner request): "בְּרֵאשִׁית · Genesis". Pure.
// English: the workalike's book names (ui/books.ts bookName, the catalogue's spelling) where it has one; the books no
// reading opens (none in readings.jsonl) are named here in the same style. Hebrew: the book's own name, pointed, for all
// 39 books of the Tanakh (our table, not the original's). Keys are readings.jsonl book ids (core/catalog/range.ts BOOK_CODES).
import { bookName } from '../ui/books';

/** Every book of the Tanakh: [id, pointed Hebrew name, English name when ui/books.ts has none]. */
const BOOKS: readonly (readonly [string, string, string?])[] = [
  ['gen', 'בְּרֵאשִׁית'], ['exo', 'שְׁמוֹת'], ['lev', 'וַיִּקְרָא'], ['num', 'בְּמִדְבַּר'], ['deu', 'דְּבָרִים'],
  ['jos', 'יְהוֹשֻׁעַ'], ['jud', 'שׁוֹפְטִים'], ['1sa', 'שְׁמוּאֵל א׳'], ['2sa', 'שְׁמוּאֵל ב׳'],
  ['1ki', 'מְלָכִים א׳'], ['2ki', 'מְלָכִים ב׳'], ['isa', 'יְשַׁעְיָהוּ'], ['jer', 'יִרְמְיָהוּ'], ['eze', 'יְחֶזְקֵאל'],
  ['hos', 'הוֹשֵׁעַ'], ['joe', 'יוֹאֵל'], ['amo', 'עָמוֹס'], ['oba', 'עֹבַדְיָה'], ['jon', 'יוֹנָה'], ['mic', 'מִיכָה'],
  ['nah', 'נַחוּם', 'Nahum'], ['hab', 'חֲבַקּוּק'], ['zep', 'צְפַנְיָה', 'Zephaniah'], ['hag', 'חַגַּי', 'Haggai'],
  ['zec', 'זְכַרְיָה'], ['mal', 'מַלְאָכִי'],
  ['psa', 'תְּהִלִּים'], ['pro', 'מִשְׁלֵי', 'Proverbs'], ['job', 'אִיּוֹב', 'Job'], ['sos', 'שִׁיר הַשִּׁירִים'], ['rut', 'רוּת'],
  ['lam', 'אֵיכָה'], ['qoh', 'קֹהֶלֶת'], ['est', 'אֶסְתֵּר'], ['dan', 'דָּנִיֵּאל', 'Daniel'], ['ezr', 'עֶזְרָא', 'Ezra'],
  ['neh', 'נְחֶמְיָה'], ['1ch', 'דִּבְרֵי הַיָּמִים א׳', 'I Chronicles'], ['2ch', 'דִּבְרֵי הַיָּמִים ב׳', 'II Chronicles'],
];
export const BOOK_IDS: readonly string[] = BOOKS.map((b) => b[0]);
const BY_ID = new Map(BOOKS.map(([id, he, en]) => [id, { he, en: en ?? bookName(id) }]));

/** The book's heading names, or null for an unknown id. */
export function bookNames(id: string): { he: string; en: string } | null {
  return BY_ID.get(id) ?? null;
}

