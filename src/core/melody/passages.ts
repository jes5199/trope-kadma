// Passage attributes (CONTEXT IN_CREATION_DAY="TRUE" …) for the words a reading sings with a passage melody. Pure.
//
// B3 (golden m16-c, Simchat Torah "Ashkenazim and some Sephardim", Common Melody; docs/M5-GATES.md): in the Chatan
// Bereishit section (sedrot key CHATANBEREISHEETBARA, GEN1:1-2:3) the closing phrase of each creation day ("va-yehi
// erev va-yehi voker yom …") is sung with the style's IN_CREATION_DAY contexts. Gen 1:5 w7–w10 (MERCHA ^g b- g,
// TIPCHA ^b- C a, MERCHA ^a a, SILLUQ ^g g a g f), and the same at 1:8, 1:13, 1:19, 1:23, 1:31. The same verses on
// Shabbat B'reisheet are sung plainly (golden dectalk-speak-breisheet-rishon*, gated), so the section decides.
// The words are the style's own MELODY entries for GEN1 (TYPE="TIP", 1-based STARTWORD–ENDWORD, TIP "On Simchat
// Torah: Chanted with 'Festive' melody."): they cover exactly the golden's festive words in all six verses.
// UNVERIFIED (R-PASSAGE): that the app takes the range from these entries (they are tooltips); the other styles'
// IN_CREATION_DAY; the Israel option (same key, not captured). The Israel option in Binder: VERIFIED (reference b204-16, with
// R-CREATION-DAY-WORDS below: Binder has the contexts but no tooltips).
import type { Context, Style } from './tropedef';
import type { VerseRef } from './units';
import { BOOK_CODES } from '../catalog/range';
import { tokenizeVerse, type Token } from '../notation/tokenize';
import songOfMoses from '../../data/song-of-moses.json';
import journeys from '../../data/journeys.json';

/**
 * R-MELODY-WORDS (reference b25 1): a MELODY entry's STARTWORD–ENDWORD count the verse's words THAT HAVE LETTERS, not its
 * space-separated tokens: a paragraph marker (`S`, `P?` …) between words is not a word. Exo 15:1 (Common Melody TIP
 * 10–17, `… G.F)F80H S S71W.S? …`): the reference's screen underlines אָשִׁירָה … בַּיָּם, the verse's last word, and golden
 * b25-1 sings רָמָה בַּיָּם (lettered words 16–17, tokens 18–19) with the Song of Moses contexts. Counted by tokens the
 * entry would stop at וְרֹכְבוֹ. Across the data the count changes only Exodus 15 entries (every other style's ranges
 * end on the verse's last word, or on a hemistich, only when counted this way: Rosowsky 15:2 9–99, Rosenbaum 15:6 5–8).
 * `ordinals(words)[i]` is token i's 0-based lettered-word number, -1 for a token without letters.
 */
export function letteredOrdinals(words: readonly (readonly Token[])[]): number[] {
  let n = 0;
  return words.map((w) => (w.some((t) => t.t === 'letter') ? n++ : -1));
}
/** letteredOrdinals of a verse's text (memoised by text: the UI asks once per word) */
const ordCache = new Map<string, number[]>();
export function textOrdinals(text: string): number[] {
  let o = ordCache.get(text);
  if (!o) { o = letteredOrdinals(tokenizeVerse(text)); if (ordCache.size > 4000) ordCache.clear(); ordCache.set(text, o); }
  return o;
}

export const CHATAN_BEREISHIT = 'CHATANBEREISHEETBARA';

/**
 * R-CREATION-DAY-WORDS (reference b204-16, Sh'mini Atzeret In Israel "Israel (Simchat Torah)" in Binder, golden byte for byte): a style
 * whose contexts sing IN_CREATION_DAY but that has no Simchat Torah MELODY tooltips for Gen 1 still sings the six creation-day
 * phrases festively, on the words every other style's tooltips name: Gen 1:5 w8-11, 1:8 w5-8, 1:13, 1:19 and 1:23 w1-4, 1:31 w7-10
 * (1-based lettered words). In the data that is "Ashkenazic - Binder", "Binder/Mod 1" and "Binder Mod 2"; every style that has
 * the tooltips (eleven) gives exactly these words, and no style has tooltips without the contexts. Without the rule our Binder
 * sang the six phrases plainly: b204-16 differed at 72 marks in six runs of the Chatan Bereishit tab, from mark 2193 (Gen 1:5
 * "va-yehi erev"). UNVERIFIED: the other two Binder variants (not captured; the same data shape). docs/EXCEPTIONS.md E43.
 */
