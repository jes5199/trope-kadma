// The mobile UI (slice 1, tt-ri6s.1): one reading at <READ_PREFIX><readingId> (base.ts), its aliyot as a horizontal tab strip, the
// text large with the trope-group colours, and a player bar. The settings travel in the address as a profile
// (profile.ts); the reader's own defaults and the shared profiles they opened live in localStorage (storage.ts).
// Playback is the workalike's: ui/readerPlay.ts readerChant → ui/player.ts ChantPlayer (the DECtalk worker).
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { loadAll, loadStyles, type Loaded } from '../ui/store';
import { ChantPlayer, type PlayState } from '../ui/player';
import { loadChantSource, type ChantSource, type ChantWord } from '../ui/chant';
import { PlayGen, readerChant, runPlay } from '../ui/readerPlay';
import { tapAction, tapSpan } from './tap';
import { VOICE_BUS_LEVEL, VOL_STEPS } from '../ui/volume';
import { ACCENTS, GM_PROGRAMS, VOICES, instrLevelFor, melodyLabel } from '../ui/hear';
import { sfBusy, soundFont, type SoundFontState } from '../ui/soundfont';
import { loadPickerPrefs } from '../ui/pickerPrefs';
import type { Style } from '../core/melody/tropedef';
import { chosenStyle, styleType, stylesOfType, typeLabel } from '../core/melody/styles';
import { auxMelody, melodyRowTypes } from '../core/melody/auxMelody';
import { SPEED_POSITIONS } from '../core/speak/speed';
import { parseRoute, profileKey, routeUrl, slugify, LAYOUTS, PALETTE_IDS, SIZES, THEMES, type LayoutId, type LinkProfile, type Route, type SizeId, type ThemeId } from './profile';
import { PALETTE_LABEL, paletteColors, profilePrefs } from './settings';
import { COLOR_TABLE, groupColor, rgb } from '../core/tropes/colors';
import { addRecent, defaultsWith, loadDefaults, loadRecent, profileFromDefaults, saveDefaults, saveRecent, type RecentShared } from './storage';
import { openRef, thisWeek } from './reading';
import { todayAbs } from './week';
import { TextView } from './TextView';
import { tabClosing } from './closing';
import { preferPlayback } from './audioSession';
import { StaffView, createSungStore } from './StaffView';
import { tabInfo } from './tabInfo';
import { tabHeadings } from './headings';
import { tabStaff } from '../ui/tabStaff';
import { READ_HOME, isReadingsPath, readingsParams, readingsUrl } from './base';
import { BADGE_LABEL, badgeDetail, readingBadge, type Badge, type ValidationIndex } from './validation';
import { encodeReadingId } from './profile';
import validationIndex from './generated/validation.json';
import { ReadingsPicker } from './ReadingsPicker';
import type { PickEntry } from './readingsList';

/** The product's name in this UI (owner request; the workalike keeps its own). */
export const APP_NAME = 'Trope Kadma';
const VALIDATION = validationIndex as ValidationIndex;

const SIZE_PX: Record<SizeId, number> = { s: 26, m: 32, l: 40, xl: 50 };
const SIZE_LABEL: Record<SizeId, string> = { s: 'Small', m: 'Medium', l: 'Large', xl: 'Extra large' };
const THEME_LABEL: Record<ThemeId, string> = { system: 'Automatic', light: 'Light', dark: 'Dark' };
/** the palette swatches the sheet shows: the colours a palette paints, once each, in the colour table's order */
const swatches = (id: (typeof PALETTE_IDS)[number]) => COLOR_TABLE.map((e) => groupColor(e.key, paletteColors(id)))
  .filter((c, i, all) => !c.every((x) => x === 255) && all.findIndex((d) => d.join() === c.join()) === i);

/** The SoundFont's load state (ui/soundfont.ts), live (as the workalike's HearPanel useSoundFont). */
function useSoundFont(): SoundFontState {
  const [st, setSt] = useState(soundFont.state);
  useEffect(() => { setSt(soundFont.state); return soundFont.subscribe(setSt); }, []);
  return st;
}
const LAYOUT_LABEL: Record<LayoutId, string> = { text: 'Text', staff: 'Staff', both: 'Both' };

const here = (): Route => parseRoute(location.pathname, location.search);
type Sheet = null | 'style' | 'settings' | 'check';

