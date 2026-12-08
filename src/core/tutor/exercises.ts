// A tutorial's exercise lines (the R1 .TXT file) → what the exercise panel shows and chants. Pure.
//
// One line is one exercise (FLASHCARD: "Next exercise" picks another at random); for a WRAPPED="TRUE" lesson the whole
// file is one (parseExercises). A TWOLINE test file holds pairs: the first line of a pair is the symbols under empty boxes (`%71 %73 %74 %92 P?`: a box per word, carrying those accent
// codes), the second the words it stands for. The line format is the readings' Kinnor notation plus:
//   %HEB_VALUE_X%   the Hebrew name of trope X (tropenames3.xml HEB_VALUE: hebNames.ts)
//   {GEN:44:6}      where a word comes from (not shown); `@{Congregation chants:}` a caption (shown: phrases()).
//                   Neither is chanted.
//   ]S  ]B          on a word: the phrase closes an aliyah (]S, "End of Aliyah" lessons) or a book (]B, "End of Book").
//                   Ours: END_OF_ALIYAH, resp. END_OF_BOOK (with END_OF_ALIYAH, as the reader's TORAH_FLAGS), on that
//                   phrase. Gated byte for byte (R-TUTOR-CLOSE, tests/corpus/speak-tutor.test.ts): golden
//                   m591-torah-16B-endofbook (]B) and m591-torah-endofaliyah (13B.TXT, ]S).
//   P?              closes a phrase. A line with several (13B.TXT, 16B.TXT) is ONE exercise: a panel line per phrase,
//                   and one Play chants them all in one string, each phrase a verse of its own (`.]` then its rest),
//                   the marks numbered on (R-TUTOR-PHRASES, golden m591-torah-16B-endofbook).
//   V01 V:04 Vl15   a blessing's melody codes (core/notation/tokenize.ts; core/melody/tropeNames.ts isMelodyCode).
import type { ReadingRow } from '../readings';
import { wordTrope } from '../tropes/dispatch';
import { colorGroups } from '../tropes/colors';

export type Exercise = {
  /** the line shown first: the words (FLASHCARD) or the boxes (TWOLINE) */
  show: string;
  /** TWOLINE: the line Play reveals and chants; null for a FLASHCARD line (it chants `show`) */
  reveal: string | null;
};

export function exerciseLines(text: string): string[] {
  return text.split(/\r?\n/).map((l) => l.replace(/\s+$/, '')).filter((l) => l.trim() !== '');
}

/** The file → its exercises; a TWOLINE file's lines pair up. 10C.TXT (the Segol test) ends with one unpaired line,
 *  `%HEB_VALUE_SEGOL% P?` (the 7-box item's names line wrapped): an odd last line is dropped. CONFIRMED (R-TUTOR-ODD,
 *  reference msg 50739): the 7-box item draws 7 boxes, Play shows and chants SIX names, no SEGOL (10C-7box-before/after-play.png,
 *  golden gea-10C-7box, marks 0–28).
 *  `wrapped` (the lesson's WRAPPED="TRUE"): the whole file is ONE exercise, its lines in order (R-TUTOR-WRAPPED).
 *  Observed (reference msg 50602): "Blessing before Torah reading" (T18A.TXT, 5 lines) is shown whole and one Play chants
 *  all of it (golden m591-torah-blessing-before, 96 marks); 6B/6C (LESSON, 6 and 4 lines) show every line and chant them
 *  as one staff (singing-p1/p2.png). In training.xml every multi-line R1 file of a WRAPPED="TRUE" lesson is one of
 *  these kinds (the blessings, 20k/E20k, 6B/6C); WRAPPED="FALSE" and "MULTI" files are one exercise per line (2B, 16B).
 *  UNVERIFIED for the files not shot (20k, E20k, H18*, Es18*): read by the same rule. */
