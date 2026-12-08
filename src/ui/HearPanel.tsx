// The "What you hear" panel (bead tt-4t4), laid out as the original's (shots/m5/m5-7-whatyouhear-menu.png; docs/OBSERVED.md
// batch 6). It opens from its toolbar button (pointer over it, or a click / Enter) and closes when the pointer leaves
// the button-plus-panel area, on a press outside it, or on Escape (focus then returns to the button). A native
// drop-down list that is open may hang outside that area: while one is open (pressed, and not yet chosen from, blurred
// or escaped) leaving does not close the panel; the choice then closes it if the pointer is outside. Touch: a tap
// fires pointerleave after pointerup, so touch leaves are ignored; the button toggles the panel and a tap outside
// closes it.
// The choices and their effects: hear.ts. The open/close behaviour: dropPanel.ts (shared with SeePanel).
import { useDropPanel, type ListProps } from './dropPanel';
import type { Prefs } from './store';
import { ACCENTS, GM_PROGRAMS, PITCHES, RISING_LABEL, RISING_TEXT, SHORTEN_LABEL, VOICES, melodyLabel } from './hear';
import { openMelodyHelp } from './tutor/bus';
import { openHelp } from './help/bus';
import { HELP_TOPIC } from '../core/help/guide';
import { useEffect, useState } from 'preact/hooks';
import { sfBusy, soundFont, type SoundFontState } from './soundfont';

/** tt-39d: the SoundFont's load state (soundfont.ts), live. */
export function useSoundFont(): SoundFontState {
  const [st, setSt] = useState(soundFont.state);
  useEffect(() => { setSt(soundFont.state); return soundFont.subscribe(setSt); }, []);
  return st;
}

/** The small indicator by "Play instrument accompaniment" and by Play: busy while the set loads; a note if it failed
 *  (the accompaniment then plays the simple built-in tones). Nothing once ready, or before the set is wanted. */
export function SoundFontIndicator({ state, where }: { state: SoundFontState; where: 'panel' | 'toolbar' }) {
  if (sfBusy(state)) {
    return <span class={`sf-ind ${where}`} role="status" title="Fetching the General MIDI instrument sounds (about 6 MB, once)">
      Loading instrument sounds…</span>;
  }
  if (state === 'failed' && where === 'panel') {
    return <span class="sf-ind panel failed" role="status" title={soundFont.error ?? undefined}>Instrument sounds unavailable: simple tones</span>;
  }
  return null;
}

type Props = {
  prefs: Prefs;
  setPrefs(p: Prefs): void;
  disabled: boolean;
  /** the current reading type's label, its styles (names, file order) and the chosen one */
  hearType: string | null;
  hearStyles: string[];
  hearStyle: string | null;
  setHearStyle(name: string): void;
  /** TYPEAUX (core/melody/auxMelody.ts, reference b25 3a/3c-hearpanel.png): the second melody row under Melody, "Eichah
   *  Melody:" with its TYPE's styles; null for every other option (3b/3d show only "Melody"). */
  aux?: { label: string; styles: string[]; style: string | null; set(name: string): void } | null;
};

/** "Put rising last note …" is stored only: unticking it did not change the captured call (R-RISING, bead tt-cqx). */
export const PENDING_NOTE = 'Stored; its effect on the chant is not implemented yet (waiting for captures from the original, tt-cqx).';
/** A "Melody Help ▾" / "Help ▾" button: Melody descriptions (M8) / the user guide at "Adjusting Audio options" (M10). */
function HelpButton({ label, onOpen }: { label: string; onOpen(): void }) {
  return (
    <div class="hear-help">
      <button type="button" class="hear-help-btn" onClick={onOpen}>
        <span class="q" aria-hidden="true">?</span>
        <span>{label} <span class="caret" aria-hidden="true">▾</span></span>
      </button>
    </div>
  );
}


function Row({ label, id, value, list, set, blank = true, lp }: { label: string; id: string; value: string; list: readonly string[];
  set(v: string): void; blank?: boolean; lp: ListProps }) {
  return (
    <>
      <label class="hear-lab" for={id}>{label}</label>
      <select id={id} name={id} value={value} onPointerDown={lp.onPointerDown} onBlur={lp.onBlur} onKeyDown={lp.onKeyDown}
        onChange={(e) => { set((e.target as HTMLSelectElement).value); lp.onChange(); }}>
        {blank && <option value="" />}
        {list.map((n) => <option key={n} value={n}>{n}</option>)}
      </select>
    </>
  );
}

