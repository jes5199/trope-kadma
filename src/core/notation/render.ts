// Token[] → Unicode Hebrew. Pure; applies the display rulings (data-rulings/notation-rulings.json,
// docs/NOTATION-RULINGS.md). Accent glyphs come from ACCENTS in symbols.ts, which
// tests/corpus/notation.test.ts keeps equal to the rulings JSON; nothing is copied by hand here.
//
// Output is NOT normalized (callers choose). Within a letter the marks are ordered: shin/sin dot,
// dagesh/rafe, vowel, puncta (52/53), accents (source order, but 13/14 last); marks after a `carry` `_` (Jerusalem's hiriq, which
// has no yod of its own) follow all of those. WLC orders that case inconsistently; NFC makes both
// sides equal, which is what the WLC check compares.
import { ACCENTS, BRACKETS, CONSONANTS, DOUBLED_STRESS, TUTORIAL_BRACKETS, VOWELS } from './symbols';
import { tokenizeWord, type Mark, type Token } from './tokenize';

export type RenderOptions = {
  /** Reader's book code (`psa` etc.). `82` draws U+0598 only in Psalms; elsewhere it is invisible. */
  book?: string;
  /** Dev toggle: draw `unknown-hidden` codes (`]3 ]N ]L`) as ⟦raw⟧. */
  showUnknown?: boolean;
  /** "Show doubled accents once": the WLC rendering, the stress copies 31/24/44 invisible. Default (false): both
   *  copies, as the original draws them (symbols.ts DOUBLED_STRESS; tt-woc, owner request). */
  doubledOnce?: boolean;
};

export type KqKind = 'ketiv' | 'qere';

/**
 * One drawable piece of a word, in reading order. Concatenating every segment's `text` gives
 * `RenderedWord.hebrew`.
 * - `letter`: one consonant cluster (base letter, final form where due, then its points).
 *   `size` comes from `]5`/`]6`, `suspended` from `]7`.
 * - `maqaf` `־`; `sofPasuq` `׃` (after the word's last letter); `paseq` ` ׀` (with its leading
 *   space, after the sub-word that carries `05`); `invertedNun` `׆`.
 * - `gap`: the stichographic gap word `=`; text is an em space, the UI may style it wider.
 * - `unknown`: ⟦raw⟧. Unrecognised input is always shown; `unknown-hidden` codes only with
 *   `showUnknown`.
 * - `break`: display line break (`?`); text ''. It can sit inside a maqaf compound (`-?`).
 * `kq` is set on every segment after a `*` (ketiv) or `**` (qere) token, until the next one.
 */
export type Segment = {
  t: 'letter' | 'maqaf' | 'sofPasuq' | 'paseq' | 'comma' | 'invertedNun' | 'gap' | 'unknown' | 'break';
  text: string;
  size?: 'large' | 'small';
  suspended?: boolean;
  kq?: KqKind;
  /**
   * A `letter` that carries visible accents: its text split into runs, in text order, each accent glyph a run of its own
   * with its code (`acc`); concatenating the runs gives `text`. For trope-mark colouring (M6): the UI draws a mark in a
   * colour by layering, never by a span around the mark (docs/UNICODE-DISPLAY.md G2).
   */
  runs?: { text: string; acc?: string }[];
};

export type RenderedWord = {
  /** The Kinnor source word. */
  raw: string;
  /** Plain rendering (concatenated segment text). Size/suspension/kq/breaks need `segments`. */
  hebrew: string;
  segments: Segment[];
  /** Every accent code in source order, including invisible companions (for trope dispatch). */
  accents: string[];
  /** The word ends with a line break (the last segment is a `break`). Breaks inside the word are
   *  only in `segments`. */
  lineBreakAfter: boolean;
  /** `P`/`S` paragraph marker word: draws nothing (the screenshot shows nothing for P). */
  para?: 'P' | 'S';
  /** First ketiv/qere flag in the word. Display rule: see renderVerse. */
  kq?: KqKind;
};

const FINAL: Record<string, string> = { K: 'ך', M: 'ם', N: 'ן', P: 'ף', C: 'ץ' };
const SHIN_DOT = '\u05C1', SIN_DOT = '\u05C2';
const MARK_GLYPH = { dagesh: '\u05BC', rafe: '\u05BF' } as const;
const SOF_PASUQ = '00', PASEQ = '05';
const unk = (raw: string, kq?: KqKind): Segment => ({ t: 'unknown', text: `⟦${raw}⟧`, ...(kq && { kq }) });

/** Glyph for an accent code on a letter, or null when it draws nothing here. */
function accentGlyph(code: string, opts: RenderOptions): string | null {
  const a = ACCENTS[code];
  if (!a) return null;
  if (a.ruling === 'psalms-only') return opts.book === 'psa' ? a.unicode : null;
  if (!opts.doubledOnce && DOUBLED_STRESS[code]) return DOUBLED_STRESS[code].unicode;
  return a.unicode;
}