export function App() {
  const [data, setData] = useState<Loaded | null>(null);
  const [styles, setStyles] = useState<Style[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [route, setRouteState] = useState<Route>(here);
  const [defaults, setDefaults] = useState(loadDefaults);
  const [recent, setRecent] = useState<RecentShared[]>(loadRecent);
  /** the tabs played while on "mine" (per reading, this session: the defaults keep no tabs) */
  const [mineTabs, setMineTabs] = useState<string[] | null>(null);
  const [sheet, setSheet] = useState<Sheet>(null);
  /** the Readings picker (mobile-5) is open */
  const [picking, setPicking] = useState(false);
  /** at READINGS_PATH: the picker is the page (its view and search in the address) */
  const [page, setPage] = useState(() => isReadingsPath(location.pathname));
  const [toast, setToast] = useState<{ text: string; url?: string } | null>(null);
  const [play, setPlay] = useState<PlayState>('idle');
  const [sung, setSung] = useState<{ tab: string; key: string } | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  /** a shared address arrived (load, back/forward, the switcher): record it in the recent list once resolved */
  const arrived = useRef(true);

  useEffect(() => {
    loadAll().then(setData, (e: Error) => setLoadError(e.message));
    loadStyles().then(setStyles, (e: Error) => setLoadError(e.message));
    const onPop = () => { arrived.current = true; stop(); setPage(isReadingsPath(location.pathname)); setRouteState(here()); };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  /** Go to `r`: push (a new place: another profile, reading) or replace (the same place, refined). */
  const go = (r: Route, how: 'push' | 'replace', arrive = false) => {
    const url = routeUrl(r);
    if (url !== location.pathname + location.search) history[how === 'push' ? 'pushState' : 'replaceState'](null, '', url);
    arrived.current = arrive;
    setRouteState(r);
  };

  // READ_HOME (or an unreadable address): this week's reading.
  useEffect(() => {
    if (!data || route.reading || page) return;
    const ref = thisWeek(data.catalog, todayAbs(), loadPickerPrefs().locale);
    if (ref) go({ ...route, reading: ref, at: null }, 'replace', arrived.current);
  }, [data, route, page]);

  const opened = useMemo(() => (data && route.reading ? openRef(route.reading, data.catalog, data.db) : null), [data, route.reading]);
  const ok = opened && !('error' in opened) ? opened : null;
  const type = ok?.styleType ?? null;
  const shared = route.profile !== null;
  const profile: LinkProfile = route.profile ?? { ...profileFromDefaults(defaults, type), tabs: mineTabs };
  const typeStyles = useMemo(() => (styles && type ? stylesOfType(styles, type) : []), [styles, type]);
  const style = useMemo(() => {
    if (!styles || !type) return null;
    const named = profile.style ? typeStyles.find((s) => slugify(s.name) === profile.style)?.name : undefined;
    return chosenStyle(styles, type, named);
  }, [styles, type, typeStyles, profile.style]);
  /** how far this reading, in this melody, is checked against the original (slice 2: validation.ts) */
  const badge: Badge | null = useMemo(() => (ok && style && route.reading
    ? readingBadge(VALIDATION, encodeReadingId(route.reading), ok.option, slugify(style.name), route.reading.kind === 'range') : null), [ok, style, route.reading]);
  const unindexed = route.reading?.kind === 'range';
  const styleMissing = !!(styles && profile.style && style && slugify(style.name) !== profile.style);
  const tab = ok ? (ok.tabs.find((t) => t.key === route.at) ?? ok.tabs[0]) : null;
  /** how the shown tab closes: its last group End of Aliyah / End of Book, as the workalike draws it (closing.ts) */
  const closing = useMemo(() => (ok && tab && data ? tabClosing(ok.option, tab.key, data.db, style) : undefined), [ok, tab?.key, data, style]);
  const tabKey = tab?.key ?? null;
  /** the classic pane's headings for the shown tab (owner request): book head, notes, section label, aliyah box */
  const headings = useMemo(() => (data && ok && tab ? tabHeadings(ok.tabs, tab.key, data.db) : []), [data, ok, tab]);
  // The music staff (slice 4, tt-ri6s.12): the shown tab's, as the workalike draws it (ui/tabStaff.ts), only when shown.
  const layout = profile.layout;
  const tabStaffOf = useMemo(() => {
    if (layout === 'text' || !data || !ok || !tab || !style || !styles) return null;
    const auxType = melodyRowTypes(ok.option).aux;
    const aux = auxType ? auxMelody(ok.option, data.db, chosenStyle(styles, auxType, undefined)) : null;
    // "Shorter pauses" draws the shortened rests, as the workalike's staff does (tt-knv)
    return tabStaff(tab, data.db, style, ok.option.type, { aux, tabs: ok.tabs, shortenPauses: profile.shorten });
  }, [layout === 'text', data, ok, tab, style, styles, profile.shorten]);
  const tabsRef = useRef<HTMLElement>(null);
  useEffect(() => { tabsRef.current?.querySelector('.m-tab.on')?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }); }, [tabKey]);
  useEffect(() => { setMineTabs(null); setSelected(null); }, [route.reading && routeUrl({ reading: route.reading, at: null, profile: null })]);
  useEffect(() => { document.title = ok ? `${ok.title} · ${APP_NAME}` : APP_NAME; }, [ok?.title]);

  // The exact profile a link sends: the style resolved to the one in use (so the receiver hears the same melody).
  const exact: LinkProfile = { ...profile, style: style ? slugify(style.name) : profile.style };
  const label = (p: LinkProfile) => `${ok?.title ?? 'Reading'}: ${style ? melodyLabel(style.name) : p.style ?? 'default melody'}, speed ${p.speed}`
    + `${p.voice ? `, ${p.voice}` : ''}${p.instr ? `, ${GM_PROGRAMS[p.midi]}` : ''}`;

  // The theme (slice 3): the profile's, else the system's (mobile.css: :root[data-theme]).
  useEffect(() => {
    const el = document.documentElement;
    if (profile.theme === 'system') delete el.dataset.theme; else el.dataset.theme = profile.theme;
  }, [profile.theme]);

  // Record an arrived shared profile (once it resolves) at the top of the recent list.
  useEffect(() => {
    if (!arrived.current || !ok || !route.profile || !route.reading || !styles) return;
    arrived.current = false;
    const entry = { url: profileKey(route.reading, route.profile), label: label(route.profile), opened: Date.now() };
    setRecent((l) => { const n = addRecent(l, entry); saveRecent(n); return n; });
  }, [ok, route, styles]);

  /** A setting changed: on "mine" it is saved as the default (the tabs for this session); on a shared profile it changes
   *  only this page's profile (the address), never the defaults. `keepPlaying`: a change of what is shown only (the
   *  layout), so the chant goes on. */
  const setProfile = (p: LinkProfile, keepPlaying = false) => {
    if (!keepPlaying) stop();
    if (shared) { go({ ...route, profile: p }, 'replace'); return; }
    const d = defaultsWith(defaults, type, p);
    setDefaults(d); saveDefaults(d);
    setMineTabs(p.tabs);
  };
  const useMine = () => { stop(); go({ ...route, profile: null }, 'push'); setSheet(null); };
  const makeDefault = () => {
    const d = defaultsWith(defaults, type, exact);
    setDefaults(d); saveDefaults(d);
    setMineTabs(exact.tabs);
    go({ ...route, profile: null }, 'replace');
    setToast({ text: 'Saved as your default' });
  };
  const openRecent = (e: RecentShared) => {
    stop(); setSheet(null);
    const r = parseRoute(e.url.split('?')[0], e.url.includes('?') ? e.url.slice(e.url.indexOf('?')) : '');
    go(r, 'push', true);
  };
  /** The Readings picker's style for a reading of `optionType`: this reading's when the TYPE is the same, else the one
   *  the pick would play in (mine: the saved style for that TYPE; shared: that TYPE's default). */
  const styleSlugFor = (optionType: string): string | null => {
    if (!styles) return null;
    const t = styleType(optionType);
    if (t === type && style) return slugify(style.name);
    const saved = shared ? null : defaults.styles[t];
    const s = chosenStyle(styles, t, saved ? stylesOfType(styles, t).find((x) => slugify(x.name) === saved)?.name : undefined);
    return s ? slugify(s.name) : null;
  };
  /** A pick opens that reading on its first tab with the same profile: mine stays mine; a shared one keeps its settings
   *  (its melody too when the reading is of the same TYPE; the tabs are the reading's own). A Go to line (a custom
   *  range too, tt-ri6s.14) opens the same way. */
  const pickReading = (e: Pick<PickEntry, 'option'> & { ref: NonNullable<Route['reading']> }) => {
    stop(); setPicking(false); setPage(false);
    const p =route.profile ? { ...route.profile, tabs: null, style: styleType(e.option.type) === type ? route.profile.style : null } : null;
    go({ ...route, reading: e.ref, at: null, profile: p }, 'push');
  };
  /** the shown tab's info bar (owner request): a tap on the tab already shown opens it; a tap anywhere closes it */
  const [tabInfoOpen, setTabInfoOpen] = useState(false);
  const chooseTab = (key: string) => {
    if (key === tabKey) { setTabInfoOpen((o) => !o); return; }
    setTabInfoOpen(false); stop(); setSelected(null); go({ ...route, at: key }, 'replace');
  };
  useEffect(() => {
    if (!tabInfoOpen) return;
    // any other tap closes it (the shown tab's own tap toggles it in chooseTab)
    const close = (e: Event) => { if (!(e.target as Element | null)?.closest?.('.m-tab.on')) setTabInfoOpen(false); };
    document.addEventListener('click', close, true);
    return () => document.removeEventListener('click', close, true);
  }, [tabInfoOpen]);
  useEffect(() => setTabInfoOpen(false), [tabKey, route.reading]);

  const share = async () => {
    if (!route.reading) return;
    const url = location.origin + routeUrl({ reading: route.reading, at: route.at, profile: exact });
    const nav = navigator as Navigator & { share?: (d: ShareData) => Promise<void> };
    if (nav.share) {
      try { await nav.share({ title: `${ok?.title ?? 'A reading'} · ${APP_NAME}`, text: `${ok?.title ?? 'A reading'} in ${APP_NAME}`, url }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; }
    }
    try { await navigator.clipboard.writeText(url); setToast({ text: 'Link copied', url }); } catch { setToast({ text: 'Copy this link', url }); }
  };
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 4000); return () => clearTimeout(t); }, [toast]);

  // ---- playback (the workalike's path: readerChant → ChantPlayer)
  const player = useRef<ChantPlayer | null>(null);
  const chantDeps = useRef<Promise<ChantSource> | null>(null);
  const [gen] = useState(() => new PlayGen());
  const [msg, setMsg] = useState<string | null>(null);
  const playKeys = useRef<{ key: string; offset: number }[]>([]);
  const [sungStore] = useState(createSungStore);
  const onSung = useRef<(w: ChantWord | null, mark: number | null) => void>(() => {});
  onSung.current = (w, mark) => {
    if (!w) { setSung(null); sungStore.set(null); return; }
    const pk = playKeys.current[w.part ?? 0];
    if (!pk) return;
    const local = w.local ?? mark;
    sungStore.set(local === null ? null : { tab: pk.key, offset: pk.offset, local });
    setSung({ tab: pk.key, key: `${w.verse + pk.offset}.${w.word}` });
    // the chant moved on to a later tab: show it (without stopping)
    if (pk.key !== routeRef.current.at && pk.key !== tabRef.current) {
      tabRef.current = pk.key;
      setSelected(null);
      const r = { ...routeRef.current, at: pk.key };
      history.replaceState(null, '', routeUrl(r));
      setRouteState(r);
    }
  };
  const routeRef = useRef(route); routeRef.current = route;
  const tabRef = useRef(tabKey); tabRef.current = tabKey;
  function stop() { gen.cancel(); player.current?.stop(); setSung(null); sungStore.set(null); }
  useEffect(() => () => stop(), []);

  // The accompaniment's General MIDI sounds are fetched only once it is wanted (as the workalike: never at page load).
  const sf = useSoundFont();
  useEffect(() => { if (profile.instr) { void soundFont.request(); player.current?.wantSoundFont(true); } }, [profile.instr]);

  /** The player, primed inside the click, with the profile's accompaniment (as the workalike's readyPlayer). */
  function ready(pf: LinkProfile): ChantPlayer {
    player.current ??= new ChantPlayer({
      state: setPlay, sung: (w, mark) => onSung.current(w, mark), error: (m) => setMsg(m),
    });
    const p = player.current;
    p.prime();
    const prefs = profilePrefs(pf);
    p.setLevels(VOICE_BUS_LEVEL, instrLevelFor(prefs, prefs.instrLevel));
    p.setProgram(pf.midi);
    p.wantSoundFont(pf.instr);
    return p;
  }
  /** Play / Stop (the player bar): Play starts from the cursor (the selected word), else the tab's start. */
  function onPlay() {
    if (play !== 'idle') { stop(); return; }
    void start('from', selected);
  }
  /** A tap on a word (tap.ts): playing, the chant goes on from it at once; else it becomes the cursor, or (the cursor
   *  tapped again) it is sung alone, as the workalike's double-click on a word. */
  function onTap(key: string) {
    const a = tapAction(key, selected, play !== 'idle');
    setSelected(key);
    if (a.kind === 'select') return;
    stop();
    void start(a.kind, key);
  }
  async function start(kind: 'from' | 'word', key: string | null) {
    if (!data || !ok || !tab || !style || !styles) return;
    setMsg(null);
    preferPlayback(); // iOS: play through the ring/silent switch (owner request), inside the gesture, before any audio
    const p = ready(profile);
    setPlay('loading');
    const option = ok.option, from = tab.key, pf = profile;
    const ticked: Record<string, boolean> = pf.tabs ? Object.fromEntries(ok.tabs.map((t) => [t.key, pf.tabs!.includes(t.key)])) : {};
    const sp = tapSpan(kind, key);
    const auxType = melodyRowTypes(option).aux;
    await runPlay({
      gen,
      load: () => { chantDeps.current ??= loadChantSource(); return chantDeps.current; },
      build: () => {
        const rc = readerChant(data.db, option, from, ticked, sp, style, profilePrefs(pf),
          auxType ? chosenStyle(styles, auxType, undefined) : null);
        if ('error' in rc) return rc;
        playKeys.current = rc.playing.map((t, i) => (t.shownAs ? { key: t.shownAs, offset: rc.rowsOf[i - 1].length } : { key: t.key, offset: 0 }));
        return { chant: rc.chant, repeat: false };
      },
      play: (c) => p.play(c),
      setRepeat: () => {},
      idle: (m) => { setPlay('idle'); if (m) setMsg(m); },
    });
  }

  // ---- render
  if (loadError) return <main class="m-app"><p class="m-error" role="alert">{APP_NAME} could not load its texts: {loadError}</p></main>;
  const err = opened && 'error' in opened ? opened.error : null;
  const tabsPlayed = (k: string) => !profile.tabs || profile.tabs.includes(k);

  return (
    <main class="m-app">
      {/* one line at 390 px (owner request): the title (ellipsis), the badge dot, then Readings, settings and share as
          44 px icons; the profile switcher ("My settings") moved into the settings sheet's first row */}
      <header class="m-head">
        <h1 class="m-title">{ok?.title ?? (err ? 'Reading not found' : 'Opening…')}</h1>
        {badge && (
          <button class={`m-icon m-badge ${badge.level}`} onClick={() => setSheet('check')} aria-haspopup="dialog"
            aria-label={`${BADGE_LABEL[badge.level]} in ${style ? melodyLabel(style.name) : 'this melody'}: what this means`} title={BADGE_LABEL[badge.level]}>
            <span class="m-dot" aria-hidden="true" />
          </button>
        )}
        <button class="m-icon m-readings" onClick={() => setPicking(true)} aria-label="Readings" aria-haspopup="dialog" disabled={!data}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5C6.5 4.5 9.5 4.5 12 6c2.5-1.5 5.5-1.5 8-.5V19c-2.5-1-5.5-1-8 .5-2.5-1.5-5.5-1.5-8-.5z" /><path d="M12 6v13.5" /></svg>
        </button>
        <button class={`m-icon m-gear${shared ? ' shared' : ''}`} onClick={() => setSheet('settings')} aria-label={shared ? 'Settings (shared settings)' : 'Settings'} aria-haspopup="dialog">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8" /><circle cx="16" cy="7" r="2.2" /><circle cx="10" cy="17" r="2.2" /></svg>
        </button>
        <button class="m-icon m-share" onClick={share} aria-label="Share link" disabled={!ok}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" /></svg>
        </button>
      </header>

      {shared && ok && (
        <div class="m-banner" role="status">
          <span><b>Shared profile.</b> You are hearing the sender's settings{styleMissing ? ' (their melody is not available here, so the default plays)' : ''}.</span>
          <button class="m-link" onClick={useMine}>Use mine</button>
        </div>
      )}

      {ok && (
        <nav class="m-tabs" aria-label="Sections" ref={tabsRef}>
          {ok.tabs.map((t) => (
            <button key={t.key} class={`m-tab${t.key === tabKey ? ' on' : ''}${tabsPlayed(t.key) ? '' : ' muted'}`} aria-current={t.key === tabKey ? 'page' : undefined}
              data-tab={t.key} onClick={() => chooseTab(t.key)} aria-expanded={t.key === tabKey ? tabInfoOpen : undefined}>{t.label}</button>
          ))}
        </nav>
      )}

      <section class={`m-body${ok ? ` m-views m-layout-${layout}` : ''}`}>
        {err && <p class="m-error" role="alert">{err} <a href={READ_HOME}>Open this week's reading</a></p>}
        {tabInfoOpen && tab && (() => {
          const info = tabInfo(tab);
          return info && (
            <div class="m-tabinfo" role="status" data-tab={tab.key}>
              <p><b>{info.label}</b> <span class="m-tabinfo-range">{info.range}</span></p>
              <p>{info.text}</p>
            </div>
          );
        })()}
        {ok && tab && layout !== 'text' && tabStaffOf && ('error' in tabStaffOf
          ? <p class="m-error" role="alert">The staff could not be built: {tabStaffOf.error}</p>
          : <StaffView tab={tab.key} items={tabStaffOf.items} rows={tabStaffOf.rows} decor={tabStaffOf.decor} againEv={tabStaffOf.againEv}
            sung={sungStore} selected={selected} onTap={onTap} scale={layout === 'staff' ? 1.6 : 1.1} />)}
        {ok && tab && data && layout !== 'staff' && (
          <TextView part={tab} db={data.db} closing={closing} colors={profile.colors} palette={paletteColors(profile.palette)} pausal={profile.pausal} px={SIZE_PX[profile.size]}
            sung={sung && sung.tab === tab.key ? sung.key : null} selected={selected} onTap={onTap} headings={headings} />
        )}
        {!ok && !err && <p class="m-wait">Loading the text…</p>}
      </section>

      {msg && <p class="m-msg" role="alert">{msg}</p>}
      {toast && <div class="m-toast" role="status" data-url={toast.url}>{toast.text}{toast.url && <input readOnly value={toast.url} onFocus={(e) => (e.target as HTMLInputElement).select()} />}</div>}

      <footer class="m-player">
        <button class={`m-play ${play}`} onClick={onPlay} disabled={!ok || !style} aria-label={play === 'idle' ? (selected ? 'Play from the selected word' : 'Play') : 'Stop'}>
          {play === 'idle'
            ? <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
            : <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="1.5" /></svg>}
        </button>
        <button class="m-chip m-style" onClick={() => setSheet('style')} disabled={!style}>
          <small>{type ? typeLabel(type) : 'Melody'}</small>
          <span>{style ? melodyLabel(style.name) : '…'}</span>
        </button>
        <button class="m-chip m-speed" onClick={() => setSheet('settings')} aria-label={`Speed ${profile.speed}, settings`}>
          <small>Speed</small><span>{profile.speed}</span>
        </button>
      </footer>

      {(picking || page) && data && (() => {
        // on the /readings page the address carries the view and the search (base.ts readingsUrl); a view chosen is also
        // kept in the profile, as from the reader
        const at = page ? readingsParams(location.search) : null;
        const view = at?.view ?? profile.view ?? 'calendar';
        return (
          <ReadingsPicker catalog={data.catalog} db={data.db} onGo={pickReading} today={todayAbs()} locale={loadPickerPrefs().locale} view={view}
            onView={(v) => {
              if (at) history.replaceState(null, '', readingsUrl({ view: v, q: readingsParams(location.search).q }));
              setProfile({ ...profile, view: v === 'book' ? 'book' : undefined });
            }}
            styleSlugFor={styleSlugFor} current={route.reading ? encodeReadingId(route.reading) : null} onPick={pickReading}
            initialQuery={at?.q ?? ''} onQuery={at ? (q) => history.replaceState(null, '', readingsUrl({ view, q })) : undefined}
            onClose={() => {
              if (!page) { setPicking(false); return; }
              setPage(false); go({ ...route, reading: null, at: null }, 'push'); // READ_HOME: this week's reading
            }} />
        );
      })()}

      {sheet && (
        <div class="m-scrim" onClick={() => setSheet(null)}>
          <div class={`m-sheet${sheet === 'settings' ? ' m-full' : ''}`} role="dialog" aria-modal="true" aria-label={sheet === 'style' ? 'Melody' : sheet === 'settings' ? 'Settings' : 'Checked against the original'}
            onClick={(e) => e.stopPropagation()}>
            {sheet !== 'settings' && <div class="m-grab" aria-hidden="true" />}
            {sheet === 'style' && (
              <>
                <h2>Melody for {type ? typeLabel(type) : 'this reading'}</h2>
                <ul class="m-list">
                  {typeStyles.map((s) => (
                    <li key={s.name}>
                      <button class={style?.name === s.name ? 'on' : ''} aria-pressed={style?.name === s.name}
                        onClick={() => { setProfile({ ...profile, style: slugify(s.name) }); setSheet(null); }}>{melodyLabel(s.name)}</button>
                    </li>
                  ))}
                </ul>
              </>
            )}
            {sheet === 'settings' && <SettingsSheet profile={profile} set={setProfile} close={() => setSheet(null)} shared={shared} sf={sf}
              profiles={(
                <>
                  <ul class="m-list m-profiles">
                    <li><button class={shared ? '' : 'on'} aria-pressed={!shared} onClick={useMine}>
                      My settings<small>{style && !shared ? melodyLabel(style.name) : 'Your saved melody'}, speed {defaults.speed}</small></button></li>
                    {recent.map((e) => (
                      <li key={e.url}>
                        <button class={shared && route.reading && route.profile && profileKey(route.reading, route.profile) === e.url ? 'on' : ''}
                          aria-pressed={!!(shared && route.reading && route.profile && profileKey(route.reading, route.profile) === e.url)}
                          onClick={() => openRecent(e)} data-url={e.url}>
                          {e.label}<small>Opened {new Date(e.opened).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</small>
                        </button>
                      </li>
                    ))}
                  </ul>
                  {!recent.length && <p class="m-note">Profiles from links people share with you show up here.</p>}
                  {shared && <button class="m-wide" onClick={() => { makeDefault(); setSheet(null); }}>Make this my default</button>}
                </>
              )}
              styles={typeStyles} style={style} typeName={type ? typeLabel(type) : null} tabs={ok && ok.tabs.length > 1 ? ok.tabs : null} />}
            {sheet === 'check' && badge && (() => {
              const d = badgeDetail(badge, unindexed);
              return (
                <div class="m-check">
                  <h2>Checked against the original</h2>
                  <p class={`m-badge-big ${badge.level}`}><span class="m-dot" aria-hidden="true" />{BADGE_LABEL[badge.level]}</p>
                  <p class="m-check-what">{ok?.title}, {style ? melodyLabel(style.name) : 'this melody'}</p>
                  <ul class="m-check-lines">
                    <li data-line="chant">{d.chant}</li>
                    <li data-line="text">{d.text}</li>
                  </ul>
                  <h3>What does this mean?</h3>
                  <p>We compare {APP_NAME} with the original TropeTrainer 6, verse by verse: the same notes, the same timing.</p>
                  <dl class="m-legend">
                    <dt><span class="m-dot verified" aria-hidden="true" />Verified</dt><dd>This melody is checked for this book, and every verse of this reading matched the original.</dd>
                    <dt><span class="m-dot partial" aria-hidden="true" />Partly verified</dt><dd>Some verses matched the original; the rest are not checked yet.</dd>
                    <dt><span class="m-dot none" aria-hidden="true" />Not verified</dt><dd>No verse of this reading has been checked in this melody yet.</dd>
                  </dl>
                  <p class="m-note">Parts not verified yet are likely right; they just have not been checked. The badges update as more checks land.</p>
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </main>
  );
}

type SheetProps = {
  profile: LinkProfile; set(p: LinkProfile, keepPlaying?: boolean): void; close(): void; shared: boolean; sf: SoundFontState; profiles: ComponentChildren;
  styles: Style[]; style: Style | null; typeName: string | null; tabs: { key: string; label: string }[] | null;
};

/** One on/off row: the label, a line saying what it does, and a large switch. */
function Toggle({ name, label, hint, on, set }: { name: string; label: string; hint?: string; on: boolean; set(v: boolean): void }) {
  return (
    <label class="m-row m-toggle">
      <span><b>{label}</b>{hint && <small>{hint}</small>}</span>
      <input type="checkbox" role="switch" name={name} checked={on} onChange={(e) => set((e.target as HTMLInputElement).checked)} />
    </label>
  );
}
/** A long list: the phone's own picker. */
function Pick({ name, label, value, options, set, disabled }: { name: string; label: string; value: string; options: { value: string; label: string }[];
  set(v: string): void; disabled?: boolean }) {
  return (
    <label class="m-row m-pick">
      <b>{label}</b>
      <select name={name} value={value} disabled={disabled} onChange={(e) => set((e.target as HTMLSelectElement).value)}>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}
/** A level 0..max on a slider, its value shown. */
function Level({ name, label, value, max, set, disabled }: { name: string; label: string; value: number; max: number; set(v: number): void; disabled?: boolean }) {
  return (
    <label class="m-row m-level">
      <span><b>{label}</b><output>{value}</output></span>
      <input type="range" name={name} min={0} max={max} step={1} value={value} disabled={disabled}
        onChange={(e) => set(Number((e.target as HTMLInputElement).value))} />
    </label>
  );
}

/** The settings (slice 3, owner request): everything that changes what you hear and see, all profile settings. */
function SettingsSheet({ profile: p, set, close, shared, sf, styles, style, typeName, tabs, profiles }: SheetProps) {
  // the layout only changes what is shown: the chant goes on (owner request: the Text / Staff / Both switch lives here)
  const put = <K extends keyof LinkProfile>(k: K, v: LinkProfile[K]) => set({ ...p, [k]: v }, k === 'layout');
  const tabsPlayed = (k: string) => !p.tabs || p.tabs.includes(k);
  const pitchText = p.pitch === 0 ? 'Normal' : `${Math.abs(p.pitch)} semitone${Math.abs(p.pitch) === 1 ? '' : 's'} ${p.pitch > 0 ? 'higher' : 'lower'}`;
  const instrHint = !p.instr ? "The melody's notes on an instrument"
    : sfBusy(sf) ? 'Loading instrument sounds…' : sf === 'failed' ? 'Instrument sounds unavailable: simple tones' : "The melody's notes on an instrument";
  return (
    <div class="m-settings">
      <div class="m-sheet-head">
        <h2>Settings</h2>
        <button type="button" class="m-done" onClick={close}>Done</button>
      </div>
      {/* one settings sheet (owner request): the profile first (My settings, the recent shared ones, Make this my default),
          then the layout, then the settings themselves */}
      <section aria-labelledby="set-profile" class="m-set-profile">
        <h3 id="set-profile">Profile</h3>
        {profiles}
      </section>
      <p class="m-note m-scope">{shared ? 'These changes apply to this shared profile only, and travel in its link.' : 'Saved in this browser as your settings. Share sends them with the link.'}</p>

      <section aria-labelledby="set-layout">
        <h3 id="set-layout">Layout</h3>
        <div class="m-row m-col">
          <b>Show</b>
          <div class="m-seg m-viewseg" role="group" aria-label="Show">
            {LAYOUTS.map((l) => (
              <button key={l} type="button" class={p.layout === l ? 'on' : ''} aria-pressed={p.layout === l} data-layout={l}
                onClick={() => put('layout', l)}>{LAYOUT_LABEL[l]}</button>
            ))}
          </div>
        </div>
      </section>

      <section aria-labelledby="set-chant">
        <h3 id="set-chant">Chant</h3>
        {styles.length > 0 && (
          <Pick name="melody" label={`Melody${typeName ? ` (${typeName})` : ''}`} value={style?.name ?? ''}
            options={styles.map((s) => ({ value: s.name, label: melodyLabel(s.name) }))} set={(v) => put('style', slugify(v))} />
        )}
        <Level name="speed" label="Speed" value={p.speed} max={SPEED_POSITIONS - 1} set={(v) => put('speed', v)} />
        <Toggle name="shorten" label="Shorter pauses" hint="Shorten the trope pauses between words" on={p.shorten} set={(v) => put('shorten', v)} />
      </section>

      <section aria-labelledby="set-voice">
        <h3 id="set-voice">Voice</h3>
        <Toggle name="sing" label="Sing the words" hint="Off: only the accompaniment and the highlight" on={p.sing} set={(v) => put('sing', v)} />
        <Pick name="voice" label="Singer" value={p.voice} options={[{ value: '', label: 'Default' }, ...VOICES.map((v) => ({ value: v, label: v }))]}
          set={(v) => put('voice', v)} />
        <Pick name="accent" label="Accent" value={p.accent} options={[{ value: '', label: 'Default' }, ...ACCENTS.map((v) => ({ value: v, label: v }))]}
          set={(v) => put('accent', v)} />
        <div class="m-row m-stepper">
          <span><b>Pitch</b><small>{pitchText}</small></span>
          <div>
            <button type="button" aria-label="Lower" disabled={p.pitch <= -12} onClick={() => put('pitch', p.pitch - 1)}>−</button>
            <output name="pitch">{p.pitch > 0 ? `+${p.pitch}` : p.pitch}</output>
            <button type="button" aria-label="Higher" disabled={p.pitch >= 12} onClick={() => put('pitch', p.pitch + 1)}>+</button>
          </div>
        </div>
        <Level name="vol" label="Voice volume" value={p.vol} max={VOL_STEPS} set={(v) => put('vol', v)} disabled={!p.sing} />
      </section>

      <section aria-labelledby="set-instr">
        <h3 id="set-instr">Accompaniment</h3>
        <Toggle name="instr" label="Play an instrument" hint={instrHint} on={p.instr} set={(v) => put('instr', v)} />
        <Pick name="midi" label="Instrument" value={String(p.midi)} disabled={!p.instr}
          options={GM_PROGRAMS.map((n, i) => ({ value: String(i), label: n }))} set={(v) => put('midi', Number(v))} />
        <Level name="ivol" label="Instrument volume" value={p.ivol} max={VOL_STEPS} set={(v) => put('ivol', v)} disabled={!p.instr} />
      </section>

      <section aria-labelledby="set-colour">
        <h3 id="set-colour">Colours</h3>
        <Toggle name="colors" label="Colour the trope groups" on={p.colors} set={(v) => put('colors', v)} />
        <div class={`m-palettes${p.colors ? '' : ' off'}`} role="group" aria-label="Colour scheme">
          {PALETTE_IDS.map((id) => (
            <button key={id} type="button" class={p.palette === id ? 'on' : ''} aria-pressed={p.palette === id} data-value={id} disabled={!p.colors}
              onClick={() => put('palette', id)}>
              <span class="m-swatches" aria-hidden="true">{swatches(id).map((c, i) => <i key={i} style={{ background: rgb(c) }} />)}</span>
              {PALETTE_LABEL[id]}
            </button>
          ))}
        </div>
        <Toggle name="pausal" label="Colour tropes by pausal power" hint="Red: strong stops, orange: lesser stops, green: joining" on={p.pausal}
          set={(v) => put('pausal', v)} />
        <div class="m-row m-col">
          <b>Appearance</b>
          <div class="m-seg" role="group" aria-label="Appearance">
            {THEMES.map((t) => (
              <button key={t} type="button" class={p.theme === t ? 'on' : ''} aria-pressed={p.theme === t} data-value={t} onClick={() => put('theme', t)}>{THEME_LABEL[t]}</button>
            ))}
          </div>
        </div>
      </section>

      <section aria-labelledby="set-text">
        <h3 id="set-text">Text</h3>
        <div class="m-row m-col">
          <b>Text size</b>
          <div class="m-seg m-sizes" role="group" aria-label="Text size">
            {SIZES.map((s) => (
              <button key={s} type="button" class={p.size === s ? 'on' : ''} aria-pressed={p.size === s} aria-label={SIZE_LABEL[s]}
                onClick={() => put('size', s)} style={{ fontSize: `${14 + SIZES.indexOf(s) * 4}px` }}>א</button>
            ))}
          </div>
        </div>
      </section>

      {tabs && (
        <section aria-labelledby="set-tabs">
          <h3 id="set-tabs">Sections to play</h3>
          <div class="m-checks">
            {tabs.map((t) => (
              <label key={t.key}>
                <input type="checkbox" checked={tabsPlayed(t.key)} onChange={(e) => {
                  const on = (e.target as HTMLInputElement).checked;
                  const cur = tabs.map((x) => x.key).filter(tabsPlayed);
                  const next = on ? tabs.map((x) => x.key).filter((k) => k === t.key || cur.includes(k)) : cur.filter((k) => k !== t.key);
                  put('tabs', next.length === tabs.length ? null : next);
                }} />{t.label}
              </label>
            ))}
          </div>
        </section>
      )}
      <button type="button" class="m-wide" onClick={close}>Done</button>
    </div>
  );
}
