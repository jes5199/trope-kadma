import fs from 'node:fs';
import { decodeWav, encodeWav, rms } from '../../src/dectalk/wav';

describe('WAV encode/decode', () => {
  it('round-trips PCM, rate and channels, with a 44-byte header', () => {
    const pcm = Int16Array.from([0, 1, -1, 32767, -32768, 1234, -4321]);
    const buf = encodeWav(pcm, 11025);
    expect(buf.byteLength).toBe(44 + pcm.length * 2);
    const d = decodeWav(buf);
    expect(d.sampleRate).toBe(11025);
    expect(d.channels).toBe(1);
    expect(Array.from(d.pcm)).toEqual(Array.from(pcm));
  });

  it('skips unknown chunks and rejects non-PCM', () => {
    const base = new Uint8Array(encodeWav(Int16Array.from([7, -7]), 8000));
    const list = new Uint8Array([...'LIST'].map((c) => c.charCodeAt(0)).concat([3, 0, 0, 0, 1, 2, 3, 0]));
    const withList = new Uint8Array([...base.slice(0, 36), ...list, ...base.slice(36)]);
    expect(Array.from(decodeWav(withList).pcm)).toEqual([7, -7]);
    const bad = base.slice(); bad[20] = 3; // IEEE float
    expect(() => decodeWav(bad)).toThrow(/unsupported/);
    expect(() => decodeWav(new Uint8Array(20))).toThrow(/RIFF/);
  });

  it('decodes the spike output when present (11025 Hz mono, non-silent)', () => {
    const f = 'local/out/hello_hb.wav';
    if (!fs.existsSync(f)) return;
    const d = decodeWav(fs.readFileSync(f));
    expect([d.sampleRate, d.channels, d.pcm.length]).toEqual([11025, 1, 10082]);
    expect(rms(d.pcm)).toBeGreaterThan(100);
    // re-encoding reproduces the original file byte for byte
    expect(Buffer.from(encodeWav(d.pcm, 11025)).equals(fs.readFileSync(f))).toBe(true);
  });
});
