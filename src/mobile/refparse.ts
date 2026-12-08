// "Go to": a loose scripture reference or reading name -> what the reader can open (tt-ri6s.14, owner request).
// Pure: no DOM, no storage. OUR feature (the original has no such box).
//
// Accepted: "Gen 1:1", "genesis 1" (a whole chapter), "Gn 1.1-5", "Gen 1, 1", "Gen 1:1–2:3", "Gen 1-3" (chapters),
// "1 Kings 7:40" / "I Kgs" / "1Ki" / "Melachim Alef", "Ps 23" / "Tehillim 23", "Shir HaShirim 2", Hebrew script
// ("בראשית א:א", "תהלים כג"), and reading names ("Mikeitz", "Miketz", "Chanukah day 3", "Shabbat Chanukah").
//
// Rules (owner request: both Jewish and Christian styles; where they conflict the Jewish one wins):
// - Numbers are read as our text numbers them: Masoretic (BHS, src/core/versification.ts). Where the text holds a whole
//   book (the Torah, the Megillot, Psalms …) its own chapter lengths rule (Exodus 20 has 23 verses in it, BHS 26).
// - A reference valid in that numbering is never remapped. One that is not, but is valid in English-Bible numbering
//   (Malachi 4:1, Joel 2:28, Deut 12:32), is mapped to MT with a note "Malachi 4:1 (Christian numbering) = Malachi 3:19".
// - Nothing is clamped: Gen 51 or Gen 1:32 gives no candidate (and a problem saying why).
// - A range that equals or lies within a catalogue reading offers that reading first, the custom range second.
import { isMaftirOption, tabParts, type SedrotOption, type SedrotReading } from '../core/catalog/sedrot';
import { BOOK_CODES } from '../core/catalog/range';
import { rangeProblem } from '../core/custom/custom';
import type { ReadingsDb } from '../core/readings';
import { ENG_TO_MT, ENG_VERSES, MT_VERSES } from '../core/versification';
import { REF_BOOKS, bookKeys, hebrewBookKey, latinBookKey, type RefBook } from '../core/refbooks';
import { recentLabel } from '../ui/recent';
import { encodeReadingId, type CatalogRef, type RangeRef } from './profile';
import { rangeType } from './reading';

export type CV = { c: number; v: number };
export type RangeCandidate = {
  kind: 'range'; /** readings.jsonl book id */ book: string; from: CV; to: CV;
  /** the address id (GEN.1.1-2.3) */ id: string; ref: RangeRef; label: string;
  /** set when the reference was read in English-Bible numbering */ note?: string;
};
export type ReadingCandidate = {
  kind: 'reading'; /** the address id (profile.ts encodeReadingId) */ id: string; ref: CatalogRef; label: string;
  /** name: the reading's name was typed; equals / contains / overlaps: how its text relates to the typed range */
  match: 'name' | 'equals' | 'contains' | 'overlaps';
  /** the tab holding the typed range's start (equals / contains / overlaps) */ at?: string;
  note?: string;
};
export type Candidate = RangeCandidate | ReadingCandidate;
export type RefContext = { catalog: readonly SedrotReading[]; db: ReadingsDb };
export type Lookup = {
  candidates: Candidate[];
  /** why what was typed gave no candidates (empty when there are some) */ problems: string[];
  /** how it was read, e.g. "Malachi 4:1 (Christian numbering) = Malachi 3:19" */ notes: string[];
  /** a book was named: a scripture reference, not a reading name */ isRef: boolean;
};

/** Candidates for what was typed, best first; [] when nothing fits. */
export const parseReference = (input: string, ctx: RefContext): Candidate[] => lookupReference(input, ctx).candidates;

const MAX_READINGS_FOR_RANGE = 3;
const MAX_NAME_MATCHES = 6;

