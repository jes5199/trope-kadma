export interface ReadingRow {
  idx: number;
  book: string;
  chapter: number;
  verse: number;
  alt_idx: number | null;
  alt_tag: string | null;
  length: number;
  text: string;
  xlat: string;
}

export type RowClass =
  | { kind: 'verse' }
  | { kind: 'empty' }
  | { kind: 'blank' }
  | { kind: 'marker' }
  | { kind: 'repeat'; verse: number };

/** The data's placeholder marker: a run of `P`s and nothing else. Four Torah book ends carry it as their translation
 *  (Exo 40:39, Lev 27:35, Num 36:14, Deu 34:13: empty text, xlat "PPP"); Isa 66:25 carries it as its text ("PPP ").
 *  No real verse is all P (pe is `P`, but every word of the text carries vowels or accents). */
export const isPlaceholderMarker = (s: string): boolean => /^P+$/.test(s.trim());

/** R-PPP-ROW's switch (tests turn it off for their reds). */
export const PPP_ROW = { on: true };

export function classifyRow(row: Pick<ReadingRow, 'text'>): RowClass {
  const t = row.text;
  if (t === '') return { kind: 'empty' };
  if (t.trim() === '') return { kind: 'blank' };
  // R-PPP-ROW (tt-qmqe): a text that is only the marker is a placeholder, not a verse. The original's custom dialog lists
  // Isaiah 66 as 01..24 and End selects 24 (reference, shots/b111c/isaiah66); its only such row is Isa 66:25, which no
  // reading in sedrot.xml reaches (the RC haftarah is ISA66:1-66:24, then 66:23 again).
  if (PPP_ROW.on && isPlaceholderMarker(t)) return { kind: 'marker' };
  const m = /^~y(\d+)$/.exec(t);
  if (m) return { kind: 'repeat', verse: Number(m[1]) };
  return { kind: 'verse' };
}

const key = (book: string, ch: number, v: number) => `${book}|${ch}|${v}`;

export class ReadingsDb {
  readonly rows: ReadingRow[] = [];
  readonly verses: ReadingRow[] = [];
  readonly placeholders: ReadingRow[] = [];
  private byKey = new Map<string, ReadingRow>();
  private byChapter = new Map<string, ReadingRow[]>();
  private chaptersByBook = new Map<string, Set<number>>();

  add(row: ReadingRow): void {
    this.rows.push(row);
    if (classifyRow(row).kind !== 'verse') {
      this.placeholders.push(row);
      return;
    }
    const k = key(row.book, row.chapter, row.verse);
    if (this.byKey.has(k)) throw new Error(`duplicate real verse ${k}`);
    this.byKey.set(k, row);
    this.verses.push(row);
    const ck = `${row.book}|${row.chapter}`;
    if (!this.byChapter.has(ck)) this.byChapter.set(ck, []);
    this.byChapter.get(ck)!.push(row);
    if (!this.chaptersByBook.has(row.book)) this.chaptersByBook.set(row.book, new Set());
    this.chaptersByBook.get(row.book)!.add(row.chapter);
  }

  verse(book: string, ch: number, v: number): ReadingRow | undefined {
    return this.byKey.get(key(book, ch, v));
  }
  chapterVerses(book: string, ch: number): ReadingRow[] {
    return [...(this.byChapter.get(`${book}|${ch}`) ?? [])].sort((a, b) => a.verse - b.verse);
  }
  lastVerse(book: string, ch: number): number | undefined {
    const vs = this.byChapter.get(`${book}|${ch}`);
    if (!vs?.length) return undefined;
    return Math.max(...vs.map((r) => r.verse));
  }
  books(): string[] {
    return [...this.chaptersByBook.keys()];
  }
  chapters(book: string): number[] {
    return [...(this.chaptersByBook.get(book) ?? [])].sort((a, b) => a - b);
  }
}

export function parseReadings(text: string): ReadingsDb {
  const db = new ReadingsDb();
  const lines = text.split('\n');
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].trim() === '') continue;
    let row: ReadingRow;
    try {
      row = JSON.parse(lines[i]) as ReadingRow;
    } catch (e) {
      throw new Error(`readings.jsonl: malformed JSON at line ${i + 1}: ${(e as Error).message}`);
    }
    db.add(row);
  }
  return db;
}
