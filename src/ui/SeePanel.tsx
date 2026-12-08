// The "What you see" panel, laid out as the original's (shots/m6/m6-whatyousee-panel.png, m6-customize-colors.png,
// shots/m523/; docs/OBSERVED.md batch 13). Opens and closes like "What you hear" (dropPanel.ts). Every choice persists in
// prefs. Drawn: trope-group colours (Trope text), pausal colours, special-melody underline, English translation, music
// score, the colour table and its three palettes, the font sizes, Preserve Torah text line formatting; M6 part 2: the
// STaM fonts and their colours, stacking, Hebrew left, the music word spacing, Hebrew under music, no auto-popup, tropes
// on the transliteration (tt-jdj), vowels under stems of Dalet and Resh (tt-0id: unticked, the Tikkun's pointed column
// is set in the centred faces, class dr-centred; reference batch 15).
import { useState } from 'preact/hooks';
import type { Prefs } from './store';
import { useDropPanel } from './dropPanel';
import { COLOR_MENU, COLOR_NAMES, COLOR_TABLE, PALETTES, colorLabel, colorOptions, groupColor, rgb } from '../core/tropes/colors';
import {
  DETAILS_TIP, VOWELS_UNDER_STEMS_TIP, HEBREW_FONTS, HEBREW_SIZE_LABEL, NOT_YET, NOT_YET_NOTE, PRESERVE_NOTE, SPACES_LABEL, STACK_TIP, XLAT_SIZE_LABEL, parseSize, parseSpaces,
  type SeePrefs,
} from './see';
import { openHelp } from './help/bus';
import { HELP_TOPIC } from '../core/help/guide';

type Props = { prefs: Prefs; setPrefs(p: Prefs): void; disabled: boolean };
type BoolKey = { [K in keyof SeePrefs]: SeePrefs[K] extends boolean ? K : never }[keyof SeePrefs];

const NotYet = () => <span class="see-notyet" title={NOT_YET_NOTE}>{NOT_YET}</span>;

