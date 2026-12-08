import type { RenderedWord, Segment } from '../core/notation/render';
import { mugrashPaired, tokenizeWord } from '../core/notation/tokenize';
import { wordTrope, tropeFor, NON_TROPE_CODES, type WordTrope } from '../core/tropes/dispatch';
import { DISJUNCTIVE } from '../core/melody/units';
import { syllabifyWord } from '../core/syllables/syllabify';
import type { Part, SedrotOption } from '../core/catalog/sedrot';

/** One drawable run of a word. A word split by a line break inside it (e.g. inside a maqaf
 *  compound) yields two pieces with the same `key`. `ketiv` holds the written-form (ketiv)
 *  segments that are drawn as a small superscript just before this piece (the qere); they are not
 *  a word of their own: no slot, no click target. */
export type Piece = { key: string; verse: number; word: number; segments: Segment[]; ketiv?: Segment[]; vn?: string;
  /** the line ends here at a paragraph marker (P): it is drawn start-aligned */ paraEnd?: true;
  /** a paragraph marker (P petucha / S setuma) follows this word in its verse: drawn after it in the stacked layout
   *  only (tt-eed, shots/6nr/10a, 10c); the other layouts draw nothing for it */ pmark?: 'P' | 'S';
  /** the continuous reading (ui/doc.ts): the tab's boxed Hebrew aliyah name, drawn just before this, its first word */
  box?: string;
  /** the continuous reading: a Simchat Torah section's Hebrew name, drawn inline and unboxed before this word (doc.ts
   *  SECTION_LABEL, R-SECTION-LABEL-INLINE) */ label?: string;
  /** this is the first word of tab `tabStart` (a tab click scrolls here) */ tabStart?: string;
  /** on a line's first piece: the line is the TAIL of a scroll line (R-RUN-TAIL), drawn end-aligned */ tail?: true };

/**
 * R-RUN-TAIL (reference b56 item 3, 3-num36-maftir-trope-colours-full.png): a run that starts after a heading ("(Reading
 * continues with an earlier verse:)") at a word that does not start a scroll line draws that line where it is in the
 * scroll: at the line's END. Num 36:11's first word וַתִּהְיֶינָה ends a scroll line begun in 36:10; the shot draws it
 * alone at the left, the right empty. Exo 40:34 (40:33 ends `P?`) starts a line: drawn from the right as usual.
 * `prev`: the words of the verse before the run's first verse in the book (null: the book's first verse). True when
 * that verse's last word does not end with the data's line break. UNVERIFIED: a tail of several words (ours packs them
 * at the end, unjustified); a reading's own first line (no heading) starting mid-line (ours: not a tail).
 */
export function startsMidLine(prev: readonly Pick<RenderedWord, 'segments'>[] | null): boolean {
  const w = prev?.at(-1);
  return !!w && w.segments.at(-1)?.t !== 'break';
}
export type LaidVerse = { chapter: number; verse: number; words: RenderedWord[] };

/** Verse label shown before a verse's first word: `ch:v` at a chapter start or the range start,
 *  otherwise `v`. */
export function verseLabel(v: LaidVerse, first: boolean): string {
  return first || v.verse === 1 ? `${v.chapter}:${v.verse}` : String(v.verse);
}

/**
 * Splits a reading into display lines (`offset`: the index of verses[0] in the view, for the piece keys; the first
 * verse always gets its `ch:v` label). With `breaks` on, a line ends exactly at each `break`
 * segment (including one inside a word); with it off, everything is one flowing line and breaks
 * are dropped. Paragraph marker words (P/S) are not drawn.
 */