export const CREATION_DAY_WORDS: ReadonlyArray<readonly [verse: number, first: number, last: number]> =
  [[5, 8, 11], [8, 5, 8], [13, 1, 4], [19, 1, 4], [23, 1, 4], [31, 7, 10]];
/** the rule's switch (the gate's red/green proof turns it off; nothing else does) */
export const CREATION_DAY_WORDS_RULE = { on: true };
/** the style's contexts (nested ones too) test IN_CREATION_DAY */
const singsCreationDay = (style: Style) => {
  const has = (cs: readonly Context[]): boolean => cs.some((c) => 'IN_CREATION_DAY' in c.attrs || has(c.subcontexts));
  return [...style.tropes.values()].some((t) => has(t.contexts));
};

/** word attributes for the creation-day phrases of Gen 1, or null when the style has none */
export function creationDayAttribs(style: Style): ((verse: VerseRef, word: number) => string[]) | null {
  const ranges = new Map<number, Array<[number, number]>>();
  for (const m of style.melodies) {
    const r = /^GEN1:(\d+)$/i.exec(m.loc);
    if (!r || !/simchat torah/i.test(m.tip ?? '')) continue;
    const v = Number(r[1]);
    ranges.set(v, [...(ranges.get(v) ?? []), [m.startWord - 1, m.endWord - 1]]);
  }
  // R-CREATION-DAY-WORDS: no tooltips, but the contexts: the fixed words
  if (!ranges.size && CREATION_DAY_WORDS_RULE.on && singsCreationDay(style)) for (const [v, a, b] of CREATION_DAY_WORDS) ranges.set(v, [[a - 1, b - 1]]);
  if (!ranges.size) return null;
  return (verse, word) => verse.book === 'gen' && verse.chapter === 1 &&
    (ranges.get(verse.verse) ?? []).some(([a, b]) => word >= a && word <= b) ? ['IN_CREATION_DAY'] : [];
}

/**
 * B4: a style's `MELODY TYPE="ATTRIB" VALUE="X" LOC="LAM3:1"` entries (1-based STARTWORD–ENDWORD) set the passage
 * attribute X, upper-cased (the contexts write ATTRIB="THEME A" for VALUE="Theme A"), on those words, and the CONTEXTs
 * with ATTRIB="X" match there. Spiro's Eichah sings chapter 3 in three rotating themes (A, B, C, a verse each) this
 * way. Evidence: m5-6-eichah-from-ch5.txt plays from 5:1, which the original numbers mark 5786; without the themes our
 * Lam 1:1–4:22 is 199 marks longer (docs/M5-GATES.md B4). VERIFIED for Ch. 3 (reference b11, golden b11-lam-ch3-only-play,
 * Ch. 3 alone): equal through 3:65 (1,431 marks); 3:66, the chapter end, differs (R-THEME-EOC, ratcheted).
 * UNVERIFIED (R-ATTRIB): Esther's EICHAH / INVITATIONAL entries take the same path. Numbers' JOURNEYS1/2 do: VERIFIED
 * for J.Jacobson, Num 33 (reference b25 2, golden b25-2 byte for byte, with context.ts R-ATTRIB-FIRST).
 */
export function melodyAttribs(style: Style): ((verse: VerseRef, word: number) => string[]) | null {
  const at = new Map<string, Array<{ a: number; b: number; value: string }>>();
  const passageVerses = melodyPassageVerses(style);
  for (const m of style.melodies) {
    if (m.type.toUpperCase() !== 'ATTRIB' || !m.value) continue;
    const r = /^([0-9]?[A-Z]+)(\d+):(\d+)$/i.exec(m.loc.trim());
    const book = r && BOOK_CODES[r[1].toUpperCase()];
    if (!r || !book) continue;
    const k = `${book} ${Number(r[2])}:${Number(r[3])}`;
    if (passageVerses.has(k)) continue; // R-MELODY-KIND-DISPLACES (melodyPassageVerses)
    at.set(k, [...(at.get(k) ?? []), { a: m.startWord - 1, b: m.endWord - 1, value: m.value.toUpperCase() }]);
  }
  if (!at.size) return null;
  return (verse, word) => (at.get(`${verse.book} ${verse.chapter}:${verse.verse}`) ?? [])
    .filter((x) => word >= x.a && word <= x.b).map((x) => x.value);
}

