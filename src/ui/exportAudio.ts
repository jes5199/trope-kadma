// Export readings (M10, tt-v0n): render the track list to downloadable WAV, offline, without playing.
//
// THE SAME PCM AS PLAYBACK: a track is Play's chant for the verse (exportTracks.ts trackChant → readerChant), spoken by
// the same DECtalk worker (src/dectalk/worker.ts, its engine and voice path) whose chunks the player schedules; the
// player's voice bus is at unity (volume.ts VOICE_BUS_LEVEL: the Voice level is in the speak string), so the samples
// it schedules are exactly the worker's chunks.
// The emulator's output depends on the utterances spoken before it in the same engine (engine.ts: its state carries
// over; GEN1:1 spoken twice differs from sample 1492 on). So each track is rendered FRESH (the engine reset first):
// a track is the PCM of that verse's Play on a newly loaded page, and does not depend on the tracks before it.
// Gated in tests/unit/export-audio.test.ts on the real engine: a verse's exported samples, rendered after another
// track, === the samples ChantPlayer schedules for the same chant on a newly started engine.
// The instrument accompaniment is NOT in the export (voice only): the player makes it live with WebAudio
// oscillators; mixing it offline is left out (docs/OBSERVED.md, M10 Export).
// Format: 16-bit PCM mono WAV at the engine's native 11,025 Hz.
import { SAMPLE_RATE, workerName, type FromWorker, type ToWorker } from '../dectalk/protocol';
import type { CancelToken, DectalkEngine } from '../dectalk/engine-api';
import { wavHeader } from '../dectalk/wav';
import { StoreZip } from './zip';

export type ExportMode = 'zip' | 'single';
export const EXPORT_MODES: readonly { mode: ExportMode; label: string }[] = [
  { mode: 'zip', label: 'One file per track (zip)' },
  { mode: 'single', label: 'One file for everything' },
];

/** Speaks one DECtalk string from the engine's state right after init (`fresh`), handing over its PCM in order.
 *  Resolves when the utterance is done (or cancelled). */
export interface PcmSource {
  speak(text: string, chunk: (pcm: Int16Array) => void, cancel: CancelToken): Promise<void>;
  dispose?(): void;
}

/** A PcmSource on an engine in this thread (Node tests; the worker runs the same engine.speak). */
export const engineSource = (eng: DectalkEngine): PcmSource => ({
  async speak(text, chunk, cancel) { await eng.speak(text, { chunk: (p) => chunk(p), mark() {}, log() {} }, cancel, { fresh: true }); },
});

/** All of an utterance's PCM, as one array. */
export async function renderPcm(src: PcmSource, text: string, cancel: CancelToken): Promise<Int16Array<ArrayBuffer>> {
  const parts: Int16Array[] = [];
  let n = 0;
  await src.speak(text, (p) => { parts.push(p); n += p.length; }, cancel);
  const out = new Int16Array(n);
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}

/** The PCM's little-endian bytes (a copy only on a big-endian machine). */
export function pcmBytes(pcm: Int16Array<ArrayBuffer>): Uint8Array<ArrayBuffer> {
  if (new Uint8Array(new Uint16Array([1]).buffer)[0] === 1) return new Uint8Array(pcm.buffer, pcm.byteOffset, pcm.byteLength);
  const b = new Uint8Array(pcm.length * 2), v = new DataView(b.buffer);
  for (let i = 0; i < pcm.length; i++) v.setInt16(i * 2, pcm[i], true);
  return b;
}

/**
 * The PCM bytes of a WAV in the export's own format (16-bit PCM mono at 11,025 Hz: Intro.mas is one), its "data"
 * chunk as is. Throws on any other format: the export does not resample.
 */
export function wavPcm(buf: ArrayBuffer): Uint8Array<ArrayBuffer> {
  const v = new DataView(buf);
  const tag = (o: number) => String.fromCharCode(v.getUint8(o), v.getUint8(o + 1), v.getUint8(o + 2), v.getUint8(o + 3));
  if (buf.byteLength < 12 || tag(0) !== 'RIFF' || tag(8) !== 'WAVE') throw new Error('not a WAV file');
  let fmtOk = false;
  for (let o = 12; o + 8 <= buf.byteLength;) {
    const id = tag(o), size = v.getUint32(o + 4, true);
    if (id === 'fmt ') {
      fmtOk = v.getUint16(o + 8, true) === 1 && v.getUint16(o + 10, true) === 1 && v.getUint32(o + 12, true) === SAMPLE_RATE && v.getUint16(o + 22, true) === 16;
      if (!fmtOk) throw new Error(`the WAV is not 16-bit PCM mono at ${SAMPLE_RATE} Hz`);
    } else if (id === 'data') {
      if (!fmtOk) throw new Error('the WAV has no format before its data');
      return new Uint8Array(buf, o + 8, Math.min(size, buf.byteLength - o - 8) & ~1);
    }
    o += 8 + size + (size & 1);
  }
  throw new Error('the WAV has no data');
}

