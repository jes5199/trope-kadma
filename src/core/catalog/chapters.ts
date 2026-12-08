/**
 * Verse count of every chapter of the books whose tabs are one per chapter (see tabParts): the last REAL verse of
 * each chapter in readings.jsonl (the `~yN` placeholder rows are not verses). Kept here so tabParts needs no
 * ReadingsDb; tests/corpus/tabs.test.ts checks every number against readings.jsonl.
 */
export const CHAPTER_VERSES: Readonly<Record<string, readonly number[]>> = {
  est: [22, 23, 15, 17, 14, 14, 10, 17, 32, 3],
  rut: [22, 23, 18, 22],
  sos: [17, 17, 11, 16, 16, 12, 14, 14],
  qoh: [18, 26, 22, 17, 19, 12, 29, 17, 18, 20, 10, 14],
  lam: [22, 22, 66, 22, 22],
  psa: [
    6, 12, 9, 9, 13, 11, 18, 10, 21, 18, 7, 9, 6, 7, 5, 11, 15, 51, 15, 10, 14, 32, 6, 10, 22, 12, 14, 9, 11, 13,
    25, 11, 22, 23, 28, 13, 40, 23, 14, 18, 14, 12, 5, 27, 18, 12, 10, 15, 21, 23, 21, 11, 7, 9, 24, 14, 12, 12, 18, 14,
    9, 13, 12, 11, 14, 20, 8, 36, 37, 6, 24, 20, 28, 23, 11, 13, 21, 72, 13, 20, 17, 8, 19, 13, 14, 17, 7, 19, 53, 17,
    16, 16, 5, 23, 11, 13, 12, 9, 9, 5, 8, 29, 22, 35, 45, 48, 43, 14, 31, 7, 10, 10, 9, 8, 18, 19, 2, 29, 176, 7,
    8, 9, 4, 8, 5, 6, 5, 6, 8, 8, 3, 18, 3, 3, 21, 26, 9, 8, 24, 14, 10, 8, 12, 15, 21, 10, 20, 14, 9, 6,
  ],
};

/** The last real verse of each book of the Torah (checked against readings.jsonl in tests/corpus/speak-book-ends.test.ts). */
export const BOOK_END: Readonly<Record<string, { ch: number; v: number }>> = {
  gen: { ch: 50, v: 26 }, exo: { ch: 40, v: 38 }, lev: { ch: 27, v: 34 }, num: { ch: 36, v: 13 }, deu: { ch: 34, v: 12 },
};
/** Is book:ch:v the last verse of its book? (Torah books only: false for any other book.) */
export const endsBook = (book: string, ch: number, v: number): boolean => BOOK_END[book]?.ch === ch && BOOK_END[book]?.v === v;

/** Last real verse of `book` chapter `ch`, or undefined when the book is not tabled. */
export const chapterLength = (book: string, ch: number): number | undefined => CHAPTER_VERSES[book]?.[ch - 1];