export function layoutLines(verses: LaidVerse[], breaks: boolean, offset = 0): Piece[][] {
  const lines: Piece[][] = [];
  let cur: Piece[] = [];
  verses.forEach((v, i) => {
    const vi = i + offset;
    let label: string | undefined = verseLabel(v, i === 0);
    // Ketiv segments waiting for the qere that follows them (in this verse).
    let pending: Segment[] = [];
    v.words.forEach((w, wi) => {
      // A paragraph marker (P) or an empty word draws nothing, but its line break still ends the line: Gen 1:5 `P?`
      // ends the row "ויהי־בקר יום אחד", and 1:6 starts the next (m6-english-select-tohu.png). That row is the end of a
      // paragraph: drawn start-aligned, not justified (`paraEnd` on its last piece).
      if (w.para || w.hebrew === '') {
        const prev = cur.at(-1) ?? lines.at(-1)?.at(-1);
        if (w.para && prev?.verse === vi) prev.pmark = w.para;
        if (breaks && w.segments.some((s) => s.t === 'break') && cur.length) {
          if (w.para) cur[cur.length - 1].paraEnd = true;
          lines.push(cur);
          cur = [];
        }
        return;
      }
      let segs: Segment[] = [];
      // Ketiv text is pulled out of the word: it rides as a superscript on the qere piece.
      const ketivSegs = w.segments.filter((s) => s.kq === 'ketiv' && s.t !== 'break');
      const rest = w.segments.filter((s) => !(s.kq === 'ketiv' && s.t !== 'break'));
      pending = pending.concat(ketivSegs);
      // A word that still holds its own ketiv but no qere (e.g. `)E75T-*ketiv`) hands it on.
      const hasDrawn = rest.some((s) => s.t !== 'break');
      const defer = ketivSegs.length > 0 && !rest.some((s) => s.kq === 'qere');
      let attach: Segment[] | undefined;
      if (hasDrawn && !defer && pending.length) { attach = pending; pending = []; }
      const flush = () => {
        if (!segs.length) return;
        // The inverted nun (Num 10:35) stands before the verse number: the label goes on the next word (6nr 2a).
        const nun = segs.every((s) => s.t === 'invertedNun');
        cur.push({ key: `${vi}.${wi}`, verse: vi, word: wi, segments: segs, ...(attach && { ketiv: attach }), ...(label && !nun && { vn: label }) });
        if (!nun) label = undefined;
        attach = undefined;
        segs = [];
      };
      for (const s of rest) {
        if (s.t !== 'break') { segs.push(s); continue; }
        if (!breaks) continue;
        flush();
        if (cur.length) lines.push(cur);
        cur = [];
      }
      flush();
    });
    // A ketiv with no qere after it in the verse: draw it on the last piece rather than lose it.
    if (pending.length && cur.length) {
      const last = cur[cur.length - 1];
      last.ketiv = [...(last.ketiv ?? []), ...pending];
    }
  });
  if (cur.length) lines.push(cur);
  return lines;
}

/**
 * "Stack major trope groups onto separate lines" (M6 part 2): the words, with no data line breaks, one line per
 * phrase (core/tropes/colors.ts versePhrases: the verse's trope phrases matched to the translation's `^` chunks, the
 * same phrases the selection box and the English pane use). Evidence: the user's guide (help/ViewOptions.html,
 * image060/062/066, Num 22:2–3): "inserts line breaks after important phrases in the Hebrew text. The English
 * translation is formatted the same way": each stacked line has its English chunk beside it, and a new verse starts a
 * new line. `phraseOf(verse, word)` is the phrase index (−1: none; such a word stays on the current line).
 */
export function stackLines(verses: LaidVerse[], phraseOf: (verse: number, word: number) => number, offset = 0): Piece[][] {
  return splitLines(layoutLines(verses, false, offset), (a, b) => a.verse !== b.verse || phraseOf(b.verse, b.word) !== phraseOf(a.verse, a.word)
    && phraseOf(b.verse, b.word) >= 0);
}
/** One line per verse (the paired columns of "STaM:Left<|>Tropes:Right" when the data's line breaks are not drawn). */
export const verseLines = (verses: LaidVerse[], offset = 0): Piece[][] => splitLines(layoutLines(verses, false, offset), (a, b) => a.verse !== b.verse);
/** One column of the paired Tikkun flow: each word's drawn width (0: the word is not drawn in this column, so it takes
 *  no gap either), the least gap between two drawn words, and the column's width. All px. */
