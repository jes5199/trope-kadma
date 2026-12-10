// The mobile UI's address and profile (slice 1, tt-ri6s.1). Pure: no DOM, no storage.
//
// An address is `<READ_PREFIX><readingId>?<profile>&at=<tab>` (base.ts: `/read/...`):
// - readingId: a catalogue reading, `<sedrot READING NAME>[~<optionIdx>][~m<maftirIdx>|~a]` (the workalike's Selection
//   without its tab: ui/selection.ts), or a custom range `<BOOK>.<ch>.<v>-<ch>.<v>` (GEN.1.1-2.3). The whole id is one
//   path segment, encodeURIComponent'd.
// - profile: present exactly when `v` is. `v=1&style=<slug>&speed=<0..13>&tabs=<KEY,KEY,...>&colors=<0|1>&size=<s|m|l|xl>`,
//   then (slice 3, tt-ri6s.11; still v=1: each optional, written only when it is not its default, so a slice-1 link
//   reads as before, but in the original's launch colours) what you hear: `voice=<child|soprano|alto|tenor|baritone|bass>`, `accent=<slug>`, `pitch=<-12..12>`,
//   `sing=0`, `shorten=1`, `vol=<0..6>`, `instr=1`, `midi=<0..127>`, `ivol=<0..6>`; and what you see: `palette=<five|ten>`
//   (default v5: the original's launch colours, mostly white; owner request), `pausal=1`, `theme=<light|dark>` (default the system's);
//   and (slice 4, tt-ri6s.12) `layout=<text|staff>`: the text alone / the staff alone (default both: the text, the staff below it; owner request);
//   and the English translation (english.ts): `ens=0` none under the staff (default on), `ent=1` under each verse of the text (default off).
//   A missing or unreadable param takes its default; unknown params are ignored. With no `v`, the reader's own saved
//   defaults apply ("mine"); with one, the link's profile applies exactly ("shared"). Optional `view=book`: the Readings
//   picker opens By book (mobile-5; absent: By calendar). Written only when set, so older links stay as they were.
// - at: the tab shown (not part of the profile: two links to different tabs of one profile are the same profile).
import { DEFAULT_SPEED, SPEED_POSITIONS } from '../core/speak/speed';
import { VOICE_NAMES } from '../core/speak/hearOpts';
import { ACCENTS, GM_PROGRAMS } from '../ui/hear';
import { DEFAULT_INSTR_LEVEL, DEFAULT_VOICE_LEVEL, VOL_STEPS } from '../ui/volume';
import { READ_HOME, READ_PREFIX } from './base';

export const PROFILE_VERSION = 1;
export const SIZES = ['s', 'm', 'l', 'xl'] as const;
export type SizeId = (typeof SIZES)[number];
/** What the reader shows: the text, the music staff, or both (the staff strip above the text). */
export const LAYOUTS = ['text', 'staff', 'both'] as const;
export type LayoutId = (typeof LAYOUTS)[number];

/** The trope-group colour sets: the workalike's three palettes (core/tropes/colors.ts PALETTES, in its order). */
export const PALETTE_IDS = ['v5', 'five', 'ten'] as const;
export type PaletteId = (typeof PALETTE_IDS)[number];
export const THEMES = ['system', 'light', 'dark'] as const;
export type ThemeId = (typeof THEMES)[number];

/** The settings a link carries, for the one reading it opens. `style`: the melody style's slug for the reading's
 *  tropedef TYPE (null: that TYPE's default). `tabs`: the tabs played (null: all).
 *  What you hear, as the workalike's "What you hear" panel and Volume rows (ui/hear.ts, ui/volume.ts): `voice` and
 *  `accent` are its list entries ('' = blank, its default), `pitch` semitones (its "+N tones"), `sing` "Sing or Speak
 *  words", `shorten` "Shorten trope pauses between words", `vol` the Voice row (0..6), `instr` "Play instrument
 *  accompaniment", `midi` the GM program (0-based, "MIDI Instrument"), `ivol` the Instr. row.
 *  What you see: `colors` the trope-group colours, in `palette`; `pausal` "Color tropes to show pausal power"; `theme`;
 *  `layout` the text, the staff, or both; `enStaff` / `enText` the English translation under the staff / under each verse of the text. */
