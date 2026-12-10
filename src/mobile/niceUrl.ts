// Nice reader addresses (docs/NICE-URLS.md; owner request, approved 2026-12-08 with its four defaults). Pure: no DOM, no
// catalogue. Every slug comes from the generated table (generated/nice-slugs.json, made by scripts/lib/nice-urls-codec.ts
// and proven by scripts/nice-urls-proof.ts), so the edge worker (deploy/edge.ts) maps old addresses exactly as the app.
//
//   /read                                        this week's reading
//   /read/<reading>[/<option>][/maftir-<m>|/annual-maftir]      /read/mikeitz, /read/mikeitz/haftarah
//   /read/<book>/<range>                         /read/genesis/1, /read/1-kings/7:40-50
//     ?<settings>                                only those not at their default; none: the reader's own settings
//     #<tab>                                     the tab shown, when it is not the first: #shishi, #ch-3, #section-2
//
// The old addresses (profile.ts: `/read/B'reisheet~2?v=1&style=…&at=LEVI`, `/read/GEN.1.1-2.3`) are still read, and
// canonicalAddress maps them (and any non-canonical nice spelling) to the nice form. A nice-looking path that names
// nothing (another spelling, an ambiguous short form) goes to the Readings search.
import { VOICE_NAMES } from '../core/speak/hearOpts';
import { SPEED_POSITIONS } from '../core/speak/speed';
import { ACCENTS, GM_PROGRAMS } from '../ui/hear';
import { VOL_STEPS } from '../ui/volume';
import { READ_HOME, READ_PREFIX, readingsUrl } from './base';
import {
  DEFAULT_PROFILE, LAYOUTS, PALETTE_IDS, SIZES, THEMES, canonicalProfile, decodeProfile, decodeReadingId, routeUrl as legacyRouteUrl, slugify,
  type CatalogRef, type LinkProfile, type RangeRef, type ReadingRef, type Route,
} from './profile';
import generated from './generated/nice-slugs.json';

// ------------------------------------------------------------------------------------------------- the table

/** A non-Maftir option: its index, slug, melody TYPE, first tab key, and (chapter-tab types) each section's tab key
 *  with its first and last chapter. */
export type NiceOption = { i: number; s: string; t: string; f: string; c?: [string, number, number][] };
/** A reading: its catalogue name and slug, its options, its date-specific Maftir options [index, slug], and its
 *  legacy-only ids (a Maftir option alone) [maftir option index, the Torah option, its maftirIdx]. */
export type NiceReading = { n: string; s: string; o: NiceOption[]; m: [number, string][]; l?: [number, number, number?][] };
export type NiceTable = {
  v: number;
  readings: NiceReading[];
  /** book code -> its slug, its melody TYPE (null: its ranges cannot be opened), and per chapter its last verse in the
   *  text, or [first, last] when the text starts later than verse 1 */
  books: Record<string, { s: string; t: string | null; v: Record<string, number | [number, number]> }>;
  /** melody TYPE -> its default style's slug and every style as [short slug, full slug] */
  melodies: Record<string, { d: string; s: [string, string][] }>;
};

/** Book slugs (custom ranges): the English name, as the By book list names it, without its Hebrew gloss. */
export const BOOK_SLUG: Readonly<Record<string, string>> = {
  GEN: 'genesis', EXO: 'exodus', LEV: 'leviticus', NUM: 'numbers', DEU: 'deuteronomy', JOS: 'joshua', JUD: 'judges',
  '1SA': '1-samuel', '2SA': '2-samuel', '1KI': '1-kings', '2KI': '2-kings', ISA: 'isaiah', JER: 'jeremiah', EZE: 'ezekiel',
  HOS: 'hosea', JOE: 'joel', AMO: 'amos', OBA: 'obadiah', JON: 'jonah', MIC: 'micah', HAB: 'habakkuk', ZEC: 'zechariah',
  MAL: 'malachi', PSA: 'psalms', RUT: 'ruth', SOS: 'song-of-songs', QOH: 'ecclesiastes', LAM: 'lamentations',
  EST: 'esther', NEH: 'nehemiah',
};

