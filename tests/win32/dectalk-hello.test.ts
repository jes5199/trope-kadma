// End to end: 'hello world.' then the hello_hb phoneme string (spike/run_spike.py
// order) must reproduce the Python+Unicorn spike's local/out/hello_hb.wav PCM
// byte for byte, under both the block engine and the reference loop.

import { readFileSync } from 'node:fs';
import { ROOT_FILES, HELLO, runBench, sha256hex } from '../../scripts/lib/dectalk-bench-core';

const SPIKE_HELLO_HB = 'a969aabc4a0c2fdb025283b1faa43ee9f8d8469b1a7379d0df9c0127df4b94c6';
const files = Object.fromEntries(ROOT_FILES.map((f) => [f, new Uint8Array(readFileSync(`vendor/dectalk/${f}`))]));

describe.each([true, false])('DECtalk hello (useBlocks=%s)', (useBlocks) => {
  it('matches the spike hello_hb.wav PCM', async () => {
    const r = runBench(files, [{ name: 'hw', text: 'hello world.' }, { name: 'hello', text: HELLO }], () => 0, { useBlocks });
    expect(r.utts[1].samples).toBe(10082);
    expect(await sha256hex(r.utts[1].pcm)).toBe(SPIKE_HELLO_HB);
  }, 60_000);
});