export function SeePanel({ prefs, setPrefs, disabled }: Props) {
  const { open, lp, wrapProps, btnProps } = useDropPanel(disabled, !prefs.noAutoPopup);
  const [details, setDetails] = useState(false);
  // The two font sizes apply as they are typed (a whole number in range); the original needs "Redraw Screen" ("(Click
  // Redraw screen to see change)"), which here also re-applies the fields and redraws (a resize: the paired STaM lines
  // and the staff measure again).
  const [sizes, setSizes] = useState<{ heb: string; xlat: string } | null>(null);
  const heb = sizes?.heb ?? String(prefs.hebrewSize), xlat = sizes?.xlat ?? String(prefs.xlatSize);
  const set = <K extends keyof Prefs>(k: K, v: Prefs[K]) => setPrefs({ ...prefs, [k]: v });
  const chk = (k: BoolKey, label: string, o: { cls?: string; title?: string; notYet?: boolean } = {}) => (
    <label class={`see-chk ${o.cls ?? ''}`} title={o.title}>
      <input type="checkbox" name={k} checked={prefs[k]} onChange={() => set(k, !prefs[k])} />
      <span>{label}</span>{o.notYet && <NotYet />}
    </label>
  );
  const typed = (h: string, x: string) => {
    setSizes({ heb: h, xlat: x });
    const hn = parseSize(h, 8, 96), xn = parseSize(x, 6, 48);
    if ((hn !== null && hn !== prefs.hebrewSize) || (xn !== null && xn !== prefs.xlatSize))
      setPrefs({ ...prefs, hebrewSize: hn ?? prefs.hebrewSize, xlatSize: xn ?? prefs.xlatSize });
  };
  // "Number of spaces…": a digit 0–9 applies; an emptied field waits for the next digit (and shows the stored value
  // again on leaving it); anything else is refused and the field shows the stored value at once.
  const spacesTyped = (el: HTMLInputElement) => {
    const n = parseSpaces(el.value);
    if (n !== null) { if (n !== prefs.musicSpaces) set('musicSpaces', n); return; }
    if (el.value.trim() !== '') el.value = String(prefs.musicSpaces);
  };
  const redraw = () => {
    setPrefs({ ...prefs, hebrewSize: parseSize(heb, 8, 96) ?? prefs.hebrewSize, xlatSize: parseSize(xlat, 6, 48) ?? prefs.xlatSize });
    setSizes(null);
    setTimeout(() => window.dispatchEvent(new Event('resize')), 0);
  };

  return (
    <div class="menu-wrap see-wrap" {...wrapProps}>
      <button {...btnProps} type="button" class="tb" aria-haspopup="dialog" aria-expanded={open} disabled={disabled}>
        What you see <span class="caret" aria-hidden="true">▾</span>
      </button>
      {open && (
        <div class="see-panel" role="dialog" aria-label="What you see">
          <div class="see-row see-fonts" role="radiogroup" aria-label="Hebrew font">
            <span class="see-lab">Hebrew<br />font:</span>
            {HEBREW_FONTS.map((f) => (
              <label key={f.value} class="see-box">
                <input type="radio" name="hebrewFont" value={f.value} checked={prefs.hebrewFont === f.value} onChange={() => set('hebrewFont', f.value)} />
                <span>{f.label}</span>
              </label>
            ))}
            {chk('showEnglish', 'Show English translation', { cls: 'see-box' })}
          </div>
          <div class="see-row">
            {chk('stackGroups', 'Stack major trope groups onto separate lines', { cls: 'see-box', title: STACK_TIP })}
            {chk('showMusic', 'Show Music score', { cls: 'see-box' })}
            {chk('hebrewLeft', 'Show Hebrew on left, English on right', { cls: 'see-box' })}
          </div>
          <hr />
          <div class="see-row">
            <div class="see-col">
              {chk('tropeColors', 'Highlight trope groups colors on Trope text', { cls: 'see-box' })}
              {chk('stamColors', 'Highlight trope groups colors on STaM text', { cls: 'see-box' })}
            </div>
            {chk('pausalColors', 'Color tropes to show pausal power', { cls: 'see-box' })}
            {chk('underlineMelodies', 'Underline words with special melodies', { cls: 'see-box' })}
          </div>
          <hr />
          <div class="see-body">
            <div class="see-col">
              {chk('vowelsUnderStems', 'Put vowels under stems of Dalet and Resh', { title: VOWELS_UNDER_STEMS_TIP })}
              {chk('lineBreaks', 'Preserve Torah text line formatting')}
              <p class="see-note">{PRESERVE_NOTE}</p>
              {chk('doubledOnce', 'Show doubled accents once', { title: 'Segol and telisha once, on their letter, as printed Bibles (WLC); off: also the copy on the stressed letter, as the original' })}
              <label class="see-chk">
                <input type="checkbox" name="showUnknown" checked={prefs.showUnknown} onChange={() => set('showUnknown', !prefs.showUnknown)} />
                <span>Show unknown notation (this version)</span>
              </label>
              <label class="see-chk" title="At start the original shows its About box for about 7 seconds; ours shows this app's About box (this version only)">
                <input type="checkbox" name="showSplash" checked={prefs.showSplash} onChange={() => set('showSplash', !prefs.showSplash)} />
                <span>Show the About box at start (this version)</span>
              </label>
            </div>
            <div class="see-col">
              <label class="see-size">
                <input type="text" name="hebrewSize" inputMode="numeric" size={2} value={heb}
                  onInput={(e) => typed((e.target as HTMLInputElement).value, xlat)} />
                <span>{HEBREW_SIZE_LABEL}</span>
              </label>
              <label class="see-size">
                <input type="text" name="xlatSize" inputMode="numeric" size={2} value={xlat}
                  onInput={(e) => typed(heb, (e.target as HTMLInputElement).value)} />
                <span>{XLAT_SIZE_LABEL}</span>
              </label>
              {chk('hebrewUnderMusic', 'Use Hebrew under music instead of English transliteration')}
              <div class="see-pair">
                {chk('tropesOnTranslit', 'Show tropes on English transliteration')}
                {chk('noAutoPopup', "Don't auto-popup this or audio windows", { cls: 'see-small' })}
              </div>
            </div>
            <div class="see-col">
              <label class="see-size">
                <input type="text" name="musicSpaces" inputMode="numeric" size={1} value={String(prefs.musicSpaces)}
                  onInput={(e) => spacesTyped(e.target as HTMLInputElement)}
                  onBlur={(e) => { (e.target as HTMLInputElement).value = String(prefs.musicSpaces); }} />
                <span>{SPACES_LABEL}</span>
              </label>
              <button type="button" class="see-btn redraw" onClick={redraw}>Redraw Screen</button>
              <div class="hear-help">
                <button type="button" class="see-btn" onClick={() => openHelp(HELP_TOPIC.see)}>Help <span class="caret" aria-hidden="true">▾</span></button>
              </div>
            </div>
          </div>
          <div class="see-custom">
            <span class="see-custom-title">Customize highlight colors</span>
            <button type="button" class="see-details" title={DETAILS_TIP} aria-expanded={details} onClick={() => setDetails(!details)}>
              {details ? 'Hide details' : 'Show details'}
            </button>
          </div>
          {details && (
            <div class="see-colors">
              <div class="see-table">
                {COLOR_TABLE.map((e) => {
                  const v = prefs.groupColors[e.key];
                  return (
                    <label key={e.key} class="see-color">
                      <span>{e.label}</span>
                      <select name={`color-${e.key}`} value={v} style={{ background: rgb(groupColor(e.key, prefs.groupColors)) }}
                        onPointerDown={lp.onPointerDown} onBlur={lp.onBlur} onKeyDown={lp.onKeyDown}
                        onChange={(ev) => { set('groupColors', { ...prefs.groupColors, [e.key]: (ev.target as HTMLSelectElement).value }); lp.onChange(); }}>
                        {colorOptions(v).map((n) => (
                          <option key={n} value={n} hidden={!(COLOR_MENU as readonly string[]).includes(n)} style={{ background: rgb(COLOR_NAMES[n]) }}>{colorLabel(n)}</option>
                        ))}
                      </select>
                    </label>
                  );
                })}
              </div>
              <div class="see-palettes">
                {PALETTES.map((p) => (
                  <button key={p.label} type="button" class="see-btn" title={p.tip} onClick={() => set('groupColors', { ...p.colors })}>{p.label}</button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
