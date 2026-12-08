import type { TropeNames } from '../core/tropes/names';
import { SPECIAL_MELODY_NOTE } from '../core/melody/passages';
import type { WordInfo } from './ReadingView';
import type { PlayState } from './player';

type Props = { word: WordInfo | null; tradition: string; names: TropeNames | null; play?: PlayState; sung?: WordInfo | null;
  /** the player is waiting for audio (lead buffer, or paused on an underrun: tt-6v1) */ buffering?: boolean };

/** Whether the window has a status bar. R-TUTOR-NO-STATUS (reference b59 4, README and text/4-*-page-*.png): in tutorial
 *  mode the original's window has none; its bottom row is "Lesson Controls" / "Exercise Controls" and below that the
 *  window is blank. (None in the Prayers view either, as before b59.) */
export const statusBarShown = (o: { prayers: boolean; tutor: boolean }) => !o.prayers && !o.tutor;

/**
 * The trope as the status bar names it. The verse's last word reads "SILLUQ", not the tradition's SOF_PASUK name
 * (sel-gen1_1-1_3/s06, s18, s23, s33: "Trope: SILLUQ" under Common Melody). A word in a special-melody passage is
 * prefixed with the passage's note in brackets (OBSERVED batch 1 during playback; b7 for a clicked word, Gen 1:5
 * ויהי־ערב: "(GEN 1:5)   Trope: [On Simchat Torah: Chanted with 'Festive' melody.]   MERCHA", the gap after "]" as
 * the one after ")"; the note is the style's MELODY TIP, wordInfo.ts).
 */
export function statusTrope(w: WordInfo, tradition: string, names: TropeNames | null): string {
  // A word with no trope (a read prefix's stop, Gen 33:4 עַל־) reads "Trope: " with nothing after it
  // (shots/b2/2-step-back-5.png; tt-1vl). In a special-melody passage the note stays: Lam 3:39's read prefix עַל־
  // reads "(LAM 3:39)  Trope: [Use Theme C melody for this word.]" (reference b11 README 3).
  if (!w.trope) return w.tip ? `[${w.tip}]` : '';
  const plain = (n: string) => (n === 'SOF_PASUK' ? 'SILLUQ' : n);
  const name = plain(w.trope);
  let shown = names ? names.displayName(tradition, name, { beforePesik: w.beforePesik }) : name;
  // Reference b12 5: a word with two accents (one word or a maqaf group) is named "X with Y", each accent by the tradition
  // (with its context variant, tropenames3.xml ON_ONE_WORD_* / BEFORE_* / AFTER_*; an empty variant is not named):
  // Num 10:15 W:/(A63L-C:BF80 "KADMA with ZAKEF KATON" (Common Melody); Ps 22:26 M"71/)IT./:KF81]3 and 31:19 "MERCHA with
  // REVIA KATAN" (TAAMEI_EMET REVIA BEFORE_OLEH); Ps 40:9 11W:/TO71WRF]-T/:KF81]3 and 36:6 "MERCHA with REVIA MUGRASH"
  // (the 11 unnamed: GERESH ON_ONE_WORD_BEFORE_REVIA=""; REVIA ON_ONE_WORD_AFTER_AFTER_MUGRASH). Also b9: Ps 22:26
  // T.:75HIL.F60T/I71Y "OLEH-VEYORED" (OLEH ON_ONE_WORD_BEFORE_MERCHA=" ", MERCHA ON_ONE_WORD_AFTER_OLEH).
  // Reference b18 (tests/unit/status-b18.test.ts): Gen 1:14, 2:7 "MUNACH with ZAKEF KATON" (74 + 80); Gen 7:8 (maqaf), 12:7
  // (one word) "KADMA with ZAKEF KATON"; Gen 43:23 ):ELO63H"Y/KE61M "KADMA with AZLA" (the 61 the azla of its own word's
  // kadma, dispatch.ts wordTrope); Gen 1:2 T.O33HW.03 "PASHTA" (one accent, layout.ts accentNames); Ps 1:1 L"11CI81YM
  // "REVIA MUGRASH", Ps 18:51 W./L:/ZAR:(/O81W "REVIA" (TAAMEI_EMET REVIA BEFORE_SILLUQ). UNVERIFIED: every other pair
  // (Psalms 82 + 70 …) and every context variant not named above (reference question).
  if (names && w.parts?.length) {
    const ps = w.parts;
    const each = ps.map((p, k) => {
      if (k === ps.length - 1 && w.beforePesik) return shown;
      return names.contextName(tradition, p.name, p.ctx) ?? names.displayName(tradition, plain(p.name));
    }).filter((n) => n !== '');
    if (each.length) shown = each.join(' with ');
  }
  return w.tip ? `[${w.tip}]  ${shown}` : shown;
}

/** The status bar's text for a selected word: "(REF)  Trope: …"; a word in a MELODY-kind passage, the note alone:
 *  "[A special melody is used for this verse.]" (reference b18 3: Est 2:4 w11; b26 2: Est 1:22 w11, w15, Jacobson). */
export function statusText(w: WordInfo, tradition: string, names: TropeNames | null): string {
  if (w.tip === SPECIAL_MELODY_NOTE) return `[${w.tip}]`;
  return `(${w.ref})  Trope: ${statusTrope(w, tradition, names)}`;
}

export function StatusBar({ word, tradition, names, play = 'idle', sung = null, buffering = false }: Props) {
  const tropeOf = (w: WordInfo) => statusTrope(w, tradition, names);
  let text = 'Click a word to see its trope.';
  if (play === 'loading') text = 'Starting DECtalk…';
  else if (play === 'playing' && sung) text = `\u266A Chanting (${sung.ref})  Trope: ${tropeOf(sung)}`;
  else if (play === 'playing') text = '\u266A Chanting…';
  else if (word) text = statusText(word, tradition, names);
  return (
    <footer class="status" aria-live={play === 'playing' ? 'off' : 'polite'}>
      {text}
      {buffering && play !== 'idle' && <span class="buffering-hint"> waiting for the voice (it is generated on this device)…</span>}
    </footer>
  );
}
