// DECtalk engine API over the TS emulator: the original dtUS.dll (US002.ttt)
// on src/x86 + src/win32. A port of spike/dectalk.py's DECtalk class:
//
//   init:  DllMain(PROCESS_ATTACH) -> L15 TextToSpeechStartupEx(&h, WAVE_MAPPER,
//          DO_NOT_USE_AUDIO_DEVICE, callback) -> run until idle.
//          Registry HKLM\...\5.00\HB MainDict = dtalk_hb.dic (an in-memory
//          8-zero-byte file), as the TropeTrainer install and the spike have it.
//   speak: L8 TextToSpeechOpenWaveOutFile(h, "C:\out\<name>", WAVE_FORMAT_1M16)
//          -> L4 TextToSpeechSpeak(h, text, TTS_FORCE) -> run until idle
//          -> L9 TextToSpeechCloseWaveOutFile(h) -> run -> parse the WAV.
//
// Output depends on the sequence of utterances an instance has spoken (the
// engine keeps state, and the heap layout shifts), exactly as in the spike.
// `reset()` returns to the state right after init, so a reset engine's next
// utterance equals a fresh engine's first one.
//
// Streaming: every WriteFile the CRT makes to the wave file is passed on as
// PCM (`onChunk`, header skipped). Index marks are reported from the StartupEx
// callback with the spike's sample offset: bytes flushed via WriteFile plus the
// fill of the CRT FILE buffer (spike/dectalk.py _sample_pos), which is the
// number of bytes fwrite has accepted so far, so it is exact. A mark's sample is
// therefore always >= the end of the PCM already passed to `onChunk`.
//
// `speakIncremental()` is a generator that yields every `budget` guest
// instructions (at the next scheduler-slice boundary), so a Worker can
// interleave its message loop. Draining it in pieces is identical to `speak()`.

import { Emu, type Clock } from '../win32/sched';
import { MemFS } from '../win32/kernel';
import type { LoadedModule } from '../win32/pe';
import type { CreateEngine, DectalkEngine, SpeakSink, CancelToken } from './engine-api';
import { CHUNK_SAMPLES } from './protocol';

export const SAMPLE_RATE = 11025 as const;
const DO_NOT_USE_AUDIO_DEVICE = 0x80000000;
const WAVE_MAPPER = 0xffffffff;
const WAVE_FORMAT_1M16 = 0x4;
const TTS_FORCE = 1;
const WAV_HEADER = 44;
/** dtUS .data range scanned for the CRT _iob table (spike/dectalk.py _sample_pos). */
const IOB_SCAN_OFF = 0x50000, IOB_SCAN_LEN = 0x41000;

export const DEFAULT_REGISTRY: Record<string, Record<string, string | number>> = {
  '0x80000002\\software\\dectalk software\\dectalk\\5.00\\hb': { maindict: 'dtalk_hb.dic' },
};

export interface EngineOptions {
  /** Instructions per scheduler slice (spike: 2,000,000). Output is independent of it (FINDINGS §4). */
  sliceInsns?: number;
  /** Injectable virtual clock (default: the spike's). */
  clock?: () => Clock;
  /** Trace sink (the spike's trace.log lines). */
  log?: (s: string) => void;
  /** Registry contents (default: MainDict = dtalk_hb.dic). */
  registry?: Record<string, Record<string, string | number>>;
}

export interface IndexMark { mark: number; sample: number }
export interface SpeakResult {
  pcm: Int16Array;
  sampleRate: typeof SAMPLE_RATE;
  indexMarks: IndexMark[];
  /** Guest instructions executed for this utterance (L8 through L9). */
  instructions: number;
}
export type ChunkFn = (pcm: Int16Array, startSample: number) => void;
export type MarkFn = (mark: number, sample: number) => void;
export interface SpeakOptions {
  onChunk?: ChunkFn;
  onMark?: MarkFn;
  /** Yield after about this many guest instructions (default 2,000,000). */
  budget?: number;
  /** WAV base name (default utt<n>.wav, as the spike). Its length shifts heap/misc layout. */
  name?: string;
}
/** Progress yielded by speakIncremental. */
export interface SpeakProgress { instructions: number; samples: number }