export function lookupReference(input: string, ctx: RefContext): Lookup {
  const problems: string[] = [];
  const notes: string[] = [];
  const s = normalizeInput(input);
  if (!s) return { candidates: [], problems, notes, isRef: false };
  const ref = /[א-ת]/.test(s) ? splitHebrew(s) : splitLatin(s);
  if (ref && ref.books.length) {
    if (ref.nums) {
      const out: Candidate[] = [];
      for (const book of ref.books) out.push(...rangeCandidates(book, ref.nums, ctx, problems, notes));
      return { candidates: dedupe(out), problems: out.length ? [] : problems, notes, isRef: true };
    }
    // A book name alone ("Shoftim", "Esther", "Devarim"): readings of that name first, then the book's first chapter.
    const named = nameCandidates(s, ctx);
    const first = ref.books.filter((book) => ctx.db.chapters(book.id)[0] === 1)
      .flatMap((book) => rangeCandidates(book, { c1: 1 }, ctx, problems, notes));
    const out = dedupe([...named, ...first]);
    return { candidates: out, problems: out.length ? [] : problems, notes, isRef: true };
  }
  const named = nameCandidates(s, ctx);
  if (!named.length) problems.push(`Nothing found for "${input.trim()}".`);
  return { candidates: named, problems, notes, isRef: false };
}

// ---- splitting the text

type Nums = { c1: number; v1?: number; c2?: number; v2?: number };
type Split = { books: RefBook[]; nums: Nums | null };

export function normalizeInput(s: string): string {
  return s.normalize('NFKC').replace(/[‐-―−﹘﹣－]/g, '-')
    .replace(/\s+(?:to|through|thru|until)\s+/gi, '-').replace(/\s+/g, ' ').trim();
}

const TAIL = /^(.*?)[\s.]*(\d{1,3})(?:\s*[:.,]\s*(\d{1,3}))?(?:\s*-\s*(\d{1,3})(?:\s*[:.,]\s*(\d{1,3}))?)?[\s.]*$/;
const numsOf = (m: RegExpExecArray): Nums => {
  const n: Nums = { c1: +m[2] };
  if (m[3]) n.v1 = +m[3];
  if (m[4]) n.c2 = +m[4];
  if (m[5]) n.v2 = +m[5];
  return n;
};
const CHAPTER_WORD = /\s*\b(?:chapter|chap|ch|perek|ps)\.?$/i;

function splitLatin(s: string): Split | null {
  const m = TAIL.exec(s);
  if (m && /[a-z]/i.test(m[1])) {
    const nums = numsOf(m);
    let books = findBooks(m[1]);
    if (!books.length && CHAPTER_WORD.test(m[1])) books = findBooks(m[1].replace(CHAPTER_WORD, ''));
    return { books, nums };
  }
  if (/\d/.test(s)) return { books: [], nums: null };
  return { books: findBooks(s), nums: null };
}

