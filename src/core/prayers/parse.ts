// A prayer file (TT_DATA_DIR/prayers/*.xml) → a typed model. Pure. M9 part 1; the schema is in docs/PRAYERS.md.
//
//   <Song Name DName HName Desc Nusach ShowScore … O1..O7 NO1..NO7>      (a motif file: Description, JustMelody="TRUE")
//     <Lyrics> <Verse V Eng Heb NewPar VerseStarts VerseEnds Opt NOpt Desc Src Chaz Cong Resp O1..NO7/> … </Lyrics>
//     <Music>  <Elem Idx Dur Pitch Lyr_Idx Motif_Tag Pivot Carry EOP Upbeat Syl_Start Syl_End
//                    [Time_Sig_Num Time_Sig_Den] [Key_Sig] [BPM]/> … </Music>
//   </Song>
//
// An Elem is one of: a sung note (Pitch a token, Dur a note letter w h q e s t, dotted with '.'), a rest (Pitch '-',
// Dur a rest letter j k l m n), a syllable with no music (Dur and Pitch both empty), or the literal `""` (a
// placeholder, Lyr_Idx -1). Lyr_Idx is the 0-based syllable of the whole prayer the note sings (-2: none, e.g. a
// rest; -1: none, a motif file's melody or a placeholder). Several Elems sharing a Lyr_Idx are a melisma
// (Syl_Start on the first, Syl_End on the last).
import { parseXml } from '../xml';

export type ElemKind = 'note' | 'rest' | 'unset' | 'placeholder';

export type PrayerElem = {
  idx: number;
  kind: ElemKind;
  /** Dur verbatim (`q`, `e.`, `l` …; '' for unset) */ dur: string;
  /** Pitch verbatim (`a`, `C`, `bb`, `g#`, `C%`, `-` …; '' for unset) */ pitch: string;
  /** Lyr_Idx: the prayer-wide syllable index, or -1 / -2 (no syllable) */ lyr: number;
  /** Motif_Tag ('' mostly; one character naming a motif cell, e.g. `P`, `{`, `O`) */ motif: string;
  /** EOP="MINOR": the end of a phrase (on rests and on phrase-final notes) */ eop: boolean;
  upbeat: boolean;
  sylStart: boolean;
  sylEnd: boolean;
  /** Pivot and Carry are FALSE on every Elem of the corpus; kept for completeness */ pivot: boolean;
  carry: boolean;
  /** Time_Sig_Num/Den when present (both -1 or 0: "no meter", guessed) */ timeSig?: [number, number];
  keySig?: string;
  bpm?: number;
};

export type PrayerVerse = {
  /** V: 1-based */ v: number;
  /** Heb: Michigan-Claremont-style transliteration, the same alphabet as the readings (src/core/notation) */ heb: string;
  /** Eng: the translation; `~` stands for a comma and `^` ends a line (guesses, docs/PRAYERS.md) */ eng: string;
  newPar: boolean;
  verseStarts: boolean;
  verseEnds: boolean;
  /** Opt / NOpt: an instruction shown before the verse (e.g. "Congregation responds:") */ opt: string;
  nopt: string;
  desc: string;
  src: string;
  /** Chaz / Cong / Resp, verbatim ("ALOUD - Reader says aloud" …) */ chaz: string;
  cong: string;
  resp: string;
  /** O1..O7, NO1..NO7: bit strings (option masks, meaning unknown), verbatim */ opts: Record<string, string>;
};

export type Prayer = {
  name: string;
  dname: string;
  hname: string;
  desc: string;
  nusach: string;
  /** a motif file (m1a_….xml): JustMelody="TRUE", Description, no Lyrics */ justMelody: boolean;
  description: string;
  /** every <Song> attribute, verbatim */ attrs: Record<string, string>;
  verses: PrayerVerse[];
  elems: PrayerElem[];
};

const OPT = /^N?O\d$/;
const bool = (s: string | null) => s === 'TRUE';

function attrsOf(el: Element): Record<string, string> {
  const out: Record<string, string> = {};
  for (let i = 0; i < el.attributes.length; i++) {
    const a = el.attributes[i];
    out[a.name] = a.value;
  }
  return out;
}

function children(parent: Element | Document, tag: string): Element[] {
  return Array.from(parent.getElementsByTagName(tag));
}

function int(s: string | undefined, what: string): number {
  const n = Number(s);
  if (s === undefined || s === '' || !Number.isInteger(n)) throw new Error(`${what}: not an integer: ${JSON.stringify(s)}`);
  return n;
}

