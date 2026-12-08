// Worker message contract for the DECtalk playground. The mock engine (mock-engine.ts) and the real
// emulator engine (engine.ts, built separately) both sit behind worker.ts, which speaks this protocol.
//
// Deviations from the original Task 8 brief (each has a reason):
//  - `mark.approx?: true` — the mock only knows approximate mark positions for pre-rendered WAVs
//    without a marks JSON; the UI must label those. The real engine never sets it.
//  - Engine choice is passed through the Worker's `name` (`'dectalk:auto' | 'dectalk:mock'`) instead
//    of a message, so the given main↔worker messages stay unchanged and `ready` can be the first one.

/** The engine's native output: 11,025 Hz, 16-bit signed little-endian, mono (spike/FINDINGS.md §5). */
export const SAMPLE_RATE = 11025;
/** About 0.5 s of audio per streamed chunk. */
export const CHUNK_SAMPLES = 5513;

export type EngineKind = 'mock' | 'emulator';
export type LogLevel = 'info' | 'warn' | 'error';

// main → worker
/** `fresh`: from the engine's state right after init (engine-api.ts DectalkEngine.speak). */
export type ToWorker = { type: 'speak'; id: number; text: string; fresh?: true } | { type: 'stop'; id: number };

// worker → main
export type FromWorker =
  | { type: 'ready'; engine: EngineKind }
  /** `pcm` is transferred (its buffer is detached in the worker). Chunks of one id are contiguous
   *  and arrive in order: chunk n starts at the previous chunk's startSample + length. */
  | { type: 'chunk'; id: number; pcm: Int16Array; startSample: number }
  /** `sample` is an offset into the utterance's PCM. `approx` marks a mock estimate. */
  | { type: 'mark'; id: number; mark: number; sample: number; approx?: boolean }
  | { type: 'log'; id?: number; level: LogLevel; msg: string }
  | { type: 'done'; id: number; totalSamples: number; synthMs: number }
  | { type: 'error'; id: number; message: string };

/** Worker `name` values: 'auto' uses engine.ts when present and falls back to the mock. */
export type WorkerEnginePref = 'auto' | 'mock';
export const workerName = (pref: WorkerEnginePref) => `dectalk:${pref}`;
