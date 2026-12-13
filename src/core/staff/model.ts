// Staff model: melody events → the items the staff pane draws. Pure. Plan: docs/superpowers/plans/2026-12-03-m3-staff.md.
import type { MelodyEvent } from '../melody/events';
import type { Style } from '../melody/tropedef';
import type { ReadingRow } from '../readings';

export type Glyph = { base: 'w' | 'h' | 'q' | 'e' | 's' | 't' | 'f'; dots: 0 | 1 };
/** One syllable's trope marks ("Show tropes on English transliteration", translitTropes.ts): the combining characters
 *  (U+0591–05AE, meteg U+05BD) drawn above and below the syllable, in drawing order. */
export type SylMarks = { above: string; below: string };
export type Lyric = { text: string; bold: boolean; hyphenAfter: boolean; marks?: SylMarks };
export type StaffNote = {
  kind: 'note'; ev: number;                 // index into the events = the DECtalk index mark
  verse: number; word: number; syl: number; // verse = index into the rows given; word as ReadingView's
  step: number;                             // diatonic steps from C4 (C4 = 0, D4 = 1, B3 = -1, C5 = 7)
  acc: '#' | 'b' | null; quarter: -1 | 0 | 1;
  /** a natural sign is drawn: the last note on this staff position (step) carried a ♯ or ♭ (tt-ow6) */
  natural?: true;
  glyph: Glyph; slurToNext: boolean;
  lyric: Lyric | null;                      // null on a continuation note
  extender: boolean;                        // the lyric line shows "__" under this (continuation) note
  /** PITCH="" in the tropedef (49 in tropedef.xml, 1 in Tehillim; the engine sings hz 0): drawn as an 'x' head on
   *  the middle line (step = MIDDLE, acc null, quarter 0), marked "unknown pitch". Absent = a real pitch. */
  unknown?: true;
  /** a syllable with no music (a prayer whose file has none, reference b33 4 Kaddish Yatom): its lyric only, no head, stem,
   *  ledger or accidental (prayers/staff.ts prayerStaff) */
  silent?: true;
  /** K2: a syllable the read prefix lent the qere (events.ts NoteEvent.lent): not in the selected qere's box (tt-1vl) */
  lent?: true;
};
export type StaffRest = { kind: 'rest'; ev: number; verse: number; afterWord: number; glyph: Glyph };
export type StaffItem = StaffNote | StaffRest;
export type LyricFn = (rowIndex: number, word: number, syl: number) => string;
export type MarkFn = (rowIndex: number, word: number, syl: number) => SylMarks | null;
/** A verse's label slot ("1:1"), drawn before the verse's first item. */
export type VerseStart = { verse: number; label: string };

/** Where a note of unknown pitch (PITCH="") is drawn: the middle line, B4. */
export const UNKNOWN_STEP = 6;

/** A pitch as the staff spells it. */
export type StaffPitch = { step: number; acc: '#' | 'b' | null; quarter: -1 | 0 | 1 };

const LETTER_STEP: Readonly<Record<string, number>> = {
  c: 0, d: 1, e: 2, f: 3, g: 4, a: 5, b: 6, // octave 4
  C: 7, D: 8, E: 9, F: 10, G: 11, A: 12, B: 13, // octave 5
  '3': -7, '4': -6, '5': -5, '6': -4, '7': -3, '1': -2, '2': -1, // octave 3: C3 D3 E3 F3 G3 A3 B3
};

/**
 * A tropedef PITCH token → staff step, accidental and quarter-tone direction. Same grammar as pitchNumber
 * (melody/pitch.ts): letter/numeral, optional `#` / `-` (or `b` after an uppercase letter), optional quarter-tone
 * suffix (`/` `,` down, `x` `+` up, `%` none). Throws on anything else ("", "False"): never a silent wrong note.
 * `bend` (R-STAFF-BEND, tt-ow6): the style's PITCHBEND in semitones. The original writes the staff at the bent pitch,
 * spelled with flats (C D♭ D E♭ E F G♭ G A♭ A B♭ B): Isa 54:1 "Ro" token `a` at -7 is D4, `D-` is G♭4, `F` is B♭4
 * (shots/b4/2-noach-haftarah-opening-staff-crop.png); Est 1:2 `d` at +4 is G♭4 (shots/m3d-esther-opening.png). With
 * no bend the token's own spelling is kept, unless `preferFlats` (staffSpelling: PREFER_FLATS="TRUE" or absent, reference
 * b28 2): then a sharp token is spelled as a flat (`g#` → A♭4).
 * `preferSharps` (PREFER_FLATS="FALSE"): every altered note is spelled as a sharp, a flat token too. Reference b40 3
 * (3a-sos-1_1-rosowsky-staff.png, 3b-koh-…): "Ashkenazic - Rosowsky/JTS" (PITCHBEND 0, PREFER_FLATS="FALSE") draws its
 * `a-` as G♯4 ("kot", "he", "mar", "ne": F♯4 A4 G♯4 A4, the A4 after it with no natural), its `f#` `c#` as written.
 * No key signature on any staff seen.
 */
