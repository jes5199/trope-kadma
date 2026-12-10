// A tap on a word of the text (slice 3, owner request). Pure.
// - Playing (or starting): the chant stops and plays on from the tapped word at once: the workalike's "Play from the
//   selection" (one word selected, then Play: readerPlay.ts playSpan {kind:'play'} → start at it, to the end of the call).
// - Not playing, a new word: it becomes the cursor (the next Play starts from it, as slice 1).
// - Not playing, the cursor's own word again: that word alone, sung exactly as the workalike's double-click on a word
//   (playSpan {kind:'dbl'}: golden m553-dbl-hebrew.txt, B'reisheet's elohim, marks 7–9; gated byte for byte in
//   tests/corpus/speak-range-play.test.ts and, through this path, tests/corpus/mobile-tap-word.test.ts).
import { clickSel, playSpan, type PlaySpan } from '../ui/readerPlay';

/** Two taps on the same word this close together are a double tap: that word alone, whatever is playing (jes: a double tap
 *  on the cursor's word sang the word on the first tap, and the second tap, landing while it played, went on from it). */
export const DOUBLE_TAP_MS = 450;

export type TapAction = { kind: 'from'; key: string } | { kind: 'word'; key: string } | { kind: 'select'; key: string };

/** What a tap on `key` does, given the cursor (`selected`), whether a chant is playing or loading, and the previous tap
 *  (`last`, at `now`: milliseconds on one clock). A second tap on the same word within DOUBLE_TAP_MS is always the word alone. */
export function tapAction(key: string, selected: string | null, playing: boolean,
  last?: { key: string; at: number } | null, now?: number): TapAction {
  if (last && now !== undefined && last.key === key && now - last.at >= 0 && now - last.at < DOUBLE_TAP_MS) return { kind: 'word', key };
  if (playing) return { kind: 'from', key };
  return selected === key ? { kind: 'word', key } : { kind: 'select', key };
}

/** The span a Play speaks: the whole call from the cursor (`from`; null: the tab's start), or one word (`word`). The
 *  workalike's own spans (playSpan; groups and nMain are not used by these two requests). */
export function tapSpan(kind: 'from' | 'word', key: string | null): PlaySpan {
  if (kind === 'word' && key) return playSpan({ kind: 'dbl', key }, clickSel(null, key, false), [], 0);
  return playSpan({ kind: 'play' }, key ? clickSel(null, key, false) : null, [], 0);
}
