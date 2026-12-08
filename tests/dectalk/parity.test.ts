// PCM + index-mark parity of the TS engine with the Python+Unicorn spike.
// References: tests/vectors/engine-refs.json, written by spike/engine_refs.py
// (a fresh engine per case, WAV path C:\out\<case>.wav). Each case here runs
// on a freshly reset engine with the same WAV name, and must match byte for
// byte: PCM sha256, sample count, and every index mark (number and sample).

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { DecTalkEngine, type SpeakResult } from '../../src/dectalk/engine';

interface Ref { text: string; samples: number; pcm_sha256: string; marks: { mark: number; sample: number }[] }
const refs: Record<string, Ref> = JSON.parse(readFileSync('tests/vectors/engine-refs.json', 'utf8')).cases;
const dll = new Uint8Array(readFileSync('vendor/dectalk/US002.ttt'));

const sha256 = (pcm: Int16Array) =>
  createHash('sha256').update(new Uint8Array(pcm.buffer, pcm.byteOffset, pcm.byteLength)).digest('hex');

let eng: DecTalkEngine;
beforeAll(async () => { eng = await DecTalkEngine.create(dll); });

function run(name: string) {
  eng.reset();
  const chunks: [number, Int16Array][] = [];
  let streamed = 0;
  const early: string[] = [];
  const t0 = performance.now();
  // Drive the incremental API in small budgets, as a Worker would.
  const it = eng.speakIncremental(refs[name].text, {
    name: `${name}.wav`,
    budget: 500_000,
    onChunk: (pcm, start) => { chunks.push([start, pcm.slice()]); streamed += pcm.length; },
    onMark: (m, s) => { if (s < streamed) early.push(`mark ${m} at ${s} < streamed ${streamed}`); },
  });
  let r: IteratorResult<unknown, SpeakResult>, steps = 0;
  while (!(r = it.next()).done) steps++;
  const res = r.value;
  const ms = performance.now() - t0;
  const secs = res.pcm.length / res.sampleRate;
  console.log(`${name}: ${res.pcm.length} samples (${secs.toFixed(2)} s) in ${(ms / 1000).toFixed(2)} s = ` +
    `${(secs / (ms / 1000)).toFixed(2)}x realtime, ${(res.instructions / 1e6).toFixed(1)} M insns ` +
    `(${(res.instructions / 1e3 / ms).toFixed(2)} M insn/s), ${steps} yields, ${chunks.length} chunks`);
  return { res, chunks, early, steps };
}

function check(name: string) {
  const ref = refs[name];
  const { res, chunks, early } = run(name);
  expect(res.sampleRate).toBe(11025);
  expect(res.pcm.length).toBe(ref.samples);
  expect(sha256(res.pcm)).toBe(ref.pcm_sha256);
  expect(res.indexMarks).toEqual(ref.marks);
  // Streaming: contiguous, in order, and concatenates to the final PCM.
  let pos = 0;
  for (const [start, c] of chunks) { expect(start).toBe(pos); pos += c.length; }
  expect(pos).toBe(res.pcm.length);
  const cat = new Int16Array(pos);
  let o = 0;
  for (const [, c] of chunks) { cat.set(c, o); o += c.length; }
  expect(sha256(cat)).toBe(ref.pcm_sha256);
  // A mark is never reported for audio that has already been streamed.
  expect(early).toEqual([]);
}

describe('DECtalk engine parity with the spike', () => {
  it('hello_hb', () => check('hello_hb'), 60_000);
  it('pitch scale', () => check('pitch_scale'), 60_000);
  it('app-style 3-mark string', () => check('app_style'), 60_000);
  it('golden first 40 marks (breisheet-rishon-207)', () => check('golden_40'), 400_000);

  it('utterances depend on order: speak() after reset equals the first utterance', () => {
    eng.reset();
    const a = eng.speak(refs.hello_hb.text, undefined, undefined, 'hello_hb.wav');
    expect(sha256(a.pcm)).toBe(refs.hello_hb.pcm_sha256);
  }, 60_000);
});

describe('createEngine adapter (engine-api.ts contract)', () => {
  it('streams contiguous chunks, each mark no later than its chunk, and matches the reference', async () => {
    const { createEngine } = await import('../../src/dectalk/engine');
    const env = {
      fetchBytes: async (p: string) => { expect(p).toBe('/vendor/dectalk/US002.ttt'); return dll.slice().buffer; },
      log: () => {},
    };
    const tts = await createEngine(env);
    expect(tts.kind).toBe('emulator');
    const ev: (['c', number, Int16Array] | ['m', number, number])[] = [];
    const sink = {
      chunk: (pcm: Int16Array, start: number) => ev.push(['c', start, pcm]),
      mark: (m: number, s: number) => ev.push(['m', m, s]),
      log: () => {},
    };
    // The adapter names WAVs utt<n>.wav, as the spike does by default; the
    // reference used app_style.wav, so compare marks and sample count only.
    const { totalSamples } = await tts.speak(refs.app_style.text, sink, { cancelled: false });
    let pos = 0;
    const marks: { mark: number; sample: number }[] = [];
    for (const e of ev) {
      if (e[0] === 'c') { expect(e[1]).toBe(pos); pos += e[2].length; }
      else { expect(e[2]).toBeGreaterThanOrEqual(pos); marks.push({ mark: e[1], sample: e[2] }); }
    }
    expect(pos).toBe(totalSamples);
    expect(totalSamples).toBe(refs.app_style.samples);
    expect(marks).toEqual(refs.app_style.marks);
  }, 60_000);
});