export type FlowColumn = { widths: readonly number[]; gap: number; width: number; /** room taken before line 0's first word */ lead?: number };
/**
 * "STaM:Left<|>Tropes:Right" without the data's line breaks (shots/6nr/4b, bead tt-9ab): both columns flow across the
 * verses as paired lines holding the same words. Greedy: a line takes the next word unless that would overflow EITHER
 * column (a word alone on its line stays, however wide). Returns the index of each line's first word (always 0 first).
 */
export function pairedWrap(cols: readonly FlowColumn[]): number[] {
  const n = Math.max(0, ...cols.map((c) => c.widths.length));
  const starts: number[] = [];
  let used = cols.map((c) => c.lead ?? 0), any = cols.map(() => false);
  for (let i = 0; i < n; i++) {
    const w = cols.map((c) => c.widths[i] ?? 0);
    const add = cols.map((c, k) => (w[k] > 0 ? w[k] + (any[k] ? c.gap : 0) : 0));
    if (i > 0 && cols.some((c, k) => used[k] + add[k] > c.width)) {
      starts.push(i);
      used = w.slice(); any = w.map((x) => x > 0);
      continue;
    }
    if (i === 0) starts.push(0);
    add.forEach((a, k) => { if (a > 0) { used[k] += a; any[k] = true; } });
  }
  return starts;
}
/** Lines → the same pieces in order, re-cut at `starts` (indexes into the flattened pieces; paragraph ends dropped). */
export function flowLines(lines: readonly Piece[][], starts: readonly number[]): Piece[][] {
  const flat = lines.flat().map(({ paraEnd: _p, ...q }) => q);
  return starts.map((s, i) => flat.slice(s, starts[i + 1] ?? flat.length)).filter((l) => l.length);
}
/** Lines → lines, cut also between two consecutive pieces where `cut(prev, next)` holds; paragraph ends are dropped. */
function splitLines(lines: Piece[][], cut: (a: Piece, b: Piece) => boolean): Piece[][] {
  const out: Piece[][] = [];
  for (const line of lines) {
    let cur: Piece[] = [];
    line.forEach((p, i) => {
      if (i > 0 && cut(line[i - 1], p) && cur.length) { out.push(cur); cur = []; }
      const { paraEnd: _p, ...q } = p;
      cur.push(q);
    });
    if (cur.length) out.push(cur);
  }
  return out;
}

/** R-STATUS-AZLA-MILRA (core/tropes/dispatch.ts tropeFor): the word's 61 stands on its last syllable, by the engine's
 *  syllables (the syllable its 61 stresses); undefined when no syllable carries it. */
function milra61(raw: string): boolean | undefined {
  const s = syllabifyWord(tokenizeWord(raw));
  const i = s.findIndex((x) => x.accent === '61');
  return i < 0 ? undefined : i === s.length - 1;
}

