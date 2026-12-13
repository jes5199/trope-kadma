// Custom readings (M11): user-defined verse ranges, saved by name and opened like any reading. Pure.
//
// Observed in the original (reference msg 50622, shots/m553c/c01…c35, its save file custom-sedrot-final.xml):
//   - four types (radios "Custom reading type"): Torah, Haftarah, Megillah, High Holidays Torah;
//   - Torah and High Holidays Torah have the slots Rishon … Shvii and Maftir; Haftarah has Reading 1–6, Megillah 1–2;
//   - each slot is a range written as in sedrot.xml, `GEN1:1-1:5`, `NUM6:22-7:2` (c09, c19, c35);
//   - the save file is `<READINGS><READING NAME=".." TYPE="Torah" WRAPPED="TRUE" KOHEN=".." …/></READINGS>` with the
//     slot attributes of sedrot.xml (KOHEN LEVI SHLISHI REVII CHAMISHI SHISHI SHVII MAFTIR, R1…R6), empty slots left
//     out, readings in the order they were first saved (the file has Reference Torah 1, Reference Torah full, Reference Haftarah);
//   - the name list shows them sorted by name, every type mixed (c15, c28).
//   - TYPE/WRAPPED per type (the regenerated save file, reference msg 50632): Torah "Torah"/TRUE, Haftarah "Haftarah"/FALSE,
//     Megillah "Reading"/FALSE (R1, R2), High Holidays Torah "HiHoliday"/TRUE (the Torah slot names);
//   - the name list is in plain byte order ("Reference HH" before "Reference Haftarah").
import { parseXml } from '../xml';
import { BOOK_CODES, looksLikeRange, parseRange, expandRange, type VerseRange } from '../catalog/range';
import { parseSedrot, type SedrotReading } from '../catalog/sedrot';
import type { ReadingsDb } from '../readings';

export type CustomTypeId = 'torah' | 'haftarah' | 'megillah' | 'hh-torah';
export type Slot = { key: string; label: string };
export type CustomBook = { code: string; label: string };
export type CustomType = {
  id: CustomTypeId;
  /** the radio's label */ label: string;
  /** the save file's TYPE and WRAPPED */ xmlType: string; wrapped: boolean;
  slots: readonly Slot[];
  /** the Edit panel's "Select book" list, in the original's order */ books: readonly CustomBook[];
};

const ALIYOT: readonly Slot[] = [
  { key: 'KOHEN', label: 'Rishon' }, { key: 'LEVI', label: 'Sheini' }, { key: 'SHLISHI', label: 'Shlishi' },
  { key: 'REVII', label: "R'vi'i" }, { key: 'CHAMISHI', label: 'Chamishi' }, { key: 'SHISHI', label: 'Shishi' },
  { key: 'SHVII', label: 'Shvii' }, { key: 'MAFTIR', label: 'Maftir' },
];
const readings = (n: number): Slot[] => Array.from({ length: n }, (_, i) => ({ key: `R${i + 1}`, label: `Reading ${i + 1}` }));
const b = (code: string, label: string): CustomBook => ({ code, label });

/** The four types, in the radios' order (c01). Book lists: c05 (Torah), c27-hh-books (HH: no Exodus, that order),
 *  c22 (Haftarah: 19 books, alphabetical as the original spells them), c27-meg-books (Megillah). */