/** The intro's file name in the zip: first, before track 01. */
export const INTRO_TRACK = '00 Intro';

export type ExportJob = {
  /** the introduction's PCM (Intro.mas, tt-4lj, UNVERIFIED): a file of its own first in the zip, or the start of the
   *  single WAV */ intro?: Uint8Array<ArrayBuffer> | null;
  tracks: readonly { name: string }[];
  mode: ExportMode;
  /** the speak string of track i, or an error */ text(i: number): string | { error: string };
  src: PcmSource;
  cancel: CancelToken;
  /** after each track: `done` of `total` */ progress?(done: number, total: number): void;
};

/** Renders every track, one at a time (each track's PCM is wrapped in a Blob as soon as it is made). Null: cancelled. */
export async function renderExport(job: ExportJob): Promise<Blob | null> {
  const { tracks, mode, src, cancel } = job;
  const zip = new StoreZip();
  const pcm: Blob[] = [];
  let bytes = 0;
  if (job.intro?.length) {
    if (mode === 'zip') zip.add(`${INTRO_TRACK}.wav`, [wavHeader(job.intro.length, SAMPLE_RATE), job.intro]);
    else { pcm.push(new Blob([job.intro])); bytes += job.intro.length; }
  }
  for (let i = 0; i < tracks.length; i++) {
    if (cancel.cancelled) return null;
    const t = job.text(i);
    if (typeof t !== 'string') throw new Error(`${tracks[i].name}: ${t.error}`);
    const p = await renderPcm(src, t, cancel);
    if (cancel.cancelled) return null;
    const b = pcmBytes(p);
    if (mode === 'zip') zip.add(`${tracks[i].name}.wav`, [wavHeader(b.length, SAMPLE_RATE), b]);
    else { pcm.push(new Blob([b])); bytes += b.length; }
    job.progress?.(i + 1, tracks.length);
  }
  if (mode === 'zip') return zip.finish();
  if (bytes + 36 > 0xffffffff) throw new Error('the export is too large for one WAV file (over 4 GB)');
  return new Blob([wavHeader(bytes, SAMPLE_RATE), ...pcm], { type: 'audio/wav' });
}

/** A PcmSource on its own DECtalk worker (not the player's: an export never disturbs playback). Refuses the MOCK
 *  engine (the emulator did not start): an export of placeholder audio would look like a real one. */
export function workerPcmSource(): PcmSource {
  const w = new Worker(new URL('../dectalk/worker.ts', import.meta.url), { type: 'module', name: workerName('auto') });
  let id = 0;
  let cur: { id: number; chunk(p: Int16Array): void; done(): void; fail(e: Error): void } | null = null;
  let mock = false;
  const fail = (msg: string) => { const c = cur; cur = null; c?.fail(new Error(msg)); };
  w.onmessage = (e: MessageEvent<FromWorker>) => {
    const m = e.data;
    if (m.type === 'ready') { if (m.engine === 'mock') { mock = true; fail('The DECtalk emulator did not start; nothing to export.'); } return; }
    if (m.type === 'log') { if (m.level === 'error' && (m.id === undefined || m.id === cur?.id)) fail(`DECtalk: ${m.msg}`); return; }
    if (!cur || m.id !== cur.id) return;
    if (m.type === 'chunk') cur.chunk(m.pcm);
    else if (m.type === 'done') { const c = cur; cur = null; c.done(); }
    else if (m.type === 'error') fail(m.message);
  };
  w.onerror = (e) => fail(`DECtalk worker failed: ${e.message || 'could not load'}`);
  return {
    speak(text, chunk, cancel) {
      if (mock) return Promise.reject(new Error('The DECtalk emulator did not start; nothing to export.'));
      return new Promise<void>((resolve, reject) => {
        const my = ++id;
        cur = { id: my, chunk, done: () => { clearInterval(poll); resolve(); }, fail: (e) => { clearInterval(poll); reject(e); } };
        // a cancel stops the utterance in the worker (the engine resets before the next one) and settles at once
        const poll = setInterval(() => {
          if (!cancel.cancelled || cur?.id !== my) return;
          w.postMessage({ type: 'stop', id: my } satisfies ToWorker);
          cur = null; clearInterval(poll); resolve();
        }, 50);
        w.postMessage({ type: 'speak', id: my, text, fresh: true } satisfies ToWorker);
      });
    },
    dispose() { cur = null; w.terminate(); },
  };
}

/** Hands a Blob to the user as a download. */
export function download(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = fileName;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