/**
 * Reference b12 (README 3/4): the notes and underlines are the READING'S CHOSEN STYLE's entries only. Under the defaults the
 * reference found none on Est 1:7 w4–6 (EICHAH), 2:4 w11–14 (INVITATIONAL), 8:11 w11–12 (a TIP of "Ashkenazic - Chabad"),
 * Num 10:15–16 (the Journeys/Festive TIPs of Weisberg, Binder …): Esther's default "Ashkenazic - Binder: No detours "
 * has only MELODY EST11 entries and Torah's "Ashkenazic - Common Melody" no NUM entry. Gen 1:5 (Common Melody's GEN1
 * TIP) and every verse of Eichah Ch. 3 (Spiro's Theme ATTRIBs, 4a underlined, 4b not with the option off) do.
 * tests/unit/status-b12.test.ts (red: the TYPE's styles pooled).
 *
 * Reference b18 3 and b26 (tests/unit/status-esther-b18.test.ts), Jacobson and Spiro chosen: an ATTRIB VALUE="EICHAH" word
 * reads "[Use EICHAH melody for this word.]" (Est 1:7 w4, underlined w4–6), as the "Theme X" ones do. A MELODY-kind
 * entry's words (`MELODY TYPE="MELODY"`, the style having its TROPE: melodyPassages) carry SPECIAL_MELODY_NOTE and are
 * underlined (Est 2:4 w11, the whole verse; Est 1:22 w11 and w15, w11–17 underlined), and that note wins over an ATTRIB
 * on the same word (Est 2:4 w11–14 is also INVITATIONAL; the only such overlap in the data). Weisberg's NUM10:15 TIP
 * (b18 4) is a TIP like Gen 1:5's, as is NUM33:42 (b30 3b, w1 TIPCHA, w2 ETNACHTA). Reference b30 3a: an INVITATIONAL ATTRIB
 * reads "[Use INVITATIONAL melody for this word.]" (Jacobson Est 8:14 w10, underlined w10–13) and, unlike the sound
 * (melodyAttribs, R-MELODY-KIND-DISPLACES), is kept in a verse with a MELODY entry: Est 8:15 w17–18 are underlined
 * (3a screen half). UNVERIFIED (reference question): JOURNEYS1/2 ATTRIBs alone (no note for them).
 *
 * M6 "Underline words with special melodies": the words a style's `MELODY TYPE="TIP"` entries cover (1-based
 * STARTWORD–ENDWORD), with the entry's tip. Observed (shots/m6/m6-gen-0-default-*): Gen 1:5 words 8–11 underlined under
 * Common Melody on Shabbat B'reisheet too, exactly the GEN1:5 entry. Returns null when the style has none.
 */
/** The note of a word in a MELODY-kind passage (reference b18 3, b26 2): the status bar shows it alone, without the verse
 *  reference or the trope (StatusBar statusText). The app's own text: it is in none of the data files. */
export const SPECIAL_MELODY_NOTE = 'A special melody is used for this verse.';

