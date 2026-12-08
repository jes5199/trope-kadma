// Prayers mode (tt-co6): Tefillah Trainer 2.1's main window (shots/tef21, docs/PRAYERS.md §6): the top tabs (Prayer
// options, Preferences, Printing), the Navigator (Prayers / Motifs, the prayer-list drop-down, the prayer list, About
// this prayer, Source), the title with Prev / Next, the transport row, the text pane and the music pane.
// Sound: ./play.ts → core/prayers/tefSpeak.ts, 2.1's own string (gated on the 95 Demo captures, §7), handed to the
// reader's ChantPlayer through App (`startChant`), as the tutor does. Play speaks the prayer from the selected word to its
// end (b47 3), Play svc the same and then each following prayer of the list (one string each); a double-click the word.
// UNVERIFIED (owner request, "build as best as we can and validate later"; no capture of them): Play svc's start from a
// word other than the first and its hand-over between prayers, the Motifs score, Printing, Calendar → options, the
// staff's look, every prayer outside the Demo list.
import { Fragment } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Service } from '../../core/prayers/catalog';
import { verseOptionKind, type Prayer } from '../../core/prayers/parse';
import { prayerVerses } from '../../core/prayers/chant';
import { TEF_FIRST_MARK } from '../../core/prayers/tefSpeak';
import { seasonOn, specialDayOn } from '../../core/prayers/days';
import type { PlayState } from '../player';
import type { Chant, ChantWord } from '../chant';
import type { Prefs } from '../store';
import { TickRow } from '../Toolbar';
import { VOL_STEPS, clampLevel } from '../volume';
import { SPEED_POSITIONS, clampSpeed } from '../../core/speak/speed';
import { PITCHES } from '../hear';
import { openHelp } from '../help/bus';
import { Staff } from '../Staff';
import { wordGap } from '../../core/staff/layout';
import { Calendar } from '../Calendar';
import { todayAbs } from '../SelectReading';
import { loadPickerPrefs, savePickerPrefs } from '../pickerPrefs';
import { createMarkStore, type MarkStore } from '../markStore';
import { loadPrayer, loadServices } from './data';
import { SELECT_PROMPT, listedServices, pickService, resolvePick, serviceItems, serviceLabel, stepItem, type PrayerPick } from './picker';
import { GATED_PRAYERS, UNGATED_DEMO, prayerPlay } from './play';
import { prayerRows, symbolFor, titleHebrew, type PrayerRow } from './text';
import { NUSACH_GLYPHS, PRAYER_DECOR, motifStaff, prayerStaff } from './staff';
import { NUSACHS, OTHERS, PARTS, SEASONS, SPECIAL_DAYS, TF_DEFAULT_PITCH, TF_DEFAULT_PRON, TF_DEFAULT_VOICE, TF_PRONUNCIATIONS, TF_VOICES,
  YOU_ARE, type TefillahPrefs } from './options';
import './prayers.css';

export type PrayerApi = { play(): void; stop(): void };

type Props = {
  /** the persisted choice (prefs.prayerService / prayerItem) and changing it */
  pick: PrayerPick;
  onPick(p: PrayerPick): void;
  play: PlayState;
  /** the settings shown (Voice, Pitch, Pronunciation, Speed, Volume, Instr., prefs.tefillah) and changing them */
  settings: Prefs;
  setSettings(f: (p: Prefs) => Prefs): void;
  /** the prefs at Play time, read after any await */
  prefs(): Prefs;
  startChant(c: Chant): void;
  stopChant(): void;
  /** App routes the player's sung word here while prayers mode is open */
  setSungHandler(f: ((w: ChantWord | null, mark: number | null) => void) | null): void;
  /** App calls this when a string has played to its end (not on Stop): Play svc goes on to the next prayer */
  setEndedHandler?(f: (() => void) | null): void;
  /** the player's state the reader's toolbar shows, shown here since prayers mode hides it (Safari/iOS): the voice
   *  still being made (%), and the browser blocking the sound until a tap */
  buffering?: number | null;
  audioBlocked?: boolean;
  onContinue?(): void;
  error(msg: string | null): void;
  /** the transport's Play / Stop and the hotkeys act on the prayer */
  api: { current: PrayerApi | null };
  /** back to the reader */
  onClose(): void;
  /** injected loaders (tests) */
  load?: { services(): Promise<Service[]>; prayer(file: string): Promise<Prayer> };
};