export const CUSTOM_TYPES: readonly CustomType[] = [
  { id: 'torah', label: 'Torah', xmlType: 'Torah', wrapped: true, slots: ALIYOT,
    books: [b('GEN', 'Genesis'), b('EXO', 'Exodus'), b('LEV', 'Leviticus'), b('NUM', 'Numbers'), b('DEU', 'Deuteronomy')] },
  { id: 'haftarah', label: 'Haftarah', xmlType: 'Haftarah', wrapped: false, slots: readings(6),
    books: [b('1KI', '1 Kings'), b('1SA', '1 Samuel'), b('2KI', '2 Kings'), b('2SA', '2 Samuel'), b('AMO', 'Amos'),
      b('EZE', 'Ezekiel'), b('HAB', 'Habakkuk'), b('HOS', 'Hosea'), b('ISA', 'Isaiah'), b('JER', 'Jeremiah'), b('JOE', 'Joel'),
      b('JON', 'Jonah'), b('JOS', 'Joshua'), b('JUD', 'Judges'), b('MAL', 'Malachi'), b('MIC', 'Micah'), b('NEH', 'Nechemiah'),
      b('OBA', 'Obadiah'), b('ZEC', 'Zechariah')] },
  { id: 'megillah', label: 'Megillah', xmlType: 'Reading', wrapped: false, slots: readings(2),
    books: [b('EST', 'Esther'), b('LAM', 'Lamentations (Eichah)'), b('QOH', 'Koheles (Ecclesiastes)'), b('RUT', 'Ruth'),
      b('SOS', 'Song of Songs (Shir HaShirim)')] },
  { id: 'hh-torah', label: 'High Holidays Torah', xmlType: 'HiHoliday', wrapped: true, slots: ALIYOT,
    books: [b('GEN', 'Genesis'), b('NUM', 'Numbers'), b('LEV', 'Leviticus'), b('DEU', 'Deuteronomy')] },
];
export const customType = (id: CustomTypeId): CustomType => CUSTOM_TYPES.find((t) => t.id === id)!;
export const isCustomTypeId = (s: unknown): s is CustomTypeId => CUSTOM_TYPES.some((t) => t.id === s);

/** One custom reading: `slots[key]` is a range as the save file writes it (`GEN1:1-1:5`); an empty slot is absent. */
export type CustomReading = { name: string; type: CustomTypeId; slots: Record<string, string> };

