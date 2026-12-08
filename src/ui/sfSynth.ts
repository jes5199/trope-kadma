// tt-39d: the General MIDI synth for the Instr. track: spessasynth_lib (Apache-2.0, docs/THIRD-PARTY.md) in an
// AudioWorklet on the player's AudioContext, loaded with the SoundFont's bytes (soundfont.ts). The library and its
// worklet are fetched only here (a dynamic import, the worklet by URL), i.e. only once the set is wanted.
// Its output goes through a gain (SF_GAIN) into the Instr. bus, so the toolbar's Instr. level still applies.
import processorUrl from 'spessasynth_lib/dist/spessasynth_processor.min.js?url';
import type { MidiSink } from './sfInstrument';
import { WorkletClock, workletSink } from './workletClock';

/** TimGM6mb at velocity 72 peaks at ~0.03–0.06 and holds ~0.01–0.03 RMS on one note (node render of programs 0, 19,
 *  40, 56, 73 over MIDI 55–85: docs/OBSERVED.md R-INSTR); the additive timbres peak at 0.2–0.34. ×8 brings the set to
 *  about the same level (peaks ≤ 0.5: no clipping). UNVERIFIED by ear. */
export const SF_GAIN = 8;

export type SfSynth = MidiSink & { output: GainNode; close(): void;
  /** Debug probe (the E2E): the synth's peak |sample| over the last ~43 ms, after SF_GAIN (an analyser made on first use). */
  level(): number;
  /** Debug probe (the E2E): the worklet's clock minus the AudioContext's, in s (workletClock.ts; negative: behind), and
   *  how many of its messages it was measured from. */
  clock(): { offset: number; observed: number } };

export async function createSfSynth(ctx: AudioContext, bytes: ArrayBuffer, out: AudioNode): Promise<SfSynth> {
  const { WorkletSynthesizer } = await import('spessasynth_lib');
  await ctx.audioWorklet.addModule(processorUrl);
  // The worklet's clock falls behind the AudioContext's while it is busy (the set's load: 1.6–2.3 s): its messages carry
  // its time, and every event goes out on its clock (workletClock.ts). A second listener on its port: the library's own
  // onmessage stays as it is.
  const clock = new WorkletClock();
  const synth = new WorkletSynthesizer(ctx, {
    eventsEnabled: false,
    audioNodeCreators: { worklet: (c, name, opts) => {
      const node = new AudioWorkletNode(c, name, opts);
      node.port.addEventListener('message', (e: MessageEvent) => clock.onMessages(e.data, ctx.currentTime));
      return node;
    } },
  });
  const sink = workletSink((msg, time) => synth.sendMessage(msg, 0, { time }), clock);
  const gain = ctx.createGain();
  gain.gain.value = SF_GAIN;
  synth.connect(gain);
  gain.connect(out);
  await synth.isReady;
  await synth.soundBankManager.addSoundBank(bytes, 'main');
  let an: AnalyserNode | null = null, buf: Float32Array<ArrayBuffer> | null = null;
  return {
    output: gain,
    level: () => {
      if (!an) { an = ctx.createAnalyser(); an.fftSize = 2048; buf = new Float32Array(an.fftSize); gain.connect(an); }
      an.getFloatTimeDomainData(buf!);
      let pk = 0;
      for (const v of buf!) pk = Math.max(pk, Math.abs(v));
      return pk;
    },
    clock: () => ({ offset: clock.offset, observed: clock.observed }),
    send: sink.send,
    close: () => { try { synth.destroy(); } catch { /* already gone */ } gain.disconnect(); },
  };
}
