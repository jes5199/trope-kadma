// tt-4lj: "Add intro" in the Export dialog. Intro.mas is a WAV in the export's own format (16-bit PCM mono, 11,025 Hz);
// its PCM goes first: its own "00 Intro.wav" in the zip, or the start of the single WAV. OURS: the original's export
// has no Intro track (b7 6-4lj-*; tests/unit/export-intro-label.test.ts).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { INTRO_TRACK, renderExport, wavPcm, type PcmSource } from '../../src/ui/exportAudio';
import { wavHeader } from '../../src/dectalk/wav';
import { dataDir } from '../helpers/data';

const introBuf = () => { const b = readFileSync(join(dataDir, 'media/Intro.mas')); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
const fake: PcmSource = { async speak(_t, chunk) { chunk(new Int16Array([1, 2, 3])); } };
const tracks = [{ name: '01 Test' }, { name: '02 Test' }];
const bytes = async (b: Blob) => new Uint8Array(await b.arrayBuffer());
const latin = (u: Uint8Array) => Array.from(u, (c) => String.fromCharCode(c)).join('');

describe('Export: Add intro (Intro.mas)', () => {
  it('Intro.mas is 16-bit PCM mono at 11,025 Hz: its data chunk, as is', () => {
    const pcm = wavPcm(introBuf());
    expect(pcm.length).toBe(521302);
    expect(Array.from(pcm.slice(0, 8))).toEqual(Array.from(new Uint8Array(introBuf(), 44, 8)));
  });
  it('another format is refused, not resampled', () => {
    const h = wavHeader(4, 22050);
    const buf = new Uint8Array(h.length + 4); buf.set(h);
    expect(() => wavPcm(buf.buffer)).toThrow(/11025/);
    expect(() => wavPcm(new ArrayBuffer(8))).toThrow(/not a WAV/);
  });
  it('zip: "00 Intro.wav" first, then the tracks; without the intro, the tracks alone', async () => {
    const intro = wavPcm(introBuf());
    const z = latin(await bytes((await renderExport({ tracks, mode: 'zip', src: fake, cancel: { cancelled: false }, text: () => 'x', intro }))!));
    expect(z.indexOf(`${INTRO_TRACK}.wav`)).toBeGreaterThan(-1);
    expect(z.indexOf(`${INTRO_TRACK}.wav`)).toBeLessThan(z.indexOf('01 Test.wav'));
    const plain = latin(await bytes((await renderExport({ tracks, mode: 'zip', src: fake, cancel: { cancelled: false }, text: () => 'x' }))!));
    expect(plain.includes(INTRO_TRACK)).toBe(false);
  });
  it('single WAV: the intro\'s PCM, then each track\'s', async () => {
    const intro = new Uint8Array([9, 0, 8, 0]);
    const w = await bytes((await renderExport({ tracks, mode: 'single', src: fake, cancel: { cancelled: false }, text: () => 'x', intro }))!);
    const data = Array.from(w.slice(44));
    expect(data).toEqual([9, 0, 8, 0, 1, 0, 2, 0, 3, 0, 1, 0, 2, 0, 3, 0]);
    expect(new DataView(w.buffer).getUint32(40, true)).toBe(16);
  });
});
