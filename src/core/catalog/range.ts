import type { ReadingRow, ReadingsDb } from '../readings';

/** sedrot.xml book code -> readings.jsonl `book` id. Every prefix found in sedrot.xml is listed. */
export const BOOK_CODES: Readonly<Record<string, string>> = {
  GEN: 'gen', EXO: 'exo', LEV: 'lev', NUM: 'num', DEU: 'deu',
  JOS: 'jos', JUD: 'jud', '1SA': '1sa', '2SA': '2sa', '1KI': '1ki', '2KI': '2ki',
  ISA: 'isa', JER: 'jer', EZE: 'eze', HOS: 'hos', JOE: 'joe', AMO: 'amo', OBA: 'oba',
  JON: 'jon', MIC: 'mic', HAB: 'hab', ZEC: 'zec', MAL: 'mal',
  PSA: 'psa', RUT: 'rut', SOS: 'sos', QOH: 'qoh', LAM: 'lam', EST: 'est', NEH: 'neh',
};

export type ChV = { ch: number; v: number };
export type VerseRange = { book: string; from: ChV; to: ChV };

const RE = /^(?:([0-9]?[A-Z]+))?(\d+):(\d+)-(?:([0-9]?[A-Z]+))?(\d+):(\d+)$/;

/** True when `s` is shaped like a range (book prefix optional). Does not check the book code. */
export function looksLikeRange(s: string): boolean {
  return RE.test(s);
}

function bookId(code: string, s: string): string {
  const id = BOOK_CODES[code];
  if (!id) throw new Error(`unmapped book code ${code} in "${s}"`);
  return id;
}

/** `GEN1:1-2:3`, `GEN50:18-GEN50:21`, or book-less `16:19-16:34` with `inheritBook` (a readings.jsonl id). */
export function parseRange(s: string, inheritBook?: string): VerseRange {
  const m = RE.exec(s);
  if (!m) throw new Error(`not a range: "${s}"`);
  const book = m[1] ? bookId(m[1], s) : inheritBook;
  if (!book) throw new Error(`range "${s}" has no book and none to inherit`);
  const book2 = m[4] ? bookId(m[4], s) : book;
  if (book2 !== book) throw new Error(`range "${s}" spans books`);
  return { book, from: { ch: +m[2], v: +m[3] }, to: { ch: +m[5], v: +m[6] } };
}

/**
 * The range as the original reads it (tt-0h6, reference msg 50835, shots/b3, speak/b3): a start past its chapter's last
 * verse means the next existing verse, the next chapter's first. Vayishlach's Shabbat Chamishi GEN33:21-35:11 (Gen 33
 * has 20 verses) reads 34:1-35:11, while its label keeps "Gen. 33:21-35:11" (labels use Part.range, not this). The only
 * such range in sedrot.xml (every range attribute of every option scanned; no end lies past its chapter, so ends are
 * not clamped and a missing end still throws). Anything else stays as written.
 */
export function clampRange(r: VerseRange, db: ReadingsDb): VerseRange {
  const { book, from } = r;
  if (db.verse(book, from.ch, from.v)) return r;
  const last = db.lastVerse(book, from.ch);
  if (last === undefined || last === null || from.v <= last) return r;
  const next = db.chapterVerses(book, from.ch + 1)[0];
  return next ? { ...r, from: { ch: from.ch + 1, v: next.verse } } : r;
}

/** The rows of a range (clampRange first). Throws a RangeError for a missing end, a missing start inside its chapter,
 *  or a reversed range. */
export function expandRange(r0: VerseRange, db: ReadingsDb): ReadingRow[] {
  const r = clampRange(r0, db);
  const { book, from, to } = r;
  if (!db.verse(book, from.ch, from.v)) throw new RangeError(`start verse missing: ${book} ${from.ch}:${from.v}`);
  if (!db.verse(book, to.ch, to.v)) throw new RangeError(`end verse missing: ${book} ${to.ch}:${to.v}`);
  if (to.ch < from.ch || (to.ch === from.ch && to.v < from.v)) {
    throw new RangeError(`reversed range: ${book} ${from.ch}:${from.v}-${to.ch}:${to.v}`);
  }
  const out: ReadingRow[] = [];
  for (let ch = from.ch; ch <= to.ch; ch++) {
    const lo = ch === from.ch ? from.v : 1;
    let hi: number;
    if (ch === to.ch) hi = to.v;
    else {
      const last = db.lastVerse(book, ch);
      if (last === undefined || last === null) throw new RangeError(`chapter missing: ${book} ${ch}`);
      hi = last;
    }
    for (const row of db.chapterVerses(book, ch)) if (row.verse >= lo && row.verse <= hi) out.push(row);
  }
  return out;
}
