// The mobile UI's saved settings (localStorage). Pure apart from the Storage handed in.
// - tt.m.defaults: the reader's own profile ("My defaults"): a style slug per tropedef TYPE, and every other setting of a
//   profile but the tabs (profile.ts Settings: speed, colours, size; slice 3 the voice, accompaniment, colour scheme, theme).
// - tt.m.recentShared: the last RECENT_MAX shared profiles opened, newest first, one per profile key (profile.ts).
// A shared link never writes tt.m.defaults: only "Make this my default" and changes made while on "mine" do.
import { DEFAULT_PROFILE, SETTING_KEYS, canonicalProfile, type LinkProfile, type PickerView, type Settings } from './profile';
import { clampSpeed } from '../core/speak/speed';
import { READ_PREFIX, oldMobileTarget, pathOf } from './base';
import { canonicalAddress } from './niceUrl';

export const DEFAULTS_KEY = 'tt.m.defaults';
export const RECENT_KEY = 'tt.m.recentShared';
export const RECENT_MAX = 10;

export type Defaults = { styles: Record<string, string> } & Settings & { /** absent: By calendar */ view?: PickerView };
const settingsOf = (p: LinkProfile): Settings => Object.fromEntries(SETTING_KEYS.map((k) => [k, p[k]])) as Settings;
export const DEFAULT_DEFAULTS: Defaults = { styles: {}, ...settingsOf(DEFAULT_PROFILE) };

/** One shared profile opened: its key (the address without the tab), what the list shows, and when (ms epoch). */
export type RecentShared = { url: string; label: string; opened: number };

type Get = Pick<Storage, 'getItem'> | null;
type Set = Pick<Storage, 'setItem'> | null;
const store = (): (Storage | null) => { try { return globalThis.localStorage ?? null; } catch { return null; } };

function read(storage: Get, key: string): unknown {
  try { return JSON.parse(storage?.getItem(key) ?? 'null'); } catch { return null; }
}
function write(storage: Set, key: string, v: unknown): boolean {
  try { storage?.setItem(key, JSON.stringify(v)); return !!storage; } catch { return false; }
}

/** The stored defaults over DEFAULT_DEFAULTS; every field checked on its own. */
export function cleanDefaults(raw: unknown): Defaults {
  const o = (raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}) as Record<string, unknown>;
  const styles: Record<string, string> = {};
  if (o.styles && typeof o.styles === 'object' && !Array.isArray(o.styles)) {
    for (const [k, v] of Object.entries(o.styles)) if (typeof v === 'string' && /^[a-z0-9-]{1,80}$/.test(v) && k.length <= 40) styles[k] = v;
  }
  // each setting of the right type, then checked as a link's param is (canonicalProfile: out of range → its default)
  const typed = Object.fromEntries(SETTING_KEYS.filter((k) => typeof o[k] === typeof DEFAULT_PROFILE[k]).map((k) => [k, o[k]]));
  if (typeof typed.speed === 'number') typed.speed = clampSpeed(typed.speed);
  // Both became the default layout (owner request): defaults saved before then (no `lv`) carry slice 4's old default,
  // 'text', as a value, so it is dropped and they get Both; defaults saved since carry lv 2 and keep their choice.
  if (o.lv !== LAYOUT_V) delete typed.layout;
  // The English settings (`enStaff` default on, `enText` default off) came after lv 2: defaults saved before them carry
  // no such keys, so they take DEFAULT_PROFILE's; no version bump (an old save never held them as values, unlike slice 4's 'text').
  return { styles, ...settingsOf(canonicalProfile({ ...DEFAULT_PROFILE, ...typed })), ...(o.view === 'book' && { view: 'book' as const }) };
}
export const loadDefaults = (storage: Get = store()): Defaults => cleanDefaults(read(storage, DEFAULTS_KEY));
const LAYOUT_V = 2;
export const saveDefaults = (d: Defaults, storage: Set = store()): boolean => write(storage, DEFAULTS_KEY, { ...d, lv: LAYOUT_V });

/** The stored recent list: well-formed entries only, newest first, deduped, at most RECENT_MAX. */
export function cleanRecent(raw: unknown): RecentShared[] {
  if (!Array.isArray(raw)) return [];
  const out: RecentShared[] = [];
  for (const e of raw) {
    if (!e || typeof e !== 'object') continue;
    const { url: raw, label, opened } = e as Record<string, unknown>;
    // slice 1 saved `/m/read/...`: the same profile now lives under READ_PREFIX
    const moved = typeof raw === 'string' ? (oldMobileTarget(raw.split('?')[0], raw.slice(raw.split('?')[0].length)) ?? raw) : raw;
    if (typeof moved !== 'string' || !moved.startsWith(READ_PREFIX) || moved.length > 2000) continue;
    // an old address (`/read/Noach?v=1&speed=3`) is kept as its nice one (`/read/noach?speed=3`, niceUrl.ts); one whose
    // settings are all default is no longer a shared profile (its nice address is bare): dropped
    const url = (canonicalAddress(pathOf(moved), moved.slice(pathOf(moved).length)) ?? moved).replace(/#.*$/, '');
    if (!url.startsWith(READ_PREFIX) || (url !== moved && !url.includes('?'))) continue;
    if (typeof label !== 'string' || typeof opened !== 'number' || !Number.isFinite(opened)) continue;
    if (out.some((x) => x.url === url)) continue;
    out.push({ url, label: label.slice(0, 200), opened });
  }
  return out.sort((a, b) => b.opened - a.opened).slice(0, RECENT_MAX);
}
export const loadRecent = (storage: Get = store()): RecentShared[] => cleanRecent(read(storage, RECENT_KEY));
export const saveRecent = (l: readonly RecentShared[], storage: Set = store()): boolean => write(storage, RECENT_KEY, l);

/** The list with `e` at the top (an entry of the same url is replaced: opened again, it moves up). */
export function addRecent(list: readonly RecentShared[], e: RecentShared): RecentShared[] {
  return [e, ...list.filter((x) => x.url !== e.url)].slice(0, RECENT_MAX);
}

/** The reader's own profile for a reading whose style TYPE is `type`: their saved style for it, all tabs. */
export function profileFromDefaults(d: Defaults, type: string | null): LinkProfile {
  return canonicalProfile({ ...DEFAULT_PROFILE, ...settingsOf({ ...DEFAULT_PROFILE, ...d }), style: (type && d.styles[type]) || null, tabs: null,
    ...(d.view === 'book' && { view: 'book' as const }) });
}

/** "Make this my default": the defaults with `p`'s settings (its style for `type`; the tabs are the reading's own and
 *  are not kept). */
export function defaultsWith(d: Defaults, type: string | null, p: LinkProfile): Defaults {
  const styles = { ...d.styles };
  if (type) { if (p.style) styles[type] = p.style; else delete styles[type]; }
  return { styles, ...settingsOf(canonicalProfile({ ...p, speed: clampSpeed(p.speed) })), ...(p.view === 'book' && { view: 'book' as const }) };
}