export function melodyTips(style: Style): ((verse: VerseRef, word: number) => string | null) | null {
  const at = new Map<string, Array<{ a: number; b: number; tip: string }>>();
  // B4-TIP (reference b11, shots/b11/lam3-39-status.png): a word in a Spiro Eichah theme passage (ATTRIB VALUE="Theme C")
  // reads "(LAM 3:39)  Trope: [Use Theme C melody for this word.]  PASHTA": the note is made from the ATTRIB's value.
  // Scoped to the observed values: "Theme X", EICHAH (b18 3), INVITATIONAL (b30 3a), JOURNEYS1/2 (b31 3b: Jacobson Num
  // 33:15 w1 "[Use JOURNEYS1 melody for this word.]  TIPCHA").
  const tipOf = (m: Style['melodies'][number]) => m.type.toUpperCase() === 'TIP' ? (m.tip ?? m.value ?? '').trim()
    : m.type.toUpperCase() === 'ATTRIB' && /^(Theme \S+|EICHAH|INVITATIONAL|JOURNEYS[12])$/i.test(m.value?.trim() ?? '') ? `Use ${m.value!.trim()} melody for this word.`
    : m.type.toUpperCase() === 'MELODY' && style.tropes.has(m.loc.trim()) ? SPECIAL_MELODY_NOTE : null;
  // a MELODY-kind entry's note first (Est 2:4 w11: MELODY w1–14 and ATTRIB INVITATIONAL w11–14)
  const ordered = [...style.melodies].sort((x, y) => Number(y.type.toUpperCase() === 'MELODY') - Number(x.type.toUpperCase() === 'MELODY'));
  for (const m of ordered) {
    const tip = tipOf(m);
    if (tip === null) continue;
    const r = /^([0-9]?[A-Z]+)(\d+):(\d+)$/i.exec(m.loc.trim());
    const book = r && BOOK_CODES[r[1].toUpperCase()];
    if (!r || !book) continue;
    const k = `${book} ${Number(r[2])}:${Number(r[3])}`;
    at.set(k, [...(at.get(k) ?? []), { a: m.startWord - 1, b: m.endWord - 1, tip }]);
  }
  if (!at.size) return null;
  return (verse, word) => (at.get(`${verse.book} ${verse.chapter}:${verse.verse}`) ?? []).find((x) => word >= x.a && word <= x.b)?.tip ?? null;
}

/**
 * R-MELODY-KIND-DISPLACES (reference b30 6b, golden b30-6b, fresh launch): a verse that has a MELODY-kind entry (the style
 * having its TROPE) has no ATTRIB passage, even on the words the MELODY entry does not cover. Spiro and Jacobson's
 * EST8:15 has MELODY w1–16 and ATTRIB INVITATIONAL w17–18; the golden sings w17–18 (TIPCHA, SILLUQ) with the DEFAULT
 * contexts, `g g c` and `a- g f` (TS AH<247> H A1<247> L 'AH<247>-'AH<165>, V AX<261> S AH<261> M 'EY<247> CH AH<220>),
 * not Spiro's INVITATIONAL `C C a` and `C F C`. The only such verses in the data are EST2:4 (ATTRIB w11–14 inside the
 * MELODY's w1–14), 7:3 (ATTRIB w114–115, past the verse), 8:15 and 10:2 (ATTRIB w15–17 after MELODY w1–14), in
 * Jacobson and Spiro. UNVERIFIED which mechanism: one entry per LOC (the MELODY entries follow the ATTRIBs in the file)
 * gives the same; the status of Est 8:15 w17 and Est 10:2 w15 is a reference question.
 */
export function melodyPassageVerses(style: Style): Set<string> {
  const out = new Set<string>();
  for (const m of style.melodies) {
    if (m.type.toUpperCase() !== 'MELODY') continue;
    const loc = m.loc.trim();
    const r = /^([0-9]?[A-Z]+)(\d+):(\d+)$/i.exec(loc);
    const book = r && BOOK_CODES[r[1].toUpperCase()];
    if (r && book && style.tropes.has(loc)) out.add(verseKey({ book, chapter: Number(r[2]), verse: Number(r[3]) }));
  }
  return out;
}

/** A verse as the style's MELODY entries name it: `"est 11:2"` (book id, as BOOK_CODES gives it). */
export const verseKey = (v: Pick<VerseRef, 'book' | 'chapter' | 'verse'>) => `${v.book} ${v.chapter}:${v.verse}`;

/**
 * MELODY-kind passages (reference b13-5; docs/M2-RESEARCH.md R-MELODY-KIND). A style's `MELODY TYPE="MELODY" LOC="EST11:2"
 * STARTWORD="1" ENDWORD="33"` entry, with its `TROPE NAME="EST11:2"` whose CONTEXTs are `ATTRIB="1"` … `ATTRIB="33"`:
 * word n of that verse sings the TROPE named by the LOC, its context ATTRIB="n", instead of its own accent's melody.
 * Read from the data alone. n is the word's number in the VERSE, not in the passage: Jacobson's and Spiro's EST1:22
 * entry (STARTWORD 11, ENDWORD 17) has a TROPE whose contexts are ATTRIB="11" … "17". The engine counts n over the
 * exercise's space-separated words that have letters (a maqaf group is one word, a prefix part of its word, the tutor's
 * `P?` no word), on across its phrases. The notes are then allocated, pitched (the style's PITCHBEND and AUDIOPITCHBEND,
 * the voice and Pitch options) and timed as any trope context's notes, except that A6 (ASSIMILATE_RHYTHM) is not
 * applied. In the tutor at the lesson's verse (events.ts MelodyOpts.passageVerse): goldens b13-5 (Es18B, EST 11:2) and
 * b19-1b (Es18A, EST 11:1). In a reading, each verse's own entry, n counted within the verse: goldens b29-1/2 (fresh
 * launch, Jacobson Est 1:22, 2:4; b19-1c, which sang 1:22 plainly, was an after-tutorial state, TAINTED).
 * Returns (verse key, n) → the TROPE name, or null; null when the style has no such entry.
 */
