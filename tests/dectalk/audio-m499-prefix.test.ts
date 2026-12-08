// Emulator-regression guard against the ORIGINAL app's audio (owner request: speak strings stay the
// parity technique; this only catches a regression in the DECtalk emulator itself).
//
// The m428 instr-on speak string, cut just before [:index mark 25] and closed with [_<300>], is
// rendered by DecTalkEngine. Cutting at mark k leaves every sample before mark k-1's unchanged, so
// our first N samples (N = mark 24's sample) must equal the original capture's first N samples.
//
// PINNED below, computed once from the original capture (the test does not read it):
//   source: $TT_HANDOFF/audio/m499-audio-default.wav (16-bit mono 11,025 Hz,
//           2,727,465 samples; full data chunk sha256
//           8167ad0d81524216ae5745bf137f960fc381ddb9fd80a7e8434ba397b9246658)
//   N = 139444 samples (mark 24's sample; cut at mark 25)
//   sha256 of the data chunk's first N samples (2N bytes) = PREFIX_SHA256
// Our render first differs from the capture at sample 150094 (after the cut's [_<300>] starts).

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { DecTalkEngine } from '../../src/dectalk/engine';

const SRC = 'tests/fixtures/golden/m428-instr-on.txt';
const CUT_MARK = 25;
const N = 139444;
const PREFIX_SHA256 = 'fe7402be0f16301da02d6cfba24baba077d190e299b99b9f94013419892ff1a1';

describe('m499 audio prefix (emulator-regression guard)', () => {
  it(`first ${N} samples of m428 instr-on cut at mark ${CUT_MARK} equal the original capture`, async () => {
    const full = readFileSync(SRC, 'latin1').replace(/\n$/, '');
    const i = full.indexOf(`[:index mark ${CUT_MARK}]`);
    expect(i).toBeGreaterThan(0);
    const text = full.slice(0, i) + '[_<300>]';

    const eng = await DecTalkEngine.create(new Uint8Array(readFileSync('vendor/dectalk/US002.ttt')));
    const res = eng.speak(text);

    expect(res.sampleRate).toBe(11025);
    expect(res.indexMarks.at(-1)).toEqual({ mark: CUT_MARK - 1, sample: N });
    expect(res.pcm.length).toBeGreaterThan(N);
    const prefix = res.pcm.subarray(0, N);
    const sha = createHash('sha256').update(new Uint8Array(prefix.buffer, prefix.byteOffset, prefix.byteLength)).digest('hex');
    expect(sha).toBe(PREFIX_SHA256);
  }, 120_000);
});
