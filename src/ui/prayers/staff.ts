// The music pane and the Motifs tab's score (tt-co6), drawn by the reader's staff (ui/Staff.tsx over
// core/staff/model.ts staffItems). Pure. UNVERIFIED as a whole: 2.1's staff (demo-shabbat-avot.png: notes, bar lines
// in a metred tune, the transliteration under the notes, the nusach symbols above) is only approximated: its barlines
// and a metred prayer's time signature as prayerDecor, and its lyrics are the reader's transliteration. As the shot: no verse
// labels (PRAYER_DECOR), and a syllable with a Motif_Tag has its nusach symbol before its lyric ("◁A-do-nai", "□u",
// "◀Ba-ruch"), drawn teal (#007f7f, as the shot: Staff lyricMarks, NUSACH_GLYPHS); a tag with no known symbol (`g`, `V`,
// `*`) adds nothing, as its raw letter would read as part of the syllable. The red phrase bars after an EOP word
// (Staff phraseEnds, `ends`), and the box on the selected syllable (Staff currentSyl), as the shot.
import { prayerMelody, prayerRows as chantRows, prayerVerses, normalizePitch } from '../../core/prayers/chant';
import { verseOptionKind, type Prayer, type PrayerElem } from '../../core/prayers/parse';
import type { ReadingRow } from '../../core/readings';
import type { MelodyEvent, NoteEvent, RestEvent } from '../../core/melody/events';
import { hz, pitchNumber } from '../../core/melody/pitch';
import { D, dur2ms } from '../../core/melody/duration';
import { staffItems, type StaffItem } from '../../core/staff/model';
import { translitLyrics } from '../../core/staff/translit';
import { NUSACH_SYMBOLS, musicMarks, symbolFor } from './text';
import type { Bar, StaffDecor } from '../../core/staff/decor';

/** The prayers' staves (the music pane, the Motifs tab): no verse labels (demo-shabbat-avot.png). */
export const PRAYER_DECOR: StaffDecor = { bars: new Map(), end: null, marker: null, labels: false };

/** A Motif_Tag's symbol before its syllable's lyric on the prayer staff: '' for a tag with no known symbol. */
export const staffSymbol = (tag: string): string => { const g = symbolFor(tag); return g.seen ? g.glyph : ''; };

/** The known nusach symbols' glyphs: drawn teal where they lead a lyric (Staff lyricMarks). */
export const NUSACH_GLYPHS: readonly string[] = Object.values(NUSACH_SYMBOLS).filter((s) => s.seen).map((s) => s.glyph);

/** `ends`: the words ("verse.word") that end a phrase (EOP), for the staff's red phrase bars; `decor`: the staff
 *  barlines (prayerDecor). */
export type PrayerStaff = { items: StaffItem[]; rows: ReadingRow[]; ends?: ReadonlySet<string>; decor?: StaffDecor;
  /** the verses (row indices) whose lyrics are maroon (altVerses) */ alt?: ReadonlySet<number>;
  /** the verses whose lyrics are teal (replacedVerses) */ replaced?: ReadonlySet<number> } | { error: string };

/**
 * The prayer staff's barlines (b8 7, shots/b8/7-tef-*; b7 7-phrasebar-*): a single barline where each phrase starts,
 * after the phrase-end rest ("va-ed. __ 𝄾 | B'-chol"; Avot "ei-nu. |Mi" with no rest), and the final double bar
 * (b7: the last phrase's red bar "under the final double bar"). A phrase that starts a line: clef, its rest, the
 * barline (restWithNext), as 2.1. b10 4 (whole Avot and Ashrei): barlines only right before the red phrase bars, none
 * after a comma's rest; no EOP="MAJOR" exists in TfTr.db (15,904 MINOR), so single vs double by kind is moot; Avot (last
 * word without EOP) ends continuation note, eighth rest, double bar, no red bar; Ashrei (last word EOP) "yah. __", the
 * double bar, then its red bar.
 * Metred music (b14 2, correcting b10 4 for it): Ein Keiloheinu shows "4/4" after the clef and a barline after every
 * measure (2a), as well as the phrase barline, which may fall mid-measure (2b: "ei-nu. | A- | tah hu", the upbeat "A-"
 * between the phrase's barline and the measure's); its last measure "ha-sa-mim. __" closes with the double bar (2b).
 * The data carries the metre: an Elem's Time_Sig_Num/Den (`meter`). From an Elem with a metre the notes and rests are
 * counted in measures, a barline before the item after each full one, until an Elem sets "no metre" (-1/-1, 0/0, 1/1).
 * Avot and Ashrei (2014 text, the gated demo files) carry none, so they keep the phrase barlines alone.
 * b19 2-3: the phrase barline is short (`phrase`: the 2nd staff line to the 4th; a measure's barline, full, takes its
 * place where both fall). A metre may start and end inside a prayer (Shabbat Avot: Elem 118 "Zoch" 4/4 ... Elem 159
 * "Me-lech" -1/-1): where it starts after the prayer's first item, a double bar before its time signature, drawn
 * mid-staff; where it ends, a double bar with "[Free]" over it, the music free again. A phrase starting there keeps its
 * short stroke before the double bar ("vah. 𝄾 | ‖ 4/4 Zoch-", "yim. 𝄾 | ‖[Free] Me-lech"). A metre from the first item
 * (2.1's 2009 Ein Keiloheinu) has its time signature right after the clef, no bar; the 2014 text we play opens with
 * three unmetred verses, so its "4/4" comes mid-staff at "Ein", as Shabbat Avot's.
 */
