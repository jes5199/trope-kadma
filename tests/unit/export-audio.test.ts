// THE M10 EXPORT GATE (tt-v0n): "the exported WAV is the same PCM as playback". On the real DECtalk engine (the
// worker's createEngine), for B'reisheet's first track (GEN1:1, Play's "to end of Verse" chant), exported after
// GEN1:2 on the same engine: the samples Export writes === the samples ChantPlayer schedules for the same chant on a
// newly started engine (driven by a fake worker that posts the engine's
// chunks and a fake AudioContext that records every buffer and how much of it plays).
import fs from 'node:fs';
import { parseSedrot } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle } from '../../src/core/melody/styles';
import { DEFAULT_PREFS } from '../../src/ui/store';
import { exportReading, trackChant, trackList, type ExportReading } from '../../src/ui/exportTracks';
import { engineSource, renderExport } from '../../src/ui/exportAudio';
import { ChantPlayer, type PlayState } from '../../src/ui/player';
import { decodeWav } from '../../src/dectalk/wav';
import { readData } from '../helpers/data';

const RATE = 11025;
const db = parseReadings(readData('readings.jsonl'));
const option = parseSedrot(readData('encodings/sedrot.xml')).find((r) => r.name === "B'reisheet")!.options[0];
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const style = chosenStyle(styles, 'Torah', undefined)!;

// ---- fakes (as tests/unit/player-halts.test.ts)
let wall = 0;
class FakeParam { value = 0; setValueAtTime() { return this; } linearRampToValueAtTime() { return this; } cancelScheduledValues() { return this; } }
class FakeNode { connect(n: unknown) { return n; } disconnect() {} }
class FakeGain extends FakeNode { gain = new FakeParam(); }
class FakeBuffer { data: Float32Array; constructor(readonly ch: number, readonly length: number, readonly sampleRate: number) { this.data = new Float32Array(length); }
  copyToChannel(src: Float32Array) { this.data.set(src); } }
const played: { when: number; buffer: FakeBuffer; duration: number }[] = [];
class FakeSource extends FakeNode {
  buffer: FakeBuffer | null = null; onended: (() => void) | null = null; end = Infinity;
  constructor(private ac: FakeCtx) { super(); }
  start(when = 0, _off = 0, duration?: number) {
    const d = duration ?? this.buffer!.length / this.buffer!.sampleRate;
    if (this.buffer) played.push({ when, buffer: this.buffer, duration: d });
    this.end = when + d; this.ac.live.add(this);
  }
  stop() { this.ac.live.delete(this); }
}
class FakeOsc extends FakeSource { type = 'sine'; frequency = new FakeParam(); setPeriodicWave() {} }
class FakeCtx {
  static last: FakeCtx;
  state = 'running'; sampleRate = 48000; destination = new FakeNode(); onstatechange: (() => void) | null = null; time = 0; live = new Set<FakeSource>();
  constructor() { FakeCtx.last = this; }
  get currentTime() { return this.time; }
  createGain() { return new FakeGain(); }
  createBuffer(ch: number, len: number, rate: number) { return new FakeBuffer(ch, len, rate); }
  createBufferSource() { return new FakeSource(this); }
  createOscillator() { return new FakeOsc(this); }
  createPeriodicWave() { return {}; }
  resume() { return Promise.resolve(); }
  advance(dt: number) { this.time += dt; for (const s of [...this.live]) if (s.end <= this.time) { this.live.delete(s); s.onended?.(); } }
}
class FakeWorker {
  static last: FakeWorker;
  onmessage: ((e: { data: unknown }) => void) | null = null; onerror = null; speaks: { id: number; text: string }[] = [];
  constructor() { FakeWorker.last = this; }
  postMessage(m: { type: string; id: number; text?: string }) { if (m.type === 'speak') this.speaks.push({ id: m.id, text: m.text! }); }
  emit(d: unknown) { this.onmessage?.({ data: d }); }
}