const ORDER: Record<Mark['kind'], number> = { carry: -1, dagesh: 1, rafe: 1, vowel: 2, accent: 4 };
/**
 * Accents drawn after the letter's other accents when two share a letter. WLC order, checked by
 * scripts/check-wlc.ts: dechi/telisha gedola last (gen 5:29 w5 `14ZE62H`: gershayim, then telisha);
 * mugrash 11 stays first (psa 11:1 `11=N81W` = mugrash, then revia, 138 cases).
 */
const ACCENT_LAST = new Set(['13', '14']);
function rank(m: Mark): number {
  if (m.kind !== 'accent') return ORDER[m.kind];
  if (ACCENTS[m.code]?.ruling === 'mark') return 3; // puncta dots before accents (WLC order)
  return ACCENT_LAST.has(m.code) ? 5 : 4;
}

/** The letter's text as runs (see Segment.runs): plain text, with each drawn accent glyph a run of its own. */
function letterRuns(ch: string, marks: Mark[], final: boolean, opts: RenderOptions): { text: string; acc?: string }[] {
  const runs: { text: string; acc?: string }[] = [];
  const add = (text: string, acc?: string) => {
    if (!text) return;
    const last = runs[runs.length - 1];
    if (!acc && last && !last.acc) last.text += text;
    else runs.push(acc ? { text, acc } : { text });
  };
  let out = (final && FINAL[ch]) || CONSONANTS[ch];
  if (ch === '$') out += SHIN_DOT;
  if (ch === '&') out += SIN_DOT;
  const carryAt = marks.findIndex((m) => m.kind === 'carry');
  const own = carryAt < 0 ? marks : marks.slice(0, carryAt);
  const carried = carryAt < 0 ? [] : marks.slice(carryAt + 1);
  const glyph = (m: Mark): string => {
    switch (m.kind) {
      case 'vowel': return VOWELS[m.code];
      case 'dagesh': case 'rafe': return MARK_GLYPH[m.kind];
      case 'accent': return m.code === SOF_PASUQ || m.code === PASEQ ? '' : accentGlyph(m.code, opts) ?? '';
      default: return '';
    }
  };
  // Stable sort by class: a prepositive accent arrives first in source order but is drawn last.
  const sorted = own.map((m, i) => [m, i] as const).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]);
  add(out);
  const put = (m: Mark) => add(glyph(m), m.kind === 'accent' ? m.code : undefined);
  for (const [m] of sorted) put(m);
  for (const m of carried) put(m); // the phantom yod's points, after the letter's own
  return runs;
}

type LetterTok = Extract<Token, { t: 'letter' }>;
/**
 * Holam male: MC writes it `OW` (holam on the consonant, then a bare vav); Unicode/WLC put the
 * holam dot on the vav (`L/O74W` → לֹ֣ו is wrong, ל֣וֹ is right). Move the holam onto the next
 * letter of the same sub-word when that letter is a vav with no vowel and no dagesh of its own
 * (a vav with a vowel is consonantal: `Y:HOWF91H`, `$OWE73H` keep the holam where it is).
 * Accents stay on the consonant. Returns new tokens; the input is not mutated.
 */
function holamMale(toks: Token[]): Token[] {
  const out = toks.map((t) => (t.t === 'letter' ? { ...t, marks: [...t.marks] } : t));
  for (let i = 0; i < out.length; i++) {
    const a = out[i];
    if (a.t !== 'letter') continue;
    const carryAt = a.marks.findIndex((m) => m.kind === 'carry');
    const o = a.marks.findIndex((m, k) => m.kind === 'vowel' && m.code === 'O' && (carryAt < 0 || k < carryAt));
    if (o < 0) continue;
    let j = i + 1;
    while (j < out.length && (out[j].t === 'sep' || out[j].t === 'bracket' || out[j].t === 'delim')) j++;
    const b = out[j] as LetterTok | undefined;
    if (!b || b.t !== 'letter' || b.ch !== 'W' || b.marks.some((m) => m.kind === 'vowel' || m.kind === 'dagesh')) continue;
    b.marks.unshift(a.marks.splice(o, 1)[0]);
  }
  return out;
}