export function parseExercises(text: string, twoLine: boolean, wrapped = false): Exercise[] {
  const lines = exerciseLines(text);
  if (!twoLine && wrapped && lines.length) return [{ show: lines.join(' '), reveal: null }];
  if (!twoLine) return lines.map((show) => ({ show, reveal: null }));
  const out: Exercise[] = [];
  for (let i = 0; i + 1 < lines.length; i += 2) out.push({ show: lines[i], reveal: lines[i + 1] });
  return out;
}

/** %HEB_VALUE_X% → the name's notation; a name with no entry stays as written (the renderer shows it as unknown). */
export function expandNames(line: string, heb: (name: string) => string | null): string {
  return line.replace(/%HEB_VALUE_([A-Z0-9_-]+)%/g, (all, n: string) => heb(n) ?? all);
}

export const dropBraces = (line: string) => line.replace(/\{[^}]*\}/g, '');

export type Phrase = {
  text: string; endOfAliyah: boolean; endOfBook: boolean;
  /** word index (in `text`) → the caption shown on a line of its own before that word's line; not chanted */
  captions?: Record<number, string>;
  /** not closed by `P?` (the line ends without one): not chanted as a verse end (no silluq, no closing '.'). Golden
   *  gea-10C-7box (reference msg 50739): 10C's 7-box names line, whose P? sits on the dropped trailing line. */
  open?: true;
};

/** Only P / S / ? / ! / @ / = : nothing to sing or show. */
const isFiller = (tok: string) => /^[PS]?[?!@=]*$/.test(tok);
/** `{GEN:44:6}` (and 21.TXT's `{DEU1:19-->}`): where a word comes from; neither shown nor chanted. */
const REFERENCE = /^[0-9A-Z]{3}:?\d+:\d+(-->)?$/;

/**
 * An expanded line → its phrases (split after each `P?`), with the ]S / ]B markers taken off into flags. A brace is
 * not chanted; a caption (`@{Congregation chants:}B.FRW.K:V05`, anything but a `{BOOK:c:v}` reference) is kept for a
 * word: observed on a line of its own above the words (blessing-before.png) and not spoken (golden
 * m591-torah-blessing-before). A caption may hold spaces (20.TXT `{On one word: }`).
 * - Touching a word (before, inside or after its letters: `@{…}B.FRW.K`, `%SOF_PASUK%{On one word: }`, `…]S{End of
 *   aliya:}`): that word's.
 * - Standing alone after a space (`… {Note} P?`): the word before it, even across a phrase end (R-TUTOR-CAPTION:
 *   a caption written after its word belongs to it; UNVERIFIED, none of these is shot). Only a caption before the line's
 *   first word waits for the next word. A caption still waiting when a phrase ends is dropped, never carried on.
 */
export function phrases(expanded: string): Phrase[] {
  const out: Phrase[] = [];
  let cur: string[] = [];
  let caps: Record<number, string> = {};
  let pending: string[] = [];
  let eoa = false, eob = false, word = '';
  const flush = (open = false) => {
    if (cur.some((t) => !isFiller(t))) {
      out.push({ text: cur.join(' ') + ' ', endOfAliyah: eoa || eob, endOfBook: eob, ...(Object.keys(caps).length && { captions: caps }),
        ...(open && { open: true as const }) });
    }
    cur = []; caps = {}; eoa = false; eob = false; pending = [];
  };
  /** a caption standing after a space: the word before it (in this phrase, else the last phrase's last word) */
  const trailing = (c: string): boolean => {
    if (cur.length) { const k = cur.length - 1; caps[k] = caps[k] ? `${caps[k]} ${c}` : c; return true; }
    const last = out[out.length - 1];
    if (!last) return false;
    const k = last.text.split(' ').filter(Boolean).length - 1;
    last.captions = { ...last.captions, [k]: last.captions?.[k] ? `${last.captions[k]} ${c}` : c };
    return true;
  };
  const endWord = () => {
    if (!word) return;
    let tok = word;
    word = '';
    const m = /\](S|B)$/.exec(tok);
    if (m) { tok = tok.slice(0, -2); if (m[1] === 'S') eoa = true; else eob = true; }
    if (tok) {
      if (pending.length) { caps[cur.length] = pending.join(' '); pending = []; }
      cur.push(tok);
    }
    if (/^P\?/.test(tok)) flush();
  };
  for (const m of expanded.matchAll(/\{([^}]*)\}|(\s+)|([^\s{]+)/g)) {
    if (m[1] !== undefined) {
      const c = m[1].trim();
      if (!c || REFERENCE.test(c)) continue;
      const next = expanded[(m.index ?? 0) + m[0].length] ?? ' ';
      const touchesNext = /[^\s{]/.test(next);
      if (word || touchesNext || !trailing(c)) pending.push(c);
    }
    else if (m[2]) endWord();
    else word += m[3];
  }
  endWord();
  flush(true);
  return out;
}

