// MOCK engine: lets the playground run before the emulator engine exists.
//  - Inputs that match a pre-rendered golden WAV (original dtUS.dll output via the Python+Unicorn
//    spike, served read-only by the dev server from local/out/) replay that WAV.
//  - Anything else becomes a sine-tone sequence built from its `<dur,pitch>` tokens.
// Every log line it writes starts with "MOCK".
import type { CancelToken, DectalkEngine, EngineEnv, SpeakSink } from './engine-api';
import { CHUNK_SAMPLES, SAMPLE_RATE } from './protocol';
import { normalizeText } from './presets';
import { decodeWav } from './wav';

// ---------- `<dur,pitch>` parser ----------

export interface PhonSegment { phoneme: string; durMs: number; pitchHz: number | null; silent: boolean }
export type PhonEvent = { kind: 'seg'; seg: PhonSegment } | { kind: 'mark'; mark: number };
export interface ParsedPhon { events: PhonEvent[]; segments: number; totalMs: number }

const TOKEN = /([^\s<>[\]]*)\s*<\s*(\d+)\s*(?:,\s*(\d*)\s*)?>/g;

/**
 * Pulls the timing skeleton out of a raw DECtalk string: `[...]` phoneme groups contribute
 * `phoneme<dur[,pitch]>` tokens (an empty pitch inherits the previous one; `_` is silence);
 * `[:index mark N]` contributes a mark at the current time. Other commands, plain text and
 * phonemes without `<…>` are ignored.
 */
export function parsePhonemes(text: string): ParsedPhon {
  const events: PhonEvent[] = [];
  let lastPitch: number | null = null;
  let totalMs = 0;
  let segments = 0;
  const group = /\[([^\]]*)\]/g;
  for (let g; (g = group.exec(text)); ) {
    const body = g[1];
    if (body.trimStart().startsWith(':')) {
      const m = /^\s*:index\s+mark\s+(\d+)/i.exec(body);
      if (m) events.push({ kind: 'mark', mark: Number(m[1]) });
      continue;
    }
    TOKEN.lastIndex = 0;
    for (let t; (t = TOKEN.exec(body)); ) {
      const phoneme = t[1];
      const durMs = Number(t[2]);
      const pitchHz: number | null = t[3] ? Number(t[3]) : lastPitch;
      if (t[3]) lastPitch = pitchHz;
      const silent = /^_+$/.test(phoneme);
      events.push({ kind: 'seg', seg: { phoneme, durMs, pitchHz, silent } });
      totalMs += durMs;
      segments++;
    }
  }
  return { events, segments, totalMs };
}

// ---------- synthetic tones ----------

export interface Rendered { pcm: Int16Array; marks: { mark: number; sample: number }[] }

const msToSamples = (ms: number) => Math.round((ms * SAMPLE_RATE) / 1000);

/** Renders parsed segments as phase-continuous sines with 5 ms fades; marks land exactly. */
export function synthesize(p: ParsedPhon, defaultPitch = 120): Rendered {
  const total = p.events.reduce((n, e) => n + (e.kind === 'seg' ? msToSamples(e.seg.durMs) : 0), 0);
  const pcm = new Int16Array(total);
  const marks: Rendered['marks'] = [];
  const fade = msToSamples(5);
  let pos = 0;
  let phase = 0;
  for (const e of p.events) {
    if (e.kind === 'mark') { marks.push({ mark: e.mark, sample: pos }); continue; }
    const n = msToSamples(e.seg.durMs);
    const f = e.seg.pitchHz ?? defaultPitch;
    if (!e.seg.silent) {
      const step = (2 * Math.PI * f) / SAMPLE_RATE;
      for (let i = 0; i < n; i++) {
        const env = Math.min(1, i / fade, (n - 1 - i) / fade);
        pcm[pos + i] = Math.round(6000 * env * (Math.sin(phase) + 0.3 * Math.sin(2 * phase)));
        phase += step;
      }
    }
    pos += n;
  }
  return { pcm, marks };
}

/** Mark estimates for a pre-rendered WAV: each mark's share of the text's parsed duration, scaled
 *  to the WAV's length (evenly spread if the text has no durations). */