export function prayerDecor(items: readonly StaffItem[], ends: ReadonlySet<string>, elemOf: (ev: number) => PrayerElem | undefined = () => undefined): StaffDecor {
  const bars = new Map<number, Bar>();
  const timeSigs = new Map<number, readonly [number, number]>();
  const barLabels = new Map<number, string>();
  let prev: string | null = null;
  items.forEach((it, i) => {
    if (it.kind !== 'note') return;
    const k = `${it.verse}.${it.word}`;
    if (k !== prev && prev !== null && ends.has(prev)) bars.set(i, 'phrase');
    prev = k;
  });
  const phrases = new Set(bars.keys());
  // a metre's start or end inside the prayer: a double bar (after the phrase's stroke when a phrase starts there)
  const boundary = (i: number) => { if (i > 0) bars.set(i, phrases.has(i) ? 'phrase-double' : 'double'); };
  let bar: number | null = null; // the measure's length in whole notes, or null: no metre
  let acc = 0;
  items.forEach((it, i) => {
    const e = elemOf(it.ev);
    if (!e) return;
    if (e.timeSig) {
      const was = bar;
      bar = meter(e.timeSig);
      acc = 0;
      if (bar !== null) { timeSigs.set(i, e.timeSig); boundary(i); }
      else if (was !== null) { boundary(i); barLabels.set(i, FREE_LABEL); }
    }
    if (bar === null) return;
    acc += wholes(e.dur);
    if (acc >= bar - 1e-9) {
      acc -= bar;
      if (i + 1 < items.length) bars.set(i + 1, 'single');
    }
  });
  return { ...PRAYER_DECOR, bars, end: 'double', restWithNext: true, ...(timeSigs.size ? { timeSigs } : {}), ...(barLabels.size ? { barLabels } : {}) };
}

/** The label over the double bar where a prayer's metre ends (b19 2-free-label-zoom.png). */
export const FREE_LABEL = '[Free]';

/**
 * The verses whose lyrics the staff draws maroon (b19 2, 3-wkavot-staff-0.png: Zochreinu, in both Avot): the option
 * passages, those with an O1..O7 digit set (core/prayers/parse.ts verseOptionKind). Not a verse with only NO digits, the
 * regular text an option replaces: in the text pane that one is teal, not maroon (b30 1c, Kaddish V10); the metre
 * commit's "any O or NO digit" took it in too. Maroon whatever the special day: b30 1a and 1b (Shabbat Avot, special day
 * "No" and "Btw Rosh Hashanah and Yom Kippur") are the same picture. A replaced verse's lyrics are teal (replacedVerses,
 * reference b33 4).
 */
export function altVerses(p: Prayer): Set<number> {
  const out = new Set<number>();
  p.verses.forEach((v, i) => { if (verseOptionKind(v) === 'option') out.add(i); });
  return out;
}

/**
 * The verses whose lyrics the staff draws teal (#005b5b): the regular text an option passage replaces, those with only
 * NO1..NO7 digits set (verseOptionKind 'replaced'), as in the text pane. Reference b33 4a/4b: Kaddish V10 "L'-ei-la min
 * kol-bir-cha-ta v'-shi-ra-ta," teal on the staff, then V11 "L'-ei-la ul-ei-la …" maroon, with special day "No" and
 * "Btw Rosh Hashanah and Yom Kippur" alike.
 */
export function replacedVerses(p: Prayer): Set<number> {
  const out = new Set<number>();
  p.verses.forEach((v, i) => { if (verseOptionKind(v) === 'replaced') out.add(i); });
  return out;
}

/** A Time_Sig_Num/Den as a measure's length in whole notes (4/4 → 1, 6/8 → 0.75), or null for "no metre": the corpus
 *  writes -1/-1 (422 Elems), 0/0 (44) and 1/1 (704) beside 2/2 2/4 3/4 4/4 6/8 12/8 (UNVERIFIED: 1/1 as "no metre"). */
export const meter = ([n, d]: readonly [number, number]): number | null => (n >= 2 && [2, 4, 8].includes(d) ? n / d : null);
/** A Dur letter's length in whole notes (duration.ts D; a dot x1.5); 0 for an unknown letter. */
const wholes = (dur: string): number => { const b = D[dur.charAt(0).toLowerCase()]; return b === undefined ? 0 : dur.includes('.') ? b * 1.5 : b; };

