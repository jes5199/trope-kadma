// M6 "What you see": trope-group colours, pausal-power mark colours, and the phrases that the selection box and the
// English pane use. Pure. Evidence: docs/OBSERVED.md batch 13 (shots/m6, reference msg 50522).
import { DOUBLED_STRESS } from '../notation/symbols';
import type { WordTrope } from './dispatch';

// ---------------------------------------------------------------------------------------------------------------
// Trope-group colours ("Highlight trope groups colors on Trope text")

/** The original's colour table ("Customize highlight colors", m6-color-table.png), in its order (row by row), with the
 *  default colour of each entry. The keys are the trope data's names (tropenames3.xml CHR NAME, tropedef TROPE_GROUP). */
export const COLOR_TABLE = [
  { key: 'SOF_PASUK', label: 'Sof Pasuk', def: 'Aqua' },
  { key: 'ETNACHTA', label: 'Etnachta', def: 'Fuchsia' },
  { key: 'ZAKEF_KATON', label: 'Zakef Katon', def: 'Yellow' },
  { key: 'REVIA', label: 'Revia', def: 'White' },
  { key: 'TEVIR', label: 'Tevir', def: 'White' },
  { key: 'SEGOL', label: 'Segol', def: 'White' },
  { key: 'GERESH', label: 'Geresh', def: 'White' },
  { key: 'GERSHAYIM', label: 'Gershayim', def: 'White' },
  { key: 'TELISHA_GEDOLA', label: 'Telisha Gedola', def: 'White' },
  { key: 'ZAKEF_GADOL', label: 'Zakef Gadol', def: 'White' },
  { key: 'PAZER', label: 'Pazer', def: 'White' },
  { key: 'SHALSHELET', label: 'Shalshelet', def: 'White' },
  { key: 'KARNEI_FARAH', label: 'Karne Fara', def: 'White' },
  { key: 'END_OF_ALIYAH', label: 'End of Aliyah', def: 'Blue' },
  { key: 'END_OF_BOOK', label: 'End of Book', def: 'Gray' },
] as const;
export type GroupKey = (typeof COLOR_TABLE)[number]['key'];

/**
 * The colour entries and the RGB the original paints for them, sampled from the shots (the swatches in
 * m6-customize-colors.png and shots/m523/m523-table-after-*.png, and the word backgrounds in m6-gen-a-highlight-groups-a,
 * m523-gen-highlight-ten-palette-a). They are NOT the HTML values of the names (Aqua is 70FFFF, not 00FFFF). The table
 * shows two different blues, both labelled "Blue": the Version 5 End of Aliyah 112,112,255 and the Version 6 Etnachta
 * 127,179,255 (id LightBlue here). Pink is the swatch value (no word painted Pink is in a shot). Purple is the drop-down
 * item's colour (shots/en6/2-color-dropdown-open.png; no word painted Purple is in a shot: UNVERIFIED as painted).
 */
export const COLOR_NAMES: Readonly<Record<string, readonly [number, number, number]>> = {
  White: [255, 255, 255], Aqua: [112, 255, 255], Fuchsia: [255, 144, 255], Yellow: [255, 255, 112], Blue: [112, 112, 255],
  Gray: [192, 192, 192], Red: [255, 128, 128], LightBlue: [127, 179, 255], Orange: [255, 191, 128], Green: [112, 255, 112],
  Pink: [232, 196, 229], Salmon: [255, 202, 191], Purple: [176, 74, 176],
};
/**
 * The colour drop-down, in its order: exactly these 12 names and Cancel (shots/en6/2-color-dropdown-open.png, reference msg
 * 50735: CONFIRMED the full list). Its one "Blue" is the Version 6 blue (127,179,255); the Version 5 Blue 112,112,255 is
 * not offered, only set by the defaults (End of Aliyah).
 */
export const COLOR_MENU = ['White', 'Aqua', 'Fuchsia', 'Purple', 'Pink', 'Red', 'Yellow', 'LightBlue', 'Orange', 'Salmon', 'Green', 'Gray'] as const;
/** A slot's drop-down: the original's 12 names (COLOR_MENU), and the slot's own colour when the menu has no such entry
 *  (the Version 5 Blue of End of Aliyah), hidden, so the closed box still reads "Blue". */