const latin1 = (s: string) => Uint8Array.from(s, (ch) => { const c = ch.charCodeAt(0); return c < 256 ? c : 0x3f; });

/** Parse a RIFF/WAVE (PCM16 mono) into samples, like Python's wave.readframes(nframes). */
export function parseWav(b: Uint8Array): { pcm: Int16Array; sampleRate: number; channels: number; bits: number } {
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const tag = (o: number) => String.fromCharCode(b[o], b[o + 1], b[o + 2], b[o + 3]);
  if (b.length < 12 || tag(0) !== 'RIFF' || tag(8) !== 'WAVE') throw new Error('not a RIFF/WAVE file');
  let o = 12, rate = 0, ch = 0, bits = 0;
  while (o + 8 <= b.length) {
    const id = tag(o), n = dv.getUint32(o + 4, true), body = o + 8;
    if (id === 'fmt ') {
      ch = dv.getUint16(body + 2, true); rate = dv.getUint32(body + 4, true); bits = dv.getUint16(body + 14, true);
    } else if (id === 'data') {
      const len = Math.min(n, b.length - body) & ~1;
      const pcm = new Int16Array(len / 2);
      for (let i = 0; i < pcm.length; i++) pcm[i] = dv.getInt16(body + 2 * i, true);
      return { pcm, sampleRate: rate, channels: ch, bits };
    }
    o = body + n + (n & 1);
  }
  throw new Error('WAV has no data chunk');
}

interface Utterance {
  path: string; // MemFS key "out/<name>"
  name: string;
  emitted: number; // file bytes already passed to onChunk (>= WAV_HEADER)
  marks: IndexMark[];
  onChunk?: ChunkFn;
  onMark?: MarkFn;
}

export class DecTalkEngine {
  emu!: Emu;
  module!: LoadedModule;
  /** TTS handle from StartupEx. */
  h = 0;
  /** Utterances spoken since init/reset (names default to utt<n>.wav). */
  n = 0;
  private utt: Utterance | null = null;
  private busy = false;

  private constructor(private readonly dll: Uint8Array, private readonly opts: EngineOptions) {}

  static async create(dllBytes: Uint8Array, opts: EngineOptions = {}): Promise<DecTalkEngine> {
    const eng = new DecTalkEngine(dllBytes, opts);
    eng.init();
    return eng;
  }

  /** Back to the state right after init (a fresh emulator; the DLL bytes are kept). */
  reset() {
    this.init();
  }

  private init() {
    this.busy = false;
    this.utt = null;
    this.n = 0;
    const fs = new MemFS({ 'US002.ttt': this.dll, 'dtalk_hb.dic': new Uint8Array(8) });
    const e = new Emu({ fs, clock: this.opts.clock?.(), log: this.opts.log, sliceInsns: this.opts.sliceInsns });
    Object.assign(e.registry, this.opts.registry ?? DEFAULT_REGISTRY);
    e.host_stubs.set('dtcallback', (em) => this.onCallback(em));
    this.hookWriteFile(e);
    this.emu = e;
    const m = (this.module = e.loadDLL(this.dll, 'dtus.dll', 'US002.ttt'));
    const r = e.call(m.entry, m.base, 1, 0); // DllMain(DLL_PROCESS_ATTACH)
    e.log(`DllMain -> ${r}`);
    if (!r) throw new Error('DllMain failed');
    const cb = e._mkstub('__host__', 'dtcallback');
    const ph = e.halloc(4);
    const r15 = e.call(this.exp('L15'), ph, WAVE_MAPPER, DO_NOT_USE_AUDIO_DEVICE, cb);
    this.h = e.r32(ph);
    e.log(`L15 StartupEx -> ${r15} handle 0x${this.h.toString(16)}`);
    if (r15 !== 0) throw new Error(`TextToSpeechStartupEx failed: ${r15}`);
    e.log(`post-startup run: ${e.run()}`);
  }

  private exp(name: string): number {
    const a = this.module.exports.get(name);
    if (a === undefined) throw new Error(`dtUS.dll has no export ${name}`);
    return a;
  }