/** The prayer's notes on a staff; staff event i is tefSpeech's index mark 4096 + i. */
export function prayerStaff(p: Prayer): PrayerStaff {
  try {
    // Reference b33 4 (shots/b33/4a-kaddish-dayNo-staff*.png, 4b the same with "Btw RH and YK", 0 px differ): a prayer with
    // no music in its file (Kaddish Yatom: every Elem has Dur and Pitch empty) still has its staff: empty staves, the
    // lyrics under them (both a replaced verse and its replacement, in order), the red phrase bars and the phrase
    // barlines, as a sung prayer. Each syllable is a silent placeholder (StaffNote.silent: no head, stem or ledger).
    let m = prayerMelody(p, { voiceAdj: 0 });
    const silent = !m.events.length;
    if (silent) m = prayerMelody(p, { voiceAdj: 0, silentUnset: true });
    if (!m.events.length) return { error: 'This prayer has no music in its file.' };
    const rows = chantRows(p);
    let lyric: (v: number, w: number, s: number) => string;
    try { lyric = translitLyrics(rows); } catch { lyric = () => ''; }
    const { tags, bars } = musicMarks(p, prayerVerses(p));
    const sym = (v: number, w: number, s: number) => { const t = tags.get(`${v}.${w}`)?.find((x) => x.syl === s); return t ? staffSymbol(t.tag) : ''; };
    const safe = (v: number, w: number, s: number) => { let t = ''; try { t = lyric(v, w, s); } catch { /* none */ } return sym(v, w, s) + t; };
    // R-LYR CAP for prayers (reference b33 4a-scrolled): only a verse with VerseStarts="TRUE" starts with a capital; Kaddish
    // V12 (no VerseStarts) runs on from V11 as "ta, tush-b'-cha-ta", lower case.
    const seen = new Set<number>();
    const items = staffItems(m.events, rows, safe).map((it) => {
      if (it.kind !== 'note') return it;
      let n = silent ? { ...it, silent: true as const } : it;
      if (n.lyric && !seen.has(n.verse)) {
        seen.add(n.verse);
        if (!p.verses[n.verse]?.verseStarts) n = { ...n, lyric: { ...n.lyric!, text: lowerFirst(n.lyric!.text) } };
      }
      return n;
    });
    return { items, rows, ends: bars, decor: prayerDecor(items, bars, (ev) => m.elems[ev]), alt: altVerses(p), replaced: replacedVerses(p) };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

/** The first Latin capital of a lyric lowered (a nusach symbol before it is kept). */
const lowerFirst = (t: string) => t.replace(/[A-Z]/, (c) => c.toLowerCase());

const msOf = (dur: string): number | null => { try { return dur2ms(dur, 72); } catch { return null; } };

/**
 * A motif (melody-only) file's score: its notes in one row, a new "word" at each Motif_Tag, the tag's nusach symbol as
 * the lyric (SimaneiNusach.html: "click on the Motif tab … a small musical score opens to show the various melodies of
 * the current nusach"). UNVERIFIED layout: no shot of the Motifs tab in use (MotifsTab.jpg shows the tab only).
 */
export function motifStaff(p: Prayer): PrayerStaff {
  const ref = { book: 'PRAYER', chapter: 1, verse: 1 };
  const rows: ReadingRow[] = [{ idx: 0, book: 'PRAYER', chapter: 1, verse: 1, alt_idx: null, alt_tag: null, length: 0, text: '', xlat: '' }];
  const events: MelodyEvent[] = [];
  const tags: string[] = [];
  let word = -1;
  try {
    for (const e of p.elems) {
      // an Elem whose Dur is no duration letter (7 of the 18 motif files end on Dur "-" Pitch "-") is passed over, as
      // chant.ts passes it over
      const ms = msOf(e.dur);
      if (ms === null) continue;
      if (e.kind === 'rest') {
        if (word < 0) continue;
        const r: RestEvent = { kind: 'rest', ms, letter: e.dur, verse: ref, afterWord: word, unit: -1 };
        events.push(r);
        continue;
      }
      if (e.kind !== 'note') continue;
      const tok = normalizePitch(e.pitch);
      if (!tok) continue;
      const pn = pitchNumber(tok)!;
      if (e.motif || word < 0) { word++; tags[word] = e.motif; }
      const n = pn.base + pn.frac / 256;
      const ev: NoteEvent = { kind: 'note', verse: ref, word, syl: 0, vowel: 'AH', pitch: tok, n, t: 0, hz: hz(n, 0), letter: e.dur,
        ms, stressed: false, continues: false, unit: -1, trope: '', context: -1, rule: 'motif' };
      const prev = events[events.length - 1];
      if (prev?.kind === 'note' && prev.word === word) prev.continues = true;
      events.push(ev);
    }
    if (!events.length) return { error: 'This motif file has no notes.' };
    return { items: staffItems(events, rows, (_v, w) => (tags[w] ? symbolFor(tags[w]).glyph : '')), rows };
  } catch (e) {
    return { error: (e as Error).message };
  }
}