export type LinkProfile = {
  style: string | null; speed: number; tabs: string[] | null; colors: boolean; size: SizeId;
  voice: string; accent: string; pitch: number; sing: boolean; shorten: boolean; vol: number;
  instr: boolean; midi: number; ivol: number;
  palette: PaletteId; pausal: boolean; theme: ThemeId; layout: LayoutId; enStaff: boolean; enText: boolean;
  /** the Readings picker's view (mobile-5; absent: By calendar) */ view?: PickerView;
};
/** The Readings picker's view (ReadingsPicker.tsx): By calendar (the default) or By book. */
export type PickerView = 'calendar' | 'book';
export const DEFAULT_PROFILE: LinkProfile = {
  style: null, speed: DEFAULT_SPEED, tabs: null, colors: true, size: 'm',
  voice: '', accent: '', pitch: 0, sing: true, shorten: false, vol: DEFAULT_VOICE_LEVEL,
  instr: false, midi: 0, ivol: DEFAULT_INSTR_LEVEL,
  palette: 'v5', pausal: false, theme: 'system', layout: 'both', enStaff: true, enText: false,
};
/** The settings a reader keeps as their own (storage.ts): all but the reading's own (its melody slug, its tabs). */
export type Settings = Omit<LinkProfile, 'style' | 'tabs'>;
export const SETTING_KEYS = (Object.keys(DEFAULT_PROFILE) as (keyof LinkProfile)[]).filter((k) => k !== 'style' && k !== 'tabs') as (keyof Settings)[];

export type CatalogRef = { kind: 'catalog'; reading: string; optionIdx: number; maftirIdx?: number; annualMaftir?: true };
export type RangeRef = { kind: 'range'; code: string; from: { ch: number; v: number }; to: { ch: number; v: number } };
export type ReadingRef = CatalogRef | RangeRef;

export type Route = {
  /** null: no reading named (READ_HOME): this week's reading opens */ reading: ReadingRef | null;
  /** the tab shown (a Part key), null: the first */ at: string | null;
  /** null: the reader's own defaults; else the link's profile */ profile: LinkProfile | null;
  /** the version the link was written with (a later version's link still opens, best effort) */ version: number | null;
};