export function melodyPassages(style: Style): ((key: string, n: number) => string | null) | null {
  const at = new Map<string, Array<{ a: number; b: number; trope: string }>>();
  for (const m of style.melodies) {
    if (m.type.toUpperCase() !== 'MELODY') continue;
    const loc = m.loc.trim();
    const r = /^([0-9]?[A-Z]+)(\d+):(\d+)$/i.exec(loc);
    const book = r && BOOK_CODES[r[1].toUpperCase()];
    if (!r || !book || !style.tropes.has(loc)) continue;
    const k = verseKey({ book, chapter: Number(r[2]), verse: Number(r[3]) });
    at.set(k, [...(at.get(k) ?? []), { a: m.startWord, b: m.endWord, trope: loc }]);
  }
  if (!at.size) return null;
  return (key, n) => (at.get(key) ?? []).find((x) => n >= x.a && n <= x.b)?.trope ?? null;
}

/** A tip-or-attribute function over a verse's lettered-word numbers (R-MELODY-WORDS), asked with a word's index among
 *  the verse's space-separated tokens (what the UI's word keys hold). `textOf` gives the verse's text; a verse it does
 *  not know is asked as is. A token without letters (a paragraph marker) has nothing. */
export function byToken<T>(fn: (v: VerseRef, word: number) => T | null, textOf: (v: VerseRef) => string | undefined): (v: VerseRef, word: number) => T | null {
  return (v, w) => {
    const text = textOf(v);
    if (text === undefined) return fn(v, w);
    const o = textOrdinals(text)[w];
    return o === undefined || o < 0 ? null : fn(v, o);
  };
}

/**
 * R-SONG (reference b25 1; docs/DATA-COVERAGE.md #2): the Song of Moses. A word inside one of the style's MELODY TIPs
 * "Chanted with 'Song of Moses' melody." (Exo 14:29–15:21; 1-based lettered words, R-MELODY-WORDS) carries
 * SONG_OF_MOSES, which the style's SONG_OF_MOSES="TRUE" contexts match (7 styles: Spiro, Rosowsky ×2, Rosenbaum/Lipton,
 * Propis, King, Kreinces; MERCHA/TIPCHA/SILLUQ only, and their TIPs are the verses' closing phrases), and also the
 * Common table's closing words (R-SONG-TRUE-CLOSING below). Gated byte for byte in Spiro (reference b34 2, b42) and Rosowsky
 * (b42), Exo 14:26-15:26, base and runtime probe; Rosowsky (High Silluq), Rosenbaum/Lipton, Propis, King and Kreinces are
 * UNVERIFIED (R-SONG-TRUE-OTHER-STYLES). Kreinces has no Song TIP, so here it sings no Song at all (closing words too).
 * R-SONG-VALUES (resolved, reference b31 runtime probe): the named values ("ChabadSongOfMosesEndOfBook/SofPasuk/ZakefKaton" in
 * Common Melody and Chabad; six "BinderSongOfMoses…" in 14 styles) come from no data file: the original applies a fixed
 * per-word table, which the reference measured (a copy of tropedef.xml with one unique pitch per tag; b31 1a/1b). Its
 * measurement is src/data/song-of-moses.json: a word it lists carries the tag, which the style's SONG_OF_MOSES="<tag>"
 * contexts match (attrHolds: a named value is matched as is). A table applies to a style that uses any of its tags.
 * Gated byte for byte in Common Melody and Avery/Binder (golden b31 2a/2b); the other Chabad/Binder-tag styles are
 * UNVERIFIED (R-SONG-VALUES-OTHER-STYLES: the probe sees a word only where the measured style's trope has the tag).
 */
