// The Tutor's spoken introduction (Intro.mas; tt-34f) on the chant player's AudioContext (src/ui/clip.ts,
// ChantPlayer.playClip): primed inside the click (Safari/iOS), on the voice bus, stopped by the toolbar's Stop, by a
// page change (stopClip) and by a chant's Play; a stop while the bytes are still loading drops them when they land.
import { ClipPlayer } from '../../src/ui/clip';
import { ChantPlayer, type PlayState } from '../../src/ui/player';
import { fetchIntro, introGain, INTRO_URL } from '../../src/ui/media';

class FakeParam { value = 0; setValueAtTime() { return this; } linearRampToValueAtTime() { return this; } cancelScheduledValues() { return this; } }
class FakeNode { out: unknown[] = []; disconnected = false; connect(n: unknown) { this.out.push(n); return n; } disconnect() { this.disconnected = true; } }
class FakeGain extends FakeNode { gain = new FakeParam(); }
class FakeSource extends FakeNode {
  buffer: unknown = null; onended: (() => void) | null = null; started = false; stopped = false;
  start() { this.started = true; }
  stop() { this.stopped = true; }
}
class FakeCtx {
  static all: FakeCtx[] = [];
  state = 'suspended'; sampleRate = 48000; currentTime = 0; destination = new FakeNode(); onstatechange: (() => void) | null = null;
  resumeCalls = 0; decodes: ArrayBuffer[] = []; sources: FakeSource[] = []; gains: FakeGain[] = [];
  decodeImpl: (b: ArrayBuffer) => Promise<unknown> = (b) => Promise.resolve({ decoded: b });
  constructor() { FakeCtx.all.push(this); }
  createGain() { const g = new FakeGain(); this.gains.push(g); return g; }
  createBufferSource() { const s = new FakeSource(); this.sources.push(s); return s; }
  createOscillator() { return new FakeSource(); }
  createPeriodicWave() { return {}; }
  decodeAudioData(b: ArrayBuffer) { this.decodes.push(b); return this.decodeImpl(b); }
  resume() { this.resumeCalls++; this.state = 'running'; return Promise.resolve(); }
}

/** A promise settled by hand (the fetch still in flight). */
function deferred<T>() {
  let resolve!: (v: T) => void, reject!: (e: Error) => void;
  const p = new Promise<T>((a, b) => { resolve = a; reject = b; });
  return { p, resolve, reject };
}
const flush = () => new Promise((r) => setTimeout(r, 0));
const BYTES = new ArrayBuffer(8);

describe('ClipPlayer: generations, one ended per play', () => {
  const out = () => { const ctx = new FakeCtx(); return { ctx, o: { ctx: ctx as unknown as BaseAudioContext, bus: new FakeNode() as unknown as AudioNode } }; };

  it('plays: decode, a source through its gain into the bus, started; its natural end calls ended once', async () => {
    const { ctx, o } = out();
    const ev: string[] = [];
    const c = new ClipPlayer();
    c.play(o, Promise.resolve(BYTES), 0.5, { ended: () => ev.push('ended'), error: (m) => ev.push(m) });
    expect(c.active).toBe(true);
    await flush();
    expect(ctx.decodes).toEqual([BYTES]);
    const [s] = ctx.sources, [g] = ctx.gains;
    expect(s.started).toBe(true);
    expect(s.out).toEqual([g]);
    expect(g.out).toEqual([o.bus]);
    expect(g.gain.value).toBe(0.5);
    s.onended!();
    expect(ev).toEqual(['ended']);
    expect(c.active).toBe(false);
    c.stop(); // after the end: nothing more
    expect(ev).toEqual(['ended']);
  });

  it('stop during the fetch: ended at once, and the bytes that land later are dropped (no decode, no source)', async () => {
    const { ctx, o } = out();
    const ev: string[] = [];
    const c = new ClipPlayer();
    const d = deferred<ArrayBuffer>();
    c.play(o, d.p, 1, { ended: () => ev.push('ended'), error: (m) => ev.push(m) });
    c.stop();
    expect(ev).toEqual(['ended']);
    d.resolve(BYTES);
    await flush();
    expect(ctx.decodes).toEqual([]);
    expect(ctx.sources).toEqual([]);
    expect(ev).toEqual(['ended']);
  });

  it('stop during the decode: no source is started', async () => {
    const { ctx, o } = out();
    const dec = deferred<unknown>();
    ctx.decodeImpl = () => dec.p;
    const ev: string[] = [];
    const c = new ClipPlayer();
    c.play(o, Promise.resolve(BYTES), 1, { ended: () => ev.push('ended'), error: (m) => ev.push(m) });
    await flush();
    c.stop();
    dec.resolve({});
    await flush();
    expect(ctx.sources).toEqual([]);
    expect(ev).toEqual(['ended']);
  });

  it('a failed fetch after a stop says nothing; a failed fetch while current reports once and ends once', async () => {
    const { o } = out();
    const ev: string[] = [];
    const c = new ClipPlayer();
    const d1 = deferred<ArrayBuffer>();
    c.play(o, d1.p, 1, { ended: () => ev.push('ended1'), error: (m) => ev.push(`err1 ${m}`) });
    c.stop();
    d1.reject(new Error('gone'));
    await flush();
    expect(ev).toEqual(['ended1']);
    c.play(o, Promise.reject(new Error('404')), 1, { ended: () => ev.push('ended2'), error: (m) => ev.push(`err2 ${m}`) });
    await flush();
    expect(ev).toEqual(['ended1', 'ended2', 'err2 The introduction could not be played: 404']);
  });

  it('a second play stops the first (its ended once); the first\'s late bytes do not sound', async () => {
    const { ctx, o } = out();
    const ev: string[] = [];
    const c = new ClipPlayer();
    const d1 = deferred<ArrayBuffer>();
    c.play(o, d1.p, 1, { ended: () => ev.push('ended1'), error: () => {} });
    c.play(o, Promise.resolve(BYTES), 1, { ended: () => ev.push('ended2'), error: () => {} });
    expect(ev).toEqual(['ended1']);
    d1.resolve(new ArrayBuffer(4));
    await flush();
    expect(ctx.decodes).toEqual([BYTES]);
    expect(ctx.sources.length).toBe(1);
  });
});

