// The in-worker engine interface. worker.ts owns the message loop; an engine only synthesizes.
// To replace the mock, `src/dectalk/engine.ts` must export `createEngine: CreateEngine`.
import { CHUNK_SAMPLES, type EngineKind, type LogLevel } from './protocol';

export interface SpeakSink {
  /** Contiguous, in-order PCM. The engine must not touch `pcm` afterwards (it is transferred). */
  chunk(pcm: Int16Array, startSample: number): void;
  /** An index mark at a sample offset into this utterance's PCM. Emit it no later than the chunk
   *  that contains `sample` so the page can list it before it is due. */
  mark(mark: number, sample: number, approx?: boolean): void;
  log(level: LogLevel, msg: string): void;
}

export interface CancelToken { readonly cancelled: boolean }

export interface DectalkEngine {
  readonly kind: EngineKind;
  /** Synthesize one raw DECtalk string. Resolves with the total sample count once every chunk has
   *  been passed to the sink. If `cancel.cancelled` turns true it may stop early. `fresh`: speak from the state right
   *  after init (the emulator's output depends on the utterances spoken before; Export renders every track fresh). */
  speak(text: string, sink: SpeakSink, cancel: CancelToken, opts?: { fresh?: boolean }): Promise<{ totalSamples: number }>;
}

export interface EngineEnv {
  /** Fetch a dev-server path (e.g. '/vendor/dectalk/US002.ttt') as bytes. */
  fetchBytes(path: string): Promise<ArrayBuffer>;
  log(level: LogLevel, msg: string): void;
}

export type CreateEngine = (env: EngineEnv) => Promise<DectalkEngine>;

/** Adapter for a batch engine (`speak(raw) → {pcm, indexMarks}`): streams its result in ~0.5 s
 *  chunks, each preceded by the marks that fall inside it. */
export function streamBatch(
  pcm: Int16Array,
  indexMarks: readonly { mark: number; sample: number }[],
  sink: SpeakSink,
  chunkSamples = CHUNK_SAMPLES,
): number {
  const marks = [...indexMarks].sort((a, b) => a.sample - b.sample);
  let m = 0;
  for (let start = 0; start < pcm.length; start += chunkSamples) {
    const end = Math.min(pcm.length, start + chunkSamples);
    while (m < marks.length && marks[m].sample < end) { sink.mark(marks[m].mark, marks[m].sample); m++; }
    sink.chunk(pcm.slice(start, end), start);
  }
  for (; m < marks.length; m++) sink.mark(marks[m].mark, marks[m].sample);
  return pcm.length;
}
