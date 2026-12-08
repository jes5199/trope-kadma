import type { ComponentProps } from 'preact';
import type { Prefs } from './store';
import type { PlayState } from './player';
import { VOL_STEPS, clampLevel } from './volume';
import { SPEED_POSITIONS, clampSpeed } from '../core/speak/speed';
import { HearPanel, SoundFontIndicator, useSoundFont } from './HearPanel';
import { SeePanel } from './SeePanel';
import { openTutor } from './tutor/bus';
import { TUTOR_ICON_URL } from './media';
import { openHelp } from './help/bus';
import { HELP_TOPIC } from '../core/help/guide';
import { useDropPanel } from './dropPanel';
import { PlayIcon } from './playIcons';
import { PLAY_OPTIONS, type PlayMode } from './readerPlay';
import { useState } from 'preact/hooks';
import { AboutBox } from './AboutBox';

type Props = {
  /** the Recent dialog (tt-ymn) */
  onRecent?(): void;
  onReadings(): void;
  /** Prayers mode (tt-co6): the "Prayers" button enters it (the toolbar is hidden in prayers mode). Absent: no button. OURS: the
   *  original TropeTrainer has no such button (the Tefillah Trainer is a separate program), UNVERIFIED placement */
  onPrayers?(): void;
  /** the Export button: "Export readings" (M10); absent: no button */
  onExport?(): void;
  prefs: Prefs;
  setPrefs(p: Prefs): void;
  disabled: boolean;
  play: PlayState;
  /** "What you hear" (HearPanel): the current reading type's label, its styles (names) and the chosen one */
  hearType: string | null;
  hearStyles: string[];
  hearStyle: string | null;
  setHearStyle(name: string): void;
  /** What you hear's second melody row (a TYPEAUX option: HearPanel `aux`) */
  aux?: ComponentProps<typeof HearPanel>['aux'];
  onPlay(): void;
  onStop(): void;
  /** play-halts: waiting for the voice (the lead, or a hold on an underrun): progress 0..100, else null */
  buffering?: number | null;
  /** the browser stopped the audio: show "Tap to continue" (onContinue resumes inside the click) */
  audioBlocked?: boolean;
  onContinue?(): void;
  /** "Play (with options)": the item the button holds (null: none chosen yet), and starting one (from the menu or the
   *  button); absent: no such button (the tutor) */
  playOption?: PlayMode | null;
  onPlayOption?(mode: PlayMode): void;
  /** the Print button (tt-10f): opens the Print options dialog; absent: greyed (no reading shown, or the tutor) */
  onPrint?(): void;
};

/**
 * "Play (with options)" (tt-1j8; shots/m553): the pointer over the button opens the menu (as the toolbar's other
 * drop-downs; the caret or a tap toggles it). An item plays at once and puts its icon on the button, which then plays
 * that item. Fresh, the button shows the verse and aliyah icons (m553-menu.png) and opens the menu (UNVERIFIED).
 * Greyed while playing (m553-after-menu-aliyah.png).
 */