export function approximateMarks(text: string, totalSamples: number): { mark: number; sample: number }[] {
  const p = parsePhonemes(text);
  const ids = p.events.filter((e) => e.kind === 'mark').map((e) => (e as { mark: number }).mark);
  if (!p.totalMs) return ids.map((mark, i) => ({ mark, sample: Math.round(((i + 0.5) / ids.length) * totalSamples) }));
  const out: { mark: number; sample: number }[] = [];
  let ms = 0;
  for (const e of p.events) {
    if (e.kind === 'seg') ms += e.seg.durMs;
    else out.push({ mark: e.mark, sample: Math.min(totalSamples, Math.round((ms / p.totalMs) * totalSamples)) });
  }
  return out;
}

// ---------- the engine ----------

export interface MockManifestEntry {
  name: string;
  text: string;
  wav: string;
  /** Exact marks from a marks JSON next to the WAV, if one exists. */
  marks?: { mark: number; sample: number }[];
}
export const MOCK_MANIFEST_URL = '/__dectalk-mock/manifest.json';

export interface MockOptions {
  /** How much faster than realtime chunks are emitted (default 8×). Infinity = no pacing. */
  speedup?: number;
  manifest?: MockManifestEntry[];
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function createMockEngine(env: EngineEnv, opts: MockOptions = {}): Promise<DectalkEngine> {
  const speedup = opts.speedup ?? 8;
  let manifest = opts.manifest;
  if (!manifest) {
    try {
      manifest = JSON.parse(new TextDecoder().decode(await env.fetchBytes(MOCK_MANIFEST_URL))) as MockManifestEntry[];
    } catch (e) {
      manifest = [];
      env.log('warn', `MOCK: no pre-rendered WAV manifest (${(e as Error).message}); synthetic tones only`);
    }
  }
  env.log('info', `MOCK engine — not DECtalk. Pre-rendered: ${manifest.map((m) => m.name).join(', ') || 'none'}; other input → sine tones`);
  const wavCache = new Map<string, Int16Array>();

  async function render(text: string, sink: SpeakSink): Promise<{ pcm: Int16Array; marks: Rendered['marks']; approx: boolean }> {
    const hit = manifest!.find((m) => normalizeText(m.text) === normalizeText(text));
    if (hit) {
      let pcm = wavCache.get(hit.name);
      if (!pcm) {
        const w = decodeWav(await env.fetchBytes(hit.wav));
        if (w.sampleRate !== SAMPLE_RATE || w.channels !== 1) throw new Error(`${hit.name}: expected 11025 Hz mono, got ${w.sampleRate} Hz × ${w.channels}`);
        wavCache.set(hit.name, (pcm = w.pcm));
      }
      sink.log('info', `MOCK: replaying ${hit.name}.wav (original engine output, pre-rendered by the Python emulator)`);
      if (hit.marks) return { pcm, marks: hit.marks, approx: false };
      const marks = approximateMarks(text, pcm.length);
      if (marks.length) sink.log('warn', `MOCK: no marks JSON for ${hit.name}; ${marks.length} mark positions are APPROXIMATE (scaled from <dur> tokens)`);
      return { pcm, marks, approx: true };
    }
    const parsed = parsePhonemes(text);
    if (!parsed.segments) {
      sink.log('warn', 'MOCK: no <dur,pitch> tokens found; emitting a 0.3 s 440 Hz beep');
      return { ...synthesize({ events: [{ kind: 'seg', seg: { phoneme: 'beep', durMs: 300, pitchHz: 440, silent: false } }], segments: 1, totalMs: 300 }), approx: false };
    }
    sink.log('info', `MOCK: synthetic sine tones from ${parsed.segments} <dur,pitch> tokens (${(parsed.totalMs / 1000).toFixed(2)} s)`);
    return { ...synthesize(parsed), approx: false };
  }

  return {
    kind: 'mock',
    async speak(text: string, sink: SpeakSink, cancel: CancelToken) {
      const { pcm, marks, approx } = await render(text, sink);
      const sorted = [...marks].sort((a, b) => a.sample - b.sample);
      let m = 0;
      for (let start = 0; start < pcm.length; start += CHUNK_SAMPLES) {
        if (cancel.cancelled) return { totalSamples: start };
        const end = Math.min(pcm.length, start + CHUNK_SAMPLES);
        while (m < sorted.length && sorted[m].sample < end) { sink.mark(sorted[m].mark, sorted[m].sample, approx || undefined); m++; }
        sink.chunk(pcm.slice(start, end), start);
        if (Number.isFinite(speedup)) await sleep(((end - start) / SAMPLE_RATE) * 1000 / speedup);
      }
      for (; m < sorted.length; m++) sink.mark(sorted[m].mark, sorted[m].sample, approx || undefined);
      return { totalSamples: pcm.length };
    },
  };
}