/** What a rendered word tells the line layout (core/notation/render.ts RenderedWord). */
export type LineWord = { para?: unknown; lineBreakAfter: boolean };
/** One line of the exercise panel: a caption, or words by key `phrase.word`. */
export type DisplayLine = { caption: string } | { words: string[] };

/**
 * The exercise panel's lines (observed, reference msg 50602): every phrase starts a line (16B's three phrases are three
 * lines, m591-torah-16B-endofbook-before.png); a `?` (a word's line break, `P?` included) ends one (T18A's fourth line
 * `…Y:HWFHV12? @):ELOH"YV13NW. …` is four lines, blessing-before.png; 6B's six lines, singing-p1.png); a caption is a
 * line of its own before the line holding its word (UNVERIFIED R-TUTOR-CAPTION for a caption written after its word,
 * Th20.TXT, 20.TXT). A `P`/`S` word draws nothing. A long line wraps (Tips, torah-tips.png).
 */
export function displayLines(ps: Phrase[], words: LineWord[][]): DisplayLine[] {
  const out: DisplayLine[] = [];
  let line: string[] = [], caps: string[] = [];
  const end = () => {
    for (const caption of caps) out.push({ caption });
    if (line.length) out.push({ words: line });
    line = []; caps = [];
  };
  ps.forEach((p, pi) => {
    end();
    (words[pi] ?? []).forEach((w, wi) => {
      const cap = p.captions?.[wi];
      if (cap !== undefined) caps.push(cap);
      if (!w.para) line.push(`${pi}.${wi}`);
      if (w.lineBreakAfter) end();
    });
  });
  end();
  return out;
}

/** The phrases as reading rows (chapter 1, verse 1..n) of a synthetic `book` (Psalms' `psa` draws code 82). */
export function phraseRows(ps: Phrase[], book: string): ReadingRow[] {
  return ps.map((p, i) => ({ idx: i, book, chapter: 1, verse: i + 1, alt_idx: null, alt_tag: null, length: p.text.length, text: p.text, xlat: '' }));
}

/** A TWOLINE boxes line → one box per word, with that word's accent codes in order (`%75%00` → ["75","00"]). */
export function boxWords(line: string): string[][] {
  const out: string[][] = [];
  for (const raw of dropBraces(line).split(/\s+/).filter(Boolean)) {
    const tok = raw.replace(/\][SB]$/, '').replace(/^@/, '');
    if (!tok.startsWith('%')) continue;
    out.push([...tok.matchAll(/%(\d\d)/g)].map((m) => m[1]));
  }
  return out;
}

/** "Next exercise": a random exercise other than the current one (when there is another). `rand` is in [0, 1).
 *  Observed (reference msg 50739): the order is random, 15 presses on 10C gave repeats and skipped some. UNVERIFIED: whether
 *  the original can pick the item already shown (ours never does). */
export function nextExercise(n: number, current: number, rand: number): number {
  if (n <= 1) return 0;
  const r = Math.min(n - 2, Math.floor(rand * (n - 1)));
  return r >= current ? r + 1 : r;
}

