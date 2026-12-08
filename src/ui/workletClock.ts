// tt-sf-stop: the SoundFont synth's clock. spessasynth_lib's worklet keeps its own time (the AudioContext's time when
// it was made, plus the blocks it has rendered) and plays a stamped MIDI event when that time reaches the stamp. It
// falls behind the AudioContext while the worklet is busy: loading the 6 MB set put it 1.6–2.3 s behind in headless
// Chromium (measured off its messages, which carry its time). Events stamped with the AudioContext's time then sounded
// that late, and Stop's all-sound-off ("now") waited behind them: the synth played on for ~2 s after Stop
// (scripts/soundfont-e2e.ts). So the times are mapped onto the worklet's clock, with the offset its messages show.

/** How long a sample counts (s of AudioContext time). The worklet posts a few times a second while notes change
 *  (voice counts), so this keeps a fresh minimum delay without holding on to an older, smaller lag for long. */
export const OFFSET_WINDOW = 0.5;

/**
 * The worklet's time minus the AudioContext's. Each message stamped with the worklet's time, received at AudioContext
 * time `ctx`, gives `worklet - ctx` = the offset minus the message's delay (≥ 0): the largest such sample over the
 * last OFFSET_WINDOW is the estimate. With no message in the window the last estimate stands (the clock does not move
 * on its own while nothing happens). 0 until the first message.
 */
export class WorkletClock {
  private samples: { ctx: number; d: number }[] = [];
  private last = 0;
  /** messages seen with the worklet's time (debug: 0 = the estimate is only the default) */
  observed = 0;

  get offset(): number { return this.last; }

  observe(workletTime: number, ctxTime: number) {
    if (!Number.isFinite(workletTime) || !Number.isFinite(ctxTime)) return;
    this.observed++;
    this.samples.push({ ctx: ctxTime, d: workletTime - ctxTime });
    const from = ctxTime - OFFSET_WINDOW;
    this.samples = this.samples.filter((s) => s.ctx >= from);
    this.last = Math.max(...this.samples.map((s) => s.d));
  }

  /** The worklet's message batch (its port posts arrays of { type, currentTime, … }), received at `ctxTime`. */
  onMessages(data: unknown, ctxTime: number) {
    if (!Array.isArray(data)) return;
    for (const m of data) {
      const t = (m as { currentTime?: unknown } | null)?.currentTime;
      if (typeof t === 'number') this.observe(t, ctxTime);
    }
  }
}

/** A MIDI sink in AudioContext time over the worklet's `send` in its own time. */
export function workletSink(send: (msg: number[], time: number) => void, clock: WorkletClock) {
  return { send: (msg: number[], time: number) => send(msg, time + clock.offset) };
}
