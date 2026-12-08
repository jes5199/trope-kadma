import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { createMarkStore } from './markStore';
import { ticksKey, canonicalSelection, firstTabKey, loadAll, loadStyles, loadPrefs, partRows, resolveSelection, savePrefs, tabRows, type Loaded, type Prefs } from './store';
import { DEFAULT_SELECTION, encodeSelection, hashRewrite, selectionFromHash, type Selection } from './selection';
import { Toolbar } from './Toolbar';
import { SelectReading, type PickerSession } from './SelectReading';
import { RecentDialog } from './RecentDialog';
import { ExportDialog } from './ExportDialog';
import { exportReading, type ExportReading } from './exportTracks';
import { addReading, addTutorial, deleteReading, deleteTutorial, loadRecent, recentLabel, recentReading, reopenSelection, saveRecent,
  showRecentAtStartup, tutorialLabel, type RecentLists } from './recent';
import { AliyahTabs } from './AliyahTabs';
import { ManageSections } from './ManageSections';
import { PrintOptions, type PrintKind } from './PrintOptions';
import { PrintView, type PrintStaff } from './PrintView';
import { printedParts } from './print';
import type { Part } from '../core/catalog/sedrot';
import { firstSection, sectionRows } from './sections';
import { ReadingView, type WordInfo } from './ReadingView';
import { StatusBar, statusBarShown } from './StatusBar';
import { ChantUnavailable, loadChantSource, partFlagsFor, playChant, type ChantSource, type ChantWord } from './chant';
import { tabParts } from '../core/catalog/sedrot';
import { ChantPlayer, type PlayState } from './player';
import type { Style } from '../core/melody/tropedef';
import { CHANT_OPTS } from './chant';
import { VOICE_BUS_LEVEL } from './volume';
import { playbackOpts } from '../core/speak/speed';
import { melodyFor } from '../core/melody/events';
import { chosenStyle, defaultStyle, firstOpenDialog, hasFirstOpenDialog, melodyOptsFor, styleType, stylesOfType, typeLabel } from '../core/melody/styles';
import { auxLabel, auxMelody, melodyRowTypes } from '../core/melody/auxMelody';
import { staffItems, staffSpelling } from '../core/staff/model';
import { docClosings, docStaff } from './docStaff';
import { tabStaff, type TabStaff } from './tabStaff';
import { byToken, melodyTips } from '../core/melody/passages';
import { translitLyrics } from '../core/staff/translit';
import { Splash, splashWanted } from './Splash';
import { translitMarks, withVerseColon } from '../core/staff/translitTropes';
import { hebrewLyrics } from '../core/staff/hebrewLyrics';
import { wordGap } from '../core/staff/layout';
import { Staff } from './Staff';
import { infoVerses, wordInfo } from './wordInfo';
import { GM_PROGRAMS, hearSpeakOpts, instrLevelFor } from './hear';
import { soundFont } from './soundfont';
import { onOpen, openTutor } from './tutor/bus';
import { loadTutor, type TutorData } from './tutor/data';
import { TutorDialog } from './tutor/TutorDialog';
import { TutorView, type TutorApi } from './tutor/TutorView';
import { MelodyHelp } from './tutor/MelodyHelp';
import { HelpViewer } from './help/HelpViewer';
import { loadHelp, type HelpData } from './help/data';
import { onOpenHelp, type HelpOpener } from './help/bus';
import { StyleSetDialog } from './tutor/StyleSetDialog';
import { useStopOnChange } from './tutor/useStopOnChange';
import { useCustom } from './custom/useCustom';
import { melodyHelpEntries } from '../core/melody/melodyHelp';
import { traditionOf } from '../core/tropes/names';
import type { Chant } from './chant';
import { PlayGen, arrowSel, clickSel, hotkey, parseKey, playSpan, rangeKeys, readerChant, requestFor, runPlay, spaceSel,
  type PlayMode, type PlayRequest, type RangeSel } from './readerPlay';
import { docParts, docTab, docWords, localSpan, readingDoc, toDoc, toLocal } from './doc';
import { PrayerView, type PrayerApi } from './prayers/PrayerView';
import { PRAYERS_HASH, isPrayersHash, readerHash } from './prayers/route';

const NO_TICKS: Record<string, boolean> = {};