/** Trope of each word in a verse; `prevTrope` chains over drawn words and restarts per verse. */
export function verseTropes(words: RenderedWord[], tehillim: boolean): (WordTrope | null)[] {
  let prev: string | null = null;
  // A 75 before the verse's last word is a meteg, not the silluq: Ps 150:3 `13HA75L:L25W./HW.` is DECHI (m6-ps150 shots:
  // it closes a white group), not SILLUQ.
  const last = words.map((w) => !w.para && w.accents.length > 0).lastIndexOf(true);
  const out = words.map((w, i) => {
    if (w.para) return null;
    // R-KADMA-PESIK-LETTER (core/melody/units.ts wordUnits): `6305` on one letter (Ps 32:8, 36:7) is a MUNACH and no
    // paseq; the original's status bar names Ps 32:8 )A&:K.I75YL/:KF6305 "MUNACH" (b9 README)
    const own0 = /6305/.test(w.raw) ? w.accents.flatMap((c, k, all) => (c === '63' && all[k + 1] === '05' ? ['74'] : c === '05' && all[k - 1] === '63' ? [] : [c])) : w.accents;
    // R-MUGRASH-LETTER (core/notation/tokenize.ts mugrashLetter): 11 and 81 on one letter without `=` is a MUNACH; the
    // original's status bar names Ps 35:14 w4 K.A/):ABEL-11)"81M "MUNACH" (b36 5)
    // (or 11 and 71: Ps 119:61 w4 "MUNACH with REVIA GADOL", b53 5d)
    const pc = tehillim ? mugrashPaired(tokenizeWord(w.raw)) : null;
    const own = pc ? own0.flatMap((c) => (c === pc ? ['74'] : c === '11' ? [] : [c])) : own0;
    const acc = i === last ? own : own.filter((c) => c !== '75');
    const before = prev;
    const m61 = acc.includes('61') ? milra61(w.raw) : undefined;
    const t = wordTrope(acc, { tehillim, prevTrope: prev, milra61: m61 });
    prev = t?.name ?? null;
    if (!t) return t;
    const names = accentNames(acc, tehillim, before, m61);
    // the status bar's parts: only when they end on the word's own trope (else the plain name)
    return names.length && names[names.length - 1] === t.name ? { ...t, parts: names.map((name) => ({ name, ctx: { onWordBefore: [], onWordAfter: [] } })) } : t;
  });
  // R-LEGARMEH-REVIA (reference b58, pausal colours only): in prose a munach with a paseq is a legarmeh (orange, its paseq
  // orange) only where the next disjunctive is REVIA, as the grammars have it: Esth 1:2 כשבת ׀, 1:5 ובמלואת ׀
  // (m6-esther), Lam 1:1 איכה ׀ (text/6-eichah-colours-full.png); Ruth 1:2 שני־בניו ׀ before מחלון וכליון (mahpakh,
  // PASHTA) has a GREEN munach and a black paseq (text/6-ruth-colours-full.png), a munach with a paseq. UNVERIFIED: the
  // status bar's name for it (bead tt-5y9h; ours still "MUNACH LEGARMEH").
  if (!tehillim) out.forEach((t, i) => {
    if (t?.name !== 'MUNACH' || !t.beforePesik) return;
    const next = out.slice(i + 1).find((x) => x && DISJUNCTIVE.has(x.name) && !(x.name === 'MUNACH' && x.beforePesik));
    if (next && next.name !== 'REVIA') out[i] = { ...t, paseqOnly: true };
  });
  // where each accent stands in the verse (NameCtx): its word's other accents, and the verse's neighbours
  const flat = out.flatMap((t) => t?.parts ?? []);
  let k = 0;
  for (const t of out) {
    const ps = t?.parts ?? [];
    ps.forEach((p, j) => {
      const at = k + j;
      p.ctx = { onWordBefore: ps.slice(0, j).map((x) => x.name).reverse(), onWordAfter: ps.slice(j + 1).map((x) => x.name), alone: ps.length === 1,
        prev: flat[at - 1]?.name ?? null, prev2: flat[at - 2]?.name ?? null, next: flat[at + 1]?.name ?? null, next2: flat[at + 2]?.name ?? null };
    });
    k += ps.length;
  }
  return out;
}