  /** Pass every WriteFile to the wave file on as PCM, as it happens. */
  private hookWriteFile(e: Emu) {
    const h = e.handlers.get('WriteFile')!;
    const orig = h.fn;
    e.handlers.set('WriteFile', {
      nargs: h.nargs,
      fn: (...a) => {
        const r = orig(...a);
        if (this.utt) this.drain();
        return r;
      },
    });
  }

  /** Emit wave-file bytes beyond the header that onChunk has not seen yet (whole samples only). */
  private drain() {
    const u = this.utt!;
    const d = this.emu.fs.get(u.path);
    if (!d) return;
    const end = WAV_HEADER + (((d.len - WAV_HEADER) >> 1) << 1);
    if (end <= u.emitted) return;
    const bytes = d.buf.slice(u.emitted, end);
    const start = (u.emitted - WAV_HEADER) >> 1;
    u.emitted = end;
    u.onChunk?.(new Int16Array(bytes.buffer, 0, bytes.length >> 1), start);
  }

  // DECtalk StartupEx callback: cdecl void cb(LONG p1, LONG p2, DWORD user, UINT msg)
  private onCallback(e: Emu) {
    const msg = e.arg(3);
    if (msg !== e.regmsgs.get('DECtalkIndexMessage')) return;
    const mark = e.arg(1), sample = this.samplePos();
    if (sample === null || !this.utt) return;
    this.utt.marks.push({ mark, sample });
    this.utt.onMark?.(mark, sample);
  }

  /**
   * Samples produced so far in the current WAV = bytes the CRT already flushed
   * via WriteFile + bytes still in its 4 KB FILE buffer (found by scanning the
   * static CRT _iob table in dtUS .data), as spike/dectalk.py _sample_pos.
   */
  private samplePos(): number | null {
    const u = this.utt;
    if (!u) return null;
    const e = this.emu;
    const flushed = e.files_written.get(u.path) ?? 0;
    const data = e.rd(this.module.base + IOB_SCAN_OFF, IOB_SCAN_LEN);
    const dv = new DataView(data.buffer, data.byteOffset, data.byteLength);
    let fill = 0;
    for (let off = 0; off < data.length - 32; off += 4) {
      if (dv.getUint32(off + 24, true) !== 0x1000) continue; // _bufsiz
      const ptr = dv.getUint32(off, true), cnt = dv.getUint32(off + 4, true), base = dv.getUint32(off + 8, true);
      const flag = dv.getUint32(off + 12, true);
      if (base && base <= ptr && ptr <= base + 0x1000 && flag & 2 && cnt + (ptr - base) === 0x1000)
        fill = Math.max(fill, ptr - base);
    }
    return Math.max(0, flushed + fill - WAV_HEADER) >> 1;
  }

  /**
   * Speak one raw DECtalk string, yielding every ~budget guest instructions.
   * Returns (as the generator's return value) the whole utterance.
   */
  *speakIncremental(text: string, o: SpeakOptions = {}): Generator<SpeakProgress, SpeakResult, void> {
    if (this.busy) throw new Error('DecTalkEngine: speak while another utterance is in progress');
    this.busy = true;
    const e = this.emu;
    const budget = o.budget ?? 2_000_000;
    const icount0 = e.cpu.icount;
    this.n += 1;
    const name = o.name ?? `utt${this.n}.wav`;
    const path = 'out/' + name;
    e.fs.out.delete(name); // spike: os.remove(path)
    const p = e.misc_alloc(latin1(`C:\\out\\${name}\0`));
    const r8 = e.call(this.exp('L8'), this.h, p, WAVE_FORMAT_1M16);
    e.log(`L8 OpenWaveOutFile -> ${r8}`);
    if (r8 !== 0) { this.busy = false; throw new Error(`OpenWaveOutFile failed: ${r8}`); }
    e.files_written.set(path, 0);
    const u: Utterance = { path, name, emitted: WAV_HEADER, marks: [], onChunk: o.onChunk, onMark: o.onMark };
    this.utt = u;
    const t = e.halloc(text.length + 1);
    e.wr(t, latin1(text + '\0'));
    const r4 = e.call(this.exp('L4'), this.h, t, TTS_FORCE);
    e.log(`L4 Speak -> ${r4}`);
    const it = e.runIter();
    let mark = e.cpu.icount;
    let st: string;
    for (;;) {
      const r = it.next();
      if (r.done) { st = r.value; break; }
      if (e.cpu.icount - mark >= budget) {
        mark = e.cpu.icount;
        yield { instructions: e.cpu.icount - icount0, samples: (u.emitted - WAV_HEADER) >> 1 };
      }
    }
    e.log(`post-speak run: ${st}`);
    const r9 = e.call(this.exp('L9'), this.h); // syncs, flushes, fixes the header
    e.log(`L9 CloseWaveOutFile -> ${r9}`);
    e.run();
    this.drain();
    this.utt = null;
    e.hfree(t);
    this.busy = false;
    const file = e.fs.written(name);
    const pcm = file && file.length > WAV_HEADER ? parseWav(file).pcm : new Int16Array(0);
    return { pcm, sampleRate: SAMPLE_RATE, indexMarks: u.marks, instructions: e.cpu.icount - icount0 };
  }

