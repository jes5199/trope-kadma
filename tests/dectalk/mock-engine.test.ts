import { approximateMarks, createMockEngine, parsePhonemes, synthesize } from '../../src/dectalk/mock-engine';
import { streamBatch } from '../../src/dectalk/engine-api';
import { GOLDEN_MARKS, HELLO_HB, HELLO_US, goldenText } from '../../src/dectalk/presets';
import { SAMPLE_RATE, CHUNK_SAMPLES } from '../../src/dectalk/protocol';
import { encodeWav, rms } from '../../src/dectalk/wav';
import fs from 'node:fs';

const segs = (t: string) => parsePhonemes(t).events.flatMap((e) => (e.kind === 'seg' ? [e.seg] : []));

describe('<dur,pitch> parser', () => {
  it('parses the HB hello string', () => {
    expect(segs(HELLO_HB).map((s) => [s.phoneme, s.durMs, s.pitchHz, s.silent])).toEqual([
      ['h', 200, 120, false], ['eh', 100, 130, false], ['l', 100, 130, false], ['o', 300, 140, false], ['_', 200, 140, true],
    ]);
    expect(parsePhonemes(HELLO_HB).totalMs).toBe(900);
  });
  it('handles spaces before <, empty pitch (inherit), stress marks, and multi-letter phonemes', () => {
    const s = segs("[B <0,147>AX<122,147> ][R <0,165>EY<326,165>JH<10,> ]['IY<652,207>T <0,207> ]");
    expect(s.map((x) => `${x.phoneme}:${x.durMs}:${x.pitchHz}`)).toEqual(['B:0:147', 'AX:122:147', 'R:0:165', 'EY:326:165', 'JH:10:165', "'IY:652:207", 'T:0:207']);
    expect(segs(HELLO_US).map((x) => x.phoneme)).toEqual(['hx', 'ehl', 'ow']);
  });
  it('emits index marks in order and ignores other commands and plain text', () => {
    const p = parsePhonemes('[:phon arpa on] hello [:index mark 5][aa<100,120>][:index mark 6][:rate 97][iy<50>]');
    expect(p.events.map((e) => (e.kind === 'mark' ? `m${e.mark}` : e.seg.phoneme))).toEqual(['m5', 'aa', 'm6', 'iy']);
    expect(segs('[iy<50>]')[0].pitchHz).toBeNull();
    expect(parsePhonemes('just plain text').segments).toBe(0);
  });
});

describe('synthetic tones', () => {
  it('renders durations exactly, silence as zeros, marks at exact offsets, with the right pitch', () => {
    const r = synthesize(parsePhonemes('[:index mark 1][aa<1000,200>][:index mark 2][_<100>]'));
    expect(r.pcm.length).toBe(SAMPLE_RATE + Math.round(SAMPLE_RATE / 10));
    expect(r.marks).toEqual([{ mark: 1, sample: 0 }, { mark: 2, sample: SAMPLE_RATE }]);
    expect(rms(r.pcm.subarray(SAMPLE_RATE))).toBe(0);
    expect(rms(r.pcm.subarray(0, SAMPLE_RATE))).toBeGreaterThan(3000);
    let up = 0; // fundamental from rising zero crossings of the summed sine
    for (let i = 1; i < SAMPLE_RATE; i++) if (r.pcm[i - 1] < 0 && r.pcm[i] >= 0) up++;
    expect(up).toBeGreaterThanOrEqual(199); expect(up).toBeLessThanOrEqual(201);
  });
});

describe('approximate marks', () => {
  it('scales mark positions by parsed duration, or spreads evenly without durations', () => {
    expect(approximateMarks('[:index mark 0][a<100,1>][:index mark 1][a<300,1>][:index mark 2]', 4000))
      .toEqual([{ mark: 0, sample: 0 }, { mark: 1, sample: 1000 }, { mark: 2, sample: 4000 }]);
    expect(approximateMarks('[:index mark 3]x[:index mark 4]', 1000)).toEqual([{ mark: 3, sample: 250 }, { mark: 4, sample: 750 }]);
  });
});

describe('golden preset text', () => {
  it('matches spike/run_golden.py (1,691 bytes, 40 marks)', () => {
    const f = 'local/fixtures/breisheet-rishon.txt';
    if (!fs.existsSync(f)) return;
    const t = goldenText(fs.readFileSync(f, 'latin1'));
    expect(t.length).toBe(1691);
    expect(t.match(/\[:index mark \d+\]/g)!.length).toBe(GOLDEN_MARKS);
    expect(t.endsWith('[JH<245,>-][_<300>]')).toBe(true);
  });
});

function collect() {
  const chunks: { start: number; pcm: Int16Array }[] = [];
  const marks: { mark: number; sample: number; approx?: boolean; afterChunks: number }[] = [];
  const logs: string[] = [];
  return {
    chunks, marks, logs,
    sink: {
      chunk: (pcm: Int16Array, start: number) => chunks.push({ start, pcm }),
      mark: (mark: number, sample: number, approx?: boolean) => marks.push({ mark, sample, approx, afterChunks: chunks.length }),
      log: (_l: string, msg: string) => logs.push(msg),
    },
  };
}

