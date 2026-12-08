// A recorded clip (Intro.mas, src/ui/media.ts) played through the chant player's AudioContext and voice bus
// (ChantPlayer.playClip). The context is created and resumed inside the click (ChantPlayer.prime, as Safari/iOS
// require), so a clip that starts after the fetch and the decode still sounds: an HTMLAudioElement.play() after an
// await would be refused there, the click's user activation having expired.
//
// Races: every play() takes a new generation. stop() (the toolbar Stop, a page change, a chant's Play) bumps it, so a
// fetch or decode still in flight is dropped when it lands; `ended` runs exactly once per play, `error` only for the
// play still current.

export type ClipCallbacks = { ended(): void; error(msg: string): void };
export type ClipOut = {
  ctx: Pick<BaseAudioContext, 'decodeAudioData' | 'createBufferSource' | 'createGain'>;
  /** where the clip's gain node connects (the voice bus) */
  bus: AudioNode;
};

export class ClipPlayer {
  private gen = 0;
  private src: AudioBufferSourceNode | null = null;
  private gainNode: GainNode | null = null;
  private cb: ClipCallbacks | null = null;

  /** A clip is loading or sounding. */
  get active(): boolean { return this.cb !== null; }

  /** Plays the bytes (once they arrive) at `gain` into `out.bus`. Stops any clip already playing. */
  play(out: ClipOut, bytes: Promise<ArrayBuffer>, gain: number, cb: ClipCallbacks): void {
    this.stop();
    const id = ++this.gen;
    this.cb = cb;
    const live = () => id === this.gen;
    bytes
      .then((b) => (live() ? out.ctx.decodeAudioData(b) : null))
      .then((buf) => {
        if (!buf || !live()) return;
        const s = out.ctx.createBufferSource();
        const g = out.ctx.createGain();
        g.gain.value = gain;
        s.buffer = buf;
        s.connect(g);
        g.connect(out.bus);
        s.onended = () => { if (live()) this.finish(); };
        this.src = s;
        this.gainNode = g;
        s.start();
      })
      .catch((e: Error) => {
        if (!live()) return;
        const c = this.cb;
        this.finish();
        c?.error(`The introduction could not be played: ${e?.message ?? e}`);
      });
  }

  /** Stops the clip (or drops the one still loading). No-op when none. */
  stop(): void {
    if (!this.cb) return;
    this.gen++;
    this.finish();
  }

  private finish() {
    const s = this.src;
    if (s) {
      s.onended = null;
      try { s.stop(); } catch { /* ended or never started */ }
      s.disconnect();
    }
    this.gainNode?.disconnect();
    this.src = null;
    this.gainNode = null;
    const c = this.cb;
    this.cb = null;
    c?.ended();
  }
}