/**
 * The word whose box word `wi` is in: itself, or (Tehillim) the word before it when the two carry one oleh ve-yored,
 * the OLEH (60) the last accent of the word before and the yored (71, MERCHA) the first of this one. The pair is ONE
 * box: Ps 31:19 &IP:T"60Y $F71QER, stepping onto שָׁקֶר selects שִׂפְתֵי שָׁקֶר as one grey box, status
 * "OLEH-VEYORED" (TAAMEI_EMET MERCHA AFTER_OLEH_VALUE; OLEH VALUE), and שָׁקֶר cannot be selected alone (reference b18 2c).
 * The same pair the chant takes as one disjunctive (core/melody/units.ts R-OLEH-YORED, on one word or on two). 21 such (33 before R-BOX-OLEH-ALONE, b60)
 * pairs in Psalms, all on adjacent words, each yored word with that one accent. Captured: 31:19, and (reference b30 4) 1:3
 * (AL-PAL:G"60Y MF71YIM (a maqaf group as the oleh word) and 30:10 )"60L $F71XAT, each one box "OLEH-VEYORED"
 * (tests/unit/status-b30.test.ts). UNVERIFIED: the other 30; the pair on one word is one word already (b9: Ps 22:26).
 */
export function boxHead(tropes: readonly (WordTrope | null)[], wi: number, tehillim: boolean): number {
  if (!tehillim || wi < 1) return wi;
  const me = tropes[wi]?.parts, before = tropes[wi - 1]?.parts;
  // R-BOX-OLEH-ALONE (reference b60, tehillim/steps/ps44-step27/28-status.png): only an oleh alone on its word makes the box.
  // Ps 44:4 LO)-HOW$I93Y(F60H L./F71MOW, a galgal and the oleh on one word, are two stops, "GALGAL" then "OLEH-VEYORED".
  return me?.[0]?.name === 'MERCHA' && before?.length === 1 && before[0].name === 'OLEH' ? wi - 1 : wi;
}

/**
 * Every accent of a word, named (internal names), in order: what the status bar names "X with Y" (reference b12 5). One
 * accent written with two signs counts once: 75 + 00 (SOF_PASUK; a 75 elsewhere is a meteg), 14 + 62
 * (TELISHA_GEDOLA_AND_GERSHAYIM), 33 + 03 (the double pashta, named by its 03 as wordTrope does), and the same name
 * twice in a row (82 + 02, zarqa's two signs). Meteg, paseq and the invisible companions are no accents.
 */
export function accentNames(accents: readonly string[], tehillim: boolean, prevTrope: string | null, milra61?: boolean): string[] {
  const kept = accents.filter((c) => !NON_TROPE_CODES.has(c) && c !== '05');
  const hasSof = kept.includes('00');
  const last75 = kept.lastIndexOf('75');
  const out: string[] = [];
  let prev = prevTrope;
  kept.forEach((c, i) => {
    let name: string | null;
    if (c === '00') name = 'SOF_PASUK';
    else if (c === '75') name = !hasSof && i === last75 && i === kept.length - 1 ? tropeFor(c) : null;
    else if (c === '33' && kept.slice(i + 1).includes('03')) name = null;
    else if (c === '62' && kept[i - 1] === '14') { out.pop(); name = tropeFor('1462'); }
    else name = tropeFor(c, { tehillim, prevTrope: prev, milra61 });
    if (name === null || out[out.length - 1] === name) return;
    out.push(name);
    prev = name;
  });
  return out;
}

/**
 * Tehillim stichographic layout (bead tt-4lr), from m3c-psalm150-staff.png and the data: a Psalm verse is drawn one
 * data line (`?`) per row, start-aligned (right) and NOT justified; the standalone `=` gap words at the start of a
 * continuation line indent it (one `=` one step, `= =` two: Ps 150:1 is "הללו יה ׀" / "= הללו־אל בקדשו" /
 * "= = הללוהו ברקיע עזו׃", the original's three rows stepping left); the first row's verse number hangs in the
 * right margin. The "|" seen in the original is the data's paseq (`05`), not a drawn divider. Only with line breaks on.
 */
export const stichographic = (book: string, lineBreaks: boolean): boolean => book === 'psa' && lineBreaks;