describe('mock engine', () => {
  const wavPcm = Int16Array.from({ length: 12000 }, (_, i) => (i % 50) * 100 - 2500);
  const env = (logs: string[] = []) => ({
    fetchBytes: async (p: string) => { if (p === '/hello.wav') return encodeWav(wavPcm, SAMPLE_RATE); throw new Error('404'); },
    log: (_: string, m: string) => logs.push(m),
  });

  it('replays a matched WAV in contiguous ~0.5 s chunks and labels itself MOCK', async () => {
    const logs: string[] = [];
    const eng = await createMockEngine(env(logs), { speedup: Infinity, manifest: [{ name: 'hello_hb', text: HELLO_HB, wav: '/hello.wav' }] });
    expect(eng.kind).toBe('mock');
    const c = collect();
    const r = await eng.speak(`  ${HELLO_HB}\n`, c.sink, { cancelled: false });
    expect(r.totalSamples).toBe(12000);
    expect(c.chunks.map((x) => [x.start, x.pcm.length])).toEqual([[0, CHUNK_SAMPLES], [CHUNK_SAMPLES, CHUNK_SAMPLES], [2 * CHUNK_SAMPLES, 12000 - 2 * CHUNK_SAMPLES]]);
    expect(Array.from(c.chunks[1].pcm.subarray(0, 3))).toEqual(Array.from(wavPcm.subarray(CHUNK_SAMPLES, CHUNK_SAMPLES + 3)));
    expect([...logs, ...c.logs].every((l) => l.startsWith('MOCK'))).toBe(true);
    expect(c.logs.join()).toMatch(/replaying hello_hb\.wav/);
  });

  it('uses exact marks from a manifest, else approximate ones flagged approx', async () => {
    const text = '[:index mark 0][a<100,100>][:index mark 1][a<100,100>]';
    const exact = await createMockEngine(env(), { speedup: Infinity, manifest: [{ name: 'g', text, wav: '/hello.wav', marks: [{ mark: 0, sample: 0 }, { mark: 1, sample: 9000 }] }] });
    const c1 = collect();
    await exact.speak(text, c1.sink, { cancelled: false });
    expect(c1.marks.map((m) => [m.mark, m.sample, m.approx])).toEqual([[0, 0, undefined], [1, 9000, undefined]]);
    expect(c1.marks[1].afterChunks).toBe(1); // emitted before the chunk containing it
    const approx = await createMockEngine(env(), { speedup: Infinity, manifest: [{ name: 'g', text, wav: '/hello.wav' }] });
    const c2 = collect();
    await approx.speak(text, c2.sink, { cancelled: false });
    expect(c2.marks.map((m) => [m.mark, m.sample, m.approx])).toEqual([[0, 0, true], [1, 6000, true]]);
    expect(c2.logs.join()).toMatch(/APPROXIMATE/);
  });

  it('synthesizes unknown input, falls back without a manifest, and honours cancel', async () => {
    const logs: string[] = [];
    const eng = await createMockEngine(env(logs), { speedup: Infinity }); // manifest fetch 404s
    expect(logs[0]).toMatch(/^MOCK: no pre-rendered WAV manifest/);
    const c = collect();
    const r = await eng.speak('[:index mark 9][aa<2000,150>]', c.sink, { cancelled: false });
    expect(r.totalSamples).toBe(2 * SAMPLE_RATE);
    expect(c.marks).toEqual([{ mark: 9, sample: 0, approx: undefined, afterChunks: 0 }]);
    expect(rms(c.chunks[0].pcm)).toBeGreaterThan(1000);
    const cancel = { cancelled: true };
    const c3 = collect();
    expect((await eng.speak('[aa<2000,150>]', c3.sink, cancel)).totalSamples).toBe(0);
    expect(c3.chunks).toHaveLength(0);
  });

  it('paces chunks faster than realtime', async () => {
    const eng = await createMockEngine(env(), { speedup: 20, manifest: [] });
    const t = performance.now();
    await eng.speak('[aa<1500,150>]', collect().sink, { cancelled: false });
    const ms = performance.now() - t;
    expect(ms).toBeGreaterThan(40); // paced, not instant
    expect(ms).toBeLessThan(1500 / 2); // well under realtime
  });
});

describe('streamBatch adapter (for a batch emulator engine)', () => {
  it('chunks PCM and emits each mark before its chunk', () => {
    const c = collect();
    const n = streamBatch(new Int16Array(25), [{ mark: 2, sample: 24 }, { mark: 1, sample: 3 }], c.sink, 10);
    expect(n).toBe(25);
    expect(c.chunks.map((x) => [x.start, x.pcm.length])).toEqual([[0, 10], [10, 10], [20, 5]]);
    expect(c.marks.map((m) => [m.mark, m.afterChunks])).toEqual([[1, 0], [2, 2]]);
  });
});