export function HearPanel({ prefs, setPrefs, disabled, hearType, hearStyles, hearStyle, setHearStyle, aux = null }: Props) {
  const { open, lp, wrapProps, btnProps } = useDropPanel(disabled, !prefs.noAutoPopup);
  const set = <K extends keyof Prefs>(k: K, v: Prefs[K]) => setPrefs({ ...prefs, [k]: v });
  const sf = useSoundFont();

  return (
    <div class="menu-wrap hear-wrap" {...wrapProps}>
      <button {...btnProps} type="button" class="tb" aria-haspopup="dialog" aria-expanded={open} disabled={disabled}>
        What you hear <span class="caret" aria-hidden="true">▾</span>
      </button>
      {open && (
        <div class="hear-panel" role="dialog" aria-label="What you hear">
          <div class="hear-top">
            <label class="hear-box">
              <input type="checkbox" name="singWords" checked={prefs.singWords} onChange={() => set('singWords', !prefs.singWords)} />
              Sing or Speak words <span class="hear-ico" aria-hidden="true">♫</span>
            </label>
            <label class="hear-box">
              <input type="checkbox" name="playInstrument" checked={prefs.playInstrument}
                onChange={() => set('playInstrument', !prefs.playInstrument)} />
              Play instrument accompaniment <span class="hear-ico" aria-hidden="true">🎹</span>
              {prefs.playInstrument && <SoundFontIndicator state={sf} where="panel" />}
            </label>
            <div class="hear-mel">
              <label class="hear-lab" for="hear-melody">Melody:</label>
              <select id="hear-melody" name="melody" class="hear-melody" value={hearStyle ?? ''} disabled={!hearType}
                title={hearType ? `Melody style for ${hearType}` : undefined}
                onPointerDown={lp.onPointerDown} onBlur={lp.onBlur} onKeyDown={lp.onKeyDown}
                onChange={(e) => { setHearStyle((e.target as HTMLSelectElement).value); lp.onChange(); }}>
                {hearStyles.map((n) => <option key={n} value={n}>{melodyLabel(n)}</option>)}
              </select>
              {aux && <>
                <label class="hear-lab aux" for="hear-aux-melody">{aux.label.replace(/ Melody:$/, '')}<br />Melody:</label>
                <select id="hear-aux-melody" name="auxMelody" class="hear-melody" value={aux.style ?? ''}
                  onPointerDown={lp.onPointerDown} onBlur={lp.onBlur} onKeyDown={lp.onKeyDown}
                  onChange={(e) => { aux.set((e.target as HTMLSelectElement).value); lp.onChange(); }}>
                  {aux.styles.map((n) => <option key={n} value={n}>{melodyLabel(n)}</option>)}
                </select>
              </>}
            </div>
          </div>
          <div class="hear-body">
            <div class="hear-grid">
              <Row label="Accent:" id="accent" value={prefs.accent} list={ACCENTS} set={(v) => set('accent', v)} lp={lp} />
              <Row label="Voice:" id="voiceType" value={prefs.voiceType} list={VOICES} set={(v) => set('voiceType', v)} lp={lp} />
              <Row label="Pitch:" id="pitch" value={prefs.pitch} list={PITCHES} set={(v) => set('pitch', v)} lp={lp} />
              <Row label="MIDI Instrument:" id="midiInstrument" value={prefs.midiInstrument} list={GM_PROGRAMS} blank={false}
                set={(v) => set('midiInstrument', v)} lp={lp} />
            </div>
            <div class="hear-opts">
              <label class="hear-chk">
                <input type="checkbox" name="shortenPauses" checked={prefs.shortenPauses} onChange={() => set('shortenPauses', !prefs.shortenPauses)} />
                <span>{SHORTEN_LABEL}</span>
              </label>
              <label class="hear-chk rising">
                <input type="checkbox" name="risingLast" checked={prefs.risingLast} onChange={() => set('risingLast', !prefs.risingLast)} />
                <span>{RISING_LABEL}<br />{RISING_TEXT}</span>
              </label>
              <span class="pending" title={`Put rising last note: ${PENDING_NOTE}`}>(effect pending)</span>
            </div>
            <div class="hear-btns">
              <HelpButton label="Melody Help" onOpen={openMelodyHelp} />
              <HelpButton label="Help" onOpen={() => openHelp(HELP_TOPIC.hear)} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
