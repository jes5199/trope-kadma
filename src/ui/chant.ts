// What the reader's Play button chants: a reading's rows → one DECtalk string plus a mark → word map. Pure.
//
// THE SWAP POINT is `loadChantSource` at the bottom. It now uses the generator (generatorChant); the golden
// stand-in below is kept for tests and as a cross-check. Original plan text:
//     export const loadChantSource = async (): Promise<ChantSource> => eventChant(<speakString adapter>);
//
// Stand-in: the app's own captured speak() string for B'reisheet (tests/fixtures/golden/dectalk-speak-breisheet-
// rishon-207.txt, Gen 1:1–6:8 + maftir, 207 voice config = voiceAdj 0), cut to the requested verses by
// `[:index mark N]` along its verse segments (src/core/speak/golden.ts). It is loaded lazily with Vite `?raw`
// (a dynamic import, so the ~300 KB string is its own chunk fetched on first Play, never in the main bundle).
// Marks map to words through the melody engine's events, which align one-to-one with golden marks; the
// alignment is CHECKED (kind, ms, hz, melisma) and a range the capture does not reproduce exactly is refused.
import { speakReading, CAPTURE_207, type SpeakOpts } from '../core/speak/generate';
import { playCall, type PartFlags, type PlayStart } from '../core/speak/playFrom';
import { readingFlags } from '../core/speak/sections';
import type { Part } from '../core/catalog/sedrot';
import type { ReadingRow } from '../core/readings';
import type { Style } from '../core/melody/tropedef';
import { melodyFor, type MelodyEvent, type MelodyOpts } from '../core/melody/events';
import { parseSpeak, type Mark } from '../core/speak/parse';
import { verseSegments } from '../core/speak/golden';
import { activeMarkIndex } from '../playground/scheduler';
import { chantNotes, type ChantNote } from './instrSchedule';

/** A sung word: `verse` indexes the rows given to the ChantSource (= ReadingView's verse index), `word` the
 *  verse's space-separated words (= ReadingView's word index). Its ReadingView key is `${verse}.${word}`.
 *  A multi-part play (playChant) also says which of its parts the mark is in (`part`) and the mark's event index
 *  within that part (`local`, = the staff's mark for that tab). Absent: the one part shown, local = the mark. */
export type ChantWord = { verse: number; word: number; part?: number; local?: number };
/** `notes[i]` is melody event i (= index mark i) as the Instr. track plays it (hz and ms, or a rest). */
export type Chant = { text: string; marks: Map<number, ChantWord>; notes: ChantNote[] };
/** Per-reading-type melody flags (`tehillim` for Psalms: melodyOptsFor in core/melody/styles.ts). */
export type TypeOpts = Pick<MelodyOpts, 'tehillim'>;
/** An aliyah's rows and the melody style → the exact string to speak and where each index mark is. */
export type ChantSource = (rows: ReadingRow[], style: Style, typeOpts?: TypeOpts) => Chant;

/** Thrown when a source cannot chant the rows; the message is for the user. */
export class ChantUnavailable extends Error {}

/** How the app plays one part (any style): one call, END_OF_ALIYAH at its end, voice config 207. The reading
 *  type adds its flags on top (melodyOptsFor: `tehillim` for Psalms). */
export const CHANT_OPTS: MelodyOpts = { voiceAdj: 0, bpm: 46, endOfAliyah: true };
export const UNAVAILABLE = "Chant available for B'reisheet until the generator lands";

export const wordKey = (w: ChantWord) => `${w.verse}.${w.word}`;

/** Event i is index mark i. A rest highlights the word it follows. */
export function eventMarks(events: MelodyEvent[], rows: ReadingRow[]): Map<number, ChantWord> {
  const vi = new Map(rows.map((r, i) => [`${r.chapter}:${r.verse}`, i]));
  const out = new Map<number, ChantWord>();
  events.forEach((e, i) => {
    const v = vi.get(`${e.verse.chapter}:${e.verse.verse}`);
    if (v === undefined) throw new Error(`event ${i}: verse ${e.verse.chapter}:${e.verse.verse} is not in the rows`);
    out.set(i, { verse: v, word: e.kind === 'note' ? e.word : e.afterWord });
  });
  return out;
}