const LOAD = { services: loadServices, prayer: loadPrayer };
/** The Printing tab's font sizes (pt) at start: 18 and 9, as 2.1 (b6 rpr/print/tef-printing-tab.png). */
const PRINT_SIZES = { heb: 18, eng: 9 };
type TopTab = 'options' | 'prefs' | 'print';
type PrintKind = 'hebrew' | 'music' | 'motifs';
/** The Calendar in prayers mode is view-only, as 2.1's (b6 rpr/calendar); this button (OURS, port only) sets the season
 *  and special day from the selected day, a day with no reading too. */
const CAL_ANY_DAY = { label: 'Use this day (port only)',
  title: "Not in Tefillah Trainer 2.1, whose Calendar only shows the dates: sets 'Praying in which season?' and 'Praying on a special day?' from the selected day" };

function Choice({ label, value, list, set, cls }: { label: string; value: string; list: readonly string[]; set(v: string): void; cls?: string }) {
  return (
    <label class={`tf-choice ${cls ?? ''}`}>
      <span class="tf-choice-label">{label}</span>
      <select value={value} onChange={(e) => set((e.currentTarget as HTMLSelectElement).value)}>
        {list.map((x) => <option key={x} value={x}>{x}</option>)}
      </select>
    </label>
  );
}

/** A verse's colour class from its option strings (verseOptionKind): an option passage maroon, the regular text it
 *  replaces teal, whatever the Prayer options say (reference b30 1, b6 print). */
const optClass = (v: Prayer['verses'][number]): string => { const k = verseOptionKind(v); return k === 'option' ? ' opt-o' : k === 'replaced' ? ' opt-no' : ''; };