/**
 * Paragraph layout (bead tt-wi9): the Hebrew is one continuous paragraph at a smaller size, the verse numbers inline
 * and small, and the data's line breaks (`?`) are not drawn. Observed for Eichah and Ruth (shots/m5/m5-6-eichah-open.png,
 * m5-6-ruth-end-text.png) and for the Noach haftarah (shots/m3e-haftarah-noach-opening.png); NOT for Esther
 * (m3d-esther-opening.png: one data line per row, like Torah) nor Torah nor Tehillim. What separates them is the
 * option's WRAPPED attribute: Eichah, Ruth and the haftarot are WRAPPED="FALSE", Esther, Torah and Tehillim "TRUE".
 * UNVERIFIED for the unseen ones: Shir HaShirim is WRAPPED="FALSE" (paragraph); Kohelet is WRAPPED="TRUE" in every
 * option, so it keeps the line layout (the guess "all of Ruth-Koheles-ShirHashirim" would make it a paragraph).
 */
export const paragraphLayout = (o: Pick<SedrotOption, 'wrapped'>): boolean => !o.wrapped;
/** Whether the text pane draws the data's line breaks: the "line breaks" preference, never in paragraph layout. */
export const drawnLineBreaks = (o: Pick<SedrotOption, 'wrapped'>, lineBreaks: boolean): boolean => lineBreaks && !paragraphLayout(o);

/**
 * "(Reading continues with an earlier verse:)": above a tab that starts at or before the verse the previous tab ends on
 * (same book), i.e. a section that repeats verses just read. Observed on the B'reisheet Maftir 6:5-8 after Sh'vi'i
 * 5:25-6:8 (bonus-maftir-tab-display.png) and on the Shabbat HaGadol haftarah's R2 MAL3:23 after R1 MAL3:4-24
 * (docs/OBSERVED.md batch 10); the megillot's folded repeat (Part.again) gets it too. Where the original draws the whole
 * reading as one text, our text pane shows one tab at a time, so the label heads the tab.
 */
export const CONTINUES_EARLIER = '(Reading continues with an earlier verse:)';
export function continuesEarlier(tabs: readonly Part[], key: string): boolean {
  const i = tabs.findIndex((t) => t.key === key);
  if (i <= 0) return false;
  const prev = tabs[i - 1].range, cur = tabs[i].range;
  if (prev.book !== cur.book) return false;
  return cur.from.ch < prev.to.ch || (cur.from.ch === prev.to.ch && cur.from.v <= prev.to.v);
}
/**
 * "(Reading continues with a later verse:)": above a tab that starts past the verse after the previous tab's last one
 * (same book), i.e. a section that skips ahead. Observed (reference msg 50724, shots gv/1c): Mishpatim's Shabbat Shekalim
 * Maftir EXO30:11-16 after Sh'vi'i EXO23:26-24:18. A tab in another book gets neither label, only its [Book] heading
 * (gv/2c Mikeitz's Sh'vi'i NUM28:9 after Shishi GEN43:16-44:17; gv/3c Tazria+M'tzora's Maftir NUM28:9 after LEV15:33).
 * "The verse after" is v+1 in the same chapter or v1 of the next chapter (the previous tab is assumed to end its
 * chapter then; we keep no verse counts here). Confirmed by batch 5 (reference msg 50921, shots b5/yhk-2a..2c, R-CONTINUES-LATER)
 * beyond the Maftir: the Tenth of Tevet Public Fast Day's Levi EXO34:1 after Kohen EXO32:14, Yitro's haftarah (Most
 * Ashkenazim) Section 2 ISA9:5, and Vayigash triennial year 1's annual Maftir GEN47:25.
 */