export function songOfMosesAttribs(style: Style): ((verse: VerseRef, word: number) => string[]) | null {
  const values = new Set<string>();
  for (const t of style.tropes.values()) for (const c of t.contexts) if (c.attrs.SONG_OF_MOSES) values.add(c.attrs.SONG_OF_MOSES);
  const named = songTableFor(values);
  if (![...values].some((v) => v.toUpperCase() === 'TRUE')) return named;
  const ranges = new Map<string, Array<[number, number]>>();
  for (const m of style.melodies) {
    if (m.type.toUpperCase() !== 'TIP' || !/'Song of Moses'/i.test(m.tip ?? '')) continue;
    const r = /^([0-9]?[A-Z]+)(\d+):(\d+)$/i.exec(m.loc.trim());
    const book = r && BOOK_CODES[r[1].toUpperCase()];
    if (!r || !book) continue;
    const k = verseKey({ book, chapter: Number(r[2]), verse: Number(r[3]) });
    ranges.set(k, [...(ranges.get(k) ?? []), [m.startWord - 1, m.endWord - 1]]);
  }
  if (!ranges.size) return null;
  // R-SONG-TRUE-CLOSING (reference b34 2, Spiro): the original also sings the Song melody on the Common table's verse-closing
  // words (SofPasuk/EndOfBook) where the style has no TIP (Spiro: 14:29 w10-11, 14:31 w14-15, 15:21 w8-11). Spiro's TIPs
  // inside the Song start exactly where that table's SofPasuk run starts (9 of 9 verses both list), so the TIPs display
  // the same word set; ZakefKaton words are not closing words and lie before the TIPs (15:2 w7-8, 15:16 w10-11): excluded.
  // VERIFIED (reference b42 runtime probe, TRUE contexts at 466, speak-b42): in Spiro and Rosowsky the words the probe changes
  // are exactly this rule's words that a TRUE context reaches (in Rosowsky every one of them); without the closing words
  // the probe is red at 14:29, with only the TIPs of the Common table's verses red at 15:3.
  for (const [k, rs] of Object.entries((songOfMoses.tables as unknown as Record<string, SongTable>).Chabad.verses))
    for (const [a, b, tag] of rs) if (/SofPasuk$|EndOfBook$/.test(tag)) ranges.set(k, [...(ranges.get(k) ?? []), [a - 1, b - 1]]);
  return (verse, word) => {
    return (ranges.get(verseKey(verse)) ?? []).some(([a, b]) => word >= a && word <= b) ? ['SONG_OF_MOSES'] : [];
  };
}

type SongTable = { measuredIn: string; verses: Record<string, Array<[number, number, string]>> };
/** R-SONG-VALUES: the reference b31 runtime probe's per-word table(s) for a style whose SONG_OF_MOSES values are `values`
 *  (a table applies when the style uses any of its tags), as a word function (0-based lettered words), or null. */
function songTableFor(values: Set<string>): ((verse: VerseRef, word: number) => string[]) | null {
  const tables = Object.values(songOfMoses.tables as unknown as Record<string, SongTable>)
    .filter((t) => Object.values(t.verses).some((rs) => rs.some(([, , tag]) => values.has(tag))));
  if (!tables.length) return null;
  return (verse, word) => {
    const k = verseKey(verse), out: string[] = [];
    for (const t of tables) for (const [a, b, tag] of t.verses[k] ?? []) if (word >= a - 1 && word <= b - 1) out.push(tag);
    return out;
  };
}

/**
 * R-JOURNEY-VALUES (resolved, reference b35 runtime probe; docs/M2-RESEARCH.md): the CONTEXT IN_JOURNEY="1"/"2" value a word
 * takes comes from no data file (Weisberg's NUM10/NUM33 Journeys entries are value-less TIPs): the original applies a
 * fixed per-word table, which the reference measured as it did the Song's (b31 1): a copy of tropedef.xml with one unique pitch
 * per value, Play to end of Aliyah over Num 10:11-34, 10:35-11:29 and 32:20-33:49, Weisberg and Binder identical. The
 * measurement is src/data/journeys.json: a word it lists carries the value ("1" or "2"), which the style's IN_JOURNEY
 * contexts match (attrHolds: the passage value as is). Applied in every style that has IN_JOURNEY contexts (14 Torah
 * styles). Gated byte for byte in Weisberg and Binder (golden b35, b31 3a); the other 12, J.Jacobson and N.Schwartz
 * (whose own MELODY ATTRIB JOURNEYS1/2 entries keep their R-ATTRIB-FIRST path) among them, are UNVERIFIED
 * (R-JOURNEY-VALUES-OTHER-STYLES). Jacobson's b25-2 capture (Num 33:1-49) stays byte for byte with the table on.
 */