/** Generator-backed source: melody events → `toText` (the speak-string generator) → string, marks 0..N-1. */
export function eventChant(toText: (events: MelodyEvent[], opts: MelodyOpts) => string): ChantSource {
  return (rows, style, typeOpts) => {
    const opts = { ...CHANT_OPTS, ...typeOpts };
    const events = melodyFor(rows, style, opts);
    return { text: toText(events, opts), marks: eventMarks(events, rows), notes: chantNotes(events) };
  };
}

// ------------------------------------------------------------------ golden stand-in

/** The verses of the B'reisheet capture's first 146 segments: Gen 1:1–6:8 (then the maftir 6:5–8 repeats). */
const GOLDEN_CHAPTERS = [31, 25, 24, 26, 32, 8];
const GOLDEN_SEGMENTS = 150;
export const goldenVerses: { chapter: number; verse: number }[] =
  GOLDEN_CHAPTERS.flatMap((n, c) => Array.from({ length: n }, (_, v) => ({ chapter: c + 1, verse: v + 1 })));

export type Golden = { line: string; header: string; tail: string; marks: Mark[]; segs: ReturnType<typeof verseSegments> };

/** The fixture file → its speak() line ('#' lines dropped), header, closing tail and verse segments. */
export function parseGolden(file: string): Golden {
  const lines = file.split(/\r?\n/).filter((l) => l.trim() !== '' && !l.startsWith('#'));
  if (lines.length !== 1) throw new Error(`golden: expected one speak() line, found ${lines.length}`);
  const line = lines[0];
  const m0 = line.indexOf('[:index mark 0]');
  const tail = /\s*\[JH\]\s*$/.exec(line);
  if (m0 < 0 || !tail) throw new Error('golden: no [:index mark 0] or no closing [JH]');
  const marks = parseSpeak(line);
  const segs = verseSegments(marks);
  if (segs.length !== GOLDEN_SEGMENTS) throw new Error(`golden: ${segs.length} verse segments, expected ${GOLDEN_SEGMENTS}`);
  return { line, header: line.slice(0, m0), tail: tail[0], marks, segs };
}

/** Golden segment indices for the rows, or null when they are not one contiguous run of Gen 1:1–6:8. */
export function goldenSpan(rows: ReadingRow[]): { first: number; last: number } | null {
  if (!rows.length || rows.some((r) => r.book !== 'gen')) return null;
  const k0 = goldenVerses.findIndex((g) => g.chapter === rows[0].chapter && g.verse === rows[0].verse);
  if (k0 < 0) return null;
  const ok = rows.every((r, i) => goldenVerses[k0 + i]?.chapter === r.chapter && goldenVerses[k0 + i]?.verse === r.verse);
  return ok ? { first: k0, last: k0 + rows.length - 1 } : null;
}

/** Header + segments first..last (marks renumbered from 0) + the closing `[JH]`. */
export function cutGolden(g: Golden, first: number, last: number): string {
  const m1 = g.segs[first].first, m2 = g.segs[last].last;
  const from = g.line.indexOf(`[:index mark ${m1}]`);
  const next = g.line.indexOf(`[:index mark ${m2 + 1}]`);
  const to = next >= 0 ? next : g.line.length - g.tail.length;
  const body = g.line.slice(from, to).replace(/\[:index mark (\d+)\]/g, (_, n: string) => `[:index mark ${Number(n) - m1}]`);
  return g.header + body.replace(/\s+$/, '') + g.tail;
}

/** First mark where an event and a golden mark disagree (kind, ms, hz, melisma), or -1. */
export function firstMismatch(events: MelodyEvent[], marks: Mark[]): number {
  const n = Math.max(events.length, marks.length);
  for (let i = 0; i < n; i++) {
    const e = events[i], m = marks[i];
    if (!e || !m || e.kind !== m.kind || e.ms !== m.ms) return i;
    if (e.kind === 'note' && m.kind === 'note' && (e.hz !== m.hz || e.continues !== m.continues)) return i;
  }
  return -1;
}