/** At most this many custom readings are kept (save and import refuse a new one past it). */
export const MAX_READINGS = 64;
/** A name is 1–64 characters, no control characters, not only spaces. */
export const MAX_NAME = 64;
export function nameProblem(name: string): string | null {
  if (!name.trim()) return 'The name is empty.';
  if (name.length > MAX_NAME) return `The name is longer than ${MAX_NAME} characters.`;
  if (/[\u0000-\u001f\u007f]/.test(name)) return 'The name holds a control character.';
  // XML 1.0 Char only (the save file must parse back): no lone surrogate, no U+FFFE/U+FFFF.
  if (/[^\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/u.test(name)) return 'The name holds a character that cannot be stored.';
  return null;
}

// ---- the slot's text and the Edit panel's lists

const pad2 = (n: number) => String(n).padStart(2, '0');
export { pad2 };
/** The slot's text after Set: `GEN1:1-1:5`, or `NUM6:22-7:2` across chapters (c09, c19). */
export const slotText = (code: string, fc: number, fv: number, tc: number, tv: number): string => `${code}${fc}:${fv}-${tc}:${tv}`;

const idOf = (code: string): string | undefined => BOOK_CODES[code];

/** Chapters per book code that a type's lists are limited to (High Holidays Torah: HH_CHAPTERS); a book not
 *  in it is not limited. */
export type ChapterLimit = Readonly<Record<string, readonly number[]>>;

/** Starting chapters: the book's chapters that have text in readings.jsonl (Haftarah books hold only the haftarah
 *  chapters: Isaiah 01 06 07 09 … 66 as c25 shows), within `limit` when given. */
export function chapterList(db: ReadingsDb, code: string, limit?: ChapterLimit): number[] {
  const id = idOf(code);
  const all = id ? db.chapters(id) : [];
  const only = limit?.[code];
  return only ? all.filter((c) => only.includes(c)) : all;
}

/**
 * High Holidays Torah: the Starting/To chapter lists offer only these chapters (observed, reference msgs 50632, 50639:
 * shots/m553c/c41 Genesis, c50 and c51 Numbers, Leviticus, Deuteronomy). An explicit table: sedrot.xml's High Holiday
 * readings reach Genesis 01 02 21 22 50 only, not 03 04 18. The verse lists stay whole chapters (Gen 18: 01–33).
 */
export const HH_CHAPTERS: ChapterLimit = { GEN: [1, 2, 3, 4, 18, 21, 22, 50], NUM: [29], LEV: [16, 19], DEU: [29, 30] };
/** R-CUSTOM-READ-CHAPTER's switch (tests turn it off for their reds). */
export const READ_CHAPTER = { on: true };
/**
 * R-CUSTOM-READ-CHAPTER (tt-l1x3): the chapters any reading in sedrot.xml reads, per book code. A chapter with text
 * that no reading reads is not offered. The original's Haftarah lists (reference b112: 2 Kings, Isaiah; b118a: Jeremiah
 * 01 02 03 04 07 08 09 16 17 31 32 33 34 46) leave out Jeremiah 48, whose only rows are a stray two-word fragment
 * (idx 6359, Jer 48:8 = the last two words of Eze 45:23) and the book block's empty end row. Its reach: Jeremiah 48,
 * Ezekiel 47 (idx 3735, the tail of Isa 55:3 and more) and Judges 15 (idx 6640), the same shape; every Torah, megillah
 * and Tehillim chapter is read, so no other list changes. The reference confirmed Ezekiel (01 … 46, no 47) and Judges
 * (04 05 11 13) after (tt-l1x3). Hosea 01 (listed by the original, no text here) stays the
 * known difference R-CUSTOM-HOS1.
 */
export function readChapters(catalog: readonly SedrotReading[]): ChapterLimit {
  const codeOf = new Map(Object.entries(BOOK_CODES).map(([c, id]) => [id, c]));
  const out: Record<string, Set<number>> = {};
  for (const r of catalog) for (const o of r.options) for (const p of o.parts) {
    const code = codeOf.get(p.range.book);
    if (!code) continue;
    const set = (out[code] ??= new Set());
    for (let c = p.range.from.ch; c <= p.range.to.ch; c++) set.add(c);
  }
  return Object.fromEntries(Object.entries(out).map(([c, s]) => [c, [...s].sort((a, b) => a - b)]));
}
/** The chapter limit of a type's lists: High Holidays Torah's observed table, else the chapters some reading reads
 *  (`read`, from readChapters; R-CUSTOM-READ-CHAPTER). */
export const chapterLimit = (type: CustomTypeId, read?: ChapterLimit): ChapterLimit | undefined =>
  type === 'hh-torah' ? HH_CHAPTERS : READ_CHAPTER.on ? read : undefined;
/** The verses of a chapter that have text. */
export function verseList(db: ReadingsDb, code: string, ch: number): number[] {
  const id = idOf(code);
  return id ? db.chapterVerses(id, ch).map((r) => r.verse) : [];
}
/** "To chapter": from the starting chapter on (c07). */
export const toChapterList = (db: ReadingsDb, code: string, fromCh: number, limit?: ChapterLimit): number[] => chapterList(db, code, limit).filter((c) => c >= fromCh);
/** "To verse": in the starting chapter from the starting verse on, in a later chapter from its first verse (c07, c10):
 *  no backwards range can be picked. */
export const toVerseList = (db: ReadingsDb, code: string, fromCh: number, fromV: number, toCh: number): number[] =>
  verseList(db, code, toCh).filter((v) => toCh !== fromCh || v >= fromV);

/** Verses per slot and per reading (OURS, docs/CUSTOM-READINGS.md). Measured from the data: the longest aliyah is 72
 *  verses (Mattot+Masei R'vi'i), the longest haftarah 52, a whole Kohelet 222 (a megillah slot may hold a book), the
 *  longest Torah reading 247 (Mattot+Masei). The caps are a few times those. */
export const MAX_SLOT_VERSES = 300;
export const MAX_TOTAL_VERSES = 750;
const slotVerses = (db: ReadingsDb, raw: string): number => { try { return expandRange(parseRange(raw), db).length; } catch { return 0; } };
/** Why the reading's slots together are too long, or null. */
export function totalProblem(db: ReadingsDb, slots: Readonly<Record<string, string>>): string | null {
  const n = Object.values(slots).reduce((a, v) => a + slotVerses(db, v), 0);
  return n > MAX_TOTAL_VERSES ? `The reading has ${n} verses; at most ${MAX_TOTAL_VERSES} are allowed.` : null;
}

/** Why a slot's range is not usable for `type`, or null: shaped like a range, its book in the type's list, both ends
 *  real verses, not backwards (expandRange), at most MAX_SLOT_VERSES verses. */
export function rangeProblem(db: ReadingsDb, type: CustomTypeId, raw: string): string | null {
  if (typeof raw !== 'string' || raw.length > 32 || !/^[0-9]?[A-Z]+\d{1,3}:\d{1,3}-\d{1,3}:\d{1,3}$/.test(raw)) return `"${String(raw).slice(0, 40)}" is not a range like GEN1:1-1:5.`;
  const code = /^[0-9]?[A-Z]+/.exec(raw)![0];
  if (!customType(type).books.some((x) => x.code === code)) return `${code} is not a book of a ${customType(type).label} reading.`;
  let n: number;
  try {
    // Both ends must be real verses: expandRange's clamp of a start past its chapter's end (clampRange, tt-0h6) reads
    // sedrot.xml as the original does; a range the user types here is held to what it says.
    const r = parseRange(raw);
    if (!db.verse(r.book, r.from.ch, r.from.v)) throw new RangeError(`start verse missing: ${r.book} ${r.from.ch}:${r.from.v}`);
    n = expandRange(r, db).length;
  } catch (e) {
    return `${raw}: ${(e as Error).message}`;
  }
  if (n > MAX_SLOT_VERSES) return `${raw} has ${n} verses; at most ${MAX_SLOT_VERSES} are allowed in one slot.`;
  return null;
}

// ---- the save file (the original's schema; localStorage keeps it as text)

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const XML_DECL = '<?xml version="1.0" encoding="UTF-8"?>';

/** The save file, byte for byte as the original writes it (no whitespace between elements; custom-sedrot-final.xml).
 *  UNVERIFIED (R-CUSTOM-ESC): how the original escapes `&`, `<`, `"` in a name (none in the captures). */
export function serializeCustomXml(list: readonly CustomReading[]): string {
  if (!list.length) return `${XML_DECL}<READINGS/>`;
  const one = (r: CustomReading) => {
    const t = customType(r.type);
    const slots = t.slots.filter((s) => r.slots[s.key]).map((s) => ` ${s.key}="${esc(r.slots[s.key])}"`).join('');
    return `<READING NAME="${esc(r.name)}" TYPE="${t.xmlType}" WRAPPED="${t.wrapped ? 'TRUE' : 'FALSE'}"${slots}/>`;
  };
  return `${XML_DECL}<READINGS>${list.map(one).join('')}</READINGS>`;
}

/** Reads a save file. A READING with an unknown TYPE, no usable name or a duplicate name is skipped (and named in
 *  `skipped`); slot attributes the type does not have are dropped. Throws on XML that does not parse. */
export function parseCustomXml(xml: string): { list: CustomReading[]; skipped: string[] } {
  const doc = parseXml(xml);
  const els = doc.getElementsByTagName('READING');
  const list: CustomReading[] = [], skipped: string[] = [];
  for (let i = 0; i < els.length; i++) {
    const el = els[i];
    const name = el.getAttribute('NAME') ?? '';
    const xt = el.getAttribute('TYPE') ?? '';
    const t = CUSTOM_TYPES.find((c) => c.xmlType === xt);
    if (!t || nameProblem(name) || list.some((r) => r.name === name)) { skipped.push(name || `(reading ${i + 1})`); continue; }
    const slots: Record<string, string> = {};
    for (const s of t.slots) {
      const v = el.getAttribute(s.key);
      if (v && looksLikeRange(v)) slots[s.key] = v;
    }
    list.push({ name, type: t.id, slots });
  }
  return { list, skipped };
}

/** Save (insert or replace by name). A new name goes last, as the original's file does. */
export function upsert(list: readonly CustomReading[], r: CustomReading): CustomReading[] {
  const i = list.findIndex((x) => x.name === r.name);
  return i < 0 ? [...list, r] : list.map((x, k) => (k === i ? r : x));
}
export const removeNamed = (list: readonly CustomReading[], name: string): CustomReading[] => list.filter((x) => x.name !== name);
/** The name list: every type mixed (c28), in plain byte order (reference msg 50632: "Reference HH" before "Reference Haftarah"):
 *  compared as UTF-8 bytes, which for these names is code-point order. */
export const sortedNames = (list: readonly CustomReading[]): string[] => {
  const enc = new TextEncoder();
  const cmp = (a: string, z: string) => {
    const x = enc.encode(a), y = enc.encode(z);
    for (let i = 0; i < Math.min(x.length, y.length); i++) if (x[i] !== y[i]) return x[i] - y[i];
    return x.length - y.length;
  };
  return list.map((r) => r.name).sort(cmp);
};

// ---- opening one: a SedrotReading the reader shows like any other

/** A custom reading's catalogue name (the address `#custom%3A<name>/0/<slot>`): never a sedrot.xml name. */
export const CUSTOM_PREFIX = 'custom:';
export const isCustomName = (readingName: string): boolean => readingName.startsWith(CUSTOM_PREFIX);

/** R-CUSTOM-UNSAVED-TITLE (reference b64, b64-*-opened.png): a reading opened from the form with no name typed (the name
 *  box still at its placeholder, nothing saved) is titled "Customized reading" (ours said "Custom reading" before). */
export const UNSAVED_TITLE = 'Customized reading';
/** The reading the form opens: its name trimmed, or UNSAVED_TITLE when empty. */
export const openedName = (r: CustomReading): CustomReading => ({ ...r, name: r.name.trim() || UNSAVED_TITLE });

/** The reading TYPE (sedrot.xml's, so melody style and closing rules apply) a custom reading plays as. A Megillah
 *  plays in its first slot's book's type (UNVERIFIED: the original's choice for a custom megillah is not captured). */
export function optionType(r: CustomReading): string {
  if (r.type === 'torah') return 'Torah';
  if (r.type === 'hh-torah') return 'HiHoliday';
  if (r.type === 'haftarah') return 'Haftarah';
  const first = customType(r.type).slots.map((s) => r.slots[s.key]).find(Boolean) ?? '';
  const code = /^[0-9]?[A-Z]+/.exec(first)?.[0];
  return code === 'EST' ? 'Esther' : code === 'LAM' ? 'Eichah' : 'Ruth-Koheles-ShirHashirim';
}

/**
 * The catalogue entries for the custom readings: one READING each (name CUSTOM_PREFIX + name, `title` the custom
 * name: c20 shows "Reference Torah full" alone), one option whose parts are the set slots in slot order. Built through
 * parseSedrot itself, so the tabs, labels and ranges are the same code path as sedrot.xml's. A reading with no
 * usable slot is left out.
 */
export function customCatalog(list: readonly CustomReading[], db?: ReadingsDb): SedrotReading[] {
  const out: SedrotReading[] = [];
  for (const r of list) {
    const t = customType(r.type);
    const slots = t.slots.filter((s) => r.slots[s.key] && (!db || !rangeProblem(db, r.type, r.slots[s.key])));
    if (!slots.length) continue;
    const attrs = slots.map((s) => ` ${s.key}="${esc(r.slots[s.key])}"`).join('');
    const xml = `<READINGS><READING NAME="${esc(CUSTOM_PREFIX + r.name)}"><OPTION TYPE="${optionType(r)}" NAME="" WRAPPED="${t.wrapped ? 'TRUE' : 'FALSE'}"${attrs}/></READING></READINGS>`;
    try {
      const [reading] = parseSedrot(xml);
      out.push({ ...reading, title: r.name });
    } catch { /* a range parseSedrot refuses: not openable */ }
  }
  return out;
}

/** Range text of a slot for the reader's tab, e.g. for tests: the slot's VerseRange. */
export const slotRange = (raw: string): VerseRange => parseRange(raw);

// ---- Play

/**
 * What Play chants on a custom reading (golden m553c-custom-*, reference msg 50622): ONE call of every tab from the first,
 * the shown tab and the ticked ones (with all ticked, Rishon … Shvii AND Maftir: 54,602 B, marks 0–1405), started at
 * the shown tab, marks not renumbered: on Maftir the same call from Maftir's first mark (8,335 B, marks 1199–1405);
 * on Shishi from Shishi's first mark (m553c-custom-shishi-tab-play.txt, marks 739–1405, reference msg 50632).
 * `from` is the shown tab's index in `parts`.
 * UNVERIFIED (R-CUSTOM-UNTICKED): an unticked tab is left out of the call (none was unticked in the captures).
 */
export function customPlayParts<P extends { key: string }>(tabs: readonly P[], shownKey: string, ticked: Readonly<Record<string, boolean>>): { parts: P[]; from: number } {
  const parts = tabs.filter((t) => t.key === shownKey || (ticked[t.key] ?? true));
  return { parts, from: Math.max(0, parts.findIndex((t) => t.key === shownKey)) };
}