export function PrayerView(p: Props) {
  const load = p.load ?? LOAD;
  const tf = p.settings.tefillah;
  const setTf = (f: Partial<TefillahPrefs>) => p.setSettings((s) => ({ ...s, tefillah: { ...s.tefillah, ...f } }));
  const [services, setServices] = useState<Service[] | null>(null);
  const [loadErr, setLoadErr] = useState<string | null>(null);
  useEffect(() => { load.services().then(setServices, (e: Error) => setLoadErr(`The services could not be loaded: ${e.message}`)); }, []);
  const picked = useMemo(() => (services ? resolvePick(services, p.pick) : null), [services, p.pick.service, p.pick.item]);
  const file = picked?.item?.prayer ?? null;
  const [prayer, setPrayer] = useState<{ file: string; prayer: Prayer } | null>(null);
  const [prayerErr, setPrayerErr] = useState<string | null>(null);
  useEffect(() => {
    if (!file) return;
    let live = true;
    setPrayerErr(null);
    load.prayer(file).then((x) => { if (live) setPrayer({ file, prayer: x }); },
      (e: Error) => { if (live) setPrayerErr(`"${file}" could not be loaded: ${e.message}`); });
    return () => { live = false; };
  }, [file]);
  const shown = file && prayer && prayer.file === file ? prayer.prayer : null;
  const verses = useMemo(() => (shown ? prayerVerses(shown) : []), [shown]);
  const rows: PrayerRow[] = useMemo(() => (shown ? prayerRows(shown, verses, { stack: tf.stack }) : []), [shown, verses, tf.stack]);
  const verseCls = useMemo(() => (shown ? shown.verses.map(optClass) : []), [shown]);
  /** A verse's rubric (its Desc) takes the verse's colour: Kaddish V11's "Between Rosh Hashanah and Yom Kippur replace
   *  with:" maroon (b30 1c), Avot's "Recite between Rosh Hashanah and Yom Kippur:" maroon in print (b6). */
  const rubricCls = (r: PrayerRow) => { const v = r.words[0]?.verse; return v === undefined ? '' : verseCls[v] ?? ''; };

  // The motif file of the selected prayer (the Motifs tab and its printout)
  const motifFile = picked?.item?.motif ?? '';
  const [motif, setMotif] = useState<{ file: string; prayer: Prayer } | { file: string; error: string } | null>(null);
  const [nav, setNav] = useState<'prayers' | 'motifs'>('prayers');
  useEffect(() => {
    if (!motifFile || motif?.file === motifFile) return;
    let live = true;
    load.prayer(motifFile).then((x) => { if (live) setMotif({ file: motifFile, prayer: x }); },
      (e: Error) => { if (live) setMotif({ file: motifFile, error: e.message }); });
    return () => { live = false; };
  }, [motifFile]);
  const motifScore = useMemo(() => (motif && 'prayer' in motif && motif.file === motifFile ? motifStaff(motif.prayer) : null), [motif, motifFile]);

  // The highlighted syllable (`verse.word.syl`): the first one when a prayer opens (demo-*.png), a clicked one, the sung
  // one while playing.
  const first = useMemo(() => { for (const r of rows) for (const w of r.words) { const s = w.pieces.find((x) => x.syl >= 0); if (s) return `${w.key}.${s.syl}`; } return null; }, [rows]);
  const [cur, setCur] = useState<string | null>(null);
  useEffect(() => setCur(first), [first]);
  const sylMap = useRef<Map<number, string>>(new Map());
  const [sung, setSung] = useState<string | null>(null);
  const [markStore] = useState<MarkStore>(createMarkStore);
  useEffect(() => {
    p.setSungHandler((w, mark) => {
      if (!w) { setSung(null); markStore.set(null); return; }
      const s = mark === null ? undefined : sylMap.current.get(mark);
      if (s) setSung(s);
      markStore.set(mark === null ? null : mark - TEF_FIRST_MARK);
    });
    return () => p.setSungHandler(null);
  }, []);
  useEffect(() => { if (p.play === 'idle') { setSung(null); markStore.set(null); } }, [p.play]);
  const hi = sung ?? cur;
  const hiWord = hi ? hi.split('.').slice(0, 2).join('.') : null;
  const hiRef = useRef<HTMLSpanElement | null>(null);
  useEffect(() => { hiRef.current?.scrollIntoView?.({ block: 'nearest' }); }, [hi]);

  // Play svc: the prayer from the selected word, then each following prayer of the list from its start.
  const svc = useRef<{ active: boolean; waiting: string | null }>({ active: false, waiting: null });
  const SVC_OFF = { active: false, waiting: null };
  // Another prayer: stop what is playing (as a tab change stops the reader) and end the service, unless Play svc moved on
  // to it.
  useEffect(() => () => { if (!svc.current.waiting) { svc.current = { ...SVC_OFF }; p.stopChant(); } }, [file]);
  const shownRef = useRef(shown); shownRef.current = shown;
  const curRef = useRef(cur); curRef.current = cur;
  const at = (k: string | null) => (k ? { verse: Number(k.split('.')[0]), word: Number(k.split('.')[1]) } : undefined);
  /** Start a string. `service`: Play svc's own (else any running service ends: a word played after a stopped service
   *  must not carry it on when it ends). */
  const start = (r: ReturnType<typeof prayerPlay>, service = false) => {
    if (!service) svc.current = { ...SVC_OFF };
    if ('error' in r) { p.error(r.error); return false; }
    sylMap.current = r.syl;
    p.startChant(r.chant);
    return true;
  };
  /** The toolbar Play: from the selected word to the end of this prayer, one string (b41B; b47 item 3, Demo Ashrei w1,
   *  Instr. off and on: it plays on through the prayer, the string is the whole of Ashrei). It does not go on to the next
   *  prayer (Play svc does). tef21 play-selected-word-vhu.txt (full program, V'hu Rachum w1: the word alone) disagrees;
   *  V'hu Rachum is not in the Demo, so what decides is unknown (R-TEF-PLAY-WORD). The word alone: a double-click. */
  const play = () => {
    const pr = shownRef.current;
    if (!pr) return;
    p.error(null);
    const from = at(curRef.current);
    start(prayerPlay(pr, p.prefs(), { from: from && (from.verse > 0 || from.word > 0) ? from : undefined }));
  };
  const pickedRef = useRef(picked); pickedRef.current = picked;
  const playSvc = () => {
    const pr = shownRef.current;
    if (!pr) return;
    p.error(null);
    const from = at(curRef.current);
    svc.current = { active: true, waiting: null };
    if (!start(prayerPlay(pr, p.prefs(), { from: from && (from.verse > 0 || from.word > 0) ? from : undefined }), true)) svc.current = { ...SVC_OFF };
  };
  const next = () => {
    const pk = pickedRef.current;
    if (!svc.current.active || !pk) return;
    const n = stepItem(pk.service, pk.item?.idx ?? -1, 1);
    if (n === null) { svc.current.active = false; return; }
    const it = serviceItems(pk.service).find((x) => x.item.idx === n)!.item;
    svc.current.waiting = it.prayer;
    p.onPick({ service: pk.service.file, item: n });
  };
  useEffect(() => { p.setEndedHandler?.(next); return () => p.setEndedHandler?.(null); }, []);
  useEffect(() => {
    if (!shown || !svc.current.active || svc.current.waiting !== file) return;
    svc.current.waiting = null;
    // a prayer Play svc cannot sing (a melody file, no verse chosen) is passed over
    const r = prayerPlay(shown, p.prefs());
    if ('error' in r) { next(); return; }
    start(r, true);
  }, [shown]);
  const stop = () => { svc.current = { ...SVC_OFF }; p.stopChant(); };
  p.api.current = { play, stop };

  const listed = useMemo(() => (services ? listedServices(services, tf.nusach) : []), [services, tf.nusach]);
  const [top, setTop] = useState<TopTab>('options');
  const [collapsed, setCollapsed] = useState<Set<number>>(new Set());
  useEffect(() => setCollapsed(new Set()), [picked?.service.file]);
  const toggle = (i: number) => setCollapsed((c) => { const n = new Set(c); if (n.has(i)) n.delete(i); else n.add(i); return n; });
  const step = (dir: -1 | 1) => {
    if (!picked) return;
    const n = stepItem(picked.service, picked.item?.idx ?? -1, dir);
    if (n !== null) p.onPick({ service: picked.service.file, item: n });
  };
  const s = p.settings;
  const source = hiWord && shown ? shown.verses[Number(hiWord.split('.')[0])]?.src ?? '' : '';
  const busy = p.play !== 'idle';
  const gated = !!file && GATED_PRAYERS.has(file);
  const staff = useMemo(() => (shown ? prayerStaff(shown) : null), [shown]);

  // Printing (Printing.html): the Hebrew text, the prayer's music, the motifs; each prints only its part of the window
  const [printing, setPrinting] = useState<PrintKind | null>(null);
  const [printSizes, setPrintSizes] = useState(PRINT_SIZES);
  useEffect(() => {
    if (!printing) return;
    const done = () => setPrinting(null);
    window.addEventListener('afterprint', done, { once: true });
    const t = setTimeout(() => { try { window.print(); } catch { /* no printer (tests) */ } }, 0);
    return () => { clearTimeout(t); window.removeEventListener('afterprint', done); };
  }, [printing]);

  // Calendar: the reader's Hebrew calendar, view-only as 2.1's; its port-only "Use this day" sets the season and special
  // day from the selected day (OURS)
  const calBtn = useRef<HTMLButtonElement>(null);
  const [calendar, setCalendar] = useState(false);
  const [picker, setPicker] = useState(loadPickerPrefs);
  const today = useMemo(() => (typeof location === 'undefined' ? 0 : todayAbs()), []);

  const hebStyle = printing === 'hebrew'
    ? { '--tf-heb': `${printSizes.heb}pt`, '--tf-eng': `${printSizes.eng}pt` }
    : { '--tf-heb': `${tf.hebSize * 1.2}px`, '--tf-eng': `${tf.engSize * 1.05}px` };

  return (
    <div class={`tf${printing ? ` tf-print-${printing}` : ''}`}>
      <div class="tf-top">
        <div class="tf-top-main">
          <div class="tf-tabs" role="tablist">
            {([['options', 'Prayer options'], ['prefs', 'Preferences'], ['print', 'Printing']] as const).map(([k, l]) => (
              <button key={k} type="button" role="tab" class="tf-tab" aria-selected={top === k} onClick={() => setTop(k)}>{l}</button>
            ))}
          </div>
          <div class="tf-tabpanel" role="tabpanel">
            {top === 'options' && (
              <div class="tf-options" title="Part and special day choose the verses as 2.1's Demo captures show; season, others and You are change none of the Demo prayers (UNVERIFIED elsewhere)">
                <div class="tf-select-verses">Select verses<br />to be chanted:</div>
                <Choice cls="part" label="Learning what part?" value={tf.part} list={PARTS} set={(v) => setTf({ part: v })} />
                <Choice cls="day" label="Praying on a special day?" value={tf.specialDay} list={SPECIAL_DAYS} set={(v) => setTf({ specialDay: v })} />
                <Choice cls="season" label="Praying in which season?" value={tf.season} list={SEASONS} set={(v) => setTf({ season: v })} />
                <Choice cls="others" label="Praying with others?" value={tf.others} list={OTHERS} set={(v) => setTf({ others: v })} />
                <Choice cls="youare" label="You are:" value={tf.youAre} list={YOU_ARE} set={(v) => setTf({ youAre: v })} />
              </div>
            )}
            {top === 'prefs' && (
              <div class="tf-prefs">
                <fieldset><legend>On-screen options</legend>
                  <label><input type="checkbox" checked={tf.showTranslation} onChange={() => setTf({ showTranslation: !tf.showTranslation })} />Show translation</label>
                  <label><input type="checkbox" checked={tf.showSymbols} onChange={() => setTf({ showSymbols: !tf.showSymbols })} />Show nusach symbols on Hebrew texts</label>
                  <label><input type="checkbox" checked={tf.stack} onChange={() => setTf({ stack: !tf.stack })} />Add extra line breaks to "stack" text phrases</label>
                </fieldset>
                <div class="tf-sizes">
                  <label><input type="number" min={8} max={72} value={tf.hebSize} onChange={(e) => setTf({ hebSize: Math.max(8, Math.min(72, Number((e.currentTarget as HTMLInputElement).value) || 24)) })} />Display Hebrew font size</label>
                  <label><input type="number" min={6} max={36} value={tf.engSize} onChange={(e) => setTf({ engSize: Math.max(6, Math.min(36, Number((e.currentTarget as HTMLInputElement).value) || 12)) })} />Display translation font size</label>
                  <label><input type="number" min={0} max={9} value={tf.musicSpaces} onChange={(e) => setTf({ musicSpaces: Math.max(0, Math.min(9, Number((e.currentTarget as HTMLInputElement).value) || 0)) })} />Number of spaces to add between words in music</label>
                </div>
                <Choice cls="nusach" label="Prayer preferences" value={tf.nusach} list={NUSACHS} set={(v) => setTf({ nusach: v })} />
              </div>
            )}
            {top === 'print' && (
              <div class="tf-printing" title="Printing.html; b6 rpr/print: 2.1 has no preview, each button opens the standard Print dialog">
                <div class="tf-print-btns">
                  <div class="tf-print-head">Print options</div>
                  <button type="button" disabled={!shown} onClick={() => setPrinting('hebrew')}>Print Hebrew</button>
                  <button type="button" disabled={!staff || !('items' in staff)} onClick={() => setPrinting('music')}>Print Prayer Music</button>
                  <button type="button" disabled={!motifScore || !('items' in motifScore)} onClick={() => { setNav('motifs'); setPrinting('motifs'); }}>Print Motifs</button>
                </div>
                <div class="tf-sizes">
                  <label><input type="number" min={8} max={72} value={printSizes.heb} onChange={(e) => setPrintSizes((x) => ({ ...x, heb: Math.max(8, Math.min(72, Number((e.currentTarget as HTMLInputElement).value) || PRINT_SIZES.heb)) }))} />Print Hebrew font size</label>
                  <label><input type="number" min={6} max={36} value={printSizes.eng} onChange={(e) => setPrintSizes((x) => ({ ...x, eng: Math.max(6, Math.min(36, Number((e.currentTarget as HTMLInputElement).value) || PRINT_SIZES.eng)) }))} />Print translation font size</label>
                </div>
              </div>
            )}
          </div>
        </div>
        <div class="tf-corner">
          <button type="button" class="tf-big" ref={calBtn} onClick={() => setCalendar(true)}
            title="The Hebrew calendar (view-only, as 2.1; its 'Use this day' button is ours)">Calendar</button>
          <button type="button" class="tf-big" onClick={() => openHelp()} title="The user guide (TropeTrainer's; the Tefillah Trainer guide is not built in)">Help</button>
          <button type="button" class="tf-big tf-back" onClick={p.onClose} title="Back to the Torah reader">TropeTrainer</button>
        </div>
      </div>
      <div class="tf-body">
        <aside class="tf-nav" aria-label="Navigator">
          <div class="tf-tabs small" role="tablist">
            <button type="button" role="tab" class="tf-tab" aria-selected={nav === 'prayers'} onClick={() => setNav('prayers')}>Prayers</button>
            <button type="button" role="tab" class="tf-tab" aria-selected={nav === 'motifs'} onClick={() => setNav('motifs')}
              title="The melodies of the current nusach (SimaneiNusach.html); the score's look is UNVERIFIED">Motifs</button>
          </div>
          {loadErr && <p class="tf-msg" role="alert">{loadErr}</p>}
          {nav === 'prayers' && (
            <>
              <select class="tf-service" aria-label="Prayer list" value="" disabled={!services} onChange={(e) => {
                const v = (e.currentTarget as HTMLSelectElement).value;
                const sv = listed.find((x) => x.file === v);
                (e.currentTarget as HTMLSelectElement).value = '';
                if (sv) p.onPick(pickService(sv));
              }}>
                <option value="">{SELECT_PROMPT}</option>
                {listed.map((x) => <option key={x.file} value={x.file}>{serviceLabel(x)}</option>)}
              </select>
              <ul class="tf-tree" aria-label="Prayers of the service">
                {picked && picked.service.sections.map((sec, si) => (
                  <li key={sec.idx} class="tf-sec">
                    {sec.title && (
                      <div class="tf-sec-head">
                        <button type="button" class="tf-expander" aria-expanded={!collapsed.has(si)} onClick={() => toggle(si)}>{collapsed.has(si) ? '+' : '−'}</button>
                        <span class="tf-folder" aria-hidden="true" />{sec.title}
                      </div>
                    )}
                    {!collapsed.has(si) && (
                      <ul>
                        {sec.items.map((it) => (
                          <li key={it.idx}>
                            <button type="button" class="tf-item" aria-pressed={it.idx === picked.item?.idx} data-idx={it.idx} title={it.prayer}
                              onClick={() => p.onPick({ service: picked.service.file, item: it.idx })}>
                              <span class="tf-doc" aria-hidden="true" />{it.display}
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                ))}
              </ul>
            </>
          )}
          {nav === 'motifs' && (
            <div class="tf-motifs" aria-label="Motifs">
              {!picked?.item && <p class="tf-msg">Choose a prayer first.</p>}
              {/* The mode name: the Description split at "|" into lines; blank with no motif file (b6 rpr/motifs) */}
              {picked?.item && (
                <p class="tf-motif-name">{motifFile && motif && 'prayer' in motif && motif.file === motifFile
                  ? (motif.prayer.description || motif.prayer.dname || '').split('|').map((l, i) => <span key={i}>{l.trim()}</span>)
                  : null}</p>
              )}
              {motif && 'error' in motif && motif.file === motifFile && <p class="tf-msg" role="alert">The motif file could not be loaded: {motif.error}</p>}
              {motifScore && 'error' in motifScore && <p class="tf-msg" role="alert">{motifScore.error}</p>}
              {motifScore && 'items' in motifScore && (
                <div class="tf-motif-staff staff-pane">
                  <Staff items={motifScore.items} rows={motifScore.rows} decor={PRAYER_DECOR} lyricMarks={NUSACH_GLYPHS} wordGap={wordGap(tf.musicSpaces)} current={null} mark={markStore} playing={false} onPick={() => {}} />
                </div>
              )}
            </div>
          )}
          <section class="tf-about"><h3>About this prayer</h3><p>{shown?.desc ?? ''}</p></section>
          <section class="tf-source"><h3>Source</h3><p>{source}</p></section>
        </aside>
        <section class="tf-main">
          <div class="tf-head">
            <div class="tf-prevnext">
              <button type="button" class="tf-arrow up" onClick={() => step(-1)} disabled={!picked} aria-label="Previous prayer"><span>⇧</span>Prev</button>
              <button type="button" class="tf-arrow down" onClick={() => step(1)} disabled={!picked} aria-label="Next prayer"><span>⇩</span>Next</button>
            </div>
            <h2 class="tf-title">
              {shown && <><span class="tf-title-eng">{shown.dname || shown.name}</span><span class="tf-title-heb" dir="rtl" lang="he">{titleHebrew(shown.hname)}</span></>}
            </h2>
          </div>
          <div class="tf-transport">
            <button type="button" class="tf-tbtn play" onClick={play} disabled={!shown || busy}
              title="Play the selected word (F5)"><span class="ico">▶</span>Play</button>
            <button type="button" class="tf-tbtn playsvc" onClick={playSvc} disabled={!shown || busy}
              title="Play from the selected word to the end of the service, one prayer after another"><span class="ico">▶</span>Play svc</button>
            <button type="button" class="tf-tbtn stop" onClick={stop} disabled={!busy} title="Stop (F2)"><span class="ico">■</span>Stop</button>
            <button type="button" class="tf-tbtn sing" aria-pressed={tf.sing} onClick={() => setTf({ sing: !tf.sing })}
              title="Sing (on) or speak each word (off)"><span class="ico">♫</span>Sing</button>
            <button type="button" class="tf-tbtn instr" aria-pressed={s.playInstrument} onClick={() => p.setSettings((x) => ({ ...x, playInstrument: !x.playInstrument }))}
              title="Piano accompaniment"><span class="ico">♪</span>Instr.</button>
            <Choice cls="voice" label="Voice" value={s.voiceType || TF_DEFAULT_VOICE} list={TF_VOICES} set={(v) => p.setSettings((x) => ({ ...x, voiceType: v }))} />
            <Choice cls="pitch" label="Pitch" value={s.pitch || TF_DEFAULT_PITCH} list={PITCHES} set={(v) => p.setSettings((x) => ({ ...x, pitch: v }))} />
            <Choice cls="pron" label="Pronunciation" value={(TF_PRONUNCIATIONS as readonly string[]).includes(s.accent) ? s.accent : TF_DEFAULT_PRON} list={TF_PRONUNCIATIONS} set={(v) => p.setSettings((x) => ({ ...x, accent: v }))} />
            <div class="tf-speed">
              <TickRow label="Speed" kind="position" level={s.speed} steps={SPEED_POSITIONS - 1} less="slower" more="faster"
                set={(l) => p.setSettings((x) => ({ ...x, speed: clampSpeed(l) }))} />
            </div>
            <div class="tf-volume" role="group" aria-label="Volume">
              <TickRow label="Voice" kind="volume" level={s.voiceLevel} steps={VOL_STEPS} less="quieter" more="louder"
                set={(l) => p.setSettings((x) => ({ ...x, voiceLevel: clampLevel(l) }))} />
              <TickRow label="Instr." kind="volume" level={s.instrLevel} steps={VOL_STEPS} less="quieter" more="louder"
                set={(l) => p.setSettings((x) => ({ ...x, instrLevel: clampLevel(l) }))} />
              <span class="tf-vol-title">Volume</span>
            </div>
            {busy && p.audioBlocked && (
              <button type="button" class="tf-tbtn continue" onClick={p.onContinue} title="The browser paused the sound: tap to continue"><span class="ico">▶</span>Tap to continue</button>
            )}
            {busy && !p.audioBlocked && p.buffering != null && (
              <span class="buffering-ind" role="status" title="The voice is generated on this device; it waits until enough is ready">Buffering… {p.buffering}%</span>
            )}
            {shown && !gated && <span class="unverified" role="note" title={file && UNGATED_DEMO[file] ? UNGATED_DEMO[file]
              : "The chant is Tefillah Trainer 2.1's (gated on its Demo-mode captures), but no capture has checked this prayer"}>chant UNVERIFIED for this prayer</span>}
          </div>
          <div class="tf-text" style={hebStyle}>
            {prayerErr && <p class="tf-msg" role="alert">{prayerErr}</p>}
            {file && !shown && !prayerErr && <p class="tf-msg">Loading the prayer…</p>}
            {printing === 'hebrew' && shown && <h1 class="tf-print-title"><span class="tf-print-eng">{shown.dname || shown.name}</span><span class="tf-print-heb" dir="rtl" lang="he">{titleHebrew(shown.hname)}</span></h1>}
            {rows.map((r, ri) => {
              const engHi = r.eng.some((c) => hiWord !== null && c.keys.includes(hiWord));
              return (
                <div key={ri} class={`tf-row${tf.showTranslation ? '' : ' no-eng'}`}>
                  {tf.showTranslation && (
                    <div class="tf-eng">{r.eng.map((c, i) => (
                      <Fragment key={i}>{i > 0 && ' '}<span class={engHi && hiWord !== null && c.keys.includes(hiWord) ? 'hi' : undefined}>{c.text}</span></Fragment>
                    ))}</div>
                  )}
                  <div class="tf-hebcol">
                    {r.rubric.length > 0 && <div class={`tf-rubric${rubricCls(r)}`}>{r.rubric.map((l, i) => <div key={i}>{l}</div>)}</div>}
                    <div class="tf-heb" dir="rtl" lang="he">
                      {r.words.map((w) => (
                        <Fragment key={w.key}>
                          {w.cong && <span class="tf-cong" dir="ltr">-Cong</span>}
                          <span class={`tf-w${verseCls[w.verse] ?? ''}`} data-key={w.key}
                            onDblClick={() => { const pr = shownRef.current; if (pr && !busy) start(prayerPlay(pr, p.prefs(), { word: { verse: w.verse, word: w.word } })); }}>
                            {w.pieces.map((pc, i) => {
                              const k = `${w.key}.${pc.syl}`;
                              const tag = tf.showSymbols ? w.tags.find((t) => t.syl === pc.syl) : undefined;
                              const sym = tag ? symbolFor(tag.tag) : null;
                              return (
                                <span key={i} class={`tf-syl${hi === k ? ' hi' : ''}`} data-syl={pc.syl} ref={hi === k ? hiRef : undefined}
                                  onClick={() => { if (pc.syl >= 0) setCur(k); }}>
                                  {sym && <span class={`tf-sym${sym.seen ? '' : ' unseen'}`} title={sym.name} aria-hidden="true">{sym.glyph}</span>}
                                  {pc.text}
                                </span>
                              );
                            })}
                            {w.punct}
                          </span>
                          {w.barAfter && <span class="tf-bar" aria-hidden="true" />}
                          {' '}
                        </Fragment>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          <div class="tf-staff staff-pane" aria-label="Music">
            {staff && 'items' in staff && (
              <Staff key={file ?? ''} items={staff.items} rows={staff.rows} decor={staff.decor ?? PRAYER_DECOR} current={at(hi) ?? null} mark={markStore} playing={busy}
                lyricMarks={NUSACH_GLYPHS} phraseEnds={staff.ends} altVerses={staff.alt} replacedVerses={staff.replaced} currentSyl={hi && hi.split('.').length > 2 ? Number(hi.split('.')[2]) : null}
                wordGap={wordGap(tf.musicSpaces)} onPick={(v, wd) => {
                  const ws = verses[v]?.words[wd];
                  if (ws?.syllables.length) setCur(`${v}.${wd}.0`);
                }} />
            )}
            {staff && 'error' in staff && <p class="tf-notyet">{staff.error}</p>}
          </div>
        </section>
      </div>
      {calendar && (
        <Calendar opener={calBtn.current} start={today} today={today} locale={picker.locale} anyDay={CAL_ANY_DAY}
          onLocale={(l) => { const n = { ...picker, locale: l }; setPicker(n); savePickerPrefs(n); }}
          onOpen={(t) => { setTf({ season: SEASONS[seasonOn(t.day)], specialDay: SPECIAL_DAYS[specialDayOn(t.day)] }); setCalendar(false); }}
          onClose={() => setCalendar(false)} />
      )}
    </div>
  );
}