/** Render one tokenized word. */
export function renderTokens(raw: string, toks: Token[], opts: RenderOptions = {}): RenderedWord {
  const segments: Segment[] = [];
  const accents: string[] = [];
  let para: 'P' | 'S' | undefined;
  let kq: KqKind | undefined, firstKq: KqKind | undefined;
  // Index of each sub-word's last letter token, so final forms survive trailing ] / ? tokens.
  const lastLetter = new Set<number>();
  let lastInSub = -1;
  toks.forEach((t, i) => {
    if (t.t === 'letter') lastInSub = i;
    else if (t.t === 'maqaf') { if (lastInSub >= 0) lastLetter.add(lastInSub); lastInSub = -1; }
  });
  if (lastInSub >= 0) lastLetter.add(lastInSub);
  toks = holamMale(toks);

  let lastLetterSeg: Segment | null = null; // nearest preceding consonant (for ]5 ]6)
  let subLetters: { ch: string; seg: Segment }[] = []; // current sub-word (for ]7)
  let paseqPending = false, sofPending = false, commaPending = false;
  const flushSubWordEnd = () => {
    if (paseqPending) segments.push({ t: 'paseq', text: ' \u05C0', ...(kq && { kq }) });
    paseqPending = false;
  };
  const push = (s: Segment) => segments.push(kq ? { ...s, kq } : s);

  toks.forEach((t, i) => {
    switch (t.t) {
      case 'letter': {
        for (const m of t.marks) {
          if (m.kind !== 'accent') continue;
          accents.push(m.code);
          // A blessing's `V:` melody code ends its word with a sof pasuq (blessing-before.png: הַמְבֹרָךְ׃ for
          // HAM.:BORFK:V:04, תּוֹרָתוֹ׃ for T.OWRFTOWV:24 mid-phrase; no ׃ for HF(OWLFMVl15).
          if (m.code === SOF_PASUQ || m.code.startsWith('V:')) sofPending = true;
          if (m.code === PASEQ) paseqPending = true;
        }
        const runs = letterRuns(t.ch, t.marks, lastLetter.has(i), opts);
        const seg: Segment = { t: 'letter', text: runs.map((r) => r.text).join(''), ...(runs.some((r) => r.acc) && { runs }) };
        push(seg);
        lastLetterSeg = segments[segments.length - 1];
        subLetters.push({ ch: t.ch, seg: lastLetterSeg });
        break;
      }
      case 'maqaf':
        flushSubWordEnd();
        push({ t: 'maqaf', text: '\u05BE' });
        subLetters = [];
        break;
      case 'linebreak': push({ t: 'break', text: '' }); break;
      case 'kq':
        kq = t.kind;
        firstKq ??= t.kind;
        break;
      case 'bracket': {
        const rule = BRACKETS[t.code] ?? TUTORIAL_BRACKETS[t.code];
        if (rule === 'enlarged-letter' || rule === 'small-letter') {
          const size = rule === 'enlarged-letter' ? 'large' : 'small';
          if (lastLetterSeg) lastLetterSeg.size = size;
          else push(unk(']' + t.code));
        } else if (rule === 'suspended-letter') {
          // Not positional (n=1, psa 80:14 w3 `MI/Y.F92(AR]7`: WLC suspends the ayin, 2nd-to-last).
          // Rule: the sub-word's last ayin, else the nearest preceding consonant.
          const target = [...subLetters].reverse().find((l) => l.ch === '(')?.seg ?? lastLetterSeg;
          if (target) target.suspended = true;
          else push(unk(']' + t.code));
        } else if (rule === 'comma') {
          commaPending = true;
        } else if (rule === 'unknown-hidden') {
          if (opts.showUnknown) push(unk(']' + t.code));
        } else if (rule === undefined) push(unk(']' + t.code));
        // 'invisible' (editorial notes, ]+ ]- hints) and a stray ]8: nothing.
        break;
      }
      case 'para': para = t.kind; break;
      case 'gap': push({ t: 'gap', text: '\u2003' }); break;
      case 'invertedNun': push({ t: 'invertedNun', text: '\u05C6' }); break;
      case 'unknown': push(unk(t.raw)); break;
      // sep `/`, delim `=`, colbreak `!`, segstart `@`: not drawn.
      default: break;
    }
  });
  // Word-final paseq / sof pasuq: after the last letter, but before a trailing line break.
  const tail: Segment[] = [];
  if (paseqPending) tail.push({ t: 'paseq', text: ' \u05C0', ...(kq && { kq }) });
  if (sofPending) tail.push({ t: 'sofPasuq', text: '\u05C3', ...(kq && { kq }) });
  if (commaPending) tail.push({ t: 'comma', text: ',' });
  let at = segments.length;
  while (at > 0 && segments[at - 1].t === 'break') at--;
  segments.splice(at, 0, ...tail);
  const hebrew = segments.map((s) => s.text).join('');
  const out: RenderedWord = {
    raw, hebrew, segments, accents,
    lineBreakAfter: segments.length > 0 && segments[segments.length - 1].t === 'break',
  };
  if (para) out.para = para;
  if (firstKq) out.kq = firstKq;
  return out;
}

/** Render one Kinnor word to a plain Unicode string. */
export function renderWord(word: string, opts: RenderOptions = {}): string {
  return renderTokens(word, tokenizeWord(word), opts).hebrew;
}

/**
 * Render a verse's text, one RenderedWord per space-separated word.
 *
 * Ketiv/qere: both forms are rendered, each flagged `kq`. The display rule is live-observed in the
 * original app (sibling repo, branch `feasibility`: docs/evidence/ketiv-qere-1ki1-27.png, 1KI 1:27;
 * status bar "Trope: ZAKEF KATON" on clicking the qere): the qere is the main word (full size, with
 * vowels and cantillation, dark green); the ketiv is a small green superscript just before the qere
 * in reading order, keeping whatever partial pointing Kinnor gives it. The UI does this grouping in
 * ui/layout.ts. */
export function renderVerse(text: string, opts: RenderOptions = {}): RenderedWord[] {
  return text.split(' ').filter(Boolean).map((w) => renderTokens(w, tokenizeWord(w), opts));
}