describe('ChantPlayer.playClip: the shared context, the toolbar Stop, a page change', () => {
  const g = globalThis as unknown as Record<string, unknown>;
  beforeEach(() => { FakeCtx.all = []; g.window = globalThis; g.AudioContext = FakeCtx; g.cancelAnimationFrame = () => {}; });
  const setup = () => {
    const states: PlayState[] = [];
    const player = new ChantPlayer({ state: (s) => states.push(s), sung: () => {}, error: () => {} });
    return { player, states };
  };

  it('creates and resumes the context synchronously, inside the click, before the bytes arrive (Safari/iOS)', () => {
    const { player, states } = setup();
    const d = deferred<ArrayBuffer>();
    player.prime();
    player.playClip(d.p, 1, { ended: () => {}, error: () => {} });
    expect(FakeCtx.all.length).toBe(1);
    expect(FakeCtx.all[0].resumeCalls).toBeGreaterThan(0);
    expect(states.at(-1)).toBe('playing');
  });

  it('plays on the voice bus; the toolbar Stop (stop()) stops the source, ends it once, and goes idle', async () => {
    const { player, states } = setup();
    let ended = 0;
    player.prime();
    player.playClip(Promise.resolve(BYTES), 0.25, { ended: () => ended++, error: () => {} });
    await flush();
    const ctx = FakeCtx.all[0];
    const src = ctx.sources.at(-1)!;
    const clipGain = src.out[0] as FakeGain;
    const voiceBus = ctx.gains[0]; // ensureCtx makes the voice bus first
    expect(clipGain.out).toEqual([voiceBus]);
    expect(clipGain.gain.value).toBe(0.25);
    player.stop();
    expect(src.stopped).toBe(true);
    expect(ended).toBe(1);
    expect(states.at(-1)).toBe('idle');
  });

  it('a page change (stopClip) during the fetch: ended once, nothing sounds later', async () => {
    const { player, states } = setup();
    let ended = 0;
    const d = deferred<ArrayBuffer>();
    player.prime();
    player.playClip(d.p, 1, { ended: () => ended++, error: () => {} });
    player.stopClip();
    expect(ended).toBe(1);
    expect(states.at(-1)).toBe('idle');
    d.resolve(BYTES);
    await flush();
    expect(FakeCtx.all[0].sources.filter((s) => s.started)).toEqual([]);
  });

  it('stopClip leaves no clip and is a no-op when none plays', () => {
    const { player, states } = setup();
    player.stopClip();
    expect(states).toEqual([]);
  });

  it('the clip ending by itself goes idle', async () => {
    const { player, states } = setup();
    let ended = 0;
    player.prime();
    player.playClip(Promise.resolve(BYTES), 1, { ended: () => ended++, error: () => {} });
    await flush();
    FakeCtx.all[0].sources.at(-1)!.onended!();
    expect(ended).toBe(1);
    expect(states.at(-1)).toBe('idle');
  });
});

describe('fetchIntro and introGain', () => {
  it('fetches INTRO_URL as bytes; a 404 rejects with the URL', async () => {
    const asked: string[] = [];
    const ok = (async (u: string) => { asked.push(u); return new Response(new Uint8Array([1, 2, 3])); }) as unknown as typeof fetch;
    expect(new Uint8Array(await fetchIntro(ok))).toEqual(new Uint8Array([1, 2, 3]));
    expect(asked).toEqual([INTRO_URL]);
    const nf = (async () => new Response('', { status: 404, statusText: 'Not Found' })) as unknown as typeof fetch;
    await expect(fetchIntro(nf)).rejects.toThrow(`${INTRO_URL} returned 404 Not Found`);
  });
  it('the Voice row: position 0 silent, 6 (att 99) unity, 3 (att 70) about -8.7 dB', () => {
    expect(introGain(0)).toBe(0);
    expect(introGain(6)).toBe(1);
    expect(20 * Math.log10(introGain(3))).toBeCloseTo(-8.7, 5);
    expect(introGain(4)).toBeGreaterThan(introGain(3));
  });
});