export const colorOptions = (current: string): string[] =>
  (COLOR_MENU as readonly string[]).includes(current) || !COLOR_NAMES[current] ? [...COLOR_MENU] : [...COLOR_MENU, current];
/** The label the original prints for a colour entry. */
export const colorLabel = (id: string): string => (id === 'LightBlue' ? 'Blue' : id);
export type GroupColors = Record<GroupKey, string>;
export const DEFAULT_GROUP_COLORS: GroupColors = Object.fromEntries(COLOR_TABLE.map((e) => [e.key, e.def])) as GroupColors;
const palette = (set: Partial<GroupColors>): GroupColors =>
  ({ ...Object.fromEntries(COLOR_TABLE.map((e) => [e.key, 'White'])), ...set }) as GroupColors;
/**
 * The three buttons under the table (reference msg 50527, shots/m523/m523-table-after-*.png). "Use Version 5 color defaults"
 * sets exactly the launch defaults; the tooltips are as shown (the ten button's is cut off in the shot after "trope").
 */
export const PALETTES: readonly { label: string; tip: string; colors: GroupColors }[] = [
  { label: 'Use Version 5 color defaults', tip: 'Sets Version 5 default trope colors', colors: DEFAULT_GROUP_COLORS },
  { label: 'Use five default colors', tip: 'Sets Version 6 default highlight colors for four kinds of trope groups. Other groups remain white.',
    colors: palette({ SOF_PASUK: 'Red', ETNACHTA: 'LightBlue', ZAKEF_KATON: 'Yellow', REVIA: 'Orange', END_OF_ALIYAH: 'Salmon', END_OF_BOOK: 'Salmon' }) },
  { label: 'Use ten default colors', tip: 'Sets Version 6 default trope…',
    colors: palette({ SOF_PASUK: 'Red', ETNACHTA: 'LightBlue', ZAKEF_KATON: 'Yellow', REVIA: 'Orange', TEVIR: 'Green', SEGOL: 'Aqua',
      GERESH: 'Fuchsia', GERSHAYIM: 'Fuchsia', TELISHA_GEDOLA: 'Pink', ZAKEF_GADOL: 'Orange', PAZER: 'Pink', END_OF_ALIYAH: 'Salmon',
      END_OF_BOOK: 'Salmon' }) },
];

/** The selected word, with colours on, is its group colour darkened to 3/4 (pink 255,144,255 → 191,108,191; aqua →
 *  84,191,191; white → 191,191,191: m6-click-after-1/2, m6-ps150-a-…-a). */
export const darker = (c: readonly [number, number, number]): [number, number, number] =>
  [Math.round(c[0] * 0.75), Math.round(c[1] * 0.75), Math.round(c[2] * 0.75)] as [number, number, number];