/** A style name → its URL slug: lower case, every run of other characters one '-', no '-' at either end. */
export function slugify(name: string): string {
  return name.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

const RANGE_RE = /^([0-9]?[A-Z]{2,3})\.(\d{1,3})\.(\d{1,3})-(\d{1,3})\.(\d{1,3})$/;
const INDEX_RE = /^\d{1,4}$/;

export function encodeReadingId(r: ReadingRef): string {
  if (r.kind === 'range') return `${r.code}.${r.from.ch}.${r.from.v}-${r.to.ch}.${r.to.v}`;
  let s = r.reading;
  if (r.optionIdx !== 0 || r.maftirIdx !== undefined || r.annualMaftir) s += `~${r.optionIdx}`;
  if (r.maftirIdx !== undefined) s += `~m${r.maftirIdx}`;
  else if (r.annualMaftir) s += '~a';
  return s;
}

/** The ref a (decoded) readingId names, or null when it cannot be read. */
export function decodeReadingId(id: string): ReadingRef | null {
  if (!id || id.length > 200) return null;
  const m = RANGE_RE.exec(id);
  if (m) {
    const [fc, fv, tc, tv] = [m[2], m[3], m[4], m[5]].map(Number);
    if (!fc || !fv || !tc || !tv || tc < fc || (tc === fc && tv < fv)) return null;
    return { kind: 'range', code: m[1], from: { ch: fc, v: fv }, to: { ch: tc, v: tv } };
  }
  const parts = id.split('~');
  const reading = parts[0];
  if (!reading.trim() || parts.length > 3) return null;
  let optionIdx = 0;
  if (parts.length >= 2) {
    if (!INDEX_RE.test(parts[1])) return null;
    optionIdx = Number(parts[1]);
  }
  if (parts.length === 3) {
    if (parts[2] === 'a') return { kind: 'catalog', reading, optionIdx, annualMaftir: true };
    const mm = /^m(\d{1,4})$/.exec(parts[2]);
    if (!mm) return null;
    return { kind: 'catalog', reading, optionIdx, maftirIdx: Number(mm[1]) };
  }
  return { kind: 'catalog', reading, optionIdx };
}

const TAB_RE = /^[A-Z][A-Z0-9]{0,11}$/;
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const bySlug = (list: readonly string[], v: string | null): string | undefined => (v ? list.find((n) => slugify(n) === v) : undefined);
const intIn = (v: string | null, lo: number, hi: number): number | null =>
  v !== null && /^-?\d{1,3}$/.test(v) && Number(v) >= lo && Number(v) <= hi ? Number(v) : null;
const flag = (v: string | null): boolean | null => (v === '0' || v === '1' ? v === '1' : null);

/** The profile of a query string's params over the defaults (each param alone: one bad param costs only itself). */
export function decodeProfile(q: URLSearchParams): LinkProfile {
  const p: LinkProfile = { ...DEFAULT_PROFILE };
  const style = q.get('style');
  if (style && style.length <= 80 && SLUG_RE.test(style)) p.style = style;
  const speed = q.get('speed');
  if (speed !== null && /^\d{1,2}$/.test(speed) && Number(speed) < SPEED_POSITIONS) p.speed = Number(speed);
  const tabs = q.get('tabs');
  if (tabs) {
    const keys = [...new Set(tabs.split(',').filter((k) => TAB_RE.test(k)))].slice(0, 32);
    if (keys.length) p.tabs = keys;
  }
  const colors = q.get('colors');
  if (colors === '0' || colors === '1') p.colors = colors === '1';
  const size = q.get('size');
  if ((SIZES as readonly string[]).includes(size ?? '')) p.size = size as SizeId;
  p.voice = bySlug(VOICE_NAMES, q.get('voice')) ?? p.voice;
  p.accent = bySlug(ACCENTS, q.get('accent')) ?? p.accent;
  p.pitch = intIn(q.get('pitch'), -12, 12) ?? p.pitch;
  p.sing = flag(q.get('sing')) ?? p.sing;
  p.shorten = flag(q.get('shorten')) ?? p.shorten;
  p.vol = intIn(q.get('vol'), 0, VOL_STEPS) ?? p.vol;
  p.instr = flag(q.get('instr')) ?? p.instr;
  p.midi = intIn(q.get('midi'), 0, GM_PROGRAMS.length - 1) ?? p.midi;
  p.ivol = intIn(q.get('ivol'), 0, VOL_STEPS) ?? p.ivol;
  const palette = q.get('palette');
  if ((PALETTE_IDS as readonly string[]).includes(palette ?? '')) p.palette = palette as PaletteId;
  p.pausal = flag(q.get('pausal')) ?? p.pausal;
  const theme = q.get('theme');
  if ((THEMES as readonly string[]).includes(theme ?? '')) p.theme = theme as ThemeId;
  if (q.get('view') === 'book') p.view = 'book';
  const layout = q.get('layout');
  if ((LAYOUTS as readonly string[]).includes(layout ?? '')) p.layout = layout as LayoutId;
  p.enStaff = flag(q.get('ens')) ?? p.enStaff;
  p.enText = flag(q.get('ent')) ?? p.enText;
  return p;
}

/** Every field as its query param (in a fixed order); `all`: the slice-3 params also when they are their defaults. */
function params(p: LinkProfile, all: boolean): [string, string][] {
  const out: [string, string][] = [];
  if (p.style) out.push(['style', p.style]);
  out.push(['speed', String(p.speed)]);
  if (p.tabs) out.push(['tabs', p.tabs.join(',')]);
  out.push(['colors', p.colors ? '1' : '0'], ['size', p.size]);
  const d = DEFAULT_PROFILE;
  const opt = (k: string, v: string, def: string) => { if (all || v !== def) out.push([k, v]); };
  opt('voice', p.voice ? slugify(p.voice) : '', '');
  opt('accent', p.accent ? slugify(p.accent) : '', '');
  opt('pitch', String(p.pitch), String(d.pitch));
  opt('sing', p.sing ? '1' : '0', '1');
  opt('shorten', p.shorten ? '1' : '0', '0');
  opt('vol', String(p.vol), String(d.vol));
  opt('instr', p.instr ? '1' : '0', '0');
  opt('midi', String(p.midi), String(d.midi));
  opt('ivol', String(p.ivol), String(d.ivol));
  opt('palette', p.palette, d.palette);
  opt('pausal', p.pausal ? '1' : '0', '0');
  opt('theme', p.theme, d.theme);
  if (p.view === 'book') out.push(['view', 'book']);
  opt('layout', p.layout, d.layout);
  opt('ens', p.enStaff ? '1' : '0', '1');
  opt('ent', p.enText ? '1' : '0', '0');
  return out;
}

/** The profile as query params, in a fixed order. Slice 1's params are always written; slice 3's only when not their
 *  default (their v=1 defaults are fixed, so the link is still exact). Every value is URL-safe as written. */
export function encodeProfile(p: LinkProfile): string {
  return [`v=${PROFILE_VERSION}`, ...params(canonicalProfile(p), false).map(([k, v]) => `${k}=${v}`)].join('&');
}

/** The same profile written one way: anything invalid reset to its default (decode ∘ encode). */
export function canonicalProfile(p: LinkProfile): LinkProfile {
  return decodeProfile(new URLSearchParams(params({ ...DEFAULT_PROFILE, ...p }, true)));
}

/** The route of a location (pathname + search). Anything unreadable falls back: no reading (this week's), no profile. */
export function parseRoute(pathname: string, search: string): Route {
  const q = new URLSearchParams(search);
  const v = q.get('v');
  const version = v !== null && /^\d{1,3}$/.test(v) && Number(v) >= 1 ? Number(v) : null;
  const profile = version !== null ? decodeProfile(q) : null;
  const atRaw = q.get('at');
  const at = atRaw && TAB_RE.test(atRaw) ? atRaw : null;
  const m = pathname.startsWith(READ_PREFIX) ? /^([^/]+)\/?$/.exec(pathname.slice(READ_PREFIX.length)) : null;
  let reading: ReadingRef | null = null;
  if (m) {
    try { reading = decodeReadingId(decodeURIComponent(m[1])); } catch { reading = null; }
  }
  return { reading, at: reading ? at : null, profile, version };
}

/** A path segment, escaped as little as a browser needs (apostrophes and `~` stay readable). */
const seg = (s: string) => encodeURIComponent(s).replace(/%27/g, "'");

/** The canonical address of a route (pathname + search). */
export function routeUrl(r: Pick<Route, 'reading' | 'at' | 'profile'>): string {
  if (!r.reading) return READ_HOME;
  const params = [...(r.profile ? [encodeProfile(r.profile)] : []), ...(r.at ? [`at=${r.at}`] : [])];
  return `${READ_PREFIX}${seg(encodeReadingId(r.reading))}${params.length ? `?${params.join('&')}` : ''}`;
}

/** The address that identifies a shared profile on a reading (no tab): the recent-shared list dedupes by it. */
export const profileKey = (reading: ReadingRef, profile: LinkProfile): string => routeUrl({ reading, at: null, profile });