export function journeysAttribs(style: Style): ((verse: VerseRef, word: number, sungBefore?: VerseRef | null) => string[]) | null {
  if (![...style.tropes.values()].some((t) => t.contexts.some((c) => c.attrs.IN_JOURNEY !== undefined))) return null;
  const verses = journeys.verses as unknown as Record<string, Array<[number, number, string]>>;
  return (verse, word, sungBefore) => {
    if (JOURNEY_CARRY.on && sungBefore !== undefined && isJourneyCarry(verse) && !(sungBefore ? isTextBefore(sungBefore, verse) : JOURNEY_CARRY.atStart)) return [];
    return (verses[verseKey(verse)] ?? []).filter(([a, b]) => word >= a - 1 && word <= b - 1).map(([, , v]) => v);
  };
}

/** R-JOURNEY-CARRY's switches, for the gate's red checks only (in the app: on, and no carry at a call's start). `atStart`
 *  forces the carry onto a call that opens on a carry verse (b200a-1's red check). */
export const JOURNEY_CARRY = { on: true, atStart: false };
/**
 * R-JOURNEY-CARRY (reference b199 item 9): four verses of the table carry a value on w1 only, the value of the journey verse
 * before them (num 10:17 after 10:16, 33:13 after 33:12, 33:37 after 33:36, 33:47 after 33:46, all "2"): the run's value
 * carried onto the next verse's first word. The carry holds only when that verse before is the verse sung just before it
 * in the call: the previous verse of its part, or, for a part's first verse, the last verse of the part before. Golden
 * b199-9 (Binder, In Israel Masei 30-Jul-2022 "Shabbat Triennial year 1", Num 33:1-49 in seven, Maftir 33:47-49) sings
 * 33:47 w1 WA/Y.IS:(73W. (a tipcha) twice: in Sh'vi'i after 33:46 with the carry, TIPCHA IN_JOURNEY="2" `^C8 C8` (marks
 * 1441-1443, all 277 Hz), and opening the Maftir after Sh'vi'i's 33:49 with TIPCHA DEFAULT `^a8 a10 C12 g8` (`V AH<326,233>
 * | YY IY S<233> | 'U<326,233>- 'U<245,277>- 'U<326,207>`, marks 1558-1562; ours sang the carry again, two marks fewer:
 * 0..1674 against the reference's 0..1676). The same golden sings 33:37 w1 with the carry where Shishi opens after Chamishi's
 * 33:36 (marks 1095-1097): a part boundary with the verse before sung just before keeps it, as the b35 probe measured
 * inside one part. Whole journey verses (an entry past w1) are untouched. Reach in the catalogue: the Maftir 33:47-49 of
 * Masei Triennial years 1 and 2 and of Mattot+Masei year 2, and the three Maftir lists that open on 33:47 (call start).
 * A call that starts on a carry verse (nothing sung before it: a Maftir list or a custom range opening there; a Play from a
 * later tab is the whole call, sliced, R-PLAY-LATER-TAB) sings no carry: VERIFIED by golden b200a-1 (reference batch 200 addendum,
 * bead tt-68t5: a custom Torah range NUM33:47-33:49 in Binder, 0..118 / 4,569 B; marks 0-4, w1 WA/Y.IS:(73W., sing TIPCHA
 * DEFAULT at 233, 233, 233, 277, 207 Hz, byte for byte; with the carry forced on at the call's start it goes red).
 */
export function isJourneyCarry(verse: VerseRef): boolean {
  const verses = journeys.verses as unknown as Record<string, Array<[number, number, string]>>;
  const own = verses[verseKey(verse)], prev = verses[verseKey({ ...verse, verse: verse.verse - 1 })];
  return !!own && !!prev && own.length === 1 && own[0][0] === 1 && own[0][1] === 1 && prev.some(([, , v]) => v === own[0][2]);
}
const isTextBefore = (a: VerseRef, b: VerseRef) => a.book === b.book && a.chapter === b.chapter && a.verse === b.verse - 1 && !a.coda;