export function elemKind(dur: string, pitch: string): ElemKind {
  if (dur === '' && pitch === '') return 'unset';
  if (pitch === '""' || dur === '""') return 'placeholder';
  if (pitch === '-') return 'rest';
  return 'note';
}

export function parsePrayer(text: string): Prayer {
  // one file (m1c_hashem malach_shabprelim.xml) starts with a CRLF before its XML declaration, which parsers refuse
  const doc = parseXml(text.replace(/^\s+/, ''));
  const song = doc.documentElement;
  if (!song || song.tagName !== 'Song') throw new Error(`root is <${song?.tagName}>, not <Song>`);
  const a = attrsOf(song);
  const verses = children(doc, 'Verse').map((el): PrayerVerse => {
    const v = attrsOf(el);
    const opts: Record<string, string> = {};
    for (const k of Object.keys(v)) if (OPT.test(k)) opts[k] = v[k];
    return {
      v: int(v.V, 'Verse V'), heb: v.Heb ?? '', eng: v.Eng ?? '',
      newPar: bool(v.NewPar ?? null), verseStarts: bool(v.VerseStarts ?? null), verseEnds: bool(v.VerseEnds ?? null),
      opt: v.Opt ?? '', nopt: v.NOpt ?? '', desc: v.Desc ?? '', src: v.Src ?? '',
      chaz: v.Chaz ?? '', cong: v.Cong ?? '', resp: v.Resp ?? '', opts,
    };
  });
  const elems = children(doc, 'Elem').map((el): PrayerElem => {
    const e = attrsOf(el);
    const dur = e.Dur ?? '', pitch = e.Pitch ?? '';
    const out: PrayerElem = {
      idx: int(e.Idx, 'Elem Idx'), kind: elemKind(dur, pitch), dur, pitch, lyr: int(e.Lyr_Idx, 'Elem Lyr_Idx'),
      motif: e.Motif_Tag ?? '', eop: e.EOP === 'MINOR', upbeat: bool(e.Upbeat), sylStart: bool(e.Syl_Start),
      sylEnd: bool(e.Syl_End), pivot: bool(e.Pivot), carry: bool(e.Carry),
    };
    if (e.Time_Sig_Num !== undefined) out.timeSig = [int(e.Time_Sig_Num, 'Time_Sig_Num'), int(e.Time_Sig_Den, 'Time_Sig_Den')];
    if (e.Key_Sig !== undefined) out.keySig = e.Key_Sig;
    if (e.BPM !== undefined) out.bpm = int(e.BPM, 'BPM');
    return out;
  });
  return {
    name: a.Name ?? '', dname: a.DName ?? '', hname: a.HName ?? '', desc: a.Desc ?? '', nusach: a.Nusach ?? '',
    justMelody: a.JustMelody === 'TRUE', description: a.Description ?? '', attrs: a, verses, elems,
  };
}

/** The highest Lyr_Idx + 1: the number of syllables the music addresses. */
export const syllableCount = (p: Prayer): number => p.elems.reduce((m, e) => Math.max(m, e.lyr + 1), 0);

/**
 * What a verse's option strings make it (reference b30 1, b19 2, b6 print): 'option', a passage said only under an option
 * (some O1..O7 digit set: Zochreinu O6 digit 15, Kaddish V11 "L'eila u-l'eila"), or 'replaced', the regular text an
 * option passage stands in for (some NO1..NO7 digit set: Kaddish V10 "L'eila min kol"), else null. No verse of the
 * corpus sets both (1,352 'option', 176 'replaced'). The text pane draws an option verse maroon and a replaced one teal
 * WHATEVER the Prayer options say: Zochreinu is maroon with special day "No" (b6 print, b19 staff) and with "Btw Rosh
 * Hashanah and Yom Kippur" (b30 1a = 1b, byte-identical staff shots); Kaddish under that day, b30 1c: V10 teal, V11
 * maroon. UNVERIFIED: Kaddish V10 teal with special day "No" (no shot).
 */
export function verseOptionKind(v: Pick<PrayerVerse, 'opts'>): 'option' | 'replaced' | null {
  const set = (k: string) => /[^0\s]/.test(v.opts[k] ?? '');
  const keys = Object.keys(v.opts);
  if (keys.some((k) => /^O[1-7]$/.test(k) && set(k))) return 'option';
  if (keys.some((k) => /^NO[1-7]$/.test(k) && set(k))) return 'replaced';
  return null;
}