export function goldenChant(g: Golden): ChantSource {
  return (rows, style) => {
    const span = goldenSpan(rows);
    if (!span) throw new ChantUnavailable(UNAVAILABLE);
    const text = cutGolden(g, span.first, span.last);
    const events = melodyFor(rows, style, CHANT_OPTS);
    const bad = firstMismatch(events, parseSpeak(text));
    if (bad >= 0) throw new ChantUnavailable(`${UNAVAILABLE} (the captured string does not cover this aliyah exactly: mark ${bad} differs).`);
    return { text, marks: eventMarks(events, rows), notes: chantNotes(events) };
  };
}

async function loadGoldenStandIn(): Promise<ChantSource> {
  const { default: file } = await import('../../tests/fixtures/golden/dectalk-speak-breisheet-rishon-207.txt?raw');
  return goldenChant(parseGolden(file));
}

// ------------------------------------------------------------------ highlight selection

/** The word being sung at `elapsed` samples: the last mark at or before it (marks sorted by sample). */
export function sungAt(marks: readonly { mark: number; sample: number }[], elapsed: number, map: Map<number, ChantWord>): ChantWord | null {
  return sungMarkAt(marks, elapsed, map)?.word ?? null;
}

/** The same playhead as `sungAt`, also naming the index mark (= the event index: the note or rest being sung). */
export function sungMarkAt(marks: readonly { mark: number; sample: number }[], elapsed: number, map: Map<number, ChantWord>): { mark: number; word: ChantWord } | null {
  const i = activeMarkIndex(marks, elapsed);
  if (i < 0) return null;
  const word = map.get(marks[i].mark);
  return word ? { mark: marks[i].mark, word } : null;
}

/** Generator-backed source: our melody engine + speak-string generator (byte-identical to the original app
 *  on all 7,832 marks of the B'reisheet capture). Any reading and any style; only Common Melody Torah is gated by
 *  a capture so far (the other types and styles are UNVERIFIED until the reference's captures, M5 gates). */
export const generatorChant: ChantSource = (rows, style, typeOpts) => {
  const sp = speakReading([{ rows, endOfAliyah: true }], style, { ...CAPTURE_207, ...typeOpts });
  if (!sp.events.length) throw new ChantUnavailable(`The "${style.name.trim()}" melody gives no notes for this passage.`);
  return { text: sp.text, marks: eventMarks(sp.events, rows), notes: chantNotes(sp.events) };
};

/** SWAP POINT: the generator replaced the golden stand-in (still exported as loadGoldenStandIn). */
export const loadChantSource: () => Promise<ChantSource> = async () => generatorChant;

/**
 * What Play chants (M4 T3/T4): `parts` are the rows of the shown tab, then of each following ticked tab, as one
 * speak() call; with `start` (a selected word in parts[start.part ?? 0]: a word of a folded repeat is in part 1) the call starts at that word's first mark, marks not
 * renumbered (src/core/speak/playFrom.ts). `marks` holds only the marks in the string; `notes` is indexed by mark.
 * `typeOpts` also carries the Speed and Voice volume positions' bpm, rate and att (core/speak/speed.ts playbackOpts).
 */
export function playChant(parts: ReadingRow[][], start: (Omit<PlayStart, 'part'> & { part?: number }) | null, style: Style,
  typeOpts: Partial<SpeakOpts> = {}, flags?: PartFlags, end?: (Omit<PlayStart, 'part'> & { part?: number }) | null): Chant & { first: number; last: number } {
  const c = playCall(parts, start && { part: 0, ...start }, style, { ...CAPTURE_207, ...typeOpts }, flags, end ? { part: 0, ...end } : null);
  const marks = new Map<number, ChantWord>();
  for (let i = c.first; i <= c.last; i++) marks.set(i, c.at[i]);
  return { text: c.text, marks, notes: chantNotes(c.events), first: c.first, last: c.last };
}

/** Closing flags per played tab: core/speak/sections.ts readingFlags (megillot, Torah/Haftarah, repeat sections RP1,
 *  Haftarah sections HS1; gated in tests/corpus/speak-esther.test.ts and speak-m5-gates.test.ts). */
export function partFlagsFor(optionType: string, tabs: Part[], style?: Style): PartFlags | undefined {
  return readingFlags(optionType, tabs, style);
}