const HEB_VALUE: Readonly<Record<string, number>> = Object.fromEntries([
  ...'אבגדהוזחט'.split('').map((c, i) => [c, i + 1]), ...'יכלמנסעפצ'.split('').map((c, i) => [c, (i + 1) * 10]),
  ...'קרשת'.split('').map((c, i) => [c, (i + 1) * 100]), ['ך', 20], ['ם', 40], ['ן', 50], ['ף', 80], ['ץ', 90],
]);
/** A Hebrew-letter numeral ("כג" 23, "טו" 15, "קיט" 119), or null. */
export function hebrewNumeral(w: string): number | null {
  const t = w.replace(/[׳״'"]/g, '');
  if (!t || t.length > 4) return null;
  let n = 0;
  for (const ch of t) {
    const v = HEB_VALUE[ch];
    if (!v) return null;
    n += v;
  }
  return n;
}

const HEB_FILLER = new Set(['פרק', 'פסוק', 'פס', 'ספר']);

function splitHebrew(s: string): Split | null {
  const toks = s.replace(/[֑-ֽֿ-ׇ]/g, '').replace(/־/g, ' ').replace(/([:.,-])/g, ' $1 ')
    .split(/\s+/).filter((t) => t && !HEB_FILLER.has(t));
  for (let k = Math.min(toks.length, 4); k >= 1; k--) {
    const books = HEBREW_INDEX.get(hebrewBookKey(toks.slice(0, k).join(''))) ?? [];
    if (!books.length) continue;
    const rest = toks.slice(k).map((t) => (/^\d+$/.test(t) || /^[:.,-]$/.test(t) ? t : hebrewNumeral(t) ?? '?'));
    if (!rest.length) return { books, nums: null };
    const m = TAIL.exec(`x ${rest.join(' ')}`);
    if (!m || m[1] !== 'x') return { books: [], nums: null };
    return { books, nums: numsOf(m) };
  }
  return null;
}

// ---- books

const LATIN_INDEX = new Map<string, RefBook[]>();
const HEBREW_INDEX = new Map<string, RefBook[]>();
const add = (map: Map<string, RefBook[]>, k: string, book: RefBook) => {
  const l = map.get(k) ?? [];
  if (!l.includes(book)) l.push(book);
  map.set(k, l);
};
for (const book of REF_BOOKS) {
  const { latin, hebrew } = bookKeys(book);
  for (const k of latin) add(LATIN_INDEX, k, book);
  for (const k of hebrew) add(HEBREW_INDEX, k, book);
}
const LATIN_SKELETONS = new Map<string, RefBook[]>();
for (const [k, books] of LATIN_INDEX) for (const book of books) add(LATIN_SKELETONS, skeleton(k), book);

/** The books a name means, best first: an exact name or abbreviation; one spelled alike (skeleton); a book number left
 *  out ("Samuel" -> 1 and 2 Samuel); a unique beginning ("deuter", "eccles", "yechez"). */
export function findBooks(text: string): RefBook[] {
  const key = latinBookKey(text);
  if (!key || /^\d+$/.test(key)) return [];
  const exact = LATIN_INDEX.get(key);
  if (exact) return exact;
  const sk = LATIN_SKELETONS.get(skeleton(key));
  if (sk && skeleton(key).length >= 2) return sk;
  if (!/^\d/.test(key)) {
    const numbered = ['1', '2'].flatMap((n) => LATIN_INDEX.get(n + key) ?? []);
    if (numbered.length) return numbered;
  }
  if (key.replace(/^\d/, '').length < 3) return [];
  const pre = REF_BOOKS.filter((book) => bookKeys(book).latin.some((k) => k.startsWith(key)));
  return pre.length <= 2 ? pre : [];
}

// ---- verse counts

const completeCache = new WeakMap<ReadingsDb, Map<string, boolean>>();
/** Does the text hold every chapter of the book? Then its own chapter lengths are the numbering. */
function isComplete(db: ReadingsDb, book: string): boolean {
  let m = completeCache.get(db);
  if (!m) completeCache.set(db, (m = new Map()));
  let v = m.get(book);
  if (v === undefined) {
    const mt = MT_VERSES[book]?.length ?? -1;
    const chs = db.chapters(book);
    v = chs.length === mt && chs[chs.length - 1] === mt;
    m.set(book, v);
  }
  return v;
}
type Len = (ch: number) => number;
const textLen = (db: ReadingsDb, book: string): Len => (isComplete(db, book)
  ? (ch) => db.lastVerse(book, ch) ?? 0
  : (ch) => MT_VERSES[book]?.[ch - 1] ?? 0);
const engLen = (book: string): Len => (ch) => (ENG_VERSES[book] ?? MT_VERSES[book])?.[ch - 1] ?? 0;
const chapterCount = (len: Len): number => { let n = 0; while (len(n + 1) > 0) n++; return n; };


type Range = { from: CV; to: CV; whole?: 'chapter' | 'chapters' };
/** The range the numbers name under a numbering, or why they name none. */
function buildRange(book: RefBook, n: Nums, len: Len): Range | string {
  const name = book.name;
  const chap = (c: number) => (len(c) > 0 ? null : `${name} has ${chapterCount(len)} chapters.`);
  const verse = (c: number, v: number) => chap(c) ?? (v >= 1 && v <= len(c) ? null : `${name} ${c} has ${len(c)} verses.`);
  let r: Range;
  if (n.v1 === undefined && n.c2 === undefined) r = { from: { c: n.c1, v: 1 }, to: { c: n.c1, v: len(n.c1) }, whole: 'chapter' };
  else if (n.v1 === undefined) r = n.v2 === undefined
    ? { from: { c: n.c1, v: 1 }, to: { c: n.c2!, v: len(n.c2!) }, whole: 'chapters' }
    : { from: { c: n.c1, v: 1 }, to: { c: n.c2!, v: n.v2 } };
  else if (n.c2 === undefined) r = { from: { c: n.c1, v: n.v1 }, to: { c: n.c1, v: n.v1 } };
  else if (n.v2 === undefined) r = { from: { c: n.c1, v: n.v1 }, to: { c: n.c1, v: n.c2 } };
  else r = { from: { c: n.c1, v: n.v1 }, to: { c: n.c2, v: n.v2 } };
  const bad = chap(r.from.c) ?? chap(r.to.c) ?? verse(r.from.c, r.from.v) ?? verse(r.to.c, r.to.v);
  if (bad) return bad;
  if (pos(r.to) < pos(r.from)) return `${rangeLabel(book, r)} runs backwards.`;
  return r;
}

const pos = (x: CV) => x.c * 1000 + x.v;

/** An English-Bible verse in MT numbering (versification.ts ENG_TO_MT; most verses are numbered alike). */
export function engToMt(book: string, x: CV): CV {
  for (const [b, ch, v1, v2, tch, t1] of ENG_TO_MT) {
    if (b === book && ch === x.c && x.v >= v1 && x.v <= v2) return { c: tch, v: t1 + (x.v - v1) };
  }
  return x;
}

export function rangeLabel(book: RefBook, r: Range): string {
  const { from: f, to: t } = r;
  if (r.whole === 'chapter') return `${book.name} ${f.c}`;
  if (r.whole === 'chapters') return `${book.name} ${f.c}–${t.c}`;
  if (f.c === t.c && f.v === t.v) return `${book.name} ${f.c}:${f.v}`;
  if (f.c === t.c) return `${book.name} ${f.c}:${f.v}–${t.v}`;
  return `${book.name} ${f.c}:${f.v}–${t.c}:${t.v}`;
}

// ---- a reference's candidates

const CODE_OF: Readonly<Record<string, string>> = Object.fromEntries(Object.entries(BOOK_CODES).map(([c, id]) => [id, c]));

function rangeCandidates(book: RefBook, n: Nums, ctx: RefContext, problems: string[], notes: string[]): Candidate[] {
  const { db } = ctx;
  let r = buildRange(book, n, textLen(db, book.id));
  let note: string | undefined;
  if (typeof r === 'string') {
    const eng = buildRange(book, n, engLen(book.id));
    if (typeof eng === 'string') { problems.push(r); return []; }
    const mapped: Range = { from: engToMt(book.id, eng.from), to: engToMt(book.id, eng.to) };
    const ok = buildRange(book, { c1: mapped.from.c, v1: mapped.from.v, c2: mapped.to.c, v2: mapped.to.v }, textLen(db, book.id));
    if (typeof ok === 'string' || (mapped.from.c === eng.from.c && mapped.from.v === eng.from.v && mapped.to.c === eng.to.c && mapped.to.v === eng.to.v)) {
      problems.push(r);
      return [];
    }
    r = ok;
    note = `${rangeLabel(book, eng)} (Christian numbering) = ${rangeLabel(book, r)}`;
    notes.push(note);
  }
  const range = r;
  const label = rangeLabel(book, range);
  const readings = readingsFor(book.id, range, ctx);
  const out: Candidate[] = readings.filter((x) => x.match !== 'overlaps').slice(0, MAX_READINGS_FOR_RANGE)
    .map((x) => (note ? { ...x, note } : x));
  const code = CODE_OF[book.id];
  const missing = code ? missingVerses(db, book.id, range) : 1;
  if (!code || missing) {
    problems.push(code && db.chapters(book.id).length
      ? `${label} is not${missing < versesOf(db, book.id, range) ? ' all' : ''} in this app's text (it holds only the passages read in the synagogue).`
      : `${book.name} is not in this app's text.`);
  } else {
    const type = rangeType(code);
    const raw = `${code}${range.from.c}:${range.from.v}-${range.to.c}:${range.to.v}`;
    const why = type ? rangeProblem(db, type, raw) : `${book.name} opens only as a catalogue reading.`;
    if (why) problems.push(why);
    else {
      const ref: RangeRef = { kind: 'range', code, from: { ch: range.from.c, v: range.from.v }, to: { ch: range.to.c, v: range.to.v } };
      out.push({ kind: 'range', book: book.id, from: range.from, to: range.to, id: encodeReadingId(ref), ref, label, ...(note && { note }) });
    }
  }
  if (!out.length) out.push(...readings.filter((x) => x.match === 'overlaps').slice(0, MAX_READINGS_FOR_RANGE).map((x) => (note ? { ...x, note } : x)));
  return out;
}

const versesOf = (db: ReadingsDb, book: string, r: Range): number => {
  const len = textLen(db, book);
  let n = 0;
  for (let c = r.from.c; c <= r.to.c; c++) n += (c === r.to.c ? r.to.v : len(c)) - (c === r.from.c ? r.from.v : 1) + 1;
  return n;
};
/** How many verses of the range the text lacks. */
function missingVerses(db: ReadingsDb, book: string, r: Range): number {
  const len = textLen(db, book);
  let missing = 0;
  for (let c = r.from.c; c <= r.to.c; c++) {
    const hi = c === r.to.c ? r.to.v : len(c);
    for (let v = c === r.from.c ? r.from.v : 1; v <= hi; v++) if (!db.verse(book, c, v)) missing++;
  }
  return missing;
}

// ---- the catalogue

type Tab = { key: string; book: string; from: CV; to: CV };
type Entry = { reading: SedrotReading; optionIdx: number; option: SedrotOption; tabs: Tab[]; span: Tab | null };
type Index = { entries: Entry[] };
const indexCache = new WeakMap<readonly SedrotReading[], Index>();

const isDemo = (r: SedrotReading) => /^Demo\b/.test(r.name);
const listed = (o: SedrotOption) => !isMaftirOption(o) && o.parts.length > 0;

function catalogIndex(ctx: RefContext): Index {
  let ix = indexCache.get(ctx.catalog);
  if (ix) return ix;
  const entries: Entry[] = [];
  for (const reading of ctx.catalog) {
    if (isDemo(reading)) continue;
    reading.options.forEach((option, optionIdx) => {
      if (!listed(option)) return;
      const tabs: Tab[] = tabParts(option).map((p) => ({ key: p.key, book: p.range.book,
        from: { c: p.range.from.ch, v: p.range.from.v }, to: { c: p.range.to.ch, v: p.range.to.v } }));
      entries.push({ reading, optionIdx, option, tabs, span: contiguousSpan(tabs, ctx.db) });
    });
  }
  ix = { entries };
  indexCache.set(ctx.catalog, ix);
  return ix;
}

/** The option's tabs as one range, when they are one book and leave no gap (an overlap, a Maftir, is fine). */
function contiguousSpan(tabs: Tab[], db: ReadingsDb): Tab | null {
  if (!tabs.length || tabs.some((t) => t.book !== tabs[0].book)) return null;
  const sorted = [...tabs].sort((a, b) => pos(a.from) - pos(b.from));
  const len = textLen(db, sorted[0].book);
  let end = sorted[0].to;
  for (const t of sorted.slice(1)) {
    const next = end.v < len(end.c) ? { c: end.c, v: end.v + 1 } : { c: end.c + 1, v: 1 };
    if (pos(t.from) > pos(next)) return null;
    if (pos(t.to) > pos(end)) end = t.to;
  }
  return { key: '', book: sorted[0].book, from: sorted[0].from, to: end };
}

const catalogRef = (e: Entry): CatalogRef => ({ kind: 'catalog', reading: e.reading.name, optionIdx: e.optionIdx });
const readingCandidate = (e: Entry, match: ReadingCandidate['match'], at?: string): ReadingCandidate => {
  const ref = catalogRef(e);
  return { kind: 'reading', id: encodeReadingId(ref), ref, label: recentLabel(e.reading, e.option), match, ...(at && { at }) };
};

/** Readings whose text is, holds, or (failing those) overlaps the range: one option per reading, the best of: the whole
 *  option is the range; a tab is; a one-chapter option (Tehillim Chapter 23) holds it; the option or a tab holds it;
 *  overlaps. Best first, then in file order (the parashot before the holidays). */
function readingsFor(book: string, r: Range, ctx: RefContext): ReadingCandidate[] {
  const lo = pos(r.from), hi = pos(r.to);
  const same = (t: Tab) => t.book === book && pos(t.from) === lo && pos(t.to) === hi;
  const holds = (t: Tab) => t.book === book && pos(t.from) <= lo && pos(t.to) >= hi;
  const meets = (t: Tab) => t.book === book && pos(t.from) <= hi && pos(t.to) >= lo;
  const atOf = (e: Entry) => e.tabs.find((t) => t.book === book && pos(t.from) <= lo && pos(t.to) >= lo)?.key ?? e.tabs.find(meets)?.key;
  const best = new Map<string, { e: Entry; rank: number; order: number }>();
  let order = 0;
  for (const e of catalogIndex(ctx).entries) {
    order++;
    const oneChapter = !!e.span && e.span.from.c === e.span.to.c && e.span.from.v === 1 && e.span.to.v === textLen(ctx.db, book)(e.span.to.c);
    const rank = e.span && same(e.span) ? 0 : e.tabs.some(same) ? 1 : oneChapter && holds(e.span!) ? 2
      : (e.span && holds(e.span)) || e.tabs.some(holds) ? 3 : e.tabs.some(meets) ? 4 : -1;
    if (rank < 0) continue;
    const prev = best.get(e.reading.name);
    if (!prev || rank < prev.rank) best.set(e.reading.name, { e, rank, order: prev?.order ?? order });
  }
  return [...best.values()].sort((a, b) => a.rank - b.rank || a.order - b.order)
    .map(({ e, rank }) => readingCandidate(e, rank <= 1 ? 'equals' : rank <= 3 ? 'contains' : 'overlaps', atOf(e)));
}

// ---- reading names

/** A spelling-insensitive key for a transliterated word: apostrophes and vowels gone, ch/kh -> h, tz/ts/z -> Z, sh -> S,
 *  c/q/ck -> k, w -> v, ph -> f, th -> t, a final s -> t (Ashkenazi tav), a final h gone, doubled letters single.
 *  "Mikeitz" = "Miketz", "B'reisheet" = "Bereshit" = "Bereishis", "Chanukah" = "Hanukkah". */
export function skeleton(word: string, ashkenazi = false, vowels = false): string {
  let w = word.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
  if (/^\d+$/.test(w) || !w) return w;
  w = w.replace(/t[sz]|z/g, 'Z').replace(/sh/g, 'S').replace(/[ck]h/g, 'h').replace(/ph/g, 'f').replace(/th/g, 't')
    .replace(/ck|c|q/g, 'k').replace(/w/g, 'v').replace(/x/g, 'ks');
  if (ashkenazi) w = w.replace(/s/g, 't');
  else w = w.replace(/s$/, 't');
  w = w.replace(/[aeiou]+/g, vowels ? 'V' : '').replace(/(.)\1+/g, '$1').replace(/(.)h$/, '$1');
  return w.replace(/(.)\1+/g, '$1');
}

const ORDINAL: Readonly<Record<string, string>> = {
  first: '1', second: '2', third: '3', fourth: '4', fifth: '5', sixth: '6', seventh: '7', eighth: '8',
  one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8',
  '1st': '1', '2nd': '2', '3rd': '3', '4th': '4', '5th': '5', '6th': '6', '7th': '7', '8th': '8',
};
const NAME_FILLER = new Set(['parashat', 'parshat', 'parashas', 'parshas', 'parasha', 'parsha', 'parashah', 'parshah', 'sedra',
  'sidra', 'sedrah', 'the', 'of', 'for', 'megillat', 'megilat', 'megillas', 'torah', 'reading']);
const words = (s: string): string[] => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
  .replace(/[’‘'`ʼ]/g, 'e').split(/[^a-z0-9]+/).filter((w) => w && !NAME_FILLER.has(w)).map((w) => ORDINAL[w] ?? w);

type Doc = { e: Entry; level: 0 | 1 };
const wordsMemo = new Map<string, string[]>();
const wordsOf = (name: string): string[] => {
  let w = wordsMemo.get(name);
  if (!w) wordsMemo.set(name, (w = words(name)));
  return w;
};
const keyMemo = new Map<string, W>();
function wordKey(raw: string, ashkenazi: boolean): W {
  const k = (ashkenazi ? '1' : '0') + raw;
  let w = keyMemo.get(k);
  if (!w) keyMemo.set(k, (w = { raw, sk: skeleton(raw, ashkenazi), vp: skeleton(raw, ashkenazi, true) }));
  return w;
}

function nameCandidates(input: string, ctx: RefContext): ReadingCandidate[] {
  const q = words(input);
  if (!q.length) return [];
  for (const ashkenazi of [false, true]) {
    const sk = (ws: string[]): W[] => ws.map((raw) => wordKey(raw, ashkenazi));
    const qs = sk(q).filter((w) => w.sk);
    if (!qs.length) return [];
    const hits: Array<{ d: Doc; extra: number; order: number }> = [];
    const seen = new Set<SedrotReading>();
    let order = 0;
    for (const e of catalogIndex(ctx).entries) {
      order++;
      // A reading name's parenthesis is another name for it ("Megillat Shir HaShirim (Song of Songs)"): its words
      // match but are not counted as left over.
      const paren = /\(([^)]*)\)/.exec(e.reading.name)?.[1] ?? '';
      const rw = [...sk(wordsOf(e.reading.name.replace(/\([^)]*\)/g, ' '))), ...sk(wordsOf(paren)).map((w) => ({ ...w, alt: true }))];
      if (!seen.has(e.reading)) {
        seen.add(e.reading);
        const extra = score(qs, rw);
        if (extra !== null) hits.push({ d: { e, level: 0 }, extra, order });
      }
      if (hits.some((h) => h.d.level === 0 && h.d.e.reading === e.reading)) continue;
      const ow = [...rw, ...sk(wordsOf(e.option.name))];
      const extra = score(qs, ow);
      if (extra !== null) hits.push({ d: { e, level: 1 }, extra, order });
    }
    if (!hits.length) continue;
    hits.sort((a, b) => a.extra - b.extra || a.d.level - b.d.level || a.order - b.order);
    return hits.slice(0, MAX_NAME_MATCHES).map((h) => readingCandidate(h.d.e, 'name'));
  }
  return [];
}

/** raw: the word; sk: its skeleton; vp: the skeleton with its vowels kept as V, which a short skeleton must match too
 *  ("hello" is not "Chol", "hl" both); alt: an alternative name's word, never left over. */
type W = { raw: string; sk: string; vp: string; alt?: boolean };
/** The number of distinct words of the document the query leaves unmatched (a repeat of a matched word is matched), or
 *  null when a query word matches none. The last query word may be a beginning (typing in progress). */
function score(q: W[], doc: W[]): number | null {
  const used = new Set<number>();
  for (let i = 0; i < q.length; i++) {
    const last = i === q.length - 1;
    let j = doc.findIndex((d, k) => !used.has(k) && d.sk === q[i].sk && (d.sk.length > 2 || d.vp === q[i].vp));
    if (j < 0 && last && q[i].raw.length >= 3 && !/^\d+$/.test(q[i].raw)) j = doc.findIndex((d, k) => !used.has(k) && d.raw.startsWith(q[i].raw));
    if (j < 0) return null;
    used.add(j);
  }
  const matched = new Set([...used].map((k) => doc[k].sk));
  return new Set(doc.filter((d, k) => d.sk && !d.alt && !used.has(k) && !matched.has(d.sk)).map((d) => d.sk)).size;
}

function dedupe(cs: Candidate[]): Candidate[] {
  const seen = new Set<string>();
  return cs.filter((c) => !seen.has(c.kind + c.id) && !!seen.add(c.kind + c.id));
}

