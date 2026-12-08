// One exercise line → the rows the panel draws, the staff, and the chant Play sends: the same engine as the reader
// (core/speak playCall → the speak-string generator → the original DECtalk), in the melody style chosen for the
// lesson's TYPE. Each phrase of the line is one part of the call (its own closing flags: ]S END_OF_ALIYAH, ]B END_OF_BOOK).
import type { ReadingRow } from '../../core/readings';
import type { Style } from '../../core/melody/tropedef';
import type { VerseRef } from '../../core/melody/units';
import { CAPTURE_207, speakReading, type SpeakOpts } from '../../core/speak/generate';
import { playCall } from '../../core/speak/playFrom';
import { melodyOptsFor } from '../../core/melody/styles';
import { staffItems, staffSpelling, type StaffItem } from '../../core/staff/model';
import { translitLyrics } from '../../core/staff/translit';
import { hebrewLyrics } from '../../core/staff/hebrewLyrics';
import { BARRED_TYPES, type Bar, type StaffDecor } from '../../core/staff/decor';
import type { LyricFn } from '../../core/staff/model';
import { exerciseBook, expandNames, phraseRows, phrases, type Phrase } from '../../core/tutor/exercises';
import type { HebNames } from '../../core/tutor/hebNames';
import { chantNotes } from '../instrSchedule';
import type { Chant, ChantWord } from '../chant';

/** `verse`: the lesson's verse (training.ts lessonVerse), whose MELODY-kind passages sing the exercise (golden b13-5). */
export type Prepared = { phrases: Phrase[]; rows: ReadingRow[]; verse?: { book: string; chapter: number; verse: number } };

/** The line with its trope names spelled in `tradition`, split into phrases and rows; `verse` the lesson's verse. */
export function prepareLine(line: string, heb: HebNames, tradition: string, type: string,
  verse?: { book: string; chapter: number; verse: number } | null): Prepared {
  const ps = phrases(expandNames(line, (n) => heb.hebValue(tradition, n)));
  return { phrases: ps, rows: phraseRows(ps, exerciseBook(type)), ...(verse ? { verse } : {}) };
}
const passageVerse = (p: Prepared) => (p.verse ? { passageVerse: p.verse } : {});

/** Each phrase ends as a verse, unless no `P?` closes it (Phrase.open). The rows are verses 1..n (phraseRows). */
const phraseEnds = (p: Prepared) => (r: VerseRef) => !p.phrases[r.verse - 1]?.open;
/** A phrase's closing flags. R-TUTOR-EOB-EOC: a `]B` phrase ends its chapter as well as its book (a book's last verse is
 *  its chapter's last), so it also sings the style's END_OF_CHAPTER contexts. Only the megillot styles have any
 *  (tropedef megillot.xml); Torah, Haftarah and Tehillim styles have none, so their `]B` phrases are unchanged.
 *  Reference b43b 2b (2-est-eoc-staff-*.png): the Esther tutor's End of Chapter phrases (M13B, each `]B`) sing TIPCHA
 *  END_OF_CHAPTER, `tip- cha` E5 E5 then the long melisma down to a quarter E4, not the DEFAULT/SOF_PASUK `B B E`. */
const closing = (ph: Phrase) => ({ endOfAliyah: ph.endOfAliyah, endOfBook: ph.endOfBook, ...(ph.endOfBook && { endOfChapter: true }) });
const parts = (p: Prepared) => p.rows.map((r, i) => ({ rows: [r], ...closing(p.phrases[i]) }));

/** The staff: the events of the chant at the default rests (as the reader's staff), all phrases as one staff, at the
 *  style's PITCHBEND (as the reader's).
 *  `hebrew`: "Use Hebrew under music" (b8 4: the tutor's staff follows it, H18Sb / H18P in Hebrew). */
export function exerciseStaff(p: Prepared, style: Style, type: string, hebrew = false): StaffItem[] {
  const sp = speakReading(parts(p), style, melodyOptsFor({ ...CAPTURE_207, phraseEnds: phraseEnds(p), ...passageVerse(p) }, type));
  // R-STAFF-BEND as the reader's staff: written at the style's PITCHBEND, spelled with flats (shots/b13/5: Es18B's
  // first note, `d` at +4, is G♭4; then `b-` D5, `f` A4), or as its PREFER_FLATS says (staffSpelling)
  return staffItems(sp.events, p.rows, hebrew ? hebrewLyrics(p.rows) : firstCapOnly(translitLyrics(p.rows)), undefined, staffSpelling(style));
}

/** Only the exercise's first syllable is capitalised: the phrases are not verses (reference b40 4c, 4c-tut-teh-staff.png:
 *  "Gal-gal …", then "y'-shu-ot", "mei-ri", "tzi-nor"). translitLyrics capitalises nothing but a row's first syllable. */
const firstCapOnly = (f: LyricFn): LyricFn => (r, w, s) => {
  const t = f(r, w, s);
  return r > 0 && s === 0 ? t.charAt(0).toLowerCase() + t.slice(1) : t;
};

/** The tutor staff's decorations: no verse labels; the double bar after the last item (reference b40 4a/4b/4c; b43 6, the
 *  Torah tutor's 16B: a dotted quarter rest, then at once a thin-thin double bar). R-TUTOR-BARS: a single bar between
 *  phrases (after the phrase's closing rest, before the next phrase's first item) only in a lesson whose TYPE's reader
 *  staff is barred (BARRED_TYPES, core/staff/decor.ts). The Tehillim tutor draws one (b40 4c-tut-teh-staff.png); the
 *  Torah tutor does not (b43 6-eob-p2-staff-*.png: three End of Book phrases, each "suk" + its dotted quarter rest, then
 *  the next phrase on the same line with no bar), nor do the Haftarah and Esther tutors (b43b 1-segol-staff-*.png,
 *  2-est-segol-staff-*.png, 2-est-eoc-staff-*.png: three phrases each, no bar between them, the double bar at the end). */
export function tutorDecor(items: StaffItem[], type: string): StaffDecor {
  const bars = new Map<number, Bar>();
  if (BARRED_TYPES.has(type)) items.forEach((it, i) => { if (i > 0 && it.verse !== items[i - 1].verse) bars.set(i, 'single'); });
  return { bars, end: 'double', marker: null, labels: false };
}

/** What Play sends. A sung word is { verse: phrase index, word }: the panel's word keys and the staff's rows. */
export function exerciseChant(p: Prepared, style: Style, type: string, opts: Partial<SpeakOpts>): Chant {
  const c = playCall(p.rows.map((r) => [r]), null, style, { ...melodyOptsFor({ ...CAPTURE_207 }, type), ...opts, phraseEnds: phraseEnds(p), ...passageVerse(p) },
    (i) => closing(p.phrases[i]));
  const marks = new Map<number, ChantWord>();
  c.at.forEach((a, i) => marks.set(i, { verse: a.part, word: a.word }));
  return { text: c.text, marks, notes: chantNotes(c.events) };
}
