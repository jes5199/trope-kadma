// A prayer's text as Tefillah Trainer 2.1 lays it out (tt-co6). Pure. Evidence: shots/tef21 (demo-*.png,
// dd-youare.png, vhu-rachum-after-play.png), docs/PRAYERS.md §6. One PrayerWord per space-separated word of `Heb`, keyed
// as the chant keys its marks (`${verse}.${word}`, core/melody/units.ts prepareVerses), so a sung mark finds its word.
//
// OBSERVED in the shots:
// - rows: a `?` ends a display row; verses run on in one row until one (Kaddish: "…רַבָּא. אָמֵן." in one row, its V1
//   ends `].` and V2 `].?`). Each row: the English on the left, the Hebrew on the right.
// - punctuation: `],` → ",", `].` → ".", `]:` → ":" (dd-youare.png "וְאִמְרוּ:", 2009 data `00]:`); the `00` verse end
//   draws nothing (no sof pasuq); no te'amim are drawn (demo-ashrei.png: the 2009 Ashrei carries them, none shows).
// - the English goes with the Hebrew clause by clause: a Hebrew clause ends at `],` `].` `]:` `];` `]!` `]^`, an
//   English one at `,` `.` `;` `:` `!` `?` or `^`; `~` is a comma that ends no clause; `^` draws nothing. (Avot V2:
//   12 clauses each; "God of Avraham, God of Yitzchak and God of Yaakov;" is the row of `…YA(:AQOB],?`; Kaddish V3.)
// - the rubric above a verse is its `Desc` (Avot "Said standing: …", Kaddish "This Kaddish is typically recited …",
//   `\r` a line break); `Opt` is not shown (Kaddish V2 "Congregation responds:" is not on screen).
// - "-Cong" in small type before a verse the congregation says and the reader does not (Kaddish V2, V5: Chaz "NO …",
//   Cong "ALOUD …"); a verse both say (Ein Keiloheinu), or the reader alone, has no label.
// - a short raised red bar after the word that ends a phrase (EOP="MINOR" on its note or on the rest after it);
// - the nusach symbols (teal, over the syllable whose note carries a Motif_Tag), see NUSACH_SYMBOLS.
// GUESSES (UNVERIFIED): `];` → ";", `]!` → "!" (no shot shows them); `]^` draws nothing (no shot shows one; it is a
// clause end, as `^` in the English); with "stack" off a row ends only at a verse's end; when the clause counts differ
// the verse's whole English goes with its first clause; labels for Resp and the other Chaz/Cong values.
import { renderTokens } from '../../core/notation/render';
import { tokenizeWord, type Token } from '../../core/notation/tokenize';
import type { VerseIn } from '../../core/melody/units';
import { syllableIndex } from '../../core/prayers/chant';
import type { Prayer } from '../../core/prayers/parse';

/** Motif_Tag → the nusach symbol drawn over the syllable (SimaneiNusach.html names the 18 symbols). `seen`: the tag's
 *  symbol was matched in a shot (demo-*.png, vhu-rachum-after-play.png, the user guide's MotifsTab.jpg); the others are
 *  drawn as their raw character, UNVERIFIED which symbol they are. */
export const NUSACH_SYMBOLS: Readonly<Record<string, { glyph: string; name: string; seen: boolean }>> = {
  P: { glyph: '◀', name: 'Triangle', seen: true },
  '>': { glyph: '◁', name: 'Hollow Triangle', seen: true },
  M: { glyph: '■', name: 'Square', seen: true },
  N: { glyph: '□', name: 'Hollow Square', seen: true },
  O: { glyph: '●', name: 'Circle', seen: true },
  '{': { glyph: '←', name: 'Left-Arrow', seen: true },
  '[': { glyph: '||', name: 'Double Lines', seen: true },
  I: { glyph: '|||', name: 'Triple Lines', seen: true },
  '~': { glyph: '~', name: 'Tilde', seen: true },
  U: { glyph: '∪', name: 'Upward "U"', seen: true },
  J: { glyph: 'ᑕ', name: 'Hook', seen: true },
  X: { glyph: '×', name: '"X"', seen: true },
};
export const symbolFor = (tag: string) => NUSACH_SYMBOLS[tag] ?? { glyph: tag, name: `Motif tag ${tag} (UNVERIFIED symbol)`, seen: false };

