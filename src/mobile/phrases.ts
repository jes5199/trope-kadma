/** R-LABEL-PHRASES (jes, 2026-12-10: "can we make this prefer to wrap more intelligently"): a reading's label wraps
 *  between its phrases, never inside a short one. "Today: Chanukah Day 6 (Rosh Chodesh)" on a phone reads
 *  "Today: Chanukah Day 6 / (Rosh Chodesh)", never "… (Rosh / Chodesh)". The phrases:
 *  - a parenthetical group is one phrase: "(Rosh Chodesh)", "(Shvi'i:Rosh Chodesh):";
 *  - a number stays with the word before it, and "Day N" with the name before it: "Chanukah Day 6", "year 2";
 *  - a multi-word name's first word stays with the next: "Rosh Chodesh", "Simchat Torah", "Shabbat Mikeitz";
 *  - a leading "Today:" (any first word ending in a colon) stays with the next word;
 *  - a lone dash or other separator stays with the word before it, so no line starts with one.
 *  Only a phrase of at most MAX_PHRASE characters is kept whole: a longer one may still break inside, so a long title
 *  never leaves a line half empty. The renderers (main.tsx, ReadingsPicker.tsx, App.tsx) set a kept phrase as an
 *  inline-block (mobile.css .m-ph): it moves to the next line whole when it does not fit, and only on a screen narrower
 *  than the phrase itself does it wrap inside, so nothing overflows. */
export const MAX_PHRASE = 28;

/** One run of a label: its text, and whether it is kept on one line. Runs are separated by one space. */
export type PhraseRun = { text: string; keep: boolean };

const TOKEN = /\S*\([^()]*\)\S*|\S+/g;
const PAREN = /^\S*\(.*\)\S*$/;
const NUMBER = /^\d/;
const SEPARATOR = /^[-–—·+&/]$/;
/** the first words of multi-word names (after a "+" too: "Mikeitz+Rosh Chodesh") */
const NAME_HEAD = /(^|\+)(Rosh|Yom|Simchat|Shemini|Tisha|Shushan|Lag|Tu|Erev|Shabbat|Chol|Shir|Shabbos)$/;

/** The label's phrases, in order (joined by single spaces they are the label with its whitespace collapsed). */
export function labelPhrases(label: string): string[] {
  const t = label.match(TOKEN) ?? [];
  const word = (i: number) => i >= 0 && i < t.length && !PAREN.test(t[i] ?? '');
  /** whether t[i] and t[i + 1] are one phrase */
  const glue = (i: number) => {
    const next = t[i + 1] ?? '';
    if (SEPARATOR.test(next)) return true;
    if (!word(i)) return false;
    if (i === 0 && (t[i] ?? '').endsWith(':') && word(i + 1)) return true;
    if (NUMBER.test(next)) return true;
    if (next === 'Day' && NUMBER.test(t[i + 2] ?? '')) return true;
    return NAME_HEAD.test(t[i] ?? '') && word(i + 1);
  };
  const out: string[] = [];
  t.forEach((tok, i) => { if (i > 0 && glue(i - 1)) out[out.length - 1] += ` ${tok}`; else out.push(tok); });
  return out;
}

/** The label as runs: each phrase with a space in it and at most MAX_PHRASE long is kept on one line. */
export const phraseRuns = (label: string): PhraseRun[] =>
  labelPhrases(label).map((text) => ({ text, keep: text.includes(' ') && text.length <= MAX_PHRASE }));

/** Fill `el` with the label: kept phrases in span.m-ph, the rest as text, one space between runs (its textContent is
 *  the label). */
export function setPhrased(el: HTMLElement, label: string): void {
  el.replaceChildren(...phraseRuns(label).flatMap((r, i) => {
    const node: Node = r.keep ? Object.assign(document.createElement('span'), { className: 'm-ph', textContent: r.text }) : document.createTextNode(r.text);
    return i ? [document.createTextNode(' '), node] : [node];
  }));
}
