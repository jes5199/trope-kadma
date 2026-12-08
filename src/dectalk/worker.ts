/// <reference lib="webworker" />
// DECtalk worker: owns one engine, speaks protocol.ts. Engine selection (Worker `name`):
//   'dectalk:auto' → `createEngine` from ./engine.ts if that module exists, else the MOCK engine;
//   'dectalk:mock' → always the MOCK engine.
// Stop: the page terminates and recreates this worker; the 'stop' message is a best-effort cancel.
import type { CreateEngine, DectalkEngine, EngineEnv } from './engine-api';
import { createMockEngine } from './mock-engine';
import type { FromWorker, LogLevel, ToWorker } from './protocol';

declare const self: DedicatedWorkerGlobalScope;
const post = (m: FromWorker, transfer: Transferable[] = []) => self.postMessage(m, transfer);
const log = (level: LogLevel, msg: string, id?: number) => post({ type: 'log', id, level, msg });

// Resolves to {} until the emulator engine lands; no static import, so the build never breaks.
const realEngine = import.meta.glob<{ createEngine?: CreateEngine }>('./engine.ts');

const env: EngineEnv = {
  async fetchBytes(path) {
    const r = await fetch(path);
    if (!r.ok) throw new Error(`${path}: HTTP ${r.status}`);
    return r.arrayBuffer();
  },
  log: (level, msg) => log(level, msg),
};

async function loadEngine(): Promise<DectalkEngine> {
  const pref = self.name.replace(/^dectalk:/, '') || 'auto';
  const loader = realEngine['./engine.ts'];
  if (pref !== 'mock' && loader) {
    try {
      const mod = await loader();
      if (typeof mod.createEngine === 'function') return await mod.createEngine(env);
      log('error', 'engine.ts has no createEngine export; falling back to MOCK');
    } catch (e) {
      log('error', `emulator engine failed to start: ${(e as Error).message}; falling back to MOCK`);
    }
  }
  return createMockEngine(env);
}

const enginePromise = loadEngine();
const cancels = new Map<number, { cancelled: boolean }>();
let queue: Promise<unknown> = Promise.resolve();

enginePromise.then(
  (e) => post({ type: 'ready', engine: e.kind }),
  (e) => log('error', `no engine: ${(e as Error).message}`),
);

async function speak(id: number, text: string, fresh: boolean) {
  const engine = await enginePromise;
  const cancel = cancels.get(id)!;
  const t0 = performance.now();
  try {
    const { totalSamples } = await engine.speak(text, {
      chunk(pcm, startSample) {
        const own = pcm.byteOffset === 0 && pcm.byteLength === pcm.buffer.byteLength ? pcm : pcm.slice();
        post({ type: 'chunk', id, pcm: own, startSample }, [own.buffer]);
      },
      mark: (mark, sample, approx) => post(approx ? { type: 'mark', id, mark, sample, approx } : { type: 'mark', id, mark, sample }),
      log: (level, msg) => log(level, msg, id),
    }, cancel, { fresh });
    if (!cancel.cancelled) post({ type: 'done', id, totalSamples, synthMs: performance.now() - t0 });
  } catch (e) {
    post({ type: 'error', id, message: (e as Error).message ?? String(e) });
  } finally {
    cancels.delete(id);
  }
}

self.onmessage = (ev: MessageEvent<ToWorker>) => {
  const m = ev.data;
  if (m.type === 'speak') {
    cancels.set(m.id, { cancelled: false });
    queue = queue.then(() => speak(m.id, m.text, m.fresh === true));
  } else if (m.type === 'stop') {
    const c = cancels.get(m.id);
    if (c) c.cancelled = true;
  }
};
