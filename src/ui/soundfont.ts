// tt-39d: the General MIDI sound set for the Instr. track (TimGM6mb, GPL-2: docs/THIRD-PARTY.md), fetched LAZILY.
// Nothing is fetched at page load: the first request() is made when "Play instrument accompaniment" is ticked (or at a
// Play with it ticked). Until the set is ready, or if it fails, the Instr. track plays the additive timbres
// (instrument.ts); the player switches per note (sfInstrument.ts InstrRouter).
//
// States: idle (never requested) → loading (the fetch) → loaded (bytes here, waiting for the player's AudioContext,
// made at the first Play) → starting (the player took the bytes and builds the synth: sfSynth.ts) → ready; any of them
// → failed (the fetch or the synth). A failure stays for the page's life (no retry storm on every tick or Play); a
// reload tries again. The bytes are dropped here once taken: the synth holds its own decoded copy.
//
// Caching: the browser's HTTP cache, plus Cache Storage (CACHE_NAME) where the page may use it, so a second visit reads
// the set from disk even if the server sends no-cache.

export type SoundFontState = 'idle' | 'loading' | 'loaded' | 'starting' | 'ready' | 'failed';
/** What the indicator shows: busy while fetching or starting the synth. */
export const sfBusy = (s: SoundFontState): boolean => s === 'loading' || s === 'starting';

export const SOUNDFONT_FILE = 'soundfont/TimGM6mb.sf2';
export const SOUNDFONT_BYTES = 5_969_788;
/** Bump with a new set (a new file name does as well). */
export const CACHE_NAME = 'tt-soundfont-v1';

export type Fetcher = (url: string) => Promise<ArrayBuffer>;

/** fetch() through Cache Storage when available (a secure context), else plain fetch (the HTTP cache). */
export const cachedFetch: Fetcher = async (url) => {
  const cs = typeof caches !== 'undefined' ? caches : null;
  let cache: Cache | null = null;
  try { cache = cs ? await cs.open(CACHE_NAME) : null; } catch { cache = null; }
  const hit = cache ? await cache.match(url).catch(() => undefined) : undefined;
  if (hit) return hit.arrayBuffer();
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  if (cache) { try { await cache.put(url, res.clone()); } catch { /* quota: the HTTP cache still has it */ } }
  return res.arrayBuffer();
};

export class SoundFontLoader {
  private _state: SoundFontState = 'idle';
  private bytes: ArrayBuffer | null = null;
  private listeners = new Set<(s: SoundFontState) => void>();
  private pending: Promise<void> | null = null;
  /** why the load failed (for the indicator's title) */ error: string | null = null;
  /** the bytes fetched, 0 until loaded */ size = 0;

  constructor(private url: string, private fetcher: Fetcher = cachedFetch) {}

  get state(): SoundFontState { return this._state; }

  /** Starts the fetch if it was never requested; a no-op while loading, once ready, or after a failure. */
  request(): Promise<void> {
    if (this._state !== 'idle') return this.pending ?? Promise.resolve();
    this.set('loading');
    this.pending = this.fetcher(this.url).then(
      (b) => {
        if (b.byteLength < 12 || new TextDecoder().decode(new Uint8Array(b, 8, 4)) !== 'sfbk') throw new Error(`${this.url}: not a SoundFont 2 file`);
        this.bytes = b; this.size = b.byteLength; this.set('loaded');
      },
    ).catch((e: unknown) => this.fail(e));
    return this.pending;
  }

  /** The set's bytes, once (loaded → starting): the caller builds the synth from them and owns them from now on. */
  take(): ArrayBuffer | null {
    if (this._state !== 'loaded') return null;
    const b = this.bytes; this.bytes = null;
    this.set('starting');
    return b;
  }

  /** The synth built from the bytes is ready (starting → ready). */
  started() { if (this._state === 'starting') this.set('ready'); }

  fail(e: unknown) {
    if (this._state === 'failed') return;
    this.bytes = null;
    this.error = e instanceof Error ? e.message : String(e);
    this.set('failed');
  }

  subscribe(fn: (s: SoundFontState) => void): () => void { this.listeners.add(fn); return () => { this.listeners.delete(fn); }; }

  private set(s: SoundFontState) {
    this._state = s;
    for (const f of [...this.listeners]) f(s);
  }
}

const baseUrl = (): string => {
  try { return import.meta.env?.BASE_URL ?? '/'; } catch { return '/'; }
};
/** The page's one loader. */
export const soundFont = new SoundFontLoader(`${baseUrl()}${SOUNDFONT_FILE}`);