export type SylPiece = { text: string; syl: number };
export type PrayerWord = {
  key: string; verse: number; word: number;
  /** the drawn text by syllable (syl -1: before the first syllable's letters) */ pieces: SylPiece[];
  hebrew: string;
  /** punctuation drawn after the word ("," "." ":" …) */ punct: string;
  /** a Hebrew clause ends here (the English clause it pairs with) */ clauseEnd: boolean;
  lineBreakAfter: boolean;
  /** nusach symbols: syllable → Motif_Tag */ tags: { syl: number; tag: string }[];
  /** a phrase-end bar after the word */ barAfter: boolean;
  /** "-Cong" before this word */ cong: boolean;
};
export type EngClause = { text: string; keys: string[] };
export type PrayerRow = { rubric: string[]; words: PrayerWord[]; eng: EngClause[] };

const PUNCT: Record<string, string> = { ',': ',', '.': '.', ':': ':', ';': ';', '!': '!', _: '-' };
const CLAUSE = new Set([',', '.', ':', ';', '!', '^']);

/** The word's Hebrew without te'amim, sof pasuq, layout codes or line breaks, split by syllable. */
export function wordPieces(raw: string, syllables: readonly { letters: [number, number] }[]): { pieces: SylPiece[]; punct: string; clauseEnd: boolean; lineBreakAfter: boolean } {
  const toks = tokenizeWord(raw).map((t): Token => (t.t === 'letter' ? { ...t, marks: t.marks.filter((m) => m.kind !== 'accent') } : t));
  const r = renderTokens(raw, toks);
  const letterIdx = toks.flatMap((t, i) => (t.t === 'letter' ? [i] : []));
  const sylOf = (ti: number) => syllables.findIndex((s) => ti >= s.letters[0] && ti <= s.letters[1]);
  const pieces: SylPiece[] = [];
  let k = 0, cur = -1;
  for (const s of r.segments) {
    if (s.t === 'unknown' || s.t === 'break' || s.t === 'sofPasuq' || s.t === 'comma') continue;
    if (s.t === 'letter') { const i = letterIdx[k++]; const sy = i === undefined ? -1 : sylOf(i); if (sy >= 0) cur = sy; }
    const last = pieces[pieces.length - 1];
    if (last && last.syl === cur) last.text += s.text; else pieces.push({ text: s.text, syl: cur });
  }
  let punct = '', clauseEnd = false;
  for (const m of raw.matchAll(/\](.)/g)) {
    if (PUNCT[m[1]]) punct += PUNCT[m[1]];
    if (CLAUSE.has(m[1])) clauseEnd = true;
  }
  return { pieces, punct, clauseEnd, lineBreakAfter: r.lineBreakAfter };
}