export function staffPitch(token: string, bend = 0, preferFlats = false, preferSharps = false): StaffPitch {
  const m = /^([A-Ga-g1-7])([#-]|(?<=[A-G])b)?([/,x+%])?$/.exec(token);
  if (!m) throw new Error(`staff: PITCH ${JSON.stringify(token)} is not a note`);
  const acc = m[2] === '#' ? '#' : m[2] ? 'b' : null;
  const q = m[3];
  const quarter = q === '/' || q === ',' ? -1 : q === 'x' || q === '+' ? 1 : 0;
  const step = LETTER_STEP[m[1]];
  // PREFER_FLATS="TRUE" or absent (DATA-COVERAGE #11, reference b28 2): a sharp token goes the bent path below at +0, so it
  // is spelled as the flat of its pitch (D# → E♭). The bend path spells with flats already.
  if (!bend && !(preferFlats && acc === '#') && !(preferSharps && acc === 'b')) return { step, acc, quarter };
  const oct = Math.floor(step / 7), deg = step - 7 * oct;
  const midi = 60 + 12 * oct + SEMI[deg] + (acc === '#' ? 1 : acc === 'b' ? -1 : 0) + bend;
  const o = Math.floor((midi - 60) / 12), pc = midi - 60 - 12 * o;
  if (preferSharps) {
    // UNVERIFIED with a bend: every PREFER_FLATS="FALSE" style has PITCHBEND 0
    const [d, sharp] = SHARP_SPELLING[pc];
    return { step: 7 * o + d, acc: sharp ? '#' : null, quarter };
  }
  const [d, flat] = FLAT_SPELLING[pc];
  // R-QUARTER-SPELL (reference b55 item 9, gen1/g55-gen1-halab-staff0.png): a quarter tone DOWN that the bend puts on an
  // altered note is drawn as the natural a quarter tone below it, with the half sharp. Torah "Sephardic - Syrian - Halab
  // (Aleppo)" (PITCHBEND 4): its `e/` is A♭4 a quarter down = G4 + a quarter, drawn as a G4 head with the half sharp
  // (Gen 1:1 "B'- rei-", "him __", "eit"; 1:2 "retz"), never A♭ with an arrow; its `d` is G♭4 (flat), and `fx` (A4 up) is
  // A4 with the half sharp (1:2 "a-"), as R-QUARTER-ACC. UNVERIFIED: a quarter down on a natural (no bend puts one there
  // in the data) and a quarter up on an altered note (A♭ up: none in the data's bent styles either).
  if (flat && quarter === -1) return { step: 7 * o + d - 1, acc: null, quarter: 1 };
  return { step: 7 * o + d, acc: flat ? 'b' : null, quarter };
}
const SEMI = [0, 2, 4, 5, 7, 9, 11];
/** pitch class → [diatonic degree, flat]: C D♭ D E♭ E F G♭ G A♭ A B♭ B */
const FLAT_SPELLING: ReadonlyArray<[number, boolean]> = [
  [0, false], [1, true], [1, false], [2, true], [2, false], [3, false], [4, true], [4, false], [5, true], [5, false], [6, true], [6, false],
];
/** pitch class → [diatonic degree, sharp]: C C♯ D D♯ E F F♯ G G♯ A A♯ B */
const SHARP_SPELLING: ReadonlyArray<[number, boolean]> = [
  [0, false], [0, true], [1, false], [1, true], [2, false], [3, false], [3, true], [4, false], [4, true], [5, false], [5, true], [6, false],
];

/** How a style's staff spells its pitches: its PITCHBEND, and its PREFER_FLATS flag. FALSE: sharps (reference b40 3);
 *  TRUE or absent: flats, a sharp token too (reference b28 2: N.Schwartz High Holy Days high key, TRUE, draws its D# as
 *  E♭5; Torah Common Melody, no flag, draws its g# as A♭4, shots/b28/2-*; Eichah Rosen/JTS, no flag, draws its d# as
 *  E♭4, reference b32 4). */
export type StaffSpelling = { bend: number; preferFlats: boolean; preferSharps?: boolean };
export const staffSpelling = (style: Pick<Style, 'pitchbend' | 'flags'>): StaffSpelling => {
  const f = (style.flags.PREFER_FLATS ?? '').trim().toUpperCase();
  return { bend: style.pitchbend, preferFlats: f !== 'FALSE', preferSharps: f === 'FALSE' };
};

/**
 * The naturals (tt-ow6): no key signature and no measures, so a ♭/♯ is drawn on every altered note, and a ♮ on a
 * plain note whose staff position last held an altered one, for the rest of the part (systems do not reset it:
 * m3d draws ♮G4 at a system's first note after the G♭4 that ended the system before). Observed on Esther (m3d: rosh
 * G♭4 → k'she ♮G4; sei G♭4 … to G♭4 both flatted) and the haftarah (b4/2: chi G4 G♭4 ♮G4). Applied to every type.
 * The position is the LETTER, in any octave (reference b40 1/2): after E♭5 the next E4 is drawn ♮E4, Shir 1:2 "kei-ni"
 * E♭5 E♭5 → "mi-ya-" A♭4 G♭4 ♮E4 (1-sos-1_1-spiro-staff.png), Kohelet 1:1 "rei" E♭5 → "la-" … ♮E4 and 1:2 "ha-va-lim"
 * E♭5 → "ha-" … ♮E4 (2-koh-1_1-spiro-staff.png).
 */
export function markNaturals(items: StaffItem[]): StaffItem[] {
  const last = new Map<number, boolean>(); // letter (step mod 7, any octave) → its last note was altered
  return items.map((it) => {
    if (it.kind !== 'note' || it.unknown) return it;
    // R-QUARTER-NAT (reference b55 item 9, gen1/g55-gen1-halab-staff0.png): a half sharp is an alteration too: Gen 1:2
    // "v'- ru-" A4 after "a-" A4 with the half sharp is drawn ♮A4 (Torah Halab).
    const altered = it.acc !== null || it.quarter !== 0;
    const letter = ((it.step % 7) + 7) % 7;
    const nat = !altered && last.get(letter) === true;
    last.set(letter, altered);
    if (nat === !!it.natural) return it;
    if (nat) return { ...it, natural: true as const };
    const { natural: _, ...rest } = it;
    return rest;
  });
}

const GLYPH_BASE: Readonly<Record<string, Glyph['base']>> = {
  w: 'w', i: 'w', h: 'h', j: 'h', q: 'q', k: 'q', e: 'e', l: 'e', s: 's', m: 's', t: 't', n: 't', f: 'f', o: 'f',
};

/** A duration letter (`q`, `e.`, `t.`, `K` …) → note-head/flag glyph. Throws on an unknown or empty letter. */
export function glyphOf(letter: string): Glyph {
  const base = GLYPH_BASE[letter.charAt(0).toLowerCase()];
  if (!base || !/^.\.*$/.test(letter)) throw new Error(`staff: duration letter ${JSON.stringify(letter)} has no glyph`);
  return { base, dots: letter.includes('.') ? 1 : 0 };
}

/** Index of the row each event's verse belongs to (the same mapping as ui/chant.ts eventMarks). */
function verseIndex(rows: ReadingRow[]): (e: MelodyEvent, i: number) => number {
  const vi = new Map(rows.map((r, i) => [`${r.chapter}:${r.verse}`, i]));
  return (e, i) => {
    const v = vi.get(`${e.verse.chapter}:${e.verse.verse}`);
    if (v === undefined) throw new Error(`staff: event ${i}: verse ${e.verse.chapter}:${e.verse.verse} is not in the rows`);
    return v;
  };
}

/**
 * Melody events → staff items, one per event, in order (item i has ev = i).
 * - A note's lyric sits on the first note of its syllable (`lyric(row, word, syl)`), bold when the syllable is the
 *   word's stressed one, `hyphenAfter` when a later note sings another syllable of the same word.
 * - `marks` (tropes on the transliteration): the syllable's trope marks ride on its lyric.
 * - `bend`: the style's PITCHBEND (staffPitch), or the event's own `bend` (an Eichah-melody haftarah's aux verses, reference
 *   b32 4: STAFF-AUX-BEND in core/melody/events.ts); the naturals are marked (markNaturals).
 * - A note that continues the previous note's syllable (the previous event `continues`) has no lyric and shows the
 *   extender `__`. `slurToNext` = the event `continues` (melisma).
 */
export function staffItems(events: MelodyEvent[], rows: ReadingRow[], lyric: LyricFn, marks?: MarkFn, spell: number | StaffSpelling = 0): StaffItem[] {
  const { bend, preferFlats, preferSharps = false } = typeof spell === 'number' ? { bend: spell, preferFlats: false } : spell;
  const vOf = verseIndex(rows);
  // last syllable sung per (verse row, word), for hyphenAfter
  const lastSyl = new Map<string, number>();
  events.forEach((e, i) => {
    if (e.kind !== 'note') return;
    const k = `${vOf(e, i)}|${e.word}`;
    lastSyl.set(k, Math.max(lastSyl.get(k) ?? -1, e.syl));
  });
  // R-KETIV-MAQAF-LEAD (reference b111c-1-opened.png, 2Ki 5:18: a note with no lyric, then "a - do - l' - av - d' - cha"): the
  // ketiv's empty note has no hyphen, and every syllable of the word after it has one, the last sung one too (the word is
  // cut before its own last syllable).
  const lyricOf = (verse: number, word: number, syl: number, bold: boolean, cut = false): Lyric => {
    const m = marks?.(verse, word, syl);
    const hyphenAfter = cut ? syl > 0 : (lastSyl.get(`${verse}|${word}`) ?? -1) > syl;
    return { text: lyric(verse, word, syl), bold, hyphenAfter, ...(m ? { marks: m } : {}) };
  };
  const out: StaffItem[] = [];
  events.forEach((e, i) => {
    const verse = vOf(e, i);
    if (e.kind === 'rest') {
      out.push({ kind: 'rest', ev: i, verse, afterWord: e.afterWord, glyph: glyphOf(e.letter) });
      return;
    }
    const prev = events[i - 1];
    const cont = prev?.kind === 'note' && prev.continues;
    if (cont && (prev.word !== e.word || prev.syl !== e.syl || vOf(prev, i - 1) !== verse))
      throw new Error(`staff: event ${i - 1} continues, but event ${i} is another syllable`);
    if (e.continues && events[i + 1]?.kind !== 'note') throw new Error(`staff: event ${i} continues into a non-note`);
    // PITCH="" is the data's "no note here" (hz 0): a visible placeholder, not a failed staff. Anything else that
    // does not parse still throws.
    const unknown = e.pitch === '';
    const { step, acc, quarter } = unknown ? { step: UNKNOWN_STEP, acc: null, quarter: 0 as const } : staffPitch(e.pitch, e.bend ?? bend, preferFlats, preferSharps);
    out.push({
      kind: 'note', ev: i, verse, word: e.word, syl: e.syl, step, acc, quarter, ...(unknown ? { unknown: true as const } : {}), ...(e.lent ? { lent: true as const } : {}),
      glyph: glyphOf(e.letter), slurToNext: e.continues,
      lyric: cont ? null : lyricOf(verse, e.word, e.syl, e.stressed, !!e.ketivLead),
      extender: cont,
    });
  });
  return markNaturals(out);
}

/** The label slot of each verse that has items: "chapter:verse" of its row. */
export function verseStarts(items: StaffItem[], rows: ReadingRow[]): Map<number, VerseStart> {
  const out = new Map<number, VerseStart>(); // item index → label
  const seen = new Set<number>();
  items.forEach((it, i) => {
    if (seen.has(it.verse)) return;
    seen.add(it.verse);
    const r = rows[it.verse];
    out.set(i, { verse: it.verse, label: `${r.chapter}:${r.verse}` });
  });
  return out;
}
