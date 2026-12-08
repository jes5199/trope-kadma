// Module Worker for the browser DECtalk benchmark: fetches the vendor files and
// fixture, runs the same inputs as scripts/dectalk-bench.ts, posts summarize().
import { ROOT_FILES, HELLO, goldenPrefix, runBench, sha256hex, summarize } from '../lib/dectalk-bench-core';

// tsconfig uses the DOM lib, not webworker: type the worker global minimally.
const ctx = self as unknown as {
  postMessage(m: unknown): void;
  onmessage: ((ev: { data: { runs?: number } }) => void) | null;
};

const bytes = async (url: string) => {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`fetch ${url}: ${r.status}`);
  return new Uint8Array(await r.arrayBuffer());
};

ctx.onmessage = async ({ data }) => {
  try {
    const runs = Math.max(1, data.runs ?? 1);
    const files: Record<string, Uint8Array> = {};
    for (const f of ROOT_FILES) files[f] = await bytes(`/vendor/dectalk/${f}`);
    // latin1, like readFileSync(FIXTURE, 'latin1') in the Node runner (byte -> char, no decoding surprises).
    const fx = await bytes('/local/fixtures/breisheet-rishon-207.txt');
    let fixture = '';
    for (let i = 0; i < fx.length; i += 0x8000) fixture += String.fromCharCode(...fx.subarray(i, i + 0x8000));
    const inputs = [
      { name: 'helloworld', text: 'hello world.' },
      { name: 'hello', text: HELLO },
      { name: 'golden10', text: goldenPrefix(fixture, 10) },
    ];
    let best: ReturnType<typeof summarize> | null = null;
    for (let k = 0; k < runs; k++) {
      const r = runBench(files, inputs, () => performance.now());
      const hashes = await Promise.all(r.utts.map((u) => sha256hex(u.pcm)));
      const s = summarize(r, hashes);
      if (!best || s.total.ms < best.total.ms) best = s;
      ctx.postMessage({ type: 'log', msg: `run ${k + 1}/${runs}: ${s.total.mips} M instr/s, ${s.total.xRealtime}x realtime` });
    }
    ctx.postMessage({ type: 'result', result: { ...best!, runs, userAgent: navigator.userAgent } });
  } catch (e) {
    ctx.postMessage({ type: 'error', msg: e instanceof Error ? `${e.message}\n${e.stack}` : String(e) });
  }
};