export function App() {
  const [data, setData] = useState<Loaded | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [init] = useState(() => selectionFromHash(readerHash(location.hash)));
  /** Prayers mode (tt-co6, ui/prayers): the address `#~prayers`; the reader stays loaded behind it. OURS (UNVERIFIED). */
  const [prayersMode, setPrayersMode] = useState(() => isPrayersHash(location.hash));
  const prayerApi = useRef<PrayerApi | null>(null);
  const [sel, setSel] = useState<Selection>(init.sel);
  const [notice, setNotice] = useState<string | null>(init.bad ?? null);
  const [word, setWord] = useState<WordInfo | null>(null);
  /** tt-1j8: the other end of a range (Shift+click, Shift+arrows); `word` is its anchor (the status bar's word) */
  const [focusKey, setFocusKey] = useState<string | null>(null);
  // No `useEffect(() => setFocusKey(null), [word?.key])`: an effect runs after paint, so a Shift+Left pressed before it
  // had its new focus cleared (range-play C: click bara + Shift+Left x3 boxed one word short under load; red with
  // E2E_SLOW_FRAMES=150). Every setWord sets focusKey with it, in the same handler.
  /** the item "Play (with options)" holds (in memory: the original keeps it until it is closed) */
  const [playOption, setPlayOption] = useState<PlayMode | null>(null);
  const [prefs, setPrefs] = useState<Prefs>(loadPrefs);
  /** The start-up About box (Splash.tsx): until the later of ~7 s and the content being loaded */
  const [splash, setSplash] = useState(() => typeof location !== 'undefined'
    && splashWanted(prefs, location.search, typeof navigator !== 'undefined' && !!navigator.webdriver));
  /** Select reading is open; `calendar`: with its Calendar up (the Recent dialog's Open calendar) */
  const [picking, setPickingState] = useState<false | { calendar: boolean }>(false);
  /** Select reading's range, kept across Cancel and reopen for the session (reference batch 22 item 1). */
  const pickerSession = useRef<PickerSession>({ centre: null });
  const setPicking = (on: boolean, calendar = false) => setPickingState(on ? { calendar } : false);
  // The Recent dialog (tt-ymn, tt-h5l): its lists persist (recent.ts); it opens by itself at startup when the address
  // names no reading (the original opens it on every start: a deliberate difference, docs/OBSERVED.md).
  const [recent, setRecentState] = useState<RecentLists>(loadRecent);
  const setRecent = (f: (l: RecentLists) => RecentLists) => setRecentState((l) => { const n = f(l); saveRecent(n); return n; });
  const [recentOpen, setRecentOpen] = useState(() => showRecentAtStartup(location.hash, location.search, navigator.webdriver === true));
  // Export readings (M10, tt-v0n): the track list lives for the session (the dialog may be closed to open another reading
  // and add it too, as the user's guide describes).
  const [exportOpen, setExportOpen] = useState(false);
  const [exportList, setExportList] = useState<ExportReading[]>([]);
  /** an explicit open (Select reading, a custom reading, a Recent entry): recorded once the reader shows it */
  const recordNext = useRef(false);
  /** bumped with each explicit open, so reopening the reading already shown records it too */
  const [recordN, setRecordN] = useState(0);
  const [play, setPlay] = useState<PlayState>('idle');
  /** waiting for audio (the lead before the start, or a hold on an underrun): progress towards the lead, 0..100 */
  const [buffering, setBuffering] = useState<number | null>(null);
  /** the browser stopped the audio and would not restart it on its own: "Tap to continue" (play-halts) */
  const [audioBlocked, setAudioBlocked] = useState(false);
  const [sung, setSung] = useState<string | null>(null);
  const [sungInfo, setSungInfo] = useState<WordInfo | null>(null);
  // The sung index mark changes on every note: a store only the staff subscribes to, never App state.
  const [markStore] = useState(createMarkStore);
  // `sung` is `${partKey}#${verse}.${word}`: a Play chains several tabs, so the word says which tab it is on.
  const sungRef = useRef<string | null>(null);
  const setSungWord = (key: string | null) => { if (key !== sungRef.current) { sungRef.current = key; setSung(key); } };
  // Tabs ticked for playback, per reading (`${reading}/${optionIdx}` → partKey → ticked; absent = ticked). In memory.
  const [ticked, setTicked] = useState<Record<string, Record<string, boolean>>>({});
  /** the "Manage sections" dialog is open (tt-nhw); `jumpN` remounts the reading view at its first verse after OK */
  const [managing, setManaging] = useState(false);
  // tt-10f: the Print dialog open; the printout being laid out (Print Hebrew / Print Music)
  const [printDlg, setPrintDlg] = useState(false);
  const [printJob, setPrintJob] = useState<PrintKind | null>(null);
  const [jumpN, setJumpN] = useState(0);
  /** The continuous reading (tt-8hr, docs/CONTINUOUS.md): the tab last CHOSEN (a tab click, an address, an open), whose
   *  start the text scrolls to (again on each `n`); `select`: then select its first word (a tab click, gv/1c). The
   *  shown tab (`sel.partKey`) otherwise follows the selection and the chant, which do not scroll to a tab start. */
  const [jump, setJump] = useState<{ key: string; n: number; select: boolean }>(() => ({ key: init.sel.partKey, n: 0, select: false }));
  /** per part of the playing call: the tab that shows it, and the verse offset there (a folded repeat follows the
   *  tab's own rows: its verse v is the tab's word key verse nMain + v) */ const playKeys = useRef<{ key: string; offset: number }[]>([]);
  /** the partId playback moved to by itself (the tab-change effect must not stop it) */ const followed = useRef<string | null>(null);
  const onSungRef = useRef<(w: ChantWord | null, mark: number | null) => void>(() => {});
  /** repeat play (F3, "Repeat play selected words"): the chant to start again when a pass ends, until Stop */
  const repeatRef = useRef<Chant | null>(null);
  /** each play and each Stop takes a generation: a load that finishes after a Stop or a newer play does nothing */
  const [playGen] = useState(() => new PlayGen());
  const stopPlayer = () => { playGen.cancel(); repeatRef.current = null; player.current?.stop(); };
  /** Stop playback and drop the sung word and note now, before the next part renders (a stale mark would
   *  highlight and scroll the new part's staff to the old part's note). */
  // Dev-only hook for scripts/staff-perf.ts and m6-colors-e2e.ts: drive the sung mark, word and play state without audio.
  if (import.meta.env.DEV) (window as unknown as { __tt?: unknown }).__tt = { markStore, setPlay, setSung: (k: string | null) => setSungWord(k) };
  const stopForPartChange = () => { stopPlayer(); markStore.set(null); setSungWord(null); };
  // Every tropedef style (three files); the chosen one per TYPE is prefs.styles.
  const [styles, setStyles] = useState<Style[] | null>(null);
  const [styleError, setStyleError] = useState<string | null>(null);
  const [staffH, setStaffH] = useState(230);
  // M8: the Tutor (its dialog, the open page) and the Melody descriptions window, opened through tutor/bus.ts.
  const [tutorData, setTutorData] = useState<TutorData | null>(null);
  const [tutorDialog, setTutorDialog] = useState(false);
  const [tutorAt, setTutorAt] = useState<{ set: number; idx: number } | null>(null);
  const tutorLast = useRef<{ set: number; idx: number } | null>(null);
  const [melodyHelp, setMelodyHelp] = useState(false);
  // M10: the user guide, opened through help/bus.ts at a page (or the top). n remounts it on every open.
  const [help, setHelp] = useState<{ data: HelpData; start: string | null; opener: HelpOpener; n: number } | null>(null);
  /** the tutor's first-open melody dialog (a lesson TYPE with no style chosen yet): its paragraphs */
  const [styleDlg, setStyleDlg] = useState<string[] | null>(null);
  const tutorSung = useRef<((w: ChantWord | null, mark: number | null) => void) | null>(null);
  /** prayers mode's Play svc: called when a string has played to its end (not on Stop), to start the next prayer */
  const prayerEnded = useRef<(() => void) | null>(null);
  const tutorApi = useRef<TutorApi | null>(null);
  const [chantMsg, setChantMsg] = useState<string | null>(null);
  // Created on first Play: the worker (and the DLL inside it) and the chant source load once.
  const player = useRef<ChantPlayer | null>(null);
  const chantDeps = useRef<Promise<ChantSource> | null>(null);
  // The melody styles feed the staff as well as Play: loaded at startup, retried on Play if they failed.
  const stylesPromise = useRef<Promise<Style[]> | null>(null);
  const getStyles = () => (stylesPromise.current ??= loadStyles().then(
    (all) => { setStyles(all); setStyleError(null); return all; },
    (e: Error) => { stylesPromise.current = null; throw e; },
  ));

  useEffect(() => {
    loadAll().then(
      (d) => setData(d),
      (e: Error) => setLoadError(e.message),
    );
    getStyles().catch((e: Error) => setStyleError(e.message));
  }, []);

  useEffect(() => onOpen((k) => {
    if (k === 'melodyHelp') { if (canMelodyHelp.current) setMelodyHelp(true); return; }
    loadTutor().then((d) => { setTutorData(d); setTutorDialog(true); }, (e: Error) => setChantMsg(`The Tutor could not be loaded: ${e.message}`));
  }), []);

  useEffect(() => onOpenHelp((start, opener) => {
    loadHelp().then((d) => setHelp((h) => ({ data: d, start, opener, n: (h?.n ?? 0) + 1 })),
      (e: Error) => setChantMsg(`The user guide could not be loaded: ${e.message}`));
  }), []);

  useEffect(() => {
    const onHash = () => {
      if (isPrayersHash(location.hash)) { stopForPartChange(); setTutorAt(null); setPrayersMode(true); return; }
      setPrayersMode(false);
      const { sel: s, bad } = selectionFromHash(location.hash);
      stopForPartChange();
      setTutorAt(null); // another reading: the tutor closes
      setNotice(bad ?? null);
      setSel(s);
      setWord(null); setFocusKey(null);
      setJump((j) => ({ key: s.partKey, n: j.n + 1, select: false }));
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  /** Prayers mode (tt-co6): entered from the toolbar, left by its "Readings" button, a reading or a tutorial opened. */
  const enterPrayers = () => {
    if (location.hash !== PRAYERS_HASH) history.pushState(null, '', PRAYERS_HASH);
    stopForPartChange(); setTutorAt(null); setChantMsg(null); setPrayersMode(true);
  };
  const leavePrayers = () => {
    if (!isPrayersHash(location.hash)) return;
    history.pushState(null, '', encodeSelection(sel));
    stopForPartChange(); setChantMsg(null); setPrayersMode(false);
  };
  /** Open a reading (not a tab change): it goes to the top of the Recent list once it resolves. */
  const openReading = (s: Selection) => {
    recordNext.current = true; setRecordN((n) => n + 1); choose(s);
  };
  /** Show `s` (another reading, or a tab of this one: `select` selects the tab's first word, as a tab click does). */
  const choose = (s: Selection, select = false) => {
    const h = encodeSelection(s);
    if (location.hash !== h) history.pushState(null, '', h);
    setPrayersMode(false);
    stopForPartChange();
    setTutorAt(null);
    setNotice(null);
    setSel(s);
    setWord(null); setFocusKey(null);
    setJump((j) => ({ key: s.partKey, n: j.n + 1, select }));
  };

  // An old address naming a TYPE="Maftir" option → its Torah option's Maftir tab, or a folded megillah repeat (Eichah
  // R2) → the tab that carries it; the address is rewritten.
  // M11: the catalogue with the custom readings (custom/useCustom.tsx), and their form.
  const custom = useCustom({ data, prefs, setPrefs, styles, choose: openReading, notify: setNotice });
  const catalog = custom.catalog;
  const canon = useMemo(() => (catalog ? canonicalSelection(catalog, sel) : sel), [catalog, sel]);
  useEffect(() => {
    if (canon === sel) {
      // The same selection written another way (leading zeros: #Mishpatim/0/KOHEN/015): the canonical address.
      const h = hashRewrite(location.hash);
      if (h) history.replaceState(null, '', h);
      return;
    }
    if (!isPrayersHash(location.hash)) history.replaceState(null, '', encodeSelection(canon));
    setSel(canon);
  }, [canon, sel]);

  const resolved = useMemo(() => {
    if (!catalog) return null;
    const r = resolveSelection(catalog, canon);
    if (r.ok) return { r, fallback: null as string | null };
    // The address names something the catalog lacks: say so, then show the default.
    const d = resolveSelection(catalog, DEFAULT_SELECTION);
    return { r: d, fallback: `${r.message} Showing ${DEFAULT_SELECTION.reading} instead.` };
  }, [catalog, canon]);

  const shownNotice = notice ?? resolved?.fallback ?? null;

  // The window title, as the original's title bar: "TropeTrainer - [<parasha>: <option>]" (reference msg 50717, shots m716).
  const shownTitle = resolved?.r.ok ? recentLabel(resolved.r.reading, resolved.r.option) : null;
  useEffect(() => { document.title = shownTitle ? `TropeTrainer - [${shownTitle}]` : 'TropeTrainer'; }, [shownTitle]);

  // Record an explicitly opened reading under the reader's title (a custom reading's catalog entry may arrive a render
  // after its open, hence here and not in openReading). One that does not resolve is not recorded.
  useEffect(() => {
    if (!recordNext.current || !resolved || !catalog) return;
    recordNext.current = false;
    const r = resolved.r;
    if (!r.ok || resolved.fallback) return;
    const entry = recentReading(canon, recentLabel(r.reading, r.option));
    setRecent((l) => addReading(l, entry));
  }, [resolved, recordN]);
  /** Open a tutorial page (the Tutor dialog or a Recent entry): it goes to the top of the Recent tutorials. */
  const openTutorial = (d: TutorData, set: number, idx: number) => {
    const lesson = d.sets[set]?.lessons[idx];
    if (!lesson) return;
    leavePrayers();
    stopForPartChange();
    setChantMsg(null);
    tutorLast.current = { set, idx };
    setTutorAt({ set, idx });
    setRecent((l) => addTutorial(l, { label: tutorialLabel(d.sets[set].name, lesson.name), set, idx }));
  };

  // Changing reading, option or tab stops playback.
  const partId = resolved?.r.ok ? `${resolved.r.reading.name}/${resolved.r.option.name}/${resolved.r.part.key}` : '';
  useEffect(() => {
    if (followed.current === partId) { followed.current = null; return; } // playback moved here: keep playing
    stopPlayer(); setChantMsg(null);
  }, [partId]);

  // The reading type's melody style: the one chosen for its tropedef TYPE (Maftir → Torah), else the default.
  const optType = resolved?.r.ok ? resolved.r.option.type : null;
  const rowTypes = resolved?.r.ok ? melodyRowTypes(resolved.r.option) : null;
  const tdType = rowTypes?.melody ?? null;
  const style = useMemo(() => (styles && tdType ? chosenStyle(styles, tdType, prefs.styles[tdType]) : null), [styles, tdType, prefs.styles]);
  // TYPEAUX (core/melody/auxMelody.ts, reference b25 3): the option's second melody, its TYPE's chosen style (else the TYPE's
  // default, "Ashkenazic - Spiro" for Eichah), shown as What you hear's second row "Eichah Melody:".
  const auxTd = rowTypes?.aux ?? null;
  const auxSt = useMemo(() => (styles && auxTd ? chosenStyle(styles, auxTd, prefs.styles[auxTd]) : null), [styles, auxTd, prefs.styles]);
  const aux = useMemo(() => (resolved?.r.ok && data ? auxMelody(resolved.r.option, data.db, auxSt) : null), [resolved, data, auxSt]);
  // While a tutorial page is open, What you hear (and Melody Help) is about the lesson's TYPE: its exercises chant in it.
  const tutorLesson = tutorAt && tutorData ? tutorData.sets[tutorAt.set]?.lessons[tutorAt.idx] ?? null : null;
  const tutorTd = tutorLesson ? styleType(tutorLesson.type) : null;
  // First open of a TYPE with no style chosen yet: set its default and say so, once (the choice persists in prefs).
  // - A blessing lesson (TorahBlessing / HaftarahBlessing, blessing-melody-dialog.png) says it in a dialog with OK.
  //   Other lessons (the Haftarah tutorial on a Torah reading, …) pop nothing and chant in the TYPE's default.
  // - The reading says it in the same box with OK (reference batch 17, 3-notice-*.png: one per style group, the raw TYPE).
  //   Never both at once: the reading's box waits until the lesson's OK. Not in Prayers mode (no reading shown).
  useEffect(() => {
    if (!styles || styleDlg) return;
    if (tutorTd && hasFirstOpenDialog(tutorTd) && prefs.styles[tutorTd] === undefined) {
      const d = defaultStyle(styles, tutorTd);
      if (d) {
        setPrefs((p) => ({ ...p, styles: { ...p.styles, [tutorTd]: d.style.name } }));
        setStyleDlg(firstOpenDialog(tutorTd, d.style.name));
        return;
      }
    }
    if (!tdType || prayersMode || prefs.styles[tdType] !== undefined) return;
    const d = defaultStyle(styles, tdType);
    if (!d) return;
    setPrefs((p) => ({ ...p, styles: { ...p.styles, [tdType]: d.style.name } }));
    setStyleDlg(firstOpenDialog(tdType, d.style.name));
  }, [styles, tdType, tutorTd, prefs.styles, styleDlg, prayersMode]);
  const tutorStyle = useMemo(() => (styles && tutorTd ? chosenStyle(styles, tutorTd, prefs.styles[tutorTd]) : null), [styles, tutorTd, prefs.styles]);
  const hearTd = tutorTd ?? tdType;
  const hearStyles = useMemo(() => (styles && hearTd ? stylesOfType(styles, hearTd) : []), [styles, hearTd]);
  const hearStyle = tutorTd ? tutorStyle : style;
  // Melody Help opens only when it can show something now (styles loaded, a type known); a press before that is ignored,
  // never latched to pop up later.
  const canMelodyHelp = useRef(false);
  canMelodyHelp.current = !!styles && !!hearTd;
  const setTypeStyle = (name: string) => { if (hearTd) setPrefs((p) => ({ ...p, styles: { ...p.styles, [hearTd]: name } })); };
  // A style change (the "What you hear" menu, usable while playing) rebuilds the staff with the new style's events:
  // stop the chant of the old style, as a part change does, so the staff and the audio never disagree. Keyed by the
  // style heard (the reading's, or the open lesson's: its TYPE may differ from the reading's) by TYPE and name, so the
  // first open (default set into prefs: the same style) and a style list reload do not stop.
  useStopOnChange(hearStyle ? `${hearStyle.type}/${hearStyle.name}${auxSt && !tutorTd ? `+${auxSt.name}` : ''}` : null, () => stopForPartChange());
  // onPlay reads the chosen styles after its await: through a ref, never a stale render's prefs.
  const prefStylesRef = useRef(prefs.styles);
  prefStylesRef.current = prefs.styles;
  // Speed and Voice are read after the same await: also through a ref (review of m4-controls).
  const prefsRef = useRef(prefs);
  prefsRef.current = prefs;
  useEffect(() => () => stopPlayer(), []);
  // Volume levels (and the other prefs) persist. Instr. reaches the player live, also mid-chant; Voice and Speed are
  // in the speak() string (playbackOpts below), so they apply from the next Play (UNVERIFIED R-SPEED-LIVE) and the
  // voice bus stays at unity gain.
  // "Play instrument accompaniment" off (the default) silences the Instr. bus; "MIDI Instrument" picks its timbre.
  useEffect(() => {
    savePrefs(prefs);
    player.current?.setLevels(VOICE_BUS_LEVEL, instrLevelFor(prefs, prefs.instrLevel));
    player.current?.setProgram(Math.max(0, GM_PROGRAMS.indexOf(prefs.midiInstrument)));
    // tt-39d: the General MIDI set is fetched only once the accompaniment is wanted (never at page load)
    if (prefs.playInstrument) { void soundFont.request(); player.current?.wantSoundFont(true); }
  }, [prefs]);

  const readingId = resolved?.r.ok ? ticksKey(resolved.r) : '';
  const tickedHere = ticked[readingId] ?? NO_TICKS;

  // The continuous reading (tt-8hr, ui/doc.ts): the ticked tabs (and the chosen tab if unticked) as one document. The
  // option object is a fresh copy on every selection change for a special Maftir: kept by its identity string, so the
  // document (and the text) is not rebuilt when only the shown tab changes.
  const optSig = resolved?.r.ok ? `${resolved.r.reading.name}/${resolved.r.optionIdx}/${canon.maftirIdx ?? ''}/${canon.annualMaftir ? 'a' : ''}` : '';
  const docOption = useMemo(() => (resolved?.r.ok ? resolved.r.option : null), [optSig, catalog]);
  const chosenTab = useMemo(() => {
    if (!docOption) return null;
    const tabs = tabParts(docOption);
    return (tabs.find((t) => t.key === jump.key) ?? tabs.find((t) => t.again?.key === jump.key))?.key ?? null;
  }, [docOption, jump.key]);
  const docTabKeys = docOption ? docParts(docOption, tickedHere, chosenTab).map((p) => p.key).join() : '';
  const shownParts = useMemo(() => (docOption ? docParts(docOption, tickedHere, chosenTab) : []), [docOption, docTabKeys]);
  const doc = useMemo(() => (data && docOption ? readingDoc(shownParts, data.db, tabParts(docOption)) : null), [data, docOption, shownParts]);

  // The player reports each sung mark; a mark in a later part of the call moves the reader to that tab (the
  // original appears to: UNVERIFIED R-PLAY-FOLLOW) without stopping, and the highlight follows.
  onSungRef.current = (w, mark) => {
    if (tutorSung.current) { tutorSung.current(w, mark); return; }
    if (!w || !resolved?.r.ok) { markStore.set(null); setSungWord(null); return; }
    const pk = playKeys.current[w.part ?? 0] ?? { key: resolved.r.part.key, offset: 0 };
    const key = pk.key;
    if (key !== partKeyRef.current) {
      partKeyRef.current = key;
      const s = { ...(resolved.fallback ? DEFAULT_SELECTION : canon), partKey: key };
      followed.current = `${resolved.r.reading.name}/${resolved.r.option.name}/${key}`;
      history.replaceState(null, '', encodeSelection(s));
      setSel(s);
      setWord(null); setFocusKey(null);
    }
    // the staff draws the document: each part's index marks count on from the part's first event (tt-8hr; tt-p91)
    const local = w.local ?? mark;
    const ev0 = evStartRef.current?.get(`${key}#${pk.offset}`);
    markStore.set(ev0 === undefined || local === null ? null : ev0 + local);
    setSungWord(`${key}#${w.verse + pk.offset}.${w.word}`);
  };

  /** The player, created on first use, primed inside the click (Safari/iOS: the AudioContext is created and resumed
   *  before any await) with the current levels and instrument. */
  function readyPlayer(): ChantPlayer {
    player.current ??= new ChantPlayer({
      state: setPlay,
      sung: (w, mark) => onSungRef.current(w, mark),
      error: (m) => setChantMsg(m),
      buffering: (on, pct) => setBuffering(on ? pct : null),
      blocked: setAudioBlocked,
      // Repeat: the next pass starts when the previous one has played out (back to back; the original's 1.67 s
      // between calls in m553-f3-repeat.times is a null audio device's render time, not a pause).
      ended: () => {
        const c = repeatRef.current;
        if (c) setTimeout(() => { if (repeatRef.current === c) player.current?.play(c); }, 0);
        else if (prayerEnded.current) { const f = prayerEnded.current; setTimeout(f, 0); }
      },
    });
    const p = player.current;
    p.prime();
    p.setLevels(VOICE_BUS_LEVEL, instrLevelFor(prefs, prefs.instrLevel));
    p.setProgram(Math.max(0, GM_PROGRAMS.indexOf(prefs.midiInstrument)));
    p.wantSoundFont(prefs.playInstrument);
    return p;
  }
  /** The tutor's exercise chant (TutorView builds it; the voice and its options are the reader's). */
  const startTutorChant = (c: Chant) => {
    const p = readyPlayer();
    p.play(c);
  };
  const tutorSpeakOpts = () => hearSpeakOpts(prefsRef.current, playbackOpts(prefsRef.current.speed, prefsRef.current.voiceLevel));
  const [setTutorSung] = useState(() => (f: ((w: ChantWord | null, mark: number | null) => void) | null) => { tutorSung.current = f; });

  /**
   * Play (tt-1j8: readerPlay.ts): the toolbar's Play / F5 / Space ({ kind: 'play' }: the shown tab, then every following
   * ticked tab, as one call, from the selected word; a multi-word range once), a "Play (with options)" item or F3/F4,
   * or a double-clicked word. Repeat plays until Stop.
   */
  async function onPlay(req: PlayRequest = { kind: 'play' }) {
    if (!data || !resolved?.r.ok) return;
    setChantMsg(null);
    const r = resolved.r;
    // The span in the document's keys, then in the tab it starts on (ui/doc.ts localSpan): a span inside one tab is
    // exactly the old tab-local span (the byte gates). With nothing selected, the shown tab's first word as before.
    const d = docRef.current, shownTab = r.part.key;
    const dt = d ? docTab(d, shownTab) : undefined;
    const tabGroups = dt ? groupsRef.current.slice(dt.start, dt.end) : [];
    const loc = selRef.current && d ? localSpan(d, playSpan(req, selRef.current, groupsRef.current, 0), shownTab)
      : { tab: shownTab, span: playSpan(req, null, tabGroups, 0) };
    if (!loc) return;
    const sp = loc.span, playTab = loc.tab;
    const p = readyPlayer();
    setPlay('loading');
    const at = partId;
    const type = resolved.r.option.type;
    await runPlay({
      gen: playGen,
      load: () => { chantDeps.current ??= loadChantSource(); return Promise.all([chantDeps.current, getStyles()]).then(([, all]) => all); },
      build: (all) => {
        if (at !== partIdRef.current) return null; // the tab changed while loading
        const td = styleType(type);
        const st = chosenStyle(all, td, prefStylesRef.current[td]);
        const at2 = melodyRowTypes(r.option).aux, ast = at2 ? chosenStyle(all, at2, prefStylesRef.current[at2]) : null;
        if (!st) throw new ChantUnavailable(`No melody style for ${typeLabel(td)} in the tropedef files.`);
        // The What you hear choices (hear.ts hearSpeakOpts → core/speak/hearOpts.ts; gated in speak-hear.test.ts), Speed
        // and Voice: prefs read through the ref (after the await). The span and the string: readerPlay.ts readerChant
        // (gated byte for byte in speak-play-from, speak-range-play, speak-range-flags).
        const rc = readerChant(data.db, r.option, playTab, tickedRef.current, sp, st, prefsRef.current, ast);
        if ('error' in rc) return rc;
        playKeys.current = rc.playing.map((t, i) => (t.shownAs ? { key: t.shownAs, offset: rc.rowsOf[i - 1].length } : { key: t.key, offset: 0 }));
        partKeyRef.current = rc.playing[rc.from].key;
        return { chant: rc.chant, repeat: sp.repeat };
      },
      play: (c) => p.play(c),
      setRepeat: (c) => { repeatRef.current = c; },
      idle: (msg) => { setPlay('idle'); if (msg) setChantMsg(msg); },
    });
  }
  const partIdRef = useRef(partId);
  partIdRef.current = partId;
  const partKeyRef = useRef<string | null>(null);

  // The staff: the events Play chants (melodyFor with CHANT_OPTS and the type's flags), every reading type, with the
  // rests as Play sings them: with "Shorten trope pauses" ticked the staff draws the shortened rests too (observed, reference
  // msg 50551: m524e-staff-shorten-on.png, eighth/quarter rests become sixteenths; notes unchanged; tt-knv).
  const part = resolved?.r.ok ? resolved.r : null;
  const shortenPauses = prefs.shortenPauses;
  const hebrewUnderMusic = prefs.hebrewUnderMusic;
  // "Show tropes on English transliteration" (tt-jdj): the trope marks at the syllables and the verse-end colon; the
  // option names the English transliteration, so it does nothing under Hebrew lyrics.
  const translitTropes = prefs.tropesOnTranslit && !hebrewUnderMusic;
  const loadedRows = useMemo(() => (data && part ? partRows(part.part, data.db) : null), [data, partId]);
  const rows = loadedRows && 'rows' in loadedRows ? loadedRows.rows : null;
  // A range that does not expand (a sedrot typo, data-rulings/known-data-issues.json): no melody will ever load.
  const rowsError = loadedRows && 'error' in loadedRows ? loadedRows.error : null;
  /** One tab's staff (the shown tab's, and each printed tab's for Print Music): its rows, then its folded repeat's
   *  (Eichah 5:21 after 5:22, tt-p91) on a new system labelled with the repeat's key. `rows`: both, as the text pane
   *  (tabRows); `againEv`: the first event of the repeat (its index marks count on from the tab's). */
  const staffOfRows = (p: Part): TabStaff | { error: string } | null => {
    if (!style || !optType || !data) return null;
    return tabStaff(p, data.db, style, optType, { shortenPauses, hebrewUnderMusic, translitTropes, aux,
      tabs: resolved?.r.ok ? tabParts(resolved.r.option) : [] });
  };
  /** The staff of the whole document (tt-8hr Stage 2, ui/docStaff.ts): it runs on across the drawn tabs, in the
   *  document's keys; each part melodised with the flags of a call over the document. */
  const staff = useMemo(() => {
    if (!rows || !doc || !style || !optType || !resolved?.r.ok) return null;
    const base = { ...melodyOptsFor(CHANT_OPTS, optType), ...(shortenPauses && { shortenPauses: true }), ...(aux && { aux }) };
    try {
      const r = docStaff(doc, tabParts(resolved.r.option), (ps) => partFlagsFor(optType, ps, style), (rs, f) => {
        const events = melodyFor(rs, style, { ...base, ...(f ?? {}) });
        const items = hebrewUnderMusic ? staffItems(events, rs, hebrewLyrics(rs), undefined, staffSpelling(style))
          : translitTropes ? staffItems(events, rs, withVerseColon(rs, translitLyrics(rs)), translitMarks(rs), staffSpelling(style))
          : staffItems(events, rs, translitLyrics(rs), undefined, staffSpelling(style));
        return { events, items };
      }, optType);
      return 'error' in r ? { error: r.error.replace('the melody', `the "${style.name.trim()}" melody`) } : r;
    } catch (e) { return { error: (e as Error).message }; }
  }, [!!rows, doc, style, optType, shortenPauses, hebrewUnderMusic, translitTropes, aux]);
  /** each played part's first event on the staff (`${tab}#${offset}`, as playKeys): the sung index marks count on */
  const evStartRef = useRef<Map<string, number> | null>(null);
  evStartRef.current = staff && 'items' in staff ? staff.evStart : null;
  const printStaff = (p: Part): PrintStaff => staffOfRows(p);
  const noStyle = !!styles && !!tdType && !style;
  // M6: how the shown part closes (its last trope group's colour) and the style's special-melody words (underlined).
  const closing = useMemo(() => {
    if (!rows || !optType || !part) return undefined;
    try {
      const f = partFlagsFor(optType, [part.part], style ?? undefined)?.(0, rows);
      return f ? { endOfAliyah: !!f.endOfAliyah, endOfBook: !!f.endOfBook } : undefined;
    } catch { return undefined; }
  }, [rows, optType, part?.part, style]);
  // Each drawn tab's closing: the flags a call over the whole document gives it (tt-8hr Stage 2), as Play sings it: a
  // haftarah's sections close only at the last (HS1), the tab before a repeat is plain and the repeat closes (RP1).
  const closings = useMemo(() => (doc && optType ? docClosings(doc, (ps) => partFlagsFor(optType, ps, style ?? undefined)) : new Map()),
    [doc, optType, style]);
  const closingFn = useMemo(() => (k: string) => closings.get(k), [closings]);
  // The status bar's trope names: the reading's melody style's ENCODING tradition (tt-38p, reference msg 50632); the original
  // has no separate trope-name setting.
  const tradition = data ? traditionOf(data.names, style?.encoding) : '';
  // R-MELODY-WORDS (reference b25 1): the MELODY entries count lettered words; the UI's word keys count tokens (a paragraph
  // marker `S` is one): Exo 15:1's Song TIP 10–17 underlines אָשִׁירָה … בַּיָּם, the verse's last word.
  const tips = useMemo(() => {
    const t = style ? melodyTips(style) : null;
    return t && data ? byToken(t, (v) => data.db.verse(v.book, v.chapter, v.verse)?.text) : t;
  }, [style, data]);
  const infos = useMemo(() => (rows && part ? infoVerses(rows, part.part.range.book, prefs.showUnknown) : []), [rows, prefs.showUnknown]);
  // tt-1j8 over the continuous reading (tt-8hr): the document's trope groups (Play to end of Trope Group, F3/F4), its
  // words in reading order (the arrows cross the tabs), and the selection (`word` the anchor, `focusKey` the other end),
  // all in the document's keys (ui/doc.ts). The staff and Play take the shown tab's own keys (toLocal / toDoc).
  const dw = useMemo(() => (doc ? docWords(doc, prefs.showUnknown) : { groups: [], order: [], info: [] }), [doc, prefs.showUnknown]);
  const { order } = dw;
  const rsel: RangeSel | null = word ? { anchor: word.key, focus: focusKey ?? word.key } : null;
  const rangeList = useMemo(() => (focusKey && word && focusKey !== word.key ? rangeKeys({ anchor: word.key, focus: focusKey }, order) : []),
    [word?.key, focusKey, order]);
  const rangeSet = useMemo(() => (rangeList.length > 1 ? new Set(rangeList) : null), [rangeList]);
  const shownKey = part?.part.key ?? '';
  /** the staff's range (the staff is the document's: its keys) */
  const rangeRefs = useMemo(() => {
    if (rangeList.length < 2 || !doc) return null;
    const l = rangeList.map((k) => parseKey(k));
    return l.length ? l : null;
  }, [rangeList, doc, shownKey]);
  const selRef = useRef(rsel); selRef.current = rsel;
  const docRef = useRef(doc); docRef.current = doc;
  const groupsRef = useRef(dw.groups); groupsRef.current = dw.groups;
  const tickedRef = useRef(tickedHere); tickedRef.current = tickedHere;
  const book = part?.part.range.book ?? '';
  // The shown tab follows the selection (b4/4b: stepped from Section 1 into Section 2, Section 2 is the tab; b4/1c: the
  // view mostly Shlishi, the selection on Sheini's 2:19, Sheini is the tab). It moves without a scroll, and a play in
  // progress goes on (as when the chant moves the tab).
  useEffect(() => {
    if (!word || !doc || !resolved?.r.ok) return;
    const t = toLocal(doc, word.key)?.tab;
    if (!t || t === resolved.r.part.key) return;
    const s = { ...(resolved.fallback ? DEFAULT_SELECTION : canon), partKey: t };
    followed.current = `${resolved.r.reading.name}/${resolved.r.option.name}/${t}`;
    history.replaceState(null, '', encodeSelection(s));
    setSel(s);
  }, [word?.key, doc]);
  // A tab click: its first word selected (gv/1c: וַיְדַבֵּר boxed, status "(EXO 30:11)"), once the document has the tab.
  const jumpDone = useRef(-1);
  useEffect(() => {
    if (!jump.select || jumpDone.current === jump.n || !doc || !chosenTab) return;
    const t = docTab(doc, chosenTab);
    if (!t) return;
    jumpDone.current = jump.n;
    const first = order.find((k) => { const v = Number(k.split('.')[0]); return v >= t.start && v < t.end; });
    const [v, w] = first ? first.split('.').map(Number) : [-1, -1];
    const i = first ? wordInfo(book, dw.info, v, w, tips) : null;
    if (i) { setWord(i); setFocusKey(null); }
  }, [jump, doc, chosenTab, order]);
  /** A click on a word (Hebrew or score): select it; with Shift, extend the range from the anchor. */
  const select = (w: WordInfo, shift = false) => {
    if (shift) window.getSelection()?.removeAllRanges(); // Shift+click extends the browser's text selection too
    const next = clickSel(selRef.current, w.key, shift);
    if (shift && word) setFocusKey(next.focus); else { setWord(w); setFocusKey(null); }
  };
  /** A double-click on a word: that word alone (m553-dbl-hebrew, -dbl-score). */
  const activate = (w: WordInfo) => {
    window.getSelection()?.removeAllRanges();
    setWord(w); setFocusKey(null);
    selRef.current = { anchor: w.key, focus: w.key };
    void onPlay({ kind: 'dbl', key: w.key });
  };
  // Stable for the memoised ReadingView and Staff (they must not re-render on every App render).
  const handlers = useRef({ select, activate }); handlers.current = { select, activate };
  const [onSelectWord] = useState(() => (w: WordInfo, shift?: boolean) => handlers.current.select(w, shift));
  const [onActivateWord] = useState(() => (w: WordInfo) => handlers.current.activate(w));
  /** a word of the document (its doc verse and word index) */
  const infoAt = (v: number, w: number) => (part ? wordInfo(book, dw.info, v, w, tips) : null);
  /** a word of the staff (the document's keys) */
  const staffInfo = (v: number, w: number) => infoAt(v, w);
  const pickStaff = (v: number, w: number, shift?: boolean) => { const i = staffInfo(v, w); if (i) select(i, shift); };
  const activateStaff = (v: number, w: number) => { const i = staffInfo(v, w); if (i) activate(i); };
  /** A "Play (with options)" item: it goes onto the button and plays. */
  const playWith = (m: PlayMode) => { setPlayOption(m); void onPlay({ kind: 'mode', mode: m }); };

  // The hotkeys (readerPlay.ts hotkey): F2 Stop, F3 repeat, F4 to end of Trope Group, F5 Play, Space Play/Stop, the
  // arrows (Shift: a range). Not while a modal dialog is open or while typing. In the tutor only F2, F5 and Space.
  const keyRef = useRef<(e: KeyboardEvent) => void>(() => {});
  keyRef.current = (e: KeyboardEvent) => {
    const t = e.target instanceof Element ? e.target : document.body;
    const modal = !!document.querySelector('[aria-modal="true"]');
    const a = hotkey(e, { tag: t.tagName, editable: (t as HTMLElement).isContentEditable === true, role: t.getAttribute('role') }, modal);
    if (!a) return;
    const reader = !!data && !!resolved?.r.ok && !tutorAt && !prayersMode;
    if ((tutorAt || prayersMode) && !(a === 'stop' || a === 'play' || a === 'toggle')) return;
    if (!tutorAt && !prayersMode && !reader) return;
    e.preventDefault(); // F5 reloads, F3 finds, Space scrolls, the arrows scroll
    const playing = play !== 'idle';
    // prayers mode stops through its view, which also ends a running Play svc (review item 1)
    if (a === 'stop' || (a === 'toggle' && playing)) { if (prayersMode && prayerApi.current) prayerApi.current.stop(); else stopPlayer(); return; }
    if (a === 'play' || a === 'toggle') {
      if (playing) return; // F5 as the Play button: disabled while playing
      if (tutorAt) { tutorApi.current?.play(); return; }
      if (prayersMode) { prayerApi.current?.play(); return; }
      // Space on a focused word (Tab, or the click that focused it) acts on that word: it is selected and played from,
      // unless it is part of the selection already (a range Shift+clicked to it plays as the range).
      const fk = a === 'toggle' ? t.closest('.hebrew [data-key]')?.getAttribute('data-key') ?? null : null;
      const sel = spaceSel(selRef.current, order, fk);
      if (sel && sel !== selRef.current) {
        const i = infoAt(parseKey(sel.anchor).verse, parseKey(sel.anchor).word);
        if (i) { setWord(i); setFocusKey(null); selRef.current = sel; }
      }
      void onPlay(requestFor(a)!);
      return;
    }
    if (a === 'repeat' || a === 'group') { void onPlay(requestFor(a)!); return; }
    // arrows: Left = forward in the Hebrew
    const forward = a === 'next' || a === 'extendNext', shift = a === 'extendNext' || a === 'extendPrev';
    const next = arrowSel(selRef.current, order, forward, shift);
    if (!next) return;
    if (shift && word) { setFocusKey(next.focus); return; }
    const i = infoAt(parseKey(next.anchor).verse, parseKey(next.anchor).word);
    if (i) { setWord(i); setFocusKey(next.focus === next.anchor ? null : next.focus); }
  };
  useEffect(() => {
    const h = (e: KeyboardEvent) => keyRef.current(e);
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);
  const ref = (key: string | null) => (key ? { verse: Number(key.split('.')[0]), word: Number(key.split('.')[1]) } : null);
  // `sung` is `${tab}#${its own key}`: the staff shows it on its tab; the text, in the document's keys.
  const sungTab = sung ? sung.slice(0, sung.indexOf('#')) : null, sungLocal = sung ? sung.slice(sung.indexOf('#') + 1) : null;
  const sungHere = sung && doc && sungTab !== null && sungLocal !== null ? toDoc(doc, sungTab, sungLocal) : null;
  const staffCurrent = play === 'playing' && sung ? ref(sungHere) : word ? ref(word.key) : null;

  // Drag the split: the handle captures the pointer, so moves keep arriving outside it (and outside the window);
  // up, cancel and a lost capture all end the drag.
  function startDrag(e: PointerEvent) {
    e.preventDefault();
    const el = e.currentTarget as HTMLElement;
    const id = e.pointerId;
    const y0 = e.clientY, h0 = staffH;
    const move = (m: PointerEvent) => { if (m.pointerId === id) setStaffH(Math.max(90, Math.min(window.innerHeight - 200, h0 + y0 - m.clientY))); };
    const end = () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', end);
      el.removeEventListener('pointercancel', end);
      el.removeEventListener('lostpointercapture', end);
      if (el.hasPointerCapture?.(id)) el.releasePointerCapture(id);
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('lostpointercapture', end);
    try { el.setPointerCapture(id); } catch { end(); }
  }

  return (
    <div class="app">
      {!prayersMode && <Toolbar
        onRecent={() => setRecentOpen(true)}
        onReadings={() => setPicking(true)}
        onPrayers={enterPrayers}
        onExport={() => setExportOpen(true)}
        prefs={prefs}
        setPrefs={setPrefs}
        disabled={!data}
        play={play}
        hearType={hearTd ? typeLabel(hearTd) : null}
        hearStyles={hearStyles.map((s) => s.name)}
        hearStyle={hearStyle?.name ?? null}
        setHearStyle={setTypeStyle}
        aux={!tutorTd && auxTd && styles ? { label: auxLabel(auxTd), styles: stylesOfType(styles, auxTd).map((s) => s.name), style: auxSt?.name ?? null,
          set: (name: string) => setPrefs((p) => ({ ...p, styles: { ...p.styles, [auxTd]: name } })) } : null}
        onPlay={() => (tutorAt ? tutorApi.current?.play() : prayersMode ? prayerApi.current?.play() : void onPlay())}
        playOption={playOption}
        onPlayOption={tutorAt || prayersMode ? undefined : playWith}
        onStop={() => stopPlayer()}
        buffering={buffering}
        audioBlocked={audioBlocked}
        onContinue={() => player.current?.resumeFromGesture()}
        onPrint={tutorAt || prayersMode || !resolved?.r.ok ? undefined : () => setPrintDlg(true)}
      />}
      {loadError && (
        <div class="banner" role="alert">
          <strong>Content failed to load.</strong> {loadError}. Check that the dev server can read the data
          directory, then reload.
        </div>
      )}
      {!loadError && resolved && !resolved.r.ok && <div class="banner" role="alert">{resolved.r.message}</div>}
      {shownNotice && !prayersMode && <div class="notice" role="status">{shownNotice}</div>}
      {chantMsg && <div class="notice chant-msg" role="status">{chantMsg}</div>}
      {!data && !loadError && !prayersMode && <div class="loading">Loading readings…</div>}
      {tutorAt && tutorData && tutorData.sets[tutorAt.set] && data && (
        <TutorView
          key={tutorAt.set}
          set={tutorData.sets[tutorAt.set]}
          idx={tutorAt.idx}
          onNav={(idx) => { setChantMsg(null); setTutorAt({ set: tutorAt.set, idx }); tutorLast.current = { set: tutorAt.set, idx }; }}
          heb={tutorData.heb}
          names={data.names}
          style={tutorStyle}
          play={play}
          speakOpts={tutorSpeakOpts}
          startChant={startTutorChant}
          stopChant={() => stopPlayer()}
          setSungHandler={setTutorSung}
          error={setChantMsg}
          api={tutorApi}
          boxColors={{ on: prefs.tropeColors, colors: prefs.groupColors }}
          hebrewUnderMusic={prefs.hebrewUnderMusic}
          pausalColors={prefs.pausalColors}
        />
      )}
      {prayersMode && !tutorAt && (
        <PrayerView
          pick={{ service: prefs.prayerService, item: prefs.prayerItem }}
          onPick={(x) => setPrefs((p) => ({ ...p, prayerService: x.service, prayerItem: x.item }))}
          play={play}
          settings={prefs}
          setSettings={setPrefs}
          prefs={() => prefsRef.current}
          startChant={startTutorChant}
          stopChant={() => stopPlayer()}
          setSungHandler={setTutorSung}
          setEndedHandler={(f) => { prayerEnded.current = f; }}
          buffering={buffering}
          audioBlocked={audioBlocked}
          onContinue={() => player.current?.resumeFromGesture()}
          error={setChantMsg}
          api={prayerApi}
          onClose={leavePrayers}
        />
      )}
      {data && resolved?.r.ok && !tutorAt && !prayersMode && (
        <>
          <AliyahTabs
            key={`${resolved.r.reading.name}/${resolved.r.optionIdx}`}
            option={resolved.r.option}
            active={resolved.r.part.key}
            onPick={(k) => choose({ ...(resolved.fallback ? DEFAULT_SELECTION : canon), partKey: k }, true)}
            ticked={tickedHere}
            onManage={() => setManaging(true)}
          />
          <main class="page">
            <ReadingView
              key={`${resolved.r.reading.name}/${resolved.r.option.name}#${jumpN}`}
              db={data.db}
              reading={resolved.r.reading}
              option={docOption ?? resolved.r.option}
              part={resolved.r.part}
              parts={shownParts}
              closingOf={closingFn}
              jump={chosenTab ? { key: chosenTab, n: jump.n } : null}
              prefs={prefs}
              selected={word}
              onSelect={onSelectWord}
              range={rangeSet}
              onActivate={onActivateWord}
              sung={sungHere}
              onSung={setSungInfo}
              closing={closing}
              tips={tips}
            />
          </main>
          {prefs.showMusic && <div class="split" role="separator" aria-orientation="horizontal" aria-label="Resize the staff pane"
            onPointerDown={startDrag} />}
          {prefs.showMusic && <section class="staff-pane" aria-label="Staff notation" style={{ height: `${staffH}px` }}>
            {styleError && <p class="staff-msg" role="alert">The melody styles failed to load: {styleError}</p>}
            {noStyle && <p class="staff-msg" role="alert">No melody style for {typeLabel(tdType!)} in the tropedef files.</p>}
            {rowsError && <p class="staff-msg" role="alert">The staff could not be built: {rowsError}</p>}
            {!styleError && !noStyle && !rowsError && !staff && <p class="staff-msg">Loading the melody…</p>}
            {staff && 'error' in staff && <p class="staff-msg" role="alert">The staff could not be built: {staff.error}</p>}
            {rows && staff && 'items' in staff && (
              <Staff key={`${resolved?.r.ok ? `${resolved.r.reading.name}/${resolved.r.option.name}` : ''}/${docTabKeys}`} items={staff.items} rows={staff.rows} decor={staff.decor} current={staffCurrent} mark={markStore}
                wordGap={wordGap(prefs.musicSpaces)} extender={prefs.hebrewUnderMusic ? '-->' : undefined}
                playing={play === 'playing'} onPick={pickStaff} range={rangeRefs} onActivate={activateStaff} jumpN={jump.select ? jump.n : undefined} />
            )}
          </section>}
        </>
      )}
      {statusBarShown({ prayers: prayersMode, tutor: !!tutorAt }) && <StatusBar word={word} tradition={tradition} names={data?.names ?? null} play={play} sung={sungInfo} buffering={buffering !== null} />}
      {managing && data && resolved?.r.ok && (() => {
        const rows = sectionRows(resolved.r.option);
        const to = (k: string, select = false) => choose({ ...(resolved.fallback ? DEFAULT_SELECTION : canon), partKey: k }, select);
        return (
          <ManageSections
            key={readingId}
            reading={resolved.r.reading.name}
            option={resolved.r.option.name}
            rows={rows}
            ticked={tickedHere}
            onCancel={() => setManaging(false)}
            onJump={(k) => to(k, true)}
            onOk={(t) => {
              // Observed: after OK the unticked tabs are greyed and the reading jumps back to its first verse.
              setManaging(false);
              setTicked({ ...ticked, [readingId]: t });
              const first = firstSection(rows);
              if (first) to(first);
              setJumpN((n) => n + 1);
            }}
          />
        );
      })()}
      {printDlg && (
        <PrintOptions
          value={prefs.print}
          onCancel={() => setPrintDlg(false)}
          onPrint={(kind, p) => { setPrintDlg(false); setPrefs({ ...prefsRef.current, print: p }); setPrintJob(kind); }}
        />
      )}
      {printJob && data && resolved?.r.ok && (
        <PrintView
          kind={printJob}
          parts={printedParts(resolved.r.option, tickedHere)}
          db={data.db}
          reading={resolved.r.reading}
          option={resolved.r.option}
          prefs={prefs}
          staffOf={printStaff}
          mark={markStore}
          onDone={() => setPrintJob(null)}
        />
      )}
      {tutorDialog && tutorData && (
        <TutorDialog
          sets={tutorData.sets}
          initial={tutorLast.current}
          onCancel={() => setTutorDialog(false)}
          onOpen={(set, idx) => {
            setTutorDialog(false);
            openTutorial(tutorData, set, idx);
          }}
        />
      )}
      {styleDlg && <StyleSetDialog paragraphs={styleDlg} onOk={() => setStyleDlg(null)} />}
      {melodyHelp && styles && hearTd && (
        <MelodyHelp entries={melodyHelpEntries(styles, hearTd)} onClose={() => setMelodyHelp(false)} />
      )}
      {help && <HelpViewer key={help.n} data={help.data} start={help.start} returnFocus={help.opener} onClose={() => setHelp(null)} />}
      {picking && data && (
        <SelectReading
          catalog={data.catalog}
          current={sel}
          calendar={picking.calendar}
          session={pickerSession.current}
          onClose={() => setPicking(false)}
          onPick={(s) => { setPicking(false); openReading(s); }}
          onCustom={() => { setPicking(false); custom.open(); }}
          onRecent={() => { setPicking(false); setRecentOpen(true); }}
        />
      )}
      {recentOpen && data && catalog && (
        <RecentDialog
          lists={recent}
          onCancel={() => setRecentOpen(false)}
          onNewReading={() => { setRecentOpen(false); setPicking(true); }}
          onNewTutorial={() => { setRecentOpen(false); openTutor(); }}
          onCalendar={() => { setRecentOpen(false); setPicking(true, true); }}
          onOpenReading={(i) => {
            const r = recent.readings[i];
            const first = r && firstTabKey(catalog, r);
            setRecentOpen(false);
            if (!r) return;
            if (!first) { setNotice(`"${r.label}" can no longer be opened.`); return; }
            openReading(reopenSelection(r, first));
          }}
          onOpenTutorial={(i) => {
            const t = recent.tutorials[i];
            setRecentOpen(false);
            if (t) loadTutor().then((d) => { setTutorData(d); openTutorial(d, t.set, t.idx); },
              (e: Error) => setChantMsg(`The Tutor could not be loaded: ${e.message}`));
          }}
          onDeleteReading={(i) => setRecent((l) => deleteReading(l, i))}
          onDeleteTutorial={(i) => setRecent((l) => deleteTutorial(l, i))}
        />
      )}
      {exportOpen && data && (
        <ExportDialog
          db={data.db}
          readings={exportList}
          onAdd={resolved?.r.ok ? () => {
            const r = resolved.r;
            if (!r.ok) return null;
            if (!style) return 'The melody styles are still loading; try again in a moment.';
            // the reading as it is set now: its ticked sections, melody style, speed, voice and What you hear
            // from the selected word's verse on (b8 2a-2d: a Gen 1:5 word gives 146 tracks); nothing selected: all
            const s = selRef.current, d = docRef.current;
            const before = (a: string, b: string) => { const x = parseKey(a), y = parseKey(b); return x.verse - y.verse || x.word - y.word; };
            const firstKey = s && (before(s.anchor, s.focus) <= 0 ? s.anchor : s.focus);
            const at = firstKey && d ? toLocal(d, firstKey) : null;
            const e = exportReading(data.db, recentLabel(r.reading, r.option), r.option, tickedHere, style, prefsRef.current,
              at && { part: at.tab, verse: at.verse }, auxSt);
            if ('error' in e) return e.error;
            setExportList((l) => [...l, e]);
            return null;
          } : null}
          onDelete={(i) => setExportList((l) => l.filter((_, j) => j !== i))}
          onClear={() => setExportList([])}
          onClose={() => setExportOpen(false)}
        />
      )}
      {custom.dialog}
      {splash && <Splash ready={!!data || !!loadError || prayersMode} onDone={() => setSplash(false)} />}
    </div>
  );
}