function PlayOptions({ disabled, option, onOption }: { disabled: boolean; option: PlayMode | null; onOption(m: PlayMode): void }) {
  const { open, setOpen, wrapProps, btnProps } = useDropPanel(disabled);
  const pick = (m: PlayMode) => { setOpen(false); onOption(m); };
  return (
    <div class="menu-wrap play-opts-wrap" {...wrapProps}>
      <span class="play-opts">
        <button type="button" class="tb play-opt-main" disabled={disabled} data-option={option ?? ''}
          title={option ? PLAY_OPTIONS.find((o) => o.mode === option)!.label : 'Play with options'}
          onClick={() => (option ? pick(option) : setOpen(true))}>
          <span class="play-opt-icons">{option ? <PlayIcon mode={option} /> : <><PlayIcon mode="verse" /><PlayIcon mode="aliyah" /></>}</span>
          <span class="play-opt-label">Play (with options)</span>
        </button>
        <button {...btnProps} type="button" class="tb play-opt-caret" aria-label="Play options" aria-haspopup="menu" aria-expanded={open}
          disabled={disabled}>▾</button>
      </span>
      {open && (
        <div class="play-menu" role="menu" aria-label="Play (with options)">
          {PLAY_OPTIONS.map((o) => (
            <button key={o.mode} type="button" role="menuitem" class="play-menu-item" data-mode={o.mode} onClick={() => pick(o.mode)}>
              <span>{o.label}</span><PlayIcon mode={o.mode} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * The toolbar's Help ("?"): a menu (reference batch 17, shots/b17/5c-toolbar-help-menu.png). The original's items are "Help
 * for this window", "Activate features", "Deactivate this software", "Check for updates" and "About TropeTrainer(tm)
 * software". DELIBERATE OMISSION: ours has no activation, deactivation or update check (jes: no restrictions), so only
 * the first and the last. "Help for this window" opens the guide at "TropeTrainer Main Window" (5c-help-window.png).
 * Opens on a click only: the pointer over it opens nothing (reference batch 22 item 4, shots/b22/4-help-hover.png,
 * 4-help-click.png; the same five items again).
 */
function HelpMenu({ onAbout }: { onAbout(): void }) {
  const { open, setOpen, wrapProps, btnProps } = useDropPanel(false, false);
  const pick = (f: () => void) => { setOpen(false); f(); };
  return (
    <div class="menu-wrap help-wrap" {...wrapProps}>
      <button {...btnProps} type="button" class="tb help" aria-haspopup="menu" aria-expanded={open}>? Help</button>
      {open && (
        <div class="play-menu help-menu" role="menu" aria-label="Help">
          <button type="button" role="menuitem" class="play-menu-item" onClick={() => pick(() => openHelp(HELP_TOPIC.main))}>
            Help for this window
          </button>
          <button type="button" role="menuitem" class="play-menu-item help-about" onClick={() => pick(onAbout)}
            title="The fonts, sounds and voice this app uses, and their licences">About TropeTrainer(tm) software</button>
        </div>
      )}
    </div>
  );
}

// UNVERIFIED (R-SPEED-LIVE): Speed and Voice volume are part of the speak() string, so a change reaches the chant at
// the next Play (the original rebuilds the string; whether it also restarts a running chant is not observed).
// Instr. volume is a Web Audio gain and applies at once.

/**
 * R-TOOLBAR-TIPS (tt-647g, reference batch 53 item 1, shots/b53/1-tooltips): the original's toolbar tooltips as seen under
 * Wine, where a tooltip shows only right after a click: "Click to set voice volume" on the Voice row's − and +,
 * "Click to set chanting speed" on the Speed + and bars. None even after a click on the Instr. − and +, or the Speed −.
 * Every other toolbar control (Play, Readings, Stop, Print, Export, ?, the Voice and Instr. bars) was only hovered, which
 * shows nothing under Wine: UNKNOWN, so ours has no tooltip there either (no invented texts).
 */
export const VOICE_TIP = 'Click to set voice volume';
export const SPEED_TIP = 'Click to set chanting speed';
export type TickTips = { less?: string; bar?: string; more?: string };

/** A −, a bar of `steps` ticks (the first `level` lit), + : the original's Speed and Volume rows. The Volume rows put
 *  their label after the bar ("− ▮▮▮▮▮▮ + Voice", shots/b17/2a): `labelAfter`. `tips`: each part's tooltip. */
export function TickRow({ label, kind, level, steps, set, less, more, tips = {}, labelAfter = false }: { label: string; kind: string;
  level: number; steps: number; set(l: number): void; less: string; more: string; tips?: TickTips; labelAfter?: boolean }) {
  const lab = <span class="vol-label">{label}</span>;
  return (
    <div class="vol-row" data-vol={label}>
      {!labelAfter && lab}
      <button type="button" class="vol-btn dec" aria-label={`${label} ${less}`} title={tips.less} disabled={level <= 0} onClick={() => set(level - 1)}>−</button>
      <span class="vol-bar" role="meter" aria-label={`${label} ${kind}`} aria-valuemin={0} aria-valuemax={steps} aria-valuenow={level} title={tips.bar}>
        {Array.from({ length: steps }, (_, i) => <span key={i} class={i < level ? 'on' : ''} />)}
      </span>
      <button type="button" class="vol-btn inc" aria-label={`${label} ${more}`} title={tips.more} disabled={level >= steps} onClick={() => set(level + 1)}>+</button>
      {labelAfter && lab}
    </div>
  );
}

export function Toolbar({ onRecent, onReadings, onPrayers, onExport, prefs, setPrefs, disabled, play,
  hearType, hearStyles, hearStyle, setHearStyle, aux = null, onPlay, onStop, buffering = null, audioBlocked = false, onContinue, playOption = null,
  onPlayOption, onPrint }: Props) {
  const sf = useSoundFont();
  const [about, setAbout] = useState(false);
  return (
    <header class="toolbar">
      <span class="brand">TropeTrainer</span>
      {onRecent && <button type="button" class="tb recent" onClick={onRecent} disabled={disabled}>Recent</button>}
      <button type="button" class="tb" onClick={onReadings} disabled={disabled}>Readings</button>
      {onPrayers && <button type="button" class="tb prayers-btn" onClick={onPrayers} disabled={disabled}
        title="Prayers: choose a service and a prayer (UNVERIFIED: not yet checked against the original)">Prayers</button>}
      <button type="button" class="tb with-ico" onClick={openTutor} disabled={disabled}>
        <img class="tb-ico" src={TUTOR_ICON_URL} alt="" width={16} height={16} />Tutor</button>
      <SeePanel prefs={prefs} setPrefs={setPrefs} disabled={disabled} />
      <HearPanel prefs={prefs} setPrefs={setPrefs} disabled={disabled || !hearType} hearType={hearType} hearStyles={hearStyles}
        hearStyle={hearStyle} setHearStyle={setHearStyle} aux={aux} />
      <button type="button" class="tb print" onClick={onPrint} disabled={disabled || !onPrint}>Print</button>
      {onExport && <button type="button" class="tb export" onClick={onExport} disabled={disabled}>Export</button>}
      <a class="tb" href="/dectalk.html" title="DECtalk playground: raw strings through the original engine">DECtalk lab</a>
      <span class="spacer" />
      <div class="transport">
        <button type="button" class="tb play" disabled={disabled || play !== 'idle'} onClick={onPlay}>▶ Play</button>
        <button type="button" class="tb stop" disabled={play === 'idle'} onClick={onStop}>■ Stop</button>
        {onPlayOption && <PlayOptions disabled={disabled || play !== 'idle'} option={playOption} onOption={onPlayOption} />}
        {play !== 'idle' && audioBlocked && (
          <button type="button" class="tb continue" onClick={onContinue} title="The browser paused the sound: tap to continue">▶ Tap to continue</button>
        )}
        {play !== 'idle' && !audioBlocked && buffering !== null && (
          <span class="buffering-ind" role="status" title="The voice is generated on this device; it waits until enough is ready">
            Buffering… {buffering}%
          </span>
        )}
        {prefs.playInstrument && <SoundFontIndicator state={sf} where="toolbar" />}
        <div class="speed" role="group" aria-label="Speed">
          <TickRow label="Speed" kind="position" level={prefs.speed} steps={SPEED_POSITIONS - 1} less="slower" more="faster"
            tips={{ bar: SPEED_TIP, more: SPEED_TIP }} set={(l) => setPrefs({ ...prefs, speed: clampSpeed(l) })} />
        </div>
        <div class="volume" role="group" aria-label="Volume">
          {/* shots/b17/2a: "− ▮▮▮▮▮▮ + Voice" over "− ▮▮▮▮▮▮ + Instr.", "Volume" below. Tooltips: R-TOOLBAR-TIPS above. */}
          <div class="vol-rows">
            <TickRow label="Voice" kind="volume" level={prefs.voiceLevel} steps={VOL_STEPS} less="quieter" more="louder" labelAfter
              tips={{ less: VOICE_TIP, more: VOICE_TIP }} set={(l) => setPrefs({ ...prefs, voiceLevel: clampLevel(l) })} />
            <TickRow label="Instr." kind="volume" level={prefs.instrLevel} steps={VOL_STEPS} less="quieter" more="louder" labelAfter
              set={(l) => setPrefs({ ...prefs, instrLevel: clampLevel(l) })} />
          </div>
          <span class="vol-title">Volume</span>
        </div>
      </div>
      <HelpMenu onAbout={() => setAbout(true)} />
      {about && <AboutBox onClose={() => setAbout(false)} />}
    </header>
  );
}