/** The data of a zip's last entry (zip.ts writes the entries in order; tests/unit/export-tracks.test.ts reads it fully). */
function unzipLast(b: Uint8Array): Uint8Array {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), end = b.length - 22;
  let cd = v.getUint32(end + 16, true), lo = 0, size = 0;
  for (let i = v.getUint16(end + 10, true); i > 0; i--) { lo = v.getUint32(cd + 42, true); size = v.getUint32(cd + 24, true); cd += 46 + v.getUint16(cd + 28, true); }
  const start = lo + 30 + v.getUint16(lo + 26, true);
  return b.subarray(start, start + size);
}

async function engine() {
  const { createEngine } = await import('../../src/dectalk/engine');
  return createEngine({ fetchBytes: async () => fs.readFileSync('vendor/dectalk/US002.ttt').slice().buffer, log: () => {} });
}

it('GEN1:1: the exported WAV holds exactly the samples the player schedules for the same chant', async () => {
  const r = exportReading(db, "B'reisheet: Shabbat", option, {}, style, DEFAULT_PREFS) as ExportReading;
  const all = trackList([r]);
  const tracks = [all[1], all[0]]; // GEN1:2, then GEN1:1: the track gated is rendered after another (engine state)
  const chants = tracks.map((t) => trackChant(db, r, t));
  const chant = chants[1];
  if ('error' in chant) throw new Error(chant.error);
  const eng = await engine();

  // Export: the tracks as downloaded (one file per track); GEN1:1 is the second entry.
  const blob = await renderExport({ tracks, mode: 'zip', text: (i) => { const c = chants[i]; return 'error' in c ? c : c.text; },
    src: engineSource(eng), cancel: { cancelled: false } });
  const exported = decodeWav(unzipLast(new Uint8Array(await blob!.arrayBuffer())));
  expect(exported.sampleRate).toBe(RATE);
  expect(exported.pcm.length).toBeGreaterThan(RATE * 2); // the positive control: a verse is seconds of audio

  // Playback, on a newly loaded page: a new engine (the player's own worker) speaks the string the player sends (here before the player starts: the engine yields
  // to the event loop, which fake timers would stop); the player schedules its chunks.
  const msgs: Record<string, unknown>[] = [];
  const { totalSamples } = await (await engine()).speak(chant.text, {
    chunk: (pcm, startSample) => msgs.push({ type: 'chunk', pcm, startSample }),
    mark: (mark, sample) => msgs.push({ type: 'mark', mark, sample }), log() {} }, { cancelled: false });
  const g = globalThis as unknown as Record<string, unknown>;
  g.window = globalThis; g.AudioContext = FakeCtx; g.Worker = FakeWorker;
  g.requestAnimationFrame = () => 0; g.cancelAnimationFrame = () => {};
  const states: PlayState[] = [];
  const player = new ChantPlayer({ state: (s: PlayState) => states.push(s), sung: () => {}, error: (m: string) => { throw new Error(m); },
    buffering: () => {}, blocked: () => {} } as ConstructorParameters<typeof ChantPlayer>[0]);
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
  vi.spyOn(performance, 'now').mockImplementation(() => wall);
  try {
    player.play(chant);
    const w = FakeWorker.last, { id, text } = w.speaks[0];
    expect(text).toBe(chant.text);
    w.emit({ type: 'ready', engine: 'emulator' });
    for (const m of msgs) w.emit({ ...m, id });
    w.emit({ type: 'done', id, totalSamples, synthMs: 0 });
    for (let i = 0; i < 200_000 && states.at(-1) !== 'idle'; i++) { wall += 4; FakeCtx.last.advance(0.004); vi.advanceTimersByTime(4); }
    expect(states.at(-1)).toBe('idle');
  } finally { vi.useRealTimers(); vi.restoreAllMocks(); }

  const ordered = [...played].sort((a, b) => a.when - b.when);
  const scheduled = new Int16Array(ordered.reduce((a, p) => a + Math.round(p.duration * RATE), 0));
  let o = 0;
  for (const p of ordered) { const n = Math.round(p.duration * RATE); for (let i = 0; i < n; i++) scheduled[o++] = Math.round(p.buffer.data[i] * 32768); }
  expect(scheduled.length).toBe(exported.pcm.length);
  let diff = -1;
  for (let i = 0; i < scheduled.length && diff < 0; i++) if (scheduled[i] !== exported.pcm[i]) diff = i;
  expect(diff).toBe(-1);
}, 300_000);