  /** Speak one raw DECtalk string to completion (synchronous). */
  speak(text: string, onChunk?: ChunkFn, onMark?: MarkFn, name?: string): SpeakResult {
    const it = this.speakIncremental(text, { onChunk, onMark, name, budget: Infinity });
    for (;;) {
      const r = it.next();
      if (r.done) return r.value;
    }
  }
}

// ------------------------------------------------------------ playground adapter (engine-api.ts)

/** Worker-facing engine: streams ~CHUNK_SAMPLES chunks, yields to the event loop between budgets. */
export const createEngine: CreateEngine = async (env) => {
  const bytes = new Uint8Array(await env.fetchBytes('/vendor/dectalk/US002.ttt'));
  const t0 = Date.now();
  const eng = await DecTalkEngine.create(bytes);
  env.log('info', `dtUS.dll initialised in ${Date.now() - t0} ms (handle 0x${eng.h.toString(16)})`);
  const yieldToLoop = () => new Promise<void>((r) => setTimeout(r, 0));
  let dirty = false; // an utterance was abandoned mid-way: reset before the next one

  const api: DectalkEngine = {
    kind: 'emulator',
    async speak(text: string, sink: SpeakSink, cancel: CancelToken, opts?: { fresh?: boolean }) {
      if (dirty || opts?.fresh) { eng.reset(); dirty = false; }
      let pend: Int16Array[] = [], pendLen = 0, pendStart = 0, total = 0;
      const flush = () => {
        if (!pendLen) return;
        const out = new Int16Array(pendLen);
        let o = 0;
        for (const c of pend) { out.set(c, o); o += c.length; }
        sink.chunk(out, pendStart);
        pendStart += pendLen; total = pendStart; pend = []; pendLen = 0;
      };
      const t1 = Date.now();
      const it = eng.speakIncremental(text, {
        // A mark's sample is >= every byte already streamed, so emitting it at
        // once is never later than the chunk that contains it.
        onMark: (m, s) => sink.mark(m, s),
        onChunk: (pcm) => {
          pend.push(pcm); pendLen += pcm.length;
          if (pendLen >= CHUNK_SAMPLES) flush();
        },
      });
      for (;;) {
        const r = it.next();
        if (r.done) {
          flush();
          if (r.value.pcm.length !== total)
            sink.log('warn', `streamed ${total} samples but the WAV holds ${r.value.pcm.length}`);
          const ms = Date.now() - t1, secs = r.value.pcm.length / SAMPLE_RATE;
          sink.log('info', `synthesized ${secs.toFixed(2)} s in ${ms} ms (${(secs / (ms / 1000)).toFixed(2)}x realtime, ` +
            `${(r.value.instructions / 1e6).toFixed(1)} M instructions)`);
          return { totalSamples: r.value.pcm.length };
        }
        flush();
        await yieldToLoop();
        if (cancel.cancelled) {
          dirty = true;
          sink.log('info', 'cancelled');
          return { totalSamples: total };
        }
      }
    },
  };
  return api;
};