/**
 * Each box's trope-group key (core/tropes/colors.ts colorGroups, as the reader's words): the group closed by the next
 * closer at or after it. With "Highlight trope group colors on Trope text" the boxes are filled in it (reference msg 50739:
 * 2C-highlight-on.png, all four boxes up to the etnachta fuchsia, the selected one darker; 10C-highlight-on.png, Segol
 * White, unfilled). No End of Aliyah: a test line is not an aliyah's end.
 */
export function boxGroups(boxes: string[][], tehillim: boolean): (string | null)[] {
  let prev: string | null = null;
  const tropes = boxes.map((codes) => { const t = wordTrope(codes, { tehillim, prevTrope: prev }); prev = t?.name ?? null; return t; });
  return colorGroups([{ tropes }], { tehillim })[0].map((g) => g?.key ?? null);
}

/** The synthetic book an exercise is drawn and chanted as: Psalms for Tehillim lessons (code 82), else Genesis. */
export const exerciseBook = (type: string) => (type === 'Tehillim' ? 'psa' : 'gen');

// ------------------------------------------------------------------ the exercise panel's state

/** Which exercise is up, and (a test) whether Play has revealed its names. */
export type PanelState = { idx: number; revealed: boolean };
export type PanelAction = { kind: 'play' } | { kind: 'next'; n: number; rand: number } | { kind: 'open' };

/** Observed (torah-2*, torah-3*): a page opens on its first exercise, a test with its boxes; Play reveals the names
 *  (and they stay revealed); "Next exercise" picks another line at random, a test hidden again. */
export function panelStep(s: PanelState, a: PanelAction): PanelState {
  switch (a.kind) {
    case 'open': return { idx: 0, revealed: false };
    case 'play': return s.revealed ? s : { ...s, revealed: true };
    case 'next': return { idx: nextExercise(a.n, s.idx, a.rand), revealed: false };
  }
}

/** What the panel draws: a test before Play shows boxes and no staff; anything else shows the words and the staff.
 *  A test of ONE trope (10C `%01 P?`) shows its name word (סֶגּוֹל), not a box (reference msg 50739; not shot). */
export function panelView(ex: Exercise, s: PanelState): { boxes: string[][] | null; line: string; staff: boolean } {
  if (ex.reveal !== null && !s.revealed) {
    const boxes = boxWords(ex.show);
    return { boxes: boxes.length === 1 ? null : boxes, line: ex.reveal, staff: false };
  }
  return { boxes: null, line: ex.reveal ?? ex.show, staff: true };
}

// ------------------------------------------------------------------ the grey box (the sung word) and the staff's note

/** The panel's cursor: the word key `phrase.word` and index mark sung last; `live` while a chant of ours runs. */
export type Cursor = { key: string | null; mark: number | null; live: boolean };
export type CursorEvent =
  | { kind: 'play' } | { kind: 'sung'; key: string; mark: number | null } | { kind: 'end' }
  | { kind: 'stop' } | { kind: 'error' } | { kind: 'reset' };
export const CURSOR_IDLE: Cursor = { key: null, mark: null, live: false };

/**
 * Play clears the cursor and starts following the sung word. A NATURAL end (the player's null) leaves it on the last word
 * sung and on its note (t1-after-play.png; UNVERIFIED R-TUTOR-CURSOR-END). Stop, a failed Play ("Cannot chant") and a
 * new page or exercise clear it; a word reported after a Stop (a late mark) is ignored.
 */
export function cursorStep(c: Cursor, e: CursorEvent): Cursor {
  switch (e.kind) {
    case 'play': return { key: null, mark: null, live: true };
    case 'sung': return c.live ? { key: e.key, mark: e.mark, live: true } : c;
    case 'end': return c.live ? { ...c, live: false } : c;
    case 'stop': case 'error': case 'reset': return CURSOR_IDLE;
  }
}