/** A name as a slug: lower case ASCII, accents and apostrophes dropped (B'reisheet -> breisheet), runs of anything
 *  else one '-'. */
export const niceSlug = (s: string): string => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/['’‘`ʼ]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

/** Named tab keys and their slugs (the label slugged); the tab keys of sections (R<n>) and chapters are by rule. */
const NAMED_TABS: Readonly<Record<string, string>> = {
  KOHEN: 'rishon', LEVI: 'sheini', SHLISHI: 'shlishi', REVII: 'rvii', CHAMISHI: 'chamishi', SHISHI: 'shishi', SHVII: 'shvii',
  MAFTIR: 'maftir', CHATANHATORAH: 'chatan-hatorah', CHATANBEREISHEETBARA: 'chatan-bereisheet-bara',
};
/** Other spellings accepted in a hash or `play=` (then rewritten): the old keys, and common spellings. */
const TAB_ALIAS: Readonly<Record<string, string>> = { kohen: 'rishon', levi: 'sheini', sheni: 'sheini', revii: 'rvii', reviei: 'rvii', shevii: 'shvii', shvi: 'shvii' };
const NAMED_BY_SLUG = new Map(Object.entries(NAMED_TABS).map(([k, s]) => [s, k]));
const CHAPTER_TYPES = new Set(['Esther', 'Eichah', 'Ruth-Koheles-ShirHashirim', 'Tehillim']);
const RESERVED = /^(annual-maftir|maftir-.*)$/;
const RANGE_SEG = /^(\d{1,3})(?::(\d{1,3}))?(?:-(\d{1,3})(?::(\d{1,3}))?)?$/;

/** What a reading's tabs are, for its tab slugs: the first key; chapters (chapter-tab types); sections (Haftarah). */
type TabInfo = {
  first: string; chapters?: [string, number, number][]; sections: boolean;
  /** the named keys it may have (KOHEN …): any (a catalogue option), only these (a Torah range: KOHEN), or none */ named: boolean | readonly string[];
};
const namedOk = (key: string, info: TabInfo) => info.named === true || (Array.isArray(info.named) && info.named.includes(key));

export type NiceCodec = ReturnType<typeof makeCodec>;

export function makeCodec(table: NiceTable) {
  const byName = new Map(table.readings.map((r) => [r.n, r]));
  const bySlug = new Map(table.readings.map((r) => [r.s, r]));
  const bookBySlug = new Map(Object.entries(table.books).map(([c, b]) => [b.s, c]));

  // ---- ranges
  const verses = (code: string, ch: number): [number, number] | undefined => {
    const v = table.books[code]?.v[ch];
    return v === undefined ? undefined : typeof v === 'number' ? [1, v] : v;
  };
  /** A range's segment, as short as it reads: whole chapter `7`, whole chapters `1-3`, verses `7:40-50`, one verse
   *  `7:40`, across chapters `1:1-2:3`. A chapter is whole from its first to its last verse in the text. */
  function rangeSeg(r: RangeRef): string {
    const { from: f, to: t } = r;
    const whole = f.v === verses(r.code, f.ch)?.[0] && t.v === verses(r.code, t.ch)?.[1];
    if (whole) return f.ch === t.ch ? `${f.ch}` : `${f.ch}-${t.ch}`;
    if (f.ch === t.ch) return f.v === t.v ? `${f.ch}:${f.v}` : `${f.ch}:${f.v}-${t.v}`;
    return `${f.ch}:${f.v}-${t.ch}:${t.v}`;
  }
  function parseRangeSeg(code: string, s: string): RangeRef | null {
    const m = RANGE_SEG.exec(s);
    if (!m) return null;
    const [c1, v1, x, v2] = [m[1], m[2], m[3], m[4]].map((n) => (n === undefined ? undefined : Number(n)));
    let from: { ch: number; v: number }, to: { ch: number; v: number };
    if (v1 === undefined) { // chapters: `7`, `1-3`
      if (v2 !== undefined) return null;
      const a = verses(code, c1!)?.[0], z = verses(code, x ?? c1!)?.[1];
      if (a === undefined || z === undefined) return null;
      from = { ch: c1!, v: a }; to = { ch: x ?? c1!, v: z };
    } else if (x === undefined) { from = { ch: c1!, v: v1 }; to = { ch: c1!, v: v1 }; } // `7:40`
    else if (v2 === undefined) { from = { ch: c1!, v: v1 }; to = { ch: c1!, v: x }; } // `7:40-50`
    else { from = { ch: c1!, v: v1 }; to = { ch: x, v: v2 }; } // `1:1-2:3`
    if (!from.ch || !from.v || !to.ch || !to.v || to.ch < from.ch || (to.ch === from.ch && to.v < from.v)) return null;
    return { kind: 'range', code, from, to };
  }

  // ---- the path
  const option = (r: NiceReading, i: number) => r.o.find((o) => o.i === i);

  /** The nice path of a reading id (no query, no hash); null when it has none (an unknown name or option). */
  function nicePath(ref: ReadingRef): string | null {
    if (ref.kind === 'range') {
      const b = table.books[ref.code];
      return b ? `${READ_PREFIX}${b.s}/${rangeSeg(ref)}` : null;
    }
    const r = byName.get(ref.reading);
    const o = r && option(r, ref.optionIdx);
    if (!r || !o) return null;
    const segs = [r.s];
    if (ref.optionIdx !== r.o[0].i) segs.push(o.s);
    if (ref.maftirIdx !== undefined) {
      const m = r.m.find(([i]) => i === ref.maftirIdx);
      if (!m) return null;
      segs.push(`maftir-${m[1]}`);
    } else if (ref.annualMaftir) segs.push('annual-maftir');
    return `${READ_PREFIX}${segs.join('/')}`;
  }

  /** The reading id a nice path names; `alias` when it was an accepted other spelling (then rewritten). */
  function parseNicePath(path: string): { ref: ReadingRef; alias: boolean } | null {
    if (!path.startsWith(READ_PREFIX)) return null;
    const raw = path.slice(READ_PREFIX.length).replace(/\/$/, '').split('/');
    let alias = false;
    const segs = raw.map((s) => {
      let d = s;
      try { d = decodeURIComponent(s); } catch { /* as is */ }
      const low = d.toLowerCase();
      if (low !== s) alias = true;
      return low;
    });
    if (!segs[0]) return null;
    // /read/haftarah/<reading>: the reading's haftarah
    if (segs[0] === 'haftarah' && segs.length === 2 && bySlug.has(segs[1])) { segs.splice(0, 2, segs[1], 'haftarah'); alias = true; }
    // /read/<book>/<range>
    const book = bookBySlug.get(segs[0]);
    if (book && segs.length === 2 && RANGE_SEG.test(segs[1])) {
      const ref = parseRangeSeg(book, segs[1]);
      return ref ? { ref, alias: alias || nicePath(ref) !== `${READ_PREFIX}${segs.join('/')}` } : null;
    }
    const r = bySlug.get(segs[0]);
    if (!r || segs.length > 3) return null;
    let optionIdx = r.o[0]?.i ?? 0, i = 1;
    if (segs[i] !== undefined && !RESERVED.test(segs[i])) {
      const hit = r.o.find((o) => o.s === segs[i]);
      if (!hit) return null;
      if (hit.i === optionIdx) alias = true; // /read/mikeitz/shabbat: the first option has the bare path
      optionIdx = hit.i;
      i++;
    }
    const ref: CatalogRef = { kind: 'catalog', reading: r.n, optionIdx };
    const last = segs[i];
    if (last !== undefined) {
      if (i !== segs.length - 1) return null;
      if (last === 'annual-maftir') ref.annualMaftir = true;
      else if (last.startsWith('maftir-')) {
        const hit = r.m.find(([, s]) => s === last.slice(7));
        if (!hit) return null;
        ref.maftirIdx = hit[0];
      } else return null;
    }
    return { ref, alias };
  }

  // ---- what a reading's tabs and melodies are
  function tabInfo(ref: ReadingRef): TabInfo | null {
    if (ref.kind === 'range') {
      const t = table.books[ref.code]?.t;
      if (!t) return null;
      if (CHAPTER_TYPES.has(t)) return { first: 'R1', chapters: [['R1', ref.from.ch, ref.to.ch]], sections: false, named: false };
      return t === 'Haftarah' ? { first: 'R1', sections: true, named: false } : { first: 'KOHEN', sections: false, named: ['KOHEN'] };
    }
    const r = byName.get(ref.reading);
    const o = r && option(r, ref.optionIdx);
    if (!o) return null;
    return { first: o.f, ...(o.c && { chapters: o.c }), sections: o.t === 'Haftarah', named: true };
  }
  /** The melody TYPE of a reading (its styles), null when unknown. */
  function melodyType(ref: ReadingRef): string | null {
    if (ref.kind === 'range') return table.books[ref.code]?.t ?? null;
    const r = byName.get(ref.reading);
    return (r && option(r, ref.optionIdx)?.t) ?? null;
  }

  /** A tab key's slug in a reading (null: no such tab shape). */
  function tabSlug(key: string, info: TabInfo): string | null {
    if (NAMED_TABS[key]) return namedOk(key, info) ? NAMED_TABS[key] : null;
    const m = /^R(\d{1,2})(?:\.(\d{1,3}))?$/.exec(key);
    if (!m) return null;
    if (info.chapters) {
      if (m[2]) return `ch-${Number(m[2])}`;
      const c = info.chapters.find(([k]) => k === key);
      return c ? `ch-${c[1]}` : null;
    }
    return info.sections && !m[2] ? `section-${Number(m[1])}` : null;
  }
  /** A tab slug's key in a reading (also an old key, any case, or another spelling); null: none. */
  function tabKey(s: string, info: TabInfo): string | null {
    const low = s.toLowerCase();
    const named = NAMED_BY_SLUG.get(TAB_ALIAS[low] ?? low);
    if (named) return namedOk(named, info) ? named : null;
    const ch = /^ch-(\d{1,3})$/.exec(low);
    if (ch && info.chapters) {
      const n = Number(ch[1]);
      const c = info.chapters.find(([, a, z]) => n >= a && n <= z);
      return c ? (n === c[1] ? c[0] : `${c[0]}.${n}`) : null;
    }
    const sec = /^section-(\d{1,2})$/.exec(low);
    if (sec && info.sections) return `R${Number(sec[1])}`;
    const old = /^r(\d{1,2})(?:\.(\d{1,3}))?$/.exec(low);
    if (old) { const k = low.toUpperCase(); return tabSlug(k, info) ? k : null; }
    return null;
  }

  // ---- the settings
  const melodyShort = (type: string | null, full: string) => (type ? table.melodies[type]?.s.find(([, f]) => f === full)?.[0] : undefined);
  const onOff = (b: boolean) => (b ? 'on' : 'off');
  const bool = (v: string | null): boolean | null =>
    (v === null ? null : ['on', '1', 'true', ''].includes(v) ? true : ['off', '0', 'false'].includes(v) ? false : null);
  const int = (v: string | null, lo: number, hi: number) => (v !== null && /^-?\d{1,3}$/.test(v) && +v >= lo && +v <= hi ? +v : null);
  const D = DEFAULT_PROFILE;

  /** The query of a profile on a reading: only what differs from the defaults, in a fixed order ('' when nothing does). */
  function niceQuery(p0: LinkProfile, ref: ReadingRef): string {
    const p = canonicalProfile(p0);
    const type = melodyType(ref);
    const info = tabInfo(ref);
    const q: string[] = [];
    if (p.style && type && p.style !== table.melodies[type]?.d) { const s = melodyShort(type, p.style); if (s) q.push(`melody=${s}`); }
    if (p.speed !== D.speed) q.push(`speed=${p.speed}`);
    if (p.tabs && info) { const s = p.tabs.map((k) => tabSlug(k, info)).filter((x): x is string => !!x); if (s.length) q.push(`play=${s.join(',')}`); }
    if (!p.colors) q.push('colors=off');
    if (p.size !== D.size) q.push(`size=${p.size}`);
    if (p.voice) q.push(`voice=${slugify(p.voice)}`);
    if (p.accent) q.push(`accent=${slugify(p.accent)}`);
    if (p.pitch !== D.pitch) q.push(`pitch=${p.pitch}`);
    if (p.sing !== D.sing) q.push(`sing=${onOff(p.sing)}`);
    if (p.shorten !== D.shorten) q.push(`shorten=${onOff(p.shorten)}`);
    if (p.vol !== D.vol) q.push(`vol=${p.vol}`);
    if (p.instr !== D.instr) q.push(`instr=${onOff(p.instr)}`);
    if (p.midi !== D.midi) q.push(`instrument=${niceSlug(GM_PROGRAMS[p.midi])}`);
    if (p.ivol !== D.ivol) q.push(`ivol=${p.ivol}`);
    if (p.palette !== D.palette) q.push(`palette=${p.palette}`);
    if (p.pausal !== D.pausal) q.push(`pausal=${onOff(p.pausal)}`);
    if (p.theme !== D.theme) q.push(`theme=${p.theme}`);
    if (p.layout !== D.layout) q.push(`layout=${p.layout}`);
    if (p.enStaff !== D.enStaff) q.push(`english-staff=${onOff(p.enStaff)}`);
    if (p.enText !== D.enText) q.push(`english-text=${onOff(p.enText)}`);
    return q.join('&');
  }
  const NICE_KEYS = ['melody', 'speed', 'play', 'colors', 'size', 'voice', 'accent', 'pitch', 'sing', 'shorten', 'vol', 'instr', 'instrument', 'ivol', 'palette', 'pausal', 'theme', 'layout', 'english-staff', 'english-text'];
  /** The profile of a nice query on a reading; null when it carries no setting (the reader's own settings apply). */
  function parseNiceQuery(q: URLSearchParams, ref: ReadingRef | null): LinkProfile | null {
    if (!NICE_KEYS.some((k) => q.has(k))) return null;
    const p: LinkProfile = { ...D };
    const type = ref && melodyType(ref);
    const m = q.get('melody');
    if (m) {
      const st = type ? table.melodies[type]?.s.find(([s, f]) => s === m || f === m)?.[1] : undefined;
      if (st) p.style = st;
      else if (!type && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(m) && m.length <= 80) p.style = m;
    }
    p.speed = int(q.get('speed'), 0, SPEED_POSITIONS - 1) ?? p.speed;
    const info = ref && tabInfo(ref);
    const play = q.get('play');
    if (play && info) { const k = [...new Set(play.split(',').map((s) => tabKey(s, info)).filter((x): x is string => !!x))]; if (k.length) p.tabs = k; }
    p.colors = bool(q.get('colors')) ?? p.colors;
    const size = q.get('size'); if ((SIZES as readonly string[]).includes(size ?? '')) p.size = size as LinkProfile['size'];
    p.voice = VOICE_NAMES.find((v) => slugify(v) === q.get('voice')) ?? p.voice;
    p.accent = ACCENTS.find((v) => slugify(v) === q.get('accent')) ?? p.accent;
    p.pitch = int(q.get('pitch'), -12, 12) ?? p.pitch;
    p.sing = bool(q.get('sing')) ?? p.sing;
    p.shorten = bool(q.get('shorten')) ?? p.shorten;
    p.vol = int(q.get('vol'), 0, VOL_STEPS) ?? p.vol;
    p.instr = bool(q.get('instr')) ?? p.instr;
    const ins = q.get('instrument'); if (ins) { const i = GM_PROGRAMS.findIndex((g) => niceSlug(g) === ins); if (i >= 0) p.midi = i; }
    p.ivol = int(q.get('ivol'), 0, VOL_STEPS) ?? p.ivol;
    const pal = q.get('palette'); if ((PALETTE_IDS as readonly string[]).includes(pal ?? '')) p.palette = pal as LinkProfile['palette'];
    p.pausal = bool(q.get('pausal')) ?? p.pausal;
    const th = q.get('theme'); if ((THEMES as readonly string[]).includes(th ?? '')) p.theme = th as LinkProfile['theme'];
    const lay = q.get('layout'); if ((LAYOUTS as readonly string[]).includes(lay ?? '')) p.layout = lay as LinkProfile['layout'];
    p.enStaff = bool(q.get('english-staff')) ?? p.enStaff;
    p.enText = bool(q.get('english-text')) ?? p.enText;
    return p;
  }

  // ---- the whole address
  /** The address of a route (path + query + hash): the nice form, or (no nice form: an unknown name or option, the
   *  one Maftir alone with none, Nitzavim~2) the old form, so nothing is ever lost. */
  function routeUrl(r: Pick<Route, 'reading' | 'at' | 'profile'>): string {
    if (!r.reading) return READ_HOME;
    const path = nicePath(r.reading);
    if (!path) return legacyRouteUrl(r);
    const query = r.profile ? niceQuery(r.profile, r.reading) : '';
    const info = tabInfo(r.reading);
    const tab = r.at && info && r.at !== info.first ? tabSlug(r.at, info) : null;
    return `${path}${query ? `?${query}` : ''}${tab ? `#${tab}` : ''}`;
  }
  /** The address that identifies a shared profile on a reading (no tab): the recent-shared list dedupes by it. */
  const profileKey = (reading: ReadingRef, profile: LinkProfile): string => routeUrl({ reading, at: null, profile });

  const OLD_TAB = /^[A-Z][A-Z0-9]{0,23}(?:\.\d{1,3})?$/;
  /** True when a query is in the old form: a `v` (the nice form has none), or a param only the old form has. */
  const oldQuery = (q: URLSearchParams) => ['v', 'at', 'style', 'tabs', 'midi'].some((k) => q.has(k));

  /** Where an address goes: its route, and the canonical address when this one is not it (old form, other spelling,
   *  order); or `search`, the Readings search for a path that names nothing. Paths outside READ_PREFIX: home. */
  function resolve(pathname: string, search: string, hash = ''): { route: Route; canonical: string | null } | { search: string } {
    const q = new URLSearchParams(search);
    const home: Route = { reading: null, at: null, profile: null, version: null };
    const rest = pathname.startsWith(READ_PREFIX) ? pathname.slice(READ_PREFIX.length).replace(/\/$/, '') : '';
    if (!rest) return { route: home, canonical: null };
    // the path: an old id (one segment naming a catalogue reading, or GEN.1.1-2.3), else a nice path
    let ref: ReadingRef | null = null;
    let old = false;
    if (!rest.includes('/')) {
      let id: string | null = null;
      try { id = decodeURIComponent(rest); } catch { id = null; }
      const d = id !== null ? decodeReadingId(id) : null;
      if (d && (d.kind === 'range' || byName.has(d.reading))) { ref = d; old = true; }
    }
    if (!ref) {
      const n = parseNicePath(pathname.replace(/\/$/, ''));
      if (n) ref = n.ref;
    }
    if (!ref) {
      // not old, not nice: another spelling or a short form that names more than one reading -> the Readings search
      let words = rest;
      try { words = decodeURIComponent(rest); } catch { /* as is */ }
      const qs = words.replace(/[-_/~.:]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 100);
      return { search: readingsUrl({ q: qs }) };
    }
    // a Maftir option alone (Mikeitz~1): the Torah option with that Maftir, on its Maftir tab
    let at: string | null = null;
    if (old && ref.kind === 'catalog' && ref.maftirIdx === undefined && !ref.annualMaftir) {
      const l = byName.get(ref.reading)?.l?.find(([i]) => i === (ref as CatalogRef).optionIdx);
      if (l) { ref = { kind: 'catalog', reading: ref.reading, optionIdx: l[1], ...(l[2] !== undefined && { maftirIdx: l[2] }) }; at = 'MAFTIR'; }
    }
    // the query: the old form (v=1 …, at=) or the nice one
    let profile: LinkProfile | null;
    let version: number | null = null;
    if (oldQuery(q)) {
      const v = q.get('v');
      version = v !== null && /^\d{1,3}$/.test(v) && Number(v) >= 1 ? Number(v) : null;
      profile = version !== null ? decodeProfile(q) : null;
      const a = q.get('at');
      if (a && OLD_TAB.test(a)) at = a;
    } else {
      profile = parseNiceQuery(q, ref);
      if (profile) version = 1;
    }
    // the hash: the tab
    const info = tabInfo(ref);
    const h = hash.replace(/^#/, '');
    if (h && info) {
      let s = h;
      try { s = decodeURIComponent(h); } catch { /* as is */ }
      const k = tabKey(s, info);
      if (k) at = k;
    }
    if (at && info && at === info.first) at = null;
    const route: Route = { reading: ref, at, profile, version };
    if (!nicePath(ref)) return { route, canonical: null }; // no nice form: the address stays as it is
    // the canonical address; a shared profile that is all defaults is written bare (it then opens as the reader's own)
    const canonical = routeUrl(route);
    if (route.profile && !canonical.split('#')[0].includes('?')) { route.profile = null; route.version = null; }
    // the same address, also when a client escaped what needs no escaping (%3A for ':', %2C for ','): never a redirect
    // to the same address, which such a client would follow round and round
    const here = pathname + search + (hash === '#' ? '' : hash);
    let plain = here;
    try { plain = decodeURIComponent(here); } catch { /* as is */ }
    const same = canonical === here || canonical === plain;
    return { route, canonical: same ? null : canonical };
  }

  return { table, nicePath, parseNicePath, rangeSeg, parseRangeSeg, tabInfo, tabSlug, tabKey, melodyType, niceQuery, parseNiceQuery, routeUrl, profileKey, resolve };
}

export const niceCodec = makeCodec(generated as unknown as NiceTable);
export const { nicePath, parseNicePath, niceQuery, routeUrl, profileKey } = niceCodec;

/** The route of an address (pathname, search, hash), in either form. */
export function parseRoute(pathname: string, search: string, hash = ''): Route {
  const r = niceCodec.resolve(pathname, search, hash);
  return 'route' in r ? r.route : { reading: null, at: null, profile: null, version: null };
}

/** The address an address should be (null: it already is): the canonical nice form, or the Readings search. */
export function canonicalAddress(pathname: string, search: string, hash = ''): string | null {
  const r = niceCodec.resolve(pathname, search, hash);
  return 'search' in r ? r.search : r.canonical;
}


/** A reader address's redirect (deploy/edge.ts, the dev server), when it is not its own nice address: the nice one (301;
 *  an old `at=` becomes the Location's #fragment), or the Readings search (302: a later alias may claim the words). */
export function readRedirect(path: string, search: string): { to: string; status: 301 | 302 } | null {
  if (!path.startsWith(READ_PREFIX) || path.length === READ_PREFIX.length) return null;
  const r = niceCodec.resolve(path, search);
  if ('search' in r) return { to: r.search, status: 302 };
  return r.canonical ? { to: r.canonical, status: 301 } : null;
}