/** The English split into clauses (`~` → ",", `^` dropped; see the header). */
export function englishClauses(eng: string): string[] {
  const out: string[] = [];
  let cur = '';
  for (let i = 0; i < eng.length; i++) {
    const c = eng[i];
    if (c === '^') { if (cur.trim()) out.push(cur.trim()); cur = ''; continue; }
    cur += c === '~' ? ',' : c;
    if (/[,.;:!?]/.test(c) && (i + 1 === eng.length || /\s/.test(eng[i + 1]))) { if (cur.trim()) out.push(cur.trim()); cur = ''; }
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

/** The verse is the congregation's alone (Chaz "NO …", Cong "ALOUD …" / "LOUD …"): "-Cong". */
export const congOnly = (chaz: string, cong: string) => /^NO\b/.test(chaz) && /^(ALOUD|LOUD)\b/.test(cong);

/** The music's marks on the words: Motif_Tag per syllable, EOP phrase ends (on a note, or on the rest after one). */
export function musicMarks(p: Prayer, verses: VerseIn[]): { tags: Map<string, { syl: number; tag: string }[]>; bars: Set<string> } {
  const syls = syllableIndex(verses);
  const tags = new Map<string, { syl: number; tag: string }[]>(), bars = new Set<string>();
  let last: string | null = null;
  for (const e of p.elems) {
    if (e.kind === 'rest') { if (e.eop && last) bars.add(last); continue; }
    // a spoken prayer's syllables have no notes ('unset') but carry EOP too (Kaddish Yatom: the bars of demo-kaddish-yatom.png)
    if ((e.kind !== 'note' && e.kind !== 'unset') || e.lyr < 0 || e.lyr >= syls.length) continue;
    const s = syls[e.lyr];
    const key = `${s.verse}.${s.word}`;
    last = key;
    if (e.motif) tags.set(key, [...(tags.get(key) ?? []), { syl: s.syl, tag: e.motif }]);
    if (e.eop) bars.add(key);
  }
  return { tags, bars };
}

/** The prayer's rows. `verses`: prayerVerses(p) (the chant's syllabification). */
export function prayerRows(p: Prayer, verses: VerseIn[], o: { stack?: boolean } = {}): PrayerRow[] {
  const stack = o.stack ?? true;
  const { tags, bars } = musicMarks(p, verses);
  const rows: PrayerRow[] = [];
  let row: PrayerRow = { rubric: [], words: [], eng: [] };
  const close = () => { if (row.words.length || row.rubric.length) rows.push(row); row = { rubric: [], words: [], eng: [] }; };
  p.verses.forEach((v, vi) => {
    const desc = v.desc.split(/\r\n?|\n/).map((l) => l.trim()).filter(Boolean);
    if (desc.length) { if (row.words.length) close(); row.rubric = desc; }
    const raws = v.heb.split(' ').filter(Boolean);
    const words: PrayerWord[] = raws.map((raw, wi) => {
      const key = `${vi}.${wi}`;
      const w = wordPieces(raw, verses[vi]?.words[wi]?.syllables ?? []);
      return { key, verse: vi, word: wi, ...w, hebrew: w.pieces.map((x) => x.text).join(''), tags: tags.get(key) ?? [], barAfter: bars.has(key),
        cong: wi === 0 && congOnly(v.chaz, v.cong) };
    });
    // clause by clause; the whole English with the first clause when the counts differ (GUESS)
    const hcl: string[][] = [];
    let cur: string[] = [];
    words.forEach((w, i) => { cur.push(w.key); if (w.clauseEnd || i === words.length - 1) { hcl.push(cur); cur = []; } });
    const ecl = englishClauses(v.eng);
    const pairs: EngClause[] = ecl.length === hcl.length ? ecl.map((t, i) => ({ text: t, keys: hcl[i] }))
      : ecl.length ? [{ text: ecl.join(' '), keys: words.map((w) => w.key) }] : [];
    const engAt = new Map(pairs.map((c) => [c.keys[0], c]));
    words.forEach((w, i) => {
      const c = engAt.get(w.key);
      if (c) row.eng.push(c);
      row.words.push(w);
      if (w.lineBreakAfter && (stack || i === words.length - 1)) close();
    });
  });
  close();
  return rows;
}

/** The title's Hebrew (HName): no te'amim; `=` a space, `]_` a dash (demo-weekday-avot.png "שְׁמוֹנֶה עֶשְׂרֵה - אָבוֹת"). */
export function titleHebrew(hname: string): string {
  return hname.split(' ').filter(Boolean).map((raw) => {
    const w = wordPieces(raw, []);
    return (w.pieces.map((x) => x.text).join('') + w.punct).replace(' ', '').trim();
  }).filter(Boolean).join(' ');
}
