// Export readings (M10, tt-v0n): the track list. Pure.
//
// Observed in the original (reference msg 50706 item 3; shots/m704/m704-3a, -3d; the user guide's iTunesExport-TT6.html):
// - "Add current text" adds the open reading as a tree: the reading ("B'reisheet: Shabbat") → one node per section
//   ("Kohen" …) → one track per verse, labelled "GEN1:1" …, numbered 1, 2, 3 … in the "Track #" column;
//   B'reisheet / Shabbat gives "Exporting 150 tracks" (Kohen … Maftir, 146 verses + Maftir's 4). Empty: "No tracks
//   added for export".
// - Only the sections ticked in Manage sections are added (the guide: "To export only one aliyah, click the checkbox
//   … so that only the aliyot or chapters you want recorded are checked").
// - The guide: set the melody, voice, pitch and speed first; then Add. Here the reading keeps the settings it was
//   added with (style, prefs, ticks), so one export session can mix readings sung differently.
// Our difference (docs/OBSERVED.md, M10 Export): each track becomes a WAV file named "<nn> <reading> <section>
// <verse>"; tracks are numbered across the whole list (UNVERIFIED: the original's numbering past the first reading).
// UNVERIFIED: a folded megillah repeat (Part.again) is not added as its own tracks.
import type { ReadingsDb } from '../core/readings';
import { tabParts, type SedrotOption } from '../core/catalog/sedrot';
import type { Style } from '../core/melody/tropedef';
import { readerChant, type PlaySpan, type ReaderChant } from './readerPlay';
import { sectionRow, type Ticks } from './sections';
import { partRows, type Prefs } from './store';

export type ExportVerse = { verse: number; label: string };
export type ExportSection = { key: string; label: string; verses: ExportVerse[];
  /** b8 2c/2d: the section the selection starts inside (not at its first verse): its tracks are counted and numbered,
   *  but the tree draws no node for it */ hidden?: boolean };
/** Where "Add current text" starts: the selected word's tab (part key) and verse index in it. */
export type ExportFrom = { part: string; verse: number };
/** One "Add current text": a reading with the settings it is sung with. */
/** `auxStyle`: the TYPEAUX TYPE's chosen style (a haftarah sung partly in the Eichah melody), as Play passes it. */
export type ExportReading = { label: string; option: SedrotOption; ticked: Ticks; style: Style; prefs: Prefs; sections: ExportSection[]; auxStyle?: Style | null };
export type Track = { n: number; reading: number; section: string; verse: number; label: string; name: string };

/** A section's node label: the Manage sections row's name ("Kohen", "Ch. 5"). */
const sectionLabel = (label: string) => label.split(': ')[0];

/**
 * The reading `label` (recent.ts recentLabel) with its ticked sections (absent = ticked), each verse a track, from the
 * selected word on (`from`; none: the whole reading). Observed (b8 2a-2d, B'reisheet / Shabbat): fresh, the first word
 * selected → 150 tracks, Kohen GEN1:1 = 1; a word of Gen 1:5 selected → "Exporting 146 tracks" (Gen 1:1-1:4 dropped),
 * no Kohen node in the tree, Levi GEN2:4 = 31 (Kohen's Gen 1:5-2:3 counted as 1-30). b10 2a/2b: Levi's first word
 * (Gen 2:4) → 116 tracks, the tree starts with the Levi node, GEN2:4 = 1. One rule gives all three: tracks run from the
 * selected word's verse; a section begun at its first verse keeps its node, one begun mid-way is counted but has none.
 * UNVERIFIED: that the hidden section's tracks are exported (the original's "Export to iTunes" dies with an
 * OLEException under the reference, b10 2d/2e, so nothing is written; ours renders them).
 */
export function exportReading(db: ReadingsDb, label: string, option: SedrotOption, ticked: Ticks, style: Style, prefs: Prefs,
  from?: ExportFrom | null, auxStyle: Style | null = null): ExportReading | { error: string } {
  const sections: ExportSection[] = [];
  const parts = tabParts(option);
  const at = from ? parts.findIndex((p) => p.key === from.part) : -1;
  for (const [i, p] of parts.entries()) {
    if (i < at || ticked[p.key] === false) continue;
    const r = partRows(p, db);
    if ('error' in r) return r;
    const first = i === at ? Math.max(0, from!.verse) : 0;
    const verses = r.rows.map((row, verse) => ({ verse, label: `${row.book.toUpperCase()}${row.chapter}:${row.verse}` })).slice(first);
    sections.push({ key: p.key, label: sectionLabel(sectionRow(p).label), verses, ...(first > 0 && { hidden: true }) });
  }
  if (!sections.length) return { error: 'No section of this reading is ticked (Manage sections).' };
  return { label, option, ticked: { ...ticked }, style, prefs: { ...prefs }, sections, ...(auxStyle && { auxStyle }) };
}

/** Characters a file name may not hold (Windows' set, the strictest): "B'reisheet: Shabbat" → "B'reisheet - Shabbat",
 *  "GEN1:1" → "GEN1.1". */
export function fileSafe(s: string): string {
  return s.replace(/: /g, ' - ').replace(/:/g, '.').replace(/[\\/*?"<>|\u0000-\u001f]/g, '_').trim();
}

/** "<nn> <reading> <section> <verse>", nn zero-padded to the list's width (at least 2). No extension. */
export function trackName(n: number, total: number, reading: string, section: string, verse: string): string {
  const w = Math.max(2, String(total).length);
  return fileSafe(`${String(n).padStart(w, '0')} ${reading} ${section} ${verse}`);
}

/** Every track of the list, numbered from 1 in list order. */
export function trackList(readings: readonly ExportReading[]): Track[] {
  const total = readings.reduce((a, r) => a + r.sections.reduce((b, s) => b + s.verses.length, 0), 0);
  const out: Track[] = [];
  readings.forEach((r, ri) => {
    for (const s of r.sections) for (const v of s.verses) {
      const n = out.length + 1;
      out.push({ n, reading: ri, section: s.key, verse: v.verse, label: v.label, name: trackName(n, total, r.label, s.label, v.label) });
    }
  });
  return out;
}

/** The line above the table. */
export const tracksStatus = (n: number) => (n ? `Exporting ${n} track${n === 1 ? '' : 's'}` : 'No tracks added for export');

/** The span of one verse: Play's "to end of Verse" from its first word (readerPlay.ts playSpan 'verse'). */
export const verseSpan = (verse: number): PlaySpan => ({ start: { verse, word: 0 }, end: { verse, word: Infinity }, repeat: false });

/** THE track's chant: Play's own path (readerChant: the full call, cut at the verse, marks absolute). */
export function trackChant(db: ReadingsDb, r: ExportReading, t: Track): ReaderChant['chant'] | { error: string } {
  const rc = readerChant(db, r.option, t.section, r.ticked, verseSpan(t.verse), r.style, r.prefs, r.auxStyle ?? null);
  return 'error' in rc ? rc : rc.chant;
}

/** The download's file name (no extension): the reading's, or a generic one for several readings. */
export const exportFileName = (readings: readonly ExportReading[]) =>
  fileSafe(readings.length === 1 ? readings[0].label : 'TropeTrainer export');