export const CONTINUES_LATER = '(Reading continues with a later verse:)';
export function continuesLater(tabs: readonly Part[], key: string): boolean {
  const i = tabs.findIndex((t) => t.key === key);
  if (i <= 0) return false;
  const prev = tabs[i - 1].range, cur = tabs[i].range;
  if (prev.book !== cur.book) return false;
  const { ch, v } = cur.from;
  if (ch < prev.to.ch || (ch === prev.to.ch && v <= prev.to.v)) return false; // earlier (or the same verse)
  const next = (ch === prev.to.ch && v === prev.to.v + 1) || (ch === prev.to.ch + 1 && v === 1);
  return !next;
}
/** The heading of a tab's text: its sedrot note in parentheses (RnNOTE), else the "continues earlier/later" label,
 *  else none. */
export function tabHeading(tabs: readonly Part[], key: string): string | null {
  const t = tabs.find((x) => x.key === key);
  if (t?.note) return `(${t.note})`;
  if (continuesEarlier(tabs, key)) return CONTINUES_EARLIER;
  return continuesLater(tabs, key) ? CONTINUES_LATER : null;
}
/** The Maftir tab's section label: a vertical boxed מפטיר in the right margin beside its first line
 *  (bonus-maftir-tab-display.png). On every Maftir tab; seen only on one that repeats verses (UNVERIFIED otherwise). */
export const MAFTIR_LABEL = 'מפטיר';

/** One English chunk group of the English pane: phrase `phrase` of verse `verse` (an index into the view's verses). */
export type EnRef = { verse: number; phrase: number };
/**
 * The English pane beside the line layout: per Hebrew line, the phrases (core/tropes/colors.ts versePhrases) that
 * BEGIN on that line, in order. Observed (m6-english-select-tohu.png, m6-esther-*-b.png, m6-ps150-*): each row of
 * English starts level with its Hebrew line and holds the translation of the phrases whose first word is on it, so a
 * line where no phrase begins has no English (Gen 1:5 "ויהי־בקר יום אחד").
 */
export function englishRows(lines: readonly (readonly { verse: number; word: number }[])[],
  phraseOf: (verse: number, word: number) => number): EnRef[][] {
  const seen = new Set<string>();
  return lines.map((line) => {
    const row: EnRef[] = [];
    for (const p of line) {
      const ph = phraseOf(p.verse, p.word);
      if (ph < 0) continue;
      const k = `${p.verse}.${ph}`;
      if (seen.has(k)) continue;
      seen.add(k);
      row.push({ verse: p.verse, phrase: ph });
    }
    return row;
  });
}
/**
 * The flow layouts' visual lines (tt-5ny): the words as the browser wrapped them, from their tops in document order.
 * A word starts a new line when its top is below the current line's by more than half its height. `top`/`height` are
 * measured (ReadingView); the result feeds englishRows, as the data's lines do in the line layout.
 */
export function visualLines<T extends { top: number; height: number }>(words: readonly T[]): { top: number; words: T[] }[] {
  const out: { top: number; words: T[] }[] = [];
  for (const w of words) {
    const cur = out.at(-1);
    if (cur && w.top - cur.top <= w.height / 2) cur.words.push(w);
    else out.push({ top: w.top, words: [w] });
  }
  return out;
}
/**
 * The English paragraphs of the flow layouts (tt-5ny, shots/5ny a1/b1/c1): each starts level with its Hebrew line
 * (`targets`, from the column top) unless the paragraph before it still runs there; then it follows that one
 * (UNVERIFIED: no overflowing paragraph in the shots). Returns each paragraph's top margin, given the paragraphs'
 * heights and where the first would sit with no margins (`start`).
 */
export function paragraphMargins(targets: readonly number[], heights: readonly number[], start = 0): number[] {
  let y = start;
  return targets.map((t, i) => {
    const top = Math.max(y, t);
    const m = top - y;
    y = top + heights[i];
    return m;
  });
}
/** The English verse label: `(1)1:` at a chapter start or the view's first verse, else `2:` (m6 shots). */
export const englishLabel = (v: { chapter: number; verse: number }, first: boolean): string =>
  first || v.verse === 1 ? `(${v.chapter})${v.verse}:` : `${v.verse}:`;