export const rgb = (c: readonly number[]) => `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
/** The selection box without colours (the selected word) and the rest of its phrase (shown with English only). */
export const SEL_GREY = [200, 200, 200] as const;
export const PHRASE_GREY = [229, 229, 229] as const;

/**
 * Which colour group a word CLOSES, or null if it does not close one. Prose: the colour table's tropes (TIPCHA, PASHTA,
 * ZARKA, YETIV, legarmeh, the conjunctives do not close: Gen 1:1–1:8, Esther 1:1–6 in the shots). 61 after a kadma is
 * our AZLA, the same disjunctive accent as GERESH. Tehillim (emet accents, Psalm 150): SOF_PASUK, ETNACHTA, REVIA
 * (also with mugrash), DECHI and azla legarmeh (63 + paseq) close groups. OLEH (VEYORED) and ZARKA (tzinnor) words are
 * not filled (Psalm 1:3 על־פלגי, 1:1 הלך: shots/en6/5-psalm1-f1..f6; the reference's note called the OLEH VEYORED groups
 * Fuchsia, but every Fuchsia group of Psalm 1 ends at an ETNACHTA). Whether OLEH/ZARKA close a group or join the next
 * one is not visible (both white). UNVERIFIED: PAZER, SHALSHELET and the other legarmehs in Tehillim; they get groups
 * of their own, white (no table entry).
 */
const PROSE_CLOSER: Readonly<Record<string, GroupKey>> = {
  SOF_PASUK: 'SOF_PASUK', ETNACHTA: 'ETNACHTA', ZAKEF_KATON: 'ZAKEF_KATON', ZAKEF_GADOL: 'ZAKEF_GADOL', SEGOL: 'SEGOL',
  SHALSHELET: 'SHALSHELET', REVIA: 'REVIA', TEVIR: 'TEVIR', GERESH: 'GERESH', AZLA: 'GERESH', GERSHAYIM: 'GERSHAYIM',
  TELISHA_GEDOLA: 'TELISHA_GEDOLA', TELISHA_GEDOLA_AND_GERSHAYIM: 'GERSHAYIM', PAZER: 'PAZER', KARNEI_FARAH: 'KARNEI_FARAH',
};
const PSALM_CLOSER: ReadonlySet<string> = new Set(['SOF_PASUK', 'ETNACHTA', 'REVIA', 'DECHI', 'OLEH', 'ZARKA', 'PAZER', 'SHALSHELET']);
export function groupCloser(t: WordTrope | null, tehillim: boolean): string | null {
  if (!t) return null;
  if (!tehillim) return PROSE_CLOSER[t.name] ?? null;
  if (PSALM_CLOSER.has(t.name)) return t.name;
  return t.beforePesik && t.name !== 'PESIK' ? `${t.name}_LEGARMEH` : null;
}

export type WordGroup = { key: string; id: number };
/**
 * Each word's colour group: the group closed by the next closer at or after it in the verse (groupCloser). The part's
 * last group is END_OF_ALIYAH (Psalm 150:6 הללו־יה is Blue, m6-ps150-a-…-b.png; Psalm 1:6 תאבד, shots/en6/5-psalm1-f6) or
 * END_OF_BOOK at a book's end (Gen 50:26 ויישם בארון במצרים is Gray and the verse's earlier groups keep their colours,
 * shots/en6/4-vaychi-gen50-26-end-of-book.png; the flags are the chant's own, ui/chant.ts partFlagsFor). Words without a trope (paragraph
 * markers) get null. `id` numbers the groups across the verses.
 */
export function colorGroups(verses: readonly { tropes: readonly (WordTrope | null)[]; words?: readonly { hebrew: string; para?: unknown }[] }[],
  opts: { tehillim: boolean; endOfAliyah?: boolean; endOfBook?: boolean }): (WordGroup | null)[][] {
  let id = 0;
  const out = verses.map((v) => {
    // A word with no trope (a meteg-only word, e.g. 1 Kgs 1:27 w9) still belongs to the group of the next closer; only
    // paragraph markers and empty words have none.
    const isWord = (i: number) => !!v.tropes[i] || (!!v.words && !v.words[i]?.para && letterCount(v.words[i]?.hebrew ?? '') > 0);
    const res: (WordGroup | null)[] = new Array(v.tropes.length).fill(null);
    // backwards: a word takes the key of the nearest closer at or after it; the verse's trailing words (no closer
    // after them, e.g. an unusual verse end) take the verse-end group
    let key = 'SOF_PASUK';
    const keys: (string | null)[] = new Array(v.tropes.length).fill(null);
    const starts: boolean[] = new Array(v.tropes.length).fill(false);
    let last = -1;
    // Tehillim: the sof pasuk group holds the silluq word and the MERCHAs right before it, no other servant (Psalm 1,
    // shots/en6/5-psalm1-f1..f6: 1:2 יומם ולילה, 1:4 אשר־תדפנו רוח, 1:5 בעדת צדיקים are Aqua, but 1:1 ישב, 1:3 יצליח,
    // 1:6 תאבד alone, after a MUNACH; and Psalm 150:2 גדלו, 150:3 וכנור alone, m6-ps150-a-highlight-groups-a.png, which the
    // first reading of that shot missed). The words before start a group of their own, white (SILLUQ_LEAD: no table entry).
    let silluqServants = false;
    for (let i = v.tropes.length - 1; i >= 0; i--) {
      const t = v.tropes[i];
      if (!isWord(i)) continue;
      const c = t ? groupCloser(t, opts.tehillim) : null;
      if (c) { key = c; if (last >= 0) starts[last] = true; silluqServants = opts.tehillim && c === 'SOF_PASUK'; }
      else if (silluqServants && t && t.name !== 'MERCHA') { key = 'SILLUQ_LEAD'; if (last >= 0) starts[last] = true; silluqServants = false; }
      keys[i] = key;
      last = i;
    }
    if (last >= 0) starts[last] = true;
    for (let i = 0; i < v.tropes.length; i++) {
      if (keys[i] === null) continue;
      if (starts[i]) id++;
      res[i] = { key: keys[i]!, id };
    }
    return res;
  });
  if (opts.endOfAliyah || opts.endOfBook) {
    const v = out[out.length - 1];
    const lastG = v?.filter((g) => g).at(-1);
    if (lastG) for (const g of v) if (g && g.id === lastG.id) g.key = opts.endOfBook ? 'END_OF_BOOK' : 'END_OF_ALIYAH';
  }
  return out;
}

/** The background colour of a word's group (a closer not in the table is white). */
export function groupColor(key: string, colors: Partial<GroupColors>): readonly [number, number, number] {
  const name = (colors as Record<string, string | undefined>)[key];
  return COLOR_NAMES[name ?? 'White'] ?? COLOR_NAMES.White;
}

// ---------------------------------------------------------------------------------------------------------------
// Pausal power ("Color tropes to show pausal power"): the trope MARKS coloured, the letters not.

export type MarkColor = 'red' | 'orange' | 'green' | 'grey';
/** Sampled from m6-gen-b-pausal-a.png, m6-esther-b-pausal-a.png (and the grey positional copy in every shot). */
export const MARK_RGB: Readonly<Record<MarkColor, readonly [number, number, number]>> = {
  red: [238, 11, 22], orange: [255, 153, 50], green: [51, 153, 102], grey: [133, 133, 133],
};
/**
 * Pausal colour per accent code (prose). Seen: red SOF_PASUK/SILLUQ, ETNACHTA, ZAKEF_KATON, ZAKEF_GADOL (Esth 1:5),
 * SEGOL (Gen 1:7), REVIA; orange TIPCHA, PASHTA, TEVIR, ZARKA (Gen 1:7), YETIV, PAZER, GERESH/AZLA (Esth 1:2, 1:5), the
 * munach of a munach legarmeh and its paseq (Esth 1:2, 1:5); green MUNACH, MERCHA, DARGA, KADMA, MAPACH, TELISHA KETANA.
 * UNVERIFIED (not in the shots): SHALSHELET (red), GERSHAYIM, TELISHA GEDOLA, KARNEI FARAH (orange), MERCHA CHEFULAH,
 * YERACH BEN YOMO (green).
 */
const PROSE_LEVEL: Readonly<Record<string, MarkColor>> = {
  '00': 'red', '75': 'red', '92': 'red', '80': 'red', '85': 'red', '01': 'red', '65': 'red', '81': 'red',
  '73': 'orange', '03': 'orange', '33': 'orange', '91': 'orange', '02': 'orange', '10': 'orange', '83': 'orange', '61': 'orange',
  '62': 'orange', '14': 'orange', '84': 'orange',
  '74': 'green', '71': 'green', '94': 'green', '63': 'green', '70': 'green', '04': 'green', '72': 'green', '93': 'green',
  // the doubled accents' stress copies, as their accent (tt-woc): segol's red seen (Gen 1:7); the telishas' doubling is
  // seen (b7, black with colours off) and their pausal colours too (b8 5: Gen 2:7's 24 green, Gen 1:30's 44 orange,
  // the positional copies grey)
  '31': 'red', '24': 'green', '44': 'orange',
};
/**
 * Tehillim (Psalm 150, m6-ps150-b-pausal-*): red SILLUQ/SOF_PASUK, ETNACHTA; orange REVIA (with mugrash), DECHI, the azla
 * of an azla legarmeh (63 + paseq); green MERCHA, MUNACH; the mugrash (11) grey, as positional. Reference b60 below (oleh grey, its yored red, the revia by rank, the tarcha green, ...);
 * the rest as prose (PAZER orange seen in b60: 44:3 ידך, 90:4 שנים; GALGAL green, TZINNOR orange, ILLUY green).
 */
const PSALM_LEVEL: Readonly<Record<string, MarkColor>> = { ...PROSE_LEVEL, '81': 'orange', '13': 'orange', '64': 'green', '73': 'green', '65': 'green' };
/**
 * Reference b60 (tehillim/psN-colours-full.png and 3-*-full.png, Ps 3, 44, 79, 90, 131, sampled by pixel: tests/unit/
 * pausal-b60.test.ts), general rules for the Tehillim marks:
 * - R-TEH-POSITIONAL-GREY: the oleh (60) and the tzinnorit (82) are grey (133,133,133) in every mode, as the mugrash:
 *   Ps 90:1 איש־האלהים's oleh, 90:2 הרים's tzinnorit, in psN-plain-full.png and -colours-full.png alike. This supersedes b59's
 *   R-TEH-TZINNORIT-PLAIN (the tutor's small tzinnorit read as black: its pixels are this grey too, b59 text/4-teh-atnach-
 *   page-colours.png; uncoloured either way, so b59's gate holds).
 * - R-TEH-YORED-RED: the yored, the MERCHA (71) right after an oleh (on its word or the next), is red: 90:1 האלהים,
 *   79:1 לאסף, 131:1 לדוד, 44:4 למו.
 * - R-TEH-REVIA-RANK: a REVIA is red (REVIA GADOL, or the plain REVIA before the silluq: 44:2 שמענו, 79:1 בנחלתך,
 *   90:1 אדני and לנו) but orange as REVIA MUGRASH (a mugrash on its word: 3:1 בברחו) or REVIA KATAN (the oleh next:
 *   79:1 מזמור, 131:1 המעלות, 131:2 ודוממתי) — the names' own contexts (TAAMEI_EMET REVIA, names.ts).
 * - R-TEH-MAHPACH-LEGARMEH: the mahpach of a mahpach legarmeh (70 + paseq) is orange, as the azla legarmeh's: 3:1 מפני,
 *   44:2 אלהים, 44:3 אתה, 90:2 בטרם, 131:1 יהוה; its paseq stays black.
 * - TARCHA (73) and SHALSHELET KETANAH (65, no paseq) are green, conjunctives in the emet books: 79:1 שמו, 131:1 בגדלות,
 *   3:5 מהר; 3:3 ישועתה; SHALSHELET GEDOLAH (65 + paseq) red: 131:1 ולא־הלכתי.
 */
const TEH_GREY: ReadonlySet<string> = new Set(['11', '60', '82']);

export type MarkCtx = { codes: readonly string[]; trope: WordTrope | null; tehillim: boolean; pausal: boolean;
  /** this 75 is the verse's silluq (the last 75 of the verse's last word), not a meteg */ silluq?: boolean;
  /** "Show doubled accents once": the stress copy is not drawn, so the positional one is not greyed (tt-woc) */ doubledOnce?: boolean };
/**
 * The colour of one accent mark, or null for the text colour. The positional copy is grey in every mode: the pashta
 * (03) of a word that also has the stress copy (33), Gen 1:2 תֹהוּ, Esth 1:4 עֹשֶׁר (docs/OBSERVED.md batch 11), and the
 * mugrash (11) of Psalms. Metegs (35, 95, a 75 that is not the silluq) stay black.
 */
export function markColor(code: string, ctx: MarkCtx): MarkColor | null {
  if (code === '03' && ctx.codes.includes('33')) return 'grey';
  // segol / telisha drawn twice (tt-woc): the positional copy grey (Gen 1:7 את־הרקיע's segol over the last letter; b7:
  // Gen 2:7's telisha qetana at the word end, Gen 1:30's telisha gedola at the word start)
  if (!ctx.doubledOnce && Object.entries(DOUBLED_STRESS).some(([s, d]) => d.positional === code && ctx.codes.includes(s))) return 'grey';
  if (ctx.tehillim && TEH_GREY.has(code)) return 'grey';
  if (!ctx.pausal) return null;
  if (code === '35' || code === '95' || (code === '75' && !ctx.silluq)) return null;
  const legarmeh = !!ctx.trope?.beforePesik;
  if (ctx.tehillim && (code === '63' || code === '70') && legarmeh) return 'orange';
  if (ctx.tehillim && code === '65') return legarmeh ? 'red' : 'green';
  if (ctx.tehillim && code === '71' && ctx.trope?.parts?.some((p) => p.name === 'MERCHA' && p.ctx.prev === 'OLEH')) return 'red';
  if (ctx.tehillim && code === '81') {
    const r = ctx.trope?.parts?.find((p) => p.name === 'REVIA');
    if (r) return r.ctx.onWordBefore.includes('MUGRASH') || r.ctx.next === 'OLEH' || (r.ctx.alone && r.ctx.next2 === 'OLEH') ? 'orange' : 'red';
  }
  if (!ctx.tehillim && code === '74' && legarmeh && ctx.trope?.name === 'MUNACH' && !ctx.trope.paseqOnly) return 'orange';
  return (ctx.tehillim ? PSALM_LEVEL : PROSE_LEVEL)[code] ?? null;
}
/** The paseq after a munach legarmeh is orange with its munach (Esth 1:2 כשבת ׀, 1:5 ובמלואת ׀); other paseqs are black
 *  (Gen 1:5 after a mahpach; Ps 150:1 after an azla legarmeh; Ruth 1:2 after a munach that is no legarmeh,
 *  R-LEGARMEH-REVIA, reference b58). */
export const paseqColor = (ctx: MarkCtx): MarkColor | null =>
  ctx.pausal && !ctx.tehillim && ctx.trope?.name === 'MUNACH' && ctx.trope.beforePesik && !ctx.trope.paseqOnly ? 'orange' : null;

// ---------------------------------------------------------------------------------------------------------------
// Phrases: the selection box and the English spans

/**
 * The tropes that end a phrase of the selection box in the observed frames (sel-gen1_1-1_3, all 34 words of
 * Gen 1:1–1:4): SOF_PASUK, ETNACHTA, ZAKEF_KATON; not REVIA (1:2 והארץ…ובהו is one phrase), TEVIR (1:4), TIPCHA.
 * SEGOL, SHALSHELET and ZAKEF_GADOL are added by rank (UNVERIFIED). Used when a verse has no translation.
 */
const MAJOR: ReadonlySet<string> = new Set(['SOF_PASUK', 'ETNACHTA', 'ZAKEF_KATON', 'ZAKEF_GADOL', 'SEGOL', 'SHALSHELET', 'OLEH']);

/** The rank penalty of a phrase boundary (prose; versePhrases): none at ETNACHTA and the kings, then TIPCHA,
 *  REVIA, TEVIR, then the counts. Fitted to the stacked lines of shots/6nr (10a, 10b, 10c) and the English rows of m6-esther (1:5, 1:6). */
const STACK_PENALTY: Readonly<Record<string, number>> = {
  TIPCHA: 0.12, REVIA: 0.15, TEVIR: 0.22,
  GERESH: 0.25, AZLA: 0.25, GERSHAYIM: 0.25, TELISHA_GEDOLA: 0.25, TELISHA_GEDOLA_AND_GERSHAYIM: 0.25, PAZER: 0.25, KARNEI_FARAH: 0.25,
};

export type PhraseWord = { letters: number; trope: WordTrope | null };
export type Phrases = {
  /** phrase index per word (−1: not a word, e.g. a paragraph marker) */ ofWord: number[];
  /** the English chunks (xlat split on '^') of each phrase, in order; empty without a translation */ chunks: string[][];
};

/**
 * Splits a verse into phrases that match its English chunks (`xlat` split on '^'). The chunks are the translator's,
 * not one trope level: Gen 1:2's four chunks fall at ZAKEF/ETNACHTA, Esther 1:1's four at a REVIA too, Esther 1:5's
 * five at REVIA, PAZER, AZLA and ETNACHTA but not at its ZAKEF GADOL (the English pane of m6-esther-*-b.png puts each
 * chunk beside the Hebrew line where its words begin). Rule (ours, fitted to every chunk seen: Gen 1:1–1:4 frame by
 * frame, Esther 1:1–1:6 and Psalm 150 by the rows): a chunk boundary sits after a word that closes a colour group
 * (groupCloser) or on a TIPCHA, choosing the n−1 boundaries whose positions (letters before them) are nearest to the
 * chunks' share of the English (characters before them), in order, each weighed by its rank (STACK_PENALTY: v6's
 * stacked lines, shots/6nr 10a/10c, take an ETNACHTA or TIPCHA over a nearer TEVIR). Without a translation the phrases
 * are the MAJOR ones.
 */
export function versePhrases(words: readonly PhraseWord[], xlat: string, tehillim: boolean): Phrases {
  // every word, trope or not (a meteg-only word joins its neighbours' phrase); paragraph markers have no letters
  const idx = words.map((w, i) => (w.trope || w.letters > 0 ? i : -1)).filter((i) => i >= 0);
  const ofWord = new Array(words.length).fill(-1);
  const chunks = xlat.trim() ? xlat.split('^').map((c) => c.trim()) : [];
  if (!idx.length) return { ofWord, chunks: chunks.length ? [chunks] : [] };
  const lastWord = idx[idx.length - 1];
  const assign = (bounds: number[]) => { // bounds: word indices after which a phrase ends (ascending, < lastWord)
    let p = 0, b = 0;
    for (const i of idx) { ofWord[i] = p; if (b < bounds.length && bounds[b] === i) { p++; b++; } }
    return bounds.length + 1;
  };
  if (chunks.length <= 1) {
    if (chunks.length === 1) { assign([]); return { ofWord, chunks: [chunks] }; }
    const bounds = idx.filter((i) => i !== lastWord && !!words[i].trope && MAJOR.has(words[i].trope!.name));
    assign(bounds);
    return { ofWord, chunks: [] };
  }
  // The candidates: the colour-group closers, and (prose) TIPCHA. Each pays a penalty by rank (a share of the verse):
  // the stacked lines of v6 (shots/6nr/10a, 10c) break Gen 1:8 at its ETNACHTA, not the TEVIR nearer the English share,
  // and Num 22:3 at its TIPCHA מאד, not the nearer TEVIR העם; Esther 1:5 still takes REVIA, PAZER, AZLA (m6-esther).
  // Tehillim: only REVIA (mugrash) pays, as in prose: Psalm 150:3 breaks at its ETNACHTA שופר, not the REVIA הללוהו
  // after it (shots/c9c/psalm150 t012-t017; the two are equally near the English share). The other emet ranks: UNVERIFIED.
  const pen = (i: number) => (tehillim ? (words[i].trope?.name === 'REVIA' ? STACK_PENALTY.REVIA : 0) : STACK_PENALTY[words[i].trope?.name ?? ''] ?? 0);
  const cands = idx.filter((i) => i !== lastWord && (groupCloser(words[i].trope, tehillim) !== null || (!tehillim && words[i].trope?.name === 'TIPCHA')));
  const cum: number[] = [];
  let acc = 0;
  for (let i = 0; i < words.length; i++) { acc += words[i].letters; cum[i] = acc; }
  const L = acc || 1;
  const lens = chunks.map((c) => c.length + 1);
  const total = lens.reduce((a, b) => a + b, 0);
  const k = Math.min(chunks.length - 1, cands.length);
  const targets: number[] = [];
  let pre = 0;
  for (let j = 0; j < chunks.length - 1; j++) { pre += lens[j]; targets.push((L * pre) / total); }
  // when there are fewer boundaries than chunks, the last chunks share the last phrase: fit the first k targets
  const T = targets.slice(0, k);
  // DP over (target j, candidate c): cost of placing boundary j at candidate c, increasing
  const n = cands.length;
  const INF = 1e18;
  const cost: number[][] = Array.from({ length: k }, () => new Array(n).fill(INF));
  const from: number[][] = Array.from({ length: k }, () => new Array(n).fill(-1));
  for (let j = 0; j < k; j++) {
    let best = INF, bestAt = -1;
    for (let c = 0; c < n; c++) {
      if (j > 0 && c > 0 && cost[j - 1][c - 1] < best) { best = cost[j - 1][c - 1]; bestAt = c - 1; }
      const here = Math.abs(T[j] - cum[cands[c]]) / L + pen(cands[c]);
      if (j === 0) cost[0][c] = here;
      else if (bestAt >= 0) { cost[j][c] = best + here; from[j][c] = bestAt; }
    }
  }
  const bounds: number[] = [];
  if (k > 0) {
    let c = cost[k - 1].indexOf(Math.min(...cost[k - 1]));
    for (let j = k - 1; j >= 0; j--) { bounds.unshift(cands[c]); c = from[j][c]; }
  }
  const m = assign(bounds);
  const per: string[][] = Array.from({ length: m }, (_, p) => (p < m - 1 ? [chunks[p]] : chunks.slice(p)));
  return { ofWord, chunks: per };
}

/** Hebrew letters (consonants) in a string: the weight of a word in versePhrases. */
export const letterCount = (s: string): number => (s.match(/[א-ת]/g) ?? []).length;
